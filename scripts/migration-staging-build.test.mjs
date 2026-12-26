import test from "node:test";
import assert from "node:assert/strict";
import { stagingEnvironment } from "./migration-staging-build.mjs";

const fake = "sb_publishable_test_fixture_only";
test("requires a publishable key and refuses secret or legacy keys", () => {
  for (const key of ["", "sb_secret_test", "eyJ.fake.token"]) {
    assert.throws(() => stagingEnvironment({ GB_STAGING_PUBLISHABLE_KEY: key }));
  }
});
test("rejects a requested destination other than the isolated project", () => {
  assert.throws(() => stagingEnvironment({
    GB_STAGING_PUBLISHABLE_KEY: fake,
    GB_STAGING_SUPABASE_URL: "https://example.supabase.co",
  }));
});
test("deterministically overrides inherited app mode and database URL and removes backend secrets", () => {
  const env = stagingEnvironment({
    GB_STAGING_PUBLISHABLE_KEY: fake,
    VITE_SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "never-copy-this",
    VITE_SUPABASE_ANON_KEY: "legacy",
    VITE_APP_MODE: "suppliers",
    APP_PROFILE: "suppliers",
  });
  assert.equal(env.VITE_SUPABASE_URL, "https://baxsyiwvnfusxfiqcutr.supabase.co");
  assert.equal(env.SUPABASE_URL, env.VITE_SUPABASE_URL);
  assert.equal(env.VITE_APP_MODE, "web");
  assert.equal(env.VITE_GB_INDEPENDENT_BACKEND, "true");
  assert.equal(env.VITE_SUPABASE_PUBLISHABLE_KEY, fake);
  assert.equal(env.VITE_SUPABASE_ANON_KEY, fake);
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, undefined);
  assert.equal(env.APP_PROFILE, undefined);
  assert.equal(env.GB_STAGING_PUBLISHABLE_KEY, undefined);
});
