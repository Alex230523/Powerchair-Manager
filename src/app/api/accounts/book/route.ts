import { limit } from "@/lib/rate-limit";
import { securityEvent } from "@/domains/security/events";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { accountsBook } from "@/domains/accounts/service";
import { bookSheet } from "@/domains/accounts/book-export";
import { accountsCopy } from "@/components/accounts-copy";
import { bookCopy } from "@/components/book-copy";
import { principalIn, failure } from "@/lib/http";
import { xlsx } from "@/lib/xlsx";
export const dynamic = "force-dynamic";
/** The book of income and expenses of a financial year (finances aux normes ASBL, étape 1). */
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const year = z.iso.date().parse(params.get("year"));
    const locale = z.enum(["fr", "nl", "en"]).catch("fr").parse(params.get("locale"));
    const p = await principalIn(request, "finance");
    await limit(getDb(), "user-export", p.userId);
    await securityEvent(getDb(), "data.export", { actorId: p.userId, details: { path: "/api/accounts/book" } });
    const book = await accountsBook(getDb(), p, year);
    return new Response(xlsx(bookSheet(book, bookCopy[locale], accountsCopy[locale]), bookCopy[locale].bookTitle.slice(0, 31)) as BodyInit, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="livre-${book.year.label}.xlsx"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
