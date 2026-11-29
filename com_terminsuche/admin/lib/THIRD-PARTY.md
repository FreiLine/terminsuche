# Drittcode (Open Source)

Für die Zwei-Faktor-Authentifizierung (ab 2.54.0) nutzt terminsuche.ch ausschliesslich
etablierte, quelloffene Bibliotheken unter MIT-Lizenz. Sie liegen unverändert im
Quelltext vor (kein Composer, kein Build) und werden nur durch `Core/Mfa.php` geladen.

| Bibliothek | Zweck | Lizenz | Quelle |
|---|---|---|---|
| lbuchs/WebAuthn (Lukas Buchs; CBOR/ByteBuffer-Teil: Thomas Bleeker) | Passkeys / Sicherheitsschlüssel (WebAuthn): Registrierung und Anmeldung serverseitig prüfen | MIT | https://github.com/lbuchs/WebAuthn |
| RobThree/TwoFactorAuth 3.0.3 | TOTP (RFC 6238) für Authenticator-Apps | MIT | https://github.com/RobThree/TwoFactorAuth |

Verzeichnisse: `lbuchs-webauthn/` und `robthree-twofactorauth/` (jeweils mit der originalen LICENSE-Datei).

## Anpassungen

- Es wurden nur die Quelldateien (`src/` bzw. `lib/`) übernommen; Tests, Beispiele, Composer-Dateien und
  der Anbieter für QR-Codes über externe Dienste wurden weggelassen (keine externen Aufrufe).
- Der QR-Code wird mit dem eigenen, lokalen `QrCode` als SVG erzeugt (`Core/MfaQrProvider.php`).
- Der Quellcode der Bibliotheken ist nicht verändert.

## Aufruf in terminsuche.ch

- WebAuthn: Attestation-Formate alle, `useBase64UrlEncoding = true`, `failIfRootMismatch = false`
  (kein Hersteller-Zertifikatszwang; es wird nur der öffentliche Schlüssel gespeichert).
- TOTP: 6 Stellen, 30 Sekunden, SHA-1, Toleranz ±1 Zeitfenster; ein Zeitfenster ist nur einmal verwendbar.

Die eigene Logik (Sitzungstoken, Wiederherstellungscodes, Sperrstufen, Org-Pflicht) liegt in `Core/Mfa.php`
und `Core/FormApi.php`.
