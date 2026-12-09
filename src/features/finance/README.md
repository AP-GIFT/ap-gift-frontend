# finance: Payments, Expenses and Order Costing

Owner: Member 7 (GitHub Issue #8). Part A (payment methods and core payment components) is implemented.

Public entry point: `index.js`. Other modules import only from there.

| Export | Figma | Use |
| --- | --- | --- |
| `PaymentMethodSelector` + `usePaymentMethods` | C08 Payment Method Selection | Checkout step 2 (Module 4). `customOrder` shows the quotation-pending variant. |
| `BankTransferInstructions` | C08 Bank Transfer Instructions | Customer order page, data from `fetchBankTransferInstructions(orderRef)`. |
| `ReceiptUploadForm` | C08 Bank Transfer Receipt | Pass `onSubmit={(p) => submitPaymentProof(orderRef, p)}`. |
| `ProofReceivedNotice` | C08 Awaiting Verification | After a successful upload. |
| `PaymentStatusBadge`, `PaymentStatusPanel` | C08 payment status, A04/A05 payment columns | Payment status is always shown separately from order status. |
| `PaymentSettingsPanel` | A14 Payment Settings | Already wired into the owner Settings page. |

Connected now: `GET /payment-methods`, `GET/PATCH /admin/settings/payments`.
Order-linked calls (`/orders/{ref}/payment`, `/payment/bank-transfer`, `/payment-proofs`) are routes Module 4 adds on top of
the Module 7 backend services; see `project-docs/INTEGRATION_CONTRACTS.md`.

Rules: no card payments; uploading a receipt never shows the order as paid; money stays as decimal strings and is never
recalculated in the browser.

Part B (later): owner payment verification screens (A10), supplier and provider payments, expenses, refunds, costing.
