# AP Gift and Teddy Bears | Frontend

The React web app for AP Gift and Teddy Bears, a Sri Lankan gift shop. It brings the customer storefront and the protected owner dashboard into one application backed by the [AP Gift REST API](https://github.com/AP-GIFT/ap-gift-backend). The project was built for IS3200 Digital Business Management.

- **Storefront** covers product search, gift boxes, personalization, checkout, quotation and design approvals, order history, and delivery tracking.
- **Owner dashboard** covers products, orders, custom quotations and outsourced jobs, inventory, purchases, suppliers, payments, expenses, delivery, and reports.

The app uses React, Vite, Tailwind CSS, React Router, and Axios. Inter and Playfair Display are bundled through Fontsource. Prices are displayed in LKR.

## Run locally

Install Node.js 24 LTS with npm. Set up and start the [backend](https://github.com/AP-GIFT/ap-gift-backend#run-locally) in a separate terminal. From the frontend repository root in PowerShell, run:

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Run the copy command on first setup. On macOS or Linux, use `npm` and replace the copy command with `cp .env.example .env.local`.

Open the [storefront](http://localhost:5173/) or [owner sign-in](http://localhost:5173/owner/login). The backend README covers creating a local owner account and loading optional demo products and stock.

### API configuration

| Setting | Local value |
| --- | --- |
| Frontend origin | `http://localhost:5173` |
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` |
| Backend health check | [GET /api/v1/health](http://localhost:8080/api/v1/health) |

Set `VITE_API_BASE_URL` in `.env.local` if the API runs elsewhere. Keep the `/api/v1` suffix and restart Vite after editing the file. The backend's `CORS_ALLOWED_ORIGINS` must include the exact frontend origin for requests with session cookies. Use `localhost` consistently for both services during local development. All `VITE_*` values are public browser configuration.

### Main routes

| Access | Routes |
| --- | --- |
| Guest | `/`, `/products`, `/cart`, `/gift-box`, `/tracking` |
| Customer | `/checkout`, `/account/orders`, `/account/designs`, `/account/addresses` |
| Owner | `/owner`, `/owner/products`, `/owner/orders`, `/owner/inventory`, `/owner/purchases`, `/owner/payments`, `/owner/delivery`, `/owner/reports`, `/owner/settings` |

Guests can browse and build a cart. Customers sign in before checkout. The app holds access tokens in memory and restores sessions using the backend's HttpOnly refresh cookie. The API enforces customer and owner permissions.

## Checks

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

The build writes to `dist/`. Preview serves the built app locally. For a quick API check, open `/products` and confirm the catalog loads, then sign in at `/owner/login` using the local owner account and open the dashboard. The frontend has no automated test script.

## Repository layout

| Path | Purpose |
| --- | --- |
| [src/features/](src/features/) | Accounts, catalog, personalization, orders, quotations, inventory, finance, and delivery |
| [src/routes/router.jsx](src/routes/router.jsx) | Storefront and owner routes |
| [src/services/api.js](src/services/api.js) | Shared Axios client and session refresh |
| [src/components/](src/components/) and [src/layouts/](src/layouts/) | Shared components and page layouts |
| [src/styles/tokens.css](src/styles/tokens.css) | Design tokens |

Use `dev` as the integration branch and open changes through a pull request. See the [development conventions](docs/CONVENTIONS.md) and [asset notes](docs/ASSETS.md).

[vercel.json](vercel.json) configures the production build and client-side route fallback. When hosting the frontend, set `VITE_API_BASE_URL` before building and configure the API to allow the hosted origin and support the chosen cookie settings.
