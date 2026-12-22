import test from "node:test";
import assert from "node:assert/strict";
import {reviewedRows} from "./reviewed.mjs";
import {feeds,scan} from "./scout.mjs";
import {readFileSync} from "node:fs";

const entries=readFileSync(new URL("./check-2026-12-22.tsv",import.meta.url),"utf8").trim().split("\n").map(s=>s.split("\t"));
test("Reviewed URLs are unique and updated offers return to the queue",()=>{
 const urls=new Set(entries.map(r=>r[1]));
 assert.equal(urls.size,342);
 assert.equal(entries.filter(([s])=>s==="aufgenommen").length,4);
 const url=entries[4][1];
 const xml=d=>"<urlset><url><loc><![CDATA["+url+"]]></loc><lastmod><![CDATA["+d+"]]></lastmod></url></urlset>";
 assert.equal(scan(feeds[2],xml("2026-12-22"),[],"2026-12-23",urls).length,0);
 assert.equal(scan(feeds[2],xml("2026-12-23"),[],"2026-12-23",urls).length,1);
});
test("The day form is distinct from the overnight product",()=>{
 const row={slug:entries[3][1].split("/").pop(),source_url:"https://www.mssports.ch/en/allgemeines/formular/4430/F27-009/toplehrstellen.ch+Football+Camp/kreuzlingen-tg?x",starts_at:"2027-04-04T22:00:00Z",ends_at:"2027-04-09T21:59:00Z",camp_kind:"overnight"};
 const [day]=reviewedRows([row]);
 assert.equal(day.registration_url,row.source_url);
 assert.equal(day.camp_kind,"day");
 assert.equal(day.price_chf,315);
 assert.equal(reviewedRows([{...row,source_url:row.source_url.replace("4430","4823")}])[0].camp_kind,"overnight");
 assert.deepEqual(reviewedRows([]),[]);
});
test("Only identical second-week slots collapse and retain their old link",()=>{
 const slug="zuerich-animationsfilm-morgen-sportferien-2027-woche-2";
 const row={slug,camp_kind:"day",source_url:"https://filmkids.ch/event/"+slug+"/",starts_at:"2027-02-22T08:00Z",ends_at:"2027-02-26T11:00Z"};
 const other={...row,slug:slug+"-2027-02-22-d227e9"};
 assert.deepEqual(reviewedRows([other,row]).map(d=>d.aliases),[[other.slug]]);
 assert.equal(reviewedRows([other,{...row,starts_at:"2027-02-22T12:30Z"}]).length,2);
});
