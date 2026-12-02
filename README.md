# Consulting Management

Eigenständiges Projekt auf Basis von `strategic-management-tool` (Stand v10 mit Prozess-Steuerung F und
Innovationspipeline G, Commit `f3fae57`). Das Original bleibt unverändert und läuft weiter als EMR-Demo.
Demonstrations- und Workshop-Prototyp, keine Echtdaten, kein Backend.

## Herkunft und Übernahme von Verbesserungen

Das Original ist als zweite Quelle `upstream` eingetragen (nach einem frischen Klon neu anlegen):

```
git remote add upstream https://github.com/bernhardnitz-cyberman/strategic-management-tool
git fetch upstream main
git cherry-pick <commit>      # einzelne Verbesserung übernehmen
git merge upstream/main       # alles übernehmen (Konflikte möglich, je stärker dieses Projekt abweicht)
```

Browser-Speicher: Präfix `cm1:` (Original: `board10:`), die beiden Demos teilen nie Daten.

## Starten (Windows, cmd)

```
npm install
npm start
```

Dev-Server: http://localhost:3000

## Version wählen

`src/App.jsx` enthält genau eine Zeile:

- v11 Live-Consulting: `export { default } from './board-v11-live.jsx';` (aktuell). Demo «Live-Consulting AG» mit den Szenarien «Heute» und «In 3 Jahren», fünf Ansichten, Speicher-Präfix `lc1:`. Der Expertenmodus im Admin blendet alle Funktionen aus v10 wieder ein
- v10 Führungsebenen: `export { default } from './board-v10-ebenen.jsx';`
- v9 Energie: `export { default } from './board-v9-energie.jsx';`
- v8 transformind: `export { default } from './board-v8-1-transformind.jsx';`

## Prüfen

```
npm run lint
npm test
npm run build
```

## Deployment

Vercel erkennt Vite automatisch (Build `npm run build`, Output `dist`). Jeder Push auf `main` geht in Produktion,
jeder andere Branch erzeugt eine Preview. Die Seite ist für Suchmaschinen gesperrt (`noindex`, `robots.txt`).

Dokumente: `docs/BRIEFING-energie.md`, `docs/KONZEPT.md`, `docs/INVENTAR-v8.md`, `docs/RUECKMELDUNG-v9.md`,
`docs/BRIEFING-v10-fuehrungsebenen.md`, `docs/PLAN-v10.md`, `docs/RUECKMELDUNG-v10.md`; Prozess-Steuerung: `docs/RUECKMELDUNG-v10-F.md`; Innovationspipeline: `docs/BRIEFING-v10-innovationspipeline.md`, `docs/RUECKMELDUNG-v10-G.md`.
v11: `docs/PLAN-v11.md` (Inventar, Plan, Annahmen), `docs/RUECKMELDUNG-v11.md` (Rückmeldung, User Stories, Expertenmodus), `docs/USABILITY-TEST-v11.md` (Anleitung Usability-Test), `docs/BRIEFING-v11-engpass-balance.md` (Engpass, Balance, Cockpit, Pulse). Konzept und Umsetzungsbriefing v11 liegen nicht im Repository.
