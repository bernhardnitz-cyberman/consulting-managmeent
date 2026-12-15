// ══ PROZESS-STEUERUNG (Briefing v10 F) ═══════════════════════════
// Use Cases, Phasen, Zyklus, Vorbereitungs-Checklisten (PREP_CHECKS), Schrittfolgen (FORMAT_FLOWS),
// Kompetenzmatrix, Beschlussbedarfe, Ausrichtungs-Kennzahlen. Reine Funktionen ohne Seiteneffekte.

import { addDays, addMonths, makeISO, monthOf, yearOf, monthKey, parseISO, fiscalYearOf, CONFIG, mondayOf } from './config.js';
import { lastClosedQuarters, milestonesReached, quarterKey as goalQuarterKey, calYear, calQuarter } from './goals.js';
import { balanceOf, balanceNeed } from './balance.js';
import { yearEvents } from './cadence.js';
import { contributionGaps, sustainabilityOk, pruefauftraege, unitLoad, periodKey } from './deps.js';
import { kpiStatus } from './kpis.js';
import { enablerIssues } from './horizons.js';
import { ventureNeeds, gateFor, maturityChecks, missingReviewers, gateLabel } from './pipeline.js';

export const USE_CASES = {
  UC1: { label:'Strategie-Review',                          short:'Strategie prüfen',   tiers:'E1 und E2' },
  UC2: { label:'Strategische Vorhaben führen',              short:'Vorhaben führen',    tiers:'E1 über E2' },
  UC3: { label:'Gemeinsamen strategischen Kontext herstellen', short:'Kontext klären',  tiers:'E1' },
  UC4: { label:'Abhängigkeiten erkennen',                   short:'Abhängigkeiten',     tiers:'E1 über E2 und E3' },
  UC5: { label:'Formale Entscheidungen treffen',            short:'Beschliessen',       tiers:'E1, fallweise VR' },
  UC6: { label:'Verantwortung delegieren und orientieren',  short:'Delegieren',         tiers:'E1 an E2' },
};

export const PHASES = ['vorbereiten', 'beurteilen', 'ableiten'];
export const PHASE_LABEL = { vorbereiten:'Vorbereiten', beurteilen:'Beurteilen', ableiten:'Ableiten', abgeschlossen:'Abgeschlossen' };
// Auf E2 und E3 heisst Ableiten «Vereinbaren» (keine GL-Beschlüsse, aber Zusagen und Aufträge)
export function phaseLabel(phase, format) {
  if (phase === 'ableiten' && ['monthly', 'weekly', 'tsreview'].includes(format)) return 'Vereinbaren';
  return PHASE_LABEL[phase] || phase;
}

// ── Formate inkl. Teilstrategie-Review ──
export const PROCESS_FORMATS = ['annual', 'halfyear', 'quarterly', 'tsreview', 'monthly', 'weekly'];
export const TSREVIEW_META = { label:'Teilstrategie-Review', short:'TS-Review', icon:'🧩', tiers:[2], question:'Wirkt unsere Übersetzung der Strategie?', duration:'½ Tag', freq:'1× jährlich je Bereich' };
export const SESSION_INSTANCE = { gate:'GL', annual:'GL', halfyear:'GL', quarterly:'GL', tsreview:'EINHEIT', monthly:'EINHEIT', weekly:'EINHEIT' };
export const TS_REVIEW_LEAD_DAYS = 35;   // 4 bis 6 Wochen vor dem Strategie-Quartal
export const TS_PHASE_DAYS = 42;          // 4 bis 6 Wochen nach dem Strategie-Quartal

// Alle Stationen im Zeitraum [from, from + months]
export function cycleEvents(cadence, from, months = 12, units = []) {
  const to = addMonths(from, months);
  const fy = fiscalYearOf(from);
  const big = [...yearEvents(cadence, fy - 1), ...yearEvents(cadence, fy), ...yearEvents(cadence, fy + 1)];
  const out = [];
  big.forEach(e => out.push({ type:e.type, date:e.date, key:`${e.type}:${e.date}` }));
  big.filter(e => e.type === 'annual').forEach(e => {
    const d = addDays(e.date, -TS_REVIEW_LEAD_DAYS);
    units.forEach(u => out.push({ type:'tsreview', date:d, unitId:u, key:`tsreview:${d}:${u}`, cycle:yearOf(e.date) }));
    out.push({ type:'tsphase', date:addDays(e.date, 2), end:addDays(e.date, TS_PHASE_DAYS), key:`tsphase:${e.date}` });
  });
  const bigMonths = new Set(big.map(e => monthKey(e.date)));
  for (let i = -1; i <= months; i++) {
    const m = addMonths(makeISO(yearOf(from), monthOf(from), 1), i);
    if (!bigMonths.has(monthKey(m))) out.push({ type:'monthly', date:makeISO(yearOf(m), monthOf(m), 5), key:`monthly:${monthKey(m)}` });
  }
  return out.filter(e => e.date >= addMonths(from, -1) && e.date <= to).sort((a, b) => a.date.localeCompare(b.date));
}

export function nextWeekly(today) {
  const d = addDays(mondayOf(today), CONFIG.weeklyDay - 1);
  return d >= today ? d : addDays(d, 7);
}

// Nächstes Format je Perspektive
// isDone(e): optional, true wenn das Format bereits abgeschlossen ist (z. B. Teilstrategie-Review)
export function nextFormat(cadence, today, persp, units, isDone = () => false) {
  if (persp.mode === 'op') { const d = nextWeekly(today); return { type:'weekly', date:d, key:`weekly:${d}:${persp.unitId || ''}` }; }
  const all = cycleEvents(cadence, today, 13, units).filter(e => e.type !== 'tsphase');
  if (persp.mode === 'unit') {
    // Ein Teilstrategie-Review bleibt «nächstes Format», bis es abgeschlossen ist oder der Strategie-Quartal stattfand
    const ts = all.find(e => e.type === 'tsreview' && e.unitId === persp.unitId && addDays(e.date, TS_REVIEW_LEAD_DAYS) >= today && !isDone(e));
    const m = all.find(e => e.type === 'monthly' && e.date >= today);
    const pick = ts && (!m || ts.date <= m.date || ts.date < today) ? ts : m;
    return pick ? { ...pick, unitId:persp.unitId } : null;
  }
  return all.find(e => e.date >= today && ['annual', 'halfyear', 'quarterly'].includes(e.type)) || null;
}

export function sessionKey(type, date, unitId) { return `${type}:${date}${unitId ? `:${unitId}` : ''}`; }
export function daysUntil(today, date) { return Math.round((parseISO(date) - parseISO(today)) / 86400000); }

// ══ VORBEREITUNG: PREP_CHECKS ════════════════════════════════════
// P = { cards, initiatives, goals, teilstrategien, deps, decisions, ressorts, tsReviews, strategy, units, A, today, rules }
const L2 = (P) => P.units.filter(u => u.level === 2);
const item = (id, text, done, o = {}) => ({ id, text, status: done ? 'erledigt' : (o.critical ? 'kritisch' : 'offen'), critical: !!o.critical, ownerUnit: o.ownerUnit || 'GL', link: o.link || null, owner: o.owner || null, expert: !!o.expert });

export function flaggedCapabilities(P) {
  const th = P.rules?.capThreshold || 2;
  return (P.capabilities || []).filter(c => {
    const l = P.initiatives.filter(i => i.status !== 'gestoppt').flatMap(i => (i.capabilities || []).filter(x => x.capId === c.id));
    const v = (P.ventures || []).filter(x => ['aktiv', 'gehalten'].includes(x.status)).flatMap(x => (x.capabilities || []).filter(y => y.capabilityId === c.id).map(y => ({ mode: y.builds ? 'builds' : 'uses' })));
    const all = [...l, ...v];
    return all.filter(x => x.mode === 'uses').length >= th && !all.some(x => x.mode === 'builds');
  });
}

// Ohne Expertenmodus entfallen Punkte zu Teilstrategien, Capabilities und Pipeline-Gates.
export function PREP_CHECKS(format, P, ctx = {}) {
  const all = prepChecksAll(format, P, ctx);
  return P.expert === false ? all.filter(c => !c.expert) : all;
}
function prepChecksAll(format, P, ctx = {}) {
  const today = P.today;
  const event = ctx.event || {};
  if (format === 'annual') {
    const cycle = event.date ? yearOf(event.date) : yearOf(today);
    const overdue = P.decisions.filter(d => d.status === 'offen' && ['annual', 'halfyear'].includes(d.format) && d.dueDate && d.dueDate < today);
    const capOpen = flaggedCapabilities(P).filter(c => !(P.strategy.capabilityTopics || []).includes(c.id));
    const as = P.strategy.assumptions || [];
    const env = P.strategy.environment || {};
    const enIssues = enablerIssues(P.strategy.enablers || [], today);
    const envFresh = ['markt', 'technologie', 'eigentuemer'].every(k => (env[k] || '').trim()) && P.strategy.environmentUpdatedAt && P.strategy.environmentUpdatedAt >= addDays(event.date || today, -120);
    return [
      ...L2(P).map(u => item(`ts-${u.id}`, `Teilstrategie-Review ${u.name} abgeschlossen`, P.tsReviews.some(r => r.unitId === u.id && r.cycle === cycle && r.completedAt), { critical:true, expert:true, ownerUnit:u.id, link:{ action:'tsreview', unitId:u.id, event:{ type:'tsreview', date:addDays(event.date || today, -TS_REVIEW_LEAD_DAYS), unitId:u.id, cycle } } })),
      item('enabler', `Jeder Enabler hat eine Verantwortung und ist aktuell${enIssues.length ? ` (${enIssues.length} offen: ${enIssues.map(i => i.text).join('; ')})` : ''}`, enIssues.length === 0, { link:{ view:'ziele', sub:'horizonte' } }),
      item('annahmen', 'Jede Annahme hat Status und Bearbeiter', as.length > 0 && as.every(a => a.status && a.owner), { link:{ view:'ausrichtung' } }),
      item('umfeld', 'Umfeld (Regulierung, Markt, Technologie, Eigentümer) aktualisiert', !!envFresh, { link:{ view:'ausrichtung' } }),
      item('bilanz', 'Jahresbilanz je Handlungsfeld liegt vor und ist von den HF-Verantwortlichen bestätigt', (P.hfs || []).every(h => (P.strategy.hfConfirmed || {})[h.id]), { expert:true, link:{ view:'ausrichtung', sub:'bilanz' } }),
      item('umsetzung', `Beschlüsse der letzten Reviews haben Umsetzungsstatus${overdue.length ? ` (${overdue.length} überfällig)` : ''}`, overdue.length === 0, { link:{ view:'beschluesse' } }),
      item('capability', `Capability-Heatmap ohne ungeklärte Lücke${capOpen.length ? ` (${capOpen.map(c => c.name).join(', ')})` : ''}`, capOpen.length === 0, { expert:true, link:{ view:'zusagen', sub:'capabilities' } }),
    ];
  }
  if (format === 'halfyear') {
    const active = P.initiatives.filter(i => ['aktiv', 'geplant'].includes(i.status));
    const noMn = active.filter(i => !P.cards.some(c => c.initiativeId === i.id));
    const noGoal = active.filter(i => !(P.goals || []).some(g => g.id === i.goalId));
    const overdue = P.decisions.filter(d => d.status === 'offen' && d.dueDate && d.dueDate < today);
    const missingRes = P.units.filter(u => !(P.ressorts[u.id]?.highlights || '').trim());
    return [
      item('ressorts', 'Bereichsberichte aller Bereiche für die Periode', missingRes.length === 0, { critical:true, link:{ view:'cockpit', sub:'ressorts' } }),
      item('portfolio', `Jedes aktive Vorhaben hat Aufgaben${noMn.length ? ` (${noMn.length} ohne)` : ''}`, noMn.length === 0, { link:{ view:'vorhaben' } }),
      item('jahresziel', `Jedes aktive Vorhaben dient einem Jahresziel${noGoal.length ? ` (${noGoal.length} ohne: ${noGoal.map(i => i.title).join(', ')})` : ''}`, noGoal.length === 0, { link:{ view:'vorhaben' } }),
      item('kapazitaet', 'Kapazität aller Bereiche erfasst', L2(P).every(u => u.capacityFte > 0), { expert:true, link:{ view:'zusagen' } }),
      item('zusagen', 'Zusagen zwischen Bereichen haben Status und Fälligkeit', P.A.list.filter(d => d.active && d.crossUnit).every(d => d.neededBy || d.type === 'wirkt_auf'), { link:{ view:'zusagen' } }),
      item('umsetzung', `Umsetzungsstand der Beschlüsse aktuell${overdue.length ? ` (${overdue.length} überfällig)` : ''}`, overdue.length === 0, { link:{ view:'beschluesse' } }),
      ...pipelinePrep(P, ['G3', 'G5'], addDays(event.date || today, 45)),
      item('balance', 'Portfolio-Balance der Pipeline berechnet und Explorationsbudget aktuell', (P.ventures || []).length > 0, { expert:true, link:{ view:'pipeline', sub:'portfolio' } }),
      item('ts', 'Teilstrategien verabschiedet', L2(P).every(u => P.teilstrategien.some(t => t.unitId === u.id && t.status === 'verabschiedet')), { expert:true, link:{ view:'ausrichtung' } }),
    ];
  }
  if (format === 'quarterly') {
    const qEnd = addMonths(today, 3);
    const qCards = P.cards.filter(c => c.col !== 'done' && c.dueDate && c.dueDate <= qEnd);
    const missingRes = P.units.filter(u => !(P.ressorts[u.id]?.highlights || '').trim());
    return [
      item('ressorts', 'Bereichsberichte aller Bereiche', missingRes.length === 0, { critical:true, link:{ view:'cockpit', sub:'ressorts' } }),
      item('massnahmen', 'Aufgaben des Quartals haben Termin und Verantwortung', qCards.every(c => c.owner && c.dueDate), { link:{ view:'formate', sub:'monthly' } }),
      ...pipelinePrep(P, ['G2', 'G4'], addDays(event.date || today, 45)),
      item('crossunit', 'Offene Abhängigkeiten zwischen Bereichen haben Status und Fälligkeit', P.A.list.filter(d => d.open && d.crossUnit).every(d => d.neededBy || d.type === 'wirkt_auf'), { link:{ view:'zusagen' } }),
    ];
  }
  const uid = ctx.unitId;
  if (format === 'gate') {
    const v = (P.ventures || []).find(x => x.id === ctx.ventureId);
    const g = ctx.gateId || (v && gateFor(v));
    if (!v || !g) return [];
    const pc = { deps:P.deps, criteria:P.pipeline?.criteria, reviewers:P.pipeline?.reviewers };
    return [
      ...maturityChecks(v, g, pc).map(c => item(`muss-${c.id}`, c.text, c.ok, { critical:true, ownerUnit:v.ownerUnit, link:{ view:'pipeline', ventureId:v.id } })),
      item('score', 'Scorecard-Vorschlag des Teams liegt vor', Object.keys((v.scoreDraft || {})[g] || {}).length > 0, { ownerUnit:v.ownerUnit, link:{ view:'pipeline', ventureId:v.id } }),
    ];
  }
  if (format === 'tsreview') {
    const ts = P.teilstrategien.find(t => t.unitId === uid);
    const inis = P.initiatives.filter(i => ts && i.tsId === ts.id);
    const pa = pruefauftraege({ ...P, units:P.units }, P.A).filter(p => p.unitId === uid);
    const out = P.A.list.filter(d => d.active && d.fromUnit === uid && d.crossUnit);
    return [
      item('ressort', 'Bereichsbericht für die Periode vorhanden', !!(P.ressorts[uid]?.highlights || '').trim(), { critical:true, ownerUnit:uid, link:{ view:'cockpit', sub:'ressorts' } }),
      item('beitraege', 'Beitrag je Ziel hat Fortschritt und Kommentar', !!ts && ts.contributions.every(c => (c.contributionText || '').trim()), { ownerUnit:uid, link:{ view:'ausrichtung', unitId:uid } }),
      item('initiativen', 'jedes Vorhaben hat Status, Fortschritt und Gate (falls Produkt)', inis.every(i => i.status && (i.kind !== 'produkt' || i.gate)), { ownerUnit:uid, link:{ view:'vorhaben' } }),
      item('kapazitaet', 'Kapazität des Bereichs für die nächste Periode erfasst', (P.units.find(u => u.id === uid)?.capacityFte || 0) > 0, { ownerUnit:uid, link:{ view:'zusagen' } }),
      item('abh', 'Offene Abhängigkeiten nach aussen haben Status und Fälligkeit', out.every(d => d.neededBy), { ownerUnit:uid, link:{ view:'zusagen' } }),
      item('pruef', 'Prüfaufträge aus dem letzten Strategie-Quartal bearbeitet', pa.every(p => !p.open), { ownerUnit:uid, link:{ view:'ausrichtung', unitId:uid } }),
      item('nachhaltigkeit', 'Nachhaltigkeits-Check erfüllt oder begründet', !P.rules?.nachhaltigkeitRule || !ts || sustainabilityOk(ts, P.initiatives, P.cards) || !!(ts.nachhaltigkeitBegruendung || '').trim(), { ownerUnit:uid, link:{ view:'ausrichtung', unitId:uid } }),
    ];
  }
  if (format === 'monthly') {
    const scope = uid ? P.units.filter(u => u.id === uid) : P.units;
    const cards = P.cards.filter(c => c.col !== 'done' && (!uid || c.unitId === uid));
    return [
      item('ressort', `Bereichsbericht ${uid ? 'des Bereichs' : 'aller Bereiche'} für die Periode`, scope.every(u => (P.ressorts[u.id]?.highlights || '').trim()), { critical:true, ownerUnit:uid || 'GL', link:{ view:'cockpit', sub:'ressorts' } }),
      item('abh', 'Abhängigkeiten nach aussen haben Fälligkeit', P.A.list.filter(d => d.active && d.crossUnit && (!uid || d.fromUnit === uid)).every(d => d.neededBy || d.type === 'wirkt_auf'), { ownerUnit:uid || 'GL', link:{ view:'zusagen' } }),
      item('kapazitaet', 'Kapazität erfasst', scope.every(u => u.capacityFte > 0), { expert:true, ownerUnit:uid || 'GL', link:{ view:'zusagen' } }),
      item('termine', 'Aufgaben haben Termin und Verantwortung', cards.every(c => c.dueDate && c.owner), { ownerUnit:uid || 'GL', link:{ view:'formate', sub:'monthly' } }),
    ];
  }
  if (format === 'weekly') {
    const cards = P.cards.filter(c => c.col !== 'done' && (!uid || c.unitId === uid));
    const overdue = cards.filter(c => c.dueDate && c.dueDate < today && !c.verzoegert);
    return [
      item('akt', 'Checklistenpunkte haben Verantwortliche', cards.every(c => (c.aktivitaeten || []).every(a => a.owner)), { ownerUnit:uid || 'GL', link:{ view:'formate', sub:'weekly' } }),
      item('ueberfaellig', `Überfällige Aufgaben als verzögert markiert${overdue.length ? ` (${overdue.length} offen)` : ''}`, overdue.length === 0, { ownerUnit:uid || 'GL', link:{ view:'formate', sub:'monthly' } }),
    ];
  }
  return [];
}

export function prepSummary(checks, overrides = []) {
  const done = checks.filter(c => c.status === 'erledigt').length;
  const critical = checks.filter(c => c.status === 'kritisch' && !overrides.some(o => o.checkId === c.id));
  return { done, total:checks.length, critical:critical.length, criticalOpen:critical, ready: critical.length === 0 };
}

// Pipeline-Punkte für Quartal und Halbjahr: fällige Gates mit offenen Muss-Kriterien
function pipelinePrep(P, gates, horizon) {
  const pc = { deps:P.deps, criteria:P.pipeline?.criteria, reviewers:P.pipeline?.reviewers };
  const due = (P.ventures || []).filter(v => ['aktiv', 'gehalten'].includes(v.status) && v.pathType !== 'leicht' && gates.includes(gateFor(v)) && (!v.nextGateDue || v.nextGateDue <= horizon));
  return due.map(v => { const g = gateFor(v); const open = maturityChecks(v, g, pc).filter(c => !c.ok); const miss = missingReviewers(v, g, pc.reviewers);
    const score = Object.keys((v.scoreDraft || {})[g] || {}).length > 0;
    const why = [open.length ? `${open.length} Muss offen${miss.length ? `, Stellungnahme fehlt: ${miss.join(', ')}` : ''}` : '', score ? '' : 'Scorecard leer'].filter(Boolean).join('; ');
    return item(`gate-${v.id}`, `${gateLabel(g, v)} ${v.title}: Gate-Unterlagen vollständig${why ? ` (${why})` : ''}`, open.length === 0 && score, { expert:true, ownerUnit:v.ownerUnit, link:{ view:'pipeline', ventureId:v.id } }); });
}

// ══ SCHRITTFOLGEN: FORMAT_FLOWS ══════════════════════════════════
const S = (id, phase, useCase, title, view, required = null) => ({ id, phase, useCase, title, view, required });
export const FORMAT_FLOWS = {
  annual: [
    S('prep', 'vorbereiten', null, 'Checkliste Gesamtstrategie prüfen', 'prep'),
    S('checkin', 'beurteilen', null, 'Check-in', 'checkin'),
    S('annahmen', 'beurteilen', 'UC3', 'Annahmen und Umfeld gemeinsam bewerten', 'assumptions'),
    S('pulse', 'beurteilen', null, 'Pulse: Trägt die Organisation die Veränderung?', 'pulse'),
    S('horizonte', 'beurteilen', null, 'Horizont-Abgleich: drei Fragen je Horizont', 'horizonReview'),
    S('wegmarken', 'beurteilen', null, 'Wegmarken des Quartals beurteilen', 'milestoneReview'),
    S('engpass', 'beurteilen', null, 'Engpass für das nächste Quartal benennen', 'bottleneck'),
    { ...S('bilanz', 'beurteilen', 'UC1', 'Jahresbilanz je Handlungsfeld beurteilen', 'hfBilanz'), expert:true },
    { ...S('tsreviews', 'beurteilen', 'UC1', 'Teilstrategie-Reviews der Bereiche würdigen', 'tsAppraisal'), expert:true },
    S('abh', 'beurteilen', 'UC4', 'Abhängigkeiten zwischen Handlungsfeldern und Bereiche erkennen', 'deps'),
    S('portfolio', 'beurteilen', 'UC2', 'Portfolio grob priorisieren', 'portfolioPriority'),
    S('beschluesse', 'ableiten', 'UC5', 'Beschlüsse: Handlungsfelder, Ziele, Leitgedanke, Budgetanträge', 'decisions', 'decision'),
    { ...S('erwartungen', 'ableiten', 'UC6', 'Prüfaufträge und Erwartungen an Bereiche, Start Teilstrategie-Phase', 'expectations'), expert:true },
    S('jahresziele', 'ableiten', null, 'Jahresziele mit Wegmarken für das nächste Jahr', 'annualGoals'),
    S('nein', 'ableiten', null, 'Nein-Liste für das nächste Quartal', 'noList'),
    S('checkout', 'ableiten', null, 'Check-out, Session abschliessen', 'checkout'),
  ],
  halfyear: [
    S('prep', 'vorbereiten', null, 'Checkliste Portfolio, Kapazität, Zusagen, Umsetzungsstand', 'prep'),
    S('checkin', 'beurteilen', null, 'Check-in', 'checkin'),
    S('wegmarken', 'beurteilen', null, 'Wegmarken des Quartals beurteilen', 'milestoneReview'),
    S('engpass', 'beurteilen', null, 'Engpass für das nächste Quartal benennen', 'bottleneck'),
    { ...S('ausrichtung', 'beurteilen', 'UC1', 'Ausrichtung prüfen: Lücken in der Zielkette', 'alignment'), expert:true },
    S('portfolio', 'beurteilen', 'UC2', 'Portfolio beurteilen: Fortschritt, Gate, Wirkung', 'portfolioReview'),
    S('zusagen', 'beurteilen', 'UC4', 'Zusagen und Kapazitätskonflikte beurteilen', 'capacity'),
    { ...S('balance', 'beurteilen', 'UC2', 'Portfolio-Balance der Pipeline: Ambition und Explorationsbudget', 'balance'), expert:true },
    { ...S('gates', 'ableiten', 'UC5', 'Gates: G3 und G5', 'gates'), expert:true },
    S('beschluesse', 'ableiten', 'UC5', 'Beschlüsse: weiter, beschleunigen, pausieren, stoppen; Kapazität zuteilen', 'decisions', 'decision'),
    S('auftraege', 'ableiten', 'UC6', 'Aufträge, Zusagen, Bericht an den Verwaltungsrat freigeben', 'auftraege'),
    S('nein', 'ableiten', null, 'Nein-Liste für das nächste Quartal', 'noList'),
    S('checkout', 'ableiten', null, 'Check-out', 'checkout'),
  ],
  quarterly: [
    S('prep', 'vorbereiten', null, 'Checkliste Aufgaben, Bereichsberichte, Abhängigkeiten', 'prep'),
    S('wegmarken', 'beurteilen', null, 'Wegmarken des Quartals beurteilen', 'milestoneReview'),
    S('engpass', 'beurteilen', null, 'Engpass für das nächste Quartal benennen', 'bottleneck'),
    S('stand', 'beurteilen', 'UC2', 'Stand je Bereich, Guidance-Bedarf', 'unitStatus'),
    S('abh', 'beurteilen', 'UC4', 'Abhängigkeiten des Quartals erkennen', 'deps'),
    S('zusagen', 'ableiten', 'UC6', 'Zusagen vereinbaren, Guidance festhalten', 'agreements'),
    { ...S('gates', 'ableiten', 'UC5', 'Gates: G2 und G4, leichte Pfade zur Kenntnis', 'gates'), expert:true },
    S('beschluesse', 'ableiten', 'UC5', 'Beschlüsse', 'decisions', 'decision'),
    S('nein', 'ableiten', null, 'Nein-Liste für das nächste Quartal', 'noList'),
    S('checkout', 'ableiten', null, 'Check-out', 'checkout'),
  ],
  tsreview: [
    S('prep', 'vorbereiten', null, 'Checkliste Teilstrategie-Review', 'prep'),
    S('beitraege', 'beurteilen', 'UC1', 'Beiträge zu Jahreszielen bewerten', 'tsContrib'),
    S('initiativen', 'beurteilen', 'UC1', 'Vorhaben einschätzen', 'tsInitiatives'),
    S('segment', 'beurteilen', 'UC3', 'Was hat sich im Segment verändert?', 'tsSegment'),
    S('vorschlaege', 'ableiten', 'UC1', 'Vorschläge an die Leitung formulieren', 'tsProposals', 'proposal'),
    S('checkout', 'ableiten', null, 'Review abschliessen', 'checkout'),
  ],
  monthly: [
    S('prep', 'vorbereiten', null, 'Checkliste Monthly', 'prep'),
    S('stand', 'beurteilen', 'UC2', 'Stand der Aufgaben beurteilen', 'unitStatus'),
    S('abh', 'beurteilen', 'UC4', 'Was brauchen wir von anderen?', 'deps'),
    S('zusagen', 'ableiten', 'UC6', 'Zusagen vereinbaren', 'agreements'),
    { ...S('gates', 'ableiten', 'UC5', 'Pipeline: Wiedervorlagen und Ad-hoc-Gates', 'gates'), glOnly:true, expert:true },
    S('auftraege', 'ableiten', 'UC6', 'Aufträge festhalten', 'auftraege'),
    S('checkout', 'ableiten', null, 'Check-out', 'checkout'),
  ],
  gate: [
    S('prep', 'vorbereiten', null, 'Gate-Unterlagen prüfen', 'prep'),
    S('gate', 'beurteilen', 'UC2', 'Gate beurteilen und entscheiden', 'gate', 'decision'),
    S('checkout', 'ableiten', null, 'Check-out', 'checkout'),
  ],
  weekly: [
    S('prep', 'vorbereiten', null, 'Checkliste Weekly', 'prep'),
    S('stand', 'beurteilen', 'UC2', 'Was läuft?', 'unitStatus'),
    S('blocker', 'beurteilen', 'UC4', 'Was blockiert?', 'deps'),
    S('auftraege', 'ableiten', 'UC6', 'Aufträge der Woche festhalten', 'auftraege'),
    S('checkout', 'ableiten', null, 'Check-out', 'checkout'),
  ],
};

// Ein Format kann erst abgeschlossen werden, wenn es Ergebnisse erzeugt hat (Beschluss, Kenntnisnahme, Auftrag, Vorschlag)
export function sessionOutputs(session, decisions, tsReviews) {
  const dec = decisions.filter(d => d.sessionId === session.id);
  const auftraege = (session.followUps || []).filter(f => f.kind === 'auftrag');
  const proposals = session.type === 'tsreview' ? (tsReviews.find(r => r.sessionId === session.id)?.proposals || []) : [];
  return { dec, auftraege, proposals, count: dec.length + auftraege.length + proposals.length };
}

// ══ KOMPETENZMATRIX (8.3) ════════════════════════════════════════
export const INSTANCES = ['EINHEIT', 'CEO', 'GL', 'VR'];
export const INSTANCE_LABEL = { EINHEIT:'Bereich', CEO:'CEO', GL:'Leitung', VR:'Verwaltungsrat' };
// Entscheidtypen. ressource, teilstrategie und gate sind nur im Expertenmodus wählbar.
export const DECISION_TYPES = {
  aufgabe:'Aufgabe', zusage:'Zusage zwischen Bereichen', priorisierung:'Priorisierung', freigabe:'Freigabe eines Vorhabens',
  stopp:'Stopp eines Vorhabens', besetzung:'Besetzung im Bereich', budget:'Budget', ziel:'Quartalsziel', einstellung:'Einstellung',
  option:'Option wird Bereich', autonomie:'Aufstieg der Stufe', horizont:'Horizontwechsel', sonstiges:'Sonstiges',
  ressource:'Ressource', teilstrategie:'Teilstrategie', gate:'Gate-Entscheid',
};
export const EXPERT_DECISION_TYPES = ['ressource', 'teilstrategie', 'gate'];
export const AUTONOMY_LEVELS = { 1:'Stufe 1: Leitung entscheidet mit', 2:'Stufe 2: Bereich priorisiert selbst', 3:'Stufe 3: Bereich steuert sich selbst' };

// ══ ENTSCHEIDUNGEN NACH STUFE ════════════════════════════════════
// Wer entscheidet, hängt vom Entscheidtyp und von der Stufe des Bereichs ab.
// Index 0 = Stufe 1, 1 = Stufe 2, 2 = Stufe 3. Budget folgt den Grenzen unten.
const B_ = 'EINHEIT', L_ = 'GL';
export const AUTONOMY_MATRIX = {
  aufgabe:[B_, B_, B_], zusage:[B_, B_, B_],
  priorisierung:[L_, B_, B_], freigabe:[L_, B_, B_], sonstiges:[L_, B_, B_],
  stopp:[L_, L_, B_], besetzung:[L_, L_, B_], ressource:[L_, L_, B_],
  ziel:[L_, L_, L_], einstellung:[L_, L_, L_], option:[L_, L_, L_], autonomie:[L_, L_, L_], horizont:[L_, L_, L_], teilstrategie:[L_, L_, L_], gate:[L_, L_, L_],
};
// Grenzen in kCHF, im Admin einstellbar. Die Werte sind ein Vorschlag.
export const DEFAULT_COMPETENCE = { budgetL2:20, budgetL3:50, budgetVR:250 };
export function competenceLimits(competence) {
  const c = competence || {};
  const num = (k) => (c[k] === '' || c[k] == null || Number.isNaN(Number(c[k])) ? DEFAULT_COMPETENCE[k] : Number(c[k]));
  return { budgetL2:num('budgetL2'), budgetL3:num('budgetL3'), budgetVR:num('budgetVR') };
}
// Stufe eines Bereichs: 0 für die Leitung oder unbekannte Bereiche, sonst 1 bis 3
export function autonomyOf(u) {
  if (!u || Number(u.level) === 1 || u.id === 'GL') return 0;
  const a = Number(u.autonomy);
  return a >= 1 && a <= 3 ? a : 1;
}
// unit: Bereich (Objekt). Ohne Bereich entscheidet die Leitung.
export function requiredInstance(competence, type, amount, unit) {
  const lim = competenceLimits(competence);
  const amt = Number(amount) || 0;
  if (type === 'budget' && amt > lim.budgetVR) return 'VR';
  const lvl = autonomyOf(unit);
  if (!lvl) return 'GL';
  if (type === 'budget') {
    if (lvl === 2) return amt <= lim.budgetL2 ? B_ : L_;
    if (lvl === 3) return amt <= lim.budgetL3 ? B_ : L_;
    return L_;
  }
  return (AUTONOMY_MATRIX[type] || AUTONOMY_MATRIX.sonstiges)[lvl - 1];
}
export function checkCompetence(competence, sessionInstance, type, amount, unit) {
  const req = requiredInstance(competence, type, amount, unit);
  const ok = INSTANCES.indexOf(sessionInstance) >= INSTANCES.indexOf(req);
  return { required:req, ok, kind: ok ? null : 'vorlage_an' };
}
// Text beim Erfassen: «Entscheidet ihr» oder «Geht an …»
export function competenceText(comp) {
  return comp.ok ? 'Entscheidet ihr' : `Geht an ${comp.required === 'GL' ? 'Leitung' : INSTANCE_LABEL[comp.required]}`;
}

// ══ AUFSTIEGSREGEL (Hinweis, keine Sperre) ═══════════════════════
// Zwei Quartale in Folge die Wegmarken der eigenen Jahresziele erreicht, mindestens
// 90 Prozent der Zusagen gehalten, Kennzahlen des Bereichs im Zielbereich.
export function ascentHint({ unitId, goals = [], deps = [], kpis = [], today }) {
  const quarters = lastClosedQuarters(today, 2);
  const goalsOk = milestonesReached(goals, unitId, today);
  const due = deps.filter(d => d.ownerUnit === unitId && d.type !== 'blockiert' && d.neededBy && d.neededBy <= today);
  const held = due.filter(d => d.status === 'erledigt').length;
  const rate = due.length ? held / due.length : 1;
  const own = kpis.filter(k => k.owner === unitId);
  const kpiOk = own.every(k => kpiStatus(k) === 'green');
  const checks = [
    { id:'ziele', label:'Zwei Quartale in Folge die Wegmarken erreicht', ok:goalsOk, detail: quarters.map(x => goalQuarterKey(x.year, x.q)).reverse().join(', ') },
    { id:'zusagen', label:'Mindestens 90 Prozent der Zusagen gehalten', ok:rate >= 0.9, detail: due.length ? `${held} von ${due.length}` : 'keine fälligen Zusagen' },
    { id:'kennzahlen', label:'Kennzahlen des Bereichs im Zielbereich', ok:kpiOk, detail: own.length ? `${own.filter(k => kpiStatus(k) === 'green').length} von ${own.length} grün` : 'keine eigenen Kennzahlen' },
  ];
  return { checks, ready: checks.every(c => c.ok) };
}

// Beschlüsse aus älteren Fassungen (Entscheidungsregister) auf das Beschlussmodell heben
export function normalizeDecision(d) {
  const kind = d.kind === 'entscheid' ? 'beschluss' : (d.kind || 'beschluss');
  return { sessionId:null, proposalId:null, needId:null, decidedBy: d.tier === 1 ? 'GL' : 'EINHEIT', type:'sonstiges', proposalText:'', deviation:'', forwardedTo:null, amount:null,
    ...d, kind, decisionText: d.decisionText ?? d.text ?? '' };
}

// ══ BESCHLUSSBEDARFE (Zone 3, Tab Beschlüsse) ════════════════════
// N = P plus { kpis, capPeriod, agendaItems }
const unitLabel = (units, id) => { const u = (units || []).find(x => x.id === id); return u ? (u.level === 1 ? 'Leitung' : u.short || u.name) : id; };
export function decisionNeeds(N) {
  const today = N.today;
  const age = (d) => d ? Math.max(0, Math.round((parseISO(today) - parseISO(d)) / 86400000)) : 0;
  const decidedNeedIds = new Set(N.decisions.filter(d => d.needId).map(d => d.needId));
  const out = [];
  const push = (n) => { if (!decidedNeedIds.has(n.id)) out.push({ age: age(n.since), options:[], ...n }); };

  // Balance heute und morgen: unter der Zielquote entscheidet die Leitung (Schutz der Exploration)
  if (N.strategy && !N.expert) { const bn = balanceNeed(balanceOf({ initiatives:N.initiatives || [], cards:N.cards || [], strategy:N.strategy }), goalQuarterKey(calYear(today), calQuarter(today)), today); if (bn) push(bn); }
  // Entscheidungsbedarf aus Bereichsberichte
  N.units.forEach(u => (N.ressorts[u.id]?.entscheide || []).forEach(e => push({
    id:`ressort:${u.id}:${e.id}`, title:e.text, source:`Bericht ${u.level === 1 ? "Leitung" : (u.short || u.name)}`, since:e.since || `${N.ressorts[u.id]?.period || monthKey(today)}-01`, instance:requiredInstance(N.competence, e.type || 'sonstiges', e.amount, u), unitId:u.id, type:e.type || 'sonstiges', amount:e.amount ?? null,
    urgent:!!e.urgent, context:{ itemId:e.itemId, dependencyId:e.dependencyId, unitId:u.id, ressortEntry:e.id, amount:e.amount ?? null, targetAutonomy:e.targetAutonomy ?? null }, useCase:'UC5' })));
  // Abhängigkeiten: Entscheid nötig (sofern nicht schon als Ressort-Eintrag erfasst), strategisch eskaliert
  const ressortDeps = new Set(N.units.flatMap(u => (N.ressorts[u.id]?.entscheide || []).map(e => e.dependencyId).filter(Boolean)));
  N.A.list.filter(d => d.active && d.type === 'benoetigt_entscheid' && !ressortDeps.has(d.id)).forEach(d => push({
    id:`dep:${d.id}`, title:`Entscheid: ${d.description || d.from.title}`, source:`Abhängigkeit ${d.id} (${unitLabel(N.units, d.fromUnit)} → ${unitLabel(N.units, d.toUnit)})`, since:d.identifiedAt,
    instance: d.to.kind === 'unit' && d.to.tier === 1 ? 'GL' : 'EINHEIT', unitId: d.to.kind === 'unit' && d.to.tier === 1 ? 'GL' : d.toUnit, type:'sonstiges', context:{ dependencyId:d.id, itemId:d.fromId, unitId:d.fromUnit }, useCase:'UC4' }));
  N.A.list.filter(d => d.active && d.strategic && d.type !== 'benoetigt_entscheid' && !d.reasons.every(r => r.startsWith('Kapazität'))).forEach(d => push({
    id:`strat:${d.id}`, title:`Priorisierung: ${unitLabel(N.units, d.fromUnit)} braucht von ${unitLabel(N.units, d.toUnit)} – ${d.description || d.from.title}`, source:`Strategische Abhängigkeit ${d.id}: ${d.reasons.join(', ')}`, since:d.escalatedAt || d.identifiedAt,
    ...(() => { const inst = requiredInstance(N.competence, 'priorisierung', 0, N.units.find(u => u.id === d.toUnit)); return { instance:inst, unitId: inst === 'EINHEIT' ? d.toUnit : 'GL' }; })(),
    type:'priorisierung', context:{ dependencyId:d.id, itemId:d.fromId, unitId:d.toUnit }, useCase:'UC4' }));
  // Kapazitätskonflikte
  const periods = [0, 3, 6].map(m => periodKey(addMonths(today, m), N.capPeriod || 'quarter'));
  N.units.forEach(u => [...new Set(periods)].forEach(p => {
    const l = unitLoad({ ...N, units:N.units }, u.id, p, N.capPeriod || 'quarter');
    if (l.over) push({ id:`cap:${u.id}:${p}`, title:`Priorisierung Kapazität ${u.name} ${p}: ${l.total.toFixed(1)} Stellen Bedarf bei ${l.capacity} FTE`, source:'Auslastung Bereiche', since:today,
      instance:requiredInstance(N.competence, 'priorisierung', 0, u), unitId: autonomyOf(u) >= 2 ? u.id : 'GL', type:'priorisierung', options:['Eigene Aufgaben zurückstellen', 'Leistung für andere Bereiche priorisieren', 'Kapazität temporär erhöhen'],
      context:{ unitId:u.id, period:p, dependencyId: l.forOthers[0]?.id || null }, useCase:'UC4' });
  }));
  // Kennzahlen ausserhalb Korridor ohne Vorhaben
  (N.kpis || []).filter(k => kpiStatus(k) === 'red' || kpiStatus(k) === 'amber').forEach(k => {
    if (!hasLever(N, k.id)) push({ id:`kpi:${k.id}`, title:`${k.label} ausserhalb Ziel, kein Hebel in der Zielkette`, source:'Cockpit', since:addDays(today, -30), instance:'GL', unitId:'GL', type:'sonstiges',
      options:['Vorhaben anlegen', 'Zielwert anpassen', 'Bewusst akzeptieren'], context:{ kpiId:k.id }, useCase:'UC2' });
  });
  // Beschlüsse ohne Umsetzung
  N.decisions.filter(d => d.status === 'offen' && d.kind === 'beschluss' && age(d.date) > (N.overdueDays || 30)).forEach(d => push({
    id:`umsetzung:${d.id}`, title:`Umsetzung offen: ${d.decisionText}`, source:`Beschluss vom ${d.date}`, since:d.date, instance:d.decidedBy || 'GL', unitId:d.unitId, type:'sonstiges',
    options:['Umsetzung bestätigen', 'Termin neu setzen', 'Beschluss aufheben'], context:{ decisionId:d.id, unitId:d.unitId }, useCase:'UC5' }));
  // Vorschläge aus Teilstrategie-Reviews
  N.tsReviews.filter(r => r.completedAt).forEach(r => (r.proposals || []).filter(p => p.status === 'offen').forEach(p => push({
    id:`proposal:${p.id}`, title:p.text, source:`Vorschlag Teilstrategie-Review ${r.unitId}`, since:r.completedAt, instance:'GL', unitId:r.unitId, type: p.kind === 'ressource' ? 'ressource' : p.kind === 'initiative' ? 'freigabe' : 'teilstrategie',
    options:['annehmen', 'verändert annehmen', 'ablehnen'], context:{ proposalId:p.id, unitId:r.unitId }, useCase:'UC1' })));
  // Vorlagen an andere Instanz
  N.decisions.filter(d => d.kind === 'vorlage_an' && d.status === 'offen').forEach(d => push({
    id:`vorlage:${d.id}`, title:`Vorlage an ${d.forwardedTo}: ${d.decisionText || d.proposalText}`, source:`aus ${d.format || 'Register'}`, since:d.date, instance:d.forwardedTo, unitId:'GL', type:d.type,
    ventureId:d.ventureId || undefined, gateId:d.gateId || undefined,
    context:{ decisionId:d.id, amount:d.amount }, useCase:'UC5' }));
  // Gate-Bedarfe aus der Innovationspipeline
  ventureNeeds(N.ventures || [], today, N.competence).forEach(push);
  const agenda = new Map((N.agendaItems || []).map(a => [a.needId, a]));
  return out.map(n => ({ ...n, agenda: agenda.get(n.id) || null })).sort((a, b) => b.age - a.age);
}

export function hasLever(N, kpiId) {
  const goals = (N.goals || []).filter(g => g.kpiId === kpiId).map(g => g.id);
  return N.initiatives.some(i => goals.includes(i.goalId) && !['gestoppt', 'abgeschlossen'].includes(i.status));
}

// ══ AUSRICHTUNG: Kennzahlen und Lücken (9) ═══════════════════════
export function alignment(P) {
  const goals = P.goals || [];
  const covered = new Set(P.teilstrategien.flatMap(t => (t.contributions || []).map(c => c.goalId)));
  const l2 = L2(P);
  const tsOk = l2.filter(u => P.teilstrategien.some(t => t.unitId === u.id && t.status === 'verabschiedet'));
  const inis = P.initiatives.filter(i => !['gestoppt', 'abgeschlossen'].includes(i.status));
  const withMn = inis.filter(i => P.cards.some(c => c.initiativeId === i.id));
  const pa = pruefauftraege({ ...P, units:P.units }, P.A);
  const gaps = [
    ...goals.filter(g => !covered.has(g.id)).map(g => ({ kind:'ziel', id:g.id, text:`Ziel ohne Beitrag: ${g.text}`, unitId:g.ownerUnit || 'GL', action:'Beitrag beauftragen' })),
    ...P.teilstrategien.filter(t => t.status !== 'verabschiedet' || pa.some(p => p.unitId === t.unitId && p.open)).map(t => ({ kind:'ts', id:t.id, text:`Teilstrategie ${t.unitId}: ${t.status !== 'verabschiedet' ? `Status ${t.status}` : ''}${pa.some(p => p.unitId === t.unitId && p.open) ? `${t.status !== 'verabschiedet' ? ', ' : ''}offener Prüfauftrag` : ''}`, unitId:t.unitId, action:'Teilstrategie prüfen' })),
    ...inis.filter(i => !withMn.includes(i)).map(i => ({ kind:'initiative', id:i.id, text:`Vorhaben ohne Aufgaben: ${i.title}`, unitId:i.unitId, action:'Aufgabe planen' })),
    ...P.teilstrategien.flatMap(t => contributionGaps(t, P.initiatives, P.ventures || []).map(c => ({ kind:'beitrag', id:`${t.id}:${c.goalId}`, text:`Beitrag ${t.unitId} zu «${(goals.find(g => g.id === c.goalId) || {}).text || c.goalId}» ohne Vorhaben`, unitId:t.unitId, action:'Vorhaben anlegen', goalId:c.goalId, tsId:t.id }))),
  ];
  return {
    goals:{ ok: goals.filter(g => covered.has(g.id)).length, total: goals.length },
    ts:{ ok: tsOk.length, total: l2.length },
    inis:{ ok: withMn.length, total: inis.length },
    gaps,
  };
}
