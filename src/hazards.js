import * as THREE from 'three';
import { aabbOverlap } from './physics.js';

export function killPlayer(player) {
  if (player.mode === 'dead') return;
  player.mode = 'dead';
  player.vel.set(0, 0, 0);
  player.deathTimer = 0.8;
}

// --- Kill Brick ---
export function createKillBrick(scene, x, y, z, w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color: 0xff2222 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return { mesh, type: 'killBrick', aabb: { x, y, z, w: w/2, h: h/2, d: d/2 } };
}

export function updateKillBrick(h, player) {
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, h.aabb)) killPlayer(player);
}

// --- Lava ---
export function createLava(scene, opts) {
  // opts: { x, y, z, w, d }  (flat plane)
  const geo = new THREE.PlaneGeometry(opts.w, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: 0xff6600, emissive: new THREE.Color(0x331100) });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  const thickness = 0.3;
  return {
    mesh, type: 'lava',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: thickness, d: opts.d/2 },
    riseSpeed: opts.riseSpeed || 0,
  };
}

export function updateLava(h, player, dt) {
  if (h.riseSpeed > 0) {
    h.mesh.position.y += h.riseSpeed * dt;
    h.aabb.y = h.mesh.position.y;
  }
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, h.aabb)) killPlayer(player);
}

// --- Spinning Blades ---
export function createSpinningBlades(scene, opts) {
  // opts: { x, y, z, radius, rpm }
  const geo = new THREE.BoxGeometry(opts.radius * 2, 0.1, 0.3);
  const mat = new THREE.MeshLambertMaterial({ color: 0xcccccc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'spinningBlades',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.radius, h: 0.1, d: opts.radius },
    rpm: opts.rpm || 30,
  };
}

export function updateSpinningBlades(h, player, dt) {
  h.mesh.rotation.y += (h.rpm * Math.PI * 2 / 60) * dt;
  h.aabb.x = h.mesh.position.x;
  h.aabb.z = h.mesh.position.z;
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, h.aabb)) killPlayer(player);
}

// --- Crusher ---
export function createCrusher(scene, opts) {
  // opts: { x, y, z, w, h, d, axis: 'x'|'y', range, period }
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = new THREE.MeshLambertMaterial({ color: 0x885522 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'crusher',
    origin: { x: opts.x, y: opts.y, z: opts.z },
    axis: opts.axis || 'y',
    range: opts.range || 3,
    period: opts.period || 2,
    t: 0,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
  };
}

export function updateCrusher(h, player, dt) {
  h.t += dt;
  const phase = (h.t % h.period) / h.period; // 0..1
  const offset = Math.abs(Math.sin(phase * Math.PI)) * h.range;
  const pos = h.mesh.position;
  pos[h.axis] = h.origin[h.axis] - offset;
  h.aabb[h.axis] = pos[h.axis];
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, h.aabb)) killPlayer(player);
}

// --- Laser ---
export function createLaser(scene, opts) {
  // opts: { x1, y1, z1, x2, y2, z2, onTime, offTime }
  const points = [
    new THREE.Vector3(opts.x1, opts.y1, opts.z1),
    new THREE.Vector3(opts.x2, opts.y2, opts.z2),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: 0xff0000 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  // Compute bounding box from endpoints
  const minX = Math.min(opts.x1, opts.x2), maxX = Math.max(opts.x1, opts.x2);
  const minY = Math.min(opts.y1, opts.y2), maxY = Math.max(opts.y1, opts.y2);
  const minZ = Math.min(opts.z1, opts.z2), maxZ = Math.max(opts.z1, opts.z2);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
  const hw = Math.max((maxX - minX) / 2, 0.1);
  const hh = Math.max((maxY - minY) / 2, 0.1);
  const hd = Math.max((maxZ - minZ) / 2, 0.1);
  return {
    line, type: 'laser',
    aabb: { x: cx, y: cy, z: cz, w: hw, h: hh, d: hd },
    onTime: opts.onTime || 1.5,
    offTime: opts.offTime || 1,
    t: 0,
    active: true,
  };
}

export function updateLaser(h, player, dt) {
  h.t += dt;
  const cycle = h.onTime + h.offTime;
  h.active = (h.t % cycle) < h.onTime;
  h.line.visible = h.active;
  if (!h.active || player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, h.aabb)) killPlayer(player);
}

// --- Wind Zone ---
// Does NOT kill — pushes player
export function createWindZone(scene, opts) {
  // opts: { x, y, z, w, h, d, forceX, forceY, forceZ }
  return {
    type: 'windZone',
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: opts.w/2, h: opts.h/2, d: opts.d/2 },
    force: { x: opts.forceX || 0, y: opts.forceY || 0, z: opts.forceZ || 0 },
  };
}

export function applyWind(h, player, dt) {
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (!aabbOverlap(pBox, h.aabb)) return;
  player.vel.x += h.force.x * dt;
  player.vel.y += h.force.y * dt;
  player.vel.z += h.force.z * dt;
}

// --- Falling Debris (World 2) ---
export function createFallingDebrisEmitter(scene, opts) {
  // opts: { x, z, y, range, interval }
  return {
    type: 'fallingDebris',
    scene,
    origin: { x: opts.x, y: opts.y || 20, z: opts.z },
    range: opts.range || 5,
    interval: opts.interval || 2,
    t: 0,
    debris: [],
  };
}

export function updateFallingDebris(emitter, player, dt) {
  emitter.t += dt;
  // Tick existing debris
  for (let i = emitter.debris.length - 1; i >= 0; i--) {
    const d = emitter.debris[i];
    d.mesh.position.y -= 10 * dt;
    d.aabb.y = d.mesh.position.y;
    // Kill check
    if (player.mode !== 'dead') {
      const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
      if (aabbOverlap(pBox, d.aabb)) killPlayer(player);
    }
    // Remove when off screen
    if (d.mesh.position.y < -10) {
      emitter.scene.remove(d.mesh);
      emitter.debris.splice(i, 1);
    }
  }
  // Spawn new debris
  if (emitter.t >= emitter.interval) {
    emitter.t = 0;
    const x = emitter.origin.x + (Math.random() - 0.5) * emitter.range * 2;
    const z = emitter.origin.z + (Math.random() - 0.5) * emitter.range * 2;
    const geo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const mat = new THREE.MeshLambertMaterial({ color: 0x884422 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, emitter.origin.y, z);
    emitter.scene.add(mesh);
    emitter.debris.push({ mesh, aabb: { x, y: emitter.origin.y, z, w: 0.3, h: 0.3, d: 0.3 } });
  }
}
