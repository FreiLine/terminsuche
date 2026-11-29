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

/** @var \FreiLine\Component\Terminsuche\Administrator\View\Dashboard\HtmlView $this */
$s = $this->stats;
$tiles = [
    ['COM_TERMINSUCHE_STAT_POLLS', $s['polls']],
    ['COM_TERMINSUCHE_STAT_POLLS_OPEN', $s['polls_open']],
    ['COM_TERMINSUCHE_STAT_VOTES', $s['votes']],
    ['COM_TERMINSUCHE_STAT_POLLS_30D', $s['polls_30d']],
    ['COM_TERMINSUCHE_STAT_EXPIRE_30D', $s['expire_30d']],
    ['COM_TERMINSUCHE_STAT_FORMS', $s['forms']],
    ['COM_TERMINSUCHE_STAT_RESPONSES', $s['responses']],
    ['COM_TERMINSUCHE_STAT_ACCOUNTS', $s['accounts']],
];
?>
<div class="container-fluid">
    <p class="lead"><?php echo Text::_('COM_TERMINSUCHE_DASHBOARD_INTRO'); ?></p>
    <div class="row g-3 mb-4">
        <?php foreach ($tiles as [$label, $value]) : ?>
            <div class="col-6 col-md-3">
                <div class="card h-100"><div class="card-body">
                    <div class="fs-2 fw-bold"><?php echo (int) $value; ?></div>
                    <div class="text-muted"><?php echo Text::_($label); ?></div>
                </div></div>
            </div>
        <?php endforeach; ?>
    </div>
    <?php /* Seit 2.135.0: Wartungshinweis – Ein/Aus mit Ablaufzeit. Nur Zeitpunkt wird gespeichert, Texte fest in allen 5 Sprachen (common.js). */
    $nu = (int) ($this->notice['until'] ?? 0); $nmax = (int) ($this->notice['max'] ?? 1440); ?>
    <div class="card mb-4" id="ts-notice-card"><div class="card-body">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <h2 class="h5 mb-0"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_TITLE'); ?></h2>
            <?php if ($nu > 0) : ?>
                <span class="badge bg-warning text-dark"><?php echo Text::sprintf('COM_TERMINSUCHE_NOTICE_STATE_ON', HTMLHelper::_('date', $nu, 'd.m.Y H:i'), max(1, (int) ceil(($nu - time()) / 60))); ?></span>
            <?php else : ?>
                <span class="badge bg-secondary"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_STATE_OFF'); ?></span>
            <?php endif; ?>
        </div>
        <p class="mb-2"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_HINT'); ?></p>
        <p class="small text-muted"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_PREVIEW'); ?></p>
        <?php if ($this->canAdmin) : ?>
        <form method="post" action="<?php echo Route::_('index.php?option=com_terminsuche'); ?>" class="mb-2">
            <input type="hidden" name="task" value="tools.noticeOn">
            <?php echo HTMLHelper::_('form.token'); ?>
            <fieldset class="mb-2">
                <legend class="form-label fs-6 mb-1"><?php echo Text::_($nu > 0 ? 'COM_TERMINSUCHE_NOTICE_QUICK_RESET' : 'COM_TERMINSUCHE_NOTICE_QUICK'); ?></legend>
                <div class="d-flex flex-wrap gap-2">
                    <?php foreach ([15, 30, 60, 120] as $q) : ?>
                        <button class="btn btn-outline-primary" type="submit" name="minutes" value="<?php echo $q; ?>" formnovalidate><?php echo Text::sprintf('COM_TERMINSUCHE_NOTICE_MIN', $q); ?></button>
                    <?php endforeach; ?>
                </div>
            </fieldset>
            <label class="form-label" for="ts-notice-min"><?php echo Text::sprintf('COM_TERMINSUCHE_NOTICE_CUSTOM', $nmax); ?></label>
            <div class="d-flex flex-wrap gap-2 align-items-start">
                <input class="form-control" style="max-width:9rem" type="number" inputmode="numeric" id="ts-notice-min" name="minutes_custom" min="1" max="<?php echo $nmax; ?>" step="1" value="45" required>
                <button class="btn btn-primary" type="submit"><?php echo Text::_($nu > 0 ? 'COM_TERMINSUCHE_NOTICE_BTN_RESET' : 'COM_TERMINSUCHE_NOTICE_BTN_ON'); ?></button>
            </div>
        </form>
        <?php if ($nu > 0) : ?>
        <form method="post" action="<?php echo Route::_('index.php?option=com_terminsuche'); ?>">
            <input type="hidden" name="task" value="tools.noticeOff">
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn btn-outline-danger" type="submit"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_BTN_OFF'); ?></button>
        </form>
        <?php endif; ?>
        <?php endif; ?>
        <p class="small text-muted mt-2 mb-0"><?php echo Text::_('COM_TERMINSUCHE_NOTICE_NOTE'); ?></p>
    </div></div>
    <div class="row g-3 mb-4">
    <div class="col-md-6"><div class="card h-100"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_LEGACY_TITLE'); ?></h2>
        <?php if (!$this->legacy['exists']) : ?>
            <p class="mb-0 text-muted"><?php echo Text::_('COM_TERMINSUCHE_LEGACY_NONE'); ?></p>
        <?php else : ?>
            <p><?php echo Text::sprintf('COM_TERMINSUCHE_LEGACY_PENDING_ALL', (int) $this->legacy['pending'], (int) $this->legacy['forms'], (int) $this->legacy['accounts']); ?></p>
            <p class="small text-muted"><?php echo Text::_('COM_TERMINSUCHE_LEGACY_HINT'); ?></p>
            <?php if ($this->canAdmin && ($this->legacy['pending'] + $this->legacy['forms'] + $this->legacy['accounts']) > 0) : ?>
            <form method="post" action="<?php echo Route::_('index.php?option=com_terminsuche'); ?>">
                <input type="hidden" name="task" value="tools.import">
                <?php echo HTMLHelper::_('form.token'); ?>
                <button class="btn btn-primary" type="submit"><?php echo Text::_('COM_TERMINSUCHE_LEGACY_IMPORT_BTN'); ?></button>
            </form>
            <?php endif; ?>
        <?php endif; ?>
    </div></div></div>
    <div class="col-md-6"><div class="card h-100"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_MANAGE_TITLE'); ?></h2>
        <p class="d-flex flex-wrap gap-2">
            <a class="btn btn-outline-primary" href="<?php echo Route::_('index.php?option=com_terminsuche&view=polls'); ?>"><?php echo Text::_('COM_TERMINSUCHE_MENU_POLLS'); ?></a>
            <a class="btn btn-outline-primary" href="<?php echo Route::_('index.php?option=com_terminsuche&view=forms'); ?>"><?php echo Text::_('COM_TERMINSUCHE_MENU_FORMS'); ?></a>
        </p>
        <?php if ($this->canDelete) : ?>
        <form method="post" action="<?php echo Route::_('index.php?option=com_terminsuche'); ?>">
            <input type="hidden" name="task" value="tools.cleanup">
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn btn-outline-secondary" type="submit"><?php echo Text::_('COM_TERMINSUCHE_CLEANUP_BTN'); ?></button>
        </form>
        <p class="small text-muted mt-2 mb-0"><?php echo Text::_('COM_TERMINSUCHE_CLEANUP_HINT'); ?></p>
        <?php endif; ?>
    </div></div></div>
    </div>
    <div class="card mb-4"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_MON_TITLE'); ?></h2>
        <?php $mon = $this->monitor; $last = $mon['last'] ?? []; ?>
        <?php if (empty($mon['enabled'])) : ?>
            <p class="text-muted"><?php echo Text::_('COM_TERMINSUCHE_MON_OFF'); ?></p>
        <?php elseif (empty($last)) : ?>
            <p class="text-muted"><?php echo Text::_('COM_TERMINSUCHE_MON_NEVER'); ?></p>
        <?php else : ?>
            <?php if (empty($last['items'])) : ?><p class="text-muted"><?php echo Text::_('COM_TERMINSUCHE_MON_NO_ITEMS'); ?></p><?php endif; ?>
            <?php foreach ($last['items'] ?? [] as $it) : $cls = $it['level'] === 2 ? 'bg-danger' : ($it['level'] === 1 ? 'bg-warning' : 'bg-success'); ?>
                <div class="mb-3">
                    <div class="d-flex justify-content-between"><strong><?php echo htmlspecialchars($it['label'], ENT_QUOTES); ?></strong>
                        <span><?php echo \FreiLine\Component\Terminsuche\Administrator\Core\Monitor::fmt((int) $it['used']); ?> / <?php echo \FreiLine\Component\Terminsuche\Administrator\Core\Monitor::fmt((int) $it['limit']); ?> (<?php echo (float) $it['pct']; ?> %) – <?php echo Text::_('COM_TERMINSUCHE_MON_LEVEL_' . (int) $it['level']); ?></span></div>
                    <div class="progress" role="progressbar" aria-valuenow="<?php echo (int) $it['pct']; ?>" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar <?php echo $cls; ?>" style="width:<?php echo min(100, (float) $it['pct']); ?>%"></div></div>
                    <?php if ($it['note'] !== '') : ?><div class="small text-muted"><?php echo htmlspecialchars($it['note'], ENT_QUOTES); ?></div><?php endif; ?>
                </div>
            <?php endforeach; ?>
            <p class="small text-muted"><?php echo Text::sprintf('COM_TERMINSUCHE_MON_LAST', HTMLHelper::_('date', (int) $last['at'], 'd.m.Y H:i')); ?></p>
        <?php endif; ?>
        <?php if (!empty($mon['enabled']) && trim((string) $mon['email']) === '') : ?><p class="small text-warning"><?php echo Text::_('COM_TERMINSUCHE_MON_NOMAIL'); ?></p><?php endif; ?>
        <?php if (!empty($mon['enabled'])) : ?>
            <p class="small mb-1"><?php echo !empty($mon['cron']) ? Text::_('COM_TERMINSUCHE_MON_CRON') . ' <code class="user-select-all">' . htmlspecialchars($mon['cron'], ENT_QUOTES) . '</code>' : Text::_('COM_TERMINSUCHE_MON_CRON_OFF'); ?></p>
        <?php endif; ?>
        <?php if ($this->canAdmin && !empty($mon['enabled'])) : ?>
        <form method="post" action="<?php echo Route::_('index.php?option=com_terminsuche'); ?>" class="d-flex flex-wrap gap-2 mt-2">
            <?php echo HTMLHelper::_('form.token'); ?>
            <button class="btn btn-outline-primary" type="submit" name="task" value="tools.monitorRun"><?php echo Text::_('COM_TERMINSUCHE_MON_RUN_BTN'); ?></button>
            <button class="btn btn-outline-secondary" type="submit" name="task" value="tools.monitorTest"><?php echo Text::_('COM_TERMINSUCHE_MON_TEST_BTN'); ?></button>
        </form>
        <?php endif; ?>
    </div></div>
    <div class="card mb-4"><div class="card-body">
        <h2 class="h5"><?php echo Text::_('COM_TERMINSUCHE_COOKIES_TITLE'); ?></h2>
        <p class="mb-0">
            <?php if (!$this->plugin['enabled']) : ?>
                <span class="badge bg-danger"><?php echo Text::_('COM_TERMINSUCHE_COOKIES_PLUGIN_OFF'); ?></span>
            <?php elseif ($this->plugin['mode'] === 'block') : ?>
                <span class="badge bg-success"><?php echo Text::_('COM_TERMINSUCHE_COOKIES_MODE_BLOCK'); ?></span>
            <?php else : ?>
                <span class="badge bg-warning text-dark"><?php echo Text::_('COM_TERMINSUCHE_COOKIES_MODE_REPORT'); ?></span>
            <?php endif; ?>
            <?php echo Text::_('COM_TERMINSUCHE_COOKIES_HINT'); ?>
        </p>
    </div></div>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_ZK_NOTE'); ?></p>
</div>
