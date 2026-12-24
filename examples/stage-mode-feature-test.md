---
duration: 2
breaks: hybrid
stage:
  warning: 15
  preview: true
  biblePreview: true
  awake: true
---
# Stage Mode – Funktionstest

Öffne diese Notiz in Stage Mode (Befehlspalette oder Symbol in der Seitenleiste) und arbeite die Seiten von oben nach unten durch. Jeder Abschnitt ist ein Testbereich; die Anweisungen sagen, worauf du achten oder was du antippen sollst. Diese Datei übt auch die **Notizboxen aus 1.6.0** am Ende. Ein Fußnoten-Test steckt in diesem ersten Absatz.[^test] Klicke die hochgestellte 1: Stage Mode blättert zur Definition am Ende dieses Textabschnitts und scrollt sie in Sicht; der ↩-Link springt zurück. Das funktioniert auch bei aktiver Sperre (siehe Abschnitt 10).

## 1 · Timer

- Tippe oben in der Mitte auf die Uhr: Der **2-Minuten-Countdown** startet (aus `duration: 2`).
- Erneut tippen: Pause. Erneut tippen: weiter.
- **Uhr lange drücken (~0,8 s):** Der Timer stoppt und setzt auf 2:00 zurück.
- Starte ihn und lass ihn laufen: In den letzten 15 Sekunden wechselt die Uhr zur **Warnfarbe** (siehe `warning: 15` im Frontmatter dieser Notiz). Bei null wird sie rot und zählt die überzogene Zeit mit Minuszeichen weiter.
- Ohne `duration` zählt die Uhr aufwärts; `duration: 0` zählt immer aufwärts. Gebrochene Werte wie `duration: 2.5` sind erlaubt (Minuten). Denselben Warnwert kannst du in den Plugin-Einstellungen unter **Warnung vor Ablauf** für alle Notizen einstellen (0 = aus; gilt ab dem nächsten Öffnen) — diese Notiz überschreibt ihn mit 15.
- **Uhr umschalten:** Öffne **Aa → Optionen für diese Sitzung** und wähle unter **Uhr** direkt **Stoppuhr**, **Uhrzeit** (zeigt die aktuelle Ortszeit im Format `HH:MM`, nicht antippbar) oder **Aus** (Uhr ausgeblendet). Der aktive Modus ist hervorgehoben. In der Bibel-Leseansicht bleibt die Uhr auch bei „Aus“ sichtbar. Derselbe Modus steht in den Plugin-Einstellungen unter **Zeit und Gliederung → Uhr** bzw. im Frontmatter als `stage: { clock: timer | time | off }`.

## 2 · Navigation

**Tastatur / Presenter:** `→`, `Bild ↓`, `Leertaste` = weiter · `←`, `Bild ↑`, `Umschalt+Leertaste` = zurück · `Pos1` / `Ende` = erste / letzte Seite. Einmal `Esc` öffnet die Beenden-Leiste (oder schließt ein Menü), zweimal `Esc` innerhalb von 3 Sekunden beendet Stage Mode. Mit `Tab` fokussierte Schaltflächen aktiviert die `Leertaste` — zum Blättern weiterhin die Pfeiltasten nutzen.

**Touch / Maus:** Tippe auf die äußeren 20 % links/rechts zum Blättern, wische zum Seitenwechsel, tippe in die Mitte, um die Leiste **Gliederung / Beenden** ein- oder auszublenden (sie erscheint auch ~4 Sekunden beim Start). Links, Kontrollkästchen, Callouts und Medien haben Vorrang vor dem Antippen zum Blättern (getestet in Abschnitt 8). Die ‹/›-Schaltflächen an den Rändern blättern ebenfalls (an Anfang und Ende sind sie deaktiviert). Auf dem Handy läuft Stage Mode im Vollbild ohne Obsidians untere Navigation. Die dünne Leiste am unteren Rand zeigt den Seitenfortschritt.

**Scrollende Seiten:** Ist eine Seite höher als der Bildschirm, scrollt **Weiter** jeweils ~85 % der Höhe und wechselt erst am ganz Ende die Seite. Auf einem großen Bildschirm passt dieser ganze Abschnitt auf eine Seite — dann geht Weiter zu Recht direkt zur nächsten Folie (Abschnitt 3). Um das Scroll-Verhalten zu sehen, mache das Fenster kürzer oder die Schrift größer (Aa → A+), bis der untere Teil dieser Seite abgeschnitten ist, und drücke dann mehrfach Weiter: Du bewegst dich zuerst auf dieser Seite nach unten und blätterst erst am Ende um.

## 3 · Seitenumbrüche

Diese Notiz nutzt `breaks: hybrid`: neue Seite bei jeder `##`-Überschrift und wenn der Platz ausgeht. Die Überschrift oben blieb absichtlich auf der Titelseite.

**Erzwungener Umbruch:** Der nächste Absatz steht in *jedem* Umbruch-Modus auf einer eigenen Seite, wegen eines HTML-Seitenkommentars im Quelltext:

<!-- page -->

Hallo von der Seite mit dem erzwungenen Umbruch! Keine Überschrift nötig.

**Querlinie:** Der Text unter der Linie ist nur im Modus `hr` eine neue Seite:

Text vor der Linie.

---

Text nach der Linie – hat dich der Modus `hr` auf eine neue Seite gebracht?

Öffne jetzt **Aa → Seitenumbruch** und schalte zwischen Hybrid / H2 / Auto / `---` um. Beobachte, wie sich diese Seite und der lange Navigationsabschnitt neu aufteilen (im H2- und `hr`-Modus bleiben lange Abschnitte auf einer scrollbaren Seite). Schließe Stage Mode und öffne sie erneut: Beim nächsten Öffnen gilt wieder das `breaks: hybrid` aus dieser Notiz.

## 4 · Darstellung (Aa-Menü)

- **A− / A+** ändert die Schriftgröße (Grenzen: 10 px bis 52 px, die Schaltflächen werden an den Grenzen deaktiviert); der Inhalt passt sich der neuen Größe an.
- Wechsle **Schriftart** (Sans, Offen, Serif, Theme = deine Obsidian-Schrift), **Zeilenabstand** (Kompakt / Normal / Luftig) und **Thema** — probiere **Gelb** (das warme Gelb einer Moderationskarte), Hell, Dunkel und Papier. Auch Callouts bleiben in Hell/Dunkel lesbar, egal welche Darstellung der Vault nutzt.
- Das sind Geräteeinstellungen: Schließe Stage Mode und öffne sie erneut — deine Wahl ist noch da.
- Verändere die Fenstergröße oder drehe das Gerät (Hoch-/Querformat): Die Seiten teilen sich neu auf, deine Position bleibt erhalten.
- **Fetter Text erscheint wie mit gelbem Textmarker markiert**, solange „Kernaussagen“ an ist — wie dieser Satz (der Text bleibt fett und in normaler Farbe). Schalte die Option in den Sitzungsoptionen aus und wieder ein, um den Unterschied zu sehen.
- Auch mit `==…==` markierter Text sieht so aus: ==dieser Satz ist mit dem Textmarker markiert==.

### Eine Überschrift der Ebene 3

Kleine Überschriften erscheinen kleiner, Listen und Zitate bleiben lesbar; nummerierte Listen behalten ihre Nummerierung auch nach einer Aufteilung auf mehrere Seiten:

- erster Punkt
- zweiter Punkt mit **fettigem Anfang**
- dritter Punkt

1. nummerierter Punkt eins
2. nummerierter Punkt zwei
3. nummerierter Punkt drei

> Ein Blockquote erscheint als Zitat, wie ein Manuskript-Zitat.

## 5 · Gliederung und Vorschauen

Tippe auf die **Seitenzahl** (oben rechts) oder auf die Mitte-Leiste: Die **Gliederung** öffnet sich. Die aktuelle Seite ist markiert, Überschriften werden zu Einträgen, und der letzte Eintrag führt zu **Beenden …**. Springe von hier zur ersten und zur letzten Seite.

Die Zeile unten in der Mitte zeigt die nächste Seite an („Nächste Zeile“, für diese Notiz per `preview: true` eingeschaltet). Die Vorschau für die nächste Seite ist besonders, weil sie mit einer Bibel-Lesekarte beginnt:

<!-- page -->

> [!lesen] Jesaja 41:10
> Fürchte dich nicht, denn ich bin mit dir.

Wenn die Bibel-Vorschau an ist, meldete die vorherige Seite: „Als Nächstes · 📖 Lies Jesaja 41:10“ — mit Vorrang vor der normalen Vorschau der nächsten Zeile. Schalte beide Vorschauen in den Sitzungsoptionen um und blättere hin und her.

## 6 · Bibelkarten und automatische Erkennung

> [!bibel]
> ![[Psalm 77#11-12, 14]]

Tippe auf die **Titelzeile** der Karte (Tastatur: mit `Tab` fokussieren, dann `Enter`): Die Leseansicht öffnet sich groß, mit sichtbarer Uhr — auch wenn die Uhr sonst ausgeblendet ist. Erneut tippen, `Enter` oder `Esc` drücken, um zur genauen bisherigen Position (inkl. Scrollposition) zurückzukehren. Wischen oder `←`/`→` schließt die Leseansicht und blättert im Manuskript zur nächsten/vorherigen Seite. (Erfordert die Kapitelnotiz `Psalm 77` — in diesem Vault vorhanden.)

> [!bibel] Lies Psalm 23:1
> Der Herr ist mein Hirte; mir wird nichts mangeln.

Ein Titel, der mit „Lies …“ beginnt, macht aus einer `[!bibel]`-Karte eine grüne Lesekarte, genau wie `[!lesen]`.

Auch Kapitelwechsel, Kurzformen und mehrere Einbettungen in einer Karte funktionieren — hier mit `1Mo` als Kurzform für 1. Mose:

> [!bibel]
> ![[Psalm 77#20-78:1]]
> ![[1Mo 49:33-50:2]]

Ein Buch mit nur einem Kapitel braucht keine Kapitelnummer:

> [!bibel]
> ![[Judas#3-4]]

Fehlerfall (optional — ersetze `99` durch eine fehlende Versnummer deiner Kapitelnotiz): Die Karte meldet „Vers nicht gefunden“, statt zu verschwinden. Ebenso erscheint ein Hinweis wie „Psalm 78 nicht gefunden“, wenn eine Folgekapitel-Datei im selben Ordner fehlt.

> [!bibel]
> ![[Psalm 77#99]]

**Automatische Erkennung:** Schalte in den Sitzungsoptionen „Bibelstellen automatisch erkennen“ ein und lies dann diese Zeile: Lies Psalm 37:10, 11, den Bereich Psalm 38:1-2, die Kurzform Ps 37:29, den Kapitelwechsel Psalm 77:20-78:1, die Folge Jesaja 1:18; 38:17 und auch Jesaja 41:10. Alle Stellen sollten blau erscheinen, die „Lies …“-Stelle zusätzlich fett und unterstrichen. Schlicht bleiben müssen Uhrzeiten wie 14:30 Uhr, ungültige Stellen wie Psalm 999:1 und diese hier im Code: `Psalm 1:1`. Schalte die Option wieder aus — die Hervorhebungen verschwinden.

## 7 · Regiehinweise und Kernaussagen

Hinweise bleiben als rote Plaketten sichtbar und lösen nie eine Wiedergabe aus: [Pause] [Bild 1] [Bild links] [Bild rechts] [Danke für das Bild] [Umblättern] [Interview] [Loben] [Video] [Frage] [Warten] [Betonen] [Blickkontakt]

[Warten]

Ein Hinweis auf einer eigenen Zeile sollte beim folgenden Inhalt bleiben, wenn ein Seitenumbruch sie trennen würde (Smart-Modus). **Kernaussagen in Fettdruck** erscheinen wie mit gelbem Textmarker markiert — dieser ganze Satz ist eine.

## 8 · Callouts, Links, Aufgaben, Medien

> [!warning] Warn-Callout
> Orange-roter Akzent.

> [!success] Erfolgs-Callout
> Grüner Akzent, für Dinge, die geklappt haben.

> [!example] Beispiel-Callout
> Neutraler Akzent. Alle normalen Callout-Typen bleiben sichtbar.

> [!danger] Gefahren-Callout
> Roter Akzent wie bei [!warning].

> [!tip] Tipp-Callout
> Grüner Akzent wie bei [!success].

Ziele mit Vorrang vor dem Blättern — nichts davon sollte die Seite wechseln: dieser [externe Link](https://example.com), ein [[_Inbox/TODO System|interner Link zu einer anderen Notiz]], ein [[Stage Mode - Gibt Es Nicht|unaufgelöster Link]] und die Kontrollkästchen:

- [ ] Eine offene Aufgabe – tippe sie an
- [x] Eine erledigte Aufgabe

![[ueberflieger.jpg|400]]

Auch Tippen oder Wischen auf dem Bild darf nicht die Seite wechseln.

| Funktion | Wo |
| --- | --- |
| Code | `inline` und unten |
| Tabelle | diese kleine Tabelle |

```markdown
<!-- page -->
```
Ein Seitenumbruch-Kommentar in einem Codeblock darf die Seite nicht teilen.

## 9 · Notizboxen (neu in 1.6.0)

Klicke oder tippe in die Box unten und schreibe. Die Box beginnt mit dem gespeicherten Text, einschließlich der Leerzeile und der zitierten Zeile. Warte einen Moment — der Status am Box-Titel sollte zu **Gespeichert** wechseln. Schließe Stage Mode und öffne diese Notiz erneut: Dein Text ist noch da, weil er in diese Datei zurückgeschrieben wurde. Prüfe auch den Quelltext im Editor. Optionaler Leertest: Lösche den gesamten Text dieser Box — nach dem Speichern und erneutem Öffnen ist sie leer (die Box-Zeile bleibt, nur ihr Text verschwindet).

> [!notiz-antworten] Antworten aus dem Publikum
>
> Frau Müller: …
>
> > Eine zitierte Zeile bleibt ein Zitat

Diese zweite Box beginnt leer mit drei Zeilen. Schreibe ein gutes Dutzend Zeilen: Sie wächst und scrollt ab der Höhenbegrenzung innen. Pfeiltasten, `Leertaste`, `Pos1`/`Ende` und `Enter` bearbeiten den Text — sie dürfen keine Seiten umblättern. `Esc` verlässt zuerst die Box; ein zweites `Esc` beendet. Verlasse die Box (tippe außerhalb): Der folgende Text darf auf die nächste Seite rutschen.

> [!notiz-leer] Leere Box – hier viel schreiben

Diese Box hat keinen Titel und heißt deshalb schlicht „Notizen“ (das optionale `+` direkt nach der schließenden Klammer ist Obsidians Falt-Syntax und gehört nicht zur ID):

> [!notiz-ideen]+
>
> Idee zum Ausprobieren

Diese Box ist **statisch**: Ihre ID `antworten` wird oben schon benutzt, also ist nur die erste Box mit einer ID bearbeitbar.

> [!notiz-antworten] Doppelte ID (statisch)
>
> Ich bleibe ein normaler Callout.

Ohne ID, ebenfalls statisch:

> [!notiz] Ohne ID (statisch)
>
> Ich auch.

Optionaler Konflikt-Test: Während Stage Mode offen ist, ändere den Text der `antworten`-Box in einem zweiten Obsidian-Fenster, komme zurück und schreibe hier. Die Box sollte zu „Nicht gespeichert“ wechseln, statt die andere Änderung zu überschreiben.

In einem Codeblock wird aus einer Notizbox kein Eingabefeld — sie bleibt sichtbarer Code:

```markdown
> [!notiz-geheim] Kein Eingabefeld
> Dieser Text bleibt Code.
```

## 10 · Sperre, Sitzungsoptionen, Wiederaufnahme

Öffne **Aa → Sperren**: Während der Sperre wird die Aa-Schaltfläche zum Schloss (tippe sie oben links zum Entsperren an; sonst enthält das Aa-Menü „Entsperren“). Teste: Das Erscheinungsbild-Menü ist verborgen, Links sind nicht anklickbar (Ausnahme: Fußnoten — die 1 im ersten Absatz springt auch gesperrt zur Definition), das lange Drücken zum Zurücksetzen der Uhr ist blockiert, **Beenden** ist blockiert, bis entsperrt wird — aber Blättern (auch ‹/›), Gliederung, Uhr starten/pausieren und das Schreiben in Notizboxen funktionieren weiter.

Schalte in **Aa → Optionen für diese Sitzung** jeden Schalter einmal um und beobachte die Wirkung: Uhr (Stoppuhr → Uhrzeit → Aus → Stoppuhr), Fortschrittsbalken, Vorschauen, Kernaussagen (Textmarker), Smart-Zusammenhalt, Regiehinweise, Bibel-Vergrößerung (Titel antippen funktioniert dann nicht mehr), Bibel-Vorschau, automatische Erkennung und **Notizboxen** aus (Boxen werden normale Callouts mit ihrem gespeicherten Text) und wieder an. Auch die vier Sperre-Teilschalter (**Sperre schützt Darstellung / Links / die Uhr / vor Beenden**) kannst du einzeln umschalten — ihre Wirkung siehst du erst bei aktiver Sperre. Nicht in den Sitzungs-Schaltern stehen **Gesperrt starten**, **Bildschirm wach halten** und **Sync Engine pausieren**: Sie wirken aus den Plugin-Einstellungen (bzw. aus dem Frontmatter, `lock`/`awake`).

**Wiederaufnahme:** Verlasse Stage Mode mitten auf einer Seite bei laufendem Timer und öffne diese Notiz innerhalb von fünf Minuten erneut — du kehrst zur selben Seite zurück und der Timer lief weiter (die Unterbrechung zählt nicht mit). Ein pausierter Timer bleibt stehen. Nach einem Obsidian-Neustart ist der Zustand weg. Umgeschaltete Sitzungs-Optionen bleiben bei der Wiederaufnahme erhalten, solange sich der zugehörige Wert in den Plugin-Einstellungen oder im Frontmatter nicht geändert hat.

**Sync Engine (optional):** Aktiviere „Sync Engine pausieren“ in den Plugin-Einstellungen, starte Stage Mode und prüfe bei den Community-Plugins, dass Sync Engine entladen ist; beim Beenden wird sie neu geladen. Ein laufender Abgleich darf zuerst fertig werden (Stage Mode prüft alle zwei Sekunden auf Leerlauf). Gelingt die Pause nicht sicher — etwa bei unbekanntem Status — meldet Stage Mode das per Hinweis und Sync Engine bleibt aktiv. Wird sie während des Vortrags von dir deaktiviert, lädt Stage Mode sie beim Beenden nicht neu.

**Bildschirm wach halten** ist für diese Notiz an: Lass das Gerät eine Minute im Leerlauf — der Bildschirm sollte an bleiben (sofern dein Gerät das unterstützt).

---

[^test]: Fußnoten-Test: Ein Klick auf die 1 im ersten Absatz springt zu dieser Definition. In Obsidian steht sie unten in der Notiz; Stage Mode zeigt sie am Ende des Textabschnitts, der die Referenz enthält (hier auf der Seite von Abschnitt 3, bei kleiner Höhe ggf. auf der Folgeseite). Der ↩-Link springt zurück — auch bei aktiver Sperre.
