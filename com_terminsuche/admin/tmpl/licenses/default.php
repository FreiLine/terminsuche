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

/** @var \FreiLine\Component\Terminsuche\Administrator\View\Licenses\HtmlView $this */
$h = static fn ($s): string => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$fmt = fn (int $ts) => $ts ? (LicenseService::isUnlimited($ts) ? Text::_('COM_TERMINSUCHE_UNLIMITED') : HTMLHelper::_('date', $ts, 'd.m.Y')) : '–';
$isAdmin = (bool) \Joomla\CMS\Factory::getApplication()->getIdentity()->authorise('core.admin', 'com_terminsuche');
$manual = static fn (array $it): ?array => (json_decode((string) $it['billing'], true) ?: [])['manual'] ?? null;
$pages = (int) ceil(max(1, $this->total) / $this::PER_PAGE);
$link = fn (array $q) => Route::_('index.php?option=com_terminsuche&view=licenses&' . http_build_query($q));
$chf = fn (int $c) => number_format($c / 100, 2, '.', "'");
$badge = ['active' => 'bg-success', 'pending' => 'bg-warning text-dark', 'grace' => 'bg-warning text-dark', 'expired' => 'bg-secondary', 'blocked' => 'bg-danger'];
?>
<?php if ($isAdmin) : ?>
<details class="card mb-3">
    <summary class="card-header"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_TITLE'); ?></summary>
    <form class="card-body" action="<?php echo Route::_('index.php?option=com_terminsuche&task=orders.issue'); ?>" method="post">
        <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_HELP'); ?></p>
        <div class="row g-3">
            <div class="col-sm-6 col-lg-3"><label class="form-label" for="issue_plan"><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PLAN'); ?></label>
                <select class="form-select" id="issue_plan" name="issue_plan">
                    <option value="org" selected><?php echo Text::_('COM_TERMINSUCHE_PLAN_ORG'); ?></option>
                    <option value="team"><?php echo Text::_('COM_TERMINSUCHE_PLAN_TEAM'); ?></option>
                    <option value="pro"><?php echo Text::_('COM_TERMINSUCHE_PLAN_PRO'); ?></option>
                </select></div>
            <div class="col-sm-6 col-lg-2"><label class="form-label" for="issue_seats"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_SEATS'); ?></label>
                <input class="form-control" type="number" id="issue_seats" name="issue_seats" min="1" max="500" value="1"></div>
            <div class="col-sm-6 col-lg-3"><label class="form-label" for="issue_until"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_UNTIL'); ?></label>
                <input class="form-control" type="date" id="issue_until" name="issue_until"><div class="form-text"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_UNTIL_HELP'); ?></div></div>
            <div class="col-sm-6 col-lg-4"><label class="form-label" for="issue_kind"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_KIND'); ?></label>
                <select class="form-select" id="issue_kind" name="issue_kind">
                    <option value="partner"><?php echo Text::_('COM_TERMINSUCHE_KIND_PARTNER'); ?></option>
                    <option value="gift"><?php echo Text::_('COM_TERMINSUCHE_KIND_GIFT'); ?></option>
                    <option value="test"><?php echo Text::_('COM_TERMINSUCHE_KIND_TEST'); ?></option>
                    <option value="other"><?php echo Text::_('COM_TERMINSUCHE_KIND_OTHER'); ?></option>
                </select></div>
            <div class="col-lg-6"><label class="form-label" for="issue_reason"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_REASON'); ?> *</label>
                <input class="form-control" type="text" id="issue_reason" name="issue_reason" maxlength="200" required></div>
            <div class="col-sm-6 col-lg-3"><label class="form-label" for="issue_company"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_COMPANY'); ?></label>
                <input class="form-control" type="text" id="issue_company" name="issue_company" maxlength="120"></div>
            <div class="col-sm-6 col-lg-3"><label class="form-label" for="issue_name"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_NAME'); ?></label>
                <input class="form-control" type="text" id="issue_name" name="issue_name" maxlength="120"></div>
            <div class="col-sm-6 col-lg-4"><label class="form-label" for="issue_email"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_EMAIL'); ?></label>
                <input class="form-control" type="email" id="issue_email" name="issue_email" maxlength="190"></div>
            <div class="col-sm-6 col-lg-2"><label class="form-label" for="issue_lang"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_LANG'); ?></label>
                <select class="form-select" id="issue_lang" name="issue_lang"><option value="de">DE</option><option value="ch">CH</option><option value="fr">FR</option><option value="it">IT</option><option value="en">EN</option></select></div>
            <div class="col-lg-6 d-flex align-items-end"><div class="form-check"><input class="form-check-input" type="checkbox" id="issue_mail" name="issue_mail" value="1"><label class="form-check-label" for="issue_mail"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_MAIL'); ?></label></div></div>
        </div>
        <?php echo HTMLHelper::_('form.token'); ?>
        <button class="btn btn-primary mt-3" type="submit"><?php echo Text::_('COM_TERMINSUCHE_ISSUE_BTN'); ?></button>
    </form>
</details>
<?php endif; ?>
<form action="<?php echo Route::_('index.php?option=com_terminsuche&view=licenses'); ?>" method="post" name="adminForm" id="adminForm">
    <?php if (!$this->items) : ?>
        <div class="alert alert-info"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_EMPTY'); ?></div>
    <?php else : ?>
    <table class="table table-striped">
        <thead><tr>
            <th class="w-1 text-center"><?php echo HTMLHelper::_('grid.checkall'); ?></th>
            <th>#</th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_PLAN'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_STATUS'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_UNTIL'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_RENEW'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_ORDERS_COL_CUSTOMER'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_LASTPAID'); ?></th>
            <th class="text-end"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_COL_PAIDSUM'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_CREATED'); ?></th>
        </tr></thead>
        <tbody>
        <?php foreach ($this->items as $i => $it) : $st = $this->svc->state($it); ?>
            <tr>
                <td class="text-center"><?php echo HTMLHelper::_('grid.id', $i, (int) $it['seq']); ?></td>
                <td><a href="<?php echo Route::_('index.php?option=com_terminsuche&view=license&seq=' . (int) $it['seq']); ?>"><?php echo (int) $it['seq']; ?></a></td>
                <td><?php echo ($manual($it) ? '<span class="badge bg-info text-dark">' . $h(Text::_('COM_TERMINSUCHE_KIND_' . strtoupper((string) ($manual($it)['kind'] ?? 'other')))) . '</span> ' : '') . $h(strtoupper($it['plan'])) . (\in_array($it['plan'], ['team', 'org'], true) ? ' (' . (int) $it['seats'] . ')' : '') . ' · ' . Text::_($it['period'] === 'year' ? 'COM_TERMINSUCHE_ORDERS_YEAR' : 'COM_TERMINSUCHE_ORDERS_MONTH'); ?></td>
                <td><span class="badge <?php echo $badge[$st] ?? 'bg-secondary'; ?>"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_ST_' . strtoupper($st)); ?></span></td>
                <td><?php echo $fmt((int) $it['valid_until']); ?></td>
                <td><?php echo (int) $it['auto_renew'] === 1 ? Text::_('JYES') : Text::_('JNO'); ?></td>
                <td><a href="<?php echo Route::_('index.php?option=com_terminsuche&view=license&seq=' . (int) $it['seq']); ?>"><?php echo $h(\FreiLine\Component\Terminsuche\Administrator\Core\LicenseService::customerName(json_decode((string) $it['billing'], true) ?: []) ?: $it['email']); ?></a><br><small class="text-muted"><?php echo $h($it['email']); ?></small><?php echo (int) $it['open_n'] > 0 ? ' <span class="badge bg-warning text-dark">' . Text::_('COM_TERMINSUCHE_LICENSES_OPEN_INVOICE') . '</span>' : ''; ?></td>
                <td><?php echo $fmt((int) $it['last_paid']); ?></td>
                <td class="text-end"><?php echo $chf((int) $it['paid_sum']); ?></td>
                <td><?php echo $fmt((int) $it['created_at']); ?></td>
            </tr>
        <?php endforeach; ?>
        </tbody>
    </table>
    <?php if ($pages > 1) : ?>
        <nav><ul class="pagination">
            <?php for ($n = 1; $n <= $pages; $n++) : ?>
                <li class="page-item <?php echo $n === $this->page ? 'active' : ''; ?>"><a class="page-link" href="<?php echo $link(['page' => $n]); ?>"><?php echo $n; ?></a></li>
            <?php endfor; ?>
        </ul></nav>
    <?php endif; ?>
    <?php endif; ?>
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_LICENSES_NOTE'); ?></p>
    <input type="hidden" name="task" value="">
    <input type="hidden" name="boxchecked" value="0">
    <?php echo HTMLHelper::_('form.token'); ?>
</form>
