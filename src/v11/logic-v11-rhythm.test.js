import { describe, it, expect } from 'vitest';
import { nextWeeklyFor, nextMonthlyFor, firstWeekdayOfMonth, targetQuarter, unitRhythm } from './rhythm.js';
import { FORMAT_FLOWS } from './process.js';
import { FORMAT_META, isSpecialQuarter } from './cadence.js';

describe('Rhythmus je Bereich', () => {
  const u = { rhythm:{ weeklyDay:3, weeklyTime:'08:30', monthlyDay:2, monthlyTime:'09:00' } };
  it('Weekly fällt auf den gewählten Wochentag (Mittwoch)', () => {
    expect(nextWeeklyFor(u, '2026-12-02')).toBe('2026-12-02'); // Mittwoch selbst
    expect(nextWeeklyFor(u, '2026-12-03')).toBe('2026-12-09');
  });
  it('Monthly liegt am ersten gewählten Wochentag des Monats', () => {
    expect(firstWeekdayOfMonth('2026-12-15', 2)).toBe('2026-12-01');
    expect(nextMonthlyFor(u, '2026-12-02')).toBe('2027-01-05');
  });
  it('ungültige Tage fallen auf den Standard zurück', () => {
    expect(unitRhythm({ rhythm:{ weeklyDay:9 } }).weeklyDay).toBe(3);
  });
  it('Quartal plant das folgende Quartal', () => {
    expect(targetQuarter('2026-12-10')).toMatch(/2027/);
    expect(targetQuarter('2026-12-10')).toMatch(/1/);
  });
});

describe('Formate', () => {
  it('Quartal, Portfolio- und Strategie-Quartal beurteilen Wegmarken und führen die Nein-Liste', () => {
    for (const f of ['quarterly', 'halfyear', 'annual']) {
      const views = FORMAT_FLOWS[f].map(s => s.view);
      expect(views).toContain('milestoneReview');
      expect(views).toContain('noList');
      expect(views).not.toContain('quarterGoals');
    }
  });
  it('Pulse nur im Strategie-Quartal, vor dem Horizont-Abgleich', () => {
    const v = FORMAT_FLOWS.annual.map(s => s.view);
    expect(v.indexOf('pulse')).toBeGreaterThan(-1);
    expect(v.indexOf('pulse')).toBeLessThan(v.indexOf('horizonReview'));
    ['quarterly', 'halfyear', 'monthly', 'weekly'].forEach(f => expect(FORMAT_FLOWS[f].map(s => s.view)).not.toContain('pulse'));
  });
  it('Jahresziele entstehen nur im Strategie-Quartal', () => {
    expect(FORMAT_FLOWS.annual.map(s => s.view)).toContain('annualGoals');
    expect(FORMAT_FLOWS.quarterly.map(s => s.view)).not.toContain('annualGoals');
    expect(FORMAT_FLOWS.halfyear.map(s => s.view)).not.toContain('annualGoals');
  });
  it('Teilstrategie-Review und Gates sind nur im Expertenmodus', () => {
    const all = Object.values(FORMAT_FLOWS).flat();
    all.filter(s => s.id === 'tsreviews' || s.id === 'gates').forEach(s => expect(s.expert).toBe(true));
  });
  it('Dauern und Sonderausgaben gemäss Briefing', () => {
    expect(isSpecialQuarter('annual')).toBe(true);
    expect(isSpecialQuarter('halfyear')).toBe(true);
    expect(isSpecialQuarter('quarterly')).toBe(false);
    expect(FORMAT_META.weekly.duration).toMatch(/30/);
    expect(FORMAT_META.monthly.duration).toMatch(/90/);
  });
});
