# Image assets

| Path | What | Notes |
| --- | --- | --- |
| `src/assets/photos/hero-banner.webp` (1600 px) and `hero-banner-900.webp` (phones) | Home page hero photo | AI-generated photo supplied by the project owner (December 2026). The empty left side holds the hero text. |
| `src/assets/photos/categories/{slug}.webp` | One photo per shop category (560 x 420) | Same source. Shown until the owner uploads a category image in Owner > Categories. |
| `src/assets/photos/auth-login.webp`, `auth-register.webp` (720 x 900), `auth-owner.webp` (1200 x 800) | Pictures on the customer login, registration and owner login pages | Same source (AI-generated, supplied by the project owner). |
| `src/assets/illustrations/*.svg` | Logo, favicon, placeholder and empty-state drawings | Original vector artwork made for this project. |

Product photos are never bundled here: they come from the catalog API (owner uploads, or `DEMO_SEED=true` in the backend).
