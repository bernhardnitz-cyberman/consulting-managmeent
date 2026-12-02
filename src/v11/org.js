import { C } from './theme.js';

// ══ ORGANISATION: Rollen, Handlungsfelder, Swimlanes, Spalten ════
// PERSONS und HFS sind im Admin änderbar. Die App ruft applyOrg() bei jedem Render
// vor den Kind-Komponenten auf; die Arrays werden in place ersetzt, damit alle
// bestehenden Stellen (PERSONS.map, person(id), hf(id)) ohne Umbau aktuell bleiben.

export const PERSON_COLORS = [C.teal, C.blue, C.coral, C.amber, C.violet, C.green, C.slate, C.navy];
export const HF_COLORS = [
  [C.teal, C.tealP], [C.blue, C.blueP], [C.green, C.greenP], [C.amber, C.amberP], [C.violet, C.violetP],
  [C.coral, C.coralP], [C.slate, C.slateP], [C.navy, C.navyP],
];

// ══ EINHEITEN (UNITS) ════════════════════════════════════════════
// Einheiten sind eigene Stammdaten. Personen gehören zu Einheiten (unitId).
// level 1 = Gremium der Gesamtstrategie (GL), level 2 = Einheit mit Teilstrategie.
export const UNIT_KINDS = { gremium:'Gremium', ressort:'Ressort', segment:'Segment', querschnitt:'Querschnittsfunktion' };
export const DEFAULT_UNITS = [
  { id:'GL', name:'Geschäftsleitung',              kind:'gremium',     level:1, lead:'CEO', capacityFte:3 },
  { id:'NE', name:'Netze & Infrastruktur',         kind:'ressort',     level:2, lead:'NE',  capacityFte:12 },
  { id:'EP', name:'Energie, Produktion & Handel',  kind:'ressort',     level:2, lead:'EP',  capacityFte:8 },
  { id:'MK', name:'Markt & Kunden',                kind:'segment',     level:2, lead:'MK',  capacityFte:10 },
  { id:'FD', name:'Finanzen & Digital',            kind:'querschnitt', level:2, lead:'FD',  capacityFte:6 },
];
export const UNIT_COLORS = { GL:C.navy, NE:C.teal, EP:C.green, MK:C.blue, FD:C.violet };
const UNIT_PALETTE = [C.navy, C.teal, C.green, C.blue, C.violet, C.amber, C.coral, C.slate];

// GL-Mitglieder (gl:true) bilden das Gremium: Qualitätscheck, Ziel-Abfrage, Moderation.
// Teammitglieder (gl:false) tragen Massnahmen und Aktivitäten auf Ebene 3.
export const DEFAULT_PERSONS = [
  { id:'CEO', unitId:'GL', gl:true, role:'Vorsitz der Geschäftsleitung',   area:'Strategie · Eigentümer & VR · Regulierung · Kommunikation · Personal', mod:true },
  { id:'NE',  unitId:'NE', gl:true, role:'Leitung Netze & Infrastruktur',  area:'Verteilnetz · Netzplanung · Messwesen/Smart Meter · Versorgungssicherheit' },
  { id:'EP',  unitId:'EP', gl:true, role:'Leitung Energie, Produktion & Handel', area:'Eigenproduktion · Beschaffung · Portfolio- und Risikomanagement' },
  { id:'MK',  unitId:'MK', gl:true, role:'Leitung Markt & Kunden',         area:'Vertrieb · Grundversorgung · Energiedienstleistungen · Kundenservice' },
  { id:'FD',  unitId:'FD', gl:true, role:'Leitung Finanzen & Digital',     area:'Finanzen · Controlling · ICT · Cyber-Sicherheit · Datenmanagement' },
  { id:'NPL', unitId:'NE', gl:false, role:'Leitung Netzplanung',            area:'Netzplanung, Anschlussgesuche' },
  { id:'MES', unitId:'NE', gl:false, role:'Leitung Messwesen',              area:'Smart Meter, Messdaten' },
  { id:'PRO', unitId:'EP', gl:false, role:'Leitung Produktion',             area:'Wasserkraft, PV-Anlagen' },
  { id:'HAN', unitId:'EP', gl:false, role:'Leitung Beschaffung & Handel',   area:'Beschaffung, Risikomanagement' },
  { id:'VTR', unitId:'MK', gl:false, role:'Leitung Vertrieb',               area:'Produkte, LEG, Grundversorgung' },
  { id:'EDL', unitId:'MK', gl:false, role:'Leitung Energiedienstleistungen',area:'Effizienzprogramme, Wärme' },
  { id:'ICT', unitId:'FD', gl:false, role:'Leitung ICT & Cyber',            area:'Informatik, OT-Sicherheit' },
  { id:'CTR', unitId:'FD', gl:false, role:'Leitung Controlling',            area:'Finanzplanung, Abrechnung' },
];

export const DEFAULT_HFS = [
  { id:'HF1', name:'Versorgungssicherheit & Netz',          focus:'Netzausbau für dezentrale Einspeisung, Resilienz, Winterversorgung, Smart-Meter-Rollout' },
  { id:'HF2', name:'Dekarbonisierung & Produktion',         focus:'Ausbau erneuerbare Eigenproduktion, Speicher, Wärmeverbünde' },
  { id:'HF3', name:'Markt & Kunden',                        focus:'Vorbereitung auf mögliche Marktöffnung, Produkte, lokale Elektrizitätsgemeinschaften (LEG), Kundenbindung' },
  { id:'HF4', name:'Regulierung & Effizienz',               focus:'Umsetzung Stromversorgungsgesetz/Mantelerlass: Effizienzziele, Grundversorgung, Tarife, Kosteneffizienz' },
  { id:'HF5', name:'Digitalisierung, Cyber & Organisation', focus:'Daten und Prozesse, Cyber-Resilienz kritischer Infrastruktur, Fachkräfte und Führung' },
];

export const DEFAULT_CAPABILITIES = [
  { id:'cap1', name:'Netzplanung und -ausbau' },
  { id:'cap2', name:'Netzanschluss dezentraler Anlagen' },
  { id:'cap3', name:'Mess- und Smart-Meter-Daten' },
  { id:'cap4', name:'Kundendaten und Abrechnung' },
  { id:'cap5', name:'Flexibilitätsmanagement' },
  { id:'cap6', name:'Produktentwicklung' },
  { id:'cap7', name:'Projektabwicklung Anlagenbau' },
  { id:'cap8', name:'Portfolio- und Risikomanagement' },
  { id:'cap9', name:'Cyber-Resilienz' },
  { id:'cap10', name:'Fachkräftegewinnung' },
];

export const DEFAULT_ORG = { units: DEFAULT_UNITS, persons: DEFAULT_PERSONS, hfs: DEFAULT_HFS, capabilities: DEFAULT_CAPABILITIES };

export const UNITS = [];
export const PERSONS = [];
export const HFS = [];
export const CAPABILITIES = [];

function decorateUnits(list) {
  return list.map((u, i) => ({ capacityFte:0, ...u, level:Number(u.level) === 1 ? 1 : 2, color: UNIT_COLORS[u.id] || UNIT_PALETTE[i % UNIT_PALETTE.length] }));
}
function decoratePersons(list) {
  return list.map((p, i) => ({ unitId:'GL', gl:false, ...p, color: PERSON_COLORS[i % PERSON_COLORS.length] }));
}
function decorateHfs(list) {
  return list.map((h, i) => {
    const [color, pale] = HF_COLORS[i % HF_COLORS.length];
    const num = (h.id.match(/\d+/) || [String(i + 1)])[0];
    return { ...h, color, pale, short:`HF ${num}`, label:`HF ${num} · ${h.name}` };
  });
}

export function applyOrg(org) {
  const units = org?.units?.length ? org.units : DEFAULT_UNITS;
  const persons = org?.persons?.length ? org.persons : DEFAULT_PERSONS;
  const hfs = org?.hfs?.length ? org.hfs : DEFAULT_HFS;
  const caps = Array.isArray(org?.capabilities) ? org.capabilities : DEFAULT_CAPABILITIES;
  UNITS.splice(0, UNITS.length, ...decorateUnits(units));
  PERSONS.splice(0, PERSONS.length, ...decoratePersons(persons));
  HFS.splice(0, HFS.length, ...decorateHfs(hfs));
  CAPABILITIES.splice(0, CAPABILITIES.length, ...caps);
}
applyOrg(DEFAULT_ORG);

export function glMembers() { return PERSONS.filter(p => p.gl); }
export function unitsL2() { return UNITS.filter(u => u.level === 2); }
export function glUnitId() { return (UNITS.find(u => u.level === 1) || UNITS[0])?.id; }
export function unit(id) { return UNITS.find(u => u.id === id) || { id: id || '?', name: id || 'Unbekannt', kind:'ressort', level:2, capacityFte:0, color:C.slate }; }
export function personsOfUnit(uid) { return PERSONS.filter(p => p.unitId === uid); }
export function unitOfPerson(pid) { return PERSONS.find(p => p.id === pid)?.unitId || null; }

export function moderatorId() { return (PERSONS.find(p => p.mod) || glMembers()[0] || PERSONS[0])?.id; }

// ══ LAUFZEIT-EINSTELLUNGEN (Leitgedanke, Score, Formattitel) ══════
export const RT = { motto:'', scoreZiel:7, scoreMax:10, titles:{}, gremien:{} };
export function applyRuntime(next) { Object.assign(RT, next); }

// ══ KASKADE ══════════════════════════════════════════════════════
export const KASKADE_META = {
  hf:            { ebene:1, tier:1, label:'Handlungsfeld', color:C.teal,   horizon:'>1 Jahr',     ort:'Jahres-Strategiereview', icon:'🎯' },
  ziel:          { ebene:1, tier:1, label:'Jahresziel',    color:C.navy,   horizon:'1 Jahr',      ort:'Jahres-Strategiereview', icon:'🏁' },
  teilstrategie: { ebene:2, tier:2, label:'Teilstrategie', color:C.green,  horizon:'1 Jahr',      ort:'Teilstrategie-Phase',    icon:'🧩' },
  initiative:    { ebene:2, tier:2, label:'Initiative',    color:C.blue,   horizon:'3–12 Monate', ort:'Halbjahr / Quartal',     icon:'🚀' },
  massnahme:     { ebene:3, tier:3, label:'Massnahme',     color:C.amber,  horizon:'5–20 Tage',   ort:'Monatstreffen',          icon:'🔧' },
  aktivitaet:    { ebene:4, tier:3, label:'Aktivität',     color:C.violet, horizon:'1–10 Tage',   ort:'Wochenrunde',            icon:'✅' },
};

// Führungsebenen
export const TIER_META = {
  1: { short:'E1', label:'Gesamtstrategie',        who:'Geschäftsleitung',        color:C.navy },
  2: { short:'E2', label:'Steuerung je Einheit',   who:'Einheitsleitung',         color:C.green },
  3: { short:'E3', label:'Operative Umsetzung',    who:'Teams',                   color:C.amber },
};

// Initiativen-Arten (8.3)
export const INI_KINDS = { intern:'Intern', produkt:'Produkt', pruefung:'Prüffeld' };
export const GATES = [
  { id:'exploration', label:'Exploration' }, { id:'entwicklung', label:'Entwicklung' }, { id:'freigabe', label:'Freigabe' },
  { id:'launch', label:'Launch' }, { id:'markt', label:'Im Markt' },
];
export const OUTCOMES = { offen:'offen', weiterverfolgen:'weiterverfolgen', beenden:'beenden' };

// ══ SWIMLANES ════════════════════════════════════════════════════
export const SWIMLANES = [
  { id:'gemeinsam',          label:'Gemeinsame Themen', sublabel:'Gesamt-GL · Geteilte Verantwortung · Gemeinsame Entscheidung', color:C.teal,  pale:C.tealP,  icon:'🤝', capacityKey:'gemeinsam' },
  { id:'ceo',                label:'CEO-Entscheidungen', sublabel:'Endentscheid beim Vorsitz der Geschäftsleitung',              color:C.amber, pale:C.amberP, icon:'⭐', capacityKey:'ceo' },
  { id:'bereichsspezifisch', label:'Bereichsthemen',    sublabel:'Fachverantwortung im Bereich · GL informiert',                 color:C.blue,  pale:C.blueP,  icon:'ℹ️', capacityKey:'bereichsspezifisch' },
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
const FALLBACK_PERSON = { id:'?', role:'Unbekannt', area:'', color:C.slate };
const FALLBACK_HF = { id:'–', name:'Ohne Handlungsfeld', short:'–', label:'Ohne Handlungsfeld', color:C.slate, pale:C.slateP };

export function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
export function hf(id)        { return HFS.find(h => h.id === id) || FALLBACK_HF; }
export function person(id)    { return PERSONS.find(p => p.id === id) || { ...FALLBACK_PERSON, id: id || '?' }; }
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
