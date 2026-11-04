# Implementierungskonzept: Führungsboard v9 «Energie»

**Grundlage:** BRIEFING-energie.md (Stand 4. November 2026)
**Status:** Entwurf zur Freigabe. Die Code-Inventur (Schritt 0) ist noch offen, weil `board-v8-transformind.jsx` nur lokal liegt.

---

## 0. Ausgangslage und was dieses Konzept nicht leisten kann

- Die Ausgangsdatei `C:\Users\BernhardNitz\mein-board\src\board-v8-transformind.jsx` liegt auf deinem Rechner. Weder in dieser Cloud-Sitzung noch auf GitHub gibt es ein Repository dazu (geprüft: kein Repo mit «board» im Namen sichtbar).
- Das Inventar aus Briefing Abschnitt 3 kann deshalb erst erstellt werden, wenn v8 im neuen Repository liegt (Phase 0 unten). Alle Aussagen zu v8 in diesem Konzept sind **Annahmen aus dem Briefing**, nicht geprüft.
- Diese Sitzung ist an das Repository `kartensammler` gebunden. Das Board gehört **nicht** dort hinein. Es braucht ein eigenes privates Repository.

---

## 1. Kritische Punkte im Briefing (vor dem Bau klären)

Geordnet nach Wirkung. Wo ich widerspreche, steht die Begründung dabei.

### 1.1 Vercel Hobby ist für transformind nicht zulässig
Vercel beschränkt den kostenlosen Hobby-Plan auf «non-commercial, personal use» (Vercel Fair Use Guidelines / Terms). Ein Workshop-Prototyp, den eine GmbH bei Kunden zeigt, ist kommerzielle Nutzung. → **Pro-Plan (ca. USD 20 pro Monat und Person)** einplanen, oder bewusst auf eigenes Risiko Hobby nutzen. Das solltest du entscheiden, nicht ich.

### 1.2 Privates Repo heisst nicht private Website
Ein privates GitHub-Repository schützt den Code, **nicht** die ausgelieferte Seite. Die Produktions-URL (`*.vercel.app`) ist ohne weitere Massnahmen öffentlich. Vercel Authentication (Deployment Protection) schützt standardmässig Preview-Deployments; Passwortschutz für Produktion kostet extra (Pro-Add-on). Für eine Demo mit fiktiven Daten ist öffentlich vertretbar, aber es sollte eine bewusste Entscheidung sein. Empfehlung: `noindex`-Meta-Tag plus `robots.txt` mit `Disallow: /`, damit die Seite nicht in Suchmaschinen landet.

### 1.3 Create React App ist abgekündigt
Das Briefing setzt `npm start`, `src\App.js` und Port 3000 voraus. Das ist Create React App (react-scripts). Das React-Team hat CRA am 14. Februar 2025 offiziell eingestellt («Sunsetting Create React App», react.dev). Vercel kann CRA noch bauen, aber:
- keine Sicherheits- und Kompatibilitätsupdates mehr, Konflikte mit React 19,
- langsame Builds, viele Deprecation-Warnungen bei `npm install`.

**Empfehlung:** Beim Umzug ins neue Repo auf **Vite** wechseln. Aufwand ca. 1 Stunde, weil nur der Rahmen ändert, nicht die Board-Datei. Die Bedienung kann gleich bleiben: `npm start` startet Vite auf Port 3000, `App.jsx` enthält weiterhin genau eine Exportzeile. Abweichung vom Briefing, deshalb deine Freigabe nötig.

### 1.4 Der `ResponsiveContainer`-Fehler hat eine andere Ursache
`Cannot read properties of null (reading 'useContext')` ist der typische Fehler, wenn **zwei React-Kopien** im Projekt liegen oder React und eine Bibliothek inkompatible Versionen haben (React-Doku «Invalid Hook Call Warning»). `ResponsiveContainer` hat das nur sichtbar gemacht. Die Regel «feste Pixelmasse» übernehme ich trotzdem (sie schadet nicht), aber in Phase 0 prüfe ich mit `npm ls react`, ob die Ursache noch im Projekt steckt. Sonst taucht der Fehler bei der nächsten Komponente wieder auf.

### 1.5 Relative Beispieldaten veralten trotzdem
Das Briefing will Beispieldaten relativ zu `CONFIG.today` erzeugen, damit die Demo nicht altert. Das wirkt aber nur beim **ersten** Laden. Sobald die Daten in localStorage liegen, sind sie eingefroren. → Ergänzung: **Schema-Version** im Speicher und Admin-Knopf **«Demo zurücksetzen»** (löscht alle `board9e:`-Schlüssel und erzeugt die Daten neu).

### 1.6 Die Ersetzen-Regel ist in der Demo am Stichtag nicht sichtbar
Am 4. November 2026 ist Q4. Laut Formatkalender ist Q4 ein normaler Quartals-Workshop. Der Hinweis «Quartal wird ersetzt» (Abnahmekriterium) erscheint also nie. → Ergänzung: Im Admin ein **Demo-Datum** (überschreibt `CONFIG.today`), damit man im Workshop auf März oder September springen kann. Das ist auch für die Abnahme nötig.

### 1.7 Halbjahr und Planungsjahr sind im Briefing widersprüchlich
Das Beispiel in 6.6 nennt für den 4.11.2026 die Untertitel «2027» und «H1». Kalendarisch ist es aber H2 2026. Gemeint ist offenbar das **nächste** Format bzw. das **Planungsjahr**. Vorschlag für eindeutige Regeln:
- **Jahr:** Planungsjahr = Jahr, für das der letzte Strategiereview die Ziele gesetzt hat. Nach dem Strategiereview im September 2026 also «2027».
- **Halbjahr:** zeigt das nächste Halbjahres-Format, z. B. «nächstes Review März 2027 (H1)».
- **Quartal / Monat / Woche:** kalendarisch («Q4», «November», «KW 45»).

### 1.8 Strategiereview im September enthält den zweiten Halbjahres-Review nicht vollständig
Laut 6.2 fällt der zweite Halbjahres-Review in den Strategiereview. Die Agenda in 6.4 sieht dort aber nur «Portfolio grob priorisieren (Wirkung vs. Machbarkeit)» vor, nicht die Entscheide **weiter / beschleunigen / pausieren / stoppen** je Initiative. Damit fehlt einmal im Jahr der verbindliche Portfolio-Entscheid. → Vorschlag: Der Strategiereview erhält an Tag 2 den Block «Portfolio-Entscheide» und schreibt einen `halfYearReviews`-Eintrag (Periode «H2»). So bleibt die Logik «2 Halbjahres-Entscheide pro Jahr» erhalten.

### 1.9 Fachlich: Strategie im September steuert die Tarife erst im übernächsten Jahr
Die Begründung im Briefing stimmt: Tarife für das Folgejahr sind bis 31. August zu publizieren (StromVV), Budget im Herbst. Ergänzend: Die Tarifkalkulation läuft im Frühling und Sommer. Ein Strategiereview im September 2026 wirkt also auf das Budget 2027, aber auf die Tarife frühestens 2028. Das ist kein Grund für eine andere Lage, gehört aber als Hinweis in die Agenda «Übergabe an Budgetprozess», sonst entsteht im Workshop eine falsche Erwartung.

### 1.10 Fachliche Angaben im Anhang
Geprüft nach meinem Wissensstand (vor Kundeneinsatz trotzdem verifizieren, wie das Briefing selbst verlangt):
- Mantelerlass: in der Volksabstimmung vom 9. Juni 2024 angenommen, Inkrafttreten gestaffelt ab 1.1.2025, LEG ab 1.1.2026. ✔
- Smart Meter: 80 % der Messeinrichtungen bis Ende 2027 (StromVV Art. 31e, 10 Jahre ab 2018). ✔ Damit eignet sich «80 %» als Zielwert im KPI.
- Stromabkommen als Szenario behandeln. ✔ richtig, Ausgang offen.

### 1.11 Eine Datei mit allem wird zu gross
v8 ist vermutlich eine einzige JSX-Datei. Mit zwei neuen Views, Kalender und zwei neuen Admin-Tabs dürfte v9 deutlich über 3000 Zeilen wachsen. Das ist für spätere Änderungen durch Claude Code und für Reviews fehleranfällig (die Bugs aus Briefing Abschnitt 4 sind typische Folgen davon). Vorschlag mit minimalem Eingriff: v9 bleibt die Hauptdatei, aber **Konfiguration und Beispieldaten** wandern in eigene Dateien. Das erfüllt auch die Forderung «KPIs an einer Stelle als Konfigurationsobjekt».

---

## 2. Zielarchitektur

```
mein-board/                        (privates GitHub-Repo, z. B. transformind/fuehrungsboard)
├── index.html                     (Vite-Einstieg, noindex)
├── package.json                   ("start": "vite --port 3000")
├── vite.config.js
├── public/robots.txt
├── src/
│   ├── main.jsx                   (rendert App)
│   ├── App.jsx                    export { default } from './board-v9-energie.jsx';
│   ├── board-v8-transformind.jsx  (unverändert)
│   ├── board-v9-energie.jsx       (Views, Komponenten)
│   └── v9/
│       ├── config.js              CONFIG, Datumshilfen (KW, Quartal, Halbjahr, Monat)
│       ├── org.js                 PERSONS, HFS, SWIMLANES, COLS, CAPACITY
│       ├── kpis.js                KPI-Definitionen (eine Stelle)
│       ├── cadence.js             Formatkalender, Ersetzen-Regel, Agenden
│       ├── demoData.js            Beispielkarten, Sessions, Scores (relativ zu today)
│       ├── storage.js             sGet/sSet mit Präfix board9e:, Schema-Version, Reset
│       └── rollup.js              Fortschritt Initiative → Ziel → HF
└── docs/
    ├── BRIEFING-energie.md
    ├── KONZEPT.md                 (dieses Dokument)
    └── INVENTAR-v8.md             (Ergebnis Phase 0)
```

### 2.1 Persistenz
- Ein zentraler Hook `usePersisted(key, initial)` statt einzelner `sGet`/`sSet`-Paare. Damit kann «Laden ohne Speichern» (Bug aus v8) nicht mehr passieren.
- Schlüssel: `board9e:v1:<name>`. Neue Schlüssel: `annualStrategy`, `halfYearReviews`, `cadence`, `org` (Rollen, HF), `kpiConfig`, `demoToday`.
- `board9e:schema` speichert die Version. Bei Abweichung: Migration oder Hinweis «Demo zurücksetzen».

### 2.2 Datum
- `getToday()` liefert `demoToday` (Admin) → `CONFIG.today` → `new Date()`.
- Alle Ableitungen (ISO-KW, Quartal, Halbjahr, Monatsname, Planungsjahr) in `config.js`, mit kleinen Tests (4.11.2026 → KW 45, Q4, H2, Planungsjahr 2027).
- Beispieldaten nur über Offsets (`addDays(today, -14)`), keine Jahreszahlen im Code. Prüfung per `grep -E "20[2-3][0-9]"` in `demoData.js`.

### 2.3 Personenzahl
Alle Stellen mit implizitem «4» (Durchschnitt, Grid-Spalten, Kapazitätstabelle, Qualitätscheck-Matrix) auf `PERSONS.length` umstellen. Grids mit `repeat(${PERSONS.length}, 1fr)`. In Phase 0 werden diese Stellen per Suche nach `/4`, `4,`, `grid-template-columns` und festen Arrays gelistet.

### 2.4 Ersetzen-Regel (Kern von Paket B)
```js
// cadence.js
export function formatForQuarter(cadence, q) {
  const slot = cadence.slots.find(s => s.quarter === q);
  if (!cadence.replaceQuarterly) return { primary: 'quarterly', extra: slot?.type };
  return { primary: slot?.type ?? 'quarterly' };   // halfyear | annual | quarterly
}
```
- Ist der Schalter **an**, ersetzt das Format den Quartals-Workshop und erbt dessen Planungsblock (Agenda wird zusammengesetzt: eigene Blöcke + `QUARTERLY_PLANNING_BLOCK`).
- Ist er **aus**, finden beide Formate statt (Kalender zeigt beide, Quartals-View ohne Hinweis).

---

## 3. Umsetzungsplan in Phasen (je Phase mindestens ein Commit)

| Phase | Inhalt | Ergebnis / Prüfung |
|---|---|---|
| **0 Repo und Inventur** | Privates Repo anlegen, Ist-Zustand v8 einchecken (ohne `node_modules`), `.gitignore`. Inventar nach Briefing Abschnitt 3 als `docs/INVENTAR-v8.md`. `npm ls react` prüfen. | Inventar und angepasster Plan **zur Freigabe**, noch kein Umbau |
| **1 Werkzeug und Vercel** | Wechsel CRA → Vite (falls freigegeben), `App.jsx` zeigt weiter auf v8. Vercel-Projekt mit GitHub verbinden, erster Deploy von **v8**. | v8 läuft lokal und auf Vercel unverändert (Abnahmekriterium 2 früh gesichert) |
| **2 Grundgerüst v9** | v8 → v9 kopieren, `App.jsx` auf v9. Präfix `board9e:`, `usePersisted`, Schema-Version, Demo-Reset, `CONFIG` + Datumshilfen, Demo-Datum im Admin. | v9 sieht aus wie v8, speichert getrennt |
| **A1 Organisation** | 5 Rollen, Swimlanes («CEO-Entscheidungen»), 5 Handlungsfelder, alle `4`-Annahmen auf `PERSONS.length`. | Alle Views mit 5 Personen ohne Layoutbruch |
| **A2 KPIs** | `kpis.js` mit 13 KPIs (Einheit, Ist, Ziel, Richtung inkl. Zielkorridor, Schwellen, 6-Monats-Trend), Cockpit liest nur daraus. | Ampel stimmt für «höher», «tiefer», «Korridor» |
| **A3 Inhalte** | 12–15 Karten mit Kaskade, Ressort-Updates, Sessions, Scores, alles relativ zu `today`. Begriffs-Suche (VV, Versicherung, LKH, Combined Ratio, Schaden, KMU). | Suchliste leer |
| **B1 Datenmodell Rhythmus** | `cadence`, `annualStrategy`, `halfYearReviews`, Session-Typen `halfyear`/`annual`, Feld `goalId` und `portfolioStatus` auf Karten. | Reload-Test: alles bleibt |
| **B2 Navigation und Kalender** | 7 Tabs in Reihenfolge der Flughöhe mit Untertitel. Steuerungskalender (12 Monate) oben in «Jahr», klickbar. | Kalender zeigt 1 + 1 + 2 Formate bei Schalter an |
| **B3 View «Jahr»** | Leitgedanke, HF, Jahresziele (max. 3 je HF, mit KPI-Bezug), Annahmen (gültig/wackelt/widerlegt), Umfeld, Budgetanträge, 2-Tages-Agenda inkl. Portfolio-Entscheide (siehe 1.8). | |
| **B4 View «Halbjahr»** | Portfolio-Tabelle mit Entscheidspalte und Begründung, Ressourcen-Abgleich (Kapazität aus Kanban), KPI-Halbjahresbilanz, «Berichtsentwurf erzeugen» (Textbaustein aus Daten, keine KI). | Pausierte/gestoppte Initiativen im Monats-Kanban ausgeblendet, Filter blendet ein |
| **B5 Quartal, Verlauf, Scores** | Ersetzen-Hinweis mit Link, Farben und Filter für neue Typen, Markierung im Score-Chart (eigene Punktform statt nur Farbe). | |
| **B6 Admin** | Tab «Rhythmus» (Slots, Monat, Schalter, Agenda-Titel), Tab «Organisation» (Rollen, HF, KPIs mit Schwellen). Jede Einstellung nachweislich verdrahtet. | Pro Einstellung ein sichtbarer Effekt |
| **C Rollup und Abnahme** | Fortschritt Initiative → Ziel → HF ersetzt fixe Balken. Abnahmeliste aus Briefing Abschnitt 8 durchgehen, `grep ResponsiveContainer` leer, Build ohne `no-undef`. | Rückmeldung nach Briefing Abschnitt 9 |

Grobe Grösse: Phase 0–2 eine Sitzung, Paket A eine bis zwei, Paket B zwei bis drei Sitzungen.

### Qualitätssicherung
- **ESLint** mit `react-hooks/rules-of-hooks`, `no-undef`, `no-unused-vars` als Fehler. Fängt den fehlenden `useState` aus v8.
- **Vitest** nur für die reine Logik: Datumshilfen, Ersetzen-Regel, Rollup, KPI-Ampel. Keine UI-Tests (Prototyp).
- **GitHub Actions:** `npm ci && npm run lint && npm test && npm run build` bei jedem Push. Vercel baut zusätzlich pro Branch eine Preview.
- **Rauchtest im Browser** (Playwright, lokal): alle 7 Tabs öffnen, keine Konsolenfehler, Reload-Test.

---

## 4. GitHub und Vercel: Ablauf

### 4.1 Was du selbst machen musst (ich kann es aus dieser Sitzung nicht)
1. **Privates Repo anlegen:** github.com → New repository → Name z. B. `fuehrungsboard`, *Private*, ohne README. Empfehlung: unter einer transformind-Organisation statt deinem Privatkonto, damit das Firmenprojekt nicht an deinem Privatkonto hängt.
2. **Claude-Zugriff freigeben:** Die Claude GitHub App für das neue Repo installieren (https://github.com/apps/claude/installations/select_target), damit eine Cloud-Sitzung daran arbeiten kann.
3. **Lokalen Stand hochladen** (cmd, im Ordner `C:\Users\BernhardNitz\mein-board`):

```bash
git init
```

```bash
git add .
```

```bash
git commit -m "Ist-Zustand v8 vor Umbau Energie"
```

```bash
git branch -M main
```

```bash
git remote add origin https://github.com/<konto>/fuehrungsboard.git
```

```bash
git push -u origin main
```

   Vorher prüfen, dass eine `.gitignore` mit `node_modules/` und `build/` (bzw. `dist/`) existiert. CRA legt sie normalerweise an.
4. **Vercel:** vercel.com → Add New Project → GitHub-Repo importieren. Framework wird erkannt (Vite: Build `npm run build`, Output `dist`). Plan-Frage siehe 1.1, Schutz siehe 1.2.
5. **Neue Cloud-Sitzung** mit dem Repo `fuehrungsboard` starten und dort mit Phase 0 beginnen. Diese Sitzung hier gehört zum Kartensammler.

### 4.2 Arbeitsweise danach
- `main` = was auf Vercel produktiv läuft. Arbeit auf Branches je Phase, Pull Request, Vercel-Preview ansehen, dann mergen.
- Keine Geheimnisse nötig (kein Backend). Falls später doch: nur als Vercel-Umgebungsvariablen.

---

## 5. Entscheidungen, die ich von dir brauche

1. **Vite statt CRA** (Empfehlung: ja) – siehe 1.3.
2. **Vercel-Plan:** Pro oder Hobby – siehe 1.1.
3. **Sichtbarkeit der Demo:** öffentlich mit `noindex` oder geschützt – siehe 1.2.
4. **Untertitel-Logik** «Planungsjahr / nächstes Halbjahres-Review» – siehe 1.7.
5. **Portfolio-Entscheide im Strategiereview** (Empfehlung: ja) – siehe 1.8.
6. **Aufteilung in Konfigurationsdateien** statt einer Datei (Empfehlung: ja) – siehe 1.11.
7. **Repo-Name und Konto** (privat oder transformind-Organisation).
