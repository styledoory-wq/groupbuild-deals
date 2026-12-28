# GroupBuild — approved design integration (stage 1)

Source: existing GroupBuild React application, based on main bf02dc7; exact WebP artwork from the approved design preview version 31 (site source 9cb7854). Do not replace application code with the demo's static HTML or use demo records.

## Included
- 107 checked-in, byte-identical WebP images for 80 existing category IDs, 27 stage keys, the three project entry models and business hero. Other categories retain their existing source image. No category IDs or database rows change.
- Uniform nested catalog card grid, full stage/category headers, larger images. Separate residents and suppliers entry routes remain intact. Supplier entry introduces tools that link to existing protected routes only for signed-in suppliers.
- Resident dashboard project and budget cards derive values from the existing project summary; budget opens the existing project-management budget editor. Existing demand creation, savings, offers, favorites, project management and document routes remain; a short help toggle explains demand creation.
- All new imagery is lazy where the original tile was lazy. The aggregate catalog artwork guard is now 10 MB (all categories combined, not per page); the original 160 KB per-image cap is unchanged.

## Next stages (not included)
- Integrate the remaining approved guide content after editorial and technical review, with actual stage/service routing and SEO.
- Compare supplier onboarding, supplier dashboard and public business profile screen-by-screen. Do not replace real approval, lead or payment behavior with demo content.
- Verify production DB recovery and a separate backup; review the existing registration resilience PR #107 and migration preflight, then test in staging. No production deployment or database changes as part of this branch.
- Browser visual QA on 390/430 and desktop, actual authenticated QA with isolated fixtures, and a final release review before merging to main.

## Owner preference — landing pages (2026-12-28)
Yaakov especially liked the initial original resident and supplier landing pages. Treat their distinct original visual composition as the baseline: preserve separate /residents and /suppliers URLs, visual hierarchy, hero composition, branding and intuitive signup. Do not redesign or consolidate the public landings without explicit owner approval. Internal category/dashboard upgrades are not a mandate to redesign the landing pages.

## Stage 3 registration integration (2026-12-28)
- Combined QA PR #107 with design PR #108 without changing either landing in this stage. Auth signup/signin bounded waiting and duplicate submission guard; supplier dashboard routes to onboarding instead of silently creating a row; owner-only supplier resolution; no legacy email-based automatic claim. Existing unlinked suppliers must be reconciled by verified admin.
- Final Vitest 85/85 and development build passed. TypeScript app check passed. Local browser launch blocked by missing Chromium executable; actual browser/mobile QA is not claimed.
- Read-only staging check: ACTIVE_HEALTHY, 301 active categories, zero auth users/profiles/suppliers/cron jobs. 11-argument save_supplier_onboarding is available; admin_approve_supplier and accept_supplier_terms are absent. Do not merge to production until those contracts and production backup/restore are verified. No staging or production database mutation in this stage; no outbound email or referral credits triggered.

## Landing direction clarified by owner (2026-12-28)
Preserve the supplied photo-led landing reference: full-width scene, centered Hebrew heading "בונים ומשפצים. מתקדמים ביחד.", single search, equal card grid with the three approved 3D models, then group purchasing section. Use existing deep green / ivory / champagne palette, not the older blue. Supplier landing follows the same visual language with independent copy, CTA and URL. Preview uses only demonstration data; underlying original code retains actual routes and search.
