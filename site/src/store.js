// Gedeelde stand tussen de pagina (scroll) en de 3D-scène, zonder re-renders.
export const S = {
  station: 0, // welke sectie in beeld is
  t: 0, // voortgang binnen die sectie, 0..1
  year: 2040, // gedempt jaar dat de scène toont
  tiles: [], // indexen van de gekozen tegels (Meentmuur)
  still: false, // minder beweging
  pointer: [0, 0],
};
const subs = new Set();
export const onTiles = (fn) => (subs.add(fn), () => subs.delete(fn));
export const setTiles = (t) => { S.tiles = t; subs.forEach((f) => f(t)); };
