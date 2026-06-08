# SpectrumView

A Chrome extension (Manifest V3) that adapts website colors in real time to improve readability and usability for people with color vision deficiency (CVD) — including full monochromacy.

## Features

- **Four CVD modes at parity**:
  - Deuteranopia (green deficiency)
  - Protanopia (red deficiency)
  - Tritanopia (blue deficiency)
  - Monochromacy / Achromatopsia (full color blindness)
- **Strength slider** (0–100%) per mode
- **Monochromacy structural pass**: pattern overlays, shape-prefixed status indicators (`▲ ● ■`), underlined links, button borders
- **Real-time adaptation** via a single `feColorMatrix` SVG filter injected into `<html>` — sub-100ms transform on most pages
- **SPA-aware**: MutationObserver re-applies the filter on dynamic content
- **Accessibility Inspector** (Chrome side panel): samples colors and contrast ratios
- **Smart detection** of low-contrast text and chart-like SVGs
- **Per-site profiles** with `chrome.storage.sync`
- **Privacy-first**: all processing local; no telemetry

## Architecture

```
popup (React)  <-->  service worker (MV3)  <-->  content script
                                                        |
                                                  injects <svg> + <style>
                                                  sets filter on <html>
```

Color pipeline: `sRGB → matrix correction (Viénot 1999) → re-render`. Strength blends identity ↔ full correction.

## Development

```bash
npm install
npm run dev          # vite dev with HMR
npm run build        # production build to dist/
npm test             # run unit tests (vitest)
```

## Loading into Chrome

1. `npm run build`
2. Open `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked" and select the `dist/` directory
5. Click the SpectrumView toolbar icon to open the popup

## Project structure

```
src/
├── popup/             # React UI (mode select, slider, toggles)
├── content/           # Injected into every page; filter + structural pass
├── background/        # MV3 service worker; message routing
├── inspector/         # Side panel UI + color sampler
├── core/              # Matrices, SVG filter, storage, contrast utilities
└── shared/            # Cross-context message contracts
tests/unit/            # Vitest unit tests for core modules
public/icons/          # Extension icons
scripts/               # Build helpers
```

## Color math reference

The dichromacy correction matrices are derived from Viénot, Brettel & Mollon (1999), inverted so a CVD observer perceives the screen as a normal trichromat would. Achromatopsia uses the Rec. 709 luma coefficients.

| Mode | Matrix basis |
|---|---|
| Protanopia | Viénot 1999, Table 1 (inverted) |
| Deuteranopia | Viénot 1999, Table 2 (inverted) |
| Tritanopia | Viénot 1999, Table 3 (inverted) |
| Achromatopsia | `0.2126 R + 0.7152 G + 0.0722 B` |

## Known limitations (MVP)

- No image processing (root filter cascades to images by default; opt-out available)
- Monochromacy pattern detection uses heuristic class names
- Charts/heatmaps detected but not recolored
- Smart detection runs on demand, not on every page load
- No per-site branding override editor (planned v1.1)

## License

MIT
