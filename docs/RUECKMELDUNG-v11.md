# Rückmeldung v11 «Live-Consulting»

Stand: Abschluss Paket I. Grundlage sind das Umsetzungsbriefing v11 und das Konzept. Beide liegen nicht im Repository (siehe «Offen für den Auftraggeber»). Die Annahmen 1 bis 28 stehen in `docs/PLAN-v11.md`, Abschnitt 3.

## 1. Je Arbeitspaket

| Paket | Umgesetzt | Abweichung und Grund | Offen |
| --- | --- | --- | --- |
| A Grundgerüst | `board-v11-live.jsx` und `src/v11` als Kopie von v10, Präfix `lc1:`, Schalter `expertMode` im Admin | Branch `claude/cool-clarke-qqtm2f` statt `claude/v11-live`, weil die Sitzung nur diesen Branch erlaubt | – |
| B Demo | «Live-Consulting AG» mit den Szenarien «Heute» (13 Personen) und «In 3 Jahren» (38 Personen, sechs Bereiche). Je Szenario ein eigener Speicherbereich, «Demo zurücksetzen» je Szenario | Personen tragen Rollen statt Namen (Annahme 7) | – |
| C Navigation | Fünf Ansichten Heute, Ziele, Arbeit, Absprachen, Rhythmus. «Heute» zeigt höchstens fünf Punkte | – | – |
| D Rhythmus | Quartal, Monthly und Weekly sichtbar. Jahr und Halbjahr als Ausgaben des Quartals. Nein-Liste je Quartal, Verlauf je Quartal. Wochentag und Zeit je Bereich im Admin | – | – |
| E Autonomie | Stufe je Bereich (1 bis 3), Kompetenzordnung nach Tabelle, «Entscheidet ihr» oder «Geht an Leitung» in der Vorlage, Aufstiegshinweis, Beschlusstyp «Autonomie», Regler im Admin | Typ «Sonstiges» und Priorisierung zwischen Bereichen sind ausgelegt (Annahmen 10, 11). Die Instanz «CEO» allein kommt in der Tabelle nicht vor, angezeigt wird «Geht an Leitung» (Annahme 12) | Die Schwelle für den Verwaltungsrat (250 kCHF) ist ein Vorschlag (Annahme 13) |
| F Horizonte | Drei Horizont-Karten, Enabler als eigenes Objekt, editierbar. Etappenleiste auf «Ziele», Bezug Ziel oder Vorhaben zum Enabler. Schritt «Horizont-Abgleich» im Strategie-Quartal mit drei Fragen und höchstens drei Beschlüssen. Wechsel des Horizonts mit Begründung, wenn Enabler fehlen | Horizontstatus «abgeschlossen» ergänzt | – |
| G Anteile | Personen mit Anteilen in mehreren Bereichen, Summe 100 % geprüft. Kapazität eines Bereichs abgeleitet | Prozent statt Bruch, Kapazität nicht mehr von Hand (Annahmen 14, 15) | – |
| H Vereinfachungen | Board mit vier Spalten und drei Abschlussfragen. Anlegen mit drei Feldern (Aufgabe, Vorhaben, Zusage, Option). Blocker in zwei Klicks, Umwandlung in Zusage. Optionen mit drei Phasen und einem Entscheidpunkt. Kapazität als eine Zahl. Lesemodus Verwaltungsrat | Siehe Annahmen 16 bis 19 | – |
| I Abnahme | User Stories, Storyline, Prüfung mit Playwright. Ergänzt: Zielzeile auf jeder Aufgabe, Ist-Wert direkt in der Kennzahl-Kachel, Etappenleiste, Zusage aus dem Vorhaben mit drei Feldern, «+ Aufgabe» im Monthly, Admin-Reiter der Expertenfunktionen ausgeblendet | – | Usability mit echten Personen (siehe Abschnitt 3) |

## 2. User Stories

| Nr. | Story (kurz) | Status | Beleg |
| --- | --- | --- | --- |
| 1 | Heute mit höchstens fünf Punkten | erfüllt | CEO: 5 Punkte, 3 Entscheide |
| 2 | Auf Kurs zum nächsten Gate | erfüllt | Etappenleiste «Etappe: Horizont Fundament, nächster Schritt Ausbau, Enabler 2 von 7» und Ampel je Jahresziel mit Wegmarke des Quartals (Nachtrag Kaskade). Etappe = Horizont, vom Auftraggeber bestätigt |
| 3 | Nur meine Entscheide | erfüllt | Nach «Aufstieg Change» sieht der CEO 1 statt 3 Entscheide |
| 4 | Wo Teams warten | erfüllt | Gefährdete Zusagen oben, mit Geber, Nehmer und Termin |
| 5 | Quartal in einer Stunde vorbereiten | erfüllt | Checkliste nennt offene Punkte mit Sprung zur Stelle |
| 6 | Aufgaben im Monthly festlegen | erfüllt | «+ Aufgabe» im Schritt «Stand der Aufgaben», drei Felder |
| 7 | Blocker in unter einer Minute | erfüllt | Zwei Klicks, Empfänger ist ein Bereich |
| 8 | Zusage aus dem Vorhaben | erfüllt | «+ Zusage» im Vorhaben: Wer, Was, Bis wann, ohne Wechsel der Ansicht |
| 9 | Was dürfen wir selbst entscheiden | erfüllt | «Entscheidet ihr» oder «Geht an Leitung» in der Vorlage |
| 10 | Autonomie per Regler | erfüllt | Regler im Admin, Tabelle «Wer entscheidet was» wandert mit |
| 11 | Wozu trägt meine Aufgabe bei | erfüllt | Jede Karte zeigt ihr Jahresziel und die laufende Wegmarke in einer Zeile (Nachtrag Kaskade) |
| 12 | Kennzahlen selbst pflegen | erfüllt | Ist-Wert in der Kachel änderbar, übersteht einen Reload |
| 13 | Was letztes Quartal beschlossen wurde | erfüllt | Verlauf mit Zielen, Nein-Liste und Beschlüssen je Quartal |
| 14 | Präsident in fünf Minuten | erfüllt mit Abweichung | Lesemodus zeigt Ziele, Horizonte, Kennzahlen und Optionen, keine Gates (Briefing H geht vor Konzept) |
| 15 | Horizont-Abgleich einmal im Jahr | erfüllt | Drei Fragen je Horizont, höchstens drei Beschlüsse |

## 3. Abnahmekriterien

1. **User Stories:** siehe oben.
2. **Usability:** Nicht mit einer Person ohne Vorwissen geprüft. Geprüft ist nur der Ablauf per Skript: Weekly Change öffnen, Blocker erfassen, in Zusage umwandeln, 7 Klicks. Ein Skript ersetzt diesen Test nicht. Er steht aus, die Anleitung steht in `docs/USABILITY-TEST-v11.md`.
3. **Heute höchstens fünf Punkte:** geprüft in allen Perspektiven beider Szenarien.
4. **Höchstens drei Pflichtfelder:** Aufgabe, Vorhaben, Zusage, Blocker und Option haben drei Felder oder weniger. Die Vorlage für einen Beschluss hat mehr Felder, davon sind nur Typ und Antrag Pflicht.
5. **Keine Abkürzung, kein Energie-Begriff:** Wortprüfung über alle Ansichten und Dialoge ohne Treffer. Der Admin zeigt ohne Expertenmodus nur die Reiter Rhythmus, Organisation, Kennzahlen, Kompetenzen und Demo.
6. **Reload und Zurücksetzen:** Geändert, neu geladen, Wert bleibt. Zurücksetzen in «In 3 Jahren» lässt «Heute» unberührt.
7. **Lint, Tests, Build:** grün, 143 Tests. Eigene Tests für Rhythmus, Autonomie, Horizonte, Anteile, Blocker und Optionen.
8. **v10:** `src/v10` und `board-v10-*` sind seit Beginn von v11 unverändert.

## 4. Storyline (Abschnitt 7), gespielt mit Playwright

| Schritt | Ergebnis |
| --- | --- |
| 1 | CEO, Heute: 5 Punkte, davon 3 Entscheide |
| 2 | Fundament läuft, Ausbau: 2 von 7 Enablern geschaffen, 2 in Arbeit. Auf Entscheid des Auftraggebers ist «Zahlen je Bereich offen» geschaffen (die Enabler-Tabelle des Briefings führte ihn als «in Arbeit») |
| 3 | Zweite Bezugsperson, Auslastung und Marge stehen auf «im Blick» (Gelb) |
| 4 | Weekly Change: Blocker «Kunde C will nur mit dem CEO sprechen» sichtbar, Erfassen in zwei Klicks |
| 5 | Aus dem Blocker wird die Zusage des CEO an Change, Termin Monatsende |
| 6 | Quartal: Wegmarken der Jahresziele beurteilt (seit Nachtrag Kaskade statt «drei Ziele»), Nein-Liste, Beschluss «Aufstieg Change auf Stufe 2» mit «Entscheidet ihr» |
| 7 | Die Priorisierungen für Change wandern zum Bereich (Kunde E vor Kunde F, Übergabe Kunde B, Zahlen je Kunde für den Zahlenspiegel). Der CEO sieht danach 1 Entscheid (Budget der Umsetzung) |
| 8 | In 3 Jahren: CEO mit einem Entscheid, sechs Bereiche, 38 Personen |
| 9 | Fundament abgeschlossen, Ausbau läuft (7 von 7), Institution: 2 von 6 Enablern geschaffen |

## 5. Widersprüche zwischen Konzept und Briefing

- **Etappe und Gate (Story 2, 14):** Das Konzept spricht von Gates auf dem Weg der Firma. Das Briefing reduziert Gates auf die Optionen (Paket H) und gibt dem Lesemodus Optionen statt Gates. Umgesetzt: Etappe = Horizont, «nächstes Gate» = Wechsel in den nächsten Horizont mit Stand der Enabler. Vom Auftraggeber bestätigt. Die Pipeline-Gates bleiben im Expertenmodus.
- **Storyline Schritt 2:** entschieden, zwei Enabler geschaffen (siehe Abschnitt 4).

## 6. Stellen, die am Expertenmodus hängen

Ohne Expertenmodus ausgeblendet, nicht gelöscht:

- **Navigation:** Kennzahlen als Cockpit aus v10 mit Gesamtübersicht, Bereichsberichten, Trends und Steuerungsrhythmus (ohne Expertenmodus: Liste der Kennzahlen). Unterseiten Teilstrategien, Ausrichtung, Bilanz, Capabilities, Matrix der Abhängigkeiten, Pipeline mit Gates (ohne Expertenmodus: Optionen mit drei Phasen).
- **Board:** sechs Spalten statt vier, Swimlanes, WIP-Grenzen, Qualitätscheck mit sieben Punkten (sonst drei Abschlussfragen), Retrospektive, vier Kapazitätskategorien (sonst eine Zahl je Person).
- **Dialoge:** Aufgabe mit Swimlane und Zusatzfeldern, Vorhaben mit Teilstrategie, Abhängigkeit mit fünf Typen und Objekt der Zielkette (sonst Zusage mit drei Feldern), Detail einer Option.
- **Beschlüsse:** Typen Ressource, Teilstrategie und Gate (`EXPERT_DECISION_TYPES`). Abschnitt Capability in der Vorlage. Felder der Teilstrategie in den Zahlen der Ausrichtung.
- **Rhythmus:** Schritte Jahresbilanz, Teilstrategie-Reviews, Erwartungen an Bereiche, Ausrichtung, Portfolio-Balance, Gates. Checklistenpunkte mit `expert:true` (Teilstrategie, Bilanz, Capability, Kapazität, Balance, Gate-Unterlagen).
- **Admin:** Reiter Capabilities, WIP-Limits, Regeln, Pipeline und Score.
- **Bezeichnungen:** Kürzel der Use Cases (UC) und Ebenen nur im Expertenmodus.

## 7. Offen für den Auftraggeber

- **Repository öffentlich:** Konzept und Briefing sind nicht eingecheckt. Bitte entscheiden, ob sie hinein dürfen.
- **Personenzahlen 7, 3 und 1:** aus dem Briefing übernommen. Ob sie zur Vorlage passen und ob die kleinen Gruppen Rückschlüsse auf einzelne Personen erlauben, ist offen.
- **Usability-Test** mit einer Person ohne Vorwissen.
- **Schwelle Verwaltungsrat** 250 kCHF bestätigen.

## 8. Nachtrag: Cockpit der Leitung

Auf Wunsch des Auftraggebers (Persona CEO): «Ziele › Cockpit» für die Leitung, nach dem Vorbild des Cockpits der ersten Version und zugeschnitten auf das Konzept.

| Teil | Inhalt |
| --- | --- |
| Etappe | Horizont und Stand der Enabler für den nächsten Horizont |
| Lage | Entscheide bei der Leitung, Blocker an die Leitung, gefährdete Zusagen, kritische Kennzahlen. Jede Zahl führt mit einem Klick zur Stelle |
| Geschäft | Umsatz pro Kopf, EBIT-Marge, Auslastung der Beratenden, wiederkehrender Umsatz |
| Abhängigkeit von Köpfen | Akquise-Anteil der stärksten Person, Schlüsselkunden mit zweiter Bezugsperson, grösstes Kundensegment |
| Zusammenarbeit und Entwicklung | Zusagen gehalten, Mandate über mehrere Bereiche, Wiederbeauftragung, Entwicklungszeit |
| Aufbau der Bereiche | Personen heute gegen das Bild in drei Jahren, Stufe und Zielstufe, Lage, gefährdete Zusagen je Bereich |
| Verlauf | Sechs Monate für Umsatz pro Kopf, EBIT-Marge, Auslastung und zweite Bezugsperson, mit Ziel oder Korridor |
| Berichte der Bereiche | Erreicht und Risiken je aktivem Bereich |

Dabei behoben: Das Banner zeigte für die Perspektive einer Person «Bereich Unbekannt». Im Kennzahlen-Cockpit stand unter «Dringend» das Kürzel des Bereichs statt seines Namens.

**Kennzahlen als Liste (Nachtrag):** Ohne Expertenmodus zeigt «Ziele › Kennzahlen» eine schlichte Liste: eine Zeile je Kennzahl mit Bereich, Ist (direkt änderbar), Ziel, Ampel und Verlauf. In der Perspektive eines Bereichs stehen seine Kennzahlen zuerst, darunter sein Bericht an die Leitung (Lage, Erreicht, Risiken). Bisher konnte ein Bereich ihn nur im Reiter «Bereichsberichte» des alten Cockpits schreiben. Das allgemeine Cockpit aus v10 hängt jetzt am Expertenmodus.

## 9. Nachtrag: strategische Kaskade mit Jahreszielen

Auf Entscheid des Auftraggebers: Handlungsfeld → **Jahresziel** → Vorhaben → Aufgabe. Die Quartale sind Wegmarken eines Jahresziels, keine eigene Stufe. Strategiejahr = Kalenderjahr.

| Regel | Umsetzung |
| --- | --- |
| Höchstens ein Jahresziel je Handlungsfeld, ein Handlungsfeld darf ruhen | Schritt «Jahresziele mit Wegmarken für das nächste Jahr» im Strategie-Quartal; «Ruht» unter den Jahreszielen |
| Vier Wegmarken je Jahresziel, Q4 ist das Jahresziel | Leiste Q1 bis Q4 an jedem Jahresziel, laufendes Quartal hervorgehoben |
| Wegmarke wird im Quartal beurteilt: erreicht, knapp, verfehlt | Schritt «Wegmarken des Quartals beurteilen» in Quartal, Portfolio- und Strategie-Quartal; danach nächste Wegmarke bestätigen oder anpassen |
| Jedes Vorhaben dient genau einem Jahresziel und erbt dessen Handlungsfeld | Pflichtfeld «Wozu? (Jahresziel)» beim Anlegen, «Bis wann» mit dem Jahresende vorbelegt; Punkt in der Checkliste der Quartalsvorbereitung |
| Keine eigenen Schwerpunkte im Quartal | Schritt «Drei Ziele für das nächste Quartal» entfällt, die Nein-Liste bleibt |

**Demo:** «Heute» hat fünf Jahresziele 2026, vier für 2027 (gesetzt im Strategie-Quartal; ein Handlungsfeld ruht) und zwei aus dem Vorjahr. Alle 10 Vorhaben dienen einem Jahresziel, vorher 3. «In 3 Jahren» hat vier Jahresziele, «Markt und Profil» ruht. Die drei früheren Quartalsziele sind die Wegmarken des laufenden Quartals geworden.

**Folgen, die du kennen solltest:**
- **Gespeicherte Stände:** Die Speicherversion ist erhöht. Beim ersten Öffnen starten beide Szenarien mit frischen Demodaten, frühere Änderungen im Browser gehen verloren.
- **Mehr Entscheide:** Weil jetzt alle Vorhaben an einem Jahresziel hängen, eskaliert eine gefährdete Zusage öfter («gefährdet ein Ziel»). In der Demo liefert deshalb Change (nicht mehr die Administration) die Zahlen je Kunde für den Zahlenspiegel; nach dem Aufstieg von Change entscheidet der Bereich diese Priorisierung selbst, und Storyline Schritt 7 zeigt wieder einen Entscheid für den CEO.
- **Aufstiegshinweis:** Er prüft jetzt die Wegmarken der zwei zuletzt abgeschlossenen Quartale. In der Demo ist die Wegmarke Q3 von Change nur «knapp» erreicht, passend zur Kennzahl von 40 %.
- **Expertenmodus:** Die Jahresansicht aus v10 legt neue Ziele als Jahresziele mit Wegmarken an, zeigt aber die Jahresziele mehrerer Jahre gemeinsam.

## 10. Nachtrag: Engpass des Quartals und Balance heute und morgen

Stufe 1 aus `docs/BRIEFING-v11-engpass-balance.md` (Abgleich mit den öffentlichen Ambiflow-Prinzipien A, B und D).

| Teil | Umsetzung |
| --- | --- |
| Engpass | Schritt «Engpass für das nächste Quartal benennen» in Quartal, Portfolio- und Strategie-Quartal: was, Typ mit Hinweis, Beleg, Vorhaben, die darauf wirken. Karte im Cockpit und unter «Jahresziele», Kennzeichen «wirkt auf den Engpass» bei den Vorhaben |
| Balance | Modus je Vorhaben, Zielquote im Cockpit (nur Leitung), Anteil an Budget und offenen Aufgabentagen. Kennzeichen «Geschäft morgen» bei den Vorhaben |
| Schutz | Unter der Zielquote ein Beschlussbedarf der Leitung (einmal je Quartal). Modus und Budget eines Vorhabens «morgen» sind im Formular gesperrt |
| Demo | «Heute»: Engpass strukturell (Kunden, Akquise und Entscheide beim CEO), morgen 27 % des Budgets und 21 % der Aufgaben. «In 3 Jahren»: Engpass operativ (Einarbeitung), morgen 33 % und 23 % |

Stufe 3 (Pulse) siehe Abschnitt 12. Zum Schutz: Ein Vorhaben «morgen» lässt sich weiterhin über einen Beschluss pausieren oder stoppen; die Sperre gilt nur dem direkten Ändern im Formular.

## 11. Nachtrag: Cockpit nach drei Perspektiven

Stufe 2 aus `docs/BRIEFING-v11-engpass-balance.md`. Oben im Cockpit der Leitung: **führend** (Wegmarken, Zusagen gehalten, Tage bis zum Beschluss, Engpass, Balance), **Rückmeldung** (Lage aus den Berichten der Bereiche, Check-out der Treffen, Befragung folgt) und **Ergebnis** (Umsatz pro Kopf, EBIT-Marge, Wiederbeauftragung, wiederkehrender Umsatz).

Demo: «Heute» braucht ein Beschluss im Median 21 Tage, «In 3 Jahren» 4 Tage, passend zu den höheren Autonomiestufen.

Grenzen: Die Rückmeldung ist dünn, bis Stufe 3 kommt. Der Check-out stammt aus wenigen Treffen der Leitung (in der Demo eines in 120 Tagen), und die Lage der Bereiche ist eine Selbsteinschätzung der Bereichsleitungen. Beides ist ein Hinweis, keine Messung der Organisation.

## 12. Nachtrag: Pulse

Stufe 3 aus `docs/BRIEFING-v11-engpass-balance.md`. Schritt «Pulse» im Strategie-Quartal vor dem Horizont-Abgleich: anonyme Antworten je Gruppe erfassen, Ergebnis mit Differenz Leitung zu Organisation, Einschätzung der Beratung je Dimension. Im Cockpit ersetzt der Pulse den Platzhalter «Befragung folgt»: soziale Tragfähigkeit (Einschätzung der Beratung) und grösste Differenz, dazu die Tabelle des letzten Pulse.

Demo «Heute»: grösste Differenz bei der sozialen Tragfähigkeit (Leitung 4,5, Organisation 2,8). Die Dimension «Informationsfluss und Entscheidung» trägt laut Einschätzung der Beratung nicht. Das passt zum Engpass des Quartals und zu 21 Tagen bis zum Beschluss.

Grenzen:
- **Keine echte Befragung:** Das Tool erfasst Antworten, die die Moderation eingibt. Es verschickt keine Befragung und kann Anonymität nur durch Speichern von Summen und die Mindestgruppe schützen, nicht gegenüber der Person, die eingibt.
- **Leitung nicht anonym:** Die Leitung mit zwei Personen wird immer gezeigt. Das ist bewusst so, weil sie ihre Sicht als Leitung abgibt. Wer das nicht will, erfasst die Leitung nicht.
- **Eine Aussage je Dimension:** Das ist für eine Demo knapp. Für eine echte Diagnose bräuchte jede Dimension mehrere Aussagen.

## 13. Nachtrag: Begriffe und Navigation

Die Namen aus Konzept und Briefing waren zu allgemein. Sie heissen jetzt:

| Vorher | Jetzt |
| --- | --- |
| Heute | Pendenzen |
| Ziele | Strategie |
| Arbeit | Vorhaben |
| Absprachen | Zusagen & Beschlüsse |
| Rhythmus | Führungsrhythmus |
| + Treffen | + Sitzung festhalten |

Der Schalter «Heute | In 3 Jahren» war eine Demo-Funktion in der Kopfzeile und kollidierte mit der Ansicht «Heute». Er steht jetzt im Admin unter «Demo» als «Ausgangslage heute» und «Zielbild in 3 Jahren»; die Kopfzeile zeigt nur «Demo: Zielbild», solange das Zielbild aktiv ist. Die Kopfzeile passt ab 1280 Pixel Breite ohne Überlauf.

Die früheren Abschnitte dieser Rückmeldung verwenden noch die alten Namen, so wie sie damals galten. Die Anleitung zum Usability-Test ist nachgeführt.
