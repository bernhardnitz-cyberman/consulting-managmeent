import { addDays, addMonths, monthKey, quarterLabel, makeISO, CONFIG, quarterOf, monthsOfQuarter, monthOf, yearOf } from './config.js';
import { DEFAULT_CADENCE, lastEvents, nextEvent, periodOfEvent, planningYear, portfolioReviewTypes } from './cadence.js';
import { normalizeDecision } from './process.js';
import { companyOrg } from './company.js';
import { kpisFor } from './kpis.js';
import { calYear, calQuarter } from './goals.js';

// ══ BEISPIELDATEN «Live-Consulting AG» ═══════════════════════════
// Fiktiv. Zwei Szenarien: «heute» und «in3jahren». Alle Daten liegen relativ zum
// Stichtag T, keine festen Jahreszahlen. Keine Namen: Personen tragen Rollen,
// Kunden heissen «Kunde A» bis «Kunde F». Wird nur beim ersten Laden eines
// Szenarios (oder nach «Demo zurücksetzen») verwendet.

export const DEMO_NOTE = `Alle Daten sind fiktiv (${CONFIG.orgName}).`;
export { makeISO };

function quarterStart(T, k = 0) {
  const m0 = monthsOfQuarter(quarterOf(T))[0];
  const y = m0 > monthOf(T) ? yearOf(T) - 1 : yearOf(T);
  return addMonths(makeISO(y, m0, 1), 3 * k);
}
// Letzter Tag des laufenden Monats
function monthEnd(T) { return addDays(makeISO(yearOf(addMonths(T, 1)), monthOf(addMonths(T, 1)), 1), -1); }

const akt = (id, title, owner, col, effort = 0.5) => ({ id, title, owner, col, effort });
const card = (o) => ({ qChecks:{}, closeChecks:{}, retro:null, completed:null, swimlane:'bereichsspezifisch', prio:'mittel', effort:2, fteDemand:0.3, verzoegert:false,
  nachhaltigkeit:false, nachhaltigkeitBezug:'', log:[{ date:o.created, action:'Erstellt', by:o.owner }], ...o, baselineDue:o.dueDate });
const dep = (o) => ({ toKind:'item', ownerPerson:null, escalatedTo:null, escalatedAt:null, note:'', fteDemand:null, links:{}, identifiedTier:3, ...o });
const ini = (o) => ({ participatingUnits:[], kind:'intern', gate:null, outcome:null, postLaunchKpi:null, capabilities:[], nachhaltigkeit:false, nachhaltigkeitBezug:'',
  verzoegert:false, guidance:[], completed:null, enablerId:null, tsId:null, ...o, created:`${o.from}-01` });
const venture = (o) => ({ ambition:'angrenzend', pathType:'leicht', plannedDevBudget:30, assumptions:[], capabilities:[], capacityNeeds:[], statements:[], gates:[], funding:[],
  holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', convertedToInitiativeId:null, manualChecks:{}, goalId:'', ...o });

// ══ HORIZONTE ════════════════════════════════════════════════════
function horizons(scenario) {
  const in3 = scenario === 'in3jahren';
  return [
    { id:'H1', name:'Fundament', period:'Jahr 1', challenge:'Kunden, Akquise und Entscheide laufen über wenige Personen',
      ambition:'Jeder Schlüsselkunde hat eine zweite Bezugsperson, alle arbeiten im gemeinsamen Takt', kpiIds:['zweitebezug', 'zusagen', 'entwicklung'], status: in3 ? 'abgeschlossen' : 'laufend' },
    { id:'H2', name:'Ausbau', period:'Jahr 2 und 3', challenge:'Verdreifachen und vier Bereiche aufbauen, ohne den Kern zu schwächen',
      ambition:'Sechs Bereiche mit 38 Personen, jeder trägt sich und führt sich mindestens auf Stufe 2', kpiIds:['aufbau', 'umsatzkopf', 'mehrbereich'], status: in3 ? 'laufend' : 'naechster' },
    { id:'H3', name:'Institution', period:'Jahr 4 bis 6', challenge:'Ohne die erste Führungsgeneration führbar sein, während KI Beratungswissen kopierbar macht',
      ambition:'Eine Firma autonomer Bereiche, ein spürbarer Teil des Umsatzes kehrt wieder', kpiIds:['wiederkehrend', 'akquise'], status: in3 ? 'naechster' : 'spaeter' },
  ];
}

// Enabler: Voraussetzungen, die geschaffen sein müssen, damit ein Horizont tragen kann.
function enablers(scenario, d) {
  const in3 = scenario === 'in3jahren';
  const E = (id, forHorizon, text, owner, status, updatedAt) => ({ id, forHorizon, text, owner, status, updatedAt });
  const h2 = [
    E('en1', 'H2', 'Rollen und Entscheidungsrechte schriftlich', 'CEO', 'geschaffen', d(-40)),
    E('en2', 'H2', 'Management-OS im Betrieb', 'COO', in3 ? 'geschaffen' : 'in Arbeit', d(-6)),
    E('en3', 'H2', 'Zahlen je Bereich offen', 'COO', 'geschaffen', d(-20)),
    E('en4', 'H2', 'Tandems an allen Schlüsselkunden', 'LCO', in3 ? 'geschaffen' : 'in Arbeit', d(-9)),
    E('en5', 'H2', 'KI-Arbeitsweise für alle', 'COO', in3 ? 'geschaffen' : 'offen', in3 ? d(-200) : d(-120)),
    E('en6', 'H2', 'Aufbauplan für die vier neuen Bereiche', 'CEO', in3 ? 'geschaffen' : 'offen', d(-30)),
    E('en7', 'H2', 'Finanzierung des Aufbaus geklärt', in3 ? 'CEO' : null, in3 ? 'geschaffen' : 'offen', d(-60)),
  ];
  if (!in3) return h2;
  return [...h2.map(e => ({ ...e, updatedAt: d(-300) })),
    E('en8',  'H3', 'Zweite Führungsgeneration', 'CEO', 'in Arbeit', d(-14)),
    E('en9',  'H3', 'Zwei Bereiche auf Stufe 3', 'COO', 'geschaffen', d(-60)),
    E('en10', 'H3', 'Formate mit Wirkungsdaten', 'LRD', 'in Arbeit', d(-21)),
    E('en11', 'H3', 'Exclusive Circle mit wiederkehrendem Beitrag', 'LEC', 'geschaffen', d(-45)),
    E('en12', 'H3', 'Rekrutierung und Nachwuchs als Ablauf', 'LAD', 'in Arbeit', d(-100)),
    E('en13', 'H3', 'Beteiligungsmodell für Bereichsverantwortliche', null, 'offen', d(-130)),
  ];
}

// ══ JAHRESZIELE MIT WEGMARKEN ════════════════════════════════════
// Je Jahresziel vier Wegmarken (Q1..Q4 des Kalenderjahrs). Wegmarken vor dem
// laufenden Quartal sind beurteilt (Standard «erreicht», Abweichungen in «miss»).
// prev:true = Jahresziel des Vorjahrs, alle Wegmarken beurteilt.
// next:true = Jahresziel des Folgejahrs; nur vorhanden, wenn das Strategie-Quartal des
// laufenden Jahrs schon stattgefunden hat (Planungsjahr > Kalenderjahr).
function yearGoals(T, cadence, specs) {
  const Y = calYear(T), cq = calQuarter(T);
  const withNext = planningYear(cadence, T) > Y;
  return specs.filter(x => !x.next || withNext).map(({ ms, miss = {}, prev = false, next = false, ...g }) => ({
    kpiId:'', target:'', enablerId:null, status: prev ? 'erreicht' : 'offen', ...g,
    year: prev ? Y - 1 : next ? Y + 1 : Y,
    milestones: ms.map((text, i) => ({ text, status: (prev || (!next && i < cq - 1)) ? (miss[i] || 'erreicht') : 'offen', note:'' })),
  }));
}

// ══ SZENARIO «HEUTE» ═════════════════════════════════════════════
function heute(T, cadence, d, m, nq, Q, Qprev) {
  const goals = yearGoals(T, cadence, [
    { id:'g1', hf:'HF1', text:'Jeder der sechs Schlüsselkunden hat eine zweite Bezugsperson', kpiId:'zweitebezug', target:'6 von 6', status:'gefaehrdet', ownerUnit:'CO', owner:'LCO', enablerId:'en4',
      ms:['Ein Tandem läuft (1 von 6)', 'Zwei von sechs Schlüsselkunden mit Tandem', 'Drei von sechs Schlüsselkunden mit Tandem', 'Sechs von sechs Schlüsselkunden mit Tandem'], miss:{ 2:'knapp' } },
    { id:'g2', hf:'HF2', text:'Reihenfolge und Finanzierung der vier neuen Bereiche beschlossen', kpiId:'entwicklung', target:'Beschluss der Leitung', status:'offen', ownerUnit:'GL', owner:'CEO', enablerId:'en6',
      ms:['Angebotsvorlage im Bereich Change vereinheitlicht', 'Die vier Optionen für neue Bereiche beschrieben', 'Aufbauplan Forschung und Entwicklung liegt vor', 'Reihenfolge und Finanzierung beschlossen'] },
    { id:'g3', hf:'HF3', text:'Alle Bereiche arbeiten im gemeinsamen Takt und sehen ihre Zahlen monatlich', kpiId:'zusagen', target:'90 % Zusagen gehalten', status:'auf-kurs', ownerUnit:'GL', owner:'COO', enablerId:'en2',
      ms:['Rhythmus mit Weekly, Monthly und Quartal beschlossen', 'Zahlen je Bereich monatlich verfügbar', 'Weekly und Monthly laufen in beiden Bereichen', 'Neun von zehn Zusagen gehalten'], miss:{ 1:'verfehlt' } },
    { id:'g4', hf:'HF4', text:'Rollen sind schriftlich, die Umsetzung wächst auf fünf Personen', kpiId:'aufbau', target:'5 Personen in der Umsetzung', status:'auf-kurs', ownerUnit:'GL', owner:'CEO', enablerId:'en1',
      ms:['Rollen und Entscheidungsrechte schriftlich festgehalten', 'Stellenprofil Umsetzung freigegeben', 'Erste neue Person hat unterschrieben', 'Umsetzung mit fünf Personen'] },
    { id:'g5', hf:'HF5', text:'Akquise-Anteil der stärksten Person höchstens 45 Prozent', kpiId:'akquise', target:'≤ 45 %', status:'gefaehrdet', ownerUnit:'GL', owner:'CEO',
      ms:['höchstens 60 Prozent', 'höchstens 57 Prozent', 'höchstens 50 Prozent', 'höchstens 45 Prozent'], miss:{ 2:'knapp' } },
    { id:'gn1', next:true, hf:'HF1', text:'Wiederbeauftragung 70 Prozent bei allen Schlüsselkunden', kpiId:'wiederauftrag', target:'70 %', ownerUnit:'CO', owner:'LCO',
      ms:['63 Prozent', '65 Prozent', '68 Prozent', '70 Prozent'] },
    { id:'gn2', next:true, hf:'HF2', text:'Forschung und Entwicklung arbeitet mit zwei Personen', kpiId:'entwicklung', target:'2 Personen', ownerUnit:'GL', owner:'CEO', enablerId:'en6',
      ms:['Leitung Forschung und Entwicklung eingestellt', 'Erstes Format im Labor', 'Zweite Person eingestellt', 'Zwei Personen, Entwicklungszeit 6 Prozent'] },
    { id:'gn3', next:true, hf:'HF3', text:'Alle Bereiche arbeiten mit KI im Beratungsalltag', ownerUnit:'GL', owner:'COO', enablerId:'en5',
      ms:['Werkzeuge ausgewählt', 'Change arbeitet mit KI', 'Umsetzung arbeitet mit KI', 'Alle Bereiche arbeiten mit KI'] },
    { id:'gn4', next:true, hf:'HF4', text:'Umsetzung mit acht Personen auf Stufe 2', kpiId:'aufbau', target:'8 Personen', ownerUnit:'UM', owner:'LUM',
      ms:['Sechs Personen', 'Sieben Personen', 'Acht Personen', 'Umsetzung auf Stufe 2'] },
    { id:'gv1', prev:true, hf:'HF4', text:'Strategie für die nächsten sechs Jahre erarbeitet', ownerUnit:'GL', owner:'CEO',
      ms:['Ausgangslage erhoben', 'Drei Horizonte formuliert', 'Strategie mit allen besprochen', 'Strategie beschlossen'] },
    { id:'gv2', prev:true, hf:'HF1', text:'Schlüsselkunden und ihre Bezugspersonen erfasst', ownerUnit:'CO', owner:'LCO',
      ms:['Liste der Schlüsselkunden', 'Bezugspersonen je Kunde erfasst', 'Risiko je Kunde eingeschätzt', 'Tandem-Plan je Kunde'] },
  ]);

  const initiatives = [
    ini({ id:'ini1', hf:'HF1', goalId:'g1', unitId:'CO', owner:'LCO', status:'aktiv', from:m(-4), to:m(5), budget:20, enablerId:'en4', title:'Tandems an Schlüsselkunden', desc:'Jeder Schlüsselkunde erhält eine zweite Bezugsperson aus dem Bereich.', ergebnis:'Sechs Schlüsselkunden mit Tandem' }),
    ini({ id:'ini2', hf:'HF3', goalId:'g3', unitId:'GL', owner:'COO', status:'aktiv', from:m(-3), to:m(3), budget:25, enablerId:'en2', title:'Management-OS einführen', desc:'Weekly, Monthly und Quartal mit einem gemeinsamen Board.', ergebnis:'Alle Bereiche arbeiten im gleichen Takt' }),
    ini({ id:'ini3', hf:'HF3', goalId:'g3', unitId:'GL', owner:'COO', status:'aktiv', from:m(-5), to:m(2), budget:15, enablerId:'en3', title:'Zahlen je Bereich', desc:'Umsatz, Auslastung und Marge je Bereich monatlich.', ergebnis:'Monatlicher Zahlenspiegel je Bereich' }),
    ini({ id:'ini4', mode:'morgen', hf:'HF2', goalId:'g2', unitId:'GL', owner:'CEO', status:'aktiv', from:m(-1), to:m(2), budget:10, enablerId:'en6', title:'Aufbauplan Forschung und Entwicklung', desc:'Auftrag, Personen und Finanzierung des ersten neuen Bereichs.', ergebnis:'Beschlossener Aufbauplan' }),
    ini({ id:'ini5', hf:'HF2', goalId:'g2', unitId:'UM', owner:'LUM', status:'aktiv', from:m(-2), to:m(4), budget:8, title:'Angebot Umsetzungsbegleitung schärfen', desc:'Klare Pakete für die Begleitung nach dem Beratungsmandat.', ergebnis:'Drei Pakete mit Preisen' }),
    ini({ id:'ini6', mode:'morgen', hf:'HF3', goalId:'g3', unitId:'CO', owner:'B2', status:'aktiv', from:m(-1), to:m(5), budget:30, enablerId:'en5', title:'KI im Beratungsalltag', desc:'Vorbereitung, Auswertung und Berichte mit KI-Werkzeugen.', ergebnis:'Gemeinsame Arbeitsweise mit KI im Bereich Change' }),
    ini({ id:'ini7', hf:'HF5', goalId:'g5', unitId:'GL', owner:'CEO', status:'aktiv', from:m(-2), to:m(6), budget:12, title:'Akquise breiter verteilen', desc:'Erstgespräche und Angebote auf mehr Personen verteilen.', ergebnis:'Stärkste Person unter 45 % der Akquise' }),
    ini({ id:'ini8', hf:'HF4', goalId:'g4', unitId:'UM', owner:'LUM', status:'aktiv', from:m(-1), to:m(4), budget:18, title:'Zwei Personen für die Umsetzung gewinnen', desc:'Stellenprofil, Ansprache und Einarbeitung.', ergebnis:'Zwei Zusagen unterschrieben' }),
    ini({ id:'ini9', hf:'HF2', goalId:'g2', unitId:'GL', owner:'CEO', status:'geplant', from:m(1), to:m(4), budget:5, enablerId:'en7', title:'Finanzierung des Aufbaus klären', desc:'Eigenmittel, Bankrahmen und Takt der Einstellungen.', ergebnis:'Finanzierungsplan für drei Jahre' }),
    ini({ id:'ini10', hf:'HF3', goalId:'g3', unitId:'AD', owner:'LAD', status:'aktiv', from:m(-2), to:m(2), budget:6, title:'Leistungsnachweis und Rechnung vereinfachen', desc:'Eine Vorlage für Leistungsnachweise, Rechnung innert fünf Tagen.', ergebnis:'Rechnung fünf Tage nach Monatsende' }),
  ];

  const cards = [
    card({ id:'c1', title:'Tandem bei Kunde C einführen', hf:'HF1', initiativeId:'ini1', unitId:'CO', owner:'LCO', prio:'wichtig', col:'bearbeitung', created:d(-20), dueDate:monthEnd(T),
      desc:'Zweite Bezugsperson bei Kunde C vorstellen und ins Mandat einbinden.',
      aktivitaeten:[akt('a1','Bezugsperson aus dem Bereich bestimmen','LCO','done'), akt('a2','Übergabegespräch vorbereiten','B3','in-arbeit'), akt('a3','Termin mit Kunde C','LCO','offen')] }),
    card({ id:'c2', title:'Tandem bei Kunde A festigen', hf:'HF1', initiativeId:'ini1', unitId:'CO', owner:'B1', col:'qualitaet', created:d(-40), dueDate:d(5),
      desc:'Zweite Bezugsperson übernimmt den Monatsbericht.', aktivitaeten:[akt('a4','Monatsbericht gemeinsam erstellen','B1','done'), akt('a5','Rückmeldung von Kunde A einholen','B1','done')] }),
    card({ id:'c3', title:'Tandem bei Kunde D planen', hf:'HF1', initiativeId:'ini1', unitId:'CO', owner:'B4', col:'geplant', created:d(-8), dueDate:nq(20),
      desc:'Passende Person und Einstieg ins Mandat klären.', aktivitaeten:[akt('a6','Mandatslage zusammenfassen','B4','offen'), akt('a7','Vorschlag an Leitung Change','B4','offen')] }),
    card({ id:'c4', title:'Weekly im Bereich Change einführen', hf:'HF4', initiativeId:'ini2', unitId:'CO', owner:'LCO', col:'done', created:d(-60), dueDate:d(-20), completed:d(-21),
      desc:'Weekly jeden Mittwoch 30 Minuten.', aktivitaeten:[akt('a8','Termin festlegen','LCO','done'), akt('a9','Erste drei Weekly moderieren','COO','done')],
      retro:{ gut:'Kurz und verbindlich', schlecht:'Blocker wurden anfangs nicht genannt', anders:'Blocker zuerst', beschluesse:'Weekly bleibt am Mittwoch', actions:'', date:d(-21) } }),
    card({ id:'c5', title:'Monthly im Bereich Umsetzung einführen', hf:'HF4', initiativeId:'ini2', unitId:'UM', owner:'LUM', col:'bearbeitung', created:d(-25), dueDate:d(12),
      desc:'Monthly 90 Minuten mit Zahlen und Zusagen.', aktivitaeten:[akt('a10','Ablauf mit COO abstimmen','LUM','done'), akt('a11','Erstes Monthly durchführen','LUM','offen')] }),
    card({ id:'c6', title:'Board für alle freischalten', hf:'HF3', initiativeId:'ini2', unitId:'GL', owner:'COO', col:'bearbeitung', created:d(-15), dueDate:d(10),
      desc:'Zugänge, kurze Einführung, Spielregeln.', aktivitaeten:[akt('a12','Spielregeln auf einer Seite','COO','in-arbeit'), akt('a13','Einführung in beiden Bereichen','COO','offen')] }),
    card({ id:'c7', title:'Zahlenspiegel je Bereich aufbauen', hf:'HF3', initiativeId:'ini3', unitId:'GL', owner:'COO', prio:'wichtig', col:'bearbeitung', created:d(-35), dueDate:d(8),
      desc:'Umsatz, Auslastung, Marge je Bereich aus der Buchhaltung.', aktivitaeten:[akt('a14','Kostenstellen je Bereich','LAD','done'), akt('a15','Monatsauswertung bauen','COO','in-arbeit'), akt('a16','Erste Auswertung besprechen','COO','offen')] }),
    card({ id:'c8', title:'Zahlen je Kunde monatlich liefern', hf:'HF3', initiativeId:'ini3', unitId:'AD', owner:'LAD', col:'geplant', created:d(-12), dueDate:d(18),
      desc:'Stunden und Umsatz je Kunde aus der Zeiterfassung.', aktivitaeten:[akt('a17','Zeiterfassung je Kunde prüfen','LAD','offen'), akt('a18','Vorlage für den Bericht','LAD','offen')] }),
    card({ id:'c9', title:'Auftrag und Fragen für Forschung und Entwicklung', hf:'HF2', initiativeId:'ini4', unitId:'GL', owner:'CEO', prio:'wichtig', col:'bearbeitung', created:d(-14), dueDate:d(20),
      desc:'Welche Fragen soll der Bereich beantworten, wem dient er?', aktivitaeten:[akt('a19','Rückmeldungen der Schlüsselkunden sammeln','LCO','offen'), akt('a20','Entwurf Auftrag','CEO','in-arbeit')] }),
    card({ id:'c10', title:'Personen und Finanzierung für den Aufbau rechnen', hf:'HF2', initiativeId:'ini4', unitId:'GL', owner:'COO', col:'geplant', created:d(-6), dueDate:nq(10),
      desc:'Zwei Personen, Anlaufkosten, Deckung.', aktivitaeten:[akt('a21','Kostenmodell','COO','offen'), akt('a22','Varianten für die Leitung','COO','offen')] }),
    card({ id:'c11', title:'Pakete für die Umsetzungsbegleitung beschreiben', hf:'HF2', initiativeId:'ini5', unitId:'UM', owner:'U1', col:'bearbeitung', created:d(-18), dueDate:d(15),
      desc:'Drei Pakete mit Umfang und Preis.', aktivitaeten:[akt('a23','Bisherige Mandate auswerten','U1','done'), akt('a24','Paketbeschriebe','U1','in-arbeit'), akt('a25','Preise mit COO abstimmen','LUM','offen')] }),
    card({ id:'c12', title:'Übergabe Beratung an Umsetzung bei Kunde B', hf:'HF1', initiativeId:'ini5', unitId:'UM', owner:'U2', prio:'wichtig', col:'analyse', created:d(-5), dueDate:d(14),
      desc:'Umsetzungsplan für Kunde B mit dem Bereich Change.', aktivitaeten:[akt('a26','Zielbild von Change übernehmen','U2','offen'), akt('a27','Umsetzungsplan entwerfen','U2','offen')] }),
    card({ id:'c13', title:'KI-Werkzeuge für Vorbereitung und Berichte testen', hf:'HF3', initiativeId:'ini6', unitId:'CO', owner:'B2', col:'bearbeitung', created:d(-16), dueDate:d(25),
      desc:'Drei Werkzeuge an echten Mandaten erproben.', aktivitaeten:[akt('a28','Testfälle auswählen','B2','done'), akt('a29','Ergebnisse vergleichen','B5','in-arbeit')] }),
    card({ id:'c14', title:'Regeln für Kundendaten und KI', hf:'HF3', initiativeId:'ini6', unitId:'AD', owner:'LAD', col:'geplant', created:d(-10), dueDate:nq(15),
      desc:'Was darf in welche Werkzeuge, was nicht.', aktivitaeten:[akt('a30','Verträge der Kunden prüfen','LAD','offen'), akt('a31','Regeln auf einer Seite','LAD','offen')] }),
    card({ id:'c15', title:'Erstgespräche auf drei Personen verteilen', hf:'HF5', initiativeId:'ini7', unitId:'GL', owner:'CEO', col:'bearbeitung', created:d(-30), dueDate:d(30),
      desc:'Leitung Change und Beratung 1 übernehmen Erstgespräche.', aktivitaeten:[akt('a32','Leitfaden Erstgespräch','CEO','done'), akt('a33','Zwei Gespräche begleiten','LCO','in-arbeit')] }),
    card({ id:'c16', title:'Angebotsbaukasten für alle', hf:'HF5', initiativeId:'ini7', unitId:'CO', owner:'B6', col:'analyse', created:d(-4), dueDate:nq(25),
      desc:'Bausteine, mit denen alle ein Angebot schreiben können.', aktivitaeten:[akt('a34','Bestehende Angebote sammeln','B6','offen'), akt('a35','Bausteine ableiten','B6','offen')] }),
    card({ id:'c17', title:'Stellenprofil Umsetzung schreiben', hf:'HF4', initiativeId:'ini8', unitId:'UM', owner:'LUM', col:'done', created:d(-30), dueDate:d(-10), completed:d(-12),
      desc:'Profil, Aufgaben, Einarbeitung.', aktivitaeten:[akt('a36','Profil entwerfen','LUM','done'), akt('a37','Freigabe Leitung','CEO','done')] }),
    card({ id:'c18', title:'Gespräche mit Bewerbenden führen', hf:'HF4', initiativeId:'ini8', unitId:'UM', owner:'LUM', col:'bearbeitung', created:d(-9), dueDate:nq(20),
      desc:'Fünf Gespräche, zwei Zusagen.', aktivitaeten:[akt('a38','Erstgespräche','LUM','in-arbeit'), akt('a39','Fallarbeit','U1','offen')] }),
    card({ id:'c19', title:'Vorlage Leistungsnachweis', hf:'HF3', initiativeId:'ini10', unitId:'AD', owner:'LAD', col:'qualitaet', created:d(-22), dueDate:d(3),
      desc:'Eine Vorlage für alle Mandate.', aktivitaeten:[akt('a40','Vorlage entwerfen','LAD','done'), akt('a41','Mit beiden Bereichen testen','LAD','done')] }),
    card({ id:'c20', title:'Rechnungslauf auf fünf Tage verkürzen', hf:'HF3', initiativeId:'ini10', unitId:'AD', owner:'LAD', col:'geplant', created:d(-7), dueDate:nq(5),
      desc:'Ablauf vom Monatsende bis zur Rechnung.', aktivitaeten:[akt('a42','Heutigen Ablauf aufzeichnen','LAD','offen'), akt('a43','Engpässe beseitigen','LAD','offen')] }),
    card({ id:'c21', title:'Kunde D: Rechnungsdaten nachliefern', hf:'HF3', initiativeId:'ini5', unitId:'UM', owner:'U1', col:'bearbeitung', created:d(-11), dueDate:d(4),
      desc:'Stunden aus dem Oktober für die Rechnung an Kunde D.', aktivitaeten:[akt('a44','Stunden zusammentragen','U1','in-arbeit')] }),
  ];

  const eom = monthEnd(T);
  const deps = [
    // Blocker im Weekly des Bereichs Change (Pflicht aus dem Briefing)
    dep({ id:'DEP-0001', fromId:'c1', toId:'GL', toKind:'unit', type:'blockiert', identifiedIn:'weekly', identifiedAt:d(-2), neededBy:eom, status:'offen', ownerUnit:'GL',
      description:'Kunde C will nur mit dem CEO sprechen', blocker:true,
      proposal:{ ownerPerson:'CEO', text:'Zweite Bezugsperson bei Kunde C einführen', neededBy:eom } }),
    // Blocker im Weekly des Bereichs Umsetzung
    dep({ id:'DEP-0002', fromId:'c21', toId:'AD', toKind:'unit', type:'blockiert', identifiedIn:'weekly', identifiedAt:d(-3), neededBy:d(4), status:'offen', ownerUnit:'AD',
      description:'Zeiterfassung für Kunde D ist gesperrt', blocker:true }),
    // Zusagen zwischen Bereichen
    dep({ id:'DEP-0003', fromId:'c12', toId:'CO', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-12), neededBy:d(6), status:'gefaehrdet', ownerUnit:'CO', ownerPerson:'B3',
      description:'Zielbild und Übergabe Mandat Kunde B an die Umsetzung' }),
    // Change liefert die Zahlen je Kunde; nach dem Aufstieg von Change priorisiert der Bereich selbst
    dep({ id:'DEP-0004', fromId:'c7', toId:'CO', toKind:'unit', type:'liefert', identifiedIn:'weekly', identifiedAt:d(-10), neededBy:d(9), status:'gefaehrdet', ownerUnit:'CO', ownerPerson:'LCO',
      description:'Stunden und Umsatz je Kunde für den Zahlenspiegel' }),
    dep({ id:'DEP-0005', fromId:'c9', toId:'CO', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-14), neededBy:d(16), status:'vereinbart', ownerUnit:'CO', ownerPerson:'LCO',
      description:'Rückmeldungen der Schlüsselkunden für den Aufbauplan' }),
    dep({ id:'DEP-0006', fromId:'c11', toId:'c19', type:'liefert', identifiedIn:'weekly', identifiedAt:d(-20), neededBy:d(5), status:'vereinbart', ownerUnit:'AD', ownerPerson:'LAD',
      description:'Vorlage Leistungsnachweis für die Pakete' }),
    dep({ id:'DEP-0007', fromId:'c13', toId:'c14', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-9), neededBy:nq(10), status:'offen', ownerUnit:'AD', ownerPerson:'LAD',
      description:'Regeln für Kundendaten, bevor Werkzeuge an echten Mandaten laufen' }),
    dep({ id:'DEP-0008', fromId:'c2', toId:'c4', type:'liefert', identifiedIn:'weekly', identifiedAt:d(-50), neededBy:d(-25), status:'erledigt', ownerUnit:'CO', ownerPerson:'LCO',
      description:'Weekly-Termin für die Tandem-Abstimmung' }),
  ];

  // Beschlussbedarfe der Bereiche (Bereichsberichte). Instanz ergibt sich aus Typ und Stufe.
  const ressorts = {
    GL:{ period:monthKey(T), status:'amber', highlights:'Management-OS in beiden Bereichen eingeführt. Aufbauplan Forschung und Entwicklung in Arbeit.', risiken:'Akquise hängt weiterhin stark am CEO.', dismissed:[], entscheide:[] },
    CO:{ period:monthKey(T), status:'amber', highlights:'Tandem bei Kunde A läuft. Weekly jeden Mittwoch.', risiken:'Auslastung über dem Korridor, Kunde C blockiert das Tandem.', dismissed:[], entscheide:[
      { id:'e-CO-1', text:'Kunde E vor Kunde F besetzen (beide Anfragen für das erste Quartal)', type:'priorisierung', urgent:true, itemId:null, dependencyId:null, since:d(-6) },
      { id:'e-CO-2', text:'Aufstieg Change auf Stufe 2', type:'autonomie', targetAutonomy:2, urgent:false, itemId:null, dependencyId:null, since:d(-10) },
    ] },
    UM:{ period:monthKey(T), status:'green', highlights:'Stellenprofil freigegeben, Gespräche laufen.', risiken:'Übergabe Kunde B verzögert sich.', dismissed:[], entscheide:[
      { id:'e-UM-1', text:'KI-Werkzeug für Umsetzungsberichte beschaffen', type:'budget', amount:35, urgent:false, itemId:null, dependencyId:null, since:d(-4) },
    ] },
    AD:{ period:monthKey(T), status:'green', highlights:'Vorlage Leistungsnachweis fast fertig.', risiken:'', dismissed:[], entscheide:[] },
  };

  const annualEv = lastEvents(cadence, T, ['annual', 'halfyear', 'quarterly'], 1)[0];
  const decisions = [
    annualEv && { id:'dec1', date:annualEv.date, needSince:addDays(annualEv.date, -28), format:annualEv.type, tier:1, unitId:'GL', itemId:null, text:`Wegmarken beurteilt und Nein-Liste für ${Q} beschlossen`, kind:'entscheid', owner:'CEO', type:'ziel', status:'umgesetzt' },
    annualEv && { id:'dec2', date:annualEv.date, needSince:addDays(annualEv.date, -35), format:annualEv.type, tier:1, unitId:'GL', itemId:'ini1', text:'Jeder Schlüsselkunde erhält ein Tandem', kind:'entscheid', owner:'CEO', type:'priorisierung', status:'umgesetzt' },
    { id:'dec3', date:d(-45), needSince:d(-66), format:'monthly', tier:1, unitId:'GL', itemId:'ini2', text:'Weekly je Bereich am Mittwoch, Monthly am ersten Dienstag', kind:'entscheid', owner:'COO', type:'sonstiges', status:'umgesetzt' },
    { id:'dec4', date:d(-21), needSince:d(-27), format:'monthly', tier:2, unitId:'CO', itemId:'c4', text:'Blocker werden im Weekly zuerst genannt', kind:'entscheid', owner:'LCO', type:'sonstiges', status:'umgesetzt' },
    { id:'dec5', date:d(-12), needSince:d(-30), format:'weekly', tier:2, unitId:'UM', itemId:'c17', text:'Stellenprofil Umsetzung freigegeben', kind:'entscheid', owner:'CEO', type:'einstellung', status:'umgesetzt' },
  ].filter(Boolean);

  const ventures = [
    venture({ id:'v1', title:'Forschung und Entwicklung', targetUnitId:'RD', hf:'HF2', ownerUnit:'GL', sponsor:'CEO', lead:'B5', phase:'P3', phaseSince:d(-60), nextGateDue:d(80),
      problem:'Beratungswissen wird durch KI kopierbar, eigene Methoden fehlen.', solutionHypothesis:'Ein kleiner Bereich entwickelt Formate mit Wirkungsdaten für alle Bereiche.' }),
    venture({ id:'v2', title:'Executive Coaching', targetUnitId:'EC', hf:'HF2', ownerUnit:'GL', sponsor:'CEO', lead:'LCO', phase:'P1', phaseSince:d(-30), nextGateDue:d(90),
      problem:'Führungskräfte der Kunden fragen nach persönlicher Begleitung.', solutionHypothesis:'Coaching als eigener Bereich mit eigenem Angebot.' }),
    venture({ id:'v3', title:'Exclusive Circle', targetUnitId:'XC', hf:'HF1', ownerUnit:'GL', sponsor:'CEO', lead:'CEO', phase:'P1', phaseSince:d(-20), nextGateDue:d(100),
      problem:'Wiederkehrender Umsatz fehlt fast ganz.', solutionHypothesis:'Ein Kreis von Geschäftsleitungen mit Jahresbeitrag, getragen vom Coaching.' }),
    venture({ id:'v4', title:'Change Kommunikation', targetUnitId:'CK', hf:'HF2', ownerUnit:'GL', sponsor:'COO', lead:'B1', phase:'P2', phaseSince:d(-40), nextGateDue:d(110),
      problem:'Kommunikation in Veränderungen wird heute extern eingekauft.', solutionHypothesis:'Kommunikation als Bereich, der Mandate aus Change ergänzt.' }),
    venture({ id:'v5', title:'Nachwuchsprogramm', hf:'HF4', ownerUnit:'GL', sponsor:'COO', lead:'LUM', phase:'P1', phaseSince:d(-10), nextGateDue:d(120),
      problem:'Erfahrene Beratende sind schwer zu finden.', solutionHypothesis:'Eigene Nachwuchsleute über zwei Jahre ausbilden.' }),
  ];

  const quarterNo = {
    [Q]: [
      { id:'no1', text:'Keine neuen Bereiche starten' },
      { id:'no2', text:'Keine Einstellungen ausserhalb der Umsetzung' },
      { id:'no3', text:'Kein neues Angebot ohne Pilotkunden' },
    ],
    [Qprev]: [
      { id:'no4', text:'Keine Mandate unter 20 Beratungstagen' },
      { id:'no5', text:'Keine neuen Werkzeuge ausser dem Board' },
    ],
  };

  const capacity = {
    [m(0)]: { CEO:{ totalDays:20 }, COO:{ totalDays:20 }, LCO:{ totalDays:18 }, LUM:{ totalDays:20 }, LAD:{ totalDays:16 } },
    [m(1)]: { CEO:{ totalDays:14 }, COO:{ totalDays:18 }, LCO:{ totalDays:15 }, LUM:{ totalDays:20 }, LAD:{ totalDays:16 } },
  };

  const termine = [
    { date:d(8),  title:'Verwaltungsrat: Budget und Aufbauplan', tone:'coral' },
    { date:d(15), title:'Rückmeldegespräch Kunde A', tone:'amber' },
  ];
  const monthFocus = { [m(0)]: 'Tandem bei Kunde C einführen und Zahlen je Bereich liefern' };
  const strategy = {
    leitgedanke:'Breiter tragen, gemeinsam takten',
    balanceTarget:20,
    pulses:[{ id:'pulse1', date:d(-80), groups:{ leitung:{ n:2, sum:{ D1:8, D2:7, D3:8, D4:8, D5:9, D6:9 } }, organisation:{ n:9, sum:{ D1:28, D2:26, D3:22, D4:22, D5:25, D6:27 } } },
      assessment:{
        D5:{ level:'teilweise', note:'Kritik an der Akquise über den CEO wird nur im kleinen Kreis geäussert' },
        D1:{ level:'teilweise', note:'Die Leitung kennt den Engpass, die Bereiche beschreiben ihn verschieden' },
        D2:{ level:'traegt', note:'Übergaben zwischen Change und Umsetzung funktionieren meist' },
        D3:{ level:'teilweise', note:'Entwicklungszeit wird bei voller Auslastung zuerst gestrichen' },
        D4:{ level:'traegt-nicht', note:'Entscheide bleiben beim CEO liegen, siehe Engpass des Quartals' },
        D6:{ level:'teilweise', note:'Weekly und Monthly laufen, das Quartal ist noch Pflichtübung' },
      } }],
    bottlenecks:{
      [Q]:{ text:'Schlüsselkunden, Akquise und Entscheide laufen über den CEO', type:'strukturell', evidence:'55 % der Akquise beim CEO, Kunde C will nur mit dem CEO sprechen, drei offene Entscheide bei der Leitung', iniIds:['ini1', 'ini7', 'ini2'], setAt:d(-60) },
      [Qprev]:{ text:'Zahlen je Bereich fehlen', type:'operativ', evidence:'Umsatz und Auslastung je Bereich nur quartalsweise und von Hand', iniIds:['ini3'], setAt:d(-150) },
    },
    assumptions:[
      { id:'as1', text:'Schlüsselkunden akzeptieren eine zweite Bezugsperson', status:'wackelt', note:'Kunde C zögert', owner:'LCO' },
      { id:'as2', text:'Die Nachfrage nach Umsetzungsbegleitung wächst weiter', status:'gueltig', note:'', owner:'LUM' },
      { id:'as3', text:'KI senkt den Aufwand für Vorbereitung um einen Viertel', status:'wackelt', note:'Test läuft', owner:'B2' },
      { id:'as4', text:'Der Aufbau lässt sich aus dem laufenden Gewinn finanzieren', status:'wackelt', note:'Finanzierung offen', owner:'CEO' },
    ],
    environment:{
      markt:'Unternehmen kaufen Beratung kürzer und verlangen Umsetzung aus einer Hand.',
      technologie:'KI-Werkzeuge erledigen Recherche, Auswertung und Berichte in Minuten.',
      eigentuemer:'Die Eigentümer wollen wachsen, ohne die Marge unter zehn Prozent fallen zu lassen.',
    },
    budgetRequests:[
      { id:'br1', hf:'HF2', title:'Anlauf Forschung und Entwicklung', amount:180, rationale:'Aufbauplan' },
      { id:'br2', hf:'HF3', title:'KI-Werkzeuge für alle', amount:40, rationale:'KI im Beratungsalltag' },
    ],
  };
  return { goals, initiatives, cards, deps, ressorts, decisions, ventures, quarterNo, capacity, termine, monthFocus, strategy,
    sessionsText:{ weekly:'Blocker Kunde C aufgenommen. Übergabe Kunde B gefährdet.', monthly:'Zahlen je Bereich noch nicht vollständig. Auslastung Change zu hoch.', quarter:'Wegmarken beurteilt und Nein-Liste beschlossen.' } };
}

// ══ SZENARIO «IN 3 JAHREN» ═══════════════════════════════════════
function in3jahren(T, cadence, d, m, nq, Q, Qprev) {
  const goals = yearGoals(T, cadence, [
    { id:'g1', hf:'HF1', text:'Wiederkehrender Umsatz 15 Prozent, Exclusive Circle mit zwölf Mitgliedern', kpiId:'wiederkehrend', target:'15 %', status:'auf-kurs', ownerUnit:'XC', owner:'LEC', enablerId:'en11',
      ms:['Neun zahlende Mitglieder', 'Zehn zahlende Mitglieder', 'Zwölf zahlende Mitglieder', '15 Prozent wiederkehrender Umsatz'] },
    { id:'g2', hf:'HF2', text:'Acht Mandate über mehrere Bereiche', kpiId:'mehrbereich', target:'8 Mandate', status:'auf-kurs', ownerUnit:'CK', owner:'LCK',
      ms:['Bereich Kommunikation trägt sich selbst', 'Vier Mandate über mehrere Bereiche', 'Sechs Mandate über mehrere Bereiche', 'Acht Mandate über mehrere Bereiche'] },
    { id:'g3', hf:'HF3', text:'Zwei Formate mit Wirkungsdaten im Markt', kpiId:'entwicklung', target:'2 Formate', status:'gefaehrdet', ownerUnit:'RD', owner:'LRD', enablerId:'en10',
      ms:['Messkonzept für Wirkungsdaten steht', 'Erstes Format im Pilot', 'Erstes Format mit Wirkungsdaten im Markt', 'Zwei Formate mit Wirkungsdaten im Markt'], miss:{ 1:'knapp' } },
    { id:'g4', hf:'HF4', text:'Die zweite Führungsgeneration leitet die Bereiche mit', target:'3 Personen', status:'auf-kurs', ownerUnit:'GL', owner:'CEO', enablerId:'en8',
      ms:['Umsetzung in drei Teams organisiert', 'Drei Stellvertretungen benannt', 'Drei Personen übernehmen Bereichsaufgaben', 'Beteiligungsmodell beschlossen'] },
    { id:'gn1', next:true, hf:'HF1', text:'Wiederkehrender Umsatz 18 Prozent', kpiId:'wiederkehrend', target:'18 %', ownerUnit:'XC', owner:'LEC',
      ms:['15 Prozent', '16 Prozent', '17 Prozent', '18 Prozent'] },
    { id:'gn3', next:true, hf:'HF3', text:'Drei Formate mit Wirkungsdaten im Markt', kpiId:'entwicklung', target:'3 Formate', ownerUnit:'RD', owner:'LRD',
      ms:['Zweites Format ausgewertet', 'Drittes Format im Pilot', 'Drittes Format mit Wirkungsdaten', 'Drei Formate im Markt'] },
    { id:'gn4', next:true, hf:'HF4', text:'Die zweite Führungsgeneration leitet zwei Bereiche', ownerUnit:'GL', owner:'CEO', enablerId:'en8',
      ms:['Nachfolge Kommunikation geklärt', 'Erster Bereich übergeben', 'Beteiligungsmodell in Kraft', 'Zwei Bereiche übergeben'] },
    { id:'gv1', prev:true, hf:'HF1', text:'Wiederbeauftragung über 70 Prozent', kpiId:'wiederauftrag', ownerUnit:'CO', owner:'LCO',
      ms:['64 Prozent', '66 Prozent', '68 Prozent', 'über 70 Prozent'] },
    { id:'gv2', prev:true, hf:'HF4', text:'Umsetzung in drei Teams organisiert', ownerUnit:'UM', owner:'LUM',
      ms:['Teamschnitt beschlossen', 'Teamleitungen benannt', 'Zwei Teams arbeiten', 'Drei Teams arbeiten'] },
  ]);
  const initiatives = [
    ini({ id:'ini1', hf:'HF1', goalId:'g1', unitId:'XC', owner:'LEC', status:'aktiv', from:m(-3), to:m(4), budget:40, enablerId:'en11', title:'Exclusive Circle ausbauen', desc:'Vier weitere Mitglieder gewinnen.', ergebnis:'Zwölf Mitglieder' }),
    ini({ id:'ini2', hf:'HF4', goalId:'g4', unitId:'GL', owner:'CEO', status:'aktiv', from:m(-4), to:m(5), budget:60, enablerId:'en8', title:'Zweite Führungsgeneration', desc:'Drei Personen übernehmen Aufgaben der Bereichsleitungen.', ergebnis:'Drei Stellvertretungen im Einsatz' }),
    ini({ id:'ini3', mode:'morgen', hf:'HF3', goalId:'g3', unitId:'RD', owner:'LRD', status:'aktiv', from:m(-5), to:m(3), budget:90, enablerId:'en10', title:'Formate mit Wirkungsdaten', desc:'Wirkung von Workshops und Begleitungen messbar machen.', ergebnis:'Zwei Formate mit Wirkungsbericht' }),
    ini({ id:'ini4', hf:'HF2', goalId:'g2', unitId:'CK', owner:'LCK', status:'aktiv', from:m(-2), to:m(4), budget:20, title:'Kommunikation in jedem Change-Mandat', desc:'Kommunikation als fester Baustein in Change-Angeboten.', ergebnis:'Jedes zweite Change-Mandat mit Kommunikation' }),
    ini({ id:'ini5', hf:'HF4', goalId:'g4', unitId:'UM', owner:'LUM', status:'aktiv', from:m(-2), to:m(3), budget:15, title:'Einarbeitung in drei Teams vereinheitlichen', desc:'Gleiche Einarbeitung für alle Teams.', ergebnis:'Einarbeitung in vier Wochen' }),
    ini({ id:'ini6', hf:'HF2', goalId:'g2', unitId:'CO', owner:'LCO', status:'aktiv', from:m(-1), to:m(5), budget:25, title:'Mandate über mehrere Bereiche', desc:'Change, Umsetzung und Kommunikation gemeinsam anbieten.', ergebnis:'Zehn Mandate über mehrere Bereiche' }),
    ini({ id:'ini7', hf:'HF4', goalId:'g4', unitId:'GL', owner:'COO', status:'geplant', from:m(1), to:m(6), budget:30, enablerId:'en13', title:'Beteiligungsmodell für Bereichsverantwortliche', desc:'Beteiligung am Ergebnis des eigenen Bereichs.', ergebnis:'Modell beschlossen' }),
    ini({ id:'ini8', hf:'HF4', goalId:'g4', unitId:'AD', owner:'LAD', status:'aktiv', from:m(-3), to:m(3), budget:20, enablerId:'en12', title:'Rekrutierung als fester Ablauf', desc:'Von der Ansprache bis zur Einarbeitung.', ergebnis:'Ablauf in allen Bereichen genutzt' }),
    ini({ id:'ini9', mode:'morgen', hf:'HF3', goalId:'g3', unitId:'EC', owner:'LEC', status:'aktiv', from:m(-2), to:m(4), budget:12, title:'Coaching-Angebot für zweite Führungsebene', desc:'Paket für neue Führungskräfte der Kunden.', ergebnis:'Paket mit drei Pilotkunden' }),
  ];
  const cards = [
    card({ id:'c1', title:'Vier Kandidaten für den Circle ansprechen', hf:'HF1', initiativeId:'ini1', unitId:'XC', owner:'LEC', col:'bearbeitung', created:d(-20), dueDate:d(20), aktivitaeten:[akt('a1','Liste abstimmen','LEC','done'), akt('a2','Gespräche führen','C1','in-arbeit')] }),
    card({ id:'c2', title:'Jahresprogramm des Circle', hf:'HF1', initiativeId:'ini1', unitId:'XC', owner:'C1', col:'geplant', created:d(-8), dueDate:nq(10), aktivitaeten:[akt('a3','Themen sammeln','C1','offen'), akt('a4','Gäste anfragen','LEC','offen')] }),
    card({ id:'c3', title:'Stellvertretung Change einarbeiten', hf:'HF4', initiativeId:'ini2', unitId:'CO', owner:'LCO', col:'bearbeitung', created:d(-30), dueDate:d(25), aktivitaeten:[akt('a5','Aufgaben übergeben','LCO','in-arbeit'), akt('a6','Monthly moderieren','B1','offen')] }),
    card({ id:'c4', title:'Stellvertretung Umsetzung einarbeiten', hf:'HF4', initiativeId:'ini2', unitId:'UM', owner:'LUM', col:'bearbeitung', created:d(-25), dueDate:d(30), aktivitaeten:[akt('a7','Aufgaben übergeben','LUM','in-arbeit'), akt('a8','Weekly Team 1 übernehmen','T1','done')] }),
    card({ id:'c5', title:'Wirkungsmessung Workshop-Format', hf:'HF3', initiativeId:'ini3', unitId:'RD', owner:'F1', col:'qualitaet', created:d(-40), dueDate:d(6), aktivitaeten:[akt('a9','Messpunkte festlegen','F1','done'), akt('a10','Erste Auswertung','LRD','done')] }),
    card({ id:'c6', title:'Wirkungsbericht für Kunden', hf:'HF3', initiativeId:'ini3', unitId:'RD', owner:'LRD', col:'bearbeitung', created:d(-15), dueDate:d(18), aktivitaeten:[akt('a11','Vorlage','LRD','in-arbeit'), akt('a12','Test mit Kunde A','B2','offen')] }),
    card({ id:'c7', title:'Kommunikationsbaustein im Change-Angebot', hf:'HF2', initiativeId:'ini4', unitId:'CK', owner:'K1', col:'done', created:d(-35), dueDate:d(-5), completed:d(-6), aktivitaeten:[akt('a13','Baustein schreiben','K1','done')] }),
    card({ id:'c8', title:'Drei Mandate gemeinsam mit Change', hf:'HF2', initiativeId:'ini4', unitId:'CK', owner:'LCK', col:'bearbeitung', created:d(-12), dueDate:nq(15), aktivitaeten:[akt('a14','Mandate auswählen','LCK','done'), akt('a15','Kickoff mit Change','K2','offen')] }),
    card({ id:'c9', title:'Einarbeitungsplan für alle Teams', hf:'HF4', initiativeId:'ini5', unitId:'UM', owner:'T2', col:'geplant', created:d(-9), dueDate:d(28), aktivitaeten:[akt('a16','Pläne der Teams vergleichen','T2','offen'), akt('a17','Gemeinsamer Plan','T3','offen')] }),
    card({ id:'c10', title:'Angebot über drei Bereiche für Kunde E', hf:'HF1', initiativeId:'ini6', unitId:'CO', owner:'B4', prio:'wichtig', col:'bearbeitung', created:d(-10), dueDate:d(12), aktivitaeten:[akt('a18','Angebot Change','B4','done'), akt('a19','Teil Umsetzung','T1','in-arbeit'), akt('a20','Teil Kommunikation','K3','offen')] }),
    card({ id:'c11', title:'Varianten Beteiligungsmodell', hf:'HF4', initiativeId:'ini7', unitId:'GL', owner:'COO', col:'analyse', created:d(-5), dueDate:nq(30), aktivitaeten:[akt('a21','Modelle anderer Firmen','COO','offen'), akt('a22','Steuerliche Fragen','LAD','offen')] }),
    card({ id:'c12', title:'Rekrutierungsablauf in allen Bereichen', hf:'HF4', initiativeId:'ini8', unitId:'AD', owner:'LAD', col:'bearbeitung', created:d(-28), dueDate:d(15), aktivitaeten:[akt('a23','Ablauf beschreiben','LAD','done'), akt('a24','Mit allen Bereichen testen','LAD','in-arbeit')] }),
    card({ id:'c13', title:'Coaching-Paket für neue Führungskräfte', hf:'HF3', initiativeId:'ini9', unitId:'EC', owner:'C2', col:'bearbeitung', created:d(-14), dueDate:d(22), aktivitaeten:[akt('a25','Paket beschreiben','C2','in-arbeit'), akt('a26','Drei Pilotkunden','LEC','offen')] }),
    card({ id:'c14', title:'Team 3: Mandat Kunde F übernehmen', hf:'HF1', initiativeId:'ini5', unitId:'UM', owner:'T3', col:'bearbeitung', created:d(-6), dueDate:d(9), aktivitaeten:[akt('a27','Übergabe von Change','T3','in-arbeit')] }),
  ];
  const deps = [
    dep({ id:'DEP-0001', fromId:'c10', toId:'CK', toKind:'unit', type:'blockiert', identifiedIn:'weekly', identifiedAt:d(-2), neededBy:d(7), status:'offen', ownerUnit:'CK', description:'Teil Kommunikation für Kunde E fehlt', blocker:true }),
    dep({ id:'DEP-0002', fromId:'c14', toId:'CO', toKind:'unit', type:'blockiert', identifiedIn:'weekly', identifiedAt:d(-1), neededBy:d(5), status:'offen', ownerUnit:'CO', description:'Zielbild Kunde F nicht übergeben', blocker:true }),
    dep({ id:'DEP-0003', fromId:'c6', toId:'CO', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-15), neededBy:d(10), status:'gefaehrdet', ownerUnit:'CO', ownerPerson:'B2', description:'Testkunde für den Wirkungsbericht' }),
    dep({ id:'DEP-0004', fromId:'c2', toId:'RD', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-8), neededBy:d(20), status:'gefaehrdet', ownerUnit:'RD', ownerPerson:'LRD', description:'Wirkungsdaten für das Jahresprogramm des Circle' }),
    dep({ id:'DEP-0005', fromId:'c8', toId:'c7', type:'liefert', identifiedIn:'weekly', identifiedAt:d(-30), neededBy:d(-6), status:'erledigt', ownerUnit:'CK', ownerPerson:'K1', description:'Kommunikationsbaustein' }),
    dep({ id:'DEP-0006', fromId:'c9', toId:'AD', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-9), neededBy:d(25), status:'vereinbart', ownerUnit:'AD', ownerPerson:'LAD', description:'Einarbeitungsunterlagen aus dem Rekrutierungsablauf' }),
    dep({ id:'DEP-0007', fromId:'c3', toId:'EC', toKind:'unit', type:'liefert', identifiedIn:'monthly', identifiedAt:d(-20), neededBy:d(30), status:'vereinbart', ownerUnit:'EC', ownerPerson:'LEC', description:'Coaching für die Stellvertretung Change' }),
  ];
  const ressorts = {
    GL:{ period:monthKey(T), status:'green', highlights:'Sechs Bereiche aktiv, 38 Personen.', risiken:'Zweite Führungsgeneration noch dünn.', dismissed:[], entscheide:[
      { id:'e-GL-1', text:'Beteiligungsmodell für Bereichsverantwortliche ausarbeiten lassen', type:'sonstiges', urgent:false, itemId:'ini7', dependencyId:null, since:d(-5) },
    ] },
    CO:{ period:monthKey(T), status:'green', highlights:'Wiederbeauftragung bei 72 Prozent.', risiken:'', dismissed:[], entscheide:[
      { id:'e-CO-1', text:'Kunde E vor Kunde B besetzen', type:'priorisierung', urgent:true, itemId:null, dependencyId:null, since:d(-3) },
    ] },
    UM:{ period:monthKey(T), status:'green', highlights:'Drei Teams arbeiten selbständig.', risiken:'Einarbeitung uneinheitlich.', dismissed:[], entscheide:[
      { id:'e-UM-1', text:'Weiterbildung Moderation für Team 2', type:'budget', amount:15, urgent:false, itemId:null, dependencyId:null, since:d(-6) },
    ] },
    CK:{ period:monthKey(T), status:'green', highlights:'Bereich trägt sich.', risiken:'', dismissed:[], entscheide:[] },
    EC:{ period:monthKey(T), status:'green', highlights:'Coaching ausgelastet.', risiken:'', dismissed:[], entscheide:[] },
    XC:{ period:monthKey(T), status:'amber', highlights:'Acht Mitglieder.', risiken:'Gewinnung langsamer als geplant.', dismissed:[], entscheide:[] },
    RD:{ period:monthKey(T), status:'amber', highlights:'Erstes Format gemessen.', risiken:'Testkunde fehlt.', dismissed:[], entscheide:[] },
    AD:{ period:monthKey(T), status:'green', highlights:'Rekrutierungsablauf im Test.', risiken:'', dismissed:[], entscheide:[] },
  };
  const ev = lastEvents(cadence, T, ['annual', 'halfyear', 'quarterly'], 1)[0];
  const decisions = [
    ev && { id:'dec1', date:ev.date, needSince:addDays(ev.date, -6), format:ev.type, tier:1, unitId:'GL', itemId:null, text:`Wegmarken beurteilt und Nein-Liste für ${Q} beschlossen`, kind:'entscheid', owner:'CEO', type:'ziel', status:'umgesetzt' },
    { id:'dec2', date:d(-60), needSince:d(-64), format:'quarterly', tier:1, unitId:'GL', itemId:null, text:'Aufstieg Umsetzung auf Stufe 2', kind:'entscheid', owner:'CEO', type:'autonomie', status:'umgesetzt' },
    { id:'dec3', date:d(-40), needSince:d(-45), format:'monthly', tier:2, unitId:'CO', itemId:null, text:'Kunde A erhält ein Mandat über drei Bereiche', kind:'entscheid', owner:'LCO', type:'priorisierung', status:'umgesetzt' },
    { id:'dec4', date:d(-20), needSince:d(-23), format:'monthly', tier:2, unitId:'CK', itemId:'c7', text:'Kommunikationsbaustein fest im Change-Angebot', kind:'entscheid', owner:'LCK', type:'freigabe', status:'umgesetzt' },
    { id:'dec5', date:d(-10), needSince:d(-12), format:'weekly', tier:2, unitId:'UM', itemId:'c9', text:'Einarbeitung in allen Teams gleich', kind:'entscheid', owner:'LUM', type:'sonstiges', status:'offen', dueDate:d(28) },
  ].filter(Boolean);
  const ventures = [
    venture({ id:'v1', title:'Forschung und Entwicklung', targetUnitId:'RD', hf:'HF2', ownerUnit:'GL', sponsor:'CEO', lead:'LRD', phase:'P5', status:'umgewandelt', phaseSince:d(-700), nextGateDue:null, convertedAt:d(-700) }),
    venture({ id:'v2', title:'Executive Coaching', targetUnitId:'EC', hf:'HF2', ownerUnit:'GL', sponsor:'CEO', lead:'LEC', phase:'P5', status:'umgewandelt', phaseSince:d(-600), nextGateDue:null, convertedAt:d(-600) }),
    venture({ id:'v3', title:'Exclusive Circle', targetUnitId:'XC', hf:'HF1', ownerUnit:'GL', sponsor:'CEO', lead:'LEC', phase:'P5', status:'umgewandelt', phaseSince:d(-400), nextGateDue:null, convertedAt:d(-400) }),
    venture({ id:'v4', title:'Change Kommunikation', targetUnitId:'CK', hf:'HF2', ownerUnit:'GL', sponsor:'COO', lead:'LCK', phase:'P5', status:'umgewandelt', phaseSince:d(-500), nextGateDue:null, convertedAt:d(-500) }),
    venture({ id:'v5', title:'Nachwuchsprogramm', hf:'HF4', ownerUnit:'AD', sponsor:'COO', lead:'LAD', phase:'P3', phaseSince:d(-90), nextGateDue:d(90),
      problem:'Erfahrene Beratende sind schwer zu finden.', solutionHypothesis:'Eigene Nachwuchsleute über zwei Jahre ausbilden.' }),
    venture({ id:'v6', title:'Wirkungsdaten als Abonnement', hf:'HF1', ownerUnit:'RD', sponsor:'COO', lead:'F1', phase:'P1', phaseSince:d(-15), nextGateDue:d(100),
      problem:'Kunden wollen die Wirkung laufend sehen.', solutionHypothesis:'Quartalsbericht zur Wirkung als Abonnement.' }),
    venture({ id:'v7', title:'Format für Verwaltungsräte', hf:'HF5', ownerUnit:'EC', sponsor:'CEO', lead:'LEC', phase:'P2', phaseSince:d(-45), nextGateDue:d(110),
      problem:'Verwaltungsräte der Kunden fragen nach Begleitung.', solutionHypothesis:'Halbtägiges Format für Verwaltungsräte.' }),
  ];
  const quarterNo = {
    [Q]: [
      { id:'no1', text:'Kein siebter Bereich' },
      { id:'no2', text:'Keine Mandate ohne Wirkungsmessung' },
      { id:'no3', text:'Keine Einstellung ohne Einarbeitungsplan' },
    ],
    [Qprev]: [{ id:'no4', text:'Keine neuen Kunden im grössten Segment' }],
  };
  const capacity = { [m(0)]: { CEO:{ totalDays:18 }, COO:{ totalDays:20 } } };
  const termine = [{ date:d(9), title:'Verwaltungsrat: Beteiligungsmodell und Horizont-Abgleich', tone:'coral' }];
  const monthFocus = { [m(0)]: 'Zweite Führungsgeneration einarbeiten' };
  const strategy = {
    leitgedanke:'Autonome Bereiche, gemeinsame Firma',
    balanceTarget:20,
    pulses:[{ id:'pulse1', date:d(-80), groups:{ leitung:{ n:2, sum:{ D1:8, D2:8, D3:8, D4:9, D5:8, D6:8 } }, organisation:{ n:30, sum:{ D1:117, D2:108, D3:105, D4:120, D5:114, D6:111 } } },
      assessment:{ D5:{ level:'traegt', note:'' }, D1:{ level:'traegt', note:'' }, D2:{ level:'traegt', note:'' },
        D3:{ level:'teilweise', note:'Forschung und Entwicklung steht bei Engpässen in der Umsetzung unter Druck' }, D4:{ level:'traegt', note:'' }, D6:{ level:'traegt', note:'' } } }],
    bottlenecks:{
      [Q]:{ text:'Neue Personen brauchen zu lange bis zur Selbständigkeit', type:'operativ', evidence:'Einarbeitung dauert in der Umsetzung zwölf Wochen, Ziel sind vier', iniIds:['ini5', 'ini8'], setAt:d(-60) },
    },
    assumptions:[
      { id:'as1', text:'Bereiche auf Stufe 3 brauchen kaum Leitung', status:'gueltig', note:'', owner:'COO' },
      { id:'as2', text:'Wiederkehrende Beiträge wachsen ohne zusätzliche Personen', status:'wackelt', note:'Circle wächst langsamer', owner:'LEC' },
    ],
    environment:{
      markt:'Kunden kaufen Wirkung statt Tage.',
      technologie:'KI liefert Standardberatung fast kostenlos.',
      eigentuemer:'Die Eigentümer wollen die Firma unabhängig von der Gründergeneration.',
    },
    budgetRequests:[{ id:'br1', hf:'HF4', title:'Beteiligungsmodell', amount:300, rationale:'Bereichsverantwortliche halten' }],
  };
  return { goals, initiatives, cards, deps, ressorts, decisions, ventures, quarterNo, capacity, termine, monthFocus, strategy,
    sessionsText:{ weekly:'Zwei Blocker zwischen Bereichen aufgenommen.', monthly:'Alle Bereiche im Korridor.', quarter:'Horizont-Abgleich vorbereitet.' } };
}

// ══ AUFBAU ═══════════════════════════════════════════════════════
export function buildDemo(T, cadence = DEFAULT_CADENCE, scenario = 'heute') {
  const d = (n) => addDays(T, n);
  const m = (n) => monthKey(addMonths(T, n));
  const nq = (n) => addDays(quarterStart(T, 1), n);
  const Q = quarterLabel(T), Qprev = quarterLabel(addMonths(T, -3)), Qprev2 = quarterLabel(addMonths(T, -6));
  const S = (scenario === 'in3jahren' ? in3jahren : heute)(T, cadence, d, m, nq, Q, Qprev, Qprev2);
  const org = companyOrg(scenario);
  const kpis = kpisFor(scenario);
  const PY = planningYear(cadence, T);
  const gl = org.persons.filter(p => p.gl).map(p => p.id);

  // Sitzungen und Check-out-Werte relativ zum Stichtag
  const evQ = lastEvents(cadence, T, ['quarterly', 'halfyear', 'annual'], 2);
  const sessions = [
    ...evQ.map((e, i) => ({ id:`ses-q${i}`, type:e.type, date:e.date, participants:gl, highlights: i === evQ.length - 1 ? S.sessionsText.quarter : 'Ziele des Quartals beurteilt.', decisions:'', open:'', score: 6 + i * 0.4 })),
    { id:'ses-m', type:'monthly', date:d(-20), participants:gl, highlights:S.sessionsText.monthly, decisions:'', open:'', score:null },
    { id:'ses-w', type:'weekly', date:d(-7), participants:gl, highlights:S.sessionsText.weekly, decisions:'', open:'', score:null },
  ].sort((a, b) => a.date.localeCompare(b.date));
  const scores = evQ.map((e, i) => {
    const vals = Object.fromEntries(gl.map((p, j) => [p, 6 + i * 0.5 + j * 0.5]));
    return { id:`sc${i}`, date:e.date, quarter:quarterLabel(e.date), format:e.type, vals, avg:Object.values(vals).reduce((a, b) => a + b, 0) / gl.length, context:'Check-out' };
  });

  const past = lastEvents(cadence, T, portfolioReviewTypes(cadence), 2);
  const halfYearReviews = past.map((e, idx) => ({ id:`hy${idx + 1}`, period:periodOfEvent(e), date:e.date, source:e.type,
    portfolioDecisions:S.initiatives.filter(i => i.status === 'aktiv').map(i => ({ initiativeId:i.id, decision:'weiter', rationale:'' })),
    resourceNotes:'', collaborationNotes:'', boardReportDraft:'' }));

  const nextQ = nextEvent(cadence, d(1), ['quarterly', 'halfyear', 'annual']);
  const termine = [...S.termine, nextQ && { date:nextQ.date, title:'Nächstes Quartal', type:nextQ.type, tone:'teal' }].filter(Boolean);

  const annualStrategy = {
    year:PY, leitgedanke:S.strategy.leitgedanke, hfReview:{},
    assumptions:S.strategy.assumptions.map(a => ({ ...a, updatedAt:d(-25) })),
    environment:S.strategy.environment, environmentUpdatedAt:d(-20),
    goals:S.goals, budgetRequests:S.strategy.budgetRequests, portfolioMatrix:{},
    hfConfirmed:Object.fromEntries(org.hfs.map(h => [h.id, true])), capabilityTopics:[],
    horizons:horizons(scenario), enablers:enablers(scenario, d),
    bottlenecks:S.strategy.bottlenecks || {}, balanceTarget:S.strategy.balanceTarget ?? 20, pulses:S.strategy.pulses || [],
  };

  return {
    scenario, org, kpis,
    initiatives:S.initiatives, cards:S.cards.map(c => ({ ...c, hf: S.initiatives.find(i => i.id === c.initiativeId)?.hf || c.hf })), sessions, scores, capacity:S.capacity, ressorts:S.ressorts,
    annualStrategy, halfYearReviews, termine, monthFocus:S.monthFocus,
    teilstrategien:[], deps:S.deps, decisions:S.decisions.map(normalizeDecision),
    tsReviews:[], annualReviews:[], agendaItems:[], ventures:S.ventures, quarterNo:S.quarterNo,
  };
}

// Kompatibel zum Aufruf aus v10: Szenario aus dem Speicher.
export function buildDemoData(T, cadence = DEFAULT_CADENCE, scenario = 'heute') { return buildDemo(T, cadence, scenario); }
