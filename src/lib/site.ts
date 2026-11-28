// Marke an einer Stelle: für einen Wechsel (z. B. „Kinder und Lernen“) nur hier ändern.
export const SITE = {
  name: "Kinderagenda",
  wordmark: "kinderagenda",
  domain: "kinderagenda.ch",
  submitEndpoint: `${import.meta.env.PUBLIC_SUPABASE_URL ?? "https://agabxkqmhuzkvorxopkw.supabase.co"}/functions/v1/kinderagenda-submit`,
};

// Eigene Unterkünfte in der Nähe: nur in Kantonen, in denen wir wirklich ein Haus haben.
const STAY: Record<string, string> = {
  GL: "https://family-hostel.ch/region-braunwald",
  VS: "https://family-hostel.ch/region-st-bernhard",
};
export const stayLink = (canton: string | null) => (canton && STAY[canton]) || null;
