<?php
/**
 * terminsuche – Backend: Widerrufe (14 Tage nach dem Erstkauf; seit 2.136.0). Wird von default.php eingebunden (Filter «Widerrufe»).
 *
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
$dt = static fn (int $ts): string => $ts ? HTMLHelper::_('date', $ts, 'd.m.Y H:i') : '–';
$chf = static fn (int $c): string => number_format($c / 100, 2, '.', "'");
$wdBadge = ['review' => 'bg-primary', 'processing' => 'bg-warning text-dark', 'manual' => 'bg-danger', 'refunded' => 'bg-success', 'rejected' => 'bg-secondary'];
$all = \Joomla\CMS\Factory::getApplication()->getInput()->getCmd('wd', 'open') === 'all';
?>
<div class="mb-4">
    <h2 class="h4"><?php echo Text::_('COM_TERMINSUCHE_WD_TITLE'); ?></h2>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_WD_HELP'); ?></p>
    <p><a class="btn btn-sm btn-outline-secondary" href="<?php echo $link(['filter' => 'withdrawals', 'wd' => $all ? 'open' : 'all']); ?>"><?php echo Text::_($all ? 'COM_TERMINSUCHE_WD_SHOW_OPEN' : 'COM_TERMINSUCHE_WD_SHOW_ALL'); ?></a></p>
    <?php /* Seit 2.136.1: Aufbewahrung und Löschung. Abgeschlossene Einträge werden nach Ablauf der Frist automatisch gelöscht (Abrechnungslauf, höchstens einmal je 20 Stunden). */ ?>
    <div class="card mb-3">
        <div class="card-body">
            <p class="mb-2"><strong><?php echo Text::_('COM_TERMINSUCHE_WD_KEEP_TITLE'); ?></strong> · <?php echo Text::sprintf('COM_TERMINSUCHE_WD_KEEP_INFO', (int) $this->wdKeepYears); ?></p>
            <?php if ($this->wdExpired > 0) : ?>
            <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.wdPurge'); ?>" method="post" class="d-flex flex-wrap gap-3 align-items-center">
                <div class="form-check"><input class="form-check-input" type="checkbox" name="confirm" value="1" id="wdpurgeok" required>
                    <label class="form-check-label" for="wdpurgeok"><?php echo Text::sprintf('COM_TERMINSUCHE_WD_PURGE_CONFIRM', (int) $this->wdExpired); ?></label></div>
                <button type="submit" class="btn btn-outline-danger"><?php echo Text::_('COM_TERMINSUCHE_WD_PURGE'); ?></button>
                <?php echo HTMLHelper::_('form.token'); ?>
            </form>
            <?php else : ?>
            <p class="text-muted small mb-0"><?php echo Text::_('COM_TERMINSUCHE_WD_PURGE_NONE'); ?></p>
            <?php endif; ?>
        </div>
    </div>
    <?php if (!$this->withdrawals) : ?>
        <div class="alert alert-info"><?php echo Text::_('COM_TERMINSUCHE_WD_NONE'); ?></div>
    <?php endif; ?>
    <?php foreach ($this->withdrawals as $w) :
        $o = (array) ($w['order'] ?? []); $b = (array) ($o['billing'] ?? []); $id = (int) $w['seq'];
        $open = in_array($w['status'], ['review', 'processing', 'manual'], true); ?>
    <div class="card mb-3">
        <div class="card-header d-flex flex-wrap gap-2 align-items-center">
            <strong><?php echo $h($w['order_number']); ?></strong>
            <span><?php echo $h(strtoupper((string) ($o['plan'] ?? ''))) . ' · CHF ' . $chf((int) $w['amount']); ?></span>
            <span class="badge <?php echo $wdBadge[$w['status']] ?? 'bg-secondary'; ?>"><?php echo Text::_('COM_TERMINSUCHE_WD_STATE_' . strtoupper((string) $w['status'])); ?></span>
            <?php if ($w['reason'] === 'repeat_email' || $w['reason'] === 'repeat_pay') : ?><span class="badge bg-warning text-dark"><?php echo Text::_('COM_TERMINSUCHE_WD_REASON_' . strtoupper((string) $w['reason'])); ?></span><?php endif; ?>
            <span class="ms-auto small text-muted"><?php echo Text::sprintf('COM_TERMINSUCHE_WD_AT', $dt((int) $w['created_at'])); ?></span>
        </div>
        <div class="card-body">
            <dl class="row mb-3">
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_CUSTOMER'); ?></dt>
                <dd class="col-sm-9"><?php echo $h(\FreiLine\Component\Terminsuche\Administrator\Core\LicenseService::customerName($b)); ?> · <?php echo $h($b['email'] ?? ''); ?><br>
                    <small class="text-muted"><?php echo $h(trim(($b['street'] ?? '') . ' ' . ($b['nr'] ?? '') . ', ' . ($b['zip'] ?? '') . ' ' . ($b['city'] ?? '') . ' ' . ($b['country'] ?? ''))); ?></small></dd>
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_WD_PAYMENT'); ?></dt>
                <dd class="col-sm-9"><?php echo $h($o['provider'] ?? ''); ?> · <?php echo Text::_('COM_TERMINSUCHE_WD_TX'); ?> <code><?php echo $h($w['tx_ref'] !== '' ? $w['tx_ref'] : '–'); ?></code>
                    · <?php echo Text::sprintf('COM_TERMINSUCHE_WD_PAID_ON', $dt((int) ($o['paid_at'] ?? 0))); ?></dd>
                <dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_WD_LICENSE'); ?></dt>
                <dd class="col-sm-9"><a href="<?php echo Route::_('index.php?option=com_terminsuche&view=license&seq=' . (int) $w['license_seq']); ?>">#<?php echo (int) $w['license_seq']; ?></a>
                    · <?php echo $h(($w['lic']['status'] ?? '')); ?></dd>
                <?php if ((string) $w['note'] !== '') : ?><dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_WD_NOTE'); ?></dt><dd class="col-sm-9"><?php echo $h($w['note']); ?></dd><?php endif; ?>
                <?php if ((int) $w['decided_at'] > 0) : ?><dt class="col-sm-3"><?php echo Text::_('COM_TERMINSUCHE_WD_DECIDED'); ?></dt><dd class="col-sm-9"><?php echo $h($dt((int) $w['decided_at']) . ' · ' . $w['decided_by'] . ($w['refund_ref'] !== '' ? ' · ' . $w['refund_ref'] : '')); ?></dd><?php endif; ?>
            </dl>
            <?php if ($w['status'] === 'processing' && (int) $w['created_at'] < time() - 900) : ?>
                <div class="alert alert-danger"><?php echo Text::_('COM_TERMINSUCHE_WD_STUCK'); ?></div>
            <?php endif; ?>
            <?php if ($w['status'] === 'review') : ?>
            <div class="row g-3">
                <div class="col-lg-5">
                    <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.wdApprove'); ?>" method="post">
                        <input type="hidden" name="id" value="<?php echo $id; ?>">
                        <div class="form-check mb-2"><input class="form-check-input" type="checkbox" name="confirm" value="1" id="wdok<?php echo $id; ?>" required>
                            <label class="form-check-label" for="wdok<?php echo $id; ?>"><?php echo Text::sprintf('COM_TERMINSUCHE_WD_CONFIRM', $chf((int) $w['amount'])); ?></label></div>
                        <button type="submit" class="btn btn-success"><?php echo Text::_('COM_TERMINSUCHE_WD_APPROVE'); ?></button>
                        <?php echo HTMLHelper::_('form.token'); ?>
                    </form>
                </div>
                <div class="col-lg-7">
                    <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.wdReject'); ?>" method="post">
                        <input type="hidden" name="id" value="<?php echo $id; ?>">
                        <label class="form-label" for="wdr<?php echo $id; ?>"><?php echo Text::_('COM_TERMINSUCHE_WD_REASON_LABEL'); ?></label>
                        <input class="form-control mb-2" type="text" name="reason" id="wdr<?php echo $id; ?>" maxlength="200">
                        <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_WD_REJECT_HELP'); ?></p>
                        <button type="submit" class="btn btn-outline-danger"><?php echo Text::_('COM_TERMINSUCHE_WD_REJECT'); ?></button>
                        <?php echo HTMLHelper::_('form.token'); ?>
                    </form>
                </div>
            </div>
            <?php elseif ($w['status'] === 'manual') : ?>
            <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.wdRefunded'); ?>" method="post" class="row g-2 align-items-end">
                <input type="hidden" name="id" value="<?php echo $id; ?>">
                <div class="col-md-6"><label class="form-label" for="wdref<?php echo $id; ?>"><?php echo Text::_('COM_TERMINSUCHE_WD_REF_LABEL'); ?></label>
                    <input class="form-control" type="text" name="ref" id="wdref<?php echo $id; ?>" maxlength="100"></div>
                <div class="col-md-6"><button type="submit" class="btn btn-success"><?php echo Text::_('COM_TERMINSUCHE_WD_MARK_REFUNDED'); ?></button></div>
                <?php echo HTMLHelper::_('form.token'); ?>
            </form>
            <?php elseif (in_array($w['status'], ['refunded', 'rejected'], true)) : ?>
            <details>
                <summary class="btn btn-outline-danger btn-sm"><?php echo Text::_('COM_TERMINSUCHE_WD_DELETE'); ?></summary>
                <form action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.wdDelete'); ?>" method="post" class="mt-3">
                    <input type="hidden" name="id" value="<?php echo $id; ?>">
                    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_WD_DELETE_HELP'); ?></p>
                    <div class="form-check mb-2"><input class="form-check-input" type="checkbox" name="confirm" value="1" id="wddel<?php echo $id; ?>" required>
                        <label class="form-check-label" for="wddel<?php echo $id; ?>"><?php echo Text::_('COM_TERMINSUCHE_WD_DELETE_CONFIRM'); ?></label></div>
                    <button type="submit" class="btn btn-danger"><?php echo Text::_('COM_TERMINSUCHE_WD_DELETE_GO'); ?></button>
                    <?php echo HTMLHelper::_('form.token'); ?>
                </form>
            </details>
            <?php endif; ?>
        </div>
    </div>
    <?php endforeach; ?>
</div>
