<?php
/**
 * terminsuche – Ansicht «termin».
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

/** @var \FreiLine\Component\Terminsuche\Site\View\Termin\HtmlView $this */
$links  = $this->links;
$config = $this->configJson;
// Seit 2.72.0: «Neue Terminsuche» (?mode=create, ohne ?p=) – die Willkommensansicht wird nicht mehr kurz angezeigt, bevor das Skript auf das Erstellformular umschaltet.
// BACKWARD COMPATIBILITY: Das Skript entscheidet unverändert selbst (show('viewCreate')); hier wird nur der sichtbare Ausgangszustand des HTML angepasst.
$hasPoll = (string) \Joomla\CMS\Factory::getApplication()->getInput()->getString('p', '') !== '';
// Seit 2.73.0: auch bei Teilnehmer- und Admin-Links (?p=…) wird die Willkommensansicht nicht mehr kurz angezeigt, bevor die Umfrage geladen ist.
$createFirst = $hasPoll || $this->mode === 'create';
?>
<canvas id="particleCanvas" aria-hidden="true"></canvas>

<!-- Seit 2.89.7: Kopfzeile ausserhalb des Inhalts-.wrap, einheitliche Position (siehe termin.css) -->
<header><div class="hdr-wrap">

    <a class="logo" href="<?php echo $links['home']; ?>">termin<em>suche</em></a>

    <!-- Seit 2.4.0: Konto-Zugang auch in der Terminsuche (Terminsuchen im Konto verwalten) -->
    <div class="hdr-right">
      <a class="btn btn-ghost acc-btn" id="accBtn" href="<?php echo $links['account']; ?>" data-i="accLink"></a>
    <?php echo $this->langMenu; ?>
    </div>

  </div></header>

<div class="wrap">



  <!-- ===== Startseite ===== -->

  <section id="viewHome"<?php echo $createFirst ? ' hidden' : ''; ?>>


    <?php /* seit 2.142.0: Beta-Hinweis nur auf Testserver und Entwicklungsadressen, nicht auf den Live-Domains. BACKWARD COMPATIBILITY: Markup, IDs und Klassen des Hinweises unverändert. */
if (!\FreiLine\Component\Terminsuche\Site\Service\Lang::isLiveHost(\Joomla\CMS\Uri\Uri::getInstance()->getHost())) : ?>
<aside class="beta-notice" role="status" aria-live="polite">
      <span class="beta-icon tsi tsi-flask" aria-hidden="true"></span>
      <span><span data-i="betaNotice"></span> <a id="betaMail" href="<?php echo htmlspecialchars((string) ($links['feedback'] ?? '#'), ENT_QUOTES); ?>" data-i="betaMailLabel"></a></span>
    </aside>
<?php endif; ?>
    <!-- Seit 2.132.9: fester Hinweis, wenn ein Link nicht geöffnet werden konnte (per JS: loadErrShow) -->
    <div class="closed-note load-err" id="loadErr" role="alert" hidden><span class="tsi tsi-warn" aria-hidden="true"></span><div class="closed-note-txt"><strong id="loadErrH"></strong><span id="loadErrT"></span></div></div>

    <div class="hero">

      <span class="badge" data-i="badge"></span>

      <h1 data-i="h1"></h1>

      <p class="lede" data-i="lede"></p>

      <button class="btn btn-accent" data-act="show" data-arg="viewCreate" data-i="ctaCreate"></button>

    </div>

    <div class="steps reveal">

      <div tabindex="0"><b>1</b><span data-i="s1"></span></div>

      <div tabindex="0"><b>2</b><span data-i="s2"></span></div>

      <div tabindex="0"><b>3</b><span data-i="s3"></span></div>

    </div>

    <section class="features reveal" aria-labelledby="featuresTitle">
      <div class="features-head">
        <h2 id="featuresTitle" data-i="featuresTitle"></h2>
        <p data-i="featuresIntro"></p>
      </div>
      <div class="feature-grid">
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg></div>
          <h3 data-i="featurePollTitle"></h3><p data-i="featurePollText"></p>
        </article>
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.12.37.33.7.6 1 .3.27.68.4 1.1.4H21v4h-.09a1.7 1.7 0 0 0-1.51.6Z"/></svg></div>
          <h3 data-i="featureAdminTitle"></h3><p data-i="featureAdminText"></p>
        </article>
        <article class="feature-card" tabindex="0">
          <div class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/><path d="m14 7 3-3 3 3M17 4v7"/></svg></div>
          <h3 data-i="featureExcelTitle"></h3><p data-i="featureExcelText"></p>
        </article>
      </div>
      <div class="server-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="M9 12l2 2 4-4"/></svg><span data-i="serverNote"></span></div>
    </section>

    <!-- Seit 2.38.0: Premium-Funktionen auf der Startseite (klar gekennzeichnet, optional) -->
    <section class="home-prem reveal" aria-labelledby="homePremT">
      <span class="pro-badge" data-i="homePremBadge"></span>
      <h2 id="homePremT" data-i="homePremTitle"></h2>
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



  <!-- ===== Erstellen ===== -->

  <section id="viewCreate" hidden>

    <!-- Seit 2.129.0: Formular und Live-Vorschau nebeneinander (breite Bildschirme) bzw. untereinander -->
    <div class="tc-main">

    <h2 data-i="createH"></h2>

    <p class="dr-hint" id="drHint" role="status" aria-live="polite" hidden></p><!-- seit 2.99.0: Hinweis «Bearbeitet wird der Entwurf …» -->
    <p class="dr-hint dup-hint" id="dupHint" role="status" hidden></p><!-- seit 2.121.0: Hinweis «Kopie von …» -->
    <p class="dr-hint edit-hint" id="editHint" role="status" hidden></p><!-- seit 2.131.0: Hinweis «Du bearbeitest …» (gleicher Link) -->
    <!-- Seit 2.99.0: gespeicherte Entwürfe (nur sichtbar, wenn vorhanden; Skript: drafts.js) -->
    <div id="drBox" class="dr-wrap" hidden></div>

    <!-- Seit 2.36.0: Vorlagen für Terminumfragen (Premium; lokal im Browser oder im Team-Bereich) -->
    <div id="orgPick" class="panel" hidden></div><!-- seit 2.68.0: Organisation wählen (nur bei mehreren) -->
    <p class="pro-note ok" id="orgCtx" role="status" hidden></p>
    <details class="panel tpl-panel" id="tplPanel">
      <summary><strong data-i="tplTitle"></strong> <span class="pro-badge" data-i="proBadge"></span></summary>
      <p class="hint" data-i="tplHint"></p>
      <div class="tpl-row"><div class="field" style="flex:1 1 200px;margin:0"><select id="tplSel" data-i-aria="tplTitle"></select></div>
        <button class="btn btn-sm" type="button" id="tplLoad" data-i="tplLoad"></button>
        <button class="btn btn-sm btn-ghost" type="button" id="tplDel" data-i="tplDel"></button></div>
      <div class="tpl-row"><div class="field" style="flex:1 1 200px;margin:0"><input type="text" id="tplName" maxlength="60" autocomplete="off" data-i-placeholder="tplName"></div>
        <button class="btn btn-sm btn-accent" type="button" id="tplSave" data-i="tplSave"></button>
        <button class="btn btn-sm" type="button" id="tplSaveTeam" data-i="tplSaveTeam" hidden></button></div>
      <div class="tpl-row" id="orgTplRow" hidden><div class="field" style="flex:1 1 200px;margin:0"><select id="orgTplTarget" data-i-aria="orgTplSaveLbl"></select></div>
        <button class="btn btn-sm" type="button" id="orgTplSaveBtn" data-i="orgTplSaveBtn"></button></div>
      <p class="pro-note warn" id="tplNote" hidden data-i="tplNeedPro"></p>
    </details>
    <?php /* Seit 2.148.0: Mehrsprachige Terminsuche (für alle, wie bei den Umfragen). Anzahl Sprachen, je Sprache Auswahl oder eigener Name. Skript: termin.js (mlRender) */ ?>
    <div class="panel ml-panel" id="mlPanel">
      <strong data-i="lgTitle"></strong>
      <p class="hint" data-i="lgHint"></p>
      <div class="field ml-count"><label for="mlCount" data-i="lgCount"></label><select id="mlCount"></select></div>
      <div id="mlRows" class="ml-rows" hidden></div>
    </div>

    <div class="panel">

      <div class="field"><label for="fTitle" data-i="fTitle"></label><label class="ml-tag ml-tag-main" for="fTitle" id="mlTagTitle" hidden></label><input id="fTitle" maxlength="120" autocomplete="off" enterkeyhint="next"><div id="mlXTitle" hidden></div></div>

      <div class="field"><label for="fDesc" data-i="fDesc"></label><label class="ml-tag ml-tag-main" for="fDesc" id="mlTagDesc" hidden></label><textarea id="fDesc" rows="2" maxlength="1500"></textarea><div class="char-counter" id="fDescCounter" aria-live="polite"></div><div id="mlXDesc" hidden></div></div>

      <div class="field">
        <label data-i="fType"></label>
        <div class="type-switch">
          <div class="type-choice"><input type="radio" name="pollType" id="typeDate" value="date" checked data-change="setPollType" data-arg="date"><label for="typeDate"><strong data-i="typeDate"></strong><span data-i="typeDateHint"></span></label></div>
          <div class="type-choice"><input type="radio" name="pollType" id="typeText" value="text" data-change="setPollType" data-arg="text"><label for="typeText"><strong data-i="typeText"></strong><span data-i="typeTextHint"></span></label></div>
          <div class="type-choice"><input type="radio" name="pollType" id="typeList" value="list" data-change="setPollType" data-arg="list"><label for="typeList"><strong data-i="typeList"></strong><span data-i="typeListHint"></span></label></div>
        </div>
      </div>

      <div class="field" id="dateFields">
        <label data-i="fDates"></label>
        <div class="date-row">
          <input type="text" id="fDate" inputmode="numeric" data-i-placeholder="datePh" placeholder="TT.MM.JJJJ" maxlength="10"><input type="time" id="fTime" data-i-aria="ariaTime" aria-label="Optionale Uhrzeit">
          <button class="btn btn-ghost btn-sm" style="width:auto" data-act="addDate" data-i="fAdd"></button>
        </div>
        <div id="dateList" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>
        <p class="hint" data-i="fTimeHint"></p>
        <!-- Seit 2.45.0: Standort und Dauer der ganzen Terminsuche (optional, verschlüsselt) -->
        <div class="loc-dur-grid">
          <div class="field"><label for="fLocation" data-i="fLocation"></label><label class="ml-tag ml-tag-main" for="fLocation" id="mlTagLoc" hidden></label><input type="text" id="fLocation" maxlength="160" autocomplete="off" data-i-placeholder="fLocationPh"><div id="mlXLoc" hidden></div></div>
          <div class="field"><label for="fDur" data-i="fDuration"></label>
            <select id="fDur"><option value="" data-i="durNone"></option><option value="15" data-i="dur15"></option><option value="30" data-i="dur30"></option><option value="60" data-i="dur1"></option><option value="120" data-i="dur2"></option><option value="180" data-i="dur3"></option><option value="240" data-i="dur4"></option><option value="other" data-i="durOther"></option></select>
            <div id="fDurOtherWrap" hidden style="margin-top:8px"><input type="text" id="fDurOther" inputmode="numeric" maxlength="5" placeholder="hh:mm" data-i-placeholder="timePh" data-i-aria="durOtherAria" aria-label="Dauer hh:mm"></div>
          </div>
        </div>
        <p class="hint" data-i="fDurHint"></p>
      </div>

      <div class="field" id="textFields" hidden>
        <label data-i="fOptions"></label>
        <div class="option-row">
          <input type="text" id="fOption" maxlength="300" autocomplete="off" enterkeyhint="done">
          <button class="btn btn-ghost btn-sm" data-act="addTextOption" data-i="fAddOption"></button>
        </div>
        <div class="char-counter" id="fOptionCounter" aria-live="polite"></div>
        <div id="optionList" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>
        <div id="mlXOpts" hidden></div><?php /* seit 2.148.0: Übersetzungen der Antwortmöglichkeiten */ ?>
        <p class="hint" data-i="fOptionsHint"></p>
        <div class="field" style="margin-top:var(--s2);margin-bottom:0">
          <label id="textAnswerModeLbl" data-i="textAnswerMode"></label>
          <!-- Seit 2.130.0: «Ja / Nein» ist Standard (markiert); «Vielleicht» steht als optionales Kästchen direkt darunter (#textMaybeSlot, per JS hierher verschoben);
               «Freitext» muss bewusst gewählt werden. Breite Bildschirme: Karten nebeneinander, Kästchen unter «Ja / Nein»; schmal: Ja/Nein → Kästchen → Freitext. -->
          <div class="answer-mode-grid" role="radiogroup" aria-labelledby="textAnswerModeLbl">
            <div class="type-choice am-choice"><input type="radio" name="textAnswerMode" id="textAnswerChoice" value="choice" checked data-change="setTextAnswerMode" data-arg-value="1"><label for="textAnswerChoice"><strong class="am-head"><b data-i="textAnswerChoice"></b><em class="am-std" data-i="textAnswerStd"></em></strong><span data-i="textAnswerChoiceHint"></span></label></div>
            <div class="answer-maybe-slot" id="textMaybeSlot" hidden></div>
            <div class="type-choice am-free"><input type="radio" name="textAnswerMode" id="textAnswerFree" value="text" data-change="setTextAnswerMode" data-arg-value="1"><label for="textAnswerFree"><strong data-i="textAnswerFree"></strong><span data-i="textAnswerFreeHint"></span></label></div>
          </div>
        </div>
      </div>


      <div class="field" id="listFields" hidden>
        <label data-i="listFormat"></label>
        <div class="list-format-grid">
          <div><input type="radio" name="listFormat" id="lfDateText" value="dateText" checked data-change="setListFormat" data-arg-value="1"><label for="lfDateText" data-i="lfDateText"></label></div>
          <div><input type="radio" name="listFormat" id="lfTextDate" value="textDate" data-change="setListFormat" data-arg-value="1"><label for="lfTextDate" data-i="lfTextDate"></label></div>
          <div><input type="radio" name="listFormat" id="lfTextOnly" value="textOnly" data-change="setListFormat" data-arg-value="1"><label for="lfTextOnly" data-i="lfTextOnly"></label></div>
          <div><input type="radio" name="listFormat" id="lfRsvp" value="rsvp" data-change="setListFormat" data-arg-value="1"><label for="lfRsvp" data-i="lfRsvp"></label></div>
        </div>
        <p class="hint" id="listFormatHint"></p>
        <div class="list-builder" id="listBuilder">
          <div class="field" id="listPrimaryBox"><label id="listPrimaryLabel"></label><div class="option-row"><input id="listPrimaryInput" maxlength="120"><button type="button" class="btn btn-ghost btn-sm" data-act="addListItem" data-arg="primary" data-i="fAddOption"></button></div><div id="listPrimaryItems" class="chip-list"></div><div id="mlXPri" hidden></div></div>
          <div class="field" id="listSecondaryBox"><label id="listSecondaryLabel"></label><div class="option-row"><input id="listSecondaryInput" maxlength="120"><button type="button" class="btn btn-ghost btn-sm" data-act="addListItem" data-arg="secondary" data-i="fAddOption"></button></div><div id="listSecondaryItems" class="chip-list"></div><div id="mlXSec" hidden></div></div>
          <div class="full" id="rsvpFields" hidden>
            <div class="entry-grid" style="grid-template-columns:1fr 1fr;">
<div class="field"><label data-i="eventDate"></label><input type="text" id="eventDate" inputmode="numeric" data-i-placeholder="datePh" placeholder="TT.MM.JJJJ" maxlength="10"></div>
<div class="field"><label data-i="eventStart"></label><input type="time" id="eventStart" data-i-aria="ariaStart" aria-label="Optionale Beginnzeit"></div>
<div class="field"><label data-i="eventEndDate"></label><input type="text" id="eventEndDate" inputmode="numeric" data-i-placeholder="datePh" placeholder="TT.MM.JJJJ" maxlength="10"></div>
<div class="field"><label data-i="eventEnd"></label><input type="time" id="eventEnd" data-i-aria="ariaEnd" aria-label="Optionale Endzeit"></div>
<div class="field" style="grid-column:1 / -1;"><label for="eventLocation" data-i="eventLocation"></label><label class="ml-tag ml-tag-main" for="eventLocation" id="mlTagEvLoc" hidden></label><input type="text" id="eventLocation" maxlength="160" autocomplete="off"><div id="mlXEvLoc" hidden></div></div>
</div>
          </div>
          <div class="full decision-option">
            <input type="checkbox" id="listIncludeNote">
            <label for="listIncludeNote"><strong data-i="includeRemarks"></strong><span data-i="includeRemarksHint"></span></label>
          </div>
        </div>
      </div>

      <!-- Seit 2.151.0: «Pro Person nur eine Option» als eigenes Kästchen direkt unter den Terminen bzw. Optionen, unabhängig von «Maximale Eintragungen»
           (Poll-Feld oneChoice; nur Terminvorschläge und Ja/Nein-Abstimmungen, per JS ein-/ausgeblendet). -->
      <div class="field" id="oneField">
        <div class="decision-option">
          <input type="checkbox" id="fOneChoice">
          <label for="fOneChoice"><strong data-i="oneChoice"></strong><span data-i="oneChoiceHint"></span></label>
        </div>
      </div>

      <!-- Seit 2.125.0: Platzvergabe (nur Terminvorschläge und Ja/Nein-Abstimmungen; per JS ein-/ausgeblendet).
           Seit 2.126.0: «Maximale Eintragungen pro Termin/Option» mit Anzahl 1, 2, 3 oder «Andere Anzahl …» (1–999). Beschriftung je Umfrageart per JS (data-i wird umgestellt). -->
      <div class="field" id="slotField">
        <div class="decision-option">
          <input type="checkbox" id="fSlotOnce" aria-controls="slotCapBox slotOneBox">
          <label for="fSlotOnce"><strong id="slotOnceLbl" data-i="slotCapD"></strong><span id="slotOnceHintTxt" data-i="slotCapHintD"></span></label>
        </div>
        <div class="slot-cap" id="slotCapBox" hidden>
          <div class="slot-cap-row">
            <div class="slot-cap-cell">
              <label for="fSlotCap" data-i="slotCapSel"></label>
              <select id="fSlotCap"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="other" data-i="slotCapOther"></option></select>
            </div>
            <div class="slot-cap-cell" id="fSlotCapNumWrap" hidden>
              <label for="fSlotCapNum" data-i="slotCapNum"></label>
              <input type="text" id="fSlotCapNum" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" enterkeyhint="done" placeholder="1–999" aria-describedby="slotCapMsg">
            </div>
          </div>
          <p class="hint slot-cap-msg" id="slotCapMsg" hidden data-i="slotCapNumHint"></p>
        </div>
        <div class="decision-option sub-option" id="slotOneBox" hidden>
          <input type="checkbox" id="fSlotOne" checked>
          <label for="fSlotOne"><strong data-i="slotOne"></strong><span data-i="slotOneHint"></span></label>
        </div>
      </div>

      <div class="field" id="maybeField"><!-- seit 2.130.0 mit id: bei Freitext-Abstimmungen steht dieses Feld unter «Ja / Nein» (#textMaybeSlot) -->
        <div class="decision-option" id="maybeOption">
          <input type="checkbox" id="fAllowMaybe" aria-describedby="maybeOffNote">
          <label for="fAllowMaybe"><strong data-i="allowMaybe"></strong><span data-i="allowMaybeHint"></span></label>
        </div>
        <p class="hint maybe-off-note" id="maybeOffNote" hidden data-i="maybeOffCap"></p>
      </div>

      <!-- Seit 2.125.0: Namen nur für die erstellende Person (Namen und Zusatzangaben zusätzlich mit dem Schlüssel des Admin-Links verschlüsselt) -->
      <div class="field" id="hideNamesField">
        <div class="decision-option">
          <input type="checkbox" id="fHideNames">
          <label for="fHideNames"><strong data-i="hideNames"></strong><span data-i="hideNamesHint"></span></label>
        </div>
      </div>

      <div class="field" id="expireField"><!-- seit 2.131.0 mit id: beim Bearbeiten ausgeblendet (Löschfrist liegt auf dem Server) -->

        <label data-i="fExpire"></label>

        <select id="fExpire">

          <option value="7" data-i="e7"></option><option value="30" data-i="e30"></option>

          <option value="90" data-i="e90"></option><option value="180" data-i="e180"></option>

          <option value="365" data-i="e365"></option>

          <option value="548" selected data-i="e548"></option>

          <option value="730" data-i="e730"></option>
          <option value="1095" data-i="e1095"></option><option value="1825" data-i="e1825"></option><option value="3650" data-i="e3650"></option>

        </select>

        <p class="hint" data-i="fExpireHint"></p>
        <p class="pro-note warn" id="proRetNote" role="status" hidden data-i="proRetNote"></p>

      </div>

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
      <!-- Premium (seit 2.25.0): eigenes Logo und Farbe (Vorschau seit 2.129.0 in der Live-Vorschau des Formulars); Erstellen nur mit Lizenz (2.27.0) -->
      <details class="field pro-box" id="proBox">
        <summary><span data-i="proTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="proHint"></p>
        <div class="pro-grid pro-grid-1"><!-- seit 2.129.0: Vorschau steht in der Live-Vorschau des Formulars -->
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
        </div>
      </details>

      <!-- Seit 2.32.0 (Premium): Zusatzfragen an Teilnehmende (Termin- und Auswahl-Umfragen) -->
      <details class="field pro-box" id="extBox">
        <summary><span data-i="extTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="extHint"></p>
        <div id="extRows">
          <div class="ext-row"><input type="text" data-ext="0" maxlength="60" autocomplete="off" data-i-placeholder="extPh"><label class="ext-req"><input type="checkbox" data-extreq="0"> <span data-i="extReq"></span></label></div>
          <div class="ext-row"><input type="text" data-ext="1" maxlength="60" autocomplete="off" data-i-placeholder="extPh"><label class="ext-req"><input type="checkbox" data-extreq="1"> <span data-i="extReq"></span></label></div>
          <div class="ext-row"><input type="text" data-ext="2" maxlength="60" autocomplete="off" data-i-placeholder="extPh"><label class="ext-req"><input type="checkbox" data-extreq="2"> <span data-i="extReq"></span></label></div>
          <div class="ext-row"><input type="text" data-ext="3" maxlength="60" autocomplete="off" data-i-placeholder="extPh"><label class="ext-req"><input type="checkbox" data-extreq="3"> <span data-i="extReq"></span></label></div>
          <div class="ext-row"><input type="text" data-ext="4" maxlength="60" autocomplete="off" data-i-placeholder="extPh"><label class="ext-req"><input type="checkbox" data-extreq="4"> <span data-i="extReq"></span></label></div>
        </div>
        <div id="mlXExt" hidden></div><?php /* seit 2.148.0: Übersetzungen der Zusatzfragen */ ?>
        <p class="hint" id="extPrivacy" data-i="extPrivacy"></p>
      </details>

      <!-- Seit 2.37.0 (Premium): Dateianhang -->
      <details class="field pro-box" id="attBox">
        <summary><span data-i="attTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="attHint"></p>
        <input type="file" id="attFile" aria-labelledby="attBox">
        <p class="hint" id="attChosen" aria-live="polite"></p>
        <button type="button" class="btn btn-sm btn-ghost" id="attRemove" data-i="attRemove" hidden></button>
        <p class="hint" data-i="attPrivacy"></p>
      </details>

      <!-- Seit 2.69.0 (Organisation): Bezeichnung des Namensfelds -->
      <details class="field pro-box" id="nameBox" hidden>
        <summary><span data-i="nameTitle"></span> <span class="pro-badge" data-i="proBadge"></span></summary>
        <p class="hint" data-i="nameHint"></p>
        <label class="ml-tag ml-tag-main" for="nameLabel" id="mlTagName" hidden></label><input type="text" id="nameLabel" maxlength="40" autocomplete="off" data-i-placeholder="namePh"><div id="mlXName" hidden></div>
      </details>

      <!-- Seit 2.99.0: «Als Entwurf speichern» als zweite Aktion neben dem Erstellen (Hauptaktion rechts bzw. auf dem Handy oben) -->
      <div class="dr-bar">
        <div class="dr-btns">
          <button type="button" class="btn btn-ghost" id="btnDraft" data-act="saveDraft" data-i="drSave"></button>
          <button type="button" class="btn btn-ghost" id="editCancelBtn" data-act="editCancel" data-i="editCancel" hidden></button><!-- seit 2.131.0 -->
          <button class="btn btn-accent" data-act="createPoll" data-i="fSubmit"></button>
        </div>
      </div>

    </div>

    </div><!-- /.tc-main -->

    <!-- Seit 2.129.0: Live-Vorschau – die echte Teilnehmeransicht (#viewPoll wird hierher verschoben und aus den aktuellen Eingaben gezeichnet).
         Nur im Browser: nichts wird gespeichert oder gesendet. Vergrössern zeigt sie in Seitenbreite. -->
    <div class="tprev-col" id="tPrevCol" aria-hidden="true"></div><!-- Platzhalter der rechten Spalte (breite Bildschirme): an ihm richtet das Skript die mitlaufende Vorschau aus -->
    <aside class="tprev" id="tPrev" aria-labelledby="tPrevH">
      <div class="tprev-bar">
        <div class="tprev-hd"><h3 id="tPrevH" data-i="proPreview"></h3><p class="hint" id="tPrevSub" data-i="tprevSub"></p></div>
        <button type="button" class="btn btn-sm btn-ghost btn-ic tprev-max-btn" id="tPrevMax" aria-pressed="false"><span class="tsi tsi-expand" aria-hidden="true"></span><span id="tPrevMaxT" data-i="tprevMax"></span></button>
      </div>
      <div class="tprev-stage" id="tPrevStage">
        <div class="tprev-page poll-view" id="tPrevPage">
          <div class="pro-prev-head tprev-hdr" aria-hidden="true"><img id="tPrevLogo" class="pro-prev-logo" alt="" hidden><span class="pro-prev-brand" id="tPrevBrand">termin<em>suche</em></span><span class="pro-prev-menu" data-i="proPrevMenu"></span></div>
          <p class="tprev-empty" id="tPrevEmpty" hidden></p>
          <div class="tprev-slot" id="tPrevSlot"></div>
        </div>
      </div>
    </aside>

  </section>



  <!-- ===== Erfolg / Links ===== -->

  <section id="viewLinks" hidden>

    <h2 data-i="linksH"></h2>

    <div class="panel">

      <p><strong data-i="shareL"></strong></p>
      <div class="link-block">
        <div class="link-row">
          <div class="linkbox" id="shareLink"></div>
          <button class="btn btn-sm btn-accent btn-ic" type="button" data-act="copy" data-arg="shareLink"><span class="tsi tsi-copy" aria-hidden="true"></span><span data-i="copyBtn"></span></button>
        </div>
        <div class="share-row">
          <button class="btn btn-sm btn-accent btn-ic btn-wa" type="button" data-act="shareVia" data-arg="whatsapp"><span class="tsi tsi-chat" aria-hidden="true"></span><span>WhatsApp</span></button>
          <!-- Seit 2.129.0: E-Mail mit Vorlage «Per Sie» / «Per Du» (Auswahlmenü; Text je Art der Umfrage) -->
          <div class="mail-menu">
            <button class="btn btn-sm btn-ghost btn-ic mail-menu-btn" type="button" id="mailMenuBtnL" data-act="mailMenu" aria-haspopup="menu" aria-expanded="false" aria-controls="mailMenuL"><span class="tsi tsi-mail" aria-hidden="true"></span><span data-i="shareMail"></span><span class="tsi tsi-chev mm-chev" aria-hidden="true"></span></button>
            <div class="mail-menu-list" id="mailMenuL" role="menu" aria-labelledby="mailMenuBtnL" hidden>
              <button type="button" role="menuitem" class="mm-item" data-act="shareVia" data-arg="mailS"><span class="mm-t" data-i="mailFmtS"></span><span class="mm-s" data-mm-greet="S"></span></button>
              <button type="button" role="menuitem" class="mm-item" data-act="shareVia" data-arg="mailD"><span class="mm-t" data-i="mailFmtD"></span><span class="mm-s" data-mm-greet="D"></span></button>
            </div>
          </div>
          <button class="btn btn-sm btn-ghost btn-ic share-more" type="button" id="shareMore" data-act="shareVia" data-arg="more" hidden><span class="tsi tsi-share" aria-hidden="true"></span><span data-i="shareMore"></span></button>
        </div>
      </div>

      <div id="mlLinksL" hidden></div><?php /* seit 2.148.0: Teilnahme-Links je Sprache */ ?>

      <p style="margin-top:var(--s3)"><strong data-i="adminL"></strong></p>
      <div class="link-block">
        <div class="link-row">
          <div class="linkbox" id="adminLink"></div>
          <button class="btn btn-sm btn-ghost btn-ic" type="button" data-act="copy" data-arg="adminLink"><span class="tsi tsi-copy" aria-hidden="true"></span><span data-i="copyBtn"></span></button>
        </div>
      </div>

      <div class="warn"><span class="tsi tsi-warn" aria-hidden="true"></span><span data-i="linksHint"></span></div>

    </div>

    <div class="final-banner team-offer" id="teamOffer" hidden><span data-i="teamOffer"></span><button class="btn btn-sm btn-accent" type="button" id="btnTeamSave" data-i="teamSave"></button></div>

    <a class="btn" id="goPoll" data-i="openPoll"></a>

    <!-- Seit 2.2.0: Admin-Link im Umfragen-Konto ablegen (Übergabe nur im URL-Fragment) -->
    <div class="offer" id="accOffer"><span data-i="saveToAccHint"></span><button class="btn btn-sm btn-accent" data-act="saveToAcc" data-i="saveToAcc"></button></div>
    <p class="offer" id="accSaved" role="status" hidden></p>
    <div id="orgSaveT" hidden></div>

  </section>



  <!-- ===== Umfrage ===== -->

  <!-- Seit 2.148.0: Sprachwahl einer mehrsprachigen Terminsuche (Link ohne Sprache) -->
  <section id="viewLang" hidden>
    <div class="panel ml-pick">
      <h2 id="lpTitle"></h2>
      <p class="hint" data-i="lgPickHint"></p>
      <div class="ml-pick-list" id="lpList" role="group" aria-labelledby="lpTitle"></div>
    </div>
  </section>

  <section id="viewPoll" hidden>

    <!-- Seit 2.66.7: Titel, Ort/Dauer, dann Beschreibung (kein Typ-Hinweis mehr sichtbar) -->
    <div class="poll-head">
      <h2 id="pollTitle"></h2>
      <p class="poll-info" id="pollInfo" hidden></p>
      <p class="lede" id="pollDesc"></p>
    </div>
    <div class="ml-switch" id="tLangSw" hidden></div><?php /* seit 2.148.0: Sprachumschalter mehrsprachiger Terminsuchen */ ?>
    <!-- Seit 2.30.0: festgelegter Termin + Kalenderdatei (.ics) -->
    <div class="final-banner" id="finBanner" hidden>
      <div><div id="finMain"><strong data-i="finBanner"></strong> <span id="finText"></span></div><p class="final-info" id="finInfo"></p></div>
      <button class="btn btn-sm btn-accent" type="button" id="finIcsBtn" data-act="finalIcs" data-i="finIcs"></button>
    </div>

    <div class="list-event-heading" id="listEventHeading" hidden></div>
    <!-- Seit 2.3.0 oberhalb der Tabelle: Eintragungsformular der Liste zuoberst -->
    <div class="panel" id="votePanel">

      <div class="entry-fields" id="entryFields" hidden></div>

      <button class="btn btn-accent" data-act="submitVote" data-i="vSubmit"></button>

    </div>

    <!-- Seit 2.17.0: Ansicht drehen (seit 2.18.0 für alle Umfragetypen) -->
    <div class="extra-fill panel" id="extraFill" hidden></div>
    <div class="att-view panel" id="attView" hidden></div>
    <!-- Seit 2.98.0: Hinweis bei beendeter Umfrage (nur Ansicht, keine Änderungen mehr); per JS ein-/ausgeblendet (renderPoll) -->
    <!-- Seit 2.125.0: Hinweise «Option nur 1x wählbar» und «Namen nicht sichtbar» (gleiche Gestaltung wie der Hinweis «beendet»; per JS gefüllt) -->
    <div class="closed-note poll-note" id="oneNote" role="note" hidden><span class="tsi tsi-check" aria-hidden="true"></span><div class="closed-note-txt"><strong data-i="oneNoteH"></strong><span data-i="oneNoteT"></span></div></div><?php /* seit 2.151.0: «Pro Person nur eine Option» ohne Platzvergabe */ ?>
    <div class="closed-note poll-note" id="slotNote" role="note" hidden><span class="tsi tsi-lock" aria-hidden="true"></span><div class="closed-note-txt"><strong data-i="slotNoteH"></strong><span id="slotNoteText"></span></div></div>
    <div class="closed-note poll-note" id="namesNote" role="note" hidden><span class="tsi tsi-eye" aria-hidden="true"></span><div class="closed-note-txt"><strong data-i="namesNoteH"></strong><span id="namesNoteText"></span></div></div>
    <div class="closed-note" id="closedNote" role="note" hidden><span class="tsi tsi-lock" aria-hidden="true"></span><div class="closed-note-txt"><strong data-i="closed"></strong><span data-i="closedNote"></span></div></div>
    <div class="matrix-tools" id="matrixTools" hidden><!-- Seit 2.94.0: Kompakte Ansicht (nur Handy, nur bei mehr als 3 Optionen; per JS ein-/ausgeblendet) --><button type="button" class="btn btn-ghost btn-sm" id="btnCompact" data-act="compact" aria-pressed="false" hidden><svg class="cm-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16M15 4v16"/><path d="M5.6 12h1.8M16.6 12h1.8"/></svg> <span data-i="compactBtn"></span></button><button type="button" class="btn btn-ghost btn-sm" id="btnTranspose" data-act="transpose" aria-pressed="false"><span class="tr-ico" aria-hidden="true">⇄</span> <span data-i="transposeBtn"></span></button><!-- Seit 2.92.0: Druckvorschau für alle Teilnehmenden (seit 2.94.0 mit Druckersymbol; auf dem Handy per JS unterhalb der Tabelle in #matrixBelow) --><button type="button" class="btn btn-ghost btn-sm" id="btnPrintPv" data-act="pvOpen"><svg class="pr-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4h10v5"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v6H7z"/></svg> <span data-i="pvBtn"></span></button></div>
    <div class="matrix-scroll"><table class="result-matrix" id="matrix"></table></div>
    <p class="hint no-ans-note" id="noAnsNote" hidden><span class="no-ans-key" aria-hidden="true">–</span> <span data-i="noAnswerNote"></span></p><!-- seit 2.131.0: Legende «keine Antwort» (nur wenn vorhanden) -->
    <div class="matrix-below" id="matrixBelow"></div>
    <div class="extra-admin" id="extraAdmin" hidden></div>



    <p class="poll-expiry-note" id="pollMeta"><span class="shield tsi tsi-shield" aria-hidden="true"></span><span id="pollMetaText"></span></p>

    <div id="adminPanel" hidden style="display:flex;gap:var(--s1);flex-wrap:wrap;margin-top:var(--s3)">
      <div id="orgSaveA" hidden style="width:100%"></div>

      <!-- Seit 2.5.0: Admin-Link als vertraulich kennzeichnen (wie bei den Umfragen) -->
      <div class="warn" style="width:100%;margin:0 0 var(--s1)"><span class="tsi tsi-key" aria-hidden="true"></span><span data-i="adminHint"></span></div>

      
<!-- Seit 2.9.0: Teilnehmer-Link jederzeit sichtbar -->
<div class="part-link"><strong data-i="partLinkTitle"></strong><span class="hint" data-i="partLinkHint"></span><div class="part-link-row"><input id="partLink" type="text" readonly data-i-aria="ariaPartLink" aria-label="Teilnehmer-Link"><button class="btn btn-sm btn-accent btn-ic" type="button" id="partLinkCopy" data-act="partLinkCopy"><span class="tsi tsi-copy" aria-hidden="true"></span><span data-i="partLinkCopy"></span></button></div><div class="share-row"><button class="btn btn-sm btn-accent btn-ic btn-wa" type="button" data-act="shareVia" data-arg="whatsapp" data-src="part"><span class="tsi tsi-chat" aria-hidden="true"></span><span>WhatsApp</span></button><div class="mail-menu"><button class="btn btn-sm btn-ghost btn-ic mail-menu-btn" type="button" id="mailMenuBtnP" data-act="mailMenu" aria-haspopup="menu" aria-expanded="false" aria-controls="mailMenuP"><span class="tsi tsi-mail" aria-hidden="true"></span><span data-i="shareMail"></span><span class="tsi tsi-chev mm-chev" aria-hidden="true"></span></button><div class="mail-menu-list" id="mailMenuP" role="menu" aria-labelledby="mailMenuBtnP" hidden><button type="button" role="menuitem" class="mm-item" data-act="shareVia" data-arg="mailS" data-src="part"><span class="mm-t" data-i="mailFmtS"></span><span class="mm-s" data-mm-greet="S"></span></button><button type="button" role="menuitem" class="mm-item" data-act="shareVia" data-arg="mailD" data-src="part"><span class="mm-t" data-i="mailFmtD"></span><span class="mm-s" data-mm-greet="D"></span></button></div></div><button class="btn btn-sm btn-ghost btn-ic share-more" type="button" data-act="shareVia" data-arg="more" data-src="part" hidden><span class="tsi tsi-share" aria-hidden="true"></span><span data-i="shareMore"></span></button></div></div>
<div id="mlLinksA" style="width:100%" hidden></div><?php /* seit 2.148.0: Teilnahme-Links je Sprache */ ?>

      <!-- Seit 2.8.0: Beschreibung nachträglich ändern; seit 2.131.0 daneben «Umfrage bearbeiten» (ganze Umfrage, gleicher Link) in einer Zeile -->
      <div class="desc-edit" style="width:100%">
        <div class="edit-row">
          <button class="btn btn-sm btn-ic edit-btn" type="button" id="editPollBtn" data-act="editPoll" hidden><span class="tsi tsi-pen" aria-hidden="true"></span><span data-i="editPoll"></span></button>
          <button class="btn btn-sm btn-ghost" id="descEditBtn" type="button" data-act="descEdit" data-i="descEdit"></button>
        </div>
        <div id="descEditBox" hidden>
          <div class="field"><label for="descEditText" data-i="fDesc"></label><textarea id="descEditText" rows="3" maxlength="1500"></textarea><span class="hint" data-i="descEmptyHint"></span></div>
          <div style="display:flex;gap:var(--s1);flex-wrap:wrap"><button class="btn btn-sm btn-accent" id="descEditSave" type="button" data-act="descEditSave" data-i="descSave"></button><button class="btn btn-sm btn-ghost" type="button" data-act="descEditCancel" data-i="descCancel"></button></div>
        </div>
      </div>


      <!-- Seit 2.121.0: Als neue Umfrage kopieren (Premium) -->
      <div class="dup-box">
        <button class="btn btn-sm btn-ghost dup-btn" type="button" id="dupBtn" data-act="dupPoll" hidden><span class="tsi tsi-copy" aria-hidden="true"></span><span data-i="dupPoll"></span><span class="pro-badge" data-i="proBadge" hidden></span></button>
        <p class="hint dup-note" id="dupNote" role="status" hidden><span data-i="dupNeedPro"></span> <a href="<?php echo htmlspecialchars((string) ($links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="proPremiumLink"></a></p>
      </div>

      <!-- Seit 2.66.4: Logo-Grösse einer bereits veröffentlichten Umfrage anpassen (nur Admin-Link, nur mit eigenem Logo) -->
      <div class="logo-sz" id="logoSzBox" hidden>
        <label for="lsSize" data-i="lsTitle"></label>
        <div class="pro-inline"><input type="range" id="lsSize" min="24" max="69" step="1" value="40"><output id="lsOut" for="lsSize"></output></div>
      </div>

      <!-- Seit 2.30.0: Termin festlegen (Premium) -->
      <div class="final-box" id="finBox" hidden>
        <div><strong data-i="finTitle"></strong> <span class="pro-badge" data-i="proBadge"></span></div>
        <p class="hint" data-i="finHint"></p>
        <div class="final-row">
          <div class="field" style="flex:1 1 220px;margin:0"><select id="finSelect" aria-label="" data-i-aria="finTitle"></select></div>
          <button class="btn btn-sm btn-accent" type="button" data-act="finalSet" data-i="finSet"></button>
          <button class="btn btn-sm btn-ghost" type="button" id="finClear" data-act="finalClear" data-i="finClear" hidden></button>
        </div>
      </div>
      <div class="admin-tools">
        <div class="field"><label for="filterName" data-i="filterName"></label><input id="filterName" type="search" maxlength="60" data-i-placeholder="filterNamePh"></div>
        <div class="field"><label for="filterOption" data-i="filterOption"></label><select id="filterOption"></select></div>
        <div class="field"><label for="filterVote" data-i="filterVote"></label><select id="filterVote"></select></div>
        <button class="btn btn-sm btn-accent" type="button" data-act="exportExcel" data-i="exportExcel"></button>
        <button class="btn btn-sm" type="button" data-act="exportPdf" data-i="exportPdf"></button>
      </div>
      <p class="filter-summary" id="filterSummary"></p>

      <button class="btn btn-sm" data-act="closeAsk" data-i="aClose"></button>

      <button class="btn btn-sm btn-danger" data-act="adminAct" data-arg="delete" data-i="aDelete"><?php /* seit 2.132.2: Gefahrenstil wie in den Umfragen */ ?></button>

    </div>

  </section>



<!-- Seit 2.92.0: Druckvorschau für Teilnehmende (Querformat/Hochformat, Namen, Zusatzfragen, QR-Code); Vorschau und Ausdruck verwenden denselben Aufbau -->
<dialog id="pvDlg" class="pv-dlg" aria-labelledby="pvH">
  <div class="pv-head"><h2 id="pvH" data-i="pvTitle"></h2></div>
  <div class="pv-body">
    <div class="pv-opts">
      <fieldset class="pv-fs"><legend data-i="pvFormat"></legend>
        <div class="pv-seg"><input type="radio" name="pvOrient" id="pvOrientL" value="land"><label for="pvOrientL" data-i="pvLand"></label><input type="radio" name="pvOrient" id="pvOrientP" value="port"><label for="pvOrientP" data-i="pvPort"></label></div>
      </fieldset>
      <fieldset class="pv-fs"><legend data-i="pvShow"></legend>
        <label class="pv-chk"><input type="checkbox" id="pvNames" checked><span data-i="pvNames"></span></label>
        <label class="pv-chk" id="pvExtrasRow" hidden><input type="checkbox" id="pvExtras" checked><span data-i="pvExtras"></span></label>
        <label class="pv-chk" id="pvQrRow"><input type="checkbox" id="pvQr" checked><span data-i="pvQr"></span></label>
        <label class="pv-chk" id="pvOneRow"><input type="checkbox" id="pvOne"><span data-i="pvOne"></span></label>
        <div class="pv-scale" id="pvScaleRow"><label for="pvScale" data-i="pvScale"></label><span class="pv-scale-in"><input type="number" id="pvScale" min="30" max="200" step="5" value="100" inputmode="numeric" aria-describedby="pvScaleHint"><span class="pv-scale-u" aria-hidden="true">%</span></span></div>
        <p class="hint pv-scale-hint" id="pvScaleHint" data-i="pvScaleHint"></p>
      </fieldset>
      <?php /* Seit 2.151.0: Sortieren und Filtern (Teilnehmende und Spalten); nur Darstellung im Browser */ ?>
      <fieldset class="pv-fs pv-flt" id="pvFltFs"><legend data-i="pvFlt"></legend>
        <div class="field pv-f"><label for="pvSort" data-i="pvSortP"></label><select id="pvSort"><option value="in" data-i="pvSortIn"></option><option value="az" data-i="pvSortAz"></option><option value="za" data-i="pvSortZa"></option></select></div>
        <div class="field pv-f"><label for="pvFName" data-i="filterName"></label><input type="search" id="pvFName" maxlength="80" autocomplete="off" enterkeyhint="search" data-i-placeholder="filterNamePh"></div>
        <div class="field pv-f" id="pvFOptRow"><label for="pvFOpt" data-i="filterOption"></label><select id="pvFOpt"></select></div>
        <div class="field pv-f" id="pvFVoteRow"><label for="pvFVote" data-i="filterVote"></label><select id="pvFVote"></select></div>
        <div class="field pv-f" id="pvColSortRow"><label for="pvColSort" data-i="pvColSort"></label><select id="pvColSort"><option value="in" data-i="pvColIn"></option><option value="yes" data-i="pvColYes"></option></select></div>
        <div class="field pv-f" id="pvColsRow"><span class="pv-fl" id="pvColsL" data-i="pvCols"></span><div class="pv-cols" id="pvCols" role="group" aria-labelledby="pvColsL"></div></div>
        <button type="button" class="btn btn-ghost btn-sm pv-reset" id="pvFReset" data-i="pvFReset" hidden></button>
      </fieldset>
      <p class="hint pv-hint" id="pvHint" role="status" aria-live="polite" hidden></p>
      <p class="hint" id="pvPages" role="status" aria-live="polite"></p>
    </div>
    <div class="pv-stage" id="pvStage" role="group" data-i-aria="pvPreviewAria" aria-label="Vorschau des Ausdrucks"><div class="pv-fit" id="pvFit"><div class="pv-paper" id="pvPaper"></div></div></div>
  </div>
  <div class="pv-foot"><button type="button" class="btn btn-ghost" id="pvCloseBtn" data-i="pvClose"></button><button type="button" class="btn btn-accent" id="pvPrint" data-i="pvPrint"></button></div>
</dialog>

<!-- Seit 2.67.0: Datum wählen und Umfrage beenden (Terminumfragen) -->
<dialog id="closeDlg" class="acc-dlg" aria-labelledby="closeDlgH">
  <form id="closeForm" method="dialog" novalidate>
    <h2 id="closeDlgH" data-i="closeDlgTitle"></h2>
    <p class="hint" data-i="closeDlgHint"></p>
    <label class="field"><span data-i="finPick"></span><select id="closeSel"></select></label>
    <p class="hint" id="closeIcsNote"></p>
    <div class="acc-actions"><button type="button" class="btn btn-ghost" id="closeCancel" data-i="closeDlgCancel"></button><button type="button" class="btn btn-ghost" id="closeNoDate" data-i="closeNoDate"></button><button type="submit" class="btn btn-accent" id="closeDo" data-i="closeDlgOk"></button></div>
  </form>
</dialog>

<!-- Seit 2.43.0: Anmeldung ohne Seitenwechsel (Eingaben der neuen Terminsuche bleiben erhalten) -->
<dialog id="accDlg" class="acc-dlg" aria-labelledby="accDlgH">
  <form id="accForm" method="dialog" novalidate>
    <h2 id="accDlgH" data-i="accDlgH"></h2>
    <p class="hint" data-i="accDlgNote"></p>
    <label class="field"><span data-i="accUserL"></span><input type="text" id="accUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"></label>
    <label class="field"><span data-i="accPwL"></span><input type="password" id="accPw" autocomplete="current-password" maxlength="200"></label>
    <p class="acc-err" id="accErr" role="alert" hidden></p>
    <div class="acc-actions"><button type="button" class="btn btn-ghost" id="accCancel" data-i="accCancel"></button><button type="submit" class="btn btn-accent" id="accDo" data-i="accDoLogin"></button></div>
    <p class="hint"><a href="<?php echo $links['account']; ?>#registrieren" target="_blank" rel="noopener" data-i="accNoAcc"></a></p>
  </form>
</dialog>
  <footer><span class="ts-fl-links"><a href="<?php echo htmlspecialchars((string) ($links['pageFeatures'] ?? '#'), ENT_QUOTES); ?>" data-i="footerFeatures" style="color:inherit"></a> · <a href="<?php echo htmlspecialchars((string) ($links['premium'] ?? '#'), ENT_QUOTES); ?>" data-i="footerPricing" style="color:inherit"></a> · <a href="<?php echo htmlspecialchars((string) ($links['pageGuide'] ?? '#'), ENT_QUOTES); ?>" data-i="footerGuide" style="color:inherit"></a><?php if (!empty($links['faq'])) : ?> · <a href="<?php echo $links['faq']; ?>" data-i="footerFaq" style="color:inherit"></a><?php endif; ?><?php if (!empty($links['feedback'])) : ?> · <a href="<?php echo $links['feedback']; ?>" data-i="footerFeedback" style="color:inherit"></a><?php endif; ?> · <a href="<?php echo $links['privacy']; ?>" data-i="footerPrivacy" style="color:inherit"></a> · <a href="<?php echo $links['imprint']; ?>" data-i="footerImprint" style="color:inherit"></a> · <a href="<?php echo htmlspecialchars((string) ($links['terms'] ?? ''), ENT_QUOTES); ?>" data-i="footerTerms" style="color:inherit"></a></span><br><span data-i="footer"></span></footer> <?php /* 2.51.0: einheitliche Fusszeile (gleiche Links und Reihenfolge wie das Fusszeilen-Modul des Page Builders) */ ?>

</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="tsu-config"><?php echo $config; ?></script>
