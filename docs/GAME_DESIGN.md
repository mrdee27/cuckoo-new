# G1440: Cuckoo Aperture — Game Design Document

## 1. Concept

**G1440: Cuckoo Aperture** is a tactile, clockwork-inspired precision timing game. Players operate a mechanical **aperture** synchronized to a swinging cuckoo pendulum. Each level cycles through 1,440 ticks per round, challenging the player to snap the aperture open/closed at the exact alignment window to chime targets, preserve stability, and build a streak multiplier.

## 2. Core Gameplay Loop

1. **Observe** the pendulum and approaching chime targets along the dial track.
2. **Time** your input (`Space`, `Enter`, or click/tap) when a target enters the active aperture window.
3. **Score** based on timing accuracy:
   - **Perfect**: inside the inner sweet spot (+150 base, advances combo)
   - **Good**: inside the outer aperture window (+75 base, maintains combo)
   - **Miss**: outside the window or target expires (-1 integrity, resets combo)
4. **Clear** the required chimes before integrity reaches zero to unlock the next level.

## 3. Controls

| Action | Input |
| --- | --- |
| Trigger Aperture | `Space`, `Enter`, or Canvas Click / Tap |
| Pause / Resume | `P` or `Escape` |
| Start / Retry | On-screen buttons or `Enter` |
| Mute Audio | HUD audio toggle button |

## 4. Levels (Two Playable Configurations)

| Level | Name | Target Chimes | Aperture Window | Speed Multiplier | Integrity |
| --- | --- | --- | --- | --- | --- |
| 1 | Brass Dawn | 8 | 0.16 rad | 1.0x | 3 |
| 2 | Midnight Escapement | 12 | 0.12 rad | 1.35x | 3 |

## 5. Scoring & Persistence

- **Combo Multiplier**: `1 + Math.floor(combo / 3) * 0.5`, capped at `3.0x`.
- **Persistence Key**: `g1440_cuckoo_aperture_save_v1` in `localStorage`.
- Saved data: `highScore`, `unlockedLevel`, `muted`.

## 6. Screen Flow

`title` -> `playing` <-> `paused`
`playing` -> `level_complete` -> next `playing` (or `title`)
`playing` -> `game_over` -> retry `playing` (or `title`)
