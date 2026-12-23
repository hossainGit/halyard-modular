# Halyard Modular

A concept website for an invented Eurorack synth maker, built to show UI/UX and front-end craft. Every page has something that works, and the 3D home page is an instrument you can patch and hear.

**Live site: https://halyard-modular.vercel.app**

![Halyard home page: a synth case drawn in pen lines on grid paper, with red, yellow and blue patch cables](docs/home.png)

## Try this first

1. Open the home page and drag a cable from **CLEAT OUT** to **FAIRLEAD IN** (on a phone, tap one, then the other).
2. The case starts playing. Reroute cables and the sound follows.
3. Prefer a keyboard? Open the **Cables** panel and patch from there.

## Pages

| Route | What it does |
|---|---|
| `/` | A WebGL patch sheet that lifts from a flat drawing into a 3D case. A Web Audio synth follows the cables. |
| `/modules` | Catalog drawn at true panel width, with search, filters and sorting kept in the URL. |
| `/modules/:slug` | The panel drawing and the control list highlight each other. "Hear it" plays a demo. |
| `/build` | Case builder with drag or arrow-key reordering, live width, power and price, and undo. |
| `/lab` | Playable synth: 8-step sequencer, knobs, computer keyboard, scope, presets and shareable patch links. |
| `/order` | Three-step checkout with validation and a simulated confirmation. |

## Design

The site is styled as a patch sheet, the printed pad musicians draw patches on. Red means audio, yellow means control voltage and blue means gates, everywhere on the site. The light theme is the default; the footer has a dark theme and an automatic option. The full system is in [DESIGN.md](DESIGN.md).

## Run it locally

You need Node.js 22 or newer.

```bash
git clone https://github.com/hossainGit/halyard-modular.git
cd halyard-modular
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Stack

React 19, TypeScript, Vite, React Three Fiber (three.js), Motion, React Router and the Web Audio API. Hosted on Vercel.

```
src/
  audio/       synth engine and cable routing
  components/  faceplates, knobs, meters, navigation
  data/        the module catalog
  pages/       one file per route
  state/       cart, case and theme
  styles/      design tokens and page styles
  three/       the 3D patch scene
```

## Security and privacy

- There is no backend, no accounts, no analytics and no API keys. No environment variables are needed.
- The checkout is a simulation. It never asks for payment details and sends nothing over the network. Your cart and case stay in your browser's local storage, and an unfinished shipping form in session storage.
- Production responses carry a strict Content Security Policy and other security headers, set in [vercel.json](vercel.json).

## Disclaimer

Halyard is fictional. The company, instruments, prices and specs were invented for this project.
