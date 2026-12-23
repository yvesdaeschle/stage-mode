# Stage Mode

- Nach jedem abgeschlossenen Fix oder zusammengehörigen Fixpaket eine neue Patch-Version erstellen. Bei größeren Änderungen die passende Minor- oder Major-Version wählen.
- Version in manifest.json, package.json und package-lock.json synchron halten. Den Paketnamen in README.md aktualisieren.
- Vor dem Abschluss `npm run verify` ausführen. Das Paketieren entfernt ältere versionierte Stage-Mode-ZIPs direkt unter releases/. Vault-Sicherungen und andere Archive erhalten.
