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

export function createFeaturesCatalog() {
  const features = [];
  const add = (id, cat, icon, label, payload) => {
    features.push({ id, cat, icon, label, payload });
  };

  // 1. 40 Emotes & Dances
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
  for (let i = 0; i < 40; i++) {
    const base = emotes[i % emotes.length];
    const lbl = i < emotes.length ? base[2] : `${base[2]} Pro #${i - emotes.length + 1}`;
    add(`emote_${i}_${base[0]}`, 'Emotes (40)', base[1], lbl, { kind: 'emote', value: base[0] });
  }

  // 2. 40 Weather, Sky & Atmosphere Modes (EVERY mode modifies particles and/or sky colors!)
  const weatherPresets = [
    ['clear', '☀️', 'Clear Skies', null, ['#7cb5ff', '#ffb8db', '#ffe4c9']],
    ['petals', '🌸', 'Sakura Petals', '#ffb8db', ['#87baff', '#ffc4e1', '#ffe8d8']],
    ['snow', '❄️', 'Winter Snowfall', '#ffffff', ['#688dc2', '#b8d2ed', '#eef4fa']],
    ['fireflies', '✨', 'Golden Fireflies', '#ffe066', ['#1b234a', '#483b75', '#d998b8']],
    ['star_rain', '🌠', 'Meteor Rain', '#b8e8ff', ['#070b1a', '#1d1c4a', '#4e2f78']],
    ['matrix', '💚', 'Cyber Matrix', '#00ff88', ['#040d0a', '#0c2b1e', '#1a523c']],
    ['bubbles', '🫧', 'Floating Bubbles', '#d6f8ff', ['#68b8f2', '#a8e2ff', '#ffe6f2']],
    ['leaves', '🍂', 'Autumn Leaves', '#e88b3d', ['#6e96cf', '#e8a27a', '#ffe0b2']],
    ['confetti', '🎊', 'Party Confetti', '#ff5eb8', ['#78a6ff', '#ffa8d8', '#fff0c2']],
    ['gold', '🌟', 'Starlight Dust', '#ffd866', ['#261f47', '#6c4f8f', '#f5bf98']],
    ['rain', '🌧️', 'Gentle Drizzle', '#8cd4ff', ['#3c4c63', '#687a94', '#a8b8c9']],
    ['hearts', '💖', 'Heart Shower', '#ff4d9e', ['#96b4ff', '#ffb0d8', '#ffe0eb']],
    ['pastel_sky', '🩷', 'Cotton Candy Sky', '#ffd1eb', ['#ff9ed2', '#d8c2ff', '#fff3d6']],
    ['sunny_noon', '🌤️', 'Crisp Noon Sky', null, ['#3f95ff', '#8cd4ff', '#e8f7ff']],
    ['sunset_sky', '🌅', 'Golden Sunset', '#ffaa66', ['#466bc4', '#ff8870', '#ffe299']],
    ['twilight', '🌆', 'Violet Twilight', '#c299ff', ['#22184a', '#7c4c9c', '#ff98b5']],
    ['midnight', '🌌', 'Starry Midnight', '#d6e8ff', ['#050816', '#141c3a', '#2a2858']],
    ['aurora', '🪄', 'Aurora Sky', '#70ffcb', ['#0b1c2e', '#3ce8b5', '#7a5cff']],
    ['mist', '🌫️', 'Misty Morning', '#e8eff2', ['#98b0bf', '#cad8e0', '#edf2f5']],
    ['neon_fog', '🎆', 'Neon Haze', '#00e5ff', ['#0e0824', '#40186b', '#ff3e96']],
  ];
  for (let i = 0; i < 40; i++) {
    const w = weatherPresets[i % weatherPresets.length];
    const intensity = i >= 20 ? 1.5 : 1.0;
    add(`weather_${i}`, 'Weather & Sky (40)', w[1], i < 20 ? w[2] : `${w[2]} + Heavy Particles`, {
      kind: 'weather',
      value: w[0],
      particleCol: w[3] || (i >= 20 ? '#ffffff' : null),
      sky: w[4],
      density: intensity,
    });
  }

  // 3. 40 Handheld Toys & Props
  const toys = [
    ['none', '✋', 'Empty Hands'], ['sparkler', '🎆', 'Sparkler Wand'], ['drink', '🧋', 'Iced Boba Cup'],
    ['fishing_rod', '🎣', 'Fishing Rod'], ['guitar', '🎸', 'Pastel Guitar'], ['parasol', '☂️', 'Lace Parasol'],
    ['wand', '🪄', 'Star Magic Wand'], ['camera', '📷', 'DSLR Camera'], ['balloon', '🎈', 'Heart Balloon'],
    ['skateboard', '🛹', 'Mini Cruiser'], ['microphone', '🎤', 'Stage Mic'], ['lantern', '🏮', 'Paper Lantern'],
    ['sword', '⚔️', 'Crystal Sword'], ['flower', '🌷', 'Fresh Bouquet'], ['donut', '🍩', 'Glazed Donut'],
    ['book', '📖', 'Cozy Novel'], ['trophy', '🏆', 'Gold Trophy'], ['bubble_wand', '🫧', 'Bubble Wand'],
    ['plushie', '🧸', 'Bear Plushie'], ['flashlight', '🔦', 'Beam Light'], ['fan', '🪭', 'Folding Fan'],
    ['lollipop', '🍭', 'Swirl Lollipop'], ['flag', '🚩', 'Team Pennant'], ['coffee', '☕', 'Latte Mug'],
    ['umbrella', '☔', 'Rain Umbrella'], ['marshmallow', '🍡', 'Toasted Mallow'], ['bow', '🏹', 'Wooden Bow'],
    ['gem', '💎', 'Star Crystal'], ['grocery', '🛍️', 'Shopping Bag'], ['fruit', '🍓', 'Fresh Berry'],
  ];
  for (let i = 0; i < 40; i++) {
    const t = toys[i % toys.length];
    const lbl = i < toys.length ? t[2] : `Deluxe ${t[2]}`;
    add(`toy_${i}`, 'Held Toys (40)', t[1], lbl, { kind: 'toy', value: t[0] === 'none' ? null : t[0] });
  }

  // 4. 40 3D Avatar Auras & Halos
  const auraCols = [
    ['off', '⭕', 'Aura Off', null], ['rose', '💕', 'Rose Aura', '#ff6eb4'], ['star', '⭐', 'Starlight Aura', '#ffd866'],
    ['ice', '❄️', 'Ice Halo', '#8be4ff'], ['petals', '🌺', 'Blossom Ring', '#ffb3d8'], ['cyber', '💠', 'Cyber Ring', '#00e5ff'],
    ['angel', '😇', 'Golden Crown Halo', '#ffe885'], ['mint', '🍃', 'Mint Breeze', '#70f2cb'], ['violet', '🔮', 'Mystic Violet', '#c084fc'],
    ['flame', '🔥', 'Phoenix Flame', '#ff6e42'],
  ];
  for (let i = 0; i < 40; i++) {
    const a = auraCols[i % auraCols.length];
    const variant = Math.floor(i / auraCols.length);
    const lbl = i === 0 ? 'Aura Off' : `${a[2]}${variant ? ` Ring v${variant + 1}` : ''}`;
    add(`aura_${i}`, '3D Auras (40)', a[1], lbl, {
      kind: 'aura',
      value: i === 0 ? 'off' : a[0],
      color: i === 0 ? null : (a[3] || '#ff8ec7'),
      heightY: variant === 1 ? 2.15 : variant === 2 ? 1.1 : 0.14,
      rings: variant >= 2 ? 2 : 1,
    });
  }

  // 5. 50 Pet Tricks & Pet Plush Colors
  const petTricks = [
    ['jump', '🐇', 'Pet Happy Hop'], ['spin', '🌀', 'Pet Tornado Spin'], ['rollover', '🐾', 'Pet Rollover'],
    ['flip', '🤸', 'Pet Backflip'], ['hover', '🕊️', 'Pet Levitate'], ['nap', '😴', 'Pet Cozy Nap'],
    ['zoomies', '💨', 'Pet Zoomies!'], ['orbit', '🪐', 'Pet Orbit Twirl'], ['highfive', '🙌', 'Pet High-Five'],
    ['boop', '👃', 'Boop Pet Nose'], ['treat', '🍪', 'Feed Cookie'], ['sniff', '🔍', 'Sniff Ground'],
    ['dig_coin', '🪙', 'Dig Lucky Charm'], ['dance', '💃', 'Pet Salsa Dance'], ['guard', '🛡️', 'Guard Mode'],
    ['hug', '🤗', 'Cuddle Hug'], ['bark_chirp', '🎵', 'Cute Pet Chirp'], ['crown_pet', '👑', 'Royal Pet Hop'],
    ['giant_pet', '🦕', 'Giant Plush Pet'], ['tiny_pet', '🐣', 'Pocket Mini Pet'], ['normal_pet', '🐰', 'Normal Pet Size'],
    ['photo_pose', '📸', 'Pet Photo Pose'], ['fetch_star', '⭐', 'Fetch Star'], ['glow', '✨', 'Sparkle Shake'],
    ['rainbow_pet', '🌈', 'Rainbow Pet Mode'],
  ];
  petTricks.forEach(([tr, ic, lb]) => add(`pet_tr_${tr}`, 'Pet Care & Tricks (50)', ic, lb, { kind: 'pet_trick', value: tr }));
  const petCols = [
    '#ffc2df', '#fff7fb', '#d4bcff', '#ffe5bd', '#ff8ec7', '#b8f0d8', '#a8d8ff', '#ffd6a8', '#e2c2ff', '#ffadc8',
    '#f5e0c8', '#c4f2ff', '#ffe675', '#d9f2b8', '#f2b8d9', '#99e2ff', '#ffd9e8', '#e6ffe6', '#d6ccff', '#ffccaa',
    '#c8a2c8', '#b5ead7', '#ffdac1', '#e2f0cb', '#ff9aa2',
  ];
  petCols.forEach((col, i) => add(`pet_col_${i}`, 'Pet Care & Tricks (50)', '🎨', `Pet Plush Dye #${i + 1}`, { kind: 'pet_color', value: col }));

  // 6. 100 Player Nameplate Titles
  const titles = [
    '', 'Explorer', 'Architect', 'Boba Lover', 'Star Collector', 'Night Owl', 'Sky Flyer', 'Minigame Pro', 'Artist', 'Trendsetter',
    'Photographer', 'Angler', 'Cozy Host', 'Dreamer', 'VIP', 'Speedrunner', 'Chef', 'DJ', 'Gardener', 'Stargazer',
    'Knight', 'Astronaut', 'Samurai', 'Pharaoh', 'Legend', 'Mayor', 'Baker', 'Barista', 'Mail Carrier', 'Groomer',
    'Homeowner', 'Realtor', 'Driver', 'Pilot', 'Skater', 'Gamer', 'Musician', 'Singer', 'Producer', 'Director',
    'Detective', 'Scientist', 'Professor', 'Wizard', 'Fairy', 'Guardian', 'Hero', 'Champion', 'Voyager', 'Captain',
    'Sailor', 'Diver', 'Climber', 'Hiker', 'Camper', 'Botanist', 'Florist', 'Decorator', 'Designer', 'Builder',
    'Engineer', 'Coder', 'Hacker', 'Cyberpunk', 'Neon Star', 'Synthwave', 'Retro Kid', 'Pixel Pro', 'Pixel Artist', 'Collector',
    'Merchant', 'Shopper', 'Foodie', 'Pastry Chef', 'Tea Master', 'Sweet Tooth', 'Ice Skater', 'Snow Bunny', 'Sun Chaser', 'Wave Rider',
    'Beach Bum', 'Island King', 'Queen Bee', 'Monarch', 'Royal Court', 'Noble', 'Scholar', 'Librarian', 'Poet', 'Storyteller',
    'Traveler', 'Globetrotter', 'Nomad', 'Pathfinder', 'Trailblazer', 'Pioneer', 'Founder', 'Virtuoso', 'Maestro', 'Superstar',
  ];
  titles.slice(0, 100).forEach((tl, i) => add(`title_${i}`, 'Player Titles (100)', tl ? '🏷️' : '🚫', tl ? `Title: ${tl}` : 'Clear Name Title', { kind: 'title', value: tl }));

  // 7. 40 Camera Lenses, Filters & Viewmodes
  const camFovs = [30, 36, 42, 48, 52, 60, 68, 75, 84, 94];
  camFovs.forEach((f) => add(`cam_fov_${f}`, 'Camera & Lenses (40)', '🔭', `Lens FOV ${f}°`, { kind: 'camera', op: 'fov', value: f }));
  const camFilters = [
    ['Natural', 'none'], ['Cinema Warm', 'sepia(0.28) saturate(1.25) brightness(1.04)'], ['Noir B&W', 'grayscale(1) contrast(1.2)'],
    ['Pastel Bloom', 'saturate(1.22) contrast(0.92) brightness(1.07)'], ['Cyber Neon', 'hue-rotate(18deg) saturate(1.45) contrast(1.12)'],
    ['90s Film', 'sepia(0.35) contrast(1.08)'], ['Vivid HDR', 'contrast(1.14) saturate(1.25)'], ['Nordic Cool', 'hue-rotate(-14deg) saturate(1.08)'],
    ['Amber Sunset', 'sepia(0.18) saturate(1.38)'], ['Negative Art', 'invert(0.92) hue-rotate(180deg)'],
    ['Dream Mint', 'hue-rotate(-35deg) saturate(1.18)'], ['Rose Gold', 'hue-rotate(320deg) saturate(1.28)'],
    ['Soft Fade', 'contrast(0.85) brightness(1.08)'], ['Midnight Blue', 'hue-rotate(190deg) saturate(0.95) brightness(0.92)'],
    ['Emerald Glow', 'hue-rotate(85deg) saturate(1.25)'], ['Dramatic Contrast', 'contrast(1.32) brightness(0.95)'],
    ['Warm Vintage', 'sepia(0.45) brightness(1.02)'], ['High Saturation', 'saturate(1.75)'],
    ['Monochrome Crisp', 'grayscale(1) brightness(1.08)'], ['Bright Morning', 'brightness(1.15) saturate(1.08)'],
  ];
  camFilters.forEach(([nm, flt], i) => add(`cam_flt_${i}`, 'Camera & Lenses (40)', '🎞️', `Filter: ${nm}`, { kind: 'camera', op: 'filter', value: flt }));
  [
    ['blm0', '🚫', 'Bloom Off', 'bloom', 0.0], ['blm1', '💡', 'Bloom Soft (0.22)', 'bloom', 0.22],
    ['blm2', '🌟', 'Bloom Dreamy (0.55)', 'bloom', 0.55], ['blm3', '✨', 'Bloom Glow+ (0.85)', 'bloom', 0.85],
    ['pre_f', '🎯', 'Follow Camera', 'preset', 'follow'], ['pre_o', '🗺️', 'Overview Camera', 'preset', 'overview'],
    ['pre_p', '📸', 'Landmark Camera', 'preset', 'photobooth'], ['hud_tog', '👁️', 'Toggle HUD Visibility', 'hud', true],
    ['rst_cam', '🔄', 'Reset All Camera & Filters', 'reset', true], ['mir_x', '🪞', 'Reset FOV 52°', 'fov', 52],
  ].forEach(([id, ic, lb, op, val]) => add(`cam_extra_${id}`, 'Camera & Lenses (40)', ic, lb, { kind: 'camera', op, value: val }));

  // 8. 50 Movement Powers, Scales & Warps
  const speeds = [0.5, 0.8, 1.0, 1.3, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6];
  speeds.forEach((s) => add(`pwr_spd_${s}`, 'Powers & Warps (50)', '⚡', `Move Speed ${s}x`, { kind: 'power', op: 'speed', value: s }));
  const gravs = [0.25, 0.4, 0.65, 0.85, 1.0, 1.25, 1.5, 1.8, 2.1, 2.5];
  gravs.forEach((g) => add(`pwr_grv_${g}`, 'Powers & Warps (50)', '🌕', `Gravity ${g}x`, { kind: 'power', op: 'grav', value: g }));
  const jumps = [0.7, 1.0, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8];
  jumps.forEach((j) => add(`pwr_jmp_${j}`, 'Powers & Warps (50)', '🦘', `Jump Power ${j}x`, { kind: 'power', op: 'jump', value: j }));
  const scales = [0.45, 0.6, 0.8, 1.0, 1.25, 1.5, 1.75, 2.0];
  scales.forEach((sc) => add(`pwr_sz_${sc}`, 'Powers & Warps (50)', '🧍', `Avatar Scale ${sc}x`, { kind: 'power', op: 'size', value: sc }));
  [
    ['spin', '🌀', 'Toggle Auto-Spin', 'autospin', true], ['hop', '🐇', 'Toggle Bunny Hop', 'autohop', true],
    ['drop', '🚩', 'Drop Warp Beacon', 'dropflag', true], ['warp', '✨', 'Warp to Beacon', 'warpflag', true],
    ['spawn', '🏠', 'Warp to Spawn', 'tp', [0, 1.0, 6.5]], ['north', '🧭', 'Warp North (+28m)', 'tp', [0, 1.0, -28]],
    ['south', '🧭', 'Warp South (-28m)', 'tp', [0, 1.0, 28]], ['east', '🧭', 'Warp East (+28m)', 'tp', [28, 1.0, 0]],
    ['west', '🧭', 'Warp West (-28m)', 'tp', [-28, 1.0, 0]], ['sky20', '☁️', 'Sky Jump (+20m)', 'tp_rel_y', 20],
    ['ghost', '👻', 'Ghost Transparency', 'ghost', true], ['fly1', '🪽', 'Equip Flying Wings', 'fly', true],
    ['fly0', '🦶', 'Land & Fold Wings', 'fly', false], ['rst', '🔄', 'Reset Powers Normal', 'reset', true],
  ].forEach(([id, ic, lb, op, val]) => add(`pwr_u_${id}`, 'Powers & Warps (50)', ic, lb, { kind: 'power', op, value: val }));

  // 9. 120 Musical Synth Notes, Chords & SFX
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let oct = 3; oct <= 6; oct++) {
    for (let s = 0; s < 12; s++) {
      const midi = (oct + 1) * 12 + s;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      add(`syn_n_${oct}_${s}`, 'Soundboard (120)', '🎹', `Note ${noteNames[s]}${oct}`, { kind: 'sound', op: 'tone', value: freq });
    }
  } // 48 notes
  for (let root = 0; root < 24; root++) {
    const f0 = 261.63 * Math.pow(2, root / 12);
    add(`syn_maj_${root}`, 'Soundboard (120)', '🎶', `Major Chord #${root + 1}`, { kind: 'sound', op: 'chord', value: [f0, f0 * 1.2599, f0 * 1.4983] });
    add(`syn_min_${root}`, 'Soundboard (120)', '🌙', `Dreamy Min7 #${root + 1}`, { kind: 'sound', op: 'chord', value: [f0, f0 * 1.1892, f0 * 1.4983, f0 * 1.7818] });
  } // +48 = 96
  const sfxOps = [
    ['pop', 'Bubble Pop'], ['win', 'Win Fanfare'], ['checkpoint', 'Star Chime'], ['bounce', 'Jelly Boing'], ['miss', 'Bonk'],
  ];
  for (let i = 0; i < 24; i++) {
    if (i === 0) add('syn_bgm_tog', 'Soundboard (120)', '🎵', 'Play / Pause Music', { kind: 'sound', op: 'bgm', value: 'toggle' });
    else if (i === 1) add('syn_bgm_nxt', 'Soundboard (120)', '⏭️', 'Next Song Track', { kind: 'sound', op: 'bgm', value: 'next' });
    else {
      const sf = sfxOps[i % sfxOps.length];
      const fBase = 320 + i * 45;
      add(`syn_fx_${i}`, 'Soundboard (120)', '🔊', i < 7 ? `SFX: ${sf[1]}` : `Chime Effect #${i}`, i < 7 ? { kind: 'sound', op: 'sfx', value: sf[0] } : { kind: 'sound', op: 'tone', value: fBase });
    }
  } // +24 = 120

  // 10. 240 Instant Outfit & Hair/Skin Fashion Palettes
  for (let i = 0; i < 120; i++) {
    const h1 = (i * 29) % 360;
    const h2 = (h1 + 140) % 360;
    const top = `hsl(${h1}, 78%, 76%)`;
    const bot = `hsl(${h2}, 48%, 36%)`;
    add(`fit_out_${i}`, 'Fashion Styles (240)', '👗', `Outfit Set #${i + 1}`, { kind: 'fashion', op: 'outfit', top, bottom: bot });
  }
  for (let i = 0; i < 120; i++) {
    const h = (i * 31) % 360;
    const hair = `hsl(${h}, 72%, ${38 + (i % 4) * 11}%)`;
    add(`fit_hair_${i}`, 'Fashion Styles (240)', '💇', `Hair Dye #${i + 1}`, { kind: 'fashion', op: 'hair', hair });
  }

  // 11. 80 Fun Utilities, Dice, Fortunes & Roleplay Calls
  for (let i = 0; i < 20; i++) {
    const sides = [4, 6, 8, 10, 12, 20, 50, 100][i % 8];
    add(`fun_dice_${i}`, 'Fun & RP Tools (80)', '🎲', `Roll d${sides} (#${i + 1})`, { kind: 'fun', op: 'dice', sides });
  }
  const rpLines = [
    'Hi everyone! Anyone want to tour houses?', 'Let’s meet at Maplecrest Plaza!', 'Who wants to play Minigames?',
    'Visiting FreshMart Grocery for snacks!', 'Come see my apartment remodel!', 'Flying above the skyline!',
    'Need a teammate for the Sky Obby!', 'Coffee & croissants at Velvet Bakery!', 'Working a delivery shift right now!',
    'Good luck on Gem Sweeper!',
  ];
  for (let i = 0; i < 60; i++) {
    const mode = i % 3;
    if (mode === 0) {
      add(`fun_rp_${i}`, 'Fun & RP Tools (80)', '💬', `Quick Bubble: "${rpLines[i % rpLines.length].slice(0, 22)}..."`, { kind: 'fun', op: 'say', text: rpLines[i % rpLines.length] });
    } else if (mode === 1) {
      add(`fun_luck_${i}`, 'Fun & RP Tools (80)', '🥠', `Fortune Cookie #${i + 1}`, { kind: 'fun', op: 'fortune', idx: i });
    } else {
      add(`fun_rname_${i}`, 'Fun & RP Tools (80)', '🎭', `Randomize Full Look #${i + 1}`, { kind: 'fun', op: 'randlook' });
    }
  }

  // 12. 160 Performance, Graphics, Sun Warmth & Exposure Tweaks
  [
    ['perf_fast', '⚡', 'Enable 60 FPS Fast Render Mode', 'fast', true],
    ['perf_ultra', '💎', 'Enable Ultra Realistic Bloom Mode', 'fast', false],
    ['perf_fps', '📊', 'Toggle Live FPS Monitor HUD', 'fps', true],
    ['perf_dpr_lo', '🔋', 'Battery Resolution (0.85x)', 'dpr', 0.85],
    ['perf_dpr_med', '🖥️', 'Balanced Resolution (1.25x)', 'dpr', 1.25],
    ['perf_dpr_hi', '✨', 'Retina Crisp Resolution (1.6x)', 'dpr', 1.6],
    ['perf_shd_off', '🚫', 'Disable Shadows (Max FPS)', 'shadows', false],
    ['perf_shd_on', '🌤️', 'Enable Soft Shadows', 'shadows', true],
  ].forEach(([id, ic, lb, op, val]) => add(`gfx_${id}`, 'Graphics & Lighting (160)', ic, lb, { kind: 'gfx', op, value: val }));
  for (let i = 0; i < 32; i++) {
    const exp = Number((0.72 + i * 0.025).toFixed(2));
    add(`gfx_exp_${i}`, 'Graphics & Lighting (160)', '☀️', `Exposure ${exp}`, { kind: 'gfx', op: 'exposure', value: exp });
  }
  for (let i = 0; i < 120; i++) {
    const hue = (i * 19) % 360;
    add(`gfx_amb_${i}`, 'Graphics & Lighting (160)', '🌈', `Sky Horizon Tint #${i + 1}`, { kind: 'gfx', op: 'horizon', color: `hsl(${hue}, 78%, 74%)` });
  }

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
    this.auraDots = [];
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
      this.pet.setState({ color: p.value });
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
      else if (p.op === 'tone') playSynthTone(ctx, p.value, 0.24, 'triangle', 0.1);
      else if (p.op === 'chord') p.value.forEach((fq, idx) => window.setTimeout(() => playSynthTone(ctx, fq, 0.3, 'sine', 0.08), idx * 45));
      else if (p.op === 'bgm') {
        if (p.value === 'toggle') this.musicPlayer?.toggle();
        else if (p.value === 'next') this.musicPlayer?.nextTrack();
      }
    } else if (p.kind === 'fashion') {
      if (p.op === 'outfit') {
        this.character.setCustomization({ topColor: p.top, bottomColor: p.bottom });
      } else if (p.op === 'hair') {
        this.character.setCustomization({ hairColor: p.hair });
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
          '🌟 Explore Maplecrest Lot #7 for a bright surprise!',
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

  _initPanel() {
    const modal = document.getElementById('features-modal');
    const grid = document.getElementById('features-hub-grid');
    const tabs = document.getElementById('features-cat-chips');
    const search = document.getElementById('features-search-input');
    const countLabel = document.getElementById('features-count-label');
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
        b.addEventListener('click', () => { this.activeCategory = cat; this.page = 0; render(); });
        tabs.appendChild(b);
      });

      const filtered = this.features.filter((f) => {
        if (this.activeCategory !== 'All' && f.cat !== this.activeCategory) return false;
        if (q && !f.label.toLowerCase().includes(q) && !f.cat.toLowerCase().includes(q)) return false;
        return true;
      });
      const totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));
      this.page = Math.max(0, Math.min(this.page, totalPages - 1));
      const slice = filtered.slice(this.page * this.pageSize, (this.page + 1) * this.pageSize);

      if (countLabel) {
        countLabel.textContent = `Showing ${slice.length} of ${filtered.length} (${this.features.length} Total Features) • Page ${this.page + 1}/${totalPages}`;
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
