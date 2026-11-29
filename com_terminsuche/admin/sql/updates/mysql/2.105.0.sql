-- 2.105.0 (Organisation): Beitritt per Code mit Freigabe durch den Org-Admin. Additiv; bestehende Organisationen, Einladungen und Mitglieder bleiben unverändert.
-- join_hash: SHA-256 einer aus dem Beitrittscode abgeleiteten Kennung (der Code selbst liegt nur verschlüsselt im Organisations-Tresor).
-- join_info: Name der Organisation, verschlüsselt mit einem aus dem Code abgeleiteten Schlüssel (für die Bestätigung beim Eingeben des Codes).
-- join_mail: freiwillig vom Admin hinterlegte Adresse für Info-Mails zu neuen Anfragen (leer = keine Mail).
-- join_note: Name und Login der anfragenden Person, verschlüsselt mit dem Code-Schlüssel (der Server kann sie nicht lesen).
ALTER TABLE `#__terminsuche_orgs` ADD COLUMN `join_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '', ADD COLUMN `join_info` varchar(2000) CHARACTER SET ascii NOT NULL DEFAULT '', ADD COLUMN `join_mail` varchar(254) NOT NULL DEFAULT '', ADD KEY `idx_join` (`join_hash`);
ALTER TABLE `#__terminsuche_org_members` ADD COLUMN `join_note` varchar(2000) CHARACTER SET ascii NOT NULL DEFAULT '';
