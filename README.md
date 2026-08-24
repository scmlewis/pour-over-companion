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

- **Brew Methods** — V60, Chemex, AeroPress, Kalita Wave, Origami with curated recipes
- **Guided Brew Timer** — Step-by-step pour instructions with auto/manual advancement, audio chimes, and haptic feedback
- **Bean Cellar** — Browse preset estate beans or add your own custom entries
- **Taste Evaluation** — Rule-based heuristic engine that analyzes your brew and suggests grind, temperature, and ratio adjustments
- **Brew History** — Log results, compare brews, and track your dial-in journey over time
- **Offline-First** — IndexedDB storage with LocalStorage fallback, works without internet
- **PWA** — Installable on mobile and desktop with stale-while-revalidate caching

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
