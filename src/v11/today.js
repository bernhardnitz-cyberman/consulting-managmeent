// ══ HEUTE: «Was ist für mich dran?» ══════════════════════════════
// Höchstens fünf Punkte, nach Fälligkeit sortiert. Die Perspektive entscheidet:
//   Leitung  → Beschlüsse der Leitung, Blocker und Zusagen an die Leitung, nächstes Treffen
//   Bereich  → Beschlüsse des Bereichs, Blocker und Zusagen an den Bereich, fällige Aufgaben
//   Person   → eigene Zusagen, eigene Aufgaben, Beschlüsse nur als Bereichs- oder Leitungsmitglied
// Jeder Punkt trägt einen Link, der in einem Klick zum Ziel führt.

import { addDays } from './config.js';

export const HEUTE_MAX = 5;
export const HEUTE_MAX_DECISIONS = 3;

const LEITUNG_INSTANCES = ['GL', 'CEO', 'VR'];
const DONE_DEP = ['erledigt'];

// persp: { mode:'gl'|'unit'|'person', unitId, personId, isLead, isGl }
export function heuteItems(H) {
  const { persp, needs = [], deps = [], cards = [], nextMeeting = null, today } = H;
  const soon = addDays(today, 14);
  const out = [];

  // 1. Beschlüsse
  const myNeeds = needs.filter(n => {
    if (persp.mode === 'gl') return LEITUNG_INSTANCES.includes(n.instance);
    if (persp.mode === 'unit') return n.instance === 'EINHEIT' && (n.unitId === persp.unitId || n.context?.unitId === persp.unitId);
    if (persp.mode === 'person') {
      if (persp.isGl) return LEITUNG_INSTANCES.includes(n.instance);
      if (persp.isLead) return n.instance === 'EINHEIT' && (n.unitId === persp.unitId || n.context?.unitId === persp.unitId);
    }
    return false;
  });
  myNeeds
    .map(n => ({ kind:'beschluss', id:`need:${n.id}`, title:n.title, due: n.dueDate || n.since || today, urgent: !!n.urgent, sub: n.unitId && n.unitId !== 'GL' ? n.unitId : null,
      link:{ view:'absprachen', sub:'beschluesse', needId:n.id }, need:n }))
    .sort((a, b) => (b.urgent - a.urgent) || a.due.localeCompare(b.due))
    .slice(0, HEUTE_MAX_DECISIONS)
    .forEach(x => out.push(x));

  // 2. Blocker, die bei mir liegen (Adressat ist mein Bereich bzw. die Leitung)
  const target = persp.mode === 'gl' || (persp.mode === 'person' && persp.isGl) ? 'GL' : persp.unitId;
  deps.filter(d => d.type === 'blockiert' && !DONE_DEP.includes(d.status) && d.toKind === 'unit' && d.toId === target && (persp.mode !== 'person' || persp.isGl || persp.isLead))
    .forEach(d => out.push({ kind:'blocker', id:`dep:${d.id}`, title:`Blocker: ${d.description}`, due: d.neededBy || today, urgent:true, sub:d.ownerUnit,
      link:{ view:'absprachen', sub:'zusagen', depId:d.id }, dep:d }));

  // 3. Zusagen, die ich halten muss (gefährdete zuerst)
  const mineAsGiver = (d) => {
    if (d.type === 'blockiert' || DONE_DEP.includes(d.status)) return false;
    if (persp.mode === 'person') return d.ownerPerson === persp.personId;
    if (persp.mode === 'gl') return d.ownerUnit === 'GL';
    return d.ownerUnit === persp.unitId;
  };
  deps.filter(mineAsGiver)
    .filter(d => d.status === 'gefaehrdet' || (d.neededBy && d.neededBy <= soon))
    .forEach(d => out.push({ kind:'zusage', id:`dep:${d.id}`, title:`Zusage: ${d.description}`, due: d.neededBy || today, urgent: d.status === 'gefaehrdet', sub:d.ownerUnit,
      link:{ view:'absprachen', sub:'zusagen', depId:d.id }, dep:d }));

  // 4. Aufgaben (nur Bereich und Person): fällig in den nächsten 14 Tagen oder überfällig
  if (persp.mode !== 'gl') {
    cards.filter(c => c.col !== 'done' && c.dueDate && c.dueDate <= soon)
      .filter(c => persp.mode === 'person' ? c.owner === persp.personId : c.unitId === persp.unitId)
      .forEach(c => out.push({ kind:'aufgabe', id:`card:${c.id}`, title:`Aufgabe: ${c.title}`, due:c.dueDate, urgent: c.dueDate < today, sub:c.unitId,
        link:{ view:'arbeit', sub:'aufgaben', cardId:c.id }, card:c }));
  }

  // Nach Fälligkeit, Beschlüsse und Blocker gewinnen bei Gleichstand
  const rank = { blocker:0, beschluss:1, zusage:2, aufgabe:3 };
  const sorted = out.sort((a, b) => a.due.localeCompare(b.due) || (rank[a.kind] - rank[b.kind]));
  const decisions = sorted.filter(x => x.kind === 'beschluss');
  const rest = sorted.filter(x => x.kind !== 'beschluss');
  // Platz für das nächste Treffen reservieren, Beschlüsse haben Vorrang vor dem Rest
  const slots = HEUTE_MAX - (nextMeeting ? 1 : 0);
  const picked = [...decisions, ...rest].slice(0, slots);
  if (nextMeeting) picked.push({ kind:'treffen', id:`meet:${nextMeeting.type}:${nextMeeting.date}`, title:nextMeeting.title, due:nextMeeting.date, urgent:false,
    link:{ view:'rhythmus', sub:'kalender', event:nextMeeting }, event:nextMeeting });
  return picked.sort((a, b) => a.due.localeCompare(b.due) || (rank[a.kind] ?? 4) - (rank[b.kind] ?? 4));
}
