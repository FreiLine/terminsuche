-- 2.128.0 (Lizenz): Verwaltungscode. Additiv; bestehende Lizenzen, Bestellungen, Team-Bereiche und Organisationen bleiben unverändert.
-- admin_hash: SHA-256 des Verwaltungscodes (zweiter Geheimwert neben dem Lizenzschlüssel, nur für den Käufer). Der Code selbst wird nie gespeichert.
-- Leer = Lizenz von vor 2.128.0 ohne Code: Verwaltungsaktionen sind gesperrt, bis der Code an die Rechnungsadresse gesendet wurde.
ALTER TABLE `#__terminsuche_licenses` ADD COLUMN `admin_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '';
