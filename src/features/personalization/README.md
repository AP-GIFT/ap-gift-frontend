# personalization: Cart and Gift Personalization (Module 3)

Owner: Member 3 (GitHub Issue #4). Implemented 2026-12-09.

```text
personalization/
  index.js     registers the product page slots (AddToCartPanel, CustomizationSlot) in catalog/slots.js
  api/         cartApi.js: cart, gift box, special request, bulk inquiry and design endpoints
  context/     CartProvider (wraps CustomerLayout) and useCart(); merges the guest cart once after login
  components/  cart, gift box, customization inputs, private image, design version history
  pages/       /cart, /gift-box(/personalize|/review|/special-request), /bulk-inquiry, /checkout,
               /account/designs, /account/designs/:id
  owner/       OwnerDesignPanel (reusable for A09 in Module 4), /owner/designs, /owner/designs/:id
  utils/       money formatting (unknown price is never shown as 0), status labels, customization presets
```

- The guest cart lives in an HttpOnly cookie; the frontend never sees the token.
- Private files (reference images, design proofs) load through `PrivateImage` with the user's credentials.
- `/checkout` only shows the checkout draft. Order submission belongs to Module 4.
