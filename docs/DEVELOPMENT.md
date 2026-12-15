# Development notes

## Current architecture

Stick Brawl is currently a single-file HTML5 Canvas game. The CSS, physics, combat, weapons, maps, audio, input and rendering are contained in the root `index.html`.

That file is the current source of truth. Do not create duplicate copies of the game or move functions into placeholder modules without also updating the page entry point and testing the complete game.

## Safe update workflow

1. Pull the latest `main` branch before editing.
2. Make one focused change at a time.
3. Run a JavaScript syntax check on the page's script.
4. Open the local `index.html` in a browser and test the affected mechanic.
5. Test other game modes and maps for regressions.
6. Commit and push only after the change has been checked.

## Running locally

Opening `index.html` in a modern browser is sufficient for the current static game. No Node.js setup or build process is currently required.

## GitHub Pages

Keep the root `index.html` in place. GitHub Pages serves the playable game from the repository root.
