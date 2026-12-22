const get=(id:string)=>document.getElementById(id)!;
async function check(){
 const [xml,robots,llms]=await Promise.all(["sitemap.xml","robots.txt","llms.txt"].map(async path=>{
  const res=await fetch("/"+path);
  if(!res.ok)throw Error();
  return res.text();
 }));
 const doc=new DOMParser().parseFromString(xml,"application/xml");
 if(!doc.querySelector("urlset"))throw Error();
 get("coverage").textContent=[
  doc.getElementsByTagName("loc").length+" Sitemap-URLs",
  doc.getElementsByTagName("lastmod").length+" mit Änderungsdatum",
  /User-agent:\s*OAI-SearchBot\s+Allow:\s*\/\s/i.test(robots)?"OAI-SearchBot freigegeben":"Crawler-Regeln prüfen",
  llms.includes("providers.json")?"Anbieter verlinkt":"KI-Verzeichnis prüfen"
 ].join(" · ");
}
check().catch(()=>get("coverage").textContent="Prüfung unvollständig. Bitte Dateien direkt öffnen.");
function parse(text:string){
 const lines=text.replace(/^\uFEFF/,"").trim().split(/\r?\n/).filter(l=>l.trim()&&!l.startsWith("#"));
 const sep=["\t",";",","].sort((a,b)=>lines[0].split(b).length-lines[0].split(a).length)[0];
 return lines.map(line=>{
  let value="",quoted=false;
  const cells:string[]=[];
  for(let i=0;i<line.length;i++){
   const c=line[i];
   if(c==='"'){
    if(quoted&&line[i+1]==='"'){value+='"';i++}else quoted=!quoted;
   }else if(c===sep&&!quoted){cells.push(value.trim());value=""}
   else value+=c;
  }
  if(quoted)throw Error();
  return [...cells,value.trim()];
 });
}
function number(v:string){
 if(!v)throw Error();
 const n=Number(v.replace(/[\s’']/g,"").replace(",","."));
 if(!Number.isFinite(n)||n<0)throw Error();
 return n;
}
function count(v:string){
 const n=number(v);
 if(!Number.isSafeInteger(n))throw Error();
 return n;
}
function display(out:HTMLElement,totals:Record<string,string|number>,names:string[]){
 const tiles=document.createElement("div"),list=document.createElement("ol");
 tiles.className="tiles";
 for(const [label,n] of Object.entries(totals)){
  const tile=document.createElement("div"),metric=document.createElement("strong");
  metric.textContent=String(n);tile.append(metric,label);tiles.append(tile);
 }
 for(const text of names){
  const li=document.createElement("li");li.textContent=text;list.append(li);
 }
 out.replaceChildren(tiles,list);
}
for(const id of ["gsc","traffic"]){
 const input=get(id) as HTMLInputElement;
 const out=get(id==="gsc"?"organic":"visits");
 input.onchange=async()=>{
  try{
   const file=input.files?.[0];if(!file||file.size>8000000)throw Error();
   const [header,...data]=parse(await file.text());
   if(!data.length)throw Error();
   const col=(names:RegExp)=>{const i=header.findIndex(h=>names.test(h));if(i<0)throw Error();return i};
   if(id==="gsc"){
    const clicks=col(/clicks|klicks|clics|^clic$/i),impressions=col(/impression|einblendungen/i),position=col(/position|posizione/i);
    const rows=data.map(r=>({label:r[0],n:count(r[clicks]),seen:count(r[impressions]),pos:number(r[position])}));
    const n=rows.reduce((a,b)=>a+b.n,0),seen=rows.reduce((a,b)=>a+b.seen,0);
    display(out,{"Klicks":n,"Impressionen":seen,CTR:seen?(100*n/seen).toFixed(2)+"%":"–","Ø Position":seen?(rows.reduce((a,b)=>a+b.seen*b.pos,0)/seen).toFixed(1):"–"},
     rows.sort((a,b)=>b.n-a.n).slice(0,15).map(r=>r.label+" · "+r.n+" Klicks · Ø "+r.pos));
   }else{
    const event=col(/^event$/i),category=col(/^category$/i),value=col(/^count$/i);
    const totals=new Map<string,number>(),items=new Map<string,number>();
    for(const r of data){
     const label=({daycamp_ai:"KI-Zugriffe",daycamp_camp:"Camp-Aufrufe",daycamp_outbound:"Weiterleitungen",daycamp_alert:"Alarm bestätigt"} as Record<string,string>)[r[event]];
     if(typeof label!=="string"||!r[category])continue;
     const n=count(r[value]),key=label+" · "+r[category];
     totals.set(label,(totals.get(label)||0)+n);items.set(key,(items.get(key)||0)+n);
    }
    if(!items.size)throw Error();
    display(out,Object.fromEntries(totals),[...items].sort((a,b)=>b[1]-a[1]).slice(0,30).map(([name,n])=>name+" · "+n));
   }
  }catch{out.textContent="CSV nicht lesbar. Spalten, Zahlenformat und Dateigrösse (max. 8 MB) prüfen."}
 };
}
