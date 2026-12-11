// Inhoud en het plan van de Meent. Eén bron voor pagina en scène.
export const COLS = 28, ROWS = 10;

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

export const TIERS = [
  { id: "zaad", amt: 25, t: "Zaadje", d: "Een bodembedekker of kruid. Met drie anderen vul je een tegel.", soort: "Bosaardbei en daslook", zone: "zb", winst: "een tapijt van bosaardbeien" },
  { id: "struik", amt: 50, t: "Bessenstruik", d: "Een struik vol bessen op ooghoogte. Een halve tegel.", soort: "Zwarte bes of honingbes", zone: "zb", winst: "± 4 kg bessen per jaar" },
  { id: "boom", amt: 100, t: "Tegel bos", d: "Eén hele tegel (± 18 m²), waar fruitbomen, struiken en kruiden samen in komen.", soort: "Fruitbomen, bessen en kruiden samen", zone: "zc", winst: "een stukje bos vol fruit", pop: true },
  { id: "noot", amt: 250, t: "Notenboom", d: "Een walnoot of tamme kastanje: de reuzen van het bos.", soort: "Walnoot of tamme kastanje", zone: "zc", winst: "± 25 kg noten en schaduw voor 4" },
  { id: "partner", amt: 1000, t: "Meentpartner", d: "Tien tegels voor een bedrijf, familie of club, met naambordje bij de entree.", soort: "Boom, struiken en kruiden samen", zone: "zc", winst: "een eigen hoekje bos" },
];

export const BUDGET = [
  ["Eerste aanplant", 9000, "#9be15d"], ["Basisinrichting terrein", 5000, "#2f8f4e"], ["Water, bescherming, mulch", 4500, "#009ac8"],
  ["Locatieonderzoek en ontwerp", 2500, "#ffeb00"], ["Communicatie en vrijwilligers", 2000, "#b04ad1"], ["Onvoorzien", 2000, "#6b7a70"],
  ["Oprichting stichting", 1500, "#6e1e82"], ["Bodemtoets", 1500, "#c4e3a0"],
];

export const MIJLPALEN = [
  { j: 2026.9, w: "dec 2026", t: "Eerste gesprek", d: "Verkennend gesprek met de gemeente Stein. Nog geen toezegging." },
  { j: 2027.2, w: "2027", t: "Stichting en plek", d: "Stichting opgericht, perceel gekozen, ontwerp op maat." },
  { j: 2027.5, w: "zomer 2027", t: "Crowdfunding live", d: "De Meentmuur gaat open. Iedereen kan een tegel claimen." },
  { j: 2027.85, w: "nov 2027", t: "Grote aanplantdag", d: "Honderden handen, ±2.500 planten de grond in." },
  { j: 2028.4, w: "2028", t: "Open!", d: "Officiële opening, eerste schoolles, eerste aardbeien." },
  { j: 2030.6, w: "2030", t: "Eerste echte oogst", d: "Bessen en vroege fruitbomen dragen. Oogstfeest nr. 1.", v: 1 },
  { j: 2031.5, w: "2031", t: "Groen werk", d: "Dagbesteding in het bos, samen met een zorgpartner.", v: 1 },
  { j: 2035.5, w: "2035", t: "Het dak sluit", d: "Het kronendak sluit, de bodem leeft, onderhoud wordt minder.", v: 1 },
  { j: 2040, w: "2040", t: "Een bos van Stein", d: "Tonnen oogst per jaar en een plek die bij het dorp hoort.", v: 1 },
];

export const ROLLEN = ["een tegel claimen", "meentlid worden", "in het kernteam of bestuur", "als school of zorgpartner meedoen", "grond aanbieden", "sponsoren als bedrijf"];
