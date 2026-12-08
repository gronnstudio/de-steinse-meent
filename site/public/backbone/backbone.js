/* GRØNN backbone — het script. Zet het in <head> (zonder defer): dan staan
   Weergave en Donker al goed vóór de eerste verf, en bouwt het de rest zodra
   de pagina er is. Elke site geeft vooraf één instelling mee:

   window.GRONN_BACKBONE = {
     site: "atlas",                 // welke van FAMILIE dit is
     taal: "nl",                    // "nl" of "en"
     dock: [ { naam, href, ico } ], // drie pagina's in de pil op de telefoon
     menu: [ { naam, href, ico } ], // alles, voor het uitgeklapte menu en de brede rij
     knop: { naam, href },          // de ene oranje knop
     zoek: "/zoeken/",              // waar / en ⌘K heen gaan (of een #veld)
     ga:   [ ["p", "Planten", "/planten/"] ], // G, dan een letter
   }

   Iconen: zie ICO hieronder, op naam. Alles wat dit script bouwt draagt
   gb-klassen uit backbone.css. */
(() => {
  const html = document.documentElement;
  const C = window.GRONN_BACKBONE || {};
  const EN = (C.taal || html.lang) === "en";
  const T = (nl, en) => (EN ? en : nl);

  // De familie. Het flapje links wijst naar de eerste die deze site niet is.
  const FAMILIE = [
    { id: "studio", naam: "GRØNN Studio", sub: T("Vijvers en tuinen", "Ponds and gardens"), href: "https://gronn.studio" },
    { id: "atlas", naam: "GRØNN Earth", sub: T("De tuinencyclopedie", "The garden encyclopedia"), href: "https://gronn-atlas.vercel.app", kort: "Earth", ico: "boek" },
    { id: "outdoor", naam: "GRØNN Outdoor", sub: T("Dichter bij de natuur", "Closer to nature"), href: "https://gronn-outdoor.vercel.app", kort: "Outdoor", ico: "tas" },
    { id: "meent", naam: "De Steinse Meent", sub: T("Voedselbos in Stein", "Food forest in Stein"), href: "https://de-steinse-meent-six.vercel.app", kort: "Meent", ico: "plant" },
  ];

  // ── Weergave: meteen, vóór de eerste verf ────────────────────────────
  const KEY = "gronn-weergave";
  const STANDAARD = { kleur: "auto", tekst: 0, beweging: false, contrast: false, onderstreep: false };
  const lees = () => { try { return { ...STANDAARD, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...STANDAARD }; } };
  const bewaar = (w) => { try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {} };
  const avond = () => { const u = new Date().getHours(); return u >= 19 || u < 7; };
  const pas = (w) => {
    const c = html.classList;
    c.toggle("gb-donker", w.kleur === "donker" || (w.kleur === "auto" && avond()));
    [1, 2, 3].forEach((n) => c.toggle("gb-tekst-" + n, Number(w.tekst) === n));
    c.toggle("gb-stil", !!w.beweging);
    c.toggle("gb-contrast", !!w.contrast);
    c.toggle("gb-onderstreep", !!w.onderstreep);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.contains("gb-donker") ? "#202020" : "#EFEEEA");
  };
  let w = lees();
  pas(w);
  setInterval(() => { if (w.kleur === "auto") pas(w); }, 60000);
  const stil = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── iconen (lijnwerk, 22 × 22) ───────────────────────────────────────
  const P = {
    home: "M3.5 10 11 3.5l7.5 6.5M5.5 8.5v10h11v-10M9 18.5v-5h4v5",
    schep: "M11 2.5v9M8 2.5h6M7 11.5h8v4a4 4 0 0 1-8 0z",
    druppel: "M11 3s6 6.4 6 10.5a6 6 0 0 1-12 0C5 9.4 11 3 11 3z",
    plant: "M11 19.5V10M11 13c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5zM11 10C11 6.5 8.5 4 5 4c0 3.5 2.5 6 6 6z",
    boek: "M4 4.5h5.5a2 2 0 0 1 1.5.7 2 2 0 0 1 1.5-.7H18v13h-5.5a1.5 1.5 0 0 0-1.5 1.5 1.5 1.5 0 0 0-1.5-1.5H4zM11 5.2V19",
    kalender: "M4 6h14v13H4zM4 10h14M8 3.5v4M14 3.5v4",
    info: "M11 19.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM11 10v5.5M11 6.8v.1",
    zoek: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15 15l4.5 4.5",
    persoon: "M11 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3.5 19.5c.8-3.5 3.8-5.5 7.5-5.5s6.7 2 7.5 5.5",
    tas: "M5 7.5h12l-1 12H6zM8 7.5V6a3 3 0 0 1 6 0v1.5",
    vraag: "M11 19.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM8.7 8.6a2.4 2.4 0 1 1 3.3 2.2c-.6.3-1 .8-1 1.5v.7M11 15.6v.1",
    toetsen: "M2 5h18v12H2zM6 9h.01M9.5 9h.01M13 9h.01M16.5 9h.01M7 13h8",
    pijl: "M4 11h14M13 6l5 5-5 5",
    omhoog: "M11 18V4M5 10l6-6 6 6",
    kruis: "M5 5l12 12M17 5 5 17",
  };
  const ico = (n, k = "") => `<svg class="${k}" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n] || P.info}"/></svg>`;
  const STIPPEN = '<svg class="gb-stippen" viewBox="0 0 22 22" aria-hidden="true" fill="currentColor"><circle cx="7" cy="7" r="2"/><circle cx="15" cy="7" r="2"/><circle cx="7" cy="15" r="2"/><circle cx="15" cy="15" r="2"/></svg>';
  // Weergave: het toegankelijkheidspoppetje in een cirkel (eigenaar, 22 nov 2026)
  const PALET = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7.6"/><circle cx="10" cy="6.2" r="1.15" fill="currentColor" stroke="none"/><path d="M6.4 8.3 10 9.1l3.6-.8M10 9.1v2.6m0 0-2 3.2m2-3.2 2 3.2"/></svg>';
  // De komeet: tien streepjes die oplopen in dekking, samen één staart.
  const KOMEET = '<span class="gb-komeet" aria-hidden="true"><svg width="100%" height="100%" preserveAspectRatio="none">' +
    Array.from({ length: 10 }, (_, i) => `<rect x="0" y="0" width="100%" height="100%" pathLength="1" stroke-opacity="${(((i + 1) / 10) ** 1.5 * .7).toFixed(3)}" stroke-dasharray="0 ${(i / 100).toFixed(2)} .01 ${(0.99 - i / 100).toFixed(2)}"/>`).join("") +
    "</svg></span>";

  const pad = location.pathname;
  // Huidige pagina: zelfde pad (of een pagina eronder). Een link naar een anker
  // op dezelfde pagina telt niet, anders lichten alle vakken tegelijk op.
  const huidig = (href) => {
    try {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin || u.hash) return false;
      const p = u.pathname.replace(/\/$/, "") || "/", nu = pad.replace(/\/$/, "") || "/";
      return p === nu || (p !== "/" && nu.startsWith(p + "/"));
    } catch { return false; }
  };
  const cur = (href) => (huidig(href) ? ' aria-current="page"' : "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ── het dock ─────────────────────────────────────────────────────────
  function bouwDock() {
    const dock = C.dock || [], menu = C.menu || dock, knop = C.knop;
    const anderen = C.familie === false ? [] : FAMILIE.filter((f) => f.id !== C.site);
    const pil = (r) => `<label><input type="radio" name="${r[0]}" value="${r[1]}"><span>${r[2]}</span></label>`;
    const weergave = `<form class="gb-weergave gb-tab-weergave" aria-label="${T("Weergave", "Display")}">
<fieldset class="gb-wg-groep"><legend class="gb-label">${T("Kleur", "Colour")}</legend><div class="gb-pil" style="--n:3">${[["kleur", "auto", "Auto"], ["kleur", "licht", T("Licht", "Light")], ["kleur", "donker", T("Donker", "Dark")]].map(pil).join("")}</div><p class="gb-wg-uitleg">${T("Auto: overdag licht, 's avonds donker (19:00 tot 07:00).", "Auto: light by day, dark in the evening (19:00 to 07:00).")}</p></fieldset>
<fieldset class="gb-wg-groep"><legend class="gb-label">${T("Tekstgrootte", "Text size")}</legend><div class="gb-pil" style="--n:4">${["100%", "115%", "130%", "150%"].map((t, i) => pil(["tekst", i, t])).join("")}</div></fieldset>
<div class="gb-schakelaars">${[["beweging", T("Minder beweging", "Reduce motion")], ["contrast", T("Meer contrast", "More contrast")], ["onderstreep", T("Links onderstrepen", "Underline links")]].map(([n, t]) => `<label class="gb-schakel"><span>${t}</span><input type="checkbox" role="switch" name="${n}"></label>`).join("")}</div>
<button type="button" class="gb-herstel gb-label">${T("Standaard herstellen", "Reset to default")}</button></form>`;

    const scherm = document.createElement("button");
    scherm.type = "button"; scherm.className = "gb-dock-scherm"; scherm.tabIndex = -1; scherm.setAttribute("aria-hidden", "true");
    const nav = document.createElement("nav");
    nav.className = "gb-dock"; nav.dataset.tab = "menu"; nav.setAttribute("aria-label", T("Hoofdmenu", "Main menu"));
    nav.innerHTML = `<div class="gb-vel" id="gb-vel" inert><div class="gb-vel-binnen"><div class="gb-vel-inhoud">
<div class="gb-vel-top">${C.logoTekst ? `<span class="gb-logo-tekst">${esc(C.logoTekst)}</span>` : `<img class="gb-logo-licht" src="${C.logoLicht || "/merk/woordmerk-primair-antraciet.svg"}" alt="GRØNN" width="80" height="16"><img class="gb-logo-donker" src="${C.logoDonker || "/merk/woordmerk-primair.svg"}" alt="GRØNN" width="80" height="16">`}<p class="gb-label"><span class="gb-tab-menu">Menu</span><span class="gb-tab-weergave">${T("Weergave", "Display")}</span></p></div>
<ul class="gb-menu-lijst gb-tab-menu">${menu.map((m) => `<li><a class="gb-menu-link" href="${m.href}"${cur(m.href)}>${ico(m.ico)}<span class="gb-menu-naam">${esc(m.naam)}</span></a></li>`).join("")}</ul>
${anderen.length ? `<p class="gb-label gb-tab-menu">${T("De familie", "The family")}</p><div class="gb-familie gb-tab-menu">${anderen.map((f) => `<a href="${f.href}">${f.naam}<span>${f.sub}</span></a>`).join("")}</div>` : ""}
${weergave}
<div class="gb-vel-voet">${knop ? `<a class="gb-knop gb-knop-oranje gb-tab-menu" href="${knop.href}">${esc(knop.naam)}</a>` : "<span></span>"}<button type="button" class="gb-rondknop gb-palet" aria-pressed="false" aria-label="${T("Weergave", "Display")}" title="${T("Weergave", "Display")}">${PALET}</button></div>
</div></div></div>
<ul class="gb-rij">
${(() => { const a = dock.slice(0, 3).map((m) => `<li class="gb-smal"><a class="gb-vak" href="${m.href}"${cur(m.href)}>${ico(m.ico)}<span class="gb-vak-naam">${esc(m.naam)}</span></a></li>`); if (C.spel) a.splice(1, 0, `<li class="gb-smal"><a class="gb-vak gb-spel" href="${C.spel.href}">${ico("plant")}<span class="gb-vak-naam">${esc(C.spel.naam)}</span></a></li>`); return a.join(""); })()}
${(() => { const a = menu.map((m) => `<li class="gb-breed"><a class="gb-vak" href="${m.href}"${cur(m.href)}>${ico(m.ico)}<span class="gb-vak-naam">${esc(m.naam)}</span></a></li>`); if (C.spel) a.splice(Math.ceil(a.length / 2), 0, `<li class="gb-breed"><a class="gb-vak gb-spel" href="${C.spel.href}">${ico("plant")}<span class="gb-vak-naam">${esc(C.spel.naam)}</span></a></li>`); return a.join(""); })()}
${knop ? `<li class="gb-breed"><a class="gb-vak gb-hulp" href="${knop.href}"><span class="gb-vak-naam">${esc(knop.naam)}</span></a></li>` : ""}
<li class="gb-smal"><button type="button" class="gb-vak gb-menu" aria-expanded="false" aria-controls="gb-vel">${STIPPEN}${ico("kruis", "gb-kruis")}<span class="gb-vak-naam">Menu</span></button></li>
<li class="gb-breed"><button type="button" class="gb-vak gb-weergaveknop" aria-expanded="false" aria-controls="gb-vel" title="${T("Weergave", "Display")}">${PALET}<span class="gb-vh">${T("Weergave", "Display")}</span></button></li>
<li><button type="button" class="gb-vak gb-omhoog" disabled>${ico("omhoog")}<svg class="gb-omhoog-ring" viewBox="0 0 64 48" preserveAspectRatio="none" aria-hidden="true"><rect x=".75" y=".75" width="62.5" height="46.5" rx="23.25" pathLength="1"/></svg><span class="gb-vh">${T("Naar boven", "Back to top")}</span></button></li>
</ul>${KOMEET}`;
    document.body.append(scherm, nav);

    const vel = nav.querySelector(".gb-vel"), menuKnop = nav.querySelector(".gb-menu");
    const breed = nav.querySelector(".gb-weergaveknop"), palet = nav.querySelector(".gb-palet"), omhoog = nav.querySelector(".gb-omhoog");
    const zet = (open, tab = "menu") => {
      nav.toggleAttribute("data-open", open);
      nav.dataset.tab = tab;
      html.classList.toggle("gb-dock-open", open);
      vel.inert = !open;
      menuKnop.setAttribute("aria-expanded", String(open));
      breed.setAttribute("aria-expanded", String(open && tab === "weergave"));
      palet.setAttribute("aria-pressed", String(tab === "weergave"));
    };
    menuKnop.addEventListener("click", () => zet(!nav.hasAttribute("data-open")));
    breed.addEventListener("click", () => zet(!(nav.hasAttribute("data-open") && nav.dataset.tab === "weergave"), "weergave"));
    palet.addEventListener("click", () => zet(true, nav.dataset.tab === "weergave" ? "menu" : "weergave"));
    scherm.addEventListener("click", () => zet(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.hasAttribute("data-open")) { zet(false); (menuKnop.offsetParent ? menuKnop : breed).focus(); } });
    const meet = () => { omhoog.disabled = scrollY < 48; };
    meet(); addEventListener("scroll", meet, { passive: true });
    omhoog.addEventListener("click", () => scrollTo({ top: 0, behavior: stil() ? "auto" : "smooth" }));

    const form = nav.querySelector(".gb-weergave");
    const toon = () => { form.kleur.value = w.kleur; form.tekst.value = String(w.tekst); ["beweging", "contrast", "onderstreep"].forEach((k) => { form[k].checked = !!w[k]; }); };
    toon();
    form.addEventListener("change", () => {
      w = { ...lees(), kleur: form.kleur.value, tekst: Number(form.tekst.value), beweging: form.beweging.checked, contrast: form.contrast.checked, onderstreep: form.onderstreep.checked };
      bewaar(w); pas(w);
    });
    form.querySelector(".gb-herstel").addEventListener("click", () => { w = { ...STANDAARD }; try { localStorage.removeItem(KEY); } catch {} toon(); pas(w); });
  }

  // ── flapjes en sneltoetsen ───────────────────────────────────────────
  function bouwFlapjes() {
    const ander = C.familie === false ? null : FAMILIE.find((f) => f.id !== C.site);
    if (ander) {
      const a = document.createElement("a");
      a.className = "gb-flap gb-flap-links"; a.href = ander.href;
      a.innerHTML = `${ico(ander.ico || "home")}<span class="gb-flap-tekst">${ander.kort || "Studio"}</span><span class="gb-vh">, ${ander.sub}</span>`;
      const nav = document.createElement("nav"); // in een landmark (axe: region)
      nav.setAttribute("aria-label", T("De familie", "The family"));
      nav.append(a); document.body.append(nav);
    }
    const toetsAan = () => lees().toetsen !== false; // WCAG 2.1.4: lettertoetsen moeten uit kunnen
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const GA = C.ga || [];
    const kbd = (t) => `<kbd class="gb-kbd">${t}</kbd>`;
    const rij = (t, k) => `<li><span>${esc(t)}</span><span class="gb-toetsen">${k}</span></li>`;
    const tab = document.createElement("button");
    tab.type = "button"; tab.className = "gb-flap gb-flap-rechts"; tab.setAttribute("aria-haspopup", "dialog");
    tab.innerHTML = `${ico("toetsen")}<span class="gb-flap-tekst">${T("Sneltoetsen", "Shortcuts")}</span>`;
    const doos = document.createElement("dialog");
    doos.className = "gb-paneel"; doos.setAttribute("aria-labelledby", "gb-paneel-titel");
    doos.innerHTML = `<div class="gb-paneel-binnen"><div class="gb-paneel-kop"><h2 id="gb-paneel-titel" class="gb-kop">${T("Sneltoetsen", "Keyboard shortcuts")}</h2><button type="button" class="gb-paneel-sluit" aria-label="${T("Sluiten", "Close")}">${ico("kruis")}</button></div>
<section><h3>${T("Overal", "Anywhere")}</h3><ul class="gb-toetslijst">${rij(T("Zoeken", "Search"), kbd(mac ? "⌘" : "Ctrl") + kbd("K"))}${rij(T("Zoeken, met één toets", "Search, one key"), kbd("/"))}${rij(T("Deze lijst", "This list"), kbd("?"))}${rij(T("Menu of venster sluiten", "Close a menu or window"), kbd("Esc"))}${rij(T("Volgende / vorige link", "Next / previous link"), kbd("Tab") + kbd("⇧ Tab"))}</ul></section>
${GA.length ? `<section><h3>${T("Ga naar (G, dan…)", "Go to (G, then…)")}</h3><ul class="gb-toetslijst">${GA.map(([t, n]) => rij(n, kbd("G") + kbd(t.toUpperCase()))).join("")}</ul></section>` : ""}
<label class="gb-schakel"><input type="checkbox" role="switch"><span>${T("Lettertoetsen aan", "Single-key shortcuts on")}</span></label></div>`;
    document.body.append(tab, doos);
    const schakel = doos.querySelector("input");
    const open = () => { schakel.checked = toetsAan(); doos.showModal(); };
    tab.addEventListener("click", open);
    doos.addEventListener("click", (e) => { if (e.target === doos || e.target.closest(".gb-paneel-sluit")) doos.close(); });
    schakel.addEventListener("change", () => bewaar({ ...lees(), toetsen: schakel.checked }));
    const zoek = () => {
      doos.close();
      const doel = C.zoek || "";
      const veld = doel.startsWith("#") ? document.querySelector(doel) : document.querySelector("main input[type=search]");
      if (veld) { veld.scrollIntoView({ block: "center", behavior: stil() ? "auto" : "smooth" }); veld.focus({ preventScroll: true }); }
      else if (doel) location.href = doel;
    };
    const typt = (t) => t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
    let g = 0;
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); zoek(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || typt(e.target) || !toetsAan()) return;
      if (document.querySelector("dialog[open]") && !doos.open) return;
      if (e.key === "?") { e.preventDefault(); doos.open ? doos.close() : open(); return; }
      if (e.key === "/") { e.preventDefault(); zoek(); return; }
      const k = e.key.toLowerCase();
      if (Date.now() - g < 1200) { const d = GA.find(([t]) => t === k); g = 0; if (d) { e.preventDefault(); location.href = d[2]; } return; }
      if (k === "g") g = Date.now();
    });
  }

  // ── mozaïek: <div class="gb-mozaiek-beeld" data-beelden="a.jpg b.jpg …"> ──
  function bouwMozaiek() {
    document.querySelectorAll(".gb-mozaiek-beeld[data-beelden]").forEach((el) => {
      const b = el.dataset.beelden.trim().split(/\s+/);
      const rij = (start) => { const r = b.slice(start).concat(b.slice(0, start)); const imgs = r.concat(r).map((s) => `<img src="${s}" alt="" loading="lazy" decoding="async">`).join(""); return `<div class="gb-mozaiek-rij"><div class="gb-mozaiek-band">${imgs}</div></div>`; };
      const derde = Math.max(1, Math.floor(b.length / 3));
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<div class="gb-mozaiek-vlak">${rij(0)}${rij(derde)}${rij(derde * 2)}</div>`;
    });
  }

  const start = () => { bouwMozaiek(); if (C.dock !== false) bouwDock(); bouwFlapjes(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
