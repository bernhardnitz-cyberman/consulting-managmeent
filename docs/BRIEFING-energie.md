# Briefing für Claude Code: Führungsboard v9 «Energie»

**Auftraggeber:** Bernhard Nitz, transformind GmbH
**Projektordner:** `C:\Users\BernhardNitz\mein-board\`
**Ausgangsbasis:** `src\board-v8-transformind.jsx` (aktueller Stand, Schweizer KMU-Inhalte)
**Ziel-Datei:** `src\board-v9-energie.jsx` (neue Datei, v8 bleibt unverändert)
**Stand Briefing:** 4. November 2026

---

## 1. Worum es geht

Wir haben einen React-Prototyp für ein strategisches Führungsboard. Er verbindet ein Swimlane-Kanban mit WIP-Limits, eine vierstufige Inhaltskaskade, ein Vorstandscockpit mit KPIs und einen Steuerungsrhythmus aus Wochen-, Monats- und Quartalsformaten.

Zwei Aufträge:

1. **Domänenwechsel:** Den Prototyp inhaltlich auf ein Schweizer Energieversorgungsunternehmen (EVU) umstellen. Rollen, Handlungsfelder, KPIs, Beispieldaten und Begriffe.
2. **Rhythmus erweitern:** Zusätzlich zu Woche, Monat und Quartal zwei neue Formate integrieren: ein **Halbjahres-Review** und einen **jährlichen Strategie-Review**.

Es geht um einen Demonstrations- und Workshop-Prototyp. Keine Echtdaten, kein Backend in diesem Schritt.

---

## 2. Arbeitsweise (bitte einhalten)

1. **Zuerst lesen, dann planen, dann bauen.** Lies `board-v8-transformind.jsx` vollständig. Erstelle danach eine kurze Inventarliste (siehe Abschnitt 3) und einen Umsetzungsplan. Zeige mir beides, bevor du Code änderst.
2. **v8 nicht anfassen.** Kopiere v8 nach `board-v9-energie.jsx` und arbeite nur dort.
3. **Sicherung zuerst.** Falls der Ordner kein Git-Repository ist: `git init`, ersten Commit mit dem Ist-Zustand anlegen. Danach in kleinen, sinnvoll benannten Commits arbeiten (je Arbeitspaket mindestens ein Commit).
4. **Bei Unklarheit fragen.** Besonders bei Entscheidungen, die die Datenstruktur verändern.
5. **Sprache:** Alle UI-Texte auf Deutsch, Schweizer Schreibweise (ss statt ß).

---

## 3. Schritt 0: Inventar des Ist-Zustands

Das Briefing wurde auf Basis einer älteren Version (v4) und der Projekthistorie geschrieben. v8 kann davon abweichen. Prüfe deshalb und berichte kurz:

- Welche Views/Tabs existieren (erwartet: Quartal, Monat, Woche, Verlauf, Cockpit, Admin-Modus)?
- Wo sind die Stammdaten definiert (erwartet: Konstanten wie `PERSONS`, `HFS`, `SWIMLANES`, `COLS`, `INIT_CARDS`, `INIT_SCORES`, `INIT_SESSIONS`, KPI-Definitionen, Ressort-Updates)?
- Wie ist die Inhaltskaskade abgebildet (Handlungsfeld → Initiative → Massnahme → Aktivität)?
- Welche Persistenz-Keys werden verwendet (erwartet: Präfix `board5:` o. ä. über `sGet`/`sSet` bzw. localStorage)?
- Welche Chart-Bibliotheken sind im Einsatz (recharts und/oder Chart.js)?
- Wo sind Datumswerte und «heute» hart codiert?
- Welche Agenden (Quartals-Workshop, Monatstreffen, Wochenrunde) sind hart codiert, welche konfigurierbar?

---

## 4. Technische Leitplanken (bekannte Fallstricke)

- **Kein `ResponsiveContainer` von recharts verwenden.** Er hat wiederholt den Fehler `Cannot read properties of null (reading 'useContext')` ausgelöst. Charts immer mit festen Pixelmassen.
- **`src\App.js`** enthält genau eine Zeile: `export { default } from './board-v9-energie.jsx';`
- **Start:** `npm start` in **cmd** (nicht PowerShell), Dev-Server auf `http://localhost:3000`.
- **Neuer Persistenz-Präfix** für v9, z. B. `board9e:`. So kollidieren die Energie-Daten nicht mit den bestehenden v8-Daten im Browser.
- **Alle Hooks** (`useState` etc.) innerhalb der Komponenten deklarieren. In v8 fehlte einmal `const [modal, setModal] = useState(null)`, das hat alle Modals gebrochen.
- **Jede neue Zustandsvariable**, die gespeichert werden soll, braucht Laden *und* Speichern. Ein früherer Bug: Ressort-Edits gingen beim Reload verloren, weil `sSet` fehlte.
- **Admin-Einstellungen müssen wirklich verdrahtet sein.** Ein früherer Bug: WIP-Limits wurden im Admin gespeichert, aber nie im Kanban verwendet.
- Keine neuen schweren Abhängigkeiten ohne Rückfrage.

---

## 5. Arbeitspaket A: Domänenwechsel Energieversorger

### 5.1 Fiktives Beispielunternehmen

Alle Inhalte beziehen sich auf ein **fiktives, anonymisiertes** Unternehmen. Kein realer Firmenname.

- Name: **«Energie Musterregion AG»** (Kurz: EMR)
- Profil: regionales, mehrheitlich öffentlich-rechtlich gehaltenes Schweizer EVU (Gemeinden/Kanton als Eigentümer). Verteilnetzbetreiber, Grundversorger, eigene Produktion (Wasserkraft, PV), Energiedienstleistungen (Wärme, E-Mobilität, Contracting).
- Aufsicht/Rahmen: ElCom als Regulator, Eigentümerstrategie des Gemeinwesens, Verwaltungsrat.

### 5.2 Rollen (Geschäftsleitung)

Vorschlag, im Admin-Modus anpassbar. Kürzel als Avatar-IDs:

| ID | Rolle | Verantwortungsbereich |
|---|---|---|
| CEO | Vorsitz der Geschäftsleitung | Strategie, Eigentümer & VR, Regulierung, Kommunikation, Personal |
| NE | Netze & Infrastruktur | Verteilnetz, Netzplanung, Messwesen/Smart Meter, Versorgungssicherheit |
| EP | Energie, Produktion & Handel | Eigenproduktion, Beschaffung, Portfolio- und Risikomanagement |
| MK | Markt & Kunden | Vertrieb, Grundversorgung, Energiedienstleistungen, Kundenservice |
| FD | Finanzen & Digital | Finanzen, Controlling, ICT, Cyber-Sicherheit, Datenmanagement |

Hinweis: v8 hat 4 Personen. Hier sind es 5. Prüfe alle Stellen, an denen die Personenzahl implizit angenommen wird (z. B. Score-Durchschnitt «/4», Grid-Layouts, Kapazitäts-Tabellen, Qualitätscheck-Matrix). Personenzahl muss überall aus `PERSONS.length` abgeleitet werden.

### 5.3 Swimlanes

Logik bleibt gleich, nur Begriffe anpassen:

- **Gemeinsame Themen** (Gesamt-GL, gemeinsame Entscheidung)
- **CEO-Entscheidungen** (ersetzt «VV-Entscheidungen»; Endentscheid beim Vorsitz)
- **Bereichsthemen** (Fachverantwortung, GL informiert)

Kapazitätskategorien und Grenzwerte (intern max. 80 %, Bereichsthemen max. 20 %) unverändert übernehmen.

### 5.4 Handlungsfelder (Jahresebene der Kaskade)

| ID | Handlungsfeld | Inhaltliche Stossrichtung |
|---|---|---|
| HF1 | Versorgungssicherheit & Netz | Netzausbau für dezentrale Einspeisung, Resilienz, Winterversorgung, Smart-Meter-Rollout |
| HF2 | Dekarbonisierung & Produktion | Ausbau erneuerbare Eigenproduktion, Speicher, Wärmeverbünde |
| HF3 | Markt & Kunden | Vorbereitung auf mögliche Marktöffnung, Produkte, lokale Elektrizitätsgemeinschaften (LEG), Kundenbindung |
| HF4 | Regulierung & Effizienz | Umsetzung Stromversorgungsgesetz/Mantelerlass: Effizienzziele, Grundversorgung, Tarife, Kosteneffizienz |
| HF5 | Digitalisierung, Cyber & Organisation | Daten und Prozesse, Cyber-Resilienz kritischer Infrastruktur, Fachkräfte und Führung |

### 5.5 KPIs für das Cockpit

Alle Werte sind **fiktive Platzhalter für die Demo**. Ziel- und Schwellenwerte im Admin-Modus editierbar. Je KPI: Bezeichnung, Einheit, Ist, Ziel, Richtung (höher/tiefer ist besser), Ampelschwellen, 6-Monats-Trend.

| KPI | Einheit | Richtung | Ressort |
|---|---|---|---|
| SAIDI (mittlere Unterbruchsdauer je Kunde) | Min./Jahr | tiefer | NE |
| SAIFI (mittlere Unterbruchshäufigkeit) | Anzahl/Jahr | tiefer | NE |
| Netzinvestitionen vs. Plan | % | Zielkorridor | NE |
| Smart-Meter-Rollout | % der Messpunkte | höher | NE |
| Anteil erneuerbare Eigenproduktion | % | höher | EP |
| Zubau erneuerbare Leistung YTD | MW | höher | EP |
| Beschaffung Grundversorgung abgesichert (Folgejahr) | % | höher | EP |
| Erreichung Effizienzziel | % vom Jahresziel | höher | MK |
| Kundenzufriedenheit | Index/NPS | höher | MK |
| EBIT-Marge | % | höher | FD |
| Eigenkapitalquote | % | höher | FD |
| Kritische Cyber-Vorfälle | Anzahl | tiefer | FD |
| Offene Fachstellen > 90 Tage | Anzahl | tiefer | CEO |

Bitte im Code an einer Stelle als Konfigurationsobjekt definieren, nicht verteilt.

### 5.6 Ressort-Updates

Format unverändert (Highlights / Risiken / Entscheidungsbedarf), Beispieltexte energiebezogen und fiktiv, z. B. Netzausbau-Engpass bei PV-Anschlussgesuchen, Absicherung Beschaffung Folgejahr, Umsetzung Effizienzmassnahmen, Cyber-Übung.

### 5.7 Beispielkarten

Ca. 12 bis 15 Karten, verteilt über alle Spalten, Swimlanes, Handlungsfelder und Personen. Mit Kaskaden-Bezug (Initiative → Massnahme → Aktivität). Beispiele:

- Initiative «Netzentwicklungsplan 2030 aktualisieren» (HF1, NE, gemeinsam)
- Massnahme «PV-Anschlussgesuche: Bearbeitungsprozess vereinfachen» (HF1, NE, Bereich)
- Initiative «Produkt für lokale Elektrizitätsgemeinschaften entwickeln» (HF3, MK, gemeinsam)
- Massnahme «Effizienzmassnahmen-Portfolio für Effizienzziel aufbauen» (HF4, MK)
- Massnahme «Eigentümergespräch Eigentümerstrategie vorbereiten» (HF4, CEO-Entscheid)
- Massnahme «Cyber-Krisenübung mit Netzleitstelle» (HF5, FD)
- Initiative «Szenarien Marktöffnung: Auswirkungen auf Grundversorgung» (HF3, gemeinsam)

### 5.8 Datum zentralisieren

Alle hart codierten Daten durch eine zentrale Konfiguration ersetzen:

```js
const CONFIG = {
  today: '2026-11-04',          // für Demo fixierbar, sonst new Date()
  fiscalYearStart: '01-01',
  orgName: 'Energie Musterregion AG',
  orgShort: 'EMR',
  boardTitle: 'Geschäftsleitung · Strategisches Führungsboard',
};
```

Kalenderwoche, Quartal, Halbjahr und Monat aus `CONFIG.today` ableiten. Beispieldaten relativ dazu erzeugen, damit die Demo nicht veraltet.

---

## 6. Arbeitspaket B: Steuerungsrhythmus erweitern

### 6.1 Zielbild: fünf Ebenen

| Format | Frequenz | Dauer (Vorschlag) | Kernfrage | Kaskaden-Ebene |
|---|---|---|---|---|
| **Jahres-Strategiereview** | 1× jährlich | 2 Tage (Klausur) | Stimmt unsere Richtung noch? | Handlungsfelder, Jahresziele, Leitgedanke |
| **Halbjahres-Review** | 2× jährlich | 1 Tag | Ist unser Portfolio richtig priorisiert und finanziert? | Initiativen-Portfolio, Ressourcen |
| **Quartals-Workshop** | 4× jährlich | 1 bis 2 Tage | Was steuern wir im nächsten Quartal? | Initiativen → Massnahmen |
| **Monatstreffen** | monatlich | ½ bis 1 Tag | Was planen wir diesen Monat? | Massnahmen, Kapazität |
| **Wochenrunde** | wöchentlich | 2 Stunden | Was läuft, was blockiert? | Aktivitäten |

### 6.2 Wichtige Designentscheidung: Ersetzen statt Stapeln

Ohne Regel entstehen im gleichen Monat drei grosse Formate. Das erzeugt Termininflation. Deshalb:

- Der **Jahres-Strategiereview ersetzt** den Quartals-Workshop in seinem Quartal und enthält dessen Planungsteil.
- Ein **Halbjahres-Review ersetzt** den Quartals-Workshop in seinem Quartal und enthält dessen Planungsteil.
- Ergebnis pro Jahr: 1 Strategiereview + 1 Halbjahres-Review + 2 reine Quartals-Workshops (statt 1 + 2 + 4).

Das zweite Halbjahres-Review fällt damit mit dem Strategiereview zusammen. Bitte so umsetzen und im Admin-Modus konfigurierbar machen (Schalter «Formate ersetzen Quartals-Workshop: ja/nein»). Falls dir im Code ein Grund begegnet, der dagegen spricht, melde dich.

### 6.3 Empfohlene Lage im Jahr (EVU-spezifisch, konfigurierbar)

Begründung: Bei Schweizer Grundversorgern sind die Tarife für das Folgejahr bis Ende August zu publizieren, und der Budgetprozess läuft im Herbst. Der Strategiereview soll vor dem Budget liegen, damit Strategie das Budget steuert und nicht umgekehrt.

| Quartal | Format | Zeitpunkt (Vorschlag) |
|---|---|---|
| Q1 | Halbjahres-Review | März (Jahresabschluss liegt vor) |
| Q2 | Quartals-Workshop | Juni |
| Q3 | Jahres-Strategiereview | September (nach Tarifpublikation, vor Budget) |
| Q4 | Quartals-Workshop | Dezember |

### 6.4 Inhalte der neuen Formate

**Jahres-Strategiereview (2 Tage)**

Tag 1, Rückblick und Umfeld:
- Check-in
- Jahresbilanz je Handlungsfeld (Zielerreichung, Ampel, Score-Trend über 4 Quartale)
- Umfeldanalyse: Regulierung, Markt, Technologie, Eigentümererwartungen (strukturierte Eingabefelder)
- Strategische Annahmen prüfen: Welche Annahmen gelten noch? (Liste mit Status gültig / wackelt / widerlegt)
- Ziel-Abfrage zum Leitgedanken (1 bis 10)

Tag 2, Richtung und Commitment:
- Handlungsfelder bestätigen, anpassen, neu setzen oder beenden
- Jahresziele je Handlungsfeld (max. 3 je HF, messbar, mit KPI-Bezug)
- Neuer Leitgedanke für das Jahr
- Initiativen-Portfolio grob priorisieren (Wirkung vs. Machbarkeit)
- Planung des folgenden Quartals (übernommen aus dem Quartals-Workshop)
- Übergabe an Budgetprozess: Liste der strategisch begründeten Budgetanträge
- Check-out-Score

**Halbjahres-Review (1 Tag)**

- Check-in
- Portfolio-Review aller Initiativen: weiterführen / beschleunigen / pausieren / stoppen (Entscheid je Initiative dokumentieren)
- Ressourcen-Abgleich: Kapazität und Budget gegen Portfolio
- KPI-Halbjahresbilanz gegen Jahresziele
- Vorbereitung Bericht an Verwaltungsrat / Eigentümer (Kurzfassung, aus den Daten generiert)
- Zusammenarbeit der GL reflektieren
- Planung des folgenden Quartals (übernommen aus dem Quartals-Workshop)
- Check-out-Score

### 6.5 Datenmodell (Ergänzungen)

Bitte rückwärtskompatibel erweitern. Vorschlag:

```js
// Session-Typen erweitern
type: 'weekly' | 'monthly' | 'quarterly' | 'halfyear' | 'annual'

// Neu: Jahresstrategie
annualStrategy: {
  year: 2027,
  leitgedanke: '',
  assumptions: [{ id, text, status: 'gueltig'|'wackelt'|'widerlegt', note }],
  environment: { regulierung:'', markt:'', technologie:'', eigentuemer:'' },
  goals: [{ id, hf, text, kpiId, target, status }],
  budgetRequests: [{ id, hf, title, amount, rationale }],
}

// Neu: Halbjahres-Review
halfYearReviews: [{
  id, period: 'H1 2027', date,
  portfolioDecisions: [{ initiativeId, decision: 'weiter'|'beschleunigen'|'pausieren'|'stoppen', rationale }],
  resourceNotes: '',
  boardReportDraft: '',
}]

// Neu: Formatkalender
cadence: {
  replaceQuarterly: true,
  slots: [
    { quarter: 'Q1', type: 'halfyear', month: 3 },
    { quarter: 'Q2', type: 'quarterly', month: 6 },
    { quarter: 'Q3', type: 'annual',    month: 9 },
    { quarter: 'Q4', type: 'quarterly', month: 12 },
  ],
}
```

Alle neuen Objekte mit Laden und Speichern unter dem Präfix `board9e:`.

### 6.6 UI-Änderungen

1. **TopBar:** Tabs in Reihenfolge der Flughöhe: `Jahr` · `Halbjahr` · `Quartal` · `Monat` · `Woche` · `Cockpit` · `Verlauf`. Jeder Tab zeigt im Untertitel den aktuellen Bezug (z. B. «2027», «H1», «Q4», «November», «KW 45»).
2. **Neue View «Jahr»:** Jahresstrategie mit Leitgedanke, Handlungsfeldern, Jahreszielen, Annahmen-Liste, Agenda des Strategiereviews.
3. **Neue View «Halbjahr»:** Portfolio-Tabelle aller Initiativen mit Entscheidungsspalte, Ressourcen-Abgleich, Berichtsentwurf (Button «Berichtsentwurf erzeugen» füllt ein Textfeld aus den aktuellen Daten).
4. **Neuer Steuerungskalender:** Eine Jahres-Zeitleiste (12 Monate), die alle Formate visuell zeigt: Strategiereview, Halbjahres-Review, Quartals-Workshops, Monatstreffen. Wochenrunden nur als Hinweis. Klick auf ein Format öffnet die zugehörige View. Platzierung: oben in der View «Jahr» oder als eigener Bereich, schlage etwas vor.
5. **Quartals-View:** Zeigt an, wenn das aktuelle Quartal durch ein Halbjahres- oder Strategieformat ersetzt wird, mit Link dorthin.
6. **Session-Modal und Verlauf:** neue Typen `halfyear` und `annual` mit eigener Farbe und Filter im Verlauf.
7. **Score-Entwicklung:** Jahres- und Halbjahreswerte im Chart unterscheidbar markieren.
8. **Admin-Modus:** neuer Tab «Rhythmus» (Lage der Formate, Ersetzen-Schalter, Agenda-Titel). Neuer Tab oder Abschnitt «Organisation» (Rollen, Handlungsfelder, KPIs inkl. Schwellen).

### 6.7 Kaskaden-Logik zwischen den Ebenen

- Jahresziele hängen an Handlungsfeldern.
- Initiativen hängen an Jahreszielen (neues optionales Feld `goalId`).
- Halbjahres-Entscheide wirken auf Initiativen: «pausieren» und «stoppen» setzen einen sichtbaren Status auf der Karte und blenden sie im Monats-Kanban aus (mit Filter wieder einblendbar).
- Fortschritts-Rollup: Anteil abgeschlossener Massnahmen je Initiative, je Jahresziel und je Handlungsfeld anzeigen. Ersetzt die bisher hart codierten Fortschrittsbalken.

---

## 7. Nicht im Umfang

- Kein Backend, keine Authentifizierung, keine Mehrbenutzer-Synchronisation (separates Vorhaben).
- Keine Anbindung an Echtdaten oder Vorsysteme.
- Kein Mobile-Redesign.
- Keine Mandantenfähigkeit.

---

## 8. Abnahmekriterien

- [ ] `npm start` läuft ohne Fehler und ohne ESLint-Warnungen zu `no-undef`.
- [ ] v8 läuft unverändert weiter, wenn `App.js` auf v8 zurückgesetzt wird.
- [ ] Keine LKH-, Versicherungs- oder KMU-Begriffe mehr in v9 (Suche nach «VV», «Versicherung», «LKH», «Combined Ratio», «Schaden» ergibt nichts Unbeabsichtigtes).
- [ ] 5 Personen funktionieren in allen Views, Modals, Kapazitäts- und Qualitätscheck-Tabellen.
- [ ] Alle sieben Tabs erreichbar, Steuerungskalender zeigt das Jahr korrekt.
- [ ] Ersetzen-Regel greift: Im Quartal mit Halbjahres- oder Strategieformat zeigt die Quartals-View den Hinweis.
- [ ] Neue Daten (Jahresstrategie, Halbjahres-Reviews, Rhythmus-Einstellungen) überstehen einen Browser-Reload.
- [ ] Admin-Änderungen an Rollen, HF, KPIs und Rhythmus wirken sich sichtbar aus.
- [ ] Kein `ResponsiveContainer` im Code.
- [ ] Datum ist zentral konfiguriert, keine hart codierten Jahreszahlen in Beispieldaten.

---

## 9. Rückmeldung an mich am Ende

Kurz und konkret:

1. Was wurde umgesetzt (je Arbeitspaket)
2. Was weicht vom Briefing ab und warum
3. Bekannte Einschränkungen oder offene Punkte
4. Exakte Befehle zum Starten (App.js-Zeile, `npm start`)

---

## Anhang: Fachlicher Kontext Energie (Stand Ende 2026, vor Verwendung in Kundenmaterial verifizieren)

- Das Bundesgesetz über eine sichere Stromversorgung mit erneuerbaren Energien («Mantelerlass») ist seit 2025 schrittweise in Kraft. Relevant für EVU unter anderem: Effizienzziele für Stromlieferanten (mit handelbaren Nachweisen), Regeln zur Grundversorgung (u. a. Mindestanteil inländischer erneuerbarer Energie), schweizweit harmonisierte Rückliefervergütung, lokale Elektrizitätsgemeinschaften (LEG).
- Das Stromabkommen Schweiz–EU sieht eine Marktöffnung für Haushalte und KMU mit Wahlfreiheit und Rückkehrrecht in die regulierte Grundversorgung vor. Parlamentarische Beratung und mögliche Volksabstimmung stehen aus. Im Prototyp daher als **Szenario** behandeln, nicht als Tatsache.
- Smart-Meter-Rollout: gesetzliche Zielquote für Ende 2027 vor Verwendung prüfen.
- KPI-Werte im Prototyp sind ausnahmslos fiktiv.
