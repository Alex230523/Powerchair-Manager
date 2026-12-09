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
