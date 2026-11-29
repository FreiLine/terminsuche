-- Dateianhang (seit 2.37.0): ein im Browser verschlüsselter Anhang pro Terminumfrage (Premium). Der Server sieht nur Chiffretext.
CREATE TABLE IF NOT EXISTS `#__terminsuche_attachments` (
  `poll_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `size` int unsigned NOT NULL DEFAULT 0,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`poll_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
