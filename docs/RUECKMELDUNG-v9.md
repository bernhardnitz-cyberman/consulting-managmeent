# Rückmeldung v9 «Energie» (nach Briefing Abschnitt 9)

Stand: 4. November 2026 · Branch `claude/v9-energie`, übernommen nach `main`

## 1. Was umgesetzt wurde

**Vorarbeiten**
- Privates Repository mit v8.1 als erstem Commit (Ist-Zustand), danach Wechsel von Create React App auf Vite.
- Inventar v8: `docs/INVENTAR-v8.md`.
- CI (GitHub Actions): Lint, Tests, Build bei jedem Push.

**Paket A: Domänenwechsel**
- Fiktive «Energie Musterregion AG» (EMR), zentrale `CONFIG` in `src/v9/config.js`.
- 5 GL-Rollen (CEO, NE, EP, MK, FD), 5 Handlungsfelder, Swimlane «CEO-Entscheidungen», Kapazitätsgrenzen unverändert.
- 13 KPIs an einer Stelle (`src/v9/kpis.js`) mit Einheit, Richtung (höher, tiefer, Zielkorridor), Ziel, Schwelle und 6-Monats-Trend; im Admin editierbar.
- Beispieldaten (`src/v9/demoData.js`): 17 Massnahmen, 11 Initiativen, 11 Jahresziele, Annahmen, Umfeld, Budgetanträge, Ressort-Updates, Sessions, Scores, zwei Halbjahres-Reviews. Alle Daten relativ zum Stichtag.
- Personenzahl überall aus `PERSONS.length`, auch mit 6 Rollen im Browser geprüft.

**Paket B: Steuerungsrhythmus**
- Tabs in Reihenfolge der Flughöhe mit Untertitel (Planungsjahr, nächstes Halbjahres-Review, Quartal, Monat, KW).
- View «Jahr» mit Steuerungskalender, View «Halbjahr» mit Portfolio-Entscheiden und Berichtsentwurf.
- Ersetzen-Regel mit Admin-Schalter; Quartals-View zeigt Hinweis und Link.
- Pausieren/Stoppen setzen den Initiativen-Status und blenden Massnahmen im Monats-Kanban aus.
- Agenden für alle fünf Formate aus einer Quelle (`src/v9/agendas.js`), Moderation für alle fünf.
- Fortschritts-Rollup je Initiative, Jahresziel und Handlungsfeld (`src/v9/rollup.js`).
- Admin: Rhythmus, Organisation, KPIs, WIP-Limits, Score, Demo.

## 2. Abweichungen vom Briefing und Gründe

| Briefing | Umsetzung | Grund |
|---|---|---|
| `src\App.js`, CRA | `src/App.jsx`, Vite; `npm start` und Port 3000 bleiben | CRA ist eingestellt; Vite braucht für JSX die Endung `.jsx` |
| v8 heisst `board-v8-transformind.jsx` | `board-v8-1-transformind.jsx` | So hiess die gelieferte Datei |
| Alles in `board-v9-energie.jsx` | Hauptdatei plus Module in `src/v9/` | Konfiguration an einer Stelle, testbare Logik (freigegebene Empfehlung) |
| Strategiereview Tag 2 «Portfolio grob priorisieren» | zusätzlich Portfolio-Entscheide H2 | Sonst fehlt einmal im Jahr der verbindliche Portfolio-Entscheid (freigegebene Empfehlung) |
| Untertitel «H1» am 4.11. | «H1 · Mär 27» = nächstes Review | Kalendarisch ist es H2; gemeint ist das nächste Format (freigegebene Empfehlung) |
| Quartals-Workshop Tag 1 «Handlungsfelder justieren, neuer Leitgedanke» | «Initiativen justieren» | HF und Leitgedanke werden neu im Strategiereview gesetzt |
| Monatstreffen jeden Monat | im Kalender in Monaten mit grossem Format gestrichelt («integriert») | Eigene Annahme gegen Termininflation; bitte bestätigen |
| ca. 12–15 Karten | 17 | Jede Spalte, Swimlane, Person und der Pausiert-Fall sind abgedeckt |
| Admin-Tab «Meeting-Titel» | in «Rhythmus» integriert, für alle fünf Formate | Titel gehören zum Rhythmus |
| — | Admin «Demo»: Demo-Datum und «Demo zurücksetzen» | Ohne Demo-Datum ist die Ersetzen-Regel am Stichtag nicht vorführbar; ohne Reset veralten gespeicherte Daten |

Zusätzlich behobene v8-Fehler: Speichern funktionierte im normalen Browser nicht (`window.storage`), Admin-Leitgedanke/Zielwert/Swimlane-WIP/Titel waren nicht verdrahtet, Wochenstatus war fest codiert, «+ Massnahme» übernahm Swimlane und Initiative nicht.

## 3. Einschränkungen und offene Punkte
- Rollen und HF werden zur Laufzeit in Modul-Arrays übernommen (`applyOrg`). Funktioniert, ist aber kein sauberes React-Muster; vor einem Backend auf Context umstellen.
- Kürzel einer Rolle mit Karten, Initiativen oder KPIs kann nicht geändert oder gelöscht werden (Schutz vor verwaisten Verweisen).
- Geschäftsjahr: `fiscalYearStart` wird für Quartale, Halbjahre und Kalender berücksichtigt, ist aber nur mit `01-01` im Browser geprüft.
- Termine der grossen Formate liegen im Demo auf dem 15. des Monats (`CONFIG.eventDay`), nicht einzeln einstellbar.
- KPI-Trend wird manuell gepflegt (6 Werte), keine Historisierung.
- Berichtsentwurf ist ein Textbaustein, keine KI.
- Ein Bundle über 500 kB (recharts); für den Prototyp unkritisch.
- Fachlicher Anhang: vor Kundeneinsatz verifizieren (Smart-Meter-Quote 80 % bis Ende 2027, Tarifpublikation bis 31. August, Stand Stromabkommen).
- Vercel Hobby ist nur für nicht-kommerzielle Nutzung; vor Kundeneinsatz auf Pro wechseln.

## 4. Starten

`src/App.jsx`:

```
export { default } from './board-v9-energie.jsx';
```

In cmd im Projektordner:

```
npm install
npm start
```

Dann http://localhost:3000 öffnen. Für v8 die Zeile in `App.jsx` auf `./board-v8-1-transformind.jsx` ändern.

## Prüfungen
- `npm run lint`: keine Fehler, keine Warnungen.
- `npm test`: 13 Logiktests grün (Datum, Rhythmus, Ampel, Rollup, Demo-Daten, Agenden).
- Browser-Durchlauf (Playwright, lokal): alle 7 Tabs ohne Konsolenfehler; Entscheid «Stoppen» blendet Massnahmen aus und übersteht Reload; Leitgedanke übersteht Reload; Rollenname und 6. Rolle wirken in Woche, Cockpit und Qualitätscheck; Ersetzen-Hinweis im März und September; Berichtsentwurf; Moderation Strategiereview; Demo-Reset; nur `board9e:`-Schlüssel im Speicher.
