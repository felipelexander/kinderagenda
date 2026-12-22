import { tr } from "./translate";
import type { DayCamp } from "./data";
import type { DcLang } from "./site";
import { formatAge, formatPrice, summary } from "../../../src/lib/i18n";

export const pathFor = (c: DayCamp, lang: DcLang) =>
  (tr(lang,"", "/fr", "/en", "/it")) + "/camp/" + encodeURIComponent(c.slug);

export const sessionPathFor = (c: DayCamp, lang: DcLang) => pathFor(c, lang) + "/session";

import { activityOf, activityLabel, activityKeys, activityArt } from "./topics";
import { isBig } from "./spread";
import { cantonName } from "../../../src/lib/i18n";

export function topic(c:DayCamp,lang:DcLang) {
  return activityLabel(activityOf(c),lang);
}

// Swiss providers often specify eligibility by birth year instead of exact age.
export function cohorts(c:DayCamp) {
  const m = c.summary_de?.match(/Jahrgänge (20[0-9]{2}) bis (20[0-9]{2})/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
export function ageLabel(c:DayCamp,lang:DcLang) {
  const years=cohorts(c);
  return years ? (tr(lang,"Jg. ", "Nés en ", "Born ", "Nati nel "))+years.join("–") : formatAge(lang,c.age_min,c.age_max);
}
export function dateLabel(lang:DcLang,start:string,end:string|null) {
  const fmt = new Intl.DateTimeFormat(lang+"-CH",{timeZone:"Europe/Zurich",year:"numeric",month:"short",day:"numeric"});
  return end ? fmt.formatRange(new Date(start),new Date(end)) : fmt.format(new Date(start));
}
const swiss = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
export const day = (s: string) => swiss.format(new Date(s));

const synonyms: [RegExp,string][] = [
  [/AI Studio/i,"KI künstliche Intelligenz IA intelligence artificielle"],
  [/SPIKE/i,"Robotik Robotique LEGO Roboter"],
  [/Minecraft|Roblox/i,"Coding Programmieren Programmierung jeux vidéo programmation codage"],
  [/bike camp/i,"Velo Fahrrad VTT vélo"],
  [/fashion design/i,"Mode Modedesign création"],
  [/visual arts/i,"Kunst arts visuels"],
  [/swimming/i,"Schwimmen natation"],
  [/robotics/i,"Robotik robotique"],
  [/creative play/i,"Kreativatelier jeux créatifs"],
  [/gaming & sport/i,"Videospiele jeux vidéo"],
  [/football camp|foot kids/i,"Fussball Fußball"],
  [/pferdecamp/i,"Reiten cheval équitation"],
  [/sciences/i,"Naturwissenschaften"],
];
function option(c: DayCamp, lang: DcLang) {
  const dates = c.dates?.length ? c.dates : [c];
  return {
    id: c.slug, title: c.title, url: pathFor(c, lang), topic: topic(c, lang), topics: activityKeys(c), art: activityArt[activityOf(c)?.[0] ?? "other"],
    lat: c.lat, lon: c.lon, min: c.age_min, max: c.age_max, price: c.price_chf,
    lunch: c.lunch_included, half: c.half_day,
    big: isBig(c.organizer_name),
    canton:c.canton, years:cohorts(c), startTime:c.day_start, endTime:c.day_end,
    search: [c.title, topic(c,lang), c.canton && cantonName(lang,c.canton),topic(c,"de"),topic(c,"fr"),c.canton && cantonName("de",c.canton),c.canton && cantonName("fr",c.canton), c.organizer_name==="Futurekids" && "Future Kids Computer Camp Computercamp Informatik Informatique Feriencamp Stage",
      c.locality==="Lancy" && "Genève Genf Geneva", c.zip, c.locality, c.canton, c.venue_name, c.organizer_name, ...synonyms.filter(([pattern])=>pattern.test(c.title)).map(([,words])=>words)].join(" "),
    source:c.source_url, intro:summary(c,lang),
    rows: [
      [tr(lang,"Ort", "Lieu", "Location", "Località"), [c.locality, c.canton].filter(Boolean).join(" · ")],
      [tr(lang,"Termine", "Dates", "Dates", "Date"), dates.map(d => dateLabel(lang,d.starts_at,d.ends_at)).join(" / ")],
      [tr(lang,"Alter", "Âge", "Age", "Età"), ageLabel(c,lang)],
      [tr(lang,"Preis", "Prix", "Price", "Prezzo"), formatPrice(lang,c.price_chf,c.price_note)],
      [tr(lang,"Zeiten", "Horaires", "Hours", "Orari"), c.day_start && c.day_end && c.day_start.slice(0,5)+"–"+c.day_end.slice(0,5)],
      [tr(lang,"Mittagessen inklusive", "Repas inclus", "Lunch included", "Pranzo incluso"), c.lunch_included == null ? null : c.lunch_included ? (tr(lang,"Ja", "Oui", "Yes", "Sì")) : (tr(lang,"Nein", "Non", "No", "No"))],
      [tr(lang,"Anbieter", "Organisation", "Provider", "Organizzatore"), c.organizer_name],
    ]
  };
}
export function entry(c:DayCamp,lang:DcLang) {
  const base=option(c,lang);
  return {...base, periods:(c.dates ?? [c]).map(d=>({
    start:day(d.starts_at), end:day(d.ends_at || d.starts_at),
    label:dateLabel(lang,d.starts_at,d.ends_at),
    href:d.registration_url ?? d.source_url,
    variant:c.dates ? option(d,lang) : undefined,
  }))};
}
export type Entry = ReturnType<typeof entry>;

