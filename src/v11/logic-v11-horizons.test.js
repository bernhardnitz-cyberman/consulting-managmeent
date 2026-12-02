import { describe, it, expect } from 'vitest';
import { enablerIssues, horizonSwitchCheck, switchHorizon, servesLine, enablerProgress } from './horizons.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { FORMAT_FLOWS, PREP_CHECKS } from './process.js';

const T = '2026-12-02';
const heute = buildDemo(T, DEFAULT_CADENCE, 'heute');
const in3 = buildDemo(T, DEFAULT_CADENCE, 'in3jahren');

describe('Paket F: Horizonte und Enabler', () => {
  it('heute: Horizont 1 läuft, für Horizont 2 sind sieben Enabler, einer geschaffen', () => {
    const s = heute.annualStrategy;
    expect(s.horizons.find(h => h.status === 'laufend').id).toBe('H1');
    expect(enablerProgress(s.enablers, 'H2')).toEqual({ done:1, total:7 });
  });
  it('in 3 Jahren: Horizont 2 läuft, für Horizont 3 stehen zwei von sechs', () => {
    const s = in3.annualStrategy;
    expect(s.horizons.find(h => h.status === 'laufend').id).toBe('H2');
    expect(enablerProgress(s.enablers, 'H3')).toEqual({ done:2, total:6 });
  });
  it('Vorbereitung: Enabler ohne Verantwortung oder älter als 90 Tage ist offen', () => {
    const issues = enablerIssues(heute.annualStrategy.enablers, T);
    expect(issues.some(i => i.enablerId === 'en7' && i.kind === 'ohneVerantwortung')).toBe(true);
    expect(issues.some(i => i.enablerId === 'en5' && i.kind === 'veraltet')).toBe(true);
    expect(issues.some(i => i.enablerId === 'en1')).toBe(false);
  });
  it('Wechsel nur mit Begründung, wenn Enabler fehlen', () => {
    const s = heute.annualStrategy;
    expect(horizonSwitchCheck(s).needsReason).toBe(true);
    expect(switchHorizon(s).ok).toBe(false);
    const r = switchHorizon(s, { reason:'Aufbau beginnt, Finanzierung folgt' });
    expect(r.ok).toBe(true);
    expect(r.strategy.horizons.map(h => h.status)).toEqual(['abgeschlossen', 'laufend', 'naechster']);
  });
  it('ohne fehlende Enabler braucht der Wechsel keine Begründung', () => {
    const s = { horizons:[{ id:'A', status:'laufend' }, { id:'B', status:'naechster' }], enablers:[{ id:'e', forHorizon:'B', status:'geschaffen' }] };
    expect(switchHorizon(s).ok).toBe(true);
  });
  it('jedes Vorhaben hat eine Zeile zu Horizont oder Enabler', () => {
    [heute, in3].forEach(D => D.initiatives.forEach(i => {
      const l = servesLine(i, D.annualStrategy, D.annualStrategy.goals);
      expect(['enabler', 'laufend']).toContain(l.kind);
      expect(l.text.length).toBeGreaterThan(10);
    }));
  });
  it('Strategie-Quartal enthält den Horizont-Abgleich in Beurteilen', () => {
    const st = FORMAT_FLOWS.annual.find(s => s.view === 'horizonReview');
    expect(st.phase).toBe('beurteilen');
    expect(st.expert).toBeFalsy();
  });
  it('Vorbereitung des Strategie-Quartals listet offene Enabler-Punkte', () => {
    const P = { today:T, expert:false, decisions:[], strategy:heute.annualStrategy, units:[], hfs:[], tsReviews:[], initiatives:[], cards:[], goals:[], teilstrategien:[], ventures:[], capabilities:[], kpis:[] };
    const c = PREP_CHECKS('annual', P, { event:{ date:T } }).find(x => x.id === 'enabler');
    expect(c).toBeTruthy();
    expect(c.status).toBe('offen');
  });
});
