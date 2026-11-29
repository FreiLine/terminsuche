-- Lizenz-Journal (seit 2.41.0): lückenlose Chronik zu Bestellung, Zahlung, Sperre und Schlüssel-Neuausstellung.
-- Nur anfügen, nie ändern oder löschen (Aufbewahrung 10 Jahre). Enthält nie den Lizenzschlüssel und nie Umfrageinhalte.
CREATE TABLE IF NOT EXISTS `#__terminsuche_events` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `license_seq` bigint unsigned NOT NULL,
  `order_seq` bigint unsigned NOT NULL DEFAULT 0,
  `type` varchar(20) NOT NULL,
  `actor` varchar(100) NOT NULL DEFAULT '',
  `detail` text NOT NULL,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`seq`),
  KEY `idx_license` (`license_seq`, `seq`),
  KEY `idx_order` (`order_seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
