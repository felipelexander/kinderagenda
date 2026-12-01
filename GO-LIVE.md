# FamilyMap (familymap.ch) aufschalten

Was noch fehlt, bevor die Website öffentlich wird, und wie man sie aufschaltet.

## 1. Vor dem Aufschalten ausfüllen
- `src/lib/site.ts` → `OPERATOR`: Firma, Adresse, E-Mail, verantwortliche Person (UID optional).
  Ohne diese Angaben bricht der Produktions-Build ab (`PRODUCTION=1`), damit nie eine Seite ohne Impressum online geht.
- `src/lib/site.ts` → `SITE.domain` und `astro.config.mjs` → `site`, falls nicht kinderagenda.ch.

## 2. Cloudflare Pages (kostenlos)
1. Cloudflare → Workers & Pages → Create → Pages → mit GitHub-Repo `felipelexander/kinderagenda` verbinden.
2. Build-Befehl `npm run build`, Ausgabeordner `dist`.
3. Umgebungsvariablen: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` (öffentlicher Schlüssel), `PRODUCTION=1`.
4. Custom domain: die gekaufte Domain hinzufügen (Cloudflare führt durch die DNS-Einträge).
5. Settings → Builds → Deploy hooks → Hook anlegen; URL als GitHub-Secret `CF_PAGES_DEPLOY_HOOK` speichern.
   Ab dann baut `.github/workflows/rebuild.yml` die Seite täglich neu (ohne KI, kostenlos).
6. Web Analytics in Cloudflare aktivieren (ohne Cookies) und den Token in `SITE.cfAnalyticsToken` eintragen.

## 3. Google
- Google Search Console: Domain bestätigen, `https://<domain>/sitemap.xml` einreichen.

## Laufende Jobs (Supabase, pg_cron)
| Job | Wann (UTC) | KI |
|---|---|---|
| kinderagenda-feriennet | Mo 04:17 | nur neue Angebote |
| kinderagenda-own | Mo 04:41 | nur neue Familienwochen |
| kinderagenda-extract | Di 04:23 | nur geänderte Seiten |
| kinderagenda-attractions | täglich 05:13 | 6 Ziele pro Tag |
| Website-Neubau (GitHub Action) | täglich 05:47 | keine |

KI-Budget: `kinderagenda.ai_settings` (`monthly_budget_usd`), Verbrauch in `kinderagenda.ai_usage`.
