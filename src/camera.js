const CAM_DIST_MIN = 0;
const CAM_DIST_MAX = 12;
const CAM_HEIGHT = 2;

let yaw = 0;
let pitch = 0;
let camDist = 5;
let _canvas = null;
let pointerLocked = false;
let wasFirstPerson = false;

const camKeys = {};

export function initCamera(canvas) {
  _canvas = canvas;

  // Pointer lock for first-person shiftlock
  document.addEventListener('pointerlockchange', () => {
    pointerLocked = !!document.pointerLockElement;
  });

  // Mouse drag (third-person) OR pointer-lock look (first-person)
  let dragging = false;
  let lastX = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => {
    if (pointerLocked) {
      yaw   -= e.movementX * 0.003;
      pitch -= e.movementY * 0.003;
      pitch  = Math.max(-1.4, Math.min(1.4, pitch)); // clamp: no flip
    } else if (dragging) {
      yaw -= (e.clientX - lastX) * 0.005;
      lastX = e.clientX;
    }
  });

  // Click canvas to re-acquire pointer lock in first-person
  canvas.addEventListener('click', () => {
    if (camDist < 0.5 && !pointerLocked) {
      canvas.requestPointerLock();
    }
  });

  // Scroll to zoom
  canvas.addEventListener('wheel', e => {
    camDist = Math.max(CAM_DIST_MIN, Math.min(CAM_DIST_MAX, camDist + e.deltaY * 0.01));
  }, { passive: true });

  // Arrow keys — prevent browser scroll
  const ARROW_KEYS = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
  window.addEventListener('keydown', e => {
    if (ARROW_KEYS.has(e.code)) e.preventDefault();
    camKeys[e.code] = true;
  });
  window.addEventListener('keyup', e => { camKeys[e.code] = false; });
}

export function updateCamera(camera, playerPos) {
  // Arrow left/right rotate; up/down zoom
  if (camKeys['ArrowLeft'])  yaw += 0.03;
  if (camKeys['ArrowRight']) yaw -= 0.03;
  if (camKeys['ArrowUp'])    camDist = Math.max(CAM_DIST_MIN, camDist - 0.15);
  if (camKeys['ArrowDown'])  camDist = Math.min(CAM_DIST_MAX, camDist + 0.15);

  const fp = camDist < 0.5;

  // Transition to/from first-person: request / exit pointer lock
  if (fp && !wasFirstPerson) {
    _canvas.requestPointerLock();
  } else if (!fp && wasFirstPerson && pointerLocked) {
    document.exitPointerLock();
    pitch = 0; // reset pitch on exit
  }
  wasFirstPerson = fp;

  if (fp) {
    // First-person: eye at head level, look in yaw+pitch direction
    const eyeY = playerPos.y + 0.52;
    camera.position.set(playerPos.x, eyeY, playerPos.z);
    camera.lookAt(
      playerPos.x - Math.sin(yaw) * Math.cos(pitch) * 10,
      eyeY        + Math.sin(pitch) * 10,
      playerPos.z - Math.cos(yaw) * Math.cos(pitch) * 10,
    );
  } else {
    // Third-person orbit
    camera.position.x = playerPos.x + Math.sin(yaw) * camDist;
    camera.position.z = playerPos.z + Math.cos(yaw) * camDist;
    camera.position.y = playerPos.y + CAM_HEIGHT;
    camera.lookAt(playerPos.x, playerPos.y + 0.5, playerPos.z);
  }
}

export function getCameraYaw() { return yaw; }
export function isFirstPerson() { return camDist < 0.5; }
