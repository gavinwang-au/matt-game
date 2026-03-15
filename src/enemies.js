import * as THREE from 'three';
import { aabbOverlap } from './physics.js';
import { killPlayer } from './hazards.js';

const JUMP_FORCE = 10; // same as player
const PLAYER_H = 0.8; // local copy for blink kill box

function dist3(a, b) {
  return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2 + (a.z-b.z)**2);
}

function isStomp(player, enemy) {
  // Player must be above top 70% of enemy (i.e., contact at top 30%) and falling
  const enemyTop = enemy.aabb.y + enemy.aabb.h;
  const enemyStompZone = enemyTop - enemy.aabb.h * 0.3;
  return player.vel.y < 0 && player.pos.y >= enemyStompZone;
}

// --- Patroller ---
export function createPatroller(scene, opts) {
  // opts: { x, y, z, patrolRange, speed? }
  const geo = new THREE.BoxGeometry(0.8, 1, 0.8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xff8800 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'patroller',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    origin: opts.x,
    range: opts.patrolRange || 3,
    speed: opts.speed || 2,
    dir: 1,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.4, h: 0.5, d: 0.4 },
    alive: true, reward: 2,
  };
}

export function updatePatroller(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  e.pos.x += e.speed * e.dir * dt;
  if (Math.abs(e.pos.x - e.origin) >= e.range) e.dir *= -1;
  e.mesh.position.x = e.pos.x;
  e.aabb.x = e.pos.x;
  checkEnemyPlayerCollision(e, player, false, onKillEnemy);
}

// --- Turret ---
export function createTurret(scene, opts) {
  // Fires projectiles; no body to stomp
  const geo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
  const mat = new THREE.MeshLambertMaterial({ color: 0x888800 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'turret',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.4, h: 0.4, d: 0.4 },
    alive: true, reward: 3,
    fireTimer: 0, fireInterval: 3,
    projectiles: [],
    scene,
  };
}

export function updateTurret(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  e.fireTimer += dt;
  if (e.fireTimer >= e.fireInterval) {
    e.fireTimer = 0;
    // Spawn projectile toward player
    const dx = player.pos.x - e.pos.x;
    const dz = player.pos.z - e.pos.z;
    const len = Math.sqrt(dx*dx + dz*dz) || 1;
    const geo = new THREE.SphereGeometry(0.15, 6, 6);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffff00 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(e.pos.x, e.pos.y, e.pos.z);
    e.scene.add(mesh);
    e.projectiles.push({ mesh, vx: dx/len * 5, vz: dz/len * 5, aabb: { x: e.pos.x, y: e.pos.y, z: e.pos.z, w: 0.15, h: 0.15, d: 0.15 } });
  }
  // Update projectiles
  for (let i = e.projectiles.length - 1; i >= 0; i--) {
    const p = e.projectiles[i];
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.z += p.vz * dt;
    p.aabb.x = p.mesh.position.x;
    p.aabb.z = p.mesh.position.z;
    const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
    if (aabbOverlap(pBox, p.aabb)) {
      killPlayer(player);
      e.scene.remove(p.mesh);
      e.projectiles.splice(i, 1);
    } else if (dist3(p.aabb, e.pos) > 20) {
      e.scene.remove(p.mesh);
      e.projectiles.splice(i, 1);
    }
  }
}

// --- Chaser ---
export function createChaser(scene, opts) {
  const geo = new THREE.BoxGeometry(0.8, 1, 0.8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xff2200 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'chaser',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.4, h: 0.5, d: 0.4 },
    alive: true, reward: 3,
    aggroed: false,
    WALK_SPEED: 6 * 1.2,
  };
}

export function updateChaser(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  const d = dist3(e.pos, player.pos);
  if (!e.aggroed && d < 8) e.aggroed = true;
  if (e.aggroed && d > 12) e.aggroed = false;
  if (e.aggroed) {
    const dx = player.pos.x - e.pos.x;
    const dz = player.pos.z - e.pos.z;
    const len = Math.sqrt(dx*dx + dz*dz) || 1;
    e.pos.x += (dx/len) * e.WALK_SPEED * dt;
    e.pos.z += (dz/len) * e.WALK_SPEED * dt;
    e.mesh.position.x = e.pos.x;
    e.mesh.position.z = e.pos.z;
    e.aabb.x = e.pos.x;
    e.aabb.z = e.pos.z;
  }
  checkEnemyPlayerCollision(e, player, false, onKillEnemy);
}

// --- Ghost (World 6) ---
export function createGhost(scene, opts) {
  const geo = new THREE.SphereGeometry(0.5, 8, 8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'ghost',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    origin: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.5, h: 0.5, d: 0.5 },
    alive: true, reward: 4,
    t: Math.random() * Math.PI * 2,
    speed: opts.speed || 2, amplitude: opts.amplitude || 2,
  };
}

export function updateGhost(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  e.t += dt * e.speed;
  e.pos.x = e.origin.x + Math.sin(e.t) * e.amplitude;
  e.pos.y = e.origin.y + Math.sin(e.t * 0.7) * 1;
  e.mesh.position.set(e.pos.x, e.pos.y, e.pos.z);
  e.aabb.x = e.pos.x; e.aabb.y = e.pos.y;
  // Ghost: instant-kill on ANY contact, cannot be stomped
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, e.aabb)) killPlayer(player);
}

// --- Stomper ---
export function createStomper(scene, opts) {
  const geo = new THREE.BoxGeometry(1, 1.2, 1);
  const mat = new THREE.MeshLambertMaterial({ color: 0xaa2200 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'stomper',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    origin: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.5, h: 0.6, d: 0.5 },
    alive: true, reward: 4,
    jumpTimer: 0, jumpInterval: 4,
    inAir: false, velY: 0,
    shockwaveRadius: 3,
  };
}

export function updateStomper(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  e.jumpTimer += dt;
  if (!e.inAir && e.jumpTimer >= e.jumpInterval) {
    e.inAir = true;
    e.velY = 8;
    e.jumpTimer = 0;
  }
  if (e.inAir) {
    e.velY -= 20 * dt;
    e.pos.y += e.velY * dt;
    if (e.pos.y <= e.origin.y) {
      e.pos.y = e.origin.y;
      e.inAir = false;
      // Shockwave: kill player if within 3 units horizontally and not jumping
      const hdist = Math.sqrt((player.pos.x-e.pos.x)**2 + (player.pos.z-e.pos.z)**2);
      if (hdist < e.shockwaveRadius && player.grounded && player.mode !== 'dead') {
        killPlayer(player);
      }
    }
    e.mesh.position.y = e.pos.y;
    e.aabb.y = e.pos.y;
  }
  checkEnemyPlayerCollision(e, player, false, onKillEnemy);
}

// --- Void Watcher (World 8) ---
export function createVoidWatcher(scene, opts) {
  const geo = new THREE.BoxGeometry(0.8, 1, 0.8);
  const mat = new THREE.MeshLambertMaterial({ color: 0x220044 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false; // invisible until player is close
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, type: 'voidWatcher',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    origin: { x: opts.x, y: opts.y, z: opts.z },
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.4, h: 0.5, d: 0.4 },
    alive: true, reward: 5,
    charging: false, speed: 8,
  };
}

export function updateVoidWatcher(e, dt, player, onKillEnemy) {
  if (!e.alive) return;
  const d = dist3(e.pos, player.pos);
  e.mesh.visible = d < 3;
  if (d < 3) e.charging = true;
  if (e.charging) {
    const dx = player.pos.x - e.pos.x;
    const dz = player.pos.z - e.pos.z;
    const len = Math.sqrt(dx*dx + dz*dz) || 1;
    e.pos.x += (dx/len) * e.speed * dt;
    e.pos.z += (dz/len) * e.speed * dt;
    e.mesh.position.x = e.pos.x;
    e.mesh.position.z = e.pos.z;
    e.aabb.x = e.pos.x; e.aabb.z = e.pos.z;
  }
  // Any contact = instant kill (cannot be stomped)
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (aabbOverlap(pBox, e.aabb)) killPlayer(player);
}

// Phase Blink kill: called when player.blinkFrame is true
// Checks all enemies in player's path
export function checkBlinkKills(enemies, player, onKillEnemy) {
  if (!player.blinkFrame) return;
  player.blinkFrame = false;
  for (const e of enemies) {
    if (!e.alive) continue;
    const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 1, h: PLAYER_H, d: 1 };
    if (aabbOverlap(pBox, e.aabb)) {
      killEnemy(e, onKillEnemy);
    }
  }
}

function killEnemy(e, onKillEnemy) {
  e.alive = false;
  e.mesh.visible = false;
  if (onKillEnemy) onKillEnemy(e.reward);
}

function checkEnemyPlayerCollision(e, player, isGhost, onKillEnemy) {
  if (player.mode === 'dead') return;
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  if (!aabbOverlap(pBox, e.aabb)) return;
  if (!isGhost && isStomp(player, e)) {
    // Stomp kill
    killEnemy(e, onKillEnemy);
    player.vel.y = JUMP_FORCE * 0.5;
  } else {
    killPlayer(player);
  }
}

// Also export killEnemy for weapon use
export function killEnemyById(e, onKillEnemy) {
  killEnemy(e, onKillEnemy);
}
