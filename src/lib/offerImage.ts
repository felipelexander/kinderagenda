// Bild der eigenen Angebote: beim Build einmal aus dem Hub holen und als kleine WebP-Dateien mit ausliefern.
// Die Originale im Hub sind bis 2560 px breit (600 kB und mehr) und bremsten die Startseite auf dem Handy.
// Ausgeliefert über src/pages/img/angebot/[file].webp.ts. Klappt etwas nicht, bleibt das Originalbild.
import { createHash } from "node:crypto";

export interface OfferImage { src: string; srcset?: string }
export const files = new Map<string, Uint8Array>();
const WIDTHS = [480, 700, 960];
const cache = new Map<string, Promise<OfferImage>>();

export function offerImage(url: string): Promise<OfferImage> {
  if (!cache.has(url)) cache.set(url, (async () => {
    try {
      const { default: sharp } = await import("sharp");
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const input = Buffer.from(await r.arrayBuffer());
      const id = createHash("sha256").update(input).digest("hex").slice(0, 10);
      const out = await Promise.all(WIDTHS.map(async (w) => ({
        name: `${id}-${w}`, w,
        data: new Uint8Array(await sharp(input).rotate().resize({ width: w }).webp({ quality: 72 }).toBuffer()),
      })));
      for (const o of out) files.set(o.name, o.data);
      const path = (o: { name: string }) => `/img/angebot/${o.name}.webp`;
      return { src: path(out[1]), srcset: out.map((o) => `${path(o)} ${o.w}w`).join(", ") };
    } catch (e) {
      console.warn("[offerImage] Bild nicht verkleinert, Original bleibt:", (e as Error).message);
      return { src: url };
    }
  })());
  return cache.get(url)!;
}
