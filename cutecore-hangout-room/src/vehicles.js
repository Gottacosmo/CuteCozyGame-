import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { ensureRoomSpatialGrids } from './spatialHash.js';

function gMat(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
  });
}

/**
 * Builds a detailed PBR drivable car mesh with transparent cockpit glass, steering wheel,
 * leather seats, steerable front wheel pivots, spinning tires/alloys, and headlights/brakelights.
 */
export function buildDrivableCarRig({ color = '#d6456b', label = 'City Coupe', isSport = false } = {}) {
  const g = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.14,
    metalness: 0.56,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bde8ff',
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const interiorMat = pbrMat('leather', '#2b2d38', { roughness: 0.72, repX: 1, repY: 1 });
  const chromeMat = pbrMat('metal', '#e4e8ee', { roughness: 0.18, metalness: 0.88, repX: 1, repY: 1 });
  const tireMat = pbrMat('asphalt', '#1b1d22', { roughness: 0.88, metalness: 0.04, repX: 1, repY: 1 });

  // Lower Chassis + Hood + Trunk (with recessed cockpit cavity so driver fits visibly)
  const floorPan = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.22, 4.32, 2, 0.06), interiorMat);
  floorPan.position.y = 0.38;
  floorPan.castShadow = true;
  floorPan.receiveShadow = true;

  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.42, 1.52, 3, 0.1), paintMat);
  hood.position.set(0, 0.62, 1.42);
  hood.castShadow = true;

  const trunk = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.44, 1.24, 3, 0.1), paintMat);
  trunk.position.set(0, 0.64, -1.56);
  trunk.castShadow = true;

  // Side Doors & Fenders
  [-0.86, 0.86].forEach((sx) => {
    const door = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.46, 1.86, 2, 0.06), paintMat);
    door.position.set(sx, 0.64, -0.08);
    door.castShadow = true;
    g.add(door);
  });

  // Interior Driver/Passenger Seats + Dashboard + Steering Wheel
  [-0.42, 0.42].forEach((sx) => {
    const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.14, 0.56, 2, 0.04), interiorMat);
    cushion.position.set(sx, 0.52, -0.1);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.58, 0.14, 2, 0.04), interiorMat);
    back.position.set(sx, 0.82, -0.35);
    back.rotation.x = -0.12;
    g.add(cushion, back);
  });
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.28, 0.4, 2, 0.05), interiorMat);
  dash.position.set(0, 0.78, 0.65);
  const wheelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), chromeMat);
  wheelStem.rotation.x = Math.PI / 3;
  wheelStem.position.set(-0.42, 0.88, 0.48);
  const steerRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 18), interiorMat);
  steerRim.position.set(-0.42, 0.96, 0.33);
  steerRim.rotation.x = -0.45;
  g.add(dash, wheelStem, steerRim);

  // Sporty or Coupe Roofline & Pillars + Clear Windshield
  if (!isSport) {
    const roof = new THREE.Mesh(new RoundedBoxGeometry(1.64, 0.1, 1.85, 2, 0.04), paintMat);
    roof.position.set(0, 1.48, -0.18);
    roof.castShadow = true;
    g.add(roof);
    [[-0.76, 0.58], [0.76, 0.58], [-0.76, -0.96], [0.76, -0.96]].forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.1), paintMat);
      pillar.position.set(px, 1.15, pz);
      pillar.rotation.x = pz > 0 ? -0.35 : 0.25;
      g.add(pillar);
    });
  } else {
    // Convertible Sportster Rollbar + Rear Spoiler
    const spoiler = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.08, 0.34, 2, 0.02), paintMat);
    spoiler.position.set(0, 1.0, -2.02);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), chromeMat);
    strutL.position.set(-0.62, 0.9, -2.0);
    const strutR = strutL.clone();
    strutR.position.x = 0.62;
    g.add(spoiler, strutL, strutR);
  }

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 0.05), glassMat);
  windshield.position.set(0, 1.12, 0.58);
  windshield.rotation.x = -0.52;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.05), glassMat);
  rearGlass.position.set(0, 1.12, -0.98);
  rearGlass.rotation.x = 0.48;
  g.add(floorPan, hood, trunk, windshield, rearGlass);

  // Grille & Chrome Bumpers & Wing Mirrors
  const grille = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.24, 0.08, 2, 0.03), chromeMat);
  grille.position.set(0, 0.52, 2.18);
  const bumperF = new THREE.Mesh(new RoundedBoxGeometry(1.94, 0.14, 0.18, 2, 0.04), chromeMat);
  bumperF.position.set(0, 0.32, 2.16);
  const bumperB = bumperF.clone();
  bumperB.position.z = -2.18;
  g.add(grille, bumperF, bumperB);

  const headLights = [];
  const tailLights = [];
  [-0.68, 0.68].forEach((ox) => {
    const hlMat = gMat('#fff6d6', 1.8);
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.14, 0.07, 2, 0.02), hlMat);
    hl.position.set(ox, 0.62, 2.18);
    headLights.push(hl);

    const tlMat = gMat('#ff2e4c', 1.1);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.07, 2, 0.02), tlMat);
    tl.position.set(ox, 0.64, -2.18);
    tailLights.push(tl);

    const mir = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.12, 2, 0.03), paintMat);
    mir.position.set(ox * 1.44, 0.9, 0.62);
    g.add(hl, tl, mir);
  });

  // Wheels + Steerable Front Pivots + Rotating Tire Assemblies
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.27, 0.06, 0.38);

  const frontPivots = [];
  const wheelSpinMeshes = [];
  [
    [-0.95, 1.32, true],
    [0.95, 1.32, true],
    [-0.95, -1.32, false],
    [0.95, -1.32, false],
  ].forEach(([wx, wz, isFront]) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.35, wz);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const spokeA = new THREE.Mesh(spokeGeo, paintMat);
    const spokeB = new THREE.Mesh(spokeGeo, paintMat);
    spokeB.rotation.x = Math.PI / 2;
    spinGroup.add(tire, rim, spokeA, spokeB);

    steerPivot.add(spinGroup);
    g.add(steerPivot);

    wheelSpinMeshes.push(spinGroup);
    if (isFront) frontPivots.push(steerPivot);
  });

  return {
    group: g,
    label,
    frontPivots,
    wheelSpinMeshes,
    headLights,
    tailLights,
    driverSeatLocal: new THREE.Vector3(-0.42, 0.56, -0.06),
  };
}

/**
 * Registers a drivable vehicle onto roomData so [E] lets any player drive it!
 */
export function registerDrivableVehicle(roomData, rig, { x, z, rotY = 0, collider = null, baseY = 0 } = {}) {
  if (!roomData) return null;
  if (!Array.isArray(roomData.vehicles)) roomData.vehicles = [];
  if (!Array.isArray(roomData.actionZones)) roomData.actionZones = [];

  rig.group.position.set(x, baseY, z);
  rig.group.rotation.y = rotY;

  const zone = {
    id: `drive-${roomData.vehicles.length}-${Math.round(x)}-${Math.round(z)}`,
    x,
    z,
    radius: 3.3,
    kind: 'drive_vehicle',
    label: `🚗 Drive ${rig.label}`,
    cooldownSec: 0.4,
    lastUsedAt: -999999,
    vehicleRef: null,
  };

  const vehicle = {
    id: zone.id,
    label: rig.label,
    group: rig.group,
    x,
    y: baseY,
    z,
    rotY,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    headlightsOn: true,
    occupied: false,
    collider,
    actionZone: zone,
    rig,
  };
  zone.vehicleRef = vehicle;

  roomData.vehicles.push(vehicle);
  roomData.actionZones.push(zone);
  return vehicle;
}

/**
 * Manages active vehicle driving physics, terrain slope alignment, steering,
 * headlights, horn, turbo boost, and camera tracking.
 */
export class VehicleController {
  constructor({ character, musicPlayer, ui, camera, controls }) {
    this.character = character;
    this.musicPlayer = musicPlayer;
    this.ui = ui;
    this.camera = camera;
    this.controls = controls;
    this.activeVehicle = null;
    this.hudEl = document.getElementById('vehicle-hud');
    this.nameEl = document.getElementById('vehicle-hud-name');
    this.speedEl = document.getElementById('vehicle-hud-speed');
    this._savedCamMaxDist = 24;
    this.tuning = { engineLevel: 1, driftLevel: 1, nitroLevel: 1, paintColor: null };
    this.driftCharge = 0;
    this.driftBoostTimer = 0;
  }

  setTuning(partial) {
    Object.assign(this.tuning, partial || {});
  }

  isDriving() {
    return Boolean(this.activeVehicle);
  }

  enterVehicle(vehicle) {
    if (!vehicle || this.activeVehicle === vehicle) return false;
    if (this.activeVehicle) this.exitVehicle();
    this.character.standUp?.();
    this.character.setFlying?.(false);

    this.activeVehicle = vehicle;
    vehicle.occupied = true;
    if (vehicle.collider) vehicle.collider._disabledByDriver = true;

    this._savedCamMaxDist = this.controls.maxDistance;
    this.controls.maxDistance = 32;

    if (this.hudEl) {
      this.hudEl.classList.remove('hidden');
      if (this.nameEl) this.nameEl.textContent = vehicle.label;
      if (this.speedEl) this.speedEl.textContent = '0 MPH';
    }
    this.musicPlayer?.playSfx('pop');
    this.ui?.showToast(`🚗 Driving ${vehicle.label}! W/S Drive • A/D Steer • Shift Boost • H Horn • E Exit`, 3200);
    return true;
  }

  exitVehicle() {
    const v = this.activeVehicle;
    if (!v) return;
    v.occupied = false;
    v.speed = 0;

    // Update collider & action zone to wherever the car is now parked!
    if (v.collider) {
      v.collider.x = v.x;
      v.collider.z = v.z;
      v.collider._disabledByDriver = false;
    }
    if (v.actionZone) {
      v.actionZone.x = v.x;
      v.actionZone.z = v.z;
    }

    // Place player safely on the driver's left side
    const sideX = v.x - Math.cos(v.rotY) * 2.1;
    const sideZ = v.z + Math.sin(v.rotY) * 2.1;
    this.character.root.position.set(sideX, v.y + 0.05, sideZ);
    this.character.velocityY = 0;
    this.character.isGrounded = true;

    this.activeVehicle = null;
    this.controls.maxDistance = Math.max(24, this._savedCamMaxDist || 24);
    if (this.hudEl) this.hudEl.classList.add('hidden');
    this.musicPlayer?.playSfx('pop');
    this.ui?.showToast(`🚶 Parked ${v.label}.`, 1600);
  }

  honkHorn() {
    if (!this.activeVehicle) return;
    this.musicPlayer?.playSfx('horn');
    this.ui?.showToast(`📣 *BEEP BEEP!* (${this.activeVehicle.label})`, 1100);
  }

  toggleHeadlights() {
    const v = this.activeVehicle;
    if (!v) return;
    v.headlightsOn = !v.headlightsOn;
    v.rig.headLights.forEach((hl) => {
      hl.material.emissiveIntensity = v.headlightsOn ? 2.2 : 0.12;
    });
    this.musicPlayer?.playSfx('pop');
    this.ui?.showToast(v.headlightsOn ? '💡 Headlights ON' : '🌑 Headlights OFF', 1100);
  }

  update(dt, frameInput, roomData) {
    const v = this.activeVehicle;
    if (!v || !roomData) return;

    const throttle = (frameInput.forward ? 1 : 0) - (frameInput.backward ? 1 : 0) - (frameInput.analogY || 0);
    const steerIn = (frameInput.left ? 1 : 0) - (frameInput.right ? 1 : 0) - (frameInput.analogX || 0);
    const drifting = Boolean(Math.abs(steerIn) > 0.35 && Math.abs(v.speed) > 9 && (frameInput.drift || frameInput.sprint));
    if (drifting) {
      this.driftCharge = Math.min(2.0, this.driftCharge + dt * (1.0 + 0.25 * (this.tuning.driftLevel - 1)));
    } else if (this.driftCharge > 0.55) {
      this.driftBoostTimer = 1.6 + 0.3 * (this.tuning.nitroLevel - 1);
      this.driftCharge = 0;
      this.musicPlayer?.playSfx('checkpoint');
      this.ui?.showToast('🔥 DRIFT TURBO BOOST!', 1100);
    } else {
      this.driftCharge = 0;
    }
    if (this.driftBoostTimer > 0) this.driftBoostTimer = Math.max(0, this.driftBoostTimer - dt);

    const boosting = Boolean((frameInput.sprint || this.driftBoostTimer > 0) && throttle > 0.05);
    const engMult = 1 + (this.tuning.engineLevel - 1) * 0.14;
    const nitroMult = 1 + (this.tuning.nitroLevel - 1) * 0.12;
    const maxSpeed = (boosting ? 32 * nitroMult : 21) * engMult;
    const accelRate = (boosting ? 28 * nitroMult : 17) * engMult;
    const reverseMax = 10.5;

    if (Math.abs(throttle) > 0.08) {
      if (throttle > 0) {
        v.speed = THREE.MathUtils.clamp(v.speed + throttle * accelRate * dt, -reverseMax, maxSpeed);
      } else {
        const brakePow = v.speed > 0.5 ? 30 : 14;
        v.speed = THREE.MathUtils.clamp(v.speed + throttle * brakePow * dt, -reverseMax, maxSpeed);
      }
    } else {
      // Smooth rolling drag
      const drag = Math.exp(-3.2 * dt);
      v.speed *= drag;
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    // Steering response scales cleanly with velocity direction
    const targetSteer = THREE.MathUtils.clamp(steerIn, -1, 1) * 0.56;
    v.steerAngle = THREE.MathUtils.lerp(v.steerAngle, targetSteer, Math.min(1, dt * 11));
    v.rig.frontPivots.forEach((p) => { p.rotation.y = v.steerAngle; });

    if (Math.abs(v.speed) > 0.15) {
      const turnDir = v.speed >= 0 ? 1 : -1;
      const driftGrip = drifting ? 1.32 : 1.0;
      const turnSpeed = Math.min(1, Math.abs(v.speed) / 4.2) * 2.4 * driftGrip;
      v.rotY += v.steerAngle * turnDir * turnSpeed * dt;
    }

    // Forward integration along car heading (+Z local axis is front)
    const fwdX = Math.sin(v.rotY);
    const fwdZ = Math.cos(v.rotY);
    const nextX = v.x + fwdX * v.speed * dt;
    const nextZ = v.z + fwdZ * v.speed * dt;

    const bounds = roomData.bounds || { minX: -58, maxX: 58, minZ: -58, maxZ: 58 };
    v.x = THREE.MathUtils.clamp(nextX, bounds.minX + 1.4, bounds.maxX - 1.4);
    v.z = THREE.MathUtils.clamp(nextZ, bounds.minZ + 1.4, bounds.maxZ - 1.4);

    // Obstacle push-out (skip this car's own collider)
    ensureRoomSpatialGrids(roomData);
    const carRadius = 1.65;
    const nearbyCols = roomData._colGrid
      ? roomData._colGrid.query(v.x, v.z, 4.5)
      : (roomData.colliders || []);
    for (const col of nearbyCols) {
      if (col._disabledByDriver) continue;
      const dx = v.x - col.x;
      const dz = v.z - col.z;
      const dist = Math.hypot(dx, dz);
      const minDist = (col.radius || 0.9) + carRadius;
      if (dist < minDist && dist > 0.0001) {
        const push = (minDist - dist) / dist;
        v.x += dx * push;
        v.z += dz * push;
        v.speed *= 0.65;
      }
    }

    if (Array.isArray(roomData.boxColliders)) {
      const nearbyBoxes = roomData._boxGrid
        ? roomData._boxGrid.query(v.x, v.z, 4.0)
        : roomData.boxColliders;
      for (const bc of nearbyBoxes) {
        if (v.y + 0.3 >= bc.topY - 0.25 || v.y + 1.7 <= bc.bottomY) continue;
        const dx = v.x - bc.x;
        const dz = v.z - bc.z;
        const cos = Math.cos(bc.rotY || 0);
        const sin = Math.sin(bc.rotY || 0);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const ex = bc.hw + carRadius;
        const ez = bc.hd + carRadius;
        if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
          const ox = ex - Math.abs(lx);
          const oz = ez - Math.abs(lz);
          let plx = 0;
          let plz = 0;
          if (ox < oz) plx = lx >= 0 ? ox : -ox;
          else plz = lz >= 0 ? oz : -oz;
          const wCos = Math.cos(-(bc.rotY || 0));
          const wSin = Math.sin(-(bc.rotY || 0));
          v.x += plx * wCos - plz * wSin;
          v.z += plx * wSin + plz * wCos;
          v.speed *= 0.7;
        }
      }
    }

    // Terrain height & 4-sample chassis pitch/roll
    const hAt = roomData.groundHeightAt
      ? (qx, qz) => roomData.groundHeightAt(qx, qz)
      : () => 0;
    const hCenter = hAt(v.x, v.z);
    const hFront = hAt(v.x + fwdX * 1.4, v.z + fwdZ * 1.4);
    const hBack = hAt(v.x - fwdX * 1.4, v.z - fwdZ * 1.4);
    const rightX = Math.cos(v.rotY);
    const rightZ = -Math.sin(v.rotY);
    const hRight = hAt(v.x + rightX * 0.9, v.z + rightZ * 0.9);
    const hLeft = hAt(v.x - rightX * 0.9, v.z - rightZ * 0.9);

    v.y = THREE.MathUtils.lerp(v.y, hCenter, Math.min(1, dt * 16));
    const pitch = Math.atan2(hBack - hFront, 2.8);
    const roll = Math.atan2(hRight - hLeft, 1.8);

    v.group.position.set(v.x, v.y, v.z);
    v.group.rotation.set(pitch, v.rotY, roll, 'YXZ');

    // Spin wheels proportionally to distance traveled
    v.wheelSpin += (v.speed / 0.35) * dt;
    v.rig.wheelSpinMeshes.forEach((w) => { w.rotation.x = v.wheelSpin; });

    // Brake/Reverse Taillights glow brightly
    const braking = frameInput.backward || (Math.abs(v.speed) > 1 && throttle < 0);
    v.rig.tailLights.forEach((tl) => {
      tl.material.emissiveIntensity = braking ? 3.2 : (boosting ? 2.4 : 1.0);
    });

    // Seat the player avatar visibly inside the driver seat!
    const seatWorld = v.rig.driverSeatLocal.clone().applyMatrix4(v.group.matrixWorld);
    this.character.root.position.copy(seatWorld);
    this.character.root.position.y -= 0.44;
    this.character.facingAngle = v.rotY;
    this.character.root.rotation.y = v.rotY;
    this.character.currentAnim = 'sit';
    this.character._animateByName(dt, 'sit');

    // Update collider live so remote view & pedestrians stay clear
    if (v.collider) {
      v.collider.x = v.x;
      v.collider.z = v.z;
    }
    if (v.actionZone) {
      v.actionZone.x = v.x;
      v.actionZone.z = v.z;
    }

    if (this.speedEl) {
      const mph = Math.round(Math.abs(v.speed) * 2.8);
      const driftTag = drifting ? ` 💨 DRIFT ${Math.round(this.driftCharge * 50)}%` : '';
      this.speedEl.textContent = `${mph} MPH${boosting ? ' 🔥 NITRO' : ''}${driftTag}`;
    }
  }
}
