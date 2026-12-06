import { getDb } from "@/lib/db";
import { contactCard, contactCommand, contactExecute, contactList, prefillFrom, type ContactTab } from "@/domains/console/contacts";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";

/** Hub, step 3: the platform's contact book (owner and support write; finance and read only read). */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      url = new URL(request.url),
      s = (k: string) => url.searchParams.get(k) ?? "";
    if (s("id")) return Response.json(await contactCard(getDb(), p, z.uuid().parse(s("id"))), { headers: noStore });
    if (s("prefill")) return Response.json(await prefillFrom(getDb(), p, z.uuid().parse(s("prefill"))), { headers: noStore });
    const tab: ContactTab = s("tab") === "clients" || s("tab") === "others" ? (s("tab") as ContactTab) : "prospects";
    return Response.json(await contactList(getDb(), p, { tab, q: s("q"), country: s("country"), region: s("region"), disability: s("disability"), status: s("status") }), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 12000)));
    return Response.json(await contactExecute(getDb(), p, contactCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
