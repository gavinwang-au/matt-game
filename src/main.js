import * as THREE from 'three';
import { createPlayer, updatePlayer, unlockAbilitiesForWorld } from './player.js';
import { readInput } from './input.js';
import { initCamera, updateCamera, getCameraYaw } from './camera.js';
import { loadStage, stages } from './world.js';
import { loadProgress, saveCheckpoint, saveCoins, saveDeaths, respawnPlayer } from './checkpoints.js';
import { aabbOverlap } from './physics.js';
import * as sfxModule from './audio.js';
import { initHUD, initPauseMenu, isPaused } from './ui.js';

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

// Game state
const gameState = {
  stage: 1,
  coins: 0,
  deaths: 0,
  deathlessRun: true,
  inventory: [],
  equipped: {},
  stageTimer: 0,
  completing: false,
};

// Load saved progress
const saved = loadProgress();
gameState.stage = saved.stage;
gameState.coins = saved.coins;
gameState.deaths = saved.deaths;
gameState.inventory = saved.inventory;
gameState.equipped = saved.equipped;

// Load lobby on first launch (if stage is still 1 and no previous session)
// Or load saved stage directly
let startStage = gameState.stage;
// If starting fresh (no saved data), show lobby first
if (!localStorage.getItem('obby_stage')) {
  startStage = 0;
}
let { colliders, exit } = loadStage(startStage, scene, player);
gameState.stage = startStage === 0 ? 0 : gameState.stage;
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

// Initialize HUD and pause menu
initHUD();
initPauseMenu(
  () => { /* resume — game loop continues automatically */ },
  (show) => { /* timer toggled */ },
  () => { if (typeof window.openShop === 'function') window.openShop(); }
);

function onStageComplete() {
  if (gameState.completing) return; // prevent double-trigger
  gameState.completing = true;

  const stageNum = gameState.stage;
  const worldNum = Math.ceil(stageNum / 8);

  // Coins: +10 base, +15 if deathless
  gameState.coins += 10;
  if (gameState.deathlessRun) gameState.coins += 15;

  // World boss bonus (stage 8 of each world)
  if (stageNum % 8 === 0) {
    gameState.coins += 50;
  }
  // Worlds 6 & 7 completion bonus (no ability)
  if (stageNum === 48 || stageNum === 56) {
    gameState.coins += 75;
  }

  saveCoins(gameState.coins);

  // Unlock abilities for completed world
  unlockAbilitiesForWorld(player, worldNum);

  if (sfxModule && typeof sfxModule.sfx === 'function') {
    sfxModule.sfx('stageComplete');
  }

  // Advance stage
  if (stageNum < 64) {
    gameState.stage = stageNum + 1;
    gameState.stageTimer = 0;
    gameState.deathlessRun = true;
    gameState.completing = false;
    saveCheckpoint(gameState.stage);
    const result = loadStage(gameState.stage, scene, player);
    colliders = result.colliders;
    exit = result.exit;
  } else {
    // Game complete!
    gameState.completing = false;
  }
}

// Fixed 60Hz physics tick decoupled from render frame rate
const TICK_MS = 1000 / 60;
let lastTime = 0;
let accumulator = 0;

function tick(dt) {
  if (isPaused()) return; // freeze game while paused
  readInput(player);
  updatePlayer(player, dt, colliders, getCameraYaw());

  // Stage timer
  if (player.mode !== 'dead') gameState.stageTimer += dt;

  // Death handling
  if (player.mode === 'dead' && !player.deathCounted) {
    player.deathCounted = true;
    gameState.deaths++;
    gameState.deathlessRun = false;
    saveDeaths(gameState.deaths);
  }

  // Death timer and respawn
  if (player.mode === 'dead') {
    player.deathTimer = (player.deathTimer || 0) - dt;
    if (player.deathTimer <= 0) {
      respawnPlayer(player);
    }
  }

  // Exit trigger detection
  if (exit) {
    const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
    if (aabbOverlap(pBox, exit.aabb)) {
      onStageComplete();
    }
  }

  // Lobby: shop portal trigger
  if (gameState.stage === 0) {
    const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: 0.4, h: 0.8, d: 0.4 };
    const shopPortal = stages[0].shopPortal;
    const spBox = { x: shopPortal.x, y: shopPortal.y, z: shopPortal.z, w: 1, h: 1, d: 1 };
    if (aabbOverlap(pBox, spBox)) {
      if (typeof window.openShop === 'function') window.openShop();
    }
    // Stage 1 entry
    const entry = stages[0].stageEntry;
    const eBox = { x: entry.x, y: entry.y, z: entry.z, w: 1, h: 1, d: 1 };
    if (aabbOverlap(pBox, eBox)) {
      gameState.stage = 1;
      gameState.stageTimer = 0;
      gameState.deathlessRun = true;
      const result = loadStage(1, scene, player);
      colliders = result.colliders;
      exit = result.exit;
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
