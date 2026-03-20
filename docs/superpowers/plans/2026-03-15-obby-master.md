# Obby Master Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 3D browser obstacle course game with 64 stages, physics, enemies, weapons, shop, and procedural audio — playable by opening `index.html`.

**Architecture:** Vanilla JS ES modules, no build step. Physics runs on a fixed 60Hz tick decoupled from the render loop. All game entities (platforms, hazards, enemies) are plain JS objects defined in `world.js` and driven by per-module update functions called each physics tick.

**Tech Stack:** Three.js (WebGL renderer), custom AABB physics, Web Audio API, localStorage

---

## Chunk 1: Foundation — Game Loop, Renderer, Physics, Player

### Task 1: Project scaffold

**Files:**
- Create: `index.html`
- Create: `src/main.js`

- [ ] Create `index.html` — loads Three.js from CDN, imports `src/main.js` as a module, sets canvas to full viewport

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Obby Master</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #000; overflow: hidden; }
    canvas { display: block; }
  </style>
</head>
<body>
  <script type="importmap">
    { "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.161/build/three.module.js" } }
  </script>
  <script type="module" src="src/main.js"></script>
</body>
</html>
```

- [ ] Create `src/main.js` — init Three.js scene, camera, renderer; confirm blank window opens in browser

```js
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 5, 10);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

renderer.setAnimationLoop(() => renderer.render(scene, camera));
```

- [ ] Open `index.html` in browser — confirm sky-blue background, no console errors
- [ ] Commit: `git add index.html src/main.js && git commit -m "feat: scaffold project with Three.js renderer"`

---

### Task 2: Fixed-timestep game loop

**Files:**
- Modify: `src/main.js`

- [ ] Replace `setAnimationLoop` with a fixed 60Hz physics tick + uncapped render loop:

```js
const TICK_MS = 1000 / 60;
let lastTime = 0;
let accumulator = 0;

function gameLoop(timestamp) {
  const dt = Math.min(timestamp - lastTime, 100); // clamp spike
  lastTime = timestamp;
  accumulator += dt;

  while (accumulator >= TICK_MS) {
    tick(TICK_MS / 1000); // physics update, dt in seconds
    accumulator -= TICK_MS;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}

function tick(dt) {
  // physics updates go here
}

requestAnimationFrame(gameLoop);
```

- [ ] Confirm browser still renders, no console errors
- [ ] Commit: `git commit -m "feat: fixed 60Hz physics tick decoupled from render"`

---

### Task 3: AABB physics engine

**Files:**
- Create: `src/physics.js`

- [ ] Create `src/physics.js` with AABB types and sweep collision:

```js
// AABB: { x, y, z, w, h, d }  (center + half-extents)

export function aabbOverlap(a, b) {
  return (
    Math.abs(a.x - b.x) < a.w + b.w &&
    Math.abs(a.y - b.y) < a.h + b.h &&
    Math.abs(a.z - b.z) < a.d + b.d
  );
}

// Returns MTV (minimum translation vector) or null if no overlap
export function aabbMTV(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  const ox = a.w + b.w - Math.abs(dx);
  const oy = a.h + b.h - Math.abs(dy);
  const oz = a.d + b.d - Math.abs(dz);
  if (ox <= 0 || oy <= 0 || oz <= 0) return null;
  // Return smallest overlap axis
  if (ox <= oy && ox <= oz) return { axis: 'x', depth: ox * Math.sign(dx) };
  if (oy <= ox && oy <= oz) return { axis: 'y', depth: oy * Math.sign(dy) };
  return { axis: 'z', depth: oz * Math.sign(dz) };
}
```

- [ ] Open browser console and manually test: `import('./src/physics.js').then(m => console.log(m.aabbOverlap({x:0,y:0,z:0,w:1,h:1,d:1},{x:0.5,y:0,z:0,w:1,h:1,d:1})))` — expect `true`
- [ ] Commit: `git commit -m "feat: AABB overlap and MTV physics utilities"`

---

### Task 4: Player entity

**Files:**
- Create: `src/player.js`

- [ ] Create `src/player.js` — player state, mesh, WASD+Space input, gravity, velocity:

```js
import * as THREE from 'three';

export const PLAYER_W = 0.4;
export const PLAYER_H = 0.8;
export const PLAYER_D = 0.4;

const GRAVITY = -28;
const WALK_SPEED = 6;
const JUMP_FORCE = 10;

export function createPlayer(scene) {
  const geo = new THREE.BoxGeometry(PLAYER_W * 2, PLAYER_H * 2, PLAYER_D * 2);
  const mat = new THREE.MeshLambertMaterial({ color: 0x4488ff });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  scene.add(mesh);

  const state = {
    mesh,
    pos: new THREE.Vector3(0, 2, 0),
    vel: new THREE.Vector3(),
    grounded: false,
    // state machine
    mode: 'grounded', // grounded | jumping | dead
    // inputs (set by input.js)
    input: { left: false, right: false, forward: false, back: false, jump: false },
  };

  return state;
}

export function updatePlayer(player, dt, colliders) {
  const { input, vel, pos } = player;

  // Horizontal movement (relative to camera yaw handled in main.js)
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveZ = (input.back ? 1 : 0) - (input.forward ? 1 : 0);
  vel.x = moveX * WALK_SPEED;
  vel.z = moveZ * WALK_SPEED;

  // Gravity
  vel.y += GRAVITY * dt;

  // Jump
  if (input.jump && player.grounded) {
    vel.y = JUMP_FORCE;
    player.grounded = false;
    player.mode = 'jumping';
    input.jump = false;
  }

  // Integrate position
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;

  // Resolve collisions (imported from collision step)
  player.grounded = false;
  resolveCollisions(player, colliders);

  player.mesh.position.copy(pos);
}

function resolveCollisions(player, colliders) {
  // implemented in Task 7 when platforms exist
}
```

- [ ] Import and wire `createPlayer` / `updatePlayer` into `main.js` tick loop
- [ ] Confirm player box appears in scene; verify it falls due to gravity
- [ ] Commit: `git commit -m "feat: player entity with gravity and WASD input"`

---

### Task 5: Keyboard input

**Files:**
- Create: `src/input.js`

- [ ] Create `src/input.js` — tracks keydown/keyup state, exposes an input object:

```js
const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });

export function readInput(player) {
  player.input.forward = !!(keys['KeyW'] || keys['ArrowUp']);
  player.input.back    = !!(keys['KeyS'] || keys['ArrowDown']);
  player.input.left    = !!(keys['KeyA'] || keys['ArrowLeft']);
  player.input.right   = !!(keys['KeyD'] || keys['ArrowRight']);
  if (keys['Space'] && !player.input.jumpHeld) {
    player.input.jump = true;
  }
  player.input.jumpHeld = !!keys['Space'];
}
```

- [ ] Call `readInput(player)` at the start of each `tick()` in `main.js`
- [ ] Test in browser: player moves left/right/forward/back with WASD
- [ ] Commit: `git commit -m "feat: keyboard input for player movement"`

---

### Task 6: Third-person camera

**Files:**
- Create: `src/camera.js`

- [ ] Create `src/camera.js` — third-person follow cam with mouse-drag orbit:

```js
const CAM_DIST = 5;
const CAM_HEIGHT = 2;
let yaw = 0;

export function initCamera(canvas) {
  let dragging = false;
  let lastX = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; });
  canvas.addEventListener('mouseup', () => { dragging = false; });
  canvas.addEventListener('mousemove', e => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.005;
    lastX = e.clientX;
  });
}

export function updateCamera(camera, playerPos) {
  camera.position.x = playerPos.x + Math.sin(yaw) * CAM_DIST;
  camera.position.z = playerPos.z + Math.cos(yaw) * CAM_DIST;
  camera.position.y = playerPos.y + CAM_HEIGHT;
  camera.lookAt(playerPos.x, playerPos.y + 0.5, playerPos.z);
}

export function getCameraYaw() { return yaw; }
```

- [ ] Wire into `main.js` render loop: call `updateCamera(camera, player.pos)` before render
- [ ] Update player horizontal movement to use camera yaw (rotate `moveX/moveZ` by yaw)
- [ ] Test: camera follows player, mouse drag orbits
- [ ] Commit: `git commit -m "feat: third-person follow camera with mouse orbit"`

---

### Task 7: Static platform collision

**Files:**
- Create: `src/platforms.js`
- Modify: `src/player.js`

- [ ] Create `src/platforms.js` — static platform factory:

```js
import * as THREE from 'three';

export function createStaticPlatform(scene, x, y, z, w, h, d, color = 0x44aa44) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return { mesh, aabb: { x, y, z, w: w/2, h: h/2, d: d/2 }, type: 'static' };
}
```

- [ ] Implement `resolveCollisions` in `player.js` using `aabbMTV` from `physics.js`:

```js
import { aabbMTV } from './physics.js';

function resolveCollisions(player, colliders) {
  const pBox = {
    x: player.pos.x, y: player.pos.y, z: player.pos.z,
    w: PLAYER_W, h: PLAYER_H, d: PLAYER_D,
  };
  for (const col of colliders) {
    const mtv = aabbMTV(pBox, col.aabb);
    if (!mtv) continue;
    player.pos[mtv.axis] += mtv.depth;
    pBox[mtv.axis] += mtv.depth;
    if (mtv.axis === 'y' && mtv.depth > 0) {
      player.grounded = true;
      player.vel.y = 0;
      player.mode = 'grounded';
    } else if (mtv.axis === 'y' && mtv.depth < 0) {
      player.vel.y = 0; // hit ceiling
    }
  }
}
```

- [ ] Add a test floor platform in `main.js` (large static slab at y=0)
- [ ] Test: player lands on floor, does not fall through, can jump and land again
- [ ] Commit: `git commit -m "feat: AABB platform collision and grounded detection"`

---

### Task 8: Lighting

**Files:**
- Modify: `src/main.js`

- [ ] Add directional light + ambient light to scene:

```js
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 1.0);
sun.position.set(10, 20, 10);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
scene.add(sun);
```

- [ ] Confirm platforms and player receive/cast shadows correctly
- [ ] Commit: `git commit -m "feat: directional light and shadows"`

---

## Chunk 2: World System, All Platform Types & Hazards

### Task 9: World/stage loader

**Files:**
- Create: `src/world.js`

- [ ] Define the stage data schema and a stub for World 1 Stage 1 in `src/world.js`:

```js
// Stage data schema:
// {
//   world: Number, stage: Number,
//   skyColor: Hex, fogColor: Hex, fogDensity: Number,
//   platforms: [{ type, x, y, z, w, h, d, ...options }],
//   hazards:   [{ type, ...options }],
//   enemies:   [{ type, ...options }],
//   coins:     [{ x, y, z }],
//   checkpoints: [{ x, y, z, isMidpoint }],
// }

export const stages = [];

// World 1, Stage 1 — Grassy Meadow intro
stages.push({
  world: 1, stage: 1,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0, y: 0, z: 0, w: 4, h: 0.5, d: 4 },
    { type: 'static', x: 4, y: 0, z: 0, w: 2, h: 0.5, d: 2 },
    { type: 'static', x: 8, y: 1, z: 0, w: 2, h: 0.5, d: 2 },
  ],
  hazards: [],
  enemies: [],
  coins: [{ x: 4, y: 1.5, z: 0 }],
  checkpoints: [{ x: 0, y: 1, z: 0, isMidpoint: false }],
});
```

- [ ] Create `loadStage(stageIndex, scene)` function in `world.js` that clears the scene and builds platforms/hazards/enemies/coins/checkpoints from stage data
- [ ] Call `loadStage(0, scene)` from `main.js` on startup
- [ ] Test: stage 1 geometry appears, player can walk on platforms
- [ ] Commit: `git commit -m "feat: world loader with stage data format"`

---

### Task 10: Moving platform

**Files:**
- Modify: `src/platforms.js`

- [ ] Add moving platform (linear/circular/pendulum) to `platforms.js`:

```js
export function createMovingPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, path: 'linear'|'circular'|'pendulum', axis, range, speed }
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: 0x4477cc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'moving',
    origin: new THREE.Vector3(opts.x, opts.y, opts.z),
    opts, t: 0,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
  };
}

export function updateMovingPlatform(p, dt) {
  p.t += dt;
  const { opts, origin } = p;
  let offset = 0;
  if (opts.path === 'linear') offset = Math.sin(p.t * opts.speed) * opts.range;
  if (opts.path === 'pendulum') offset = Math.sin(p.t * opts.speed) * opts.range;
  // circular handled separately if needed
  const newPos = origin.clone();
  newPos[opts.axis] += offset;
  p.mesh.position.copy(newPos);
  p.aabb.x = newPos.x; p.aabb.y = newPos.y; p.aabb.z = newPos.z;
}
```

- [ ] Add `updateMovingPlatform` calls in the tick loop for all active moving platforms
- [ ] Add a moving platform to Stage 1 data for testing
- [ ] Test: platform moves back and forth, player rides it correctly
- [ ] Commit: `git commit -m "feat: moving platform (linear/pendulum path)"`

---

### Task 11: Disappearing platform

**Files:**
- Modify: `src/platforms.js`

- [ ] Add disappearing platform (visible 2s → fade 0.5s → invisible 1.5s → repeat):

```js
export function createDisappearingPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, offset: Number }  offset staggers cycle start
  const mat = new THREE.MeshLambertMaterial({ color: 0xaa6600, transparent: true });
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  const p = {
    mesh, mat, type: 'disappearing',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
    t: opts.offset || 0, solid: true,
  };
  return p;
}

export function updateDisappearingPlatform(p, dt) {
  const CYCLE = 2 + 0.5 + 1.5; // 4s total
  p.t = (p.t + dt) % CYCLE;
  if (p.t < 2) {
    p.solid = true; p.mat.opacity = 1;
  } else if (p.t < 2.5) {
    p.solid = true; // still solid during fade
    p.mat.opacity = 1 - (p.t - 2) / 0.5;
  } else {
    p.solid = false; p.mat.opacity = 0;
  }
}
```

- [ ] Skip collision for disappearing platforms when `p.solid === false`
- [ ] Commit: `git commit -m "feat: disappearing platform with fade cycle"`

---

### Task 12: Falling, Bouncy, Conveyor platforms

**Files:**
- Modify: `src/platforms.js`

- [ ] **Falling platform** — shakes 0.75s on first contact, then drops, resets after 5s:

```js
export function createFallingPlatform(scene, opts) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xcc4400 });
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'falling',
    origin: new THREE.Vector3(opts.x, opts.y, opts.z),
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
    state: 'idle', // idle | shaking | falling | resetting
    t: 0,
  };
}

export function triggerFallingPlatform(p) {
  if (p.state === 'idle') { p.state = 'shaking'; p.t = 0; }
}

export function updateFallingPlatform(p, dt) {
  if (p.state === 'shaking') {
    p.t += dt;
    // red glow handled via emissive in real impl
    p.mesh.position.x = p.origin.x + (Math.random() - 0.5) * 0.05;
    if (p.t > 0.75) p.state = 'falling';
  } else if (p.state === 'falling') {
    p.t += dt;
    p.mesh.position.y -= 8 * dt;
    p.aabb.y = p.mesh.position.y;
    if (p.t > 5) { p.state = 'resetting'; p.mesh.position.copy(p.origin); p.aabb.y = p.origin.y; }
  } else if (p.state === 'resetting') {
    p.state = 'idle'; p.t = 0;
  }
}
```

- [ ] **Bouncy platform** — on player contact from above, apply `vel.y = JUMP_FORCE * 1.8`:

```js
// In resolveCollisions, after detecting y-top collision:
if (collider.type === 'bouncy') {
  player.vel.y = JUMP_FORCE * 1.8;
  player.grounded = false;
}
```

- [ ] **Conveyor** — add platform velocity offset to player `vel.x/vel.z` when grounded on it:

```js
// In resolveCollisions, when grounded on conveyor:
if (collider.type === 'conveyor') {
  player.vel[collider.axis] += collider.speed;
}
```

- [ ] Test each type in browser by adding one to Stage 1
- [ ] Commit: `git commit -m "feat: falling, bouncy, conveyor platform types"`

---

### Task 13: Tilt, Teleporter, Wrap Portal, Fake Floor platforms

**Files:**
- Modify: `src/platforms.js`

- [ ] **Tilt** — rotates ±30° on long axis when player stands on it; adjust player position accordingly
- [ ] **Teleporter** — on player AABB overlap with entry pad, teleport player to exit, zero velocity
- [ ] **Wrap-around Portal** — same as Teleporter but preserve and remap velocity to exit orientation
- [ ] **Fake Floor** — looks static; collapses immediately on Hammer strike OR after 2s of standing on it; one-time, no reset
- [ ] Add each type to `platforms.js` with corresponding `create*` and `update*` functions
- [ ] Test each in browser
- [ ] Commit: `git commit -m "feat: tilt, teleporter, portal, fake floor platform types"`

---

### Task 14: Gravity Flip Zone

**Files:**
- Modify: `src/platforms.js`
- Modify: `src/player.js`

- [ ] Create gravity flip zone as an invisible trigger volume:

```js
export function createGravityFlipZone(scene, opts) {
  // invisible — no mesh (or wireframe debug mesh)
  return {
    type: 'gravityFlipZone',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
  };
}
```

- [ ] In `updatePlayer`, track `player.inGravityZone` by checking overlap each tick
- [ ] Implement stacking rule: if `player.inGravityZone && player.gravityFlipActive` → normal gravity; if only one is true → flipped gravity
- [ ] Test: player gravity inverts when entering zone, restores on exit
- [ ] Commit: `git commit -m "feat: gravity flip zone trigger with stacking rule"`

---

### Task 15: Hazards

**Files:**
- Create: `src/hazards.js`

- [ ] Create `src/hazards.js` with all hazard types. Each hazard has `update(dt)` and an AABB for kill detection. On player overlap → call `killPlayer(player)`:

```js
// Kill Brick — static red block, instant kill on touch
export function createKillBrick(scene, x, y, z, w, h, d) { ... }

// Lava — animated plane, instant kill
export function createLava(scene, opts) { ... }
export function updateLava(lava, dt) { /* animate shader/position */ }

// Spinning Blades — rotates around center at fixed RPM
export function createSpinningBlades(scene, opts) { ... }
export function updateSpinningBlades(blade, dt) { blade.mesh.rotation.y += blade.rpm * dt; }

// Crusher — slams vertically or horizontally at fixed interval
export function createCrusher(scene, opts) { ... }
export function updateCrusher(crusher, dt) { ... }

// Laser — beam toggles on/off on configurable timer
export function createLaser(scene, opts) { ... }
export function updateLaser(laser, dt) { ... }

// Wind Zone — trigger volume, pushes player, does NOT kill
export function createWindZone(scene, opts) { ... }
export function applyWind(windZone, player) {
  // adds opts.force vector to player.vel each tick they overlap
}

// Falling Debris (World 2) — random blocks fall from above
export function createFallingDebrisEmitter(scene, opts) { ... }
export function updateFallingDebris(emitter, dt, killFn) { ... }
```

- [ ] Call `killPlayer` on any overlap with a lethal hazard
- [ ] Implement `killPlayer(player)`: set `player.mode = 'dead'`, trigger respawn after 0.8s
- [ ] Test Kill Brick and Lava in browser
- [ ] Commit: `git commit -m "feat: hazard system (kill brick, lava, blades, crusher, laser, wind, debris)"`

---

### Task 16: Checkpoints & localStorage save

**Files:**
- Create: `src/checkpoints.js`

- [ ] Create `src/checkpoints.js`:

```js
const KEYS = {
  stage: 'obby_stage',
  coins: 'obby_coins',
  deaths: 'obby_deaths',
  inventory: 'obby_inventory',
  equipped: 'obby_equipped',
  bestTimes: 'obby_best_times',
};

export function saveCheckpoint(stageIndex) {
  localStorage.setItem(KEYS.stage, stageIndex);
}

export function loadProgress() {
  return {
    stage: parseInt(localStorage.getItem(KEYS.stage) || '1'),
    coins: parseInt(localStorage.getItem(KEYS.coins) || '0'),
    deaths: parseInt(localStorage.getItem(KEYS.deaths) || '0'),
    inventory: JSON.parse(localStorage.getItem(KEYS.inventory) || '[]'),
    equipped: JSON.parse(localStorage.getItem(KEYS.equipped) || '{}'),
    bestTimes: JSON.parse(localStorage.getItem(KEYS.bestTimes) || '{}'),
  };
}

export function saveCoins(coins) { localStorage.setItem(KEYS.coins, coins); }
export function saveDeath(deaths) { localStorage.setItem(KEYS.deaths, deaths); }
```

- [ ] Create checkpoint pads in world loader from stage data; on player overlap → activate (grey → green), save, show popup
- [ ] Wire respawn: on `player.mode === 'dead'` → fade to black 0.4s → respawn at last checkpoint → fade in 0.4s
- [ ] Test: activate checkpoint, close and reopen tab — player starts at saved stage
- [ ] Commit: `git commit -m "feat: checkpoints with localStorage save and respawn"`

---

## Chunk 3: Abilities, Enemies & Weapons

### Task 17: Unlockable abilities system

**Files:**
- Modify: `src/player.js`

- [ ] Add ability flags and cooldown tracking to player state:

```js
// In createPlayer:
abilities: {
  wallJump: false, slide: false, dash: false,
  doubleJump: false, gravityFlip: false, phaseBlink: false,
},
cooldowns: { dash: 0, gravityFlip: 0, phaseBlink: 0 },
doubleJumpUsed: false,
gravityFlipActive: false,
```

- [ ] Unlock abilities when player completes a world (call `unlockAbilitiesForWorld(player, worldNum)`)
- [ ] **Wall Jump** — in `updatePlayer`, if airborne + within 0.5u of a wall + Space pressed:

```js
if (player.abilities.wallJump && !player.grounded && nearWall && input.jump) {
  player.vel.y = JUMP_FORCE;
  player.vel.x = -wallNormal.x * WALK_SPEED;
  input.jump = false;
}
```

- [ ] **Slide** — Shift held + grounded: lower player hitbox height, increase speed 1.5×, slide until release or hit wall
- [ ] **Dash** (E key, 2s cooldown): add 8 units/s velocity in facing direction for 0.3s; does not kill enemies
- [ ] **Double Jump**: second Space press while airborne; reset `doubleJumpUsed` on land
- [ ] **Gravity Flip** (Q key, 5s cooldown): flip `GRAVITY` sign; ceiling becomes floor for 3s or until ceiling landing
- [ ] **Phase Blink** (R key, 8s cooldown): teleport 4u forward; pass through and kill any enemy in path
- [ ] Test each ability in browser after manually unlocking
- [ ] Commit: `git commit -m "feat: all unlockable abilities (wall jump, slide, dash, double jump, gravity flip, phase blink)"`

---

### Task 18: Enemies

**Files:**
- Create: `src/enemies.js`

- [ ] Create `src/enemies.js` with all enemy types:

```js
// Patroller — walks back and forth on platform, fixed patrol path
export function createPatroller(scene, opts) { ... }
export function updatePatroller(e, dt, player, killPlayerFn, earnCoinFn) { ... }

// Turret — fires slow projectile every 3s
export function createTurret(scene, opts) { ... }
export function updateTurret(e, dt, player, killPlayerFn, earnCoinFn) { ... }

// Chaser — detects player within 8u, pursues at 1.2× walk speed; de-aggros at 12u
export function createChaser(scene, opts) { ... }
export function updateChaser(e, dt, player, killPlayerFn, earnCoinFn) { ... }

// Ghost — sine-wave path through platforms (World 6); weapon-only kill; instant kill any contact
export function createGhost(scene, opts) { ... }
export function updateGhost(e, dt, player, killPlayerFn, earnCoinFn) { ... }

// Stomper — jumps every 4s, lands with 3u shockwave
export function createStomper(scene, opts) { ... }
export function updateStomper(e, dt, player, killPlayerFn, earnCoinFn) { ... }

// Void Watcher — invisible until 3u, charges player; only Phase Blink or Void Blade kills it
export function createVoidWatcher(scene, opts) { ... }
export function updateVoidWatcher(e, dt, player, killPlayerFn, earnCoinFn) { ... }
```

- [ ] Stomp kill rule: player must contact top 30% of enemy AABB from above → enemy dies, player bounces 0.5× jump height
- [ ] Ghost special rule: any contact = instant death, cannot be stomped
- [ ] Void Watcher: invisible (`mesh.visible = false`) until `dist(player, e) < 3`
- [ ] Test Patroller and Chaser in browser
- [ ] Commit: `git commit -m "feat: all enemy types with kill/death collision rules"`

---

### Task 19: Weapons

**Files:**
- Create: `src/weapons.js`

- [ ] Create `src/weapons.js` with all 6 weapons; each has `use(player, scene, enemies)`:

```js
// Sword — melee, 1.5u range, 0.5s cooldown
export function createSword() { return { id: 'sword', cooldown: 0, maxCooldown: 0.5 }; }
export function useSword(weapon, player, enemies, killEnemyFn) {
  if (weapon.cooldown > 0) return;
  weapon.cooldown = weapon.maxCooldown;
  for (const e of enemies) {
    if (dist(player.pos, e.pos) < 1.5) killEnemyFn(e);
  }
}

// Blaster — slow energy bolt 8u/s
// Hammer — AOE 3u radius slam on E-key; also breaks Fake Floors
// Boomerang — arc projectile, returns, hits both passes
// Freeze Ray — beam freezes 3s (no kill; melee to finish)
// Void Blade — reveals invisible within 6u; 2u melee kill; one-shots Void Watcher
```

- [ ] Player equips one weapon at a time (stored in `player.equipped.weapon`)
- [ ] Left-click or F key calls `useWeapon(player, scene, enemies)`
- [ ] Hammer break Fake Floors: on use, check for Fake Floor platforms within 3u, collapse them immediately
- [ ] Test Sword in browser against a Patroller
- [ ] Commit: `git commit -m "feat: all weapons (sword, blaster, hammer, boomerang, freeze ray, void blade)"`

---

## Chunk 4: Coins, Shop, Cosmetics, HUD, Audio, Stages & Lobby

### Task 20: Coin pickups

**Files:**
- Create: `src/coins.js`

- [ ] Create `src/coins.js` — coin meshes (small yellow sphere), AABB pickup detection:

```js
export function createCoin(scene, x, y, z) {
  const geo = new THREE.SphereGeometry(0.2, 8, 8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffd700 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return { mesh, pos: { x, y, z }, collected: false };
}

export function updateCoins(coins, player, onCollect) {
  for (const coin of coins) {
    if (coin.collected) continue;
    if (dist3(player.pos, coin.pos) < 0.8) {
      coin.collected = true;
      coin.mesh.visible = false;
      onCollect();
    }
  }
}
```

- [ ] Wire `onCollect` to increment `gameState.coins` and call `saveCoins`
- [ ] Coin spin animation: rotate `coin.mesh.rotation.y` each tick
- [ ] Test: coins collected on contact, total increments
- [ ] Commit: `git commit -m "feat: coin pickups with save"`

---

### Task 21: Shop & cosmetics

**Files:**
- Create: `src/shop.js`
- Create: `src/cosmetics.js`

- [ ] Create `src/shop.js` — shop HTML overlay (CSS popup), item catalog, buy logic:

```js
export const SHOP_ITEMS = [
  { id: 'trail_fire',   type: 'trail',   name: 'Fire Trail',   cost: 10 },
  { id: 'trail_stars',  type: 'trail',   name: 'Stars Trail',  cost: 20 },
  { id: 'trail_ice',    type: 'trail',   name: 'Ice Trail',    cost: 30 },
  { id: 'trail_rainbow',type: 'trail',   name: 'Rainbow Trail',cost: 50 },
  { id: 'skin_lava',    type: 'skin',    name: 'Lava Red',     cost: 50 },
  { id: 'skin_ice',     type: 'skin',    name: 'Ice Blue',     cost: 75 },
  { id: 'skin_neon',    type: 'skin',    name: 'Neon Green',   cost: 100 },
  { id: 'skin_void',    type: 'skin',    name: 'Void Dark',    cost: 150 },
  { id: 'skin_gold',    type: 'skin',    name: 'Golden',       cost: 200 },
  { id: 'pet_slime',    type: 'pet',     name: 'Slime',        cost: 80 },
  { id: 'pet_robot',    type: 'pet',     name: 'Robot',        cost: 120 },
  { id: 'pet_ghost',    type: 'pet',     name: 'Ghost',        cost: 150 },
  { id: 'pet_dragon',   type: 'pet',     name: 'Dragon',       cost: 200 },
  { id: 'pet_phoenix',  type: 'pet',     name: 'Phoenix',      cost: 300 },
  { id: 'pet_voidcat',  type: 'pet',     name: 'Void Cat',     cost: 400 },
  { id: 'weapon_sword',     type: 'weapon', name: 'Sword',     cost: 150 },
  { id: 'weapon_blaster',   type: 'weapon', name: 'Blaster',   cost: 200 },
  { id: 'weapon_hammer',    type: 'weapon', name: 'Hammer',    cost: 250 },
  { id: 'weapon_boomerang', type: 'weapon', name: 'Boomerang', cost: 180 },
  { id: 'weapon_freeze',    type: 'weapon', name: 'Freeze Ray',cost: 220 },
  { id: 'weapon_voidblade', type: 'weapon', name: 'Void Blade',cost: 350 },
  { id: 'util_gravity', type: 'utility', name: 'Gravity Coil', cost: 100 },
  { id: 'util_speed',   type: 'utility', name: 'Speed Coil',   cost: 100 },
];

export function buyItem(itemId, gameState) {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item || gameState.coins < item.cost || gameState.inventory.includes(itemId)) return false;
  gameState.coins -= item.cost;
  gameState.inventory.push(itemId);
  saveCoins(gameState.coins);
  saveInventory(gameState.inventory);
  return true;
}
```

- [ ] Build shop HTML overlay in `src/shop.js` — grid of items, grey out owned, show cost
- [ ] Create `src/cosmetics.js` — trail particle emitter, skin colour swap, pet mesh follower:

```js
// Pet follows 1.5u behind, 0.5u above player
// Bobs while idle, cowers (plays animation) when enemy within 5u
```

- [ ] Test buying Fire Trail, applying to player
- [ ] Commit: `git commit -m "feat: shop, cosmetics (trails, skins, pets), weapons unlock"`

---

### Task 22: HUD

**Files:**
- Create: `src/ui.js`

- [ ] Create `src/ui.js` — HTML overlay HUD (positioned with CSS):

```js
// Elements:
// #hud-stage   — top-center: "Stage 14 / 64" with tier badge colour
// #hud-deaths  — top-center below stage: skull + count
// #hud-coins   — top-right: coin icon + amount
// #hud-timer   — top-left: speedrun timer (toggle in pause)
// #hud-abilities — bottom-center: ability icons (unlocked only), cooldown ring
// #hud-weapon  — bottom-right: weapon icon
// #hud-pet     — bottom-right above weapon: pet portrait
// .checkpoint-popup — center-screen, "Checkpoint Reached!", fades 2s
// .respawn-overlay  — full-screen black, fade in/out 0.4s

export function updateHUD(gameState) {
  document.getElementById('hud-stage').textContent = `Stage ${gameState.stage} / 64`;
  document.getElementById('hud-coins').textContent = gameState.coins;
  document.getElementById('hud-deaths').textContent = gameState.deaths;
}

export function showCheckpointPopup() { ... }
export function showRespawnFade(onMidpoint) { ... }
```

- [ ] Tier badge colours: Easy `#4ade80`, Medium `#facc15`, Hard `#fb923c`, Extreme `#f87171`, Insane `#c084fc`
- [ ] Cooldown ring: CSS `conic-gradient` animation per ability icon
- [ ] Test HUD renders correctly, coins update on pickup
- [ ] Commit: `git commit -m "feat: full HUD (stage, deaths, coins, timer, abilities, weapon, pet)"`

---

### Task 23: Procedural audio

**Files:**
- Create: `src/audio.js`

- [ ] Create `src/audio.js` — Web Audio API procedural synth:

```js
const ctx = new AudioContext();

export function playWorldMusic(worldNum) {
  // Each world: unique oscillator type + scale + BPM
  // World 1: major arp, bright
  // World 2: distorted minor, ominous
  // World 3: high-freq flute-like, airy
  // World 4: slow pulse with reverb, cold
  // World 5: sawtooth, fast BPM, synthwave
  // World 6: detuned sine, slow, eerie
  // World 7: sparse pads, ambient
  // World 8: silence + rare low pulses
}

export function sfx(type) {
  // type: 'checkpoint'|'coin'|'death'|'stageComplete'|
  //       'weaponHit'|'enemyDeath'|'portal'|
  //       'wallJump'|'dash'|'gravityFlip'|'phaseBlink'
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);
  // configure per type...
  osc.start(); osc.stop(ctx.currentTime + 0.3);
}
```

- [ ] Resume `AudioContext` on first user click (browser autoplay policy)
- [ ] Test World 1 music and coin chime in browser
- [ ] Commit: `git commit -m "feat: procedural Web Audio music and SFX for all worlds and events"`

---

### Task 24: All 64 stage definitions

**Files:**
- Modify: `src/world.js`

- [ ] Define all 64 stages following the Teach → Test → Twist pacing per world:
  - **Stages 1–2:** Introduce world mechanic, no enemies
  - **Stages 3–5:** Mechanic + increasing hazard pressure
  - **Stages 6–7:** Mechanic + hazards + enemies
  - **Stage 8:** World boss gauntlet; ends with gold checkpoint trophy + 50-coin bonus
- [ ] Midpoint checkpoints at stages 6, 7, 8 of each world
- [ ] Each world's skyColor, fogColor, fogDensity set appropriately (see spec §4)
- [ ] Verify every stage loads without errors by cycling through them in browser
- [ ] Commit: `git commit -m "feat: all 64 stage definitions across 8 worlds"`

---

### Task 25: Stage progression & completion flow

**Files:**
- Modify: `src/world.js`
- Modify: `src/main.js`

- [ ] Detect stage exit (e.g., player reaches goal flag or crosses exit trigger at end of stage)
- [ ] On stage complete: show fanfare, award 10-coin bonus (+ 15 if deathless), unlock next stage, save, load next stage
- [ ] On world boss (stage 8 of world) complete: award 50-coin bonus, unlock abilities for next world
- [ ] Worlds 6 & 7 completion: award 75-coin bonus (no new ability)
- [ ] Test stage 1 → 2 transition
- [ ] Commit: `git commit -m "feat: stage completion, coin bonuses, world unlock flow"`

---

### Task 26: Lobby sandbox

**Files:**
- Modify: `src/world.js`

- [ ] Define lobby as stage index 0 (pre-stage-1):
  - Flat sandbox area, no hazards, no enemies
  - Checkpoint flag to start Stage 1
  - Shop portal (opens shop overlay on touch)
  - Open space to test utility items (Gravity Coil, Speed Coil)
  - Utility items disabled automatically when entering Stage 1
- [ ] Load lobby on first launch if `obby_stage` is unset
- [ ] Test: lobby loads, shop opens, stage 1 starts from flag
- [ ] Commit: `git commit -m "feat: lobby sandbox with shop portal and utility items"`

---

### Task 27: Pause menu

**Files:**
- Modify: `src/ui.js`

- [ ] Escape key opens pause menu overlay:
  - Resume
  - Toggle speedrun timer
  - Open shop
  - Swap weapon (if owned)
- [ ] Freeze game tick while paused
- [ ] Commit: `git commit -m "feat: pause menu with resume, timer toggle, shop, weapon swap"`

---

## Final Checklist

- [ ] All 64 stages playable start-to-finish
- [ ] All platform types behave per spec
- [ ] All hazards kill correctly
- [ ] All enemies follow AI rules (stomp rules, Ghost/Void Watcher special cases)
- [ ] All weapons work, Hammer breaks Fake Floors
- [ ] All abilities unlock at correct world, cooldowns correct
- [ ] Shop: all items purchasable, cosmetics apply correctly
- [ ] Coins save/load correctly across sessions
- [ ] HUD shows correct data at all times
- [ ] Audio plays for all events and world music
- [ ] Lobby accessible on first load
- [ ] Open `index.html` cold in browser — game works with zero setup
