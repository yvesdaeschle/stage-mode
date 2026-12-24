# Stage Mode für Obsidian

Stage Mode zeigt deine Markdown-Notiz als blätterbares Vortragsmanuskript mit Gliederung und Timer. Die Notiz bleibt unverändert, außer dem Text, den du in Notizboxen eingibst.

## Vorschau

Die Screenshots zeigen Stage Mode in Obsidian mit der Beispielnotiz [`examples/stage-mode-demo.md`](examples/stage-mode-demo.md).

### Desktop

![Stage Mode mit der Beispielnotiz auf dem Desktop](assets/screenshots/stage-mode-desktop.png)

### Gelb-Thema in schmaler Ansicht

<img src="assets/screenshots/stage-mode-yellow.png" width="300" alt="Stage Mode im Gelb-Thema auf einem schmalen Bildschirm">

## Einen Vortrag starten

1. Öffne deine Notiz und wähle in der Befehlspalette **Stage Mode: Stage Mode öffnen**. Alternativ klickst du auf das Präsentationssymbol in der Seitenleiste. Ohne geöffnete Markdown-Notiz erscheint ein Hinweis. Auf dem Handy öffnet Stage Mode die Notiz im Vollbild und blendet Obsidians untere Navigation aus; beim Beenden wird sie wiederhergestellt.
2. Stelle unter **Aa** die Schriftgröße (16–52 px in Zweierschritten), die Schriftart (Sans, Offen, Serif oder Theme = deine Obsidian-Schrift), den Zeilenabstand (Kompakt, Normal, Luftig) und das Farbschema (Papier, Gelb, Hell, Dunkel) ein. Unter **Thema → Gelb** findest du das warme Gelb einer Moderationskarte. Die Seiten passen sich an Fenstergröße und Drehung an und halten Abstände für Geräte mit Aussparung oder Home-Indikator frei; bei reduzierter Bewegung entfällt die Einblend-Animation der Gliederung. Die dünne Leiste am unteren Rand zeigt den Seitenfortschritt.
3. Tippe auf die Uhr oben in der Mitte, sobald dein Vortrag beginnt. Ein weiterer Tipp pausiert sie. Standardmäßig ist die Uhr eine Stoppuhr; unter **Einstellungen → Stage Mode → Zeit und Gliederung** oder in den Sitzungsoptionen kannst du sie auf eine Uhrzeit umstellen oder ausblenden.
4. Zum Beenden drückst du zweimal **Esc** innerhalb von drei Sekunden. Auf dem Touchscreen tippst du in die Mitte, dann auf **Beenden** und **Wirklich beenden?**. Bei großen Bildern oder Callouts erreichst du **Beenden …** auch über die Seitenzahl oben rechts.

## Navigation

| Aktion | Tastatur oder Presenter | Maus oder Touch |
| --- | --- | --- |
| Weiter | →, Bild ↓ (PageDown) oder Leertaste | Rechts tippen oder nach links wischen |
| Zurück | ←, Bild ↑ (PageUp) oder Umschalt + Leertaste | Links tippen oder nach rechts wischen |
| Zum Anfang oder Ende | Pos1 (Home) oder Ende (End) | Erste oder letzte Seite in der Gliederung wählen |
| Gliederung öffnen | | Oben rechts auf die Seitenzahl tippen |
| Vorherige / nächste Seite | | Schaltflächen ‹ / › an den Rändern (an Anfang und Ende deaktiviert) |
| Bibel-Leseansicht öffnen / schließen | Titel mit Tab fokussieren, dann Enter / Enter oder Esc | Titelzeile antippen / in die Leseansicht tippen |
| Menü oder Gliederung schließen | Esc | Außerhalb des Menüs tippen |

Die äußeren 20 % des Lesebereichs dienen zum Blättern. Links (auch unaufgelöste), Kontrollkästchen, Callouts und Medien haben Vorrang. Ein Tipp in die Mitte blendet die Leiste mit **Gliederung** und **Beenden** ein oder aus. Beim Start ist sie etwa vier Sekunden lang sichtbar.

Wenn der Text unten ausblendet, geht die Seite noch weiter. **Weiter** scrollt zuerst um etwa 85 % der sichtbaren Höhe. Erst am Seitenende wechselst du auf die nächste Seite. **Zurück** funktioniert entsprechend in Gegenrichtung.

Wenn du eine Schaltfläche mit der Tabulatortaste ausgewählt hast, aktiviert die Leertaste diese Schaltfläche. Zum Blättern kannst du weiterhin die Pfeiltasten verwenden.

Beenden ist zweistufig: Einmal **Esc** oder **Beenden** bereitet das Beenden vor („Wirklich beenden?“, drei Sekunden gültig) und blendet die Leiste mit **Gliederung** und **Beenden** ein; ein zweites Mal innerhalb dieser Zeit beendet Stage Mode. Ohne zweiten Schritt wird die Anfrage wieder verworfen. Dasselbe gilt für **Beenden …** am Ende der Gliederung. Änderungen in Notizboxen werden beim Beenden gespeichert.

## Manuskript und Optionen

Unter **Einstellungen → Stage Mode** wählst du die Funktionen für diesen Vault; sie gelten ab dem nächsten Öffnen. **Aa → Optionen für diese Sitzung** enthält die Schnellschalter der aktuellen Sitzung; unter **Uhr** wählst du dort direkt zwischen Stoppuhr, Uhrzeit und Aus. Ausgenommen sind **Gesperrt starten**, **Bildschirm wach halten** und **Sync Engine pausieren**: Sie stehen nur in den Plugin-Einstellungen (Gruppen: Darstellung, Zeit und Gliederung, Bibel und Regie, Notizen, Sperre, Integration) — die ersten beiden kannst du zusätzlich pro Notiz setzen (siehe Tabelle unten), `pauseSync` nur dort. Die Auswahl der Schrift, des Farbschemas, des Abstands und des Seitenumbruchs bleibt wie bisher auf dem Gerät gespeichert.

Stage Mode zeigt immer die vollständige Notiz als Manuskript. Die Gliederung dient zum Springen zwischen Seiten. Nummerierte Listen behalten ihre Nummerierung (Startwert und Reihenfolge), wenn sie auf mehrere Seiten aufgeteilt werden.

### Beispiel für einen Vortrag

```markdown
---
duration: 5
stage:
  preview: true
  bibleZoom: true
  biblePreview: true
  autoBible: false
---

## Einstieg (2 Min.)

- **Was gibt uns Halt?**

> [!bibel] Lies Jesaja 41:10
> Auf welches Wort möchten wir besonders achten?

[Warten]

Welche Zusage haben wir gerade gelesen?

## Anwendung (2,5 Min.)

[Bild 1]

- **Ein konkretes Beispiel**
- Ein Gedanke für die kommende Woche

## Schluss (0,5 Min.)

[Pause]

**Was nehmen wir mit?**
```

Alle Callout-Typen bleiben sichtbar. Fettgedruckte Stellen erscheinen als Kernaussagen mit gelbem Textmarker (Schalter `highlight`, Standard an); der Text bleibt dabei fett und in der Textfarbe. Auch mit `==…==` markierter Text wird als Textmarker dargestellt.

### Bibelstellen im Vortrag

```markdown
> [!bibel]
> ![[Psalm 77#11-12, 14]]

> [!lesen]
> ![[1. Mose 49#33-50:2]]
```

- **[!bibel]** zeigt eine blaue Karte mit Buchsymbol. Der Text bleibt vollständig sichtbar.
- **[!lesen]** zeigt eine grüne Karte mit offenem Buch und „LIES“. Vorhandene Titel wie `[!bibel] Lies Jesaja 41:10` gelten ebenfalls als Lesestellen.
- Ohne eigenen Titel übernimmt Stage Mode die Stellen aus den Einbettungen. Ein eigener Titel hat Vorrang.
- Tippe auf die Titelzeile (Tastatur: mit Tab fokussieren, dann Enter) für größere Schrift und eine sichtbare Uhr — auch wenn die Uhr sonst ausgeblendet ist. Tippe erneut in die Leseansicht oder drücke Enter bzw. Esc, um zur bisherigen Position samt Scrollposition zurückzukehren. Horizontales Wischen oder ←/→ schließt die Leseansicht und blättert im Manuskript zur nächsten oder vorherigen Seite.
- Am unteren Rand erscheint die erste Lesestelle der nächsten Seite. Sie hat Vorrang vor „Nächste Zeile“. Beide Vorschauen lassen sich unabhängig schalten.

Stage Mode liest lokale Kapitelnotizen mit nummerierten Überschriften wie `###### 11`. Einzelverse, mehrere Einbettungen, Listen, Bereiche und Kapitelwechsel funktionieren ohne zusätzliches Plugin. Verwende den Dateinamen des Kapitels, bei Bedarf mit Ordnerpfad. Auch Kurzformen und Abkürzungen aller Bücher wie `![[1Mo 49:33-50:2]]` oder `![[Ps 23#1-3]]` werden erkannt; Kapitel jenseits des letzten Kapitels des Buches gelten als ungültig. Für Kapitelwechsel bleibt Stage Mode im Ordner des ersten Kapitels. Fehlt dort eine Kapiteldatei, zeigt die Karte einen Hinweis wie „Psalm 78 nicht gefunden“; eine nicht vorhandene Versnummer erscheint als „Vers nicht gefunden“. Bei Büchern mit nur einem Kapitel funktioniert auch `![[Judas#3-4]]` mit der Notiz `Judas.md`.

Stage Mode lädt keine Bibeltexte herunter. Karten aus Bible Study Companion werden ohne doppelte Kopfzeilen und Links angezeigt. Für die helle und dunkle Darstellung sind keine CSS-Snippets nötig. Die frühere Option `bible` entfällt, die Kartengestaltung ist immer aktiv.

### Bibelstellen automatisch erkennen

Die optionale automatische Erkennung (`autoBible`, standardmäßig aus) hebt Bibelstellen im Fließtext hervor. Sie nutzt dieselben Buchnamen und Regeln wie Bible Study Companion. Die Notiz bleibt unverändert; die Stellen werden weder verlinkt noch mit Bibeltext gefüllt.

- **Einschalten:** dauerhaft unter **Einstellungen → Stage Mode → Bibel und Regie → Bibelstellen automatisch erkennen** (gilt ab dem nächsten Öffnen), für die laufende Sitzung unter **Aa → Optionen für diese Sitzung** (wirkt sofort) oder pro Notiz mit `autoBible: true` unter `stage:` im Frontmatter.
- **Schreibweise:** ausgeschriebene Buchnamen und die üblichen Abkürzungen aller 66 Bücher, z. B. `Psalm 37:10, 11`, `Ps 37:10`, `1Mo 49:33`, `5. Mose 6:5` oder `Lies Jesaja 41:10`. Zwischen Kapitel und Vers stehen `:`, `,` oder `.` (`1. Mose 49,14`); Bereiche mit `-` oder `–`, aufeinanderfolgende Verse mit Komma (`Joh 3:16, 17`), auch kapitelübergreifend (`Psalm 77:20-78:1`) und als Liste (`Psalm 37:10, 12, 14`). Folgestellen ohne Buchnamen wie `Jesaja 1:18; 38:17` werden einzeln markiert; bei Büchern mit nur einem Kapitel genügt der Vers (`Jud 5`). Kapitel und Verse werden geprüft: `Psalm 999:1` oder `3. Johannes 14:27` bleiben unmarkiert, ebenso Uhrzeiten (`14:30 Uhr`), Verhältnisse und mehrdeutige Wörter wie `am 9:15` oder `Mi 5, 6 Uhr`. Eine Stelle steht immer in einer Zeile; zerlegte Umlaute (macOS) werden erkannt.
- **Darstellung:** ohne `Lies ` erscheint die Stelle blau; steht `Lies ` direkt davor, wird die ganze Stelle inklusive `Lies ` zusätzlich fett und unterstrichen. Die Hervorhebung ist rein darstellend und verschwindet beim Ausschalten wieder.
- **Ausgenommen:** Code, Links, Schaltflächen, Formeln, interne Einbettungen und bestehende Callouts (einschließlich Bibel- und Notizboxen).

### Sync Engine pausieren

Unter **Einstellungen → Stage Mode → Sync Engine pausieren** kannst du den Abgleich während des Vortrags aussetzen. Die Option ist standardmäßig aus und nur in den Plugin-Einstellungen verfügbar. Sie gilt ausschließlich für das Community-Plugin `sync-engine`. Ein laufender Abgleich darf fertig werden. Stage Mode prüft alle zwei Sekunden auf Leerlauf, entlädt das Plugin für diese Sitzung und lädt es beim Beenden wieder, sofern es weiterhin aktiviert ist. Dabei können dessen Startregeln für den Abgleich greifen. Die Integration nutzt interne Schnittstellen von Obsidian und Sync Engine. Bei unbekanntem Status bleibt Sync Engine aktiv.

### Regiehinweise

**Regiehinweise** erkennen `[Pause]`, `[Bild 1]`, `[Bild links]`, `[Bild rechts]`, `[Danke für das Bild]`, `[Umblättern]`, `[Interview]`, `[Loben]`, `[Video]`, `[Frage]`, `[Warten]`, `[Betonen]` und `[Blickkontakt]`. Sie lösen keine Wiedergabe aus. Wie die automatische Bibel-Erkennung markieren sie nichts in Code, Links, Schaltflächen, Formeln oder bestehenden Callouts. Automatische Umbrüche halten Regiehinweise bei aktivem Smart-Zusammenhalt möglichst beim folgenden Inhalt (siehe Seitenumbrüche). Die optionale Vorschau zeigt den Anfang der nächsten Seite.

**Aa → Sperren** schützt standardmäßig Einstellungen, Links, Timer-Reset und Beenden. Zum Entsperren oben links auf das Schloss tippen. Hat die Sperre keinen Einfluss auf die Darstellung, findest du **Entsperren** im Aa-Menü. Blättern, Gliederung und Start/Pause bleiben verfügbar. Jeder der vier Schutzbereiche (Darstellung, Links, Zurücksetzen der Uhr, Beenden) lässt sich einzeln ein- und ausschalten — in den Plugin-Einstellungen, im Frontmatter und in den Sitzungsoptionen; ohne Schutz bleibt die jeweilige Funktion trotz Sperre verfügbar. Fußnoten-Sprünge innerhalb des Manuskripts bleiben auch bei aktivem Link-Schutz möglich (siehe unten).

### Notizboxen

Mit einer eigenen Callout-Zeile legst du fest, wo du im Vortrag schreiben kannst. Die ID muss innerhalb der Notiz eindeutig sein und bleibt beim Umbenennen des Titels gleich. Ein einfaches `[!notiz]` ohne ID bleibt ein normaler Callout.

```markdown
> [!notiz-antworten] Fragen aus dem Publikum
>
> Bisherige Notiz …
```

In Stage Mode beginnt jede Notizbox mit drei Zeilen und wächst beim Schreiben mit, höchstens bis zu knapp der halben Seitenhöhe; danach scrollt sie innen. Pfeiltasten, Leertaste und Eingabe bearbeiten den Text, Esc verlässt zuerst das Feld. Die Sperre lässt Notizboxen beschreibbar. Deine Eingabe wird nach einer kurzen Pause nur in diesem Kasten in die Notiz zurückgespeichert; im Kasten erscheint »Gespeichert«. Falls die Datei woanders geändert wurde oder die Box in der Datei fehlt, speichert Stage Mode diese Box nicht mehr und zeigt das an. »Notizboxen« lässt sich unter **Aa → Optionen für diese Sitzung** abschalten; dann erscheinen die Kästen als normale Callouts.

Die ID darf Buchstaben, Ziffern, `-` und `_` enthalten und wird ohne Beachtung der Groß-/Kleinschreibung verglichen. Ein optionales `+` oder `-` direkt nach der schließenden Klammer (Obsidian-Faltsyntax, z. B. `> [!notiz-ideen]+`) gehört nicht zur ID. Ohne Titel heißt die Box „Notizen“. Notizboxen in Codeblöcken oder `%%`-Kommentaren werden nicht als Eingabefelder erkannt. Das Leeren einer Box entfernt ihren Text beim Speichern aus der Notiz. Beim Beenden, Deaktivieren oder Neuladen des Plugins werden noch ausstehende Änderungen zu speichern versucht; beim Schließen des Obsidian-Fensters ohne vorheriges Beenden ist das Speichern bestmöglich, aber nicht garantiert.

### Fußnoten

Die Definition einer Fußnote wandert in Stage Mode ans Ende des Textabschnitts, der die Referenz enthält (bis zum nächsten erzwungenen Seitenumbruch) — sie kann deshalb auf einer späteren Seite stehen als die Hochzahl im Text. Ein Klick auf die Referenz oder den ↩-Link wechselt zur Seite des Ziels und scrollt es in Sicht, ohne die Adresse (Fragment) zu ändern; das funktioniert auch bei aktiver Sperre. Fußnoten ohne passende Definition im Manuskript bleiben unverändert.

### Einstellungen pro Notiz

Unter `stage:` im YAML-Kopf kannst du die folgenden Werte einzeln überschreiben. Fehlende oder ungültige Optionen stammen aus den Plugin-Einstellungen. Die Verlaufsspeicherung ist aus Datenschutzgründen ausschließlich dort einstellbar. Bei Wiederaufnahme innerhalb von fünf Minuten bleiben Position und Timer auch nach Änderungen der Plugin-Einstellungen erhalten. Sitzungsoptionen gelten weiter, solange der jeweilige Wert aus Vault und Notiz gleich bleibt. `pauseSync` steht bewusst nicht in der Tabelle: Die Sync-Engine-Pause lässt sich nur in den Plugin-Einstellungen einschalten (siehe oben); ein Wert in der Notiz wird ignoriert.

| Schlüssel | Bedeutung |
| --- | --- |
| `clock` | Uhr: `timer` (Stoppuhr), `time` (aktuelle Uhrzeit) oder `off` (aus); `true`/`false` gelten weiter als `timer`/`off` |
| `progress`, `preview` | Fortschritt, nächste Zeile |
| `warning` | Vorwarnzeit in Sekunden, 0 schaltet sie ab |
| `bibleZoom`, `biblePreview` | Leseansicht und Ankündigung der nächsten Lesestelle (beide standardmäßig an) |
| `autoBible`, `cues`, `highlight` | Automatische Bibel-Erkennung im Fließtext (Standard aus), Regie, Kernaussagen (Fettgedrucktes als Textmarker) |
| `smart`, `awake` | Zusammenhängende Karten bei automatischen Umbrüchen (Standard an), Bildschirm wach halten |
| `notes` | Notizboxen erlauben und Eingaben in die Notiz speichern |
| `lock` | Gesperrt starten |
| `appearance`, `links`, `reset`, `exit` | Schutz der jeweiligen Funktion bei aktiver Sperre |

Alle übrigen Schalter verwenden `true` oder `false`; `clock` akzeptiert `timer`, `time`, `off` (oder weiterhin `true`/`false`). Die Funktion zum Wachhalten benötigt Unterstützung durch das Gerät.

## Eine Notiz vorbereiten

Kopiere dieses Beispiel in eine leere Notiz. Der Block zwischen den ersten beiden Trennlinien gehört ganz an den Anfang der Datei.

```markdown
---
duration: 15
breaks: hybrid
---

# Unser Projekt

## Einstieg

Was hat sich seit dem letzten Treffen verändert?

## Ergebnis

- Die erste Etappe ist abgeschlossen.
- Der nächste Test beginnt am Montag.

<!-- page -->

Welche Fragen sind noch offen?
```

Der Countdown startet nach einem Tipp auf die Uhr bei 15 Minuten. Der Titel bleibt beim Einstieg. Das Ergebnis beginnt auf einer neuen Seite und die Schlussfrage bekommt durch `<!-- page -->` eine eigene Seite.

### Seitenumbrüche

Unter **Aa → Seitenumbruch** wählst du den Standard für dein Gerät. Mit der Eigenschaft `breaks` legst du ihn für eine einzelne Notiz fest. Ungültige Werte fallen auf den Gerätestandard zurück.

| Menü | Wert für `breaks` | Wann beginnt eine neue Seite? |
| --- | --- | --- |
| Hybrid | `hybrid` | Bei `<!-- page -->`, bei jeder Überschrift der Ebene 2 (`##`) und automatisch, sobald der nächste Inhalt nicht mehr auf die Seite passt. Das ist die Voreinstellung. |
| H2 | `h2` | Bei `<!-- page -->` und bei jeder Überschrift der Ebene 2 (`##`). Kein automatischer Umbruch nach Platz; lange Abschnitte bleiben scrollbar. |
| Auto | `auto` | Bei `<!-- page -->` und automatisch, sobald der nächste Inhalt nicht mehr auf die Seite passt. `##`-Überschriften lösen allein keine neue Seite aus. |
| `---` | `hr` | Bei `<!-- page -->` und bei jeder alleinstehenden `---`-Zeile. Kein automatischer Umbruch; lange Abschnitte bleiben scrollbar. |

**Hybrid = H2 + Auto:** Hybrid verbindet die feste Gliederung durch `##` mit dem automatischen Umbruch von Auto. Auto eignet sich für fortlaufenden Text, Hybrid für ein gegliedertes Vortragsmanuskript. In Hybrid und H2 erzwingen nur `##`-Überschriften einen Umbruch; `#` sowie `###` bis `######` tun das nicht. Ein einzelner `#`-Titel bleibt mit der direkt folgenden `##`-Überschrift auf der Titelseite.

Automatische Umbrüche (Hybrid und Auto) setzen am Blockrand an: Passt der nächste Block nicht mehr auf die Seite, wandert er auf die nächste Seite; Überschriften am Seitenende wandern mit ihrem folgenden Inhalt mit. Ist ein einzelner Block höher als die Seite, bekommt er eine eigene scrollbare Seite. Mit **Zusammenhängende Karten** (`smart`, Standard an) bleiben kurze Listen, alleinstehende Regie- oder `Lies …`-Hinweise und Notizboxen bei automatischen Umbrüchen möglichst mit dem folgenden Inhalt zusammen; ohne `smart` können Listen zwischen Punkten geteilt werden. `smart` wirkt nur in Hybrid und Auto.

Mit `<!-- page -->` erzwingst du in jedem Modus einen Seitenwechsel. In Codeblöcken, Inline-Code und `%%`-Kommentaren werden `<!-- page -->` — und im Modus `---` auch `---` — nicht als Umbruch erkannt.

Änderungen an Fenstergröße, Schriftgröße, Thema oder Modus berechnen die Seiten neu; die aktuelle Position bleibt möglichst erhalten.

Bei einem gültigen `breaks`-Wert gilt eine Änderung im Menü nur bis zum Schließen. Beim nächsten Öffnen gilt wieder der Wert aus der Notiz. Der Gerätestandard bleibt erhalten.

### Timer und Wiederaufnahme

- **Uhr-Modus:** Unter **Zeit und Gliederung → Uhr** (bzw. in den Sitzungsoptionen) wählst du `Stoppuhr`, `Uhrzeit` oder `Aus`. Im Modus `Uhrzeit` zeigt die Uhr die aktuelle Ortszeit (24-Stunden-Format `HH:MM`) und reagiert nicht auf Tippen oder langes Drücken; `duration`, `warning` und der Schutz für das Zurücksetzen spielen dort keine Rolle. Ausgeblendet ist die Uhr nur im Modus `Aus`; in der Bibel-Leseansicht bleibt sie wie gewohnt sichtbar.
- Ohne `duration` zählt die Stoppuhr aufwärts. Mit `duration: 0` zählt sie immer aufwärts. Positive Werte — auch gebrochen wie `2.5` — geben die Vortragsdauer in Minuten an.
- Standardmäßig warnt der Countdown bei zwei Minuten Restzeit. Auf dem gelben Hintergrund erscheint die Warnung in dunklem Orange. Ab null wird er rot und zeigt die überzogene Zeit mit Minuszeichen an. Denselben Warnwert (Sekunden, 0 = aus) stellst du in den Plugin-Einstellungen unter **Warnung vor Ablauf** für alle Notizen ein; er gilt ab dem nächsten Öffnen.
- Halte die Uhr **0,8 Sekunden** gedrückt, um sie zu stoppen und auf den Ausgangswert zurückzusetzen.
- Öffnest du dieselbe Notiz innerhalb von **fünf Minuten** erneut in Stage Mode, kehrst du zur letzten Leseposition zurück. Eine laufende Uhr läuft weiter, eine pausierte bleibt stehen. Die Unterbrechung zählt nicht mit.
- Position und Timer bleiben nur im Arbeitsspeicher. Ein Neustart von Obsidian oder das Neuladen des Plugins löscht sie.

## Installation und Entwicklung

Stage Mode benötigt Obsidian ab Version 1.4.0. Kopiere `manifest.json`, `main.js` und `styles.css` in den Ordner `.obsidian/plugins/stage-mode/` deines Vaults. Aktiviere **Stage Mode** anschließend in Obsidian unter **Community-Plugins**. Nach einem Update lade das Plugin neu.

**Umfassender Funktionstest:** Die Datei [`examples/stage-mode-feature-test.md`](examples/stage-mode-feature-test.md) führt durch alle Funktionen — Timer, Navigation, Seitenumbrüche, Darstellung, Gliederung und Vorschauen, Bibelkarten (inkl. Kapitelwechsel, Kurzformen und Fehlerfall), Regiehinweise, Callouts/Links/Aufgaben/Medien, Fußnoten, Notizboxen, Sperre mit Teiloptionen, Sitzungsoptionen, Wiederaufnahme sowie optional Sync-Engine-Pause und Bildschirm-wach-Halten. Kopiere sie in deinen Vault (z. B. nach `_Inbox`), öffne sie in Stage Mode und arbeite die Seiten der Reihe nach durch. Die eingebetteten Beispiele (Psalm-Kapitelnotiz, Bild) musst du ggf. durch Dateien aus deinem Vault ersetzen.

### Installation auf weiteren Geräten

Fertige Pakete findest du unter [GitHub Releases](https://github.com/yvesdaeschle/stage-mode/releases/latest): Der Workflow **Release Stage Mode** prüft bei jedem Push auf `main` (und für Tags `v<Version>` bzw. manuell), ob zur Version in `manifest.json` schon ein Release existiert. Bei einer neuen Version führt er `npm run verify` aus und lädt `stage-mode-<Version>.zip` sowie `main.js`, `manifest.json` und `styles.css` an das Release `<Version>` hoch. Dabei werden nur die zwei neuesten Releases behalten; ältere Releases samt Tags werden gelöscht. Mit `npm run package` erstellst du das Archiv `releases/stage-mode-<Version>.zip` lokal. Es enthält den vollständigen Plugin-Ordner. Nach erfolgreicher Erstellung werden ältere Stage-Mode-Pakete direkt unter `releases/` gelöscht. Vault-Sicherungen bleiben erhalten. Entpacke das Release-Archiv unter `.obsidian/plugins/`. Bei iPhone und iPad kannst du die drei Dateien vom Desktop über eine bereits eingerichtete Synchronisierung übertragen, sofern diese auch Community-Plugins synchronisiert. Anschließend auf dem Zielgerät aktivieren oder neu laden. Vorhandene `data.json` mit den Einstellungen erhalten. Build und Deployment laufen auf einem Desktop.

### Build und Aktualisierung

Verwende Node.js 22 oder neuer und npm. Einmalig im Projektordner `npm ci` ausführen. Für automatisches Neuladen muss Obsidian mit dem Ziel-Vault laufen. Das Skript nutzt die Obsidian-CLI; ist sie nicht erreichbar, versucht es das Neuladen über die Obsidian-URI. Ohne laufendes Obsidian werden die Dateien trotzdem installiert und du lädst das Plugin manuell neu.

| Befehl | Wirkung |
| --- | --- |
| `npm test` | Typprüfung, Seiten- und Versions-Tests |
| `npm run bump -- patch` | Version in `manifest.json` erhöhen (`patch`, `minor`, `major` oder `x.y.z`) |
| `npm run verify` | Alle Tests einschließlich Deployment und Browsern ausführen und erst danach das ZIP erstellen |
| `npm run build` | Nur main.js erzeugen |
| `npm run package` | Prüfen, bauen und portables ZIP unter releases erzeugen |
| `npm run deploy` | Prüfen, bauen, sichern, installieren und neu laden (über CLI oder URI, sonst Hinweis) |
| `npm run update` | Gleicher Ablauf wie deploy, für die Aktualisierungs-Skripte |
| `npm run dev` | Beim Start und bei Änderungen an src, styles.css, manifest.json oder Buildskript aktualisieren. Strg+C beendet die Überwachung |
| `npm run rollback` | Letzte Sicherung des gewählten Vaults wiederherstellen und neu laden |
| `npm run rollback -- --file DATEINAME.zip` | Bestimmte Sicherung aus dem zum Vault gehörenden Unterordner wählen |

Für ein Update per Doppelklick nutze **Stage Mode aktualisieren.command** auf dem Mac oder **Stage Mode aktualisieren.cmd** unter Windows. Beide rufen `npm run update` auf. Beim ersten Start installieren sie fehlende Projektabhängigkeiten.

Standardziel ist der Vault `Notes` im Ordner `Documents` des Benutzerkontos. Mit `npm run update -- --vault Test` wählst du einen anderen Vault. Für abweichende Speicherorte kopiere `deploy.example.json` nach `deploy.local.json` und passe sie an. Beispiel:

```json
{
  "vault": "Notes",
  "vaults": {
    "Notes": "/Users/Name/Documents/Notes",
    "Test": "/Users/Name/Documents/Test"
  },
  "check": true,
  "test": true,
  "backup": true,
  "reload": true,
  "cli": "obsidian"
}
```

Unter Windows sind Pfade wie `C:/Users/Name/Documents/Notes` möglich. Der Name muss mit dem gewählten Vault übereinstimmen. Das Ziel braucht ein bestehendes `.obsidian`-Verzeichnis. Die Schalter steuern Typprüfung, Tests, ZIP-Sicherung und Neuladen. `reload` ist standardmäßig aktiv; mit `"reload": false` werden Dateien nur installiert. Ein manuelles Update mit Neuladen bricht ab, während Stage Mode läuft. Der Watcher erkennt einen laufenden Vortrag über die CLI und wartet dann; ohne CLI lehnt das Plugin das Neuladen per URI ab, solange Stage Mode aktiv ist. Nach einem Neuladen geht die kurzfristige Wiederaufnahme verloren. Falls die CLI nicht erreichbar ist und die installierte Version das Neuladen per URI noch nicht kennt, Obsidian nach dem ersten Update einmal neu starten.

Sicherungen stehen unter `releases/<Vault-Kennung>/` mit Zeitstempel und Versionsnummer. Ein Rollback sichert bei eingeschalteter Sicherung auch den vorherigen Stand. Identische Pakete erzeugen keine weitere Sicherung. Bei einer unvollständigen Installation bricht das Skript ab, damit du die vorhandenen Dateien prüfen kannst. Es betrifft nur die drei installierten Dateien, nicht Quellcode, Einstellungen oder Notizen. Vor einem Rollback den Watcher beenden.

Weitere Prüfungen: `npm run test:deploy` verwendet temporäre Vaults. Für `npm run test:ui` vorher `npx playwright install webkit chromium` ausführen. Auf dem Mac kann bei fehlendem Playwright-Chromium auch das installierte Google Chrome verwendet werden. Die UI-Tests verwenden die Plugin-Logik mit einer nachgebildeten Obsidian-Umgebung. GitHub Actions führt `npm run verify` bei Pull Requests und Änderungen auf `main` aus. Der Workflow installiert nichts im eigenen Vault und veröffentlicht keine Pakete.

## Lizenz

Stage Mode steht unter der [MIT-Lizenz](LICENSE).
