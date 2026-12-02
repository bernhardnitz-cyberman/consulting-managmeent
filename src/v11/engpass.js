// ══ ENGPASS DES QUARTALS ═════════════════════════════════════════
// Im Quartal benennt die Leitung für das nächste Quartal genau einen Engpass:
// was, Typ und woran man ihn sieht. Vorhaben, die auf ihn wirken, werden markiert.
// Gespeichert in strategy.bottlenecks[<Quartal, z. B. «Q1 2027»>] =
//   { text, type, evidence, iniIds:[], setAt }
// Abgrenzung: Die Key-Challenge gilt für einen Horizont, der Engpass für ein Quartal.

export const BOTTLENECK_TYPES = {
  operativ:    { label:'operativ',    what:'Prozess, Daten, Routine, Koordination', hint:'Hier helfen Prozessverbesserung und Werkzeuge, auch KI. Die Wirkung tritt früh ein.' },
  strukturell: { label:'strukturell', what:'Zuständigkeit, Entscheidungswege, Informationsfluss, Wissen', hint:'Mehr Daten und Werkzeuge erzeugen hier nur mehr Information. Gebraucht werden geklärte Zuständigkeit und Entscheide.' },
  kulturell:   { label:'kulturell',   what:'Vertrauen, Bereitschaft, Akzeptanz', hint:'Ein Rollout erzeugt hier Widerstand statt Nutzung. Gebraucht werden Verständnis und Beteiligung, bevor Werkzeuge greifen.' },
};

export function bottleneckOf(strategy, key) {
  const b = strategy?.bottlenecks?.[key];
  return b && b.text ? { type:'operativ', evidence:'', iniIds:[], ...b } : null;
}

export function withBottleneck(strategy, key, patch) {
  const cur = strategy?.bottlenecks?.[key] || { text:'', type:'operativ', evidence:'', iniIds:[] };
  return { ...strategy, bottlenecks:{ ...(strategy?.bottlenecks || {}), [key]:{ ...cur, ...patch } } };
}

const ACTIVE = ['aktiv', 'geplant'];
export function addressing(b, initiatives = []) {
  if (!b) return [];
  return initiatives.filter(i => (b.iniIds || []).includes(i.id) && ACTIVE.includes(i.status));
}

// Hinweise zum Engpass (keine Sperre)
export function bottleneckNotes(b, initiatives = []) {
  if (!b) return [{ id:'fehlt', text:'Für dieses Quartal ist kein Engpass benannt.' }];
  const out = [];
  if (!addressing(b, initiatives).length) out.push({ id:'ohne', text:'Kein laufendes Vorhaben wirkt auf den Engpass.' });
  if (b.type !== 'operativ') out.push({ id:'vorrang', text:'Systemische Engpässe haben Vorrang: Solange er besteht, wirken operative Verbesserungen kaum nachhaltig.' });
  return out;
}
