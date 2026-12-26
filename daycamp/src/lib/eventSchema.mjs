// Google Event markup is restricted to individual, publicly listed sessions.
// The source database uses NULL for unknown values; never manufacture a venue,
// a performer or live booking availability to satisfy an optional warning.
const SCHEMA = "https://schema.org/";
const clean = v => typeof v === "string" && v.trim() ? v.trim() : undefined;

export function httpUrl(value) {
  try {
    const u = new URL(clean(value));
    return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password ? u.href : undefined;
  } catch {
    return undefined;
  }
}

// First-party domains from the existing published provider sources, plus
// verified official domains for providers whose registration is outsourced.
// Do not infer an organizer's identity from an arbitrary booking platform.
const providerSites = {
  "futurekids": "https://futurekids.io/",
  "ms sports": "https://www.mssports.ch/",
  "mssports": "https://www.mssports.ch/",
  "ecolint": "https://www.ecolint-camps.ch/",
  "kids up genève": "https://www.kidsup.ch/geneve/",
  "verein robi-spiel-aktionen": "https://www.robi-spiel-aktionen.ch/",
  "l'entrepôt": "https://lentrepot.ch/",
  "cpv genève": "https://camps.ch/",
  "cpv - camps & centres aérés": "https://camps.ch/",
  "cirquenbulle": "https://www.cirquenbulle.ch/",
  "explorit": "https://explorit.ch/",
  "techlabs": "https://www.techlabs.ch/",
  "filmkids": "https://filmkids.ch/",
  "verein filmkids.ch": "https://filmkids.ch/",
  "filmkids in kooperation mit sportamt der stadt zürich": "https://filmkids.ch/",
  "fita basel": "https://www.fita-basel.ch/",
  "rafting-loisirs": "https://rafting-loisirs.ch/",
  "helvetic institute": "https://www.helveticinstitute.ch/",
  "tasis": "https://summer.tasis.ch/",
  "totem ecublens": "https://totem.ch/",
  "frilingue / family hostel": "https://family-hostel.ch/",
  "e9 basel": "https://e-9.ch/",
  "e9": "https://e-9.ch/",
  "zentrum paul klee": "https://www.zpk.org/",
  "fachstelle tagesstrukturen basel-stadt": "https://www.bs.ch/",
  "zirkusschule marotte gmbh adliswil": "https://marotte.ch/",
  "zirkusschule marotte gmbh": "https://marotte.ch/",
  "zirkusschule marotte": "https://marotte.ch/",
  "sportamt der stadt zürich": "https://www.stadt-zuerich.ch/spa",
  "tchouk loisir": "https://tchoukballgeneve.ch/",
  "asa summer camp (all sport association)": "https://asasummercamp.allsportassociation.ch/",
  "all sport association (asa)": "https://asasummercamp.allsportassociation.ch/",
  "cirque toamême": "https://toameme.ch/",
  "toamême": "https://toameme.ch/",
  "codora": "https://codora.ch/",
  "lingue e sport": "https://linguesport.ch/",
  "zirkusschule tortellini": "https://www.zirkusschule-luzern.ch/",
  "kleine kunstschule": "https://www.kleinekunstschule.ch/",
  "philosophisch-naturwissenschaftliche fakultät der universität basel": "https://www.unibas.ch/",
  "reiten (er)leben, antonia koller": "https://www.reiten-erleben.ch/",
  "fundación real madrid clinics": "https://frmclinics.ch/",
  "intersoccer": "https://www.intersoccer.ch/",
  "camp4you": "https://camp4you.ch/",
  "page to stage": "https://www.pagetostage.ch/",
  "all sport association": "https://asasummercamp.allsportassociation.ch/",
  "asa summer camp": "https://asasummercamp.allsportassociation.ch/",
  "thuner ferienpass": "https://thunerferienpass.feriennet.projuventute.ch/",
  "kanton st.gallen": "https://www.sg.ch/",
  "kanton st.gallen, amt für sport": "https://www.sg.ch/",
  "amt für sport st.gallen": "https://www.sg.ch/",
};

export function organizerWebsite(camp) {
  if (clean(camp.organizer_name)?.toLowerCase() === "amt für sport" &&
      camp.canton === "FR" && /^https:\/\/www\.fr\.ch\//.test(camp.source_url ?? "")) {
    return "https://www.fr.ch/de/sjsd/spa/amt-fuer-sport-spa-leistungen";
  }
  return Object.hasOwn(providerSites, clean(camp.organizer_name)?.toLowerCase() ?? "")
    ? providerSites[clean(camp.organizer_name).toLowerCase()]
    : undefined;
}

export function eventLocation(camp) {
  const locality = clean(camp.locality);
  const normalize = v => clean(v)?.toLocaleLowerCase("de-CH");
  const specific = v => clean(v) && normalize(v) !== normalize(locality) &&
    normalize(v) !== normalize(camp.canton) && !/^(tbd|tba|noch offen|à définir|à confirmer|unbekannt|unknown|da definire|to be announced)$/i.test(clean(v));
  const venue = specific(camp.venue_name) ? clean(camp.venue_name) : undefined;
  const street = specific(camp.address) ? clean(camp.address) : undefined;
  // A city/canton by itself is not a venue. A named venue in a known town
  // can be identified even when the exact street number has not been supplied.
  // A known street + town is also valid when the venue name is absent.
  if (!locality || (!street && !venue)) return undefined;
  return {
    "@type": "Place",
    name: venue,
    address: {
      "@type": "PostalAddress",
      streetAddress: street,
      addressLocality: locality,
      postalCode: clean(camp.zip),
      addressRegion: clean(camp.canton),
      addressCountry: camp.canton === "LI" ? "LI" : camp.canton ? "CH" : undefined,
    },
  };
}

const swissDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
function date(value) {
  const d = new Date(value);
  return value && Number.isFinite(d.valueOf()) ? swissDay.format(d) : undefined;
}

// "availability" and "performer" are optional source-verified evidence.
// No live ticket inventory is imported at present; an active registration
// link does not prove that seats are still available.
export function eventSchema(camp, { url, description, image, availability, performer } = {}) {
  if (camp.dates?.length > 1) return undefined;
  const location = eventLocation(camp);
  const startDate = date(camp.starts_at);
  const endDate = date(camp.ends_at);
  const name = clean(camp.title);
  const canonical = httpUrl(url);
  if (!location || !startDate || !name || !canonical || (endDate && endDate < startDate)) return undefined;
  const booking = httpUrl(camp.registration_url);
  const knownPrice = typeof camp.price_chf === "number" && Number.isFinite(camp.price_chf) && camp.price_chf >= 0;
  const knownAvailability = ["InStock", "SoldOut", "PreOrder"].includes(availability) ? SCHEMA + availability : undefined;
  const performerName = clean(performer?.name);
  const organizerName = clean(camp.organizer_name);
  return {
    "@context": SCHEMA,
    "@type": "Event",
    "@id": canonical + "#event",
    url: canonical,
    name,
    description: clean(description),
    image: httpUrl(image),
    startDate,
    endDate,
    // Published forthcoming dates are scheduled, Google's default status.
    eventStatus: SCHEMA + "EventScheduled",
    eventAttendanceMode: SCHEMA + "OfflineEventAttendanceMode",
    location,
    organizer: organizerName ? { "@type": "Organization", name: organizerName, url: organizerWebsite(camp) } : undefined,
    performer: performerName && ["Person", "PerformingGroup"].includes(performer.type)
      ? { "@type": performer.type, name: performerName } : undefined,
    offers: booking && knownPrice ? {
      "@type": "Offer", url: booking, price: camp.price_chf, priceCurrency: "CHF",
      availability: knownAvailability,
    } : undefined,
  };
}
