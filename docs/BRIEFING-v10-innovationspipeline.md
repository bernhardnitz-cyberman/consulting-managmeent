# Briefing-Ergänzung v10: Innovationspipeline mit Gates

**Gehört zu:** `BRIEFING-v10-fuehrungsebenen.md` (A bis E) und `BRIEFING-v10-ux-flow.md` (F)
**Arbeitspaket:** G, umzusetzen nach F. Ersetzt den Abschnitt 8.3 «Gate-Status für Produktinitiativen» im Hauptbriefing.
**Ziel-Datei:** `src\board-v10-ebenen.jsx`
**Stand:** 4. November 2026

---

## 1. Worum es geht

Das Hauptbriefing sieht für Produktinitiativen nur ein Statusfeld `gate` vor. Das reicht nicht. Die Organisation braucht eine **eigene Pipeline für Innovations- und Produktvorhaben** mit klaren Gates, weil diese Vorhaben anders gesteuert werden als Umsetzungsinitiativen: unter hoher Unsicherheit, in kleinen Finanzierungsschritten, mit Lern- statt Ergebniskennzahlen, und mit der ausdrücklichen Möglichkeit, ehrenhaft zu beenden.

Die Pipeline ist der Explorations-Strang des Boards. Sie ist strukturell von der Umsetzungskaskade getrennt (eigene Views, eigene Kriterien, eigenes Budgetgefäss), hängt aber an denselben Handlungsfeldern und denselben Formaten. Der Grund ist das AmbiFlow-Prinzip D: Exploration, die dieselben Ressourcen und Rhythmen teilt wie das Tagesgeschäft, verliert. Schutz ist eine Designfrage, und dieses Paket ist dieses Design.

### 1.1 Fachliche Grundlage (Kurzfassung der Recherche)

Das Design kombiniert vier Linien aus dem Innovationsmanagement. Jede ist mit Quelle ausgewiesen; der Beitrag des Boards liegt in der Kombination und der Einbettung in den Steuerungsrhythmus.

**Phasen und Gates (Cooper, Stage-Gate).** Ein Vorhaben läuft durch definierte Phasen, getrennt durch Gates. Jedes Gate prüft drei Dinge: Qualität der bisherigen Arbeit, Geschäftslogik, Plan für die nächste Phase. Entscheidungsoptionen sind Go, Kill, Hold, Recycle. Ressourcen für die nächste Phase werden erst nach dem Gate freigegeben. Gate-Kriterien bestehen aus Reifekriterien (ist das Vorhaben weit genug?) und Wertkriterien (lohnt es sich?), letztere als Scorecard plus risikoadjustierte Finanzsicht. Coopers eigene Warnung aus der zweiten Generation: Der Prozess wird bürokratisch, wenn er starr und sequenziell ist. Die nächste Generation ist adaptiv, skalierbar nach Vorhabensgrösse, mit Spiralen innerhalb der Phasen und Gates, die auch virtuell oder selbstverwaltet stattfinden können.

**Dosierte Finanzierung und Evidenz (Ries, Kromer, Osterwalder).** Statt eines Business Case am Anfang gibt es kleine, bedingte Finanzierungsrunden. Jede Runde kauft Evidenz, nicht Fortschritt. Innovation Accounting ersetzt in den frühen Phasen Finanzkennzahlen durch Lernkennzahlen: Welche Annahme wurde mit welcher Evidenzstärke geprüft? Osterwalder bewertet Evidenz entlang Desirability, Feasibility und Viability und stuft ihre Stärke. Zwei Ergänzungen aus der Corporate-Praxis: Bounce Gates (ein Vorhaben kann eine Phase zurück, ohne zu scheitern) und Off-Ramp (ein sauberer, nicht stigmatisierter Ausstieg mit gesicherten Erkenntnissen).

**Portfolio-Balance (Nagji und Tuff, Innovation Ambition Matrix).** Vorhaben werden nach Ambition eingeordnet: Kern (bestehende Produkte für bestehende Kunden verbessern), angrenzend (neue Märkte oder neue Angebote aus bestehenden Fähigkeiten), transformativ (neue Angebote für neue Märkte). Die Studie von 2012 fand bei grossen US-Unternehmen eine Verteilung von etwa 70-20-10 als Muster der Outperformer, wobei die Erträge sich umgekehrt verteilen. Das ist ein Referenzwert aus einer bestimmten Stichprobe, keine Regel. Für ein regionales EVU ist ein höherer Kernanteil plausibel. Entscheidend ist, dass die Verteilung bewusst gesetzt und halbjährlich geprüft wird (AmbiFlow Prinzip B: Balance schlägt Magnitude).

**Strukturelle Trennung (Ambidextrie, O'Reilly und Tushman).** Exploration braucht eigene Erfolgskriterien, eigenes Budget und eine Gruppe, die nicht in der Linienlogik des Tagesgeschäfts bewertet wird. Die Integration geschieht auf GL-Ebene, nicht auf Teamebene. Das Board bildet das ab, indem Gates formale GL-Entscheide sind (UC5), die Pipeline aber nicht durch die Kapazitätssicht der Einheiten läuft.

Hinweis zur Namensgebung: «Stage-Gate» ist eine eingetragene Marke von Stage-Gate International. Im Produkt und in Kundenmaterial deshalb «Phasen und Gates» oder «Innovationspipeline» verwenden, nicht «Stage-Gate».

---

## 2. Die Pipeline

### 2.1 Phasen und Gates

Fünf Phasen, fünf Gates. Die Namen im UI exakt so.

| Phase | Zweck | Leitfrage | Typische Dauer | Finanzierung |
|---|---|---|---|---|
| **P1 Entdecken** | Problem oder Chance beschreiben, strategischen Bezug herstellen | Lohnt es sich, hinzuschauen? | 2 bis 6 Wochen | keine, Eigenzeit |
| **P2 Prüfen** | Kernannahmen formulieren und erste Evidenz sammeln (Interviews, Daten, Machbarkeitsskizze) | Ist das Problem real, und könnten wir es lösen? | 4 bis 12 Wochen | kleines Prüfbudget |
| **P3 Validieren** | Lösungshypothese mit Prototyp oder Pilot testen, Geschäftsmodell und Wirtschaftlichkeit grob belegen | Wollen Kunden das, können wir es, trägt es sich? | 3 bis 6 Monate | Validierungsbudget, dosiert |
| **P4 Entwickeln** | Marktfähiges Angebot bauen, Betrieb, Recht, Sicherheit, Infrastruktur einbinden | Ist es bereit für den Markt? | 3 bis 12 Monate | Entwicklungsbudget, grösster Schritt |
| **P5 Einführen und Beobachten** | Launch, Marktperformance messen, Entscheid über Skalieren oder Rückbau | Verdienen wir damit, und skalieren wir? | 2 Perioden nach Launch | Betriebsbudget der Einheit |

| Gate | Zwischen | Entscheidet | Freigabe von |
|---|---|---|---|
| **G1 Aufnahme** | P1 → P2 | Einheitsleitung oder GL-Mitglied (leicht) | Prüfbudget |
| **G2 Validierung** | P2 → P3 | GL im Quartals-Workshop | Validierungsbudget |
| **G3 Entwicklung** | P3 → P4 | GL im Halbjahres-Review, ab Schwelle VR | Entwicklungsbudget, Kapazität der Einheiten |
| **G4 Markt** | P4 → P5 | GL im Quartals-Workshop oder GL-Monatstreffen | Launch |
| **G5 Skalierung** | nach P5 | GL im Halbjahres-Review | Übergang in die Umsetzungskaskade als Initiative oder Rückbau |

G3 ist das teure Gate. Hier sitzen die Prüfer aus Betrieb, Recht, Informationssicherheit und Infrastruktur verbindlich am Tisch (Abschnitt 2.4).

### 2.2 Entscheidungsoptionen an jedem Gate

Immer genau eine der fünf:

- **Weiter**: nächste Phase, Budget und Kapazität freigegeben, Datum des nächsten Gates gesetzt.
- **Zurück**: eine Phase zurück, mit benanntem Grund und neuer Annahme. Kein Scheitern (Bounce Gate).
- **Halten**: Vorhaben bleibt in der Phase, ohne Budget, mit Wiedervorlagedatum. Maximal zweimal in Folge, danach zwingend Weiter, Zurück oder Beenden.
- **Beenden**: ehrenhafter Ausstieg. Pflicht: Erkenntnisse festhalten (Abschnitt 2.6), Verantwortliche entlasten. Beendete Vorhaben bleiben im Archiv durchsuchbar.
- **Umwandeln**: nur an G5 oder G3: Das Vorhaben wird zur Umsetzungsinitiative in der Kaskade (wenn die Unsicherheit weg ist) oder zu einem internen Projekt (wenn es kein Marktprodukt wird).

Jeder Gate-Entscheid ist ein Beschluss im Beschlussregister (UX-Briefing, Abschnitt 8) mit `type: 'gate'`, `gateId`, Vorlage und Kompetenzprüfung.

### 2.3 Gate-Kriterien

Zwei Klassen je Gate, zentral in `GATE_CRITERIA[gateId]` definiert, im Admin editierbar.

**Reifekriterien (Muss, ja/nein):** Ist das Vorhaben weit genug für dieses Gate? Beispiele: G2: Problem in einem Satz formuliert, Kernannahmen gelistet, Handlungsfeld zugeordnet, Ambitionsstufe gesetzt, Sponsor benannt. G3: mindestens eine Annahme je Dimension (Desirability, Feasibility, Viability) mit Evidenz der Stufe 3 oder höher, Stellungnahmen der Pflichtprüfer vorhanden, Kapazitätsbedarf je Einheit beziffert, Abhängigkeiten erfasst. Ein fehlendes Muss-Kriterium blockiert das Gate; es kann nur mit protokollierter Übersteuerung durch die zuständige Instanz passiert werden.

**Wertkriterien (Soll, Scorecard 1 bis 5):** Strategischer Fit zum Handlungsfeld, Kundennutzen, Marktpotenzial, Machbarkeit mit eigenen Capabilities, Wirtschaftlichkeit (ab G3 mit Zahlen, vorher qualitativ), Risiko, Nachhaltigkeitsbeitrag, Beitrag zur Portfolio-Balance. Die Scorecard ist Entscheidungshilfe, nicht Entscheidungsautomat: Das Tool zeigt den Score, die Instanz entscheidet.

Skalierung nach Grösse: Vorhaben mit `ambition: 'kern'` und Entwicklungsbudget unter einer Admin-Schwelle laufen über einen **leichten Pfad**: G1 und G2 fallen zusammen, G4 entfällt, die Einheitsleitung entscheidet bis G3. Das verhindert, dass kleine Produktverbesserungen durch fünf GL-Gates müssen.

### 2.4 Pflichtprüfer

Je Gate eine konfigurierbare Liste von Funktionen, die vor dem Gate Stellung nehmen müssen (Admin: «Prüfer je Gate»). Default: G2 keine; G3 Betrieb, Recht, Informationssicherheit, Infrastruktur oder Netz, Finanzen; G4 Betrieb, Kundenservice, Kommunikation. Eine Stellungnahme ist ein Objekt `{ function, person, verdict: 'ok'|'ok_mit_auflagen'|'nicht_ok', note, date }`. Fehlende Stellungnahme ist ein offenes Muss-Kriterium. Das ersetzt das Muster, dass Rückwirkungen auf Betrieb oder Recht erst nach dem Launch auffallen.

### 2.5 Annahmen und Evidenz

Jedes Vorhaben führt eine Annahmenliste. Das ist der Kern der frühen Phasen.

```js
assumptions: [{
  id, text,
  dimension: 'desirability' | 'feasibility' | 'viability',
  critical: true,                       // «Wenn das falsch ist, ist das Vorhaben tot»
  evidenceLevel: 0 | 1 | 2 | 3 | 4,     // 0 Meinung, 1 Sekundärdaten, 2 Interviews/Umfrage, 3 Verhalten in Test/Prototyp, 4 Kauf oder Nutzung am Markt
  evidenceNote: '',
  status: 'offen' | 'bestaetigt' | 'widerlegt',
  lastTestedAt,
}]
```

Das Tool zeigt je Vorhaben eine Evidenzkarte: drei Spalten (Desirability, Feasibility, Viability), darin die kritischen Annahmen mit Evidenzstufe als Balken. Gate-Reifekriterien beziehen sich auf diese Karte. Eine widerlegte kritische Annahme erzeugt automatisch einen Gate-Bedarf mit Vorschlag «Zurück» oder «Beenden».

### 2.6 Lernkennzahlen statt Finanzkennzahlen

Bis G3 werden keine Finanzprognosen verlangt, nur Grössenordnungen. Stattdessen je Vorhaben: Anzahl kritischer Annahmen, davon mit Evidenz ab Stufe 3, Tage seit letztem Test, Budgetverbrauch gegen Freigabe, Phasendauer gegen Richtwert. Ab G3 kommen Deckungsbeitrag-Schätzung, Investition und Amortisationshorizont dazu, ab P5 Ist-Werte (Deckungsbeitrag, Kundenzahl, Nutzung), die mit dem Cockpit verbunden werden.

Bei Beenden: Pflichtfeld «Was wir gelernt haben» (3 Felder: bestätigte Annahmen, widerlegte Annahmen, was wir anders machen würden). Erkenntnisse sind im Tab Pipeline durchsuchbar, auch über Handlungsfelder hinweg.

### 2.7 Portfolio-Balance

Jedes Vorhaben trägt `ambition: 'kern' | 'angrenzend' | 'transformativ'`. Im Admin setzt die GL eine Zielverteilung (Default als Referenz 70-20-10, mit Hinweis im UI, dass dies ein Benchmark aus Nagji und Tuff 2012 ist und für die Organisation gesetzt werden muss). Die Halbjahres-View zeigt Ist gegen Ziel, nach Anzahl und nach gebundenem Budget, und markiert Abweichung über einer Toleranz. Die Prüfung der Balance ist ein fester Schritt im Halbjahres-Review (UC2).

Zusätzlich ein **geschütztes Explorationsbudget** als Zahl im Admin: Summe, die für P2 und P3 im Jahr reserviert ist und nicht durch Umsetzungsinitiativen beansprucht werden kann. Die Pipeline-View zeigt Verbrauch gegen Reserve. Das ist die Operationalisierung von Prinzip D.

---

## 3. Einbettung in den Strategietakt

### 3.1 Datenmodell

Pipeline-Vorhaben sind eigene Objekte, keine Initiativen. Erst bei «Umwandeln» entsteht eine Initiative in der Kaskade mit Rückverweis.

```js
ventures: [{
  id, title, hf, ownerUnit, sponsor, lead,
  ambition, phase: 'P1'|'P2'|'P3'|'P4'|'P5', pathType: 'voll' | 'leicht',
  problem: '', solutionHypothesis: '',
  assumptions: [...],
  capabilities: [{ capabilityId, builds, uses }],
  gates: [{ gateId, date, decision, decisionId, score: {...}, reviewerStatements: [...], note }],
  funding: [{ phase, approved, spent }],
  nextGateDue, holdCount,
  postLaunch: { kpis: [{ label, target, actual, period }] },
  dependencies: [...],                 // nutzt das Abhängigkeitsobjekt aus Briefing B
  learnings: { confirmed: '', refuted: '', wouldDoDifferently: '' },
  status: 'aktiv' | 'gehalten' | 'beendet' | 'umgewandelt',
  convertedToInitiativeId: null,
}]
```

### 3.2 Gates als Formate

Kein eigenes Innovationsgremium. Gates sind Schritte in den bestehenden Formaten, im Durchführungsmodus als eigener Schritt «Gates» in der Phase Ableiten, Use Case UC2 und UC5:

- Quartals-Workshop: G2 und G4, plus leichte Pfade zur Kenntnis.
- Halbjahres-Review: G3, G5, Portfolio-Balance, Explorationsbudget.
- GL-Monatstreffen: dringende G4, Halten-Wiedervorlagen.
- Ad hoc: ein Gate kann ausserhalb des Rhythmus als eigene kurze Session `type: 'gate'` stattfinden, wenn der Sponsor es beantragt und das Vorhaben alle Muss-Kriterien erfüllt. Das Tool erzeugt dann die Vorlage und schreibt in das Register wie bei jedem Format.

Die Vorbereitungs-Checkliste des jeweiligen Formats (UX-Briefing 7.2) prüft für anstehende Gates: Muss-Kriterien erfüllt, Stellungnahmen vorhanden, Scorecard ausgefüllt, Abhängigkeiten erfasst.

### 3.3 Verbindung zur Kaskade

- Vorhaben hängen an einem Handlungsfeld und erscheinen in der Ausrichtungs-View als eigener Strang neben den Initiativen («Exploration»), mit Phase statt Fortschritt.
- Kapazitätsbedarf an Einheiten entsteht erst ab G3 und läuft dann über das Abhängigkeitsobjekt `benoetigt_ressource`, damit die Einheiten-Auslastung (Hauptbriefing 8.1) ihn sieht. Vor G3 bindet ein Vorhaben keine Einheitenkapazität, nur das Explorationsbudget.
- Capability-Zuordnung wie bei Initiativen. Transformative Vorhaben, die eine Capability brauchen, die niemand aufbaut, erscheinen in der Heatmap.
- Nach G5 «Umwandeln» wird das Vorhaben zur Initiative, die Post-Launch-KPIs wandern ins Cockpit, das Vorhaben bleibt als Historie.

### 3.4 Tab «Pipeline»

Neuer Tab zwischen Vorhaben und Zusagen, Use Case UC2.

- **Trichter-Ansicht:** fünf Spalten P1 bis P5, Karten je Vorhaben mit Ambition (Farbe), Evidenzbalken, nächstes Gate mit Datum, Ampel für Phasendauer gegen Richtwert und für Halten-Zähler. Beendete und umgewandelte Vorhaben in einer einklappbaren Zeile darunter.
- **Vorhaben-Detail:** Problem und Lösungshypothese, Evidenzkarte, Gate-Historie mit Scorecards und Stellungnahmen, Finanzierung je Phase, Abhängigkeiten, Erkenntnisse.
- **Portfolio-Sicht:** Ambition Ist gegen Ziel, Explorationsbudget Verbrauch gegen Reserve, Durchlaufzeiten je Gate (Median), Anteil Beendet je Phase (ein gesunder Trichter beendet früh, nicht spät).
- **Erkenntnisse:** durchsuchbare Liste aller Learnings beendeter und umgewandelter Vorhaben.

### 3.5 Beispieldaten

8 bis 10 Vorhaben über alle Phasen, davon mindestens: 2 Kern auf dem leichten Pfad, 1 transformatives in P2 mit einer widerlegten kritischen Annahme (erzeugt Gate-Bedarf «Zurück oder Beenden»), 1 in P3 vor G3 mit fehlender Stellungnahme Netz (blockiertes Muss-Kriterium), 1 in P5 mit Post-Launch-KPIs unter Ziel (G5-Frage «Rückbau?»), 1 beendetes mit vollständigen Learnings, 1 umgewandeltes mit Verweis auf seine Initiative. Das Beispiel «Produkt für lokale Elektrizitätsgemeinschaften» aus dem v9-Briefing eignet sich als P3-Vorhaben mit Abhängigkeit zum Netz.

---

## 4. Ergänzung der Demo-Storyline

Nach Schritt 6 der Storyline (UX-Briefing, Abschnitt 11) ein Zwischenschritt:

| Schritt | Was der CEO sieht | UC | Was er versteht |
|---|---|---|---|
| 6a | Tab Pipeline: Vorhaben LEG-Produkt in P3, Evidenzkarte zeigt Desirability stark, Viability schwach, Stellungnahme Netz fehlt, G3 im nächsten Halbjahres-Review blockiert | UC2 | Das Gate schützt vor dem teuren Fehler, nicht vor der Idee |
| 6b | Portfolio-Sicht: Ambition Ist 85-15-0 gegen Ziel 75-20-5, Explorationsbudget zu 30 Prozent genutzt | UC2 | Exploration hat Erlaubnis, aber keinen Schutz; jetzt hat sie beides |

---

## 5. Nicht im Umfang

- Keine Ideenerfassung durch Mitarbeitende (Ideenmanagement-Portal). Die Pipeline beginnt bei P1 mit einem Sponsor.
- Keine Finanzmodellierung über Grössenordnungen hinaus.
- Keine automatische Scorecard-Gewichtung oder Ranking-Optimierung.

---

## 6. Abnahmekriterien

- [ ] Pipeline-Vorhaben sind eigene Objekte; eine Initiative entsteht nur durch «Umwandeln» mit Rückverweis.
- [ ] Fünf Phasen und fünf Gates mit den fünf Entscheidungsoptionen; jeder Gate-Entscheid ist ein Beschluss im Register mit Vorlage und Kompetenzprüfung.
- [ ] Muss-Kriterien blockieren ein Gate; Übersteuerung nur protokolliert durch die zuständige Instanz.
- [ ] Pflichtprüfer je Gate konfigurierbar; fehlende Stellungnahme ist ein offenes Muss-Kriterium.
- [ ] Evidenzkarte je Vorhaben; widerlegte kritische Annahme erzeugt einen Gate-Bedarf.
- [ ] Halten ist auf zwei aufeinanderfolgende Gates begrenzt.
- [ ] Beenden verlangt die drei Learnings-Felder; Learnings sind durchsuchbar.
- [ ] Leichter Pfad für Kern-Vorhaben unter Schwelle funktioniert ohne GL-Gates bis G3.
- [ ] Portfolio-Balance Ist gegen Ziel und Explorationsbudget Verbrauch gegen Reserve sind im Halbjahres-Review ein eigener Schritt.
- [ ] Kapazität an Einheiten wird erst ab G3 gebunden und erscheint in der Einheiten-Auslastung.
- [ ] Gates sind Schritte in Quartal, Halbjahr und GL-Monatstreffen sowie als Ad-hoc-Session; kein eigener Gremien-Tab.
- [ ] Die Begriffe «Stage-Gate» und «Innoboard» kommen im UI nicht vor.
- [ ] Demo-Schritte 6a und 6b laufen mit maximal zwei Klicks je Übergang.

---

## Anhang: Quellen der fachlichen Grundlage

- Cooper, R. G.: Stage-Gate Systems: A New Tool for Managing New Products (1990); What's Next? After Stage-Gate (Research-Technology Management, 2014); Next-generation Stage-Gate (bobcooper.ca).
- Nagji, B.; Tuff, G.: Managing Your Innovation Portfolio. Harvard Business Review, Mai 2012.
- Ries, E.: The Lean Startup (2011), Innovation Accounting; The Startup Way (2017), Metered Funding.
- Kromer, T.: Four must-haves in your innovation process (Metered Funding, Bounce Gates, Off-Ramp).
- Osterwalder, A. (Strategyzer): Evidenzstufen entlang Desirability, Feasibility, Viability.
- O'Reilly, C.; Tushman, M.: Organisationale Ambidextrie, strukturelle Trennung von Exploration und Exploitation.
- transformind: Ambiflow Prinzipien B und D (transformind.ch/ambiflow/prinzipien).
