# Arrow Escape

A minimalist, procedurally generated arrow-grid puzzle for desktop and mobile browsers.
Built with **Phaser 4**, **TypeScript** and **Vite**.

Every arrow points up, down, left or right. Tap an arrow to slide it off the board, but only if
nothing is in its way. Clear every arrow to finish the level.

## Features
- Seeded, reproducible levels in six difficulty tiers (4x4 up to 9x9)
- Every level is validated by a solver before it is shown
- Hint, undo and restart; blocked moves never cost an undo
- Mouse, touch and keyboard play; screen-reader announcements; reduced-motion support
- Progress and settings saved in `localStorage` (corrupt saves are handled safely)
- Synthesised sound effects and optional music, no audio files needed

## Getting started
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # type-check + production build -> dist/
npm run preview    # serve the production build
```

## Controls
| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Move an arrow | tap it | arrows/WASD to focus, Enter/Space |
| Hint | hint button | H |
| Undo | undo button | U or Ctrl+Z |
| Restart | restart button | R |
| Settings / pause | gear button | Esc |

## How levels are generated
`LevelGenerator` uses **reverse construction**: arrows are placed one by one, each with a clear exit
relative to the arrows already placed, so the reverse of the placement order is a solution. New arrows
are biased into earlier arrows' exit paths to create blocking chains. `PuzzleSolver` then verifies the
result with the real movement rules, and boards below the tier's minimum "wave" depth are rejected.

Removing an arrow can only free space, never block anything, so a greedy solver is complete and
no search limit is needed.

## Project structure
```
src/
  game/
    scenes/    BootScene, MenuScene, GameScene (Phaser rendering + input)
    systems/   MovementSystem, PuzzleSolver, LevelGenerator, GameSession,
               SaveSystem, AudioSystem, Difficulty, Rng, Progress
    types/     GameTypes
    events.ts  event bus between scenes, UI, audio and persistence
    theme.ts, store.ts
  ui/          MenuUI, GameUI, SettingsUI, LevelSelectUI (HTML overlays)
  styles/main.css
```
Game rules, generation and persistence are plain TypeScript with unit tests and no Phaser dependency.

## Deployment (GitHub Pages)
1. Push to GitHub on the `main` branch.
2. Repo **Settings > Pages > Source: GitHub Actions**.
3. The `Deploy to GitHub Pages` workflow tests, builds and publishes on every push to `main`.

The Vite `base` is `./`, so the build also works on Netlify or Vercel unchanged.
