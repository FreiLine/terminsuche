-- Team-Bereich (seit 2.33.0): gemeinsamer, im Browser verschlüsselter Tresor pro Team-Lizenz.
-- Enthält nur den verschlüsselten Block, den Hash des Zugriffstokens und die Lizenz-Verknüpfung; keine Umfragedaten.
CREATE TABLE IF NOT EXISTS `#__terminsuche_teams` (
  `id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `license_seq` bigint unsigned NOT NULL,
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vault` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `rev` int unsigned NOT NULL DEFAULT 1,
  `created_at` int unsigned NOT NULL,
  `updated_at` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_license` (`license_seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
