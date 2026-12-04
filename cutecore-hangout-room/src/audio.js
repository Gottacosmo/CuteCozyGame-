/**
 * Multi-track procedural Cutecore Jukebox & SFX synthesizer using Web Audio API.
 */
export const MUSIC_TRACKS = [
  {
    id: 'sunset_lofi',
    name: 'Rosy Sunset Lo-Fi',
    stepMs: 375, // 80 BPM eighth notes
    chords: [
      [349.23, 440.0, 523.25, 659.25, 783.99],
      [329.63, 392.0, 493.88, 587.33],
      [293.66, 349.23, 440.0, 523.25, 659.25],
      [261.63, 329.63, 392.0, 493.88, 587.33],
    ],
    melody: [
      1046.5, 0, 1318.5, 1174.66, 0, 880.0, 1046.5, 0,
      987.77, 0, 1174.66, 987.77, 0, 783.99, 880.0, 0,
      880.0, 0, 1046.5, 1318.5, 0, 1174.66, 1046.5, 0,
      783.99, 0, 987.77, 1046.5, 0, 1318.5, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'strawberry_pop',
    name: 'Strawberry Milkshake Pop',
    stepMs: 268, // ~112 BPM
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25, 659.25],
      [392.0, 493.88, 587.33, 698.46],
    ],
    melody: [
      523.25, 659.25, 783.99, 0, 1046.5, 0, 783.99, 659.25,
      880.0, 0, 783.99, 659.25, 523.25, 659.25, 783.99, 0,
      698.46, 880.0, 1046.5, 0, 1174.66, 1046.5, 880.0, 0,
      783.99, 987.77, 1174.66, 1318.5, 1046.5, 0, 783.99, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'lavender_waltz',
    name: 'Lavender Starlight Waltz',
    stepMs: 320,
    chords: [
      [293.66, 349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33, 659.25],
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 440.0],
    ],
    melody: [
      880.0, 1046.5, 1318.5, 1174.66, 1046.5, 880.0, 783.99, 0,
      987.77, 1174.66, 1567.98, 1318.5, 1174.66, 987.77, 880.0, 0,
      1046.5, 1318.5, 1567.98, 1318.5, 1046.5, 783.99, 659.25, 0,
      880.0, 1046.5, 1174.66, 1046.5, 880.0, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'boba_chill',
    name: 'Boba Cafe Chillhop',
    stepMs: 348, // ~86 BPM
    chords: [
      [329.63, 392.0, 493.88, 587.33],
      [220.0, 261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33, 659.25],
    ],
    melody: [
      783.99, 0, 659.25, 783.99, 987.77, 0, 880.0, 0,
      659.25, 0, 523.25, 659.25, 783.99, 0, 0, 0,
      880.0, 0, 1046.5, 880.0, 698.46, 0, 659.25, 0,
      587.33, 783.99, 987.77, 0, 783.99, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'arcade_kawaii',
    name: 'Arcade Kawaii Rush',
    stepMs: 215, // ~139 BPM
    chords: [
      [261.63, 329.63, 392.0],
      [392.0, 493.88, 587.33],
      [220.0, 261.63, 329.63],
      [349.23, 440.0, 523.25],
    ],
    melody: [
      1046.5, 1318.5, 1567.98, 1318.5, 1046.5, 1567.98, 1318.5, 0,
      1174.66, 1479.98, 1567.98, 1479.98, 1174.66, 987.77, 783.99, 0,
      880.0, 1046.5, 1318.5, 1046.5, 880.0, 1318.5, 1046.5, 0,
      698.46, 880.0, 1046.5, 1318.5, 1567.98, 0, 1318.5, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
];

export class DreamyMusicPlayer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.inputBus = null;
    this.isMuted = false;
    this.isStarted = false;
    this.loopTimer = null;
    this.stepIndex = 0;
    this.trackIndex = 0;
  }

  getCurrentTrack() {
    return MUSIC_TRACKS[this.trackIndex];
  }

  ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.24;

    const warmthFilter = this.ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 2800;
    warmthFilter.Q.value = 0.6;

    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.34;
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.value = 0.26;
    const delayWet = this.ctx.createGain();
    delayWet.gain.value = 0.22;

    this.delayNode.connect(delayFeedback);
    delayFeedback.connect(this.delayNode);
    this.delayNode.connect(delayWet);

    warmthFilter.connect(this.masterGain);
    warmthFilter.connect(this.delayNode);
    delayWet.connect(this.masterGain);

    this.masterGain.connect(this.ctx.destination);
    this.inputBus = warmthFilter;
  }

  start() {
    this.ensureContext();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.isStarted) return;
    this.isStarted = true;
    this._scheduleLoop();
  }

  _scheduleLoop() {
    if (this.loopTimer) clearInterval(this.loopTimer);
    const track = this.getCurrentTrack();
    this._tick();
    this.loopTimer = window.setInterval(() => this._tick(), track.stepMs);
  }

  setTrack(idx) {
    this.trackIndex = ((idx % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    this.stepIndex = 0;
    if (this.isStarted) {
      this._scheduleLoop();
    }
    return this.getCurrentTrack();
  }

  nextTrack() {
    return this.setTrack(this.trackIndex + 1);
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (!this.ctx && !muted) {
      this.start();
    }
    if (this.ctx && this.masterGain) {
      if (this.ctx.state === 'suspended' && !muted) {
        this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.24, now, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  playSfx(type) {
    if (this.isMuted) return;
    this.ensureContext();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;

    if (type === 'checkpoint') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._playBellNote(f, now + i * 0.06, 0.35, 0.09, 'triangle');
      });
    } else if (type === 'bounce') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.18);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._playBellNote(f, now + i * 0.08, 0.65, 0.11, 'triangle');
      });
    } else if (type === 'pop') {
      this._playBellNote(880, now, 0.14, 0.08, 'sine');
    } else if (type === 'miss') {
      this._playBellNote(220, now, 0.22, 0.08, 'triangle');
    }
  }

  _tick() {
    if (!this.ctx || this.ctx.state !== 'running' || this.isMuted) {
      this.stepIndex = (this.stepIndex + 1) % 32;
      return;
    }

    const now = this.ctx.currentTime;
    const step = this.stepIndex;
    const track = this.getCurrentTrack();

    if (step % 8 === 0) {
      const chordIdx = Math.floor(step / 8) % track.chords.length;
      const chord = track.chords[chordIdx];
      chord.forEach((freq, i) => {
        this._playPadNote(freq * 0.5, now + i * 0.03, (track.stepMs / 1000) * 7.8, 0.055);
      });
    }

    const melodyFreq = track.melody[step % track.melody.length];
    if (melodyFreq > 0) {
      this._playBellNote(melodyFreq, now, 0.85, 0.05, track.leadType);
    }

    if (track.percussion) {
      if (step % 4 === 0) this._playSoftKick(now);
      if (step % 4 === 2) this._playSoftHat(now);
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
  }

  _playSoftKick(startTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.12);
    gain.gain.setValueAtTime(0.08, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  _playSoftHat(startTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4200, startTime);
    gain.gain.setValueAtTime(0.015, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.05);
  }

  _playPadNote(freq, startTime, duration, peakGain) {
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.002, startTime);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.25;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(this.inputBus);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  _playBellNote(freq, startTime, duration, peakGain, wave = 'sine') {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.inputBus);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}
