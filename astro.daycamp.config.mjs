// daycamp.ch – zweite Website aus demselben Repository und denselben Daten wie familymap.ch.
// Eigener Ordner (daycamp/), eigene Ausgabe (dist-daycamp/). Gemeinsam genutzt wird nur src/lib.
//   npm run demo:daycamp    Vorschau mit erfundenen Beispieldaten (noindex)
//   npm run build:daycamp   echter Build für Cloudflare Pages (Ausgabe dist-daycamp)
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://daycamp.ch",
  srcDir: "./daycamp/src",
  publicDir: "./daycamp/public",
  outDir: "./dist-daycamp",
  trailingSlash: "never",
  build: { format: "file", inlineStylesheets: "always" },
});
