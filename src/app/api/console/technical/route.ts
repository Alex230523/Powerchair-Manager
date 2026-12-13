import { getDb } from "@/lib/db";
import { z } from "zod";
import { allKinds } from "@/domains/notifications/templates";
import { consoleErrors, consoleSwitches, mailPreview, technicalCommand, technicalExecute } from "@/domains/console/technical";
import { operatorScope } from "@/domains/console/service";
import { consoleSpeed } from "@/domains/console/speed";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 7 (09/12/2026): « Erreurs et mails » and « Interrupteurs ». */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      q = new URL(request.url).searchParams,
      view = q.get("view");
    if (view === "speed") return Response.json(await consoleSpeed(getDb(), p), { headers: noStore });
    if (view === "switches") return Response.json(await consoleSwitches(getDb(), p), { headers: noStore });
    if (view === "preview") {
      const kind = z.enum(allKinds).parse(q.get("kind")),
        locale = z.enum(["fr", "nl", "en"]).parse(q.get("locale") ?? "fr");
      // The template is the platform's text, but its page stays behind the hub's door and rights.
      return Response.json(await operatorScope(getDb(), p, async () => mailPreview(kind, locale), "errors"), { headers: noStore });
    }
    return Response.json(await consoleErrors(getDb(), p), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 2000)));
    return Response.json(await technicalExecute(getDb(), p, technicalCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
