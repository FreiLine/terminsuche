<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\View\Licenses;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Toolbar\ToolbarHelper;
use Joomla\Database\DatabaseInterface;

/** Lizenzen (Premium): Plan, Plätze, Laufzeit, Zustand. Der Schlüssel selbst ist nicht gespeichert (nur Hash). */
class HtmlView extends BaseHtmlView
{
    public const PER_PAGE = 50;
    public array $items = [];
    public int $total = 0;
    public int $page = 1;
    public LicenseService $svc;

    public function display($tpl = null): void
    {
        $app = Factory::getApplication(); $in = $app->getInput();
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $this->svc = new LicenseService($db, []);
        $l = $db->t('licenses');
        $this->total = (int) ($db->one("SELECT COUNT(*) AS n FROM $l")['n'] ?? 0);
        $this->page = max(1, min((int) ceil(max(1, $this->total) / self::PER_PAGE), $in->getInt('page', 1)));
        $o = $db->t('orders');
        // Kunde (aus den Rechnungsdaten), letzte Zahlung und bisher bezahlte Summe je Lizenz
        $this->items = $db->all("SELECT l.seq, l.plan, l.seats, l.period, l.status, l.valid_until, l.auto_renew, l.email, l.billing, l.created_at,
            (SELECT MAX(o.paid_at) FROM $o o WHERE o.license_seq = l.seq AND o.status = 'paid') AS last_paid,
            (SELECT COALESCE(SUM(o.amount), 0) FROM $o o WHERE o.license_seq = l.seq AND o.status = 'paid') AS paid_sum,
            (SELECT COUNT(*) FROM $o o WHERE o.license_seq = l.seq AND o.status = 'open') AS open_n
            FROM $l l ORDER BY l.seq DESC LIMIT " . self::PER_PAGE . ' OFFSET ' . (($this->page - 1) * self::PER_PAGE));

        ToolbarHelper::title(Text::_('COM_TERMINSUCHE_LICENSES_TITLE'), 'calendar');
        if ($app->getIdentity()->authorise('core.admin', 'com_terminsuche')) {
            ToolbarHelper::custom('orders.block', 'ban', '', 'COM_TERMINSUCHE_LICENSES_BLOCK', true);
            ToolbarHelper::custom('orders.unblock', 'checkmark', '', 'COM_TERMINSUCHE_LICENSES_UNBLOCK', true);
            ToolbarHelper::preferences('com_terminsuche');
        }
        parent::display($tpl);
    }
}
