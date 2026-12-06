import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";

/**
 * 12/11/2026: a migration once committed is never rewritten. The databases
 * that applied it (the previews, later production) keep its checksum, and
 * scripts/migrate.mjs refuses a changed text: the deployment stops. This
 * records the checksum of each new migration; it never changes one already
 * there (tests/migrations-frozen.test.ts checks them).
 *
 * 06/12/2026: one file per migration in db/checksums/ (it was one JSON file):
 * two branches that each added a migration both wrote the end of that file,
 * and the second to merge was always in conflict.
 */
export const checksumDir = "db/checksums";
mkdirSync(checksumDir, { recursive: true });
let added = 0;
for (const name of readdirSync("db/migrations").filter((n) => n.endsWith(".sql")).sort()) {
  const file = `${checksumDir}/${name}.sha256`;
  if (existsSync(file)) continue;
  writeFileSync(file, createHash("sha256").update(readFileSync("db/migrations/" + name, "utf8")).digest("hex") + "\n");
  added++;
}
console.log(`${added} migration(s) added to ${checksumDir}`);
