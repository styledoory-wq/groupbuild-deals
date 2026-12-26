// Independent migration preview: build ONLY against the isolated destination.
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const TARGET_REF = "baxsyiwvnfusxfiqcutr";
const TARGET_URL = `https://${TARGET_REF}.supabase.co`;

export function stagingEnvironment(env) {
  const requested = env.GB_STAGING_SUPABASE_URL || TARGET_URL;
  if (requested !== TARGET_URL) {
    throw new Error("Refusing to build: unexpected migration database URL.");
  }
  const key = env.GB_STAGING_PUBLISHABLE_KEY || "";
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error("Use the staging project's modern publishable API key only.");
  }
  const result = { ...env };
  // Do not inherit old backend secrets or a native app build profile.
  for (const k of Object.keys(result)) {
    if (/^((VITE_)?SUPABASE_|GB_STAGING_|APP_PROFILE$)/.test(k)) delete result[k];
  }
  return {
    ...result,
    VITE_GB_INDEPENDENT_BACKEND: "true",
    VITE_APP_MODE: "web",
    VITE_SUPABASE_URL: TARGET_URL,
    VITE_SUPABASE_PROJECT_ID: TARGET_REF,
    VITE_SUPABASE_PUBLISHABLE_KEY: key,
    VITE_SUPABASE_ANON_KEY: key,
    SUPABASE_URL: TARGET_URL,
    SUPABASE_ANON_KEY: key,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const env = stagingEnvironment(process.env);
    // No publish, no native packaging, and no production sitemap prebuild.
    const result = spawnSync(process.execPath, [
      "node_modules/vite/bin/vite.js", "build",
      "--mode", "migration-staging", "--outDir", "dist-migration-staging",
    ], { env, stdio: "inherit" });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
