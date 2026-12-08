// Inhoud en het plan van de Meent. Eén bron voor pagina en scène.
export const COLS = 28, ROWS = 10, TEGEL = 1.5;

// Plattegrond: elke tegel hoort bij één zone.
export function zone(c, r) {
  if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return "zd";
  if (c < 7 && r < 4) return "za";
  if (c < 7) return "zb";
  if (c > 23 && r > 6) return "ze";
  return "zc";
}
export const ZONES = {
  za: { naam: "Entree", kleur: "#ffeb00" },
  zb: { naam: "Leerbos", kleur: "#38c6f4" },
  zc: { naam: "Voedselbos", kleur: "#9be15d" },
  zd: { naam: "Windsingel", kleur: "#2f8f4e" },
  ze: { naam: "Werkhoek", kleur: "#b04ad1" },
};
export const tegelPos = (c, r) => [(c - (COLS - 1) / 2) * TEGEL, (r - (ROWS - 1) / 2) * TEGEL];

export const TIERS = [
  { id: "zaad", amt: 25, t: "Zaadje", d: "Een bodembedekker of kruid. Met drie anderen vul je een tegel.", soort: "Bosaardbei en daslook", zone: "zb", winst: "een tapijt van bosaardbeien" },
  { id: "struik", amt: 50, t: "Bessenstruik", d: "Een struik vol bessen op ooghoogte. Een halve tegel.", soort: "Zwarte bes of honingbes", zone: "zb", winst: "± 4 kg bessen per jaar" },
  { id: "boom", amt: 100, t: "Fruitboom", d: "Een hoogstam fruitboom. Eén hele tegel.", soort: "Hoogstam appel of peer", zone: "zc", winst: "± 40 kg fruit per jaar", pop: true },
  { id: "noot", amt: 250, t: "Notenboom", d: "Een walnoot of tamme kastanje: de reuzen van het bos.", soort: "Walnoot of tamme kastanje", zone: "zc", winst: "± 25 kg noten en schaduw voor 4" },
  { id: "partner", amt: 1000, t: "Meentpartner", d: "Tien tegels voor een bedrijf, familie of club, met naambordje bij de entree.", soort: "Boom, struiken en kruiden samen", zone: "zc", winst: "een eigen hoekje bos" },
];

export const BUDGET = [
  ["Eerste aanplant", 9000, "#9be15d"], ["Basisinrichting terrein", 5000, "#2f8f4e"], ["Water, bescherming, mulch", 4500, "#009ac8"],
  ["Locatieonderzoek en ontwerp", 2500, "#ffeb00"], ["Communicatie en vrijwilligers", 2000, "#b04ad1"], ["Onvoorzien", 2000, "#6b7a70"],
  ["Oprichting stichting", 1500, "#6e1e82"], ["Bodemtoets", 1500, "#c4e3a0"],
];

export const MIJLPALEN = [
  { j: 2026.9, w: "dec 2026", t: "Eerste gesprek", d: "Verkenning met de gemeente Stein." },
  { j: 2027.2, w: "2027", t: "Stichting en plek", d: "Stichting opgericht, perceel gekozen, ontwerp op maat." },
  { j: 2027.5, w: "zomer 2027", t: "Crowdfunding live", d: "De Meentmuur gaat open. Iedereen kan een tegel claimen." },
  { j: 2027.85, w: "nov 2027", t: "Grote aanplantdag", d: "Honderden handen, ±2.500 planten de grond in." },
  { j: 2028.4, w: "2028", t: "Open!", d: "Officiële opening, eerste schoolles, eerste aardbeien." },
  { j: 2030.6, w: "2030", t: "Eerste echte oogst", d: "Bessen en vroege fruitbomen dragen. Oogstfeest nr. 1.", v: 1 },
  { j: 2031.5, w: "2031", t: "Groen werk", d: "Dagbesteding in het bos, samen met een zorgpartner.", v: 1 },
  { j: 2035.5, w: "2035", t: "Het dak sluit", d: "Het kronendak sluit, de bodem leeft, onderhoud wordt minder.", v: 1 },
  { j: 2040, w: "2040", t: "Een bos van Stein", d: "Tonnen oogst per jaar en een plek die bij het dorp hoort.", v: 1 },
];

export const ROLLEN = ["een tegel claimen bij de lancering", "meentlid worden", "in het kernteam of bestuur", "als school of zorgpartner meedoen", "grond aanbieden", "sponsoren als bedrijf"];

// Camerastanden per sectie: van → naar binnen de sectie, en welk jaar.
// pos en doel in meters; het perceel is 42 × 15 m rond de oorsprong.
export const STATIONS = [
  { id: "top", van: { p: [30, 13, 36], d: [-1, 2.5, -1] }, naar: { p: [24, 9, 30], d: [-1, 2.5, -1] }, jaar: [2040, 2040], nacht: 0.15 },
  { id: "straks", van: { p: [-30, 15, 22], d: [0, 0, 0] }, naar: { p: [-18, 5, 15], d: [0, 2.5, 0] }, jaar: [2026, 2040], nacht: 0.05,
    pad: [
      { p: [-34, 18, 26], d: [0, 0, 0] }, // 2026: het lege veld van boven
      { p: [-26, 6, 17], d: [-6, 0.5, 2] }, // aanplantdag: laag over de plantjes
      { p: [-6, 3.2, 17], d: [2, 1, 0] }, // eerste oogst: langs de rand
      { p: [22, 5, 18], d: [4, 2.5, -1] }, // het dak sluit: om de hoek
      { p: [30, 12, -6], d: [0, 3, 0] }, // 2040: van de andere kant
    ] },
  { id: "brief", van: { p: [-38, 3, 6], d: [-13.4, 4.6, -0.9] }, naar: { p: [-35, 2.4, 4], d: [-13.4, 5.4, -0.9] }, jaar: [2040, 2040], nacht: 0.2 },
  { id: "muur", van: { p: [0, 54, 14], d: [0, 0, 1] }, naar: { p: [0, 50, 6], d: [0, 0, 1] }, jaar: [2027.95, 2027.95], nacht: 0.35, tegels: 1 },
  { id: "tijdlijn", van: { p: [30, 6, -16], d: [0, 1.5, 0] }, naar: { p: [12, 4, -24], d: [0, 2.5, 0] }, jaar: [2026.5, 2040], nacht: 0.1 },
  { id: "geld", van: { p: [-26, 22, -24], d: [0, 0, 0] }, naar: { p: [-20, 16, -26], d: [0, 1, 0] }, jaar: [2040, 2040], nacht: 0.45 },
  { id: "meedoen", van: { p: [6, 9, 46], d: [0, 4, 0] }, naar: { p: [0, 16, 58], d: [0, 3, 0] }, jaar: [2040, 2040], nacht: 1 },
];
