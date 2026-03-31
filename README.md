# HUD Navigation

A transparent, always-on-top heads-up display (HUD) overlay built with **React** and **Electron**. Designed to run on a secondary monitor or over any application, giving you real-time situational data at a glance.

## Features

- **Live Minimap** — Renders your current GPS location on a dark satellite/street map (Leaflet.js)
- **Compass Strip** — Scrolling compass with cardinal/intercardinal labels and bearing readout
- **GPS Coordinates** — Real-time latitude/longitude display
- **Crosshair Selector** — 9 reticle styles (dot, cross, brackets, corners, tactical, chevron, and more)
- **Battery Indicator** — Live system battery level with low-battery warning color
- **Draggable Widgets** — Enter edit mode (`E`) to freely reposition any panel
- **3 Color Themes** — Cycle through Green, Teal, and Amber with `T`
- **Frameless & Transparent** — Zero chrome, blends into any workflow

## Tech Stack

- React 18
- Electron
- Leaflet / React-Leaflet
- CSS custom properties for theming

## Getting Started

```bash
npm install
npm run electron-dev   # Run in development mode
npm run electron-build # Package for distribution
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `E` | Toggle edit mode (drag widgets) |
| `T` | Cycle color theme |

## Screenshots

> Green theme with tactical crosshair and minimap active.

## License

MIT
