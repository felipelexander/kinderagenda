// GeoNames postal codes CH https://download.geonames.org/export/zip/CH.zip
// CC BY 4.0. Extracted postal code, locality, canton, latitude and longitude.
import data from "./ch.tsv?raw";
import type {DayCamp} from "./data";
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const points=new Map<string,number[][]>();
for(const line of data.trim().split("\n")){
 const [zip,name,canton,lat,lon]=line.split("\t");
 for(const key of [zip,norm(name),norm(name)+":"+canton,zip+":"+norm(name)]){
  if(!points.has(key))points.set(key,[]);
  points.get(key)!.push([Number(lat),Number(lon)]);
 }
}
export function locate(d:DayCamp){
 if(d.lat&&d.lon)return {lat:d.lat,lon:d.lon};
 const town=norm((d.locality||"").replace(/ für Mädchen.*$/i,""));
 const matches=points.get(d.zip+":"+town)??points.get(String(d.zip))??points.get(town+":"+d.canton)??points.get(town);
 if(!matches?.length)return {};
 const [lat,lon]=[0,1].map(i=>matches.reduce((n,p)=>n+p[i],0)/matches.length);
 if(matches.some(([a,b])=>Math.abs(a-lat)>.12||Math.abs(b-lon)>.18))return {};
 return {lat:+lat.toFixed(4),lon:+lon.toFixed(4),approx:true};
}
