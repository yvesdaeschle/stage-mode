<div align="center">

<img src="assets/brand/stage-mode-icon.svg" width="84" height="84" alt="Stage Mode Icon">

# Stage Mode für Obsidian

**Deine Markdown-Notiz als ruhiges, blätterbares Vortragsmanuskript — mit Gliederung, Timer, Bibelkarten und Live-Notizboxen.**

<p>
  <a href="https://github.com/yvesdaeschle/stage-mode/releases/latest"><img src="https://img.shields.io/github/v/release/yvesdaeschle/stage-mode?label=Release&color=F4CE63&labelColor=24211D&style=flat" alt="Aktuelles Release"></a>
  <a href="https://github.com/yvesdaeschle/stage-mode/actions/workflows/verify.yml"><img src="https://img.shields.io/github/actions/workflow/status/yvesdaeschle/stage-mode/verify.yml?branch=main&label=Verify&labelColor=24211D&logo=githubactions&logoColor=white&style=flat" alt="Verify CI Status"></a>
  <a href="manifest.json"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fyvesdaeschle%2Fstage-mode%2Fmain%2Fmanifest.json&query=%24.minAppVersion&prefix=%E2%89%A5%20&label=Obsidian&color=7C3AED&labelColor=24211D&logo=obsidian&logoColor=white&style=flat" alt="Mindestversion von Obsidian"></a>
  <img src="https://img.shields.io/badge/Plattform-Desktop%20%26%20Mobil-24533B?labelColor=24211D&style=flat" alt="Desktop und Mobil">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yvesdaeschle/stage-mode?label=Lizenz&color=193D68&labelColor=24211D&style=flat" alt="MIT-Lizenz"></a>
</p>

<p>
  <a href="#vorschau">Vorschau</a> ·
  <a href="#highlights">Highlights</a> ·
  <a href="#einen-vortrag-starten">Schnellstart</a> ·
  <a href="#navigation">Navigation</a> ·
  <a href="#manuskript-und-optionen">Optionen</a> ·
  <a href="#installation-und-entwicklung">Installation</a>
</p>

</div>

---

## Vorschau

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/hero-light.png">
  <img src="assets/screenshots/hero-light.png" width="100%" alt="Stage Mode auf Desktop und Smartphone mit Beispielnotiz">
</picture>

<p align="center">
  <sub>Auf Basis der Beispielnotiz <a href="examples/stage-mode-demo.md"><code>stage-mode-demo.md</code></a> · Einzelansichten: <a href="assets/screenshots/stage-mode-desktop.png">Desktop (Papier)</a> · <a href="assets/screenshots/stage-mode-yellow.png">Mobil (Gelb)</a></sub>
</p>

Stage Mode schreibt nur Eingaben in [Notizboxen](#notizboxen) und auf Wunsch einen Link zur [Audioaufnahme](#audioaufnahme) in die Notiz.

### Vier Farbschemata — für jedes Licht

![Stage Mode in den vier Farbschemata Papier, Gelb, Hell und Dunkel](assets/screenshots/themes-showcase.png)

### Aa-Menü & Gliederung

![Geöffnetes Aa-Menü mit Sitzungsoptionen neben der Gliederung](assets/screenshots/controls-showcase.png)

### Bibel-Leseansicht & Notizboxen

![Vergrößerte Bibel-Leseansicht neben dem verschiebbaren Notizbox-Popup](assets/screenshots/features-showcase.png)

---

## Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Seitenumbrüche &amp; Gliederung</strong><br>
      Vier Modi (<code>hybrid</code>, <code>h2</code>, <code>auto</code>, <code>hr</code>), manuelle Umbrüche per <code>&lt;!-- page --&gt;</code>, Vorschau auf die nächste Zeile oder Lesestelle sowie direkter Seitensprung mit Fortschrittshaken.
    </td>
    <td width="50%" valign="top">
      <strong>Uhr, Countdown &amp; Wiederaufnahme</strong><br>
      Stoppuhr oder Countdown über <code>duration</code>, optionale Uhrzeit oder Aus, gelbe Vorwarnzeit, rote Überziehung und automatische Wiederaufnahme innerhalb von fünf Minuten.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Vier ruhige Farbschemata</strong><br>
      <strong>Papier</strong>, <strong>Gelb</strong> (Moderationskarte), <strong>Hell</strong> und <strong>Dunkel</strong> — dazu Schriftgröße (10–52 px), vier Schriften, drei Zeilenabstände und Rücksicht auf Safe Areas und reduzierte Bewegung.
    </td>
    <td width="50%" valign="top">
      <strong>Bibelkarten &amp; Auto-Erkennung</strong><br>
      Eigene Karten für <code>[!bibel]</code> und <code>[!lesen]</code>, tippbare Leseansicht mit sichtbarer Uhr, lokale Kapitelnotizen samt Kapitelwechsel sowie optionale Erkennung im Fließtext.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Live-Notizboxen</strong><br>
      <code>[!notiz-id]</code> rendert Markdown direkt im Manuskript. Bearbeiten öffnet ein verschiebbares Popup mit automatischer Speicherung und Konfliktschutz bei externen Änderungen.
    </td>
    <td width="50%" valign="top">
      <strong>Sperre &amp; Lokalisierung</strong><br>
      Vier einzeln schaltbare Schutzbereiche (Darstellung, Links, Uhr-Reset, Beenden), zweistufiges Beenden sowie Oberfläche auf Englisch (Standard) und Deutsch passend zu Obsidian.
    </td>
  </tr>
</table>

---

## Einen Vortrag starten

1. Öffne eine Markdown-Notiz und starte Stage Mode über **Stage Mode: Öffnen** (engl. **Stage Mode: Open**) in der Befehlspalette oder über das Präsentationssymbol in der Seitenleiste. Ohne geöffnete Markdown-Notiz erscheint ein Hinweis. Auf dem Handy öffnet Stage Mode die Notiz in einem bildschirmfüllenden Modal.
2. Unter **Einstellungen → Stage Mode → Darstellung** wählst du Schriftart, Zeilenabstand und Seitenumbruch. Im **Aa-Menü** unten links kannst du beim Vortrag die Schriftgröße (10–52 px in Zweierschritten), das Thema und die Sperre schnell anpassen.
3. Tippe auf die Uhr, sobald dein Vortrag beginnt. Ein weiterer Tipp pausiert sie. Unter **Einstellungen → Stage Mode → Zeit und Gliederung → Position der Uhr** wählst du **Links**, **Mittig** oder **Rechts**. Unter **Aa → Uhr und Fortschritt** wechselst du den Uhrmodus oder aktivierst die Restzeit für einzelne Abschnitte.
4. Zum Beenden drückst du zweimal <kbd>Esc</kbd> innerhalb von drei Sekunden. Auf dem Touchscreen tippst du in die Mitte, dann auf **Beenden** und **Beenden?**. **Beenden …** erreichst du auch über die Seitenzahl unten rechts.

> [!TIP]
> **Funktionstest:** [`examples/stage-mode-feature-test.md`](examples/stage-mode-feature-test.md) führt Seite für Seite durch sämtliche Funktionen — ideal nach einem Update oder zum Kennenlernen.

## Navigation

| Aktion | Tastatur oder Presenter | Maus oder Touch |
| --- | --- | --- |
| Weiter | <kbd>→</kbd>, <kbd>Bild ↓</kbd> (`PageDown`) oder <kbd>Leertaste</kbd> | Rechts tippen oder nach links wischen |
| Zurück | <kbd>←</kbd>, <kbd>Bild ↑</kbd> (`PageUp`) oder <kbd>Umschalt</kbd> + <kbd>Leertaste</kbd> | Links tippen oder nach rechts wischen |
| Zum Anfang oder Ende | <kbd>Pos1</kbd> (`Home`) oder <kbd>Ende</kbd> (`End`) | Erste oder letzte Seite in der Gliederung wählen |
| Gliederung öffnen | Seitenzahl mit <kbd>Tab</kbd> fokussieren und <kbd>Enter</kbd> drücken | Unten rechts auf die Seitenzahl tippen |
| Direkt zu einer Seite | Auf der Seitenzahl <kbd>Umschalt</kbd> + <kbd>Enter</kbd> drücken, Nummer eingeben und mit <kbd>Enter</kbd> bestätigen | Seitenzahl 0,6 Sekunden gedrückt halten, Nummer eingeben und **Los** antippen |
| Vorherige / nächste Seite | | Schaltflächen `‹` / `›` an den Rändern (an Anfang und Ende deaktiviert) |
| Bibel-Leseansicht öffnen / schließen | Titel mit <kbd>Tab</kbd> fokussieren, <kbd>Enter</kbd> zum Öffnen; <kbd>Enter</kbd> oder <kbd>Esc</kbd> zum Schließen | Titelzeile antippen / in die Leseansicht tippen |
| Menü oder Gliederung schließen | <kbd>Esc</kbd> | Außerhalb des Menüs tippen |

Die äußeren 20 % des Lesebereichs dienen zum Blättern. Links (auch unaufgelöste), Kontrollkästchen, Callouts und Medien haben Vorrang. Ein Tipp in die Mitte blendet **Beenden** am unteren Rand ein oder aus. Beim Start bleibt die Schaltfläche etwa vier Sekunden lang sichtbar.

Reicht eine Seite nicht für den gesamten Text, bleibt sie scrollbar. **Weiter** scrollt zuerst um etwa 85 % der sichtbaren Höhe und wechselt erst am Seitenende zur nächsten Seite; **Zurück** arbeitet entsprechend in Gegenrichtung.

Mit <kbd>Tab</kbd> fokussierst du eine Schaltfläche, die <kbd>Leertaste</kbd> löst sie aus. Zum Blättern bleiben die Pfeiltasten verfügbar.

Das Beenden ist zweistufig. Einmal <kbd>Esc</kbd> oder **Beenden** bereitet es vor und zeigt **Beenden?** für drei Sekunden an. Ein zweites <kbd>Esc</kbd> innerhalb dieser Zeit beendet Stage Mode. **Beenden …** am Ende der Gliederung funktioniert genauso. Änderungen in Notizboxen werden beim Beenden gespeichert.

## Manuskript und Optionen

Unter **Einstellungen → Stage Mode** legst du die Standardwerte für deinen Vault fest. Änderungen gelten ab dem nächsten Öffnen. Das **Aa-Menü** bündelt die Einstellungen für den laufenden Vortrag.

| Bereich | Einstellungen |
| --- | --- |
| Plugin-Einstellungen → Darstellung | Schriftart, Zeilenabstand und Standard-Seitenumbruch |
| Plugin-Einstellungen → Zeit und Gliederung | Position der Uhr (links, mittig oder rechts) und Vorwarnung |
| Direkt im Aa-Menü | Schriftgröße, Thema (Papier, Gelb, Hell, Dunkel) und Sperre |
| Bibel und Regie | Leseansicht, Vorschau der nächsten Lesestelle, automatische Erkennung und Regiehinweise |
| Uhr und Fortschritt | Stoppuhr, Uhrzeit oder Aus, optionale Audioaufnahme, Restzeit pro Abschnitt und Fortschrittsbalken |
| Weitere Optionen | Notizboxen, zusammenhängende Karten, nächste Zeile, Kernaussagen und die vier Schutzbereiche der Sperre |

Schrift, Farbschema, Zeilenabstand, Standard-Seitenumbruch und Position der Uhr speichert Stage Mode auf dem jeweiligen Gerät.

**Gesperrt starten**, **Bildschirm wach halten** und **Warnung vor Ablauf** fehlen in den Sitzungsoptionen; du kannst sie zusätzlich pro Notiz setzen (siehe [YAML-Frontmatter](#yaml-frontmatter)). Ab Obsidian 1.13.0 nutzt Stage Mode die deklarative Einstellungs-API (durchsuchbar in den Obsidian-Einstellungen) und fällt für ältere Versionen auf die klassische Ansicht zurück. Die Sprache der Oberfläche folgt automatisch der Obsidian-Sprache (Deutsch bei `de*`, sonst Englisch).

Stage Mode zeigt immer die vollständige Notiz als Manuskript. Über die Gliederung springst du zwischen Seiten. Werden nummerierte Listen auf mehrere Seiten aufgeteilt, bleiben Startwert und Reihenfolge erhalten.

### Beispiel für einen Vortrag

```markdown
---
duration: 5
stage:
  preview: true
  sectionTime: true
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

Für den vollständigen Vers aus einer lokalen Kapitelnotiz reicht eine dieser drei Schreibweisen.

```markdown
> [!bibel] Hes 9:5-6

> [!b] Hes 9:5-6

> [!bibel]
> Hes 9:5-6
```

Stage Mode liest die Verse 5 und 6 aus `Hesekiel 9.md`. Für eine grüne Lesekarte funktioniert auch `> [!lesen] Hes 9:5-6`. Die Stelle muss allein im Titel oder als einziger Text unter dem Standardtitel stehen. Eigene Versinhalte und Einbettungen bleiben erhalten. Fehlt die Kapitelnotiz, bleibt die Stellenangabe sichtbar. Die Kurzform ändert die Notiz nicht und erzeugt keinen Obsidian-Link. Für eine Einbettung auch außerhalb des Vortrags verwende weiterhin die ausführliche Form.

```markdown
> [!bibel]
> ![[Psalm 77#11-12, 14]]

> [!lesen]
> ![[1. Mose 49#33-50:2]]
```

- **`[!bibel]`** zeigt eine blaue Karte mit Buchsymbol. Der Text bleibt vollständig sichtbar.
- **`[!lesen]`** zeigt eine grüne Karte mit offenem Buch und „LIES“. Vorhandene Titel wie `[!bibel] Lies Jesaja 41:10` gelten ebenfalls als Lesestellen.
- Ohne eigenen Titel übernimmt Stage Mode die Stellen aus den Einbettungen; ein eigener Titel hat Vorrang.
- Tippe auf die Titelzeile (Tastatur: mit <kbd>Tab</kbd> fokussieren, <kbd>Enter</kbd> drücken), um die Leseansicht mit größerer Schrift und sichtbarer Uhr zu öffnen. Die Uhr erscheint dort auch dann, wenn sie sonst ausgeblendet ist. Erneut tippen, <kbd>Enter</kbd> oder <kbd>Esc</kbd> führt zur vorherigen Position samt Scrollposition zurück. Wischen oder <kbd>←</kbd>/<kbd>→</kbd> schließt die Leseansicht und blättert im Manuskript weiter.
- Am unteren Rand erscheint die erste Lesestelle der nächsten Seite. Sie hat Vorrang vor **Nächste Zeile**. Beide Vorschauen lassen sich unabhängig schalten.

Stage Mode liest lokale Kapitelnotizen mit nummerierten Überschriften wie `###### 11`. Einzelverse, mehrere Einbettungen, Listen, Bereiche und Kapitelwechsel werden ohne zusätzliches Plugin unterstützt. Verwende den Dateinamen des Kapitels, bei Bedarf mit Ordnerpfad. Kurzformen und Abkürzungen aller Bücher wie `![[1Mo 49:33-50:2]]` oder `![[Ps 23#1-3]]` werden erkannt; Kapitel jenseits des letzten Kapitels eines Buches gelten als ungültig. Für Kapitelwechsel bleibt Stage Mode im Ordner des ersten Kapitels. Fehlt dort eine Kapiteldatei, zeigt die Karte einen Hinweis wie „Psalm 78 nicht gefunden“; eine nicht vorhandene Versnummer erscheint als „Vers nicht gefunden“. Bei Büchern mit nur einem Kapitel funktioniert auch `![[Judas#3-4]]` mit der Notiz `Judas.md`.

> [!NOTE]
> Stage Mode lädt keine Bibeltexte herunter. Karten aus Bible Study Companion werden ohne doppelte Kopfzeilen und Links angezeigt; für helle und dunkle Darstellung sind keine CSS-Snippets nötig. Die Kartengestaltung ist immer aktiv.

### Bibelstellen automatisch erkennen

Die optionale Erkennung (`autoBible`, Standard aus) markiert Bibelstellen im Fließtext. Sie nutzt dieselben Buchnamen und Regeln wie Bible Study Companion, verlinkt die Stellen aber nicht und lädt keinen Bibeltext. Die Notiz bleibt unverändert.

- **Einschalten:** dauerhaft unter **Einstellungen → Stage Mode → Bibel und Regie → Bibelstellen automatisch erkennen** (gilt ab dem nächsten Öffnen), für die laufende Sitzung unter **Aa → Bibel und Regie** (wirkt sofort) oder pro Notiz mit `autoBible: true` unter `stage:` im Frontmatter.
- **Schreibweise:** ausgeschriebene Buchnamen und die üblichen Abkürzungen aller 66 Bücher, z. B. `Psalm 37:10, 11`, `Ps 37:10`, `1Mo 49:33`, `5. Mose 6:5` oder `Lies Jesaja 41:10`. Zwischen Kapitel und Vers stehen `:`, `,` oder `.` (`1. Mose 49,14`).
- **Bereiche und Listen:** Bereiche mit `-` oder `–`, aufeinanderfolgende Verse mit Komma (`Joh 3:16, 17`), auch über Kapitelgrenzen (`Psalm 77:20-78:1`) oder als Liste (`Psalm 37:10, 12, 14`). Folgestellen ohne Buchnamen wie `Jesaja 1:18; 38:17` werden einzeln markiert; bei Büchern mit nur einem Kapitel genügt der Vers (`Jud 5`).
- Stage Mode prüft die **Kapitelzahl des Buches** und akzeptiert Versnummern von 1 bis 176. Angaben wie `Psalm 151:1`, Uhrzeiten (`14:30 Uhr`) und mehrdeutige Ausdrücke wie `am 9:15` oder `Mi 5, 6 Uhr` bleiben unmarkiert. Bei `3. Joh 14:27` gilt die `3.` als Listennummer und nur `Joh 14:27` wird markiert. Eine Stelle muss innerhalb einer Zeile stehen. Auch zerlegte Umlaute (macOS) werden erkannt.
- **Darstellung:** Ohne `Lies ` erscheint die Stelle blau. Steht `Lies ` direkt davor, wird die ganze Stelle einschließlich `Lies ` fett und unterstrichen. Die Hervorhebung ist rein darstellend und verschwindet beim Ausschalten.
- **Ausgenommen:** Code, Links, Schaltflächen, Formeln, interne Einbettungen und bestehende Callouts (einschließlich Bibel- und Notizboxen).

### Regiehinweise

**Regiehinweise** sind Einträge wie `[Pause]`, `[Bild 1]`, `[Bild links]`, `[Bild rechts]`, `[Danke für das Bild]`, `[Umblättern]`, `[Interview]`, `[Loben]`, `[Video]`, `[Frage]`, `[Warten]`, `[Betonen]` und `[Blickkontakt]`. Sie werden hervorgehoben, lösen aber keine Wiedergabe aus. Wie die automatische Bibel-Erkennung markieren sie nichts in Code, Links, Schaltflächen, Formeln oder bestehenden Callouts. Bei automatischen Umbrüchen halten **Zusammenhängende Karten** Regiehinweise möglichst beim folgenden Inhalt. Die optionale Vorschau **Nächste Zeile** blendet den Anfang der nächsten Seite am unteren Rand ein.

### Sperre

**Aa → Sperren** schützt standardmäßig Einstellungen, Links, das Zurücksetzen der Uhr und das Beenden. Blättern, Gliederung und Start/Pause bleiben verfügbar. Zum Entsperren tippst du unten links auf das Schloss. Ist die Darstellung nicht geschützt, findest du **Entsperren** im Aa-Menü.

Die vier Schutzbereiche (Darstellung, Links, Zurücksetzen der Uhr und Beenden) lassen sich einzeln schalten: in den Plugin-Einstellungen, im Frontmatter und in den Sitzungsoptionen. Ohne Schutz bleibt die jeweilige Funktion trotz Sperre verfügbar. Fußnotensprünge innerhalb des Manuskripts funktionieren auch bei aktivem Link-Schutz.

### Notizboxen

Mit einer eigenen Callout-Zeile legst du fest, wo du im Vortrag schreiben kannst. Die ID muss innerhalb der Notiz eindeutig sein und bleibt beim Umbenennen des Titels gleich. Ein einfaches `[!notiz]` ohne ID bleibt ein normaler Callout.

```markdown
> [!notiz-antworten] Fragen aus dem Publikum
>
> Bisherige Notiz …
```

In Stage Mode zeigt jede Notizbox ihren Inhalt als gerendertes Markdown (Absätze, Listen, Zitate, Fettdruck, Links). Tippe in die Box, um den Markdown-Quelltext zu bearbeiten. Die Box bleibt an ihrem Platz. Das Eingabefeld im Popup startet mit drei Zeilen, wächst beim Schreiben mit und lässt sich bei langen Texten scrollen. Auf dem Handy öffnet es sich über der Bildschirmtastatur. Du kannst es am Titel verschieben. Die Position bleibt für die Sitzung erhalten.

Während der Bearbeitung sind Seitenwechsel gesperrt. Pfeiltasten, Leertaste und Eingabe bearbeiten den Text. Mit <kbd>Esc</kbd> oder **Fertig** schließt du das Popup. Notizboxen bleiben auch bei aktiver Sperre beschreibbar. Boxen aus eingebetteten Dateien bleiben schreibgeschützt.

Ein **Punkt an der Seitenzahl** zeigt an, dass noch Änderungen ausstehen. Nach einer kurzen Schreibpause speichert Stage Mode den Inhalt der bearbeiteten Box. Sobald alle Eingaben gespeichert sind, verschwindet der Punkt. Hat sich dieselbe Box inzwischen an anderer Stelle geändert oder fehlt sie, warnt Stage Mode und behält deinen Entwurf in der Sitzung. Beim Beenden kannst du ihn mit **Text kopieren** sichern. **Trotzdem beenden** verwirft die ungespeicherten Änderungen.

Unter **Aa → Weitere Optionen** kannst du **Notizboxen** abschalten. Die Kästen erscheinen dann als normale Callouts. Bereits eingegebene Änderungen werden noch gespeichert. Falls das fehlschlägt, bleibt die Warnung beim Beenden aktiv.

Die ID darf Buchstaben, Ziffern, `-` und `_` enthalten und wird ohne Beachtung der Groß-/Kleinschreibung verglichen. Ein optionales `+` oder `-` direkt nach der schließenden Klammer (Obsidian-Faltsyntax, z. B. `> [!notiz-ideen]+`) gehört nicht zur ID. Ohne Titel heißt die Box „Notizen“. Notizboxen in Codeblöcken oder `%%`-Kommentaren werden nicht als Eingabefelder erkannt. Das Leeren einer Box entfernt ihren Text beim Speichern aus der Notiz. Beim Beenden, Deaktivieren oder Neuladen versucht Stage Mode, ausstehende Änderungen zu speichern; schließt du das Obsidian-Fenster direkt, ist das Speichern nicht garantiert.

### Fußnoten

Die Definition einer Fußnote wandert in Stage Mode ans Ende des Textabschnitts, der die Referenz enthält (bis zum nächsten erzwungenen Seitenumbruch). Sie kann deshalb auf einer späteren Seite stehen als die Hochzahl im Text. Ein Klick auf die Referenz oder den `↩`-Link wechselt zur Seite des Ziels und scrollt es in Sicht, ohne die URL zu ändern; das funktioniert auch bei aktiver Sperre. Fußnoten ohne passende Definition im Manuskript bleiben unverändert.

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

<details>
<summary><strong>Alle Frontmatter-Eigenschaften anzeigen</strong></summary>

#### Oberste Ebene

| Eigenschaft | Werte | Bedeutung |
| --- | --- | --- |
| `duration` | Zahl in Minuten, z. B. `15` oder `2.5`; `0` oder fehlt | Vortragsdauer. Positive Werte legen einen Countdown fest; `0` oder fehlende Angabe bedeuten Stoppuhr (zählt aufwärts). Negative oder ungültige Werte werden wie `0` behandelt. |
| `breaks` | `hybrid`, `h2`, `auto`, `hr` (`---`) | Seitenumbrüche für diese Notiz; überschreibt den Gerätestandard (siehe [Seitenumbrüche](#seitenumbrüche)). Ungültige Werte werden ignoriert. |

#### Optionen unter `stage:`

`stage` muss ein YAML-Objekt sein. Alle Schalter erwarten `true` oder `false`; `clock` und `warning` haben eigene Werte. Die Spalte Standard nennt die Plugin-Vorgabe. Fehlt ein Schlüssel oder ist der Wert ungültig, gilt deine Einstellung im Vault.

| Schlüssel | Standard | Bedeutung |
| --- | --- | --- |
| `clock` | `timer` | Uhr: `timer` (Stoppuhr), `time` (aktuelle Uhrzeit) oder `off` (aus). `true`/`false` gelten weiterhin als `timer`/`off`. |
| `warning` | `120` | Vorwarnzeit in Sekunden; `0` schaltet sie ab. Gültig sind Zahlen ab `0`. |
| `recording` | `false` | Audio mit der Stoppuhr oder dem Countdown aufnehmen |
| `sectionTime` | `false` | Restzeit für Abschnitte mit einer Zeitangabe am Ende der `##`-Überschrift |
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

Änderungen im Frontmatter wirken beim nächsten Öffnen. Unbekannte oder frühere Schlüssel (etwa `pauseSync`) werden ignoriert.

</details>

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

Unter **Einstellungen → Stage Mode → Darstellung → Seitenumbruch** wählst du den Standard für dein Gerät. Mit der Eigenschaft `breaks` legst du ihn für eine einzelne Notiz fest. Ungültige Werte fallen auf den Gerätestandard zurück.

| Menü | Wert für `breaks` | Wann beginnt eine neue Seite? |
| --- | --- | --- |
| **Hybrid** | `hybrid` | Bei `<!-- page -->`, bei jeder Überschrift der Ebene 2 (`##`) und automatisch, sobald der nächste Inhalt nicht mehr auf die Seite passt. Das ist die Voreinstellung. |
| **H2** | `h2` | Bei `<!-- page -->` und bei jeder Überschrift der Ebene 2 (`##`). Kein automatischer Umbruch nach Platz; lange Abschnitte bleiben scrollbar. |
| **Auto** | `auto` | Bei `<!-- page -->` und automatisch, sobald der nächste Inhalt nicht mehr auf die Seite passt. `##`-Überschriften lösen allein keine neue Seite aus. |
| **`---`** | `hr` | Bei `<!-- page -->` und bei jeder alleinstehenden `---`-Zeile. Kein automatischer Umbruch; lange Abschnitte bleiben scrollbar. |

**Hybrid kombiniert H2 und Auto:** Hybrid verbindet die feste Gliederung durch `##` mit dem automatischen Umbruch von Auto. Auto eignet sich für fortlaufenden Text, Hybrid für ein gegliedertes Vortragsmanuskript. In Hybrid und H2 erzwingen nur `##`-Überschriften einen Umbruch; `#` sowie `###` bis `######` tun das nicht. Ein einzelner `#`-Titel bleibt mit der direkt folgenden `##`-Überschrift auf der Titelseite.

Automatische Umbrüche (Hybrid und Auto) setzen am Blockrand an: Passt der nächste Block nicht mehr auf die Seite, wandert er auf die nächste Seite; Überschriften am Seitenende wandern mit ihrem folgenden Inhalt mit. Ist ein einzelner Block höher als die Seite, bekommt er eine eigene scrollbare Seite. Mit **Zusammenhängende Karten** (`smart`, Standard an) bleiben kurze Listen und alleinstehende Regie- oder `Lies …`-Hinweise bei automatischen Umbrüchen möglichst mit dem folgenden Inhalt zusammen; ohne `smart` können Listen zwischen Punkten geteilt werden. Notizboxen werden nicht mit folgendem Inhalt mitgezogen: Sie bleiben auf der Seite, solange sie selbst hineinpassen, und wandern nur auf die nächste Seite, wenn sie dort nicht mehr vollständig Platz haben. `smart` wirkt nur in Hybrid und Auto.

Im Smart-Modus verteilt Stage Mode einzelne kurze Schlussabsätze und die letzten Punkte langer Listen bei Bedarf auf die beiden letzten Seiten des Abschnitts. Mindestens die Hälfte der vorletzten Seite bleibt dabei gefüllt. Eine Zwischenüberschrift mit sehr kurzem Einstieg wandert möglichst zum ersten längeren Absatz. Feste Umbrüche bleiben erhalten.

Mit `<!-- page -->` erzwingst du in jedem Modus einen Seitenwechsel. In Codeblöcken, Inline-Code und `%%`-Kommentaren werden `<!-- page -->` und im Modus `---` auch `---` nicht als Umbruch erkannt.

Änderungen an Fenstergröße, Schriftgröße, Thema oder Modus berechnen die Seiten neu; die aktuelle Position bleibt möglichst erhalten.

Bei einem gültigen `breaks`-Wert gilt eine Änderung im Menü nur bis zum Schließen. Beim nächsten Öffnen gilt wieder der Wert aus der Notiz; der Gerätestandard bleibt erhalten.

### Audioaufnahme

Unter **Aa → Uhr und Fortschritt → Stoppuhr** kannst du **Audioaufnahme** einschalten. Die Einstellung ist standardmäßig aus. Als Vorgabe für einzelne Notizen dient `stage.recording: true`. Ein Mikrofonsymbol in der Uhr zeigt die Bereitschaft an.

- Tippe auf die Uhr und erlaube bei Bedarf den Mikrofonzugriff. Erst dann starten Uhr und Aufnahme. Die fünf roten Balken zeigen den Verlauf des Mikrofonpegels von links nach rechts. Bei Stille oder reduzierter Bewegung bleiben kleine rote Punkte sichtbar. Meldet das Gerät eine Unterbrechung des Mikrofonsignals, erscheint das durchgestrichene Mikrofon.
- Ein Tipp pausiert beides. Tippe erneut zum Fortsetzen oder auf **Sichern**, um die Aufnahme abzuschließen und die Uhr zurückzusetzen. Auch langes Drücken zum Zurücksetzen und das reguläre Beenden des Vortrags sichern die Aufnahme.
- Beim Wiederöffnen bleibt die Leseposition erhalten. Im Aufnahmemodus beginnt die Uhr für eine neue Datei wieder am Anfang. Das Mikrofon bleibt bis zum nächsten Start aus.

Unter **Einstellungen → Stage Mode → Audioaufnahme** wählst du den Standard, den Ordner im Vault, die Qualität (Sprache oder Hoch) und die optionale Einbettung am Ende der Notiz. Standardmäßig liegt die Datei unter `Stage Mode/Aufnahmen/Notizname – JJJJ-MM-TT HH-MM-SS.m4a`. Je nach Gerät verwendet Stage Mode M4A, WebM oder Ogg. Über **Öffnen** in der Speichermeldung gelangst du zur Datei. Die Synchronisation des Vaults kann auch Audiodateien übertragen.

Teste vor dem ersten Vortrag eine kurze Aufnahme und halte Obsidian im Vordergrund. Bei gesperrtem Bildschirm oder App-Wechsel kann das Gerät die Aufnahme unterbrechen. Stage Mode schreibt Audiodaten stückweise, wenn die Vault-Schnittstelle das unterstützt. In älteren Obsidian-Versionen bleibt die Aufnahme bis zum Sichern im Arbeitsspeicher. Ein erzwungenes Schließen kann zu Datenverlust führen.

### Timer und Wiederaufnahme

**Restzeit pro Abschnitt** ist standardmäßig aus. Aktiviere sie unter **Aa → Uhr und Fortschritt**, in den Plugin-Einstellungen oder mit `stage.sectionTime` im Frontmatter. Schreibe die Dauer ans Ende einer Überschrift, etwa `## Einstieg (2 Min.)` oder `## Anwendung (2,5 Minuten)`. Im Modus **Stoppuhr** erscheint unter der Gesamtzeit ein zweiter Wert. Ohne Dauerangabe entfällt diese Zeile.

Die Abschnittszeit läuft mit der Hauptuhr. Sie pausiert beim Wechsel in einen anderen Abschnitt und setzt beim Zurückblättern am vorherigen Stand fort. Nach Ablauf zeigt ein Minuszeichen die Überziehung. Langes Drücken auf die Uhr setzt alle Zeiten zurück. Für eine eindeutige Zuordnung empfehlen sich **Hybrid** und **H2**. Bei mehreren Abschnitten auf einer scrollbaren Seite gilt die letzte Überschrift im oberen Viertel der Ansicht.

- **Uhr-Modus:** Unter **Zeit und Gliederung → Uhr** (bzw. in den Sitzungsoptionen) wählst du **Stoppuhr**, **Uhrzeit** oder **Aus**. Im Modus **Uhrzeit** zeigt die Uhr die aktuelle Ortszeit (24-Stunden-Format `HH:MM`) und reagiert nicht auf Tippen oder langes Drücken; `duration`, `warning` und der Schutz für das Zurücksetzen spielen dort keine Rolle. Ausgeblendet ist die Uhr nur im Modus **Aus**; in der Bibel-Leseansicht bleibt sie sichtbar.
- Ohne `duration` zählt die Stoppuhr aufwärts. Mit `duration: 0` zählt sie ebenfalls aufwärts. Positive Werte (auch gebrochen wie `2.5`) geben die Vortragsdauer in Minuten an.
- Standardmäßig warnt der Countdown bei zwei Minuten Restzeit. Auf dem gelben Hintergrund erscheint die Warnung in dunklem Orange. Ab null wird die Uhr rot und zeigt die überzogene Zeit mit Minuszeichen an. Denselben Warnwert (Sekunden, `0` = aus) stellst du in den Plugin-Einstellungen unter **Warnung vor Ablauf** für alle Notizen ein; er gilt ab dem nächsten Öffnen.
- Halte die Uhr **0,8 Sekunden** gedrückt, um sie zu stoppen und auf den Ausgangswert zurückzusetzen.
- Öffnest du dieselbe Notiz innerhalb von **fünf Minuten** erneut in Stage Mode, kehrst du zur letzten Leseposition zurück. Ohne Audioaufnahme läuft eine gestartete Uhr weiter, eine pausierte bleibt stehen; die Unterbrechung zählt nicht mit. Sitzungsoptionen bleiben erhalten, solange der jeweilige Wert in Vault-Einstellungen und Notiz unverändert ist; änderst du einen Wert, gilt der neue.
- Position und Timer bleiben nur im Arbeitsspeicher. Ein Neustart von Obsidian oder das Neuladen des Plugins löscht sie.

## Installation und Entwicklung

Stage Mode benötigt Obsidian ab Version 1.8.7 (ältere Kompatibilitätsstände stehen in [`versions.json`](versions.json)). Kopiere `manifest.json`, `main.js` und `styles.css` in den Ordner `.obsidian/plugins/stage-mode/` deines Vaults. Aktiviere **Stage Mode** anschließend in Obsidian unter **Community-Plugins**. Nach einem Update lade das Plugin neu.

> [!IMPORTANT]
> Fertige Pakete findest du unter **[GitHub Releases](https://github.com/yvesdaeschle/stage-mode/releases/latest)**. Eine vorhandene `data.json` mit deinen Einstellungen bleibt beim Aktualisieren erhalten.

### Installation auf weiteren Geräten

Der Workflow **Release Stage Mode** prüft bei jedem Push auf `main`, bei Versions-Tags (`x.y.z`, ohne `v`-Präfix gemäß Obsidian-Richtlinie) und manuell, ob zur Version in `manifest.json` bereits ein Release existiert. Für eine neue Version führt er `npm run verify` aus und lädt `stage-mode-<Version>.zip` sowie `main.js`, `manifest.json` und `styles.css` hoch. Ältere GitHub-Releases bleiben für den `versions.json`-Fallback erhalten. Mit `npm run package` erstellst du `releases/stage-mode-<Version>.zip` lokal; ältere Stage-Mode-Pakete direkt unter `releases/` werden entfernt, Vault-Sicherungen bleiben erhalten. Entpacke das Archiv unter `.obsidian/plugins/`. Bei iPhone und iPad kannst du die drei Dateien vom Desktop über eine eingerichtete Synchronisierung übertragen, sofern die Synchronisierung Community-Plugins einschließt. Danach aktivierst du das Plugin auf dem Zielgerät oder lädst es neu. Build und Deployment laufen auf einem Desktop.

### Build und Aktualisierung

<p>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A5%2022-339933?labelColor=24211D&logo=nodedotjs&logoColor=white&style=flat" alt="Node.js 22 oder neuer">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?labelColor=24211D&logo=typescript&logoColor=white&style=flat" alt="TypeScript">
  <img src="https://img.shields.io/badge/Playwright-WebKit%20%26%20Chromium-2EAD33?labelColor=24211D&logo=playwright&logoColor=white&style=flat" alt="Playwright UI-Tests">
</p>

Verwende Node.js 22 oder neuer (CI nutzt Node.js 26 LTS) und npm. Einmalig im Projektordner `npm ci` ausführen. Für automatisches Neuladen muss Obsidian mit dem Ziel-Vault laufen und die Obsidian-CLI erreichbar sein; andernfalls werden die Dateien trotzdem installiert und du lädst das Plugin manuell neu.

| Befehl | Wirkung |
| --- | --- |
| `npm run lint` | ESLint mit `eslint-plugin-obsidianmd` ausführen |
| `npm test` | Typprüfung sowie Seiten-, Bibel- und Versions-Tests |
| `npm run bump -- patch` | Version in `manifest.json` erhöhen (`patch`, `minor`, `major` oder `x.y.z`) |
| `npm run verify` | Lint, alle Tests einschließlich Deployment und Browsern ausführen, danach das ZIP erstellen |
| `npm run build` | Minifiziertes `main.js` erzeugen |
| `npm run package` | Prüfen, bauen und portables ZIP unter `releases/` erzeugen |
| `npm run deploy` | Prüfen, bauen, sichern, installieren und per CLI neu laden (sonst Hinweis) |
| `npm run update` | Gleicher Ablauf wie `deploy`, für die Aktualisierungs-Skripte |
| `npm run dev` | Bei Start und Änderungen an `src`, `styles.css`, `manifest.json` oder Buildskript aktualisieren; <kbd>Strg</kbd>+<kbd>C</kbd> beendet die Überwachung |
| `npm run rollback` | Letzte Sicherung des gewählten Vaults wiederherstellen und neu laden |
| `npm run rollback -- --file DATEINAME.zip` | Bestimmte Sicherung aus dem zum Vault gehörenden Unterordner wählen |

Für ein Update per Doppelklick nutze **Stage Mode aktualisieren.command** auf dem Mac oder **Stage Mode aktualisieren.cmd** unter Windows. Beide rufen `npm run update` auf und installieren beim ersten Start fehlende Projektabhängigkeiten.

<details>
<summary><strong>Vault-Konfiguration, Sicherungen und Tests</strong></summary>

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

Unter Windows sind Pfade wie `C:/Users/Name/Documents/Notes` möglich. Der Name muss mit dem gewählten Vault übereinstimmen. Das Ziel braucht ein bestehendes `.obsidian`-Verzeichnis. Die Schalter steuern Typprüfung, Tests, ZIP-Sicherung und Neuladen. `reload` ist standardmäßig aktiv; mit `"reload": false` werden Dateien nur installiert. Ein manuelles Update mit Neuladen bricht ab, während Stage Mode läuft. Der Watcher erkennt einen laufenden Vortrag über die CLI und wartet dann. Ist die CLI nicht erreichbar, werden die Dateien installiert und du lädst das Plugin manuell neu. Nach einem Neuladen geht die kurzfristige Wiederaufnahme verloren.

Sicherungen stehen unter `releases/<Vault-Kennung>/` mit Zeitstempel und Versionsnummer. Ein Rollback sichert bei eingeschalteter Sicherung auch den vorherigen Stand. Identische Pakete erzeugen keine weitere Sicherung. Bei einer unvollständigen Installation bricht das Skript ab, damit du die vorhandenen Dateien prüfen kannst. Betroffen sind nur die drei installierten Dateien, nicht Quellcode, Einstellungen oder Notizen. Beende vor einem Rollback den Watcher.

Weitere Prüfungen: `npm run test:deploy` verwendet temporäre Vaults. Für `npm run test:ui` vorher `npx playwright install webkit chromium` ausführen. Auf dem Mac kann bei fehlendem Playwright-Chromium auch das installierte Google Chrome verwendet werden. Die UI-Tests verwenden die Plugin-Logik mit einer nachgebildeten Obsidian-Umgebung. GitHub Actions führt `npm run verify` bei Pull Requests und Änderungen auf `main` aus; der Verify-Workflow installiert nichts in deinem Vault und erstellt keine Releases.

</details>

## Lizenz

Stage Mode steht unter der [MIT-Lizenz](LICENSE).
