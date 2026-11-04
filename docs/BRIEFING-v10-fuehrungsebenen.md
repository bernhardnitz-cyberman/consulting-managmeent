# Briefing für Claude Code: Führungsboard v10 «Führungsebenen und Abhängigkeiten»

**Auftraggeber:** Bernhard Nitz, transformind GmbH
**Projektordner:** `C:\Users\BernhardNitz\mein-board\`
**Ausgangsbasis:** `src\board-v9-energie.jsx` (Stand nach Briefing v9: Energie-Domäne, fünfstufiger Rhythmus)
**Ziel-Datei:** `src\board-v10-ebenen.jsx` (neue Datei, v9 bleibt unverändert)
**Stand Briefing:** 4. November 2026

---

## 1. Worum es geht

Das Board bildet heute einen Steuerungsrhythmus (Jahr, Halbjahr, Quartal, Monat, Woche) und eine Inhaltskaskade (Handlungsfeld, Initiative, Massnahme, Aktivität) ab. Beides ist auf **ein** Führungsteam ausgelegt: die Geschäftsleitung mit ihren Ressorts.

In mittleren und grösseren Organisationen gibt es aber drei Führungsebenen mit je eigener Steuerungsaufgabe:

| Ebene | Wer | Steuerungsaufgabe | Kaskaden-Objekte |
|---|---|---|---|
| **E1 Gesamtstrategie** | Geschäftsleitung als Gremium (oder ein Strategiekreis) | Richtung, Handlungsfelder, Jahresziele, übergreifende Priorisierung, strategische Abhängigkeiten zwischen Einheiten | Handlungsfeld, Jahresziel |
| **E2 Steuerung je Einheit** | Ressort- oder Segmentleitung mit ihrem Führungsteam | Gesamtstrategie in eine **Teilstrategie** der Einheit übersetzen, Initiativen führen, Kapazität der Einheit steuern, Abhängigkeiten zu anderen Einheiten managen | Teilstrategie, Initiative |
| **E3 Operative Umsetzung** | Teams, Projekt- und Massnahmenverantwortliche | Massnahmen und Aktivitäten liefern, Blocker melden | Massnahme, Aktivität |

Zwei Aufträge:

1. **Führungsebenen einführen.** Das Datenmodell und die Views müssen die drei Ebenen unterscheiden. Die Kaskade bleibt eine, aber jede Ebene hat ihre eigene Sicht, ihre eigenen Formate und ihre eigene Verantwortung.
2. **Abhängigkeiten als eigenes Objekt.** Abhängigkeiten werden heute als Text in Karten geführt oder gar nicht. Sie werden zu einem erstklassigen Objekt mit Typ, Status, Verantwortung und einer **Propagationslogik**: Eine Abhängigkeit wird auf der Ebene identifiziert, auf der sie entsteht, ist aber für die Ebenen darüber und darunter sichtbar und relevant.

Dazu kommen sechs kleinere Erweiterungen (Abschnitt 8), die aus der Anwendung des Boards auf ein grösseres Unternehmen stammen: Kapazität je Einheit, umschaltbare Swimlanes, Gate-Status für Produktinitiativen, Capability-Zuordnung, Nachhaltigkeits-Check und ein Entscheidungsregister.

Weiterhin ein Demonstrations- und Workshop-Prototyp. Keine Echtdaten, kein Backend.

---

## 2. Arbeitsweise (bitte einhalten)

1. **Zuerst lesen, dann planen, dann bauen.** Lies `board-v9-energie.jsx` vollständig. Erstelle ein Inventar (Abschnitt 3) und einen Umsetzungsplan mit Reihenfolge der Arbeitspakete. Zeige mir beides, bevor du Code änderst.
2. **v9 nicht anfassen.** Kopiere v9 nach `board-v10-ebenen.jsx` und arbeite nur dort. `src\App.js` zeigt auf v10.
3. **Git.** Kleine Commits je Arbeitspaket. Vor dem ersten Codeänderung einen Commit mit dem Ist-Zustand.
4. **Neuer Persistenz-Präfix** `board10:`. Beim ersten Start v9-Daten unter `board9e:` einmalig migrieren (siehe Abschnitt 4.5), danach nur noch `board10:` verwenden.
5. **Bei Unklarheit fragen**, besonders bei Entscheidungen, die die Propagationslogik (Abschnitt 5.4) oder das Datenmodell betreffen.
6. **Sprache:** UI auf Deutsch, Schweizer Schreibweise (ss statt ß). Keine Agile-Begriffe (Epic, Story, Sprint). Begriffe: Handlungsfeld, Jahresziel, Teilstrategie, Initiative, Massnahme, Aktivität, Einheit, Format.
7. **Bekannte Fallstricke aus v9 gelten weiter:** kein `ResponsiveContainer`, alle Hooks innerhalb der Komponenten, jede persistierte Variable mit Laden und Speichern, Admin-Einstellungen wirklich verdrahten, Personen- und Einheitenzahl nie hart codieren.

---

## 3. Schritt 0: Inventar des Ist-Zustands v9

Prüfe und berichte kurz:

- Welche Views existieren (erwartet: Jahr, Halbjahr, Quartal, Monat, Woche, Cockpit, Verlauf, Admin)?
- Wie sind Karten modelliert? Welche Felder (erwartet u. a. `id, title, level, hf, goalId, owner, swimlane, col, status`)? Wie ist die Eltern-Kind-Beziehung der Kaskade abgebildet (`parentId`?)?
- Gibt es bereits ein Objekt für Organisationseinheiten, oder sind Einheiten implizit über `PERSONS` (CEO, NE, EP, MK, FD) abgebildet?
- Wie ist Kapazität modelliert (erwartet: je Person, Grenzwerte intern 80 %, Bereich 20 %)?
- Wo stehen Abhängigkeiten heute (Textfeld? gar nicht?)?
- Wie sind Ressort-Updates und das Feld Entscheidungsbedarf modelliert?
- Welche Rollup-Logik existiert (Fortschritt je Initiative, Ziel, HF)?
- Welche Admin-Tabs existieren?

---

## 4. Arbeitspaket A: Führungsebenen und Einheiten

### 4.1 Organisationseinheiten als eigenes Objekt

Heute sind Ressorts über Personen abgebildet. Neu gibt es `UNITS`, getrennt von `PERSONS`. Eine Einheit kann ein GL-Ressort, ein Geschäftssegment oder eine Querschnittsfunktion sein. Personen gehören zu Einheiten.

```js
const UNITS = [
  { id: 'GL',  name: 'Geschäftsleitung',        kind: 'gremium',     level: 1, lead: 'CEO' },
  { id: 'NE',  name: 'Netze & Infrastruktur',   kind: 'ressort',     level: 2, lead: 'NE',  capacityFte: 12 },
  { id: 'EP',  name: 'Energie, Produktion & Handel', kind: 'ressort', level: 2, lead: 'EP', capacityFte: 8 },
  { id: 'MK',  name: 'Markt & Kunden',          kind: 'segment',     level: 2, lead: 'MK',  capacityFte: 10 },
  { id: 'FD',  name: 'Finanzen & Digital',      kind: 'querschnitt', level: 2, lead: 'FD',  capacityFte: 6 },
];
```

`kind` steuert später die Darstellung (Segmente mit Ergebnisverantwortung, Querschnittsfunktionen als Leistungserbringer). `capacityFte` ist die für Initiativen verfügbare Kapazität je Periode, im Admin editierbar. Für die Demo reichen fiktive Werte.

Hinweis: Die GL ist selbst eine Einheit der Ebene 1. So lassen sich gemeinsame Initiativen und CEO-Entscheide sauber einer Einheit zuordnen, ohne Sonderfälle im Code.

### 4.2 Ebene als Attribut jedes Kaskaden-Objekts

Jedes Objekt der Kaskade trägt `tier: 1 | 2 | 3`. Die Zuordnung ist fest:

| Objekt | tier | Verantwortliche Einheit |
|---|---|---|
| Handlungsfeld | 1 | GL |
| Jahresziel | 1 | GL (mit `ownerUnit`, wer den Beitrag führt) |
| Teilstrategie | 2 | genau eine Einheit |
| Initiative | 2 | genau eine federführende Einheit, optional beteiligte Einheiten |
| Massnahme | 3 | eine Einheit, eine verantwortliche Person |
| Aktivität | 3 | eine Person |

`tier` wird aus dem Objekttyp abgeleitet, nicht manuell gesetzt. Es dient der Filterung von Views, Formaten und Abhängigkeiten.

### 4.3 Neues Objekt: Teilstrategie

Die Teilstrategie ist das Scharnier zwischen E1 und E2. Sie beantwortet je Einheit: Was bedeutet die Gesamtstrategie für uns, und welchen Beitrag leisten wir zu welchem Jahresziel?

```js
teilstrategien: [{
  id: 'TS-NE-2027',
  unitId: 'NE',
  year: 2027,
  leitsatz: '',                       // ein Satz: Stossrichtung der Einheit
  contributions: [{                   // Beitrag je Jahresziel
    goalId: 'Z-HF1-1',
    contributionText: '',
    kpiId: null,                      // optionaler Einheiten-KPI
    target: null,
  }],
  ownPriorities: [{ id, text }],      // max. 3 eigene Schwerpunkte der Einheit
  resourcePlan: { fteCommitted: 0, budget: 0 },
  status: 'entwurf' | 'abgestimmt' | 'verabschiedet',
  reviewedAt: null,
}]
```

Regeln:

- Jede Einheit der Ebene 2 hat genau eine Teilstrategie je Jahr.
- Jede Initiative hängt an einer Teilstrategie (`tsId`), nicht mehr direkt am Jahresziel. Der Bezug zum Jahresziel läuft über `contributions`. Das Feld `goalId` auf der Initiative bleibt als abgeleiteter, nur lesbarer Wert bestehen.
- **Vollständigkeitsprüfung:** Ein Jahresziel ohne Beitrag aus mindestens einer Teilstrategie wird in der Jahres-View als «nicht heruntergebrochen» markiert. Eine Teilstrategie ohne Initiative zu einem ihrer Beiträge wird in der Halbjahres-View als «nicht operationalisiert» markiert. Das sind die beiden klassischen Lücken in der Strategieumsetzung, sie müssen sichtbar sein.

### 4.4 Perspektiven-Schalter

Ohne Authentifizierung braucht die Demo einen Schalter in der TopBar: **Perspektive** mit den Werten `Geschäftsleitung`, `Einheit: <Name>` (je Einheit der Ebene 2), `Operativ`.

Die Perspektive filtert, was im Vordergrund steht:

| Perspektive | Sichtbar | Vordergrund |
|---|---|---|
| Geschäftsleitung | alles | Jahr, Halbjahr, Cockpit, Abhängigkeitsmatrix E1 |
| Einheit X | alles von X, dazu alles, was eine Abhängigkeit zu X hat | Teilstrategie X, Quartal und Monat gefiltert auf X, Kapazität X |
| Operativ | Massnahmen und Aktivitäten | Monat, Woche |

Die Perspektive ist keine Berechtigung, nur ein Filter. Im Admin ausschaltbar.

### 4.5 Migration von v9

Beim ersten Start mit leerem `board10:`-Speicher: v9-Daten lesen, Personen den Einheiten gleicher ID zuordnen, bestehende Initiativen an automatisch erzeugte Teilstrategien (Status `entwurf`) der federführenden Einheit hängen, `goalId` in einen `contributions`-Eintrag überführen. Einmalig, mit Konsolenhinweis.

---

## 5. Arbeitspaket B: Abhängigkeiten als eigenes Objekt

### 5.1 Datenmodell

```js
dependencies: [{
  id: 'DEP-0012',
  fromId: 'M-0031',          // das Objekt, das etwas braucht
  toId: 'M-0044',            // das Objekt oder die Einheit, von der es etwas braucht
  toKind: 'item' | 'unit',   // Abhängigkeit zu einem Kaskadenobjekt oder zu einer Einheit als Leistungserbringer
  type: 'liefert' | 'benoetigt_entscheid' | 'benoetigt_ressource' | 'blockiert' | 'wirkt_auf',
  identifiedTier: 3,         // Ebene, auf der die Abhängigkeit erkannt wurde
  identifiedIn: 'weekly',    // Format, in dem sie erkannt wurde
  identifiedAt: '2026-11-04',
  description: '',
  neededBy: '2026-12-15',    // bis wann die Leistung oder der Entscheid vorliegen muss
  status: 'offen' | 'vereinbart' | 'gefaehrdet' | 'erledigt',
  ownerUnit: 'NE',           // Einheit, die liefern oder entscheiden muss
  ownerPerson: null,
  escalatedTo: null,         // 2 oder 1, falls eskaliert
  escalatedAt: null,
  note: '',
}]
```

Die Typen bedeuten:

- `liefert`: A braucht ein Arbeitsergebnis von B.
- `benoetigt_entscheid`: A braucht einen Entscheid, den B (eine Einheit oder die GL) fällen muss.
- `benoetigt_ressource`: A braucht Kapazität von Einheit B. Das ist der häufigste Fall bei Querschnittsfunktionen und bei Einheiten, die für andere Leistungen erbringen (z. B. Netz für Marktprodukte). Fliesst in die Kapazitätssicht (Abschnitt 8.1).
- `blockiert`: A kann nicht weiter, solange B nicht erledigt ist. Harte Abhängigkeit.
- `wirkt_auf`: A beeinflusst das Ergebnis von B, ohne es zu blockieren. Weiche Abhängigkeit, typisch auf E1 zwischen Handlungsfeldern.

### 5.2 Abgeleitete Attribute

Zur Laufzeit berechnen, nicht speichern:

- `crossUnit`: true, wenn `fromId` und `toId` zu verschiedenen Einheiten gehören.
- `crossTier`: true, wenn die Objekte auf verschiedenen Ebenen liegen.
- `effectiveTier`: die höchste betroffene Ebene (siehe 5.4). Steuert, in welchem Format die Abhängigkeit traktandiert wird.
- `atRisk`: true, wenn `neededBy` in weniger als N Tagen liegt (Admin, Default 21) und Status nicht `vereinbart` oder `erledigt`, oder wenn das Zielobjekt den Status «verzögert» hat.

### 5.3 Erfassung

- Auf jeder Karte ein Abschnitt **Abhängigkeiten** mit zwei Listen: «braucht von» und «wird gebraucht von». Letztere ist abgeleitet.
- Erfassen über einen Dialog: Typ, Ziel (Objektsuche oder Einheit), bis wann, Beschreibung. `identifiedTier`, `identifiedIn` und `identifiedAt` werden automatisch aus Kartenebene, aktueller View und Datum gesetzt.
- In jedem Format (Wochenrunde, Monatstreffen, Quartal, Halbjahr, Jahr) ein fester Agendapunkt **Abhängigkeiten** mit zwei Blöcken: «Neu auf dieser Ebene» und «Von anderen Ebenen hereingetragen» (siehe 5.4).

### 5.4 Propagationslogik (Kern dieses Arbeitspakets)

Grundregel: **Eine Abhängigkeit wird dort identifiziert, wo sie entsteht, und dort traktandiert, wo sie entschieden werden kann.**

**Aufwärts (Rollup):**

1. Eine Abhängigkeit auf E3 zwischen zwei Massnahmen derselben Einheit bleibt auf E3. Sie erscheint in der Wochenrunde und im Monatstreffen der Einheit.
2. Eine Abhängigkeit auf E3, die `crossUnit` ist, wird automatisch zu einer **aggregierten Einheiten-Abhängigkeit auf E2** verdichtet: «Einheit MK braucht von Einheit NE: 3 Lieferungen, 1 Ressourcenzusage, nächste Fälligkeit 15.12.». Diese Aggregation erscheint im Monatstreffen beider Einheiten und in der Abhängigkeitsmatrix (5.5). Die Einzelabhängigkeiten bleiben auf E3 sichtbar.
3. Eine Einheiten-Abhängigkeit auf E2 wird zur **strategischen Abhängigkeit auf E1**, wenn eine der folgenden Bedingungen erfüllt ist:
   - sie betrifft ein Jahresziel (das abhängige Objekt hängt über Initiative und Teilstrategie an einem Jahresziel, und der Status ist `gefaehrdet`),
   - sie ist vom Typ `benoetigt_entscheid` mit `toId = GL`,
   - sie ist vom Typ `benoetigt_ressource` und die Summe der Anforderungen an die Zieleinheit übersteigt deren `capacityFte` in der betroffenen Periode,
   - sie wurde manuell eskaliert (`escalatedTo: 1`).
   Strategische Abhängigkeiten erscheinen im Quartals-Workshop und im Halbjahres-Review unter dem Agendapunkt «Übergreifende Prioritäten und Abhängigkeiten».
4. Zeitregel: Eine Abhängigkeit im Status `offen` oder `gefaehrdet`, die länger als N Wochen (Admin, Default 4) auf ihrer Ebene steht, wird automatisch eine Ebene höher sichtbar, mit Markierung «ungelöst seit». Sie wird nicht verschoben, sondern zusätzlich angezeigt.

**Abwärts (Kaskadierung):**

5. Eine auf E1 erfasste Abhängigkeit zwischen zwei Handlungsfeldern oder zwei Einheiten (typisch `wirkt_auf` oder `benoetigt_ressource`, z. B. «HF3 Markt braucht Netzkapazität aus HF1») erzeugt für beide betroffenen Einheiten einen **Prüfauftrag** in deren Teilstrategie: «Strategische Abhängigkeit zu Einheit X: Welche Initiativen und Massnahmen sind betroffen?». Die Einheit verknüpft konkrete Objekte. Solange nichts verknüpft ist, zeigt die Teilstrategie den Prüfauftrag als offen.
6. Eine Abhängigkeit auf E2 zwischen zwei Initiativen wird in den Massnahmen beider Initiativen als Hinweis angezeigt, damit E3 weiss, dass eine Lieferung nach aussen geht.

**Wirkungskette bei Verzögerung:**

7. Wird ein Objekt auf Status «verzögert» gesetzt oder sein Enddatum nach hinten verschoben, werden alle Objekte, die davon über `liefert` oder `blockiert` abhängen, in allen Views mit einem Warnhinweis markiert, rekursiv entlang der Kette. In den Ressort-Updates der betroffenen Einheiten wird automatisch ein Eintrag unter «Risiken» vorgeschlagen (editierbar, nicht automatisch gespeichert).

### 5.5 Views

1. **Abhängigkeitsmatrix (E1 und E2):** Einheiten als Zeilen (brauchen) und Spalten (liefern). Zelle zeigt Anzahl offener Abhängigkeiten, Anzahl gefährdeter, nächste Fälligkeit. Klick öffnet die Liste. Diagonale ausgegraut. Umschaltbar: nur strategische (E1), alle Einheiten-Abhängigkeiten (E2).
2. **Abhängigkeitsliste je Karte** (siehe 5.3).
3. **Wirkungskette:** Aus einer Karte heraus «Was hängt daran?» zeigt die rekursive Kette der Abhängigen als eingerückte Liste mit Einheit, Ebene, Fälligkeit. Kein Graph nötig, eine Baumliste genügt.
4. **Agendapunkt in jedem Format:** siehe 5.3. Das Halbjahres-Review zeigt zusätzlich die Kapazitätskonflikte aus 8.1.

### 5.6 Beispieldaten

Mindestens 10 Abhängigkeiten in der Demo, davon:

- 3 innerhalb einer Einheit auf E3,
- 3 `crossUnit` auf E3, die sich zu 2 Einheiten-Abhängigkeiten auf E2 verdichten,
- 1 `benoetigt_ressource` von MK an NE, die die Kapazität von NE im Q1 übersteigt und damit auf E1 landet,
- 1 `benoetigt_entscheid` an die GL,
- 1 `wirkt_auf` auf E1 zwischen HF2 und HF4, die Prüfaufträge in zwei Teilstrategien erzeugt,
- 1 ungelöste, ältere Abhängigkeit, die die Zeitregel auslöst.

Ein Beispiel soll die typische Spannung zwischen Leistungserbringer und Marktbereich zeigen: Eine Initiative von MK (z. B. Produkt für lokale Elektrizitätsgemeinschaften) braucht Netzanschluss-Kapazität von NE, NE priorisiert nach eigenem Netzausbauplan. Die Demo muss zeigen, wie das vom Wochenblocker (E3) zur Einheiten-Abhängigkeit (E2) zur strategischen Priorisierungsfrage im Halbjahres-Review (E1) wird.

---

## 6. Arbeitspaket C: Formate den Ebenen zuordnen

### 6.1 Zuordnung

Der Rhythmus aus v9 bleibt. Neu ist, welche Ebene ein Format trägt und wer teilnimmt:

| Format | Trägt | Teilnehmende | Kernfrage (ergänzt) | Abhängigkeiten |
|---|---|---|---|---|
| Jahres-Strategiereview | E1 | GL, optional Einheitsleitungen Tag 2 | Stimmt die Richtung? Welche Handlungsfelder bedingen einander? | strategische Abhängigkeiten zwischen HF erfassen (Typ `wirkt_auf`) |
| Halbjahres-Review | E1 | GL, Einheitsleitungen | Ist das Portfolio über alle Einheiten richtig priorisiert und finanziert? | Matrix E1, Kapazitätskonflikte entscheiden, eskalierte Abhängigkeiten |
| Quartals-Workshop | E1 und E2 gemeinsam | GL, Einheitsleitungen | Was steuern wir im nächsten Quartal, und wer liefert wem? | Einheiten-Abhängigkeiten vereinbaren (`status: vereinbart`) |
| Monatstreffen | E2 je Einheit | Einheitsleitung, Massnahmenverantwortliche | Was planen wir diesen Monat, was brauchen wir von anderen? | neue crossUnit-Abhängigkeiten identifizieren, hereingetragene prüfen |
| Wochenrunde | E3 | Teams | Was läuft, was blockiert? | Blocker erfassen, Typ und Ziel zuordnen |

Das Monatstreffen gibt es neu **je Einheit** (Perspektive). Zusätzlich optional ein kurzes GL-Monatstreffen, das nur die aggregierten Ressort-Updates und eskalierten Abhängigkeiten behandelt. Admin-Schalter.

### 6.2 Teilstrategie-Zyklus

- Der Jahres-Strategiereview verabschiedet Handlungsfelder und Jahresziele (E1).
- Danach, innerhalb von 4 bis 6 Wochen, erarbeitet jede Einheit ihre Teilstrategie (Status `entwurf`), stimmt sie mit den anderen Einheiten ab (`abgestimmt`, hier werden die Prüfaufträge aus 5.4 Punkt 5 bearbeitet) und legt sie der GL vor (`verabschiedet`).
- Der Steuerungskalender (v9) zeigt dieses Fenster als «Teilstrategie-Phase» nach dem Strategiereview.
- Das Halbjahres-Review prüft die Teilstrategien gegen den Fortschritt und kann sie anpassen.

### 6.3 Gremien-Konfiguration

Im Admin ein neuer Abschnitt **Formate und Gremien**: Je Format ein frei benennbares Gremium (Default: «Geschäftsleitung» für Jahr und Halbjahr, «GL und Einheitsleitungen» für Quartal, «Einheitsleitung» für Monat, «Team» für Woche). So lässt sich im Workshop zeigen, dass ein bestehendes Gremium (z. B. ein «Strategiekreis» oder ein «Projektboard») einem Format entspricht, statt ein zusätzliches Gremium zu sein. Keine weitere Logik dahinter, nur Beschriftung.

---

## 7. Arbeitspaket D: Ressort-Updates auf Ebenen

Die Ressort-Updates (Highlights, Risiken, Entscheidungsbedarf) bleiben das Format der Einheit an die GL. Ergänzungen:

- Jedes Update gehört zu einer Einheit (`unitId`) und einer Periode.
- **Entscheidungsbedarf** erhält einen Bezug: `itemId` (optional) und `dependencyId` (optional). Ein Entscheidungsbedarf, der aus einer Abhängigkeit vom Typ `benoetigt_entscheid` stammt, wird automatisch vorgeschlagen.
- **Risiken** zeigen die automatisch vorgeschlagenen Einträge aus der Wirkungskette (5.4 Punkt 7) als Vorschlag, die Einheit bestätigt oder verwirft.
- Das Cockpit (GL-Perspektive) zeigt je Einheit zusätzlich zwei Zahlen: offene Abhängigkeiten nach aussen, offene Abhängigkeiten von aussen.

---

## 8. Arbeitspaket E: Sechs Ergänzungen

### 8.1 Kapazität je Einheit

Heute Kapazität je Person. Neu zusätzlich je Einheit und Periode (Monat, Quartal):

- Bedarf: Summe der Kapazitätsanforderungen aus eigenen Massnahmen plus Abhängigkeiten vom Typ `benoetigt_ressource` anderer Einheiten an diese Einheit. Jede Massnahme und jede Ressourcen-Abhängigkeit erhält ein Feld `fteDemand` (Dezimalzahl, Demo-Werte).
- Verfügbar: `capacityFte` der Einheit.
- View **Auslastung Einheiten** (im Halbjahr und Monat): Balken je Einheit und Periode, aufgeteilt in «eigene Massnahmen» und «Leistungen für andere Einheiten». Überlast rot. Klick zeigt die Verursacher.
- Dieser Vergleich ist die Datengrundlage für die Eskalationsregel in 5.4 Punkt 3.

### 8.2 Swimlanes umschaltbar

Die Kanban-Views (Quartal, Monat, Woche) erhalten einen Schalter **Swimlanes nach**: `Entscheidungsmodus` (bisher: gemeinsam, CEO-Entscheid, Bereich), `Einheit`, `Handlungsfeld`. WIP-Limits gelten je Swimlane-Modus getrennt (Admin). Der Standard bleibt Entscheidungsmodus.

### 8.3 Gate-Status für Produktinitiativen

Initiativen erhalten `kind: 'intern' | 'produkt' | 'pruefung'`. Für `produkt` zusätzlich `gate: 'exploration' | 'entwicklung' | 'freigabe' | 'launch' | 'markt'` und `postLaunchKpi: { label, target, actual }`. Für `pruefung` zusätzlich `outcome: 'offen' | 'weiterverfolgen' | 'beenden'`, damit ein Prüffeld sauber enden kann, ohne Produkt zu werden.

In der Halbjahres-View eine Pipeline-Darstellung aller Produktinitiativen nach Gate. Initiativen im Gate `markt` bleiben sichtbar, bis der Post-Launch-KPI zwei Perioden erfasst ist.

### 8.4 Capability-Zuordnung

Neue Stammdaten `CAPABILITIES` (Admin editierbar, Demo: 8 bis 10 Einträge wie «Netzplanung und -ausbau», «Kundendaten und Abrechnung», «Flexibilitätsmanagement», «Produktentwicklung», «Cyber-Resilienz»). Jede Initiative kann 1 bis 3 Capabilities referenzieren, mit Kennzeichnung `builds: true` (Initiative baut die Capability auf) oder `uses: true` (Initiative benötigt sie).

View **Capability-Heatmap** in der Jahres- oder Halbjahres-View: Capabilities als Zeilen, Handlungsfelder als Spalten, Zelle zeigt Anzahl Initiativen, aufbauend versus nutzend. Capabilities, die viele Initiativen nutzen, aber keine aufbaut, werden markiert.

### 8.5 Nachhaltigkeits-Check

Initiativen und Massnahmen erhalten einen Tag `nachhaltigkeit: boolean` plus optional `nachhaltigkeitBezug` (Freitext, z. B. Bezug zu einem Wesentlichkeitsthema). Regel, im Admin ein- und ausschaltbar: Jede Teilstrategie muss mindestens eine Initiative oder Massnahme mit diesem Tag enthalten. Die Jahres- und Halbjahres-View zeigen je Einheit den Erfüllungsstatus. Keine weitere Logik.

### 8.6 Entscheidungsregister

```js
decisions: [{
  id, date, format: 'annual'|'halfyear'|'quarterly'|'monthly'|'weekly',
  tier: 1|2|3, unitId, itemId: null, dependencyId: null,
  text: '', kind: 'entscheid' | 'kenntnisnahme' | 'vertagt',
  owner: '', dueDate: null, status: 'offen' | 'umgesetzt',
}]
```

- Jedes Format hat am Ende den Schritt **Entscheide festhalten**. Einträge aus «Entscheidungsbedarf» der Ressort-Updates werden beim Abschluss des Formats in das Register überführt und erhalten dort `kind`.
- Eine Abhängigkeit vom Typ `benoetigt_entscheid` wird auf `erledigt` gesetzt, wenn ein Entscheid mit ihrer `dependencyId` existiert.
- View **Entscheidungsregister** im Verlauf: filterbar nach Format, Ebene, Einheit, Status. Zeigt auch, welche Entscheide seit mehr als einer Periode offen sind.

---

## 9. Reihenfolge der Umsetzung

1. Inventar und Plan (Schritt 0)
2. A: Einheiten, tier, Teilstrategie, Perspektive, Migration
3. B: Abhängigkeiten, Datenmodell und Erfassung, dann Propagation, dann Views
4. C: Formate und Ebenen, Teilstrategie-Zyklus, Gremien-Konfiguration
5. D: Ressort-Updates
6. E: 8.1 Kapazität, 8.6 Entscheidungsregister, dann 8.2 bis 8.5

Nach A und nach B je ein Zwischenstand mit laufender App.

---

## 10. Nicht im Umfang

- Kein Backend, keine Authentifizierung, keine Mehrbenutzer-Synchronisation. Die Perspektive ist ein Filter, keine Berechtigung.
- Keine Anbindung an Echtdaten.
- Kein Graph-Rendering für Abhängigkeiten (Baumliste und Matrix genügen).
- Keine automatische Terminplanung oder kritischer Pfad.
- Keine Mandantenfähigkeit.

---

## 11. Abnahmekriterien

- [ ] `npm start` läuft ohne Fehler und ohne `no-undef`-Warnungen; v9 läuft unverändert, wenn `App.js` zurückgesetzt wird.
- [ ] Einheiten sind Stammdaten, Personen gehören zu Einheiten, nichts leitet die Einheitenzahl aus `PERSONS` ab.
- [ ] Jede Initiative hängt an einer Teilstrategie; ein Jahresziel ohne Beitrag und eine Teilstrategie ohne Initiative werden sichtbar markiert.
- [ ] Perspektiven-Schalter filtert alle Views nachvollziehbar.
- [ ] Abhängigkeiten lassen sich auf jeder Karte erfassen; `identifiedTier` und `identifiedIn` werden automatisch gesetzt.
- [ ] Die Demo-Abhängigkeit MK an NE durchläuft sichtbar E3, E2 und E1 (Wochenrunde, Monatstreffen, Matrix, Halbjahres-Review).
- [ ] Die Zeitregel macht eine alte offene Abhängigkeit eine Ebene höher sichtbar, mit «ungelöst seit».
- [ ] Eine E1-Abhängigkeit erzeugt Prüfaufträge in beiden betroffenen Teilstrategien.
- [ ] Verzögerung einer Massnahme markiert die Abhängigen rekursiv und schlägt einen Risiko-Eintrag vor.
- [ ] Auslastung je Einheit trennt eigene Massnahmen und Leistungen für andere; Überlast löst die Eskalation nach E1 aus.
- [ ] Jedes Format hat den Agendapunkt Abhängigkeiten mit den Blöcken «neu auf dieser Ebene» und «hereingetragen».
- [ ] Entscheidungsregister füllt sich beim Abschluss eines Formats aus dem Entscheidungsbedarf.
- [ ] Gate-Pipeline, Capability-Heatmap und Nachhaltigkeits-Check sind erreichbar und reagieren auf Admin-Änderungen.
- [ ] Alle neuen Objekte überstehen einen Browser-Reload; v9-Daten wurden einmalig migriert.

---

## 12. Rückmeldung an mich am Ende

1. Was wurde umgesetzt, je Arbeitspaket
2. Wo die Propagationslogik anders umgesetzt wurde als in 5.4 beschrieben, und warum
3. Bekannte Einschränkungen
4. Exakte Startbefehle
