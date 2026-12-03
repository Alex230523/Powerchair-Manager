import { getDb } from "@/lib/db";
import { sylasKeyCommand, sylasKeys, sylasKeysExecute } from "@/domains/sylas/service";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** 02/12/2026: the keys of SYLAS (the owner's personal system), made and revoked by an owner of the platform. */
export async function GET(request: Request) {
  try {
    return Response.json(await sylasKeys(getDb(), await principal(request)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 1000)));
    return Response.json(await sylasKeysExecute(getDb(), p, sylasKeyCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
