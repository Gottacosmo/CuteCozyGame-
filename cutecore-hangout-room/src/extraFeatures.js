import * as THREE from 'three';

function playSynthTone(audioCtx, freq, dur = 0.18, type = 'sine', vol = 0.08) {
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

export function createFeaturesCatalog() {
  const features = [];
  const add = (id, cat, icon, label, payload) => {
    features.push({ id, cat, icon, label, payload });
  };

  // 1. 25 Emotes & Dances
  [
    ['wave', '👋', 'Wave Hello'], ['dance', '💃', 'Pop Dance'], ['cheer', '🎉', 'Cheer Jump'],
    ['spin', '🌀', 'Whirlwind Spin'], ['backflip', '🤸', 'Stunt Backflip'], ['bow', '🙇', 'Polite Bow'],
    ['jumpjack', '🏋️', 'Jumping Jacks'], ['karate', '🥋', 'Karate Chop'], ['ballet', '🩰', 'Ballet Twirl'],
    ['moonwalk', '🌙', 'Moonwalk Glide'], ['dab', '😎', 'Cool Dab'], ['float', '🕊️', 'Zen Float'],
    ['meditate', '🧘', 'Lotus Meditate'], ['clap', '👏', 'Applause'], ['salute', '🫡', 'Captain Salute'],
    ['shy', '🥺', 'Shy Sway'], ['sleepy', '😴', 'Sleepy Nod'], ['flex', '💪', 'Power Flex'],
    ['disco', '🪩', 'Disco Fever'], ['freeze', '🧊', 'Freeze Frame'], ['ninja', '🥷', 'Ninja Stance'],
    ['pirate', '🏴‍☠️', 'Pirate Pose'], ['superhero', '🦸', 'Hero Landing'], ['skate', '⛸️', 'Figure Skate'],
    ['hype', '⚡', 'Hype Party'],
  ].forEach(([em, ic, lb]) => add(`emote_${em}`, 'Emotes (25)', ic, lb, { kind: 'emote', value: em }));

  // 2. 20 Weather & Sky Particle Atmospheres
  [
    ['clear', '☀️', 'Clear Skies'], ['petals', '🌸', 'Sakura Petals'], ['snow', '❄️', 'Winter Snowfall'],
    ['fireflies', '✨', 'Golden Fireflies'], ['star_rain', '🌠', 'Meteor Rain'], ['matrix', '💚', 'Cyber Matrix'],
    ['bubbles', '🫧', 'Floating Bubbles'], ['leaves', '🍂', 'Autumn Leaves'], ['confetti', '🎊', 'Party Confetti'],
    ['gold', '🌟', 'Starlight Dust'], ['rain', '🌧️', 'Gentle Drizzle'], ['hearts', '💖', 'Heart Shower'],
    ['pastel_sky', '🩷', 'Cotton Candy Sky'], ['sunny_noon', '🌤️', 'Crisp Noon Sky'], ['sunset_sky', '🌅', 'Golden Sunset'],
    ['twilight', '🌆', 'Violet Twilight'], ['midnight', '🌌', 'Starry Midnight'], ['aurora', '🪄', 'Aurora Sky'],
    ['mist', '🌫️', 'Misty Morning'], ['neon_fog', '🎆', 'Neon Haze'],
  ].forEach(([w, ic, lb]) => add(`weather_${w}`, 'Weather & Sky (20)', ic, lb, { kind: 'weather', value: w }));

  // 3. 25 Handheld Toys & Props
  [
    ['none', '✋', 'Empty Hands'], ['sparkler', '🎆', 'Sparkler Wand'], ['drink', '🧋', 'Iced Boba Cup'],
    ['fishing_rod', '🎣', 'Fishing Rod'], ['guitar', '🎸', 'Pastel Guitar'], ['parasol', '☂️', 'Lace Parasol'],
    ['wand', '🪄', 'Star Magic Wand'], ['camera', '📷', 'DSLR Camera'], ['balloon', '🎈', 'Heart Balloon'],
    ['skateboard', '🛹', 'Mini Cruiser'], ['microphone', '🎤', 'Stage Mic'], ['lantern', '🏮', 'Paper Lantern'],
    ['sword', '⚔️', 'Crystal Sword'], ['flower', '🌷', 'Fresh Bouquet'], ['donut', '🍩', 'Glazed Donut'],
    ['book', '📖', 'Cozy Novel'], ['trophy', '🏆', 'Gold Trophy'], ['bubble_wand', '🫧', 'Bubble Wand'],
    ['plushie', '🧸', 'Bear Plushie'], ['flashlight', '🔦', 'Beam Light'], ['fan', '🪭', 'Folding Fan'],
    ['lollipop', '🍭', 'Swirl Lollipop'], ['flag', '🚩', 'Team Pennant'], ['coffee', '☕', 'Latte Mug'],
    ['umbrella', '☔', 'Rain Umbrella'],
  ].forEach(([toy, ic, lb]) => add(`toy_${toy}`, 'Held Toys (25)', ic, lb, { kind: 'toy', value: toy === 'none' ? null : toy }));

  // 4. 20 3D Avatar Auras & Halos
  [
    ['off', '⭕', 'Aura Off', null], ['hearts', '💕', 'Rose Aura', '#ff6eb4'], ['stars', '⭐', 'Starlight Aura', '#ffd866'],
    ['sparkles', '✨', 'Diamond Sparkle', '#b8f0ff'], ['petals', '🌺', 'Blossom Orbit', '#ffb3d8'], ['frost', '❄️', 'Ice Crystal Halo', '#8be4ff'],
    ['bubbles', '🫧', 'Iridescent Orbs', '#d4f7ff'], ['rainbow', '🌈', 'Prismatic Ring', '#ff9ec7'], ['flame', '🔥', 'Phoenix Ember', '#ff6e42'],
    ['cyber', '💠', 'Cyber Ring', '#00e5ff'], ['angel', '😇', 'Golden Halo', '#ffe885'], ['emerald', '💚', 'Forest Spirit', '#66e89a'],
    ['violet', '🔮', 'Mystic Violet', '#c084fc'], ['crimson', '❤️', 'Ruby Flame', '#ff3b5c'], ['solar', '☀️', 'Solar Flare', '#ffaa33'],
    ['lunar', '🌙', 'Lunar Silver', '#e6ecff'], ['peach', '🍑', 'Peach Mist', '#ffb599'], ['mint', '🍃', 'Mint Breeze', '#70f2cb'],
    ['lavender', '🪻', 'Lavender Dream', '#cbb0ff'], ['royal', '👑', 'Crown Orbit', '#ffd166'],
  ].forEach(([au, ic, lb, col]) => add(`aura_${au}`, '3D Auras (20)', ic, lb, { kind: 'aura', value: au, color: col }));

  // 5. 25 Pet Tricks & Care Actions
  [
    ['jump', '🐇', 'Pet Happy Hop'], ['spin', '🌀', 'Pet Tornado Spin'], ['rollover', '🐾', 'Pet Rollover'],
    ['flip', '🤸', 'Pet Backflip'], ['hover', '🕊️', 'Pet Levitate'], ['nap', '😴', 'Pet Cozy Nap'],
    ['zoomies', '💨', 'Pet Zoomies!'], ['orbit', '🪐', 'Pet Orbit Twirl'], ['highfive', '🙌', 'Pet High-Five'],
    ['boop', '👃', 'Boop Nose'], ['treat', '🍪', 'Feed Cookie'], ['sniff', '🔍', 'Sniff Ground'],
    ['dig_coin', '🪙', 'Dig Lucky Charm'], ['dance', '💃', 'Pet Salsa Dance'], ['guard', '🛡️', 'Guard Mode'],
    ['hug', '🤗', 'Cuddle Hug'], ['bark_chirp', '🎵', 'Cute Pet Chirp'], ['crown_pet', '👑', 'Royal Pet Hop'],
    ['giant_pet', '🦕', 'Giant Plush Pet'], ['tiny_pet', '🐣', 'Pocket Mini Pet'], ['normal_pet', '🐰', 'Normal Pet Size'],
    ['photo_pose', '📸', 'Pet Photo Pose'], ['fetch_star', '⭐', 'Fetch Star'], ['glow', '✨', 'Sparkle Shake'],
    ['sit', '🪑', 'Pet Stay Cute'],
  ].forEach(([tr, ic, lb]) => add(`pet_${tr}`, 'Pet Tricks (25)', ic, lb, { kind: 'pet', value: tr }));

  // 6. 25 Nameplate Titles & Badges
  [
    ['', '🏷️', 'Clear Title'], ['Explorer', '🧭', 'Title: Explorer'], ['Architect', '🏗️', 'Title: Architect'],
    ['Boba Lover', '🧋', 'Title: Boba Lover'], ['Star Collector', '⭐', 'Title: Star Collector'], ['Night Owl', '🦉', 'Title: Night Owl'],
    ['Sky Flyer', '🪽', 'Title: Sky Flyer'], ['Minigame Pro', '🎮', 'Title: Minigame Pro'], ['Artist', '🎨', 'Title: Artist'],
    ['Trendsetter', '👗', 'Title: Trendsetter'], ['Photographer', '📸', 'Title: Photographer'], ['Angler', '🎣', 'Title: Angler'],
    ['Cozy Host', '🏠', 'Title: Cozy Host'], ['Dreamer', '💭', 'Title: Dreamer'], ['VIP', '💎', 'Title: VIP'],
    ['Speedrunner', '⚡', 'Title: Speedrunner'], ['Chef', '🥐', 'Title: Chef'], ['DJ', '🎧', 'Title: DJ'],
    ['Gardener', '🌷', 'Title: Gardener'], ['Stargazer', '🔭', 'Title: Stargazer'], ['Knight', '🛡️', 'Title: Knight'],
    ['Astronaut', '👩‍🚀', 'Title: Astronaut'], ['Samurai', '⛩️', 'Title: Samurai'], ['Pharaoh', '🐪', 'Title: Pharaoh'],
    ['Legend', '👑', 'Title: Legend'],
  ].forEach(([tl, ic, lb]) => add(`title_${tl || 'none'}`, 'Player Titles (25)', ic, lb, { kind: 'title', value: tl }));

  // 7. 20 Camera Lenses & Screen Filters
  [
    ['fov_52', '🎥', 'Default Lens (52°)', 'fov', 52], ['fov_72', '🔭', 'Action Wide (72°)', 'fov', 72],
    ['fov_88', '🌐', 'Ultra Fisheye (88°)', 'fov', 88], ['fov_36', '📷', 'Portrait Tele (36°)', 'fov', 36],
    ['flt_none', '✨', 'Natural Color', 'filter', 'none'], ['flt_warm', '🌅', 'Golden Cinema', 'filter', 'sepia(0.28) saturate(1.25) brightness(1.04)'],
    ['flt_noir', '🖤', 'Classic Noir B&W', 'filter', 'grayscale(1) contrast(1.18)'], ['flt_pastel', '🩷', 'Dreamy Pastel', 'filter', 'saturate(1.22) contrast(0.92) brightness(1.07)'],
    ['flt_cyber', '🌆', 'Cyber Neon Tint', 'filter', 'hue-rotate(18deg) saturate(1.45) contrast(1.12)'], ['flt_vintage', '🎞️', '90s Film Look', 'filter', 'sepia(0.35) contrast(1.08)'],
    ['flt_crisp', '💎', 'Vivid HDR Boost', 'filter', 'contrast(1.14) saturate(1.25)'], ['flt_cool', '❄️', 'Nordic Cool', 'filter', 'hue-rotate(-14deg) saturate(1.08) brightness(1.03)'],
    ['flt_sunset', '🌇', 'Amber Sunset', 'filter', 'sepia(0.18) saturate(1.38)'], ['flt_invert', '🌀', 'Trippy Negative', 'filter', 'invert(0.92) hue-rotate(180deg)'],
    ['blm_off', '🚫', 'Bloom Off', 'bloom', 0.0], ['blm_soft', '💡', 'Bloom Soft', 'bloom', 0.22],
    ['blm_dream', '🌟', 'Bloom Dreamy', 'bloom', 0.58], ['cam_follow', '🎯', 'Follow Camera', 'preset', 'follow'],
    ['cam_over', '🗺️', 'Overview Camera', 'preset', 'overview'], ['hud_toggle', '👁️', 'Toggle Clean Photo HUD', 'hud', true],
  ].forEach(([cid, ic, lb, op, val]) => add(cid, 'Camera & Lenses (20)', ic, lb, { kind: 'camera', op, value: val }));

  // 8. 20 Movement Powers & Teleports
  [
    ['spd_1', '🚶', 'Walk Speed 1x', 'speed', 1.0], ['spd_16', '🏃', 'Speed Boost 1.6x', 'speed', 1.6],
    ['spd_23', '⚡', 'Super Dash 2.3x', 'speed', 2.3], ['grav_1', '🌍', 'Normal Gravity', 'grav', 1.0],
    ['grav_moon', '🌕', 'Moon Gravity 0.4x', 'grav', 0.4], ['grav_heavy', '🪐', 'Heavy Gravity 1.7x', 'grav', 1.7],
    ['jmp_1', '👟', 'Normal Jump', 'jump', 1.0], ['jmp_mega', '🦘', 'Mega Jump 1.65x', 'jump', 1.65],
    ['sz_1', '🧍', 'Normal Avatar Size', 'size', 1.0], ['sz_mini', '🐣', 'Tiny Chibi 0.58x', 'size', 0.58],
    ['sz_giant', '🗿', 'Giant Titan 1.55x', 'size', 1.55], ['spin_tog', '🌀', 'Toggle Auto-Spin', 'autospin', true],
    ['hop_tog', '🐇', 'Toggle Bunny Hop', 'autohop', true], ['flag_drop', '🚩', 'Drop Warp Beacon', 'dropflag', true],
    ['flag_warp', '✨', 'Warp to Beacon', 'warpflag', true], ['tp_spawn', '🏠', 'Teleport Spawn', 'tp', [0, 1.0, 6.5]],
    ['tp_sky', '☁️', 'Sky Perch (+24m)', 'tp_rel_y', 24], ['ghost_tog', '👻', 'Ghost Mode Toggle', 'ghost', true],
    ['fly_on', '🪽', 'Equip Sky Wings', 'fly', true], ['fly_off', '🦶', 'Tuck Wings & Land', 'fly', false],
  ].forEach(([mid, ic, lb, op, val]) => add(mid, 'Powers & Warps (20)', ic, lb, { kind: 'power', op, value: val }));

  // 9. 20 Musical Notes & Soundboard
  [
    ['sfx_pop', '🫧', 'Bubble Pop', 'sfx', 'pop'], ['sfx_win', '🎺', 'Victory Fanfare', 'sfx', 'win'],
    ['sfx_cp', '🏁', 'Checkpoint Chime', 'sfx', 'checkpoint'], ['sfx_bounce', '🎈', 'Jelly Bounce', 'sfx', 'bounce'],
    ['note_c5', '🎹', 'Piano C5', 'tone', 523.25], ['note_d5', '🎹', 'Piano D5', 'tone', 587.33],
    ['note_e5', '🎹', 'Piano E5', 'tone', 659.25], ['note_f5', '🎹', 'Piano F5', 'tone', 698.46],
    ['note_g5', '🎹', 'Piano G5', 'tone', 783.99], ['note_a5', '🎹', 'Piano A5', 'tone', 880.0],
    ['note_b5', '🎹', 'Piano B5', 'tone', 987.77], ['note_c6', '🎹', 'Piano C6', 'tone', 1046.5],
    ['chord_maj', '🎶', 'Sparkle Chord', 'chord', [523.25, 659.25, 783.99, 987.77]],
    ['chord_dream', '🌙', 'Dreamy Pad', 'chord', [440, 554.37, 659.25, 830.61]],
    ['fx_coin', '🪙', 'Arcade Coin', 'chord', [987.77, 1318.5]],
    ['fx_bell', '🔔', 'Temple Bell', 'tone', 1174.66],
    ['fx_laser', '🔫', 'Laser Zap', 'tone', 310],
    ['fx_harp', '🪄', 'Fairy Arpeggio', 'chord', [523.25, 659.25, 783.99, 1046.5]],
    ['mus_toggle', '🎵', 'Play / Pause BGM', 'bgm', 'toggle'],
    ['mus_next', '⏭️', 'Next Music Track', 'bgm', 'next'],
  ].forEach(([sid, ic, lb, op, val]) => add(sid, 'Soundboard (20)', ic, lb, { kind: 'sound', op, value: val }));

  return features;
}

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

    this.features = createFeaturesCatalog();
    this.auraGroup = null;
    this.weatherSystem = null;
    this.weatherMode = 'clear';
    this.savedBeacon = null;
    this.beaconMesh = null;
    this.ghostMode = false;
    this.hudHidden = false;
    this.activeCategory = 'All';

    this._initPanel();
  }

  _clearAura() {
    if (this.auraGroup && this.auraGroup.parent) {
      this.auraGroup.parent.remove(this.auraGroup);
    }
    this.auraGroup = null;
  }

  _setAura(mode, color) {
    this._clearAura();
    if (!mode || mode === 'off' || !color) return;
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.03, 8, 28),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.2 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = mode === 'angel' ? 2.15 : 0.14;
    g.add(ring);

    const orbs = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dot = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.5 })
      );
      dot.position.set(Math.cos(a) * 0.75, 0.7 + (i % 3) * 0.35, Math.sin(a) * 0.75);
      g.add(dot);
      orbs.push(dot);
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

  _setWeather(mode) {
    this._clearWeather();
    this.weatherMode = mode;
    if (mode === 'clear') return;

    if (this.skyUniforms) {
      if (mode === 'pastel_sky') {
        this.skyUniforms.topColor.value.set('#ff9ed2');
        this.skyUniforms.midColor.value.set('#d8c2ff');
        this.skyUniforms.horizonColor.value.set('#fff3d6');
      } else if (mode === 'midnight') {
        this.skyUniforms.topColor.value.set('#050816');
        this.skyUniforms.midColor.value.set('#141c3a');
        this.skyUniforms.horizonColor.value.set('#2a2858');
      } else if (mode === 'sunset_sky') {
        this.skyUniforms.topColor.value.set('#466bc4');
        this.skyUniforms.midColor.value.set('#ff8870');
        this.skyUniforms.horizonColor.value.set('#ffe299');
      } else if (mode === 'aurora') {
        this.skyUniforms.topColor.value.set('#0b1c2e');
        this.skyUniforms.midColor.value.set('#3ce8b5');
        this.skyUniforms.horizonColor.value.set('#7a5cff');
      }
      if (['pastel_sky', 'sunny_noon', 'sunset_sky', 'twilight', 'midnight', 'aurora', 'mist', 'neon_fog'].includes(mode)) {
        return;
      }
    }

    const col =
      mode === 'petals' ? '#ffb8db'
      : mode === 'snow' ? '#ffffff'
      : mode === 'fireflies' ? '#ffe066'
      : mode === 'matrix' ? '#00ff88'
      : mode === 'rain' ? '#9be0ff'
      : mode === 'hearts' ? '#ff4d9e'
      : mode === 'leaves' ? '#e88b3d'
      : '#c4f5ff';

    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: col, size: mode === 'rain' ? 0.14 : 0.24, transparent: true, opacity: 0.85 });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.weatherSystem = pts;
  }

  triggerFeature(f) {
    const p = f.payload;
    if (p.kind === 'emote') {
      this.character.triggerEmote(p.value);
    } else if (p.kind === 'weather') {
      this._setWeather(p.value);
    } else if (p.kind === 'toy') {
      this.character.setHeldItem(p.value);
    } else if (p.kind === 'aura') {
      this._setAura(p.value, p.color);
    } else if (p.kind === 'pet') {
      this.pet.triggerTrick(p.value);
      this.musicPlayer?.playSfx('pop');
    } else if (p.kind === 'title') {
      this.character.setTitleBadge(p.value);
    } else if (p.kind === 'camera') {
      if (p.op === 'fov') {
        this.camera.fov = p.value;
        this.camera.updateProjectionMatrix();
      } else if (p.op === 'filter') {
        this.canvas.style.filter = p.value;
      } else if (p.op === 'bloom' && this.bloomPass) {
        this.bloomPass.strength = p.value;
      } else if (p.op === 'preset' && this.applyCameraPreset) {
        this.applyCameraPreset(p.value);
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
      else if (p.op === 'dropflag') {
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
      else if (p.op === 'tone') playSynthTone(ctx, p.value, 0.24, 'triangle', 0.1);
      else if (p.op === 'chord') p.value.forEach((f, idx) => window.setTimeout(() => playSynthTone(ctx, f, 0.3, 'sine', 0.08), idx * 45));
      else if (p.op === 'bgm') {
        if (p.value === 'toggle') this.musicPlayer?.toggle();
        else if (p.value === 'next') this.musicPlayer?.nextTrack();
      }
    }
    this.showToast(`${f.icon} Activated: ${f.label}`, 1600);
  }

  _initPanel() {
    const modal = document.getElementById('features-modal');
    const grid = document.getElementById('features-hub-grid');
    const tabs = document.getElementById('features-cat-chips');
    const search = document.getElementById('features-search-input');
    if (!modal || !grid || !tabs) return;

    const cats = ['All', ...Array.from(new Set(this.features.map((f) => f.cat)))];
    const render = () => {
      const q = (search?.value || '').trim().toLowerCase();
      tabs.innerHTML = '';
      cats.forEach((cat) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (this.activeCategory === cat ? ' active' : '');
        b.textContent = cat;
        b.addEventListener('click', () => { this.activeCategory = cat; render(); });
        tabs.appendChild(b);
      });

      grid.innerHTML = '';
      this.features.forEach((f) => {
        if (this.activeCategory !== 'All' && f.cat !== this.activeCategory) return;
        if (q && !f.label.toLowerCase().includes(q) && !f.cat.toLowerCase().includes(q)) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.style.cssText = 'text-align:left;padding:7px 10px;';
        btn.textContent = `${f.icon} ${f.label}`;
        btn.addEventListener('click', () => this.triggerFeature(f));
        grid.appendChild(btn);
      });
    };

    document.getElementById('open-features-hub-btn')?.addEventListener('click', () => {
      modal.classList.remove('hidden');
      render();
    });
    document.getElementById('close-features-btn')?.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    search?.addEventListener('input', render);
  }

  update(dt, elapsed) {
    if (this.auraGroup) {
      this.auraGroup.rotation.y = elapsed * 1.4;
    }
    if (this.weatherSystem) {
      const attr = this.weatherSystem.geometry.attributes.position;
      const p = this.character.root.position;
      this.weatherSystem.position.set(p.x, 0, p.z);
      const speed = this.weatherMode === 'rain' ? 14 : this.weatherMode === 'fireflies' ? 0.6 : 2.8;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - speed * dt;
        if (y < 0.1) y = 17.5;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  }
}
