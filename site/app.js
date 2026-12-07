// De Steinse Meent · Stein 2040
(() => {
const $ = (s) => document.querySelector(s);
const html = document.documentElement;
const still = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const nl = (n) => Math.round(n).toLocaleString("nl-NL");
const eur = (n) => "€ " + Math.round(n).toLocaleString("nl-NL");
let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

// ================= TOPBALK =================
const kop = $(".kop");
if (kop) addEventListener("scroll", () => kop.classList.toggle("scrolled", scrollY > 8), { passive: true });

// ================= VOOR / NA =================
const cmp = $("#compare"), cr = $("#cmpRange");
if (cr) cr.addEventListener("input", () => cmp.style.setProperty("--pos", cr.value + "%"));

// ================= MEENTMUUR =================
if ($("#grid")) {
const TIERS = [
  { id: "zaad", amt: 25, ic: "🌱", t: "Zaadje", d: "Een bodembedekker of kruid. Samen met drie anderen vul je een tegel.", soort: "Bosaardbei en daslook", zone: "B", winst: "een tapijt van bosaardbeien", tree: .25 },
  { id: "struik", amt: 50, ic: "🫐", t: "Bessenstruik", d: "Een struik vol bessen op ooghoogte. Een halve tegel.", soort: "Zwarte bes of honingbes", zone: "B", winst: "± 4 kg bessen per jaar", tree: .45 },
  { id: "boom", amt: 100, ic: "🍎", t: "Fruitboom", d: "Een hoogstam fruitboom. Eén hele tegel.", soort: "Hoogstam appel of peer", zone: "C", winst: "± 40 kg fruit per jaar", tree: .75, pop: true },
  { id: "noot", amt: 250, ic: "🌰", t: "Notenboom", d: "Een walnoot of tamme kastanje: de reuzen van het bos.", soort: "Walnoot of tamme kastanje", zone: "C", winst: "± 25 kg noten en schaduw voor 4", tree: 1 },
  { id: "partner", amt: 1000, ic: "✺", t: "Meentpartner", d: "Tien tegels. Voor bedrijven, families en clubs. Met naambordje bij de entree.", soort: "Een gilde van boom, struiken en kruiden", zone: "C", winst: "een eigen hoekje bos", tree: 1 },
];
const COLS = 28, ROWS = 10, grid = $("#grid"), cells = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  let z = "zc";
  if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) z = "zd";
  else if (c < 7 && r < 4) z = "za";
  else if (c < 7) z = "zb";
  else if (c > 23 && r > 6) z = "ze";
  const i = document.createElement("i"); i.className = z; grid.appendChild(i); cells.push({ el: i, z, n: r * COLS + c + 1 });
}
const zoneName = { za: "Entree", zb: "Leerbos", zc: "Voedselbos", zd: "Windsingel", ze: "Werkhoek" };
const order = cells.slice().sort((a, b) => Math.hypot((a.n - 1) % COLS - 15, Math.floor((a.n - 1) / COLS) - 5) - Math.hypot((b.n - 1) % COLS - 15, Math.floor((b.n - 1) / COLS) - 5));
const tiersEl = $("#tiers"), custom = $("#customAmt");
TIERS.forEach((T) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "tier lg"; b.setAttribute("role", "radio"); b.dataset.id = T.id;
  b.innerHTML = `<span class="ic" aria-hidden="true">${T.ic}</span><span><h3>${T.t}${T.pop ? '<span class="tag">populair</span>' : ""}</h3><p>${T.d}</p></span><span class="amt">€ ${T.amt}</span>`;
  b.addEventListener("click", () => choose(T.amt));
  tiersEl.appendChild(b);
});
function tierFor(a) { return TIERS.slice().reverse().find((T) => a >= T.amt) || TIERS[0]; }
function choose(amount) {
  amount = Math.max(10, Math.round(+amount || 0));
  custom.value = amount;
  const T = tierFor(amount);
  [...tiersEl.children].forEach((b) => b.setAttribute("aria-checked", b.dataset.id === T.id && TIERS.find(x => x.id === T.id).amt === amount ? "true" : "false"));
  const n = Math.max(1, Math.round(amount / 100));
  const want = T.zone === "B" ? cells.filter((c) => c.z === "zb") : order.filter((c) => c.z === "zc");
  cells.forEach((c) => c.el.classList.remove("mine"));
  const mine = want.slice(0, Math.min(n, want.length));
  mine.forEach((c, k) => { c.el.style.animationDelay = (k * 40) + "ms"; c.el.classList.add("mine"); });
  const tiles = amount / 100;
  $("#wallTxt").textContent = "jij: " + (tiles < 1 ? (tiles <= .25 ? "¼" : "½") + " tegel" : (Math.round(tiles * 10) / 10).toString().replace(".", ",") + (Math.round(tiles) === 1 ? " tegel" : " tegels"));
  $("#meterGhost").style.width = Math.min(100, amount / 280) + "%";
  const first = mine[0];
  $("#dNr").textContent = String(first.n).padStart(4, "0");
  $("#dTitle").textContent = amount >= 1000 ? "Een eigen hoekje bos" : "Een " + T.t.toLowerCase();
  $("#dSoort").textContent = T.soort;
  $("#dPlek").textContent = `${zoneName[first.z]} · tegel ${first.n}${mine.length > 1 ? " t/m " + mine[mine.length - 1].n : ""}`;
  $("#dWinst").textContent = T.winst;
  $("#deedCta").textContent = `Reserveer ${eur(amount)}`;
  deedTree(T.tree, T.id);
  const sel = $("#rolSel"); if (sel) sel.selectedIndex = 0;
}
custom.addEventListener("input", () => choose(custom.value));
$("#dName").addEventListener("input", (e) => { $("#deed").setAttribute("aria-label", "Boomakte op naam van " + e.target.value); });

// mini-boom op de akte
const dc = $("#deedTree"), dx = dc.getContext("2d");
function deedTree(size, id) {
  const S = 400; dx.clearRect(0, 0, S, S);
  dx.fillStyle = "#e9e1cc"; dx.beginPath(); dx.arc(S / 2, S / 2, S * .46, 0, 6.3); dx.fill();
  dx.fillStyle = "#cfc4a6"; dx.fillRect(S * .1, S * .78, S * .8, 4);
  seed = id.length * 31;
  if (size < .5) { // laag: struik of kruiden
    for (let i = 0; i < (size < .3 ? 9 : 5); i++) { const x = S * (.28 + rnd() * .44), r = S * (size < .3 ? .05 : .09); bl(x, S * .76 - r * .6, r, "#4f8a3f"); if (rnd() < .7) { dx.fillStyle = size < .3 ? "#d9343a" : "#3a2a6e"; dx.beginPath(); dx.arc(x + r * .3, S * .74 - r * .6, S * .013, 0, 6.3); dx.fill(); } }
    return;
  }
  const h = S * (.25 + size * .32);
  dx.strokeStyle = "#4a3523"; dx.lineWidth = S * .03 * size + 4; dx.lineCap = "round";
  dx.beginPath(); dx.moveTo(S / 2, S * .78); dx.lineTo(S / 2, S * .78 - h); dx.stroke();
  const cy = S * .78 - h, R = S * (.13 + size * .11);
  [[0, 0, 1], [-.55, .2, .7], [.55, .2, .7], [0, -.45, .7]].forEach(([ox, oy, k]) => bl(S / 2 + ox * R, cy + oy * R, R * k, "#3f7a3a"));
  dx.fillStyle = id === "noot" ? "#8a5a2b" : id === "partner" ? "#6e1e82" : "#d9343a";
  for (let i = 0; i < 11; i++) { const a = rnd() * 6.3, rr = rnd() * R; dx.beginPath(); dx.arc(S / 2 + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8, S * .016, 0, 6.3); dx.fill(); }
}
function bl(x, y, r, c) { const g = dx.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); g.addColorStop(0, "#6fae55"); g.addColorStop(1, c); dx.fillStyle = g; dx.beginPath(); dx.arc(x, y, r, 0, 6.3); dx.fill(); }
choose(100);
}

// ================= IMPACT TELLERS + REVEAL =================
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  const el = e.target; io.unobserve(el);
  if (el.dataset.to) {
    const to = +el.dataset.to;
    if (still()) { el.textContent = nl(to); return; }
    const s = performance.now();
    const step = (n) => { const k = Math.min(1, (n - s) / 1600); el.textContent = nl(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  } else el.classList.add("in");
}), { threshold: .2 });
document.querySelectorAll(".reveal,[data-to]").forEach((el) => io.observe(el));

// ================= BEGROTING =================
const budget = [
  ["Eerste aanplant", 9000, "#7fb069"], ["Basisinrichting terrein", 5000, "#2c5a45"], ["Water, bescherming, mulch", 4500, "#009ac8"],
  ["Locatieonderzoek en ontwerp", 2500, "#ffeb00"], ["Communicatie en vrijwilligers", 2000, "#b04ad1"], ["Onvoorzien", 2000, "#6b7a70"],
  ["Oprichting stichting", 1500, "#6e1e82"], ["Bodemtoets", 1500, "#c4e3a0"],
];
const total = budget.reduce((a, b) => a + b[1], 0);
const bar = $("#budgetBar"), leg = $("#budgetLegend");
if (bar) {
budget.forEach(([n, v, c]) => {
  const d = document.createElement("div"); d.style.flex = v; d.style.background = c; d.title = `${n}: ${eur(v)}`;
  const l = document.createElement("div"); l.innerHTML = `<span><i style="background:${c}"></i>${n}</span><b>${eur(v)}</b>`;
  d.onmouseenter = () => l.classList.add("hl"); d.onmouseleave = () => l.classList.remove("hl");
  bar.appendChild(d); leg.appendChild(l);
});
const tt = document.createElement("div"); tt.innerHTML = `<span><b>Totaal</b> · ${Math.round(9000 / total * 100)}% gaat direct de grond in</span><b>${eur(total)}</b>`; leg.appendChild(tt);
}

// ================= FORMULIER =================
// Verstuurt rechtstreeks vanuit de browser naar FormSubmit (zoals gronn.studio);
// lukt dat niet, dan valt het terug op een gewone mail.
const form = $("#joinForm"), msg = $("#formMsg");
if (form) form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (form._honey.value) return;
  const btn = form.querySelector("button");
  btn.disabled = true;
  msg.textContent = "Versturen…";
  const data = Object.fromEntries(new FormData(form));
  try {
    const r = await fetch("https://formsubmit.co/ajax/hello@gronn.studio", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
    form.reset();
    msg.textContent = "Bedankt! Je staat op de lijst. Je hoort van ons zodra de crowdfunding opent.";
  } catch {
    const body = `Naam: ${data.naam}\nE-mail: ${data.email}\nIk wil: ${data.rol}`;
    msg.innerHTML = "";
    msg.append("Versturen lukte niet. ");
    const a = document.createElement("a");
    a.href = `mailto:hello@gronn.studio?subject=${encodeURIComponent("Aanmelding De Steinse Meent")}&body=${encodeURIComponent(body)}`;
    a.textContent = "Stuur je aanmelding per mail";
    msg.append(a, ".");
  } finally {
    btn.disabled = false;
  }
});
})();
