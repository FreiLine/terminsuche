-- Widerruf (seit 2.136.0): Register der 14-Tage-Widerrufe (vertragliches Widerrufsrecht gemäss AGB; 1x pro E-Mail-Adresse bzw. Zahlungsmittel).
-- Enthält KEINE Klartext-Adressen und KEINE Zahlungsdaten: nur gesalzene Hashes (HMAC) der normalisierten E-Mail-Adresse und eines von Payrexx gemeldeten
-- Kartenmerkmals (leer, wenn Payrexx keines meldet, z. B. TWINT), dazu Bestellnummer, Betrag und Zahlungs-Referenz. Keine Verknüpfung zu Umfragen oder Konten.
-- Additiv: bestehende Tabellen bleiben unverändert; fehlt diese Tabelle (Update nicht ausgeführt), ist der Widerruf-Knopf nicht verfügbar.
CREATE TABLE IF NOT EXISTS `#__terminsuche_withdrawals` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `license_seq` bigint unsigned NOT NULL,
  `order_seq` bigint unsigned NOT NULL,
  `order_number` varchar(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `email_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `pay_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `status` varchar(12) CHARACTER SET ascii NOT NULL DEFAULT 'review',
  `reason` varchar(30) CHARACTER SET ascii NOT NULL DEFAULT '',
  `amount` int unsigned NOT NULL DEFAULT 0,
  `tx_ref` varchar(100) CHARACTER SET ascii NOT NULL DEFAULT '',
  `refund_ref` varchar(100) CHARACTER SET ascii NOT NULL DEFAULT '',
  `note` varchar(255) NOT NULL DEFAULT '',
  `lang` varchar(2) NOT NULL DEFAULT 'de',
  `created_at` int unsigned NOT NULL,
  `decided_at` int unsigned NOT NULL DEFAULT 0,
  `decided_by` varchar(100) NOT NULL DEFAULT '',
  PRIMARY KEY (`seq`),
  UNIQUE KEY `idx_order` (`order_seq`),
  KEY `idx_email` (`email_hash`),
  KEY `idx_pay` (`pay_hash`),
  KEY `idx_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
