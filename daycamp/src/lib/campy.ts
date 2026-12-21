import {tr} from "./translate";
import type {DcLang} from "./site";

interface Camp {
 title:string;url:string;town:string|null;zip:number|string|null;canton:string|null;topic:string;
 brand?:string;start:string;end:string;dates:string;age:string|null;years:number[]|null;
 min:number|null;max:number|null;price:number|null;half:boolean|null;lunch:boolean|null;
}
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g," ").trim();
const topics=[
 /fussball|football|soccer|calcio/,
 /computer|coding|programm|robot|informat|minecraft|roblox|scratch|technik|numerique|digital/,
 /schwimm|natation|swim|nuoto/,
 /tanz|dance|danse|danza/,
 /reiten|pferd|equitation|horse|equitazione/,
 /bike|velo|bici|cycling/,
 /tennis/,
 /sprache|lingu[ae]|langue|language|english|englisch|anglais|inglese|franzosisch|french|francais/,
 /basket/,
 /sport/,
 /kreativ|creativ|creative|creatif|malen|painting/
];
const aliases:Record<string,string>={berne:"bern",berna:"bern",bale:"basel",basilea:"basel",zurigo:"zurich",zuerich:"zurich",geneva:"geneve",genf:"geneve",ginevra:"geneve",lucerne:"luzern",lucerna:"luzern"};
export function init(dialog:HTMLDialogElement){
 if(dialog.dataset.ready)return;
 dialog.dataset.ready="true";
 const lang=dialog.dataset.lang as DcLang;
 const t=(...args:[string,string,string,string])=>tr(lang,...args);
 const log=dialog.querySelector<HTMLElement>("[role=log]")!;
 const thread=dialog.querySelector<HTMLElement>(".thread")!;
 const form=dialog.querySelector("form")!;
 const input=form.querySelector("input")!;
 let data:Camp[]|undefined;
 let busy=false;
 function bubble(text:string,question=false){
   const box=document.createElement("div");
   box.className=question?"message question":"message";
   box.textContent=text;
   log.append(box);
   if(log.childElementCount>16)log.firstElementChild?.remove();
   thread.scrollTop=thread.scrollHeight;
   return box;
 }
 function answer(q:string,camps:Camp[]){
   const age=Number(q.match(/\b(\d{1,2}) *(?:jahr|ans\b|anni\b|years?\b|yo\b)/)?.[1]??q.match(/\b(?:alter|age|aged|eta) (\d{1,2})\b/)?.[1]);
   const price=Number(q.match(/\b(?:chf|unter|bis|budget|meno di|moins de|under|max) *(\d+)\b/)?.[1]??q.match(/\b(\d+) *(?:chf|franken|francs|franchi)\b/)?.[1]);
   const strict=/\b(unter|under|moins de|meno di)\b/.test(q);
   const words=q.split(" ").map(w=>aliases[w]??w);
   const phrase=" "+words.join(" ")+" ";
   const place=[...new Set(camps.map(c=>norm(c.town??"")).filter(n=>n.length>=3&&phrase.includes(" "+n+" ")))].sort((a,b)=>b.length-a.length)[0];
   const zip=words.find(w=>/^\d{4}$/.test(w)&&!/^20\d\d$/.test(w)&&Number(w)!==price);
   const brand=/future ?kids/.test(q)?"futurekids":/fri ?lingue/.test(q)?"frilingue":null;
   const topic=topics.find(re=>re.test(q));
   const lunch=/mittagessen|lunch|repas|pranzo/.test(q);
   const half=/halbtag|half day|demi journee|mezza giornata/.test(q);
   const year=words.find(w=>/^20\d{2}$/.test(w)&&Number(w)!==price);
   const help=t("Frag z. B. «Bern für 10-Jährige» oder nutze den Campberater für genaue Daten.","Essaie «Berne pour 10 ans» ou le conseiller pour les dates précises.","Try “Bern age 10” or use the advisor for exact dates.","Prova «Berna per 10 anni» o usa il consulente per le date precise.");
   if(!place&&!zip&&!topic&&!brand&&!lunch&&!half&&!year&&!Number.isFinite(age)&&!Number.isFinite(price))return help;
   const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich"}).format(new Date());
   const hits=camps.filter(c=>{
     if(c.start<today||year&&!c.start.startsWith(year))return false;
     if(place&&norm(c.town??"")!==place||zip&&String(c.zip)!==zip)return false;
     if(brand&&c.brand!==brand||topic&&!topic.test(norm(c.topic+" "+c.title)))return false;
     if(lunch&&!c.lunch||half&&!c.half)return false;
     if(Number.isFinite(price)&&(c.price==null||(strict?c.price>=price:c.price>price)))return false;
     const birth=Number(c.start.slice(0,4))-age;
     return !Number.isFinite(age)||(c.years?birth>=c.years[0]&&birth<=c.years[1]:
       (c.min!=null||c.max!=null)&&age>=(c.min??0)&&age<=(c.max??Infinity));
   }).sort((a,b)=>a.start.localeCompare(b.start));
   const criteria=[place||zip,brand,topic?q.match(topic)?.[0]:null,year,Number.isFinite(age)?age+" "+t("Jahre","ans","years","anni"):null,
    Number.isFinite(price)?(strict?"< ":"≤ ")+price+" CHF":null,lunch&&t("Mittagessen","Repas","Lunch","Pranzo"),half&&t("Halbtags","Demi-journée","Half day","Mezza giornata")].filter(Boolean).join(" · ");
   const box=bubble(t("Erkannte Filter","Filtres reconnus","Filters recognised","Filtri riconosciuti")+" · "+criteria+"\n"+
    (hits.length?t("Beispiele aus dem Katalog","Exemples du catalogue","Catalogue examples","Esempi dal catalogo"):t("Keine Treffer. Ändere die Suche.","Aucun résultat. Modifie la recherche.","No matches. Try a different search.","Nessun risultato. Modifica la ricerca.")));
   const seen=new Set<string>();
   for(const c of hits){
     if(seen.has(c.url))continue;
     seen.add(c.url);
     const link=document.createElement("a");
     link.href=c.url;link.textContent=c.title+" ↗";
     box.append(link,document.createTextNode([c.town,c.dates,c.age,c.price==null?null:"CHF "+c.price,c.brand?t("Eigenes Angebot","Notre offre","Our offer","Nostra offerta"):null].filter(Boolean).join(" · ")));
     if(seen.size===3)break;
   }
 }
 async function ask(text:string){
   const q=norm(text);
   if(!q||busy)return;
   busy=true;input.value="";
   bubble(text,true);
   try{
    if(/freie platz|noch platz|verfugbar|disponib|places? libres?|available|availability|posti liberi|ausgebucht/.test(q))
     return bubble(t("Freie Plätze sehe ich nicht live. Öffne die Campseite und prüfe deinen Termin beim Anbieter.","Je ne vois pas les places en direct. Vérifie la date auprès de l’organisateur depuis la fiche.","I cannot see live availability. Open the camp page and check your date with the provider.","Non vedo i posti in tempo reale. Apri la scheda e verifica la data con l’organizzatore."));
    if(/buch|anmeld|reserv|inscri|book|register|prenot|iscriz/.test(q))
     return bubble(t("Öffne ein Camp, wähle den passenden Termin und folge dem Anmeldelink zum Anbieter. Dort gelten dessen Preise und Bedingungen.","Ouvre la fiche, choisis la date puis suis le lien d’inscription. Les tarifs et conditions de l’organisateur s’appliquent.","Open a camp, choose a date and follow the registration link. The provider’s rates and terms apply.","Apri la scheda, scegli la data e segui il link di iscrizione. Valgono prezzi e condizioni dell’organizzatore."));
    if(/was ist|what is|qu est ce|cos e/.test(q)&&/camp/.test(q))
     return bubble(t("Im Daycamp verbringen Kinder den Tag in einer betreuten Gruppe und schlafen zu Hause. Die Zeiten stehen beim jeweiligen Angebot.","Un camp de jour propose des activités encadrées. Les enfants rentrent dormir à la maison. Vérifie les horaires sur la fiche.","A day camp offers supervised daytime activities. Children sleep at home. Check the listing for hours.","Un campo diurno propone attività guidate. I bambini dormono a casa. Verifica gli orari nella scheda."));
    if(!data){
      const res=await fetch("/campy/"+lang+".json");
      if(!res.ok)throw Error();
      data=await res.json() as Camp[];
    }
    const reply=answer(q,data);
    if(reply)bubble(reply);
   }catch{
    data=undefined;
    bubble(t("Katalog nicht erreichbar. Bitte versuche es später.","Catalogue indisponible. Réessaie plus tard.","Catalogue unavailable. Please try again later.","Catalogo non disponibile. Riprova più tardi."));
   }finally{
    busy=false;
    thread.scrollTop=thread.scrollHeight;
   }
 }
 form.onsubmit=e=>{e.preventDefault();void ask(input.value)};
 dialog.querySelectorAll<HTMLButtonElement>(".prompts button").forEach(b=>b.onclick=()=>void ask(b.textContent!));
}
