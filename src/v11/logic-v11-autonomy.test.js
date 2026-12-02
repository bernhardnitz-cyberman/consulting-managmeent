import { describe, it, expect, afterAll } from 'vitest';
import { requiredInstance, checkCompetence, competenceText, ascentHint, decisionNeeds, DEFAULT_COMPETENCE, AUTONOMY_MATRIX } from './process.js';
import { buildDemo } from './demoData.js';
import { applyOrg, UNITS, HFS, CAPABILITIES, DEFAULT_ORG } from './org.js';
import { analyze } from './deps.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { DEFAULT_RULES } from './ctx.js';
import { heuteItems } from './today.js';

const U = (autonomy) => ({ id:'CO', level:2, autonomy });
const L = (i) => (i === 'EINHEIT' ? 'Bereich' : i === 'GL' ? 'Leitung' : i);
const T = '2026-12-02';

describe('Paket E: requiredInstance deckt jede Zelle der Tabelle ab', () => {
  const table = [
    [['aufgabe', 'zusage'], ['Bereich', 'Bereich', 'Bereich']],
    [['priorisierung', 'freigabe'], ['Leitung', 'Bereich', 'Bereich']],
    [['stopp', 'besetzung'], ['Leitung', 'Leitung', 'Bereich']],
    [['ziel', 'einstellung', 'option', 'autonomie'], ['Leitung', 'Leitung', 'Leitung']],
  ];
  table.forEach(([types, expected]) => types.forEach(type => [1, 2, 3].forEach(lvl => {
    it(`${type} auf Stufe ${lvl}: ${expected[lvl - 1]}`, () => expect(L(requiredInstance(DEFAULT_COMPETENCE, type, 0, U(lvl)))).toBe(expected[lvl - 1]));
  })));
  it('Budget Stufe 1: immer Leitung', () => {
    expect(L(requiredInstance(null, 'budget', 5, U(1)))).toBe('Leitung');
    expect(L(requiredInstance(null, 'budget', 100, U(1)))).toBe('Leitung');
  });
  it('Budget Stufe 2: Bereich bis 20 kCHF, darüber Leitung', () => {
    expect(L(requiredInstance(null, 'budget', 20, U(2)))).toBe('Bereich');
    expect(L(requiredInstance(null, 'budget', 21, U(2)))).toBe('Leitung');
  });
  it('Budget Stufe 3: Bereich bis 50 kCHF, darüber Leitung', () => {
    expect(L(requiredInstance(null, 'budget', 50, U(3)))).toBe('Bereich');
    expect(L(requiredInstance(null, 'budget', 51, U(3)))).toBe('Leitung');
  });
  it('Budget über 250 kCHF: auf jeder Stufe Verwaltungsrat', () => {
    [1, 2, 3].forEach(l => expect(requiredInstance(null, 'budget', 251, U(l))).toBe('VR'));
    expect(requiredInstance(null, 'budget', 250, U(3))).toBe('GL');
  });
  it('Grenzen kommen aus dem Admin', () => {
    const c = { budgetL2:10, budgetL3:80, budgetVR:100 };
    expect(L(requiredInstance(c, 'budget', 15, U(2)))).toBe('Leitung');
    expect(L(requiredInstance(c, 'budget', 70, U(3)))).toBe('Bereich');
    expect(requiredInstance(c, 'budget', 101, U(3))).toBe('VR');
  });
  it('ohne Bereich oder für die Leitung selbst entscheidet die Leitung', () => {
    expect(requiredInstance(null, 'priorisierung', 0, null)).toBe('GL');
    expect(requiredInstance(null, 'aufgabe', 0, { id:'GL', level:1 })).toBe('GL');
  });
  it('alle Typen der Tabelle sind in der Matrix', () => {
    ['aufgabe', 'zusage', 'priorisierung', 'freigabe', 'stopp', 'besetzung', 'ziel', 'einstellung', 'option', 'autonomie'].forEach(k => expect(AUTONOMY_MATRIX[k]).toBeTruthy());
  });
  it('Text beim Erfassen: «Entscheidet ihr» oder «Geht an …»', () => {
    expect(competenceText(checkCompetence(null, 'EINHEIT', 'priorisierung', 0, U(2)))).toBe('Entscheidet ihr');
    expect(competenceText(checkCompetence(null, 'EINHEIT', 'priorisierung', 0, U(1)))).toBe('Geht an Leitung');
    expect(competenceText(checkCompetence(null, 'GL', 'budget', 300, U(3)))).toBe('Geht an Verwaltungsrat');
  });
});

describe('Paket E: Aufstiegsregel als Hinweis', () => {
  it('eine knappe Wegmarke im letzten Quartal: Ziele nicht erfüllt', () => {
    const g = [{ ownerUnit:'CO', year:2026, milestones:[{ text:'a' }, { text:'b' }, { text:'c', status:'erreicht' }, { text:'d', status:'knapp' }] }];
    expect(ascentHint({ unitId:'CO', goals:g, deps:[], kpis:[], today:'2027-01-15' }).checks.find(c => c.id === 'ziele').ok).toBe(false);
  });
  // Jahresziel 2026 des Bereichs: Wegmarken Q3 und Q4 erreicht (die zwei Quartale vor Januar 2027)
  const goals = [{ ownerUnit:'CO', year:2026, milestones:[{ text:'a', status:'erreicht' }, { text:'b', status:'verfehlt' }, { text:'c', status:'erreicht' }, { text:'d', status:'erreicht' }] }];
  it('zwei Quartale erreicht, Zusagen gehalten, Kennzahl grün: erfüllt', () => {
    const r = ascentHint({ unitId:'CO', goals, deps:[{ ownerUnit:'CO', type:'liefert', neededBy:'2026-10-01', status:'erledigt' }], kpis:[{ owner:'CO', direction:'higher', actual:5, target:4, warn:3 }], today:'2027-01-15' });
    expect(r.ready).toBe(true);
  });
  it('eine verfehlte Zusage von zwei: nicht erfüllt, aber nur Hinweis', () => {
    const deps = [{ ownerUnit:'CO', type:'liefert', neededBy:'2026-10-01', status:'erledigt' }, { ownerUnit:'CO', type:'liefert', neededBy:'2026-10-01', status:'offen' }];
    const r = ascentHint({ unitId:'CO', goals, deps, kpis:[], today:'2027-01-15' });
    expect(r.ready).toBe(false);
    expect(r.checks.find(c => c.id === 'zusagen').ok).toBe(false);
  });
});

function needsFor(scenario, patch) {
  const D = buildDemo(T, DEFAULT_CADENCE, scenario);
  const org = patch ? { ...D.org, units:D.org.units.map(u => ({ ...u, ...(patch[u.id] || {}) })) } : D.org;
  applyOrg(org);
  const units = UNITS.filter(u => u.status !== 'geplant');
  const S = { cards:D.cards, initiatives:D.initiatives, ventures:D.ventures, goals:D.annualStrategy.goals, teilstrategien:D.teilstrategien, deps:D.deps, units, hfs:HFS, today:T, settings:{ riskDays:21, staleWeeks:4, capPeriod:'quarter' } };
  const P = { ...S, pipeline:{ deps:D.deps, criteria:{}, reviewers:{} }, decisions:D.decisions, ressorts:D.ressorts, tsReviews:[], strategy:D.annualStrategy, capabilities:CAPABILITIES, rules:DEFAULT_RULES, A:analyze(S), kpis:D.kpis, capPeriod:'quarter', agendaItems:[], competence:DEFAULT_COMPETENCE };
  const needs = decisionNeeds(P).filter(n => !n.id.startsWith('kpi:'));
  return { needs, D };
}
const ceoDecisions = (needs) => heuteItems({ persp:{ mode:'gl' }, needs, deps:[], cards:[], today:T }).filter(x => x.kind === 'beschluss');

describe('Paket E: Abnahme im Demo', () => {
  afterAll(() => applyOrg(DEFAULT_ORG));
  it('heute: drei Entscheide für den CEO, darunter «Aufstieg Change auf Stufe 2»', () => {
    const r = ceoDecisions(needsFor('heute').needs);
    expect(r).toHaveLength(3);
    expect(r.some(x => /Aufstieg/.test(x.title))).toBe(true);
  });
  it('Change auf Stufe 2: die Priorisierung wandert von der Leitung zum Bereich', () => {
    const before = needsFor('heute').needs.find(n => n.type === 'priorisierung' && n.unitId === 'CO');
    const after = needsFor('heute', { CO:{ autonomy:2 } }).needs.find(n => n.type === 'priorisierung' && n.unitId === 'CO');
    expect(before.instance).toBe('GL');
    expect(after.instance).toBe('EINHEIT');
    const co = heuteItems({ persp:{ mode:'unit', unitId:'CO' }, needs:[after], deps:[], cards:[], today:T });
    expect(co.some(x => x.kind === 'beschluss')).toBe(true);
  });
  it('heute nach dem Aufstieg: bei der Leitung bleiben Budget Umsetzung und die gefährdete Zusage der Administration (sie gefährdet ein Jahresziel)', () => {
    const after = needsFor('heute', { CO:{ autonomy:2 } }).needs.filter(n => ['GL', 'CEO', 'VR'].includes(n.instance) && n.type !== 'autonomie');
    expect(after.map(n => n.type).sort()).toEqual(['budget', 'priorisierung']);
    expect(after.find(n => n.type === 'priorisierung').title).toMatch(/^Priorisierung: Leitung braucht von Administration/);
  });
  it('in 3 Jahren: genau ein Entscheid für den CEO', () => {
    expect(ceoDecisions(needsFor('in3jahren').needs)).toHaveLength(1);
  });
});
