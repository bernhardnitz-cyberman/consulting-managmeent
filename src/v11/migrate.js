// ══ MIGRATION v9 → v10 (Briefing 4.5) ════════════════════════════
// Einmalig beim ersten Start mit leerem board10:-Speicher. v9-Daten bleiben unverändert erhalten.
import { DEFAULT_UNITS, DEFAULT_PERSONS, DEFAULT_CAPABILITIES } from './org.js';
import { addDays } from './config.js';

const V9 = 'board9e:v1:';
const V9_KEYS = ['org', 'kpis', 'cadence', 'admin', 'cards', 'initiatives', 'sessions', 'scores', 'capacity', 'ressorts', 'annualStrategy', 'halfYearReviews', 'termine', 'monthFocus', 'demoToday'];

export function readV9(ls) {
  if (!ls) return null;
  const out = {};
  let found = false;
  V9_KEYS.forEach(k => {
    const raw = ls.getItem(V9 + k);
    if (raw != null) { try { out[k] = JSON.parse(raw); found = true; } catch { /* defekter Eintrag wird übersprungen */ } }
  });
  return found ? out : null;
}

// Wandelt v9-Daten um. demo = vollständige v10-Demo, aus der fehlende Teile ergänzt werden.
export function migrateV9(v9, demo, todayISO) {
  const unitIds = new Set(DEFAULT_UNITS.map(u => u.id));
  const v9Persons = v9.org?.persons?.length ? v9.org.persons : DEFAULT_PERSONS.filter(p => p.gl);
  // Personen den Einheiten gleicher ID zuordnen, übrige (z. B. CEO) der GL
  const persons = [
    ...v9Persons.map(p => ({ ...p, unitId: unitIds.has(p.id) ? p.id : 'GL', gl:true })),
    ...DEFAULT_PERSONS.filter(p => !p.gl && !v9Persons.some(x => x.id === p.id)),
  ];
  const personUnit = Object.fromEntries(persons.map(p => [p.id, p.unitId]));
  const strategy = v9.annualStrategy || demo.annualStrategy;
  const year = strategy.year;

  const initiatives = (v9.initiatives || demo.initiatives).map(i => {
    const unitId = personUnit[i.owner] || 'GL';
    return { kind:'intern', gate:null, outcome:null, postLaunchKpi:null, capabilities:[], nachhaltigkeit:false, nachhaltigkeitBezug:'', verzoegert:false, participatingUnits:[], ...i, unitId, tsId:`TS-${unitId}-${year}` };
  });
  // Automatisch erzeugte Teilstrategien (Status «entwurf»): goalId der Initiativen → contributions
  const tsUnits = [...new Set(['NE', 'EP', 'MK', 'FD', ...initiatives.map(i => i.unitId)])];
  const teilstrategien = tsUnits.map(u => ({
    id:`TS-${u}-${year}`, unitId:u, year, leitsatz:'', status:'entwurf', reviewedAt:null, ownPriorities:[], resourcePlan:{ fteCommitted:0, budget:0 },
    contributions:[...new Set(initiatives.filter(i => i.unitId === u && i.goalId).map(i => i.goalId))].map(goalId => ({ goalId, contributionText:'', kpiId:null, target:null })),
  }));
  const cards = (v9.cards || demo.cards).map(c => {
    const due = c.dueDate || addDays(c.created || todayISO, 30);
    return { fteDemand: Math.round(((c.effort || 1) / 20) * 10) / 10, verzoegert:false, nachhaltigkeit:false, nachhaltigkeitBezug:'', ...c,
      unitId: c.unitId || personUnit[c.owner] || initiatives.find(i => i.id === c.initiativeId)?.unitId || 'GL', dueDate:due, baselineDue:c.baselineDue || due };
  });
  const ressorts = Object.fromEntries(Object.entries(v9.ressorts || {}).map(([pid, r]) => [personUnit[pid] || pid, {
    period: todayISO.slice(0, 7), status:r.status || 'amber', highlights:r.highlights || '', risiken:r.risiken || '', dismissed:[],
    entscheide: r.entscheid ? [{ id:`e-${pid}`, text:r.entscheid, urgent:!!r.entscheidUrgent, itemId:null, dependencyId:null }] : [],
  }]));
  // Demo-Abhängigkeiten nur, soweit beide Seiten existieren
  const ids = new Set([...cards.map(c => c.id), ...initiatives.map(i => i.id), ...(strategy.goals || []).map(g => g.id), 'HF1', 'HF2', 'HF3', 'HF4', 'HF5']);
  const deps = (demo.deps || []).filter(d => ids.has(d.fromId) && (d.toKind === 'unit' ? unitIds.has(d.toId) : ids.has(d.toId)));

  return {
    org: { units: DEFAULT_UNITS, persons, hfs: v9.org?.hfs, capabilities: DEFAULT_CAPABILITIES },
    kpis: v9.kpis, cadence: v9.cadence, admin: v9.admin, sessions: v9.sessions, scores: v9.scores, capacity: v9.capacity,
    annualStrategy: { ...strategy, goals:(strategy.goals || []).map(g => ({ ownerUnit: personUnit[initiatives.find(i => i.goalId === g.id)?.owner] || 'GL', ...g })) },
    halfYearReviews: v9.halfYearReviews, termine: v9.termine, monthFocus: v9.monthFocus, demoToday: v9.demoToday,
    initiatives, cards, ressorts, teilstrategien, deps, decisions: [],
    migrated: { at: todayISO, deps: deps.length, depsDemo: (demo.deps || []).length },
  };
}
