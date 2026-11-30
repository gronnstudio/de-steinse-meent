// ---------- Zones ----------
const zones = {
  A: { name: "Entree en ontmoetingsplek", area: "~500 m²", fn: "Ontvangst, uitleg, bijeenkomsten",
       text: "Hier begint je bezoek: een informatiebord met de spelregels, een zitcirkel van boomstammen voor groepen en een gereedschapskist voor de meentzaterdagen." },
  B: { name: "Leerbos", area: "~1.000 m²", fn: "Educatie en kinderen",
       text: "Een laag en goed overzichtelijk deel met bessen, kruiden en kleine fruitbomen. Hier geven we buitenlessen en staat het insectenhotel." },
  C: { name: "Productief voedselbos", area: "~4.000 m²", fn: "Kernsysteem en oogst",
       text: "Het hart van de meent: zeven lagen, aangeplant in groepjes (gildes) rond grote bomen zoals tamme kastanje, walnoot en hoogstam fruit." },
  D: { name: "Windsingel en ecologische rand", area: "~1.500 m²", fn: "Beschutting en biodiversiteit",
       text: "Een brede haag van inheemse soorten (meidoorn, sleedoorn, hazelaar, vlier) beschermt het bos tegen wind en is een thuis voor vogels en insecten." },
  E: { name: "Kweek- en werkhoek", area: "~300 m²", fn: "Opkweek en compost",
       text: "Composthopen, kweekbedden, houtsnippers en regenwateropvang. Hier kweken we nieuwe planten uit stek en zaad van het bos zelf." },
  F: { name: "Uitbreidingsruimte", area: "~200 m²", fn: "Toekomstige zorgplek",
       text: "Voorlopig een bloemrijk veld. Vanaf jaar 3 kan hier, samen met een zorgpartner, een plek komen voor dagbesteding in het groen." }
};
const info = document.getElementById("zoneInfo");
function showZone(k) {
  const z = zones[k];
  document.querySelectorAll(".zone").forEach(el => el.classList.toggle("active", el.dataset.zone === k));
  info.innerHTML = `<p class="tag">Zone ${k}</p><h3>${z.name}</h3><p>${z.text}</p>
    <dl><dt>Oppervlakte</dt><dd>${z.area}</dd><dt>Functie</dt><dd>${z.fn}</dd></dl>`;
}
document.querySelectorAll(".zone").forEach(el => el.addEventListener("click", () => showZone(el.dataset.zone)));
showZone("C");

// decorative trees in zone C and D
const trees = document.getElementById("trees");
let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const dot = (x, y, r, fill) => {
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", r); c.setAttribute("fill", fill);
  c.setAttribute("opacity", .8); trees.appendChild(c);
};
for (let i = 0; i < 26; i++) dot(215 + rnd() * 300, 85 + rnd() * 230, 8 + rnd() * 10, i % 4 ? "#3f6f48" : "#6e1e82");
for (let i = 0; i < 60; i++) {
  const side = i % 4, t = rnd();
  const [x, y] = side === 0 ? [30 + t * 540, 45] : side === 1 ? [30 + t * 540, 355] : side === 2 ? [45, 30 + t * 340] : [555, 30 + t * 340];
  dot(x, y, 6 + rnd() * 6, "#1d3b2e");
}

// ---------- Layers ----------
const M = ["J","F","M","A","M","J","J","A","S","O","N","D"];
const layers = [
  { n: "Hoge bomen", h: 100, txt: "De kroonlaag: grote bomen die over tientallen jaren het bos vormen en schaduw, noten en fruit geven.", s: ["Tamme kastanje","Walnoot","Hoogstam appel","Hoogstam peer"], m: [8,9,10] },
  { n: "Lage bomen", h: 75, txt: "Kleinere fruitbomen die tussen en onder de grote bomen passen.", s: ["Mispel","Kweepeer","Pruim","Moerbei"], m: [6,7,8,9,10] },
  { n: "Struiken", h: 55, txt: "Bessen en noten op ooghoogte: de laag waar het meest geoogst wordt.", s: ["Hazelaar","Rode bes","Zwarte bes","Kruisbes","Appelbes","Honingbes"], m: [4,5,6,7,8,9] },
  { n: "Kruiden", h: 35, txt: "Vaste, meerjarige kruiden en groenten die elk jaar terugkomen.", s: ["Rabarber","Zuring","Munt","Citroenmelisse","Smeerwortel"], m: [3,4,5,6,7,8,9] },
  { n: "Bodembedekkers", h: 20, txt: "Ze houden de bodem bedekt en vochtig en laten onkruid weinig kans.", s: ["Bosaardbei","Daslook","Kruipend zenegroen"], m: [2,3,4,5,6] },
  { n: "Knollen", h: 25, txt: "Eetbare wortels en knollen onder de grond.", s: ["Aardpeer","Sjalot"], m: [9,10,11,0,1] },
  { n: "Klimplanten", h: 65, txt: "Ze gebruiken de bomen als klimrek en benutten de ruimte in de hoogte.", s: ["Kiwibes","Druif","Hop","Doornloze braam"], m: [7,8,9] }
];
const lb = document.getElementById("layerButtons"), lc = document.getElementById("layerCard");
function showLayer(i) {
  const l = layers[i];
  [...lb.children].forEach((b, j) => b.classList.toggle("active", i === j));
  lc.innerHTML = `<p class="tag">Laag ${i + 1} van 7</p><h3>${l.n}</h3><p>${l.txt}</p>
    <div class="chips">${l.s.map(s => `<span class="chip">${s}</span>`).join("")}</div>
    <p class="muted small" style="margin:22px 0 4px">Oogstmaanden</p>
    <div class="harvest">${M.map((m, k) => `<div class="${l.m.includes(k) ? "on" : ""}">${m}</div>`).join("")}</div>`;
}
layers.forEach((l, i) => {
  const b = document.createElement("button");
  b.innerHTML = `<span class="bar" style="width:${l.h * .6}px"></span>${i + 1}. ${l.n}`;
  b.onclick = () => showLayer(i); lb.appendChild(b);
});
showLayer(0);

// ---------- Timeline ----------
const phases = [
  { n: "Verkenning", t: "0–3 maanden", w: "Dec 2026 – feb 2027", r: ["Eerste gesprek met de gemeente (week 51)","Locatiecriteria vastgesteld","Eerste haalbaarheidstoets"] },
  { n: "Voorbereiding", t: "2–6 maanden", w: "Jan – apr 2027", r: ["Stichting opgericht","Kernteam gevormd","Perceel gekozen","Partners verkend"] },
  { n: "Ontwerp & geld", t: "4–8 maanden", w: "Voorjaar 2027", r: ["Bodemtoets en schetsontwerp","Begroting op maat","Crowdfunding voorbereid"] },
  { n: "Afspraken", t: "6–10 maanden", w: "Zomer 2027", r: ["Gebruiksovereenkomst","Spelregels en beheerplan","Crowdfunding live"] },
  { n: "Aanleg", t: "10–18 maanden", w: "Najaar 2027 – voorjaar 2028", r: ["Bodemvoorbereiding","Grote aanplantdag (nov 2027)","Paden en entree"] },
  { n: "Open!", t: "vanaf 18 maanden", w: "Voorjaar 2028", r: ["Officiële opening","Eerste schoolles","Oogstdagen en monitoring"] }
];
const tl = document.getElementById("timeline"), pc = document.getElementById("phaseCard"), sl = document.getElementById("timeSlider");
function showPhase(i) {
  sl.value = i;
  [...tl.children].forEach((b, j) => { b.classList.toggle("active", i === j); b.classList.toggle("done", j < i); });
  const p = phases[i];
  pc.innerHTML = `<div><p class="tag">Fase ${i + 1}</p><h3>${p.n}</h3><p class="when">${p.w}</p><p class="muted">${p.t} na de start</p></div>
    <div><p><b>Resultaat</b></p><ul>${p.r.map(x => `<li>${x}</li>`).join("")}</ul></div>`;
}
phases.forEach((p, i) => { const b = document.createElement("button"); b.textContent = `${i + 1}. ${p.n}`; b.onclick = () => showPhase(i); tl.appendChild(b); });
sl.oninput = () => showPhase(+sl.value);
showPhase(0);

// ---------- Budget ----------
const budget = [
  ["Eerste aanplant", 9000, "#6b9a5a"], ["Basisinrichting terrein", 5000, "#2c5a45"], ["Water, bescherming, mulch", 4500, "#009ac8"],
  ["Locatieonderzoek en ontwerp", 2500, "#f2d400"], ["Communicatie en vrijwilligers", 2000, "#6e1e82"], ["Onvoorzien", 2000, "#b9b1a0"],
  ["Oprichting stichting", 1500, "#1d3b2e"], ["Bodemtoets", 1500, "#a9c98b"]
];
const total = budget.reduce((a, b) => a + b[1], 0);
const bar = document.getElementById("budgetBar"), leg = document.getElementById("budgetLegend");
const eur = n => "€ " + n.toLocaleString("nl-NL");
budget.forEach(([n, v, c], i) => {
  const d = document.createElement("div"); d.style.flex = v; d.style.background = c; d.title = `${n}: ${eur(v)}`;
  const l = document.createElement("div"); l.innerHTML = `<span><i style="background:${c}"></i>${n}</span><b>${eur(v)}</b>`;
  d.onmouseenter = () => l.classList.add("hl"); d.onmouseleave = () => l.classList.remove("hl");
  bar.appendChild(d); leg.appendChild(l);
});
const t = document.createElement("div"); t.innerHTML = `<span><b>Totaal</b> (${Math.round(budget[0][1] / total * 100)}% gaat naar planten)</span><b>${eur(total)}</b>`; leg.appendChild(t);

// ---------- Nav + reveal ----------
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", scrollY > innerHeight * 0.6);
addEventListener("scroll", onScroll, { passive: true }); onScroll();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// ---------- Form (placeholder) ----------
document.getElementById("joinForm").onsubmit = e => {
  e.preventDefault();
  document.getElementById("formMsg").textContent = "Bedankt! (Voorbeeld: het formulier is nog niet gekoppeld.)";
};
