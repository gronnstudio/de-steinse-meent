// Bouwt de wereld van De Steinse Meent in de bestanden die Bruno's motor inleest:
// het terrein (een afbeelding + een hoogtemodel) en de "references": waar bomen, struiken,
// bloemen, bankjes, lantaarns en hekken staan. De modellen zelf blijven zoals ze zijn;
// alleen hun plekken veranderen. Draai met: node scripts/meent/genereer.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { Document, NodeIO } from '@gltf-transform/core'
import { PLAN, S } from './plan.mjs'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../static')
const SIZE = 192, HALF = SIZE / 2

// ---------- hulpjes ----------
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
function catmull(punten, n)
{
    const uit = []
    for(let i = 0; i < punten.length - 1; i++)
    {
        const p0 = punten[Math.max(0, i - 1)], p1 = punten[i], p2 = punten[i + 1], p3 = punten[Math.min(punten.length - 1, i + 2)]
        for(let k = 0; k < n; k++)
        {
            const t = k / n, t2 = t * t, t3 = t2 * t
            const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
            uit.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]) })
        }
    }
    const l = punten[punten.length - 1]; uit.push({ x: l[0], z: l[1] })
    return uit
}

// ---------- het plan in meters ----------
const paden = PLAN.paden.map((p) => catmull(p.map(([x, z]) => [x * S, z * S]), 24))
const padPunten = paden.flat()
const plekken = Object.entries(PLAN.plekken).map(([id, P]) => ({ id, ...P, x: P.x * S, z: P.z * S, r: P.r * S }))
const poel = plekken.find((P) => P.id === 'poel')
const EILAND = PLAN.eiland * S // straal van het land; daarbuiten de Maas
const padAfst = (x, z) => { let m = 1e9; for(const p of padPunten) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if(d < m) m = d } return Math.sqrt(m) }
const randRuis = (x, z) => 0.06 * Math.sin(Math.atan2(z, x) * 5 + 1) + 0.04 * Math.sin(Math.atan2(z, x) * 11)
const landRand = (x, z) => EILAND * (1 + randRuis(x, z)) - Math.hypot(x, z) // > 0 = land

// ---------- terrein: R = pad (tegels), G = gras, B = waterdiepte ----------
const N = 512, px = Buffer.alloc(N * N * 4), cache = new Float32Array(N * N * 3)
for(let j = 0; j < N; j++) for(let i = 0; i < N; i++)
{
    const x = (i + 0.5) / N * SIZE - HALF, z = (j + 0.5) / N * SIZE - HALF
    const rand = landRand(x, z)
    const dp = padAfst(x, z)
    let pad = 1 - smooth((dp - PLAN.padBreedte * 0.5) / 1.2)
    for(const P of plekken) if(P.vlak) pad = Math.max(pad, 1 - smooth((Math.hypot(P.x - x, P.z - z) - P.r) / 1.5))
    let water = 1 - smooth(rand / 6) // de Maas rondom
    const dPoel = Math.hypot(poel.x - x, poel.z - z)
    water = Math.max(water, 1 - smooth((dPoel - poel.r * 0.6) / (poel.r * 0.5)))
    pad *= 1 - smooth(water * 3)
    const gras = (1 - smooth(pad * 1.6)) * (1 - smooth(water * 2.5)) * (0.75 + 0.25 * Math.sin(x * 0.13) * Math.cos(z * 0.11) > 0.55 ? 1 : 0.85)
    const k = (j * N + i) * 4
    px[k] = Math.round(clamp(pad) * 255); px[k + 1] = Math.round(clamp(gras) * 255); px[k + 2] = Math.round(clamp(water) * 255); px[k + 3] = 255
    cache.set([pad, gras, water], (j * N + i) * 3)
}
await sharp(px, { raw: { width: N, height: N, channels: 4 } }).png().toFile(path.join(ROOT, 'terrain/terrain.png'))
const monster = (x, z, c) => { const i = clamp(Math.floor((x + HALF) / SIZE * N), 0, N - 1), j = clamp(Math.floor((z + HALF) / SIZE * N), 0, N - 1); return cache[(j * N + i) * 3 + c] }
export const opLand = (x, z, m = 0) => landRand(x, z) > m && Math.hypot(poel.x - x, poel.z - z) > poel.r + m

// ---------- terrein-model: 129 x 129 punten, hoogte = -1,5 x waterdiepte ----------
const io = new NodeIO()
{
    const doc = new Document(), buf = doc.createBuffer(), G = 129
    const pos = new Float32Array(G * G * 3), idx = new Uint32Array((G - 1) * (G - 1) * 6)
    for(let j = 0; j < G; j++) for(let i = 0; i < G; i++)
    {
        const x = i / (G - 1) * SIZE - HALF, z = j / (G - 1) * SIZE - HALF
        pos.set([x, -1.5 * monster(x, z, 2), z], (j * G + i) * 3)
    }
    let q = 0
    for(let j = 0; j < G - 1; j++) for(let i = 0; i < G - 1; i++) { const a = j * G + i, b = a + 1, c = a + G, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6 }
    const prim = doc.createPrimitive()
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buf))
    const node = doc.createNode('terrain').setMesh(doc.createMesh('terrain').addPrimitive(prim))
    doc.createScene('Scene').addChild(node)
    await io.write(path.join(ROOT, 'terrain/terrain.glb'), doc)
}

// ---------- lege modellen: Bruno's plekken, decor en speeltuin gaan eruit ----------
for(const f of ['areas/areas.glb', 'scenery/scenery.glb', 'playground/playgroundVisual.glb', 'playground/playgroundPhysical.glb'])
{
    const doc = new Document(); doc.createBuffer(); doc.createScene('Scene')
    await io.write(path.join(ROOT, f), doc)
}

// ---------- references verplaatsen: we kopiëren het eerste object en zetten het op onze plekken ----------
function leesGlb(f) { const b = fs.readFileSync(f), l = b.readUInt32LE(12); return { json: JSON.parse(b.slice(20, 20 + l).toString()), rest: b.slice(20 + l) } }
function schrijfGlb(f, { json, rest })
{
    let s = Buffer.from(JSON.stringify(json)); const pad = (4 - (s.length % 4)) % 4; s = Buffer.concat([s, Buffer.alloc(pad, 0x20)])
    const kop = Buffer.alloc(20); kop.write('glTF', 0); kop.writeUInt32LE(2, 4); kop.writeUInt32LE(20 + s.length + rest.length, 8); kop.writeUInt32LE(s.length, 12); kop.write('JSON', 16)
    fs.writeFileSync(f, Buffer.concat([kop, s, rest]))
}
const quatY = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)]
// plekken = [{ x, z, y, ry, s, naam }]; welk = index van het voorbeeld in de scene (standaard 0)
function herplaats(bestand, plekken2, welk = 0)
{
    const f = path.join(ROOT, bestand), glb = leesGlb(f), j = glb.json
    const sc = j.scenes[0], voorbeeld = j.nodes[sc.nodes[welk]]
    const kloon = (ni) => { const n = structuredClone(j.nodes[ni]); if(n.children) n.children = n.children.map(kloon); j.nodes.push(n); return j.nodes.length - 1 }
    const vy = voorbeeld.translation ? voorbeeld.translation[1] : 0
    const nieuw = plekken2.map((p, k) =>
    {
        const ni = kloon(sc.nodes[welk]), n = j.nodes[ni]
        n.translation = [p.x, p.y ?? vy, p.z]
        if(p.ry !== undefined) n.rotation = quatY(p.ry)
        if(p.s !== undefined) n.scale = [p.s, p.s, p.s]
        if(p.naam) n.name = p.naam
        else n.name = (voorbeeld.name || 'ref').replace(/[0-9.]+$/, '') + (k ? '.' + String(k).padStart(3, '0') : '')
        return ni
    })
    sc.nodes = nieuw
    schrijfGlb(f, glb)
    for(const v of ['-compressed']) { const fc = f.replace('.glb', v + '.glb'); if(fs.existsSync(fc)) fs.rmSync(fc) }
    return nieuw.length
}

// verspreid: n punten waar test(x, z) waar is, met minimale afstand
function verspreid(n, test, afstand, poging = 20000)
{
    const uit = []
    for(let i = 0; i < poging && uit.length < n; i++)
    {
        const x = (rnd() * 2 - 1) * EILAND, z = (rnd() * 2 - 1) * EILAND
        if(!test(x, z)) continue
        if(uit.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < afstand * afstand)) continue
        uit.push({ x, z, ry: rnd() * 6.28 })
    }
    return uit
}
const vrij = (x, z, m) => opLand(x, z, m) && padAfst(x, z) > PLAN.padBreedte * 0.5 + m && plekken.every((P) => Math.hypot(P.x - x, P.z - z) > P.r + m)
const bijPlek = (id) => plekken.find((P) => P.id === id)

// voedselbos: veel fruit- en notenbomen (eik-model), bloesem (kers-model) in de boomgaard, berken langs de Maas
const boomgaard = bijPlek('boomgaard'), bomen = [], bloesem = []
for(let a = -2; a <= 2; a++) for(let b = -2; b <= 2; b++) bloesem.push({ x: boomgaard.x + a * 4.2, z: boomgaard.z + b * 4.2, ry: rnd() * 6.28, s: 0.7 + rnd() * 0.15 })
bomen.push(...verspreid(PLAN.aantal.bomen, (x, z) => vrij(x, z, 3) && Math.hypot(x, z) < EILAND - 10, 7).map((p) => ({ ...p, s: 0.75 + rnd() * 0.4 })))
const berken = verspreid(PLAN.aantal.berken, (x, z) => opLand(x, z, 2) && landRand(x, z) < 12 && vrij(x, z, 2), 6).map((p) => ({ ...p, s: 0.8 + rnd() * 0.3 }))
console.log('eiken', herplaats('oakTrees/oakTreesReferences.glb', bomen))
console.log('kersen', herplaats('cherryTrees/cherryTreesReferences.glb', bloesem))
console.log('berken', herplaats('birchTrees/birchTreesReferences.glb', berken))

// struiken (bessen) en bloemen
const struiken = verspreid(PLAN.aantal.struiken, (x, z) => vrij(x, z, 1.2), 3.2).map((p) => ({ ...p, y: 1.2, s: 0.8 + rnd() * 0.6 }))
console.log('struiken', herplaats('bushes/bushesReferences.glb', struiken))
const bloemen = verspreid(PLAN.aantal.bloemen, (x, z) => vrij(x, z, 0.6) && padAfst(x, z) < 9, 3.5).map((p) => ({ ...p, y: 0.38, s: 2.2 + rnd() * 1.4 }))
console.log('bloemen', herplaats('flowers/flowersReferences.glb', bloemen))

// bankjes bij de picknickplek en het amfitheater, lantaarns langs het hoofdpad, hek om de kweekbedden
const bankjes = []
for(const id of ['picknick', 'amfi', 'entree', 'speel'])
{
    const P = bijPlek(id)
    for(let k = 0; k < 3; k++) { const a = k / 3 * 6.28 + 0.4; bankjes.push({ x: P.x + Math.cos(a) * (P.r + 1.5), z: P.z + Math.sin(a) * (P.r + 1.5), ry: -a + Math.PI / 2 }) }
}
console.log('bankjes', herplaats('benches/benches.glb', bankjes))
const hoofd = paden[0], lantaarns = []
for(let k = 12; k < hoofd.length - 6; k += 14) { const a = hoofd[k], b = hoofd[k + 1], r = Math.atan2(b.x - a.x, b.z - a.z), kant = (k / 14) % 2 ? 1 : -1; lantaarns.push({ x: a.x + Math.cos(r) * (PLAN.padBreedte * 0.5 + 1.2) * kant, z: a.z - Math.sin(r) * (PLAN.padBreedte * 0.5 + 1.2) * kant }) }
console.log('lantaarns', herplaats('lanterns/lanterns.glb', lantaarns))
const moes = bijPlek('moes'), hek = []
for(let k = 0; k < 12; k++) { const a = k / 12 * 6.28; hek.push({ x: moes.x + Math.cos(a) * (moes.r + 1.2), z: moes.z + Math.sin(a) * (moes.r + 1.2), ry: -a }) }
console.log('hek', herplaats('fences/fences.glb', hek))
// een stapel stenen bij de compost (om omver te rijden)
const comp = bijPlek('compost'), stenen = []
for(let l = 0; l < 3; l++) for(let k = 0; k < 4 - l; k++) stenen.push({ x: comp.x + comp.r + 2 + k * 0.8 + l * 0.4, z: comp.z, y: 0.375 + l * 0.75, ry: 0 })
console.log('stenen', herplaats('bricks/bricks.glb', stenen))
// straatlantaarns langs het pad naar het noorden
const noord = paden[1], palen = []
for(let k = 8; k < noord.length - 4; k += 16) { const a = noord[k], c = noord[k + 1], r = Math.atan2(c.x - a.x, c.z - a.z); palen.push({ x: a.x + Math.cos(r) * (PLAN.padBreedte * 0.5 + 1), z: a.z - Math.sin(r) * (PLAN.padBreedte * 0.5 + 1) }) }
console.log('palen', herplaats('poleLights/poleLights.glb', palen))
// kratten (fruit) bij de oogstplekken
const kratten = []
for(const id of ['moes', 'kas', 'boomgaard']) { const P = bijPlek(id); for(let k = 0; k < 3; k++) kratten.push({ x: P.x + P.r + 1.5 + k * 1.1, z: P.z - P.r - 1, y: 0.53, ry: rnd() }) }
console.log('kratten', herplaats('explosiveCrates/explosiveCrates.glb', kratten))
// tornado-route: een ring over de Maas
const ring = []; for(let k = 0; k < 17; k++) { const a = k / 17 * 6.28; ring.push({ x: Math.cos(a) * (EILAND + 8), z: Math.sin(a) * (EILAND + 8), y: 3.27 }) }
console.log('tornado', herplaats('tornado/tornadoPathReferences.glb', ring))
// terugzetpunten: de entree is het begin (Bruno noemt dat "landing"), daarna elke plek
const spawn = [{ ...bijPlek('entree'), naam: 'respawnLanding' }, ...plekken.filter((P) => P.id !== 'poel').map((P) => ({ x: P.x + P.r + 2, z: P.z, naam: 'respawn' + P.id[0].toUpperCase() + P.id.slice(1) }))]
console.log('spawns', herplaats('respawns/respawnsReferences.glb', spawn.map((p) => ({ x: p.x, z: p.z, y: 0.5, ry: 0, naam: p.naam }))))
