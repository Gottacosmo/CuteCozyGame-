import * as THREE from 'three';
import { MUSIC_TRACKS } from './audio.js';
import { PLACES } from './places.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const CROPS = [
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', seedCost: 1, growSec: 12, sellStars: 3, color: '#ff427b' },
  { id: 'sunflower', name: 'Sunflower', icon: '🌻', seedCost: 2, growSec: 18, sellStars: 5, color: '#ffd447' },
  { id: 'pumpkin', name: 'Pumpkin', icon: '🎃', seedCost: 3, growSec: 24, sellStars: 8, color: '#ff8a3d' },
  { id: 'matcha', name: 'Matcha Leaf', icon: '🌿', seedCost: 2, growSec: 16, sellStars: 5, color: '#5ec96e' },
  { id: 'starfruit', name: 'Starfruit', icon: '🌟', seedCost: 5, growSec: 30, sellStars: 14, color: '#ffe66d' },
];

const QUESTLINES = [
  {
    id: 'quest_lobby_tour',
    title: '✨ Chapter 1: Grand Atrium Explorer',
    rewardStars: 12,
    rewardTitle: 'Atrium Explorer',
    steps: [
      { label: 'Visit CozyVerse Grand Lobby', world: 'lobby' },
      { label: 'Visit Maplecrest Neighborhood', world: 'neighborhood' },
      { label: 'Earn 1 Minigame or Fish Star', check: ({ stars }) => stars >= 1 },
    ],
  },
  {
    id: 'quest_island_homestead',
    title: '🏝️ Chapter 2: Cozy Island Homestead',
    rewardStars: 18,
    rewardTitle: 'Island Harvester',
    steps: [
      { label: 'Sail to Cozy Islands', world: 'cozy_island' },
      { label: 'Plant & Harvest 2 Island Crops', check: ({ state }) => (state.harvestedTotal || 0) >= 2 },
    ],
  },
  {
    id: 'quest_grand_prix',
    title: '🏎️ Chapter 3: Grand Prix Champion',
    rewardStars: 22,
    rewardTitle: 'Grand Prix Pro',
    steps: [
      { label: 'Enter Sunset Grand Speedway', world: 'sunset_speedway' },
      { label: 'Complete 1 Grand Prix Lap', check: ({ state }) => (state.gpLaps || 0) >= 1 },
    ],
  },
  {
    id: 'quest_concert_legend',
    title: '🎤 Chapter 4: Arena Supernova',
    rewardStars: 25,
    rewardTitle: 'Festival Legend',
    unlockWings: true,
    steps: [
      { label: 'Enter Live Concert & Event Arena', world: 'concert_arena' },
      { label: 'Trigger a Live Light Show or Fireworks', check: ({ state }) => Boolean(state.didConcertFx) },
      { label: 'Share 1 Snapshot to CozyGram', check: ({ state }) => Boolean(state.postedCozygram) },
    ],
  },
];

let _communityApiUrl = (p) => p;

async function apiReq(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(_communityApiUrl(path), opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export function setupCommunitySystems({
  scene,
  character,
  pet,
  minigames,
  vehicleCtrl,
  multiplayer,
  accountClient,
  musicPlayer,
  fishBag,
  groceryBag,
  ui,
  skyUniforms = null,
  extraFeatures = null,
  getRoomData,
  switchWorld,
  openMyApartment,
  showToast,
}) {
  _communityApiUrl = (p) => (accountClient?._apiUrl ? accountClient._apiUrl(p) : p);
  const modal = document.getElementById('community-modal');
  const stage = document.getElementById('community-modal-body');
  const openBtn = document.getElementById('open-community-btn');
  const closeBtn = document.getElementById('close-community-btn');

  let activeTab = 'marketplace'; // marketplace | career | racing | island | concert | clubs | contests | shops | quests | party | cozygram
  let activeShopBooth = 'booth_1';
  let activeSnapshotDataUrl = '';

  const state = {
    career: { shiftCount: 0, rentTier: 1, lastShiftAt: 0 },
    carTuning: { engineLevel: 1, driftLevel: 1, nitroLevel: 1, bestLapSec: null, gpLaps: 0 },
    island: {
      plots: Array.from({ length: 12 }, () => null), // { cropId, plantedAt, watered }
      crateCount: 0,
      produceBag: [],
      harvestedTotal: 0,
    },
    quests: {
      visitedWorlds: ['lobby'],
      claimed: [],
      didConcertFx: false,
      postedCozygram: false,
    },
    party: {
      queue: ['sunset_speedway', 'obby_sky', 'obby_candy', 'cozy_island', 'concert_arena'],
      activeIndex: 0,
      wins: 0,
      code: '',
    },
    family: {
      role: 'Solo Explorer',
      members: [],
      sharedHome: true,
    },
    battlePass: {
      xp: 0,
      claimedTiers: [],
    },
    boss: {
      name: 'Giant Pastel Pinata Boss',
      hp: 100,
      maxHp: 100,
      defeats: 0,
    },
    season: 'spring',
    customPose: { headX: 0, lArmZ: 0.25, rArmZ: -0.25, torsoX: 0 },
    hudScale: 1.0,
  };

  function getSerializableState() {
    return JSON.parse(JSON.stringify(state));
  }

  function applySerializableState(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (saved.career) Object.assign(state.career, saved.career);
    if (saved.carTuning) {
      Object.assign(state.carTuning, saved.carTuning);
      vehicleCtrl?.setTuning(state.carTuning);
    }
    if (saved.island) Object.assign(state.island, saved.island);
    if (saved.quests) Object.assign(state.quests, saved.quests);
    if (saved.party) Object.assign(state.party, saved.party);
    if (saved.family) Object.assign(state.family, saved.family);
    if (saved.battlePass) Object.assign(state.battlePass, saved.battlePass);
    if (saved.season) state.season = saved.season;
    if (saved.hudScale) {
      state.hudScale = saved.hudScale;
      const mc = document.getElementById('mobile-controls');
      if (mc) mc.style.transform = `scale(${state.hudScale})`;
    }
  }

  function noteWorldVisit(worldId) {
    if (worldId && !state.quests.visitedWorlds.includes(worldId)) {
      state.quests.visitedWorlds.push(worldId);
    }
    if (activeJob) {
      if (worldId === activeJob.worldId) syncJobBeaconToActiveStep();
      else clearJobBeacon();
    }
  }

  function open(tab = null, opts = {}) {
    if (tab) activeTab = tab;
    if (opts.boothId) activeShopBooth = opts.boothId;
    modal?.classList.remove('hidden');
    render();
  }

  function close() {
    modal?.classList.add('hidden');
  }

  openBtn?.addEventListener('click', () => open());
  closeBtn?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => { if (e.target === modal) close(); });

  // CozyGram Post hook from Snapshot Polaroid modal!
  const postSnapBtn = document.getElementById('post-cozygram-btn');
  postSnapBtn?.addEventListener('click', async () => {
    const imgEl = document.getElementById('polaroid-img');
    if (!imgEl || !imgEl.src) {
      showToast('Take a snapshot [P] first!');
      return;
    }
    activeSnapshotDataUrl = imgEl.src;
    document.getElementById('polaroid-modal')?.classList.add('hidden');
    open('cozygram');
  });

  let activeJob = null; // { id, title, icon, pay, worldId, stepIdx, steps, holdItem }
  let jobBeaconGroup = null;
  const JOB_DEFS = {
    barista: {
      id: 'barista',
      icon: '☕',
      name: 'Velvet Cafe Barista',
      pay: 8,
      holdItem: 'drink',
      defaultWorld: 'neighborhood',
      buildSteps: (worldId) => worldId === 'lobby'
        ? [
            { x: -24.0, z: -6.0, label: 'Pick up Espresso Beans & Milk at West Cafe', prompt: 'Collect Beans & Milk' },
            { x: -14.0, z: -11.5, label: 'Brew & Steam Velvet Latte at Lounge Bar', prompt: 'Brew & Steam Latte' },
            { x: 14.0, z: -11.5, label: 'Serve Hot Latte to Courtyard Customer', prompt: 'Serve Customer Order' },
          ]
        : [
            { x: -13.2, z: 5.6, label: 'Brew Espresso Shots at Velvet Bakery Counter', prompt: 'Brew Espresso Order' },
            { x: -10.0, z: 5.2, label: 'Plate Fresh Croissant at Cafe Patio', prompt: 'Plate Pastry Order' },
            { x: 0.0, z: 2.5, label: 'Deliver Order to Maplecrest Town Plaza', prompt: 'Serve Town Plaza Customer' },
          ],
    },
    delivery: {
      id: 'delivery',
      icon: '📦',
      name: 'Express Parcel Driver',
      pay: 10,
      holdItem: 'grocery',
      defaultWorld: 'neighborhood',
      buildSteps: (worldId) => {
        if (worldId === 'lobby') {
          return [
            { x: 24.0, z: 0.0, label: 'Load Express Crate at East Storefront', prompt: 'Load Express Crate' },
            { x: -24.0, z: 6.0, label: 'Drop Parcel #1 at West Boutique', prompt: 'Deliver Parcel #1' },
            { x: 0.0, z: -19.5, label: 'Deliver Signed Package at Plaza Hub', prompt: 'Complete Delivery #2' },
          ];
        }
        const dropHouses = [
          { x: -24, z: -46, lot: 3 }, { x: 12, z: -46, lot: 6 }, { x: 36, z: -46, lot: 8 },
          { x: -36, z: 46, lot: 11 }, { x: 0, z: 46, lot: 14 }, { x: 24, z: 46, lot: 16 },
          { x: -46, z: -4, lot: 21 }, { x: 46, z: 8, lot: 28 },
        ];
        const a = dropHouses[Math.floor(Math.random() * dropHouses.length)];
        const b = dropHouses[(dropHouses.indexOf(a) + 3) % dropHouses.length];
        return [
          { x: 24.5, z: -10.0, label: 'Pick Up Express Parcels at Parcel Hub', prompt: 'Load Express Parcels' },
          { x: a.x, z: a.z, label: `Deliver Parcel #1 to House Lot #${a.lot} (Drive or Walk!)`, prompt: `Deliver to Lot #${a.lot}` },
          { x: b.x, z: b.z, label: `Deliver Parcel #2 to House Lot #${b.lot}`, prompt: `Deliver to Lot #${b.lot}` },
        ];
      },
    },
    groomer: {
      id: 'groomer',
      icon: '🐾',
      name: 'Paws Pet Groomer',
      pay: 9,
      holdItem: 'plushie',
      defaultWorld: 'neighborhood',
      buildSteps: (worldId) => worldId === 'lobby'
        ? [
            { x: -14.0, z: 12.0, label: 'Pick Up Pet Brush & Shampoo at SW Lounge', prompt: 'Grab Grooming Kit' },
            { x: 0.0, z: 3.5, label: 'Give Warm Bubble Wash by Atrium Fountain', prompt: 'Bubble Wash & Brush' },
            { x: 14.0, z: 12.0, label: 'Add Ribbon Bow & Treat at SE Lounge', prompt: 'Finish Pet Styling' },
          ]
        : [
            { x: 10.0, z: -5.5, label: 'Check In Puppies at Paws & Whiskers Pet Shop', prompt: 'Pick Up Pet Order' },
            { x: 13.5, z: -5.5, label: 'Bubble Bath, Brush & Cute Bow Trim', prompt: 'Wash & Brush Pet' },
            { x: -12.0, z: -46.0, label: 'Return Pampered Pet to House Lot #4', prompt: 'Return Happy Pet' },
          ],
    },
    mechanic: {
      id: 'mechanic',
      icon: '🔧',
      name: 'Speedway Mechanic',
      pay: 11,
      holdItem: 'gem',
      defaultWorld: 'sunset_speedway',
      buildSteps: (worldId) => worldId === 'neighborhood'
        ? [
            { x: -26.0, z: 36.0, label: 'Inspect & Change Tires on Blush Coupe', prompt: 'Swap Tires' },
            { x: 26.0, z: -36.0, label: 'Tune Battery & Brakes on Emerald EV', prompt: 'Tune Engine & Brakes' },
            { x: 0.0, z: 0.0, label: 'Sign Off Inspection at Town Hub', prompt: 'Finish Vehicle Check' },
          ]
        : [
            { x: -14.0, z: 14.0, label: 'Grab Pit-Stop Turbo Tires', prompt: 'Grab Turbo Tires' },
            { x: 0.0, z: 18.0, label: 'Tune Race Car Engine in Pit Lane', prompt: 'Tune Race Engine' },
            { x: 18.0, z: 0.0, label: 'Inspect Track Checkpoints & Finish Line', prompt: 'Complete Track Safety Check' },
          ],
    },
  };

  function clearJobBeacon() {
    if (jobBeaconGroup) {
      scene.remove(jobBeaconGroup);
      jobBeaconGroup.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      jobBeaconGroup = null;
    }
  }

  function syncJobBeaconToActiveStep() {
    clearJobBeacon();
    const hud = document.getElementById('job-hud');
    if (!activeJob) {
      hud?.classList.add('hidden');
      return;
    }
    const step = activeJob.steps[activeJob.stepIdx];
    if (!step) return;
    hud?.classList.remove('hidden');
    const titleEl = document.getElementById('job-hud-title');
    if (titleEl) titleEl.textContent = `${activeJob.icon} ${activeJob.name}`;

    const g = new THREE.Group();
    const rd = getRoomData?.();
    const gy = rd?.groundHeightAt ? rd.groundHeightAt(step.x, step.z) : 0;
    g.position.set(step.x, gy, step.z);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.11, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#00e5ff', emissive: '#00e5ff', emissiveIntensity: 1.5, roughness: 0.2 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.42, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#ff8ec7', transparent: true, opacity: 0.34, depthWrite: false })
    );
    beam.position.y = 8.0;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffaa00', emissiveIntensity: 1.4, roughness: 0.15 })
    );
    gem.position.y = 2.6;
    g.add(ring, beam, gem);
    g.userData.ring = ring;
    g.userData.gem = gem;
    scene.add(g);
    jobBeaconGroup = g;
  }

  function getCareerRank(shifts) {
    if (shifts >= 15) return { title: 'Manager', bonus: 4 };
    if (shifts >= 8) return { title: 'Pro', bonus: 3 };
    if (shifts >= 3) return { title: 'Skilled', bonus: 1 };
    return { title: 'Trainee', bonus: 0 };
  }

  function cancelJobShift(silent = false) {
    if (!activeJob) return;
    activeJob = null;
    clearJobBeacon();
    document.getElementById('job-hud')?.classList.add('hidden');
    if (character?.heldItemType) character.setHeldItem(null);
    if (!silent) showToast('Ended work shift.');
  }

  function startJobShift(jobId) {
    const def = JOB_DEFS[jobId];
    if (!def) return;
    const curWorld = getRoomData?.()?.place?.id || 'lobby';
    const supportsCur =
      (jobId === 'mechanic' && (curWorld === 'sunset_speedway' || curWorld === 'neighborhood'))
      || (jobId !== 'mechanic' && (curWorld === 'neighborhood' || curWorld === 'lobby'));
    const targetWorld = supportsCur ? curWorld : def.defaultWorld;

    activeJob = {
      id: def.id,
      icon: def.icon,
      name: def.name,
      pay: def.pay,
      worldId: targetWorld,
      stepIdx: 0,
      steps: def.buildSteps(targetWorld),
      holdItem: def.holdItem,
      startedAt: performance.now(),
    };

    close();
    character?.setHeldItem?.(def.holdItem);

    if (curWorld !== targetWorld) {
      clearJobBeacon();
      document.getElementById('job-hud')?.classList.remove('hidden');
      const titleEl = document.getElementById('job-hud-title');
      const taskEl = document.getElementById('job-hud-task');
      if (titleEl) titleEl.textContent = `${def.icon} ${def.name}`;
      if (taskEl) taskEl.textContent = `Heading to ${targetWorld}...`;
      switchWorld?.(targetWorld);
    } else {
      syncJobBeaconToActiveStep();
    }
    showToast(`${def.icon} Shift Started: ${activeJob.steps[0].label}! Follow the glowing beacon.`, 3600);
    musicPlayer?.playSfx('checkpoint');
  }

  function completeCurrentJobStep() {
    if (!activeJob) return false;
    const curWorld = getRoomData?.()?.place?.id || 'lobby';
    if (curWorld !== activeJob.worldId) return false;
    const step = activeJob.steps[activeJob.stepIdx];
    if (!step) return false;
    const d = Math.hypot(character.root.position.x - step.x, character.root.position.z - step.z);
    if (d > 4.2) return false;

    activeJob.stepIdx++;
    if (activeJob.stepIdx < activeJob.steps.length) {
      musicPlayer?.playSfx('checkpoint');
      const nextStep = activeJob.steps[activeJob.stepIdx];
      syncJobBeaconToActiveStep();
      showToast(`✅ Task Done! Next (${activeJob.stepIdx + 1}/${activeJob.steps.length}): ${nextStep.label}`, 3200);
      return true;
    }

    // Shift Complete! Paycheck + Rank + Lease Bonus
    state.career.shiftCount++;
    state.career.lastShiftAt = Date.now();
    const leaseBonus = state.career.rentTier === 3 ? 3 : state.career.rentTier === 2 ? 1 : 0;
    const rank = getCareerRank(state.career.shiftCount);
    const totalPay = activeJob.pay + leaseBonus + rank.bonus;
    const finishedName = activeJob.name;
    minigames.addStars(totalPay);
    musicPlayer?.playSfx('win');
    character?.triggerPose?.();
    cancelJobShift(true);
    showToast(`💼 ${finishedName} Shift Complete! Paycheck: +${totalPay} ★ (${rank.title} Rank)`, 4000);
    return true;
  }

  function getActiveJobPrompt() {
    if (!activeJob) return null;
    const curWorld = getRoomData?.()?.place?.id || 'lobby';
    if (curWorld !== activeJob.worldId) return null;
    const step = activeJob.steps[activeJob.stepIdx];
    if (!step) return null;
    const d = Math.hypot(character.root.position.x - step.x, character.root.position.z - step.z);
    if (d <= 4.0) return `${activeJob.icon} ${step.prompt}`;
    return null;
  }

  function updateJob(dt, elapsed) {
    if (!activeJob) return;
    const curWorld = getRoomData?.()?.place?.id || 'lobby';
    if (curWorld !== activeJob.worldId) return;
    if (!jobBeaconGroup) syncJobBeaconToActiveStep();
    if (jobBeaconGroup) {
      if (jobBeaconGroup.userData.ring) {
        jobBeaconGroup.userData.ring.rotation.z = elapsed * 2.2;
        const s = 0.94 + Math.sin(elapsed * 4.5) * 0.08;
        jobBeaconGroup.userData.ring.scale.setScalar(s);
      }
      if (jobBeaconGroup.userData.gem) {
        jobBeaconGroup.userData.gem.rotation.y = elapsed * 2.6;
        jobBeaconGroup.userData.gem.position.y = 2.55 + Math.sin(elapsed * 3.4) * 0.25;
      }
    }
    const step = activeJob.steps[activeJob.stepIdx];
    if (!step) return;
    const dx = step.x - character.root.position.x;
    const dz = step.z - character.root.position.z;
    const dist = Math.hypot(dx, dz);
    const deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dirLabel = dirs[Math.round(((deg + 360) % 360) / 45) % 8];

    const taskEl = document.getElementById('job-hud-task');
    const actBtn = document.getElementById('job-hud-action-btn');
    if (taskEl) {
      taskEl.textContent = dist <= 4.0
        ? `Step ${activeJob.stepIdx + 1}/${activeJob.steps.length}: ${step.prompt} (READY!)`
        : `Step ${activeJob.stepIdx + 1}/${activeJob.steps.length}: ${step.label} • ${Math.round(dist)}m ${dirLabel}`;
    }
    if (actBtn) {
      actBtn.classList.toggle('hidden', dist > 4.0);
      actBtn.textContent = `${step.prompt} [E]`;
    }
  }

  document.getElementById('job-hud-action-btn')?.addEventListener('click', () => completeCurrentJobStep());
  document.getElementById('job-hud-cancel-btn')?.addEventListener('click', () => cancelJobShift(false));

  let selectedSeedId = 'strawberry';
  let lastFarmUpdateMs = 0;

  function updateIslandCropsInWorld() {
    const rd = getRoomData();
    if (!rd || !rd.place || rd.place.id !== 'cozy_island') return;
    const now = Date.now();
    (rd.actionZones || []).forEach((z) => {
      if (z.kind !== 'farm_plot' || !z.cropNode) return;
      const plot = state.island.plots[z.plotIdx];
      if (!plot) {
        while (z.cropNode.children.length > 0) z.cropNode.remove(z.cropNode.children[0]);
        const seedMeta = CROPS.find((c) => c.id === selectedSeedId) || CROPS[0];
        z.label = `🌱 Farm Plot #${z.plotIdx + 1} ([E] Plant ${seedMeta.icon} ${seedMeta.name} for ${seedMeta.seedCost}★)`;
        return;
      }
      const crop = CROPS.find((c) => c.id === plot.cropId) || CROPS[0];
      const elapsedSec = (now - plot.plantedAt) / 1000;
      const effGrow = plot.watered ? crop.growSec * 0.6 : crop.growSec;
      const frac = Math.min(1, elapsedSec / effGrow);

      // Build crisp 3-part 3D plant once per crop state and scale live smoothly
      if (z.cropNode.userData.cropId !== crop.id || z.cropNode.children.length === 0) {
        while (z.cropNode.children.length > 0) z.cropNode.remove(z.cropNode.children[0]);
        const plantGrp = new THREE.Group();
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.08, 0.52, 7),
          new THREE.MeshStandardMaterial({ color: '#45a858', roughness: 0.65 })
        );
        stem.position.y = 0.26;
        const leafMat = new THREE.MeshStandardMaterial({ color: '#58c468', roughness: 0.55 });
        [-1, 1].forEach((s) => {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.16), leafMat);
          leaf.position.set(s * 0.16, 0.22, 0);
          leaf.rotation.z = s * 0.35;
          plantGrp.add(leaf);
        });
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 8),
          new THREE.MeshStandardMaterial({ color: crop.color, roughness: 0.38, emissive: crop.color, emissiveIntensity: 0.08 })
        );
        fruit.position.y = 0.52;
        plantGrp.add(stem, fruit);
        plantGrp.userData.fruit = fruit;
        z.cropNode.add(plantGrp);
        z.cropNode.userData.cropId = crop.id;
      }

      const plantGrp = z.cropNode.children[0];
      if (plantGrp) {
        const sc = 0.38 + frac * 0.85;
        plantGrp.scale.setScalar(sc);
        const fruit = plantGrp.userData.fruit;
        if (fruit?.material) {
          fruit.material.emissiveIntensity = frac >= 1 ? 0.55 : 0.05;
        }
      }
      z.label = frac >= 1
        ? `🌾 Harvest Ripe ${crop.icon} ${crop.name} (+${crop.sellStars} ★ Crate)`
        : plot.watered
        ? `${crop.icon} ${crop.name} Growing (${Math.round(frac * 100)}% 💧)`
        : `${crop.icon} ${crop.name} (${Math.round(frac * 100)}%) — Press [E] to Water!`;
    });
  }

  function updateFarming() {
    const now = performance.now();
    if (now - lastFarmUpdateMs < 500) return;
    lastFarmUpdateMs = now;
    updateIslandCropsInWorld();
  }

  function handleWorldZone(zone) {
    if (!zone) return false;
    if (zone.kind === 'open_marketplace') { open('marketplace'); return true; }
    if (zone.kind === 'open_career_sim') { open('career'); return true; }
    if (zone.kind === 'start_job_shift' && zone.jobId) { startJobShift(zone.jobId); return true; }
    if (zone.kind === 'open_grand_prix') { open('racing'); return true; }
    if (zone.kind === 'open_island_panel') { open('island'); return true; }
    if (zone.kind === 'open_concert_controls') { open('concert'); return true; }
    if (zone.kind === 'open_clubs') { open('clubs'); return true; }
    if (zone.kind === 'open_contests') { open('contests'); return true; }
    if (zone.kind === 'open_cozygram') { open('cozygram'); return true; }
    if (zone.kind === 'open_party_queue') { open('party'); return true; }
    if (zone.kind === 'open_auctions') { open('auctions'); return true; }
    if (zone.kind === 'open_pets_trade') { document.getElementById('open-pets-btn')?.click(); return true; }
    if (zone.kind === 'open_player_shop') { open('shops', { boothId: zone.boothId }); return true; }
    if (zone.kind === 'street_doorbell') {
      multiplayer?.sendStreetDoorbell(zone.lotNum, `Lot #${zone.lotNum}`);
      musicPlayer?.playSfx('checkpoint');
      showToast(`🔔 Rang Neighbor Lot #${zone.lotNum} doorbell!`, 2400);
      return true;
    }
    if (zone.kind === 'farm_animal') {
      state.island.produceBag.unshift({ name: zone.produce, stars: 3 });
      musicPlayer?.playSfx('win');
      showToast(`🐄 Collected ${zone.produce} for Farmers Market!`, 2400);
      return true;
    }
    if (zone.kind === 'tp_my_apartment') {
      openMyApartment?.();
      musicPlayer?.playSfx('pop');
      return true;
    }
    if (zone.kind === 'farm_plot') {
      const idx = zone.plotIdx;
      const plot = state.island.plots[idx];
      if (!plot) {
        const seed = CROPS.find((c) => c.id === selectedSeedId) || CROPS[0];
        if (minigames.stars < seed.seedCost) {
          showToast(`Need ${seed.seedCost} ⭐ to plant ${seed.icon} ${seed.name}! Open Modes -> Island to pick cheaper seeds.`);
          open('island');
          return true;
        }
        minigames.addStars(-seed.seedCost);
        state.island.plots[idx] = { cropId: seed.id, plantedAt: Date.now(), watered: false };
        updateIslandCropsInWorld();
        musicPlayer?.playSfx('pop');
        character?.triggerPose?.();
        showToast(`🌱 Planted ${seed.icon} ${seed.name} in Plot #${idx + 1}! Press [E] again to water!`, 2600);
        return true;
      }
      const crop = CROPS.find((c) => c.id === plot.cropId) || CROPS[0];
      const effGrow = plot.watered ? crop.growSec * 0.6 : crop.growSec;
      if ((Date.now() - plot.plantedAt) / 1000 >= effGrow) {
        state.island.plots[idx] = null;
        state.island.produceBag.unshift({ name: `${crop.icon} ${crop.name}`, stars: crop.sellStars });
        state.island.harvestedTotal = (state.island.harvestedTotal || 0) + 1;
        updateIslandCropsInWorld();
        musicPlayer?.playSfx('win');
        showToast(`🌾 Harvested ${crop.icon} ${crop.name}! Sell at Farmers Market (+${crop.sellStars} ★)`, 2600);
      } else if (!plot.watered) {
        plot.watered = true;
        updateIslandCropsInWorld();
        musicPlayer?.playSfx('pop');
        showToast(`💧 Watered ${crop.icon} ${crop.name}! Grows 40% faster!`);
      } else {
        const rem = Math.max(1, Math.ceil(effGrow - (Date.now() - plot.plantedAt) / 1000));
        showToast(`${crop.icon} ${crop.name} is watered and ready in ~${rem}s!`);
      }
      return true;
    }
    return false;
  }

  async function render() {
    if (!stage || !modal || modal.classList.contains('hidden')) return;
    const stars = minigames ? minigames.stars : 0;
    const tabs = [
      ['marketplace', '🛍️ Marketplace'],
      ['career', '💼 Career & Kitchen'],
      ['racing', '🏎️ Grand Prix'],
      ['island', '🏝️ Cozy Island'],
      ['concert', '🎤 Concert Stage'],
      ['clubs', '🛡️ Clubs'],
      ['contests', '🏆 Contests'],
      ['shops', '🏪 Cafes & Shops'],
      ['auctions', '🔨 Auctions'],
      ['boss', '🦕 Boss Raid'],
      ['radio', '📻 Radio DJ'],
      ['battlepass', '🎖️ 50-Tier Pass'],
      ['family', '👨‍👩‍👧 Family RP'],
      ['pose', '🕺 Pose Editor'],
      ['hud_season', '🌤️ Seasons & HUD'],
      ['quests', '🗺️ Quests'],
      ['party', '🎮 Party & Mod'],
      ['cozygram', '📸 CozyGram'],
    ];

    stage.innerHTML = '';
    const nav = document.createElement('div');
    nav.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;';
    const row = document.createElement('div');
    row.className = 'chip-row';
    tabs.forEach(([id, lbl]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-btn' + (activeTab === id ? ' active' : '');
      b.textContent = lbl;
      b.addEventListener('click', () => { activeTab = id; render(); });
      row.appendChild(b);
    });
    const pill = document.createElement('span');
    pill.className = 'stars-pill';
    pill.style.cssText = 'font-size:13px;padding:4px 11px;';
    pill.textContent = `⭐ ${stars} Stars`;
    nav.append(row, pill);
    stage.appendChild(nav);

    const body = document.createElement('div');
    body.style.cssText = 'max-height:60vh;overflow-y:auto;padding-right:4px;';
    stage.appendChild(body);

    if (activeTab === 'marketplace') {
      body.innerHTML = `
        <div style="background:rgba(255,245,250,0.92);border-radius:14px;padding:12px;margin-bottom:12px;">
          <h3 style="margin:0 0 8px 0;">✨ List Your Creation (Creator gets 70% Star Cut!)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input id="mkt-title" class="name-input" type="text" placeholder="Item title (e.g. Pink Hoodie / My Build)..." style="flex:1;min-width:160px;" />
            <select id="mkt-kind" class="pastel-select">
              <option value="shirt">👕 Painted Shirt / Outfit</option>
              <option value="obj_hat">🗿 Current .OBJ Avatar / Hat</option>
              <option value="prefab">🏗️ Current Outfit / Prefab Preset</option>
            </select>
            <input id="mkt-price" class="name-input" type="number" min="1" max="500" value="8" style="width:82px;" title="Price in Stars" />
            <button id="mkt-publish-btn" class="pastel-pill-btn" type="button">List for Sale</button>
          </div>
        </div>
        <div id="mkt-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;"><div class="tiny-note">Loading Creator Marketplace...</div></div>
      `;
      body.querySelector('#mkt-publish-btn')?.addEventListener('click', async () => {
        if (!accountClient.isSignedIn()) { showToast('Sign in first to list items on Marketplace!'); return; }
        const title = body.querySelector('#mkt-title').value.trim();
        const kind = body.querySelector('#mkt-kind').value;
        const price = parseInt(body.querySelector('#mkt-price').value, 10) || 5;
        let payload = {};
        if (kind === 'shirt') {
          payload = { topColor: character.state.topColor, bottomColor: character.state.bottomColor, customShirtDataUrl: character.state.customShirtDataUrl };
        } else if (kind === 'obj_hat') {
          payload = { objModelId: character.state.objModelId, customObjText: character.state.customObjText?.slice(0, 120000) || null };
        } else {
          payload = character.getSerializableState();
        }
        try {
          await apiReq('/api/marketplace/publish', 'POST', { token: accountClient.token, title, kind, price, payload });
          showToast(`🛍️ Listed "${title}" for ${price} ⭐!`);
          render();
        } catch (e) { showToast(e.message); }
      });
      apiReq('/api/marketplace/list').then((d) => {
        const g = body.querySelector('#mkt-grid');
        if (!g) return;
        g.innerHTML = '';
        if (!d.items?.length) { g.innerHTML = '<p class="tiny-note">No player listings yet—be the first creator to list one above!</p>'; return; }
        d.items.forEach((it) => {
          const card = document.createElement('div');
          card.style.cssText = 'background:#fff;border:1.5px solid rgba(255,142,199,0.35);border-radius:12px;padding:10px;';
          card.innerHTML = `
            <div style="font-weight:800;">${it.kind === 'shirt' ? '👕' : it.kind === 'obj_hat' ? '🗿' : '🏗️'} ${it.title}</div>
            <div class="tiny-note">By ${it.sellerDisplay} • ${it.salesCount} sold</div>
            <button class="pastel-pill-btn" style="margin-top:8px;width:100%;" type="button">Buy & Equip (${it.price} ⭐)</button>
          `;
          card.querySelector('button').addEventListener('click', async () => {
            if (minigames.stars < it.price) { showToast(`Need ${it.price} ⭐!`); return; }
            try {
              const res = await apiReq('/api/marketplace/buy', 'POST', { token: accountClient.token, id: it.id });
              minigames.addStars(-it.price);
              if (res.item?.payload) character.applyCustomization(res.item.payload);
              musicPlayer?.playSfx('win');
              showToast(`🎉 Bought & equipped "${it.title}"!`);
              render();
            } catch (e) { showToast(e.message); }
          });
          g.appendChild(card);
        });
      }).catch(() => {});
    } else if (activeTab === 'career') {
      const rentTiers = [
        { tier: 1, name: 'Tier 1: Cozy Starter Cottage', rent: 0, perk: 'Unlocked' },
        { tier: 2, name: 'Tier 2: Maplecrest Townhouse', rent: 15, perk: '+1 ★ Career Bonus' },
        { tier: 3, name: 'Tier 3: Oakwood Manor Estate', rent: 40, perk: '+3 ★ Career Bonus' },
      ];
      const jobs = Object.values(JOB_DEFS);
      const recipes = [
        { id: 'cake', name: '🍓 Strawberry Shortcake', bonus: 6, need: 1 },
        { id: 'sushi', name: '🍣 Sunset Sushi Roll', bonus: 8, need: 1 },
        { id: 'latte', name: '🍯 Honey Starlight Latte', bonus: 5, speedBoost: true, need: 1 },
      ];
      const rank = getCareerRank(state.career.shiftCount);
      const leaseBonus = state.career.rentTier === 3 ? 3 : state.career.rentTier === 2 ? 1 : 0;
      body.innerHTML = `
        <div style="display:grid;gap:12px;">
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 6px 0;">💼 Interactive Town Careers (${state.career.shiftCount} Shifts • Rank: ${rank.title} +${rank.bonus} ★)</h3>
            <p class="tiny-note" style="margin:0 0 10px 0;">Start a 3-step shift in the 3D world — follow the glowing beacon, complete tasks with <b>E</b>, and earn your paycheck!</p>
            <div id="career-jobs-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🏡 House Rent & Leases (Current: Tier ${state.career.rentTier})</h3>
            <div class="chip-row" id="career-rent-row"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🍳 Recipe Kitchen (Cook Groceries/Fish/Produce — Have ${(groceryBag?.length || 0) + (fishBag?.length || 0) + state.island.produceBag.length} Ingredients)</h3>
            <div class="chip-row" id="career-cook-row"></div>
          </div>
        </div>
      `;
      const jr = body.querySelector('#career-jobs-row');
      jobs.forEach((j) => {
        const isCur = activeJob?.id === j.id;
        const card = document.createElement('div');
        card.style.cssText = `background:#fff7fb;border:1.5px solid ${isCur ? '#ff3e96' : 'rgba(255,142,199,0.35)'};border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;`;
        card.innerHTML = `
          <div style="font-weight:800;">${j.icon} ${j.name}</div>
          <div class="tiny-note">3 Tasks in ${j.defaultWorld === 'sunset_speedway' ? 'Speedway / Town' : 'Maplecrest / Lobby'} • Pay: <b>+${j.pay + leaseBonus + rank.bonus} ★</b></div>
        `;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = isCur ? 'chip-btn danger' : 'pastel-pill-btn';
        b.textContent = isCur ? 'End Active Shift' : `Start ${j.icon} Shift ▶`;
        b.addEventListener('click', () => {
          if (isCur) { cancelJobShift(false); render(); }
          else startJobShift(j.id);
        });
        card.appendChild(b);
        jr.appendChild(card);
      });
      const rr = body.querySelector('#career-rent-row');
      rentTiers.forEach((rt) => {
        const owned = state.career.rentTier >= rt.tier;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (state.career.rentTier === rt.tier ? ' active' : '');
        b.textContent = owned ? `✓ ${rt.name} (${rt.perk})` : `Lease ${rt.name} (${rt.rent} ⭐)`;
        b.addEventListener('click', () => {
          if (owned) { state.career.rentTier = rt.tier; render(); return; }
          if (minigames.stars < rt.rent) { showToast(`Need ${rt.rent} ⭐!`); return; }
          minigames.addStars(-rt.rent);
          state.career.rentTier = rt.tier;
          musicPlayer?.playSfx('win');
          showToast(`🏡 Leased ${rt.name}!`);
          render();
        });
        rr.appendChild(b);
      });
      const cr = body.querySelector('#career-cook-row');
      recipes.forEach((rc) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn active';
        b.textContent = `Cook ${rc.name} (+${rc.bonus} ★)`;
        b.addEventListener('click', () => {
          if (groceryBag.length > 0) groceryBag.pop();
          else if (fishBag.length > 0) fishBag.pop();
          else if (state.island.produceBag.length > 0) state.island.produceBag.pop();
          else { showToast('Grab free samples at FreshMart, catch 1 fish, or harvest a crop first!'); return; }
          ui.renderBag({ fishBag, groceryBag });
          minigames.addStars(rc.bonus);
          if (rc.speedBoost) character.speedMult = 1.45;
          musicPlayer?.playSfx('win');
          showToast(`🍳 Cooked & enjoyed ${rc.name}! (+${rc.bonus} ★)`, 2800);
          render();
        });
        cr.appendChild(b);
      });
    } else if (activeTab === 'racing') {
      body.innerHTML = `
        <div style="display:grid;gap:12px;">
          <div style="background:#fff;border-radius:14px;padding:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <h3 style="margin:0;">🏁 Sunset Grand Prix League</h3>
              <div class="tiny-note">Hold <b>Shift + Steer (A/D)</b> while driving to charge a Drift Turbo Boost! Best Lap: <b>${state.carTuning.bestLapSec ? state.carTuning.bestLapSec + 's' : 'None'}</b></div>
            </div>
            <div class="chip-row">
              <button id="gp-warp-btn" class="pastel-pill-btn" type="button">🏎️ Enter Speedway</button>
              <button id="gp-record-btn" class="chip-btn active" type="button">⏱️ Log Demo Time Trial</button>
            </div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🔧 Car Tuning Garage</h3>
            <div class="chip-row" id="gp-tuning-row"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🏆 Seasonal Trophy Leaderboard</h3>
            <div id="gp-board"><div class="tiny-note">Loading leaderboard...</div></div>
          </div>
        </div>
      `;
      body.querySelector('#gp-warp-btn')?.addEventListener('click', () => { close(); switchWorld('sunset_speedway'); });
      body.querySelector('#gp-record-btn')?.addEventListener('click', async () => {
        const lap = Number((22 + Math.random() * 9 - state.carTuning.engineLevel * 1.1).toFixed(2));
        state.carTuning.gpLaps++;
        state.carTuning.bestLapSec = state.carTuning.bestLapSec ? Math.min(state.carTuning.bestLapSec, lap) : lap;
        await apiReq('/api/racing/submit', 'POST', { token: accountClient.token, displayName: character.displayName, lapSec: lap, won: true, carName: 'Custom GT' }).catch(() => {});
        multiplayer?.sendRaceFinishAnnounce(lap);
        minigames.addStars(5);
        musicPlayer?.playSfx('win');
        showToast(`🏆 Recorded Grand Prix Lap: ${lap}s (+5 ★, +3 Trophies)!`);
        render();
      });
      const tr = body.querySelector('#gp-tuning-row');
      [
        ['engineLevel', '⚡ Engine Power'],
        ['driftLevel', '💨 Drift Suspension'],
        ['nitroLevel', '🔥 Nitro Capacity'],
      ].forEach(([key, label]) => {
        const lvl = state.carTuning[key] || 1;
        const cost = lvl * 6;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn active';
        b.textContent = lvl >= 4 ? `${label}: MAX Lv4` : `Upgrade ${label} Lv${lvl}->${lvl + 1} (${cost} ⭐)`;
        b.addEventListener('click', () => {
          if (lvl >= 4) return;
          if (minigames.stars < cost) { showToast(`Need ${cost} ⭐!`); return; }
          minigames.addStars(-cost);
          state.carTuning[key] = lvl + 1;
          vehicleCtrl?.setTuning(state.carTuning);
          musicPlayer?.playSfx('win');
          showToast(`🔧 Upgraded ${label} to Lv${lvl + 1}!`);
          render();
        });
        tr.appendChild(b);
      });
      apiReq('/api/racing/leaderboard').then((d) => {
        const el = body.querySelector('#gp-board');
        if (!el) return;
        if (!d.leaderboard?.length) { el.innerHTML = '<p class="tiny-note">No race finishes recorded yet. Complete a lap!</p>'; return; }
        el.innerHTML = d.leaderboard.map((r, i) => `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #f4eaf0;"><span>#${i + 1} <b>${esc(r.displayName)}</b> (${esc(r.carName)})</span><span>🏆 ${Number(r.trophies || 0)} • ⚡ ${Number(r.bestLapSec || 0).toFixed(2)}s</span></div>`).join('');
      }).catch(() => {});
    } else if (activeTab === 'island') {
      const nextEmpty = state.island.plots.findIndex((p) => !p);
      const selCrop = CROPS.find((c) => c.id === selectedSeedId) || CROPS[0];
      body.innerHTML = `
        <div style="display:grid;gap:12px;">
          <div style="background:#fff;border-radius:14px;padding:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <h3 style="margin:0;">🏝️ Cozy Islands Farming & Homestead</h3>
              <div class="tiny-note">Active Plots: ${state.island.plots.filter(Boolean).length}/12 • Harvested: ${state.island.harvestedTotal} • Produce Ready: ${state.island.produceBag.length} • Press [E] Seed: <b>${selCrop.icon} ${selCrop.name}</b></div>
            </div>
            <button id="isl-go-btn" class="pastel-pill-btn" type="button">⛵ Teleport to Island</button>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🌱 Choose Seed (Used when pressing [E] at a Farm Plot or clicking below)</h3>
            <div class="chip-row" id="isl-seeds-row"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🪴 12 Island Plots (Click to Plant / Water / Harvest)</h3>
            <div id="isl-plots-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <strong>🧺 Sunday Farmers Market Stall</strong>
              <div class="tiny-note">Pack & sell your ${state.island.produceBag.length} harvested crops/milk/eggs/honey for instant Stars!</div>
            </div>
            <button id="isl-sell-btn" class="pastel-pill-btn" type="button">Sell All Crates (+${state.island.produceBag.reduce((s, x) => s + (x.stars || 2), 0)} ⭐)</button>
          </div>
        </div>
      `;
      body.querySelector('#isl-go-btn')?.addEventListener('click', () => { close(); switchWorld('cozy_island'); });
      const sr = body.querySelector('#isl-seeds-row');
      CROPS.forEach((c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (selectedSeedId === c.id ? ' active' : '');
        b.textContent = `${c.icon} ${c.name} (${c.seedCost}⭐ -> ${c.sellStars}⭐)`;
        b.addEventListener('click', () => {
          selectedSeedId = c.id;
          showToast(`Selected ${c.icon} ${c.name} seeds! Walk to any plot and press [E] or click a plot below.`);
          updateIslandCropsInWorld();
          render();
        });
        sr.appendChild(b);
      });
      const pg = body.querySelector('#isl-plots-grid');
      state.island.plots.forEach((p, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'chip-btn';
        card.style.cssText = 'text-align:left;padding:8px;display:flex;flex-direction:column;gap:3px;';
        if (!p) {
          card.innerHTML = `<b>Plot #${idx + 1}</b><span class="tiny-note">Empty — Plant ${selCrop.icon}</span>`;
          card.addEventListener('click', () => {
            if (minigames.stars < selCrop.seedCost) { showToast(`Need ${selCrop.seedCost} ⭐ for seeds!`); return; }
            minigames.addStars(-selCrop.seedCost);
            state.island.plots[idx] = { cropId: selCrop.id, plantedAt: Date.now(), watered: false };
            updateIslandCropsInWorld();
            musicPlayer?.playSfx('pop');
            showToast(`🌱 Planted ${selCrop.icon} ${selCrop.name} in Plot #${idx + 1}!`);
            render();
          });
        } else {
          const crop = CROPS.find((c) => c.id === p.cropId) || CROPS[0];
          const effGrow = p.watered ? crop.growSec * 0.6 : crop.growSec;
          const pct = Math.min(100, Math.round((((Date.now() - p.plantedAt) / 1000) / effGrow) * 100));
          const ripe = pct >= 100;
          if (ripe) card.classList.add('active');
          card.innerHTML = `<b>${crop.icon} Plot #${idx + 1}</b><span class="tiny-note">${ripe ? `Ripe! Harvest +${crop.sellStars}⭐` : `${pct}%${p.watered ? ' 💧' : ' (Tap Water)'}`}</span>`;
          card.addEventListener('click', () => {
            if (ripe) {
              state.island.plots[idx] = null;
              state.island.produceBag.unshift({ name: `${crop.icon} ${crop.name}`, stars: crop.sellStars });
              state.island.harvestedTotal = (state.island.harvestedTotal || 0) + 1;
              musicPlayer?.playSfx('win');
              showToast(`🌾 Harvested ${crop.icon} ${crop.name}!`);
            } else {
              p.watered = true;
              musicPlayer?.playSfx('pop');
              showToast(`💧 Watered ${crop.icon} ${crop.name}!`);
            }
            updateIslandCropsInWorld();
            render();
          });
        }
        pg?.appendChild(card);
      });
      body.querySelector('#isl-sell-btn')?.addEventListener('click', () => {
        if (!state.island.produceBag.length) { showToast('Harvest crops or farm animals on Cozy Island first!'); return; }
        const total = state.island.produceBag.reduce((s, x) => s + (x.stars || 2), 0);
        const cnt = state.island.produceBag.length;
        state.island.produceBag.length = 0;
        minigames.addStars(total);
        musicPlayer?.playSfx('win');
        showToast(`🧺 Sold ${cnt} Homestead Crate items at Sunday Farmers Market for +${total} ★!`, 3200);
        render();
      });
    } else if (activeTab === 'concert') {
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:14px;display:grid;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <h3 style="margin:0;">🎤 Live Concert & Event Arena Controls (Syncs Server-Wide!)</h3>
            <button id="con-go-btn" class="pastel-pill-btn" type="button">🎵 Go to Arena</button>
          </div>
          <div class="chip-row">
            <button class="chip-btn active" data-fx="lights" data-val="rainbow" type="button">🌈 Rainbow Light Show</button>
            <button class="chip-btn active" data-fx="lights" data-val="cyber" type="button">💠 Cyber Laser Sync</button>
            <button class="chip-btn active" data-fx="lights" data-val="gold" type="button">🌟 Golden Finale Lights</button>
            <button class="pastel-pill-btn" data-fx="fireworks" data-val="burst" type="button">🎆 Launch Server Fireworks!</button>
            <button id="con-next-song" class="chip-btn" type="button">⏭️ Next Concert Song</button>
          </div>
        </div>
      `;
      body.querySelector('#con-go-btn')?.addEventListener('click', () => { close(); switchWorld('concert_arena'); });
      body.querySelector('#con-next-song')?.addEventListener('click', () => musicPlayer?.nextTrack());
      body.querySelectorAll('[data-fx]').forEach((b) => {
        b.addEventListener('click', () => {
          state.quests.didConcertFx = true;
          getRoomData()?.triggerConcertFx?.(b.dataset.fx, b.dataset.val);
          multiplayer?.sendConcertFx(b.dataset.fx, b.dataset.val);
          musicPlayer?.playSfx(b.dataset.fx === 'fireworks' ? 'win' : 'checkpoint');
          showToast(`🎤 Triggered ${b.textContent} for everyone in the Arena!`);
        });
      });
    } else if (activeTab === 'clubs') {
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:12px;margin-bottom:10px;">
          <h3 style="margin:0 0 8px 0;">🛡️ Create a Club / Guild</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="club-emb" class="name-input" type="text" value="🌸" maxlength="4" style="width:54px;" />
            <input id="club-name" class="name-input" type="text" placeholder="Club Name..." style="flex:1;" />
            <input id="club-motto" class="name-input" type="text" placeholder="Motto..." style="flex:1;" />
            <button id="club-create-btn" class="pastel-pill-btn" type="button">Create Club</button>
            <button id="club-visit-btn" class="chip-btn active" type="button">🏛️ Visit Clubhouse</button>
          </div>
        </div>
        <div id="clubs-list" style="display:grid;gap:8px;"><div class="tiny-note">Loading clubs...</div></div>
      `;
      body.querySelector('#club-visit-btn')?.addEventListener('click', () => { close(); switchWorld('clubhouse'); });
      body.querySelector('#club-create-btn')?.addEventListener('click', async () => {
        if (!accountClient.isSignedIn()) { showToast('Sign in to create a Club!'); return; }
        try {
          await apiReq('/api/clubs/create', 'POST', {
            token: accountClient.token,
            emblem: body.querySelector('#club-emb').value,
            name: body.querySelector('#club-name').value.trim(),
            motto: body.querySelector('#club-motto').value.trim(),
          });
          showToast('🛡️ Created your Club & Shared Clubhouse!');
          render();
        } catch (e) { showToast(e.message); }
      });
      apiReq(`/api/clubs/list?token=${encodeURIComponent(accountClient.token || '')}`).then((d) => {
        const list = body.querySelector('#clubs-list');
        if (!list) return;
        list.innerHTML = '';
        if (!d.clubs?.length) { list.innerHTML = '<p class="tiny-note">No clubs yet—create the first one!</p>'; return; }
        d.clubs.forEach((c) => {
          const rowEl = document.createElement('div');
          rowEl.style.cssText = 'background:#fff;border-radius:12px;padding:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;';
          rowEl.innerHTML = `
            <div><b>${c.emblem} ${c.name}</b> <span class="tiny-note">(${c.memberCount} members • Bank: ⭐ ${c.bankStars})</span><div class="tiny-note">${c.motto || 'Cozy Friends Guild'}</div></div>
            <div class="chip-row">
              <button class="chip-btn ${c.isMember ? 'active' : ''}" data-join="1" type="button">${c.isMember ? '✓ Member' : 'Join'}</button>
              <button class="chip-btn" data-dep="1" type="button">+5 ⭐ Bank</button>
            </div>
          `;
          rowEl.querySelector('[data-join]').addEventListener('click', async () => {
            try { await apiReq('/api/clubs/join', 'POST', { token: accountClient.token, clubId: c.id }); showToast(`Joined ${c.name}!`); render(); } catch (e) { showToast(e.message); }
          });
          rowEl.querySelector('[data-dep]').addEventListener('click', async () => {
            if (minigames.stars < 5) { showToast('Need 5 ⭐!'); return; }
            try {
              await apiReq('/api/clubs/bank', 'POST', { token: accountClient.token, clubId: c.id, delta: 5 });
              minigames.addStars(-5);
              showToast(`Deposited 5 ⭐ into ${c.name} Bank!`);
              render();
            } catch (e) { showToast(e.message); }
          });
          list.appendChild(rowEl);
        });
      }).catch(() => {});
    } else if (activeTab === 'contests') {
      body.innerHTML = `<div id="contest-box"><div class="tiny-note">Loading Weekly Contest...</div></div>`;
      apiReq('/api/contests/current').then((d) => {
        const box = body.querySelector('#contest-box');
        if (!box) return;
        box.innerHTML = `
          <div style="background:linear-gradient(135deg,#fff0f7,#f0e8ff);border-radius:14px;padding:12px;margin-bottom:10px;">
            <h3 style="margin:0;">🏆 Weekly Theme: ${d.theme.title}</h3>
            <p class="tiny-note" style="margin:4px 0 8px 0;">${d.theme.desc}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="con-title" class="name-input" type="text" placeholder="Your Entry Name..." style="flex:1;" />
              <select id="con-kind" class="pastel-select"><option value="avatar">Avatar Look</option><option value="interior">Room Interior</option></select>
              <button id="con-sub-btn" class="pastel-pill-btn" type="button">Submit Entry</button>
            </div>
          </div>
          <div id="con-entries" style="display:grid;gap:8px;"></div>
        `;
        box.querySelector('#con-sub-btn').addEventListener('click', async () => {
          try {
            await apiReq('/api/contests/submit', 'POST', {
              token: accountClient.token,
              displayName: character.displayName,
              themeId: d.theme.id,
              kind: box.querySelector('#con-kind').value,
              title: box.querySelector('#con-title').value.trim() || `${character.displayName}'s Entry`,
            });
            showToast('🏆 Submitted to Weekly Contest!');
            render();
          } catch (e) { showToast(e.message); }
        });
        const list = box.querySelector('#con-entries');
        if (!d.entries?.length) { list.innerHTML = '<p class="tiny-note">No entries yet this week—submit yours!</p>'; return; }
        d.entries.forEach((en, idx) => {
          const r = document.createElement('div');
          r.style.cssText = 'background:#fff;border-radius:12px;padding:10px;display:flex;justify-content:space-between;align-items:center;';
          r.innerHTML = `<div><b>#${idx + 1} ${esc(en.title)}</b> <span class="tiny-note">by ${esc(en.displayName)} (${esc(en.kind)})</span></div><button class="chip-btn active" type="button">❤️ Vote (${Number(en.votes || 0)})</button>`;
          r.querySelector('button').addEventListener('click', async () => {
            try { await apiReq('/api/contests/vote', 'POST', { token: accountClient.token, entryId: en.id }); showToast(`Voted for ${en.title}!`); render(); } catch (e) { showToast(e.message); }
          });
          list.appendChild(r);
        });
      }).catch(() => {});
    } else if (activeTab === 'shops') {
      body.innerHTML = `<div id="shops-box"><div class="tiny-note">Loading Grand Lobby Storefronts...</div></div>`;
      apiReq('/api/shops/list').then((d) => {
        const box = body.querySelector('#shops-box');
        if (!box) return;
        box.innerHTML = '';
        (d.shops || []).forEach((sh) => {
          const card = document.createElement('div');
          card.style.cssText = `background:#fff;border:2px solid ${sh.boothId === activeShopBooth ? '#ff3e96' : 'rgba(200,180,220,0.3)'};border-radius:12px;padding:10px;margin-bottom:8px;`;
          const itemBtns = (sh.items || []).map((it) => `<button class="chip-btn active" data-buy="${it.id}" type="button">Buy ${it.name} (${it.price} ⭐)</button>`).join(' ');
          card.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <div><b>🏪 ${sh.shopName}</b> <span class="tiny-note">${sh.ownerDisplay ? `Owner: ${sh.ownerDisplay}` : '(Available to Claim!)'}</span></div>
              <div class="chip-row">
                <button class="chip-btn" data-claim="1" type="button">Claim Booth</button>
                <button class="chip-btn" data-stock="1" type="button">+ Stock Snack/Fish (3 ⭐)</button>
              </div>
            </div>
            <div class="chip-row" style="margin-top:6px;">${itemBtns || '<span class="tiny-note">No items stocked yet.</span>'}</div>
          `;
          card.querySelector('[data-claim]').addEventListener('click', async () => {
            await apiReq('/api/shops/claim', 'POST', { token: accountClient.token, boothId: sh.boothId, shopName: `${character.displayName}'s Cozy Cafe`, displayName: character.displayName });
            showToast(`🏪 Claimed ${sh.boothId}!`);
            render();
          });
          card.querySelector('[data-stock]').addEventListener('click', async () => {
            const sample = fishBag?.[0]?.name ? `🐟 ${fishBag[0].name}` : (groceryBag?.[0]?.name || '🧋 Fresh Star Boba');
            const newItems = [...(sh.items || []), { id: `si_${Date.now()}`, name: sample, price: 3 }];
            await apiReq('/api/shops/stock', 'POST', { boothId: sh.boothId, items: newItems });
            showToast(`Stocked ${sample} in ${sh.shopName}!`);
            render();
          });
          card.querySelectorAll('[data-buy]').forEach((b) => {
            b.addEventListener('click', async () => {
              if (minigames.stars < 3) { showToast('Need 3 ⭐!'); return; }
              await apiReq('/api/shops/buy', 'POST', { boothId: sh.boothId, itemId: b.dataset.buy });
              minigames.addStars(-3);
              musicPlayer?.playSfx('win');
              showToast('🛍️ Bought item from Player Storefront!');
              render();
            });
          });
          box.appendChild(card);
        });
      }).catch(() => {});
    } else if (activeTab === 'quests') {
      body.innerHTML = '';
      QUESTLINES.forEach((q) => {
        const claimed = state.quests.claimed.includes(q.id);
        let doneCount = 0;
        const stepLines = q.steps.map((st) => {
          const ok = st.world ? state.quests.visitedWorlds.includes(st.world) : st.check({ stars, state });
          if (ok) doneCount++;
          return `<div class="tiny-note">${ok ? '✅' : '⬜'} ${st.label}</div>`;
        }).join('');
        const allDone = doneCount === q.steps.length;
        const card = document.createElement('div');
        card.style.cssText = 'background:#fff;border-radius:14px;padding:12px;margin-bottom:8px;';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${q.title}</strong>
            <span class="tiny-note">Reward: +${q.rewardStars} ⭐ + Title "${q.rewardTitle}"</span>
          </div>
          ${stepLines}
          <button class="pastel-pill-btn" style="margin-top:8px;" type="button" ${claimed || !allDone ? 'disabled style="opacity:0.55;"' : ''}>${claimed ? '✓ Claimed Reward' : allDone ? `🎁 Claim +${q.rewardStars} ⭐ & Title` : `Complete Steps (${doneCount}/${q.steps.length})`}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (claimed || !allDone) return;
          state.quests.claimed.push(q.id);
          minigames.addStars(q.rewardStars);
          character.setTitleBadge(q.rewardTitle);
          if (q.unlockWings) character.applyCustomization({ toggleAccessory: 'wings' });
          musicPlayer?.playSfx('win');
          showToast(`🗺️ Quest Complete! Unlocked "${q.rewardTitle}" (+${q.rewardStars} ★)!`, 3600);
          render();
        });
        body.appendChild(card);
      });
    } else if (activeTab === 'party') {
      const curId = state.party.queue[state.party.activeIndex % state.party.queue.length];
      const peers = multiplayer ? multiplayer.getOnlineTradePeers() : [];
      const peerRows = peers.length
        ? peers.map((p) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;"><span>👤 ${p.name}</span><button class="chip-btn danger" data-kick="${p.id}" type="button">🚫 Kick to Lobby</button></div>`).join('')
        : '<div class="tiny-note">No other players currently in room.</div>';
      body.innerHTML = `
        <div style="display:grid;gap:10px;">
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 6px 0;">🚩 Cross-Server Party Squad & Queue (Wins: ${state.party.wins})</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <input id="party-code-in" class="name-input" type="text" maxlength="14" placeholder="Party code..." value="${state.party.code || 'COZYSQUAD'}" style="max-width:160px;" />
              <button id="party-warp-all-btn" class="pastel-pill-btn" type="button">🚀 Warp Whole Party to Next Map (${curId})</button>
              <button id="pq-skip-btn" class="chip-btn" type="button">⏭️ Skip Queue</button>
            </div>
            <div class="tiny-note">Queue: ${state.party.queue.join(' -> ')}</div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 6px 0;">🛡️ Room Moderation & Kick Safety Tools</h3>
            ${peerRows}
          </div>
        </div>
      `;
      body.querySelector('#party-warp-all-btn')?.addEventListener('click', () => {
        state.party.code = body.querySelector('#party-code-in').value.trim() || 'COZYSQUAD';
        const nextId = state.party.queue[state.party.activeIndex % state.party.queue.length];
        state.party.activeIndex = (state.party.activeIndex + 1) % state.party.queue.length;
        state.party.wins++;
        multiplayer?.sendPartyWarp(state.party.code, nextId);
        close();
        switchWorld(nextId);
      });
      body.querySelector('#pq-skip-btn')?.addEventListener('click', () => {
        state.party.activeIndex = (state.party.activeIndex + 1) % state.party.queue.length;
        render();
      });
      body.querySelectorAll('[data-kick]').forEach((b) => {
        b.addEventListener('click', () => {
          multiplayer?.sendHostKickPlayer(b.dataset.kick);
          showToast('🚫 Sent moderation kick to Lobby.');
        });
      });
    } else if (activeTab === 'auctions') {
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:12px;margin-bottom:10px;">
          <h3 style="margin:0 0 8px 0;">🔨 List Item at Live Auction House</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="auc-title" class="name-input" type="text" placeholder="Rare item / shiny fish / .obj accessory..." style="flex:1;" />
            <input id="auc-bid" class="name-input" type="number" min="1" max="500" value="5" style="width:82px;" />
            <button id="auc-create-btn" class="pastel-pill-btn" type="button">Start Auction</button>
          </div>
        </div>
        <div id="auc-list" style="display:grid;gap:8px;"><div class="tiny-note">Loading live auctions...</div></div>
      `;
      body.querySelector('#auc-create-btn')?.addEventListener('click', async () => {
        if (!accountClient.isSignedIn()) { showToast('Sign in to host an auction!'); return; }
        try {
          await apiReq('/api/auctions/create', 'POST', {
            token: accountClient.token,
            title: body.querySelector('#auc-title').value.trim(),
            startBid: parseInt(body.querySelector('#auc-bid').value, 10) || 5,
            kind: 'collectible',
          });
          showToast('🔨 Auction listed!');
          render();
        } catch (e) { showToast(e.message); }
      });
      apiReq('/api/auctions/list').then((d) => {
        const list = body.querySelector('#auc-list');
        if (!list) return;
        list.innerHTML = '';
        if (!d.auctions?.length) { list.innerHTML = '<p class="tiny-note">No active auctions yet—start the first bidding war!</p>'; return; }
        d.auctions.forEach((a) => {
          const r = document.createElement('div');
          r.style.cssText = 'background:#fff;border-radius:12px;padding:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;';
          r.innerHTML = `<div><b>${esc(a.title)}</b> <span class="tiny-note">by ${esc(a.sellerDisplay)} • Top Bidder: ${esc(a.highestBidderDisplay)}</span></div><button class="pastel-pill-btn" type="button">Bid ${Number(a.currentBid || 0) + 2} ⭐</button>`;
          r.querySelector('button').addEventListener('click', async () => {
            const nextBid = a.currentBid + 2;
            if (minigames.stars < nextBid) { showToast(`Need ${nextBid} ⭐ to bid!`); return; }
            try {
              await apiReq('/api/auctions/bid', 'POST', { token: accountClient.token, id: a.id, bid: nextBid, displayName: character.displayName });
              showToast(`🔨 Placed ${nextBid} ⭐ bid on ${a.title}!`);
              render();
            } catch (e) { showToast(e.message); }
          });
          list.appendChild(r);
        });
      }).catch(() => {});
    } else if (activeTab === 'boss') {
      const bossNames = ['Giant Pastel Pinata Boss', 'Storm Cloud Spirit', 'Cyber Mecha-Boss'];
      body.innerHTML = `
        <div style="background:linear-gradient(135deg,#fff0f6,#efe8ff);border-radius:16px;padding:14px;display:grid;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3 style="margin:0;">🦕 ${state.boss.name}</h3>
            <span class="chip-btn active">Defeats: ${state.boss.defeats}</span>
          </div>
          <div style="height:18px;border-radius:999px;background:#e6dce8;overflow:hidden;">
            <div style="height:100%;width:${Math.max(0, Math.round((state.boss.hp / state.boss.maxHp) * 100))}%;background:linear-gradient(90deg,#ff427b,#ffb347);"></div>
          </div>
          <div class="tiny-note">HP: <b>${state.boss.hp} / ${state.boss.maxHp}</b> • Team up with everyone in your server to defeat the boss for +15 ⭐ Raid Loot!</div>
          <div class="chip-row">
            <button id="boss-attack-btn" class="pastel-pill-btn" type="button">⚔️ Attack Boss! (-15 HP)</button>
            <button id="boss-cycle-btn" class="chip-btn" type="button">🔄 Switch Boss Type</button>
          </div>
        </div>
      `;
      body.querySelector('#boss-attack-btn')?.addEventListener('click', () => {
        character.triggerEmote('karate');
        multiplayer?.sendWorldBossHit(15);
        state.boss.hp -= 15;
        if (state.boss.hp <= 0) {
          state.boss.defeats++;
          state.boss.hp = state.boss.maxHp;
          minigames.addStars(15);
          musicPlayer?.playSfx('win');
          showToast(`💥 Boss Defeated! Shared Raid Loot: +15 ⭐!`, 3600);
        } else {
          musicPlayer?.playSfx('pop');
        }
        render();
      });
      body.querySelector('#boss-cycle-btn')?.addEventListener('click', () => {
        const idx = (bossNames.indexOf(state.boss.name) + 1) % bossNames.length;
        state.boss.name = bossNames[idx];
        state.boss.hp = state.boss.maxHp;
        render();
      });
    } else if (activeTab === 'radio') {
      body.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;"><h3 style="margin:0 0 8px 0;">📻 Server Radio Station & DJ Broadcast (25 Songs)</h3><div id="radio-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;"></div></div>`;
      const rl = body.querySelector('#radio-list');
      MUSIC_TRACKS.forEach((tr, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn';
        b.style.textAlign = 'left';
        b.textContent = `🎵 #${idx + 1} ${tr.name}`;
        b.addEventListener('click', () => {
          musicPlayer?.setTrack?.(idx);
          multiplayer?.sendRadioBroadcast(idx, tr.name);
          showToast(`📻 Broadcasting "${tr.name}" to server!`, 2400);
        });
        rl.appendChild(b);
      });
    } else if (activeTab === 'battlepass') {
      const currentTier = Math.min(50, 1 + Math.floor((stars + (state.career.shiftCount * 3)) / 4));
      let tiersHtml = '';
      for (let t = 1; t <= 50; t++) {
        const unlocked = t <= currentTier;
        const claimed = state.battlePass.claimedTiers.includes(t);
        const reward = t % 5 === 0 ? '🪽 Wings & +5 ⭐' : t % 2 === 0 ? '🎨 Exclusive Title' : '⭐ +2 Bonus Stars';
        tiersHtml += `<button class="chip-btn ${claimed ? 'active' : ''}" data-bp="${t}" type="button" ${!unlocked ? 'disabled style="opacity:0.45;"' : ''}>T${t}: ${reward} ${claimed ? '✓' : unlocked ? '🎁' : '🔒'}</button>`;
      }
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:12px;">
          <h3 style="margin:0 0 6px 0;">🎖️ 50-Tier Seasonal Battle Pass (Tier ${currentTier} / 50 Unlocked!)</h3>
          <p class="tiny-note" style="margin-bottom:8px;">Progress automatically by earning Stars & completing shifts. Also unlock 🏆 Apartment Trophy Shelves!</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;">${tiersHtml}</div>
        </div>
      `;
      body.querySelectorAll('[data-bp]').forEach((b) => {
        b.addEventListener('click', () => {
          const tier = parseInt(b.dataset.bp, 10);
          if (tier > currentTier || state.battlePass.claimedTiers.includes(tier)) return;
          state.battlePass.claimedTiers.push(tier);
          minigames.addStars(tier % 5 === 0 ? 5 : 2);
          if (tier % 5 === 0) character.applyCustomization({ toggleAccessory: 'wings' });
          else character.setTitleBadge(`Season Tier ${tier}`);
          musicPlayer?.playSfx('win');
          showToast(`🎖️ Claimed Battle Pass Tier ${tier} Reward!`);
          render();
        });
      });
    } else if (activeTab === 'family') {
      const roles = ['Parent', 'Guardian', 'Sibling', 'Child', 'Baby'];
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:14px;display:grid;gap:10px;">
          <h3 style="margin:0;">👨‍👩‍👧 Adoption & Family Tree Roleplay (${state.family.role})</h3>
          <div class="chip-row">${roles.map((r) => `<button class="chip-btn ${state.family.role === r ? 'active' : ''}" data-frole="${r}" type="button">${r}</button>`).join('')}</div>
          <div class="chip-row">
            <button id="fam-stroller-btn" class="pastel-pill-btn" type="button">🍼 Equip Stroller / Plush Carrier</button>
            <button id="fam-adopt-btn" class="chip-btn active" type="button">🤝 Adopt Nearby / Invite Family</button>
          </div>
          <div class="tiny-note">Family Members (${state.family.members.length}): ${state.family.members.join(', ') || 'None yet — invite friends!'}</div>
        </div>
      `;
      body.querySelectorAll('[data-frole]').forEach((b) => {
        b.addEventListener('click', () => {
          state.family.role = b.dataset.frole;
          character.setTitleBadge(state.family.role);
          showToast(`👨‍👩‍👧 Family Role set to ${state.family.role}!`);
          render();
        });
      });
      body.querySelector('#fam-stroller-btn')?.addEventListener('click', () => {
        character.setHeldItem('plushie');
        showToast('🍼 Equipped Cozy Carrier Plush!');
      });
      body.querySelector('#fam-adopt-btn')?.addEventListener('click', () => {
        const peers = multiplayer ? multiplayer.getOnlineTradePeers() : [];
        const addName = peers[0]?.name || `CozyKid_${state.family.members.length + 1}`;
        if (!state.family.members.includes(addName)) state.family.members.push(addName);
        showToast(`👨‍👩‍👧 Added ${addName} to your Family Tree & Apartment Access!`);
        render();
      });
    } else if (activeTab === 'pose') {
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:14px;display:grid;gap:10px;">
          <h3 style="margin:0;">🕺 Custom Emote & Keyframe Limb Pose Editor</h3>
          <label class="slider-row"><span>Head Tilt</span><input id="pose-head" type="range" min="-0.8" max="0.8" step="0.05" value="${state.customPose.headX}" /></label>
          <label class="slider-row"><span>Left Arm Lift</span><input id="pose-larm" type="range" min="-2.6" max="2.6" step="0.1" value="${state.customPose.lArmZ}" /></label>
          <label class="slider-row"><span>Right Arm Lift</span><input id="pose-rarm" type="range" min="-2.6" max="2.6" step="0.1" value="${state.customPose.rArmZ}" /></label>
          <label class="slider-row"><span>Torso Lean</span><input id="pose-torso" type="range" min="-0.6" max="0.6" step="0.05" value="${state.customPose.torsoX}" /></label>
          <div class="chip-row">
            <button id="pose-apply-btn" class="pastel-pill-btn" type="button">▶️ Preview Custom Pose</button>
            <button id="pose-dance-btn" class="chip-btn active" type="button">💃 Trigger Pop Dance</button>
          </div>
        </div>
      `;
      const applyLimbs = () => {
        const rig = character.rig;
        if (!rig) return;
        if (rig.head) rig.head.rotation.x = state.customPose.headX;
        if (rig.leftArm) rig.leftArm.rotation.z = state.customPose.lArmZ;
        if (rig.rightArm) rig.rightArm.rotation.z = state.customPose.rArmZ;
        if (rig.torsoGroup) rig.torsoGroup.rotation.x = state.customPose.torsoX;
      };
      body.querySelector('#pose-head').addEventListener('input', (e) => { state.customPose.headX = parseFloat(e.target.value); applyLimbs(); });
      body.querySelector('#pose-larm').addEventListener('input', (e) => { state.customPose.lArmZ = parseFloat(e.target.value); applyLimbs(); });
      body.querySelector('#pose-rarm').addEventListener('input', (e) => { state.customPose.rArmZ = parseFloat(e.target.value); applyLimbs(); });
      body.querySelector('#pose-torso').addEventListener('input', (e) => { state.customPose.torsoX = parseFloat(e.target.value); applyLimbs(); });
      body.querySelector('#pose-apply-btn').addEventListener('click', () => { applyLimbs(); showToast('🕺 Applied Custom Keyframe Limb Pose!'); });
      body.querySelector('#pose-dance-btn').addEventListener('click', () => character.triggerEmote('dance'));
    } else if (activeTab === 'hud_season') {
      const seasons = [
        ['spring', '🌸 Spring Bloom', '#87baff', '#ffc4e1', '#ffe8d8', '#ffb8db'],
        ['summer', '☀️ Summer Bright', '#4ea3f0', '#9be0ff', '#fff5cc', null],
        ['autumn', '🍂 Autumn Leaves', '#6e96cf', '#e8a27a', '#ffe0b2', '#e88b3d'],
        ['winter', '❄️ Winter Snowfall', '#4a75b5', '#b8d2ed', '#eef4fa', '#ffffff'],
      ];
      body.innerHTML = `
        <div style="display:grid;gap:12px;">
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">🌤️ World Seasonal Overhaul (Active: ${state.season})</h3>
            <div class="chip-row" id="season-row"></div>
          </div>
          <div style="background:#fff;border-radius:14px;padding:12px;">
            <h3 style="margin:0 0 8px 0;">📱 Mobile Touch HUD Size (${Math.round(state.hudScale * 100)}%)</h3>
            <input id="hud-scale-slider" type="range" min="0.7" max="1.35" step="0.05" value="${state.hudScale}" style="width:100%;" />
          </div>
        </div>
      `;
      const srow = body.querySelector('#season-row');
      seasons.forEach(([id, lbl, s0, s1, s2, pCol]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (state.season === id ? ' active' : '');
        b.textContent = lbl;
        b.addEventListener('click', () => {
          state.season = id;
          extraFeatures?._setWeather(id === 'winter' ? 'snow' : id === 'autumn' ? 'leaves' : id === 'spring' ? 'petals' : 'clear', pCol, [s0, s1, s2], 1.1);
          showToast(`🌍 World Season Overhaul: ${lbl}!`);
          render();
        });
        srow.appendChild(b);
      });
      body.querySelector('#hud-scale-slider')?.addEventListener('input', (e) => {
        state.hudScale = parseFloat(e.target.value);
        const mc = document.getElementById('mobile-controls');
        if (mc) mc.style.transform = `scale(${state.hudScale})`;
      });
    } else if (activeTab === 'cozygram') {
      body.innerHTML = `
        <div style="background:#fff;border-radius:14px;padding:12px;margin-bottom:10px;">
          <h3 style="margin:0 0 6px 0;">📸 Post Snapshot to CozyGram</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input id="cg-cap" class="name-input" type="text" placeholder="Write caption..." style="flex:1;" />
            <input id="cg-tag" class="name-input" type="text" placeholder="#friends @tag" style="width:140px;" />
            <button id="cg-post-btn" class="pastel-pill-btn" type="button">${activeSnapshotDataUrl ? 'Post Snapshot!' : 'Snap & Post Now'}</button>
          </div>
        </div>
        <div id="cg-feed" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;"><div class="tiny-note">Loading CozyGram...</div></div>
      `;
      body.querySelector('#cg-post-btn').addEventListener('click', async () => {
        const imgData = activeSnapshotDataUrl || document.getElementById('scene-canvas')?.toDataURL('image/jpeg', 0.65);
        const cap = body.querySelector('#cg-cap').value.trim() || `Hanging out in ${getRoomData()?.place?.name || 'CozyVerse'}!`;
        const tags = body.querySelector('#cg-tag').value.trim();
        if (!imgData) return;
        try {
          await apiReq('/api/cozygram/post', 'POST', {
            token: accountClient.token,
            displayName: character.displayName,
            worldName: getRoomData()?.place?.name || 'CozyVerse',
            caption: cap,
            tags,
            imageData: imgData,
          });
          activeSnapshotDataUrl = '';
          state.quests.postedCozygram = true;
          minigames.addStars(2);
          showToast('📸 Posted to CozyGram! (+2 ★)');
          render();
        } catch (e) { showToast(e.message); }
      });
      apiReq('/api/cozygram/feed').then((d) => {
        const feed = body.querySelector('#cg-feed');
        if (!feed) return;
        feed.innerHTML = '';
        if (!d.posts?.length) { feed.innerHTML = '<p class="tiny-note">No CozyGram posts yet—snap the first one!</p>'; return; }
        d.posts.forEach((p) => {
          const totalHearts = d.creatorHearts?.[p.authorUsername] || p.hearts;
          const rank = totalHearts >= 20 ? '🌟 Cozy Legend' : totalHearts >= 5 ? '🥈 Silver Stylist' : '🥉 Rising Snapper';
          const card = document.createElement('div');
          card.style.cssText = 'background:#fff;border-radius:12px;overflow:hidden;border:1.5px solid rgba(255,142,199,0.3);';
          card.innerHTML = `
            <img src="${p.imageData}" alt="CozyGram" style="width:100%;height:130px;object-fit:cover;display:block;" />
            <div style="padding:8px;">
              <div style="font-weight:800;font-size:12px;">${p.authorDisplay} <span class="tiny-note">(${rank})</span></div>
              <div class="tiny-note">📍 ${p.worldName}</div>
              <div style="font-size:12px;margin:4px 0;">${p.caption} ${p.tags ? `<span style="color:#ff3e96;">${p.tags}</span>` : ''}</div>
              <button class="chip-btn active" type="button">❤️ ${p.hearts}</button>
            </div>
          `;
          card.querySelector('button').addEventListener('click', async () => {
            try { await apiReq('/api/cozygram/heart', 'POST', { token: accountClient.token, postId: p.id }); render(); } catch (e) { showToast(e.message); }
          });
          feed.appendChild(card);
        });
      }).catch(() => {});
    }
  }

  function handleWorldBossUpdate(msg) {
    state.boss.hp = Math.max(0, state.boss.hp - (msg.damage || 10));
    if (state.boss.hp <= 0) {
      state.boss.defeats++;
      state.boss.hp = state.boss.maxHp;
      minigames.addStars(15);
      showToast(`💥 ${msg.attackerName || 'Team'} landed finishing blow on ${state.boss.name}! (+15 ★)`, 3600);
    } else {
      showToast(`⚔️ ${msg.attackerName || 'Player'} hit ${state.boss.name} (${state.boss.hp} HP left)!`, 1500);
    }
    if (activeTab === 'boss') render();
  }

  // === INTERACTIVE WORLD MAP & ATLAS VIEWER (M) ===
  const mapModal = document.getElementById('world-map-modal');
  const mapBody = document.getElementById('world-map-body');
  const openMapBtn = document.getElementById('open-map-btn');
  const closeMapBtn = document.getElementById('close-world-map-btn');
  let activeMapTab = 'radar';

  function renderWorldMapModal() {
    if (!mapBody || !mapModal) return;
    mapModal.querySelectorAll('[data-mtab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mtab === activeMapTab);
    });
    const rd = getRoomData?.();
    if (activeMapTab === 'radar') {
      const worldName = rd?.isHouse
        ? `My Apartment (${rd.layout === 'two_story' ? '2-Story Multi-Room' : rd.layout === 'multiroom' ? 'Multi-Room' : 'Studio'})`
        : (rd?.place?.name || 'CozyVerse World');
      const bounds = rd?.bounds || { minX: -48, maxX: 48, minZ: -48, maxZ: 48 };
      mapBody.innerHTML = `
        <div style="display:grid;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <span style="font-weight:800;">📍 ${worldName}</span>
            <span class="tiny-note">Click anywhere on the map to Fast-Travel there!</span>
          </div>
          <canvas id="world-map-canvas" width="680" height="420" style="width:100%;height:auto;border-radius:14px;border:2px solid rgba(255,142,199,0.45);background:#eef7ef;cursor:crosshair;"></canvas>
          <div class="tiny-note" style="display:flex;gap:12px;flex-wrap:wrap;">
            <span>▲ You</span>
            <span>🟣 Buildings / Walls</span>
            <span>🛒 Shops</span>
            <span>🎣 Fishing</span>
            <span>🏡 Apartment Portals</span>
            <span>💼 Active Job Beacon</span>
            <span>🚗 Vehicles</span>
            <span>👥 Friends</span>
          </div>
        </div>
      `;
      const cvs = mapBody.querySelector('#world-map-canvas');
      const ctx = cvs?.getContext('2d');
      if (cvs && ctx) {
        const W = cvs.width;
        const H = cvs.height;
        const pad = 22;
        const spanX = Math.max(10, bounds.maxX - bounds.minX);
        const spanZ = Math.max(10, bounds.maxZ - bounds.minZ);
        const toPx = (wx, wz) => [
          pad + ((wx - bounds.minX) / spanX) * (W - pad * 2),
          pad + ((wz - bounds.minZ) / spanZ) * (H - pad * 2),
        ];
        const toWorld = (px, py) => [
          bounds.minX + ((px - pad) / (W - pad * 2)) * spanX,
          bounds.minZ + ((py - pad) / (H - pad * 2)) * spanZ,
        ];

        ctx.fillStyle = rd?.place?.groundColor || (rd?.isHouse ? '#ffeef6' : '#cbe8cc');
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        for (let gx = Math.ceil(bounds.minX / 10) * 10; gx <= bounds.maxX; gx += 10) {
          const [x0] = toPx(gx, 0);
          ctx.beginPath(); ctx.moveTo(x0, pad); ctx.lineTo(x0, H - pad); ctx.stroke();
        }
        for (let gz = Math.ceil(bounds.minZ / 10) * 10; gz <= bounds.maxZ; gz += 10) {
          const [, y0] = toPx(0, gz);
          ctx.beginPath(); ctx.moveTo(pad, y0); ctx.lineTo(W - pad, y0); ctx.stroke();
        }
        // Box colliders (buildings / walls)
        ctx.fillStyle = 'rgba(130, 110, 155, 0.52)';
        (rd?.boxColliders || []).forEach((bc) => {
          const [cx, cy] = toPx(bc.x, bc.z);
          const rw = Math.max(4, ((bc.hw * 2) / spanX) * (W - pad * 2));
          const rh = Math.max(4, ((bc.hd * 2) / spanZ) * (H - pad * 2));
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-(bc.rotY || 0));
          ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
          ctx.restore();
        });
        // Circle colliders (trees, booths, kiosks)
        ctx.fillStyle = 'rgba(90, 145, 110, 0.42)';
        (rd?.colliders || []).slice(0, 140).forEach((c) => {
          const [cx, cy] = toPx(c.x, c.z);
          const r = Math.max(2.5, ((c.radius || 0.8) / spanX) * (W - pad * 2));
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        });
        const drawPin = (wx, wz, col, emoji) => {
          const [px, py] = toPx(wx, wz);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
          ctx.font = '11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(emoji, px, py);
        };
        (rd?.fishingSpots || []).forEach((z) => drawPin(z.x, z.z, '#52c8ff', '🎣'));
        (rd?.groceryZones || []).forEach((z) => drawPin(z.x, z.z, '#ff8ec7', '🛒'));
        (rd?.apartmentZones || []).forEach((z) => drawPin(z.x, z.z, '#b882ff', '🏢'));
        (rd?.vehicles || []).forEach((v) => drawPin(v.x || 0, v.z || 0, '#ffd447', '🚗'));
        (rd?.actionZones || []).slice(0, 80).forEach((z) => {
          if (z.kind === 'tp_my_apartment') drawPin(z.x, z.z, '#ff9ecb', '🏡');
          else if (z.kind === 'start_job_shift' || z.kind === 'open_career_sim') drawPin(z.x, z.z, '#ffae42', '💼');
          else drawPin(z.x, z.z, 'rgba(255,255,255,0.85)', '✨');
        });
        if (activeJob && rd?.place?.id === activeJob.worldId) {
          const st = activeJob.steps[activeJob.stepIdx];
          if (st) drawPin(st.x, st.z, '#00e5ff', '💼');
        }
        multiplayer?.remotePlayers?.forEach((entry) => {
          const p = entry.avatar?.root?.position;
          if (p) drawPin(p.x, p.z, '#72e6b0', '👤');
        });
        // Local player marker
        const me = character.root.position;
        const [mx, my] = toPx(me.x, me.z);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(-(character.facingAngle || 0));
        ctx.fillStyle = '#ff2e93';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(7, 8);
        ctx.lineTo(-7, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        cvs.addEventListener('click', (ev) => {
          const rect = cvs.getBoundingClientRect();
          const cx = ((ev.clientX - rect.left) / rect.width) * W;
          const cy = ((ev.clientY - rect.top) / rect.height) * H;
          const [wx, wz] = toWorld(cx, cy);
          const gy = rd?.groundHeightAt ? rd.groundHeightAt(wx, wz) : 0;
          character.velocityY = 0;
          character.isGrounded = true;
          character.root.position.set(
            THREE.MathUtils.clamp(wx, bounds.minX + 1, bounds.maxX - 1),
            gy + 0.1,
            THREE.MathUtils.clamp(wz, bounds.minZ + 1, bounds.maxZ - 1)
          );
          mapModal.classList.add('hidden');
          showToast(`🗺️ Fast-traveled to (${Math.round(wx)}, ${Math.round(wz)})!`);
        });
      }
    } else {
      bodyAtlasRender();
    }
  }

  function bodyAtlasRender() {
    if (!mapBody) return;
    mapBody.innerHTML = `
      <input id="atlas-search" class="name-input" type="text" placeholder="Search all 44+ maps (obby, island, neighborhood, racing, mall)..." style="width:100%;margin-bottom:10px;" />
      <div id="atlas-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:10px;"></div>
    `;
    const grid = mapBody.querySelector('#atlas-grid');
    const search = mapBody.querySelector('#atlas-search');
    const drawCards = () => {
      const q = (search?.value || '').trim().toLowerCase();
      grid.innerHTML = '';
      PLACES.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q))
        .forEach((p) => {
          const card = document.createElement('div');
          card.style.cssText = 'border-radius:12px;overflow:hidden;background:#fff;border:1.5px solid rgba(255,142,199,0.35);display:flex;flex-direction:column;';
          const acts = [p.hasFishing ? '🎣' : '', p.hasGrocery ? '🛒' : '', p.isApartmentHub ? '🏡' : '', p.isObby ? '🏁 Obby' : ''].filter(Boolean).join(' ');
          card.innerHTML = `
            <div style="height:44px;background:linear-gradient(135deg, ${p.skyTop || '#8ec5ff'}, ${p.skyMid || '#ffb8db'}, ${p.groundColor || '#8cd98e'});display:flex;align-items:center;justify-content:space-between;padding:0 10px;color:#fff;font-weight:800;text-shadow:0 1px 3px rgba(0,0,0,0.45);font-size:12px;">
              <span>${p.category || 'World'}</span>
              <span>${acts}</span>
            </div>
            <div style="padding:8px 10px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:6px;">
              <div>
                <div style="font-weight:800;font-size:13px;">${p.name}</div>
                <div class="tiny-note">${p.desc || ''}</div>
              </div>
              <button class="chip-btn active" type="button">Teleport Here</button>
            </div>
          `;
          card.querySelector('button').addEventListener('click', () => {
            mapModal.classList.add('hidden');
            switchWorld?.(p.id);
          });
          grid.appendChild(card);
        });
    };
    search?.addEventListener('input', drawCards);
    drawCards();
  }

  function openMap(tab = 'radar') {
    activeMapTab = tab;
    mapModal?.classList.remove('hidden');
    renderWorldMapModal();
  }

  function toggleMap() {
    if (!mapModal) return;
    if (mapModal.classList.contains('hidden')) openMap('radar');
    else mapModal.classList.add('hidden');
  }

  openMapBtn?.addEventListener('click', () => openMap('radar'));
  closeMapBtn?.addEventListener('click', () => mapModal?.classList.add('hidden'));
  mapModal?.addEventListener('click', (e) => { if (e.target === mapModal) mapModal.classList.add('hidden'); });
  mapModal?.querySelectorAll('[data-mtab]').forEach((b) => {
    b.addEventListener('click', () => {
      activeMapTab = b.dataset.mtab;
      renderWorldMapModal();
    });
  });

  return {
    open,
    close,
    render,
    openMap,
    toggleMap,
    handleWorldZone,
    handleWorldBossUpdate,
    updateIslandCropsInWorld,
    updateFarming,
    noteWorldVisit,
    startJobShift,
    completeCurrentJobStep,
    getActiveJobPrompt,
    updateJob,
    getSerializableState,
    applySerializableState,
  };
}
