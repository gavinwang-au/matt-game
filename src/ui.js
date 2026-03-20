// HUD overlay for Obby Master
// Elements injected into document.body as a positioned div

const TIER_COLORS = {
  easy:    '#4ade80',
  medium:  '#facc15',
  hard:    '#fb923c',
  extreme: '#f87171',
  insane:  '#c084fc',
};

function getTier(stage) {
  if (stage <= 16) return 'easy';
  if (stage <= 32) return 'medium';
  if (stage <= 48) return 'hard';
  if (stage <= 56) return 'extreme';
  return 'insane';
}

export function initHUD() {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = `
    <style>
      #hud { position: fixed; inset: 0; pointer-events: none; font-family: Arial, sans-serif; color: white; text-shadow: 1px 1px 2px black; }
      #hud-stage { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); font-size: 18px; font-weight: bold; text-align: center; }
      #hud-stage .tier-badge { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-left: 6px; }
      #hud-deaths { position: absolute; top: 38px; left: 50%; transform: translateX(-50%); font-size: 14px; }
      #hud-coins { position: absolute; top: 12px; right: 16px; font-size: 18px; }
      #hud-timer { position: absolute; top: 12px; left: 16px; font-size: 14px; display: none; }
      #hud-abilities { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; }
      .ability-icon { width: 40px; height: 40px; border: 2px solid white; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; text-align: center; background: rgba(0,0,0,0.4); position: relative; }
      .ability-icon .cooldown-ring { position: absolute; inset: 0; border-radius: 4px; background: rgba(0,0,0,0.6); }
      #hud-weapon { position: absolute; bottom: 16px; right: 16px; font-size: 14px; background: rgba(0,0,0,0.4); padding: 6px 10px; border-radius: 6px; }
      #hud-pet { position: absolute; bottom: 56px; right: 16px; font-size: 12px; background: rgba(0,0,0,0.4); padding: 4px 8px; border-radius: 6px; }
      #hud-shop-btn { position: absolute; top: 12px; left: 16px; pointer-events: auto; background: rgba(0,0,0,0.55); border: 2px solid #aaa; color: white; font-size: 14px; padding: 6px 12px; border-radius: 8px; cursor: pointer; }
      #checkpoint-popup { position: absolute; top: 40%; left: 50%; transform: translate(-50%,-50%); font-size: 24px; font-weight: bold; color: #44ff44; opacity: 0; transition: opacity 0.3s; pointer-events: none; }
      #respawn-overlay { position: absolute; inset: 0; background: black; opacity: 0; pointer-events: none; transition: opacity 0.4s; }
    </style>
    <div id="hud-stage">Stage 1 / 64 <span class="tier-badge" style="background:#4ade80"></span></div>
    <div id="hud-deaths">💀 0</div>
    <div id="hud-coins">🪙 0</div>
    <div id="hud-timer">⏱ 0:00.0</div>
    <button id="hud-shop-btn">🛒 Shop</button>
    <div id="hud-abilities"></div>
    <div id="hud-weapon"></div>
    <div id="hud-pet"></div>
    <div id="checkpoint-popup">Checkpoint Reached!</div>
    <div id="respawn-overlay"></div>
  `;
  document.body.appendChild(hud);
  document.getElementById('hud-shop-btn').addEventListener('click', () => {
    if (_shopCallback) _shopCallback();
  });
}

export function updateHUD(gameState) {
  const tier = getTier(gameState.stage || 1);
  const stageEl = document.getElementById('hud-stage');
  if (stageEl) {
    stageEl.innerHTML = `Stage ${gameState.stage || 1} / 64 <span class="tier-badge" style="background:${TIER_COLORS[tier]}"></span>`;
  }
  const deaths = document.getElementById('hud-deaths');
  if (deaths) deaths.textContent = `💀 ${gameState.deaths || 0}`;
  const coins = document.getElementById('hud-coins');
  if (coins) coins.textContent = `🪙 ${gameState.coins || 0}`;
}

export function updateAbilityIcons(abilities, cooldowns) {
  const container = document.getElementById('hud-abilities');
  if (!container) return;
  container.innerHTML = '';
  const abilityNames = { wallJump: 'Wall\nJump', slide: 'Slide', dash: 'Dash', doubleJump: '2×\nJump', gravityFlip: 'Grav\nFlip', phaseBlink: 'Blink' };
  const abilityKeys = ['wallJump', 'slide', 'dash', 'doubleJump', 'gravityFlip', 'phaseBlink'];
  const maxCooldowns = { wallJump: 0, slide: 0, dash: 2, doubleJump: 0, gravityFlip: 5, phaseBlink: 8 };
  for (const key of abilityKeys) {
    if (!abilities[key]) continue;
    const cd = cooldowns[key] || 0;
    const max = maxCooldowns[key] || 1;
    const frac = cd / max;
    const icon = document.createElement('div');
    icon.className = 'ability-icon';
    icon.innerHTML = `<span style="z-index:1;white-space:pre;font-size:10px">${abilityNames[key]}</span>${frac > 0 ? `<div class="cooldown-ring" style="opacity:${frac.toFixed(2)}"></div>` : ''}`;
    container.appendChild(icon);
  }
}

export function updateWeaponHUD(weaponId) {
  const el = document.getElementById('hud-weapon');
  if (el) el.textContent = weaponId ? `⚔ ${weaponId}` : '';
}

export function updatePetHUD(petId) {
  const el = document.getElementById('hud-pet');
  if (el) el.textContent = petId ? `🐾 ${petId}` : '';
}

export function showCheckpointPopup() {
  const el = document.getElementById('checkpoint-popup');
  if (!el) return;
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 2000);
}

export function showRespawnFade(onMidpoint) {
  const el = document.getElementById('respawn-overlay');
  if (!el) return;
  el.style.opacity = '1';
  setTimeout(() => {
    if (onMidpoint) onMidpoint();
    el.style.opacity = '0';
  }, 400);
}

export function toggleTimer(show) {
  const el = document.getElementById('hud-timer');
  if (el) el.style.display = show ? 'block' : 'none';
}

export function updateTimer(seconds) {
  const el = document.getElementById('hud-timer');
  if (!el || el.style.display === 'none') return;
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(1);
  el.textContent = `⏱ ${m}:${s.padStart(4,'0')}`;
}

let paused = false;
let timerVisible = false;
let _shopCallback = null;

export function setShopCallback(fn) { _shopCallback = fn; }

export function isPaused() { return paused; }

export function initPauseMenu(onResume, onToggleTimer, onOpenShop) {
  const overlay = document.createElement('div');
  overlay.id = 'pause-overlay';
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.7);display:none;
    align-items:center;justify-content:center;z-index:200;
    font-family:Arial,sans-serif;color:white;
  `;
  overlay.innerHTML = `
    <div style="background:#222;border-radius:10px;padding:30px;min-width:220px;text-align:center">
      <h2 style="margin-bottom:20px">⏸ Paused</h2>
      <button id="pause-resume" style="display:block;width:100%;margin-bottom:10px;padding:10px;background:#226622;border:none;color:white;border-radius:6px;cursor:pointer;font-size:15px">▶ Resume</button>
      <button id="pause-timer" style="display:block;width:100%;margin-bottom:10px;padding:10px;background:#555;border:none;color:white;border-radius:6px;cursor:pointer;font-size:15px">⏱ Toggle Timer</button>
      <button id="pause-shop" style="display:block;width:100%;padding:10px;background:#444;border:none;color:white;border-radius:6px;cursor:pointer;font-size:15px">🛒 Shop</button>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById('pause-resume').addEventListener('click', () => {
    closePauseMenu();
    if (onResume) onResume();
  });

  document.getElementById('pause-timer').addEventListener('click', () => {
    timerVisible = !timerVisible;
    toggleTimer(timerVisible);
    if (onToggleTimer) onToggleTimer(timerVisible);
  });

  document.getElementById('pause-shop').addEventListener('click', () => {
    closePauseMenu();
    if (onOpenShop) onOpenShop();
  });

  // Escape key toggles pause
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') {
      if (paused) closePauseMenu();
      else openPauseMenu();
    }
  });
}

function openPauseMenu() {
  paused = true;
  const el = document.getElementById('pause-overlay');
  if (el) el.style.display = 'flex';
}

function closePauseMenu() {
  paused = false;
  const el = document.getElementById('pause-overlay');
  if (el) el.style.display = 'none';
}
