import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SEALED_COLUMNS, SEALED_TEXT_COLUMNS } from "../src/domains/notifications/data-key-check";

/**
 * Chiffrement, étape 6 (docs/CHIFFREMENT-SANTE.md § 4.8) : une colonne chiffrée
 * ne se filtre ni ne se trie en SQL. Chaque valeur a son propre vecteur
 * d'initialisation : `WHERE support_needs = $1` ne trouverait jamais rien, sans
 * erreur, et `ORDER BY` trierait des chiffrés. Seul « vide ou pas » se teste
 * (`IS NULL`, `= ''`, `<> ''`), et la forme `left(col, n)` de key:check.
 *
 * La lecture est volontairement simple : on ne regarde que les requêtes qui
 * nomment la table de la colonne, après WHERE, ON, ORDER BY, GROUP BY ou
 * DISTINCT ON. Un faux positif se corrige en écrivant la requête autrement.
 */
const columns = [...SEALED_COLUMNS, ...SEALED_TEXT_COLUMNS].map((c) => ({ table: c.table, column: c.column }));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : files(path);
    return /\.(ts|tsx|mjs)$/.test(name) ? [path] : [];
  });
}
/**
 * Les chaînes d'un fichier qui ressemblent à du SQL. Un petit lecteur saute les
 * commentaires : une apostrophe française dans un commentaire ouvrirait sinon
 * une fausse chaîne.
 */
function queries(source: string) {
  const out: string[] = [];
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === "/" && source[i + 1] === "/") i = source.indexOf("\n", i) === -1 ? source.length : source.indexOf("\n", i);
    else if (ch === "/" && source[i + 1] === "*") i = source.indexOf("*/", i + 2) === -1 ? source.length : source.indexOf("*/", i + 2) + 1;
    else if (ch === "'" || ch === '"' || ch === "`") {
      let j = i + 1;
      while (j < source.length && source[j] !== ch) j += source[j] === "\\" ? 2 : 1;
      out.push(source.slice(i, j + 1));
      i = j;
    }
  }
  return out.filter((q) => /\b(SELECT|UPDATE|DELETE)\b/.test(q));
}
const ALLOWED = /^\s*(IS\s+(NOT\s+)?NULL|=\s*''|<>\s*''|IS\s+DISTINCT\s+FROM\s+'')/i;

/** Marque d'une comparaison voulue avec la valeur chiffrée relue juste avant (mise à jour optimiste). */
export const SAME_SEALED_VALUE = "/* valeur chiffrée relue */";

export function misuses(sql: string, table: string, column: string) {
  if (!new RegExp(`\\b${table}\\b`).test(sql) || sql.includes(SAME_SEALED_VALUE)) return [];
  // Une affectation (SET col = …, y compris après ON CONFLICT) n'est pas un filtre.
  sql = sql.replace(/\bSET\b[\s\S]*?(?=\bWHERE\b|\bRETURNING\b|$)/gi, " ");
  const found: string[] = [];
  const name = `(?:\\b\\w+\\.)?"?\\b${column}\\b"?`;
  // Filtres : après WHERE ou ON, la colonne suivie d'un opérateur de comparaison.
  for (const part of sql.split(/\b(?:WHERE|ON)\b/i).slice(1)) {
    for (const m of part.matchAll(new RegExp(`(?<!left\\()${name}(\\s*(?:=|<>|!=|<=|>=|<|>|~|\\bI?LIKE\\b|\\bIN\\b|\\bSIMILAR\\b)[^,)]*)`, "gi"))) {
      if (!ALLOWED.test(m[1])) found.push(`filtre sur ${column}`);
    }
  }
  // Tris et regroupements.
  for (const m of sql.matchAll(/\b(?:ORDER\s+BY|GROUP\s+BY|DISTINCT\s+ON)\b([\s\S]*?)(?:\bLIMIT\b|\bOFFSET\b|\bFOR\b|\bRETURNING\b|\)|$)/gi)) {
    if (new RegExp(name, "i").test(m[1])) found.push(`tri ou regroupement sur ${column}`);
  }
  return found;
}

describe("colonnes chiffrées et SQL (chiffrement, étape 6)", () => {
  it("repère un filtre ou un tri sur une colonne chiffrée", () => {
    expect(misuses("SELECT * FROM player_support_profile WHERE support_needs=$1", "player_support_profile", "support_needs")).toHaveLength(1);
    expect(misuses("SELECT * FROM player_support_profile p WHERE p.support_needs ILIKE $1", "player_support_profile", "support_needs")).toHaveLength(1);
    expect(misuses("SELECT * FROM tax_donor ORDER BY national_sealed LIMIT 5", "tax_donor", "national_sealed")).toHaveLength(1);
    expect(misuses("SELECT * FROM player_support_profile WHERE support_needs <> '' AND safety_notes IS NOT NULL", "player_support_profile", "support_needs")).toEqual([]);
    expect(misuses("UPDATE player_support_profile SET support_needs=$1 WHERE profile_id=$2", "player_support_profile", "support_needs")).toEqual([]);
    // Une autre table qui a une colonne du même nom n'est pas concernée.
    expect(misuses("SELECT * FROM task WHERE note=$1", "trip_care_done", "note")).toEqual([]);
  });

  it("aucune requête de l'application ne filtre ni ne trie une colonne chiffrée", () => {
    const problems: string[] = [];
    for (const file of [...files("src"), ...files("scripts")])
      for (const sql of queries(readFileSync(file, "utf8")))
        for (const c of columns) for (const p of misuses(sql, c.table, c.column)) problems.push(`${file} : ${p} (${c.table})`);
    expect(problems).toEqual([]);
  });
});
