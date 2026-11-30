import { INTERGAS_PARAMS } from './boilers.js';
/** Grove schatting van de warmtevraag per m² verwarmd oppervlak. */
const WATT_PER_M2 = { goed: 40, gemiddeld: 60, matig: 90 };
/** Aanvoertemperatuur vloer (°C) bij tegels, per isolatieklasse. */
const BASE_SUPPLY = { goed: 35, gemiddeld: 40, matig: 45 };
/** Voetpunt van de stooklijn (°C). */
const CURVE_FOOT = { goed: 20, gemiddeld: 22, matig: 25 };
/** Extra aanvoer (°C) vanwege de warmteweerstand van de vloerafwerking. */
const FLOOR_EXTRA = { tegel: 0, pvc: 1, hout: 2, tapijt: 4 };
const nf = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });
export const fmt = (n) => nf.format(n);
/** Warmtevraag en aanvoertemperatuur voor de vloer. */
export function estimate(i) {
    const wpm2 = WATT_PER_M2[i.insulation];
    const lossKw = i.lossKw > 0 ? i.lossKw : (i.area * wpm2) / 1000;
    const lossNote = i.lossKw > 0 ? 'jouw berekening' : `schatting, ${wpm2} W/m²`;
    const raw = BASE_SUPPLY[i.insulation] + FLOOR_EXTRA[i.floor];
    const supplyC = Math.round(Math.min(55, Math.max(30, raw)));
    return {
        lossKw,
        lossNote,
        supplyC,
        maxSupplyC: Math.min(55, supplyC + 3),
        footC: CURVE_FOOT[i.insulation],
    };
}
/** Berekent alle instellingen. Pure functie: geen DOM, geen nevenwerking. */
export function calculate(i, boiler) {
    const minKw = boiler.manual ? i.manualMinKw : boiler.minKw;
    const maxKw = boiler.manual ? i.manualMaxKw : boiler.maxKw;
    const isIntergas = boiler.brand === 'intergas';
    const hasBoiler = i.source !== 'wp';
    const hasHeatPump = i.source !== 'cv';
    const mixing = i.system === 'beide' ? 'gemengd' : i.mixing;
    const { lossKw, lossNote, supplyC: D, maxSupplyC, footC } = estimate(i);
    const floorMaxKw = i.area * 0.1; // vloer geeft ca. 100 W/m² af
    const rows = [];
    const notes = [];
    const tiles = [];
    const group = (title) => void rows.push({ kind: 'group', title });
    const setting = (name, value, why, param = '') => void rows.push({ kind: 'setting', name, value, why, ...(param ? { param } : {}) });
    const note = (level, text) => void notes.push({ level, text });
    // Vermogen van de ketel
    let setKw = 0;
    let pct = 0;
    let powerText = '';
    let cycling = false;
    if (hasBoiler) {
        setKw = Math.max(minKw, Math.min(maxKw, lossKw * 1.2));
        setKw = Math.min(maxKw, Math.ceil(setKw * 2) / 2);
        cycling = minKw >= lossKw * 0.9;
        if (isIntergas) {
            const refKw = minKw / 0.25; // bij Intergas is 25% ongeveer het minimum
            pct = Math.min(100, Math.max(25, Math.ceil((setKw / refKw) * 100)));
            powerText = `${pct}% (ca. ${fmt((pct / 100) * refKw)} kW)`;
        }
        else {
            powerText = `${fmt(setKw)} kW`;
        }
    }
    // Debiet
    const flow = (lossKw * 860) / 5; // l/h bij 5 K verschil
    const flowPerGroup = flow / i.groups;
    const m2PerGroup = i.area / i.groups;
    tiles.push({ label: 'Aanvoer vloer', value: `${D} °C`, sub: 'op de koudste dag' });
    if (hasBoiler) {
        tiles.push({
            label: 'Max. cv-vermogen',
            value: isIntergas ? `${pct}%` : `${fmt(setKw)} kW`,
            sub: `ketel kan ${fmt(minKw)} tot ${fmt(maxKw)} kW`,
        });
    }
    tiles.push({ label: 'Warmtevraag', value: `${fmt(lossKw)} kW`, sub: lossNote });
    if (hasHeatPump) {
        group(i.source === 'wp' ? 'Warmtepomp' : 'Warmtepomp (hybride)');
        setting('Stooklijn eindpunt', `${D} °C`, 'Aanvoer op de koudste dag. Fabrikanten adviseren 35 °C (nieuwbouw) tot 45 °C (oudbouw) bij vloerverwarming.');
        setting('Stooklijn voetpunt', `${footC} °C`, 'Aanvoer bij ongeveer 20 °C buiten.');
        setting('Max. aanvoertemperatuur', `${maxSupplyC} °C`, 'Begrenst de aanvoer, zodat de vloer nooit te heet wordt.');
    }
    if (hasBoiler) {
        group(i.source === 'hybride' ? 'Cv-ketel (bijverwarming)' : 'Cv-ketel');
        if (i.source === 'hybride') {
            setting('Max. aanvoer ketel', `${D} °C`, 'Begrens de ketel op het eindpunt van de stooklijn.');
        }
        else if (mixing === 'direct') {
            if (i.outdoorSensor) {
                setting('Stooklijn eindpunt', `${D} °C`, 'Weersafhankelijk: aanvoer op de koudste dag.');
                setting('Stooklijn voetpunt', `${footC} °C`, 'Aanvoer bij ongeveer 20 °C buiten.');
                setting('Max. aanvoertemperatuur', `${maxSupplyC} °C`, 'Bovengrens voor de ketel.');
            }
            else {
                setting('Aanvoertemperatuur cv', `${D} °C`, 'Lage temperatuur voor vloerverwarming. Voor radiatoren staat dit vaak op 75 °C.');
            }
        }
        else {
            setting('Aanvoertemperatuur ketel', `${i.system === 'beide' ? 70 : 65} °C`, 'Met mengklep draait de ketel warmer. De mengklep zorgt voor de lage vloertemperatuur.');
        }
        setting('Maximaal cv-vermogen', powerText, `Warmtevraag plus 20% reserve${setKw <= minKw ? ', maar niet lager dan de ketel kan' : ''}.`, isIntergas ? INTERGAS_PARAMS.maxPower : '');
        setting('Minimaal cv-vermogen', isIntergas ? `25% (ca. ${fmt(minKw)} kW)` : `laagste stand (${fmt(minKw)} kW)`, 'Laat de ketel zo ver mogelijk terugmoduleren.', isIntergas ? INTERGAS_PARAMS.minPower : '');
        if (mixing === 'direct' && i.source === 'cv') {
            setting('Max. pompsnelheid', '100%', 'Bij lage-temperatuurverwarming zonder mengklep staat de pomp op 100%.', isIntergas ? INTERGAS_PARAMS.maxPump : '');
            setting('Min. pompsnelheid', '100%', 'Hou de stroming constant, zodat de warmte altijd weg kan.', isIntergas ? INTERGAS_PARAMS.minPump : '');
        }
        else {
            setting('Max. pompsnelheid', '50%', 'Startwaarde met mengklep. Verlaag stapsgewijs als de ketel te lang wacht, verhoog bij koude kamers.', isIntergas ? INTERGAS_PARAMS.maxPump : '');
            setting('Min. pompsnelheid', '30%', 'Startwaarde. Verhoog als de ketel steeds op stand 1 blijft staan.', isIntergas ? INTERGAS_PARAMS.minPump : '');
        }
        setting('Nalooptijd pomp', '3 minuten', 'Zo kan de laatste warmte nog naar de vloer.', isIntergas ? INTERGAS_PARAMS.afterRun : '');
        if (cycling) {
            setting('Brander-wachttijd', '3 tot 5 minuten', 'Alleen als de ketel steeds aan en uit slaat. Een te lange standaardwachttijd laat de vloer afkoelen.');
        }
    }
    if (mixing === 'gemengd') {
        group('Verdeler met mengklep');
        setting('Aanvoer na mengklep', `${D} °C`, 'Dit is de temperatuur die de vloer echt krijgt.');
    }
    group('Verdeler');
    setting('Totaal debiet', `${Math.round(flow / 10) * 10} l/h`, `Bij 5 K verschil tussen aanvoer en retour (${fmt(lossKw)} kW).`);
    setting('Per groep', `≈ ${Math.round(flowPerGroup / 10) * 10} l/h`, `${i.groups} groepen van gemiddeld ${fmt(m2PerGroup)} m². Stel af met de flowmeters op de verdeler.`);
    // Meldingen
    if (i.system === 'beide' && i.mixing === 'direct') {
        note('bad', 'Radiatoren (70 tot 75 °C) en vloerverwarming mogen niet op dezelfde aanvoer zonder mengklep. Laat een mengklep of aparte pompgroep plaatsen. De waarden hierboven gaan uit van een mengklep.');
    }
    if (hasBoiler) {
        if (cycling) {
            note('warn', `Je ketel kan niet lager dan ${fmt(minKw)} kW, en je vloerverwarming vraagt naar schatting ${fmt(lossKw)} kW. Dan krijgt de ketel zijn warmte niet kwijt: hij slaat aan en uit en meldt vaak code 1. Zet maximaal én minimaal vermogen op de laagste stand. Help dat niet genoeg, kies dan een buffervat of een kleinere ketel.`);
            note('info', `Laat in de koude maanden zoveel mogelijk groepen tegelijk open staan. Met alle ${i.groups} groepen open heeft de ketel de meeste afname.`);
        }
        else if (minKw > lossKw * 0.5) {
            note('info', `De ketel zit dicht bij zijn laagste vermogen (${fmt(minKw)} kW) vergeleken met de warmtevraag (${fmt(lossKw)} kW). Houd in de gaten of hij vaak aan en uit slaat.`);
        }
        else {
            note('ok', 'De ketel kan ver genoeg terugmoduleren voor deze vloerverwarming.');
        }
        if (cycling && i.buffer) {
            note('info', 'Een buffervat vangt het overschot op. Controleer of de ketel er niet te kort achter elkaar op draait.');
        }
        if (boiler.estimated && !boiler.manual) {
            note('info', 'De ketelgegevens voor dit model zijn indicatief. Controleer het laagste en hoogste vermogen in je handleiding, onder "technische gegevens".');
        }
        if (boiler.manual) {
            note('info', 'Je hebt de ketelgegevens zelf ingevuld. Gebruik de waarden bij 80/60 °C voor het cv-vermogen.');
        }
    }
    if (floorMaxKw < lossKw) {
        note('warn', `De vloer kan naar schatting maximaal ${fmt(floorMaxKw)} kW afgeven (100 W per m²), minder dan de warmtevraag van ${fmt(lossKw)} kW. Op de koudste dagen blijft het dan koel. Een hogere aanvoer of extra radiatoren helpen.`);
    }
    if (i.source === 'cv' && !i.outdoorSensor && mixing === 'direct') {
        note('info', 'Zonder buitenvoeler draait de ketel het hele jaar op dezelfde aanvoer. Een buitenvoeler met stooklijn is zuiniger.');
    }
    if (i.source === 'hybride') {
        note('info', 'Bij een hybride opstelling zonder buffervat moet er minimaal wat afname blijven. Nefit noemt minstens 22 m² vloerverwarming of vier radiatoren die altijd openstaan.');
    }
    if (i.thermostat === 'aanuit') {
        note('info', 'Een modulerende (OpenTherm) thermostaat past het ketelvermogen aan en past beter bij een trage vloer. Gebruik geen of weinig nachtverlaging.');
    }
    if (i.floor === 'tapijt') {
        note('warn', 'Tapijt isoleert de vloer. De aanvoer is daarom hoger berekend. Een dun tapijt werkt het beste.');
    }
    if (i.floor === 'pvc') {
        note('info', 'PVC en vinyl houden niet van te hoge vloertemperaturen. Veel fabrikanten stellen een maximum voor het oppervlak. Controleer dat bij jouw vloer en houd de aanvoer zo laag als comfortabel kan.');
    }
    if (hasHeatPump && D >= 45) {
        note('warn', `Een aanvoer van ${D} °C is hoog voor een warmtepomp en kost rendement. Verbeter de isolatie of voeg afgiftevermogen toe.`);
    }
    if (i.source === 'wp') {
        note('info', 'Sommige warmtepompen eisen een hogere maximale aanvoertemperatuur dan hierboven staat. Volg bij twijfel de handleiding van je toestel.');
    }
    note('info', 'Zet een veiligheidsthermostaat op de aanvoer van de verdeler. Houd de aanvoer onder de maximale temperatuur van je dekvloer (vaak 55 °C).');
    const steps = [
        'Zet de waarden in en wacht 24 tot 48 uur. Een vloer reageert traag.',
        'Wordt het te koud? Verhoog eerst het maximale cv-vermogen, en daarna pas de aanvoertemperatuur in stappen van 2 °C.',
        'Blijft de ketel te lang op stand 1 staan, omdat hij de warmte niet kwijt kan? Verhoog de minimale pompsnelheid. Dat helpt ook bij veel weerstand in de leidingen.',
        'Wordt het te warm of slaat de ketel vaak aan en uit? Verlaag de aanvoertemperatuur of het maximale vermogen stapsgewijs, tot de minimale stand van de ketel.',
        'Blijft één ruimte koud? Kijk dan naar de flowmeter van die groep voordat je de ketel aanpast.',
    ];
    if (boiler.brand === 'remeha' && hasHeatPump) {
        steps.splice(1, 0, 'Remeha: verhoog de stooklijn (CP230) bij koudeklachten met 0,2 per stap.');
    }
    return { tiles, rows, notes, steps, minKw, maxKw, cycling };
}
//# sourceMappingURL=calc.js.map