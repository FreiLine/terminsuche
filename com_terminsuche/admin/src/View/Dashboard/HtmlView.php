<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\View\Dashboard;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\FormImporter;
use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\Legacy;
use FreiLine\Component\Terminsuche\Administrator\Core\TerminImporter;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Plugin\PluginHelper;
use Joomla\CMS\Toolbar\ToolbarHelper;
use Joomla\Database\DatabaseInterface;

/**
 * Übersicht: nur Zählwerte und Metadaten. Inhalte sind verschlüsselt und hier nie sichtbar
 * (Zero-Knowledge – der Server kennt die Schlüssel nicht).
 */
class HtmlView extends BaseHtmlView
{
    public array $stats = [];
    public array $plugin = [];
    public array $legacy = [];
    public array $monitor = [];
    /** Seit 2.135.0: Wartungshinweis ['until' => int (0 = aus), 'max' => int] */
    public array $notice = ['until' => 0, 'max' => 1440];
    public bool $canAdmin = false;
    public bool $canDelete = false;

    public function display($tpl = null): void
    {
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $p = $db->t('polls'); $v = $db->t('poll_votes'); $now = time();
        $n = fn (string $sql, array $a = []) => (int) ($db->one($sql, $a)['n'] ?? 0);
        $this->stats = [
            'polls'        => $n("SELECT COUNT(*) AS n FROM $p"),
            'polls_open'   => $n("SELECT COUNT(*) AS n FROM $p WHERE closed = 0"),
            'polls_import' => $n("SELECT COUNT(*) AS n FROM $p WHERE source = 'import'"),
            'polls_30d'    => $n("SELECT COUNT(*) AS n FROM $p WHERE created_at > ?", [$now - 30 * 86400]),
            'expire_30d'   => $n("SELECT COUNT(*) AS n FROM $p WHERE expires_at < ?", [$now + 30 * 86400]),
            'votes'        => $n("SELECT COUNT(*) AS n FROM $v"),
            'forms'        => $n('SELECT COUNT(*) AS n FROM ' . $db->t('forms')),
            'responses'    => $n('SELECT COUNT(*) AS n FROM ' . $db->t('form_responses')),
            'accounts'     => $n('SELECT COUNT(*) AS n FROM ' . $db->t('accounts')),
        ];
        $params = ComponentHelper::getParams('com_terminsuche');
        $dir = Legacy::dir($params); $fdir = Legacy::formDir($params);
        $fp = FormImporter::pending($fdir, Legacy::accDir($params));
        $this->legacy = [
            'exists' => ($dir !== '' && is_dir($dir)) || ($fdir !== '' && is_dir($fdir)),
            'pending' => TerminImporter::pending($dir), 'forms' => $fp['forms'], 'accounts' => $fp['accounts'],
        ];
        $user = Factory::getApplication()->getIdentity();
        $this->canAdmin = $user->authorise('core.admin', 'com_terminsuche');
        $this->canDelete = $user->authorise('core.delete', 'com_terminsuche');
        $plg = PluginHelper::getPlugin('system', 'terminsuche');
        $params = \is_object($plg) ? json_decode((string) $plg->params, true) : null;
        $this->plugin = ['enabled' => \is_object($plg), 'mode' => \is_array($params) ? ($params['mode'] ?? 'report') : 'report'];

        // Seit 2.55.0: Speicher-Wächter (gedrosselte Messung beim Öffnen; Fehler dürfen das Dashboard nie blockieren)
        try {
            $cp = ComponentHelper::getParams('com_terminsuche');
            $mon = \FreiLine\Component\Terminsuche\Administrator\Controller\ToolsController::monitorFor();
            if (\function_exists('set_time_limit')) @set_time_limit(60);
            $mon->run(false);
            $this->monitor = ['last' => $mon->last(), 'enabled' => (bool) $cp->get('monitor_enabled', 1), 'email' => (string) $cp->get('monitor_email', ''),
                'cron' => strlen((string) $cp->get('monitor_key', '')) >= 16 ? rtrim(\Joomla\CMS\Uri\Uri::root(), '/') . '/index.php?option=com_terminsuche&task=api.monitor&format=raw&key=' . $cp->get('monitor_key') : ''];
        } catch (\Throwable $e) { $this->monitor = ['last' => [], 'enabled' => false, 'email' => '', 'cron' => '', 'error' => true]; }

        // Seit 2.135.0: Wartungshinweis (Fehler beim Lesen = «aus», nie das Dashboard blockieren)
        try { $this->notice = ['until' => (new \FreiLine\Component\Terminsuche\Administrator\Core\Notice($db))->until(), 'max' => \FreiLine\Component\Terminsuche\Administrator\Core\Notice::MAX_MIN]; } catch (\Throwable) {}

        ToolbarHelper::title(Text::_('COM_TERMINSUCHE_DASHBOARD_TITLE'), 'calendar');
        if (Factory::getApplication()->getIdentity()->authorise('core.admin', 'com_terminsuche')) {
            ToolbarHelper::preferences('com_terminsuche');
        }
        parent::display($tpl);
    }
}
