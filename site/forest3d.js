// De Steinse Meent · 3D-scrollfilm: het bos groeit van 2027 tot 2040 terwijl je scrolt.
import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

const film = document.querySelector(".film");
const cv = document.getElementById("forest3d");
const html = document.documentElement;
const still = () => html.classList.contains("gb-stil") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const nl = (n) => Math.round(n).toLocaleString("nl-NL");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
} catch (e) { film.classList.add("no-webgl"); }

if (renderer) {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  // echte texturen (CC0, Poly Haven): grond, pad, schors, hout en steen
  const laad = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (naam, rx = 1, ry = rx) => {
    const zet = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = Math.min(8, maxAniso); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    return { map: zet(laad.load(`textuur/${naam}.jpg`), true), normalMap: zet(laad.load(`textuur/${naam}-n.jpg`), false) };
  };
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 85);

  // ---------- lucht ----------
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(78, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(bot, mid, smoothstep(-0.05, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.65, h)); gl_FragColor = vec4(c,1.0); }",
  }));
  scene.add(sky);
  // echte lucht en licht uit een HDRI-foto (Kloofendal, Poly Haven, CC0)
  const pmrem = new THREE.PMREMGenerator(renderer);
  new RGBELoader().load("textuur/lucht.hdr", (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = hdr;
    scene.environment = pmrem.fromEquirectangular(hdr).texture;
    sky.visible = false;
  });
  scene.fog = new THREE.FogExp2(0x1a2a22, 0.045);

  // ---------- licht ----------
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x1d2a14, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2a8, 2.2);
  sun.position.set(-14, 9, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  // ---------- pad, poelen en weides ----------
  // Een lange wandeling: zo'n 120 meter snipperpad, met water en bloemen links en rechts.
  const pathPts = [[0, 44], [-2.5, 34], [2, 24], [-1.6, 14], [2.4, 4], [-1, -6], [3, -16], [-2, -26], [1.5, -36], [-2.4, -46], [1, -56], [0, -64], [0.5, -70]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  const PAD = pathCurve.getSpacedPoints(400);
  const nearPath = (x, z) => { let d = 1e9; for (let i = 0; i < PAD.length; i += 2) { const p = PAD[i]; const dd = (p.x - x) ** 2 + (p.z - z) ** 2; if (dd < d) d = dd; } return Math.sqrt(d); };
  const langs = (u, side, off) => { const pt = pathCurve.getPointAt(u), tg = pathCurve.getTangentAt(u); return { x: pt.x - tg.z * side * off, z: pt.z + tg.x * side * off }; };
  // plekken uit het plan (zones A, B en E): entree met zitcirkel, leercentrum, amfitheater, doe-ruimte met kas
  const PLEKKEN = [
    { naam: "entree", u: 0.025, side: 1, off: 5, r: 4.5, at: 0.05 },
    { naam: "leercentrum", u: 0.2, side: -1, off: 9.5, r: 7.5, at: 0.1 },
    { naam: "amfitheater", u: 0.45, side: 1, off: 11, r: 7.5, at: 0.18 },
    { naam: "kas", u: 0.72, side: -1, off: 10, r: 8, at: 0.14 },
  ].map((P) => ({ ...P, ...langs(P.u, P.side, P.off) }));
  // een plek en de strook tussen plek en pad blijven open, zodat je hem vanaf het pad ziet
  const inPlek = (x, z, m = 0) => PLEKKEN.some((P) => {
    if (Math.hypot(x - P.x, z - P.z) < P.r + m) return true;
    const pt = pathCurve.getPointAt(P.u), dx = pt.x - P.x, dz = pt.z - P.z, L2 = dx * dx + dz * dz;
    const k = clamp(((x - P.x) * dx + (z - P.z) * dz) / L2), qx = P.x + dx * k, qz = P.z + dz * k;
    return Math.hypot(x - qx, z - qz) < P.r * 0.8 + m;
  });
  const POELEN = [{ ...langs(0.27, 1, 7), r: 5 }, { ...langs(0.62, -1, 7.5), r: 5.5 }, { ...langs(0.08, -1, 8), r: 3.6 }];
  const WEIDES = [{ ...langs(0.14, 1, 8), r: 7 }, { ...langs(0.4, -1, 8), r: 7.5 }, { ...langs(0.5, 1, 8), r: 7 }, { ...langs(0.78, 1, 8), r: 7.5 }, { ...langs(0.88, -1, 7), r: 6.5 }, { x: 1, z: -74, r: 8 }];

  // ---------- grond ----------
  const groundGeo = new THREE.PlaneGeometry(140, 170, 140, 170);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, 0, -12);
  const gp = groundGeo.attributes.position;
  const hill0 = (x, z) => Math.sin(x * 0.12) * 0.35 + Math.cos(z * 0.09 + 1) * 0.4 + Math.sin((x + z) * 0.05) * 0.6 + (z < -62 ? (-62 - z) * 0.14 : 0);
  const AMFI = PLEKKEN.find((P) => P.naam === "amfitheater");
  const kuil = (x, z) => POELEN.reduce((a, P) => a + 0.9 * Math.exp(-((x - P.x) ** 2 + (z - P.z) ** 2) / (P.r * P.r * 0.7)), 0)
    + 1.5 * (1 - smooth((Math.hypot(x - AMFI.x, z - AMFI.z) - 2.5) / 5)); // het amfitheater ligt in een kom
  const hill = (x, z) => hill0(x, z) - kuil(x, z);
  const inPoel = (x, z, m = 0) => POELEN.some((P) => Math.hypot(x - P.x, z - P.z) < P.r + m);
  const inWeide = (x, z) => WEIDES.some((W) => Math.hypot(x - W.x, z - W.z) < W.r);
  for (let i = 0; i < gp.count; i++) gp.setY(i, hill(gp.getX(i), gp.getZ(i)));
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ ...tex("gras", 70, 85), roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8) });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // snipperpad als lint dat het reliëf volgt
  {
    const pos = [], idx = [], uv = [];
    PAD.forEach((pt, i) => {
      uv.push(0, i * 0.15, 1, i * 0.15);
      const tg = pathCurve.getTangentAt(i / (PAD.length - 1)), w = 0.8 + 0.12 * Math.sin(i * 0.37);
      for (const sd of [-1, 1]) { const x = pt.x - tg.z * sd * w, z = pt.z + tg.x * sd * w; pos.push(x, hill(x, z) + 0.04, z); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const padMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...tex("pad"), color: 0xd8c8b0, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    padMesh.receiveShadow = true; scene.add(padMesh);
  }

  // minder planten op kleine schermen, zodat telefoons soepel blijven
  const veel = innerWidth >= 700 ? 1 : 0.5;

  const fruitGeoW = new THREE.SphereGeometry(0.09, 10, 8);
  // ---------- water ----------
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x3f7f9a, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.88 });
  const waters = POELEN.map((P) => {
    const geo = new THREE.CircleGeometry(P.r, 48), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), a = Math.atan2(y, x), k = 1 + 0.12 * Math.sin(a * 3 + P.x) + 0.06 * Math.sin(a * 7); pos.setXY(i, x * k, y * k * 0.8); }
    geo.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(geo, waterMat);
    w.position.set(P.x, hill0(P.x, P.z) - 0.35, P.z); w.receiveShadow = true; scene.add(w); return w;
  });
  // riet en lisdodde rond het water
  const rietGeo = new THREE.ConeGeometry(0.03, 1.0, 3); rietGeo.translate(0, 0.5, 0);
  const rietMat = new THREE.MeshStandardMaterial({ color: 0x7d8f3e, roughness: 0.9, side: THREE.DoubleSide });
  const RIET = 900, riet = new THREE.InstancedMesh(rietGeo, rietMat, RIET), rietData = [];
  for (let i = 0; i < RIET; i++) {
    const P = POELEN[i % POELEN.length], a = rnd() * 6.28, d = P.r * (0.85 + rnd() * 0.35);
    const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d * 0.8;
    if (nearPath(x, z) < 1.1) { rietData.push(null); continue; }
    rietData.push({ x, z, y: hill(x, z), r: rnd() * 6.28, k: 0.6 + rnd() * 0.8, lean: (rnd() - 0.5) * 0.3 });
  }
  scene.add(riet);
  // waterlelies
  const lelieGeo = new THREE.CircleGeometry(0.28, 10); lelieGeo.rotateX(-Math.PI / 2);
  const lelieMat = new THREE.MeshStandardMaterial({ color: 0x4f8a3a, roughness: 0.7 });
  const lelieBloem = new THREE.MeshStandardMaterial({ color: 0xfff4f8, emissive: 0x332228, roughness: 0.5 });
  const lelies = [];
  POELEN.forEach((P, j) => { for (let i = 0; i < 14; i++) {
    const a = rnd() * 6.28, d = rnd() * P.r * 0.6, l = new THREE.Mesh(lelieGeo, lelieMat);
    l.position.set(P.x + Math.cos(a) * d, waters[j].position.y + 0.02, P.z + Math.sin(a) * d * 0.8);
    if (i % 3 === 0) { const b = new THREE.Mesh(fruitGeoW, lelieBloem); b.position.y = 0.05; b.scale.set(1.3, 0.8, 1.3); l.add(b); }
    l.scale.setScalar(0.001); scene.add(l); lelies.push(l);
  } });

  // ---------- gras (instanced) ----------
  const bladeGeo = new THREE.ConeGeometry(0.022, 0.36, 3, 1);
  bladeGeo.translate(0, 0.16, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6f8f3c, side: THREE.DoubleSide, roughness: 0.9 });
  const GRASS = Math.round(26000 * veel);
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS);
  const grassData = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < GRASS; i++) {
    // het meeste gras dicht bij het pad, waar je het ziet
    let x, z;
    if (rnd() < 0.7) { const u = rnd(), w = langs(u, rnd() < 0.5 ? -1 : 1, 0.9 + rnd() * 14); x = w.x; z = w.z; }
    else { x = (rnd() - 0.5) * 60; z = 48 - rnd() * 128; }
    if (inPoel(x, z, -0.6) || nearPath(x, z) < 0.85) { x = 60; z = 60; }
    grassData.push({ x, z, y: hill(x, z), r: rnd() * 6.28, k: 0.6 + rnd() * 0.9, lean: (rnd() - 0.5) * 0.5 });
  }
  { const c = new THREE.Color(); for (let i = 0; i < GRASS; i++) { c.setHSL(0.2 + rnd() * 0.08, 0.25 + rnd() * 0.2, 0.62 + rnd() * 0.3); grass.setColorAt(i, c); } }
  scene.add(grass);

  // ---------- bloemenweides (instanced) ----------
  // Echte bloemen: een krans blaadjes om een hartje, op een steel. Vier soorten uit een Limburgse weide.
  const plak = (geos) => { // eenvoudige samenvoeging van niet-geïndexeerde geometrieën
    const ps = [], ns = [];
    geos.forEach((g) => { g = g.index ? g.toNonIndexed() : g; ps.push(...g.attributes.position.array); ns.push(...g.attributes.normal.array); });
    const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); r.setAttribute("normal", new THREE.Float32BufferAttribute(ns, 3)); return r;
  };
  const krans = (n, lang, breed, kom) => plak(Array.from({ length: n }, (_, i) => {
    const g = new THREE.SphereGeometry(1, 8, 5); g.scale(lang, 0.012, breed); g.translate(lang * 0.95, 0, 0);
    g.rotateZ(kom); g.rotateY((i / n) * Math.PI * 2); return g;
  }));
  const SOORTEN = [
    { naam: "margriet", blad: krans(14, 0.07, 0.018, 0.12), hart: 0.032, kleur: 0xfbfaf2, hk: 0xf2c21b, h: 0.5, n: 0.32 },
    { naam: "korenbloem", blad: krans(9, 0.05, 0.022, 0.45), hart: 0.022, kleur: 0x3f6fe0, hk: 0x2a3a8a, h: 0.45, n: 0.22 },
    { naam: "klaproos", blad: krans(4, 0.06, 0.06, 0.35), hart: 0.02, kleur: 0xe23b2a, hk: 0x1a1a1a, h: 0.55, n: 0.22 },
    { naam: "knoopkruid", blad: krans(16, 0.035, 0.01, 0.9), hart: 0.035, kleur: 0xb04ad1, hk: 0x7a2a90, h: 0.5, n: 0.24 },
  ];
  const hartGeo = new THREE.SphereGeometry(1, 10, 6); hartGeo.scale(1, 0.55, 1);
  const steelGeo = new THREE.CylinderGeometry(0.006, 0.009, 1, 4); steelGeo.translate(0, 0.5, 0);
  const BLOEM = Math.round(9000 * veel);
  const bloemData = [];
  for (let i = 0; i < BLOEM; i++) {
    let x, z;
    if (i % 6) { const W = WEIDES[i % WEIDES.length], a = rnd() * 6.28, d = Math.sqrt(rnd()) * W.r; x = W.x + Math.cos(a) * d; z = W.z + Math.sin(a) * d; }
    else { const w = langs(rnd(), rnd() < 0.5 ? -1 : 1, 1 + rnd() * 5); x = w.x; z = w.z; } // bermbloemen langs het pad
    if (inPoel(x, z, 0.3) || inPlek(x, z) || nearPath(x, z) < 0.95) continue;
    let r = rnd(), sk = 0; while (sk < SOORTEN.length - 1 && r > SOORTEN[sk].n) { r -= SOORTEN[sk].n; sk++; }
    bloemData.push({ x, z, y: hill(x, z), k: 0.75 + rnd() * 0.6, r: rnd() * 6.28, tilt: (rnd() - 0.5) * 0.5, at: 0.08 + rnd() * 0.3, sk });
  }
  const bloemLagen = SOORTEN.map((S, j) => {
    const mijn = bloemData.filter((d) => d.sk === j);
    const blad = new THREE.InstancedMesh(S.blad, new THREE.MeshStandardMaterial({ color: S.kleur, roughness: 0.55, side: THREE.DoubleSide, emissive: S.kleur, emissiveIntensity: 0.08 }), mijn.length);
    const hart = new THREE.InstancedMesh(hartGeo, new THREE.MeshStandardMaterial({ color: S.hk, roughness: 0.7 }), mijn.length);
    const steel = new THREE.InstancedMesh(steelGeo, grassMat, mijn.length);
    blad.frustumCulled = hart.frustumCulled = steel.frustumCulled = false;
    scene.add(blad, hart, steel);
    return { S, mijn, blad, hart, steel };
  });
  const mBl = new THREE.Matrix4(), ofs = new THREE.Vector3(), qq = new THREE.Quaternion();
  function bloemenOp(p, t, calm) {
    for (const L of bloemLagen) {
      L.mijn.forEach((d, i) => {
        const g2 = Math.max(0.001, smooth((p - d.at) / 0.22) * d.k), wind = calm ? 0 : Math.sin(t * 1.3 + d.x * 0.6 + d.z * 0.3) * 0.12;
        e.set(d.tilt + wind, d.r, wind * 0.5); q.setFromEuler(e);
        const H = L.S.h * g2;
        // steel
        v.set(d.x, d.y, d.z); s.set(g2, H, g2); L.steel.setMatrixAt(i, m4.compose(v, q, s));
        // bloemhoofd op de top van de gebogen steel
        ofs.set(0, H, 0).applyQuaternion(q).add(v);
        s.setScalar(g2); L.blad.setMatrixAt(i, mBl.compose(ofs, q, s));
        s.setScalar(L.S.hart * g2); L.hart.setMatrixAt(i, mBl.compose(ofs, q, s));
      });
      L.steel.instanceMatrix.needsUpdate = L.blad.instanceMatrix.needsUpdate = L.hart.instanceMatrix.needsUpdate = true;
    }
  }


  // ---------- bomen: zachte, organische kruinen ----------
  const blobGeo = (() => {
    const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.09 * Math.sin(v.x * 4.1 + v.y * 2.3) + 0.07 * Math.sin(v.z * 5.3 - v.x * 1.7) + 0.05 * Math.sin(v.y * 7.1);
      v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * 0.86, v.z);
    }
    g.computeVertexNormals(); return g;
  })();
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.13, 1, 8);
  trunkGeo.translate(0, 0.5, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ ...tex("schors", 1, 3), color: 0xb8a898, roughness: 0.95 });
  const leafMats = [0x1f4a26, 0x2a5a2c, 0x335f2e, 0x3d6a33, 0x4a7a3a, 0x568640].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  const fruitMats = [new THREE.MeshStandardMaterial({ color: 0xd9343a, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x8a2aa8, roughness: 0.4 })];
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xfff1f6, emissive: 0x553344, roughness: 0.6 });
  const fruitGeo = new THREE.SphereGeometry(0.07, 10, 8);

  const KINDS = [
    { k: "hoog", n: 70, h: [6, 9], r: [1.9, 2.7], start: 0.06, mat: 0.85, trunk: true, clear: 4, gap: 4.5 },
    { k: "laag", n: 120, h: [2.6, 3.6], r: [1.0, 1.4], start: 0.07, mat: 0.6, trunk: true, fruit: true, clear: 2.8 },
    { k: "struik", n: 260, h: [0.8, 1.4], r: [0.55, 0.85], start: 0.08, mat: 0.35, fruit: true, clear: 1.5 },
    { k: "kruid", n: 420, h: [0.2, 0.4], r: [0.18, 0.32], start: 0.09, mat: 0.18, clear: 0.95 },
  ];
  const plants = [];
  for (const K of KINDS) {
    let placed = 0, tries = 0;
    const N = Math.round(K.n * veel);
    while (placed < N && tries++ < 6000) {
      // twee op de drie planten langs het pad, de rest verspreid: zo loop je er echt tussendoor
      let x, z;
      if (rnd() < 0.66) {
        const u = rnd(), pt = pathCurve.getPoint(u), tg = pathCurve.getTangent(u), side = rnd() < 0.5 ? -1 : 1, off = K.clear + rnd() * 7;
        x = pt.x - tg.z * side * off; z = pt.z + tg.x * side * off;
      } else { x = (rnd() - 0.5) * 44; z = 46 - rnd() * 124; }
      if (nearPath(x, z) < K.clear) continue;
      if (inPoel(x, z, K.trunk ? 2 : 0.6)) continue;
      if (inPlek(x, z, K.trunk ? 2.5 : 0)) continue;
      if (K.trunk && (inWeide(x, z) || (z < -64 && Math.abs(x - 1) < 9))) continue; // vrij zicht vanaf de uitkijkheuvel
      if (K.gap && plants.some((p) => p.K.k === K.k && Math.hypot(p.x - x, p.z - z) < K.gap)) continue;
      const g = new THREE.Group();
      g.position.set(x, hill(x, z), z);
      g.rotation.y = rnd() * 6.28;
      const H = K.h[0] + rnd() * (K.h[1] - K.h[0]), R = K.r[0] + rnd() * (K.r[1] - K.r[0]);
      if (K.trunk) { const t = new THREE.Mesh(trunkGeo, trunkMat); t.scale.set(H * 0.18, H * 0.62, H * 0.18); t.castShadow = true; g.add(t); }
      const lm = leafMats[(K.k === "hoog" ? 0 : K.k === "laag" ? 2 : 3) + Math.floor(rnd() * 3)];
      const cy = K.trunk ? H * 0.68 : H * 0.45;
      const lobes = K.k === "kruid" ? 1 : K.k === "struik" ? 3 : 5;
      const lobjes = [];
      for (let i = 0; i < lobes; i++) {
        const b = new THREE.Mesh(blobGeo, lm);
        const a = (i / lobes) * 6.28 + rnd(), off = i === 0 ? 0 : R * 0.45;
        b.position.set(Math.cos(a) * off, cy + (i === 0 ? 0 : (rnd() - 0.3) * R * 0.5), Math.sin(a) * off);
        const k = (i === 0 ? 1 : 0.65 + rnd() * 0.2) * R;
        b.scale.set(k, k * 0.9, k);
        b.castShadow = K.k !== "kruid"; b.receiveShadow = true;
        g.add(b);
        if (K.k !== "kruid") { b.scale.multiplyScalar(0.84); lobjes.push({ c: b.position.clone(), r: k }); }
      }
      const extras = [];
      if (K.fruit) {
        const fm = fruitMats[K.k === "struik" ? 2 * (rnd() < 0.5) : rnd() < 0.7 ? 0 : 1];
        for (let i = 0; i < (K.k === "laag" ? 14 : 8); i++) {
          const f = new THREE.Mesh(fruitGeo, rnd() < 0.5 && K.k === "laag" ? blossomMat : fm);
          const a = rnd() * 6.28, el = (rnd() - 0.3) * 1.2;
          f.position.set(Math.cos(a) * R * 0.95, cy + Math.sin(el) * R * 0.7, Math.sin(a) * R * 0.95);
          f.userData.blossom = f.material === blossomMat;
          f.visible = false; g.add(f); extras.push(f);
        }
      }
      const start = K.start + rnd() * 0.06;
      g.scale.setScalar(0.001);
      scene.add(g);
      plants.push({ g, K, x, z, start, mat: K.mat * (0.85 + rnd() * 0.3), extras, sway: rnd() * 6.28, lobjes, tint: rnd() });
      placed++;
    }
  }

  // ---------- bladeren: losse bladkaarten rond elke kroon ----------
  const bladDoek = document.createElement("canvas"); bladDoek.width = bladDoek.height = 256;
  {
    const c = bladDoek.getContext("2d");
    const blad = (x, y, l, b, hoek, kleur) => {
      c.save(); c.translate(x, y); c.rotate(hoek);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(b, -l * 0.3, b, -l * 0.75, 0, -l); c.bezierCurveTo(-b, -l * 0.75, -b, -l * 0.3, 0, 0);
      const gr = c.createLinearGradient(-b, 0, b, 0); gr.addColorStop(0, kleur[0]); gr.addColorStop(1, kleur[1]); c.fillStyle = gr; c.fill();
      c.strokeStyle = "rgba(220,240,190,.35)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * 0.95); c.stroke();
      c.restore();
    };
    const tinten = [["#2f5a24", "#4f7f36"], ["#3a6a2a", "#6a9a45"], ["#28501f", "#46743a"], ["#4a7a30", "#7aa850"]];
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 20 + rnd() * 80; blad(128 + Math.cos(a) * d * 0.6, 128 + Math.sin(a) * d * 0.6 + 30, 50 + rnd() * 40, 14 + rnd() * 10, a + Math.PI / 2 + (rnd() - 0.5), tinten[i % 4]); }
  }
  const bladTex = new THREE.CanvasTexture(bladDoek); bladTex.colorSpace = THREE.SRGBColorSpace; bladTex.anisotropy = Math.min(8, maxAniso);
  const bladMat = new THREE.MeshStandardMaterial({ map: bladTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  const bladGeo = new THREE.PlaneGeometry(1, 1);
  const kaarten = []; // { P, m (lokaal) }
  const kq = new THREE.Quaternion(), ke = new THREE.Euler(), kv = new THREE.Vector3(), ks = new THREE.Vector3(), kd = new THREE.Vector3();
  for (const P of plants) {
    const per = P.K.k === "hoog" ? 34 : P.K.k === "laag" ? 20 : 12, maat = P.K.k === "hoog" ? 1.1 : P.K.k === "laag" ? 0.75 : 0.5;
    for (const L of P.lobjes) for (let i = 0; i < Math.round(per * veel + 4); i++) {
      kd.set(rnd() - 0.5, rnd() - 0.35, rnd() - 0.5).normalize();
      kv.copy(L.c).addScaledVector(kd, L.r * (0.7 + rnd() * 0.32));
      ke.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28); kq.setFromEuler(ke);
      const sc = maat * (0.7 + rnd() * 0.6); ks.set(sc, sc, sc);
      kaarten.push({ P, m: new THREE.Matrix4().compose(kv, kq, ks) });
    }
  }
  const bladeren = new THREE.InstancedMesh(bladGeo, bladMat, kaarten.length);
  bladeren.frustumCulled = false; bladeren.receiveShadow = true;
  const kc = new THREE.Color();
  kaarten.forEach((k, i) => { kc.setHSL(0.24 + (k.P.tint - 0.5) * 0.06, 0.35 + k.P.tint * 0.2, 0.55 + (rnd() - 0.5) * 0.18); bladeren.setColorAt(i, kc); });
  scene.add(bladeren);
  const km = new THREE.Matrix4();
  function bladerenOp() {
    for (const P of plants) P.g.updateMatrix();
    kaarten.forEach((k, i) => bladeren.setMatrixAt(i, km.multiplyMatrices(k.P.g.matrix, k.m)));
    bladeren.instanceMatrix.needsUpdate = true;
  }

  // ---------- bijen en vuurvliegjes ----------
  const BEES = Math.round(700 * veel);
  const beeGeo = new THREE.BufferGeometry();
  const beePos = new Float32Array(BEES * 3), beeSeed = [];
  for (let i = 0; i < BEES; i++) beeSeed.push([(rnd() - 0.5) * 26, 0.3 + rnd() * 2.2, 46 - rnd() * 124, rnd() * 6.28, 0.4 + rnd()]);
  beeGeo.setAttribute("position", new THREE.BufferAttribute(beePos, 3));
  const dot = document.createElement("canvas"); dot.width = dot.height = 32; { const c = dot.getContext("2d"), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
  const beeMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: 0xffeb00, size: 0.12, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const bees = new THREE.Points(beeGeo, beeMat);
  scene.add(bees);

  // ---------- bouwwerken uit het plan ----------
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const hout = M(0xffffff, tex("hout", 2)), houtDonker = M(0x9a8a7a, tex("hout", 2)), dakGroen = M(0x6a8a4a, tex("gras", 3)), steen = M(0xe8dccb, tex("steen", 12, 2)), podium = M(0xb5553a), raam = M(0x1e2a2a, { roughness: 0.2, metalness: 0.3 });
  const glas = M(0xcfe6f0, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const blok = (w, h, d, mat, x = 0, y = 0, z = 0, g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const stam = (len, r, mat, x, y, z, ry, g) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat); m.rotation.set(0, ry, Math.PI / 2); m.position.set(x, y + r, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const kijkNaarPad = (P, g) => { const pt = pathCurve.getPointAt(Math.max(0, P.u - 0.06)); g.rotation.y = Math.atan2(pt.x - P.x, pt.z - P.z); };
  const BOUW = PLEKKEN.map((P) => {
    const g = new THREE.Group(); g.position.set(P.x, hill(P.x, P.z) - 0.05, P.z); kijkNaarPad(P, g);
    if (P.naam === "entree") {
      // zitcirkel van boomstammen en een bord met de huisregels
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; stam(1.6, 0.2, houtDonker, Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4, a + Math.PI / 2, g); }
      blok(0.12, 1.4, 0.12, hout, -0.8, 0, 3.2, g); blok(0.12, 1.4, 0.12, hout, 0.8, 0, 3.2, g);
      blok(1.9, 1.0, 0.08, M(0x23483a), 0, 1.0, 3.2, g);
    } else if (P.naam === "leercentrum") {
      // houten leslokaal met groen dak, veranda en insectenhotel
      blok(7, 0.3, 5, houtDonker, 0, 0, 0, g);
      blok(6.4, 2.8, 4.2, hout, 0, 0.3, -0.3, g);
      for (const x of [-2, 0, 2]) blok(1.2, 1.1, 0.06, raam, x, 1.3, 1.82, g);
      blok(1.1, 2.1, 0.06, raam, 2.6, 0.3, 1.82, g);
      const dak = blok(7.4, 0.35, 5.6, dakGroen, 0, 3.1, -0.1, g); dak.rotation.x = -0.12;
      for (const x of [-3.3, 3.3]) blok(0.16, 2.9, 0.16, houtDonker, x, 0.3, 2.3, g);
      const hotel = new THREE.Group(); hotel.position.set(4.6, 0, 1.4); g.add(hotel);
      blok(1, 1.6, 0.5, houtDonker, 0, 0, 0, hotel); blok(0.85, 1.3, 0.1, M(0xa07a4a), 0, 0.15, 0.25, hotel);
      const kap = blok(1.2, 0.12, 0.7, dakGroen, 0, 1.6, 0, hotel); kap.rotation.z = 0.05;
      for (let i = 0; i < 3; i++) stam(1.2, 0.18, houtDonker, -1.5 + i * 1.5, 0, 3.6, 0, g); // bankjes voor de les buiten
    } else if (P.naam === "amfitheater") {
      // zitvorm: trappen in een halve kom rond een rood podium, zoals een klein Romeins theater
      const prof = [new THREE.Vector2(0.01, -0.6), new THREE.Vector2(0.01, 0)];
      let r = 2.2; prof.push(new THREE.Vector2(r, 0));
      for (let i = 1; i <= 6; i++) { prof.push(new THREE.Vector2(r, i * 0.38)); r += 0.75; prof.push(new THREE.Vector2(r, i * 0.38)); }
      prof.push(new THREE.Vector2(r, -0.6));
      const fi = Math.PI * 1.15, f0 = -fi / 2 + Math.PI * 0.5;
      const kom = new THREE.Mesh(new THREE.LatheGeometry(prof, 64, f0, fi), steen); kom.castShadow = kom.receiveShadow = true; g.add(kom);
      const schijf = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), podium); schijf.rotation.x = -Math.PI / 2; schijf.position.y = 0.02; schijf.receiveShadow = true; g.add(schijf);
      const vorm = new THREE.Shape(prof.slice(1, -1).map((v2) => new THREE.Vector2(v2.x, v2.y))); vorm.lineTo(r, -0.6); vorm.lineTo(0.01, -0.6);
      for (const f of [f0, f0 + fi]) { const kap = new THREE.Mesh(new THREE.ShapeGeometry(vorm), steen); kap.material = steen; kap.rotation.y = f - Math.PI / 2; g.add(kap); }
      steen.side = THREE.DoubleSide;
    } else if (P.naam === "kas") {
      // doe-ruimte: een kas, kweekbedden, compostbakken en een regenton
      const kas = new THREE.Group(); kas.position.set(0, 0, -1.5); g.add(kas);
      const W = 4, L = 6, H = 2.1;
      blok(W, 0.3, L, houtDonker, 0, 0, 0, kas);
      const wand = (w, h, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glas); m.position.set(x, 0.3 + h / 2, z); m.rotation.y = ry; kas.add(m); };
      wand(L, H, -W / 2, 0, Math.PI / 2); wand(L, H, W / 2, 0, Math.PI / 2); wand(W, H, 0, -L / 2, 0); wand(W, H, 0, L / 2, 0);
      for (const sd of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.6), glas); d.rotation.order = "YXZ"; d.rotation.set(sd * -0.9, Math.PI / 2, 0); d.position.set(sd * W / 4, 0.3 + H + 0.81, 0); kas.add(d); }
      for (const x of [-W / 2, W / 2]) for (const z of [-L / 2, 0, L / 2]) blok(0.07, H, 0.07, M(0xeeeeea), x, 0.3, z, kas);
      blok(0.07, 0.07, L, M(0xeeeeea), 0, 0.3 + H + 1.6, 0, kas);
      for (const x of [-1.1, 1.1]) { blok(1.1, 0.5, 4.6, houtDonker, x, 0.3, 0, kas); blok(1.0, 0.06, 4.5, M(0x3a2a1a), x, 0.8, 0, kas); for (let i = 0; i < 6; i++) { const pl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), leafMats[3]); pl.position.set(x, 0.95, -2 + i * 0.8); kas.add(pl); } }
      for (let i = 0; i < 3; i++) { blok(1.4, 0.9, 1.4, hout, 3.6, 0, -3 + i * 1.6, g); blok(1.25, 0.05, 1.25, M(0x4a3420), 3.6, 0.88, -3 + i * 1.6, g); }
      for (const z of [-1.5, 1.5]) { blok(1.2, 0.45, 2.6, houtDonker, -3.8, 0, z + 1.2, g); for (let i = 0; i < 4; i++) { const pl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), leafMats[4]); pl.position.set(-3.8, 0.6, z + 0.3 + i * 0.6); g.add(pl); } }
      const ton = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 16), M(0x23483a)); ton.position.set(2.4, 0.5, 2); ton.castShadow = true; g.add(ton);
    }
    g.scale.setScalar(0.001); scene.add(g);
    return { P, g };
  });

  // ---------- de wandelaar ----------
  // Een eenvoudige figuur die over het pad loopt; jij volgt over zijn schouder.
  const loper = new THREE.Group();
  const huid = new THREE.MeshStandardMaterial({ color: 0xd9a77f, roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x3e4f3a, roughness: 0.9 });
  const broek = new THREE.MeshStandardMaterial({ color: 0x3a4660, roughness: 0.9 });
  const schoen = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 });
  const ledemaat = (r1, r2, len, mat) => { const g = new THREE.CapsuleGeometry((r1 + r2) / 2, len, 4, 8); g.translate(0, -len / 2 - (r1 + r2) / 2, 0); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; };
  const romp = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 4, 10), shirt); romp.position.y = 1.18; romp.scale.z = 0.72; romp.castShadow = true;
  const hoofd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), huid); hoofd.position.y = 1.67; hoofd.castShadow = true;
  const haar = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12, 0, 6.28, 0, 1.7), new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.9 })); haar.position.y = 1.69; haar.rotation.x = -0.35;
  const rugzak = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.16), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.8 })); rugzak.position.set(0, 1.25, -0.2); rugzak.castShadow = true;
  const heup = (x) => { const g = new THREE.Group(); g.position.set(x, 0.9, 0); const been = ledemaat(0.07, 0.06, 0.62, broek); g.add(been); const voet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), schoen); voet.position.set(0, -0.86, 0.05); g.add(voet); return g; };
  const schouder = (x) => { const g = new THREE.Group(); g.position.set(x, 1.48, 0); g.add(ledemaat(0.05, 0.045, 0.5, shirt)); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), huid); hand.position.y = -0.66; g.add(hand); return g; };
  const beenL = heup(-0.11), beenR = heup(0.11), armL = schouder(-0.26), armR = schouder(0.26);
  loper.add(romp, hoofd, haar, rugzak, beenL, beenR, armL, armR);
  scene.add(loper);

  // ---------- camera: overzicht, dan achter de wandelaar aan, dan de uitkijkheuvel ----------
  const IN = 0.08, UIT = 0.93;
  const opPad = (u) => { const pt = pathCurve.getPointAt(clamp(u)); pt.y = hill(pt.x, pt.z); return pt; };
  const start = new THREE.Vector3(4, 14, 62), startLook = new THREE.Vector3(0, 0, 20);
  const top = new THREE.Vector3(0.5, 0, -74); top.y = hill(top.x, top.z);
  const eind = new THREE.Vector3(10, top.y + 9, -84), eindLook = new THREE.Vector3(-1, 0, -30);
  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), achter = new THREE.Vector3();
  let stap = 0, vorigU = 0;
  function cameraOp(p, t, calm) {
    // waar is de wandelaar?
    const u = clamp((p - IN) / (UIT - IN));
    const pos = u < 1 ? opPad(u) : opPad(1).lerp(top, smooth((p - UIT) / (1 - UIT) * 2));
    const voor = opPad(Math.min(1, u + 0.01));
    loper.position.copy(pos);
    loper.rotation.y = Math.atan2(voor.x - pos.x, voor.z - pos.z) || loper.rotation.y;
    // stappen: de benen bewegen alleen als hij echt loopt
    const ds = Math.abs(u - vorigU) * pathCurve.getLength(); vorigU = u;
    stap += ds * 1.9;
    const zwaai = calm ? 0 : Math.min(1, ds * 25) * 0.55;
    beenL.rotation.x = Math.sin(stap) * zwaai; beenR.rotation.x = -Math.sin(stap) * zwaai;
    armL.rotation.x = -Math.sin(stap) * zwaai * 0.8; armR.rotation.x = Math.sin(stap) * zwaai * 0.8;
    romp.position.y = 1.18 + Math.abs(Math.cos(stap)) * zwaai * 0.04;
    // achter en iets boven de wandelaar, met af en toe een blik opzij
    tA.set(Math.sin(loper.rotation.y), 0, Math.cos(loper.rotation.y));
    const opzij = Math.sin(u * 11) * 0.9;
    achter.copy(pos).addScaledVector(tA, -4.6); achter.x += -tA.z * opzij * 1.6; achter.z += tA.x * opzij * 1.6;
    achter.y = Math.max(pos.y, hill(achter.x, achter.z)) + 2.5;
    tB.copy(pos).addScaledVector(tA, 4); tB.y = pos.y + 1.3 + Math.sin(clamp((p - 0.55) / 0.2) * Math.PI) * 1.2;
    // loop je langs het leercentrum, het amfitheater of de kas, dan kijk je ernaar
    for (const P of PLEKKEN) { const w = smooth(1 - Math.abs(u - P.u) / 0.05) * 0.7; if (w > 0) { tC.set(P.x, hill(P.x, P.z) + 1.2, P.z); tB.lerp(tC, w); } }
    if (p < IN) {
      const k = smooth(p / IN);
      camera.position.lerpVectors(start, achter, k); look.lerpVectors(startLook, tB, k);
    } else if (p < UIT) {
      camera.position.copy(achter); look.copy(tB);
    } else {
      const k = smooth((p - UIT) / (1 - UIT));
      camera.position.lerpVectors(achter, eind, k); look.lerpVectors(tB, eindLook, k);
    }
    if (!calm) {
      tC.subVectors(look, camera.position).normalize();
      look.x += -tC.z * mx * 3; look.z += tC.x * mx * 3; look.y += -my * 1.5;
      camera.position.y += Math.sin(t * 0.5) * 0.02;
    }
    camera.lookAt(look);
  }

  // ---------- kleuren per tijd ----------
  const C = (h) => new THREE.Color(h);
  const keys = [
    { p: 0.0, top: C(0x0b1530), mid: C(0x3a2a52), bot: C(0xb06a7a), fog: C(0x2a2a3a), sun: 0.9, exp: 0.85, ground: C(0x4a4a30) },
    { p: 0.45, top: C(0x123a5c), mid: C(0x4a7a9a), bot: C(0xf2c98a), fog: C(0x5a6a62), sun: 2.4, exp: 1.05, ground: C(0x3f5a2a) },
    { p: 1.0, top: C(0x2a1550), mid: C(0x8a3a7a), bot: C(0xffc04a), fog: C(0x6a4a52), sun: 2.0, exp: 1.0, ground: C(0x2f4a22) },
  ];
  const keysLight = [
    { p: 0.0, top: C(0x6fa8e0), mid: C(0xbcd8f0), bot: C(0xf6e2c8), fog: C(0xcfdad0), sun: 2.6, exp: 1.0, ground: C(0x7a7a50) },
    { p: 0.45, top: C(0x4f9ae8), mid: C(0xa9d4f5), bot: C(0xfff3d0), fog: C(0xc9dcc8), sun: 3.2, exp: 1.05, ground: C(0x5f7f3a) },
    { p: 1.0, top: C(0x5a8fe0), mid: C(0xd7c4ee), bot: C(0xffe1a0), fog: C(0xe0d2c8), sun: 2.8, exp: 1.0, ground: C(0x4f6f32) },
  ];
  function palette(p) {
    const dark = html.classList.contains("gb-donker");
    const K = dark ? keys : keysLight;
    hemi.intensity = dark ? 0.5 : 0.6;
    scene.environmentIntensity = dark ? 0.35 : 0.9; scene.backgroundIntensity = dark ? 0.25 : 1;
    let a = K[0], b = K[1];
    if (p > K[1].p) { a = K[1]; b = K[2]; }
    const t = smooth((p - a.p) / (b.p - a.p));
    skyU.top.value.copy(a.top).lerp(b.top, t);
    skyU.mid.value.copy(a.mid).lerp(b.mid, t);
    skyU.bot.value.copy(a.bot).lerp(b.bot, t);
    scene.fog.color.copy(a.fog).lerp(b.fog, t);
    sun.intensity = a.sun + (b.sun - a.sun) * t;
    renderer.toneMappingExposure = a.exp + (b.exp - a.exp) * t;
    groundMat.color.setRGB(0.78, 0.95, 0.62);
    const sa = -0.15 + p * 1.1; // zon komt op en zakt naar gouden uur
    sun.position.set(-16 * Math.cos(sa), 4 + 10 * Math.sin(Math.min(sa, 1.2)), -20);
    scene.fog.density = (dark ? 0.04 : 0.02) - p * 0.008;
  }

  // ---------- UI ----------
  const caps = [...document.querySelectorAll(".cap")];
  const yearBig = $("yearBig"), rail = $("railFill"), cue = $("scrollCue");
  function ui(p) {
    const year = 2027 + p * 13;
    yearBig.textContent = Math.floor(year);
    rail.style.height = p * 100 + "%";
    cue.style.opacity = p < 0.03 ? 1 : 0;
    let active = caps[0];
    caps.forEach((c) => { if (p >= +c.dataset.at) active = c; });
    caps.forEach((c) => c.classList.toggle("on", c === active));
    const g = clamp((p - 0.08) / 0.92);
    $("sSoorten").textContent = nl(p < 0.08 ? 0 : 30 + 120 * Math.min(1, g * 1.3));
    $("sOogst").textContent = nl(5000 * Math.pow(g, 2.1));
    $("sLeden").textContent = nl(Math.min(150, 25 + 125 * Math.min(1, p * 1.4) * (p > 0.02)));
    $("sCo2").textContent = nl(40 * Math.pow(g, 1.6));
  }

  // ---------- scroll en render ----------
  let target = 0, prog = 0, mx = 0, my = 0;
  const readScroll = () => {
    const r = film.getBoundingClientRect();
    target = clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  addEventListener("scroll", readScroll, { passive: true });
  addEventListener("pointermove", (ev) => { mx = ev.clientX / innerWidth - 0.5; my = ev.clientY / innerHeight - 0.5; }, { passive: true });
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize);
  resize(); readScroll(); prog = target;

  const look = new THREE.Vector3();
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(film);

  // ---------- interactie: ontdek soorten en plant je eigen boom ----------
  const NAMEN = { hoog: ["Walnoot", "Tamme kastanje", "Hoogstam appel", "Hoogstam peer"], laag: ["Mispel", "Kweepeer", "Pruim", "Moerbei"], struik: ["Zwarte bes", "Honingbes", "Kruisbes", "Hazelaar"], kruid: ["Bosaardbei", "Daslook", "Munt", "Citroenmelisse"] };
  const LAAG = { hoog: "Hoge boom", laag: "Lage boom", struik: "Struik", kruid: "Kruid" };
  plants.forEach((P, i) => { const l = NAMEN[P.K.k]; P.naam = l[i % l.length]; P.g.traverse((o) => { o.userData.plant = P; }); });
  const tip = document.createElement("div"); tip.className = "tip3d lg"; tip.hidden = true; film.querySelector(".film-stage").appendChild(tip);
  const kaart = document.createElement("div"); kaart.className = "mijnboom lg"; kaart.hidden = true;
  kaart.innerHTML = `<p class="mono">Jouw boom</p><h3>Een hoogstam appel</h3><p>Geplant in <b id="mbJaar">2027</b>. In 2040: <b>± 40 kg fruit per jaar</b> voor de buurt.</p><a class="btn-glow" href="#muur">Claim hem op de Meentmuur</a><button type="button" class="mb-sluit" aria-label="Sluiten">×</button>`;
  film.querySelector(".film-stage").appendChild(kaart);
  kaart.querySelector(".mb-sluit").addEventListener("click", () => (kaart.hidden = true));
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const raak = (ev) => { const r2 = cv.getBoundingClientRect(); ptr.set(((ev.clientX - r2.left) / r2.width) * 2 - 1, -((ev.clientY - r2.top) / r2.height) * 2 + 1); ray.setFromCamera(ptr, camera); };
  const plantMeshes = []; plants.forEach((P) => P.g.traverse((o) => o.isMesh && plantMeshes.push(o)));
  let mijn = null, mijnGroei = 0;
  const goud = new THREE.MeshStandardMaterial({ color: 0x8fd16a, emissive: 0x6a4a00, emissiveIntensity: 0.35, roughness: 0.6 });
  function plantMijn(pt) {
    if (mijn) scene.remove(mijn);
    mijn = new THREE.Group(); mijn.position.copy(pt);
    const t = new THREE.Mesh(trunkGeo, trunkMat); t.scale.set(0.5, 1.7, 0.5); t.castShadow = true; mijn.add(t);
    [[0, 0, 1], [-0.5, 0.15, 0.7], [0.5, 0.2, 0.7], [0, -0.3, 0.6]].forEach(([ox, oy, k], j) => { const b = new THREE.Mesh(blobGeo, goud); b.position.set(ox, 1.9 + oy, (j % 2 ? 0.3 : -0.2)); b.scale.setScalar(k * 1.05); b.castShadow = true; mijn.add(b); });
    for (let j = 0; j < 9; j++) { const f = new THREE.Mesh(fruitGeo, fruitMats[0]); const a = j * 0.7; f.position.set(Math.cos(a) * 1, 1.9 + Math.sin(j * 1.3) * 0.6, Math.sin(a) * 1); f.scale.setScalar(1.4); mijn.add(f); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.25, 48), new THREE.MeshBasicMaterial({ color: 0xffeb00, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; mijn.add(ring); mijn.userData.ring = ring;
    mijn.scale.setScalar(0.001); scene.add(mijn); mijnGroei = 0;
    kaart.querySelector("#mbJaar").textContent = Math.floor(2027 + prog * 13);
    kaart.hidden = false;
  }
  let laatste = 0;
  cv.addEventListener("pointermove", (ev) => {
    const nu = performance.now(); if (nu - laatste < 60) return; laatste = nu;
    raak(ev); const h = ray.intersectObjects(plantMeshes, false).find((x) => x.object.userData.plant && x.object.userData.plant.g.scale.x > 0.15);
    if (h) { const P = h.object.userData.plant; tip.innerHTML = `<b>${P.naam}</b><span class="mono">${LAAG[P.K.k]}</span>`; tip.style.left = ev.clientX + 16 + "px"; tip.style.top = ev.clientY + 16 + "px"; tip.hidden = false; cv.style.cursor = "help"; }
    else { tip.hidden = true; cv.style.cursor = "crosshair"; }
  });
  cv.addEventListener("pointerleave", () => (tip.hidden = true));
  cv.addEventListener("click", (ev) => { raak(ev); const g = ray.intersectObject(ground)[0]; if (g && g.point.distanceTo(camera.position) < 40) plantMijn(g.point); });
  const hooks = [(t) => {
    if (!mijn) return;
    mijnGroei = Math.min(1, mijnGroei + 0.02);
    const s = 0.35 + 0.65 * (1 - Math.pow(1 - mijnGroei, 3)) * (0.5 + 0.5 * prog);
    mijn.scale.setScalar(s);
    mijn.userData.ring.material.opacity = 0.5 + 0.4 * Math.sin(t * 3);
  }];

  let laatsteP = -1;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = now / 1000, calm = still();
    prog += (target - prog) * (calm ? 1 : 0.035); // rustig: het bos loopt achter je scroll aan
    const p = prog;
    palette(p);
    ui(p);

    // camera
    cameraOp(p, t, calm);
    sky.position.copy(camera.position);
    // de zon en zijn schaduwen lopen met je mee
    sun.position.add(camera.position); sun.target.position.copy(camera.position); sun.target.updateMatrixWorld();

    // groei
    for (const P of plants) {
      const raw = (p - P.start) / P.mat;
      const gr = raw <= 0 ? 0.001 : 1 - Math.pow(1 - clamp(raw), 2.4);
      P.g.scale.setScalar(Math.max(0.001, gr));
      if (!calm && gr > 0.2) P.g.rotation.z = Math.sin(t * 0.9 + P.sway) * 0.012 * gr;
      for (const f of P.extras) f.visible = f.userData.blossom ? gr > 0.55 && p < 0.8 : gr > 0.8;
    }
    for (const B of BOUW) { const k = smooth((p - B.P.at) / 0.08); B.g.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); }
    hooks.forEach((h) => h(t));
    // gras en bloemen groeien mee; alleen herrekenen als het jaar verschuift (scheelt veel rekenwerk)
    const veranderd = Math.abs(p - laatsteP) > 0.0006 || laatsteP < 0;
    if (veranderd) { laatsteP = p;
    const gg = 0.35 + smooth(p * 1.6) * 0.9;
    for (let i = 0; i < GRASS; i++) {
      const d = grassData[i];
      e.set(d.lean, d.r, 0);
      q.setFromEuler(e); v.set(d.x, d.y, d.z); s.set(1, d.k * gg, 1);
      grass.setMatrixAt(i, m4.compose(v, q, s));
    }
    grass.instanceMatrix.needsUpdate = true;
    bloemenOp(p, t, true);
    bladerenOp();
    }
    const rg = 0.3 + smooth((p - 0.05) / 0.4) * 0.8;
    for (let i = 0; i < RIET; i++) {
      const d = rietData[i]; if (!d) { riet.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
      e.set(d.lean + (calm ? 0 : Math.sin(t + d.x) * 0.05), d.r, 0);
      q.setFromEuler(e); v.set(d.x, d.y, d.z); s.set(1, d.k * rg, 1);
      riet.setMatrixAt(i, m4.compose(v, q, s));
    }
    riet.instanceMatrix.needsUpdate = true;
    const lg = smooth((p - 0.2) / 0.3);
    lelies.forEach((l) => l.scale.setScalar(Math.max(0.001, lg)));
    if (!calm) waters.forEach((w, j) => (w.position.y = hill0(POELEN[j].x, POELEN[j].z) - 0.35 + Math.sin(t * 0.8 + j) * 0.012));
    grassMat.color.setHSL(0.24 - p * 0.02, 0.45 + p * 0.1, 0.28 + p * 0.06);

    // bijen
    beeMat.opacity = smooth((p - 0.3) / 0.3) * 0.95;
    for (let i = 0; i < BEES; i++) {
      const [x, y, z, ph, sp] = beeSeed[i];
      beePos[i * 3] = x + Math.sin(t * sp + ph) * 0.8;
      beePos[i * 3 + 1] = y + Math.sin(t * sp * 1.7 + ph) * 0.3;
      beePos[i * 3 + 2] = z + Math.cos(t * sp + ph) * 0.8;
    }
    beeGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  film.classList.add("ready");
}
