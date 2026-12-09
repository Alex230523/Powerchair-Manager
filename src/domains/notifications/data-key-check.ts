import { dataKeys, type DataKey } from "./crypto";

/**
 * Les colonnes écrites par `seal()`. La seule liste : la vérification de clé
 * (ci-dessous) et le rechiffrement de l'étape 2 la parcourent. Une nouvelle
 * colonne chiffrée s'ajoute ici, sinon une base restaurée avec la mauvaise clé
 * passerait le contrôle sans qu'on regarde cette colonne.
 */
export const SEALED_COLUMNS = [
  ["player_support_profile", "confidential_ciphertext"],
  ["registration_application", "confidential_answers"],
  ["care_instruction", "ciphertext"],
  ["incident", "health_ciphertext"],
  ["document_version", "content_ciphertext"],
  ["tax_donor", "national_sealed"],
  ["mail_job", "payload_ciphertext"],
  ["push_job", "payload_ciphertext"],
  ["webhook", "secret_sealed"],
  ["open_registration", "token_sealed"],
  ["operator_second_factor", "secret_sealed"],
] as const;

type Query = (
  sql: string,
) => Promise<{ rows: { fingerprint: string; n: string | number }[] }>;

/** Combien de valeurs chiffrées par clé (empreinte, ou `legacy` pour l'ancienne clé dérivée). */
export async function sealedCounts(query: Query) {
  const counts = new Map<string, number>();
  for (const [table, column] of SEALED_COLUMNS) {
    // Identifiants tirés de la constante ci-dessus, jamais d'une saisie.
    const { rows } = await query(
      `SELECT CASE WHEN left("${column}", 5) = 'pfm2.' THEN split_part(left("${column}", 40), '.', 2) ELSE 'legacy' END AS fingerprint, count(*) AS n
         FROM "${table}" WHERE "${column}" IS NOT NULL GROUP BY 1`,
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
    [keys.current?.fingerprint, keys.previous?.fingerprint, "legacy"].filter(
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
