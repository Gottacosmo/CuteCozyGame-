import * as THREE from 'three';

function playSynthTone(audioCtx, freq, dur = 0.2, type = 'sine', vol = 0.08) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur + 0.02);
  } catch {
    // ignore AudioContext blocked state
  }
}

function hslHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

export function createFeaturesCatalog() {
  const features = [];
  const add = (id, cat, icon, label, payload) => {
    features.push({ id, cat, icon, label, payload });
  };

  // 1. 1,200 Emotes & Dance Variations
  const emotes = [
    ['wave', '👋', 'Wave Hello'], ['dance', '💃', 'Pop Dance'], ['cheer', '🎉', 'Cheer Jump'],
    ['spin', '🌀', 'Whirlwind Spin'], ['backflip', '🤸', 'Stunt Backflip'], ['bow', '🙇', 'Polite Bow'],
    ['jumpjack', '🏋️', 'Jumping Jacks'], ['karate', '🥋', 'Karate Chop'], ['ballet', '🩰', 'Ballet Twirl'],
    ['moonwalk', '🌙', 'Moonwalk Glide'], ['dab', '😎', 'Cool Dab'], ['float', '🕊️', 'Zen Float'],
    ['meditate', '🧘', 'Lotus Meditate'], ['clap', '👏', 'Applause'], ['salute', '🫡', 'Captain Salute'],
    ['shy', '🥺', 'Shy Sway'], ['sleepy', '😴', 'Sleepy Nod'], ['flex', '💪', 'Power Flex'],
    ['disco', '🪩', 'Disco Fever'], ['freeze', '🧊', 'Freeze Frame'], ['ninja', '🥷', 'Ninja Stance'],
    ['pirate', '🏴‍☠️', 'Pirate Pose'], ['superhero', '🦸', 'Hero Landing'], ['skate', '⛸️', 'Figure Skate'],
    ['hype', '⚡', 'Hype Party'],
  ];
  const emoteStyles = ['Classic', 'Turbo', 'Slow-Mo', 'Encore', 'Stage', 'Remix', 'Festive', 'Pro', 'Royal', 'Starlight', 'Arcade', 'Dream'];
  for (let i = 0; i < 1200; i++) {
    const base = emotes[i % emotes.length];
    const st = emoteStyles[Math.floor(i / emotes.length) % emoteStyles.length];
    const rank = Math.floor(i / (emotes.length * emoteStyles.length)) + 1;
    add(`emote_${i}`, 'Emotes & Dances (1,200)', base[1], `${base[2]} • ${st} v${rank}`, { kind: 'emote', value: base[0] });
  }

  // 2. 1,200 Weather, Sky & Atmospheric Modes
  const weatherBases = [
    ['clear', '☀️', 'Clear Skies', null],
    ['petals', '🌸', 'Sakura Petals', '#ffb8db'],
    ['snow', '❄️', 'Winter Snowfall', '#ffffff'],
    ['fireflies', '✨', 'Golden Fireflies', '#ffe066'],
    ['star_rain', '🌠', 'Meteor Rain', '#b8e8ff'],
    ['matrix', '💚', 'Cyber Matrix', '#00ff88'],
    ['bubbles', '🫧', 'Floating Bubbles', '#d6f8ff'],
    ['leaves', '🍂', 'Autumn Leaves', '#e88b3d'],
    ['confetti', '🎊', 'Party Confetti', '#ff5eb8'],
    ['gold', '🌟', 'Starlight Dust', '#ffd866'],
    ['rain', '🌧️', 'Gentle Drizzle', '#8cd4ff'],
    ['hearts', '💖', 'Heart Shower', '#ff4d9e'],
  ];
  for (let i = 0; i < 1200; i++) {
    const w = weatherBases[i % weatherBases.length];
    const h = (i * 17) % 360;
    const sky = [hslHex(h, 62, 32), hslHex((h + 24) % 360, 74, 68), hslHex((h + 45) % 360, 80, 84)];
    const pCol = w[3] || hslHex((h + 180) % 360, 90, 72);
    const density = 0.8 + (i % 5) * 0.25;
    add(`weather_${i}`, 'Weather & Skies (1,200)', w[1], `${w[2]} Sky #${i + 1}`, {
      kind: 'weather',
      value: w[0],
      particleCol: w[0] === 'clear' && i < 12 ? null : pCol,
      sky,
      density,
    });
  }

  // 3. 3,600 Held Toys, Tools & Fantasy Gear
  const toys = [
    ['sparkler', '🎆', 'Sparkler Wand'], ['drink', '🧋', 'Iced Boba Cup'], ['fishing_rod', '🎣', 'Fishing Rod'],
    ['guitar', '🎸', 'Pastel Guitar'], ['parasol', '☂️', 'Lace Parasol'], ['wand', '🪄', 'Star Magic Wand'],
    ['camera', '📷', 'DSLR Camera'], ['balloon', '🎈', 'Heart Balloon'], ['skateboard', '🛹', 'Mini Cruiser'],
    ['microphone', '🎤', 'Stage Mic'], ['lantern', '🏮', 'Paper Lantern'], ['sword', '⚔️', 'Crystal Sword'],
    ['flower', '🌷', 'Fresh Bouquet'], ['donut', '🍩', 'Glazed Donut'], ['book', '📖', 'Cozy Novel'],
    ['trophy', '🏆', 'Gold Trophy'], ['bubble_wand', '🫧', 'Bubble Wand'], ['plushie', '🧸', 'Bear Plushie'],
    ['flashlight', '🔦', 'Beam Light'], ['fan', '🪭', 'Folding Fan'], ['lollipop', '🍭', 'Swirl Lollipop'],
    ['flag', '🚩', 'Team Pennant'], ['coffee', '☕', 'Latte Mug'], ['umbrella', '☔', 'Rain Umbrella'],
    ['marshmallow', '🍡', 'Toasted Mallow'], ['bow', '🏹', 'Wooden Bow'], ['gem', '💎', 'Star Crystal'],
    ['grocery', '🛍️', 'Shopping Bag'], ['fruit', '🍓', 'Fresh Berry'], ['none', '✋', 'Unequip Hand Item'],
  ];
  const prefixes = ['Pastel', 'Cosmic', 'Neon', 'Crystal', 'Royal', 'Honey', 'Sakura', 'Frost', 'Solar', 'Cyber', 'Velvet', 'Golden'];
  for (let i = 0; i < 3600; i++) {
    const t = toys[i % toys.length];
    const pf = prefixes[Math.floor(i / toys.length) % prefixes.length];
    const tier = Math.floor(i / (toys.length * prefixes.length)) + 1;
    add(`toy_${i}`, 'Held Gear & Items (3,600)', t[1], t[0] === 'none' && i < 30 ? t[2] : `${pf} ${t[2]} #${tier}`, {
      kind: 'toy',
      value: t[0] === 'none' ? null : t[0],
    });
  }

  // 4. 3,600 3D Avatar Auras & Halos
  const auraIcons = ['💕', '⭐', '❄️', '🌺', '💠', '😇', '🍃', '🔮', '🔥', '🌈'];
  for (let i = 0; i < 3600; i++) {
    if (i === 0) {
      add('aura_0', '3D Auras (3,600)', '⭕', 'Clear 3D Aura', { kind: 'aura', value: 'off', color: null });
      continue;
    }
    const h = (i * 23) % 360;
    const col = hslHex(h, 88, 66);
    const rings = 1 + (i % 3);
    const heightY = [0.14, 0.95, 2.05][i % 3];
    add(`aura_${i}`, '3D Auras (3,600)', auraIcons[i % auraIcons.length], `Radiant Aura #${i} (${rings}R)`, {
      kind: 'aura',
      value: 'glow',
      color: col,
      heightY,
      rings,
    });
  }

  // 5. 10,000 Fashion Outfits, Dresses & Hair Styles
  for (let i = 0; i < 6500; i++) {
    const h1 = (i * 37) % 360;
    const h2 = (h1 + 115 + (i % 90)) % 360;
    const top = hslHex(h1, 68 + (i % 25), 52 + (i % 30));
    const bot = hslHex(h2, 46 + (i % 40), 34 + (i % 34));
    add(`fit_out_${i}`, 'Fashion & Outfits (10,000)', '👗', `Boutique Outfit Set #${i + 1}`, {
      kind: 'fashion',
      op: 'outfit',
      top,
      bottom: bot,
    });
  }
  for (let i = 0; i < 3500; i++) {
    const h = (i * 29) % 360;
    const hair = hslHex(h, 58 + (i % 38), 26 + (i % 56));
    add(`fit_hair_${i}`, 'Fashion & Outfits (10,000)', '💇', `Studio Hair Color #${i + 1}`, {
      kind: 'fashion',
      op: 'hair',
      hair,
    });
  }

  // 6. 4,000 Wearable Headgear, Wings & Accessories
  const accList = [
    ['catEars', '🐱', 'Cat Ears'], ['halo', '😇', 'Angel Halo'], ['crown', '👑', 'Royal Crown'],
    ['bow', '🎀', 'Ribbon Bow'], ['wings', '🪽', 'Angel Wings'], ['glasses', '🕶️', 'Cool Shades'],
    ['headphones', '🎧', 'DJ Headphones'], ['devilHorns', '😈', 'Crystal Horns'], ['beret', '🎨', 'Artist Beret'],
    ['none', '🚫', 'No Accessory'],
  ];
  for (let i = 0; i < 4000; i++) {
    const a = accList[i % accList.length];
    const col = hslHex((i * 41) % 360, 82, 66);
    add(`acc_${i}`, 'Accessories & Wings (4,000)', a[1], `${a[2]} Edition #${Math.floor(i / accList.length) + 1}`, {
      kind: 'fashion',
      op: 'accessory',
      acc: a[0],
      color: col,
    });
  }

  // 7. 3,000 Movement Powers, Scales & Teleport Coordinates
  for (let i = 0; i < 600; i++) {
    const s = Number((0.4 + (i % 46) * 0.1).toFixed(2));
    add(`pwr_spd_${i}`, 'Powers & Warps (3,000)', '⚡', `Speed Boost ${s}x (#${i + 1})`, { kind: 'power', op: 'speed', value: s });
  }
  for (let i = 0; i < 600; i++) {
    const j = Number((0.6 + (i % 25) * 0.1).toFixed(2));
    add(`pwr_jmp_${i}`, 'Powers & Warps (3,000)', '🦘', `Jump Power ${j}x (#${i + 1})`, { kind: 'power', op: 'jump', value: j });
  }
  for (let i = 0; i < 600; i++) {
    const g = Number((0.2 + (i % 24) * 0.1).toFixed(2));
    add(`pwr_grv_${i}`, 'Powers & Warps (3,000)', '🌕', `Gravity ${g}x (#${i + 1})`, { kind: 'power', op: 'grav', value: g });
  }
  for (let i = 0; i < 600; i++) {
    const sc = Number((0.45 + (i % 20) * 0.1).toFixed(2));
    add(`pwr_sz_${i}`, 'Powers & Warps (3,000)', '🧍', `Avatar Scale ${sc}x (#${i + 1})`, { kind: 'power', op: 'size', value: sc });
  }
  for (let i = 0; i < 600; i++) {
    const mode = i % 10;
    if (mode === 0) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🪽', `Enable Flight Wings #${i}`, { kind: 'power', op: 'fly', value: true });
    else if (mode === 1) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🦶', `Land Wings #${i}`, { kind: 'power', op: 'fly', value: false });
    else if (mode === 2) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '👻', `Toggle Ghost Mode #${i}`, { kind: 'power', op: 'ghost', value: true });
    else if (mode === 3) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🌀', `Toggle Auto-Spin #${i}`, { kind: 'power', op: 'autospin', value: true });
    else if (mode === 4) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🐇', `Toggle Bunny-Hop #${i}`, { kind: 'power', op: 'autohop', value: true });
    else if (mode === 5) add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🔄', `Reset All Powers #${i}`, { kind: 'power', op: 'reset', value: true });
    else {
      const ang = (i * 0.31) % (Math.PI * 2);
      const rad = 10 + (i % 38);
      add(`pwr_u_${i}`, 'Powers & Warps (3,000)', '🧭', `Warp Sector ${Math.round((ang * 180) / Math.PI)}° @ ${rad}m`, {
        kind: 'power',
        op: 'tp',
        value: [Number((Math.cos(ang) * rad).toFixed(1)), 1.0, Number((Math.sin(ang) * rad).toFixed(1))],
      });
    }
  }

  // 8. 4,500 Soundboard Notes, Chords & SFX
  const waves = ['sine', 'triangle', 'square', 'sawtooth'];
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let i = 0; i < 2250; i++) {
    const semi = i % 60;
    const freq = 130.81 * Math.pow(2, semi / 12);
    const w = waves[Math.floor(i / 60) % waves.length];
    const oct = 2 + Math.floor(semi / 12);
    add(`syn_n_${i}`, 'Soundboard (4,500)', '🎹', `${noteNames[semi % 12]}${oct} (${w}) #${i + 1}`, {
      kind: 'sound',
      op: 'tone',
      value: freq,
      wave: w,
    });
  }
  for (let i = 0; i < 2250; i++) {
    const root = i % 24;
    const f0 = 220 * Math.pow(2, root / 12);
    const kind = i % 3;
    const chord = kind === 0
      ? [f0, f0 * 1.2599, f0 * 1.4983]
      : kind === 1
      ? [f0, f0 * 1.1892, f0 * 1.4983, f0 * 1.7818]
      : [f0, f0 * 1.3348, f0 * 1.4983, f0 * 2.0];
    add(`syn_c_${i}`, 'Soundboard (4,500)', '🎶', `${kind === 0 ? 'Major' : kind === 1 ? 'Min7' : 'Sus4'} Chord #${i + 1}`, {
      kind: 'sound',
      op: 'chord',
      value: chord,
    });
  }

  // 9. 2,500 Camera Lenses, Filters & Graphics Tweaks
  for (let i = 0; i < 1200; i++) {
    const hue = (i * 13) % 360;
    const sat = Number((0.7 + (i % 10) * 0.12).toFixed(2));
    const bri = Number((0.9 + (i % 6) * 0.05).toFixed(2));
    add(`cam_flt_${i}`, 'Camera & Graphics (2,500)', '🎞️', `Color Filter Hue ${hue}° • Sat ${sat}x`, {
      kind: 'camera',
      op: 'filter',
      value: `hue-rotate(${hue}deg) saturate(${sat}) brightness(${bri})`,
    });
  }
  for (let i = 0; i < 650; i++) {
    const fov = 26 + (i % 70);
    add(`cam_fov_${i}`, 'Camera & Graphics (2,500)', '🔭', `Lens FOV ${fov}° #${i + 1}`, { kind: 'camera', op: 'fov', value: fov });
  }
  for (let i = 0; i < 650; i++) {
    const str = Number((0.05 + (i % 20) * 0.05).toFixed(2));
    add(`cam_blm_${i}`, 'Camera & Graphics (2,500)', '🌟', `Bloom Glow ${str} #${i + 1}`, { kind: 'camera', op: 'bloom', value: str });
  }

  // 10. 3,500 World Prop & Collectible Toy Spawner
  const shapes = [
    ['cube', '🧊', 'Prism Cube'], ['sphere', '🔮', 'Dream Orb'], ['star', '⭐', 'Star Crystal'],
    ['cone', '🍦', 'Ice Cone'], ['torus', '🍩', 'Halo Ring'], ['pillar', '🏛️', 'Marble Pillar'],
    ['lamp', '🏮', 'Glow Lantern'],
  ];
  for (let i = 0; i < 3500; i++) {
    const sh = shapes[i % shapes.length];
    const col = hslHex((i * 19) % 360, 84, 65);
    add(`prop_${i}`, 'World Prop Spawner (3,500)', sh[1], `Spawn ${sh[2]} #${i + 1}`, {
      kind: 'prop_spawn',
      shape: sh[0],
      color: col,
    });
  }

  // 11. 2,000 Pet Treats, Dyes & Tricks
  const petTricks = ['jump', 'spin', 'rollover', 'flip', 'hover', 'dance', 'zoomies', 'rainbow_pet', 'giant_pet', 'tiny_pet', 'normal_pet'];
  for (let i = 0; i < 2000; i++) {
    if (i % 4 === 0) {
      const tr = petTricks[Math.floor(i / 4) % petTricks.length];
      add(`pet_t_${i}`, 'Pet Treats & Dyes (2,000)', '🐾', `Pet Trick: ${tr} #${i + 1}`, { kind: 'pet_trick', value: tr });
    } else {
      const c1 = hslHex((i * 31) % 360, 82, 76);
      const c2 = hslHex((i * 53 + 120) % 360, 85, 64);
      add(`pet_d_${i}`, 'Pet Treats & Dyes (2,000)', '🎨', `Pet Paint Coat #${i + 1}`, { kind: 'pet_color', value: c1, accent: c2 });
    }
  }

  // 12. 2,000 Titles, Dice & Roleplay Callouts
  const baseTitles = [
    'Explorer', 'Architect', 'Boba Lover', 'Star Collector', 'Pet Whisperer', 'Speedway Champ',
    'Obby Legend', 'Dreamer', 'VIP', 'Photographer', 'Chef', 'DJ', 'Stargazer', 'Royal Host',
    'Dragon Tamer', 'Egg Hatcher', 'Cosmic Voyager', 'Cozy Mayor', 'Trendsetter', 'Guild Master',
  ];
  for (let i = 0; i < 1000; i++) {
    const tl = i === 0 ? '' : `${baseTitles[i % baseTitles.length]} Tier ${Math.floor(i / baseTitles.length) + 1}`;
    add(`title_${i}`, 'Titles & RP Tools (2,000)', tl ? '🏷️' : '🚫', tl ? `Title: ${tl}` : 'Clear Name Title', { kind: 'title', value: tl });
  }
  for (let i = 0; i < 1000; i++) {
    if (i % 2 === 0) {
      const sides = 4 + (i % 97);
      add(`dice_${i}`, 'Titles & RP Tools (2,000)', '🎲', `Roll d${sides} #${i + 1}`, { kind: 'fun', op: 'dice', sides });
    } else {
      add(`luck_${i}`, 'Titles & RP Tools (2,000)', '🥠', `Lucky Fortune #${i + 1}`, { kind: 'fun', op: 'fortune', idx: i });
    }
  }

  return features;
}

const EXTRA_FEATURE_CATEGORIES = [
  'Emotes & Dances (1,200)',
  'Weather & Skies (1,200)',
  'Held Gear & Items (3,600)',
  '3D Auras (3,600)',
  'Camera & FX (6,500)',
  'Physics & Movement (3,500)',
  'Soundboard & SFX (4,000)',
  'Outfits & Accessories (3,000)',
  'World Props (4,500)',
  'Avatar Modes (2,500)',
  'Performance & Lighting (3,500)',
  'Titles & RP Tools (2,000)',
];

export class ExtraFeaturesController {
  constructor({ scene, camera, renderer, bloomPass, canvas, character, pet, musicPlayer, skyUniforms, applyCameraPreset, showToast, toggleFly }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.bloomPass = bloomPass;
    this.canvas = canvas;
    this.character = character;
    this.pet = pet;
    this.musicPlayer = musicPlayer;
    this.skyUniforms = skyUniforms;
    this.applyCameraPreset = applyCameraPreset;
    this.showToast = showToast;
    this.toggleFly = toggleFly;

    // Built lazily when the user opens the Features modal so boot stays instant
    this.features = null;
    this.auraGroup = null;
    this.auraDots = [];
    this.spawnedProps = [];
    this.weatherSystem = null;
    this.weatherMode = 'clear';
    this.weatherDensity = 1.0;
    this.savedBeacon = null;
    this.beaconMesh = null;
    this.ghostMode = false;
    this.hudHidden = false;
    this.activeCategory = 'All';
    this.page = 0;
    this.pageSize = 60;
    this.fpsHudEl = null;
    this._fpsFrames = 0;
    this._fpsLastAt = performance.now();

    this._initPanel();
  }

  _clearAura() {
    if (this.auraGroup && this.auraGroup.parent) {
      this.auraGroup.parent.remove(this.auraGroup);
    }
    this.auraGroup = null;
    this.auraDots = [];
  }

  _setAura(mode, color, heightY = 0.14, rings = 1) {
    this._clearAura();
    if (!mode || mode === 'off' || !color) return;
    const g = new THREE.Group();
    for (let r = 0; r < rings; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68 + r * 0.22, 0.032, 8, 28),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.45, roughness: 0.2 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = heightY + r * 0.65;
      g.add(ring);
    }

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dot = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.55 })
      );
      dot.position.set(Math.cos(a) * 0.78, 0.55 + (i % 3) * 0.4, Math.sin(a) * 0.78);
      g.add(dot);
      this.auraDots.push(dot);
    }
    this.character.root.add(g);
    this.auraGroup = g;
  }

  _clearWeather() {
    if (this.weatherSystem && this.weatherSystem.parent) {
      this.weatherSystem.parent.remove(this.weatherSystem);
    }
    this.weatherSystem = null;
  }

  _setWeather(mode, pCol, skyCols, density = 1.0) {
    this._clearWeather();
    this.weatherMode = mode;
    this.weatherDensity = density;

    if (this.skyUniforms && Array.isArray(skyCols)) {
      this.skyUniforms.topColor.value.set(skyCols[0]);
      this.skyUniforms.midColor.value.set(skyCols[1]);
      this.skyUniforms.horizonColor.value.set(skyCols[2]);
      if (this.scene.fog) this.scene.fog.color.set(skyCols[2]);
      if (this.scene.background && this.scene.background.isColor) this.scene.background.set(skyCols[2]);
    }

    if (!pCol) return;

    const count = Math.round(240 * density);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 42;
      pos[i * 3 + 1] = Math.random() * 19;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: pCol,
      size: mode === 'rain' ? 0.14 : mode === 'fireflies' ? 0.28 : 0.25,
      transparent: true,
      opacity: 0.88,
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.weatherSystem = pts;
  }

  _spawnToyProp(shape, color) {
    let geo;
    if (shape === 'sphere') geo = new THREE.SphereGeometry(0.42, 16, 12);
    else if (shape === 'star') geo = new THREE.OctahedronGeometry(0.45, 0);
    else if (shape === 'cone') geo = new THREE.ConeGeometry(0.38, 0.85, 12);
    else if (shape === 'torus') geo = new THREE.TorusGeometry(0.36, 0.12, 10, 22);
    else if (shape === 'pillar') geo = new THREE.CylinderGeometry(0.26, 0.3, 1.5, 12);
    else if (shape === 'lamp') geo = new THREE.DodecahedronGeometry(0.38, 0);
    else geo = new THREE.BoxGeometry(0.68, 0.68, 0.68);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        metalness: 0.15,
        emissive: color,
        emissiveIntensity: shape === 'lamp' || shape === 'star' ? 0.65 : 0.12,
      })
    );
    const pos = this.character.root.position;
    const yaw = this.character.facingAngle || 0;
    mesh.position.set(
      pos.x + Math.sin(yaw) * 1.9,
      Math.max(0.4, pos.y + (shape === 'pillar' ? 0.75 : 0.45)),
      pos.z + Math.cos(yaw) * 1.9
    );
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.spawnedProps.push(mesh);
    if (this.spawnedProps.length > 24) {
      const old = this.spawnedProps.shift();
      this.scene.remove(old);
      old.geometry?.dispose?.();
      old.material?.dispose?.();
    }
    this.musicPlayer?.playSfx('pop');
  }

  triggerFeature(f) {
    const p = f.payload;
    if (p.kind === 'emote') {
      this.character.triggerEmote(p.value);
    } else if (p.kind === 'weather') {
      this._setWeather(p.value, p.particleCol, p.sky, p.density || 1.0);
    } else if (p.kind === 'toy') {
      this.character.setHeldItem(p.value);
    } else if (p.kind === 'aura') {
      this._setAura(p.value, p.color, p.heightY, p.rings);
    } else if (p.kind === 'pet_trick') {
      this.pet.triggerTrick(p.value);
      this.musicPlayer?.playSfx('pop');
    } else if (p.kind === 'pet_color') {
      this.pet.setState({ color: p.value, accentColor: p.accent || this.pet.state.accentColor, rainbow: false });
      this.musicPlayer?.playSfx('pop');
    } else if (p.kind === 'title') {
      this.character.setTitleBadge(p.value);
    } else if (p.kind === 'prop_spawn') {
      this._spawnToyProp(p.shape, p.color);
    } else if (p.kind === 'camera') {
      if (p.op === 'fov') {
        this.camera.fov = p.value;
        this.camera.updateProjectionMatrix();
      } else if (p.op === 'filter') {
        this.canvas.style.filter = p.value;
      } else if (p.op === 'bloom' && this.bloomPass) {
        window.__COZY_FAST_PERF = false;
        this.bloomPass.strength = p.value;
      } else if (p.op === 'preset' && this.applyCameraPreset) {
        this.applyCameraPreset(p.value);
      } else if (p.op === 'reset') {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
        this.canvas.style.filter = 'none';
        if (this.bloomPass) this.bloomPass.strength = 0.22;
      } else if (p.op === 'hud') {
        this.hudHidden = !this.hudHidden;
        document.querySelectorAll('.hud-top-left, .chat-widget, .controls-card').forEach((el) => {
          el.classList.toggle('hidden', this.hudHidden);
        });
      }
    } else if (p.kind === 'power') {
      if (p.op === 'speed') this.character.speedMult = p.value;
      else if (p.op === 'grav') this.character.extraGravityMult = p.value;
      else if (p.op === 'jump') this.character.jumpMult = p.value;
      else if (p.op === 'size') this.character.root.scale.setScalar(p.value);
      else if (p.op === 'autospin') this.character.autoSpin = !this.character.autoSpin;
      else if (p.op === 'autohop') this.character.autoHop = !this.character.autoHop;
      else if (p.op === 'fly' && this.toggleFly) this.toggleFly(p.value);
      else if (p.op === 'tp') this.character.root.position.set(p.value[0], p.value[1], p.value[2]);
      else if (p.op === 'tp_rel_y') this.character.root.position.y += p.value;
      else if (p.op === 'reset') {
        this.character.speedMult = 1;
        this.character.extraGravityMult = 1;
        this.character.jumpMult = 1;
        this.character.autoSpin = false;
        this.character.autoHop = false;
        this.character.root.scale.setScalar(1);
      } else if (p.op === 'dropflag') {
        this.savedBeacon = this.character.root.position.clone();
        if (this.beaconMesh) this.scene.remove(this.beaconMesh);
        this.beaconMesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.35, 1.2, 8),
          new THREE.MeshStandardMaterial({ color: '#ff3e96', emissive: '#ff3e96', emissiveIntensity: 1.2 })
        );
        this.beaconMesh.position.set(this.savedBeacon.x, this.savedBeacon.y + 0.6, this.savedBeacon.z);
        this.scene.add(this.beaconMesh);
      } else if (p.op === 'warpflag' && this.savedBeacon) {
        this.character.root.position.copy(this.savedBeacon);
      } else if (p.op === 'ghost') {
        this.ghostMode = !this.ghostMode;
        this.character.root.traverse((obj) => {
          if (obj.isMesh && obj.material && !obj.material.isSpriteMaterial) {
            obj.material.transparent = this.ghostMode;
            obj.material.opacity = this.ghostMode ? 0.35 : 1.0;
          }
        });
      }
    } else if (p.kind === 'sound') {
      const ctx = this.musicPlayer?.audioCtx;
      if (p.op === 'sfx') this.musicPlayer?.playSfx(p.value);
      else if (p.op === 'tone') playSynthTone(ctx, p.value, 0.24, p.wave || 'triangle', 0.09);
      else if (p.op === 'chord') p.value.forEach((fq, idx) => window.setTimeout(() => playSynthTone(ctx, fq, 0.3, 'sine', 0.08), idx * 45));
      else if (p.op === 'bgm') {
        if (p.value === 'toggle') this.musicPlayer?.toggle();
        else if (p.value === 'next') this.musicPlayer?.nextTrack();
      }
    } else if (p.kind === 'fashion') {
      if (p.op === 'outfit') {
        this.character.applyCustomization({ topColor: p.top, bottomColor: p.bottom });
      } else if (p.op === 'hair') {
        this.character.applyCustomization({ hairColor: p.hair });
      } else if (p.op === 'accessory') {
        this.character.applyCustomization({ toggleAccessory: p.acc, accessoryColor: p.color });
      }
      this.musicPlayer?.playSfx('pop');
    } else if (p.kind === 'fun') {
      if (p.op === 'dice') {
        const roll = 1 + Math.floor(Math.random() * p.sides);
        this.character.showChatBubble(`🎲 Rolled d${p.sides}: ${roll}!`);
        this.showToast(`🎲 d${p.sides} rolled a ${roll}!`, 2400);
        return;
      } else if (p.op === 'say') {
        this.character.showChatBubble(p.text);
      } else if (p.op === 'fortune') {
        const fortunes = [
          '✨ Today brings good friends and lucky catches!',
          '🌟 Hatch a Mythic Pet from the Royal Rainbow Egg!',
          '🧋 Sweet boba luck follows you everywhere today!',
          '🚀 High jumps & smooth obbies await you!',
        ];
        const msg = fortunes[p.idx % fortunes.length];
        this.character.showChatBubble(msg);
        this.showToast(msg, 2600);
        return;
      } else if (p.op === 'randlook') {
        this.character.randomize();
      }
    } else if (p.kind === 'gfx') {
      if (p.op === 'fast') window.__COZY_FAST_PERF = Boolean(p.value);
      else if (p.op === 'dpr') this.renderer.setPixelRatio(p.value);
      else if (p.op === 'shadows') this.renderer.shadowMap.enabled = Boolean(p.value);
      else if (p.op === 'exposure') this.renderer.toneMappingExposure = p.value;
      else if (p.op === 'horizon' && this.skyUniforms) this.skyUniforms.horizonColor.value.set(p.color);
      else if (p.op === 'fps') {
        if (!this.fpsHudEl) {
          this.fpsHudEl = document.createElement('div');
          this.fpsHudEl.style.cssText = 'position:fixed;bottom:14px;right:160px;z-index:25;background:rgba(30,20,38,0.82);color:#8be8b6;padding:5px 11px;border-radius:999px;font-family:Fredoka,sans-serif;font-size:12px;';
          document.body.appendChild(this.fpsHudEl);
        } else {
          this.fpsHudEl.classList.toggle('hidden');
        }
      }
    }
    this.showToast(`${f.icon} ${f.label}`, 1500);
  }

  _ensureCatalog() {
    if (!this.features) {
      this.features = createFeaturesCatalog();
    }
    return this.features;
  }

  _initPanel() {
    const modal = document.getElementById('features-modal');
    const grid = document.getElementById('features-hub-grid');
    const tabs = document.getElementById('features-cat-chips');
    const search = document.getElementById('features-search-input');
    const countLabel = document.getElementById('features-count-label');
    if (!modal || !grid || !tabs) return;

    const cats = ['All', ...EXTRA_FEATURE_CATEGORIES];
    tabs.innerHTML = '';
    const tabButtons = [];
    cats.forEach((cat) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-btn' + (this.activeCategory === cat ? ' active' : '');
      b.textContent = cat;
      b.addEventListener('click', () => {
        this.activeCategory = cat;
        this.page = 0;
        render();
      });
      tabs.appendChild(b);
      tabButtons.push({ cat, btn: b });
    });

    const render = () => {
      const features = this._ensureCatalog();
      const q = (search?.value || '').trim().toLowerCase();
      tabButtons.forEach(({ cat, btn }) => btn.classList.toggle('active', this.activeCategory === cat));

      const filtered = features.filter((f) => {
        if (this.activeCategory !== 'All' && f.cat !== this.activeCategory) return false;
        if (q && !f.label.toLowerCase().includes(q) && !f.cat.toLowerCase().includes(q)) return false;
        return true;
      });
      const totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));
      this.page = Math.max(0, Math.min(this.page, totalPages - 1));
      const slice = filtered.slice(this.page * this.pageSize, (this.page + 1) * this.pageSize);

      if (countLabel) {
        countLabel.textContent = `Showing ${slice.length} of ${filtered.length.toLocaleString()} (${features.length.toLocaleString()} Total) • Page ${this.page + 1}/${totalPages.toLocaleString()}`;
      }

      grid.innerHTML = '';
      slice.forEach((f) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.style.cssText = 'text-align:left;padding:7px 10px;';
        btn.textContent = `${f.icon} ${f.label}`;
        btn.addEventListener('click', () => this.triggerFeature(f));
        grid.appendChild(btn);
      });
    };

    document.getElementById('features-prev-btn')?.addEventListener('click', () => { this.page = Math.max(0, this.page - 1); render(); });
    document.getElementById('features-next-btn')?.addEventListener('click', () => { this.page++; render(); });
    document.getElementById('features-dock-btn')?.addEventListener('click', () => {
      const frame = modal.querySelector('.minigames-frame');
      if (!frame) return;
      const docked = modal.dataset.docked === '1';
      modal.dataset.docked = docked ? '0' : '1';
      modal.style.justifyContent = docked ? 'center' : 'flex-end';
      modal.style.background = docked ? '' : 'transparent';
      modal.style.pointerEvents = docked ? '' : 'none';
      frame.style.pointerEvents = 'auto';
      frame.style.width = docked ? '' : 'min(390px, 92vw)';
    });

    document.getElementById('open-features-hub-btn')?.addEventListener('click', () => {
      modal.classList.remove('hidden');
      render();
    });
    document.getElementById('close-features-btn')?.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    search?.addEventListener('input', () => { this.page = 0; render(); });
  }

  update(dt, elapsed) {
    if (this.auraGroup) {
      this.auraGroup.rotation.y = elapsed * 1.6;
      for (let i = 0; i < this.auraDots.length; i++) {
        this.auraDots[i].position.y = 0.55 + Math.sin(elapsed * 3.2 + i) * 0.25 + (i % 3) * 0.28;
      }
    }
    if (this.weatherSystem) {
      const attr = this.weatherSystem.geometry.attributes.position;
      const p = this.character.root.position;
      this.weatherSystem.position.set(p.x, 0, p.z);
      const speed = (this.weatherMode === 'rain' ? 14 : this.weatherMode === 'fireflies' ? 0.65 : 2.9) * this.weatherDensity;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - speed * dt;
        if (y < 0.1) y = 18.5;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if (this.fpsHudEl && !this.fpsHudEl.classList.contains('hidden')) {
      this._fpsFrames++;
      const now = performance.now();
      if (now - this._fpsLastAt >= 500) {
        const fps = Math.round((this._fpsFrames * 1000) / (now - this._fpsLastAt));
        this.fpsHudEl.textContent = `FPS: ${fps} • Calls: ${this.renderer.info.render.calls}`;
        this._fpsFrames = 0;
        this._fpsLastAt = now;
      }
    }
  }
}
