/**
 * Clé des données sensibles (docs/CHIFFREMENT-SANTE.md).
 *
 *   npm run key:new     affiche une nouvelle clé et son empreinte (rien n'est écrit)
 *   npm run key:check   vérifie que la clé posée lit cette base, et compte les valeurs par clé
 *                       (`-- --strict` : échoue aussi s'il reste du clair ou l'ancien format ; la CI
 *                       le lance après la démo, étape 6)
 *   npm run key:rekey   rechiffre avec PFM_DATA_KEY ce qui ne l'est pas encore (reprenable)
 *
 * La clé ne s'écrit jamais dans un fichier suivi par Git ni dans un journal :
 * `key:new` l'affiche une fois, à recopier dans `.env.local` ou chez l'hébergeur.
 */
import { randomBytes } from "node:crypto";
import { Client } from "pg";
import { dataKeyFingerprint } from "../src/domains/notifications/crypto";
import {
  checkDataKeys,
  rekey,
} from "../src/domains/notifications/data-key-check";

const counts = (c: Record<string, number>) =>
  Object.entries(c)
    .map(([k, n]) => `${k} : ${n}`)
    .join(", ") || "aucune";

async function withDatabase(run: (client: Client) => Promise<void>) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

const command = process.argv[2];
if (command === "new") {
  const key = randomBytes(32);
  console.log("PFM_DATA_KEY=" + key.toString("base64"));
  console.log(
    "Empreinte : " +
      dataKeyFingerprint(key) +
      " (à noter avec la copie de secours ; elle ne révèle rien de la clé)",
  );
} else if (command === "check") {
  await withDatabase(async (client) => {
    const report = await checkDataKeys((sql) => client.query(sql));
    console.log(
      `Clé des données : ${report.current ?? "non posée"}${report.previous ? `, ancienne ${report.previous}` : ""}. Valeurs par clé : ${counts(report.counts)}.`,
    );
    if (!report.current) {
      console.error(
        "PFM_DATA_KEY n'est pas posée : rien de sensible ne peut s'écrire. Créez-la avec npm run key:new.",
      );
      process.exitCode = 1;
    }
    // Étape 5 : la rotation est finie quand plus rien n'est sous l'ancienne clé.
    if (report.previous && !report.counts[report.previous])
      console.log(
        "Plus aucune valeur sous l'ancienne clé : la rotation est terminée, retirez PFM_DATA_KEY_PREVIOUS.",
      );
    // Étape 6 : après la démo, écrite par les vrais chemins de l'application, plus rien ne doit être
    // en clair ni à l'ancien format. Un chemin qui écrit une colonne de santé sans la chiffrer échoue ici.
    if (process.argv.includes("--strict")) {
      const left = (report.counts.clear ?? 0) + (report.counts.legacy ?? 0);
      if (left) {
        console.error(
          `Mode strict : ${report.counts.clear ?? 0} valeur(s) de santé en clair et ${report.counts.legacy ?? 0} à l'ancien format. ` +
            "Un chemin d'écriture ne chiffre pas : voir SEALED_TEXT_COLUMNS (data-key-check.ts).",
        );
        process.exitCode = 1;
      }
    }
    if (report.unknown.length) {
      console.error(
        `Cette base contient des valeurs chiffrées avec une clé absente (${report.unknown.join(", ")}). ` +
          "Reposez la clé correspondante (copie de secours, comparez les empreintes) avant toute écriture.",
      );
      process.exitCode = 1;
    }
  });
} else if (command === "rekey") {
  await withDatabase(async (client) => {
    const report = await rekey(client);
    console.log(
      `Rechiffré : ${counts(report.resealed)}. Empreintes de numéros nationaux recalculées : ${report.rehashed}.`,
    );
    if (report.failed.length) {
      console.error(
        `Illisibles avec les clés posées, laissés tels quels : ${report.failed.slice(0, 20).join(", ")}${report.failed.length > 20 ? "…" : ""}`,
      );
      process.exitCode = 1;
    }
  });
} else {
  console.error(
    "Usage : npm run key:new | npm run key:check | npm run key:rekey",
  );
  process.exitCode = 1;
}
