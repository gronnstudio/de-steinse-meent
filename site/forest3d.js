// De Steinse Meent · de wereld op de voorpagina.
// Een groot zwevend stuk Steinse grond. Bij binnenkomst vliegt de camera van boven naar de kruiwagen
// terwijl het bos groeit van 2027 naar 2040. Daarna rij je zelf rond, zoals bij bruno-simon.com:
// vaste camera schuin boven de wagen, ruitjes bij de plekken, en dingen die je weg kunt duwen.
import * as THREE from "three";
import * as CANNON from "cannon-es";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

const wereld = document.querySelector(".wereld");
const cv = document.getElementById("forest3d");
const html = document.documentElement;
const still = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const donker = () => html.classList.contains("gb-donker");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (l) => l[Math.floor(rnd() * l.length)];

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); }
catch (e) { wereld.classList.add("no-webgl"); }

if (renderer) {
  const klein = innerWidth < 700;
  renderer.setPixelRatio(Math.min(klein ? 1.75 : 2, devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 300);
  const F = 2.2, R = 15 * F; // het plan is op schaal 15 getekend; F maakt de wereld groter

  // ---------- het plan (zones uit het concept) ----------
  const V = (l) => l.map(([x, z]) => new THREE.Vector3(x * F, 0, z * F));
  const PADEN = [
    new THREE.CatmullRomCurve3(V([[-15.6, 4.6], [-11, 3.6], [-7.5, 1], [-3, -0.5], [1, 0.6], [4.5, -1.8], [8, -3], [11.5, -1.5], [15.6, -3.6]])),
    new THREE.CatmullRomCurve3(V([[1, 0.6], [0.2, 4], [0.9, 8], [3, 11.4], [5.2, 14.9]])),
    new THREE.CatmullRomCurve3(V([[-3, -0.5], [-2.2, -4], [-0.6, -7.5], [1.4, -10.2]])),
  ];
  const padPts = PADEN.flatMap((c) => c.getSpacedPoints(Math.round(c.getLength() * 6)));
  const hoofdPad = PADEN[0].getSpacedPoints(660);
  // afstand tot het pad via een raster van vakjes van 2 bij 2, anders duurt het opbouwen te lang
  const VAK = 2, vakken = new Map(), sleutel = (i, j) => i * 1000 + j;
  padPts.forEach((p) => { const k = sleutel(Math.floor(p.x / VAK), Math.floor(p.z / VAK)); (vakken.get(k) || vakken.set(k, []).get(k)).push(p); });
  const padAfst = (x, z) => {
    const i0 = Math.floor(x / VAK), j0 = Math.floor(z / VAK); let m = 9;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = vakken.get(sleutel(i, j)); if (l) for (const p of l) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); }
    return Math.sqrt(m);
  };
  const POEL = { x: 4.2 * F, z: 4.4 * F, r: 3.6 };
  // plekken: bouw = er staat iets (botsen), vlak = zandplaat eronder, at = wanneer het verschijnt
  const PLEK = {
    entree: { x: -12.2, z: 6.2, r: 2.4, at: 0.0, vlak: true, naam: "Welkom, iedereen", tekst: "Iedereen mag hier zijn: jong en oud, met of zonder rolstoel, uit Stein of net nieuw. Brede vlakke paden zonder drempels, bankjes in de schaduw, en dezelfde huisregels voor iedereen.", href: "#tijdlijn", link: "Lees het plan" },
    leer: { x: -6, z: -4.6, r: 2.3, at: 0.42, bouw: true, vlak: true, naam: "Leercentrum", tekst: "Hier krijgen scholen en buurtgenoten les over bodem, bomen en oogsten.", href: "#meedoen", link: "Doe mee als school" },
    amfi: { x: -2.8, z: 5.6, r: 1.9, at: 0.48, vlak: true, naam: "Amfitheater", tekst: "Een kleine zitkuil in de grond, voor lessen, verhalen en buurtavonden.", href: "#tijdlijn", link: "Lees het plan" },
    kas: { x: 8.2, z: -7.2, r: 1.7, at: 0.54, bouw: true, vlak: true, naam: "Kas en doe-ruimte", tekst: "Zaaien, stekken en opkweken, ook als het regent.", href: "#meedoen", link: "Doe mee" },
    moes: { x: 4.4, z: -7.4, r: 2.0, at: 0.3, vlak: true, naam: "Kweekbedden", tekst: "In de werkhoek kweken we jonge planten op voor de rest van het bos.", href: "#tijdlijn", link: "Lees het plan" },
    bijen: { x: 10.2, z: 3.4, r: 1.4, at: 0.36, bouw: true, vlak: true, naam: "Bijen en insecten", tekst: "Bijenkasten en een insectenhotel voor de bestuivers van het bos.", href: "#tijdlijn", link: "Lees het plan" },
    compost: { x: 1.8, z: -11, r: 1.4, at: 0.32, bouw: true, vlak: true, naam: "Compost", tekst: "Snoeiafval en blad worden hier weer nieuwe bodem.", href: "#tijdlijn", link: "Lees het plan" },
    speel: { x: -8.8, z: 9.6, r: 2.0, at: 0.6, bouw: true, vlak: true, naam: "Speelnatuur", tekst: "Een wilgenhut en boomstammen om op te klimmen.", href: "#tijdlijn", link: "Lees het plan" },
    picknick: { x: -11, z: -2.4, r: 1.7, at: 0.58, vlak: true, naam: "Picknickplek", tekst: "Tafels in de schaduw, om te pauzeren met wat je net geplukt hebt.", href: "#tijdlijn", link: "Lees het plan" },
    boomgaard: { x: -4.6, z: -10.6, r: 3.0, at: 0.2, naam: "Hoogstamboomgaard", tekst: "Rijen appel, peer en kers: fruit voor de hele buurt.", href: "#muur", link: "Claim een fruitboom" },
    poel: { x: POEL.x, z: POEL.z, r: POEL.r, at: 0.0, naam: "De poel", tekst: "Water voor kikkers, libellen en vogels, en koelte op hete dagen.", href: "#tijdlijn", link: "Lees het plan" },
  };
  Object.entries(PLEK).forEach(([k, P]) => { if (k !== "poel") { P.x *= F; P.z *= F; } });
  PLEK.boomgaard.r = 5.5;
  const WEIDES = [{ x: -6.4, z: 12, r: 2.4 }, { x: 11.6, z: 7.4, r: 2.4 }, { x: 6.6, z: 10.6, r: 2.0 }, { x: -12.4, z: -6.6, r: 1.9 }, { x: 12.4, z: -6.8, r: 1.8 }, { x: 2.4, z: -3.8, r: 1.4 }, { x: -1, z: 12.6, r: 1.6 }, { x: 13.4, z: 0.6, r: 1.3 }, { x: -13.2, z: 1.4, r: 1.2 }]
    .map((W) => ({ x: W.x * F, z: W.z * F, r: W.r * 1.7 }));
  const d2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const opPad = (x, z, m = 0) => padAfst(x, z) < 0.6 + m;
  const inPoel = (x, z, m = 0) => d2(POEL, x, z) < POEL.r + m;
  const plekken = Object.values(PLEK);
  const opPlek = (x, z, m = 0) => plekken.some((P) => d2(P, x, z) < P.r + m);
  const opVlak = (x, z, m = 0) => plekken.some((P) => P.vlak && d2(P, x, z) < P.r + m);
  const inWeide = (x, z) => WEIDES.some((W) => d2(W, x, z) < W.r);
  const opEiland = (x, z, m = 0) => Math.hypot(x, z) < R - m;

  // ---------- open plekken om te spelen: letters, kratten-torens, schansen ----------
  const padRichting = (i) => { const a = hoofdPad[i], b = hoofdPad[i + 4]; return Math.atan2(b.x - a.x, b.z - a.z); };
  const naastPad = (i, d) => { const a = hoofdPad[i], r = padRichting(i); return { x: a.x + Math.cos(r) * d, z: a.z - Math.sin(r) * d, rot: r }; };
  const LETTERPLEK = naastPad(300, -7), TORENS = [naastPad(170, 4.5), naastPad(420, -4.5), naastPad(540, 4.5)], SCHANSEN = [{ i: 360 }, { i: 480 }];
  SCHANSEN.forEach((S) => Object.assign(S, hoofdPad[S.i], { rot: padRichting(S.i) }));
  const OPEN = [{ x: LETTERPLEK.x, z: LETTERPLEK.z, r: 8 }, ...TORENS.map((T) => ({ x: T.x, z: T.z, r: 2.6 })), ...SCHANSEN.map((S) => ({ x: S.x, z: S.z, r: 3.5 }))];
  const inOpen = (x, z, m = 0) => OPEN.some((O) => d2(O, x, z) < O.r + m);

  // ---------- het terrein: zachte heuvels zoals bij Bruno, vlak bij de gebouwen, een kuil voor de poel ----------
  const HEUVELS = [];
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, r0 = Math.sqrt(rnd()) * (R - 5); HEUVELS.push({ x: Math.cos(a) * r0, z: Math.sin(a) * r0, r: 3.5 + rnd() * 5, h: (rnd() < 0.8 ? 1 : -0.6) * (0.5 + rnd() * 1.3) }); }
  function hoogte(x, z) {
    const d = Math.hypot(x, z);
    let h = 0.25 * Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17 - 0.4) + 0.15 * Math.sin(x * 0.53 - z * 0.41);
    for (const H of HEUVELS) { const k = 1 - (((x - H.x) ** 2 + (z - H.z) ** 2) / (H.r * H.r)); if (k > 0) h += H.h * k * k; }
    for (const P of plekken) if (P !== PLEK.poel) h *= smooth((d2(P, x, z) - P.r - 0.3) / 3);
    for (const O of OPEN) h *= smooth((d2(O, x, z) - O.r * 0.7) / 3);
    h *= smooth((R - 1.2 - d) / 5); // de rand loopt vlak uit naar de grondlagen
    const pd = d2(POEL, x, z), pk = pd / POEL.r;
    h = h * smooth((pk - 1) / 0.8) - (pk < 1.15 ? 0.75 * (1 - Math.min(1, pk / 1.15) ** 2) : 0);
    return h;
  }

  // ---------- de bovenkant: geschilderde grond ----------
  const S = klein ? 1024 : 2048, gc = document.createElement("canvas"); gc.width = gc.height = S;
  const g = gc.getContext("2d");
  const px = (v) => ((v / R + 1) / 2) * S, pr = (r) => (r / R) * S / 2;
  g.fillStyle = "#86a03a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < (klein ? 30000 : 90000); i++) {
    g.fillStyle = pick(["#7c9634", "#93ac40", "#a2b548", "#738c30", "#b0b850"]);
    g.globalAlpha = 0.5; g.fillRect(rnd() * S, rnd() * S, (2 + rnd() * 5) * S / 1024, (1 + rnd() * 2) * S / 1024);
  }
  g.globalAlpha = 1;
  WEIDES.forEach((W) => { g.fillStyle = "#c2b852"; g.beginPath(); g.arc(px(W.x), px(W.z), pr(W.r * 1.05), 0, 7); g.fill(); });
  const lijn = (w, kleur) => PADEN.forEach((c) => { const pts = c.getSpacedPoints(200); g.strokeStyle = kleur; g.lineWidth = pr(w); g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, px(p.x), px(p.z))); g.stroke(); });
  lijn(1.35, "#c98a4f"); lijn(1.05, "#e2a465"); lijn(0.4, "#eeb878");
  plekken.forEach((P) => {
    if (!P.vlak) return;
    g.fillStyle = "#d9bf92"; g.beginPath(); g.arc(px(P.x), px(P.z), pr(P.r), 0, 7); g.fill();
    // tegels zoals bij een plein
    g.strokeStyle = "rgba(150,110,70,.35)"; g.lineWidth = Math.max(1, S / 1024);
    g.save(); g.beginPath(); g.arc(px(P.x), px(P.z), pr(P.r), 0, 7); g.clip();
    const st = pr(0.45);
    for (let x = px(P.x - P.r); x < px(P.x + P.r); x += st) { g.beginPath(); g.moveTo(x, px(P.z - P.r)); g.lineTo(x, px(P.z + P.r)); g.stroke(); }
    for (let y = px(P.z - P.r); y < px(P.z + P.r); y += st) { g.beginPath(); g.moveTo(px(P.x - P.r), y); g.lineTo(px(P.x + P.r), y); g.stroke(); }
    g.restore();
  });
  g.fillStyle = "#5f7a2e"; g.beginPath(); g.arc(px(POEL.x), px(POEL.z), pr(POEL.r + 0.4), 0, 7); g.fill();
  const grondTex = new THREE.CanvasTexture(gc); grondTex.colorSpace = THREE.SRGBColorSpace; grondTex.anisotropy = 4;

  const eiland = new THREE.Group(); scene.add(eiland);
  const topGeo = new THREE.RingGeometry(0.001, R, 200, klein ? 70 : 110);
  { const pa = topGeo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, hoogte(pa.getX(i), -pa.getY(i))); topGeo.computeVertexNormals(); }
  const top = new THREE.Mesh(topGeo, new THREE.MeshLambertMaterial({ map: grondTex }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; eiland.add(top);

  // de zijkant: grondlagen als doorsnede
  const lagen = [[0.9, R, "#4a3324"], [1.4, R * 0.985, "#7a4f30"], [1.8, R * 0.965, "#a8693b"], [1.2, R * 0.94, "#c88a52"]];
  let y0 = 0;
  lagen.forEach(([h, r, c], i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(i ? lagen[i - 1][1] * 0.995 : R, r, h, 128, 1, true), new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    m.position.y = y0 - h / 2; y0 -= h; eiland.add(m);
  });
  const kegel = new THREE.Mesh(new THREE.ConeGeometry(R * 0.94, 11, 13, 3), new THREE.MeshLambertMaterial({ color: "#6b4630", flatShading: true }));
  kegel.rotation.x = Math.PI; kegel.position.y = y0 - 5.5; eiland.add(kegel);
  { const p = kegel.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 5.4) { p.setX(i, p.getX(i) * (0.9 + rnd() * 0.2)); p.setZ(i, p.getZ(i) * (0.9 + rnd() * 0.2)); }
    kegel.geometry.computeVertexNormals(); }
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,.35)"); grad.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
  const onder = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  onder.rotation.x = -Math.PI / 2; onder.position.y = -26; scene.add(onder);

  // ---------- licht ----------
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x6b5137, 1.5); scene.add(hemi);
  const zon = new THREE.DirectionalLight(0xffd6a6, 2.6);
  zon.position.set(-13, 20, 10); zon.castShadow = true;
  zon.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048);
  Object.assign(zon.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 });
  zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.04; scene.add(zon); scene.add(zon.target);
  const ZONRICHTING = zon.position.clone().normalize();

  // ---------- gras en bloemen waaien in de wind ----------
  const U = { uT: { value: 0 }, uGras: { value: 0.3 }, uBloei: { value: 0 } };
  function waai(mat, groei, sterkte) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = U.uT; sh.uniforms.uGroei = U[groei];
      sh.vertexShader = "uniform float uT; uniform float uGroei;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        transformed *= vec3(${groei === "uGras" ? "1.0, uGroei, 1.0" : "uGroei"});
        vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
        #endif
        float w = sin(uT * 1.7 + ip.x * 0.6 + ip.z * 0.4) + 0.5 * sin(uT * 2.9 + ip.z);
        transformed.x += w * ${sterkte.toFixed(3)} * max(position.y, 0.0);`);
    };
  }
  const sprietGeo = new THREE.ConeGeometry(0.045, 0.32, 3, 1); sprietGeo.translate(0, 0.16, 0);
  { const c = [], p = sprietGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.55 + p.getY(i) * 1.5; c.push(k, k, k); } sprietGeo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); }
  const sprietMat = new THREE.MeshLambertMaterial({ vertexColors: true }); waai(sprietMat, "uGras", 0.25);
  const GRAS = klein ? 30000 : 80000;
  const gras = new THREE.InstancedMesh(sprietGeo, sprietMat, GRAS); gras.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), kl = new THREE.Color();
  for (let i = 0, n = 0; n < GRAS && i < GRAS * 6; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - 0.15), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (opPad(x, z, 0.05) || inPoel(x, z, 0.25) || opVlak(x, z, -0.15) || inOpen(x, z, -1.5)) continue;
    const w = inWeide(x, z);
    e.set((rnd() - 0.5) * 0.5, rnd() * 6.3, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
    gras.setMatrixAt(n, m4.compose(v.set(x, hoogte(x, z) - 0.02, z), q, s.set(1, (w ? 1.25 : 0.8) + rnd() * 0.6, 1)));
    gras.setColorAt(n, kl.set(pick(w ? ["#c9c25a", "#b7b84c", "#d6c766"] : ["#8fae3e", "#a3b844", "#7a9a35", "#b5bf4c"])));
    gras.count = ++n;
  }
  eiland.add(gras);
  const bloemGeo = new THREE.CircleGeometry(0.09, 5); bloemGeo.rotateX(-Math.PI / 2); bloemGeo.translate(0, 0.38, 0);
  const bloemMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); waai(bloemMat, "uBloei", 0.12);
  const BLOEM = klein ? 3500 : 6000, bloemen = new THREE.InstancedMesh(bloemGeo, bloemMat, BLOEM);
  for (let n = 0; n < BLOEM;) {
    const W = pick(WEIDES), a = rnd() * 6.3, r = Math.sqrt(rnd()) * W.r, x = W.x + Math.cos(a) * r, z = W.z + Math.sin(a) * r;
    if (!opEiland(x, z, 0.3) || opPad(x, z, 0.1)) continue;
    e.set((rnd() - 0.5) * 0.4, rnd() * 6.3, (rnd() - 0.5) * 0.4); q.setFromEuler(e);
    bloemen.setMatrixAt(n, m4.compose(v.set(x, hoogte(x, z), z), q, s.setScalar(0.7 + rnd() * 0.6)));
    bloemen.setColorAt(n++, kl.set(pick(["#ffffff", "#fff3b0", "#f6c22e", "#e86f8f", "#b06ad1", "#ff8a3d", "#ffffff"])));
  }
  eiland.add(bloemen);

  // ---------- de poel ----------
  const water = new THREE.Mesh(new THREE.CircleGeometry(POEL.r, 64), new THREE.MeshBasicMaterial({ color: "#3aa7a4" }));
  water.rotation.x = -Math.PI / 2; water.position.set(POEL.x, -0.12, POEL.z); water.material.transparent = true; water.material.opacity = 0.82; eiland.add(water);
  const diep = new THREE.Mesh(new THREE.CircleGeometry(POEL.r * 0.55, 48), new THREE.MeshBasicMaterial({ color: "#2b8a93" }));
  diep.rotation.x = -Math.PI / 2; diep.position.set(POEL.x + 0.2, -0.115, POEL.z + 0.1); diep.material.transparent = true; diep.material.opacity = 0.5; eiland.add(diep);
  const schuim = [0.98, 0.86, 0.74].map((k, i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(POEL.r * k - 0.06, POEL.r * k, 64, 1, i * 1.3, Math.PI * (1.2 - i * 0.25)), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 - i * 0.2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(POEL.x, -0.11, POEL.z); eiland.add(m); return m;
  });
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.18, 7, 0.4, 5.6), new THREE.MeshLambertMaterial({ color: "#5c8f3a" }));
    const a = rnd() * 6.3, r = 0.6 + rnd() * 1.1; l.rotation.x = -Math.PI / 2; l.position.set(POEL.x + Math.cos(a) * r, -0.105, POEL.z + Math.sin(a) * r); eiland.add(l);
  }

  // ---------- bomen en struiken: wolken van bladkaartjes met gebakken licht ----------
  const bc = document.createElement("canvas"); bc.width = bc.height = 64;
  const bg = bc.getContext("2d"); bg.fillStyle = "#fff";
  bg.beginPath(); bg.moveTo(32, 2); bg.quadraticCurveTo(62, 26, 32, 62); bg.quadraticCurveTo(2, 26, 32, 2); bg.fill();
  const bladTex = new THREE.CanvasTexture(bc);
  const bladMat = new THREE.MeshBasicMaterial({ map: bladTex, alphaTest: 0.5, side: THREE.DoubleSide });
  const kaartKeer = klein ? 0.6 : 1;
  const SOORTEN = {
    hoog: { h: [1.5, 1.9], r: [1.15, 1.45], kaart: 200, dur: 0.55, naam: ["Walnoot", "Tamme kastanje", "Hoogstam appel", "Hoogstam peer", "Linde"] },
    laag: { h: [0.9, 1.2], r: [0.75, 0.95], kaart: 120, dur: 0.4, naam: ["Mispel", "Kweepeer", "Pruim", "Moerbei", "Kers"] },
    struik: { h: [0.25, 0.35], r: [0.45, 0.6], kaart: 50, dur: 0.25, naam: ["Zwarte bes", "Honingbes", "Kruisbes", "Hazelaar", "Vlier"] },
  };
  const KLEUREN = ["#5f8f3a", "#6e9c3c", "#4f7d34", "#82a841", "#5f8f3a", "#6e9c3c", "#4f7d34", "#82a841", "#d8a93a", "#e58aa8"];
  const bomen = [];
  const vrij = (x, z, r) => opEiland(x, z, 0.5) && !inOpen(x, z, r) && !opPad(x, z, r * 0.6) && !inPoel(x, z, r * 0.7) && !opPlek(x, z, r * 0.6) && !inWeide(x, z) && bomen.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.8);
  { // de boomgaard: rijen hoogstam
    const B = PLEK.boomgaard;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = B.x + i * 2.2 + j * 0.3, z = B.z + j * 2.2 - i * 0.3;
      if (!opEiland(x, z, 0.8)) continue;
      bomen.push({ soort: "laag", x, z, r: 0.85, h: 1.1, kleur: pick(["#6e9c3c", "#5f8f3a", "#82a841", "#e58aa8"]), start: 0.16 + rnd() * 0.08, dur: 0.4, naam: pick(["Hoogstam appel", "Hoogstam peer", "Kers"]) });
    }
  }
  for (const [soort, aantal] of [["hoog", 50], ["laag", 70], ["struik", 140]]) {
    const K = SOORTEN[soort];
    for (let i = 0, n = 0; n < aantal && i < 20000; i++) {
      const a = rnd() * 6.3, r0 = Math.sqrt(rnd()) * R, x = Math.cos(a) * r0, z = Math.sin(a) * r0, r = mix(K.r[0], K.r[1], rnd());
      if (!vrij(x, z, r)) continue;
      bomen.push({ soort, x, z, r, h: mix(K.h[0], K.h[1], rnd()), kleur: soort === "struik" ? pick(["#4f7d34", "#6b9a3c", "#5f8f3a", "#3f6b30"]) : pick(KLEUREN), start: 0.2 + rnd() * 0.14, dur: K.dur * (0.8 + rnd() * 0.4), naam: pick(K.naam) });
      n++;
    }
  }
  bomen.forEach((b) => (b.y = hoogte(b.x, b.z) - 0.05));
  const kaarten = [];
  bomen.forEach((b, bi) => {
    const N = Math.round(SOORTEN[b.soort].kaart * kaartKeer);
    for (let j = 0; j < N; j++) {
      const u = rnd() * 2 - 1, th = rnd() * 6.3, rr = Math.cbrt(rnd());
      kaarten.push([bi, Math.sqrt(1 - u * u) * Math.cos(th) * rr * b.r, u * rr * b.r * 0.8, Math.sqrt(1 - u * u) * Math.sin(th) * rr * b.r, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, (b.soort === "struik" ? 0.28 : 0.34) * (0.8 + rnd() * 0.5) / Math.sqrt(kaartKeer)]);
    }
  });
  const blad = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bladMat, kaarten.length);
  blad.castShadow = true;
  blad.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bladTex, alphaTest: 0.5 });
  kaarten.forEach(([bi, ox, oy, oz], k) => {
    const b = bomen[bi], len = Math.hypot(ox, oy, oz) || 1;
    const zonkant = (ox * ZONRICHTING.x + oy * ZONRICHTING.y + oz * ZONRICHTING.z) / len;
    blad.setColorAt(k, kl.set(b.kleur).multiplyScalar(0.62 + 0.3 * (zonkant * 0.5 + 0.5) + 0.25 * (oy / b.r) + (rnd() - 0.5) * 0.12));
  });
  eiland.add(blad);
  const stamGeo = new THREE.CylinderGeometry(0.07, 0.13, 1, 6); stamGeo.translate(0, 0.5, 0);
  const hout = new THREE.MeshLambertMaterial({ color: "#c58b55" }), donkerHout = new THREE.MeshLambertMaterial({ color: "#6e4a33" });
  const stammen = new THREE.InstancedMesh(stamGeo, donkerHout, bomen.length);
  stammen.castShadow = true; eiland.add(stammen);
  const groeiVan = (b, p) => { const k = (p - b.start) / b.dur; return k <= 0 ? 0 : 0.18 + 0.82 * (1 - Math.pow(1 - clamp(k), 2)); };
  function bomenOp(p) {
    bomen.forEach((b, i) => {
      const gr = groeiVan(b, p); b.gr = gr;
      stammen.setMatrixAt(i, m4.compose(v.set(b.x, b.y, b.z), q.identity(), s.set(gr || 1e-4, (b.soort === "struik" ? b.h : b.h * gr) || 1e-4, gr || 1e-4)));
    });
    kaarten.forEach(([bi, ox, oy, oz, rx, ry, rz, gt], k) => {
      const b = bomen[bi], gr = b.gr, cy = b.y + (b.soort === "struik" ? b.h : b.h * gr) + b.r * 0.55 * gr;
      e.set(rx, ry, rz); q.setFromEuler(e);
      blad.setMatrixAt(k, m4.compose(v.set(b.x + ox * gr, cy + oy * gr, b.z + oz * gr), q, s.setScalar(gt * Math.max(gr, 1e-4))));
    });
    stammen.instanceMatrix.needsUpdate = true; blad.instanceMatrix.needsUpdate = true;
  }

  // ---------- gebouwen en plekken ----------
  const dak = new THREE.MeshLambertMaterial({ color: "#3f5a3a" }), steen = new THREE.MeshLambertMaterial({ color: "#e3d2b4" }), wit = new THREE.MeshLambertMaterial({ color: "#f4efe1" }), geel = new THREE.MeshLambertMaterial({ color: "#f2c230" }), aarde = new THREE.MeshLambertMaterial({ color: "#5a3a26" });
  const blok = (G, w, h, d, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m; };
  const BOUW = [], GLOED = [];
  const zet = (P, G, ry, schaduw = true) => {
    G.position.set(P.x, hoogte(P.x, P.z), P.z); G.rotation.y = ry;
    if (schaduw) G.traverse((m) => { if (m.isMesh && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } });
    eiland.add(G); BOUW.push({ G, P });
  };
  { // entree: poort met naambord en een zitcirkel van boomstammen
    const G = new THREE.Group();
    [-1.1, 1.1].forEach((x) => blok(G, 0.16, 1.7, 0.16, donkerHout, x, 0.85, -1.4));
    blok(G, 2.6, 0.14, 0.18, donkerHout, 0, 1.72, -1.4);
    const bc2 = document.createElement("canvas"); bc2.width = 512; bc2.height = 96; const bx = bc2.getContext("2d");
    bx.fillStyle = "#f4efe1"; bx.fillRect(0, 0, 512, 96); bx.fillStyle = "#14291f"; bx.font = "800 46px Bricolage Grotesque, sans-serif"; bx.textAlign = "center"; bx.textBaseline = "middle"; bx.fillText("De Steinse Meent", 256, 50);
    const bt = new THREE.CanvasTexture(bc2); bt.colorSpace = THREE.SRGBColorSpace;
    const bord = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.38), new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide })); bord.position.set(0, 1.42, -1.38); G.add(bord);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 10), hout); st.position.set(Math.cos(a) * 1.15, 0.17, Math.sin(a) * 1.15 + 0.2); G.add(st); }
    { // een groot welkomstbord in de talen die je in Stein hoort
      const c = document.createElement("canvas"); c.width = 512; c.height = 640; const x = c.getContext("2d");
      x.fillStyle = "#f4efe1"; x.fillRect(0, 0, 512, 640); x.fillStyle = "#6e1e82"; x.fillRect(0, 0, 512, 18);
      x.fillStyle = "#14291f"; x.textAlign = "center"; x.font = "800 62px Bricolage Grotesque, sans-serif"; x.fillText("Welkom", 256, 96);
      x.font = "600 38px Montserrat, sans-serif"; ["Wilkóm", "Welcome", "Willkommen", "Bienvenue", "Hoş geldiniz", "Marhaban", "Witaj", "Bem-vindo"].forEach((w, i) => { x.fillStyle = ["#6e1e82", "#14291f", "#0a7aa0", "#14291f"][i % 4]; x.fillText(w, 256, 168 + i * 56); });
      const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace;
      const bord2 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.875), new THREE.MeshLambertMaterial({ map: t2, side: THREE.DoubleSide })); bord2.position.set(2.1, 1.55, 0.2); bord2.rotation.y = -0.5; G.add(bord2);
      blok(G, 0.1, 2.5, 0.1, donkerHout, 2.1 - 0.68, 1.25, 0.2 - 0.37, -0.5); blok(G, 0.1, 2.5, 0.1, donkerHout, 2.1 + 0.68, 1.25, 0.2 + 0.37, -0.5);
    }
    zet(PLEK.entree, G, 0.9);
  }
  { // leercentrum
    const G = new THREE.Group();
    blok(G, 2.8, 1.2, 1.6, hout, 0, 0.6, 0);
    const vorm = new THREE.Shape([new THREE.Vector2(-0.98, 0), new THREE.Vector2(0.98, 0), new THREE.Vector2(0, 0.8)]);
    const kapGeo = new THREE.ExtrudeGeometry(vorm, { depth: 3.0, bevelEnabled: false }); kapGeo.translate(0, 0, -1.5); kapGeo.rotateY(Math.PI / 2);
    const kap = new THREE.Mesh(kapGeo, dak); kap.position.y = 1.2; G.add(kap);
    const raam = blok(G, 1.6, 0.5, 0.02, new THREE.MeshBasicMaterial({ color: "#e8d6b0" }), 0, 0.66, 0.81); GLOED.push(raam.material);
    const lamp = new THREE.PointLight(0xffb45a, 0, 7, 1.6); lamp.position.set(0, 0.9, 1.5); G.add(lamp); GLOED.push(lamp);
    blok(G, 3, 0.08, 0.8, steen, 0, 0.04, 1.2);
    zet(PLEK.leer, G, 0.35);
  }
  { // amfitheater
    const G = new THREE.Group();
    [[1.8, 0.4], [1.4, 0.27], [1.0, 0.14]].forEach(([r, h]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, false, 0, Math.PI), steen); t.position.y = h / 2; G.add(t); });
    const vloer = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 32), steen); vloer.position.y = 0.02; G.add(vloer);
    zet(PLEK.amfi, G, Math.PI * 0.35);
  }
  { // kas
    const G = new THREE.Group();
    const glasMat = new THREE.MeshLambertMaterial({ color: "#d9f1ec", transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    const glas = blok(G, 2, 1, 1.2, glasMat, 0, 0.5, 0);
    const nok = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2, 3, 1, true), glasMat); nok.rotation.z = Math.PI / 2; nok.position.y = 1.18; nok.scale.set(0.55, 1, 0.86); G.add(nok);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(glas.geometry), new THREE.LineBasicMaterial({ color: "#ffffff" })); frame.position.copy(glas.position); G.add(frame);
    const gloed = new THREE.PointLight(0xffd27a, 0, 5, 1.6); gloed.position.set(0, 0.6, 0); G.add(gloed); GLOED.push(gloed);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshLambertMaterial({ color: pick(["#4f7d34", "#74a23f", "#e86f4a"]) })); b.position.set(-0.8 + i * 0.2, 0.15, (i % 2 ? 0.27 : -0.27)); b.castShadow = true; G.add(b); }
    zet(PLEK.kas, G, -0.5, false);
  }
  { // kweekbedden
    const G = new THREE.Group();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = -0.8 + j * 1.6, z = -1.1 + i * 1.1;
      blok(G, 1.3, 0.26, 0.7, hout, x, 0.13, z); blok(G, 1.18, 0.02, 0.58, aarde, x, 0.27, z);
      for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshLambertMaterial({ color: pick(["#5f8f3a", "#82a841", "#e8783a", "#c0392b"]) })); b.position.set(x - 0.45 + k * 0.22, 0.32, z + (k % 2 ? 0.12 : -0.12)); G.add(b); }
    }
    zet(PLEK.moes, G, 0.2);
  }
  { // bijenkasten en een insectenhotel
    const G = new THREE.Group();
    [-0.7, 0, 0.7].forEach((x) => { blok(G, 0.46, 0.5, 0.46, wit, x, 0.25, 0.3); blok(G, 0.54, 0.08, 0.54, geel, x, 0.54, 0.3); });
    blok(G, 1.1, 1.2, 0.3, hout, 0, 0.6, -0.6);
    for (let i = 0; i < 12; i++) { const g2 = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), new THREE.MeshBasicMaterial({ color: "#3a2618" })); g2.position.set(-0.4 + (i % 4) * 0.27, 0.25 + Math.floor(i / 4) * 0.32, -0.44); G.add(g2); }
    zet(PLEK.bijen, G, -2.4);
  }
  { // compostbakken
    const G = new THREE.Group();
    [-0.9, 0, 0.9].forEach((x) => { blok(G, 0.8, 0.55, 0.8, hout, x, 0.275, 0); blok(G, 0.68, 0.02, 0.68, aarde, x, 0.5, 0); });
    zet(PLEK.compost, G, 0.6);
  }
  { // speelnatuur: wilgenhut en boomstammen
    const G = new THREE.Group();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (i === 0) continue; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 2.1, 5), new THREE.MeshLambertMaterial({ color: "#8a9a3a" })); t.position.set(Math.cos(a) * 0.45, 0.95, Math.sin(a) * 0.45); t.rotation.set(Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45); G.add(t); }
    [[1.2, 0.4, 0.3], [-0.2, 1.3, 1.2], [0.9, -1.1, -0.8]].forEach(([x, z, ry]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.5, 10), donkerHout); l.rotation.set(0, ry, Math.PI / 2); l.position.set(x, 0.2, z); G.add(l); });
    zet(PLEK.speel, G, 0);
  }
  { // picknicktafels
    const G = new THREE.Group();
    [[-0.6, -0.4], [0.7, 0.6]].forEach(([x, z]) => {
      blok(G, 1.4, 0.06, 0.6, hout, x, 0.52, z); blok(G, 1.4, 0.05, 0.22, hout, x, 0.3, z - 0.5); blok(G, 1.4, 0.05, 0.22, hout, x, 0.3, z + 0.5);
      [-0.55, 0.55].forEach((dx) => blok(G, 0.06, 0.5, 1.1, donkerHout, x + dx, 0.25, z));
    });
    zet(PLEK.picknick, G, 0.4);
  }

  // ---------- lantaarns langs het pad (gloeien 's nachts) ----------
  const lantaarnKap = new THREE.MeshBasicMaterial({ color: "#f3e4c0" });
  const halo = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr2 = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr2.addColorStop(0, "rgba(255,200,110,.9)"); gr2.addColorStop(1, "rgba(255,200,110,0)"); x.fillStyle = gr2; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const haloMat = new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const LANTAARNS = [];
  for (let i = 30; i < hoofdPad.length - 20; i += 26) {
    const p = hoofdPad[i], nx = hoofdPad[i + 1].z - p.z, nz = -(hoofdPad[i + 1].x - p.x), l = Math.hypot(nx, nz) || 1, kant = (i / 26) % 2 ? 1 : -1;
    const x = p.x + (nx / l) * 1.0 * kant, z = p.z + (nz / l) * 1.0 * kant;
    if (opPlek(x, z) || inPoel(x, z, 0.3)) continue;
    const G = new THREE.Group(); G.position.set(x, hoogte(x, z), z); LANTAARNS.push({ x, z });
    blok(G, 0.08, 1.1, 0.08, new THREE.MeshLambertMaterial({ color: "#2a2522" }), 0, 0.55, 0).castShadow = true;
    blok(G, 0.2, 0.24, 0.2, lantaarnKap, 0, 1.2, 0);
    const sp = new THREE.Sprite(haloMat); sp.scale.setScalar(1.6); sp.position.y = 1.2; G.add(sp);
    eiland.add(G);
  }

  // ---------- ruitjes boven de plekken (zoals bij Bruno: rij erheen of klik erop) ----------
  const ruit = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.translate(32, 32); x.rotate(Math.PI / 4); x.fillStyle = "#14291f"; x.fillRect(-17, -17, 34, 34); x.fillStyle = "#fff"; x.fillRect(-13, -13, 26, 26); x.fillStyle = "#14291f"; x.fillRect(-6, -6, 12, 12); return new THREE.CanvasTexture(c); })();
  const ruitMat = new THREE.SpriteMaterial({ map: ruit, transparent: true, depthTest: false });
  const RUITEN = plekken.map((P) => { const sp = new THREE.Sprite(ruitMat); sp.scale.setScalar(1.15); sp.position.set(P.x, 2.9 + hoogte(P.x, P.z), P.z); sp.userData.y0 = 2.9 + hoogte(P.x, P.z); sp.renderOrder = 10; sp.userData.P = P; eiland.add(sp); return sp; });

  // ---------- dwarrelende blaadjes ----------
  const DW = klein ? 260 : 600, dwPos = new Float32Array(DW * 3), dwKleur = new Float32Array(DW * 3), dwZaad = [];
  for (let i = 0; i < DW; i++) { dwZaad.push([rnd() * 6.3, 2 + rnd() * (R + 4), rnd() * 9, 0.2 + rnd() * 0.4]); kl.set(pick(["#ff8a3d", "#f6c22e", "#e86f8f", "#ffffff", "#ffe9b0", "#d9532f"])); dwKleur.set([kl.r, kl.g, kl.b], i * 3); }
  const dwGeo = new THREE.BufferGeometry();
  dwGeo.setAttribute("position", new THREE.BufferAttribute(dwPos, 3)); dwGeo.setAttribute("color", new THREE.BufferAttribute(dwKleur, 3));
  const rc = document.createElement("canvas"); rc.width = rc.height = 32; const rg = rc.getContext("2d"); rg.fillStyle = "#fff"; rg.fillRect(6, 10, 20, 12);
  const dwarrel = new THREE.Points(dwGeo, new THREE.PointsMaterial({ size: 0.2, map: new THREE.CanvasTexture(rc), vertexColors: true, transparent: true, alphaTest: 0.4 }));
  scene.add(dwarrel);
  function dwarrelOp(t) {
    for (let i = 0; i < DW; i++) {
      const [a, r, h0, sp] = dwZaad[i];
      dwPos[i * 3] = Math.cos(a + t * 0.05) * r + Math.sin(t * 0.7 + i) * 0.4;
      dwPos[i * 3 + 1] = 9 - ((h0 + t * sp) % 12);
      dwPos[i * 3 + 2] = Math.sin(a + t * 0.05) * r + Math.cos(t * 0.5 + i) * 0.4;
    }
    dwGeo.attributes.position.needsUpdate = true;
  }

  // ---------- dag en nacht ----------
  const DAG = { hemi: new THREE.Color(0xfff1dc), grond: new THREE.Color(0x6b5137), zon: new THREE.Color(0xffd6a6), water: new THREE.Color("#3aa7a4"), raam: new THREE.Color("#e8d6b0") };
  const NACHT = { hemi: new THREE.Color(0x5a78a8), grond: new THREE.Color(0x1b1d29), zon: new THREE.Color(0x9fb4ff), water: new THREE.Color("#1f5f73"), raam: new THREE.Color("#ffcf6a") };
  let nacht = donker() ? 1 : 0, laatsteN = -1;
  function lichtOp(n, zonHoek) {
    hemi.color.copy(DAG.hemi).lerp(NACHT.hemi, n); hemi.groundColor.copy(DAG.grond).lerp(NACHT.grond, n); hemi.intensity = mix(1.5, 0.75, n);
    zon.color.copy(DAG.zon).lerp(NACHT.zon, n); zon.intensity = mix(2.6, 0.55, n);
    zon.position.set(Math.cos(zonHoek) * -18, 15 + Math.sin(zonHoek) * 7, 10 + Math.sin(zonHoek) * 6);
    bladMat.color.setScalar(mix(1, 0.42, n)); bloemMat.color.setScalar(mix(1, 0.55, n));
    water.material.color.copy(DAG.water).lerp(NACHT.water, n); diep.material.color.copy(DAG.water).lerp(NACHT.water, n).multiplyScalar(0.85);
    GLOED.forEach((l) => (l.isLight ? (l.intensity = n * 10) : l.color.copy(DAG.raam).lerp(NACHT.raam, n)));
    haloMat.opacity = n * 0.9; lantaarnKap.color.setScalar(mix(0.95, 1.6, n));
    renderer.toneMappingExposure = mix(1.05, 1.15, n);
    if (Math.abs(n - laatsteN) > 0.01) { laatsteN = n; wereld.style.setProperty("--nacht", n.toFixed(2)); }
  }

  // ---------- camera ----------
  // zoals bij Bruno hangt de camera vast schuin boven de kruiwagen en draait hij niet mee.
  // Bij binnenkomst begint hij hoog boven het hele eiland en zakt hij in de groeitijd naar de wagen.
  const CAM_AZ = 0.55, CAM_EL = 0.62, CAM_D = 13, CAM = new THREE.Vector3(Math.sin(CAM_AZ) * Math.cos(CAM_EL) * CAM_D, Math.sin(CAM_EL) * CAM_D, Math.cos(CAM_AZ) * Math.cos(CAM_EL) * CAM_D);
  const camPos = new THREE.Vector3(), camKijk = new THREE.Vector3(), wilPos = new THREE.Vector3(), wilKijk = new THREE.Vector3(), boven = new THREE.Vector3();
  let camKlaar = false;
  function cameraOp(dt, calm) {
    const asp = camera.aspect, ver = asp < 1 ? Math.min(1.6, 0.9 / asp) : 1;
    const dichtbij = (spelen ? 1 : 1.35) * (asp < 1 ? 1.2 : 1); // in rust iets verder weg, zodat je om je heen ziet
    const k = calm ? 1 : smooth((prog - 0.12) / 0.6); // 0 = boven het eiland, 1 = bij de wagen
    boven.set(Math.sin(CAM_AZ) * 0.55, 1, Math.cos(CAM_AZ) * 0.55).normalize().multiplyScalar(R * 4.4 * ver);
    const ky = trekker.position.y;
    wilPos.set(K.x + CAM.x * dichtbij, ky + CAM.y * dichtbij, K.z + CAM.z * dichtbij).lerp(boven, 1 - k);
    wilKijk.set(K.x * k, (ky + 0.3) * k, K.z * k);
    const a = calm || !camKlaar ? 1 : 1 - Math.exp(-dt * (spelen ? 5 : 3)); camKlaar = true;
    camPos.lerp(wilPos, a); camKijk.lerp(wilKijk, calm || a === 1 ? 1 : 1 - Math.exp(-dt * 9));
    camera.position.copy(camPos); camera.lookAt(camKijk.x, camKijk.y + eiland.position.y, camKijk.z);
    // de schaduw volgt waar je kijkt, dan blijft hij scherp op een groot eiland
    zon.target.position.set(camKijk.x, 0, camKijk.z); zon.position.add(zon.target.position);
    const ext = mix(R + 2, 20, k);
    if (Math.abs(zon.shadow.camera.right - ext) > 0.5) { Object.assign(zon.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); zon.shadow.camera.updateProjectionMatrix(); }
  }
  let spelen = false, prog = 0;
  function maat() {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // de tekst staat links (breed) of bovenin (smal): het eiland schuift naar rechts of omlaag
    if (spelen) camera.clearViewOffset();
    else if (w / h >= 1.1) camera.setViewOffset(w, h, -w * 0.14, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.14, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", maat); maat();
  let zichtbaar = true;
  new IntersectionObserver(([en]) => { zichtbaar = en.isIntersecting; }).observe(wereld);

  // ---------- kaartjes ----------
  const tip = document.createElement("div"); tip.className = "tip3d"; tip.hidden = true; wereld.appendChild(tip);
  const kaart = document.createElement("div"); kaart.className = "kaart3d"; kaart.hidden = true; kaart.setAttribute("role", "dialog"); kaart.setAttribute("aria-live", "polite");
  wereld.appendChild(kaart);
  let kaartVan = null;
  function toonKaart(titel, sub, tekst, href, link) {
    kaart.innerHTML = `<p class="mono">${sub}</p><h3>${titel}</h3><p>${tekst}</p><a class="knop" href="${href}">${link}</a><button type="button" class="kaart-sluit" aria-label="Sluiten">×</button>`;
    kaart.querySelector(".kaart-sluit").addEventListener("click", () => { kaart.hidden = true; kaartVan = "dicht"; });
    kaart.hidden = false;
  }
  const toonPlek = (P) => { kaartVan = P; toonKaart(P.naam, "Plek in de Meent", P.tekst, P.href, P.link); };
  // zoals bij Bruno: rij je bij een plek, dan zweeft er een label boven met Enter. Tik of Enter opent het kaartje.
  const vraag = document.createElement("button"); vraag.type = "button"; vraag.className = "vraag3d"; vraag.hidden = true; wereld.appendChild(vraag);
  let vraagVan = null; const vraagV = new THREE.Vector3();
  vraag.addEventListener("click", () => { if (vraagVan) toonPlek(vraagVan); });
  function vraagOp() {
    const P = spelen && kaart.hidden ? vraagVan : null;
    vraag.hidden = !P; if (!P) return;
    if (vraag.dataset.naam !== P.naam) { vraag.dataset.naam = P.naam; vraag.innerHTML = `<span>${P.naam}</span><i aria-hidden="true"><b>⏎</b></i>`; vraag.setAttribute("aria-label", `Open ${P.naam}`); }
    vraagV.set(P.x, hoogte(P.x, P.z) + 2.2 + eiland.position.y, P.z).project(camera);
    vraag.style.transform = `translate(${((vraagV.x + 1) / 2) * cv.clientWidth}px, ${((1 - vraagV.y) / 2) * cv.clientHeight}px) translate(-50%, -100%)`;
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const richt = (ev) => { const r = cv.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); };
  let mijn = null, mijnGroei = 0;
  const mijnMat = new THREE.MeshBasicMaterial({ map: bladTex, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffd04a" });
  function plantMijn(pt) {
    if (mijn) eiland.remove(mijn);
    mijn = new THREE.Group(); mijn.position.set(pt.x, pt.y, pt.z);
    const st = new THREE.Mesh(stamGeo, donkerHout); st.scale.set(1, 1.6, 1); st.castShadow = true; mijn.add(st);
    for (let j = 0; j < 90; j++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), mijnMat), u = rnd() * 2 - 1, th = rnd() * 6.3, rr = Math.cbrt(rnd());
      c.position.set(Math.sqrt(1 - u * u) * Math.cos(th) * rr, 2 + u * rr * 0.8, Math.sqrt(1 - u * u) * Math.sin(th) * rr); c.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); c.castShadow = true; mijn.add(c);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.22, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; mijn.add(ring); mijn.userData.ring = ring;
    mijn.scale.setScalar(0.001); eiland.add(mijn); mijnGroei = 0;
    toonKaart("Een hoogstam appel", "Jouw boom", "In 2040 geeft hij <b>± 40 kg fruit per jaar</b> voor de buurt.", "#muur", "Claim hem op de Meentmuur");
    kaartVan = "boom";
  }
  const zichtbareRuiten = () => RUITEN.filter((r) => r.visible);
  let neer = null, laatsteTip = 0;
  cv.addEventListener("pointerdown", (ev) => { if (spelen) return; neer = { x: ev.clientX, y: ev.clientY, sleept: false }; });
  addEventListener("pointerup", (ev) => {
    if (neer && !neer.sleept && ev.target === cv) {
      richt(ev);
      const r = ray.intersectObjects(zichtbareRuiten())[0];
      if (r) toonPlek(r.object.userData.P);
      else { const h = ray.intersectObject(top)[0]; if (h && opEiland(h.point.x, h.point.z, 0.8)) plantMijn(h.point); }
    }
    neer = null;
  });
  cv.addEventListener("pointermove", (ev) => {
    if (spelen) return;
    if (neer) {
      const dx0 = Math.abs(ev.clientX - neer.x), dy0 = Math.abs(ev.clientY - neer.y);
      if (dx0 > 6 && (ev.pointerType !== "touch" || dy0 < dx0)) neer.sleept = true;
      tip.hidden = true; return;
    }
    const nu = performance.now(); if (nu - laatsteTip < 80 || ev.pointerType === "touch") return; laatsteTip = nu;
    richt(ev);
    const r = ray.intersectObjects(zichtbareRuiten())[0];
    let html2 = null;
    if (r) html2 = `<b>${r.object.userData.P.naam}</b><span class="mono">Klik voor uitleg</span>`;
    else { const h = ray.intersectObject(blad)[0]; if (h && h.instanceId != null) { const b = bomen[kaarten[h.instanceId][0]]; html2 = `<b>${b.naam}</b><span class="mono">${b.soort === "hoog" ? "Hoge boom" : b.soort === "laag" ? "Lage boom" : "Struik"}</span>`; } }
    cv.style.cursor = r ? "pointer" : "";
    if (html2) { const rr = cv.getBoundingClientRect(); tip.innerHTML = html2; tip.style.left = ev.clientX - rr.left + 16 + "px"; tip.style.top = ev.clientY - rr.top + 16 + "px"; tip.hidden = false; }
    else tip.hidden = true;
  });
  cv.addEventListener("pointerleave", () => (tip.hidden = true));

  let dagKlok = 0;
  const toets = {};
  const knop = document.getElementById("rijKnop");
  const stop = document.createElement("button"); stop.type = "button"; stop.className = "knop stopknop"; stop.textContent = "Stop met rijden"; wereld.appendChild(stop);
  function zetSpelen(aan) {
    spelen = aan; wereld.classList.toggle("spelen", aan); for (const k in toets) toets[k] = false;
    knop.setAttribute("aria-pressed", String(aan));
    tip.hidden = true; kaart.hidden = true; kaartVan = null; if (typeof hudOp === "function") hudOp();
    if (aan) { cv.focus({ preventScroll: true }); wereld.scrollIntoView({ block: "start" }); } else knop.focus({ preventScroll: true });
    maat();
  }
  knop.addEventListener("click", () => zetSpelen(!spelen));
  stop.addEventListener("click", () => zetSpelen(false));
  const RIJTOETS = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  addEventListener("keydown", (ev) => {
    const k = ev.key.toLowerCase();
    // zoals bij Bruno: druk op een pijltje of WASD terwijl de wereld in beeld is en je rijdt meteen
    if (!spelen) {
      const doel = ev.target, typt = doel && (doel.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(doel.tagName));
      if (typt || ev.metaKey || ev.ctrlKey || ev.altKey || !RIJTOETS.includes(k)) return;
      if (wereld.getBoundingClientRect().bottom < innerHeight * 0.6) return; // verder op de pagina scrollen de pijltjes gewoon
      zetSpelen(true);
    }
    if (ev.key === "Escape") return zetSpelen(false);
    if (ev.key === "Enter" && vraagVan && kaart.hidden && !ev.target.closest?.("a,input,textarea,select,.kaart3d,.vraag3d")) { ev.preventDefault(); return toonPlek(vraagVan); }
    if (RIJTOETS.includes(k)) { toets[k] = true; ev.preventDefault(); }
  });
  // telefoon en tablet: vier grote knoppen, ingedrukt houden om te rijden
  const pad = document.createElement("div"); pad.className = "rijpad"; pad.setAttribute("aria-label", "Bestuur de tractor");
  const pijl = (r) => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 6l7 10H5z" fill="currentColor" transform="rotate(${r} 12 12)"/></svg>`;
  [["arrowup", "Vooruit", 0], ["arrowleft", "Links", -90], ["arrowright", "Rechts", 90], ["arrowdown", "Achteruit", 180]].forEach(([k, naam, r]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "rijpad-" + naam.toLowerCase(); b.innerHTML = pijl(r) + `<span>${naam}</span>`;
    const aan = (ev) => { ev.preventDefault(); toets[k] = true; b.classList.add("in"); };
    const uit = () => { toets[k] = false; b.classList.remove("in"); };
    b.addEventListener("pointerdown", aan); b.addEventListener("pointerup", uit); b.addEventListener("pointerleave", uit); b.addEventListener("pointercancel", uit);
    b.addEventListener("contextmenu", (ev) => ev.preventDefault());
    pad.appendChild(b);
  });
  wereld.appendChild(pad);
  addEventListener("keyup", (ev) => { toets[ev.key.toLowerCase()] = false; });
  // ---------- natuurkunde (cannon-es): vering, springen en dingen die omvallen, zoals bij Bruno ----------
  const fys = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  fys.broadphase = new CANNON.SAPBroadphase(fys); fys.allowSleep = true;
  fys.defaultContactMaterial.friction = 0.4; fys.defaultContactMaterial.restitution = 0.12;
  { // het terrein als hoogteveld; buiten het eiland zakt het weg, dus wie over de rand rijdt valt eraf
    const ES = 1, N = Math.ceil((R + 3) * 2 / ES) + 1, R0 = (N - 1) * ES / 2, data = [];
    for (let i = 0; i < N; i++) { const rij = []; for (let j = 0; j < N; j++) { const x = -R0 + i * ES, z = R0 - j * ES; rij.push(Math.hypot(x, z) < R - 0.2 ? hoogte(x, z) : -30); } data.push(rij); }
    const veld = new CANNON.Body({ mass: 0 }); veld.addShape(new CANNON.Heightfield(data, { elementSize: ES }));
    veld.position.set(-R0, 0, R0); veld.quaternion.setFromEuler(-Math.PI / 2, 0, 0); fys.addBody(veld);
  }
  const vast = (shape, x, y, z, ry = 0) => { const b = new CANNON.Body({ mass: 0, shape }); b.position.set(x, y, z); b.quaternion.setFromEuler(0, ry, 0); fys.addBody(b); return b; };
  const stamVorm = new CANNON.Cylinder(0.24, 0.3, 3, 8), paalVorm = new CANNON.Cylinder(0.08, 0.08, 1.4, 6);
  LANTAARNS.forEach((L) => vast(paalVorm, L.x, hoogte(L.x, L.z) + 0.7, L.z));
  function vasteDingenOp() { // stammen en gebouwen botsen pas als ze er staan
    for (const b of bomen) if (!b.lijf && b.soort !== "struik" && b.gr > 0.45) { b.lijf = vast(stamVorm, b.x, b.y + 1.5, b.z); STATISCH.push({ x: b.x, z: b.z, r: 0.28 }); }
    for (const B of BOUW) if (!B.lijf && B.P.bouw && B.G.visible && B.G.scale.y > 0.9) { B.lijf = vast(new CANNON.Cylinder(B.P.r * 0.75, B.P.r * 0.75, 3, 12), B.P.x, hoogte(B.P.x, B.P.z) + 1.5, B.P.z); STATISCH.push({ x: B.P.x, z: B.P.z, r: B.P.r * 0.75 }); }
  }

  // losse dingen: ze slapen tot je ertegenaan rijdt
  const LOS = [];
  function los(mesh, vorm, massa, x, y, z, ry = 0, opties = {}) {
    const b = new CANNON.Body({ mass: massa, linearDamping: 0.2, angularDamping: 0.25, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.6, ...opties });
    if (Array.isArray(vorm)) vorm.forEach(([v2, o, qq]) => b.addShape(v2, o, qq)); else b.addShape(vorm);
    b.position.set(x, y, z); b.quaternion.setFromEuler(0, ry, 0); fys.addBody(b); b.sleep();
    mesh.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    mesh.position.set(x, y, z); mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); eiland.add(mesh);
    LOS.push({ b, mesh, thuis: [x, y, z, ry] }); return b;
  }
  const pompoenMat = new THREE.MeshLambertMaterial({ color: "#e8782a", flatShading: true }), steelMat = new THREE.MeshLambertMaterial({ color: "#4f6b2a" });
  const hooiMat = new THREE.MeshLambertMaterial({ color: "#e2c467", flatShading: true }), kratMat = new THREE.MeshLambertMaterial({ color: "#b27a45" });
  const pompoenGeo = new THREE.SphereGeometry(0.42, 10, 7); pompoenGeo.scale(1, 0.78, 1);
  const hooiGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.85, 14); hooiGeo.rotateZ(Math.PI / 2);
  const kratGeo = new THREE.BoxGeometry(0.62, 0.5, 0.62);
  const pompoen = (x, y, z) => { const G = new THREE.Group(); G.add(new THREE.Mesh(pompoenGeo, pompoenMat)); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 5), steelMat); st.position.y = 0.36; G.add(st); return los(G, new CANNON.Sphere(0.38), 1.2, x, y, z, rnd() * 6); };
  const hooibaal = (x, y, z, ry) => los(new THREE.Mesh(hooiGeo, hooiMat), [[new CANNON.Cylinder(0.55, 0.55, 0.85, 10), new CANNON.Vec3(), new CANNON.Quaternion().setFromEuler(0, 0, Math.PI / 2)]], 1.5, x, y, z, ry);
  const krat = (x, y, z, ry) => { const G = new THREE.Group(); G.add(new THREE.Mesh(kratGeo, kratMat)); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshLambertMaterial({ color: pick(["#c0392b", "#e8a33a", "#7fae3c"]) })); a.position.set(-0.15 + i * 0.15, 0.27, (i % 2) * 0.1 - 0.05); G.add(a); } return los(G, new CANNON.Box(new CANNON.Vec3(0.31, 0.25, 0.31)), 0.9, x, y, z, ry); };
  // verspreid langs de paden
  for (let i = 0, n = 0; n < (klein ? 26 : 40) && i < 3000; i++) {
    const p = pick(padPts), a = rnd() * 6.3, d = 1.3 + rnd() * 1.8, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
    if (!opEiland(x, z, 2) || opPad(x, z, 0.2) || inPoel(x, z, 0.8) || opPlek(x, z, 0.6) || inOpen(x, z, 0.5) || LOS.some((o) => Math.hypot(o.b.position.x - x, o.b.position.z - z) < 1.4)) continue;
    const h = hoogte(x, z), soort = n % 5;
    if (soort < 3) pompoen(x, h + 0.4, z); else if (soort === 3) hooibaal(x, h + 0.56, z, rnd() * 6); else krat(x, h + 0.26, z, rnd() * 6);
    n++;
  }
  // kratten-torens naast het pad: rij erop in
  const TORENKRATTEN = [], LETTERLIJVEN = [];
  TORENS.forEach((T, ti) => {
    const h = hoogte(T.x, T.z), rij = ti === 1 ? [5, 4, 3, 2, 1] : [4, 3, 2, 1];
    rij.forEach((aantal, laag) => { for (let k = 0; k < aantal; k++) { const o = (k - (aantal - 1) / 2) * 0.64; TORENKRATTEN.push(krat(T.x + Math.cos(T.rot) * o, h + 0.25 + laag * 0.5, T.z - Math.sin(T.rot) * o, T.rot)); } });
  });
  TORENKRATTEN.forEach((b) => (b.thuisY = b.position.y));
  // schansen op het pad
  const plankMat = new THREE.MeshLambertMaterial({ color: "#c58b55" }), randMat = new THREE.MeshLambertMaterial({ color: "#f2c230" });
  SCHANSEN.forEach((S) => {
    const L = 3.6, B = 2.4, hoek = 0.28, h0 = hoogte(S.x, S.z);
    const G = new THREE.Group(); blok(G, B, 0.2, L, plankMat, 0, 0, 0); blok(G, B + 0.04, 0.22, 0.16, randMat, 0, 0.01, L / 2 - 0.08);
    for (let i = 0; i < 7; i++) blok(G, B, 0.03, 0.05, donkerHout, 0, 0.11, -L / 2 + 0.3 + i * 0.5);
    const y = h0 + Math.sin(hoek) * L / 2 - 0.12;
    G.position.set(S.x, y, S.z); G.rotation.set(-hoek, S.rot, 0, "YXZ"); G.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); eiland.add(G);
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(B / 2, 0.1, L / 2)) });
    b.position.set(S.x, y, S.z); b.quaternion.set(G.quaternion.x, G.quaternion.y, G.quaternion.z, G.quaternion.w); fys.addBody(b);
  });
  // de naam in grote letters om omver te rijden
  const LETTERKLEUREN = ["#ffeb00", "#9be15d", "#38c6f4", "#b04ad1"];
  new FontLoader().load("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json", (font) => {
    const regels = ["DE STEINSE", "MEENT"], H = 1.35, D = 0.45, rot = CAM_AZ;
    const vx = Math.cos(rot), vz = -Math.sin(rot); // langs de regel, met de voorkant naar de camera
    let ci = 0;
    regels.forEach((regel, ri) => {
      const stukken = [...regel].map((ch) => { if (ch === " ") return { w: 0.7 }; const g = new TextGeometry(ch, { font, size: H, depth: D, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1 }); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -D / 2); return { g, w: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y }; });
      const totaal = stukken.reduce((a, s2) => a + s2.w + 0.12, 0);
      let o = -totaal / 2; const diepte = ri * 2.6; // tweede regel staat erachter
      stukken.forEach((st) => {
        const mid = o + st.w / 2; o += st.w + 0.12; if (!st.g) return;
        const x = LETTERPLEK.x + vx * mid - Math.sin(rot) * diepte, z = LETTERPLEK.z + vz * mid - Math.cos(rot) * diepte, y = hoogte(x, z) + st.h / 2 + 0.02;
        const mesh = new THREE.Mesh(st.g, new THREE.MeshLambertMaterial({ color: LETTERKLEUREN[ci++ % 4] }));
        LETTERLIJVEN.push(los(mesh, new CANNON.Box(new CANNON.Vec3(st.w / 2, st.h / 2, D / 2 + 0.03)), 2.2, x, y, z, rot));
      });
    });
  });

  // ---------- de tractor ----------
  const trekker = new THREE.Group(), romp = new THREE.Group(); trekker.add(romp); romp.position.y = -0.62;
  const rood = new THREE.MeshLambertMaterial({ color: "#c8402a" }), zwart = new THREE.MeshLambertMaterial({ color: "#26221f" }), velg = new THREE.MeshLambertMaterial({ color: "#f2c230" }), grijs = new THREE.MeshLambertMaterial({ color: "#5b5652" });
  blok(romp, 0.78, 0.5, 1.25, rood, 0, 0.78, 0.42);            // motorkap
  blok(romp, 0.62, 0.32, 0.06, zwart, 0, 0.74, 1.06);          // grille
  blok(romp, 0.95, 0.12, 1.0, rood, 0, 0.58, -0.55);           // vloer
  blok(romp, 0.7, 0.42, 0.5, zwart, 0, 0.85, -0.6);            // stoel
  [[-0.44, -0.2], [0.44, -0.2], [-0.44, -1.0], [0.44, -1.0]].forEach(([x, z]) => blok(romp, 0.06, 1.05, 0.06, zwart, x, 1.15, z)); // cabine
  blok(romp, 1.1, 0.08, 1.05, rood, 0, 1.7, -0.6);             // dak
  [-0.66, 0.66].forEach((x) => blok(romp, 0.3, 0.08, 1.0, rood, x, 1.18, -0.6)); // spatborden
  const uitlaat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), zwart); uitlaat.position.set(0.24, 1.3, 0.75); romp.add(uitlaat);
  const lampMat = new THREE.MeshBasicMaterial({ color: "#fff2c4" });
  [-0.26, 0.26].forEach((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), lampMat); l.position.set(x, 0.95, 1.06); romp.add(l); });
  const zwaai = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff9a2a" })); zwaai.position.set(0, 1.8, -0.6); romp.add(zwaai);
  const zwaaiLicht = new THREE.PointLight(0xff9a2a, 0, 6, 1.8); zwaaiLicht.position.copy(zwaai.position); romp.add(zwaaiLicht);
  const koplamp = new THREE.SpotLight(0xffe2a0, 0, 14, 0.55, 0.5, 1.2); koplamp.position.set(0, 0.95, 1.1); romp.add(koplamp); koplamp.target.position.set(0, 0, 6); romp.add(koplamp.target);
  romp.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  eiland.add(trekker);
  const wielMeshes = [];
  const maakWiel = (r, b) => { const G = new THREE.Group(); const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b, 18), zwart); band.rotation.z = Math.PI / 2; G.add(band); const v2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, b + 0.02, 12), velg); v2.rotation.z = Math.PI / 2; G.add(v2); for (let i = 0; i < 6; i++) { const nop = blok(G, b + 0.04, 0.08, r * 0.3, zwart, 0, 0, 0); nop.rotation.x = i / 6 * Math.PI * 2; nop.position.set(0, Math.cos(i / 6 * Math.PI * 2) * r, Math.sin(i / 6 * Math.PI * 2) * r); } G.traverse((m) => { if (m.isMesh) m.castShadow = true; }); eiland.add(G); return G; };

  // De tractor rijdt "arcade", zoals een speelgoedauto: hij volgt zelf het terrein en kan dus nooit
  // ergens op vastlopen. Een onzichtbaar kinematisch blok duwt de losse dingen opzij.
  const chassis = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  chassis.addShape(new CANNON.Box(new CANNON.Vec3(0.6, 0.45, 1.15)), new CANNON.Vec3(0, 0.6, -0.05));
  fys.addBody(chassis);
  romp.position.y = 0.1;
  const WIELEN = [[0.55, 0.78, 0.32, 0.22], [-0.55, 0.78, 0.32, 0.22], [0.72, -0.62, 0.52, 0.34], [-0.72, -0.62, 0.52, 0.34]];
  WIELEN.forEach(([x, z, r, b]) => { const G = maakWiel(r, b); trekker.add(G); G.position.set(x, r, z); G.userData.r = r; wielMeshes.push(G); });
  // wat vaststaat (stammen, gebouwen, lantaarnpalen) als cirkels op de grond
  const STATISCH = LANTAARNS.map((L) => ({ x: L.x, z: L.z, r: 0.12 }));
  // hoogte van de grond, inclusief de schansen
  function grond(x, z) {
    if (Math.hypot(x, z) > R - 0.4) return -60; // over de rand: je valt van het eiland
    let h = hoogte(x, z);
    for (const S of SCHANSEN) {
      const dx = x - S.x, dz = z - S.z, u = dx * Math.sin(S.rot) + dz * Math.cos(S.rot), w = dx * Math.cos(S.rot) - dz * Math.sin(S.rot);
      if (Math.abs(w) < 1.2 && Math.abs(u) < 1.8) h = Math.max(h, hoogte(S.x, S.z) + (u + 1.8) * Math.sin(0.28));
    }
    return h;
  }
  const START = 230;
  const T = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, v: 0, lucht: false, pitch: 0, roll: 0, draai: 0 };
  const K = { x: 0, z: 0, v: 0 }, vooruit = { x: 0, z: 1 };
  function zetTerug(dichtbij = false) {
    let i = START; // gevallen? dan terug op het dichtstbijzijnde stuk pad
    if (dichtbij) { let best = 1e9; hoofdPad.forEach((q, j) => { const d = (q.x - T.x) ** 2 + (q.z - T.z) ** 2; if (d < best) { best = d; i = j; } }); }
    const p = hoofdPad[i];
    Object.assign(T, { x: p.x, z: p.z, y: hoogte(p.x, p.z), vy: 0, v: 0, yaw: padRichting(i), lucht: false });
  }
  zetTerug();
  let stuurHoek = 0, inWater = false;
  const vorige = new CANNON.Vec3(), eul = new THREE.Euler(0, 0, 0, "YXZ"), qq = new THREE.Quaternion();
  function rijden(dt) {
    dt = Math.min(dt, 0.05); if (!(dt > 0.0005)) return;
    const gas = spelen ? (toets.arrowup || toets.w ? 1 : 0) - (toets.arrowdown || toets.s ? 1 : 0) : 0;
    const stuur = spelen ? (toets.arrowleft || toets.a ? 1 : 0) - (toets.arrowright || toets.d ? 1 : 0) : 0;
    const max = inWater ? 3 : 6;
    stuurHoek += (stuur - stuurHoek) * Math.min(1, dt * 8);
    if (!T.lucht) {
      if (toets[" "]) T.v *= 1 - Math.min(1, dt * 6);
      else if (gas > 0) T.v += (T.v < 0 ? 12 : 6) * dt;
      else if (gas < 0) T.v -= (T.v > 0 ? 12 : 4) * dt;
      else T.v *= 1 - Math.min(1, dt * 2.5);
      T.v = clamp(T.v, -3, max);
      T.yaw += stuurHoek * clamp(T.v / 1.2, -1, 1) * 1.9 * dt;
    }
    vooruit.x = Math.sin(T.yaw); vooruit.z = Math.cos(T.yaw);
    let nx = T.x + vooruit.x * T.v * dt, nz = T.z + vooruit.z * T.v * dt;
    // tegen een stam of gebouw: je glijdt er langs en verliest vaart
    for (const c of STATISCH) {
      const dx = nx - c.x, dz = nz - c.z, rr = c.r + 0.6, d = Math.hypot(dx, dz);
      if (d < rr && d > 1e-4) {
        nx = c.x + dx / d * rr; nz = c.z + dz / d * rr;
        const kop = -(vooruit.x * dx + vooruit.z * dz) / d * Math.sign(T.v); // 1 = recht erop, 0 = er langs
        if (kop > 0.9) T.v *= 1 - Math.min(1, dt * 2);
      }
    }
    const g = grond(nx, nz);
    if (T.lucht) {
      T.vy -= 18 * dt; T.y += T.vy * dt;
      if (T.y <= g) { T.y = g; T.lucht = false; T.vy = 0; }
    } else {
      const gv = (g - T.y) / dt; // hoe snel de grond onder je stijgt of zakt
      if (gv < T.vy - 2.5 && T.vy > 0.5 || g < T.y - 0.6) { T.lucht = true; T.y += T.vy * dt; } // van een schans of een richel af: even vliegen
      else { T.vy = T.vy + (clamp(gv, -20, 20) - T.vy) * 0.5; T.y = g; }
    }
    T.x = nx; T.z = nz;
    if (T.y < -12) zetTerug(true);
    // stand: helt mee met de helling, in de lucht kantelt hij langzaam terug
    const ca = Math.cos(T.yaw), sa = Math.sin(T.yaw);
    if (!T.lucht) {
      const hf = grond(T.x + sa * 1.1, T.z + ca * 1.1), hb = grond(T.x - sa * 1.1, T.z - ca * 1.1), hr = grond(T.x + ca * 1.1, T.z - sa * 1.1), hl = grond(T.x - ca * 1.1, T.z + sa * 1.1);
      T.pitch += (clamp(-Math.atan2(hf - hb, 2.2), -0.4, 0.4) - T.pitch) * Math.min(1, dt * 8);
      T.roll += (clamp(Math.atan2(hr - hl, 2.2), -0.3, 0.3) - T.roll) * Math.min(1, dt * 8);
    } else { T.pitch += (clamp(-T.vy * 0.05, -0.5, 0.5) - T.pitch) * dt * 3; T.roll *= 1 - dt * 2; }
    eul.set(T.pitch, T.yaw, T.roll); qq.setFromEuler(eul);
    // het onzichtbare blok: positie en snelheid, zodat het duwt
    vorige.copy(chassis.position);
    chassis.position.set(T.x, T.y, T.z); chassis.quaternion.set(qq.x, qq.y, qq.z, qq.w);
    chassis.velocity.set((T.x - vorige.x) / dt, (T.y - vorige.y) / dt, (T.z - vorige.z) / dt);
    if (chassis.velocity.length() > 30) chassis.velocity.setZero();
    K.v = T.v;
  }
  // ---------- opdrachten: kleine uitdagingen met een melding bovenin, zoals bij Bruno ----------
  const OPDRACHTEN = {
    poel: ["Pootje baden", "Rij door de poel."],
    letters: ["Omver!", "Rij vijf letters van de naam omver."],
    toren: ["Strike", "Rij een krattentoren om."],
    lucht: ["Even vliegen", "Kom met alle vier de wielen los van de grond."],
    welkom: ["Iedereen welkom", "Rij langs het welkomstbord bij de entree."],
    delen: ["Voor de buurt", "Oogst bij de moestuin of boomgaard en deel het bij de picknicktafels."],
  };
  const GEDAAN = new Set(), melding = document.createElement("div"); melding.className = "opdracht3d"; melding.hidden = true; melding.setAttribute("role", "status"); wereld.appendChild(melding);
  let meldingTijd = null, losSinds = 0, opdrKlok = 0;
  function gehaald(id) {
    if (GEDAAN.has(id)) return; GEDAAN.add(id);
    const [titel, tekst] = OPDRACHTEN[id], n = Object.keys(OPDRACHTEN).length;
    melding.innerHTML = `<b>${titel}</b><span class="mono">✓ ${GEDAAN.size}/${n}</span><p>${tekst}</p>`;
    melding.hidden = false; clearTimeout(meldingTijd); meldingTijd = setTimeout(() => (melding.hidden = true), 4000);
  }
  const letterOp = new CANNON.Vec3(), oud = new CANNON.Vec3(0, 1, 0);
  function opdrachtenOp(dt, p) {
    if (!spelen) return;
    if (inWater) gehaald("poel");
    losSinds = T.lucht ? losSinds + dt : 0; if (losSinds > 0.35) gehaald("lucht");
    if ((opdrKlok += dt) < 0.3) return; opdrKlok = 0;
    if (d2(PLEK.entree, p.x, p.z) < PLEK.entree.r + 2) gehaald("welkom");
    if (LETTERLIJVEN.filter((b) => { b.quaternion.vmult(oud, letterOp); return letterOp.y < 0.6; }).length >= 5) gehaald("letters");
    if (TORENKRATTEN.some((b) => b.position.y < b.thuisY - 0.3)) gehaald("toren");
  }
  function naStap(dt, t) {
    const p = chassis.position;
    K.x = p.x; K.z = p.z;
    trekker.position.set(T.x, T.y, T.z); trekker.quaternion.copy(qq);
    T.draai += T.v * dt;
    wielMeshes.forEach((G, i) => { G.rotation.set(T.draai / G.userData.r, i < 2 ? stuurHoek * 0.45 : 0, 0, "YXZ"); });
    // door de poel: spetters en tegenwerking
    inWater = d2(POEL, p.x, p.z) < POEL.r * 0.95;
    if (inWater) { if (Math.abs(K.v) > 0.8) spetter(p.x, p.z, Math.abs(K.v)); }
    opdrachtenOp(dt, p);
    for (const o of LOS) { // losse dingen bijwerken; wat van het eiland valt komt later terug
      if (o.b.sleepState === CANNON.Body.SLEEPING && !o.weg) continue;
      if (o.b.position.y < -14) { const [x, y, z, ry] = o.thuis; o.b.position.set(x, y + 0.3, z); o.b.quaternion.setFromEuler(0, ry, 0); o.b.velocity.setZero(); o.b.angularVelocity.setZero(); o.b.sleep(); o.mesh.scale.setScalar(0.01); o.weg = true; }
      o.mesh.position.set(o.b.position.x, o.b.position.y, o.b.position.z); o.mesh.quaternion.set(o.b.quaternion.x, o.b.quaternion.y, o.b.quaternion.z, o.b.quaternion.w);
      if (o.weg) { const sc = Math.min(1, o.mesh.scale.x + dt * 1.5); o.mesh.scale.setScalar(sc); if (sc >= 1) o.weg = false; }
    }
    // dichtbij een plek? dan zweeft zijn label erboven
    if (!spelen) return;
    let dicht = null, best = 1e9;
    for (const P of plekken) { const d = d2(P, p.x, p.z) - P.r; if (d < 1.6 && d < best) { best = d; dicht = P; } }
    vraagVan = dicht;
    if (!dicht && kaartVan && kaartVan !== "boom") { kaart.hidden = true; kaartVan = null; }
  }
  // ---------- oogsten en delen: rij langs de kweekbedden en de boomgaard, deel bij de picknickplek ----------
  const bakG = new THREE.Group(); bakG.position.set(0, 0.86, -1.32); romp.add(bakG);
  blok(bakG, 0.9, 0.08, 0.55, hout, 0, 0, 0); [[0, 0.14, 0.27, 0.9, 0.26, 0.05], [0, 0.14, -0.27, 0.9, 0.26, 0.05], [0.44, 0.14, 0, 0.05, 0.26, 0.55], [-0.44, 0.14, 0, 0.05, 0.26, 0.55]].forEach(([x, y, z, w, h, d]) => blok(bakG, w, h, d, hout, x, y, z));
  const OOGST = [["#c0392b", "tomaat"], ["#e8782a", "wortel"], ["#7fae3c", "sla"], ["#d64545", "appel"], ["#b9c94a", "peer"], ["#5a2a6e", "pruim"]];
  const inBak = [], MAXBAK = 12; let gedeeld = 0, oogstKlok = 0;
  const hud = document.createElement("p"); hud.className = "oogst3d mono"; hud.hidden = true; wereld.appendChild(hud);
  const hudOp = () => { hud.hidden = !spelen || (inBak.length === 0 && gedeeld === 0); hud.textContent = `In je bak: ${inBak.length} · gedeeld met de buurt: ${gedeeld}`; };
  const boomgaardBomen = () => bomen.filter((b) => d2(PLEK.boomgaard, b.x, b.z) < PLEK.boomgaard.r + 1 && b.gr > 0.6);
  function oogstOp(dt) {
    if (!spelen) return;
    oogstKlok += dt;
    const bij = d2(PLEK.moes, K.x, K.z) < PLEK.moes.r + 1.6 ? "moes" : boomgaardBomen().some((b) => Math.hypot(b.x - K.x, b.z - K.z) < 2.2) ? "fruit" : null;
    if (bij && inBak.length < MAXBAK && oogstKlok > 0.35) {
      oogstKlok = 0;
      const [kleur] = bij === "moes" ? pick(OOGST.slice(0, 3)) : pick(OOGST.slice(3));
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: kleur }));
      const n = inBak.length; m.position.set(-0.3 + (n % 4) * 0.2, 0.12 + Math.floor(n / 8) * 0.13, -0.13 + (Math.floor(n / 4) % 2) * 0.26); m.scale.setScalar(0.01); m.castShadow = true;
      bakG.add(m); inBak.push(m); hudOp();
    }
    inBak.forEach((m) => { if (m.scale.x < 1) m.scale.setScalar(Math.min(1, m.scale.x + dt * 4)); });
    if (inBak.length && d2(PLEK.picknick, K.x, K.z) < PLEK.picknick.r + 1.8) {
      const n = inBak.length; inBak.forEach((m) => bakG.remove(m)); inBak.length = 0; gedeeld += n; hudOp(); gehaald("delen");
      toonKaart("Gedeeld!", "Oogst voor de buurt", `Je deelde ${n} stuks bij de picknicktafels. Samen al ${gedeeld}. In 2040 oogsten we hier <b>± 5.000 kg per jaar</b>, voor iedereen die meedoet.`, "#meedoen", "Doe mee"); kaartVan = "boom";
    }
  }

  // ---------- het zaaispoor: achter de tractor groeien bloemen en kruiden, die weer in het bos opgaan ----------
  const ZAAI = 260, zaaiMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const zaai = new THREE.InstancedMesh(bloemGeo, zaaiMat, ZAAI); zaai.frustumCulled = false; eiland.add(zaai);
  const zaaiData = []; let zaaiI = 0, zaaiKlok = 0;
  for (let i = 0; i < ZAAI; i++) { zaaiData.push({ x: 0, z: 0, y: -99, t: -1 }); zaai.setMatrixAt(i, m4.makeScale(0, 0, 0)); zaai.setColorAt(i, kl.set(pick(["#ffffff", "#fff3b0", "#f6c22e", "#e86f8f", "#b06ad1", "#ff8a3d"]))); }
  function zaaiOp(dt, t) {
    zaaiKlok += dt;
    if (spelen && Math.abs(K.v) > 1.2 && zaaiKlok > 0.06 && !inWater) {
      zaaiKlok = 0;
      for (let k = 0; k < 2; k++) {
        const z0 = zaaiData[zaaiI++ % ZAAI], a = rnd() * 6.3, r0 = rnd() * 0.7;
        const bx = trekker.position.x - vooruit.x * 1.3 + Math.cos(a) * r0, bz = trekker.position.z - vooruit.z * 1.3 + Math.sin(a) * r0;
        Object.assign(z0, { x: bx, z: bz, y: hoogte(bx, bz) - 0.2, t });
      }
    }
    zaaiData.forEach((z0, i) => {
      if (z0.t < 0) return;
      const age = t - z0.t, sc = age < 0.6 ? smooth(age / 0.6) : age > 9 ? 1 - smooth((age - 9) / 2) : 1;
      if (age > 11) { z0.t = -1; zaai.setMatrixAt(i, m4.makeScale(0, 0, 0)); return; }
      zaai.setMatrixAt(i, m4.compose(v.set(z0.x, z0.y, z0.z), q.identity(), s.setScalar(Math.max(1e-3, sc * 1.8))));
    });
    zaai.instanceMatrix.needsUpdate = true;
  }

  // spetters uit de poel
  const SP = 160, spPos = new Float32Array(SP * 3), spV = new Float32Array(SP * 3), spLeef = new Float32Array(SP); let spI = 0;
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  const spetters = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: "#cfeff0", size: 0.16, transparent: true, opacity: 0.9 })); spetters.frustumCulled = false; scene.add(spetters);
  function spetter(x, z, kracht) { for (let k = 0; k < 3; k++) { const i = spI++ % SP; spPos.set([x + (rnd() - 0.5) * 1.4, -0.1, z + (rnd() - 0.5) * 1.4], i * 3); spV.set([(rnd() - 0.5) * 2.5, 2 + rnd() * kracht * 0.5, (rnd() - 0.5) * 2.5], i * 3); spLeef[i] = 1; } }
  function spettersOp(dt) { for (let i = 0; i < SP; i++) { if (spLeef[i] <= 0) { spPos[i * 3 + 1] = -99; continue; } spLeef[i] -= dt * 1.4; spV[i * 3 + 1] -= 14 * dt; for (let a = 0; a < 3; a++) spPos[i * 3 + a] += spV[i * 3 + a] * dt; } spGeo.attributes.position.needsUpdate = true; }

  // ---------- de lus: bij binnenkomst groeit de Meent van 2027 naar 2040 ----------
  const yearBig = document.getElementById("yearBig");
  const t0 = performance.now(), GROEI = 14; // seconden
  prog = still() ? 1 : 0; let laatsteP = -1, laatsteJaar = -1;
  function frame(nu) {
    requestAnimationFrame(frame);
    if (!zichtbaar) return;
    const t = nu / 1000, calm = still(), dt = Math.min(0.05, (nu - (frame.vorige || nu)) / 1000); frame.vorige = nu;
    prog = calm ? 1 : Math.min(1, Math.max(prog + (spelen ? dt / 2 : 0), (nu - t0) / 1000 / GROEI));
    const p = smooth(prog) * 0.4 + prog * 0.6;
    const jaar = Math.floor(2027 + p * 13); if (jaar !== laatsteJaar) { laatsteJaar = jaar; yearBig.textContent = jaar; }
    let zonHoek = 0.6;
    if (spelen && !calm) { dagKlok += dt / 70; const c = Math.cos(dagKlok * Math.PI * 2); nacht += (smooth((0.15 - c) / 0.6) - nacht) * 0.08; zonHoek = 0.6 + dagKlok * Math.PI * 2; }
    else nacht += ((donker() ? 1 : 0) - nacht) * (calm ? 1 : 0.06);
    lichtOp(nacht, zonHoek);
    koplamp.intensity = nacht * 30; lampMat.color.setScalar(mix(0.9, 1.7, nacht));
    const knip = nacht > 0.4 && spelen && Math.sin(t * 9) > 0; zwaaiLicht.intensity = knip ? 8 * nacht : 0; zwaai.material.color.setScalar(knip ? 1.6 : 0.8).multiply(kl.set("#ff9a2a"));
    rijden(dt);
    fys.step(1 / 60, dt, 4);
    naStap(dt, t); spettersOp(dt); oogstOp(dt); zaaiOp(dt, t);
    cameraOp(dt, calm); vraagOp();
    U.uT.value = calm ? 0 : t;
    U.uGras.value = 0.35 + smooth(p / 0.6) * 0.6;
    U.uBloei.value = smooth((p - 0.3) / 0.25);
    if (Math.abs(p - laatsteP) > 0.0005) {
      laatsteP = p; bomenOp(p);
      for (const B of BOUW) { const k = smooth((p - B.P.at) / 0.08); B.G.scale.set(1, Math.max(1e-3, k), 1); B.G.visible = k > 0.001 || B.P.at === 0; }
      vasteDingenOp();
      RUITEN.forEach((r) => (r.visible = p >= r.userData.P.at + 0.04 || r.userData.P.at === 0));
    }
    RUITEN.forEach((r, i) => { r.position.y = r.userData.y0 + (calm ? 0 : Math.sin(t * 2 + i) * 0.12); });
    schuim.forEach((m, i) => { m.rotation.z = (calm ? 0 : t * (0.12 + i * 0.05)) * (i % 2 ? -1 : 1); });
    dwarrel.visible = p > 0.15; if (!calm && dwarrel.visible) dwarrelOp(t); else if (dwarrel.visible) dwarrelOp(0);
    eiland.position.y = 0;
    if (mijn) { mijnGroei = Math.min(1, mijnGroei + 0.03); mijn.scale.setScalar(0.4 + 0.6 * (1 - Math.pow(1 - mijnGroei, 3))); mijn.userData.ring.material.opacity = 0.45 + 0.35 * Math.sin(t * 3); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  wereld.classList.add("ready");
}
