import * as THREE from 'three';
import { C, ball, box, cone, dome, group, pill, put, release, ring, sign, tube } from './kit';

export type PlaceId = 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests';

export interface Place {
  id: PlaceId;
  name: string;
  x: number;
  z: number;
  /** Radius nobody can walk into. */
  radius: number;
}

export const PLACES: Place[] = [
  { id: 'dashboard', name: '우리 반 교실', x: 0, z: -13, radius: 4.1 },
  { id: 'jobs', name: '1인 1역 게시판', x: -11.5, z: -6.8, radius: 3 },
  { id: 'quests', name: '오늘의 미션실', x: 11.5, z: -6.8, radius: 3 },
  { id: 'economy', name: '학급 매점', x: -12.5, z: 4.2, radius: 3 },
  { id: 'laws', name: '학급 회의실', x: 12.5, z: 4.2, radius: 3 },
];

export const TREE_RADIUS = 2.5;
export const WORLD_RADIUS = 18;

/** Doors look at the middle of the plaza, turned a little toward the viewer. */
const facing = (p: { x: number; z: number }) => Math.atan2(-p.x, 9 - p.z);

/** Spot in front of a door where a visitor stops. */
export const doorstep = (p: Place) => {
  const a = facing(p);
  const d = p.radius + 0.75;
  return { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d };
};

const windowPane = (parent: THREE.Object3D, x: number, y: number, z: number, w = 0.85, h = 0.95) => {
  put(parent, box(w + 0.2, h + 0.2, 0.14, 0.06), C.wood, [x, y, z]);
  put(parent, box(w, h, 0.16, 0.06), C.glass, [x, y, z + 0.02]);
  put(parent, box(0.07, h, 0.18, 0.02), C.wood, [x, y, z + 0.03]);
};

const door = (parent: THREE.Object3D, z: number, color: string, x = 0) => {
  put(parent, box(1.3, 1.75, 0.18, 0.08), C.woodDeep, [x, 0.85, z]);
  put(parent, box(1.05, 1.6, 0.22, 0.08), color, [x, 0.8, z + 0.03]);
  put(parent, ball(), C.pumpkin, [x + 0.35, 0.8, z + 0.17], 0.07);
  put(parent, box(1.7, 0.14, 0.7, 0.06), C.stoneDeep, [x, 0.06, z + 0.4]);
};

const gable = (parent: THREE.Object3D, w: number, h: number, depth: number, color: string, y: number) => {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, bevelSegments: 4,
  });
  geometry.translate(0, 0, -depth / 2);
  return put(parent, geometry, color, [0, y, 0]);
};

const bush = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
  put(parent, ball(), C.leaf, [x, 0.28 * s, z], [0.55 * s, 0.45 * s, 0.5 * s]);
  put(parent, ball(), C.leafDeep, [x + 0.42 * s, 0.2 * s, z + 0.1], [0.36 * s, 0.32 * s, 0.36 * s]);
};

const builders: Record<PlaceId, (g: THREE.Group, name: string) => void> = {
  // School house with a clock tower.
  dashboard: (g, name) => {
    put(g, box(6.8, 2.9, 3.6, 0.25), C.wall, [0, 1.45, 0]);
    put(g, box(7, 0.5, 3.8, 0.15), C.stoneDeep, [0, 0.22, 0]);
    const roof = gable(g, 4, 1.7, 6.8, C.tomato, 2.9);
    roof.rotation.y = Math.PI / 2;
    put(g, box(2.1, 4.9, 2, 0.22), C.wall, [0, 2.45, 1.1]);
    put(g, cone(4), C.tomato, [0, 5.75, 1.1], [1.95, 1.9, 1.95], [0, Math.PI / 4, 0]);
    put(g, ball(), C.pumpkin, [0, 6.8, 1.1], 0.2);
    put(g, tube(), C.woodDeep, [0, 4.25, 2.1], [0.56, 0.14, 0.56], [Math.PI / 2, 0, 0]);
    put(g, tube(), C.white, [0, 4.25, 2.14], [0.46, 0.16, 0.46], [Math.PI / 2, 0, 0]);
    put(g, box(0.07, 0.34, 0.05, 0.02), C.ink, [0, 4.38, 2.25]);
    put(g, box(0.26, 0.07, 0.05, 0.02), C.ink, [0.1, 4.25, 2.25]);
    door(g, 2.1, C.roofBlue);
    for (const x of [-2.4, 2.4]) windowPane(g, x, 1.55, 1.8, 1.2, 1.05);
    sign(g, name, [0, 2.75, 2.28], 3.5);
    for (const x of [-3.1, -1.75, 1.75, 3.1]) bush(g, x, 2.25, 0.85);
  },
  // Craft hut with a notice board full of role cards.
  jobs: (g, name) => {
    put(g, box(4.4, 2.5, 3, 0.25), C.wall, [0, 1.25, -0.2]);
    gable(g, 4.9, 1.9, 3.2, C.roofBlue, 2.5).position.z = -0.2;
    put(g, box(0.6, 1.3, 0.6, 0.1), C.stoneDeep, [1.3, 3.9, -0.7]);
    door(g, 1.3, C.persimmon, -1.15);
    put(g, box(1.9, 1.35, 0.16, 0.08), C.wood, [0.95, 1.35, 1.38]);
    const notes = [C.white, C.blossom, C.pumpkin, '#BFE3A8', C.white, C.glass];
    notes.forEach((color, i) =>
      put(g, box(0.4, 0.45, 0.05, 0.02), color, [0.4 + (i % 3) * 0.55, 1.65 - Math.floor(i / 3) * 0.6, 1.49], 1, [0, 0, (i % 2 ? 1 : -1) * 0.07]),
    );
    sign(g, name, [0, 2.72, 1.7], 3.5);
    bush(g, 2.3, 1.5);
  },
  // Market stall with a striped awning and fruit crates.
  economy: (g, name) => {
    put(g, box(4.6, 2.7, 2.6, 0.25), C.wall, [0, 1.35, -0.6]);
    put(g, dome(), C.pumpkin, [0, 2.6, -0.6], [2.75, 1.5, 1.8]);
    put(g, box(4.2, 0.95, 0.7, 0.12), C.wood, [0, 0.48, 1.1]);
    put(g, box(4.5, 0.16, 0.95, 0.07), C.woodDeep, [0, 1, 1.1]);
    for (let i = 0; i < 8; i++) {
      put(g, box(0.6, 0.13, 1.55, 0.06), i % 2 ? C.white : C.tomato, [-2.1 + i * 0.6, 2.3, 1.25], 1, [0.42, 0, 0]);
    }
    for (const x of [-2.2, 2.2]) put(g, tube(), C.woodDeep, [x, 1, 1.85], [0.08, 2.1, 0.08]);
    for (const [x, color] of [[-1.35, C.persimmon], [0, C.leaf], [1.35, C.tomato]] as const) {
      put(g, box(1.05, 0.28, 0.62, 0.05), C.wood, [x, 1.2, 1.1]);
      for (let i = 0; i < 6; i++) put(g, ball(), color, [x - 0.3 + (i % 3) * 0.3, 1.4, 0.98 + Math.floor(i / 3) * 0.25], 0.17);
    }
    sign(g, name, [0, 3.05, 1.2], 3.1);
  },
  // Round hall: everyone sits in a circle, so nobody sits at the head.
  laws: (g, name) => {
    put(g, tube(), C.stoneDeep, [0, 0.15, 0], [2.75, 0.3, 2.75]);
    put(g, tube(), C.wall, [0, 1.5, 0], [2.3, 2.6, 2.3]);
    put(g, cone(28), C.plum, [0, 3.75, 0], [2.95, 2, 2.95]);
    put(g, tube(), C.woodDeep, [0, 5.2, 0], [0.05, 1.3, 0.05]);
    put(g, box(0.95, 0.55, 0.06, 0.02), C.pumpkin, [0.5, 5.5, 0]);
    for (const a of [-0.85, -0.42, 0.42, 0.85]) {
      put(g, tube(), C.white, [Math.sin(a) * 2.5, 1.5, Math.cos(a) * 2.5], [0.16, 2.4, 0.16]);
    }
    door(g, 2.2, C.teal);
    sign(g, name, [0, 2.65, 2.75], 3.2);
    bush(g, -2.6, 1.5);
    bush(g, 2.4, 1.6, 0.9);
  },
  // Mission post: a star on the roof and a letter box outside.
  quests: (g, name) => {
    put(g, box(4.2, 2.5, 3, 0.4), C.wall, [0, 1.25, -0.2]);
    put(g, dome(), C.teal, [0, 2.4, -0.2], [2.6, 1.9, 2]);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.36 : 0.78;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    star.closePath();
    const starShape = new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3 });
    put(g, starShape, C.pumpkin, [0, 4.85, -0.2]);
    door(g, 1.3, C.tomato);
    for (const x of [-1.45, 1.45]) {
      put(g, tube(), C.wood, [x, 1.45, 1.28], [0.5, 0.14, 0.5], [Math.PI / 2, 0, 0]);
      put(g, tube(), C.glass, [x, 1.45, 1.31], [0.38, 0.16, 0.38], [Math.PI / 2, 0, 0]);
    }
    sign(g, name, [0, 2.65, 1.7], 3.4);
    put(g, tube(), C.woodDeep, [-2.4, 0.5, 1.7], [0.09, 1, 0.09]);
    put(g, box(0.62, 0.55, 0.75, 0.2), C.tomato, [-2.4, 1.2, 1.7]);
    put(g, box(0.36, 0.06, 0.05, 0.02), C.ink, [-2.4, 1.28, 2.08]);
  },
};

const roundTree = (parent: THREE.Object3D, x: number, z: number, s: number, deep: boolean) => {
  const g = group(parent, [x, 0, z]);
  g.scale.setScalar(s);
  put(g, tube(0.8, 1, 10), C.woodDeep, [0, 0.6, 0], [0.22, 1.3, 0.22]);
  const color = deep ? C.leafDeep : C.leaf;
  put(g, ball(), color, [0, 2, 0], [1.15, 1.2, 1.15]);
  put(g, ball(), color, [0.55, 1.6, 0.35], 0.72);
};

/** Ground, paving, buildings and the woods around them. Returns the clickable building groups. */
export const buildWorld = (scene: THREE.Scene) => {
  const ground = put(scene, tube(1, 1, 64), C.grass, [0, -0.5, 0], [60, 1, 60]);
  ground.castShadow = false;

  // Hand-laid paving: rings of slightly uneven stones around the tree, plus a path to every door.
  const stones: { x: number; z: number; s: number; r: number }[] = [];
  const jitter = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;
  for (let ringIndex = 0; ringIndex < 6; ringIndex++) {
    const r = 3.1 + ringIndex * 0.98;
    const count = Math.round((Math.PI * 2 * r) / 1.04);
    for (let i = 0; i < count; i++) {
      const a = ((i + (ringIndex % 2) / 2) / count) * Math.PI * 2;
      stones.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.94 + jitter(i, ringIndex) * 0.1, r: -a });
    }
  }
  for (const p of PLACES) {
    const end = doorstep(p);
    const length = Math.hypot(end.x, end.z);
    const [ux, uz] = [end.x / length, end.z / length];
    for (let d = 8.6, i = 0; d < length + 0.6; d += 0.98, i++) {
      for (const side of [-0.52, 0.52]) {
        stones.push({ x: ux * d - uz * side, z: uz * d + ux * side, s: 0.94 + jitter(i, side * 9) * 0.1, r: -Math.atan2(uz, ux) });
      }
    }
  }
  const paving = new THREE.InstancedMesh(box(0.94, 0.16, 0.94, 0.07), new THREE.MeshLambertMaterial(), stones.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  stones.forEach((s, i) => {
    dummy.position.set(s.x, 0.01 + jitter(i, 3) * 0.025, s.z);
    dummy.rotation.y = s.r;
    dummy.scale.set(s.s, 1, s.s);
    dummy.updateMatrix();
    paving.setMatrixAt(i, dummy.matrix);
    paving.setColorAt(i, color.set(C.stone).lerp(new THREE.Color(C.stoneDeep), 0.35 + jitter(i, 7) * 0.7));
  });
  paving.receiveShadow = true;
  scene.add(paving);

  const buildings = PLACES.map((p) => {
    const g = group(scene, [p.x, 0, p.z], facing(p));
    builders[p.id](g, p.name);
    g.userData.place = p.id;
    return g;
  });

  // Woods at the back and sides; the front stays open for the viewer.
  for (let i = 0; i < 46; i++) {
    const a = Math.PI * (0.93 + (i / 45) * 1.14);
    const r = 20.5 + ((i * 7) % 5) * 1.7;
    roundTree(scene, Math.cos(a) * r, Math.sin(a) * r, 1.15 + ((i * 3) % 4) * 0.22, i % 3 === 0);
  }
  for (const [x, z, s] of [[-30, -34, 13], [-10, -42, 16], [14, -40, 14], [34, -32, 13]]) {
    const hill = put(scene, dome(), C.grassDeep, [x, -1, z], [s * 1.3, s * 0.62, s]);
    hill.castShadow = false;
  }

  // Benches and lamps on the edge of the paving.
  for (const a of [0.62, 2.52, 3.72, 5.7]) {
    const g = group(scene, [Math.cos(a) * 9.4, 0, Math.sin(a) * 9.4], -a - Math.PI / 2);
    put(g, box(1.9, 0.16, 0.66, 0.07), C.wood, [0, 0.52, 0]);
    put(g, box(1.9, 0.5, 0.14, 0.06), C.wood, [0, 0.95, -0.32]);
    for (const x of [-0.7, 0.7]) put(g, box(0.16, 0.5, 0.55, 0.05), C.woodDeep, [x, 0.25, 0]);
    put(g, tube(), C.woodDeep, [1.5, 1.3, -0.1], [0.07, 2.6, 0.07]);
    put(g, ball(), '#FFE9A8', [1.5, 2.75, -0.1], 0.28);
    put(g, cone(16), C.woodDeep, [1.5, 3.05, -0.1], [0.34, 0.25, 0.34]);
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const r = 10.6 + (i % 7) * 1.05;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    if (PLACES.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + 1)) continue;
    put(scene, ball(), [C.white, C.blossom, C.pumpkin][i % 3], [x, 0.16, z], [0.13, 0.1, 0.13]).castShadow = false;
  }

  return buildings;
};

const FLOWER_COUNT = 12;

/**
 * The class tree. Its size is the growth stage, and the flowers around it are the points
 * gathered toward the next one, so the whole class can read its progress from anywhere.
 */
export class ClassTree {
  readonly root = new THREE.Group();
  private crown = new THREE.Group();
  private key = '';

  constructor(scene: THREE.Scene) {
    put(this.root, tube(), C.stoneDeep, [0, 0.25, 0], [2.45, 0.5, 2.45]);
    put(this.root, ring(0.09), C.stone, [0, 0.52, 0], [2.3, 2.3, 1.6], [Math.PI / 2, 0, 0]);
    put(this.root, tube(), C.woodDeep, [0, 0.49, 0], [2.15, 0.1, 2.15]);
    this.root.add(this.crown);
    scene.add(this.root);
  }

  set(level: number, progress: number) {
    const stage = Math.max(1, Math.min(4, level));
    const open = Math.floor(Math.max(0, Math.min(1, progress)) * FLOWER_COUNT);
    const key = `${stage}/${open}`;
    if (key === this.key) return;
    this.key = key;

    release(this.crown);
    this.crown.clear();
    const g = this.crown;

    for (let i = 0; i < FLOWER_COUNT; i++) {
      const a = (i / FLOWER_COUNT) * Math.PI * 2 + Math.PI / 2;
      const f = group(g, [Math.cos(a) * 1.72, 0.52, Math.sin(a) * 1.72]);
      put(f, tube(), C.leafDeep, [0, 0.16, 0], [0.035, 0.34, 0.035]);
      if (i < open) {
        for (let k = 0; k < 5; k++) {
          const b = (k / 5) * Math.PI * 2;
          put(f, ball(), i % 2 ? C.blossom : C.tomato, [Math.cos(b) * 0.14, 0.4, Math.sin(b) * 0.14], [0.12, 0.08, 0.12]);
        }
        put(f, ball(), C.pumpkin, [0, 0.45, 0], 0.09);
      } else {
        put(f, ball(), C.leaf, [0, 0.37, 0], [0.08, 0.11, 0.08]);
      }
    }

    if (stage === 1) {
      put(g, pill(), C.leafDeep, [0, 1.15, 0], [0.24, 0.7, 0.24]);
      for (const s of [-1, 1]) {
        put(g, ball(), s < 0 ? C.leaf : '#79C458', [s * 0.62, 2.02, 0], [0.74, 0.16, 0.42], [0, 0, s * 0.5]);
      }
      put(g, ball(), '#A5DC79', [0, 2.0, 0.05], [0.17, 0.3, 0.17]);
      return;
    }

    const size = [0, 0, 0.72, 1, 1.22][stage];
    const t = group(g, [0, 0.5, 0]);
    t.scale.setScalar(size);
    put(t, tube(0.62, 1, 14), C.wood, [0, 1.25, 0], [0.55, 2.7, 0.55]);
    const leaves: [number, number, number, number][] = [
      [0, 3.7, 0, 1.5], [-1.15, 3.1, 0.3, 1.05], [1.15, 3.15, 0.2, 1.05], [0.1, 3, 0.95, 0.95], [0, 3.05, -0.95, 1.05],
    ];
    leaves.forEach(([x, y, z, s], i) => put(t, ball(), i % 2 ? C.leafDeep : C.leaf, [x, y, z], s));
    if (stage >= 3) {
      // Persimmons
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        put(t, ball(), C.persimmon, [Math.cos(a) * 1.5, 2.75 + (i % 4) * 0.42, Math.sin(a) * 1.2 + 0.25], 0.21);
      }
    }
    if (stage === 4) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const l = group(t, [Math.cos(a) * 1.75, 2.1, Math.sin(a) * 1.75]);
        put(l, tube(), C.woodDeep, [0, 0.35, 0], [0.02, 0.5, 0.02]);
        const lamp = put(l, ball(), '#FFE08A', [0, 0, 0], [0.2, 0.25, 0.2]);
        lamp.castShadow = false;
      }
      put(t, ball(), C.pumpkin, [0, 5.25, 0], 0.25);
    }
  }
}
