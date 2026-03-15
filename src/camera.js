const CAM_DIST = 5;
const CAM_HEIGHT = 2;
let yaw = 0;

export function initCamera(canvas) {
  let dragging = false;
  let lastX = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.005;
    lastX = e.clientX;
  });
}

export function updateCamera(camera, playerPos) {
  camera.position.x = playerPos.x + Math.sin(yaw) * CAM_DIST;
  camera.position.z = playerPos.z + Math.cos(yaw) * CAM_DIST;
  camera.position.y = playerPos.y + CAM_HEIGHT;
  camera.lookAt(playerPos.x, playerPos.y + 0.5, playerPos.z);
}

export function getCameraYaw() { return yaw; }
