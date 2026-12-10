# quotations: Custom Quotations and Outsourced Jobs

Owner: Member 5 (GitHub Issue #6).

| Screen | Route | File |
|---|---|---|
| A05 Custom Order Review and Quotation | `/owner/orders/:reference/quotation` | `owner/OwnerQuotationPage.jsx` |
| A09 Customization and Outsourced Jobs | `/owner/jobs` | `owner/OwnerJobsPage.jsx` |
| Job details (status, costs, design gate) | `/owner/jobs/:id` | `owner/JobDetailPage.jsx` |
| Service providers | `/owner/jobs/providers` | `owner/ServiceProvidersPage.jsx` |
| C18 Customer Quotation Review | `/account/requests/:reference` | `pages/QuotationReviewPage.jsx` |

`/account/requests` redirects to My Orders filtered to custom requests.

- `api/quotationApi.js`: all Module 5 endpoints.
- `utils/quotationDraft.js`: editor form state and totals (the server recalculates on save).
- Mug design panels are Module 3 components (`personalization/owner/OwnerDesignPanel.jsx`), reused as the issue asks.
- Order data and order status changes go through `features/orders` (Module 4). Owner decline uses the Module 4 status endpoint.
- The "Costing" card on A05 is a Module 7 slot: it shows Module 5 job costs only; profit stays with Module 7.

Other modules import from `features/quotations/index.js`.
