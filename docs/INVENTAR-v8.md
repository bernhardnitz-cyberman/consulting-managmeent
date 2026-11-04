# Inventar v8.1 (Ist-Zustand vor Umbau)

Datei: `src/board-v8-1-transformind.jsx`, 2378 Zeilen, eine Komponente `App` plus rund 25 Unterkomponenten.
Hinweis: Das Briefing nennt `board-v8-transformind.jsx`; die tatsächliche Datei heisst `board-v8-1-transformind.jsx`.

## Views und Tabs
| Tab (TopBar) | Komponente | Unter-Tabs |
|---|---|---|
| Cockpit (Startansicht) | `CockpitView` | Gesamtübersicht, Ressort-Updates, Trends, Steuerungsrhythmus |
| Quartal | `QuarterlyView` | Kaskade, Workshop-Agenda, Score-Verlauf |
| Monat | `MonthlyView` + `SwimlanesKanban` | – |
| Woche | `WeeklyView` | – |
| Verlauf | `HistoryView` | Ziel-Entwicklung, Kaskade gesamt, Protokolle, Retrospektiven, Abgeschlossen |
| Admin (⚙, Modal) | `AdminModal` | WIP-Limits, Score-Einstellungen, Meeting-Titel |

Dazu: `ModerationPanel` (geführte Agenda mit Timer) für Quartal, Monat, Woche.

## Stammdaten (alle als Modul-Konstanten)
`C` (Farben), `KASKADE_META`, `SWIMLANES`, `PERSONS` (4), `HFS` (5), `COLS` (6), `COL_NEXT`, `AKT_STATUS`, `Q_ITEMS`,
`INI_STATUS`, `MOTTO`, `INIT_CAPACITY` (Monate «april», «mai»), `INIT_INITIATIVES` (5), `INIT_CARDS` (9),
`INIT_SCORES`, `INIT_SESSIONS`, `KPI_MAIN` (4), `KPI_MINI` (8), `INIT_RESSORTS`, `TREND_DATA`, `MONTHS`, `AGENDAS`, `INIT_ADMIN`.

## Kaskade
- HF (`HFS`) → Initiative (`initiatives[].hf`) → Massnahme (`cards[].initiativeId`, `cards[].hf`) → Aktivität (`cards[].aktivitaeten[]`).
- Abschluss-Sperren: Massnahme erst nach allen Aktivitäten, Initiative erst nach allen Massnahmen.
- Fortschrittsbalken werden bereits aus den Karten berechnet (je HF und je Initiative), nicht hart codiert.

## Persistenz – wichtigster Befund
- `sGet`/`sSet` verwenden **`window.storage`**. Das ist die Speicher-Schnittstelle der Claude-Artefakte und existiert
  in einem normalen Browser nicht. Fehler werden still verschluckt.
- **Folge: v8 speichert lokal (localhost, Vercel) überhaupt nichts.** Jeder Reload setzt alles auf die Beispieldaten zurück.
  Der im Briefing beschriebene Bug «Ressort-Edits gehen verloren» ist ein Symptom davon.
- Schlüssel: `board5:cards`, `board5:initiatives`, `board5:sessions`, `board5:scores`, `board5:capacity`, `board5:ressorts`, `board5:admin`.
- v9: `localStorage` mit Präfix `board9e:v1:`.

## Charts
- Nur **recharts** (`LineChart`, `BarChart`), alle mit festen Pixelmassen. Kein `ResponsiveContainer`. Kein Chart.js.
- Sparklines als eigenes SVG.
- recharts fehlte in `package.json` (lag vermutlich nur lokal in `node_modules`). `npm ls react` zeigt nach dem Umbau eine einzige React-Kopie.

## Hart codierte Daten und «heute»
- `today()` = `new Date()`. Sonst überall feste Werte: TopBar «Q1 · Jan–Mär 2026», Monat «März 2026», Woche «KW 12 · 18. März 2026»,
  Agenda «18./19. März», Termine im Monat, Leitgedanke «Q1 2026», Score-Modal «Q1 2026», Session-Score «Q1 2026»,
  Initiative-Modal «2026-04 … 2026-12», Ressort-Updates «März 2026», Cockpit-Monate «Okt…Mär», alle Beispieldaten 2025/2026.
- Kapazität immer Monat «april», egal welcher Monat ist.

## Personenzahl «4» implizit
- `ScoreInputModal`: `vals` mit festen Schlüsseln GL/MV/OP/PE und Durchschnitt `/4`.
- `SessionModal`: Teilnehmende fest `['GL','MV','OP','PE']`; Session-Score schreibt feste Schlüssel.
- `CockpitView` Ressorts: feste Liste `['GL','MV','OP','PE']`.
- `WeeklyView`: `statusMap` mit festen Personen (bei neuer Person: Absturz `sm.s` von undefined).
- Agenda-Text «MV → OP → PE → GL».
- Qualitätscheck, Kapazität, Kanban: bereits `PERSONS.map` bzw. `repeat(${PERSONS.length},1fr)` – funktionieren.

## Agenden
- `AGENDAS` (Moderation) für quarterly, monthly, weekly: hart codiert.
- Zusätzlich drei separate, hart codierte Ablauflisten in `QuarterlyView` (Tag 1/2), `MonthlyView` und `WeeklyView`,
  die von `AGENDAS` abweichen (z. B. Monat 09:00–15:30 vs. Moderation 90–120 Min).
- Konfigurierbar sind nur die Meeting-Titel im Admin – und die werden **nirgends verwendet**.

## Weitere Befunde (gleiche Fehlerklasse wie im Briefing beschrieben)
- Admin «Score-Einstellungen» (Leitgedanke, Zielwert) werden gespeichert, aber nie gelesen: `MOTTO` und `ReferenceLine y={7}` sind fest.
- Admin «WIP-Limits Swimlanes» werden gespeichert, aber im Kanban nicht verwendet (nur Spalten-Limits wirken).
- `WeeklyView` Personenstatus («Ausgelastet» usw.) ist fester Text, nicht aus der Kapazität berechnet.
- Score aus «Treffen dokumentieren» wird allen Personen identisch zugeschrieben.
- Begriffe aus dem Vorgänger: «VV-Entscheidungen» in Kapazitäts-Modal und Admin, Swimlane-ID `vv`.

## Konsequenzen für v9
- Persistenz neu (`usePersisted`), damit «Laden ohne Speichern» nicht mehr möglich ist.
- Alle Admin-Felder, auch Leitgedanke, Zielwert, Swimlane-WIP und Meeting-Titel, werden verdrahtet.
- Swimlane-ID `vv` → `ceo`.
- Wochen-Personenstatus aus Kapazität und Auslastung berechnet.
