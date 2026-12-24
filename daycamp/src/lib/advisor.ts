import {tr} from "./translate";
import type {DcLang} from "./site";
import {day} from "./discover";

interface Session {
  night:boolean;brand?:string;
  key:string;group:string; title:string; url:string; topic:string; topics:string[]; town:string|null; zip:string|null;
  canton:string|null; start:string; end:string; dates:string; ages:string|null;
  years:number[]|null; min:number|null; max:number|null; price:number|null;
  lunch:boolean|null; half:boolean|null; own:string|null;
}
const panel=document.querySelector<HTMLElement>("#match")!;
const el=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
const sessions:Session[]=JSON.parse(el("#sessions").textContent!);
const form=el<HTMLFormElement>("form");
const steps=Array.from(form.querySelectorAll("fieldset"));
const from=el<HTMLInputElement>("[name=from]");
const until=el<HTMLInputElement>("[name=until]");
const normalize=(s:string)=>s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u");
let step=0;
let matches:Session[]=[];
let shown=0;
let current:Session[]=[];
function update(){
  until.min=from.value;
  const data=new FormData(form);
  const value=(key:string)=>String(data.get(key)??"");
  const age=Number(value("age"));
  const town=normalize(value("q"));
  const topics=data.getAll("topic");
  const budget=value("price");
  const today=day(new Date().toISOString());
  const eligible=sessions.filter(s=>{
    if(value("stay")&&s.night!==(value("stay")==="night"))return false;
    if(s.start<today || s.start<from.value || (until.value && s.end>until.value)) return false;
    if(value("canton") && value("canton")!==s.canton) return false;
    if(town && !normalize(s.town??"").includes(town) && String(s.zip??"")!==town) return false;
    if(topics.length && !s.topics.some(t=>topics.includes(t))) return false;
    if(budget && (s.price==null || s.price>Number(budget))) return false;
    if((data.has("lunch")&&!s.lunch)||(data.has("half")&&!s.half)) return false;
    if(!value("age")) return true;
    const birth=Number(s.start.slice(0,4))-age;
    return s.years ? birth>=s.years[0] && birth<=s.years[1]
      : (s.min!=null || s.max!=null) && age>=(s.min??0) && age<=(s.max??Infinity);
  });
  eligible.sort((a,b)=>(budget ? Number(a.price)-Number(b.price) : 0) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  current=eligible;
  const seen=new Set<string>();
  matches=eligible.filter(s=>{
    if(seen.has(s.group)) return false;
    seen.add(s.group);
    return true;
  });
  el("#count").textContent=String(matches.length);
}
function showStep(n:number,focus=true){
  step=n;
  form.hidden=false;
  el("#picks").hidden=true;
  steps.forEach((field,i)=>field.hidden=i!==step);
  el("#step").textContent=(step+1)+" / "+steps.length;
  el<HTMLProgressElement>("progress").value=step+1;
  el("#back").hidden=step===0;
  el("#finish").hidden=step!==steps.length-1;
  el("#next").hidden=step===steps.length-1;
  update();
  if(focus)steps[step].querySelector("legend")!.focus();
}
function explain(s:Session){
  const lang=document.documentElement.lang.split("-")[0] as DcLang;
  const data=new FormData(form);
  const reasons:string[]=[s.night?tr(lang,"Mit Übernachtung","Avec hébergement","Overnight stay","Con pernottamento"):tr(lang,"Tagescamp","Camp de jour","Day camp","Campo diurno")];
  if(s.town&&(data.get("q")||data.get("canton")))reasons.push(s.town);
  const age=data.get("age");
  if(age) reasons.push(tr(lang,"Passt mit "+age+" Jahren","Adapté à "+age+" ans","Fits age "+age,"Adatto a "+age+" anni"));
  if(data.has("topic")) reasons.push(tr(lang,"Wunschthema","Thème choisi","Chosen interest","Tema scelto")+" · "+s.topics.filter(t=>data.getAll("topic").includes(t)).join(", "));
  if(from.value || until.value) reasons.push(tr(lang,"Ganz im gewählten Zeitraum","Entièrement dans la période","Fully within your dates","Nel periodo scelto"));
  if(data.get("price") && s.price!=null){
    const margin=Number(data.get("price"))-s.price;
    reasons.push(margin>0 ? "CHF "+Number(margin.toFixed(2))+" "+tr(lang,"unter dem Limit","sous le plafond","below budget","sotto il limite")
      : tr(lang,"Genau im Budget","Budget exact","Exactly on budget","Budget esatto"));
  }
  return reasons.join(" ✓ ");
}
function append(){
  const labels=el("#extras").dataset;
  const first=shown;
  for(const s of matches.slice(first,first+3)){
    const card=el<HTMLTemplateElement>("#choice").content.firstElementChild!.cloneNode(true) as HTMLElement;
    card.querySelector("small")!.textContent=["#"+(++shown),s.own].filter(Boolean).join(" · ");
    card.querySelector("h3 a")!.textContent=s.title;
    card.querySelectorAll("a").forEach(a=>{a.href=s.url;if(s.brand)a.dataset.pick=s.brand});
    card.querySelector(".when")!.textContent=s.dates;
    card.querySelector(".why")!.textContent=[
      s.topic,[s.zip,s.town,s.canton].filter(Boolean).join(" "),s.ages,
      s.price!=null?"CHF "+s.price:null,s.half&&labels.half,s.lunch&&labels.lunch
    ].filter(Boolean).join(" · ");
    const reason=explain(s);
    if(reason){
      const line=document.createElement("p");
      line.textContent="✓ "+reason;
      card.append(line);
    }
    el("#cards").append(card);
  }
  el("#more").hidden=shown>=matches.length;
  if(first)el("#cards").children[first]?.querySelector("a")?.focus();
}
form.oninput=update;
const watchKey="daycamp.watch.v1."+document.documentElement.lang;
type Watch={answers:[string,string][];known:string[]};
const sessionId=(s:Session)=>JSON.stringify([s.key,s.start,s.end]);
let watch:Watch|null=null;
let fresh=new Set<string>();
function restore(){
  if(!watch)return;
  form.reset();
  for(const [name,value] of watch.answers){
    for(const field of form.querySelectorAll<HTMLInputElement|HTMLSelectElement>("input,select")){
      if(field.name!==name)continue;
      if(field instanceof HTMLInputElement && field.type==="checkbox"){
        if(field.value===value)field.checked=true;
      }else field.value=value;
    }
  }
  update();
}
function refreshWatch(){
  el("#watch").hidden=!watch;
  fresh.clear();
  if(!watch)return;
  const known=new Set(watch.known);
  fresh=new Set(current.filter(s=>!known.has(sessionId(s))).map(sessionId));
  el("#fresh").textContent=String(fresh.size);
}
el("#save-watch").onclick=()=>{
  try{
    const next={answers:Array.from(new FormData(form),([k,v]):[string,string]=>[k,String(v)]),known:current.map(sessionId)};
    localStorage.setItem(watchKey,JSON.stringify(next));
    watch=next;
    refreshWatch();
    el("#open-watch").focus();
  }catch{el("#storage-error").hidden=false}
};
el("#forget").onclick=()=>{
  try{
    localStorage.removeItem(watchKey);
    watch=null;
    refreshWatch();
    form.reset();
    showStep(0);
  }catch{el("#storage-error").hidden=false}
};
el("#open-watch").onclick=()=>{
  restore();
  if(fresh.size){
    const seen=new Set<string>();
    matches=current.filter(s=>{
      if(!fresh.has(sessionId(s))||seen.has(s.group))return false;
      seen.add(s.group);
      return true;
    });
  }
  results();
};
form.onsubmit=event=>{
  event.preventDefault();
  update();
  if(!form.reportValidity())return;
  if(step<steps.length-1)return showStep(step+1);
  results();
};
function results(){
  el("#advisor-mail").hidden=new FormData(form).get("stay")!=="day";
  if(matches.length)document.dispatchEvent(new Event("daycamp:advice"));
  form.hidden=true;
  el("#picks").hidden=false;
  el("#empty").hidden=matches.length>0;
  el("#order").hidden=!matches.length;
  el("#cards").replaceChildren();
  shown=0;
  append();
  el("#picks h2").focus();
};
el("#back").onclick=()=>showStep(step-1);
el("#edit").onclick=()=>showStep(0);
el("#restart").onclick=()=>{form.reset();showStep(0)};
el("#more").onclick=append;
try{
  const raw=localStorage.getItem(watchKey);
  if(raw){
    watch=JSON.parse(raw);
    restore();
    refreshWatch();
    form.reset();
  }
}catch{watch=null;el("#watch").hidden=true}
panel.hidden=false;
showStep(0,false);
