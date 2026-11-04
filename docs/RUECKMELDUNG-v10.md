# Rückmeldung v10 «Führungsebenen und Abhängigkeiten» (Briefing Abschnitt 12)

Stand 4. November 2026 · Branch `claude/v10-ebenen` · `src/App.jsx` zeigt auf v10.
Entscheide und eigene Festlegungen: `docs/PLAN-v10.md`.

## 1. Was umgesetzt wurde

**A Führungsebenen und Einheiten**
- `UNITS` als Stammdaten: GL (Ebene 1) sowie NE, EP, MK und FD (Ebene 2) mit Art und FTE-Kapazität. Alles ist im Admin editierbar.
- Personen gehören zu Einheiten. Je Einheit gibt es zwei fiktive Teammitglieder. Qualitätscheck und Ziel-Abfrage bleiben bei den GL-Mitgliedern.
- Die Ebene (`tier`) wird aus dem Objekttyp abgeleitet.
- Jahresziele haben eine führende Einheit (`ownerUnit`).
- Teilstrategien je Einheit:
  - Inhalt: Leitsatz, Beiträge zu Jahreszielen, maximal drei eigene Schwerpunkte, Ressourcenplan, Status.
  - Initiativen haben `tsId` und wählen einen Beitrag ihrer Teilstrategie.
- Lücken werden markiert:
  - «nicht heruntergebrochen» in Jahr › Überblick und Jahr › Teilstrategien,
  - «nicht operationalisiert» in Halbjahr › Teilstrategien und in der Ansicht «Einheit».
- Neue Ansicht **Einheit**: Teilstrategie, Prüfaufträge, Auslastung, Abhängigkeiten nach aussen und von aussen.
- Perspektiven-Schalter in der Kopfzeile (Geschäftsleitung, Einheit X, Operativ):
  - Er filtert Quartal, Monat, Woche, Jahr, Halbjahr, Cockpit und Verlauf und hebt die Tabs im Vordergrund hervor.
  - Er ist im Admin ausschaltbar.
- Migration aus v9 läuft einmalig, mit Konsolenhinweis und Hinweisleiste im Cockpit.

**B Abhängigkeiten**
- Datenmodell nach 5.1. Die abgeleiteten Attribute (`crossUnit`, `crossTier`, `effectiveTier`, `atRisk`) werden zur Laufzeit berechnet und nicht gespeichert.
- Abschnitt «Abhängigkeiten» auf jeder Massnahme und Initiative:
  - «braucht von» und «wird gebraucht von»,
  - Hinweis auf Einheiten-Abhängigkeiten der Initiative,
  - Wirkungskette «Was hängt daran?» als Baumliste.
- Erfassungsdialog mit Typ, Ziel (Objekt mit Suche oder Einheit), Termin, Beschreibung und FTE-Bedarf. `identifiedTier`, `identifiedIn` und `identifiedAt` werden automatisch gesetzt.
- Propagation:
  - E3 bleibt E3 innerhalb einer Einheit.
  - Bei Massnahmen verschiedener Einheiten wird die Abhängigkeit zu E2 verdichtet («Einheit MK braucht von Einheit NE: 2 Lieferungen, 1 Ressourcenzusage …»).
  - Eskalation nach E1 bei vier Bedingungen: Jahresziel gefährdet, Entscheid der GL, Kapazitätsüberschreitung, manuelle Eskalation.
  - Zeitregel: «ungelöst seit …» wird eine Ebene höher angezeigt.
  - Prüfaufträge in den Teilstrategien.
  - Hinweise auf Massnahmen bei Initiativen-Abhängigkeiten.
  - Verzögerungskette rekursiv, mit Risiko-Vorschlag.
- Ansicht **Abhängigkeiten**: Matrix E1/E2, Auslastung der Einheiten, gefilterte Gesamtliste. Die Matrix gibt es zusätzlich in Jahr, Halbjahr und im GL-Monatstreffen.
- 11 Demo-Abhängigkeiten nach 5.6. Der Fall MK an NE lässt sich so verfolgen:
  - Blocker in der Wochenrunde,
  - Einheiten-Abhängigkeit im Monatstreffen,
  - Zelle in der Matrix E1,
  - Kapazitätsfrage im Halbjahres-Review.

**C Formate und Ebenen**
- Jedes Format trägt eine Ebene, hat ein Gremium und eine ergänzte Kernfrage.
- Neuer Admin-Abschnitt «Formate und Gremien» (nur Beschriftung).
- In allen fünf Formaten gibt es den Agendapunkt Abhängigkeiten mit «neu auf dieser Ebene» und «hereingetragen». Im Halbjahres-Review kommen die Kapazitätskonflikte dazu, im Quartals-Workshop die Schaltfläche «vereinbaren».
- «Teilstrategie-Phase» im Steuerungskalender (Monat nach dem Strategiereview).
- Monatstreffen je Einheit über die Perspektive. Optionales GL-Monatstreffen (Admin-Schalter).

**D Ressort-Updates**
- Je Einheit und Periode. Der Entscheidungsbedarf ist eine Liste mit Bezug zu Objekt und Abhängigkeit.
- Vorschläge aus Abhängigkeiten vom Typ «benötigt Entscheid» und Risiko-Vorschläge aus der Wirkungskette. Beide werden bestätigt oder verworfen und nicht automatisch gespeichert.
- Cockpit: je Einheit offene Abhängigkeiten nach aussen und von aussen.

**E Ergänzungen**
- 8.1 Auslastung je Einheit und Quartal oder Monat, aufgeteilt in eigene Massnahmen und Leistungen für andere. Klick zeigt die Verursacher. Überlast löst die Eskalation nach E1 aus.
- 8.6 Entscheidungsregister im Verlauf, filterbar. Schritt «Entscheide festhalten» am Ende jedes Formats. Ein Entscheid mit `dependencyId` setzt die Abhängigkeit auf erledigt.
- 8.2 Swimlanes nach Entscheidungsmodus, Einheit oder Handlungsfeld, mit WIP-Limits je Modus.
- 8.3 Art der Initiative (intern, Produkt, Prüffeld), Gate, Post-Launch-KPI, Ergebnis des Prüffelds. Produkt-Pipeline im Halbjahr.
- 8.4 Capabilities: Stammdaten im Admin, 1–3 je Initiative, Heatmap im Halbjahr mit Markierung «viele nutzen, keine baut».
- 8.5 Nachhaltigkeits-Tag auf Initiativen und Massnahmen. Erfüllungsstatus je Teilstrategie, Regel im Admin schaltbar.

## 2. Wo die Propagationslogik von 5.4 abweicht und warum

| Punkt | Umsetzung | Grund |
|---|---|---|
| Verdichtung E3 → E2 | Gilt für **jede** Abhängigkeit zwischen Einheiten, nicht nur zwischen zwei Massnahmen. Eine Abhängigkeit an eine Einheit als Leistungserbringerin liegt sofort auf E2. | Eine Massnahme, die Kapazität einer anderen Einheit braucht, ist inhaltlich eine Einheiten-Abhängigkeit. |
| Bedingung 3a «betrifft ein Jahresziel» | Das abhängige Objekt hängt über Initiative und Teilstrategie an einem Jahresziel **und** die Abhängigkeit hat den Status «gefährdet». | Wörtlich nach Briefing. Ohne Status wäre fast jede Abhängigkeit strategisch. |
| Bedingung 3c Kapazität | Periode = Quartal (im Admin auf Monat umstellbar) der Fälligkeit `neededBy`. Massnahmen belasten die Periode ihres `dueDate`. | Massnahmen hatten in v9 kein Datum. Eine Verteilung über die Laufzeit wäre genauer, für die Demo aber unnötig komplex. |
| Zeitregel | Gemessen ab `identifiedAt` bzw. ab `escalatedAt` nach einer Eskalation. | So zählt die Frist auf der neuen Ebene neu. |
| Sichtbarkeit | Eine Abhängigkeit ist auf ihrer effektiven Ebene **und allen Ebenen darunter** sichtbar. Eine E1-Abhängigkeit erscheint also auch in Monatstreffen und Wochenrunde unter «hereingetragen». | Entspricht «Einzelabhängigkeiten bleiben auf E3 sichtbar». Damit weiss E3, dass ein Thema oben liegt. |
| Prüfaufträge (Punkt 5) | Gehen an **alle** Einheiten, deren Teilstrategie einen Beitrag zu einem Jahresziel der beteiligten Handlungsfelder leistet. | Von dir so entschieden. Im Demo-Fall HF2 → HF4 sind das EP und MK. |
| «Verzögert» | Schalter auf Massnahme und Initiative **oder** `dueDate` später als der erste geplante Termin (`baselineDue`). | Das Briefing setzt einen Status «verzögert» voraus, den es in v9 nicht gab. |
| Erledigung durch Entscheid | Wird beim Übernehmen ins Register gesetzt, nur für die Art «Entscheid» (nicht «Kenntnisnahme» oder «vertagt»). | Eine Kenntnisnahme erledigt keinen Entscheidungsbedarf. |

## 3. Bekannte Einschränkungen

- **Initiativen der GL:** Die GL hat eine eigene Teilstrategie «gemeinsame Initiativen». Ohne sie würden CEO-Initiativen die Regel «jede Initiative hängt an einer Teilstrategie» verletzen.
- **Swimlane-Schalter nur im Monats-Kanban:** Quartal (Kaskade) und Woche (Aktivitäten je Person) haben kein Kanban, in das man umschalten könnte.
- **Perspektive Operativ:** Sie filtert keine Objekte weg, sondern stellt Monat und Woche in den Vordergrund. Massnahmen und Aktivitäten sind dort ohnehin der Inhalt.
- **Migration:** v9 kennt keine Abhängigkeiten. Übernommen werden nur Demo-Abhängigkeiten, deren Objekte in den v9-Daten existieren. Für die vollständige v10-Demo: Admin › Demo › «Demo zurücksetzen».
  - **Wichtig für Vercel:** Wer v9 im selben Browser genutzt hat, sieht zuerst die migrierten Daten.
- **Stammdaten im Code:** Einheiten, Personen und HF werden zur Laufzeit in Modul-Listen geschrieben (wie in v9). Die neuen v10-Bausteine nutzen einen React-Context. Vor einem Backend sollte alles auf Context umgestellt werden.
- **Dateigrösse:** Die Hauptdatei wächst auf rund 1600 Zeilen, zusätzlich `src/v10/LevelViews.jsx` mit rund 750 Zeilen. Für einen Prototyp vertretbar, für die Weiterentwicklung siehe die frühere Empfehlung (TypeScript, neues Projekt).
- **Perspektive je Gerät:** Sie wird im Browser gespeichert (keine Mehrbenutzer-Sicht).

## 4. Prüfungen

- `npm run lint`: keine Fehler, keine Warnungen.
- `npm test`: 39 Tests grün (13 neue zu Propagation, Lücken, Nachhaltigkeit, Wirkungskette, Migration).
- Browser-Durchlauf (Playwright, lokal, 35 Prüfungen), ohne Konsolenfehler:
  - der Fall MK an NE auf E3, E2 und E1, Zeitregel und Prüfaufträge,
  - beide Lücken, Erfassung auf der Karte mit automatischer Ebene und Format,
  - Reload, Wirkungskette mit Risiko-Vorschlag,
  - Entscheid mit Übernahme ins Register, worauf die Abhängigkeit erledigt ist,
  - Perspektivenfilter, Swimlanes nach Einheit, Admin-Regeln für Nachhaltigkeit und Capability-Schwelle,
  - Gate-Pipeline, Migration einmalig, nur `board10:`-Schlüssel.
- v8 und v9 sind unverändert. v9 läuft mit `App.jsx` auf v9; alle sieben Tabs habe ich ohne Fehler geprüft.

## 5. Starten

`src/App.jsx`:

```
export { default } from './board-v10-ebenen.jsx';
```

In cmd im Projektordner:

```
git pull
npm install
npm start
```

http://localhost:3000 · Zurück zu v9: Zeile in `App.jsx` auf `./board-v9-energie.jsx` ändern.
