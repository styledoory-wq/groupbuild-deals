# GroupBuild portable web hosting — release candidate

Authoritative source: styledoory-wq/groupbuild-deals; work remains on sync/approved-design-catalog-20261228, draft PR #108. Preserve the original domain, SEO URLs, resident/supplier landing paths, and native app identities.

## Verified 2026-12-28

- Latest prior release-candidate GitHub workflows: six completed successfully (42c79753436eacaec440efac6b1e5069bc6647c6).
- Lovable original published code remains bf02dc7; Lovable agent reports out of credits. No inference that publish itself necessarily charges credits.
- Production read-only inventory: 27 auth users, 32 auth identities, 26 profiles, 16 suppliers, 18 deals, 332 categories, 2 shared-project data rows, 8 storage buckets and 245 objects (171,369,160 bytes). Only counts and sizes retrieved. No customer data was copied.
- Isolated staging has 332 categories, 11 regions, 60 cities, 5 buckets, no actual customer accounts, suppliers or storage objects. The restored schema is not a production backup.
- A 2026-12-28 original database snapshot was previously observed in Lovable (07:38 Israel). Full restore coverage for auth, storage binary objects, and service secrets has not been verified; do not assume a DB snapshot contains every uploaded file.
- Independent staging web build succeeded with the actual stage anon key and explicit project URL, 94 generated guide pages, about 19 MB. The original database project reference is absent from the JS bundle. The stage output is excluded from search and does not register a service worker. Some existing JS chunks are large; browser/device performance still needs measurement.

## Build without Lovable

Install Node 22 and run npm ci. No provider tokens needed to compile the SPA. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY explicitly in the build environment (browser-safe publishable/anon key only, never service role). Run:

- node scripts/build-portable-web.mjs --target staging
- node scripts/test-portable-web.mjs
- Production build: node scripts/build-portable-web.mjs --target production with GROUPBUILD_ALLOW_PRODUCTION_BUILD=1 only after release gates. Optional GROUPBUILD_PRODUCTION_PROJECT_REF permits a reviewed new backend reference after migration; the staging reference is rejected.

Staging and production output directories are separate. The committed Netlify configuration routes deploy previews/branch deployments to staging and refuses a mismatched backend. Set per-context environment values through provider settings, never commit service secrets. Build output includes SPA fallback and cache headers; test direct links and refresh on the chosen host. Stage noindex/robots rules are not authentication; use a private or access-controlled test deployment.

## Transfer order

1. Verify a complete original backup/recovery plan: actual SQL/data and auth identities (including password hashes securely if supported), all storage binary objects and metadata, provider auth/OAuth settings including exact redirects, SMTP/email/push configuration, Edge Functions and their secrets, scheduled jobs and payment/webhook configuration. Inventory only; export credentials through authorized secret channels, never the repo. Keep old service available during transfer.
2. Prepare and validate independent hosting first. Maintain the current API backend initially if the owner has continued access and the terms/cost permit. That decouples the web host from a high-risk simultaneous auth/database migration. No DNS change yet.
3. Test private staging: sign in or create synthetic users, onboarding, project data, permissions, supplies/requests, document uploads, mobile/desktop deep links. Real email, push, OAuth and payments require non-production settings or explicit bounded testing. Do not charge real cards or send real notifications in staging.
4. Before production deployment verify database candidates and recovery, old native client compatibility and any locally-only project edits, fresh CI, domain redirect/SSL and current host billing/access. Do not merge the draft PR or automatically apply review SQL before approved release. Production data and domain remain unchanged during staging tests.
5. Switch the public domain only once new hosting, original backend compatibility, HTTPS/canonical URLs, login callbacks, email links, file access and rollback/recovery are verified. Keep data source single and avoid dual-write. Do not cancel original service before successful verified migration.

No commitment to zero ongoing cost: storage, email, database, domain renewal and usage limits depend on the chosen provider. Do not enable a paid plan without owner approval.
