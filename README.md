# 🌤️ SkyBuddy — Interactive Voxel Weather Game

**Explore the weather, one little world at a time.**

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Three.js](https://img.shields.io/badge/Three.js-3D%20World-black?logo=threedotjs)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs)
![Express](https://img.shields.io/badge/Express-REST%20API-black?logo=express)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite)
![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?logo=vite)

SkyBuddy is a full-stack, gamified weather application that transforms real-world weather conditions into an interactive 3D voxel meadow. Instead of a conventional weather dashboard, users explore a cozy environment, interact with a companion, discover personalized weather guidance and complete daily quests.

![SkyBuddy interactive voxel world](screenshots/world.webp)

## Features

- **Interactive 3D world:** A voxel cottage, trees, pond, garden and companion, with weather-responsive lighting and environmental effects.
- **Weather forecasts:** Current conditions, hourly and seven-day forecasts, humidity, wind, UV index, precipitation probability and sunrise/sunset.
- **Personalized guidance:** Umbrella reminders, outfit suggestions and weather-based skincare and hydration tips.
- **Daily quests:** Weather-related tasks, XP rewards, level progression, daily resets and duplicate-reward prevention.
- **Location discovery:** City search, browser geolocation and saved favourite places.
- **Interactive map and air quality:** Leaflet map with location-based weather, US AQI, PM2.5, PM10, ozone and nitrogen dioxide information.
- **Interactive garden:** Weather-related plant information and garden quests.
- **Accounts and guest mode:** Session-based authentication, saved preferences, locations and quest progress; local guest-mode storage.
- **Responsive interface:** Desktop and mobile-friendly navigation and layouts.

## Application showcase

### Forecast and personalized guidance
![Forecast](screenshots/forecast.webp)

### Daily quests and XP progression
![Daily quests](screenshots/quests.webp)

### Places and saved favourites
![Places](screenshots/places.webp)

### Interactive weather map and air quality
![Map and AQI](screenshots/map.webp)

### Cottage garden
![Garden](screenshots/garden.webp)

### Mobile experience
<img src="screenshots/mobile.webp" alt="SkyBuddy mobile interface" width="320">

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS |
| 3D rendering | Three.js |
| Backend | Node.js, Express, REST APIs |
| Database | SQLite (`node:sqlite`) |
| Weather and geocoding | Open-Meteo |
| Air quality | Open-Meteo Air Quality API |
| Mapping | Leaflet, OpenStreetMap |
| Authentication | Session cookies, scrypt password hashing |
| Version control | Git, GitHub |

## System architecture

```mermaid
flowchart TD
    U[User] --> F[React and Three.js frontend]
    F -->|REST requests| B[Node.js and Express backend]
    B --> D[(SQLite database)]
    B --> W[Open-Meteo weather, geocoding and AQI]
    F --> M[Leaflet and OpenStreetMap]
    F --> G[Guest-mode local storage]
```

The frontend renders the interactive world and weather views. The backend handles weather requests, authentication and persistent user data. Weather information drives the visual environment, recommendations and quest experience.

## Project structure

```text
SkyBuddy/
├── client/
│   ├── public/pixel/       # Pixel-art assets
│   └── src/
│       ├── components/    # World, forecast, quests, places and map
│       ├── styles/        # Responsive styling
│       └── utils/         # Client-side utilities
├── server/
│   ├── src/
│   │   ├── routes/        # Weather, locations and quests
│   │   ├── auth.js        # Authentication
│   │   ├── db.js          # Database access
│   │   └── index.js       # Server entry point
│   └── tests/            # API tests
├── scripts/              # Development and asset scripts
├── screenshots/          # Application showcase
├── .env.example          # Example configuration
└── package.json
```

## Getting started

### Prerequisites

- Node.js 22 or later (Node.js 24 recommended)
- npm and Git
- Internet access for weather and map data

No external API keys are required for the documented default setup.

### Installation

```bash
git clone https://github.com/shreya16-gup/SkyBuddy.git
cd SkyBuddy
npm run install:all
```

### Development

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001

See `.env.example` for configuration options, including the server port, database path and allowed frontend origins.

### Production build

```bash
npm run build
npm start
```

Open http://localhost:3001 in your browser.

### API tests

```bash
npm test
```

## Project highlights

- Integration of external weather data with a dynamic 3D user interface.
- Full-stack communication through REST APIs.
- Persistent user preferences and gamified progress using SQLite.
- Responsive layouts and interactive geospatial data visualization.

## Data sources

- [Open-Meteo](https://open-meteo.com/) — weather, geocoding and air quality data.
- [OpenStreetMap](https://www.openstreetmap.org/copyright) — map data and attribution.
- [Leaflet](https://leafletjs.com/) — interactive mapping library.

## Project status

Local application development and GitHub source upload are complete. Public live deployment is pending.

---

SkyBuddy brings everyday weather information into a playful, explorable digital world.
