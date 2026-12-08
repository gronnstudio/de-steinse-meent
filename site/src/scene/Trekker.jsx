// Zelf rijden, zoals bij Bruno: een kleine rode tractor (arcade-besturing,
// natuurkunde van Rapier), dingen om omver te rijden en plekken met een label.
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { S, T, toets, rijdt, gehaald, zend, op } from "../store.js";
import { tegelPos, COLS, ROWS, TEGEL } from "../data.js";
import { PLEKKEN } from "./plekken.js";

const { clamp } = THREE.MathUtils;
const RAND = 62;
const q = new THREE.Quaternion(), e = new THREE.Euler(), omhoog = new THREE.Vector3();

function Wiel({ r, b, pos, wref }) {
  return (
    <group position={pos} ref={wref}>
      <mesh rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[r, r, b, 18]} /><meshStandardMaterial color="#1b1b1b" roughness={0.9} /></mesh>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[r * 0.55, r * 0.55, b + 0.02, 12]} /><meshStandardMaterial color="#ffeb00" roughness={0.5} /></mesh>
    </group>
  );
}

function Tractor({ wielen, zwaai }) {
  const rood = <meshStandardMaterial color="#d9343a" roughness={0.42} />;
  return (
    <>
      <mesh position={[0, 0.72, 0.55]} castShadow>{<boxGeometry args={[0.9, 0.7, 1.7]} />}{rood}</mesh>
      <mesh position={[0, 0.5, -0.4]} castShadow><boxGeometry args={[1.1, 0.4, 1.1]} /><meshStandardMaterial color="#2a2a2a" roughness={0.8} /></mesh>
      <mesh position={[0, 1.15, -0.45]} castShadow><boxGeometry args={[1.25, 0.08, 1.2]} />{rood}</mesh>
      {[[-0.55, -0.95], [0.55, -0.95], [-0.55, 0.05], [0.55, 0.05]].map(([x, z], i) => <mesh key={i} position={[x, 1.55, z]}><boxGeometry args={[0.06, 0.8, 0.06]} /><meshStandardMaterial color="#222" /></mesh>)}
      <mesh position={[0, 1.98, -0.45]} castShadow><boxGeometry args={[1.35, 0.08, 1.3]} />{rood}</mesh>
      <mesh position={[0, 1.05, -0.65]}><boxGeometry args={[0.6, 0.35, 0.5]} /><meshStandardMaterial color="#1e1e1e" /></mesh>
      <mesh position={[0.3, 1.35, 1.0]}><cylinderGeometry args={[0.05, 0.05, 0.7, 8]} /><meshStandardMaterial color="#333" metalness={0.6} roughness={0.4} /></mesh>
      <group ref={zwaai} position={[0, 2.1, -0.45]}><mesh><cylinderGeometry args={[0.1, 0.12, 0.16, 10]} /><meshStandardMaterial color="#ff9a1a" emissive="#ff7a00" emissiveIntensity={3} /></mesh></group>
      {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.82, 1.41]}><boxGeometry args={[0.18, 0.12, 0.04]} /><meshStandardMaterial color="#fff" emissive="#fff4c8" emissiveIntensity={4} /></mesh>)}
      <Wiel r={0.62} b={0.36} pos={[-0.78, 0.62, -0.45]} wref={wielen[0]} />
      <Wiel r={0.62} b={0.36} pos={[0.78, 0.62, -0.45]} wref={wielen[1]} />
      <Wiel r={0.36} b={0.24} pos={[-0.6, 0.36, 1.05]} wref={wielen[2]} />
      <Wiel r={0.36} b={0.24} pos={[0.6, 0.36, 1.05]} wref={wielen[3]} />
    </>
  );
}

// ── blokletters M E E N T ──
const LETTERS = {
  M: ["X...X", "XX.XX", "X.X.X", "X...X", "X...X"],
  E: ["XXXX", "X...", "XXX.", "X...", "XXXX"],
  N: ["X...X", "XX..X", "X.X.X", "X..XX", "X...X"],
  T: ["XXXXX", "..X..", "..X..", "..X..", "..X.."],
};
const LETTERKLEUR = ["#6e1e82", "#ffeb00", "#009ac8", "#ffeb00", "#6e1e82"];
function Letter({ ch, pos, kleur, lref }) {
  const u = 0.34, rij = LETTERS[ch], br = rij[0].length;
  return (
    <RigidBody ref={lref} position={pos} colliders="cuboid" mass={1.2} friction={0.8} restitution={0.1}>
      {rij.flatMap((r, y) => [...r].map((c, x) => c === "X" && (
        <mesh key={x + "-" + y} position={[(x - (br - 1) / 2) * u, (4 - y) * u + u / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[u * 0.98, u * 0.98, 0.42]} /><meshStandardMaterial color={kleur} roughness={0.5} emissive={kleur} emissiveIntensity={0.08} />
        </mesh>
      )))}
    </RigidBody>
  );
}

function Speeltuin({ plan }) {
  const letters = [useRef(), useRef(), useRef(), useRef(), useRef()];
  const kratten = useMemo(() => {
    const k = []; let i = 0;
    [[3, 0], [2, 1], [1, 2]].forEach(([n, laag]) => { for (let j = 0; j < n; j++) k.push({ i: i++, p: [8 + (j - (n - 1) / 2) * 0.82, 0.4 + laag * 0.8, 14.2] }); });
    return k;
  }, []);
  const kratRefs = useRef([]), baalRefs = useRef([]);
  const balen = [[-17, 0.6, 13.6], [-15.6, 0.6, 13.9], [-16.3, 1.75, 13.75]];
  const trekker = useRef();
  const vast = useMemo(() => plan.bomen.filter((b) => b.stam !== 0 && b.h > 2.5 && Math.hypot(b.x, b.z) < 90), [plan]);

  useFrame(() => {
    // de tractor duwt als kinematisch blok
    if (trekker.current) {
      trekker.current.setNextKinematicTranslation({ x: T.x, y: 0.75, z: T.z });
      q.setFromEuler(e.set(0, T.yaw, 0));
      trekker.current.setNextKinematicRotation(q);
    }
    // omgevallen?
    let om = 0;
    letters.forEach((r) => { const b = r.current; if (!b) return; const o = b.rotation(); omhoog.set(0, 1, 0).applyQuaternion(q.set(o.x, o.y, o.z, o.w)); if (omhoog.y < 0.5) om++; });
    if (om >= 3) gehaald("letters");
    let weg = 0;
    kratRefs.current.forEach((b, i) => { if (b && Math.hypot(b.translation().x - kratten[i].p[0], b.translation().z - kratten[i].p[2]) > 1.2) weg++; });
    if (weg >= 4) gehaald("toren");
    baalRefs.current.forEach((b, i) => { if (b && Math.hypot(b.translation().x - balen[i][0], b.translation().z - balen[i][2]) > 1.5) gehaald("balen"); });
  });

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[300, 0.1, 300]} position={[0, -0.1, 0]} friction={1} />
        {vast.map((b, i) => <CylinderCollider key={i} args={[2, Math.max(0.2, b.h * 0.032)]} position={[b.x, 2, b.z]} />)}
        {plan.zitten.map((z, i) => <CuboidCollider key={"z" + i} args={[0.8, 0.45, 0.25]} position={[z.x, 0.45, z.z]} rotation={[0, z.rot, 0]} />)}
        {(() => { const [sx, sz] = tegelPos(25, 7.6); return <CuboidCollider args={[1.7, 1.6, 1.2]} position={[sx, 1.6, sz]} rotation={[0, 0.1, 0]} />; })()}
      </RigidBody>
      <RigidBody ref={trekker} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.75, 0.75, 1.3]} />
      </RigidBody>
      {["M", "E", "E", "N", "T"].map((ch, i) => <Letter key={i} ch={ch} lref={letters[i]} kleur={LETTERKLEUR[i]} pos={[-6 + i * 2.15, 0.02, 14.6]} />)}
      {kratten.map((k) => (
        <RigidBody key={k.i} ref={(r) => (kratRefs.current[k.i] = r)} position={k.p} colliders="cuboid" mass={0.6} restitution={0.15}>
          <mesh castShadow receiveShadow><boxGeometry args={[0.78, 0.78, 0.78]} /><meshStandardMaterial color="#a8784a" roughness={0.85} /></mesh>
          <mesh><boxGeometry args={[0.8, 0.12, 0.8]} /><meshStandardMaterial color="#7a5432" /></mesh>
        </RigidBody>
      ))}
      {balen.map((p, i) => (
        <RigidBody key={i} ref={(r) => (baalRefs.current[i] = r)} position={p} rotation={[0, 0, Math.PI / 2]} colliders="hull" mass={1.5}>
          <mesh castShadow receiveShadow><cylinderGeometry args={[0.6, 0.6, 1.1, 20]} /><meshStandardMaterial color="#d8b25a" roughness={1} /></mesh>
        </RigidBody>
      ))}
    </>
  );
}

// ── plekken: een gloeiende ring op de grond en een label als je dichtbij bent ──
function Plekken() {
  const [dichtbij, zetDichtbij] = useState(null);
  const ringen = useRef([]);
  useFrame((st) => {
    let best = null, bd = 1e9;
    PLEKKEN.forEach((p, i) => {
      const d = Math.hypot(T.x - p.x, T.z - p.z);
      if (d < 4.2 && d < bd) { bd = d; best = p.id; }
      const r = ringen.current[i]; if (r) { const s = 1 + Math.sin(st.clock.elapsedTime * 2 + i) * 0.06; r.scale.setScalar(s); r.material.opacity = S.station === 0 ? 0.85 : 0; }
    });
    if (!rijdt()) best = null;
    if (best !== dichtbij) { zetDichtbij(best); S.plek = best; }
    if (best && ["walnoot", "leerbos", "schuur"].includes(best)) gehaald(best);
  });
  return PLEKKEN.map((p, i) => (
    <group key={p.id} position={[p.x, 0, p.z]}>
      <mesh ref={(r) => (ringen.current[i] = r)} rotation-x={-Math.PI / 2} position-y={0.06}>
        <ringGeometry args={[1.5, 1.75, 48]} />
        <meshBasicMaterial color="#ffeb00" transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
        <circleGeometry args={[1.5, 48]} />
        <meshBasicMaterial color="#ffeb00" transparent opacity={0.08} />
      </mesh>
      {dichtbij === p.id && (
        <Html position={[0, 2.6, 0]} center zIndexRange={[30, 0]}>
          <button type="button" className="plek-label" onClick={() => zend("kaart", p.id)}>
            {p.naam} <kbd>⏎</kbd>
          </button>
        </Html>
      )}
    </group>
  ));
}

export function Rijden({ plan }) {
  const lijf = useRef(), zwaai = useRef(), wielen = [useRef(), useRef(), useRef(), useRef()];
  const fruitbomen = useMemo(() => plan.bomen.filter((b) => b.fruit && !["oud", "struik", "heg"].includes(b.soort)).map((b, i) => ({ x: b.x, z: b.z, i })), [plan]);
  const geoogst = useRef(new Set()), hoeken = useRef(new Set());

  useEffect(() => {
    const neer = (ev) => {
      const k = ev.key.toLowerCase();
      if (ev.target.closest?.("input,select,textarea")) return;
      if (k === "enter" && rijdt() && S.plek) { ev.preventDefault(); zend("kaart", S.plek); return; }
      if (!rijdt()) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) ev.preventDefault();
      toets[k] = true;
    };
    const los = (ev) => { toets[ev.key.toLowerCase()] = false; };
    const leeg = () => Object.keys(toets).forEach((k) => (toets[k] = false));
    addEventListener("keydown", neer); addEventListener("keyup", los); addEventListener("blur", leeg);
    const uit = op("kaart", leeg);
    return () => { removeEventListener("keydown", neer); removeEventListener("keyup", los); removeEventListener("blur", leeg); uit(); };
  }, []);

  useFrame((st, dt) => {
    dt = Math.min(dt, 0.05);
    const aan = rijdt();
    const gas = aan ? (toets.arrowup || toets.w ? 1 : 0) - (toets.arrowdown || toets.s ? 1 : 0) : 0;
    const stuur = aan ? (toets.arrowleft || toets.a ? 1 : 0) - (toets.arrowright || toets.d ? 1 : 0) : 0;
    T.stuur += (stuur - T.stuur) * Math.min(1, dt * 8);
    if (toets[" "]) T.v *= 1 - Math.min(1, dt * 6);
    else if (gas > 0) T.v += (T.v < 0 ? 12 : 5) * dt;
    else if (gas < 0) T.v -= (T.v > 0 ? 12 : 4) * dt;
    else T.v *= 1 - Math.min(1, dt * 2.2);
    T.v = clamp(T.v, -3, 7.5);
    T.yaw += T.stuur * clamp(T.v / 1.5, -1, 1) * 1.9 * dt;
    const vx = Math.sin(T.yaw), vz = Math.cos(T.yaw);
    let nx = T.x + vx * T.v * dt, nz = T.z + vz * T.v * dt;
    for (const b of plan.bomen) {
      if (b.stam === 0 || b.h < 2.5) continue;
      const dx = nx - b.x, dz = nz - b.z, rr = Math.max(0.2, b.h * 0.032) + 0.9, d = Math.hypot(dx, dz);
      if (d < rr && d > 1e-4) {
        nx = b.x + (dx / d) * rr; nz = b.z + (dz / d) * rr;
        if ((-(vx * dx + vz * dz) / d) * Math.sign(T.v) > 0.85) { T.v *= -0.25; T.bots = 0.35; }
      }
    }
    const r = Math.hypot(nx * 0.8, nz); if (r > RAND) { nx *= RAND / r; nz *= RAND / r; T.v *= 0.9; gehaald("ver"); }
    T.x = nx; T.z = nz;
    T.bots = Math.max(0, T.bots - dt);
    const g = lijf.current, tijd = st.clock.elapsedTime;
    g.position.set(T.x, Math.abs(Math.sin(tijd * 9)) * 0.035 * Math.min(1, Math.abs(T.v) / 3), T.z);
    g.rotation.set(-T.v * 0.008 + Math.sin(T.bots * 30) * T.bots * 0.15, T.yaw, -T.stuur * T.v * 0.012);
    const rol = T.v * dt;
    wielen[0].current.rotation.x += rol / 0.62; wielen[1].current.rotation.x += rol / 0.62;
    wielen[2].current.rotation.x += rol / 0.36; wielen[3].current.rotation.x += rol / 0.36;
    wielen[2].current.rotation.y = wielen[3].current.rotation.y = T.stuur * 0.45;
    zwaai.current.rotation.y = tijd * 6;
    if (!aan) return;
    for (const f of fruitbomen) if (!geoogst.current.has(f.i) && Math.hypot(T.x - f.x, T.z - f.z) < 3) { geoogst.current.add(f.i); if (geoogst.current.size === 12) gehaald("oogst"); }
    const W = (COLS * TEGEL) / 2, H = (ROWS * TEGEL) / 2;
    if (Math.abs(T.x) > W - 1 && Math.abs(T.z) > H - 1) hoeken.current.add((T.x > 0 ? 1 : 0) + (T.z > 0 ? 2 : 0));
    if (hoeken.current.size === 4) gehaald("rondje");
    if (T.v > 7.3) gehaald("vol");
  });

  return (
    <>
      <group ref={lijf}><Tractor wielen={wielen} zwaai={zwaai} /><pointLight position={[0, 1, 2.6]} color="#fff1c8" intensity={5} distance={9} /></group>
      <Speeltuin plan={plan} />
      <Plekken />
    </>
  );
}
