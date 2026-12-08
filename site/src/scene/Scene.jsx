// Eén echte appel die met je meescrolt, met lagen van het voedselbos eromheen
// (peer, varen) en een oogstmand, en onderaan een bloemenrand: zoals
// bee.vercel.app, maar voor de Meent. Modellen en licht: Poly Haven (CC0).
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, Environment, Float } from "@react-three/drei";
import * as THREE from "three";
import { S } from "../store.js";

const { damp } = THREE.MathUtils;
const MODEL = (n) => `/modellen/${n}/${n}.gltf`;

// Per sectie: waar elk ding staat. x en y in schermbreedtes (−1..1), z diepte,
// s schaal, r draaiing. o = zichtbaar (0..1).
const STANDEN = {
  top: { appel: { x: 0.5, y: 0.02, z: 0, s: 0.74, r: [0.2, 0.6, -0.15], m: { x: 0.5, y: 0.5, s: 0.4 } }, varen: { x: 1.02, y: -0.98, z: -0.3, s: 0.9, o: 1 }, peer: { x: 0.02, y: 0.52, z: -1.2, s: 0.8, r: [0.3, 0.4, 0.5], o: 1, m: { x: -0.2, y: 0.62, s: 0.5 } }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
  verhaal: { appel: { x: 0.6, y: 0.25, z: -1, s: 0.62, r: [0.6, 2.4, 0.2] }, varen: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 }, peer: { x: 0.78, y: -0.5, z: 0, s: 0.9, r: [0.2, 2.6, -0.4], o: 1 }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
  brief: { appel: { x: -0.45, y: 0.05, z: -0.6, s: 0.8, r: [0.1, 4.2, -0.3] }, varen: { x: -0.8, y: -0.85, z: -0.4, s: 1.1, o: 1 }, peer: { x: -0.78, y: 0.6, z: -1.3, s: 0.8, r: [-0.2, 2, 0.4], o: 1 }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
  muur: { appel: { x: 0.86, y: 0.7, z: -1.6, s: 0.38, r: [0.5, 6, 0.4] }, varen: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 }, peer: { x: -1.3, y: 1, z: 0, s: 0.5, o: 0 }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
  tijdlijn: { appel: { x: 0.7, y: 0.35, z: -0.8, s: 0.55, r: [-0.2, 7.6, 0.1] }, varen: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 }, peer: { x: 0.74, y: -0.45, z: 0, s: 0.9, r: [0.2, 2.2, -0.5], o: 1 }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
  geld: { appel: { x: 0.86, y: 0.7, z: -1.6, s: 0.38, r: [0.4, 9, -0.2] }, varen: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 }, peer: { x: -1.3, y: 1, z: 0, s: 0.5, o: 0 }, mand: { x: 0.9, y: -0.78, z: 0, s: 0.55, r: [0.4, 0.9, 0], o: 1 } },
  meedoen: { appel: { x: 0.7, y: 0.6, z: -1, s: 0.42, r: [0.15, 10.6, 0] }, varen: { x: -0.95, y: -0.9, z: -0.5, s: 1, o: 1 }, peer: { x: 0.42, y: 0.72, z: -1.6, s: 0.6, r: [0.2, 1.2, -0.4], o: 1 }, mand: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } },
};

// Bij de voet: de appel naast de naam, de rest weg.
const VOET = { appel: { x: 0.86, y: 0.42, z: -0.8, s: 0.4, r: [0.3, 12.4, 0.1], m: { x: 0.62, y: 0.55, s: 0.24 } }, weg: { x: 1.3, y: -1.1, z: 0, s: 0.5, o: 0 } };

// Hoe groen de appel is (0 = rijp rood, 1 = jong groen). Langs de routekaart rijpt hij.
const GROEN = { value: 0 };
function maakRijpbaar(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGroen = GROEN;
    sh.fragmentShader = "uniform float uGroen;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(0.8, 1.9, 0.4), uGroen);`);
  };
}

// Laadt een Poly Haven-model en zet het op zijn midden, met hoogte `maat`.
function Model({ naam, maat, knoop, rijp }) {
  const { scene } = useGLTF(MODEL(naam));
  const kloon = useMemo(() => {
    // knoop: één ding uit een model met meer dingen (één peer uit de stapel)
    const k = (knoop ? scene.getObjectByName(knoop) : scene).clone(true);
    k.position.set(0, 0, 0); k.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(k), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    k.position.sub(c);
    const g = new THREE.Group(); g.add(k); g.scale.setScalar(maat / Math.max(s.x, s.y, s.z));
    k.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.envMapIntensity = 1.1; if (rijp) maakRijpbaar(o.material); } });
    return g;
  }, [scene, maat, knoop, rijp]);
  return <primitive object={kloon} />;
}

// Een ding dat soepel naar zijn stand voor de huidige sectie glijdt.
function Ding({ id, naam, maat, knoop, draai = 0.12, children }) {
  const ref = useRef(), binnen = useRef();
  const { viewport, size } = useThree();
  const tijd = useRef(0);
  useLayoutEffect(() => {
    const st = STANDEN.top[id];
    const v = viewport.getCurrentViewport();
    ref.current.position.set(st.x * v.width / 2, st.y * v.height / 2, st.z);
  }, []); // eslint-disable-line
  useFrame((state, dt) => {
    dt = Math.min(dt, 0.1);
    const smal = size.width < 760;
    let doel = (S.voet ? VOET : STANDEN[S.sectie] || STANDEN.top)[id] || VOET.weg;
    if (smal && doel.m) doel = { ...doel, ...doel.m };
    const v = viewport.getCurrentViewport(state.camera, [0, 0, doel.z]);
    // telefoon: kleiner en naar de rand, zodat de tekst leesbaar blijft
    let tx = doel.x * v.width / 2 * (smal && !doel.m ? 1.15 : 1), ty = doel.y * v.height / 2, tz = doel.z;
    let sc = doel.s * (smal && !doel.m ? 0.6 : 1) * (doel.o === 0 ? 0.6 : 1);
    if (id === "appel") {
      const v0 = viewport.getCurrentViewport(state.camera, [0, 0, 0]);
      // Meentmuur: de appel landt op jouw tegel
      if (S.sectie === "muur" && S.tegel && !S.voet) {
        tx = (S.tegel.x / size.width - 0.5) * v0.width; ty = -(S.tegel.y / size.height - 0.5) * v0.height; tz = 0;
        sc = (S.tegel.w * 2.6 / size.height) * v0.height / maat;
      }
      // Routekaart: klein en groen bovenaan, groot en rood onderaan
      if (S.sectie === "tijdlijn" && !S.voet) sc = (smal ? 0.18 : 0.28) + S.route * (smal ? 0.16 : 0.42);
      GROEN.value = damp(GROEN.value, S.sectie === "tijdlijn" && !S.voet ? 1 - S.route : 0, S.still ? 1000 : 3, dt);
    }
    const k = S.still ? 1000 : 1.6;
    const g = ref.current;
    g.position.x = damp(g.position.x, tx, k, dt);
    g.position.y = damp(g.position.y, ty, k, dt);
    g.position.z = damp(g.position.z, tz, k, dt);
    g.scale.setScalar(damp(g.scale.x, sc, k, dt));
    if (doel.r) {
      g.rotation.x = damp(g.rotation.x, doel.r[0] + S.pointer[1] * 0.25, k, dt);
      g.rotation.y = damp(g.rotation.y, doel.r[1] + S.pointer[0] * 0.4, k, dt);
      g.rotation.z = damp(g.rotation.z, doel.r[2], k, dt);
    }
    // zichtbaarheid
    const o = doel.o ?? 1;
    g.userData.o = damp(g.userData.o ?? o, o, 2.4, dt);
    g.visible = g.userData.o > 0.01;
    g.traverse((m) => { if (m.isMesh) m.material.opacity = g.userData.o; });
    // langzaam draaien
    if (!S.still) { tijd.current += dt; binnen.current.rotation.y = tijd.current * draai; }
  });
  return (
    <group ref={ref}>
      <Float speed={S.still ? 0 : 1.4} rotationIntensity={0.25} floatIntensity={0.6}>
        <group ref={binnen}>{naam ? <Model naam={naam} maat={maat} knoop={knoop} rijp={id === "appel"} /> : children}</group>
      </Float>
    </group>
  );
}

// Onderaan bij de voet: een rand van maagdenpalm (bodembedekker) en speenkruid
// (geel, zoals Stein) die opzij buigt voor de muis.
const BLOEMEN = [
  ["periwinkle_plant", "periwinkle_plant_03_LOD0"], ["celandine_01", "celandine_01_a_LOD0"], ["periwinkle_plant", "periwinkle_plant_01_LOD0"],
  ["celandine_01", "celandine_01_c_LOD0"], ["periwinkle_plant", "periwinkle_plant_05_LOD0"], ["celandine_01", "celandine_01_e_LOD0"],
  ["periwinkle_plant", "periwinkle_plant_02_LOD0"], ["celandine_01", "celandine_01_b_LOD0"], ["periwinkle_plant", "periwinkle_plant_04_LOD0"],
  ["celandine_01", "celandine_01_d_LOD0"], ["periwinkle_plant", "periwinkle_plant_06_LOD0"],
];
function Plant({ naam, knoop, hoogte }) {
  const { scene } = useGLTF(MODEL(naam));
  const kloon = useMemo(() => {
    const k = scene.getObjectByName(knoop).clone(true);
    k.position.set(0, 0, 0); k.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(k), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    k.position.set(-c.x, -box.min.y, -c.z); // voet op de grond, zodat hij vanaf de grond buigt
    const g = new THREE.Group(); g.add(k); g.scale.setScalar(hoogte / Math.max(sz.y, sz.x * 0.8));
    return g;
  }, [scene, knoop, hoogte]);
  return <primitive object={kloon} />;
}
function Bloemenrand() {
  const groep = useRef(), planten = useRef([]);
  const { viewport, size } = useThree();
  const t = useRef(0);
  useFrame((state, dt) => {
    dt = Math.min(dt, 0.1); t.current += dt;
    const v = viewport.getCurrentViewport(state.camera, [0, 0, 0]);
    const k = S.still ? 1000 : 2.2;
    const g = groep.current;
    g.position.y = damp(g.position.y, S.voet ? -v.height / 2 : -v.height / 2 - 2.2, k, dt);
    const px = S.pointer[0] * v.width, py = -S.pointer[1] * v.height;
    const n = BLOEMEN.length, hoog = size.width < 760 ? 0.9 : 0.85;
    planten.current.forEach((p, i) => {
      if (!p) return;
      const x = (i / (n - 1) - 0.5) * v.width * 1.02;
      p.position.x = x;
      p.scale.setScalar(hoog * (0.85 + 0.3 * ((i * 7) % 5) / 4));
      // buig weg van de muis als die in de buurt is
      const dx = x - px, dy = (g.position.y + 0.4) - py;
      const nabij = Math.max(0, 1 - Math.hypot(dx, dy * 1.4) / 1.3);
      const doel = (S.still ? 0 : Math.sin(t.current * 1.3 + i) * 0.05) + Math.sign(dx || 1) * -nabij * 0.75;
      p.rotation.z = damp(p.rotation.z, doel, 6, dt);
    });
  });
  return (
    <group ref={groep} position={[0, -6, 0.6]}>
      {BLOEMEN.map(([naam, knoop], i) => (
        <group key={knoop} ref={(el) => (planten.current[i] = el)} rotation={[0.25, 0, 0]}>
          <group rotation={[0, i * 1.7, 0]}><Plant naam={naam} knoop={knoop} hoogte={1} /></group>
        </group>
      ))}
    </group>
  );
}

export default function Scene() {
  return (
    <Canvas flat={false} dpr={[1, 2]} gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [0, 0, 6], fov: 30 }}>
      <Suspense fallback={null}>
        <Environment files="/modellen/studio.hdr" />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff1dc" />
        <directionalLight position={[-4, 1, -2]} intensity={1.4} color="#b04ad1" />
        <directionalLight position={[2, -3, 2]} intensity={0.6} color="#38c6f4" />
        <Ding id="appel" naam="food_apple_01" maat={2.3} draai={0.18} />
        <Ding id="peer" naam="food_pears_asian_01" knoop="food_pears_asian_01_a" maat={1.3} draai={0.14} />
        <Ding id="varen" naam="fern_02" maat={2.6} draai={0.04} />
        <Ding id="mand" naam="wicker_basket_01" maat={1.9} draai={0.06} />
        <Bloemenrand />
      </Suspense>
    </Canvas>
  );
}

["food_apple_01", "food_pears_asian_01", "fern_02", "wicker_basket_01", "periwinkle_plant", "celandine_01"].forEach((n) => useGLTF.preload(MODEL(n)));
