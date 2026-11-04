# Rückmeldung Paket F «Prozess-Steuerung» (Briefing-Ergänzung v10, Fassung 2)

Stand 4. November 2026 · Branch `claude/v10-prozess`

## 1. Was umgesetzt wurde

- **Hauptnavigation nach Prozess:** Steuerung · Ausrichtung · Vorhaben · Zusagen · Beschlüsse · Formate | Cockpit · Verlauf. Startseite ist «Steuerung».
- **Steuerung** (ohne KPIs) mit drei Zonen:
  - Zone 1: Zyklus-Band über 12 Monate mit allen Formaten, Teilstrategie-Reviews, Teilstrategie-Phase, heutiger Position, nächstem Format mit Countdown und Phase vergangener Formate.
  - Zone 2: Vorbereitungs-Checkliste des nächsten Formats mit Owner und Link, dazu offene Nachbereitung.
  - Zone 3: Beschlussbedarfe mit Alter, Herkunft, Instanz und den Aktionen «Vorlage öffnen» und «Ins Format».
- **Use Cases UC1–UC6 und drei Phasen** zentral in `src/v10/process.js`:
  - `PREP_CHECKS` und `FORMAT_FLOWS` als reine Funktionen.
  - Jeder Schritt trägt `phase` und `useCase`. Tabs, Schritte und Beschlussbedarfe zeigen ihren Use Case.
- **Durchführungsmodus** für alle fünf Formate und das Teilstrategie-Review:
  - Vollbild, links ein Schrittführer gruppiert nach Vorbereiten, Beurteilen, Ableiten (auf E2/E3 «Vereinbaren»), Fortschrittsbalken mit Phasengrenzen.
  - Beurteilen ist gesperrt, solange kritische Vorbereitungspunkte offen sind. «Ohne Vorbereitung beurteilen» übersteuert und wird protokolliert.
  - Abschluss erst mit mindestens einem Beschluss, einer Kenntnisnahme, einem Auftrag oder (Teilstrategie-Review) einem Vorschlag.
  - Sessions speichern `phase`, `completedSteps`, `overrides`, `followUps`. «Unterbrechen» behält den Stand.
- **Leitfall UC1 auf zwei Ebenen:**
  - Teilstrategie-Review je Einheit als eigene Session (`tsReviews`): Bewertung der Beiträge, Einschätzung der Initiativen, Segmentveränderung, Vorschläge.
  - Die Vorschläge erscheinen im Strategiereview und erhalten dort einen Status.
  - Der Strategiereview (`annualReviews`) erzeugt Erwartungen je Einheit; diese erscheinen als Kopfzeile in der Teilstrategie. Er startet die Teilstrategie-Phase mit Aufträgen an alle Einheiten.
- **UC5 Beschlüsse:**
  - Beschlussmodell nach 8.1 (ersetzt das Entscheidungsregister; alte Einträge werden übernommen).
  - Vorlage aus den Daten: Antrag, Optionen, Wirkung auf Jahresziele, Kapazität, Zusagen, Capabilities.
  - Kompetenzmatrix im Admin (Demo-Defaults nach 8.3, Budget über 500 kCHF an den VR). Ausserhalb der Kompetenz wird automatisch `vorlage_an`.
  - Tab «Beschlüsse» mit Bedarfen, Register und Kopfzeile.
- **UC2 Vorhaben:** Portfolio-Tabelle mit Guidance (`{date, text, by}`), die die Einheit auf Karte, Initiative und Kanban sieht. Pausieren und Stoppen nur über Beschluss.
- **UC4 Zusagen:** Matrix, Liste mit «Zusage einfordern» (legt einen Beschlussbedarf bei der liefernden Einheit an), Kapazität, Capability-Heatmap mit «Als Thema festhalten».
- **Ausrichtung:** Alignment-Kaskade in vier Spalten mit Lückentypen und schliessender Aktion, drei Kennzahlen (identisch mit dem Cockpit), Annahmen und Umfeld, Jahresbilanz mit Bestätigung, Teilstrategien.
- **Cockpit:** oben die Blöcke Ausrichtung und Prozess. KPIs ausserhalb des Ziels ohne Vorhaben sind mit «kein Hebel in der Kaskade» markiert, mit den Aktionen «Vorhaben anlegen» und «Beschluss anfordern».
- **Admin › Demo › «Demo-Szenario laden»:** Demo-Datum 18 Tage vor dem nächsten Strategiereview, Beispieldaten neu.

## 2. Abweichungen und Gründe

| Briefing | Umsetzung | Grund |
|---|---|---|
| Durchführungsmodus rendert bestehende Views mit `mode="guided"` | Eigene reduzierte Schritt-Ansichten, gebaut aus den bestehenden Bausteinen (Matrix, Agendapunkt, Kapazität, Vorlage, Teilstrategie). Die vollen Views bleiben als «Arbeitsansicht» im Tab Formate. | Die bestehenden Views sind ganze Seiten mit eigener Navigation. Ein `mode`-Schalter hätte jede View verdoppelt, statt sie zu reduzieren. |
| Storyline Schritt 3 «Checkliste jetzt vollständig» | Nach dem Teilstrategie-Review MK: 6 von 9 erledigt, **kein kritischer Punkt** offen, «Format starten» frei. | Jahresbilanz, Umsetzungsstatus und Capability-Lücke sind fachlich echte offene Punkte, die nicht kritisch sind. |
| Zeithorizont-Tabs | Entfallen. Jahr, Halbjahr, Quartal, Monat und Woche sind unter «Formate» als Stationen erreichbar, die Einheit unter «Ausrichtung › Teilstrategien», die Abhängigkeiten unter «Zusagen». | Prozess-Navigation nach Abschnitt 4. |
| Moderationspanel und Entscheid-Dialog aus v10 A–E | Entfernt, ersetzt durch Durchführungsmodus und Vorlage. | Doppelte Wege zum selben Ergebnis. |
| «Beschlüsse älter als N Tage» | N fest 30 Tage. | Kein Admin-Feld verlangt. |
| Monatstreffen im Zyklus | Am 5. des Monats, nicht in Monaten mit grossem Format. Teilstrategie-Review 35 Tage vor dem Strategiereview, Teilstrategie-Phase 42 Tage danach. | Briefing nennt «4 bis 6 Wochen». |

## 3. Bekannte Einschränkungen

- **Use-Case-Zuordnung:** Tabs, Schritte, Bedarfe und Panels tragen ihren Use Case. Nicht jede einzelne Schaltfläche ist markiert. Die Zuordnung im Code liegt in `FORMAT_FLOWS` und `decisionNeeds`.
- **Planungsjahr:** Nach dem Strategiereview wird die Jahresstrategie (Jahresziele) nicht automatisch auf das Folgejahr umgestellt.
- **Vorlage an den VR:** Bleibt im Register offen, bis jemand den Status setzt. Einen VR-Prozess gibt es nicht.
- **Grösse:** Hauptdatei rund 1700 Zeilen, `ProcessViews.jsx` rund 750, `process.js` rund 330.

## 4. Prüfungen

- `npm run lint` ohne Meldung, `npm test` 49 Tests grün (10 neue zu Checklisten, Phasen, Kompetenz, Bedarfen, Ausrichtung).
- Browser (Playwright):
  - Storyline mit allen zehn Schritten: 25 Prüfungen grün.
  - Abnahme v10 A–E an die neue Navigation angepasst: 37 Prüfungen grün.
  - Alle sechs Durchführungsmodi mit allen Schritten geöffnet.
  - In allen Läufen keine Konsolenfehler.

## 5. Starten

```
git fetch origin
git checkout claude/v10-prozess
npm install
npm start
```

Für die Storyline: ⚙ Admin › Demo › «Demo-Szenario laden».
