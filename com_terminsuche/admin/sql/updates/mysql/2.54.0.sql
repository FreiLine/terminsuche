-- 2.54.0 (2FA): Pflicht-2FA je Organisation (0 = nicht verlangt). Additiv; bestehende Organisationen bleiben unverändert.
ALTER TABLE `#__terminsuche_orgs` ADD COLUMN `mfa_required` tinyint unsigned NOT NULL DEFAULT 0;
