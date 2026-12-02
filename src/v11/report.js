import { CONFIG, formatDate } from './config.js';
import { HFS, UNITS, decisionDef, unit } from './org.js';
import { kpiStatus, fmtNum } from './kpis.js';
import { hfProgress } from './rollup.js';

// ══ BERICHTSENTWURF an Verwaltungsrat / Eigentümer ═══════════════
// Reiner Textbaustein aus den aktuellen Daten, ohne KI. Wird im Halbjahres-Review überarbeitet.

export function buildBoardReport({ period, todayISO, annualStrategy, initiatives, cards, kpis, review, ressorts, scores }) {
  const L = [];
  const as = annualStrategy || {};
  L.push(`Bericht der Geschäftsleitung an den Verwaltungsrat · ${period}`);
  L.push(`${CONFIG.orgName} · Stand ${formatDate(todayISO)} · ENTWURF`);
  L.push('');
  if (as.leitgedanke) L.push(`Leitgedanke ${as.year}: «${as.leitgedanke}»`);
  const last = scores?.[scores.length - 1];
  if (last) L.push(`Ziel-Abfrage GL (zuletzt ${formatDate(last.date)}): Ø ${fmtNum(last.avg, 1)} von 10`);
  L.push('');

  L.push('1. Stand der Handlungsfelder');
  HFS.forEach(h => {
    const p = hfProgress(h.id, initiatives, cards);
    const goals = (as.goals || []).filter(g => g.hf === h.id);
    const risk = goals.filter(g => g.status === 'gefaehrdet').length;
    L.push(`- ${h.label}: ${p.pct} % der Massnahmen abgeschlossen (${p.done}/${p.total}), ${goals.length} Jahresziel(e)${risk ? `, davon ${risk} gefährdet` : ''}.`);
  });
  L.push('');

  L.push('2. Portfolio-Entscheide');
  const dec = (review?.portfolioDecisions || []).filter(d => d.decision);
  if (!dec.length) L.push('- Noch keine Entscheide erfasst.');
  ['beschleunigen', 'pausieren', 'stoppen', 'weiter'].forEach(kind => {
    const list = dec.filter(d => d.decision === kind);
    if (!list.length) return;
    const def = decisionDef(kind);
    if (kind === 'weiter') { L.push(`- ${def.label}: ${list.length} Initiative(n).`); return; }
    list.forEach(d => {
      const ini = initiatives.find(i => i.id === d.initiativeId);
      L.push(`- ${def.label}: ${ini?.title || d.initiativeId}${d.rationale ? ` – ${d.rationale}` : ''}`);
    });
  });
  L.push('');

  L.push('3. Kennzahlen mit Abweichung');
  const off = (kpis || []).filter(k => kpiStatus(k) !== 'green');
  if (!off.length) L.push('- Alle Kennzahlen im Zielbereich.');
  off.forEach(k => L.push(`- ${k.label}: ${fmtNum(k.actual, k.decimals)} ${k.unit} (${kpiStatus(k) === 'red' ? 'kritisch' : 'im Blick'}), verantwortlich ${k.owner === 'alle' ? 'alle Bereiche' : unit(k.owner).name}.`));
  L.push('');

  L.push('4. Ressourcen');
  L.push(review?.resourceNotes ? `- ${review.resourceNotes}` : '- Keine besonderen Hinweise erfasst.');
  L.push('');

  L.push('5. Entscheidungs- und Informationsbedarf');
  const urgent = UNITS.flatMap(u => ((ressorts?.[u.id] || {}).entscheide || []).map(e => [u, e]));
  if (!urgent.length) L.push('- Kein Entscheidungsbedarf gemeldet.');
  urgent.forEach(([u, e]) => L.push(`- ${e.urgent ? 'Entscheid' : 'Zur Kenntnis'} (${u.name}): ${e.text}`));
  L.push('');
  L.push('Alle Werte im Prototyp sind fiktiv.');
  return L.join('\n');
}
