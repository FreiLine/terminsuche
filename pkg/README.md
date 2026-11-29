# Terminsuche für Joomla

Terminabstimmungen, Umfragen und Eintragungslisten für Joomla – **ohne Konto,
ohne Cookies, ohne Tracking** und mit **Zero-Knowledge-Verschlüsselung**: Der
Server speichert ausschliesslich verschlüsselte Datenblöcke und kann die
Inhalte selbst nicht lesen. Der Schlüssel steht im URL-Fragment hinter dem
`#`-Zeichen und wird nie an den Server übertragen.

Die Erweiterung ist die Joomla-Fassung der Anwendung, die unter
[terminsuche.ch](https://terminsuche.ch) läuft.

## Funktionen

**Terminsuche** (Terminumfragen)

* Terminvorschläge im Schweizer Datumsformat, mit optionalen und mehrfachen Uhrzeiten
* Freitext-Abstimmungen: Ja/Nein/Vielleicht oder freie Eingabe (pro Option auf Zahlen begrenzbar, inkl. Dezimalzahlen)
* Eintragungslisten in vier Formaten (`dateText`, `textDate`, `textOnly`, `rsvp`)
* Optionale Beschreibung, Ort, Veranstaltungsbeginn und -ende, Bemerkungsfeld, verbindliche Ja/Nein-Antwort
* Teilnehmer- und Adminansicht, Filter, Summenanzeige mit Hervorhebung der besten Option
* Einzelne Stimmen bearbeiten oder löschen, Umfrage schliessen oder löschen
* Excel-Export (SpreadsheetML/`.xls`), vollständig im Browser erzeugt
* Automatische Löschung nach wählbarer Aufbewahrungsdauer

**Umfragen** (Formulare)

* Frei aufgebaute Umfragen und Formulare mit mehreren Fragetypen
* Auswertung über den Admin-Link, Antworten einzeln löschbar
* Optionales Konto zum Wiederfinden eigener Umfragen – die E-Mail-Adresse wird
  dabei nie im Klartext gespeichert, sondern nur als HMAC

**Beide Oberflächen** sind vollständig auf Deutsch und Schweizerdeutsch
gepflegt, responsiv, und laden keine externen Skripte, Schriften oder CDNs.

## Anforderungen

* Joomla 5 oder 6
* PHP 8.1 oder neuer
* MySQL/MariaDB (Tabellen der Komponente, Präfix `#__terminsuche_*`)

## Installation

1. `pkg_terminsuche-2.0.0.zip` im Joomla-Backend über *System → Installieren →
   Erweiterungen* hochladen. Das Paket installiert die Komponente
   `com_terminsuche` und das System-Plugin `plg_system_terminsuche` und
   aktiviert das Plugin im Modus «Nur messen».
2. Unter *Menüs* je einen Menüeintrag vom Typ **Terminsuche** bzw. **Umfragen**
   anlegen. Über den Parameter «Einstiegsansicht» wird gesteuert, ob die Seite
   mit der Startseite, direkt mit dem Erstellen-Formular oder (bei Umfragen)
   mit der Kontoansicht startet.
3. Optional in den Komponenten-Optionen Farben, Schrift und die Ziele der
   Fusszeilen-Links («Impressum», «Datenschutz») setzen.

## Konfiguration

Die Optionen der Komponente (*Komponenten → Terminsuche → Optionen*):

| Bereich | Einstellung |
| --- | --- |
| Allgemein | Neue Umfragen zulassen, Obergrenzen, Verzeichnisse für Altdaten |
| Konto mit E-Mail | Versand der Schlüssel-Mail und Quelle der Zugangsdaten |
| Design | Akzent- und Textfarben, Flächen, Linien, Schriftart |
| Seiten | Eigenständige Seite, Ziele der Fusszeilen-Links |

Alle sichtbaren Texte der beiden Oberflächen liegen als Sprachstrings vor
(`COM_TERMINSUCHE_T_*` für die Terminsuche, `COM_TERMINSUCHE_F_*` für die
Umfragen, jeweils `_DE_` und `_CH_`). Anpassungen gehören in
*System → Sprachen → Overrides* (Bereich «Site»), nicht in die Sprachdateien
der Erweiterung – sonst gehen sie beim nächsten Update verloren.

Das System-Plugin sorgt dafür, dass Besucherinnen und Besucher ohne Anmeldung
keine Cookies erhalten, hält alte Links lesbar (`/?p=…`, `/?s=…`, `/u/…`) und
sendet auf den beiden Oberflächen Sicherheits-Header (CSP, Referrer-Policy,
Clickjacking- und MIME-Schutz, Cache-Control).

## Verschlüsselung und Links

* AES-256-GCM, pro Umfrage und pro Antwort ein zufälliger 32-Byte-Schlüssel und
  ein 12-Byte-IV, Base64url ohne Padding, Web-Crypto-API des Browsers
* Teilnehmerlink: `https://<domain>/?p=<POLL_ID>#<AES_KEY>`
* Admin-Link: `https://<domain>/?p=<POLL_ID>#<AES_KEY>.<ADMIN_TOKEN>`
* Umfragen: `https://<domain>/?s=<FORM_ID>` bzw. `/u/<FORM_ID>`
* Der Admin-Token wird serverseitig nur als SHA-256-Hash abgelegt und mit
  `hash_equals()` geprüft
* **Links sind Zugangsberechtigungen.** Wer den vollständigen Link besitzt, hat
  Zugriff. Geht der Link verloren, sind die Daten nicht wiederherstellbar –
  auch nicht durch die Betreiberin der Website.

## API

Alle Aufrufe gehen über einen Endpunkt der Komponente:

```
index.php?option=com_terminsuche&task=api.termin&format=raw&action=<action>
index.php?option=com_terminsuche&task=api.form&format=raw&action=<action>
```

* Terminsuche: `create`, `get`, `vote`, `update_vote`, `delete_vote`, `close`, `delete`
* Umfragen: `create`, `get`, `respond`, `results`, `close`, `delete_response`, `delete`
  sowie die Kontoaktionen `acc_*`

Feldnamen, Aktionsnamen und Grenzwerte gelten als Vertrag und werden nur
additiv erweitert.

## Kompatibilität

Neue Umfragen nutzen das jeweils neueste Schema; **bestehende Umfragen und
Antworten müssen ohne Ausnahme weiterhin funktionieren**. Weil der Server die
Inhalte nicht entschlüsseln kann, findet jede fachliche Migration im Browser
statt – in der Normalisierungsschicht (`normalizePollPayload`,
`normalizeVotePayload`). Stellen, die aus Kompatibilitätsgründen so aussehen,
wie sie aussehen, sind im Code mit `BACKWARD COMPATIBILITY` bzw.
`LEGACY NORMALIZATION` gekennzeichnet.

Daten aus einer früheren, dateibasierten Installation werden beim ersten
Aufruf eines alten Links automatisch übernommen (*lazy import*); die
Quelldateien werden dabei nur umbenannt, nie gelöscht. Die Verzeichnisse dafür
stehen in den Komponenten-Optionen.

Beim Deinstallieren der Komponente werden **keine** Datenbanktabellen
entfernt – gespeicherte Umfragen bleiben erhalten.

Eingebundene Drittbibliotheken (MIT, für die 2FA): lbuchs/WebAuthn und RobThree/TwoFactorAuth –
siehe `com/admin/lib/THIRD-PARTY.md`.

## Lizenz

GNU Affero General Public License, Version 3 oder später (AGPL-3.0-or-later) – siehe [LICENSE.txt](LICENSE.txt).
