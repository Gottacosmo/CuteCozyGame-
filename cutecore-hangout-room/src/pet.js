import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { PET_ARCHETYPES, PET_COLOR_SWATCHES } from './petCatalog.js';

export const PET_OPTIONS = {
  species: [
    { id: 'none', label: 'No Pet' },
    ...PET_ARCHETYPES.slice(0, 12).map((a) => ({ id: a.id, label: a.label })),
  ],
  colors: PET_COLOR_SWATCHES.slice(0, 8),
};

function createPetTagTexture(name) {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.font = '700 22px Fredoka, Nunito, sans-serif';
  const tw = Math.min(236, Math.max(84, ctx.measureText(name).width + 28));
  ctx.fillStyle = 'rgba(255, 142, 199, 0.88)';
  ctx.beginPath();
  ctx.roundRect((w - tw) / 2, 14, tw, 36, 18);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, w / 2, 33, tw - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class CutePet {
  constructor(scene, initialState = null) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'CutePet';
    this.scene.add(this.root);

    this.state = {
      uid: 'starter_mochi',
      catalogId: 'pet_025_mochi_bunny',
      species: 'bunny',
      color: '#ffc2df',
      accentColor: '#ff77b7',
      eyeColor: '#1b1018',
      pattern: 'bicolor',
      accessory: 'bow',
      trait: 'classic',
      rarity: 'Common',
      scale: 1.0,
      rainbow: false,
      mounted: false,
      name: 'Mochi Bunny',
    };
    if (initialState) {
      Object.assign(this.state, initialState);
    }

    this.time = Math.random() * 10;
    this.trickName = null;
    this.trickTimer = 0;
    this.scaleMode = 1.0;
    this.bodyGroup = null;
    this.tailMesh = null;
    this.tagSprite = null;
    this.auraRing = null;
    this._rainbowMaterials = [];
    this._rebuild();
  }

  _mat(color, roughness = 0.56) {
    return pbrMat('foliage', color, { roughness, bumpScale: 0.014, metalness: 0.03, repX: 2, repY: 2 });
  }

  triggerTrick(name) {
    if (name === 'giant_pet') this.scaleMode = 1.65;
    else if (name === 'tiny_pet') this.scaleMode = 0.62;
    else if (name === 'normal_pet') {
      this.scaleMode = 1.0;
      this._rainbowActive = false;
    } else if (name === 'rainbow_pet') {
      this._rainbowActive = !this._rainbowActive;
      this.trickName = 'dance';
      this.trickTimer = 3.2;
    } else {
      this.trickName = name;
      this.trickTimer = 3.2;
    }
    this._syncScale();
  }

  _syncScale() {
    const base = typeof this.state.scale === 'number' ? this.state.scale : 1.0;
    const mountBoost = this.state.mounted ? Math.max(1.55, base) : base;
    this.root.scale.setScalar(Math.max(0.45, Math.min(2.4, mountBoost * this.scaleMode)));
  }

  setMounted(enabled) {
    this.state.mounted = Boolean(enabled);
    this._syncScale();
    return this.state.mounted;
  }

  setState(partial) {
    Object.assign(this.state, partial);
    this._rebuild();
  }

  getSerializableState() {
    if (this.state.species === 'none') return null;
    return { ...this.state };
  }

  applySerializableState(data) {
    if (!data) {
      this.setState({ species: 'none' });
      return;
    }
    this.setState(data);
  }

  _rebuild() {
    while (this.root.children.length > 0) {
      this.root.remove(this.root.children[0]);
    }
    this.bodyGroup = null;
    this.tailMesh = null;
    this.tagSprite = null;
    this.auraRing = null;
    this._rainbowMaterials = [];

    if (!this.state.species || this.state.species === 'none') {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    this._syncScale();

    const sp = this.state.species;
    const isCyber = this.state.pattern === 'cyber' || this.state.trait === 'sparkly';
    const mainMat = new THREE.MeshStandardMaterial({
      color: this.state.color || '#ffc2df',
      roughness: isCyber ? 0.3 : 0.56,
      metalness: isCyber ? 0.25 : 0.04,
      emissive: this.state.pattern === 'cyber' ? (this.state.accentColor || '#00e5ff') : '#000000',
      emissiveIntensity: this.state.pattern === 'cyber' ? 0.14 : 0,
    });
    this._rainbowMaterials.push(mainMat);

    const accentHex = this.state.accentColor || '#ff77b7';
    const accentMat = this._mat(accentHex, 0.48);
    const whiteMat = this._mat('#fff9fc', 0.52);
    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: this.state.eyeColor || '#1b1018',
      roughness: 0.05,
      clearcoat: 1.0,
      emissive: this.state.pattern === 'cyber' || this.state.pattern === 'galaxy' ? (this.state.eyeColor || '#000000') : '#000000',
      emissiveIntensity: this.state.pattern === 'cyber' || this.state.pattern === 'galaxy' ? 0.45 : 0,
    });
    const cheekMat = this._mat('#ff77b7', 0.44);
    const goldMat = pbrMat('metal', '#ffd875', { roughness: 0.2, metalness: 0.85, repX: 1, repY: 1 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });

    const g = new THREE.Group();
    this.root.add(g);
    this.bodyGroup = g;

    const isSleek = sp === 'ferret' || sp === 'otter' || sp === 'seal';
    const isTallNeck = sp === 'alpaca' || sp === 'deer';
    const bodyW = sp === 'hamster' ? 0.42 : isSleek ? 0.30 : 0.36;
    const bodyH = sp === 'owl' || sp === 'penguin' ? 0.36 : isSleek ? 0.23 : 0.28;
    const bodyD = isSleek ? 0.54 : 0.44;

    // Main body
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(bodyW, bodyH, bodyD, 4, 0.11),
      mainMat
    );
    body.position.set(0, 0.22, 0);
    body.castShadow = true;
    g.add(body);

    if (isTallNeck) {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.22, 10), mainMat);
      neck.position.set(0, 0.36, 0.14);
      g.add(neck);
    }

    // Head
    const headY = isTallNeck ? 0.52 : sp === 'owl' || sp === 'penguin' ? 0.45 : 0.43;
    const headZ = isSleek ? 0.20 : 0.14;
    const head = new THREE.Mesh(
      new RoundedBoxGeometry(sp === 'hamster' ? 0.38 : 0.34, 0.30, 0.32, 4, 0.12),
      mainMat
    );
    head.position.set(0, headY, headZ);
    head.castShadow = true;
    g.add(head);

    // Eyes & Cheeks (with Panda/RedPanda patches or Frog top-eyes)
    if (sp === 'frog') {
      [-0.09, 0.09].forEach((ex) => {
        const bump = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mainMat);
        bump.position.set(ex, headY + 0.14, headZ + 0.07);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeMat);
        eye.position.set(ex, headY + 0.15, headZ + 0.12);
        g.add(bump, eye);
      });
    } else {
      [-0.08, 0.08].forEach((ex) => {
        if (sp === 'panda' || sp === 'redpanda' || sp === 'ferret') {
          const patch = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), accentMat);
          patch.scale.set(1.1, 0.9, 0.35);
          patch.position.set(ex, headY + 0.02, headZ + 0.145);
          g.add(patch);
        }
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
        eye.position.set(ex, headY + 0.02, headZ + 0.16);
        g.add(eye);

        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), cheekMat);
        cheek.scale.set(sp === 'hamster' ? 1.55 : 1.2, 0.75, 0.4);
        cheek.position.set(ex * 1.45, headY - 0.03, headZ + 0.155);
        g.add(cheek);
      });
    }

    // Patterns (spotted / striped / bicolor / galaxy / cyber / ombre)
    const pat = this.state.pattern || 'solid';
    if (pat === 'bicolor' || sp === 'penguin') {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(bodyW * 0.44, 12, 10), pat === 'bicolor' ? accentMat : whiteMat);
      belly.scale.set(0.95, 0.88, 1.05);
      belly.position.set(0, 0.20, 0.07);
      g.add(belly);
    } else if (pat === 'spotted') {
      [
        [0.12, 0.31, -0.05], [-0.13, 0.28, 0.06], [0.05, 0.34, -0.14],
        [-0.09, 0.26, -0.12], [0.14, 0.24, 0.09],
      ].forEach(([sx, sy, sz]) => {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), accentMat);
        spot.scale.set(1, 0.65, 1);
        spot.position.set(sx, sy, sz);
        g.add(spot);
      });
    } else if (pat === 'striped') {
      [-0.10, 0.02, 0.13].forEach((bz) => {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(bodyW * 0.47, 0.026, 6, 16), accentMat);
        stripe.scale.set(1, 0.8, 0.7);
        stripe.position.set(0, 0.22, bz);
        g.add(stripe);
      });
    } else if (pat === 'galaxy' || pat === 'cyber') {
      const studMat = pat === 'galaxy' ? goldMat : glowMat;
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), studMat);
        gem.position.set(Math.cos(ang) * (bodyW * 0.46), 0.24 + (k % 2) * 0.06, Math.sin(ang) * (bodyD * 0.4));
        g.add(gem);
      }
    } else if (pat === 'ombre') {
      const crest = new THREE.Mesh(new RoundedBoxGeometry(bodyW * 0.82, 0.09, bodyD * 0.8, 2, 0.04), accentMat);
      crest.position.set(0, 0.34, -0.02);
      g.add(crest);
    }

    // Paws / Flippers
    if (sp === 'seal') {
      [-0.17, 0.17].forEach((px, i) => {
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), accentMat);
        fin.scale.set(1.4, 0.4, 0.8);
        fin.position.set(px, 0.10, 0.06);
        fin.rotation.y = i === 0 ? -0.35 : 0.35;
        g.add(fin);
      });
    } else {
      const pawMat = sp === 'panda' ? accentMat : whiteMat;
      [
        [-0.1, -0.12],
        [0.1, -0.12],
        [-0.1, 0.12],
        [0.1, 0.12],
      ].forEach(([px, pz]) => {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), pawMat);
        paw.position.set(px, 0.06, pz);
        paw.castShadow = true;
        g.add(paw);
      });
    }

    // Species Ears / Horns / Beaks / Gills / Snout / Tail
    if (sp === 'bunny') {
      [-0.09, 0.09].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 8), mainMat);
        ear.position.set(ex, headY + 0.24, headZ - 0.02);
        ear.rotation.z = i === 0 ? 0.16 : -0.16;
        g.add(ear);
      });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), whiteMat);
      tail.position.set(0, 0.23, -bodyD * 0.56);
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'kitty' || sp === 'fox' || sp === 'kitsune' || sp === 'redpanda') {
      const earH = sp === 'fox' || sp === 'kitsune' ? 0.18 : 0.14;
      [-0.11, 0.11].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, earH, 4), sp === 'redpanda' ? accentMat : mainMat);
        ear.position.set(ex, headY + 0.19, headZ);
        ear.rotation.y = Math.PI / 4;
        g.add(ear);
      });
      const tailCount = sp === 'kitsune' ? 3 : 1;
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.28, -bodyD * 0.55);
      for (let t = 0; t < tailCount; t++) {
        const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, sp === 'fox' || sp === 'kitsune' ? 0.26 : 0.20, 6, 8), mainMat);
        tl.rotation.x = -0.75;
        tl.rotation.z = (t - (tailCount - 1) / 2) * 0.42;
        tl.position.set((t - (tailCount - 1) / 2) * 0.08, 0.04, -0.04);
        tailGroup.add(tl);
        if (sp === 'fox' || sp === 'kitsune') {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), whiteMat);
          tip.position.set(tl.position.x, 0.17, -0.18);
          tailGroup.add(tip);
        }
      }
      g.add(tailGroup);
      this.tailMesh = tailGroup;
    } else if (sp === 'puppy') {
      [-0.18, 0.18].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 8), accentMat);
        ear.position.set(ex, headY, headZ);
        ear.rotation.z = i === 0 ? 0.25 : -0.25;
        g.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteMat);
      snout.scale.set(1.2, 0.85, 0.9);
      snout.position.set(0, headY - 0.04, headZ + 0.16);
      g.add(snout);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 6, 8), mainMat);
      tail.position.set(0, 0.28, -bodyD * 0.54);
      tail.rotation.x = -0.8;
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'bear' || sp === 'panda' || sp === 'koala' || sp === 'hamster') {
      const earR = sp === 'koala' ? 0.095 : sp === 'hamster' ? 0.045 : 0.065;
      const earX = sp === 'koala' ? 0.17 : 0.13;
      const earM = sp === 'panda' ? accentMat : mainMat;
      [-earX, earX].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(earR, 10, 8), earM);
        ear.position.set(ex, headY + (sp === 'koala' ? 0.08 : 0.15), headZ);
        g.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), sp === 'koala' ? accentMat : whiteMat);
      snout.position.set(0, headY - 0.04, headZ + 0.16);
      g.add(snout);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), earM);
      tail.position.set(0, 0.20, -bodyD * 0.54);
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'duck' || sp === 'owl' || sp === 'penguin' || sp === 'phoenix' || sp === 'griffin') {
      const beak = new THREE.Mesh(
        new RoundedBoxGeometry(0.11, 0.045, 0.09, 2, 0.02),
        this._mat('#ff9d5c', 0.3)
      );
      beak.position.set(0, headY - 0.03, headZ + 0.18);
      g.add(beak);
      [-0.20, 0.20].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), sp === 'phoenix' ? glowMat : accentMat);
        wing.scale.set(0.48, 0.85, sp === 'phoenix' || sp === 'griffin' ? 1.65 : 1.35);
        wing.position.set(wx, 0.25, 0);
        g.add(wing);
      });
      if (sp === 'owl' || sp === 'phoenix') {
        [-0.10, 0.10].forEach((cx, ci) => {
          const feather = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), sp === 'phoenix' ? glowMat : accentMat);
          feather.position.set(cx, headY + 0.18, headZ);
          feather.rotation.z = ci === 0 ? 0.35 : -0.35;
          g.add(feather);
        });
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 6), sp === 'phoenix' ? glowMat : accentMat);
      tail.rotation.x = -Math.PI / 3;
      tail.position.set(0, 0.25, -bodyD * 0.56);
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'unicorn' || sp === 'dragon' || sp === 'deer' || sp === 'alpaca') {
      if (sp === 'unicorn') {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 8), goldMat);
        horn.position.set(0, headY + 0.23, headZ + 0.08);
        horn.rotation.x = 0.22;
        g.add(horn);
      } else if (sp === 'dragon' || sp === 'deer') {
        [-0.08, 0.08].forEach((hx, hi) => {
          const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.032, 0.17, 6),
            sp === 'dragon' ? goldMat : accentMat
          );
          horn.position.set(hx, headY + 0.20, headZ);
          horn.rotation.z = hi === 0 ? 0.22 : -0.22;
          g.add(horn);
        });
      }
      if (sp === 'alpaca') {
        const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
        fluff.position.set(0, headY + 0.14, headZ);
        g.add(fluff);
      }
      [-0.10, 0.10].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 5, 6), mainMat);
        ear.position.set(ex, headY + 0.12, headZ - 0.02);
        ear.rotation.z = i === 0 ? 0.4 : -0.4;
        g.add(ear);
      });
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.20, 6, 8), sp === 'dragon' ? accentMat : mainMat);
      tail.position.set(0, 0.27, -bodyD * 0.56);
      tail.rotation.x = -0.6;
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'axolotl') {
      // 3 iconic frilly gills per cheek!
      [-1, 1].forEach((side) => {
        [-0.04, 0.03, 0.10].forEach((gy, gi) => {
          const gill = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 5, 6), accentMat);
          gill.position.set(side * 0.21, headY + gy, headZ - 0.01);
          gill.rotation.z = side * -(1.1 + gi * 0.22);
          g.add(gill);
        });
      });
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.28), accentMat);
      tail.position.set(0, 0.23, -bodyD * 0.62);
      g.add(tail);
      this.tailMesh = tail;
    } else {
      // ferret, otter, seal, frog tails
      const tail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.045, isSleek ? 0.25 : 0.12, 6, 8),
        accentMat
      );
      tail.position.set(0, 0.20, -bodyD * 0.56);
      tail.rotation.x = -0.85;
      g.add(tail);
      this.tailMesh = tail;
    }

    // Customizable Accessories (bow, crown, wings, halo, collar, glasses, aura, scarf)
    const acc = this.state.accessory || 'none';
    if (acc === 'crown') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.08, 6), goldMat);
      crown.position.set(0, headY + 0.18, headZ);
      g.add(crown);
    } else if (acc === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 22), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, headY + 0.29, headZ);
      g.add(halo);
    } else if (acc === 'bow') {
      [-0.05, 0.05].forEach((bx, bi) => {
        const loop = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.08, 6), accentMat);
        loop.position.set(bx, headY - 0.14, headZ + 0.12);
        loop.rotation.z = bi === 0 ? -Math.PI / 2 : Math.PI / 2;
        g.add(loop);
      });
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
      knot.position.set(0, headY - 0.14, headZ + 0.13);
      g.add(knot);
    } else if (acc === 'collar') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 18), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, headY - 0.14, headZ);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), goldMat);
      bell.position.set(0, headY - 0.16, headZ + 0.14);
      g.add(band, bell);
    } else if (acc === 'scarf') {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 18), accentMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, headY - 0.13, headZ - 0.01);
      const tailScarf = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.16, 0.03, 2, 0.01), accentMat);
      tailScarf.position.set(0.08, headY - 0.21, headZ + 0.12);
      g.add(scarf, tailScarf);
    } else if (acc === 'glasses') {
      [-0.08, 0.08].forEach((gx) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 0.025), eyeMat);
        lens.position.set(gx, headY + 0.025, headZ + 0.17);
        g.add(lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), goldMat);
      bridge.position.set(0, headY + 0.03, headZ + 0.17);
      g.add(bridge);
    } else if (acc === 'wings') {
      [-0.16, 0.16].forEach((wx, wi) => {
        const wing = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.12, 0.04, 2, 0.02), whiteMat);
        wing.position.set(wx, 0.34, -0.05);
        wing.rotation.y = wi === 0 ? 0.5 : -0.5;
        wing.rotation.z = wi === 0 ? 0.32 : -0.32;
        g.add(wing);
      });
    } else if (acc === 'aura') {
      const auraGrp = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), glowMat);
        crystal.position.set(Math.cos(a) * 0.36, 0.34, Math.sin(a) * 0.36);
        auraGrp.add(crystal);
      }
      g.add(auraGrp);
      this.auraRing = auraGrp;
    }

    // Floating mini name tag
    const tagMat = new THREE.SpriteMaterial({
      map: createPetTagTexture(this.state.name || 'Mochi'),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const tag = new THREE.Sprite(tagMat);
    tag.position.set(0, headY + 0.48, 0);
    tag.scale.set(1.15, 0.3, 1);
    this.root.add(tag);
    this.tagSprite = tag;
  }

  update(dt, ownerPos, ownerYaw, mountCharacter = null) {
    if (!this.root.visible) return;
    this.time += dt;

    if (this.state.mounted) {
      this.root.position.set(ownerPos.x, Math.max(0, ownerPos.y), ownerPos.z);
      let diff = ownerYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 14);
      if (this.bodyGroup) {
        this.bodyGroup.position.y = Math.abs(Math.sin(this.time * 9)) * 0.06;
      }
      if (mountCharacter) {
        mountCharacter.speedMult = Math.max(mountCharacter.speedMult || 1, 1.65);
      }
      if (this.tailMesh) this.tailMesh.rotation.z = Math.sin(this.time * 8) * 0.28;
      if (this.auraRing) this.auraRing.rotation.y += dt * 2.1;
      if (this._rainbowActive || this.state.rainbow) {
        const hue = (this.time * 0.25) % 1;
        for (const m of this._rainbowMaterials) if (m?.color) m.color.setHSL(hue, 0.78, 0.72);
      }
      return;
    }

    // Follow offset beside/behind the owner
    const sideOffset = new THREE.Vector3(-0.78, 0, -0.52);
    sideOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), ownerYaw);
    const target = new THREE.Vector3(
      ownerPos.x + sideOffset.x,
      Math.max(0, ownerPos.y),
      ownerPos.z + sideOffset.z
    );

    const dx = target.x - this.root.position.x;
    const dz = target.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.08) {
      const followRate = Math.min(1, dt * 6.5);
      this.root.position.x += dx * followRate;
      this.root.position.z += dz * followRate;
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, target.y, followRate);

      const moveYaw = Math.atan2(dx, dz);
      let diff = moveYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 10);

      if (this.bodyGroup) {
        this.bodyGroup.position.y = Math.abs(Math.sin(this.time * 10)) * 0.14;
      }
    } else {
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, target.y, dt * 8);
      if (this.bodyGroup) {
        this.bodyGroup.position.y = Math.sin(this.time * 2.5) * 0.015;
      }
    }

    if (this.tailMesh) {
      this.tailMesh.rotation.z = Math.sin(this.time * 8) * 0.28;
    }

    if (this.auraRing) {
      this.auraRing.rotation.y += dt * 2.1;
    }

    if (this._rainbowActive || this.state.rainbow) {
      const hue = (this.time * 0.25) % 1;
      for (const m of this._rainbowMaterials) {
        if (m && m.color) m.color.setHSL(hue, 0.78, 0.72);
      }
    }

    if (this.trickTimer > 0 && this.bodyGroup) {
      this.trickTimer -= dt;
      if (this.trickName === 'spin' || this.trickName === 'orbit' || this.trickName === 'zoomies') {
        this.bodyGroup.rotation.y += dt * 9.0;
        if (this.trickName === 'zoomies') this.bodyGroup.position.x = Math.sin(this.time * 12) * 0.32;
      } else if (this.trickName === 'rollover' || this.trickName === 'flip') {
        this.bodyGroup.rotation.z += dt * 7.5;
      } else if (this.trickName === 'hover' || this.trickName === 'glow') {
        this.bodyGroup.position.y = 0.55 + Math.sin(this.time * 5) * 0.14;
      } else if (this.trickName === 'nap' || this.trickName === 'sit') {
        this.bodyGroup.rotation.x = this.trickName === 'nap' ? 0.26 : -0.15;
        this.bodyGroup.position.y = -0.04;
      } else if (this.trickName === 'boop' || this.trickName === 'sniff') {
        this.bodyGroup.rotation.x = Math.sin(this.time * 16) * 0.24;
      } else if (this.trickName === 'dance' || this.trickName === 'crown_pet') {
        this.bodyGroup.rotation.z = Math.sin(this.time * 10) * 0.22;
        this.bodyGroup.position.y = Math.abs(Math.sin(this.time * 10)) * 0.26;
      } else {
        this.bodyGroup.position.y = Math.abs(Math.sin(this.time * 12)) * 0.35;
      }
      if (this.trickTimer <= 0) {
        this.bodyGroup.rotation.set(0, 0, 0);
        this.bodyGroup.position.x = 0;
        this.trickName = null;
      }
    }
  }

  dispose() {
    this.scene.remove(this.root);
  }
}
