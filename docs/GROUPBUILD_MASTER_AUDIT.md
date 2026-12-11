# GroupBuild — master audit and release checklist

Baseline: 2026-12-11. Route inventory from main, not runtime verification. All items initially unchecked. Do not infer completion from previous merges.

## Release gates
- [ ] Freeze baseline commit; capture existing mobile and desktop screenshots.
- [ ] Approve master design tokens against the category-screen reference; keep page content and live data distinct from mockups.
- [ ] Run npm ci, npm run lint, npm run test, npm run build; add explicit TypeScript noEmit check and browser E2E coverage where missing.
- [ ] Verify resident, supplier, admin and public access boundaries; sandbox payment success/cancel; verify database authorization before release.
- [ ] Test loading, empty, error, offline, long Hebrew text, RTL, keyboard, safe areas and one active dock item at widths 320/390/430/768/1440; real iOS and Android tests required.
- [ ] Capture approved before/after evidence, verify deployment, retain rollback commit. Never merge failed or unverified application changes.

## Routes (one checkbox per unique path in each route file)

### Resident (26)
Source: src/routes/ResidentRoutes.tsx, blob 2ca41e20834e035adc94aaa600df20fa7dc5f269

- [ ] `/resident` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/projects` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/categories` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/categories/stages` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/categories/:categoryId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/project-management` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/project/join/:token` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/deals` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/deals/:dealId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/favorites` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/budget-planner` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/profile` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/profile/edit` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/delete-account` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/notifications` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/my-offers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/documents` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/deposits` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/credits` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/my-vouchers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/my-offers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/my-vouchers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/demand/new` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/demands` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/search` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/resident/privacy` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.

### Supplier (19)
Source: src/routes/SupplierRoutes.tsx, blob 63459c6ca63276153bae8b9725c796502086bc11

- [ ] `/supplier` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/onboarding` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/profile/edit` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/offers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/offers/new` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/offers/:dealId/edit` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/offers/:dealId/marketing` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/offers/:dealId/marketing-tools` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/marketing-templates-preview` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/leads` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/demand-inbox` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/reviews` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/scan` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/redemptions` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/revenue` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/analytics` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/account` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/deposits` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/delete-account` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.

### Public (43)
Source: src/routes/PublicRoutes.tsx, blob cfc181984c319ea61e0bd55f37dcb1eadc017bd4

- [ ] `/` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/home` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/welcome` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/site` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/landing` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/about` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/index` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/index.html` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/suppliers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/residents` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/auth` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/auth/native-callback` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/auth/supplier` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/auth/resident` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/onboarding` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/reset-password` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/thank-you` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/unsubscribe` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/terms/residents` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/terms/suppliers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/suppliers/:supplierId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/supplier/:slug` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/category/:slug` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/city/:citySlug/:categorySlug` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/categories` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/categories/:categoryId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/deals` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/deals/:dealId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/share/deal/:dealId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/r/*` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/b/*` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/browse` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/search` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/privacy` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/support` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/payment/success` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/payment/cancel` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/settings/notifications` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/marketing-templates-preview` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/marketing-mockups` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/committee` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/committee/request` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/committee/quote-request` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.

### Admin (41)
Source: src/routes/AdminRoutes.tsx, blob 14d57f700d82599d1a8c9c4dfe97ced732076951

- [ ] `/admin/login` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin-login` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/projects` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/suppliers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/suppliers/:supplierId` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/suppliers-mock` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/residents` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/categories` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/catalog` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/project-stages` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/deals` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/deposits` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/platform-fees` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/deal-fees` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/fee-revenue` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/offer-pricing-fixes` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/payment-settings` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/regions` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/users` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/settings` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/referrals` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/referral-settings` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/payments` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/control` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/notifications` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/support` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/suppliers/:supplierId/areas` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/suppliers/:supplierId/media` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/db-suppliers` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/stats` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/complaints` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/leads` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/supplier-trust` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/committee-requests` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/demand` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/demand/:id` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/message-templates` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/offers/new` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/admin/offers/:dealId/edit` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.
- [ ] `/design-system` — audit rendering, access, data, interactions, errors, responsive layout and visual parity.

### App fallback
- [ ] Unknown route / NotFound

## Priorities
P0: access controls, payments, data integrity, build and navigation failures. P1: core resident and supplier journeys, mobile safe area, missing icons, price tier rendering and performance. P2: design consistency, secondary pages and polish.

## Confirmed static finding
Shared src/styles/design-tokens.css uses #31594B / #192F28 and #E8E3DB while approved reference specifies #295B43 / #103D2E and #ECE4D6. Reconcile intentionally in a separate reviewed design-system change; do not globally replace functional status colors.

## Status protocol
For every screen record owner, priority, finding, approved reference, branch/PR, build/test evidence, screenshots and deployed verification. Status sequence: inventoried → audited → design approved → implemented → tested → deployed verified. Do not mark a screen complete without evidence.
