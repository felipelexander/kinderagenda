export type Filters=Record<string,string|string[]>;
export type Session={url:string,title:string,topic:string,dates:string,start:string,end:string,age:string|null,years:number[]|null,min:number|null,max:number|null,price:number|null,town:string|null,zip:string|number|null,canton:string|null,lunch:boolean|null,half:boolean|null};
const normalize=(s:string)=>s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u");
export function match(rows:Session[],f:Filters,today:string){
 const town=normalize(String(f.q||""));
 return rows.filter(s=>{
  if(s.start<today || f.from && s.start<f.from || f.until && s.end>f.until)return false;
  if(f.canton && f.canton!==s.canton)return false;
  if(town && !normalize(s.town||"").includes(town) && String(s.zip??"")!==town)return false;
  if(Array.isArray(f.topic)&&f.topic.length&&!f.topic.includes(s.topic))return false;
  if(f.price && (s.price==null||s.price>Number(f.price)))return false;
  if(f.lunch&&!s.lunch||f.half&&!s.half)return false;
  if(!f.age)return true;
  const age=Number(f.age),birth=Number(s.start.slice(0,4))-age;
  return s.years?birth>=s.years[0]&&birth<=s.years[1]:(s.min!=null||s.max!=null)&&age>=(s.min??0)&&age<=(s.max??Infinity);
 }).sort((a,b)=>a.start.localeCompare(b.start));
}
export const identity=(s:Session)=>JSON.stringify([s.url,s.start,s.end,s.title,s.half]);
