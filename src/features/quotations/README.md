# quotations: Custom Quotations and Outsourced Jobs

Owner: Member 5 (GitHub Issue #6). Not implemented yet.

Suggested layout once work starts:

```text
quotations/
  api/         calls to the backend through src/services/api.js
  components/  components used only by this module
  pages/       routed screens (register them in src/routes/router.jsx)
  hooks/
  utils/
```

Use shared UI from `src/components/ui` and tokens from `src/styles/tokens.css`. Do not import from another module's folder; move truly shared code to `src/components`, `src/hooks` or `src/utils` instead.
