// ══ PULSE: TRÄGT DIE ORGANISATION DIE VERÄNDERUNG? ═══════════════
// Kurze Befragung im Strategie-Quartal entlang von sechs Dimensionen (Ambiflow D1 bis D6,
// öffentliche Namen; die Aussagen sind eigene Formulierungen für die Demo).
// Zwei Gruppen: Leitung und Organisation. Gezeigt wird die Diskrepanz.
//
// Datenschutz als Design:
// - Gespeichert werden nur Summen und Anzahl je Gruppe und Dimension, keine einzelnen Antworten.
// - Die Organisation wird erst ab fünf Antworten gezeigt (Mindestgruppe). Die Leitung ist eine
//   bekannte, kleine Gruppe und gibt ihre Sicht als Leitung ab; sie wird immer gezeigt.
// - Soziale Tragfähigkeit lässt sich nicht berechnen: Führend ist die Einschätzung der Beratung,
//   die Befragung ist ein Hinweis.
//
// strategy.pulses = [{ id, date, groups:{ leitung:{ n, sum:{D1..D6} }, organisation:{…} },
//                     assessment:{ D1..D6: { level, note } } }]

export const PULSE_DIMENSIONS = [
  { id:'D5', name:'Soziale Tragfähigkeit',            statement:'Unbequeme Themen lassen sich bei uns offen ansprechen.' },
  { id:'D1', name:'Engpass-Klarheit',                 statement:'Wir wissen, was uns im Moment am stärksten bremst.' },
  { id:'D2', name:'Wertschöpfungsfluss',              statement:'Arbeit fliesst ohne lange Wartezeiten zwischen den Bereichen.' },
  { id:'D3', name:'Balance heute und morgen',         statement:'Für das Geschäft von morgen bleibt verlässlich Zeit, auch wenn es im Tagesgeschäft eng wird.' },
  { id:'D4', name:'Informationsfluss und Entscheidung', statement:'Wichtige Entscheide fallen rasch, und alle wissen, wer entscheidet.' },
  { id:'D6', name:'Führungssystem',                   statement:'Unser Führungsrhythmus hilft uns, uns weiterzuentwickeln, nicht nur den Betrieb zu sichern.' },
];
export const DIM_IDS = PULSE_DIMENSIONS.map(d => d.id);
export const PULSE_SCALE = { min:1, max:5, labels:{ 1:'trifft nicht zu', 3:'teils', 5:'trifft voll zu' } };
export const MIN_GROUP = 5;
export const PULSE_GROUPS = { leitung:'Leitung', organisation:'Organisation' };
export const ASSESS_LEVELS = {
  traegt:        { label:'trägt',        status:'green' },
  teilweise:     { label:'trägt teilweise', status:'amber' },
  'traegt-nicht':{ label:'trägt nicht',  status:'red' },
};
// Ab dieser Differenz der Mittelwerte (Leitung minus Organisation) gilt eine Diskrepanz als deutlich
export const GAP_NOTABLE = 1;

const emptyGroup = () => ({ n:0, sum:Object.fromEntries(DIM_IDS.map(d => [d, 0])) });
export function newPulse({ id, date }) { return { id, date, groups:{ leitung:emptyGroup(), organisation:emptyGroup() }, assessment:{} }; }

export function validAnswers(answers) {
  return DIM_IDS.every(d => Number.isInteger(answers?.[d]) && answers[d] >= PULSE_SCALE.min && answers[d] <= PULSE_SCALE.max);
}

// Eine anonyme Antwort aufnehmen: nur Summen und Anzahl ändern sich
export function addAnswer(pulse, group, answers) {
  if (!PULSE_GROUPS[group] || !validAnswers(answers)) return pulse;
  const g = pulse.groups?.[group] || emptyGroup();
  return { ...pulse, groups:{ ...pulse.groups, [group]:{ n:g.n + 1, sum:Object.fromEntries(DIM_IDS.map(d => [d, (g.sum?.[d] || 0) + answers[d]])) } } };
}

// Ist die Gruppe sichtbar? Organisation erst ab Mindestgruppe
export function visible(pulse, group) {
  const n = pulse?.groups?.[group]?.n || 0;
  return group === 'leitung' ? n > 0 : n >= MIN_GROUP;
}

const r1 = (x) => Math.round(x * 10) / 10;
export function means(pulse, group) {
  if (!visible(pulse, group)) return null;
  const g = pulse.groups[group];
  return Object.fromEntries(DIM_IDS.map(d => [d, r1(g.sum[d] / g.n)]));
}

// Diskrepanz je Dimension: Leitung minus Organisation (positiv = Leitung sieht es besser)
export function discrepancy(pulse) {
  const l = means(pulse, 'leitung'), o = means(pulse, 'organisation');
  if (!l || !o) return null;
  return Object.fromEntries(DIM_IDS.map(d => [d, r1(l[d] - o[d])]));
}

export function largestGap(pulse) {
  const g = discrepancy(pulse);
  if (!g) return null;
  const [id, gap] = Object.entries(g).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  return { id, gap, dim:PULSE_DIMENSIONS.find(x => x.id === id) };
}

export function setAssessment(pulse, dim, patch) {
  return { ...pulse, assessment:{ ...(pulse.assessment || {}), [dim]:{ level:null, note:'', ...(pulse.assessment?.[dim] || {}), ...patch } } };
}

export function latestPulse(strategy, today) {
  return [...(strategy?.pulses || [])].filter(p => !today || p.date <= today).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}

export function upsertPulse(strategy, pulse) {
  const list = strategy?.pulses || [];
  return { ...strategy, pulses: list.some(p => p.id === pulse.id) ? list.map(p => p.id === pulse.id ? pulse : p) : [...list, pulse] };
}

// Für das Cockpit: Tragfähigkeit (Einschätzung der Beratung, führend) und Diskrepanz (Hinweis)
export function pulseSummary(pulse) {
  if (!pulse) return null;
  const a = pulse.assessment?.D5?.level;
  const gap = largestGap(pulse);
  const o = pulse.groups?.organisation?.n || 0;
  return {
    date:pulse.date,
    tragfaehigkeit: a ? { value:ASSESS_LEVELS[a].label, status:ASSESS_LEVELS[a].status } : { value:'nicht eingeschätzt', status:'amber' },
    diskrepanz: gap ? { value:`${gap.dim.name}: ${gap.gap > 0 ? '+' : ''}${gap.gap}`, status: Math.abs(gap.gap) >= GAP_NOTABLE ? 'amber' : 'green', dim:gap.id }
      : { value: o && o < MIN_GROUP ? `zu wenig Antworten (${o} von mindestens ${MIN_GROUP})` : 'keine Antworten', status:null },
    answers:{ leitung:pulse.groups?.leitung?.n || 0, organisation:o },
  };
}
