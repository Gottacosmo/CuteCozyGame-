const TOKEN_KEY = 'cozyverse_auth_token_v1';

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
      throw new Error(json.error || `HTTP ${res.status}`);
    }
    return json;
  }

  async restoreSession() {
    if (!this.token) return null;
    try {
      const json = await this._post('/api/auth/session', { token: this.token });
      this.account = json.account;
      return this.account;
    } catch {
      this._setToken(null);
      this.account = null;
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
  }

  queueSave(partial) {
    if (!this.isSignedIn()) return;
    Object.assign(this._pendingPayload, partial);
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = window.setTimeout(() => {
      this.flushSave();
    }, 350);
  }

  async flushSave() {
    if (!this.isSignedIn()) return;
    const payload = { token: this.token, ...this._pendingPayload };
    this._pendingPayload = {};
    try {
      await this._post('/api/account/save', payload);
    } catch {
      // ignore transient network errors
    }
  }

  async listPlaces() {
    const q = this.token ? `?token=${encodeURIComponent(this.token)}` : '';
    const res = await fetch(`/api/places/list${q}`);
    return res.json();
  }

  async savePlace(place) {
    if (!this.token) throw new Error('Sign in to save places to your account!');
    return this._post('/api/places/save', { token: this.token, place });
  }

  async getPlace(placeId) {
    const q = new URLSearchParams({ id: placeId });
    if (this.token) q.set('token', this.token);
    const res = await fetch(`/api/places/get?${q.toString()}`);
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || 'Place not found');
    return json.place;
  }

  async deletePlace(placeId) {
    if (!this.token) throw new Error('Sign in first');
    return this._post('/api/places/delete', { token: this.token, placeId });
  }
}
