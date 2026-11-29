<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\defined('_JEXEC') or die;

use Joomla\CMS\HTML\HTMLHelper;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Router\Route;

/** @var \FreiLine\Component\Terminsuche\Administrator\View\Orders\HtmlView $this */
$h = static fn ($s): string => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$fmt = fn (int $ts) => $ts ? HTMLHelper::_('date', $ts, 'd.m.Y') : '–';
$chf = fn (int $c) => number_format($c / 100, 2, '.', "'");
$pages = (int) ceil(max(1, $this->total) / $this::PER_PAGE);
$link = fn (array $q) => Route::_('index.php?option=com_terminsuche&view=orders&' . http_build_query($q));
$badge = ['open' => 'bg-warning text-dark', 'paid' => 'bg-success', 'cancelled' => 'bg-secondary', 'review' => 'bg-primary', 'rejected' => 'bg-danger', 'expired' => 'bg-secondary'];
?>
<?php if ($this->reviews) : ?>
<?php /* Seit 2.88.0: Vereinsbestellungen zur Freigabe. Eigene Formulare (nicht im adminForm), je Bestellung Freigeben / Ablehnen. */ ?>
<div class="mb-4">
    <h2 class="h4"><?php echo Text::_('COM_TERMINSUCHE_CLUB_TITLE'); ?></h2>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_CLUB_HELP'); ?></p>
    <?php foreach ($this->reviews as $rv) :
        $ro = $rv['order']; $rb = (array) $ro['billing'];
        $proof = (string) ($rb['clubProof'] ?? '');
        $safeProof = preg_match('#\Ahttps?://#i', $proof) === 1;
        $early = str_starts_with((string) $ro['provider_ref'], 'chg:');
        $tok = str_starts_with((string) $ro['provider_ref'], 'tok:'); // seit 2.119.0: Zahlungsmittel gespeichert, nichts belastet
        $late = (int) $ro['due_at'] < time(); ?>
    <div class="card mb-3">
        <div class="card-header d-flex flex-wrap gap-2 align-items-center">
            <strong><?php echo $h($ro['number']); ?></strong>
            <span><?php echo $h(strtoupper($ro['plan'])) . ($ro['plan'] !== 'pro' ? ' (' . (int) $ro['seats'] . ')' : '') . ' · CHF ' . $chf((int) $ro['amount']); ?></span>
            <span class="badge <?php echo $early ? 'bg-danger' : 'bg-primary'; ?>"><?php echo Text::_($early ? 'COM_TERMINSUCHE_CLUB_STATE_CHARGED' : ($tok ? 'COM_TERMINSUCHE_CLUB_STATE_TOKEN' : 'COM_TERMINSUCHE_CLUB_STATE_RESERVED')); ?></span>
            <span class="ms-auto small <?php echo $late ? 'text-danger' : 'text-muted'; ?>"><?php echo Text::sprintf('COM_TERMINSUCHE_CLUB_DEADLINE', $fmt((int) $ro['due_at'])); ?></span>
        </div>
        <div class="card-body">
            <dl class="row mb-3">
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_CLUB_NAME'); ?></dt><dd class="col-sm-9"><?php echo $h($rb['clubName'] ?? ''); ?></dd>
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_CLUB_PROOF'); ?></dt>
                <dd class="col-sm-9"><?php if ($safeProof) : ?><a href="<?php echo $h($proof); ?>" target="_blank" rel="noopener noreferrer nofollow"><?php echo $h($proof); ?></a><?php else : ?><?php echo $h($proof); ?><?php endif; ?></dd>
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_CUSTOMER'); ?></dt>
                <dd class="col-sm-9"><?php echo $h(\FreiLine\Component\Terminsuche\Administrator\Core\LicenseService::customerName($rb)); ?> · <?php echo $h($rb['email'] ?? ''); ?><br>
                    <small class="text-muted"><?php echo $h(trim(($rb['street'] ?? '') . ' ' . ($rb['nr'] ?? '') . ', ' . ($rb['zip'] ?? '') . ' ' . ($rb['city'] ?? '') . ' ' . ($rb['country'] ?? ''))); ?></small></dd>
            </dl>
            <?php if ($early) : ?><div class="alert alert-warning"><?php echo Text::_('COM_TERMINSUCHE_CLUB_EARLY_WARN'); ?></div><?php endif; ?>
            <div class="row g-3">
                <div class="col-lg-4">
                    <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.approveClub'); ?>" method="post">
                        <input type="hidden" name="seq" value="<?php echo (int) $ro['seq']; ?>">
                        <div class="form-check mb-2"><input class="form-check-input" type="checkbox" name="confirm" value="1" id="ok<?php echo (int) $ro['seq']; ?>" required>
                            <label class="form-check-label" for="ok<?php echo (int) $ro['seq']; ?>"><?php echo Text::sprintf('COM_TERMINSUCHE_CLUB_CONFIRM', $chf((int) $ro['amount'])); ?></label></div>
                        <button type="submit" class="btn btn-success"><?php echo Text::_('COM_TERMINSUCHE_CLUB_APPROVE'); ?></button>
                        <?php echo HTMLHelper::_('form.token'); ?>
                    </form>
                </div>
                <div class="col-lg-8">
                    <details>
                        <summary class="btn btn-outline-danger btn-sm"><?php echo Text::_('COM_TERMINSUCHE_CLUB_REJECT'); ?></summary>
                        <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.rejectClub'); ?>" method="post" class="mt-3">
                            <input type="hidden" name="seq" value="<?php echo (int) $ro['seq']; ?>">
                            <div class="form-check mb-2"><input class="form-check-input" type="checkbox" name="send_mail" value="1" id="sm<?php echo (int) $ro['seq']; ?>" checked>
                                <label class="form-check-label" for="sm<?php echo (int) $ro['seq']; ?>"><?php echo Text::_('COM_TERMINSUCHE_CLUB_SEND_MAIL'); ?></label></div>
                            <label class="form-label" for="ms<?php echo (int) $ro['seq']; ?>"><?php echo Text::_('COM_TERMINSUCHE_CLUB_MAIL_SUBJECT'); ?></label>
                            <input class="form-control mb-2" type="text" name="mail_subject" id="ms<?php echo (int) $ro['seq']; ?>" maxlength="200" value="<?php echo $h($rv['subject']); ?>">
                            <label class="form-label" for="mb<?php echo (int) $ro['seq']; ?>"><?php echo Text::_('COM_TERMINSUCHE_CLUB_MAIL_BODY'); ?></label>
                            <textarea class="form-control mb-2" name="mail_body" id="mb<?php echo (int) $ro['seq']; ?>" rows="10" maxlength="4000"><?php echo $h($rv['body']); ?></textarea>
                            <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_CLUB_MAIL_HELP'); ?></p>
                            <label class="form-label" for="rs<?php echo (int) $ro['seq']; ?>"><?php echo Text::_('COM_TERMINSUCHE_CLUB_REASON'); ?></label>
                            <input class="form-control mb-2" type="text" name="reason" id="rs<?php echo (int) $ro['seq']; ?>" maxlength="200">
                            <button type="submit" class="btn btn-danger"><?php echo Text::_('COM_TERMINSUCHE_CLUB_REJECT_GO'); ?></button>
                            <?php echo HTMLHelper::_('form.token'); ?>
                        </form>
                    </details>
                </div>
            </div>
        </div>
    </div>
    <?php endforeach; ?>
</div>
<?php endif; ?>
<form action="<?php echo Route::_('index.php?option=com_terminsuche&view=orders'); ?>" method="post" name="adminForm" id="adminForm">
    <?php if (!$this->ready) : ?>
        <div class="alert alert-warning"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_NOT_READY'); ?></div>
    <?php endif; ?>
    <div class="d-flex flex-wrap gap-2 mb-3">
        <?php foreach (['withdrawals', 'review', 'open', 'paid', 'cancelled', 'rejected', 'all'] as $f) : ?>
            <a class="btn btn-sm <?php echo $this->filter === $f ? 'btn-primary' : 'btn-outline-secondary'; ?>" href="<?php echo $link(['filter' => $f]); ?>"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_FILTER_' . strtoupper($f)); ?><?php echo $f === 'review' && $this->reviewCount > 0 ? ' (' . (int) $this->reviewCount . ')' : ''; ?><?php echo $f === 'withdrawals' && $this->wdCount > 0 ? ' (' . (int) $this->wdCount . ')' : ''; ?></a>
        <?php endforeach; ?>
        <span class="ms-auto text-muted align-self-center"><?php echo Text::sprintf('COM_TERMINSUCHE_ORDERS_COUNT', (int) $this->total); ?></span>
    </div>
    <?php if ($this->filter === 'withdrawals') : /* 2.136.0: Widerrufe haben eigene Formulare (Freigeben/Ablehnen) – darum das adminForm hier schliessen (keine verschachtelten Formulare) */ ?>
</form>
<?php require __DIR__ . '/withdrawals.php'; return; ?>
    <?php endif; ?>
    <?php if ($this->items) : ?>
    <details class="card mb-3"<?php echo $this->filter === 'open' ? ' open' : ''; ?>>
        <summary class="card-header"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_TITLE'); ?></summary>
        <div class="card-body">
            <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_HELP'); ?></p>
            <div class="row g-2">
                <div class="col-sm-6 col-lg-2"><label class="form-label" for="paid_date"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_DATE'); ?></label>
                    <input class="form-control" type="date" id="paid_date" name="paid_date" value="<?php echo date('Y-m-d'); ?>" max="<?php echo date('Y-m-d', time() + 86400); ?>"></div>
                <div class="col-sm-6 col-lg-2"><label class="form-label" for="paid_via"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_VIA'); ?></label>
                    <select class="form-select" id="paid_via" name="paid_via">
                        <?php foreach (['invoice', 'cash', 'twint', 'other'] as $v) : ?><option value="<?php echo $v; ?>"><?php echo Text::_('COM_TERMINSUCHE_VIA_' . strtoupper($v)); ?></option><?php endforeach; ?>
                    </select></div>
                <div class="col-sm-6 col-lg-2"><label class="form-label" for="paid_ref"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_REF'); ?></label>
                    <input class="form-control" type="text" id="paid_ref" name="paid_ref" maxlength="100"></div>
                <div class="col-sm-6 col-lg-2"><label class="form-label" for="paid_amount"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_AMOUNT'); ?></label>
                    <input class="form-control" type="text" id="paid_amount" name="paid_amount" maxlength="12" inputmode="decimal" placeholder="<?php echo $h(Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_AMOUNT_PH')); ?>"></div>
                <div class="col-lg-4"><label class="form-label" for="paid_note"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_PAYFORM_NOTE'); ?></label>
                    <input class="form-control" type="text" id="paid_note" name="paid_note" maxlength="200"></div>
            </div>
            <div class="row g-2 mt-2 align-items-end">
                <div class="col-sm-4 col-lg-2"><label class="form-label" for="export_year"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_EXPORT_YEAR'); ?></label>
                    <input class="form-control" type="number" id="export_year" name="export_year" min="2000" max="2100" value="<?php echo date('Y'); ?>"></div>
                <div class="col text-muted small"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_EXPORT_HELP'); ?></div>
            </div>
        </div>
    </details>
    <?php endif; ?>
    <?php if (!$this->items) : ?>
        <div class="alert alert-info"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_EMPTY'); ?></div>
    <?php else : ?>
    <table class="table table-striped">
        <thead><tr>
            <th class="w-1 text-center"><?php echo HTMLHelper::_('grid.checkall'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_NUMBER'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_CUSTOMER'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PLAN'); ?></th>
            <th class="text-end"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_AMOUNT'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_STATUS'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_CREATED'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_DUE'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PAID'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_VIA'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_REF'); ?></th>
        </tr></thead>
        <tbody>
        <?php foreach ($this->items as $i => $it) :
            $b = json_decode((string) $it['billing'], true) ?: []; ?>
            <tr>
                <td class="text-center"><?php echo HTMLHelper::_('grid.id', $i, (int) $it['seq']); ?></td>
                <td><a href="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.invoice&seq=' . (int) $it['seq']); ?>" target="_blank" rel="noopener"><?php echo $h($it['number']); ?></a><?php echo $it['type'] === 'renewal' ? ' <span class="badge bg-info text-dark">' . Text::_('COM_TERMINSUCHE_ORDERS_RENEWAL') . '</span>' : ''; ?></td>
                <td><a href="<?php echo Route::_('index.php?option=com_terminsuche&view=license&seq=' . (int) $it['license_seq']); ?>"><?php echo $h(\FreiLine\Component\Terminsuche\Administrator\Core\LicenseService::customerName($b) ?: '–'); ?></a><br><small class="text-muted"><?php echo $h($b['email'] ?? ''); ?></small></td>
                <td><?php echo $h(strtoupper($it['plan'])) . ($it['plan'] === 'team' ? ' (' . (int) $it['seats'] . ')' : '') . ' · ' . Text::_($it['period'] === 'year' ? 'COM_TERMINSUCHE_ORDERS_YEAR' : 'COM_TERMINSUCHE_ORDERS_MONTH'); ?></td>
                <td class="text-end"><?php echo $chf((int) $it['amount']); ?></td>
                <td><span class="badge <?php echo $badge[$it['status']] ?? 'bg-secondary'; ?>"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_ST_' . strtoupper((string) $it['status'])); ?></span></td>
                <td><?php echo $fmt((int) $it['created_at']); ?></td>
                <td><?php echo $fmt((int) $it['due_at']); ?></td>
                <td><?php echo $fmt((int) $it['paid_at']); ?></td>
                <td><?php echo $it['status'] === 'paid' ? $h(Text::_('COM_TERMINSUCHE_VIA_' . strtoupper((string) $it['provider']))) . ((string) $it['provider_ref'] !== '' ? '<br><small class="text-muted">' . $h($it['provider_ref']) . '</small>' : '') : '–'; ?></td>
                <td><code class="small"><?php echo $h(trim(chunk_split((string) $it['reference'], 5, ' '))); ?></code></td>
            </tr>
        <?php endforeach; ?>
        </tbody>
    </table>
    <?php if ($pages > 1) : ?>
        <nav><ul class="pagination">
            <?php for ($n = 1; $n <= $pages; $n++) : ?>
                <li class="page-item <?php echo $n === $this->page ? 'active' : ''; ?>"><a class="page-link" href="<?php echo $link(['filter' => $this->filter, 'page' => $n]); ?>"><?php echo $n; ?></a></li>
            <?php endfor; ?>
        </ul></nav>
    <?php endif; ?>
    <?php endif; ?>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_NOTE'); ?></p>
    <input type="hidden" name="task" value="">
    <input type="hidden" name="boxchecked" value="0">
    <?php echo HTMLHelper::_('form.token'); ?>
</form>
