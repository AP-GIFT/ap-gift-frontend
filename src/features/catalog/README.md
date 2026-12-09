# catalog: Product Catalog and Owner Overview

Owner: Member 2 (GitHub Issue #3). Not implemented yet.

Suggested layout once work starts:

```text
catalog/
  api/         calls to the backend through src/services/api.js
  components/  components used only by this module
  pages/       routed screens (register them in src/routes/router.jsx)
  hooks/
  utils/
```

Use shared UI from `src/components/ui` and tokens from `src/styles/tokens.css`. Do not import from another module's folder; move truly shared code to `src/components`, `src/hooks` or `src/utils` instead.
