// Het plan van De Steinse Meent, getekend op schaal 15 (zoals op de huidige site).
// S zet het om naar meters in Bruno's wereld van 192 x 192 m.
export const S = 4.6

export const PLAN = {
    eiland: 15.5, // straal van het land; daarbuiten ligt de Maas
    padBreedte: 3.2, // meter
    paden: [
        [[-15.6, 4.6], [-11, 3.6], [-7.5, 1], [-3, -0.5], [1, 0.6], [4.5, -1.8], [8, -3], [11.5, -1.5], [15.2, -3.6]],
        [[1, 0.6], [0.2, 4], [0.9, 8], [3, 11.4], [5.2, 14.4]],
        [[-3, -0.5], [-2.2, -4], [-0.6, -7.5], [1.4, -10.2]],
    ],
    plekken: {
        entree: { x: -12.2, z: 6.2, r: 0.8, vlak: true },
        leer: { x: -6, z: -4.6, r: 0.8, vlak: true },
        amfi: { x: -2.8, z: 5.6, r: 0.6, vlak: true },
        kas: { x: 8.2, z: -7.2, r: 0.6, vlak: true },
        moes: { x: 4.4, z: -7.4, r: 0.7, vlak: true },
        bijen: { x: 10.2, z: 3.4, r: 0.5, vlak: true },
        compost: { x: 1.8, z: -11, r: 0.5, vlak: true },
        speel: { x: -8.8, z: 9.6, r: 0.7, vlak: true },
        picknick: { x: -11, z: -2.4, r: 0.6, vlak: true },
        boomgaard: { x: -4.6, z: -10.6, r: 2.0 },
        poel: { x: 4.2, z: 4.4, r: 1.6 },
    },
    aantal: { bomen: 70, berken: 24, struiken: 140, bloemen: 110 },
}
