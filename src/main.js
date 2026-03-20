import * as THREE from 'three';
import { createPlayer, updatePlayer, unlockAbilitiesForWorld, animatePlayer } from './player.js';
import { readInput } from './input.js';
import { initCamera, updateCamera, getCameraYaw, isFirstPerson } from './camera.js';
import { loadStage, stages, tickStage } from './world.js';
import { updateKillBrick, killPlayer } from './hazards.js';
import { loadProgress, saveCheckpoint, saveCoins, saveDeaths, respawnPlayer } from './checkpoints.js';
import { aabbOverlap } from './physics.js';
import * as sfxModule from './audio.js';
import { initHUD, updateHUD, initPauseMenu, isPaused, setShopCallback } from './ui.js';
import { initShop, buyItem, equipItem } from './shop.js';
import { createTrailEmitter, updateTrail, destroyTrail, applySkin, createPet, updatePet, destroyPet } from './cosmetics.js';
import { SKIN_COLORS } from './shop.js';
import { updateCoins } from './coins.js';
import { createWeapon, tickWeapon, updateWeaponProjectiles, initWeaponInput } from './weapons.js';
import { updatePatroller, updateTurret, updateChaser, updateGhost, updateStomper, updateVoidWatcher, checkBlinkKills } from './enemies.js';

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
let enemyObjects = [];
let { colliders, exit, movingPlatforms, dynamicPlatforms, hazardObjects, coinObjects, enemyObjects: _eo0 } = loadStage(startStage, scene, player);
enemyObjects = _eo0;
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

// Initialize HUD and shop
initHUD();
initShop(
  gameState,
  (id) => buyItem(id, gameState),
  (id) => equipItem(id, gameState),
);
const openShopFn = () => { if (typeof window.openShop === 'function') window.openShop(); };
setShopCallback(openShopFn);
initPauseMenu(
  () => { /* resume — game loop continues automatically */ },
  (show) => { /* timer toggled */ },
  openShopFn,
);

// Weapon input — left-click or F fires equipped weapon
initWeaponInput(
  renderer.domElement,
  () => weaponInstance,
  () => player,
  () => enemyObjects,
  () => colliders,
  () => scene,
  getCameraYaw,
  () => {},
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
    colliders = result.colliders; exit = result.exit;
    movingPlatforms = result.movingPlatforms; dynamicPlatforms = result.dynamicPlatforms;
    hazardObjects = result.hazardObjects; coinObjects = result.coinObjects;
    enemyObjects = result.enemyObjects;
  } else {
    // Game complete!
    gameState.completing = false;
  }
}

// Cosmetic/equipment state
let trailEmitter = null;
let _activeTrailId = null;
let _activeSkinId = null;
let petInstance = null;
let _activePetId = null;
let weaponInstance = null;
let _activeWeaponId = null;

const WEAPON_ID_MAP = {
  weapon_sword:     'sword',
  weapon_blaster:   'blaster',
  weapon_hammer:    'hammer',
  weapon_boomerang: 'boomerang',
  weapon_freeze:    'freezeRay',
  weapon_voidblade: 'voidBlade',
};

// Fixed 60Hz physics tick decoupled from render frame rate
const TICK_MS = 1000 / 60;
let lastTime = 0;
let accumulator = 0;

function tick(dt) {
  if (isPaused()) return; // freeze game while paused
  readInput(player);

  // Animate moving + dynamic platforms first so colliders are up to date
  tickStage(movingPlatforms, dynamicPlatforms, dt);

  updatePlayer(player, dt, colliders, getCameraYaw());

  // Hazard kill checks
  for (const h of hazardObjects) updateKillBrick(h, player);

  // Tick enemies
  const onKillEnemy = (reward) => { gameState.coins += reward; saveCoins(gameState.coins); };
  for (const e of enemyObjects) {
    if (!e.alive) continue;
    switch (e.type) {
      case 'patroller':   updatePatroller(e, dt, player, onKillEnemy); break;
      case 'turret':      updateTurret(e, dt, player, onKillEnemy); break;
      case 'chaser':      updateChaser(e, dt, player, onKillEnemy); break;
      case 'ghost':       updateGhost(e, dt, player, onKillEnemy); break;
      case 'stomper':     updateStomper(e, dt, player, onKillEnemy); break;
      case 'voidWatcher': updateVoidWatcher(e, dt, player, onKillEnemy); break;
    }
  }
  checkBlinkKills(enemyObjects, player, onKillEnemy);

  // Weapon tick
  if (weaponInstance) {
    tickWeapon(weaponInstance, dt);
    updateWeaponProjectiles(weaponInstance, enemyObjects, player, scene, onKillEnemy, dt);
  }

  // Coin collection
  if (coinObjects && coinObjects.length) {
    updateCoins(coinObjects, player, dt, () => {
      gameState.coins++;
      saveCoins(gameState.coins);
    });
  }

  // Void kill — fall below y = -15
  if (player.pos.y < -15 && player.mode !== 'dead') killPlayer(player);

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
      colliders = result.colliders; exit = result.exit;
      movingPlatforms = result.movingPlatforms; dynamicPlatforms = result.dynamicPlatforms;
      hazardObjects = result.hazardObjects; coinObjects = result.coinObjects;
      enemyObjects = result.enemyObjects;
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

  // Sync utility items (speed coil, gravity coil)
  const hasSpeed   = gameState.inventory.includes('util_speed');
  const hasGravity = gameState.inventory.includes('util_gravity');
  player.speedMult = hasSpeed   ? 1.5 : 1;
  player.jumpMult  = hasGravity ? 1.4 : 1;

  // Sync skin with equipped skin
  const equippedSkin = gameState.equipped.skin || null;
  if (equippedSkin !== _activeSkinId) {
    if (equippedSkin && SKIN_COLORS[equippedSkin] !== undefined) {
      applySkin(player, SKIN_COLORS[equippedSkin]);
    }
    _activeSkinId = equippedSkin;
  }

  // Sync trail emitter with equipped trail
  const equippedTrail = gameState.equipped.trail || null;
  if (equippedTrail !== _activeTrailId) {
    destroyTrail(trailEmitter);
    trailEmitter = equippedTrail ? createTrailEmitter(scene, equippedTrail) : null;
    _activeTrailId = equippedTrail;
  }
  if (trailEmitter && player.mode !== 'dead') {
    updateTrail(trailEmitter, player.pos, 1 / 60);
  }

  // Sync pet
  const equippedPet = gameState.equipped.pet || null;
  if (equippedPet !== _activePetId) {
    destroyPet(petInstance, scene);
    petInstance = equippedPet ? createPet(scene, equippedPet) : null;
    _activePetId = equippedPet;
  }
  if (petInstance && player.mode !== 'dead') {
    updatePet(petInstance, player.pos, 1 / 60, []);
  }

  // Sync weapon
  const equippedWeapon = gameState.equipped.weapon || null;
  if (equippedWeapon !== _activeWeaponId) {
    weaponInstance = equippedWeapon ? createWeapon(WEAPON_ID_MAP[equippedWeapon]) : null;
    _activeWeaponId = equippedWeapon;
  }

  animatePlayer(player, 1 / 60);
  updateCamera(camera, player.pos);
  player.mesh.visible = !isFirstPerson();
  updateHUD(gameState);
  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
