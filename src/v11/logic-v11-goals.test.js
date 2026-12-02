import { describe, it, expect } from 'vitest';
import { calQuarter, quarterKey, parseQuarterKey, nextQuarterOf, milestonesOf, currentMilestone, canAddGoal, freeHfs, newGoal, setMilestone,
  hfOfIni, milestonesOfQuarter, lastClosedQuarters, milestonesReached, goalsOnTrack, goalsOfYear } from './goals.js';
import { buildDemo } from './demoData.js';
import { DEFAULT_CADENCE } from './cadence.js';

const T = '2026-12-02';

describe('Jahresziele und Wegmarken', () => {
  it('Kalenderquartale und Schlüssel', () => {
    expect(calQuarter('2026-01-01')).toBe(1);
    expect(calQuarter('2026-03-31')).toBe(1);
    expect(calQuarter('2026-12-02')).toBe(4);
    expect(quarterKey(2026, 4)).toBe('Q4 2026');
    expect(parseQuarterKey('Q2 2027')).toEqual({ q:2, year:2027 });
    expect(nextQuarterOf('2026-12-02')).toEqual({ year:2027, q:1 });
    expect(nextQuarterOf('2026-05-10')).toEqual({ year:2026, q:3 });
    expect(lastClosedQuarters('2027-01-15')).toEqual([{ year:2026, q:4 }, { year:2026, q:3 }]);
  });
  it('neues Jahresziel hat vier Wegmarken, die vierte ist das Jahresziel', () => {
    const g = newGoal({ id:'x', year:2027, hf:'HF1', text:'Ziel' });
    expect(g.milestones).toHaveLength(4);
    expect(g.milestones[3].text).toBe('Ziel');
    expect(milestonesOf({}).every(m => m.status === 'offen')).toBe(true);
  });
  it('höchstens ein Jahresziel je Handlungsfeld und Jahr', () => {
    const goals = [newGoal({ id:'a', year:2027, hf:'HF1', text:'A' })];
    expect(canAddGoal(goals, 2027, 'HF1')).toBe(false);
    expect(canAddGoal(goals, 2027, 'HF1', 'a')).toBe(true);
    expect(canAddGoal(goals, 2028, 'HF1')).toBe(true);
    expect(freeHfs(goals, 2027, [{ id:'HF1' }, { id:'HF2' }]).map(h => h.id)).toEqual(['HF2']);
  });
  it('Wegmarke setzen und laufende Wegmarke lesen', () => {
    let goals = [newGoal({ id:'a', year:2026, hf:'HF1', text:'A' })];
    goals = setMilestone(goals, 'a', 4, { status:'knapp', note:'fast' });
    expect(currentMilestone(goals[0], T)).toMatchObject({ q:4, key:'Q4 2026', status:'knapp', text:'A' });
    expect(currentMilestone(goals[0], '2027-02-01')).toBeNull();
  });
  it('Vorhaben erben das Handlungsfeld ihres Jahresziels', () => {
    const goals = [{ id:'g', hf:'HF3' }];
    expect(hfOfIni({ goalId:'g', hf:'HF4' }, goals)).toBe('HF3');
    expect(hfOfIni({ goalId:'', hf:'HF4' }, goals)).toBe('HF4');
  });
  it('Aufstieg: zwei abgeschlossene Quartale mit erreichten Wegmarken', () => {
    const goals = [{ ownerUnit:'CO', year:2026, milestones:[{ text:'a', status:'erreicht' }, { text:'b', status:'erreicht' }, { text:'c', status:'erreicht' }, { text:'d', status:'offen' }] }];
    expect(milestonesReached(goals, 'CO', T)).toBe(true);
    expect(milestonesReached(goals, 'UM', T)).toBe(false);
  });
});

describe('Demo: Kaskade ohne Lücken', () => {
  ['heute', 'in3jahren'].forEach(sc => {
    it(`${sc}: jedes Vorhaben dient einem Jahresziel des laufenden Jahrs, im selben Handlungsfeld`, () => {
      const D = buildDemo(T, DEFAULT_CADENCE, sc);
      const goals = D.annualStrategy.goals;
      const cur = goalsOfYear(goals, 2026);
      expect(new Set(cur.map(g => g.hf)).size).toBe(cur.length);
      D.initiatives.forEach(i => {
        const g = cur.find(x => x.id === i.goalId);
        expect(g, i.id).toBeTruthy();
        expect(i.hf).toBe(g.hf);
      });
      D.cards.forEach(c => { const i = D.initiatives.find(x => x.id === c.initiativeId); if (i) expect(c.hf).toBe(i.hf); });
      expect(milestonesOfQuarter(goals, 2026, 4).length).toBe(cur.length);
      expect(goalsOnTrack(goals, T).total).toBe(cur.length);
      expect(goalsOfYear(goals, 2025).every(g => g.milestones.every(m => m.status !== 'offen'))).toBe(true);
    });
  });
  it('heute: Wegmarke Q3 von Change nur knapp, Aufstiegsbedingung nicht erfüllt (passt zur Kennzahl 40 %)', () => {
    const D = buildDemo(T, DEFAULT_CADENCE, 'heute');
    expect(milestonesReached(D.annualStrategy.goals, 'CO', T)).toBe(false);
  });
  it('Jahresziele des Folgejahrs gibt es erst nach dem Strategie-Quartal', () => {
    expect(goalsOfYear(buildDemo('2026-12-02', DEFAULT_CADENCE, 'heute').annualStrategy.goals, 2027)).toHaveLength(4);
    expect(goalsOfYear(buildDemo('2026-05-10', DEFAULT_CADENCE, 'heute').annualStrategy.goals, 2027)).toHaveLength(0);
    const may = buildDemo('2026-05-10', DEFAULT_CADENCE, 'heute').annualStrategy.goals;
    expect(goalsOfYear(may, 2026).find(g => g.id === 'g1').milestones.map(m => m.status)).toEqual(['erreicht', 'offen', 'offen', 'offen']);
  });
});
