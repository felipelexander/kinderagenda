# Eltern-Konto und Gemeinschaft („Mein FamilyMap“)

Gebaut 11.12.2026 (Philipp: Phase 1–3, Funktionen versteckt bis zur Freischaltung, KI-Moderation).

## Was es gibt

| Schalter (`kinderagenda.feature_flags`) | Phase | Was |
|---|---|---|
| `login` | 1 | Login per 6-stelligem E-Mail-Code, Profil (Anzeigename, bis 3 Kantone, Geburtsjahre der Kinder) |
| `watchlist` | 1 | „Merken“ auf Event-, Ausflugs- und Wanderseiten, Merkliste, Kalender-Abo (iCal) |
| `reminders` | 1 | Mail 1–3 Tage vor einem gemerkten Termin |
| `weekly_mail` | 1 | Donnerstag: Events am Wochenende im eigenen Kanton, passend zum Alter (nur mit Häkchen im Profil) |
| `going` | 2 | „Wir kommen“ bei Events, Zahl der Familien |
| `market` | 2 | Tauschbörse pro Kanton (verschenken, tauschen, verkaufen, gesucht) |
| `family_events` | 2 | Familien schlagen Treffen vor |
| `messages` | 2 | Nachrichten zwischen Eltern über FamilyMap (E-Mail-Adresse bleibt verborgen) |
| `groups` | 3 | Gruppen nach Region und Thema (Tabelle `groups`, 11 Startgruppen) |

Ohne `login` ist alles aus, egal wie die anderen Schalter stehen. Ein Schalter wirkt sofort, ohne Neubau
(Browser merken sich die Schalter höchstens 30 Minuten).

## Freischalten

1. **DNS für familymap.ch setzen** (Absender `hallo@familymap.ch`, bei Resend am 11.12.2026 angelegt, Region eu-west-1):

   | Typ | Name | Wert | Priorität |
   |---|---|---|---|
   | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDSQDfMwAUsuRzM0Fx2YIAeznoud73rv/xdAQUuraavnN6xwxR2gr54l49fBx85rNsypLjyI9VhKQZK1s7uaRGb3GymfLaL6JmSWjl05ypX3X9ebW3+dFtVCQeqzzvZY4XX4AGjFH39JU0b184MNGyJq+OvhhA1fN1zLikpfonKzQIDAQAB` | |
   | MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
   | CNAME | `rsend` | `send.forge.rmta.net` | |
   | TXT (empfohlen) | `_dmarc` | `v=DMARC1; p=none;` | |

   Liegt familymap.ch bei Cloudflare: CNAME `rsend` auf „DNS only“ (graue Wolke) stellen.
   Danach prüfen: `POST kinderagenda-account {"action":"resend_domain","verify":true}` mit `x-cron-secret`.
2. **Montags-Mail** an die zentrale Inbox („FamilyMap: n Eltern-Funktionen noch ausgeschaltet“) enthält pro Schalter
   einen signierten Link „einschalten“. Zuerst `login`; der Link lehnt ab, solange die Domain nicht `verified` ist.
3. Ausschalten: SQL `update kinderagenda.feature_flags set enabled = false where key = '…'`.

## Moderation

- Jeder Beitrag und jede Nachricht geht vor dem Veröffentlichen durch Haiku (`_shared/ai.ts`, ~0.0002 USD, zählt im
  Monatsbudget). `allow` → sichtbar, `block` → abgelehnt mit Grund für die Familie, `review` → zentrale Inbox mit
  „Freigeben / Ablehnen“.
- Ist das KI-Budget aufgebraucht, geht alles in `review` (nichts wird ungeprüft veröffentlicht).
- Feste Regeln im Code: keine Telefonnummern/E-Mail-Adressen in Beiträgen (dafür gibt es Nachrichten), Links → `review`.
- „Melden“ blendet einen Beitrag sofort aus und schickt ihn in die Inbox. Gemeldete Nachrichten kommen mit Konto-ID;
  sperren: `update kinderagenda.accounts set status = 'blocked' where id = '…'`.
- Nachrichten: erste Nachricht nur zu einem Beitrag, danach nur Antworten – keine kalten Nachrichten an Fremde.

## Technik

- Eigene Konten (`kinderagenda.accounts`), **nicht** `auth.users`: dort hängen sechs Trigger anderer Projekte.
- Codes und Sitzungen nur gehasht, Code 10 Min. gültig, 5 Versuche, 3 Codes pro Adresse in 15 Min., 20 pro IP und Stunde.
- Alle neuen Tabellen: RLS an, keine Rechte für anon/authenticated; nur die Funktion `kinderagenda-account` greift zu.
- Gemeinschaftsinhalte sehen nur angemeldete Eltern; sie sind nicht in Sitemap oder Suchmaschinen.
- Konto löschen im Profil löscht alles (ON DELETE CASCADE).
- Zeitplan: pg_cron `kinderagenda-account` täglich 07:13 UTC.
- Migrationen: `0020_family_accounts.sql`, `0021_account_cron.sql`.

## Später

- Themen-Newsletter (Philipp): eigene Einwilligung pro Thema, Spalte `offers_consent_at` für eigene Angebote ist schon da.
- Eltern-Tipps gibt es schon als Eltern-Check auf Ausflugs- und Wanderseiten.
