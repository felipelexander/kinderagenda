// Verkleinerte Bilder der eigenen Angebote (siehe lib/offerImage.ts)
import type { APIRoute } from "astro";
import { loadOwnOffers } from "../../../lib/ownOffers";
import { files, offerImage } from "../../../lib/offerImage";

export async function getStaticPaths() {
  const urls = new Set((await loadOwnOffers()).map((o) => o.image).filter((u): u is string => !!u));
  await Promise.all([...urls].map(offerImage));
  return [...files.keys()].map((file) => ({ params: { file } }));
}
export const GET: APIRoute = ({ params }) =>
  new Response(files.get(params.file!)! as BodyInit, { headers: { "Content-Type": "image/webp" } });
