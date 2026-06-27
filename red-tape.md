# Red Tape — Game Design Document

Red Tape is a 2D top-down browser-based game set aboard a futuristic, dilapidated space station. Aesthetic reference: *Routine* by Lunar Software — dark, atmospheric, paranoid.

---

## Controls (Undocumented — player discovers through play)

| Input | Action |
|-------|--------|
| WASD | Directional movement |
| E | Interact with objects |
| F | Toggle flashlight (only after finding it) |
| Ctrl | Crouch — halves speed, quieter footsteps |
| Alt | Tippy toes — slower than crouch, even quieter footsteps |
| Space | Jump (cosmetic arc) / Exit forklift when riding |
| Left Click | Fire slingshot (only after finding it; costs 1 quarter) |
| TAB (hold) | Show inventory — release to close |
| F1 | In-game console (details TBD) |

No on-screen control hints. The player figures it out.

---

## World Layout

**Current implementation** (linear east-west strip):
```
[ QZ-01 ]──corridor──[ INFIRMARY ]──[ ADMIN/OFFICE ]──[ WAREHOUSE ]
```

**Planned layout** (hub-and-spoke from Warehouse):
```
                        [ SECURITY OFFICE ]
                               │ (north wall)
[ QZ-01 ]──corridor──[ INFIRMARY ]──[ WAREHOUSE ]──[ OFFICE ]
                                          │ (south wall)
                                     [ BREAK ROOM ]
                                          │
                                [ PIT / PIT STAGING ]
```

- **QZ-01** — far left; player spawn. ✓ **Implemented**
- **Corridor** — narrow hallway. ✓ **Implemented**
- **Infirmary** — medical bay. ✓ **Implemented**
- **Admin (Office)** — office area between infirmary and warehouse, filing cabinets, desks. ✓ **Implemented (basic)**
- **Warehouse** — largest space, pallets/crates, metal detectors. ✓ **Implemented (layout)**
- **Security Office** — north of Warehouse; metal detector control panel. Planned
- **Break Room** — south of Warehouse. Planned
- **Pit / Pit Staging** — industrial lower level; forklift storage. Planned
- **Cage** — supply area; Laurence & Angela (NPC lore). Planned

---

## Zone 1 — Quarantine Room QZ-01

**Setting:** The player wakes up in a dark quarantine room. Nearly pitch black. A 75px ambient glow around the player provides minimal orientation even before the flashlight is found.

**Objects:**

- **Bed** — Spawn point. Non-interactable. Fallen cameras that land on a bed can be retrieved by walking up to the bed (auto-collected on overlap).
- **Dresser** — Three individually-clickable drawers. Press E to open the overlay, then click each drawer:
  - Click a closed drawer → drawer opens (shows contents)
  - Click an open drawer with an uncollected item → item taken; drawer stays open; dresser stays open
  - Click an open empty drawer → drawer closes
  - Top drawer: **Slingshot** — auto-equips to active tool slot
  - Middle drawer: **5 Quarters** — adds to ammo count
  - Bottom drawer: **Flashlight** — toggle with F
  - All drawers have flathead screw symbols in corners
- **Terminal** — Wall-mounted on the right wall, ~160px above the door. Press E → PIN pad overlay. PIN: `1234` (4 digits, auto-submits on 4th digit). Unlocks the door. Has flathead screw corners.
- **Door** — Right wall. Locked until correct PIN entered. Once unlocked, proximity sensor auto-opens within 220px; auto-closes when player moves away. Green indicator when unlocked.
- **Security Camera** — Ceiling-mounted. Red FOV cone tracks the player. Quiet servo tick while panning. Shoot with slingshot to knock down; auto-collected on player overlap. If fallen on a bed, retrieved by overlapping the bed.
- **Poster 1** — "THINK SAFETY" — top wall.
- **Poster 2** — "1. THINK  2. OBSERVE  3. BE SAFE  4. FOLLOW THRU!" — bottom wall.
- **Floor Coins (×5)** — Scattered around the floor. Auto-collected on overlap → adds to quarter count.

**Flow:**
1. Spawn on bed in near-darkness
2. Explore — find dresser, press E to open overlay
3. Click drawers: take slingshot (top, auto-equipped), quarters (middle), flashlight (bottom)
4. Step over floor coins for extra ammo
5. Find terminal above door — press E → enter PIN `1234` → door unlocks
6. Walk within 220px of door → auto-slides open → proceed to corridor

---

## Zone 2 — Corridor

**Setting:** A narrow service hallway connecting QZ-01 to the Infirmary. Partially lit — one of three strip lights is permanently dead.

**Details:**
- Pipe conduit along top inner wall
- Wall scuff marks and grime
- Floor drain grate in the center
- No door at far end — opens into Infirmary
- Zone-entry announcement fires once on first crossing (PA chime + speech)

---

## Zone 3 — Infirmary

**Setting:** Medical bay west of the Warehouse. Regular fluorescent overhead plus a red emergency light that flickers independently.

**Objects:**

- **Medical Beds (×2)** — Solid. Metal frame, mattress, pillow, wheels. Non-interactable.
- **EKG Monitors (×2)** — Solid. Animated waveform. Non-interactable.
- **Medicine Cabinet** — Interactable. Locked: "MEDICINE CABINET — LOCKED / NO ACCESS". Has flathead screw corners.
- **Security Camera** — Ceiling-mounted. Tracks player. Destructible with slingshot. Auto-collected on overlap.

---

## Zone 4 — Warehouse

**Setting:** The largest space in the game. Industrial, high-ceiling feel. Central hub — all other zones branch from here.

**Details:**
- Stacked pallets with crates blocking part of the player's path (forklift puzzle gate)
- Broken crates containing packing slip documents (YouTube URL mechanic)
- Crates with commercial brand markings: Cisco, Nextel, Nokia, etc.
- **Garrett PD 6500i** metal detectors at each entrance/exit — 2 per doorway (one inbound, one outbound)
- Yellow floor arrows indicate direction of travel through each detector
- Zone-entry announcement fires on first entry (PA chime + metal-free reminder speech)
- **Arc of the Covenant** — hidden inside a crate (Easter egg)
- **TARDIS** — Easter egg prop; locked (see Easter Eggs section)

**Security Camera** — Ceiling-mounted. Tracks player. Destructible.

---

## Zone 5 — Security Office

**Setting:** North of Warehouse. Monitoring station for the facility's camera and alarm systems.

**Details:**
- Garrett PD 6500i **control panel** — mounted on northmost wall. Press E to interact. Disables all metal detectors when accessed. Requires no code — direct E interaction.
- Security monitors (decorative or functional TBD)
- Security Camera — ceiling-mounted

---

## Zone 6 — Office

**Setting:** South of Warehouse. Administrative area — maze of filing cabinets.

**Details:**
- **Filing cabinet maze** — multiple rows of filing cabinets, interactable
- **Operational Certificates (OPCERTs)** — hidden among filing cabinets; player must search to find the correct one
- **ID Badges** — found in filing cabinets and on desks throughout
- Telephone (wall-mounted or desk; see Telephone section)
- Security Camera — ceiling-mounted

---

## Zone 7 — Break Room

**Setting:** South of Warehouse, adjacent to Office. Staff rest area.

**Details:** TBD — props, vending machine, table/chairs, locker area planned.

---

## Zone 8 — Pit / Pit Staging

**Setting:** Industrial lower level below Break Room.

- **Pit Staging** — where multiple red forklifts are stored
- **Pit** — the lower area itself; purpose TBD

---

## Zone 9 — Cage

**Setting:** Supply area. Laurence & Angela work here (NPC lore / future).

---

## Zone 10 — Airlock (End of Game)

**Setting:** Final gate. Reaching and opening the airlock is the win condition.

**Gate requirements — either:**
- OPCERT + ID Badge + Keycard (standard path), **or**
- Sonic Screwdriver (bypasses the lock entirely)

---

## Inventory

Hold TAB to open full-screen inventory; release to close.

**Left column — Equipment (tool selection):**
- Rows for each found tool: Slingshot, Crowbar, Screwdriver, Sonic Screwdriver
- `[✓]` checkmark next to the active tool; click to switch
- Clicking the active tool deselects it

**Right column — Resources:**
- Quarter count (slingshot ammo)
- Collected cameras count
- Worn ID Badge(s) — `[X]` checkbox rows; multiple badges collectible, one worn at a time

Cursor becomes a pointer while inventory is open.

---

## Tool Selection

`player.activeTool` tracks the currently equipped tool (`null`, `'slingshot'`, `'crowbar'`, `'screwdriver'`, `'sonicScrewdriver'`). Only one active at a time. Slingshot auto-equips when taken from dresser.

- **Slingshot active:** cursor shows crosshair; left-click fires
- **Sonic Screwdriver active:** auto-unlocks any locked device; unscrews flathead screws faster than the standard screwdriver
- **No active tool:** cursor shows default

---

## ID Badge & OPCERT System

**ID Badges:**
- Found throughout the facility (filing cabinets, desks, on the floor)
- Collected into inventory; appear as `[X]` checkbox rows in the right inventory column
- Player checks a badge to "wear" it; only one badge worn at a time
- Certain devices/areas require the player to be **wearing the correct badge** before interaction is permitted
- Real names of crew members (including content creator Easter eggs) are printed on the badges

**Operational Certificates (OPCERTs):**
- Paper documents found in the filing cabinet maze in the Office
- Each OPCERT authorizes operation of a specific device (forklift, TARDIS, etc.)
- Must be in inventory to operate the corresponding device; some also require the matching badge to be worn
- The TARDIS OPCERT is the hardest to find — a deliberate player gate

**"THETA SIGMA" badge** — The ID badge required to enter and operate the TARDIS. "Theta Sigma" is the in-universe name printed on it. This is the key Easter egg badge.

---

## Metal Detector System — Garrett PD 6500i

**Placement:**
- 2 detectors at every warehouse entrance/exit (one for each direction of travel)
- Yellow floor arrows indicate which detector is for inbound vs. outbound traffic
- First encounter: corridor → warehouse doorway

**Trigger:**
- Any metal item in inventory triggers the alarm: quarters, slingshot, crowbar, screwdriver, sonic screwdriver, keys, keycard — all metal
- No way to pass through a live detector while carrying metal items

**Alarm response (when triggered):**
- All room lights come on at full brightness
- PA announcement fires immediately (no chime delay on alarm)
- Alarm state resets after a cooldown period (duration TBD)

**Disabling:**
- The **control panel** in the Security Office (northmost wall, press E) disables all detectors
- Panel appearance: modeled after the real Garrett PD 6500i access control panel — READY (green) / ALARM (red) indicator lights, COUNT LCD display, OPERATE / COUNTER / TIME / PROGRAM / OFF / VOLUME / ACCESS buttons, KEYPAD enable/disable switch

---

## Forklift

**Purpose:** Player gate puzzle in the Warehouse — stacked pallets block the path. The player must use a forklift to move them.

**OPCERT gate:** Player must have the forklift OPCERT in their inventory (found in the Office filing cabinets) and wear the matching ID badge before mounting the forklift.

**Controls (while riding):**
- WASD — drive/steer
- Space — exit forklift (player dismounts; forklift stays at current position permanently)

**Mechanics:**
- Forklift pushes pallets (with crates stacked on them) when it contacts them
- Once the blocking pallet is moved, the path is clear for the rest of the session
- Multiple red forklifts stored in Pit Staging; one or more usable in the Warehouse

---

## Telephone

**Appearance:** Wall-mounted or desk prop. Four flathead screws in corners (same as other interactable panels).

**Interaction:** Press E → opens telephone overlay (canvas-drawn, like PIN pad). X button upper-right, ESC also closes.

**Dialing:**
- Buttons 0–9 arranged like a standard phone keypad (3×4 grid, 0 centered bottom row)
- No CALL button — call initiates automatically after the 10th digit is entered
- Result (speech / sound) plays, then call ends and overlay resets to blank

**Known numbers:**

| Number | Result |
|--------|--------|
| `8675309` (or `867-5309`) | Two short rings → speech: *"Hello, Jenny speaking. Who is this?"* |
| `911` or `999` | Busy signal tone |
| `8138843965` | Fast busy signal |

All other numbers: default response TBD (dead air, generic recording, etc.).

**YouTube URL mechanic (related):**
- Broken crates in the Warehouse contain **packing slip** documents (readable via E)
- Each packing slip shows a serial number for a device
- The serial number is a YouTube video ID → `https://www.youtube.com/watch?v=[serial]`
- First video placeholder: `https://www.youtube.com/watch?v=p554R-Jq43A`
- Player opens the URL themselves (displayed as readable text in the message/document overlay)

---

## Flathead Screws

All interactable objects (Dresser, Terminal, MedicineCabinet, Telephone, and all future interactables) display four flathead screw symbols inset from each corner. Standard screwdriver removes them (slow). Sonic screwdriver removes them instantly and also bypasses locked devices entirely.

---

## Interaction System

When the player is physically touching an interactable object, a 1px white border appears around it. Press E to activate. No labels or prompts shown in-world.

- **Locked door/gate:** Speech says "door locked" or equivalent. 150-frame cooldown on repeat.
- **Auto-collect:** Floor coins and fallen cameras collected automatically on overlap (no E needed).
- **Forklift mount:** Requires OPCERT + matching badge worn; E to board.

**Overlay interactables** (canvas-drawn panels):
- Dresser drawers
- Terminal PIN pad
- Telephone keypad
- Metal detector control panel
- Packing slip / document viewer

All overlays: X button upper-right to close, ESC also closes. Cursor → pointer hand while any overlay is open.

---

## Three-Layer Rendering

Every zone rendered in three passes, stacked so ceiling elements appear over the player:

| Layer | Contents |
|-------|----------|
| **Floor** | Tile checkerboard, grated vents, drain grates, radial ambient glow, yellow direction arrows |
| **Mid** | Structural walls, door panels, pipe conduits, wall scuffs, threshold markers |
| **Ceiling** | Fluorescent lights (flickering), vents, PA speakers, motion detectors |

**Motion detectors** (ceiling-mounted): activate within 130px of player.
**Ceiling light flicker:** Independent random flicker per fixture. Corridor middle strip permanently dead.

---

## Flashlight & Ambient Light

- **Before flashlight found / while off:** 75px ambient radius. 4-stop gradient, dim to transparent.
- **Flashlight ON:** Directional cone (66° arc, 260px) + 40px ambient circle.
- Offscreen canvas, `destination-out` composite.

---

## Combat — Slingshot

Fires quarters as projectiles. Speed 7, life 90 frames.

**Shooting:** Find slingshot → auto-equips → acquire quarters → left-click to fire toward cursor.

**Missed shots:** Expire or wall-hit as FloorCoins at final position. Coins inside solid objects or floor vents are discarded.

**Camera destruction:** Projectile within 16px → `cam.fallen = true`. Drops 28px below mount. Auto-collected on overlap. If on a bed, retrieve from bed AABB. Goes to `inventory.cameras`.

---

## Announcement System

Spoken via Web Speech API. Preceded by 3-tone PA chime (880/1108/1318 Hz). 90-frame (~1.5s) delay before speech.

**Zone-entry:** Fires once per session per zone (warehouse: metal-free reminder).
**Alarm:** Fires immediately on metal detector trigger — no chime delay.
**Idle:** After 60s of no movement. 2-minute cooldown between idle announcements. Corporate/sinister tone (see `announcements.md`).

---

## Audio

All sounds synthesized via Web Audio API (no files).

| Sound | Description |
|-------|-------------|
| Footsteps (walk) | Bandpass noise, every 18 frames |
| Footsteps (crouch) | Quieter, every 30 frames |
| Footsteps (tippy toes) | Even quieter than crouch, cadence TBD |
| Item pickup | Ascending three-note sine chime |
| Door open | 1s sawtooth rumble (52Hz) + bandpass scrape (180Hz) |
| Camera pan | Sine tick (~1700–1900Hz) while panning |
| Slingshot fire | 700→180Hz sine sweep, 0.1s |
| Camera hit | Bandpass noise burst (900Hz), 0.22s |
| PIN digit | Sine beep (1046Hz) |
| PIN error | Sawtooth buzz (140Hz), 0.32s |
| PIN success | Three-note chime (660/880/1100Hz) |
| PA chime | Three ascending bell tones (880/1108/1318 Hz, 380ms apart) |
| Metal detector alarm | TBD — loud buzzer / klaxon synth |
| Telephone ring | Two short rings (double-ring pattern) |
| Telephone busy | Standard busy signal tone (480/620Hz alternating) |
| Telephone fast busy | Fast busy / reorder tone |
| Forklift engine | Low rumble while moving (TBD) |

---

## PIN Pad

Canvas-drawn overlay. X button upper-right, ESC also closes.

- Buttons 0–9 only. **No CLR, no ENT** — auto-submits when correct digit count reached. 0 centered in bottom row (standard phone keypad layout).
- QZ-01 terminal: 4-digit PIN (`1234`)
- Future terminals: 6-digit PINs (smaller font display)
- On correct PIN: "Pin accepted." speech, success chime, access granted
- On wrong PIN: red flash, error buzz, input clears

---

## UI

- **Dresser overlay** — Three stacked drawers. 3-state per drawer: closed → open (item visible) → taken (drawer stays open, empty). Click empty open drawer to close.
- **Terminal PIN pad** — Digit buttons 0–9. No CLR. Auto-submits at digit count.
- **Telephone overlay** — Standard phone keypad (0–9). 10-digit auto-dial. Flathead screws in corners.
- **Metal detector panel** — Garrett PD 6500i layout: READY/ALARM lights, COUNT display, control buttons.
- **Inventory panel** — Full-screen (hold TAB). Left: tool checkmarks. Right: ammo, cameras, ID badges (with [X] wear checkbox). Release TAB to close.
- **Message bar** — Near bottom of screen. Fades automatically.
- **HUD** — Title bar only: `RED-TAPE // QUARANTINE ZONE QZ-01`.

---

## Props — Current & Planned

| Prop | Status | Description |
|------|--------|-------------|
| **Flashlight** | ✓ Done | Dresser bottom drawer. Toggle F. 75px ambient when off. |
| **Slingshot** | ✓ Done | Dresser top drawer. Left-click fires quarters. Auto-equips. |
| **Quarters** | ✓ Done | Ammo. Dresser (×5) + floor (×5). Auto-collected on overlap. |
| **Security Camera** | ✓ Done | Shoot to drop, auto-collect on overlap. |
| **Crowbar** | ✓ Done | Found in Admin office (bottom-right corner). Auto-equips. |
| **Screwdriver** | Planned | Remove flathead screws. Slower than sonic. |
| **Sonic Screwdriver** | Planned | Found inside TARDIS. Unscrews instantly; bypasses all locks. Gate: TARDIS OPCERT (hardest to find). |
| **Key** | Planned | Physical key for a specific door or container. |
| **Keycard** | Planned | Color-coded card matches a color-coded door. Required for Airlock. |
| **PDA** | Planned | Handheld device — opens log/message UI with station records. |
| **Notebook** | Planned | Readable prop with handwritten lore or clues. |
| **ID Badge** | Planned | Worn item (inventory checkbox). Multiple collectible. Required for forklift, TARDIS, Airlock. |
| **OPCERT** | Planned | Paper document found in Office filing cabinets. Required per device. |
| **Packing Slip** | Planned | Found in broken crates. Serial number = YouTube video ID. |
| **Forklift** | Planned | Driveable (WASD). Moves pallets blocking path. OPCERT + badge required. |
| **Telephone** | ✓ Done | Wall-mounted in QZ-01. Overlay keypad. 10-digit auto-dial. Easter eggs active. |
| **Employee of the Month Plaque** | Planned | Wall-mounted prop. Lore / Easter egg. |

---

## Puzzles

| Puzzle | Status | Description |
|--------|--------|-------------|
| QZ-01 PIN pad | ✓ Done | Enter `1234` to unlock door to corridor. |
| Forklift / pallet gate | Planned | Find OPCERT + badge → board forklift → move blocking pallet → path opens. |
| Pipe / valve pressure | Planned | Valve sequence puzzle (details TBD). |
| Eye scan terminal | Planned | Biometric gate (details TBD). |
| Telephone pad | ✓ Done (basic) | Jenny Easter egg, 911/999 busy, fast-busy. More numbers TBD. |
| Intercom terminal | Planned | Press-to-talk panel; purpose TBD. |
| TARDIS gate | Planned | Find OPCERT "THETA SIGMA" + matching badge → enter → retrieve Sonic Screwdriver. |
| Airlock gate | Planned | OPCERT + badge + keycard, OR Sonic Screwdriver. |

---

## Easter Eggs

**TARDIS:**
- Located in the Warehouse
- Locked. Requires: OPCERT with name "THETA SIGMA" + matching ID badge worn
- Inside: Sonic Screwdriver (the most powerful item in the game)
- The TARDIS OPCERT is the hardest to find — intentional player gate

**Telephone numbers:**
- `867-5309` — two rings → *"Hello, Jenny speaking. Who is this?"*
- `911` / `999` — busy signal
- `813-884-3965` — fast busy

**Warehouse crates:**
- Arc of the Covenant hidden inside a crate
- Brand-labeled crates: Cisco, Nextel, Nokia, and others

**Content creator references:**
- Real names of Mark Edward Fischbach (Markiplier), Seán William McLoughlin (Jacksepticeye), Tobuscus, and others appear on ID badges and OPCERTs found throughout the facility

---

## Technical Notes

- Pure HTML5 Canvas 2D — no frameworks, no build tools, no image assets
- Open `index.html` directly in a browser (no server)
- All visuals procedural; all audio synthesized (Web Audio API)
- Speech via Web Speech API — lazy-initialized on first user interaction
- `player.activeTool`: `null | 'slingshot' | 'crowbar' | 'screwdriver' | 'sonicScrewdriver'`
- `hasScrews` flag on `GameObject` — draws 4 flathead corner screws in `#4a4a5a`
- Proximity door: `doorSensorRange = 220px`; bidirectional `doorSlide`
- Idle announcement cooldown: 7200 frames (2 minutes)
- Metal detector alarm clears after cooldown (duration TBD)
- Forklift: separate entity class; player mounts/dismounts; forklift position persists in session
