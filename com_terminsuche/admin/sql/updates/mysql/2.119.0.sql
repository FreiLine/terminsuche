-- 2.119.0 (automatische Belastung über Payrexx, Tokenisierung). Additiv; bestehende Lizenzen und Bestellungen bleiben unverändert.
-- pay_token: Payrexx-Nummer der autorisierten Transaktion (Tokenisierung). Keine Kartendaten – diese liegen nur bei Payrexx. Leer = kein Zahlungsmittel hinterlegt.
-- tries/next_try: Belastungsversuche einer Verlängerungsrechnung und Zeitpunkt des nächsten Versuchs (0 = keiner geplant).
-- charge_lock/charge_ref: Sperre gegen doppelte Belastung bzw. Payrexx-Nummer einer noch nicht abgeschlossenen Belastung.
ALTER TABLE `#__terminsuche_licenses` ADD COLUMN `pay_token` varchar(20) CHARACTER SET ascii NOT NULL DEFAULT '', ADD COLUMN `pay_token_at` int unsigned NOT NULL DEFAULT 0;
ALTER TABLE `#__terminsuche_orders` ADD COLUMN `tries` int unsigned NOT NULL DEFAULT 0, ADD COLUMN `next_try` int unsigned NOT NULL DEFAULT 0, ADD COLUMN `charge_lock` int unsigned NOT NULL DEFAULT 0, ADD COLUMN `charge_ref` varchar(30) CHARACTER SET ascii NOT NULL DEFAULT '';
