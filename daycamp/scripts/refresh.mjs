import {readCatalogue} from "../src/lib/catalogue.mjs";
import fs from "node:fs/promises";
const dest=new URL("../src/lib/weekly.json",import.meta.url);
const previous=JSON.parse(await fs.readFile(dest,"utf8"));
const checked=new Date().toISOString();
let rows=previous.rows,asOf=previous.asOf;
try{
 const current=await readCatalogue(async path=>{
  const res=await fetch("https://www.ecolint-camps.ch"+path,{signal:AbortSignal.timeout(16000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  return res.text();
 });
 rows=current;asOf=checked;
}catch(e){
 console.warn("::warning::Ecolint refresh failed. Retaining the last successful catalogue.",e.message);
}
await fs.writeFile(dest,JSON.stringify({checked,asOf,rows},null,2)+"\n");
console.log(rows.length,"Ecolint sessions, catalogue dated",asOf);
