import { defineConfig, mergeConfig } from "vite";
import baseConfig from "./vite.config";
import path from "node:path";

/** Visual QA only; cannot produce a deployable build or change live authorization. */
export default defineConfig(async env => {
  if (env.command !== "serve") throw new Error("The isolated visual review config is development-only. Use the standard config for all builds.");
  const base = await (typeof baseConfig === "function" ? baseConfig(env) : baseConfig);
  const config = mergeConfig(base, {
    plugins: [{ name: "isolated-visual-review", transformIndexHtml: { order: "pre", handler: (html: string) => html.replace('src="/src/main.tsx"', 'src="/qa/main.tsx"') } }],
  });
  const prior = base.resolve?.alias ?? {};
  const aliases = Array.isArray(prior) ? prior : Object.entries(prior).map(([find, replacement]) => ({ find, replacement }));
  config.resolve = { ...config.resolve, alias: [
    { find: "@/store/AppStore", replacement: path.resolve("qa/store.tsx") },
    { find: "@/integrations/supabase/client", replacement: path.resolve("qa/supabase.js") },
    { find: "../supabase/client", replacement: path.resolve("qa/supabase.js") },
    ...aliases,
  ] };
  return config;
});
