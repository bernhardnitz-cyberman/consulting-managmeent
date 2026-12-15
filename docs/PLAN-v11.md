# v11 «Live-Consulting»: Inventar und Umsetzungsplan

Grundlage: Briefing «Management-OS v11 Live-Consulting» und Konzept vom 2.12.2026 (beide nicht im Repository, siehe Abschnitt 4).
Ausgangspunkt: v10 «Führungsebenen» mit Prozess-Steuerung (F) und Innovationspipeline (G), Commit `a3a3e50`.

## 1. Inventar v10 (was das Briefing berührt)

| Baustein | Stand v10 | Ort |
| --- | --- | --- |
| Navigation | 9 Tabs: Steuerung, Ausrichtung, Vorhaben, Pipeline, Zusagen, Beschlüsse, Formate, Cockpit, Verlauf. Perspektive `gl`, `op`, `unit:<id>` | `board-v10-ebenen.jsx` (App, TopBar), `ctx.js` |
| Speicher | `usePersisted` mit Präfix `cm1:v1:`, ein Datensatz | `storage.js` |
| Demo | Energie Musterregion AG, 5 Einheiten, 13 Rollen, 13 KPIs, alles relativ zum Stichtag | `demoData.js`, `org.js`, `kpis.js` |
| Einheiten | `units`: `id, name, kind, level (1/2), lead, capacityFte` | `org.js` |
| Personen | `persons`: genau eine `unitId`, `gl` | `org.js` |
| Kompetenz | `requiredInstance(competence, type, amount)`: feste Tabelle je Typ, VR über Betrag | `process.js` |
| Beschlussbedarfe | `decisionNeeds()` aus Ressort-Updates, Abhängigkeiten, Kapazität, KPIs, Umsetzung, Vorschlägen, Vorlagen, Gates; Instanz fest | `process.js` |
| Formate | Jahr, Halbjahr, Quartal, Monat, Woche, Teilstrategie-Review; Durchführungsmodus Vorbereiten, Beurteilen, Ableiten | `cadence.js`, `process.js` (`FORMAT_FLOWS`), `ProcessViews.jsx` (`GuidedRun`) |
| Board | 6 Spalten, 3 Swimlanes, Qualitätscheck mit 7 Punkten je GL-Mitglied, Retro, WIP-Limits | `board-v10-ebenen.jsx` |
| Kapazität | je Person und Monat in 4 Kategorien (Prozent), je Einheit in FTE | `org.js`, `deps.js` |
| Abhängigkeiten | `deps`: `fromId` braucht von `toId` (Objekt oder Einheit), Typen liefert, blockiert, benötigt Entscheid, benötigt Ressource, wirkt auf | `deps.js`, `LevelViews.jsx` |
| Pipeline | 5 Phasen, 5 Gates, Evidenz, Pflichtprüfer, Balance | `pipeline.js`, `PipelineViews.jsx` |
| Strategie | `annualStrategy`: Leitgedanke, Ziele, Annahmen, Umfeld, Budgetanträge | `StrategyViews.jsx` |

## 2. Umsetzungsplan

| Paket | Inhalt | Kernentscheide |
| --- | --- | --- |
| A | Kopie `board-v10-ebenen.jsx` → `board-v11-live.jsx`, `src/v10` → `src/v11`, Präfix `lc1:`, Schalter `expertMode`, `App.jsx` auf v11 | Keine Migration aus `cm1:`. Migrationscode aus v9 entfällt in v11 |
| B | Demo «Live-Consulting AG», `buildDemo(T, cadence, scenario)` für `heute` und `in3jahren` | Jedes Szenario hat einen eigenen Speicherbereich `lc1:v1:<szenario>:`. Der Umschalter speichert nur `lc1:scenario` und lädt neu. «Demo zurücksetzen» löscht nur das gewählte Szenario |
| C | Fünf Ansichten Heute, Ziele, Arbeit, Absprachen, Rhythmus mit Unterseiten | Bestehende Views werden als Unterseiten eingehängt. «Heute» ist neu (höchstens fünf Punkte) |
| D | Rhythmus: Quartal, Monthly, Weekly sichtbar; Portfolio- und Strategie-Quartal als Sonderausgaben; Nein-Liste je Quartal | `quarterNo` als eigener Speicherschlüssel, Schritt «Nein-Liste» im Ableiten aller Quartalsformate |
| E | `units.status`, `units.autonomy`, `requiredInstance(competence, type, amount, unit)` nach Stufe, Typ `autonomie`, Aufstiegshinweis, Regler im Admin | Instanz eines Beschlussbedarfs wird zur Laufzeit aus Typ, Betrag und Stufe des Bereichs berechnet |
| F | `annualStrategy.horizons`, `annualStrategy.enablers`, `enablerId` an Zielen und Vorhaben, Unterseite Horizonte, Schritt «Horizont-Abgleich» | Horizontstatus erhält zusätzlich `abgeschlossen` (für den Wechsel) |
| G | `persons.unitIds` mit Anteil, `personsOfUnit` über Anteile, Kapazität anteilig | `unitId` bleibt erster Bereich. Kapazität eines Bereichs = Summe der Anteile |
| H | Board mit 4 Spalten und 3 Abschlussfragen, Anlegen mit 3 Feldern, Blocker in zwei Klicks mit Umwandlung in Zusage, Optionen mit 3 Phasen, Kapazität als eine Zahl, Lesemodus Verwaltungsrat | Alles Weggelassene hängt an `expertMode` |
| I | Abnahme: User Stories, Storyline, Rückmeldung | Prüfung mit Playwright |

Reihenfolge wie im Briefing. Je Paket ein Commit, `npm run lint`, `npm test`, `npm run build` grün.

## 3. Annahmen beim Bauen (laufend ergänzt)

1. **Branch:** Die Sitzung erlaubt nur den Branch `claude/cool-clarke-qqtm2f`. Er ersetzt `claude/v11-live` aus dem Briefing.
2. **Tests:** Die Tests in `src/v10` bleiben unverändert und laufen weiter (sie prüfen dieselbe Logik mit der Energie-Demo). `src/v11` erhält eigene Tests mit der Live-Consulting-Demo.
3. **KPI-Verantwortung:** `kpi.owner` ist in v11 ein Bereich (oder `alle`), nicht mehr eine Person. `laterOwner` setzt im Szenario «In 3 Jahren» den späteren Bereich (Exclusive Circle, Forschung und Entwicklung).
4. **Tests (Paket B):** Die aus v10 kopierten Testdateien in `src/v11` prüften die Energie-Demo und sind entfernt. Dieselbe Logik prüfen die unveränderten v10-Tests. v11 hat eigene Tests (`logic-v11-*.test.js`).
5. **R&D:** Der Bereich heisst in der Oberfläche «Forschung und Entwicklung» (Kurzname «Entwicklung»), weil das Briefing Abkürzungen ausschliesst. Die technische Kennung bleibt `RD`.
6. **Stichtag:** `CONFIG.today` ist `null`, die Demo läuft relativ zum echten Datum. Ein Demo-Datum im Admin gilt je Szenario.
7. **Personen ohne Namen:** Personen haben eine technische Kennung (z. B. `B3`), einen Anzeigenamen nach Rolle («Beratung 3») und einen Kurztext für den Kreis. Mehrfachzugehörigkeit (`unitIds` mit Anteil) ist in den Demodaten schon angelegt (heute: Beratung 6 mit 80 % Change und 20 % Umsetzung), die Logik folgt in Paket G.
8. **Exclusive Circle in drei Jahren:** Keine eigenen Personen. Er wird von Leitung Coaching (40 %) und Coaching 1 (30 %) getragen. So ergeben sich genau 38 Personen.
9. **Zusage aus dem Blocker:** Der Blocker «Kunde C will nur mit dem CEO sprechen» trägt einen Vorschlag für die Zusage (CEO, «Zweite Bezugsperson bei Kunde C einführen», Monatsende). Die Zusage selbst entsteht erst in der Vorführung durch die Umwandlung, sonst gäbe es sie doppelt.
10. **Entscheidtyp «Sonstiges» (Paket E):** Die Tabelle im Briefing nennt ihn nicht. Er folgt der Zeile «Priorisierung» (Stufe 1 Leitung, ab Stufe 2 Bereich), weil das dem Sinn der Stufen am nächsten kommt.
11. **Priorisierung zwischen Bereichen (Paket E):** Braucht ein Bereich eine Leistung von einem anderen, entscheidet ab Stufe 2 der liefernde Bereich selbst. Auf Stufe 1 geht die Frage an die Leitung. Nur so zeigt «Heute» in drei Jahren genau einen Entscheid für den CEO.
12. **Instanz CEO (Paket E):** Die Tabelle weist dem CEO allein keinen Typ zu. Die Instanz bleibt für bestehende Beschlüsse erhalten, «Geht an CEO» erscheint nur bei Vorlagen, die ausdrücklich an den CEO gehen.
13. **Gate über Verwaltungsrat (Paket E):** Die Grenze für den Verwaltungsrat ist dieselbe wie beim Budget (Vorschlag 250 kCHF statt bisher 500).
14. **Anteile in Prozent (Paket G):** Das Briefing zeigt Anteile als Bruch (`0.8`). Gespeichert werden ganze Prozent (`80`), weil der Admin in Prozent erfasst und die Summe 100 ergeben muss. `shareOf` liefert den Bruch für Rechnungen.
15. **Kapazität eines Bereichs (Paket G):** Sie wird nicht mehr von Hand erfasst, sondern aus den Anteilen der Personen abgeleitet (Pensum 1,0, sofern eine Person kein `fte` trägt). So kann sie nicht doppelt zählen.
16. **Optionen (Paket H):** Die fünf Phasen bleiben im Datenmodell. Ohne Expertenmodus gilt: P1 und P2 = Idee, P3 und P4 = Pilot, P5 oder umgewandelt = Bereich. Der eine Entscheidpunkt kennt «weiter», «halten» (neuer Termin in 90 Tagen) und «beenden». Der Schritt in den Bereich ist Entscheidtyp «Option wird Bereich».
17. **Vorhaben ohne Teilstrategie (Paket H):** In v10 war die Teilstrategie Pflicht. Ohne Expertenmodus gibt es keine Teilstrategien, deshalb ist dort nur der Titel Pflicht und das Ziel frei wählbar. Sonst liesse sich kein Vorhaben anlegen.
18. **Kapazität (Paket H):** Eine Zahl je Person und Monat (Arbeitstage), daneben die verplanten Tage aus den offenen Aufgaben. In der Sicht eines Bereichs zählt der Anteil der Person.
19. **Abschluss (Paket H):** Die drei Fragen beantwortet die verantwortliche Person, nicht mehr jedes Leitungsmitglied. Sind alle drei bejaht und die Checkliste erledigt, geht die Aufgabe auf «Erledigt».
20. **Zusage aus dem Vorhaben (Paket I):** Ohne Expertenmodus fragt der Dialog nur Wer (ein Bereich), Was und Bis wann. Typ ist «liefert», Status «offen», bis der liefernde Bereich zusagt.
21. **Storyline Schritt 2 (Paket I):** Auf Entscheid des Auftraggebers sind im Szenario «Heute» zwei Enabler geschaffen: «Rollen und Entscheidungsrechte schriftlich» und «Zahlen je Bereich offen» (in der Tabelle des Briefings noch «in Arbeit»). Die Karte zeigt «2 von 7 · 2 in Arbeit». Das Vorhaben «Zahlen je Bereich» läuft weiter und verfeinert den Zahlenspiegel.
22. **Cockpit der Leitung (Nachtrag):** Auf Wunsch des Auftraggebers hat die Ansicht «Ziele» für die Leitung (Perspektive Leitung, CEO, COO) eine erste Unterseite «Cockpit». Aufbau wie das Cockpit der ersten Version: Lage, Hauptkennzahlen, Indikatoren, Bereiche, Verlauf, Berichte. Zugeschnitten auf das Beratungsgeschäft: Geschäft, Abhängigkeit von Köpfen (Key-Challenge Horizont Fundament), Aufbau der Bereiche (Personen Ist gegen Ziel, Stufe), Zusammenarbeit und Entwicklung. Logik in `cockpit.js`. Bereiche und Personen sehen das Cockpit nicht, ihr Einstieg bleibt «Ziele». «Kennzahlen» ist ohne Expertenmodus eine Liste mit änderbarem Ist-Wert. Der Bericht eines Bereichs an die Leitung wird dort unter der Liste gepflegt.
23. **Kaskade mit Jahreszielen (Nachtrag):** Auf Entscheid des Auftraggebers sind die Ziele Jahresziele (Kalenderjahr, höchstens eines je Handlungsfeld) mit vier Wegmarken. Das Quartal beurteilt Wegmarken statt drei eigene Ziele zu setzen. Vorhaben dienen verbindlich einem Jahresziel und erben das Handlungsfeld. Logik in `goals.js`. Speicherversion 2, ältere Stände werden verworfen.
24. **Engpass und Balance (Nachtrag, Stufe 1 aus `BRIEFING-v11-engpass-balance.md`):** Im Quartal benennt die Leitung genau einen Engpass für das nächste Quartal (Typ operativ, strukturell oder kulturell; Vorhaben, die darauf wirken). Jedes Vorhaben hat den Modus «Geschäft heute» oder «Geschäft morgen»; die Leitung setzt eine Zielquote (Demo 20 %). Gemessen wird am Budget und an den offenen Aufgabentagen. Unter der Zielquote entsteht ein Beschlussbedarf der Leitung, Modus und Budget von «morgen» sinken nur über einen Beschluss. Logik in `engpass.js` und `balance.js`. Ohne Expertenmodus; im Expertenmodus gilt weiter die Portfolio-Balance der Pipeline.
25. **Cockpit nach drei Perspektiven (Nachtrag, Stufe 2):** Band oben im Cockpit mit führenden Grössen, Rückmeldung aus der Organisation und Ergebnis. Die Entscheidungsgeschwindigkeit ist der Median der Tage vom Bedarf bis zum Beschluss; dafür speichert jeder Beschluss `needSince`. Schwellen 14 und 30 Tage sind gesetzt. Logik in `cockpit.js`.
26. **Pulse (Nachtrag, Stufe 3):** Befragung im Strategie-Quartal entlang von sechs Dimensionen, Leitung und Organisation getrennt, Einschätzung der Beratung führend. Gespeichert werden nur Summen je Gruppe, die Organisation erscheint ab fünf Antworten, die Leitung immer. Differenz ab 1 gilt als deutlich. Logik in `pulse.js`.
27. **Storyline Schritt 7 (Nachtrag):** Die gefährdete Zusage «Stunden und Umsatz je Kunde für den Zahlenspiegel» liefert in der Demo Change statt der Administration. Die Regel bleibt unverändert: Sie gefährdet ein Jahresziel und eskaliert; nach dem Aufstieg von Change auf Stufe 2 entscheidet der Bereich, und der CEO sieht wieder einen Entscheid.
28. **Begriffe (Nachtrag):** Auf Wunsch des Auftraggebers heissen die fünf Ansichten Pendenzen (vorher Heute), Strategie (Ziele), Vorhaben (Arbeit), Zusagen & Beschlüsse (Absprachen) und Führungsrhythmus (Rhythmus). Der Knopf heisst «+ Sitzung festhalten» statt «+ Treffen», «Treffen» heisst überall «Sitzung». Der Szenario-Schalter ist eine Demo-Funktion und steht nur noch im Admin unter «Demo» («Ausgangslage heute», «Zielbild in 3 Jahren»); ist das Zielbild aktiv, zeigt die Kopfzeile «Demo: Zielbild». Die internen Kennungen der Ansichten und die gespeicherten Daten bleiben gleich. «Weekly» und «Monthly» bleiben.

Rückmeldung zum Abschluss: `docs/RUECKMELDUNG-v11.md`.

## 4. Offene Punkte für den Auftraggeber

- Das Repository ist öffentlich. Konzept und Briefing liegen deshalb nicht im Repository, bis entschieden ist, ob das Briefing hinein darf (Konzept, Checkliste Punkt 2).
- Die Personenzahlen 7, 3 und 1 sind aus dem Briefing übernommen. Ob sie der Vorlage entsprechen und verschoben werden müssen, ist offen (Konzept, Checkliste Punkt 1).
