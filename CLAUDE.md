# Red Tape

2D top-down browser game. Vanilla JS + Canvas 2D only — no build tools, no dependencies, no image assets. Everything drawn procedurally.

**Aesthetic:** Dilapidated futuristic space station. Reference: *Routine* by Lunar Software. Near-black backgrounds, teal/green accents, red camera lights, monospace font, CRT vignette.

## Running the Game

Open `index.html` directly in a browser. No server needed.

## Controls

| Key | Action |
|-----|--------|
| WASD | Move |
| Ctrl | Crouch (halves speed) |
| Space | Jump (cosmetic arc) |
| E | Interact |
| F | Toggle flashlight (must find it first) |
| Left Click | Fire slingshot (must find it; uses quarters as ammo) |
| TAB (hold) | Show inventory (release to close) |

No on-screen control hints are shown — player discovers through exploration.

## File Structure

```
index.html          — entry point; loads scripts in dependency order
style.css           — dark background, CRT vignette via ::after pseudo-element
js/input.js         — Input class: isDown(code), justPressed(code)
js/player.js        — Player class: movement, collision, flashlight toggle, jump; hasSlingshot/hasCrowbar flags
js/room.js          — Room class: drawFloor/drawMid/drawCeiling, update(playerCX, playerCY)
js/corridor.js      — Corridor class: hallway connecting QZ-01 to infirmary
js/infirmary.js     — Infirmary class: medical bay at corridor end
js/admin.js         — Admin class: office area between infirmary and warehouse
js/warehouse.js     — Warehouse class: large storage area at world east end; pallets, crates, metal detectors
js/objects.js       — GameObject base + Bed, Dresser, Terminal, Door, Poster, FloorCoin, FloorMedical,
                      MedBed, EKGMonitor, MedicineCabinet, SecurityCamera,
                      Crate, Desk, FilingCabinet, Crowbar, Telephone
js/projectile.js    — Projectile class: coin fired from slingshot
js/flashlight.js    — Flashlight: offscreen canvas + destination-out composite
js/audio.js         — GameAudio: Web Audio API synth — footsteps, door, camera, item, PIN,
                      slingshot fire, camera hit, crate break, metal detector, announcement chime,
                      telephone ring/busy/fast-busy/no-service
js/speech.js        — GameSpeech: Web Speech API wrapper; speak(text), speakFemale(text), getVoiceList()
js/ui.js            — UI: dresser overlay, PIN pad, telephone overlay, HUD, inventory, messages, win screen
js/game.js          — Game: constructs everything, runs the loop
```

## Architecture Notes

**Rendering order per frame:**
1. Background fill (`#060606`)
2. All zones `drawFloor()` — tiles, ambient glow, floor vents, motion spots, pallets
3. All zones `drawMid()` — walls + door panels + metal detectors
4. `objects.forEach(draw)` — furniture + 1px white interact border when touching
5. `cameras.forEach(draw)` — red FOV cone + camera body (or fallen state)
6. `projectiles.forEach(draw)` — in-flight coin projectiles
7. `player.draw()` — character with direction indicator, jump arc, crouch squat
8. All zones `drawCeiling()` — fluorescent lights, vents, PA speakers, motion detectors
9. `flashlight.draw()` — offscreen darkness canvas composited onto main canvas
10. `ui.draw()` — overlays (dresser, PIN pad, telephone, inventory), HUD, messages, win screen

**Camera follow:** Player is always at the exact center of the canvas (`W/2, H/2`). All world objects are drawn under `ctx.translate(-camX, -camY)` where `camX = player.cx - W/2`. The flashlight overlay draws after `ctx.restore()` and always centers on `(W/2, H/2)`. Mouse world-space = `screenCoord + camOffset`.

**Multi-zone collision:** `player.update(input, room, solidObjects, corridor, infirmary, admin, warehouse)` chains `room.collides → corridor.collides → infirmary.collides → admin.collides → warehouse.collides → rectsOverlap(solidObjects)`. Each zone's `collides()` guards its x-range (both left AND right guards) so only one zone fires per position. Critical: every zone must have `if (x >= this.x + this.w) return false` or the zone's walls bleed into adjacent zones to the east.

**Interaction:** Objects show a 1px `#FFFFFF` border when the player AABB edge-touches them (5px gap). Door uses 22px gap (lives inside wall). `E` calls `onInteract(player, game)`. Floor coins and fallen cameras are **auto-collected on overlap** (no E key needed). If a camera falls onto a bed, a "climbed onto bed" message plays on collection.

**Interactable screws:** All interactable panel/furniture objects (Terminal, Dresser, MedicineCabinet, Telephone) draw four flathead screw symbols (circle + horizontal slot) inset from each corner via `_drawScrews()`.

**Cursor:** `pointer` when any overlay is open. `crosshair` when `player.activeTool === 'slingshot'`. `default` otherwise — set each frame via `canvas.style.cursor`.

**Tool selection:** `player.activeTool` tracks the active tool (`null`, `'slingshot'`, `'crowbar'`, `'screwdriver'`). Items auto-equip when first picked up. TAB inventory shows `[✓]` checkboxes — click a row to equip/unequip. Slingshot only fires when it is the active tool.

**Flashlight:** Offscreen canvas filled `rgba(0,0,0,0.85)`, then `destination-out` punches a directional cone (66° arc, 260px) + ambient glow (75px weak gradient when off, 40px tighter when on). Composited onto main canvas.

**Door — proximity auto-open:** `Room.doorSensorRange = 220`. Once `doorUnlocked`, `doorSlide` increments toward `doorH` (60) when player is within range, and decrements back toward 0 when player moves away (unless player is in the doorway). Red indicator → green when unlocked. Door sound fires each time slide goes 0 → 1.

**Three-layer world rendering** (Room, Corridor, Infirmary, Admin, Warehouse each implement):
- `drawFloor(ctx)` — tile checkerboard, grated floor vents, radial ambient glow from fixtures, drain grates, pallets (warehouse)
- `drawMid(ctx)` — structural walls, door panels, pipe conduits, wall details/scuffs, metal detectors (warehouse entry)
- `drawCeiling(ctx)` — light fixtures (fluorescent / emergency red), vents, PA speakers, motion detectors

**Ceiling lights & flicker:** Each zone has a `lights` array. Every frame: if `holdTimer > 0` decrement; else random chance (~1/180–280) to toggle `on`, set `holdTimer = rand(8–67)`. Strip light index 1 in the corridor is permanently dead (`holdTimer = 9999`). Motion detectors activate within 130px of the player.

**Slingshot:** `player.hasSlingshot` flag set by dresser drawer interaction. Left-click fires a `Projectile` from player center toward world-space mouse position (speed 7). Costs 1 quarter per shot.

**Projectiles:** `Projectile(x, y, dx, dy)` — `life = 90` frames, drawn as gold coin. On wall hit: coin spawns at previous position as `FloorCoin` (skipped if position overlaps a solid object or floor vent). On expiry: same FloorCoin drop logic. On camera hit: camera falls, projectile removed.

**Camera destruction:** Each frame, projectiles check distance < 16px to each non-fallen camera. On hit: `cam.fallen = true`, `cam.fallX/fallY` set (drops 28px below mount), `audio.cameraHit()` plays, projectile removed. Player auto-collects by walking within **40px** of `(fallX, fallY)`. `game.inventory.cameras` increments.

**Inventory:** Full-screen overlay (800×600). Hold TAB to open; release to close. Left column: equipment tools with `[✓]` selector rows. Right column: AMMO (quarters), COLLECTED (cameras), MEDICAL (gauze/bandaid/pills), EQUIPPED (flashlight). `game.inventory = { quarters, cameras, medSupplies[] }`.

**Dresser overlay:** Three individually-clickable drawers (canvas overlay, like PIN pad). Slots:
- Top drawer (index 0): **Slingshot** → `player.hasSlingshot = true`, auto-equips
- Middle drawer (index 1): **5 Quarters** → `game.inventory.quarters += 5`
- Bottom drawer (index 2): **Flashlight** → `player.hasFlashlight = true`
Each slot has `{ open, item, taken }`. Click closed drawer → open; click open drawer with item → take item; click empty open drawer → close. ESC closes dresser.

**Floor coins:** `FloorCoin extends GameObject` — 8×8, non-solid, auto-collected on AABB overlap. Drawn as gold circle with highlight. Five coins scattered in QZ-01. Fired coins that miss all targets drop as FloorCoins at final position; coins landing on floor vents disappear; coins landing inside solid objects are discarded.

**Medical supplies:** `FloorMedical extends GameObject` — non-solid, E to collect. Types: `'gauze'`, `'bandaid'`, `'pills'`. Spill from destroyed MedicineCabinet. Collected into `game.inventory.medSupplies[]`.

**Telephone overlay:** Canvas-drawn overlay (same structure as PIN pad). Four screws. 10-digit dial — result fires on 10th digit (or immediately for 911/999). State machine: `idle` → `result`. Results:
- `911` / `999` → busy signal
- ends with `8675309` → ring × 2 then `speakFemale()` "Hello. Jenny speaking. Who is this?"
- `8138843965` → fast busy
- anything else → SIT tones + "NO ANSWER"
ESC or after result timer → closes overlay. `game.paused = true` while open.

**Audio** (`js/audio.js` — Web Audio API synth, no files):
- **Footsteps:** White noise, bandpass filtered, every 18 frames (walk) / 30 frames (crouch)
- **Item pickup:** Three-note ascending sine chime
- **Door open:** 1-second sawtooth rumble (52Hz) + bandpass noise scrape (180Hz), fade in/out
- **Camera pan:** Sine tick (~1700–1900Hz, 35ms) every 7 frames when angular lag > 0.04 rad
- **Slingshot fire:** 700→180Hz sine sweep, 0.1s
- **Camera hit:** Bandpass noise burst (900Hz), 0.22s
- **Crate break:** Noise burst (350Hz) + sine thud (55Hz)
- **Metal detector:** Dual-burst square wave (2200/1900Hz)
- **Announcement chime:** Three-bell PA (880/1108/1318Hz) with overtones
- **Telephone ring:** Double-burst square (480+430Hz)
- **Telephone busy:** 480+620Hz sine, 0.5s on/off × 3
- **Telephone fast busy:** 480+620Hz sine, 0.25s on/off × 6
- **Telephone no service:** SIT tones 913.8/1370.6/1776.7Hz
- **PIN digit:** Sine beep (1046Hz)
- **PIN error:** Sawtooth buzz (140Hz, 320ms)
- **PIN success:** Three-note ascending chime (660/880/1100Hz)
- AudioContext lazy-initialized on first keydown/click (browser autoplay policy)

**Speech** (`js/speech.js` — Web Speech API):
- `speak(text)` — uses voice selected at init (prefers male: David/Mark/Fred/Daniel)
- `speakFemale(text)` — picks female voice (Zira/Samantha/Victoria/Karen etc.), higher pitch (1.1)
- `getVoiceList()` — returns up to 9 English voices (used by settings overlay)
- AudioContext policy: voiceschanged event re-runs voice selection

**HUD:** Title bar only (`RED-TAPE // QUARANTINE ZONE QZ-01`). No flashlight/door status, no control hints.

**PIN pad terminal:** Canvas-drawn overlay. X close button upper-right (click or ESC). Number buttons 0–9 (CLR removed). Auto-submits on final digit. 4-digit display (short PINs) or 6-digit display (6-char PINs). QZ-01 terminal PIN `1234`.

**Security cameras:** One per room, ceiling-mounted (top wall). Red FOV cone. Angle lerps toward player. Can be shot; fallen cameras auto-collected within 40px radius. 4 cameras total: QZ-01, infirmary, admin, warehouse ×2.

**Announcement system:** `_triggerAnnouncement(text)` plays PA chime then speaks after 90 frames. Zone-entry announcements fire on first warehouse entry. Idle announcements after 60s no movement, 2-minute cooldown.

**Metal detector:** Two arches at warehouse inner entry (x = innerX + 8 and x = innerX + 20). Triggers when player carries quarters, crowbar, or flashlight. `warehouse.detectorAlarm` flag → draws red arch tint. Beep plays on first trigger and every 80 frames while alarm is active.

**Crates:** `Crate extends GameObject` — solid, optional `canBreak` flag. Placed on pallets in warehouse bays. Breakable crates play `crateBreak()` audio on destruction.

**Warehouse pallets:** Visual only (not solid). Drawn in `drawFloor()` before crates render. Each pallet is 64×70px with wood-grain texture (slats, supports, corner blocks). Crates centered on pallets. Aisles between bays are 52px wide (>3× player width).

**Posters:** Two notices on QZ-01 walls. AABB touch detection (5px gap) — E reads content into message bar.

## World Layout

### QZ-01 (Quarantine Zone)
```
Room: x=50 y=40 w=700 h=520   Wall thickness: 16px

+──────────────[CAM]──────────────────────────+
│ [TEL] [POST1] [BED] [DRESSER]  [TERMINAL]   │
│                                             │
│                                             │
│ [POST2]                              [DOOR]──► corridor
+─────────────────────────────────────────────+
```

| Object | Notes |
|--------|-------|
| Bed | Spawn point. Non-solid, non-interactable |
| Dresser | 3 drawers: slingshot / quarters / flashlight |
| Terminal | Right wall, ~160px above door. PIN `1234` |
| Telephone | Left wall, y+200 from top wall |
| Door | Right wall, y≈430 h=60. Slides up when unlocked |
| Poster 1 | Top wall — "THINK SAFETY" |
| Poster 2 | Bottom wall — four-step safety rule |
| Camera | Center top wall, tracks player, destructible |
| Floor coins | 5× scattered, auto-collected on overlap |

### Corridor
```
x=750 y=430 w=700 h=60   Wall thickness: 14px
Three strip lights (index 1 permanently dead). Opens into infirmary on right.
```

### Infirmary
```
x=1450 y=290 w=420 h=340   Wall thickness: 16px
Entry gap in left wall at corridor y/h. Emergency red light + regular fluorescent.
```

| Object | Notes |
|--------|-------|
| MedBed ×2 | Solid metal frame, mattress, pillow, wheels |
| EKGMonitor ×2 | Animated EKG waveform; destructible |
| MedicineCabinet | Interactable; destructible — spills 4 FloorMedical items |
| Camera | Center top wall, tracks player, destructible |

### Admin (Office)
```
x=1870 y=290 w=500 h=340   Wall thickness: 16px
Entry gap (left wall) and exit gap (right wall) both at corridor y/h.
```

| Object | Notes |
|--------|-------|
| Desk ×3 | Solid, top area |
| FilingCabinet ×3 | Interactable, locked |
| Crowbar | Bottom-right area, auto-equips on pickup |
| Camera | Center top wall, tracks player, destructible |

### Warehouse
```
x=2370 y=130 w=1900 h=620   Wall thickness: 16px
Entry gap in left wall at corridor y/h. Two cameras at 30%/70% of width.
```

| Feature | Notes |
|---------|-------|
| 16 bays | 64px wide each, north and south sections |
| 15 aisles | 52px wide — walkable north-south paths between bays |
| Pallets | 64×70px, visual only (not solid) |
| Crates | Solid, centered on pallets; some breakable |
| Metal detectors | Dual arches at entry gap; triggers on metal items |
| Cameras ×2 | At 30% and 70% of warehouse width |

## Adding New Rooms

1. Create a `Room`-like class with `drawFloor/drawMid/drawCeiling/update/collides` methods
2. `collides()` MUST guard `if (x >= this.x + this.w) return false` — without this, the zone's walls bleed east into other zones
3. Add objects using `GameObject` pattern (`canInteract`, `onInteract`, `_draw`, `solid`)
4. Add one `SecurityCamera` per room; push to `game.cameras`
5. Pass the zone to `player.update(...)` so it participates in collision

## Planned Props (Future)

- **ID Badge** — wearable, shows in inventory, required for certain areas
- **OPCERT** — certification document in filing cabinet maze
- **Keycard** — unlocks airlock
- **Forklift** — WASD to drive, moves pallets (warehouse puzzle gate)
- **Screwdriver** — removes panel screws to access interiors
- **PDA** — handheld device, probably opens log/lore UI
- **TARDIS** — Easter egg; "THETA SIGMA" badge + sonic screwdriver inside
