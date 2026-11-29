-- 2.83.0 (Organisation): Teamzuordnung bereits beim Einladen vorbereiten (verschlüsselte Teamschlüssel-Pakete je Einladung). Additiv; bestehende Einladungen/Mitglieder bleiben unverändert.
ALTER TABLE `#__terminsuche_org_members` ADD COLUMN `invite_pre` varchar(4000) CHARACTER SET ascii NOT NULL DEFAULT '';
