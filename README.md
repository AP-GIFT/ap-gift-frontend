# ap-gift-frontend
React frontend for the AP Gift e-commerce website and owner management dashboard.

Part of the AP Gift and Teddy Bears system (IS3200 Digital Business Management group project). The API lives in [ap-gift-backend](https://github.com/AP-GIFT/ap-gift-backend).

## Tech stack

React 19, Vite 8, Tailwind CSS 4, React Router 8, Axios, ESLint 10. Plain JavaScript (JSX). Fonts (Playfair Display, Inter) are bundled through Fontsource.

## Requirements

- Node.js 22 LTS or newer (npm 10+)
- The backend running on `http://localhost:8080` for API calls (optional for UI work)

## Getting started (Windows PowerShell)

```powershell
cd ap-gift-frontend
npm install
Copy-Item .env.example .env.local   # then edit if your API URL differs
npm run dev
```

Open http://localhost:5173. The temporary page http://localhost:5173/setup shows the design tokens, base components and whether the backend health check answers.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload on port 5173 |
| `npm run lint` | ESLint over the whole project |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

## Environment variables

Vite reads `.env`, `.env.local` and `.env.[mode].local` at start-up. Only variables starting with `VITE_` reach the browser, so never put secrets in them.

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Base URL used by `src/services/api.js` |

## Project structure

```text
src/
  assets/            images and icons
  components/ui/     shared UI primitives (Button, TextField, Card, StatusBadge, Spinner, Alert, EmptyState)
  components/common/ shared composite components
  layouts/           CustomerLayout (public site) and OwnerLayout (owner dashboard)
  routes/            router.jsx (route groups) and RequireRole.jsx (guard)
  pages/             foundation pages (setup check, sign-in placeholder, 404)
  services/api.js    the single Axios client
  constants/ utils/ hooks/ context/
  styles/tokens.css  Figma design tokens (colours, fonts, type scale, radii)
  features/          one folder per module: accounts, catalog, personalization, orders,
                     quotations, inventory, finance, delivery
```

Team conventions (API, errors, money, dates, Git): [docs/CONVENTIONS.md](docs/CONVENTIONS.md). Instructions for AI coding assistants: [AGENTS.md](AGENTS.md).

## Current status

Shared foundation only (Issue #1). Business screens are built by each module's owner in Issues #2 to #9. Sign-in does not exist yet, so `/owner` routes always redirect to a placeholder.
