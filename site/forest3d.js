// De Steinse Meent · de hero: één zwevend stuk Steinse grond als maquette.
// Scrollen = de jaren (2027 → 2040), slepen = draaien, klikken = jouw boom planten.
// Gestileerd, niet realistisch: bladkaartjes met gebakken licht, gras dat waait, één warm palet.
import * as THREE from "three";

const film = document.querySelector(".film");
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
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
} catch (e) { film.classList.add("no-webgl"); }

if (renderer) {
  const klein = innerWidth < 700;
  renderer.setPixelRatio(Math.min(klein ? 1.75 : 2, devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  const R = 10; // straal van het eiland in meters (schaalloos: het is een maquette)

  // ---------- het plan: pad, poel, gebouwen, weides ----------
  const pad = new THREE.CatmullRomCurve3([[-10.4, 3.2], [-7, 2.4], [-4.6, 0.6], [-1.8, -0.4], [0.6, 0.4], [2.8, -1.2], [5, -2], [7.4, -1.2], [10.4, -2.4]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const padPts = pad.getSpacedPoints(240);
  const padAfst = (x, z) => { let m = 1e9; for (const p of padPts) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
  const POEL = { x: 2.6, z: 2.8, r: 1.8 };
  const PLEK = {
    leer: { x: -3.8, z: -2.9, r: 1.9, at: 0.42 },
    amfi: { x: -1.6, z: 3.4, r: 1.7, at: 0.48 },
    kas: { x: 5.4, z: -4.8, r: 1.5, at: 0.54 },
  };
  const WEIDES = [{ x: -6.6, z: 5.6, r: 2.2 }, { x: 6.6, z: 2.6, r: 2 }, { x: 0.6, z: -5.6, r: 1.8 }, { x: -7.4, z: -1.6, r: 1.3 }];
  const d2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const opPad = (x, z, m = 0) => padAfst(x, z) < 0.55 + m;
  const inPoel = (x, z, m = 0) => d2(POEL, x, z) < POEL.r + m;
  const opPlek = (x, z, m = 0) => Object.values(PLEK).some((P) => d2(P, x, z) < P.r + m);
  const inWeide = (x, z) => WEIDES.some((W) => d2(W, x, z) < W.r);
  const opEiland = (x, z, m = 0) => Math.hypot(x, z) < R - m;

  // ---------- de bovenkant: geschilderde grond (canvas) ----------
  const S = 1024, gc = document.createElement("canvas"); gc.width = gc.height = S;
  const g = gc.getContext("2d");
  const px = (v) => ((v / R + 1) / 2) * S;
  g.fillStyle = "#86a03a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { // penseelstreekjes
    const x = rnd() * S, y = rnd() * S;
    g.fillStyle = pick(["#7c9634", "#93ac40", "#a2b548", "#738c30", "#b0b850"]);
    g.globalAlpha = 0.5; g.fillRect(x, y, 3 + rnd() * 8, 2 + rnd() * 3);
  }
  g.globalAlpha = 1;
  WEIDES.forEach((W) => { g.fillStyle = "#c2b852"; g.beginPath(); g.arc(px(W.x), px(W.z), (W.r / R) * S / 2 * 1.05, 0, 7); g.fill(); });
  const lijn = (w, kleur) => { g.strokeStyle = kleur; g.lineWidth = (w / R) * S / 2; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); padPts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, px(p.x), px(p.z))); g.stroke(); };
  lijn(1.25, "#c98a4f"); lijn(0.95, "#e2a465"); lijn(0.35, "#eeb878");
    g.fillStyle = "#5f7a2e"; g.beginPath(); g.arc(px(POEL.x), px(POEL.z), ((POEL.r + 0.35) / R) * S / 2, 0, 7); g.fill();
  const grondTex = new THREE.CanvasTexture(gc); grondTex.colorSpace = THREE.SRGBColorSpace; grondTex.anisotropy = 4;

  const eiland = new THREE.Group(); scene.add(eiland);
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 128), new THREE.MeshLambertMaterial({ map: grondTex }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; eiland.add(top);

  // de zijkant: grondlagen, zoals een doorsnede in de maquette
  const lagen = [[0.45, R, "#4a3324"], [0.7, R * 0.985, "#7a4f30"], [0.9, R * 0.965, "#a8693b"], [0.6, R * 0.94, "#c88a52"]];
  let y0 = 0;
  lagen.forEach(([h, r, c], i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(i ? lagen[i - 1][1] * 0.995 : R, r, h, 96, 1, true), new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    m.position.y = y0 - h / 2; y0 -= h; eiland.add(m);
  });
  const kegel = new THREE.Mesh(new THREE.ConeGeometry(R * 0.94, 4.2, 9, 3), new THREE.MeshLambertMaterial({ color: "#6b4630", flatShading: true }));
  kegel.rotation.x = Math.PI; kegel.position.y = y0 - 2.1; eiland.add(kegel);
  { // stenen in de kegel
    const p = kegel.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > -2 && p.getY(i) < 2) { p.setX(i, p.getX(i) * (0.9 + rnd() * 0.2)); p.setZ(i, p.getZ(i) * (0.9 + rnd() * 0.2)); }
    kegel.geometry.computeVertexNormals();
  }
  // zachte schaduw onder het zwevende eiland
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,.35)"); grad.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
  const onder = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  onder.rotation.x = -Math.PI / 2; onder.position.y = -11; scene.add(onder);

  // ---------- licht ----------
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x6b5137, 1.5); scene.add(hemi);
  const zon = new THREE.DirectionalLight(0xffd6a6, 2.6);
  zon.position.set(-9, 14, 7); zon.castShadow = true;
  zon.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048);
  Object.assign(zon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.03; scene.add(zon);
  const ZONRICHTING = zon.position.clone().normalize();
  scene.add(zon.target);

  // ---------- gedeelde uniforms voor gras en bloemen ----------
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

  // ---------- gras: puntige sprietjes ----------
  const sprietGeo = new THREE.ConeGeometry(0.04, 0.3, 3, 1); sprietGeo.translate(0, 0.15, 0);
  { const c = [], p = sprietGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.55 + p.getY(i) * 1.5; c.push(k, k, k); } sprietGeo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); }
  const sprietMat = new THREE.MeshLambertMaterial({ vertexColors: true }); waai(sprietMat, "uGras", 0.25);
  const GRAS = klein ? 7000 : 12000;
  const gras = new THREE.InstancedMesh(sprietGeo, sprietMat, GRAS); gras.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), kl = new THREE.Color();
  for (let i = 0, n = 0; n < GRAS && i < GRAS * 6; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - 0.15), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (opPad(x, z, 0.05) || inPoel(x, z, 0.2) || opPlek(x, z, -0.2)) continue;
    const w = inWeide(x, z);
    e.set((rnd() - 0.5) * 0.5, rnd() * 6.3, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
    const k = (w ? 1.25 : 0.8) + rnd() * 0.6; s.set(1, k, 1);
    gras.setMatrixAt(n, m4.compose(v.set(x, 0, z), q, s));
    gras.setColorAt(n, kl.set(pick(w ? ["#c9c25a", "#b7b84c", "#d6c766"] : ["#8fae3e", "#a3b844", "#7a9a35", "#b5bf4c"])));
    gras.count = ++n;
  }
  eiland.add(gras);

  // ---------- bloemen in de weides ----------
  const bloemGeo = new THREE.CircleGeometry(0.09, 5); bloemGeo.rotateX(-Math.PI / 2); bloemGeo.translate(0, 0.36, 0);
  const bloemMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); waai(bloemMat, "uBloei", 0.12);
  const BLOEM = 900, bloemen = new THREE.InstancedMesh(bloemGeo, bloemMat, BLOEM);
  for (let n = 0; n < BLOEM;) {
    const W = pick(WEIDES), a = rnd() * 6.3, r = Math.sqrt(rnd()) * W.r, x = W.x + Math.cos(a) * r, z = W.z + Math.sin(a) * r;
    if (!opEiland(x, z, 0.3) || opPad(x, z, 0.1)) continue;
    e.set((rnd() - 0.5) * 0.4, rnd() * 6.3, (rnd() - 0.5) * 0.4); q.setFromEuler(e);
    bloemen.setMatrixAt(n, m4.compose(v.set(x, 0, z), q, s.setScalar(0.7 + rnd() * 0.6)));
    bloemen.setColorAt(n++, kl.set(pick(["#ffffff", "#fff3b0", "#f6c22e", "#e86f8f", "#b06ad1", "#ff8a3d", "#ffffff"])));
  }
  eiland.add(bloemen);

  // ---------- de poel: turquoise water met witte schuimranden ----------
  const water = new THREE.Mesh(new THREE.CircleGeometry(POEL.r, 64), new THREE.MeshBasicMaterial({ color: "#3aa7a4" }));
  water.rotation.x = -Math.PI / 2; water.position.set(POEL.x, 0.03, POEL.z); eiland.add(water);
  const diep = new THREE.Mesh(new THREE.CircleGeometry(POEL.r * 0.55, 48), new THREE.MeshBasicMaterial({ color: "#2b8a93" }));
  diep.rotation.x = -Math.PI / 2; diep.position.set(POEL.x + 0.2, 0.035, POEL.z + 0.1); eiland.add(diep);
  const schuim = [0.98, 0.86, 0.74].map((k, i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(POEL.r * k - 0.05, POEL.r * k, 64, 1, i * 1.3, Math.PI * (1.2 - i * 0.25)), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 - i * 0.2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(POEL.x, 0.04, POEL.z); eiland.add(m); return m;
  });
  // lelies
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.16, 7, 0.4, 5.6), new THREE.MeshLambertMaterial({ color: "#5c8f3a" }));
    const a = rnd() * 6.3, r = 0.5 + rnd() * 0.8; l.rotation.x = -Math.PI / 2; l.position.set(POEL.x + Math.cos(a) * r, 0.045, POEL.z + Math.sin(a) * r); eiland.add(l);
  }

  // ---------- bomen en struiken: wolken van bladkaartjes ----------
  const bc = document.createElement("canvas"); bc.width = bc.height = 64;
  const bg = bc.getContext("2d"); bg.fillStyle = "#fff";
  bg.beginPath(); bg.moveTo(32, 2); bg.quadraticCurveTo(62, 26, 32, 62); bg.quadraticCurveTo(2, 26, 32, 2); bg.fill();
  const bladTex = new THREE.CanvasTexture(bc);
  const bladMat = new THREE.MeshBasicMaterial({ map: bladTex, alphaTest: 0.5, side: THREE.DoubleSide });
  const SOORTEN = {
    hoog: { h: [1.5, 1.9], r: [1.15, 1.45], kaart: 200, dur: 0.55, naam: ["Walnoot", "Tamme kastanje", "Hoogstam appel", "Hoogstam peer", "Linde"] },
    laag: { h: [0.9, 1.2], r: [0.75, 0.95], kaart: 120, dur: 0.4, naam: ["Mispel", "Kweepeer", "Pruim", "Moerbei", "Kers"] },
    struik: { h: [0.25, 0.35], r: [0.45, 0.6], kaart: 50, dur: 0.25, naam: ["Zwarte bes", "Honingbes", "Kruisbes", "Hazelaar", "Vlier"] },
  };
  const KLEUREN = ["#5f8f3a", "#6e9c3c", "#4f7d34", "#82a841", "#5f8f3a", "#6e9c3c", "#4f7d34", "#82a841", "#d8a93a", "#e58aa8"];
  const bomen = [];
  const vrij = (x, z, r) => opEiland(x, z, 0.4) && !opPad(x, z, r * 0.6) && !inPoel(x, z, r * 0.7) && !opPlek(x, z, r * 0.6) && !inWeide(x, z) && bomen.every((b) => Math.hypot(b.x - x, b.z - z) > (b.r + r) * 0.8);
  for (const [soort, aantal] of [["hoog", 15], ["laag", 22], ["struik", 44]]) {
    const K = SOORTEN[soort];
    for (let i = 0, n = 0; n < aantal && i < 3000; i++) {
      const a = rnd() * 6.3, r0 = Math.sqrt(rnd()) * R, x = Math.cos(a) * r0, z = Math.sin(a) * r0;
      const r = mix(K.r[0], K.r[1], rnd());
      if (!vrij(x, z, r)) continue;
      bomen.push({ soort, x, z, r, h: mix(K.h[0], K.h[1], rnd()), kleur: soort === "struik" ? pick(["#4f7d34", "#6b9a3c", "#5f8f3a", "#3f6b30"]) : pick(KLEUREN), start: 0.2 + rnd() * 0.14, dur: K.dur * (0.8 + rnd() * 0.4), naam: pick(K.naam) });
      n++;
    }
  }
  // kaartjes per boom vooraf leggen; de groei schaalt ze rond de stam
  const kaarten = []; // [boomIndex, ox, oy, oz, rotx, roty, rotz, grootte]
  bomen.forEach((b, bi) => {
    const N = SOORTEN[b.soort].kaart;
    for (let j = 0; j < N; j++) {
      const u = rnd() * 2 - 1, th = rnd() * 6.3, rr = Math.cbrt(rnd());
      const ox = Math.sqrt(1 - u * u) * Math.cos(th) * rr * b.r, oz = Math.sqrt(1 - u * u) * Math.sin(th) * rr * b.r, oy = u * rr * b.r * 0.8;
      kaarten.push([bi, ox, oy, oz, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, (b.soort === "struik" ? 0.28 : 0.34) * (0.8 + rnd() * 0.5)]);
    }
  });
  const blad = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bladMat, kaarten.length);
  blad.castShadow = true;
  blad.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bladTex, alphaTest: 0.5 });
  kaarten.forEach(([bi, ox, oy, oz], k) => { // gebakken licht: zonkant en bovenkant lichter, onderkant donker
    const b = bomen[bi], len = Math.hypot(ox, oy, oz) || 1;
    const zonkant = (ox * ZONRICHTING.x + oy * ZONRICHTING.y + oz * ZONRICHTING.z) / len;
    const f = 0.62 + 0.3 * (zonkant * 0.5 + 0.5) + 0.25 * (oy / b.r) + (rnd() - 0.5) * 0.12;
    blad.setColorAt(k, kl.set(b.kleur).multiplyScalar(f));
  });
  eiland.add(blad);
  const stamGeo = new THREE.CylinderGeometry(0.07, 0.13, 1, 6); stamGeo.translate(0, 0.5, 0);
  const stammen = new THREE.InstancedMesh(stamGeo, new THREE.MeshLambertMaterial({ color: "#6e4a33" }), bomen.length);
  stammen.castShadow = true; eiland.add(stammen);
  const groeiVan = (b, p) => { const k = (p - b.start) / b.dur; return k <= 0 ? 0 : 0.18 + 0.82 * (1 - Math.pow(1 - clamp(k), 2)); };
  function bomenOp(p) {
    bomen.forEach((b, i) => {
      const gr = groeiVan(b, p); b.gr = gr;
      const hoog = b.soort === "struik" ? b.h : b.h * gr;
      stammen.setMatrixAt(i, m4.compose(v.set(b.x, 0, b.z), q.identity(), s.set(gr || 1e-4, hoog || 1e-4, gr || 1e-4)));
    });
    kaarten.forEach(([bi, ox, oy, oz, rx, ry, rz, gt], k) => {
      const b = bomen[bi], gr = b.gr, cy = (b.soort === "struik" ? b.h : b.h * gr) + b.r * 0.55 * gr;
      e.set(rx, ry, rz); q.setFromEuler(e);
      blad.setMatrixAt(k, m4.compose(v.set(b.x + ox * gr, cy + oy * gr, b.z + oz * gr), q, s.setScalar(gt * Math.max(gr, 1e-4))));
    });
    stammen.instanceMatrix.needsUpdate = true; blad.instanceMatrix.needsUpdate = true;
  }

  // ---------- gebouwen: leercentrum, amfitheater, kas ----------
  const hout = new THREE.MeshLambertMaterial({ color: "#c58b55" }), dak = new THREE.MeshLambertMaterial({ color: "#3f5a3a" }), steen = new THREE.MeshLambertMaterial({ color: "#e3d2b4" });
  const plaat = (G, P) => { const m = new THREE.Mesh(new THREE.CircleGeometry(P.r, 40), new THREE.MeshLambertMaterial({ color: "#dcc196" })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; G.add(m); };
  const schaduw = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const BOUW = [], RAMEN = [];
  { // leercentrum: houten schuur met groen dak en een vlonder
    const G = new THREE.Group(), P = PLEK.leer;
    const romp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.4), hout); romp.position.y = 0.55; G.add(romp);
    const vorm = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0.85, 0), new THREE.Vector2(0, 0.7)]);
    const kapGeo = new THREE.ExtrudeGeometry(vorm, { depth: 2.6, bevelEnabled: false }); kapGeo.translate(0, 0, -1.3); kapGeo.rotateY(Math.PI / 2);
    const kap = new THREE.Mesh(kapGeo, dak); kap.position.y = 1.1; G.add(kap);
    const raam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.02), new THREE.MeshBasicMaterial({ color: "#ffe1a8" })); raam.position.set(0, 0.6, 0.71); G.add(raam); RAMEN.push(raam.material);
    const lamp = new THREE.PointLight(0xffb45a, 0, 6, 1.6); lamp.position.set(0, 0.8, 1.3); G.add(lamp); RAMEN.push(lamp);
    const vlonder = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.7), steen); vlonder.position.set(0, 0.04, 1.05); G.add(vlonder);
    plaat(G, P); G.position.set(P.x, 0, P.z); G.rotation.y = 0.35; schaduw(G); eiland.add(G); BOUW.push({ G, P });
  }
  { // amfitheater: drie halve ringen treden, oplopend naar achter
    const G = new THREE.Group(), P = PLEK.amfi;
    [[1.6, 0.36], [1.25, 0.24], [0.9, 0.12]].forEach(([r, h]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, false, 0, Math.PI), steen); t.position.y = h / 2; G.add(t); });
    const vloer = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 32), steen); vloer.position.y = 0.02; G.add(vloer);
    G.position.set(P.x, 0, P.z); G.rotation.y = Math.PI * 0.35; schaduw(G); eiland.add(G); BOUW.push({ G, P });
  }
  { // kas: glas met een wit frame
    const G = new THREE.Group(), P = PLEK.kas;
    const glas = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.1), new THREE.MeshLambertMaterial({ color: "#d9f1ec", transparent: true, opacity: 0.45 })); glas.position.y = 0.45; G.add(glas);
    const gloed = new THREE.PointLight(0xffd27a, 0, 5, 1.6); gloed.position.set(0, 0.6, 0); G.add(gloed); RAMEN.push(gloed);
    const nok = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.8, 3, 1, true), new THREE.MeshLambertMaterial({ color: "#d9f1ec", transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    nok.rotation.z = Math.PI / 2; nok.position.y = 1.08; nok.scale.set(0.55, 1, 0.86); G.add(nok);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(glas.geometry), new THREE.LineBasicMaterial({ color: "#ffffff" })); frame.position.copy(glas.position); G.add(frame);
    for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshLambertMaterial({ color: pick(["#4f7d34", "#74a23f", "#e86f4a"]) })); b.position.set(-0.7 + i * 0.2, 0.15, (i % 2 ? 0.25 : -0.25)); G.add(b); }
    plaat(G, P); G.position.set(P.x, 0, P.z); G.rotation.y = -0.5; G.children.forEach((m) => { if (m.isMesh && m !== glas && m !== nok) m.castShadow = true; }); eiland.add(G); BOUW.push({ G, P });
  }

  // ---------- dwarrelende blaadjes en zaadpluis ----------
  const DW = klein ? 90 : 160, dwPos = new Float32Array(DW * 3), dwKleur = new Float32Array(DW * 3), dwZaad = [];
  for (let i = 0; i < DW; i++) {
    dwZaad.push([rnd() * 6.3, 2 + rnd() * 11, rnd() * 9, 0.2 + rnd() * 0.4]);
    kl.set(pick(["#ff8a3d", "#f6c22e", "#e86f8f", "#ffffff", "#ffe9b0"])); dwKleur.set([kl.r, kl.g, kl.b], i * 3);
  }
  const dwGeo = new THREE.BufferGeometry();
  dwGeo.setAttribute("position", new THREE.BufferAttribute(dwPos, 3)); dwGeo.setAttribute("color", new THREE.BufferAttribute(dwKleur, 3));
  const rc = document.createElement("canvas"); rc.width = rc.height = 32; const rg = rc.getContext("2d"); rg.fillStyle = "#fff"; rg.beginPath(); rg.arc(16, 16, 14, 0, 7); rg.fill();
  const dwarrel = new THREE.Points(dwGeo, new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(rc), vertexColors: true, transparent: true, alphaTest: 0.4 }));
  scene.add(dwarrel);
  function dwarrelOp(t) {
    for (let i = 0; i < DW; i++) {
      const [a, r, h0, sp] = dwZaad[i], y = 9 - ((h0 + t * sp) % 12);
      dwPos[i * 3] = Math.cos(a + t * 0.05) * r + Math.sin(t * 0.7 + i) * 0.4;
      dwPos[i * 3 + 1] = y;
      dwPos[i * 3 + 2] = Math.sin(a + t * 0.05) * r + Math.cos(t * 0.5 + i) * 0.4;
    }
    dwGeo.attributes.position.needsUpdate = true;
  }

  // ---------- dag en nacht: Licht = gouden uur, Donker = nacht met de lampen aan; tijdens het rijden draait de dag rond ----------
  const stage = film.querySelector(".film-stage");
  const DAG = { hemi: new THREE.Color(0xfff1dc), grond: new THREE.Color(0x6b5137), zon: new THREE.Color(0xffd6a6), water: new THREE.Color("#3aa7a4"), raam: new THREE.Color("#e8d6b0") };
  const NACHT = { hemi: new THREE.Color(0x5a78a8), grond: new THREE.Color(0x1b1d29), zon: new THREE.Color(0x9fb4ff), water: new THREE.Color("#1f5f73"), raam: new THREE.Color("#ffcf6a") };
  let nacht = donker() ? 1 : 0, laatsteN = -1;
  function lichtOp(n, zonHoek) {
    hemi.color.copy(DAG.hemi).lerp(NACHT.hemi, n); hemi.groundColor.copy(DAG.grond).lerp(NACHT.grond, n); hemi.intensity = mix(1.5, 0.75, n);
    zon.color.copy(DAG.zon).lerp(NACHT.zon, n); zon.intensity = mix(2.6, 0.55, n);
    zon.position.set(Math.cos(zonHoek) * -12, 10 + Math.sin(zonHoek) * 5, 7 + Math.sin(zonHoek) * 4);
    bladMat.color.setScalar(mix(1, 0.42, n)); bloemMat.color.setScalar(mix(1, 0.55, n));
    water.material.color.copy(DAG.water).lerp(NACHT.water, n); diep.material.color.copy(DAG.water).lerp(NACHT.water, n).multiplyScalar(0.85);
    RAMEN.forEach((l) => (l.isLight ? (l.intensity = n * 9) : l.color.copy(DAG.raam).lerp(NACHT.raam, n)));
    renderer.toneMappingExposure = mix(1.05, 1.15, n);
    if (Math.abs(n - laatsteN) > 0.01) { laatsteN = n; stage.style.setProperty("--nacht", n.toFixed(2)); }
  }

  // ---------- camera: vier standen rond het eiland ----------
  // p 0 → 1: ver en hoog (leeg veld) → dichterbij bij de plantdag → laag langs de gebouwen → terug naar het hele bos
  const STANDEN = [[0, 46, 0.62, -0.5], [0.25, 42, 0.58, -0.15], [0.55, 37, 0.5, 0.45], [0.85, 43, 0.6, 1.05], [1, 45, 0.62, 1.2]];
  function stand(p) {
    let i = 0; while (i < STANDEN.length - 2 && p > STANDEN[i + 1][0]) i++;
    const [a0, ...A] = STANDEN[i], [a1, ...B] = STANDEN[i + 1], k = smooth((p - a0) / (a1 - a0));
    return A.map((x, j) => mix(x, B[j], k));
  }
  let sleep = 0, sleepV = 0;
  const doel = new THREE.Vector3(0, 0.6, 0);
  function cameraOp(p, t, calm) {
    const [afst, hoek, draai] = stand(p);
    const asp = camera.aspect, k = asp < 1 ? Math.min(2.3, 1.05 / asp) : asp < 1.3 ? 1.15 : 1;
    const az = draai + sleep + (calm ? 0 : t * 0.025);
    camera.position.set(Math.sin(az) * Math.cos(hoek) * afst * k, Math.sin(hoek) * afst * k, Math.cos(az) * Math.cos(hoek) * afst * k);
    camera.lookAt(doel);
  }

  // ---------- UI ----------
  const caps = [...document.querySelectorAll(".cap")];
  const yearBig = document.getElementById("yearBig"), cue = document.getElementById("scrollCue");
  function ui(p) {
    yearBig.textContent = Math.floor(2027 + p * 13);
    if (cue) cue.style.opacity = p < 0.03 ? 0.8 : 0;
    let actief = caps[0];
    caps.forEach((c) => { if (p >= +c.dataset.at) actief = c; });
    caps.forEach((c) => c.classList.toggle("on", c === actief));
  }

  // ---------- scroll, maat en beeldvlak ----------
  let target = 0, prog = 0, spelen = false;
  const leesScroll = () => { const r = film.getBoundingClientRect(); target = clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  addEventListener("scroll", leesScroll, { passive: true });
  function maat() {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // het eiland staat naast de tekst: rechts op brede schermen, onderin op de telefoon
    if (spelen) camera.clearViewOffset();
    else if (w / h >= 1.1) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.16, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", maat);
  maat(); leesScroll(); prog = target;
  let zichtbaar = true;
  new IntersectionObserver(([en]) => { zichtbaar = en.isIntersecting; }).observe(film);

  // ---------- spelen: slepen om te draaien, klikken om je boom te planten ----------
  const tip = document.createElement("div"); tip.className = "tip3d lg"; tip.hidden = true; film.querySelector(".film-stage").appendChild(tip);
  const kaart = document.createElement("div"); kaart.className = "mijnboom lg"; kaart.hidden = true;
  kaart.innerHTML = `<p class="mono">Jouw boom</p><h3>Een hoogstam appel</h3><p>Geplant in <b id="mbJaar">2027</b>. In 2040: <b>± 40 kg fruit per jaar</b> voor de buurt.</p><a class="btn-glow" href="#muur">Claim hem op de Meentmuur</a><button type="button" class="mb-sluit" aria-label="Sluiten">×</button>`;
  film.querySelector(".film-stage").appendChild(kaart);
  kaart.querySelector(".mb-sluit").addEventListener("click", () => (kaart.hidden = true));
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const richt = (ev) => { const r = cv.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); };
  let mijn = null, mijnGroei = 0;
  const mijnMat = new THREE.MeshBasicMaterial({ map: bladTex, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffd04a" });
  function plantMijn(pt) {
    if (mijn) eiland.remove(mijn);
    mijn = new THREE.Group(); mijn.position.set(pt.x, 0, pt.z);
    const st = new THREE.Mesh(stamGeo, stammen.material); st.scale.set(1, 1.6, 1); st.castShadow = true; mijn.add(st);
    for (let j = 0; j < 90; j++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), mijnMat), u = rnd() * 2 - 1, th = rnd() * 6.3, rr = Math.cbrt(rnd());
      c.position.set(Math.sqrt(1 - u * u) * Math.cos(th) * rr, 2 + u * rr * 0.8, Math.sqrt(1 - u * u) * Math.sin(th) * rr); c.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); c.castShadow = true; mijn.add(c);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.22, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; mijn.add(ring); mijn.userData.ring = ring;
    mijn.scale.setScalar(0.001); eiland.add(mijn); mijnGroei = 0;
    kaart.querySelector("#mbJaar").textContent = Math.floor(2027 + prog * 13);
    kaart.hidden = false;
  }
  let neer = null, laatsteX = 0, laatsteTip = 0;
  cv.addEventListener("pointerdown", (ev) => { if (spelen) return; neer = { x: ev.clientX, y: ev.clientY, sleept: false }; laatsteX = ev.clientX; sleepV = 0; });
  addEventListener("pointerup", (ev) => {
    if (neer && !neer.sleept && ev.target === cv) { richt(ev); const h = ray.intersectObject(top)[0]; if (h && opEiland(h.point.x, h.point.z, 0.6)) plantMijn(h.point); }
    neer = null;
  });
  cv.addEventListener("pointermove", (ev) => {
    if (spelen) return;
    if (neer) {
      if (Math.abs(ev.clientX - neer.x) > 6 && ev.pointerType !== "touch") neer.sleept = true;
      if (Math.abs(ev.clientX - neer.x) > 6 && ev.pointerType === "touch" && Math.abs(ev.clientY - neer.y) < Math.abs(ev.clientX - neer.x)) neer.sleept = true;
      if (neer.sleept) { const dx = (ev.clientX - laatsteX) / cv.clientWidth * 4; sleep -= dx; sleepV = -dx; }
      laatsteX = ev.clientX; tip.hidden = true; return;
    }
    const nu = performance.now(); if (nu - laatsteTip < 80 || ev.pointerType === "touch") return; laatsteTip = nu;
    richt(ev); const h = ray.intersectObject(blad)[0];
    if (h && h.instanceId != null) {
      const b = bomen[kaarten[h.instanceId][0]];
      tip.innerHTML = `<b>${b.naam}</b><span class="mono">${b.soort === "hoog" ? "Hoge boom" : b.soort === "laag" ? "Lage boom" : "Struik"}</span>`;
      const r = cv.getBoundingClientRect(); tip.style.left = ev.clientX - r.left + 16 + "px"; tip.style.top = ev.clientY - r.top + 16 + "px"; tip.hidden = false;
    } else tip.hidden = true;
  });
  cv.addEventListener("pointerleave", () => (tip.hidden = true));

  // ---------- de kruiwagen: zelf rondrijden ----------
  const kw = new THREE.Group();
  const verf = new THREE.MeshLambertMaterial({ color: "#d9532f" }), zwart = new THREE.MeshLambertMaterial({ color: "#2a2522" }), hand = new THREE.MeshLambertMaterial({ color: "#b07a48" });
  const bak = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.36, 4, 1), verf); bak.rotation.y = Math.PI / 4; bak.scale.set(1, 1, 1.35); bak.position.set(0, 0.48, -0.05); kw.add(bak);
  const binnen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.82), new THREE.MeshLambertMaterial({ color: "#6b4630" })); binnen.position.set(0, 0.62, -0.05); kw.add(binnen);
  const wiel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), zwart); wiel.rotation.z = Math.PI / 2; wiel.position.set(0, 0.2, 0.58); kw.add(wiel);
  [-0.22, 0.22].forEach((x) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.5), hand); h.position.set(x, 0.42, -0.25); h.rotation.x = -0.18; kw.add(h);
    const poot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), hand); poot.position.set(x, 0.15, -0.45); kw.add(poot);
  });
  const lampje = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff2c4" })); lampje.position.set(0, 0.62, 0.42); kw.add(lampje);
  const koplamp = new THREE.SpotLight(0xffe2a0, 0, 9, 0.6, 0.5, 1.2); koplamp.position.copy(lampje.position); kw.add(koplamp);
  koplamp.target.position.set(0, 0, 4); kw.add(koplamp.target);
  kw.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  kw.scale.setScalar(1.1); eiland.add(kw);
  const K = { x: padPts[60].x, z: padPts[60].z, rot: 0, v: 0, stuur: 0, gas: 0 };
  K.rot = Math.atan2(padPts[64].x - padPts[60].x, padPts[64].z - padPts[60].z);
  let dagKlok = 0, jSt = null;
  const toets = {};
  const knop = document.getElementById("rijKnop");
  function zetSpelen(aan) {
    spelen = aan; film.classList.toggle("spelen", aan);
    knop.textContent = aan ? "Stop met rijden" : "Rij zelf rond";
    knop.setAttribute("aria-pressed", aan);
    tip.hidden = true; kaart.hidden = true;
    if (aan) cv.focus({ preventScroll: true });
    maat();
  }
  knop.addEventListener("click", () => zetSpelen(!spelen));
  addEventListener("keydown", (ev) => {
    if (!spelen) return;
    if (ev.key === "Escape") return zetSpelen(false);
    const k = ev.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "].includes(k)) { toets[k] = true; ev.preventDefault(); }
  });
  addEventListener("keyup", (ev) => { toets[ev.key.toLowerCase()] = false; });
  function rijden(dt) {
    let gas = (toets.arrowup || toets.w ? 1 : 0) - (toets.arrowdown || toets.s ? 1 : 0);
    let stuur = (toets.arrowleft || toets.a ? 1 : 0) - (toets.arrowright || toets.d ? 1 : 0);
    if (jSt) { gas = clamp(-jSt.dy / 60, -1, 1); stuur = clamp(-jSt.dx / 60, -1, 1); }
    K.v += (gas * 6 - K.v * 2.2) * dt;
    K.rot += stuur * dt * 2.4 * clamp(K.v / 1.5, -1, 1);
    let x = K.x + Math.sin(K.rot) * K.v * dt, z = K.z + Math.cos(K.rot) * K.v * dt;
    const duw = (cx, cz, r) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { x = cx + (dx / d) * r; z = cz + (dz / d) * r; K.v *= 0.9; } };
    bomen.forEach((b) => { if (b.gr > 0.2) duw(b.x, b.z, b.soort === "struik" ? b.r * 0.7 * b.gr : 0.35); });
    BOUW.forEach((B) => { if (B.G.visible) duw(B.P.x, B.P.z, B.P.r * 0.85); });
    duw(POEL.x, POEL.z, POEL.r + 0.2);
    const rr = Math.hypot(x, z); if (rr > R - 0.6) { x *= (R - 0.6) / rr; z *= (R - 0.6) / rr; K.v *= 0.8; }
    K.x = x; K.z = z;
    kw.position.set(x, 0, z); kw.rotation.y = K.rot;
    wiel.rotation.x += K.v * dt / 0.2;
    kw.rotation.z = Math.sin(performance.now() / 90) * 0.02 * Math.min(1, Math.abs(K.v));
  }
  cv.addEventListener("pointerdown", (ev) => { if (spelen) { jSt = { x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(ev.pointerId); } });
  cv.addEventListener("pointermove", (ev) => { if (spelen && jSt) { jSt.dx = ev.clientX - jSt.x; jSt.dy = ev.clientY - jSt.y; } });
  addEventListener("pointerup", () => { jSt = null; });
  const volg = new THREE.Vector3(), kijk = new THREE.Vector3();
  function volgCamera(calm) {
    volg.set(K.x - Math.sin(K.rot) * 7.5, 5.2, K.z - Math.cos(K.rot) * 7.5);
    camera.position.lerp(volg, calm ? 1 : 0.06);
    kijk.lerp(v.set(K.x, 0.6, K.z), calm ? 1 : 0.12);
    camera.lookAt(kijk.x, kijk.y + eiland.position.y, kijk.z);
  }

  // ---------- de lus ----------
  let laatsteP = -1;
  function frame(nu) {
    requestAnimationFrame(frame);
    if (!zichtbaar) return;
    const t = nu / 1000, calm = still(), dt = Math.min(0.05, (nu - (frame.vorige || nu)) / 1000); frame.vorige = nu;
    const doelP = spelen ? 1 : target;
    prog += (doelP - prog) * (calm ? 1 : spelen ? 0.03 : 0.06);
    const p = prog;
    ui(p);
    // dag en nacht
    let zonHoek = 0.6;
    if (spelen && !calm) { dagKlok += dt / 70; const c = Math.cos(dagKlok * Math.PI * 2); nacht += (smooth((0.15 - c) / 0.6) - nacht) * 0.08; zonHoek = 0.6 + dagKlok * Math.PI * 2; }
    else nacht += ((donker() ? 1 : 0) - nacht) * (calm ? 1 : 0.06);
    lichtOp(nacht, zonHoek);
    koplamp.intensity = nacht * 25; lampje.material.color.setScalar(mix(0.85, 1.6, nacht));
    if (spelen) { rijden(dt); volgCamera(calm); }
    else { if (!neer) { sleep += sleepV; sleepV *= 0.93; } cameraOp(p, t, calm); }
    U.uT.value = calm ? 0 : t;
    U.uGras.value = 0.35 + smooth(p / 0.6) * 0.6;
    U.uBloei.value = smooth((p - 0.3) / 0.25);
    if (Math.abs(p - laatsteP) > 0.0005) { laatsteP = p; bomenOp(p); for (const B of BOUW) { const k = smooth((p - B.P.at) / 0.08); B.G.scale.set(1, Math.max(1e-3, k), 1); B.G.visible = k > 0.001; } }
    schuim.forEach((m, i) => { m.rotation.z = (calm ? 0 : t * (0.12 + i * 0.05)) * (i % 2 ? -1 : 1); });
    dwarrel.visible = p > 0.15; if (!calm && dwarrel.visible) dwarrelOp(t); else if (laatsteP === p) dwarrelOp(0);
    eiland.position.y = calm ? 0 : Math.sin(t * 0.6) * 0.15;
    if (mijn) { mijnGroei = Math.min(1, mijnGroei + 0.03); mijn.scale.setScalar(0.4 + 0.6 * (1 - Math.pow(1 - mijnGroei, 3))); mijn.userData.ring.material.opacity = 0.45 + 0.35 * Math.sin(t * 3); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  film.classList.add("ready");
}
