<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Controller;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\FormApi;
use FreiLine\Component\Terminsuche\Administrator\Core\FormImporter;
use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\Legacy;
use FreiLine\Component\Terminsuche\Administrator\Core\Monitor;
use FreiLine\Component\Terminsuche\Administrator\Core\Notice;
use Joomla\CMS\Uri\Uri;
use FreiLine\Component\Terminsuche\Administrator\Core\TerminApi;
use FreiLine\Component\Terminsuche\Administrator\Core\TerminImporter;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Router\Route;
use Joomla\Database\DatabaseInterface;

/** Werkzeuge: Übernahme aus der alten Dateiablage, Löschen abgelaufener Umfragen. */
class ToolsController extends BaseController
{
    private function db(): JoomlaDb { return new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class)); }
    private function back(): void { $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=dashboard', false)); }

    public function import(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        $params = ComponentHelper::getParams('com_terminsuche');
        // HOSTING-KOMPATIBILITÄT: Manche Hoster (u. a. Infomaniak) deaktivieren set_time_limit()
        // über disable_functions. Dann ist die Funktion undefiniert; das @ unterdrückt diesen
        // Fehler nicht. Nur aufrufen, wenn sie verfügbar ist – die Übernahme läuft auch ohne.
        if (\function_exists('set_time_limit')) @set_time_limit(300);
        $dir = Legacy::dir($params);
        if ($dir !== '' && is_dir($dir)) {
            $c = (new TerminImporter($this->db()))->importDir($dir);
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_IMPORT_RESULT', $c['imported'], $c['exists'], $c['expired'], $c['invalid']), $c['invalid'] ? 'warning' : 'message');
        }
        $fdir = Legacy::formDir($params);
        if ($fdir !== '' && is_dir($fdir)) {
            // Salt der Konten zuerst sichern, damit übernommene Konten gefunden werden
            (new FormApi($this->db(), new \FreiLine\Component\Terminsuche\Administrator\Core\Request('GET', 'acc_features', [], '', []), ['legacyDir' => $fdir]))->ensureAccSalt();
            $c = (new FormImporter($this->db()))->importAll($fdir, Legacy::accDir($params));
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_IMPORT_FORMS_RESULT', $c['forms'], $c['accounts'], $c['expired'], $c['invalid']), $c['invalid'] ? 'warning' : 'message');
        }
        $this->back();
    }

    public function cleanup(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.delete', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        $api = new TerminApi($this->db(), new \FreiLine\Component\Terminsuche\Administrator\Core\Request('GET', '', [], '', []), ['legacyDir' => Legacy::dir(ComponentHelper::getParams('com_terminsuche'))]);
        $params = ComponentHelper::getParams('com_terminsuche');
        $fapi = new FormApi($this->db(), new \FreiLine\Component\Terminsuche\Administrator\Core\Request('GET', '', [], '', []), ['legacyDir' => Legacy::formDir($params)]);
        $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLEANUP_RESULT', $api->cleanupExpired() + $fapi->cleanupExpired()));
        $this->back();
    }

    /** Speicher-Wächter (seit 2.55.0): Hilfsfunktion für Messung und Mailer. */
    public static function monitorFor(): Monitor
    {
        $params = ComponentHelper::getParams('com_terminsuche');
        $mailer = null;
        try { [$mailer] = \FreiLine\Component\Terminsuche\Site\Controller\ApiController::mailer((string) $params->get('mail_source', 'auto')); } catch (\Throwable) { $mailer = null; }
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        return new Monitor($db, Monitor::config($params, (string) Factory::getApplication()->get('sitename', 'terminsuche.ch'), rtrim(Uri::root(), '/') . '/administrator/index.php?option=com_terminsuche'), $mailer, JPATH_ROOT);
    }

    public function monitorRun(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        if (\function_exists('set_time_limit')) @set_time_limit(60);
        $r = self::monitorFor()->run(true);
        $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_MON_RUN_RESULT', Text::_('COM_TERMINSUCHE_MON_LEVEL_' . (int) $r['level']), Text::_($r['mailed'] ? 'COM_TERMINSUCHE_MON_MAIL_YES' : 'COM_TERMINSUCHE_MON_MAIL_NO')), $r['level'] > 0 ? 'warning' : 'message');
        $this->back();
    }

    public function monitorTest(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        if (\function_exists('set_time_limit')) @set_time_limit(60);
        $to = (string) ComponentHelper::getParams('com_terminsuche')->get('monitor_email', '');
        $ok = self::monitorFor()->sendTest();
        $this->app->enqueueMessage($ok ? Text::sprintf('COM_TERMINSUCHE_MON_TEST_OK', htmlspecialchars($to, ENT_QUOTES)) : Text::_('COM_TERMINSUCHE_MON_TEST_FAIL'), $ok ? 'message' : 'error');
        $this->back();
    }

    /**
     * Seit 2.135.0: Wartungshinweis für die nächsten X Minuten einschalten (bzw. neu setzen). Nur POST mit Token, nur Administratoren.
     * Schnellwahl (Feld «minutes») hat Vorrang vor der eigenen Eingabe («minutes_custom»). Gültig: 1 … 1440 Minuten.
     */
    public function noticeOn(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        $in = $this->input;
        $min = (int) $in->post->getInt('minutes', 0);
        if ($min <= 0) $min = (int) $in->post->getInt('minutes_custom', 0);
        if ($min < 1 || $min > Notice::MAX_MIN) {
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_NOTICE_ERR_RANGE', Notice::MAX_MIN), 'error');
            $this->back();
            return;
        }
        $until = (new Notice($this->db()))->start($min);
        $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_NOTICE_ON_OK', \Joomla\CMS\HTML\HTMLHelper::_('date', $until, 'd.m.Y H:i')));
        $this->back();
    }

    /** Seit 2.135.0: Wartungshinweis sofort beenden. */
    public function noticeOff(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        (new Notice($this->db()))->stop();
        $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_NOTICE_OFF_OK'));
        $this->back();
    }
}
