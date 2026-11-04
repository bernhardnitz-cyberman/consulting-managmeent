// ══ ZENTRALE KONFIGURATION ═══════════════════════════════════════
// Alle Datumsbezüge der App werden aus getTodayISO() abgeleitet.
// Reihenfolge: Demo-Datum aus dem Admin → CONFIG.today → echtes Datum.

export const CONFIG = {
  today: '2026-11-04',          // für Demo fixiert; null = echtes Tagesdatum
  fiscalYearStart: '01-01',     // MM-TT; Quartale und Halbjahre zählen ab diesem Monat
  orgName: 'Energie Musterregion AG',
  orgShort: 'EMR',
  boardTitle: 'Geschäftsleitung · Strategisches Führungsboard',
  weeklyDay: 3,                 // Wochenrunde: 1 = Montag … 5 = Freitag
  weeklyTime: '09:00–11:00',
  eventDay: 15,                 // Tag im Monat für Demo-Termine der grossen Formate
};

let todayOverride = null;
export function setTodayOverride(iso) { todayOverride = isValidISO(iso) ? iso : null; }
export function hasTodayOverride() { return !!todayOverride; }

export function isValidISO(iso) { return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso); }

export function realTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTodayISO() {
  if (todayOverride) return todayOverride;
  if (isValidISO(CONFIG.today)) return CONFIG.today;
  return realTodayISO();
}

// ── Datumsrechnung (UTC, damit keine Zeitzonen-Sprünge entstehen) ──
export function parseISO(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
export function toISO(date) { return date.toISOString().slice(0, 10); }
export function addDays(iso, n) { const d = parseISO(iso); d.setUTCDate(d.getUTCDate() + n); return toISO(d); }
export function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const idx = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(idx / 12), nm = idx % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
export function yearOf(iso) { return Number(iso.slice(0, 4)); }
export function monthOf(iso) { return Number(iso.slice(5, 7)); }
export function monthKey(iso) { return iso.slice(0, 7); }
export function makeISO(year, month, day = 1) { return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`; }

export const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// ISO-Kalenderwoche (Woche mit dem ersten Donnerstag ist KW 1)
export function isoWeek(iso) {
  const d = parseISO(iso);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return { week: Math.ceil(((d - yearStart) / 86400000 + 1) / 7), year: d.getUTCFullYear() };
}
export function mondayOf(iso) { const d = parseISO(iso); const day = d.getUTCDay() || 7; return addDays(iso, 1 - day); }

// Geschäftsjahr: Quartal und Halbjahr relativ zum Startmonat
export function fiscalStartMonth() { return Number((CONFIG.fiscalYearStart || '01-01').split('-')[0]) || 1; }
export function fiscalIndex(month) { return (month - fiscalStartMonth() + 12) % 12; } // 0..11
export function quarterOfMonth(month) { return Math.floor(fiscalIndex(month) / 3) + 1; }
export function quarterOf(iso) { return quarterOfMonth(monthOf(iso)); }
export function halfOf(iso) { return quarterOf(iso) <= 2 ? 1 : 2; }
export function fiscalYearOf(iso) { const m = monthOf(iso); return m >= fiscalStartMonth() ? yearOf(iso) : yearOf(iso) - 1; }
export function monthsOfQuarter(q) { const s = fiscalStartMonth(); return [0, 1, 2].map(i => ((s - 1 + (q - 1) * 3 + i) % 12) + 1); }

export function quarterLabel(iso) { return `Q${quarterOf(iso)} ${fiscalYearOf(iso)}`; }
export function halfLabel(iso) { return `H${halfOf(iso)} ${fiscalYearOf(iso)}`; }
export function monthName(iso) { return MONTH_NAMES[monthOf(iso) - 1]; }
export function formatDate(iso) { if (!isValidISO(iso)) return iso || '–'; return `${Number(iso.slice(8, 10))}. ${monthName(iso)} ${yearOf(iso)}`; }
export function formatShort(iso) { if (!isValidISO(iso)) return iso || '–'; return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`; }
export function weekdayShort(iso) { return WEEKDAYS[parseISO(iso).getUTCDay()]; }
export function formatMonthYear(iso) { return `${monthName(iso)} ${yearOf(iso)}`; }
