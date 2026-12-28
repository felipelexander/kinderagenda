import { tr } from "./translate";
import type { Entry } from "./discover";
import { saved } from "./favorites";
import { spread } from "./spread";
import "leaflet/dist/leaflet.css";

const root = document.querySelector<HTMLElement>("#finder")!;
const payload = document.getElementById("camp-data")!;
const entries: Entry[] = JSON.parse(payload.textContent!);
payload.remove();
const visible = entries.slice();
const lang = document.documentElement.lang.split("-")[0] as import("./site").DcLang;
const form = root.querySelector("form")!;
const query = new URLSearchParams(location.search);
if (query.has("holiday") && !root.dataset.mode) {
  for (const key of ["canton","from","until","q"]) {
    const field = form.elements.namedItem(key);
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value=query.get(key) || "";
  }
  form.querySelector<HTMLInputElement>("[name=inside]")!.checked=true;
}
const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-camp]"));
const toggle = root.querySelector<HTMLButtonElement>("#toggle-map")!;
const panel = root.querySelector<HTMLElement>("#map-panel")!;
const coverage = root.querySelector<HTMLElement>("#coverage")!;
const mapBox = root.querySelector<HTMLElement>("#map")!;
const view = root.querySelector<HTMLButtonElement>("#view")!;
const dialog = root.querySelector("dialog")!;
const checks = cards.map(card => card.querySelector<HTMLInputElement>("[data-compare]")!);
const normalize = (s:string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
const texts = entries.map(c => normalize(c.search));
const normalizeSwiss = (s:string) => s.replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u");
const swissTexts = texts.map(normalizeSwiss);
function anchor(c:Entry) {
  const a = document.createElement("a");
  a.href = c.url;
  a.textContent = c.title;
  return a;
}

function selection() {
  const selected = visible.filter((_,i) => checks[i].checked);
  view.disabled = selected.length < 2;
  view.querySelector("span")!.textContent = String(selected.length);
  checks.forEach(box => box.disabled = selected.length >= 4 && !box.checked);
  return selected;
}
checks.forEach(box => {
  box.parentElement!.hidden = false;
  box.onchange = selection;
});
view.onclick = () => {
  const selected = selection();
  const table = dialog.querySelector("table")!;
  table.replaceChildren();
  const header = table.createTHead().insertRow();
  header.append(document.createElement("th"));
  for (const c of selected) {
    const th = document.createElement("th");
    th.scope = "col";
    th.append(anchor(c));
    header.append(th);
  }
  const body = table.createTBody();
  selected[0].rows.forEach(([label],i) => {
    const row = body.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    row.append(th);
    selected.forEach(c => row.insertCell().textContent = c.rows[i][1] || "–");
  });
  dialog.showModal();
};

let map: import("leaflet").Map | undefined;
let markers: import("leaflet").LayerGroup;
let generation = 0;
async function renderMap(matches: Entry[]) {
  const current = ++generation;
  if (panel.hidden) return;
  const located = matches.filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon));
  coverage.textContent = tr(lang,`${located.length} von ${matches.length} mit Standort`,`${located.length} sur ${matches.length} avec coordonnées`,`${located.length} of ${matches.length} mapped`,`${located.length} di ${matches.length} sulla mappa`);
  mapBox.hidden = !located.length;
  if (!located.length) return;
  const L = await import("leaflet");
  if (generation !== current || panel.hidden) return;
  if (!map) {
    map = L.map(mapBox,{scrollWheelZoom:false});
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    markers = L.layerGroup().addTo(map);
  }
  map.invalidateSize();
  markers.clearLayers();
  const groups = new Map<string,Entry[]>();
  for (const c of located) {
    const key = c.lat+","+c.lon;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(c);
  }
  const bounds = L.latLngBounds([]);
  for (const group of groups.values()) {
    const first = group[0];
    const point: [number,number] = [first.lat!,first.lon!];
    bounds.extend(point);
    const popup = document.createElement("div");
    for (const c of group) {
      const p = document.createElement("p");
      p.append(anchor(c),document.createElement("br"),c.rows[3][1] || "–");
      popup.append(p);
    }
    const label = group.length > 1 ? group.length+" Camps" : first.price != null ? "CHF "+first.price : "Camp";
    const badge = document.createElement("b");
    badge.textContent = label;
    badge.style.cssText = "display:block;text-align:center;border-radius:16px;background:#164d39;color:white;padding:6px;box-shadow:0 2px 6px #0003";
    const icon = L.divIcon({html:badge,className:"price",iconSize:[88,30]});
    L.marker(point,{icon,title:first.title}).addTo(markers).bindPopup(popup,{maxHeight:220});
  }
  map.fitBounds(bounds,{padding:[50,35],maxZoom:14,animate:false});
}

const grid = cards[0].parentElement!;
const more = document.createElement("p");
more.className = "more-big";
more.hidden = true;
more.append(document.createElement("button"));
more.querySelector("button")!.type = "button";
more.querySelector("button")!.className = "btn";
more.querySelector("button")!.onclick = () => { grid.setAttribute("data-all",""); more.hidden = true; };
grid.after(more);
const suggestion=document.createElement("a");
suggestion.hidden=true;
suggestion.style.cssText="background:#ffedab;color:#103d38;padding:12px;border-radius:16px;font-weight:bold;overflow-wrap:anywhere";
const second=suggestion.cloneNode() as HTMLAnchorElement;
for(const link of [suggestion,second])link.style.marginBlock="8px";
root.querySelector("#results")!.after(suggestion,second);
const originalOrder = entries.map((_,i)=>i);
const topicButtons = Array.from(form.querySelectorAll<HTMLButtonElement>("[data-topic]"));
function update() {
  const values = new FormData(form);
  const get = (name:string) => String(values.get(name) || "");
  const words = normalize(get("q")).trim().split(/\s+/);
  const from = get("from"), until = get("until");
  const invalidTime = !!(get("drop") && get("pickup") && get("drop")>=get("pickup"));
  const invalid = invalidTime || !!(from && until && from > until);
  const age = Number(get("age"));
  const dates:string[] = [];
  const topicCounts = new Map<string,number>();
  let allCount=0;
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich"}).format(new Date());
  const cutoff=new Date(Date.parse(today)+30*86400000).toISOString().slice(0,10);
  const matches = entries.filter((c,i) => {
    // All filters must hold for the same session, including same-day variants.
    const eligible = c.periods.filter(({start,end,variant}) => {
      if (root.dataset.mode==="soon" && (start<today || start>=cutoff)) return false;
      const v=variant ?? c;
      const year = Number(start.slice(0,4))-age;
      const ageFits = !get("age") || (v.years ? year>=v.years[0] && year<=v.years[1]
        : (v.min!=null || v.max!=null) && age >= (v.min ?? 0) && age <= (v.max ?? Infinity));
      const extra=variant ? normalize(variant.search) : "";
      return ageFits && (!get("startDate") || get("startDate")===start) && (!from || (get("inside") ? start : end)>=from)
        && (!until || (get("inside") ? end : start)<=until)
        && words.every(w=>texts[i].includes(w) || swissTexts[i].includes(normalizeSwiss(w)) || extra.includes(w))
        && (!get("drop") || (v.startTime && v.startTime.slice(0,5)<=get("drop") && (!v.endTime || v.endTime.slice(0,5)>get("drop"))))
        && (!get("pickup") || (v.endTime && v.endTime.slice(0,5)>=get("pickup") && (!v.startTime || v.startTime.slice(0,5)<get("pickup"))))
        && (!get("price") || (v.price!=null && v.price<=Number(get("price"))))
        && (!get("lunch") || v.lunch)
        && (!get("half") || v.half);
    });
    if (get("sort")==="price") eligible.sort((a,b)=>
      (a.variant?.price ?? Infinity)-(b.variant?.price ?? Infinity));
    const eligibleCamp = !invalid && (!get("canton") || c.canton===get("canton"))
      && (!get("saved") || saved.has(c.id)) && eligible.length>0;
    if (eligibleCamp) {
      allCount++;
      const keys=new Set(eligible.flatMap(p=>(p.variant??c).topics));
      for (const key of keys) topicCounts.set(key,(topicCounts.get(key)??0)+1);
    }
    const selected=get("topic");
    const period=eligible.find(p=>!selected || (p.variant??c).topics.some(k=>k===selected));
    dates.push(period?.start || "9999");
    const match = eligibleCamp && period;
    if (match && match.variant) {
      const card=cards[i], v=match.variant;
      visible[i]={...c,rows:v.rows,price:v.price};
      card.querySelector("[data-date]")!.textContent = match.label;
      const art=card.querySelector<HTMLImageElement>(".activity-art")!;
      const src="/camp-activities/activity-"+String(v.art).padStart(2,"0")+".webp";
      if(!art.getAttribute("src")?.startsWith("/brands/")&&art.getAttribute("src")!==src) art.setAttribute("src",src);
      card.querySelector("[data-activity-label]")!.textContent=v.topic;
      const action=card.querySelector<HTMLAnchorElement>(".btn")!;
      if(!action.hash.startsWith("#dates-")) action.href=match.href;
      card.querySelector<HTMLAnchorElement>("[data-source]")!.href=v.source;
      card.querySelector(".intro")!.textContent=v.intro || "";
      const facts=[v.rows[2][1],v.rows[3][1],v.rows[4][1],v.half && tr(lang,"Halbtags", "Demi-journée", "Half day", "Mezza giornata"),
        v.lunch==null ? null : v.lunch ? tr(lang,"Mit Mittagessen", "Repas inclus", "Lunch included", "Pranzo incluso") : tr(lang,"Ohne Mittagessen", "Repas non inclus", "Lunch not included", "Pranzo non incluso")];
      card.querySelector(".facts")!.replaceChildren(...facts.flatMap(value=>{
        if (!value) return [];
        const li=document.createElement("li");
        li.textContent=value;
        return [li];
      }));
      card.querySelectorAll<HTMLElement>("[data-option]").forEach(el=>{
        el.toggleAttribute("data-match",el.dataset.option===v.id);
      });
    }
    cards[i].hidden = !match;
    return match;
  });
  for(const button of topicButtons) {
    const name=button.dataset.topic ?? "";
    const count=name ? topicCounts.get(name)??0 : allCount;
    button.setAttribute("aria-pressed",String(get("topic")===name));
    button.toggleAttribute("data-empty",count===0);
    button.querySelector("[data-topic-count]")!.textContent=String(count);
  }
  const order = [...originalOrder].sort((i,j)=>{
    const a=visible[i], b=visible[j];
    if (get("sort")==="price") {
      const delta=(a.price??Infinity)-(b.price??Infinity);
      if (delta) return delta;
    }
    if (get("sort")==="place") {
      const delta=(a.rows[0][1] || "").localeCompare(b.rows[0][1] || "",tr(lang,"de", "fr", "en", "it"));
      if (delta) return delta;
    }
    return dates[i].localeCompare(dates[j]);
  });
  // Nach Datum: höchstens zwei Camps grosser Anbieter hintereinander, der Rest hinter einen Knopf (lib/spread.ts).
  const spreading = (!get("sort") || get("sort")==="date") && root.dataset.mode!=="saved";
  const shown = order.filter(id=>!cards[id].hidden);
  const picks=["frilingue","futurekids"].map(b=>shown.find(i=>cards[i].dataset.owner===b));
  const filtered=["q","age","topic","from","until","canton","price","drop","pickup"].some(k=>get(k));
  for(const [index,link] of [suggestion,second].entries()){
  const pick=picks[index];
  link.hidden=true;
  if(filtered&&pick!=null&&!root.dataset.mode){
    const card=cards[pick];
    const variant=card.querySelector<HTMLAnchorElement>("[data-match] a[href*='/session']");
    link.dataset.product=card.dataset.camp;
    link.dataset.pick=card.dataset.owner;
    link.href=variant?.href||entries[pick].url;
    link.textContent=tr(lang,"Passendes Eigenangebot","Notre offre compatible","Our matching camp","La nostra proposta")+" · "+entries[pick].title+" · "+card.querySelector("[data-date]")!.textContent+" →";
    link.hidden=false;
  }
  }
  const {main,rest} = spreading ? spread(shown,id=>!!entries[id].big) : {main:shown,rest:[] as number[]};
  const later = new Set(rest);
  order.splice(0,order.length,...main,...rest,...order.filter(id=>cards[id].hidden));
  cards.forEach((card,id)=>card.toggleAttribute("data-more",later.has(id)));
  more.hidden = !rest.length || grid.hasAttribute("data-all");
  more.querySelector("button")!.textContent = tr(lang,"Weitere Sportcamps von MS Sports anzeigen","Voir plus de camps sportifs de MS Sports","Show more MS Sports camps","Mostra altri campi sportivi di MS Sports")+` (${rest.length})`;
  if (order.some((id,i)=>grid.children[i]!==cards[id])) {
    const focus = document.activeElement;
    grid.append(...order.map(id=>cards[id]));
    if (focus instanceof HTMLElement && grid.contains(focus) && !focus.closest("[hidden]")) focus.focus({preventScroll:true});
  }
  root.querySelector("[role=status]")!.textContent = invalidTime ? tr(lang,"Betreuungszeiten prüfen", "Vérifiez les horaires", "Check care hours", "Verifica gli orari") : invalid ? tr(lang,"Datumsbereich prüfen", "Vérifiez les dates", "Check dates", "Verifica le date")
    : !matches.length && form.classList.contains("saved") ? tr(lang,"Noch keine Camps gemerkt. Tippe auf das Herz einer Karte.", "Aucun favori. Touchez le cœur sur une fiche.", "No saved camps yet. Tap the heart on a card.", "Nessun preferito. Tocca il cuore su una scheda.")
    : !matches.length && root.dataset.mode==="soon" ? tr(lang,"Keine passenden Starts in den nächsten 30 Tagen.","Aucun départ correspondant dans les 30 jours.","No matching starts within 30 days.","Nessun inizio corrispondente nei prossimi 30 giorni.")
    : matches.length ? matches.length+(lang==="it" ? (matches.length===1?" campo":" campi") : matches.length===1 ? " Camp" : " Camps") : tr(lang,"Keine Treffer – Filter ändern", "Aucun résultat – ajustez les filtres", "No matches. Try changing the filters.", "Nessun risultato. Prova a cambiare i filtri.");
  renderMap(visible.filter((_,i)=>!cards[i].hidden)).catch(()=>{ coverage.textContent=tr(lang,"Karte konnte nicht geladen werden", "Carte indisponible", "Map unavailable", "Mappa non disponibile"); });
}
toggle.onclick = () => {
  panel.hidden = !panel.hidden;
  toggle.setAttribute("aria-expanded",String(!panel.hidden));
  update();
};
topicButtons.forEach(button=>button.addEventListener("click",()=>{
  const field=form.elements.namedItem("topic");
  if (!(field instanceof HTMLInputElement)) return;
  const value=button.dataset.topic ?? "";
  field.value = field.value===value ? "" : value;
  update();
}));
form.oninput = update;
form.onsubmit = e => {
  e.preventDefault();
  if (form.classList.contains("advisor")) document.getElementById("results")?.focus();
};
form.onreset = () => setTimeout(() => {
  checks.forEach(box => box.checked = false);
  selection();
  update();
});
document.addEventListener("favoriteschange",update);
window.addEventListener("pageshow",event=>{if(event.persisted){selection();update();}});
root.hidden = false;
selection();
update();
