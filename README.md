# Stage Mode für Obsidian

Stage Mode zeigt deine Markdown-Notiz als blätterbares Vortragsmanuskript mit Gliederung und Timer. Die Notiz bleibt unverändert; nur Eingaben in Notizboxen werden in die Notiz geschrieben.

## Vorschau

Die Screenshots zeigen Stage Mode in Obsidian mit der Beispielnotiz [`examples/stage-mode-demo.md`](examples/stage-mode-demo.md).

### Desktop

![Stage Mode mit der Beispielnotiz auf dem Desktop](assets/screenshots/stage-mode-desktop.png)

### Gelb-Thema in schmaler Ansicht

<img src="assets/screenshots/stage-mode-yellow.png" width="300" alt="Stage Mode im Gelb-Thema auf einem schmalen Bildschirm">

## Einen Vortrag starten

1. Öffne eine Markdown-Notiz und starte Stage Mode über **Stage Mode: Stage Mode öffnen** in der Befehlspalette oder über das Präsentationssymbol in der Seitenleiste. Ohne geöffnete Markdown-Notiz erscheint ein Hinweis. Auf dem Handy öffnet Stage Mode die Notiz im Vollbild und blendet Obsidians untere Navigation aus; beim Beenden wird sie wiederhergestellt.
2. Unter **Aa** stellst du Schriftgröße (10–52 px in Zweierschritten), Schriftart (Sans, Offen, Serif oder Theme = deine Obsidian-Schrift), Zeilenabstand (Kompakt, Normal, Luftig) und Farbschema (Papier, Gelb, Hell, Dunkel) ein. Das warme Gelb einer Moderationskarte findest du unter **Aa → Thema → Gelb**. Die Seiten passen sich an Fenstergröße und Drehung an und lassen Platz für Aussparungen oder den Home-Indikator. Bei reduzierter Bewegung entfällt die Einblend-Animation der Gliederung. Die dünne Leiste am unteren Rand zeigt den Seitenfortschritt.
3. Tippe auf die Uhr oben in der Mitte, sobald dein Vortrag beginnt; ein weiterer Tipp pausiert sie. Standardmäßig ist die Uhr eine Stoppuhr. Unter **Einstellungen → Stage Mode → Zeit und Gliederung** oder in den Sitzungsoptionen stellst du sie auf die aktuelle Uhrzeit um oder blendest sie aus.
4. Zum Beenden drückst du zweimal **Esc** innerhalb von drei Sekunden. Auf dem Touchscreen tippst du in die Mitte, dann auf **Beenden** und **Wirklich beenden?**. Bei großen Bildern oder Callouts erreichst du **Beenden …** auch über die Seitenzahl oben rechts.

## Navigation

| Aktion | Tastatur oder Presenter | Maus oder Touch |
| --- | --- | --- |
| Weiter | →, Bild ↓ (PageDown) oder Leertaste | Rechts tippen oder nach links wischen |
| Zurück | ←, Bild ↑ (PageUp) oder Umschalt + Leertaste | Links tippen oder nach rechts wischen |
| Zum Anfang oder Ende | Pos1 (Home) oder Ende (End) | Erste oder letzte Seite in der Gliederung wählen |
| Gliederung öffnen | | Oben rechts auf die Seitenzahl tippen |
| Vorherige / nächste Seite | | Schaltflächen ‹ / › an den Rändern (an Anfang und Ende deaktiviert) |
| Bibel-Leseansicht öffnen / schließen | Titel mit Tab fokussieren, Enter zum Öffnen; Enter oder Esc zum Schließen | Titelzeile antippen / in die Leseansicht tippen |
| Menü oder Gliederung schließen | Esc | Außerhalb des Menüs tippen |

Die äußeren 20 % des Lesebereichs dienen zum Blättern; Links (auch unaufgelöste), Kontrollkästchen, Callouts und Medien haben Vorrang. Ein Tipp in die Mitte blendet die Leiste mit **Gliederung** und **Beenden** ein oder aus. Beim Start bleibt sie etwa vier Sekunden lang sichtbar.

Reicht eine Seite nicht für den gesamten Text, bleibt sie scrollbar. **Weiter** scrollt zuerst um etwa 85 % der sichtbaren Höhe und wechselt erst am Seitenende zur nächsten Seite; **Zurück** arbeitet entsprechend in Gegenrichtung.

Mit Tab fokussierst du eine Schaltfläche, die Leertaste löst sie aus. Zum Blättern bleiben die Pfeiltasten verfügbar.

Das Beenden ist zweistufig: Einmal **Esc** oder **Beenden** bereitet es vor („Wirklich beenden?“, drei Sekunden gültig) und blendet die Leiste mit **Gliederung** und **Beenden** ein. Ein zweites **Esc** innerhalb dieser Zeit beendet Stage Mode; ohne zweiten Schritt wird die Anfrage verworfen. **Beenden …** am Ende der Gliederung funktioniert genauso. Änderungen in Notizboxen werden beim Beenden gespeichert.

## Manuskript und Optionen

Unter **Einstellungen → Stage Mode** legst du die Standardwerte für deinen Vault fest; Änderungen gelten ab dem nächsten Öffnen. **Aa → Optionen für diese Sitzung** enthält die Schnellschalter für die laufende Sitzung, unter **Uhr** die Auswahl zwischen Stoppuhr, Uhrzeit und Aus. Schrift, Farbschema, Zeilenabstand und Standard-Seitenumbruch merkst du dir pro Gerät.

**Gesperrt starten**, **Bildschirm wach halten**, **Sync Engine pausieren** und **Warnung vor Ablauf** fehlen in den Sitzungsoptionen. Die ersten beiden sowie **Warnung vor Ablauf** kannst du zusätzlich pro Notiz setzen (siehe [YAML-Frontmatter](#yaml-frontmatter)); **Sync Engine pausieren** gibt es nur in den Plugin-Einstellungen.

Stage Mode zeigt immer die vollständige Notiz als Manuskript. Über die Gliederung springst du zwischen Seiten. Werden nummerierte Listen auf mehrere Seiten aufgeteilt, bleiben Startwert und Reihenfolge erhalten.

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

Alle Callout-Typen bleiben sichtbar. Fettgedruckte Stellen erscheinen als Kernaussagen mit gelbem Textmarker; der Text bleibt fett und in der normalen Textfarbe. Mit **Kernaussagen** (`highlight`, Standard an) schaltest du das ab. Auch `==…==` wird als Textmarker dargestellt.

### Bibelstellen im Vortrag

```markdown
> [!bibel]
> ![[Psalm 77#11-12, 14]]

> [!lesen]
> ![[1. Mose 49#33-50:2]]
```

- **[!bibel]** zeigt eine blaue Karte mit Buchsymbol. Der Text bleibt vollständig sichtbar.
- **[!lesen]** zeigt eine grüne Karte mit offenem Buch und „LIES“. Vorhandene Titel wie `[!bibel] Lies Jesaja 41:10` gelten ebenfalls als Lesestellen.
- Ohne eigenen Titel übernimmt Stage Mode die Stellen aus den Einbettungen; ein eigener Titel hat Vorrang.
- Tippe auf die Titelzeile (Tastatur: mit Tab fokussieren, Enter drücken), um die Leseansicht mit größerer Schrift und sichtbarer Uhr zu öffnen. Die Uhr erscheint dort auch dann, wenn sie sonst ausgeblendet ist. Erneut tippen, Enter oder Esc führt zur vorherigen Position samt Scrollposition zurück. Wischen oder ←/→ schließt die Leseansicht und blättert im Manuskript weiter.
- Am unteren Rand erscheint die erste Lesestelle der nächsten Seite. Sie hat Vorrang vor **Nächste Zeile**. Beide Vorschauen lassen sich unabhängig schalten.

Stage Mode liest lokale Kapitelnotizen mit nummerierten Überschriften wie `###### 11`. Einzelverse, mehrere Einbettungen, Listen, Bereiche und Kapitelwechsel werden ohne zusätzliches Plugin unterstützt. Verwende den Dateinamen des Kapitels, bei Bedarf mit Ordnerpfad. Kurzformen und Abkürzungen aller Bücher wie `![[1Mo 49:33-50:2]]` oder `![[Ps 23#1-3]]` werden erkannt; Kapitel jenseits des letzten Kapitels eines Buches gelten als ungültig. Für Kapitelwechsel bleibt Stage Mode im Ordner des ersten Kapitels. Fehlt dort eine Kapiteldatei, zeigt die Karte einen Hinweis wie „Psalm 78 nicht gefunden“; eine nicht vorhandene Versnummer erscheint als „Vers nicht gefunden“. Bei Büchern mit nur einem Kapitel funktioniert auch `![[Judas#3-4]]` mit der Notiz `Judas.md`.

Stage Mode lädt keine Bibeltexte herunter. Karten aus Bible Study Companion werden ohne doppelte Kopfzeilen und Links angezeigt; für helle und dunkle Darstellung sind keine CSS-Snippets nötig. Die Kartengestaltung ist immer aktiv.

### Bibelstellen automatisch erkennen

Die optionale Erkennung (`autoBible`, Standard aus) markiert Bibelstellen im Fließtext. Sie nutzt dieselben Buchnamen und Regeln wie Bible Study Companion, verlinkt die Stellen aber nicht und lädt keinen Bibeltext. Die Notiz bleibt unverändert.

- **Einschalten:** dauerhaft unter **Einstellungen → Stage Mode → Bibel und Regie → Bibelstellen automatisch erkennen** (gilt ab dem nächsten Öffnen), für die laufende Sitzung unter **Aa → Optionen für diese Sitzung** (wirkt sofort) oder pro Notiz mit `autoBible: true` unter `stage:` im Frontmatter.
- **Schreibweise:** ausgeschriebene Buchnamen und die üblichen Abkürzungen aller 66 Bücher, z. B. `Psalm 37:10, 11`, `Ps 37:10`, `1Mo 49:33`, `5. Mose 6:5` oder `Lies Jesaja 41:10`. Zwischen Kapitel und Vers stehen `:`, `,` oder `.` (`1. Mose 49,14`).
- **Bereiche und Listen:** Bereiche mit `-` oder `–`, aufeinanderfolgende Verse mit Komma (`Joh 3:16, 17`), auch über Kapitelgrenzen (`Psalm 77:20-78:1`) oder als Liste (`Psalm 37:10, 12, 14`). Folgestellen ohne Buchnamen wie `Jesaja 1:18; 38:17` werden einzeln markiert; bei Büchern mit nur einem Kapitel genügt der Vers (`Jud 5`).
- **Prüfung:** Kapitel und Verse werden geprüft. Ungültige Stellen wie `Psalm 999:1` oder `3. Johannes 14:27` bleiben unmarkiert, ebenso Uhrzeiten (`14:30 Uhr`), Verhältnisse und mehrdeutige Ausdrücke wie `am 9:15` oder `Mi 5, 6 Uhr`. Eine Stelle muss in einer Zeile stehen; zerlegte Umlaute (macOS) werden erkannt.
- **Darstellung:** Ohne `Lies ` erscheint die Stelle blau. Steht `Lies ` direkt davor, wird die ganze Stelle einschließlich `Lies ` fett und unterstrichen. Die Hervorhebung ist rein darstellend und verschwindet beim Ausschalten.
- **Ausgenommen:** Code, Links, Schaltflächen, Formeln, interne Einbettungen und bestehende Callouts (einschließlich Bibel- und Notizboxen).

### Sync Engine pausieren

Unter **Einstellungen → Stage Mode → Sync Engine pausieren** kannst du den Abgleich während des Vortrags aussetzen. Die Option ist standardmäßig aus und nur in den Plugin-Einstellungen verfügbar. Sie gilt ausschließlich für das Community-Plugin `sync-engine`. Ein laufender Abgleich darf fertig werden. Stage Mode prüft alle zwei Sekunden auf Leerlauf, entlädt das Plugin für diese Sitzung und lädt es beim Beenden wieder, sofern es weiterhin aktiviert ist. Dabei können dessen Startregeln für den Abgleich greifen. Die Integration nutzt interne Schnittstellen von Obsidian und Sync Engine; bei unbekanntem Status bleibt Sync Engine aktiv.

### Regiehinweise

**Regiehinweise** sind Einträge wie `[Pause]`, `[Bild 1]`, `[Bild links]`, `[Bild rechts]`, `[Danke für das Bild]`, `[Umblättern]`, `[Interview]`, `[Loben]`, `[Video]`, `[Frage]`, `[Warten]`, `[Betonen]` und `[Blickkontakt]`. Sie werden hervorgehoben, lösen aber keine Wiedergabe aus. Wie die automatische Bibel-Erkennung markieren sie nichts in Code, Links, Schaltflächen, Formeln oder bestehenden Callouts. Bei automatischen Umbrüchen halten **Zusammenhängende Karten** Regiehinweise möglichst beim folgenden Inhalt. Die optionale Vorschau **Nächste Zeile** blendet den Anfang der nächsten Seite am unteren Rand ein.

### Sperre

**Aa → Sperren** schützt standardmäßig Einstellungen, Links, das Zurücksetzen der Uhr und das Beenden. Blättern, Gliederung und Start/Pause bleiben verfügbar. Zum Entsperren tippst du oben links auf das Schloss; ist die Darstellung nicht geschützt, findest du **Entsperren** im Aa-Menü.

Die vier Schutzbereiche (Darstellung, Links, Zurücksetzen der Uhr und Beenden) lassen sich einzeln schalten: in den Plugin-Einstellungen, im Frontmatter und in den Sitzungsoptionen. Ohne Schutz bleibt die jeweilige Funktion trotz Sperre verfügbar. Fußnotensprünge innerhalb des Manuskripts funktionieren auch bei aktivem Link-Schutz.

### Notizboxen

Mit einer eigenen Callout-Zeile legst du fest, wo du im Vortrag schreiben kannst. Die ID muss innerhalb der Notiz eindeutig sein und bleibt beim Umbenennen des Titels gleich. Ein einfaches `[!notiz]` ohne ID bleibt ein normaler Callout.

```markdown
> [!notiz-antworten] Fragen aus dem Publikum
>
> Bisherige Notiz …
```

In Stage Mode zeigt jede Notizbox ihren Inhalt als gerendertes Markdown (Absätze, Listen, Zitate, Fettdruck, Links). Tippe in die Box, um sie zu bearbeiten: Die Box selbst bleibt unverändert an ihrem Platz, und ein Popup öffnet sich mit dem Markdown-Quelltext in einem Feld, das mit drei Zeilen startet, beim Schreiben mitwächst und danach innen scrollt. Pfeiltasten, Leertaste und Eingabe bearbeiten den Text, Esc oder **Fertig** schließt das Popup. Während der Bearbeitung sind Seitenwechsel gesperrt. Auf dem Handy erscheint das Popup im oberen Bildschirmbereich, damit es nicht von der Bildschirmtastatur verdeckt wird; am Titel lässt es sich verschieben, und die Position bleibt für die Sitzung erhalten. Der Status „Gespeichert“ bleibt dabei an fester Stelle. Notizboxen bleiben auch bei aktiver Sperre beschreibbar. Deine Eingabe wird nach einer kurzen Pause nur in diesem Kasten in die Notiz geschrieben; im Kasten erscheint „Gespeichert“. Wurde die Datei inzwischen woanders geändert oder fehlt die Box, speichert Stage Mode sie nicht mehr und weist darauf hin. Unter **Aa → Optionen für diese Sitzung** kannst du **Notizboxen** abschalten; dann erscheinen die Kästen als normale Callouts.

Die ID darf Buchstaben, Ziffern, `-` und `_` enthalten und wird ohne Beachtung der Groß-/Kleinschreibung verglichen. Ein optionales `+` oder `-` direkt nach der schließenden Klammer (Obsidian-Faltsyntax, z. B. `> [!notiz-ideen]+`) gehört nicht zur ID. Ohne Titel heißt die Box „Notizen“. Notizboxen in Codeblöcken oder `%%`-Kommentaren werden nicht als Eingabefelder erkannt. Das Leeren einer Box entfernt ihren Text beim Speichern aus der Notiz. Beim Beenden, Deaktivieren oder Neuladen versucht Stage Mode, ausstehende Änderungen zu speichern; schließt du das Obsidian-Fenster direkt, ist das Speichern nicht garantiert.

### Fußnoten

Die Definition einer Fußnote wandert in Stage Mode ans Ende des Textabschnitts, der die Referenz enthält (bis zum nächsten erzwungenen Seitenumbruch). Sie kann deshalb auf einer späteren Seite stehen als die Hochzahl im Text. Ein Klick auf die Referenz oder den ↩-Link wechselt zur Seite des Ziels und scrollt es in Sicht, ohne die URL zu ändern; das funktioniert auch bei aktiver Sperre. Fußnoten ohne passende Definition im Manuskript bleiben unverändert.

### YAML-Frontmatter

Im YAML-Kopf einer Notiz stehen zwei Arten von Eigenschaften: `duration` und `breaks` direkt auf oberster Ebene sowie die Sitzungsoptionen unter `stage`. Die Schlüssel unter `stage:` werden in YAML eingerückt.

```yaml
---
duration: 15
breaks: h2
stage:
  clock: time
  warning: 300
  autoBible: true
  preview: true
---
```

**Oberste Ebene**

| Eigenschaft | Werte | Bedeutung |
| --- | --- | --- |
| `duration` | Zahl in Minuten, z. B. `15` oder `2.5`; `0` oder fehlt | Vortragsdauer. Positive Werte legen einen Countdown fest; `0` oder fehlende Angabe bedeuten Stoppuhr (zählt aufwärts). Negative oder ungültige Werte werden wie `0` behandelt. |
| `breaks` | `hybrid`, `h2`, `auto`, `hr` (`---`) | Seitenumbrüche für diese Notiz; überschreibt den Gerätestandard (siehe [Seitenumbrüche](#seitenumbrüche)). Ungültige Werte werden ignoriert. |

**Optionen unter `stage:`**

`stage` muss ein YAML-Objekt sein. Alle Schalter erwarten `true` oder `false`; `clock` und `warning` haben eigene Werte. Die Spalte Standard nennt die Plugin-Vorgabe. Fehlt ein Schlüssel oder ist der Wert ungültig, gilt deine Einstellung im Vault.

| Schlüssel | Standard | Bedeutung |
| --- | --- | --- |
| `clock` | `timer` | Uhr: `timer` (Stoppuhr), `time` (aktuelle Uhrzeit) oder `off` (aus). `true`/`false` gelten weiterhin als `timer`/`off`. |
| `warning` | `120` | Vorwarnzeit in Sekunden; `0` schaltet sie ab. Gültig sind Zahlen ab `0`. |
| `progress` | `true` | Fortschrittsbalken am unteren Rand. |
| `preview` | `false` | Vorschau **Nächste Zeile** am unteren Rand. |
| `bibleZoom` | `true` | Leseansicht per Tippen auf den Titel einer Bibelstelle öffnen. |
| `biblePreview` | `true` | Erste Lesestelle der nächsten Seite ankündigen. |
| `autoBible` | `false` | Bibelstellen im Fließtext automatisch erkennen. |
| `cues` | `true` | Regiehinweise markieren. |
| `highlight` | `true` | Fettgedrucktes als Kernaussage mit Textmarker hervorheben. |
| `smart` | `true` | Zusammenhängende Karten bei automatischen Umbrüchen; wirkt nur in `hybrid` und `auto`. |
| `notes` | `true` | Notizboxen erlauben und Eingaben in die Notiz speichern. |
| `awake` | `true` | Bildschirm wach halten, wenn das Gerät es unterstützt. |
| `lock` | `false` | Gesperrt starten. |
| `appearance` | `true` | Sperre schützt das Aa-Menü (Darstellung). |
| `links` | `true` | Sperre schützt Links. |
| `reset` | `true` | Sperre schützt das Zurücksetzen der Uhr. |
| `exit` | `true` | Sperre schützt vor dem Beenden. |

`pauseSync` wird in der Notiz ignoriert und lässt sich nur in den Plugin-Einstellungen einschalten. Änderungen im Frontmatter wirken beim nächsten Öffnen.

## Eine Notiz vorbereiten

Kopiere dieses Beispiel in eine leere Notiz. Der Block zwischen den ersten beiden `---`-Zeilen gehört an den Anfang der Datei.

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

**Hybrid kombiniert H2 und Auto:** Hybrid verbindet die feste Gliederung durch `##` mit dem automatischen Umbruch von Auto. Auto eignet sich für fortlaufenden Text, Hybrid für ein gegliedertes Vortragsmanuskript. In Hybrid und H2 erzwingen nur `##`-Überschriften einen Umbruch; `#` sowie `###` bis `######` tun das nicht. Ein einzelner `#`-Titel bleibt mit der direkt folgenden `##`-Überschrift auf der Titelseite.

Automatische Umbrüche (Hybrid und Auto) setzen am Blockrand an: Passt der nächste Block nicht mehr auf die Seite, wandert er auf die nächste Seite; Überschriften am Seitenende wandern mit ihrem folgenden Inhalt mit. Ist ein einzelner Block höher als die Seite, bekommt er eine eigene scrollbare Seite. Mit **Zusammenhängende Karten** (`smart`, Standard an) bleiben kurze Listen und alleinstehende Regie- oder `Lies …`-Hinweise bei automatischen Umbrüchen möglichst mit dem folgenden Inhalt zusammen; ohne `smart` können Listen zwischen Punkten geteilt werden. Notizboxen werden nicht mit folgendem Inhalt mitgezogen: Sie bleiben auf der Seite, solange sie selbst hineinpassen, und wandern nur auf die nächste Seite, wenn sie dort nicht mehr vollständig Platz haben. `smart` wirkt nur in Hybrid und Auto.

Mit `<!-- page -->` erzwingst du in jedem Modus einen Seitenwechsel. In Codeblöcken, Inline-Code und `%%`-Kommentaren werden `<!-- page -->` und im Modus `---` auch `---` nicht als Umbruch erkannt.

Änderungen an Fenstergröße, Schriftgröße, Thema oder Modus berechnen die Seiten neu; die aktuelle Position bleibt möglichst erhalten.

Bei einem gültigen `breaks`-Wert gilt eine Änderung im Menü nur bis zum Schließen. Beim nächsten Öffnen gilt wieder der Wert aus der Notiz; der Gerätestandard bleibt erhalten.

### Timer und Wiederaufnahme

- **Uhr-Modus:** Unter **Zeit und Gliederung → Uhr** (bzw. in den Sitzungsoptionen) wählst du **Stoppuhr**, **Uhrzeit** oder **Aus**. Im Modus **Uhrzeit** zeigt die Uhr die aktuelle Ortszeit (24-Stunden-Format `HH:MM`) und reagiert nicht auf Tippen oder langes Drücken; `duration`, `warning` und der Schutz für das Zurücksetzen spielen dort keine Rolle. Ausgeblendet ist die Uhr nur im Modus **Aus**; in der Bibel-Leseansicht bleibt sie sichtbar.
- Ohne `duration` zählt die Stoppuhr aufwärts. Mit `duration: 0` zählt sie ebenfalls aufwärts. Positive Werte (auch gebrochen wie `2.5`) geben die Vortragsdauer in Minuten an.
- Standardmäßig warnt der Countdown bei zwei Minuten Restzeit. Auf dem gelben Hintergrund erscheint die Warnung in dunklem Orange. Ab null wird die Uhr rot und zeigt die überzogene Zeit mit Minuszeichen an. Denselben Warnwert (Sekunden, `0` = aus) stellst du in den Plugin-Einstellungen unter **Warnung vor Ablauf** für alle Notizen ein; er gilt ab dem nächsten Öffnen.
- Halte die Uhr **0,8 Sekunden** gedrückt, um sie zu stoppen und auf den Ausgangswert zurückzusetzen.
- Öffnest du dieselbe Notiz innerhalb von **fünf Minuten** erneut in Stage Mode, kehrst du zur letzten Leseposition zurück. Eine laufende Uhr läuft weiter, eine pausierte bleibt stehen; die Unterbrechung zählt nicht mit. Sitzungsoptionen bleiben erhalten, solange der jeweilige Wert in Vault-Einstellungen und Notiz unverändert ist; änderst du einen Wert, gilt der neue.
- Position und Timer bleiben nur im Arbeitsspeicher. Ein Neustart von Obsidian oder das Neuladen des Plugins löscht sie.

## Installation und Entwicklung

Stage Mode benötigt Obsidian ab Version 1.4.0. Kopiere `manifest.json`, `main.js` und `styles.css` in den Ordner `.obsidian/plugins/stage-mode/` deines Vaults. Aktiviere **Stage Mode** anschließend in Obsidian unter **Community-Plugins**. Nach einem Update lade das Plugin neu.

**Funktionstest:** [`examples/stage-mode-feature-test.md`](examples/stage-mode-feature-test.md) führt durch alle Funktionen: Timer, Navigation, Seitenumbrüche, Darstellung, Gliederung, Vorschauen, Bibelkarten (inklusive Kapitelwechsel und Kurzformen), Regiehinweise, Callouts, Links, Aufgaben, Medien, Fußnoten, Notizboxen, Sperre, Sitzungsoptionen, Wiederaufnahme, Sync-Engine-Pause und Bildschirm-wach-Halten. Kopiere die Datei in deinen Vault, öffne sie in Stage Mode und arbeite die Seiten der Reihe nach durch. Eingebettete Beispiele wie die Psalm-Kapitelnotiz oder das Bild musst du gegebenenfalls durch eigene Dateien ersetzen.

### Installation auf weiteren Geräten

Fertige Pakete findest du unter [GitHub Releases](https://github.com/yvesdaeschle/stage-mode/releases/latest). Der Workflow **Release Stage Mode** prüft bei jedem Push auf `main`, bei Tags `v<Version>` und manuell, ob zur Version in `manifest.json` bereits ein Release existiert. Für eine neue Version führt er `npm run verify` aus, lädt `stage-mode-<Version>.zip` sowie `main.js`, `manifest.json` und `styles.css` hoch und behält nur die zwei neuesten Releases; ältere Releases und Tags werden gelöscht. Mit `npm run package` erstellst du `releases/stage-mode-<Version>.zip` lokal; ältere Stage-Mode-Pakete direkt unter `releases/` werden entfernt, Vault-Sicherungen bleiben erhalten. Entpacke das Archiv unter `.obsidian/plugins/`. Bei iPhone und iPad kannst du die drei Dateien vom Desktop über eine eingerichtete Synchronisierung übertragen, sofern die Synchronisierung Community-Plugins einschließt. Danach aktivierst du das Plugin auf dem Zielgerät oder lädst es neu. Eine vorhandene `data.json` mit den Einstellungen bleibt erhalten. Build und Deployment laufen auf einem Desktop.

### Build und Aktualisierung

Verwende Node.js 22 oder neuer und npm. Einmalig im Projektordner `npm ci` ausführen. Für automatisches Neuladen muss Obsidian mit dem Ziel-Vault laufen. Das Skript nutzt die Obsidian-CLI; ist sie nicht erreichbar, versucht es das Neuladen über die Obsidian-URI. Ohne laufendes Obsidian werden die Dateien trotzdem installiert und du lädst das Plugin manuell neu.

| Befehl | Wirkung |
| --- | --- |
| `npm test` | Typprüfung sowie Seiten-, Bibel- und Versions-Tests |
| `npm run bump -- patch` | Version in `manifest.json` erhöhen (`patch`, `minor`, `major` oder `x.y.z`) |
| `npm run verify` | Alle Tests einschließlich Deployment und Browsern ausführen, danach das ZIP erstellen |
| `npm run build` | Nur `main.js` erzeugen |
| `npm run package` | Prüfen, bauen und portables ZIP unter `releases/` erzeugen |
| `npm run deploy` | Prüfen, bauen, sichern, installieren und neu laden (über CLI oder URI, sonst Hinweis) |
| `npm run update` | Gleicher Ablauf wie `deploy`, für die Aktualisierungs-Skripte |
| `npm run dev` | Bei Start und Änderungen an `src`, `styles.css`, `manifest.json` oder Buildskript aktualisieren; Strg+C beendet die Überwachung |
| `npm run rollback` | Letzte Sicherung des gewählten Vaults wiederherstellen und neu laden |
| `npm run rollback -- --file DATEINAME.zip` | Bestimmte Sicherung aus dem zum Vault gehörenden Unterordner wählen |

Für ein Update per Doppelklick nutze **Stage Mode aktualisieren.command** auf dem Mac oder **Stage Mode aktualisieren.cmd** unter Windows. Beide rufen `npm run update` auf und installieren beim ersten Start fehlende Projektabhängigkeiten.

Standardziel ist der Vault `Notes` im Ordner `Documents` des Benutzerkontos. Mit `npm run update -- --vault Test` wählst du einen anderen Vault. Für abweichende Speicherorte kopierst du `deploy.example.json` nach `deploy.local.json` und passt die Kopie an:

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

Unter Windows sind Pfade wie `C:/Users/Name/Documents/Notes` möglich. Der Name muss mit dem gewählten Vault übereinstimmen. Das Ziel braucht ein bestehendes `.obsidian`-Verzeichnis. Die Schalter steuern Typprüfung, Tests, ZIP-Sicherung und Neuladen. `reload` ist standardmäßig aktiv; mit `"reload": false` werden Dateien nur installiert. Ein manuelles Update mit Neuladen bricht ab, während Stage Mode läuft. Der Watcher erkennt einen laufenden Vortrag über die CLI und wartet dann; ohne CLI lehnt das Plugin das Neuladen per URI ab, solange Stage Mode aktiv ist. Nach einem Neuladen geht die kurzfristige Wiederaufnahme verloren. Falls die CLI nicht erreichbar ist und die installierte Version das Neuladen per URI noch nicht kennt, starte Obsidian nach dem ersten Update einmal neu.

Sicherungen stehen unter `releases/<Vault-Kennung>/` mit Zeitstempel und Versionsnummer. Ein Rollback sichert bei eingeschalteter Sicherung auch den vorherigen Stand. Identische Pakete erzeugen keine weitere Sicherung. Bei einer unvollständigen Installation bricht das Skript ab, damit du die vorhandenen Dateien prüfen kannst. Betroffen sind nur die drei installierten Dateien, nicht Quellcode, Einstellungen oder Notizen. Beende vor einem Rollback den Watcher.

Weitere Prüfungen: `npm run test:deploy` verwendet temporäre Vaults. Für `npm run test:ui` vorher `npx playwright install webkit chromium` ausführen. Auf dem Mac kann bei fehlendem Playwright-Chromium auch das installierte Google Chrome verwendet werden. Die UI-Tests verwenden die Plugin-Logik mit einer nachgebildeten Obsidian-Umgebung. GitHub Actions führt `npm run verify` bei Pull Requests und Änderungen auf `main` aus; der Verify-Workflow installiert nichts in deinem Vault und erstellt keine Releases.

## Lizenz

Stage Mode steht unter der [MIT-Lizenz](LICENSE).
