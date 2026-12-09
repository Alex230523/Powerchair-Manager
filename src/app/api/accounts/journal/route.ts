import { limit } from "@/lib/rate-limit";
import { securityEvent } from "@/domains/security/events";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { accountsJournal } from "@/domains/accounts/service";
import { journalCsv } from "@/domains/accounts/pcmn";
import { pcmnCopy } from "@/components/pcmn-copy";
import { principalIn, failure } from "@/lib/http";
import { typedXlsx, type ColumnType } from "@/lib/xlsx";
export const dynamic = "force-dynamic";
/** Les écritures en partie double d'un exercice, pour le comptable (finances aux normes ASBL, étape 4). */
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const year = z.iso.date().parse(params.get("year"));
    const locale = z
      .enum(["fr", "nl", "en"])
      .catch("fr")
      .parse(params.get("locale"));
    const format = z
      .enum(["csv", "xlsx"])
      .catch("csv")
      .parse(params.get("format"));
    const p = await principalIn(request, "finance");
    await limit(getDb(), "user-export", p.userId);
    await securityEvent(getDb(), "data.export", {
      actorId: p.userId,
      details: { path: "/api/accounts/journal" },
    });
    const j = await accountsJournal(getDb(), p, year);
    const t = pcmnCopy[locale];
    const name = `ecritures-pcmn-${j.year.label}`;
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };
    if (format === "csv")
      return new Response(journalCsv(j.lines, t.head), {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${name}.csv"`,
        },
      });
    // Le compte reste du texte : « 550000 » ne doit pas devenir un nombre arrondi ou reformaté.
    const types: ColumnType[] = [
      "text",
      "date",
      "number",
      "text",
      "text",
      "money",
      "money",
      "text",
      "text",
    ];
    const rows = j.lines.map((l) => [
      l.journal,
      l.date,
      l.piece,
      l.account,
      l.label,
      l.debit ? l.debit / 100 : "",
      l.credit ? l.credit / 100 : "",
      l.counterparty,
      l.reference,
    ]);
    return new Response(
      typedXlsx(
        t.head.map((header, i) => ({ header, type: types[i] })),
        rows,
        t.sheet,
      ) as BodyInit,
      {
        headers: {
          ...headers,
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${name}.xlsx"`,
        },
      },
    );
  } catch (e) {
    return failure(e);
  }
}
