// ══ KPI-KONFIGURATION (einzige Stelle) ═══════════════════════════
// Alle Werte sind fiktive Platzhalter für die Demo.
// direction: 'higher' | 'lower' | 'corridor'
// Ampel:
//   higher   → grün ab target, gelb ab warn, sonst rot
//   lower    → grün bis target, gelb bis warn, sonst rot
//   corridor → grün zwischen target und targetMax, gelb bis «warn» Einheiten ausserhalb, sonst rot
// trend: 6 Monatswerte, ältester zuerst, letzter = aktueller Monat

export const DEFAULT_KPIS = [
  { id:'saidi',      label:'SAIDI (mittl. Unterbruchsdauer je Kunde)', unit:'Min./Jahr', direction:'lower',    owner:'NE', actual:14.2, target:15,  warn:20, decimals:1, main:true,  trend:[17.1,16.4,15.8,15.1,14.6,14.2] },
  { id:'saifi',      label:'SAIFI (mittl. Unterbruchshäufigkeit)',     unit:'Anz./Jahr', direction:'lower',    owner:'NE', actual:0.22, target:0.25,warn:0.3, decimals:2, main:false, trend:[0.27,0.26,0.25,0.24,0.23,0.22] },
  { id:'netzinv',    label:'Netzinvestitionen vs. Plan',              unit:'%',         direction:'corridor', owner:'NE', actual:84,   target:90,  targetMax:105, warn:10, decimals:0, main:false, trend:[62,68,72,77,81,84] },
  { id:'smartmeter', label:'Smart-Meter-Rollout',                     unit:'% Messpunkte', direction:'higher', owner:'NE', actual:61,  target:65,  warn:55, decimals:0, main:true,  trend:[52,54,56,58,60,61] },
  { id:'ee_anteil',  label:'Anteil erneuerbare Eigenproduktion',      unit:'%',         direction:'higher',   owner:'EP', actual:78,   target:80,  warn:70, decimals:0, main:true,  trend:[74,75,75,76,77,78] },
  { id:'zubau',      label:'Zubau erneuerbare Leistung YTD',          unit:'MW',        direction:'higher',   owner:'EP', actual:3.4,  target:5.0, warn:3.0, decimals:1, main:false, trend:[1.2,1.8,2.1,2.6,3.1,3.4] },
  { id:'beschaffung',label:'Beschaffung Grundversorgung Folgejahr abgesichert', unit:'%', direction:'higher', owner:'EP', actual:92,   target:90,  warn:80, decimals:0, main:false, trend:[70,75,80,85,90,92] },
  { id:'effizienz',  label:'Erreichung Effizienzziel',                unit:'% Jahresziel', direction:'higher', owner:'MK', actual:71,  target:80,  warn:60, decimals:0, main:false, trend:[38,45,52,58,65,71] },
  { id:'kunden',     label:'Kundenzufriedenheit',                     unit:'Index',     direction:'higher',   owner:'MK', actual:78,   target:75,  warn:70, decimals:0, main:false, trend:[74,75,75,76,77,78] },
  { id:'ebit',       label:'EBIT-Marge',                              unit:'%',         direction:'higher',   owner:'FD', actual:7.8,  target:8.5, warn:6.0, decimals:1, main:true,  trend:[7.1,7.3,7.2,7.5,7.6,7.8] },
  { id:'ekq',        label:'Eigenkapitalquote',                       unit:'%',         direction:'higher',   owner:'FD', actual:46,   target:40,  warn:35, decimals:0, main:false, trend:[45,45,46,46,46,46] },
  { id:'cyber',      label:'Kritische Cyber-Vorfälle',                unit:'Anzahl',    direction:'lower',    owner:'FD', actual:0,    target:0,   warn:1, decimals:0, main:false, trend:[0,0,1,0,0,0] },
  { id:'fachstellen',label:'Offene Fachstellen > 90 Tage',            unit:'Anzahl',    direction:'lower',    owner:'CEO',actual:4,    target:2,   warn:4, decimals:0, main:false, trend:[6,6,5,5,4,4] },
];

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
