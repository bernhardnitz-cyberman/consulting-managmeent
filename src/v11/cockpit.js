// ══ COCKPIT DER LEITUNG ══════════════════════════════════════════
// Beantwortet für CEO und COO in fünf Minuten: Sind wir auf Kurs?
// Aufbau wie das Cockpit der ersten Version (Lage, Hauptkennzahlen, Indikatoren,
// Bereiche, Verlauf), zugeschnitten auf das Beratungsgeschäft:
//   Geschäft                 → verdienen wir richtig?
//   Abhängigkeit von Köpfen  → Key-Challenge des Horizonts Fundament
//   Aufbau der Bereiche      → Personen Ist gegen Ziel, Stufe, Lage
//   Zusammenarbeit           → Zusagen, Mandate über Bereiche, Entwicklung
import { kpiStatus } from './kpis.js';
import { shareOf } from './org.js';
import { autonomyOf } from './process.js';
import { goalsOnTrack } from './goals.js';
import { bottleneckOf, addressing } from './engpass.js';
import { balanceOf } from './balance.js';
import { parseISO, addDays, quarterLabel } from './config.js';
import { latestPulse, pulseSummary } from './pulse.js';

export const COCKPIT_SECTIONS = [
  { id:'geschaeft', title:'Geschäft', question:'Verdienen wir richtig?', kpis:['umsatzkopf', 'ebit', 'auslastung', 'wiederkehrend'] },
  { id:'koepfe', title:'Abhängigkeit von Köpfen', question:'Hängt die Firma an wenigen Personen?', kpis:['akquise', 'zweitebezug', 'segment'] },
  { id:'zusammenarbeit', title:'Zusammenarbeit und Entwicklung', question:'Arbeiten die Bereiche zusammen und bauen sie vor?', kpis:['zusagen', 'mehrbereich', 'wiederauftrag', 'entwicklung'] },
];
// Kennzahlen mit Verlauf als Grafik (Hauptkennzahlen des Geschäfts)
export const COCKPIT_TREND_KPIS = ['umsatzkopf', 'ebit', 'auslastung', 'zweitebezug'];

const LEITUNG_INSTANCES = ['GL', 'CEO', 'VR'];

export function isLeitung(persp) {
  return persp?.mode === 'gl' || (persp?.mode === 'person' && !!persp.isGl);
}

export function sectionKpis(kpis, section) {
  return section.kpis.map(id => kpis.find(k => k.id === id)).filter(Boolean);
}

// Signale für die Lage-Leiste: was braucht die Leitung jetzt?
export function cockpitSignals({ kpis = [], needs = [], deps = [] }) {
  const decisions = needs.filter(n => LEITUNG_INSTANCES.includes(n.instance));
  const atRisk = deps.filter(d => d.type !== 'blockiert' && d.status === 'gefaehrdet');
  const blockersToLeitung = deps.filter(d => d.type === 'blockiert' && d.status !== 'erledigt' && d.toKind === 'unit' && d.toId === 'GL');
  const critical = kpis.filter(k => kpiStatus(k) === 'red');
  return { decisions, atRisk, blockersToLeitung, critical };
}

// Aufbau je Bereich: Personen (Summe der Anteile), Ziel in drei Jahren, Stufe, Lage
export function buildUp({ units = [], persons = [], ressorts = {}, deps = [] }) {
  const rows = units.map(u => {
    const heads = Math.round(persons.reduce((acc, p) => acc + shareOf(p, u.id), 0) * 10) / 10;
    const active = u.status !== 'geplant';
    return {
      unitId: u.id, name: u.name, active,
      persons: heads, target: Number(u.targetPersons) || 0, carriedBy: u.carriedBy || null,
      autonomy: active ? autonomyOf(u) : 0, targetAutonomy: u.targetAutonomy ?? null,
      lage: active ? (ressorts[u.id]?.status || null) : null,
      atRisk: deps.filter(d => d.type !== 'blockiert' && d.status === 'gefaehrdet' && d.ownerUnit === u.id).length,
    };
  });
  const persons_ = Math.round(rows.reduce((a, r) => a + r.persons, 0) * 10) / 10;
  const target = rows.reduce((a, r) => a + r.target, 0);
  return { rows, total: { persons: persons_, target, pct: target ? Math.round(persons_ / target * 100) : 0 } };
}

// ══ FORTSCHRITT IN DREI PERSPEKTIVEN ═════════════════════════════
// führend: entstehen die Voraussetzungen? (Wegmarken, Zusagen, Entscheidungstempo, Engpass, Balance)
// Rückmeldung: wie erlebt die Organisation es? (Lage der Bereiche, Check-out, Pulse: Tragfähigkeit und Differenz)
// Ergebnis: nachlaufende Grössen (Umsatz pro Kopf, EBIT-Marge, Wiederbeauftragung, wiederkehrender Umsatz)
// Fortschritt zeigt sich dort, wo die drei Perspektiven zusammen betrachtet werden.

export const RESULT_KPIS = ['umsatzkopf', 'ebit', 'wiederauftrag', 'wiederkehrend'];
export const DECISION_DAYS = { green:14, amber:30 };

const days = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

// Tage vom Beschlussbedarf bis zum Beschluss (Median der letzten 180 Tage)
export function decisionSpeed(decisions = [], today, window = 180) {
  const from = addDays(today, -window);
  const xs = decisions.filter(d => d.needSince && d.date && d.date >= from && d.date <= today && d.kind !== 'kenntnisnahme').map(d => Math.max(0, days(d.needSince, d.date)));
  return { median:median(xs), n:xs.length };
}

export function perspectives({ goals = [], kpis = [], decisions = [], strategy = {}, initiatives = [], cards = [], ressorts = {}, units = [], scores = [], today }) {
  const g = goalsOnTrack(goals, today);
  const zus = kpis.find(k => k.id === 'zusagen');
  const sp = decisionSpeed(decisions, today);
  const bn = bottleneckOf(strategy, quarterLabel(today));
  const bnInis = addressing(bn, initiatives).length;
  const bal = balanceOf({ initiatives, cards, strategy });
  const ratio = g.total ? g.onTrack / g.total : 0;
  const fuehrend = [
    { id:'wegmarken', label:'Jahresziele auf Kurs zur Wegmarke', value:`${g.onTrack} von ${g.total}`, status: !g.total ? 'amber' : ratio >= 0.6 ? 'green' : ratio >= 0.4 ? 'amber' : 'red' },
    zus && { id:'zusagen', label:'Zusagen gehalten', value:`${zus.actual} %`, status:kpiStatus(zus) },
    { id:'entscheid', label:'Tage vom Bedarf bis zum Beschluss (Median)', value: sp.median == null ? '–' : `${sp.median} Tage`, detail: sp.n ? `${sp.n} Beschlüsse in 180 Tagen` : 'noch keine Daten', status: sp.median == null ? 'amber' : sp.median <= DECISION_DAYS.green ? 'green' : sp.median <= DECISION_DAYS.amber ? 'amber' : 'red' },
    { id:'engpass', label:'Engpass des Quartals bearbeitet', value: bn ? `${bnInis} Vorhaben` : 'nicht benannt', status: !bn ? 'red' : bnInis ? 'green' : 'amber' },
    { id:'balance', label:'Aufgaben für das Geschäft morgen', value:`${bal.work.pct} %`, detail:`Zielquote ${bal.target} %`, status: bal.work.pct >= bal.target ? 'green' : 'red' },
  ].filter(Boolean);
  const active = units.filter(u => u.status !== 'geplant');
  const lage = { green:0, amber:0, red:0 }; active.forEach(u => { const st = ressorts[u.id]?.status; if (lage[st] != null) lage[st]++; });
  const reported = lage.green + lage.amber + lage.red;
  const recent = scores.filter(x => x.date >= addDays(today, -120) && x.date <= today && Number.isFinite(Number(x.avg)));
  const co = recent.length ? Math.round(recent.reduce((a, x) => a + Number(x.avg), 0) / recent.length * 10) / 10 : null;
  const rueckmeldung = [
    { id:'lage', label:'Lage aus den Berichten der Bereiche', value: reported ? `${lage.green} auf Kurs, ${lage.amber} im Blick, ${lage.red} kritisch` : 'keine Berichte', status: !reported ? 'amber' : lage.red ? 'red' : lage.amber > lage.green ? 'amber' : 'green' },
    { id:'checkout', label:'Check-out der Sitzungen (Schnitt, 1 bis 10)', value: co == null ? '–' : String(co), detail: recent.length ? `${recent.length} Sitzungen in 120 Tagen` : 'noch keine Daten', status: co == null ? 'amber' : co >= 7 ? 'green' : co >= 5 ? 'amber' : 'red' },
    ...(() => { const ps = pulseSummary(latestPulse(strategy, today));
      if (!ps) return [{ id:'tragfaehigkeit', label:'Soziale Tragfähigkeit (Einschätzung der Beratung)', value:'kein Pulse', detail:'Pulse im Strategie-Quartal', status:'amber' }];
      return [
        { id:'tragfaehigkeit', label:'Soziale Tragfähigkeit (Einschätzung der Beratung)', value:ps.tragfaehigkeit.value, detail:`Pulse vom ${ps.date.split('-').reverse().join('.')}`, status:ps.tragfaehigkeit.status },
        { id:'diskrepanz', label:'Grösste Differenz Leitung zu Organisation', value:ps.diskrepanz.value, detail:`${ps.answers.leitung} + ${ps.answers.organisation} Antworten`, status:ps.diskrepanz.status },
      ]; })(),
  ];
  const ergebnis = RESULT_KPIS.map(id => kpis.find(k => k.id === id)).filter(Boolean).map(k => ({ id:k.id, label:k.label, value:`${k.actual} ${k.unit}`, status:kpiStatus(k), kpi:k }));
  return { fuehrend, rueckmeldung, ergebnis };
}
