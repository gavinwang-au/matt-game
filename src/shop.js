import { saveCoins, saveInventory, saveEquipped } from './checkpoints.js';

export const SHOP_ITEMS = [
  // Trails
  { id: 'trail_fire',    type: 'trail',   name: 'Fire Trail',    cost: 10  },
  { id: 'trail_stars',   type: 'trail',   name: 'Stars Trail',   cost: 20  },
  { id: 'trail_ice',     type: 'trail',   name: 'Ice Trail',     cost: 30  },
  { id: 'trail_rainbow', type: 'trail',   name: 'Rainbow Trail', cost: 50  },
  // Skins
  { id: 'skin_classic',  type: 'skin',    name: 'Classic',       cost: 0   },
  { id: 'skin_lava',     type: 'skin',    name: 'Lava Red',      cost: 50  },
  { id: 'skin_ice',      type: 'skin',    name: 'Ice Blue',      cost: 75  },
  { id: 'skin_neon',     type: 'skin',    name: 'Neon Green',    cost: 100 },
  { id: 'skin_void',     type: 'skin',    name: 'Void Dark',     cost: 150 },
  { id: 'skin_gold',     type: 'skin',    name: 'Golden',        cost: 200 },
  // Pets
  { id: 'pet_slime',     type: 'pet',     name: 'Slime',         cost: 80  },
  { id: 'pet_robot',     type: 'pet',     name: 'Robot',         cost: 120 },
  { id: 'pet_ghost',     type: 'pet',     name: 'Ghost',         cost: 150 },
  { id: 'pet_dragon',    type: 'pet',     name: 'Dragon',        cost: 200 },
  { id: 'pet_phoenix',   type: 'pet',     name: 'Phoenix',       cost: 300 },
  { id: 'pet_voidcat',   type: 'pet',     name: 'Void Cat',      cost: 400 },
  // Weapons
  { id: 'weapon_sword',     type: 'weapon', name: 'Sword',     cost: 150 },
  { id: 'weapon_blaster',   type: 'weapon', name: 'Blaster',   cost: 200 },
  { id: 'weapon_hammer',    type: 'weapon', name: 'Hammer',    cost: 250 },
  { id: 'weapon_boomerang', type: 'weapon', name: 'Boomerang', cost: 180 },
  { id: 'weapon_freeze',    type: 'weapon', name: 'Freeze Ray',cost: 220 },
  { id: 'weapon_voidblade', type: 'weapon', name: 'Void Blade',cost: 350 },
  // Utility
  { id: 'util_gravity',  type: 'utility', name: 'Gravity Coil', cost: 100 },
  { id: 'util_speed',    type: 'utility', name: 'Speed Coil',   cost: 100 },
];

export const SKIN_COLORS = {
  skin_classic: 0x4488ff,
  skin_lava:    0xdd2200,
  skin_ice:     0x88ccff,
  skin_neon:    0x00ee44,
  skin_void:    0x111133,
  skin_gold:    0xffd700,
};

export function buyItem(itemId, gameState) {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item) return false;
  if (item.cost > 0 && gameState.coins < item.cost) return false;
  if (gameState.inventory.includes(itemId)) return false;
  gameState.coins -= item.cost;
  gameState.inventory.push(itemId);
  saveCoins(gameState.coins);
  saveInventory(gameState.inventory);
  return true;
}

export function equipItem(itemId, gameState) {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item || !gameState.inventory.includes(itemId)) return false;
  gameState.equipped[item.type] = itemId;
  saveEquipped(gameState.equipped);
  return true;
}

// Shop UI overlay
let shopOpen = false;

export function initShop(gameState, onBuy, onEquip) {
  const overlay = document.createElement('div');
  overlay.id = 'shop-overlay';
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.85);display:none;
    overflow-y:auto;padding:20px;color:white;font-family:Arial,sans-serif;z-index:100;
  `;
  overlay.innerHTML = `
    <h2 style="text-align:center;margin-bottom:16px">🛒 Shop</h2>
    <button id="shop-close" style="position:absolute;top:12px;right:16px;background:#444;border:none;color:white;padding:6px 14px;cursor:pointer;border-radius:4px;font-size:16px">✕</button>
    <div id="shop-coins" style="text-align:center;font-size:18px;margin-bottom:12px">🪙 0</div>
    <div id="shop-items" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px"></div>
  `;
  document.body.appendChild(overlay);
  document.getElementById('shop-close').addEventListener('click', closeShop);

  // Expose open/close globally
  window.openShop = () => openShop(gameState, onBuy, onEquip);
}

function openShop(gameState, onBuy, onEquip) {
  shopOpen = true;
  const overlay = document.getElementById('shop-overlay');
  overlay.style.display = 'block';
  renderShopItems(gameState, onBuy, onEquip);
}

export function closeShop() {
  shopOpen = false;
  const overlay = document.getElementById('shop-overlay');
  if (overlay) overlay.style.display = 'none';
}

export function isShopOpen() { return shopOpen; }

function renderShopItems(gameState, onBuy, onEquip) {
  document.getElementById('shop-coins').textContent = `🪙 ${gameState.coins}`;
  const container = document.getElementById('shop-items');
  container.innerHTML = '';
  for (const item of SHOP_ITEMS) {
    const owned = gameState.inventory.includes(item.id) || item.cost === 0;
    const equipped = gameState.equipped[item.type] === item.id;
    const card = document.createElement('div');
    card.style.cssText = `background:${owned ? '#2a4a2a' : '#333'};border:1px solid ${owned ? '#4a8' : '#666'};border-radius:6px;padding:10px;text-align:center;`;
    card.innerHTML = `
      <div style="font-size:13px;font-weight:bold;margin-bottom:4px">${item.name}</div>
      <div style="font-size:12px;color:#ffd700;margin-bottom:8px">${item.cost > 0 ? `🪙 ${item.cost}` : 'Free'}</div>
      ${owned
        ? `<button style="background:${equipped ? '#2266ff' : '#555'};border:none;color:white;padding:4px 10px;cursor:pointer;border-radius:4px;width:100%" onclick="(function(){window._shopEquip('${item.id}')})()">
            ${equipped ? 'Equipped' : 'Equip'}
          </button>`
        : `<button style="background:${gameState.coins >= item.cost ? '#226622' : '#444'};border:none;color:white;padding:4px 10px;cursor:${gameState.coins >= item.cost ? 'pointer' : 'not-allowed'};border-radius:4px;width:100%" onclick="(function(){window._shopBuy('${item.id}')})()">
            Buy
          </button>`
      }
    `;
    container.appendChild(card);
  }
  // Wire callbacks
  window._shopBuy = (id) => { if (onBuy(id)) renderShopItems(gameState, onBuy, onEquip); };
  window._shopEquip = (id) => { onEquip(id); renderShopItems(gameState, onBuy, onEquip); };
}
