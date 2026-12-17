# Project structure

```text
Stick-Brawl/
├── index.html
├── styles.css
├── README.md
├── .gitignore
├── src/
│   ├── core/
│   │   ├── config.js
│   │   ├── match-setup.js
│   │   ├── game-loop.js
│   │   └── main.js
│   ├── physics/
│   │   ├── ragdoll.js
│   │   ├── fighter-controller.js
│   │   └── fighter-collisions.js
│   ├── ai/
│   │   └── ai.js
│   ├── combat/
│   │   ├── hit-detection.js
│   │   └── damage.js
│   ├── weapons/
│   │   ├── weapons.js
│   │   └── projectiles.js
│   ├── arenas/
│   │   ├── mechanics.js
│   │   └── dynamics.js
│   ├── audio/
│   │   └── audio.js
│   ├── rendering/
│   │   └── render.js
│   └── README.md
├── assets/
├── docs/
└── tests/
```

## Runtime architecture

- `index.html` remains the GitHub Pages entry point and contains the page markup.
- `styles.css` owns the extracted page styling.
- JavaScript is separated by responsibility. The script tags at the bottom of `index.html` load each file with `defer` in a deliberate order.
- The scripts are classic browser scripts, not ES modules. This preserves the original shared lexical scope and avoids introducing a bundler or changing hundreds of existing function interfaces during a behaviour-preserving migration.
- The game remains a static HTML5 Canvas project with no engine, build step or package installation.

Do not reorder script tags casually. Functions may refer to shared state declared in earlier files, and the small amount of top-level setup must run after its dependencies have been defined.
