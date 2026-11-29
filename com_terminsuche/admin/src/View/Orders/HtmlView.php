<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\View\Orders;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseConfig;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use FreiLine\Component\Terminsuche\Administrator\Core\Withdrawal;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Toolbar\ToolbarHelper;
use Joomla\CMS\Uri\Uri;
use Joomla\Database\DatabaseInterface;

/** Bestellungen/Rechnungen (Premium). Enthält Rechnungsdaten, aber nie Umfrageinhalte. */
class HtmlView extends BaseHtmlView
{
    public const PER_PAGE = 50;
    public array $items = [];
    public int $total = 0;
    public int $page = 1;
    public string $filter = 'open';
    public bool $ready = false;
    /** Seit 2.88.0: Vereinsbestellungen, die auf die Freigabe warten (Anzahl) und ihre Karten (mit Mailvorschlag für die Ablehnung) */
    public int $reviewCount = 0;
    public array $reviews = [];
    /** Seit 2.136.0: Widerrufe (offene zuerst) und Anzahl offener Fälle (Prüfung, läuft, manuell zu erstatten) */
    public int $wdCount = 0;
    public array $withdrawals = [];
    /** Seit 2.136.1: Aufbewahrungsfrist in Jahren und Anzahl abgelaufener Einträge (Löschung) */
    public int $wdKeepYears = 10;
    public int $wdExpired = 0;

    public function display($tpl = null): void
    {
        $app = Factory::getApplication(); $in = $app->getInput();
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $opts = LicenseConfig::options(ComponentHelper::getParams('com_terminsuche'), rtrim(Uri::root(), '/'));
        $this->ready = (new LicenseService($db, $opts))->ready();
        $o = $db->t('orders'); $l = $db->t('licenses');
        $this->reviewCount = (int) ($db->one("SELECT COUNT(*) AS n FROM $o WHERE status = 'review'")['n'] ?? 0);
        $wd = new Withdrawal($db, new LicenseService($db, $opts), $opts);
        $this->wdCount = $wd->openCount();
        // 2.136.0: offene Widerrufe sind dringend (Frist, Rückerstattung) – die Liste startet dort, sofern keine Vereinsbestellung wartet
        $f = $in->getCmd('filter', $this->reviewCount > 0 ? 'review' : ($this->wdCount > 0 ? 'withdrawals' : 'open')); // 2.88.0: warten Vereinsbestellungen, startet die Liste dort
        $this->filter = \in_array($f, ['all', 'open', 'paid', 'cancelled', 'review', 'rejected', 'withdrawals'], true) ? $f : 'open';
        if ($this->filter === 'withdrawals') { $this->wdKeepYears = $wd->keepYears(); $this->wdExpired = $wd->expiredCount(); }
        if ($this->filter === 'withdrawals') $this->withdrawals = $wd->list($in->getCmd('wd', 'open') === 'all' ? 'all' : 'open');
        if ($this->filter === 'review') {
            $svc = new LicenseService($db, $opts);
            foreach ($db->all("SELECT seq FROM $o WHERE status = 'review' ORDER BY due_at ASC LIMIT 50") as $row) {
                $ord = $svc->order((int) $row['seq']);
                if (!$ord) continue;
                [$subj, $body] = $svc->clubMailDraft($ord, 'clubno');
                $this->reviews[] = ['order' => $ord, 'subject' => $subj, 'body' => $body];
            }
        }
        $where = $this->filter === 'all' ? '1=1' : ($this->filter === 'rejected' ? "o.status IN ('rejected', 'expired')" : "o.status = '" . $this->filter . "'");
        $this->total = (int) ($db->one("SELECT COUNT(*) AS n FROM $o o WHERE $where")['n'] ?? 0);
        $this->page = max(1, min((int) ceil(max(1, $this->total) / self::PER_PAGE), $in->getInt('page', 1)));
        $this->items = $db->all("SELECT o.seq, o.number, o.type, o.plan, o.seats, o.period, o.amount, o.status, o.created_at, o.due_at, o.paid_at, o.billing, o.reference, o.license_seq, o.provider, o.provider_ref, l.status AS lic_status FROM $o o LEFT JOIN $l l ON l.seq = o.license_seq WHERE $where ORDER BY o.seq DESC LIMIT " . self::PER_PAGE . ' OFFSET ' . (($this->page - 1) * self::PER_PAGE));

        ToolbarHelper::title(Text::_('COM_TERMINSUCHE_ORDERS_TITLE'), 'calendar');
        if ($app->getIdentity()->authorise('core.admin', 'com_terminsuche')) {
            ToolbarHelper::custom('orders.markPaid', 'publish', '', 'COM_TERMINSUCHE_ORDERS_MARK_PAID', true);
            ToolbarHelper::custom('orders.cancel', 'unpublish', '', 'COM_TERMINSUCHE_ORDERS_CANCEL', true);
            ToolbarHelper::custom('orders.billing', 'refresh', '', 'COM_TERMINSUCHE_ORDERS_BILLING', false);
            ToolbarHelper::custom('orders.export', 'download', '', 'COM_TERMINSUCHE_ORDERS_EXPORT', false);
            ToolbarHelper::preferences('com_terminsuche');
        }
        parent::display($tpl);
    }
}
