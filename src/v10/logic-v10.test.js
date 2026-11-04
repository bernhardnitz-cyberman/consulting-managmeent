import { describe, it, expect } from 'vitest';
import { buildDemoData } from './demoData.js';
import { DEFAULT_UNITS, DEFAULT_HFS, applyOrg, DEFAULT_ORG, HFS } from './org.js';
import { analyze, agendaBlocks, unitPairs, pruefauftraege, dependentsTree, riskSuggestions, decisionSuggestions, goalsWithoutContribution, contributionGaps, sustainabilityOk, unitLoad, pairSummary } from './deps.js';
import { migrateV9 } from './migrate.js';
import { quarterLabel, addMonths } from './config.js';

const T = '2026-11-04';
applyOrg(DEFAULT_ORG);
const D = buildDemoData(T);
const S = (over = {}) => ({ cards:D.cards, initiatives:D.initiatives, goals:D.annualStrategy.goals, teilstrategien:D.teilstrategien, deps:D.deps, units:DEFAULT_UNITS, hfs:HFS, today:T, settings:{}, ...over });
const byId = (A, id) => A.list.find(d => d.id === id);

describe('Demo-Daten v10', () => {
  it('Einheiten, Teams, Teilstrategien', () => {
    expect(D.teilstrategien.map(t => t.unitId)).toEqual(['GL', 'NE', 'EP', 'MK', 'FD']);
    expect(D.initiatives.every(i => i.tsId && D.teilstrategien.some(t => t.id === i.tsId))).toBe(true);
    // goalId nur aus den Beiträgen der eigenen Teilstrategie
    D.initiatives.filter(i => i.goalId).forEach(i => {
      const ts = D.teilstrategien.find(t => t.id === i.tsId);
      expect(ts.contributions.map(c => c.goalId)).toContain(i.goalId);
    });
    expect(D.deps.length).toBeGreaterThanOrEqual(10);
  });
  it('Lücken: Jahresziel ohne Beitrag, Beitrag ohne Initiative', () => {
    expect(goalsWithoutContribution(D.annualStrategy.goals, D.teilstrategien)).toEqual(['g3']);
    const fd = D.teilstrategien.find(t => t.unitId === 'FD');
    expect(contributionGaps(fd, D.initiatives).map(c => c.goalId)).toEqual(['g11']);
  });
  it('Nachhaltigkeit je Teilstrategie', () => {
    const ok = Object.fromEntries(D.teilstrategien.map(t => [t.unitId, sustainabilityOk(t, D.initiatives, D.cards)]));
    expect(ok).toEqual({ GL:false, NE:true, EP:true, MK:true, FD:false });
  });
});

describe('Propagation', () => {
  const A = analyze(S());
  it('E3 bleibt E3 innerhalb einer Einheit', () => {
    expect(byId(A, 'DEP-0001').effectiveTier).toBe(3);
    expect(byId(A, 'DEP-0001').crossUnit).toBe(false);
  });
  it('crossUnit E3 → Einheiten-Abhängigkeit E2, verdichtet zu zwei Einheitenpaaren', () => {
    expect(byId(A, 'DEP-0005').effectiveTier).toBe(2);
    expect(byId(A, 'DEP-0006').effectiveTier).toBe(2);
    const pairs = unitPairs(A, 'E2');
    const e3pairs = [...pairs.values()].filter(p => p.deps.some(d => d.identifiedTier === 3 && d.from.kind === 'massnahme' && d.to.kind === 'massnahme'));
    expect(e3pairs.map(p => `${p.fromUnit}>${p.toUnit}`).sort()).toEqual(['EP>NE', 'MK>NE']);
    expect(pairSummary(pairs.get('MK>NE'))).toContain('Lieferungen');
  });
  it('MK an NE: Ressource übersteigt Kapazität NE im nächsten Quartal → E1', () => {
    const q = quarterLabel(addMonths(T, 3));
    const l = unitLoad(S(), 'NE', q);
    expect(l.ownFte).toBe(9);
    expect(l.othersFte).toBe(4);
    expect(l.over).toBe(true);
    const d7 = byId(A, 'DEP-0007');
    expect(d7.effectiveTier).toBe(1);
    expect(d7.reasons.join()).toContain('Kapazität NE');
  });
  it('gefährdete Abhängigkeit mit Jahresziel, Entscheid an GL → E1', () => {
    expect(byId(A, 'DEP-0004').effectiveTier).toBe(1);
    expect(byId(A, 'DEP-0004').tiers).toEqual([1, 2, 3]);
    expect(byId(A, 'DEP-0008').effectiveTier).toBe(1);
  });
  it('Zeitregel: alte offene Abhängigkeit eine Ebene höher sichtbar', () => {
    const d3 = byId(A, 'DEP-0003');
    expect(d3.effectiveTier).toBe(3);
    expect(d3.stale).toBe(true);
    expect(d3.tiers).toContain(2);
    expect(byId(analyze(S({ settings:{ staleWeeks:10 } })), 'DEP-0003').stale).toBe(false);
  });
  it('E1 zwischen HF erzeugt Prüfaufträge in zwei Teilstrategien', () => {
    const p = pruefauftraege(S(), A).filter(x => x.dep.id === 'DEP-0009');
    expect(p.map(x => x.unitId).sort()).toEqual(['EP', 'MK']);
    expect(p.find(x => x.unitId === 'EP').open).toBe(false);
    expect(p.find(x => x.unitId === 'MK').open).toBe(true);
  });
  it('Agendapunkt: neu und hereingetragen je Format', () => {
    const w = agendaBlocks(A, 'weekly');
    expect(w.neu.map(d => d.id)).toContain('DEP-0004');
    const h = agendaBlocks(A, 'halfyear');
    expect(h.herein.map(d => d.id)).toEqual(expect.arrayContaining(['DEP-0004', 'DEP-0007', 'DEP-0008']));
    expect(h.neu.map(d => d.id)).toContain('DEP-0009');
    const mNE = agendaBlocks(A, 'monthly', 'NE');
    expect(mNE.herein.map(d => d.id)).toContain('DEP-0004');
  });
  it('Wirkungskette rekursiv und Risiko-Vorschlag', () => {
    const cards = D.cards.map(c => c.id === 'c18' ? { ...c, verzoegert:true } : c);
    const A2 = analyze(S({ cards }));
    expect([...A2.delay.affected.keys()].sort()).toEqual(['c8', 'c9']);
    const tree = dependentsTree(A2, 'c18');
    expect(tree[0].item.id).toBe('c8');
    expect(tree[0].children[0].item.id).toBe('c9');
    expect(Object.keys(riskSuggestions(S({ cards }), A2))).toEqual(['MK']);
    expect(byId(A2, 'DEP-0004').atRisk).toBe(true);
  });
  it('Entscheidungsbedarf-Vorschlag aus benoetigt_entscheid', () => {
    expect(decisionSuggestions(A).MK[0].dependencyId).toBe('DEP-0008');
  });
});

describe('Migration v9 → v10', () => {
  it('Personen zu Einheiten, Initiativen an Teilstrategien, goalId → contributions', () => {
    const v9 = { initiatives:[{ id:'ini1', hf:'HF1', goalId:'g1', owner:'NE', status:'aktiv', title:'X' }], cards:[{ id:'c1', title:'Y', owner:'NE', initiativeId:'ini1', col:'analyse', created:'2026-10-01', effort:4 }],
      annualStrategy:{ year:2027, goals:[{ id:'g1', hf:'HF1', text:'Z' }] }, ressorts:{ NE:{ status:'green', highlights:'h', risiken:'r', entscheid:'e', entscheidUrgent:true } },
      org:{ persons:[{ id:'CEO', role:'Vorsitz', area:'', mod:true }, { id:'NE', role:'Netze', area:'' }], hfs:DEFAULT_HFS } };
    const M = migrateV9(v9, D, T);
    expect(M.org.persons.find(p => p.id === 'NE').unitId).toBe('NE');
    expect(M.org.persons.find(p => p.id === 'CEO').unitId).toBe('GL');
    expect(M.initiatives[0].tsId).toBe('TS-NE-2027');
    expect(M.teilstrategien.find(t => t.unitId === 'NE').contributions[0].goalId).toBe('g1');
    expect(M.teilstrategien.find(t => t.unitId === 'NE').status).toBe('entwurf');
    expect(M.cards[0].unitId).toBe('NE');
    expect(M.ressorts.NE.entscheide[0].text).toBe('e');
    expect(M.deps.every(d => d.fromId === 'c1' || d.fromId === 'ini1' || d.fromId.startsWith('HF'))).toBe(true);
  });
});
