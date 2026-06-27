# Red Tape

A 2D top-down browser game set aboard a dilapidated futuristic space station. Dark, atmospheric, paranoid — inspired by *Routine* (Lunar Software).

**[Play it](https://tekphreak.com/apps/red-tape/)** · Built by [@tekphreak](https://github.com/tekphreak)

---

## About

You wake up in Quarantine Room QZ-01 with no memory and no instructions. The controls are undocumented. The doors are locked. The cameras are watching.

Figure it out.

## Stack

Pure HTML5 Canvas 2D. No frameworks, no build tools, no image assets.

- All visuals are procedurally drawn
- All audio is synthesized via the Web Audio API
- Speech via the Web Speech API
- `index.html` opens directly in a browser — no server required

## Zones

| Zone | Status |
|---|---|
| QZ-01 (Quarantine Room) | ✅ Implemented |
| Corridor | ✅ Implemented |
| Infirmary | ✅ Implemented |
| Admin / Office | ✅ Implemented (basic) |
| Warehouse | ✅ Implemented (layout) |
| Security Office | Planned |
| Break Room | Planned |
| Pit / Pit Staging | Planned |
| Cage | Planned |
| Airlock (end) | Planned |

## Controls

Controls are intentionally undocumented in-game. Discover them through play.

| Input | Action |
|---|---|
| WASD | Move |
| E | Interact |
| F | Toggle flashlight |
| Ctrl | Crouch |
| Alt | Tippy-toes |
| Space | Jump / exit forklift |
| Left Click | Fire slingshot |
| TAB (hold) | Inventory |

## Running Locally

```
git clone https://github.com/tekphreak/red-tape.git
cd red-tape
# open index.html in your browser
```

No install step. No build step. Just open the file.

---

© tekphreak. All rights reserved.
