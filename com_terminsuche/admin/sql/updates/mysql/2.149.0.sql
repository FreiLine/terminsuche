-- 2.149.0 (Beitritt per Code): Häufigkeit der Info-Mail an den Org-Admin. Additiv, keine Personendaten.
-- join_freq: '' = nicht festgelegt (bisheriges Verhalten: mit Adresse sofort), 'off' = aus, 'now' = sofort (höchstens alle 10 Minuten), 'day' = einmal täglich.
-- join_hour: Stunde der täglichen Zusammenfassung (0 bis 23, Zeitzone Europe/Zurich). join_sent: Zeitpunkt der letzten Zusammenfassung (Unix-Zeit).
ALTER TABLE `#__terminsuche_orgs` ADD COLUMN `join_freq` varchar(4) CHARACTER SET ascii NOT NULL DEFAULT '', ADD COLUMN `join_hour` tinyint unsigned NOT NULL DEFAULT 7, ADD COLUMN `join_sent` int unsigned NOT NULL DEFAULT 0;
