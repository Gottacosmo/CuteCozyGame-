/**
 * Procedural dreamy cutecore background music using the Web Audio API.
 * Plays a soft looping pastel chord progression + music-box sparkles
 * without requiring external audio files.
 */
export class DreamyMusicPlayer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.isMuted = false;
    this.isStarted = false;
    this.loopTimer = null;
    this.stepIndex = 0;

    // 80 BPM -> 16th note ~ 187.5 ms, 8th note ~ 375 ms
    this.stepMs = 375;

    // Dreamy cutecore progression: Fmaj9 -> Em7 -> Dm9 -> Cmaj9
    this.chords = [
      [349.23, 440.0, 523.25, 659.25, 783.99], // Fmaj9
      [329.63, 392.0, 493.88, 587.33],         // Em7
      [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
      [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    ];

    // Gentle pastel melody notes (Hz) across 32 eighth-note steps (0 = rest)
    this.melody = [
      1046.5, 0, 1318.5, 1174.66, 0, 880.0, 1046.5, 0,
      987.77, 0, 1174.66, 987.77, 0, 783.99, 880.0, 0,
      880.0, 0, 1046.5, 1318.5, 0, 1174.66, 1046.5, 0,
      783.99, 0, 987.77, 1046.5, 0, 1318.5, 0, 0,
    ];
  }

  ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.24;

    // Warm low-pass filter so everything sounds cozy and rounded
    const warmthFilter = this.ctx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.value = 2600;
    warmthFilter.Q.value = 0.6;

    // Soft stereo-feel echo
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.36;
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.value = 0.28;
    const delayWet = this.ctx.createGain();
    delayWet.gain.value = 0.24;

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
    this._tick();
    this.loopTimer = window.setInterval(() => this._tick(), this.stepMs);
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

  _tick() {
    if (!this.ctx || this.ctx.state !== 'running' || this.isMuted) {
      this.stepIndex = (this.stepIndex + 1) % 32;
      return;
    }

    const now = this.ctx.currentTime;
    const step = this.stepIndex;

    // Trigger soft pad chord every 8 steps (one bar)
    if (step % 8 === 0) {
      const chordIdx = Math.floor(step / 8) % this.chords.length;
      const chord = this.chords[chordIdx];
      chord.forEach((freq, i) => {
        // Slight gentle arpeggiated strum
        this._playPadNote(freq * 0.5, now + i * 0.035, 2.9, 0.065);
      });
    }

    // Trigger soft music-box melody note
    const melodyFreq = this.melody[step % this.melody.length];
    if (melodyFreq > 0) {
      this._playBellNote(melodyFreq, now, 1.1, 0.055);
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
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
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.22);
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

  _playBellNote(freq, startTime, duration, peakGain) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.inputBus);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}
