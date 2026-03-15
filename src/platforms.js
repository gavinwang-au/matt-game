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
