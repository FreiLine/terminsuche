<?php
/**
 * terminsuche – Vorlage «Premium-Funktionen» (Frontend, seit 2.38.0).
 * Texte: Service/FeaturesTexts.php (DE, CH, FR, IT, EN). Die Vergleichstabelle nutzt echte Tabellen-Auszeichnung
 * (Spaltenköpfe, Zeilenköpfe); Haken haben einen Textersatz für Screenreader.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\FeaturesTexts;

/** @var \FreiLine\Component\Terminsuche\Site\View\Features\HtmlView $this */
$h = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$t = $this->t;
$premium = (string) ($this->links['premium'] ?? '#');
$termin  = (string) ($this->links['termin'] ?? '/');
?>
<div class="tsu-premium tsu-features" id="tsuFeatures" data-lang="<?php echo $h($this->current); ?>">

  <header class="pm-hero">
    <div class="pm-top"><span class="pm-badge"><?php echo $h($t['badge']); ?></span></div>
    <h1><?php echo $h($t['h1']); ?></h1>
    <p class="pm-lede"><?php echo $h($t['lede']); ?></p>
  </header>

  <section class="pm-acc" aria-labelledby="ftAccT">
    <span class="pm-badge pm-badge--star"><?php echo $h($t['accBadge']); ?></span>
    <h2 id="ftAccT"><?php echo $h($t['accTitle']); ?></h2>
    <p><?php echo $h($t['accText']); ?></p>
    <div class="pm-acc-actions">
      <a class="pm-btn pm-btn--main" href="<?php echo $h($premium); ?>#bestellen"><?php echo $h($t['accBtn']); ?></a>
      <a class="pm-btn pm-btn--ghost" href="<?php echo $h($premium); ?>"><?php echo $h($t['plansBtn']); ?></a>
    </div>
  </section>

  <section class="ft-ben" aria-labelledby="ftBenT">
    <h2 id="ftBenT"><?php echo $h($t['benTitle']); ?></h2>
    <div class="ft-grid">
<?php foreach ($t['ben'] as $i => $b) : ?>
      <article class="ft-card<?php echo $i === 7 ? ' ft-card--note' : ''; ?>">
        <?php echo \FreiLine\Component\Terminsuche\Site\Service\PremiumIcons::svg(['palette', 'calendar', 'copy', 'question', 'clip', 'clock', 'team', 'shield'][$i] ?? 'pro'); ?>
        <h3><?php echo $h($b[0]); ?></h3>
        <p><?php echo $h($b[1]); ?></p>
      </article>
<?php endforeach; ?>
    </div>
  </section>

  <section class="ft-cmp" aria-labelledby="ftCmpT">
    <h2 id="ftCmpT"><?php echo $h($t['tabTitle']); ?></h2>
    <p class="pm-lead"><?php echo $h($t['tabLead']); ?></p>
    <div class="ft-scroll" role="region" aria-labelledby="ftCmpT" tabindex="0">
      <table class="ft-table">
        <thead>
          <tr><th scope="col"><span class="ft-sr"><?php echo $h($t['tabTitle']); ?></span></th>
<?php foreach ($t['cols'] as $ci => $c) : ?>
            <th scope="col"<?php echo $ci === 1 ? ' class="ft-rec"' : ''; ?>><?php echo $h($c); ?></th>
<?php endforeach; ?>
          </tr>
        </thead>
<?php foreach ($t['groups'] as $gi => $g) : ?>
        <tbody>
          <tr class="ft-group"><th scope="colgroup" colspan="5"><?php echo $h($g[0]); ?></th></tr>
<?php foreach ($g[1] as $ri => $label) :
    $flags = FeaturesTexts::FLAGS[$gi][$ri] ?? '0000'; ?>
          <tr>
            <th scope="row"><?php echo $h($label); ?></th>
<?php for ($k = 0; $k < 4; $k++) : $on = ($flags[$k] ?? '0') === '1'; ?>
            <td class="<?php echo $on ? 'ft-yes' : 'ft-no'; ?><?php echo $k === 1 ? ' ft-rec' : ''; ?>"><span aria-hidden="true"><?php echo $on ? '✓' : '–'; ?></span><span class="ft-sr"><?php echo $h($on ? $t['yes'] : $t['no']); ?></span></td>
<?php endfor; ?>
          </tr>
<?php endforeach; ?>
        </tbody>
<?php endforeach; ?>
      </table>
    </div>
    <p class="pm-note"><?php echo $h($t['tabNote']); ?></p>
  </section>

  <section class="ft-cta" aria-labelledby="ftCtaT">
    <h2 id="ftCtaT"><?php echo $h($t['ctaTitle']); ?></h2>
    <p><?php echo $h($t['ctaText']); ?></p>
    <div class="pm-acc-actions">
      <a class="pm-btn pm-btn--main" href="<?php echo $h($premium); ?>#bestellen"><?php echo $h($t['accBtn']); ?></a>
      <a class="pm-btn pm-btn--ghost" href="<?php echo $h($termin); ?>"><?php echo $h($t['freeBtn']); ?></a>
    </div>
  </section>

</div>
