import * as THREE from 'three';

export function createCoin(scene, x, y, z) {
  const geo = new THREE.SphereGeometry(0.2, 8, 8);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffd700 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return { mesh, pos: { x, y, z }, collected: false };
}

export function updateCoins(coins, player, dt, onCollect) {
  for (const coin of coins) {
    if (coin.collected) continue;
    // Spin animation
    coin.mesh.rotation.y += 2 * dt;
    // Pickup detection: 0.8u radius
    const dx = player.pos.x - coin.pos.x;
    const dy = player.pos.y - coin.pos.y;
    const dz = player.pos.z - coin.pos.z;
    if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 0.8) {
      coin.collected = true;
      coin.mesh.visible = false;
      if (onCollect) onCollect();
    }
  }
}
