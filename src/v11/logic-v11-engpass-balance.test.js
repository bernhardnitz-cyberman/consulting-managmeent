import { describe, it, expect } from 'vitest';
import { BOTTLENECK_TYPES, bottleneckOf, withBottleneck, addressing, bottleneckNotes } from './engpass.js';
import { balanceOf, balanceNeed, protectedChange, iniMode, DEFAULT_BALANCE_TARGET } from './balance.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';
import { FORMAT_FLOWS } from './process.js';

const T = '2026-12-02';

describe('Engpass des Quartals', () => {
  it('drei Typen mit Hinweis', () => {
    expect(Object.keys(BOTTLENECK_TYPES)).toEqual(['operativ', 'strukturell', 'kulturell']);
    Object.values(BOTTLENECK_TYPES).forEach(t => expect(t.hint.length).toBeGreaterThan(20));
  });
  it('setzen, lesen, Vorhaben zuordnen', () => {
    let st = withBottleneck({}, 'Q1 2027', { text:'Entscheide dauern zu lange', type:'strukturell', iniIds:['a', 'x'] });
    const b = bottleneckOf(st, 'Q1 2027');
    expect(b.type).toBe('strukturell');
    expect(bottleneckOf(st, 'Q2 2027')).toBeNull();
    expect(addressing(b, [{ id:'a', status:'aktiv' }, { id:'x', status:'abgeschlossen' }]).map(i => i.id)).toEqual(['a']);
    st = withBottleneck(st, 'Q1 2027', { text:'' });
    expect(bottleneckOf(st, 'Q1 2027')).toBeNull();
  });
  it('Hinweise: kein Vorhaben, systemischer Engpass hat Vorrang', () => {
    expect(bottleneckNotes(null)[0].id).toBe('fehlt');
    const n = bottleneckNotes({ text:'x', type:'kulturell', iniIds:[] }, []).map(x => x.id);
    expect(n).toEqual(['ohne', 'vorrang']);
    expect(bottleneckNotes({ text:'x', type:'operativ', iniIds:['a'] }, [{ id:'a', status:'aktiv' }])).toEqual([]);
  });
  it('Quartal, Portfolio- und Strategie-Quartal benennen den Engpass', () => {
    ['quarterly', 'halfyear', 'annual'].forEach(f => expect(FORMAT_FLOWS[f].map(s => s.view)).toContain('bottleneck'));
    expect(FORMAT_FLOWS.weekly.map(s => s.view)).not.toContain('bottleneck');
  });
  it('Demo: Engpass im laufenden Quartal mit Vorhaben, die darauf wirken', () => {
    const h = buildDemo(T, DEFAULT_CADENCE, 'heute');
    const b = bottleneckOf(h.annualStrategy, 'Q4 2026');
    expect(b.type).toBe('strukturell');
    expect(addressing(b, h.initiatives).length).toBe(3);
    expect(bottleneckOf(buildDemo(T, DEFAULT_CADENCE, 'in3jahren').annualStrategy, 'Q4 2026').type).toBe('operativ');
  });
});

describe('Balance heute und morgen', () => {
  const inis = [{ id:'a', status:'aktiv', budget:80 }, { id:'b', status:'aktiv', budget:20, mode:'morgen' }, { id:'c', status:'gestoppt', budget:50, mode:'morgen' }];
  const cards = [{ initiativeId:'a', col:'bearbeitung', effort:9 }, { initiativeId:'b', col:'geplant' }, { initiativeId:'b', col:'done', effort:5 }];
  it('Anteile an Budget und offenen Aufgabentagen, gestoppte Vorhaben zählen nicht', () => {
    const b = balanceOf({ initiatives:inis, cards, strategy:{ balanceTarget:15 } });
    expect(b.budget).toEqual({ morgen:20, total:100, pct:20 });
    expect(b.work).toEqual({ morgen:1, total:10, pct:10 });
    expect(b.below).toBe(true);
    expect(balanceOf({ initiatives:[], cards:[], strategy:{} }).target).toBe(DEFAULT_BALANCE_TARGET);
  });
  it('unter der Zielquote entsteht ein Beschlussbedarf der Leitung, einmal je Quartal', () => {
    const b = balanceOf({ initiatives:inis, cards, strategy:{ balanceTarget:15 } });
    const n = balanceNeed(b, 'Q4 2026', T);
    expect(n).toMatchObject({ id:'balance:Q4 2026', instance:'GL', type:'priorisierung' });
    expect(n.title).toMatch(/Aufgaben 10 %/);
    expect(n.title).not.toMatch(/Budget/);
    expect(balanceNeed(balanceOf({ initiatives:inis, cards, strategy:{ balanceTarget:5 } }), 'Q4 2026', T)).toBeNull();
  });
  it('Schutz: Modus und Budget von «morgen» sinken nur über Beschluss', () => {
    const m = { id:'b', mode:'morgen', budget:20 };
    expect(protectedChange(m, { ...m, mode:'heute' })).toMatch(/Beschluss/);
    expect(protectedChange(m, { ...m, budget:10 })).toMatch(/Budget/);
    expect(protectedChange(m, { ...m, budget:30 })).toBeNull();
    expect(protectedChange({ id:'a', budget:80 }, { id:'a', budget:10 })).toBeNull();
    expect(protectedChange(null, { mode:'heute' })).toBeNull();
    expect(iniMode({})).toBe('heute');
  });
  it('Demo: beide Szenarien über der Zielquote von 20 %', () => {
    ['heute', 'in3jahren'].forEach(sc => {
      const D = buildDemo(T, DEFAULT_CADENCE, sc);
      const b = balanceOf({ initiatives:D.initiatives, cards:D.cards, strategy:D.annualStrategy });
      expect(b.target).toBe(20);
      expect(b.morgen.length).toBe(2);
      expect(b.budget.pct).toBeGreaterThanOrEqual(20);
      expect(b.work.pct).toBeGreaterThanOrEqual(20);
    });
  });
});
