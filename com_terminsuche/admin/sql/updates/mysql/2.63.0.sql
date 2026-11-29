-- 2.63.0 (Organisation): Team-Admins und Einladungen durch Team-Admins. Additiv; bestehende Teams/Mitglieder bleiben unverändert (alle 'member').
ALTER TABLE `#__terminsuche_org_team_members` ADD COLUMN `role` varchar(10) CHARACTER SET ascii NOT NULL DEFAULT 'member';
ALTER TABLE `#__terminsuche_org_members` ADD COLUMN `invited_team` char(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '';
