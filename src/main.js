import * as THREE from 'three';
import { createPlayer, updatePlayer } from './player.js';
import { readInput } from './input.js';
import { initCamera, updateCamera, getCameraYaw } from './camera.js';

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
document.body.appendChild(renderer.domElement);
initCamera(renderer.domElement);

// Create scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

// Create player
const player = createPlayer(scene);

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
  updatePlayer(player, dt, [], getCameraYaw());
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
