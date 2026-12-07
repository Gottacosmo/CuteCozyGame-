const TOKEN_KEY = 'cozyverse_auth_token_v1';
const BACKUP_KEY = 'cozyverse_account_vault_v1';

async function hashPassVerifier(salt, username, password) {
  const raw = `${salt}:${String(username || '').trim().toLowerCase()}:${password}`;
  try {
    if (window.crypto?.subtle) {
      const data = new TextEncoder().encode(raw);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback deterministic hash when crypto.subtle is unavailable
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h1 ^= raw.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return (h1 >>> 0).toString(16);
}

export class AccountClient {
  constructor() {
    this.token = null;
    try {
      this.token = localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      this.token = null;
    }
    this.account = null;
    this._saveTimer = null;
    this._pendingPayload = {};
    this._retryingRestore = false;

    const flushUnload = () => this.flushSyncKeepalive();
    window.addEventListener('pagehide', flushUnload);
    window.addEventListener('beforeunload', flushUnload);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flushSyncKeepalive();
    });
  }

  _readVault() {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object') {
        return {
          lastUsername: parsed.lastUsername || null,
          accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
          places: parsed.places && typeof parsed.places === 'object' ? parsed.places : {},
        };
      }
    } catch {
      // ignore corrupted storage
    }
    return { lastUsername: null, accounts: {}, places: {} };
  }

  _writeVault(vault) {
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(vault));
    } catch {
      // If quota tight (e.g., huge custom models), trim places first before dropping account data
      try {
        vault.places = {};
        localStorage.setItem(BACKUP_KEY, JSON.stringify(vault));
      } catch {
        // ignore storage quota overflow
      }
    }
  }

  async _backupAccount(acc, passwordForVerifier = null) {
    if (!acc || !acc.username) return;
    const uname = acc.username.toLowerCase();
    const vault = this._readVault();
    const existing = vault.accounts[uname] || {};
    const merged = {
      ...existing,
      username: acc.username,
      displayName: acc.displayName || existing.displayName || acc.username,
      avatar: acc.avatar !== undefined ? acc.avatar : existing.avatar,
      pet: acc.pet !== undefined ? acc.pet : existing.pet,
      house: acc.house !== undefined ? acc.house : existing.house,
      bag: acc.bag !== undefined ? acc.bag : existing.bag,
      savedAt: Date.now(),
    };
    if (passwordForVerifier) {
      merged.passSalt = existing.passSalt || Math.random().toString(36).slice(2, 12);
      merged.passVerifier = await hashPassVerifier(merged.passSalt, uname, passwordForVerifier);
    }
    vault.lastUsername = uname;
    vault.accounts[uname] = merged;
    this._writeVault(vault);
  }

  updateLocalBackup(partial) {
    const uname = (this.account?.username || this._readVault().lastUsername || '').toLowerCase();
    if (!uname || !partial || typeof partial !== 'object') return;
    const vault = this._readVault();
    const existing = vault.accounts[uname] || { username: uname };
    vault.accounts[uname] = {
      ...existing,
      ...partial,
      username: existing.username || uname,
      savedAt: Date.now(),
    };
    vault.lastUsername = uname;
    this._writeVault(vault);
  }

  _setToken(tok) {
    this.token = tok || null;
    try {
      if (this.token) localStorage.setItem(TOKEN_KEY, this.token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
  }

  isSignedIn() {
    return Boolean(this.token && this.account);
  }

  async _post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const json = await res.json().catch(() => ({ ok: false, error: 'Network error' }));
    if (!res.ok || !json.ok) {
      const err = new Error(json.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.code = json.code || null;
      throw err;
    }
    return json;
  }

  async restoreSession() {
    if (!this.token) return null;
    try {
      const json = await this._post('/api/auth/session', { token: this.token });
      this.account = json.account;
      await this._backupAccount(this.account);
      return this.account;
    } catch (err) {
      const vault = this._readVault();
      const cached = vault.lastUsername ? vault.accounts[vault.lastUsername] : null;
      if (err && (err.status === 401 || err.status === 404)) {
        // Token invalidated (e.g. server reset onto fresh DB): keep token cleared cleanly,
        // but return a cached display backup if present so state isn't visually wiped.
        this._setToken(null);
        this.account = null;
        if (cached) {
          return { ...cached, _needsReauthSync: true };
        }
        return null;
      }
      // Transient server restart / offline error: DO NOT erase token! Retry in background.
      if (!this._retryingRestore) {
        this._retryingRestore = true;
        window.setTimeout(async () => {
          this._retryingRestore = false;
          const recovered = await this.restoreSession();
          if (recovered && !recovered._needsReauthSync && Object.keys(this._pendingPayload).length > 0) {
            this.flushSave();
          }
        }, 4000);
      }
      if (cached) {
        this.account = cached;
        return cached;
      }
      return null;
    }
  }

  async register({ username, password, initialState = {} }) {
    const json = await this._post('/api/auth/register', {
      username,
      password,
      ...initialState,
    });
    this._setToken(json.token);
    this.account = json.account;
    await this._backupAccount(this.account, password);
    return this.account;
  }

  async login({ username, password }) {
    try {
      const json = await this._post('/api/auth/login', { username, password });
      this._setToken(json.token);
      this.account = json.account;
      await this._backupAccount(this.account, password);
      return this.account;
    } catch (err) {
      // If server restarted onto a fresh/empty database after a deploy/update,
      // transparently verify against local encrypted vault backup and re-create account + places!
      if (err && err.code === 'ACCOUNT_NOT_FOUND') {
        const unameKey = String(username || '').trim().toLowerCase();
        const vault = this._readVault();
        const backup = vault.accounts[unameKey];
        if (backup && backup.passSalt && backup.passVerifier) {
          const check = await hashPassVerifier(backup.passSalt, unameKey, password);
          if (check === backup.passVerifier) {
            const recovered = await this.register({
              username: backup.username || username,
              password,
              initialState: {
                displayName: backup.displayName,
                avatar: backup.avatar,
                pet: backup.pet,
                house: backup.house,
                bag: backup.bag,
              },
            });
            // Re-upload backed-up custom places belonging to this user
            const userPlaces = Object.values(vault.places || {}).filter(
              (p) => (p.ownerUsername || '').toLowerCase() === unameKey
            );
            for (const p of userPlaces) {
              try {
                await this.savePlace(p.spec);
              } catch {
                // ignore individual oversized place
              }
            }
            recovered._rehydratedFromBackup = true;
            return recovered;
          }
        }
      }
      throw err;
    }
  }

  logout() {
    this._setToken(null);
    this.account = null;
  }

  queueSave(partial) {
    if (!partial || typeof partial !== 'object') return;
    if (this.isSignedIn()) {
      this.updateLocalBackup(partial);
      Object.assign(this._pendingPayload, partial);
      if (this._saveTimer) clearTimeout(this._saveTimer);
      this._saveTimer = window.setTimeout(() => {
        this.flushSave();
      }, 280);
    }
  }

  flushSyncKeepalive() {
    if (!this.token || Object.keys(this._pendingPayload).length === 0) return;
    const payload = { token: this.token, ...this._pendingPayload };
    this._pendingPayload = {};
    try {
      fetch('/api/account/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore unload network errors
    }
  }

  async flushSave() {
    if (!this.isSignedIn()) return;
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    const payload = { token: this.token, ...this._pendingPayload };
    this._pendingPayload = {};
    try {
      await this._post('/api/account/save', payload);
    } catch {
      // Preserve unsaved fields for the next retry instead of losing them
      const { token: _t, ...rest } = payload;
      this._pendingPayload = { ...rest, ...this._pendingPayload };
    }
  }

  async listPlaces() {
    const q = this.token ? `?token=${encodeURIComponent(this.token)}` : '';
    const res = await fetch(`/api/places/list${q}`);
    const data = await res.json();
    const uname = (this.account?.username || this._readVault().lastUsername || '').toLowerCase();
    if (data && Array.isArray(data.myPlaces) && data.myPlaces.length === 0 && uname) {
      const vault = this._readVault();
      const localMine = Object.values(vault.places || {})
        .filter((p) => (p.ownerUsername || '').toLowerCase() === uname)
        .map((p) => ({
          id: p.spec.id,
          name: p.spec.name,
          owner: uname,
          isPublic: Boolean(p.spec.isPublic),
          updatedAt: p.updatedAt,
          _localBackup: true,
        }));
      if (localMine.length > 0) data.myPlaces = localMine;
    }
    return data;
  }

  async savePlace(place) {
    if (!this.token) throw new Error('Sign in to save places to your account!');
    const res = await this._post('/api/places/save', { token: this.token, place });
    if (res && res.placeId && this.account?.username) {
      const copy = { ...place, id: res.placeId };
      const jsonLen = JSON.stringify(copy).length;
      if (jsonLen < 1200000) {
        const vault = this._readVault();
        vault.places[res.placeId] = {
          ownerUsername: this.account.username.toLowerCase(),
          spec: copy,
          updatedAt: Date.now() / 1000,
        };
        this._writeVault(vault);
      }
    }
    return res;
  }

  async getPlace(placeId) {
    const q = new URLSearchParams({ id: placeId });
    if (this.token) q.set('token', this.token);
    try {
      const res = await fetch(`/api/places/get?${q.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Place not found');
      return json.place;
    } catch (err) {
      const vault = this._readVault();
      const local = vault.places && vault.places[placeId];
      if (local && local.spec) return local.spec;
      throw err;
    }
  }

  async hostLivePlace(place, hostName = 'Player') {
    return this._post('/api/places/host', {
      token: this.token || '',
      hostName,
      place,
    });
  }

  async deletePlace(placeId) {
    if (!this.token) throw new Error('Sign in first');
    const vault = this._readVault();
    if (vault.places && vault.places[placeId]) {
      delete vault.places[placeId];
      this._writeVault(vault);
    }
    return this._post('/api/places/delete', { token: this.token, placeId });
  }

  async listFriends() {
    const q = new URLSearchParams();
    if (this.token) q.set('token', this.token);
    const res = await fetch(`/api/friends/list?${q.toString()}`);
    return res.json();
  }

  async searchAccounts(queryText = '') {
    const q = new URLSearchParams({ q: queryText });
    if (this.token) q.set('token', this.token);
    const res = await fetch(`/api/accounts/search?${q.toString()}`);
    return res.json();
  }

  async requestFriend(targetUsername) {
    if (!this.token) throw new Error('Sign in first to add friends!');
    return this._post('/api/friends/request', { token: this.token, targetUsername });
  }

  async respondFriendRequest(requesterUsername, accept) {
    if (!this.token) throw new Error('Sign in first');
    return this._post('/api/friends/respond', { token: this.token, requesterUsername, accept });
  }

  async removeFriend(targetUsername) {
    if (!this.token) throw new Error('Sign in first');
    return this._post('/api/friends/remove', { token: this.token, targetUsername });
  }

  async getDmHistory(withUser) {
    const q = new URLSearchParams({ withUser });
    if (this.token) q.set('token', this.token);
    const res = await fetch(`/api/dms/history?${q.toString()}`);
    return res.json();
  }

  async sendDm(targetUsername, text) {
    if (!this.token) throw new Error('Sign in first to message friends!');
    return this._post('/api/dms/send', { token: this.token, targetUsername, text });
  }
}
