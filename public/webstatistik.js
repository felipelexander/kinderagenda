/*!
 * Webstatistik der friLingue-Websites (Google Analytics 4, nur mit Einwilligung).
 * Quelle: Repo accommodations-hub, tools/ga4/webstatistik.js. Dort ändern und mit
 * tools/ga4/verteilen.mjs in die Websites kopieren, nie nur hier.
 *
 * <script defer src="/webstatistik.js" data-ga="G-…" data-host="friyoyo.ch"></script>
 *   data-consent="schluessel=wert"  vorhandener Cookie-Dialog: Zustimmung steht in localStorage
 *   data-nach="schluessel"          erst fragen, wenn der vorhandene Cookie-Hinweis beantwortet ist
 *   data-familie                    Angebot rund um Kinder: Hinweis für unter 16-Jährige
 *   data-privacy="/datenschutz"     Link zur Datenschutzseite
 *
 * Vor der Zustimmung geht keine Anfrage an Google und es wird kein Cookie gesetzt. Nie gesendet
 * werden: Formularinhalte, Namen, Adressen, Parameter der Adresszeile (ausser utm_*), interne Seiten.
 * Anfragen und Zahlungen zählen erst, wenn der Server sie bestätigt hat.
 */
(function () {
  "use strict";
  var el = document.currentScript;
  if (!el || window.__webstatistik) return;
  var ID = el.getAttribute("data-ga") || "";
  var HOST = el.getAttribute("data-host") || "";
  var host = location.hostname.replace(/^www\./, "");
  if (!/^G-[A-Z0-9]{8,12}$/.test(ID) || host !== HOST || location.protocol !== "https:") return;
  window.__webstatistik = 1;

  var FAMILIE = el.hasAttribute("data-familie");
  var PRIVACY = el.getAttribute("data-privacy") || "";
  var alt = (el.getAttribute("data-consent") || "").split("=");
  var nach = el.getAttribute("data-nach");
  var KEY = "webstatistik", AUFBEWAHRUNG = 365 * 864e5;
  var an = false, geladen = false, letzte = null, gezaehlt = {};

  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function schreib(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privat */ } }
  function wahl() {
    var t = (lies(KEY) || "").split(":");
    return (t[0] === "ja" || t[0] === "nein") && Date.now() - Number(t[1]) < AUFBEWAHRUNG ? t[0] : null;
  }

  /* ── Adresse ohne persönliche Angaben ─────────────────────────────── */
  var INTERN = /\/(admin|login|auth|account|konto|portal|dashboard|profile?|inbox|mail|messages|reset-password|connect|app|studio|my-[a-z]+|mein-[a-z]+)(\/|$)/i;
  function pfad() {
    var p = location.pathname.replace(/\/+$/, "") || "/";
    if (INTERN.test(p)) return null;
    return p.split("/").map(function (t) {
      var d; try { d = decodeURIComponent(t); } catch (e) { d = "@"; }
      return /@|^\+?\d{6,}$|^[0-9a-f-]{20,}$|^(?=.*\d)(?=.*[a-z])[a-z0-9_]{20,}$/i.test(d) ? "id" : t;
    }).join("/");
  }
  function utm() {
    var q = new URLSearchParams(location.search), aus = [];
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
      var v = q.get(k);
      if (v && v.length < 80 && !/@/.test(v)) aus.push(k + "=" + encodeURIComponent(v));
    });
    return aus.length ? "?" + aus.join("&") : "";
  }
  function herkunft() {
    try { var r = new URL(document.referrer); return r.hostname === location.hostname ? "" : r.origin + "/"; } catch (e) { return ""; }
  }

  /* ── Google ───────────────────────────────────────────────────────── */
  function gtag() { window.dataLayer.push(arguments); }
  function sende(name, daten) {
    var p = pfad();
    if (!an || p === null) return false;
    var d = { send_to: ID, page_location: "https://" + HOST + p + (name === "page_view" ? utm() : ""), page_title: p, page_referrer: herkunft() };
    for (var k in daten) d[k] = daten[k];
    gtag("event", name, d);
    return true;
  }
  function seite() {
    var p = pfad();
    if (p === letzte) return;
    letzte = p;
    if (p !== null && !sende("page_view")) letzte = null;
  }
  function start() {
    an = true;
    window["ga-disable-" + ID] = false;
    if (!geladen) {
      geladen = true;
      window.dataLayer = window.dataLayer || [];
      gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
      gtag("js", new Date());
      gtag("config", ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        cookie_expires: 34128000, page_location: "https://" + HOST + (pfad() || "/") + utm(), page_title: pfad() || "/", page_referrer: herkunft() });
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
      document.head.appendChild(s);
    }
    seite();
  }
  function stopp() {
    an = false; letzte = null;
    window["ga-disable-" + ID] = true;
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^_ga/.test(n)) return;
      ["", "; domain=" + HOST, "; domain=." + HOST, "; domain=" + location.hostname].forEach(function (d) {
        document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
      });
    });
  }
  function entscheide(w) {
    schreib(KEY, w + ":" + Date.now());
    if (w === "ja") start(); else stopp();
  }

  /* ── Ereignisse ───────────────────────────────────────────────────── */
  function einmal(k) { if (gezaehlt[k]) return false; gezaehlt[k] = 1; return true; }
  function kauf(ref, wert, waehrung) {
    if (!an || !ref || !window.crypto || !crypto.subtle) return;
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(ref))).then(function (b) {
      var id = Array.prototype.map.call(new Uint8Array(b).slice(0, 10), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      if (!einmal("kauf" + id) || lies("webstatistik-" + id)) return;
      schreib("webstatistik-" + id, "1");
      var d = { transaction_id: id };
      if (typeof wert === "number" && isFinite(wert) && wert > 0) {
        d.value = wert; d.currency = /^(CHF|EUR|USD|GBP)$/i.test(waehrung || "") ? waehrung.toUpperCase() : "CHF";
        d.items = [{ item_id: HOST, item_name: HOST, quantity: 1, price: wert }];
      }
      sende("purchase", d);
    });
  }
  // Antwort eines eigenen Servers → Ereignis. b = gesendeter Inhalt, r = Antwort.
  function werte(url, b, r) {
    var m = url.match(/\/functions\/v1\/([a-z0-9_-]+)/i), fn = m ? m[1] : "", a = String((b && b.action) || "");
    var tab = (url.match(/\/rest\/v1\/([a-z0-9_]+)/i) || [])[1] || "";
    if (r && (r.success === false || r.ok === false || r.error)) return;
    r = r || {};
    if (/newsletter|subscribers?$/.test(fn + tab)) return void (einmal("nl" + letzte) && sende("newsletter_signup"));
    if (/\/auth\/v1\/signup/.test(url)) return void sende("sign_up", { method: "email" });
    if (fn === "booking-api") {
      if (a === "create-inquiry" && r.data && r.data.leadId && einmal("l" + r.data.leadId)) sende("generate_lead", { lead_type: String(b.type || "general").slice(0, 30) });
      else if (a === "create-group-request") sende("generate_lead", { lead_type: "group" });
      else if (a === "create-booking") sende("generate_lead", { lead_type: "booking" });
      return;
    }
    if (/verify|confirm/.test(fn) || a === "confirm") {
      if (r.status === "paid" || r.paid === true || (r.success === true && !r.status && /verify/.test(fn))) {
        var bk = r.booking || {};
        kauf(b && (b.sessionId || b.session_id), typeof bk.total === "number" ? bk.total : r.total, bk.currency || r.currency);
      }
      return;
    }
    if (/checkout/.test(fn) && typeof (r.url || r.checkoutUrl || r.checkout_url) === "string") {
      var d = {}; if (typeof r.total === "number" && r.total > 0) { d.value = r.total; d.currency = "CHF"; }
      return void sende("begin_checkout", d);
    }
    if (/^(contact-submit|contact|event-booking|frinext-submit-booking|public-contact-notify)$/.test(fn) && /^(|submit|create|book|register|send)$/.test(a)) return void sende("generate_lead", { lead_type: "contact" });
    if (/^(contact_submissions|contact_inquiries|contact_messages|school_quote_requests|ccr_community_join_requests)$/.test(tab)) sende("generate_lead", { lead_type: "contact" });
  }
  // Liest nur mit: Anfrage und Antwort gehen unverändert durch, Fehler hier stören die Seite nie.
  var original = window.fetch;
  if (original) window.fetch = function (ziel, opt) {
    var p = original.apply(this, arguments);
    try {
      var url = typeof ziel === "string" ? ziel : (ziel && (ziel.url || ziel.href)) || "";
      var art = ((opt && opt.method) || (ziel && ziel.method) || "GET").toUpperCase();
      if (an && art === "POST" && /\/(functions|rest|auth)\/v1\//.test(url)) {
        var b = null; try { b = JSON.parse(opt && typeof opt.body === "string" ? opt.body : "null"); } catch (e) { /* kein JSON */ }
        p.then(function (res) {
          if (!res.ok) return;
          res.clone().text().then(function (t) {
            var r = null; try { r = t ? JSON.parse(t) : null; } catch (e) { return; }
            try { werte(url, b, r); } catch (e) { /* Statistik stört nie */ }
          }).catch(function () {});
        }, function () {});
      }
    } catch (e) { /* Statistik stört nie */ }
    return p;
  };
  document.addEventListener("click", function (e) {
    var l = e.target && e.target.closest && e.target.closest("a[href]");
    if (l) {
      var h = l.getAttribute("href");
      if (/^(https?:)?\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|web\.whatsapp\.com)|^whatsapp:/i.test(h)) sende("whatsapp_click");
      else if (/^mailto:/i.test(h)) sende("email_click");
      else if (/^tel:/i.test(h)) sende("phone_click");
      else if (NETZ.test(l.hostname.replace(/^www\./, "")) && l.hostname.replace(/^www\./, "") !== HOST) sende("partner_click", { partner_host: l.hostname.replace(/^www\./, "") });
    }
    if (alt[1]) setTimeout(alterDialog, 60);
  }, true);
  var NETZ = /^(((camps|schoolweeks|coliving)\.)?frilingue\.ch|jugendsprachferien\.ch|frinext\.ch|friyoyo\.ch|ski-camp\.ch|daycamp\.ch|familymap\.ch|frimama\.ch|festfreude\.ch|fribreak\.ch|alpensolo\.ch|colivingadrenalin\.ch|coliving-petitvelan\.ch|relais-de-dranse\.ch|familyhostel\.ch|louerettes\.ch|ski-hostel\.com|swissalpscoliving\.com|colivingrevolution\.club|nomad-workation\.com|silvernomadz\.com|language-workation\.com|startyourworkation\.com|nomad-fest\.com|nomad-job\.com|nomad-mentors\.com|nomad-barter\.com|frihub\.org|thenetworkplus\.org|companyretreats\.io|alpinepass\.ch)$/;

  /* ── Einwilligung ─────────────────────────────────────────────────── */
  var T = {
    de: ["Dürfen wir mitzählen?", "Mit deinem Ja messen wir mit Google Analytics, welche Seiten besucht werden und ob Anfragen ankommen. Dafür werden Cookies gesetzt. Keine Werbung, keine Formularinhalte.", "Bist du unter 16? Dann wähle bitte Nein oder frag deine Eltern.", "Ja, einverstanden", "Nein", "Datenschutz", "Statistik-Einstellungen", "Anbieter: Google Ireland Ltd., Daten können in die USA gelangen. Speicherdauer höchstens 14 Monate. Du kannst deine Wahl jederzeit unten auf der Seite ändern."],
    en: ["May we count your visit?", "If you say yes, we use Google Analytics to see which pages are visited and whether enquiries arrive. This sets cookies. No advertising, no form contents.", "Under 16? Please choose No or ask your parents.", "Yes, that's fine", "No", "Privacy", "Statistics settings", "Provider: Google Ireland Ltd.; data may reach the USA. Kept for 14 months at most. You can change your choice at the bottom of the page at any time."],
    fr: ["Pouvons-nous compter votre visite ?", "Avec votre accord, nous mesurons avec Google Analytics les pages visitées et l'arrivée des demandes. Des cookies sont alors déposés. Pas de publicité, aucun contenu de formulaire.", "Tu as moins de 16 ans ? Choisis Non ou demande à tes parents.", "Oui, d'accord", "Non", "Confidentialité", "Paramètres statistiques", "Fournisseur : Google Ireland Ltd. ; des données peuvent parvenir aux États-Unis. Conservation : 14 mois au plus. Vous pouvez changer d'avis à tout moment en bas de page."],
    it: ["Possiamo contare la tua visita?", "Con il tuo consenso misuriamo con Google Analytics quali pagine vengono visitate e se le richieste arrivano. Vengono impostati dei cookie. Niente pubblicità, nessun contenuto dei moduli.", "Hai meno di 16 anni? Scegli No o chiedi ai tuoi genitori.", "Sì, va bene", "No", "Privacy", "Impostazioni statistiche", "Fornitore: Google Ireland Ltd.; i dati possono arrivare negli USA. Conservazione: al massimo 14 mesi. Puoi cambiare la scelta in qualsiasi momento in fondo alla pagina."],
    es: ["¿Podemos contar tu visita?", "Si aceptas, medimos con Google Analytics qué páginas se visitan y si llegan las solicitudes. Para ello se usan cookies. Sin publicidad ni contenido de formularios.", "¿Tienes menos de 16 años? Elige No o pregunta a tus padres.", "Sí, de acuerdo", "No", "Privacidad", "Ajustes de estadísticas", "Proveedor: Google Ireland Ltd.; los datos pueden llegar a EE. UU. Conservación: 14 meses como máximo. Puedes cambiar tu elección en cualquier momento al pie de la página."],
    pt: ["Podemos contar a sua visita?", "Com o seu sim, medimos com o Google Analytics quais páginas são visitadas e se os pedidos chegam. Para isso são usados cookies. Sem publicidade, sem conteúdo de formulários.", "Tem menos de 16 anos? Escolha Não ou pergunte aos seus pais.", "Sim, pode ser", "Não", "Privacidade", "Definições de estatística", "Fornecedor: Google Ireland Ltd.; os dados podem chegar aos EUA. Conservação: no máximo 14 meses. Pode mudar a sua escolha a qualquer momento no fim da página."]
  };
  function t() {
    var l = (location.pathname.match(/^\/(de|en|fr|it|es|pt)(\/|$)/) || [])[1] || (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    return T[l] || T.en;
  }
  function frage() {
    if (document.getElementById("webstatistik-dialog") || pfad() === null) return;
    var x = t(), k = document.createElement("div"), w = k.attachShadow({ mode: "open" });
    k.id = "webstatistik-dialog";
    w.innerHTML = "<style>:host{all:initial}section{position:fixed;z-index:2147483000;left:16px;bottom:16px;box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:80vh;overflow:auto;padding:18px;background:#fff;color:#1b1b1b;border:1px solid #cfcfcf;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);font:15px/1.45 system-ui,sans-serif}h2{margin:0 0 6px;font-size:17px}p{margin:0 0 10px}small{display:block;margin:0 0 12px;color:#555;font-size:13px}div{display:flex;gap:10px}button{flex:1;min-height:44px;padding:8px 12px;border:1px solid #1b1b1b;border-radius:8px;background:#fff;color:#1b1b1b;font:600 15px system-ui,sans-serif;cursor:pointer}button:hover{background:#f1f1f1}button:focus-visible,a:focus-visible{outline:3px solid #2b6cb0;outline-offset:2px}a{color:inherit}</style><section role='dialog' aria-labelledby='h'><h2 id='h'></h2><p id='a'></p><p id='b'></p><small></small><div><button id='n'></button><button id='j'></button></div></section>";
    var g = function (i) { return w.getElementById(i); };
    g("h").textContent = x[0]; g("a").textContent = x[1];
    if (FAMILIE) g("b").textContent = x[2]; else g("b").remove();
    var s = w.querySelector("small"); s.textContent = x[7] + " ";
    if (PRIVACY) { var l = document.createElement("a"); l.href = PRIVACY; l.textContent = x[5]; s.appendChild(l); }
    g("j").textContent = x[3]; g("n").textContent = x[4];
    g("j").onclick = function () { k.remove(); entscheide("ja"); };
    g("n").onclick = function () { k.remove(); entscheide("nein"); };
    document.body.appendChild(k);
  }
  window.webstatistikEinstellungen = frage;
  function fussnote() {
    var f = document.querySelectorAll("footer"), z = f[f.length - 1];
    if (!z || document.getElementById("webstatistik-link")) return;
    var b = document.createElement("button");
    b.id = "webstatistik-link"; b.type = "button"; b.textContent = t()[6];
    b.style.cssText = "display:block;margin:12px auto;padding:8px;background:none;border:0;color:inherit;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer;opacity:.8";
    b.onclick = frage;
    z.appendChild(b);
  }
  // Vorhandener Cookie-Dialog: Nur eine Wahl, die ab jetzt getroffen wird, zählt als Einwilligung.
  var vorher = alt[0] ? lies(alt[0]) : null;
  function alterDialog() {
    var v = lies(alt[0]);
    if (v === vorher || v === null) return;
    vorher = v;
    entscheide(v === alt[1] ? "ja" : "nein");
  }

  ["pushState", "replaceState"].forEach(function (n) {
    var o = history[n];
    history[n] = function () { var r = o.apply(this, arguments); setTimeout(weiter, 50); return r; };
  });
  window.addEventListener("popstate", function () { setTimeout(weiter, 50); });
  function weiter() { if (an) seite(); setTimeout(fussnote, 800); }

  function los() {
    var w = wahl();
    if (w === "ja") start();
    else if (w === null && !alt[1]) setTimeout(function warte() {
      if (wahl() !== null) return;
      if (nach && lies(nach) === null) setTimeout(warte, 1500); else frage();
    }, 1500);
    setTimeout(fussnote, 1500);
  }
  if (document.readyState === "complete") los(); else window.addEventListener("load", los);
})();
