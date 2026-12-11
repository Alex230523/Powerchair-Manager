"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import type { consoleHome } from "@/domains/console/service";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { EmptyState } from "../ui";
import { useData } from "../use-api";
import { ClubRequestsCard } from "../console-independent";
import { HubFrame, useHubDates, useOpenOrganization } from "./frame";
import { SecurityView } from "./security";
import { fill } from "./shared";
import { HomeView } from "./home";
import { OrganizationsView } from "./organizations";
import { OrganizationView } from "./organization";
import { BillingView } from "./billing";
import { UnpaidView } from "./unpaid";
import { DiscountsView } from "./discounts";
import { SupportView } from "./support";
import { SupervisionView } from "./supervision";
import { JournalView } from "./journal";
import { ErrorsView } from "./errors";
import { SwitchesView } from "./switches";
import { AnnouncementsView } from "./communication";
import { BannerView } from "./banner";
import { ReleasesView } from "./releases";
import { CountriesView } from "./countries";
import { OperatorsView } from "./operators";
import { AssistantView } from "./assistant";
import { CreateOrganizationView } from "./create";
import { createCopy } from "./create-copy";
import type { ContactTab } from "@/domains/console/contacts";
import { contactsCopy } from "./contacts-copy";
import { ContactsView } from "./contacts";
import { ContactView, NewContactView } from "./contact";
import { PartnersView } from "./partners";
import { AccountsView, AccountView } from "./accounts";
import { SearchView } from "./search";
import { supportCopy } from "./support-copy";

type Home = Awaited<ReturnType<typeof consoleHome>>;

/** Hub, step 1: the home keeps the console's title and says who is signed in. */
export function HubHomePage({ locale }: { locale: Locale }) {
  const t = consoleCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, denied, reload } = useData<Home>("/api/console", failure);
  const { when, day } = useHubDates(locale);
  const open = useOpenOrganization(locale);
  if (denied)
    return (
      <main id="main" className="access console">
        <EmptyState title={t.denied} />
      </main>
    );
  return (
    <HubFrame locale={locale} title={t.title} subtitle={data ? fill(t.signedAs, { name: data.operator.name, role: t.roles[data.operator.role] }) : t.intro}>
      {error && <p role="alert">{error}</p>}
      {data && <HomeView locale={locale} data={data} open={open} when={when} day={day} reload={reload} setError={setError} />}
    </HubFrame>
  );
}

export type HubSection = "organizations" | "requests" | "countries" | "support" | "billing" | "unpaid" | "discounts" | "supervision" | "journal" | "errors" | "switches" | "announcements" | "banner" | "releases" | "operators" | "assistant";

/** Every other page of the hub: the frame and the view the console already had. */
export function HubSectionPage({ locale, section, ticket = null }: { locale: Locale; section: HubSection; ticket?: string | null }) {
  const { when, day } = useHubDates(locale);
  const open = useOpenOrganization(locale);
  return (
    <HubFrame locale={locale}>
      {section === "organizations" && <OrganizationsView locale={locale} open={open} day={day} />}
      {section === "requests" && <ClubRequestsCard locale={locale} day={day} open={open} />}
      {section === "countries" && <CountriesView locale={locale} when={when} />}
      {section === "support" && <SupportView locale={locale} when={when} day={day} open={open} initialTicket={ticket} />}
      {section === "billing" && <BillingView locale={locale} day={day} open={open} />}
      {section === "unpaid" && <UnpaidView locale={locale} day={day} />}
      {section === "discounts" && <DiscountsView locale={locale} day={day} />}
      {section === "supervision" && <SupervisionView locale={locale} when={when} day={day} />}
      {section === "journal" && <JournalView locale={locale} when={when} />}
      {section === "errors" && <ErrorsView locale={locale} when={when} />}
      {section === "switches" && <SwitchesView locale={locale} when={when} />}
      {section === "announcements" && <AnnouncementsView locale={locale} when={when} />}
      {section === "banner" && <BannerView locale={locale} when={when} />}
      {section === "releases" && <ReleasesView locale={locale} day={day} />}
      {section === "operators" && <OperatorsView locale={locale} day={day} />}
      {section === "assistant" && <AssistantView locale={locale} />}
    </HubFrame>
  );
}

/** One organisation, at its own address; "back" returns to the list. */
export function HubOrganizationPage({ locale, id }: { locale: Locale; id: string }) {
  const { when, day } = useHubDates(locale);
  const router = useRouter();
  return (
    <HubFrame locale={locale}>
      <OrganizationView locale={locale} id={id} back={() => router.push(`/${locale}/console/organizations`)} day={day} when={when} />
    </HubFrame>
  );
}

/** Hub, step 2: « Créer une organisation », under "Clubs et fédérations" in the menu. */
export function HubCreatePage({ locale, from }: { locale: Locale; from: string | null }) {
  return (
    <HubFrame locale={locale} title={createCopy[locale].create}>
      <CreateOrganizationView locale={locale} from={from} />
    </HubFrame>
  );
}

/** Hub, step 3: the contact book, one address per tab. */
export function HubContactsPage({ locale, tab }: { locale: Locale; tab: ContactTab }) {
  const { day } = useHubDates(locale);
  return (
    <HubFrame locale={locale} title={contactsCopy[locale].title}>
      <ContactsView locale={locale} tab={tab} day={day} />
    </HubFrame>
  );
}
export function HubNewContactPage({ locale, category, parent }: { locale: Locale; category: "prospect" | "other"; parent: string | null }) {
  return (
    <HubFrame locale={locale} title={contactsCopy[locale].title}>
      <NewContactView locale={locale} category={category} parent={parent} />
    </HubFrame>
  );
}
export function HubContactPage({ locale, id }: { locale: Locale; id: string }) {
  const { day } = useHubDates(locale);
  return (
    <HubFrame locale={locale} title={contactsCopy[locale].title}>
      <ContactView locale={locale} id={id} day={day} />
    </HubFrame>
  );
}
export function HubPartnersPage({ locale }: { locale: Locale }) {
  const { day } = useHubDates(locale);
  return (
    <HubFrame locale={locale} title={contactsCopy[locale].partnersTitle}>
      <PartnersView locale={locale} day={day} />
    </HubFrame>
  );
}

/** Hub, step 4: « Droits et sécurité ». */
export function HubSecurityPage({ locale }: { locale: Locale }) {
  return (
    <HubFrame locale={locale}>
      <SecurityView locale={locale} />
    </HubFrame>
  );
}

/** Hub, step 5: « Support › Comptes », the search and one account. */
export function HubAccountsPage({ locale, q }: { locale: Locale; q: string }) {
  const { when } = useHubDates(locale);
  return (
    <HubFrame locale={locale}>
      <AccountsView key={q} locale={locale} q={q} when={when} />
    </HubFrame>
  );
}
export function HubAccountPage({ locale, id }: { locale: Locale; id: string }) {
  const { when, day } = useHubDates(locale);
  return (
    <HubFrame locale={locale}>
      <AccountView locale={locale} id={id} when={when} day={day} />
    </HubFrame>
  );
}
/** Hub, step 5: the results of the search box of the hub. */
export function HubSearchPage({ locale, q }: { locale: Locale; q: string }) {
  return (
    <HubFrame locale={locale} title={supportCopy[locale].search.label}>
      <SearchView key={q} locale={locale} q={q} />
    </HubFrame>
  );
}
