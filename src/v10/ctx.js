import { createContext, useContext } from 'react';

// Gemeinsamer Zustand für die v10-Bausteine (Abhängigkeiten, Einheiten, Perspektive).
// Vermeidet, dass jede View dieselben zehn Props weiterreicht.
export const BoardCtx = createContext(null);
export function useBoard() { return useContext(BoardCtx); }

export const DEFAULT_RULES = {
  riskDays: 21, staleWeeks: 4, capPeriod: 'quarter',
  nachhaltigkeitRule: true, capThreshold: 2,
  perspectiveEnabled: true, glMonthly: true,
};

// Perspektive: 'gl' | 'op' | 'unit:<id>'
export function parsePerspective(p) {
  if (!p || p === 'gl') return { mode: 'gl', unitId: null };
  if (p === 'op') return { mode: 'op', unitId: null };
  if (p.startsWith('unit:')) return { mode: 'unit', unitId: p.slice(5) };
  return { mode: 'gl', unitId: null };
}

export const FOREGROUND = {
  gl:   ['steuerung', 'ausrichtung', 'vorhaben', 'pipeline', 'zusagen', 'beschluesse', 'formate', 'cockpit'],
  unit: ['steuerung', 'ausrichtung', 'pipeline', 'zusagen', 'formate'],
  op:   ['steuerung', 'formate'],
};
