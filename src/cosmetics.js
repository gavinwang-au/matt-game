import * as THREE from 'three';

const TRAIL_CONFIGS = {
  trail_fire:    { color: 0xff4400, size: 0.12, life: 0.6, vy:  0.8, rainbow: false },
  trail_stars:   { color: 0xffffaa, size: 0.07, life: 0.8, vy:  0.2, rainbow: false },
  trail_ice:     { color: 0x88ddff, size: 0.10, life: 0.5, vy: -0.3, rainbow: false },
  trail_rainbow: { color: 0xff00ff, size: 0.10, life: 0.6, vy:  0.1, rainbow: true  },
};

export function createTrailEmitter(scene, trailId) {
  const cfg = TRAIL_CONFIGS[trailId] || TRAIL_CONFIGS.trail_stars;
  return { scene, trailId, cfg, particles: [], t: 0, hue: 0 };
}

export function updateTrail(emitter, playerPos, dt) {
  if (!emitter) return;

  // Advance rainbow hue
  if (emitter.cfg.rainbow) emitter.hue = (emitter.hue + dt * 1.5) % 1;

  emitter.t += dt;
  if (emitter.t >= 0.04) {
    emitter.t = 0;
    const color = emitter.cfg.rainbow
      ? new THREE.Color().setHSL(emitter.hue, 1.0, 0.55).getHex()
      : emitter.cfg.color;

    const geo = new THREE.SphereGeometry(emitter.cfg.size, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      playerPos.x + (Math.random() - 0.5) * 0.15,
      playerPos.y - 0.7,
      playerPos.z + (Math.random() - 0.5) * 0.15,
    );
    emitter.scene.add(mesh);
    emitter.particles.push({
      mesh, mat,
      life: emitter.cfg.life,
      maxLife: emitter.cfg.life,
      vy: emitter.cfg.vy,
    });
  }

  for (let i = emitter.particles.length - 1; i >= 0; i--) {
    const p = emitter.particles[i];
    p.life -= dt;
    p.mesh.position.y += p.vy * dt;
    p.mat.opacity = Math.max(0, p.life / p.maxLife);
    if (p.life <= 0) {
      emitter.scene.remove(p.mesh);
      p.mesh.geometry.dispose(); p.mat.dispose();
      emitter.particles.splice(i, 1);
    }
  }
}

export function destroyTrail(emitter) {
  if (!emitter) return;
  for (const p of emitter.particles) {
    emitter.scene.remove(p.mesh);
    p.mat.dispose();
  }
  emitter.particles = [];
}

// Skin: tint the noob's head color
export function applySkin(player, skinColor) {
  if (!player.mesh) return;
  player.mesh.traverse(c => {
    if (c.isMesh && c.material) {
      // Keep eyes dark — skip meshes that are the eye color
      if (c.material.color.getHex() === 0x111111) return;
      c.material.color.setHex(skinColor);
    }
  });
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
  const targetX = playerPos.x;
  const targetY = playerPos.y + 0.5 + Math.sin(pet.bobT) * 0.1;
  const targetZ = playerPos.z + 1.5;
  pet.mesh.position.x += (targetX - pet.mesh.position.x) * 0.1;
  pet.mesh.position.y += (targetY - pet.mesh.position.y) * 0.1;
  pet.mesh.position.z += (targetZ - pet.mesh.position.z) * 0.1;
  pet.mesh.rotation.y += dt;
  if (enemies) {
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = playerPos.x - e.pos.x, dz = playerPos.z - e.pos.z;
      if (Math.sqrt(dx*dx + dz*dz) < 5) { pet.mesh.scale.setScalar(0.7); return; }
    }
  }
  pet.mesh.scale.setScalar(1);
}

export function destroyPet(pet, scene) {
  if (pet) scene.remove(pet.mesh);
}
