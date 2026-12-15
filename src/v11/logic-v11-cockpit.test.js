import { describe, it, expect } from 'vitest';
import { COCKPIT_SECTIONS, COCKPIT_TREND_KPIS, isLeitung, sectionKpis, cockpitSignals, buildUp } from './cockpit.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { kpisFor, KPI_BASE } from './kpis.js';
import { decisionSpeed, perspectives, RESULT_KPIS } from './cockpit.js';
import { UNITS, applyOrg, DEFAULT_ORG } from './org.js';

const T = '2026-12-02';

describe('Cockpit der Leitung', () => {
  it('jede Kennzahl erscheint genau einmal, ausser «Personen Ist gegen Ziel» (steht im Aufbau)', () => {
    const ids = COCKPIT_SECTIONS.flatMap(s => s.kpis);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids, 'aufbau'].sort()).toEqual(KPI_BASE.map(k => k.id).sort());
    COCKPIT_TREND_KPIS.forEach(id => expect(KPI_BASE.some(k => k.id === id)).toBe(true));
  });
  it('nur die Leitung sieht das Cockpit', () => {
    expect(isLeitung({ mode:'gl' })).toBe(true);
    expect(isLeitung({ mode:'person', isGl:true })).toBe(true);
    expect(isLeitung({ mode:'person', isGl:false })).toBe(false);
    expect(isLeitung({ mode:'unit', unitId:'CO' })).toBe(false);
    expect(isLeitung({ mode:'vr' })).toBe(false);
  });
  it('Abschnitte liefern die Kennzahlen in der festgelegten Reihenfolge', () => {
    const k = sectionKpis(kpisFor('heute'), COCKPIT_SECTIONS[0]);
    expect(k.map(x => x.id)).toEqual(['umsatzkopf', 'ebit', 'auslastung', 'wiederkehrend']);
  });
  it('Lage-Signale: Entscheide der Leitung, gefährdete Zusagen, kritische Kennzahlen', () => {
    const kpis = kpisFor('heute');
    const needs = [{ id:'a', instance:'GL' }, { id:'b', instance:'EINHEIT' }, { id:'c', instance:'VR' }];
    const deps = [
      { id:'d1', type:'liefert', status:'gefaehrdet' },
      { id:'d2', type:'liefert', status:'offen' },
      { id:'d3', type:'blockiert', status:'offen', toKind:'unit', toId:'GL' },
    ];
    const s = cockpitSignals({ kpis, needs, deps });
    expect(s.decisions.map(n => n.id)).toEqual(['a', 'c']);
    expect(s.atRisk.map(d => d.id)).toEqual(['d1']);
    expect(s.blockersToLeitung.map(d => d.id)).toEqual(['d3']);
    expect(s.critical.map(k => k.id).sort()).toEqual(['akquise', 'aufbau', 'entwicklung', 'wiederkehrend']);
  });
  it('Aufbau heute: 13 von 38 Personen, geplante Bereiche ohne Stufe', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'heute');
    const { rows, total } = buildUp({ units:D.org.units, persons:D.org.persons, ressorts:D.ressorts, deps:D.deps });
    expect(total).toEqual({ persons:13, target:38, pct:34 });
    const co = rows.find(r => r.unitId === 'CO');
    expect(co.persons).toBeCloseTo(6.8);
    expect(co.autonomy).toBe(1);
    const ck = rows.find(r => r.unitId === 'CK');
    expect(ck.active).toBe(false);
    expect(ck.autonomy).toBe(0);
    expect(ck.lage).toBeNull();
  });
  it('Aufbau in drei Jahren: 38 von 38 Personen', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'in3jahren');
    const { total } = buildUp({ units:D.org.units, persons:D.org.persons, ressorts:D.ressorts, deps:D.deps });
    expect(total).toEqual({ persons:38, target:38, pct:100 });
  });
});


describe('Fortschritt in drei Perspektiven', () => {
  it('Tage vom Bedarf bis zum Beschluss: Median, nur mit Zeitpunkt des Bedarfs, nur 180 Tage', () => {
    const d = [{ needSince:'2026-11-01', date:'2026-11-11' }, { needSince:'2026-10-01', date:'2026-10-31' }, { needSince:'2026-11-20', date:'2026-11-24' }, { date:'2026-11-25' }, { needSince:'2025-01-01', date:'2025-02-01' }];
    expect(decisionSpeed(d, T)).toEqual({ median:10, n:3 });
    expect(decisionSpeed([], T)).toEqual({ median:null, n:0 });
  });
  it('heute langsamer als in drei Jahren (mehr Autonomie, schnellere Entscheide)', () => {
    const h = buildDemo(T, DEFAULT_CADENCE, 'heute'), f = buildDemo(T, DEFAULT_CADENCE, 'in3jahren');
    expect(decisionSpeed(h.decisions, T).median).toBeGreaterThan(14);
    expect(decisionSpeed(f.decisions, T).median).toBeLessThanOrEqual(5);
  });
  it('drei Perspektiven mit Ampel, Ergebnis aus den nachlaufenden Kennzahlen', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'heute');
    applyOrg(D.org);
    const P = perspectives({ goals:D.annualStrategy.goals, kpis:D.kpis, decisions:D.decisions, strategy:D.annualStrategy, initiatives:D.initiatives, cards:D.cards, ressorts:D.ressorts, units:UNITS, scores:D.scores, today:T });
    applyOrg(DEFAULT_ORG);
    expect(P.fuehrend.map(x => x.id)).toEqual(['wegmarken', 'zusagen', 'entscheid', 'engpass', 'balance']);
    expect(P.rueckmeldung.map(x => x.id)).toEqual(['lage', 'checkout', 'tragfaehigkeit', 'diskrepanz']);
    expect(P.rueckmeldung.find(x => x.id === 'tragfaehigkeit').value).toBe('trägt teilweise');
    expect(P.ergebnis.map(x => x.id)).toEqual(RESULT_KPIS);
    expect(P.fuehrend.find(x => x.id === 'engpass').value).toBe('3 Vorhaben');
    [...P.fuehrend, ...P.ergebnis].forEach(x => expect(['green', 'amber', 'red']).toContain(x.status));
  });
});
