import {addDays,weekdays,amount,withinWeek,suggest,fits} from "./holiday";
import {initComparison} from "./compare";
import {saved,toggleFavorite} from "./favorites";
import {tr} from "./translate";
import type {DcLang} from "./site";
import {initPlan} from "./weeks";

export interface Session {
 overnight?:boolean;languages:string[];tags:string[];
 hours:string|null; lunch:boolean|null;
 id:string; group:string; aliases?:string[]; name:string; variant:string; own:boolean;
 url:string; image:string; canton:string; town:string; approx?:boolean; lat:number|null; lon:number|null;
 start:string; end:string|null; added:string|null; dates:string; age:string;
 years:number[]|null; min:number|null; max:number|null; price:number|null; note:boolean; half:boolean|null;
}
const root=document.querySelector<HTMLElement>("#family")!;
const lang=root.lang as DcLang;
const t=(...v:[string,string,string,string])=>tr(lang,...v);
const get=(id:string)=>root.querySelector<HTMLInputElement>("#"+id)!;
const rows:Session[]=JSON.parse(document.getElementById("family-data")!.textContent!);
const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich"}).format(new Date());
const ms=86400000;
const days=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/ms;
function rate(s:Session){
 if(s.note||s.price==null||!s.end)return;
 const n=days(s.start,s.end)+1, weekday=new Date(s.start).getUTCDay();
 if(weekday && n>0 && weekday+n<=6)return {cost:s.price/n,n};
}
const plan=initPlan(rows,lang,today);
const compare=initComparison(rows,lang,rate);
const origins=new Map<string,number[][]>();
function coords(s:Session){
 return s.lat!=null && s.lon!=null && (s.lat!==0||s.lon!==0);
}
for(const s of rows)if(!s.overnight&&coords(s)&&s.town){
 if(!origins.has(s.town))origins.set(s.town,[]);
 origins.get(s.town)!.push([s.lat!,s.lon!]);
}
const origin=root.querySelector<HTMLSelectElement>("#origin")!;
origin.add(new Option(t("Alle Orte","Tous les lieux","All towns","Tutti i luoghi"),""));
for(const town of [...origins.keys()].sort())origin.add(new Option(town,town));
let gps:number[]|undefined,request=0;
function distance(s:Session,point:number[]){
 if(!coords(s))return Infinity;
 const r=Math.PI/180, [a,b]=point;
 const h=Math.sin((s.lat!-a)*r/2)**2+Math.cos(a*r)*Math.cos(s.lat!*r)*Math.sin((s.lon!-b)*r/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
get("gps").onclick=()=>{
 const token=++request;
 const fail=()=>{if(token===request)get("geo").textContent=t("Bitte Ort wählen.","Choisir un lieu.","Please choose a town.","Scegli una località.")};
 if(!navigator.geolocation)return fail();
 get("geo").textContent="…";
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(token!==request)return;
  proposal.replaceChildren();gps=[coords.latitude,coords.longitude];
  origin.value="";
  get("geo").textContent=get("gps").textContent;
  refresh();
 },fail,{timeout:10000});
};
function stopGPS(){request++;gps=undefined;get("geo").textContent=""}
origin.onchange=()=>{stopGPS();refresh()};
const ages=[...root.querySelectorAll<HTMLInputElement>(".years")];
const params=new URLSearchParams(location.search);
const week=get("windowStart");
const term=get("term"),liked=get("liked"),mode=get("mode"),radius=get("radius");
let period=params.get("from")&&params.get("until")&&params.get("canton")?params:null;
const periodNote=document.createElement("p");
if(period){
 periodNote.textContent=[period.get("town"),period.get("canton"),period.get("from"),period.get("until")].filter(Boolean).join(" · ");
 week.parentElement!.before(periodNote);
}


let focusId=new URLSearchParams(location.search).get("camp");
let focus=rows.find(s=>s.id===focusId)?.group;
let limit=9;
function refresh(){limit=9;render()}
const from=get("autoFrom"),until=get("autoUntil"),budget=get("budget"),drop=get("drop"),pick=get("pick"),proposal=get("proposal");
const stay=get("stay"),interest=get("interest"),course=get("course"),destination=get("destination"),weekly=get("weekly");
const filters=[stay,interest,course,destination,weekly];
const night=t("Übernachtung","Hébergement","Overnight","Pernottamento");
stay.value=params.get("stay")==="both"?"both":params.get("stay")==="night"||rows.find(s=>s.id===focusId)?.overnight?"night":"day";
interest.value=params.get("interest")||"";
const ceiling=()=>weekly.value?Math.round(weekly.valueAsNumber*100):Infinity;
function matches(s:Session){
 return (stay.value==="both"||stay.value===(s.overnight?"night":"day"))&&
  (!interest.value||s.tags.includes(interest.value))&&(!course.value||s.languages.includes(course.value))&&
  (!destination.value||(s.canton==="GB")===(destination.value==="abroad"));
}
for(const el of [week,term,liked,mode,radius,drop,pick,...filters,...ages])el.oninput=()=>{focus=undefined;refresh()};
get("clear").onclick=()=>{
 stay.value="day";interest.value=course.value=destination.value=weekly.value="";period=null;defaults();proposal.replaceChildren();periodNote.remove();stopGPS();origin.value=week.value=term.value="";liked.checked=false;mode.value="all";radius.value="25";
 ages.forEach(a=>a.value="");focus=undefined;focusId=null;
 history.replaceState(null,"",location.pathname);refresh();
};
get("more").onclick=()=>{limit+=12;render()};
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text=""){
 const el=document.createElement(tag);el.textContent=text;return el;
}
from.min=until.min=today;
function defaults(){
 from.value=period?.get("from")||"";
 if(from.value&&from.value<today)from.value=today;
 until.value=period?.get("until")||"";
 drop.value=pick.value=budget.value="";
}
defaults();
function centerPoint(){
 const places=origins.get(origin.value);
 return gps??(places&&[0,1].map(i=>places.reduce((n,p)=>n+p[i],0)/places.length));
}
for(const input of [from,until,budget,drop,pick,...filters,...ages,radius,origin]){
 input.addEventListener("input",()=>proposal.replaceChildren());
}
get("generate").onclick=()=>{
 proposal.replaceChildren();
 const warn=(message:string)=>{proposal.append(node("p",message));proposal.focus()};
 if(interest.value==="family"&&stay.value!=="day"){
  warn(t("Familienpakete mit Eltern brauchen eine individuelle Offerte.","Les séjours avec parents nécessitent un devis.","Stays with parents require a separate quote.","I soggiorni con genitori richiedono un preventivo."));
  const family=rows.find(s=>s.tags.includes("family")&&matches(s));
  if(family){
   const link=node("a",family.name+" ↗");link.href=family.url;proposal.append(link);
  }
  return;
 }
 const children=ages.filter(a=>a.value).map(a=>a.valueAsNumber);
 if(!children.length)return warn(t("Bitte Alter eintragen.","Indiquez les âges.","Enter ages.","Inserisci le età."));
 for(const input of [...ages,from,until,budget,weekly,drop,pick])if(!input.reportValidity())return;
 const a=from.value,b=until.value,n=days(a,b)+1;
 if(n<1||n>84||a.length!==10||b.length!==10)return warn(t("Bitte 1 bis 84 Tage auswählen.","Sélectionnez 1 à 84 jours.","Choose 1 to 84 days.","Scegli da 1 a 84 giorni."));
 if(stay.value!=="night"&&drop.value&&pick.value&&drop.value>=pick.value)return warn(t("Abholung muss später sein.","Départ après l’arrivée.","Pick-up must be later.","Il ritiro deve essere successivo."));
 const center=centerPoint();
 if(!center&&!period&&stay.value==="day")return warn(t("Bitte Ausgangspunkt wählen.","Choisissez un point de départ.","Choose an origin.","Scegli la partenza."));
 const kids=children.length,cap=budget.value?Math.round(budget.valueAsNumber*100):Infinity;
 const eligible=rows.filter(s=>s.start>=a&&s.start<=b&&
  matches(s)&&(s.overnight||(!center&&!period)||(center?distance(s,center)<=Number(radius.value):s.canton===period!.get("canton")&&(!period!.get("town")||s.town.endsWith(period!.get("town")!))))&&
  fits(s,children,drop.value,pick.value));
 const result=suggest(eligible,a,b,kids,cap,ceiling());
 const cash=(v:number)=>new Intl.NumberFormat(lang+"-CH",{style:"currency",currency:"CHF"}).format(v/100);
 const date=(d:string)=>new Intl.DateTimeFormat(lang+"-CH",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(d));
 const total=weekdays(a,b).length;
 const quantity=kids+" "+t("Kinder","enfants","children","bambini");
 proposal.append(node("h3",quantity+" · "+result.days+" / "+total+" "+t("Wochentage mit Camp","jours de semaine avec camp","weekdays with camp","giorni feriali con campo")));
 proposal.append(node("strong",cash(result.cost)+(isFinite(cap)?" · "+t("Übrig","Reste","Left","Residuo")+" "+cash(cap-result.cost):"")));
 if(!result.days){
  const more=(isFinite(cap)||weekly.value)&&suggest(eligible,a,b,kids,Infinity).days>0;
  proposal.append(node("p",more?t("Kein Termin im Budget. Erhöhe den Betrag.","Budget insuffisant. Augmentez le montant.","No sessions within budget. Increase the amount.","Budget insufficiente. Aumenta l’importo."):t("Kein gemeinsamer Termin. Prüfe Zeitraum, Umkreis und Zeiten.","Aucune date commune. Vérifiez dates, rayon et horaires.","No common session. Check dates, radius and hours.","Nessun turno comune. Verifica date, raggio e orari.")));
 }
 for(let i=0;i<n;i+=7){
  const start=addDays(a,i),end=addDays(a,Math.min(n-1,i+6));
  const box=node("article");
  box.append(node("strong",start===end?date(start):date(start)+" – "+date(end)));
  for(const s of result.items.filter(s=>s.start<=end&&s.end!>=start)){
   const link=node("a",s.variant||s.name);link.href=s.url;
   const line=node("p");
   line.append(link,(s.variant.includes(s.town)?"":" · "+s.town)+" · "+s.dates+" · "+(s.overnight?night:s.hours||t("Zeiten prüfen","Horaires à vérifier","Check hours","Verifica orari"))+" · "+
    (s.start<start?t("Fortsetzung","Suite","Continued","Continua"):cash(amount(s,kids))));
   if(s.own)line.append(" · "+t("Eigenes Angebot","Notre offre","Our offer","Nostra offerta"));
   box.append(line);
  }
  const open=weekdays(start,end).filter(day=>!result.items.some(s=>s.start<=day&&s.end!>=day));
  if(open.length)box.append(node("p",t("Offen","Libres","Open","Liberi")+" · "+open.map(date).join(", ")));
  proposal.append(box);
 }
 if(result.days){
  const accept=node("button",t("In meinen Plan übernehmen","Ajouter à mon planning","Use this plan","Usa questo piano"));
  accept.onclick=()=>plan.replace(result.items,kids,a,Math.ceil(n/7),b);proposal.append(accept);
 }
 proposal.focus();
};

function render(){
 get("nightNote").hidden=stay.value==="day";
 for(const control of [drop,pick,radius,origin,get("gps")])control.disabled=stay.value==="night";
 const children=ages.filter(a=>a.value!==""||!a.validity.valid).map(a=>a.validity.valid?a.valueAsNumber:NaN);
 const center=centerPoint();
 const q=term.value.trim().toLowerCase();
 const list=rows.filter(s=>{
  if(!matches(s)||s.start<today||focus&&focus!==s.group)return false;
  if(week.value&&(days(week.value,s.start)<0||days(week.value,s.start)>=7))return false;
  if(liked.checked&&!saved.has(s.group)&&!s.aliases?.some(a=>saved.has(a)))return false;
  if(period&&(!s.overnight&&s.canton!==period.get("canton")||s.start<period.get("from")!||(s.end||s.start)>period.get("until")!||!s.overnight&&period.get("town")&&!s.town.endsWith(period.get("town")!)))return false;
  if(q&&![s.name,s.variant,s.town,s.canton].join(" ").toLowerCase().includes(q))return false;
  if(mode.value==="new"&&(!s.added||days(s.added,today)>=30||s.added>today))return false;
  if(mode.value==="soon"&&days(today,s.start)>30)return false;
  if(mode.value==="cheap"&&!rate(s))return false;
  if(weekly.value&&(s.note||s.price==null||!withinWeek(s)||amount(s,children.length||1)>ceiling()))return false;
  if(!s.overnight&&center&&distance(s,center)>Number(radius.value))return false;
  return fits(s,children,drop.value,pick.value);
 });
 function score(s:Session){
  if(focus&&s.id===focusId)return -Infinity;
  if(mode.value==="cheap")return rate(s)!.cost;
  if(mode.value==="new")return -Date.parse(s.added!);
  return center&&mode.value==="all"?distance(s,center):Date.parse(s.start);
 }
 const groups=new Map<string,Session[]>();
 for(const s of list.sort((a,b)=>score(a)-score(b)||a.start.localeCompare(b.start))){
  if(!groups.has(s.group))groups.set(s.group,[]);
  groups.get(s.group)!.push(s);
 }
 get("matches").textContent=groups.size+" Camps · "+list.length+" "+t("Termine","dates","sessions","turni");
 get("jump").textContent="↓ "+get("matches").textContent;
 const results=get("results");results.replaceChildren();
 if(!groups.size)results.append(node("p",t("Kein Treffer. Filter zurücksetzen oder Umkreis erweitern.","Aucun résultat. Modifiez les filtres.","No matches. Try changing filters.","Nessun risultato. Modifica i filtri.")));
 get("more").hidden=groups.size<=limit;
 for(const options of [...groups.values()].slice(0,limit)){
  const first=options[0],card=node("div"),img=node("img"),select=node("select"),info=node("div");
  card.className="result";img.src=first.image;img.alt="";img.loading="lazy";
  select.setAttribute("aria-label",first.name);
  for(const s of options)select.add(new Option(s.dates+(s.variant!==s.name?" · "+s.variant:""),s.id));
  if(options.some(s=>s.id===focusId))select.value=focusId!;
  card.append(img,node("h3",first.name),select,info);
  function show(){
   const s=options[select.selectedIndex],r=rate(s),buttons=node("div"),a=node("a",t("Details","Détails","Details","Dettagli"));
   const add=node("button","+ "+t("Plan","Plan","Plan","Piano"));
   a.href=s.url;buttons.className="line";
   add.onclick=()=>{plan.add(s,children.length||1);add.textContent="✓";};
   const jump=node("a","↑ "+t("Vergleich","Comparatif","Compare","Confronto"));jump.href="#compare";jump.setAttribute("aria-label",t("Zum Vergleich","Comparatif","View comparison","Confronto"));buttons.append(a);if(!s.tags.includes("family"))buttons.append(add);buttons.append(compare(s),jump);
   const price=s.price==null?"CHF ?":"CHF "+s.price+(s.note?"*":"");
   info.replaceChildren(node("p",[s.town,s.overnight&&night,s.languages.join(" / ").toUpperCase(),!s.overnight&&center&&(s.approx||!gps?"≈ ":"")+distance(s,center).toFixed(1)+" km",s.age,
    s.half===true?t("Halbtags","Demi-journée","Half day","Mezza giornata"):s.half===false?t("Ganztags","Journée","Full day","Giornata"):"",
    s.own&&t("Eigenes Angebot","Notre offre","Our offer","Nostra offerta")].filter(Boolean).join(" · ")),
    node("strong",price+(r?" · ≈ CHF "+Number(r.cost.toFixed(2))+" / "+t("Tag","jour","day","giorno")+" (×"+r.n+")":"")),
    node("p",s.variant===s.name?"":s.variant));
   if(s.note)info.append(node("small",t("* Tarifdetails prüfen","* Voir conditions","* Check rate details","* Verifica tariffa")));
   if(mode.value==="new")info.append(node("p",t("Erfasst","Ajouté","Added","Aggiunto")+" "+s.added));
   const star=node("button",(saved.has(s.group)?"♥ ":"♡ ")+t("Merkliste","Favoris","Favourites","Preferiti"));
   star.setAttribute("aria-pressed",String(saved.has(s.group)));
   star.onclick=()=>toggleFavorite(s.group);
   buttons.prepend(star);
   info.append(buttons);
  }
  select.onchange=show;show();results.append(card);
 }
}
render();

document.addEventListener("favoriteschange",render);
