import { getDb } from "@/lib/db";
import {
  factorCommand,
  factorExecute,
  hubGate,
  securityView,
} from "@/domains/console/second-factor";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 4 (07/12/2026): the door of the hub (double authentication) and « Droits et sécurité ». */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      view = new URL(request.url).searchParams.get("view");
    if (view === "gate")
      return Response.json(await hubGate(getDb(), p), { headers: noStore });
    return Response.json(await securityView(getDb(), p), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 2000)));
    return Response.json(
      await factorExecute(getDb(), p, factorCommand.parse(body)),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
