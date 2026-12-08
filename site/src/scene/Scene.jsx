// Eén echte appel die met je meescrolt, met planten eromheen: zoals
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
  top: { appel: { x: 0.5, y: 0.02, z: 0, s: 0.74, r: [0.2, 0.6, -0.15], m: { x: 0.42, y: 0.3, s: 0.72 } }, varen: { x: 1.02, y: -0.98, z: -0.3, s: 0.9, o: 1 }, handschoen: { x: 1.3, y: -1.1, z: 0, s: 0.6, o: 0 }, bel1: { x: -0.05, y: 0.5, z: -1.2, s: 0.8, o: 1 }, bel2: { x: 0.95, y: 0.42, z: 0.2, s: 0.55, o: 1 } },
  verhaal: { appel: { x: 0.6, y: 0.22, z: -1, s: 0.62, r: [0.6, 2.4, 0.2] }, varen: { x: 1.3, y: -1.1, z: -0.5, s: 1, o: 0 }, handschoen: { x: 0.6, y: -0.45, z: 0, s: 0.9, o: 1 }, bel1: { x: 1.3, y: 1, z: 0, s: 0.6, o: 0 }, bel2: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 } },
  brief: { appel: { x: -0.45, y: 0.05, z: -0.6, s: 0.8, r: [0.1, 4.2, -0.3] }, varen: { x: -0.8, y: -0.85, z: -0.4, s: 1.1, o: 1 }, handschoen: { x: -1.3, y: -1, z: 0, s: 0.6, o: 0 }, bel1: { x: -1.3, y: 1, z: 0, s: 0.6, o: 0 }, bel2: { x: -1.3, y: -1, z: 0, s: 0.6, o: 0 } },
  muur: { appel: { x: 0.72, y: 0.62, z: -1.6, s: 0.5, r: [0.5, 6, 0.4] }, varen: { x: 1.3, y: -1.1, z: 0, s: 1, o: 0 }, handschoen: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 }, bel1: { x: -1.3, y: 1, z: 0, s: 0.6, o: 0 }, bel2: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 } },
  tijdlijn: { appel: { x: 0.68, y: 0.15, z: -0.6, s: 0.66, r: [-0.2, 7.6, 0.1] }, varen: { x: 0.9, y: -0.88, z: -0.6, s: 0.9, o: 1 }, handschoen: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 }, bel1: { x: 1.3, y: 1, z: 0, s: 0.6, o: 0 }, bel2: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 } },
  geld: { appel: { x: 0.72, y: 0.58, z: -1.4, s: 0.5, r: [0.4, 9, -0.2] }, varen: { x: 1.3, y: -1.1, z: 0, s: 1, o: 0 }, handschoen: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 }, bel1: { x: -1.3, y: 1, z: 0, s: 0.6, o: 0 }, bel2: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 } },
  meedoen: { appel: { x: 0.7, y: 0.6, z: -1, s: 0.42, r: [0.15, 10.6, 0] }, varen: { x: -0.95, y: -0.9, z: -0.5, s: 1, o: 1 }, handschoen: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 }, bel1: { x: 0.35, y: 0.7, z: -1.6, s: 0.6, o: 1 }, bel2: { x: 1.3, y: -1, z: 0, s: 0.6, o: 0 } },
};

// Laadt een Poly Haven-model en zet het op zijn midden, met hoogte `maat`.
function Model({ naam, maat }) {
  const { scene } = useGLTF(MODEL(naam));
  const kloon = useMemo(() => {
    const k = scene.clone(true);
    const box = new THREE.Box3().setFromObject(k), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    k.position.sub(c);
    const g = new THREE.Group(); g.add(k); g.scale.setScalar(maat / Math.max(s.x, s.y, s.z));
    k.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.envMapIntensity = 1.1; } });
    return g;
  }, [scene, maat]);
  return <primitive object={kloon} />;
}

// Een ding dat soepel naar zijn stand voor de huidige sectie glijdt.
function Ding({ id, naam, maat, draai = 0.12, children }) {
  // zonder naam: children is het ding zelf (een glazen bel)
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
    let doel = (STANDEN[S.sectie] || STANDEN.top)[id];
    if (smal && doel.m) doel = { ...doel, ...doel.m };
    const v = viewport.getCurrentViewport(state.camera, [0, 0, doel.z]);
    // telefoon: kleiner en naar de rand, zodat de tekst leesbaar blijft
    const tx = doel.x * v.width / 2 * (smal && !doel.m ? 1.15 : 1), ty = doel.y * v.height / 2;
    const k = S.still ? 1000 : 1.6;
    const g = ref.current;
    g.position.x = damp(g.position.x, tx, k, dt);
    g.position.y = damp(g.position.y, ty, k, dt);
    g.position.z = damp(g.position.z, doel.z, k, dt);
    const sc = doel.s * (smal && !doel.m ? 0.6 : 1) * (doel.o === 0 ? 0.6 : 1);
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
        <group ref={binnen}>{naam ? <Model naam={naam} maat={maat} /> : children}</group>
      </Float>
    </group>
  );
}

// Een glazen bel, zoals de bellen op peachweb: alleen licht en weerspiegeling.
function Bel({ r }) {
  return (
    <mesh>
      <sphereGeometry args={[r, 48, 32]} />
      <meshPhysicalMaterial transparent roughness={0.02} metalness={0} transmission={1} thickness={0.35} ior={1.25} iridescence={1} iridescenceIOR={1.3} clearcoat={1} envMapIntensity={1.4} color="#ffffff" />
    </mesh>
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
        <Ding id="varen" naam="fern_02" maat={2.6} draai={0.04} />
        <Ding id="handschoen" naam="garden_gloves_01" maat={1.6} draai={0.1} />
        <Ding id="bel1"><Bel r={0.55} /></Ding>
        <Ding id="bel2"><Bel r={0.42} /></Ding>
      </Suspense>
    </Canvas>
  );
}

["food_apple_01", "fern_02", "garden_gloves_01"].forEach((n) => useGLTF.preload(MODEL(n)));
