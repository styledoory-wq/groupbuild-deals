-- GroupBuild migration preflight: run manually against each explicitly selected
-- source/destination database. No data changes, no personal data or secrets.
-- Compare output privately, never commit it to Git.
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '30s';

SELECT current_database() AS database_name,
       current_setting('server_version') AS postgres_version,
       pg_database_size(current_database()) AS database_bytes;

SELECT schemaname, relname AS table_name, n_live_tup AS estimated_rows,
       pg_total_relation_size(relid) AS total_bytes
FROM pg_stat_user_tables
WHERE schemaname IN ('public','auth','storage')
ORDER BY schemaname, relname;

SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced,
       (SELECT count(*) FROM pg_policy p WHERE p.polrelid = c.oid) AS policy_count
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
ORDER BY c.relname;

SELECT extname, extversion FROM pg_extension ORDER BY extname;

-- Actual bin counts and recorded size; verify with storage service inventory too.
SELECT b.id AS bucket, b.public AS is_public,
       count(o.id) AS object_count,
       coalesce(sum(CASE WHEN o.metadata->>'size' ~ '^[0-9]+$'
                         THEN (o.metadata->>'size')::numeric ELSE 0 END),0) AS recorded_bytes,
       count(o.id) FILTER (WHERE o.metadata->>'size' IS NULL
                          OR o.metadata->>'size' !~ '^[0-9]+$') AS unknown_size_count
FROM storage.buckets b LEFT JOIN storage.objects o ON o.bucket_id = b.id
GROUP BY b.id, b.public ORDER BY b.id;

SELECT count(*) AS auth_user_count FROM auth.users;
SELECT count(*) AS auth_identity_count FROM auth.identities;
-- Table estimates above are NOT a parity guarantee: obtain exact counts and
-- integrity checks on the actual snapshot for all business-critical tables.
ROLLBACK;
