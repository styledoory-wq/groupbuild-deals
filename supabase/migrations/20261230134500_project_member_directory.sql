-- Only current co-members may see the minimal project directory.
-- Keep privileged implementations outside the API-exposed public schema.
CREATE SCHEMA IF NOT EXISTS groupbuild_private;
REVOKE ALL ON SCHEMA groupbuild_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA groupbuild_private TO authenticated;

CREATE OR REPLACE FUNCTION groupbuild_private.project_member_directory(p_project_id uuid)
RETURNS TABLE (id uuid, project_id uuid, user_id uuid, role public.user_project_role, joined_at timestamptz, full_name text, email text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT m.id, m.project_id, m.user_id, m.role, m.joined_at,
    NULLIF(btrim(p.full_name), ''),
    CASE WHEN m.user_id = auth.uid() THEN p.email ELSE NULL END,
    CASE WHEN p.avatar_url LIKE 'https://%' OR split_part(p.avatar_url, '/', 1) = m.user_id::text
      THEN p.avatar_url ELSE NULL END
  FROM public.user_project_members AS m
  LEFT JOIN public.profiles AS p ON p.id = m.user_id AND NOT COALESCE(p.is_deleted, false)
  WHERE m.project_id = p_project_id
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.user_project_members AS caller
      WHERE caller.project_id = p_project_id AND caller.user_id = auth.uid()
    )
  ORDER BY m.joined_at, m.id;
$$;
REVOKE ALL ON FUNCTION groupbuild_private.project_member_directory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION groupbuild_private.project_member_directory(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_project_member_directory(p_project_id uuid)
RETURNS TABLE (id uuid, project_id uuid, user_id uuid, role public.user_project_role, joined_at timestamptz, full_name text, email text, avatar_url text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT * FROM groupbuild_private.project_member_directory(p_project_id);
$$;
REVOKE ALL ON FUNCTION public.get_project_member_directory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_member_directory(uuid) TO authenticated;

-- Private avatar bucket: only current profile image, not the member's old files.
CREATE OR REPLACE FUNCTION groupbuild_private.can_read_project_avatar(p_path text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles AS p
    JOIN public.user_project_members AS m ON m.user_id = p.id
    JOIN public.user_project_members AS caller ON caller.project_id = m.project_id AND caller.user_id = auth.uid()
    WHERE NOT COALESCE(p.is_deleted, false)
      AND p.avatar_url = p_path
      AND split_part(p_path, '/', 1) = p.id::text
  );
$$;
REVOKE ALL ON FUNCTION groupbuild_private.can_read_project_avatar(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION groupbuild_private.can_read_project_avatar(text) TO authenticated;

DROP POLICY IF EXISTS "Project members can read current avatars" ON storage.objects;
CREATE POLICY "Project members can read current avatars" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND groupbuild_private.can_read_project_avatar(name));
