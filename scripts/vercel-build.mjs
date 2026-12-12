/**
 * Build command of the Vercel project (vercel.json): previews, and production
 * once it is switched on (PFM_PRODUCTION_READY=oui, docs/PRODUCTION.md § 2).
 *
 * A preview (one deployment per branch and pull request) uses a database
 * linked to the "Preview" environment alone, sits behind Vercel's Deployment
 * Protection, and creates its demo accounts with the project's own secret
 * password (PFM_DEMO_PASSWORD), never the public one written in the
 * repository. Steps: migrations, demo club (once, under a lock so two
 * previews built at the same time never create it twice), a check that the
 * database holds the demo only, then the build. Each preview has its own
 * database branch when the Neon integration is set up that way
 * (docs/APERCUS-VERCEL.md).
 *
 * Production: the same migrations and key steps, never the demo, and a
 * database that holds a demo organisation stops the build. Without
 * PFM_PRODUCTION_READY=oui, vercel.json skips production and this script
 * refuses it too. Any other environment stops here.
 */
import { spawnSync } from "node:child_process";
import pg from "pg";

const env = process.env.VERCEL_ENV;
// 12/12/2026 (docs/PRODUCTION.md § 2) : la production se construit seulement
// quand quelqu'un l'a allumée exprès (PFM_PRODUCTION_READY=oui, variable
// Production du projet). vercel.json saute déjà le build sans elle ; ce
// second verrou couvre un « Redeploy » lancé à la main depuis Vercel.
const production = env === "production" && process.env.PFM_PRODUCTION_READY === "oui";
if (env !== "preview" && !production) {
  console.error(
    env === "production"
      ? "vercel-build: production is switched off. Set PFM_PRODUCTION_READY=oui in the Production variables once docs/PRODUCTION.md § 2 is done."
      : `vercel-build: environment "${env ?? "none"}" is not set up, only previews and production are.`,
  );
  process.exit(1);
}
const required = production
  ? ["DATABASE_URL", "BETTER_AUTH_URL", "BETTER_AUTH_SECRET", "PFM_DATA_KEY", "CRON_SECRET"]
  : ["DATABASE_URL", "BETTER_AUTH_SECRET", "PFM_DATA_KEY", "PFM_DEMO_PASSWORD"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  // Toutes d'un coup : un build par variable oubliée coûte dix minutes chacun.
  console.error(`vercel-build: missing in the ${production ? "Production" : "Preview"} variables of the Vercel project: ${missing.join(", ")}.`);
  process.exit(1);
}
if (production) {
  // Jamais de démonstration ni de capture locale en production (docs/PRODUCTION.md § 3).
  const forbidden = ["PFM_DEMO_PASSWORD", "PFM_DEMO_SWITCH", "PFM_LOCAL_MAIL", "PFM_RATE_LIMIT_SCALE"].filter((name) => process.env[name]);
  if (forbidden.length) {
    console.error(`vercel-build: never set in Production: ${forbidden.join(", ")}. Remove them from the Production variables.`);
    process.exit(1);
  }
  if (!process.env.BETTER_AUTH_URL.startsWith("https://")) {
    console.error("vercel-build: BETTER_AUTH_URL must be the public https:// address of the site (secure cookies).");
    process.exit(1);
  }
  if (process.env.CRON_SECRET.length < 32) {
    console.error("vercel-build: CRON_SECRET must hold at least 32 characters (openssl rand -hex 32).");
    process.exit(1);
  }
}
// Security (06/11/2026), cloud: a database outside this machine is only ever
// reached encrypted (the same rule as src/lib/env.ts, which the site applies
// at run time). Stopping here gives a clear message instead of a broken site.
for (const name of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
  const value = process.env[name];
  if (!value) continue;
  const url = new URL(value),
    mode = url.searchParams.get("sslmode")?.toLowerCase(),
    local = ["", "localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.hostname.includes(".");
  if (!local && !["require", "verify-ca", "verify-full"].includes(mode ?? "")) {
    console.error(`vercel-build: ${name} must end with sslmode=require (or verify-full): the database is reached over the internet.`);
    process.exit(1);
  }
}
const host = production ? null : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
const childEnv = {
  ...process.env,
  // Migrations and the seed prefer a direct connection when the database offers one.
  DATABASE_URL: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || (host ? "https://" + host : ""),
};
function run(command, args, env = childEnv) {
  const result = spawnSync(command, args, { stdio: "inherit", env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (production) {
  // La production ne reçoit jamais le club de démonstration. Une base qui en
  // contient un est celle des aperçus, reliée par erreur : on s'arrête avant
  // d'y migrer quoi que ce soit (une base neuve n'a pas encore la table).
  const guard = new pg.Client({ connectionString: childEnv.DATABASE_URL, connectionTimeoutMillis: 10000 });
  await guard.connect();
  try {
    const fresh = (await guard.query("SELECT to_regclass('organization') IS NULL AS fresh")).rows[0].fresh;
    const demo = fresh ? 0 : (await guard.query("SELECT count(*)::int AS n FROM organization WHERE is_demo")).rows[0].n;
    if (demo) {
      console.error(`vercel-build: the Production database holds ${demo} demo organisation(s): it is a preview database. Give production its own database (docs/PRODUCTION.md § 2).`);
      process.exit(1);
    }
  } finally {
    await guard.end();
  }
}

run("node", ["scripts/migrate.mjs"]);
// Étape 1 de docs/CHIFFREMENT-SANTE.md : une base dont des valeurs ont été
// chiffrées avec une clé absente (sauvegarde restaurée, variable effacée)
// s'arrête ici, avant qu'une écriture ne mélange deux clés.
run("npx", ["tsx", "scripts/data-key.ts", "check"]);
// Étape 2 : ce qui était encore chiffré avec l'ancienne clé (ou la clé
// précédente, pendant une rotation) passe à PFM_DATA_KEY. Reprenable.
run("npx", ["tsx", "scripts/data-key.ts", "rekey"]);

if (production) {
  run("npx", ["next", "build"], process.env);
  process.exit(0);
}

const lock = new pg.Client({ connectionString: childEnv.DATABASE_URL, connectionTimeoutMillis: 10000 });
await lock.connect();
try {
  await lock.query("BEGIN");
  await lock.query("SELECT pg_advisory_xact_lock(700002)");
  run("npx", ["tsx", "scripts/demo-seed.ts"]);
  await lock.query("COMMIT");
} finally {
  await lock.end();
}

// 13.1: a preview only ever holds the demo. A database with any other
// organisation (a real club typed in « to test », or a database meant for
// production linked by mistake) stops the deployment here.
const check = new pg.Client({ connectionString: childEnv.DATABASE_URL, connectionTimeoutMillis: 10000 });
await check.connect();
try {
  const others = (await check.query("SELECT name FROM organization WHERE NOT is_demo ORDER BY name LIMIT 5")).rows.map((r) => r.name);
  if (others.length) {
    console.error(
      `vercel-build: this preview database holds organisations that are not part of the demo (${others.join(", ")}). ` +
        "A preview never runs on real data: give it its own database (docs/APERCUS-VERCEL.md) or remove these organisations.",
    );
    process.exit(1);
  }
} finally {
  await check.end();
}

// The build gets the project's own variables: next.config.ts inlines the
// branch address itself when BETTER_AUTH_URL is not set (src/lib/preview.ts).
run("npx", ["next", "build"], process.env);
