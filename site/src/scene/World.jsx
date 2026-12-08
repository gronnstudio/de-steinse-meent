import { useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, Noise, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, BlendFunction } from "postprocessing";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { S, T, onTiles } from "../store.js";
import { Physics } from "@react-three/rapier";
import { Rijden } from "./Trekker.jsx";
import { COLS, ROWS, TEGEL, STATIONS, zone, ZONES, tegelPos } from "../data.js";
import { maakPlan, rnd } from "./plan.js";

const { damp, smoothstep, lerp } = THREE.MathUtils;
const KLEIN = typeof matchMedia !== "undefined" && (matchMedia("(max-width: 760px)").matches || matchMedia("(pointer: coarse)").matches);
const groei = (jaar, plant, rijp) => (jaar < plant ? 0 : 0.07 + 0.93 * smoothstep(jaar, plant, plant + rijp));

// Gedeelde, langzaam veranderende sfeer (0 = gouden uur, 1 = blauwe uur)
const sfeer = { nacht: 0.15, tegels: 0 };
const kleur = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const C = {
  luchtTop: [new THREE.Color("#2a4068"), new THREE.Color("#03060d")],
  luchtHor: [new THREE.Color("#f3a46c"), new THREE.Color("#2b1747")],
  zon: [new THREE.Color("#ffd08a"), new THREE.Color("#a9b9ff")],
  mist: [new THREE.Color("#e0a27a"), new THREE.Color("#120e24")],
};
const mix3 = (out, pair, t) => out.copy(pair[0]).lerp(pair[1], t);
const ZON = new THREE.Vector3(-0.55, 0.2, -0.82).normalize();

// ───────────────────────── lucht ─────────────────────────
function Lucht() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uZon: { value: new THREE.Color() }, uDir: { value: ZON }, uNacht: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 uTop,uHor,uZon,uDir; uniform float uNacht; varying vec3 vDir;
      float h21(vec3 p){ p = fract(p*vec3(443.8,441.4,437.2)); p += dot(p, p.yzx+19.19); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uHor, uTop, pow(clamp(h,0.,1.), 0.5));
        float s = max(dot(d, uDir), 0.);
        col += uZon * (pow(s, 6.0)*0.45 + pow(s, 90.0)*1.2 + pow(s, 900.0)*6.0) * (1.0 - uNacht*0.7);
        vec3 g = floor(d*260.); float st = step(0.9975, h21(g)) * smoothstep(0.05, 0.4, h);
        col += vec3(st) * uNacht * 1.6;
        if (h < 0.) col = uHor * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }), []);
  useFrame(() => {
    mix3(mat.uniforms.uTop.value, C.luchtTop, sfeer.nacht);
    mix3(mat.uniforms.uHor.value, C.luchtHor, sfeer.nacht);
    mix3(mat.uniforms.uZon.value, C.zon, sfeer.nacht);
    mat.uniforms.uNacht.value = sfeer.nacht;
  });
  return <mesh material={mat} frustumCulled={false} renderOrder={-1}><sphereGeometry args={[380, 32, 16]} /></mesh>;
}

// ───────────────────────── licht en mist ─────────────────────────
function Licht() {
  const zon = useRef(), maan = useRef(), hemi = useRef();
  const { scene } = useThree();
  useFrame(() => {
    const n = sfeer.nacht;
    zon.current.intensity = lerp(3.6, 0.05, n);
    maan.current.intensity = lerp(0.0, 0.9, n);
    hemi.current.intensity = lerp(1.25, 0.4, n);
    if (scene.fog) mix3(scene.fog.color, C.mist, n);
  });
  return (
    <>
      <fogExp2 attach="fog" args={["#e0a27a", 0.0095]} />
      <hemisphereLight ref={hemi} args={["#bcd0f0", "#3b4a26", 1.1]} />
      <directionalLight ref={zon} color="#ffc48a" position={[ZON.x * 60, ZON.y * 60 + 8, ZON.z * 60]} intensity={3.2}
        castShadow={!KLEIN} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.04}
        shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-camera-near={1} shadow-camera-far={140} />
      <directionalLight ref={maan} color="#8ea6ff" position={[30, 40, 25]} intensity={0} />
    </>
  );
}

// ───────────────────────── grond, perceel en paden ─────────────────────────
function Grond() {
  const perceel = useRef();
  const pad = useMemo(() => {
    const W = COLS * TEGEL / 2 + 2.2, H = ROWS * TEGEL / 2 + 2.2, R = 2.5;
    const rond = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
    const s = rond(W + 1.3, H + 1.3, R + 1.3);
    s.holes.push(rond(W, H, R));
    return new THREE.ShapeGeometry(s, 24);
  }, []);
  const aanloop = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-23.5, 0, -9.5), new THREE.Vector3(-34, 0, -16), new THREE.Vector3(-52, 0, -18), new THREE.Vector3(-80, 0, -32), new THREE.Vector3(-120, 0, -40)]);
    const pts = curve.getPoints(60), pos = [], idx = [];
    pts.forEach((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const n = new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(1.2);
      pos.push(p.x + n.x, 0, p.z + n.z, p.x - n.x, 0, p.z - n.z);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  useFrame(() => {
    // mulch wordt in de jaren groen
    const g = smoothstep(S.year, 2028.2, 2033);
    perceel.current.color.set("#3a2b1f").lerp(new THREE.Color("#2a4526"), g);
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[320, 64]} />
        <meshStandardMaterial color="#243a24" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow>
        <planeGeometry args={[COLS * TEGEL + 1.2, ROWS * TEGEL + 1.2]} />
        <meshStandardMaterial ref={perceel} color="#3a2b1f" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} geometry={pad} receiveShadow>
        <meshStandardMaterial color="#b49a72" roughness={1} />
      </mesh>
      <mesh position-y={0.025} geometry={aanloop} receiveShadow>
        <meshStandardMaterial color="#a88f69" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ───────────────────────── gras ─────────────────────────
function Gras() {
  const N = KLEIN ? 16000 : 70000;
  const { geo, mat } = useMemo(() => {
    const base = new THREE.PlaneGeometry(0.09, 1, 1, 4); base.translate(0, 0.5, 0);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
    const off = new Float32Array(N * 3), rot = new Float32Array(N), h = new Float32Array(N), tint = new Float32Array(N);
    const W = COLS * TEGEL / 2 + 4.5, H = ROWS * TEGEL / 2 + 4.5;
    let i = 0;
    while (i < N) {
      const r = Math.sqrt(rnd()) * 62, a = rnd() * 6.283;
      const x = Math.cos(a) * r * 1.25, z = Math.sin(a) * r;
      if (Math.abs(x) < W && Math.abs(z) < H) continue; // perceel + pad
      off[i * 3] = x; off[i * 3 + 2] = z;
      rot[i] = rnd() * 6.283; h[i] = 0.35 + rnd() * 0.55 + (r > 30 ? 0.25 : 0); tint[i] = rnd();
      i++;
    }
    geo.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 3));
    geo.setAttribute("aRot", new THREE.InstancedBufferAttribute(rot, 1));
    geo.setAttribute("aH", new THREE.InstancedBufferAttribute(h, 1));
    geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 1));
    geo.instanceCount = N;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTrek: { value: new THREE.Vector2(999, 999) }, uTime: { value: 0 }, uNacht: { value: 0 }, uZon: { value: new THREE.Color("#ffc48a") } }]),
      vertexShader: `attribute vec3 aOff; attribute float aRot, aH, aTint; uniform float uTime; uniform vec2 uTrek; varying float vY, vT; varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec3 p = position; float y = uv.y; p.x *= (1.0 - y*0.9); p.y *= aH;
          float c = cos(aRot), s = sin(aRot); p = vec3(p.x*c, p.y, p.x*s);
          vec3 w = aOff + p;
          float wave = sin(uTime*1.1 + aOff.x*0.18 + aOff.z*0.11) + 0.45*sin(uTime*2.3 + aOff.x*0.7 + aOff.z*0.4);
          w.x += wave*0.16*y*y*aH; w.z += wave*0.07*y*y*aH;
          vec2 dt2 = aOff.xz - uTrek; float dd = length(dt2);
          float duw = (1.0 - smoothstep(0.6, 2.2, dd)) * y * aH;
          w.xz += normalize(dt2 + 0.0001) * duw * 0.9; w.y -= duw * 0.55;
          vY = y; vT = aTint; vW = w;
          vec4 mvPosition = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uNacht; uniform vec3 uZon; varying float vY, vT; varying vec3 vW;
        #include <common>
        #include <fog_pars_fragment>
        void main(){
          vec3 voet = vec3(0.035, 0.07, 0.035);
          vec3 top = mix(vec3(0.20, 0.34, 0.10), vec3(0.42, 0.40, 0.12), vT*vT);
          vec3 col = mix(voet, top, smoothstep(0.0, 1.0, vY));
          col += uZon * pow(vY, 3.0) * 0.35 * (1.0 - uNacht);
          col *= mix(1.0, 0.28, uNacht);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    return { geo, mat };
  }, [N]);
  useFrame((st) => { mat.uniforms.uTime.value = S.still ? 0 : st.clock.elapsedTime; mat.uniforms.uNacht.value = sfeer.nacht; mat.uniforms.uTrek.value.set(T.x, T.z); });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

// ───────────────────────── bos ─────────────────────────
function blobGeo(detail = 3) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail)), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + 1.3) * Math.sin(v.y * 2.7 + 0.4) * Math.sin(v.z * 3.3 + 2.1);
    v.multiplyScalar(1 + n * 0.14);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Bladkronen als wolkjes van bladkaartjes die naar de camera draaien, met
// bolvormige normalen: zacht licht, gerafelde randen, echte schaduwvlekken.
function bladTextuur() {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 48; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * S * 0.38;
    const px = S / 2 + Math.cos(a) * d, py = S / 2 + Math.sin(a) * d;
    x.save(); x.translate(px, py); x.rotate(rnd() * 6.283);
    const l = S * (0.055 + rnd() * 0.035);
    const sh = 150 + Math.floor(rnd() * 105);
    x.fillStyle = `rgb(${sh},${sh},${sh})`;
    x.beginPath(); x.moveTo(0, -l); x.quadraticCurveTo(l * 0.85, 0, 0, l); x.quadraticCurveTo(-l * 0.85, 0, 0, -l); x.fill();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function kroonGeo(Q) {
  const pos = [], cen = [], hoek = [], uv = [], idx = [];
  const u = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let q = 0; q < Q; q++) {
    c.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (c.lengthSq() > 1 || c.lengthSq() < 0.01) { q--; continue; }
    c.normalize().multiplyScalar(0.55 + 0.45 * Math.sqrt(rnd()));
    n.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    u.set(0, 1, 0).cross(n).normalize(); w.copy(n).cross(u);
    const s = 0.3, b = q * 4;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
      pos.push(c.x + (u.x * i + w.x * j) * s, c.y + (u.y * i + w.y * j) * s, c.z + (u.z * i + w.z * j) * s);
      cen.push(c.x, c.y, c.z); hoek.push(i, j, rnd()); uv.push((i + 1) / 2, (j + 1) / 2);
    });
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aCen", new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute("aHoek", new THREE.Float32BufferAttribute(hoek, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
  return g;
}
function bladMat(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, alphaMap: tex, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = { value: 0 }; sh.uniforms.uRand = { value: new THREE.Color("#ffc27a") }; sh.uniforms.uNacht = { value: 0 };
    m.userData.sh = sh;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime; attribute vec3 aCen; attribute vec3 aHoek; varying float vAO; varying vec3 vBol;")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(aCen + vec3(0.0, 0.25, 0.0));")
      .replace("#include <project_vertex>", `
        vec4 mvPosition = vec4(aCen, 1.0);
        float sc = 1.0;
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          sc = length(instanceMatrix[0].xyz);
          vec3 ip = instanceMatrix[3].xyz;
          float sw = sin(uTime*0.8 + ip.x*0.31 + ip.z*0.27) * 0.06 + sin(uTime*2.3 + ip.x + aHoek.z*6.0) * 0.02;
          mvPosition.x += sw * sc; mvPosition.z += sw * 0.6 * sc;
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        float r = aHoek.z * 6.283 + sin(uTime*1.7 + aHoek.z*30.0)*0.08;
        vec2 hk = mat2(cos(r), -sin(r), sin(r), cos(r)) * aHoek.xy;
        mvPosition.xy += hk * 0.36 * sc;
        gl_Position = projectionMatrix * mvPosition;
        vAO = length(aCen); vBol = aCen;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRand; uniform float uNacht; varying float vAO; varying vec3 vBol;")
      .replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\n diffuseColor.rgb *= mix(0.62, 1.12, smoothstep(0.45, 1.0, vAO)) * mix(0.75, 1.1, smoothstep(-0.8, 0.8, vBol.y)) * (0.75 + 0.45 * texture2D(alphaMap, vAlphaMapUv).g);")
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
        float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
        gl_FragColor.rgb += uRand * rim * 0.28 * smoothstep(0.6, 1.0, vAO) * (1.0 - uNacht*0.85);`);
  };
  return m;
}

function Bos({ plan }) {
  const stam = useRef(), blad = useRef(), fruit = useRef(), kruid = useRef(), bloem = useRef();
  const geo = useMemo(() => {
    const stamG = new THREE.CylinderGeometry(0.32, 0.5, 1, 7); stamG.translate(0, 0.5, 0);
    return { stam: stamG, blob: kroonGeo(KLEIN ? 60 : 110), klein: blobGeo(2), bes: new THREE.IcosahedronGeometry(1, 1) };
  }, []);
  const mats = useMemo(() => {
    const tex = bladTextuur();
    return {
    stam: new THREE.MeshStandardMaterial({ color: "#4a3527", roughness: 0.95 }),
    blad: bladMat(tex),
    bladDiepte: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: tex, alphaTest: 0.42 }),
    fruit: new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: "#000000" }),
    kruid: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    bloem: new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.08 }),
  }; }, []);
  const n = useMemo(() => {
    const met = plan.bomen.filter((b) => b.stam !== 0);
    // vaste vruchtplekken in de kroon
    plan.bomen.forEach((b) => {
      if (!b.fruit) return;
      b.vrucht = [];
      for (let i = 0; i < b.fruit.n; i++) {
        const bl = b.blobs[Math.floor(rnd() * b.blobs.length)];
        const a = rnd() * 6.283, e = (rnd() - 0.3) * 1.6;
        b.vrucht.push([bl.x + Math.cos(a) * Math.cos(e) * bl.r * 0.95, bl.y + Math.sin(e) * bl.r * 0.8, bl.z + Math.sin(a) * Math.cos(e) * bl.r * 0.95]);
      }
    });
    return { stam: met.length, blad: plan.bomen.reduce((a, b) => a + b.blobs.length, 0), fruit: plan.bomen.reduce((a, b) => a + (b.vrucht ? b.vrucht.length : 0), 0) };
  }, [plan]);

  // kleuren één keer
  useEffect(() => {
    const c = new THREE.Color();
    let k = 0, f = 0;
    plan.bomen.forEach((b) => {
      b.blobs.forEach((bl) => blad.current.setColorAt(k++, c.set(bl.c).offsetHSL(0, 0, (rnd() - 0.5) * 0.04)));
      (b.vrucht || []).forEach(() => fruit.current.setColorAt(f++, c.set(b.fruit.c)));
    });
    plan.kruiden.forEach((kr, i) => kruid.current.setColorAt(i, c.set(kr.c)));
    plan.bloemen.forEach((bl, i) => bloem.current.setColorAt(i, c.set(bl.c)));
    [blad, fruit, kruid, bloem].forEach((r) => (r.current.instanceColor.needsUpdate = true));
  }, [plan]);

  const laatste = useRef(-1);
  const m = useMemo(() => ({ o: new THREE.Object3D(), v: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler() }), []);
  useFrame((st) => {
    const sh = mats.blad.userData.sh;
    if (sh) { sh.uniforms.uTime.value = S.still ? 0 : st.clock.elapsedTime; sh.uniforms.uNacht.value = sfeer.nacht; }
    const j = S.year;
    if (Math.abs(j - laatste.current) < 0.003) return;
    laatste.current = j;
    const { o } = m;
    let ks = 0, kb = 0, kf = 0;
    for (const b of plan.bomen) {
      const g = groei(j, b.plant, b.rijp);
      const cr = Math.cos(b.rot), sr = Math.sin(b.rot);
      if (b.stam !== 0) {
        o.position.set(b.x, 0, b.z); o.rotation.set(0, b.rot, 0);
        const dik = Math.max(0.12, b.h * 0.032) * Math.max(g, 0.0001);
        o.scale.set(dik, b.h * 0.62 * g, dik); o.updateMatrix(); stam.current.setMatrixAt(ks++, o.matrix);
      }
      for (const bl of b.blobs) {
        const s = g * (b.stam === 0 ? 1 : 1);
        o.position.set(b.x + (bl.x * cr - bl.z * sr) * g, bl.y * g, b.z + (bl.x * sr + bl.z * cr) * g);
        o.rotation.set(0, b.rot + bl.x, 0);
        o.scale.set(bl.r * s * 1.12, bl.r * s * 1.12 * (bl.plat || 0.8), bl.r * s * 1.12); o.updateMatrix(); blad.current.setMatrixAt(kb++, o.matrix);
      }
      if (b.vrucht) {
        const rijp = smoothstep(j, b.plant + b.rijp * 0.4, b.plant + b.rijp * 0.6) * (b.soort === "oud" ? 0 : 1);
        for (const v of b.vrucht) {
          o.position.set(b.x + (v[0] * cr - v[2] * sr) * g, v[1] * g, b.z + (v[0] * sr + v[2] * cr) * g);
          const fs = 0.09 * rijp * (b.soort === "struik" ? 0.8 : 1.1);
          o.scale.setScalar(Math.max(fs, 0.00001)); o.rotation.set(0, 0, 0); o.updateMatrix(); fruit.current.setMatrixAt(kf++, o.matrix);
        }
      }
    }
    plan.kruiden.forEach((kr, i) => {
      const g = groei(j, kr.plant, 2.5);
      o.position.set(kr.x, 0.05, kr.z); o.rotation.set(0, i, 0); o.scale.set(kr.r * g, kr.r * 0.6 * g, kr.r * g); o.updateMatrix(); kruid.current.setMatrixAt(i, o.matrix);
    });
    plan.bloemen.forEach((bl, i) => {
      const g = smoothstep(j, bl.plant, bl.plant + 1.5);
      o.position.set(bl.x, 0.32 * g + 0.02, bl.z); o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(0.06 * g, 0.00001)); o.updateMatrix(); bloem.current.setMatrixAt(i, o.matrix);
    });
    [stam, blad, fruit, kruid, bloem].forEach((r) => { r.current.instanceMatrix.needsUpdate = true; r.current.computeBoundingSphere(); });
  });
  const schaduw = !KLEIN;
  return (
    <group>
      <instancedMesh ref={stam} args={[geo.stam, mats.stam, n.stam]} castShadow={schaduw} receiveShadow={schaduw} />
      <instancedMesh ref={blad} args={[geo.blob, mats.blad, n.blad]} customDepthMaterial={mats.bladDiepte} castShadow={schaduw} receiveShadow={schaduw} />
      <instancedMesh ref={fruit} args={[geo.bes, mats.fruit, n.fruit]} />
      <instancedMesh ref={kruid} args={[geo.klein, mats.kruid, plan.kruiden.length]} receiveShadow={schaduw} />
      <instancedMesh ref={bloem} args={[geo.bes, mats.bloem, plan.bloemen.length]} />
    </group>
  );
}

// ───────────────────────── bankjes en de werkhoek ─────────────────────────
function Dingen({ plan }) {
  const raam = useRef();
  const [sx, sz] = tegelPos(25, 7.6);
  useFrame(() => { raam.current.emissiveIntensity = lerp(0.4, 4, sfeer.nacht); });
  return (
    <group>
      {plan.zitten.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]} rotation-y={b.rot}>
          <mesh position-y={0.42} castShadow><boxGeometry args={[1.6, 0.08, 0.42]} /><meshStandardMaterial color="#8a6a48" /></mesh>
          <mesh position={[0, 0.72, -0.2]} castShadow><boxGeometry args={[1.6, 0.36, 0.06]} /><meshStandardMaterial color="#8a6a48" /></mesh>
          {[-0.65, 0.65].map((x) => <mesh key={x} position={[x, 0.2, 0]}><boxGeometry args={[0.08, 0.4, 0.4]} /><meshStandardMaterial color="#3a2b20" /></mesh>)}
        </group>
      ))}
      <group position={[sx, 0, sz]} rotation-y={0.1}>
        <mesh position-y={1.15} castShadow receiveShadow><boxGeometry args={[3.4, 2.3, 2.4]} /><meshStandardMaterial color="#5a3f2c" roughness={0.9} /></mesh>
        <mesh position={[0, 2.55, 0]} rotation-z={Math.PI / 4} scale={[1, 1, 1]} castShadow><boxGeometry args={[2.1, 2.1, 2.7]} /><meshStandardMaterial color="#2a2420" roughness={0.8} /></mesh>
        <mesh position={[0.6, 1.3, 1.21]}><planeGeometry args={[0.8, 0.6]} /><meshStandardMaterial ref={raam} color="#2a1a0a" emissive="#ffb347" emissiveIntensity={1} /></mesh>
        {[-2.6, -3.7].map((x) => <mesh key={x} position={[x, 0.45, 0.4]} castShadow><boxGeometry args={[1, 0.9, 1]} /><meshStandardMaterial color="#6b5038" /></mesh>)}
      </group>
    </group>
  );
}

// ───────────────────────── vuurvliegjes ─────────────────────────
function Vliegjes() {
  const N = KLEIN ? 220 : 520;
  const { geo, mat } = useMemo(() => {
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3), f = new Float32Array(N);
    const kl = ["#ffeb00", "#ffd34d", "#38c6f4", "#b04ad1", "#ffeb00"].map((h) => new THREE.Color(h));
    for (let i = 0; i < N; i++) {
      p[i * 3] = (rnd() - 0.5) * 50; p[i * 3 + 1] = 0.3 + rnd() * 5; p[i * 3 + 2] = (rnd() - 0.5) * 22;
      const k = kl[Math.floor(rnd() * kl.length)]; c.set([k.r, k.g, k.b], i * 3); f[i] = rnd() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); geo.setAttribute("aF", new THREE.BufferAttribute(f, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uTime: { value: 0 }, uK: { value: 0.3 }, uPx: { value: Math.min(devicePixelRatio, 2) } },
      vertexShader: `attribute float aF; uniform float uTime, uPx; varying vec3 vC; varying float vA;
        void main(){ vec3 p = position; p.x += sin(uTime*0.4 + aF*3.0)*0.8; p.y += sin(uTime*0.7 + aF)*0.5; p.z += cos(uTime*0.35 + aF*2.0)*0.8;
          vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
          vA = 0.35 + 0.65*pow(0.5 + 0.5*sin(uTime*2.0 + aF*5.0), 3.0); vC = color;
          gl_PointSize = 26.0 * uPx / -mv.z; }`,
      fragmentShader: `uniform float uK; varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a = a*a;
          gl_FragColor = vec4(vC * (2.5 + 3.0*uK), a * vA * uK); }`,
    });
    return { geo, mat };
  }, [N]);
  useFrame((st) => {
    mat.uniforms.uTime.value = st.clock.elapsedTime * (S.still ? 0.2 : 1);
    mat.uniforms.uK.value = lerp(0.12, 1, sfeer.nacht) * lerp(0.25, 1, smoothstep(S.year, 2028, 2032));
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

// ───────────────────────── tegels (Meentmuur) ─────────────────────────
function Tegels() {
  const ref = useRef();
  const { geo, mat, sel } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TEGEL * 0.92, TEGEL * 0.92); geo.rotateX(-Math.PI / 2);
    const n = COLS * ROWS, col = new Float32Array(n * 3), sel = new Float32Array(n);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const k = new THREE.Color(ZONES[zone(c, r)].kleur); col.set([k.r, k.g, k.b], (r * COLS + c) * 3);
    }
    geo.setAttribute("aCol", new THREE.InstancedBufferAttribute(col, 3));
    geo.setAttribute("aSel", new THREE.InstancedBufferAttribute(sel, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uO: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `attribute vec3 aCol; attribute float aSel; varying vec3 vC; varying float vS; varying vec2 vUv;
        void main(){ vC = aCol; vS = aSel; vUv = uv; vec3 p = position; p.y += aSel*0.06;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p,1.0); }`,
      fragmentShader: `uniform float uO, uTime; varying vec3 vC; varying float vS; varying vec2 vUv;
        void main(){ vec2 q = abs(vUv - 0.5); float d = max(q.x, q.y);
          float rand = smoothstep(0.40, 0.47, d) * (1.0 - smoothstep(0.48, 0.5, d));
          vec3 geel = vec3(1.0, 0.92, 0.0);
          float puls = 0.75 + 0.25*sin(uTime*3.0);
          vec3 col = mix(vC, geel * 3.0 * puls, vS);
          float a = (rand*0.85 + 0.07 + vS*0.55) * uO;
          gl_FragColor = vec4(col * (1.0 + vS), a); }`,
    });
    return { geo, mat, sel };
  }, []);
  useEffect(() => {
    const o = new THREE.Object3D();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const [x, z] = tegelPos(c, r); o.position.set(x, 0.08, z); o.updateMatrix(); ref.current.setMatrixAt(r * COLS + c, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    const zet = (t) => { sel.fill(0); t.forEach((i) => (sel[i] = 1)); geo.attributes.aSel.needsUpdate = true; };
    zet(S.tiles);
    return onTiles(zet);
  }, [geo, sel]);
  useFrame((st) => { mat.uniforms.uO.value = sfeer.tegels; mat.uniforms.uTime.value = st.clock.elapsedTime; ref.current.visible = sfeer.tegels > 0.01; });
  return <instancedMesh ref={ref} args={[geo, mat, COLS * ROWS]} frustumCulled={false} renderOrder={2} />;
}

// ───────────────────────── heuvels aan de horizon ─────────────────────────
function Heuvels() {
  const hs = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * 6.283 + rnd() * 0.3, d = 170 + rnd() * 60;
    return { p: [Math.cos(a) * d, -18 - rnd() * 10, Math.sin(a) * d], s: [60 + rnd() * 50, 30 + rnd() * 18, 40 + rnd() * 30] };
  }), []);
  return hs.map((h, i) => <mesh key={i} position={h.p} scale={h.s}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#1c2c22" roughness={1} /></mesh>);
}

// ───────────────────────── camera ─────────────────────────
function Camera() {
  const { camera, size } = useThree();
  const doel = useRef(new THREE.Vector3(0, 2.5, 0));
  const tp = useMemo(() => new THREE.Vector3(), []), td = useMemo(() => new THREE.Vector3(), []);
  const eerste = useRef(true);
  useFrame((st, dt) => {
    dt = Math.min(dt, 0.1);
    const st0 = STATIONS[S.station] || STATIONS[0], t = smoothstep(S.t, 0, 1);
    const tdoel = new THREE.Vector3();
    if (S.station === 0) {
      // rijden: vaste schuine blik van boven, zoals bij Bruno
      tp.set(T.x + 13, 17, T.z + 19);
      tdoel.set(T.x, 0.8, T.z);
    } else if (st0.pad) {
      const k = st0.pad.length - 1, f = t * k, i = Math.min(k - 1, Math.floor(f)), u = smoothstep(f - i, 0, 1);
      tp.fromArray(st0.pad[i].p).lerp(td.fromArray(st0.pad[i + 1].p), u);
      tdoel.fromArray(st0.pad[i].d).lerp(td.fromArray(st0.pad[i + 1].d), u);
    } else {
      tp.fromArray(st0.van.p).lerp(td.fromArray(st0.naar.p), t);
      tdoel.fromArray(st0.van.d).lerp(td.fromArray(st0.naar.d), t);
    }
    // smal scherm: verder weg, zodat het perceel past
    const aspect = size.width / size.height;
    if (aspect < 1) tp.sub(tdoel).multiplyScalar(lerp(1.55, 1, smoothstep(aspect, 0.5, 1))).add(tdoel);
    if (!S.still && S.station !== 0) {
      const tijd = st.clock.elapsedTime;
      tp.x += Math.sin(tijd * 0.11) * 0.8 + S.pointer[0] * 1.2;
      tp.y += Math.sin(tijd * 0.17) * 0.25 - S.pointer[1] * 0.6;
    }
    const jaarDoel = lerp(st0.jaar[0], st0.jaar[1], st0.jaar[0] === st0.jaar[1] ? 0 : smoothstep(S.t, 0.08, 0.92));
    const k = S.still || eerste.current ? 1000 : S.station === 0 ? 4 : 1.6;
    eerste.current = false;
    camera.position.x = damp(camera.position.x, tp.x, k, dt);
    camera.position.y = damp(camera.position.y, tp.y, k, dt);
    camera.position.z = damp(camera.position.z, tp.z, k, dt);
    doel.current.x = damp(doel.current.x, tdoel.x, k, dt);
    doel.current.y = damp(doel.current.y, tdoel.y, k, dt);
    doel.current.z = damp(doel.current.z, tdoel.z, k, dt);
    camera.lookAt(doel.current);
    const scrub = st0.jaar[0] !== st0.jaar[1];
    S.year = damp(S.year, jaarDoel, S.still ? 1000 : scrub ? 3 : 1.4, dt);
    // Weergave: Licht = gouden uur, Donker = blauwe uur
    const donker = document.documentElement.classList.contains("gb-donker");
    sfeer.nacht = damp(sfeer.nacht, donker ? lerp(st0.nacht, 1, 0.55) : st0.nacht * 0.7, 1.4, dt);
    sfeer.tegels = damp(sfeer.tegels, st0.tegels ? 1 : 0, 3, dt);
  });
  return null;
}

export default function World() {
  const plan = useMemo(() => maakPlan(), []);
  return (
    <Canvas flat shadows={!KLEIN} dpr={KLEIN ? [1, 1.5] : [1, 1.75]} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 32, near: 0.3, far: 900, position: [26, 11, 30] }}>
      <Lucht />
      <Licht />
      <Grond />
      <Gras />
      <Bos plan={plan} />
      <Physics timeStep="vary">
        <Rijden plan={plan} />
      </Physics>
      <Dingen plan={plan} />
      <Heuvels />
      <Tegels />
      <Vliegjes />
      <Camera />
      <EffectComposer multisampling={KLEIN ? 0 : 4} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.95} luminanceSmoothing={0.25} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.28} darkness={0.72} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
      </EffectComposer>
    </Canvas>
  );
}
