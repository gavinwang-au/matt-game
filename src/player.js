import * as THREE from 'three';
import { aabbMTV, aabbOverlap } from './physics.js';
import { triggerFallingPlatform } from './platforms.js';

export const PLAYER_W = 0.4;
export const PLAYER_H = 0.8;
export const PLAYER_D = 0.4;

const GRAVITY = -28;
export const WALK_SPEED = 6;
export const JUMP_FORCE = 10;

export function createPlayer(scene) {
  const group = new THREE.Group();

  // Noob colors
  const headMat  = new THREE.MeshLambertMaterial({ color: 0xffcc00 }); // yellow
  const torsoMat = new THREE.MeshLambertMaterial({ color: 0x0055aa }); // blue
  const limbMat  = new THREE.MeshLambertMaterial({ color: 0x00aa00 }); // green
  const eyeMat   = new THREE.MeshLambertMaterial({ color: 0x111111 });

  // Head  (top of AABB: pos.y + 0.25 → pos.y + 0.80)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), headMat);
  head.position.set(0, 0.52, 0);
  group.add(head);

  // Eyes parented to head so they move with it
  const eyeGeo = new THREE.BoxGeometry(0.10, 0.10, 0.02);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.13, 0.02, 0.285); // relative to head center
  head.add(lEye);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set( 0.13, 0.02, 0.285);
  head.add(rEye);

  // Torso  (-0.30 → +0.25, center -0.025)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.55, 0.45), torsoMat);
  torso.position.set(0, -0.025, 0);
  group.add(torso);

  // Arms (flanking torso)
  const armGeo = new THREE.BoxGeometry(0.22, 0.55, 0.22);
  const lArm = new THREE.Mesh(armGeo, limbMat);
  lArm.position.set(-0.46, -0.025, 0);
  group.add(lArm);
  const rArm = new THREE.Mesh(armGeo, limbMat);
  rArm.position.set( 0.46, -0.025, 0);
  group.add(rArm);

  // Legs  (-0.80 → -0.30, center -0.55)
  const legGeo = new THREE.BoxGeometry(0.30, 0.50, 0.30);
  const lLeg = new THREE.Mesh(legGeo, limbMat);
  lLeg.position.set(-0.18, -0.55, 0);
  group.add(lLeg);
  const rLeg = new THREE.Mesh(legGeo, limbMat);
  rLeg.position.set( 0.18, -0.55, 0);
  group.add(rLeg);

  group.traverse(c => { if (c.isMesh) c.castShadow = true; });
  scene.add(group);
  const mesh = group;

  return {
    mesh,
    pos: new THREE.Vector3(0, 2, 0),
    vel: new THREE.Vector3(),
    grounded: false,
    mode: 'grounded', // 'grounded' | 'jumping' | 'dead'
    input: {
      left: false, right: false, forward: false, back: false,
      jump: false, jumpHeld: false,
    },
    abilities: {
      wallJump: false, slide: false, dash: false,
      doubleJump: false, gravityFlip: false, phaseBlink: false,
    },
    cooldowns: { dash: 0, gravityFlip: 0, phaseBlink: 0 },
    speedMult: 1,
    jumpMult: 1,
    limbs: { head, lArm, rArm, lLeg, rLeg },
    walkCycle: 0,
    doubleJumpUsed: false,
    gravityFlipActive: false,
    inGravityZone: false,
    dashTimer: 0,
    dashVel: { x: 0, z: 0 },
    gravityFlipTimer: 0,
    blinkFrame: false,
    sliding: false,
  };
}

export function updatePlayer(player, dt, colliders, cameraYaw) {
  const { input, vel, pos } = player;

  // Tick down cooldowns
  for (const key of Object.keys(player.cooldowns)) {
    if (player.cooldowns[key] > 0) player.cooldowns[key] = Math.max(0, player.cooldowns[key] - dt);
  }

  // Horizontal movement relative to camera yaw
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveZ = (input.back ? 1 : 0) - (input.forward ? 1 : 0);
  const yaw = cameraYaw || 0;
  // Camera-relative movement:
  // Camera sits at (sin(yaw), cos(yaw)) behind player → forward = (-sin, -cos)
  // right = (cos, -sin).  moveZ = back-forward, moveX = right-left.
  vel.x = (moveX * Math.cos(yaw) + moveZ * Math.sin(yaw)) * WALK_SPEED * player.speedMult;
  vel.z = (-moveX * Math.sin(yaw) + moveZ * Math.cos(yaw)) * WALK_SPEED * player.speedMult;

  // Detect gravity flip zone overlap
  player.inGravityZone = false;
  for (const col of colliders) {
    if (col.type === 'gravityFlipZone') {
      const pBox = { x: pos.x, y: pos.y, z: pos.z, w: PLAYER_W, h: PLAYER_H, d: PLAYER_D };
      if (aabbOverlap(pBox, col.aabb)) {
        player.inGravityZone = true;
        break;
      }
    }
  }

  // Determine effective gravity direction
  // Stacking rule: zone XOR ability = flipped; both or neither = normal
  const gravityFlipped = player.inGravityZone !== player.gravityFlipActive;
  const effectiveGravity = gravityFlipped ? -GRAVITY : GRAVITY; // GRAVITY is negative (-28), so -GRAVITY is positive (+28) for upward

  // Gravity
  vel.y += effectiveGravity * dt;

  // Jump
  if (input.jump && player.grounded) {
    vel.y = JUMP_FORCE * player.jumpMult;
    player.grounded = false;
    player.mode = 'jumping';
    input.jump = false;
  }

  // --- Wall Jump ---
  if (player.abilities.wallJump && !player.grounded && input.jump) {
    // Detect wall proximity: check if there's a collider within 0.5u on x or z axis
    const wallNormal = detectNearWall(player, colliders);
    if (wallNormal) {
      player.vel.y = JUMP_FORCE;
      player.vel.x = wallNormal.x * WALK_SPEED;
      player.vel.z = wallNormal.z * WALK_SPEED;
      player.doubleJumpUsed = false;
      input.jump = false;
    }
  }

  // --- Double Jump ---
  if (player.abilities.doubleJump && !player.grounded && !player.doubleJumpUsed && input.jump) {
    player.vel.y = JUMP_FORCE;
    player.doubleJumpUsed = true;
    input.jump = false;
  }

  // --- Slide ---
  if (player.abilities.slide && player.grounded && input.slideHeld) {
    player.mode = 'sliding';
    // Reduce hitbox height and increase forward speed
    player.sliding = true;
  } else {
    player.sliding = false;
    if (player.mode === 'sliding') player.mode = 'grounded';
  }

  // --- Dash (E key, 2s cooldown, 0.3s duration) ---
  if (player.abilities.dash && input.dashKey && player.cooldowns.dash <= 0 && player.mode !== 'dead' && !player.sliding) {
    const yaw = cameraYaw || 0;
    player.dashVel = {
      x: -Math.sin(yaw) * 15,
      z: -Math.cos(yaw) * 15,
    };
    player.dashTimer = 0.3;
    player.cooldowns.dash = 2;
    input.dashKey = false;
  }
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.vel.x = player.dashVel.x;
    player.vel.z = player.dashVel.z;
    if (player.dashTimer <= 0) player.dashTimer = 0;
  }

  // --- Gravity Flip (Q key, 5s cooldown, gravityFlipActive lasts 3s) ---
  if (player.abilities.gravityFlip && input.gravityFlipKey && player.cooldowns.gravityFlip <= 0) {
    player.gravityFlipActive = true;
    player.gravityFlipTimer = 3;
    player.cooldowns.gravityFlip = 5;
    input.gravityFlipKey = false;
  }
  if (player.gravityFlipActive) {
    player.gravityFlipTimer -= dt;
    if (player.gravityFlipTimer <= 0) {
      player.gravityFlipActive = false;
      player.gravityFlipTimer = 0;
    }
  }

  // --- Phase Blink (R key, 8s cooldown, teleports 4u forward) ---
  if (player.abilities.phaseBlink && input.blinkKey && player.cooldowns.phaseBlink <= 0) {
    const yaw = cameraYaw || 0;
    player.pos.x -= Math.sin(yaw) * 4;
    player.pos.z -= Math.cos(yaw) * 4;
    player.cooldowns.phaseBlink = 8;
    player.blinkFrame = true; // flag for enemy kill detection (Task 18)
    input.blinkKey = false;
  }

  // Integrate
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;

  // Collision resolution (stub — filled in Task 7)
  player.grounded = false;
  resolveCollisions(player, colliders);

  player.mesh.position.copy(pos);

  // Face the direction of movement
  if (Math.abs(vel.x) > 0.1 || Math.abs(vel.z) > 0.1) {
    player.mesh.rotation.y = -Math.atan2(vel.x, vel.z);
  }
}

function detectNearWall(player, colliders) {
  const WALL_DIST = 0.5;
  const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
  // Check colliders near player on x or z axis
  for (const col of colliders) {
    const dx = Math.abs(px - col.aabb.x);
    const dy = Math.abs(py - col.aabb.y);
    const dz = Math.abs(pz - col.aabb.z);
    if (dy < col.aabb.h + PLAYER_H) { // vertically aligned
      if (dx < col.aabb.w + PLAYER_W + WALL_DIST && dz < col.aabb.d + PLAYER_D) {
        // Wall on X axis
        return { x: (px > col.aabb.x ? 1 : -1), z: 0 };
      }
      if (dz < col.aabb.d + PLAYER_D + WALL_DIST && dx < col.aabb.w + PLAYER_W) {
        // Wall on Z axis
        return { x: 0, z: (pz > col.aabb.z ? 1 : -1) };
      }
    }
  }
  return null;
}

function resolveCollisions(player, colliders) {
  const pBox = {
    x: player.pos.x, y: player.pos.y, z: player.pos.z,
    w: PLAYER_W, h: PLAYER_H, d: PLAYER_D,
  };
  for (const col of colliders) {
    if (col.solid === false) continue; // skip non-solid (e.g. disappearing when invisible)
    const mtv = aabbMTV(pBox, col.aabb);
    if (!mtv) continue;
    player.pos[mtv.axis] += mtv.depth;
    pBox[mtv.axis] += mtv.depth;
    if (mtv.axis === 'y' && mtv.depth > 0) {
      player.grounded = true;
      player.vel.y = 0;
      player.mode = 'grounded';
      player.doubleJumpUsed = false;
      // Carry player with moving platform
      if (col.type === 'moving') {
        player.pos.x += col.dx || 0;
        player.pos.z += col.dz || 0;
        pBox.x = player.pos.x;
        pBox.z = player.pos.z;
      }
    } else if (mtv.axis === 'y' && mtv.depth < 0) {
      player.vel.y = 0; // hit ceiling
    }

    // Bouncy: override upward velocity
    if (col.type === 'bouncy' && mtv.axis === 'y' && mtv.depth > 0) {
      player.vel.y = JUMP_FORCE * 1.8;
      player.grounded = false;
    }

    // Conveyor: push player horizontally when grounded on top
    if (col.type === 'conveyor' && mtv.axis === 'y' && mtv.depth > 0) {
      player.vel[col.axis] += col.speed;
    }

    // Trigger falling platform on player landing
    if (col.type === 'falling' && mtv.axis === 'y' && mtv.depth > 0) {
      triggerFallingPlatform(col);
    }
  }

  // Teleporter and wrap portal — trigger volumes
  for (const col of colliders) {
    if (col.type !== 'teleporter' && col.type !== 'wrapPortal') continue;
    const pBox = { x: player.pos.x, y: player.pos.y, z: player.pos.z, w: PLAYER_W, h: PLAYER_H, d: PLAYER_D };
    const overlapping = aabbOverlap(pBox, col.aabb);
    if (overlapping && !col.triggered) {
      col.triggered = true;
      player.pos.set(col.exit.x, col.exit.y + 1, col.exit.z);
      if (col.type === 'teleporter') {
        player.vel.set(0, 0, 0);
      }
    } else if (!overlapping) {
      col.triggered = false;
    }
  }
}

const LERP = (a, b, t) => a + (b - a) * t;

export function animatePlayer(player, dt) {
  const { limbs, vel, grounded, mode } = player;
  if (!limbs || mode === 'dead') return;

  const hspeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
  const moving = hspeed > 0.5;

  if (grounded && moving) {
    // Walking: swing limbs proportional to movement speed
    player.walkCycle += dt * hspeed * 2.2;
    const swing = Math.sin(player.walkCycle) * 0.65;
    limbs.lLeg.rotation.x = swing;
    limbs.rLeg.rotation.x = -swing;
    limbs.lArm.rotation.x = -swing * 0.5;
    limbs.rArm.rotation.x =  swing * 0.5;
    // Subtle head bob
    limbs.head.position.y = 0.52 + Math.abs(Math.sin(player.walkCycle)) * 0.03;
  } else if (!grounded) {
    // Airborne pose: legs tuck up, arms raise
    player.walkCycle = 0;
    const legTarget = vel.y > 0 ? -0.4 : 0.25;
    const armTarget = -0.7;
    const t = Math.min(dt * 12, 1);
    limbs.lLeg.rotation.x = LERP(limbs.lLeg.rotation.x, legTarget, t);
    limbs.rLeg.rotation.x = LERP(limbs.rLeg.rotation.x, legTarget, t);
    limbs.lArm.rotation.x = LERP(limbs.lArm.rotation.x, armTarget, t);
    limbs.rArm.rotation.x = LERP(limbs.rArm.rotation.x, armTarget, t);
    limbs.head.position.y = LERP(limbs.head.position.y, 0.52, t);
  } else {
    // Idle: ease everything back to rest
    player.walkCycle = 0;
    const t = Math.min(dt * 10, 1);
    limbs.lLeg.rotation.x = LERP(limbs.lLeg.rotation.x, 0, t);
    limbs.rLeg.rotation.x = LERP(limbs.rLeg.rotation.x, 0, t);
    limbs.lArm.rotation.x = LERP(limbs.lArm.rotation.x, 0, t);
    limbs.rArm.rotation.x = LERP(limbs.rArm.rotation.x, 0, t);
    limbs.head.position.y = LERP(limbs.head.position.y, 0.52, t);
  }
}

export function unlockAbilitiesForWorld(player, worldNum) {
  if (worldNum >= 2) { player.abilities.wallJump = true; player.abilities.slide = true; }
  if (worldNum >= 3) { player.abilities.dash = true; }
  if (worldNum >= 4) { player.abilities.doubleJump = true; }
  if (worldNum >= 5) { player.abilities.gravityFlip = true; }
  if (worldNum >= 8) { player.abilities.phaseBlink = true; }
}
