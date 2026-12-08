// De plekken in de wereld: rij erheen, druk Enter of tik op het label.
// Samen vertellen ze waar de Meent voor is: het natuurlijke hart van Stein,
// waar jong en oud samenkomen, waar iedereen mee kan werken, en waar je leert
// door te doen, samen met de natuur.
import { tegelPos } from "../data.js";
const [wx, wz] = tegelPos(3, 1), [sx, sz] = tegelPos(25, 7.6), [lx, lz] = tegelPos(3, 6);
export const PLEKKEN = [
  { id: "welkom", naam: "Welkom", x: -24.5, z: -9, kop: "Welkom · Wilkóm · Welcome · Bienvenue · Willkommen · Hoş geldiniz · أهلاً", tekst: "De Meent is het natuurlijke hart van Stein, en van iedereen. Je hoeft niets te kunnen of te betalen om binnen te lopen, te plukken of mee te helpen.", link: ["Doe mee", "#meedoen"] },
  { id: "walnoot", naam: "Jong en oud", x: wx - 1.5, z: wz + 4.6, kop: "Opa Jan en Mila onder dezelfde boom.", tekst: "Ouderen weten nog hoe je een hoogstam snoeit, kinderen tellen de bijen. Onder de walnoot bij de entree komen de generaties samen. Mila (12) schreef ons een brief uit 2040.", link: ["Lees Mila's brief", "#brief"] },
  { id: "leerbos", naam: "Leer- en doecentrum", x: lx - 6, z: lz + 1, kop: "Leren door te doen, met de natuur.", tekst: "Buitenles voor scholen, snoeicursussen, zaden oogsten, compost maken. Geen lokaal maar een bos: hier leer je hoe je samenwerkt met de natuur in plaats van ertegen.", link: ["Bekijk de tijdlijn", "#tijdlijn"] },
  { id: "schuur", naam: "Groen werk", x: sx + 1, z: sz + 4.6, kop: "Iedereen telt mee.", tekst: "In de werkhoek werken mensen met een afstand tot de arbeidsmarkt mee aan het bos: met een vaste plek, collega's en werk dat je ziet groeien. Samen met een zorgpartner, vanaf 2031.", link: ["Help mee", "#meedoen"] },
  { id: "route", naam: "Routekaart", x: -24.3, z: 4.5, kop: "Van gesprek naar bos, stap voor stap.", tekst: "Eerst de gemeente en een stichting, dan de crowdfunding, de grote aanplantdag in november 2027, de opening in 2028 en de eerste oogst. Alle plannen staan op de routekaart.", link: ["Bekijk de routekaart", "#tijdlijn"] },
  { id: "muur", naam: "De Meentmuur", x: 0, z: 10.4, kop: "280 tegels van € 100.", tekst: "Samen is dat € 28.000: precies wat de eerste fase kost. Kies je tegel en zie welke plek jij laat groeien.", link: ["Claim een tegel", "#muur"] },
  { id: "geld", naam: "Open boek", x: 14, z: 12.6, kop: "Elke euro zichtbaar.", tekst: "Een stichting zonder winstoogmerk. Een derde van het geld gaat direct de grond in, en ieder jaar komt er een openbaar verslag.", link: ["Bekijk de begroting", "#geld"] },
];
