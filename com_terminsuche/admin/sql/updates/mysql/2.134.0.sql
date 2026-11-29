-- 2.134.0 (Passkeys): Organisation kann die Anmeldung ohne Passwort mit Passkey verbieten (1 = verboten, 0 = erlaubt = bisheriges Verhalten). Additiv; bestehende Organisationen bleiben unverändert.
ALTER TABLE `#__terminsuche_orgs` ADD COLUMN `pk_denied` tinyint unsigned NOT NULL DEFAULT 0;
