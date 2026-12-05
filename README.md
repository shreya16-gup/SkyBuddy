# SkyBuddy — Interactive Voxel Weather Game

SkyBuddy is a cosy, atmospheric weather application built as an interactive 3D voxel meadow. Instead of showing a flat dashboard, the living Three.js world reacts to real-time weather from Open-Meteo—changing sky, lighting, clouds, rain, fog, night stars, cottage glow, and your companion character **Pip**.

## Features
- **Interactive 3D Voxel World (Three.js)**: Explore a meadow with a cottage, stone/dirt paths, trees, hills, distant mountains, flower garden, sun/moon/stars, drifting clouds, and Pip the companion.
- **Real-Time Weather Scenes**: Automatically adapts between Sunny, Cloudy, Rainy, Stormy, Foggy, and Night scenes using live Open-Meteo data (no fake or random weather).
- **Interactive World Objects**:
  - **Cottage**: Opens Daily Quests.
  - **Pip (Companion)**: Jumps, waves, carries an umbrella in rain, wears a scarf in cold weather, holds a lantern at night, and shares practical weather tips.
  - **Garden**: Opens the Garden Exploration modal where you can inspect how today's weather affects the plants and tend/water the beds.
  - **Sky / Clouds**: Opens the detailed Forecast & Smart Care view.
- **Smart Recommendations**: Umbrella alerts, outfit layering, and practical skincare/UV/hydration tips driven by live conditions.
- **Daily Quests & XP**: Weather-generated daily quests, progress bar, XP & leveling, automatic daily reset, and idempotent completion.
- **Places & Interactive Map**: City search, browser geolocation, saved favourite places, Leaflet map with click-anywhere weather inspection, and live Open-Meteo Air Quality (AQI & pollutants) with an explicit unavailable state when AQI isn't provided.
- **Real User Accounts + Guest Mode**: Express + Node SQLite (`node:sqlite`) backend with `scrypt` password hashing, HTTP-only persistent sessions, preferences, saved locations, and quest persistence (plus local Guest Mode).

## Prerequisites
- **Node.js 22+** (tested on Node v24.11.0)
- No external API keys required! Open-Meteo weather, geocoding, air-quality, and OpenStreetMap map tiles work out of the box.

## Quick Start

1. **Install dependencies** (already installed if built by SkyBuddy setup):
   ```bash
   npm run install:all
   ```
2. **Start development mode** (runs backend on `http://localhost:3001` and frontend on `http://localhost:5173`):
   ```bash
   npm run dev
   ```
3. **Or run the production build**:
   ```bash
   npm run build
   npm start
   ```
   Then open `http://localhost:3001` in your browser.

## Running Tests
```bash
npm test
```
