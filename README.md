# Virtual Measurements Lab — EE 307 / EE 308

A browser-based simulator of the Analog & Digital Measurements (EE 307) and
Measurements & Control Lab (EE 308) experiments, for use when physical bench
equipment is unavailable. Runs entirely client-side — no server, no accounts.

## Develop

```bash
npm install
npm run dev        # dev server
npm test           # engine unit tests (vitest)
```

## Build

```bash
npm run build           # dist/         → deploy to any static host (GitHub Pages)
npm run build:offline   # dist-offline/ → single index.html that runs from file://
```

The offline build inlines everything into one `index.html`, so it can be copied
to lab PCs (or a USB stick) and opened by double-clicking — no internet needed.

## Structure

- `src/engine/` — pure TypeScript physics/circuit math (no React; unit-tested)
- `src/instruments/` — reusable virtual instruments (analog meter, DMM, decade box…)
- `src/schematic/` — shared SVG circuit symbols
- `src/experiments/` — one folder per experiment (`model.ts` + `model.test.ts` + UI)
- `src/experiments/index.ts` — the manifest that drives the home page and routes
