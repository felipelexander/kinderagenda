// Only public, fixed sitemap endpoints. Never follow links supplied in XML.
export const feeds=[
 ["FamilyMap","https://familymap.ch/sitemap.xml",/^\/event\/[a-z0-9-]*(?:camp|ferienbetreuung|centre-aere)[a-z0-9-]*$/i],
 ["Ecolint","https://www.ecolint-camps.ch/sitemap.xml",/^\/en\/camps\/[\w%-]+$/],
 ["filmkids","https://filmkids.ch/event-sitemap.xml",/^\/event\/[\w%-]+$/],
 ["EXPLORiT","https://explorit.ch/tkt-event-sitemap.xml",/^\/events\/[\w%-]*(?:camp|stage)[\w%-]*$/]
];
function canonical(s){
 try{
  const u=new URL(s);
  return u.hostname.replace(/^www\./,"")+u.pathname.replace(/\/+$/,"").toLowerCase();
 }catch{return ""}
}
export function scan(feed,xml,rows,today,reviewed=new Set()){
 const [name,source,pattern]=feed;
 if(!/<urlset\b/i.test(xml))throw Error("missing urlset");
 const known=new Set(rows.flatMap(d=>[canonical(d.source_url),canonical(d.registration_url),"familymap.ch/event/"+d.slug,...(d.aliases||[]).map(s=>"familymap.ch/event/"+s)]));
 const items=new Map();
 for(const match of xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?(https:\/\/[^\s<\]]+?)(?:\]\]>)?\s*<\/loc>/gi)){
  const raw=match[1],rawOffset=match.index;
  let u;
  try{u=new URL(raw)}catch{continue}
  if(u.origin!==new URL(source).origin||u.username||u.password||u.search||u.hash)continue;
  const path=u.pathname.replace(/\/+$/,"");
  if(!pattern.test(path)||/%(?:2f|5c|3a)/i.test(path))continue;
  const id=canonical(u.href);
  if(known.has(id))continue;
  // Reopen previously checked public URLs after a sitemap change.
  if(reviewed.has(u.href)){
   const end=xml.indexOf("</url>",rawOffset);
   const block=xml.slice(xml.lastIndexOf("<url>",rawOffset),end);
   const changed=block.match(/<lastmod>[^0-9]*(\d{4}-\d{2}-\d{2})/i)?.[1];
   if(changed?changed<="2026-12-22":today<"2027-01-23")continue;
  }
  const date=path.match(/20\d\d-\d\d-\d\d/)?.[0];
  if(date&&date<today)continue;
  const title=path.split("/").pop().replace(/-/g," ");
  items.set(id,{name,title,url:u.href,date});
 }
 return [...items.values()];
}
export async function discover(rows,today,reviewed,weekly){
 return Promise.all(feeds.map(async feed=>{
  try{
   if(feed[0]==="Ecolint"&&weekly){
    const ids=new Set(rows.filter(r=>r.organizer_name==="Ecolint").map(r=>new URL(r.source_url).searchParams.get("v")));
    const items=weekly.rows.filter(r=>r.start>=today&&!ids.has(r.id)).map(r=>({name:feed[0],url:"https://www.ecolint-camps.ch"+r.path,title:r.path.split("/").pop().split("?")[0].replace(/-/g," ")+" · "+r.start}));
    return {name:feed[0],items,ok:true};
   }
   const res=await fetch(feed[1],{redirect:"error",signal:AbortSignal.timeout(10000)});
   if(!res.ok)throw Error("unavailable");
   const items=scan(feed,await res.text(),rows,today,reviewed);
   return {name:feed[0],items,ok:true};
  }catch{return {name:feed[0],items:[],ok:false}}
 }));
}
