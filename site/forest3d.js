// De Steinse Meent · 3D-scrollfilm: het bos groeit van 2027 tot 2040 terwijl je scrolt.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  // ---------- lucht ----------
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(bot, mid, smoothstep(-0.05, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.65, h)); gl_FragColor = vec4(c,1.0); }",
  }));
  scene.add(sky);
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

  // ---------- grond ----------
  const groundGeo = new THREE.PlaneGeometry(120, 120, 120, 120);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  // twee poelen langs het pad en drie bloemenweides waar geen bomen staan
  const POELEN = [{ x: 7.2, z: -13, r: 4.6 }, { x: -7, z: 6, r: 3.6 }];
  const WEIDES = [{ x: -7.5, z: 15, r: 6.5 }, { x: 7.5, z: 1, r: 5.5 }, { x: -7, z: -22, r: 6.5 }, { x: 1, z: -41, r: 7 }];
  const hill0 = (x, z) => Math.sin(x * 0.12) * 0.35 + Math.cos(z * 0.09 + 1) * 0.4 + Math.sin((x + z) * 0.05) * 0.6 + (z < -25 ? (-25 - z) * 0.12 : 0);
  const kuil = (x, z) => POELEN.reduce((a, P) => a + 0.9 * Math.exp(-((x - P.x) ** 2 + (z - P.z) ** 2) / (P.r * P.r * 0.7)), 0);
  const hill = (x, z) => hill0(x, z) - kuil(x, z);
  const inPoel = (x, z, m = 0) => POELEN.some((P) => Math.hypot(x - P.x, z - P.z) < P.r + m);
  const inWeide = (x, z) => WEIDES.some((W) => Math.hypot(x - W.x, z - W.z) < W.r);
  for (let i = 0; i < gp.count; i++) gp.setY(i, hill(gp.getX(i), gp.getZ(i)));
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3b4a2a, roughness: 1 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // pad van houtsnippers
  const pathPts = [[0, 24], [-1.8, 17], [1.6, 10], [-1.2, 3], [1.8, -4], [-0.6, -11], [2.2, -18], [-1.4, -25], [0.4, -32], [0, -38]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  const pathGeo = new THREE.TubeGeometry(pathCurve, 220, 0.75, 6, false);
  pathGeo.scale(1, 0.02, 1);
  const pathMesh = new THREE.Mesh(pathGeo, new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: 1 }));
  pathMesh.position.y = 0.08;
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);
    const nearPath = (x, z) => { let d = 1e9; for (let t = 0; t <= 1; t += 0.008) { const p = pathCurve.getPoint(t); d = Math.min(d, Math.hypot(p.x - x, p.z - z)); } return d; };

  // minder planten op kleine schermen, zodat telefoons soepel blijven
  const veel = innerWidth >= 700 ? 1 : 0.55;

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
  const RIET = 420, riet = new THREE.InstancedMesh(rietGeo, rietMat, RIET), rietData = [];
  for (let i = 0; i < RIET; i++) {
    const P = POELEN[i % 2], a = rnd() * 6.28, d = P.r * (0.85 + rnd() * 0.35);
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
  POELEN.forEach((P, j) => { for (let i = 0; i < 10; i++) {
    const a = rnd() * 6.28, d = rnd() * P.r * 0.6, l = new THREE.Mesh(lelieGeo, lelieMat);
    l.position.set(P.x + Math.cos(a) * d, waters[j].position.y + 0.02, P.z + Math.sin(a) * d * 0.8);
    if (i % 3 === 0) { const b = new THREE.Mesh(fruitGeoW, lelieBloem); b.position.y = 0.05; b.scale.set(1.3, 0.8, 1.3); l.add(b); }
    l.scale.setScalar(0.001); scene.add(l); lelies.push(l);
  } });

  // ---------- gras (instanced) ----------
  const bladeGeo = new THREE.ConeGeometry(0.035, 0.32, 3, 1);
  bladeGeo.translate(0, 0.16, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6f8f3c, side: THREE.DoubleSide, roughness: 0.9 });
  const GRASS = Math.round(16000 * veel);
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS);
  const grassData = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < GRASS; i++) {
    let x = (rnd() - 0.5) * 46, z = 28 - rnd() * 72;
    if (inPoel(x, z, -0.6)) { x += 12; }
    grassData.push({ x, z, y: hill(x, z), r: rnd() * 6.28, k: 0.6 + rnd() * 0.9, lean: (rnd() - 0.5) * 0.5 });
  }
  scene.add(grass);

  // ---------- bloemenweides (instanced) ----------
  const bloemGeo = new THREE.IcosahedronGeometry(0.075, 0); bloemGeo.translate(0, 0.42, 0);
  const steelGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.42, 3); steelGeo.translate(0, 0.21, 0);
  const bloemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x111111 });
  const BLOEM = Math.round(5200 * veel);
  const bloem = new THREE.InstancedMesh(bloemGeo, bloemMat, BLOEM), steel = new THREE.InstancedMesh(steelGeo, grassMat, BLOEM);
  const KLEUR = [0xffd23a, 0xffeb00, 0xb04ad1, 0x8a5ae0, 0xffffff, 0x4fa8e8, 0xff7a5a, 0xf2a0c8].map((c) => new THREE.Color(c));
  const bloemData = [];
  for (let i = 0; i < BLOEM; i++) {
    let x, z;
    if (i % 5) { const W = WEIDES[i % WEIDES.length], a = rnd() * 6.28, d = Math.sqrt(rnd()) * W.r; x = W.x + Math.cos(a) * d; z = W.z + Math.sin(a) * d; }
    else { x = (rnd() - 0.5) * 40; z = 26 - rnd() * 68; }
    if (inPoel(x, z, 0.3) || nearPath(x, z) < 0.8) { x = 30; z = 60; } // buiten beeld
    bloemData.push({ x, z, y: hill(x, z), k: 0.7 + rnd() * 0.7, r: rnd() * 6.28, at: 0.1 + rnd() * 0.25 });
    bloem.setColorAt(i, KLEUR[Math.floor(rnd() * KLEUR.length)]);
  }
  scene.add(bloem, steel);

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
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.95 });
  const leafMats = [0x2f6b3a, 0x3e7d3f, 0x4f8f45, 0x5f9c4a, 0x6aa84f, 0x7db35a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
  const fruitMats = [new THREE.MeshStandardMaterial({ color: 0xd9343a, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x8a2aa8, roughness: 0.4 })];
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xfff1f6, emissive: 0x553344, roughness: 0.6 });
  const fruitGeo = new THREE.SphereGeometry(0.07, 10, 8);

  const KINDS = [
    { k: "hoog", n: 46, h: [6, 9], r: [1.9, 2.7], start: 0.06, mat: 0.85, trunk: true, clear: 4, gap: 4.5 },
    { k: "laag", n: 80, h: [2.6, 3.6], r: [1.0, 1.4], start: 0.07, mat: 0.6, trunk: true, fruit: true, clear: 2.8 },
    { k: "struik", n: 170, h: [0.8, 1.4], r: [0.55, 0.85], start: 0.08, mat: 0.35, fruit: true, clear: 1.5 },
    { k: "kruid", n: 320, h: [0.2, 0.4], r: [0.18, 0.32], start: 0.09, mat: 0.18, clear: 0.95 },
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
      } else { x = (rnd() - 0.5) * 40; z = 26 - rnd() * 68; }
      if (nearPath(x, z) < K.clear) continue;
      if (inPoel(x, z, K.trunk ? 2 : 0.6)) continue;
      if (K.trunk && (inWeide(x, z) || (z < -34 && Math.abs(x - 1) < 7))) continue; // vrij zicht vanaf de uitkijkheuvel
      if (K.gap && plants.some((p) => p.K.k === K.k && Math.hypot(p.x - x, p.z - z) < K.gap)) continue;
      const g = new THREE.Group();
      g.position.set(x, hill(x, z), z);
      g.rotation.y = rnd() * 6.28;
      const H = K.h[0] + rnd() * (K.h[1] - K.h[0]), R = K.r[0] + rnd() * (K.r[1] - K.r[0]);
      if (K.trunk) { const t = new THREE.Mesh(trunkGeo, trunkMat); t.scale.set(H * 0.18, H * 0.62, H * 0.18); t.castShadow = true; g.add(t); }
      const lm = leafMats[(K.k === "hoog" ? 0 : K.k === "laag" ? 2 : 3) + Math.floor(rnd() * 3)];
      const cy = K.trunk ? H * 0.68 : H * 0.45;
      const lobes = K.k === "kruid" ? 1 : K.k === "struik" ? 3 : 5;
      for (let i = 0; i < lobes; i++) {
        const b = new THREE.Mesh(blobGeo, lm);
        const a = (i / lobes) * 6.28 + rnd(), off = i === 0 ? 0 : R * 0.45;
        b.position.set(Math.cos(a) * off, cy + (i === 0 ? 0 : (rnd() - 0.3) * R * 0.5), Math.sin(a) * off);
        const k = (i === 0 ? 1 : 0.65 + rnd() * 0.2) * R;
        b.scale.set(k, k * 0.9, k);
        b.castShadow = K.k !== "kruid"; b.receiveShadow = true;
        g.add(b);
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
      plants.push({ g, K, x, z, start, mat: K.mat * (0.85 + rnd() * 0.3), extras, sway: rnd() * 6.28 });
      placed++;
    }
  }

  // ---------- bijen en vuurvliegjes ----------
  const BEES = Math.round(420 * veel);
  const beeGeo = new THREE.BufferGeometry();
  const beePos = new Float32Array(BEES * 3), beeSeed = [];
  for (let i = 0; i < BEES; i++) beeSeed.push([(rnd() - 0.5) * 24, 0.3 + rnd() * 2.2, 24 - rnd() * 62, rnd() * 6.28, 0.4 + rnd()]);
  beeGeo.setAttribute("position", new THREE.BufferAttribute(beePos, 3));
  const dot = document.createElement("canvas"); dot.width = dot.height = 32; { const c = dot.getContext("2d"), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
  const beeMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: 0xffeb00, size: 0.12, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const bees = new THREE.Points(beeGeo, beeMat);
  scene.add(bees);

  // ---------- camerapad: van overzicht naar een wandeling over het pad ----------
  // 0–0,12: vanaf de rand omlaag naar het begin van het pad. 0,12–0,9: op ooghoogte lopen.
  // 0,9–1: de heuvel op en omkijken over het bos.
  const OOG = 1.65, IN = 0.12, UIT = 0.9;
  const padY = (u, h = OOG) => { const pt = pathCurve.getPoint(clamp(u)); pt.y = hill(pt.x, pt.z) + h; return pt; };
  const start = new THREE.Vector3(3, 8, 36), startLook = new THREE.Vector3(0, 1, 8);
  const eind = new THREE.Vector3(2, 0, -47); eind.y = hill(eind.x, eind.z) + 12;
  const eindLook = new THREE.Vector3(0, 0, -6);
  const tA = new THREE.Vector3(), tB = new THREE.Vector3();
  function cameraOp(p, t, calm) {
    if (p < IN) {
      const k = smooth(p / IN);
      camera.position.lerpVectors(start, padY(0), k);
      look.lerpVectors(startLook, padY(0.05), k);
    } else if (p < UIT) {
      const u = (p - IN) / (UIT - IN);
      camera.position.copy(padY(u));
      look.copy(padY(u + 0.035));
      // rondkijken: links, rechts, en rond 2035 omhoog naar het kronendak
      const kijk = Math.sin(u * 17) * 1.4, op = Math.sin(clamp((p - 0.55) / 0.2) * Math.PI) * 1.3;
      const tg = pathCurve.getTangent(clamp(u));
      look.x += -tg.z * kijk; look.z += tg.x * kijk; look.y += op;
      if (!calm) camera.position.y += Math.abs(Math.sin(u * 140)) * 0.05; // stappen
    } else {
      const k = smooth((p - UIT) / (1 - UIT));
      tA.copy(padY(1)); tB.copy(padY(1.035));
      camera.position.lerpVectors(tA, eind, k);
      look.lerpVectors(tB, eindLook, k);
    }
    if (!calm) { // de muis draait je hoofd een beetje
      tA.subVectors(look, camera.position).normalize();
      look.x += -tA.z * mx * 3; look.z += tA.x * mx * 3; look.y += -my * 1.5;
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
    hemi.intensity = dark ? 0.9 : 1.4;
    let a = K[0], b = K[1];
    if (p > K[1].p) { a = K[1]; b = K[2]; }
    const t = smooth((p - a.p) / (b.p - a.p));
    skyU.top.value.copy(a.top).lerp(b.top, t);
    skyU.mid.value.copy(a.mid).lerp(b.mid, t);
    skyU.bot.value.copy(a.bot).lerp(b.bot, t);
    scene.fog.color.copy(a.fog).lerp(b.fog, t);
    sun.intensity = a.sun + (b.sun - a.sun) * t;
    renderer.toneMappingExposure = a.exp + (b.exp - a.exp) * t;
    groundMat.color.copy(a.ground).lerp(b.ground, t);
    const sa = -0.15 + p * 1.1; // zon komt op en zakt naar gouden uur
    sun.position.set(-16 * Math.cos(sa), 4 + 10 * Math.sin(Math.min(sa, 1.2)), -20);
    scene.fog.density = (dark ? 0.05 : 0.032) - p * 0.015;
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

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = now / 1000, calm = still();
    prog += (target - prog) * (calm ? 1 : 0.08);
    const p = prog;
    palette(p);
    ui(p);

    // camera
    cameraOp(p, t, calm);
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
    hooks.forEach((h) => h(t));
    // gras groeit mee en wordt voller
    const gg = 0.35 + smooth(p * 1.6) * 0.9;
    for (let i = 0; i < GRASS; i++) {
      const d = grassData[i];
      e.set(d.lean + (calm ? 0 : Math.sin(t * 1.4 + d.x) * 0.08), d.r, 0);
      q.setFromEuler(e); v.set(d.x, d.y, d.z); s.set(1, d.k * gg, 1);
      grass.setMatrixAt(i, m4.compose(v, q, s));
    }
    grass.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < BLOEM; i++) {
      const d = bloemData[i], g2 = smooth((p - d.at) / 0.25) * d.k;
      e.set(calm ? 0 : Math.sin(t * 1.2 + d.x * 0.7) * 0.1, d.r, 0);
      q.setFromEuler(e); v.set(d.x, d.y, d.z); s.setScalar(Math.max(0.001, g2));
      m4.compose(v, q, s); bloem.setMatrixAt(i, m4); steel.setMatrixAt(i, m4);
    }
    bloem.instanceMatrix.needsUpdate = steel.instanceMatrix.needsUpdate = true;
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
