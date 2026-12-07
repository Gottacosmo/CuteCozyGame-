import { RobloxAvatar } from './character.js';
import { CutePet } from './pet.js';

export class MultiplayerClient {
  constructor({
    scene,
    localAvatar,
    localPet,
    getRoomData,
    voiceManager,
    onStatusChange,
    onChatMessage,
    onRoomChanged,
    onHouseUpdated,
    onHouseFurniture,
    onMyHouseSync,
    onServersUpdated,
    onJoinError,
    chatFilterFn,
    getAuthToken,
  }) {
    this.scene = scene;
    this.localAvatar = localAvatar;
    this.localPet = localPet;
    this.getRoomData = getRoomData;
    this.voiceManager = voiceManager;
    this.onStatusChange = onStatusChange;
    this.onChatMessage = onChatMessage;
    this.onRoomChanged = onRoomChanged;
    this.onHouseUpdated = onHouseUpdated;
    this.onHouseFurniture = onHouseFurniture;
    this.onMyHouseSync = onMyHouseSync;
    this.onServersUpdated = onServersUpdated;
    this.onJoinError = onJoinError;
    this.chatFilterFn = chatFilterFn || null;
    this.getAuthToken = getAuthToken || null;

    this.ws = null;
    this.clientId = null;
    this.currentRoomId = 'lobby';
    this.myHouse = null;
    this.remotePlayers = new Map(); // id -> { avatar, pet, data }
    this.lastSentAt = 0;
    this.lastSentPayload = '';
    this.reconnectTimer = null;
    this._recentChatIds = new Set();
    this._chatSeq = 0;

    this.connect();
  }

  connect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
      this._notifyStatus(false);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const tok = this.getAuthToken ? this.getAuthToken() : null;
    const url = tok ? `${proto}//${window.location.host}/ws?token=${encodeURIComponent(tok)}` : `${proto}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this._notifyStatus(false);
      this._scheduleReconnect();
      return;
    }

    this.ws.addEventListener('open', () => {
      this._send({
        type: 'hello',
        token: this.getAuthToken ? this.getAuthToken() : null,
        name: this.localAvatar.displayName,
        pos: this.localAvatar.root.position.toArray(),
        rotY: this.localAvatar.facingAngle,
        avatar: this.localAvatar.getSerializableState(),
        pet: this.localPet ? this.localPet.getSerializableState() : null,
      });
      this._notifyStatus(true);
    });

    this.ws.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data);
        this._handleMessage(msg);
      } catch {
        // ignore malformed packets
      }
    });

    this.ws.addEventListener('close', () => {
      this._notifyStatus(false);
      this._clearRemotePlayers();
      if (this.voiceManager) this.voiceManager.closeAllPeers();
      this._scheduleReconnect();
    });

    this.ws.addEventListener('error', () => {
      this._notifyStatus(false);
    });
  }

  _scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2500);
  }

  _send(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  _notifyStatus(connected) {
    if (this.onStatusChange) {
      this.onStatusChange({
        connected,
        playerCount: 1 + this.remotePlayers.size,
        roomId: this.currentRoomId,
      });
    }
  }

  _clearRemotePlayers() {
    for (const entry of this.remotePlayers.values()) {
      entry.avatar.dispose();
      if (entry.pet) entry.pet.dispose();
    }
    this.remotePlayers.clear();
  }

  _spawnOrUpdateRemote(playerData) {
    if (!playerData || playerData.id === this.clientId) return;
    let entry = this.remotePlayers.get(playerData.id);
    if (!entry) {
      const avatar = new RobloxAvatar(this.scene, {
        isRemote: true,
        name: playerData.name || 'Guest',
        chatFilterFn: this.chatFilterFn,
      });
      if (playerData.avatar) {
        avatar.applySerializableState(playerData.avatar);
      }
      if (Array.isArray(playerData.pos)) {
        avatar.root.position.fromArray(playerData.pos);
        avatar.remoteTargetPos.fromArray(playerData.pos);
      }
      if (typeof playerData.rotY === 'number') {
        avatar.facingAngle = playerData.rotY;
        avatar.remoteTargetRotY = playerData.rotY;
      }

      let pet = null;
      if (playerData.pet && playerData.pet.species && playerData.pet.species !== 'none') {
        pet = new CutePet(this.scene, playerData.pet);
        pet.root.position.copy(avatar.root.position);
      }

      entry = { avatar, pet, data: playerData };
      this.remotePlayers.set(playerData.id, entry);
      this._notifyStatus(true);

      if (this.voiceManager && this.voiceManager.enabled) {
        this.voiceManager.connectToPeer(playerData.id);
      }
    }
    return entry;
  }

  _handleMessage(msg) {
    switch (msg.type) {
      case 'welcome': {
        this.clientId = msg.id;
        this.currentRoomId = msg.roomId || 'lobby';
        this.myHouse = msg.myHouse || null;
        if (this.voiceManager) this.voiceManager.setLocalId(this.clientId);
        if (this.onMyHouseSync && this.myHouse) this.onMyHouseSync(this.myHouse);
        if (this.onServersUpdated && Array.isArray(msg.servers)) {
          this.onServersUpdated(msg.servers, this.currentRoomId);
        }
        if (Array.isArray(msg.players)) {
          msg.players.forEach((p) => this._spawnOrUpdateRemote(p));
        }
        this._notifyStatus(true);
        break;
      }

      case 'servers_list': {
        if (this.onServersUpdated && Array.isArray(msg.servers)) {
          this.onServersUpdated(msg.servers, this.currentRoomId);
        }
        break;
      }

      case 'room_state': {
        this._clearRemotePlayers();
        if (this.voiceManager) this.voiceManager.closeAllPeers();
        this.currentRoomId = msg.roomId;
        if (this.onRoomChanged) {
          this.onRoomChanged({
            roomId: msg.roomId,
            serverInfo: msg.serverInfo,
            house: msg.house,
            isOwner: msg.isOwner,
          });
        }
        if (Array.isArray(msg.players)) {
          msg.players.forEach((p) => this._spawnOrUpdateRemote(p));
        }
        this._notifyStatus(true);
        break;
      }

      case 'join_error': {
        if (this.onJoinError) this.onJoinError(msg.message);
        break;
      }

      case 'my_house_sync': {
        this.myHouse = msg.house;
        if (this.onMyHouseSync) this.onMyHouseSync(msg.house);
        break;
      }

      case 'house_updated': {
        if (this.myHouse && msg.house && msg.house.code === this.myHouse.code) {
          this.myHouse = msg.house;
          if (this.onMyHouseSync) this.onMyHouseSync(msg.house);
        }
        if (this.onHouseUpdated) this.onHouseUpdated(msg.house);
        break;
      }

      case 'house_furniture': {
        if (this.myHouse && this.currentRoomId === `house:${this.myHouse.code}`) {
          this.myHouse.furniture = msg.furniture;
        }
        if (this.onHouseFurniture) this.onHouseFurniture(msg.furniture);
        break;
      }

      case 'player_join': {
        if (msg.player) {
          this._spawnOrUpdateRemote(msg.player);
          if (this.onChatMessage) {
            this.onChatMessage('System', `${msg.player.name} joined the room!`, true);
          }
        }
        break;
      }

      case 'player_leave': {
        const entry = this.remotePlayers.get(msg.id);
        if (entry) {
          if (this.onChatMessage) {
            this.onChatMessage('System', `${entry.avatar.displayName} left the room.`, true);
          }
          entry.avatar.dispose();
          if (entry.pet) entry.pet.dispose();
          this.remotePlayers.delete(msg.id);
          if (this.voiceManager) this.voiceManager.removePeer(msg.id);
          this._notifyStatus(true);
        }
        break;
      }

      case 'player_state': {
        let entry = this.remotePlayers.get(msg.id);
        if (!entry) {
          entry = this._spawnOrUpdateRemote({ id: msg.id, name: 'Player' });
        }
        if (entry) {
          const av = entry.avatar;
          if (Array.isArray(msg.pos)) av.remoteTargetPos.fromArray(msg.pos);
          if (typeof msg.rotY === 'number') av.remoteTargetRotY = msg.rotY;
          av.remoteAnim = msg.anim || 'idle';

          const roomData = this.getRoomData();
          if (msg.seatId && roomData) {
            const seat = roomData.seats.find((s) => s.id === msg.seatId);
            if (seat && av.seatedOn !== seat) {
              if (av.seatedOn) av.seatedOn.mesh.scale.copy(av.seatedOn.baseScale);
              av.seatedOn = seat;
              seat.mesh.scale.set(1.06, 0.88, 1.06);
            }
          } else if (av.seatedOn) {
            av.seatedOn.mesh.scale.copy(av.seatedOn.baseScale);
            av.seatedOn = null;
          }
        }
        break;
      }

      case 'player_avatar': {
        const entry = this.remotePlayers.get(msg.id);
        if (entry) {
          if (msg.name) entry.avatar.setDisplayName(msg.name);
          if (msg.avatar) entry.avatar.applySerializableState(msg.avatar);
        }
        break;
      }

      case 'player_pet': {
        const entry = this.remotePlayers.get(msg.id);
        if (entry) {
          const petState = msg.pet;
          if (!petState || petState.species === 'none') {
            if (entry.pet) {
              entry.pet.dispose();
              entry.pet = null;
            }
          } else if (!entry.pet) {
            entry.pet = new CutePet(this.scene, petState);
            entry.pet.root.position.copy(entry.avatar.root.position);
          } else {
            entry.pet.setState(petState);
          }
        }
        break;
      }

      case 'player_chat': {
        if (msg.id === this.clientId) {
          if (msg.msgId && this._recentChatIds.has(msg.msgId)) {
            this._recentChatIds.delete(msg.msgId);
            break;
          }
          this.localAvatar.showChatBubble(msg.text);
        } else {
          const entry = this.remotePlayers.get(msg.id);
          if (entry) entry.avatar.showChatBubble(msg.text);
        }
        if (this.onChatMessage) {
          this.onChatMessage(msg.name || 'Player', msg.text, false);
        }
        break;
      }

      case 'player_voice_state': {
        const entry = this.remotePlayers.get(msg.id);
        if (entry) {
          entry.avatar.setSpeaking(Boolean(msg.enabled));
        }
        if (msg.enabled && this.voiceManager && this.voiceManager.enabled) {
          if (this.clientId && this.clientId < msg.id) {
            this.voiceManager.connectToPeer(msg.id);
          }
        }
        break;
      }

      case 'rtc_signal': {
        if (this.voiceManager) {
          this.voiceManager.handleSignal(msg.fromId, msg.signal);
        }
        break;
      }

      case 'friend_event': {
        if (this.onFriendEvent) this.onFriendEvent(msg);
        break;
      }

      case 'dm_message': {
        if (this.onDirectMessage) this.onDirectMessage(msg);
        break;
      }

      case 'friend_call_signal': {
        if (this.onFriendCallSignal) this.onFriendCallSignal(msg);
        break;
      }
    }
  }

  setChatFilterFn(fn) {
    this.chatFilterFn = fn;
    this.localAvatar.setChatFilterFn(fn);
    for (const entry of this.remotePlayers.values()) {
      entry.avatar.setChatFilterFn(fn);
    }
  }

  sendFriendCallSignal(targetUsername, signal) {
    this._send({ type: 'friend_call_signal', targetUsername, signal });
  }

  joinServer(serverId) {
    this._send({ type: 'join_room', roomId: serverId || 'lobby' });
  }

  createPublicServer(name, aesthetic = 'cutecore', mood = 'sunset') {
    this._send({ type: 'create_server', name, aesthetic, mood });
  }

  joinLobby() {
    this._send({ type: 'join_room', roomId: 'lobby' });
  }

  joinHouseByCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    this._send({ type: 'join_room', code: clean });
  }

  joinMyHouse() {
    if (this.myHouse && this.myHouse.code) {
      this.joinHouseByCode(this.myHouse.code);
    }
  }

  updateHouseSettings({ isPrivate, theme, furniture }) {
    this._send({ type: 'house_settings', isPrivate, theme, furniture });
  }

  decorateHouse(action, payload) {
    this._send({ type: 'house_decorate', action, ...payload });
  }

  sendAuthBind(token) {
    this._send({ type: 'auth_bind', token: token || null });
  }

  sendAvatarUpdate() {
    this._send({
      type: 'avatar',
      name: this.localAvatar.displayName,
      avatar: this.localAvatar.getSerializableState(),
    });
  }

  sendPetUpdate() {
    this._send({
      type: 'pet',
      pet: this.localPet ? this.localPet.getSerializableState() : null,
    });
  }

  sendVoiceState(enabled) {
    this._send({ type: 'voice_state', enabled });
  }

  sendRtcSignal(targetId, signal) {
    this._send({ type: 'rtc_signal', targetId, signal });
  }

  sendChat(text) {
    const clean = (text || '').trim().slice(0, 160);
    if (!clean) return;

    this.localAvatar.showChatBubble(clean);
    if (this.onChatMessage) {
      this.onChatMessage(this.localAvatar.displayName || 'Player', clean, false);
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const msgId = `c_${++this._chatSeq}`;
      this._recentChatIds.add(msgId);
      if (this._recentChatIds.size > 40) {
        const first = this._recentChatIds.values().next().value;
        this._recentChatIds.delete(first);
      }
      this._send({ type: 'chat', text: clean, msgId });
    }
  }

  update(dt) {
    for (const entry of this.remotePlayers.values()) {
      entry.avatar.updateRemote(dt);
      if (entry.pet) {
        entry.pet.update(dt, entry.avatar.root.position, entry.avatar.facingAngle);
      }
    }

    const now = performance.now();
    if (now - this.lastSentAt < 50) return;

    const p = this.localAvatar.root.position;
    const payload = {
      type: 'state',
      pos: [Number(p.x.toFixed(3)), Number(p.y.toFixed(3)), Number(p.z.toFixed(3))],
      rotY: Number(this.localAvatar.facingAngle.toFixed(3)),
      anim: this.localAvatar.currentAnim,
      seatId: this.localAvatar.seatedOn ? this.localAvatar.seatedOn.id : null,
    };
    const key = JSON.stringify(payload);
    if (key !== this.lastSentPayload) {
      this.lastSentPayload = key;
      this.lastSentAt = now;
      this._send(payload);
    }
  }
}
