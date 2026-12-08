// Zet het plan om in planten: elk ding heeft een plek, een plantjaar en
// een eindmaat. De scène schaalt alles met het jaar.
import { COLS, ROWS, TEGEL, STATIONS, zone, tegelPos } from "../data.js";
const CAMS = STATIONS.flatMap((s) => [s.van.p, s.naar.p]);
const vrij = (x, z, m) => CAMS.every(([cx, , cz]) => Math.hypot(cx - x, cz - z) > m);

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const tussen = (a, b) => a + rnd() * (b - a);
const kies = (arr) => arr[Math.floor(rnd() * arr.length)];

const GROEN = ["#3f8a3f", "#4d9a44", "#5fa64a", "#3a8048", "#6cb050", "#468f4c"];
const DONKER = ["#2a6440", "#2f6e45", "#37764a"];
const LICHT = ["#7cc05c", "#8fcb66", "#9dd36c"];
const PAARS = ["#5b2a6e", "#6e1e82"]; // bloedbeuk / sierpruim: Stein paars
const FRUIT = { appel: "#d9343a", peer: "#d6c33c", pruim: "#7a2a8f", kwee: "#ffeb00", bes: "#3a2a6e", rood: "#e0453f" };

export function maakPlan() {
  seed = 7;
  const bomen = []; // { x, z, h, w, plant, rijp, blobs:[{x,y,z,r,c}], fruit, soort }
  const kruiden = []; // { x, z, r, c, plant }
  const bloemen = []; // { x, z, c, plant }
  const zitten = []; // bankjes
  const blob = (n, h, w, kleuren, plat = 0.75) => {
    const out = [{ x: 0, y: h * 0.74, z: 0, r: w * 0.55, c: kies(kleuren), plat }];
    for (let i = 1; i < n; i++) {
      const a = (i / (n - 1)) * Math.PI * 2 + rnd() * 0.8, d = w * tussen(0.28, 0.5);
      out.push({ x: Math.cos(a) * d, y: h * tussen(0.5, 0.86), z: Math.sin(a) * d, r: w * tussen(0.3, 0.44), c: kies(kleuren), plat });
    }
    if (n > 4) out.push({ x: 0, y: h * 0.93, z: 0, r: w * 0.34, c: kies(kleuren), plat });
    return out;
  };
  const boom = (x, z, o) => bomen.push({ x, z, ...o, rot: rnd() * 6.28 });

  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const [x, z] = tegelPos(c, r), zn = zone(c, r), j = () => tussen(-0.45, 0.45) * TEGEL;
    if (zn === "zd") {
      // windsingel: hoog aan de noord- en westkant, laag (bessenhaag) aan de zon- en wegkant
      const hoog = (r === 0 || c === 0) && !(c < 7 && r < 5); // entree blijft open
      if (hoog && (c + r) % 2 === 0) {
        const h = tussen(7, 9.5);
        boom(x + j() * 0.5, z + j() * 0.5, { h, w: tussen(2.4, 3), plant: 2027.9, rijp: tussen(10, 13), blobs: blob(7, h, 2.8, rnd() < 0.1 ? PAARS : DONKER, 1.15), soort: "singel" });
      } else {
        const h = tussen(1.1, 1.8);
        boom(x + j() * 0.4, z + j() * 0.4, { h, w: 1.6, plant: 2028, rijp: 4, blobs: blob(3, h, 1.6, DONKER.concat(LICHT), 0.85), soort: "struik", stam: 0, fruit: { n: 5, c: FRUIT.rood } });
      }
    } else if (zn === "zc") {
      const k = (c * 7 + r * 3) % 9;
      if (k === 0 && r > 1 && r < ROWS - 2) {
        const h = tussen(8, 11);
        boom(x, z, { h, w: tussen(3.2, 4.2), plant: 2027.9, rijp: tussen(11, 14), blobs: blob(7, h, 4, GROEN, 0.7), soort: "noot", fruit: { n: 8, c: "#8a5a2b" } });
      } else if (k % 2 === 1) {
        const h = tussen(3.6, 5), s = kies(["appel", "peer", "pruim", "kwee", "appel"]);
        boom(x + j(), z + j(), { h, w: tussen(2, 2.8), plant: 2027.9, rijp: tussen(6, 9), blobs: blob(5, h, 2.6, rnd() < 0.05 ? PAARS : GROEN, 0.85), soort: s, fruit: { n: 14, c: FRUIT[s] } });
      } else {
        // struiklaag
        for (let i = 0; i < 2; i++) {
          const h = tussen(1, 1.7);
          boom(x + j(), z + j(), { h, w: tussen(1, 1.5), plant: 2028, rijp: tussen(3, 5), blobs: blob(3, h, 1.3, LICHT, 0.9), soort: "struik", stam: 0, fruit: { n: 8, c: kies([FRUIT.bes, FRUIT.rood, FRUIT.bes]) } });
        }
      }
      for (let i = 0; i < 3; i++) kruiden.push({ x: x + j(), z: z + j(), r: tussen(0.25, 0.45), c: kies(LICHT), plant: 2028.3 });
      for (let i = 0; i < 4; i++) bloemen.push({ x: x + j(), z: z + j(), c: kies(["#ffeb00", "#38c6f4", "#b04ad1", "#f4f1e8"]), plant: 2028.4 });
    } else if (zn === "zb") {
      // leerbos: lager, open, veel bessen
      if ((c + r) % 3 === 0) {
        const h = tussen(2.6, 3.6);
        boom(x + j(), z + j(), { h, w: 2, plant: 2027.9, rijp: tussen(5, 7), blobs: blob(4, h, 2, GROEN, 0.85), soort: "hazelaar" });
      } else {
        const h = tussen(0.9, 1.4);
        boom(x + j(), z + j(), { h, w: 1.2, plant: 2028, rijp: 3, blobs: blob(3, h, 1.2, LICHT, 0.9), soort: "struik", stam: 0, fruit: { n: 6, c: FRUIT.rood } });
      }
      for (let i = 0; i < 5; i++) bloemen.push({ x: x + j(), z: z + j(), c: kies(["#ffeb00", "#38c6f4", "#b04ad1"]), plant: 2028.4 });
    } else if (zn === "za") {
      for (let i = 0; i < 3; i++) bloemen.push({ x: x + j(), z: z + j(), c: kies(["#ffeb00", "#f4f1e8"]), plant: 2028.4 });
    }
  }
  // Mila's walnoot bij de ingang
  const [wx, wz] = tegelPos(3, 1);
  boom(wx, wz, { h: 10.5, w: 5, plant: 2027.9, rijp: 12, blobs: blob(9, 10.5, 5, ["#3c7a3f", "#4f8a3f", "#2f6b3a"], 0.7), soort: "walnoot", fruit: { n: 10, c: "#8a5a2b" } });
  // bankjes onder de walnoot en in de entree
  [[2, 2], [5, 1], [4, 3]].forEach(([c, r]) => { const [x, z] = tegelPos(c, r); zitten.push({ x, z, rot: rnd() * 3 }); });

  // oude bomen in het landschap rond het perceel (staan er al)
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.28, d = tussen(36, 85), h = tussen(7, 13);
    if (!vrij(Math.cos(a) * d * 1.3, Math.sin(a) * d, 16)) continue;
    boom(Math.cos(a) * d * 1.3, Math.sin(a) * d, { h, w: tussen(3.5, 6), plant: 1950, rijp: 1, blobs: blob(6, h, tussen(4, 6), DONKER, 0.75), soort: "oud" });
  }
  // heggen langs de oude veldranden
  for (let i = 0; i < 70; i++) {
    const t = tussen(-1, 1);
    const kant = i % 3;
    const x = kant === 0 ? t * 70 : kant === 1 ? -48 + tussen(-2, 2) : 52;
    const z = kant === 0 ? -34 + tussen(-1.5, 1.5) : t * 50;
    if ((Math.abs(x) < 26 && Math.abs(z) < 12) || !vrij(x, z, 9)) continue;
    const h = tussen(2, 3.5);
    boom(x, z, { h, w: tussen(2.2, 3), plant: 1990, rijp: 1, blobs: blob(3, h, 2.6, DONKER, 0.8), soort: "heg", stam: 0 });
  }
  return { bomen, kruiden, bloemen, zitten };
}
