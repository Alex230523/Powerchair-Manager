import type { Locale } from "@/lib/locale";

type Day = { reads: number; cold: number; total: number; total_p90: number; cold_total: number; per_query: number };

/** Performance (13/12/2026): the words of the « Vitesse » card (« Erreurs et mails »). */
type Copy = {
  title: string;
  intro: string;
  measure: string;
  region: string;
  database: string;
  pooled: string;
  direct: string;
  trip: string;
  worst: string;
  fresh: string;
  instance: string;
  instanceLine: (seconds: number, served: number) => string;
  day: string;
  dayLine: (d: Day) => string;
  columns: { route: string; reads: string; total: string; p90: string; db: string; queries: string; cold: string };
  none: string;
};

export const speedCopy: Record<Locale, Copy> = {
  fr: {
    title: "Vitesse",
    intro: "Ce que coûtent les pages ici, en ligne. La mesure ouvre une connexion à la base : à lancer quand vous en avez besoin.",
    measure: "Mesurer maintenant",
    region: "Serveur",
    database: "Base de données",
    pooled: "(connexions partagées)",
    direct: "(connexion directe)",
    trip: "Une requête",
    worst: "au pire",
    fresh: "Nouvelle connexion + première requête",
    instance: "Ce serveur",
    instanceLine: (s, n) => `démarré il y a ${s} s, ${n} lectures servies`,
    day: "Dernières 24 heures",
    dayLine: (d) => `${d.reads} lectures, médiane ${d.total} ms (9 sur 10 sous ${d.total_p90} ms) ; ${d.cold} démarrages à froid (médiane ${d.cold_total} ms) ; ${d.per_query} ms par requête en moyenne`,
    columns: { route: "Adresse", reads: "Lectures", total: "Médiane", p90: "9 sur 10 sous", db: "Base", queries: "Requêtes", cold: "À froid" },
    none: "Aucune lecture mesurée ces dernières 24 heures.",
  },
  nl: {
    title: "Snelheid",
    intro: "Wat de pagina's hier online kosten. De meting opent een verbinding met de database: start ze wanneer u ze nodig hebt.",
    measure: "Nu meten",
    region: "Server",
    database: "Database",
    pooled: "(gedeelde verbindingen)",
    direct: "(directe verbinding)",
    trip: "Eén query",
    worst: "in het slechtste geval",
    fresh: "Nieuwe verbinding + eerste query",
    instance: "Deze server",
    instanceLine: (s, n) => `${s} s geleden gestart, ${n} lezingen bediend`,
    day: "Laatste 24 uur",
    dayLine: (d) => `${d.reads} lezingen, mediaan ${d.total} ms (9 op 10 onder ${d.total_p90} ms); ${d.cold} koude starts (mediaan ${d.cold_total} ms); gemiddeld ${d.per_query} ms per query`,
    columns: { route: "Adres", reads: "Lezingen", total: "Mediaan", p90: "9 op 10 onder", db: "Database", queries: "Query's", cold: "Koud" },
    none: "Geen lezingen gemeten in de laatste 24 uur.",
  },
  en: {
    title: "Speed",
    intro: "What the pages cost here, online. The check opens a connection to the database: run it when you need it.",
    measure: "Measure now",
    region: "Server",
    database: "Database",
    pooled: "(shared connections)",
    direct: "(direct connection)",
    trip: "One query",
    worst: "at worst",
    fresh: "New connection + first query",
    instance: "This server",
    instanceLine: (s, n) => `started ${s} s ago, ${n} reads served`,
    day: "Last 24 hours",
    dayLine: (d) => `${d.reads} reads, median ${d.total} ms (9 in 10 under ${d.total_p90} ms); ${d.cold} cold starts (median ${d.cold_total} ms); ${d.per_query} ms per query on average`,
    columns: { route: "Address", reads: "Reads", total: "Median", p90: "9 in 10 under", db: "Database", queries: "Queries", cold: "Cold" },
    none: "No read measured in the last 24 hours.",
  },
};
