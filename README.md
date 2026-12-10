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

Shared foundation (Issue #1), Module 1, Accounts, Security and Platform (Issue #2), and Module 2, Product Catalog and Owner Overview (Issue #3: homepage, catalog and search, product details, owner dashboard, products and categories), are implemented. Other business screens are built by each module's owner in Issues #4 to #9 and currently show an honest "Provided by Module N" slot.

## Accounts and sign-in (Module 1)

| Path | Screen (Figma) | Access |
|---|---|---|
| `/login` | C13 Customer Login (`?next=/checkout` for checkout sign-in) | public |
| `/register`, `/verify-phone` | C14 Registration and Phone Verification | public / customer |
| `/forgot-password`, `/reset-password#token=...` | C15 Password Recovery | public |
| `/contact` | C12 Contact and Policies | public |
| `/account`, `/account/profile`, `/account/addresses`, `/account/password` | C16 My Account | customer |
| `/account/orders`, `/account/requests` | slots for Module 4 and Module 5 | customer |
| `/owner/login` | A01 Owner Login | public |
| `/owner/settings` | A14 Settings and Policies (delivery tab: Module 8 slot, payment tab: Module 7 slot) | owner |
| `/owner/data` | A15 Data and Backup Management (data export: Module 8 slot) | owner |

How sign-in works in the browser:

- The access token is kept **in memory only** (`src/services/api.js`). It is never written to localStorage or sessionStorage.
- The refresh token is an HttpOnly cookie set by the backend; JavaScript cannot read it. On page load `AuthProvider` calls `POST /auth/refresh` to restore the session.
- On a 401 the client refreshes once (single request even when many calls fail together) and retries. If refresh fails the user is signed out and the sign-in page explains that the session ended.
- Requests send `withCredentials` and `X-Requested-With`; the backend rejects refresh/logout without them (CSRF protection). The frontend origin must be listed in the backend `CORS_ALLOWED_ORIGINS`.
- Guests can browse without signing in. Only `/account/*`, `/verify-phone` and `/owner/*` are protected (`src/routes/RequireRole.jsx`); the backend still enforces every permission.
- Use `useAuth()` (`src/hooks/useAuth.js`) for `status`, `user`, `login`, `logout`.

## Final integration (2026-12-10)

All eight modules are connected to the real backend API; the temporary `/setup` page and placeholder pages were
removed (`/sign-in` now redirects to `/login`). Guests no longer call `/auth/refresh` on every page load: a
non-secret `apg_has_session` flag in `localStorage` marks browsers that signed in (the refresh token itself stays
in the HttpOnly cookie).

### Checks

```powershell
npm ci
npm run lint
npm run build      # output in dist\ (one >500 kB chunk warning; not an error)
```

There is no frontend unit test runner configured; behaviour is covered by the backend integration tests and the
manual checklist in `../project-docs/MANUAL_TEST_CHECKLIST.md`.

### Deployment preparation (Vercel, not deployed)

`vercel.json` builds with Vite, serves `dist`, rewrites every path to `index.html` (client-side routes) and adds
basic security headers. Set `VITE_API_BASE_URL` in the Vercel project to the deployed API, for example
`https://<render-service>.onrender.com/api/v1`. See `../project-docs/DEPLOYMENT.md` for the cookie/same-site
choice that must be made before going live.
