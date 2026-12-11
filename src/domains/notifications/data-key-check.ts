import type { ClientBase, Pool } from "pg";
import {
  dataKeys,
  requireDataKey,
  reseal,
  sealText,
  unseal,
  type DataKey,
} from "./crypto";
import { nationalHash } from "../tax/identity";
import { healthTextAad } from "./health-text";

/**
 * Les colonnes écrites par `seal()`, avec de quoi refaire leurs données
 * associées (AAD) : le préfixe et la colonne qui le complète. La seule liste :
 * la vérification de clé et le rechiffrement la parcourent. Une nouvelle
 * colonne chiffrée s'ajoute ici, sinon une base restaurée avec la mauvaise clé
 * passerait le contrôle, et l'ancienne clé resterait nécessaire pour elle.
 */
export const SEALED_COLUMNS = [
  {
    table: "player_support_profile",
    column: "confidential_ciphertext",
    id: "profile_id",
    aad: ["player-health:", "profile_id"],
  },
  {
    table: "registration_application",
    column: "confidential_answers",
    id: "id",
    aad: ["registration:", "id"],
  },
  {
    table: "care_instruction",
    column: "ciphertext",
    id: "id",
    aad: ["care:", "id"],
  },
  {
    table: "incident",
    column: "health_ciphertext",
    id: "id",
    aad: ["incident:", "id"],
  },
  {
    table: "document_version",
    column: "content_ciphertext",
    id: "id",
    aad: ["document:", "id"],
  },
  {
    table: "solidarity_request",
    column: "message_sealed",
    id: "id",
    aad: ["solidarity:", "id"],
  },
  {
    table: "tax_donor",
    column: "national_sealed",
    id: "id",
    aad: ["tax-donor:", "id"],
  },
  {
    table: "mail_job",
    column: "payload_ciphertext",
    id: "id",
    aad: ["", "dedupe_key"],
  },
  {
    table: "push_job",
    column: "payload_ciphertext",
    id: "id",
    aad: ["", "dedupe_key"],
  },
  {
    table: "webhook",
    column: "secret_sealed",
    id: "id",
    aad: ["webhook:", "id"],
  },
  {
    table: "open_registration",
    column: "token_sealed",
    id: "id",
    aad: ["open-reg:", "id"],
  },
  {
    table: "operator_second_factor",
    column: "secret_sealed",
    id: "user_id",
    aad: ["operator_second_factor:", "user_id"],
  },
] as const;

/**
 * Étape 3 : les textes libres de santé chiffrés dans leur propre colonne
 * (`sealText`). Le vide y reste vide, et un texte d'avant l'étape 3 y est
 * encore en clair jusqu'au passage de `key:rekey`, qui le chiffre. `key` :
 * les colonnes qui désignent la ligne ; `aad` refait ses données associées
 * à partir de leurs valeurs (les mêmes fonctions que l'application).
 */
export const SEALED_TEXT_COLUMNS: readonly { table: string; column: string; key: readonly string[]; aad: (k: string[]) => string; where?: string }[] = [
  { table: "player_support_profile", column: "support_needs", key: ["profile_id"], aad: ([id]) => healthTextAad.supportNeeds(id) },
  { table: "player_support_profile", column: "safety_notes", key: ["profile_id"], aad: ([id]) => healthTextAad.safetyNotes(id) },
  { table: "trip_care_done", column: "note", key: ["trip_id", "instruction_id", "day"], aad: ([t, i, d]) => healthTextAad.careDone(t, i, d) },
  { table: "player_sport_profile", column: "classification_note", key: ["profile_id"], aad: ([id]) => healthTextAad.classificationNote(id) },
  { table: "classification_record", column: "note", key: ["id"], aad: ([id]) => healthTextAad.classificationRecord(id) },
  { table: "classification_session_player", column: "comment", key: ["id"], aad: ([id]) => healthTextAad.sessionComment(id) },
  // Étape 3b : seulement les fichiers des documents sensibles ; les autres noms restent en clair.
  {
    table: "document_version",
    column: "filename",
    key: ["id"],
    aad: ([id]) => healthTextAad.documentFilename(id),
    where: `(left("filename", 5) = 'pfm2.' OR "document_id" IN (SELECT id FROM club_document WHERE sensitive))`,
  },
];

type Query = (
  sql: string,
) => Promise<{ rows: { fingerprint: string; n: string | number }[] }>;

/** Combien de valeurs chiffrées par clé (empreinte, ou `legacy` pour l'ancienne clé dérivée). */
export async function sealedCounts(query: Query) {
  const counts = new Map<string, number>();
  for (const { table, column } of SEALED_COLUMNS) {
    // Identifiants tirés de la constante ci-dessus, jamais d'une saisie.
    const { rows } = await query(
      `SELECT CASE WHEN left("${column}", 5) = 'pfm2.' THEN split_part(left("${column}", 40), '.', 2) ELSE 'legacy' END AS fingerprint, count(*) AS n
         FROM "${table}" WHERE "${column}" IS NOT NULL GROUP BY 1`,
    );
    for (const r of rows)
      counts.set(r.fingerprint, (counts.get(r.fingerprint) ?? 0) + Number(r.n));
  }
  for (const { table, column, where } of SEALED_TEXT_COLUMNS) {
    // `clear` : un texte d'avant l'étape 3, que `key:rekey` chiffrera.
    const { rows } = await query(
      `SELECT CASE WHEN left("${column}", 5) = 'pfm2.' THEN split_part(left("${column}", 40), '.', 2) ELSE 'clear' END AS fingerprint, count(*) AS n
         FROM "${table}" WHERE "${column}" <> ''${where ? " AND " + where : ""} GROUP BY 1`,
    );
    for (const r of rows)
      counts.set(r.fingerprint, (counts.get(r.fingerprint) ?? 0) + Number(r.n));
  }
  return counts;
}

export type DataKeyReport = {
  current: string | null;
  previous: string | null;
  counts: Record<string, number>;
  unknown: string[];
};

/**
 * La clé posée lit-elle cette base ? Une sauvegarde restaurée avec une autre
 * clé (ou une variable effacée par erreur) se voit ici, avant qu'une écriture
 * ne mélange deux clés dans la même base : la moitié écrite avec la clé perdue
 * resterait illisible pour toujours.
 */
export async function checkDataKeys(
  query: Query,
  keys: { current: DataKey | null; previous: DataKey | null } = dataKeys(),
): Promise<DataKeyReport> {
  const counts = await sealedCounts(query);
  const known = new Set(
    [keys.current?.fingerprint, keys.previous?.fingerprint, "legacy", "clear"].filter(
      Boolean,
    ),
  );
  return {
    current: keys.current?.fingerprint ?? null,
    previous: keys.previous?.fingerprint ?? null,
    counts: Object.fromEntries(counts),
    unknown: [...counts.keys()].filter((f) => !known.has(f)),
  };
}

export type RekeyReport = {
  resealed: Record<string, number>;
  rehashed: number;
  failed: string[];
  /** false quand le délai (`deadline`) a arrêté le passage : la relance reprendra où il s'est arrêté. */
  done: boolean;
};

/**
 * Rechiffre avec la clé d'écriture tout ce qui ne l'est pas encore (ancien
 * format, ou ancienne clé pendant une rotation). Par lots, une transaction par
 * lot : un arrêt en cours de route ne laisse que des lignes entières, et la
 * relance reprend où elle en était (une valeur déjà à jour est sautée).
 * La mise à jour exige que la valeur n'ait pas changé entre-temps : une
 * écriture de l'application pendant le passage n'est jamais écrasée.
 */
export async function rekey(
  client: ClientBase,
  batch = 200,
  key: DataKey = requireDataKey(),
  deadline?: number,
): Promise<RekeyReport> {
  const report: RekeyReport = { resealed: {}, rehashed: 0, failed: [], done: true };
  // Étape 5 : la tâche planifiée a un temps limité ; on s'arrête entre deux lots, jamais au milieu d'un lot.
  const late = () => deadline !== undefined && Date.now() > deadline;
  const current = `pfm2.${key.fingerprint}.`;
  for (const c of SEALED_COLUMNS) {
    let after = "";
    for (;;) {
      if (late()) return { ...report, done: false };
      await client.query("BEGIN");
      try {
        // Identifiants tirés de SEALED_COLUMNS ; seules les valeurs passent en paramètres.
        const { rows } = await client.query(
          `SELECT "${c.id}"::text AS id, "${c.aad[1]}"::text AS aad_part, "${c.column}" AS value FROM "${c.table}"
            WHERE "${c.column}" IS NOT NULL AND left("${c.column}", $1) <> $2 AND "${c.id}"::text > $3
            ORDER BY "${c.id}"::text LIMIT $4 FOR UPDATE SKIP LOCKED`,
          [current.length, current, after, batch],
        );
        for (const r of rows as {
          id: string;
          aad_part: string;
          value: string;
        }[]) {
          let next: string | null;
          try {
            next = reseal(r.value, c.aad[0] + r.aad_part, key);
          } catch {
            // Illisible avec les clés posées : on le compte et on continue, la ligne reste telle quelle.
            report.failed.push(`${c.table}:${r.id}`);
            continue;
          }
          if (!next) continue;
          await client.query(
            `UPDATE "${c.table}" SET "${c.column}"=$1 WHERE "${c.id}"::text=$2 AND "${c.column}"=$3`,
            [next, r.id, r.value],
          );
          report.resealed[c.table] = (report.resealed[c.table] ?? 0) + 1;
        }
        await client.query("COMMIT");
        if (rows.length < batch) break;
        after = String(rows[rows.length - 1].id);
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
  }
  for (const c of SEALED_TEXT_COLUMNS) {
    const rowKey = `concat_ws('|', ${c.key.map((k) => `"${k}"::text`).join(", ")})`;
    let after = "";
    for (;;) {
      if (late()) return { ...report, done: false };
      await client.query("BEGIN");
      try {
        // Identifiants tirés de SEALED_TEXT_COLUMNS ; seules les valeurs passent en paramètres.
        const { rows } = await client.query(
          `SELECT ${rowKey} AS row_key, "${c.column}" AS value FROM "${c.table}"
            WHERE "${c.column}" <> '' AND left("${c.column}", $1) <> $2 AND ${rowKey} > $3${c.where ? " AND " + c.where : ""}
            ORDER BY ${rowKey} LIMIT $4 FOR UPDATE SKIP LOCKED`,
          [current.length, current, after, batch],
        );
        for (const r of rows as { row_key: string; value: string }[]) {
          const aad = c.aad(r.row_key.split("|"));
          let next: string | null;
          try {
            next = r.value.startsWith("pfm2.") ? reseal(r.value, aad, key) : sealText(r.value, aad, key);
          } catch {
            report.failed.push(`${c.table}.${c.column}:${r.row_key}`);
            continue;
          }
          if (!next) continue;
          await client.query(`UPDATE "${c.table}" SET "${c.column}"=$1 WHERE ${rowKey}=$2 AND "${c.column}"=$3`, [next, r.row_key, r.value]);
          const label = `${c.table}.${c.column}`;
          report.resealed[label] = (report.resealed[label] ?? 0) + 1;
        }
        await client.query("COMMIT");
        if (rows.length < batch) break;
        after = String(rows[rows.length - 1].row_key);
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
  }
  report.rehashed = await rehashDonors(client, key);
  return report;
}

/** L'empreinte des numéros nationaux suit la clé des données : on la recalcule là où elle a changé. */
async function rehashDonors(client: ClientBase, key: DataKey) {
  const { rows } = await client.query(
    "SELECT id::text,organization_id::text AS org,national_sealed,national_hash FROM tax_donor WHERE national_sealed IS NOT NULL",
  );
  let n = 0;
  for (const r of rows as {
    id: string;
    org: string;
    national_sealed: string;
    national_hash: string | null;
  }[]) {
    let hash: string;
    try {
      hash = nationalHash(
        r.org,
        unseal<string>(r.national_sealed, "tax-donor:" + r.id),
        key,
      );
    } catch {
      continue;
    }
    if (hash === r.national_hash) continue;
    await client.query(
      // Comparaison voulue avec la valeur relue juste avant (tests/sealed-columns-sql.test.ts) : pas une recherche par contenu.
      "UPDATE tax_donor SET national_hash=$1 WHERE id=$2 AND national_sealed=$3 /* valeur chiffrée relue */",
      [hash, r.id, r.national_sealed],
    );
    n += 1;
  }
  return n;
}

/**
 * Étape 5 : la tâche planifiée `rekey`. Sans clé posée, elle ne fait rien
 * (le serveur refuse déjà de démarrer). Le résumé, écrit dans `job_run`, ne
 * contient que des nombres : jamais un identifiant de ligne.
 */
export async function rekeyTick(
  db: Pool,
  env: Record<string, string | undefined> = process.env,
  seconds = 45,
): Promise<Record<string, number>> {
  const { current } = dataKeys(env);
  if (!current) return { skipped: 1 };
  const client = await db.connect();
  try {
    const report = await rekey(client, 200, current, Date.now() + seconds * 1000);
    return {
      resealed: Object.values(report.resealed).reduce((a, n) => a + n, 0),
      rehashed: report.rehashed,
      failed: report.failed.length,
      done: report.done ? 1 : 0,
    };
  } finally {
    client.release();
  }
}
