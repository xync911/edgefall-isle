# Edgefall Isle

**[▶ Play Edgefall Isle in your browser](https://xync911.github.io/edgefall-isle/)** — no install, runs in desktop Chrome.

A first-person voxel sandbox played in a desktop browser: a small island of blocks floats in a dusk sky, and its rim is giving way. **The island crumbles at its edge — grab all 12 sunstones before the ground gives way.**

Six sunstones sit on the main isle; six more are on the Drift, a smaller island across a gap you have to bridge with your own blocks. The rim cracks, groans, then drops away in waves that get faster, so the ground under your feet is never safe for long. You can mine the world and build in it, but every block you place is also a platform you may need later.

Everything is original to this game: its own blocks, procedural canvas textures, and sounds synthesized live with the Web Audio API. There are no image assets, no network requests and nothing from Minecraft.

![Edgefall Isle](screenshots/1-cover.jpg)

## Run it locally

No build step and no dependencies — [three.js](https://threejs.org/) is vendored under `game/vendor/` and the game is plain static files. You need Node 22 for the bundled static server.

```sh
node serve.ts
```

Then open <http://localhost:8080> in desktop Chrome and press **DESCEND TO THE ISLE**. Click the canvas to capture the mouse. Use another port with `node serve.ts --port 3000`.

Any static file server works just as well — serve the `game/` directory, since `game/index.html` is the entry point. The game also runs straight from disk in most browsers, but pointer lock and modules are happiest over HTTP.

## Controls

| Input | Action |
| --- | --- |
| **W A S D** / arrow keys | Move |
| **Mouse** | Look (click the canvas to lock the pointer, **Esc** to release) |
| **Space** | Jump |
| **Shift** | Sprint |
| **Left click** (hold) | Mine the block you are aiming at |
| **Right click** | Place the selected block |
| **1 – 5** or **mouse wheel** | Choose a block: dirt, stone, wood, leaves, sunstone |
| **R** | Restart the run |

Mining and placing aim at the crosshair in the middle of the screen, a short reach in front of the chase camera. Collect a sunstone by touching it or mining it out of the rock.

## Screenshots

| | |
| --- | --- |
| `screenshots/1-cover.jpg` | Title screen over the isle at dusk (cover) |
| `screenshots/2-play.jpg` | Mining on the main isle |
| `screenshots/3-drift.jpg` | The Drift across the gap |
| `screenshots/4-win.jpg` | All 12 sunstones collected |

Each was rendered from a staged scene, and `shots.json` lists the `?shot=cover|play|drift|win&seed=7` query that reproduces it.
