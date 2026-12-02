// ══ RHYTHMUS JE BEREICH ══════════════════════════════════════════
// Weekly und Monthly finden je Bereich statt, mit eigenem Wochentag und eigener Zeit.
// weeklyDay / monthlyDay: 1 = Montag … 5 = Freitag. Das Monthly liegt am ersten
// passenden Wochentag des Monats.
import { addDays, mondayOf, makeISO, yearOf, monthOf, addMonths, parseISO, quarterLabel } from './config.js';

export const WEEKDAY_LONG = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
export const DEFAULT_RHYTHM = { weeklyDay:3, weeklyTime:'08:30', monthlyDay:2, monthlyTime:'09:00' };
export const DURATION = { weekly:'30 Minuten', monthly:'90 Minuten', quarterly:'1 Tag', halfyear:'1 Tag', annual:'2 Tage' };

export function unitRhythm(u) {
  const r = { ...DEFAULT_RHYTHM, ...(u?.rhythm || {}) };
  return { ...r, weeklyDay: clampDay(r.weeklyDay), monthlyDay: clampDay(r.monthlyDay) };
}
function clampDay(d) { const n = Number(d); return n >= 1 && n <= 5 ? n : 3; }

export function nextWeeklyFor(u, today) {
  const d = addDays(mondayOf(today), unitRhythm(u).weeklyDay - 1);
  return d >= today ? d : addDays(d, 7);
}

// Erster Wochentag «day» im Monat von iso
export function firstWeekdayOfMonth(iso, day) {
  const first = makeISO(yearOf(iso), monthOf(iso), 1);
  const wd = parseISO(first).getUTCDay() || 7;
  return addDays(first, (day - wd + 7) % 7);
}
export function nextMonthlyFor(u, today) {
  const day = unitRhythm(u).monthlyDay;
  const d = firstWeekdayOfMonth(today, day);
  return d >= today ? d : firstWeekdayOfMonth(addMonths(makeISO(yearOf(today), monthOf(today), 1), 1), day);
}

export function rhythmText(u) {
  const r = unitRhythm(u);
  return { weekly:`${WEEKDAY_LONG[r.weeklyDay]}, ${r.weeklyTime}`, monthly:`erster ${WEEKDAY_LONG[r.monthlyDay]}, ${r.monthlyTime}` };
}

// Für welches Quartal beschliesst ein Quartal-Format Ziele und Nein-Liste?
// Das Treffen liegt im letzten Monat eines Quartals und plant das folgende.
export function targetQuarter(date) { return quarterLabel(addMonths(date, 1)); }
