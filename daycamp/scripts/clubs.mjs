// Weekly public directory import. Only organisation, town and public link are published.
import {readFileSync,writeFileSync} from "node:fs";
const sources={
  "azur":"https://region-azur.ch/pfadiregion-azur/",
  "k2":"https://www.musegg.ch/abteilungen",
  "e6":"https://pfadi-uri.ch/pfadiabteilungen/",
  "k0": "https://www.pfadibern.ch/kantonalverband",
  "k8": "https://www.altstatisch.pfadi-region-basel.ch/alt.pfadi-region-basel.ch/abteilungen.html",
  "k11": "https://www.scout-valais.ch/fr/groupes",
  "k13": "https://scout-ne.ch/nous-trouver/",
  "k15": "https://pfadikantonzug.squarespace.com/abteilungen",
  "k10": "https://www.pfadischwyz.ch/pfadi",
  "a": "https://www.pfadiaargau.ch/abteilungsverzeichnisse/",
  "k12": "https://scouts-st-pierre.org/notre-groupe/scouts-fribourgeois-asfr/autres-groupes-de-fribourg/",
  "k1": "https://www.pfadizo.ch/abteilungen/",
  "fo": "https://firmenschweiz.ch/fussballclubs/"
};
const path=n=>new URL("../src/lib/"+n,import.meta.url);
const read=n=>readFileSync(path(n),"utf8");
const fixture=process.argv[2];
const text=s=>s.replace(/<[^>]*>/g," ").replace(/&(?:amp|#038);/g,"&").replace(/&(?:#x27|#39|rsquo|apos);/g,"'").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
const norm=s=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-z0-9]/g,"");
const postal=read("ch.tsv").trim().split("\n").map(line=>line.split("\t"));
const towns=new Map();
for(const [zip,name,code] of postal){
 if(/ \d/.test(name))continue;
 for(const n of [name,name.replace(/ [A-Z]{2}$/,""),...name.split("/")]){
 const key=code+norm(n);
 if(!towns.has(key)||n===name)towns.set(key,[name,code]);
 }
}
function resolve(town,code){
 const val=norm(town);
 if(towns.has(code+val))return towns.get(code+val);
 const choices=[...towns].filter(([k])=>k.startsWith(code)&&k.slice(2).startsWith(val)&&val.length>=4);
 if(new Set(choices.map(([,v])=>v[0])).size===1)return choices[0][1];
}
async function get(id,url){
 if(fixture)return readFileSync(fixture+"/z"+id,"utf8");
 const res=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{"User-Agent":"daycamp.ch Club directory updater (+https://daycamp.ch/freizeit)"}});
 if(!res.ok)throw Error(String(res.status));
 return res.text();
}
const codes={azur:"ZH",k2:"LU",e6:"UR",k0:"BE",k8:"BL",k11:"VS",k13:"NE",k15:"ZG",k10:"SZ",a:"AG",k12:"FR",k1:"ZH"};
function scouts(id,html){
 const result=[];
 function add(name,town,link=""){
 const n=text(name);
 if(!n||!town||n.length>100||/[<>@]/.test(n))return;
 let loc;
 if(/^\d{4}$/.test(town)){
 const p=postal.find(([z,t,c])=>z===town&&!/ \d/.test(t)&&(id==="e6"?c==="UR":["BS","BL","SO","AG"].includes(c)));
 if(p)loc=p.slice(1,3);
 }else{
 const alias={siders:"Sierre",bagnes:"Le Châble",wohle:"Wohlen",zofige:"Zofingen",schoftle:"Schöftland",kuonolf:"Konolfingen",langnau:"Langnau i.E.",arthgoldau:"Goldau",mring:"Meiringen",rymenzburg:"Reinach",hallwyl:"Seengen"};
 const words=text(town).split(/[\s,\/]+/);
 for(let i=0;i<words.length&&!loc;i++){
 const part=words.slice(i).join(" ");
 loc=resolve(alias[norm(part)]||part,codes[id]);
 }
 if(!loc&&id==="k0"&&n.includes("Schwyzerstärn Bern"))loc=resolve("Bern","BE");
 }
 if(loc)result.push([n,...loc,link]);
 }
 if(id==="k2")for(const m of html.matchAll(/href="https:\/\/www\.musegg\.ch\/abteilungen\/([a-z-]+)">([^<]+?) &#8211; ([^<]+)</g)){
 const town=m[2].split("/")[0];
 add("Pfadi Musegg – "+m[3],town==="Littau"?"Luzern":town,m[1]);
 }
 if(id==="azur"){
 // The regional list mixes city neighbourhoods and suburban groups.
 for(const m of html.matchAll(/>(Pfadi (?:Züriberg|Gryfenberg|SMN|Morea|Sempach|Lepanto|Winkelried))\s*</g)){
 add(m[1],m[1].endsWith("Winkelried")?"Wallisellen":"Zürich");
 }
 }
 if(id==="k0")for(const block of html.split('role="listitem"')){
 const href=block.match(/href="https:\/\/www\.pfadibern\.ch\/abteilung\/([a-z0-9%_-]+)"/i)?.[1];
 if(!href)continue;
 const n=text(block.match(/>([^<>]{2,95})</)?.[1]||"");
 add(n,n.replace("Drei Linden","Langenthal").replace("Bolligen-Ittigen","Bolligen").replace("Stettlen-Vechigen","Stettlen").replace("Täuffelen-Ins","Täuffelen").replace("Schönbühl-Jegenstorf","Jegenstorf").replace("Brienz-M'ring","Brienz"),href);
 }
 if(id==="e6")for(const m of html.matchAll(/<h4 class="box-heading">(.*?)<\/h4><div class="box-description">(\d{4})/g))add(m[1],m[2]);
 if(id==="k8")for(const block of html.split(/<h4[^>]*>/).slice(1)){
 const name=text(block.split("</h4>")[0]);
 const area=block.match(/Einzugsgebiet<\/p>\s*<p[^>]*>([^<]*)/)?.[1]||"";
 // Prefer the named locality over the first postcode in a large catchment area.
 const towns=[...text(area).matchAll(/(\d{4}) ([^,]+)/g)];
 const match=towns.find(m=>norm(name).includes(norm(m[2].replace(/ [A-Z]{2}$/,""))))||towns[0];
 if(match)add(name,match[1]);
 }
 if(id==="k11")for(const block of html.split("<h3>").slice(1)){
 const n=block.match(/<strong>([^<]+?)\s*-\s*\d{4}/)?.[1];
 if(n)add(n,block.split("</h3>")[0]);
 }
 if(id==="k13"){
 const lines=html.split(/<[^>]+>/).map(text).filter(Boolean);
 lines.forEach((line,i)=>{if(/^Lieu\s*:/.test(line))add(lines[i-1],line.split(":")[1])});
 }
 if(id==="k15")for(const m of html.matchAll(/class="image-caption"><p[^>]*>([^<]+),<br\s*\/?>([^<]+)/g))add(m[1],m[2].split("/")[0]);
 if(id==="k10")for(const m of text(html).matchAll(/Pfadi ([\wÄÖÜäöü-]+) www\./g))add("Pfadi "+m[1],m[1]);
 if(id==="a"||id==="k12")for(const m of html.matchAll(/<h[23][^>]*>(.*?)<\/h[23]>/gs)){
 const n=text(m[1]);
 if(!/Tous les|Autres|Adresses|Links|Über uns/i.test(n))add(n,n);
 }
 if(id==="k1")for(const m of text(html).matchAll(/Pfadi (Pfäffikon|Wald-Bauma|Illnau-Effretikon|Uster-Greifensee)/g))add(m[0],m[1].split("-")[0]);
 return result;
}
async function football(){
 const rows=[];
 const first=await get("fo",sources.fo);
 const pages=Math.max(...[...first.matchAll(/\?seite=(\d+)#liste/g)].map(m=>+m[1]));
 if(!(pages>=10&&pages<=35))throw Error("Pagination changed");
 for(let i=1;i<=pages;i++){
 if(!fixture&&i>1)await new Promise(r=>setTimeout(r,1200));
 const html=i===1?first:await get("p"+i,sources.fo+"?seite="+i);
 const batch=[...html.matchAll(/href="\/unternehmen\/([a-z0-9-]+)\/"><b>([^<]+)<\/b><\/a><span class="meta">([^<]+)<!-- -->, ([A-Z]{2})<\/span>/g)];
 if(!batch.length)throw Error("Empty page "+i);
 for(const [,slug,title,place,code] of batch){
 const name=text(title);
 const town=text(place).replace(/^\d{4} /,"");
 const loc=resolve(town,code);
 if(/^(Betriebsgesellschaft FCZ AG|Grasshopper Fussball AG|OLYMPIQUE DES ALPES SA|ACB 1904 SA|FC SLO SA|Neuchâtel Xamax 1912 SA|SERVETTE FOOTBALL CLUB 1890 SA|FC Rapperswil-Jona 1928 AG|FC Wil 1900 AG)$/i.test(name))continue;
 if(loc&&!/\b(?:senioren|veteranen|sponsoren|gönner|gmbh|holding|fanclub|supporter|amicale des anciens)\b/i.test(name))rows.push([name,...loc,slug]);
 }
 }
 return rows;
}
const file="leisureClubs.json";
const data=JSON.parse(read(file));
for(const [id,url] of Object.entries(sources)){
 try{
 const rows=id==="fo"?await football():scouts(id,await get(id,url));
 const unique=[...new Map(rows.map(r=>[r.slice(0,3).join("|"),r])).values()];
 if(unique.length>Math.max(120,(data[id]?.length||0)*1.5))throw Error("Unexpected growth");
 if(unique.length<Math.max(id==="fo"?700:2,(data[id]?.length||0)*.85))throw Error("Incomplete source: "+unique.length);
 data[id]=unique;
 console.log(id,unique.length);
 }catch(e){console.warn("::warning::Retained last snapshot for "+id+": "+e.message)}
}
writeFileSync(path(file),"{\n"+Object.entries(data).map(([id,list])=>JSON.stringify(id)+":[\n"+list.map(r=>JSON.stringify(r)).join(",\n")+"\n]").join(",\n")+"\n}\n");
writeFileSync(path("leisureSources.json"),JSON.stringify(sources,null,2)+"\n");
