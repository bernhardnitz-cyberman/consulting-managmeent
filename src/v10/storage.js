import { useEffect, useState } from 'react';

// ══ PERSISTENZ ═══════════════════════════════════════════════════
// localStorage mit eigenem Präfix, damit v9 nicht mit v8 kollidiert.
// usePersisted lädt UND speichert – «geladen, aber nie gespeichert» ist damit ausgeschlossen.

export const PREFIX = 'cm1:';   // eigener Präfix, getrennt vom Original (board10:)
export const SCHEMA_VERSION = 1;
const NS = `${PREFIX}v${SCHEMA_VERSION}:`;

function storage() {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

export function load(key, fallback) {
  const ls = storage();
  if (!ls) return fallback;
  try {
    const raw = ls.getItem(NS + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

export function save(key, value) {
  const ls = storage();
  if (!ls) return;
  try { ls.setItem(NS + key, JSON.stringify(value)); } catch { /* Speicher voll oder gesperrt: Demo läuft weiter */ }
}

export function usePersisted(key, initial) {
  const [value, setValue] = useState(() => load(key, typeof initial === 'function' ? initial() : initial));
  useEffect(() => { save(key, value); }, [key, value]);
  return [value, setValue];
}

// Löscht alle v9-Daten (alle Schema-Versionen), v8-Daten bleiben unberührt.
export function resetAll() {
  const ls = storage();
  if (!ls) return;
  Object.keys(ls).filter(k => k.startsWith(PREFIX)).forEach(k => ls.removeItem(k));
}

// Ältere Schema-Versionen werden verworfen (Demo-Prototyp, keine Migration nötig).
export function ensureSchema() {
  const ls = storage();
  if (!ls) return;
  const stale = Object.keys(ls).filter(k => k.startsWith(PREFIX) && !k.startsWith(NS));
  stale.forEach(k => ls.removeItem(k));
}

// Ist der v10-Speicher noch leer? (Auslöser für die Migration aus v9)
export function isEmpty() {
  const ls = storage();
  if (!ls) return false;
  return !Object.keys(ls).some(k => k.startsWith(PREFIX));
}
export function rawStorage() { return storage(); }
