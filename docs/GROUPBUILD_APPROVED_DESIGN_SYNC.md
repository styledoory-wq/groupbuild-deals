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
