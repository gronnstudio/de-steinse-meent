# Wereld op Bruno's motor (8 dec 2026)

Basis: github.com/brunosimon/folio-2025 (MIT, (c) 2025 Bruno Simon; licentie meenemen).
Werkwijze: kloon folio-2025 naar `wereld/` (zonder resources/, static/sounds/musics, static/projects, static/lab),
zet deze map erin en draai `node scripts/meent/genereer.mjs`. Dat schrijft het Meent-terrein
(terrain.png: R pad, G gras, B waterdiepte; terrain.glb) en verplaatst bomen, struiken, bloemen,
bankjes, lantaarns, hekken, kratten en terugzetpunten naar het plan in `plan.mjs`.
Bruno's plekken (areas.glb), decor (scenery.glb) en speeltuin worden lege modellen.

Stand 8 dec: draait op /wereld/ met ons terrein, de Maas, bankjes, lantaarns en een rode tractor.

Opnieuw bouwen:
1. `git clone https://github.com/brunosimon/folio-2025 /tmp/werk/folio && cd /tmp/werk/folio && npm ci`
2. `cp -r /tmp/werk/folio/static wereld/static` en haal eruit: sounds, social, blackFriday, christmas, easter, career, timeMachine.
3. `ln -s /tmp/werk/folio/node_modules wereld/node_modules`
4. `wereld/.env`: `VITE_MUSIC=0`, `VITE_GAME_PUBLIC=` (leeg), `VITE_COMPRESSED=` (leeg).
5. In `wereld/`: `node scripts/meent/genereer.mjs && node scripts/meent/trekker.mjs`
   (genereer leegt bestanden: kopieer eerst de originelen opnieuw uit /tmp/werk/folio/static).
6. `npx vite build --outDir ../site/wereld --emptyOutDir`
7. In `site/wereld`: verwijder `*-compressed.glb`, `*.psd` en alle `*.ktx` BEHALVE `intro/*.ktx`
   (het introlabel laadt altijd ktx). Zet `LICENSE-folio-2025.md` erbij.

Nog te doen: eigen plekken met kaarten, Nederlandse introlabels, eventueel zijn CC0-muziek, link vanaf de hoofdsite.
