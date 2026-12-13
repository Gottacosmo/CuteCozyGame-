const TOKEN_KEY = 'cozyverse_auth_token_v1';
const SERVER_URL_KEY = 'cozyverse_server_url_v1';
const LEGACY_VAULT_KEY = 'cozyverse_account_vault_v1';

export class AccountClient {
  constructor() {
    this.token = null;
    this.serverBaseUrl = '';
    try {
      this.token = localStorage.getItem(TOKEN_KEY) || null;
      this.serverBaseUrl = (localStorage.getItem(SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
      // Remove legacy on-device account vault so accounts live strictly on the server
      localStorage.removeItem(LEGACY_VAULT_KEY);
    } catch {
      this.token = null;
      this.serverBaseUrl = '';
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

  _apiUrl(path) {
    return `${this.serverBaseUrl || ''}${path}`;
  }

  getServerUrl() {
    return this.serverBaseUrl || window.location.origin;
  }

  setServerUrl(url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    this.serverBaseUrl = clean;
    try {
      if (clean) localStorage.setItem(SERVER_URL_KEY, clean);
      else localStorage.removeItem(SERVER_URL_KEY);
    } catch {
      // ignore storage errors
    }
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

  async _post(path, body) {
    const res = await fetch(this._apiUrl(path), {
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
      return this.account;
    } catch (err) {
      if (err && (err.status === 401 || err.status === 404)) {
        this._setToken(null);
        this.account = null;
        return null;
      }
      // Transient server restart: retry in background instead of falling back to device storage
      if (!this._retryingRestore) {
        this._retryingRestore = true;
        window.setTimeout(async () => {
          this._retryingRestore = false;
          const recovered = await this.restoreSession();
          if (recovered && Object.keys(this._pendingPayload).length > 0) {
            this.flushSave();
          }
        }, 4000);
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
    return this.account;
  }

  async login({ username, password }) {
    const json = await this._post('/api/auth/login', { username, password });
    this._setToken(json.token);
    this.account = json.account;
    return this.account;
  }

  logout() {
    this._setToken(null);
    this.account = null;
    this._pendingPayload = {};
  }

  queueSave(partial) {
    if (!partial || typeof partial !== 'object') return;
    if (this.isSignedIn()) {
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
      fetch(this._apiUrl('/api/account/save'), {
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
      const { token: _t, ...rest } = payload;
      this._pendingPayload = { ...rest, ...this._pendingPayload };
    }
  }

  async getStorageStatus() {
    const res = await fetch(this._apiUrl('/api/server/storage-status'));
    return res.json();
  }

  async exportAccountBackup() {
    if (!this.token) throw new Error('Sign in to export your server account.');
    const res = await fetch(this._apiUrl(`/api/account/export?token=${encodeURIComponent(this.token)}`));
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Export failed.');
    return json;
  }

  async importAccountBackup(backupObj, password = '') {
    const res = await this._post('/api/account/import', {
      token: this.token || '',
      password,
      account: backupObj?.account || backupObj,
      customPlaces: backupObj?.customPlaces || [],
    });
    if (res.token) this._setToken(res.token);
    if (res.account) this.account = res.account;
    return res.account;
  }

  async listPlaces() {
    const q = this.token ? `?token=${encodeURIComponent(this.token)}` : '';
    const res = await fetch(this._apiUrl(`/api/places/list${q}`));
    return res.json();
  }

  async savePlace(place) {
    if (!this.token) throw new Error('Sign in to save places to the server!');
    return this._post('/api/places/save', { token: this.token, place });
  }

  async getPlace(placeId) {
    const q = new URLSearchParams({ id: placeId });
    if (this.token) q.set('token', this.token);
    const res = await fetch(this._apiUrl(`/api/places/get?${q.toString()}`));
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Place not found on server');
    return json.place;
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
    return this._post('/api/places/delete', { token: this.token, placeId });
  }

  async listFriends() {
    const q = new URLSearchParams();
    if (this.token) q.set('token', this.token);
    const res = await fetch(this._apiUrl(`/api/friends/list?${q.toString()}`));
    return res.json();
  }

  async searchAccounts(queryText = '') {
    const q = new URLSearchParams({ q: queryText });
    if (this.token) q.set('token', this.token);
    const res = await fetch(this._apiUrl(`/api/accounts/search?${q.toString()}`));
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
    const res = await fetch(this._apiUrl(`/api/dms/history?${q.toString()}`));
    return res.json();
  }

  async sendDm(targetUsername, text) {
    if (!this.token) throw new Error('Sign in first to message friends!');
    return this._post('/api/dms/send', { token: this.token, targetUsername, text });
  }
}
