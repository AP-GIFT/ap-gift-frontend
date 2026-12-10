# accounts: Accounts, Security and Platform

Owner: Member 1 (GitHub Issue #2). Implemented in Module 1.

```text
accounts/
  api/         authApi (login, register, refresh, logout, password reset), accountApi (/me, sessions,
               phone verification, addresses), businessApi (public info, owner settings, policies, logo),
               backupApi (owner backups)
  components/  PageHeader, ProfileForm, ChangePasswordForm, SessionsList, AddressForm,
               BusinessProfileForm, PoliciesManager, DevDeliveryNotice
  constants/   Sri Lankan districts
  hooks/       useBusinessInfo (cached public business info; invalidateBusinessInfo after owner edits)
  layouts/     AccountLayout (C16 side navigation)
  pages/       C12-C16 customer screens, A01 owner login, A14 settings, A15 backups
  utils/       API error helpers, safe return-path helper
```

Auth state lives in `src/context/AuthProvider.jsx` (shared), used through `src/hooks/useAuth.js`.

Rules kept by this module:

- No token is ever stored in localStorage or sessionStorage. The refresh token is an HttpOnly cookie.
- Verification codes and reset links are delivered by backend providers. In development the backend logs them
  (`DevDeliveryNotice` explains this); the frontend never shows or fakes a code.
- All eight modules are connected; screens show real API data and honest empty or unavailable states, never mock data.
