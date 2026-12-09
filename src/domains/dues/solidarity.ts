import type { Pool, PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  account,
  active,
  AccessError,
  refuseSupport,
  type Principal,
} from "../access/service";
import { mfaSatisfied } from "../../lib/security-policy";
import { ownProfiles } from "../calendar/access";
import { seal, unseal } from "../notifications/crypto";
import { log, writeSchedule } from "./core";

/**
 * Finances aux normes ASBL, étape 6 : l'aide solidaire sur une cotisation.
 *
 * Une demande d'aide est ce qu'une famille dit de plus difficile au club.
 * Trois règles, tenues ici :
 *  1. une seule instance la lit : la présidence du club. Ni l'entraîneur qui
 *     croisera l'enfant samedi, ni le trésorier, qui ne voit qu'une réduction ;
 *  2. pas de justificatif, le message est facultatif, chiffré avec la clé des
 *     données et effacé à la réponse : il ne reste que la décision ;
 *  3. la réduction accordée porte un motif neutre sur la cotisation : le
 *     montant se voit partout où la cotisation se voit, la raison nulle part.
 *
 * Ce n'est pas le « tarif solidaire » de la plateforme (remise accordée à un
 * club sur son abonnement, hub étape 8, table billing_solidarity).
 */
export const NEUTRAL_REASON = "Réduction accordée par la présidence";

const id = z.uuid();
const answer = z.string().trim().max(1000).default("");
export const solidarityCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request"),
    receivableId: id,
    message: z.string().trim().max(1000).default(""),
  }),
  z.object({ action: z.literal("withdraw"), id }),
  z.object({
    action: z.literal("grant"),
    id,
    amountCents: z.number().int().min(1).max(100000000),
    answer,
  }),
  z.object({ action: z.literal("decline"), id, answer }),
]);
export type SolidarityCommand = z.infer<typeof solidarityCommand>;

type Ctx = {
  c: PoolClient;
  org: string;
  userId: string;
  mandateId: string;
  president: boolean;
  own: string[];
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
    if (expected && expected !== a.organization_id)
      throw new AccessError("CONTEXT_CHANGED", 409);
    if (a.kind !== "club") throw new AccessError("CLUB_ONLY");
    const user = await account(c, p);
    // La présidence lit les demandes : avec la double authentification, et jamais depuis un accès du support.
    const president =
      a.role === "club_president" &&
      mfaSatisfied(!!user.twoFactorEnabled) &&
      !(await refuseSupport(c, a.id).then(
        () => false,
        () => true,
      ));
    const own = [
      ...(await ownProfiles(c, {
        ...a,
        twoFactorEnabled: !!user.twoFactorEnabled,
      })),
    ];
    const out = await fn({
      c,
      org: a.organization_id,
      userId: p.userId,
      mandateId: a.id,
      president,
      own,
    });
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK");
    if ((e as { code?: string }).code === "23505")
      throw new AccessError("SOLIDARITY_PENDING", 409);
    throw e;
  } finally {
    c.release();
  }
}

const aad = (requestId: string) => "solidarity:" + requestId;
const paidSql =
  "(SELECT COALESCE(sum(t.amount_cents),0)::int FROM finance_transaction t WHERE t.receivable_id=d.id AND t.cancelled_at IS NULL AND t.direction='in')";

type Row = {
  id: string;
  receivable_id: string;
  status: "open" | "granted" | "declined" | "withdrawn";
  message_sealed: string | null;
  granted_cents: number | null;
  answer: string;
  answered_at: string | null;
  created_at: string;
  full_name: string;
  season_name: string;
  category: string;
  net_cents: number;
  paid_cents: number;
  mine: boolean;
};

/**
 * Pour la présidence : les demandes ouvertes, avec leur message, et le bilan
 * des aides accordées. Pour une famille : ses propres demandes et leur réponse.
 * Les autres (trésorier, entraîneur) ne reçoivent rien.
 */
export async function solidarityView(db: Pool, p: Principal) {
  return scope(db, p, false, async (s) => {
    const rows = (
      await s.c.query(
        `SELECT r.id,r.receivable_id,r.status,r.message_sealed,r.granted_cents,r.answer,r.answered_at::text,r.created_at::text,
                cp.full_name,se.name AS season_name,d.category,d.net_cents,${paidSql} AS paid_cents,
                (r.requested_by=$2 OR d.profile_id=ANY($3::uuid[])) AS mine
           FROM solidarity_request r JOIN dues_receivable d ON d.id=r.receivable_id AND d.organization_id=r.organization_id
           JOIN club_person cp ON cp.id=d.profile_id JOIN season se ON se.id=d.season_id
          WHERE r.organization_id=$1 AND ($4 OR r.requested_by=$2 OR d.profile_id=ANY($3::uuid[]))
          ORDER BY r.status<>'open',r.created_at DESC LIMIT 300`,
        [s.org, s.userId, s.own, s.president],
      )
    ).rows as Row[];
    const shape = (r: Row, withMessage: boolean) => ({
      id: r.id,
      receivableId: r.receivable_id,
      status: r.status,
      grantedCents: r.granted_cents,
      answer: r.answer,
      answeredAt: r.answered_at,
      createdAt: r.created_at,
      person: r.full_name,
      season: r.season_name,
      category: r.category,
      leftCents: r.net_cents - r.paid_cents,
      message:
        withMessage && r.message_sealed
          ? unseal<string>(r.message_sealed, aad(r.id))
          : null,
    });
    const mine = rows.filter((r) => r.mine).map((r) => shape(r, true));
    const club = s.president ? rows.map((r) => shape(r, true)) : [];
    // Ce que la famille peut encore demander : ses cotisations ouvertes, avec un reste, sans demande en cours.
    const requestable = (
      await s.c.query(
        `SELECT d.id,cp.full_name AS person,se.name AS season,d.category,d.net_cents-${paidSql} AS left_cents
           FROM dues_receivable d JOIN club_person cp ON cp.id=d.profile_id JOIN season se ON se.id=d.season_id
          WHERE d.organization_id=$1 AND d.profile_id=ANY($2::uuid[]) AND d.status='open'
            AND NOT EXISTS (SELECT 1 FROM solidarity_request r WHERE r.receivable_id=d.id AND r.status='open')
          ORDER BY se.starts_on DESC,cp.full_name`,
        [s.org, s.own],
      )
    ).rows.filter((r) => r.left_cents > 0) as {
      id: string;
      person: string;
      season: string;
      category: string;
      left_cents: number;
    }[];
    return {
      organizationId: s.org,
      president: s.president,
      requestable,
      mine,
      inbox: club.filter((r) => r.status === "open"),
      answered: club.filter((r) => r.status !== "open").slice(0, 50),
      granted: {
        count: club.filter((r) => r.status === "granted").length,
        cents: club.reduce((n, r) => n + (r.grantedCents ?? 0), 0),
      },
    };
  });
}

export async function solidarityExecute(
  db: Pool,
  p: Principal,
  input: SolidarityCommand,
  expected: string,
) {
  const cmd = solidarityCommand.parse(input);
  return scope(
    db,
    p,
    true,
    async (s) => {
      if (cmd.action === "request") {
        const d = (
          await s.c.query(
            `SELECT d.id,d.profile_id,d.status,d.net_cents,${paidSql} AS paid FROM dues_receivable d WHERE d.id=$1 AND d.organization_id=$2 FOR UPDATE`,
            [cmd.receivableId, s.org],
          )
        ).rows[0] as
          | {
              id: string;
              profile_id: string;
              status: string;
              net_cents: number;
              paid: number;
            }
          | undefined;
        // Seulement pour soi ou un enfant qu'on représente : une demande au nom d'une autre famille serait lue par la présidence.
        if (!d || !s.own.includes(d.profile_id))
          throw new AccessError("NOT_FOUND", 404);
        if (d.status !== "open" || d.net_cents - d.paid <= 0)
          throw new AccessError("NOTHING_DUE", 409);
        const rid = randomUUID();
        await s.c.query(
          "INSERT INTO solidarity_request(id,organization_id,receivable_id,requested_by,message_sealed) VALUES($1,$2,$3,$4,$5)",
          [
            rid,
            s.org,
            d.id,
            s.userId,
            cmd.message ? seal(cmd.message, aad(rid)) : null,
          ],
        );
        // Le journal dit qu'une demande existe, jamais ce qu'elle dit ni pour qui.
        await s.c.query(
          "INSERT INTO audit_log(organization_id,actor_id,action,target_id) VALUES($1,$2,'dues.solidarity.request',$3)",
          [s.org, s.userId, rid],
        );
        return { id: rid };
      }
      const r = (
        await s.c.query(
          "SELECT id,receivable_id,status,requested_by FROM solidarity_request WHERE id=$1 AND organization_id=$2 FOR UPDATE",
          [cmd.id, s.org],
        )
      ).rows[0] as
        | {
            id: string;
            receivable_id: string;
            status: string;
            requested_by: string;
          }
        | undefined;
      if (!r) throw new AccessError("NOT_FOUND", 404);
      if (r.status !== "open") throw new AccessError("INVALID_TRANSITION", 409);
      if (cmd.action === "withdraw") {
        if (r.requested_by !== s.userId)
          throw new AccessError("NOT_FOUND", 404);
        await s.c.query(
          "UPDATE solidarity_request SET status='withdrawn',message_sealed=NULL,answered_at=now() WHERE id=$1",
          [r.id],
        );
        return { id: r.id };
      }
      if (!s.president) throw new AccessError("FORBIDDEN");
      if (cmd.action === "decline") {
        await s.c.query(
          "UPDATE solidarity_request SET status='declined',answer=$2,answered_by=$3,answered_at=now(),message_sealed=NULL WHERE id=$1",
          [r.id, cmd.answer, s.userId],
        );
        await s.c.query(
          "INSERT INTO audit_log(organization_id,actor_id,action,target_id) VALUES($1,$2,'dues.solidarity.decline',$3)",
          [s.org, s.userId, r.id],
        );
        return { id: r.id };
      }
      const d = (
        await s.c.query(
          `SELECT d.id,d.plan_id,d.status,d.gross_cents,d.discount_cents,d.net_cents,d.reason,${paidSql} AS paid,
                  (SELECT count(*)::int FROM dues_installment i WHERE i.receivable_id=d.id) AS installments,
                  (SELECT min(due_on)::text FROM dues_installment i WHERE i.receivable_id=d.id) AS first_due
             FROM dues_receivable d WHERE d.id=$1 AND d.organization_id=$2 FOR UPDATE`,
          [r.receivable_id, s.org],
        )
      ).rows[0] as {
        id: string;
        plan_id: string;
        status: string;
        gross_cents: number;
        discount_cents: number;
        net_cents: number;
        reason: string;
        paid: number;
        installments: number;
        first_due: string | null;
      };
      // Jamais plus que ce qui reste à payer : ce qui est payé est payé, une aide ne rembourse pas.
      if (d.status !== "open" || cmd.amountCents > d.net_cents - d.paid)
        throw new AccessError("SOLIDARITY_TOO_MUCH", 409);
      const net = d.net_cents - cmd.amountCents;
      // Sans rang de fratrie, comme une exemption : la règle des fratries ne réécrit plus la réduction.
      await s.c.query(
        "UPDATE dues_receivable SET discount_cents=discount_cents+$2,reason=$3,sibling_rank=NULL,version=version+1 WHERE id=$1",
        [
          d.id,
          cmd.amountCents,
          d.reason.trim().length >= 5 ? d.reason : NEUTRAL_REASON,
        ],
      );
      if (d.installments && d.first_due)
        await writeSchedule(
          { c: s.c, org: s.org, userId: s.userId },
          d.id,
          net,
          d.installments,
          d.first_due,
        );
      await log(
        { c: s.c, org: s.org, userId: s.userId },
        "discount",
        d.plan_id,
        d.id,
        { discount_cents: d.discount_cents, net_cents: d.net_cents },
        { discount_cents: d.discount_cents + cmd.amountCents, net_cents: net },
        NEUTRAL_REASON,
      );
      await s.c.query(
        "UPDATE solidarity_request SET status='granted',granted_cents=$2,answer=$3,answered_by=$4,answered_at=now(),message_sealed=NULL WHERE id=$1",
        [r.id, cmd.amountCents, cmd.answer, s.userId],
      );
      return { id: r.id, netCents: net };
    },
    expected,
  );
}
