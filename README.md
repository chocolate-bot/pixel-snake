# Pixel Snake (贪吃蛇)

A dependency-free, pixel-art Snake game built with plain HTML, CSS, and JavaScript.

## Run

No install needed.

1. Open `index.html` in a browser.
2. Click **Start Game** (or press a movement key).

## Controls

### Desktop

- Move: **Arrow Keys** or **WASD**
- Pause/Resume: **Space** or **P**
- Toggle Sound: **Sound button** or **M**
- Restart: **Restart button** (also appears after game over)

### Mobile (v3)

- Swipe directly on the playfield to change direction.
- Use the on-screen **D-pad** below the canvas for precise turns.
- Use the **Pause** button for touch-friendly pause/resume.
- **Sound** toggle works on mobile too.
- Page scrolling/zoom gestures are disabled during gameplay interactions to avoid accidental input loss.

## Mobile Tips

- Best experience is in **portrait mode**.
- The canvas scales responsively to fit smaller screens.

## Gameplay Notes

- Snake moves on a fixed grid using HTML5 Canvas.
- Food only spawns on empty cells.
- Hitting walls or your own body ends the run.
- Score increases by 1 per food.
- Speed increases slightly as score rises.

## Style / Feedback (v2)

- Retro arcade bezel/frame around the playfield.
- CRT-style scanlines and subtle screen vignette/glow.
- Tiny WebAudio effects (turn tick, eat blip, game-over buzz).
- Subtle screen shake + flash when food is eaten.
