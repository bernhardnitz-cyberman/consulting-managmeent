// ══ KPI-KONFIGURATION (einzige Stelle) ═══════════════════════════
// Alle Werte sind fiktive Platzhalter für die Demo.
// direction: 'higher' | 'lower' | 'corridor'
// Ampel:
//   higher   → grün ab target, gelb ab warn, sonst rot
//   lower    → grün bis target, gelb bis warn, sonst rot
//   corridor → grün zwischen target und targetMax, gelb bis «warn» Einheiten ausserhalb, sonst rot
// trend: 6 Monatswerte, ältester zuerst, letzter = aktueller Monat

// owner ist ein Bereich (oder «alle»). laterOwner: Bereich, der die Kennzahl später übernimmt.
// Werte je Szenario: heute und in drei Jahren (Ist-Werte). Der Verlauf läuft über die
// letzten sechs Monate bis zum Stichtag (ältester zuerst).
const K = (id, label, unit, direction, owner, heute, ist3j, target, extra = {}) => ({ id, label, unit, direction, owner, heute, ist3j, target, decimals:0, main:false, ...extra });
export const KPI_BASE = [
  K('umsatzkopf',      'Umsatz pro Kopf',                                   'kCHF',   'higher',   'GL',  228, 246, 250, { warn:215, main:true,  trendH:[219,221,224,225,227,228], trend3:[238,240,241,243,245,246] }),
  K('wiederkehrend',   'Wiederkehrender Umsatz',                            '%',      'higher',   'GL',  6,   13,  15,  { warn:8,   laterOwner:'XC', trendH:[4,5,5,5,6,6], trend3:[10,11,11,12,12,13] }),
  K('zweitebezug',     'Schlüsselkunden mit zweiter Bezugsperson',          '%',      'higher',   'CO',  40,  100, 100, { warn:40,  main:true,  trendH:[17,17,33,33,33,40], trend3:[83,83,100,100,100,100] }),
  K('akquise',         'Akquise-Anteil der stärksten Person',               '%',      'lower',    'GL',  55,  28,  35,  { warn:50,  trendH:[61,60,58,57,56,55], trend3:[33,32,31,30,29,28] }),
  K('segment',         'Anteil grösstes Kundensegment',                     '%',      'corridor', 'GL',  58,  47,  40,  { targetMax:50, warn:10, trendH:[62,61,60,60,59,58], trend3:[51,50,49,48,48,47] }),
  K('auslastung',      'Auslastung der Beratenden',                         '%',      'corridor', 'CO',  84,  73,  65,  { targetMax:75, warn:10, main:true, trendH:[80,82,83,85,84,84], trend3:[74,72,73,74,72,73] }),
  K('entwicklung',     'Entwicklungszeit',                                  '%',      'higher',   'GL',  3,   9,   10,  { warn:5,   laterOwner:'RD', trendH:[2,2,3,3,3,3], trend3:[7,8,8,9,9,9] }),
  K('wiederauftrag',   'Wiederbeauftragung',                                '%',      'higher',   'CO',  62,  72,  70,  { warn:55,  trendH:[60,61,61,62,62,62], trend3:[69,70,71,71,72,72] }),
  K('mehrbereich',     'Mandate über mehrere Bereiche',                     'Anzahl', 'higher',   'CO',  2,   9,   8,   { warn:2,   coOwner:'UM', trendH:[1,1,1,2,2,2], trend3:[6,7,7,8,8,9] }),
  K('zusagen',         'Zusagen gehalten',                                  '%',      'higher',   'alle',71,  92,  90,  { warn:70,  main:true,  trendH:[64,66,68,69,70,71], trend3:[88,89,90,91,91,92] }),
  K('ebit',            'EBIT-Marge',                                        '%',      'corridor', 'GL',  16,  12,  10,  { targetMax:15, warn:3, main:true, trendH:[14,15,15,16,16,16], trend3:[11,12,12,11,12,12] }),
  K('aufbau',          'Personen Ist gegen Ziel',                           '%',      'higher',   'GL',  34,  100, 100, { warn:60,  trendH:[32,32,34,34,34,34], trend3:[87,89,92,95,97,100] }),
];

export function kpisFor(scenario = 'heute') {
  const in3 = scenario === 'in3jahren';
  return KPI_BASE.map(({ heute, ist3j, trendH, trend3, laterOwner, ...k }) => ({
    ...k,
    owner: in3 && laterOwner ? laterOwner : k.owner,
    actual: in3 ? ist3j : heute,
    trend: [...(in3 ? trend3 : trendH)],
  }));
}
export const DEFAULT_KPIS = kpisFor('heute');

export const DIRECTION_LABELS = { higher:'höher ist besser', lower:'tiefer ist besser', corridor:'Zielkorridor' };

export function kpiStatus(k) {
  const v = Number(k.actual);
  if (!Number.isFinite(v)) return 'amber';
  if (k.direction === 'lower') return v <= k.target ? 'green' : v <= k.warn ? 'amber' : 'red';
  if (k.direction === 'corridor') {
    const lo = Number(k.target), hi = Number(k.targetMax ?? k.target);
    if (v >= lo && v <= hi) return 'green';
    const dist = v < lo ? lo - v : v - hi;
    return dist <= Number(k.warn) ? 'amber' : 'red';
  }
  return v >= k.target ? 'green' : v >= k.warn ? 'amber' : 'red';
}

export function fmtNum(v, decimals = 0) {
  if (v === null || v === undefined || v === '') return '–';
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return n.toLocaleString('de-CH', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function kpiTargetLabel(k) {
  if (k.direction === 'corridor') return `Ziel: ${fmtNum(k.target, k.decimals)}–${fmtNum(k.targetMax, k.decimals)} ${k.unit}`;
  return `Ziel: ${k.direction === 'lower' ? '≤' : '≥'} ${fmtNum(k.target, k.decimals)}`;
}

export function kpiDelta(k) {
  const t = k.trend || [];
  if (t.length < 2) return { text:'–', better:null };
  const d = t[t.length - 1] - t[t.length - 2];
  if (Math.abs(d) < 1e-9) return { text:'± 0', better:null };
  const better = k.direction === 'lower' ? d < 0 : k.direction === 'corridor' ? null : d > 0;
  return { text:`${d > 0 ? '▲ +' : '▼ '}${fmtNum(d, k.decimals)}`, better };
}

// Hält Konfigurationen aus dem Speicher mit neuen Feldern aus dem Code in Einklang
export function normalizeKpis(list) {
  const arr = Array.isArray(list) && list.length ? list : DEFAULT_KPIS;
  return arr.map(k => ({ decimals:0, main:false, ...k, trend: Array.isArray(k.trend) ? k.trend.map(Number) : [] }));
}
