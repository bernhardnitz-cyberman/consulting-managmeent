import { createContext, useContext } from 'react';
import { PERSONS, UNITS } from './org.js';

// Gemeinsamer Zustand für die v10-Bausteine (Abhängigkeiten, Bereiche, Perspektive).
// Vermeidet, dass jede View dieselben zehn Props weiterreicht.
export const BoardCtx = createContext(null);
export function useBoard() { return useContext(BoardCtx); }

export const DEFAULT_RULES = {
  riskDays: 21, staleWeeks: 4, capPeriod: 'quarter',
  nachhaltigkeitRule: true, capThreshold: 2,
  perspectiveEnabled: true, glMonthly: true,
};

// Perspektive: 'gl' (Leitung) | 'unit:<id>' (Bereich) | 'person:<id>' (Person) | 'vr' (Lesemodus) | 'op' (nur Expertenmodus)
export function parsePerspective(p) {
  if (!p || p === 'gl') return { mode: 'gl', unitId: null };
  if (p === 'op') return { mode: 'op', unitId: null };
  if (p === 'vr') return { mode: 'vr', unitId: null };
  if (p.startsWith('unit:')) return { mode: 'unit', unitId: p.slice(5) };
  if (p.startsWith('person:')) {
    const pr = PERSONS.find(x => x.id === p.slice(7));
    if (!pr) return { mode: 'gl', unitId: null };
    const isLead = UNITS.some(u => u.lead === pr.id && u.level === 2);
    const leadUnit = UNITS.find(u => u.lead === pr.id && u.level === 2)?.id;
    return { mode: 'person', personId: pr.id, unitId: pr.gl ? null : (leadUnit || pr.unitId), isGl: !!pr.gl, isLead };
  }
  return { mode: 'gl', unitId: null };
}

export const FOREGROUND = {
  gl:     ['heute', 'ziele', 'arbeit', 'absprachen', 'rhythmus'],
  unit:   ['heute', 'ziele', 'arbeit', 'absprachen', 'rhythmus'],
  person: ['heute', 'arbeit', 'absprachen'],
  vr:     ['ziele'],
  op:     ['heute', 'arbeit', 'rhythmus'],
};
