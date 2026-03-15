import * as THREE from 'three';
import { createStaticPlatform } from './platforms.js';

// Stage data array — index 0 is the lobby, index 1 = Stage 1, etc.
export const stages = [];

// World 1, Stage 1 — Grassy Meadow intro
stages[1] = {
  world: 1, stage: 1,
  skyColor: 0x87ceeb, fogColor: 0x87ceeb, fogDensity: 0,
  platforms: [
    { type: 'static', x: 0,  y: 0,   z: 0, w: 6, h: 0.5, d: 4 },
    { type: 'static', x: 8,  y: 0,   z: 0, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 14, y: 1,   z: 0, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 20, y: 2,   z: 0, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 26, y: 1,   z: 0, w: 3, h: 0.5, d: 3 },
    { type: 'static', x: 32, y: 2,   z: 0, w: 6, h: 0.5, d: 4 }, // end platform
  ],
  hazards: [],
  enemies: [],
  coins: [
    { x: 8,  y: 1.5, z: 0 },
    { x: 14, y: 2.5, z: 0 },
    { x: 20, y: 3.5, z: 0 },
    { x: 26, y: 2.5, z: 0 },
  ],
  checkpoints: [
    { x: 0, y: 1, z: 0, isMidpoint: false },
  ],
};

// Active stage state
let activeObjects = []; // Three.js objects to remove on stage change

export function loadStage(stageIndex, scene, player) {
  // Clear previous stage objects
  for (const obj of activeObjects) {
    scene.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  }
  activeObjects = [];

  const data = stages[stageIndex];
  if (!data) return [];

  // Set sky/fog
  scene.background = new THREE.Color(data.skyColor);
  if (data.fogDensity > 0) {
    scene.fog = new THREE.FogExp2(data.fogColor, data.fogDensity);
  } else {
    scene.fog = null;
  }

  // Build platforms
  const colliders = [];
  for (const p of data.platforms) {
    if (p.type === 'static') {
      const platform = createStaticPlatform(scene, p.x, p.y, p.z, p.w, p.h, p.d);
      colliders.push(platform);
      activeObjects.push(platform.mesh);
    }
  }

  // Reset player to stage start
  if (player) {
    const cp = data.checkpoints[0];
    if (cp) {
      player.pos.set(cp.x, cp.y + 1, cp.z);
      player.vel.set(0, 0, 0);
    }
  }

  return colliders;
}
