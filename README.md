# Pour-Over Companion (手沖伴侶)

A bilingual (Traditional Chinese / English) Progressive Web App for specialty coffee enthusiasts. Guides you through the entire pour-over brewing workflow — from bean selection to taste evaluation.

**[Live Demo](https://pour-over-companion.pages.dev/)**

---

![Home Screen](docs/screenshots/01-home.png)

## The Problem

Most brewing apps just run a timer. Pour-Over Companion builds a **feedback loop** — brew, taste, evaluate, adjust, re-brew — so you actually dial in your coffee over time.

## Core Workflow

```
Bean → Recipe → Brew → Taste → Evaluate → Adjust → Re-brew
```

![Bean Cellar](docs/screenshots/02-bean-cellar.png)
![Recipe Detail](docs/screenshots/04-recipe-detail.png)

## Features

- **Brew Methods** — V60, Chemex, AeroPress, Kalita Wave, Origami with curated and custom recipes (with proportional step weight scaling)
- **Guided Brew Timer & Live Dripper** — Step-by-step pour instructions with wall-clock timing, live method-specific illustrated dripper + pour-pattern guide, auto/manual advancement, audio chimes, and haptic feedback
- **Bean Cellar & Freshness Arc** — Browse preset estate beans or add custom entries with flavor-family roastery cards and resting-day freshness tracking
- **Taste Evaluation** — Rule-based heuristic engine that analyzes your brew and applies grind, temperature, bloom, and ratio adjustments directly to your next brew
- **Brew History, Postcards & CSV Export** — Log results, compare brews, export to CSV, and share editorial Morning Paper / Midnight Kissaten brew postcards as PNGs
- **Offline-First** — IndexedDB storage with LocalStorage fallback, works without internet
- **PWA** — Installable on mobile and desktop with PNG + maskable icons and offline font/asset caching

![Brew Timer](docs/screenshots/06-brew-timer.png)
![Barista Lab](docs/screenshots/07-barista-lab.png)

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- Framer Motion (motion)
- Lucide React icons
- Vitest (unit tests)
- Playwright (E2E / screenshots)

## Architecture

```
┌─────────────┐
│ Bean Cellar  │
└──────┬──────┘
       ↓
┌─────────────┐
│   Recipe    │
└──────┬──────┘
       ↓
┌─────────────┐
│ Brew Session│
└──────┬──────┘
       ↓
┌─────────────┐
│ Taste Input │
└──────┬──────┘
       ↓
┌─────────────┐
│  Evaluator  │
└──────┬──────┘
       ↓
┌─────────────┐
│  Adjustment │
└──────┬──────┘
       ↓
   Next Brew
```

## Getting Started

**Prerequisites:** Node.js 18+

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Type-check with TypeScript |
| `npm test` | Run unit tests (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run clean` | Remove build artifacts |

## Project Structure

```
src/
├── components/     # 19 React components
├── data/           # Recipes, beans, tips, suggestions (bilingual)
├── utils/          # Audio, haptics, i18n, IndexedDB, evaluator
├── assets/         # Generated coffee images
├── App.tsx         # Root component with view routing
├── types.ts        # TypeScript interfaces
└── main.tsx        # Entry point
```

## License

MIT
