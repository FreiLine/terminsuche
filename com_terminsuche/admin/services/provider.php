<?php
/**
 * terminsuche – Service-Provider der Komponente (Joomla 4/5/6).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Extension\TerminsucheComponent;
use Joomla\CMS\Component\Router\RouterFactoryInterface;
use Joomla\CMS\Dispatcher\ComponentDispatcherFactoryInterface;
use Joomla\CMS\Extension\ComponentInterface;
use Joomla\CMS\Extension\Service\Provider\ComponentDispatcherFactory;
use Joomla\CMS\Extension\Service\Provider\MVCFactory;
use Joomla\CMS\Extension\Service\Provider\RouterFactory;
use Joomla\CMS\MVC\Factory\MVCFactoryInterface;
use Joomla\DI\Container;
use Joomla\DI\ServiceProviderInterface;

return new class () implements ServiceProviderInterface {
    public function register(Container $container): void
    {
        $container->registerServiceProvider(new MVCFactory('\\FreiLine\\Component\\Terminsuche'));
        $container->registerServiceProvider(new ComponentDispatcherFactory('\\FreiLine\\Component\\Terminsuche'));
        // Site-Router (Site\Service\Router) – macht die Adressen der Ansichten berechenbar.
        $container->registerServiceProvider(new RouterFactory('\\FreiLine\\Component\\Terminsuche'));
        $container->set(ComponentInterface::class, function (Container $container) {
            $component = new TerminsucheComponent($container->get(ComponentDispatcherFactoryInterface::class));
            $component->setMVCFactory($container->get(MVCFactoryInterface::class));
            $component->setRouterFactory($container->get(RouterFactoryInterface::class));
            return $component;
        });
    }
};
