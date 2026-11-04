# Briefing-Ergänzung v10: UX-Flow «Prozess-Steuerung»

**Gehört zu:** `BRIEFING-v10-fuehrungsebenen.md` (Arbeitspakete A bis E)
**Arbeitspaket:** F, umzusetzen nach A bis E, vor den Abnahmekriterien
**Ziel-Datei:** `src\board-v10-ebenen.jsx`
**Stand:** 4. November 2026, Fassung 2 (ersetzt Fassung 1 vollständig)

---

## 1. Das Problem, das dieses Paket löst

Das Board hat heute die Navigation eines Informationstools: Tabs nach Zeithorizont und ein Cockpit mit KPIs. Wer es öffnet, sieht Daten. Es muss stattdessen innerhalb von zwei Minuten zeigen, dass es einen **Prozess der strategischen Steuerung und des strategischen Alignments** führt. Information ist das Ergebnis dieses Prozesses, nicht sein Einstieg.

Dieses Paket legt deshalb eine Steuerungslogik über alle Views: sechs Use Cases der Geschäftsleitung (Abschnitt 2) und drei Arbeitsphasen (Abschnitt 3). Jede View, jedes Format und jede Aktion ist einem Use Case und einer Phase zugeordnet. Was sich nicht zuordnen lässt, gehört nicht in die GL-Perspektive.

---

## 2. Die sechs Use Cases der Geschäftsleitung

Das ist die fachliche Grundlage. Alle Begriffe in UI und Code folgen dieser Liste.

| Nr. | Use Case | Was die GL tut | Ebenen |
|---|---|---|---|
| UC1 | **Strategie-Review** | Gesamtstrategie und Teilstrategien prüfen: vorbereiten, beurteilen, Konsequenzen ableiten | E1 und E2 |
| UC2 | **Strategische Vorhaben führen** | Vorhaben freigeben, priorisieren, informiert sein, Guidance geben | E1 über E2 |
| UC3 | **Gemeinsamen strategischen Kontext herstellen** | Annahmen, Umfeld und Zielbild gemeinsam klären, gemeinsames Verständnis sichern | E1 |
| UC4 | **Abhängigkeiten erkennen** | zwischen Teilstrategien, Vorhaben und Capabilities, über Einheiten hinweg | E1 über E2 und E3 |
| UC5 | **Formale Entscheidungen treffen** | Beschlüsse fassen mit Vorlage, Kompetenzregel und Protokoll | E1, fallweise VR |
| UC6 | **Verantwortung delegieren und orientieren** | Aufträge, Zusagen und Erwartungen so festhalten, dass Einheiten ohne Rückfrage wissen, was gilt | E1 an E2 |

UC1 ist der Leitfall: Er läuft über beide Strategieebenen und zeigt alle drei Phasen. UC5 macht die anderen verbindlich. UC6 schliesst jedes Format ab.

Ereignisse wie eine Verzögerung mit Folgewirkung, ein Kapazitätskonflikt, ein roter KPI, ein überfälliger Beschluss oder ein neues Thema von aussen sind **Auslöser innerhalb** dieser Use Cases, keine eigenen. Sie erscheinen als Einträge auf der Startseite und führen in den passenden Use Case.

---

## 3. Die drei Arbeitsphasen

Jedes Format und jeder Review läuft in drei Phasen. Sie sind im UI als sichtbare Struktur abgebildet, nicht nur als Agenda.

| Phase | Zweck | Use Cases | Mechanik im Tool |
|---|---|---|---|
| **Vorbereiten** | Alles liegt vor, was beurteilt werden soll | Checkliste je Format und Ebene | `PREP_CHECKS`, abgeleitet aus Daten, jeder Punkt mit Owner und Link |
| **Beurteilen und bewerten** | Gemeinsam einschätzen, was gilt, was wirkt, was fehlt | UC1 bis UC4 | geführte Schritte mit reduzierten Views, Bewertungen als Daten |
| **Ableiten** | Konsequenzen festlegen und verbindlich machen | UC5, UC6 | Beschlüsse fassen, Aufträge und Zusagen erzeugen, Nachbereitungsliste |

Regel: Kein Schritt der Phase Beurteilen ist erreichbar, solange kritische Punkte der Phase Vorbereiten offen sind (Ausnahme: explizit mit «ohne Vorbereitung beurteilen» übersteuern, wird protokolliert). Kein Format kann abgeschlossen werden, ohne dass die Phase Ableiten mindestens einen Beschluss, eine Kenntnisnahme oder einen Auftrag erzeugt hat.

---

## 4. Hauptnavigation

Tabs nach Prozess, nicht nach Zeithorizont. Bestehende Views bleiben, werden eingeordnet.

| Tab | Inhalt | Use Cases |
|---|---|---|
| **Steuerung** | Startseite: Position im Zyklus, nächstes Format, Vorbereitungsstand, was einen Beschluss braucht | alle, als Einstieg |
| **Ausrichtung** | Kaskade mit Alignment-Status, Annahmen, Umfeld, Zielbild | UC1, UC3 |
| **Vorhaben** | Portfolio der Initiativen mit Gate, Priorität, Guidance, Fortschritt | UC2 |
| **Zusagen** | Abhängigkeiten und Vereinbarungen zwischen Einheiten, Capability-Heatmap | UC4 |
| **Beschlüsse** | Beschlussregister, Vorlagen, Kompetenzmatrix, offene Beschlussbedarfe | UC5 |
| **Formate** | Die fünf Formate als Stationen mit Phase; öffnet den Durchführungsmodus | Träger aller UC |
| **Cockpit** | KPIs, Trends, Ressort-Updates | Information als Ergebnis |
| **Verlauf** | Sessions, Scores, Historie | |

Prozess links, Information rechts. Das Cockpit ist der siebte Tab. Der Perspektiven-Schalter (Briefing A, 4.4) bleibt in der TopBar.

---

## 5. Startseite «Steuerung»

Drei Zonen.

**Zone 1: Zyklus-Band.** Zeitleiste der nächsten 12 Monate mit allen Formaten als Stationen, aktuelle Position markiert, nächstes Format hervorgehoben mit Countdown. Vergangene Formate zeigen ihre Phase. Die Teilstrategie-Phase nach dem Strategiereview ist als Band sichtbar.

**Zone 2: Vorbereiten.** Checkliste des nächsten Formats, abgeleitet aus den Daten (Abschnitt 7.2). Je Punkt Status, Owner, Link an die Stelle, an der man ihn erledigt. Kopfzeile: «Vorbereitung Strategie-Review: 5 von 9 erledigt, 2 kritisch».

**Zone 3: Was einen Beschluss braucht.** Gefiltert nach Perspektive. GL-Perspektive: Beschlussbedarfe aus Ressort-Updates, Abhängigkeiten vom Typ `benoetigt_entscheid` an die GL, eskalierte Abhängigkeiten, Kapazitätskonflikte, KPIs ausserhalb Korridor ohne zugeordnetes Vorhaben, Beschlüsse älter als N Tage ohne Umsetzung. Jeder Eintrag mit Alter, Herkunft und zwei Aktionen: «Vorlage öffnen» (Abschnitt 8.2) und «Ins Format» (auf die Agenda des nächsten passenden Formats).

Keine KPIs auf dieser Seite.

---

## 6. Durchführungsmodus der Formate

### 6.1 Zustände

Jede Session erhält `phase: 'vorbereiten' | 'beurteilen' | 'ableiten' | 'abgeschlossen'` sowie `completedSteps`, `overrides` (übersteuerte Vorbereitungspunkte) und `followUps`. Die Station im Tab Formate zeigt die Phase und genau eine primäre Aktion.

### 6.2 Aufbau

Vollbild, links ein Schrittführer mit drei Abschnitten (Vorbereiten, Beurteilen, Ableiten), rechts der Inhalt des Schritts als reduzierte View mit nur den Aktionen dieses Schritts. Fortschrittsbalken über alle Schritte, Phasengrenzen sichtbar.

### 6.3 Schritte je Format

Zentral in `FORMAT_FLOWS[formatType]` definiert. Jeder Schritt trägt `phase`, `useCase`, `view`, `requiredActions`.

**Jahres-Strategiereview (Leitfall, Details in Abschnitt 7)**

| Phase | Schritt | UC |
|---|---|---|
| Vorbereiten | Checkliste Gesamtstrategie prüfen (inkl. Stand aller Teilstrategie-Reviews) | |
| Beurteilen | Check-in | |
| Beurteilen | Annahmen und Umfeld gemeinsam bewerten | UC3 |
| Beurteilen | Jahresbilanz je Handlungsfeld beurteilen | UC1 |
| Beurteilen | Teilstrategie-Reviews der Einheiten würdigen (Beiträge, Abweichungen) | UC1 |
| Beurteilen | Abhängigkeiten zwischen Handlungsfeldern und Einheiten erkennen | UC4 |
| Beurteilen | Portfolio grob priorisieren | UC2 |
| Ableiten | Beschlüsse: Handlungsfelder, Jahresziele, Leitgedanke, Budgetanträge | UC5 |
| Ableiten | Prüfaufträge und Erwartungen an Einheiten, Start Teilstrategie-Phase | UC6 |
| Ableiten | Check-out, Session abschliessen | |

**Halbjahres-Review**

| Phase | Schritt | UC |
|---|---|---|
| Vorbereiten | Checkliste Portfolio, Kapazität, Zusagen, Umsetzungsstand Beschlüsse | |
| Beurteilen | Check-in | |
| Beurteilen | Ausrichtung prüfen: Lücken in der Kaskade | UC1 |
| Beurteilen | Portfolio beurteilen: Fortschritt, Gate, Wirkung | UC2 |
| Beurteilen | Zusagen und Kapazitätskonflikte beurteilen | UC4 |
| Ableiten | Beschlüsse: weiter, beschleunigen, pausieren, stoppen; Kapazität zuteilen | UC5 |
| Ableiten | Aufträge, Zusagen, Bericht an VR freigeben | UC6 |
| Ableiten | Check-out | |

**Quartals-Workshop**

| Phase | Schritt | UC |
|---|---|---|
| Vorbereiten | Checkliste Massnahmen des Quartals, Ressort-Updates, offene crossUnit-Abhängigkeiten | |
| Beurteilen | Stand je Einheit, Guidance-Bedarf | UC2 |
| Beurteilen | Abhängigkeiten des Quartals erkennen | UC4 |
| Ableiten | Zusagen vereinbaren, Guidance festhalten, Beschlüsse | UC5, UC6 |

**Monatstreffen (Einheit)** und **Wochenrunde** folgen demselben Dreischritt mit den Inhalten aus Briefing C, 6.1. Auf E2 und E3 heisst die Phase Ableiten «Vereinbaren», weil dort keine GL-Beschlüsse, aber Zusagen und Aufträge entstehen.

### 6.4 Nachbereitung

Der Abschluss erzeugt die Nachbereitungsliste aus allen Beschlüssen, Aufträgen, Zusagen und «offen gelassen»-Punkten, je mit Owner und Datum. Sie erscheint bei den zuständigen Einheiten in Zone 2 oder 3, bis erledigt.

---

## 7. Leitfall UC1: Strategie-Review auf zwei Ebenen

### 7.1 Ablauf

1. **Teilstrategie-Review je Einheit** (E2), 4 bis 6 Wochen vor dem Strategiereview, im Monatstreffen der Einheit oder als eigene Session `type: 'tsreview'`.
2. **Jahres-Strategiereview** (E1), nimmt die Teilstrategie-Reviews als Input.
3. **Teilstrategie-Phase** (E2), 4 bis 6 Wochen nach dem Strategiereview: Einheiten überarbeiten Teilstrategien gemäss Beschlüssen und Prüfaufträgen, Status entwurf, abgestimmt, verabschiedet.

Der Steuerungskalender zeigt alle drei als zusammenhängendes Band.

### 7.2 Checklisten (Phase Vorbereiten)

`PREP_CHECKS` liefert je Punkt `{ text, status: 'erledigt'|'offen'|'kritisch', ownerUnit, link }`.

**Teilstrategie-Review (je Einheit):**
- Beitrag je Jahresziel hat Fortschritt und Kommentar
- jede Initiative hat Status, Fortschritt, Gate (falls Produkt)
- Kapazität der Einheit für die nächste Periode erfasst
- offene Abhängigkeiten nach aussen haben Status und Fälligkeit
- Prüfaufträge aus dem letzten Strategiereview bearbeitet
- Nachhaltigkeits-Check erfüllt oder begründet
- Ressort-Update für die Periode vorhanden

**Jahres-Strategiereview (GL):**
- alle Teilstrategie-Reviews abgeschlossen (kritisch, wenn nicht)
- jede Annahme hat Status (gültig, wackelt, widerlegt) und Bearbeiter
- Umfeldfelder (Regulierung, Markt, Technologie, Eigentümer) aktualisiert
- Jahresbilanz je Handlungsfeld liegt vor (aus Rollup erzeugt, von HF-Owner bestätigt)
- Beschlüsse des letzten Reviews haben Umsetzungsstatus
- Capability-Heatmap ohne ungeklärte Lücke oder Lücke als Thema erfasst

### 7.3 Beurteilen

**Teilstrategie-Ebene:** Je Beitrag eine Bewertung `{ wirkung: 1..4, relevanz: 1..4, kommentar }`. Je Initiative `{ einschaetzung: 'wirkt'|'unklar'|'wirkt nicht', kommentar }`. Je Einheit ein Satz «Was hat sich im Segment verändert?». Alles als Daten im Objekt `tsReviews`.

**Gesamtstrategie-Ebene:** Annahmen gemeinsam bewerten (Status setzen, mit Begründung). Je Handlungsfeld `{ zielerreichung, einschaetzung: 'bestaetigen'|'anpassen'|'beenden', kommentar }`. Teilstrategie-Reviews als Übersicht: Beiträge mit Bewertung der Einheit, daneben Feld für GL-Würdigung. Abhängigkeiten zwischen Handlungsfeldern erfassen (Typ `wirkt_auf`). Alles im Objekt `annualReviews`.

### 7.4 Ableiten

**Teilstrategie-Ebene:** Vorschläge an die GL: Beitrag anpassen, Initiative stoppen oder neu, Ressourcenbedarf, Abhängigkeit eskalieren. Werden als `proposals` an den Strategiereview übergeben und dort im Schritt «Teilstrategie-Reviews würdigen» angezeigt.

**Gesamtstrategie-Ebene:** Beschlüsse (Abschnitt 8) zu Handlungsfeldern, Jahreszielen, Leitgedanke, Budgetanträgen. Prüfaufträge an Einheiten (aus Abhängigkeiten und aus abgelehnten oder veränderten Vorschlägen). Erwartungen je Einheit als Text «Was wir von Einheit X im nächsten Jahr erwarten», der in der Teilstrategie der Einheit als Kopfzeile erscheint. Das ist UC6 in seiner klarsten Form.

### 7.5 Datenmodell

```js
tsReviews: [{ id, unitId, year, sessionId,
  contributionRatings: [{ goalId, wirkung, relevanz, kommentar }],
  initiativeRatings: [{ initiativeId, einschaetzung, kommentar }],
  segmentChange: '',
  proposals: [{ id, kind: 'beitrag'|'initiative'|'ressource'|'abhaengigkeit', text, status: 'offen'|'angenommen'|'abgelehnt'|'veraendert', glNote }],
  completedAt }]

annualReviews: [{ id, year, sessionId,
  assumptionRatings: [{ assumptionId, status, begruendung }],
  hfRatings: [{ hf, zielerreichung, einschaetzung, kommentar }],
  tsAppraisals: [{ unitId, note }],
  expectations: [{ unitId, text }],
  completedAt }]
```

---

## 8. UC5: Beschlüsse

### 8.1 Beschlussregister (ersetzt Entscheidungsregister aus Briefing E, 8.6)

```js
decisions: [{
  id, date, sessionId, format, tier, unitId,
  itemId: null, dependencyId: null, proposalId: null,
  kind: 'beschluss' | 'kenntnisnahme' | 'vertagt' | 'vorlage_an',
  decidedBy: 'GL' | 'CEO' | 'EINHEIT' | 'VR',
  type: 'freigabe'|'stopp'|'priorisierung'|'ressource'|'budget'|'ziel'|'teilstrategie'|'sonstiges',
  proposalText: '',           // Antrag
  decisionText: '',           // Beschlusswortlaut
  deviation: '',              // Abweichung vom Antrag
  owner: '', dueDate: null,
  status: 'offen' | 'umgesetzt',
  forwardedTo: null,          // bei kind 'vorlage_an': Instanz
}]
```

### 8.2 Vorlage

Jeder Beschlussbedarf öffnet eine **Vorlage**, die das Tool aus den Daten erzeugt: Antrag, Optionen (frei oder aus dem Kontext, z. B. weiter/pausieren/stoppen), Auswirkung auf Jahresziele (aus der Kaskade), auf Kapazität (aus 8.1 des Hauptbriefings), auf Zusagen (aus Abhängigkeiten), Capability-Bezug. Felder editierbar. Die Vorlage ist die View des Schritts «Beschlüsse» in jedem Format.

### 8.3 Kompetenzmatrix

Admin-Abschnitt **Kompetenzen**: Tabelle Beschlusstyp mal Instanz (Einheit, CEO, GL, VR) mit optionalen Schwellen (z. B. Budget über X an VR). Beim Fassen eines Beschlusses prüft das Tool die Instanz der laufenden Session gegen die Matrix. Liegt der Beschluss ausserhalb, wird er automatisch zu `kind: 'vorlage_an'` mit `forwardedTo` und erscheint in Zone 3 der zuständigen Instanz. Demo-Default: Teilstrategie und Jahresziele GL; Freigabe Produkt GL; Budget über Schwelle VR; Stopp einer Initiative GL; Zusagen zwischen Einheiten Einheitsleitung.

### 8.4 Tab Beschlüsse

Zwei Bereiche: «Beschlussbedarfe» (offen, mit Alter, Herkunft, zuständige Instanz) und «Register» (gefasst, mit Umsetzungsstatus, filterbar nach Format, Typ, Instanz). Kopfzeile: «Offene Beschlussbedarfe: 5, älter als 30 Tage: 2, Vorlagen an VR: 1».

---

## 9. Übrige Tabs

**Ausrichtung (UC1, UC3).** Alignment-Kaskade in vier Spalten (Handlungsfelder und Jahresziele, Teilstrategien, Initiativen, Massnahmen als Zahl) mit Lückentypen: Jahresziel ohne Beitrag, Teilstrategie nicht verabschiedet oder mit offenem Prüfauftrag, Initiative ohne Massnahmen. Klick auf eine Lücke öffnet die schliessende Aktion. Darüber drei Zahlen: Jahresziele mit Beitrag, Teilstrategien verabschiedet, Initiativen mit Massnahmen. Daneben Annahmen-Liste und Umfeld als gemeinsam bearbeitete Objekte mit Status und letzter Änderung.

**Vorhaben (UC2).** Portfolio-Tabelle aller Initiativen: Einheit, Handlungsfeld, Gate, Priorität, Fortschritt, letzte Guidance, offene Beschlüsse. Guidance ist ein eigenes Feld auf der Initiative `{ date, text, by }`, das die GL im Quartal oder Halbjahr setzt und das die Einheit auf der Karte sieht. Freigabe und Stopp nur über Beschluss (8.2).

**Zusagen (UC4).** Matrix und Liste aus Briefing B, Capability-Heatmap aus Briefing E, Wirkungskette. Aktion «Zusage einfordern» erzeugt einen Beschlussbedarf bei der liefernden Einheit.

**Cockpit.** Oben Block **Ausrichtung** (die drei Zahlen) und Block **Prozess** (nächstes Format, Vorbereitungsstand, offene Beschlussbedarfe, gefährdete Zusagen). Darunter KPIs. Roter KPI ohne zugeordnetes Vorhaben wird markiert «kein Hebel in der Kaskade» mit Aktion «Vorhaben anlegen» oder «Beschluss anfordern».

---

## 10. Microcopy

- Aktionen heissen nach Verben: Beurteilen, Bewerten, Beschliessen, Vereinbaren, Beauftragen, Prüfen, Festhalten, Vorlegen. Nicht «Anzeigen», «Details», «Bearbeiten» als primäre Aktion.
- Phasennamen erscheinen im UI exakt so: Vorbereiten, Beurteilen, Ableiten.
- Leere Zustände sagen, was zu tun ist und bis wann.
- Jede Liste hat Verantwortung und Datum. Ohne Ausnahme.
- Prozesszustände bekommen eigene, zurückhaltende Farben. Rot bleibt Beschlussbedarf und Gefährdet vorbehalten.

---

## 11. Demo-Storyline (Leitfall Strategie-Review, 15 Minuten)

Admin-Schalter **Demo-Szenario laden** setzt `CONFIG.today` und Beispieldaten so, dass die Geschichte funktioniert. Sie ist die Abnahme für dieses Paket.

| Schritt | Was der CEO sieht | Use Case | Was er versteht |
|---|---|---|---|
| 1 | Steuerung: Zyklus-Band, «Strategie-Review in 18 Tagen», Vorbereitung 5 von 9, kritisch: Teilstrategie-Review Markt & Kunden fehlt | Vorbereiten | Das Tool weiss, wo wir im Prozess stehen und was vor dem Review fehlt |
| 2 | Perspektive Markt & Kunden: Teilstrategie-Review starten, Beiträge bewerten, eine Initiative als «wirkt nicht», Vorschlag «Ressource von Netz eskalieren» | UC1 E2 | Die Einheit reviewt ihre eigene Übersetzung der Strategie, bevor die GL urteilt |
| 3 | Zurück GL: Checkliste jetzt vollständig, «Format starten» | Vorbereiten | Beurteilt wird nur, was vorbereitet ist |
| 4 | Schritt Annahmen: eine Annahme auf «widerlegt» setzen, Begründung | UC3 | Gemeinsames Bild wird als Daten hergestellt, nicht als Folie |
| 5 | Schritt Teilstrategie-Reviews würdigen: Vorschlag von Markt & Kunden annehmen | UC1 E1 | Die GL arbeitet mit den Einschätzungen der Einheiten |
| 6 | Schritt Abhängigkeiten: Matrix zeigt Markt braucht Netz, Kapazität Netz überschritten, als Abhängigkeit HF3 zu HF1 erfassen | UC4 | Ein Wochenblocker ist zur strategischen Frage geworden |
| 7 | Schritt Beschlüsse: Vorlage «Priorisierung Netzkapazität» aus den Daten, Beschluss fassen; Vorlage «Budget Speicher» überschreitet Schwelle, wird automatisch Vorlage an VR | UC5 | Beschlüsse haben Vorlage, Kompetenz und Protokoll |
| 8 | Schritt Erwartungen: Text an Einheit Netz, Prüfauftrag an beide Einheiten, Teilstrategie-Phase startet im Kalender | UC6 | Delegation ist Teil des Formats, nicht eine E-Mail danach |
| 9 | Tab Beschlüsse: zwei neue Beschlüsse, eine Vorlage an VR, ein 45 Tage alter offener Beschlussbedarf | UC5 | Das System zeigt, wo Führung Beschlüsse schuldig bleibt |
| 10 | Tab Cockpit: Block Ausrichtung 7 von 9, darunter KPIs | | KPIs sind die Folge der Steuerung |

Maximal zwei Klicks je Übergang.

---

## 12. Technische Hinweise

- `PREP_CHECKS` und `FORMAT_FLOWS` als reine Funktionen über dem State, ohne Seiteneffekte.
- Der Durchführungsmodus rendert die bestehenden Views mit `mode="guided"`, `step`, `useCase`. Keine Duplikation.
- Jeder Schritt in `FORMAT_FLOWS` trägt `phase` und `useCase`; der Schrittführer gruppiert nach `phase`.
- Session-Objekte: `phase`, `completedSteps`, `overrides`, `followUps`. Alles persistieren unter `board10:`.
- Der Demo-Schalter setzt nur Daten.

---

## 13. Abnahmekriterien (zusätzlich zu Briefing v10)

- [ ] Startseite ist Tab Steuerung, ohne KPIs, mit Zonen Zyklus, Vorbereiten, Beschlussbedarf.
- [ ] Jedes der fünf Formate hat einen Durchführungsmodus mit den drei Phasen als sichtbarer Struktur; Beurteilen ist gesperrt, solange kritische Vorbereitungspunkte offen sind (übersteuerbar, protokolliert).
- [ ] Kein Format lässt sich ohne mindestens einen Eintrag im Beschlussregister oder einen Auftrag abschliessen.
- [ ] Teilstrategie-Review existiert als eigene Session je Einheit; seine Vorschläge erscheinen im Strategiereview und erhalten dort einen Status.
- [ ] Der Strategiereview erzeugt Erwartungen je Einheit, die in der Teilstrategie der Einheit sichtbar sind.
- [ ] Beschlüsse haben Vorlage, Kompetenzprüfung und Protokoll; ein Beschluss ausserhalb der Kompetenz wird automatisch zur Vorlage an die zuständige Instanz.
- [ ] Guidance ist ein Feld auf der Initiative, das die Einheit sieht.
- [ ] Alignment-Kaskade zeigt die drei Lückentypen mit schliessender Aktion; die drei Zahlen sind in Ausrichtung und Cockpit identisch.
- [ ] Jede Aktion, jede View und jeder Schritt ist in Code und UI einem Use Case UC1 bis UC6 zugeordnet; nicht zuordenbare GL-Aktionen wurden entfernt oder in die Einheiten-Perspektive verschoben.
- [ ] Demo-Szenario lässt die zehn Schritte der Storyline mit maximal zwei Klicks je Übergang durchlaufen.
- [ ] Keine primäre Aktion heisst «Anzeigen» oder «Details».
