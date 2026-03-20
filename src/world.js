import * as THREE from 'three';
import {
  createStaticPlatform,
  createMovingPlatform, updateMovingPlatform,
  createDisappearingPlatform, updateDisappearingPlatform,
  createFallingPlatform, updateFallingPlatform,
  createBouncyPlatform,
  createConveyorPlatform,
} from './platforms.js';
import { createKillBrick } from './hazards.js';
import { createCoin } from './coins.js';
import { createPatroller, createTurret, createChaser, createGhost, createStomper, createVoidWatcher } from './enemies.js';

// Stage data array — index 0 is the lobby, index 1 = Stage 1, etc.
export const stages = [];

const WORLD_THEMES = {
  0: { platColor: 0x5a9a4a, fogDensity: 0 },
  1: { platColor: 0x55bb44, fogDensity: 0 },
  2: { platColor: 0x7a3322, fogDensity: 0.008 },
  3: { platColor: 0x88ccee, fogDensity: 0.005 },
  4: { platColor: 0xd4aa55, fogDensity: 0.004 },
  5: { platColor: 0x221144, fogDensity: 0.006 },
  6: { platColor: 0x334422, fogDensity: 0.012 },
  7: { platColor: 0x882200, fogDensity: 0.008 },
  8: { platColor: 0x110011, fogDensity: 0.010 },
};

// Lobby stage
stages[0] = {
  world: 0, stage: 0,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    // Main floor
    { type: 'static', x: 0, y: 0, z: 0, w: 15, h: 0.5, d: 15 },
    // Shop platform (raised)
    { type: 'static', x: 8, y: 0, z: -8, w: 3, h: 0.5, d: 3 },
    // Stage 1 entry platform
    { type: 'static', x: -8, y: 0, z: -8, w: 3, h: 0.5, d: 3 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 3, y: 1.5, z: 3 },
    { x: -3, y: 1.5, z: 3 },
    { x: 3, y: 1.5, z: -3 },
    { x: -3, y: 1.5, z: -3 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
  // Special markers
  shopPortal: { x: 8, y: 1.5, z: -8 },
  stageEntry: { x: -8, y: 1.5, z: -8 },
};

// World 1, Stage 1 — Grassy Meadow intro
stages[1] = {
  world: 1, stage: 1,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0,   z: 0, w: 6, h: 0.5, d: 4,  color: 0x55bb44 },
    { type: 'static', x: 7,  y: 0,   z: 0, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 13, y: 1,   z: 0, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 19, y: 2,   z: 0, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 25, y: 1,   z: 0, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 31, y: 2,   z: 0, w: 6, h: 0.5, d: 4,  color: 0x66dd55 },
  ],
  hazards: [
    // Red kill floor beneath the jumps
    { type: 'killBrick', x: 16, y: -2, z: 0, w: 30, h: 0.5, d: 6 },
  ],
  enemies: [],
  coins: [
    { x: 7,  y: 1.5, z: 0 },
    { x: 13, y: 2.5, z: 0 },
    { x: 19, y: 3.5, z: 0 },
    { x: 25, y: 2.5, z: 0 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
  decorations: [
    // Grassy ground
    { x: 16, y: -1.5, z: 0,  w: 50, h: 0.5, d: 14, color: 0x4a9e35 },
    // Trees near start
    { x: -4, y: 1.0, z: 3,   w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: -4, y: 2.5, z: 3,   w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    { x: -4, y: 1.0, z: -3,  w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: -4, y: 2.5, z: -3,  w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    // Trees along the path
    { x: 10, y: 1.0, z: 4,   w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: 10, y: 2.5, z: 4,   w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    { x: 22, y: 1.0, z: -4,  w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: 22, y: 2.5, z: -4,  w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    // Goal flag pole
    { x: 31, y: 4.5, z: 0,   w: 0.15, h: 4, d: 0.15, color: 0xdddddd },
    { x: 31.6, y: 5.8, z: 0, w: 1.2,  h: 0.8, d: 0.15, color: 0xff4444 },
  ],
};

// Active stage state
let activeObjects = []; // Three.js objects to remove on stage change

// Auto-scale stage platforms so no consecutive gap exceeds max jump distance (~4.3 units).
// Target max center-to-center = 6.5 units.  Platforms with w/d=3 → edge gap ≤ 3.5 ✓
const MAX_CENTER_DIST = 6.5;

function autoScaleStage(data) {
  const plats = data.platforms;
  let maxDist = 0;
  for (let i = 1; i < plats.length; i++) {
    const dx = plats[i].x - plats[i - 1].x;
    const dz = plats[i].z - plats[i - 1].z;
    maxDist = Math.max(maxDist, Math.sqrt(dx * dx + dz * dz));
  }
  if (maxDist <= MAX_CENTER_DIST) return data; // already fine
  const s = MAX_CENTER_DIST / maxDist;
  const sc = arr => (arr || []).map(item => {
    const out = { ...item, x: item.x * s, z: item.z * s };
    // Scale range for x/z-axis moving platforms so swing doesn't create impossible gaps
    if (item.range !== undefined && (item.axis === 'x' || item.axis === 'z')) {
      out.range = item.range * s;
    }
    return out;
  });
  return {
    ...data,
    platforms:   sc(data.platforms),
    hazards:     sc(data.hazards),
    coins:       sc(data.coins),
    checkpoints: sc(data.checkpoints),
    decorations: sc(data.decorations),
  };
}

function addWorldDecorations(scene, worldNum, platforms, activeObjects) {
  // Helper: add a mesh to scene and activeObjects
  function addMesh(geo, color, x, y, z, rx=0, ry=0, rz=0) {
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    scene.add(mesh);
    activeObjects.push(mesh);
    return mesh;
  }

  // One decoration cluster per platform (skip start/end which are usually larger)
  const decorated = platforms.filter(p => p.aabb && p.aabb.w < 5);
  for (const p of decorated) {
    const { x, y, z, w, d } = p.aabb;
    const side = Math.random() < 0.5 ? 1 : -1;
    const ox = x + side * (w + 0.5 + Math.random() * 0.5);
    const oz = z + (Math.random() - 0.5) * d;
    const by = y + 0.25; // top of platform

    if (worldNum === 1) {
      // Pine tree: trunk + two stacked cones of leaves
      addMesh(new THREE.BoxGeometry(0.18, 1.2, 0.18), 0x6B3A2A, ox, by + 0.6, oz);
      addMesh(new THREE.ConeGeometry(0.7, 1.0, 6), 0x228B22, ox, by + 1.7, oz);
      addMesh(new THREE.ConeGeometry(0.5, 0.8, 6), 0x2da82d, ox, by + 2.3, oz);
    } else if (worldNum === 2) {
      // Lava rock pillars
      const h = 0.4 + Math.random() * 0.8;
      addMesh(new THREE.BoxGeometry(0.4, h, 0.4), 0x441111, ox, by + h/2, oz);
      // Lava glow top
      addMesh(new THREE.BoxGeometry(0.35, 0.15, 0.35), 0xff4400, ox, by + h, oz);
    } else if (worldNum === 3) {
      // Ice crystal spikes
      addMesh(new THREE.ConeGeometry(0.15, 1.0 + Math.random() * 0.5, 4), 0xaaddff, ox, by + 0.5, oz);
      addMesh(new THREE.ConeGeometry(0.10, 0.6, 4), 0xcceeff, ox + 0.3, by + 0.3, oz + 0.2);
    } else if (worldNum === 4) {
      // Cactus: body + arms
      addMesh(new THREE.BoxGeometry(0.22, 1.2, 0.22), 0x3a8a2a, ox, by + 0.6, oz);
      addMesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), 0x3a8a2a, ox + 0.3, by + 0.8, oz);
      addMesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), 0x3a8a2a, ox - 0.3, by + 0.7, oz);
    } else if (worldNum === 5) {
      // Neon monolith
      const h = 0.8 + Math.random() * 0.6;
      addMesh(new THREE.BoxGeometry(0.15, h, 0.15), 0x8800ff, ox, by + h/2, oz);
      addMesh(new THREE.BoxGeometry(0.25, 0.08, 0.25), 0xaa44ff, ox, by + h, oz);
    } else if (worldNum === 6) {
      // Dead tree: trunk + bare branches
      addMesh(new THREE.BoxGeometry(0.15, 1.5, 0.15), 0x332211, ox, by + 0.75, oz);
      addMesh(new THREE.BoxGeometry(0.8, 0.1, 0.1), 0x332211, ox, by + 1.2, oz);
      addMesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), 0x332211, ox + 0.3, by + 1.5, oz, 0, 0, -0.5);
    } else if (worldNum === 7) {
      // Fire temple pillars
      const h = 0.6 + Math.random() * 0.5;
      addMesh(new THREE.CylinderGeometry(0.18, 0.22, h, 8), 0x883300, ox, by + h/2, oz);
      addMesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), 0xffaa00, ox, by + h, oz);
    } else if (worldNum === 8) {
      // Void obelisk
      const h = 1.0 + Math.random() * 0.5;
      addMesh(new THREE.BoxGeometry(0.2, h, 0.2), 0x220033, ox, by + h/2, oz);
      addMesh(new THREE.SphereGeometry(0.12, 6, 6), 0x8800ff, ox, by + h + 0.12, oz);
    }
  }
}

export function loadStage(stageIndex, scene, player) {
  // Clear previous stage objects
  for (const obj of activeObjects) {
    scene.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  }
  activeObjects = [];

  const data = autoScaleStage(stages[stageIndex] || {});
  if (!stages[stageIndex]) return { colliders: [], exit: null, movingPlatforms: [], dynamicPlatforms: [], hazardObjects: [], coinObjects: [], enemyObjects: [] };

  // Set sky/fog
  scene.background = new THREE.Color(data.skyColor);
  const theme = WORLD_THEMES[data.world] || WORLD_THEMES[1];
  const fogDens = data.fogDensity > 0 ? data.fogDensity : (theme.fogDensity || 0);
  scene.fog = fogDens > 0 ? new THREE.FogExp2(data.fogColor || data.skyColor, fogDens) : null;

  const colliders = [];
  const movingPlatforms = [];   // updated every tick
  const dynamicPlatforms = [];  // disappearing / falling
  const hazardObjects = [];
  const coinObjects = [];
  const enemyObjects = [];

  // Build platforms
  for (const p of data.platforms) {
    let obj;
    if (p.type === 'static') {
      obj = createStaticPlatform(scene, p.x, p.y, p.z, p.w, p.h, p.d, p.color || theme.platColor);
      colliders.push(obj);
    } else if (p.type === 'moving') {
      obj = createMovingPlatform(scene, { ...p, color: p.color || theme.platColor });
      colliders.push(obj);
      movingPlatforms.push(obj);
    } else if (p.type === 'disappearing') {
      obj = createDisappearingPlatform(scene, { ...p, color: p.color || theme.platColor });
      colliders.push(obj);
      dynamicPlatforms.push({ kind: 'disappearing', obj });
    } else if (p.type === 'falling') {
      obj = createFallingPlatform(scene, { ...p, color: p.color || theme.platColor });
      colliders.push(obj);
      dynamicPlatforms.push({ kind: 'falling', obj });
    } else if (p.type === 'bouncy') {
      obj = createBouncyPlatform(scene, { ...p, color: p.color || theme.platColor });
      colliders.push(obj);
    } else if (p.type === 'conveyor') {
      obj = createConveyorPlatform(scene, p);
      colliders.push(obj);
    }
    if (obj) activeObjects.push(obj.mesh);
  }

  // Add procedural world decorations (trees, rocks, crystals, etc.)
  addWorldDecorations(scene, data.world || 1, colliders, activeObjects);

  // Build hazards
  for (const h of (data.hazards || [])) {
    if (h.type === 'killBrick') {
      const obj = createKillBrick(scene, h.x, h.y, h.z, h.w, h.h, h.d);
      hazardObjects.push(obj);
      activeObjects.push(obj.mesh);
    }
  }

  // Build enemies
  for (const e of (data.enemies || [])) {
    let enemy = null;
    if (e.type === 'patroller') {
      enemy = createPatroller(scene, { x: e.x, y: e.y, z: e.z, patrolRange: e.range, speed: e.speed });
    } else if (e.type === 'turret') {
      enemy = createTurret(scene, { x: e.x, y: e.y, z: e.z });
      if (enemy) enemy.fireInterval = e.fireRate ? 1 / e.fireRate : 3;
    } else if (e.type === 'chaser') {
      enemy = createChaser(scene, e);
    } else if (e.type === 'ghost') {
      enemy = createGhost(scene, e);
    } else if (e.type === 'stomper') {
      enemy = createStomper(scene, e);
    } else if (e.type === 'voidWatcher') {
      enemy = createVoidWatcher(scene, e);
    }
    if (enemy) {
      enemyObjects.push(enemy);
      activeObjects.push(enemy.mesh);
    }
  }

  // Build coins
  for (const c of (data.coins || [])) {
    const coin = createCoin(scene, c.x, c.y, c.z);
    coinObjects.push(coin);
    activeObjects.push(coin.mesh);
  }

  // Build decorations (non-collidable scene dressing)
  for (const d of (data.decorations || [])) {
    const geo = new THREE.BoxGeometry(d.w, d.h, d.d);
    const mat = new THREE.MeshLambertMaterial({ color: d.color || 0x888888 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(d.x, d.y, d.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    activeObjects.push(mesh);
  }

  // Reset player to stage start
  if (player) {
    const cp = data.checkpoints[0];
    if (cp) {
      player.pos.set(cp.x, cp.y + 1, cp.z);
      player.vel.set(0, 0, 0);
      player.lastCheckpoint = { x: cp.x, y: cp.y + 1, z: cp.z };
    }
  }

  // Exit trigger on top of the last platform
  const lastPlatform = colliders[colliders.length - 1];
  const exit = lastPlatform ? {
    type: 'exitTrigger',
    aabb: {
      x: lastPlatform.aabb.x,
      y: lastPlatform.aabb.y + 2,
      z: lastPlatform.aabb.z,
      w: lastPlatform.aabb.w,
      h: 1.5,
      d: lastPlatform.aabb.d,
    },
  } : null;

  return { colliders, exit, movingPlatforms, dynamicPlatforms, hazardObjects, coinObjects, enemyObjects };
}

export function tickStage(movingPlatforms, dynamicPlatforms, dt) {
  for (const mp of movingPlatforms) updateMovingPlatform(mp, dt);
  for (const { kind, obj } of dynamicPlatforms) {
    if (kind === 'disappearing') updateDisappearingPlatform(obj, dt);
    else if (kind === 'falling')  updateFallingPlatform(obj, dt);
  }
}

// ─── World 1: Grassy Meadow (Stages 2–8) ───────────────────────────────────

stages[2] = {
  world: 1, stage: 2,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4,  color: 0x55bb44 },
    { type: 'static', x: 0,  y: 0, z: -7,  w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 3,  y: 1, z: -13, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: -3, y: 2, z: -19, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 0,  y: 1, z: -25, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'static', x: 0,  y: 2, z: -32, w: 6, h: 0.5, d: 4,  color: 0x66dd55 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -2, z: -16, w: 20, h: 0.5, d: 20 },
  ],
  enemies: [],
  coins: [
    { x: 0,  y: 1.5, z: -7 },
    { x: 3,  y: 2.5, z: -13 },
    { x: -3, y: 3.5, z: -19 },
    { x: 0,  y: 2.5, z: -25 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
  decorations: [
    { x: 0, y: -1.5, z: -16, w: 24, h: 0.5, d: 24, color: 0x4a9e35 },
    // Trees on sides
    { x: 5,  y: 1.0, z: -4,  w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: 5,  y: 2.5, z: -4,  w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    { x: -5, y: 1.0, z: -12, w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: -5, y: 2.5, z: -12, w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    // Flag
    { x: 0, y: 5.0, z: -32, w: 0.15, h: 4, d: 0.15, color: 0xdddddd },
    { x: 0.6, y: 6.3, z: -32, w: 1.2, h: 0.8, d: 0.15, color: 0xff4444 },
  ],
};

stages[3] = {
  // Stage 3 — Moving Platforms
  // Gap design: max jump distance ~4 units.  All edge-to-edge gaps ≤ 3.5 units.
  // Layout goes in -z direction.  Platform d=3 → half-d=1.5
  //  start edge z=-2 → mp1 near edge z=-4.5  (gap 2.5)  ✓
  //  mp1  far  z=-7.5 → s1  near edge z=-9.5  (gap 2.0)  ✓
  //  s1   far  z=-12.5 → mp2 near edge z=-14.5 (gap 2.0)  ✓
  //  mp2  far  z=-17.5 → s2  near edge z=-19.5 (gap 2.0)  ✓  (checkpoint)
  //  s2   far  z=-23.5 → mp3 near edge z=-25.5 (gap 2.0)  ✓
  //  mp3  far  z=-28.5 → end near edge z=-30.5 (gap 2.0)  ✓
  world: 1, stage: 3,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4, color: 0x55bb44 },
    { type: 'moving',  x: 0,  y: 0, z: -6,  w: 3, h: 0.5, d: 3, axis: 'x', range: 4, speed: 1.5, color: 0x4477cc },
    { type: 'static',  x: 0,  y: 1, z: -11, w: 3, h: 0.5, d: 3, color: 0x55bb44 },
    { type: 'moving',  x: 0,  y: 2, z: -16, w: 3, h: 0.5, d: 3, axis: 'y', range: 1.5, speed: 1.2, color: 0x4477cc },
    { type: 'static',  x: 0,  y: 2, z: -21, w: 4, h: 0.5, d: 4, color: 0x66dd55 }, // checkpoint platform
    { type: 'moving',  x: 0,  y: 2, z: -27, w: 3, h: 0.5, d: 3, axis: 'x', range: 3, speed: 2.0, color: 0x4477cc },
    { type: 'static',  x: 0,  y: 2, z: -33, w: 6, h: 0.5, d: 4, color: 0x66dd55 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -2, z: -16, w: 20, h: 0.5, d: 26 },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -6 },
    { x: 0, y: 2.5, z: -11 },
    { x: 0, y: 4.5, z: -16 },
    { x: 0, y: 3.5, z: -27 },
  ],
  checkpoints: [
    { x: 0, y: 1,   z: 0,   isMidpoint: false },
    { x: 0, y: 2.5, z: -21, isMidpoint: true  },
  ],
  decorations: [
    { x: 0, y: -1.5, z: -16, w: 26, h: 0.5, d: 30, color: 0x4a9e35 },
    { x: 6,  y: 1.0, z: -2,  w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: 6,  y: 2.5, z: -2,  w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    { x: -6, y: 1.0, z: -8,  w: 0.5, h: 2.0, d: 0.5, color: 0x6B3A2A },
    { x: -6, y: 2.5, z: -8,  w: 1.6, h: 1.4, d: 1.6, color: 0x228B22 },
    // Flag
    { x: 0, y: 5.0, z: -33, w: 0.15, h: 4, d: 0.15, color: 0xdddddd },
    { x: 0.6, y: 6.3, z: -33, w: 1.2, h: 0.8, d: 0.15, color: 0xff4444 },
  ],
};

stages[4] = {
  // All gaps straight in -z, ≤ 6 center-to-center → autoScaler leaves them alone
  world: 1, stage: 4,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0, y: 0, z: 0,   w: 5, h: 0.5, d: 4,  color: 0x55bb44 },
    { type: 'disappearing',x: 0, y: 0, z: -6,  w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0, y: 1, z: -12, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'disappearing',x: 0, y: 2, z: -18, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0, y: 2, z: -24, w: 4, h: 0.5, d: 4,  color: 0x66dd55 },
    { type: 'disappearing',x: 0, y: 2, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0, y: 3, z: -36, w: 3, h: 0.5, d: 3,  color: 0x55bb44 },
    { type: 'disappearing',x: 0, y: 3, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0, y: 3, z: -48, w: 6, h: 0.5, d: 4,  color: 0x66dd55 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -2, z: -24, w: 16, h: 0.5, d: 40 },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -6 },
    { x: 0, y: 2.5, z: -12 },
    { x: 0, y: 3.5, z: -18 },
    { x: 0, y: 4.5, z: -30 },
  ],
  checkpoints: [
    { x: 0, y: 1,   z: 0,   isMidpoint: false },
    { x: 0, y: 2.5, z: -24, isMidpoint: true  },
  ],
};

stages[5] = {
  // All platforms along z=0 (no x offset), moving platforms use x-axis range≤3
  // z spacing = 6 → edge gap 3 when platform at center, ≤4.5 at max x swing (diagonal)
  world: 1, stage: 5,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0, y: 0, z: 0,   w: 5, h: 0.5, d: 4, color: 0x55bb44 },
    { type: 'moving', x: 0, y: 0, z: -6,  w: 3, h: 0.5, d: 3, axis: 'x', range: 3, speed: 1.5 },
    { type: 'static', x: 0, y: 1, z: -12, w: 3, h: 0.5, d: 3, color: 0x55bb44 },
    { type: 'moving', x: 0, y: 1, z: -18, w: 3, h: 0.5, d: 3, axis: 'x', range: 3, speed: 2.0 },
    { type: 'static', x: 0, y: 2, z: -24, w: 4, h: 0.5, d: 4, color: 0x66dd55 },
    { type: 'moving', x: 0, y: 2, z: -30, w: 3, h: 0.5, d: 3, axis: 'x', range: 3, speed: 2.0 },
    { type: 'static', x: 0, y: 3, z: -36, w: 3, h: 0.5, d: 3, color: 0x55bb44 },
    { type: 'moving', x: 0, y: 3, z: -42, w: 3, h: 0.5, d: 3, axis: 'x', range: 3, speed: 2.5 },
    { type: 'static', x: 0, y: 3, z: -48, w: 6, h: 0.5, d: 4, color: 0x66dd55 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -2, z: -24, w: 16, h: 0.5, d: 44 },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -6 },
    { x: 0, y: 2.5, z: -12 },
    { x: 0, y: 3.5, z: -18 },
    { x: 0, y: 4.5, z: -30 },
  ],
  checkpoints: [
    { x: 0, y: 1,   z: 0,   isMidpoint: false },
    { x: 0, y: 2.5, z: -24, isMidpoint: true  },
  ],
};

stages[6] = {
  world: 1, stage: 6,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',      x: 5,  y: 1, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5, y: 2, z: -28, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,  y: 1, z: -36, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,  y: 2, z: -46, w: 3, h: 0.5, d: 3, axis: 'x', range: 4, speed: 2.5 },
    { type: 'static',      x: 0,  y: 3, z: -56, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -0.5, z: -16, w: 8, h: 0.5, d: 4 },
    { type: 'killBrick', x: 0, y: -0.5, z: -32, w: 8, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: 5, y: 2.5, z: -20, range: 4, speed: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 2.5, z: -20 },
    { x: 0, y: 2.5, z: -36 },
    { x: 0, y: 3.5, z: -46 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 2, z: -36, isMidpoint: true },
  ],
};

stages[7] = {
  world: 1, stage: 7,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,  y: 1, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'disappearing',x: 4,  y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: -4, y: 3, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'bouncy',      x: 0,  y: 2, z: -38, w: 3, h: 0.5, d: 3, bounceForce: 9 },
    { type: 'static',      x: 0,  y: 6, z: -46, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,  y: 5, z: -56, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 0,  y: 4, z: -66, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: -0.5, z: -17, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 4, y: -0.5, z: -26, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 0, y: -0.5, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: -4, y: 3.5, z: -30, range: 3, speed: 2 },
    { type: 'patroller', x: 0,  y: 5.5, z: -46, range: 2, speed: 2 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 4, y: 3.5, z: -22 },
    { x: -4, y: 4.5, z: -30 },
    { x: 0, y: 7.5, z: -46 },
    { x: 0, y: 5.5, z: -56 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -4, y: 4, z: -30, isMidpoint: true },
  ],
};

stages[8] = {
  world: 1, stage: 8,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 2.5 },
    { type: 'disappearing',x: 5,  y: 1, z: -22, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: -5, y: 2, z: -32, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2 },
    { type: 'bouncy',      x: 0,  y: 1, z: -42, w: 3, h: 0.5, d: 3, bounceForce: 10 },
    { type: 'static',      x: 0,  y: 5, z: -50, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,  y: 4, z: -60, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: -5, y: 3, z: -70, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'static',      x: 0,  y: 4, z: -80, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,  y: 3, z: -90, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'killBrick', x: 0,  y: -0.5, z: -17, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 5,  y: -0.5, z: -27, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 0,  y: -0.5, z: -47, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 0,  y: -0.5, z: -65, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 5.5, z: -50, range: 3, speed: 2 },
    { type: 'patroller', x: -5, y: 3.5, z: -70, range: 4, speed: 2.5 },
    { type: 'turret',    x: 0,  y: 4.5, z: -80, fireRate: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 2.5, z: -22 },
    { x: -5, y: 3.5, z: -32 },
    { x: 0, y: 6.5, z: -50 },
    { x: 0, y: 4.5, z: -56 },
    { x: 0, y: 5.5, z: -80 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 7, z: -50, isMidpoint: true },
  ],
};

// ─── World 2: Lava Caverns (Stages 9–16) ───────────────────────────────────

stages[9] = {
  world: 2, stage: 9,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0, y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 0, y: 0, z: -10, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0, y: 1, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0, y: 0, z: -30, w: 4, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'lava', x: 0, y: -5, z: -15, w: 20, d: 20, riseSpeed: 0.3 }],
  enemies: [],
  coins: [{ x: 0, y: 1.5, z: -10 }, { x: 0, y: 2.5, z: -20 }],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[10] = {
  world: 2, stage: 10,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 5,  y: 1, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: -5, y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 3, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',        x: 0, y: -5, z: -21, w: 30, d: 30, riseSpeed: 0.4 },
    { type: 'fallingDebris', x: 0, y: 10, z: -17, w: 10, d: 10, rate: 2 },
  ],
  enemies: [],
  coins: [
    { x: 5, y: 2.5, z: -12 },
    { x: -5, y: 3.5, z: -22 },
    { x: 0, y: 4.5, z: -32 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[11] = {
  world: 2, stage: 11,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',  x: 0,  y: 1, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',  x: 6,  y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 3, z: -32, w: 3, h: 0.5, d: 3, axis: 'y', range: 2, speed: 1.5 },
    { type: 'static',  x: -6, y: 4, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static',  x: 0,  y: 3, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',        x: 0, y: -5, z: -26, w: 40, d: 40, riseSpeed: 0.5 },
    { type: 'fallingDebris', x: 0, y: 10, z: -22, w: 8, d: 8, rate: 1.5 },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 6, y: 3.5, z: -22 },
    { x: -6, y: 5.5, z: -42 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[12] = {
  world: 2, stage: 12,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',      x: 6,  y: 1, z: -10, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -6, y: 2, z: -18, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,  y: 3, z: -26, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,  y: 3, z: -36, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'static',      x: 5,  y: 4, z: -46, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,  y: 3, z: -56, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',        x: 0, y: -5, z: -28, w: 50, d: 50, riseSpeed: 0.6 },
    { type: 'fallingDebris', x: 0, y: 10, z: -18, w: 10, d: 10, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 10, z: -36, w: 10, d: 10, rate: 2 },
  ],
  enemies: [],
  coins: [
    { x: 6, y: 2.5, z: -10 },
    { x: -6, y: 3.5, z: -18 },
    { x: 0, y: 4.5, z: -26 },
    { x: 5, y: 5.5, z: -46 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[13] = {
  world: 2, stage: 13,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',  x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'static',  x: -6, y: 1, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 2, z: -32, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2 },
    { type: 'static',  x: 6,  y: 3, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 3, z: -52, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',  x: 0,  y: 4, z: -62, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',        x: 0, y: -5, z: -31, w: 60, d: 60, riseSpeed: 0.7 },
    { type: 'fallingDebris', x: 0, y: 10, z: -22, w: 8, d: 8, rate: 1.5 },
    { type: 'fallingDebris', x: 0, y: 10, z: -42, w: 8, d: 8, rate: 1.5 },
  ],
  enemies: [{ type: 'patroller', x: -6, y: 1.5, z: -22, range: 4, speed: 2 }],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: -6, y: 2.5, z: -22 },
    { x: 6, y: 4.5, z: -42 },
    { x: 0, y: 4.5, z: -52 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[14] = {
  world: 2, stage: 14,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'disappearing',x: -5,  y: 1, z: -22, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: 5,   y: 2, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 2, z: -40, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: -5,  y: 3, z: -50, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,   y: 2, z: -58, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: 0,   y: 3, z: -68, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',        x: 0, y: -5, z: -34, w: 70, d: 70, riseSpeed: 0.8 },
    { type: 'fallingDebris', x: 0, y: 10, z: -22, w: 8, d: 8, rate: 1.5 },
    { type: 'fallingDebris', x: 0, y: 10, z: -50, w: 8, d: 8, rate: 1.5 },
  ],
  enemies: [
    { type: 'patroller', x: 5, y: 2.5, z: -30, range: 3, speed: 2 },
    { type: 'patroller', x: -5, y: 3.5, z: -50, range: 3, speed: 2 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 3.5, z: -30 },
    { x: -5, y: 4.5, z: -50 },
    { x: 0, y: 4.5, z: -68 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 5, y: 3, z: -30, isMidpoint: true },
  ],
};

stages[15] = {
  world: 2, stage: 15,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3 },
    { type: 'static',      x: -6,  y: 1, z: -24, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 6,   y: 2, z: -34, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 3, z: -44, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2.5 },
    { type: 'static',      x: 6,   y: 4, z: -54, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -6,  y: 3, z: -62, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 0,   y: 4, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'lava',          x: 0, y: -5, z: -36, w: 80, d: 80, riseSpeed: 0.9 },
    { type: 'fallingDebris', x: 0, y: 10, z: -14, w: 8, d: 8, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 10, z: -34, w: 8, d: 8, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 10, z: -54, w: 8, d: 8, rate: 2 },
  ],
  enemies: [
    { type: 'patroller', x: -6, y: 1.5, z: -24, range: 4, speed: 2.5 },
    { type: 'patroller', x: 6,  y: 4.5, z: -54, range: 4, speed: 2.5 },
    { type: 'turret',    x: 0,  y: 4.5, z: -72, fireRate: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: -6, y: 2.5, z: -24 },
    { x: 6, y: 5.5, z: -54 },
    { x: 0, y: 5.5, z: -72 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -6, y: 2, z: -24, isMidpoint: true },
  ],
};

stages[16] = {
  world: 2, stage: 16,
  skyColor: 0xff4400, fogColor: 0xff4400, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 1, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 8, speed: 3 },
    { type: 'disappearing',x: 6,   y: 2, z: -24, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: -6,  y: 3, z: -34, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2.5 },
    { type: 'static',      x: 0,   y: 4, z: -44, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 6,   y: 5, z: -54, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: -6,  y: 5, z: -64, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3.5 },
    { type: 'static',      x: 0,   y: 6, z: -74, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -6,  y: 5, z: -84, w: 3, h: 0.5, d: 3, delay: 0.7 },
    { type: 'static',      x: 0,   y: 6, z: -94, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'lava',          x: 0, y: -5, z: -47, w: 100, d: 100, riseSpeed: 1.0 },
    { type: 'fallingDebris', x: 0, y: 12, z: -14, w: 8, d: 8, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 12, z: -34, w: 8, d: 8, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 12, z: -54, w: 8, d: 8, rate: 2 },
    { type: 'fallingDebris', x: 0, y: 12, z: -74, w: 8, d: 8, rate: 2 },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 4.5, z: -44, range: 3, speed: 2.5 },
    { type: 'patroller', x: 0,  y: 6.5, z: -74, range: 3, speed: 3 },
    { type: 'turret',    x: -6, y: 5.5, z: -64, fireRate: 1.2 },
    { type: 'turret',    x: 0,  y: 7.5, z: -94, fireRate: 1.0 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -14 },
    { x: -6, y: 4.5, z: -34 },
    { x: 0, y: 5.5, z: -44 },
    { x: 0, y: 7.5, z: -74 },
    { x: 0, y: 7.5, z: -94 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 5, z: -44, isMidpoint: true },
  ],
};

// ─── World 3: Sky Islands (Stages 17–24) ───────────────────────────────────

stages[17] = {
  world: 3, stage: 17,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'disappearing',x: 0,  y: 1, z: -10, w: 3, h: 0.5, d: 3, delay: 2.0 },
    { type: 'static',      x: 0,  y: 2, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,  y: 1, z: -30, w: 3, h: 0.5, d: 3, delay: 2.0 },
    { type: 'static',      x: 0,  y: 2, z: -40, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 0, y: 2.5, z: -10 },
    { x: 0, y: 3.5, z: -20 },
    { x: 0, y: 2.5, z: -30 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[18] = {
  world: 3, stage: 18,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',      x: 5,  y: 1, z: -10, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5, y: 2, z: -18, w: 3, h: 0.5, d: 3, delay: 1.8 },
    { type: 'static',      x: 0,  y: 3, z: -26, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,  y: 2, z: -34, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,  y: 3, z: -44, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'windZone', x: 0, y: 2, z: -22, w: 10, h: 5, d: 10, force: 2, dir: 'x' }],
  enemies: [],
  coins: [
    { x: 5, y: 2.5, z: -10 },
    { x: 0, y: 4.5, z: -26 },
    { x: 0, y: 4.5, z: -44 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[19] = {
  world: 3, stage: 19,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'disappearing',x: 5,   y: 1, z: -10, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'disappearing',x: -5,  y: 2, z: -18, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,   y: 3, z: -26, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,   y: 2, z: -34, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'disappearing',x: -5,  y: 3, z: -42, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: 0,   y: 4, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -14, w: 10, h: 5, d: 8, force: 2.5, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -38, w: 10, h: 5, d: 8, force: 2.5, dir: '-x' },
  ],
  enemies: [],
  coins: [
    { x: 5, y: 2.5, z: -10 },
    { x: 0, y: 4.5, z: -26 },
    { x: -5, y: 4.5, z: -42 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[20] = {
  world: 3, stage: 20,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,  y: 1, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'disappearing',x: 5,  y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.3 },
    { type: 'static',      x: -5, y: 3, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,  y: 4, z: -38, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,  y: 3, z: -48, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2 },
    { type: 'static',      x: 0,  y: 4, z: -58, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 10, h: 6, d: 8, force: 3, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -43, w: 10, h: 6, d: 8, force: 3, dir: '-x' },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: -5, y: 4.5, z: -30 },
    { x: 0, y: 4.5, z: -48 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[21] = {
  world: 3, stage: 21,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'disappearing',x: 4,   y: 1, z: -10, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'disappearing',x: -4,  y: 2, z: -18, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: 0,   y: 3, z: -26, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 3, z: -36, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'disappearing',x: 5,   y: 4, z: -46, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: -5,  y: 5, z: -54, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 4, z: -64, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -14, w: 12, h: 6, d: 8, force: 3, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -40, w: 12, h: 6, d: 8, force: 3, dir: '-x' },
  ],
  enemies: [
    { type: 'patroller', x: 0, y: 3.5, z: -26, range: 3, speed: 2 },
  ],
  coins: [
    { x: 4, y: 2.5, z: -10 },
    { x: 0, y: 4.5, z: -26 },
    { x: -5, y: 6.5, z: -54 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[22] = {
  world: 3, stage: 22,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 1, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'disappearing',x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.1 },
    { type: 'disappearing',x: -5,  y: 3, z: -30, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: 0,   y: 4, z: -38, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 4, z: -48, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2.5 },
    { type: 'disappearing',x: 5,   y: 5, z: -58, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 0,   y: 5, z: -68, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 12, h: 6, d: 8, force: 3.5, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -34, w: 12, h: 6, d: 8, force: 3.5, dir: '-x' },
    { type: 'windZone', x: 0, y: 4, z: -53, w: 12, h: 6, d: 8, force: 3.5, dir: 'x' },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 4.5, z: -38, range: 3, speed: 2.5 },
    { type: 'turret',    x: 5,  y: 2.5, z: -22, fireRate: 2 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 0, y: 5.5, z: -38 },
    { x: 0, y: 5.5, z: -48 },
    { x: 0, y: 6.5, z: -68 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 5, z: -38, isMidpoint: true },
  ],
};

stages[23] = {
  world: 3, stage: 23,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'disappearing',x: 4,   y: 1, z: -10, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: -4,  y: 2, z: -20, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'disappearing',x: 4,   y: 3, z: -30, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: -4,  y: 4, z: -38, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 4,   y: 5, z: -46, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: -4,  y: 5, z: -56, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 0,   y: 5, z: -66, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -15, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -34, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'windZone', x: 0, y: 5, z: -51, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
  ],
  enemies: [
    { type: 'patroller', x: -4, y: 4.5, z: -38, range: 3, speed: 2.5 },
    { type: 'turret',    x: 0,  y: 6.5, z: -66, fireRate: 1.5 },
    { type: 'chaser',    x: 4,  y: 5.5, z: -46, speed: 2.5 },
  ],
  coins: [
    { x: 4, y: 2.5, z: -10 },
    { x: 4, y: 4.5, z: -30 },
    { x: 4, y: 6.5, z: -46 },
    { x: 0, y: 6.5, z: -66 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -4, y: 5, z: -38, isMidpoint: true },
  ],
};

stages[24] = {
  world: 3, stage: 24,
  skyColor: 0xaaddff, fogColor: 0xaaddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 1, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3 },
    { type: 'disappearing',x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'disappearing',x: -5,  y: 3, z: -30, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 0,   y: 4, z: -38, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 4, z: -48, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3.5 },
    { type: 'disappearing',x: 5,   y: 5, z: -58, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'disappearing',x: -5,  y: 6, z: -66, w: 3, h: 0.5, d: 3, delay: 0.7 },
    { type: 'static',      x: 0,   y: 6, z: -74, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 5, z: -84, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 14, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -34, w: 14, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'windZone', x: 0, y: 5, z: -53, w: 14, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 6, z: -70, w: 14, h: 6, d: 8, force: 4, dir: '-x' },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 4.5, z: -38, range: 3, speed: 3 },
    { type: 'chaser',    x: 5,  y: 5.5, z: -58, speed: 3 },
    { type: 'turret',    x: -5, y: 6.5, z: -66, fireRate: 1.5 },
    { type: 'turret',    x: 0,  y: 6.5, z: -84, fireRate: 1.0 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 0, y: 5.5, z: -38 },
    { x: 5, y: 6.5, z: -58 },
    { x: 0, y: 7.5, z: -74 },
    { x: 0, y: 6.5, z: -84 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 5, z: -38, isMidpoint: true },
  ],
};

// ─── World 4: Ice Kingdom (Stages 25–32) ───────────────────────────────────

stages[25] = {
  world: 4, stage: 25,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',   x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor', x: 0,  y: 0, z: -10, w: 4, h: 0.5, d: 3, speed: 1.5, dir: 'x' },
    { type: 'static',   x: 6,  y: 1, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'conveyor', x: 0,  y: 1, z: -30, w: 4, h: 0.5, d: 3, speed: 1.5, dir: '-x' },
    { type: 'static',   x: 0,  y: 2, z: -40, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -10 },
    { x: 6, y: 2.5, z: -20 },
    { x: 0, y: 2.5, z: -30 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[26] = {
  world: 4, stage: 26,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',   x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor', x: 0,  y: 0, z: -12, w: 4, h: 0.5, d: 3, speed: 2, dir: 'x' },
    { type: 'static',   x: -6, y: 1, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'conveyor', x: 0,  y: 2, z: -32, w: 4, h: 0.5, d: 3, speed: 2, dir: '-x' },
    { type: 'static',   x: 6,  y: 3, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static',   x: 0,  y: 2, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'windZone', x: 0, y: 2, z: -32, w: 10, h: 5, d: 8, force: 2, dir: 'x' }],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: -6, y: 2.5, z: -22 },
    { x: 6, y: 4.5, z: -42 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[27] = {
  world: 4, stage: 27,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',   x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor', x: 0,   y: 1, z: -12, w: 4, h: 0.5, d: 3, speed: 2.5, dir: '-x' },
    { type: 'static',   x: -6,  y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',   x: 0,   y: 2, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'conveyor', x: 0,   y: 3, z: -42, w: 4, h: 0.5, d: 3, speed: 2.5, dir: 'x' },
    { type: 'static',   x: 6,   y: 4, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'static',   x: 0,   y: 3, z: -62, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -27, w: 10, h: 5, d: 8, force: 2.5, dir: '-x' },
    { type: 'windZone', x: 0, y: 3, z: -47, w: 10, h: 5, d: 8, force: 2.5, dir: 'x' },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: -6, y: 3.5, z: -22 },
    { x: 6, y: 5.5, z: -52 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[28] = {
  world: 4, stage: 28,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor',    x: 0,   y: 1, z: -12, w: 4, h: 0.5, d: 3, speed: 3, dir: 'x' },
    { type: 'disappearing',x: -5,  y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'moving',      x: 5,   y: 3, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'conveyor',    x: 0,   y: 3, z: -42, w: 4, h: 0.5, d: 3, speed: 3, dir: '-x' },
    { type: 'static',      x: -5,  y: 4, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 3, z: -62, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -27, w: 10, h: 5, d: 8, force: 3, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -47, w: 10, h: 5, d: 8, force: 3, dir: '-x' },
    { type: 'killBrick', x: 0, y: -0.5, z: -27, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 5, y: 4.5, z: -32 },
    { x: -5, y: 5.5, z: -52 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[29] = {
  world: 4, stage: 29,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',   x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor', x: 0,   y: 0, z: -12, w: 4, h: 0.5, d: 3, speed: 3, dir: 'x' },
    { type: 'moving',   x: -6,  y: 2, z: -22, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'conveyor', x: 0,   y: 3, z: -32, w: 4, h: 0.5, d: 3, speed: 3, dir: '-x' },
    { type: 'static',   x: 6,   y: 4, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'conveyor', x: 0,   y: 4, z: -52, w: 4, h: 0.5, d: 3, speed: 3.5, dir: 'x' },
    { type: 'static',   x: -6,  y: 5, z: -62, w: 3, h: 0.5, d: 3 },
    { type: 'static',   x: 0,   y: 4, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 10, h: 5, d: 8, force: 3, dir: '-x' },
    { type: 'windZone', x: 0, y: 3, z: -37, w: 10, h: 5, d: 8, force: 3, dir: 'x' },
    { type: 'killBrick', x: 0, y: -0.5, z: -47, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [{ type: 'patroller', x: 6, y: 4.5, z: -42, range: 3, speed: 2 }],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 6, y: 5.5, z: -42 },
    { x: -6, y: 6.5, z: -62 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[30] = {
  world: 4, stage: 30,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor',    x: 0,   y: 1, z: -12, w: 4, h: 0.5, d: 3, speed: 3.5, dir: 'x' },
    { type: 'moving',      x: -6,  y: 2, z: -22, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'disappearing',x: 5,   y: 3, z: -32, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'conveyor',    x: -5,  y: 4, z: -42, w: 4, h: 0.5, d: 3, speed: 3.5, dir: '-x' },
    { type: 'static',      x: 5,   y: 5, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 5, z: -62, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 2.5 },
    { type: 'static',      x: 0,   y: 5, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 12, h: 6, d: 8, force: 3.5, dir: 'x' },
    { type: 'windZone', x: 0, y: 4, z: -47, w: 12, h: 6, d: 8, force: 3.5, dir: '-x' },
    { type: 'killBrick', x: 0, y: -0.5, z: -37, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: 5,  y: 5.5, z: -52, range: 3, speed: 2.5 },
    { type: 'patroller', x: -6, y: 2.5, z: -22, range: 4, speed: 2 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: 5, y: 4.5, z: -32 },
    { x: 5, y: 6.5, z: -52 },
    { x: 0, y: 6.5, z: -72 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 5, y: 6, z: -52, isMidpoint: true },
  ],
};

stages[31] = {
  world: 4, stage: 31,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'conveyor',    x: 0,   y: 1, z: -12, w: 4, h: 0.5, d: 3, speed: 4, dir: '-x' },
    { type: 'moving',      x: 6,   y: 2, z: -22, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'disappearing',x: -6,  y: 3, z: -32, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'conveyor',    x: 0,   y: 4, z: -42, w: 4, h: 0.5, d: 3, speed: 4, dir: 'x' },
    { type: 'moving',      x: 6,   y: 5, z: -52, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3.5 },
    { type: 'disappearing',x: -6,  y: 6, z: -62, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 0,   y: 6, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'windZone', x: 0, y: 4, z: -47, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 6, z: -67, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'killBrick', x: 0, y: -0.5, z: -37, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: 6,  y: 2.5, z: -22, range: 4, speed: 2.5 },
    { type: 'turret',    x: -6, y: 3.5, z: -32, fireRate: 1.5 },
    { type: 'patroller', x: 6,  y: 5.5, z: -52, range: 4, speed: 3 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -12 },
    { x: -6, y: 4.5, z: -32 },
    { x: -6, y: 7.5, z: -62 },
    { x: 0, y: 7.5, z: -72 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -6, y: 4, z: -32, isMidpoint: true },
  ],
};

stages[32] = {
  world: 4, stage: 32,
  skyColor: 0xbbddff, fogColor: 0xbbddff, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'conveyor',    x: 0,   y: 1, z: -14, w: 4, h: 0.5, d: 3, speed: 4, dir: 'x' },
    { type: 'moving',      x: 6,   y: 2, z: -24, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3.5 },
    { type: 'disappearing',x: -6,  y: 3, z: -34, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'conveyor',    x: 0,   y: 4, z: -44, w: 4, h: 0.5, d: 3, speed: 4, dir: '-x' },
    { type: 'disappearing',x: 6,   y: 5, z: -54, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: -6,  y: 5, z: -64, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 4 },
    { type: 'static',      x: 0,   y: 6, z: -74, w: 3, h: 0.5, d: 3 },
    { type: 'conveyor',    x: 0,   y: 6, z: -84, w: 4, h: 0.5, d: 3, speed: 4.5, dir: 'x' },
    { type: 'static',      x: 0,   y: 6, z: -94, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -19, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 4, z: -49, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'windZone', x: 0, y: 6, z: -79, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'killBrick', x: 0, y: -0.5, z: -39, w: 6, h: 0.5, d: 4 },
    { type: 'killBrick', x: 0, y: -0.5, z: -59, w: 6, h: 0.5, d: 4 },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 4.5, z: -44, range: 3, speed: 3 },
    { type: 'turret',    x: 6,  y: 5.5, z: -54, fireRate: 1.2 },
    { type: 'patroller', x: 0,  y: 6.5, z: -74, range: 3, speed: 3.5 },
    { type: 'turret',    x: 0,  y: 7.5, z: -94, fireRate: 1.0 },
  ],
  coins: [
    { x: 0, y: 2.5, z: -14 },
    { x: -6, y: 4.5, z: -34 },
    { x: 6, y: 6.5, z: -54 },
    { x: 0, y: 7.5, z: -74 },
    { x: 0, y: 7.5, z: -94 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 5, z: -44, isMidpoint: true },
  ],
};

// ─── World 5: Neon City (Stages 33–40) ─────────────────────────────────────

stages[33] = {
  world: 5, stage: 33,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 0, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'killBrick', x: 0, y: 5, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true }],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 0, y: 3.5, z: -22 },
    { x: 0, y: 1.5, z: -32 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[34] = {
  world: 5, stage: 34,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 5,  y: 0, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 5,  y: 8, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: -5, y: 4, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 0, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'killBrick', x: 0, y: 4, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true }],
  enemies: [],
  coins: [
    { x: 5, y: 1.5, z: -12 },
    { x: 5, y: 9.5, z: -12 },
    { x: -5, y: 5.5, z: -22 },
    { x: 0, y: 3.5, z: -42 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[35] = {
  world: 5, stage: 35,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving', x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static', x: 0,  y: 8, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving', x: 0,  y: 8, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static', x: 0,  y: 0, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -37, w: 10, h: 0.5, d: 6, isGravityFlip: true },
  ],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 0, y: 9.5, z: -22 },
    { x: 0, y: 9.5, z: -32 },
    { x: 0, y: 3.5, z: -52 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[36] = {
  world: 5, stage: 36,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',      x: 5,   y: 0, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 5,   y: 8, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 8, z: -28, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,   y: 4, z: -36, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 0, z: -46, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 2, z: -56, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -16, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -32, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'laser', x: 0, y: 2, z: -41, w: 8, dir: 'x', speed: 1.5 },
  ],
  enemies: [],
  coins: [
    { x: 5, y: 1.5, z: -12 },
    { x: 5, y: 9.5, z: -20 },
    { x: 0, y: 5.5, z: -36 },
    { x: 0, y: 3.5, z: -56 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[37] = {
  world: 5, stage: 37,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',  x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'static',  x: 0,  y: 8, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 8, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'static',  x: 0,  y: 4, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static',  x: 0,  y: 0, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 0, z: -62, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',  x: 0,  y: 2, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -37, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'laser', x: 0, y: 1, z: -47, w: 8, dir: 'x', speed: 2 },
    { type: 'laser', x: 0, y: 1, z: -57, w: 8, dir: '-x', speed: 2 },
  ],
  enemies: [{ type: 'patroller', x: 0, y: 4.5, z: -42, range: 3, speed: 2.5 }],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 0, y: 9.5, z: -32 },
    { x: 0, y: 5.5, z: -42 },
    { x: 0, y: 3.5, z: -72 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[38] = {
  world: 5, stage: 38,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'static',      x: 5,   y: 8, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 8, z: -30, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: 0,   y: 4, z: -38, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 4, z: -48, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 0,   y: 8, z: -58, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 5, z: -68, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -34, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'laser', x: 0, y: 1, z: -43, w: 8, dir: 'x', speed: 2 },
    { type: 'laser', x: 0, y: 4, z: -63, w: 8, dir: '-x', speed: 2 },
  ],
  enemies: [
    { type: 'patroller', x: 0, y: 4.5, z: -38, range: 3, speed: 2.5 },
    { type: 'turret',    x: 0, y: 9.5, z: -58, fireRate: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 9.5, z: -22 },
    { x: 0, y: 5.5, z: -38 },
    { x: 0, y: 9.5, z: -58 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 5, z: -38, isMidpoint: true },
  ],
};

stages[39] = {
  world: 5, stage: 39,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'static',      x: 6,   y: 8, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: -6,  y: 8, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'disappearing',x: 0,   y: 4, z: -42, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: 0,   y: 0, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 8, z: -62, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3.5 },
    { type: 'static',      x: 0,   y: 5, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -17, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -37, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'laser', x: 0, y: 1, z: -47, w: 8, dir: 'x', speed: 2.5 },
    { type: 'laser', x: 0, y: 4, z: -57, w: 8, dir: '-x', speed: 2.5 },
  ],
  enemies: [
    { type: 'patroller', x: 6,  y: 8.5, z: -22, range: 4, speed: 2.5 },
    { type: 'turret',    x: 0,  y: 9.5, z: -62, fireRate: 1.5 },
    { type: 'chaser',    x: 0,  y: 4.5, z: -42, speed: 3 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 6, y: 9.5, z: -22 },
    { x: 0, y: 1.5, z: -52 },
    { x: 0, y: 6.5, z: -72 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 1, z: -52, isMidpoint: true },
  ],
};

stages[40] = {
  world: 5, stage: 40,
  skyColor: 0x110022, fogColor: 0x110022, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3 },
    { type: 'static',      x: 6,   y: 8, z: -24, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: -6,  y: 8, z: -34, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3.5 },
    { type: 'disappearing',x: 0,   y: 4, z: -44, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 5,   y: 0, z: -54, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: -5,  y: 8, z: -64, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 4 },
    { type: 'disappearing',x: 5,   y: 4, z: -74, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'static',      x: 0,   y: 5, z: -84, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 5, z: -94, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'killBrick', x: 0, y: 4, z: -19, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -39, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -59, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'killBrick', x: 0, y: 4, z: -79, w: 10, h: 0.5, d: 6, isGravityFlip: true },
    { type: 'laser', x: 0, y: 1, z: -49, w: 8, dir: 'x', speed: 3 },
    { type: 'laser', x: 0, y: 4, z: -69, w: 8, dir: '-x', speed: 3 },
  ],
  enemies: [
    { type: 'patroller', x: 6,  y: 8.5, z: -24, range: 4, speed: 3 },
    { type: 'turret',    x: 0,  y: 9.5, z: -64, fireRate: 1.2 },
    { type: 'chaser',    x: 0,  y: 4.5, z: -44, speed: 3.5 },
    { type: 'turret',    x: 0,  y: 6.5, z: -94, fireRate: 1.0 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: 6, y: 9.5, z: -24 },
    { x: 0, y: 5.5, z: -44 },
    { x: 0, y: 6.5, z: -84 },
    { x: 0, y: 6.5, z: -94 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 1, z: -54, isMidpoint: true },
  ],
};

// ─── World 6: Haunted Mansion (Stages 41–48) ───────────────────────────────

stages[41] = {
  world: 6, stage: 41,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 0,  y: 0, z: -10, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 1, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 0, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -40, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -10 },
    { x: 0, y: 2.5, z: -20 },
    { x: 0, y: 1.5, z: -30 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[42] = {
  world: 6, stage: 42,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',    x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',    x: 5,  y: 1, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 5,  y: 1, z: -12, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',    x: -5, y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 0,  y: 1, z: -32, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',    x: 0,  y: 1, z: -40, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 0,  y: 2, z: -50, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [{ type: 'ghost', x: 0, y: 3, z: -26, speed: 1.5, range: 8 }],
  coins: [
    { x: 5, y: 2.5, z: -12 },
    { x: -5, y: 3.5, z: -22 },
    { x: 0, y: 3.5, z: -50 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[43] = {
  world: 6, stage: 43,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',    x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',    x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',    x: 5,   y: 1, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 5,   y: 1, z: -22, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',    x: -5,  y: 2, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 0,   y: 1, z: -40, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',    x: 0,   y: 1, z: -48, w: 3, h: 0.5, d: 3 },
    { type: 'static',    x: 0,   y: 2, z: -58, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'crusher', x: -5, y: 4, z: -30, range: 4, speed: 3 }],
  enemies: [
    { type: 'ghost', x: 0, y: 3, z: -18, speed: 2, range: 8 },
    { type: 'ghost', x: 0, y: 3, z: -44, speed: 2, range: 8 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: -5, y: 3.5, z: -30 },
    { x: 0, y: 3.5, z: -58 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[44] = {
  world: 6, stage: 44,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',      x: 4,   y: 1, z: -10, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: 4,   y: 1, z: -10, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -4,  y: 2, z: -18, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,   y: 3, z: -26, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 2, z: -34, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: 0,   y: 2, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 2, z: -52, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',      x: 0,   y: 3, z: -62, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'crusher', x: 0, y: 4, z: -22, range: 4, speed: 3 },
    { type: 'crusher', x: 0, y: 4, z: -46, range: 4, speed: 3 },
  ],
  enemies: [
    { type: 'ghost', x: 0, y: 3, z: -30, speed: 2, range: 8 },
  ],
  coins: [
    { x: 4, y: 2.5, z: -10 },
    { x: 0, y: 4.5, z: -26 },
    { x: 0, y: 4.5, z: -62 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[45] = {
  world: 6, stage: 45,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',   x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',   x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',   x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static',   x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',   x: -5,  y: 3, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'moving',   x: 0,   y: 3, z: -40, w: 3, h: 0.5, d: 3, axis: 'x', range: 4, speed: 2.5 },
    { type: 'static',   x: 5,   y: 4, z: -50, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',   x: 5,   y: 4, z: -50, w: 3, h: 0.5, d: 3 },
    { type: 'static',   x: 0,   y: 4, z: -60, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'crusher', x: 5,  y: 4, z: -22, range: 4, speed: 3 },
    { type: 'crusher', x: -5, y: 4, z: -30, range: 4, speed: 3 },
  ],
  enemies: [
    { type: 'ghost', x: 0, y: 3, z: -16, speed: 2, range: 8 },
    { type: 'ghost', x: 0, y: 4, z: -45, speed: 2.5, range: 8 },
    { type: 'stomper', x: 5, y: 5, z: -50, range: 4 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: -5, y: 4.5, z: -30 },
    { x: 0, y: 5.5, z: -60 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[46] = {
  world: 6, stage: 46,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'static',      x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'disappearing',x: -5,  y: 2, z: -22, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,   y: 3, z: -30, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 3, z: -40, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 5,   y: 4, z: -50, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: -5,  y: 5, z: -58, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: 0,   y: 5, z: -66, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'crusher', x: 0, y: 5, z: -26, range: 4, speed: 3.5 },
    { type: 'crusher', x: 0, y: 5, z: -54, range: 4, speed: 3.5 },
  ],
  enemies: [
    { type: 'ghost',   x: 0, y: 3, z: -18, speed: 2.5, range: 8 },
    { type: 'stomper', x: 0, y: 4, z: -30, range: 4 },
    { type: 'ghost',   x: 0, y: 5, z: -55, speed: 2.5, range: 8 },
  ],
  coins: [
    { x: -5, y: 3.5, z: -22 },
    { x: 0, y: 4.5, z: -30 },
    { x: 5, y: 5.5, z: -50 },
    { x: 0, y: 6.5, z: -66 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 4, z: -30, isMidpoint: true },
  ],
};

stages[47] = {
  world: 6, stage: 47,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'static',      x: 5,   y: 2, z: -24, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: -5,  y: 2, z: -24, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 3, z: -32, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'moving',      x: 0,   y: 3, z: -42, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 5,   y: 4, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 5, z: -60, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: 0,   y: 5, z: -70, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'crusher', x: -5, y: 4, z: -24, range: 4, speed: 3.5 },
    { type: 'crusher', x: 0,  y: 5, z: -46, range: 4, speed: 4 },
  ],
  enemies: [
    { type: 'ghost',   x: 0, y: 3, z: -18, speed: 2.5, range: 8 },
    { type: 'stomper', x: 5, y: 5, z: -52, range: 4 },
    { type: 'ghost',   x: 0, y: 5, z: -65, speed: 3, range: 10 },
    { type: 'patroller', x: 0, y: 6, z: -70, range: 3, speed: 3 },
  ],
  coins: [
    { x: -5, y: 3.5, z: -24 },
    { x: 0, y: 4.5, z: -32 },
    { x: -5, y: 6.5, z: -60 },
    { x: 0, y: 6.5, z: -70 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -5, y: 3, z: -24, isMidpoint: true },
  ],
};

stages[48] = {
  world: 6, stage: 48,
  skyColor: 0x222233, fogColor: 0x222233, fogDensity: 0.02,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3 },
    { type: 'static',      x: 6,   y: 2, z: -24, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: -6,  y: 2, z: -24, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 3, z: -34, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 4, z: -44, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3.5 },
    { type: 'static',      x: 6,   y: 5, z: -54, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 6,   y: 5, z: -54, w: 3, h: 0.5, d: 3, isFake: true },
    { type: 'static',      x: -6,  y: 5, z: -54, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 6, z: -64, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: 0,   y: 6, z: -74, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 4 },
    { type: 'static',      x: 0,   y: 6, z: -84, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 6, z: -94, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'crusher', x: -6, y: 4, z: -24, range: 4, speed: 3.5 },
    { type: 'crusher', x: 0,  y: 5, z: -48, range: 4, speed: 4 },
    { type: 'crusher', x: 0,  y: 7, z: -68, range: 4, speed: 4 },
  ],
  enemies: [
    { type: 'ghost',     x: 0,  y: 3, z: -18, speed: 2.5, range: 8 },
    { type: 'stomper',   x: 0,  y: 4, z: -34, range: 4 },
    { type: 'ghost',     x: -6, y: 5, z: -54, speed: 3, range: 10 },
    { type: 'patroller', x: 0,  y: 6, z: -74, range: 3, speed: 3.5 },
    { type: 'turret',    x: 0,  y: 7, z: -94, fireRate: 1.0 },
  ],
  coins: [
    { x: -6, y: 3.5, z: -24 },
    { x: 0, y: 4.5, z: -34 },
    { x: -6, y: 6.5, z: -54 },
    { x: 0, y: 7.5, z: -84 },
    { x: 0, y: 7.5, z: -94 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -6, y: 3, z: -24, isMidpoint: true },
  ],
};

// ─── World 7: Space Station (Stages 49–56) ─────────────────────────────────

stages[49] = {
  world: 7, stage: 49,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'bouncy', x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, bounceForce: 6 },
    { type: 'static', x: 0,  y: 4, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'bouncy', x: 0,  y: 2, z: -32, w: 3, h: 0.5, d: 3, bounceForce: 5 },
    { type: 'static', x: 0,  y: 2, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 0, y: 5.5, z: -22 },
    { x: 0, y: 3.5, z: -32 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[50] = {
  world: 7, stage: 50,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'bouncy', x: 5,  y: 0, z: -12, w: 3, h: 0.5, d: 3, bounceForce: 7 },
    { type: 'static', x: 5,  y: 6, z: -20, w: 3, h: 0.5, d: 3 },
    { type: 'bouncy', x: -5, y: 3, z: -30, w: 3, h: 0.5, d: 3, bounceForce: 6 },
    { type: 'static', x: -5, y: 5, z: -40, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 3, z: -50, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 5, y: 1.5, z: -12 },
    { x: 5, y: 7.5, z: -20 },
    { x: -5, y: 6.5, z: -40 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[51] = {
  world: 7, stage: 51,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',  x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 1.5 },
    { type: 'bouncy',  x: 5,  y: 0, z: -22, w: 3, h: 0.5, d: 3, bounceForce: 7 },
    { type: 'static',  x: 5,  y: 5, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 3, z: -42, w: 3, h: 0.5, d: 3, axis: 'y', range: 3, speed: 1.5 },
    { type: 'static',  x: 0,  y: 4, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'laser', x: 0, y: 2, z: -27, w: 10, dir: 'x', speed: 1.5 }],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 6.5, z: -32 },
    { x: 0, y: 5.5, z: -52 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[52] = {
  world: 7, stage: 52,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'bouncy',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, bounceForce: 7 },
    { type: 'static',      x: 5,   y: 6, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 4, z: -30, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'bouncy',      x: 0,   y: 2, z: -40, w: 3, h: 0.5, d: 3, bounceForce: 8 },
    { type: 'static',      x: 0,   y: 7, z: -50, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 4, z: -60, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'laser', x: 0, y: 2, z: -17, w: 10, dir: 'x', speed: 2 },
    { type: 'laser', x: 0, y: 3, z: -45, w: 10, dir: '-x', speed: 2 },
  ],
  enemies: [{ type: 'patroller', x: 5, y: 6.5, z: -22, range: 3, speed: 2 }],
  coins: [
    { x: 5, y: 7.5, z: -22 },
    { x: -5, y: 5.5, z: -30 },
    { x: 0, y: 8.5, z: -50 },
    { x: 0, y: 5.5, z: -60 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[53] = {
  world: 7, stage: 53,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',  x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'bouncy',  x: 5,   y: 0, z: -22, w: 3, h: 0.5, d: 3, bounceForce: 7 },
    { type: 'static',  x: 5,   y: 6, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: -5,  y: 4, z: -42, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'bouncy',  x: 0,   y: 2, z: -52, w: 3, h: 0.5, d: 3, bounceForce: 8 },
    { type: 'static',  x: 0,   y: 7, z: -62, w: 3, h: 0.5, d: 3 },
    { type: 'static',  x: 0,   y: 5, z: -72, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'laser', x: 0, y: 2, z: -17, w: 10, dir: 'x', speed: 2 },
    { type: 'laser', x: 0, y: 3, z: -37, w: 10, dir: '-x', speed: 2 },
    { type: 'laser', x: 0, y: 3, z: -57, w: 10, dir: 'x', speed: 2.5 },
  ],
  enemies: [
    { type: 'patroller', x: 5, y: 6.5, z: -32, range: 3, speed: 2.5 },
    { type: 'turret',    x: 0, y: 8, z: -62, fireRate: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 7.5, z: -32 },
    { x: 0, y: 8.5, z: -62 },
    { x: 0, y: 6.5, z: -72 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[54] = {
  world: 7, stage: 54,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'bouncy',      x: 5,   y: 0, z: -22, w: 3, h: 0.5, d: 3, bounceForce: 8 },
    { type: 'disappearing',x: -5,  y: 7, z: -30, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: 0,   y: 5, z: -38, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 5, z: -48, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'bouncy',      x: 5,   y: 3, z: -58, w: 3, h: 0.5, d: 3, bounceForce: 8 },
    { type: 'static',      x: 5,   y: 8, z: -68, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 5, z: -78, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'laser', x: 0, y: 3, z: -17, w: 10, dir: 'x', speed: 2.5 },
    { type: 'laser', x: 0, y: 5, z: -43, w: 10, dir: '-x', speed: 2.5 },
    { type: 'laser', x: 0, y: 4, z: -63, w: 10, dir: 'x', speed: 3 },
  ],
  enemies: [
    { type: 'patroller', x: 0,  y: 5.5, z: -38, range: 3, speed: 3 },
    { type: 'turret',    x: 5,  y: 9,   z: -68, fireRate: 1.2 },
    { type: 'chaser',    x: 0,  y: 5.5, z: -48, speed: 3 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: -5, y: 8.5, z: -30 },
    { x: 0, y: 6.5, z: -38 },
    { x: 5, y: 9.5, z: -68 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 0, y: 6, z: -38, isMidpoint: true },
  ],
};

stages[55] = {
  world: 7, stage: 55,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'bouncy',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, bounceForce: 8 },
    { type: 'static',      x: 5,   y: 6, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 4, z: -30, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 4, z: -40, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'bouncy',      x: 5,   y: 2, z: -50, w: 3, h: 0.5, d: 3, bounceForce: 9 },
    { type: 'static',      x: 5,   y: 8, z: -60, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 6, z: -68, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: 0,   y: 6, z: -78, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'laser', x: 0, y: 3, z: -17, w: 10, dir: 'x', speed: 2.5 },
    { type: 'laser', x: 0, y: 4, z: -35, w: 10, dir: '-x', speed: 3 },
    { type: 'laser', x: 0, y: 5, z: -55, w: 10, dir: 'x', speed: 3 },
  ],
  enemies: [
    { type: 'patroller', x: 5, y: 6.5, z: -22, range: 3, speed: 3 },
    { type: 'chaser',    x: 0, y: 4.5, z: -40, speed: 3 },
    { type: 'turret',    x: 5, y: 9,   z: -60, fireRate: 1.2 },
    { type: 'patroller', x: 0, y: 7,   z: -78, range: 3, speed: 3.5 },
  ],
  coins: [
    { x: 5, y: 7.5, z: -22 },
    { x: -5, y: 5.5, z: -30 },
    { x: 5, y: 9.5, z: -60 },
    { x: 0, y: 7.5, z: -78 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: -5, y: 5, z: -30, isMidpoint: true },
  ],
};

stages[56] = {
  world: 7, stage: 56,
  skyColor: 0x000011, fogColor: 0x000011, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3 },
    { type: 'bouncy',      x: 6,   y: 0, z: -24, w: 3, h: 0.5, d: 3, bounceForce: 9 },
    { type: 'static',      x: 6,   y: 7, z: -34, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -6,  y: 5, z: -44, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 5, z: -54, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3.5 },
    { type: 'bouncy',      x: 6,   y: 3, z: -64, w: 3, h: 0.5, d: 3, bounceForce: 9 },
    { type: 'disappearing',x: -6,  y: 9, z: -72, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'static',      x: 0,   y: 8, z: -82, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 7, z: -92, w: 8, h: 0.5, d: 5 },
  ],
  hazards: [
    { type: 'laser', x: 0, y: 3, z: -19, w: 10, dir: 'x', speed: 3 },
    { type: 'laser', x: 0, y: 5, z: -39, w: 10, dir: '-x', speed: 3 },
    { type: 'laser', x: 0, y: 4, z: -59, w: 10, dir: 'x', speed: 3.5 },
    { type: 'laser', x: 0, y: 5, z: -77, w: 10, dir: '-x', speed: 3.5 },
  ],
  enemies: [
    { type: 'patroller', x: 6,  y: 7.5, z: -34, range: 3, speed: 3 },
    { type: 'chaser',    x: -6, y: 5.5, z: -44, speed: 3.5 },
    { type: 'turret',    x: 0,  y: 9.5, z: -82, fireRate: 1.0 },
    { type: 'turret',    x: 0,  y: 8.5, z: -92, fireRate: 1.0 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: 6, y: 8.5, z: -34 },
    { x: -6, y: 6.5, z: -44 },
    { x: -6, y: 10.5, z: -72 },
    { x: 0, y: 9.5, z: -82 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 6, y: 8, z: -34, isMidpoint: true },
  ],
};

// ─── World 8: The Void (Stages 57–64) ──────────────────────────────────────

stages[57] = {
  world: 8, stage: 57,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static', x: 0,  y: 0, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 0, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 0,  y: 2, z: -42, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 0, y: 3.5, z: -22 },
    { x: 0, y: 1.5, z: -32 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[58] = {
  world: 8, stage: 58,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',  x: 0,  y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'static',  x: 5,  y: 1, z: -12, w: 3, h: 0.5, d: 3 },
    { type: 'static',  x: -5, y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'moving',  x: 0,  y: 1, z: -32, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',  x: 0,  y: 3, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'static',  x: 0,  y: 2, z: -52, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [{ type: 'windZone', x: 0, y: 2, z: -27, w: 10, h: 5, d: 8, force: 2, dir: 'x' }],
  enemies: [{ type: 'voidWatcher', x: 0, y: 3, z: -22, range: 10, speed: 0 }],
  coins: [
    { x: 5, y: 2.5, z: -12 },
    { x: 0, y: 2.5, z: -32 },
    { x: 0, y: 4.5, z: -42 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[59] = {
  world: 8, stage: 59,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2 },
    { type: 'static',      x: 5,   y: 2, z: -22, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -5,  y: 3, z: -30, w: 3, h: 0.5, d: 3, delay: 1.5 },
    { type: 'static',      x: 0,   y: 2, z: -40, w: 3, h: 0.5, d: 3 },
    { type: 'moving',      x: 0,   y: 3, z: -50, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 2.5 },
    { type: 'static',      x: 0,   y: 3, z: -60, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 10, h: 5, d: 8, force: 2.5, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -45, w: 10, h: 5, d: 8, force: 2.5, dir: '-x' },
  ],
  enemies: [
    { type: 'voidWatcher', x: 0, y: 3, z: -22, range: 10, speed: 0 },
    { type: 'voidWatcher', x: 0, y: 3, z: -40, range: 10, speed: 0 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 3.5, z: -22 },
    { x: 0, y: 3.5, z: -40 },
    { x: 0, y: 4.5, z: -60 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[60] = {
  world: 8, stage: 60,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -12, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 2.5 },
    { type: 'static',      x: -5,  y: 2, z: -22, w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: 5, y: 2, z: -32 } },
    { type: 'static',      x: 5,   y: 2, z: -32, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 3, z: -42, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: 0,   y: 3, z: -52, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 3, z: -62, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -17, w: 10, h: 5, d: 8, force: 3, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -37, w: 10, h: 5, d: 8, force: 3, dir: '-x' },
  ],
  enemies: [
    { type: 'voidWatcher', x: 0, y: 3, z: -22, range: 12, speed: 0 },
    { type: 'voidWatcher', x: 0, y: 3, z: -52, range: 12, speed: 0 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -12 },
    { x: 5, y: 3.5, z: -32 },
    { x: 0, y: 4.5, z: -52 },
    { x: 0, y: 4.5, z: -62 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[61] = {
  world: 8, stage: 61,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'static',      x: 5,   y: 2, z: -24, w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: -5, y: 2, z: -34 } },
    { type: 'static',      x: -5,  y: 2, z: -34, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 3, z: -44, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 3, z: -54, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3 },
    { type: 'static',      x: 5,   y: 4, z: -64, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 4, z: -74, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -19, w: 12, h: 6, d: 8, force: 3, dir: 'x' },
    { type: 'windZone', x: 0, y: 3, z: -49, w: 12, h: 6, d: 8, force: 3, dir: '-x' },
    { type: 'laser', x: 0, y: 2, z: -39, w: 10, dir: 'x', speed: 2 },
  ],
  enemies: [
    { type: 'voidWatcher', x: 5,  y: 2.5, z: -24, range: 12, speed: 0 },
    { type: 'voidWatcher', x: 0,  y: 3.5, z: -44, range: 12, speed: 0 },
    { type: 'patroller',   x: 5,  y: 4.5, z: -64, range: 3, speed: 2.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: -5, y: 3.5, z: -34 },
    { x: 5, y: 5.5, z: -64 },
    { x: 0, y: 5.5, z: -74 },
  ],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
};

stages[62] = {
  world: 8, stage: 62,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 3 },
    { type: 'disappearing',x: 5,   y: 2, z: -24, w: 3, h: 0.5, d: 3, delay: 1.2 },
    { type: 'static',      x: -5,  y: 3, z: -32, w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: 5, y: 3, z: -42 } },
    { type: 'static',      x: 5,   y: 3, z: -42, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 4, z: -52, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'moving',      x: 0,   y: 4, z: -62, w: 3, h: 0.5, d: 3, axis: 'x', range: 5, speed: 3.5 },
    { type: 'static',      x: -5,  y: 5, z: -72, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 5, z: -82, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -19, w: 12, h: 6, d: 8, force: 3.5, dir: '-x' },
    { type: 'windZone', x: 0, y: 4, z: -57, w: 12, h: 6, d: 8, force: 3.5, dir: 'x' },
    { type: 'laser', x: 0, y: 3, z: -37, w: 10, dir: 'x', speed: 2.5 },
    { type: 'laser', x: 0, y: 4, z: -67, w: 10, dir: '-x', speed: 2.5 },
  ],
  enemies: [
    { type: 'voidWatcher', x: -5, y: 3.5, z: -32, range: 12, speed: 0 },
    { type: 'voidWatcher', x: 0,  y: 4.5, z: -52, range: 12, speed: 0 },
    { type: 'patroller',   x: -5, y: 5.5, z: -72, range: 3, speed: 3 },
    { type: 'turret',      x: 0,  y: 6.5, z: -82, fireRate: 1.5 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: 5, y: 4.5, z: -42 },
    { x: -5, y: 6.5, z: -72 },
    { x: 0, y: 6.5, z: -82 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 5, y: 4, z: -42, isMidpoint: true },
  ],
};

stages[63] = {
  world: 8, stage: 63,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0, z: 0,   w: 5, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0, z: -14, w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 3.5 },
    { type: 'disappearing',x: 5,   y: 2, z: -24, w: 3, h: 0.5, d: 3, delay: 1.0 },
    { type: 'static',      x: -5,  y: 3, z: -34, w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: 5, y: 5, z: -44 } },
    { type: 'static',      x: 5,   y: 5, z: -44, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 5, z: -54, w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'moving',      x: 0,   y: 5, z: -64, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 4 },
    { type: 'static',      x: -5,  y: 6, z: -74, w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 5,   y: 7, z: -82, w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'static',      x: 0,   y: 7, z: -92, w: 6, h: 0.5, d: 4 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2, z: -19, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'windZone', x: 0, y: 5, z: -59, w: 12, h: 6, d: 8, force: 4, dir: 'x' },
    { type: 'windZone', x: 0, y: 7, z: -87, w: 12, h: 6, d: 8, force: 4, dir: '-x' },
    { type: 'laser', x: 0, y: 3, z: -29, w: 10, dir: 'x', speed: 3 },
    { type: 'laser', x: 0, y: 5, z: -49, w: 10, dir: '-x', speed: 3 },
    { type: 'laser', x: 0, y: 6, z: -69, w: 10, dir: 'x', speed: 3.5 },
  ],
  enemies: [
    { type: 'voidWatcher', x: -5, y: 3.5, z: -34, range: 14, speed: 0 },
    { type: 'voidWatcher', x: 5,  y: 5.5, z: -44, range: 14, speed: 0 },
    { type: 'patroller',   x: -5, y: 6.5, z: -74, range: 3, speed: 3.5 },
    { type: 'turret',      x: 5,  y: 8.5, z: -82, fireRate: 1.2 },
    { type: 'turret',      x: 0,  y: 8.5, z: -92, fireRate: 1.2 },
  ],
  coins: [
    { x: 0, y: 1.5, z: -14 },
    { x: 5, y: 6.5, z: -44 },
    { x: -5, y: 7.5, z: -74 },
    { x: 0, y: 8.5, z: -92 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
    { x: 5, y: 6, z: -44, isMidpoint: true },
  ],
};

stages[64] = {
  world: 8, stage: 64,
  skyColor: 0x000000, fogColor: 0x000000, fogDensity: 0,
  platforms: [
    { type: 'static',      x: 0,   y: 0,  z: 0,    w: 6, h: 0.5, d: 4 },
    { type: 'moving',      x: 0,   y: 0,  z: -14,  w: 3, h: 0.5, d: 3, axis: 'x', range: 8, speed: 4 },
    { type: 'disappearing',x: 6,   y: 2,  z: -24,  w: 3, h: 0.5, d: 3, delay: 0.9 },
    { type: 'static',      x: -6,  y: 3,  z: -34,  w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: 6, y: 5, z: -46 } },
    { type: 'static',      x: 6,   y: 5,  z: -46,  w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: -6,  y: 5,  z: -56,  w: 3, h: 0.5, d: 3, delay: 0.8 },
    { type: 'moving',      x: 0,   y: 5,  z: -66,  w: 3, h: 0.5, d: 3, axis: 'x', range: 7, speed: 4.5 },
    { type: 'static',      x: 6,   y: 6,  z: -76,  w: 3, h: 0.5, d: 3, portal: true, portalDest: { x: -6, y: 8, z: -88 } },
    { type: 'static',      x: -6,  y: 8,  z: -88,  w: 3, h: 0.5, d: 3 },
    { type: 'disappearing',x: 0,   y: 8,  z: -98,  w: 3, h: 0.5, d: 3, delay: 0.7 },
    { type: 'moving',      x: 0,   y: 8,  z: -108, w: 3, h: 0.5, d: 3, axis: 'x', range: 6, speed: 5 },
    { type: 'static',      x: 0,   y: 8,  z: -118, w: 3, h: 0.5, d: 3 },
    { type: 'static',      x: 0,   y: 8,  z: -128, w: 10, h: 0.5, d: 6 },
  ],
  hazards: [
    { type: 'windZone', x: 0, y: 2,  z: -19,  w: 14, h: 6, d: 8, force: 4,   dir: '-x' },
    { type: 'windZone', x: 0, y: 5,  z: -51,  w: 14, h: 6, d: 8, force: 4.5, dir: 'x' },
    { type: 'windZone', x: 0, y: 8,  z: -103, w: 14, h: 6, d: 8, force: 5,   dir: '-x' },
    { type: 'laser', x: 0, y: 3, z: -29,  w: 12, dir: 'x',  speed: 3.5 },
    { type: 'laser', x: 0, y: 5, z: -61,  w: 12, dir: '-x', speed: 3.5 },
    { type: 'laser', x: 0, y: 7, z: -93,  w: 12, dir: 'x',  speed: 4 },
    { type: 'laser', x: 0, y: 8, z: -113, w: 12, dir: '-x', speed: 4 },
  ],
  enemies: [
    { type: 'voidWatcher', x: -6, y: 3.5, z: -34,  range: 16, speed: 0 },
    { type: 'voidWatcher', x: 6,  y: 5.5, z: -46,  range: 16, speed: 0 },
    { type: 'voidWatcher', x: -6, y: 8.5, z: -88,  range: 16, speed: 0 },
    { type: 'patroller',   x: 0,  y: 8.5, z: -118, range: 4, speed: 4 },
    { type: 'turret',      x: -5, y: 9.5, z: -128, fireRate: 0.8 },
    { type: 'turret',      x: 5,  y: 9.5, z: -128, fireRate: 0.8 },
    { type: 'chaser',      x: 0,  y: 9,   z: -108, speed: 4 },
  ],
  coins: [
    { x: 0,  y: 1.5,  z: -14  },
    { x: 6,  y: 6.5,  z: -46  },
    { x: -6, y: 9.5,  z: -88  },
    { x: 0,  y: 9.5,  z: -98  },
    { x: 0,  y: 9.5,  z: -118 },
    { x: 0,  y: 9.5,  z: -128 },
  ],
  checkpoints: [
    { x: 0,  y: 1, z: 0,   isMidpoint: false },
    { x: 6,  y: 6, z: -46, isMidpoint: true  },
  ],
};
