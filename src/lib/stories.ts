// Eltern-Berichte: freigegebene Berichte aus kinderagenda.stories (anon darf nur status = 'published' lesen).
// Jeder Bericht hat genau eine Sprache und erscheint nur dort. Keine Berichte → keine Seiten.
import { createClient } from "@supabase/supabase-js";
import type { Lang } from "./types";
import { prefix } from "./i18n";
import { IS_DEMO } from "./data";

export interface Story { id: string; slug: string; lang: Lang; title: string; body: string; canton: string | null; attraction_id: string | null; hike_id: string | null; author_label: string; published_at: string }

let cache: Promise<Story[]> | null = null;
export function loadStories(): Promise<Story[]> {
  cache ??= (async () => {
    const url = import.meta.env.PUBLIC_SUPABASE_URL, key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
    if (IS_DEMO || !url || !key) return [];
    const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
    const { data, error } = await sb.from("stories").select("id,slug,lang,title,body,canton,attraction_id,hike_id,author_label,published_at")
      .eq("status", "published").order("published_at", { ascending: false });
    if (error) { console.warn(`[kinderagenda] stories: ${error.message}`); return []; }
    return (data ?? []) as Story[];
  })();
  return cache;
}

export const STORY_SEG: Record<Lang, string> = { de: "berichte", fr: "recits", it: "racconti", en: "stories" };
export const storiesPath = (lang: Lang) => `${prefix(lang)}/${STORY_SEG[lang]}`;
export const storyPath = (s: Story) => `${storiesPath(s.lang)}/${s.slug}`;

export const ST = {
  de: { title: "Berichte von Eltern", lead: "Familien erzählen von ihren eigenen Ausflügen – was mit Kindern gut ging und was nicht.", by: "von", about: "Zum Ausflug", from: "Berichte von Eltern zu diesem Ausflug", all: "Alle Berichte", write: "Selbst einen Bericht schreiben" },
  fr: { title: "Récits de parents", lead: "Des familles racontent leurs propres sorties – ce qui a bien marché avec les enfants et ce qui n'a pas marché.", by: "par", about: "La sortie", from: "Récits de parents sur cette sortie", all: "Tous les récits", write: "Écrire un récit" },
  it: { title: "Racconti di genitori", lead: "Le famiglie raccontano le loro gite – cosa ha funzionato con i bambini e cosa no.", by: "di", about: "La gita", from: "Racconti di genitori su questa gita", all: "Tutti i racconti", write: "Scrivi un racconto" },
  en: { title: "Stories from parents", lead: "Families tell about their own outings – what worked with kids and what didn't.", by: "by", about: "The outing", from: "Parents' stories about this outing", all: "All stories", write: "Write a story yourself" },
} as const;
