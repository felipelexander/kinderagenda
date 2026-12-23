// Extract only links to current dated offerings. The full sitemap also contains archived years.
export function catalogue(html){
 return html.split('class="camp-catalog-view ').slice(1).flatMap(card=>{
  const link=card.match(/class="camp-catalog-view-more" href="(\/(?:en|fr)\/camps\/[\w-]+\?v=(\d+))"/);
  const dates=[...card.matchAll(/datetime="(\d{4}-\d\d-\d\d)T/g)].map(m=>m[1]);
  const price=Number(card.match(/f-n-price f-i">(?:CHF\s*)?([\d.]+)(?:\s*CHF)?</)?.[1]);
  if(!link||dates.length<2||dates[1]<dates[0])return [];
  return [{id:link[2],path:link[1],start:dates[0],end:dates[1],price:price>0&&price<5000?price:null}];
 });
}
export async function readCatalogue(fetchPage){
 const found=new Map();
 for(const prefix of ["/en/find-camp","/fr/trouver-camp"]){
  let last=0;
  for(let page=0;page<=last;page++){
   const html=await fetchPage(prefix+(page?"?page="+page:""));
   const rows=catalogue(html);
   if(!rows.length)throw Error("No valid sessions on "+prefix+" page "+page);
   if(!page)last=Math.max(0,...[...html.matchAll(/href="\?page=(\d+)"/g)].map(m=>+m[1]));
   if(last>100)throw Error("Unexpected pagination");
   for(const r of rows)if(!found.has(r.id))found.set(r.id,r);
  }
 }
 return [...found.values()].sort((a,b)=>a.id.localeCompare(b.id));
}
