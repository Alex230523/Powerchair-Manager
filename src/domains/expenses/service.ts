import type { Pool, PoolClient } from "pg";
import { account, active, audit, AccessError, refuseSupport, type Principal } from "../access/service";
import { moneyRights } from "../access/policy";
import { mfaSatisfied } from "../../lib/security-policy";
import { brusselsDay } from "../../lib/today";
import { ensureStorage } from "../storage/service";
import { receiptMaxBytes, receiptType } from "../finance/schema";
import { buildPain001 } from "./pain001";
import { statementPdf } from "./statement";
import { isLocale } from "../../lib/locale";
import { legalValueAt, volunteerLimits } from "../legal-values/values";
import { batchMessageId, capLevel, decisionBlocker, regimeBlocker, remittanceOf, volunteerClaim, type ClaimInput, type ClaimantCommand, type ClaimStatus, type ManagerCommand, type Regime, type YearUsage } from "./schema";

/**
 * Finances aux normes ASBL, étape 2 : les notes de frais. Toute personne
 * active dans le club dépose les siennes et ne voit qu'elles ; les
 * responsables de l'argent (« Gérer les cotisations », la compétence
 * finances d'une fédération) décident, groupent les remboursements en un
 * fichier SEPA et les marquent payés, ce qui écrit la dépense au livre.
 */
type Ctx = { c: PoolClient; org: string; userId: string; mandateId: string; manage: boolean; read: boolean; president: boolean; name: string };

async function scope<T>(db: Pool, p: Principal, need: "member" | "read" | "manage", write: boolean, fn: (s: Ctx) => Promise<T>, expected?: string) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL TIME ZONE 'Europe/Brussels'");
    const a = await active(c, p);
    await c.query(`SELECT id FROM organization WHERE id=$1 FOR ${write ? "UPDATE" : "SHARE"}`, [a.organization_id]);
    const user = await account(c, p);
    if (expected && expected !== a.organization_id) throw new AccessError("CONTEXT_CHANGED", 409);
    if (a.kind !== "club" && a.kind !== "federation") throw new AccessError("CLUB_ONLY");
    const money = moneyRights(a);
    if (need === "manage" && !money.manage) throw new AccessError("FORBIDDEN");
    if (need === "read" && !money.read) throw new AccessError("FORBIDDEN");
    // Les responsables de l'argent passent par la double authentification, comme pour le livre.
    if (need !== "member" && !mfaSatisfied(!!user.twoFactorEnabled)) throw new AccessError("MFA_REQUIRED");
    const out = await fn({
      c,
      org: a.organization_id,
      userId: p.userId,
      mandateId: a.id,
      manage: money.manage,
      read: money.read,
      president: a.role === "club_president" || a.role === "federation_president",
      name: String(user.name ?? ""),
    });
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

export type Claim = {
  id: string;
  claimant_id: string;
  claimant: string;
  spent_on: string;
  label: string;
  category: string;
  amount_cents: number;
  payee_name: string;
  payee_iban: string;
  status: ClaimStatus;
  kind: "actual" | "flat" | "mileage";
  days: number | null;
  km: number | null;
  vehicle: "car" | "bike" | null;
  rate: number | null;
  created_at: string;
  decided_by_name: string | null;
  decided_at: string | null;
  decision_note: string;
  batch_id: string | null;
  transaction_id: string | null;
  entry_no: number | null;
  file: string | null;
};
const selectClaims = `SELECT k.id,k.claimant_id,u.name AS claimant,k.spent_on::text,k.label,k.category,k.amount_cents,k.payee_name,k.payee_iban,k.status,k.kind,k.days,k.km,k.vehicle,k.rate,k.created_at,
  d.name AS decided_by_name,k.decided_at,k.decision_note,k.batch_id,k.transaction_id,t.entry_no,
  COALESCE((SELECT f.filename FROM expense_claim_file f WHERE f.claim_id=k.id LIMIT 1),(SELECT r.filename FROM finance_receipt r WHERE r.transaction_id=k.transaction_id AND r.removed_at IS NULL ORDER BY r.uploaded_at LIMIT 1)) AS file
  FROM expense_claim k JOIN "user" u ON u.id=k.claimant_id LEFT JOIN "user" d ON d.id=k.decided_by LEFT JOIN finance_transaction t ON t.id=k.transaction_id`;

/** La personne a-t-elle un mandat de présidence en cours dans l'organisation ? */
async function isPresident(c: PoolClient, org: string, userId: string) {
  return !!(
    await c.query(
      `SELECT 1 FROM role_assignment r WHERE r.organization_id=$1 AND r.user_id=$2 AND r.role IN ('club_president','federation_president')
        AND r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())`,
      [org, userId],
    )
  ).rowCount;
}

/** Étape 3 : le régime d'un volontaire pour l'année (sans choix : frais réels). */
async function regimeOf(c: PoolClient, org: string, userId: string, year: number): Promise<Regime> {
  const r = (await c.query("SELECT regime,sport FROM volunteer_regime WHERE organization_id=$1 AND user_id=$2 AND year=$3", [org, userId, year])).rows[0];
  return r ? { regime: r.regime, sport: !!r.sport } : { regime: "actual", sport: false };
}

/** Ce qu'il a déjà demandé dans l'année civile : les notes retirées ou refusées ne comptent pas. */
async function usageOf(c: PoolClient, org: string, userId: string, year: number): Promise<YearUsage> {
  const r = (
    await c.query(
      `SELECT COALESCE(sum(amount_cents) FILTER (WHERE kind='flat'),0)::int AS flat_cents,
              COALESCE(sum(km) FILTER (WHERE kind='mileage' AND vehicle='car'),0)::int AS car_km,
              count(*) FILTER (WHERE kind='actual')::int AS actual_count, count(*) FILTER (WHERE kind='flat')::int AS flat_count
         FROM expense_claim WHERE organization_id=$1 AND claimant_id=$2 AND spent_on BETWEEN make_date($3,1,1) AND make_date($3,12,31) AND status NOT IN ('withdrawn','rejected')`,
      [org, userId, year],
    )
  ).rows[0];
  return { flatCents: r.flat_cents, carKm: r.car_km, actualCount: r.actual_count, flatCount: r.flat_count };
}

/** Les montants légaux d'une année et où en est le volontaire. */
function standing(year: number, regime: Regime, usage: YearUsage) {
  const limits = volunteerLimits(year);
  const cap = regime.sport ? limits.sport : limits.year;
  return {
    year,
    ...regime,
    usage,
    limits: { daily: limits.daily, yearCap: cap, carKmCap: limits.carKm },
    levels: { flat: regime.regime === "flat" ? capLevel(usage.flatCents, cap?.value ?? null) : "ok", carKm: regime.regime === "flat" ? capLevel(usage.carKm, limits.carKm?.value ?? null) : "ok" },
  };
}

/** Ses propres notes, et de quoi en déposer une nouvelle (son nom, le dernier IBAN donné). */
export async function myClaims(db: Pool, p: Principal) {
  return scope(db, p, "member", false, async (s) => {
    const claims = (await s.c.query(`${selectClaims} WHERE k.organization_id=$1 AND k.claimant_id=$2 ORDER BY k.created_at DESC LIMIT 200`, [s.org, s.userId])).rows as Claim[];
    const last = claims[0];
    const today = brusselsDay();
    const year = Number(today.slice(0, 4));
    const regime = await regimeOf(s.c, s.org, s.userId, year);
    return {
      organization_id: s.org,
      today,
      claims,
      volunteer: standing(year, regime, await usageOf(s.c, s.org, s.userId, year)),
      rates: { car: legalValueAt("carKmRate", today), bike: legalValueAt("bikeKmRate", today) },
      defaults: { payeeName: last?.payee_name ?? s.name.slice(0, 70), payeeIban: last?.payee_iban ?? "" },
      manage: s.manage,
    };
  });
}

/** Une note de plus, avec sa pièce. */
export async function submitClaim(db: Pool, p: Principal, input: ClaimInput, file: { name: string; bytes: Uint8Array } | null, org: string) {
  return scope(
    db,
    p,
    "member",
    true,
    async (s) => {
      // Des frais réels se prouvent par une pièce ; un forfait ou des kilomètres peuvent en avoir une (un itinéraire).
      const type = file ? receiptType(file.bytes) : null;
      if (file && (!type || file.bytes.length > receiptMaxBytes)) throw new AccessError("RECEIPT_REQUIRED", 400);
      if (!file && input.kind === "actual") throw new AccessError("RECEIPT_REQUIRED", 400);
      if (input.spentOn > brusselsDay()) throw new AccessError("CLAIM_IN_FUTURE", 400);
      // Une note d'il y a plus d'un an ne se rembourse plus sans passer par la trésorerie.
      const yearAgo = new Date(Date.now() - 366 * 86400000);
      if (input.spentOn < brusselsDay(yearAgo)) throw new AccessError("CLAIM_TOO_OLD", 400);
      const pending = Number((await s.c.query("SELECT count(*) FROM expense_claim WHERE organization_id=$1 AND claimant_id=$2 AND status='submitted'", [s.org, s.userId])).rows[0].count);
      if (pending >= 30) throw new AccessError("CLAIMS_PENDING_LIMIT", 409);
      // La règle légale de l'année de la dépense : le verrou de l'organisation (FOR UPDATE) sérialise deux dépôts simultanés.
      const year = Number(input.spentOn.slice(0, 4));
      const regime = await regimeOf(s.c, s.org, s.userId, year);
      const limits = volunteerLimits(year);
      const rate = input.kind === "mileage" ? legalValueAt(input.vehicle === "bike" ? "bikeKmRate" : "carKmRate", input.spentOn) : null;
      const priced = volunteerClaim(input, regime, await usageOf(s.c, s.org, s.userId, year), {
        daily: limits.daily?.value ?? null,
        yearCap: (regime.sport ? limits.sport : limits.year)?.value ?? null,
        carKmCap: limits.carKm?.value ?? null,
        kmRate: rate?.value ?? null,
      });
      if ("blocker" in priced) throw new AccessError(priced.blocker, priced.blocker === "LEGAL_VALUE_MISSING" ? 400 : 409);
      if (file) await ensureStorage(s.c, s.org, file.bytes.length);
      const id = (
        await s.c.query(
          "INSERT INTO expense_claim(organization_id,claimant_id,spent_on,label,category,amount_cents,payee_name,payee_iban,kind,days,km,vehicle,rate) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id",
          [
            s.org,
            s.userId,
            input.spentOn,
            input.label,
            input.category,
            priced.amountCents,
            input.payeeName,
            input.payeeIban,
            input.kind,
            input.kind === "flat" ? input.days : null,
            input.kind === "mileage" ? input.km : null,
            input.kind === "mileage" ? input.vehicle : null,
            priced.rate,
          ],
        )
      ).rows[0].id as string;
      if (file && type) {
        const name = file.name.replace(/[\\/\u0000-\u001f]/g, "_").trim().slice(0, 200) || "justificatif";
        await s.c.query("INSERT INTO expense_claim_file(organization_id,claim_id,filename,media_type,content) VALUES($1,$2,$3,$4,$5)", [s.org, id, name, type, Buffer.from(file.bytes)]);
      }
      // Le journal ne garde ni l'IBAN ni le libellé : un montant et une date suffisent à retrouver la note.
      await audit(s.c, s.org, s.userId, "expense.submit", id, { amountCents: priced.amountCents, kind: input.kind });
      return { id };
    },
    org,
  );
}

export async function claimantExecute(db: Pool, p: Principal, cmd: ClaimantCommand, org: string) {
  return scope(
    db,
    p,
    "member",
    true,
    async (s) => {
      switch (cmd.action) {
        case "withdraw": {
          const r = await s.c.query("UPDATE expense_claim SET status='withdrawn' WHERE id=$1 AND organization_id=$2 AND claimant_id=$3 AND status='submitted' RETURNING id", [cmd.id, s.org, s.userId]);
          if (!r.rowCount) throw new AccessError("CLAIM_STATE", 409);
          await audit(s.c, s.org, s.userId, "expense.withdraw", cmd.id);
          return { id: cmd.id };
        }
      }
    },
    org,
  );
}

/** La pièce d'une note : à son auteur et aux responsables de l'argent. */
export async function claimFile(db: Pool, p: Principal, claimId: string) {
  return scope(db, p, "member", false, async (s) => {
    const k = (await s.c.query("SELECT claimant_id,transaction_id FROM expense_claim WHERE id=$1 AND organization_id=$2", [claimId, s.org])).rows[0] as { claimant_id: string; transaction_id: string | null } | undefined;
    if (!k || (k.claimant_id !== s.userId && !s.read)) throw new AccessError("NOT_FOUND", 404);
    const f =
      (await s.c.query("SELECT filename,media_type,content FROM expense_claim_file WHERE claim_id=$1 ORDER BY uploaded_at LIMIT 1", [claimId])).rows[0] ??
      (k.transaction_id ? (await s.c.query("SELECT filename,media_type,content FROM finance_receipt WHERE transaction_id=$1 AND removed_at IS NULL ORDER BY uploaded_at LIMIT 1", [k.transaction_id])).rows[0] : undefined);
    if (!f) throw new AccessError("NOT_FOUND", 404);
    return f as { filename: string; media_type: string; content: Buffer };
  });
}

/** L'écran de la trésorerie : à décider, à payer, les lots, l'historique. */
export async function claimsView(db: Pool, p: Principal) {
  return scope(db, p, "read", false, async (s) => {
    const claims = (await s.c.query(`${selectClaims} WHERE k.organization_id=$1 AND (k.status IN ('submitted','approved','batched') OR k.created_at>now()-interval '400 days') ORDER BY k.created_at DESC LIMIT 1000`, [s.org])).rows as Claim[];
    const threshold = Number((await s.c.query("SELECT expense_threshold_cents FROM organization WHERE id=$1", [s.org])).rows[0].expense_threshold_cents);
    const presidents = new Set(
      (
        await s.c.query(
          `SELECT DISTINCT r.user_id FROM role_assignment r WHERE r.organization_id=$1 AND r.role IN ('club_president','federation_president') AND r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())`,
          [s.org],
        )
      ).rows.map((r) => r.user_id as string),
    );
    const batches = (
      await s.c.query(
        `SELECT b.id,b.message_id,b.execution_date::text,b.status,b.created_at,b.paid_on::text,a.label AS account,
          (SELECT count(*)::int FROM expense_claim k WHERE k.batch_id=b.id) AS count,
          (SELECT COALESCE(sum(k.amount_cents),0)::int FROM expense_claim k WHERE k.batch_id=b.id) AS total_cents
         FROM expense_batch b JOIN bank_account a ON a.id=b.bank_account_id WHERE b.organization_id=$1 AND b.status<>'cancelled' ORDER BY b.created_at DESC LIMIT 50`,
        [s.org],
      )
    ).rows as { id: string; message_id: string; execution_date: string; status: "open" | "paid"; created_at: string; paid_on: string | null; account: string; count: number; total_cents: number }[];
    const accounts = (await s.c.query("SELECT id,label,iban FROM bank_account WHERE organization_id=$1 AND NOT archived ORDER BY for_dues DESC,label", [s.org])).rows as { id: string; label: string; iban: string }[];
    const decider = { id: s.userId, manage: s.manage, president: s.president };
    // Étape 3 : le défraiement de l'année civile, par volontaire (ceux qui ont un régime ou une note cette année).
    const today = brusselsDay();
    const year = Number(today.slice(0, 4));
    const people = (
      await s.c.query(
        `SELECT u.id,u.name FROM "user" u WHERE u.id IN (
           SELECT user_id FROM volunteer_regime WHERE organization_id=$1 AND year=$2
           UNION SELECT claimant_id FROM expense_claim WHERE organization_id=$1 AND spent_on BETWEEN make_date($2,1,1) AND make_date($2,12,31) AND status NOT IN ('withdrawn','rejected'))
         ORDER BY u.name LIMIT 500`,
        [s.org, year],
      )
    ).rows as { id: string; name: string }[];
    const volunteers = [];
    for (const v of people) volunteers.push({ ...v, ...standing(year, await regimeOf(s.c, s.org, v.id, year), await usageOf(s.c, s.org, v.id, year)) });
    const members = (
      await s.c.query(`SELECT u.id,u.name FROM organization_membership m JOIN "user" u ON u.id=m.user_id WHERE m.organization_id=$1 AND m.active ORDER BY u.name LIMIT 2000`, [s.org])
    ).rows as { id: string; name: string }[];
    return {
      year,
      volunteers,
      members,
      organization_id: s.org,
      today,
      manage: s.manage,
      president: s.president,
      thresholdCents: threshold,
      accounts,
      batches,
      claims: claims.map((k) => ({
        ...k,
        blocker: k.status === "submitted" ? decisionBlocker({ claimantId: k.claimant_id, amountCents: k.amount_cents, claimantIsPresident: presidents.has(k.claimant_id) }, decider, threshold) : null,
      })),
    };
  });
}

export async function managerExecute(db: Pool, p: Principal, cmd: ManagerCommand, org: string) {
  return scope(
    db,
    p,
    "manage",
    true,
    async (s) => {
      const threshold = async () => Number((await s.c.query("SELECT expense_threshold_cents FROM organization WHERE id=$1", [s.org])).rows[0].expense_threshold_cents);
      switch (cmd.action) {
        case "approve":
        case "reject": {
          const k = (await s.c.query("SELECT claimant_id,amount_cents,status FROM expense_claim WHERE id=$1 AND organization_id=$2 FOR UPDATE", [cmd.id, s.org])).rows[0] as
            | { claimant_id: string; amount_cents: number; status: string }
            | undefined;
          if (!k) throw new AccessError("NOT_FOUND", 404);
          if (k.status !== "submitted") throw new AccessError("CLAIM_STATE", 409);
          const blocker = decisionBlocker(
            { claimantId: k.claimant_id, amountCents: k.amount_cents, claimantIsPresident: await isPresident(s.c, s.org, k.claimant_id) },
            { id: s.userId, manage: s.manage, president: s.president },
            await threshold(),
          );
          if (blocker) throw new AccessError(blocker, blocker === "FORBIDDEN" ? 403 : 409);
          await s.c.query(
            `UPDATE expense_claim SET status=$3,decided_by=$4,decided_at=now(),decision_note=$5${cmd.action === "approve" ? ",category=$6" : ""} WHERE id=$1 AND organization_id=$2`,
            cmd.action === "approve" ? [cmd.id, s.org, "approved", s.userId, cmd.note, cmd.category] : [cmd.id, s.org, "rejected", s.userId, cmd.note],
          );
          await audit(s.c, s.org, s.userId, `expense.${cmd.action}`, cmd.id, { amountCents: k.amount_cents });
          return { id: cmd.id };
        }
        case "createBatch": {
          // Un fichier de virements change où part l'argent : jamais depuis un accès du support.
          await refuseSupport(s.c, s.mandateId);
          const acc = (await s.c.query("SELECT id FROM bank_account WHERE id=$1 AND organization_id=$2 AND NOT archived", [cmd.bankAccountId, s.org])).rows[0];
          if (!acc) throw new AccessError("NO_BANK_ACCOUNT", 409);
          if (cmd.executionDate < brusselsDay()) throw new AccessError("EXECUTION_IN_PAST", 400);
          const ids = [...new Set(cmd.ids)];
          const ok = await s.c.query("SELECT id FROM expense_claim WHERE organization_id=$1 AND id=ANY($2::uuid[]) AND status='approved' FOR UPDATE", [s.org, ids]);
          if (ok.rowCount !== ids.length) throw new AccessError("CLAIM_STATE", 409);
          const id = (await s.c.query("SELECT gen_random_uuid() AS id")).rows[0].id as string;
          await s.c.query("INSERT INTO expense_batch(id,organization_id,bank_account_id,message_id,execution_date,created_by) VALUES($1,$2,$3,$4,$5,$6)", [
            id,
            s.org,
            cmd.bankAccountId,
            batchMessageId(brusselsDay(), id),
            cmd.executionDate,
            s.userId,
          ]);
          await s.c.query("UPDATE expense_claim SET status='batched',batch_id=$3 WHERE organization_id=$1 AND id=ANY($2::uuid[])", [s.org, ids, id]);
          await audit(s.c, s.org, s.userId, "expense.batch", id, { count: ids.length });
          return { id };
        }
        case "cancelBatch": {
          const b = await s.c.query("UPDATE expense_batch SET status='cancelled',closed_at=now() WHERE id=$1 AND organization_id=$2 AND status='open' RETURNING id", [cmd.batchId, s.org]);
          if (!b.rowCount) throw new AccessError("BATCH_STATE", 409);
          await s.c.query("UPDATE expense_claim SET status='approved',batch_id=NULL WHERE batch_id=$1 AND organization_id=$2", [cmd.batchId, s.org]);
          await audit(s.c, s.org, s.userId, "expense.batch_cancel", cmd.batchId);
          return { id: cmd.batchId };
        }
        case "markPaid": {
          if (cmd.paidOn > brusselsDay()) throw new AccessError("CLAIM_IN_FUTURE", 400);
          const b = (await s.c.query("SELECT message_id FROM expense_batch WHERE id=$1 AND organization_id=$2 AND status='open' FOR UPDATE", [cmd.batchId, s.org])).rows[0] as { message_id: string } | undefined;
          if (!b) throw new AccessError("BATCH_STATE", 409);
          const claims = (
            await s.c.query(
              `SELECT k.id,k.label,k.category,k.amount_cents,k.payee_name,k.spent_on::text,u.name AS claimant,k.kind,k.days,k.km,k.vehicle,k.rate,d.name AS approver
                 FROM expense_claim k JOIN "user" u ON u.id=k.claimant_id LEFT JOIN "user" d ON d.id=k.decided_by WHERE k.batch_id=$1 AND k.organization_id=$2 AND k.status='batched' ORDER BY k.created_at FOR UPDATE OF k`,
              [cmd.batchId, s.org],
            )
          ).rows as {
            id: string;
            label: string;
            category: string;
            amount_cents: number;
            payee_name: string;
            spent_on: string;
            claimant: string;
            kind: "actual" | "flat" | "mileage";
            days: number | null;
            km: number | null;
            vehicle: "car" | "bike" | null;
            rate: number | null;
            approver: string | null;
          }[];
          const club = (await s.c.query("SELECT name FROM organization WHERE id=$1", [s.org])).rows[0].name as string;
          const lang = (await s.c.query("SELECT locale FROM person WHERE user_id=$1", [s.userId])).rows[0]?.locale as string | undefined;
          const locale = lang && isLocale(lang) ? lang : "fr";
          for (const k of claims) {
            // Une dépense au livre par note, avec sa pièce : le déclencheur du livre refuse une date close.
            const t = (
              await s.c.query(
                `INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,counterparty,reference,notes,created_by,auto_source,auto_ref)
                 VALUES($1,$2,$3,'out',$4,$5,'transfer',$6,$7,$8,$9,'expenseClaim',$10) RETURNING id`,
                [s.org, cmd.paidOn, `${k.label} (${k.claimant})`.slice(0, 160), k.category, k.amount_cents, k.payee_name, b.message_id, `${k.spent_on}`, s.userId, k.id],
              )
            ).rows[0].id as string;
            await s.c.query(
              "INSERT INTO finance_receipt(organization_id,transaction_id,filename,media_type,content,uploaded_by) SELECT organization_id,$2,filename,media_type,content,$3 FROM expense_claim_file WHERE claim_id=$1",
              [k.id, t, s.userId],
            );
            await s.c.query("DELETE FROM expense_claim_file WHERE claim_id=$1", [k.id]);
            // Un forfait ou des kilomètres sans ticket : le décompte devient la pièce de l'écriture.
            const has = (await s.c.query("SELECT 1 FROM finance_receipt WHERE transaction_id=$1 AND removed_at IS NULL", [t])).rowCount;
            if (!has && k.kind !== "actual" && k.rate !== null) {
              const pdf = statementPdf(
                { club, volunteer: k.claimant, spentOn: k.spent_on, label: k.label, kind: k.kind, days: k.days, km: k.km, vehicle: k.vehicle, rate: k.rate, amountCents: k.amount_cents, approvedBy: k.approver ?? "", paidOn: cmd.paidOn, batch: b.message_id },
                locale,
              );
              await s.c.query("INSERT INTO finance_receipt(organization_id,transaction_id,filename,media_type,content,uploaded_by) VALUES($1,$2,$3,'application/pdf',$4,$5)", [
                s.org,
                t,
                `decompte-${k.spent_on}.pdf`,
                Buffer.from(pdf),
                s.userId,
              ]);
            }
            await s.c.query("UPDATE expense_claim SET status='paid',transaction_id=$2 WHERE id=$1", [k.id, t]);
          }
          await s.c.query("UPDATE expense_batch SET status='paid',paid_on=$3,paid_by=$4,closed_at=now() WHERE id=$1 AND organization_id=$2", [cmd.batchId, s.org, cmd.paidOn, s.userId]);
          await audit(s.c, s.org, s.userId, "expense.paid", cmd.batchId, { count: claims.length });
          return { id: cmd.batchId, count: claims.length };
        }
        case "setRegime": {
          // Le volontaire doit être du club.
          const known = await s.c.query("SELECT 1 FROM organization_membership WHERE organization_id=$1 AND user_id=$2", [s.org, cmd.userId]);
          if (!known.rowCount) throw new AccessError("NOT_FOUND", 404);
          const usage = await usageOf(s.c, s.org, cmd.userId, cmd.year);
          const blocker = regimeBlocker(cmd.regime, usage);
          if (blocker) throw new AccessError(blocker, 409);
          // Repasser du plafond majoré au plafond normal ne doit pas cacher un dépassement.
          const cap = (cmd.sport ? volunteerLimits(cmd.year).sport : volunteerLimits(cmd.year).year)?.value ?? null;
          if (cmd.regime === "flat" && cap !== null && usage.flatCents > cap) throw new AccessError("VOLUNTEER_CAP", 409);
          await s.c.query(
            `INSERT INTO volunteer_regime(organization_id,user_id,year,regime,sport,set_by) VALUES($1,$2,$3,$4,$5,$6)
             ON CONFLICT (organization_id,user_id,year) DO UPDATE SET regime=EXCLUDED.regime,sport=EXCLUDED.sport,set_by=EXCLUDED.set_by,set_at=now()`,
            [s.org, cmd.userId, cmd.year, cmd.regime, cmd.sport, s.userId],
          );
          await audit(s.c, s.org, s.userId, "expense.regime", cmd.userId, { year: cmd.year, regime: cmd.regime, sport: cmd.sport });
          return { id: cmd.userId };
        }
        case "setThreshold": {
          // Le seuil décide qui peut valider : seule la présidence le change.
          if (!s.president) throw new AccessError("FORBIDDEN");
          await s.c.query("UPDATE organization SET expense_threshold_cents=$2 WHERE id=$1", [s.org, cmd.thresholdCents]);
          await audit(s.c, s.org, s.userId, "expense.threshold", s.org, { thresholdCents: cmd.thresholdCents });
          return { id: s.org };
        }
      }
    },
    org,
  );
}

/** Le fichier pain.001 d'un lot, à importer dans la banque. */
export async function batchFile(db: Pool, p: Principal, batchId: string) {
  return scope(db, p, "manage", false, async (s) => {
    const b = (
      await s.c.query(
        `SELECT b.id,b.message_id,b.execution_date::text,b.created_at,a.iban,a.bic,a.holder,o.name AS org_name FROM expense_batch b JOIN bank_account a ON a.id=b.bank_account_id JOIN organization o ON o.id=b.organization_id WHERE b.id=$1 AND b.organization_id=$2 AND b.status<>'cancelled'`,
        [batchId, s.org],
      )
    ).rows[0] as { message_id: string; execution_date: string; created_at: Date; iban: string; bic: string; holder: string; org_name: string } | undefined;
    if (!b) throw new AccessError("NOT_FOUND", 404);
    const claims = (await s.c.query("SELECT id,label,spent_on::text,amount_cents,payee_name,payee_iban FROM expense_claim WHERE batch_id=$1 ORDER BY created_at", [batchId])).rows as {
      id: string;
      label: string;
      spent_on: string;
      amount_cents: number;
      payee_name: string;
      payee_iban: string;
    }[];
    await audit(s.c, s.org, s.userId, "expense.batch_file", batchId);
    return {
      filename: `${b.message_id}.xml`,
      xml: buildPain001({
        messageId: b.message_id,
        createdAt: new Date(b.created_at),
        debtor: { name: b.holder || b.org_name, iban: b.iban, bic: b.bic || null },
        executionDate: b.execution_date,
        payments: claims.map((k) => ({ endToEndId: k.id.replace(/-/g, ""), name: k.payee_name, iban: k.payee_iban, amountCents: k.amount_cents, remittance: remittanceOf(k.label, k.spent_on) })),
      }),
    };
  });
}
