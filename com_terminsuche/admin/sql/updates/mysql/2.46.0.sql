-- 2.46.0: Organisation (Plan «Organisation»): Teams mit eigenen verschlüsselten Tresoren, Mitglieder, Einladungen.
-- Der Server speichert nur verschlüsselte Blöcke, zufällige IDs, den Konto-Schlüssel (HMAC) und pro Mitglied verpackte Team-Schlüssel.
CREATE TABLE IF NOT EXISTS `#__terminsuche_orgs` (
  `id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `license_seq` bigint unsigned NOT NULL,
  `admin_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vault` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `rev` int unsigned NOT NULL DEFAULT 1,
  `created_at` int unsigned NOT NULL,
  `updated_at` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_license` (`license_seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_org_members` (
  `id` char(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `org_id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `account_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `role` varchar(10) CHARACTER SET ascii NOT NULL DEFAULT 'member',
  `status` varchar(10) CHARACTER SET ascii NOT NULL DEFAULT 'invited',
  `pub` varchar(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `invite_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `invite_exp` int unsigned NOT NULL DEFAULT 0,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_org` (`org_id`),
  KEY `idx_account` (`account_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_org_teams` (
  `id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `org_id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vault` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `rev` int unsigned NOT NULL DEFAULT 1,
  `created_at` int unsigned NOT NULL,
  `updated_at` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_org` (`org_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_org_team_members` (
  `team_id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `member_id` char(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `wrapped` varchar(400) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (`team_id`, `member_id`),
  KEY `idx_member` (`member_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
