import * as THREE from 'three';
import { C, release, releaseKit, ring } from './kit';
import { Villager, VillagerInfo } from './villager';
import { buildWorld, ClassTree, doorstep, PlaceId, PLACES, TREE_RADIUS, WORLD_RADIUS } from './world';

interface PlazaOptions {
  container: HTMLElement;
  /** Speech bubble element, moved by the scene every frame. */
  bubble: HTMLElement;
  calm: boolean;
  onNear: (place: PlaceId | null) => void;
  onEnter: (place: PlaceId) => void;
  onFirstMove: () => void;
}

interface Wanderer {
  v: Villager;
  wait: number;
  target: { x: number; z: number } | null;
}

export interface Plaza {
  setPeople: (me: VillagerInfo, others: VillagerInfo[]) => void;
  setGrowth: (level: number, progress: number) => void;
  dispose: () => void;
}

const OBSTACLES = [{ x: 0, z: 0, radius: TREE_RADIUS }, ...PLACES];
const WALK_SPEED = 6.2;
const STROLL_SPEED = 1.5;
const BODY = 0.5;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** Walk one step toward a direction, sliding around buildings instead of stopping at them. */
const step = (pos: THREE.Vector3, dx: number, dz: number, distance: number) => {
  for (const o of OBSTACLES) {
    const ox = o.x - pos.x;
    const oz = o.z - pos.z;
    const away = Math.hypot(ox, oz);
    if (away > o.radius + BODY + 0.35) continue;
    const toward = (dx * ox + dz * oz) / away;
    if (toward <= 0) continue;
    const side = dx * oz - dz * ox > 0 ? 1 : -1;
    dx = (side * oz) / away;
    dz = (-side * ox) / away;
  }
  pos.x += dx * distance;
  pos.z += dz * distance;
  for (const o of OBSTACLES) {
    const ox = pos.x - o.x;
    const oz = pos.z - o.z;
    const away = Math.hypot(ox, oz) || 0.001;
    const min = o.radius + BODY;
    if (away < min) {
      pos.x = o.x + (ox / away) * min;
      pos.z = o.z + (oz / away) * min;
    }
  }
  const r = Math.hypot(pos.x, pos.z);
  if (r > WORLD_RADIUS) {
    pos.x *= WORLD_RADIUS / r;
    pos.z *= WORLD_RADIUS / r;
  }
};

const freeSpot = () => {
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3.8 + Math.random() * 8.5;
    const p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
    if (OBSTACLES.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > o.radius + 1)) return p;
  }
  return { x: 0, z: 8 };
};

export const createPlaza = ({ container, bubble, calm, onNear, onEnter, onFirstMove }: PlazaOptions): Plaza => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;outline:none';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '마을 광장. 방향키로 걷고, 건물 앞에서 엔터를 누르면 들어갑니다.');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.sky);
  scene.fog = new THREE.Fog(C.sky, 42, 78);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 120);

  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B7CF8E', 2.1));
  const sun = new THREE.DirectionalLight('#FFF0D2', 2.3);
  sun.position.set(-13, 24, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 65 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  const buildings = buildWorld(scene);
  const tree = new ClassTree(scene);

  const marker = new THREE.Mesh(ring(0.2), new THREE.MeshBasicMaterial({ color: C.white, transparent: true }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  let me: Villager | null = null;
  let meKey = '';
  let crowd: Wanderer[] = [];
  let goal: { x: number; z: number; enter?: PlaceId } | null = null;
  let stuck = 0;
  let near: PlaceId | null = null;
  let moved = false;
  const held = new Set<string>();
  const look = new THREE.Vector3();

  const keyOf = (i: VillagerInfo) => `${i.id}|${i.name}|${i.hasRole}|${i.line}`;
  const drop = (v: Villager) => {
    release(v.root);
    scene.remove(v.root);
  };

  const setPeople: Plaza['setPeople'] = (myInfo, others) => {
    if (meKey !== keyOf(myInfo)) {
      const at = me?.root.position.clone() ?? new THREE.Vector3(0, 0, 6.4);
      if (me) drop(me);
      me = new Villager(myInfo, true);
      me.root.position.copy(at);
      scene.add(me.root);
      meKey = keyOf(myInfo);
    }
    // Points change often; only rebuild villagers whose looks or words changed.
    const before = new Map(crowd.map((w) => [keyOf(w.v.info), w]));
    crowd = others.map((info) => {
      const kept = before.get(keyOf(info));
      if (kept) {
        before.delete(keyOf(info));
        return kept;
      }
      const v = new Villager(info, false);
      const p = freeSpot();
      v.root.position.set(p.x, 0, p.z);
      v.root.rotation.y = Math.random() * 1.6 - 0.8;
      scene.add(v.root);
      return { v, wait: Math.random() * 4, target: null };
    });
    before.forEach((w) => drop(w.v));
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  // --- input ---
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const aim = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1),
      camera,
    );
  };
  const placeUnderPointer = (): PlaceId | null => {
    const hit = raycaster.intersectObjects(buildings, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.place) o = o.parent;
    return o ? (o.userData.place as PlaceId) : null;
  };
  const firstMove = () => {
    if (!moved) {
      moved = true;
      onFirstMove();
    }
  };
  const goTo = (g: NonNullable<typeof goal>) => {
    goal = g;
    stuck = 0;
    marker.position.set(g.x, 0.14, g.z);
    marker.visible = true;
    firstMove();
  };
  const onClick = (e: MouseEvent) => {
    aim(e);
    if (me && raycaster.intersectObject(me.root, true).some((h) => (h.object as THREE.Mesh).isMesh)) {
      me.jump();
      return;
    }
    const id = placeUnderPointer();
    if (id) {
      goTo({ ...doorstep(PLACES.find((p) => p.id === id)!), enter: id });
      return;
    }
    const p = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (!p) return;
    const r = Math.hypot(p.x, p.z);
    if (r > WORLD_RADIUS) p.multiplyScalar(WORLD_RADIUS / r);
    // A tap on the tree or a wall means "right next to it".
    for (const o of OBSTACLES) {
      const away = Math.hypot(p.x - o.x, p.z - o.z) || 0.001;
      const min = o.radius + BODY + 0.1;
      if (away < min) p.set(o.x + ((p.x - o.x) / away) * min, 0, o.z + ((p.z - o.z) / away) * min);
    }
    goTo({ x: p.x, z: p.z });
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    aim(e);
    canvas.style.cursor = placeUnderPointer() ? 'pointer' : 'default';
  };
  // Walking keys work anywhere on the page unless someone is typing or using a control.
  const busy = (t: EventTarget | null) =>
    t instanceof HTMLElement && t !== canvas && Boolean(t.closest('input, textarea, select, button, a, [role="dialog"], .fixed'));
  const onKeyDown = (e: KeyboardEvent) => {
    if (document.querySelector('.fixed.inset-0')) return; // a dialog is open
    if (busy(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEYS[e.code]) {
      held.add(e.code);
      goal = null;
      marker.visible = false;
      firstMove();
      e.preventDefault();
    } else if (e.code === 'Space') {
      me?.jump();
      e.preventDefault();
    } else if (e.code === 'Enter' && near) {
      onEnter(near);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => held.delete(e.code);
  const letGo = () => held.clear();
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('pointermove', onMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', letGo);

  // --- loop ---
  const updateMe = (dt: number) => {
    if (!me) return;
    const pos = me.root.position;
    let dx = 0;
    let dz = 0;
    held.forEach((k) => {
      dx += KEYS[k][0];
      dz += KEYS[k][1];
    });
    if (!dx && !dz && goal) {
      dx = goal.x - pos.x;
      dz = goal.z - pos.z;
      const left = Math.hypot(dx, dz);
      if (left < 0.18 || stuck > 0.7) {
        const { enter } = goal;
        goal = null;
        marker.visible = false;
        dx = dz = 0;
        if (enter) onEnter(enter);
      }
    }
    const length = Math.hypot(dx, dz);
    if (length > 0.001) {
      const before = { x: pos.x, z: pos.z };
      const distance = goal ? Math.min(WALK_SPEED * dt, length) : WALK_SPEED * dt;
      step(pos, dx / length, dz / length, distance);
      const went = Math.hypot(pos.x - before.x, pos.z - before.z);
      stuck = went < distance * 0.25 ? stuck + dt : 0;
      me.speed = WALK_SPEED;
      if (went > 0.001) me.face(pos.x + (pos.x - before.x) * 50, pos.z + (pos.z - before.z) * 50, dt);
    } else {
      me.speed = 0;
    }

    const here = PLACES.find((p) => {
      const d = doorstep(p);
      return Math.hypot(d.x - pos.x, d.z - pos.z) < 2.1;
    });
    if ((here?.id ?? null) !== near) {
      near = here?.id ?? null;
      onNear(near);
    }
  };

  const updateCrowd = (dt: number) => {
    let closest: Villager | null = null;
    let closestDistance = 2.3;
    for (const w of crowd) {
      const p = w.v.root.position;
      const toMe = me ? Math.hypot(me.root.position.x - p.x, me.root.position.z - p.z) : 99;
      if (toMe < closestDistance) {
        closest = w.v;
        closestDistance = toMe;
      }
      w.v.speed = 0;
      if (toMe < 2.3 && me) {
        w.v.face(me.root.position.x, me.root.position.z, dt);
        w.wait = Math.max(w.wait, 1);
      } else if (w.wait > 0) {
        w.wait -= dt;
      } else if (!calm) {
        w.target ??= freeSpot();
        const dx = w.target.x - p.x;
        const dz = w.target.z - p.z;
        const left = Math.hypot(dx, dz);
        const before = { x: p.x, z: p.z };
        step(p, dx / left, dz / left, Math.min(left, STROLL_SPEED * dt));
        w.v.speed = STROLL_SPEED;
        w.v.face(p.x + (p.x - before.x) * 100, p.z + (p.z - before.z) * 100, dt);
        // Now and then give up on a far spot, like anyone out for a stroll.
        if (left < 0.4 || Math.random() < dt * 0.06) {
          w.target = null;
          w.wait = 1.5 + Math.random() * 5;
        }
      }
    }

    // Give each other room so nobody stands inside a friend.
    for (let i = 0; i < crowd.length; i++) {
      const p = crowd[i].v.root.position;
      for (let j = i + 1; j <= crowd.length; j++) {
        const other = j < crowd.length ? crowd[j].v : me;
        if (!other) continue;
        const q = other.root.position;
        const dx = p.x - q.x;
        const dz = p.z - q.z;
        const away = Math.hypot(dx, dz) || 0.001;
        const room = 1.35;
        if (away >= room) continue;
        const push = (room - away) * Math.min(1, dt * 6);
        // The player is never pushed; neighbours step aside.
        step(p, dx / away, dz / away, other === me ? push : push / 2);
        if (other !== me) step(q, -dx / away, -dz / away, push / 2);
      }
    }

    if (closest) {
      const head = closest.root.position.clone().setY(3.2).project(camera);
      if (bubble.dataset.who !== closest.info.id) {
        bubble.dataset.who = closest.info.id;
        bubble.textContent = closest.info.line;
        if (!calm) closest.jump();
      }
      bubble.style.opacity = '1';
      bubble.style.transform = `translate(${((head.x + 1) / 2) * container.clientWidth}px, ${((1 - head.y) / 2) * container.clientHeight}px) translate(-50%, -100%)`;
    } else {
      bubble.style.opacity = '0';
      delete bubble.dataset.who;
    }
  };

  const followCamera = (dt: number) => {
    if (!me) return;
    const p = me.root.position;
    const k = calm || look.lengthSq() === 0 ? 1 : 1 - Math.exp(-dt * 4.5);
    look.lerp(new THREE.Vector3(p.x * 0.8, 1.3, p.z * 0.82 - 2.2), k);
    // Narrow screens step back so the plaza still fits.
    const far = camera.aspect < 1 ? 1.45 : camera.aspect < 1.5 ? 1.15 : 1;
    camera.position.set(look.x, look.y + 13.5 * far, look.z + 18.5 * far);
    camera.lookAt(look);
  };

  // Old classroom PCs: if the first seconds are slow, trade shadows and sharpness for smooth walking.
  let frames = 0;
  let slowTime = 0;
  let simplified = false;
  const keepSmooth = (dt: number) => {
    if (simplified || ++frames < 20) return;
    slowTime += dt;
    if (frames === 80) {
      if (slowTime / 60 > 1 / 26) {
        simplified = true;
        renderer.setPixelRatio(1);
        sun.castShadow = false;
        resize();
      }
      frames = 20;
      slowTime = 0;
    }
  };

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    const time = clock.elapsedTime;
    if (raw < 0.5) keepSmooth(raw);
    updateMe(dt);
    followCamera(dt);
    camera.updateMatrixWorld();
    updateCrowd(dt);
    me?.animate(dt, time);
    crowd.forEach((w) => w.v.animate(dt, time));
    if (marker.visible) marker.scale.setScalar(0.42 + (calm ? 0 : Math.sin(time * 6) * 0.05));
    renderer.render(scene, camera);
  });

  return {
    setPeople,
    setGrowth: (level, progress) => tree.set(level, progress),
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', letGo);
      release(scene);
      releaseKit();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
};
