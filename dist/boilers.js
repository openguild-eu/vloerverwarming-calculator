/**
 * Cv-ketels met hun laagste en hoogste cv-vermogen (kW).
 * Bronnen: fabrikantbrochures en handleidingen (Intergas, Nefit Bosch, Remeha, Vaillant, ATAG).
 * `estimated: true` betekent dat de waarde afgeleid of niet volledig bevestigd is.
 */
export const BOILER_GROUPS = [
    {
        label: 'Intergas',
        boilers: [
            { id: 'ig-hre-2824', name: 'Kombi Kompakt HRE 28/24 A', brand: 'intergas', minKw: 6.9, maxKw: 23, percentScale: true, estimated: true },
            { id: 'ig-hre-3630', name: 'Kombi Kompakt HRE 36/30 A', brand: 'intergas', minKw: 7.0, maxKw: 26, percentScale: true, estimated: true },
            { id: 'ig-hre-3648', name: 'Kombi Kompakt HRE 36/48 A', brand: 'intergas', minKw: 7.5, maxKw: 40.9, percentScale: true, estimated: true },
            { id: 'ig-hr-22', name: 'Kombi Kompakt HR 22', brand: 'intergas', minKw: 6.3, maxKw: 21.4, percentScale: true },
            { id: 'ig-hr-28', name: 'Kombi Kompakt HR 28', brand: 'intergas', minKw: 8.5, maxKw: 28.1, percentScale: true },
            { id: 'ig-hr-2824', name: 'Kombi Kompakt HR 28/24', brand: 'intergas', minKw: 6.9, maxKw: 22.6, percentScale: true },
            { id: 'ig-hr-3630', name: 'Kombi Kompakt HR 36/30', brand: 'intergas', minKw: 7.0, maxKw: 26.2, percentScale: true },
        ],
    },
    {
        label: 'Nefit / Bosch',
        boilers: [
            { id: 'nf-tl2-25', name: 'TrendLine II HRC25/CW4', brand: 'nefit', minKw: 7.0, maxKw: 25 },
            { id: 'nf-tl2-30', name: 'TrendLine II HRC30/CW5', brand: 'nefit', minKw: 7.0, maxKw: 30 },
            { id: 'nf-nxt-24', name: 'ProLine NxT HRC24 (CW3 / CW4)', brand: 'nefit', minKw: 5.9, maxKw: 23, estimated: true },
        ],
    },
    {
        label: 'Remeha',
        boilers: [
            { id: 'rm-avanta-28c', name: 'Avanta Ace 28c', brand: 'remeha', minKw: 5.8, maxKw: 24 },
            { id: 'rm-avanta-35c', name: 'Avanta Ace 35c', brand: 'remeha', minKw: 7.0, maxKw: 30 },
            { id: 'rm-calenta-25', name: 'Calenta Ace 25ds / 28c', brand: 'remeha', minKw: 5.0, maxKw: 24.8 },
            { id: 'rm-calenta-35', name: 'Calenta Ace 35ds / 40c', brand: 'remeha', minKw: 7.0, maxKw: 34.5 },
            { id: 'rm-matic-30c', name: 'Calenta Ace-Matic 30c', brand: 'remeha', minKw: 3.0, maxKw: 25 },
            { id: 'rm-matic-35', name: 'Calenta Ace-Matic 35ds / 40c', brand: 'remeha', minKw: 3.9, maxKw: 35 },
        ],
    },
    {
        label: 'Vaillant',
        boilers: [
            { id: 'va-plus-20', name: 'ecoTEC plus 20/26', brand: 'vaillant', minKw: 3.0, maxKw: 19.7 },
            { id: 'va-plus-25', name: 'ecoTEC plus 25/32', brand: 'vaillant', minKw: 3.5, maxKw: 24.9 },
            { id: 'va-plus-30', name: 'ecoTEC plus 30/36', brand: 'vaillant', minKw: 4.0, maxKw: 29.5 },
            { id: 'va-plus-35', name: 'ecoTEC plus 35/40', brand: 'vaillant', minKw: 4.5, maxKw: 34.6 },
            { id: 'va-fit-25', name: 'ecoFIT pro VUW 25', brand: 'vaillant', minKw: 5.0, maxKw: 18.1 },
            { id: 'va-fit-30', name: 'ecoFIT pro VUW 30', brand: 'vaillant', minKw: 6.0, maxKw: 25 },
            { id: 'va-fit-35', name: 'ecoFIT pro VUW 35', brand: 'vaillant', minKw: 7.0, maxKw: 30 },
        ],
    },
    {
        label: 'ATAG',
        boilers: [
            { id: 'at-p20', name: 'P-Serie P20C / P20EC', brand: 'atag', minKw: 4.4, maxKw: 17.7 },
            { id: 'at-p27', name: 'P-Serie P27C / P27EC', brand: 'atag', minKw: 4.4, maxKw: 22.1 },
            { id: 'at-p35', name: 'P-Serie P35C / P35EC', brand: 'atag', minKw: 6.1, maxKw: 28.3 },
            { id: 'at-i28', name: 'i-Serie i28C / i28EC (waarden bij 50/30 °C)', brand: 'atag', minKw: 4.9, maxKw: 24.3, estimated: true },
            { id: 'at-i36', name: 'i-Serie i36C / i36EC / i32S (waarden bij 50/30 °C)', brand: 'atag', minKw: 6.7, maxKw: 31.1, estimated: true },
        ],
    },
    {
        label: 'Anders',
        boilers: [
            { id: 'other', name: 'Mijn ketel staat er niet bij (zelf invullen)', brand: 'overig', minKw: 5, maxKw: 25, manual: true },
        ],
    },
];
export const DEFAULT_BOILER_ID = 'ig-hre-3630';
const BY_ID = new Map(BOILER_GROUPS.flatMap((g) => g.boilers).map((b) => [b.id, b]));
export function findBoiler(id) {
    const found = BY_ID.get(id) ?? BY_ID.get(DEFAULT_BOILER_ID);
    if (!found)
        throw new Error('Ketellijst is leeg');
    return found;
}
export function allBoilers() {
    return [...BY_ID.values()];
}
/** Parameterletters op de Intergas Kombi Kompakt. */
export const INTERGAS_PARAMS = {
    maxPower: '3',
    maxPump: '3.',
    afterRun: '8',
    minPower: 'c',
    minPump: 'c.',
};
//# sourceMappingURL=boilers.js.map