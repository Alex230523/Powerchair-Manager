import { getDb } from "@/lib/db";
import { consoleSearch } from "@/domains/console/search";
import { principal, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 5 (09/12/2026): the search box of the hub. */
export async function GET(request: Request) {
  try {
    const p = await principal(request);
    return Response.json(await consoleSearch(getDb(), p, (new URL(request.url).searchParams.get("q") ?? "").slice(0, 200)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
