# Strategic Management Tool

Prototyp eines strategischen Führungsboards (Swimlane-Kanban, Inhaltskaskade, Cockpit, Steuerungsrhythmus).
Demonstrations- und Workshop-Prototyp, keine Echtdaten, kein Backend.

## Starten (Windows, cmd)

```
npm install
npm start
```

Dev-Server: http://localhost:3000

## Version wählen

`src/App.jsx` enthält genau eine Zeile:

- v10 Führungsebenen: `export { default } from './board-v10-ebenen.jsx';` (aktuell)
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
