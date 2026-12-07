<?php
/**
 * terminsuche – Vorlage «Premium» (Frontend, seit 2.20.0).
 *
 * Texte: Sprachdatei COM_TERMINSUCHE_P_DE_* / _P_CH_* (Overrides möglich).
 * Beide Sprachen stehen im Markup; die Umschaltung (DE/CH) macht premium.js.
 * Ohne JavaScript bleibt Deutsch sichtbar.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
\defined('_JEXEC') or die;

/** @var \FreiLine\Component\Terminsuche\Site\View\Premium\HtmlView $this */

$h = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

/** Text in der Sprache der Adresse (seit 2.23.0; zuvor beide Sprachen im Markup, Umschaltung per Skript) */
$cur = $this->current;
$tx = fn(string $key): string => (string) ($this->texts[$cur][$key] ?? $this->texts['de'][$key] ?? '');
$l = function (string $key, array $repl = []) use ($h, $tx): string {
    $t = $tx($key);
    foreach ($repl as $from => $to) $t = str_replace('{' . $from . '}', $to, $t);
    return $h($t);
};

/** Funktionsliste: Einträge sind durch «|» getrennt */
$list = function (string $key) use ($h, $tx): string {
    $out = '<ul class="pm-feat">';
    foreach (explode('|', $tx($key)) as $t) {
        if (trim($t) === '') continue;
        $out .= '<li>' . $h($t) . '</li>';
    }
    return $out . '</ul>';
};

/** Bestelladresse je Plan; nur http(s) oder absolute Pfade, sonst leer */
$buy = function (string $plan): string {
    $u = (string) ($this->urls['checkout'] ?? '');
    if ($u === '' || !preg_match('#\A(https://|/)#', $u)) return '';
    return str_replace('{plan}', rawurlencode($plan), $u);
};

/** Bestell-Button: Pro/Team/Organisation öffnen das Bestellformular (seit 2.24.0); sonst Bestelladresse oder deaktiviert */
$cta = function (string $plan) use ($l, $h, $buy): string {
    if ($this->orderReady && ($plan === 'pro' || $plan === 'team' || $plan === 'org')) { // seit 2.65.0: Organisation online bestellbar
        return '<a class="pm-btn pm-btn--main" href="#bestellen" data-plan="' . $h($plan) . '" data-order="1">' . $l('ctaBuy') . '</a>';
    }
    $url = $this->enabled ? $buy($plan) : '';
    if ($url !== '') {
        return '<a class="pm-btn pm-btn--main" href="' . $h($url) . '" rel="nofollow">' . $l('ctaBuy') . '</a>';
    }
    if ($plan === 'org' && $this->orderReady) {
        $c = (string) ($this->urls['contact'] ?? '');
        if ($c !== '' && preg_match('#\A(https://|/)#', $c)) return '<a class="pm-btn pm-btn--ghost" href="' . $h($c) . '">' . $l('ctaContact') . '</a>';
        return '<a class="pm-btn pm-btn--ghost" href="#" data-mail="1">' . $l('ctaContact') . '</a>';
    }
    return '<button type="button" class="pm-btn pm-btn--off" disabled aria-disabled="true">' . $l('ctaSoon') . '</button>';
};

/** Text Bestellformular / «Mein Abo» */
$o = fn(string $k): string => $h((string) ($this->ot[$k] ?? ''));
// Seit 2.135.6: Beschriftung des AGB-Häkchens; {agb} wird zum Link auf die AGB-Seite der Sprache (neuer Tab, rel=noopener). Texte sind bereits maskiert.
$termsLabel = str_replace('{agb}', '<a href="' . $h((string) $this->termsUrl) . '" target="_blank" rel="noopener">' . $o('termsLink') . '</a>', $o('terms'));

$pr = $this->prices;
$mo = $this->monthly;
$bt = $this->bt;
$ic = fn(string $n): string => \FreiLine\Component\Terminsuche\Site\Service\PremiumIcons::svg($n);
$btx = fn(string $k, array $r = []): string => $h(str_replace(array_map(fn($x) => '{' . $x . '}', array_keys($r)), array_values($r), (string) ($bt[$k] ?? '')));
$contact = (string) ($this->urls['contact'] ?? '');
?>
<div class="tsu-premium" id="tsuPremium" data-bill="year" data-club="0" data-clubpage="<?php echo $this->clubPage ? '1' : '0'; ?>" data-lang="<?php echo $h($cur); ?>"<?php if ($this->orderReady) : ?> data-api="<?php echo $h($this->apiUrl); ?>" data-site="<?php echo $h($cur); ?>" data-api-form="<?php echo $h($this->apiFormUrl); ?>" data-account="<?php echo $h((string) ($this->urls['account'] ?? '')); ?>"<?php if ($this->online) : ?> data-online="1"<?php endif; ?><?php if ($this->accReq) : ?> data-acc-req="1"<?php endif; ?><?php endif; ?>>

  <header class="pm-hero">
    <div class="pm-top">
      <span class="pm-badge"><?php echo $l('badge'); ?></span>
    </div>
    <h1><?php echo $l('h1'); ?></h1>
    <p class="pm-lede"><?php echo $l('lede'); ?></p>
  </header>

  <!-- 2.39.0: Umschalter Jährlich/Monatlich; ohne JavaScript bleibt er verborgen und es gelten die Jahrespreise -->
  <div class="pm-bill" id="pmBill" hidden>
    <div class="pm-seg" role="group" aria-label="<?php echo $btx('label'); ?>">
      <button type="button" data-bill="year" aria-pressed="true"><?php echo $btx('year'); ?> <span class="pm-save"><?php echo $btx('free'); ?></span></button>
      <button type="button" data-bill="month" aria-pressed="false"><?php echo $btx('month'); ?></button>
    </div>
    <p class="pm-bill-hint"><?php echo $btx('hint'); ?></p>
<?php if ($this->clubPage) : ?>
    <!-- 2.50.0/2.50.1: Kundenkategorie Verein (−16.9 %, nur Jahresabo mit QR-Rechnung) – nur auf /preise-vereine -->
    <div class="pm-seg" role="group" aria-label="<?php echo $btx('clubLabel'); ?>">
      <button type="button" data-club="0" aria-pressed="true"><?php echo $btx('clubNo'); ?></button>
      <button type="button" data-club="1" aria-pressed="false"><?php echo $btx('clubYes'); ?> <span class="pm-save"><?php echo $btx('clubSave'); ?></span></button>
    </div>
<?php endif; ?>
<?php /* Seit 2.64.2: separater Hinweis «Monatliche Zahlung ist mit der QR-Rechnung nicht möglich» entfernt (Payrexx ist vorerst das einzige Zahlungsmittel).
         Wieder einsetzbar: <p class="pm-bill-hint pm-warn" id="pmMonthHint" role="status" hidden><?php echo $btx('monthHint'); ?></p> (Text 'monthHint' bleibt in PremiumBillingTexts; premium.js toleriert das fehlende Element). */ ?>
  </div>

  <section class="pm-plans" aria-label="Pläne">

    <article class="pm-card">
      <?php echo $ic('free'); ?>
      <h2><?php echo $l('planFree'); ?></h2>
      <p class="pm-tag"><?php echo $l('tagFree'); ?></p>
      <p class="pm-price"><span class="pm-val"><?php echo $l('priceFree'); ?></span></p>
      <?php echo $list('featFree'); ?>
      <a class="pm-btn pm-btn--ghost" href="<?php echo $h((string) ($this->urls['termin'] ?? '/')); ?>"><?php echo $l('ctaFree'); ?></a>
    </article>

    <article class="pm-card pm-card--rec">
      <span class="pm-rec"><?php echo $l('recommended'); ?></span>
      <?php echo $ic('pro'); ?>
      <h2><?php echo $l('planPro'); ?></h2>
      <p class="pm-tag"><?php echo $l('tagPro'); ?></p>
      <p class="pm-price pm-y"><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($pr['pro']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
<?php if ($this->clubPage && $this->club['pro'] !== '') : ?>
      <p class="pm-price pm-c" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($this->club['pro']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
<?php endif; ?>
<?php if ($mo['pro'] !== '') : ?>
      <p class="pm-price pm-m" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($mo['pro']); ?></span> <span class="pm-unit"><?php echo $btx('perMonth'); ?></span></p>
      <p class="pm-alt pm-m" hidden><?php echo $btx('yearBill', ['y' => $pr['pro']]); ?></p>
<?php endif; ?>
      <?php echo $list('featPro'); ?>
      <?php echo $cta('pro'); ?>
    </article>

    <article class="pm-card">
      <?php echo $ic('team'); ?>
      <h2><?php echo $l('planTeam'); ?></h2>
      <p class="pm-tag"><?php echo $l('tagTeam'); ?></p>
      <!-- Seit 2.65.0: 2 Konten inklusive, jedes weitere Konto separat (bis 10 Konten) -->
      <p class="pm-price pm-y"><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($pr['team']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
      <p class="pm-alt pm-y"><?php echo $btx('inclTeam', ['x' => $pr['teamExtra'], 'u' => $bt['perYearU'] ?? '']); ?></p>
<?php if ($this->clubPage && $this->club['team'] !== '') : ?>
      <p class="pm-price pm-c" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($this->club['team']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
<?php if ($this->club['teamExtra'] !== '') : ?>
      <p class="pm-alt pm-c" hidden><?php echo $btx('inclTeam', ['x' => $this->club['teamExtra'], 'u' => $bt['perYearU'] ?? '']); ?></p>
<?php endif; ?>
<?php endif; ?>
<?php if ($mo['team'] !== '' && $mo['teamExtra'] !== '') : ?>
      <p class="pm-price pm-m" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($mo['team']); ?></span> <span class="pm-unit"><?php echo $btx('perMonth'); ?></span></p>
      <p class="pm-alt pm-m" hidden><?php echo $btx('inclTeam', ['x' => $mo['teamExtra'], 'u' => $bt['perMonth'] ?? '']); ?></p>
<?php endif; ?>
      <?php echo $list('featTeam'); ?>
      <?php echo $cta('team'); ?>
    </article>

    <article class="pm-card">
      <?php echo $ic('org'); ?>
      <h2><?php echo $l('planOrg'); ?></h2>
      <p class="pm-tag"><?php echo $l('tagOrg'); ?></p>
      <p class="pm-price pm-y"><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($pr['org']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
      <p class="pm-alt pm-y"><?php echo $btx('inclOrg', ['x' => $pr['orgExtra'], 'u' => $bt['perYearU'] ?? '']); ?></p>
<?php if ($this->clubPage && $this->club['org'] !== '') : ?>
      <p class="pm-price pm-c" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($this->club['org']); ?></span> <span class="pm-unit"><?php echo $l('perYear'); ?></span></p>
<?php if ($this->club['orgExtra'] !== '') : ?>
      <p class="pm-alt pm-c" hidden><?php echo $btx('inclOrg', ['x' => $this->club['orgExtra'], 'u' => $bt['perYearU'] ?? '']); ?></p>
<?php endif; ?>
<?php endif; ?>
<?php if ($mo['org'] !== '' && $mo['orgExtra'] !== '') : ?>
      <p class="pm-price pm-m" hidden><span class="pm-cur"><?php echo $l('cur'); ?></span> <span class="pm-val"><?php echo $h($mo['org']); ?></span> <span class="pm-unit"><?php echo $btx('perMonth'); ?></span></p>
      <p class="pm-alt pm-m" hidden><?php echo $btx('inclOrg', ['x' => $mo['orgExtra'], 'u' => $bt['perMonth'] ?? '']); ?></p>
<?php endif; ?>
      <?php echo $list('featOrg'); ?>
      <?php echo $cta('org'); ?>
    </article>

  </section>
  <p class="pm-note"><?php echo $l('priceNote'); ?></p>

<?php if ($this->orderReady) : ?>
  <!-- Bestellung per Rechnung mit QR-Zahlteil (seit 2.24.0). Keine Cookies, keine externen Skripte. -->
  <section class="pm-order" id="bestellen" aria-labelledby="pmOrderT">
    <h2 id="pmOrderT"><?php echo $o('orderTitle'); ?></h2>
    <p class="pm-lead"><?php echo $o($this->online ? 'orderLeadPay' : 'orderLead'); ?></p>
<?php if ($this->online) : ?>
    <p class="pm-done" id="pmPayNote" role="status" tabindex="-1" hidden data-ok="<?php echo $o('payOk'); ?>" data-failed="<?php echo $o('payFailed'); ?>" data-cancel="<?php echo $o('payCancel'); ?>" data-closed="<?php echo $o('payClosed'); ?>"></p>
<?php endif; ?>
    <!-- Seit 2.81.0: Kontowahl vor der Bestellung. Anmelden/Registrieren läuft über die Konto-Seite (inkl. 2FA, mit oder ohne E-Mail) und führt automatisch hierher zurück. -->
    <div class="pm-acc" id="pmAcc" data-e-user="<?php echo $o('accErrUser'); ?>" data-e-mail="<?php echo $o('accErrMail'); ?>" data-e-pwshort="<?php echo $o('accErrPwShort'); ?>" data-e-pwmatch="<?php echo $o('accErrPwMatch'); ?>" data-e-taken="<?php echo $o('accErrTaken'); ?>" data-e-login="<?php echo $o('accErrLogin'); ?>" data-e-rate="<?php echo $o('accErrRate'); ?>" data-e-net="<?php echo $o('accErrNet'); ?>" data-creating="<?php echo $o('accCreating'); ?>">
      <fieldset class="pm-accset"><legend><?php echo $o('accChoiceT'); ?></legend>
<?php if ($this->accReq) : /* Seit 2.137.0: Konto-Pflicht – kein «ohne Konto», Standard = Konto anlegen (BACKWARD COMPATIBILITY: Option acc_required = Nein zeigt wieder die bisherige Auswahl) */ ?>
        <p class="pm-note pm-accreq"><?php echo $o('accReqLead'); ?></p>
        <label class="pm-accopt"><input type="radio" name="accMode" value="new" checked><span><strong><?php echo $o('accNew'); ?></strong><small><?php echo $o('accNewReqD'); ?></small></span></label>
        <label class="pm-accopt"><input type="radio" name="accMode" value="login"><span><strong><?php echo $o('accLogin'); ?></strong><small><?php echo $o('accLoginReqD'); ?></small></span></label>
<?php else : ?>
        <label class="pm-accopt"><input type="radio" name="accMode" value="guest" checked><span><strong><?php echo $o('accGuest'); ?></strong><small><?php echo $o('accGuestD'); ?></small></span></label>
        <label class="pm-accopt"><input type="radio" name="accMode" value="new"><span><strong><?php echo $o('accNew'); ?></strong><small><?php echo $o('accNewD'); ?></small></span></label>
        <label class="pm-accopt"><input type="radio" name="accMode" value="login"><span><strong><?php echo $o('accLogin'); ?></strong><small><?php echo $o('accLoginD'); ?></small></span></label>
<?php endif; ?>
      </fieldset>
      <p class="pm-err" id="pmAccErr" role="alert" hidden></p>
      <button type="button" class="pm-btn pm-btn--main" id="pmAccNext"><?php echo $o('accNext'); ?></button>
    </div>
    <!-- Seit 2.82.0: bestehendes Konto – Anmeldung direkt hier (Zwei-Faktor-Konten werden zur Konto-Seite weitergeleitet) -->
    <form class="pm-acc pm-acclogin" id="pmAccLogin" novalidate hidden>
      <h3><?php echo $o('accLoginH'); ?></h3>
      <label class="pm-f"><span><?php echo $o('accLoginUser'); ?></span><input type="text" id="pmLoginUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"></label>
      <label class="pm-f"><span><?php echo $o('accLoginPw'); ?></span><input type="password" id="pmLoginPw" autocomplete="current-password" maxlength="200"></label>
      <p class="pm-err" id="pmLoginErr" role="alert" hidden></p>
      <p class="pm-note" id="pmLoginMfa" role="status" hidden><?php echo $o('accMfa'); ?></p>
      <div class="pm-acc-actions"><button type="submit" class="pm-btn pm-btn--main" id="pmLoginBtn" data-sending="<?php echo $o('sending'); ?>"><?php echo $o('accLoginBtn'); ?></button>
      <button type="button" class="pm-btn" id="pmLoginBack"><?php echo $o('accBack'); ?></button></div>
    </form>
    <!-- Seit 2.82.0: Konto ohne E-Mail – Wiederherstellungscode vor der Zahlung bestätigen -->
    <div class="pm-acc pm-accrec" id="pmAccRec" hidden>
      <h3><?php echo $o('accRecH'); ?></h3>
      <p><?php echo $o('accRecText'); ?></p>
      <p class="pm-key" id="pmRecCode" data-copied="<?php echo $o('accRecCopied'); ?>"></p>
      <label class="pm-check"><input type="checkbox" id="pmRecOk"> <span><?php echo $o('accRecOk'); ?></span></label>
      <div class="pm-acc-actions"><button type="button" class="pm-btn" id="pmRecCopy"><?php echo $o('accRecCopy'); ?></button>
      <button type="button" class="pm-btn pm-btn--main" id="pmRecGo" disabled><?php echo $o('accRecGo'); ?></button></div>
    </div>
    <p class="pm-accbanner" id="pmAccBanner" role="status" hidden data-tpl="<?php echo $o('accBanner'); ?>" data-new="<?php echo $o('accNew'); ?>"><span id="pmAccBannerText"></span> <button type="button" class="pm-linkbtn" id="pmAccChange"><?php echo $o('accChange'); ?></button></p>
    <form id="pmOrderForm" novalidate>
      <div class="pm-grid">
        <label class="pm-f"><span><?php echo $o('plan'); ?></span>
          <select name="plan" id="pmPlan"><option value="pro"><?php echo $o('planPro'); ?></option><option value="team"><?php echo $o('planTeam'); ?></option><option value="org"><?php echo $o('planOrg'); ?></option></select></label>
        <label class="pm-f" id="pmSeatsWrap" hidden><span><?php echo $o('seats'); ?></span>
          <input type="number" name="seats" id="pmSeats" min="2" max="10" value="2" inputmode="numeric"></label>
<?php if ($this->clubPage) : ?>
        <label class="pm-check pm-w2"><input type="checkbox" name="club" id="pmClub"> <span><?php echo $o('club'); ?></span></label>
        <!-- Seit 2.88.0: Vereinsbestellung mit manueller Freigabe – Vereinsname und Nachweis (Link) sind Pflicht; die Zahlung wird nur reserviert -->
        <div class="pm-w2 pm-clubfs" id="pmClubFs" hidden>
          <label class="pm-f"><span><?php echo $o('clubName'); ?></span><input name="clubname" maxlength="100" autocomplete="off"></label>
          <label class="pm-f"><span><?php echo $o('clubProof'); ?></span><input name="clubproof" type="text" inputmode="url" maxlength="300" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://"></label>
          <p class="pm-note"><?php echo $o('clubNote'); ?></p>
        </div>
<?php endif; ?>
        <fieldset class="pm-f pm-per"><legend><?php echo $o('period'); ?></legend>
          <label><input type="radio" name="period" value="year" checked> <?php echo $o('periodYear'); ?></label>
          <label><input type="radio" name="period" value="month"> <?php echo $o('periodMonth'); ?></label></fieldset>
      </div>
      <p class="pm-quote" id="pmQuote" aria-live="polite"></p>
      <p class="pm-err" id="pmMonthBlock" role="status" hidden><?php echo $o('monthBlocked'); ?></p>
      <h3><?php echo $o('billTitle'); ?></h3>
      <div class="pm-grid">
        <label class="pm-f pm-w2"><span><?php echo $o('company'); ?></span><input name="company" maxlength="70" autocomplete="organization"></label>
        <label class="pm-f pm-w2"><span><?php echo $o('name'); ?></span><input name="name" required maxlength="70" autocomplete="name"></label>
        <label class="pm-f pm-w2"><span><?php echo $o('street'); ?></span><input name="street" required maxlength="70" autocomplete="address-line1"></label>
        <label class="pm-f"><span><?php echo $o('nr'); ?></span><input name="nr" maxlength="16"></label>
        <label class="pm-f"><span><?php echo $o('zip'); ?></span><input name="zip" required maxlength="10" autocomplete="postal-code"></label>
        <label class="pm-f pm-w2"><span><?php echo $o('city'); ?></span><input name="city" required maxlength="35" autocomplete="address-level2"></label>
        <label class="pm-f"><span><?php echo $o('country'); ?></span>
          <select name="country"><option value="CH">CH</option><option value="LI">LI</option><option value="DE">DE</option><option value="AT">AT</option><option value="FR">FR</option><option value="IT">IT</option></select></label>
        <label class="pm-f pm-w2"><span><?php echo $o('email'); ?></span><input type="email" name="email" required maxlength="120" autocomplete="email"></label>
        <input type="text" name="website" tabindex="-1" autocomplete="off" class="pm-hp" aria-hidden="true">
      </div>
      <p class="pm-note pm-accmail" id="pmAccMail" role="status" hidden><?php echo $o('accMailNeed'); ?></p>
      <!-- Seit 2.82.0: Konto anlegen direkt bei der Bestellung (Konto wird vor der Zahlung erstellt) -->
      <fieldset class="pm-accnew" id="pmAccNew" hidden>
        <legend><?php echo $o('accNewH'); ?></legend>
<?php if ($this->accReq) : ?>
        <p class="pm-note pm-accreq-note" id="pmAccReqNote"><?php echo $o('accReqNote'); ?></p>
<?php endif; ?>
        <div class="pm-acctype" id="pmAccType"<?php if ($this->accReq) : ?> hidden<?php endif; ?>>
          <label class="pm-accopt"><input type="radio" name="accType" value="mail" checked><span><strong><?php echo $o('accTypeMail'); ?></strong><small><?php echo $o('accTypeMailD'); ?></small></span></label>
          <label class="pm-accopt"><input type="radio" name="accType" value="zk"><span><strong><?php echo $o('accTypeZk'); ?></strong><small><?php echo $o('accTypeZkD'); ?></small></span></label>
        </div>
        <label class="pm-f" id="pmUserWrap" hidden><span><?php echo $o('accUser'); ?></span><input type="text" id="pmAccUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40"></label>
        <div class="pm-grid">
          <label class="pm-f"><span><?php echo $o('accPw'); ?></span><input type="password" id="pmAccPw" autocomplete="new-password" maxlength="200"></label>
          <label class="pm-f"><span><?php echo $o('accPw2'); ?></span><input type="password" id="pmAccPw2" autocomplete="new-password" maxlength="200"></label>
        </div>
        <p class="pm-note"><?php echo $o('accPwNote'); ?></p>
      </fieldset>
      <label class="pm-check"><input type="checkbox" name="accept" required> <span><?php echo $o('accept'); ?></span></label>
      <?php /* Seit 2.135.6: AGB-Häkchen (nicht vorangekreuzt; der Server verlangt «terms»). Der Link öffnet in neuem Tab, damit die Eingaben erhalten bleiben. */ ?>
      <label class="pm-check"><input type="checkbox" name="terms" required aria-required="true"> <span><?php echo $termsLabel; ?></span></label>
      <p class="pm-note"><?php echo $o('vatNote'); ?></p>
      <?php /* Seit 2.145.0: Hinweis zur Standardstufe über dem Button, Schieberegler nur noch als Option am Formularende (für Profis). */ ?>
      <p class="pm-note pm-cshint" id="pmComfortHint" aria-live="polite" hidden data-on="<?php echo $o('comfortHintOn'); ?>" data-max="<?php echo $o('comfortHintMax'); ?>"<?php if ($this->accReq) : /* Seit 2.150.1 */ ?> data-maxmail="<?php echo $o('comfortHintMaxMail'); ?>"<?php endif; ?>></p>
      <p class="pm-err" id="pmErr" role="alert" hidden></p>
      <button type="submit" class="pm-btn pm-btn--main" id="pmSubmit" data-sending="<?php echo $o('sending'); ?>"><?php echo $o('submit'); ?></button>
      <details class="cs-nerd pm-nerd" id="pmNerd" hidden>
        <summary><?php echo $o('nerdTitle'); ?></summary>
          <div class="comfort-box" id="pmComfort" hidden
              data-t-comfort="<?php echo $o('sliderComfort'); ?>" data-s-comfort="<?php echo $o('sliderComfortSub'); ?>" data-n-comfort="<?php echo $o('sliderComfortNote'); ?>" data-d-comfort="<?php echo $o('comfortDescComfort'); ?>"
              data-t-max="<?php echo $o('sliderMax'); ?>" data-s-max="<?php echo $o('sliderMaxSub'); ?>" data-d-max="<?php echo $o('comfortDescMax'); ?>"<?php if ($this->accReq) : /* Seit 2.150.0: Abo-Ablauf, «Ultra-sicher» = Konto mit E-Mail ohne Hinterlegung */ ?> data-d-maxmail="<?php echo $o('comfortDescMaxMail'); ?>"<?php endif; ?>>
            <p class="comfort-h" id="pmComfortH"><?php echo $o('comfortH'); ?></p>
            <!-- Seit 2.14.0: grafischer Schieberegler «Super-sicher ↔ Ultra-sicher». Wert 0 = Maximaler Datenschutz, 1 = Komfort (Standard seit 2.14.1). -->
            <div class="cs-hero" aria-hidden="true">
              <div class="cs-shield-wrap">
                <span class="cs-ring r1"></span><span class="cs-ring r2"></span><span class="cs-ring r3"></span><span class="cs-shock"></span>
                <span class="cs-sparks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
                <svg class="cs-shield" viewBox="0 0 64 72" width="96" height="108" focusable="false">
                  <defs><linearGradient id="pmcsg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cs-a)"/><stop offset="1" stop-color="var(--cs-b)"/></linearGradient></defs>
                  <path class="cs-sh-body" d="M32 3 57 12v21c0 17-10.5 29.5-25 36C17.500 62.500 7 50 7 33V12z" fill="url(#pmcsg)"/>
                  <path class="cs-sh-shine" d="M32 3 57 12v10C46 20 38 14 32 3z" fill="#fff" opacity=".18"/>
                  <g class="cs-ic cs-ic-lock" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="21" y="32" width="22" height="16" rx="4" fill="#fff" fill-opacity=".18"/><path d="M25.500 32v-5a6.500 6.500 0 0 1 13 0v5"/><circle cx="32" cy="40" r="1.800" fill="#fff"/></g>
                  <g class="cs-ic cs-ic-mail" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="29" width="26" height="19" rx="4" fill="#fff" fill-opacity=".18"/><path d="m21 33 11 8 11-8"/></g>
                </svg>
              </div>
              <div class="cs-state"><strong id="pmComfortState"></strong><span id="pmComfortStateSub"></span><em id="pmComfortStateNote" class="cs-note"></em></div>
            </div>
            <div class="cs-control">
              <span class="cs-end cs-end-l" ><?php echo $o('sliderComfort'); ?></span>
              <div class="cs-track-wrap">
                <div class="cs-track" aria-hidden="true"><span class="cs-fill"></span><span class="cs-thumb"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2.500 20 5.500v6c0 5-3.400 8.800-8 10.500-4.600-1.700-8-5.500-8-10.500v-6z" fill="currentColor"/></svg></span></div>
                <input type="range" id="pmComfortSlider" min="0" max="1" step="1" value="1" aria-labelledby="pmComfortH" aria-describedby="pmComfortDesc">
              </div>
              <span class="cs-end cs-end-r" ><?php echo $o('sliderMax'); ?></span>
            </div>
            <p class="comfort-desc" id="pmComfortDesc" aria-live="polite"></p>
          </div>
      </details>
    </form>
    <div class="pm-done" id="pmDone" hidden tabindex="-1"<?php if ($this->online) : ?> data-def="<?php echo $o('doneTextDef'); ?>" data-wait="<?php echo $o('payWait'); ?>" data-paid-title="<?php echo $o('paidTitle'); ?>" data-paid-text="<?php echo $o('paidText'); ?>" data-paid-my="<?php echo $o('paidMy'); ?>" data-nokey="<?php echo $o('payNoKey'); ?>" data-title="<?php echo $o('doneTitle'); ?>" data-review-title="<?php echo $o('clubReviewTitle'); ?>" data-review-text="<?php echo $o('clubReviewText'); ?>" data-closed-text="<?php echo $o('clubClosedText'); ?>"<?php endif; ?>>
      <h3 id="pmDoneTitle"><?php echo $o('doneTitle'); ?></h3>
      <p class="pm-ok" id="pmAccSaved" role="status" hidden data-ok="<?php echo $o('accSaved'); ?>" data-fail="<?php echo $o('accSaveFail'); ?>"></p>
      <p id="pmDoneText" data-tpl="<?php echo $o('doneText'); ?>"<?php if ($this->online) : ?> data-tpl-pay="<?php echo $o('doneTextPay'); ?>"<?php endif; ?>></p>
      <p id="pmDoneMail" data-yes="<?php echo $o('doneMail'); ?>" data-no="<?php echo $o('doneNoMail'); ?>"></p>
      <div id="pmKeyBox">
      <p class="pm-keylbl"><?php echo $o('keyLabel'); ?></p>
      <p class="pm-key" id="pmKey"></p>
      <p class="pm-note"><?php echo $o('keyWarn'); ?></p>
      <!-- Seit 2.128.0: Verwaltungscode (nur für den Käufer; Vierergruppen) -->
      <div id="pmAdmBox" hidden>
        <p class="pm-keylbl"><?php echo $o('admLabel'); ?></p>
        <p class="pm-key" id="pmAdm"></p>
        <p class="pm-note"><?php echo $o('admWarn'); ?></p>
      </div>
      </div>
<?php if ($this->online) : ?>
      <p><a class="pm-btn pm-btn--main" id="pmPay" href="#" hidden><?php echo $o('payBtn'); ?></a></p>
<?php /* Seit 2.64.2: separater Hinweis «Rechnung auch per Überweisung mit QR-Zahlteil bezahlen» entfernt (Payrexx ist vorerst das einzige Zahlungsmittel).
         Wieder einsetzbar: <p class="pm-note" id="pmPayAlt" hidden><?php echo $o('payAlt'); ?></p> (Text 'payAlt' bleibt in PremiumOrderTexts; premium.js toleriert das fehlende Element). */ ?>
<?php endif; ?>
      <a class="pm-btn pm-btn--ghost" id="pmInvoice" href="#" target="_blank" rel="noopener"><?php echo $o('invoiceBtn'); ?></a>
    </div>
  </section>

  <section class="pm-my" id="mein-abo" aria-labelledby="pmMyT">
    <h2 id="pmMyT"><?php echo $o('myTitle'); ?></h2>
    <p class="pm-lead"><?php echo $o('myLead'); ?></p>
<?php if ($this->accReq) : /* Seit 2.137.0: Hinweis für Bestandskunden – ohne Konto kein Passwort-Reset; erscheint nur, wenn in diesem Tab kein Konto angemeldet ist (premium.js) */ ?>
    <div class="pm-acchint" id="pmAboAcc" hidden>
      <strong><?php echo $o('aboAccH'); ?></strong>
      <p><?php echo $o('aboAccText'); ?></p>
      <a class="pm-btn" id="pmAboAccBtn" href="<?php echo $h((string) ($this->urls['account'] ?? '')); ?>"><?php echo $o('aboAccBtn'); ?></a>
    </div>
<?php endif; ?>
    <form id="pmMyForm" novalidate>
      <label class="pm-f"><span><?php echo $o('keyField'); ?></span><input name="key" id="pmMyKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></label>
      <?php /* Seit 2.128.0: Verwaltungscode – optional zum Anzeigen, Pflicht zum Kündigen und Erweitern (prüft der Server) */ ?>
      <label class="pm-f"><span><?php echo $o('admField'); ?></span><input name="adminCode" id="pmMyAdm" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" aria-describedby="pmMyAdmHint pmMyErr"></label>
      <button type="submit" class="pm-btn pm-btn--ghost"><?php echo $o('check'); ?></button>
    </form>
    <p class="pm-note pm-fieldhint" id="pmMyAdmHint"><?php echo $o('admFieldHint'); /* 2.128.1: Hilfetext statt langer Beschriftung */ ?></p>
    <p class="pm-err" id="pmMyErr" role="alert" hidden></p>
    <dl class="pm-my-res" id="pmMyRes" hidden
        data-l-plan="<?php echo $o('lPlan'); ?>" data-l-state="<?php echo $o('lState'); ?>" data-l-until="<?php echo $o('lUntil'); ?>" data-l-renew="<?php echo $o('lRenew'); ?>"
        data-st-pending="<?php echo $o('st_pending'); ?>" data-st-active="<?php echo $o('st_active'); ?>" data-st-grace="<?php echo $o('st_grace'); ?>" data-st-expired="<?php echo $o('st_expired'); ?>" data-st-blocked="<?php echo $o('st_blocked'); ?>"
        data-renew-on="<?php echo $o('renewOn'); ?>" data-renew-off="<?php echo $o('renewOff'); ?>" data-cancel="<?php echo $o('cancelBtn'); ?>" data-resume="<?php echo $o('resumeBtn'); ?>"
        data-saved-off="<?php echo $o('savedOff'); ?>" data-saved-on="<?php echo $o('savedOn'); ?>"
        data-plan-pro="<?php echo $o('planPro'); ?>" data-plan-team="<?php echo $o('planTeam'); ?>" data-plan-org="<?php echo $o('planOrg'); ?>" data-unlimited="<?php echo $o('unlimited'); ?>" data-per-year="<?php echo $o('periodYear'); ?>" data-per-month="<?php echo $o('periodMonth'); ?>"></dl>
    <p class="pm-ok" id="pmMyOk" role="status" tabindex="-1" hidden></p>
    <button type="button" class="pm-btn pm-btn--ghost" id="pmMyToggle" hidden></button>
    <!-- Seit 2.128.0: Verwaltungscode an die Rechnungsadresse senden (fehlt bei Lizenzen von vor 2.128.0 oder verloren); Bestätigung im Bereich -->
    <div class="pm-adm" id="pmAdmTools" hidden>
      <p class="pm-note" id="pmAdmMissing" hidden><?php echo $o('admMissing'); ?></p>
      <button type="button" class="pm-linkbtn" id="pmAdmLost" aria-expanded="false" aria-controls="pmAdmAsk"><?php echo $o('admLost'); ?></button>
      <div class="pm-adm-ask" id="pmAdmAsk" hidden>
        <p class="pm-note"><?php echo $o('admSendAsk'); ?></p>
        <div class="pm-adm-acts">
          <button type="button" class="pm-btn pm-btn--ghost" id="pmAdmSend" data-sending="<?php echo $o('sending'); ?>"><?php echo $o('admSendBtn'); ?></button>
          <button type="button" class="pm-linkbtn" id="pmAdmNo"><?php echo $o('admSendNo'); ?></button>
        </div>
      </div>
      <p class="pm-ok" id="pmAdmSent" role="status" tabindex="-1" hidden><?php echo $o('admSent'); ?></p>
    </div>
    <?php /* Seit 2.136.0: 14-tägiges Widerrufsrecht (Skripte: withdraw.js + premium.js). Erscheint nur nach «Abo prüfen» mit gültigem Verwaltungscode, wenn der Server «berechtigt» meldet. */ ?>
    <div class="pm-wdr" id="pmWdr" hidden></div>
<?php if ($this->orderReady) : ?>
    <!-- Seit 2.65.0: Konten nachträglich hinzufügen (Team bis 10 Konten, Organisation ohne Obergrenze); Rechnung anteilig bis Laufzeitende -->
    <form class="pm-ext" id="pmExt" novalidate hidden
        data-quote="<?php echo $o('extQuote'); ?>" data-done="<?php echo $o('extDone'); ?>" data-done-pay="<?php echo $o('extDonePay'); ?>">
      <h3><?php echo $o('extTitle'); ?></h3>
      <p class="pm-lead"><?php echo $o('extLead'); ?></p>
      <label class="pm-f"><span><?php echo $o('extSeats'); ?></span><input type="number" id="pmExtSeats" min="3" max="10" inputmode="numeric"></label>
      <p class="pm-quote" id="pmExtQuote" aria-live="polite"></p>
      <label class="pm-check"><input type="checkbox" id="pmExtAccept"> <span><?php echo $o('extAccept'); ?></span></label>
      <label class="pm-check"><input type="checkbox" id="pmExtTerms" aria-required="true"> <span><?php echo $termsLabel; ?></span></label>
      <p class="pm-err" id="pmExtErr" role="alert" hidden></p>
      <p class="pm-done" id="pmExtDone" role="status" tabindex="-1" hidden></p>
      <button type="submit" class="pm-btn pm-btn--main" id="pmExtBtn" data-sending="<?php echo $o('sending'); ?>"><?php echo $o('extBtn'); ?></button>
      <a class="pm-btn pm-btn--main" id="pmExtPay" href="#" hidden><?php echo $o('payBtn'); ?></a>
      <a class="pm-btn pm-btn--ghost" id="pmExtInvoice" href="#" target="_blank" rel="noopener" hidden><?php echo $o('invoiceBtn'); ?></a>
    </form>
<?php endif; ?>
  </section>
  <!-- Team-Bereich (seit 2.33.0): gemeinsamer, im Browser verschlüsselter Tresor; Skript: team.js -->
  <?php $tmTexts = array_filter($this->ot, static fn($k) => str_starts_with((string) $k, 'tm_'), ARRAY_FILTER_USE_KEY); ?>
  <section class="pm-team" id="team" aria-labelledby="pmTeamT">
    <h2 id="pmTeamT"><?php echo $o('tm_title'); ?></h2>
    <p class="pm-lead"><?php echo $o('tm_lead'); ?></p>
    <div id="pmTeam" data-texts="<?php echo $h((string) json_encode($tmTexts, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP)); ?>">
      <div id="tmStart" hidden>
        <div class="tm-cols">
          <form id="tmCreate" class="tm-card" novalidate>
            <h3><?php echo $o('tm_start_title'); ?></h3>
            <p class="pm-lead"><?php echo $o('tm_start_lead'); ?></p>
            <label class="pm-f"><span><?php echo $o('tm_key'); ?></span><input id="tmKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></label>
            <label class="pm-f"><span><?php echo $o('tm_newname'); ?></span><input id="tmNewName" maxlength="80" autocomplete="off"></label>
            <?php /* Seit 2.128.0: Verwaltungscode nur zum Ersetzen eines bestehenden Team-Bereichs (erscheint bei «exists») */ ?>
            <div id="tmAdmRow" hidden>
              <label class="pm-f"><span><?php echo $o('tm_adm'); ?></span><input id="tmAdm" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" aria-describedby="tmAdmHint tmStartMsg"></label>
              <p class="pm-note" id="tmAdmHint"><?php echo $o('tm_adm_hint'); ?></p>
            </div>
            <button type="submit" class="pm-btn"><?php echo $o('tm_create_btn'); ?></button>
          </form>
          <form id="tmJoin" class="tm-card" novalidate>
            <h3><?php echo $o('tm_join_title'); ?></h3>
            <p class="pm-lead"><?php echo $o('tm_join_lead'); ?></p>
            <label class="pm-f"><span><?php echo $o('tm_link'); ?></span><input id="tmLink" maxlength="600" autocomplete="off" spellcheck="false"></label>
            <button type="submit" class="pm-btn pm-btn--ghost"><?php echo $o('tm_join_btn'); ?></button>
          </form>
        </div>
        <p class="pm-err" id="tmStartMsg" role="alert" hidden></p>
      </div>
      <div id="tmDash" hidden>
        <h3 id="tmHeading"></h3>
        <p class="pm-note" id="tmSeats"></p>
        <p class="pm-err" id="tmLicense" role="alert" hidden></p>
        <form id="tmNameForm" class="tm-inline" novalidate>
          <label class="pm-f"><span><?php echo $o('tm_name'); ?></span><input id="tmName" maxlength="80" autocomplete="off"></label>
          <button type="submit" class="pm-btn pm-btn--ghost tm-ro" id="tmNameBtn"><?php echo $o('tm_name_btn'); ?></button>
        </form>
        <div class="tm-card">
          <strong><?php echo $o('tm_invite'); ?></strong>
          <p class="pm-note"><?php echo $o('tm_invite_warn'); ?> <?php echo $o('tm_privacy'); ?></p>
          <input id="tmInvite" readonly aria-label="<?php echo $o('tm_invite'); ?>">
          <button type="button" class="pm-btn pm-btn--ghost" id="tmCopyInvite"><?php echo $o('tm_copy_invite'); ?></button>
        </div>
        <h3><?php echo $o('tm_items'); ?></h3>
        <p class="pm-note" id="tmEmpty" hidden><?php echo $o('tm_empty'); ?></p>
        <ul class="tm-list" id="tmList"></ul>
        <h3><?php echo $o('tm_brand_title'); ?></h3>
        <div class="tm-card" id="tmBrandBox">
          <p class="pm-note"><?php echo $o('tm_brand_lead'); ?></p>
          <div class="tm-brand">
            <div class="tm-brand-ctl">
              <label class="pm-f"><span><?php echo $o('tm_brand_color'); ?></span><input type="color" id="tmBrandColor" value="#5b43e8"></label>
              <label class="pm-f"><span><?php echo $o('tm_brand_logo'); ?></span><input type="file" id="tmBrandFile" accept="image/png,image/jpeg,image/webp"></label>
              <div class="tm-actions"><button type="button" class="pm-btn pm-btn--ghost tm-ro" id="tmBrandLogoRm" hidden><?php echo $o('tm_brand_logo_rm'); ?></button></div>
            </div>
            <div class="tm-brand-prev" id="tmBrandPrev" aria-hidden="true"><img id="tmBrandLogo" alt="" hidden><span class="tm-brand-pill"><?php echo $o('tm_brand_prev'); ?></span></div>
          </div>
          <div class="tm-actions"><button type="button" class="pm-btn tm-ro" id="tmBrandSave"><?php echo $o('tm_brand_save'); ?></button><button type="button" class="pm-btn pm-btn--ghost tm-ro" id="tmBrandClear"><?php echo $o('tm_brand_clear'); ?></button></div>
          <p class="pm-err" id="tmBrandMsg" role="alert" hidden></p>
        </div>
        <h3><?php echo $o('tm_tpl_title'); ?></h3>
        <p class="pm-note"><?php echo $o('tm_tpl_lead'); ?></p>
        <p class="pm-note" id="tmTplEmpty" hidden><?php echo $o('tm_tpl_empty'); ?></p>
        <ul class="tm-list" id="tmTplList"></ul>
        <form id="tmAddForm" class="tm-card" novalidate>
          <strong><?php echo $o('tm_add_title'); ?></strong>
          <label class="pm-f"><span><?php echo $o('tm_add_name'); ?></span><input id="tmAddTitle" maxlength="150" autocomplete="off"></label>
          <label class="pm-f"><span><?php echo $o('tm_add_link'); ?></span><input id="tmAddLink" maxlength="400" autocomplete="off" spellcheck="false"></label>
          <button type="submit" class="pm-btn pm-btn--ghost tm-ro" id="tmAddBtn"><?php echo $o('tm_add_btn'); ?></button>
        </form>
        <p class="pm-ok" id="tmMsg" role="status" hidden></p>
        <div class="tm-actions">
          <button type="button" class="pm-btn pm-btn--ghost" id="tmReload"><?php echo $o('tm_reload'); ?></button>
          <button type="button" class="pm-btn pm-btn--ghost" id="tmLeave"><?php echo $o('tm_leave'); ?></button>
          <button type="button" class="pm-btn pm-btn--ghost" id="tmDelete"><?php echo $o('tm_delete'); ?></button>
        </div>
      </div>
    </div>
  </section>
  <div id="pmErrs" hidden
<?php foreach (['e_generic','e_bad_email','e_bad_zip','e_accept_required','e_terms_required','e_rate_limited','e_orders_disabled','e_unknown_key','e_bad_field','e_month_unavailable','e_bad_seats','e_seats_unavailable','e_bad_clubname','e_bad_clubproof','e_club_unavailable','e_admin_required','e_admin_invalid','e_admin_is_key','e_admin_missing','e_mail_unavailable','e_update_required','e_no_email','e_acc_required','e_acc_not_comfort','e_acc_mismatch','e_acc_unavailable','e_acc_mfa','e_mail_unverified','priceClub','priceYear','priceMonth','priceMonthNote','priceFlat'] as $k) echo ' data-' . str_replace('_', '-', $k) . '="' . $o($k) . '"'; ?>></div>
<?php endif; ?>

  <section class="pm-why">
    <h2><?php echo $l('whyTitle'); ?></h2>
    <div class="pm-why-grid">
      <div class="pm-why-tile"><?php echo $ic('lock'); ?><h3><?php echo $l('why1Title'); ?></h3><p><?php echo $l('why1Text'); ?></p></div>
      <div class="pm-why-tile"><?php echo $ic('wallet'); ?><h3><?php echo $l('why2Title'); ?></h3><p><?php echo $l('why2Text'); ?></p></div>
      <div class="pm-why-tile"><?php echo $ic('swiss'); ?><h3><?php echo $l('why3Title'); ?></h3><p><?php echo $l('why3Text'); ?></p></div>
    </div>
  </section>

  <section class="pm-faq">
    <h2><?php echo $l('faqTitle'); ?></h2>
<?php for ($i = 1; $i <= 7; $i++) : ?>
    <details>
      <summary><?php echo $l('q' . $i); ?></summary>
      <p><?php echo $l('a' . $i); ?></p>
    </details>
<?php endfor; ?>
    <p class="pm-club-link"><?php if (!$this->clubPage) echo $btx('clubLinkText') . ' '; ?><a href="<?php echo $h($this->clubPage ? (string) ($this->urls['pricing'] ?? '#') : (string) ($this->urls['pricingClub'] ?? '#')); ?>"><?php echo $btx($this->clubPage ? 'clubBackBtn' : 'clubLinkBtn'); ?></a></p>
  </section>


</div>
