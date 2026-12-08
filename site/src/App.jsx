import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { S, T, setTiles, toets, op, zend, OPDRACHTEN, GEDAAN, gehaald } from "./store.js";
import { PLEKKEN } from "./scene/plekken.js";
import { COLS, ROWS, TIERS, BUDGET, MIJLPALEN, ROLLEN, ZONES, zone } from "./data.js";

const World = lazy(() => import("./scene/World.jsx"));
const eur = (n) => "€ " + Math.round(n).toLocaleString("nl-NL");
const kanWebGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };

// ───────── scroll → station, voortgang, aanwijzer ─────────
function useRegie() {
  useEffect(() => {
    const html = document.documentElement;
    const stil = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    const tik = () => {
      S.still = stil() || location.search.includes("direct");
      document.body.classList.toggle("rijdt", S.station === 0);
      const secs = document.querySelectorAll("[data-station]");
      const mid = innerHeight * 0.5;
      secs.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          S.station = +el.dataset.station;
          const lang = el.dataset.lang === "1";
          // lange secties: voortgang over de hele hoogte min één scherm
          S.t = lang ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) : Math.min(1, Math.max(0, (mid - r.top) / r.height));
        }
      });
      if (secs[0] && secs[0].getBoundingClientRect().top > mid) { S.station = 0; S.t = 0; }
      raf = requestAnimationFrame(tik);
    };
    tik();
    const muis = (e) => { S.pointer = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; };
    addEventListener("pointermove", muis, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", muis); };
  }, []);
}

// Een element dat elke frame het jaar toont, zonder React-render.
function useJaar(fn) {
  useEffect(() => { let raf; const loop = () => { fn(S.year); raf = requestAnimationFrame(loop); }; loop(); return () => cancelAnimationFrame(raf); }, [fn]);
}


// ───────── spelen: kaart, melding, knoppen ─────────
function Kaart() {
  const [id, zetId] = useState(null);
  const knop = useRef();
  useEffect(() => op("kaart", (i) => { S.kaart = true; zetId(i); gehaald("kaart"); if (i === "welkom") gehaald("welkom"); }), []);
  const dicht = () => { S.kaart = false; zetId(null); };
  useEffect(() => {
    if (!id) return;
    knop.current?.focus();
    const esc = (e) => { if (e.key === "Escape" || (e.key === "Enter" && e.target === document.body)) { e.preventDefault(); dicht(); } };
    addEventListener("keydown", esc); return () => removeEventListener("keydown", esc);
  }, [id]);
  const p = PLEKKEN.find((x) => x.id === id);
  if (!p) return null;
  return (
    <div className="kaart-scherm" onClick={(e) => e.target === e.currentTarget && dicht()}>
      <div className="kaart" role="dialog" aria-modal="true" aria-labelledby="kaart-t">
        <p className="mono kaart-plek">{p.naam}</p>
        <h3 id="kaart-t">{p.kop}</h3>
        <p>{p.tekst}</p>
        <div className="kaart-knoppen">
          <a className="knop geel" href={p.link[1]} onClick={dicht}>{p.link[0]}</a>
          <button ref={knop} type="button" className="knop glas" onClick={dicht}>Verder rijden <kbd>Esc</kbd></button>
        </div>
      </div>
    </div>
  );
}

function Melding() {
  const [m, zetM] = useState(null);
  useEffect(() => {
    let tijd;
    const uit = op("opdracht", (id) => { zetM({ id, n: GEDAAN.size }); clearTimeout(tijd); tijd = setTimeout(() => zetM(null), 4200); });
    return () => { uit(); clearTimeout(tijd); };
  }, []);
  if (!m) return null;
  const [titel, tekst] = OPDRACHTEN[m.id];
  return (
    <div className="melding" role="status">
      <span className="melding-vink" aria-hidden="true">✓</span>
      <span><b>{titel}</b><em>{tekst}</em></span>
      <span className="mono">{m.n}/{Object.keys(OPDRACHTEN).length}</span>
    </div>
  );
}

function Pad() {
  const knop = (k, label, tekst) => (
    <button type="button" aria-label={label} className={"pad-" + k}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); toets[k] = true; }}
      onPointerUp={() => (toets[k] = false)} onPointerCancel={() => (toets[k] = false)} onContextMenu={(e) => e.preventDefault()}>{tekst}</button>
  );
  return (
    <div className="pad" aria-label="Rijknoppen">
      <div>{knop("arrowleft", "Links", "◀")}{knop("arrowright", "Rechts", "▶")}</div>
      <div>{knop("arrowdown", "Achteruit", "▼")}{knop("arrowup", "Gas", "▲")}</div>
    </div>
  );
}

function Opdrachten() {
  const [, tik] = useState(0);
  useEffect(() => op("opdracht", () => tik((n) => n + 1)), []);
  return (
    <details className="opdrachten">
      <summary className="mono">Opdrachten {GEDAAN.size}/{Object.keys(OPDRACHTEN).length}</summary>
      <ul>{Object.entries(OPDRACHTEN).map(([id, [t, d]]) => <li key={id} className={GEDAAN.has(id) ? "klaar" : ""}><b>{t}</b><span>{d}</span></li>)}</ul>
    </details>
  );
}

const HOOFDSTUKKEN = [
  [2026, "2026", "Een kaal grasveld.", "Twee keer per jaar maaien, verder gebeurt er niets. Nog niet."],
  [2027.85, "November 2027", "Honderden handen.", "Op de grote aanplantdag gaan 2.500 bomen, struiken en kruiden tegelijk de grond in. Jong en oud, naast elkaar."],
  [2029, "2029", "De eerste aardbeien.", "Bloemen, kruiden en bodembedekkers sluiten de grond. De bijen vinden het. De eerste schoolklas telt ze."],
  [2031, "2031", "Het eerste oogstfeest.", "Bessen en vroege appels. In de werkhoek werkt een vaste ploeg, ook mensen die elders geen plek vonden."],
  [2035, "2035", "Het dak sluit.", "De kronen raken elkaar. Onder de bomen wordt het koel, de bodem leeft en het onderhoud wordt minder."],
  [2039.4, "2040", "Een bos van Stein.", "Tonnen oogst per jaar, een leer- en doecentrum in de buitenlucht, en een plek waar iedereen mag zijn."],
];
function Hoofdstuk() {
  const ref = useRef();
  const fn = useMemo(() => (j) => {
    const el = ref.current; if (!el) return;
    let k = 0; HOOFDSTUKKEN.forEach((h, i) => { if (j >= h[0] - 0.02) k = i; });
    if (el.dataset.k !== String(k)) {
      el.dataset.k = k;
      const [, w, t, d] = HOOFDSTUKKEN[k];
      el.classList.remove("in"); void el.offsetWidth;
      el.querySelector(".h-w").textContent = w; el.querySelector(".h-t").textContent = t; el.querySelector(".h-d").textContent = d;
      el.classList.add("in");
    }
  }, []);
  useJaar(fn);
  return <div className="hoofdstuk in" ref={ref} aria-live="polite"><span className="mono h-w">2026</span><b className="h-t">Een kaal grasveld.</b><span className="h-d" /></div>;
}

function Hud() {
  const jaar = useRef(), fase = useRef(), balk = useRef(), hud = useRef();
  const fn = useMemo(() => (j) => {
    if (!jaar.current) return;
    hud.current.classList.toggle("weg", S.station !== 4);
    jaar.current.textContent = Math.floor(j + 0.001);
    const m = [...MIJLPALEN].reverse().find((x) => j >= x.j - 0.05);
    fase.current.textContent = j < 2027.8 ? "Open veld" : m ? m.t : "";
    balk.current.style.transform = `scaleX(${Math.min(1, Math.max(0, (j - 2026) / 14))})`;
  }, []);
  useJaar(fn);
  return (
    <div className="hud" ref={hud} aria-hidden="true">
      <span className="mono hud-l">Stein</span>
      <span className="hud-jaar" ref={jaar}>2040</span>
      <span className="mono hud-fase" ref={fase} />
      <span className="hud-lijn"><i ref={balk} /></span>
    </div>
  );
}

const LAGEN = [
  [2027.9, "Hoge bomen", "walnoot, tamme kastanje"],
  [2027.9, "Lage bomen", "appel, peer, pruim, kwee"],
  [2028.0, "Struiken", "zwarte bes, honingbes, hazelaar"],
  [2028.3, "Kruiden", "munt, citroenmelisse, smeerwortel"],
  [2028.4, "Bodembedekkers", "bosaardbei, daslook"],
  [2029.5, "Wortels", "aardpeer, mierikswortel"],
  [2031, "Klimmers", "druif, kiwibes, hop"],
];
function Lagen() {
  const ref = useRef();
  const fn = useMemo(() => (j) => { ref.current?.querySelectorAll("li").forEach((li, i) => li.classList.toggle("aan", j >= LAGEN[i][0])); }, []);
  useJaar(fn);
  return (
    <ol className="lagen" ref={ref}>
      {LAGEN.map(([, t, d], i) => <li key={t}><span className="mono">{String(i + 1).padStart(2, "0")}</span><b>{t}</b><em>{d}</em></li>)}
    </ol>
  );
}

function Tijdlijn() {
  const ref = useRef();
  const fn = useMemo(() => (j) => {
    const lis = ref.current?.querySelectorAll("li"); if (!lis) return;
    let act = 0; MIJLPALEN.forEach((m, i) => { if (j >= m.j - 0.05) act = i; });
    lis.forEach((li, i) => { li.classList.toggle("voorbij", i < act); li.classList.toggle("nu", i === act); });
  }, []);
  useJaar(fn);
  return (
    <ol className="tl" ref={ref} aria-label="Routekaart 2026 tot 2040">
      {MIJLPALEN.map((m) => <li key={m.t} className={m.v ? "visie" : ""}><span className="mono">{m.w}</span><h3>{m.t}</h3><p>{m.d}</p></li>)}
    </ol>
  );
}

// ───────── Meentmuur ─────────
const CELLEN = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) CELLEN.push({ i: r * COLS + c, c, r, z: zone(c, r) });
const VOLGORDE = CELLEN.slice().sort((a, b) => Math.hypot(a.c - 15, a.r - 5) - Math.hypot(b.c - 15, b.r - 5));
const tierVoor = (a) => TIERS.slice().reverse().find((T) => a >= T.amt) || TIERS[0];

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
      <div className="paneel muur-kies">
        <div className="tiers" role="radiogroup" aria-label="Kies je bijdrage">
          {TIERS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={bedrag === t.amt} className="tier" onClick={() => zetBedrag(t.amt)}>
              <span><b>{t.t}</b>{t.pop && <span className="tag">populair</span>}<em>{t.d}</em></span>
              <span className="amt">€ {t.amt}</span>
            </button>
          ))}
        </div>
        <label className="eigen"><span>Of kies zelf een bedrag</span><span className="eigen-veld">€<input type="number" min="10" step="5" inputMode="numeric" value={bedrag} onChange={(e) => zetBedrag(Math.max(10, Math.round(+e.target.value || 10)))} /></span></label>
        <div className="meter">
          <div className="mono meter-kop"><span>Doel fase 1</span><span><b>€ 0</b> van € 28.000</span></div>
          <div className="meter-balk"><i style={{ width: Math.min(100, bedrag / 280) + "%" }} /></div>
          <p className="fijn">De campagne loopt straks via Crowdfunding voor Natuur. Tot de lancering staat de teller op nul. Gestreept: wat jouw bijdrage zou toevoegen.</p>
        </div>
      </div>
      <div className="akte" aria-label={"Boomakte" + (naam ? " op naam van " + naam : "")}>
        <div className="akte-kop mono"><span>Boomakte · nr. {String(eerste.i + 1).padStart(4, "0")}</span><span>DSM 2027</span></div>
        <h3>{bedrag >= 1000 ? "Een eigen hoekje bos" : "Een " + T.t.toLowerCase()}</h3>
        <p className="akte-naam">op naam van <input type="text" placeholder="jouw naam" maxLength={32} value={naam} onChange={(e) => zetNaam(e.target.value)} aria-label="Naam op de boomakte" /></p>
        <dl>
          <div><dt>Soort</dt><dd>{T.soort}</dd></div>
          <div><dt>Plek</dt><dd>{ZONES[eerste.z].naam} · tegel {eerste.i + 1}{mijn.length > 1 ? " t/m " + (mijn[mijn.length - 1].i + 1) : ""}</dd></div>
          <div><dt>Geplant</dt><dd>Aanplantdag, november 2027</dd></div>
          <div><dt>In 2040</dt><dd>{T.winst}</dd></div>
        </dl>
        <p className="mono akte-jij"><i /> jij: {tegelTxt} · geel op de kaart</p>
        <a className="knop geel" href="#meedoen">Reserveer {eur(bedrag)}</a>
      </div>
    </div>
  );
}

// ───────── formulier ─────────
function Formulier() {
  const [stand, zetStand] = useState({ s: "rust" });
  const verstuur = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (f._honey.value) return;
    const data = Object.fromEntries(new FormData(f));
    zetStand({ s: "bezig" });
    try {
      const r = await fetch("https://formsubmit.co/ajax/hello@gronn.studio", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
      f.reset();
      zetStand({ s: "klaar" });
    } catch {
      const body = `Naam: ${data.naam}\nE-mail: ${data.email}\nIk wil: ${data.rol}`;
      zetStand({ s: "fout", mail: `mailto:hello@gronn.studio?subject=${encodeURIComponent("Aanmelding De Steinse Meent")}&body=${encodeURIComponent(body)}` });
    }
  };
  return (
    <form className="paneel form" onSubmit={verstuur} action="https://formsubmit.co/hello@gronn.studio" method="POST">
      <input type="hidden" name="_subject" value="Aanmelding De Steinse Meent" />
      <input type="hidden" name="_template" value="table" />
      <input type="text" name="_honey" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label>Naam<input type="text" name="naam" required autoComplete="name" /></label>
      <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
      <label>Ik wil<select name="rol">{ROLLEN.map((r) => <option key={r}>{r}</option>)}</select></label>
      <button className="knop geel" type="submit" disabled={stand.s === "bezig"}>Zet me op de lijst</button>
      <p className="mono fijn" aria-live="polite">
        {stand.s === "rust" && "We gebruiken je gegevens alleen om je over De Steinse Meent te mailen. Afmelden kan altijd."}
        {stand.s === "bezig" && "Versturen…"}
        {stand.s === "klaar" && "Bedankt! Je staat op de lijst. Je hoort van ons zodra de crowdfunding opent."}
        {stand.s === "fout" && <>Versturen lukte niet. <a href={stand.mail}>Stuur je aanmelding per mail</a>.</>}
      </p>
    </form>
  );
}

function Begroting() {
  const totaal = BUDGET.reduce((a, b) => a + b[1], 0);
  const [hl, zetHl] = useState(-1);
  return (
    <div className="paneel begroting">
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
  const [gl] = useState(kanWebGL);
  return (
    <>
      <div className="podium" aria-hidden="true">
        {gl ? <Suspense fallback={null}><World /></Suspense> : <div className="podium-plat" />}
      </div>
      <Hud />
      <Kaart />
      <Melding />

      <header className="top">
        <a className="merk" href="#top" aria-label="De Steinse Meent, naar boven"><span className="merk-stip" />De Steinse Meent</a>
        <div className="top-r">
          <span className="mono live"><span className="blink" />Crowdfunding start zomer 2027</span>
          <a href="#muur" className="knop geel klein">Plant mee</a>
        </div>
      </header>

      <main id="main">
        <section className="held" id="top" data-station="0" aria-label="De Meent als wereld: rij er zelf doorheen">
          <div className="held-tekst">
            <p className="mono boven">Stichting De Steinse Meent · Stein</p>
            <h1><span>Het groene hart</span> <span className="jaar">van Stein.</span></h1>
            <p className="lead">Een voedselbos waar jong en oud samenkomen, waar iedereen mee kan werken en waar je leert door te doen. Rij zelf rond.</p>
            <div className="knoppen">
              <a className="knop geel" href="#muur">Plant mee</a>
              <a className="knop glas" href="#straks">Kijk hoe het groeit</a>
            </div>
          </div>
          <p className="mono rij-hint"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> of WASD rijden · <kbd>⏎</kbd> bij een gele ring · scroll voor het verhaal</p>
          <Opdrachten />
          <Pad />
        </section>

        <div className="band" aria-hidden="true"><div className="band-spoor mono">
          {[0, 1].map((k) => <span key={k}>wie bijdraagt deelt mee ✺ 280 tegels · € 28.000 ✺ 7 lagen eetbaar bos ✺ open voor iedereen ✺ stein 2040 ✺&nbsp;</span>)}
        </div></div>

        <section className="sec lang" id="straks" data-station="1" data-lang="1">
          <div className="plak">
            <div className="paneel kop-paneel">
              <span className="mono idx">01</span>
              <h2>Van leeg veld<br /><span className="grad">naar levend bos.</span></h2>
              <p className="sub">Scroll en kijk veertien jaar vooruit. In november 2027 gaat alles tegelijk de grond in; daarna komt er elk jaar een laag bij.</p>
              <Lagen />
            </div>
            <Hoofdstuk />
          </div>
        </section>

        <section className="sec brief-sec" id="brief" data-station="2">
          <article className="brief">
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

        <section className="sec" id="muur" data-station="3">
          <div className="sec-kop">
            <span className="mono idx">02</span>
            <h2>Claim jouw stukje<br /><span className="grad">van de toekomst.</span></h2>
            <p className="sub">Het bos is verdeeld in 280 tegels van <b>€ 100</b>. Samen is dat € 28.000, precies wat de eerste fase kost. Kies je bijdrage en zie op de kaart welke plek jij laat groeien.</p>
            <ul className="zones mono">{Object.values(ZONES).map((z) => <li key={z.naam}><i style={{ background: z.kleur }} />{z.naam}</li>)}</ul>
          </div>
          <Muur />
        </section>

        <section className="sec lang" id="tijdlijn" data-station="4" data-lang="1">
          <div className="plak">
            <div className="paneel kop-paneel tl-paneel">
              <span className="mono idx">03</span>
              <h2>De routekaart.<br /><span className="grad">Stap voor stap.</span></h2>
              <p className="sub">Alle plannen op een rij, van het eerste gesprek tot een bos van Stein. Scroll door de jaren; gestippeld is vooruitblik.</p>
              <Tijdlijn />
            </div>
          </div>
        </section>

        <section className="sec" id="geld" data-station="5">
          <div className="sec-kop">
            <span className="mono idx">04</span>
            <h2>Elke euro<br /><span className="grad">zichtbaar.</span></h2>
            <p className="sub">Startinvestering fase 1, exclusief grond. Een stichting zonder winstoogmerk, met een openbaar jaarverslag.</p>
          </div>
          <div className="tellers">
            <Teller tot={150} label="soorten planten en bomen" />
            <Teller tot={5000} label="kg oogst per jaar, voor de buurt" />
            <Teller tot={15} label="schoolbezoeken per jaar" />
            <Teller tot={40} label="ton CO₂ vastgelegd" />
          </div>
          <p className="mono fijn">Doelen en schattingen voor 2040, geen garanties.</p>
          <Begroting />
          <div className="vertrouwen">
            <div className="paneel"><h3>Stichting</h3><p>Stichting De Steinse Meent (in oprichting). ANBI-status wordt aangevraagd.</p></div>
            <div className="paneel"><h3>Open boek</h3><p>Ieder jaar een openbaar verslag met wat er is geplant, geoogst en uitgegeven.</p></div>
            <div className="paneel"><h3>Samen met Stein</h3><p>In gesprek met de gemeente over locatie, beleid en een rol als partner.</p></div>
          </div>
        </section>

        <section className="sec meedoen" id="meedoen" data-station="6">
          <div className="sec-kop midden">
            <span className="mono idx">05</span>
            <h2>Wees erbij vanaf<br /><span className="grad">de eerste boom.</span></h2>
            <p className="sub">Laat je gegevens achter. Je krijgt als eerste de link als de crowdfunding opent, en een uitnodiging voor de aanplantdag.</p>
          </div>
          <Formulier />
        </section>
      </main>

      <footer className="voet">
        <p className="voet-merk">De Steinse Meent</p>
        <p className="mono">Stichting De Steinse Meent (i.o.) · Stein, Zuid-Limburg</p>
        <p className="mono">Initiatief van Nick Peters · <a href="mailto:hello@gronn.studio">hello@gronn.studio</a> · 06&nbsp;181&nbsp;180&nbsp;14</p>
      </footer>
    </>
  );
}
