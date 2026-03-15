import * as THREE from 'three';

// Trail particle emitter attached to player feet
export function createTrailEmitter(scene, trailId) {
  const colors = {
    trail_fire:    0xff4400,
    trail_stars:   0xffffaa,
    trail_ice:     0x88ddff,
    trail_rainbow: 0xff00ff,
  };
  return {
    scene,
    color: colors[trailId] || 0xffffff,
    particles: [],
    t: 0,
  };
}

export function updateTrail(emitter, playerPos, dt) {
  if (!emitter) return;
  emitter.t += dt;
  // Spawn a particle every 0.05s
  if (emitter.t >= 0.05) {
    emitter.t = 0;
    const geo = new THREE.SphereGeometry(0.08, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color: emitter.color, transparent: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(playerPos.x, playerPos.y - 0.7, playerPos.z);
    emitter.scene.add(mesh);
    emitter.particles.push({ mesh, mat, life: 0.5, maxLife: 0.5 });
  }
  // Tick particles
  for (let i = emitter.particles.length - 1; i >= 0; i--) {
    const p = emitter.particles[i];
    p.life -= dt;
    p.mat.opacity = p.life / p.maxLife;
    if (p.life <= 0) {
      emitter.scene.remove(p.mesh);
      emitter.particles.splice(i, 1);
    }
  }
}

export function destroyTrail(emitter) {
  if (!emitter) return;
  for (const p of emitter.particles) emitter.scene.remove(p.mesh);
  emitter.particles = [];
}

// Skin: change player mesh material color
export function applySkin(player, skinColor) {
  if (player.mesh && player.mesh.material) {
    player.mesh.material.color.setHex(skinColor);
  }
}

// Pet: cosmetic follower
const PET_COLORS = {
  pet_slime:   0x44dd44,
  pet_robot:   0xaaaaaa,
  pet_ghost:   0xeeeeff,
  pet_dragon:  0x4488ff,
  pet_phoenix: 0xff8800,
  pet_voidcat: 0x440066,
};

export function createPet(scene, petId) {
  const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const mat = new THREE.MeshLambertMaterial({ color: PET_COLORS[petId] || 0xffffff });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
  return { mesh, petId, bobT: 0 };
}

export function updatePet(pet, playerPos, dt, enemies) {
  if (!pet) return;
  pet.bobT += dt * 3;
  // Follow 1.5u behind, 0.5u above player
  const targetX = playerPos.x;
  const targetY = playerPos.y + 0.5 + Math.sin(pet.bobT) * 0.1;
  const targetZ = playerPos.z + 1.5;
  pet.mesh.position.x += (targetX - pet.mesh.position.x) * 0.1;
  pet.mesh.position.y += (targetY - pet.mesh.position.y) * 0.1;
  pet.mesh.position.z += (targetZ - pet.mesh.position.z) * 0.1;
  // Spin idle
  pet.mesh.rotation.y += dt;
  // Cower near enemies (within 5u)
  const px = playerPos.x, pz = playerPos.z;
  if (enemies) {
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = px - e.pos.x, dz = pz - e.pos.z;
      if (Math.sqrt(dx*dx + dz*dz) < 5) {
        pet.mesh.scale.setScalar(0.7); // shrink to cower
        return;
      }
    }
  }
  pet.mesh.scale.setScalar(1);
}

export function destroyPet(pet, scene) {
  if (pet) scene.remove(pet.mesh);
}
