import {cantonName,slugify} from "../../../src/lib/i18n";
import {DC_LANGS,type DcLang} from "./site";
import {tr} from "./translate";
import {schoolCalendar,townName} from "./local";
import {inLang,type DayCamp} from "./data";
import {day,cohorts} from "./discover";
import {activityKeys} from "./topics";

export const sections=["faq","prices","picks"] as const;
export type Part=typeof sections[number];
export const codes=[...new Set(schoolCalendar.map(p=>p.canton))].sort();
export function heading(l:DcLang,key:Part){
 return {
 faq:tr(l,"Elternfragen","Questions des parents","Parent questions","Domande dei genitori"),
 prices:tr(l,"Daycamp-Preisindex Schweiz","Prix des camps de jour en Suisse","Swiss day camp price index","Prezzi dei campi diurni in Svizzera"),
 picks:tr(l,"Camp-Tipps","Sélection de camps","Camp picks","Campi consigliati")
 }[key];
}
export function route(l:DcLang,key:string){
 const prefix=l==="de"?"/":"/"+l+"/";
 if(codes.includes(key))return prefix+tr(l,"schulferien","vacances-scolaires","school-holidays","vacanze-scolastiche")+"/"+slugify(cantonName(l,key))+"-"+key.toLowerCase();
 if(key.startsWith("age/"))return prefix+tr(l,"feriencamps","camps-vacances","holiday-camps","campi-vacanze")+"/"+key.slice(4);
 return prefix+slugify(heading(l,key as Part));
}
export type Row={group:DayCamp;d:DayCamp};
export function sessions(all:DayCamp[],lang:DcLang){
 return inLang(all,lang).flatMap(group=>inLang(group.dates??[group],lang).map(d=>({group,d})))
 .sort((a,b)=>a.d.starts_at.localeCompare(b.d.starts_at));
}
export function unique(rows:Row[]){
 const seen=new Set<string>();
 return rows.filter(({group})=>!seen.has(group.slug)&&!!seen.add(group.slug));
}
export function ages(rows:Row[]){
 const groups=new Map<string,{town:string;age:number;rows:Row[]}>();
 for(const row of rows){
  const d=row.d;
  if(!d.locality||!d.canton)continue;
  const years=cohorts(d);
  for(const age of [6,9,12]){
   const y=Number(day(d.starts_at).slice(0,4))-age;
   if(years?y<years[0]||y>years[1]:d.age_min==null||d.age_max==null||age<d.age_min||age>d.age_max)continue;
   const key="age/"+slugify(d.locality+"-"+d.canton)+"-"+age;
   if(!groups.has(key))groups.set(key,{town:d.locality,age,rows:[]});
   groups.get(key)!.rows.push(row);
  }
 }
 const used=new Set<string>();
 for(const [k,g] of groups){
  const ids=unique(g.rows).map(r=>r.group.slug).sort().join("|");
  if(unique(g.rows).length<4||used.has(ids))groups.delete(k);
  else used.add(ids);
 }
 return groups;
}
export const ageTitle=(lang:DcLang,g:{town:string;age:number})=>townName(g.town,lang)+" · "+tr(lang,"Feriencamps für Kinder mit ","Camps de vacances à ","Holiday camps at age ","Campi a ")+g.age+tr(lang," Jahren"," ans",""," anni");
export function pages(all:DayCamp[]){
 const groups=new Map<string,Record<string,string>>();
 for(const lang of DC_LANGS){
  for(const key of [...sections,...codes,...ages(sessions(all,lang)).keys()]){
   if(!groups.has(key))groups.set(key,{});
   groups.get(key)![lang]=route(lang,key);
  }
 }
 return groups;
}
export function priceRows(rows:Row[]){
 return rows.flatMap(({d})=>{
  if(d.price_chf==null||!Number.isFinite(d.price_chf)||d.price_chf<0||d.price_note||!d.ends_at)return [];
  const a=new Date(day(d.starts_at)),b=new Date(day(d.ends_at));
  const n=1+(+b-+a)/86400000;
  if(!a.getUTCDay()||n<1||a.getUTCDay()+n>6)return [];
  return [{d,n,cost:d.price_chf/n,keys:activityKeys(d)}];
 });
}
export function stats(rows:ReturnType<typeof priceRows>){
 if(!rows.length)return;
 const sorted=rows.map(r=>r.cost).sort((a,b)=>a-b);
 const n=sorted.length;
 return {n,mean:Math.round(sorted.reduce((a,b)=>a+b,0)/n),median:Math.round((sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2)};
}
export function scopeNotes(lang:DcLang){
 const t=(...v:[string,string,string,string])=>tr(lang,...v);
const scopes:Record<string,string>={
 AI:t("Abweichungen in Oberegg","Exceptions à Oberegg","Exceptions in Oberegg","Eccezioni a Oberegg"),
 OW:t("Ohne Engelberg","Hors Engelberg","Excluding Engelberg","Esclusa Engelberg"),
 FR:t("Primarschulen der Stadt","Écoles primaires de la ville","City primary schools","Scuole primarie della città"),
 SO:t("Mittel- und Berufsschulen","Écoles secondaires II et professionnelles","Upper secondary and vocational schools","Scuole medie superiori e professionali"),
 GR:t("Deutsch- und Romanischbünden","Régions germanophone et romanche","German and Romansh regions","Regioni tedesca e romancia"),
 ZH:t("Sportferien Stadt Zürich, übrige Daten kantonale Empfehlungen","Février en ville de Zurich, autres dates recommandées par le canton","Winter dates for Zurich city, other dates recommended by the canton","Inverno in città, altre date consigliate dal cantone"),
 AG:t("Weitere Wochen je nach Gemeinde","Autres semaines selon la commune","Extra weeks vary by town","Altre settimane secondo il comune"),
 SZ:t("Volksschule, Dauer teils abweichend","École obligatoire, durée variable","Compulsory schools, length may vary","Scuola obbligatoria, durata variabile"),
 VS:t("Regionale Daten, Tourismusorte prüfen","Dates régionales, vérifier les stations","Check local exceptions in resorts","Verificare le eccezioni nelle località turistiche"),
 BE:t("Volksschule, regionale Ausnahmen möglich","École obligatoire, exceptions locales","Compulsory school, local exceptions","Scuola obbligatoria, eccezioni locali")
};
return scopes;
}
