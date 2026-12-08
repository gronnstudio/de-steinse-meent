# Checklist: repository openbaar maken

Openbaar maken pas **na akkoord van de gemeente Stein en LEADER Limburg**.

## Inhoud nalopen
- [ ] Aannames gemarkeerd met [A] in `docs/concept.md` en de uitgebreide projectbeschrijving zijn ingevuld of geschrapt
- [ ] Geen vertrouwelijke stukken in `docs/gemeente/` (gespreksverslagen eventueel verwijderen of samenvatten)
- [ ] Geen privégegevens (persoonlijke telefoonnummers of e-mailadressen van vrijwilligers)
- [ ] Teksten over gemeente en LEADER afgestemd met beide partijen
- [ ] Logo's van gemeente of LEADER alleen met toestemming en volgens hun huisstijlregels
- [x] Aanmeldformulier op de website gekoppeld (FormSubmit naar hello@gronn.studio, 30 nov 2026; eenmalig activeren via de mail van FormSubmit)
- [x] Contactgegevens op de website gezet (voorlopig die van GRØNN Studio, tot de stichting een eigen adres heeft)

## Git-geschiedenis
Let op: bij openbaar maken worden ook **alle eerdere commits** zichtbaar. Staat er ooit iets vertrouwelijks in een commit, ruim de geschiedenis dan op of start een schone repo.

## Op GitHub instellen
1. **About** (tandwiel rechtsboven op de repopagina):
   - Description: `Gemeenschappelijk voedselbos in de gemeente Stein (Zuid-Limburg): natuur, lokaal voedsel, educatie en ontmoeting.`
   - Website: `https://de-steinse-meent-six.vercel.app` (of later een eigen domein)
   - Topics: `voedselbos` `food-forest` `stein` `limburg` `commons` `biodiversiteit` `permacultuur` `leader` `community`
2. **Settings → General → Danger Zone → Change visibility → Public**
3. De website draait op Vercel (project `de-steinse-meent`, team GRØNN Studio). Zet daar bij Settings → Deployment Protection de Vercel Authentication uit om hem openbaar te maken.
4. **Settings → General → Features:** Issues aan, Discussions eventueel aan, Wiki uit.

## Na het openbaar maken
- [ ] Link naar site en repo in nieuwsbrief en sociale media
- [ ] Eigen domein overwegen (bijv. steinsemeent.nl)
