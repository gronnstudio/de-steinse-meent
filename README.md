# De Steinse Meent

**Een gemeenschappelijk voedselbos in de gemeente Stein (Zuid-Limburg)**, waar natuur, lokaal voedsel, educatie en ontmoeting samenkomen. *Wie bijdraagt, deelt mee.*

> Status: **in voorbereiding**. Stichting De Steinse Meent is in oprichting. De verkenning met de gemeente Stein start in december 2026.

## Over het project
Een *meent* was vroeger grond die een dorp samen gebruikte en beheerde. De Steinse Meent vertaalt dat idee naar een voedselbos van circa 0,5–1 hectare. Het is publiek toegankelijk en wordt door vrijwilligers aangelegd en beheerd. Er is een vast programma voor scholen, en op termijn is er ruimte voor dagbesteding in het groen.

| | |
|---|---|
| **Locatie** | Gemeente Stein, perceel nog te bepalen |
| **Omvang fase 1** | 0,5–1 ha |
| **Startinvestering** | € 28.000 (excl. grond) |
| **Beoogde opening** | voorjaar 2028 |
| **Initiatiefnemer** | Nick Peters (NHC Peters), met GRØNN Studio |

## Wat staat er in deze repository
| Pad | Inhoud |
|---|---|
| [`site/`](site/) | Website van de stichting: een landingspagina die het plan interactief uitlegt |
| [`docs/projectbeschrijving-uitgebreid.pdf`](docs/projectbeschrijving-uitgebreid.pdf) | Uitgebreide projectbeschrijving (bron in [`docs/src/`](docs/src/)) |
| [`docs/projectbeschrijving.pdf`](docs/projectbeschrijving.pdf) | Eerste, korte projectbeschrijving |
| [`docs/concept.md`](docs/concept.md) | Werkdocument met het uitgewerkte concept |
| [`docs/gemeente/`](docs/gemeente/) | Voorbereiding en verslagen van het overleg met de gemeente |
| [`docs/openbaar-maken.md`](docs/openbaar-maken.md) | Checklist voor het openbaar maken van deze repository |

## Planning
| Fase | Periode |
|---|---|
| 1. Verkenning | dec 2026 – feb 2027 |
| 2. Voorbereiding | jan – apr 2027 |
| 3. Ontwerp en financiering | voorjaar 2027 |
| 4. Randvoorwaarden | zomer 2027 |
| 5. Aanleg fase 1 | najaar 2027 – voorjaar 2028 |
| 6. Openstelling | vanaf voorjaar 2028 |

## Meedoen
We zoeken meentleden (vrijwilligers), bestuursleden, scholen, grondeigenaren en partners. Zie [CONTRIBUTING.md](CONTRIBUTING.md).

## Website bekijken
De site is React met three.js (react-three-fiber), gebouwd met Vite. In `site/`: `npm ci` en dan `npm run dev` om lokaal te kijken, of `npm run build`. De zwevende 3D-modellen staan in `site/src/scene/Scene.jsx` (per sectie een stand in `STANDEN`), het plan (tegels, zones, begroting, routekaart) in `site/src/data.js`. Modellen en licht komen van Poly Haven (CC0) en staan in `site/public/modellen/`. De site staat op Vercel en wordt bij elke push naar `main` opnieuw gebouwd. Elke push wordt ook gecontroleerd door de lint-workflow (HTML en de build).

## Licentie
- Teksten, documenten en ontwerpen: [CC BY-SA 4.0](LICENSE-DOCS.md)
- Code van de website: [MIT](LICENSE)
