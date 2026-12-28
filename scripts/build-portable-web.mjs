// Build an independent web deployment without silently inheriting production
// credentials from the Lovable checkout. Nothing here publishes the site.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGINAL_REF = "jelgyosxolwngdiykswr";
const STAGING_REF = "baxsyiwvnfusxfiqcutr";
const projectRoot = fileURLToPath(new URL("..", import.meta.url));

export function validateReleaseEnv(target, env) {
  if (!["staging", "production"].includes(target)) throw new Error("Specify --target staging or --target production.");
  const ref = target === "staging" ? STAGING_REF : (env.GROUPBUILD_PRODUCTION_PROJECT_REF || ORIGINAL_REF);
  if (!/^[a-z0-9]{20}$/.test(ref)) throw new Error("Invalid expected project reference.");
  if (target === "production" && env.GROUPBUILD_ALLOW_PRODUCTION_BUILD !== "1") throw new Error("Production build requires GROUPBUILD_ALLOW_PRODUCTION_BUILD=1.");
  if (target === "production" && ref === STAGING_REF) throw new Error("Staging must never be a production build.");
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (url !== `https://${ref}.supabase.co`) throw new Error("Backend URL not set explicitly or does not match the selected environment.");
  if (!key || key.startsWith("sb_secret_")) throw new Error("A browser publishable/anon key is required. Never use a secret key.");
  if (!key.startsWith("sb_publishable_")) {
    let payload;
    try { payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8")); } catch { throw new Error("Not a publishable or legacy anon key."); }
    if (payload.role !== "anon" || payload.ref !== ref) throw new Error("Legacy JWT is not an anon key for the selected project.");
  }
  return { ref, key, url };
}

function run(bin, args, env) {
  const r = spawnSync(bin, args, { cwd: projectRoot, env, stdio: "inherit" });
  if (r.error || r.status !== 0) throw new Error(`${bin} failed (${r.status ?? "no exit status"})`);
}
function visitHTML(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, file.name);
    if (file.isDirectory()) visitHTML(path);
    else if (file.name.endsWith(".html")) {
      const html = readFileSync(path, "utf8");
      writeFileSync(path, html.replace(/<\/head>/i, '<meta name="robots" content="noindex,nofollow,noarchive">\n</head>'));
    }
  }
}

export function main(args, env) {
  const target = args[0] === "--target" ? args[1] : undefined;
  const { ref, key, url } = validateReleaseEnv(target, env);
  const outDir = resolve(projectRoot, "dist-portable-" + target);
  const buildEnv = { ...env, VITE_APP_MODE: "web", VITE_RELEASE_CHANNEL: target,
    VITE_SUPABASE_PROJECT_ID: ref, VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: key, VITE_SUPABASE_ANON_KEY: key,
    SUPABASE_URL: url, SUPABASE_ANON_KEY: key };
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  // Do not rewrite source sitemap; generate it into the isolated output dir.
  run(npx, ["--no-install", "vite", "build", "--outDir", outDir, "--emptyOutDir"], buildEnv);
  if (!existsSync(join(outDir, "index.html"))) throw new Error("Expected web entry point missing.");
  const header = [
    "/*", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin",
    ...(target === "staging" ? ["  X-Robots-Tag: noindex, nofollow, noarchive", "  Cache-Control: no-store"] : []),
    "/index.html", "  Cache-Control: no-cache, must-revalidate",
    "/sw.js", "  Cache-Control: no-cache, must-revalidate",
    "/assets/*", "  Cache-Control: public, max-age=3600", "",
  ].join("\n");
  writeFileSync(join(outDir, "_headers"), header);
  // Existing files (including generated guide HTML) take precedence.
  writeFileSync(join(outDir, "_redirects"), "/* /index.html 200\n");
  if (target === "staging") {
    visitHTML(outDir);
    writeFileSync(join(outDir, "robots.txt"), "User-agent: *\nDisallow: /\n");
    rmSync(join(outDir, "sitemap.xml"), { force: true });
    rmSync(join(outDir, "sw.js"), { force: true });
  } else {
    // Generate production sitemap with explicitly validated backend vars.
    // The script's output can be redirected; do not mutate tracked source files.
    run(npx, ["--no-install", "tsx", "scripts/generate-sitemap.ts"], { ...buildEnv, GROUPBUILD_SITEMAP_OUTPUT: join(outDir, "sitemap.xml") });
  }
  writeFileSync(join(outDir, "release-info.json"), JSON.stringify({ channel: target, projectRef: ref, builtAt: new Date().toISOString() }, null, 2));
  console.log("Verified build output:", outDir);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2), process.env); }
  catch (err) { console.error(err.message); process.exitCode = 1; }
}
