# Stage Mode

- Nach jedem abgeschlossenen Fix oder zusammengehörigen Fixpaket eine neue Patch-Version erstellen. Bei größeren Änderungen die passende Minor- oder Major-Version wählen.
- Version nur in `manifest.json` pflegen — mit `npm run bump -- patch` (oder `minor`, `major`, `x.y.z`). `versions.json` nur aktualisieren, wenn sich `minAppVersion` ändert. `package.json` und `package-lock.json` bleiben auf `0.0.0`; README und Workflows nennen keine feste Version. Ein Push auf `main` veröffentlicht neue Manifest-Versionen automatisch als GitHub-Release mit exaktem Versions-Tag ohne `v`-Präfix (gemäß Obsidian-Community-Plugin-Richtlinie) und erhält ältere Releases für den `versions.json`-Fallback.
- Vor dem Abschluss `npm run verify` ausführen (inkl. `npm run lint` mit `eslint-plugin-obsidianmd`). Das Paketieren entfernt ältere versionierte Stage-Mode-ZIPs direkt unter releases/. Vault-Sicherungen und andere Archive erhalten.
