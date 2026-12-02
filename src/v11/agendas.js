import { FORMAT_META, formatTitle, formatGremium } from './cadence.js';
import { PERSONS, moderatorId } from './org.js';

// ══ AGENDEN ══════════════════════════════════════════════════════
// Eine Quelle für Moderation UND Ablauflisten in den Views (in v8 gab es dafür zwei abweichende Fassungen).
// Platzhalter: {mod} = moderierende Person, {reihenfolge} = Bereichsreihenfolge für Updates.

const QUARTERLY_PLANNING = [
  { id:'p1', tag:'Planung', title:'Planung nächstes Quartal: Initiativen → Massnahmen', duration:80,
    moderation:'Konkrete Vorhaben für das nächste Quartal und den ersten Monat planen. Je Swimlane (Gemeinsame Themen, CEO-Entscheidungen, Bereichsthemen): Welche Massnahmen nehmen wir in Angriff? Wer trägt die Verantwortung? Kapazitäten prüfen, nicht mehr einplanen als realistisch möglich.',
    hinweis:'Übernommen aus dem Quartals-Workshop, weil dieses Format ihn im laufenden Quartal ersetzt.',
    actions:[{ type:'newThema' }, { type:'newInitiative' }] },
  { id:'p2', tag:'Planung', title:'Abhängigkeiten zwischen Einheiten vereinbaren', duration:30,
    moderation:'Wer liefert wem? Einheiten-Abhängigkeiten aus den Monatstreffen und strategische Abhängigkeiten durchgehen und vereinbaren (Status «vereinbart»). Was nicht vereinbart werden kann, eskalieren.',
    hinweis:'Die meisten Verzögerungen entstehen aus ungeklärten Abhängigkeiten, nicht aus fehlendem Willen.',
    actions:[{ type:'deps' }, { type:'view:deps' }] },
];

const BASE = {
  annual: {
    intro:'Geführter Strategiereview · 2 Tage (Klausur) · Richtung und Commitment',
    steps: [
      { id:'a1', tag:'Tag 1', title:'Check-in', duration:20,
        moderation:'Ankommen: «Mit welcher Erwartung bin ich hier, was muss am Ende von Tag 2 geklärt sein?» {mod} beginnt. Erwartungen sichtbar notieren und am Schluss abgleichen.',
        hinweis:'Zwei Tage Klausur leben von Präsenz. Operative Themen bewusst draussen lassen.', actions:[] },
      { id:'a2', tag:'Tag 1', title:'Jahresbilanz je Handlungsfeld', duration:90,
        moderation:'Je Handlungsfeld: Zielerreichung der Jahresziele, Ampel, Fortschritts-Rollup und Score-Trend über vier Quartale. Die verantwortliche Person stellt vor (10 Min.), danach Rückfragen. Keine Lösungsdiskussion an dieser Stelle.',
        hinweis:'Fakten vor Bewertung: Zuerst zeigen, was ist, dann deuten.', actions:[{ type:'view:year' }, { type:'cockpit' }] },
      { id:'a3', tag:'Tag 1', title:'Umfeldanalyse', duration:90,
        moderation:'Strukturiert in vier Feldern: Regulierung (z. B. Umsetzung Mantelerlass, ElCom), Markt (Marktöffnung als Szenario, Preise), Technologie (Speicher, Wärmepumpen, E-Mobilität), Eigentümererwartungen. Ergebnisse direkt in die Felder der View «Jahr» eintragen.',
        hinweis:'Marktöffnung ist ein Szenario, keine Tatsache. Annahmen als solche kennzeichnen.', actions:[{ type:'view:year' }] },
      { id:'a4', tag:'Tag 1', title:'Strategische Annahmen prüfen', duration:60,
        moderation:'Liste der strategischen Annahmen durchgehen: gilt noch, wackelt, widerlegt. Für jede wackelnde oder widerlegte Annahme festhalten, welche Handlungsfelder oder Initiativen betroffen sind.',
        hinweis:'Eine widerlegte Annahme ist ein Erfolg der Klausur, kein Versagen der Strategie.', actions:[{ type:'view:year' }] },
      { id:'a5', tag:'Tag 1', title:'⭐ Ziel-Abfrage zum Leitgedanken', duration:30,
        moderation:'Stille Abfrage 1 bis 10: Wie sehr haben wir den Leitgedanken im vergangenen Jahr gelebt? Werte einsammeln, Begründungen anhören, nicht diskutieren.',
        hinweis:'Der Score ist ein Gesprächsöffner, kein Leistungsurteil.', actions:[{ type:'scoreInput' }] },
      { id:'a6', tag:'Tag 2', title:'Handlungsfelder bestätigen, anpassen, neu setzen oder beenden', duration:75,
        moderation:'Je Handlungsfeld ein Entscheid: bestätigen, anpassen, neu oder beenden. Grundlage sind Bilanz, Umfeld und Annahmen von Tag 1. Ergebnis direkt in der View «Jahr» erfassen.',
        hinweis:'Weniger ist mehr: lieber vier echte Handlungsfelder als sieben halbherzige.', actions:[{ type:'view:year' }] },
      { id:'a7', tag:'Tag 2', title:'Jahresziele je Handlungsfeld', duration:75,
        moderation:'Maximal drei Jahresziele je Handlungsfeld, messbar und wo möglich mit KPI-Bezug. Für jedes Ziel: Wer ist verantwortlich, welcher Zielwert gilt?',
        hinweis:'Ein Ziel ohne Messgrösse ist eine Absicht.', actions:[{ type:'view:year' }] },
      { id:'a8', tag:'Tag 2', title:'Neuer Leitgedanke', duration:30,
        moderation:'Leitgedanke für das Planungsjahr gemeinsam formulieren. Mehrere Vorschläge sammeln, auf zwei verdichten, entscheiden.',
        hinweis:'Der Leitgedanke trägt durch alle Score-Abfragen des Jahres.', actions:[{ type:'view:year' }] },
      { id:'a9', tag:'Tag 2', title:'Initiativen-Portfolio priorisieren (Wirkung vs. Machbarkeit)', duration:60,
        moderation:'Jede Initiative auf Wirkung und Machbarkeit (1 bis 5) einschätzen. Danach Portfolio-Entscheid je Initiative: weiterführen, beschleunigen, pausieren oder stoppen. Diese Entscheide gelten als Halbjahres-Entscheid des zweiten Halbjahres.',
        hinweis:'Ohne Stopp-Entscheide wächst das Portfolio, bis nichts mehr fertig wird.', actions:[{ type:'view:year' }] },
      { id:'a9b', tag:'Tag 2', title:'Strategische Abhängigkeiten zwischen Handlungsfeldern', duration:30,
        moderation:'Welche Handlungsfelder bedingen einander? Für jede strategische Abhängigkeit (Typ «wirkt auf» oder «benötigt Ressource») einen Eintrag erfassen. Daraus entstehen Prüfaufträge in den Teilstrategien der betroffenen Einheiten. Danach die hereingetragenen E1-Abhängigkeiten durchgehen.',
        hinweis:'Abhängigkeiten zwischen Handlungsfeldern sind der häufigste Grund, warum Teilstrategien nicht zusammenpassen.', actions:[{ type:'deps' }, { type:'view:deps' }] },
      { id:'a10', tag:'Tag 2', title:'Übergabe an den Budgetprozess', duration:30,
        moderation:'Liste der strategisch begründeten Budgetanträge je Handlungsfeld festhalten. Hinweis an alle: Die Tarife für das Folgejahr sind bereits publiziert (bis 31. August); diese Strategie wirkt auf das Budget des Folgejahres und auf die Tarife frühestens im übernächsten Jahr.',
        hinweis:'Strategie steuert das Budget, nicht umgekehrt.', actions:[{ type:'view:year' }] },
      { id:'a11', tag:'Tag 2', title:'⭐ Check-out-Score', duration:20,
        moderation:'«Wie zufrieden bin ich mit dem Ergebnis dieser Klausur?» 1 bis 10, kurze Begründung. Erwartungen vom Check-in abgleichen. Abschluss durch {mod}.',
        hinweis:'', actions:[{ type:'scoreInput' }, { type:'session' }] },
    ],
  },
  halfyear: {
    intro:'Geführter Halbjahres-Review · 1 Tag · Portfolio und Ressourcen',
    steps: [
      { id:'h1', tag:'Einstieg', title:'Check-in', duration:15,
        moderation:'Blitzrunde: «Was ist im Portfolio aus meiner Sicht gerade das grösste Risiko?» {mod} beginnt.', hinweis:'', actions:[] },
      { id:'h2', tag:'Portfolio', title:'Portfolio-Review aller Initiativen', duration:90,
        moderation:'Jede Initiative kurz: Fortschritt, Wirkung, Ressourcenbedarf. Danach Entscheid je Initiative: weiterführen, beschleunigen, pausieren oder stoppen, mit Begründung. Pausierte und gestoppte Initiativen verschwinden aus dem Monats-Kanban.',
        hinweis:'Jeder Entscheid braucht eine Begründung, sonst wird er im nächsten Review wieder geöffnet.', actions:[{ type:'view:halfyear' }] },
      { id:'h2b', tag:'Portfolio', title:'Übergreifende Prioritäten und Abhängigkeiten', duration:45,
        moderation:'Abhängigkeitsmatrix E1 und Kapazitätskonflikte der Einheiten: Wo übersteigen die Anforderungen anderer Einheiten die Kapazität? Welche Einheit priorisiert wie? Eskalierte Abhängigkeiten entscheiden. Teilstrategien gegen den Fortschritt prüfen.',
        hinweis:'Hier wird die Spannung zwischen Leistungserbringer und Marktbereich entschieden, nicht in der Wochenrunde.', actions:[{ type:'deps' }, { type:'view:deps' }, { type:'view:unit' }] },
      { id:'h3', tag:'Ressourcen', title:'Ressourcen-Abgleich', duration:45,
        moderation:'Kapazität je Person und Budget je Initiative gegen das Portfolio stellen. Wo passt es nicht? Was folgt daraus für die Entscheide aus dem Portfolio-Review?',
        hinweis:'', actions:[{ type:'view:halfyear' }] },
      { id:'h4', tag:'KPI', title:'KPI-Halbjahresbilanz gegen Jahresziele', duration:45,
        moderation:'Jahresziele mit KPI-Bezug durchgehen: Ist, Ziel, Ampel. Nur Abweichungen diskutieren.',
        hinweis:'', actions:[{ type:'cockpit' }] },
      { id:'h5', tag:'Bericht', title:'Bericht an Verwaltungsrat und Eigentümer vorbereiten', duration:30,
        moderation:'Berichtsentwurf aus den Daten erzeugen, gemeinsam lesen und ergänzen. Was muss der Verwaltungsrat entscheiden, was nur wissen?',
        hinweis:'Der Entwurf ist ein Ausgangspunkt, kein fertiger Bericht.', actions:[{ type:'view:halfyear' }] },
      { id:'h6', tag:'Zusammenarbeit', title:'Zusammenarbeit der GL reflektieren', duration:30,
        moderation:'Was läuft in der Zusammenarbeit der Geschäftsleitung gut, was soll im nächsten Halbjahr anders werden? Jede Person äussert sich, {mod} hört zuletzt zu und fasst zusammen.',
        hinweis:'Diese Runde braucht psychologische Sicherheit.', actions:[] },
      { id:'h7', tag:'Abschluss', title:'⭐ Check-out-Score', duration:15,
        moderation:'«Bin ich mit dem Ergebnis dieses Reviews zufrieden?» 1 bis 10, kurze Begründung.',
        hinweis:'', actions:[{ type:'scoreInput' }, { type:'session' }] },
    ],
  },
  quarterly: {
    intro:'Geführter Quartals-Workshop · 1 bis 2 Tage · Initiativen und Massnahmen',
    steps: [
      { id:'q1', tag:'Tag 1', title:'Check-in & Energie', duration:15,
        moderation:'Jede Person antwortet: «Wie komme ich heute an, auf einer Skala von 1 (wenig Energie) bis 3 (voll dabei)?» {mod} moderiert und antwortet zuerst. Kein Kommentar zu den Antworten.',
        hinweis:'Ziel ist echte Präsenz, nicht Effizienz.', actions:[] },
      { id:'q2', tag:'Tag 1', title:'Rückblick letztes Quartal', duration:40,
        moderation:'Gemeinsame Ampelbewertung der Handlungsfelder: grün auf Kurs, gelb Aufmerksamkeit nötig, rot Handlungsbedarf. Was haben wir erreicht, was ist offen geblieben? Keine Schuldzuweisungen, nur Fakten und Erkenntnisse.',
        hinweis:'Offene Punkte sichtbar machen schafft Vertrauen.', actions:[{ type:'session' }] },
      { id:'q3', tag:'Tag 1', title:'⭐ Leitgedanke Score-Abfrage', duration:25,
        moderation:'Stille Abfrage 1 bis 10: Wie haben wir den Leitgedanken im letzten Quartal erlebt? Werte einsammeln, Durchschnitt berechnen, Begründungen anhören.',
        hinweis:'Ein ehrlicher tiefer Wert ist wertvoller als ein geschönter hoher.', actions:[{ type:'scoreInput' }] },
      { id:'q4', tag:'Tag 1', title:'Pause', duration:15, moderation:'Bewusste Unterbrechung.', hinweis:'', actions:[] },
      { id:'q5', tag:'Tag 1', title:'Geschäftskontext-Runde', duration:80,
        moderation:'Jede Person hat 5 Minuten für ein Update aus ihrem Bereich: Was bewegt uns? Was kommt auf uns zu? Reihenfolge: {reihenfolge}. Keine Fragen während der Updates, danach 10 Minuten offene Diskussion.',
        hinweis:'Hier wird das stille Wissen im Raum sichtbar.', actions:[{ type:'cockpit' }] },
      { id:'q6', tag:'Tag 1', title:'Initiativen justieren', duration:90,
        moderation:'Handlungsfelder und Leitgedanke sind im Jahres-Strategiereview gesetzt. Hier: Welche Initiativen brauchen neue Schwerpunkte? Welche Initiative fehlt, um ein Jahresziel zu erreichen?',
        hinweis:'Grundsatzfragen zur Richtung gehören in den Strategiereview, nicht in den Quartals-Workshop.', actions:[{ type:'newInitiative' }] },
      ...QUARTERLY_PLANNING.map(st => ({ ...st, tag:'Tag 2', hinweis: st.id === 'p1' ? 'Lieber drei Massnahmen, die wirklich passieren, als acht, die auf halbem Weg stecken bleiben.' : st.hinweis })),
      { id:'q10', tag:'Tag 2', title:'Zusammenarbeit reflektieren', duration:30,
        moderation:'Kurze Retrospektive zur Zusammenarbeit im Gremium. Jede Person äussert sich, {mod} hört zuletzt zu und fasst zusammen.',
        hinweis:'', actions:[] },
      { id:'q11', tag:'Tag 2', title:'⭐ Check-out-Score & Board finalisieren', duration:30,
        moderation:'Board aktualisieren: Commitments eintragen, Verantwortlichkeiten bestätigen. Dann Check-out-Score 1 bis 10 mit kurzer Begründung.',
        hinweis:'Der Abschluss-Score ist der nächste Baseline-Wert.', actions:[{ type:'scoreInput' }, { type:'session' }] },
    ],
  },
  monthly: {
    intro:'Geführtes Monatstreffen · ½ bis 1 Tag · Massnahmen und Kapazität',
    steps: [
      { id:'m1', tag:'Einstieg', title:'Check-in (Energie 1–3)', duration:10, moderation:'Blitzrunde: eine Zahl von 1 bis 3, optional ein Wort. {mod} beginnt.', hinweis:'', actions:[] },
      { id:'m2', tag:'Lage', title:'Cockpit-Review', duration:20,
        moderation:'Gemeinsam durch die Gesamtübersicht: Welche KPIs sind gelb oder rot? Nur Abweichungen kommentieren. Ressort-Updates kurz durchgehen: Gibt es dringenden Entscheidungsbedarf?',
        hinweis:'Das Cockpit ersetzt das Briefing.', actions:[{ type:'cockpit' }] },
      { id:'m3', tag:'Score', title:'⭐ Score-Abfrage Leitgedanke', duration:15, moderation:'Monatliche Messung zum Leitgedanken. Trend besprechen: Hat sich etwas verändert? Warum?', hinweis:'', actions:[{ type:'scoreInput' }] },
      { id:'m4', tag:'Rückblick', title:'Board-Status Vormonat', duration:30, moderation:'Welche Massnahmen wurden abgeschlossen, welche überziehen, wo gibt es Blocker? Nur Status, keine Rechtfertigungen.', hinweis:'', actions:[{ type:'session' }] },
      { id:'m5', tag:'Planung', title:'Fokus nächster Monat', duration:45, moderation:'Welche Massnahmen nehmen wir diesen Monat an? Kapazitäten prüfen, Swimlane-Zuordnung bestätigen.', hinweis:'Nicht mehr als zwei bis drei neue Massnahmen je Swimlane.', actions:[{ type:'newThema' }] },
      { id:'m5b', tag:'Abhängigkeiten', title:'Abhängigkeiten: Was brauchen wir von anderen?', duration:20,
        moderation:'Neue Abhängigkeiten zu anderen Einheiten identifizieren und hereingetragene prüfen. Verdichtete Einheiten-Abhängigkeiten durchgehen: Was ist vereinbart, was gefährdet?',
        hinweis:'', actions:[{ type:'deps' }] },
      { id:'m6', tag:'Entscheide', title:'Offene Entscheidungspunkte', duration:30, moderation:'Entscheidungen aus den Ressort-Updates strukturiert behandeln: Entscheid formulieren, Kontext kurz, Entscheid. Was länger als 5 Minuten braucht, bekommt einen eigenen Termin.', hinweis:'', actions:[] },
      { id:'m7', tag:'Abschluss', title:'Check-out & Dokumentation', duration:10, moderation:'Ein-Satz-Check-out. Treffen dokumentieren, nächsten Termin bestätigen.', hinweis:'', actions:[{ type:'session' }] },
    ],
  },
  weekly: {
    intro:'Geführte Wochenrunde · 2 Stunden · Operative Steuerung',
    steps: [
      { id:'w1', tag:'Einstieg', title:'Energie-Check', duration:5, moderation:'Energie 1 bis 3, eine Zahl. Hat jemand etwas Dringendes, das die Agenda verändert?', hinweis:'Wer 1 sagt, hat oft einen Blocker, der alle betrifft.', actions:[] },
      { id:'w2', tag:'Status', title:'Status-Runde', duration:35, moderation:'Jede Person: Was habe ich letzte Woche gemacht, was kommt diese Woche, wo bin ich blockiert? Board live aktualisieren. Höchstens 8 Minuten pro Person.', hinweis:'Nur aktive Massnahmen besprechen.', actions:[] },
      { id:'w3', tag:'Blocker', title:'Blocker & Abhängigkeiten', duration:25, moderation:'Wer wartet auf wen? Was nicht in 2 Minuten lösbar ist, bekommt einen eigenen Termin.', hinweis:'', actions:[] },
      { id:'w3b', tag:'Blocker', title:'Abhängigkeiten erfassen', duration:5,
        moderation:'Jeden Blocker als Abhängigkeit erfassen: Typ (liefert, blockiert, benötigt Entscheid, benötigt Ressource) und Ziel zuordnen. Was andere Einheiten betrifft, geht automatisch ins Monatstreffen.',
        hinweis:'', actions:[{ type:'deps' }] },
      { id:'w4', tag:'Kapazität', title:'Kapazitäten klären', duration:10, moderation:'Wer hat Luft, wer ist am Limit? Was kann verschoben oder delegiert werden?', hinweis:'', actions:[] },
      { id:'w5', tag:'Entscheide', title:'Abstimmungen', duration:20, moderation:'Nur was heute entschieden werden muss. Je Entscheid: Worum geht es, wer entscheidet, Ergebnis festhalten.', hinweis:'', actions:[] },
      { id:'w6', tag:'Ausblick', title:'Nächste Woche planen', duration:5, moderation:'Neue Aktivitäten einplanen, Prioritäten setzen, Commitments aussprechen.', hinweis:'', actions:[{ type:'newThema' }] },
      { id:'w7', tag:'Abschluss', title:'Check-out & Dokumentation', duration:5, moderation:'Eine Sache, die ich mitnehme. Treffen kurz dokumentieren.', hinweis:'', actions:[{ type:'session' }] },
    ],
  },
};

function fill(text) {
  const mod = moderatorId();
  const order = [...PERSONS.filter(p => p.id !== mod), ...PERSONS.filter(p => p.id === mod)].map(p => p.id).join(' → ');
  return (text || '').replaceAll('{mod}', mod || 'Vorsitz').replaceAll('{reihenfolge}', order);
}

// Agenda eines Formats; Halbjahres- und Strategieformat erhalten den Planungsteil,
// wenn sie den Quartals-Workshop ersetzen.
export function agendaFor(type, cadence) {
  const meta = FORMAT_META[type];
  const base = BASE[type];
  let steps = base.steps;
  if ((type === 'annual' || type === 'halfyear') && cadence?.replaceQuarterly) {
    const planTag = type === 'annual' ? 'Tag 2' : 'Planung';
    const plan = QUARTERLY_PLANNING.map(st => ({ ...st, tag: planTag }));
    steps = [...steps.slice(0, -1), ...plan, steps[steps.length - 1]];
  }
  steps = [...steps, { id:`${type}-dec`, tag:'Abschluss', title:'Entscheide festhalten', duration:10,
    moderation:'Entscheidungsbedarf aus den Ressort-Updates durchgehen und ins Entscheidungsregister übernehmen: Entscheid, Kenntnisnahme oder vertagt, mit Verantwortung und Termin. Ein Entscheid zu einer Abhängigkeit «benötigt Entscheid» erledigt diese.',
    hinweis:'Was nicht im Register steht, ist nicht entschieden.', actions:[{ type:'decisions' }] }];
  return {
    type, label: formatTitle(type), color: meta.color, icon: meta.icon, intro: `${base.intro} · Gremium: ${formatGremium(type)}`,
    steps: steps.map(st => ({ ...st, moderation: fill(st.moderation), hinweis: fill(st.hinweis) })),
  };
}

// Uhrzeiten aus den Dauern berechnen; jeder «Tag …» beginnt neu um 09:00
export function withTimes(steps, start = '09:00') {
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  let cur = toMin(start); let lastDay = null;
  return steps.map(st => {
    const day = st.tag.startsWith('Tag') ? st.tag : lastDay;
    if (day && day !== lastDay && lastDay !== null) cur = toMin(start);
    lastDay = day;
    const at = fmt(cur); cur += st.duration;
    return { ...st, at };
  });
}

export function totalMinutes(steps) { return steps.reduce((sum, st) => sum + st.duration, 0); }
