# Obby Master — Game Design Spec
**Date:** 2026-03-15
**Status:** Approved

---

## 1. Overview

**Title:** Obby Master
**Genre:** 3D Obstacle Course
**Platform:** Web browser (Three.js / WebGL)
**Visual Style:** Roblox Blocky — chunky coloured block meshes, bright solid palette, bold geometry
**Save System:** `localStorage` — stage progress, coins, cosmetics, best times, death count

---

## 2. Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Renderer | Three.js (WebGL) | 3D rendering, lighting, shadows, particles |
| Physics | Custom AABB | Fast, predictable, no heavy lib needed for obby |
| Language | Vanilla JS (ES modules) | No build step, runs in browser directly |
| Persistence | localStorage | Saves stage, coins, cosmetics, timers, deaths |
| Audio | Web Audio API | Per-world music tracks + SFX |

### File Structure

```
index.html
src/
  main.js          — game loop, scene init, world loading
  player.js        — movement, abilities, collision
  world.js         — stage definitions, world loader
  platforms.js     — all platform type behaviours
  hazards.js       — all hazard behaviours
  enemies.js       — enemy AI and types
  weapons.js       — weapon logic and projectiles
  coins.js         — coin placement and pickup
  checkpoints.js   — checkpoint logic and localStorage save
  cosmetics.js     — trails, skins, pets
  ui.js            — HUD, popups, menus
  shop.js          — shop logic and inventory
  audio.js         — music and SFX manager
assets/
  textures/        — platform textures per world
  audio/           — music tracks and SFX
```

---

## 3. Stage Structure

**Total:** 64 stages across 8 worlds (8 stages per world)

### Difficulty Tiers

| Tier | Stages | Colour | Description |
|------|--------|--------|-------------|
| Easy | 1–16 | Green | Basic jumping, simple gaps |
| Medium | 17–32 | Yellow | Moving platforms, timed jumps, mild hazards |
| Hard | 33–48 | Orange | Small platforms, fast obstacles, enemies |
| Extreme | 49–56 | Red | Precision parkour, multi-hazard combos |
| Insane | 57–64 | Purple | Pixel-perfect jumps, Void mechanics |

### Per-World Stage Pacing (Teach → Test → Twist)

- **Stages 1–2:** Introduce world mechanic safely, no enemies
- **Stages 3–5:** Test mechanic in isolation with increasing hazard pressure
- **Stages 6–7:** Combine mechanic + hazards + enemies
- **Stage 8:** World boss gauntlet — everything combined, ends with checkpoint trophy

---

## 4. Worlds

| # | World | Stages | Signature Mechanic | Ability Unlocked |
|---|-------|--------|--------------------|-----------------|
| 1 | Grassy Meadow | 1–8 | Basic jumping fundamentals | — |
| 2 | Lava Caverns | 9–16 | Rising lava, falling debris | Wall Jump, Slide |
| 3 | Sky Islands | 17–24 | Disappearing platforms, wind | Dash |
| 4 | Ice Kingdom | 25–32 | Slippery surfaces, wind gusts | Double Jump |
| 5 | Neon City | 33–40 | Speed pads, gravity flip zones | Gravity Flip |
| 6 | Haunted Mansion | 41–48 | Fog, fake floors, ghost enemies | — |
| 7 | Space Station | 49–56 | Low gravity, zero-G corridors | — |
| 8 | The Void | 57–64 | Invisible platforms, wrap-around portals | Phase Blink |

Each world has:
- Unique skybox colour / fog
- Unique platform texture / colour palette
- Own music track (Web Audio API)
- Own hazard set and enemy roster

---

## 5. Player Movement & Abilities

### Base Movement (always available)
- **Walk/Run** — WASD + mouse look; arrow keys fallback
- **Jump** — Space; tunable jump height per world
- **Camera** — Third-person follow cam, mouse drag to orbit

### Unlockable Abilities

| Ability | Unlocked | Input | Description |
|---------|----------|-------|-------------|
| Wall Jump | World 2 | Space near wall | Kick off walls to gain height |
| Slide | World 2 | Shift (hold) | Crouch-slide under barriers, brief speed burst |
| Dash | World 3 | E | Short forward burst, 2s cooldown |
| Double Jump | World 4 | Space (mid-air) | Second jump in mid-air |
| Gravity Flip | World 5 | Q | Invert gravity briefly, 5s cooldown |
| Phase Blink | World 8 | R | Short-range forward teleport, 8s cooldown |

- Abilities persist once unlocked (not lost on death)
- HUD shows ability icons with cooldown ring indicators

---

## 6. Platform Types

| Type | Behaviour |
|------|-----------|
| Static | Fixed, always safe |
| Moving | Translates along path — linear, circular, pendulum |
| Disappearing | Fades out/in on a cycle (timer shown visually) |
| Bouncy | Launches player upward on contact |
| Conveyor | Moves player along surface in one direction |
| Tilt | Rotates when stood on — balance or fall |
| Teleporter | Wraps player to paired exit point |
| Wrap-around Portal | Glowing ring pairs — jump in one, exit the other with matched velocity |

---

## 7. Hazards

| Hazard | Description |
|--------|-------------|
| Kill Brick | Bright red/neon — instant death on touch |
| Lava | Rising or flowing, instant death |
| Spinning Blades | Rotating obstacles with timed gaps |
| Crusher | Vertical/horizontal block that slams at intervals |
| Laser | Beam toggles on/off on a timer |
| Falling Platform | Crumbles 0.5–1s after being stepped on |
| Wind Zone | Pushes player in a direction continuously |

---

## 8. Enemies

| Enemy | World | Behaviour | Kill Reward |
|-------|-------|-----------|-------------|
| Patroller | W2+ | Walks back and forth on platform; knocks back on contact | 2 coins |
| Turret | W3+ | Fires slow projectiles on timer | 3 coins |
| Chaser | W4+ | Detects player within range and pursues; outrunnable | 3 coins |
| Ghost | W6 | Phases through platforms, unpredictable path, instant kill | 4 coins |
| Stomper | W5+ | Jumps and slams down, shockwave to leap over | 4 coins |
| Void Watcher | W8 | Invisible until player is nearby, instant kill | 5 coins |

- All enemies are blocky-style meshes
- Land on top of / dash through enemies to kill (weapon optional)
- Pets "cower" near enemies (idle animation shift)

---

## 9. Weapons (Shop)

| Weapon | Cost | Description |
|--------|------|-------------|
| Sword | 150 coins | Melee swing — 1-hit kills Patrollers & Chasers |
| Blaster | 200 coins | Slow energy bolt projectile — good vs Turrets & Ghosts |
| Hammer | 250 coins | AOE slam on landing — stuns nearby enemies, breaks fake floors |
| Boomerang | 180 coins | Thrown projectile that returns, hits on both passes |
| Freeze Ray | 220 coins | Freezes enemies for 3s — great vs Chasers |
| Void Blade | 350 coins | Reveals invisible enemies, one-shots Void Watchers |

- One weapon equipped at a time (swap in shop or pause menu)
- Unlimited uses — no ammo
- Weapons do not affect platforms, checkpoints, or coins

---

## 10. Shop & Cosmetics

### Trails (particle emitter on player)
| Trail | Cost |
|-------|------|
| Fire | 10 coins |
| Stars | 20 coins |
| Ice | 30 coins |
| Rainbow | 50 coins |

### Skins (player mesh colour/texture)
| Skin | Cost |
|------|------|
| Classic (default) | Free |
| Lava Red | 50 coins |
| Ice Blue | 75 coins |
| Neon Green | 100 coins |
| Void Dark | 150 coins |
| Golden | 200 coins |

### Pets (follow player, cosmetic only)
| Pet | Cost | Appearance |
|-----|------|-----------|
| Slime | 80 coins | Wobbly green cube, bounces behind player |
| Robot | 120 coins | Tiny blocky bot with blinking eyes |
| Ghost | 150 coins | Floaty white blob, bobs up and down |
| Dragon | 200 coins | Mini blocky dragon, flaps wings airborne |
| Phoenix | 300 coins | Glowing orange bird, leaves small fire trail |
| Void Cat | 400 coins | Dark purple cat, turns invisible when player dashes |

**Pet behaviour:**
- Floats ~1.5 units behind and above player
- Idle animation: bob/spin/flap while stationary
- Bounces at checkpoints, cowers near enemies
- One pet active at a time

### Utility Items
| Item | Cost |
|------|------|
| Gravity Coil | 100 coins (lobby/free-play only) |
| Speed Coil | 100 coins (lobby/free-play only) |

---

## 11. Checkpoint & Progression System

- Checkpoint pad at start of every stage + midpoint of stages 6–8
- Visual: glowing flag pad — grey → green on activation
- Popup: "Checkpoint Reached!" (fades after 2s)
- Auto-saves to localStorage on activation
- Stores: current stage, coins, owned items, best times, death count
- Reset to Stage 1 option in settings (for speedrun attempts)

---

## 12. HUD

| Element | Position | Detail |
|---------|----------|--------|
| Stage counter | Top-centre | "Stage 14 / 64" |
| Death counter | Top-centre (below stage) | Skull icon + count |
| Coin display | Top-right | Coin icon + amount |
| Speedrun timer | Top-left | Toggle on/off in settings |
| Ability icons | Bottom-centre | Icons with cooldown ring |
| Equipped weapon | Bottom-right | Weapon icon |
| Active pet | Bottom-right (above weapon) | Pet portrait |
| Checkpoint popup | Centre-screen | Fades after 2s |
| Respawn fade | Full screen | Instant black fade < 1s |

---

## 13. Audio

- **Per-world music:** Web Audio API procedural or loaded tracks, matched to theme
- **SFX:** Checkpoint ding, coin chime, death sound, stage-complete fanfare, weapon sounds, enemy death, portal whoosh, ability activation

---

## 14. Coin Economy

- Coins scattered along stages (on-path + risky off-path)
- Bonus coins per stage completion
- Bonus coins for deathless stage run
- Enemy kills drop 2–5 coins
- All pickups validated client-side (localStorage only — no server)

---

## 15. Scope Boundaries (MVP)

**In scope:**
- 64 playable stages across 8 worlds
- All platform types, hazards, enemies, weapons, abilities
- Full cosmetics shop (trails, skins, pets, weapons, utility)
- localStorage save/load
- Complete HUD
- Web Audio music + SFX

**Out of scope (post-MVP):**
- Multiplayer / race mode / spectate
- Server-side anti-exploit
- Badges / leaderboards (online)
- Seasonal events
- Community stages
