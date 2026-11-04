import { describe, it, expect } from 'vitest';
import { buildDemoData } from './demoData.js';
import { DEFAULT_UNITS, applyOrg, DEFAULT_ORG, HFS, DEFAULT_CAPABILITIES } from './org.js';
import { analyze } from './deps.js';
import { DEFAULT_CADENCE, normalizeCadence, nextEvent } from './cadence.js';
import { DEFAULT_KPIS } from './kpis.js';
import { addDays } from './config.js';
import { PREP_CHECKS, prepSummary, FORMAT_FLOWS, PHASES, checkCompetence, decisionNeeds, alignment, cycleEvents, nextFormat, sessionOutputs, phaseLabel } from './process.js';

applyOrg(DEFAULT_ORG);
const cad = normalizeCadence(DEFAULT_CADENCE);
const annual = nextEvent(cad, '2026-11-04', 'annual');
const T = addDays(annual.date, -18);   // Demo-Szenario: Strategie-Review in 18 Tagen
const D = buildDemoData(T, cad);
const P = (over = {}) => {
  const base = { cards:D.cards, initiatives:D.initiatives, goals:D.annualStrategy.goals, teilstrategien:D.teilstrategien, deps:D.deps, decisions:D.decisions, ressorts:D.ressorts,
    tsReviews:D.tsReviews, strategy:D.annualStrategy, units:DEFAULT_UNITS, hfs:HFS, capabilities:DEFAULT_CAPABILITIES, today:T, rules:{ capThreshold:2, nachhaltigkeitRule:true }, kpis:DEFAULT_KPIS, ...over };
  return { ...base, A: analyze({ ...base, settings:{} }) };
};

describe('Demo-Szenario Strategie-Review', () => {
  it('Strategie-Review in 18 Tagen, 5 von 9 vorbereitet, kritisch: Teilstrategie-Review MK', () => {
    const checks = PREP_CHECKS('annual', P(), { event:annual });
    const sum = prepSummary(checks);
    expect(sum.total).toBe(9);
    expect(sum.done).toBe(5);
    expect(sum.criticalOpen.map(c => c.id)).toEqual(['ts-MK']);
    expect(sum.ready).toBe(false);
  });
  it('mit Teilstrategie-Review MK ist Beurteilen freigegeben', () => {
    const tsReviews = [...D.tsReviews, { id:'x', unitId:'MK', cycle:D.tsReviews[0].cycle, completedAt:T, proposals:[] }];
    expect(prepSummary(PREP_CHECKS('annual', P({ tsReviews }), { event:annual })).ready).toBe(true);
  });
  it('Übersteuern hebt die Sperre auf', () => {
    const checks = PREP_CHECKS('annual', P(), { event:annual });
    expect(prepSummary(checks, [{ checkId:'ts-MK' }]).ready).toBe(true);
  });
  it('Beschlussbedarfe: Kapazität NE, Vorschläge, 45 Tage alter Bedarf', () => {
    const needs = decisionNeeds({ ...P(), capPeriod:'quarter' });
    expect(needs.some(n => n.id.startsWith('cap:NE'))).toBe(true);
    expect(needs.filter(n => n.id.startsWith('proposal:')).length).toBe(3);
    expect(needs.find(n => n.id.startsWith('ressort:NE')).age).toBe(45);
  });
});

describe('Formate und Phasen', () => {
  it('jeder Flow durchläuft Vorbereiten → Beurteilen → Ableiten in dieser Reihenfolge', () => {
    Object.values(FORMAT_FLOWS).forEach(flow => {
      const idx = flow.map(s => PHASES.indexOf(s.phase));
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
      expect(flow[0].phase).toBe('vorbereiten');
      expect(flow.at(-1).view).toBe('checkout');
    });
    expect(phaseLabel('ableiten', 'monthly')).toBe('Vereinbaren');
    expect(phaseLabel('ableiten', 'annual')).toBe('Ableiten');
  });
  it('Abschluss braucht ein Ergebnis', () => {
    expect(sessionOutputs({ id:'s1', type:'annual', followUps:[] }, [], []).count).toBe(0);
    expect(sessionOutputs({ id:'s1', type:'annual', followUps:[] }, [{ sessionId:'s1' }], []).count).toBe(1);
    expect(sessionOutputs({ id:'s1', type:'monthly', followUps:[{ kind:'auftrag' }] }, [], []).count).toBe(1);
  });
  it('Zyklus zeigt Teilstrategie-Reviews vor und Teilstrategie-Phase nach dem Strategiereview', () => {
    const ev = cycleEvents(cad, '2026-11-04', 12, ['NE', 'EP', 'MK', 'FD']);
    expect(ev.filter(e => e.type === 'tsreview')).toHaveLength(4);
    expect(ev.some(e => e.type === 'tsphase')).toBe(true);
    expect(nextFormat(cad, '2026-11-04', { mode:'gl' }, []).type).toBe('quarterly');
  });
});

describe('Kompetenzmatrix', () => {
  it('Budget über Schwelle geht an den VR', () => {
    expect(checkCompetence({}, 'GL', 'budget', 900)).toEqual({ required:'VR', ok:false, kind:'vorlage_an' });
    expect(checkCompetence({}, 'GL', 'budget', 300).ok).toBe(true);
  });
  it('Einheit kann keine Jahresziele beschliessen, Zusagen schon', () => {
    expect(checkCompetence({}, 'EINHEIT', 'ziel').required).toBe('GL');
    expect(checkCompetence({}, 'EINHEIT', 'zusage').ok).toBe(true);
  });
});

describe('Ausrichtung', () => {
  it('drei Zahlen und Lückentypen', () => {
    const a = alignment(P());
    expect(a.goals).toEqual({ ok:12, total:13 });
    expect(a.ts.total).toBe(4);
    expect(new Set(a.gaps.map(g => g.kind))).toEqual(new Set(['ziel', 'ts', 'initiative', 'beitrag']));
  });
});

describe('Paket G: Pipeline in der Prozess-Steuerung', () => {
  const PV = (over = {}) => P({ ventures:D.ventures, ...over });
  it('Formate enthalten Gates: Quartal G2/G4, Halbjahr Balance und G3/G5, Monat nur GL, eigene Gate-Sitzung', () => {
    expect(FORMAT_FLOWS.quarterly.map(s => s.id)).toContain('gates');
    expect(FORMAT_FLOWS.halfyear.map(s => s.id)).toEqual(expect.arrayContaining(['balance', 'gates']));
    expect(FORMAT_FLOWS.monthly.find(s => s.id === 'gates').glOnly).toBe(true);
    expect(FORMAT_FLOWS.gate.map(s => s.phase)).toEqual(['vorbereiten', 'beurteilen', 'ableiten']);
  });
  it('Gate-Vorbereitung zeigt die Muss-Kriterien als kritische Punkte (LEG: Netz fehlt, Viability)', () => {
    const checks = PREP_CHECKS('gate', PV(), { ventureId:'v1', gateId:'G3' });
    const s = prepSummary(checks);
    expect(s.ready).toBe(false);
    expect(checks.some(c => /fehlt Netz/.test(c.text) && c.status === 'kritisch')).toBe(true);
  });
  it('Gate-Bedarfe erscheinen unter den Beschlussbedarfen', () => {
    const needs = decisionNeeds({ ...PV(), capPeriod:'quarter' });
    expect(needs.some(n => n.ventureId === 'v4' && n.presetDecision === 'zurueck')).toBe(true);
  });
  it('Widerlegte Annahme erzeugt keinen Bedarf mehr, sobald ein späteres Gate entschieden hat', () => {
    const v4 = D.ventures.find(v => v.id === 'v4');
    const later = { ...v4, gates:[...(v4.gates || []), { gateId:'G2', date:T, decision:'zurueck' }] };
    const needs = decisionNeeds({ ...PV({ ventures:D.ventures.map(v => v.id === 'v4' ? later : v) }), capPeriod:'quarter' });
    expect(needs.some(n => n.id === 'venture:refuted:v4')).toBe(false);
  });
});
