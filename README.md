# G1440: Cuckoo Aperture

A clockwork precision game set inside a mysterious clockmaker's attic. Synchronize the swinging pendulum with dual aperture nodes, sharpen the mechanical iris shutter, manage workshop pressure, and capture crisp cuckoo silhouettes before the available light fades.

## Features
- **Animated Clockwork Main Menu**: Full-viewport rotating gears, Roman-numeral clock face, swinging pendulums, floating dust motes, aperture emblem intro, Level Selection, How to Play, Settings (Audio, Master Volume, Reduced Motion), and Exit modal.
- **Layered 2D Clockmaker Attic**: Walnut wall paneling, roof rafters, arched windows with moonlight shafts, stocked wooden shelves, swaying brass lanterns, hanging weights, dust particles, and pointer/pendulum-driven parallax.
- **Animated Player Character**: Clockmaker's apprentice with idle, walk, run, jump, fall, interact, and capture animations, contact shadows, dust puffs, coyote time, jump buffering, and AABB collision detection.
- **Dual-Node Pendulum & Mechanical Iris Aperture**: Two interacting harmonic aperture nodes (`I` & `II`), 8 overlapping mechanical shutter blades, live focus indicator (`SHARP` / `SOFT` / `BLUR`), fading available light meter, and silhouette capture validation.
- **Pressure Gauge & Active Cuckoo Weights**: Real-time `NORMAL` / `WARNING` / `CRITICAL` PSI gauge with redline overpressure game-over and oscillating unsynchronized cuckoo weights on advanced levels.
- **3 Progressive Levels**:
  1. **Brass Dawn** — Steady introductory rhythm, stationary platforms, no unsynchronized weights.
  2. **Midnight Escapement** — Moving brass platforms, active unsynchronized cuckoo weights, faster copper escapement.
  3. **Grand Belfry** — High-speed finale with tight aperture windows, moving platforms, and active weights under moonlit lighting.
- **Web Audio Sound Effects**: Synthesized ticking escapement, node-entry chime cues, mechanical shutter snap, classic two-tone cuckoo call, warning signal, victory chord, and persistent Master Volume control.
- **Premium HUD & Completion Summary**: Live Level, Captures, Light, Focus, Pressure, Score, Combo, and Integrity readouts, plus Level Complete summary showing Capture Accuracy, Remaining Light, Synchronization Grade, and Overall Result.

## Controls
| Action | Input |
| :--- | :--- |
| Move Left / Right | `A` / `D` or `Left` / `Right` Arrow |
| Run | Hold `Shift` |
| Jump | `W` or `Up` Arrow |
| Interact | `E` or `F` |
| Focus Iris (Narrow / Widen) | `Q` / `Z` (narrow), `X` / `C` (widen), or `Mouse Wheel` |
| Capture Silhouette | `Space`, `Enter`, or `Click` on canvas |
| Pause / Resume | `P` or `Escape` |
| Instant Restart | `R` |

## Running Locally
This project uses pure HTML5, CSS3, and ES modules with no build step or backend server required.

1. Serve the project folder with any static local server (e.g. VS Code Live Server, `python -m http.server`, or `npx serve`).
2. Open the local URL in a modern browser (Chrome, Edge, Firefox, Safari).

## Project Structure
```text
├── index.html                    # Main entry, menus, HUD, and overlay screens
├── styles/
│   ├── design-system.css         # Core color palette, typography, and theme tokens
│   └── screens.css               # Menu, HUD, modal panels, and transition animations
├── src/
│   ├── main.js                   # App bootstrap & input wiring
│   ├── levels/
│   │   ├── levels.js             # Level registry and progression helpers
│   │   ├── level-01.js           # Level 1: Brass Dawn
│   │   ├── level-02.js           # Level 2: Midnight Escapement
│   │   └── level-03.js           # Level 3: Grand Belfry
│   ├── mechanics/
│   │   ├── engine.js             # Core game loop, pendulum physics, shake & reset
│   │   ├── state.js              # Game state, scoring, combos, localStorage saves
│   │   ├── attic-env.js          # Layered 2D attic environment & parallax
│   │   ├── player.js             # Clockmaker apprentice character & collisions
│   │   ├── aperture-system.js    # Dual nodes, 8-blade iris, focus & light meter
│   │   └── pressure-system.js    # Pressure gauge & active cuckoo weights
│   ├── ui/
│   │   ├── ui.js                 # Screen/modal controller, HUD & summary binding
│   │   └── menu-bg.js            # Animated clockwork main menu background
│   └── utils/
│       ├── audio.js              # Web Audio mechanical SFX & volume control
│       └── helpers.js            # Shared math utilities
└── assets/
    ├── audio/                    # Reserved for future audio assets
    ├── backgrounds/              # Reserved for future background assets
    └── sprites/                  # Reserved for future sprite assets
```
