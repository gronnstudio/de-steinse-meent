// Gedeelde stand tussen de pagina (scroll) en de 3D-scène, zonder re-renders.
export const S = {
  station: 0, // welke sectie in beeld is (0 = de wereld waarin je rijdt)
  t: 0, // voortgang binnen die sectie, 0..1
  year: 2040, // gedempt jaar dat de scène toont
  tiles: [], // indexen van de gekozen tegels (Meentmuur)
  still: false, // minder beweging
  pointer: [0, 0],
  kaart: false, // er staat een plekkaart open
};
// De tractor (arcade): de scène schrijft, de pagina leest.
export const T = { x: -8, z: 10.4, yaw: Math.PI / 2, v: 0, stuur: 0, bots: 0 };
export const toets = {};
export const rijdt = () => S.station === 0 && !S.kaart;

const kanalen = {};
export const op = (naam, fn) => ((kanalen[naam] ||= new Set()).add(fn), () => kanalen[naam].delete(fn));
export const zend = (naam, w) => kanalen[naam]?.forEach((f) => f(w));
export const setTiles = (t) => { S.tiles = t; zend("tegels", t); };
export const onTiles = (fn) => op("tegels", fn);

// Opdrachten, zoals de achievements bij Bruno: een melding bovenin.
export const OPDRACHTEN = {
  walnoot: ["Jong en oud", "Rij naar de walnoot van Mila en opa Jan."],
  welkom: ["Iedereen welkom", "Lees het welkomstbord in zeven talen."],
  letters: ["Omver!", "Rij drie letters van MEENT omver."],
  toren: ["Strike", "Rij de krattentoren omver."],
  balen: ["Hooirollen", "Duw een hooibaal van zijn plek."],
  oogst: ["Oogstronde", "Rij langs twaalf fruitbomen."],
  rondje: ["Rondje Meent", "Rij een rondje om het hele bos."],
  schuur: ["Groen werk", "Rij naar de werkhoek."],
  leerbos: ["Buitenles", "Rij naar het leer- en doecentrum."],
  kaart: ["Nieuwsgierig", "Open je eerste plek met Enter of een tik."],
  ver: ["Tot de horizon", "Rij tot de rand van het veld."],
  vol: ["Volgas", "Haal de topsnelheid."],
};
export const GEDAAN = new Set();
export function gehaald(id) {
  if (GEDAAN.has(id) || !OPDRACHTEN[id]) return;
  GEDAAN.add(id);
  zend("opdracht", id);
}
