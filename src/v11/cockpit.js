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
