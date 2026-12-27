import {km,type Point} from "./leisure";
import type {Pick as Camp} from "./promotions";
type Idea=Camp&Partial<Point>&{min?:number;max?:number};
const box=document.querySelector<HTMLElement>("#camp-ideas")!;
let ideas:Idea[]=[];
export function loadIdeas(render:()=>void){
 fetch("/camp-ideas-"+box.dataset.lang+".json").then(r=>r.json()).then(data=>{ideas=data;render()}).catch(()=>{});
}
export function suggest(kind:string,age:number,center?:Point){
 if(!ideas.length)return;
 const score=(p:Idea)=>{
 if(age&&(p.min==null||p.max==null||age<p.min||age>p.max))return 0;
 if(!kind)return 1;
 if(kind==="futurekids")return p.brand==="futurekids"?3:0;
 if(kind==="tennis")return /tennis/i.test(p.name)?4:0;
 if(kind==="swim")return /beach/i.test(p.name)?3:0;
 if(["climb","pfadi","jubla","cevi","ride"].includes(kind))return p.tags.includes("adventure")?3:0;
 return p.tags.includes("adventure")?2:0;
 };
 const distance=(p:Idea)=>center&&p.lat&&p.lon?km({lat:p.lat,lon:p.lon},center):Infinity;
 const ranked=ideas.filter(score).sort((a,b)=>score(b)-score(a)||distance(a)-distance(b)||a.start.localeCompare(b.start));
 box.replaceChildren();
 const seen=new Set<string>();
 for(const p of ranked){
 if(seen.has(p.brand))continue;
 seen.add(p.brand);
 const card=document.createElement("div"),img=document.createElement("img"),a=document.createElement("a"),h=document.createElement("h3");
 img.loading="lazy";img.alt="";img.src=p.image;
 a.href=p.url;a.dataset.pick=p.brand;a.textContent=p.name;
 h.append(a);
 card.append(img,p.brand==="futurekids"?"Futurekids":"friLingue"," · "+p.town,h,[p.age,p.dates,p.price!=null?"CHF "+p.price:""].filter(Boolean).join(" · "));
 box.append(card);
 }
 box.hidden=!seen.size;
 document.getElementById("ideas-title")!.hidden=!seen.size;
}
export function quiz(form:HTMLFormElement,labels:Record<string,string>){
 const quiz=document.querySelector<HTMLFormElement>("#hobby-quiz")!;
 quiz.onsubmit=e=>{
 e.preventDefault();
 const result=document.getElementById("ideas")!;
 const scores=new Map<string,number>();
 new FormData(quiz).forEach((value,q)=>{
 const options=String(value).split(" ");
 for(const k of options)scores.set(k,(scores.get(k)||0)+(q==="q0"?3:1)/options.length);
 });
 result.replaceChildren();
 for(const [k] of [...scores].sort((a,b)=>b[1]-a[1]).slice(0,3)){
 const btn=document.createElement("button");
 btn.type="button";btn.textContent=labels[k]+" ↓";
 btn.onclick=()=>{
 (form.elements.namedItem("kind") as HTMLSelectElement).value=k;
 form.dispatchEvent(new Event("input"));
 form.scrollIntoView({block:"start"});
 };
 result.append(btn);
 }
 (result.firstElementChild as HTMLElement)?.focus();
 };
}
