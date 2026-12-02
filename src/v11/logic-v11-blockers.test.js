import { describe, it, expect } from 'vitest';
import { createBlocker, convertBlocker, zusageDraft } from './blockers.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';

const T = '2026-12-02';
const D = buildDemo(T, DEFAULT_CADENCE, 'heute');

describe('Paket H: Blocker und Zusage', () => {
  it('Blocker mit Text, Aufgabe und Empfänger, Termin Monatsende', () => {
    const b = createBlocker(D.deps, { text:'  Freigabe fehlt ', fromId:'c1', fromUnit:'CO', toUnit:'UM', today:T });
    expect(b).toMatchObject({ type:'blockiert', toId:'UM', toKind:'unit', status:'offen', description:'Freigabe fehlt', neededBy:'2026-12-31' });
    expect(D.deps.some(d => d.id === b.id)).toBe(false);
  });
  it('Vorschlag aus dem Demo-Blocker: CEO, zweite Bezugsperson, Monatsende', () => {
    const b = D.deps.find(d => d.id === 'DEP-0001');
    expect(zusageDraft(b, T)).toEqual({ ownerPerson:'CEO', text:'Zweite Bezugsperson bei Kunde C einführen', neededBy:b.proposal.neededBy });
  });
  it('Umwandeln: Blocker erledigt, neue Zusage des CEO an Change', () => {
    const b = D.deps.find(d => d.id === 'DEP-0001');
    const r = convertBlocker(D.deps, b.id, { ...zusageDraft(b, T), ownerUnit:'GL' }, T);
    expect(r.ok).toBe(true);
    expect(r.deps.find(d => d.id === b.id).status).toBe('erledigt');
    expect(r.zusage).toMatchObject({ type:'liefert', ownerPerson:'CEO', ownerUnit:'GL', status:'vereinbart', fromId:b.fromId, fromBlocker:b.id });
    expect(r.deps).toHaveLength(D.deps.length + 1);
  });
  it('ohne Wer, Was oder Bis wann keine Zusage', () => {
    expect(convertBlocker(D.deps, 'DEP-0001', { ownerPerson:'', text:'x', neededBy:T }, T).ok).toBe(false);
    expect(convertBlocker(D.deps, 'DEP-0001', { ownerPerson:'CEO', text:' ', neededBy:T }, T).ok).toBe(false);
  });
});
