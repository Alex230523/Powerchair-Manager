import { getDb } from "@/lib/db";
import { myHealthAccess } from "@/domains/privacy/service";
import { principal, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";
/** Chiffrement, étape 4b : « qui a consulté mon dossier », pour la personne connectée. */
export async function GET(request: Request) {
  try {
    return Response.json(await myHealthAccess(getDb(), await principal(request)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
