// De Steinse Meent · de wereld op de voorpagina.
// Een groot zwevend stuk Steinse grond. Bij binnenkomst vliegt de camera van boven naar de kruiwagen
// terwijl het bos groeit van 2027 naar 2040. Daarna rij je zelf rond, zoals bij bruno-simon.com:
// vaste camera schuin boven de wagen, ruitjes bij de plekken, en dingen die je weg kunt duwen.
import * as THREE from "three";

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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);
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
    entree: { x: -12.2, z: 6.2, r: 2.0, at: 0.0, vlak: true, naam: "Entree en ontmoetingsplek", tekst: "Een zitcirkel van boomstammen en het bord met de huisregels. Iedereen is welkom, elke dag van zonsopkomst tot zonsondergang.", href: "#tijdlijn", link: "Lees het plan" },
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
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 220), new THREE.MeshLambertMaterial({ map: grondTex }));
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
    if (opPad(x, z, 0.05) || inPoel(x, z, 0.25) || opVlak(x, z, -0.15)) continue;
    const w = inWeide(x, z);
    e.set((rnd() - 0.5) * 0.5, rnd() * 6.3, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
    gras.setMatrixAt(n, m4.compose(v.set(x, 0, z), q, s.set(1, (w ? 1.25 : 0.8) + rnd() * 0.6, 1)));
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
    bloemen.setMatrixAt(n, m4.compose(v.set(x, 0, z), q, s.setScalar(0.7 + rnd() * 0.6)));
    bloemen.setColorAt(n++, kl.set(pick(["#ffffff", "#fff3b0", "#f6c22e", "#e86f8f", "#b06ad1", "#ff8a3d", "#ffffff"])));
  }
  eiland.add(bloemen);

  // ---------- de poel ----------
  const water = new THREE.Mesh(new THREE.CircleGeometry(POEL.r, 64), new THREE.MeshBasicMaterial({ color: "#3aa7a4" }));
  water.rotation.x = -Math.PI / 2; water.position.set(POEL.x, 0.03, POEL.z); eiland.add(water);
  const diep = new THREE.Mesh(new THREE.CircleGeometry(POEL.r * 0.55, 48), new THREE.MeshBasicMaterial({ color: "#2b8a93" }));
  diep.rotation.x = -Math.PI / 2; diep.position.set(POEL.x + 0.2, 0.035, POEL.z + 0.1); eiland.add(diep);
  const schuim = [0.98, 0.86, 0.74].map((k, i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(POEL.r * k - 0.06, POEL.r * k, 64, 1, i * 1.3, Math.PI * (1.2 - i * 0.25)), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 - i * 0.2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(POEL.x, 0.04, POEL.z); eiland.add(m); return m;
  });
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.18, 7, 0.4, 5.6), new THREE.MeshLambertMaterial({ color: "#5c8f3a" }));
    const a = rnd() * 6.3, r = 0.6 + rnd() * 1.1; l.rotation.x = -Math.PI / 2; l.position.set(POEL.x + Math.cos(a) * r, 0.045, POEL.z + Math.sin(a) * r); eiland.add(l);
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
  const vrij = (x, z, r) => opEiland(x, z, 0.5) && !opPad(x, z, r * 0.6) && !inPoel(x, z, r * 0.7) && !opPlek(x, z, r * 0.6) && !inWeide(x, z) && bomen.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.8);
  { // de boomgaard: rijen hoogstam
    const B = PLEK.boomgaard;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = B.x + i * 2.2 + j * 0.3, z = B.z + j * 2.2 - i * 0.3;
      if (!opEiland(x, z, 0.8)) continue;
      bomen.push({ soort: "laag", x, z, r: 0.85, h: 1.1, kleur: pick(["#6e9c3c", "#5f8f3a", "#82a841", "#e58aa8"]), start: 0.16 + rnd() * 0.08, dur: 0.4, naam: pick(["Hoogstam appel", "Hoogstam peer", "Kers"]) });
    }
  }
  for (const [soort, aantal] of [["hoog", 110], ["laag", 150], ["struik", 300]]) {
    const K = SOORTEN[soort];
    for (let i = 0, n = 0; n < aantal && i < 20000; i++) {
      const a = rnd() * 6.3, r0 = Math.sqrt(rnd()) * R, x = Math.cos(a) * r0, z = Math.sin(a) * r0, r = mix(K.r[0], K.r[1], rnd());
      if (!vrij(x, z, r)) continue;
      bomen.push({ soort, x, z, r, h: mix(K.h[0], K.h[1], rnd()), kleur: soort === "struik" ? pick(["#4f7d34", "#6b9a3c", "#5f8f3a", "#3f6b30"]) : pick(KLEUREN), start: 0.2 + rnd() * 0.14, dur: K.dur * (0.8 + rnd() * 0.4), naam: pick(K.naam) });
      n++;
    }
  }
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
      stammen.setMatrixAt(i, m4.compose(v.set(b.x, 0, b.z), q.identity(), s.set(gr || 1e-4, (b.soort === "struik" ? b.h : b.h * gr) || 1e-4, gr || 1e-4)));
    });
    kaarten.forEach(([bi, ox, oy, oz, rx, ry, rz, gt], k) => {
      const b = bomen[bi], gr = b.gr, cy = (b.soort === "struik" ? b.h : b.h * gr) + b.r * 0.55 * gr;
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
    G.position.set(P.x, 0, P.z); G.rotation.y = ry;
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
  for (let i = 30; i < hoofdPad.length - 20; i += 26) {
    const p = hoofdPad[i], nx = hoofdPad[i + 1].z - p.z, nz = -(hoofdPad[i + 1].x - p.x), l = Math.hypot(nx, nz) || 1, kant = (i / 26) % 2 ? 1 : -1;
    const x = p.x + (nx / l) * 1.0 * kant, z = p.z + (nz / l) * 1.0 * kant;
    if (opPlek(x, z) || inPoel(x, z, 0.3)) continue;
    const G = new THREE.Group(); G.position.set(x, 0, z);
    blok(G, 0.08, 1.1, 0.08, new THREE.MeshLambertMaterial({ color: "#2a2522" }), 0, 0.55, 0).castShadow = true;
    blok(G, 0.2, 0.24, 0.2, lantaarnKap, 0, 1.2, 0);
    const sp = new THREE.Sprite(haloMat); sp.scale.setScalar(1.6); sp.position.y = 1.2; G.add(sp);
    eiland.add(G);
  }

  // ---------- ruitjes boven de plekken (zoals bij Bruno: rij erheen of klik erop) ----------
  const ruit = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.translate(32, 32); x.rotate(Math.PI / 4); x.fillStyle = "#14291f"; x.fillRect(-17, -17, 34, 34); x.fillStyle = "#fff"; x.fillRect(-13, -13, 26, 26); x.fillStyle = "#14291f"; x.fillRect(-6, -6, 12, 12); return new THREE.CanvasTexture(c); })();
  const ruitMat = new THREE.SpriteMaterial({ map: ruit, transparent: true, depthTest: false });
  const RUITEN = plekken.map((P) => { const sp = new THREE.Sprite(ruitMat); sp.scale.setScalar(1.15); sp.position.set(P.x, 2.9, P.z); sp.renderOrder = 10; sp.userData.P = P; eiland.add(sp); return sp; });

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
  const CAM_AZ = 0.55, CAM = new THREE.Vector3(Math.sin(CAM_AZ) * 12, 15, Math.cos(CAM_AZ) * 12);
  const camPos = new THREE.Vector3(), camKijk = new THREE.Vector3(), wilPos = new THREE.Vector3(), wilKijk = new THREE.Vector3(), boven = new THREE.Vector3();
  let camKlaar = false;
  function cameraOp(dt, calm) {
    const asp = camera.aspect, ver = asp < 1 ? Math.min(1.6, 0.9 / asp) : 1;
    const dichtbij = (spelen ? 1 : 1.35) * (asp < 1 ? 1.2 : 1); // in rust iets verder weg, zodat je om je heen ziet
    const k = calm ? 1 : smooth((prog - 0.12) / 0.6); // 0 = boven het eiland, 1 = bij de wagen
    boven.set(Math.sin(CAM_AZ) * 0.55, 1, Math.cos(CAM_AZ) * 0.55).normalize().multiplyScalar(R * 4.4 * ver);
    wilPos.set(K.x + CAM.x * dichtbij, CAM.y * dichtbij, K.z + CAM.z * dichtbij).lerp(boven, 1 - k);
    wilKijk.set(K.x * k, 0.5, K.z * k);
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

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const richt = (ev) => { const r = cv.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); };
  let mijn = null, mijnGroei = 0;
  const mijnMat = new THREE.MeshBasicMaterial({ map: bladTex, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffd04a" });
  function plantMijn(pt) {
    if (mijn) eiland.remove(mijn);
    mijn = new THREE.Group(); mijn.position.set(pt.x, 0, pt.z);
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

  // ---------- de kruiwagen ----------
  const kw = new THREE.Group();
  const verf = new THREE.MeshLambertMaterial({ color: "#d9532f" }), zwart = new THREE.MeshLambertMaterial({ color: "#2a2522" }), hand = new THREE.MeshLambertMaterial({ color: "#b07a48" });
  const bak = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.36, 4, 1), verf); bak.rotation.y = Math.PI / 4; bak.scale.set(1, 1, 1.35); bak.position.set(0, 0.48, -0.05); kw.add(bak);
  blok(kw, 0.62, 0.02, 0.82, aarde, 0, 0.62, -0.05);
  const wiel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), zwart); wiel.rotation.z = Math.PI / 2; wiel.position.set(0, 0.2, 0.58); kw.add(wiel);
  [-0.22, 0.22].forEach((x) => { const h = blok(kw, 0.05, 0.05, 1.5, hand, x, 0.42, -0.25); h.rotation.x = -0.18; blok(kw, 0.05, 0.3, 0.05, hand, x, 0.15, -0.45); });
  const lampje = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff2c4" })); lampje.position.set(0, 0.62, 0.42); kw.add(lampje);
  const koplamp = new THREE.SpotLight(0xffe2a0, 0, 10, 0.6, 0.5, 1.2); koplamp.position.copy(lampje.position); kw.add(koplamp);
  koplamp.target.position.set(0, 0, 4); kw.add(koplamp.target);
  kw.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  kw.scale.setScalar(1.15); eiland.add(kw);
  const START = 230, K = { x: hoofdPad[START].x, z: hoofdPad[START].z, rot: Math.atan2(hoofdPad[START + 6].x - hoofdPad[START].x, hoofdPad[START + 6].z - hoofdPad[START].z), v: 0 };
  kw.position.set(K.x, 0, K.z); kw.rotation.y = K.rot;

  // ---------- dingen om weg te duwen (zoals de kegels en kratten bij Bruno) ----------
  const DUW = [];
  {
    const pompoenMat = new THREE.MeshLambertMaterial({ color: "#e8782a", flatShading: true }), steelMat = new THREE.MeshLambertMaterial({ color: "#4f6b2a" });
    const hooiMat = new THREE.MeshLambertMaterial({ color: "#e2c467", flatShading: true }), kratMat = new THREE.MeshLambertMaterial({ color: "#b27a45" });
    const maak = (soort) => {
      const G = new THREE.Group(); let r;
      if (soort === "pompoen") { r = 0.42; const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 7), pompoenMat); b.scale.y = 0.75; G.add(b); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 5), steelMat); st.position.y = r * 0.8; G.add(st); }
      else if (soort === "hooi") { r = 0.55; const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.8, 14), hooiMat); b.rotation.z = Math.PI / 2; G.add(b); }
      else { r = 0.42; blok(G, 0.62, 0.5, 0.62, kratMat, 0, 0, 0); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshLambertMaterial({ color: pick(["#c0392b", "#e8a33a", "#7fae3c"]) })); a.position.set(-0.15 + i * 0.15, 0.3, (i % 2) * 0.1 - 0.05); G.add(a); } }
      G.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      return { G, r, h: soort === "krat" ? 0.25 : soort === "hooi" ? 0.55 : r * 0.75, rolt: soort !== "krat" };
    };
    const soorten = ["pompoen", "pompoen", "pompoen", "hooi", "krat"];
    for (let i = 0, n = 0; n < (klein ? 30 : 46) && i < 3000; i++) {
      const p = pick(padPts), a = rnd() * 6.3, d = 1.3 + rnd() * 1.8, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (!opEiland(x, z, 2) || opPad(x, z, 0.2) || inPoel(x, z, 0.8) || opPlek(x, z, 0.6) || DUW.some((o) => Math.hypot(o.x - x, o.z - z) < 1.4)) continue;
      const o = maak(soorten[n % soorten.length]); Object.assign(o, { x, z, x0: x, z0: z, vx: 0, vz: 0, y: 0, vy: 0, val: 0 });
      o.G.position.set(x, o.h, z); o.G.rotation.y = rnd() * 6.3; eiland.add(o.G); DUW.push(o); n++;
    }
  }
  const asV = new THREE.Vector3();
  function duwOp(dt, calm) {
    for (const o of DUW) {
      if (o.val) { // van het eiland gevallen: even later ligt hij weer op zijn plek
        o.vy -= 22 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt;
        if (o.y < -40) { Object.assign(o, { x: o.x0, z: o.z0, vx: 0, vz: 0, y: 0, vy: 0, val: 0 }); o.G.scale.setScalar(0.01); }
        o.G.position.set(o.x, o.h + o.y, o.z); continue;
      }
      if (o.G.scale.x < 1) o.G.scale.setScalar(Math.min(1, o.G.scale.x + dt * 2));
      // de kruiwagen duwt
      const dx = o.x - K.x, dz = o.z - K.z, d = Math.hypot(dx, dz), min = o.r + 0.62;
      if (d < min && d > 1e-4) {
        const nx = dx / d, nz = dz / d, kv = Math.max(0, K.v * (Math.sin(K.rot) * nx + Math.cos(K.rot) * nz));
        o.x = K.x + nx * min; o.z = K.z + nz * min;
        o.vx += nx * (kv * 1.4 + 0.6); o.vz += nz * (kv * 1.4 + 0.6); K.v *= 0.96;
      }
      const sp = Math.hypot(o.vx, o.vz);
      if (sp < 0.01) continue;
      o.x += o.vx * dt; o.z += o.vz * dt;
      const wrijving = Math.exp(-dt * (o.rolt ? 1.4 : 3.2)); o.vx *= wrijving; o.vz *= wrijving;
      // botsen tegen stammen, gebouwen, de poel en elkaar
      const bots = (cx, cz, r, stuit = 0.5) => { const ex = o.x - cx, ez = o.z - cz, e2 = Math.hypot(ex, ez); if (e2 < r + o.r && e2 > 1e-4) { const nx = ex / e2, nz = ez / e2; o.x = cx + nx * (r + o.r); o.z = cz + nz * (r + o.r); const vn = o.vx * nx + o.vz * nz; if (vn < 0) { o.vx -= (1 + stuit) * vn * nx; o.vz -= (1 + stuit) * vn * nz; } } };
      for (const b of bomen) if (b.gr > 0.2 && Math.abs(b.x - o.x) < 2 && Math.abs(b.z - o.z) < 2) bots(b.x, b.z, b.soort === "struik" ? b.r * 0.5 * b.gr : 0.18);
      for (const B of BOUW) if (B.P.bouw && B.G.visible) bots(B.P.x, B.P.z, B.P.r * 0.8);
      for (const q2 of DUW) if (q2 !== o && !q2.val) { const ex = o.x - q2.x, ez = o.z - q2.z, e2 = Math.hypot(ex, ez), m2 = o.r + q2.r; if (e2 < m2 && e2 > 1e-4) { const nx = ex / e2, nz = ez / e2, over = (m2 - e2) / 2; o.x += nx * over; o.z += nz * over; q2.x -= nx * over; q2.z -= nz * over; const rv = (o.vx - q2.vx) * nx + (o.vz - q2.vz) * nz; if (rv < 0) { o.vx -= rv * nx; o.vz -= rv * nz; q2.vx += rv * nx; q2.vz += rv * nz; } } }
      if (inPoel(o.x, o.z, -0.4)) { o.vx *= 0.9; o.vz *= 0.9; } // in het water gaat het traag
      if (!opEiland(o.x, o.z, 0)) { o.val = 1; o.vy = 1; }
      // rollen of schuiven
      if (o.rolt && !calm) { asV.set(o.vz, 0, -o.vx).normalize(); o.G.rotateOnWorldAxis(asV, (sp * dt) / o.r); }
      else if (!o.rolt) o.G.rotation.y += sp * dt * 0.4;
      o.G.position.set(o.x, o.h, o.z);
    }
  }
  let dagKlok = 0, jSt = null;
  const toets = {};
  const knop = document.getElementById("rijKnop");
  const stop = document.createElement("button"); stop.type = "button"; stop.className = "knop stopknop"; stop.textContent = "Stop met rijden"; wereld.appendChild(stop);
  function zetSpelen(aan) {
    spelen = aan; wereld.classList.toggle("spelen", aan); for (const k in toets) toets[k] = false;
    knop.setAttribute("aria-pressed", String(aan));
    tip.hidden = true; kaart.hidden = true; kaartVan = null;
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
    if (RIJTOETS.includes(k)) { toets[k] = true; ev.preventDefault(); }
  });
  // telefoon en tablet: vier grote knoppen, ingedrukt houden om te rijden
  const pad = document.createElement("div"); pad.className = "rijpad"; pad.setAttribute("aria-label", "Bestuur de kruiwagen");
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
  const schermRechts = new THREE.Vector3(Math.cos(CAM_AZ), 0, -Math.sin(CAM_AZ)), schermOp = new THREE.Vector3(-Math.sin(CAM_AZ), 0, -Math.cos(CAM_AZ));
  function rijden(dt) {
    let gas = (toets.arrowup || toets.w ? 1 : 0) - (toets.arrowdown || toets.s ? 1 : 0);
    const stuur = (toets.arrowleft || toets.a ? 1 : 0) - (toets.arrowright || toets.d ? 1 : 0);
    if (jSt && Math.hypot(jSt.dx, jSt.dy) > 12) { // telefoon: sleep in de richting die je op wilt
      const wx = schermRechts.x * jSt.dx - schermOp.x * jSt.dy, wz = schermRechts.z * jSt.dx - schermOp.z * jSt.dy;
      let d = Math.atan2(wx, wz) - K.rot; d = Math.atan2(Math.sin(d), Math.cos(d));
      K.rot += d * Math.min(1, dt * 5); gas = clamp(Math.hypot(jSt.dx, jSt.dy) / 70) * (Math.abs(d) < 2.2 ? 1 : 0.3);
    } else K.rot += stuur * dt * 2.6 * clamp(K.v / 1.5, -1, 1);
    K.v += (gas * 10 - K.v * 2.2) * dt;
    let x = K.x + Math.sin(K.rot) * K.v * dt, z = K.z + Math.cos(K.rot) * K.v * dt;
    const duw = (cx, cz, r) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { x = cx + (dx / d) * r; z = cz + (dz / d) * r; K.v *= 0.9; } };
    bomen.forEach((b) => { if (b.gr > 0.2) duw(b.x, b.z, b.soort === "struik" ? b.r * 0.7 * b.gr : 0.35); });
    BOUW.forEach((B) => { if (B.P.bouw && B.G.visible) duw(B.P.x, B.P.z, B.P.r * 0.8); });
    duw(POEL.x, POEL.z, POEL.r + 0.2);
    const rr = Math.hypot(x, z); if (rr > R - 0.6) { x *= (R - 0.6) / rr; z *= (R - 0.6) / rr; K.v *= 0.8; }
    K.x = x; K.z = z;
    kw.position.set(x, 0, z); kw.rotation.y = K.rot;
    wiel.rotation.x += K.v * dt / 0.2;
    kw.rotation.z = Math.sin(performance.now() / 90) * 0.02 * Math.min(1, Math.abs(K.v));
    // dichtbij een plek? dan opent zijn kaartje
    let dicht = null, best = 1e9;
    for (const P of plekken) { const d = d2(P, x, z) - P.r; if (d < 1.6 && d < best && P.at <= 1) { best = d; dicht = P; } }
    if (dicht && kaartVan !== dicht && kaartVan !== "dicht") toonPlek(dicht);
    if (!dicht && kaartVan && kaartVan !== "boom") { kaart.hidden = true; kaartVan = null; }
  }
  cv.addEventListener("pointerdown", (ev) => { if (spelen) { jSt = { x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(ev.pointerId); } });
  cv.addEventListener("pointermove", (ev) => { if (spelen && jSt) { jSt.dx = ev.clientX - jSt.x; jSt.dy = ev.clientY - jSt.y; } });
  addEventListener("pointerup", () => { jSt = null; });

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
    koplamp.intensity = nacht * 25; lampje.material.color.setScalar(mix(0.85, 1.6, nacht));
    if (spelen) rijden(dt);
    duwOp(dt, calm);
    cameraOp(dt, calm);
    U.uT.value = calm ? 0 : t;
    U.uGras.value = 0.35 + smooth(p / 0.6) * 0.6;
    U.uBloei.value = smooth((p - 0.3) / 0.25);
    if (Math.abs(p - laatsteP) > 0.0005) {
      laatsteP = p; bomenOp(p);
      for (const B of BOUW) { const k = smooth((p - B.P.at) / 0.08); B.G.scale.set(1, Math.max(1e-3, k), 1); B.G.visible = k > 0.001 || B.P.at === 0; }
      RUITEN.forEach((r) => (r.visible = p >= r.userData.P.at + 0.04 || r.userData.P.at === 0));
    }
    RUITEN.forEach((r, i) => { r.position.y = 2.9 + (calm ? 0 : Math.sin(t * 2 + i) * 0.12); });
    schuim.forEach((m, i) => { m.rotation.z = (calm ? 0 : t * (0.12 + i * 0.05)) * (i % 2 ? -1 : 1); });
    dwarrel.visible = p > 0.15; if (!calm && dwarrel.visible) dwarrelOp(t); else if (dwarrel.visible) dwarrelOp(0);
    eiland.position.y = 0;
    if (mijn) { mijnGroei = Math.min(1, mijnGroei + 0.03); mijn.scale.setScalar(0.4 + 0.6 * (1 - Math.pow(1 - mijnGroei, 3))); mijn.userData.ring.material.opacity = 0.45 + 0.35 * Math.sin(t * 3); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  wereld.classList.add("ready");
}
