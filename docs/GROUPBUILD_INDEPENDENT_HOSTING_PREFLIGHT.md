# GroupBuild — independent hosting migration preflight

Status: preparation only. No production modification, no DNS changes, no live data export yet. This branch is not for merging until the migration is verified.

## Goal
Run a separate Supabase Free project and a static Vite deployment for the web app, using the existing code and both Capacitor variants. Do not delete or disconnect the source. Never pay or enable automatic billing without owner approval. Free-tier fit requires measuring the source; 500 MB database / 1 GB storage / inactivity pausing are constraints, not an availability guarantee. Existing domain and external provider costs are separate.

## Verified code dependencies
- `src/integrations/supabase/client.ts` uses Vite URL and publishable key. Configure the test target only; do not commit secret keys or SQL dumps.
- `src/integrations/lovable/index.ts` and `src/pages/Auth.tsx`: web OAuth uses Lovable's auth broker. Replace with direct Supabase OAuth in the isolated build, configure Google/Apple with correct redirects, and exercise native flows including `src/lib/nativeGoogleAuth.ts`.
- `supabase/migrations/20260701095846_088434c4-d0ac-4aa5-bf04-77b704a66530.sql`: notification dispatch contains a source-project URL. Review restored function definition and replace only in the destination, with target configuration. Verify all cron/webhook URLs and vault secrets. Do not execute historical jobs against live endpoints.
- Six functions use Lovable AI gateway: ai-enhance-deal, ai-supplier-description, budget-assistant, budget-planner, enhance-uploaded-image, generate-offer-ai. Disable/gate in staging or configure separately after permission; do not silently route to a paid provider.
- Review Cardcom, Resend, APNs, FCM, email hooks, payment and notification queues. Staging must not send real payments, refunds, push, or email.
- Both native apps have separate build profiles. Rebuild with target URL only after the website, auth and security gates pass; old released binaries may still use the old endpoint.

## Execution gates
1. Create a new, empty free Supabase project after organization selection. Never overwrite the existing projects. Keep staging isolated and verify active status. No secrets in Git or public logs.
2. Source is paused: wait for available credits or separately authorize a one-time top-up. Restore access and run `scripts/sql/groupbuild_migration_preflight.sql` privately on source. Measure actual DB/storage/egress and confirm free-tier headroom.
3. Export the Lovable database including user IDs and auth data; download storage objects separately (including private buckets with restricted access); inventory settings, extensions, provider credentials and functions. Encrypt and store backups outside public Git. Verify checksums and recoverability. Do not assume the historical migrations equal live schema.
4. Restore to isolated destination following the actual export format and official restore guidance. Do not run both a full schema restore and all historical migrations blindly. Recreate managed settings and storage policies. Keep all cron and outbound integrations disabled until reviewed. Copy file bytes and validate paths, metadata and access; update any persisted absolute source URLs safely.
5. Deploy test-only web preview; preserve existing production domain, URLs, and roles. Configure direct auth and authorized callback URLs. Verify RLS access (anonymous, residents/suppliers, admin), table parity by exact row counts and integrity, files, app flows, signup/login, password reset, notifications and payment sandbox. Check build, lint, typecheck and tests. Confirm source and destination are independent and no calls point back at production.
6. Stop if free quota or performance is unsuitable. No paid upgrade without consent. When all gates pass, prepare final delta sync and cutover with owner approval and rollback plan. Keep original database and original deploy until parity is confirmed; do not delete them as part of migration.

Official references:
- https://docs.lovable.dev/introduction/support-policy
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/pricing
- https://developers.cloudflare.com/pages/functions/pricing/
