import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, estimate } from '../dist/calc.js';
import { allBoilers, findBoiler } from '../dist/boilers.js';

/** Standaardinvoer: Intergas HRE 36/30, 100 m² vloer, 4 groepen, alleen vloerverwarming. */
const base = {
  source: 'cv',
  boilerId: 'ig-hre-3630',
  manualMinKw: 0,
  manualMaxKw: 25,
  system: 'vloer',
  area: 100,
  groups: 4,
  insulation: 'gemiddeld',
  floor: 'tegel',
  lossKw: 0,
  mixing: 'direct',
  buffer: false,
  outdoorSensor: false,
  thermostat: 'aanuit',
};

const run = (patch = {}) => {
  const input = { ...base, ...patch };
  return calculate(input, findBoiler(input.boilerId));
};
const setting = (result, name) =>
  result.rows.find((r) => r.kind === 'setting' && r.name === name);
const hasNote = (result, level, fragment) =>
  result.notes.some((n) => n.level === level && n.text.includes(fragment));

test('elke ketel heeft een geldig bereik', () => {
  for (const b of allBoilers()) {
    assert.ok(b.minKw > 0 && b.minKw < b.maxKw, `${b.id}: min moet kleiner zijn dan max`);
  }
});

test('onbekende ketel valt terug op de standaardketel', () => {
  assert.equal(findBoiler('bestaat-niet').id, 'ig-hre-3630');
});

test('standaardcase: 100 m² gemiddeld geeft 6 kW en 40 °C', () => {
  const e = estimate(base);
  assert.equal(e.lossKw, 6);
  assert.equal(e.supplyC, 40);
  assert.equal(setting(run(), 'Aanvoertemperatuur cv').value, '40 °C');
});

test('Intergas rekent in procenten en toont parameter 3 en c', () => {
  const r = run();
  const max = setting(r, 'Maximaal cv-vermogen');
  assert.match(max.value, /^\d+%/);
  assert.equal(max.param, '3');
  assert.equal(setting(r, 'Minimaal cv-vermogen').param, 'c');
});

test('ketel met minimum boven de warmtevraag waarschuwt voor takten', () => {
  const r = run();
  assert.equal(r.cycling, true);
  assert.ok(hasNote(r, 'warn', 'code 1'));
});

test('grote woning met ruime ketel kan terugmoduleren', () => {
  const r = run({ boilerId: 'rm-calenta-35', area: 200, insulation: 'matig' });
  assert.equal(r.cycling, false);
  assert.ok(hasNote(r, 'ok', 'terugmoduleren'));
});

test('vermogen wordt nooit lager dan de ketel kan en nooit hoger dan het maximum', () => {
  const r = run({ boilerId: 'va-plus-25', area: 20 });
  const kw = Number(setting(r, 'Maximaal cv-vermogen').value.replace(/\D*([\d,]+) kW/, '$1').replace(',', '.'));
  assert.ok(kw >= 3.5 && kw <= 24.9, `kW buiten bereik: ${kw}`);
});

test('PVC en tapijt verhogen de aanvoer boven tegels', () => {
  const tegel = estimate(base).supplyC;
  assert.equal(estimate({ ...base, floor: 'pvc' }).supplyC, tegel + 1);
  assert.equal(estimate({ ...base, floor: 'tapijt' }).supplyC, tegel + 4);
});

test('aanvoer blijft binnen 30 en 55 °C', () => {
  assert.equal(estimate({ ...base, insulation: 'matig', floor: 'tapijt' }).supplyC, 49);
  assert.ok(estimate({ ...base, insulation: 'goed' }).supplyC >= 30);
});

test('radiatoren plus vloer zonder mengklep geeft een foutmelding', () => {
  const r = run({ system: 'beide', mixing: 'direct' });
  assert.ok(hasNote(r, 'bad', 'mengklep'));
  assert.equal(setting(r, 'Aanvoertemperatuur ketel').value, '70 °C');
});

test('alleen warmtepomp heeft geen ketelinstellingen', () => {
  const r = run({ source: 'wp' });
  assert.ok(setting(r, 'Stooklijn eindpunt'));
  assert.equal(setting(r, 'Maximaal cv-vermogen'), undefined);
});

test('eigen warmteverliesberekening gaat voor de schatting', () => {
  assert.equal(estimate({ ...base, lossKw: 4.2 }).lossKw, 4.2);
});

test('handmatig ingevulde ketel gebruikt de ingevulde waarden', () => {
  const r = run({ boilerId: 'other', manualMinKw: 4, manualMaxKw: 20 });
  assert.equal(r.minKw, 4);
  assert.equal(r.maxKw, 20);
});

test('debiet per groep is het totaal gedeeld door het aantal groepen', () => {
  const r = run();
  const total = parseInt(setting(r, 'Totaal debiet').value, 10);
  const perGroup = parseInt(setting(r, 'Per groep').value.replace(/\D+/, ''), 10);
  assert.ok(Math.abs(total / 4 - perGroup) <= 10);
});
