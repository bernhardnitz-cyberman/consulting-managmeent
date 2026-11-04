import { describe, it, expect } from 'vitest';
import { buildDemoData } from './demoData.js';
import { DEFAULT_CADENCE, normalizeCadence, nextEvent } from './cadence.js';
import { addDays } from './config.js';
import { gateFor, gateLabel, gateInstance, allowedDecisions, maturityChecks, mustOpen, missingReviewers, portfolioBalance, explorationBudget, ventureNeeds, applyGateDecision, evidenceByDimension, learningsValid, DEFAULT_PIPELINE_SETTINGS } from './pipeline.js';
import { contributionGaps } from './deps.js';

const cad = normalizeCadence(DEFAULT_CADENCE);
const T = addDays(nextEvent(cad, '2026-11-04', 'annual').date, -18);
const D = buildDemoData(T, cad);
const V = Object.fromEntries(D.ventures.map(v => [v.id, v]));
const ctx = { deps:D.deps };

describe('Pipeline: Demo-Szenario 6a/6b', () => {
  it('LEG-Produkt in P3: G3 blockiert, Stellungnahme Netz fehlt, Viability schwach', () => {
    const v = V.v1;
    expect(v.phase).toBe('P3');
    expect(gateFor(v)).toBe('G3');
    expect(missingReviewers(v, 'G3')).toEqual(['Netz']);
    const open = mustOpen(v, 'G3', ctx).map(c => c.rule);
    expect(open).toEqual(expect.arrayContaining(['pruefer', 'evidenz3']));
    const ev = evidenceByDimension(v);
    expect(ev.desirability.max).toBe(3);
    expect(ev.viability.max).toBe(1);
  });
  it('Ambition nach Budget 85-15-0, Explorationsbudget 30 %', () => {
    const b = portfolioBalance(D.ventures, { ...DEFAULT_PIPELINE_SETTINGS, target:{ kern:75, angrenzend:20, transformativ:5 } });
    expect(b.byBudget).toEqual({ kern:85, angrenzend:15, transformativ:0 });
    expect(explorationBudget(D.ventures, DEFAULT_PIPELINE_SETTINGS, T).pct).toBe(30);
  });
});

describe('Gates', () => {
  it('leichter Pfad: G1+G2 zusammen, G4 entfällt, Einheit entscheidet bis G3', () => {
    expect(gateLabel('G2', V.v2)).toContain('G1+G2');
    expect(gateInstance(V.v2, 'G2')).toBe('EINHEIT');
    expect(gateFor(V.v3)).toBe(null);           // P4 auf leichtem Pfad: kein G4
    expect(gateInstance(V.v1, 'G3')).toBe('GL'); // 400 kCHF unter VR-Schwelle
    expect(gateInstance({ ...V.v1, plannedDevBudget:900 }, 'G3')).toBe('VR');
  });
  it('Halten maximal zweimal, Umwandeln nur an G3 und G5', () => {
    expect(allowedDecisions({ ...V.v1, holdCount:2 }, 'G3')).not.toContain('halten');
    expect(allowedDecisions(V.v4, 'G2')).not.toContain('umwandeln');
    expect(allowedDecisions(V.v5, 'G5')).toContain('umwandeln');
  });
  it('widerlegte kritische Annahme erzeugt Gate-Bedarf', () => {
    const n = ventureNeeds(D.ventures, T, {});
    expect(n.find(x => x.ventureId === 'v4').presetDecision).toBe('zurueck');
  });
  it('G3 Weiter bindet Kapazität der Einheiten erst jetzt', () => {
    const before = D.deps.filter(d => d.fromId === 'v1' && d.type === 'benoetigt_ressource');
    expect(before).toHaveLength(0);
    const r = applyGateDecision(V.v1, 'G3', 'weiter', { budget:400 }, { today:T, depIdBase:'DEP-X' });
    expect(r.venture.phase).toBe('P4');
    expect(r.deps.map(d => [d.toId, d.fteDemand])).toEqual([['NE', 1.5], ['FD', 0.5]]);
  });
  it('Umwandeln erzeugt Initiative mit Rückverweis; Beenden verlangt Learnings', () => {
    const r = applyGateDecision(V.v5, 'G5', 'umwandeln', {}, { today:T, tsId:'TS-MK-2028' });
    expect(r.initiative.ventureId).toBe('v5');
    expect(r.venture.convertedToInitiativeId).toBe(r.initiative.id);
    expect(learningsValid({ confirmed:'a', refuted:'', wouldDoDifferently:'c' })).toBe(false);
    expect(learningsValid(V.v6.learnings)).toBe(true);
  });
  it('Pipeline-Vorhaben operationalisiert einen Beitrag der Teilstrategie', () => {
    const ep = D.teilstrategien.find(t => t.unitId === 'EP');
    expect(contributionGaps(ep, D.initiatives, D.ventures).map(c => c.goalId)).not.toContain('g13');
    expect(maturityChecks(V.v8, 'G1', ctx).every(c => c.ok)).toBe(true);
  });
});
