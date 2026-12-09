# AGENTS.md: ap-gift-frontend

Instructions for AI coding assistants and contributors working in this repository.

## Project

AP Gift and Teddy Bears: one integrated system with a responsive customer shop and a protected owner dashboard, backed by one Spring Boot API and one PostgreSQL database. Single-owner gift shop in Sri Lanka. English only, LKR, Asia/Colombo time. University group project with eight members.

Sister repository: https://github.com/AP-GIFT/ap-gift-backend

## Stack

React 19 + Vite 8 (JavaScript/JSX), Tailwind CSS 4, React Router 8, Axios, ESLint 10. Do not add TypeScript, Next.js, Redux or a large component library without team approval.

## Layout

`src/features/{module}` for module code, `src/components/ui` for shared primitives, `src/styles/tokens.css` for all design tokens, `src/services/api.js` for every HTTP call. Full conventions: [docs/CONVENTIONS.md](docs/CONVENTIONS.md).

## Module ownership (issue numbers are the same in both repositories)

| Member | Module | Folder / package | Issue |
|---|---|---|---|
| all | Shared foundation | shared folders | #1 |
| 1 | Accounts, Security and Platform (also owns shared foundation and settings) | accounts | #2 |
| 2 | Product Catalog and Owner Overview (not stock quantities) | catalog | #3 |
| 3 | Cart and Gift Personalization (not final order creation) | personalization | #4 |
| 4 | Checkout and Order Management (exclusive order lifecycle owner) | orders | #5 |
| 5 | Custom Quotations and Outsourced Jobs | quotations | #6 |
| 6 | Inventory, Purchases and Suppliers (exclusive stock owner) | inventory | #7 |
| 7 | Payments, Expenses and Order Costing (exclusive financial calculations) | finance | #8 |
| 8 | Delivery, Tracking and Reporting | delivery | #9 |

## Rules

- Work only inside the module you were asked to change. Do not modify another module's tables, entities or screens; call its public service interface (backend) or reuse shared components (frontend).
- Do not duplicate another module's logic (prices, stock, totals, statuses). Reports read authoritative data.
- Roles are only `CUSTOMER` and `OWNER`. Authorization is always enforced by the backend.
- Money is BigDecimal / numeric(12,2) and travels as a JSON string. Unknown prices are null, never zero.
- Keep order, payment, delivery and design approval statuses separate.
- Out of scope: payment gateways, courier APIs, GPS, Sinhala translation, mobile apps, microservices, supplier/courier portals, staff/payroll, loyalty, AI recommendations, social media automation.
- Never commit secrets, `.env` files, real customer data, receipts or bank details. Use `.env.example` for templates.
- Branch from `dev` as `feature/m{N}-...`, use Conventional Commits, open PRs into `dev`. Do not push, merge or close issues unless asked.
- Visual reference: Figma file `Z9Ea73eeOAayBbHZPAbCmX` (read-only).
- Ask before deciding pending business questions: phone verification, password recovery, JWT refresh strategy, media storage, inventory costing method, stock issue stage, delivery areas and charges, refund policy, hosting, data retention.

## Commands

`npm install`, `npm run dev`, `npm run lint`, `npm run build`

## Current scope

Issue #1 (shared foundation), Issue #2 (Module 1, accounts), Issue #3 (Module 2, catalog and owner dashboard) Issue #7 (Module 6, inventory, purchases and suppliers), Issue #4 (Module 3, cart and personalization) and Issue #9 Part A (Module 8, delivery eligibility and scheduling) are implemented. Shared pieces other modules should reuse:

- `useAuth()` from `src/hooks/useAuth.js` (signed-in user, role, logout) and `RequireRole` for route guards.
- `src/services/api.js` handles tokens and refresh; never store tokens yourself.
- Login before checkout: link to `/login?next=/checkout` (only relative paths are followed).
- `useBusinessInfo()` (`src/features/accounts/hooks`) for the public business name, contacts and policies. If another module needs it, ask Member 1 to move it to shared code instead of importing across modules.
- Owner screens: `OwnerHeader`/`StatCard` (`src/components/common/OwnerHeader.jsx`), `useRemote` (`src/hooks/useRemote.js`), stock availability badge `StockIndicator` (`src/components/common/StockIndicator.jsx`).
- Catalog (Module 2): reuse `ProductCard`, `ProductImage`, `catalogApi` helpers and the price/availability helpers in `src/features/catalog/utils/catalogFormat.js`. Module 3 plugs its cart and personalization components into the product details page with `registerProductDetailSlot` (`src/features/catalog/slots.js`).
- Delivery (Module 8): reuse `DeliveryDatePicker` (area, charge and date step for checkout and quotations), `DeliveryCalendar` and `DeliveryAreaSelect` from `src/features/delivery/index.js`.
- Integration slots waiting for other modules: `/account/orders` (M4), `/account/requests` (M5), owner routes in `src/routes/router.jsx` (`OWNER_SLOTS`), A14 payment tab (M7), A15 data export (M8). Replace the slot with your screen; keep the path.

## Permanent development workflow

Follow the workflow in the parent folder's AGENTS.md ("Permanent development workflow"). In short: inspect before building, keep to your module, work on the module branch synced with `dev`, never force/reset/delete branches, never commit, push, merge, close issues or deploy without the user's approval, run lint and build, never expose secrets or store tokens in localStorage, and update `DEVELOPMENT_PROGRESS.md` and the integration contracts after every task.
