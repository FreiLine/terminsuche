-- 2.53.0 (Premium): Antwortlimit je Umfrage. 0 = Standardlimit (500); mit aktiver Lizenz erstellte Umfragen erhalten das Premium-Limit (seit 2.53.2: 10000). Additiv, bestehende Umfragen bleiben unverändert.
ALTER TABLE `#__terminsuche_polls` ADD COLUMN `max_votes` int unsigned NOT NULL DEFAULT 0;
