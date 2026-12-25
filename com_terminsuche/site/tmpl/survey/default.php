<?php
/**
 * terminsuche – Ansicht «survey».
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BACKWARD COMPATIBILITY: Markup, IDs und Klassen sind unveraendert aus der
 * bisherigen Einzeldatei uebernommen. Aus Joomla kommen nur die Adressen und
 * der Konfigurationsblock «tsu-config».
 */
\defined('_JEXEC') or die;

/** @var \FreiLine\Component\Terminsuche\Site\View\Survey\HtmlView $this */
$links  = $this->links;
$config = $this->configJson;
?>
<header><div class="wrap">
  <a class="logo" href="<?php echo $links['home']; ?>" data-i-title="backHome"><span>termin<em>suche</em></span></a>
  <div class="hdr-right"><a class="btn btn-ghost acc-btn" id="accBtn" href="<?php echo $links['account']; ?>" data-nav></a><?php echo $this->langMenu; ?></div>
</div>
<?php /* seit 2.120.0: Fortschrittsbalken beim Ausfüllen – in der klebenden Kopfzeile, damit er beim Scrollen sichtbar bleibt (Skript: survey.js) */ ?>
<div class="wrap f-prog" id="fProg" hidden><span class="f-prog-step" id="fProgStep" hidden></span><div class="f-prog-track" id="fProgBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-i-aria="fpAria"><span class="f-prog-fill" id="fProgFill"></span></div><span class="f-prog-pct" id="fProgPct" aria-hidden="true"></span></div>
</header>

<main class="wrap" id="main">

  <!-- Start -->
  <section id="viewStart" hidden>
    <!-- Beta-Hinweis: seit 2.6.0 wie in der Terminsuche auf der Startansicht -->
    <?php /* seit 2.142.0: Beta-Hinweis nur auf Testserver und Entwicklungsadressen, nicht auf den Live-Domains. BACKWARD COMPATIBILITY: Markup, IDs und Klassen des Hinweises unverändert. */
if (!\FreiLine\Component\Terminsuche\Site\Service\Lang::isLiveHost(\Joomla\CMS\Uri\Uri::getInstance()->getHost())) : ?>
<aside class="beta-notice" role="status">
      <span class="beta-icon tsi tsi-flask" aria-hidden="true"></span>
      <span><span data-i="betaNotice"></span> <a id="betaMail" href="<?php echo htmlspecialchars((string) ($links['feedback'] ?? '#'), ENT_QUOTES); ?>" data-i="betaMailLabel"></a></span>
    </aside>
<?php endif; ?>
    <div class="hero">
      <span class="badge" data-i="startBadge"></span>
      <h1 data-i="startH1"></h1>
      <p class="lede" data-i="startLede"></p>
      <button class="btn btn-accent" id="btnStart" data-i="ctaCreate"></button>
    </div>
    <div class="steps reveal">
      <div tabindex="0"><b>1</b><span data-i="step1"></span></div>
      <div tabindex="0"><b>2</b><span data-i="step2"></span></div>
      <div tabindex="0"><b>3</b><span data-i="step3"></span></div>
    </div>
    <!-- Seit 2.6.0: Funktionskarten wie in der Terminsuche -->
    <section class="features reveal" aria-labelledby="fFeaturesTitle">
      <div class="features-head">
        <h2 id="fFeaturesTitle" data-i="featuresTitle"></h2>
        <p data-i="featuresIntro"></p>
      </div>
      <div class="feature-grid">
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg></div>
          <h3 data-i="featureTypesTitle"></h3><p data-i="featureTypesText"></p>
        </article>
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></div>
          <h3 data-i="featurePrivateTitle"></h3><p data-i="featurePrivateText"></p>
        </article>
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/><path d="m14 7 3-3 3 3M17 4v7"/></svg></div>
          <h3 data-i="featureResultsTitle"></h3><p data-i="featureResultsText"></p>
        </article>
      </div>
      <div class="server-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="M9 12l2 2 4-4"/></svg><span data-i="serverNote"></span></div>
    </section>
    <!-- Seit 2.38.0: Premium-Funktionen auf der Startseite (klar gekennzeichnet, optional) -->
    <section class="home-prem reveal" aria-labelledby="homePremS">
      <span class="pro-badge" data-i="homePremBadge"></span>
      <h2 id="homePremS" data-i="homePremTitle"></h2>
      <p data-i="homePremLead"></p>
      <ul class="home-prem-list"><li data-i="homePremI1"></li><li data-i="homePremI2"></li><li data-i="homePremI3"></li><li data-i="homePremI4"></li><li data-i="homePremI5"></li></ul>
      <p class="home-prem-acc" data-i="homePremAcc"></p>
      <div class="home-prem-actions">
        <a class="btn btn-accent" href="<?php echo htmlspecialchars((string) ($this->links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="homePremBtn"></a>
        <a class="btn btn-ghost" href="<?php echo htmlspecialchars((string) ($this->links['features'] ?? ($this->links['premium'] ?? '#')), ENT_QUOTES); ?>" data-i="homePremCmp"></a>
      </div>
    </section>

    <p class="hint reveal" data-i="privacyNote"></p>
  </section>

  <!-- Editor -->
  <section id="viewBuilder" hidden>
    <h2 data-i="builderH"></h2>
    <p class="dr-hint" id="drHint" role="status" aria-live="polite" hidden></p><!-- seit 2.99.0: Hinweis «Bearbeitet wird der Entwurf …» -->
    <p class="dr-hint dup-hint" id="dupHint" role="status" hidden></p><!-- seit 2.121.0: Hinweis «Kopie von …» -->
    <p class="dr-hint edit-hint" id="editHint" role="status" hidden></p><!-- seit 2.131.0: Hinweis «Du bearbeitest …» (gleicher Link) -->
    <!-- Seit 2.99.0: gespeicherte Entwürfe (nur sichtbar, wenn vorhanden; Skript: drafts.js) -->
    <div id="drBox" class="dr-wrap" hidden></div>
    <!-- Seit 2.31.0: eigene Vorlagen (Premium, nur in diesem Browser gespeichert) -->
    <div id="orgPick" class="panel" hidden></div><!-- seit 2.68.0: Organisation wählen (nur bei mehreren) -->
    <p class="pro-note ok" id="orgCtx" role="status" hidden></p>
    <div class="panel tpl-panel" id="tplPanel">
      <div><strong data-i="tplTitle"></strong> <span class="pro-badge" data-i="proBadge"></span></div>
      <p class="hint" data-i="tplHint"></p>
      <div class="tpl-row"><div class="field" style="flex:1 1 200px;margin:0"><select id="tplSel" data-i-aria="tplTitle"></select></div>
        <button class="btn btn-sm" type="button" id="tplLoad" data-i="tplLoad"></button>
        <button class="btn btn-sm btn-ghost" type="button" id="tplDel" data-i="tplDel"></button></div>
      <div class="tpl-row"><div class="field" style="flex:1 1 200px;margin:0"><input type="text" id="tplName" maxlength="60" autocomplete="off" data-i-ph="tplName"></div>
        <button class="btn btn-sm btn-accent" type="button" id="tplSave" data-i="tplSave"></button>
        <button class="btn btn-sm" type="button" id="tplSaveTeam" data-i="tplSaveTeam" hidden></button></div>
      <div class="tpl-row" id="orgTplRow" hidden><div class="field" style="flex:1 1 200px;margin:0"><select id="orgTplTarget" data-i-aria="orgTplSaveLbl"></select></div>
        <button class="btn btn-sm" type="button" id="orgTplSaveBtn" data-i="orgTplSaveBtn"></button></div>
      <p class="pro-note warn" id="tplNote" hidden data-i="tplNeedPro"></p>
    </div>
    <?php /* Seit 2.146.0: Mehrsprachige Umfrage (für alle). Anzahl Sprachen, je Sprache Auswahl oder eigener Name. Skript: survey.js (mlRender) */ ?>
    <div class="panel ml-panel" id="mlPanel">
      <strong data-i="lgTitle"></strong>
      <p class="hint" data-i="lgHint"></p>
      <div class="field ml-count"><label for="mlCount" data-i="lgCount"></label><select id="mlCount"></select></div>
      <div id="mlRows" class="ml-rows" hidden></div>
    </div>
    <div class="panel">
      <?php /* Seit 2.111.0: optionales Header-Bild (Zuschneiden im Browser, verschlüsselt in der Umfrage; Skript: hdrimg.js) */ ?>
      <div class="field hdr-field" role="group" aria-labelledby="hdrLbl"><span class="label" id="hdrLbl" data-i="hdrL"></span><div id="hdrBox" class="hdr-box"></div></div>
      <div class="field"><label for="bTitle" data-i="fTitle"></label><label class="ml-tag ml-tag-main" for="bTitle" id="mlTagTitle" hidden></label><input type="text" id="bTitle" maxlength="150" autocomplete="off"><div id="mlXTitle" hidden></div></div>
      <div class="field"><label for="bDesc" data-i="fDesc"></label><label class="ml-tag ml-tag-main" for="bDesc" id="mlTagDesc" hidden></label><textarea id="bDesc" maxlength="3000" rows="3"></textarea><div id="mlXDesc" hidden></div></div>
    </div>
    <h2 data-i="questionsH"></h2>
    <div id="qList"></div>
    <div class="panel" style="padding:18px">
      <span class="label" data-i="addQuestion"></span>
      <div class="add-menu" id="addMenu"></div>
    </div>
    <!-- Seit 2.62.0 (Premium): optionale persönliche Auswertung (Score, Quiz, Profil). Regeln liegen verschlüsselt im Formular. Skript: survey.js -->
    <details class="panel sc-box" id="scBox">
      <summary><span data-i="scTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
      <p class="hint" data-i="scHint"></p>
      <p class="pro-note warn" id="scNote" role="status" hidden data-i="scTrial"></p>
      <div id="scBody"></div>
    </details>
    <div class="panel">
      <div class="field"><label for="bThanks" data-i="fThanks"></label><label class="ml-tag ml-tag-main" for="bThanks" id="mlTagThanks" hidden></label><textarea id="bThanks" maxlength="1000" rows="2"></textarea><div id="mlXThanks" hidden></div></div>
      <!-- Seit 2.16.0: optionale grafische Auswertung für Teilnehmende (nach dem Ausfüllen). Standard: aus. -->
      <div class="field"><label class="choice" for="bShowResults"><input type="checkbox" id="bShowResults"><span data-i="showRes"></span></label>
        <p class="hint" data-i="showResHint"></p></div>
      <div class="field" style="margin-bottom:0"><label for="bExpire" data-i="fExpire"></label>
        <select id="bExpire">
          <option value="7" data-i="e7"></option><option value="30" data-i="e30"></option><option value="90" data-i="e90"></option>
          <option value="180" data-i="e180" selected></option><option value="365" data-i="e365"></option><option value="548" data-i="e548"></option><option value="730" data-i="e730"></option>
          <option value="1095" data-i="e1095"></option><option value="1825" data-i="e1825"></option><option value="3650" data-i="e3650"></option>
        </select>
        <p class="hint" data-i="fExpireHint"></p>
        <p class="pro-note warn" id="proRetNote" role="status" hidden data-i="proRetNote"></p>
      </div>
    </div>
    <div class="panel">
      <!-- Premium-Lizenz (seit 2.28.0): gemeinsam für längere Aufbewahrung und Logo/Farbe -->
      <details class="field pro-lic" id="proLic" hidden>
        <summary><strong data-i="proLicTitle"></strong> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="proLicHint"></p>
        <p class="pro-note warn" id="proNote" role="status"></p>
        <div id="proKeyRow" class="pro-row">
          <label for="proKey" data-i="proKey"></label>
          <div class="pro-inline"><input id="proKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"><button type="button" class="btn" id="proKeyCheck" data-i="proKeyCheck"></button></div>
          <p class="hint" id="proKeyMsg" role="status"></p>
          <p class="hint"><span data-i="proKeyStored"></span> <a href="<?php echo htmlspecialchars((string) ($this->links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="proPremiumLink"></a></p>
        </div>
        <p class="pro-blocked" id="proBlocked" role="alert" hidden data-i="proBlocked"></p>
      </details>
      <!-- Premium (seit 2.25.0): eigenes Logo und Farbe mit Live-Vorschau; Erstellen nur mit Lizenz (2.27.0) -->
      <details class="field pro-box" id="proBox">
        <summary><span data-i="proTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="proHint"></p>
        <div class="pro-grid">
          <div class="pro-controls">
            <div id="proFields">
              <p><button type="button" class="btn" id="proTeamBrand" hidden data-i="proTeamBrand"></button></p>
              <div class="pro-row"><label for="proColor" data-i="proColor"></label>
                <div class="pro-inline"><input type="color" id="proColor" value="#5b43e8"><button type="button" class="btn" id="proColorReset" data-i="proColorReset"></button></div></div>
              <div class="pro-row"><label for="proLogo" data-i="proLogo"></label>
                <input type="file" id="proLogo" accept="image/png,image/jpeg,image/webp,image/svg+xml">
                <div class="pro-inline"><img id="proLogoPrev" class="pro-prev" alt="" hidden><button type="button" class="btn" id="proLogoRemove" data-i="proLogoRemove" hidden></button></div></div>
              <div class="pro-row" id="proSizeRow" hidden><label for="proSize" data-i="proLogoSize"></label>
                <div class="pro-inline"><input type="range" id="proSize" min="24" max="69" step="1" value="40"><output id="proSizeOut" for="proSize"></output></div></div>
              <div class="pro-row pro-acc" id="proAcc">
                <label class="pro-check" id="proAccSaveWrap" hidden><input type="checkbox" id="proAccSave" checked> <span data-i="proAccSave"></span></label>
                <p class="hint" id="proAccMsg" role="status"></p>
                <button type="button" class="btn" id="proAccLogin" hidden data-i="proAccLogin"></button>
              </div>
              <p class="hint" id="proMsg" role="status"></p>
              <button type="button" class="btn pro-discard" id="proDiscard" data-i="proDiscard"></button>
            </div>
          </div>
          <aside class="pro-preview" aria-hidden="true">
            <div class="pro-prev-label" data-i="proPreview"></div>
            <div class="pro-prev-page" id="proPrevPage">
              <div class="pro-prev-head"><img id="proPrevLogo" class="pro-prev-logo" alt="" hidden><span class="pro-prev-brand" id="proPrevBrand">termin<em>suche</em></span><span class="pro-prev-menu" data-i="proPrevMenu"></span></div>
              <div class="pro-prev-title" id="proPrevTitle"></div>
              <span class="pro-prev-pill" data-i="proPrevPill"></span>
              <p class="pro-prev-meta" id="proPrevMeta"></p>
              <p class="pro-prev-desc" id="proPrevDesc"></p>
              <div class="pro-prev-cells"><span class="c">&#10003;</span><span class="c on">&#10003;</span><span class="c">?</span><span class="c">&#10007;</span></div>
              <span class="pro-prev-btn" data-i="proPrevBtn"></span>
            </div>
          </aside>
        </div>
      </details>
    </div>
    <div class="sticky-actions">
      <span class="size-info" id="sizeInfo"></span>
      <button class="btn btn-ghost" id="btnPreview" data-i="preview"></button>
      <button type="button" class="btn btn-ghost" id="btnDraft" data-i="drSave"></button><!-- seit 2.99.0 -->
      <button type="button" class="btn btn-ghost" id="btnEditCancel" data-i="editCancel" hidden></button><!-- seit 2.131.0 -->
      <button class="btn btn-accent" id="btnCreate" data-i="create"></button>
    </div>
  </section>

  <!-- Links -->
  <section id="viewLinks" hidden>
    <h2 data-i="linksH"></h2>
    <div class="panel">
      <p><strong data-i="shareL"></strong></p>
      <div class="linkbox" id="shareLink"></div>
      <div class="row"><button class="btn btn-sm" data-copy="shareLink" data-i="copy"></button><a class="btn btn-sm btn-ghost" id="openForm" target="_blank" rel="noopener noreferrer" data-i="openForm"></a></div>
      <div id="shareLinksMl" hidden></div><?php /* seit 2.146.0: Teilnahme-Links je Sprache */ ?>
      <p style="margin-top:26px"><strong data-i="adminL"></strong></p>
      <div class="linkbox" id="adminLink"></div>
      <div class="row"><button class="btn btn-sm" data-copy="adminLink" data-i="copy"></button><button class="btn btn-sm btn-ghost" id="btnSaveLinks" data-i="downloadLinks"></button></div>
      <div class="warn"><span class="tsi tsi-warn" aria-hidden="true"></span><span data-i="linksWarn"></span></div>
      <div class="note" id="linksAccSaved" hidden></div>
      <div id="orgSaveS" hidden></div>
      <div class="offer" id="linksAccOffer" hidden><span data-i="accOffer"></span><button class="btn btn-sm btn-accent" id="btnLinksSaveAcc" data-i="saveToAcc"></button></div>
    </div>
    <div class="offer" id="teamOffer" hidden><span data-i="teamOffer"></span><button class="btn btn-sm btn-accent" type="button" id="btnTeamSave" data-i="teamSave"></button></div>
    <a class="btn btn-accent" id="goAdmin" data-i="openAdmin"></a>
  </section>

  <!-- Teilnahme -->
  <section id="viewFill" hidden>
    <div class="preview-bar" id="previewBar" hidden><span data-i="previewBanner"></span><button class="btn btn-sm btn-ghost" id="btnBackEditor" data-i="backToEditor"></button></div>
    <figure class="f-header" id="fHeader" hidden><img id="fHeaderImg" alt="" decoding="async"></figure><?php /* seit 2.111.0: Header-Bild */ ?>
    <h2 id="fTitle"></h2>
    <p class="lede" id="fDesc" style="white-space:pre-wrap;margin-top:0"></p>
    <div class="ml-switch" id="fLangSw" hidden></div><?php /* seit 2.146.0: Sprachumschalter mehrsprachiger Umfragen */ ?>
    <div class="note"><span class="tsi tsi-lock" aria-hidden="true"></span><span data-i="fillNote"></span></div>
    <form id="fillForm" novalidate>
      <div id="fQuestions"></div>
      <p class="q-err" id="fillErr" role="alert" hidden></p>
      <?php /* seit 2.120.0: Blättern zwischen Abschnitten (Seiten); «Absenden» erscheint auf der letzten Seite */ ?>
      <div class="f-nav"><button class="btn btn-ghost" type="button" id="btnPrev" data-i="fpPrev" hidden></button><button class="btn btn-accent" type="button" id="btnNext" data-i="fpNext" hidden></button><button class="btn btn-accent" type="submit" id="btnSubmit" data-i="submit"></button></div>
    </form>
    <p class="abuse"><span data-i="abuseNote"></span> <a href="<?php echo htmlspecialchars((string) ($links['feedback'] ?? '#'), ENT_QUOTES); ?>" rel="nofollow" data-i="betaMailLabel"></a>.</p>
  </section>

  <!-- Seit 2.146.0: Sprachwahl einer mehrsprachigen Umfrage (Link ohne Sprache) -->
  <section id="viewLang" hidden>
    <div class="panel ml-pick">
      <h2 id="lpTitle"></h2>
      <p class="hint" data-i="lgPickHint"></p>
      <div class="ml-pick-list" id="lpList" role="group" aria-labelledby="lpTitle"></div>
    </div>
  </section>

  <!-- Danke / Geschlossen / Fehler -->
  <section id="viewMessage" hidden>
    <div class="panel center">
      <div style="font-size:2.4rem" id="msgIcon" aria-hidden="true"><span class="tsi tsi-check" aria-hidden="true"></span></div>
      <h2 id="msgTitle" style="margin:10px 0 8px"></h2>
      <p id="msgText" style="color:var(--ink-soft);white-space:pre-wrap"></p>
      <div class="row" style="justify-content:center;margin-top:20px" id="msgActions"></div>
    </div>
    <!-- Seit 2.16.0: anonyme grafische Auswertung nach dem Ausfüllen (nur wenn der Ersteller sie aktiviert hat) -->
    <div id="msgExtra" class="ch-wrap" hidden></div>
  </section>

  <!-- Konto -->
  <section id="viewAccount" hidden>
    <div id="accOut">
      <div class="inv-card" id="orgInvOut" role="note" hidden></div>
      <span class="badge" data-i="accBadge"></span>
      <h2 data-i="accH"></h2>
      <p class="lede" data-i="accLede" style="margin-top:0"></p>
      <div class="note" id="accPendingNote" hidden></div>
      <div class="note" id="accOrderNote" hidden><span id="accOrderText"></span> <button type="button" class="btn btn-sm btn-ghost" id="accOrderBack" data-i="ordBack"></button></div>
      <div class="tabs" role="tablist">
        <button role="tab" id="accTabLogin" aria-selected="true" data-i="accLogin"></button>
        <button role="tab" id="accTabReg" aria-selected="false" data-i="accRegister"></button>
        <button role="tab" id="accTabRec" aria-selected="false" data-i="accRecover"></button>
      </div>
      <form class="panel" id="formLogin" novalidate autocomplete="on">
        <div class="field"><label for="lUser" data-i="accUserOrMail"></label><input type="text" id="lUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"></div>
        <div class="field"><label for="lPw" data-i="accPw"></label><input type="password" id="lPw" autocomplete="current-password" maxlength="200"></div>
        <button class="btn btn-accent" type="submit" data-i="accLogin"></button>
      </form>
      <form class="panel" id="formReg" novalidate hidden>
        <p style="margin:0 0 10px;font-weight:700" data-i="accTypeQ"></p>
        <div class="acc-type" role="radiogroup">
          <label id="typeMailLbl"><input type="radio" name="accType" value="mail" id="typeMail"><b data-i="typeMail"></b><span data-i="typeMailText"></span></label>
          <label><input type="radio" name="accType" value="zk" id="typeZk"><b data-i="typeZk"></b><span data-i="typeZkText"></span></label>
        </div>
        <p class="hint" id="mailOff" data-i="mailOff" hidden></p>
        <p class="note" data-i="typeBoth" style="margin-top:0"></p>
        <div class="field"><label for="rUser" id="rUserLbl"></label><input type="text" id="rUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"><p class="hint" id="rUserHint"></p></div>
        <div class="field"><label for="rPw" data-i="accPw"></label><input type="password" id="rPw" autocomplete="new-password" maxlength="200"><p class="hint" id="rPwHint"></p></div>
        <div class="field"><label for="rPw2" data-i="accPw2"></label><input type="password" id="rPw2" autocomplete="new-password" maxlength="200"></div>
        <!-- Seit 2.145.0: Hinweis zur Standardstufe (einzeilig) über dem Button, Schieberegler nur noch als Option am Formularende. -->
        <p class="hint cs-hint" id="comfortHint" aria-live="polite" hidden></p>
        <button class="btn btn-accent" type="submit" data-i="accRegister"></button>
        <details class="cs-nerd" id="comfortNerd" hidden>
          <summary data-i="nerdTitle"></summary>
          <!-- Seit 2.13.0: Komfort-Konto – Schieberegler «Maximale Sicherheit ↔ Komfort» (Standard: Sicherheit) -->
          <div class="comfort-box" id="comfortBox" hidden>
            <p class="comfort-h" id="comfortH" data-i="comfortH"></p>
            <!-- Seit 2.14.0: grafischer Schieberegler «Super-sicher ↔ Ultra-sicher». Wert 0 = Maximaler Datenschutz, 1 = Komfort (Standard seit 2.14.1). -->
            <div class="cs-hero" aria-hidden="true">
              <div class="cs-shield-wrap">
                <span class="cs-ring r1"></span><span class="cs-ring r2"></span><span class="cs-ring r3"></span><span class="cs-shock"></span>
                <span class="cs-sparks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
                <svg class="cs-shield" viewBox="0 0 64 72" width="96" height="108" focusable="false">
                  <defs><linearGradient id="csg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cs-a)"/><stop offset="1" stop-color="var(--cs-b)"/></linearGradient></defs>
                  <path class="cs-sh-body" d="M32 3 57 12v21c0 17-10.5 29.5-25 36C17.500 62.500 7 50 7 33V12z" fill="url(#csg)"/>
                  <path class="cs-sh-shine" d="M32 3 57 12v10C46 20 38 14 32 3z" fill="#fff" opacity=".18"/>
                  <g class="cs-ic cs-ic-lock" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="21" y="32" width="22" height="16" rx="4" fill="#fff" fill-opacity=".18"/><path d="M25.500 32v-5a6.500 6.500 0 0 1 13 0v5"/><circle cx="32" cy="40" r="1.800" fill="#fff"/></g>
                  <g class="cs-ic cs-ic-mail" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="29" width="26" height="19" rx="4" fill="#fff" fill-opacity=".18"/><path d="m21 33 11 8 11-8"/></g>
                </svg>
              </div>
              <div class="cs-state"><strong id="comfortState"></strong><span id="comfortStateSub"></span><em id="comfortStateNote" class="cs-note"></em></div>
            </div>
            <div class="cs-control">
              <span class="cs-end cs-end-l" data-i="sliderComfort"></span>
              <div class="cs-track-wrap">
                <div class="cs-track" aria-hidden="true"><span class="cs-fill"></span><span class="cs-thumb"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2.500 20 5.500v6c0 5-3.400 8.800-8 10.500-4.600-1.700-8-5.500-8-10.500v-6z" fill="currentColor"/></svg></span></div>
                <input type="range" id="comfortSlider" min="0" max="1" step="1" value="1" aria-labelledby="comfortH" aria-describedby="comfortDesc">
              </div>
              <span class="cs-end cs-end-r" data-i="sliderMax"></span>
            </div>
            <p class="comfort-desc" id="comfortDesc" aria-live="polite"></p>
          </div>
        </details>
      </form>
      <form class="panel" id="formRec" novalidate hidden>
        <div class="field"><label for="cUser" data-i="accUserOrMail"></label><input type="text" id="cUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"><p class="hint" id="cUserHint" data-i="recModeHint"></p></div>
        <div id="recCodeFields">
        <div class="field"><label for="cCode" data-i="accCode"></label><input type="text" id="cCode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" style="font-family:var(--mono)"></div>
        <div class="field"><label for="cPw" data-i="accNewPw"></label><input type="password" id="cPw" autocomplete="new-password" maxlength="200"><p class="hint" data-i="accPwHint"></p></div>
        <div class="field"><label for="cPw2" data-i="accPw2"></label><input type="password" id="cPw2" autocomplete="new-password" maxlength="200"></div>
        </div>
        <button class="btn btn-accent" type="submit" id="btnRec" data-i="accRecover"></button>
      </form>
      <!-- Seit 2.13.0: Komfort-Konto – Reset-Link per E-Mail -->
      <form class="panel" id="formResetMail" novalidate hidden>
        <h3 style="margin:0 0 6px" data-i="forgotMailH"></h3>
        <p class="hint" style="margin-top:0" data-i="forgotMailText"></p>
        <div class="field"><label for="rmUser" data-i="accMail"></label><input type="email" id="rmUser" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254"></div>
        <button class="btn btn-accent" type="submit" data-i="forgotMailBtn"></button>
      </form>
      <!-- Seit 2.140.0: Konto per E-Mail-Bestätigung löschen (für Personen ohne Passwort und Ersatzschlüssel) -->
      <form class="panel" id="formDelMail" novalidate hidden>
        <h3 style="margin:0 0 6px" data-i="delMailH"></h3>
        <p class="hint" style="margin-top:0" data-i="delMailText"></p>
        <div class="field"><label for="dmUser" data-i="accMail"></label><input type="email" id="dmUser" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254"></div>
        <button class="btn btn-ghost" type="submit" data-i="delMailBtn"></button>
      </form>
    </div>
    <div id="keyPanel" class="panel" hidden>
      <span class="pill" data-i="keyPill"></span>
      <h2 data-i="keyH" style="margin:12px 0 8px"></h2>
      <p id="keyText"></p>
      <div class="row" style="margin-top:16px"><button class="btn btn-accent" type="button" id="btnKeyLogin" data-i="keyToLogin"></button></div>
      <p class="hint" style="margin:18px 0 0" data-i="keyKeep"></p>
      <!-- 2.61.1: Passwort-Reset nur auf Wunsch aufklappbar, damit klar ist: nach der Bestätigung ist nichts weiter zu tun -->
      <details style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line)">
        <summary style="cursor:pointer;font-weight:700" data-i="keyMore"></summary>
        <form id="formKeyPw" novalidate style="margin-top:14px">
          <p class="hint" style="margin:0 0 12px" data-i="keyPwQ"></p>
          <input type="text" autocomplete="username" hidden id="kUserHidden">
          <div class="field"><label for="kPw" data-i="accNewPw"></label><input type="password" id="kPw" autocomplete="new-password" maxlength="200"><p class="hint" data-i="accPwHintShort"></p></div>
          <div class="field"><label for="kPw2" data-i="accPw2"></label><input type="password" id="kPw2" autocomplete="new-password" maxlength="200"></div>
          <div class="row"><button class="btn btn-accent" type="submit" data-i="keySave"></button></div>
        </form>
      </details>
    </div>
    <!-- Seit 2.140.0: Bestätigungsseite für den Löschlink aus der E-Mail (#del.<Adresse>.<Token>) -->
    <div id="delPanel" class="panel" hidden>
      <span class="pill" data-i="delPill"></span>
      <h2 id="delH" tabindex="-1" data-i="delH" style="margin:12px 0 8px;outline:0"></h2>
      <p id="delText"></p>
      <p data-i="delText2" style="margin-top:10px"></p>
      <form id="formDel" novalidate>
        <label class="check" style="margin:16px 0 14px"><input type="checkbox" id="delOk"><span data-i="delOk"></span></label>
        <div class="row"><button class="btn btn-danger" type="submit" id="btnDelGo" data-i="delGo" disabled></button><button class="btn btn-ghost" type="button" id="btnDelCancel" data-i="delCancel"></button></div>
      </form>
    </div>
    <div id="delDone" class="panel" hidden>
      <h2 id="delDoneH" tabindex="-1" data-i="delDoneH" style="margin:0 0 8px;outline:0"></h2>
      <p data-i="delDoneText"></p>
      <div class="row" style="margin-top:16px"><button class="btn btn-accent" type="button" id="btnDelReg" data-i="delDoneBtn"></button></div>
    </div>
    <div id="accRecShow" class="panel" hidden>
      <h2 data-i="recH"></h2>
      <p data-i="recText"></p>
      <div class="rec-code" id="recCode"></div>
      <div class="row"><button class="btn btn-sm" id="btnRecCopy" data-i="copy"></button><button class="btn btn-sm btn-ghost" id="btnRecDl" data-i="recDownload"></button></div>
      <label class="check" style="margin:20px 0 14px"><input type="checkbox" id="recOk"><span data-i="recConfirm"></span></label>
      <button class="btn btn-accent" id="btnRecContinue" data-i="recContinue" disabled></button>
    </div>
    <div id="accIn" hidden>
      <div class="admin-top">
        <div><?php /* Seit 2.89.20: Feld «Konto» nicht mehr sichtbar; der Platz bleibt (visibility), damit der Abstand unverändert ist. */ ?><span class="pill pill-gap" aria-hidden="true" data-i="myAccount"></span><h2 id="accName" style="margin:10px 0 4px"></h2><p class="hint" data-i="accReload" style="margin:0"></p></div>
        <?php /* Seit 2.89.14: kein eigener «Abmelden»-Button im Dashboard mehr; Abmelden steht im Menü bei der E-Mail-Adresse in der Kopfzeile (tsu-logout). */ ?>
      </div>
      <div class="warn" id="accVerifyWarn" hidden><span data-i="verifyWarn"></span><button class="btn btn-sm btn-ghost" id="btnResend" data-i="resend"></button></div>
      <?php /* Seit 2.89.1: Dashboard mit Tabs. Neu erstellen steht oben (zuvor ganz unten); Organisation und Kontoverwaltung sind eigene Tabs. Seit 2.10.0: beide Schaltflächen violett, Terminsuche zuerst; Ziele öffnen direkt die Erstellung (mode=create) */
$createUrl = static fn (string $u): string => $u . (str_contains($u, '?') ? '&' : '?') . 'mode=create'; ?>
      <div class="row dash-new"><a class="btn btn-accent" href="<?php echo htmlspecialchars($createUrl($links['termin']), ENT_QUOTES); ?>" data-i="newTermin"></a><a class="btn btn-accent" href="<?php echo htmlspecialchars($createUrl($links['survey']), ENT_QUOTES); ?>" data-nav data-i="newForm"></a></div>
      <div class="tabs dash-tabs" role="tablist">
        <button type="button" role="tab" id="dashTabForms" aria-selected="true" aria-controls="dashForms" data-i="dashTabForms"></button>
        <button type="button" role="tab" id="dashTabOrg" aria-selected="false" aria-controls="dashOrg" tabindex="-1" data-i="dashTabOrg"></button>
        <button type="button" role="tab" id="dashTabSet" aria-selected="false" aria-controls="dashSet" tabindex="-1" data-i="dashTabSet"></button>
      </div>
      <!-- Tab «Umfragen»: gespeicherte Umfragen und Terminsuchen, Admin-Link hinzufügen -->
      <div id="dashForms" role="tabpanel" aria-labelledby="dashTabForms">
        <!-- Seit 2.99.0: Entwürfe (Konto-Tresor und dieser Browser), nur sichtbar, wenn vorhanden -->
        <div id="accDrafts" class="dr-wrap dr-dash" hidden></div>
        <h3 style="margin:18px 0 6px" data-i="myForms"></h3>
        <!-- Seit 2.113.0: Filter nach Sichtbarkeit (Alle · Nur ich · Team); nur bei Konten mit Organisation sichtbar, Inhalt von survey.js (renderAccList) -->
        <div id="accVisFilter" class="vis-filter" role="group" hidden></div>
        <div id="accList"></div>
        <!-- Bestehende Umfrage / Terminsuche per Admin-Link ins Konto übernehmen (seit 2.2.0; seit 2.89.1 eingeklappt) -->
        <details class="panel dash-add">
          <summary data-i="addLinkH"></summary>
          <form id="formAddLink" novalidate>
            <p class="hint" data-i="addLinkHint" style="margin-top:0"></p>
            <div class="field"><label for="addLink" data-i="adminL"></label><input type="url" id="addLink" autocomplete="off" spellcheck="false" maxlength="400" data-i-ph="addLinkPh"></div>
            <button class="btn btn-sm" type="submit" data-i="addLinkBtn"></button>
          </form>
        </details>
      </div>
      <!-- Tab «Organisation» (seit 2.46.0; Skript: org.js) -->
      <div id="dashOrg" role="tabpanel" aria-labelledby="dashTabOrg" hidden>
        <div id="orgRoot" class="org-root"></div>
      </div>
      <!-- Tab «Einstellungen»: Kontoart, Zwei-Faktor (seit 2.54.0; Skript: mfa.js), Passwort, E-Mail, Löschen -->
      <div id="dashSet" role="tabpanel" aria-labelledby="dashTabSet" hidden>
        <p class="hint" id="accTypeInfo" style="margin:18px 0 0"></p>
        <!-- Seit 2.133.0: Passkeys (Anmeldung ohne Passwort; Skript: passkey.js) -->
        <div id="pkRoot" class="pk-root"></div>
        <div id="mfaRoot" class="mfa-root"></div>
      <!-- Seit 2.89.13: Lizenz (Schlüssel im Konto-Tresor anzeigen/kopieren, Lizenzstand, Schlüssel nachträglich speichern). Skript: survey.js (licLoad) -->
      <section class="panel dash-bill dash-lic" id="licBox" style="margin-top:22px" hidden>
        <h3 style="margin:0 0 6px" data-i="licH"></h3>
        <p class="hint" style="margin:0 0 14px" data-i="licIntro"></p>
        <div id="licHave" hidden>
          <div id="licInfo" class="lic-info"></div>
          <div class="field" style="margin-top:12px"><label for="licKeyField" data-i="licKey"></label>
            <div class="lic-keyrow"><input type="password" id="licKeyField" readonly autocomplete="off" spellcheck="false"><button type="button" class="btn btn-sm" id="licShow" aria-pressed="false" data-i="licShow"></button><button type="button" class="btn btn-sm" id="licCopy" data-i="copy"></button></div></div>
          <!-- Seit 2.128.0: Verwaltungscode (zweiter Geheimwert für Kündigung, Rhythmus, Belege; im Konto-Tresor). Inhalt baut survey.js (admRender). -->
          <div id="admBox" class="adm-box" hidden></div>
        </div>
        <div id="licNone" hidden>
          <p class="hint" style="margin:0 0 10px" data-i="licNone"></p>
          <div class="field"><label for="licIn" data-i="licKey"></label>
            <div class="lic-keyrow"><input type="text" id="licIn" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"><button type="button" class="btn btn-sm" id="licSave" data-i="licSave"></button></div></div>
        </div>
        <p class="hint" id="licMsg" role="status" aria-live="polite" hidden></p>
      </section>
      <!-- Seit 2.118.0: Laufzeit und Verlängerung (Rhythmus jährlich/monatlich ab der nächsten Verlängerung, Kündigung zum Laufzeitende).
           Nur mit Lizenzschlüssel im Konto-Tresor; Daten aus «check», Änderungen über «period»/«autorenew». Skript: survey.js (termRender) -->
      <section class="panel dash-bill dash-lic dash-term" id="termBox" style="margin-top:22px" aria-labelledby="termH" hidden>
        <h3 style="margin:0 0 6px" id="termH" data-i="termH"></h3>
        <p class="hint" style="margin:0 0 14px" data-i="termIntro"></p>
        <div id="termSum" class="lic-info"></div>
        <div id="termNotes"></div>
        <p class="hint term-info" id="termInfo" hidden></p>
        <fieldset class="term-sec" id="termCycleBox" hidden>
          <legend data-i="termCycleH"></legend>
          <div class="acc-type term-cycle">
            <label id="termYearLbl"><input type="radio" name="termCycle" value="year" id="termYear"><b data-i="termYear"></b><span id="termYearSub"></span></label>
            <label id="termMonthLbl"><input type="radio" name="termCycle" value="month" id="termMonth"><b data-i="termMonth"></b><span id="termMonthSub"></span></label>
          </div>
          <p class="hint" id="termMonthOff" hidden></p>
          <div class="term-confirm" id="termSwitchAsk" hidden>
            <p id="termSwitchText" style="margin:0 0 12px"></p>
            <div class="term-acts"><button type="button" class="btn btn-sm" id="termSwitchGo" data-i="termSwitchBtn"></button><button type="button" class="btn btn-sm btn-ghost" id="termSwitchNo" data-i="termAbort"></button></div>
          </div>
        </fieldset>
        <div class="term-sec" id="termCancelBox" hidden>
          <p class="term-sub" id="termCancelH"></p>
          <p class="hint" id="termCancelText" style="margin:0 0 12px"></p>
          <button type="button" class="btn btn-sm btn-danger" id="termCancel" aria-expanded="false" aria-controls="termCancelAsk" data-i="termCancelBtn"></button>
          <button type="button" class="btn btn-sm" id="termResume" data-i="termResume" hidden></button>
          <div class="term-confirm is-danger" id="termCancelAsk" role="group" aria-labelledby="termCancelQ" hidden>
            <p class="term-sub" id="termCancelQ" data-i="termCancelQ"></p>
            <p id="termCancelAskText" style="margin:0 0 12px"></p>
            <div class="term-acts"><button type="button" class="btn btn-sm btn-danger" id="termCancelYes" data-i="termCancelYes"></button><button type="button" class="btn btn-sm btn-ghost" id="termCancelNo" data-i="termCancelNo"></button></div>
          </div>
        </div>
        <p class="hint" id="termMsg" role="status" aria-live="polite" hidden></p>
      </section>
      <!-- Seit 2.89.12: Abrechnung und Belege (nur mit Lizenzschlüssel im Konto-Tresor). Skript: survey.js (billLoad) -->
      <section class="panel dash-bill" id="billBox" style="margin-top:22px" hidden>
        <h3 style="margin:0 0 6px" data-i="billH"></h3>
        <p class="hint" style="margin:0 0 14px" data-i="billIntro"></p>
        <div id="billList" aria-live="polite"></div>
        <p class="hint" id="billMsg" role="status" hidden></p>
      </section>
      <!-- Seit 2.114.0: Einführung jederzeit wiederholen. Skript: tour.js (Ablauf) + survey.js (Schritte, Texte, Vermerk im Konto-Tresor) -->
      <section class="panel dash-tour" id="tourBox" style="margin-top:22px">
        <h3 style="margin:0 0 4px" data-i="tourH"></h3>
        <!-- Seit 2.115.0: drei Einführungen (Dashboard · Terminsuche erstellen und auswerten · Umfrage erstellen und auswerten); IDs von 2.114.0 bleiben -->
        <div class="row tour-row">
          <div><p style="margin:0;font-weight:700" data-i="tourDashL"></p><p class="hint" style="margin:0" data-i="tourIntro"></p></div>
          <button type="button" class="btn btn-sm btn-ghost" id="btnTourStart" data-i="tourStart"></button>
        </div>
        <div class="row tour-row">
          <div><p style="margin:0;font-weight:700" data-i="tourTerminL"></p><p class="hint" style="margin:0" data-i="tourTerminHint"></p></div>
          <button type="button" class="btn btn-sm btn-ghost" id="btnTourTermin" data-i="tourStart"></button>
        </div>
        <div class="row tour-row">
          <div><p style="margin:0;font-weight:700" data-i="tourSurveyL"></p><p class="hint" style="margin:0" data-i="tourSurveyHint"></p></div>
          <button type="button" class="btn btn-sm btn-ghost" id="btnTourSurvey" data-i="tourStart"></button>
        </div>
      </section>
      <section class="panel dash-set" style="margin-top:22px">
        <h3 style="margin:0 0 16px" data-i="accSettings"></h3>
        <form id="formPw" novalidate>
          <input type="text" autocomplete="username" hidden id="pwUserHidden">
          <div class="field"><label for="pNew" data-i="accNewPw"></label><input type="password" id="pNew" autocomplete="new-password" maxlength="200"><p class="hint" id="pwHint" data-i="accPwHint"></p></div>
          <div class="field"><label for="pNew2" data-i="accPw2"></label><input type="password" id="pNew2" autocomplete="new-password" maxlength="200"></div>
          <button class="btn btn-sm" type="submit" data-i="changePw"></button>
        </form>
        <div id="modeBox" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)" hidden><p style="margin:0 0 4px;font-weight:700" data-i="modeH"></p><p class="hint" id="modeText" style="margin-top:0"></p><button class="btn btn-sm" type="button" id="btnMode"></button>
          <!-- Seit 2.150.0: Bestätigung vor dem Wechsel auf «Ultra-sicher» (Folgen, Pflicht-Häkchen). Skript: survey.js modeConfirmOpen() -->
          <div id="modeConfirm" role="group" aria-labelledby="modeConfirmH" style="margin-top:10px" hidden>
            <p id="modeConfirmH" tabindex="-1" style="margin:0 0 6px;font-weight:700;outline:0" data-i="modeMaxConfH"></p>
            <ul class="hint" style="margin:0;padding-left:20px"><li data-i="modeMaxConf1"></li><li data-i="modeMaxConf2"></li><li data-i="modeMaxConf3"></li></ul>
            <label class="check" style="margin:14px 0 12px"><input type="checkbox" id="modeMaxOk"><span data-i="modeMaxOk"></span></label>
            <div class="row"><button class="btn btn-accent btn-sm" type="button" id="btnModeGo" data-i="modeMaxGo" disabled></button><button class="btn btn-ghost btn-sm" type="button" id="btnModeCancel" data-i="modeCancel"></button></div>
          </div></div>
        <!-- Seit 2.64.0: E-Mail-Adresse ändern (nur E-Mail-Konten). Skript: survey.js -->
        <div id="emlBox" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)" hidden>
          <p style="margin:0 0 4px;font-weight:700" data-i="emlH"></p>
          <p class="hint" style="margin-top:0" data-i="emlText"></p>
          <form id="formEml" novalidate>
            <div class="field"><label for="emlNew" data-i="emlNew"></label><input type="email" id="emlNew" autocomplete="email" maxlength="254" spellcheck="false"></div>
            <button class="btn btn-sm" type="submit" data-i="emlBtn"></button>
          </form>
          <p class="hint" id="emlNote" role="status" aria-live="polite" hidden></p>
        </div>
        <div id="keyMailBox" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)" hidden><p class="hint" data-i="keyMailText" style="margin-top:0"></p><button class="btn btn-sm" id="btnKeyMail" data-i="keyMailBtn"></button></div>
        <?php /* seit 2.136.0: 14-tägiges Widerrufsrecht (Skripte: withdraw.js + survey.js wdrSync). Bleibt verborgen, solange der Server keine Berechtigung meldet (nur Erstkauf, 14 Tage, Privatkunden). */ ?>
        <div id="wdrBox" class="wdr-box" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)" hidden></div>
        <?php /* seit 2.132.8: Erklärung, was «Konto löschen» bewirkt (Unterschied zu «Konto und alle Daten löschen») */ ?>
        <div id="accDelBox" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)"><p class="hint" style="margin-top:0" data-i="deleteAccHint"></p><button class="btn btn-danger btn-sm" id="btnDeleteAcc" data-i="deleteAcc"></button></div>
        <!-- Seit 2.61.0: Konto UND alle Daten löschen (Bestätigung + Passwort). Skript: survey.js -->
        <div id="delAllBox" style="margin-top:26px;padding-top:18px;border-top:1px solid var(--line)">
          <p style="margin:0 0 4px;font-weight:700" data-i="delAllH"></p>
          <p class="hint" style="margin-top:0" data-i="delAllIntro"></p>
          <button class="btn btn-danger btn-sm" type="button" id="btnDelAll" data-i="delAllBtn" aria-expanded="false" aria-controls="formDelAll"></button>
          <form id="formDelAll" novalidate hidden style="margin-top:16px">
            <input type="text" autocomplete="username" hidden id="delUserHidden">
            <p id="delAllText" role="alert" style="margin:0 0 14px"></p>
            <label class="check" style="margin:0 0 14px"><input type="checkbox" id="delAllOk"><span data-i="delAllOk"></span></label>
            <div class="field"><label for="delPw" data-i="delAllPw"></label><input type="password" id="delPw" autocomplete="current-password" maxlength="200"></div>
            <div class="row"><button class="btn btn-danger btn-sm" type="submit" id="btnDelAllGo" data-i="delAllGo" disabled></button><button class="btn btn-ghost btn-sm" type="button" id="btnDelAllCancel" data-i="delAllCancel"></button></div>
            <p class="hint" id="delAllProg" role="status" aria-live="polite" hidden></p>
          </form>
        </div>
      </section>
      </div>
    </div>
  </section>

  <!-- Laden -->
  <section id="viewLoading" hidden><div class="spinner"></div><p class="center hint" data-i="loading"></p></section>

  <!-- Auswertung -->
  <section id="viewAdmin" hidden>
    <div class="admin-top">
      <div>
        <span class="pill" data-i="adminH" style="margin-bottom:10px"></span>
        <h2 id="aTitle" style="margin:10px 0 6px"></h2>
        <p class="lede" id="aDesc" style="white-space:pre-wrap;margin:0 0 8px" hidden></p>
        <p class="hint" id="aShowRes" hidden></p>
        <div class="row"><span class="status" id="aStatus"></span><span class="hint" id="aExpires" style="margin:0"></span></div>
      </div>
      <div class="center"><div class="kpi" id="aCount">0</div><div class="hint" id="aCountLbl"></div></div>
    </div>
    <div class="warn"><span class="tsi tsi-key" aria-hidden="true"></span><span data-i="adminHint"></span></div>
    
<!-- Seit 2.9.0: Teilnehmer-Link jederzeit sichtbar -->
<div class="part-link"><strong data-i="partLinkTitle"></strong><span class="hint" data-i="partLinkHint"></span><div class="part-link-row"><input id="partLink" type="text" readonly data-i-aria="ariaPartLink" aria-label="Teilnehmer-Link"><button class="btn btn-sm btn-accent" type="button" id="partLinkCopy" data-i="partLinkCopy"></button></div><div id="partLinksMl" hidden></div></div>

    <!-- Seit 2.131.1: «Beschreibung bearbeiten» entfällt – die Beschreibung ist im Editor («Umfrage bearbeiten», seit 2.131.0) änderbar -->
    <div class="desc-edit" style="margin:0 0 var(--s2,14px)">
      <div class="edit-row"><!-- seit 2.131.0: «Umfrage bearbeiten» (ganze Umfrage, gleicher Link) -->
        <button class="btn btn-sm btn-ic btn-act edit-btn" id="btnEditForm" type="button" hidden><span class="tsi tsi-pen" aria-hidden="true"></span><span data-i="editForm"></span></button>
      </div>
    </div>
    <!-- Seit 2.66.4: Logo-Grösse einer bereits veröffentlichten Umfrage anpassen (nur Admin-Link, nur mit eigenem Logo) -->
    <div class="logo-sz" id="logoSzBox" hidden>
      <label for="lsSize" data-i="lsTitle"></label>
      <div class="pro-inline"><input type="range" id="lsSize" min="24" max="69" step="1" value="40"><output id="lsOut" for="lsSize"></output></div>
      <img id="lsPrev" class="logo-img" alt="">
    </div>
    <div class="row">
      <button class="btn btn-accent btn-sm btn-ic btn-act" id="btnExport" type="button"><span class="tsi tsi-sheet" aria-hidden="true"></span><span data-i="exportExcel"></span></button>
      <button class="btn btn-ghost btn-sm btn-ic btn-act" id="btnExportPdf" type="button"><span class="tsi tsi-print" aria-hidden="true"></span><span data-i="exportPdf"></span></button>
      <button class="btn btn-ghost btn-sm btn-ic btn-act" id="btnRefresh" type="button"><span class="tsi tsi-refresh" aria-hidden="true"></span><span data-i="refresh"></span></button>
      <?php /* seit 2.132.6 ausgeblendet: doppelt zum Kasten «Teilnehmer-Link zum Teilen» oben (Knopf und Handler bleiben für Rückwärtskompatibilität) */ ?>
      <button class="btn btn-ghost btn-sm btn-ic btn-act" id="btnCopyShare" type="button" hidden><span class="tsi tsi-link" aria-hidden="true"></span><span data-i="copyShare"></span></button>
      <button class="btn btn-ghost btn-sm btn-ic btn-act" id="btnSaveAcc" type="button" hidden><span class="tsi tsi-user" aria-hidden="true"></span><span data-i="saveToAcc"></span></button>
      <?php /* seit 2.121.0: Als neue Umfrage kopieren (Premium) */ ?>
      <button class="btn btn-ghost btn-sm btn-act dup-btn" id="btnDupForm" type="button" hidden><span class="tsi tsi-copy" aria-hidden="true"></span><span data-i="dupForm"></span><span class="pro-badge" data-i="proBadge" hidden></span></button>
    </div>
    <p class="hint dup-note" id="dupNote" role="status" hidden><span data-i="dupNeedPro"></span> <a href="<?php echo htmlspecialchars((string) ($links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="proPremiumLink"></a></p>
    <div id="orgSaveA" hidden></div>
    <!-- Seit 2.100.0: Hinweis auf nicht entschlüsselbare Antworten mit Bereinigung (nur sichtbar, wenn es solche gibt) -->
    <div class="warn" id="badRespWarn" role="status" hidden><span id="badRespTxt"></span><button class="btn btn-sm btn-danger" id="btnBadResp" type="button" data-i="badRespDel"></button></div>
    <div class="tabs" role="tablist">
      <button role="tab" id="tabSum" aria-selected="true" data-i="tabSummary"></button>
      <button role="tab" id="tabResp" aria-selected="false" data-i="tabResponses"></button>
      <button role="tab" id="tabMail" aria-selected="false" data-i="tabMail" hidden></button><?php /* seit 2.110.0: Verteiler-Abgleich (nur bei Fragen vom Typ «E-Mail»; Skript: maillist.js) */ ?>
    </div>
    <div id="aSummary"></div>
    <div id="aResponses" hidden></div>
    <div id="aMail" hidden data-premium="<?php echo htmlspecialchars((string) ($this->links['premium'] ?? ''), ENT_QUOTES); ?>"></div>
    <div class="admin-actions">
      <button class="btn btn-ghost btn-sm btn-ic btn-act" id="btnClose" type="button"><span class="tsi tsi-lock" id="btnCloseIc" aria-hidden="true"></span><span id="btnCloseTxt"></span></button>
      <button class="btn btn-danger btn-sm btn-ic btn-act" id="btnDelete" type="button"><span class="tsi tsi-trash" aria-hidden="true"></span><span data-i="deleteForm"></span></button>
      <button class="btn btn-ghost btn-sm btn-act" id="btnNew" type="button" data-i="newForm"></button><!-- ohne Symbol: der Text beginnt bereits mit «+» -->
    </div>
  </section>

</main>

<!-- Seit 2.123.0: Druckvorschau der Auswertung (PDF / Drucken) im Layout der Terminsuche-Druckvorschau: Diagramme, Kennzahlen und Freitext-Antworten wie in der Übersicht -->
<dialog id="pvDlg" class="pv-dlg" aria-labelledby="pvH">
  <div class="pv-head"><h2 id="pvH" data-i="pvTitle"></h2></div>
  <div class="pv-body">
    <div class="pv-opts">
      <fieldset class="pv-fs"><legend data-i="pvFormat"></legend>
        <div class="pv-seg"><input type="radio" name="pvOrient" id="pvOrientP" value="port"><label for="pvOrientP" data-i="pvPort"></label><input type="radio" name="pvOrient" id="pvOrientL" value="land"><label for="pvOrientL" data-i="pvLand"></label></div>
      </fieldset>
      <fieldset class="pv-fs"><legend data-i="pvShow"></legend>
        <label class="pv-chk" id="pvTextsRow" hidden><input type="checkbox" id="pvTexts" checked><span data-i="pvTexts"></span></label>
        <label class="pv-chk" id="pvQrRow" hidden><input type="checkbox" id="pvQr" checked><span data-i="pvQr"></span></label>
        <label class="pv-chk" id="pvOneRow"><input type="checkbox" id="pvOne"><span data-i="pvOne"></span></label>
        <div class="pv-scale" id="pvScaleRow"><label for="pvScale" data-i="pvScale"></label><span class="pv-scale-in"><input type="number" id="pvScale" min="30" max="200" step="5" value="100" inputmode="numeric" aria-describedby="pvScaleHint"><span class="pv-scale-u" aria-hidden="true">%</span></span></div>
        <p class="hint pv-scale-hint" id="pvScaleHint" data-i="pvScaleHint"></p>
      </fieldset>
      <?php /* Seit 2.151.0: Sortieren und Filtern (Zeitraum, Teilgruppe, Sortierung, Fragen); nur Darstellung im Browser */ ?>
      <fieldset class="pv-fs pv-flt" id="pvFltFs" hidden><legend data-i="pvFlt"></legend>
        <div class="field pv-f pv-f2" id="pvPerRow"><div><label for="pvFrom" data-i="pvFrom"></label><select id="pvFrom"></select></div><div><label for="pvTo" data-i="pvTo"></label><select id="pvTo"></select></div></div>
        <div class="field pv-f" id="pvSubRow"><label for="pvSubQ" data-i="pvSubQ"></label><select id="pvSubQ"></select></div>
        <div class="field pv-f" id="pvSubORow" hidden><label for="pvSubO" data-i="pvSubO"></label><select id="pvSubO"></select></div>
        <div class="field pv-f" id="pvOptSortRow"><label for="pvOptSort" data-i="pvOptSort"></label><select id="pvOptSort"><option value="in" data-i="pvOptIn"></option><option value="cnt" data-i="pvOptCnt"></option></select></div>
        <div class="field pv-f" id="pvQsRow"><span class="pv-fl" id="pvQsL" data-i="pvQs"></span><div class="pv-cols" id="pvQs" role="group" aria-labelledby="pvQsL"></div></div>
        <button type="button" class="btn btn-ghost btn-sm pv-reset" id="pvFReset" data-i="pvFReset" hidden></button>
      </fieldset>
      <p class="hint pv-hint" id="pvHint" role="status" aria-live="polite" hidden></p>
      <p class="hint" id="pvPages" role="status" aria-live="polite"></p>
    </div>
    <div class="pv-stage" id="pvStage" role="group" data-i-aria="pvPreviewAria" aria-label="Vorschau des Ausdrucks"><div class="pv-fit" id="pvFit"><div class="pv-paper" id="pvPaper"></div></div></div>
  </div>
  <div class="pv-foot"><button type="button" class="btn btn-ghost" id="pvCloseBtn" data-i="pvClose"></button><button type="button" class="btn btn-accent" id="pvPrint" data-i="pvPrint"></button></div>
</dialog>

<footer class="wrap"><span class="ts-fl-links"><a href="<?php echo htmlspecialchars((string) ($links['pageFeatures'] ?? '#'), ENT_QUOTES); ?>" data-i="footerFeatures"></a> · <a href="<?php echo htmlspecialchars((string) ($links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="footerPricing"></a> · <a href="<?php echo htmlspecialchars((string) ($links['pageGuide'] ?? '#'), ENT_QUOTES); ?>" data-i="footerGuide"></a><?php if (!empty($links['faq'])) : ?> · <a href="<?php echo $links['faq']; ?>" data-i="footerFaq"></a><?php endif; ?><?php if (!empty($links['feedback'])) : ?> · <a href="<?php echo $links['feedback']; ?>" data-i="footerFeedback"></a><?php endif; ?> · <a href="<?php echo $links['privacy']; ?>" data-i="footerPrivacy"></a> · <a href="<?php echo $links['imprint']; ?>" data-i="footerImprint"></a> · <a href="<?php echo htmlspecialchars((string) ($links['terms'] ?? ''), ENT_QUOTES); ?>" data-i="footerTerms"></a></span><br><span data-i="footer"></span></footer> <?php /* 2.51.0: einheitliche Fusszeile (gleiche Links und Reihenfolge wie das Fusszeilen-Modul des Page Builders) */ ?>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="tsu-config"><?php echo $config; ?></script>
