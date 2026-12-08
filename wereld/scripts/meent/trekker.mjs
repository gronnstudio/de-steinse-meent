// Maakt de rode tractor van De Steinse Meent als vehicle/default.glb.
// De namen (chassis, bodyPainted, wheelContainer, ...) zijn wat Bruno's motor zoekt.
// Voorkant = +x, links/rechts = z, zoals zijn auto.
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../static')
const doc = new Document(), buf = doc.createBuffer()

const materialen = {}
const mat = (naam, kleur) => materialen[naam] ??= doc.createMaterial(naam).setBaseColorFactor([...kleur, 1]).setRoughnessFactor(1)
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)

// geometrie: lijsten van [positie, normaal, uv] die we per mesh samenvoegen
function blok(lijst, cx, cy, cz, sx, sy, sz)
{
    const h = [sx / 2, sy / 2, sz / 2]
    const vlakken = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]
    for(const [as, teken] of vlakken)
    {
        const a = (as + 1) % 3, b = (as + 2) % 3, hoeken = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
        const pts = hoeken.map(([u, v]) => { const p = [0, 0, 0]; p[as] = h[as] * teken; p[a] = h[a] * u; p[b] = h[b] * v; return [p[0] + cx, p[1] + cy, p[2] + cz] })
        const n = [0, 0, 0]; n[as] = teken
        const uv = [[0, 0], [1, 0], [1, 1], [0, 1]]
        const volg = teken > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
        for(const i of volg) lijst.push([pts[i], n, uv[i]])
    }
}
function cilinderZ(lijst, cx, cy, cz, r, breedte, n = 16)
{
    const z0 = cz - breedte / 2, z1 = cz + breedte / 2
    for(let i = 0; i < n; i++)
    {
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2
        const p = (a, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]
        const nm = (a) => [Math.cos(a), Math.sin(a), 0]
        // mantel
        lijst.push([p(a0, z0), nm(a0), [0, 0]], [p(a1, z1), nm(a1), [1, 1]], [p(a1, z0), nm(a1), [1, 0]])
        lijst.push([p(a0, z0), nm(a0), [0, 0]], [p(a0, z1), nm(a0), [0, 1]], [p(a1, z1), nm(a1), [1, 1]])
        // zijkanten
        lijst.push([[cx, cy, z1], [0, 0, 1], [0.5, 0.5]], [p(a0, z1), [0, 0, 1], [0, 0]], [p(a1, z1), [0, 0, 1], [1, 0]])
        lijst.push([[cx, cy, z0], [0, 0, -1], [0.5, 0.5]], [p(a1, z0), [0, 0, -1], [1, 0]], [p(a0, z0), [0, 0, -1], [0, 0]])
    }
}
function cilinderY(lijst, cx, cy, cz, r, hoogte, n = 10)
{
    for(let i = 0; i < n; i++)
    {
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2
        const p = (a, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], nm = (a) => [Math.cos(a), 0, Math.sin(a)]
        lijst.push([p(a0, cy), nm(a0), [0, 0]], [p(a1, cy), nm(a1), [1, 0]], [p(a1, cy + hoogte), nm(a1), [1, 1]])
        lijst.push([p(a0, cy), nm(a0), [0, 0]], [p(a1, cy + hoogte), nm(a1), [1, 1]], [p(a0, cy + hoogte), nm(a0), [0, 1]])
    }
}
function mesh(naam, materiaal, lijst)
{
    const pos = new Float32Array(lijst.flatMap((v) => v[0])), nor = new Float32Array(lijst.flatMap((v) => v[1])), uv = new Float32Array(lijst.flatMap((v) => v[2]))
    const prim = doc.createPrimitive().setMaterial(materiaal)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf))
        .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(buf))
    return doc.createNode(naam).setMesh(doc.createMesh(naam).addPrimitive(prim))
}

// ---------- romp ----------
const lak = []                              // rood: motorkap, spatborden, dak
blok(lak, 0.75, 0.1, 0, 1.1, 0.55, 0.8)     // motorkap
blok(lak, -0.85, 0.32, 0.72, 0.95, 0.1, 0.32) // spatbord links
blok(lak, -0.85, 0.32, -0.72, 0.95, 0.1, 0.32) // spatbord rechts
blok(lak, -0.7, 1.32, 0, 1.15, 0.08, 1.3)   // dak
const donker = []                           // antraciet: chassis, stoel, palen, uitlaat, grille
blok(donker, 0.05, -0.28, 0, 2.5, 0.22, 0.9)
blok(donker, -0.85, 0.08, 0, 0.9, 0.12, 1.1) // vloer cabine
blok(donker, -0.95, 0.35, 0, 0.45, 0.45, 0.55) // stoel
for(const [x, z] of [[-0.2, 0.58], [-0.2, -0.58], [-1.2, 0.58], [-1.2, -0.58]]) blok(donker, x, 0.7, z, 0.06, 1.2, 0.06)
cilinderY(donker, 0.95, 0.35, 0.25, 0.05, 0.75)
blok(donker, 1.31, 0.05, 0, 0.04, 0.4, 0.6)  // grille
const lampen = []; blok(lampen, 1.33, 0.28, 0.3, 0.04, 0.12, 0.16); blok(lampen, 1.33, 0.28, -0.3, 0.04, 0.12, 0.16)
const achter = []; blok(achter, -1.3, 0.3, 0.45, 0.04, 0.1, 0.12); blok(achter, -1.3, 0.3, -0.45, 0.04, 0.1, 0.12)
const knipL = []; blok(knipL, 1.0, 0.4, 0.42, 0.1, 0.08, 0.06)
const knipR = []; blok(knipR, 1.0, 0.4, -0.42, 0.1, 0.08, 0.06)
const zwaai = []; blok(zwaai, -0.7, 1.43, 0, 0.14, 0.14, 0.14) // oranje zwaailicht

const chassis = doc.createNode('chassis').setTranslation([0, 0.9, 0])
chassis.addChild(mesh('bodyPainted', mat('redGradient', hex('#c8402a')), lak))
chassis.addChild(mesh('common', mat('trekkerDonker', hex('#2a2626')), donker))
chassis.addChild(mesh('headlights', mat('emissiveWhiteRadialGradient', [1, 1, 1]), lampen))
chassis.addChild(mesh('stopLights', mat('emissiveOrangeRadialGradient', [1, 0.4, 0]), achter))
chassis.addChild(mesh('backLights', mat('emissiveOrangeRadialGradient', [1, 0.4, 0]), structuredClone(achter)))
chassis.addChild(mesh('blinkerLeft', mat('emissiveOrangeRadialGradient', [1, 0.4, 0]), knipL))
chassis.addChild(mesh('blinkerRight', mat('emissiveOrangeRadialGradient', [1, 0.4, 0]), knipR))
chassis.addChild(mesh('energy', mat('emissiveOrangeRadialGradient', [1, 0.4, 0]), zwaai))

// ---------- wiel: band met noppen, gele velg ----------
const band = []; cilinderZ(band, 0, 0, 0, 0.4, 0.3, 18)
for(let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blok(band, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, 0.09, 0.09, 0.3) }
const velg = []; cilinderZ(velg, 0, 0, 0, 0.22, 0.32, 12)
const vering = []; blok(vering, 0, 0.24, 0, 0.06, 0.48, 0.06)
const cyl = doc.createNode('wheelCylinder')
cyl.addChild(mesh('wheel', mat('trekkerBand', hex('#1f1c1b')), band))
cyl.addChild(mesh('velg', mat('trekkerVelg', hex('#f2c230')), velg))
const wiel = doc.createNode('wheelContainer').setTranslation([0.9, -0.42, -0.75])
wiel.addChild(cyl)
wiel.addChild(mesh('wheelSuspension', mat('trekkerDonker', hex('#2a2626')), vering))

// de motor tilt bij boost drie 'cellen' op; de tractor heeft ze leeg
for(const c of ['cell1', 'cell2', 'cell3']) chassis.addChild(doc.createNode(c))
doc.createScene('Scene').addChild(chassis).addChild(wiel)
const io = new NodeIO()
await io.write(path.join(ROOT, 'vehicle/default.glb'), doc)
console.log('tractor geschreven')
