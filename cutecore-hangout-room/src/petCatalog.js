// 648+ Distinct Pets, 6 Star-Purchased Eggs, Traits, Patterns & Accessories

export const PET_ARCHETYPES = [
  { id: 'bunny', label: 'Bunny', icon: '🐰' },
  { id: 'kitty', label: 'Kitty', icon: '🐱' },
  { id: 'puppy', label: 'Puppy', icon: '🐶' },
  { id: 'bear', label: 'Bear', icon: '🧸' },
  { id: 'duck', label: 'Duckling', icon: '🐥' },
  { id: 'fox', label: 'Fox', icon: '🦊' },
  { id: 'dragon', label: 'Dragon', icon: '🐉' },
  { id: 'unicorn', label: 'Unicorn', icon: '🦄' },
  { id: 'axolotl', label: 'Axolotl', icon: '🩷' },
  { id: 'owl', label: 'Owl', icon: '🦉' },
  { id: 'penguin', label: 'Penguin', icon: '🐧' },
  { id: 'panda', label: 'Panda', icon: '🐼' },
  { id: 'frog', label: 'Frog', icon: '🐸' },
  { id: 'deer', label: 'Fawn', icon: '🦌' },
  { id: 'ferret', label: 'Ferret', icon: '🐾' },
  { id: 'koala', label: 'Koala', icon: '🐨' },
  { id: 'phoenix', label: 'Phoenix', icon: '🐦‍🔥' },
  { id: 'griffin', label: 'Griffin', icon: '🦅' },
  { id: 'kitsune', label: 'Kitsune', icon: '🦊' },
  { id: 'hamster', label: 'Hamster', icon: '🐹' },
  { id: 'otter', label: 'Otter', icon: '🦦' },
  { id: 'redpanda', label: 'Red Panda', icon: '🐾' },
  { id: 'seal', label: 'Seal', icon: '🦭' },
  { id: 'alpaca', label: 'Alpaca', icon: '🦙' },
];

export const PET_PATTERNS = [
  { id: 'solid', label: 'Solid Plush' },
  { id: 'bicolor', label: 'Belly Patch' },
  { id: 'spotted', label: 'Polka Spots' },
  { id: 'striped', label: 'Candy Stripes' },
  { id: 'galaxy', label: 'Galaxy Dust' },
  { id: 'ombre', label: 'Pastel Crest' },
  { id: 'cyber', label: 'Cyber Circuit' },
];

export const PET_ACCESSORIES = [
  { id: 'none', label: 'None' },
  { id: 'bow', label: 'Ribbon Bow' },
  { id: 'crown', label: 'Royal Crown' },
  { id: 'wings', label: 'Angel Wings' },
  { id: 'halo', label: 'Star Halo' },
  { id: 'collar', label: 'Bell Collar' },
  { id: 'glasses', label: 'Cool Shades' },
  { id: 'aura', label: 'Crystal Aura' },
  { id: 'scarf', label: 'Cozy Scarf' },
];

export const PET_TRAITS = ['classic', 'winged', 'horned', 'fluffy', 'crowned', 'sparkly'];

export const PET_COLOR_SWATCHES = [
  { id: 'pink', label: 'Sakura Pink', color: '#ffc2df' },
  { id: 'rose', label: 'Bubblegum', color: '#ff7ec4' },
  { id: 'cream', label: 'Vanilla Cream', color: '#ffe8c2' },
  { id: 'white', label: 'Snow White', color: '#fff8fc' },
  { id: 'lavender', label: 'Lavender', color: '#d4bcff' },
  { id: 'mint', label: 'Matcha Mint', color: '#aef0d4' },
  { id: 'sky', label: 'Sky Blue', color: '#9ed6ff' },
  { id: 'peach', label: 'Sunny Peach', color: '#ffc49b' },
  { id: 'lemon', label: 'Lemon Drop', color: '#fff08a' },
  { id: 'coral', label: 'Coral Fizz', color: '#ff8a80' },
  { id: 'aqua', label: 'Tidal Aqua', color: '#5be7e0' },
  { id: 'indigo', label: 'Midnight', color: '#45488a' },
  { id: 'gold', label: 'Honey Gold', color: '#ffd452' },
  { id: 'berry', label: 'Berry Plum', color: '#b565d9' },
  { id: 'espresso', label: 'Mocha Cocoa', color: '#8a5a44' },
  { id: 'obsidian', label: 'Onyx', color: '#2b2d3b' },
];

export const PET_RARITY_COLORS = {
  Common: '#7d8a9e',
  Uncommon: '#34b876',
  Rare: '#3b9cff',
  'Ultra-Rare': '#a65cff',
  Epic: '#ff4fa3',
  Legendary: '#ffa21a',
  Mythic: '#ff3b5c',
};

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

export const PET_THEMES = [
  // Egg 1: Blossom Starter Egg (3 Stars) — 4 themes x 24 species = 96 pets
  { key: 'blossom', prefix: 'Sakura', egg: 'egg_blossom', rarity: 'Common', hue: 335, sat: 82, lit: 84, accHue: 340, eyeColor: '#2a1220', pattern: 'bicolor', accessory: 'bow', trait: 'classic', desc: 'Soft cherry-blossom plushie' },
  { key: 'mochi', prefix: 'Mochi', egg: 'egg_blossom', rarity: 'Common', hue: 25, sat: 78, lit: 86, accHue: 348, eyeColor: '#36211c', pattern: 'solid', accessory: 'collar', trait: 'fluffy', desc: 'Sweet frosted pastry friend' },
  { key: 'vanilla', prefix: 'Cotton', egg: 'egg_blossom', rarity: 'Uncommon', hue: 205, sat: 80, lit: 85, accHue: 325, eyeColor: '#1f2c4a', pattern: 'ombre', accessory: 'none', trait: 'fluffy', desc: 'Fluffy cloud-soft companion' },
  { key: 'strawberry', prefix: 'Berry', egg: 'egg_blossom', rarity: 'Rare', hue: 350, sat: 88, lit: 74, accHue: 95, eyeColor: '#260b16', pattern: 'spotted', accessory: 'bow', trait: 'classic', desc: 'Fresh berry patch cutie' },

  // Egg 2: Meadow & Woods Egg (8 Stars) — 4 themes x 24 species = 96 pets
  { key: 'matcha', prefix: 'Matcha', egg: 'egg_meadow', rarity: 'Common', hue: 142, sat: 58, lit: 76, accHue: 38, eyeColor: '#16301f', pattern: 'bicolor', accessory: 'scarf', trait: 'classic', desc: 'Crisp green tea meadow pal' },
  { key: 'clover', prefix: 'Clover', egg: 'egg_meadow', rarity: 'Uncommon', hue: 118, sat: 66, lit: 70, accHue: 52, eyeColor: '#142914', pattern: 'spotted', accessory: 'none', trait: 'fluffy', desc: 'Four-leaf lucky woodland buddy' },
  { key: 'honey', prefix: 'Honey', egg: 'egg_meadow', rarity: 'Rare', hue: 40, sat: 92, lit: 72, accHue: 22, eyeColor: '#382208', pattern: 'striped', accessory: 'collar', trait: 'classic', desc: 'Warm golden sunbeam creature' },
  { key: 'autumn', prefix: 'Amber', egg: 'egg_meadow', rarity: 'Ultra-Rare', hue: 18, sat: 84, lit: 64, accHue: 45, eyeColor: '#38160a', pattern: 'ombre', accessory: 'scarf', trait: 'horned', desc: 'Autumn leaf woodland guardian' },

  // Egg 3: Ocean & Coral Egg (15 Stars) — 4 themes x 24 species = 96 pets
  { key: 'seafoam', prefix: 'Seafoam', egg: 'egg_ocean', rarity: 'Uncommon', hue: 170, sat: 72, lit: 75, accHue: 195, eyeColor: '#0e2f38', pattern: 'bicolor', accessory: 'none', trait: 'classic', desc: 'Sparkling coastal breeze friend' },
  { key: 'coral', prefix: 'Coral', egg: 'egg_ocean', rarity: 'Rare', hue: 6, sat: 88, lit: 76, accHue: 182, eyeColor: '#2e1118', pattern: 'spotted', accessory: 'glasses', trait: 'classic', desc: 'Reef-dwelling pastel swimmer' },
  { key: 'glacier', prefix: 'Glacier', egg: 'egg_ocean', rarity: 'Ultra-Rare', hue: 198, sat: 86, lit: 82, accHue: 225, eyeColor: '#0a2e5c', pattern: 'ombre', accessory: 'halo', trait: 'sparkly', desc: 'Frosted aurora crystal companion' },
  { key: 'pearl', prefix: 'Pearl', egg: 'egg_ocean', rarity: 'Epic', hue: 265, sat: 65, lit: 86, accHue: 185, eyeColor: '#2a1f4a', pattern: 'galaxy', accessory: 'crown', trait: 'winged', desc: 'Iridescent deep-sea treasure' },

  // Egg 4: Celestial & Galaxy Egg (25 Stars) — 5 themes x 24 species = 120 pets
  { key: 'twilight', prefix: 'Lavender', egg: 'egg_cosmos', rarity: 'Rare', hue: 268, sat: 76, lit: 76, accHue: 320, eyeColor: '#1d1038', pattern: 'bicolor', accessory: 'halo', trait: 'sparkly', desc: 'Dusk-lit dreamy wanderer' },
  { key: 'lunar', prefix: 'Lunar', egg: 'egg_cosmos', rarity: 'Ultra-Rare', hue: 230, sat: 68, lit: 62, accHue: 50, eyeColor: '#101438', pattern: 'galaxy', accessory: 'crown', trait: 'horned', desc: 'Moonlit silver-dust mystic' },
  { key: 'nebula', prefix: 'Nebula', egg: 'egg_cosmos', rarity: 'Epic', hue: 288, sat: 82, lit: 58, accHue: 185, eyeColor: '#00e5ff', pattern: 'galaxy', accessory: 'aura', trait: 'winged', desc: 'Born inside swirling stardust' },
  { key: 'starlight', prefix: 'Starlight', egg: 'egg_cosmos', rarity: 'Legendary', hue: 48, sat: 96, lit: 68, accHue: 295, eyeColor: '#ffffff', pattern: 'galaxy', accessory: 'halo', trait: 'winged', desc: 'Shining comet voyager' },
  { key: 'eclipse', prefix: 'Eclipse', egg: 'egg_cosmos', rarity: 'Mythic', hue: 245, sat: 42, lit: 26, accHue: 34, eyeColor: '#ffd452', pattern: 'ombre', accessory: 'aura', trait: 'crowned', desc: 'Shadow & gold celestial sovereign' },

  // Egg 5: Neon Cyber & Arcade Egg (40 Stars) — 5 themes x 24 species = 120 pets
  { key: 'pixel', prefix: 'Pixel', egg: 'egg_cyber', rarity: 'Rare', hue: 156, sat: 90, lit: 56, accHue: 315, eyeColor: '#00ffaa', pattern: 'cyber', accessory: 'glasses', trait: 'classic', desc: 'Chiptune 8-bit arcade pal' },
  { key: 'volt', prefix: 'Volt', egg: 'egg_cyber', rarity: 'Ultra-Rare', hue: 54, sat: 98, lit: 60, accHue: 190, eyeColor: '#00e5ff', pattern: 'striped', accessory: 'glasses', trait: 'sparkly', desc: 'High-voltage turbo buddy' },
  { key: 'neon', prefix: 'Neon', egg: 'egg_cyber', rarity: 'Epic', hue: 320, sat: 96, lit: 62, accHue: 182, eyeColor: '#ff3ea5', pattern: 'cyber', accessory: 'aura', trait: 'winged', desc: 'Synthwave skyline cruiser' },
  { key: 'hologram', prefix: 'Holo', egg: 'egg_cyber', rarity: 'Legendary', hue: 186, sat: 94, lit: 64, accHue: 292, eyeColor: '#ffffff', pattern: 'cyber', accessory: 'halo', trait: 'horned', desc: 'Iridescent laser projection' },
  { key: 'hyper', prefix: 'Quantum', egg: 'egg_cyber', rarity: 'Mythic', hue: 256, sat: 88, lit: 44, accHue: 162, eyeColor: '#66ffd9', pattern: 'cyber', accessory: 'aura', trait: 'crowned', desc: 'Hyper-dimensional glitch herald' },

  // Egg 6: Royal Mythic Rainbow Egg (65 Stars) — 5 themes x 24 species = 120 pets
  { key: 'velvet', prefix: 'Royal', egg: 'egg_royal', rarity: 'Epic', hue: 342, sat: 86, lit: 52, accHue: 46, eyeColor: '#ffe070', pattern: 'bicolor', accessory: 'crown', trait: 'crowned', desc: 'Palace velvet champion' },
  { key: 'angelic', prefix: 'Seraph', egg: 'egg_royal', rarity: 'Legendary', hue: 35, sat: 88, lit: 90, accHue: 48, eyeColor: '#66b8ff', pattern: 'ombre', accessory: 'wings', trait: 'winged', desc: 'Heavenly cloud-wing guardian' },
  { key: 'phoenixgold', prefix: 'Solar', egg: 'egg_royal', rarity: 'Legendary', hue: 22, sat: 98, lit: 60, accHue: 54, eyeColor: '#fff4a8', pattern: 'striped', accessory: 'wings', trait: 'winged', desc: 'Blazing dawn flare spirit' },
  { key: 'diamond', prefix: 'Diamond', egg: 'egg_royal', rarity: 'Mythic', hue: 196, sat: 78, lit: 88, accHue: 280, eyeColor: '#b5f4ff', pattern: 'galaxy', accessory: 'crown', trait: 'sparkly', desc: 'Prismatic crystal heirloom' },
  { key: 'prism', prefix: 'Prism', egg: 'egg_royal', rarity: 'Mythic', hue: 300, sat: 92, lit: 74, accHue: 60, eyeColor: '#ffffff', pattern: 'ombre', accessory: 'wings', trait: 'crowned', rainbow: true, desc: 'Shifting 7-color rainbow legend' },
];

export const PET_EGGS = [
  {
    id: 'egg_blossom',
    name: 'Blossom Starter Egg',
    icon: '🥚',
    emoji: '🌸',
    cost: 3,
    shellColor: '#ffb3d8',
    spotColor: '#fff5fa',
    desc: '96 cozy pastel pets (Common -> Rare)',
    weights: { Common: 52, Uncommon: 32, Rare: 16 },
  },
  {
    id: 'egg_meadow',
    name: 'Meadow & Woods Egg',
    icon: '🥚',
    emoji: '🌿',
    cost: 8,
    shellColor: '#9be7b5',
    spotColor: '#ffe885',
    desc: '96 woodland & tea pets (Common -> Ultra-Rare)',
    weights: { Common: 35, Uncommon: 35, Rare: 22, 'Ultra-Rare': 8 },
  },
  {
    id: 'egg_ocean',
    name: 'Ocean & Pearl Egg',
    icon: '🥚',
    emoji: '🐚',
    cost: 15,
    shellColor: '#7ed9ff',
    spotColor: '#ffd4e8',
    desc: '96 coral, glacier & pearl pets (Uncommon -> Epic)',
    weights: { Uncommon: 36, Rare: 36, 'Ultra-Rare': 20, Epic: 8 },
  },
  {
    id: 'egg_cosmos',
    name: 'Celestial Galaxy Egg',
    icon: '🥚',
    emoji: '🌌',
    cost: 25,
    shellColor: '#6d5cff',
    spotColor: '#ffe066',
    desc: '120 cosmic, lunar & eclipse pets (Rare -> Mythic)',
    weights: { Rare: 34, 'Ultra-Rare': 32, Epic: 22, Legendary: 9, Mythic: 3 },
  },
  {
    id: 'egg_cyber',
    name: 'Neon Cyber Egg',
    icon: '🥚',
    emoji: '⚡',
    cost: 40,
    shellColor: '#00d4ff',
    spotColor: '#ff3ea5',
    desc: '120 neon, holo & quantum pets (Rare -> Mythic)',
    weights: { Rare: 25, 'Ultra-Rare': 30, Epic: 27, Legendary: 13, Mythic: 5 },
  },
  {
    id: 'egg_royal',
    name: 'Royal Mythic Rainbow Egg',
    icon: '🥚',
    emoji: '👑',
    cost: 65,
    shellColor: '#ffd452',
    spotColor: '#ff4fa3',
    desc: '120 crowned, winged & Prism Rainbow legends!',
    weights: { Epic: 34, Legendary: 42, Mythic: 24 },
  },
];

// Generate 27 themes * 24 archetypes = 648 distinct, individually tuned pets!
export const PET_CATALOG = [];
export const PET_CATALOG_BY_ID = new Map();

let petNum = 1;
for (let ti = 0; ti < PET_THEMES.length; ti++) {
  const th = PET_THEMES[ti];
  for (let si = 0; si < PET_ARCHETYPES.length; si++) {
    const arch = PET_ARCHETYPES[si];
    const id = `pet_${String(petNum).padStart(3, '0')}_${th.key}_${arch.id}`;
    // Deterministic per-species hue/lightness offset so every pet of all 648 has its own signature shade!
    const hueShift = ((si * 13 + ti * 7) % 28) - 14;
    const litShift = ((si * 5) % 10) - 5;
    const color = hslToHex(th.hue + hueShift, th.sat, Math.max(22, Math.min(92, th.lit + litShift)));
    const accentColor = hslToHex(th.accHue + hueShift * 1.4, Math.min(98, th.sat + 6), Math.max(28, Math.min(88, 68 - litShift)));
    const baseScale = Number((0.92 + ((si + ti) % 5) * 0.05).toFixed(2));
    const entry = {
      id,
      dexNumber: petNum,
      name: `${th.prefix} ${arch.label}`,
      species: arch.id,
      speciesLabel: arch.label,
      icon: arch.icon,
      eggId: th.egg,
      rarity: th.rarity,
      color,
      accentColor,
      eyeColor: th.eyeColor,
      pattern: th.pattern,
      accessory: th.accessory,
      trait: th.trait,
      scale: baseScale,
      rainbow: Boolean(th.rainbow),
      desc: `${th.desc} (${arch.label})`,
    };
    PET_CATALOG.push(entry);
    PET_CATALOG_BY_ID.set(id, entry);
    petNum++;
  }
}

export function getPetDef(catalogId) {
  return PET_CATALOG_BY_ID.get(catalogId) || PET_CATALOG[0];
}

export function createPetInstance(catalogId, overrides = {}) {
  const def = getPetDef(catalogId);
  return {
    uid: overrides.uid || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    catalogId: def.id,
    dexNumber: def.dexNumber,
    species: def.species,
    rarity: def.rarity,
    name: overrides.name || def.name,
    color: overrides.color || def.color,
    accentColor: overrides.accentColor || def.accentColor,
    eyeColor: overrides.eyeColor || def.eyeColor,
    pattern: overrides.pattern || def.pattern,
    accessory: overrides.accessory !== undefined ? overrides.accessory : def.accessory,
    trait: overrides.trait || def.trait,
    scale: typeof overrides.scale === 'number' ? overrides.scale : def.scale,
    rainbow: overrides.rainbow !== undefined ? Boolean(overrides.rainbow) : Boolean(def.rainbow),
  };
}

export function rollEggPet(eggId, ownedCatalogIds = null) {
  const egg = PET_EGGS.find((e) => e.id === eggId) || PET_EGGS[0];
  const pool = PET_CATALOG.filter((p) => p.eggId === egg.id);
  const weights = egg.weights;

  // Weighted rarity selection
  const entries = Object.entries(weights);
  const totalW = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * totalW;
  let pickedRarity = entries[0][0];
  for (const [rar, w] of entries) {
    r -= w;
    if (r <= 0) {
      pickedRarity = rar;
      break;
    }
  }

  let candidates = pool.filter((p) => p.rarity === pickedRarity);
  if (candidates.length === 0) candidates = pool;

  // Prefer unowned pets in that rarity 80% of the time so collectors discover all 648!
  if (ownedCatalogIds && ownedCatalogIds.size > 0 && Math.random() < 0.8) {
    const unowned = candidates.filter((p) => !ownedCatalogIds.has(p.id));
    if (unowned.length > 0) candidates = unowned;
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return createPetInstance(chosen.id);
}
