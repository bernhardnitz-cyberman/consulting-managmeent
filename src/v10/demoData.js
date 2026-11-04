import { addDays, addMonths, monthKey, quarterLabel, makeISO, CONFIG } from './config.js';
import { DEFAULT_CADENCE, lastEvents, nextEvent, periodOfEvent, planningYear, portfolioReviewTypes } from './cadence.js';

// ══ BEISPIELDATEN «Energie Musterregion AG» ══════════════════════
// Fiktiv und anonymisiert. Alle Daten relativ zum Stichtag, keine festen Jahreszahlen.
// Wird nur beim ersten Laden (oder nach «Demo zurücksetzen») verwendet.

const ALL_TRUE = { understood:true, documented:true, decision:true, delegation:true, nextSteps:true, risks:true, communication:true };
const qAll = (ids) => Object.fromEntries(ids.map(id => [id, { ...ALL_TRUE }]));

export function buildDemoData(T, cadence = DEFAULT_CADENCE) {
  const d = (n) => addDays(T, n);
  const m = (n) => monthKey(addMonths(T, n));
  const PY = planningYear(cadence, T);
  const persons = ['CEO', 'NE', 'EP', 'MK', 'FD'];

  // ── Jahresstrategie (Planungsjahr) ──
  const goals = [
    { id:'g1',  hf:'HF1', text:'Netzentwicklungsplan 2030 vom Verwaltungsrat verabschiedet', kpiId:'netzinv',    target:'Investitionen 90–105 % vom Plan', status:'auf-kurs' },
    { id:'g2',  hf:'HF1', text:'Smart-Meter-Quote auf Kurs zur gesetzlichen Vorgabe (80 %)',  kpiId:'smartmeter', target:'≥ 65 % Ende Planungsjahr',      status:'gefaehrdet' },
    { id:'g3',  hf:'HF1', text:'Versorgungsqualität halten',                                  kpiId:'saidi',      target:'SAIDI ≤ 15 Min.',               status:'auf-kurs' },
    { id:'g4',  hf:'HF2', text:'Zubau erneuerbare Leistung auf Gemeindeliegenschaften',        kpiId:'zubau',      target:'≥ 5 MW',                       status:'gefaehrdet' },
    { id:'g5',  hf:'HF2', text:'Grundsatzentscheid Wärmeverbund Zentrum gefällt',              kpiId:'',           target:'Entscheid VR',                 status:'offen' },
    { id:'g6',  hf:'HF3', text:'LEG-Produkt mit drei Pilotgemeinschaften im Markt',            kpiId:'kunden',     target:'3 Verträge',                   status:'auf-kurs' },
    { id:'g7',  hf:'HF3', text:'Szenarioplan Marktöffnung liegt GL und VR vor',                kpiId:'',           target:'Bericht an VR',                status:'auf-kurs' },
    { id:'g8',  hf:'HF4', text:'Effizienzziel für Stromlieferanten erfüllt',                   kpiId:'effizienz',  target:'100 % Jahresziel',             status:'gefaehrdet' },
    { id:'g9',  hf:'HF4', text:'Beschaffung Grundversorgung Folgejahr abgesichert',            kpiId:'beschaffung',target:'≥ 90 % bis Tarifkalkulation',  status:'auf-kurs' },
    { id:'g10', hf:'HF5', text:'Cyber-Resilienz der Netzleitstelle nachgewiesen',              kpiId:'cyber',      target:'0 kritische Vorfälle, Übung bestanden', status:'auf-kurs' },
    { id:'g11', hf:'HF5', text:'Fachkräftelücke Technik verkleinert',                          kpiId:'fachstellen',target:'≤ 2 offene Stellen > 90 Tage', status:'gefaehrdet' },
  ];

  const initiatives = [
    { id:'ini1',  hf:'HF1', goalId:'g1',  title:'Netzentwicklungsplan 2030 aktualisieren',               owner:'NE',  status:'aktiv',    from:m(-8),  to:m(4),  budget:180,  desc:'Netzplanung auf dezentrale Einspeisung, Wärmepumpen und E-Mobilität ausrichten.', ergebnis:'Vom VR verabschiedeter Netzentwicklungsplan mit Investitionspfad' },
    { id:'ini2',  hf:'HF1', goalId:'g2',  title:'Smart-Meter-Rollout Etappe 3',                          owner:'NE',  status:'aktiv',    from:m(-10), to:m(12), budget:2400, desc:'Rollout in den verbleibenden Netzgebieten, Datenqualität sichern.', ergebnis:'Gesetzliche Zielquote erreichbar' },
    { id:'ini3',  hf:'HF2', goalId:'g4',  title:'PV-Ausbau auf Gemeindeliegenschaften',                  owner:'EP',  status:'aktiv',    from:m(-6),  to:m(10), budget:1200, desc:'Dachflächen der Eigentümergemeinden systematisch erschliessen.', ergebnis:'Ausbauprogramm mit Etappen und Finanzierung' },
    { id:'ini4',  hf:'HF2', goalId:'g5',  title:'Wärmeverbund Zentrum: Machbarkeit',                     owner:'EP',  status:'geplant',  from:m(1),   to:m(7),  budget:150,  desc:'Wärmebedarf, Quellen und Wirtschaftlichkeit klären.', ergebnis:'Entscheidungsgrundlage für den VR' },
    { id:'ini5',  hf:'HF3', goalId:'g6',  title:'Produkt für lokale Elektrizitätsgemeinschaften entwickeln', owner:'MK', status:'aktiv', from:m(-4),  to:m(6),  budget:220,  desc:'Angebot für LEG: Messung, Abrechnung, Beratung.', ergebnis:'Marktreifes Produkt mit Pilotkunden' },
    { id:'ini6',  hf:'HF3', goalId:'g7',  title:'Szenarien Marktöffnung: Auswirkungen auf Grundversorgung', owner:'CEO', status:'aktiv', from:m(-3),  to:m(5),  budget:60,   desc:'Szenarien zum Stromabkommen Schweiz–EU (offen, kein Beschluss) und deren Wirkung auf Kundenbasis und Ertrag.', ergebnis:'Szenarioplan mit Frühindikatoren' },
    { id:'ini7',  hf:'HF4', goalId:'g8',  title:'Effizienzziel Stromlieferanten erfüllen',               owner:'MK',  status:'aktiv',    from:m(-9),  to:m(3),  budget:350,  desc:'Massnahmenportfolio und Nachweise für das gesetzliche Effizienzziel.', ergebnis:'Zielerreichung mit Nachweisen' },
    { id:'ini10', hf:'HF4', goalId:'g9',  title:'Beschaffungsstrategie Grundversorgung',                  owner:'EP',  status:'aktiv',    from:m(-7),  to:m(2),  budget:40,   desc:'Tranchenbeschaffung und Risikolimiten für die Grundversorgung.', ergebnis:'Abgesicherte Beschaffung Folgejahr' },
    { id:'ini11', hf:'HF4', goalId:'',    title:'Eigentümerstrategie weiterentwickeln',                   owner:'CEO', status:'aktiv',    from:m(-2),  to:m(6),  budget:30,   desc:'Erwartungen der Gemeinden und des Kantons klären und dokumentieren.', ergebnis:'Aktualisierte Eigentümerstrategie' },
    { id:'ini8',  hf:'HF5', goalId:'g10', title:'Cyber-Resilienz Netzleitstelle',                         owner:'FD',  status:'aktiv',    from:m(-8),  to:m(4),  budget:480,  desc:'Segmentierung, Überwachung und Krisenorganisation für die kritische Infrastruktur.', ergebnis:'Geprüfte Resilienz, bestandene Krisenübung' },
    { id:'ini9',  hf:'HF5', goalId:'g11', title:'Fachkräfte sichern: Arbeitgeberprofil Technik',          owner:'CEO', status:'pausiert', from:m(-5),  to:m(7),  budget:90,   desc:'Arbeitgeberauftritt für Netzelektrikerinnen und Netzelektriker, Lernende und Quereinsteigende.', ergebnis:'Kampagne und Rekrutierungsprozess' },
  ].map(i => ({ ...i, created: addDays(`${i.from}-01`, 0), completed:null }));

  const akt = (id, title, owner, col, effort = 1) => ({ id, title, owner, col, effort });
  const card = (o) => ({ qChecks:{}, retro:null, log:[{ date:o.created, action:'Erstellt', by:o.owner }], completed:null, ...o });

  const cards = [
    card({ id:'c1', title:'Netzentwicklungsplan: Lastflussanalyse PV-Szenarien', hf:'HF1', initiativeId:'ini1', owner:'NE', prio:'wichtig', swimlane:'gemeinsam', col:'bearbeitung', effort:4, created:d(-40),
      desc:'Drei Ausbauszenarien für PV und Wärmepumpen im Netzmodell rechnen',
      aktivitaeten:[akt('a1','Szenarien mit EP abstimmen','NE','done',0.5), akt('a2','Lastfluss Netzebene 5 und 7 rechnen','NE','in-arbeit',2), akt('a3','Engpässe priorisieren','NE','offen',1), akt('a4','Investitionsbedarf grob schätzen','FD','offen',0.5)] }),
    card({ id:'c2', title:'PV-Anschlussgesuche: Bearbeitungsprozess vereinfachen', hf:'HF1', initiativeId:'ini1', owner:'NE', prio:'wichtig', swimlane:'bereichsspezifisch', col:'analyse', effort:3, created:d(-12),
      desc:'Durchlaufzeit von Anschlussgesuchen halbieren, Netzanschluss-Engpass entschärfen',
      aktivitaeten:[akt('a5','Rückstau und Durchlaufzeiten auswerten','NE','in-arbeit',1), akt('a6','Standardfälle für Schnellverfahren definieren','NE','offen',1), akt('a7','Online-Formular mit MK abstimmen','MK','offen',0.5)] }),
    card({ id:'c3', title:'Smart Meter: Ausschreibung Montagepartner Etappe 3', hf:'HF1', initiativeId:'ini2', owner:'NE', prio:'wichtig', swimlane:'bereichsspezifisch', col:'geplant', effort:2, created:d(-20),
      desc:'Montagekapazität für die Etappe 3 sichern',
      aktivitaeten:[akt('a8','Leistungsverzeichnis erstellen','NE','offen',1), akt('a9','Beschaffungsrecht prüfen','FD','offen',0.5)] }),
    card({ id:'c4', title:'Winterversorgung: Notfallkonzept Strommangellage aktualisieren', hf:'HF1', initiativeId:'ini1', owner:'NE', prio:'wichtig', swimlane:'gemeinsam', col:'qualitaet', effort:2, created:d(-50),
      desc:'Abschaltpläne, Kommunikation und Kontingentierung vor dem Winter überprüfen',
      aktivitaeten:[akt('a10','Abschaltpläne mit Netzleitstelle prüfen','NE','done',1), akt('a11','Kommunikationsmittel aktualisieren','MK','done',0.5)],
      qChecks:{ CEO:{ ...ALL_TRUE, communication:false }, NE:{ ...ALL_TRUE }, EP:{ understood:true, documented:true }, MK:{ understood:true }, FD:{} } }),
    card({ id:'c5', title:'Dachflächenpotenzial Gemeindeliegenschaften erheben', hf:'HF2', initiativeId:'ini3', owner:'EP', prio:'wichtig', swimlane:'bereichsspezifisch', col:'done', effort:3, created:d(-90), completed:d(-30),
      desc:'Potenzial auf 46 Gemeindedächern bewertet',
      aktivitaeten:[akt('a12','Solarkataster auswerten','EP','done',1), akt('a13','Statik-Vorabklärung','EP','done',1), akt('a14','Priorisierung mit Gemeinden','CEO','done',1)],
      qChecks: qAll(persons),
      retro:{ gut:'Gute Datenbasis aus dem Solarkataster', schlecht:'Statik-Unterlagen der Gemeinden lückenhaft', anders:'Gemeinden früher einbeziehen', beschluesse:'Etappe 1 mit 8 Objekten starten', actions:'Finanzierungsmodell mit FD ausarbeiten', date:d(-30) } }),
    card({ id:'c17', title:'PV Gemeindeliegenschaften Etappe 1: Anlagen ausschreiben', hf:'HF2', initiativeId:'ini3', owner:'EP', prio:'mittel', swimlane:'bereichsspezifisch', col:'bearbeitung', effort:2, created:d(-22),
      desc:'Ausschreibung für die ersten acht Dachanlagen',
      aktivitaeten:[akt('a40','Leistungsbeschrieb erstellen','EP','done',1), akt('a41','Netzanschluss mit NE klären','NE','in-arbeit',0.5)] }),
    card({ id:'c6', title:'Wärmeverbund: Wärmebedarfsanalyse Zentrum', hf:'HF2', initiativeId:'ini4', owner:'EP', prio:'mittel', swimlane:'bereichsspezifisch', col:'analyse', effort:2, created:d(-5),
      desc:'Wärmebedarf und mögliche Ankerkunden im Zentrum erheben',
      aktivitaeten:[akt('a15','Gebäudedaten anfordern','EP','offen',0.5), akt('a16','Ankerkunden ansprechen','MK','offen',1)] }),
    card({ id:'c7', title:'Beschaffung Folgejahr: letzte Tranche Grundversorgung platzieren', hf:'HF4', initiativeId:'ini10', owner:'EP', prio:'wichtig', swimlane:'ceo', col:'qualitaet', effort:2, created:d(-25),
      desc:'Restmenge für die Grundversorgung absichern, Entscheid beim CEO',
      aktivitaeten:[akt('a17','Marktpreise und Risikolimiten prüfen','EP','done',0.5), akt('a18','Antrag an CEO','EP','done',0.5)],
      qChecks:{ CEO:{ understood:true, decision:true }, EP:{ ...ALL_TRUE }, NE:{}, MK:{}, FD:{ understood:true, risks:true } } }),
    card({ id:'c8', title:'LEG-Produkt: Pilotgemeinschaften gewinnen', hf:'HF3', initiativeId:'ini5', owner:'MK', prio:'wichtig', swimlane:'gemeinsam', col:'bearbeitung', effort:3, created:d(-30),
      desc:'Drei Pilotgemeinschaften für das LEG-Angebot gewinnen',
      aktivitaeten:[akt('a19','Interessenten aus Anfragen auswählen','MK','done',0.5), akt('a20','Informationsanlass durchführen','MK','in-arbeit',1), akt('a21','Messkonzept mit NE klären','NE','offen',1)] }),
    card({ id:'c9', title:'LEG: Tarif- und Abrechnungsmodell definieren', hf:'HF3', initiativeId:'ini5', owner:'MK', prio:'mittel', swimlane:'bereichsspezifisch', col:'geplant', effort:2, created:d(-15),
      desc:'Netznutzungsabschlag und interne Verrechnung abbilden',
      aktivitaeten:[akt('a22','Varianten rechnen','FD','offen',1), akt('a23','Abrechnungssystem prüfen','FD','offen',0.5)] }),
    card({ id:'c10', title:'Szenarien Marktöffnung: Wirkungsmodell Grundversorgung', hf:'HF3', initiativeId:'ini6', owner:'CEO', prio:'wichtig', swimlane:'gemeinsam', col:'analyse', effort:3, created:d(-18),
      desc:'Kundenwechsel, Rückkehrrecht und Margen in drei Szenarien modellieren (Szenario, kein Beschluss)',
      aktivitaeten:[akt('a24','Annahmen je Szenario festlegen','CEO','in-arbeit',1), akt('a25','Ertragswirkung rechnen','FD','offen',1), akt('a26','Kundenwechselraten herleiten','MK','offen',0.5)] }),
    card({ id:'c11', title:'Effizienzmassnahmen-Portfolio für Effizienzziel aufbauen', hf:'HF4', initiativeId:'ini7', owner:'MK', prio:'wichtig', swimlane:'bereichsspezifisch', col:'bearbeitung', effort:3, created:d(-35),
      desc:'Programme für Haushalte und Gewerbe, Nachweise sichern',
      aktivitaeten:[akt('a27','Förderprogramm Umwälzpumpen lancieren','MK','done',1), akt('a28','Gewerbe-Effizienzberatung ausbauen','MK','in-arbeit',1), akt('a29','Nachweiskauf als Rückfalloption prüfen','EP','offen',0.5)] }),
    card({ id:'c12', title:'Eigentümergespräch Eigentümerstrategie vorbereiten', hf:'HF4', initiativeId:'ini11', owner:'CEO', prio:'wichtig', swimlane:'ceo', col:'geplant', effort:2, created:d(-10),
      desc:'Gesprächsgrundlage für Gemeinden und Kanton, Endentscheid beim Vorsitz',
      aktivitaeten:[akt('a30','Erwartungen der Gemeinden zusammenfassen','CEO','offen',0.5), akt('a31','Ablieferung und Investitionsbedarf gegenüberstellen','FD','offen',1)] }),
    card({ id:'c13', title:'Cyber-Krisenübung mit Netzleitstelle', hf:'HF5', initiativeId:'ini8', owner:'FD', prio:'wichtig', swimlane:'gemeinsam', col:'geplant', effort:2, created:d(-14),
      desc:'Übung «Ausfall Leitsystem» mit Krisenstab der GL',
      aktivitaeten:[akt('a32','Szenario und Drehbuch erstellen','FD','in-arbeit',1), akt('a33','Teilnehmende und Beobachtende festlegen','CEO','offen',0.5)] }),
    card({ id:'c14', title:'OT-Netzwerksegmentierung Unterwerke', hf:'HF5', initiativeId:'ini8', owner:'FD', prio:'wichtig', swimlane:'bereichsspezifisch', col:'done', effort:4, created:d(-120), completed:d(-21),
      desc:'Betriebsnetz der Unterwerke vom Büronetz getrennt',
      aktivitaeten:[akt('a34','Netzinventar erstellen','FD','done',1), akt('a35','Segmentierung umsetzen','FD','done',2), akt('a36','Abnahme mit NE','NE','done',1)],
      qChecks: qAll(persons),
      retro:{ gut:'Enge Zusammenarbeit FD und NE', schlecht:'Wartungsfenster knapp', anders:'Wartungsfenster früher reservieren', beschluesse:'Jährlicher Penetrationstest', actions:'Monitoring in Etappe 2', date:d(-21) } }),
    card({ id:'c15', title:'Arbeitgeberprofil: Kampagne Netzelektrikerinnen und Netzelektriker', hf:'HF5', initiativeId:'ini9', owner:'CEO', prio:'mittel', swimlane:'bereichsspezifisch', col:'geplant', effort:2, created:d(-60),
      desc:'Pausiert durch Halbjahres-Entscheid',
      aktivitaeten:[akt('a37','Agentur briefen','CEO','offen',0.5)] }),
    card({ id:'c16', title:'Tarifpublikation Folgejahr: Kundenkommunikation auswerten', hf:'HF4', initiativeId:null, owner:'MK', prio:'mittel', swimlane:'gemeinsam', col:'retro', effort:1, created:d(-80),
      desc:'Reaktionen auf die Tarifpublikation auswerten',
      aktivitaeten:[akt('a38','Anfragen im Kundenservice auswerten','MK','done',0.5), akt('a39','Medienecho zusammenfassen','CEO','done',0.5)],
      qChecks: qAll(persons) }),
  ];

  // ── Halbjahres-Entscheide: die zwei letzten Reviews vor dem Stichtag ──
  const past = lastEvents(cadence, T, portfolioReviewTypes(cadence), 2);
  const halfYearReviews = past.map((e, idx) => {
    const latest = idx === past.length - 1;
    const decisions = initiatives.filter(i => i.status !== 'geplant').map(i => {
      if (latest && i.id === 'ini9') return { initiativeId:i.id, decision:'pausieren', rationale:'Ressourcen auf Cyber-Resilienz bündeln; Wiederaufnahme im nächsten Review prüfen' };
      if (latest && i.id === 'ini2') return { initiativeId:i.id, decision:'beschleunigen', rationale:'Gesetzliche Zielquote Smart Meter Ende 2027' };
      return { initiativeId:i.id, decision:'weiter', rationale:'' };
    });
    return { id:`hy${idx + 1}`, period: periodOfEvent(e), date: e.date, source: e.type, portfolioDecisions: decisions,
      resourceNotes: latest ? 'NE ist durch Netzplanung und Smart Meter stark gebunden. Montagekapazität extern sichern.' : '',
      collaborationNotes: latest ? 'Entscheide schneller treffen; Vorbereitung der Unterlagen bis Freitag vor dem Termin.' : '',
      boardReportDraft:'' };
  });

  // ── Sessions und Scores relativ zum Stichtag ──
  const evAnnual = lastEvents(cadence, T, 'annual', 1)[0];
  const evHalf = lastEvents(cadence, T, 'halfyear', 1)[0];
  const evQuarter = lastEvents(cadence, T, 'quarterly', 2);
  const all = persons;
  const sessions = [
    evHalf && { id:'ses1', type:'halfyear', date:evHalf.date, participants:all, highlights:'Portfolio-Review aller Initiativen durchgeführt. Smart-Meter-Rollout beschleunigt.', decisions:'Externe Montagekapazität für Smart Meter beschaffen.', open:'Budget Wärmeverbund klären.', score:6.1 },
    evQuarter[evQuarter.length - 1] && { id:'ses2', type:'quarterly', date:evQuarter[evQuarter.length - 1].date, participants:all, highlights:'Initiativen für das Folgequartal justiert. LEG-Produkt als Priorität bestätigt.', decisions:'Pilotphase LEG mit drei Gemeinschaften.', open:'Messkonzept LEG mit NE.', score:6.4 },
    evAnnual && { id:'ses3', type:'annual', date:evAnnual.date, participants:all, highlights:'Handlungsfelder bestätigt, HF3 geschärft (Marktöffnung als Szenario). Neuer Leitgedanke.', decisions:`Jahresziele ${PY} verabschiedet. Initiative Fachkräfte pausiert.`, open:'Budgetanträge in den Budgetprozess übergeben.', score:6.8 },
    { id:'ses4', type:'monthly', date:d(-20), participants:all, highlights:'Winterversorgung im Qualitätscheck. Beschaffung Folgejahr fast abgeschlossen.', decisions:'Cyber-Krisenübung terminiert.', open:'Engpass PV-Anschlussgesuche.', score:null },
    { id:'ses5', type:'weekly', date:d(-7), participants:all.filter(p => p !== 'EP'), highlights:'Rückstau PV-Anschlussgesuche wächst. NE an der Kapazitätsgrenze.', decisions:'MK unterstützt beim Online-Formular.', open:'Input EP zu Szenarien bis Freitag.', score:null },
  ].filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));

  const scoreRow = (id, ev, fmt, vals) => ev && ({ id, date:ev.date, quarter:quarterLabel(ev.date), format:fmt, vals, avg: Object.values(vals).reduce((a, b) => a + b, 0) / Object.values(vals).length, context:'Check-out' });
  const qEarly = evQuarter[0];
  const scores = [
    scoreRow('sc1', qEarly, 'quarterly', { CEO:5, NE:4.5, EP:5, MK:5.5, FD:4.5 }),
    scoreRow('sc2', evHalf, 'halfyear',  { CEO:6, NE:5.5, EP:6, MK:6.5, FD:5.5 }),
    scoreRow('sc3', evQuarter[1], 'quarterly', { CEO:6.5, NE:6, EP:6, MK:7, FD:6 }),
    scoreRow('sc4', evAnnual, 'annual',  { CEO:7, NE:6.5, EP:6.5, MK:7, FD:6.5 }),
  ].filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));

  const tmpl = {
    CEO:{ totalDays:20, intern:35, bereichsspezifisch:5,  gemeinsam:45, ceo:15 },
    NE: { totalDays:20, intern:60, bereichsspezifisch:15, gemeinsam:25, ceo:0 },
    EP: { totalDays:18, intern:60, bereichsspezifisch:10, gemeinsam:25, ceo:5 },
    MK: { totalDays:20, intern:55, bereichsspezifisch:15, gemeinsam:30, ceo:0 },
    FD: { totalDays:20, intern:60, bereichsspezifisch:10, gemeinsam:25, ceo:5 },
  };
  const capacity = { [m(0)]: tmpl, [m(1)]: { ...tmpl, CEO:{ ...tmpl.CEO, totalDays:14 }, NE:{ ...tmpl.NE, totalDays:16 } } };

  const ressorts = {
    CEO:{ status:'green', highlights:'Eigentümergespräch mit Gemeinden terminiert. Szenarioarbeit Marktöffnung gestartet. Leitgedanke in allen Bereichen kommuniziert.', risiken:'Offene Fachstellen in der Technik weiterhin über Ziel. Initiative Arbeitgeberprofil ist pausiert.', entscheid:'Freigabe Mandat Eigentümergespräch (Ablieferung vs. Investitionen)', entscheidUrgent:true },
    NE: { status:'amber', highlights:'Netzentwicklungsplan: Lastflussanalyse zu 60 % abgeschlossen. SAIDI unter Zielwert.', risiken:'Netzausbau-Engpass bei PV-Anschlussgesuchen: Rückstau wächst, Durchlaufzeit über 10 Wochen. Smart-Meter-Montage unter Plan.', entscheid:'Externe Montagekapazität Smart Meter (CHF 0.4 Mio.) freigeben', entscheidUrgent:true },
    EP: { status:'green', highlights:'Beschaffung Grundversorgung Folgejahr zu 92 % abgesichert. Etappe 1 PV Gemeindeliegenschaften bereit.', risiken:'Zubau erneuerbare Leistung unter Jahresziel wegen Lieferfristen Wechselrichter.', entscheid:'Zur Kenntnis: Risikolimiten für Restmenge eingehalten', entscheidUrgent:false },
    MK: { status:'amber', highlights:'Förderprogramm Umwälzpumpen gut angelaufen. Kundenzufriedenheit über Ziel.', risiken:'Effizienzziel bei 71 %: Gewerbe-Programme greifen später als geplant. Nachweiskauf als Rückfalloption prüfen.', entscheid:'Budget Gewerbe-Effizienzberatung +CHF 80k', entscheidUrgent:false },
    FD: { status:'green', highlights:'OT-Segmentierung Unterwerke abgeschlossen. Keine kritischen Cyber-Vorfälle. Eigenkapitalquote stabil.', risiken:'EBIT-Marge unter Ziel wegen höherer Netzkosten. Cyber-Krisenübung noch nicht durchgeführt.', entscheid:'Zur Kenntnis: Budgetrahmen Folgejahr an den VR', entscheidUrgent:false },
  };

  const annualStrategy = {
    year: PY,
    leitgedanke: 'Versorgung sichern, Wandel gemeinsam gestalten',
    hfReview: { HF1:{ decision:'bestaetigt', note:'' }, HF2:{ decision:'bestaetigt', note:'' }, HF3:{ decision:'angepasst', note:'Marktöffnung als Szenario statt als Planungsannahme' }, HF4:{ decision:'bestaetigt', note:'' }, HF5:{ decision:'angepasst', note:'Fachkräfte als eigener Schwerpunkt' } },
    assumptions: [
      { id:'as1', text:'PV-Anschlussgesuche wachsen weiterhin um rund 20 % pro Jahr', status:'gueltig', note:'Treiber für HF1' },
      { id:'as2', text:'Marktöffnung für Haushalte frühestens in einigen Jahren (Stromabkommen nicht beschlossen)', status:'wackelt', note:'Parlament und mögliche Volksabstimmung offen' },
      { id:'as3', text:'Nachweise für das Effizienzziel sind am Markt ausreichend verfügbar', status:'wackelt', note:'Erst wenige Anbieter' },
      { id:'as4', text:'Eigentümer erwarten eine Gewinnablieferung auf Vorjahresniveau', status:'gueltig', note:'' },
      { id:'as5', text:'Der Fachkräftemangel im Netzbau entspannt sich von selbst', status:'widerlegt', note:'Deshalb Schwerpunkt Fachkräfte in HF5' },
    ],
    environment: {
      regulierung:'Mantelerlass seit 2025 schrittweise in Kraft: Effizienzziele für Stromlieferanten, Regeln zur Grundversorgung (u. a. Mindestanteil inländischer erneuerbarer Energie), harmonisierte Rückliefervergütung, lokale Elektrizitätsgemeinschaften. ElCom prüft Tarife und Netzkosten. (Fiktive Demo-Zusammenfassung, vor Verwendung prüfen.)',
      markt:'Stromabkommen Schweiz–EU sieht Marktöffnung für Haushalte und KMU mit Rückkehrrecht in die Grundversorgung vor; Beschluss offen, deshalb als Szenario. Grosshandelspreise volatil.',
      technologie:'Batteriespeicher werden günstiger, Wärmepumpen und E-Mobilität erhöhen Netzlast, Smart-Meter-Daten ermöglichen neue Netz- und Kundenprozesse.',
      eigentuemer:'Gemeinden erwarten stabile Ablieferung, sichtbaren Ausbau erneuerbarer Energie und hohe Versorgungssicherheit. Eigentümerstrategie wird überarbeitet.',
    },
    goals,
    budgetRequests: [
      { id:'br1', hf:'HF1', title:'Netzverstärkung Quartier Nord (PV-Einspeisung)', amount:1800, rationale:'Engpass aus Lastflussanalyse, Ziel g1' },
      { id:'br2', hf:'HF2', title:'PV-Anlagen Gemeindeliegenschaften Etappe 2',     amount:950,  rationale:'Zubauziel g4' },
      { id:'br3', hf:'HF3', title:'LEG-Plattform (Abrechnung, Kundenportal)',        amount:260,  rationale:'Produkteinführung g6' },
      { id:'br4', hf:'HF5', title:'Security Operations Center als Dienstleistung',   amount:320,  rationale:'Cyber-Resilienz g10' },
    ],
    portfolioMatrix: { ini1:{ wirkung:5, machbarkeit:4 }, ini2:{ wirkung:4, machbarkeit:3 }, ini3:{ wirkung:4, machbarkeit:4 }, ini4:{ wirkung:3, machbarkeit:2 }, ini5:{ wirkung:3, machbarkeit:4 }, ini6:{ wirkung:4, machbarkeit:5 }, ini7:{ wirkung:4, machbarkeit:3 }, ini8:{ wirkung:5, machbarkeit:4 }, ini9:{ wirkung:3, machbarkeit:2 }, ini10:{ wirkung:4, machbarkeit:5 }, ini11:{ wirkung:3, machbarkeit:4 } },
  };

  const nextQ = nextEvent(cadence, d(1), ['quarterly', 'halfyear', 'annual']);
  const termine = [
    { date:d(6),  title:'Verwaltungsratssitzung (Budget Folgejahr)', tone:'coral' },
    { date:d(13), title:'Eigentümergespräch Gemeinden',               tone:'amber' },
    { date:d(20), title:'Cyber-Krisenübung mit Netzleitstelle',       tone:'blue' },
    nextQ && { date:nextQ.date, title:'Nächstes grosses Format', type:nextQ.type, tone:'teal' },
  ].filter(Boolean);

  const monthFocus = { [m(0)]: 'PV-Anschlussgesuche entlasten und Beschaffung Folgejahr abschliessen' };

  return { initiatives, cards, sessions, scores, capacity, ressorts, annualStrategy, halfYearReviews, termine, monthFocus };
}

export const DEMO_NOTE = `Alle Daten sind fiktiv (${CONFIG.orgName}).`;
export { makeISO };
