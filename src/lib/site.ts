// Marke an einer Stelle: für einen Wechsel (z. B. „Kinder und Lernen“) nur hier ändern.
export const SITE = {
  name: "Kinderagenda",
  wordmark: "kinderagenda",
  domain: "kinderagenda.ch",
  // Cloudflare Web Analytics (ohne Cookies): Token nach dem Aufschalten hier eintragen, sonst wird nichts geladen.
  cfAnalyticsToken: null as string | null,
  submitEndpoint: `${import.meta.env.PUBLIC_SUPABASE_URL ?? "https://agabxkqmhuzkvorxopkw.supabase.co"}/functions/v1/kinderagenda-submit`,
};

// Eigene Unterkünfte in der Nähe: nur in Kantonen, in denen wir wirklich ein Haus haben.
const STAY: Record<string, string> = {
  GL: "https://family-hostel.ch/region-braunwald",
  VS: "https://family-hostel.ch/region-st-bernhard",
};
export const stayLink = (canton: string | null) => (canton && STAY[canton]) || null;

// Betreiber für Impressum und Datenschutz. Solange etwas fehlt, sind die Seiten nicht indexiert und
// der Produktions-Build (PRODUCTION=1) bricht ab, damit nie eine Website ohne Impressum online geht.
export const OPERATOR = {
  name: null as string | null,        // Firma, z. B. „friLingue GmbH“
  address: null as string | null,     // Strasse, PLZ Ort
  email: null as string | null,       // Kontakt für Anfragen und Datenschutz
  responsible: null as string | null, // verantwortliche Person
  uid: null as string | null,         // UID/Handelsregister, falls vorhanden (optional)
};
export const operatorComplete = !!(OPERATOR.name && OPERATOR.address && OPERATOR.email && OPERATOR.responsible);

export const LEGAL_PATH = {
  de: { imprint: "/impressum", privacy: "/datenschutz", imprintLabel: "Impressum", privacyLabel: "Datenschutz" },
  fr: { imprint: "/fr/mentions-legales", privacy: "/fr/protection-des-donnees", imprintLabel: "Mentions légales", privacyLabel: "Protection des données" },
  it: { imprint: "/it/note-legali", privacy: "/it/protezione-dei-dati", imprintLabel: "Note legali", privacyLabel: "Protezione dei dati" },
  en: { imprint: "/en/legal-notice", privacy: "/en/privacy", imprintLabel: "Legal notice", privacyLabel: "Privacy" },
} as const;
