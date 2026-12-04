/**
 * WebRTC Peer-to-Peer Voice Chat Manager using MultiplayerClient WebSocket signaling.
 */
export class VoiceChatManager {
  constructor({ localAvatar, sendSignal, sendVoiceState, onVoiceUIUpdate, onError }) {
    this.localAvatar = localAvatar;
    this.sendSignal = sendSignal;
    this.sendVoiceState = sendVoiceState;
    this.onVoiceUIUpdate = onVoiceUIUpdate;
    this.onError = onError;

    this.enabled = false;
    this.localId = null;
    this.localStream = null;
    this.peers = new Map(); // remoteId -> { pc, audioEl }

    this.audioCtx = null;
    this.analyser = null;
    this.meterData = null;
    this.speakingTimer = null;
  }

  setLocalId(id) {
    this.localId = id;
  }

  async toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    return await this.enable();
  }

  async enable() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (this.onError) {
        this.onError('Voice chat requires localhost (127.0.0.1) or HTTPS in this browser.');
      }
      return false;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.enabled = true;
      this._startSpeakingMonitor();
      this.sendVoiceState(true);
      if (this.onVoiceUIUpdate) this.onVoiceUIUpdate({ enabled: true, speaking: false });
      return true;
    } catch (err) {
      if (this.onError) {
        this.onError('Microphone access was denied or unavailable.');
      }
      return false;
    }
  }

  disable() {
    this.enabled = false;
    this._stopSpeakingMonitor();
    this.localAvatar.setSpeaking(false);

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }

    this.closeAllPeers();
    this.sendVoiceState(false);
    if (this.onVoiceUIUpdate) this.onVoiceUIUpdate({ enabled: false, speaking: false });
  }

  _startSpeakingMonitor() {
    this._stopSpeakingMonitor();
    if (!this.localStream) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.localStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      this.meterData = new Uint8Array(this.analyser.frequencyBinCount);

      this.speakingTimer = window.setInterval(() => {
        if (!this.analyser || !this.enabled) return;
        this.analyser.getByteFrequencyData(this.meterData);
        let sum = 0;
        for (let i = 0; i < this.meterData.length; i++) sum += this.meterData[i];
        const avg = sum / this.meterData.length;
        const speaking = avg > 14;
        this.localAvatar.setSpeaking(speaking);
        if (this.onVoiceUIUpdate) this.onVoiceUIUpdate({ enabled: true, speaking });
      }, 150);
    } catch {
      // Ignore meter error
    }
  }

  _stopSpeakingMonitor() {
    if (this.speakingTimer) {
      clearInterval(this.speakingTimer);
      this.speakingTimer = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }

  _createPeer(remoteId) {
    if (this.peers.has(remoteId)) {
      return this.peers.get(remoteId);
    }

    const defaultIce = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ];
    const iceServers = Array.isArray(window.ICE_SERVERS) ? window.ICE_SERVERS : defaultIce;
    const pc = new RTCPeerConnection({ iceServers });

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed' && typeof pc.restartIce === 'function') {
        pc.restartIce();
      }
    };

    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    document.body.appendChild(audioEl);

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream);
      });
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.sendSignal(remoteId, { type: 'candidate', candidate: e.candidate });
      }
    };

    pc.ontrack = (e) => {
      if (e.streams && e.streams[0]) {
        audioEl.srcObject = e.streams[0];
        audioEl.play().catch(() => {});
      }
    };

    const entry = { pc, audioEl };
    this.peers.set(remoteId, entry);
    return entry;
  }

  async connectToPeer(remoteId) {
    if (!this.enabled || !remoteId || remoteId === this.localId) return;
    const entry = this._createPeer(remoteId);
    try {
      const offer = await entry.pc.createOffer({ offerToReceiveAudio: true });
      await entry.pc.setLocalDescription(offer);
      this.sendSignal(remoteId, { type: 'offer', sdp: entry.pc.localDescription });
    } catch {
      // ignore
    }
  }

  async handleSignal(fromId, signal) {
    if (!signal || !fromId) return;
    const entry = this._createPeer(fromId);
    const pc = entry.pc;

    try {
      if (signal.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (this.localStream && pc.getSenders().length === 0) {
          this.localStream.getTracks().forEach((t) => pc.addTrack(t, this.localStream));
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendSignal(fromId, { type: 'answer', sdp: pc.localDescription });
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      } else if (signal.type === 'candidate' && signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    } catch {
      // ignore signaling race
    }
  }

  removePeer(remoteId) {
    const entry = this.peers.get(remoteId);
    if (!entry) return;
    try {
      entry.pc.close();
    } catch {}
    if (entry.audioEl && entry.audioEl.parentNode) {
      entry.audioEl.parentNode.removeChild(entry.audioEl);
    }
    this.peers.delete(remoteId);
  }

  closeAllPeers() {
    for (const id of Array.from(this.peers.keys())) {
      this.removePeer(id);
    }
  }
}
