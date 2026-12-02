import { describe, it, expect } from 'vitest';
import { optionPhase, nextOptionPhase, decideOption, optionDecisionType } from './options.js';

const T = '2026-12-02';
describe('Paket H: Optionen in drei Phasen', () => {
  it('fünf Phasen werden auf Idee, Pilot und Bereich abgebildet', () => {
    expect(['P1', 'P2', 'P3', 'P4', 'P5'].map(p => optionPhase({ phase:p }))).toEqual(['idee', 'idee', 'pilot', 'pilot', 'bereich']);
    expect(optionPhase({ phase:'P3', status:'umgewandelt' })).toBe('bereich');
  });
  it('weiter: Idee wird Pilot, Pilot wird Bereich', () => {
    const a = decideOption({ id:'v', phase:'P2', status:'aktiv' }, 'weiter', { today:T });
    expect(optionPhase(a)).toBe('pilot');
    expect(a.nextGateDue).toBe('2027-05-31');
    const b = decideOption(a, 'weiter', { today:T });
    expect(b).toMatchObject({ status:'umgewandelt', phase:'P5', nextGateDue:null });
    expect(b.simpleDecisions).toHaveLength(2);
  });
  it('halten setzt einen neuen Termin, beenden schliesst ab', () => {
    expect(decideOption({ phase:'P1' }, 'halten', { today:T })).toMatchObject({ status:'gehalten', nextGateDue:'2027-03-02', holdCount:1 });
    expect(decideOption({ phase:'P1' }, 'beenden', { today:T })).toMatchObject({ status:'beendet', nextGateDue:null });
  });
  it('der Schritt in den Bereich ist «Option wird Bereich»', () => {
    expect(optionDecisionType({ phase:'P3' })).toBe('option');
    expect(optionDecisionType({ phase:'P1' })).toBe('freigabe');
    expect(nextOptionPhase({ phase:'P5' })).toBe(null);
  });
});
