# Rückmeldung Paket G «Innovationspipeline mit Gates» (Briefing-Ergänzung v10)

Stand 4. November 2026 · Branch `claude/v10-pipeline` (aufbauend auf `claude/v10-prozess`)

## 1. Was umgesetzt wurde

- **Eigene Objekte:** Vorhaben der Pipeline (`ventures`, gespeichert unter `board10:v1:ventures`) sind getrennt von den Initiativen. Eine Initiative entsteht nur durch «Umwandeln» an G3 oder G5, mit Rückverweis in beide Richtungen.
- **Logik in `src/v10/pipeline.js`** (reine Funktionen, eigene Tests):
  - Phasen P1 bis P5 und Gates G1 bis G5.
  - Fünf Entscheide: weiter, zurück, halten, beenden, umwandeln.
  - Muss-Kriterien als Regeln.
  - Scorecard mit Wertkriterien.
  - Pflichtprüfer je Gate.
  - Evidenzstufen 0 bis 4 für Desirability, Feasibility und Viability.
  - Leichter Pfad.
  - Portfolio-Balance.
  - Explorationsbudget.
  - Lernkennzahlen.
  - Durchlaufzeiten.
- **Tab «Pipeline»** zwischen Vorhaben und Zusagen (UC2) mit drei Ansichten:
  - *Trichter:* fünf Spalten. Jede Karte zeigt:
    - die Ambition als Farbe;
    - Evidenzbalken D/F/V;
    - das nächste Gate mit Datum und der Zahl offener Muss-Kriterien;
    - die Phasendauer gegen den Richtwert;
    - den Halten-Zähler.

    Beendete und umgewandelte Vorhaben stehen einklappbar darunter.
  - *Portfolio:* Ambition Ist gegen Ziel, nach Budget und nach Anzahl, mit Toleranz. Dazu das Explorationsbudget (Verbrauch gegen Reserve), die Median-Durchlaufzeit je Gate und die Zahl der beendeten Vorhaben je Phase.
  - *Erkenntnisse:* durchsuchbare Learnings.
- **Vorhaben-Detail:**
  - Stammdaten, Problem und Lösungshypothese.
  - Evidenzkarte und Annahmen-Editor.
  - Nächstes Gate mit Muss-Kriterien (manuelle per Häkchen) und Scorecard-Vorschlag.
  - Stellungnahmen der Pflichtprüfer.
  - Ab G3 zusätzlich Kapazitätsbedarf je Einheit und grobe Wirtschaftlichkeit.
  - Lernkennzahlen, Post-Launch-KPIs, Finanzierung je Phase, Gate-Historie, Abhängigkeiten.
  - Knöpfe «Gate entscheiden» und «Ad-hoc-Gate beantragen». Das Ad-hoc-Gate ist erst möglich, wenn alle Muss-Kriterien erfüllt sind.
- **Gate-Entscheid als Beschluss:**
  - Jeder Gate-Entscheid landet im Register (Typ «Gate-Entscheid»), mit Kompetenzprüfung.
  - Ausserhalb der Kompetenz wird er automatisch zur Vorlage an die zuständige Instanz, zum Beispiel G3 über 500 kCHF an den VR.
  - Offene Muss-Kriterien sperren den Entscheid. Übersteuern kann nur die zuständige Instanz, und das Protokoll hält es fest.
  - «Halten» ist höchstens zweimal in Folge möglich.
  - «Beenden» verlangt die drei Learnings-Felder.
  - «Zurück» verlangt eine Begründung.
- **Wirkung eines Gates:**
  - G3 «weiter» bindet den Kapazitätsbedarf als Zusagen `benoetigt_ressource` an die Einheiten. Erst dann erscheint er in der Auslastung.
  - «Umwandeln» legt die Initiative in der Kaskade der Einheit an, mit Teilstrategie und Jahresziel.
- **Gates in den Formaten** (Durchführungsmodus, Phase Ableiten, UC5):
  - Quartals-Workshop: G2 und G4, leichte Pfade zur Kenntnis.
  - Halbjahres-Review: eigener Schritt «Portfolio-Balance» (UC2) und Gates G3 und G5.
  - Monatstreffen: G4 und Halten-Wiedervorlagen, nur in der GL-Sitzung.
  - Ad-hoc-Gate als eigene kurze Session `type:'gate'`: Vorbereiten, Gate, Check-out.
- **Vorbereitungs-Checklisten:**
  - Quartal und Halbjahr prüfen für fällige Gates die Muss-Kriterien, die Stellungnahmen und die Scorecard.
  - Die Gate-Session zeigt jedes Muss-Kriterium als kritischen Punkt.
- **Beschlussbedarfe:**
  - Eine widerlegte kritische Annahme erzeugt «Zurück oder Beenden?». Der Bedarf verschwindet, sobald ein späteres Gate entschieden hat.
  - Fällige Gates (45 Tage) erscheinen in Steuerung und Beschlüsse mit «Gate-Vorlage öffnen».
- **Verbindungen zur Kaskade:**
  - In «Ausrichtung › Kaskade & Lücken» steht ein Explorations-Strang je Handlungsfeld, mit Phase statt Fortschritt.
  - Die Capability-Heatmap zählt aktive Vorhaben mit.
  - Ein Vorhaben gilt bei der Lückenprüfung als Beitrag der Einheit.
  - Das Cockpit zeigt einen Block «Post-Launch aus der Pipeline».
- **Admin › Pipeline:** Einstellbar sind:
  - Zielverteilung (EMR: 75-20-5), Toleranz, Explorationsreserve und Schwelle für den leichten Pfad.
  - Muss-Kriterien je Gate (aus Regeln wählbar, dazu manuelle).
  - Wertkriterien und Pflichtprüfer je Gate.
- **Halbjahr › Pipeline:** Der Reiter ersetzt die alte «Produkt-Pipeline nach Gate». Die Produkt-Gates an Initiativen (`kind:'produkt'`) sind abgelöst; neue Initiativen bieten «Produkt» nicht mehr an.

## 2. Demo-Storyline 6a und 6b (geprüft)

| Schritt | Klicks | Ergebnis |
|---|---|---|
| 6a | Tab «Pipeline» (1), Karte LEG (2) | LEG in P3: Desirability Stufe 3, Viability Stufe 1, «Netz fehlt». G3 ist blockiert (2 Muss offen), das Ad-hoc-Gate gesperrt. |
| 6b | Reiter «Portfolio» (1) | «Ist 85-15-0 gegen Ziel 75-20-5», Explorationsbudget 60 von 200 kCHF, 30 %. |

## 3. Abweichungen und Auslegungen

- **Leichter Pfad:** Kern-Vorhaben unter der Schwelle (150 kCHF geplantes Entwicklungsbudget) starten in P2. G1 und G2 fallen als «G1+G2» zusammen und G4 entfällt. G2 und G3 entscheidet die Einheitsleitung, G5 die GL. Das Briefing sagt «ohne GL-Gates bis G3»; ich habe G3 für die Einheit freigegeben und G5 bei der GL belassen, weil dort über Skalierung oder Rückbau entschieden wird.
- **Explorationsbudget:** Ich rechne die Reserve rollierend über die letzten 12 Monate. Gezählt wird, was in P2 und P3 verbraucht wurde, nicht das Freigegebene. Ein Kalenderjahr wäre die Alternative; rollierend vermeidet den Sprung am Jahresanfang.
- **Portfolio-Balance:** Die Hauptzahl rechnet nach freigegebenem Budget, nach Anzahl steht sie darunter. Nach Anzahl ergäbe die Demo 43-29-29, was die Aussage von 6b umkehren würde. Das Budget zeigt, wo das Geld tatsächlich liegt.
- **Referenzwert 70-20-10:** Er stammt aus Nagji und Tuff (HBR 2012) und beruht auf einer Stichprobe grosser US-Unternehmen. Die App nennt ihn als Referenz, nicht als Regel. Für EMR ist 75-20-5 voreingestellt.
- **Demo-Daten:**
  - Das frühere Prüffeld ini13 ist jetzt ein Vorhaben (v8).
  - ini5 heisst «LEG-Pilotbetrieb mit drei Gemeinschaften» und ist eine interne Initiative; das LEG-Produkt selbst ist Vorhaben v1.
  - ini12 ist das umgewandelte Vorhaben v7.
- **Vorlage an den VR:**
  - Ein weitergeleiteter Gate-Entscheid erscheint als Bedarf «Vorlage an VR».
  - Öffnet man ihn, wird er im Namen der zuständigen Instanz entschieden. Eine eigene VR-Sitzung gibt es in der Demo nicht.

## 4. Grenzen

- Die Scorecard ist eine Entscheidungshilfe ohne Gewichtung und ohne Ranking, wie im Briefing verlangt.
- Die Wirtschaftlichkeit bleibt bei Grössenordnungen (DB, Investition, Amortisation als Text oder Zahl).
- Die Evidenz pflegt das Team von Hand. Es gibt keine Anbindung an Experimente oder Umfragewerkzeuge.
- Die Durchlaufzeiten je Gate beruhen in der Demo auf wenigen Datenpunkten.

## 5. Tests

- Vitest: 61 Tests grün. Neu sind `logic-pipeline.test.js` und Paket-G-Fälle in `logic-process.test.js`.
- Playwright (lokal, nicht in CI):
  - 6a und 6b.
  - Gate-Sperre und Übersteuerung.
  - Beenden mit Pflicht-Learnings.
  - G3 «weiter» mit Kapazitätsbindung an NE und FD.
  - G5 «Umwandeln» mit neuer Initiative.
  - Leichter Pfad in der Perspektive MK.
  - Admin › Pipeline.
  - Bestehende Suiten: e2e10 (37), story (25), flows (alle sechs Durchführungen, inklusive neuer Schritte).
- Die Begriffe «Stage-Gate» und «Innoboard» kommen im UI nicht vor.

## 6. Starten

```bash
npm install
npm run dev
```

Für die Storyline: ⚙ Admin › Demo › «Demo-Szenario laden», danach Tab «Pipeline».
