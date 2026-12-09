// Gedeelde stand tussen de pagina (scroll) en de 3D-scène, zonder re-renders.
export const S = {
  sectie: "top", // welke sectie in beeld is
  voet: false, // de voet is in beeld (bloemenrand)
  tegel: null, // waar de gekozen tegel op het scherm staat (Meentmuur)
  route: 0, // voortgang door de routekaart, 0..1
  tiles: [], // indexen van de gekozen tegels (Meentmuur)
  still: false, // minder beweging
  pointer: [0, 0],
};

const kanalen = {};
export const op = (naam, fn) => ((kanalen[naam] ||= new Set()).add(fn), () => kanalen[naam].delete(fn));
export const zend = (naam, w) => kanalen[naam]?.forEach((f) => f(w));
export const setTiles = (t) => { S.tiles = t; zend("tegels", t); };
