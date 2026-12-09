-- Bind analytics writes to the caller while retaining anonymous tracking.
-- Anonymous visitors may only record NULL user_id; authenticated users
-- may only record their own user_id.
ALTER POLICY "Anyone can log searches" ON public.search_queries
  WITH CHECK (user_id IS NOT DISTINCT FROM (SELECT auth.uid()));

ALTER POLICY "Anyone can insert analytics events" ON public.supplier_analytics_events
  WITH CHECK (user_id IS NOT DISTINCT FROM (SELECT auth.uid()));

-- This private bucket currently has no objects or project references.
-- Restrict object discovery and downloads to administrators; future
-- public project imagery needs a deliberately scoped read policy.
ALTER POLICY "project-images public read" ON storage.objects
  TO authenticated
  USING (bucket_id = 'project-images' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
