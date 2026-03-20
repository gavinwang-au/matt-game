const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });

export function readInput(player) {
  player.input.forward = !!keys['KeyW'];
  player.input.back    = !!keys['KeyS'];
  player.input.left    = !!keys['KeyA'];
  player.input.right   = !!keys['KeyD'];

  // Jump: Space or CapsLock — trigger once on press, not held
  const jumpDown = !!(keys['Space'] || keys['CapsLock']);
  if (jumpDown && !player.input.jumpHeld) {
    player.input.jump = true;
  }
  player.input.jumpHeld = jumpDown;

  player.input.dashKey = !!(keys['KeyE'] && !player.input.dashHeld);
  player.input.dashHeld = !!keys['KeyE'];
  player.input.slideHeld = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
  player.input.gravityFlipKey = !!(keys['KeyQ'] && !player.input.gravityFlipHeld);
  player.input.gravityFlipHeld = !!keys['KeyQ'];
  player.input.blinkKey = !!(keys['KeyR'] && !player.input.blinkHeld);
  player.input.blinkHeld = !!keys['KeyR'];
}
