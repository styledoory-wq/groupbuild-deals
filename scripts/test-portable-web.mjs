import assert from "node:assert/strict";
import { validateReleaseEnv } from "./build-portable-web.mjs";
const stage = "baxsyiwvnfusxfiqcutr";
const prod = "jelgyosxolwngdiykswr";
const jwt = (ref, role = "anon") => "test." + Buffer.from(JSON.stringify({ ref, role })).toString("base64url") + ".test";
const env = (ref, role = "anon") => ({
  VITE_SUPABASE_URL: "https://" + ref + ".supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: jwt(ref, role),
});
assert.equal(validateReleaseEnv("staging", env(stage)).ref, stage);
assert.throws(() => validateReleaseEnv("staging", env(prod)), /does not match/);
assert.throws(() => validateReleaseEnv("staging", {}), /does not match/);
assert.throws(() => validateReleaseEnv("staging", env(stage, "service_role")), /not an anon/);
assert.throws(() => validateReleaseEnv("staging", { ...env(stage), VITE_SUPABASE_PUBLISHABLE_KEY: jwt(prod) }), /not an anon/);
assert.throws(() => validateReleaseEnv("staging", { ...env(stage), VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_test" }), /Never use/);
assert.throws(() => validateReleaseEnv("production", env(prod)), /requires/);
assert.throws(() => validateReleaseEnv("production", { ...env(stage), GROUPBUILD_ALLOW_PRODUCTION_BUILD: "1", GROUPBUILD_PRODUCTION_PROJECT_REF: stage }), /must never/);
assert.equal(validateReleaseEnv("production", { ...env(prod), GROUPBUILD_ALLOW_PRODUCTION_BUILD: "1" }).ref, prod);
assert.throws(() => validateReleaseEnv("preview", env(stage)), /Specify/);
console.log("10 portable release configuration checks passed");
