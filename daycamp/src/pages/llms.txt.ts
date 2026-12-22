import {DC_LANGS,PATHS} from "../lib/site";
import {sections,heading,route} from "../lib/insights";
import {plannerName,plannerPath} from "../lib/planner";
import {brands,brandPath,brandName} from "../lib/brands";
export function GET(){
 const links=["# daycamp.ch", "","> Swiss day camps for children. Published dates are not live availability. Confirm terms with the provider. School holidays for 2028 are provisional.",""];
 for(const l of DC_LANGS){
  links.push("## "+l+"-CH","");
  for(const [name,path] of [["Daycamps",PATHS[l].home],["School holidays",PATHS[l].calendar],...sections.map(k=>[heading(l,k),route(l,k)]),[plannerName(l),plannerPath(l)],...brands.map(b=>[brandName(b)+" (affiliated)",brandPath(b,l)])]){
   links.push("- ["+name+"](https://daycamp.ch"+path+")");
  }
  links.push("");
 }
 links.push("- [Provider directory and camp links](https://daycamp.ch/providers.json)");
 links.push("- [Sitemap](https://daycamp.ch/sitemap.xml)");
 return new Response(links.join("\n"),{headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
