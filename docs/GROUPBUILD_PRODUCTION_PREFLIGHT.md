# GroupBuild — production preflight, 2026-12-28
Owner approved the photo-first green/ivory landing direction for both independent URLs. Keep the design frozen.

## Verified remotely (read-only)
- Original Lovable project 6b860cbc-d9e9-429e-b2ee-0ed4e79df143 is published at original commit bf02dc7; agent status out_of_credits. Do not purchase credits or recreate the project.
- Original database reachable via Lovable query_database, NOT via Supabase management connector. It contains 27 auth users, 26 profiles, 16 suppliers, 332 categories, 18 deals, zero supplier referrals. Supplier status: 11 approved active, 4 inactive drafts, 1 pending active; all linked to user IDs. The staging database is NOT a replacement for this data.
- Original database already provides both admin_approve_supplier and accept_supplier_terms and both historical onboarding RPC signatures. The 11-argument onboarding contract still has server-side authorization, approval-state and duplicate-submission gaps despite the new client guards. The signup trigger must allowlist public registration roles. These are release blockers; do not assume UI changes repair backend permissions.
- Original data was only queried; no user records, tokens or personal data exported or modified. Lovable Cloud → Database → Manage → Backups shows a snapshot from 2026-12-28 05:38:30 UTC (07:38:30 Israel). A restore button is available. No restore was attempted on production; snapshot contents, external storage/config coverage and an independent restore rehearsal remain unverified.
- All six GitHub Actions workflows completed successfully for previous PR #108 head fb0d3c30: quality (includes typecheck, lint, Vitest, web/native web bundles and email-function tests), Cardcom, payment reservation, deposit uniqueness, push dispatch, referral notification. New changes require fresh checks.

## This iteration
- Frontend supplier-terms acceptance now requires explicit true from the database, not simply absence of an error. This prevents false success in the updated agreement dialog. The onboarding flow still logs non-blocking terms failures; consent recording and retry behavior needs QA before production.
- 89 local Vitest tests and app TypeScript passed.
- Restored the original supplier terms function in staging only using its existing committed 20260803175957 migration definition and checked owner acceptance, no-supplier rejection, anonymous function privilege, and rollback. Final staging user/supplier/profile counts remain zero.
- No changes to live original site, domain, billing, or production database. The preview remains design-only.

## Release gate
1. The daily original database snapshot exists. Verify restore coverage and recovery path for original auth, database, storage, and critical service configuration through Lovable Cloud (or authorized equivalent); never copy credentials into the repo.
2. Prepare and validate targeted production signup/onboarding security changes on staging, preserve older app compatibility, and test role isolation and approval without real notifications/payments. Admin approval's referral dependencies are still missing in staging.
3. Smoke-test real resident and supplier flows, including pending approval, consent recording, project data, search and responsive navigation. No production test accounts or charges without a bounded approved test plan.
4. Merge and deploy PR #108 only after gates are met; verify original URLs and keep rollback to bf02dc7 available. Do not switch the domain to staging.

## Staging SQL regression (synthetic transaction, rolls back)
```sql
DO $qa$
DECLARE u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); sid uuid; mail text:='qa-'||gen_random_uuid()::text||'@example.invalid';
BEGIN
  BEGIN
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) VALUES
      (u,mail,'{"user_type":"supplier"}','{}',now(),now()),
      (v,'qa-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"resident"}','{}',now(),now());
    PERFORM set_config('request.jwt.claim.sub',u::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'email',mail,'role','authenticated')::text,true);
    SELECT public.save_supplier_onboarding('QA Supplier',NULL,NULL,mail,NULL,'{}',false,'{}','{}',NULL,false) INTO sid;
    IF public.accept_supplier_terms('v4','{"qa":true}') IS NOT TRUE THEN RAISE EXCEPTION 'QA owner terms not accepted'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND accepted_terms_version='v4' AND accepted_terms_at IS NOT NULL AND NOT requires_reacceptance) THEN RAISE EXCEPTION 'QA terms state missing'; END IF;
    PERFORM set_config('request.jwt.claim.sub',v::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v,'role','authenticated')::text,true);
    IF public.accept_supplier_terms('v4','{}') IS DISTINCT FROM false THEN RAISE EXCEPTION 'QA nonowner received success'; END IF;
    IF has_function_privilege('anon','public.accept_supplier_terms(text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'QA anonymous execute'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END $qa$;
```

## Supplier compatibility and approval stage — 2026-12-28
- All six remote CI workflows also passed for c126ae589bfe89e7f1e920fa8afaf3b74cb212b5.
- Staging applied `scripts/sql/review_supplier_onboarding_release.sql` (review-only, outside auto-migrations). Explicit 11-argument onboarding plus distinct backwards-compatible 10-argument wrapper; owner and supplier-role checks, serialized save, validated submission, pending inactive, stable approved/rejected statuses, preserved existing active approved profile, one internal notification on completion; no email-based account claiming. Client writes cannot self-approve or alter approval/terms ownership fields. Existing production database is unchanged.
- `scripts/sql/test_supplier_onboarding_release.sql` passed: invalid admin signup, unlinked account ownership, draft, invalid completion, pending state, repeated completion, client-role self-approval denied, ordinary owner profile edit permitted, legacy profile update preserves approved status, resident denied, anonymous RPC denied. The temporary test grant and all fixtures roll back.
- Restored production's existing approval function in staging with its original referral helper definitions (`scripts/sql/staging_restore_supplier_approval.sql`), removing direct client grants to internal referral helpers. `scripts/sql/test_supplier_approval_release.sql` passed using actual authenticated SQL role: supplier denied admin action; admin approves and rejects; status persists; no-referral branch returns expected result; anonymous approval and direct authenticated reward grant are denied. No referral reward scenario or payment tested; dependencies for real reward processing remain incomplete.
- Staging final auth users/profiles/suppliers/referrals/credit transactions = 0. Security advisor still reports inherited RLS and SECURITY DEFINER warnings, not a clean bill of health.
- Supplier profile edit loads with explicit errors/retry rather than an unbounded spinner; no gallery/area/payment blank overwrite after a failed read; 11-arg edit explicitly uses _completed=false. Visibility toggle reserved for approved/active suppliers.
- Candidate currently deliberately leaves signup's arbitrary project_id unset; original resident signup offers an optional public project picker. Before production, validate legitimate project selection/membership using the existing project enrollment model so this security fix does not silently lose a user's choice. Older client compatibility is DB-contract tested only, not device-tested.
- Approval with actual referrals and external notification delivery, browser signup/auth on real devices, project selection, production backup recovery coverage, and full production privacy/permission parity remain open. Do not apply candidate automatically or deploy before these gates. No live data, DNS, or billing changes.

## Resident registration and project access stage — 2026-12-28
- Review-only candidate `scripts/sql/review_resident_project_release.sql` was applied after the supplier candidate on isolated staging. Valid active public-project selections are preserved; arbitrary or unavailable selections are rejected. OAuth onboarding cannot attach a second role. Private project membership cannot be self-assigned; invitations are checked for issuer membership/role, allowed roles, expiry and verified recipient where targeted. Reusable links stay reusable, matching existing UI. Project creation is serialized and resident/committee scoped.
- `scripts/sql/test_resident_project_release.sql` passed with synthetic authenticated-role fixtures and rollback. Anonymous access and invalid membership were rejected; valid signup/project selection, OAuth role, invitation and repeat acceptance were tested.
- Auth now retains an invitation return path, handles cross-role login, and recognizes the previous next parameter. OAuth onboarding requires explicit consent. Registration notification deduplication uses confirmed server-side user identity; actual external email delivery and consent persistence after email confirmation remain unverified. Resident profile load/save now surfaces failure and offers retry.
- Remaining release blocker: the inherited projectClient uses unscoped localStorage and can automatically upload a prior account's local project snapshot when a cloud row appears empty or a remote read fails. The ProjectManagement UI also needs a verified account-switch/realtime refresh contract. Do not publish this release until project cache isolation, migration and failure-path tests are complete. Preserve legacy local edits, never silently migrate an unowned cache.
- No changes to existing production records, live deployment, DNS or billing. Full browser/device acceptance, notification delivery, backup restore coverage and old app compatibility remain open.

## Shared project data — 2026-12-28
- Removed automatic upload of unowned browser storage. The dashboard and project workspace now read authorized cloud snapshots, keyed by account; private project selection is also account-scoped. Production no longer reads or writes the old global PM storage keys in the new client. Legacy cache is intentionally left untouched (including any local-only edits) rather than guessing its owner. Demo data stays in memory.
- Edits send only changed fields, never a whole stale snapshot. Project information, tasks/progress, stage selection, schedule, budget and total use verified server writes. Updates require membership editor role, current authenticated identity and matching updated_at revision; zero affected rows is a failure. Real-time row/membership changes and reconnect/focus invalidate the query. Viewers have read-only budget details; saving failures leave form open. Removed the misleading automatic-saved indicator; forms now require explicit save and confirm discard.
- Isolated SQL regression `scripts/sql/test_project_data_sync_release.sql` passed for owner update, stale revision rejection, viewer read/no write, unrelated account no read/write, and partner partial update protecting task data. Staging final users/project data/members all zero. Six new local tests cover account switch, legacy cache untouched, read failure, viewer denial, conflict and verified updates/summary; full 95-test suite passed before the final UI refinements.
- Original production was read only: 2 shared project data rows, both with actual data. No customer data values were exported. Release gate: verify both cloud records appear correctly to authorized users; determine whether unsynced device-only data exists and provide an owner-verified recovery process (never upload it automatically). Also verify compatibility/upgrade of earlier native clients still using the old whole-snapshot writer, which could otherwise bypass optimistic concurrency. Full two-device real-time/browser acceptance, auth/mail delivery, backup recovery and latest remote CI remain required.
- No production schema, data, domain, deployment or billing changed.
