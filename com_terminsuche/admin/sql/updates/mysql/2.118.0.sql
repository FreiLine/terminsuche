-- 2.118.0 (Mein Konto › Laufzeit und Verlängerung): vorgemerkter Abrechnungsrhythmus für die nächste Verlängerung.
-- Additiv: leer = kein Wechsel vorgemerkt (bestehende Lizenzen verlängern sich unverändert im Rhythmus der Spalte «period»).
ALTER TABLE `#__terminsuche_licenses` ADD COLUMN `next_period` varchar(6) NOT NULL DEFAULT '';
