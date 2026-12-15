# Stick Brawl

A browser-based ragdoll fighting game built with HTML5 Canvas and JavaScript.

## Run the game

Open `index.html` in a modern desktop browser. There is currently no build step or package installation.

## Get the project onto Windows

The recommended way is to clone this GitHub repository so your local folder stays connected to the project history.

1. Install [GitHub Desktop](https://desktop.github.com/).
2. Open GitHub Desktop and sign in to the GitHub account that can access this repository.
3. Select **File → Clone repository…**
4. Select **artinzahedi123-debug/stick-brawl**.
5. Choose a local path, for example `Documents/Stick-Brawl`, and click **Clone**.
6. In GitHub Desktop, choose **Open in Visual Studio Code** (or open the folder in your preferred editor).
7. Open `index.html` in a browser to play the local copy.

When you make local changes, use GitHub Desktop to review, commit and push them. Pull the latest changes before starting a new editing session.

## Current project layout

- `index.html` — the complete playable game and current source of truth.
- `src/README.md` — notes about the planned source-code split.
- `assets/README.md` — notes for future images, sounds and other assets.
- `docs/` — project and development notes.
- `tests/README.md` — manual gameplay smoke-test checklist.

The game currently remains self-contained in `index.html`. Keeping it intact avoids breaking the live GitHub Pages site while the project is being organised. A modular JavaScript refactor can happen later as a separate, tested update.

## Live game

https://artinzahedi123-debug.github.io/stick-brawl/
