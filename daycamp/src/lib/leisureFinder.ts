import {quiz,loadIdeas,suggest} from "./hobbyMatch";
import {key,km,nearby,type Row} from "./leisure";
import type {City} from "./regions";
const form=document.querySelector<HTMLFormElement>("#leisure-finder")!;
const list=document.getElementById("matches")!;
const status=document.getElementById("found")!;
const more=document.getElementById("more")!;
const l=JSON.parse(document.getElementById("clubs")!.dataset.labels!);
const normalize=(s:string)=>s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function show({rows,places}:{rows:Row[],places:City[]}){
 let limit=12;
 const storage="daycamp.activities.v1";
 const favorites=new Set<string>();
 try{const a=JSON.parse(localStorage.getItem(storage)||"[]");if(Array.isArray(a))for(const k of a)if(typeof k==="string")favorites.add(k)}catch{}
 quiz(form,l.kinds);
 loadIdeas(render);
 function render(){
 const data=new FormData(form);
 const field=(k:string)=>String(data.get(k)||"");
 const q=normalize(field("place"));
 const alias=Array.from(document.querySelectorAll<HTMLOptionElement>("#towns option")).find(o=>normalize(o.text)===q);
 const center=q&&places.find(p=>p.zip===(alias?.value||q)||normalize(p.name)===q);
 const junior=field("kind")==="junior";
 const kind=junior?"fc":field("kind"),age=+field("age"),day=+field("day"),start=field("start");
 const sport=["swim","tennis","gym","climb","ride"].includes(kind);
 document.getElementById("sport-only")!.hidden=!sport;
 const pool=center?nearby(rows,center).filter(r=>km(r,center)<=+field("radius")):q?[]:rows;
 const groups=new Map<string,Row[]>();
 for(const r of pool){
 if(sport&&field("sportKids")&&!r.verifiedYouth)continue;
 if(field("saved")&&!favorites.has(key(r))||field("free")&&!r.free||field("intro")&&!r.intro&&!r.trial)continue;
 if(junior&&r.directory||field("canton")&&field("canton")!==r.code||!normalize(r.n+" "+r.town).includes(normalize(field("club")))||kind&&r.k!==kind||age&&(!r.age||age<r.age[0]||age>r.age[1])||
 day&&!r.days?.includes(day)||start&&(!r.time||r.time.slice(0,5)<start)||
 field("fee")&&!r.free&&(r.fee==null||r.fee>+field("fee"))||field("trial")&&!r.trial)continue;
 if(!groups.has(key(r)))groups.set(key(r),[]);
 groups.get(key(r))!.push(r);
 }
 status.textContent=q&&!center?l.unknown:groups.size?l.result+" · "+groups.size+(center?" · "+center.name:""):l.empty;
 list.replaceChildren();
 more.hidden=groups.size<=limit;
 const results=[...groups.values()];
 const featured=new Map<string,Row[]>();
 if(!kind&&!center)for(const group of results)if(!featured.has(group[0].k))featured.set(group[0].k,group);
 for(const variants of [...new Set([...featured.values(),...results])].slice(0,limit)){
 const r=variants[0],card=document.createElement("div");
 function add(tag:string,text:string){const e=document.createElement(tag);e.textContent=text;card.append(e);return e}
 add("b",l.kinds[r.k]+" · "+r.town+(r.code?" "+r.code:"")+(center?" · ≈ "+Math.round(km(r,center))+" km":""));
 add("h3",r.n);
 if(r.k==="fc")add("span",r.directory?l.check:l.youth);
 if(r.verifiedYouth!=null)add("p",r.verifiedYouth?l.children:l.verify);
 if(r.evidence){
  const source=document.createElement("a");
  source.href=r.evidence;
  source.rel="nofollow noreferrer";
  source.textContent=l.evidence+" · "+r.checked+" ↗";
  add("p","").append(source);
 }
 if(r.venue)add("span",r.venue);
 for(const v of variants){
 const info=[v.age?.join("–"),v.days?.map(n=>l.days[n-1]).join(" + "),v.time,v.trial&&l.trial,v.free&&l.free,v.intro&&l.intro,v.fee&&"CHF "+v.fee+" / "+l.term].filter(Boolean).join(" · ");
 if(info)add("p",[info,...v.dates??[]].join("\n"));
 const a=add("a",(v.url.startsWith("https://www.openstreetmap.org/")?l.mapLabel:v.directory?l.directory:l.link)+" ↗") as HTMLAnchorElement;a.href=v.url;
 }
 const id=key(r);
 const label=()=>favorites.has(id)?"♥ "+l.liked:"♡ "+l.save;
 const save=add("button",label());
 save.setAttribute("aria-pressed",String(favorites.has(id)));
 save.onclick=()=>{
 if(favorites.has(id))favorites.delete(id);else favorites.add(id);
 try{localStorage.setItem(storage,JSON.stringify([...favorites]))}catch{}
 if(field("saved"))render();
 else {save.textContent=label();save.setAttribute("aria-pressed",String(favorites.has(id)))}
 };
 list.append(card);
 }
 suggest(kind,age,center||undefined);
 }
 form.oninput=()=>{limit=12;render()};
 form.onsubmit=e=>{e.preventDefault();render()};
 form.onreset=()=>setTimeout(()=>{limit=12;render()},0);
 more.onclick=()=>{limit+=12;render()};
 render();
}
fetch("/freizeit.json").then(r=>r.json()).then(show).catch(()=>{status.textContent=l.error});
