import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { escapeLike } from "../../lib/sql";
import { AccessError, type Principal } from "../access/service";
import { may, operatorScope, requireAccess } from "./service";

/**
 * Hub, step 3 (06/12/2026): the platform's own contact book. Its tables
 * (hub_contact, hub_exchange, hub_partner) belong to the platform; a club's
 * contact book (contact, contact_organization) is never read here.
 *
 * Clients are the organisations of the platform, read live: their card in the
 * book (status, next action, exchanges) is created the first time someone
 * writes on it. Prospects and others are written by hand, or came with the
 * migration (public organisations, never a person's name).
 *
 * Owner and support write; finance and read only read, without the e-mail and
 * phone of a person. Partners: owner and finance write.
 */
import { contactStatuses, disabilityTypes, eraseAfterYears, exchangeKinds, partnerPeriods } from "./contacts-shared";
export { contactStatuses, disabilityTypes, eraseAfterYears, exchangeKinds, partnerPeriods };

const text = (n: number) => z.string().trim().max(n).default("");
const day = z.union([z.literal(""), z.iso.date()]).default("");
export const contactFields = z.object({
  category: z.enum(["prospect", "other"]),
  kind: z.enum(["organization", "person"]),
  parentId: z.uuid().nullable().default(null),
  name: z.string().trim().min(1).max(160),
  orgType: text(60),
  role: text(80),
  sports: text(200),
  countryCode: z.union([z.literal(""), z.string().regex(/^([A-Z]{2}|INT)$/)]).default(""),
  region: text(80),
  disabilities: z.array(z.enum(disabilityTypes)).max(9).default([]),
  website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(200)]).default(""),
  email: z.union([z.literal(""), z.email().max(254)]).default(""),
  phone: text(40),
  status: z.enum(contactStatuses).default("to_contact"),
  nextAction: text(200),
  nextActionOn: day,
  legalBasis: z.enum(["legitimate_interest", "consent"]).default("legitimate_interest"),
  contactOk: z.boolean().default(true),
  source: text(200),
  toVerify: text(200),
  note: text(2000),
});
export const contactCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), ...contactFields.shape }),
  z.object({ action: z.literal("update"), id: z.uuid(), ...contactFields.shape }),
  /** A client's card: only the follow-up is written, the identity is the organisation's. */
  z.object({ action: z.literal("follow"), organizationId: z.uuid(), status: z.enum(contactStatuses), nextAction: text(200), nextActionOn: day, note: text(2000) }),
  z.object({ action: z.literal("delete"), id: z.uuid() }),
  z.object({ action: z.literal("exchange"), contactId: z.uuid().nullable().default(null), organizationId: z.uuid().nullable().default(null), kind: z.enum(exchangeKinds), happenedOn: day, summary: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("deleteExchange"), id: z.uuid() }),
]);
export type ContactCommand = z.infer<typeof contactCommand>;

export const partnerCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id: z.uuid().nullable().default(null),
    name: z.string().trim().min(1).max(120),
    service: text(200),
    costCents: z.number().int().min(0).max(100_000_000).nullable().default(null),
    period: z.enum(partnerPeriods).default("free"),
    contractUntil: day,
    noticeDays: z.number().int().min(0).max(365).default(30),
    touchesData: z.boolean().default(false),
    dataNote: text(500),
    website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(200)]).default(""),
    note: text(2000),
  }),
  z.object({ action: z.literal("end"), id: z.uuid(), endedOn: z.iso.date() }),
  z.object({ action: z.literal("reopen"), id: z.uuid() }),
]);
export type PartnerCommand = z.infer<typeof partnerCommand>;

export type ContactTab = "clients" | "prospects" | "others";
export type ContactRow = {
  id: string | null;
  organization_id: string | null;
  kind: "organization" | "person";
  name: string;
  org_type: string;
  sports: string;
  country: string;
  region: string;
  status: string;
  next_action: string;
  next_action_on: string | null;
  last_exchange_at: string | null;
  last_exchange_kind: string | null;
  last_exchange_by: string | null;
  people: number;
  to_verify: string;
  /** A person without news for three years: erase? */
  stale: boolean;
  /** Rows the book reads elsewhere (a pending request to join): not editable here. */
  request_id?: string;
};

const log = (c: PoolClient, operator: string, kind: string, payload: Record<string, unknown>, organizationId: string | null = null) =>
  c.query("INSERT INTO platform_action(operator_id,organization_id,kind,payload) VALUES($1,$2,$3,$4)", [operator, organizationId, kind, JSON.stringify(payload)]);
const lastExchange = `(SELECT e.kind FROM hub_exchange e WHERE e.contact_id=h.id ORDER BY e.happened_on DESC,e.created_at DESC LIMIT 1) AS last_exchange_kind,
  (SELECT u.name FROM hub_exchange e JOIN "user" u ON u.id=e.operator_id WHERE e.contact_id=h.id ORDER BY e.happened_on DESC,e.created_at DESC LIMIT 1) AS last_exchange_by`;
const stale = `(h.kind='person' AND h.category<>'client' AND COALESCE(h.last_exchange_at,h.created_at)<now()-make_interval(years => ${eraseAfterYears}))`;

/** A club's province is a code (transfer market); the book names it as Sportéa does. */
const provinceName = (col: string) =>
  `(CASE ${col} WHEN 'antwerp' THEN 'Anvers' WHEN 'flemish_brabant' THEN 'Brabant flamand' WHEN 'walloon_brabant' THEN 'Brabant wallon' WHEN 'west_flanders' THEN 'Flandre-Occidentale' WHEN 'east_flanders' THEN 'Flandre-Orientale' WHEN 'hainaut' THEN 'Hainaut' WHEN 'liege' THEN 'Liège' WHEN 'limburg' THEN 'Limbourg' WHEN 'luxembourg' THEN 'Luxembourg' WHEN 'namur' THEN 'Namur' WHEN 'brussels' THEN 'Bruxelles' ELSE '' END)`;

export type ContactFilters = { tab: ContactTab; q: string; country: string; region: string; disability: string; status: string };

/** One tab of the book, with what its filters offer. */
export async function contactList(db: Pool, p: Principal, f: ContactFilters) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "contacts");
    const q = escapeLike(f.q.trim().slice(0, 80)),
      country = /^([A-Z]{2}|INT)$/.test(f.country) ? f.country : "",
      region = f.region.slice(0, 80),
      disability = (disabilityTypes as readonly string[]).includes(f.disability) ? f.disability : "",
      status = (contactStatuses as readonly string[]).includes(f.status) ? f.status : "";
    let rows: ContactRow[];
    if (f.tab === "clients") {
      // The organisations of the platform, live; the demonstration is not a client.
      rows = (
        await c.query(
          `SELECT h.id,o.id AS organization_id,'organization' AS kind,o.name,o.kind AS org_type,o.sport AS sports,o.country_code AS country,COALESCE(NULLIF(h.region,''),${provinceName("o.province")}) AS region,
                  COALESCE(h.status,'client') AS status,COALESCE(h.next_action,'') AS next_action,h.next_action_on::text,h.last_exchange_at,${lastExchange},
                  (SELECT count(*)::int FROM hub_contact x WHERE x.parent_id=h.id) AS people,'' AS to_verify,false AS stale
             FROM organization o LEFT JOIN hub_contact h ON h.organization_id=o.id
            WHERE NOT o.is_demo AND o.kind IN ('club','federation') AND ($1='' OR o.name ILIKE '%'||$1||'%') AND ($2='' OR o.country_code=$2)
              AND ($3='' OR COALESCE(NULLIF(h.region,''),${provinceName("o.province")})=$3) AND ($4='' OR $4=ANY(COALESCE(h.disabilities,'{}'))) AND ($5='' OR COALESCE(h.status,'client')=$5)
            ORDER BY h.next_action_on NULLS LAST,lower(o.name) LIMIT 500`,
          [q, country, region, disability, status],
        )
      ).rows;
    } else {
      const category = f.tab === "prospects" ? "prospect" : "other";
      rows = (
        await c.query(
          `SELECT h.id,h.organization_id,h.kind,h.name,h.org_type,h.sports,h.country_code AS country,h.region,h.status,h.next_action,h.next_action_on::text,h.last_exchange_at,${lastExchange},
                  (SELECT count(*)::int FROM hub_contact x WHERE x.parent_id=h.id) AS people,h.to_verify,${stale} AS stale
             FROM hub_contact h
            WHERE h.category=$6 AND h.parent_id IS NULL AND ($1='' OR h.name ILIKE '%'||$1||'%' OR h.sports ILIKE '%'||$1||'%') AND ($2='' OR h.country_code=$2) AND ($3='' OR h.region=$3)
              AND ($4='' OR $4=ANY(h.disabilities)) AND ($5='' OR h.status=$5)
            ORDER BY h.next_action_on NULLS LAST,lower(h.name) LIMIT 500`,
          [q, country, region, disability, status, category],
        )
      ).rows;
      if (f.tab === "prospects" && !region && !disability && (!status || status === "talking")) {
        // The clubs asking to join (step 2 of the console): prospects « en discussion », decided in their own page.
        const asks = (
          await c.query(
            `SELECT r.id AS request_id,r.club_name AS name,r.country_code AS country,r.created_at FROM club_request r
              WHERE r.state='pending' AND ($1='' OR r.club_name ILIKE '%'||$1||'%') AND ($2='' OR r.country_code=$2) ORDER BY r.created_at DESC LIMIT 50`,
            [q, country],
          )
        ).rows as { request_id: string; name: string; country: string; created_at: string }[];
        rows = [
          ...asks.map((r) => ({ id: null, organization_id: null, kind: "organization" as const, name: r.name, org_type: "club", sports: "", country: r.country, region: "", status: "talking", next_action: "", next_action_on: null, last_exchange_at: r.created_at, last_exchange_kind: null, last_exchange_by: null, people: 0, to_verify: "", stale: false, request_id: r.request_id })),
          ...rows,
        ];
      }
    }
    const regions = (await c.query(`SELECT DISTINCT region FROM (SELECT region FROM hub_contact UNION SELECT ${provinceName("province")} FROM organization) r(region) WHERE region<>'' ORDER BY region`)).rows.map((r) => r.region as string);
    const countries = (await c.query("SELECT DISTINCT country FROM (SELECT country_code FROM hub_contact UNION SELECT country_code FROM organization) r(country) WHERE country<>'' ORDER BY country")).rows.map((r) => r.country as string);
    return { rows, regions, countries, canWrite: may(o, "contacts", "write") };
  });
}

type ContactCard = {
  id: string;
  category: "client" | "prospect" | "other";
  kind: "organization" | "person";
  parent_id: string | null;
  parent_name: string | null;
  organization_id: string | null;
  name: string;
  org_type: string;
  role: string;
  sports: string;
  country_code: string;
  region: string;
  disabilities: string[];
  website: string;
  email: string;
  phone: string;
  status: string;
  next_action: string;
  next_action_on: string | null;
  legal_basis: "legitimate_interest" | "consent";
  contact_ok: boolean;
  source: string;
  to_verify: string;
  note: string;
  last_exchange_at: string | null;
  created_at: string;
  stale: boolean;
};

async function exchangesOf(c: PoolClient, id: string) {
  return (
    await c.query('SELECT e.id,e.kind,e.happened_on::text,e.summary,u.name AS operator FROM hub_exchange e LEFT JOIN "user" u ON u.id=e.operator_id WHERE e.contact_id=$1 ORDER BY e.happened_on DESC,e.created_at DESC LIMIT 200', [id])
  ).rows as { id: string; kind: string; happened_on: string; summary: string; operator: string | null }[];
}

/** A card of the book: identity, follow-up, people and exchanges. The e-mail and phone only for who writes. */
export async function contactCard(db: Pool, p: Principal, id: string) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "contacts");
    const show = may(o, "contacts", "write");
    const card = (
      await c.query(
        `SELECT h.*,h.next_action_on::text,h.country_code,par.name AS parent_name,${stale} AS stale FROM hub_contact h LEFT JOIN hub_contact par ON par.id=h.parent_id WHERE h.id=$1`,
        [id],
      )
    ).rows[0] as ContactCard | undefined;
    if (!card) throw new AccessError("NOT_FOUND", 404);
    if (!show) Object.assign(card, { email: "", phone: "" });
    const people = (await c.query(`SELECT id,name,role,${show ? "email,phone" : "'' AS email,'' AS phone"} FROM hub_contact WHERE parent_id=$1 ORDER BY lower(name)`, [id])).rows as { id: string; name: string; role: string; email: string; phone: string }[];
    return { card, people, exchanges: await exchangesOf(c, id), canWrite: show };
  });
}

/** The follow-up of a client, for its organisation's page: an empty one while nobody wrote on it. */
export async function clientFollowUp(c: PoolClient, organizationId: string) {
  const h = (await c.query("SELECT id,status,next_action,next_action_on::text,note FROM hub_contact WHERE organization_id=$1", [organizationId])).rows[0] as
    | { id: string; status: string; next_action: string; next_action_on: string | null; note: string }
    | undefined;
  return { id: h?.id ?? null, status: h?.status ?? "client", next_action: h?.next_action ?? "", next_action_on: h?.next_action_on ?? null, note: h?.note ?? "", exchanges: h ? await exchangesOf(c, h.id) : [] };
}

/** The client's card, created on first use from its organisation. */
async function clientCard(c: PoolClient, organizationId: string, userId: string) {
  const org = (await c.query("SELECT id,name,kind,country_code,sport FROM organization WHERE id=$1 AND NOT is_demo", [organizationId])).rows[0] as { id: string; name: string; kind: string; country_code: string; sport: string } | undefined;
  if (!org) throw new AccessError("NOT_FOUND", 404);
  return (
    await c.query(
      `INSERT INTO hub_contact(category,kind,organization_id,name,org_type,sports,country_code,status,created_by) VALUES('client','organization',$1,$2,$3,$4,$5,'client',$6)
       ON CONFLICT (organization_id) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
      [org.id, org.name, org.kind, org.sport, org.country_code, userId],
    )
  ).rows[0].id as string;
}

const values = (v: z.infer<typeof contactFields>) => [
  v.category,
  v.kind,
  v.kind === "person" ? v.parentId : null,
  v.name,
  v.orgType,
  v.role,
  v.sports,
  v.countryCode,
  v.region,
  v.disabilities,
  v.website,
  v.email,
  v.phone,
  v.status,
  v.nextAction,
  v.nextActionOn || null,
  v.legalBasis,
  v.contactOk,
  v.source,
  v.toVerify,
  v.note,
];

export async function contactExecute(db: Pool, p: Principal, command: ContactCommand) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "contacts");
    requireAccess(o, "contacts", "write");
    if (command.action === "create" || command.action === "update") {
      if (command.kind === "person" && command.parentId) {
        const parent = (await c.query("SELECT kind FROM hub_contact WHERE id=$1", [command.parentId])).rows[0] as { kind: string } | undefined;
        if (!parent || parent.kind !== "organization" || (command.action === "update" && command.parentId === command.id)) throw new AccessError("NOT_FOUND", 404);
      }
      if (command.action === "create") {
        const id = (
          await c.query(
            `INSERT INTO hub_contact(category,kind,parent_id,name,org_type,role,sports,country_code,region,disabilities,website,email,phone,status,next_action,next_action_on,legal_basis,contact_ok,source,to_verify,note,created_by)
             VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) RETURNING id`,
            [...values(command), o.userId],
          )
        ).rows[0].id as string;
        await log(c, o.userId, "contact.created", { id, kind: command.kind, category: command.category });
        return { ok: true as const, id };
      }
      const row = (await c.query("SELECT category FROM hub_contact WHERE id=$1 FOR UPDATE", [command.id])).rows[0] as { category: string } | undefined;
      // A client's identity is its organisation's: only its follow-up is written (action « follow »).
      if (!row || row.category === "client") throw new AccessError("NOT_FOUND", 404);
      await c.query(
        `UPDATE hub_contact SET category=$1,kind=$2,parent_id=$3,name=$4,org_type=$5,role=$6,sports=$7,country_code=$8,region=$9,disabilities=$10,website=$11,email=$12,phone=$13,status=$14,
                next_action=$15,next_action_on=$16,legal_basis=$17,contact_ok=$18,source=$19,to_verify=$20,note=$21,updated_at=now() WHERE id=$22`,
        [...values(command), command.id],
      );
      await log(c, o.userId, "contact.updated", { id: command.id });
      return { ok: true as const, id: command.id };
    }
    if (command.action === "follow") {
      const id = await clientCard(c, command.organizationId, o.userId);
      await c.query("UPDATE hub_contact SET status=$2,next_action=$3,next_action_on=$4,note=$5,updated_at=now() WHERE id=$1", [id, command.status, command.nextAction, command.nextActionOn || null, command.note]);
      await log(c, o.userId, "contact.updated", { id }, command.organizationId);
      return { ok: true as const, id };
    }
    if (command.action === "delete") {
      // Erasing a person (GDPR) or a card entered by mistake; a client's card goes with its organisation only.
      const row = (await c.query("DELETE FROM hub_contact WHERE id=$1 AND category<>'client' RETURNING kind", [command.id])).rows[0] as { kind: string } | undefined;
      if (!row) throw new AccessError("NOT_FOUND", 404);
      await log(c, o.userId, "contact.deleted", { id: command.id, kind: row.kind });
      return { ok: true as const };
    }
    if (command.action === "exchange") {
      let contact = command.contactId;
      if (command.organizationId) contact = await clientCard(c, command.organizationId, o.userId);
      if (!contact || !(await c.query("SELECT 1 FROM hub_contact WHERE id=$1 FOR UPDATE", [contact])).rowCount) throw new AccessError("NOT_FOUND", 404);
      const happened = command.happenedOn || (await c.query("SELECT (now() AT TIME ZONE 'Europe/Brussels')::date::text AS d")).rows[0].d;
      const id = (await c.query("INSERT INTO hub_exchange(contact_id,kind,happened_on,summary,operator_id) VALUES($1,$2,$3,$4,$5) RETURNING id", [contact, command.kind, happened, command.summary, o.userId])).rows[0].id as string;
      await c.query("UPDATE hub_contact SET last_exchange_at=GREATEST(COALESCE(last_exchange_at,'-infinity'),$2::date::timestamptz),status=CASE WHEN status='to_contact' THEN 'contacted' ELSE status END,updated_at=now() WHERE id=$1", [contact, happened]);
      await log(c, o.userId, "contact.exchange", { id: contact, kind: command.kind }, command.organizationId);
      return { ok: true as const, id };
    }
    const gone = (await c.query("DELETE FROM hub_exchange WHERE id=$1 RETURNING contact_id", [command.id])).rows[0] as { contact_id: string } | undefined;
    if (!gone) throw new AccessError("NOT_FOUND", 404);
    await c.query("UPDATE hub_contact SET last_exchange_at=(SELECT max(happened_on)::timestamptz FROM hub_exchange WHERE contact_id=$1) WHERE id=$1", [gone.contact_id]);
    await log(c, o.userId, "contact.exchange_deleted", { id: gone.contact_id });
    return { ok: true as const };
  });
}

/** Links a prospect's card to the organisation it became (« Devenu client »). */
export async function linkClient(c: PoolClient, contactId: string, organizationId: string) {
  const row = (await c.query("UPDATE hub_contact SET category='client',status='client',organization_id=$2,updated_at=now() WHERE id=$1 AND kind='organization' AND organization_id IS NULL RETURNING id", [contactId, organizationId])).rows[0];
  if (!row) throw new AccessError("NOT_FOUND", 404);
  // Its people follow it into the client's card.
  await c.query("UPDATE hub_contact SET category='client' WHERE parent_id=$1", [contactId]);
}

/** What the « Créer une organisation » form takes from a prospect's card. */
export async function prefillFrom(db: Pool, p: Principal, contactId: string) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "contacts");
    const h = (await c.query("SELECT id,name,org_type,country_code,region,email FROM hub_contact WHERE id=$1 AND kind='organization' AND organization_id IS NULL", [contactId])).rows[0] as
      | { id: string; name: string; org_type: string; country_code: string; region: string; email: string }
      | undefined;
    if (!h) throw new AccessError("NOT_FOUND", 404);
    return { id: h.id, name: h.name, kind: /f[ée]d[ée]ration/i.test(h.org_type) ? ("federation" as const) : ("club" as const), countryCode: /^[A-Z]{2}$/.test(h.country_code) ? h.country_code : "", city: "", contactEmail: h.email };
  });
}

export type Partner = {
  id: string;
  name: string;
  service: string;
  cost_cents: number | null;
  period: (typeof partnerPeriods)[number];
  contract_until: string | null;
  notice_days: number;
  touches_data: boolean;
  data_note: string;
  website: string;
  note: string;
  ended_on: string | null;
  notice_on: string | null;
};
export async function partnersView(db: Pool, p: Principal) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "partners");
    const partners = (
      await c.query(
        "SELECT id,name,service,cost_cents,period,contract_until::text,notice_days,touches_data,data_note,website,note,ended_on::text,(contract_until-notice_days)::text AS notice_on FROM hub_partner ORDER BY ended_on IS NOT NULL,lower(name)",
      )
    ).rows as Partner[];
    return { partners, canEdit: may(o, "partners", "write") };
  });
}
export async function partnerExecute(db: Pool, p: Principal, command: PartnerCommand) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "partners");
    requireAccess(o, "partners", "write");
    if (command.action === "save") {
      const args = [command.name, command.service, command.costCents, command.period, command.contractUntil || null, command.noticeDays, command.touchesData, command.dataNote, command.website, command.note];
      const id = command.id
        ? ((
            await c.query(
              "UPDATE hub_partner SET name=$1,service=$2,cost_cents=$3,period=$4,contract_until=$5,notice_days=$6,touches_data=$7,data_note=$8,website=$9,note=$10,updated_at=now() WHERE id=$11 RETURNING id",
              [...args, command.id],
            )
          ).rows[0]?.id as string | undefined)
        : ((
            await c
              .query("INSERT INTO hub_partner(name,service,cost_cents,period,contract_until,notice_days,touches_data,data_note,website,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id", args)
              .catch((e: { code?: string }) => {
                if (e.code === "23505") throw new AccessError("NAME_TAKEN", 409);
                throw e;
              })
          ).rows[0].id as string);
      if (!id) throw new AccessError("NOT_FOUND", 404);
      await log(c, o.userId, "partner.saved", { id });
      return { ok: true as const, id };
    }
    const row = (await c.query("UPDATE hub_partner SET ended_on=$2,updated_at=now() WHERE id=$1 RETURNING id", [command.id, command.action === "end" ? command.endedOn : null])).rows[0];
    if (!row) throw new AccessError("NOT_FOUND", 404);
    await log(c, o.userId, command.action === "end" ? "partner.ended" : "partner.reopened", { id: command.id });
    return { ok: true as const };
  });
}

/** For « À faire aujourd'hui »: next actions due, partners to renew within their notice, people to erase. */
export async function bookTodos(c: PoolClient) {
  const due = (
    await c.query(
      `SELECT h.id,COALESCE(o.name,h.name) AS name,h.organization_id FROM hub_contact h LEFT JOIN organization o ON o.id=h.organization_id
        WHERE h.next_action_on<=(now() AT TIME ZONE 'Europe/Brussels')::date ORDER BY h.next_action_on,lower(h.name)`,
    )
  ).rows as { id: string; name: string; organization_id: string | null }[];
  const partners = (
    await c.query("SELECT id,name FROM hub_partner WHERE ended_on IS NULL AND contract_until IS NOT NULL AND contract_until-notice_days<=(now() AT TIME ZONE 'Europe/Brussels')::date ORDER BY contract_until")
  ).rows as { id: string; name: string }[];
  const erase = (await c.query(`SELECT h.id,h.name FROM hub_contact h WHERE ${stale} ORDER BY lower(h.name)`)).rows as { id: string; name: string }[];
  return [
    { key: "contactsDue", count: due.length, organizations: due.slice(0, 8).map((x) => ({ id: x.organization_id ?? x.id, name: x.name, href: x.organization_id ? `/console/organizations/${x.organization_id}` : `/console/contacts/${x.id}` })) },
    { key: "partnersNotice", count: partners.length, organizations: partners.slice(0, 8).map((x) => ({ id: x.id, name: x.name, href: "/console/partners" })) },
    { key: "contactsToErase", count: erase.length, organizations: erase.slice(0, 8).map((x) => ({ id: x.id, name: x.name, href: `/console/contacts/${x.id}` })) },
  ];
}
