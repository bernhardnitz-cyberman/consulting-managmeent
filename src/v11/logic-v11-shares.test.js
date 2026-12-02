import { describe, it, expect, afterAll } from 'vitest';
import { applyOrg, personsOfUnit, shareOf, sharesValid, unitCapacityFrom, normalizeShares, UNITS, PERSONS, DEFAULT_ORG } from './org.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { unitLoad } from './deps.js';

const T = '2026-12-02';
afterAll(() => applyOrg(DEFAULT_ORG));

describe('Paket G: mehrere Bereiche je Person', () => {
  it('Beratung 6 erscheint in Change und in Umsetzung', () => {
    applyOrg(buildDemo(T, DEFAULT_CADENCE, 'heute').org);
    expect(personsOfUnit('CO').map(p => p.id)).toContain('B6');
    expect(personsOfUnit('UM').map(p => p.id)).toContain('B6');
    expect(shareOf(PERSONS.find(p => p.id === 'B6'), 'UM')).toBeCloseTo(0.2);
  });
  it('Kapazität wird mit dem Anteil gerechnet und nicht doppelt gezählt', () => {
    ['heute', 'in3jahren'].forEach(sc => {
      applyOrg(buildDemo(T, DEFAULT_CADENCE, sc).org);
      const total = UNITS.reduce((a, u) => a + u.capacityFte, 0);
      expect(total).toBeCloseTo(PERSONS.length, 5);
    });
    applyOrg(buildDemo(T, DEFAULT_CADENCE, 'heute').org);
    expect(UNITS.find(u => u.id === 'CO').capacityFte).toBeCloseTo(6.8);
    expect(UNITS.find(u => u.id === 'UM').capacityFte).toBeCloseTo(3.2);
  });
  it('Auslastung nutzt die abgeleitete Kapazität', () => {
    applyOrg(buildDemo(T, DEFAULT_CADENCE, 'heute').org);
    const l = unitLoad({ cards:[{ unitId:'UM', col:'geplant', dueDate:T, fteDemand:3.5 }], deps:[], units:UNITS, initiatives:[], goals:[], teilstrategien:[] }, 'UM', 'Q2 2027');
    expect(l.capacity).toBeCloseTo(3.2);
  });
  it('Pensum unter 100 Prozent zählt anteilig', () => {
    expect(unitCapacityFrom([{ id:'X', fte:0.5, unitIds:[{ unitId:'CO', share:60 }, { unitId:'UM', share:40 }] }], 'CO')).toBeCloseTo(0.3);
  });
  it('Anteile müssen zusammen 100 Prozent ergeben, ohne doppelte Bereiche', () => {
    expect(sharesValid({ unitIds:[{ unitId:'CO', share:80 }, { unitId:'UM', share:20 }] })).toBe(true);
    expect(sharesValid({ unitIds:[{ unitId:'CO', share:80 }, { unitId:'UM', share:30 }] })).toBe(false);
    expect(sharesValid({ unitIds:[{ unitId:'CO', share:50 }, { unitId:'CO', share:50 }] })).toBe(false);
    expect(sharesValid({ unitId:'CO' })).toBe(true);
    expect(normalizeShares({ unitId:'AD' })).toEqual([{ unitId:'AD', share:100 }]);
  });
});
