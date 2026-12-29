# G1440: Cuckoo Aperture

A clockwork precision-timing arcade game built with vanilla HTML, CSS, and ES Modules.

## Quick Start

Serve the repository root with any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
npx serve .
```

Then open the displayed URL in your browser.

## Project Structure

- `index.html` — App shell and screen containers
- `styles/` — Design tokens (`design-system.css`) and screen layouts (`screens.css`)
- `src/main.js` — Bootstrap and wiring
- `src/mechanics/` — Core loop, rendering, physics (`engine.js`), and state machine (`state.js`)
- `src/levels/` — Data-driven level registry (`levels.js`) and configs (`level-01.js`, `level-02.js`)
- `src/ui/` — HUD and screen DOM bindings (`ui.js`)
- `src/utils/` — Web Audio SFX (`audio.js`) and shared helpers (`helpers.js`)
- `assets/` — Organized folders for `sprites/`, `audio/`, and `backgrounds/`
- `docs/` — [Game Design](docs/GAME_DESIGN.md) and [Architecture](docs/ARCHITECTURE.md)
