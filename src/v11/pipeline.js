// ══ INNOVATIONSPIPELINE: Phasen und Gates (Briefing v10 G) ═══════
// Eigener Explorations-Strang neben der Umsetzungskaskade. Reine Funktionen.
// Begriff im Produkt: «Phasen und Gates» bzw. «Innovationspipeline».

import { addDays, parseISO } from './config.js';

export const V_PHASES = ['P1', 'P2', 'P3', 'P4', 'P5'];
export const PHASE_META = {
  P1: { label:'Entdecken',              question:'Lohnt es sich, hinzuschauen?',                      days:42,  funding:'keine, Eigenzeit' },
  P2: { label:'Prüfen',                 question:'Ist das Problem real, und könnten wir es lösen?',   days:84,  funding:'kleines Prüfbudget' },
  P3: { label:'Validieren',             question:'Wollen Kunden das, können wir es, trägt es sich?',  days:182, funding:'Validierungsbudget, dosiert' },
  P4: { label:'Entwickeln',             question:'Ist es bereit für den Markt?',                      days:365, funding:'Entwicklungsbudget' },
  P5: { label:'Einführen und Beobachten', question:'Verdienen wir damit, und skalieren wir?',         days:183, funding:'Betriebsbudget der Einheit' },
};
export const GATE_META = {
  G1: { label:'Aufnahme',    from:'P1', to:'P2', instance:'EINHEIT', format:'quarterly', releases:'Prüfbudget' },
  G2: { label:'Validierung', from:'P2', to:'P3', instance:'GL',      format:'quarterly', releases:'Validierungsbudget' },
  G3: { label:'Entwicklung', from:'P3', to:'P4', instance:'GL',      format:'halfyear',  releases:'Entwicklungsbudget, Kapazität der Einheiten' },
  G4: { label:'Markt',       from:'P4', to:'P5', instance:'GL',      format:'quarterly', releases:'Launch' },
  G5: { label:'Skalierung',  from:'P5', to:null, instance:'GL',      format:'halfyear',  releases:'Übergang in die Kaskade oder Rückbau' },
};
export const GATE_DECISIONS = {
  weiter:    { label:'Weiter',     color:'#2F8F8A' },
  zurueck:   { label:'Zurück',     color:'#5B7A99' },
  halten:    { label:'Halten',     color:'#C47D0A' },
  beenden:   { label:'Beenden',    color:'#7A68A6' },
  umwandeln: { label:'Umwandeln',  color:'#1F3A5F' },
};
export const AMBITIONS = { kern:'Kern', angrenzend:'angrenzend', transformativ:'transformativ' };
export const AMBITION_COLOR = { kern:'#5B7A99', angrenzend:'#2F8F8A', transformativ:'#7A68A6' };
export const DIMENSIONS = { desirability:'Desirability (gewünscht)', feasibility:'Feasibility (machbar)', viability:'Viability (trägt sich)' };
export const EVIDENCE_LEVELS = ['0 Meinung', '1 Sekundärdaten', '2 Interviews/Umfrage', '3 Verhalten in Test/Prototyp', '4 Kauf/Nutzung am Markt'];
export const VERDICTS = { ok:'ok', ok_mit_auflagen:'ok mit Auflagen', nicht_ok:'nicht ok' };

// Regeln, aus denen Muss-Kriterien gebaut werden (im Admin wählbar). 'manuell' = Häkchen am Vorhaben.
export const RULES = {
  problem:     { text:'Problem in einem Satz formuliert',                       check:(v) => (v.problem || '').trim().length > 10 },
  hf:          { text:'Handlungsfeld zugeordnet',                                check:(v) => !!v.hf },
  sponsor:     { text:'Sponsor benannt',                                         check:(v) => !!v.sponsor },
  ambition:    { text:'Ambitionsstufe gesetzt',                                  check:(v) => !!v.ambition },
  annahmen:    { text:'Kernannahmen gelistet (mind. 3, davon eine kritisch)',    check:(v) => (v.assumptions || []).length >= 3 && v.assumptions.some(a => a.critical) },
  hypothese:   { text:'Lösungshypothese formuliert',                             check:(v) => (v.solutionHypothesis || '').trim().length > 10 },
  evidenz3:    { text:'Je Dimension mind. eine Annahme mit Evidenz Stufe 3+',    check:(v) => Object.keys(DIMENSIONS).every(d => (v.assumptions || []).some(a => a.dimension === d && a.evidenceLevel >= 3 && a.status !== 'widerlegt')) },
  pruefer:     { text:'Stellungnahmen aller Pflichtprüfer vorhanden',            check:(v, ctx) => missingReviewers(v, ctx.gateId, ctx.reviewers).length === 0 },
  kapazitaet:  { text:'Kapazitätsbedarf je Einheit beziffert',                   check:(v) => (v.capacityNeeds || []).length > 0 && v.capacityNeeds.every(c => Number(c.fte) > 0) },
  abhaengig:   { text:'Abhängigkeiten erfasst',                                  check:(v, ctx) => (ctx.deps || []).some(d => d.fromId === v.id) || !!v.noDependencies },
  wirtschaft:  { text:'Wirtschaftlichkeit grob beziffert (DB, Investition, Amortisation)', check:(v) => !!(v.economics && v.economics.db && v.economics.investment) },
  postlaunch:  { text:'Post-Launch-KPIs über zwei Perioden erfasst',             check:(v) => (v.postLaunch?.kpis || []).filter(k => k.actual != null).map(k => k.period).filter((p, i, a) => a.indexOf(p) === i).length >= 2 },
  manuell:     { text:'(manuell bestätigt)',                                     check:(v, ctx) => !!(v.manualChecks || {})[ctx.criterionId] },
};

export const DEFAULT_GATE_CRITERIA = {
  G1: { must:[{ id:'g1a', rule:'problem' }, { id:'g1b', rule:'hf' }, { id:'g1c', rule:'sponsor' }], value:['fit', 'nutzen'] },
  G2: { must:[{ id:'g2a', rule:'problem' }, { id:'g2b', rule:'annahmen' }, { id:'g2c', rule:'hf' }, { id:'g2d', rule:'ambition' }, { id:'g2e', rule:'sponsor' }], value:['fit', 'nutzen', 'markt', 'machbarkeit', 'risiko'] },
  G3: { must:[{ id:'g3a', rule:'evidenz3' }, { id:'g3b', rule:'pruefer' }, { id:'g3c', rule:'kapazitaet' }, { id:'g3d', rule:'abhaengig' }, { id:'g3e', rule:'wirtschaft' }], value:['fit', 'nutzen', 'markt', 'machbarkeit', 'wirtschaft', 'risiko', 'nachhaltigkeit', 'balance'] },
  G4: { must:[{ id:'g4a', rule:'pruefer' }, { id:'g4b', rule:'manuell', text:'Betriebs- und Supportprozess bereit' }], value:['nutzen', 'machbarkeit', 'risiko'] },
  G5: { must:[{ id:'g5a', rule:'postlaunch' }], value:['wirtschaft', 'nutzen', 'fit'] },
};
export const VALUE_CRITERIA = {
  fit:'Strategischer Fit zum Handlungsfeld', nutzen:'Kundennutzen', markt:'Marktpotenzial', machbarkeit:'Machbarkeit mit eigenen Capabilities',
  wirtschaft:'Wirtschaftlichkeit', risiko:'Risiko (5 = gering)', nachhaltigkeit:'Nachhaltigkeitsbeitrag', balance:'Beitrag zur Portfolio-Balance',
};
export const DEFAULT_REVIEWERS = { G1:[], G2:[], G3:['Betrieb', 'Recht', 'Informationssicherheit', 'Netz', 'Finanzen'], G4:['Betrieb', 'Kundenservice', 'Kommunikation'], G5:[] };
export const DEFAULT_PIPELINE_SETTINGS = { target:{ kern:70, angrenzend:20, transformativ:10 }, tolerance:10, reserve:200, lightThreshold:150 };

// ── Pfad und nächstes Gate ──
// Leichter Pfad (Kern unter Schwelle): Start in P2, G2 enthält die Aufnahme, G4 entfällt,
// die Einheitsleitung entscheidet G2 und G3.
export function isLight(v, settings) { return v.ambition === 'kern' && Number(v.plannedDevBudget || 0) < Number((settings || DEFAULT_PIPELINE_SETTINGS).lightThreshold); }
export function gateFor(v) {
  const light = v.pathType === 'leicht';
  return { P1:'G1', P2:'G2', P3:'G3', P4: light ? null : 'G4', P5:'G5' }[v.phase] || null;
}
export function gateLabel(gateId, v) { return gateId === 'G2' && v?.pathType === 'leicht' ? 'G1+G2 Aufnahme und Validierung' : `${gateId} ${GATE_META[gateId]?.label || ''}`; }
export function nextPhase(v, gateId) {
  if (v.pathType === 'leicht' && v.phase === 'P4') return 'P5';
  return GATE_META[gateId]?.to || null;
}
export function prevPhase(phase) { const i = V_PHASES.indexOf(phase); return i > 0 ? V_PHASES[i - 1] : phase; }
export function gateInstance(v, gateId, competence) {
  if (v.pathType === 'leicht' && ['G2', 'G3'].includes(gateId)) return 'EINHEIT';
  if (gateId === 'G3') {
    const th = competence?.budget?.thresholdVR ?? 500;
    if (Number(v.plannedDevBudget || 0) > Number(th)) return 'VR';
  }
  return GATE_META[gateId]?.instance || 'GL';
}
export function allowedDecisions(v, gateId) {
  const out = ['weiter', 'zurueck', 'halten', 'beenden'];
  if (['G3', 'G5'].includes(gateId)) out.push('umwandeln');
  return out.filter(d => !(d === 'halten' && (v.holdCount || 0) >= 2)).filter(d => !(d === 'zurueck' && v.phase === 'P1'));
}

// ── Prüfer und Kriterien ──
export function missingReviewers(v, gateId, reviewers) {
  const req = (reviewers || DEFAULT_REVIEWERS)[gateId] || [];
  const have = new Set((v.statements || []).filter(s => s.gateId === gateId).map(s => s.function));
  return req.filter(f => !have.has(f));
}
export function maturityChecks(v, gateId, ctx = {}) {
  const crit = (ctx.criteria || DEFAULT_GATE_CRITERIA)[gateId] || { must:[] };
  return crit.must.map(c => {
    const r = RULES[c.rule] || RULES.manuell;
    const ok = !!r.check(v, { ...ctx, gateId, criterionId:c.id });
    const missing = c.rule === 'pruefer' ? missingReviewers(v, gateId, ctx.reviewers) : [];
    return { id:c.id, rule:c.rule, text: c.text || r.text + (missing.length ? `: fehlt ${missing.join(', ')}` : ''), ok };
  });
}
export function mustOpen(v, gateId, ctx) { return maturityChecks(v, gateId, ctx).filter(c => !c.ok); }

// ── Lernkennzahlen (2.6) ──
export function leanMetrics(v, today) {
  const crit = (v.assumptions || []).filter(a => a.critical);
  const tested = (v.assumptions || []).map(a => a.lastTestedAt).filter(Boolean).sort();
  const f = (v.funding || []);
  const approved = f.reduce((s, x) => s + (Number(x.approved) || 0), 0);
  const spent = f.reduce((s, x) => s + (Number(x.spent) || 0), 0);
  const inPhase = v.phaseSince ? Math.round((parseISO(today) - parseISO(v.phaseSince)) / 86400000) : 0;
  const norm = PHASE_META[v.phase]?.days || 90;
  return { critical: crit.length, critical3: crit.filter(a => a.evidenceLevel >= 3).length,
    daysSinceTest: tested.length ? Math.round((parseISO(today) - parseISO(tested.at(-1))) / 86400000) : null,
    approved, spent, inPhase, norm, overdue: inPhase > norm };
}
export function evidenceByDimension(v) {
  return Object.fromEntries(Object.keys(DIMENSIONS).map(d => {
    const crit = (v.assumptions || []).filter(a => a.dimension === d && a.critical);
    const max = crit.length ? Math.max(...crit.filter(a => a.status !== 'widerlegt').map(a => a.evidenceLevel), 0) : 0;
    return [d, { crit, max, refuted: crit.some(a => a.status === 'widerlegt') }];
  }));
}

// ── Portfolio-Balance und Explorationsbudget (2.7) ──
export function portfolioBalance(ventures, settings) {
  const s = { ...DEFAULT_PIPELINE_SETTINGS, ...(settings || {}) };
  const act = ventures.filter(v => ['aktiv', 'gehalten'].includes(v.status));
  const pct = (part, total) => total ? Math.round(part / total * 100) : 0;
  const byCount = {}, byBudget = {};
  const totalBudget = act.reduce((x, v) => x + (v.funding || []).reduce((y, f) => y + (Number(f.approved) || 0), 0), 0);
  Object.keys(AMBITIONS).forEach(k => {
    const l = act.filter(v => v.ambition === k);
    byCount[k] = pct(l.length, act.length);
    byBudget[k] = pct(l.reduce((x, v) => x + (v.funding || []).reduce((y, f) => y + (Number(f.approved) || 0), 0), 0), totalBudget);
  });
  const deviation = Object.keys(AMBITIONS).filter(k => Math.abs(byBudget[k] - (s.target[k] || 0)) > s.tolerance);
  return { byCount, byBudget, target:s.target, tolerance:s.tolerance, deviation, count:act.length, totalBudget };
}
// Reserve gilt für P2 und P3 über die letzten 12 Monate (rollierend)
export function explorationBudget(ventures, settings, today) {
  const s = { ...DEFAULT_PIPELINE_SETTINGS, ...(settings || {}) };
  const from = today ? addDays(today, -365) : '0000';
  const used = ventures.flatMap(v => (v.funding || []).filter(f => ['P2', 'P3'].includes(f.phase) && (!f.at || f.at >= from))).reduce((x, f) => x + (Number(f.spent) || 0), 0);
  return { used, reserve:Number(s.reserve) || 0, pct: s.reserve ? Math.round(used / s.reserve * 100) : 0 };
}
export function throughput(ventures) {
  const per = {}; const ended = {};
  ventures.forEach(v => {
    const g = (v.gates || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    g.forEach((x, i) => { if (i > 0 && x.decision === 'weiter') (per[x.gateId] ||= []).push(Math.round((parseISO(x.date) - parseISO(g[i - 1].date)) / 86400000)); });
    if (v.status === 'beendet') ended[v.endedInPhase || v.phase] = (ended[v.endedInPhase || v.phase] || 0) + 1;
  });
  const median = (l) => { if (!l?.length) return null; const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  return { medianDays: Object.fromEntries(Object.keys(GATE_META).map(k => [k, median(per[k])])), endedByPhase: ended };
}

// ── Gate-Bedarfe für Zone 3 / Tab Beschlüsse ──
export function ventureNeeds(ventures, today, competence) {
  const out = [];
  ventures.filter(v => ['aktiv', 'gehalten'].includes(v.status)).forEach(v => {
    const g = gateFor(v);
    const refuted = (v.assumptions || []).filter(a => a.critical && a.status === 'widerlegt');
    const lastGate = (v.gates || []).map(x => x.date).sort().at(-1);
    if (refuted.length && g && !(lastGate && lastGate >= (refuted[0].lastTestedAt || '0000'))) out.push({ id:`venture:refuted:${v.id}`, ventureId:v.id, gateId:g, presetDecision:'zurueck', title:`Gate-Bedarf ${v.title}: kritische Annahme widerlegt – zurück oder beenden?`, source:`Pipeline ${v.phase} · «${refuted[0].text}»`, since:refuted[0].lastTestedAt || today, instance:gateInstance(v, g, competence), unitId:v.ownerUnit, type:'gate', useCase:'UC2', context:{ ventureId:v.id, unitId:v.ownerUnit } });
    else if (g && v.nextGateDue && v.nextGateDue <= addDays(today, 45)) out.push({ id:`venture:gate:${v.id}:${g}:${v.nextGateDue}`, ventureId:v.id, gateId:g, title:`${gateLabel(g, v)} fällig: ${v.title}`, source:`Pipeline ${v.phase}${v.status === 'gehalten' ? ` · gehalten (${v.holdCount}×), Wiedervorlage` : ''}`, since:v.nextGateDue, instance:gateInstance(v, g, competence), unitId:v.ownerUnit, type:'gate', useCase:'UC2', context:{ ventureId:v.id, unitId:v.ownerUnit } });
  });
  return out;
}

// Gate-Entscheid anwenden. Liefert das neue Vorhaben, neue Abhängigkeiten (ab G3) und ggf. eine neue Initiative.
export function applyGateDecision(v, gateId, decision, p, ctx) {
  const today = ctx.today;
  const entry = { gateId, date:today, decision, decisionId:p.decisionId || null, score:p.score || {}, reviewerStatements:(v.statements || []).filter(s => s.gateId === gateId), note:p.note || '', overrides:p.overrides || [] };
  let nv = { ...v, gates:[...(v.gates || []), entry] };
  const newDeps = []; let initiative = null;
  if (decision === 'weiter') {
    const to = nextPhase(v, gateId);
    nv = { ...nv, phase: to || v.phase, phaseSince:today, status:'aktiv', holdCount:0, nextGateDue:p.nextGateDue || null,
      funding:[...(v.funding || []), ...(to && Number(p.budget) > 0 ? [{ phase:to, approved:Number(p.budget), spent:0, at:today }] : [])] };
    if (gateId === 'G3') (v.capacityNeeds || []).forEach((c, i) => newDeps.push({ id:`${ctx.depIdBase}-${i}`, fromId:v.id, toId:c.unitId, toKind:'unit', type:'benoetigt_ressource',
      identifiedTier:1, identifiedIn:ctx.format || 'halfyear', identifiedAt:today, description:`Kapazität für ${v.title} (Entwickeln)`, neededBy:addDays(today, 60), status:'vereinbart',
      ownerUnit:c.unitId, ownerPerson:null, escalatedTo:null, escalatedAt:null, note:'Durch Gate G3 gebunden', fteDemand:Number(c.fte) || 0, links:{} }));
  }
  if (decision === 'zurueck') nv = { ...nv, phase:prevPhase(v.phase), phaseSince:today, status:'aktiv', holdCount:0, nextGateDue:p.nextGateDue || null, bounceReason:p.note || '' };
  if (decision === 'halten') nv = { ...nv, status:'gehalten', holdCount:(v.holdCount || 0) + 1, nextGateDue:p.nextGateDue || addDays(today, 90) };
  if (decision === 'beenden') nv = { ...nv, status:'beendet', endedAt:today, endedInPhase:v.phase, learnings:p.learnings || v.learnings };
  if (decision === 'umwandeln') {
    initiative = { id:`ini-${v.id}`, hf:v.hf, title:v.title, owner:v.lead || '', status:'aktiv', from:today.slice(0, 7), to:addDays(today, 365).slice(0, 7), budget:Number(p.budget) || 0,
      desc:v.solutionHypothesis || '', ergebnis:'Aus der Innovationspipeline übernommen', created:today, completed:null, unitId:v.ownerUnit, tsId:ctx.tsId || '', goalId:ctx.goalId || '',
      participatingUnits:[], kind:'intern', gate:null, outcome:null, postLaunchKpi:null, capabilities:(v.capabilities || []).map(c => ({ capId:c.capabilityId, mode:c.builds ? 'builds' : 'uses' })),
      nachhaltigkeit:!!v.nachhaltigkeit, nachhaltigkeitBezug:'', verzoegert:false, guidance:[], ventureId:v.id };
    nv = { ...nv, status:'umgewandelt', convertedToInitiativeId:initiative.id, convertedAt:today, learnings:p.learnings || v.learnings };
  }
  return { venture:nv, deps:newDeps, initiative };
}

export function learningsValid(l) { return !!l && ['confirmed', 'refuted', 'wouldDoDifferently'].every(k => (l[k] || '').trim().length > 0); }
