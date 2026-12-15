# Anleitung Usability-Test v11

Prüft Abnahmekriterium 2 aus dem Umsetzungsbriefing: «Eine Person ohne Vorwissen erfasst im Weekly einen Blocker und macht daraus eine Zusage an einen anderen Bereich, ohne Erklärung, in unter zwei Minuten.»

Bisher ist der Ablauf nur per Skript geprüft (7 Klicks, rund 2 Sekunden). Ein Skript kennt den Weg und zeigt nicht, ob ein Mensch ihn findet. Dieser Test schliesst die Lücke.

## 1. Rahmen

| Punkt | Festlegung |
| --- | --- |
| Personen | 5 Personen, je einzeln. Sie kennen das Tool nicht, haben weder Konzept noch Briefing gesehen und waren an keiner Vorführung dabei. Sinnvoll sind Personen aus Beratung oder Projektarbeit, die Weekly-Treffen kennen |
| Dauer | 15 Minuten je Person, davon höchstens 5 Minuten für die Aufgabe |
| Rollen | Moderation (liest vor, schweigt sonst) und Protokoll (Zeit, Beobachtungen). Eine Person kann beides, dann mit Bildschirmaufnahme |
| Gerät | Laptop oder Bildschirm ab 13 Zoll, Maus oder Trackpad nach Wahl der Person, aktueller Chrome, Edge oder Firefox |
| Ort | Vor Ort oder per Bildschirmfreigabe. Bei Freigabe steuert die Testperson selbst |

**Warum fünf Personen:** Nach Nielsen und Landauer (1993) decken fünf Personen den grössten Teil der Bedienprobleme einer Aufgabe auf. Das gilt für das **Finden** von Problemen. Eine verlässliche Aussage über die Zeit ist mit fünf Personen nicht möglich. Das Briefing verlangt wörtlich nur eine Person. Eine einzelne Person kann aber zufällig sehr schnell oder sehr langsam sein, deshalb fünf.

## 2. Vorbereitung je Durchgang

1. Die Demo im Browser öffnen: Produktions-URL von Vercel oder lokal mit `npm run dev`.
2. Admin (⚙) öffnen: Das Häkchen **«Expertenmodus»** zuoberst ist **aus**.
3. Admin (⚙) → Reiter «Demo» → Szenario **«Ausgangslage heute»** wählen.
4. Admin → Reiter «Demo» → **«Demo zurücksetzen»** → «Ja, zurücksetzen». Vor jeder Person wiederholen, sonst sieht die nächste Person die Einträge der vorherigen.
5. Perspektive oben: **«Change und Organisationsberatung»**.
6. Ansicht **Führungsrhythmus** → im Raster «Weekly und Monthly je Bereich» das **Weekly von Change** anklicken. Die Sitzung ist jetzt offen, beim ersten Schritt.
7. In diesem Zustand übergeben. Nichts weiter anklicken.

Startpunkt ist das offene Weekly, weil das Kriterium im Weekly misst. Ob jemand das Weekly überhaupt findet, ist eine andere Frage (siehe Abschnitt 6, Zusatzaufgabe).

## 3. Begrüssung (vorlesen)

> Danke, dass du mitmachst. Wir prüfen ein Werkzeug, nicht dich. Wenn etwas nicht klappt, liegt es am Werkzeug, und genau das wollen wir finden.
>
> Ich gebe dir gleich eine Aufgabe auf einem Zettel. Bitte sag laut, was du denkst, während du arbeitest: was du suchst, was du erwartest, was dich überrascht.
>
> Ich darf dir während der Aufgabe nicht helfen. Wenn du nicht weiterkommst, sag es, dann beenden wir die Aufgabe. Das ist kein Problem.

## 4. Aufgabenkarte (ausgedruckt übergeben)

Die Karte nennt keine Knöpfe und keine Begriffe aus der Oberfläche. Sie beschreibt nur die Lage.

> Du leitest den Bereich Change und Organisationsberatung. Ihr seid gerade in eurer wöchentlichen Sitzung.
>
> Euer Workshop bei Kunde G kann nicht starten, weil der unterschriebene Vertrag fehlt. Den Vertrag muss die Administration beschaffen.
>
> 1. Halte in der Sitzung fest, dass euch das gerade aufhält und wer es lösen kann.
> 2. Sorge dafür, dass die Leitung der Administration verbindlich zusagt, den Vertrag bis Freitag nächster Woche zu beschaffen.
>
> Sag «fertig», wenn du denkst, dass beides erledigt ist.

## 5. Durchführung

- **Zeit starten**, sobald die Person die Karte gelesen hat und Maus oder Tastatur berührt.
- **Zeit stoppen** beim «fertig» oder spätestens nach 5 Minuten (Abbruch).
- Nicht helfen, nicht zeigen, nicht nicken. Bei Fragen: «Was würdest du jetzt versuchen?»
- Ein Hinweis ist nur nach einem Abbruch erlaubt und wird protokolliert. Der Durchgang gilt dann als nicht bestanden.

### Was ein Erfolg ist

Der Durchgang ist **bestanden**, wenn alles zutrifft:

1. Ein **neuer** Blocker zum Vertrag von Kunde G ist erfasst, Empfänger **Administration**.
2. Daraus ist eine **Zusage** entstanden: Wer = Leitung Administration, Was = Vertrag beschaffen (sinngemäss), Bis wann = Freitag nächster Woche (±1 Tag).
3. Kein Hinweis war nötig.
4. Die Zeit liegt unter **2:00 Minuten**.

**Prüfen nach dem «fertig»:** Ansicht **Zusagen & Beschlüsse** öffnen. Die Zusage erscheint dort mit Geber, Nehmer und Termin. Falls die Person die Sitzung nicht unterbrochen hat, zuerst «Unterbrechen».

**Bekannte Stolperstelle:** Im Weekly von Change steht bereits der Blocker «Kunde C will nur mit dem CEO sprechen». Wandelt die Person **diesen** um statt einen neuen zu erfassen, ist die Aufgabe nicht erfüllt. Das gibt dann aber einen wertvollen Befund: Die Person hat den eigenen Eintrag nicht gefunden oder nicht erkannt.

## 6. Nach der Aufgabe

**Eine Frage zur Schwierigkeit**, Skala 1 bis 7 (Single Ease Question nach Sauro):

> Wie leicht oder schwer war diese Aufgabe? 1 = sehr schwer, 7 = sehr leicht.

**Drei offene Fragen:**

1. Was war am Anfang unklar?
2. Gab es eine Stelle, an der du etwas anderes erwartet hast?
3. Was bedeutet für dich «Zusage» in diesem Werkzeug?

**Zusatzaufgabe (optional, getrennt gemessen):** Demo zurücksetzen, Ansicht «Pendenzen» öffnen, dann: «Finde die wöchentliche Sitzung deines Bereichs.» Das zeigt, ob der Weg ins Weekly ohne Vorwissen gefunden wird. Es zählt nicht zum Abnahmekriterium.

## 7. Protokollbogen (je Person)

| Feld | Eintrag |
| --- | --- |
| Person (Kürzel, kein Name) | |
| Datum, Gerät, Browser | |
| Zeit bis «fertig» (mm:ss) | |
| Blocker neu erfasst, an Administration | ja / nein |
| Zusage mit Wer, Was, Bis wann korrekt | ja / nein |
| Hinweis nötig | nein / ja: welcher |
| Abgebrochen | nein / ja, bei mm:ss |
| Bestanden | ja / nein |
| Schwierigkeit (1 bis 7) | |
| Stolperstellen (Zeit, was passierte, was gesagt wurde) | |
| Antworten auf die offenen Fragen | |

Keine Namen ins Protokoll und keine Aufnahmen ohne ausdrückliche Zustimmung. Aufnahmen nach der Auswertung löschen.

## 8. Auswertung

| Ergebnis | Bewertung |
| --- | --- |
| 5 von 5 bestanden | Kriterium erfüllt |
| 4 von 5 bestanden, die fünfte Person scheitert nicht am Kernablauf | Kriterium erfüllt, Befund trotzdem beheben |
| 3 oder weniger bestanden | Kriterium nicht erfüllt. Stolperstellen beheben, mit neuen Personen wiederholen |

Die Schwelle «4 von 5» ist ein Vorschlag, das Briefing legt keine fest.

Je Stolperstelle festhalten, **wie viele** Personen betroffen waren und **wo** im Ablauf (Blocker finden, Text erfassen, Empfänger wählen, Umwandlung finden, Zusage ausfüllen, speichern). Eine Stelle, an der zwei oder mehr Personen hängen bleiben, gilt als zu beheben.

Ergebnis in `docs/RUECKMELDUNG-v11.md`, Abschnitt 3, Punkt 2 nachtragen: Anzahl Personen, bestanden, Median der Zeit, wichtigste Stolperstellen.

## Quellen

- Nielsen, J., Landauer, T. K. (1993): *A mathematical model of the finding of usability problems.* Proceedings ACM INTERCHI '93, S. 206–213.
- Sauro, J., Dumas, J. S. (2009): *Comparison of three one-question, post-task usability questionnaires.* Proceedings CHI '09, S. 1599–1608.
