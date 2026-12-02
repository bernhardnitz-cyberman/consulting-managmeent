import { describe, it, expect } from 'vitest';
import { heuteItems, HEUTE_MAX } from './today.js';

const T = '2026-12-02';
const need = (id, instance, unitId, since) => ({ id, instance, unitId, title:id, since, context:{ unitId } });
const meeting = { type:'monthly', date:'2026-12-08', title:'Monthly der Leitung' };

describe('Paket C: Heute', () => {
  it('höchstens fünf Punkte, höchstens drei Beschlüsse, Treffen immer dabei', () => {
    const needs = ['a','b','c','d','e'].map((x, i) => need(x, 'GL', 'CO', `2026-11-0${i + 1}`));
    const deps = [{ id:'D1', type:'blockiert', toKind:'unit', toId:'GL', status:'offen', description:'Kunde C', neededBy:'2026-12-31', ownerUnit:'GL' },
      { id:'D2', type:'liefert', status:'gefaehrdet', ownerUnit:'GL', description:'x', neededBy:'2026-12-05' }];
    const r = heuteItems({ persp:{ mode:'gl' }, needs, deps, cards:[], nextMeeting:meeting, today:T });
    expect(r.length).toBe(HEUTE_MAX);
    expect(r.filter(x => x.kind === 'beschluss')).toHaveLength(3);
    expect(r.some(x => x.kind === 'treffen')).toBe(true);
    expect(r.map(x => x.due)).toEqual([...r.map(x => x.due)].sort());
  });
  it('Perspektive entscheidet: Bereich sieht nur Bereichsbeschlüsse, Leitung nur Leitungsbeschlüsse', () => {
    const needs = [need('g', 'GL', 'CO', '2026-11-01'), need('u', 'EINHEIT', 'CO', '2026-11-02'), need('x', 'EINHEIT', 'UM', '2026-11-02')];
    const gl = heuteItems({ persp:{ mode:'gl' }, needs, deps:[], cards:[], today:T });
    const co = heuteItems({ persp:{ mode:'unit', unitId:'CO' }, needs, deps:[], cards:[], today:T });
    expect(gl.map(x => x.need.id)).toEqual(['g']);
    expect(co.map(x => x.need.id)).toEqual(['u']);
  });
  it('Person: eigene Zusagen und eigene fällige Aufgaben, jeder Punkt mit Link', () => {
    const deps = [{ id:'D3', type:'liefert', status:'vereinbart', ownerPerson:'B3', ownerUnit:'CO', description:'Zielbild', neededBy:'2026-12-06' }];
    const cards = [{ id:'c1', col:'bearbeitung', owner:'B3', unitId:'CO', title:'A', dueDate:'2026-12-10' }, { id:'c2', col:'done', owner:'B3', unitId:'CO', title:'B', dueDate:'2026-12-03' },
      { id:'c3', col:'geplant', owner:'B4', unitId:'CO', title:'C', dueDate:'2026-12-03' }];
    const r = heuteItems({ persp:{ mode:'person', personId:'B3', unitId:'CO' }, needs:[need('u','EINHEIT','CO','2026-11-01')], deps, cards, today:T });
    expect(r.map(x => x.kind)).toEqual(['zusage', 'aufgabe']);
    r.forEach(x => expect(x.link.view).toBeTruthy());
  });
});
