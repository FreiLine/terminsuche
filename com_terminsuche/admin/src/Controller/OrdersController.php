<?php
/**
 * terminsuche – Backend: Bestellungen und Lizenzen verwalten (seit 2.24.0).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Controller;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\ConfigMailer;
use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseConfig;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use FreiLine\Component\Terminsuche\Administrator\Core\Mailer;
use FreiLine\Component\Terminsuche\Administrator\Core\Withdrawal;
use FreiLine\Component\Terminsuche\Site\Service\JoomlaMailer;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Router\Route;
use Joomla\CMS\Uri\Uri;
use Joomla\Database\DatabaseInterface;

/** Zahlungen erfassen, Bestellungen stornieren, Lizenzen sperren/Schlüssel neu ausstellen, Rechnungsläufe, Export. Nur Super User (core.admin). */
class OrdersController extends BaseController
{
    /** Seit 2.136.0: Optionen und Mailer der zuletzt erstellten service()-Instanz (für den Widerruf) */
    private array $svcOpts = [];
    private ?Mailer $svcMailer = null;
    private ?JoomlaDb $svcDb = null;

    private function service(): LicenseService
    {
        if (!$this->app->getIdentity()->authorise('core.admin', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        $params = ComponentHelper::getParams('com_terminsuche');
        $mailer = null; $root = rtrim(Uri::root(), '/');
        $src = (string) $params->get('mail_source', 'auto');
        if ($src !== 'off') {
            if ($src !== 'joomla') { $cm = new ConfigMailer(ConfigMailer::load(JPATH_ROOT)); if ($cm->enabled()) $mailer = $cm; }
            if ($mailer === null && $src !== 'config') $mailer = new JoomlaMailer();
        }
        $this->svcDb = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class)); $this->svcOpts = LicenseConfig::options($params, $root); $this->svcMailer = $mailer;
        return new LicenseService($this->svcDb, $this->svcOpts, $mailer);
    }

    /** Seit 2.136.0: Widerruf-Dienst (gleiche Datenbank, Optionen und Mailer wie service(); prüft die Berechtigung dort) */
    private function withdrawal(): Withdrawal
    {
        $svc = $this->service();
        return new Withdrawal($this->svcDb, $svc, $this->svcOpts, $this->svcMailer);
    }

    private function done(string $msg, string $view = 'orders'): void
    {
        $this->app->enqueueMessage($msg);
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=' . $view, false));
    }

    /** Name des angemeldeten Backend-Benutzers für das Journal */
    private function actor(): string
    {
        $u = $this->app->getIdentity();
        return trim((string) $u->username) !== '' ? (string) $u->username : (string) $u->name;
    }

    /**
     * Zahlung erfassen: Valuta, Zahlart, Beleg, Betrag und Bemerkung werden im Journal festgehalten.
     * Ein Betrag unter dem Rechnungsbetrag wird nicht verbucht (Rest zuerst klären).
     */
    public function markPaid(): void
    {
        $this->checkToken();
        $svc = $this->service(); $n = 0;
        $cid = array_map('intval', (array) $this->input->post->get('cid', [], 'array'));
        $date = trim((string) $this->input->post->getString('paid_date', ''));
        $paidAt = null;
        if ($date !== '') {
            $dt = preg_match('/\A\d{4}-\d{2}-\d{2}\z/D', $date) === 1 ? \DateTimeImmutable::createFromFormat('!Y-m-d', $date, new \DateTimeZone('Europe/Zurich')) : false;
            if (!$dt || $dt->getTimestamp() > time() + 86400) {
                $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_ORDERS_ERR_DATE'), 'error');
                $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders', false));
                return;
            }
            $paidAt = $dt->setTime(12, 0)->getTimestamp();
        }
        $via = (string) $this->input->post->getCmd('paid_via', 'invoice');
        if (!\in_array($via, ['invoice', 'cash', 'twint', 'other'], true)) $via = 'invoice';
        $ref = trim((string) $this->input->post->getString('paid_ref', ''));
        $note = trim((string) $this->input->post->getString('paid_note', ''));
        $amountIn = trim((string) $this->input->post->getString('paid_amount', ''));
        $amount = ($amountIn !== '' && \count($cid) === 1) ? \FreiLine\Component\Terminsuche\Administrator\Core\Pricing::cents($amountIn) : null;
        if ($amountIn !== '' && \count($cid) === 1 && $amount === null) {
            $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_ORDERS_ERR_AMOUNT_FMT'), 'error');
            $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders', false));
            return;
        }
        foreach ($cid as $seq) {
            $o = $svc->order($seq);
            if (!$o) continue;
            // Seit 2.88.0: Vereinsbestellungen im Zustand «Prüfung» werden nur über «Freigeben» (Belastung der Reservation) freigeschaltet
            if ($o['status'] === 'review') { $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_USE_APPROVE', $o['number']), 'warning'); continue; }
            if ($amount !== null && $amount < $o['amount']) {
                $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_ORDERS_ERR_AMOUNT', $o['number']), 'error');
                continue;
            }
            if ($svc->markPaid($seq, $via, $ref !== '' ? $ref : 'Backend', $paidAt, $this->actor(), $note, $amount)) $n++;
        }
        $this->done(Text::plural('COM_TERMINSUCHE_N_ORDERS_PAID', $n));
    }

    /**
     * Seit 2.88.0: Vereinsbestellung freigeben. Belastet die bei Payrexx reservierte Zahlung und schaltet danach die Lizenz frei;
     * Quittung und Lizenzschlüssel gehen per Mail an die Kundschaft. Ohne bestätigte Belastung bleibt alles unverändert.
     */
    public function approveClub(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        $o = $svc->order($seq);
        if ($this->input->post->getInt('confirm', 0) !== 1) { $this->done(Text::_('COM_TERMINSUCHE_CLUB_CONFIRM_MISSING'), 'orders&filter=review'); return; }
        $r = $svc->approveClub($seq, $this->actor());
        if ($r['ok']) $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_APPROVED', $o['number'] ?? ''));
        else $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_ERR_' . strtoupper((string) $r['code']), $o['number'] ?? '', (string) ($r['detail'] ?? '')), 'error');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders&filter=review', false));
    }

    /** Seit 2.88.0: Vereinsbestellung ablehnen. Hebt die Reservation auf; die Mail an die Kundschaft (Betreff und Text) wird aus dem Formular übernommen. */
    public function rejectClub(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        $o = $svc->order($seq); $in = $this->input->post;
        $r = $svc->rejectClub($seq, $this->actor(), trim((string) $in->getString('reason', '')), $in->getInt('send_mail', 0) === 1,
            (string) $in->getString('mail_subject', ''), (string) $in->getString('mail_body', ''));
        if (!$r['ok']) { $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_ERR_' . strtoupper((string) $r['code']), $o['number'] ?? '', ''), 'error'); }
        else {
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_REJECTED', $o['number'] ?? ''));
            if ($r['charged']) $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_CLUB_REJECT_CHARGED', $o['number'] ?? ''), 'warning');
            elseif ($r['released'] === true) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_CLUB_RELEASED_OK'));
            elseif ($r['released'] === false) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_CLUB_RELEASED_FAIL'), 'warning');
            if ($in->getInt('send_mail', 0) === 1) $this->app->enqueueMessage(Text::_($r['mailed'] ? 'COM_TERMINSUCHE_CLUB_MAIL_SENT' : 'COM_TERMINSUCHE_CLUB_MAIL_FAILED'), $r['mailed'] ? 'message' : 'warning');
        }
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders&filter=review', false));
    }

    /** Seit 2.136.0: Widerruf freigeben (Rückerstattung bei Payrexx auslösen, Lizenz beenden; Mail an die Kundschaft) */
    public function wdApprove(): void
    {
        $this->checkToken();
        $id = $this->input->post->getInt('id', 0);
        if ($this->input->post->getInt('confirm', 0) !== 1) { $this->done(Text::_('COM_TERMINSUCHE_WD_CONFIRM_MISSING'), 'orders&filter=withdrawals'); return; }
        $r = $this->withdrawal()->approve($id, $this->actor());
        if (!$r['ok']) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_ERR_' . strtoupper((string) $r['code'])), 'error');
        elseif ($r['result'] === 'refunded') $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_APPROVED_REFUNDED'));
        else $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_APPROVED_MANUAL'), 'warning');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders&filter=withdrawals', false));
    }

    /** Seit 2.136.0: Widerruf ablehnen (Missbrauchsverdacht o. Ä.): Lizenz läuft weiter, Kundschaft erhält eine Mail mit der Begründung */
    public function wdReject(): void
    {
        $this->checkToken();
        $id = $this->input->post->getInt('id', 0);
        $r = $this->withdrawal()->reject($id, $this->actor(), trim((string) $this->input->post->getString('reason', '')));
        if (!$r['ok']) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_ERR_' . strtoupper((string) $r['code'])), 'error');
        else $this->app->enqueueMessage(Text::_($r['mailed'] ? 'COM_TERMINSUCHE_WD_REJECTED_MAILED' : 'COM_TERMINSUCHE_WD_REJECTED_NOMAIL'), $r['mailed'] ? 'message' : 'warning');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders&filter=withdrawals', false));
    }

    /** Seit 2.136.1: abgeschlossenen Widerrufs-Eintrag von Hand löschen (Bestätigung per Häkchen nötig; offene Fälle lassen sich nicht löschen) */
    public function wdDelete(): void
    {
        $this->checkToken();
        $back = Route::_('index.php?option=com_terminsuche&view=orders&filter=withdrawals&wd=all', false);
        if ($this->input->post->getInt('confirm', 0) !== 1) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_DELETE_CONFIRM_MISSING'), 'error'); $this->setRedirect($back); return; }
        $r = $this->withdrawal()->delete($this->input->post->getInt('id', 0), $this->actor());
        $this->app->enqueueMessage(Text::_($r['ok'] ? 'COM_TERMINSUCHE_WD_DELETED' : 'COM_TERMINSUCHE_WD_ERR_' . strtoupper((string) $r['code'])), $r['ok'] ? 'message' : 'error');
        $this->setRedirect($back);
    }

    /** Seit 2.136.1: alle abgelaufenen, abgeschlossenen Widerrufs-Einträge sofort löschen (sonst läuft es automatisch im Abrechnungslauf) */
    public function wdPurge(): void
    {
        $this->checkToken();
        $back = Route::_('index.php?option=com_terminsuche&view=orders&filter=withdrawals&wd=all', false);
        if ($this->input->post->getInt('confirm', 0) !== 1) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_WD_DELETE_CONFIRM_MISSING'), 'error'); $this->setRedirect($back); return; }
        $wd = $this->withdrawal(); $n = 0;
        for ($i = 0; $i < 10; $i++) { $c = $wd->purgeExpired(null, 200, true, $this->actor()); $n += $c; if ($c < 200) break; }
        $this->app->enqueueMessage(Text::plural('COM_TERMINSUCHE_N_WD_PURGED', $n));
        $this->setRedirect($back);
    }

    /** Seit 2.136.0: Rückerstattung wurde von Hand bei Payrexx ausgelöst → Fall abschliessen */
    public function wdRefunded(): void
    {
        $this->checkToken();
        $ok = $this->withdrawal()->markRefunded($this->input->post->getInt('id', 0), $this->actor(), trim((string) $this->input->post->getString('ref', '')));
        $this->app->enqueueMessage(Text::_($ok ? 'COM_TERMINSUCHE_WD_MARKED' : 'COM_TERMINSUCHE_WD_ERR_STATE'), $ok ? 'message' : 'error');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=orders&filter=withdrawals', false));
    }

    public function cancel(): void
    {
        $this->checkToken();
        $svc = $this->service(); $n = 0;
        $note = trim((string) $this->input->post->getString('paid_note', ''));
        foreach ((array) $this->input->post->get('cid', [], 'array') as $seq) if ($svc->cancelOrder((int) $seq, $this->actor(), $note)) $n++;
        $this->done(Text::plural('COM_TERMINSUCHE_N_ORDERS_CANCELLED', $n));
    }

    public function block(): void
    {
        $this->checkToken();
        $svc = $this->service();
        $cid = (array) $this->input->post->get('cid', [], 'array');
        $note = trim((string) $this->input->post->getString('note', ''));
        foreach ($cid as $seq) $svc->block((int) $seq, $this->actor(), $note);
        $this->done(Text::plural('COM_TERMINSUCHE_N_LICENSES_BLOCKED', \count($cid)), 'licenses');
    }

    public function unblock(): void
    {
        $this->checkToken();
        $svc = $this->service();
        $cid = (array) $this->input->post->get('cid', [], 'array');
        foreach ($cid as $seq) $svc->unblock((int) $seq, $this->actor());
        $this->done(Text::plural('COM_TERMINSUCHE_N_LICENSES_UNBLOCKED', \count($cid)), 'licenses');
    }

    /** Sperren/Entsperren aus der Detailansicht einer Lizenz */
    public function blockOne(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        if ($this->input->post->getCmd('do', '') === 'unblock') { $svc->unblock($seq, $this->actor()); $msg = Text::plural('COM_TERMINSUCHE_N_LICENSES_UNBLOCKED', 1); }
        else { $svc->block($seq, $this->actor(), trim((string) $this->input->post->getString('note', ''))); $msg = Text::plural('COM_TERMINSUCHE_N_LICENSES_BLOCKED', 1); }
        $this->app->enqueueMessage($msg);
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $seq, false));
    }

    /** Lizenz manuell ausstellen (Organisations-, Gratis-, Test- oder Partnerlizenz) ohne Rechnung; Grund ist Pflicht (seit 2.42.0) */
    public function issue(): void
    {
        $this->checkToken();
        $svc = $this->service(); $in = $this->input->post;
        $back = Route::_('index.php?option=com_terminsuche&view=licenses', false);
        $until = 0; $ds = trim((string) $in->getString('issue_until', ''));
        if ($ds !== '') {
            $dt = preg_match('/\A\d{4}-\d{2}-\d{2}\z/D', $ds) === 1 ? \DateTimeImmutable::createFromFormat('!Y-m-d', $ds, new \DateTimeZone('Europe/Zurich')) : false;
            if (!$dt || $dt->getTimestamp() <= time()) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_ISSUE_ERR_DATE'), 'error'); $this->setRedirect($back); return; }
            $until = $dt->setTime(23, 59, 59)->getTimestamp();
        }
        $email = trim((string) $in->getString('issue_email', ''));
        $mail = $in->getInt('issue_mail', 0) === 1;
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_ISSUE_ERR_MAIL'), 'error'); $this->setRedirect($back); return; }
        try {
            $r = $svc->issueManual([
                'plan' => (string) $in->getCmd('issue_plan', 'org'), 'seats' => $in->getInt('issue_seats', 1), 'until' => $until,
                'kind' => (string) $in->getCmd('issue_kind', 'other'), 'reason' => (string) $in->getString('issue_reason', ''),
                'name' => (string) $in->getString('issue_name', ''), 'company' => (string) $in->getString('issue_company', ''),
                'email' => $email, 'lang' => (string) $in->getCmd('issue_lang', 'de'),
            ], $this->actor(), $mail);
        } catch (\Throwable $e) {
            $this->app->enqueueMessage(Text::_($e->getMessage() === 'reason_required' ? 'COM_TERMINSUCHE_ISSUE_ERR_REASON' : 'COM_TERMINSUCHE_ISSUE_ERR_PLAN'), 'error');
            $this->setRedirect($back); return;
        }
        $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_ISSUE_DONE', LicenseService::formatKey($r['key'])), 'warning');
        if (($r['admin'] ?? '') !== '') $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_ISSUE_ADMIN', LicenseService::formatAdmin($r['admin'])), 'warning'); // seit 2.128.0
        if ($mail) $this->app->enqueueMessage(Text::_($r['mailed'] ? 'COM_TERMINSUCHE_LICENSE_REISSUE_MAILED' : 'COM_TERMINSUCHE_LICENSE_REISSUE_NOT_MAILED'), $r['mailed'] ? 'message' : 'notice');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $r['seq'], false));
    }

    /** Ablaufdatum einer manuell ausgestellten Lizenz ändern (leer = unbefristet) */
    public function setTerm(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        $ds = trim((string) $this->input->post->getString('term_until', ''));
        $until = 0;
        if ($ds !== '') {
            $dt = preg_match('/\A\d{4}-\d{2}-\d{2}\z/D', $ds) === 1 ? \DateTimeImmutable::createFromFormat('!Y-m-d', $ds, new \DateTimeZone('Europe/Zurich')) : false;
            if (!$dt) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_ISSUE_ERR_DATE'), 'error'); $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $seq, false)); return; }
            $until = $dt->setTime(23, 59, 59)->getTimestamp();
        }
        $ok = $svc->setValidUntil($seq, $until, $this->actor(), trim((string) $this->input->post->getString('term_note', '')));
        $this->app->enqueueMessage(Text::_($ok ? 'COM_TERMINSUCHE_TERM_SAVED' : 'COM_TERMINSUCHE_TERM_NOT_ALLOWED'), $ok ? 'message' : 'error');
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $seq, false));
    }

    /** Neuen Lizenzschlüssel ausstellen (Schlüssel verloren); der alte wird ungültig, alles andere bleibt */
    public function reissue(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        $r = $svc->reissueKey($seq, $this->actor());
        if ($r === null) { $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_LICENSE_NOT_FOUND'), 'error'); }
        else {
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_LICENSE_REISSUED', LicenseService::formatKey($r['key'])), 'warning');
            $this->app->enqueueMessage(Text::_($r['mailed'] ? 'COM_TERMINSUCHE_LICENSE_REISSUE_MAILED' : 'COM_TERMINSUCHE_LICENSE_REISSUE_NOT_MAILED'), $r['mailed'] ? 'message' : 'notice');
        }
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $seq, false));
    }

    /**
     * Seit 2.128.0: Neuen Verwaltungscode ausstellen (verloren, Missbrauchsverdacht oder Lizenz von vor 2.128.0). Der alte Code wird ungültig; der neue geht an
     * die Rechnungsadresse und wird hier einmalig angezeigt (falls die Mail nicht ankommt). Lizenzschlüssel, Laufzeit und Rechnungen bleiben unverändert.
     */
    public function reissueAdmin(): void
    {
        $this->checkToken();
        $svc = $this->service(); $seq = $this->input->post->getInt('seq', 0);
        try { $r = $svc->reissueAdmin($seq, $this->actor(), 'backend', false); }
        catch (\Throwable $e) { $r = false; }
        if ($r === null) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_LICENSE_NOT_FOUND'), 'error');
        elseif ($r === false || !$r['stored']) $this->app->enqueueMessage(Text::_('COM_TERMINSUCHE_LICENSE_ADMIN_UPDATE'), 'error');
        else {
            $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_LICENSE_ADMIN_REISSUED', LicenseService::formatAdmin($r['admin'])), 'warning');
            $this->app->enqueueMessage(Text::_($r['mailed'] ? 'COM_TERMINSUCHE_LICENSE_ADMIN_MAILED' : 'COM_TERMINSUCHE_LICENSE_ADMIN_NOT_MAILED'), $r['mailed'] ? 'message' : 'notice'); // 2.128.1: eigener Text (vorher «Schlüssel»)
        }
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=license&seq=' . $seq, false));
    }

    /** CSV für die Buchhaltung (Semikolon, UTF-8 mit BOM, Excel-tauglich); optional nur ein Jahr */
    public function export(): void
    {
        $this->checkToken();
        $svc = $this->service();
        $y = $this->input->post->getInt('export_year', 0);
        $rows = $svc->exportRows($y >= 2000 && $y <= 2100 ? $y : null);
        header_remove('Set-Cookie');
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="terminsuche-rechnungen' . ($y ? '-' . $y : '') . '.csv"');
        header('Cache-Control: private, no-store');
        $f = fopen('php://output', 'wb');
        fwrite($f, "\xEF\xBB\xBF");
        foreach ($rows as $r) {
            // Schutz vor Formel-Einschleusung in Excel: Zellen, die mit = + - @ beginnen, werden mit ' markiert
            // 2.136.0: negative Beträge der Widerruf-Gegenbuchung («-29.00») sind Zahlen und bleiben unmarkiert
            $r = array_map(static fn ($v) => preg_match('/\A[=+\-@\t\r]/', (string) $v) === 1 && preg_match('/\A-[0-9]+(\.[0-9]{1,2})?\z/', (string) $v) !== 1 ? "'" . $v : (string) $v, $r);
            fputcsv($f, $r, ';');
        }
        fclose($f);
        $this->app->close();
    }

    /** Verlängerungsrechnungen erstellen und Abläufe markieren (sonst läuft dies nebenbei bei API-Aufrufen) */
    public function billing(): void
    {
        $this->checkToken();
        $r = $this->service()->runBilling();
        $c = (array) ($r['charged'] ?? []); // seit 2.119.0: automatische Belastungen
        if (($c['paid'] ?? 0) + ($c['failed'] ?? 0) + ($c['pending'] ?? 0) > 0) $this->app->enqueueMessage(Text::sprintf('COM_TERMINSUCHE_BILLING_RUN_CHARGED', (int) ($c['paid'] ?? 0), (int) ($c['failed'] ?? 0), (int) ($c['pending'] ?? 0)));
        $this->done(Text::sprintf('COM_TERMINSUCHE_BILLING_RUN', (int) ($r['created'] ?? 0), (int) ($r['expired'] ?? 0)));
    }

    /** Rechnung als PDF (Super User) */
    public function invoice(): void
    {
        $svc = $this->service();
        $o = $svc->order($this->input->getInt('seq', 0));
        if (!$o) throw new \Exception('Not found', 404);
        header_remove('Set-Cookie');
        header('Content-Type: application/pdf');
        header('Content-Disposition: inline; filename="Rechnung-' . preg_replace('/[^0-9-]/', '', $o['number']) . '.pdf"');
        header('Cache-Control: private, no-store');
        echo $svc->invoicePdf($o);
        $this->app->close();
    }
}
