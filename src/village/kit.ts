import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Shared colours, materials and shapes. Everything is cached so 30+ villagers stay cheap to draw.
export const C = {
  sky: '#BFE4F2',
  grass: '#8ECF6A',
  grassDeep: '#6FB850',
  leaf: '#5DA847',
  leafDeep: '#3F8A45',
  stone: '#EADCC3',
  stoneDeep: '#D5C1A0',
  wall: '#FFF5E1',
  wood: '#A9714B',
  woodDeep: '#7A4C33',
  ink: '#4A2F27',
  tomato: '#E5533D',
  persimmon: '#EE7B2D',
  pumpkin: '#F2A324',
  roofBlue: '#3F7FC4',
  teal: '#2BA39A',
  plum: '#8564B4',
  glass: '#9ED8EA',
  blossom: '#FF9FB2',
  white: '#FFFFFF',
} as const;

const materials = new Map<string, THREE.MeshLambertMaterial>();
export const mat = (color: string) => {
  let m = materials.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    materials.set(color, m);
  }
  return m;
};

const geometries = new Map<string, THREE.BufferGeometry>();
const cached = <T extends THREE.BufferGeometry>(key: string, make: () => T) => {
  let g = geometries.get(key);
  if (!g) {
    g = make();
    geometries.set(key, g);
  }
  return g;
};

export const ball = () => cached('ball', () => new THREE.SphereGeometry(1, 22, 16));
export const dome = () => cached('dome', () => new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));
export const tube = (top = 1, bottom = 1, sides = 20) =>
  cached(`tube${top}/${bottom}/${sides}`, () => new THREE.CylinderGeometry(top, bottom, 1, sides));
export const cone = (sides = 24) => cached(`cone${sides}`, () => new THREE.ConeGeometry(1, 1, sides));
export const pill = () => cached('pill', () => new THREE.CapsuleGeometry(0.5, 1, 6, 14));
export const ring = (thickness = 0.2) => cached(`ring${thickness}`, () => new THREE.TorusGeometry(1, thickness, 10, 28));
export const box = (w: number, h: number, d: number, r = 0.15) =>
  cached(`box${w}/${h}/${d}/${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r));

type V3 = [number, number, number];

/** Add a mesh to a parent: shape, colour, position, then scale and rotation when needed. */
export const put = (
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  color: string,
  position: V3 = [0, 0, 0],
  scale: V3 | number = 1,
  rotation: V3 = [0, 0, 0],
) => {
  const mesh = new THREE.Mesh(geometry, mat(color));
  mesh.position.set(...position);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

export const group = (parent: THREE.Object3D, position: V3 = [0, 0, 0], rotationY = 0) => {
  const g = new THREE.Group();
  g.position.set(...position);
  g.rotation.y = rotationY;
  parent.add(g);
  return g;
};

const DISPLAY_FONT = "'Jua', 'Malgun Gothic', sans-serif";

/** Draw text on a canvas texture; redraws once the village font has arrived. */
const textTexture = (text: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const render = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    draw(ctx);
    texture.needsUpdate = true;
  };
  render();
  document.fonts?.load(`64px Jua`, text).then(render, () => {});
  return texture;
};

const fitFont = (ctx: CanvasRenderingContext2D, text: string, size: number, maxWidth: number) => {
  do {
    ctx.font = `${size}px ${DISPLAY_FONT}`;
    size -= 2;
  } while (ctx.measureText(text).width > maxWidth && size > 16);
};

/** Wooden shop sign. */
export const sign = (parent: THREE.Object3D, text: string, position: V3, width = 3.2) => {
  const g = group(parent, position);
  put(g, box(width, 0.86, 0.2, 0.1), C.woodDeep);
  const texture = textTexture(text, 640, 160, (ctx) => {
    ctx.fillStyle = '#FFF5E1';
    fitFont(ctx, text, 112, 590);
    ctx.fillText(text, 320, 86);
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.2, (width - 0.2) / 4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  face.position.z = 0.11;
  g.add(face);
  return g;
};

/** Floating name tag that always faces the camera. */
export const nameTag = (text: string, mine: boolean) => {
  const texture = textTexture(text, 320, 80, (ctx) => {
    fitFont(ctx, text, 46, 270);
    const w = Math.min(310, ctx.measureText(text).width + 46);
    ctx.fillStyle = mine ? '#F2A324' : '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect((320 - w) / 2, 8, w, 64, 32);
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.fillText(text, 160, 43);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  sprite.scale.set(2.3, 0.575, 1);
  return sprite;
};

/** Let go of every cached shape and material so a closed plaza's renderer can be collected. */
export const releaseKit = () => {
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  geometries.clear();
  materials.clear();
};

/** Free textures and one-off shapes; cached materials and shapes stay in use by others. */
export const release = (root: THREE.Object3D) => {
  const keptGeometry = new Set(geometries.values());
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !keptGeometry.has(mesh.geometry)) mesh.geometry.dispose();
    const m = mesh.material as (THREE.Material & { map?: THREE.Texture | null }) | undefined;
    if (m && !Array.isArray(m) && !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial) {
      m.map?.dispose();
      m.dispose();
    }
  });
};
