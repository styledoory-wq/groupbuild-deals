# GroupBuild — finite release plan V1
Agreed 2026-12-11. Target: finish a stable, coherent commercial V1, not unlimited feature development.

## Scope freeze
Existing 129 route paths from GROUPBUILD_MASTER_AUDIT.md and existing features, plus 12 findings GB-01–12 from GROUPBUILD_STAGE2_AUDIT.md. No new features or brand redesign unless explicitly approved. New defects are logged in backlog; reopen a closed stage only for reproducible release-blocking security, data integrity, payment or core flow failures. Cosmetic enhancements and optional improvements are V1.1 backlog, not release blockers.

## Five sequential stages
1. Stability: resolve GB-01–05 and GB-12; verify authorization, pricing, referral rules, loading/error handling, payment sandbox; passing TypeScript, lint, unit tests and web/resident/supplier bundles. PR87 contains initial access fixes and CI. Server-side checks remain open.
2. Shared design: resolve GB-06–11; freeze one approved token palette, reusable components, icons, safe-area and navigation. Confirm mobile and desktop representative screens. No feature changes.
3. Residents/public: audit each existing route and its critical actions; approve and implement screen designs in bounded batches. Cover registration, search, category, offer, joining, project, profile. Mark each route once with evidence, aliases share evidence where applicable.
4. Supplier/admin/committee: same process for existing workflows; cover onboarding, offer editing, leads, deposits, account, administration and committee requests.
5. Release: run the master checklist, role-isolated browser/device smoke tests, payment sandbox, deployment verification and rollback plan. Accept documented nonblocking backlog. Tag V1 only after explicit release acceptance.

## Definition of done
For each issue: reproduced or verified, fix or explicit nonblocking disposition, regression evidence, PR and deployment status. For every stage: relevant checklist complete, no unresolved release blockers, evidence recorded. Do not rerun a closed audit merely to seek enhancements. CI is a necessary gate, not proof of backend security or device behavior. Do not merge application changes with missing or failing required checks. Never hide failures or disable checks simply to pass. If an inherited error blocks CI, isolate and fix it within current stage, or explicitly document and agree a bounded baseline policy.
