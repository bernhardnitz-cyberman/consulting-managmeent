# Briefing v11: Engpass, Balance, Cockpit nach drei Perspektiven, Pulse

Stand: Dezember 2026. Grundlage ist ein Abgleich des Management-OS v11 mit dem Diagnose- und Steuerungsrahmen Ambiflow von transformind. Quellen sind die öffentlichen Seiten [Ambiflow](https://www.transformind.ch/ambiflow), [Ambiflow Prinzipien](https://www.transformind.ch/ambiflow/prinzipien) und [Ambiflow KI-Transformation](https://www.transformind.ch/ambiflow/ki-transformation). Das Repository übernimmt nur, was dort öffentlich steht. Schwellen und Regeln in diesem Briefing sind Setzungen für die Demo.

## 1. Arbeitsteilung

Ambiflow beantwortet, **wo** eine Organisation bremst und **in welcher Reihenfolge** man ansetzt (Diagnose und Prinzipien). Das Management-OS beantwortet, **wer wann was entscheidet und liefert** (Ausführung). Die Kombination: Ambiflow liefert die Diagnose- und Prinzipienschicht, das Management-OS die Ausführung.

## 2. Abgleich

| Dimension | Im Tool | Lücke |
| --- | --- | --- |
| D1 Engpass-Klarheit | Blocker, Kapazitätskonflikte, Key-Challenge je Horizont | Kein Engpass als Objekt, kein Typ |
| D2 Wertschöpfungsfluss | Zusagen mit Verzugskette, Zusagen gehalten, Mandate über mehrere Bereiche, Auslastung als Korridor | Keine Durchlaufzeit |
| D3 Ambidextrie-Balance | Horizonte und Enabler, Optionen, Entwicklungszeit | Ohne Expertenmodus nicht steuerbar, kein Schutz der Exploration |
| D4 Informationsfluss und Entscheidung | Beschlussregister, Kompetenzordnung, Autonomiestufen | Geschwindigkeit nicht gemessen |
| D5 Soziale Tragfähigkeit | Check-in und Check-out | Grösste Lücke |
| D6 Führungssystem-Reife | Autonomiestufe mit Aufstiegsregel, Rhythmus je Bereich | Einhaltung des Rhythmus nicht gemessen |

## 3. Drei Stufen

Nach dem Prinzip «Reihenfolge schlägt Ressourcen» in Stufen, nicht auf einmal.

### Stufe 1: Engpass des Quartals und Balance mit Schutz (umgesetzt)

**Engpass des Quartals** (D1, Prinzip A «Systemische Engpässe haben Vorrang»):
- Im Quartal benennt die Leitung für das nächste Quartal genau einen Engpass: was, Typ (operativ, strukturell, kulturell), woran man ihn sieht.
- Vorhaben werden markiert, wenn sie auf den Engpass wirken.
- Hinweis je Typ: Bei einem operativen Engpass helfen Prozess und Werkzeug. Bei einem strukturellen Engpass erzeugen mehr Daten und Werkzeuge nur mehr Information, gebraucht werden Zuständigkeit und Entscheid. Bei einem kulturellen Engpass erzeugt ein Rollout Widerstand, gebraucht werden Verständnis und Beteiligung.
- Abgrenzung: Die Key-Challenge gilt für einen Horizont (mehrere Jahre), der Engpass für ein Quartal.

**Balance heute und morgen** (D3, Prinzipien B «Balance schlägt Magnitude» und D «Exploration braucht Schutz, nicht Erlaubnis»):
- Jedes Vorhaben hat einen Modus: «Geschäft heute» (Exploitation) oder «Geschäft morgen» (Exploration: neue Felder, neue Fähigkeiten, Piloten).
- Die Leitung setzt eine Zielquote für «morgen». Gemessen wird zweimal: am Budget der laufenden Vorhaben (Plan) und an den offenen Aufgabentagen (Wirklichkeit).
- Schutz als Design: Fällt einer der beiden Anteile unter die Zielquote, entsteht ein Beschlussbedarf der Leitung. Budget und Modus eines Vorhabens «morgen» lassen sich im Formular nicht senken; das geht nur über einen Beschluss.

### Stufe 2: Cockpit nach drei Perspektiven (umgesetzt)

Band «Fortschritt in drei Perspektiven» oben im Cockpit der Leitung:
- **Führend:** Jahresziele auf Kurs zur Wegmarke, Zusagen gehalten, Tage vom Beschlussbedarf bis zum Beschluss (Median der letzten 180 Tage; grün bis 14, gelb bis 30), Engpass des Quartals bearbeitet, Anteil der Aufgaben für das Geschäft morgen.
- **Rückmeldung:** Lage aus den Berichten der Bereiche, Check-out der Treffen (Schnitt der letzten 120 Tage), Befragung (folgt mit Stufe 3).
- **Ergebnis:** Umsatz pro Kopf, EBIT-Marge, Wiederbeauftragung, wiederkehrender Umsatz.

Neu gespeichert: Jeder Beschluss hält fest, seit wann der Bedarf bestand (`needSince`). Ältere Beschlüsse ohne diesen Zeitpunkt zählen nicht.

### Stufe 3: Pulse im Strategie-Quartal (umgesetzt)

Schritt «Pulse: Trägt die Organisation die Veränderung?» im Strategie-Quartal, vor dem Horizont-Abgleich (Diagnose vor Intervention).
- **Befragung:** je Dimension eine Aussage, Skala 1 (trifft nicht zu) bis 5 (trifft voll zu). Soziale Tragfähigkeit steht zuerst. Die Aussagen sind eigene Formulierungen für die Demo, die Namen der Dimensionen sind die öffentlichen.
- **Zwei Gruppen:** Leitung und Organisation. Gezeigt wird die Differenz je Dimension (Leitung minus Organisation), ab einer Differenz von 1 als deutlich markiert.
- **Einschätzung der Beratung:** je Dimension «trägt», «trägt teilweise», «trägt nicht» mit Beobachtung. Sie ist führend; im Cockpit erscheint die Einschätzung der sozialen Tragfähigkeit, die Befragung nur als Hinweis (grösste Differenz).
- **Anzeige:** Rückmeldung im Band der drei Perspektiven und Tabelle des letzten Pulse im Cockpit.

Datenschutz als Design:
- Gespeichert werden nur Summe und Anzahl je Gruppe und Dimension, keine einzelnen Antworten. Eine aufgenommene Antwort lässt sich deshalb nicht zurücknehmen.
- Die Organisation erscheint erst ab fünf Antworten. Die Leitung ist eine bekannte Gruppe von zwei Personen und gibt ihre Sicht als Leitung ab; sie wird immer gezeigt. Eine Auswertung je Bereich gibt es nicht.
- Das Tool führt die Befragung nicht selbst durch (kein Server, Speicher im Browser). Erfasst werden die Antworten durch die Moderation, etwa aus einer Papier- oder Online-Befragung.

## 4. Setzungen für die Demo

1. Zielquote «morgen» 20 Prozent. Ambiflow nennt als Beispiel ein KMU mit geschützten 10 Prozent; für eine Beratung im Aufbau ist ein höherer Wert gesetzt.
2. Budget ist das Budget der Vorhaben in kCHF, Aufgabentage sind der Aufwand offener Aufgaben (Standard 1 Tag).
3. «Morgen» sind im Szenario «Heute» der Aufbauplan Forschung und Entwicklung und KI im Beratungsalltag, im Szenario «In 3 Jahren» die Formate mit Wirkungsdaten und das Coaching-Angebot für die zweite Führungsebene.
5. Pulse «Heute» (vor 80 Tagen): Leitung 2, Organisation 9 Antworten. Grösste Differenz bei der sozialen Tragfähigkeit (+1,7), Einschätzung «trägt teilweise». «In 3 Jahren»: Organisation 30 Antworten, Differenzen unter 1.
4. Engpass «Heute»: Schlüsselkunden, Akquise und Entscheide laufen über den CEO (strukturell). Engpass «In 3 Jahren»: Neue Personen brauchen zu lange bis zur Selbständigkeit (operativ).
