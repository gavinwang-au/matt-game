import * as THREE from 'three';
import { aabbOverlap } from './physics.js';
import { killEnemyById } from './enemies.js';
import { collapseFakeFloor } from './platforms.js';

function dist3(a, b) {
  return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2 + (a.z-b.z)**2);
}

// Weapon state factory
export function createWeapon(id) {
  const defs = {
    sword:     { id: 'sword',     cooldown: 0, maxCooldown: 0.5,  range: 1.5 },
    blaster:   { id: 'blaster',   cooldown: 0, maxCooldown: 0.5,  range: 20  },
    hammer:    { id: 'hammer',    cooldown: 0, maxCooldown: 1.0,  range: 3   },
    boomerang: { id: 'boomerang', cooldown: 0, maxCooldown: 1.5,  range: 8   },
    freezeRay: { id: 'freezeRay', cooldown: 0, maxCooldown: 1.0,  range: 10  },
    voidBlade: { id: 'voidBlade', cooldown: 0, maxCooldown: 0.75, range: 2   },
  };
  return { ...defs[id], projectiles: [], frozenEnemies: [] };
}

export function tickWeapon(weapon, dt) {
  if (weapon.cooldown > 0) weapon.cooldown = Math.max(0, weapon.cooldown - dt);
  // Tick frozen enemies
  for (let i = weapon.frozenEnemies.length - 1; i >= 0; i--) {
    const fe = weapon.frozenEnemies[i];
    fe.freezeTimer -= dt;
    if (fe.freezeTimer <= 0) {
      fe.enemy.frozen = false;
      weapon.frozenEnemies.splice(i, 1);
    }
  }
}

export function useWeapon(weapon, player, enemies, platforms, scene, cameraYaw, onKillEnemy) {
  if (weapon.cooldown > 0) return;
  weapon.cooldown = weapon.maxCooldown;

  switch (weapon.id) {
    case 'sword':
      useSword(weapon, player, enemies, onKillEnemy);
      break;
    case 'blaster':
      useBlaster(weapon, player, scene, cameraYaw);
      break;
    case 'hammer':
      useHammer(weapon, player, enemies, platforms, onKillEnemy);
      break;
    case 'boomerang':
      useBoomerang(weapon, player, scene, cameraYaw);
      break;
    case 'freezeRay':
      useFreezeRay(weapon, player, enemies);
      break;
    case 'voidBlade':
      useVoidBlade(weapon, player, enemies, onKillEnemy);
      break;
  }
}

function useSword(weapon, player, enemies, onKillEnemy) {
  for (const e of enemies) {
    if (!e.alive || e.frozen !== undefined && !e.frozen) {/* check if killable */}
    if (!e.alive) continue;
    if (dist3(player.pos, e.pos) <= weapon.range) {
      killEnemyById(e, onKillEnemy);
    }
  }
}

function useBlaster(weapon, player, scene, cameraYaw) {
  // Spawn energy bolt
  const yaw = cameraYaw || 0;
  const geo = new THREE.SphereGeometry(0.1, 4, 4);
  const mat = new THREE.MeshLambertMaterial({ color: 0x00ffcc });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(player.pos.x, player.pos.y, player.pos.z);
  scene.add(mesh);
  weapon.projectiles.push({
    mesh,
    vel: { x: -Math.sin(yaw) * 8, z: -Math.cos(yaw) * 8 },
    aabb: { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.1, h: 0.1, d: 0.1 },
    type: 'blaster',
  });
}

function useHammer(weapon, player, enemies, platforms, onKillEnemy) {
  // AOE 3u radius
  for (const e of enemies) {
    if (!e.alive) continue;
    if (dist3(player.pos, e.pos) <= weapon.range) {
      killEnemyById(e, onKillEnemy);
    }
  }
  // Break fake floors within 3u
  for (const p of platforms) {
    if (p.type === 'fakeFloor' && !p.collapsed) {
      if (dist3(player.pos, { x: p.aabb.x, y: p.aabb.y, z: p.aabb.z }) <= weapon.range) {
        collapseFakeFloor(p);
      }
    }
  }
}

function useBoomerang(weapon, player, scene, cameraYaw) {
  const yaw = cameraYaw || 0;
  const geo = new THREE.TorusGeometry(0.2, 0.05, 4, 8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffaa00 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(player.pos.x, player.pos.y, player.pos.z);
  scene.add(mesh);
  weapon.projectiles.push({
    mesh,
    origin: { x: player.pos.x, y: player.pos.y, z: player.pos.z },
    vel: { x: -Math.sin(yaw) * 10, z: -Math.cos(yaw) * 10 },
    returning: false,
    aabb: { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.2, h: 0.2, d: 0.2 },
    type: 'boomerang',
  });
}

function useFreezeRay(weapon, player, enemies) {
  // Freeze nearest enemy within range for 3s
  let nearest = null, nearestDist = weapon.range;
  for (const e of enemies) {
    if (!e.alive || e.frozen) continue;
    const d = dist3(player.pos, e.pos);
    if (d < nearestDist) { nearest = e; nearestDist = d; }
  }
  if (nearest) {
    nearest.frozen = true;
    weapon.frozenEnemies.push({ enemy: nearest, freezeTimer: 3 });
  }
}

function useVoidBlade(weapon, player, enemies, onKillEnemy) {
  // Reveal and kill enemies within range (2u safe reach)
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = dist3(player.pos, e.pos);
    // Reveal invisible (void watcher, ghost) within 6u
    if (d <= 6 && (e.type === 'voidWatcher' || e.type === 'ghost')) {
      e.mesh.visible = true; // reveal
    }
    // Kill within 2u
    if (d <= weapon.range) {
      killEnemyById(e, onKillEnemy);
    }
  }
}

// Update projectiles each tick
export function updateWeaponProjectiles(weapon, enemies, player, scene, onKillEnemy, dt) {
  for (let i = weapon.projectiles.length - 1; i >= 0; i--) {
    const proj = weapon.projectiles[i];
    // Move
    if (proj.type === 'boomerang') {
      if (!proj.returning && dist3(proj.aabb, proj.origin) > 8) {
        proj.returning = true;
        proj.vel.x *= -1;
        proj.vel.z *= -1;
      }
      if (proj.returning && dist3(proj.aabb, proj.origin) < 0.5) {
        scene.remove(proj.mesh);
        weapon.projectiles.splice(i, 1);
        continue;
      }
    }
    proj.mesh.position.x += proj.vel.x * dt;
    proj.mesh.position.z += proj.vel.z * dt;
    proj.aabb.x = proj.mesh.position.x;
    proj.aabb.z = proj.mesh.position.z;

    // Hit check vs enemies
    let hit = false;
    for (const e of enemies) {
      if (!e.alive || e.frozen) continue;
      if (aabbOverlap(proj.aabb, e.aabb)) {
        if (proj.type === 'boomerang') {
          killEnemyById(e, onKillEnemy);
          // Boomerang continues (doesn't stop on hit)
        } else {
          killEnemyById(e, onKillEnemy);
          hit = true;
        }
      }
    }
    // Remove non-boomerang on hit or max range
    if (hit || dist3(proj.aabb, { x: player.pos.x, y: player.pos.y, z: player.pos.z }) > 25) {
      scene.remove(proj.mesh);
      weapon.projectiles.splice(i, 1);
    }
  }
}

// Track weapon input (mouse click or F key)
let weaponInputHeld = false;
export function readWeaponInput(player, weapon, enemies, platforms, scene, cameraYaw, onKillEnemy) {
  // F key or mousedown triggers use
  // This is called from main.js input reading
  // The actual trigger comes from event listeners set up in initWeaponInput
}

export function initWeaponInput(canvas, getWeapon, getPlayer, getEnemies, getPlatforms, getScene, getCameraYaw, onKillEnemy) {
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    const weapon = getWeapon();
    if (weapon) useWeapon(weapon, getPlayer(), getEnemies(), getPlatforms(), getScene(), getCameraYaw(), onKillEnemy);
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyF') {
      const weapon = getWeapon();
      if (weapon) useWeapon(weapon, getPlayer(), getEnemies(), getPlatforms(), getScene(), getCameraYaw(), onKillEnemy);
    }
  });
}
