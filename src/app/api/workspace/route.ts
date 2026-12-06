import { getAuth } from "@/lib/auth-server";
import { getDb } from "@/lib/db";
import { countWrite, tooMany } from "@/lib/http";
import {
  workspace,
  execute,
  commandSchema,
  AccessError,
} from "@/domains/access/service";
import { isOperator } from "@/domains/console/service";
import { ZodError } from "zod";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
async function principal(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session) throw new AccessError("UNAUTHENTICATED", 401);
  await countWrite(request, session.user.id);
  return { userId: session.user.id, sessionId: session.session.id };
}
function failure(e: unknown) {
  const flood = tooMany(e);
  if (flood) return flood;
  if (e instanceof AccessError)
    return Response.json({ error: e.code }, { status: e.status, headers });
  if (e instanceof ZodError)
    return Response.json({ error: "INVALID_INPUT" }, { status: 400, headers });
  console.error(
    "Workspace request failed",
    e instanceof Error ? e.name : "unknown",
  );
  return Response.json({ error: "UNAVAILABLE" }, { status: 503, headers });
}
export async function GET(request: Request) {
  try {
    // ?brief=1 (the menu): without the members, invitations and journal of the settings.
    const brief = new URL(request.url).searchParams.get("brief") === "1";
    const p = await principal(request);
    // Hub, step 1 (06/12/2026): « Mes espaces » lists the hub for an operator only.
    const [view, operator] = await Promise.all([workspace(getDb(), p, { brief }), isOperator(getDb(), p)]);
    return Response.json({ ...view, operator }, { headers });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== process.env.BETTER_AUTH_URL)
      throw new AccessError("INVALID_ORIGIN");
    if (Number(request.headers.get("content-length")) > 10000)
      throw new AccessError("INVALID_INPUT", 400);
    const text = await request.text();
    if (text.length > 10000) throw new AccessError("INVALID_INPUT", 400);
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      throw new AccessError("INVALID_INPUT", 400);
    }
    return Response.json(
      await execute(
        getDb(),
        await principal(request),
        commandSchema.parse(body),
      ),
      { headers },
    );
  } catch (e) {
    return failure(e);
  }
}
