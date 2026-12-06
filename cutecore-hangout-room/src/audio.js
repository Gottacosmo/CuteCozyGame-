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
  {
    id: 'sakura_rain_harp',
    name: 'Sakura Rain Harp',
    stepMs: 360,
    chords: [
      [293.66, 369.99, 440.0, 554.37],
      [246.94, 293.66, 369.99, 440.0],
      [392.0, 493.88, 587.33, 739.99],
      [220.0, 277.18, 329.63, 440.0],
    ],
    melody: [
      1174.66, 0, 1479.98, 1318.5, 1174.66, 0, 987.77, 880.0,
      739.99, 0, 880.0, 1174.66, 987.77, 0, 0, 0,
      1479.98, 1318.5, 1174.66, 0, 987.77, 1174.66, 880.0, 0,
      739.99, 880.0, 987.77, 1174.66, 1318.5, 0, 1174.66, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'neon_synthwave',
    name: 'Neon Cyber Synthwave',
    stepMs: 245,
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 349.23],
      [164.81, 196.0, 246.94, 329.63],
    ],
    melody: [
      880.0, 0, 1046.5, 987.77, 783.99, 0, 659.25, 0,
      698.46, 0, 880.0, 783.99, 659.25, 0, 523.25, 0,
      783.99, 987.77, 1174.66, 0, 987.77, 783.99, 659.25, 0,
      659.25, 783.99, 880.0, 1046.5, 880.0, 0, 783.99, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'paris_morning_jazz',
    name: 'Paris Morning Jazz',
    stepMs: 390,
    chords: [
      [293.66, 349.23, 440.0, 523.25, 659.25],
      [392.0, 493.88, 587.33, 698.46],
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [220.0, 277.18, 329.63, 392.0],
    ],
    melody: [
      880.0, 1046.5, 0, 987.77, 783.99, 0, 698.46, 659.25,
      587.33, 783.99, 0, 698.46, 659.25, 0, 523.25, 0,
      659.25, 783.99, 987.77, 0, 880.0, 783.99, 659.25, 0,
      554.37, 659.25, 880.0, 0, 783.99, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'tropical_marimba',
    name: 'Tropical Lagoon Groove',
    stepMs: 270,
    chords: [
      [349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33],
      [329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63],
    ],
    melody: [
      698.46, 880.0, 1046.5, 0, 880.0, 1046.5, 1174.66, 0,
      783.99, 987.77, 1174.66, 0, 1046.5, 987.77, 783.99, 0,
      659.25, 783.99, 987.77, 0, 880.0, 783.99, 659.25, 0,
      523.25, 659.25, 880.0, 0, 783.99, 659.25, 523.25, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'kyoto_bamboo_flute',
    name: 'Kyoto Zen Bamboo',
    stepMs: 410,
    chords: [
      [293.66, 329.63, 440.0, 587.33],
      [246.94, 293.66, 392.0, 493.88],
      [220.0, 293.66, 329.63, 440.0],
      [196.0, 246.94, 293.66, 392.0],
    ],
    melody: [
      1174.66, 0, 987.77, 0, 880.0, 783.99, 587.33, 0,
      783.99, 880.0, 0, 987.77, 783.99, 0, 587.33, 0,
      659.25, 783.99, 880.0, 0, 1174.66, 0, 987.77, 0,
      783.99, 659.25, 587.33, 0, 587.33, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'cairo_golden_sands',
    name: 'Cairo Golden Mirage',
    stepMs: 330,
    chords: [
      [293.66, 369.99, 440.0, 523.25],
      [311.13, 392.0, 466.16, 587.33],
      [293.66, 369.99, 440.0],
      [261.63, 329.63, 392.0],
    ],
    melody: [
      587.33, 622.25, 739.99, 783.99, 932.33, 783.99, 739.99, 0,
      783.99, 739.99, 622.25, 587.33, 622.25, 0, 587.33, 0,
      880.0, 932.33, 1174.66, 0, 932.33, 880.0, 739.99, 0,
      622.25, 739.99, 587.33, 0, 587.33, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'starlight_lullaby',
    name: 'Midnight Starlight Lullaby',
    stepMs: 440,
    chords: [
      [261.63, 329.63, 493.88],
      [220.0, 261.63, 392.0],
      [174.61, 220.0, 329.63],
      [196.0, 246.94, 392.0],
    ],
    melody: [
      1046.5, 0, 783.99, 0, 659.25, 0, 523.25, 0,
      659.25, 0, 783.99, 0, 880.0, 0, 0, 0,
      1046.5, 0, 987.77, 0, 880.0, 0, 783.99, 0,
      659.25, 0, 587.33, 0, 523.25, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'sugar_cloud_disco',
    name: 'Sugar Cloud Disco',
    stepMs: 240,
    chords: [
      [246.94, 293.66, 369.99, 440.0],
      [329.63, 392.0, 493.88, 587.33],
      [220.0, 277.18, 329.63, 392.0],
      [293.66, 369.99, 440.0, 554.37],
    ],
    melody: [
      987.77, 0, 1174.66, 987.77, 739.99, 0, 880.0, 0,
      987.77, 1174.66, 1318.5, 0, 1174.66, 987.77, 783.99, 0,
      880.0, 0, 1108.73, 880.0, 659.25, 0, 783.99, 0,
      739.99, 880.0, 1174.66, 1479.98, 1174.66, 0, 987.77, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'nordic_aurora_pad',
    name: 'Nordic Aurora Borealis',
    stepMs: 420,
    chords: [
      [220.0, 261.63, 329.63, 493.88],
      [196.0, 246.94, 293.66, 440.0],
      [174.61, 220.0, 261.63, 392.0],
      [164.81, 196.0, 246.94, 329.63],
    ],
    melody: [
      987.77, 0, 0, 880.0, 659.25, 0, 0, 0,
      880.0, 0, 783.99, 0, 587.33, 0, 0, 0,
      783.99, 0, 659.25, 0, 523.25, 0, 0, 0,
      659.25, 0, 783.99, 0, 880.0, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'velvet_gothic_waltz',
    name: 'Velvet Manor Nocturne',
    stepMs: 340,
    chords: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [164.81, 207.65, 246.94],
    ],
    melody: [
      659.25, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25, 0,
      587.33, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 0,
      523.25, 659.25, 880.0, 783.99, 659.25, 523.25, 440.0, 0,
      493.88, 659.25, 830.61, 987.77, 880.0, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'triangle',
  },
  {
    id: 'coffee_house_acoustic',
    name: 'Coffee House Chill',
    stepMs: 365,
    chords: [
      [261.63, 329.63, 392.0, 440.0],
      [293.66, 349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33, 659.25],
      [261.63, 329.63, 392.0, 493.88],
    ],
    melody: [
      659.25, 0, 783.99, 880.0, 0, 783.99, 659.25, 0,
      587.33, 0, 698.46, 880.0, 0, 783.99, 698.46, 0,
      783.99, 987.77, 1046.5, 0, 987.77, 783.99, 659.25, 0,
      523.25, 659.25, 783.99, 0, 659.25, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'moonbase_ambient',
    name: 'Lunar Station Orbit',
    stepMs: 395,
    chords: [
      [246.94, 369.99, 493.88],
      [220.0, 329.63, 440.0],
      [196.0, 293.66, 392.0],
      [185.0, 277.18, 369.99],
    ],
    melody: [
      1479.98, 0, 1174.66, 0, 987.77, 0, 1174.66, 0,
      1318.5, 0, 1108.73, 0, 880.0, 0, 0, 0,
      1174.66, 0, 987.77, 0, 783.99, 0, 987.77, 0,
      1108.73, 0, 987.77, 0, 739.99, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'candy_coaster_pop',
    name: 'Carnival Candy Coaster',
    stepMs: 225,
    chords: [
      [261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33],
      [261.63, 329.63, 392.0],
    ],
    melody: [
      1046.5, 1174.66, 1318.5, 1567.98, 1318.5, 1174.66, 1046.5, 0,
      1396.91, 1318.5, 1174.66, 1046.5, 880.0, 1046.5, 1174.66, 0,
      1567.98, 1479.98, 1318.5, 1174.66, 987.77, 1174.66, 1318.5, 0,
      1046.5, 1318.5, 1567.98, 0, 1046.5, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'maple_drive_cruiser',
    name: 'Maplecrest Sunday Drive',
    stepMs: 295,
    chords: [
      [329.63, 392.0, 493.88, 659.25],
      [293.66, 369.99, 440.0, 587.33],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0, 587.33],
    ],
    melody: [
      783.99, 987.77, 1174.66, 0, 987.77, 880.0, 783.99, 0,
      739.99, 880.0, 1174.66, 0, 880.0, 739.99, 659.25, 0,
      659.25, 783.99, 987.77, 0, 880.0, 783.99, 659.25, 0,
      587.33, 739.99, 880.0, 1174.66, 987.77, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'vaporwave_sunset',
    name: '80s Vaporwave Dream',
    stepMs: 360,
    chords: [
      [277.18, 349.23, 415.3, 523.25],
      [261.63, 311.13, 392.0, 466.16],
      [233.08, 277.18, 349.23, 415.3],
      [207.65, 261.63, 311.13, 392.0],
    ],
    melody: [
      1046.5, 0, 932.33, 830.61, 0, 698.46, 783.99, 0,
      932.33, 0, 783.99, 622.25, 0, 698.46, 0, 0,
      830.61, 0, 698.46, 622.25, 0, 554.37, 622.25, 0,
      783.99, 0, 622.25, 523.25, 0, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'autumn_academia',
    name: 'Autumn Library Piano',
    stepMs: 380,
    chords: [
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [261.63, 329.63, 392.0, 523.25],
      [196.0, 246.94, 293.66, 392.0],
    ],
    melody: [
      880.0, 783.99, 659.25, 0, 523.25, 659.25, 783.99, 0,
      698.46, 659.25, 523.25, 0, 440.0, 523.25, 659.25, 0,
      783.99, 880.0, 1046.5, 0, 880.0, 783.99, 659.25, 0,
      587.33, 659.25, 783.99, 0, 587.33, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'sine',
  },
  {
    id: 'winter_icicle_chime',
    name: 'Winter Rink Chimes',
    stepMs: 310,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [246.94, 293.66, 392.0, 493.88],
      [220.0, 261.63, 329.63, 440.0],
      [196.0, 261.63, 329.63, 392.0],
    ],
    melody: [
      1567.98, 0, 1318.5, 1174.66, 1046.5, 0, 1318.5, 0,
      1479.98, 0, 1174.66, 987.77, 783.99, 0, 987.77, 0,
      1318.5, 0, 1046.5, 880.0, 783.99, 0, 880.0, 0,
      1046.5, 1174.66, 1318.5, 0, 1046.5, 0, 0, 0,
    ],
    percussion: false,
    leadType: 'triangle',
  },
  {
    id: 'sunflower_breeze',
    name: 'Sunflower Meadow Folk',
    stepMs: 285,
    chords: [
      [293.66, 369.99, 440.0],
      [392.0, 493.88, 587.33],
      [220.0, 277.18, 329.63],
      [293.66, 369.99, 440.0],
    ],
    melody: [
      587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 587.33, 0,
      783.99, 987.77, 1174.66, 987.77, 783.99, 659.25, 587.33, 0,
      659.25, 880.0, 1108.73, 880.0, 659.25, 554.37, 440.0, 0,
      587.33, 739.99, 880.0, 0, 1174.66, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'sine',
  },
  {
    id: 'skatepark_hiphop',
    name: 'Sunset Skatepark Bounce',
    stepMs: 260,
    chords: [
      [220.0, 261.63, 329.63],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
    ],
    melody: [
      880.0, 0, 659.25, 880.0, 1046.5, 0, 880.0, 0,
      783.99, 0, 659.25, 783.99, 1046.5, 0, 783.99, 0,
      698.46, 0, 587.33, 698.46, 987.77, 0, 783.99, 0,
      659.25, 0, 523.25, 659.25, 880.0, 0, 0, 0,
    ],
    percussion: true,
    leadType: 'triangle',
  },
  {
    id: 'peach_sorbet_house',
    name: 'Peach Sorbet House',
    stepMs: 250,
    chords: [
      [349.23, 440.0, 523.25, 659.25],
      [293.66, 349.23, 440.0, 523.25],
      [261.63, 329.63, 392.0, 493.88],
      [392.0, 493.88, 587.33, 698.46],
    ],
    melody: [
      1046.5, 0, 880.0, 1046.5, 1318.5, 0, 1046.5, 0,
      1174.66, 0, 1046.5, 880.0, 698.46, 0, 880.0, 0,
      783.99, 0, 987.77, 1046.5, 1318.5, 0, 987.77, 0,
      1046.5, 1174.66, 1318.5, 1567.98, 1318.5, 0, 1046.5, 0,
    ],
    percussion: true,
    leadType: 'sine',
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
    } else if (type === 'horn') {
      [349.23, 440.0].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.26);
      });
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
