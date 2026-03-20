import * as THREE from 'three';

export function createStaticPlatform(scene, x, y, z, w, h, d, color = 0x44aa44) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return {
    mesh, type: 'static',
    aabb: { x, y, z, w: w / 2, h: h / 2, d: d / 2 },
  };
}

export function createMovingPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, path: 'linear'|'pendulum', axis: 'x'|'y'|'z', range: Number, speed: Number }
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0x4477cc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh,
    type: 'moving',
    origin: { x: opts.x, y: opts.y, z: opts.z },
    opts,
    t: 0,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
  };
}

export function updateMovingPlatform(p, dt) {
  const prevX = p.aabb.x, prevY = p.aabb.y, prevZ = p.aabb.z;
  p.t += dt;
  const { opts, origin } = p;
  const offset = Math.sin(p.t * opts.speed) * opts.range;
  const newX = origin.x + (opts.axis === 'x' ? offset : 0);
  const newY = origin.y + (opts.axis === 'y' ? offset : 0);
  const newZ = origin.z + (opts.axis === 'z' ? offset : 0);
  p.mesh.position.set(newX, newY, newZ);
  p.aabb.x = newX; p.dx = newX - prevX;
  p.aabb.y = newY; p.dy = newY - prevY;
  p.aabb.z = newZ; p.dz = newZ - prevZ;
}

export function createDisappearingPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, offset? }
  // offset staggers the cycle start time
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0xaa6600, transparent: true, opacity: 1 });
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, mat,
    type: 'disappearing',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
    t: opts.offset || 0,
    solid: true,
  };
}

// Cycle: visible 2s → fade 0.5s → invisible 1.5s → repeat (total 4s)
const DISAPPEAR_VISIBLE = 2;
const DISAPPEAR_FADE = 0.5;
const DISAPPEAR_HIDDEN = 1.5;
const DISAPPEAR_CYCLE = DISAPPEAR_VISIBLE + DISAPPEAR_FADE + DISAPPEAR_HIDDEN;

export function updateDisappearingPlatform(p, dt) {
  p.t = (p.t + dt) % DISAPPEAR_CYCLE;
  if (p.t < DISAPPEAR_VISIBLE) {
    p.solid = true;
    p.mat.opacity = 1;
  } else if (p.t < DISAPPEAR_VISIBLE + DISAPPEAR_FADE) {
    p.solid = true; // still collidable while fading
    p.mat.opacity = 1 - (p.t - DISAPPEAR_VISIBLE) / DISAPPEAR_FADE;
  } else {
    p.solid = false;
    p.mat.opacity = 0;
  }
  p.mesh.visible = p.mat.opacity > 0;
}

// --- Falling Platform ---
export function createFallingPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d }
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0xcc4400 });
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, mat,
    type: 'falling',
    origin: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
    state: 'idle', // idle | shaking | falling | resetting
    t: 0,
  };
}

export function triggerFallingPlatform(p) {
  if (p.state === 'idle') { p.state = 'shaking'; p.t = 0; }
}

export function updateFallingPlatform(p, dt) {
  if (p.state === 'idle') return;
  p.t += dt;
  if (p.state === 'shaking') {
    // Shake: random jitter
    p.mesh.position.x = p.origin.x + (Math.random() - 0.5) * 0.06;
    p.mesh.position.z = p.origin.z + (Math.random() - 0.5) * 0.06;
    p.mat.emissive = p.mat.emissive || new THREE.Color(0x330000);
    if (p.t >= 0.75) {
      p.mesh.position.x = p.origin.x;
      p.mesh.position.z = p.origin.z;
      p.state = 'falling';
      p.t = 0;
    }
  } else if (p.state === 'falling') {
    p.mesh.position.y -= 8 * dt;
    p.aabb.y = p.mesh.position.y;
    if (p.t >= 5) {
      // Reset
      p.mesh.position.set(p.origin.x, p.origin.y, p.origin.z);
      p.aabb.y = p.origin.y;
      p.state = 'idle';
      p.t = 0;
    }
  }
}

// --- Bouncy Platform ---
export function createBouncyPlatform(scene, opts) {
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0xaadd00 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'bouncy',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
  };
}

// --- Conveyor Platform ---
export function createConveyorPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, axis: 'x'|'z', speed: Number }
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0x888888 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'conveyor',
    axis: opts.axis || 'x',
    speed: opts.speed || 2,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
  };
}

// --- Tilt Platform ---
// Rotates ±30° around its long axis (Z axis by default) when player stands on it
export function createTiltPlatform(scene, opts) {
  // opts: { x, y, z, w, h, d, tiltAxis: 'x'|'z' (default 'z') }
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0x9955cc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'tilt',
    tiltAxis: opts.tiltAxis || 'z',
    tiltAngle: 0,       // current tilt in radians
    playerOnIt: false,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
  };
}

const MAX_TILT = Math.PI / 6; // 30 degrees
const TILT_SPEED = 1.2;       // radians/sec

export function updateTiltPlatform(p, playerPos, dt) {
  const target = p.playerOnIt ? MAX_TILT : 0;
  p.tiltAngle += (target - p.tiltAngle) * Math.min(TILT_SPEED * dt, 1);
  if (p.tiltAxis === 'z') {
    p.mesh.rotation.z = p.tiltAngle;
  } else {
    p.mesh.rotation.x = p.tiltAngle;
  }
}

// --- Teleporter ---
// Entry and exit are paired by id; zeros velocity on exit
export function createTeleporter(scene, opts) {
  // opts: { x, y, z, exitX, exitY, exitZ, id }
  const geo = new THREE.CylinderGeometry(0.8, 0.8, 0.1, 16);
  const mat = new THREE.MeshLambertMaterial({ color: 0x0055ff });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'teleporter',
    id: opts.id,
    exit: { x: opts.exitX, y: opts.exitY, z: opts.exitZ },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.8, h: 0.2, d: 0.8 },
    cooldown: 0,  // prevents re-teleport on exit
    triggered: false,
  };
}

// --- Wrap-around Portal ---
// Like teleporter but preserves + remaps velocity
export function createWrapPortal(scene, opts) {
  // opts: { x, y, z, exitX, exitY, exitZ, id, exitYaw? }
  const geo = new THREE.CylinderGeometry(0.8, 0.8, 0.1, 16);
  const mat = new THREE.MeshLambertMaterial({ color: 0x9900cc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'wrapPortal',
    id: opts.id,
    exit: { x: opts.exitX, y: opts.exitY, z: opts.exitZ },
    exitYaw: opts.exitYaw || 0,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.8, h: 0.2, d: 0.8 },
    cooldown: 0,
    triggered: false,
  };
}

// --- Fake Floor ---
// Looks like a static platform; collapses on Hammer strike or 2s of standing
export function createFakeFloor(scene, opts) {
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: opts.color || 0x44aa44 }); // same as static
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'fakeFloor',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
    standTimer: 0,  // time player has been standing on it
    collapsed: false,
  };
}

export function updateFakeFloor(p, playerIsOnIt, dt) {
  if (p.collapsed) return;
  if (playerIsOnIt) {
    p.standTimer += dt;
    if (p.standTimer >= 2) {
      collapseFakeFloor(p);
    }
  } else {
    p.standTimer = 0;
  }
}

export function collapseFakeFloor(p) {
  if (p.collapsed) return;
  p.collapsed = true;
  p.mesh.visible = false;
  p.aabb = { x: 0, y: -9999, z: 0, w: 0, h: 0, d: 0 }; // move AABB out of reach
}

// --- Gravity Flip Zone ---
// Invisible trigger volume. Inverts player gravity while player is inside.
// Stacking rule: if player's gravityFlipActive AND inGravityZone both true -> normal gravity (double inversion cancels)
export function createGravityFlipZone(scene, opts) {
  // opts: { x, y, z, w, h, d }
  // No visible mesh — invisible trigger only
  return {
    type: 'gravityFlipZone',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w / 2, h: opts.h / 2, d: opts.d / 2 },
  };
}
