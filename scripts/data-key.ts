/**
 * Clé des données sensibles (docs/CHIFFREMENT-SANTE.md).
 *
 *   npm run key:new     affiche une nouvelle clé et son empreinte (rien n'est écrit)
 *   npm run key:check   vérifie que la clé posée lit cette base, et compte les valeurs par clé
 *
 * La clé ne s'écrit jamais dans un fichier suivi par Git ni dans un journal :
 * `key:new` l'affiche une fois, à recopier dans `.env.local` ou chez l'hébergeur.
 */
import { randomBytes } from "node:crypto";
import { Client } from "pg";
import { dataKeyFingerprint } from "../src/domains/notifications/crypto";
import { checkDataKeys } from "../src/domains/notifications/data-key-check";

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
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  try {
    const report = await checkDataKeys((sql) => client.query(sql));
    const counts =
      Object.entries(report.counts)
        .map(([k, n]) => `${k} : ${n}`)
        .join(", ") || "aucune valeur chiffrée";
    console.log(
      `Clé des données : ${report.current ?? "non posée (ancien format)"}${report.previous ? `, ancienne ${report.previous}` : ""}. Valeurs par clé : ${counts}.`,
    );
    if (!report.current)
      console.warn(
        "PFM_DATA_KEY n'est pas posée : les nouvelles valeurs restent chiffrées avec la clé dérivée de BETTER_AUTH_SECRET.",
      );
    if (report.unknown.length) {
      console.error(
        `Cette base contient des valeurs chiffrées avec une clé absente (${report.unknown.join(", ")}). ` +
          "Reposez la clé correspondante (copie de secours, comparez les empreintes) avant toute écriture.",
      );
      process.exitCode = 1;
    }
  } finally {
    await client.end();
  }
} else {
  console.error("Usage : npm run key:new | npm run key:check");
  process.exitCode = 1;
}
