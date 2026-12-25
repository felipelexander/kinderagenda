import {readFileSync,writeFileSync} from "node:fs";
const file=n=>new URL("../src/lib/leisure"+n+".json",import.meta.url);
const read=n=>JSON.parse(readFileSync(file(n)));
const save=(n,a)=>writeFileSync(file(n),"[\n"+a.map(x=>JSON.stringify(x)).join(",\n")+"\n]\n");
const local=process.argv[2];
const sources={
 Jubla:["j","https://www.jubla.ch/aktivitaeten/gruppen-in-deiner-naehe",s=>
 JSON.parse(s.match(/var markerlocations = '(.*?)';<\/script>/)[1]).map(x=>[x.fulltitle,x.latitude,x.longitude])],
 Cevi:["cv","https://www.cevimap.ch/js/cevidata.php",s=>
 [...s.matchAll(/ceviGroup\[index\] = new CeviMarker\(\d+,([\d.]+),([\d.]+),"([^"]*)"/g)].filter(([,a,b,n])=>/^(Cevi |Troupe cadette |Villa YoYo |Ten Sing |Mini Sing )/.test(n)).map(([,a,b,n])=>[n,+a,+b])]
};
for(const [key,[id,url,parse]] of Object.entries(sources)){
 try{
 const s=local?readFileSync(local+"/"+id,"utf8"):await (await fetch(url,{signal:AbortSignal.timeout(30000)})).text();
 const rows=parse(s).filter(([n,a,b])=>n&&n.length<120&&!/Cevi Schweiz|Ehemalige|Regionalverband|Zentrum|Sekretariat|Geschäftsstelle|<|>|�/i.test(n)&&a>45.8&&a<47.85&&b>5.9&&b<10.6)
 .map(([n,a,b])=>[n.trim(),+a.toFixed(4),+b.toFixed(4)]);
 const unique=[...new Map(rows.map(r=>[r.join("|"),r])).values()];
 if(unique.length<(key==="Cevi"?140:250)||(!local&&unique.length<read(key).length*.85))throw Error("Incomplete data");
 save(key,unique);
 console.log(key,unique.length);
 }catch(e){console.warn("::warning::Retaining previous "+key+" directory: "+e.message)}
}
// Only check curated club links. Temporary failures keep the last known status.
if(!local){
 const missing=new Set(read("Missing"));
 const tasks=read("Seed").filter(r=>r.k!=="futurekids");
 async function check(){
 while(tasks.length){
 const {url}=tasks.pop();
 try{
 const res=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:"manual"});
 await res.body?.cancel();
 if(res.ok)missing.delete(url);
 if([404,410].includes(res.status))missing.add(url);
 }catch{}
 }
 }
 await Promise.all(Array.from({length:4},check));
 if(missing.size<20)save("Missing",[...missing].sort());
 else console.warn("::warning::Too many inaccessible clubs, retaining last snapshot");
}
