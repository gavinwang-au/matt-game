# Obby Master — Game Design Spec
**Date:** 2026-03-15
**Status:** Approved (v2 — post spec review)

---

## 1. Overview

**Title:** Obby Master
**Genre:** 3D Obstacle Course
**Platform:** Web browser (Three.js / WebGL)
**Visual Style:** Roblox Blocky — chunky coloured block meshes, bright solid palette, bold geometry
**Save System:** `localStorage` — stage progress, coins, cosmetics, best times, death count
**Physics tick rate:** Fixed 60Hz timestep (decoupled from render frame rate)

---

## 2. Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Renderer | Three.js (WebGL) | 3D rendering, lighting, shadows, particles |
| Physics | Custom AABB, 60Hz fixed tick | Fast, predictable, consistent across devices |
| Language | Vanilla JS (ES modules) | No build step, runs in browser directly |
| Persistence | localStorage | Saves stage, coins, cosmetics, timers, deaths |
| Audio | Web Audio API (procedural synthesis) | No audio file dependencies; tones/oscillators for music and SFX |

### File Structure

```
index.html
src/
  main.js          — game loop, scene init, world loading
  player.js        — movement, abilities, collision, state machine
  world.js         — stage definitions (JS objects), world loader
  platforms.js     — all platform type behaviours
  hazards.js       — all hazard behaviours
  enemies.js       — enemy AI and types
  weapons.js       — weapon logic and projectiles
  coins.js         — coin placement and pickup
  checkpoints.js   — checkpoint logic and localStorage save
  cosmetics.js     — trails, skins, pets
  ui.js            — HUD, popups, menus
  shop.js          — shop logic and inventory
  audio.js         — Web Audio API music and SFX (procedural)
assets/
  textures/        — platform textures per world (PNG/JPG)
```

### Stage Data Format

Stages are defined as plain JS objects in `world.js` — no JSON files. Each stage object contains:
```js
{
  world: 1,
  stage: 3,         // global stage number
  platforms: [...], // array of platform descriptors
  hazards: [...],
  enemies: [...],
  coins: [...],
  checkpoints: [...],
  skyColor: 0x87ceeb,
  fogColor: 0x87ceeb,
  fogDensity: 0,
}
```

---

## 3. Stage Structure

**Total:** 64 stages across 8 worlds (8 stages per world)

### Difficulty Tiers (documentation + HUD label only — not a world-select UI)

| Tier | Stages | Colour | HUD badge colour |
|------|--------|--------|-----------------|
| Easy | 1–16 | Green | `#4ade80` |
| Medium | 17–32 | Yellow | `#facc15` |
| Hard | 33–48 | Orange | `#fb923c` |
| Extreme | 49–56 | Red | `#f87171` |
| Insane | 57–64 | Purple | `#c084fc` |

The stage counter in the HUD ("Stage 14 / 64") shows the badge colour for the current tier. No separate world-select screen exists in MVP — players progress linearly.

### Per-World Stage Pacing (Teach → Test → Twist)

- **Stages 1–2 of each world:** Introduce world mechanic safely, no enemies
- **Stages 3–5 of each world:** Test mechanic in isolation with increasing hazard pressure
- **Stages 6–7 of each world:** Combine mechanic + hazards + enemies
- **Stage 8 of each world:** World boss gauntlet — everything combined, ends with a gold checkpoint trophy and a 50-coin world-completion bonus

---

## 4. Worlds

| # | World | Global Stages | Signature Mechanic | Ability Unlocked |
|---|-------|---------------|--------------------|-----------------|
| 1 | Grassy Meadow | 1–8 | Basic jumping fundamentals | — |
| 2 | Lava Caverns | 9–16 | Rising lava, falling debris | Wall Jump, Slide |
| 3 | Sky Islands | 17–24 | Disappearing platforms, wind | Dash |
| 4 | Ice Kingdom | 25–32 | Slippery surfaces, wind gusts | Double Jump |
| 5 | Neon City | 33–40 | Environmental gravity-flip zones + player Gravity Flip ability | Gravity Flip |
| 6 | Haunted Mansion | 41–48 | Fog, fake floors, Ghost enemies | — (no ability; world completion gives 75 coins bonus) |
| 7 | Space Station | 49–56 | Low gravity, zero-G corridors | — (no ability; world completion gives 75 coins bonus) |
| 8 | The Void | 57–64 | Invisible platforms, wrap-around portals | Phase Blink |

Each world has a unique skybox colour, platform texture/palette, procedural music theme, and enemy roster.

---

## 5. Player Movement & Abilities

### Movement State Machine

The player is always in exactly one of these states. States are mutually exclusive; priority is top-to-bottom:

| Priority | State | Entry Condition | Exit Condition |
|----------|-------|----------------|---------------|
| 1 | **Dead** | Health = 0 / kill hazard touch | Respawn after 0.8s fade |
| 2 | **Sliding** | Shift held + grounded | Release Shift or hit wall |
| 3 | **Dashing** | E pressed (Dash unlocked) | Dash duration ends (0.3s) |
| 4 | **Wall Jumping** | Space pressed + in-air + within 0.5u of wall | Velocity applied, enters Jumping |
| 5 | **Jumping / Airborne** | Space pressed from Grounded or Double Jump used | Land on surface |
| 6 | **Gravity Flipped** | Q pressed (Gravity Flip unlocked) | 3s duration or land on ceiling |
| 7 | **Blinking** | R pressed (Phase Blink unlocked) | Teleport completes instantly |
| 8 | **Grounded** | On a solid surface | Leave surface |

Rules:
- Wall Jump only triggers if in Jumping state AND within 0.5 units of a wall surface AND Space is pressed. It does not trigger from Grounded.
- Slide does not interrupt a Jump in progress. Shift must be held before or at the moment of landing.
- Dash can be used from any state except Dead and Sliding. It has a 2s cooldown.
- Double Jump: second Space press while Airborne and not yet used this flight. Resets on landing.
- Gravity Flip: 5s cooldown. "Ceiling" surfaces become walkable during flip.
- Phase Blink: 8s cooldown. Teleports player 4 units forward in facing direction. Passes through enemies (triggering their kill).

### Base Movement (always available)

- **Walk/Run** — WASD + mouse look (click-drag to orbit camera); arrow keys fallback
- **Jump** — Space
- **Camera** — Third-person follow cam, 5-unit follow distance
- **Mobile / touch:** Out of scope for MVP (desktop keyboard/mouse only)

### Unlockable Abilities Summary

| Ability | Unlocked | Input | Cooldown |
|---------|----------|-------|---------|
| Wall Jump | World 2 | Space near wall (airborne) | None |
| Slide | World 2 | Shift (hold) | None |
| Dash | World 3 | E | 2s |
| Double Jump | World 4 | Space (mid-air, once) | Per-flight |
| Gravity Flip | World 5 | Q | 5s |
| Phase Blink | World 8 | R | 8s |

HUD shows only unlocked ability icons. Icons appear left-to-right in unlock order with cooldown ring indicator. Abilities are never lost on death.

---

## 6. Platform Types

| Type | Behaviour | Notes |
|------|-----------|-------|
| Static | Fixed, always safe | Baseline platform |
| Moving | Translates along a path at constant speed — linear, circular, or pendulum | Path defined per-instance |
| Disappearing | Visible for **2s**, fades over **0.5s**, invisible for **1.5s**, repeats. Visual: platform pulses darker during final 0.5s before vanishing. | Timer is per-instance; offset allows staggered cycles |
| Falling | Shakes for **0.75s** after first player contact, then drops. Resets after 5s. Visual: red edge glow on shake. | Lives in `platforms.js` not `hazards.js` |
| Bouncy | Launches player upward at 1.8× normal jump height on contact | Bright yellow/green colour |
| Conveyor | Moves player along surface in one direction; speed configurable per-instance | Arrow texture shows direction |
| Tilt | Rotates around its long axis when player stands on it; max ±30° | Requires player balance/timing |
| Teleporter | Warps player to a paired exit point. Entry: glowing blue ring. Exit: glowing blue ring. Player velocity is zeroed on exit. | General utility type |
| Wrap-around Portal | Glowing purple ring pairs. Player exits with **matched velocity** (direction mapped to exit orientation). Used in World 8 for spatial wrap mechanic. | Distinct from Teleporter; velocity preserved |
| Fake Floor | Looks identical to a Static platform. Collapses **immediately** when the Hammer weapon strikes it, or after **2s** of player standing on it. One-time collapse — does not reset. | Used in World 6 |
| Gravity Flip Zone | Environmental trigger volume (invisible zone). On enter: inverts player gravity for duration of stay in zone. On exit: gravity restores. **Stacking rule:** If the player activates the Gravity Flip ability (Q) while inside a zone, the double-inversion cancels — gravity returns to normal orientation while both are active. The ability's 3s timer still runs. On exiting the zone while the ability is still active, gravity re-inverts (ability wins). | Used in World 5 |

---

## 7. Hazards

| Hazard | Behaviour | Death on touch? |
|--------|-----------|----------------|
| Kill Brick | Static bright-red block | Yes |
| Lava | Rising or flowing plane, animated shader | Yes |
| Spinning Blades | Rotates at fixed RPM around a center point; timed gaps | Yes |
| Crusher | Slams vertically or horizontally at fixed interval; pause at each end | Yes |
| Laser | Beam toggles on/off on configurable timer; visible beam + sound cue | Yes |
| Wind Zone | Trigger volume that continuously pushes player in a direction; does not kill | No |
| Falling Debris | World 2 only — blocks fall from above at random intervals; kill on contact | Yes |

---

## 8. Enemies

### Kill / Death Collision Rules

- **Stomp kill (land on top):** Player must contact the enemy within the top 30% of its AABB height. Player bounces up 0.5× jump height.
- **Dash-through kill:** Phase Blink passes through all enemies, killing them. Regular Dash does NOT kill (player takes damage from contact during dash unless weapon is equipped).
- **Ghost special rule:** Ghost IS instant-kill on any contact. It CANNOT be stomped (top-contact = instant death too). Only weapons can kill it.
- **Void Watcher special rule:** Invisible until within 3 units. Instant kill on contact. Phase Blink kills it. Void Blade one-shots it from range. Regular stomp or dash = player death.

| Enemy | World | Behaviour | Kill Method | Reward |
|-------|-------|-----------|-------------|--------|
| Patroller | W2+ | Walks back and forth on platform, fixed patrol path | Stomp, weapon | 2 coins |
| Turret | W3+ | Fires slow projectile every 3s; projectile kills on contact | Weapon only (no stomp — no body) | 3 coins |
| Chaser | W4+ | Detects player within 8 units, pursues at 1.2× player walk speed | Stomp, weapon, outrun (de-aggros at 12 units) | 3 coins |
| Ghost | W6 | Moves along unpredictable sine-wave path through platforms | Weapon only | 4 coins |
| Stomper | W5+ | Jumps every 4s, lands with shockwave (3-unit radius); player must jump over shockwave | Stomp during jump arc, weapon | 4 coins |
| Void Watcher | W8 | Invisible until player within 3 units; charges at player | Phase Blink, Void Blade | 5 coins |

---

## 9. Weapons (Shop)

| Weapon | Cost | Description | Effective vs. |
|--------|------|-------------|--------------|
| Sword | 150 coins | Melee swing (1.5u range, 0.5s cooldown) | Patroller, Chaser, Stomper |
| Blaster | 200 coins | Slow energy bolt (8u/s, unlimited range) | Turret, Ghost |
| Hammer | 250 coins | AOE slam (3u radius) on E-key ground slam; also breaks Fake Floors | Patroller, Chaser, Stomper + Fake Floors |
| Boomerang | 180 coins | Thrown arc projectile; returns to player; hits on both passes | All non-instant-kill enemies |
| Freeze Ray | 220 coins | Beam freezes target for 3s (no damage; follow-up melee to kill) | Chaser, Stomper |
| Void Blade | 350 coins | Reveals invisible enemies within 6u; melee swing kill at **2u range** (safe reach — player does not need to physically collide with the enemy) | Void Watcher, Ghost |

Rules:
- One weapon equipped at a time (swap in shop or pause menu)
- Unlimited uses — no ammo system
- Weapons never affect platforms, checkpoints, or coins (except Hammer on Fake Floors)
- Weapon input: left-click or assigned key (F)

---

## 10. Shop & Cosmetics

### Trails (particle emitter attached to player feet)
| Trail | Cost |
|-------|------|
| Fire | 10 coins |
| Stars | 20 coins |
| Ice | 30 coins |
| Rainbow | 50 coins |

### Skins (player mesh material colour)
| Skin | Cost |
|------|------|
| Classic (default) | Free |
| Lava Red | 50 coins |
| Ice Blue | 75 coins |
| Neon Green | 100 coins |
| Void Dark | 150 coins |
| Golden | 200 coins |

### Pets (cosmetic followers)
| Pet | Cost | Appearance |
|-----|------|-----------|
| Slime | 80 coins | Wobbly green cube, bounces behind player |
| Robot | 120 coins | Tiny blocky bot with blinking eyes |
| Ghost | 150 coins | Floaty white blob, bobs up and down |
| Dragon | 200 coins | Mini blocky dragon, flaps wings airborne |
| Phoenix | 300 coins | Glowing orange bird, leaves small fire trail |
| Void Cat | 400 coins | Dark purple cat, turns invisible when player dashes |

**Pet behaviour:**
- Floats 1.5 units behind and 0.5 units above player
- Idle: bobs/spins/flaps while player is stationary
- Bounces at checkpoints, plays "cower" animation near enemies (within 5 units)
- One pet active at a time; swap in shop

### Utility Items (usable in lobby sandbox area only)
| Item | Cost |
|------|------|
| Gravity Coil | 100 coins |
| Speed Coil | 100 coins |

The **Lobby** is a small flat sandbox zone the player spawns into on first load. It has no hazards or enemies — just a checkpoint flag to start Stage 1, a shop portal, and open space to test utility items. Utility items are disabled automatically when entering Stage 1.

---

## 11. Checkpoint & Progression System

### Placement
- Checkpoint pad at the **start of every stage**
- Additional midpoint checkpoint at the **6th, 7th, and 8th stage of each world** (the harder stages)

### Behaviour
- Visual: flat glowing pad — grey when unactivated, green when activated
- Popup: "Checkpoint Reached!" — centre-screen, fades after 2s
- Auto-saves to `localStorage` on activation
- Respawn: on death, player fades to black over 0.4s, respawns at last checkpoint after 0.4s (total < 1s)
- **Before first checkpoint in a stage:** player respawns at the stage-start checkpoint

### Saved Data (localStorage keys)
```
obby_stage       — current global stage number (1–64)
obby_coins       — total coins
obby_deaths      — total death count
obby_inventory   — JSON array of owned item IDs
obby_equipped    — JSON object {trail, skin, pet, weapon}
obby_best_times  — JSON object {stage_N: seconds} (per-stage; HUD speedrun timer tracks current stage elapsed time)
```

---

## 12. Coin Economy

| Source | Amount |
|--------|--------|
| On-path coin pickup (per stage) | ~15 coins (on-path) |
| Off-path risky coin pickup (per stage) | ~5 coins (optional, harder to reach) |
| Stage completion bonus | 10 coins |
| Deathless stage run bonus | 15 coins |
| World boss (stage 8 of world) completion | 50 coins |
| Worlds 6 & 7 completion (no ability) | 75 coins bonus |
| Enemy kills | 2–5 coins (per enemy table) |

**Approximate earning rate:** A player clearing all on-path coins and completing stages with some deaths earns ~300–350 coins per world. A perfect deathless run nets ~450 coins per world. Cheapest item (Fire Trail) = 10 coins. Most expensive (Void Cat) = 400 coins. Full shop = ~3,000 coins total — reachable in a full playthrough with attentive collection.

---

## 13. HUD

| Element | Position | Detail |
|---------|----------|--------|
| Stage counter | Top-centre | "Stage 14 / 64" with difficulty tier colour badge |
| Death counter | Top-centre (below stage) | Skull icon + count |
| Coin display | Top-right | Coin icon + amount |
| Speedrun timer | Top-left | Toggle on/off in pause menu |
| Ability icons | Bottom-centre | Only unlocked abilities shown, left-to-right; cooldown ring |
| Equipped weapon | Bottom-right | Weapon icon |
| Active pet portrait | Bottom-right (above weapon) | Pet icon |
| Checkpoint popup | Centre-screen | "Checkpoint Reached!" — fades after 2s |
| Respawn fade | Full screen | Black overlay, 0.4s fade-out + 0.4s fade-in |

---

## 14. Audio (Procedural — Web Audio API)

All audio is synthesised via Web Audio API oscillators and gain nodes — no audio files required.

| Asset | Type | Description |
|-------|------|-------------|
| World 1 music | OscillatorNode, major scale arp | Bright, cheerful |
| World 2 music | Distorted oscillator, minor | Ominous, low rumble |
| World 3 music | High-frequency flute-like | Airy, light |
| World 4 music | Slow pulse, reverb | Cold, echoing |
| World 5 music | Sawtooth wave, fast BPM | Synthwave, energetic |
| World 6 music | Detuned sine, slow | Eerie, unsettling |
| World 7 music | Sparse pads, reverb | Spacious, ambient |
| World 8 music | Silence with rare low pulses | Void atmosphere |
| Checkpoint ding | Short sine burst, C5 | Pleasant |
| Coin chime | Quick ascending arp | Satisfying |
| Death sound | Short noise burst, 0.3s | Not annoying |
| Stage-complete fanfare | Short ascending chord | Celebratory |
| Weapon hit | Percussive click + pitch | Per-weapon variation |
| Enemy death | Descending tone | Short, satisfying |
| Portal whoosh | Filtered noise sweep | Spatial feel |
| Ability activation | Distinctive per-ability tone | Wall jump, dash, flip, blink |

---

## 15. Scope Boundaries (MVP)

**In scope:**
- 64 playable stages across 8 worlds (JS object definitions)
- All platform types, hazards, enemies, weapons, abilities
- Full cosmetics shop (trails, skins, pets, weapons, utility)
- localStorage save/load
- Complete HUD
- Procedural Web Audio music + SFX
- Small lobby sandbox

**Out of scope (post-MVP):**
- Multiplayer / race mode / spectate
- Online leaderboards / badges
- Seasonal events / community stages
- Mobile / touch controls
- Gamepad support
