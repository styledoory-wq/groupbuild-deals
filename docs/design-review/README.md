# GroupBuild reference design — release review

Date: 2026-12-13 (Asia/Jerusalem). Branch: design/full-reference-upgrade. Base: 0af9e5147a8cdcba4a5b20403a67247bb501a64f, merged PR #104. This is an incremental change to the existing application. Main and the public deployment are not changed.

## Delivered

- Shared emerald/gold/ivory material system, warm cards, consistent controls, focus states and responsive navigation.
- New architectural entry heroes and shared workspace hero; resident savings/dashboard, supplier dashboard/onboarding and admin dashboard compositions.
- All three catalog journeys and all 301 current category IDs mapped to local realistic imagery, including nested rows, supplier category selection and admin catalog.
- Existing resident home, deals/detail, search, profile and project management; supplier public profile, registration, offers/editor, leads, analytics and account; admin list/table/KPI/settings surfaces updated.
- 103 image subjects with 103 mobile variants; 97 new and six retained. No runtime dependency on Lovable asset URLs for these images.

## Verification

| Check | Result |
| --- | --- |
| TypeScript app noEmit | Passed |
| Unit tests | 74 passed / 11 files |
| ESLint | 0 errors; 52 existing warnings (same as baseline) |
| Web build | Passed |
| Residents web bundle | Passed |
| Suppliers web bundle | Passed |
| Catalog image coverage + mobile variants | 301/301 IDs; all stage keys; file and budget assertions passed |
| Browser view checks | 70 recorded passes, widths 320 / 390 / 768 / 1280 |
| Browser offer editor | Empty-title validation stays on step 1; valid title advances to pricing; Back works |
| Final category picker | 320px: expand group, select kitchen service; chip/selection state updates, no page overflow or broken loaded images |
| Final admin catalog | 1280px: real thumbnail grid, no page overflow or broken loaded images |
| Normal application smoke | Original Supabase provider/guards: role chooser → resident landing → catalog → planning services; no QA entry, no horizontal overflow or broken loaded images |

The 70 view checks in visual-results.json cover home, categories, planning stages, kitchen children, search, deals, detail, supplier profile, resident profile/project, supplier workspace/onboarding/offers/editor/leads/analytics/account and core admin pages. Additional final checks cover the image picker and admin grid changes. Screenshots are actual browser renders using isolated demonstration fixtures.

The local sitemap prebuild completed through the installed tsx loader because this execution environment disallows the tsx CLI IPC pipe. Vite builds completed normally. The original production sitemap was restored byte-for-byte and is not part of the change. Existing >500 KB chunk warnings remain. These are web/Capacitor bundles, not Xcode/Android device or store submission tests.

## Data and behavior boundaries

No production accounts, messages, orders, leads, projects, fees, payments or database rows were created/edited/deleted. No migrations, RLS policies, route guards, store, hooks, Supabase integration or payment logic are changed. A TypeScript AST comparison across the 95 edited existing source files found the 1040 Supabase query/call expressions unchanged. Fees/payment screen edits are presentation only.

The separate serve-only vite.review.config.ts aliases the data provider to read-only in-memory fixtures. It rejects build mode and every mutation/function invocation/storage write. Normal builds use src/main.tsx, the original data provider and original guards. Fixture modules are not shipped in the production bundle. Authentication and actual payment transactions are not end-to-end tested or changed. Protected screens are tested with isolated fixtures.

## Review

Review the owner-only running preview and the draft GitHub pull request. Do not merge or promote to the public groupbuild.co.il deployment before consolidated owner approval.

![Mobile category journey](mobile-catalog.jpg)
![Kitchen subcategories](mobile-subcategories.jpg)
![Supplier mobile](mobile-supplier.jpg)
![Supplier desktop](desktop-supplier.jpg)
![Admin catalog desktop](desktop-admin-catalog.jpg)
