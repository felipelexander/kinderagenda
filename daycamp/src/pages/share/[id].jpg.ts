import sharp from "sharp";
import type {APIRoute} from "astro";
export function getStaticPaths(){
 return Array.from({length:17},(_,i)=>({params:{id:i===16?"home":String(i)}}));
}
export const GET:APIRoute=async({params})=>{
 const source=params.id==="home"?"ferien-comic.webp":"camp-activities/activity-"+params.id!.padStart(2,"0")+".webp";
 const file="daycamp/public/"+source;
 const backdrop=await sharp(file).resize(1200,630).blur(28).modulate({brightness:0.65}).png().toBuffer();
 const foreground=await sharp(file).resize(1200,630,{fit:"inside"}).png().toBuffer();
 const jpg=await sharp(backdrop).composite([{input:foreground,gravity:"centre"}]).jpeg({quality:84}).toBuffer();
 return new Response(new Uint8Array(jpg),{headers:{"Content-Type":"image/jpeg"}});
};
