import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://familymap.ch",
  trailingSlash: "never",
  build: { format: "file", inlineStylesheets: "always" },
});
