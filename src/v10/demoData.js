import { addDays, addMonths, monthKey, quarterLabel, makeISO, CONFIG, quarterOf, monthsOfQuarter, monthOf, yearOf } from './config.js';
import { DEFAULT_CADENCE, lastEvents, nextEvent, periodOfEvent, planningYear, portfolioReviewTypes } from './cadence.js';
import { normalizeDecision, TS_REVIEW_LEAD_DAYS } from './process.js';

// ══ BEISPIELDATEN «Energie Musterregion AG» ══════════════════════
// Fiktiv und anonymisiert. Alle Daten relativ zum Stichtag, keine festen Jahreszahlen.
// Wird nur beim ersten Laden (oder nach «Demo zurücksetzen») verwendet.

const ALL_TRUE = { understood:true, documented:true, decision:true, delegation:true, nextSteps:true, risks:true, communication:true };
const qAll = (ids) => Object.fromEntries(ids.map(id => [id, { ...ALL_TRUE }]));

function buildBase(T, cadence = DEFAULT_CADENCE) {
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

// ══ v10: Einheiten, Teams, Teilstrategien, Abhängigkeiten ════════
const OWNER_MAP = { CEO:'CEO', NE:'NPL', EP:'PRO', MK:'VTR', FD:'CTR' };

function quarterStart(T, k = 0) {
  const m0 = monthsOfQuarter(quarterOf(T))[0];
  const y = m0 > monthOf(T) ? yearOf(T) - 1 : yearOf(T);
  return addMonths(makeISO(y, m0, 1), 3 * k);
}

export function buildDemoData(T, cadence = DEFAULT_CADENCE) {
  const B = buildBase(T, cadence);
  const d = (n) => addDays(T, n);
  const nq = (n) => addDays(quarterStart(T, 1), n);   // Tage ab Beginn des nächsten Quartals
  const m = (n) => monthKey(addMonths(T, n));
  const PY = B.annualStrategy.year;

  // ── Jahresziele mit führender Einheit, zwei neue Ziele ──
  const goalUnit = { g1:'NE', g2:'NE', g3:'NE', g4:'EP', g5:'EP', g6:'MK', g7:'GL', g8:'MK', g9:'EP', g10:'FD', g11:'GL' };
  const goals = [
    ...B.annualStrategy.goals.map(g => ({ ...g, ownerUnit: goalUnit[g.id] || 'GL' })),
    { id:'g12', hf:'HF3', text:'Neue Produkte für Wärmepumpen und Speicher im Markt', kpiId:'kunden', target:'2 Produkte lanciert', status:'auf-kurs', ownerUnit:'MK' },
    { id:'g13', hf:'HF2', text:'Speicherangebot für Gewerbekunden geprüft', kpiId:'', target:'Entscheid GL', status:'offen', ownerUnit:'EP' },
  ];

  // ── Initiativen: Einheit, Teilstrategie, Art, Gate, Capabilities, Nachhaltigkeit ──
  const iniX = {
    ini1:  { unitId:'NE', goalId:'g1',  caps:[['cap1','builds'],['cap2','uses']] },
    ini2:  { unitId:'NE', goalId:'g2',  caps:[['cap3','builds']] },
    ini3:  { unitId:'EP', goalId:'g4',  caps:[['cap7','uses'],['cap2','uses']], nachhaltigkeit:true, nachhaltigkeitBezug:'Wesentlichkeitsthema Erneuerbare Energie' },
    ini4:  { unitId:'EP', goalId:'g5',  kind:'pruefung', outcome:'offen', caps:[['cap7','uses']], nachhaltigkeit:true, nachhaltigkeitBezug:'Dekarbonisierung Wärme' },
    ini5:  { unitId:'MK', goalId:'g6',  kind:'produkt', gate:'entwicklung', postLaunchKpi:{ label:'LEG-Verträge', target:3, periods:[] }, participatingUnits:['NE'], caps:[['cap4','uses'],['cap3','uses'],['cap2','uses']] },
    ini6:  { unitId:'GL', goalId:'g7',  kind:'pruefung', outcome:'offen', participatingUnits:['MK','FD'], caps:[['cap8','uses']] },
    ini7:  { unitId:'MK', goalId:'g8',  caps:[['cap4','uses']], nachhaltigkeit:true, nachhaltigkeitBezug:'Energieeffizienz bei Kunden' },
    ini10: { unitId:'EP', goalId:'g9',  caps:[['cap8','builds']] },
    ini11: { unitId:'GL', goalId:'',    caps:[] },
    ini8:  { unitId:'FD', goalId:'g10', participatingUnits:['NE'], caps:[['cap9','builds']] },
    ini9:  { unitId:'GL', goalId:'g11', caps:[['cap10','builds']] },
  };
  const tsId = (u) => `TS-${u}-${PY}`;
  const initiatives = [
    ...B.initiatives,
    { id:'ini12', hf:'HF3', title:'Dynamischer Tarif für Wärmepumpen', owner:'MK', status:'aktiv', from:m(-10), to:m(2), budget:120, desc:'Zeitvariabler Tarif mit Steuerung von Wärmepumpen.', ergebnis:'Produkt im Markt', created:addDays(`${m(-10)}-01`, 0), completed:null },
    { id:'ini13', hf:'HF2', title:'Batteriespeicher-Angebot für Gewerbe', owner:'EP', status:'geplant', from:m(2), to:m(10), budget:80, desc:'Angebot Speicher plus Optimierung für Gewerbekunden.', ergebnis:'Entscheid über Markteinführung', created:d(-5), completed:null },
  ].map(i => {
    const x = { ...iniX[i.id] };
    if (i.id === 'ini12') Object.assign(x, { unitId:'MK', goalId:'g12', kind:'produkt', gate:'markt', postLaunchKpi:{ label:'Verträge Wärmepumpen-Tarif', target:400, periods:[{ period:quarterLabel(addMonths(T, -3)), value:180 }] }, caps:[['cap4','uses'],['cap5','uses'],['cap6','builds']] });
    if (i.id === 'ini13') Object.assign(x, { unitId:'EP', goalId:'g13', kind:'produkt', gate:'exploration', postLaunchKpi:{ label:'Pilotkunden', target:5, periods:[] }, caps:[['cap5','uses'],['cap6','builds']], nachhaltigkeit:true, nachhaltigkeitBezug:'Flexibilität für erneuerbare Energie' });
    const unitId = x.unitId || 'GL';
    return {
      ...i, unitId, tsId:tsId(unitId), goalId:x.goalId ?? i.goalId ?? '', participatingUnits:x.participatingUnits || [],
      kind:x.kind || 'intern', gate:x.gate || null, outcome:x.outcome || null, postLaunchKpi:x.postLaunchKpi || null,
      capabilities:(x.caps || []).map(([capId, mode]) => ({ capId, mode })),
      nachhaltigkeit:!!x.nachhaltigkeit, nachhaltigkeitBezug:x.nachhaltigkeitBezug || '', verzoegert:false,
    };
  });

  // ── Teilstrategien ──
  const contrib = (goalId, contributionText, kpiId = null, target = null) => ({ goalId, contributionText, kpiId, target });
  const teilstrategien = [
    { id:tsId('GL'), unitId:'GL', year:PY, leitsatz:'Gemeinsame Initiativen der Geschäftsleitung bündeln und Entscheide rechtzeitig fällen.', status:'verabschiedet',
      contributions:[contrib('g7','Szenarioplan Marktöffnung mit allen Einheiten erarbeiten'), contrib('g11','Arbeitgeberprofil Technik schärfen')],
      ownPriorities:[{ id:'p1', text:'Eigentümergespräch vorbereiten' }], resourcePlan:{ fteCommitted:1.5, budget:180 }, reviewedAt:null },
    { id:tsId('NE'), unitId:'NE', year:PY, leitsatz:'Netz vorausschauend für dezentrale Einspeisung ausbauen und Anschlussgesuche schnell bearbeiten.', status:'abgestimmt',
      contributions:[contrib('g1','Netzentwicklungsplan 2030 erarbeiten und dem VR vorlegen','netzinv','90–105 %'), contrib('g2','Smart-Meter-Rollout Etappe 3 abschliessen','smartmeter','≥ 65 %')],
      ownPriorities:[{ id:'p1', text:'Durchlaufzeit PV-Anschlussgesuche halbieren' }, { id:'p2', text:'Montagekapazität sichern' }], resourcePlan:{ fteCommitted:10, budget:2580 }, reviewedAt:null },
    { id:tsId('EP'), unitId:'EP', year:PY, leitsatz:'Eigenproduktion erneuerbar ausbauen und die Grundversorgung sicher beschaffen.', status:'abgestimmt',
      contributions:[contrib('g4','PV-Ausbau Gemeindeliegenschaften','zubau','≥ 5 MW'), contrib('g5','Machbarkeit Wärmeverbund klären'), contrib('g9','Tranchenbeschaffung umsetzen','beschaffung','≥ 90 %'), contrib('g13','Speicherangebot prüfen')],
      ownPriorities:[{ id:'p1', text:'Lieferketten Wechselrichter absichern' }], resourcePlan:{ fteCommitted:7, budget:1390 }, reviewedAt:null },
    { id:tsId('MK'), unitId:'MK', year:PY, leitsatz:'Mit neuen Produkten Kundinnen und Kunden für die Energiewende gewinnen.', status:'entwurf',
      contributions:[contrib('g6','LEG-Produkt mit drei Pilotgemeinschaften'), contrib('g8','Effizienzprogramme für Haushalte und Gewerbe','effizienz','100 %'), contrib('g12','Wärmepumpen-Tarif skalieren')],
      ownPriorities:[{ id:'p1', text:'Kundenservice für neue Produkte befähigen' }], resourcePlan:{ fteCommitted:9, budget:690 }, reviewedAt:null },
    { id:tsId('FD'), unitId:'FD', year:PY, leitsatz:'Kritische Infrastruktur digital absichern und die Organisation datenbasiert steuern.', status:'entwurf',
      contributions:[contrib('g10','Cyber-Resilienz Netzleitstelle nachweisen','cyber','0'), contrib('g11','Digitale Rekrutierung für Technikberufe')],
      ownPriorities:[{ id:'p1', text:'Security Operations Center als Dienstleistung' }], resourcePlan:{ fteCommitted:5, budget:480 }, reviewedAt:null },
  ];

  // ── Massnahmen: Einheit, Team-Verantwortung, Termin, FTE-Bedarf ──
  const cardX = {
    c1:{ unitId:'NE', owner:'NPL', due:nq(40), fte:3.5 }, c2:{ unitId:'NE', owner:'NPL', due:nq(20), fte:2, nh:'Netzanschluss erneuerbarer Anlagen' },
    c3:{ unitId:'NE', owner:'MES', due:nq(30), fte:1.5 }, c4:{ unitId:'NE', owner:'NPL', due:d(10), fte:1 },
    c5:{ unitId:'EP', owner:'PRO', due:d(-30), fte:0.5 }, c6:{ unitId:'EP', owner:'PRO', due:nq(50), fte:0.5 },
    c7:{ unitId:'EP', owner:'HAN', due:d(20), fte:0.5 }, c8:{ unitId:'MK', owner:'VTR', due:nq(25), fte:1.5 },
    c9:{ unitId:'MK', owner:'VTR', due:nq(45), fte:1 }, c10:{ unitId:'GL', owner:'CEO', due:nq(30), fte:0.5 },
    c11:{ unitId:'MK', owner:'EDL', due:d(40), fte:1.5, nh:'Energieeffizienz' }, c12:{ unitId:'GL', owner:'CEO', due:d(15), fte:0.3 },
    c13:{ unitId:'FD', owner:'ICT', due:d(25), fte:0.8 }, c14:{ unitId:'FD', owner:'ICT', due:d(-21), fte:1 },
    c15:{ unitId:'GL', owner:'CEO', due:nq(60), fte:0.3 }, c16:{ unitId:'MK', owner:'VTR', due:d(-10), fte:0.2 },
    c17:{ unitId:'EP', owner:'PRO', due:nq(15), fte:1, nh:'Erneuerbare Eigenproduktion' },
  };
  const akt = (id, title, owner, col, effort = 1) => ({ id, title, owner, col, effort });
  const newCards = [
    { id:'c18', title:'LEG-Pilotgebiete: Netzanschluss und Messkonzept prüfen', hf:'HF1', initiativeId:'ini1', owner:'NPL', prio:'wichtig', swimlane:'gemeinsam', col:'geplant', effort:3, created:d(-14),
      desc:'Netzseitige Prüfung für die drei LEG-Pilotgebiete von MK', aktivitaeten:[akt('a50','Netzdaten der Pilotgebiete zusammenstellen','NPL','in-arbeit',1), akt('a51','Messkonzept mit Messwesen abstimmen','MES','offen',1)] },
    { id:'c19', title:'OT-Monitoring Etappe 2 vorbereiten', hf:'HF5', initiativeId:'ini8', owner:'ICT', prio:'mittel', swimlane:'bereichsspezifisch', col:'analyse', effort:2, created:d(-46),
      desc:'Überwachung der Betriebsnetze ausweiten', aktivitaeten:[akt('a52','Anforderungen aus Krisenübung übernehmen','ICT','offen',1)] },
    { id:'c20', title:'LEG-Abrechnung: Messdaten-Schnittstelle spezifizieren', hf:'HF3', initiativeId:'ini5', owner:'VTR', prio:'mittel', swimlane:'bereichsspezifisch', col:'geplant', effort:2, created:d(-16),
      desc:'Lastgangdaten der LEG-Mitglieder für die interne Verrechnung', aktivitaeten:[akt('a53','Datenformat mit Messwesen klären','VTR','offen',0.5), akt('a54','Abrechnungslogik mit Controlling prüfen','CTR','offen',0.5)] },
  ].map(c => ({ qChecks:{}, retro:null, log:[{ date:c.created, action:'Erstellt', by:c.owner }], completed:null, ...c }));
  const newX = { c18:{ unitId:'NE', owner:'NPL', due:nq(20), fte:2 }, c19:{ unitId:'FD', owner:'ICT', due:nq(60), fte:1 }, c20:{ unitId:'MK', owner:'VTR', due:nq(35), fte:0.8 } };
  const cards = [...B.cards, ...newCards].map(c => {
    const x = cardX[c.id] || newX[c.id] || { unitId:'GL', owner:c.owner, due:d(30), fte:0.5 };
    return {
      ...c, unitId:x.unitId, owner:x.owner, dueDate:x.due, baselineDue:x.due, fteDemand:x.fte, verzoegert:false,
      nachhaltigkeit:!!x.nh, nachhaltigkeitBezug:x.nh || '',
      aktivitaeten:(c.aktivitaeten || []).map(a => ({ ...a, owner: OWNER_MAP[a.owner] ? (a.owner === c.owner || x.unitId === a.owner ? x.owner : OWNER_MAP[a.owner]) : a.owner })),
      log:(c.log || []).map(l => ({ ...l, by: l.by ? x.owner : l.by })),
    };
  });
  // Qualitätscheck-Haken gehören weiter den GL-Mitgliedern (Schlüssel CEO, NE, EP, MK, FD)

  // ── Abhängigkeiten (5.6) ──
  const annualEv = lastEvents(cadence, T, 'annual', 1)[0];
  const dep = (o) => ({ toKind:'item', ownerPerson:null, escalatedTo:null, escalatedAt:null, note:'', fteDemand:null, links:{}, ...o });
  const deps = [
    dep({ id:'DEP-0001', fromId:'c2',  toId:'c1', type:'liefert',   identifiedTier:3, identifiedIn:'weekly', identifiedAt:d(-10), neededBy:nq(10), status:'offen',      ownerUnit:'NE', description:'Engpassliste aus der Lastflussanalyse für das Schnellverfahren' }),
    dep({ id:'DEP-0002', fromId:'c9',  toId:'c8', type:'liefert',   identifiedTier:3, identifiedIn:'weekly', identifiedAt:d(-6),  neededBy:nq(30), status:'vereinbart', ownerUnit:'MK', description:'Mengengerüst der Pilotgemeinschaften für das Tarifmodell' }),
    dep({ id:'DEP-0003', fromId:'c19', toId:'c13', type:'blockiert', identifiedTier:3, identifiedIn:'weekly', identifiedAt:d(-45), neededBy:nq(20), status:'offen',      ownerUnit:'FD', description:'Erkenntnisse der Krisenübung bestimmen die Monitoring-Anforderungen' }),
    dep({ id:'DEP-0004', fromId:'c8',  toId:'c18', type:'liefert',  identifiedTier:3, identifiedIn:'weekly', identifiedAt:d(-12), neededBy:nq(5),  status:'gefaehrdet', ownerUnit:'NE', description:'Netzanschlussprüfung der drei LEG-Pilotgebiete; NE priorisiert nach Netzausbauplan' }),
    dep({ id:'DEP-0005', fromId:'c20', toId:'c3', type:'liefert',   identifiedTier:3, identifiedIn:'monthly', identifiedAt:d(-15), neededBy:nq(40), status:'offen',     ownerUnit:'NE', description:'Lastgangdaten der Smart Meter für die LEG-Abrechnung' }),
    dep({ id:'DEP-0006', fromId:'c17', toId:'c2', type:'liefert',   identifiedTier:3, identifiedIn:'weekly', identifiedAt:d(-8),  neededBy:nq(15), status:'offen',      ownerUnit:'NE', description:'Netzanschlusszusagen für acht Dachanlagen' }),
    dep({ id:'DEP-0007', fromId:'ini5', toId:'NE', toKind:'unit', type:'benoetigt_ressource', identifiedTier:2, identifiedIn:'monthly', identifiedAt:d(-20), neededBy:nq(45), status:'offen', ownerUnit:'NE', fteDemand:4, description:'Netzplanung und Montage für den LEG-Rollout' }),
    dep({ id:'DEP-0008', fromId:'c11', toId:'GL', toKind:'unit', type:'benoetigt_entscheid', identifiedTier:3, identifiedIn:'monthly', identifiedAt:d(-14), neededBy:d(25), status:'offen', ownerUnit:'GL', description:'Nachweiskauf als Rückfalloption für das Effizienzziel' }),
    dep({ id:'DEP-0009', fromId:'HF2', toId:'HF4', type:'wirkt_auf', identifiedTier:1, identifiedIn:'annual', identifiedAt:annualEv ? annualEv.date : d(-50), neededBy:null, status:'offen', ownerUnit:'GL', links:{ EP:['ini3'] }, description:'Ausbau der Eigenproduktion verändert Beschaffungsbedarf und Anteil inländischer erneuerbarer Energie in der Grundversorgung' }),
    dep({ id:'DEP-0010', fromId:'c7',  toId:'FD', toKind:'unit', type:'liefert', identifiedTier:3, identifiedIn:'quarterly', identifiedAt:d(-30), neededBy:d(12), status:'vereinbart', ownerUnit:'FD', description:'Risikobericht Controlling als Grundlage für die letzte Tranche' }),
    dep({ id:'DEP-0011', fromId:'ini3', toId:'ini1', type:'liefert', identifiedTier:2, identifiedIn:'quarterly', identifiedAt:d(-35), neededBy:nq(60), status:'vereinbart', ownerUnit:'NE', description:'Ausbaupfad Netzebene 7 für die PV-Standorte' }),
  ];

  // ── Ressort-Updates je Einheit ──
  const toUnit = { CEO:'GL', NE:'NE', EP:'EP', MK:'MK', FD:'FD' };
  const ressorts = Object.fromEntries(Object.entries(B.ressorts).map(([pid, r]) => [toUnit[pid] || pid, {
    period: monthKey(T), status:r.status, highlights:r.highlights, risiken:r.risiken, dismissed:[],
    entscheide: r.entscheid ? [{ id:`e-${pid}`, text:r.entscheid, urgent:!!r.entscheidUrgent, itemId:null, dependencyId:null }] : [],
  }]));

  // ── Entscheidungsregister ──
  const halfEv = lastEvents(cadence, T, ['halfyear', 'annual'], 2)[0];
  const decisions = [
    annualEv && { id:'dec1', date:annualEv.date, format:'annual', tier:1, unitId:'GL', itemId:null, dependencyId:null, text:`Handlungsfelder bestätigt, Jahresziele ${PY} verabschiedet`, kind:'entscheid', owner:'CEO', dueDate:null, status:'umgesetzt' },
    annualEv && { id:'dec2', date:annualEv.date, format:'annual', tier:1, unitId:'GL', itemId:'ini9', dependencyId:null, text:'Initiative Arbeitgeberprofil Technik pausiert', kind:'entscheid', owner:'CEO', dueDate:null, status:'umgesetzt' },
    halfEv && { id:'dec3', date:halfEv.date, format:'halfyear', tier:1, unitId:'GL', itemId:'ini2', dependencyId:null, text:'Smart-Meter-Rollout beschleunigen, externe Montage prüfen', kind:'entscheid', owner:'NE', dueDate:addDays(halfEv.date, 60), status:'offen' },
    { id:'dec4', date:d(-20), format:'monthly', tier:2, unitId:'MK', itemId:'c11', dependencyId:null, text:'Förderprogramm Umwälzpumpen lanciert', kind:'kenntnisnahme', owner:'MK', dueDate:null, status:'umgesetzt' },
    { id:'dec5', date:d(-50), format:'quarterly', tier:2, unitId:'NE', itemId:'c18', dependencyId:null, text:'Messkonzept LEG mit MK klären', kind:'vertagt', owner:'NE', dueDate:d(-20), status:'offen' },
  ].filter(Boolean);

  // ══ Paket F: Prozess-Steuerung ══
  // Guidance der GL auf Vorhaben (UC2)
  const guidance = {
    ini5: [{ date:d(-30), text:'Pilot auf drei Gemeinschaften begrenzen; Netzseite vorab mit NE klären.', by:'GL' }],
    ini2: [{ date:d(-60), text:'Gesetzliche Quote hat Vorrang vor Komfortfunktionen.', by:'GL' }],
    ini6: [{ date:d(-45), text:'Szenarien ohne Annahme eines Beschlusses zum Stromabkommen rechnen.', by:'CEO' }],
  };
  const initiativesF = initiatives.map(i => ({ ...i, guidance: guidance[i.id] || [] }));
  // Annahmen mit Bearbeiter, Umfeld mit Datum, Jahresbilanz-Bestätigung (Vorbereitung UC1/UC3)
  const assumptionOwner = { as1:'NE', as2:'CEO', as3:'MK', as4:'FD', as5:'CEO' };
  const strategyF = { ...B.annualStrategy, goals,
    assumptions: B.annualStrategy.assumptions.map(a => ({ ...a, owner: assumptionOwner[a.id] || 'CEO', updatedAt: d(-25) })),
    environmentUpdatedAt: d(-20),
    hfConfirmed: { HF1:true, HF2:true, HF3:false, HF4:true, HF5:true },
    capabilityTopics: [],
    budgetRequests: [...B.annualStrategy.budgetRequests, { id:'br5', hf:'HF2', title:'Batteriespeicher-Pilot für Gewerbekunden', amount:900, rationale:'Speicherangebot g13' }],
  };
  // Ressort-Entscheidungsbedarf mit Alter
  const ressortsF = Object.fromEntries(Object.entries(ressorts).map(([u, r]) => [u, { ...r, entscheide: r.entscheide.map(e => ({ ...e, since: u === 'NE' ? d(-45) : d(-12), type: u === 'NE' ? 'ressource' : u === 'MK' ? 'budget' : 'sonstiges' })) }]));
  // Teilstrategie-Reviews der Einheiten für den nächsten Strategiereview (nur wenn bereits vergangen)
  const nextAnnual = nextEvent(cadence, T, 'annual');
  const tsReviews = [];
  if (nextAnnual) {
    const cycle = yearOf(nextAnnual.date);
    const doneAt = addDays(nextAnnual.date, -(TS_REVIEW_LEAD_DAYS + 5));
    if (doneAt <= T) {
      const rv = (unitId, ratings, inis, segmentChange, proposals) => ({ id:`tsr-${unitId}-${cycle}`, unitId, year:PY, cycle, sessionId:`demo-tsr-${unitId}`,
        contributionRatings: ratings, initiativeRatings: inis, segmentChange, proposals, completedAt: doneAt });
      tsReviews.push(
        rv('NE', [{ goalId:'g1', wirkung:3, relevanz:4, kommentar:'Plan in Erarbeitung, Lastfluss zeigt Engpässe' }, { goalId:'g2', wirkung:2, relevanz:4, kommentar:'Montage hinter Plan' }],
          [{ initiativeId:'ini1', einschaetzung:'wirkt', kommentar:'' }, { initiativeId:'ini2', einschaetzung:'unklar', kommentar:'Kapazität Montage' }],
          'PV-Anschlussgesuche und Anfragen von LEG nehmen stark zu.',
          [{ id:'pr-NE-1', kind:'ressource', text:'Externe Montagekapazität Smart Meter beschaffen', status:'offen', glNote:'' }]),
        rv('EP', [{ goalId:'g4', wirkung:3, relevanz:4, kommentar:'Lieferfristen Wechselrichter' }, { goalId:'g9', wirkung:4, relevanz:4, kommentar:'' }],
          [{ initiativeId:'ini3', einschaetzung:'wirkt', kommentar:'' }, { initiativeId:'ini4', einschaetzung:'unklar', kommentar:'Ankerkunden fehlen' }],
          'Speicher werden für Gewerbekunden wirtschaftlich.',
          [{ id:'pr-EP-1', kind:'initiative', text:'Batteriespeicher-Angebot als Initiative freigeben', status:'offen', glNote:'' }]),
        rv('FD', [{ goalId:'g10', wirkung:4, relevanz:4, kommentar:'Segmentierung umgesetzt' }],
          [{ initiativeId:'ini8', einschaetzung:'wirkt', kommentar:'' }],
          'Anforderungen an OT-Sicherheit steigen.',
          [{ id:'pr-FD-1', kind:'beitrag', text:'Beitrag zu g11 (Fachkräfte) an die GL zurückgeben', status:'offen', glNote:'' }]),
      );
    }
  }
  const decisionsF = decisions.map(x => normalizeDecision({ ...x, type: x.itemId === 'ini9' ? 'stopp' : x.itemId === 'ini2' ? 'priorisierung' : x.format === 'annual' ? 'ziel' : 'sonstiges' }));
  // Kapazität je Person: Vorlage für Teammitglieder ergänzt capacityFor() automatisch
  // ══ Paket G: Innovationspipeline ══
  // Batteriespeicher und Wärmepumpen-Tarif laufen jetzt über die Pipeline; LEG-Initiative ist der Pilotbetrieb.
  const initiativesG = initiativesF.filter(i => i.id !== 'ini13').map(i =>
    i.id === 'ini5' ? { ...i, title:'LEG-Pilotbetrieb mit drei Gemeinschaften', kind:'intern', gate:null, postLaunchKpi:null } :
    i.id === 'ini12' ? { ...i, kind:'intern', gate:null, postLaunchKpi:null, ventureId:'v7' } : i);
  const hy = nextEvent(cadence, T, portfolioReviewTypes(cadence));
  const A = (id, text, dimension, critical, evidenceLevel, status, lastTestedAt, evidenceNote = '') => ({ id, text, dimension, critical, evidenceLevel, status, lastTestedAt, evidenceNote });
  const st = (gateId, fn, person, verdict, note = '') => ({ gateId, function:fn, person, verdict, note, date:d(-12) });
  const ventures = [
    { id:'v1', title:'Produkt für lokale Elektrizitätsgemeinschaften', hf:'HF3', goalId:'g6', ownerUnit:'MK', sponsor:'CEO', lead:'VTR', ambition:'angrenzend', phase:'P3', pathType:'voll', phaseSince:d(-100), plannedDevBudget:400,
      problem:'Lokale Elektrizitätsgemeinschaften brauchen Messung, Abrechnung und Beratung aus einer Hand.', solutionHypothesis:'Paket aus Messkonzept, Abrechnung und Kundenportal für Gemeinschaften ab 10 Mitgliedern.',
      assumptions:[A('a1','Gemeinschaften wollen die Abrechnung auslagern','desirability',true,3,'bestaetigt',d(-30),'3 Pilotgemeinschaften'), A('a2','Bereitschaft für eine Servicegebühr pro Messpunkt','desirability',true,3,'bestaetigt',d(-25)),
        A('a3','Viertelstunden-Messdaten sind für alle Mitglieder verfügbar','feasibility',true,3,'offen',d(-40),'Test in Pilotgebiet 1'), A('a4','Deckungsbeitrag positiv ab 40 Gemeinschaften','viability',true,1,'offen',d(-60),'nur Sekundärdaten')],
      capabilities:[{ capabilityId:'cap4', builds:false, uses:true }, { capabilityId:'cap3', builds:false, uses:true }, { capabilityId:'cap6', builds:true, uses:false }],
      capacityNeeds:[{ unitId:'NE', fte:1.5 }, { unitId:'FD', fte:0.5 }], economics:{ db:'ca. 150 kCHF pro Jahr ab Jahr 3', investment:400, payback:'4 Jahre' },
      statements:[st('G3','Betrieb','EDL','ok'), st('G3','Recht','CEO','ok_mit_auflagen','Datenschutz bei Messdaten regeln'), st('G3','Informationssicherheit','ICT','ok'), st('G3','Finanzen','CTR','ok')],
      gates:[{ gateId:'G1', date:d(-260), decision:'weiter', decisionId:null, score:{}, reviewerStatements:[], note:'' }, { gateId:'G2', date:d(-100), decision:'weiter', decisionId:null, score:{ fit:5, nutzen:4, markt:3, machbarkeit:3, risiko:3 }, reviewerStatements:[], note:'' }],
      funding:[{ phase:'P2', approved:20, spent:12, at:d(-260) }, { phase:'P3', approved:40, spent:25, at:d(-100) }], nextGateDue: hy ? hy.date : d(60), holdCount:0,
      postLaunch:{ kpis:[] }, learnings:{ confirmed:'', refuted:'', wouldDoDifferently:'' }, status:'aktiv', convertedToInitiativeId:null, manualChecks:{} },
    { id:'v2', title:'Rechnungsansicht im Kundenportal', hf:'HF3', goalId:'', ownerUnit:'MK', sponsor:'MK', lead:'EDL', ambition:'kern', phase:'P2', pathType:'leicht', phaseSince:d(-40), plannedDevBudget:60,
      problem:'Kundinnen und Kunden verstehen ihre Rechnung nicht und rufen deshalb den Kundenservice an.', solutionHypothesis:'Interaktive Rechnung mit Erklärungen im Kundenportal.',
      assumptions:[A('b1','Ein Drittel der Anrufe betrifft Rechnungsfragen','desirability',true,2,'bestaetigt',d(-20)), A('b2','Portal kann Rechnungsdaten anzeigen','feasibility',true,2,'offen',d(-15)), A('b3','Weniger Anrufe sparen 0.5 FTE','viability',false,1,'offen',d(-15))],
      capabilities:[{ capabilityId:'cap4', builds:false, uses:true }], capacityNeeds:[{ unitId:'FD', fte:0.3 }], statements:[], gates:[],
      funding:[{ phase:'P2', approved:15, spent:14, at:d(-40) }], nextGateDue:d(20), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} },
    { id:'v3', title:'Verbrauchsalarm aus Smart-Meter-Daten', hf:'HF1', goalId:'', ownerUnit:'NE', sponsor:'NE', lead:'MES', ambition:'kern', phase:'P4', pathType:'leicht', phaseSince:d(-70), plannedDevBudget:90,
      problem:'Ungewöhnlicher Verbrauch (Leck, Defekt) fällt erst mit der Jahresrechnung auf.', solutionHypothesis:'Push-Hinweis bei Abweichung vom üblichen Lastprofil.',
      assumptions:[A('c1','Kunden wollen Hinweise per App','desirability',true,3,'bestaetigt',d(-90)), A('c2','Lastprofile erkennen Abweichungen zuverlässig','feasibility',true,3,'bestaetigt',d(-80)), A('c3','Weniger Reklamationen decken Betriebskosten','viability',true,3,'bestaetigt',d(-75))],
      capabilities:[{ capabilityId:'cap3', builds:true, uses:false }], capacityNeeds:[{ unitId:'NE', fte:0.4 }], statements:[], gates:[{ gateId:'G2', date:d(-500), decision:'weiter', score:{}, reviewerStatements:[], note:'' }, { gateId:'G3', date:d(-70), decision:'weiter', score:{}, reviewerStatements:[], note:'' }],
      funding:[{ phase:'P2', approved:10, spent:10, at:d(-500) }, { phase:'P3', approved:30, spent:30, at:d(-400) }, { phase:'P4', approved:60, spent:40, at:d(-70) }], nextGateDue:d(120), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} },
    { id:'v4', title:'Quartierspeicher für Gemeinden', hf:'HF2', goalId:'', ownerUnit:'EP', sponsor:'EP', lead:'PRO', ambition:'transformativ', phase:'P2', pathType:'voll', phaseSince:d(-40), plannedDevBudget:1500,
      problem:'Dezentrale Einspeisung belastet das Netz in Quartieren mit vielen PV-Anlagen.', solutionHypothesis:'Gemeinschaftsbatterie im Quartier, finanziert über Nutzungsgebühren der Gemeinde.',
      assumptions:[A('d1','Netzentlastung im Quartier messbar','feasibility',true,2,'offen',d(-20)), A('d2','Gemeinden zahlen eine Nutzungsgebühr für Quartierspeicher','viability',true,2,'widerlegt',d(-10),'4 von 5 Gemeinden lehnen ab'), A('d3','Bevölkerung akzeptiert Speicher im Quartier','desirability',true,1,'offen',d(-30))],
      capabilities:[{ capabilityId:'cap5', builds:false, uses:true }], capacityNeeds:[], statements:[], gates:[{ gateId:'G1', date:d(-40), decision:'weiter', score:{}, reviewerStatements:[], note:'' }],
      funding:[{ phase:'P2', approved:1, spent:1, at:d(-40) }], nextGateDue:d(50), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} },
    { id:'v5', title:'Öffentliche Ladestationen in Gemeinden', hf:'HF3', goalId:'', ownerUnit:'MK', sponsor:'MK', lead:'VTR', ambition:'kern', phase:'P5', pathType:'voll', phaseSince:d(-200), plannedDevBudget:170,
      problem:'Gemeinden ohne öffentliche Ladeinfrastruktur verlieren Besucher und Gewerbe.', solutionHypothesis:'Ladestationen im Contracting mit Abrechnung über das EVU.',
      assumptions:[A('e1','Gemeinden wollen Ladeinfrastruktur im Contracting','desirability',true,4,'bestaetigt',d(-300)), A('e2','Auslastung von 6 Ladungen pro Tag erreichbar','viability',true,4,'offen',d(-30),'Ist 2.6')],
      capabilities:[{ capabilityId:'cap7', builds:false, uses:true }], capacityNeeds:[{ unitId:'NE', fte:0.3 }], statements:[], gates:[{ gateId:'G4', date:d(-200), decision:'weiter', score:{}, reviewerStatements:[], note:'' }],
      funding:[{ phase:'P2', approved:15, spent:15, at:d(-800) }, { phase:'P3', approved:40, spent:40, at:d(-650) }, { phase:'P4', approved:170, spent:170, at:d(-400) }],
      nextGateDue: hy ? hy.date : d(90), holdCount:0, postLaunch:{ kpis:[{ label:'Ladevorgänge pro Station und Tag', target:6, actual:2.1, period:quarterLabel(addMonths(T, -6)) }, { label:'Ladevorgänge pro Station und Tag', target:6, actual:2.6, period:quarterLabel(addMonths(T, -3)) }] },
      learnings:{}, status:'aktiv', manualChecks:{} },
    { id:'v6', title:'Wärmepumpen-Contracting für Einfamilienhäuser', hf:'HF2', goalId:'', ownerUnit:'EP', sponsor:'EP', lead:'PRO', ambition:'angrenzend', phase:'P2', pathType:'voll', phaseSince:d(-200), plannedDevBudget:300,
      problem:'Hausbesitzer scheuen die Investition in eine Wärmepumpe.', solutionHypothesis:'Contracting mit Monatsrate inklusive Wartung.',
      assumptions:[A('f1','Hausbesitzer bevorzugen eine Monatsrate','desirability',true,2,'widerlegt',d(-130),'Förderprogramme decken den Bedarf')],
      capabilities:[], capacityNeeds:[], statements:[], gates:[{ gateId:'G1', date:d(-200), decision:'weiter', score:{}, reviewerStatements:[], note:'' }, { gateId:'G2', date:d(-120), decision:'beenden', score:{}, reviewerStatements:[], note:'Kein Bedarf neben kantonalen Förderprogrammen' }],
      funding:[{ phase:'P2', approved:8, spent:8, at:d(-200) }], nextGateDue:null, holdCount:0, postLaunch:{ kpis:[] }, status:'beendet', endedAt:d(-120), endedInPhase:'P2',
      learnings:{ confirmed:'Interesse an Wärmepumpen ist hoch, Beratung wird geschätzt.', refuted:'Contracting-Rate ist nicht attraktiv, solange Förderprogramme die Investition decken.', wouldDoDifferently:'Förderlandschaft vor den Interviews analysieren; Beratung als eigenes Angebot prüfen.' } },
    { id:'v7', title:'Dynamischer Tarif für Wärmepumpen', hf:'HF3', goalId:'g12', ownerUnit:'MK', sponsor:'MK', lead:'VTR', ambition:'angrenzend', phase:'P5', pathType:'voll', phaseSince:d(-400), plannedDevBudget:120,
      problem:'Wärmepumpen laufen zu Spitzenzeiten und belasten Netz und Beschaffung.', solutionHypothesis:'Zeitvariabler Tarif mit Steuersignal.',
      assumptions:[A('g1','Kunden lassen ihre Wärmepumpe steuern','desirability',true,4,'bestaetigt',d(-250))], capabilities:[{ capabilityId:'cap5', builds:true, uses:false }], capacityNeeds:[], statements:[],
      gates:[{ gateId:'G5', date:d(-200), decision:'umwandeln', score:{}, reviewerStatements:[], note:'In die Umsetzungskaskade übernommen' }], funding:[{ phase:'P4', approved:120, spent:118, at:d(-500) }], nextGateDue:null, holdCount:0,
      postLaunch:{ kpis:[{ label:'Verträge', target:400, actual:180, period:quarterLabel(addMonths(T, -3)) }] }, status:'umgewandelt', convertedToInitiativeId:'ini12', convertedAt:d(-200),
      learnings:{ confirmed:'Steuerbarkeit wird akzeptiert, wenn Komfort garantiert ist.', refuted:'Preissignal allein reicht nicht, es braucht die Steuerung.', wouldDoDifferently:'Früher mit Herstellern der Wärmepumpen kooperieren.' } },
    { id:'v8', title:'Batteriespeicher-Angebot für Gewerbe', hf:'HF2', goalId:'g13', ownerUnit:'EP', sponsor:'EP', lead:'HAN', ambition:'angrenzend', phase:'P1', pathType:'voll', phaseSince:d(-14), plannedDevBudget:900,
      problem:'Gewerbekunden mit PV wollen Eigenverbrauch und Lastspitzen optimieren.', solutionHypothesis:'',
      assumptions:[A('h1','Gewerbe zahlt für Lastspitzenkappung','viability',true,0,'offen',null)], capabilities:[{ capabilityId:'cap5', builds:false, uses:true }], capacityNeeds:[], statements:[], gates:[],
      funding:[], nextGateDue:d(30), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} },
    { id:'v9', title:'Flexibilitätsvermarktung für Kundenanlagen', hf:'HF2', goalId:'', ownerUnit:'EP', sponsor:'CEO', lead:'HAN', ambition:'transformativ', phase:'P1', pathType:'voll', phaseSince:d(-20), plannedDevBudget:800,
      problem:'Flexibilität von Speichern und Wärmepumpen bleibt ungenutzt.', solutionHypothesis:'',
      assumptions:[], capabilities:[{ capabilityId:'cap5', builds:false, uses:true }], capacityNeeds:[], statements:[], gates:[], funding:[], nextGateDue:d(70), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} },
  ];
  const depsG = [...deps, { id:'DEP-0012', fromId:'v1', toId:'NE', toKind:'unit', type:'liefert', identifiedTier:2, identifiedIn:'monthly', identifiedAt:d(-25), neededBy:hy ? hy.date : d(60), status:'offen', ownerUnit:'NE', ownerPerson:null, escalatedTo:null, escalatedAt:null, note:'', fteDemand:null, links:{}, description:'Stellungnahme und Messkonzept Netz für die LEG-Abrechnung' }];
  return { ...B, initiatives:initiativesG, cards, ressorts:ressortsF, annualStrategy:strategyF, teilstrategien, deps:depsG, decisions:decisionsF,
    tsReviews, annualReviews:[], agendaItems:[], ventures };
}
