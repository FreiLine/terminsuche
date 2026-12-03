-- terminsuche – Tabellen. IDs sind Base64url und unterscheiden Gross/Klein → utf8mb4_bin.
CREATE TABLE IF NOT EXISTS `#__terminsuche_polls` (
  `id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext NOT NULL,
  `admin_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `closed` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` int unsigned NOT NULL,
  `expires_at` int unsigned NOT NULL,
  `votes_count` int unsigned NOT NULL DEFAULT 0,
  `source` varchar(10) NOT NULL DEFAULT 'new',
  `max_votes` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_poll_votes` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `poll_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vote_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext NOT NULL,
  `ts` int unsigned NOT NULL DEFAULT 0,
  `updated_at` int unsigned DEFAULT NULL,
  PRIMARY KEY (`seq`),
  UNIQUE KEY `idx_vote` (`poll_id`, `vote_id`),
  KEY `idx_poll` (`poll_id`, `seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seit 2.125.0: «Option darf nur 1x gewählt werden». Anonyme Platz-Kennungen (HMAC im Browser aus dem Umfrage-Schlüssel und der Option;
-- der Server erfährt nicht, welche Option gemeint ist). Der Primärschlüssel verhindert Doppelbelegungen auch bei gleichzeitigem Eintragen.
CREATE TABLE IF NOT EXISTS `#__terminsuche_poll_slots` (
  `poll_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `slot` char(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vote_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (`poll_id`, `slot`),
  KEY `idx_vote` (`poll_id`, `vote_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_forms` (
  `id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext NOT NULL,
  `admin_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `closed` tinyint(1) NOT NULL DEFAULT 0,
  `responses_count` int unsigned NOT NULL DEFAULT 0,
  `created_at` int unsigned NOT NULL,
  `expires_at` int unsigned NOT NULL,
  `source` varchar(10) NOT NULL DEFAULT 'new',
  PRIMARY KEY (`id`),
  KEY `idx_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_form_responses` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `form_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `response_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext NOT NULL,
  `day` char(10) NOT NULL,
  PRIMARY KEY (`seq`),
  UNIQUE KEY `idx_response` (`form_id`, `response_id`),
  KEY `idx_form` (`form_id`, `seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_accounts` (
  `account_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext NOT NULL,
  `last_seen` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`account_key`),
  KEY `idx_seen` (`last_seen`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_meta` (
  `k` varchar(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `v` text NOT NULL,
  PRIMARY KEY (`k`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_ratelimit` (
  `bucket` varchar(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `client` varchar(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `cnt` int unsigned NOT NULL DEFAULT 0,
  `reset_at` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`bucket`, `client`),
  KEY `idx_reset` (`reset_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Premium (seit 2.24.0): Lizenzen und Bestellungen. Enthält nur Lizenz- und Rechnungsdaten,
-- nie Umfrageinhalte; keine Verknüpfung zu Umfragen oder Konten.
CREATE TABLE IF NOT EXISTS `#__terminsuche_licenses` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `key_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `admin_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `plan` varchar(10) NOT NULL,
  `seats` int unsigned NOT NULL DEFAULT 1,
  `period` varchar(6) NOT NULL DEFAULT 'year',
  `next_period` varchar(6) NOT NULL DEFAULT '',
  `pay_token` varchar(20) CHARACTER SET ascii NOT NULL DEFAULT '',
  `pay_token_at` int unsigned NOT NULL DEFAULT 0,
  `status` varchar(10) NOT NULL DEFAULT 'pending',
  `valid_until` int unsigned NOT NULL DEFAULT 0,
  `auto_renew` tinyint(1) NOT NULL DEFAULT 1,
  `email` varchar(190) NOT NULL DEFAULT '',
  `lang` varchar(2) NOT NULL DEFAULT 'de',
  `billing` text NOT NULL,
  `created_at` int unsigned NOT NULL,
  `updated_at` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`seq`),
  UNIQUE KEY `idx_key` (`key_hash`),
  KEY `idx_valid` (`valid_until`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `#__terminsuche_orders` (
  `seq` bigint unsigned NOT NULL AUTO_INCREMENT,
  `number` varchar(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `license_seq` bigint unsigned NOT NULL,
  `type` varchar(8) NOT NULL DEFAULT 'new',
  `plan` varchar(10) NOT NULL,
  `seats` int unsigned NOT NULL DEFAULT 1,
  `period` varchar(6) NOT NULL DEFAULT 'year',
  `amount` int unsigned NOT NULL,
  `vat_rate` varchar(8) NOT NULL DEFAULT '0',
  `period_from` int unsigned NOT NULL DEFAULT 0,
  `period_to` int unsigned NOT NULL DEFAULT 0,
  `billing` text NOT NULL,
  `lang` varchar(2) NOT NULL DEFAULT 'de',
  `status` varchar(10) NOT NULL DEFAULT 'open',
  `token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `ref_type` varchar(4) NOT NULL DEFAULT 'NON',
  `reference` varchar(27) NOT NULL DEFAULT '',
  `provider` varchar(20) NOT NULL DEFAULT 'invoice',
  `provider_ref` varchar(100) NOT NULL DEFAULT '',
  `created_at` int unsigned NOT NULL,
  `due_at` int unsigned NOT NULL,
  `paid_at` int unsigned NOT NULL DEFAULT 0,
  `mail_sent` tinyint(1) NOT NULL DEFAULT 0,
  `tries` int unsigned NOT NULL DEFAULT 0,
  `next_try` int unsigned NOT NULL DEFAULT 0,
  `charge_lock` int unsigned NOT NULL DEFAULT 0,
  `charge_ref` varchar(30) CHARACTER SET ascii NOT NULL DEFAULT '',
  PRIMARY KEY (`seq`),
  UNIQUE KEY `idx_number` (`number`),
  KEY `idx_license` (`license_seq`),
  KEY `idx_status` (`status`, `due_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

-- Dateianhang (seit 2.37.0): ein im Browser verschlüsselter Anhang pro Terminumfrage (Premium). Der Server sieht nur Chiffretext.
CREATE TABLE IF NOT EXISTS `#__terminsuche_attachments` (
  `poll_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `data` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `size` int unsigned NOT NULL DEFAULT 0,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`poll_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

-- Organisation (seit 2.46.0)
CREATE TABLE IF NOT EXISTS `#__terminsuche_orgs` (
  `id` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `license_seq` bigint unsigned NOT NULL,
  `admin_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vault` mediumtext CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `rev` int unsigned NOT NULL DEFAULT 1,
  `created_at` int unsigned NOT NULL,
  `updated_at` int unsigned NOT NULL DEFAULT 0,
  `mfa_required` tinyint unsigned NOT NULL DEFAULT 0,
  `pk_denied` tinyint unsigned NOT NULL DEFAULT 0,
  `join_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `join_info` varchar(2000) CHARACTER SET ascii NOT NULL DEFAULT '',
  `join_mail` varchar(254) NOT NULL DEFAULT '',
  `join_freq` varchar(4) CHARACTER SET ascii NOT NULL DEFAULT '',
  `join_hour` tinyint unsigned NOT NULL DEFAULT 7,
  `join_sent` int unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_license` (`license_seq`),
  KEY `idx_join` (`join_hash`)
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
  `invited_team` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  `invite_pre` varchar(4000) CHARACTER SET ascii NOT NULL DEFAULT '',
  `join_note` varchar(2000) CHARACTER SET ascii NOT NULL DEFAULT '',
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
  `role` varchar(10) CHARACTER SET ascii NOT NULL DEFAULT 'member',
  PRIMARY KEY (`team_id`, `member_id`),
  KEY `idx_member` (`member_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
