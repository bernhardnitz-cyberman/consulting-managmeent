// ══ FORTSCHRITTS-ROLLUP ══════════════════════════════════════════
// Anteil abgeschlossener Massnahmen je Initiative, je Jahresziel und je Handlungsfeld.
// Massnahmen gestoppter Initiativen zählen nicht mit.

function pct(done, total) { return total ? Math.round((done / total) * 100) : 0; }

function stoppedIds(initiatives) { return new Set(initiatives.filter(i => i.status === 'gestoppt').map(i => i.id)); }

export function initiativeProgress(ini, cards) {
  const list = cards.filter(c => c.initiativeId === ini.id);
  const done = list.filter(c => c.col === 'done').length;
  return { done, total: list.length, pct: pct(done, list.length) };
}

export function goalProgress(goal, initiatives, cards) {
  const inis = initiatives.filter(i => i.goalId === goal.id && i.status !== 'gestoppt');
  const ids = new Set(inis.map(i => i.id));
  const list = cards.filter(c => ids.has(c.initiativeId));
  const done = list.filter(c => c.col === 'done').length;
  return { initiatives: inis.length, done, total: list.length, pct: pct(done, list.length) };
}

export function hfProgress(hfId, initiatives, cards) {
  const stopped = stoppedIds(initiatives);
  const list = cards.filter(c => c.hf === hfId && !stopped.has(c.initiativeId));
  const done = list.filter(c => c.col === 'done').length;
  const inis = initiatives.filter(i => i.hf === hfId);
  return {
    initiatives: inis.length,
    initiativesDone: inis.filter(i => i.status === 'abgeschlossen').length,
    done, total: list.length, pct: pct(done, list.length),
  };
}
