# Wereld op Bruno's motor (gepauzeerd, 7 dec 2026)

Basis: github.com/brunosimon/folio-2025 (MIT, (c) 2025 Bruno Simon; licentie meenemen).
Werkwijze: kloon folio-2025 naar `wereld/` (zonder resources/, static/sounds/musics, static/projects, static/lab),
zet deze map erin en draai `node scripts/meent/genereer.mjs`. Dat schrijft het Meent-terrein
(terrain.png: R pad, G gras, B waterdiepte; terrain.glb) en verplaatst bomen, struiken, bloemen,
bankjes, lantaarns, hekken, kratten en terugzetpunten naar het plan in `plan.mjs`.
Bruno's plekken (areas.glb), decor (scenery.glb) en speeltuin worden lege modellen.

Stand bij pauze: de motor bouwt en draait. Volgende fout: Bricks verwacht minstens één steen
(niet leeg maken maar weglaten in World.js). Daarna: tractor als voertuig, eigen plekken, eigen teksten.
