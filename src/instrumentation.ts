/**
 * Au démarrage du serveur (docs/CHIFFREMENT-SANTE.md, étape 2) : sans clé des
 * données valable, le serveur refuse de démarrer. Mieux vaut un site qui ne
 * s'ouvre pas, avec la raison dans le journal, qu'un site qui s'ouvre puis
 * échoue à chaque fiche de santé enregistrée.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { requireDataKey } = await import("./domains/notifications/crypto");
  try {
    requireDataKey();
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    throw new Error(
      `${reason} : PFM_DATA_KEY doit contenir une clé de 32 octets en base64 (npm run key:new). ` +
        "Sans elle, les données de santé ne peuvent être ni lues ni écrites.",
    );
  }
}

/**
 * Hub, step 7 (09/12/2026): an error of a page or a route that nothing caught is
 * counted for « Erreurs et mails ». The place is the route's pattern
 * (/[locale]/teams/[id]), never the address with its values; the message is scrubbed.
 */
export async function onRequestError(error: unknown, _request: unknown, context: { routePath?: string; routeType?: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const [{ recordError }, { getDb }] = await Promise.all([import("./domains/jobs/app-errors"), import("./lib/db")]);
    const err = error instanceof Error ? error : new Error(String(error));
    await recordError(getDb(), { place: `${context.routeType ?? "page"} ${context.routePath ?? "?"}`, name: err.name, message: err.message });
  } catch {
    // Counting must never add a second failure.
  }
}
