# v10 «Führungsebenen und Abhängigkeiten»: Inventar und Plan

Grundlage: `docs/BRIEFING-v10-fuehrungsebenen.md` (die zwei hochgeladenen Fassungen sind byte-identisch).

## 1. Inventar v9 (Briefing Abschnitt 3)

| Frage | Befund v9 |
|---|---|
| Views | Jahr, Halbjahr, Quartal, Monat, Woche, Cockpit, Verlauf; Admin als Dialog. |
| Karten (Massnahmen) | `id, title, desc, hf, initiativeId, owner, prio, swimlane, col, effort, aktivitaeten[], qChecks, retro, log, created, completed`. **Kein** `level`, `status`, `parentId`, `dueDate`. |
| Kaskade | HF → Jahresziel (`annualStrategy.goals[].hf`) → Initiative (`hf`, `goalId`) → Massnahme (`initiativeId`, zusätzlich `hf`) → Aktivität (eingebettet in `aktivitaeten`). Keine generische Eltern-Kind-Beziehung. |
| Einheiten | Keine. Implizit über `PERSONS` (CEO, NE, EP, MK, FD); Ressort-Updates hängen an Personen-IDs. |
| Kapazität | Je Person und Monat in Arbeitstagen, aufgeteilt in intern ≤ 80 %, Bereich ≤ 20 %, gemeinsam ≤ 80 %, CEO-Entscheide. |
| Abhängigkeiten | Nicht modelliert. Nur als Agendapunkt «Abhängigkeiten & Abstimmungen» und Freitext. |
| Ressort-Updates | Objekt je Person: `status, highlights, risiken, entscheid` (ein Text), `entscheidUrgent`. Ohne Periode. |
| Rollup | `rollup.js`: Anteil abgeschlossener Massnahmen je Initiative, Jahresziel, HF (gestoppte ausgenommen). |
| Admin-Tabs | Rhythmus, Organisation, KPIs, WIP-Limits, Score, Demo. |
| Status «verzögert» | Existiert nicht; Massnahmen haben kein Enddatum. |

## 2. Entscheide (mit Bernhard geklärt am 4.11.2026)

1. **Personen:** Je Einheit 1–2 fiktive Teammitglieder. Qualitätscheck und Ziel-Abfrage bleiben bei den GL-Mitgliedern (`gl: true`).
2. **Betroffene Einheiten einer E1-Abhängigkeit zwischen Handlungsfeldern:** alle Einheiten, deren Teilstrategie einen Beitrag zu einem Jahresziel des HF leistet.
3. **Initiative ↔ Jahresziel:** Initiative hat `tsId` und wählt einen Beitrag dieser Teilstrategie (`goalId` nur aus deren Beiträgen wählbar).
4. **Lieferung:** durchbauen auf `claude/v10-ebenen`, Commit je Paket, `main` erst nach Abschluss.

## 3. Eigene Festlegungen (nicht im Briefing geregelt)

- **Teilstrategie der GL:** Initiativen der GL (gemeinsame Initiativen, CEO-Themen) brauchen ebenfalls eine Teilstrategie, sonst verletzen sie die Regel «jede Initiative hängt an einer Teilstrategie». Die GL erhält deshalb eine Teilstrategie «gemeinsame Initiativen». Die Regel «genau eine je Einheit der Ebene 2» bleibt.
- **Massnahmen erhalten** `unitId`, `dueDate`, `baselineDue`, `verzoegert`, `fteDemand`, `nachhaltigkeit`. «Verzögert» = Schalter gesetzt oder `dueDate` später als `baselineDue`. Initiativen analog mit `verzoegert`.
- **Periode der Einheiten-Kapazität:** Eine Massnahme belastet das Quartal (bzw. den Monat) ihres `dueDate`, eine Ressourcen-Abhängigkeit das ihres `neededBy`.
- **Effektive Ebene:** E3, wenn beide Seiten Massnahmen derselben Einheit sind; E1, wenn eine Seite Handlungsfeld, Jahresziel oder die GL als Einheit ist oder eine Bedingung aus 5.4 Punkt 3 greift; sonst E2.
- **Sichtbarkeit:** Eine Abhängigkeit ist auf ihrer effektiven Ebene und allen Ebenen darunter sichtbar (Einzelabhängigkeiten bleiben auf E3). Die Zeitregel macht sie zusätzlich eine Ebene höher sichtbar.
- **Format → Ebene:** Woche E3, Monat E2, Quartal E1 und E2, Halbjahr E1, Jahr E1.
- **Swimlane-Schalter** nur im Monats-Kanban: Quartal (Kaskade) und Woche (Aktivitäten je Person) haben in v9 kein Kanban.
- **Migration:** übernimmt v9-Daten einmalig. Demo-Abhängigkeiten werden nur übernommen, soweit ihre Objekte existieren; die vollständige v10-Demo gibt es über «Demo zurücksetzen».

## 4. Reihenfolge

1. Kopie v9 → v10 (dieser Commit)
2. Logik A+B: Einheiten, Ebenen, Teilstrategien, Migration, Abhängigkeiten mit Propagation (mit Tests)
3. UI A: Einheiten, Teilstrategie, Perspektive
4. UI B: Erfassung, Kartenabschnitt, Wirkungskette, Matrix, Agendapunkte
5. C+D: Formate und Gremien, Teilstrategie-Phase, Ressort-Updates je Einheit
6. E: Kapazität je Einheit, Entscheidungsregister, Swimlanes, Gate, Capabilities, Nachhaltigkeit
7. Abnahme nach Abschnitt 11, Rückmeldung nach Abschnitt 12
