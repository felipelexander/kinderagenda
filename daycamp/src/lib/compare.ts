import type {Session} from "./family";
import type {DcLang} from "./site";
import {tr} from "./translate";
export function initComparison(rows:Session[],lang:DcLang,rate:(s:Session)=>{cost:number}|undefined){
 const t=(...v:[string,string,string,string])=>tr(lang,...v);
 const label=t("Vergleichen","Comparer","Compare","Confronta");
 const key="daycamp-compare-v1";
 const selected=new Map<string,Session>();
 try{
  const ids=JSON.parse(localStorage.getItem(key)||"[]");
  if(Array.isArray(ids))for(const id of ids.slice(0,4)){
   const s=rows.find(r=>r.id===id);
   if(s)selected.set(id,s);
  }
 }catch{}
 const table=document.querySelector<HTMLTableElement>("#comparison")!;
 const clear=document.querySelector<HTMLButtonElement>("#clearCompare")!;
 function sync(b:HTMLButtonElement){
  const active=selected.has(b.dataset.compare!);
  b.disabled=!active&&selected.size===4;
  b.setAttribute("aria-pressed",String(active));
  b.textContent=(active?"✓ ":"＋ ")+label;
 }
 function toggle(s:Session){
  if(!selected.delete(s.id)&&selected.size<4)selected.set(s.id,s);
  render();
 }
 function render(){
  try{localStorage.setItem(key,JSON.stringify([...selected.keys()]))}catch{}
  document.querySelectorAll<HTMLButtonElement>("button[data-compare]").forEach(sync);
  document.querySelector("#compareCount")!.textContent=selected.size+" / 4";
  clear.hidden=!selected.size;
  table.replaceChildren();
  table.hidden=!selected.size;
  if(!selected.size)return;
  const head=table.createTHead().insertRow();
  head.insertCell().textContent="Camp";
  for(const s of selected.values()){
   const cell=document.createElement("th"),a=document.createElement("a"),b=document.createElement("button");
   cell.scope="col";a.href=s.url;a.textContent=s.variant||s.name;
   b.textContent=t("Entfernen","Retirer","Remove","Rimuovi");
   b.onclick=()=>toggle(s);
   cell.append(a,document.createElement("br"),b);head.append(cell);
  }
  const body=table.createTBody();
  function line(title:string,value:(s:Session)=>string){
   const row=body.insertRow(),th=document.createElement("th");
   th.scope="row";th.textContent=title;row.append(th);
   for(const s of selected.values())row.insertCell().textContent=value(s)||"–";
  }
  line(t("Ort","Lieu","Place","Luogo"),s=>s.town);
  line(t("Datum","Dates","Dates","Date"),s=>s.dates);
  line(t("Alter","Âge","Age","Età"),s=>s.age);
  line(t("Zeiten","Horaires","Hours","Orari"),s=>s.hours||(s.half==null?"":s.half?t("Halbtags","Demi-journée","Half day","Mezza giornata"):t("Ganztags","Journée","Full day","Giornata")));
  line(t("Mittagessen inkl.","Repas inclus","Lunch included","Pranzo incluso"),s=>s.lunch==null?"":s.lunch?t("Ja","Oui","Yes","Sì"):t("Nein","Non","No","No"));
  line("CHF",s=>s.price==null||s.note?t("Siehe Details","Voir détails","See details","Vedi dettagli"):String(s.price));
  line("≈ CHF / "+t("Tag","jour","day","giorno"),s=>rate(s)?.cost.toFixed(2)??"");
 }
 clear.onclick=()=>{selected.clear();render()};
 render();
 return (s:Session)=>{
  const b=document.createElement("button");
  b.dataset.compare=s.id;b.onclick=()=>toggle(s);sync(b);
  return b;
 };
}
