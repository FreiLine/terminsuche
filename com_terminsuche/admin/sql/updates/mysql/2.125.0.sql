-- 2.125.0 (Terminsuche): «Option darf nur 1x gewählt werden». Additiv; bestehende Umfragen und Stimmen bleiben unverändert.
-- slot: anonyme Platz-Kennung (Base64url, 43 Zeichen = HMAC-SHA-256), im Browser aus dem Umfrage-Schlüssel und der Option berechnet.
-- Der Server kann daraus nicht ablesen, welche Option belegt ist; der Primärschlüssel verhindert nur Doppelbelegungen.
CREATE TABLE IF NOT EXISTS `#__terminsuche_poll_slots` (
  `poll_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `slot` char(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `vote_id` varchar(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (`poll_id`, `slot`),
  KEY `idx_vote` (`poll_id`, `vote_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
