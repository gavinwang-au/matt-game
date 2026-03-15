import * as THREE from 'three';

export function createStaticPlatform(scene, x, y, z, w, h, d, color = 0x44aa44) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return {
    mesh, type: 'static',
    aabb: { x, y, z, w: w / 2, h: h / 2, d: d / 2 },
  };
}
