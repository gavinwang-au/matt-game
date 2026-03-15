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
  p.t += dt;
  const { opts, origin } = p;
  const offset = Math.sin(p.t * opts.speed) * opts.range;
  const newX = origin.x + (opts.axis === 'x' ? offset : 0);
  const newY = origin.y + (opts.axis === 'y' ? offset : 0);
  const newZ = origin.z + (opts.axis === 'z' ? offset : 0);
  p.mesh.position.set(newX, newY, newZ);
  p.aabb.x = newX;
  p.aabb.y = newY;
  p.aabb.z = newZ;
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
