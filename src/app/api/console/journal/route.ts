import { getDb } from "@/lib/db";
import { consoleJournal, consoleJournalCsv, journalFilters } from "@/domains/console/technical";
import { principal, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

const head = {
  fr: ["Date", "Source", "Personne", "Action", "Organisation", "Gravité", "Raison"],
  nl: ["Datum", "Bron", "Persoon", "Actie", "Organisatie", "Ernst", "Reden"],
  en: ["Date", "Source", "Person", "Action", "Organisation", "Severity", "Reason"],
};
/** Hub, step 7 (09/12/2026): the journal, filtered; ?format=csv gives the same lines as a table. */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      q = new URL(request.url).searchParams;
    const f = journalFilters.parse({
      person: q.get("person") ?? undefined,
      action: q.get("action") ?? undefined,
      organization: q.get("organization") ?? undefined,
      from: q.get("from") ?? undefined,
      to: q.get("to") ?? undefined,
      source: q.get("source") ?? undefined,
    });
    if (q.get("format") === "csv") {
      const locale = q.get("locale") === "nl" ? "nl" : q.get("locale") === "en" ? "en" : "fr";
      return new Response(await consoleJournalCsv(getDb(), p, f, head[locale]), {
        headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="journal-hub.csv"` },
      });
    }
    return Response.json(await consoleJournal(getDb(), p, f), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
