// ══ JAHRESZIELE UND WEGMARKEN ════════════════════════════════════
// Kaskade: Handlungsfeld → Jahresziel → Vorhaben → Aufgabe.
// Ein Jahresziel gilt für ein Kalenderjahr und gehört zu genau einem Handlungsfeld
// (höchstens eines je Handlungsfeld und Jahr; ein Handlungsfeld darf ruhen).
// Die Quartale sind keine eigene Stufe, sondern Wegmarken des Jahresziels:
// milestones[0..3] = Q1..Q4, je { text, status, note }. Die Wegmarke Q4 ist das Jahresziel.
// Vorhaben erben das Handlungsfeld von ihrem Jahresziel.
import { monthOf, yearOf } from './config.js';

export const QUARTERS = [1, 2, 3, 4];
export const MILESTONE_STATUS = {
  offen:    { label:'offen' },
  erreicht: { label:'erreicht' },
  knapp:    { label:'knapp' },
  verfehlt: { label:'verfehlt' },
};
export const MILESTONE_ASSESS = ['erreicht', 'knapp', 'verfehlt'];

// Kalenderquartal und -jahr eines Datums
export function calQuarter(iso) { return Math.floor((monthOf(iso) - 1) / 3) + 1; }
export function calYear(iso) { return yearOf(iso); }
export function quarterKey(year, q) { return `Q${q} ${year}`; }
export function parseQuarterKey(k) { const m = /^Q([1-4]) (\d{4})$/.exec(k || ''); return m ? { q:Number(m[1]), year:Number(m[2]) } : null; }
export function nextQuarterOf(iso) { const q = calQuarter(iso), y = calYear(iso); return q === 4 ? { year:y + 1, q:1 } : { year:y, q:q + 1 }; }
export function prevQuarterOf(year, q) { return q === 1 ? { year:year - 1, q:4 } : { year, q:q - 1 }; }

export function emptyMilestones() { return QUARTERS.map(() => ({ text:'', status:'offen', note:'' })); }
export function milestonesOf(g) {
  const ms = Array.isArray(g?.milestones) ? g.milestones : [];
  return QUARTERS.map((q, i) => ({ text:'', status:'offen', note:'', ...(ms[i] || {}) }));
}
export function milestone(g, q) { return milestonesOf(g)[q - 1]; }

export function goalsOfYear(goals = [], year) { return goals.filter(g => Number(g.year) === Number(year)); }

// Laufende Wegmarke eines Jahresziels (nur im Jahr des Ziels)
export function currentMilestone(g, today) {
  if (Number(g?.year) !== calYear(today)) return null;
  const q = calQuarter(today);
  return { q, key:quarterKey(g.year, q), ...milestone(g, q) };
}

// Höchstens ein Jahresziel je Handlungsfeld und Jahr
export function canAddGoal(goals, year, hf, exceptId = null) {
  return !!hf && !goalsOfYear(goals, year).some(g => g.hf === hf && g.id !== exceptId);
}
export function freeHfs(goals, year, hfs = []) { return hfs.filter(h => canAddGoal(goals, year, h.id)); }

export function newGoal({ id, year, hf, text, ownerUnit = null, owner = null, kpiId = '', target = '', enablerId = null }) {
  const ms = emptyMilestones();
  ms[3].text = text || '';
  return { id, year:Number(year), hf, text:text || '', ownerUnit, owner, kpiId, target, enablerId, status:'offen', milestones:ms };
}

export function setMilestone(goals, goalId, q, patch) {
  return goals.map(g => {
    if (g.id !== goalId) return g;
    const ms = milestonesOf(g);
    ms[q - 1] = { ...ms[q - 1], ...patch };
    return { ...g, milestones:ms };
  });
}

// Handlungsfeld eines Vorhabens: vom Jahresziel geerbt, sonst das eigene (Altbestand)
export function hfOfIni(ini, goals = []) {
  const g = goals.find(x => x.id === ini?.goalId);
  return g?.hf || ini?.hf || null;
}

// Wegmarken eines Quartals über alle Jahresziele
export function milestonesOfQuarter(goals, year, q) {
  return goalsOfYear(goals, year).map(g => ({ goal:g, q, ...milestone(g, q) })).filter(x => x.text);
}

// Die beiden zuletzt abgeschlossenen Quartale vor «today»
export function lastClosedQuarters(today, n = 2) {
  const out = []; let cur = { year:calYear(today), q:calQuarter(today) };
  for (let i = 0; i < n; i++) { cur = prevQuarterOf(cur.year, cur.q); out.push(cur); }
  return out;
}

// Aufstieg: in den letzten zwei abgeschlossenen Quartalen sind alle Wegmarken
// der Jahresziele des Bereichs erreicht (und es gab in beiden Quartalen welche)
export function milestonesReached(goals, unitId, today) {
  const qs = lastClosedQuarters(today, 2);
  return qs.every(({ year, q }) => {
    const ms = milestonesOfQuarter(goals.filter(g => g.ownerUnit === unitId), year, q);
    return ms.length > 0 && ms.every(m => m.status === 'erreicht');
  });
}

// Wie viele Jahresziele sind auf Kurs zur laufenden Wegmarke?
export function goalsOnTrack(goals, today) {
  const cur = goalsOfYear(goals, calYear(today));
  return { total:cur.length, onTrack:cur.filter(g => ['auf-kurs', 'erreicht'].includes(g.status)).length, atRisk:cur.filter(g => ['gefaehrdet', 'verfehlt'].includes(g.status)).length };
}
