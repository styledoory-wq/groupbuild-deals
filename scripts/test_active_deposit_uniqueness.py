"""Draft-only index tests; all synthetic writes target temporary tables.

Run: python3 scripts/test_active_deposit_uniqueness.py
Uses sandbox-managed PG* credentials and refuses non-loopback hosts.
"""
import os
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "scripts/sql/extend_active_deposit_uniqueness.sql"
INDEX = "uniq_active_deposit_per_user_deal"
USER = "00000000-0000-0000-0000-000000000001"
FIXTURE = """
CREATE TEMP TABLE deposit_index_fixture (
  user_id uuid NOT NULL, deal_id text NOT NULL,
  status public.deposit_status NOT NULL, is_deleted boolean
);
"""


def run_sql(sql):
    if os.environ.get("PGHOST") not in ("127.0.0.1", "localhost", "::1"):
        raise RuntimeError("Tests require the isolated loopback draft database")
    result = subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1"],
        input="BEGIN;\n" + sql + "\nROLLBACK;\n",
        text=True, capture_output=True, check=False,
    )
    if result.returncode:
        raise AssertionError(result.stderr + result.stdout)


class ActiveDepositUniquenessTests(unittest.TestCase):
    def with_catalog_index(self, body):
        run_sql(FIXTURE + """
DO $setup$
DECLARE predicate text;
BEGIN
  SELECT pg_get_expr(indpred, indrelid) INTO STRICT predicate FROM pg_index
    WHERE indexrelid='public.uniq_active_deposit_per_user_deal'::regclass;
  EXECUTE 'CREATE UNIQUE INDEX fixture_active_unique ON deposit_index_fixture '
    || '(user_id,deal_id) WHERE ' || predicate;
END $setup$;
""" + body)

    def test_applied_catalog(self):
        run_sql("""
DO $test$
DECLARE i record; predicate text; keys text[];
BEGIN
  SELECT * INTO STRICT i FROM pg_index
    WHERE indexrelid='public.uniq_active_deposit_per_user_deal'::regclass;
  IF NOT i.indisunique OR NOT i.indisvalid OR NOT i.indisready THEN
    RAISE EXCEPTION 'Expected a valid, ready unique index';
  END IF;
  SELECT array_agg(a.attname::text ORDER BY k.ordinality) INTO keys
    FROM unnest(i.indkey) WITH ORDINALITY k(attnum, ordinality)
    JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=k.attnum;
  IF keys IS DISTINCT FROM ARRAY['user_id','deal_id']::text[] THEN
    RAISE EXCEPTION 'Unexpected index keys: %',keys;
  END IF;
  predicate := pg_get_expr(i.indpred,i.indrelid);
  IF predicate NOT LIKE '%awaiting_confirmation%'
    OR predicate NOT LIKE '%pending%' OR predicate NOT LIKE '%paid%'
    OR predicate NOT LIKE '%COALESCE(is_deleted, false) = false%' THEN
    RAISE EXCEPTION 'Unexpected predicate: %',predicate;
  END IF;
  IF to_regclass('public.uniq_active_deposit_per_user_deal_v2') IS NOT NULL THEN
    RAISE EXCEPTION 'Replacement name remains';
  END IF;
END $test$;
""")

    def test_all_nine_active_status_pairs_rejected(self):
        self.with_catalog_index(f"""
DO $test$
DECLARE first_status text; second_status text; violated_index text;
BEGIN
  FOREACH first_status IN ARRAY ARRAY['pending','paid','awaiting_confirmation'] LOOP
    FOREACH second_status IN ARRAY ARRAY['pending','paid','awaiting_confirmation'] LOOP
      TRUNCATE deposit_index_fixture;
      INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',first_status::public.deposit_status,false);
      BEGIN
        INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',second_status::public.deposit_status,false);
        RAISE EXCEPTION 'Duplicate accepted: % / %',first_status,second_status;
      EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS violated_index = CONSTRAINT_NAME;
        IF violated_index <> 'fixture_active_unique' THEN
          RAISE EXCEPTION 'Wrong rejecting index: %',violated_index;
        END IF;
      END;
    END LOOP;
  END LOOP;
END $test$;
""")

    def test_all_four_terminal_statuses_allowed(self):
        self.with_catalog_index(f"""
DO $test$
DECLARE terminal text;
BEGIN
  FOREACH terminal IN ARRAY ARRAY['failed','cancelled','refunded','expired'] LOOP
    TRUNCATE deposit_index_fixture;
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','pending',false);
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',terminal::public.deposit_status,false);
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',terminal::public.deposit_status,false);
    IF (SELECT count(*) FROM deposit_index_fixture) <> 3 THEN
      RAISE EXCEPTION 'Terminal duplicates not retained: %',terminal;
    END IF;
  END LOOP;
END $test$;
""")

    def test_deleted_excluded_and_null_treated_as_false(self):
        self.with_catalog_index(f"""
DO $test$
DECLARE active text;
BEGIN
  FOREACH active IN ARRAY ARRAY['pending','paid','awaiting_confirmation'] LOOP
    TRUNCATE deposit_index_fixture;
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',active::public.deposit_status,NULL);
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',active::public.deposit_status,true);
    INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',active::public.deposit_status,true);
    BEGIN
      INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture',active::public.deposit_status,false);
      RAISE EXCEPTION 'NULL is_deleted not protected for %',active;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END LOOP;
END $test$;
""")

    def test_distinct_user_or_deal_allowed(self):
        self.with_catalog_index(f"""
INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','pending',false);
INSERT INTO deposit_index_fixture VALUES ('{USER}','other','awaiting_confirmation',false);
INSERT INTO deposit_index_fixture VALUES ('00000000-0000-0000-0000-000000000002','fixture','paid',false);
DO $test$ BEGIN
  IF (SELECT count(*) FROM deposit_index_fixture) <> 3 THEN
    RAISE EXCEPTION 'Different keys were not retained';
  END IF;
END $test$;
""")

    def test_terminal_to_active_update_rejected(self):
        self.with_catalog_index(f"""
INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','pending',false);
INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','failed',false);
DO $test$ BEGIN
  BEGIN
    UPDATE deposit_index_fixture SET status='awaiting_confirmation' WHERE status='failed';
    RAISE EXCEPTION 'Conflicting active update accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF (SELECT count(*) FROM deposit_index_fixture WHERE status='failed') <> 1 THEN
    RAISE EXCEPTION 'Failed update did not roll back';
  END IF;
END $test$;
""")

    def test_atomic_swap_conflict_rollback_and_lock_timeout(self):
        # Exact migration redirected only to a temporary table/index namespace.
        migration = MIGRATION.read_text().replace("public.deposits", "pg_temp.deposit_index_fixture")
        migration = migration.replace("public.uniq_active_deposit_per_user_deal", "pg_temp.uniq_active_deposit_per_user_deal")
        run_sql(FIXTURE + f"""
CREATE UNIQUE INDEX {INDEX} ON deposit_index_fixture(user_id,deal_id)
  WHERE status IN ('pending','paid') AND COALESCE(is_deleted,false)=false;
INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','awaiting_confirmation',false);
INSERT INTO deposit_index_fixture VALUES ('{USER}','fixture','awaiting_confirmation',false);
DO $test$
DECLARE old_oid oid := 'pg_temp.{INDEX}'::regclass;
BEGIN
  BEGIN
    EXECUTE $migration_sql${migration}$migration_sql$;
    RAISE EXCEPTION 'Migration accepted conflicting rows';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF 'pg_temp.{INDEX}'::regclass::oid <> old_oid
    OR to_regclass('pg_temp.{INDEX}_v2') IS NOT NULL
    OR (SELECT count(*) FROM deposit_index_fixture) <> 2 THEN
    RAISE EXCEPTION 'Conflict did not preserve old index and rows';
  END IF;
END $test$;
-- Only synthetic temporary rows are removed for the successful-swap case.
TRUNCATE deposit_index_fixture;
{migration}
DO $test$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_index
    WHERE indexrelid='pg_temp.{INDEX}'::regclass AND indisunique AND indisvalid
      AND pg_get_expr(indpred,indrelid) LIKE '%awaiting_confirmation%')
    OR to_regclass('pg_temp.{INDEX}_v2') IS NOT NULL THEN
    RAISE EXCEPTION 'Successful swap did not retain compatible name';
  END IF;
  IF current_setting('lock_timeout') <> '5s' THEN
    RAISE EXCEPTION 'Expected bounded five-second lock timeout';
  END IF;
END $test$;
""")


if __name__ == "__main__":
    unittest.main(verbosity=2)
