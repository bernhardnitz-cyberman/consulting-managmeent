// ══ HORIZONTE UND ENABLER (Paket F) ══════════════════════════════
// Drei Horizonte, je einer läuft. Enabler sind Voraussetzungen für einen Horizont,
// gepflegt nach dem Muster der Annahmen (Text, Verantwortung, Status, letzte Aktualisierung).
// Ein Horizont wechselt nur per Beschluss. Fehlen Enabler, braucht der Beschluss eine Begründung.
import { addDays } from './config.js';

export const ENABLER_STATUS = ['offen', 'in Arbeit', 'geschaffen'];
export const ENABLER_STALE_DAYS = 90;
export const HORIZON_QUESTIONS = [
  { id:'challenge', text:'Stimmt die Key-Challenge noch?' },
  { id:'ambition', text:'Sind wir auf Kurs zur Ambition?' },
  { id:'enabler', text:'Stehen die Enabler für den nächsten Horizont?' },
];
export const HORIZON_MAX_DECISIONS = 3;

export const runningHorizon = (hs = []) => hs.find(h => h.status === 'laufend') || null;
export const nextHorizon = (hs = []) => hs.find(h => h.status === 'naechster') || null;
export const enablersFor = (en = [], hid) => en.filter(e => e.forHorizon === hid);
export function enablerProgress(en = [], hid) {
  const mine = enablersFor(en, hid);
  return { done: mine.filter(e => e.status === 'geschaffen').length, total: mine.length };
}

// Offene Punkte für die Vorbereitung: ohne Verantwortung oder seit 90 Tagen nicht aktualisiert
export function enablerIssues(en = [], today) {
  const limit = addDays(today, -ENABLER_STALE_DAYS);
  return en.filter(e => e.status !== 'geschaffen').flatMap(e => [
    ...(!e.owner ? [{ enablerId:e.id, kind:'ohneVerantwortung', text:`${e.text}: ohne Verantwortung` }] : []),
    ...(!e.updatedAt || e.updatedAt < limit ? [{ enablerId:e.id, kind:'veraltet', text:`${e.text}: seit mehr als ${ENABLER_STALE_DAYS} Tagen nicht aktualisiert` }] : []),
  ]);
}

// Horizontwechsel: der laufende wird abgeschlossen, der nächste läuft, der spätere wird nächster.
export function horizonSwitchCheck(strategy) {
  const hs = strategy?.horizons || [];
  const next = nextHorizon(hs);
  if (!next) return { possible:false, next:null, missing:[], needsReason:false };
  const missing = enablersFor(strategy.enablers, next.id).filter(e => e.status !== 'geschaffen');
  return { possible:true, next, missing, needsReason: missing.length > 0 };
}
export function switchHorizon(strategy, { reason = '' } = {}) {
  const chk = horizonSwitchCheck(strategy);
  if (!chk.possible) return { ok:false, error:'Kein nächster Horizont' };
  if (chk.needsReason && !reason.trim()) return { ok:false, error:'Begründung fehlt', missing:chk.missing };
  const hs = strategy.horizons;
  const order = hs.map(h => h.id);
  const iNext = order.indexOf(chk.next.id);
  const horizons = hs.map((h, i) => {
    if (h.status === 'laufend') return { ...h, status:'abgeschlossen' };
    if (i === iNext) return { ...h, status:'laufend' };
    if (i === iNext + 1 && h.status === 'spaeter') return { ...h, status:'naechster' };
    return h;
  });
  return { ok:true, strategy:{ ...strategy, horizons } };
}

// Eine Zeile je Vorhaben: dient es dem laufenden Horizont oder einem Enabler?
export function servesLine(ini, strategy, goals = []) {
  const hs = strategy?.horizons || [];
  const en = strategy?.enablers || [];
  const enId = ini?.enablerId || goals.find(g => g.id === ini?.goalId)?.enablerId || null;
  const e = enId ? en.find(x => x.id === enId) : null;
  if (e) {
    const h = hs.find(x => x.id === e.forHorizon);
    return { kind:'enabler', text:`Dient dem Enabler «${e.text}» für Horizont ${h?.name || e.forHorizon}`, enablerId:e.id, horizonId:e.forHorizon };
  }
  const run = runningHorizon(hs);
  if (!run) return { kind:'keiner', text:'Kein Horizont zugeordnet' };
  return { kind:'laufend', text:`Dient dem laufenden Horizont ${run.name}`, horizonId:run.id };
}
