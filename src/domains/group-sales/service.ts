import type { Pool, PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import {
  account,
  active,
  audit,
  AccessError,
  refuseSupport,
  type Principal,
} from "../access/service";
import { moneyRights } from "../access/policy";
import { mfaSatisfied } from "../../lib/security-policy";
import { autoEntry, cancelAuto } from "../finance/auto";
import {
  allocationBalance,
  allocationBlocker,
  returnBlocker,
  saleEntryLabel,
  saleSummary,
  type GroupSaleCommand,
} from "./schema";

/**
 * Finances aux normes ASBL, étape 7 : les ventes groupées. La trésorerie
 * (« Gérer les cotisations ») crée la vente, confie le stock aux équipes ou
 * aux personnes et note les retours ; chaque versement est une recette
 * numérotée du livre. Les lecteurs de l'argent voient tout, sans rien changer.
 */
type Ctx = {
  c: PoolClient;
  org: string;
  userId: string;
  mandateId: string;
  manage: boolean;
};

async function scope<T>(
  db: Pool,
  p: Principal,
  write: boolean,
  fn: (s: Ctx) => Promise<T>,
  expected?: string,
) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL TIME ZONE 'Europe/Brussels'");
    const a = await active(c, p);
    await c.query(
      `SELECT id FROM organization WHERE id=$1 FOR ${write ? "UPDATE" : "SHARE"}`,
      [a.organization_id],
    );
    const user = await account(c, p);
    if (expected && expected !== a.organization_id)
      throw new AccessError("CONTEXT_CHANGED", 409);
    if (a.kind !== "club") throw new AccessError("CLUB_ONLY");
    const money = moneyRights(a);
    if (write ? !money.manage : !money.read) throw new AccessError("FORBIDDEN");
    // Comme le livre : l'argent passe par la double authentification.
    if (!mfaSatisfied(!!user.twoFactorEnabled))
      throw new AccessError("MFA_REQUIRED");
    const out = await fn({
      c,
      org: a.organization_id,
      userId: p.userId,
      mandateId: a.id,
      manage: money.manage,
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

type SaleRow = {
  id: string;
  name: string;
  item_label: string;
  unit_price_cents: number;
  unit_cost_cents: number | null;
  total_quantity: number;
  supplier_name: string;
  supplier_invoice_cents: number | null;
  closed_at: string | null;
  created_at: string;
};
type ReturnRow = {
  id: string;
  allocation_id: string;
  returned_quantity: number;
  paid_cents: number;
  method: "cash" | "transfer";
  occurred_on: string;
  note: string;
  cancelled_at: string | null;
  entry_no: number | null;
  by_name: string;
};
type AllocationRow = {
  id: string;
  sale_id: string;
  team_id: string | null;
  person_id: string | null;
  holder_name: string;
  quantity: number;
};

async function load(c: PoolClient, org: string) {
  const sales = (
    await c.query(
      "SELECT id,name,item_label,unit_price_cents,unit_cost_cents,total_quantity,supplier_name,supplier_invoice_cents,closed_at,created_at FROM group_sale WHERE organization_id=$1 ORDER BY closed_at IS NOT NULL, created_at DESC",
      [org],
    )
  ).rows as SaleRow[];
  const ids = sales.map((s) => s.id);
  const allocations = (
    await c.query(
      "SELECT id,sale_id,team_id,person_id,holder_name,quantity FROM group_sale_allocation WHERE sale_id=ANY($1::uuid[]) ORDER BY holder_name, created_at",
      [ids],
    )
  ).rows as AllocationRow[];
  const returns = (
    await c.query(
      `SELECT r.id,r.allocation_id,r.returned_quantity,r.paid_cents,r.method,to_char(r.occurred_on,'YYYY-MM-DD') AS occurred_on,r.note,r.cancelled_at,t.entry_no,COALESCE(u.name,'') AS by_name
         FROM group_sale_return r JOIN group_sale_allocation a ON a.id=r.allocation_id
         LEFT JOIN finance_transaction t ON t.id=r.transaction_id
         LEFT JOIN "user" u ON u.id=r.created_by
        WHERE a.sale_id=ANY($1::uuid[]) ORDER BY r.occurred_on, r.created_at`,
      [ids],
    )
  ).rows as ReturnRow[];
  return sales.map((s) => {
    const mine = allocations
      .filter((a) => a.sale_id === s.id)
      .map((a) => {
        const rs = returns.filter((r) => r.allocation_id === a.id);
        return {
          ...a,
          returns: rs,
          balance: allocationBalance(
            { quantity: a.quantity, returns: rs },
            s.unit_price_cents,
          ),
        };
      });
    return {
      ...s,
      allocations: mine,
      summary: saleSummary({ ...s, allocations: mine }),
    };
  });
}

export async function groupSalesView(db: Pool, p: Principal) {
  return scope(db, p, false, async (s) => ({
    organizationId: s.org,
    manage: s.manage,
    sales: await load(s.c, s.org),
    teams: s.manage
      ? ((
          await s.c.query(
            "SELECT id,name FROM team WHERE organization_id=$1 AND NOT archived ORDER BY name",
            [s.org],
          )
        ).rows as { id: string; name: string }[])
      : [],
    people: s.manage
      ? ((
          await s.c.query(
            "SELECT id,full_name FROM club_person WHERE organization_id=$1 AND status='active' ORDER BY full_name",
            [s.org],
          )
        ).rows as { id: string; full_name: string }[])
      : [],
  }));
}

async function saleOf(c: PoolClient, org: string, id: string) {
  const sale = (
    await c.query(
      "SELECT id,name,unit_price_cents,total_quantity,unit_cost_cents,supplier_invoice_cents,closed_at FROM group_sale WHERE id=$1 AND organization_id=$2 FOR UPDATE",
      [id, org],
    )
  ).rows[0] as
    | Pick<
        SaleRow,
        | "id"
        | "name"
        | "unit_price_cents"
        | "total_quantity"
        | "unit_cost_cents"
        | "supplier_invoice_cents"
        | "closed_at"
      >
    | undefined;
  if (!sale) throw new AccessError("NOT_FOUND", 404);
  return sale;
}
async function allocationsOf(c: PoolClient, saleId: string) {
  const rows = (
    await c.query(
      "SELECT id,quantity,holder_name FROM group_sale_allocation WHERE sale_id=$1",
      [saleId],
    )
  ).rows as { id: string; quantity: number; holder_name: string }[];
  const returns = (
    await c.query(
      "SELECT allocation_id,returned_quantity,paid_cents,cancelled_at FROM group_sale_return WHERE allocation_id=ANY($1::uuid[])",
      [rows.map((r) => r.id)],
    )
  ).rows as {
    allocation_id: string;
    returned_quantity: number;
    paid_cents: number;
    cancelled_at: string | null;
  }[];
  return rows.map((r) => ({
    ...r,
    returns: returns.filter((x) => x.allocation_id === r.id),
  }));
}
async function allocationOf(c: PoolClient, org: string, id: string) {
  const a = (
    await c.query(
      "SELECT a.id,a.sale_id,a.quantity,a.holder_name FROM group_sale_allocation a JOIN group_sale s ON s.id=a.sale_id WHERE a.id=$1 AND s.organization_id=$2",
      [id, org],
    )
  ).rows[0] as
    | { id: string; sale_id: string; quantity: number; holder_name: string }
    | undefined;
  if (!a) throw new AccessError("NOT_FOUND", 404);
  return a;
}
const open = (sale: { closed_at: string | null }) => {
  if (sale.closed_at) throw new AccessError("SALE_CLOSED", 409);
};

export async function groupSalesExecute(
  db: Pool,
  p: Principal,
  cmd: GroupSaleCommand,
  expected: string,
) {
  return scope(
    db,
    p,
    true,
    async (s) => {
      switch (cmd.action) {
        case "sale": {
          const values = [
            cmd.name,
            cmd.itemLabel,
            cmd.unitPriceCents,
            cmd.unitCostCents,
            cmd.totalQuantity,
            cmd.supplierName,
            cmd.supplierInvoiceCents,
          ];
          if (!cmd.id) {
            const id = (
              await s.c.query(
                "INSERT INTO group_sale(organization_id,name,item_label,unit_price_cents,unit_cost_cents,total_quantity,supplier_name,supplier_invoice_cents,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
                [s.org, ...values, s.userId],
              )
            ).rows[0].id as string;
            await audit(s.c, s.org, s.userId, "groupSale.create", id, {
              quantity: cmd.totalQuantity,
              unitPriceCents: cmd.unitPriceCents,
            });
            return { id };
          }
          const sale = await saleOf(s.c, s.org, cmd.id);
          open(sale);
          const parts = await allocationsOf(s.c, sale.id);
          // Le prix fait le reste dû de chacun : il ne change plus dès qu'un retour existe.
          if (
            cmd.unitPriceCents !== sale.unit_price_cents &&
            parts.some((a) => a.returns.some((r) => !r.cancelled_at))
          )
            throw new AccessError("SALE_PRICE_FIXED", 409);
          const given = parts.reduce((t, a) => t + a.quantity, 0);
          if (cmd.totalQuantity < given)
            throw new AccessError("STOCK_TOO_SMALL", 409);
          await s.c.query(
            "UPDATE group_sale SET name=$3,item_label=$4,unit_price_cents=$5,unit_cost_cents=$6,total_quantity=$7,supplier_name=$8,supplier_invoice_cents=$9 WHERE id=$1 AND organization_id=$2",
            [sale.id, s.org, ...values],
          );
          await audit(s.c, s.org, s.userId, "groupSale.update", sale.id);
          return { id: sale.id };
        }
        case "close": {
          await saleOf(s.c, s.org, cmd.id);
          await s.c.query(
            "UPDATE group_sale SET closed_at=CASE WHEN $3 THEN now() END WHERE id=$1 AND organization_id=$2",
            [cmd.id, s.org, cmd.closed],
          );
          await audit(
            s.c,
            s.org,
            s.userId,
            cmd.closed ? "groupSale.close" : "groupSale.reopen",
            cmd.id,
          );
          return { id: cmd.id };
        }
        case "delete": {
          await saleOf(s.c, s.org, cmd.id);
          // Une vente qui a déjà une recette au livre ne s'efface pas : elle se clôture.
          const money = await s.c.query(
            "SELECT 1 FROM group_sale_return r JOIN group_sale_allocation a ON a.id=r.allocation_id WHERE a.sale_id=$1 AND r.transaction_id IS NOT NULL LIMIT 1",
            [cmd.id],
          );
          if (money.rowCount) throw new AccessError("SALE_HAS_PAYMENTS", 409);
          await s.c.query(
            "DELETE FROM group_sale WHERE id=$1 AND organization_id=$2",
            [cmd.id, s.org],
          );
          await audit(s.c, s.org, s.userId, "groupSale.delete", cmd.id);
          return { id: cmd.id };
        }
        case "allocate": {
          const sale = await saleOf(s.c, s.org, cmd.saleId);
          open(sale);
          const holder = cmd.teamId
            ? (
                await s.c.query(
                  "SELECT name FROM team WHERE id=$1 AND organization_id=$2",
                  [cmd.teamId, s.org],
                )
              ).rows[0]?.name
            : (
                await s.c.query(
                  "SELECT full_name AS name FROM club_person WHERE id=$1 AND organization_id=$2",
                  [cmd.personId, s.org],
                )
              ).rows[0]?.name;
          if (!holder) throw new AccessError("NOT_FOUND", 404);
          const summary = saleSummary({
            ...sale,
            allocations: await allocationsOf(s.c, sale.id),
          });
          const blocked = allocationBlocker(summary, cmd.quantity);
          if (blocked) throw new AccessError(blocked, 409);
          const id = (
            await s.c.query(
              "INSERT INTO group_sale_allocation(sale_id,team_id,person_id,holder_name,quantity,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
              [
                sale.id,
                cmd.teamId,
                cmd.personId,
                String(holder).slice(0, 160),
                cmd.quantity,
                s.userId,
              ],
            )
          ).rows[0].id as string;
          await audit(s.c, s.org, s.userId, "groupSale.allocate", id, {
            quantity: cmd.quantity,
          });
          return { id };
        }
        case "unallocate": {
          const a = await allocationOf(s.c, s.org, cmd.id);
          open(await saleOf(s.c, s.org, a.sale_id));
          // Une part qui a déjà un retour, même annulé, garde son histoire.
          if (
            (
              await s.c.query(
                "SELECT 1 FROM group_sale_return WHERE allocation_id=$1 LIMIT 1",
                [a.id],
              )
            ).rowCount
          )
            throw new AccessError("ALLOCATION_HAS_RETURNS", 409);
          await s.c.query("DELETE FROM group_sale_allocation WHERE id=$1", [
            a.id,
          ]);
          await audit(s.c, s.org, s.userId, "groupSale.unallocate", a.id);
          return { id: a.id };
        }
        case "return": {
          const a = await allocationOf(s.c, s.org, cmd.allocationId);
          const sale = await saleOf(s.c, s.org, a.sale_id);
          open(sale);
          const part = (await allocationsOf(s.c, sale.id)).find(
            (x) => x.id === a.id,
          )!;
          const blocked = returnBlocker(
            allocationBalance(part, sale.unit_price_cents),
            cmd.returnedQuantity,
          );
          if (blocked) throw new AccessError(blocked, 409);
          const id = randomUUID();
          let transactionId: string | null = null;
          if (cmd.paidCents > 0) {
            // L'argent reçu par un accès du support n'entre pas au livre.
            await refuseSupport(s.c, s.mandateId);
            transactionId = await autoEntry(s.c, {
              org: s.org,
              source: "groupSale",
              ref: id,
              direction: "in",
              category: "event",
              method: cmd.method,
              amountCents: cmd.paidCents,
              label: saleEntryLabel(sale.name, a.holder_name),
              counterparty: a.holder_name,
              occurredOn: cmd.occurredOn,
              by: s.userId,
            });
          }
          await s.c.query(
            "INSERT INTO group_sale_return(id,allocation_id,returned_quantity,paid_cents,method,occurred_on,note,transaction_id,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
            [
              id,
              a.id,
              cmd.returnedQuantity,
              cmd.paidCents,
              cmd.method,
              cmd.occurredOn,
              cmd.note,
              transactionId,
              s.userId,
            ],
          );
          await audit(s.c, s.org, s.userId, "groupSale.return", id, {
            returned: cmd.returnedQuantity,
            paidCents: cmd.paidCents,
          });
          return { id };
        }
        case "cancelReturn": {
          const r = (
            await s.c.query(
              "SELECT r.id,r.allocation_id,r.cancelled_at,r.transaction_id FROM group_sale_return r JOIN group_sale_allocation a ON a.id=r.allocation_id JOIN group_sale g ON g.id=a.sale_id WHERE r.id=$1 AND g.organization_id=$2 FOR UPDATE OF r",
              [cmd.id, s.org],
            )
          ).rows[0] as
            | {
                id: string;
                allocation_id: string;
                cancelled_at: string | null;
                transaction_id: string | null;
              }
            | undefined;
          if (!r) throw new AccessError("NOT_FOUND", 404);
          if (r.cancelled_at) return { id: r.id };
          const a = await allocationOf(s.c, s.org, r.allocation_id);
          open(await saleOf(s.c, s.org, a.sale_id));
          // Annuler la recette d'une période close est refusé par la base (PERIOD_CLOSED).
          if (r.transaction_id)
            await cancelAuto(
              s.c,
              s.org,
              "groupSale",
              r.id,
              s.userId,
              "Retour de vente groupée annulé",
            );
          await s.c.query(
            "UPDATE group_sale_return SET cancelled_at=now(),cancelled_by=$2 WHERE id=$1",
            [r.id, s.userId],
          );
          await audit(s.c, s.org, s.userId, "groupSale.cancelReturn", r.id);
          return { id: r.id };
        }
      }
    },
    expected,
  );
}

/**
 * Demande d'Alex (11/12/2026) : chaque entraîneur voit la part de son équipe,
 * en lecture seule. Ce que l'équipe a reçu, rendu, versé et doit encore ;
 * rien des autres équipes, ni du coût, ni du bénéfice, ni de qui a noté le
 * retour. Les lecteurs de l'argent voient la même chose pour toute équipe.
 * Une équipe sans part, ou une personne sans droit, reçoit une liste vide :
 * la fiche de l'équipe n'affiche alors rien.
 */
export async function teamSalesView(db: Pool, p: Principal, teamId: string) {
  const c = await db.connect();
  try {
    // Pas « READ ONLY » : active() peut écrire (choix du profil actif).
    await c.query("BEGIN");
    try {
      const out = await teamSales(c, p, teamId);
      await c.query("COMMIT");
      return out;
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
  } finally {
    // Toujours rendu au pool sans transaction ouverte : une lecture seule
    // laissée ouverte casserait la requête suivante de ce client.
    c.release();
  }
}
async function teamSales(c: PoolClient, p: Principal, teamId: string): Promise<{ sales: TeamSale[] }> {
  const none = { sales: [] as TeamSale[] };
  await c.query("SET LOCAL TIME ZONE 'Europe/Brussels'");
  const a = await active(c, p);
  const user = await account(c, p);
  if (a.kind !== "club" || !mfaSatisfied(!!user.twoFactorEnabled)) return none;
  if (!(await c.query("SELECT 1 FROM team WHERE id=$1 AND organization_id=$2", [teamId, a.organization_id])).rowCount) return none;
  const allowed =
    moneyRights(a).read ||
    (
      await c.query(
        `SELECT 1 FROM team_membership m JOIN club_person cp ON cp.id=m.profile_id JOIN person pe ON pe.id=cp.person_id
          WHERE m.organization_id=$1 AND m.team_id=$2 AND pe.user_id=$3 AND m.role IN ('coach','assistant') AND NOT m.cancelled AND (m.ends_on IS NULL OR m.ends_on>=CURRENT_DATE)
         UNION SELECT 1 FROM role_assignment WHERE id=$4 AND team_id=$2`,
        [a.organization_id, teamId, p.userId, a.id],
      )
    ).rowCount;
  if (!allowed) return none;
  const sales = (await load(c, a.organization_id))
    .map((s) => ({
      id: s.id,
      name: s.name,
      item_label: s.item_label,
      unit_price_cents: s.unit_price_cents,
      closed: !!s.closed_at,
      parts: s.allocations
        .filter((x) => x.team_id === teamId)
        .map((x) => ({
          id: x.id,
          quantity: x.quantity,
          balance: x.balance,
          returns: x.returns
            .filter((r) => !r.cancelled_at)
            .map((r) => ({ id: r.id, occurred_on: r.occurred_on, returned_quantity: r.returned_quantity, paid_cents: r.paid_cents, method: r.method })),
        })),
    }))
    .filter((s) => s.parts.length > 0);
  return { sales };
}
type TeamSale = {
  id: string;
  name: string;
  item_label: string;
  unit_price_cents: number;
  closed: boolean;
  parts: { id: string; quantity: number; balance: ReturnType<typeof allocationBalance>; returns: { id: string; occurred_on: string; returned_quantity: number; paid_cents: number; method: "cash" | "transfer" }[] }[];
};
