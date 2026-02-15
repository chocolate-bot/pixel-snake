# Pixel Snake (贪吃蛇) — SPEC

## Goal
Build a simple pixel-art style Snake game that runs locally in a browser with **no build step**.

## Constraints
- Keep it **dependency-free** (no npm install). Use plain HTML/CSS/JS.
- All files live in this project directory.
- Use HTML5 Canvas. Use a low-resolution grid to get a pixel vibe.
- Keyboard controls: Arrow keys + WASD.
- Must prevent reversing direction instantly.
- Must include start/restart flow.

## Gameplay
- Grid-based snake moving at a fixed tick rate.
- Food spawns on empty cells.
- Collision with walls or self ends the game.
- Score increments per food.
- Speed can optionally increase slightly with score (nice-to-have).

## UI/UX
- Pixel look: scale the canvas with CSS (e.g. canvas 320x320 logical scaled to 640x640).
- Draw snake with simple 1px-style blocks (use crisp edges; disable smoothing).
- Display score and game state (Running / Game Over / Paused).
- Add small instructions on screen.

## Deliverables
- `index.html`
- `style.css`
- `game.js`
- `README.md` with how to run (open index.html) and controls.

## Acceptance Criteria
- Opening `index.html` starts the game (or shows a Start button).
- Movement works and feels responsive.
- Food never spawns inside the snake.
- Game over triggers reliably and restart works.
- Code is clean and readable.

---

# Style Iteration (v2) — My Retro Arcade Take

## Visual Theme
- Add an **arcade bezel / frame** around the canvas (pure CSS).
- Add subtle **CRT scanlines** + slight vignette/glow.
- Keep everything dependency-free and light.

## Feedback & Juice
- Add **tiny sound effects** using WebAudio (no assets):
  - move/turn tick (subtle) (optional)
  - eat food (short blip)
  - game over (lower buzz)
- Add a brief **screen shake / flash** on eat (very subtle).

## UX
- Add a toggle in UI (or key) for **Sound On/Off**.
- Keep controls and start/restart behavior the same.

## Implementation Notes
- Must not break the original acceptance criteria.
- Avoid large refactors; keep code readable.

---

# Mobile Adaptation (v3) — Phone-friendly

## Goal
Make the game comfortable to play on a phone.

## Requirements
- Responsive layout: the game should fit the screen nicely in portrait mode.
- Prevent page scrolling/zooming while playing.
- Add **touch controls**:
  - Prefer swipe controls on the playfield (swipe up/down/left/right to change direction).
  - Also provide an on-screen **D-pad** (Up/Down/Left/Right) for reliability.
- D-pad must not overlap the canvas; place below.
- Preserve keyboard controls for desktop.
- Keep sound toggle and pause working; add a touch-friendly pause button if needed.

## Acceptance
- On iPhone/Android browsers, the game is playable with touch only.
- Swipe and D-pad both work; still prevents instant reverse.
- No accidental page scroll during play.
