// ══ KASKADE-INDEX, ABHÄNGIGKEITEN, PROPAGATION, KAPAZITÄT JE EINHEIT ══
// Reine Funktionen. Eingabe ist ein Zustandsbündel S:
//   { cards, initiatives, goals, teilstrategien, deps, units, today, settings }
// settings: { riskDays, staleWeeks, capPeriod: 'quarter' | 'month' }

import { addDays, parseISO, quarterLabel, monthKey } from './config.js';

export const DEP_TYPES = {
  liefert:             { label:'liefert',            long:'braucht ein Arbeitsergebnis',  icon:'📦', hard:true },
  benoetigt_entscheid: { label:'benötigt Entscheid', long:'braucht einen Entscheid',      icon:'⚖️', hard:false },
  benoetigt_ressource: { label:'benötigt Ressource', long:'braucht Kapazität',            icon:'👥', hard:false },
  blockiert:           { label:'blockiert',          long:'kann nicht weiter ohne',       icon:'⛔', hard:true },
  wirkt_auf:           { label:'wirkt auf',          long:'beeinflusst das Ergebnis von', icon:'↔️', hard:false },
};
export const DEP_STATUS = {
  offen:      { label:'offen' },
  vereinbart: { label:'vereinbart' },
  gefaehrdet: { label:'gefährdet' },
  erledigt:   { label:'erledigt' },
};
export const OPEN_STATUS = ['offen', 'gefaehrdet'];
export const DEFAULT_DEP_SETTINGS = { riskDays:21, staleWeeks:4, capPeriod:'quarter' };

// Format → Ebenen, die es trägt
export const FORMAT_TIERS = { weekly:[3], monthly:[2], quarterly:[1, 2], halfyear:[1], annual:[1] };
export const VIEW_FORMAT = { year:'annual', halfyear:'halfyear', quarterly:'quarterly', unit:'monthly', monthly:'monthly', weekly:'weekly', deps:'monthly', cockpit:'monthly', history:'monthly',
  steuerung:'monthly', ausrichtung:'annual', vorhaben:'quarterly', zusagen:'monthly', beschluesse:'quarterly', formate:'monthly', verlauf:'monthly' };

const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);

// ── Index aller Kaskadenobjekte ──
export function buildIndex(S) {
  const idx = new Map();
  const glId = (S.units.find(u => u.level === 1) || {}).id || 'GL';
  const goals = S.goals || [];
  (S.hfs || []).forEach(h => idx.set(h.id, { id:h.id, kind:'hf', tier:1, unitId:glId, title:h.label || h.name, hf:h.id, goalIds:goals.filter(g => g.hf === h.id).map(g => g.id) }));
  goals.forEach(g => idx.set(g.id, { id:g.id, kind:'ziel', tier:1, unitId:glId, ownerUnit:g.ownerUnit, title:g.text, hf:g.hf, goalIds:[g.id] }));
  (S.teilstrategien || []).forEach(t => idx.set(t.id, { id:t.id, kind:'teilstrategie', tier:2, unitId:t.unitId, title:`Teilstrategie ${t.unitId} ${t.year}`, goalIds:(t.contributions || []).map(c => c.goalId) }));
  (S.initiatives || []).forEach(i => idx.set(i.id, { id:i.id, kind:'initiative', tier:2, unitId:i.unitId, title:i.title, hf:i.hf, goalIds:i.goalId ? [i.goalId] : [], delayed: !!i.verzoegert, status:i.status }));
  (S.ventures || []).forEach(v => idx.set(v.id, { id:v.id, kind:'venture', tier:2, unitId:v.ownerUnit, title:`Pipeline: ${v.title}`, hf:v.hf, goalIds:v.goalId ? [v.goalId] : [], status:v.status }));
  const iniById = new Map((S.initiatives || []).map(i => [i.id, i]));
  (S.cards || []).forEach(c => {
    const ini = iniById.get(c.initiativeId);
    idx.set(c.id, { id:c.id, kind:'massnahme', tier:3, unitId:c.unitId, title:c.title, hf:c.hf, initiativeId:c.initiativeId, goalIds: ini?.goalId ? [ini.goalId] : [],
      due:c.dueDate, delayed: !!c.verzoegert || (!!c.baselineDue && !!c.dueDate && c.dueDate > c.baselineDue), done: c.col === 'done' });
  });
  return idx;
}

export function sideOf(S, idx, id, kind) {
  if (kind === 'unit') {
    const u = S.units.find(x => x.id === id);
    return { id, kind:'unit', tier: u?.level === 1 ? 1 : 2, unitId:id, title: u ? u.name : id, goalIds:[] };
  }
  return idx.get(id) || { id, kind:'unbekannt', tier:3, unitId:null, title:`(entfernt: ${id})`, goalIds:[] };
}

// ── Kapazität je Einheit und Periode (8.1) ──
export function periodKey(iso, gran = 'quarter') { if (!iso) return null; return gran === 'month' ? monthKey(iso) : quarterLabel(iso); }

export function unitLoad(S, unitId, period, gran = 'quarter') {
  const own = (S.cards || []).filter(c => c.unitId === unitId && c.col !== 'done' && periodKey(c.dueDate, gran) === period);
  const forOthers = (S.deps || []).filter(d => d.type === 'benoetigt_ressource' && d.status !== 'erledigt' && periodKey(d.neededBy, gran) === period
    && toUnitOf(S, d) === unitId && fromUnitOf(S, d) !== unitId);
  const ownFte = own.reduce((sum, c) => sum + (Number(c.fteDemand) || 0), 0);
  const othersFte = forOthers.reduce((sum, d) => sum + (Number(d.fteDemand) || 0), 0);
  const cap = Number((S.units.find(u => u.id === unitId) || {}).capacityFte) || 0;
  const total = ownFte + othersFte;
  return { unitId, period, own, forOthers, ownFte, othersFte, total, capacity:cap, over: cap > 0 && total > cap + 1e-9 };
}

function fromUnitOf(S, d) { const idx = S._idx || buildIndex(S); return sideOf(S, idx, d.fromId, 'item').unitId; }
function toUnitOf(S, d) { const idx = S._idx || buildIndex(S); return sideOf(S, idx, d.toId, d.toKind).unitId; }

// ── Abgeleitete Attribute und Propagation (5.2, 5.4) ──
export function analyze(S) {
  const idx = buildIndex(S);
  const S2 = { ...S, _idx: idx };
  const settings = { ...DEFAULT_DEP_SETTINGS, ...(S.settings || {}) };
  const today = S.today;
  const delay = delayChain(S2, idx);
  const loadCache = new Map();
  const loadOf = (u, p) => { const k = `${u}|${p}`; if (!loadCache.has(k)) loadCache.set(k, unitLoad(S2, u, p, settings.capPeriod)); return loadCache.get(k); };

  const list = (S.deps || []).map(d => {
    const from = sideOf(S, idx, d.fromId, 'item');
    const to = sideOf(S, idx, d.toId, d.toKind || 'item');
    const fromUnit = from.unitId, toUnit = to.unitId;
    const crossUnit = !!fromUnit && !!toUnit && fromUnit !== toUnit;
    const crossTier = from.tier !== to.tier;
    const open = OPEN_STATUS.includes(d.status);
    const active = d.status !== 'erledigt';

    // Basis-Ebene: E3 nur zwischen Massnahmen derselben Einheit; E1 sobald HF, Jahresziel oder GL beteiligt
    let base = Math.min(from.tier, to.tier, crossUnit ? 2 : 3);
    if (from.tier === 3 && to.tier === 3 && !crossUnit) base = 3;

    // Eskalation nach E1 (5.4 Punkt 3) – gilt für Einheiten-Abhängigkeiten (base ≤ 2)
    const reasons = [];
    if (base <= 2 && active) {
      if (d.status === 'gefaehrdet' && from.goalIds.length) reasons.push('gefährdet ein Jahresziel');
      if (d.type === 'benoetigt_entscheid' && to.kind === 'unit' && to.tier === 1) reasons.push('Entscheid der GL nötig');
      if (d.type === 'benoetigt_ressource' && toUnit) {
        const p = periodKey(d.neededBy, settings.capPeriod);
        const l = p ? loadOf(toUnit, p) : null;
        if (l?.over) reasons.push(`Kapazität ${toUnit} ${p} überschritten (${l.total.toFixed(1)} / ${l.capacity} FTE)`);
      }
    }
    if (d.escalatedTo === 1) reasons.push('manuell eskaliert');
    let effectiveTier = base;
    if (reasons.length) effectiveTier = 1;
    if (d.escalatedTo === 2 && effectiveTier > 2) effectiveTier = 2;

    // Zeitregel (5.4 Punkt 4)
    const since = d.escalatedAt || d.identifiedAt;
    const ageDays = since ? daysBetween(since, today) : 0;
    const stale = open && ageDays > settings.staleWeeks * 7;

    // Sichtbare Ebenen: von der effektiven Ebene bis zur Ursprungsebene; E1 und E2 kaskadieren nach unten
    const lowest = Math.max(from.tier, d.identifiedTier || from.tier, effectiveTier);
    const tiers = new Set();
    for (let t = effectiveTier; t <= Math.max(lowest, effectiveTier === 1 ? 2 : lowest); t++) tiers.add(t);
    if (effectiveTier === 2 && from.kind === 'initiative' && (to.kind === 'initiative' || to.kind === 'unit')) tiers.add(3); // Punkt 6
    const staleTier = stale && effectiveTier > 1 ? effectiveTier - 1 : null;
    if (staleTier) tiers.add(staleTier);

    const dueSoon = !!d.neededBy && daysBetween(today, d.neededBy) < settings.riskDays;
    const atRisk = active && ((dueSoon && !['vereinbart', 'erledigt'].includes(d.status)) || delay.affected.has(d.toId) || delay.delayed.has(d.toId));

    return { ...d, from, to, fromUnit, toUnit, crossUnit, crossTier, effectiveTier, reasons, strategic: effectiveTier === 1, stale, staleTier, ageDays, since,
      tiers:[...tiers].sort(), atRisk, open, active };
  });
  return { idx, list, delay, settings, loadOf };
}

// Agendapunkt Abhängigkeiten eines Formats (5.3): neu auf dieser Ebene / hereingetragen
export function agendaBlocks(A, format, unitFilter) {
  const tiers = FORMAT_TIERS[format] || [2];
  const touches = (d) => !unitFilter || d.fromUnit === unitFilter || d.toUnit === unitFilter;
  const act = A.list.filter(d => d.active && touches(d));
  const visibleHere = (d) => d.tiers.some(t => tiers.includes(t));
  const neu = act.filter(d => tiers.includes(d.identifiedTier) && visibleHere(d));
  const herein = act.filter(d => !tiers.includes(d.identifiedTier) && visibleHere(d));
  return { tiers, neu, herein };
}

// Aggregierte Einheiten-Abhängigkeiten E2 (5.4 Punkt 2) und Matrix (5.5)
export function unitPairs(A, mode = 'E2') {
  const map = new Map();
  A.list.filter(d => d.active && d.crossUnit && (mode === 'E2' ? d.effectiveTier <= 2 : (d.effectiveTier === 1 || d.staleTier === 1))).forEach(d => {
    const k = `${d.fromUnit}>${d.toUnit}`;
    if (!map.has(k)) map.set(k, { fromUnit:d.fromUnit, toUnit:d.toUnit, deps:[], byType:{}, open:0, risk:0, next:null });
    const e = map.get(k);
    e.deps.push(d); e.byType[d.type] = (e.byType[d.type] || 0) + 1;
    if (d.open) e.open++;
    if (d.status === 'gefaehrdet' || d.atRisk) e.risk++;
    if (d.neededBy && (!e.next || d.neededBy < e.next)) e.next = d.neededBy;
  });
  return map;
}

export function pairSummary(e) {
  const parts = Object.entries(e.byType).map(([t, n]) => {
    const w = { liefert:['Lieferung', 'Lieferungen'], benoetigt_ressource:['Ressourcenzusage', 'Ressourcenzusagen'], benoetigt_entscheid:['Entscheid', 'Entscheide'], blockiert:['Blockade', 'Blockaden'], wirkt_auf:['Wirkung', 'Wirkungen'] }[t] || [t, t];
    return `${n} ${n === 1 ? w[0] : w[1]}`;
  });
  return parts.join(', ');
}

// Prüfaufträge (5.4 Punkt 5): E1-Abhängigkeiten zwischen HF, Jahreszielen oder Einheiten
export function pruefauftraege(S, A) {
  const out = [];
  const contributors = (goalIds) => [...new Set((S.teilstrategien || []).filter(t => (t.contributions || []).some(c => goalIds.includes(c.goalId))).map(t => t.unitId))];
  A.list.filter(d => d.active && d.identifiedTier === 1 && ['hf', 'ziel', 'unit'].includes(d.from.kind) && ['hf', 'ziel', 'unit'].includes(d.to.kind)).forEach(d => {
    const sideUnits = (side) => side.kind === 'unit' ? [side.id] : contributors(side.goalIds);
    const fromUnits = sideUnits(d.from), toUnits = sideUnits(d.to);
    const units = [...new Set([...fromUnits, ...toUnits])].filter(u => (S.units.find(x => x.id === u) || {}).level === 2);
    units.forEach(u => {
      const other = fromUnits.includes(u) ? d.to : d.from;
      const links = (d.links || {})[u] || [];
      out.push({ dep:d, unitId:u, other, links, open: links.length === 0 });
    });
  });
  return out;
}

// Wirkungskette bei Verzögerung (5.4 Punkt 7)
export function delayChain(S, idx) {
  const delayed = new Set([...idx.values()].filter(x => x.delayed && !x.done).map(x => x.id));
  const affected = new Map(); // itemId → Ursache (verzögertes Objekt)
  const hard = (S.deps || []).filter(d => d.status !== 'erledigt' && (d.type === 'liefert' || d.type === 'blockiert') && (d.toKind || 'item') === 'item');
  const queue = [...delayed].map(id => [id, id]);
  while (queue.length) {
    const [id, root] = queue.shift();
    hard.filter(d => d.toId === id).forEach(d => {
      if (!affected.has(d.fromId) && !delayed.has(d.fromId)) { affected.set(d.fromId, root); queue.push([d.fromId, root]); }
    });
  }
  return { delayed, affected };
}

// «Was hängt daran?» – rekursive Baumliste (5.5 Punkt 3)
export function dependentsTree(A, itemId, seen = new Set()) {
  if (seen.has(itemId)) return [];
  seen.add(itemId);
  return A.list.filter(d => d.toId === itemId && (d.toKind || 'item') === 'item' && d.active).map(d => ({ dep:d, item:d.from, children: dependentsTree(A, d.fromId, new Set(seen)) }));
}

// Risiko-Vorschläge je Einheit aus der Wirkungskette
export function riskSuggestions(S, A) {
  const byUnit = {};
  A.delay.affected.forEach((root, itemId) => {
    const it = A.idx.get(itemId); const r = A.idx.get(root);
    if (!it || !r) return;
    const id = `risk:${root}>${itemId}`;
    (byUnit[it.unitId] ||= []).push({ id, text:`Verzögerung «${r.title}» (${r.unitId}) gefährdet «${it.title}».`, itemId, rootId:root });
  });
  return byUnit;
}

// Entscheidungsbedarf-Vorschläge je Einheit (7): offene benoetigt_entscheid aus der Einheit
export function decisionSuggestions(A) {
  const byUnit = {};
  A.list.filter(d => d.active && d.type === 'benoetigt_entscheid').forEach(d => {
    (byUnit[d.fromUnit] ||= []).push({ id:`dep:${d.id}`, dependencyId:d.id, itemId:d.fromId, text:`Entscheid ${d.to.kind === 'unit' ? d.to.title : d.toUnit}: ${d.description || d.from.title}`, urgent: d.atRisk });
  });
  return byUnit;
}

// Je Einheit: offene Abhängigkeiten nach aussen und von aussen (Cockpit)
export function unitDepCounts(A, unitId) {
  const act = A.list.filter(d => d.open && d.crossUnit);
  return { out: act.filter(d => d.fromUnit === unitId).length, in: act.filter(d => d.toUnit === unitId).length };
}

// Vollständigkeitsprüfungen (4.3)
export function goalsWithoutContribution(goals, teilstrategien) {
  const covered = new Set(teilstrategien.flatMap(t => (t.contributions || []).map(c => c.goalId)));
  return goals.filter(g => !covered.has(g.id)).map(g => g.id);
}
// Ein Beitrag gilt auch als operationalisiert, wenn ein aktives Pipeline-Vorhaben der Einheit ihn verfolgt
export function contributionGaps(ts, initiatives, ventures = []) {
  return (ts.contributions || []).filter(c => !initiatives.some(i => i.tsId === ts.id && i.goalId === c.goalId && i.status !== 'gestoppt')
    && !ventures.some(v => v.ownerUnit === ts.unitId && v.goalId === c.goalId && ['aktiv', 'gehalten'].includes(v.status)));
}

// Nachhaltigkeits-Check (8.5)
export function sustainabilityOk(ts, initiatives, cards) {
  const inis = initiatives.filter(i => i.tsId === ts.id);
  const ids = new Set(inis.map(i => i.id));
  return inis.some(i => i.nachhaltigkeit) || cards.some(c => (ids.has(c.initiativeId) || c.unitId === ts.unitId) && c.nachhaltigkeit);
}

export function nextDepId(deps) {
  const n = deps.reduce((m, d) => Math.max(m, Number(String(d.id).replace(/\D/g, '')) || 0), 0) + 1;
  return `DEP-${String(n).padStart(4, '0')}`;
}

export { addDays };
