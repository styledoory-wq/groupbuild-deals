# Isolated visual review

Run `npm run dev -- --config vite.review.config.ts`. This uses the existing application screens, route guards and business calculations with a separate in-memory data provider. It never imports the production Supabase client. Every mutation, RPC that can write, function invocation and storage upload is rejected. The config refuses builds. Production, resident and supplier builds always use the unchanged standard Vite entry and real guards.

`catalog.json` and `stages.json` contain only public category taxonomy read on 2026-12-13. All people, projects, offers and metrics in this review are demonstration fixtures. `?showcase=1` also enables the repository's existing development-only showcase fixtures. No production accounts are needed for visual QA.

`visual-review.html` hosts the app in a real 390px/768px/1280px iframe viewport, so responsive media queries, fixed controls and overflow are tested at the selected width.
