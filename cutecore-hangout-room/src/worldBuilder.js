import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getPlace } from './places.js';

function mat(color, roughness = 0.55, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.04,
    ...extra,
  });
}

function addBench(parent, x, z, rotY, color, trimColor, seats, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.14, 0.72, 3, 0.04), mat(color, 0.45));
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 0.12, 3, 0.04), mat(color, 0.45));
  back.position.set(0, 0.82, -0.3);
  [-0.85, 0.85].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.62), mat(trimColor, 0.35));
    leg.position.set(lx, 0.23, 0);
    g.add(leg);
  });
  g.add(seat, back);
  parent.add(g);

  seats.push({
    id: `bench-${x.toFixed(1)}-${z.toFixed(1)}`,
    label: 'Outdoor Bench',
    seatPos: new THREE.Vector3(x, 0.54, z),
    facingAngle: rotY,
    mesh: g,
    baseScale: new THREE.Vector3(1, 1, 1),
  });
  colliders.push({ x, z, radius: 0.9 });
}

function addTree(parent, x, z, style = 'sakura', colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (style === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 4.6, 8), mat('#9c6b43', 0.8));
    trunk.position.y = 2.3;
    trunk.rotation.z = 0.08;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.12, 0.55, 2, 0.04), mat('#4cb866', 0.65));
      leaf.position.set(Math.cos(a) * 0.95 - 0.15, 4.55, Math.sin(a) * 0.95);
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.25;
      g.add(leaf);
    }
  } else if (style === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8), mat('#69452c', 0.85));
    trunk.position.y = 0.9;
    g.add(trunk);
    [2.3, 3.5, 4.5].forEach((cy, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.8 - idx * 0.38, 2.0, 9),
        mat(idx === 2 ? '#e8f2fa' : '#356947', 0.75)
      );
      cone.position.y = cy;
      cone.castShadow = true;
      g.add(cone);
    });
  } else if (style === 'bamboo') {
    for (let i = 0; i < 3; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 8), mat('#78bf6b', 0.55));
      stalk.position.set((i - 1) * 0.35, 2.6, (i % 2) * 0.25);
      stalk.castShadow = true;
      g.add(stalk);
    }
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), mat('#62ab58', 0.7));
    crown.scale.set(1.3, 0.65, 1.3);
    crown.position.y = 5.1;
    g.add(crown);
  } else {
    const leafCol =
      style === 'sakura'
        ? '#ffb3d8'
        : style === 'autumn'
        ? '#d9763d'
        : '#5cb868';
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.6, 8), mat('#785243', 0.8));
    trunk.position.y = 1.3;
    trunk.castShadow = true;
    const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), mat(leafCol, 0.72));
    crown1.position.y = 3.4;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), mat(leafCol, 0.72));
    crown2.position.set(0.8, 3.0, 0.4);
    g.add(trunk, crown1, crown2);
  }

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: 0.55 });
}

function addLampPost(parent, x, z, glowColor = '#ffe4a8') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.0, 8), mat('#363842', 0.4));
  pole.position.y = 2.0;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 1.8 })
  );
  bulb.position.y = 4.15;
  g.add(pole, bulb);
  parent.add(g);
}

function addFishingDock(parent, x, z, rotY, woodColor, fishingSpots) {
  const dock = new THREE.Group();
  dock.position.set(x, 0, z);
  dock.rotation.y = rotY;
  const deck = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.25, 4.6, 2, 0.04), mat(woodColor, 0.65));
  deck.position.y = 0.28;
  deck.receiveShadow = true;
  dock.add(deck);
  [[-1.4, -1.8], [1.4, -1.8], [-1.4, 1.8], [1.4, 1.8]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), mat('#7a5338', 0.7));
    post.position.set(px, 0.45, pz);
    dock.add(post);
  });
  // Fishing sign pole
  const sign = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.65, 0.12, 2, 0.03), mat('#fff5fa', 0.3));
  sign.position.set(0, 1.3, -1.7);
  dock.add(sign);
  parent.add(dock);

  fishingSpots.push({ x, z, radius: 4.0, label: 'Fishing Dock' });
}

function addGroceryStoreBuilding(parent, x, z, accentColor, groceryZones, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Open-front Grocery Market building
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 0.5), mat('#fff8f2', 0.4));
  backWall.position.set(0, 2.6, -4.5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 9), mat('#fff8f2', 0.4));
  leftWall.position.set(-4.75, 2.6, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 9), mat('#fff8f2', 0.4));
  rightWall.position.set(4.75, 2.6, 0);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.5, 9.8, 2, 0.08), mat(accentColor, 0.35));
  roof.position.set(0, 5.35, 0);
  const sign = new THREE.Mesh(
    new RoundedBoxGeometry(5.6, 1.1, 0.3, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: accentColor, emissiveIntensity: 1.2 })
  );
  sign.position.set(0, 5.1, 4.75);
  g.add(backWall, leftWall, rightWall, roof, sign);

  // Colorful Grocery Shelves inside
  [-2.8, 0, 2.8].forEach((sx, idx) => {
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.4, 0.8, 2, 0.04), mat('#f2ece6', 0.3));
    shelf.position.set(sx, 1.2, -3.2);
    g.add(shelf);
    for (let row = 0; row < 3; row++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.38, 0.45),
        mat(['#ff7eb6', '#ffd166', '#72e6b0', '#70c1ff'][(idx + row) % 4], 0.4)
      );
      box.position.set(sx, 0.65 + row * 0.65, -2.9);
      g.add(box);
    }
  });

  // Checkout Counter
  const counter = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.05, 1.0, 2, 0.05), mat(accentColor, 0.35));
  counter.position.set(2.4, 0.525, 1.6);
  g.add(counter);

  parent.add(g);
  colliders.push({ x: x - 4.75, z, radius: 1.2 }, { x: x + 4.75, z, radius: 1.2 }, { x: x + 2.4, z: z + 1.6, radius: 1.3 });
  groceryZones.push({ x, z: z + 2.0, radius: 5.5, label: 'Fresh Grocery Market' });
}

function addApartmentTower(parent, x, z, accentColor, apartmentZones, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Towering 5-story apartment building
  const tower = new THREE.Mesh(new RoundedBoxGeometry(14, 18, 10, 3, 0.15), mat('#f7f2f5', 0.4));
  tower.position.set(0, 9, 0);
  tower.castShadow = true;
  g.add(tower);

  const roofTrim = new THREE.Mesh(new RoundedBoxGeometry(14.8, 0.6, 10.8, 2, 0.08), mat(accentColor, 0.35));
  roofTrim.position.set(0, 18.2, 0);
  g.add(roofTrim);

  // Glowing lobby entrance & windows
  const door = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 3.6, 0.4, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: '#fff0f8', emissive: accentColor, emissiveIntensity: 0.95 })
  );
  door.position.set(0, 1.8, 5.05);
  g.add(door);

  for (let floor = 1; floor <= 4; floor++) {
    for (let col = -2; col <= 2; col++) {
      if (col === 0) continue;
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.8, 0.15),
        new THREE.MeshStandardMaterial({ color: '#e6f4ff', emissive: '#ffd9ec', emissiveIntensity: 0.65 })
      );
      win.position.set(col * 2.5, floor * 3.4 + 1.4, 5.02);
      g.add(win);
    }
  }

  parent.add(g);
  colliders.push({ x, z, radius: 6.8 });
  apartmentZones.push({ x, z: z + 6.8, radius: 4.5, label: 'Apartment Lobby & Visit Friends' });
}

/**
 * Builds any of the 21 Giant Outdoor Open-World Places (84 x 84).
 */
export function buildOutdoorPlace(scene, placeId) {
  const place = getPlace(placeId);
  const group = new THREE.Group();
  group.name = `Place_${place.id}`;
  scene.add(group);

  const seats = [];
  const colliders = [];
  const fishingSpots = [];
  const groceryZones = [];
  const apartmentZones = [];
  const animatedObjects = [];

  const SIZE = 84;
  const HALF = SIZE / 2;

  // Vast Outdoor Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE * 2, SIZE * 2),
    mat(place.groundColor, 0.85)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Main Cross Pathways
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.05, SIZE - 6), mat(place.pathColor, 0.7));
  pathNS.position.y = 0.025;
  pathNS.receiveShadow = true;
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(SIZE - 6, 0.05, 5.5), mat(place.pathColor, 0.7));
  pathEW.position.y = 0.028;
  pathEW.receiveShadow = true;
  group.add(pathNS, pathEW);

  // Central Plaza Ring
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.07, 36), mat(place.pathColor, 0.65));
  plaza.position.y = 0.035;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Animated Water / River / Pond / Beach Ocean when applicable
  let waterMesh = null;
  if (place.waterColor) {
    const isOcean = place.id === 'tropical_beach' || place.id === 'vaporwave_pier';
    const waterGeo = isOcean ? new THREE.PlaneGeometry(160, 56) : new THREE.CylinderGeometry(11.5, 11.5, 0.14, 36);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: place.waterColor,
      transparent: true,
      opacity: 0.78,
      roughness: 0.12,
      metalness: 0.1,
    });
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    if (isOcean) {
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(0, 0.08, -32);
      addFishingDock(group, 0, -14.5, 0, '#d9ab7e', fishingSpots);
    } else {
      waterMesh.position.set(-18, 0.06, -16);
      group.add(waterMesh);
      // Connecting river stream
      const stream = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.12, 46), waterMat);
      stream.position.set(-18, 0.05, -28);
      group.add(stream);
      if (place.hasFishing) {
        addFishingDock(group, -10.5, -16, Math.PI / 2, '#d9ab7e', fishingSpots);
        addFishingDock(group, -18, -6.5, 0, '#d9ab7e', fishingSpots);
      }
    }
    if (isOcean) group.add(waterMesh);
  }

  // Outdoor Benches & Lamp Posts around Central Plaza
  [
    [6.5, 4.2, -0.8],
    [-6.5, 4.2, 0.8],
    [6.5, -4.2, -2.3],
  ].forEach(([bx, bz, rot]) => {
    addBench(group, bx, bz, rot, place.wallAccent, '#ffffff', seats, colliders);
  });

  [
    [-4.2, 12], [4.2, 12], [-4.2, -12], [4.2, -12],
    [12, 4.2], [-12, 4.2],
  ].forEach(([lx, lz]) => addLampPost(group, lx, lz, place.wallAccent));

  // Place-Specific Landmarks & Interactive Zones
  if (place.hasGrocery) {
    addGroceryStoreBuilding(group, 15, -14, place.wallAccent, groceryZones, colliders);
    // Second food stall on the other side
    addGroceryStoreBuilding(group, -15, 14, '#ff8ec7', groceryZones, colliders);
  }

  if (place.isApartmentHub) {
    addApartmentTower(group, 0, -22, place.wallAccent, apartmentZones, colliders);
  }

  if (place.id === 'cairo_oasis') {
    const pyrMat = mat('#dba75e', 0.82);
    [[-26, 11, -38, 18], [18, 8, -36, 13], [32, 6, -24, 10]].forEach(([px, py, pz, r]) => {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, py * 2, 4), pyrMat);
      pyr.position.set(px, py, pz);
      pyr.rotation.y = Math.PI / 4;
      pyr.castShadow = true;
      group.add(pyr);
    });
    for (let i = 0; i < 10; i++) {
      addTree(group, (i - 5) * 7, 16 + (i % 2) * 8, 'palm', colliders);
    }
  } else if (place.id === 'cyberpunk_city' || place.id === 'city_market' || place.id === 'apartments') {
    const isCyber = place.id === 'cyberpunk_city';
    [[-24, 18, -24], [24, 22, -22], [-26, 15, 22], [26, 20, 20], [-30, 24, 0], [30, 19, -2]].forEach(([bx, bh, bz], idx) => {
      const b = new THREE.Mesh(
        new RoundedBoxGeometry(9, bh, 9, 2, 0.1),
        mat(isCyber ? '#1b2038' : '#e4e8f0', 0.45)
      );
      b.position.set(bx, bh / 2, bz);
      b.castShadow = true;
      group.add(b);
      colliders.push({ x: bx, z: bz, radius: 5.5 });
      if (isCyber) {
        const neon = new THREE.Mesh(
          new THREE.BoxGeometry(9.2, 0.5, 9.2),
          new THREE.MeshStandardMaterial({
            color: idx % 2 === 0 ? '#00e5ff' : '#ff2e93',
            emissive: idx % 2 === 0 ? '#00e5ff' : '#ff2e93',
            emissiveIntensity: 2.2,
          })
        );
        neon.position.set(bx, bh - 2.2, bz);
        group.add(neon);
      }
    });
  } else if (place.id === 'carnival_fair') {
    // Giant Spinning Ferris Wheel!
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 11, -24);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.28, 10, 32),
      new THREE.MeshStandardMaterial({ color: '#ff8ec7', emissive: '#ff4da6', emissiveIntensity: 1.1 })
    );
    wheelGroup.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 1.5, 2, 0.15), mat(['#ff8ec7', '#cbb0ff', '#a8f0d8', '#ffe082'][i % 4], 0.3));
      cab.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0);
      wheelGroup.add(cab);
    }
    group.add(wheelGroup);
    animatedObjects.push((el) => { wheelGroup.rotation.z = el * 0.35; });
  } else if (place.id === 'sunflower_farm') {
    const barn = new THREE.Mesh(new RoundedBoxGeometry(12, 7, 10, 2, 0.1), mat('#d64545', 0.65));
    barn.position.set(16, 3.5, -20);
    group.add(barn);
    colliders.push({ x: 16, z: -20, radius: 6.2 });
    const blades = new THREE.Group();
    blades.position.set(-16, 9, -22);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.5, 0.15), mat('#ffffff', 0.4));
      blade.rotation.z = (b * Math.PI) / 2;
      blades.add(blade);
    }
    group.add(blades);
    animatedObjects.push((el) => { blades.rotation.z = el * 1.1; });
  } else if (place.id === 'space_outpost') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(8, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.4, roughness: 0.1 })
    );
    dome.position.set(0, 0, -20);
    group.add(dome);
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(9, 24, 18),
      new THREE.MeshStandardMaterial({ color: '#7898ff', emissive: '#223377', emissiveIntensity: 0.7 })
    );
    planet.position.set(-34, 22, -45);
    group.add(planet);
  } else if (place.id === 'skate_park') {
    // Skate ramps
    [-10, 10].forEach((rx) => {
      const ramp = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 7, 16, 1, false, 0, Math.PI), mat('#9aa0b0', 0.5));
      ramp.rotation.z = Math.PI / 2;
      ramp.position.set(rx, 0, -14);
      group.add(ramp);
      colliders.push({ x: rx, z: -14, radius: 3.5 });
    });
  } else if (place.id === 'starlight_camp') {
    // Glowing Campfire in plaza center
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: '#ff9642', emissive: '#ff5e1a', emissiveIntensity: 2.4 })
    );
    fire.position.set(0, 0.8, 0);
    const fireLight = new THREE.PointLight('#ff8833', 3.5, 22, 1.5);
    fireLight.position.set(0, 2.0, 0);
    group.add(fire, fireLight);
    colliders.push({ x: 0, z: 0, radius: 1.2 });
    animatedObjects.push((el) => {
      fire.scale.y = 0.9 + Math.sin(el * 11) * 0.15;
    });
  }

  // Scatter Lush Surrounding Trees matching the Place
  const treeStyle =
    place.id === 'sakura_pond' || place.id === 'cherry_park'
      ? 'sakura'
      : place.id === 'kyoto_garden' || place.id === 'hot_springs'
      ? 'bamboo'
      : place.id === 'nordic_pine' || place.id === 'starlight_camp' || place.id === 'winter_rink'
      ? 'pine'
      : place.id === 'tropical_beach' || place.id === 'cairo_oasis' || place.id === 'vaporwave_pier'
      ? 'palm'
      : place.id === 'academia_quad'
      ? 'autumn'
      : 'green';

  if (place.id !== 'space_outpost' && place.id !== 'cyberpunk_city') {
    [
      [-24, 16], [24, 16], [22, -18], [28, 6], [-28, 4],
      [14, 24], [-14, 24], [12, -26], [-4, 28], [26, -8],
    ].forEach(([tx, tz]) => addTree(group, tx, tz, treeStyle, colliders));
  }

  return {
    group,
    isHouse: false,
    isObby: false,
    isOutdoor: true,
    place,
    seats,
    colliders,
    fishingSpots,
    groceryZones,
    apartmentZones,
    bounds: { minX: -HALF + 2, maxX: HALF - 2, minZ: -HALF + 2, maxZ: HALF - 2 },
    photoBoothCenter: new THREE.Vector3(0, 0, 0),
    update(elapsed) {
      for (const fn of animatedObjects) fn(elapsed);
      if (waterMesh) {
        waterMesh.position.y = 0.06 + Math.sin(elapsed * 1.6) * 0.025;
      }
    },
    dispose() {
      scene.remove(group);
    },
  };
}
