// ══ OPTIONEN (Paket H) ═══════════════════════════════════════════
// Ohne Expertenmodus drei Phasen und ein Entscheidpunkt je Option:
// Idee (P1, P2) → Pilot (P3, P4) → Bereich (P5 oder umgewandelt).
// Am Entscheidpunkt: weiter (in die nächste Phase), halten (neuer Termin) oder beenden.
import { addDays } from './config.js';

export const OPTION_PHASES = [
  { id:'idee',    label:'Idee',    question:'Lohnt es sich, das im Kleinen zu prüfen?', phases:['P1', 'P2'], entry:'P1' },
  { id:'pilot',   label:'Pilot',   question:'Trägt es sich mit echten Kunden?',          phases:['P3', 'P4'], entry:'P3' },
  { id:'bereich', label:'Bereich', question:'Läuft es als eigener Bereich?',              phases:['P5'],       entry:'P5' },
];
export const OPTION_DECISIONS = { weiter:'weiter', halten:'halten', beenden:'beenden' };
export const OPTION_HOLD_DAYS = 90;

export function optionPhase(v) {
  if (v.status === 'umgewandelt') return 'bereich';
  return (OPTION_PHASES.find(p => p.phases.includes(v.phase)) || OPTION_PHASES[0]).id;
}
export function nextOptionPhase(v) {
  const i = OPTION_PHASES.findIndex(p => p.id === optionPhase(v));
  return OPTION_PHASES[i + 1] || null;
}
// Wer entscheidet: der Schritt in den Bereich ist «Option wird Bereich» (immer Leitung), sonst Freigabe
export function optionDecisionType(v) { return nextOptionPhase(v)?.id === 'bereich' ? 'option' : 'freigabe'; }

export function decideOption(v, decision, { today, note = '' }) {
  const entry = { date:today, decision, note, from:optionPhase(v) };
  const history = [...(v.simpleDecisions || []), entry];
  if (decision === 'beenden') return { ...v, status:'beendet', nextGateDue:null, simpleDecisions:history };
  if (decision === 'halten') return { ...v, status:'gehalten', holdCount:(v.holdCount || 0) + 1, nextGateDue:addDays(today, OPTION_HOLD_DAYS), simpleDecisions:history };
  const nx = nextOptionPhase(v);
  if (!nx) return { ...v, simpleDecisions:history };
  return { ...v, phase:nx.entry, phaseSince:today, status: nx.id === 'bereich' ? 'umgewandelt' : 'aktiv', convertedAt: nx.id === 'bereich' ? today : v.convertedAt,
    nextGateDue: nx.id === 'bereich' ? null : addDays(today, 180), simpleDecisions:history };
}
