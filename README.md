# Stage Mode für Obsidian

Stage Mode zeigt deine Markdown-Notiz als blätterbares Vortragsmanuskript mit Gliederung und Timer. Die Notiz bleibt unverändert.

## Einen Vortrag starten

1. Öffne deine Notiz und wähle in der Befehlspalette **Stage Mode: Stage Mode öffnen**. Alternativ klickst du auf das Präsentationssymbol in der Seitenleiste.
2. Stelle unter **Aa** die Schriftgröße, Schriftart, den Zeilenabstand und das Farbschema ein. Unter **Thema → Gelb** findest du das warme Gelb einer Moderationskarte. Die Seiten passen sich an den verfügbaren Platz an.
3. Tippe auf die Uhr oben in der Mitte, sobald dein Vortrag beginnt. Ein weiterer Tipp pausiert sie.
4. Zum Beenden drückst du zweimal **Esc** innerhalb von drei Sekunden. Auf dem Touchscreen tippst du in die Mitte, dann auf **Beenden** und **Wirklich beenden?**. Bei großen Bildern oder Callouts erreichst du **Beenden …** auch über die Seitenzahl oben rechts.

## Navigation

| Aktion | Tastatur oder Presenter | Maus oder Touch |
| --- | --- | --- |
| Weiter | →, Bild ↓ (PageDown) oder Leertaste | Rechts tippen oder nach links wischen |
| Zurück | ←, Bild ↑ (PageUp) oder Umschalt + Leertaste | Links tippen oder nach rechts wischen |
| Zum Anfang oder Ende | Pos1 (Home) oder Ende (End) | Erste oder letzte Seite in der Gliederung wählen |
| Gliederung öffnen | | Oben rechts auf die Seitenzahl tippen |
| Menü oder Gliederung schließen | Esc | Außerhalb des Menüs tippen |

Die äußeren 20 % des Lesebereichs dienen zum Blättern. Links, Kontrollkästchen, Callouts und Medien haben Vorrang. Ein Tipp in die Mitte blendet die Leiste mit **Gliederung** und **Beenden** ein oder aus. Beim Start ist sie etwa vier Sekunden lang sichtbar.

Wenn der Text unten ausblendet, geht die Seite noch weiter. **Weiter** scrollt zuerst um etwa 85 % der sichtbaren Höhe. Erst am Seitenende wechselst du auf die nächste Seite. **Zurück** funktioniert entsprechend in Gegenrichtung.

Wenn du eine Schaltfläche mit der Tabulatortaste ausgewählt hast, aktiviert die Leertaste diese Schaltfläche. Zum Blättern kannst du weiterhin die Pfeiltasten verwenden.

## Ansichten, Zeitplan und Proben

Unter **Einstellungen → Stage Mode** wählst du die Startansicht und die Funktionen für diesen Vault. **Aa → Optionen für diese Sitzung** enthält die Schnellschalter. Die Auswahl der Schrift, des Farbschemas, des Abstands und des Seitenumbruchs bleibt wie bisher auf dem Gerät gespeichert.

- **Manuskript** zeigt die komplette Notiz.
- **Disposition** lässt Überschriften, Aufzählungen, betonte Absätze, aktive Bibel- und Regiehinweise sichtbar. Tippe auf **Details +**, um die übrigen Absätze wieder einzublenden.
- **Kurzfassung** verdichtet die übrigen Absätze auf fett oder mit `==…==` markierte Schlüsselwörter. Mit **+** und **−** kannst du den Originaltext ein- und ausblenden. Die Notiz bleibt unverändert.

### Beispiel für einen Vortrag

```markdown
---
duration: 5
stage:
  view: Disposition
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

Alle Callout-Typen bleiben in allen drei Ansichten sichtbar. Die optionale automatische Erkennung markiert ausgeschriebene deutsche Bibelstellen im Fließtext, etwa `Psalm 37:10, 11` oder `Lies Jesaja 41:10`. Links, Code und bestehende Callouts bleiben unberührt.

### Bibelstellen im Vortrag

```markdown
> [!bibel]
> ![[Psalm 77#11-12, 14]]

> [!lesen]
> ![[1. Mose 49#33-50:2]]
```

- **[!bibel]** zeigt eine blaue Karte mit Buchsymbol. In der Disposition öffnet **+** den eingeklappten Text.
- **[!lesen]** zeigt eine grüne Karte mit offenem Buch und „LIES“. Sie bleibt auch in der Disposition geöffnet. Vorhandene Titel wie `[!bibel] Lies Jesaja 41:10` gelten ebenfalls als Lesestellen.
- Ohne eigenen Titel übernimmt Stage Mode die Stellen aus den Einbettungen. Ein eigener Titel hat Vorrang.
- Tippe auf die Titelzeile für größere Schrift und eine sichtbare Uhr. Tippe erneut in die Leseansicht oder drücke Esc, um zur bisherigen Position zurückzukehren. Horizontales Wischen wechselt die Seite.
- Am unteren Rand erscheint die erste Lesestelle der nächsten Seite. Sie hat Vorrang vor „Nächste Zeile“. Beide Vorschauen lassen sich unabhängig schalten.

Stage Mode liest lokale Kapitelnotizen mit nummerierten Überschriften wie `###### 11`. Einzelverse, mehrere Einbettungen, Listen, Bereiche und Kapitelwechsel funktionieren ohne zusätzliches Plugin. Verwende den Dateinamen des Kapitels, bei Bedarf mit Ordnerpfad. Auch Kurzformen wie `![[1Mo 49:33-50:2]]` werden erkannt. Für Kapitelwechsel bleibt Stage Mode im Ordner des ersten Kapitels. Fehlt dort eine Kapiteldatei, zeigt die Karte einen Hinweis. Bei Büchern mit nur einem Kapitel funktioniert auch `![[Judas#3-4]]` mit der Notiz `Judas.md`.

Stage Mode lädt keine Bibeltexte herunter. Karten aus Bible Study Companion werden ohne doppelte Kopfzeilen und Links angezeigt. Für die helle und dunkle Darstellung sind keine CSS-Snippets nötig. Die frühere Option `bible` entfällt, die Kartengestaltung ist immer aktiv.

### Sync Engine pausieren

Unter **Einstellungen → Stage Mode → Sync Engine pausieren** kannst du den Abgleich während des Vortrags aussetzen. Die Option ist standardmäßig aus und nur in den Plugin-Einstellungen verfügbar. Sie gilt ausschließlich für das Community-Plugin `sync-engine`. Ein laufender Abgleich darf fertig werden. Stage Mode prüft alle zwei Sekunden auf Leerlauf, entlädt das Plugin für diese Sitzung und lädt es beim Beenden wieder, sofern es weiterhin aktiviert ist. Dabei können dessen Startregeln für den Abgleich greifen. Die Integration nutzt interne Schnittstellen von Obsidian und Sync Engine. Bei unbekanntem Status bleibt Sync Engine aktiv.

### Regie und Zeitplan

**Regiehinweise** erkennen `[Pause]`, `[Bild 1]`, `[Bild links]`, `[Bild rechts]`, `[Danke für das Bild]`, `[Umblättern]`, `[Interview]`, `[Loben]`, `[Video]`, `[Frage]`, `[Warten]`, `[Betonen]` und `[Blickkontakt]`. Sie lösen keine Wiedergabe aus. Automatische Umbrüche halten kurze Listen und alleinstehende Hinweise möglichst beim folgenden Inhalt. Die optionale Vorschau zeigt den Anfang der nächsten Seite.

**Zeitplanung** liest Minuten in Klammern am Ende von `##`-Überschriften. Bei Zeitangaben oder während einer Probe beginnt jeder Hauptpunkt auf einer eigenen Seite, auch in Auto und --- . Der erste Abschnitt umfasst auch die Einleitung davor. Die große Uhr gilt für den gesamten Vortrag. Die zweite Zeile zeigt die Zeit bis zum geplanten Abschnittsende. „Start +00:34“ bedeutet 34 Sekunden später begonnen, „Start −00:34“ entsprechend früher. Nach Überschreiten des Endpunkts erscheint ein Plus. Die Gliederung nennt die Budgets und bietet den Sprung zum nächsten Hauptpunkt. Liegen in Auto oder `---` mehrere Hauptpunkte auf einer Seite, nennt die Gliederung alle Titel. **Nächster Hauptpunkt** hebt die nächste Überschrift auf derselben Seite hervor. Blättern setzt die Gesamtzeit nie zurück.

**Aa → Probe starten** setzt den Timer zurück, springt zum Anfang und startet die Messung. Pausen über die Uhr zählen nicht. Beim Zurückblättern wird weitere Zeit dem jeweiligen Abschnitt zugerechnet. **Aa → Probe beenden** oder zweimal Esc öffnet die Tabelle mit Soll, Ist und Differenz. Über **Schließen** gelangst du zurück. Ohne aktivierte Speicherung verschwindet das Ergebnis beim Schließen. Mit Speicherung siehst du unter **Aa → Verlauf** die letzten drei Proben zum Vergleich, einschließlich Abschnittstiteln und Datum. Diese Daten liegen im lokalen Speicher unter Vaultname und Notizpfad. **Verlauf löschen** löscht die Einträge dieser Notiz nach Bestätigung. Abschalten der Speicherung gilt sofort, auch für eine laufende Probe. Bestehende Daten bleiben erhalten.

**Aa → Sperren** schützt standardmäßig Einstellungen, Links, Timer-Reset und Beenden. Zum Entsperren oben links auf das Schloss tippen. Hat die Sperre keinen Einfluss auf die Darstellung, findest du **Entsperren** im Aa-Menü. Blättern, Gliederung und Start/Pause bleiben verfügbar.

### Einstellungen pro Notiz

Unter `stage:` im YAML-Kopf kannst du die folgenden Werte einzeln überschreiben. Fehlende oder ungültige Optionen stammen aus den Plugin-Einstellungen. Die Verlaufsspeicherung ist aus Datenschutzgründen ausschließlich dort einstellbar. Bei Wiederaufnahme innerhalb von fünf Minuten bleiben Position und Timer auch nach Änderungen der Plugin-Einstellungen erhalten. Sitzungsoptionen gelten weiter, solange der jeweilige Wert aus Vault und Notiz gleich bleibt.

| Schlüssel | Bedeutung |
| --- | --- |
| `view` | Manuskript, Disposition oder Kurzfassung |
| `plan`, `outline` | Zeitplanung und erweiterte Gliederung |
| `clock`, `progress`, `preview` | Uhr, Fortschritt, nächste Zeile |
| `warning` | Vorwarnzeit in Sekunden, 0 schaltet sie ab |
| `bibleZoom`, `biblePreview` | Leseansicht und Ankündigung der nächsten Lesestelle (beide standardmäßig an) |
| `autoBible`, `cues`, `highlight` | Automatische Erkennung im Fließtext, Regie, farbige Kernaussagen |
| `smart`, `practice`, `awake` | Umbrüche, Probenfunktion, Bildschirm wach halten |
| `lock` | Gesperrt starten |
| `appearance`, `links`, `reset`, `exit` | Schutz der jeweiligen Funktion bei aktiver Sperre |

Alle Schalter verwenden `true` oder `false`. Während einer Probe bleibt die Uhr sichtbar. Die Funktion zum Wachhalten benötigt Unterstützung durch das Gerät.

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

Unter **Aa → Seitenumbruch** wählst du den Standard für dein Gerät. Mit der Eigenschaft `breaks` legst du ihn für eine einzelne Notiz fest.

| Menü | Wert für `breaks` | Wann beginnt eine neue Seite? |
| --- | --- | --- |
| Hybrid | `hybrid` | Bei einer Überschrift der Ebene 2 (`##`) und wenn der Platz ausgeht. Das ist die Voreinstellung. |
| H2 | `h2` | Bei einer Überschrift der Ebene 2. Lange Abschnitte bleiben scrollbar. |
| Auto | `auto` | Sobald der nächste Inhalt nicht mehr auf die Seite passt. |
| `---` | `hr` | Bei einer eigenen Zeile mit drei Bindestrichen. Lange Abschnitte bleiben scrollbar. |

Mit `<!-- page -->` erzwingst du in jedem Modus einen Seitenwechsel. In **Hybrid** und **H2** bleibt ein einzelner Titel (`#`) mit der direkt folgenden Abschnittsüberschrift (`##`) zusammen.

Bei einem gültigen `breaks`-Wert gilt eine Änderung im Menü nur bis zum Schließen. Beim nächsten Öffnen gilt wieder der Wert aus der Notiz. Der Gerätestandard bleibt erhalten.

### Timer und Wiederaufnahme

- Ohne `duration` gilt bei vollständigem Zeitplan die Summe der Abschnitte, sonst zählt die Uhr aufwärts. Mit `duration: 0` zählt sie immer aufwärts. Positive Werte geben die Vortragsdauer in Minuten an.
- Standardmäßig warnt der Countdown bei zwei Minuten Restzeit. Auf dem gelben Hintergrund erscheint die Warnung in dunklem Orange. Ab null wird er rot und zeigt die überzogene Zeit mit Minuszeichen an.
- Halte die Uhr **0,8 Sekunden** gedrückt, um sie zu stoppen und auf den Ausgangswert zurückzusetzen.
- Öffnest du dieselbe Notiz innerhalb von **fünf Minuten** erneut in Stage Mode, kehrst du zur letzten Leseposition zurück. Eine laufende Uhr läuft weiter, eine pausierte bleibt stehen. Die Unterbrechung zählt nicht mit.
- Position und Timer bleiben nur im Arbeitsspeicher. Ein Neustart von Obsidian oder das Neuladen des Plugins löscht sie.

## Installation und Entwicklung

Stage Mode benötigt Obsidian ab Version 1.4.0. Kopiere `manifest.json`, `main.js` und `styles.css` in den Ordner `.obsidian/plugins/stage-mode/` deines Vaults. Aktiviere **Stage Mode** anschließend in Obsidian unter **Community-Plugins**. Nach einem Update lade das Plugin neu.

### Installation auf weiteren Geräten

Mit `npm run package` erstellst du das Archiv `releases/stage-mode-1.5.2.zip`. Es enthält den vollständigen Plugin-Ordner. Nach erfolgreicher Erstellung werden ältere Stage-Mode-Pakete direkt unter `releases/` gelöscht. Vault-Sicherungen bleiben erhalten. Entpacke ihn unter `.obsidian/plugins/`. Bei iPhone und iPad kannst du die drei Dateien vom Desktop über eine bereits eingerichtete Synchronisierung übertragen, sofern diese auch Community-Plugins synchronisiert. Anschließend auf dem Zielgerät aktivieren oder neu laden. Vorhandene `data.json` mit den Einstellungen erhalten. Build und Deployment laufen auf einem Desktop.

### Build und Aktualisierung

Verwende Node.js 22 oder neuer und npm. Einmalig im Projektordner `npm ci` ausführen. Für automatisches Neuladen muss Obsidian mit dem Ziel-Vault laufen und die Obsidian-CLI verfügbar sein.

| Befehl | Wirkung |
| --- | --- |
| `npm test` | Typprüfung und Tests zu Seiten und Zeitplanung |
| `npm run verify` | Alle Tests einschließlich Deployment und Browsern ausführen und erst danach das ZIP erstellen |
| `npm run build` | Nur main.js erzeugen |
| `npm run package` | Prüfen, bauen und portables ZIP unter releases erzeugen |
| `npm run deploy` | Prüfen, bauen, sichern, installieren. Standardmäßig manuell neu laden |
| `npm run update` | Zusätzlich über die CLI neu laden |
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

Unter Windows sind Pfade wie `C:/Users/Name/Documents/Notes` möglich. Der Name muss mit dem CLI-Vault übereinstimmen. Das Ziel braucht ein bestehendes `.obsidian`-Verzeichnis. Die Schalter steuern Typprüfung, Tests, ZIP-Sicherung und Neuladen. Ein explizites `reload` gilt auch für deploy und rollback. Bei manueller Installation ohne CLI `reload: false` in JSON als `"reload": false` setzen. Der Watcher benötigt zur Erkennung einer laufenden Präsentation immer die CLI. Er wartet während eines Vortrags, ein manuelles Update mit Neuladen bricht in diesem Fall ab. Nach einem Neuladen geht die kurzfristige Wiederaufnahme verloren.

Sicherungen stehen unter `releases/<Vault-Kennung>/` mit Zeitstempel und Versionsnummer. Ein Rollback sichert bei eingeschalteter Sicherung auch den vorherigen Stand. Identische Pakete erzeugen keine weitere Sicherung. Bei einer unvollständigen Installation bricht das Skript ab, damit du die vorhandenen Dateien prüfen kannst. Es betrifft nur die drei installierten Dateien, nicht Quellcode, Einstellungen oder Notizen. Vor einem Rollback den Watcher beenden.

Weitere Prüfungen: `npm run test:deploy` verwendet temporäre Vaults. Für `npm run test:ui` vorher `npx playwright install webkit chromium` ausführen. Auf dem Mac kann bei fehlendem Playwright-Chromium auch das installierte Google Chrome verwendet werden. Die UI-Tests verwenden die Plugin-Logik mit einer nachgebildeten Obsidian-Umgebung. GitHub Actions führt `npm run verify` bei Pull Requests und Änderungen auf `main` aus. Der Workflow installiert nichts im eigenen Vault und veröffentlicht keine Pakete.
