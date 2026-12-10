# Demo-3D — scroll-driven 3D animation demos

Two small front-end experiments where scrolling drives the animation.

| Demo | What it is | Tech |
|---|---|---|
| [`cyberpunk-mission/`](cyberpunk-mission) | **NEONEX::BREACH**, a cyberpunk "hacker mission" portfolio. Scroll to fly down a neon city street into a data core, where orbiting nodes open four sample project files. Includes bloom, chromatic aberration, noise and vignette effects and a HUD overlay. | React 18 · Vite · Three.js · React Three Fiber · Drei · Postprocessing · GSAP · Framer Motion |
| [`index.html`](index.html) | **Sun & Moon scroll animation**: a day-to-night scene in a single HTML file with no dependencies. | HTML · CSS · JavaScript |

## Run the cyberpunk demo

Requires Node.js 18 or newer.

```bash
cd cyberpunk-mission
npm install
npm run dev        # http://localhost:5173
```

Build a static version:

```bash
npm run build      # output in cyberpunk-mission/dist
npm run preview    # serve the build at http://localhost:4173
```

## Run the sun & moon demo

Open `index.html` in a browser. No install or server is needed.

## Structure

```
cyberpunk-mission/
  src/App.jsx          HUD, intro text, project panels, post-processing
  src/Experience.jsx   camera path and scroll handling
  src/Scenes.jsx       city, data core and the PROJECTS list
  src/styles.css
index.html             sun & moon demo (self-contained)
```

To show your own projects in the cyberpunk demo, edit the `PROJECTS` array in `src/Scenes.jsx`.
