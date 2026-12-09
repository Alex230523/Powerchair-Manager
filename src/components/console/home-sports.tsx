"use client";
import type { Locale } from "@/lib/locale";
import type { SportFigures } from "@/domains/console/sports";
import { isSportCode, sportName } from "@/domains/sports/catalogue";
import { Fold } from "../fold";
import { sportsCopy } from "./sports-copy";

const columns = [
  "clubs",
  "federations",
  "players",
  "matches30",
  "requestsOpen",
] as const;

/**
 * Multi-sport, step 8d (docs/MULTI-SPORT.md §5.3): the hub home's figures
 * per sport, folded under the other figures. A sport no club plays yet shows
 * zeros; a code the catalogue no longer knows keeps its code, to be seen.
 */
export function SportFiguresFold({
  locale,
  rows,
}: {
  locale: Locale;
  rows: SportFigures[];
}) {
  const t = sportsCopy[locale];
  return (
    <Fold title={t.figures}>
      <p className="muted">{t.figuresIntro}</p>
      <div className="table-scroll" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">{t.sport}</th>
              {columns.map((k) => (
                <th key={k} scope="col" className="num">
                  {t.figureColumns[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code}>
                <th scope="row">
                  {isSportCode(r.code) ? sportName(r.code, locale) : r.code}
                </th>
                {columns.map((k) => (
                  <td key={k} className="num">
                    {r[k]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Fold>
  );
}
