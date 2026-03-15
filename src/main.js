import * as THREE from 'three';
import { createPlayer, updatePlayer } from './player.js';
import { readInput } from './input.js';
import { initCamera, updateCamera, getCameraYaw } from './camera.js';
import { loadStage } from './world.js';
import { respawnPlayer } from './checkpoints.js';

// Create WebGL renderer
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  document.body.innerHTML = '<p style="color:white;padding:2rem">WebGL is not supported in this browser.</p>';
  throw e;
}
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
initCamera(renderer.domElement);

// Create scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

// Ambient light
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

// Directional sun light
const sun = new THREE.DirectionalLight(0xffffff, 1.0);
sun.position.set(10, 20, 10);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 100;
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
scene.add(sun);

// Create player
const player = createPlayer(scene);

// Load stage and get colliders
let colliders = loadStage(1, scene, player);
player.lastCheckpoint = { x: 0, y: 2, z: 0 }; // default until a checkpoint is activated

// Create camera
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    500
);
camera.position.set(0, 5, 10);

// Handle window resize
window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
});

// Fixed 60Hz physics tick decoupled from render frame rate
const TICK_MS = 1000 / 60;
let lastTime = 0;
let accumulator = 0;

function tick(dt) {
  readInput(player);
  updatePlayer(player, dt, colliders, getCameraYaw());

  // Death timer and respawn
  if (player.mode === 'dead') {
    player.deathTimer = (player.deathTimer || 0) - dt;
    if (player.deathTimer <= 0) {
      respawnPlayer(player);
    }
  }
}

function gameLoop(timestamp) {
  const dt = Math.min(timestamp - lastTime, 100);
  lastTime = timestamp;
  accumulator += dt;

  while (accumulator >= TICK_MS) {
    tick(TICK_MS / 1000);
    accumulator -= TICK_MS;
  }

  updateCamera(camera, player.pos);
  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
