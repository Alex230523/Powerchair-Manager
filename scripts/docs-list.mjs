/**
 * Prints every document of docs/ with its title (first line « # … »), in
 * place of a list kept by hand in docs/README.md: every branch that added
 * its line there put the others in conflict (06/12/2026). Run with
 * `npm run docs:list`, or `npm run docs:list -- evolutions` for one folder.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export function docTitle(path) {
  const first = readFileSync(path, "utf8").split("\n", 1)[0];
  return first.startsWith("# ") ? first.slice(2).trim() : null;
}

export function listDocs(dir = "docs") {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...listDocs(path));
    else if (name.endsWith(".md")) out.push({ path, title: docTitle(path) });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv[2];
  for (const d of listDocs(only ? join("docs", only) : "docs"))
    console.log(`${d.path}  ${d.title ?? "(sans titre)"}`);
}
