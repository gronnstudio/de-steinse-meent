// Meent: het spel · plant het bos van 2040
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const $ = (id) => document.getElementById(id);
const html = document.documentElement;
const still = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const nl = (n) => Math.round(n).toLocaleString("nl-NL");

// ---------- regels ----------
const N = 7;
const SOORTEN = [
  { id: "kruid", naam: "Kruiden", uitleg: "Snel. Oogst na 1 jaar.", kost: 1, rijp: 1, oogst: 6, kleur: "#9fd07a", laag: 1 },
  { id: "struik", naam: "Bessenstruik", uitleg: "Oogst na 2 jaar.", kost: 2, rijp: 2, oogst: 18, kleur: "#5f9c4a", laag: 2 },
  { id: "stikstof", naam: "Stikstofbinder", uitleg: "Buren groeien sneller. Geen oogst.", kost: 2, rijp: 2, oogst: 0, kleur: "#c9b458", laag: 2 },
  { id: "fruit", naam: "Fruitboom", uitleg: "Oogst na 4 jaar.", kost: 3, rijp: 4, oogst: 45, kleur: "#3e7d3f", laag: 3 },
  { id: "noot", naam: "Notenboom", uitleg: "Traag maar groot. Oogst na 7 jaar.", kost: 5, rijp: 7, oogst: 90, kleur: "#2f6b3a", laag: 4 },
];
const S = Object.fromEntries(SOORTEN.map((s) => [s.id, s]));
let st;
function nieuwSpel() {
  st = { jaar: 2027, handen: 8, oogstTotaal: 0, leden: 12, bijen: 0, droogte: false, veld: Array(N * N).fill(null), keuze: "fruit", laatste: 0 };
}
nieuwSpel();
const buren = (i) => { const x = i % N, y = (i / N) | 0, r = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < N && b < N) r.push(b * N + a); } return r; };
const isGilde = (i) => { const p = st.veld[i]; if (!p || (p.s !== "fruit" && p.s !== "noot")) return false; const soorten = new Set(buren(i).map((j) => st.veld[j]?.s).filter((s) => s && s !== p.s)); return soorten.size >= 2; };
const soortenAantal = () => new Set(st.veld.filter(Boolean).map((p) => p.s)).size;

function volgendJaar() {
  if (st.jaar >= 2040) return;
  let oogst = 0;
  // groei
  st.veld.forEach((p, i) => {
    if (!p) return;
    let g = 1;
    if (buren(i).some((j) => st.veld[j]?.s === "stikstof" && st.veld[j].leeftijd >= 1)) g += 0.5;
    if (st.droogte && !st.water && p.leeftijd < 2) g = 0;
    p.leeftijd += g;
  });
  // bijen en oogst
  st.bijen = Math.min(60, soortenAantal() * 6 + st.veld.filter((p) => p && p.leeftijd >= 1).length);
  const bijenBonus = 1 + st.bijen / 60;
  st.veld.forEach((p, i) => {
    if (!p) return;
    const s = S[p.s];
    if (p.leeftijd >= s.rijp) oogst += s.oogst * (isGilde(i) ? 1.5 : 1) * Math.min(1.6, 0.7 + (p.leeftijd - s.rijp) * 0.15 + 0.3);
  });
  oogst *= bijenBonus;
  st.laatste = Math.round(oogst);
  st.oogstTotaal += oogst;
  st.leden += Math.round(oogst / 40) + 2;
  st.jaar += 1;
  st.water = false;
  // gebeurtenis voor het nieuwe jaar
  st.droogte = false;
  const r = (st.jaar * 7919) % 10;
  let msg = `${st.jaar}: ${nl(oogst)} kg geoogst.`;
  if (st.jaar > 2028 && r < 2) { st.droogte = true; msg += " Droogte op komst! Geef water (2 handen), anders groeien jonge planten niet."; }
  else if (r === 5) { st.handen += 4; msg += " Vrijwilligersdag: +4 handen."; }
  else if (r === 7 && soortenAantal() >= 4) { st.leden += 10; msg += " Een bijenzwerm streek neer. 10 nieuwe meentleden!"; }
  st.handen += 4 + Math.floor(st.leden / 12);
  toast(msg);
  if (st.jaar >= 2040) setTimeout(einde, 1400);
  ui(); scene3d.sync();
}

// ---------- UI ----------
const soortenEl = $("soorten");
SOORTEN.forEach((s) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "soort"; b.setAttribute("role", "radio"); b.dataset.id = s.id;
  b.innerHTML = `<span class="sw" style="background:radial-gradient(circle at 35% 35%,#fff6,${s.kleur} 55%)"></span><span><b>${s.naam}</b><small>${s.uitleg}</small></span><span class="kost">${s.kost}✋</span>`;
  b.addEventListener("click", () => { st.keuze = s.id; ui(); });
  soortenEl.appendChild(b);
});
const waterKnop = document.createElement("button");
waterKnop.type = "button"; waterKnop.className = "soort"; waterKnop.hidden = true;
waterKnop.innerHTML = `<span class="sw" style="background:radial-gradient(circle at 35% 35%,#fff8,#2bb3e0 55%)"></span><span><b>Water geven</b><small>Redt jonge planten bij droogte.</small></span><span class="kost">2✋</span>`;
waterKnop.addEventListener("click", () => { if (st.handen >= 2 && !st.water) { st.handen -= 2; st.water = true; toast("Water gegeven. De jonge planten redden het."); ui(); } });
soortenEl.appendChild(waterKnop);

function ui() {
  $("hJaar").textContent = st.jaar;
  $("hHanden").textContent = st.handen;
  $("hOogst").textContent = nl(st.oogstTotaal);
  $("hLeden").textContent = st.leden;
  $("hBijen").textContent = st.bijen;
  [...soortenEl.querySelectorAll(".soort[data-id]")].forEach((b) => { const s = S[b.dataset.id]; b.setAttribute("aria-checked", st.keuze === s.id); b.disabled = st.handen < s.kost; });
  waterKnop.hidden = !st.droogte || st.water;
  waterKnop.disabled = st.handen < 2;
  $("volgend").textContent = st.jaar >= 2039 ? "Naar 2040" : `Naar ${st.jaar + 1}`;
}
let toastT;
function toast(t) { const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 4200); }

function plant(i) {
  if (st.jaar >= 2040) return;
  const s = S[st.keuze];
  if (st.veld[i]) { toast("Hier staat al iets. Kies een leeg vak."); return; }
  if (st.handen < s.kost) { toast("Te weinig handen. Ga naar het volgende jaar."); return; }
  st.handen -= s.kost;
  st.veld[i] = { s: s.id, leeftijd: 0 };
  if (isGilde(i) || buren(i).some(isGilde)) $("tip").textContent = "Gilde! Deze boom levert 50% meer op.";
  ui(); scene3d.sync(i);
}

function einde() {
  const score = Math.round(st.oogstTotaal + soortenAantal() * 300 + st.leden * 10 + st.veld.filter((p, i) => isGilde(i)).length * 200);
  const rang = score > 9000 ? "Meester van de meent" : score > 5000 ? "Voedselbosbouwer" : score > 2500 ? "Bosplanter" : "Zaaier";
  $("rang").innerHTML = `${rang}<br><span class="grad">${nl(score)} punten.</span>`;
  $("eindCijfers").innerHTML = [
    ["Oogst totaal", nl(st.oogstTotaal) + " kg"], ["Meentleden", st.leden], ["Soorten", soortenAantal() + " / 5"], ["Gildes", st.veld.filter((p, i) => isGilde(i)).length],
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  $("einde").hidden = false;
}
$("start").addEventListener("click", () => { $("intro").hidden = true; $("veld").focus(); });
$("opnieuw").addEventListener("click", () => { nieuwSpel(); $("einde").hidden = true; ui(); scene3d.sync(); });
$("volgend").addEventListener("click", volgendJaar);

// ---------- 3D ----------
const scene3d = (() => {
  const cv = $("veld");
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { toast("Je browser ondersteunt geen 3D."); return { sync() {} }; }
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x2a3a1a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe8b8, 2.6);
  sun.position.set(-8, 14, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);

  // eiland met akker
  const T = 1.1, half = (N * T) / 2;
  const eiland = new THREE.Mesh(new THREE.CylinderGeometry(half * 1.55, half * 1.35, 0.8, 64), new THREE.MeshStandardMaterial({ color: 0x5a7a3a, roughness: 1 }));
  eiland.position.y = -0.45; eiland.receiveShadow = true; scene.add(eiland);
  const rand = new THREE.Mesh(new THREE.CylinderGeometry(half * 1.35, half * 0.9, 2.2, 64), new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 1 }));
  rand.position.y = -1.95; scene.add(rand);
  const vakGeo = new THREE.BoxGeometry(T * 0.94, 0.16, T * 0.94);
  const vakMat = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 1 });
  const vakHover = new THREE.MeshStandardMaterial({ color: 0xffeb00, roughness: 0.6, emissive: 0x332a00 });
  const vakken = [];
  for (let i = 0; i < N * N; i++) {
    const m = new THREE.Mesh(vakGeo, vakMat);
    m.position.set((i % N) * T - half + T / 2, 0, ((i / N) | 0) * T - half + T / 2);
    m.receiveShadow = true; m.userData.i = i; scene.add(m); vakken.push(m);
  }
  // zachte plantvormen
  const blob = (() => { const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.08 * Math.sin(v.x * 4 + v.y * 2) + 0.06 * Math.sin(v.z * 5 - v.x); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * 0.88, v.z); } g.computeVertexNormals(); return g; })();
  const stam = new THREE.CylinderGeometry(0.05, 0.09, 1, 8); stam.translate(0, 0.5, 0);
  const stamMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 });
  const mats = Object.fromEntries(SOORTEN.map((s) => [s.id, new THREE.MeshStandardMaterial({ color: s.kleur, roughness: 0.75 })]));
  const vrucht = { fruit: new THREE.MeshStandardMaterial({ color: 0xd9343a, roughness: 0.4 }), noot: new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.6 }), struik: new THREE.MeshStandardMaterial({ color: 0x5a2a8a, roughness: 0.4 }), kruid: new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.5 }) };
  const bolGeo = new THREE.SphereGeometry(0.05, 10, 8);
  const planten = new Map();
  function maakPlant(i) {
    const p = st.veld[i], s = S[p.s], g = new THREE.Group();
    const v = vakken[i].position; g.position.set(v.x, 0.08, v.z);
    const boom = s.laag >= 3, H = s.laag === 4 ? 2.2 : s.laag === 3 ? 1.5 : s.laag === 2 ? 0.6 : 0.25, R = s.laag === 4 ? 0.62 : s.laag === 3 ? 0.48 : s.laag === 2 ? 0.34 : 0.2;
    if (boom) { const t = new THREE.Mesh(stam, stamMat); t.scale.set(H * 0.25, H * 0.6, H * 0.25); t.castShadow = true; g.add(t); }
    const cy = boom ? H * 0.68 : H * 0.5, lobes = s.laag === 1 ? 3 : 4;
    for (let k = 0; k < lobes; k++) { const b = new THREE.Mesh(blob, mats[p.s]); const a = (k / lobes) * 6.28 + i; const off = k === 0 ? 0 : R * 0.45; b.position.set(Math.cos(a) * off, cy + (k === 0 ? 0 : -R * 0.15), Math.sin(a) * off); const sc = (k === 0 ? 1 : 0.7) * R; b.scale.set(sc, sc * 0.92, sc); b.castShadow = true; g.add(b); }
    const fr = [];
    if (vrucht[p.s]) for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(bolGeo, vrucht[p.s]); const a = k * 0.9 + i; f.position.set(Math.cos(a) * R * 0.9, cy + Math.sin(k * 1.7) * R * 0.5, Math.sin(a) * R * 0.9); f.visible = false; g.add(f); fr.push(f); }
    g.userData = { fr, doel: 0, nu: 0.01 }; g.scale.setScalar(0.01);
    scene.add(g); planten.set(i, g);
  }
  function sync(nieuw) {
    for (const [i, g] of planten) if (!st.veld[i]) { scene.remove(g); planten.delete(i); }
    st.veld.forEach((p, i) => {
      if (!p) return;
      if (!planten.has(i)) maakPlant(i);
      const g = planten.get(i), s = S[p.s];
      g.userData.doel = 0.25 + 0.75 * Math.min(1, p.leeftijd / s.rijp);
      g.userData.fr.forEach((f) => (f.visible = p.leeftijd >= s.rijp));
      if (i === nieuw) g.userData.pop = 1;
    });
  }
  // bijen
  const BEES = 120, bp = new Float32Array(BEES * 3), bgeo = new THREE.BufferGeometry(); bgeo.setAttribute("position", new THREE.BufferAttribute(bp, 3));
  const dot = document.createElement("canvas"); dot.width = dot.height = 32; { const c = dot.getContext("2d"), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
  const bmat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: 0xffeb00, size: 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(bgeo, bmat));

  // invoer
  const ray = new THREE.Raycaster(), muis = new THREE.Vector2();
  let hover = -1, hoek = 0.6, sleep = null;
  const kies = (ev) => { const r2 = cv.getBoundingClientRect(); muis.set(((ev.clientX - r2.left) / r2.width) * 2 - 1, -((ev.clientY - r2.top) / r2.height) * 2 + 1); ray.setFromCamera(muis, cam); const h = ray.intersectObjects(vakken)[0]; return h ? h.object.userData.i : -1; };
  cv.addEventListener("pointermove", (ev) => { if (sleep) { hoek += (ev.clientX - sleep) * 0.006; sleep = ev.clientX; return; } const i = kies(ev); if (i !== hover) { if (hover >= 0) vakken[hover].material = vakMat; hover = i; if (i >= 0) vakken[i].material = vakHover; } });
  let neer = 0;
  cv.addEventListener("pointerdown", (ev) => { neer = ev.clientX; sleep = ev.button === 2 || ev.shiftKey ? ev.clientX : null; });
  cv.addEventListener("pointerup", (ev) => { const was = sleep; sleep = null; if (was === null && Math.abs(ev.clientX - neer) < 6) { const i = kies(ev); if (i >= 0) plant(i); } });
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  // toetsenbord: pijltjes kiezen een vak, Enter plant
  let cursor = 24;
  cv.addEventListener("keydown", (e) => {
    const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
    if (m) { e.preventDefault(); const n = cursor + m; if (n >= 0 && n < N * N && !(m === 1 && cursor % N === N - 1) && !(m === -1 && cursor % N === 0)) { if (hover >= 0) vakken[hover].material = vakMat; cursor = hover = n; vakken[n].material = vakHover; } }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); plant(cursor); }
  });

  const resize = () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener("resize", resize); resize();
  const kleur = new THREE.Color();
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000, p = (st.jaar - 2027) / 13, donker = html.classList.contains("gb-donker");
    scene.background = kleur.set(donker ? 0x0b1a14 : 0xdfe9e2).lerp(new THREE.Color(donker ? 0x1a1030 : 0xf3e6c8), p * 0.6);
    hemi.intensity = donker ? 0.8 : 1.2; sun.intensity = donker ? 1.6 : 2.6;
    if (!still()) hoek += 0.0006;
    const afst = innerWidth < 820 ? 19 : 16.5;
    cam.position.set(Math.sin(hoek) * afst, afst * 0.78, Math.cos(hoek) * afst);
    cam.lookAt(0, 0.2, innerWidth < 820 ? 1.2 : 0);
    for (const g of planten.values()) {
      const u = g.userData; u.nu += (u.doel - u.nu) * (still() ? 1 : 0.08);
      let s = u.nu; if (u.pop) { s *= 1 + Math.sin(u.pop * Math.PI) * 0.25; u.pop = Math.max(0, u.pop - 0.04); }
      g.scale.setScalar(Math.max(0.01, s));
    }
    const nb = Math.min(BEES, st.bijen * 2);
    for (let i = 0; i < BEES; i++) { const a = i * 2.4 + t * (0.4 + (i % 5) * 0.1); const rr = 1 + (i % 7) * 0.5; bp[i * 3] = i < nb ? Math.cos(a) * rr : 999; bp[i * 3 + 1] = 0.6 + (i % 4) * 0.4 + Math.sin(t * 2 + i) * 0.15; bp[i * 3 + 2] = Math.sin(a) * rr; }
    bgeo.attributes.position.needsUpdate = true;
    r.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return { sync };
})();
ui();
