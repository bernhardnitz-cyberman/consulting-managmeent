import { describe, it, expect } from 'vitest';
import { buildDemo } from './demoData.js';
import { companyOrg } from './company.js';
import { kpisFor, kpiStatus } from './kpis.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { addDays, monthKey } from './config.js';

const T = '2026-11-04';
const FORBIDDEN = ['Netz', 'Smart Meter', 'Tarif', 'Grundversorgung', 'SAIDI', 'LEG', 'Gemeinde', 'kWh'];

describe('Paket B: Demo-Firma in zwei Szenarien', () => {
  it('heute: 13 Personen, Bereiche Change 7, Umsetzung 3, Administration 1 (Hauptzugehörigkeit)', () => {
    const o = companyOrg('heute');
    expect(o.persons).toHaveLength(13);
    const count = (u) => o.persons.filter(p => p.unitId === u).length;
    expect([count('GL'), count('CO'), count('UM'), count('AD')]).toEqual([2, 7, 3, 1]);
    expect(o.units.filter(u => u.status === 'aktiv').map(u => u.id)).toEqual(['GL', 'CO', 'UM', 'AD']);
    expect(o.units.find(u => u.id === 'CO').autonomy).toBe(1);
  });
  it('in drei Jahren: 38 Personen, Umsetzung 15 in drei Teams, alle Bereiche aktiv', () => {
    const o = companyOrg('in3jahren');
    expect(o.persons).toHaveLength(38);
    expect(o.persons.filter(p => p.unitId === 'UM')).toHaveLength(15);
    expect(new Set(o.persons.filter(p => p.team).map(p => p.team)).size).toBe(3);
    expect(o.units.every(u => u.status === 'aktiv')).toBe(true);
    expect(o.units.find(u => u.id === 'CO').autonomy).toBe(3);
  });
  it('Anteile je Person ergeben 100 Prozent', () => {
    for (const sc of ['heute', 'in3jahren'])
      companyOrg(sc).persons.forEach(p => expect(p.unitIds.reduce((a, x) => a + x.share, 0)).toBe(100));
  });
  it('Kennzahlen je Szenario mit sechs Monatswerten; Storyline-Ampeln heute', () => {
    const h = Object.fromEntries(kpisFor('heute').map(k => [k.id, k]));
    expect(Object.keys(h)).toHaveLength(12);
    Object.values(h).forEach(k => expect(k.trend).toHaveLength(6));
    expect(kpiStatus(h.zweitebezug)).toBe('amber');
    expect(kpiStatus(h.auslastung)).toBe('amber');
    expect(kpiStatus(h.ebit)).toBe('amber');
    const z = Object.fromEntries(kpisFor('in3jahren').map(k => [k.id, k]));
    expect(z.wiederkehrend.owner).toBe('XC');
    expect(z.entwicklung.owner).toBe('RD');
  });
  it('Demodaten: Pflichtinhalte heute', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'heute');
    const blocker = D.deps.find(x => x.description === 'Kunde C will nur mit dem CEO sprechen');
    expect(blocker.type).toBe('blockiert');
    expect(blocker.proposal).toMatchObject({ ownerPerson:'CEO', text:'Zweite Bezugsperson bei Kunde C einführen' });
    expect(blocker.proposal.neededBy.slice(0, 7)).toBe(monthKey(T));
    expect(D.ressorts.CO.entscheide.some(e => e.type === 'autonomie' && e.text === 'Aufstieg Change auf Stufe 2')).toBe(true);
    expect(D.deps.filter(x => x.blocker)).toHaveLength(2);
    const zusagen = D.deps.filter(x => !x.blocker);
    expect(zusagen.length).toBeGreaterThanOrEqual(5);
    expect(zusagen.length).toBeLessThanOrEqual(8);
    expect(zusagen.filter(x => x.status === 'gefaehrdet')).toHaveLength(2);
    expect(D.initiatives.length).toBeGreaterThanOrEqual(8);
    expect(D.initiatives.length).toBeLessThanOrEqual(12);
    expect(D.annualStrategy.goals.filter(g => g.quarter === D.annualStrategy.goals[0].quarter)).toHaveLength(3);
    expect(Object.values(D.quarterNo)[0]).toHaveLength(3);
    expect(D.ventures.map(v => v.title)).toEqual(['Forschung und Entwicklung', 'Executive Coaching', 'Exclusive Circle', 'Change Kommunikation', 'Nachwuchsprogramm']);
    expect(D.annualStrategy.enablers.filter(e => e.forHorizon === 'H2')).toHaveLength(7);
  });
  it('Demodaten in drei Jahren: H3 mit sechs Enablern, zwei geschaffen', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'in3jahren');
    const h3 = D.annualStrategy.enablers.filter(e => e.forHorizon === 'H3');
    expect(h3).toHaveLength(6);
    expect(h3.filter(e => e.status === 'geschaffen')).toHaveLength(2);
    expect(D.annualStrategy.horizons.find(h => h.id === 'H2').status).toBe('laufend');
    expect(D.deps.filter(x => x.blocker)).toHaveLength(2);
  });
  it('alle Daten liegen relativ zum Stichtag', () => {
    const a = buildDemo(T, DEFAULT_CADENCE, 'heute');
    const b = buildDemo(addDays(T, 91), DEFAULT_CADENCE, 'heute');
    const due = (D) => D.cards.find(c => c.id === 'c2').dueDate;
    expect(due(b)).toBe(addDays(due(a), 91));
  });
  it('keine Energiebegriffe und keine Personennamen in den Demodaten', () => {
    for (const sc of ['heute', 'in3jahren']) {
      const txt = JSON.stringify(buildDemo(T, DEFAULT_CADENCE, sc));
      FORBIDDEN.forEach(w => expect(txt.includes(w), `${sc}: ${w}`).toBe(false));
    }
  });
});
