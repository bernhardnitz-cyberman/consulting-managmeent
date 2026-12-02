// ══ BLOCKER UND ZUSAGEN (Paket H) ════════════════════════════════
// Ein Blocker entsteht im Weekly in zwei Klicks: «+ Blocker», Text, Klick auf den Empfänger.
// Aus einem Blocker wird per Knopf eine Zusage: Wer, Was, Bis wann. Der Blocker gilt dann als erledigt.
import { addDays, makeISO, yearOf, monthOf, addMonths } from './config.js';
import { nextDepId } from './deps.js';

const endOfMonth = (iso) => addDays(makeISO(yearOf(addMonths(iso, 1)), monthOf(addMonths(iso, 1)), 1), -1);

// fromId: Aufgabe, die blockiert ist. toUnit: Bereich oder Leitung, die den Blocker lösen kann.
export function createBlocker(deps, { text, fromId, fromUnit, toUnit, today, format = 'weekly' }) {
  return {
    id: nextDepId(deps), fromId, toId: toUnit, toKind:'unit', type:'blockiert', identifiedIn: format, identifiedAt: today,
    neededBy: endOfMonth(today), status:'offen', ownerUnit: toUnit, ownerPerson:null, description: String(text || '').trim(), blocker:true,
    fromUnitHint: fromUnit || null, escalatedTo:null, escalatedAt:null, note:'', fteDemand:null, links:{}, identifiedTier:3,
  };
}

// Vorschlag für die Zusage: aus dem Blocker (proposal) oder sinnvolle Vorgaben
export function zusageDraft(blocker, today, leadOf) {
  const p = blocker.proposal || {};
  return {
    ownerPerson: p.ownerPerson || leadOf?.(blocker.toId) || '',
    text: p.text || blocker.description || '',
    neededBy: p.neededBy || blocker.neededBy || endOfMonth(today),
  };
}

export function convertBlocker(deps, blockerId, { ownerPerson, ownerUnit, text, neededBy }, today) {
  const b = deps.find(d => d.id === blockerId);
  if (!b) return { ok:false, error:'Blocker nicht gefunden' };
  if (!ownerPerson || !String(text || '').trim() || !neededBy) return { ok:false, error:'Wer, Was und Bis wann sind nötig' };
  const zusage = {
    id: nextDepId(deps), fromId: b.fromId, toId: ownerUnit || b.toId, toKind:'unit', type:'liefert', identifiedIn: b.identifiedIn || 'weekly', identifiedAt: today,
    neededBy, status:'vereinbart', ownerUnit: ownerUnit || b.toId, ownerPerson, description: String(text).trim(), fromBlocker: b.id,
    escalatedTo:null, escalatedAt:null, note:'', fteDemand:null, links:{}, identifiedTier:3,
  };
  const next = deps.map(d => d.id === b.id ? { ...d, status:'erledigt', resolvedBy: zusage.id, resolvedAt: today } : d);
  return { ok:true, deps:[...next, zusage], zusage };
}
