import {initComparison} from "./compare";
import {saved} from "./favorites";
import {tr} from "./translate";
import type {DcLang} from "./site";
import {initPlan} from "./weeks";

export interface Session {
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
for(const s of rows)if(coords(s)&&s.town){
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
  gps=[coords.latitude,coords.longitude];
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
for(const el of [week,term,liked,mode,radius,...ages])el.oninput=()=>{focus=undefined;refresh()};
get("clear").onclick=()=>{
 period=null;periodNote.remove();stopGPS();origin.value=week.value=term.value="";liked.checked=false;mode.value="all";radius.value="25";
 ages.forEach(a=>a.value="");focus=undefined;focusId=null;
 history.replaceState(null,"",location.pathname);refresh();
};
get("more").onclick=()=>{limit+=12;render()};
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text=""){
 const el=document.createElement(tag);el.textContent=text;return el;
}
function render(){
 const children=ages.filter(a=>a.value!==""||!a.validity.valid).map(a=>a.validity.valid?a.valueAsNumber:NaN);
 const places=origins.get(origin.value);
 const center=gps??(places&&[0,1].map(i=>places.reduce((n,p)=>n+p[i],0)/places.length));
 const q=term.value.trim().toLowerCase();
 const list=rows.filter(s=>{
  if(s.start<today||focus&&focus!==s.group)return false;
  if(week.value&&(days(week.value,s.start)<0||days(week.value,s.start)>=7))return false;
  if(liked.checked&&!saved.has(s.group)&&!s.aliases?.some(a=>saved.has(a)))return false;
  if(period&&(s.canton!==period.get("canton")||s.start<period.get("from")!||(s.end||s.start)>period.get("until")!||period.get("town")&&!s.town.endsWith(period.get("town")!)))return false;
  if(q&&![s.name,s.variant,s.town,s.canton].join(" ").toLowerCase().includes(q))return false;
  if(mode.value==="new"&&(!s.added||days(s.added,today)>=30||s.added>today))return false;
  if(mode.value==="soon"&&days(today,s.start)>30)return false;
  if(mode.value==="cheap"&&!rate(s))return false;
  if(center&&distance(s,center)>Number(radius.value))return false;
  return children.every(age=>{
   const year=Number(s.start.slice(0,4))-age;
   return s.years?year>=s.years[0]&&year<=s.years[1]:
    (s.min!=null||s.max!=null)&&age>=(s.min??0)&&age<=(s.max??18);
  });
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
  card.append(img,node("h3",first.name),select,info);
  function show(){
   const s=options[select.selectedIndex],r=rate(s),buttons=node("div"),a=node("a",t("Details","Détails","Details","Dettagli"));
   const add=node("button","+ "+t("Plan","Plan","Plan","Piano"));
   a.href=s.url;buttons.className="line";
   add.onclick=()=>{plan(s,children.length||1);add.textContent="✓";};
   const jump=node("a","↑ "+t("Vergleich","Comparatif","Compare","Confronto"));jump.href="#compare";jump.setAttribute("aria-label",t("Zum Vergleich","Comparatif","View comparison","Confronto"));buttons.append(a,add,compare(s),jump);
   const price=s.price==null?"CHF ?":"CHF "+s.price+(s.note?"*":"");
   info.replaceChildren(node("p",[s.town,center&&(s.approx||!gps?"≈ ":"")+distance(s,center).toFixed(1)+" km",s.age,
    s.half===true?t("Halbtags","Demi-journée","Half day","Mezza giornata"):s.half===false?t("Ganztags","Journée","Full day","Giornata"):"",
    s.own&&t("Eigenes Angebot","Notre offre","Our offer","Nostra offerta")].filter(Boolean).join(" · ")),
    node("strong",price+(r?" · ≈ CHF "+Number(r.cost.toFixed(2))+" / "+t("Tag","jour","day","giorno")+" (×"+r.n+")":"")),
    node("p",s.variant===s.name?"":s.variant));
   if(s.note)info.append(node("small",t("* Tarifdetails prüfen","* Voir conditions","* Check rate details","* Verifica tariffa")));
   if(mode.value==="new")info.append(node("p",t("Erfasst","Ajouté","Added","Aggiunto")+" "+s.added));
   info.append(buttons);
  }
  select.onchange=show;show();results.append(card);
 }
}
render();
