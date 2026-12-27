import { appendFile, cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { stockTestEnvironment } from "../stock-browser/environment";

// Next compiles NODE_ENV to development/production. Do not weaken the real
// application's D-91 boundary to accommodate local browser tests. Only the
// generated test copy replaces dbPublic's connection factory with the existing
// strict loopback TEST parser; SQL, role verification, RLS and routes are real.
if (process.env.NODE_ENV !== "test") throw new Error("Search browser server is test-only");
// D-218: validate before copying/starting anything. No hosted destinations or
// ambient PG* defaults; only the selected disposable TEST database is eligible.
const publicTarget = stockTestEnvironment().DATABASE_URL_PUBLIC;
const port = process.env.PORT || "3500";
if (!/^\d+$/.test(port) || Number(port) < 1024 || Number(port) > 65535)
  throw new Error("Invalid public fixture port");
const root = process.cwd();
const out = path.join(root, "generated-artifacts/next-search");
await mkdir(out, { recursive: true });
for (const name of ["src", "public", "content", "data"])
  await rm(path.join(out, name), { recursive: true, force: true });
for (const name of ["src", "public", "content", "data", "package.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs"])
  await cp(path.join(root, name), path.join(out, name), { recursive: true });
// The copy is outside the root .gitignore rules, so Tailwind would scan its binary
// .next cache and can turn random bytes into invalid CSS. Exclude the cache.
await appendFile(path.join(out, "src/app/globals.css"), '\n@source not "../../.next";\n');
await writeFile(path.join(out, "src/db/public.ts"), `
import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { connectDatabase } from "./connect";
import { verifyRuntimeRole } from "./verified-sql";
import { runtimeOptions } from "./runtime-client";
const create = () => drizzle(verifyRuntimeRole(
  connectDatabase("DATABASE_URL_TEST", runtimeOptions, ${JSON.stringify(publicTarget)}),
  "DATABASE_URL_PUBLIC"
), { schema });
let db: ReturnType<typeof create> | undefined;
export const dbPublic = new Proxy({} as ReturnType<typeof create>, {
  get(_target, key) {
    db ??= create();
    const value = Reflect.get(db, key);
    return typeof value === "function" && key !== "$client" ? value.bind(db) : value;
  }
});
`);
// Do not pass workspace credentials to the copied app, even on accidental
// navigation to private routes. The only database target is hardcoded loopback.
const env = { ...process.env };
for (const key of Object.keys(env))
  if (/^(DATABASE_URL|PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|SESSION_SECRET|NODE_ENV|ANTHROPIC_|LLM_MODEL|API_NINJAS_|SEC_USER_AGENT|S3_|REVALIDATE_SECRET)/.test(key))
    delete env[key];
Object.assign(env, {
  // Fixtures and EX-A are explicitly synthetic; do not hide them with live mode.
  SITE_MODE: "preview",
  SITE_URL: `http://127.0.0.1:${port}`,
  // Public demo content is hidden on every deployment; only this loopback fixture opts in.
  PUBLIC_DEMO_FIXTURES: "1",
  HOSTNAME: "127.0.0.1",
  NEXT_PUBLIC_SUPABASE_URL: "https://auth.fixture.test",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "synthetic-test-key",
});
function run(script: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { cwd: out, env, stdio: "inherit" });
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => child.kill(signal));
    child.once("error", reject);
    child.once("exit", code => code === 0 ? resolve() : reject(new Error(`Search fixture server exited ${code}`)));
  });
}
if (process.env.PLAYWRIGHT_FIXTURE_MODE === "development") {
  // UX-5 §13.3 checks explicitly target a dev server. Connection replacement
  // remains confined to this generated copy, including in development mode.
  await run(path.join(root, "node_modules/next/dist/bin/next"), ["dev", "-H", "0.0.0.0", "-p", port]);
} else {
await run(path.join(root, "node_modules/next/dist/bin/next"), ["build"]);
// Match this repository's production/browser runner (pnpm start), including
// its bind address. Packaging/relocation is a separate deployment check.
await run(path.join(root, "node_modules/next/dist/bin/next"), ["start", "-H", "0.0.0.0", "-p", port]);
}
