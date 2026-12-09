/**
 * Finances aux normes ASBL, étape 5 : ce qui rend un relevé faux sans que
 * personne ne le voie. Deux contrôles, purs.
 *
 * Les doublons. L'empreinte d'une ligne (date, montant, tiers, communication,
 * référence de la banque) empêche déjà de réimporter le même fichier. Elle ne
 * voit pas le même virement arrivé par deux portes : un CSV puis un CODA de la
 * même période (la banque n'y écrit pas la même référence), ou une opération
 * saisie à la main au livre avant que le relevé n'arrive. Le contrôle exige les
 * trois à la fois, comme PRET : le même jour, le même montant au centime et la
 * même communication. Deux suffiraient à se tromper : un club encaisse souvent
 * deux cotisations identiques le même jour, et c'est précisément le cas qu'on
 * ne doit pas proposer d'écarter. L'écran signale, il n'efface rien.
 *
 * La fraîcheur. Un relevé lu il y a deux mois veut dire des cotisations
 * marquées impayées qui sont payées, et des relances qui partent à tort.
 */

/** Au-delà de trente jours sans relevé lu, le compte est signalé (un club qui importe chaque mois n'a rien à lire). */
export const FRESH_DAYS = 30;

export type CheckLine = {
  id: string;
  bank_account_id: string | null;
  booked_on: string;
  amount_cents: number;
  counterparty_iban: string;
  communication: string;
  reference: string | null;
  status: string;
};
export type CheckOperation = {
  entry_no: number;
  occurred_on: string;
  direction: "in" | "out";
  amount_cents: number;
  reference: string;
  label: string;
};
export type Twin =
  | { kind: "line"; id: string; booked_on: string }
  | { kind: "ledger"; entry_no: number; label: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
const digits = (s: string) => s.replace(/[^0-9]/g, "");

/** Ce qui tient lieu de communication : la communication structurée si la ligne en a une, sinon le texte libre normalisé. */
function communicationOf(l: Pick<CheckLine, "communication" | "reference">) {
  if (l.reference) return "+" + l.reference;
  const n = norm(l.communication);
  // Une communication trop courte (« CB », « 1 ») n'identifie rien.
  return n.length >= 4 ? n : "";
}

/**
 * Pour chaque ligne à rapprocher, son double probable : d'abord une autre
 * ligne du même compte, sinon une opération du livre qui ne vient pas de la
 * banque. Une ligne sans communication n'est jamais accusée.
 */
export function probableTwins(
  lines: readonly CheckLine[],
  operations: readonly CheckOperation[],
): Record<string, Twin> {
  const out: Record<string, Twin> = {};
  const byKey = new Map<string, CheckLine[]>();
  for (const l of lines) {
    const c = communicationOf(l);
    if (!c) continue;
    const key = [l.bank_account_id ?? "", l.booked_on, l.amount_cents, c].join(
      "|",
    );
    byKey.set(key, [...(byKey.get(key) ?? []), l]);
  }
  for (const group of byKey.values()) {
    if (group.length < 2) continue;
    for (const l of group) {
      if (l.status !== "new") continue;
      const other = group.find((x) => x.id !== l.id && x.status !== "ignored");
      if (other)
        out[l.id] = { kind: "line", id: other.id, booked_on: other.booked_on };
    }
  }
  for (const l of lines) {
    if (l.status !== "new" || out[l.id]) continue;
    const c = communicationOf(l);
    if (!c) continue;
    const direction = l.amount_cents > 0 ? "in" : "out";
    const op = operations.find(
      (o) =>
        o.occurred_on === l.booked_on &&
        o.direction === direction &&
        o.amount_cents === Math.abs(l.amount_cents) &&
        (l.reference
          ? digits(o.reference) === l.reference
          : norm(o.reference) === c),
    );
    if (op)
      out[l.id] = { kind: "ledger", entry_no: op.entry_no, label: op.label };
  }
  return out;
}

export type Freshness = {
  accountId: string | null;
  lastImport: string | null;
  lastBooked: string | null;
  days: number | null;
  stale: boolean;
};

/** Jours entiers entre deux dates AAAA-MM-JJ. */
const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10)) -
      Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10))) /
      86_400_000,
  );

/**
 * L'âge du dernier relevé lu, par compte : le jour de l'import, pas la date de
 * la dernière ligne (un mois calme n'a pas de ligne, mais il a été lu). Un
 * compte jamais lu est signalé aussi.
 */
export function freshness(
  accountId: string | null,
  lastImport: string | null,
  lastBooked: string | null,
  today: string,
): Freshness {
  const days = lastImport
    ? Math.max(0, daysBetween(lastImport.slice(0, 10), today))
    : null;
  return {
    accountId,
    lastImport,
    lastBooked,
    days,
    stale: days === null || days > FRESH_DAYS,
  };
}
