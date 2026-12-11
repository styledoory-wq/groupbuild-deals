# GroupBuild — Stage 2 static audit (2026-12-11)
Scope: targeted static review of main, not a comprehensive runtime or database security audit. No application changes in this commit.

| ID | Priority | Evidence | Required action |
|---|---|---|---|
| GB-01 | P0 verification | src/routes/SupplierRoutes.tsx: /supplier/deposits lacks RequireRole; SupplierDeposits.tsx:34–56 uses session and relies on RLS for deposits and profile names/phones; line 83 invokes confirm_deposit_received | Add role guard and verify RLS and RPC ownership with anonymous, resident, supplier A/B, admin test accounts. No data exposure established. |
| GB-02 | P0 verification | src/routes/guards.tsx:62, RequireAuth; src/lib/showcase.ts: URL query showcase=1 persists session and bypasses client guards | Restrict demo mode to dedicated builds/test data; verify server-side authorization and no production writes. Not evidence of server bypass. |
| GB-03 | P0 correctness | src/lib/offerPricing.ts:57–65 returns first tier before minimum participants; describeOffer:123–139 uses it; DealDetail.tsx:1189 separately shows base price before threshold | Define current vs future tier semantics with tests at 0, min−1, min, max and gaps. Verify all list/detail/share/payment consumers; do not blindly change shared helper. |
| GB-04 | P1 reliability | ResidentDashboard.tsx:96–135 ignores several Supabase response errors; 279–283 catches and only stops loading | Distinguish unavailable data from actual zero/empty, add retry and avoid presenting stale metrics as current. |
| GB-05 | P1 business correctness | ResidentDashboard.tsx:307–320 defaults reward to 100 and fail-opens referral card; Number(reward_amount) || 100 also replaces zero | Use verified program state and amount; handle disabled/zero/error explicitly. |
| GB-06 | P1 accessibility | index.html:5 maximum-scale=1.0,user-scalable=no | Remove zoom restriction and test text enlargement and keyboard. |
| GB-07 | P1 mobile UI | CategoriesList.tsx:175–193 mutates html/body/root and metadata; index.html:19 already black-translucent; MobileShell uses separate safe-area padding | Consolidate route shell policy, verify actual iOS Safari/PWA/native mode. Runtime cause of white strip not established. |
| GB-08 | P1 layout | DealDetail.tsx:1190 four-column cap creates orphan rows for 5+ tiers; deal-detail-premium.css:75 sticky dock and MobileShell overflow wrappers | Test 1–8 tiers, long amounts and scroll/keyboard; verify sticky dock does not cover last content. |
| GB-09 | P1 role navigation | MobileShell.tsx desktop notification link hardcoded /resident/notifications for signed-in users regardless of role | Role-specific notification destinations; test supplier-only app and admin. |
| GB-10 | P2 design | ResidentDashboard.tsx:399,440,809 hardcoded gradients; central design-tokens.css differs from approved master; DealDetail.tsx:996–1002 uses multiple accent palettes | Resolve semantic tokens and shared components before redesigning individual pages. |
| GB-11 | P2 icon mapping | premiumStageIcons.ts uses first matching regex, broad terms and generic fallback; explicit category ID mappings take precedence | Inventory catalog IDs/labels; check every asset exists and visually matches meaning; fallback not proof of unique icons. |
| GB-12 | P0 release gate | package.json has lint/test/build but no explicit typecheck or E2E script; .github/workflows/ci.yml not found at that exact path | Locate actual workflows; run and record lint, tests, typecheck, builds, browser tests; no claim CI absent. |

## Positive findings
- main.tsx mounts AppErrorBoundary.
- PremiumFloatingNav chooses a single active tab; BottomNav defines exact match for role home.
- useAdminAttention enables its query only for authenticated admin.
- PremiumCategoryTile implements image fallback.
- DealDetail has fail-closed fee checks; actual server settlement and payment flows still unverified.

## Next steps
1. Baseline build and test evidence; fix P0 access/pricing issues separately with regression tests.
2. Audit remaining route components and backend policies, payments and role-specific builds.
3. Approve design token baseline and build shared component library, then approve page mockups.
4. Run device/viewport tests and release gates from GROUPBUILD_MASTER_AUDIT.md.
All findings open; P0 verification is priority, not a confirmed breach. No live transactions, runtime checks, or DB changes performed.
