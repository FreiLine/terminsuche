<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use Joomla\CMS\HTML\HTMLHelper;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Router\Route;

/** @var \FreiLine\Component\Terminsuche\Administrator\View\License\HtmlView $this */
$h = static fn ($s): string => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$d = $this->detail;
if (!$d) : ?>
    <div class="alert alert-warning"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_NOT_FOUND'); ?></div>
<?php return; endif;
$l = $d['license']; $b = $l['billing'];
$fmt = fn (int $ts) => $ts ? (LicenseService::isUnlimited($ts) ? Text::_('COM_TERMINSUCHE_UNLIMITED') : HTMLHelper::_('date', $ts, 'd.m.Y')) : '–';
$man = $b['manual'] ?? null;
$fmtT = fn (int $ts) => $ts ? HTMLHelper::_('date', $ts, 'd.m.Y H:i') : '–';
$chf = fn (int $c) => number_format($c / 100, 2, '.', "'");
$stBadge = ['active' => 'bg-success', 'pending' => 'bg-warning text-dark', 'grace' => 'bg-warning text-dark', 'expired' => 'bg-secondary', 'blocked' => 'bg-danger'];
$ordBadge = ['open' => 'bg-warning text-dark', 'paid' => 'bg-success', 'cancelled' => 'bg-secondary'];
$plan = strtoupper($l['plan']) . (\in_array($l['plan'], ['team', 'org'], true) ? ' (' . (int) $l['seats'] . ')' : '') . ' · ' . Text::_($l['period'] === 'year' ? 'COM_TERMINSUCHE_ORDERS_YEAR' : 'COM_TERMINSUCHE_ORDERS_MONTH');
$paidSum = 0; foreach ($d['orders'] as $o) if ($o['status'] === 'paid') $paidSum += (int) $o['amount'];
$via = static fn (string $v): string => Text::_('COM_TERMINSUCHE_VIA_' . strtoupper($v)) !== 'COM_TERMINSUCHE_VIA_' . strtoupper($v) ? Text::_('COM_TERMINSUCHE_VIA_' . strtoupper($v)) : $v;
?>
<div class="container-fluid">
<div class="row g-3 mb-4">
    <div class="col-lg-6"><div class="card h-100"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_CUSTOMER'); ?></h2>
        <p class="mb-1"><strong><?php echo $h(LicenseService::customerName($b) ?: '–'); ?></strong></p>
        <address class="mb-1">
            <?php echo $h(trim(($b['street'] ?? '') . ' ' . ($b['nr'] ?? ''))); ?><br>
            <?php echo $h(trim(($b['country'] ?? '') . '-' . ($b['zip'] ?? '') . ' ' . ($b['city'] ?? ''))); ?>
        </address>
        <p class="mb-0"><a href="mailto:<?php echo $h($b['email'] ?? ''); ?>"><?php echo $h($b['email'] ?? ''); ?></a> · <?php echo $h(strtoupper((string) $l['lang'])); ?></p>
    </div></div></div>
    <div class="col-lg-6"><div class="card h-100"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_PLAN'); ?> <small class="text-muted">#<?php echo (int) $l['seq']; ?></small></h2>
        <dl class="row mb-0">
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PLAN'); ?></dt><dd class="col-sm-7"><?php echo $h($plan); ?></dd>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_COL_STATUS'); ?></dt><dd class="col-sm-7"><span class="badge <?php echo $stBadge[$l['state']] ?? 'bg-secondary'; ?>"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_ST_' . strtoupper($l['state'])); ?></span></dd>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL'); ?></dt><dd class="col-sm-7"><?php echo $fmt((int) $l['valid_until']); ?></dd>
            <?php if ($man) : ?><dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_KIND'); ?></dt><dd class="col-sm-7"><span class="badge bg-info text-dark"><?php echo Text::_('COM_TERMINSUCHE_KIND_' . strtoupper((string) ($man['kind'] ?? 'other'))); ?></span> <?php echo $h($man['reason'] ?? ''); ?></dd><?php endif; ?>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_RENEW'); ?></dt><dd class="col-sm-7"><?php echo $l['auto_renew'] === 1 ? Text::_('JYES') : Text::_('JNO'); ?></dd>
            <?php if (!$man) : /* seit 2.119.0: automatische Belastung (nur ja/nein + Datum, keine Zahlungsdaten) */ ?><dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_AUTOPAY'); ?></dt><dd class="col-sm-7"><?php echo (string) ($l['pay_token'] ?? '') !== '' ? Text::sprintf('COM_TERMINSUCHE_LICENSE_AUTOPAY_ON', $fmt((int) ($l['pay_token_at'] ?? 0))) : Text::_('COM_TERMINSUCHE_LICENSE_AUTOPAY_OFF'); ?></dd><?php endif; ?>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_PAIDSUM'); ?></dt><dd class="col-sm-7">CHF <?php echo $chf($paidSum); ?></dd>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_COL_CREATED'); ?></dt><dd class="col-sm-7"><?php echo $fmt((int) $l['created_at']); ?></dd>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_KEYHASH'); ?></dt><dd class="col-sm-7"><code><?php echo $h($l['hash8']); ?>…</code></dd>
            <?php /* seit 2.128.0: Verwaltungscode (nur Hash-Anfang; leer = Lizenz von vor 2.128.0) */ ?>
            <dt class="col-sm-5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_ADMIN'); ?></dt><dd class="col-sm-7"><?php
                if (($l['adminSet'] ?? null) === true) echo '<code>' . $h((string) $l['adminHash8']) . '…</code>';
                elseif (($l['adminSet'] ?? null) === false) echo '<span class="badge bg-warning text-dark">' . Text::_('COM_TERMINSUCHE_LICENSE_ADMIN_NONE') . '</span>';
                else echo '<span class="badge bg-danger">' . Text::_('COM_TERMINSUCHE_LICENSE_ADMIN_UPDATE') . '</span>'; ?></dd>
        </dl>
    </div></div></div>
</div>

<?php if ($this->isAdmin) : ?>
<div class="card mb-4"><div class="card-body">
    <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_ACTIONS'); ?></h2>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_KEY_NOTE'); ?></p>
    <div class="d-flex flex-wrap gap-3 align-items-start">
        <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.reissue'); ?>" method="post" onsubmit="return confirm('<?php echo $h(Text::_('COM_TERMINSUCHE_LICENSE_REISSUE_CONFIRM')); ?>');">
            <input type="hidden" name="seq" value="<?php echo (int) $l['seq']; ?>">
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn btn-warning" type="submit"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_REISSUE'); ?></button>
        </form>
        <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.reissueAdmin'); ?>" method="post" onsubmit="return confirm('<?php echo $h(Text::_('COM_TERMINSUCHE_LICENSE_ADMIN_REISSUE_CONFIRM')); ?>');">
            <input type="hidden" name="seq" value="<?php echo (int) $l['seq']; ?>">
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn btn-outline-warning" type="submit"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_ADMIN_REISSUE'); ?></button>
        </form>
        <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.blockOne'); ?>" method="post" class="d-flex flex-wrap gap-2">
            <input type="hidden" name="seq" value="<?php echo (int) $l['seq']; ?>">
            <input type="hidden" name="do" value="<?php echo $l['state'] === 'blocked' ? 'unblock' : 'block'; ?>">
            <?php if ($l['state'] !== 'blocked') : ?><input class="form-control" style="width:16rem" type="text" name="note" maxlength="200" placeholder="<?php echo $h(Text::_('COM_TERMINSUCHE_LICENSE_BLOCK_NOTE')); ?>"><?php endif; ?>
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn <?php echo $l['state'] === 'blocked' ? 'btn-success' : 'btn-outline-danger'; ?>" type="submit"><?php echo Text::_($l['state'] === 'blocked' ? 'COM_TERMINSUCHE_LICENSES_UNBLOCK' : 'COM_TERMINSUCHE_LICENSES_BLOCK'); ?></button>
        </form>
    </div>
</div></div>
<?php endif; ?>

<?php if ($this->isAdmin && $man) : ?>
<div class="card mb-4"><div class="card-body">
    <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_TERM_TITLE'); ?></h2>
    <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.setTerm'); ?>" method="post" class="d-flex flex-wrap gap-2 align-items-end">
        <input type="hidden" name="seq" value="<?php echo (int) $l['seq']; ?>">
        <div><label class="form-label" for="term_until"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_UNTIL'); ?></label>
            <input class="form-control" type="date" id="term_until" name="term_until" value="<?php echo LicenseService::isUnlimited((int) $l['valid_until']) ? '' : $h(date('Y-m-d', (int) $l['valid_until'])); ?>"></div>
        <div><label class="form-label" for="term_note"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_REASON'); ?></label>
            <input class="form-control" style="width:18rem" type="text" id="term_note" name="term_note" maxlength="200"></div>
        <?php echo HTMLHelper::_('form.token'); ?>
        <button class="btn btn-outline-primary" type="submit"><?php echo Text::_('COM_TERMINSUCHE_TERM_SAVE'); ?></button>
    </form>
    <p class="text-muted small mb-0 mt-2"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_UNTIL_HELP'); ?></p>
</div></div>
<?php endif; ?>

<h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_ORDERS'); ?></h2>
<table class="table table-striped mb-4">
    <thead><tr>
        <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_NUMBER'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PLAN'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_LICENSE_PERIOD'); ?></th>
        <th class="text-end"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_AMOUNT'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_COL_STATUS'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_DUE'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PAID'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_VIA'); ?></th>
    </tr></thead>
    <tbody>
    <?php foreach ($d['orders'] as $o) : ?>
        <tr>
            <td><a href="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.invoice&seq=' . (int) $o['seq']); ?>" target="_blank" rel="noopener"><?php echo $h($o['number']); ?></a><?php echo $o['type'] === 'renewal' ? ' <span class="badge bg-info text-dark">' . Text::_('COM_TERMINSUCHE_ORDERS_RENEWAL') . '</span>' : ''; ?></td>
            <td><?php echo $h(strtoupper($o['plan'])) . (\in_array($o['plan'], ['team', 'org'], true) ? ' (' . (int) $o['seats'] . ')' : '') . ' · ' . Text::_($o['period'] === 'year' ? 'COM_TERMINSUCHE_ORDERS_YEAR' : 'COM_TERMINSUCHE_ORDERS_MONTH'); ?></td>
            <td><?php echo $fmt((int) $o['period_from']) . ' – ' . $fmt((int) $o['period_to']); ?></td>
            <td class="text-end"><?php echo $chf((int) $o['amount']); ?></td>
            <td><span class="badge <?php echo $ordBadge[$o['status']] ?? 'bg-secondary'; ?>"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_ST_' . strtoupper((string) $o['status'])); ?></span></td>
            <td><?php echo $fmt((int) $o['due_at']); ?></td>
            <td><?php echo $fmt((int) $o['paid_at']); ?></td>
            <td><?php echo $o['status'] === 'paid' ? $h($via((string) $o['provider'])) . ($o['provider_ref'] !== '' ? '<br><small class="text-muted">' . $h($o['provider_ref']) . '</small>' : '') : '–'; ?></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>

<h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_JOURNAL'); ?></h2>
<?php if (!$d['events']) : ?>
    <div class="alert alert-info"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_JOURNAL_EMPTY'); ?></div>
<?php else : ?>
<table class="table table-sm table-striped">
    <thead><tr>
        <th><?php echo Text::_('COM_TERMINSUCHE_LICENSE_WHEN'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_LICENSE_EVENT'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_LICENSE_BY'); ?></th>
        <th><?php echo Text::_('COM_TERMINSUCHE_LICENSE_DETAIL'); ?></th>
    </tr></thead>
    <tbody>
    <?php foreach ($d['events'] as $e) :
        $x = $e['detail']; $parts = [];
        if (isset($x['number'])) $parts[] = $h($x['number']);
        if ($e['type'] === 'paid') {
            $parts[] = $h($via((string) ($x['via'] ?? ''))) . (($x['ref'] ?? '') !== '' ? ' (' . $h($x['ref']) . ')' : '');
            $parts[] = Text::_('COM_TERMINSUCHE_LICENSE_VALUTA') . ' ' . $fmt((int) ($x['valuta'] ?? 0));
            $parts[] = 'CHF ' . $chf((int) ($x['received'] ?? 0)) . ((int) ($x['received'] ?? 0) !== (int) ($x['due'] ?? 0) ? ' <span class="badge bg-warning text-dark">' . Text::_('COM_TERMINSUCHE_LICENSE_DIFF') . ' CHF ' . $chf((int) ($x['due'] ?? 0)) . '</span>' : '');
            if (isset($x['until'])) $parts[] = Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL') . ' ' . $fmt((int) $x['until']);
        } elseif (isset($x['amount'])) {
            $parts[] = 'CHF ' . $chf((int) $x['amount']);
        }
        if ($e['type'] === 'granted') $parts[] = $h(Text::_('COM_TERMINSUCHE_KIND_' . strtoupper((string) ($x['kind'] ?? 'other'))) . ' · ' . strtoupper((string) ($x['plan'] ?? '')) . ' · ' . Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL') . ' ' . $fmt((int) ($x['until'] ?? 0)));
        if ($e['type'] === 'term_changed') $parts[] = $h(Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL') . ' ' . $fmt((int) ($x['until'] ?? 0)));
        if ($e['type'] === 'autorenew') $parts[] = Text::_(!empty($x['on']) ? 'JYES' : 'JNO');
        if (\in_array($e['type'], ['charge_fail'], true)) $parts[] = $h('#' . (int) ($x['try'] ?? 0) . (($x['status'] ?? '') !== '' ? ' (' . $x['status'] . ')' : '') . (!empty($x['next']) ? ' → ' . $fmt((int) $x['next']) : '')); // seit 2.119.0
        if (($x['tx'] ?? '') !== '' && \in_array($e['type'], ['token_saved', 'charge_ok', 'charge_pending', 'club_authorized'], true)) $parts[] = $h('Payrexx ' . $x['tx']);
        if ($e['type'] === 'period_change') { $pl = static fn ($v) => Text::_($v === 'month' ? 'COM_TERMINSUCHE_ORDERS_MONTH' : 'COM_TERMINSUCHE_ORDERS_YEAR'); $parts[] = $h($pl((string) ($x['from'] ?? '')) . ' → ' . $pl((string) ($x['to'] ?? '')) . ' · ' . Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL') . ' ' . $fmt((int) ($x['at'] ?? 0))); } // seit 2.118.0
        if ($e['type'] === 'key_reissued') $parts[] = $h(($x['old'] ?? '') . '… → ' . ($x['new'] ?? '') . '…');
        if ($e['type'] === 'admin_issued') $parts[] = $h(Text::_('COM_TERMINSUCHE_ADMIN_VIA_' . strtoupper((string) ($x['via'] ?? 'backend'))) . ' · ' . (($x['old'] ?? '') !== '' ? $x['old'] . '… → ' : '') . ($x['new'] ?? '') . '…' . (empty($x['mail']) ? ' · ' . Text::_('COM_TERMINSUCHE_ADMIN_NOMAIL') : '')); // seit 2.128.0
        if (($x['note'] ?? '') !== '') $parts[] = '<em>' . $h($x['note']) . '</em>';
        ?>
        <tr>
            <td class="text-nowrap"><?php echo $fmtT((int) $e['created_at']); ?></td>
            <td><?php echo Text::_('COM_TERMINSUCHE_EVENT_' . strtoupper((string) $e['type'])); ?></td>
            <td><?php echo $h($e['actor']); ?></td>
            <td><?php echo implode(' · ', $parts); ?></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
<?php endif; ?>
<p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_LICENSE_RETENTION'); ?></p>
</div>
