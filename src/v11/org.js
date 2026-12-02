import { C } from './theme.js';
import { companyOrg, COMPANY_HFS, COMPANY_CAPABILITIES } from './company.js';

// ══ ORGANISATION: Rollen, Handlungsfelder, Swimlanes, Spalten ════
// PERSONS und HFS sind im Admin änderbar. Die App ruft applyOrg() bei jedem Render
// vor den Kind-Komponenten auf; die Arrays werden in place ersetzt, damit alle
// bestehenden Stellen (PERSONS.map, person(id), hf(id)) ohne Umbau aktuell bleiben.

export const PERSON_COLORS = [C.teal, C.blue, C.coral, C.amber, C.violet, C.green, C.slate, C.navy];
export const HF_COLORS = [
  [C.teal, C.tealP], [C.blue, C.blueP], [C.green, C.greenP], [C.amber, C.amberP], [C.violet, C.violetP],
  [C.coral, C.coralP], [C.slate, C.slateP], [C.navy, C.navyP],
];

// ══ BEREICHE (UNITS) ═════════════════════════════════════════════
// Bereiche sind eigene Stammdaten. Personen gehören über unitIds (mit Anteil) zu Bereichen.
// level 1 = Leitung (Gesamtstrategie), level 2 = Bereich.
// status: aktiv | geplant · autonomy: Stufe 1–3 (nur aktive Bereiche der Ebene 2).
export const UNIT_KINDS = { gremium:'Gremium', bereich:'Bereich', ressort:'Bereich', segment:'Bereich', querschnitt:'Querschnitt' };
export const UNIT_STATUS = { aktiv:'aktiv', geplant:'geplant' };
export const DEFAULT_UNITS = companyOrg('heute').units;
export const UNIT_COLORS = { GL:C.navy, CO:C.teal, UM:C.blue, CK:C.violet, EC:C.amber, XC:C.coral, RD:C.green, AD:C.slate };
const UNIT_PALETTE = [C.navy, C.teal, C.green, C.blue, C.violet, C.amber, C.coral, C.slate];

// Leitungsmitglieder (gl:true) bilden das Gremium der Ebene 1.
export const DEFAULT_PERSONS = companyOrg('heute').persons;
export const DEFAULT_HFS = COMPANY_HFS;
export const DEFAULT_CAPABILITIES = COMPANY_CAPABILITIES;

export const DEFAULT_ORG = { units: DEFAULT_UNITS, persons: DEFAULT_PERSONS, hfs: DEFAULT_HFS, capabilities: DEFAULT_CAPABILITIES };

export const UNITS = [];
export const PERSONS = [];
export const HFS = [];
export const CAPABILITIES = [];

function decorateUnits(list) {
  return list.map((u, i) => ({ capacityFte:0, status:'aktiv', short:u.name, ...u, level:Number(u.level) === 1 ? 1 : 2, autonomy: Number(u.level) === 1 ? null : (u.autonomy == null ? null : Number(u.autonomy)), color: UNIT_COLORS[u.id] || UNIT_PALETTE[i % UNIT_PALETTE.length] }));
}
function decoratePersons(list) {
  return list.map((p, i) => {
    const unitIds = normalizeShares(p);
    return { gl:false, name:p.id, short:p.id, ...p, unitIds, unitId: unitIds[0]?.unitId || p.unitId || 'GL', color: PERSON_COLORS[i % PERSON_COLORS.length] };
  });
}
// Zugehörigkeit mit Anteilen; ältere Datensätze mit nur unitId erhalten 100 % dort.
export function normalizeShares(p) {
  const list = Array.isArray(p.unitIds) && p.unitIds.length ? p.unitIds : [{ unitId: p.unitId || 'GL', share: 100 }];
  return list.filter(x => x && x.unitId).map(x => ({ unitId: x.unitId, share: Number(x.share) || 0 }));
}
function decorateHfs(list) {
  return list.map((h, i) => {
    const [color, pale] = HF_COLORS[i % HF_COLORS.length];
    const num = (h.id.match(/\d+/) || [String(i + 1)])[0];
    return { ...h, color, pale, short:h.name, label:h.name, num };
  });
}

export function applyOrg(org) {
  const units = org?.units?.length ? org.units : DEFAULT_UNITS;
  const persons = org?.persons?.length ? org.persons : DEFAULT_PERSONS;
  const hfs = org?.hfs?.length ? org.hfs : DEFAULT_HFS;
  const caps = Array.isArray(org?.capabilities) ? org.capabilities : DEFAULT_CAPABILITIES;
  const ps = decoratePersons(persons);
  // Kapazität eines Bereichs = Summe der Anteile seiner Personen (Pensum 1,0 je Person, wenn nicht anders erfasst)
  UNITS.splice(0, UNITS.length, ...decorateUnits(units).map(u => ({ ...u, capacityFte: unitCapacityFrom(ps, u.id) })));
  PERSONS.splice(0, PERSONS.length, ...ps);
  HFS.splice(0, HFS.length, ...decorateHfs(hfs));
  CAPABILITIES.splice(0, CAPABILITIES.length, ...caps);
}
applyOrg(DEFAULT_ORG);

export function glMembers() { return PERSONS.filter(p => p.gl); }
export function unitsL2() { return UNITS.filter(u => u.level === 2); }
export function activeUnitsL2() { return UNITS.filter(u => u.level === 2 && u.status !== 'geplant'); }
export function glUnitId() { return (UNITS.find(u => u.level === 1) || UNITS[0])?.id; }
export function unit(id) { return UNITS.find(u => u.id === id) || { id: id || '?', name: id || 'Unbekannt', kind:'ressort', level:2, capacityFte:0, color:C.slate }; }
// Alle Personen mit einem Anteil im Bereich (Paket G)
export function personsOfUnit(uid) { return PERSONS.filter(p => shareOf(p, uid) > 0); }
// Anteil einer Person an einem Bereich, 0 bis 1
export function shareOf(p, uid) {
  const x = (p?.unitIds || normalizeShares(p || {})).find(s => s.unitId === uid);
  return x ? (Number(x.share) || 0) / 100 : 0;
}
export function personFte(p) { return p?.fte == null || p.fte === '' ? 1 : Number(p.fte) || 0; }
export function unitCapacityFrom(persons, uid) {
  const sum = persons.reduce((acc, p) => acc + personFte(p) * shareOf(p, uid), 0);
  return Math.round(sum * 100) / 100;
}
// Anteile einer Person ergeben zusammen 100 Prozent
export function sharesValid(p) {
  const list = normalizeShares(p);
  const ids = list.map(x => x.unitId);
  return list.length > 0 && new Set(ids).size === ids.length && list.every(x => x.share > 0) && list.reduce((a, x) => a + x.share, 0) === 100;
}
export function unitOfPerson(pid) { return PERSONS.find(p => p.id === pid)?.unitId || null; }

export function moderatorId() { return (PERSONS.find(p => p.mod) || glMembers()[0] || PERSONS[0])?.id; }

// ══ LAUFZEIT-EINSTELLUNGEN (Leitgedanke, Score, Formattitel) ══════
export const RT = { motto:'', scoreZiel:7, scoreMax:10, titles:{}, gremien:{} };
export function applyRuntime(next) { Object.assign(RT, next); }

// ══ KASKADE ══════════════════════════════════════════════════════
export const KASKADE_META = {
  hf:            { ebene:1, tier:1, label:'Handlungsfeld', color:C.teal,   horizon:'>1 Jahr',     ort:'Strategie-Quartal', icon:'🎯' },
  ziel:          { ebene:1, tier:1, label:'Ziel',    color:C.navy,   horizon:'1 Jahr',      ort:'Strategie-Quartal', icon:'🏁' },
  teilstrategie: { ebene:2, tier:2, label:'Teilstrategie', color:C.green,  horizon:'1 Jahr',      ort:'Teilstrategie-Phase',    icon:'🧩' },
  initiative:    { ebene:2, tier:2, label:'Vorhaben',    color:C.blue,   horizon:'3–12 Monate', ort:'Quartal',     icon:'🚀' },
  massnahme:     { ebene:3, tier:3, label:'Aufgabe',     color:C.amber,  horizon:'5–20 Tage',   ort:'Monthly',          icon:'🔧' },
  aktivitaet:    { ebene:4, tier:3, label:'Checkliste',     color:C.violet, horizon:'1–10 Tage',   ort:'Weekly',            icon:'✅' },
};

// Führungsebenen
export const TIER_META = {
  1: { short:'Leitung', label:'Gesamtstrategie',        who:'Leitung',        color:C.navy },
  2: { short:'Bereich', label:'Steuerung je Bereich',   who:'Bereichsleitung',         color:C.green },
  3: { short:'Team', label:'Umsetzung',    who:'Teams',                   color:C.amber },
};

// Vorhaben-Arten (8.3)
export const INI_KINDS = { intern:'Intern', produkt:'Produkt', pruefung:'Prüffeld' };
export const GATES = [
  { id:'exploration', label:'Exploration' }, { id:'entwicklung', label:'Entwicklung' }, { id:'freigabe', label:'Freigabe' },
  { id:'launch', label:'Launch' }, { id:'markt', label:'Im Markt' },
];
export const OUTCOMES = { offen:'offen', weiterverfolgen:'weiterverfolgen', beenden:'beenden' };

// ══ SWIMLANES ════════════════════════════════════════════════════
export const SWIMLANES = [
  { id:'gemeinsam',          label:'Gemeinsame Themen', sublabel:'Ganze Leitung · Geteilte Verantwortung · Gemeinsame Entscheidung', color:C.teal,  pale:C.tealP,  icon:'🤝', capacityKey:'gemeinsam' },
  { id:'ceo',                label:'CEO-Entscheidungen', sublabel:'Endentscheid beim CEO',              color:C.amber, pale:C.amberP, icon:'⭐', capacityKey:'ceo' },
  { id:'bereichsspezifisch', label:'Bereichsthemen',    sublabel:'Fachverantwortung im Bereich · Leitung informiert',                 color:C.blue,  pale:C.blueP,  icon:'ℹ️', capacityKey:'bereichsspezifisch' },
];

// Kapazitätskategorien und Grenzwerte (aus v8 unverändert)
export const CAPACITY_LIMITS = { intern:80, bereichsspezifisch:20, gemeinsam:80, ceo:null };
export const CAPACITY_TEMPLATE = { totalDays:20, intern:60, bereichsspezifisch:10, gemeinsam:25, ceo:5 };

export const COLS = [
  { id:'analyse',     label:'In Analyse',      color:C.violet, wip:3    },
  { id:'geplant',     label:'Geplant',         color:C.blue,   wip:3    },
  { id:'bearbeitung', label:'In Bearbeitung',  color:C.teal,   wip:3    },
  { id:'qualitaet',   label:'Qualitätscheck',  color:C.amber,  wip:3    },
  { id:'retro',       label:'Retrospektive',   color:C.coral,  wip:3    },
  { id:'done',        label:'Abgeschlossen ✓', color:C.green,  wip:null },
];
export const COL_NEXT = { analyse:'geplant', geplant:'bearbeitung', bearbeitung:'qualitaet', qualitaet:'retro', retro:'done' };

// Einfaches Board (Paket H): vier Spalten und drei Abschlussfragen. Sechs Spalten und
// sieben Prüfpunkte bleiben im Expertenmodus. Alte Spalten werden auf die vier abgebildet.
export const SIMPLE_COLS = [
  { id:'geplant',     label:'Geplant',   color:C.blue,  wip:null },
  { id:'bearbeitung', label:'In Arbeit', color:C.teal,  wip:null },
  { id:'qualitaet',   label:'Abschluss', color:C.amber, wip:null },
  { id:'done',        label:'Erledigt',  color:C.green, wip:null },
];
export const SIMPLE_NEXT = { analyse:'bearbeitung', geplant:'bearbeitung', bearbeitung:'qualitaet', qualitaet:'done', retro:'done' };
export const CLOSE_QUESTIONS = [
  { id:'documented',    label:'Ergebnis dokumentiert?' },
  { id:'nextSteps',     label:'Nächster Schritt klar?' },
  { id:'communication', label:'Betroffene informiert?' },
];
export function colsFor(expert) { return expert ? COLS : SIMPLE_COLS; }
export function nextColFor(expert) { return expert ? COL_NEXT : SIMPLE_NEXT; }
export function boardCol(col, expert) { return expert ? col : col === 'analyse' ? 'geplant' : col === 'retro' ? 'qualitaet' : col; }
export function boardColDef(col, expert) { const id = boardCol(col, expert); return colsFor(expert).find(c => c.id === id) || colDef(id); }
export function closeComplete(card) { return CLOSE_QUESTIONS.every(q => card?.closeChecks?.[q.id]); }

export const AKT_STATUS = [
  { id:'offen',     label:'Offen',      color:C.textSoft, bg:C.bg },
  { id:'in-arbeit', label:'In Arbeit',  color:C.blue,     bg:C.blueP },
  { id:'done',      label:'Erledigt ✓', color:C.green,    bg:C.greenP },
];

export const Q_ITEMS = [
  { id:'understood',    label:'Inhalte verstanden & akzeptiert' },
  { id:'documented',    label:'Ergebnisse vollständig dokumentiert' },
  { id:'decision',      label:'Entscheidung / Beschluss festgehalten' },
  { id:'delegation',    label:'Delegationsauftrag klar formuliert' },
  { id:'nextSteps',     label:'Nächste Schritte konkret definiert' },
  { id:'risks',         label:'Risiken identifiziert & adressiert' },
  { id:'communication', label:'Kommunikation an Betroffene geklärt' },
];

export const INI_STATUS = [
  { id:'idee',          label:'Idee',          color:C.violet },
  { id:'geplant',       label:'Geplant',       color:C.blue   },
  { id:'aktiv',         label:'Aktiv',         color:C.teal   },
  { id:'abgeschlossen', label:'Abgeschlossen', color:C.green  },
  { id:'pausiert',      label:'Pausiert',      color:C.slate  },
  { id:'gestoppt',      label:'Gestoppt',      color:C.coral  },
];
export const HIDDEN_INI_STATUS = ['pausiert', 'gestoppt'];

export const PORTFOLIO_DECISIONS = [
  { id:'weiter',        label:'Weiterführen',  color:C.teal,  icon:'▶',  status:'aktiv' },
  { id:'beschleunigen', label:'Beschleunigen', color:C.green, icon:'⏩', status:'aktiv' },
  { id:'pausieren',     label:'Pausieren',     color:C.slate, icon:'⏸️', status:'pausiert' },
  { id:'stoppen',       label:'Stoppen',       color:C.coral, icon:'⛔', status:'gestoppt' },
];

// ══ HELFER ═══════════════════════════════════════════════════════
const FALLBACK_PERSON = { id:'?', name:'Unbekannt', short:'?', role:'Unbekannt', area:'', color:C.slate };
const FALLBACK_HF = { id:'–', name:'Ohne Handlungsfeld', short:'–', label:'Ohne Handlungsfeld', color:C.slate, pale:C.slateP };

export function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
export function hf(id)        { return HFS.find(h => h.id === id) || FALLBACK_HF; }
export function person(id)    { return PERSONS.find(p => p.id === id) || { ...FALLBACK_PERSON, id: id || '?', name: id || 'Unbekannt', short: id || '?' }; }
export function personName(id) { return person(id).name; }
export function unitName(id) { return unit(id).short; }
export function colDef(id)    { return COLS.find(c => c.id === id) || COLS[0]; }
export function swimDef(id)   { return SWIMLANES.find(sl => sl.id === id) || SWIMLANES[0]; }
export function iniStatusDef(id) { return INI_STATUS.find(st => st.id === id) || INI_STATUS[2]; }
export function decisionDef(id)  { return PORTFOLIO_DECISIONS.find(d => d.id === id); }

export function allAktDone(card) {
  if (!card.aktivitaeten || card.aktivitaeten.length === 0) return true;
  return card.aktivitaeten.every(a => a.col === 'done');
}
export function allMassnahmenDone(ini, cards) {
  const iniCards = cards.filter(c => c.initiativeId === ini.id);
  if (iniCards.length === 0) return true;
  return iniCards.every(c => c.col === 'done');
}

// Kapazität eines Monats; fehlende Monate oder Personen erhalten die Vorlage
export function capacityFor(capacity, mk) {
  const month = capacity?.[mk] || {};
  return Object.fromEntries(PERSONS.map(p => [p.id, { ...CAPACITY_TEMPLATE, ...(month[p.id] || {}) }]));
}
export function capacityDays(cap) {
  const f = (pct) => parseFloat(((cap.totalDays * pct) / 100).toFixed(1));
  return { blocked:f(cap.intern), bs:f(cap.bereichsspezifisch), gemeinsam:f(cap.gemeinsam), ceo:f(cap.ceo || 0), available:f(100 - cap.intern) };
}
export function usedDays(cards, personId, swimlane) {
  return cards.filter(c => c.col !== 'done' && c.owner === personId && (!swimlane || c.swimlane === swimlane)).reduce((sum, c) => sum + (c.effort || 1), 0);
}
