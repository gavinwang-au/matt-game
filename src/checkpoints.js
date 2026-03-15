import * as THREE from 'three';
import { aabbOverlap } from './physics.js';

const KEYS = {
  stage:     'obby_stage',
  coins:     'obby_coins',
  deaths:    'obby_deaths',
  inventory: 'obby_inventory',
  equipped:  'obby_equipped',
  bestTimes: 'obby_best_times',
};

// Save/load helpers
export function saveCheckpoint(stageIndex) {
  localStorage.setItem(KEYS.stage, stageIndex);
}

export function loadProgress() {
  return {
    stage:     parseInt(localStorage.getItem(KEYS.stage) || '1'),
    coins:     parseInt(localStorage.getItem(KEYS.coins) || '0'),
    deaths:    parseInt(localStorage.getItem(KEYS.deaths) || '0'),
    inventory: JSON.parse(localStorage.getItem(KEYS.inventory) || '[]'),
    equipped:  JSON.parse(localStorage.getItem(KEYS.equipped) || '{}'),
    bestTimes: JSON.parse(localStorage.getItem(KEYS.bestTimes) || '{}'),
  };
}

export function saveCoins(coins)       { localStorage.setItem(KEYS.coins, coins); }
export function saveDeaths(deaths)     { localStorage.setItem(KEYS.deaths, deaths); }
export function saveInventory(inv)     { localStorage.setItem(KEYS.inventory, JSON.stringify(inv)); }
export function saveEquipped(eq)       { localStorage.setItem(KEYS.equipped, JSON.stringify(eq)); }
export function saveBestTime(stage, t) {
  const times = JSON.parse(localStorage.getItem(KEYS.bestTimes) || '{}');
  if (!times[stage] || t < times[stage]) {
    times[stage] = t;
    localStorage.setItem(KEYS.bestTimes, JSON.stringify(times));
  }
}

// Create a checkpoint pad in the scene
export function createCheckpoint(scene, opts) {
  // opts: { x, y, z, isMidpoint }
  const geo = new THREE.CylinderGeometry(0.8, 0.8, 0.1, 16);
  const mat = new THREE.MeshLambertMaterial({ color: 0x888888 }); // grey = unactivated
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.x, opts.y, opts.z);
  scene.add(mesh);
  return {
    mesh, mat,
    type: 'checkpoint',
    pos: { x: opts.x, y: opts.y, z: opts.z },
    isMidpoint: opts.isMidpoint || false,
    activated: false,
    aabb: { x: opts.x, y: opts.y, z: opts.z, w: 0.8, h: 0.3, d: 0.8 },
  };
}

// Check player overlap with checkpoints each tick
export function updateCheckpoints(checkpoints, player, stageIndex, onActivate) {
  const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
  for (const cp of checkpoints) {
    if (cp.activated) continue;
    if (aabbOverlap(pBox, cp.aabb)) {
      cp.activated = true;
      cp.mat.color.setHex(0x44ff44); // green = activated
      player.lastCheckpoint = { x: cp.pos.x, y: cp.pos.y + 1, z: cp.pos.z };
      saveCheckpoint(stageIndex);
      if (onActivate) onActivate(cp);
    }
  }
}

// Respawn player at last checkpoint (called after death timer expires)
export function respawnPlayer(player) {
  const cp = player.lastCheckpoint || { x: 0, y: 2, z: 0 };
  player.pos.set(cp.x, cp.y, cp.z);
  player.vel.set(0, 0, 0);
  player.mode = 'grounded';
  player.grounded = false;
  player.deathCounted = false;
}
