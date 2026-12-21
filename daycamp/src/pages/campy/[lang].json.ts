import type { APIRoute } from "astro";
import {DC_LANGS,type DcLang} from "../../lib/site";
import {loadDayCamps,inLang} from "../../lib/data";
import {ageLabel,cohorts,dateLabel,day,pathFor,topic} from "../../lib/discover";
import {brandOf} from "../../lib/brands";

export function getStaticPaths(){
  return DC_LANGS.map(lang=>({params:{lang}}));
}
export const GET:APIRoute=async ({params})=>{
  const lang=params.lang as DcLang;
  const camps=inLang(await loadDayCamps(),lang);
  const sessions=camps.flatMap(c=>(c.dates?.length?c.dates:[c]).map(d=>({
    title:d.title,url:pathFor(c,lang),town:d.locality,zip:d.zip,canton:d.canton,
    topic:topic(d,lang),brand:brandOf(c),start:day(d.starts_at),end:day(d.ends_at||d.starts_at),
    dates:dateLabel(lang,d.starts_at,d.ends_at),age:ageLabel(d,lang),years:cohorts(d),
    min:d.age_min,max:d.age_max,price:d.price_chf,lunch:d.lunch_included,half:d.half_day
  })));
  return Response.json(sessions);
};
