import type { Entry } from "./discover";
import { saved } from "./favorites";
import "leaflet/dist/leaflet.css";

const root = document.querySelector<HTMLElement>("#finder")!;
const entries: Entry[] = JSON.parse(root.dataset.entries!);
const fr = document.documentElement.lang.startsWith("fr");
const t = (de:string, french:string) => fr ? french : de;
const form = root.querySelector("form")!;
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
  const selected = entries.filter((_,i) => checks[i].checked);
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
  coverage.textContent = t(`${located.length} von ${matches.length} mit Standort`,`${located.length} sur ${matches.length} avec coordonnées`);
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
const originalOrder = entries.map((_,i)=>i);
function update() {
  const values = new FormData(form);
  const get = (name:string) => String(values.get(name) || "");
  const words = normalize(get("q")).trim().split(/\s+/);
  const from = get("from"), until = get("until");
  const invalidTime = !!(get("drop") && get("pickup") && get("drop")>=get("pickup"));
  const invalid = invalidTime || !!(from && until && from > until);
  const age = Number(get("age"));
  const dates:string[] = [];
  const matches = entries.filter((c,i) => {
    const period = c.periods.find(({start,end}) => {
      const year = Number(start.slice(0,4))-age;
      const ageFits = !get("age") || (c.years ? year>=c.years[0] && year<=c.years[1]
        : (c.min!=null || c.max!=null) && age >= (c.min ?? 0) && age <= (c.max ?? Infinity));
      return ageFits && (!get("startDate") || get("startDate")===start) && (!from || (get("inside") ? start : end)>=from)
        && (!until || (get("inside") ? end : start)<=until);
    });
    dates.push(period?.start || "9999");
    const match = !invalid && words.every(w=>texts[i].includes(w) || swissTexts[i].includes(normalizeSwiss(w)))
      && (!get("topic") || get("topic")===c.topic)
      && (!get("canton") || c.canton===get("canton"))
      && (!get("drop") || (c.startTime && c.startTime.slice(0,5)<=get("drop") && (!c.endTime || c.endTime.slice(0,5)>get("drop"))))
      && (!get("pickup") || (c.endTime && c.endTime.slice(0,5)>=get("pickup") && (!c.startTime || c.startTime.slice(0,5)<get("pickup"))))
      && (!get("price") || (c.price!=null && c.price<=Number(get("price"))))
      && (!get("lunch") || c.lunch)
      && (!get("half") || c.half)
      && (!get("saved") || saved.has(c.id))
      && period;
    if (match && c.periods.length > 1) {
      cards[i].querySelector("[data-date]")!.textContent = match.label;
      cards[i].querySelector<HTMLAnchorElement>(".btn")!.href = match.href;
    }
    cards[i].hidden = !match;
    return match;
  });
  const order = [...originalOrder].sort((i,j)=>{
    const a=entries[i], b=entries[j];
    if (get("sort")==="price") {
      const delta=(a.price??Infinity)-(b.price??Infinity);
      if (delta) return delta;
    }
    if (get("sort")==="place") {
      const delta=(a.rows[0][1] || "").localeCompare(b.rows[0][1] || "",fr?"fr":"de");
      if (delta) return delta;
    }
    return dates[i].localeCompare(dates[j]);
  });
  if (order.some((id,i)=>grid.children[i]!==cards[id])) {
    const focus = document.activeElement;
    grid.append(...order.map(id=>cards[id]));
    if (focus instanceof HTMLElement && grid.contains(focus) && !focus.closest("[hidden]")) focus.focus({preventScroll:true});
  }
  root.querySelector("[role=status]")!.textContent = invalidTime ? t("Betreuungszeiten prüfen","Vérifiez les horaires") : invalid ? t("Datumsbereich prüfen","Vérifiez les dates")
    : matches.length ? matches.length+(matches.length===1 ? " Camp" : " Camps") : t("Keine Treffer – Filter ändern","Aucun résultat – ajustez les filtres");
  renderMap(matches).catch(()=>{ coverage.textContent=t("Karte konnte nicht geladen werden","Carte indisponible"); });
}
toggle.onclick = () => {
  panel.hidden = !panel.hidden;
  toggle.setAttribute("aria-expanded",String(!panel.hidden));
  update();
};
form.oninput = update;
form.onsubmit = e => e.preventDefault();
form.onreset = () => setTimeout(() => {
  checks.forEach(box => box.checked = false);
  selection();
  update();
});
document.addEventListener("favoriteschange",update);
window.addEventListener("pageshow",()=>{selection();update();});
root.hidden = false;
selection();
update();
