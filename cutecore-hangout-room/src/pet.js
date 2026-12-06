import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';

export const PET_OPTIONS = {
  species: [
    { id: 'none', label: 'No Pet' },
    { id: 'bunny', label: 'Bunny' },
    { id: 'kitty', label: 'Kitty' },
    { id: 'puppy', label: 'Puppy' },
    { id: 'bear', label: 'Teddy Bear' },
    { id: 'duck', label: 'Duckling' },
  ],
  colors: [
    { id: 'babypink', label: 'Baby Pink', color: '#ffc2df' },
    { id: 'white', label: 'Snow White', color: '#fff7fb' },
    { id: 'lavender', label: 'Lavender', color: '#d4bcff' },
    { id: 'cream', label: 'Cream', color: '#ffe5bd' },
    { id: 'bubblegum', label: 'Bubblegum', color: '#ff8ec7' },
  ],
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
  const tw = Math.min(230, Math.max(80, ctx.measureText(name).width + 28));
  ctx.fillStyle = 'rgba(255, 142, 199, 0.86)';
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
      species: 'bunny',
      color: '#ffc2df',
      name: 'Mochi',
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
    this.root.scale.setScalar(this.scaleMode);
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

    if (!this.state.species || this.state.species === 'none') {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;

    const mainMat = this._mat(this.state.color, 0.58);
    const whiteMat = this._mat('#ffffff', 0.52);
    const pinkAccent = this._mat('#ff77b7', 0.44);
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#1b1018', roughness: 0.04, clearcoat: 1.0, envMapIntensity: 1.5 });
    const goldMat = pbrMat('metal', '#ffd875', { roughness: 0.2, metalness: 0.85, repX: 1, repY: 1 });

    const g = new THREE.Group();
    this.root.add(g);
    this.bodyGroup = g;

    // Chubby rounded body
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(0.36, 0.28, 0.44, 4, 0.11),
      mainMat
    );
    body.position.set(0, 0.22, 0);
    body.castShadow = true;
    g.add(body);

    // Cute rounded head
    const head = new THREE.Mesh(
      new RoundedBoxGeometry(0.34, 0.30, 0.32, 4, 0.12),
      mainMat
    );
    head.position.set(0, 0.43, 0.14);
    head.castShadow = true;
    g.add(head);

    // Rosy cheeks + eyes
    [-0.08, 0.08].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
      eye.position.set(ex, 0.45, 0.30);
      g.add(eye);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), pinkAccent);
      cheek.scale.set(1.2, 0.7, 0.4);
      cheek.position.set(ex * 1.45, 0.40, 0.295);
      g.add(cheek);
    });

    // Little paws
    [
      [-0.1, -0.12],
      [0.1, -0.12],
      [-0.1, 0.12],
      [0.1, 0.12],
    ].forEach(([px, pz]) => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), whiteMat);
      paw.position.set(px, 0.06, pz);
      paw.castShadow = true;
      g.add(paw);
    });

    // Species-specific ears, nose/beak, tail
    const sp = this.state.species;
    if (sp === 'bunny') {
      [-0.09, 0.09].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 8), mainMat);
        ear.position.set(ex, 0.68, 0.11);
        ear.rotation.z = i === 0 ? 0.16 : -0.16;
        ear.castShadow = true;
        g.add(ear);
      });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkAccent);
      nose.position.set(0, 0.41, 0.31);
      g.add(nose);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), whiteMat);
      tail.position.set(0, 0.23, -0.25);
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'kitty') {
      [-0.11, 0.11].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), mainMat);
        ear.position.set(ex, 0.62, 0.14);
        ear.rotation.y = Math.PI / 4;
        g.add(ear);
      });
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), goldMat);
      bell.position.set(0, 0.28, 0.24);
      g.add(bell);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22, 6, 8), mainMat);
      tail.position.set(0, 0.30, -0.26);
      tail.rotation.x = -0.7;
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'puppy') {
      [-0.18, 0.18].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 8), pinkAccent);
        ear.position.set(ex, 0.43, 0.13);
        ear.rotation.z = i === 0 ? 0.25 : -0.25;
        g.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteMat);
      snout.scale.set(1.2, 0.85, 0.9);
      snout.position.set(0, 0.39, 0.30);
      g.add(snout);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 6, 8), mainMat);
      tail.position.set(0, 0.28, -0.24);
      tail.rotation.x = -0.8;
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'bear') {
      [-0.13, 0.13].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mainMat);
        ear.position.set(ex, 0.59, 0.14);
        g.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteMat);
      snout.position.set(0, 0.39, 0.30);
      g.add(snout);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mainMat);
      tail.position.set(0, 0.20, -0.24);
      g.add(tail);
      this.tailMesh = tail;
    } else if (sp === 'duck') {
      const beak = new THREE.Mesh(
        new RoundedBoxGeometry(0.12, 0.045, 0.09, 2, 0.02),
        this._mat('#ff9d5c', 0.3)
      );
      beak.position.set(0, 0.39, 0.33);
      g.add(beak);
      [-0.20, 0.20].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mainMat);
        wing.scale.set(0.5, 0.8, 1.4);
        wing.position.set(wx, 0.23, 0);
        g.add(wing);
      });
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 6), mainMat);
      tail.rotation.x = -Math.PI / 3;
      tail.position.set(0, 0.25, -0.24);
      g.add(tail);
      this.tailMesh = tail;
    }

    // Floating mini name tag
    const tagMat = new THREE.SpriteMaterial({
      map: createPetTagTexture(this.state.name || 'Mochi'),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const tag = new THREE.Sprite(tagMat);
    tag.position.set(0, 0.92, 0);
    tag.scale.set(1.15, 0.3, 1);
    this.root.add(tag);
    this.tagSprite = tag;
  }

  update(dt, ownerPos, ownerYaw) {
    if (!this.root.visible) return;
    this.time += dt;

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

      // Cute hopping bounce while following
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

    if (this._rainbowActive && this.bodyGroup) {
      const hue = (this.time * 0.25) % 1;
      const bodyMesh = this.bodyGroup.children[0];
      if (bodyMesh && bodyMesh.material && bodyMesh.material.color) {
        bodyMesh.material.color.setHSL(hue, 0.72, 0.72);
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
