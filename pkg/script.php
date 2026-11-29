<?php
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * Installationsskript des Pakets: aktiviert das Cookie-Plugin bei der Erstinstallation
 * im Modus «Nur messen» (ändert nichts am Verhalten der Website).
 */
\defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\Installer\InstallerAdapter;
use Joomla\CMS\Installer\InstallerScriptInterface;
use Joomla\Database\DatabaseInterface;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->set(InstallerScriptInterface::class, new class () implements InstallerScriptInterface {
            public function install(InstallerAdapter $adapter): bool { return true; }
            public function update(InstallerAdapter $adapter): bool { return true; }
            public function uninstall(InstallerAdapter $adapter): bool { return true; }
            public function preflight(string $type, InstallerAdapter $adapter): bool
            {
                if (version_compare(PHP_VERSION, '8.1', '<')) {
                    Factory::getApplication()->enqueueMessage('Terminsuche benötigt PHP 8.1 oder neuer.', 'error');
                    return false;
                }
                return true;
            }
            public function postflight(string $type, InstallerAdapter $adapter): bool
            {
                if ($type !== 'install') return true;
                $db = Factory::getContainer()->get(DatabaseInterface::class);
                $q = $db->getQuery(true)
                    ->update($db->quoteName('#__extensions'))
                    ->set($db->quoteName('enabled') . ' = 1')
                    ->where($db->quoteName('type') . ' = ' . $db->quote('plugin'))
                    ->where($db->quoteName('folder') . ' = ' . $db->quote('system'))
                    ->where($db->quoteName('element') . ' = ' . $db->quote('terminsuche'));
                $db->setQuery($q)->execute();
                return true;
            }
        });
    }
};
