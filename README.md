# terminsuche

Quellcode von [terminsuche.ch](https://terminsuche.ch): Terminumfragen, Abstimmungen,
Umfragen und Eintragungslisten als Joomla-Erweiterung, mit **Zero-Knowledge-Verschlüsselung**.

Inhalte werden im Browser mit AES-256-GCM verschlüsselt. Der Schlüssel steht nur im
URL-Fragment hinter dem `#` und wird nie an den Server übertragen. Der Server speichert
ausschliesslich verschlüsselte Datenblöcke und kann sie nicht lesen. Keine Cookies für
Besucher, kein Tracking, keine externen Skripte, Schriften oder CDNs.

Dieses Repository ist veröffentlicht, damit dieses Versprechen **nachprüfbar** ist.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `pkg/` | Paket-Manifest, Installationsskript, Änderungsprotokoll, Beschreibung der Erweiterung |
| `com_terminsuche/` | Joomla-Komponente (`admin/`, `site/`, `media/`) |
| `com_terminsuche/media/js`, `…/css` | Code, der im Browser läuft – hier passiert die Verschlüsselung |
| `plg_system_terminsuche/` | System-Plugin (Cookie-Wächter, Sicherheits-Header, alte Adressen) |
| `tools/` | Hilfsskripte (Paket bauen, Prüfsummen) |

Ausführliche Beschreibung, Anforderungen und Konfiguration: [`pkg/README.md`](pkg/README.md).

## Paket bauen

```sh
tools/build.sh
```

Erzeugt `dist/pkg_terminsuche_<Version>.zip` (installierbar über *System → Installieren →
Erweiterungen*) und `dist/SHA256SUMS-<Version>.txt`. Kein Build-Schritt, kein Composer, kein npm:
Die Dateien im Repository sind genau die Dateien, die ausgeliefert werden.

## Prüfen, ob terminsuche.ch diesen Code ausliefert

Zu jedem Release werden die SHA-256-Prüfsummen der ausgelieferten JS- und CSS-Dateien
veröffentlicht (`SHA256SUMS-<Version>.txt` im Release). Die Versionsnummer ist auf
terminsuche.ch sichtbar und entspricht dem Git-Tag `v<Version>`.

```sh
curl -s https://terminsuche.ch/media/com_terminsuche/js/termin.js | sha256sum
```

Die Ausgabe muss mit der Zeile für `js/termin.js` in der Prüfsummen-Datei übereinstimmen.
Die Prüfsummen geben nichts preis: Die Dateien sind ohnehin öffentlich, und die Schlüssel der
Umfragen kommen in keiner Datei vor.

## Lizenz

Copyright (C) 2026 FreiLine GmbH, Ehrendingen.

Dieses Programm ist freie Software unter der **GNU Affero General Public License, Version 3
oder (nach Wahl) jeder späteren Version** (`AGPL-3.0-or-later`), siehe [`LICENSE`](LICENSE).

Wer eine veränderte Fassung als Webdienst betreibt, muss den Nutzerinnen und Nutzern den
Quellcode dieser Fassung zugänglich machen (AGPL, Abschnitt 13).

### Drittcode

| Teil | Lizenz |
| --- | --- |
| `com_terminsuche/admin/lib/lbuchs-webauthn` | MIT, siehe `LICENSE` im Ordner |
| `com_terminsuche/admin/lib/robthree-twofactorauth` | MIT, siehe `LICENSE` im Ordner |
| `com_terminsuche/media/fonts` | SIL Open Font License 1.1, siehe `HERKUNFT.txt` und `OFL-*.txt` |

### Name und Marke

Die Lizenz gilt für den Code, nicht für den Namen. «terminsuche» und «terminsuche.ch» sowie
Logo und Erscheinungsbild dürfen für eigene Fassungen nicht verwendet werden. Wer den Code
selbst betreibt, wählt bitte einen eigenen Namen.

## Sicherheit

Sicherheitslücken bitte vertraulich melden, siehe [`SECURITY.md`](SECURITY.md).

## Beiträge

Beiträge sind derzeit nur nach vorheriger Absprache möglich (https://terminsuche.ch/feedback).
