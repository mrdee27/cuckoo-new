# G1440: Cuckoo Aperture — Development Architecture

## 1. Technical Requirements

- **Runtime**: Modern evergreen browsers supporting HTML5 Canvas 2D, ES Modules, `localStorage`, and Web Audio API.
- **Dependencies**: Zero build-tool or framework dependencies.
- **Canvas**: Logical resolution `960 × 540` (16:9), scaled responsively with CSS.
- **Loop**: Fixed-timestep/clamped-delta `requestAnimationFrame` (`dt <= 0.05s`).

## 2. Folder Structure & Separation of Concerns

| Path | Responsibility |
| --- | --- |
| `index.html` | Semantic markup for screens, canvas mount, and HUD |
| `styles/design-system.css` | Color palette, typography, spacing, and elevation tokens |
| `styles/screens.css` | Layout for Title, Playing HUD, Pause, Level Complete, and Game Over |
| `src/main.js` | Initializes state, audio, UI, engine, and binds inputs |
| `src/mechanics/engine.js` | Simulation tick, target spawning, hit evaluation, canvas rendering |
| `src/mechanics/state.js` | Single source of truth for game state, transitions, and persistence |
| `src/levels/levels.js` | Central level registry and safe lookup helpers |
| `src/levels/level-01.js` | Data-only configuration for Level 1 |
| `src/levels/level-02.js` | Data-only configuration for Level 2 |
| `src/ui/ui.js` | DOM updates, screen visibility switching, and button event wiring |
| `src/utils/audio.js` | Lightweight procedural Web Audio chimes and UI feedback |
| `src/utils/helpers.js` | Pure math, clamping, and safe `localStorage` wrappers |
| `assets/sprites/` | Future sprite sheets and icons |
| `assets/audio/` | Future sampled SFX and music loops |
| `assets/backgrounds/` | Future layered stage backdrops |

## 3. Adding Future Levels

To add a new level without duplicating engine or UI code:

1. Create `src/levels/level-03.js` exporting a configuration object matching the schema of `level-01.js`.
2. Import and append it to the `LEVELS` array in `src/levels/levels.js`.
3. Optionally add matching assets under `assets/` and reference them by path in the level config.
