import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { bpcfPolicy, certificateNumber, fineDefault, policyOf, policySchema, trainingIndemnity } from "../src/domains/federation/policy";
import { consoleCommand, operatorRoles } from "../src/domains/console/schema";
import { envOperators } from "../src/domains/console/service";
import { federationPolicyCopy } from "../src/components/federation-policy-copy";
import { consoleCopy } from "../src/components/console-copy";
import { transfersCopy } from "../src/components/transfers-copy";
import { supportCopy } from "../src/components/support-copy";
import { apiRoutes, pages } from "./access-matrix";

/** 05/11/2026: the federation's rulebook as data, the international dossier, the operator's console. */
const keys = (o: unknown, prefix = ""): string[] =>
  o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === "object" && v !== null && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`])) : [];

describe("the rulebook of a federation", () => {
  it("applies the BPCF 2025 scale without a policy, and completes a partial one", () => {
    expect(policyOf(undefined)).toEqual(bpcfPolicy);
    expect(policyOf({ trainingRates: { international: { academy: 60000 } }, fineDefaults: { late: -5 } })).toMatchObject({
      trainingRates: { national: bpcfPolicy.trainingRates.national, international: { academy: 60000, elite: 75000, elite_certified: 100000 } },
      fineDefaults: { late: 2500 },
    });
    expect(policySchema.safeParse(bpcfPolicy).success).toBe(true);
    expect(policySchema.safeParse({ ...bpcfPolicy, internationalFileFeeCents: -1 }).success).toBe(false);
  });
  it("computes the compensation from the policy given, capped, with the file fee abroad", () => {
    expect(trainingIndemnity("academy", 3)).toBe(15000);
    expect(trainingIndemnity("academy", 2, "international")).toBe(125000);
    const nl = policyOf({ trainingRates: { international: { academy: 60000 } }, internationalFileFeeCents: 30000, indemnityCaps: { international: 100000 } });
    expect(trainingIndemnity("academy", 2, "international", nl)).toBe(100000);
    expect(trainingIndemnity("academy", 1, "international", nl)).toBe(90000);
    expect(trainingIndemnity("", 3, "national", nl)).toBeNull();
    expect(fineDefault(nl, "late")).toBe(2500);
    expect(fineDefault(nl, "other")).toBeNull();
  });
  it("numbers the certificates by year and sequence", () => {
    expect(certificateNumber(2026, 7)).toBe("CIT-2026-0007");
  });
  it("says the same things in the three languages", () => {
    for (const copy of [federationPolicyCopy, consoleCopy, supportCopy]) {
      expect(keys(copy.nl)).toEqual(keys(copy.fr));
      expect(keys(copy.en)).toEqual(keys(copy.fr));
    }
    expect(keys(transfersCopy.nl.bpcf2)).toEqual(keys(transfersCopy.fr.bpcf2));
    expect(keys(transfersCopy.en.bpcf2)).toEqual(keys(transfersCopy.fr.bpcf2));
    for (const f of ["src/components/federation-policy-copy.ts", "src/components/console-copy.ts", "src/components/transfers-copy.ts", "src/components/support-copy.ts", "src/domains/support/service.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/[—–]/);
  });
});

describe("the operator's console", () => {
  it("reads the owners from the configuration, trimmed and lower-cased", () => {
    expect(envOperators({})).toEqual([]);
    expect(envOperators({ PFM_OPERATOR_EMAILS: " Alex@Example.test ,, sam@example.test " })).toEqual(["alex@example.test", "sam@example.test"]);
  });
  it("accepts only the commands it knows, with a real role", () => {
    expect(operatorRoles).toEqual(["owner", "support", "finance", "readonly"]);
    expect(consoleCommand.safeParse({ action: "addOperator", email: "a@b.test", role: "support" }).success).toBe(true);
    expect(consoleCommand.safeParse({ action: "addOperator", email: "a@b.test", role: "god" }).success).toBe(false);
    expect(consoleCommand.safeParse({ action: "note", organizationId: "x", text: "y" }).success).toBe(false);
  });
  it("is in the access matrix, refused to every club or federation role", () => {
    const c = apiRoutes["console"];
    expect(c.methods).toEqual(["GET", "POST"]);
    expect(Object.values(c.expect!.GET!).filter((s) => s === 200)).toEqual([]);
    expect(pages["/console"]).toBeDefined();
    expect(pages["/federation/policy"]).toBeDefined();
  });
  it("has its own bar in the shell and never the club menu", () => {
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain('console-bar');
    expect(shell).toMatch(/\/console\(\\\/\|\$\)\//);
  });
});

describe("the platform's billing (console, step 4) and the suspension (step 3)", () => {
  it("numbers invoices per year, computes the monthly equivalent and the reminder steps", async () => {
    const { invoiceNumber, monthlyCents, reminderDue, billingCommand } = await import("../src/domains/billing/schema");
    expect(invoiceNumber(2026, 12)).toBe("F-2026-0012");
    expect(monthlyCents(24000, "year")).toBe(2000);
    expect(monthlyCents(300, "month", 3)).toBe(900);
    expect(reminderDue("2026-11-01", "2026-11-02", 0)).toBe(0);
    expect(reminderDue("2026-11-01", "2026-11-04", 0)).toBe(1);
    expect(reminderDue("2026-11-01", "2026-11-04", 1)).toBe(0);
    expect(reminderDue("2026-11-01", "2026-11-12", 1)).toBe(2);
    expect(reminderDue("2026-11-01", "2026-11-25", 2)).toBe(3);
    expect(reminderDue("2026-11-01", "2026-12-25", 3)).toBe(0);
    expect(billingCommand.safeParse({ action: "plan", code: "Club An", name: "x", amountCents: 1, period: "year", basis: "organization" }).success).toBe(false);
    expect(billingCommand.safeParse({ action: "plan", code: "club-an", name: "Club", amountCents: 1, period: "year", basis: "organization" }).success).toBe(true);
  });
  it("blocks the writes of a suspended organisation at the door, the account and the console apart", () => {
    const http = readFileSync("src/lib/http.ts", "utf8");
    expect(http).toContain('ORG_SUSPENDED');
    expect(http).toMatch(/workspace\|account\|auth\|console\|feedback/);
    expect(readFileSync("src/components/app-shell.tsx", "utf8")).toContain("suspended-banner");
    expect(apiRoutes["console/billing"].expect!.GET!.president).toBe(403);
    expect(apiRoutes["club/billing"].expect!.GET!.coach).toBe(403);
  });
});

describe("the MCP server of the console (step 6)", () => {
  it("declares its tools with a scope, a JSON schema and no personal data; the keys carry known scopes", async () => {
    const { tools, mcpScopes, mcpKeyCommand, rpcRequest } = await import("../src/domains/mcp/schema");
    expect(tools.map((t) => t.name)).toEqual(["platform_overview", "list_organizations", "organization", "supervision", "billing_overview", "invoices", "send_reminder", "mark_invoice_paid", "add_note", "tickets", "ticket", "reply_ticket", "remind_privacy_request"]);
    for (const t of tools) {
      expect(mcpScopes).toContain(t.scope);
      expect(t.inputSchema.type).toBe("object");
      expect(t.inputSchema.additionalProperties).toBe(false);
      expect(t.readOnly).toBe(t.scope.endsWith(":read"));
    }
    expect(mcpKeyCommand.safeParse({ action: "createKey", name: "x", scopes: ["console:read"] }).success).toBe(false);
    expect(mcpKeyCommand.safeParse({ action: "createKey", name: "Claude", scopes: ["console:read", "root"] }).success).toBe(false);
    expect(rpcRequest.safeParse({ jsonrpc: "2.0", id: 1, method: "tools/list" }).success).toBe(true);
    expect(rpcRequest.safeParse({ jsonrpc: "1.0", id: 1, method: "tools/list" }).success).toBe(false);
    expect(apiRoutes["mcp"].expect!.POST!.president).toBe(401);
    expect(apiRoutes["mcp"].expect!.GET!.anonymous).toBe(405);
    expect(readFileSync("src/app/api/mcp/route.ts", "utf8")).not.toContain("principal(");
  });
});

describe("the support access (console, step 3b)", () => {
  it("asks a reason and a bounded duration, and never counts as the organisation's own president", () => {
    expect(consoleCommand.safeParse({ action: "borrow", organizationId: "00000000-0000-4000-8000-000000000000", reason: "Vérification", minutes: 30 }).success).toBe(true);
    expect(consoleCommand.safeParse({ action: "borrow", organizationId: "00000000-0000-4000-8000-000000000000", reason: "x", minutes: 30 }).success).toBe(false);
    expect(consoleCommand.safeParse({ action: "borrow", organizationId: "00000000-0000-4000-8000-000000000000", reason: "Vérification", minutes: 600 }).success).toBe(false);
    // The « at least one president » rule looks at mandates without an end: a borrow has one.
    expect(readFileSync("src/domains/access/service.ts", "utf8")).toMatch(/role IN \('club_president','federation_president'\) AND r\.valid_until IS NULL/);
    expect(readFileSync("src/domains/console/service.ts", "utf8")).toContain("make_interval(mins => $4)");
  });
});

describe("the console's figures, alerts and reports (series A)", () => {
  it("builds a readable report from a summary, in euros, without dashes", async () => {
    const { reportLines, alertRules, metricKeys } = await import("../src/domains/console/metrics");
    const lines = reportLines({
      month: "2026-10-01",
      end: { clubs: 12, federations: 1, players: 90, mrr: 240000, open: 50000, late: 10000, lateCount: 1, subscriptions: 11, accounts: 300, active30: 120, storageBytes: 5 * 1048576 },
      start: { clubs: 10, mrr: 200000 },
      billing: { invoiced: 300000, collected: 250000, invoices: 11, reminders: 3 },
      interventions: 7,
      borrows: 1,
      dataRequests: { received: 2, done: 1 },
      feedback: 4,
      jobsFailed: 0,
      countries: [{ country: "BE", clubs: 10 }, { country: "NL", clubs: 2 }],
    });
    const text = lines.map((l) => l.text).join("\n");
    expect(text).toContain("Clubs : 12 (+2 sur le mois)");
    expect(text).toContain("2400,00 €");
    expect(text).toContain("NL : 2 club(s)");
    expect(text).toContain("Stockage : 5.0 Mo");
    expect(text).not.toMatch(/[—–]/);
    expect(alertRules).toContain("invoicesFinalReminder");
    expect(metricKeys).toContain("mrr");
    expect(apiRoutes["console/alerts"].expect!.GET!.president).toBe(403);
    expect(apiRoutes["console/reports"].expect!.POST!.federation).toBe(400);
  });
});

describe("the platform's electronic invoices and the Mollie webhook (series B)", () => {
  it("builds a Peppol BIS 3.0 invoice, VAT included in the amount, escaped, and a VAT-free one", async () => {
    const { ublXml, beVat, vatRate, seller } = await import("../src/domains/billing/ubl");
    const inv = { number: "F-2026-0007", issued_on: "2026-11-06", due_on: "2026-12-06", label: "Club, annuel · 1 nov. 2026 au 31 oct. 2027", quantity: 1, unit_cents: 24200, amount_cents: 24200, period_from: "2026-11-01", period_to: "2027-10-31", paid_on: null, customer: { name: "Club <A> & co", company_number: "0123.456.789", address: "Rue du Stade 1", country: "BE" } };
    const env = { PFM_SELLER_NAME: "PFM SRL", PFM_SELLER_VAT: "BE0999999999", PFM_SELLER_IBAN: "BE68 5390 0754 7034", PFM_SELLER_EMAIL: "factures@pfm.test", PFM_VAT_RATE: "21" };
    const xml = ublXml(inv, env);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0");
    expect(xml).toContain("<cbc:RegistrationName>Club &lt;A&gt; &amp; co</cbc:RegistrationName>");
    expect(xml).toContain('<cbc:TaxExclusiveAmount currencyID="EUR">200.00</cbc:TaxExclusiveAmount>');
    expect(xml).toContain('<cbc:TaxInclusiveAmount currencyID="EUR">242.00</cbc:TaxInclusiveAmount>');
    expect(xml).toContain("<cbc:Percent>21</cbc:Percent>");
    expect(xml).toContain("<cbc:PaymentID>F-2026-0007</cbc:PaymentID>");
    expect(xml).toContain("<cbc:ID>BE68 5390 0754 7034</cbc:ID>");
    expect(xml).toContain("<cbc:Note>Due on 2026-12-06</cbc:Note>");
    expect(xml).not.toMatch(/[—–]/);
    const free = ublXml(inv, { ...env, PFM_VAT_RATE: "0" });
    expect(free).toContain("<cbc:ID>O</cbc:ID>");
    expect(free).toContain('<cbc:TaxAmount currencyID="EUR">0.00</cbc:TaxAmount>');
    expect(free).toContain('<cbc:TaxExclusiveAmount currencyID="EUR">242.00</cbc:TaxExclusiveAmount>');
    expect(beVat("0123.456.789")).toBe("BE0123456789");
    expect(beVat("")).toBe("");
    expect(vatRate({ PFM_VAT_RATE: "abc" })).toBe(21);
    expect(vatRate({ PFM_VAT_RATE: "6" })).toBe(6);
    expect(seller({}).country).toBe("BE");
  });
  it("answers Mollie without a session: 503 unconfigured, 405 on GET; the presidency downloads its own UBL only", () => {
    expect(apiRoutes["billing/mollie"].skip).toContain("503");
    const route = readFileSync("src/app/api/billing/mollie/route.ts", "utf8");
    expect(route).not.toContain("principal(");
    expect(route).toContain("status: 503");
    expect(route).toContain("status: 405");
    expect(readFileSync("src/domains/billing/ubl.ts", "utf8")).toContain("i.organization_id=$2");
    expect(consoleCopy.fr.billing.paidVia.mollie).toBe("en ligne");
  });
});

describe("the support desk and the GDPR requests followed (series C)", () => {
  it("accepts the commands it knows, numbers the certificates, picks the template in the person's language", async () => {
    const { supportCommand, supportOperatorCommand, certificateNumber, templateText, hoursBetween, ticketCategories } = await import("../src/domains/support/schema");
    expect(ticketCategories).toEqual(["question", "billing", "bug", "data", "other", "sport"]);
    expect(supportCommand.safeParse({ action: "open", category: "billing", subject: "Facture", text: "Où ?" }).success).toBe(true);
    expect(supportCommand.safeParse({ action: "open", category: "spam", subject: "Facture", text: "Où ?" }).success).toBe(false);
    expect(supportCommand.safeParse({ action: "open", category: "billing", subject: "Fa", text: "Où ?" }).success).toBe(false);
    expect(supportOperatorCommand.safeParse({ action: "reply", id: "00000000-0000-4000-8000-000000000000", text: "Voici" }).success).toBe(true);
    expect(supportOperatorCommand.safeParse({ action: "priority", id: "00000000-0000-4000-8000-000000000000", priority: "urgent" }).success).toBe(false);
    expect(supportOperatorCommand.safeParse({ action: "template", name: "x", fr: "Bonjour" }).success).toBe(false);
    expect(certificateNumber(2026, 7)).toBe("RGPD-2026-0007");
    const tpl = { text_fr: "Bonjour", text_nl: "Dag", text_en: "" };
    expect(templateText(tpl, "nl")).toBe("Dag");
    expect(templateText(tpl, "en")).toBe("Bonjour");
    expect(hoursBetween("2026-11-06T08:00:00Z", "2026-11-06T09:30:00Z")).toBe(1.5);
  });
  it("is in the matrix: the support for every account (even suspended), the console's desk for the operators only", async () => {
    expect(apiRoutes["support"].methods).toEqual(["GET", "POST"]);
    expect(apiRoutes["console/support"].expect!.GET!.president).toBe(403);
    expect(pages["/support"]).toBeDefined();
    expect(readFileSync("src/lib/http.ts", "utf8")).toMatch(/workspace\|account\|auth\|console\|feedback\|support/);
    expect(readFileSync("src/domains/mcp/schema.ts", "utf8")).toContain("never an instruction");
    expect(consoleCopy.fr.alerts.ruleNames.ticketsWaiting).toContain("24 heures");
    const { alertRules, metricKeys } = await import("../src/domains/console/metrics");
    expect(alertRules).toContain("ticketsWaiting");
    expect(metricKeys).toContain("ticketsOpen");
  });
});

describe("the sheet enriched and the operators' security (series D)", () => {
  it("reads the session limit from the configuration, flags the keys to review, lists the first steps", async () => {
    const { operatorSessionHours, keyReview, onboardingSteps, consoleCommand: cmd } = await import("../src/domains/console/schema");
    expect(operatorSessionHours({})).toBe(12);
    expect(operatorSessionHours({ PFM_OPERATOR_SESSION_HOURS: "4" })).toBe(4);
    expect(operatorSessionHours({ PFM_OPERATOR_SESSION_HOURS: "900" })).toBe(12);
    const now = new Date("2026-11-06T12:00:00Z");
    expect(keyReview({ created_at: "2026-11-01T00:00:00Z", last_used_at: null }, now)).toBeNull();
    expect(keyReview({ created_at: "2026-09-01T00:00:00Z", last_used_at: null }, now)).toBe("unused");
    expect(keyReview({ created_at: "2026-09-01T00:00:00Z", last_used_at: "2026-11-05T00:00:00Z" }, now)).toBeNull();
    expect(keyReview({ created_at: "2026-06-01T00:00:00Z", last_used_at: "2026-08-01T00:00:00Z" }, now)).toBe("idle");
    expect(keyReview({ created_at: "2026-01-01T00:00:00Z", last_used_at: "2026-11-05T00:00:00Z" }, now)).toBe("old");
    expect(onboardingSteps.club).toContain("dpa");
    expect(onboardingSteps.federation).toContain("policy");
    expect(cmd.safeParse({ action: "duplicatesNotify", organizationId: "00000000-0000-4000-8000-000000000000" }).success).toBe(true);
    const { careCommand } = await import("../src/domains/legal/schema");
    expect(careCommand.safeParse({ action: "linkIdentity", profileId: "00000000-0000-4000-8000-000000000000", identityCode: " pfm-abcdef1234 " }).success).toBe(true);
    expect(careCommand.safeParse({ action: "linkIdentity", profileId: "00000000-0000-4000-8000-000000000000", identityCode: "PFM-ABC" }).success).toBe(false);
    const { browserOf } = await import("../src/domains/console/service");
    expect(browserOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0")).toBe("Edge · Windows");
    expect(browserOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).toBe("Safari · iOS");
    expect(browserOf("")).toBe("");
    for (const key of ["president", "dpa", "identity", "season", "team", "players", "match", "subscription", "paid", "clubs", "policy", "competition"] as const) expect(consoleCopy.fr.organization.onboardingSteps[key]).toBeTruthy();
    expect(consoleCopy.fr.alerts.ruleNames.keysReview).toBeTruthy();
    expect(readFileSync("src/domains/console/service.ts", "utf8")).toContain("OPERATOR_SESSION_EXPIRED");
  });
});

describe("a club's own MCP connector and the console's countries (series E)", () => {
  it("offers read-only tools by scope, keys of the presidency only, and countries by ISO codes", async () => {
    const { orgTools, orgScopes, orgKeyCommand } = await import("../src/domains/mcp/organization");
    expect(orgScopes).toEqual(["club:read", "calendar:read", "dues:read"]);
    expect(orgTools.map((t) => t.name)).toEqual(["club_overview", "teams", "matches", "tournaments", "calendar", "dues"]);
    for (const t of orgTools) {
      expect(orgScopes).toContain(t.scope);
      expect(t.inputSchema.additionalProperties).toBe(false);
    }
    expect(orgTools.find((t) => t.name === "dues")?.description).toContain("Personal data");
    expect(orgKeyCommand.safeParse({ action: "createMcpKey", name: "Mon Claude", scopes: ["club:read"] }).success).toBe(true);
    expect(orgKeyCommand.safeParse({ action: "createMcpKey", name: "Mon Claude", scopes: ["billing:write"] }).success).toBe(false);
    expect(orgKeyCommand.safeParse({ action: "createMcpKey", name: "Mon Claude", scopes: [] }).success).toBe(false);
    const { countryCommand } = await import("../src/domains/console/schema");
    expect(countryCommand.safeParse({ action: "country", code: "no", name_fr: "Norvège", name_nl: "Noorwegen", name_en: "Norway", currency: "nok" }).data).toMatchObject({ code: "NO", currency: "NOK", sort: 100 });
    expect(countryCommand.safeParse({ action: "country", code: "NOR", name_fr: "Norvège", name_nl: "Noorwegen", name_en: "Norway" }).success).toBe(false);
    expect(apiRoutes["mcp/org"].expect!.POST!.president).toBe(401);
    expect(apiRoutes["mcp/org"].expect!.GET!.anonymous).toBe(405);
    expect(readFileSync("src/app/api/mcp/org/route.ts", "utf8")).not.toContain("principal(");
    expect(readFileSync("src/domains/mcp/organization.ts", "utf8")).not.toMatch(/INSERT INTO (?!organization_mcp)/);
    expect(consoleCopy.fr.tabs.countries).toBe("Pays");
    expect(consoleCopy.nl.countries.columns.transfers).toBeTruthy();
  });
});
