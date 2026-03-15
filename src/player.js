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
  const geo = new THREE.BoxGeometry(PLAYER_W * 2, PLAYER_H * 2, PLAYER_D * 2);
  const mat = new THREE.MeshLambertMaterial({ color: 0x4488ff });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  scene.add(mesh);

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
    doubleJumpUsed: false,
    gravityFlipActive: false,
    inGravityZone: false,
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
  vel.x = (moveX * Math.cos(yaw) - moveZ * Math.sin(yaw)) * WALK_SPEED;
  vel.z = (moveX * Math.sin(yaw) + moveZ * Math.cos(yaw)) * WALK_SPEED;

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
    vel.y = JUMP_FORCE;
    player.grounded = false;
    player.mode = 'jumping';
    input.jump = false;
  }

  // Integrate
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;

  // Collision resolution (stub — filled in Task 7)
  player.grounded = false;
  resolveCollisions(player, colliders);

  player.mesh.position.copy(pos);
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
