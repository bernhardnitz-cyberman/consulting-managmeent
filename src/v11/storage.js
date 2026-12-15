import { useEffect, useState } from 'react';

// ══ PERSISTENZ ═══════════════════════════════════════════════════
// localStorage mit eigenem Präfix (lc1:), getrennt von v10 (cm1:). Keine Migration.
// Jedes Demo-Szenario hat einen eigenen Bereich: lc1:v<Version>:<szenario>:<schlüssel>.
// Das gewählte Szenario selbst liegt ausserhalb davon unter lc1:scenario.
// usePersisted lädt UND speichert – «geladen, aber nie gespeichert» ist damit ausgeschlossen.

export const PREFIX = 'lc1:';
// v2: Jahresziele mit Wegmarken statt Ziele je Quartal (ältere Demo-Stände werden verworfen)
export const SCHEMA_VERSION = 2;
export const SCENARIOS = { heute:'Ausgangslage heute', in3jahren:'Zielbild in 3 Jahren' };
const SCENARIO_KEY = `${PREFIX}scenario`;

function storage() {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

export function getScenario() {
  const ls = storage();
  try { const v = ls?.getItem(SCENARIO_KEY); return SCENARIOS[v] ? v : 'heute'; } catch { return 'heute'; }
}
export function setScenario(sc) {
  const ls = storage();
  if (!ls || !SCENARIOS[sc]) return;
  try { ls.setItem(SCENARIO_KEY, sc); } catch { /* gesperrt: Szenario bleibt */ }
}

const nsFor = (sc) => `${PREFIX}v${SCHEMA_VERSION}:${sc}:`;
const NS = () => nsFor(getScenario());

export function load(key, fallback) {
  const ls = storage();
  if (!ls) return fallback;
  try {
    const raw = ls.getItem(NS() + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

export function save(key, value) {
  const ls = storage();
  if (!ls) return;
  try { ls.setItem(NS() + key, JSON.stringify(value)); } catch { /* Speicher voll oder gesperrt: Demo läuft weiter */ }
}

export function usePersisted(key, initial) {
  const [value, setValue] = useState(() => load(key, typeof initial === 'function' ? initial() : initial));
  useEffect(() => { save(key, value); }, [key, value]);
  return [value, setValue];
}

// Löscht die Daten des gewählten Szenarios. Das andere Szenario und v10 bleiben unberührt.
export function resetScenario(sc = getScenario()) {
  const ls = storage();
  if (!ls) return;
  const ns = nsFor(sc);
  Object.keys(ls).filter(k => k.startsWith(ns)).forEach(k => ls.removeItem(k));
}
export const resetAll = () => resetScenario();

// Ältere Schema-Versionen werden verworfen (Demo-Prototyp, keine Migration).
export function ensureSchema() {
  const ls = storage();
  if (!ls) return;
  const cur = `${PREFIX}v${SCHEMA_VERSION}:`;
  Object.keys(ls).filter(k => k.startsWith(PREFIX) && k !== SCENARIO_KEY && !k.startsWith(cur)).forEach(k => ls.removeItem(k));
}
export function rawStorage() { return storage(); }
