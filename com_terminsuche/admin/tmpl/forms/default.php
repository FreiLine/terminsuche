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

/** @var \FreiLine\Component\Terminsuche\Administrator\View\Forms\HtmlView $this */
$fmt = fn (int $ts) => $ts ? HTMLHelper::_('date', $ts, 'd.m.Y H:i') : '–';
$pages = (int) ceil(max(1, $this->total) / $this::PER_PAGE);
$link = fn (array $q) => Route::_('index.php?option=com_terminsuche&view=forms&' . http_build_query($q));
?>
<form action="<?php echo Route::_('index.php?option=com_terminsuche&view=forms'); ?>" method="post" name="adminForm" id="adminForm">
    <div class="d-flex flex-wrap gap-2 mb-3">
        <?php foreach (['all', 'open', 'closed', 'import'] as $f) : ?>
            <a class="btn btn-sm <?php echo $this->filter === $f ? 'btn-primary' : 'btn-outline-secondary'; ?>" href="<?php echo $link(['filter' => $f]); ?>"><?php echo Text::_('COM_TERMINSUCHE_FILTER_' . strtoupper($f)); ?></a>
        <?php endforeach; ?>
        <span class="ms-auto text-muted align-self-center"><?php echo Text::sprintf('COM_TERMINSUCHE_FORMS_COUNT', (int) $this->total); ?></span>
    </div>
    <?php if (!$this->items) : ?>
        <div class="alert alert-info"><?php echo Text::_('COM_TERMINSUCHE_FORMS_EMPTY'); ?></div>
    <?php else : ?>
    <table class="table table-striped">
        <thead><tr>
            <th class="w-1 text-center"><?php echo HTMLHelper::_('grid.checkall'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_ID'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_STATUS'); ?></th>
            <th class="text-end"><?php echo Text::_('COM_TERMINSUCHE_COL_RESPONSES'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_CREATED'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_EXPIRES'); ?></th>
            <th><?php echo Text::_('COM_TERMINSUCHE_COL_SOURCE'); ?></th>
        </tr></thead>
        <tbody>
        <?php foreach ($this->items as $i => $it) : ?>
            <tr>
                <td class="text-center"><?php echo HTMLHelper::_('grid.id', $i, $it['id']); ?></td>
                <td><code><?php echo htmlspecialchars($it['id'], ENT_QUOTES); ?></code></td>
                <td><?php echo $it['closed'] ? '<span class="badge bg-secondary">' . Text::_('COM_TERMINSUCHE_STATUS_CLOSED') . '</span>' : '<span class="badge bg-success">' . Text::_('COM_TERMINSUCHE_STATUS_OPEN') . '</span>'; ?></td>
                <td class="text-end"><?php echo (int) $it['responses_count']; ?></td>
                <td><?php echo $fmt((int) $it['created_at']); ?></td>
                <td><?php echo $fmt((int) $it['expires_at']); ?></td>
                <td><?php echo $it['source'] === 'import' ? Text::_('COM_TERMINSUCHE_SOURCE_IMPORT') : Text::_('COM_TERMINSUCHE_SOURCE_NEW'); ?></td>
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
    <p class="text-muted small"><?php echo Text::_('COM_TERMINSUCHE_FORMS_NOTE'); ?></p>
    <input type="hidden" name="task" value="">
    <input type="hidden" name="boxchecked" value="0">
    <?php echo HTMLHelper::_('form.token'); ?>
</form>
