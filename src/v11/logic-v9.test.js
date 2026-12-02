import { describe, it, expect } from 'vitest';
import { isoWeek, quarterOf, halfOf, quarterLabel, addMonths, monthName, formatDate } from './config.js';
import { DEFAULT_CADENCE, normalizeCadence, replacedBy, yearEvents, nextEvent, lastEvents, planningYear, periodOfEvent, portfolioReviewTypes, formatsInQuarter } from './cadence.js';
import { DEFAULT_KPIS, kpiStatus } from './kpis.js';
import { initiativeProgress, goalProgress, hfProgress } from './rollup.js';
import { buildDemoData } from './demoData.js';
import { agendaFor, withTimes, totalMinutes } from './agendas.js';

const T = '2026-11-04';

describe('Datum', () => {
  it('leitet KW, Quartal, Halbjahr, Monat ab', () => {
    expect(isoWeek(T).week).toBe(45);
    expect(quarterOf(T)).toBe(4);
    expect(halfOf(T)).toBe(2);
    expect(quarterLabel(T)).toBe('Q4 2026');
    expect(monthName(T)).toBe('November');
    expect(formatDate(T)).toBe('4. November 2026');
    expect(isoWeek('2027-01-01').week).toBe(53);
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });
});

describe('Rhythmus', () => {
  const c = normalizeCadence(DEFAULT_CADENCE);
  it('ersetzt Q1 und Q3, nicht Q2 und Q4', () => {
    expect(replacedBy(c, 1)?.type).toBe('halfyear');
    expect(replacedBy(c, 2)).toBeNull();
    expect(replacedBy(c, 3)?.type).toBe('annual');
    expect(replacedBy(c, 4)).toBeNull();
  });
  it('1 Strategiereview + 1 Halbjahres-Review + 2 Quartals-Workshops pro Jahr', () => {
    const ev = yearEvents(c, 2027).map(e => e.type);
    expect(ev).toEqual(['halfyear', 'quarterly', 'annual', 'quarterly']);
  });
  it('ohne Ersetzen finden beide statt', () => {
    const c2 = { ...c, replaceQuarterly:false };
    expect(formatsInQuarter(c2, 1)).toEqual(['halfyear', 'quarterly']);
    expect(replacedBy(c2, 1)).toBeNull();
    expect(yearEvents(c2, 2027)).toHaveLength(6);
  });
  it('Planungsjahr und nächstes Halbjahres-Review', () => {
    expect(planningYear(c, T)).toBe(2027);
    expect(planningYear(c, '2026-03-10')).toBe(2026);
    const next = nextEvent(c, T, portfolioReviewTypes(c));
    expect(next.date).toBe('2027-03-15');
    expect(periodOfEvent(next)).toBe('H1 2027');
    const last = lastEvents(c, T, portfolioReviewTypes(c), 2);
    expect(last.map(periodOfEvent)).toEqual(['H1 2026', 'H2 2026']);
  });
});

describe('KPI-Ampel', () => {
  const k = Object.fromEntries(DEFAULT_KPIS.map(x => [x.id, x]));
  it('Richtung höher, tiefer, Korridor', () => {
    expect(kpiStatus(k.saidi)).toBe('green');
    expect(kpiStatus(k.smartmeter)).toBe('amber');
    expect(kpiStatus(k.netzinv)).toBe('amber');
    expect(kpiStatus({ ...k.netzinv, actual:70 })).toBe('red');
    expect(kpiStatus({ ...k.netzinv, actual:100 })).toBe('green');
    expect(kpiStatus({ ...k.cyber, actual:2 })).toBe('red');
  });
});

describe('Demo-Daten und Rollup', () => {
  const D = buildDemoData(T);
  it('enthält Karten über alle Spalten, Swimlanes, HF und 5 Einheiten', () => {
    expect(D.cards.length).toBeGreaterThanOrEqual(12);
    expect(new Set(D.cards.map(c => c.col)).size).toBe(6);
    expect(new Set(D.cards.map(c => c.swimlane)).size).toBe(3);
    expect(new Set(D.cards.map(c => c.hf)).size).toBe(5);
    expect(new Set(D.cards.map(c => c.unitId)).size).toBe(5);
  });
  it('keine hart codierten Jahreszahlen: Daten liegen um den Stichtag', () => {
    const D2 = buildDemoData('2030-05-20');
    expect(D2.cards[0].created.startsWith('2030')).toBe(true);
    expect(D2.annualStrategy.year).toBe(2030);
  });
  it('max. 3 Jahresziele je HF', () => {
    const per = {}; D.annualStrategy.goals.forEach(g => { per[g.hf] = (per[g.hf] || 0) + 1; });
    Object.values(per).forEach(n => expect(n).toBeLessThanOrEqual(3));
  });
  it('Rollup je Initiative, Ziel, HF', () => {
    const ini8 = D.initiatives.find(i => i.id === 'ini8');
    expect(initiativeProgress(ini8, D.cards)).toEqual({ done:1, total:3, pct:33 });
    const g10 = D.annualStrategy.goals.find(g => g.id === 'g10');
    expect(goalProgress(g10, D.initiatives, D.cards).pct).toBe(33);
    expect(hfProgress('HF5', D.initiatives, D.cards).total).toBe(4);
  });
  it('Halbjahres-Entscheide der zwei letzten Reviews', () => {
    expect(D.halfYearReviews.map(r => r.period)).toEqual(['H1 2026', 'H2 2026']);
  });
});

describe('Agenden', () => {
  const c = normalizeCadence(DEFAULT_CADENCE);
  it('Planungsteil wird nur beim Ersetzen übernommen', () => {
    expect(agendaFor('halfyear', c).steps.some(s => s.id === 'p1')).toBe(true);
    expect(agendaFor('halfyear', { ...c, replaceQuarterly:false }).steps.some(s => s.id === 'p1')).toBe(false);
    expect(agendaFor('halfyear', c).steps.at(-2).id).toBe('h7');
    expect(agendaFor('halfyear', c).steps.at(-1).title).toBe('Entscheide festhalten');
  });
  it('Wochenrunde dauert 2 Stunden', () => {
    expect(totalMinutes(agendaFor('weekly', c).steps)).toBe(120);
    expect(withTimes(agendaFor('annual', c).steps).find(s => s.id === 'a6').at).toBe('09:00');
  });
});
