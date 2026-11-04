import { C } from './theme.js';
import { RT } from './org.js';
import {
  CONFIG, makeISO, monthOf, monthsOfQuarter, fiscalYearOf, fiscalIndex, quarterOf, fiscalStartMonth,
} from './config.js';

// ══ STEUERUNGSRHYTHMUS: fünf Formate ═════════════════════════════
export const FORMAT_META = {
  annual:    { label:'Jahres-Strategiereview', short:'Strategie',  icon:'🧭', color:C.navy,   pale:C.navyP,   freq:'1× jährlich',  duration:'2 Tage (Klausur)', question:'Stimmt unsere Richtung noch?',                              level:'Handlungsfelder, Jahresziele, Leitgedanke', view:'year', tiers:[1], participants:'GL, optional Einheitsleitungen an Tag 2', question2:'Welche Handlungsfelder bedingen einander?' },
  halfyear:  { label:'Halbjahres-Review',      short:'Halbjahr',   icon:'⚖️', color:C.violet, pale:C.violetP, freq:'2× jährlich',  duration:'1 Tag',            question:'Ist unser Portfolio richtig priorisiert und finanziert?', level:'Initiativen-Portfolio, Ressourcen',         view:'halfyear', tiers:[1], participants:'GL, Einheitsleitungen', question2:'Ist das Portfolio über alle Einheiten richtig priorisiert und finanziert?' },
  quarterly: { label:'Quartals-Workshop',      short:'Quartal',    icon:'🗓', color:C.teal,   pale:C.tealP,   freq:'4× jährlich',  duration:'1 bis 2 Tage',     question:'Was steuern wir im nächsten Quartal?',                    level:'Initiativen → Massnahmen',                  view:'quarterly', tiers:[1,2], participants:'GL, Einheitsleitungen', question2:'Wer liefert wem?' },
  monthly:   { label:'Monatstreffen',          short:'Monat',      icon:'📋', color:C.blue,   pale:C.blueP,   freq:'monatlich',    duration:'½ bis 1 Tag',      question:'Was planen wir diesen Monat?',                            level:'Massnahmen, Kapazität',                     view:'monthly', tiers:[2], participants:'Einheitsleitung, Massnahmenverantwortliche', question2:'Was brauchen wir von anderen?' },
  weekly:    { label:'Wochenrunde',            short:'Woche',      icon:'⚡', color:C.amber,  pale:C.amberP,  freq:'wöchentlich',  duration:'2 Stunden',        question:'Was läuft, was blockiert?',                               level:'Aktivitäten',                               view:'weekly', tiers:[3], participants:'Teams', question2:'Blocker erfassen, Typ und Ziel zuordnen' },
};
// Teilstrategie-Review je Einheit (Paket F), kein Slot im Jahreskalender
FORMAT_META.tsreview = { label:'Teilstrategie-Review', short:'TS-Review', icon:'🧩', color:C.green, pale:C.greenP, freq:'1× jährlich je Einheit', duration:'½ Tag', question:'Wirkt unsere Übersetzung der Strategie?', level:'Teilstrategie, Initiativen', view:'formate', tiers:[2], participants:'Einheitsleitung', question2:'Was schlagen wir der GL vor?' };
export const FORMAT_ORDER = ['annual', 'halfyear', 'quarterly', 'monthly', 'weekly'];
export const BIG_FORMATS = ['annual', 'halfyear', 'quarterly'];

export const DEFAULT_TITLES = Object.fromEntries(FORMAT_ORDER.map(t => [t, FORMAT_META[t].label]));
export const DEFAULT_GREMIEN = { annual:'Geschäftsleitung', halfyear:'Geschäftsleitung', quarterly:'GL und Einheitsleitungen', monthly:'Einheitsleitung', weekly:'Team' };

export const DEFAULT_CADENCE = {
  replaceQuarterly: true,
  slots: [
    { quarter:'Q1', type:'halfyear',  month:3 },
    { quarter:'Q2', type:'quarterly', month:6 },
    { quarter:'Q3', type:'annual',    month:9 },
    { quarter:'Q4', type:'quarterly', month:12 },
  ],
  titles: DEFAULT_TITLES,
  gremien: DEFAULT_GREMIEN,
};

export function normalizeCadence(c) {
  const base = c && Array.isArray(c.slots) ? c : DEFAULT_CADENCE;
  const slots = ['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => {
    const found = base.slots.find(sl => sl.quarter === q) || DEFAULT_CADENCE.slots[i];
    const months = monthsOfQuarter(i + 1);
    const month = months.includes(Number(found.month)) ? Number(found.month) : months[2];
    const type = ['annual', 'halfyear', 'quarterly'].includes(found.type) ? found.type : 'quarterly';
    return { quarter:q, type, month };
  });
  return { replaceQuarterly: base.replaceQuarterly !== false, slots, titles: { ...DEFAULT_TITLES, ...(base.titles || {}) }, gremien: { ...DEFAULT_GREMIEN, ...(base.gremien || {}) } };
}

export function formatGremium(type) { return RT.gremien?.[type] || DEFAULT_GREMIEN[type] || ''; }
export function formatTitle(type) { return RT.titles?.[type] || FORMAT_META[type]?.label || type; }

export function slotForQuarter(cadence, q) { return cadence.slots.find(sl => sl.quarter === `Q${q}`); }

// Formate, die in einem Quartal stattfinden (grosse Formate)
export function formatsInQuarter(cadence, q) {
  const slot = slotForQuarter(cadence, q);
  if (!slot || slot.type === 'quarterly') return ['quarterly'];
  return cadence.replaceQuarterly ? [slot.type] : [slot.type, 'quarterly'];
}

// Wird der Quartals-Workshop in diesem Quartal ersetzt? → liefert den Slot, sonst null
export function replacedBy(cadence, q) {
  const slot = slotForQuarter(cadence, q);
  if (!cadence.replaceQuarterly || !slot || slot.type === 'quarterly') return null;
  return slot;
}

// Alle grossen Formate eines Geschäftsjahres als Termine
export function yearEvents(cadence, fiscalYear) {
  const out = [];
  cadence.slots.forEach(slot => {
    const q = Number(slot.quarter.slice(1));
    const calYear = slot.month >= fiscalStartMonth() ? fiscalYear : fiscalYear + 1;
    const date = makeISO(calYear, slot.month, CONFIG.eventDay);
    formatsInQuarter(cadence, q).forEach(type => out.push({ type, quarter:q, month:slot.month, year:calYear, date, merged: type !== 'quarterly' && cadence.replaceQuarterly }));
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function eventsAround(cadence, iso) {
  const fy = fiscalYearOf(iso);
  return [...yearEvents(cadence, fy - 1), ...yearEvents(cadence, fy), ...yearEvents(cadence, fy + 1)];
}

// Nächster Termin eines Typs (gleicher Monat zählt als «jetzt»)
export function nextEvent(cadence, iso, types) {
  const list = Array.isArray(types) ? types : [types];
  const cur = iso.slice(0, 7);
  return eventsAround(cadence, iso).find(e => list.includes(e.type) && e.date.slice(0, 7) >= cur) || null;
}
export function lastEvents(cadence, iso, types, n = 2) {
  const list = Array.isArray(types) ? types : [types];
  return eventsAround(cadence, iso).filter(e => list.includes(e.type) && e.date < iso).slice(-n);
}

// Halbjahres-Entscheide finden im Halbjahres-Review statt – und, wenn ersetzt wird,
// auch im Jahres-Strategiereview (zweites Halbjahr fällt mit der Strategie zusammen).
export function portfolioReviewTypes(cadence) { return cadence.replaceQuarterly ? ['halfyear', 'annual'] : ['halfyear']; }

export function periodOfEvent(e) { return `H${e.quarter <= 2 ? 1 : 2} ${fiscalYearOfEvent(e)}`; }
function fiscalYearOfEvent(e) { return fiscalYearOf(e.date); }

// Planungsjahr: Jahr, für das der letzte Strategiereview die Ziele gesetzt hat
export function planningYear(cadence, iso) {
  const annual = cadence.slots.find(sl => sl.type === 'annual');
  const fy = fiscalYearOf(iso);
  if (!annual) return fy + (quarterOf(iso) >= 3 ? 1 : 0);
  return fiscalIndex(monthOf(iso)) >= fiscalIndex(annual.month) ? fy + 1 : fy;
}

// Monat im Kalender: welche Formate? Monatstreffen wird in Monaten mit grossem Format integriert.
export function monthFormats(cadence, fiscalYear, month) {
  const big = yearEvents(cadence, fiscalYear).filter(e => e.month === month).map(e => e.type);
  return { big, monthlyIntegrated: big.length > 0 };
}


// Teilstrategie-Phase (6.2): 4 bis 6 Wochen nach dem Jahres-Strategiereview
export function tsPhaseMonths(cadence) {
  const a = cadence.slots.find(sl => sl.type === 'annual');
  if (!a) return [];
  return [(a.month % 12) + 1];
}
