const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });

export function readInput(player) {
  player.input.forward = !!(keys['KeyW'] || keys['ArrowUp']);
  player.input.back    = !!(keys['KeyS'] || keys['ArrowDown']);
  player.input.left    = !!(keys['KeyA'] || keys['ArrowLeft']);
  player.input.right   = !!(keys['KeyD'] || keys['ArrowRight']);

  // Jump: trigger once on press, not held
  if (keys['Space'] && !player.input.jumpHeld) {
    player.input.jump = true;
  }
  player.input.jumpHeld = !!keys['Space'];

  player.input.dashKey = !!(keys['KeyE'] && !player.input.dashHeld);
  player.input.dashHeld = !!keys['KeyE'];
  player.input.slideHeld = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
  player.input.gravityFlipKey = !!(keys['KeyQ'] && !player.input.gravityFlipHeld);
  player.input.gravityFlipHeld = !!keys['KeyQ'];
  player.input.blinkKey = !!(keys['KeyR'] && !player.input.blinkHeld);
  player.input.blinkHeld = !!keys['KeyR'];
}
