import type {Session} from "./family";
import type {DcLang} from "./site";
import {tr} from "./translate";

function plus(day:string,n:number){
 return new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
}
type Plan={until?:string;first:string; length:number; family:string[]; camps:Record<string,number>};
const key="daycamp.plan.v1";
function read(today:string):Plan{
 try{
  const p=JSON.parse(localStorage.getItem(key)||"null");
  if(p&&/^\d{4}-\d\d-\d\d$/.test(p.first)&&isFinite(Date.parse(p.first))&&p.length>=1&&p.length<=12&&Array.isArray(p.family)&&p.camps)return p;
 }catch{}
 return {first:today,length:6,family:[],camps:{}};
}
export function initPlan(rows:Session[],lang:DcLang,today:string){
 const t=(...v:[string,string,string,string])=>tr(lang,...v);
 const el=(id:string)=>document.querySelector<HTMLInputElement>("#family #"+id)!;
 const first=el("first"),length=el("length"),notice=el("notice");
 const p=read(today);
 const family=t("Familienferien","Vacances en famille","Family holiday","Vacanze in famiglia");
 const format=new Intl.DateTimeFormat(lang+"-CH",{day:"numeric",month:"short",timeZone:"UTC"});
 const short=(date:string)=>format.format(new Date(date));
 const label=t("Kinder","Enfants","Children","Bambini");
 const byId=new Map(rows.map(s=>[s.id,s]));
 const selection=()=>rows.filter(s=>p.camps[s.id]>0).sort((a,b)=>a.start.localeCompare(b.start));
 function events(){
  return [...selection().map(s=>({start:s.start,end:s.end||s.start,title:s.variant+" · "+s.town+" ×"+p.camps[s.id],link:new URL(s.url,location.origin).href,id:s.id})),
   ...p.family.map(start=>({start,end:p.until&&start<=p.until&&plus(start,6)>p.until?p.until:plus(start,6),title:family,link:"",id:start}))].sort((a,b)=>a.start.localeCompare(b.start));
 }
 function update(){
  notice.textContent="";el("copyplan").hidden=true;
  try{localStorage.setItem(key,JSON.stringify(p))}
  catch{notice.textContent=t("Speichern nicht möglich","Stockage impossible","Storage unavailable","Salvataggio impossibile")}
  render();
 }
 function line(text:string){
  const div=document.createElement("div");div.className="week";div.textContent=text;return div;
 }
 function button(text:string,click:()=>void){
  const b=document.createElement("button");b.textContent=text;b.onclick=click;return b;
 }
 function toggle(start:string){
  p.family=p.family.includes(start)?p.family.filter(d=>d!==start):[...p.family,start];update();
 }
 function render(){
  first.value=p.first;length.value=String(p.length);
  const calendar=el("calendar"),chosen=el("chosen");
  calendar.replaceChildren();chosen.replaceChildren();
  const entries=events(),visible=new Set<string>();
  for(let w=0;w<p.length;w++){
   const start=plus(p.first,w*7),end=p.until&&p.until<plus(start,6)?p.until:plus(start,6);
   visible.add(start);
   const open:string[]=[];
   for(let j=0;j<7;j++){
    const date=plus(start,j),day=new Date(date).getUTCDay();
    if(date<=end&&day>0&&day<6&&!entries.some(e=>e.start<=date&&e.end>=date))open.push(short(date));
   }
   const div=line(short(start)+" – "+short(end)+" · "+(open.length?t("Offen","Libres","Open","Liberi")+" "+open.join(", "):t("Termine Mo–Fr","Dates lun–ven","Dates Mon–Fri","Date lun–ven")));
   const b=button(family,()=>toggle(start));b.setAttribute("aria-pressed",String(p.family.includes(start)));
   div.append(b);calendar.append(div);
  }
  let sum=0,unknown=0;
  for(const id of Object.keys(p.camps)){
   if(byId.has(id))continue;
   const div=line(t("Termin nicht verfügbar","Session indisponible","Session unavailable","Turno non disponibile"));
   div.append(button("×",()=>{delete p.camps[id];update()}));chosen.append(div);unknown++;
  }
  for(const e of entries){
   const s=byId.get(e.id);
   const conflict=entries.some(o=>o!==e&&o.start<=e.end&&o.end>=e.start);
   if(!s&&visible.has(e.start)&&!conflict)continue;
   const div=line((conflict?"⚠ "+t("Überschneidung","Conflit","Overlap","Conflitto")+" · ":"")+e.title+" · "+e.start+" – "+e.end);
   if(s){
    const count=document.createElement("select");count.setAttribute("aria-label",label+" "+s.variant);
    for(let n=1;n<=4;n++)count.add(new Option(label+" ×"+n,String(n)));
    count.value=String(p.camps[e.id]);count.onchange=()=>{p.camps[e.id]=+count.value;update()};
    const link=document.createElement("a");link.href=e.link;link.textContent="↗ "+s.town;
    div.append(count,link);
    if(s.price==null)unknown++;else sum+=s.price*p.camps[e.id];
   }
   const remove=button("×",()=>{if(s){delete p.camps[e.id];update()}else toggle(e.start)});
   remove.setAttribute("aria-label",t("Entfernen","Retirer","Remove","Rimuovi")+" "+e.title);
   div.append(remove);chosen.append(div);
  }
  el("sum").textContent="≈ CHF "+Number(sum.toFixed(2))+(unknown?" + "+unknown+" "+t("ohne Preis","sans prix","unpriced","senza prezzo"):"");
  el("export").disabled=!entries.length;
 }
 first.onchange=()=>{delete p.until;if(first.value&&first.value.length===10)p.first=first.value;update()};
 length.onchange=()=>{delete p.until;p.length=+length.value;update()};
 el("share").onclick=async()=>{
  const text=["daycamp.ch · "+p.first+" – "+(p.until||plus(p.first,p.length*7-1)),...events().map(e=>[e.start+" – "+e.end,e.title,e.link].join("\n")),el("sum").textContent].join("\n\n");
  try{
   if(navigator.share)await navigator.share({text});
   else {await navigator.clipboard.writeText(text);notice.textContent=t("Kopiert","Copié","Copied","Copiato")}
  }catch(err){
   if((err as Error).name==="AbortError")return;
   const area=el("copyplan");area.hidden=false;area.value=text;area.select();
  }
 };
 el("export").onclick=()=>{
  const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+Z/,"Z");
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//daycamp.ch//Planner//"+lang.toUpperCase()];
  for(const e of events()){
   lines.push("BEGIN:VEVENT","UID:"+e.id+"@daycamp.ch","DTSTAMP:"+stamp,
    "DTSTART;VALUE=DATE:"+e.start.replaceAll("-",""),"DTEND;VALUE=DATE:"+plus(e.end,1).replaceAll("-",""),
    "SUMMARY:"+e.title.replace(/[\\;,]/g,"\\$&").replace(/\r?\n|\r/g,"\\n"));
   if(e.link)lines.push("URL:"+e.link);
   lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR","");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
  a.download="daycamp.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
 render();
 function replace(items:Session[],count:number,start:string,weeks:number,until:string){
  if((p.family.length||Object.keys(p.camps).length)&&!confirm(t("Gespeicherten Plan inklusive Familienferien ersetzen?","Remplacer le planning et les vacances en famille ?","Replace saved plan including family holidays?","Sostituire il piano incluse le vacanze in famiglia?")))return;
  p.until=until;p.first=start;p.length=weeks;p.family=[];
  p.camps=Object.fromEntries(items.map(s=>[s.id,count]));
  update();el("weeks").scrollIntoView({block:"start"});
 }
 function add(s:Session,count:number){
  if(!Object.keys(p.camps).length&&!p.family.length&&first.value===today&&!p.until)p.first=s.start;
  p.camps[s.id]=count;update();el("sum").scrollIntoView({block:"center"});
 }
 return {replace,add};
}
