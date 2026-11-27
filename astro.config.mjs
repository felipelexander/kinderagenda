import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://kinderagenda.ch",
  trailingSlash: "never",
  build: { format: "file", inlineStylesheets: "always" },
});
