import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { S, setTiles } from "./store.js";
import { COLS, ROWS, TIERS, BUDGET, MIJLPALEN, ROLLEN, ZONES, zone } from "./data.js";
import Vernieuw from "./Vernieuw.jsx";

const Scene = lazy(() => import("./scene/Scene.jsx"));
const eur = (n) => "€ " + Math.round(n).toLocaleString("nl-NL");
const kanWebGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };

// Welke sectie in beeld is: de bovenkant voorbij een derde van het scherm, zoals bij bee.
function useRegie() {
  useEffect(() => {
    const html = document.documentElement;
    let raf;
    const tik = () => {
      S.still = html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches || location.search.includes("direct");
      let nu = "top";
      document.querySelectorAll("[data-sectie]").forEach((el) => { if (el.getBoundingClientRect().top <= innerHeight / 3) nu = el.dataset.sectie; });
      S.sectie = nu;
      document.body.dataset.sectie = nu;
      // de gekozen tegel op de plattegrond (Meentmuur), in schermpixels
      const t = document.querySelector(".plattegrond i.mijn");
      const r = t && t.getBoundingClientRect();
      S.tegel = r && r.bottom > 0 && r.top < innerHeight ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null;
      // voortgang door de routekaart, 0..1
      const rk = document.getElementById("tijdlijn")?.getBoundingClientRect();
      S.route = rk ? Math.min(1, Math.max(0, (innerHeight / 3 - rk.top) / Math.max(1, rk.height - innerHeight * 0.66))) : 0;
      // de stengel langs de routekaart groeit mee met scrollen
      const ol = document.querySelector(".route");
      if (ol) { const ro = ol.getBoundingClientRect(); ol.style.setProperty("--groei", Math.min(1, Math.max(0, (innerHeight * 0.65 - ro.top) / ro.height)).toFixed(3)); }
      const voet = document.querySelector(".voet");
      S.voet = !!voet && voet.getBoundingClientRect().top < innerHeight * 0.9;
      raf = requestAnimationFrame(tik);
    };
    tik();
    const muis = (e) => { S.pointer = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; };
    addEventListener("pointermove", muis, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", muis); };
  }, []);
}

// Tekst die oprijst als hij in beeld komt.
function useOprijzen() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.15 });
    document.querySelectorAll(".rijs").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

// Een grote kop die regel voor regel van onder een rand omhoog schuift.
function Regels({ regels }) {
  return regels.map((r, i) => <span key={i} className="regel" style={{ "--i": i }}><span>{r}</span></span>);
}

function Kop({ nr, label, regels }) {
  return (
    <header className="kop rijs">
      <p className="mono kop-label"><span>{nr}</span>{label}</p>
      <h2><Regels regels={regels} /></h2>
    </header>
  );
}

const PIJLERS = [
  ["Jong en oud", "Opa Jan weet hoe je een hoogstam snoeit, Mila telt de bijen. Onder dezelfde walnoot komen de generaties samen, en leren ze van elkaar."],
  ["Leer- en doecentrum", "Buitenles voor scholen, snoeicursussen, zaden oogsten, compost maken. Geen lokaal maar een bos: hier leer je samenwerken met de natuur in plaats van ertegen."],
  ["Groen werk", "Mensen met een afstand tot de arbeidsmarkt werken mee aan het bos, met een vaste plek, collega's en werk dat je ziet groeien. Samen met een zorgpartner, vanaf 2031."],
  ["Iedereen welkom", "Welkom · Wilkóm · Welcome · Bienvenue · Willkommen · Hoş geldiniz · أهلاً. Je hoeft niets te kunnen of te betalen om binnen te lopen, te plukken of mee te helpen."],
];

const LAGEN = [
  ["Hoge bomen", "walnoot, tamme kastanje"], ["Lage bomen", "appel, peer, pruim, kwee"], ["Struiken", "zwarte bes, honingbes, hazelaar"],
  ["Kruiden", "munt, citroenmelisse, smeerwortel"], ["Bodembedekkers", "bosaardbei, daslook"], ["Wortels", "aardpeer, mierikswortel"], ["Klimmers", "druif, kiwibes, hop"],
];

// ───────── Meentmuur: kies een bijdrage, zie je tegels op de plattegrond ─────────
const CELLEN = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) CELLEN.push({ i: r * COLS + c, c, r, z: zone(c, r) });
const VOLGORDE = CELLEN.slice().sort((a, b) => Math.hypot(a.c - 15, a.r - 5) - Math.hypot(b.c - 15, b.r - 5));
const tierVoor = (a) => TIERS.slice().reverse().find((T) => a >= T.amt) || TIERS[0];

function Plattegrond({ mijn }) {
  const set = useMemo(() => new Set(mijn.map((c) => c.i)), [mijn]);
  return (
    <div className="plattegrond" role="img" aria-label={`Plattegrond van 280 tegels, ${mijn.length} gekozen`}>
      {CELLEN.map((c) => <i key={c.i} className={set.has(c.i) ? "mijn" : ""} style={{ "--z": ZONES[c.z].kleur }} />)}
    </div>
  );
}

function Muur() {
  const [bedrag, zetBedrag] = useState(100);
  const [naam, zetNaam] = useState("");
  const T = tierVoor(bedrag);
  const mijn = useMemo(() => {
    const n = Math.max(1, Math.round(bedrag / 100));
    const pool = T.zone === "zb" ? CELLEN.filter((c) => c.z === "zb") : VOLGORDE.filter((c) => c.z === "zc");
    return pool.slice(0, Math.min(n, pool.length));
  }, [bedrag, T.zone]);
  useEffect(() => { setTiles(mijn.map((c) => c.i)); }, [mijn]);
  const tegels = bedrag / 100;
  const tegelTxt = tegels < 1 ? (tegels <= 0.25 ? "¼" : "½") + " tegel" : (Math.round(tegels * 10) / 10).toString().replace(".", ",") + (Math.round(tegels) === 1 ? " tegel" : " tegels");
  const eerste = mijn[0];
  return (
    <div className="muur">
      <div className="muur-kaart rijs">
        <Plattegrond mijn={mijn} />
        <ul className="zones mono">{Object.values(ZONES).map((z) => <li key={z.naam}><i style={{ background: z.kleur }} />{z.naam}</li>)}<li><i className="jij" />Jouw {tegelTxt}</li></ul>
        <p className="fijn">{COLS * ROWS} tegels van € 100 = € {(COLS * ROWS * 100).toLocaleString("nl-NL")}, het doel van fase 1. Met kleinere bedragen delen meer mensen een tegel.</p>
      </div>
      <div className="muur-kies rijs">
        <div className="tiers" role="radiogroup" aria-label="Kies je bijdrage">
          {TIERS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={bedrag === t.amt} className="tier" onClick={() => zetBedrag(t.amt)}>
              <span><b>{t.t}</b>{t.pop && <span className="tag">populair</span>}<em>{t.d}</em></span>
              <span className="amt">€ {t.amt}</span>
            </button>
          ))}
        </div>
        <label className="eigen"><span>Of kies zelf een bedrag</span><span className="eigen-veld">€<input type="number" min="10" step="5" inputMode="numeric" value={bedrag} onChange={(e) => zetBedrag(Math.max(10, Math.round(+e.target.value || 10)))} /></span></label>
      </div>
      <div className="akte rijs" aria-label={"Boomakte" + (naam ? " op naam van " + naam : "")}>
        <div className="akte-kop mono"><span>Boomakte · nr. {String(eerste.i + 1).padStart(4, "0")}</span><span>DSM 2027</span></div>
        <h3>{bedrag >= 1000 ? "Een eigen hoekje bos" : "Een " + T.t.toLowerCase()}</h3>
        <p className="akte-naam">op naam van <input type="text" placeholder="jouw naam" maxLength={32} value={naam} onChange={(e) => zetNaam(e.target.value)} aria-label="Naam op de boomakte" /></p>
        <dl>
          <div><dt>Soort</dt><dd>{T.soort}</dd></div>
          <div><dt>Plek</dt><dd>{ZONES[eerste.z].naam} · {mijn.length > 1 ? `${mijn.length} tegels rond nr. ${eerste.i + 1}` : `tegel nr. ${eerste.i + 1}`}</dd></div>
          <div><dt>Geplant</dt><dd>Aanplantdag, november 2027</dd></div>
          <div><dt>In 2040</dt><dd>{T.winst}</dd></div>
        </dl>
        <a className="knop geel" href="#meedoen">Reserveer {eur(bedrag)}</a>
      </div>
      <div className="meter rijs">
        <div className="mono meter-kop"><span>Doel fase 1</span><span><b>€ 0</b> van € 28.000</span></div>
        <div className="meter-balk"><i style={{ width: Math.min(100, bedrag / 280) + "%" }} /></div>
        <p className="fijn">De campagne loopt straks via Crowdfunding voor Natuur. Tot de lancering staat de teller op nul. Gestreept: wat jouw bijdrage zou toevoegen.</p>
      </div>
    </div>
  );
}

// ───────── formulier ─────────
function Formulier() {
  const [stand, zetStand] = useState({ s: typeof location !== "undefined" && location.search.includes("aangemeld") ? "klaar" : "rust" });
  const verstuur = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (f._honey.value) return;
    const data = Object.fromEntries(new FormData(f));
    zetStand({ s: "bezig" });
    // Na 8 seconden zonder antwoord stoppen we en versturen we gewoon (anders blijft
    // "Versturen…" eindeloos staan als FormSubmit niet antwoordt).
    const stop = new AbortController();
    const klok = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch("https://formsubmit.co/ajax/hello@gronn.studio", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      clearTimeout(klok);
      if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
      f.reset();
      zetStand({ s: "klaar" });
    } catch (fout) {
      // Lukt het via de achtergrond niet (bv. formulier nog niet geactiveerd of verzoek
      // geblokkeerd), dan gewoon als normaal formulier versturen. FormSubmit stuurt je
      // daarna terug naar deze pagina (_next).
      clearTimeout(klok);
      console.warn("Aanmelden via fetch mislukt, val terug op gewoon versturen:", fout);
      f.submit();
    }
  };
  return (
    <form className="form rijs" onSubmit={verstuur} action="https://formsubmit.co/hello@gronn.studio" method="POST">
      <input type="hidden" name="_subject" value="Aanmelding De Steinse Meent" />
      <input type="hidden" name="_template" value="table" />
      <input type="hidden" name="_next" value="https://desteinsemeent.nl/?aangemeld#meedoen" />
      <input type="text" name="_honey" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label>Naam<input type="text" name="naam" required autoComplete="name" placeholder="Bijv. Sanne de Vries" /></label>
      <label>E-mail<input name="email" type="email" required autoComplete="email" placeholder="naam@voorbeeld.nl" /></label>
      <label>Ik wil<select name="rol" required defaultValue=""><option value="" disabled>Kies wat je wilt doen</option>{ROLLEN.map((r) => <option key={r}>{r}</option>)}</select></label>
      <button className="knop geel" type="submit" disabled={stand.s === "bezig"}>Zet me op de lijst</button>
      <p className="fijn" aria-live="polite">
        {stand.s === "rust" && "We gebruiken je gegevens alleen om je over De Steinse Meent te mailen. Afmelden kan altijd."}
        {stand.s === "bezig" && "Versturen…"}
        {stand.s === "klaar" && "Bedankt! Je staat op de lijst. Je hoort van ons zodra de crowdfunding opent."}
      </p>
    </form>
  );
}

function Begroting() {
  const totaal = BUDGET.reduce((a, b) => a + b[1], 0);
  const [hl, zetHl] = useState(-1);
  return (
    <div className="begroting rijs">
      <div className="b-balk">{BUDGET.map(([n, v, c], i) => <div key={n} style={{ flex: v, background: c }} title={`${n}: ${eur(v)}`} onPointerEnter={() => zetHl(i)} onPointerLeave={() => zetHl(-1)} />)}</div>
      <ul className="b-legenda">
        {BUDGET.map(([n, v, c], i) => <li key={n} className={hl === i ? "hl" : ""}><span><i style={{ background: c }} />{n}</span><b>{eur(v)}</b></li>)}
        <li className="b-tot"><span><b>Totaal</b> · {Math.round(9000 / totaal * 100)}% gaat direct de grond in</span><b>{eur(totaal)}</b></li>
      </ul>
    </div>
  );
}

function Teller({ tot, label }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      if (S.still) { el.textContent = tot.toLocaleString("nl-NL"); return; }
      const s = performance.now();
      const stap = (n) => { const k = Math.min(1, (n - s) / 1600); el.textContent = Math.round(tot * (1 - Math.pow(1 - k, 3))).toLocaleString("nl-NL"); if (k < 1) requestAnimationFrame(stap); };
      requestAnimationFrame(stap);
    }, { threshold: 0.3 });
    io.observe(el); return () => io.disconnect();
  }, [tot]);
  return <div className="teller"><b ref={ref}>0</b><span>{label}</span></div>;
}

export default function App() {
  useRegie();
  useOprijzen();
  const [gl] = useState(kanWebGL);
  return (
    <>
      <Vernieuw />
      <div className="gloed" aria-hidden="true"><i /><i /><i /></div>
      <div className="bladerdak" aria-hidden="true"><img className="kruin l" src="/blad/boomkruin.webp" alt="" /><img className="kruin r" src="/blad/boomkruin.webp" alt="" /></div>
      <div className="podium" aria-hidden="true">{gl && <Suspense fallback={null}><Scene /></Suspense>}</div>

      <main id="main">
        <section className="held" id="top" data-sectie="top">
          <p className="mono boven rijs">Stichting De Steinse Meent · Stein, Zuid-Limburg</p>
          <h1 className="rijs"><Regels regels={["Het groene", "hart van", <span className="grad">Stein.</span>]} /></h1>
          <div className="held-onder rijs">
            <p className="lead">Een voedselbos waar jong en oud samenkomen, waar iedereen mee kan werken en waar je leert door te doen, samen met de natuur.</p>
            <div className="knoppen">
              <a className="knop geel" href="#muur">Plant mee</a>
              <a className="knop rand" href="#tijdlijn">Bekijk de routekaart</a>
            </div>
          </div>
          <p className="mono scroll-hint" aria-hidden="true">Scroll</p>
        </section>

        <div className="band" aria-hidden="true"><div className="band-spoor">
          {[0, 1].map((k) => <span key={k}>wie bijdraagt deelt mee ✺ 280 tegels ✺ 7 lagen eetbaar bos ✺ open voor iedereen ✺ stein 2040 ✺&nbsp;</span>)}
        </div></div>

        <section className="sec" id="verhaal" data-sectie="verhaal">
          <Kop nr="01" label="Waarom" regels={["Het natuurlijke", "epicentrum", <span className="grad">van Stein.</span>]} />
          <p className="intro rijs">Een kaal grasveld wordt een bos dat eten geeft, mensen samenbrengt en werk biedt. Van iedereen, voor iedereen.</p>
          <ol className="pijlers">
            {PIJLERS.map(([t, d], i) => <li key={t} className="rijs"><span className="mono">{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
          <div className="lagen rijs">
            <p className="mono">Zeven lagen eetbaar bos</p>
            <ol>{LAGEN.map(([t, d]) => <li key={t}><b>{t}</b><em>{d}</em></li>)}</ol>
          </div>
        </section>

        <section className="sec brief-sec" id="brief" data-sectie="brief">
          <article className="brief rijs">
            <p className="mono">Bericht uit de toekomst · 14 september 2040</p>
            <h2>“Ik ben zo oud als het bos.”</h2>
            <p>Hoi! Ik ben Mila en ik ben twaalf. Mijn ouders zeggen dat hier vroeger alleen gras stond. Dat kan ik me echt niet voorstellen.</p>
            <p>Vandaag is het oogstfeest. We plukken kweeperen en mispels. Opa Jan wijst steeds naar de walnoot bij de ingang: die heb ik in 2027 geplant, toen was hij zo groot als jij. Nu kan je er met z'n vieren onder zitten.</p>
            <p>Op woensdag hebben we buitenles in het leerbos. Ik weet welke bessen je mag eten en welke niet, en hoeveel soorten wilde bijen er in Stein zijn. Die hebben we zelf geteld.</p>
            <p>Bedankt aan iedereen die toen een boom kocht. Ik eet er elke zomer van.</p>
            <p className="sig">Mila, Stein</p>
            <p className="mono fijn">Een denkbeeldige brief: zo kan het worden.</p>
          </article>
        </section>

        <section className="sec" id="muur" data-sectie="muur">
          <Kop nr="02" label="De Meentmuur · crowdfunding" regels={["Claim jouw stukje", <span className="grad">van de toekomst.</span>]} />
          <p className="intro rijs">Het bos is verdeeld in 280 tegels van <b>€ 100</b>. Samen is dat € 28.000, precies wat de eerste fase kost. Kies je bijdrage en zie welke plek jij laat groeien.</p>
          <Muur />
        </section>

        <section className="sec" id="tijdlijn" data-sectie="tijdlijn">
          <Kop nr="03" label="Routekaart" regels={["Van gesprek", <span className="grad">naar bos.</span>]} />
          <p className="intro rijs">Alle plannen op een rij, van het eerste gesprek tot een bos van Stein. Gestippeld is vooruitblik.</p>
          <ol className="route">
            {MIJLPALEN.map((m, i) => (
              <li key={m.t} className={"rijs" + (m.v ? " visie" : "") + (i === 0 ? " nu" : "")}>
                <span className="mono">{m.w}</span><h3>{m.t}</h3><p>{m.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="sec" id="geld" data-sectie="geld">
          <Kop nr="04" label="Open boek" regels={["Elke euro", <span className="grad">zichtbaar.</span>]} />
          <p className="intro rijs">Startinvestering fase 1, exclusief grond. Een stichting zonder winstoogmerk, met een openbaar jaarverslag.</p>
          <div className="tellers rijs">
            <Teller tot={150} label="soorten planten en bomen" />
            <Teller tot={5000} label="kg oogst per jaar, voor de buurt" />
            <Teller tot={15} label="schoolbezoeken per jaar" />
            <Teller tot={40} label="ton CO₂ vastgelegd" />
          </div>
          <p className="fijn">Doelen en schattingen voor 2040, geen garanties.</p>
          <Begroting />
          <div className="vertrouwen">
            <div className="rijs"><h3>Stichting</h3><p>Stichting De Steinse Meent (in oprichting). ANBI-status wordt aangevraagd.</p></div>
            <div className="rijs"><h3>Open boek</h3><p>Ieder jaar een openbaar verslag met wat er is geplant, geoogst en uitgegeven.</p></div>
            <div className="rijs"><h3>Samen met Stein</h3><p>In gesprek met de gemeente over locatie, beleid en een rol als partner.</p></div>
          </div>
        </section>

        <section className="sec" id="meedoen" data-sectie="meedoen">
          <Kop nr="05" label="Doe mee" regels={["Wees erbij vanaf", <span className="grad">de eerste boom.</span>]} />
          <div className="meedoen">
            <div>
              <p className="intro rijs">Laat je gegevens achter. Je krijgt als eerste de link als de crowdfunding opent, en een uitnodiging voor de aanplantdag.</p>
              <dl className="contact rijs">
                <div><dt className="mono">Telefoon</dt><dd><a href="tel:+31618118014">06 181 180 14</a></dd></div>
                <div><dt className="mono">Initiatief</dt><dd>Nick Peters</dd></div>
                <div><dt className="mono">Plek</dt><dd>Stein, Zuid-Limburg</dd></div>
              </dl>
            </div>
            <Formulier />
          </div>
        </section>
      </main>

      <footer className="voet">
        <p className="voet-merk rijs"><Regels regels={["De Steinse Meent"]} /></p>
        <p className="mono">Stichting De Steinse Meent (i.o.) · Stein, Zuid-Limburg</p>
        <p className="mono">Initiatief van Nick Peters, GRØNN Studio · <a href="mailto:hello@gronn.studio">hello@gronn.studio</a></p>
        <p className="mono fijn">3D-modellen en licht: <a href="https://polyhaven.com" rel="noopener">Poly Haven</a> (CC0)</p>
      </footer>
    </>
  );
}
