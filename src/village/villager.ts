import * as THREE from 'three';
import { C, ball, box, cone, group, nameTag, pill, put, ring, tube } from './kit';

export interface VillagerInfo {
  id: string;
  name: string;
  /** What the villager says when someone walks up. */
  line: string;
  hasRole: boolean;
  isTeacher?: boolean;
}

const SPECIES = ['bear', 'rabbit', 'chick', 'frog', 'hamster'] as const;
type Species = (typeof SPECIES)[number];

const COATS: Record<Species, { body: string; belly: string; inner: string }[]> = {
  bear: [
    { body: '#B9794E', belly: '#F3DDBF', inner: '#E8B48D' },
    { body: '#F4EDE2', belly: '#FFFFFF', inner: '#F2C4B8' },
  ],
  rabbit: [
    { body: '#FFFFFF', belly: '#FFF1EC', inner: '#FFB3BE' },
    { body: '#C9B8A8', belly: '#F7EEE4', inner: '#F2B5AE' },
  ],
  chick: [
    { body: '#FFD34E', belly: '#FFE993', inner: '#FFD34E' },
    { body: '#FFF3C4', belly: '#FFFFFF', inner: '#FFF3C4' },
  ],
  frog: [
    { body: '#7CC65B', belly: '#E6F5C9', inner: '#7CC65B' },
    { body: '#58B79B', belly: '#DDF4E6', inner: '#58B79B' },
  ],
  hamster: [
    { body: '#F0A94B', belly: '#FFF6E6', inner: '#FFC2B0' },
    { body: '#A8A4B8', belly: '#F6F4FA', inner: '#F0B9C0' },
  ],
};

const SCARVES = [C.tomato, C.roofBlue, C.teal, C.plum, C.pumpkin, C.leafDeep];

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
};

export class Villager {
  readonly root = new THREE.Group();
  readonly info: VillagerInfo;
  speed = 0;
  private readonly inner: THREE.Group;
  private readonly legs: THREE.Object3D[] = [];
  private readonly arms: THREE.Object3D[] = [];
  private stride = 0;
  private hop = 0;
  private readonly seed: number;

  constructor(info: VillagerInfo, mine: boolean) {
    this.info = info;
    // The same student is the same animal on every screen and every day.
    const h = hash(info.id);
    this.seed = h % 100;
    const species: Species = info.isTeacher ? 'bear' : SPECIES[h % SPECIES.length];
    const coat = COATS[species][info.isTeacher ? 0 : (h >>> 4) % 2];
    const scarf = info.isTeacher ? C.tomato : SCARVES[(h >>> 7) % SCARVES.length];

    this.inner = group(this.root);
    this.build(species, coat, scarf);
    if (info.isTeacher) this.root.scale.setScalar(1.18);

    const tag = nameTag(info.name, mine);
    tag.position.y = species === 'rabbit' ? 3.05 : 2.6;
    this.root.add(tag);
  }

  private build(species: Species, coat: { body: string; belly: string; inner: string }, scarf: string) {
    const g = this.inner;

    // Pear-shaped body, oversized head: the silhouette reads from across the plaza.
    put(g, ball(), coat.body, [0, 0.62, 0], [0.5, 0.52, 0.45]);
    put(g, ball(), coat.belly, [0, 0.58, 0.14], [0.36, 0.4, 0.35]);
    put(g, ring(0.28), scarf, [0, 0.98, 0], [0.34, 0.31, 0.5], [Math.PI / 2, 0, 0]);
    put(g, box(0.17, 0.36, 0.08, 0.04), scarf, [0.2, 0.8, 0.4], 1, [-0.25, 0, 0.2]);

    const head = group(g, [0, 1.42, 0.03]);
    put(head, ball(), coat.body, [0, 0, 0], [0.64, 0.55, 0.55]);

    for (const s of [-1, 1]) {
      const eyeX = species === 'frog' ? 0.3 : 0.23;
      const eyeY = species === 'frog' ? 0.46 : 0.05;
      const eyeZ = species === 'frog' ? 0.36 : 0.5;
      if (species === 'frog') {
        put(head, ball(), coat.body, [s * 0.3, 0.42, 0.12], 0.22);
        put(head, ball(), C.white, [s * 0.3, 0.45, 0.2], 0.17);
      }
      put(head, ball(), '#2E1C17', [s * eyeX, eyeY, eyeZ], [0.062, 0.08, 0.04]);
      put(head, ball(), C.white, [s * eyeX + 0.02, eyeY + 0.035, eyeZ + 0.035], 0.02);
      put(head, ball(), '#FF9C8F', [s * 0.4, -0.12, 0.39], [0.1, 0.065, 0.05]);

      const leg = group(g, [s * 0.2, 0.3, 0.02]);
      put(leg, ball(), species === 'chick' ? C.persimmon : coat.body, [0, -0.17, 0.07], [0.16, 0.13, 0.22]);
      this.legs.push(leg);

      const arm = group(g, [s * 0.43, 0.82, 0.04]);
      put(arm, pill(), coat.body, [s * 0.07, -0.17, 0], [0.2, 0.21, 0.2], [0, 0, s * 0.35]);
      this.arms.push(arm);
    }

    if (species === 'bear' || species === 'hamster') {
      for (const s of [-1, 1]) {
        put(head, ball(), coat.body, [s * 0.44, 0.42, 0], [0.2, 0.2, 0.12]);
        put(head, ball(), coat.inner, [s * 0.44, 0.42, 0.07], [0.12, 0.12, 0.08]);
      }
      put(head, ball(), coat.belly, [0, -0.13, 0.43], species === 'bear' ? [0.24, 0.17, 0.17] : [0.34, 0.2, 0.15]);
      put(head, ball(), '#2E1C17', [0, -0.06, 0.6], [0.07, 0.05, 0.035]);
      if (species === 'hamster') put(head, box(0.13, 0.1, 0.04, 0.02), C.white, [0, -0.21, 0.57]);
      put(g, ball(), species === 'bear' ? coat.body : coat.inner, [0, 0.45, -0.46], 0.12);
    }
    if (species === 'rabbit') {
      for (const s of [-1, 1]) {
        const ear = group(head, [s * 0.22, 0.42, -0.04]);
        ear.rotation.z = -s * 0.16;
        put(ear, pill(), coat.body, [0, 0.32, 0], [0.26, 0.42, 0.18]);
        put(ear, pill(), coat.inner, [0, 0.32, 0.06], [0.14, 0.31, 0.1]);
      }
      put(head, ball(), coat.belly, [0, -0.12, 0.45], [0.2, 0.13, 0.12]);
      put(head, ball(), C.blossom, [0, -0.05, 0.57], [0.055, 0.04, 0.03]);
      put(g, ball(), C.white, [0, 0.45, -0.47], 0.17);
    }
    if (species === 'chick') {
      put(head, cone(12), C.persimmon, [0, -0.06, 0.6], [0.12, 0.2, 0.09], [Math.PI / 2, 0, 0]);
      for (const [x, r] of [[-0.08, 0.4], [0.04, -0.2]]) {
        put(head, pill(), coat.body, [x, 0.6, 0], [0.1, 0.14, 0.1], [0, 0, r]);
      }
    }
    if (species === 'frog') {
      put(head, pill(), '#3B6B33', [0, -0.12, 0.53], [0.035, 0.16, 0.03], [0, 0, Math.PI / 2]);
    }

    if (this.info.isTeacher) {
      const crown = group(head, [0, 0.55, 0]);
      put(crown, tube(1, 0.9, 16), C.pumpkin, [0, 0.04, 0], [0.27, 0.16, 0.27]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        put(crown, cone(8), C.pumpkin, [Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22], [0.08, 0.2, 0.08]);
      }
    } else if (this.info.hasRole) {
      // A cap means this student has a class role right now.
      const cap = group(head, [0, species === 'frog' ? 0.5 : 0.4, -0.02]);
      put(cap, ball(), scarf, [0, 0.02, 0], [0.4, 0.24, 0.4]);
      put(cap, box(0.44, 0.06, 0.34, 0.03), scarf, [0, 0.02, 0.43]);
      put(cap, ball(), C.wall, [0, 0.26, 0], 0.06);
    }
  }

  jump() {
    if (this.hop <= 0) this.hop = 1;
  }

  face(x: number, z: number, dt: number) {
    const want = Math.atan2(x - this.root.position.x, z - this.root.position.z);
    const diff = Math.atan2(Math.sin(want - this.root.rotation.y), Math.cos(want - this.root.rotation.y));
    this.root.rotation.y += diff * Math.min(1, dt * 11);
  }

  animate(dt: number, time: number) {
    const walking = Math.min(1, this.speed / 2);
    this.stride += dt * (5 + this.speed * 1.9);
    const swing = Math.sin(this.stride) * walking;
    this.legs[0].rotation.x = swing * 0.9;
    this.legs[1].rotation.x = -swing * 0.9;
    this.arms[0].rotation.x = -swing * 0.8;
    this.arms[1].rotation.x = swing * 0.8;

    // Waddle while walking, breathe while standing.
    this.inner.rotation.z = swing * 0.09;
    const breath = Math.sin(time * 2.2 + this.seed) * 0.018 * (1 - walking);
    this.inner.scale.set(1 - breath, 1 + breath, 1 - breath);
    let y = Math.abs(Math.cos(this.stride)) * 0.1 * walking;
    if (this.hop > 0) {
      this.hop = Math.max(0, this.hop - dt * 1.9);
      y += Math.sin(this.hop * Math.PI) * 1.15;
    }
    this.inner.position.y = y;
  }
}
