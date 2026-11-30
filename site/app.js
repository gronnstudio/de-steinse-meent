// De Steinse Meent · Stein 2040
(() => {
const $ = (s) => document.querySelector(s);
const html = document.documentElement;
const still = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const nl = (n) => Math.round(n).toLocaleString("nl-NL");
const eur = (n) => "€ " + Math.round(n).toLocaleString("nl-NL");
let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

// ================= HET GROEIENDE BOS =================
const cv = $("#forest"), ctx = cv.getContext("2d");
const PLANTS = []; // vaste, herhaalbare set
const KINDS = [
  { k: "hoog", n: 14, max: .62, w: .11, mat: 12, col: ["#2f6b3f", "#3f8a4f", "#5aa35c"] },
  { k: "laag", n: 22, max: .38, w: .075, mat: 8, col: ["#4f9a52", "#6fb35d", "#86c06a"] },
  { k: "struik", n: 40, max: .17, w: .045, mat: 4, col: ["#6aa84f", "#86bb5d", "#9fd07a"] },
  { k: "kruid", n: 70, max: .06, w: .022, mat: 1.5, col: ["#9fd07a", "#b9de8f", "#7fb069"] },
];
KINDS.forEach((K) => { for (let i = 0; i < K.n; i++) PLANTS.push({ ...K, x: rnd(), z: rnd(), start: 2027.8 + rnd() * (K.k === "hoog" ? .4 : 2.5), c: K.col[i % 3], bloom: rnd() < .35, ph: rnd() * 6.28 }); });
PLANTS.sort((a, b) => a.z - b.z);
let W = 0, H = 0, DPR = 1, year = 2027, target = 2040, t0 = 0;
const fit = () => { DPR = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); };
addEventListener("resize", () => { fit(); draw(performance.now()); });
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 2.2);

function draw(now) {
  const p = (year - 2027) / 13; // 0..1
  // lucht: van koele dageraad naar warme gouden avond
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `hsl(${215 - p * 25},45%,${8 + p * 6}%)`);
  g.addColorStop(.55, `hsl(${160 - p * 20},35%,${12 + p * 8}%)`);
  g.addColorStop(1, "#07110c");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // zon
  const sx = W * .72, sy = H * (.42 - p * .08);
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * .5);
  sg.addColorStop(0, `rgba(255,235,0,${.18 + p * .25})`); sg.addColorStop(.3, `rgba(176,74,209,${.06 + p * .08})`); sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  // heuvels Maasvallei
  const ground = H * .78;
  ctx.fillStyle = "rgba(20,48,36,.8)";
  ctx.beginPath(); ctx.moveTo(0, ground - H * .08);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, ground - H * .08 - Math.sin(x / W * 3.2 + 1) * H * .04);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = "#0b1d14"; ctx.fillRect(0, ground, W, H - ground);
  const t = now / 1000;
  for (const P of PLANTS) {
    const gr = ease((year - P.start) / P.mat);
    if (gr <= 0) { // nog niet geplant: alleen een stipje plantgat na de aanplant
      continue;
    }
    const depth = .55 + P.z * .45; // achter klein, voor groot
    const x = P.x * W, base = ground + (P.z - .5) * H * .14;
    const h = P.max * H * gr * depth, r = Math.max(2, P.w * Math.min(W, 1400) * (.35 + gr * .65) * depth);
    const sway = still() ? 0 : Math.sin(t * .8 + P.ph) * 2 * gr;
    ctx.globalAlpha = .55 + P.z * .45;
    if (P.k === "hoog" || P.k === "laag") {
      ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = Math.max(1.5, r * .12);
      ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + sway, base - h * .5, x + sway, base - h * .72); ctx.stroke();
      blob(x + sway, base - h * .78, r, P.c, P.ph);
    } else {
      blob(x + sway * .5, base - h * .5, r * .75, P.c, P.ph);
    }
    if (P.bloom && gr > .55) {
      ctx.fillStyle = (P.ph > 3) ? "#ffeb00" : "#d38ae6";
      for (let i = 0; i < 5; i++) { const a = P.ph + i * 1.26, rr = r * .6; ctx.beginPath(); ctx.arc(x + sway + Math.cos(a) * rr, base - h * (P.k === "hoog" || P.k === "laag" ? .78 : .5) + Math.sin(a) * rr * .7, 1.6 + depth, 0, 6.3); ctx.fill(); }
    }
  }
  ctx.globalAlpha = 1;
  // bestuivers
  const bees = Math.floor(p * p * 60);
  ctx.fillStyle = "rgba(255,235,0,.85)";
  for (let i = 0; i < bees; i++) {
    const bx = (i * 97.3 % W) + (still() ? 0 : Math.sin(t * (1 + i % 3) + i) * 30), by = ground - (i * 53.7 % (H * .45)) + (still() ? 0 : Math.cos(t * 1.3 + i) * 12);
    ctx.beginPath(); ctx.arc(bx, by, 1.4, 0, 6.3); ctx.fill();
  }
  // aanplantlijn in 2027
  if (year < 2028.2) { ctx.fillStyle = "rgba(255,255,255,.25)"; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc((i + .5) / 60 * W, ground + 6 + (i % 3) * 5, 1.6, 0, 6.3); ctx.fill(); } }
}
function blob(x, y, r, c, ph) {
  const g = ctx.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r);
  g.addColorStop(0, c); g.addColorStop(1, shade(c));
  ctx.fillStyle = g; ctx.beginPath();
  for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283, rr = r * (.88 + .12 * Math.sin(a * 3 + ph)); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .82); }
  ctx.fill();
}
const shade = (hex) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, (v * .45) | 0); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// cijfers
const yr = $("#year"), big = $("#yearBig");
function stats() {
  const p = Math.max(0, (year - 2027.8) / 12.2);
  $("#sSoorten").textContent = nl(year < 2027.8 ? 0 : 30 + 120 * Math.min(1, p * 1.4));
  $("#sOogst").textContent = nl(5000 * Math.pow(p, 2.1));
  $("#sLeden").textContent = nl(year < 2027.5 ? 25 * (year - 2027) * 2 : 25 + 125 * Math.min(1, p * 1.2));
  $("#sCo2").textContent = nl(40 * Math.pow(p, 1.6));
  big.textContent = Math.floor(year);
  yr.value = year;
}
let playing = false;
function loop(now) {
  if (playing) {
    year += (target - year) * .025 + .012;
    if (year >= target - .01) { year = target; playing = false; $("#play").textContent = "↺ Opnieuw"; }
    stats();
  }
  draw(now);
  if (!still() || playing) requestAnimationFrame(loop);
}
yr.addEventListener("input", () => { playing = false; year = +yr.value; stats(); if (still()) draw(performance.now()); });
$("#play").addEventListener("click", () => { if (year >= 2039.9) year = 2027; playing = true; $("#play").textContent = "⏸ Groeit…"; if (still()) { year = 2040; playing = false; stats(); draw(0); } else requestAnimationFrame(loop); });
fit();
if (still()) { year = 2040; stats(); draw(0); }
else { year = 2027; stats(); setTimeout(() => { playing = true; $("#play").textContent = "⏸ Groeit…"; }, 700); requestAnimationFrame(loop); }

// ================= TOPBALK =================
const top = $(".top");
addEventListener("scroll", () => top.classList.toggle("scrolled", scrollY > 60), { passive: true });

// ================= VOOR / NA =================
const cmp = $("#compare"), cr = $("#cmpRange");
cr.addEventListener("input", () => cmp.style.setProperty("--pos", cr.value + "%"));

// ================= MEENTMUUR =================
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
  b.type = "button"; b.className = "tier"; b.setAttribute("role", "radio"); b.dataset.id = T.id;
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
budget.forEach(([n, v, c]) => {
  const d = document.createElement("div"); d.style.flex = v; d.style.background = c; d.title = `${n}: ${eur(v)}`;
  const l = document.createElement("div"); l.innerHTML = `<span><i style="background:${c}"></i>${n}</span><b>${eur(v)}</b>`;
  d.onmouseenter = () => l.classList.add("hl"); d.onmouseleave = () => l.classList.remove("hl");
  bar.appendChild(d); leg.appendChild(l);
});
const tt = document.createElement("div"); tt.innerHTML = `<span><b>Totaal</b> · ${Math.round(9000 / total * 100)}% gaat direct de grond in</span><b>${eur(total)}</b>`; leg.appendChild(tt);

// ================= FORMULIER (voorbeeld) =================
$("#joinForm").addEventListener("submit", (e) => {
  e.preventDefault();
  $("#formMsg").textContent = "Bedankt! Dit is nog een voorbeeld: je aanmelding is niet verstuurd.";
});
})();
