import { getDb } from "@/lib/db";
import { getAuth } from "@/lib/auth-server";
import { accountCard, accountCommand, accountExecute, accountsSearch } from "@/domains/console/accounts";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 5 (09/12/2026): « Support › Comptes ». */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      params = new URL(request.url).searchParams,
      id = params.get("id");
    if (id) return Response.json(await accountCard(getDb(), p, id.slice(0, 100)), { headers: noStore });
    return Response.json(await accountsSearch(getDb(), p, (params.get("q") ?? "").slice(0, 200)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 2000)));
    const out = await accountExecute(getDb(), p, accountCommand.parse(body));
    // The link goes to the person's own mailbox, through the same path as « Mot de passe oublié »:
    // the hub never sees nor chooses the password.
    const email = (out as { resetEmail?: string }).resetEmail;
    if (email) {
      await getAuth().api.requestPasswordReset({ body: { email, redirectTo: "/fr/access" } });
      return Response.json({ ok: true }, { headers: noStore });
    }
    return Response.json(out, { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
