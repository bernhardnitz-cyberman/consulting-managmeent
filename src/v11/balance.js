// ══ BALANCE «GESCHÄFT HEUTE» UND «GESCHÄFT MORGEN» ═══════════════
// Jedes Vorhaben hat einen Modus: heute (Exploitation) oder morgen (Exploration:
// neue Felder, neue Fähigkeiten, Piloten). Die Leitung setzt eine Zielquote für
// «morgen» (strategy.balanceTarget, Prozent). Gemessen wird zweimal:
//   Plan        = Anteil am Budget der laufenden Vorhaben
//   Wirklichkeit = Anteil an den offenen Aufgabentagen (Aufwand, Standard 1 Tag)
// Schutz als Design: Liegt einer der Anteile unter der Zielquote, entsteht ein
// Beschlussbedarf der Leitung. Budget und Modus eines Vorhabens «morgen» werden im
// Formular nicht gesenkt, nur über einen Beschluss.

export const DEFAULT_BALANCE_TARGET = 20;
export const MODES = { heute:'Geschäft heute', morgen:'Geschäft morgen' };
const ACTIVE = ['aktiv', 'geplant'];

export function iniMode(ini) { return ini?.mode === 'morgen' ? 'morgen' : 'heute'; }
export function balanceTarget(strategy) { const t = Number(strategy?.balanceTarget); return Number.isFinite(t) && t >= 0 ? t : DEFAULT_BALANCE_TARGET; }

const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
export function balanceOf({ initiatives = [], cards = [], strategy }) {
  const act = initiatives.filter(i => ACTIVE.includes(i.status));
  const morgen = act.filter(i => iniMode(i) === 'morgen');
  const ids = new Set(morgen.map(i => i.id));
  const actIds = new Set(act.map(i => i.id));
  const bTotal = act.reduce((a, i) => a + (Number(i.budget) || 0), 0);
  const bMorgen = morgen.reduce((a, i) => a + (Number(i.budget) || 0), 0);
  const open = cards.filter(c => c.col !== 'done' && actIds.has(c.initiativeId));
  const eff = (c) => Number(c.effort) || 1;
  const wTotal = open.reduce((a, c) => a + eff(c), 0);
  const wMorgen = open.filter(c => ids.has(c.initiativeId)).reduce((a, c) => a + eff(c), 0);
  const target = balanceTarget(strategy);
  const budget = { morgen:bMorgen, total:bTotal, pct:pct(bMorgen, bTotal) };
  const work = { morgen:wMorgen, total:wTotal, pct:pct(wMorgen, wTotal) };
  return { target, budget, work, morgen, below: budget.pct < target || work.pct < target };
}

// Beschlussbedarf der Leitung, wenn die Balance unter die Zielquote fällt (einmal je Quartal)
export function balanceNeed(b, quarterKey, today) {
  if (!b.below) return null;
  const parts = [b.budget.pct < b.target && `Budget ${b.budget.pct} %`, b.work.pct < b.target && `Aufgaben ${b.work.pct} %`].filter(Boolean).join(', ');
  return { id:`balance:${quarterKey}`, title:`Geschäft morgen unter der Zielquote von ${b.target} % (${parts})`, source:'Balance heute und morgen', since:today,
    instance:'GL', unitId:'GL', type:'priorisierung', urgent:true, context:{ balance:{ budget:b.budget.pct, work:b.work.pct, target:b.target } }, useCase:'UC2' };
}

// Schutz: darf ein Vorhaben so geändert werden? (Modus und Budget von «morgen» nur über Beschluss)
export function protectedChange(before, after) {
  if (!before || iniMode(before) !== 'morgen') return null;
  if (iniMode(after) !== 'morgen') return 'Ein Vorhaben «Geschäft morgen» wird nur über einen Beschluss der Leitung zu «Geschäft heute».';
  if ((Number(after.budget) || 0) < (Number(before.budget) || 0)) return 'Das Budget eines Vorhabens «Geschäft morgen» sinkt nur über einen Beschluss der Leitung.';
  return null;
}
