import { describe, it, expect } from 'vitest';
import { PULSE_DIMENSIONS, DIM_IDS, MIN_GROUP, newPulse, addAnswer, validAnswers, visible, means, discrepancy, largestGap,
  setAssessment, latestPulse, upsertPulse, pulseSummary } from './pulse.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';

const T = '2026-12-02';
const all = (v) => Object.fromEntries(DIM_IDS.map(d => [d, v]));

describe('Pulse', () => {
  it('sechs Dimensionen, soziale Tragfähigkeit zuerst', () => {
    expect(DIM_IDS).toHaveLength(6);
    expect(DIM_IDS[0]).toBe('D5');
    expect([...DIM_IDS].sort()).toEqual(['D1', 'D2', 'D3', 'D4', 'D5', 'D6']);
    PULSE_DIMENSIONS.forEach(d => expect(d.statement).toMatch(/\.$/));
  });
  it('nur gültige Antworten (ganze Zahl 1 bis 5 in jeder Dimension)', () => {
    expect(validAnswers(all(3))).toBe(true);
    expect(validAnswers({ ...all(3), D4:6 })).toBe(false);
    expect(validAnswers({ ...all(3), D4:2.5 })).toBe(false);
    expect(validAnswers({ D1:3 })).toBe(false);
    const p = newPulse({ id:'p', date:T });
    expect(addAnswer(p, 'organisation', { D1:3 })).toBe(p);
    expect(addAnswer(p, 'kunden', all(3))).toBe(p);
  });
  it('gespeichert werden nur Summen und Anzahl, keine einzelnen Antworten', () => {
    let p = newPulse({ id:'p', date:T });
    p = addAnswer(p, 'organisation', all(2));
    p = addAnswer(p, 'organisation', all(4));
    expect(p.groups.organisation).toEqual({ n:2, sum:all(6) });
    expect(JSON.stringify(p)).not.toMatch(/answers|responses/);
  });
  it('Organisation erst ab fünf Antworten sichtbar, Leitung immer', () => {
    let p = newPulse({ id:'p', date:T });
    p = addAnswer(p, 'leitung', all(5));
    for (let i = 0; i < MIN_GROUP - 1; i++) p = addAnswer(p, 'organisation', all(3));
    expect(visible(p, 'leitung')).toBe(true);
    expect(visible(p, 'organisation')).toBe(false);
    expect(means(p, 'organisation')).toBeNull();
    expect(discrepancy(p)).toBeNull();
    expect(pulseSummary(p).diskrepanz.value).toMatch(/zu wenig Antworten \(4 von mindestens 5\)/);
    p = addAnswer(p, 'organisation', all(3));
    expect(means(p, 'organisation').D1).toBe(3);
    expect(discrepancy(p).D1).toBe(2);
  });
  it('grösste Diskrepanz und Einschätzung der Beratung (führend für die Tragfähigkeit)', () => {
    let p = newPulse({ id:'p', date:T });
    p = addAnswer(p, 'leitung', { ...all(4), D4:5 });
    for (let i = 0; i < 5; i++) p = addAnswer(p, 'organisation', { ...all(4), D4:2 });
    expect(largestGap(p)).toMatchObject({ id:'D4', gap:3 });
    expect(pulseSummary(p).tragfaehigkeit.value).toBe('nicht eingeschätzt');
    p = setAssessment(p, 'D5', { level:'traegt-nicht', note:'x' });
    expect(pulseSummary(p).tragfaehigkeit).toEqual({ value:'trägt nicht', status:'red' });
    expect(pulseSummary(p).diskrepanz.status).toBe('amber');
  });
  it('jüngster Pulse bis heute, einfügen und ersetzen', () => {
    let st = upsertPulse({}, newPulse({ id:'a', date:'2025-09-01' }));
    st = upsertPulse(st, newPulse({ id:'b', date:'2026-09-01' }));
    st = upsertPulse(st, { ...newPulse({ id:'b', date:'2026-09-01' }), assessment:{ D5:{ level:'traegt' } } });
    expect(st.pulses).toHaveLength(2);
    expect(latestPulse(st, T).id).toBe('b');
    expect(latestPulse(st, '2026-01-01').id).toBe('a');
    expect(latestPulse({}, T)).toBeNull();
  });
  it('Demo: heute grösste Diskrepanz bei der Tragfähigkeit, in drei Jahren klein', () => {
    const h = latestPulse(buildDemo(T, DEFAULT_CADENCE, 'heute').annualStrategy, T);
    const f = latestPulse(buildDemo(T, DEFAULT_CADENCE, 'in3jahren').annualStrategy, T);
    expect(largestGap(h).id).toBe('D5');
    expect(largestGap(h).gap).toBeGreaterThanOrEqual(1);
    expect(Math.abs(largestGap(f).gap)).toBeLessThan(1);
    expect(pulseSummary(h).tragfaehigkeit.status).toBe('amber');
    expect(pulseSummary(f).tragfaehigkeit.status).toBe('green');
    expect(h.groups.organisation.n).toBeGreaterThanOrEqual(MIN_GROUP);
  });
});
