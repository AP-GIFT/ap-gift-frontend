# inventory: Inventory, Purchases and Suppliers

Owner: Member 6 (GitHub Issue #7). Implemented in Module 6.

- `pages/OwnerInventoryPage.jsx` (A07, `/owner/inventory`): variant stock table, summary, filters, adjustments, thresholds, movement history.
- `pages/OwnerPurchasesPage.jsx` (A08, `/owner/purchases`), `PurchaseEditorPage.jsx` (`/owner/purchases/new`, `/:id/edit`), `PurchaseDetailPage.jsx` (`/owner/purchases/:id`, full and partial receiving, cancellation).
- `pages/OwnerSuppliersPage.jsx` (A08, `/owner/purchases/suppliers`) and `SupplierDetailPage.jsx` (purchase history).
- Reusable availability indicator for other modules: `src/components/common/StockIndicator.jsx`.

Payment status and supplier balances come from Module 7 through the backend; this module never records payments.
