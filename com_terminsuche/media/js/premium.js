// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/* terminsuche – Seite «Premium»: Sprachumschaltung (DE/CH) und E-Mail-Link ohne Klartext-Adresse im Markup.
   Keine Cookies, kein Speichern: die Sprache gilt nur für diesen Seitenaufruf. */
(function () {
  'use strict';
  var root = document.getElementById('tsuPremium');
  if (!root) return;

  root.querySelectorAll('.pm-lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      var lg = b.getAttribute('data-lang') === 'ch' ? 'ch' : 'de';
      root.setAttribute('data-lang', lg);
      root.querySelectorAll('.pm-lang button').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x === b));
      });
    });
  });

  root.querySelectorAll('a[data-mail]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var host = window.location.hostname.replace(/^www\./, '');
      window.location.href = 'mailto:' + ['kontakt', host].join('@');
    });
  });

  /* ---- Bestellung per Rechnung und «Mein Abo» (seit 2.24.0). Nur mit Seitenaufruf-Speicher, keine Cookies. ---- */
  var api = root.getAttribute('data-api');
  if (!api) return;
  var $ = function (id) { return document.getElementById(id); };
  var errs = $('pmErrs');
  var T = function (k) { return (errs && errs.getAttribute('data-' + k)) || ''; };
  var money = function (c) { return (c / 100).toFixed(2); };
  var siteLang = root.getAttribute('data-site') || 'de';
  var online = root.getAttribute('data-online') === '1'; /* 2.60.0: Online-Zahlung (Payrexx) aktiv → Monatsabo bestellbar */

  function call(action, method, body, query) {
    var url = api + '&action=' + action + (query || '');
    var opt = { method: method, headers: { 'Accept': 'application/json' }, credentials: 'omit' };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d || {} }; });
    });
  }
  function errText(res) {
    var c = (res.data && res.data.error) || '';
    if (res.status === 429) return T('e-rate-limited');
    if (c === 'orders_disabled') return T('e-orders-disabled');
    /* 2.137.0: Konto-Pflicht (Server) */
    if (c === 'account_required') return T('e-acc-required');
    if (c === 'account_not_comfort') return T('e-acc-not-comfort');
    if (c === 'account_email_mismatch') return T('e-acc-mismatch');
    if (c === 'comfort_unavailable') return T('e-acc-unavailable');
    if (c === 'mfa_required') return T('e-acc-mfa');
    if (c === 'mail_unverified') return T('e-mail-unverified') || T('e-generic'); /* 2.144.0 */
    if (c === 'forbidden') return AT('e-login') || T('e-generic');
    if (c === 'unknown_key') return T('e-unknown-key');
    if (c === 'month_unavailable') return T('e-month-unavailable');
    if (c === 'bad_email') return T('e-bad-email');
    if (c === 'bad_zip') return T('e-bad-zip');
    if (c === 'accept_required') return T('e-accept-required');
    if (c === 'terms_required') return T('e-terms-required') || T('e-accept-required'); /* 2.135.6: AGB-Häkchen */
    if (c === 'bad_seats') return T('e-bad-seats'); /* 2.65.0 */
    if (c === 'seats_unavailable') return T('e-seats-unavailable');
    if (c === 'bad_clubname') return T('e-bad-clubname'); /* 2.88.0 */
    if (c === 'bad_clubproof') return T('e-bad-clubproof');
    if (c === 'club_unavailable') return T('e-club-unavailable');
    /* 2.128.0: Verwaltungscode */
    if (c === 'admin_required' || c === 'admin_invalid' || c === 'admin_is_key' || c === 'admin_missing') return T('e-' + c.replace(/_/g, '-'));
    if (c === 'mail_unavailable' || c === 'update_required' || c === 'no_email') return T('e-' + c.replace(/_/g, '-')) || T('e-generic');
    if (/^bad_/.test(c)) return T('e-bad-field');
    return T('e-generic');
  }
  function show(el, msg) { if (!el) return; el.textContent = msg || ''; el.hidden = !msg; }
  /* 2.135.6: Fehler am AGB-Häkchen programmatisch mit dem Feld verbinden (aria-invalid + aria-describedby auf die Fehlermeldung); rein additiv, ohne Wirkung auf das Aussehen */
  function flagTerms(box, errId, on) {
    if (!box) return;
    if (on) { box.setAttribute('aria-invalid', 'true'); box.setAttribute('aria-describedby', errId); }
    else { box.removeAttribute('aria-invalid'); box.removeAttribute('aria-describedby'); }
  }

  var clubBox = $('pmClub'), monthBlock = $('pmMonthBlock');
  function isClub() { return !!(clubBox && clubBox.checked); }
  var form = $('pmOrderForm'), planSel = $('pmPlan'), seats = $('pmSeats'), seatsWrap = $('pmSeatsWrap'), quote = $('pmQuote');
  function period() { var r = form.querySelector('input[name=period]:checked'); return r ? r.value : 'year'; }
  if (form.elements.terms) form.elements.terms.addEventListener('change', function () { flagTerms(form.elements.terms, 'pmErr', false); }); /* 2.135.6 */
  var qTimer = 0, qSeq = 0;
  function refreshQuote() {
    /* 2.65.0: Team = 2–10 Konten (2 inklusive), Organisation = ab 10 Konten (10 inklusive, keine Obergrenze); Pro = 1 */
    var pl = planSel.value, multi = pl === 'team' || pl === 'org';
    var lo = pl === 'org' ? 10 : 2, hi = pl === 'org' ? 10000 : 10;
    seatsWrap.hidden = !multi;
    if (multi) {
      seats.min = lo; seats.max = hi;
      var cur = parseInt(seats.value, 10);
      if (seats.getAttribute('data-plan') !== pl) { seats.setAttribute('data-plan', pl); seats.value = lo; cur = lo; }
    }
    var n = multi ? Math.max(lo, Math.min(hi, parseInt(seats.value, 10) || lo)) : 1;
    var my = ++qSeq;
    // 2.50.0: QR-Rechnung nur für Jahresabos – Monatsabo vorerst nicht bestellbar. 2.60.0: mit Online-Zahlung bestellbar (Verein weiterhin nur jährlich)
    var blocked = period() === 'month' && (!online || isClub());
    if (monthBlock) monthBlock.hidden = !blocked;
    $('pmSubmit').disabled = blocked;
    call('quote', 'GET', null, '&plan=' + encodeURIComponent(planSel.value) + '&seats=' + n + (isClub() ? '&club=1' : '')).then(function (res) {
      if (my !== qSeq) return;
      if (res.status !== 200 || !res.data.amounts) { quote.textContent = ''; return; }
      var a = res.data.amounts, per = period();
      var t = (per === 'year' ? T(res.data.club ? 'priceclub' : 'priceyear') : T('pricemonth')).replace('{a}', money(per === 'year' ? a.year : a.month));
      if (per === 'month') t += ' – ' + T('pricemonthnote').replace('{b}', money(a.year));
      if (res.data.flat) t += ' ' + T('priceflat');
      quote.textContent = t;
    }, function () { quote.textContent = ''; });
  }
  function scheduleQuote() { clearTimeout(qTimer); qTimer = setTimeout(refreshQuote, 200); }
  planSel.addEventListener('change', refreshQuote);
  seats.addEventListener('input', scheduleQuote);
  form.querySelectorAll('input[name=period]').forEach(function (r) { r.addEventListener('change', refreshQuote); });
  if (clubBox) clubBox.addEventListener('change', refreshQuote);
  /* 2.88.0: Vereinsbestellung mit manueller Freigabe: Felder Vereinsname und Nachweis nur bei angekreuztem Verein (Firefox/Safari/Chromium: normale Eingabefelder) */
  var clubFs = $('pmClubFs');
  function syncClubFs() { if (clubFs) clubFs.hidden = !isClub(); }
  if (clubBox) clubBox.addEventListener('change', syncClubFs);
  syncClubFs();
  root.querySelectorAll('a[data-order]').forEach(function (a) {
    a.addEventListener('click', function () { var pp = a.getAttribute('data-plan'); planSel.value = (pp === 'team' || pp === 'org') ? pp : 'pro'; refreshQuote(); });
  });
  refreshQuote();

  /* ---- Seit 2.81.0: Kontowahl vor der Bestellung («ohne Konto» / «Konto anlegen» / «bestehendes Konto»). ----
     Seit 2.82.0 laufen Konto anlegen und Anmelden direkt auf dieser Seite (siehe unten); nur Konten mit 2FA gehen über die Konto-Seite: Die Wahl und die Rückkehradresse bleiben nur in
     dieser Browser-Sitzung (sessionStorage «tsu_order_ret»), die Konto-Seite führt nach der Anmeldung automatisch hierher zurück. Die Anmeldung selbst ist die
     bestehende Tab-Sitzung «tsu_acc_sess» (nie das Passwort). Nach der bestätigten Zahlung wird der Lizenzschlüssel verschlüsselt im Konto-Tresor abgelegt
     (saveToAccount); der Server erfährt nichts von der Zuordnung. BACKWARD COMPATIBILITY: «ohne Konto» entspricht genau dem bisherigen Ablauf. */
  var ACC_SESS = 'tsu_acc_sess', ACC_MAX = 8 * 3600 * 1000, ACC_RET = 'tsu_order_ret', ACC_CHOICE = 'tsuOrdAcc';
  var accBox = $('pmAcc'), accBanner = $('pmAccBanner'), accMode = false;
  /* Seit 2.137.0 – KONTO-PFLICHT (Entscheid des Inhabers 29.11.2026): Mit data-acc-req="1" gibt es kein «ohne Konto» mehr. Es wird immer ein Komfort-Konto angelegt
     (E-Mail = Adresse der Bestellangaben, Passwort-Reset per Link) bzw. ein bestehendes Komfort-Konto verwendet; die Bestellung trägt den Kontonachweis («acc»), den der
     Server prüft. BACKWARD COMPATIBILITY: ohne das Attribut (Option «Konto bei Bestellung» = Nein) läuft alles wie in 2.136.1. */
  var accReq = root.getAttribute('data-acc-req') === '1';
  function accSess() {
    try {
      var x = JSON.parse(window.sessionStorage.getItem(ACC_SESS) || 'null');
      if (!x || typeof x.u !== 'string' || typeof x.a !== 'string' || typeof x.v !== 'string' || Date.now() - (+x.t || 0) >= ACC_MAX) return null;
      return x;
    } catch (e) { return null; }
  }
  var aboAccBox = $('pmAboAcc'); if (aboAccBox) aboAccBox.hidden = !!accSess(); /* 2.137.0: Hinweis für Bestandskunden nur ohne angemeldetes Konto */
  function accChoice(v) { try { if (v) window.sessionStorage.setItem(ACC_CHOICE, v); else { window.sessionStorage.removeItem(ACC_CHOICE); window.sessionStorage.removeItem(ACC_RET); } } catch (e) { /* ohne Speicher */ } }
  /* Seit 2.82.0: Konto direkt hier anlegen bzw. anmelden (statt Weiterleitung):
     – «Konto anlegen»: Unter den Bestellangaben erscheinen Kontoart (mit/ohne E-Mail), der Schieberegler «Super-sicher ↔ Ultra-sicher» (nur wenn der Server Komfort-Konten
       anbietet) und das Passwort. Beim Absenden wird das Konto ZUERST erstellt (Schlüssel entstehen im Browser, gleiche Kryptografie wie survey.js: PBKDF2 600000,
       HKDF, AES-256-GCM, Tresor-AAD «tsu1-vault»); erst danach geht die Bestellung zur Zahlung. Ohne E-Mail muss vorher der Wiederherstellungscode bestätigt werden.
     – «Bestehendes Konto»: Anmeldefelder direkt hier; danach weiter zur Bestellung. Konten mit Zwei-Faktor-Schutz leiten wie in 2.81.0 zur Konto-Seite weiter
       (der 2FA-Dialog gehört zur Konto-Seite) und kehren danach hierher zurück.
     Passwort und Schlüssel verlassen den Browser nie (nur der Anmelde-Nachweis «auth» geht an den Server). */
  var accNewMode = false, accFeat = null, accLogin = $('pmAccLogin'), accRec = $('pmAccRec'), accNew = $('pmAccNew');
  function AT(k) { return accBox ? (accBox.getAttribute('data-' + k) || '') : ''; }
  function hideAcc() { [accBox, accBanner, accLogin, accRec, accNew].forEach(function (e) { if (e) e.hidden = true; }); }
  function setStage(st) { /* 'choose' | 'login' | 'rec' | 'form' */
    if (accBox) accBox.hidden = st !== 'choose';
    if (accLogin) accLogin.hidden = st !== 'login';
    if (accRec) accRec.hidden = st !== 'rec';
    if (accBanner) accBanner.hidden = !(st === 'form' && (accMode || accNewMode));
    if (accNew) accNew.hidden = !(st === 'form' && accNewMode && !accMode);
    syncNerd();
    form.hidden = st !== 'form';
  }
  function enterAcc(x) {
    var isMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.u), em = form.elements.email;
    if (accReq && !isMail) { /* 2.137.0: Konto ohne E-Mail kann nicht per Link zurückgesetzt werden → nicht für Bestellungen */
      accChoice(''); accMode = false; accNewMode = false; setStage('choose'); show($('pmAccErr'), T('e-acc-not-comfort')); return;
    }
    accMode = true; accNewMode = false; show($('pmAccErr'), '');
    if (accReq && em) { em.value = x.u; em.readOnly = true; } /* 2.137.0: Konto-Adresse = Adresse der Bestellung (Reset-Link geht dorthin); echtes Feld, nur schreibgeschützt */
    else if (isMail && em && !em.value) em.value = x.u; /* Konto mit E-Mail: Adresse übernehmen (änderbar) */
    var bt = $('pmAccBannerText'); if (bt && accBanner) bt.textContent = (accBanner.getAttribute('data-tpl') || '').replace('{u}', x.u);
    var mh = $('pmAccMail'); if (mh) mh.hidden = isMail; /* Konto ohne E-Mail: Hinweis, dass die Adresse für die Zahlung nötig ist */
    setStage('form');
  }
  function toLogin() { /* Rückfall/2FA: Anmeldung auf der Konto-Seite, danach zurück hierher */
    var url = root.getAttribute('data-account') || '';
    if (!url) return false;
    try {
      window.sessionStorage.setItem(ACC_RET, JSON.stringify({ r: window.location.pathname + window.location.search, m: 'login', t: Date.now() }));
      window.sessionStorage.setItem(ACC_CHOICE, 'login');
    } catch (e) { return false; }
    window.location.assign(url); return true;
  }

  /* ---- Schieberegler «Super-sicher (Komfort, Wert 1) ↔ Ultra-sicher (Wert 0)», Aussehen/Animation wie auf der Konto-Seite ---- */
  var cbox = $('pmComfort'), cs = $('pmComfortSlider');
  /* Seit 2.150.0: Auch für Abos zählt der Regler (Standard «Super-sicher», «Ultra-sicher» bewusst unter «Für Privacy-Nerds» wählbar).
     BACKWARD COMPATIBILITY: ohne Regler (Server ohne Komfort-Konten) wie bisher ohne Hinterlegung. */
  function comfortOn() { return !!(cbox && !cbox.hidden && cs && cs.value === '1'); }
  function applyComfort(on) {
    if (!cbox) return;
    var mode = on ? 'comfort' : 'max', g = function (k) { return cbox.getAttribute('data-' + k + '-' + mode) || ''; };
    /* 2.150.0: Im Abo-Ablauf ist «Ultra-sicher» ein Konto MIT E-Mail ohne Hinterlegung (eigener Erklärtext) */
    $('pmComfortDesc').textContent = (!on && accReq && cbox.getAttribute('data-d-maxmail')) || g('d'); $('pmComfortState').textContent = g('t'); $('pmComfortStateSub').textContent = g('s'); $('pmComfortStateNote').textContent = on ? g('n') : '';
    if (cbox.dataset.mode !== undefined && cbox.dataset.mode !== mode) {
      cbox.classList.remove('cs-burst', 'cs-up', 'cs-down'); void cbox.offsetWidth; cbox.classList.add('cs-burst', on ? 'cs-down' : 'cs-up');
      window.clearTimeout(cbox._csT); cbox._csT = window.setTimeout(function () { cbox.classList.remove('cs-burst', 'cs-up', 'cs-down'); }, 1300);
    }
    cbox.dataset.mode = mode; cbox.classList.toggle('is-comfort', on); cbox.style.setProperty('--cs-p', on ? '0' : '1');
    cs.setAttribute('aria-valuetext', g('t') + ' – ' + g('s'));
    syncNerd();
    /* Verknüpfung: «Super-sicher» (links, Komfort) = Konto mit E-Mail, «Ultra-sicher» (rechts) = Konto ohne E-Mail (Benutzername + Wiederherstellungscode) */
    if (accLinked() && !accReq) { var rr = form.querySelector('input[name=accType][value=' + (on ? 'mail' : 'zk') + ']'); if (rr && !rr.checked) rr.checked = true; updateType(); }
  }
  if (cbox && cs) {
    var wrap = cbox.querySelector('.cs-track-wrap'), drag = false;
    var fromX = function (x) { var r = wrap.getBoundingClientRect(), on = r.width > 0 ? (x - r.left) / r.width < 0.5 : true; if ((cs.value === '1') !== on) { cs.value = on ? '1' : '0'; applyComfort(on); } };
    cs.addEventListener('input', function () { applyComfort(cs.value === '1'); });
    if (wrap) {
      wrap.addEventListener('pointerdown', function (e) { if (e.button) return; drag = true; try { wrap.setPointerCapture(e.pointerId); } catch (x) { /* ignorieren */ } fromX(e.clientX); });
      wrap.addEventListener('pointermove', function (e) { if (drag) fromX(e.clientX); });
      wrap.addEventListener('pointerup', function () { drag = false; });
      wrap.addEventListener('pointercancel', function () { drag = false; });
    }
    applyComfort(true);
  }
  /* Seit 2.145.0: Schieberegler als Option am Formularende (Bereich «Für Privacy-Nerds»), Hinweis zur Standardstufe über dem Bestell-Knopf.
     BACKWARD COMPATIBILITY: comfortOn() und die Kopplung mit der Kontoart bleiben unverändert; nur die Lage im Formular ändert sich. */
  function syncNerd() {
    var nerd = $('pmNerd'), hint = $('pmComfortHint'); if (!cbox) return;
    var show = !cbox.hidden && !(accNew && accNew.hidden);
    if (nerd) nerd.hidden = !show;
    /* Seit 2.150.1: Im Abo-Ablauf ist «Ultra-sicher» ein Konto MIT E-Mail. Dort gilt der eigene Hinweis «data-maxmail» (Reset über die Schlüssel-Mail),
       sonst der bisherige Hinweis für das Konto ohne E-Mail. BACKWARD COMPATIBILITY: ohne data-maxmail wie bisher. */
    var hk = cs && cs.value === '0' ? (accReq && hint && hint.getAttribute('data-maxmail') ? 'maxmail' : 'max') : 'on';
    if (hint) { hint.hidden = !show; hint.textContent = hint.getAttribute('data-' + hk) || ''; }
  }
  function accType() { if (accReq) return 'mail'; /* 2.137.0: Pflicht = Konto mit E-Mail */ var r = form.querySelector('input[name=accType]:checked'); return r && r.value === 'zk' ? 'zk' : 'mail'; }
  function accLinked() { return !!(accFeat && accFeat.mail && accFeat.comfort); } /* Slider und Kontoart sind nur gekoppelt, wenn der Server beides anbietet */
  function updateType() {
    var t = accType(), uw = $('pmUserWrap'); if (uw) uw.hidden = t !== 'zk';
    if (cbox) cbox.hidden = !accLinked(); /* 2.150.0: Regler auch im Abo-Ablauf (dort nicht mit der Kontoart gekoppelt, Kontoart immer «mit E-Mail») */
    syncNerd();
  }
  function loadFeat() { /* Kontoarten, die der Server anbietet (GET acc_features: {mail, comfort}); bei Fehler: mit E-Mail anbieten, der Server entscheidet */
    if (accFeat) { updateType(); return; }
    accFeat = { mail: true, comfort: false };
    window.fetch(apiForm + '&action=acc_features', { credentials: 'omit', cache: 'no-store', headers: { 'Accept': 'application/json' }, referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && typeof j === 'object') accFeat = { mail: !!j.mail, comfort: !!j.comfort, mv: !!j.mv }; /* 2.144.0: «mv» = Adresse vorher bestätigen */
        var mr = form.querySelector('input[name=accType][value=mail]'), zr = form.querySelector('input[name=accType][value=zk]');
        if (!accFeat.mail && mr && zr) { mr.disabled = true; mr.checked = false; zr.checked = true; mr.parentNode.hidden = true; }
        updateType(); if (accLinked() && cs) applyComfort(cs.value === '1');
      }, function () { updateType(); });
    updateType();
  }
  form.querySelectorAll('input[name=accType]').forEach(function (r) { r.addEventListener('change', function () { if (accLinked() && !accReq && cs) { var on = accType() === 'mail'; cs.value = on ? '1' : '0'; applyComfort(on); } updateType(); }); });

  if (accBox) {
    var pre = ''; try { pre = window.sessionStorage.getItem(ACC_CHOICE) || ''; } catch (e) { /* ohne Speicher */ }
    var sess0 = accSess();
    if ((pre === 'new' || pre === 'login') && sess0) enterAcc(sess0);
    else { if (pre) accChoice(''); setStage('choose'); }
    $('pmAccNext').addEventListener('click', function () {
      var r = accBox.querySelector('input[name=accMode]:checked'), v = r ? r.value : (accReq ? 'new' : 'guest');
      if (v === 'guest' && !accReq) { accChoice(''); accMode = false; accNewMode = false; setStage('form'); return; }
      show($('pmAccErr'), '');
      var x = accSess(); /* schon angemeldet: direkt mit diesem Konto bestellen */
      if (x) { accChoice(v); enterAcc(x); return; }
      if (!window.crypto || !window.crypto.subtle || !apiForm) { /* kein Web-Crypto: Konto-Seite verwenden */
        if (!toLogin()) { accMode = false; if (accReq) { show($('pmAccErr'), T('e-acc-required')); return; } setStage('form'); }
        return;
      }
      if (v === 'new') {
        accNewMode = true; accMode = false; loadFeat(); setStage('form');
        var bt = $('pmAccBannerText'); if (bt) bt.textContent = accBanner ? accBanner.getAttribute('data-new') || '' : '';
        var pw = $('pmAccPw'); if (pw && form.elements.name) { try { form.elements.name.focus(); } catch (e) { /* ignorieren */ } }
        return;
      }
      setStage('login'); try { $('pmLoginUser').focus(); } catch (e) { /* ignorieren */ }
    });
    $('pmAccChange').addEventListener('click', function () { accChoice(''); accMode = false; accNewMode = false; if (form.elements.email) form.elements.email.readOnly = false; setStage('choose'); });
    $('pmLoginBack').addEventListener('click', function () { show($('pmLoginErr'), ''); setStage('choose'); });
  }

  /* ---- Kryptografie (gleiche Verfahren und Formate wie survey.js; Passwort/Schlüssel bleiben im Browser) ---- */
  var tenc = new TextEncoder(), ACC_ITER = 600000, WRAP_AAD = tenc.encode('tsu1-wrap'), B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function b32e(u) { var bits = 0, val = 0, out = ''; for (var i = 0; i < u.length; i++) { val = (val << 8) | u[i]; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(val << (5 - bits)) & 31]; return out; }
  function sub() { return window.crypto.subtle; }
  function aesKey(raw) { return sub().importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function pwBits(pw, saltB64) {
    return sub().importKey('raw', tenc.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']).then(function (base) {
      return sub().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64d(saltB64), iterations: ACC_ITER }, base, 512);
    }).then(function (b) { return new Uint8Array(b); });
  }
  function recBits(rawCode, user) {
    return sub().importKey('raw', rawCode, 'HKDF', false, ['deriveBits']).then(function (base) {
      return sub().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: tenc.encode('tsu1-rec:' + user), info: tenc.encode('tsu1-recovery') }, base, 512);
    }).then(function (b) { return new Uint8Array(b); });
  }
  function splitBits(bits) { return aesKey(bits.slice(32, 64)).then(function (kek) { return { auth: b64e(bits.slice(0, 32)), kek: kek }; }); }
  function sealBlob(key, bytes, aad) {
    var iv = window.crypto.getRandomValues(new Uint8Array(12));
    return sub().encrypt({ name: 'AES-GCM', iv: iv, additionalData: aad }, key, bytes).then(function (ct) {
      var o = new Uint8Array(12 + ct.byteLength); o.set(iv, 0); o.set(new Uint8Array(ct), 12); return b64e(o);
    });
  }
  function unwrapKey(kek, blob) {
    var d = b64d(blob);
    return sub().decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: WRAP_AAD }, kek, d.slice(12)).then(function (p) { return new Uint8Array(p); });
  }
  function sessStore(user, auth, vkRaw) {
    try { window.sessionStorage.setItem(ACC_SESS, JSON.stringify({ u: user, a: auth, v: b64e(vkRaw), t: Date.now(), m: '' })); } catch (e) { /* ohne Speicher */ }
    try { if (window.TSU_HDR_ACC_RENDER) window.TSU_HDR_ACC_RENDER(); } catch (e) { /* Kopfzeile: Kontoname anzeigen (common.js) */ }
  }
  function AErr(code) { var e = new Error(code); e.code = code; return e; }
  function accErrText(e) {
    var c = e && e.code || '';
    return AT(c === 'user_taken' ? 'e-taken' : c === 'rate_limited' || c === 'locked' ? 'e-rate' : c === 'login' ? 'e-login' : 'e-net');
  }
  /* Konto anlegen (Aufbau wie accRegister in survey.js). Liefert {code} (Wiederherstellungscode, nur für Konten ohne E-Mail anzuzeigen). */
  function accRegister(user, pw, type, comfort, mailProof) {
    var c = window.crypto, salt = b64e(c.getRandomValues(new Uint8Array(16))), vkRaw = c.getRandomValues(new Uint8Array(32)), rawCode = c.getRandomValues(new Uint8Array(20));
    var code = b32e(rawCode), pwS, recS;
    return pwBits(pw, salt).then(splitBits).then(function (s) { pwS = s; return recBits(rawCode, user); }).then(splitBits).then(function (s) { recS = s; return aesKey(vkRaw); })
      .then(function (vk) {
        var wrap = function (kek) { return sealBlob(kek, vkRaw, WRAP_AAD); };
        return Promise.all([wrap(pwS.kek), wrap(recS.kek), sealBlob(vk, tenc.encode(JSON.stringify({ v: 1, forms: [] })), VAULT_AAD)]);
      }).then(function (a) {
        var body = { user: user, salt: salt, auth: pwS.auth, authRec: recS.auth, wrappedPw: a[0], wrappedRec: a[1], vault: a[2] };
        if (type === 'mail') { body.type = 'mail'; body.code = code; body.lang = siteLang; if (comfort) body.comfort = true; if (mailProof) body.mailProof = mailProof; } /* 2.144.0: Nachweis der bestätigten Adresse */
        return formCall('acc_register', body);
      }).then(function (r) {
        if (r.status < 200 || r.status >= 300) throw AErr(r.data && r.data.error || 'http_' + r.status);
        sessStore(user, pwS.auth, vkRaw);
        return { code: code };
      });
  }
  /* Anmelden (wie accLogin in survey.js, ohne Tresor-Inhalt zu lesen). Liefert {mfa:true} oder {ok:true}. */
  function accSignIn(user, pw) {
    var pwS;
    return formCall('acc_salt', { user: user }).then(function (r) {
      if (r.status === 429 || (r.data && r.data.error === 'rate_limited')) throw AErr('rate_limited');
      if (r.status !== 200 || !r.data.salt) throw AErr('login');
      return pwBits(pw, r.data.salt);
    }).then(splitBits).then(function (s) { pwS = s; return formCall('acc_login', { user: user, auth: s.auth }); }).then(function (r) {
      if (r.status === 429 || (r.data && (r.data.error === 'rate_limited' || r.data.error === 'locked'))) throw AErr('rate_limited');
      if (r.data && r.data.mfa) return { mfa: true };
      if (r.status !== 200 || !r.data.wrapped) throw AErr('login');
      return unwrapKey(pwS.kek, r.data.wrapped).then(function (vkRaw) {
        if (vkRaw.length !== 32) throw AErr('login');
        sessStore(user, pwS.auth, vkRaw); return { ok: true };
      }, function () { throw AErr('login'); });
    });
  }
  if (accLogin) accLogin.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('pmLoginErr'), btn = $('pmLoginBtn'), lbl = btn.textContent, user = $('pmLoginUser').value.trim().toLowerCase(), pw = $('pmLoginPw').value;
    show(err, '');
    if (!user || !pw) { show(err, AT('e-login')); return; }
    btn.disabled = true; btn.textContent = btn.getAttribute('data-sending');
    accSignIn(user, pw).then(function (r) {
      btn.disabled = false; btn.textContent = lbl;
      if (r.mfa) { var mf = $('pmLoginMfa'); if (mf) mf.hidden = false; window.setTimeout(function () { if (!toLogin()) show(err, AT('e-net')); }, 1500); return; }
      $('pmLoginPw').value = '';
      var x = accSess(); if (!x) { show(err, AT('e-net')); return; }
      accChoice('login'); enterAcc(x);
      try { form.scrollIntoView({ block: 'start' }); } catch (e2) { /* ignorieren */ }
    }, function (er) { btn.disabled = false; btn.textContent = lbl; show(err, accErrText(er)); });
  });

  /* Konto beim Absenden der Bestellung anlegen (nur «Konto anlegen»); danach wird das Bestellformular erneut abgesendet. */
  function regThen() {
    var type = accType(), err = $('pmErr'), btn = $('pmSubmit'), lbl = btn.textContent, pw = $('pmAccPw').value;
    var user = type === 'mail' ? (form.elements.email.value || '').trim().toLowerCase() : ($('pmAccUser').value || '').trim().toLowerCase();
    show(err, '');
    if (accReq && accFeat && !accFeat.mail) { show(err, T('e-acc-unavailable')); return; } /* 2.150.0: Bestellung braucht ein Konto mit E-Mail (Komfort nicht mehr Pflicht) */
    if (type === 'mail' && !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(user)) { show(err, AT('e-mail')); return; }
    if (type === 'zk' && !/^[a-z0-9._-]{3,40}$/.test(user)) { show(err, AT('e-user')); try { $('pmAccUser').focus(); } catch (e) { /* ignorieren */ } return; }
    if (Array.from(pw).length < 10) { show(err, AT('e-pwshort')); try { $('pmAccPw').focus(); } catch (e) { /* ignorieren */ } return; }
    if (pw !== $('pmAccPw2').value) { show(err, AT('e-pwmatch')); try { $('pmAccPw2').focus(); } catch (e) { /* ignorieren */ } return; }
    /* 2.144.0: Konto mit E-Mail erst nach bestätigter Adresse anlegen (Code oder Link). Abbrechen = Adresse korrigieren, nichts wird angelegt. */
    var needMv = type === 'mail' && !!(accFeat && accFeat.mv);
    function reg(proof) { return accRegister(user, pw, type, type === 'mail' && comfortOn(), proof); }
    function run(proof) {
      btn.disabled = true; btn.textContent = AT('creating');
      return reg(proof).catch(function (er) {
        if (er && er.code === 'mail_unverified' && !proof && type === 'mail') { /* Merkmal nicht geladen: jetzt bestätigen und einmal wiederholen */
          btn.disabled = false; btn.textContent = lbl;
          return askMail(user, true).then(function (p) { if (!p) throw AErr('mv_cancel'); btn.disabled = true; btn.textContent = AT('creating'); return reg(p); });
        }
        throw er;
      });
    }
    var start = needMv ? askMail(user, true) : Promise.resolve('');
    start.then(function (proof) {
      if (proof === null) { try { form.elements.email.focus(); } catch (e) { /* ignorieren */ } return null; }
      return run(proof);
    }).then(function (r) {
      if (!r) return;
      btn.disabled = false; btn.textContent = lbl;
      $('pmAccPw').value = ''; $('pmAccPw2').value = '';
      accChoice('new');
      var x = accSess(); if (!x) { show(err, AT('e-net')); return; }
      if (type === 'zk') { /* Wiederherstellungscode erst bestätigen lassen, dann zur Zahlung */
        accNewMode = false; accMode = true; /* Konto besteht: bei einem Fehler später nicht erneut registrieren */
        $('pmRecCode').textContent = r.code.replace(/(.{4})(?=.)/g, '$1-'); $('pmRecOk').checked = false; $('pmRecGo').disabled = true;
        setStage('rec'); try { $('pmRecCode').scrollIntoView({ block: 'center' }); } catch (e) { /* ignorieren */ }
        return;
      }
      enterAcc(x); form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); /* mit E-Mail: weiter zur Zahlung */
    }, function (er) { btn.disabled = false; btn.textContent = lbl; if (er && er.code === 'mv_cancel') return; show(err, er && er.code === 'mail_unverified' ? T('e-mail-unverified') : accErrText(er)); });
  }
  if (accRec) {
    $('pmRecOk').addEventListener('change', function () { $('pmRecGo').disabled = !this.checked; });
    $('pmRecCopy').addEventListener('click', function () {
      var el = $('pmRecCode'), txt = el.textContent, b = this, old = b.textContent, done = function () { b.textContent = el.getAttribute('data-copied') || old; window.setTimeout(function () { b.textContent = old; }, 1800); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, function () { /* Auswahl genügt */ }); return; } } catch (e) { /* ignorieren */ }
      try { var rg = document.createRange(); rg.selectNodeContents(el); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(rg); } catch (e) { /* ignorieren */ }
    });
    $('pmRecGo').addEventListener('click', function () {
      var x = accSess(); if (!x) return;
      $('pmRecCode').textContent = ''; /* Code nicht länger im Dokument halten */
      enterAcc(x); form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    });
  }

  /* Lizenzschlüssel im Konto-Tresor ablegen: Tresor mit dem Sitzungsschlüssel öffnen, Feld «lic» setzen (alles andere unverändert), wieder verschlüsseln und
     speichern (bei gleichzeitiger Änderung bis zu 3 Versuche). Gleiches Format wie survey.js/termin.js (AES-256-GCM, AAD «tsu1-vault»). Liefert true/false. */
  var apiForm = root.getAttribute('data-api-form') || '', VAULT_AAD = new TextEncoder().encode('tsu1-vault');
  function b64d(x) { x = String(x).replace(/-/g, '+').replace(/_/g, '/'); while (x.length % 4) x += '='; var b = atob(x), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64e(u) { var x = ''; for (var i = 0; i < u.length; i++) x += String.fromCharCode(u[i]); return btoa(x).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function formCall(action, body) {
    return fetch(apiForm + '&action=' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d || {} }; }); });
  }
  /* Seit 2.144.0: E-Mail-Adresse mit Code oder Link bestätigen (mailverify.js). mvPost = Formular-API mit Fehlern als Ausnahme (Format wie survey.js).
     askMail liefert den Nachweis, '' (keine Bestätigung nötig, älterer Server) oder null (abgebrochen bzw. ohne Skript). */
  function mvPost(action, body) {
    return formCall(action, body).then(function (r) {
      if (r.status < 200 || r.status >= 300) { var e = new Error((r.data && r.data.error) || 'http_' + r.status); e.code = (r.data && r.data.error) || 'http_' + r.status; e.data = r.data || {}; throw e; }
      return r.data;
    }, function () { var e = new Error('network'); e.code = 'network'; throw e; });
  }
  function askMail(email, editable) {
    if (!window.TSU_MAILVERIFY || !apiForm) return Promise.resolve(null);
    return window.TSU_MAILVERIFY(email, { post: mvPost, lang: siteLang, editable: !!editable });
  }
  /* 2.128.0: optional zusätzlich den Verwaltungscode (Tresorfeld «adm»); übrige Tresorfelder bleiben unverändert */
  function saveToAccount(key, adm) {
    var x = accSess();
    if (!x || !apiForm || !window.crypto || !window.crypto.subtle || !/^[A-Za-z0-9 -]{1,40}$/.test(key || '')) return Promise.resolve(false);
    if (adm && !/^[A-Za-z0-9 -]{1,40}$/.test(adm)) adm = '';
    var raw; try { raw = b64d(x.v); } catch (e) { return Promise.resolve(false); }
    if (raw.length !== 32) return Promise.resolve(false);
    function creds() { var c = { user: x.u, auth: x.a }; if (typeof x.m === 'string' && x.m) c.mfaTok = x.m; return c; }
    return window.crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (vk) {
      function attempt(n) {
        return formCall('acc_login', creds()).then(function (r) {
          if (r.status !== 200 || !r.data.vault || r.data.mfa) return false;
          var d = b64d(r.data.vault);
          return window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: VAULT_AAD }, vk, d.slice(12)).then(function (pt) {
            var v = JSON.parse(new TextDecoder().decode(pt));
            if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
            if (v.lic === key && (!adm || v.adm === adm)) return true;
            v.lic = key; if (adm) v.adm = adm; if (v.v === undefined) v.v = 1;
            var iv = window.crypto.getRandomValues(new Uint8Array(12));
            return window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: VAULT_AAD }, vk, new TextEncoder().encode(JSON.stringify(v))).then(function (ct) {
              var out = new Uint8Array(12 + ct.byteLength); out.set(iv, 0); out.set(new Uint8Array(ct), 12);
              var c = creds(); c.vault = b64e(out); c.rev = r.data.rev;
              return formCall('acc_save', c).then(function (w) {
                if (w.status === 200) return true;
                if (w.status === 409 && n < 2) return attempt(n + 1);
                return false;
              });
            });
          });
        });
      }
      return attempt(0);
    }).catch(function () { return false; });
  }
  /* Ergebnis anzeigen (Bestätigungsseite und «Mein Abo») */
  function accResult(ok) {
    var el = $('pmAccSaved'); if (!el) return;
    var msg = el.getAttribute(ok ? 'data-ok' : 'data-fail') || '';
    el.className = ok ? 'pm-ok' : 'pm-err'; show(el, msg);
    var my = $('pmMyOk'); if (my && msg) { my.textContent = (my.textContent ? my.textContent + ' ' : '') + msg; my.hidden = false; }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form), b = {};
    fd.forEach(function (v, k) { b[k] = typeof v === 'string' ? v.trim() : v; });
    delete b.accType; // 2.82.0: Kontoart gehört nicht zur Bestellung
    b.accept = form.elements.accept.checked === true;
    b.terms = !!form.elements.terms && form.elements.terms.checked === true; /* 2.135.6: AGB gelesen und akzeptiert (nur true zählt; der Server prüft erneut) */
    b.seats = (planSel.value === 'team' || planSel.value === 'org') ? parseInt(b.seats, 10) || 0 : 1;
    b.lang = siteLang;
    b.club = isClub(); // 2.50.0
    if (accReq) { /* 2.137.0: Kontonachweis (Anmelde-Nachweis der Sitzung, nie das Passwort); der Server prüft Konto, Kontoart und Adresse erneut */
      var xs = accSess();
      if (!(accMode || accNewMode) || (accMode && !xs)) { show($('pmErr'), T('e-acc-required')); return; }
      if (accMode && xs) {
        if ((b.email || '').toLowerCase() !== String(xs.u).toLowerCase()) { show($('pmErr'), T('e-acc-mismatch')); return; }
        b.acc = { user: xs.u, auth: xs.a }; if (typeof xs.m === 'string' && xs.m) b.acc.mfaTok = xs.m;
      }
    }
    show($('pmErr'), ''); flagTerms(form.elements.terms, 'pmErr', false);
    // Vorprüfung im Browser (spart Anfragen; der Server prüft alles erneut)
    var miss = ['name', 'street', 'city', 'zip', 'email'].some(function (k) { return !b[k]; });
    if (miss) { show($('pmErr'), T('e-bad-field')); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)) { show($('pmErr'), T('e-bad-email')); return; }
    if ((b.country === 'CH' || b.country === 'LI') && !/^[0-9]{4}$/.test(b.zip)) { show($('pmErr'), T('e-bad-zip')); return; }
    if (!b.accept) { show($('pmErr'), T('e-accept-required')); return; }
    if (!b.terms) { show($('pmErr'), T('e-terms-required')); flagTerms(form.elements.terms, 'pmErr', true); if (form.elements.terms) form.elements.terms.focus(); return; }
    if (period() !== 'year' && (!online || isClub())) { show($('pmErr'), T('e-month-unavailable')); return; }
    /* 2.88.0: Verein = Name + Nachweis-Link Pflicht; ohne Online-Zahlung gibt es keine Reservation (Server prüft erneut) */
    if (isClub()) {
      if (!online) { show($('pmErr'), T('e-club-unavailable')); return; }
      b.clubname = (b.clubname || '').replace(/\s+/g, ' ');
      if (b.clubname.length < 2) { show($('pmErr'), T('e-bad-clubname')); return; }
      var cp = (b.clubproof || '');
      if (cp && !/^[a-z][a-z0-9+.-]*:/i.test(cp)) cp = 'https://' + cp;
      if (!/^https?:\/\/[^\s\/?#@]+\.[^\s\/?#@]+(?:[\/?#]\S*)?$/i.test(cp)) { show($('pmErr'), T('e-bad-clubproof')); return; }
      b.clubproof = cp;
    } else { delete b.clubname; delete b.clubproof; }
    if (accNewMode && !accMode) { regThen(); return; } // 2.82.0: Konto zuerst anlegen (Passwort setzen), danach erneut absenden
    var btn = $('pmSubmit'), lbl = btn.textContent;
    btn.disabled = true; btn.textContent = btn.getAttribute('data-sending');
    /* Seit 2.144.0: Meldet der Server «mail_unverified» (Bestellung ohne Konto oder älteres Konto ohne bestätigte Adresse), Code oder Link senden und
       die Bestellung mit dem Nachweis einmal wiederholen. Der Nachweis geht beim Konto im Kontonachweis («acc.mailProof») mit, sonst als «mailProof». */
    var mvTried = false;
    function sendOrder() {
      return call('order', 'POST', b).then(function (res) {
        if (res.status === 201 || !res.data || res.data.error !== 'mail_unverified' || mvTried) return res;
        btn.disabled = false; btn.textContent = lbl;
        return askMail(b.email, !(accReq && accMode)).then(function (p) {
          if (!p) return { status: 0, data: { error: p === null ? 'mv_cancel' : 'mail_unverified' } };
          mvTried = true; if (b.acc) b.acc.mailProof = p; else b.mailProof = p;
          btn.disabled = true; btn.textContent = btn.getAttribute('data-sending');
          return call('order', 'POST', b);
        });
      });
    }
    sendOrder().then(function (res) {
      btn.disabled = false; btn.textContent = lbl;
      if (res.data && res.data.error === 'mv_cancel') { show($('pmErr'), T('e-mail-unverified')); return; }
      if (res.status !== 201 || !res.data.ok) { show($('pmErr'), errText(res)); return; }
      var d = res.data;
      /* 2.76.0: Online-Zahlung (Payrexx): vor der bestätigten Zahlung weder Schlüssel noch Rechnungslink noch Mail (Server liefert «deferred») */
      if (d.deferred) {
        /* 2.78.0: direkt zur Zahlungsseite von Payrexx (der Server erstellt beim Aufruf von payUrl das Gateway und leitet weiter). Schlägt die Weiterleitung fehl
           oder kommt jemand mit «Zurück» wieder her, steht der Zahlungsknopf bereit (pageshow). */
        saveOrd(d); accChoice(''); btn.disabled = true; btn.textContent = btn.getAttribute('data-sending');
        window.setTimeout(function () { btn.disabled = false; btn.textContent = lbl; showPending(d.number, d.amount, d.payUrl); form.reset(); refreshQuote(); }, 8000);
        window.location.assign(d.payUrl); return;
      }
      var due = new Date(d.due * 1000);
      var ds = ('0' + due.getDate()).slice(-2) + '.' + ('0' + (due.getMonth() + 1)).slice(-2) + '.' + due.getFullYear();
      var dt = $('pmDoneText'); /* 2.60.0: bei Online-Zahlung eigener Text und Zahlungsknopf (der Lizenzschlüssel bleibt sichtbar) */
      dt.textContent = ((d.payUrl && dt.getAttribute('data-tpl-pay')) || dt.getAttribute('data-tpl')).replace('{n}', d.number).replace('{a}', money(d.amount)).replace('{d}', ds);
      var pb = $('pmPay'), pa = $('pmPayAlt');
      if (pb) { pb.hidden = !d.payUrl; if (d.payUrl) pb.setAttribute('href', d.payUrl); }
      if (pa) pa.hidden = !d.payUrl;
      var m = $('pmDoneMail'); m.textContent = m.getAttribute(d.mailSent ? 'data-yes' : 'data-no');
      $('pmKey').textContent = d.key;
      showAdm(d.admin); // 2.128.0
      $('pmKeyBox').hidden = false; $('pmDoneMail').hidden = false;
      if (accMode) saveToAccount(d.key, d.admin || '').then(accResult); // 2.81.0: Lizenz dem angemeldeten Konto zuordnen (Rechnung: Schlüssel liegt sofort vor)
      accChoice(''); hideAcc();
      var iv0 = $('pmInvoice'); iv0.hidden = !d.invoiceUrl; if (d.invoiceUrl) iv0.setAttribute('href', d.invoiceUrl); // seit 2.75.0: ohne QR-Rechnung kein Link
      form.hidden = true; var done = $('pmDone'); done.hidden = false; done.focus();
      form.reset(); refreshQuote();
    }, function () { btn.disabled = false; btn.textContent = lbl; show($('pmErr'), T('e-generic')); });
  });

  /* 2.76.0: Bestellung mit Online-Zahlung: Nummer, Token und Zahlungslink bleiben nur in dieser Browser-Sitzung (sessionStorage), damit der Schlüssel nach der
     bestätigten Zahlung hier angezeigt werden kann; ohne Sitzung kommen Schlüssel und Quittung per E-Mail. */
  var ORD = 'tsuOrder';
  function saveOrd(d) {
    var m = /[?&]t=([^&]+)/.exec(d.payUrl || '');
    try { if (m) window.sessionStorage.setItem(ORD, JSON.stringify({ n: d.number, a: d.amount, u: d.payUrl, t: decodeURIComponent(m[1]), c: accMode ? 1 : 0 })); } catch (e) { /* ohne Speicher */ }
  }
  function loadOrd() { try { var o = JSON.parse(window.sessionStorage.getItem(ORD) || 'null'); return o && o.n && o.t && o.u ? o : null; } catch (e) { return null; } }
  function clearOrd() { try { window.sessionStorage.removeItem(ORD); } catch (e) { /* ohne Speicher */ } }
  function showPending(n, a, u) {
    var dn = $('pmDone'); if (!dn || !dn.getAttribute('data-def')) return;
    $('pmDoneTitle').textContent = dn.getAttribute('data-title');
    $('pmDoneText').textContent = dn.getAttribute('data-def').replace('{n}', n).replace('{a}', money(a));
    $('pmDoneMail').hidden = true; $('pmKeyBox').hidden = true;
    var iv = $('pmInvoice'); if (iv) iv.hidden = true;
    var pb = $('pmPay'); if (pb) { pb.hidden = false; pb.setAttribute('href', u); }
    var f = $('pmOrderForm'); if (f) f.hidden = true;
    hideAcc(); // 2.81.0
    dn.hidden = false;
  }
  function pollOrd(o) {
    var dn = $('pmDone'), tries = 0;
    showPending(o.n, o.a, o.u);
    $('pmDoneText').textContent = dn.getAttribute('data-wait'); var pb = $('pmPay'); if (pb) pb.hidden = true;
    (function tick() {
      tries++;
      call('order_status', 'POST', { n: o.n, t: o.t }).then(function (r) {
        if (r.status === 200 && r.data && r.data.paid && r.data.key) {
          clearOrd();
          $('pmDoneTitle').textContent = dn.getAttribute('data-paid-title');
          $('pmDoneText').textContent = dn.getAttribute('data-paid-text').replace('{n}', o.n);
          $('pmKey').textContent = r.data.key; showAdm(r.data.admin); $('pmKeyBox').hidden = false; // 2.128.0: mit Verwaltungscode
          revealAbo(r.data.key, dn.getAttribute('data-paid-my'), r.data.admin); // 2.79.0
          if (o.c) saveToAccount(r.data.key, r.data.admin || '').then(accResult); // 2.81.0: Bestellung im Konto → Lizenz dem Konto zuordnen
          return;
        }
        if (r.status === 200 && r.data && r.data.status === 'review') { /* 2.88.0: Vereinsbestellung: Betrag reserviert, wartet auf die Freigabe (kein Schlüssel) */
          clearOrd();
          $('pmDoneTitle').textContent = dn.getAttribute('data-review-title') || dn.getAttribute('data-title');
          $('pmDoneText').textContent = (dn.getAttribute('data-review-text') || '').replace('{n}', o.n);
          $('pmKeyBox').hidden = true; $('pmDoneMail').hidden = true; if (pb) pb.hidden = true;
          return;
        }
        if (r.status === 200 && r.data && (r.data.status === 'rejected' || r.data.status === 'expired')) {
          clearOrd();
          $('pmDoneText').textContent = (dn.getAttribute('data-closed-text') || '').replace('{n}', o.n);
          $('pmKeyBox').hidden = true; if (pb) pb.hidden = true;
          return;
        }
        if (r.status === 404) { clearOrd(); return; }
        if (tries < 45) window.setTimeout(tick, 2000);
        else $('pmDoneText').textContent = dn.getAttribute('data-nokey');
      }, function () { if (tries < 45) window.setTimeout(tick, 3000); else $('pmDoneText').textContent = dn.getAttribute('data-nokey'); });
    })();
  }

  /* 2.128.0: Verwaltungscode auf der Bestätigung anzeigen (fehlt er, bleibt der Bereich verborgen) */
  function showAdm(adm) { var b = $('pmAdmBox'), e = $('pmAdm'); if (!b || !e) return; e.textContent = adm || ''; b.hidden = !adm; }
  /* 2.79.0: Nach bestätigter Zahlung direkt zu «Mein Abo» scrollen, Schlüssel eintragen, Abo abrufen und Team-Schlüsselfeld vorbelegen */
  function revealAbo(key, msg, adm) {
    var mk = $('pmMyKey'), mf = $('pmMyForm'), sec = $('mein-abo'); if (!mk || !mf || !sec) return;
    mk.value = key;
    var ma = $('pmMyAdm'); if (ma && adm) ma.value = adm; // 2.128.0
    var tk = $('tmKey'); if (tk) tk.value = key;
    try { mf.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); } catch (e) { /* ältere Browser: Abruf manuell */ }
    show($('pmMyOk'), msg || '');
    var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignorieren */ }
    try { window.scrollTo({ top: Math.max(0, sec.getBoundingClientRect().top + (window.pageYOffset || 0) - 72), behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { sec.scrollIntoView(); }
    var ok = $('pmMyOk'); if (ok && !ok.hidden) { try { ok.focus({ preventScroll: true }); } catch (e) { /* ignorieren */ } }
  }

  window.addEventListener('pageshow', function (e) { /* 2.78.0: «Zurück» von der Zahlungsseite (Seite aus dem Zwischenspeicher) */
    var o = e.persisted ? loadOrd() : null; if (o) { var b0 = $('pmSubmit'); if (b0) { b0.disabled = false; } showPending(o.n, o.a, o.u); }
  });

  /* 2.60.0: Rückkehr von der Zahlungsseite (?pay=ok|failed|cancel|closed). Der Status der Lizenz steht erst nach der Bestätigung durch den Webhook. */
  var pnote = $('pmPayNote'), pq = /[?&]pay=(ok|failed|cancel|closed)(?:&|$)/.exec(window.location.search);
  if (pnote && pq) {
    pnote.textContent = pnote.getAttribute('data-' + pq[1]) || '';
    pnote.className = pq[1] === 'ok' ? 'pm-lead' : (pq[1] === 'failed' ? 'pm-err' : 'pm-note');
    pnote.hidden = !pnote.textContent;
    var ord = loadOrd(); // 2.76.0
    if (ord && (pq[1] === 'ok' || pq[1] === 'closed')) { pnote.hidden = true; pollOrd(ord); }
    else if (ord && (pq[1] === 'failed' || pq[1] === 'cancel')) showPending(ord.n, ord.a, ord.u);
    if (!pnote.hidden) { try { pnote.scrollIntoView({ block: 'center' }); } catch (e) { /* ältere Browser */ } pnote.focus(); }
    try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch (e) { /* ohne Verlauf-API */ }
  }

  /* Mein Abo */
  var my = $('pmMyForm'), res = $('pmMyRes'), tog = $('pmMyToggle'), curKey = '';
  /* 2.128.0: Verwaltungscode für Kündigung und Erweiterung (der Server prüft ihn; ohne Code keine Anfrage) */
  function admNow() { var a = $('pmMyAdm'); return a ? a.value.trim() : ''; }
  /* 2.128.1: Feld bei Code-Fehlern markieren (aria-invalid, Meldung über aria-describedby), beim Tippen zurücksetzen */
  function admInvalid(on) { var a = $('pmMyAdm'); if (!a) return; if (on) a.setAttribute('aria-invalid', 'true'); else a.removeAttribute('aria-invalid'); }
  function admFail(r) { if (r && r.data && /^admin_/.test(r.data.error || '')) { admInvalid(true); var a = $('pmMyAdm'); if (a) a.focus(); } }
  if ($('pmMyAdm')) $('pmMyAdm').addEventListener('input', function () { admInvalid(false); if (wdrAdmOk) { wdrAdmOk = false; wdrSync(null, false); } }); // 2.136.0: Code geändert → Widerruf erst nach erneutem Prüfen
  function needAdm(errEl) { if (admNow()) return false; show(errEl, T('e-admin-required')); admInvalid(true); var a = $('pmMyAdm'); if (a) a.focus(); return true; }
  var admT = $('pmAdmTools');
  function admTools(d) {
    if (!admT) return;
    var known = d && typeof d.adminSet === 'boolean';
    admT.hidden = !known || !d.canMail;
    if (admT.hidden) return;
    $('pmAdmMissing').hidden = d.adminSet; $('pmAdmLost').hidden = !d.adminSet;
    $('pmAdmAsk').hidden = d.adminSet; $('pmAdmLost').setAttribute('aria-expanded', 'false'); $('pmAdmSent').hidden = true;
  }
  if (admT) {
    $('pmAdmLost').addEventListener('click', function () { var a = $('pmAdmAsk'); a.hidden = !a.hidden; this.setAttribute('aria-expanded', String(!a.hidden)); show($('pmAdmSent'), ''); if (!a.hidden) $('pmAdmSend').focus(); });
    $('pmAdmNo').addEventListener('click', function () { $('pmAdmAsk').hidden = true; var l = $('pmAdmLost'); l.setAttribute('aria-expanded', 'false'); if (!l.hidden) l.focus(); });
    $('pmAdmSend').addEventListener('click', function () {
      var b = this, lbl = b.textContent; if (!curKey) return;
      b.disabled = true; b.textContent = b.getAttribute('data-sending') || lbl; show($('pmMyErr'), '');
      call('admin_send', 'POST', { key: curKey }).then(function (r) {
        b.disabled = false; b.textContent = lbl;
        if (r.status !== 200 || !r.data.ok) { show($('pmMyErr'), errText(r)); return; }
        $('pmAdmAsk').hidden = true; $('pmAdmMissing').hidden = true; $('pmAdmLost').hidden = false; $('pmAdmLost').setAttribute('aria-expanded', 'false');
        var sent = $('pmAdmSent'); sent.hidden = false; sent.focus();
      }, function () { b.disabled = false; b.textContent = lbl; show($('pmMyErr'), T('e-generic')); });
    });
  }
  /* 2.136.0: 14-tägiges Widerrufsrecht (withdraw.js). Der Server entscheidet alles; ohne geprüften Verwaltungscode nur ein Hinweis mit der Frist (wdUntil).
     BACKWARD COMPATIBILITY: älterer Server ohne wdUntil/Aktionen → Bereich bleibt verborgen. */
  var wdrBox = $('pmWdr'), wdr = null, wdrAdmOk = false, wdrLast = null;
  function wdrSync(d, force) {
    if (!wdrBox || !window.TSU_WITHDRAW) return;
    if (d) wdrLast = d;
    if (!wdrLast) { wdrBox.hidden = true; return; }
    if (!wdr) wdr = window.TSU_WITHDRAW.mount({
      box: wdrBox, lang: function () { return siteLang; }, btnClass: 'pm-btn pm-btn--ghost', noteClass: 'pm-note',
      canAdmin: function () { return wdrAdmOk && !!admNow(); }, hintUntil: function () { return wdrLast && wdrLast.wdUntil ? wdrLast.wdUntil : 0; },
      post: function (a, b) { return call(a, 'POST', Object.assign({ key: curKey, adminCode: admNow() }, b)); },
      onDone: function () { call('check', 'POST', { key: curKey, adminCode: admNow() }).then(function (r) { if (r.status === 200) render(r.data); }); }
    });
    wdr.refresh(!!force);
  }
  function row(dt, dd) { var a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = dt; b.textContent = dd; res.appendChild(a); res.appendChild(b); }
  function render(d) {
    var g = function (k) { return res.getAttribute('data-' + k) || ''; };
    while (res.firstChild) res.removeChild(res.firstChild);
    var u = d.validUntil ? new Date(d.validUntil * 1000) : null;
    /* 2.42.0: Organisation / manuell ausgestellte Lizenzen: keine Abo-Laufzeit, evtl. unbefristet, keine Kündigung */
    /* 2.65.0: Organisation ist online bestellt wie Team (BACKWARD COMPATIBILITY: manuell ausgestellte Lizenzen bleiben ohne Abo-Daten) */
    var man = !!d.manual;
    row(g('l-plan'), (g('plan-' + d.plan) || String(d.plan).toUpperCase()) + (d.plan === 'team' || d.plan === 'org' ? ' (' + d.seats + ')' : '') + (man ? '' : ' – ' + g('per-' + d.period)));
    row(g('l-state'), g('st-' + d.state));
    if (d.unlimited) row(g('l-until'), g('unlimited'));
    else if (u) row(g('l-until'), ('0' + u.getDate()).slice(-2) + '.' + ('0' + (u.getMonth() + 1)).slice(-2) + '.' + u.getFullYear());
    if (!man) row(g('l-renew'), d.autoRenew ? g('renew-on') : g('renew-off'));
    res.hidden = false;
    tog.hidden = man || d.state === 'blocked' || d.state === 'expired';
    tog.textContent = d.autoRenew ? g('cancel') : g('resume');
    tog.setAttribute('data-on', d.autoRenew ? '1' : '0');
    extReset(d);
    admTools(d); // 2.128.0
    wdrSync(d, true); // 2.136.0
  }
  my.addEventListener('submit', function (e) {
    e.preventDefault();
    show($('pmMyErr'), ''); show($('pmMyOk'), ''); res.hidden = true; tog.hidden = true; if (ext) ext.hidden = true; if (admT) admT.hidden = true; wdrAdmOk = false; wdrLast = null; wdr = null; if (wdrBox) { wdrBox.hidden = true; wdrBox.textContent = ''; } /* 2.136.0 */
    curKey = $('pmMyKey').value.trim();
    if (!curKey) return;
    var adm = admNow(), body = { key: curKey }; if (adm) body.adminCode = adm; // 2.128.0: Code optional mitprüfen (nur ja/nein)
    call('check', 'POST', body).then(function (r) {
      if (r.status !== 200) { show($('pmMyErr'), errText(r)); return; }
      wdrAdmOk = !!adm && r.data.adminOk === true; /* 2.136.0: vor render(), damit der Widerruf-Bereich den Stand kennt */
      render(r.data);
      admInvalid(!!adm && r.data.adminOk === false);
      if (adm && r.data.adminOk === false) show($('pmMyErr'), T(r.data.adminSet === false ? 'e-admin-missing' : 'e-admin-invalid'));
    }, function () { show($('pmMyErr'), T('e-generic')); });
  });
  /* 2.65.0: Konten nachträglich hinzufügen (anteiliger Preis bis Laufzeitende, Rechnung wie bei der Bestellung) */
  var ext = $('pmExt'), extSeats = $('pmExtSeats'), extQ = $('pmExtQuote'), extBtn = $('pmExtBtn'), extQSeq = 0, extTimer = 0, extOk = false;
  function dmy(ts) { var x = new Date(ts * 1000); return ('0' + x.getDate()).slice(-2) + '.' + ('0' + (x.getMonth() + 1)).slice(-2) + '.' + x.getFullYear(); }
  function extReset(d) {
    if (!ext) return;
    ext.hidden = !(d && d.canExtend);
    if (ext.hidden) return;
    extSeats.min = d.seats + 1; extSeats.max = d.maxSeats;
    extSeats.value = Math.min(d.maxSeats, d.seats + 1);
    ext.setAttribute('data-cur', d.seats); ext.setAttribute('data-period', d.period);
    $('pmExtAccept').checked = false; if ($('pmExtTerms')) { $('pmExtTerms').checked = false; flagTerms($('pmExtTerms'), 'pmExtErr', false); } show($('pmExtErr'), ''); show($('pmExtDone'), '');
    $('pmExtPay').hidden = true; $('pmExtInvoice').hidden = true; extBtn.hidden = false; extBtn.disabled = false; extQ.textContent = ''; extOk = false;
    extQuote();
  }
  function extQuote() {
    if (!ext || ext.hidden) return;
    var n = parseInt(extSeats.value, 10), my = ++extQSeq; extOk = false; show($('pmExtErr'), '');
    if (!n || n <= parseInt(ext.getAttribute('data-cur'), 10) || n > parseInt(extSeats.max, 10)) { extQ.textContent = ''; return; }
    call('seats_quote', 'POST', { key: curKey, seats: n }).then(function (r) {
      if (my !== extQSeq) return;
      if (r.status !== 200 || !r.data.ok) { extQ.textContent = ''; show($('pmExtErr'), errText(r)); return; }
      var g = function (k) { return res.getAttribute('data-' + k) || ''; };
      extQ.textContent = ext.getAttribute('data-quote').replace('{c}', r.data.current).replace('{n}', r.data.seats).replace('{a}', money(r.data.amount)).replace('{d}', dmy(r.data.until)).replace('{r}', money(r.data.renewal)).replace('{p}', g('per-' + r.data.period));
      extOk = true;
    }, function () { extQ.textContent = ''; });
  }
  if (ext) {
    if ($('pmExtTerms')) $('pmExtTerms').addEventListener('change', function () { flagTerms($('pmExtTerms'), 'pmExtErr', false); }); /* 2.135.6 */
    extSeats.addEventListener('input', function () { clearTimeout(extTimer); extTimer = setTimeout(extQuote, 250); });
    ext.addEventListener('submit', function (e) {
      e.preventDefault();
      show($('pmExtErr'), ''); flagTerms($('pmExtTerms'), 'pmExtErr', false);
      var n = parseInt(extSeats.value, 10) || 0;
      if (!extOk) { show($('pmExtErr'), T('e-bad-seats')); return; }
      if (!$('pmExtAccept').checked) { show($('pmExtErr'), T('e-accept-required')); return; }
      if (!$('pmExtTerms') || !$('pmExtTerms').checked) { show($('pmExtErr'), T('e-terms-required')); flagTerms($('pmExtTerms'), 'pmExtErr', true); if ($('pmExtTerms')) $('pmExtTerms').focus(); return; } /* 2.135.6 */
      if (needAdm($('pmExtErr'))) return; // 2.128.0
      var lbl = extBtn.textContent; extBtn.disabled = true; extBtn.textContent = extBtn.getAttribute('data-sending');
      call('seats_order', 'POST', { key: curKey, adminCode: admNow(), seats: n, accept: true, terms: true }).then(function (r) {
        extBtn.disabled = false; extBtn.textContent = lbl;
        if (r.status !== 201 || !r.data.ok) { show($('pmExtErr'), errText(r)); admFail(r); return; }
        var d = r.data, dn = $('pmExtDone');
        show(dn, ext.getAttribute(d.payUrl ? 'data-done-pay' : 'data-done').replace('{n}', d.number).replace('{a}', money(d.amount)).replace('{d}', dmy(d.due)));
        var pb = $('pmExtPay'), iv = $('pmExtInvoice');
        pb.hidden = !d.payUrl; if (d.payUrl) pb.setAttribute('href', d.payUrl);
        iv.hidden = !d.invoiceUrl; if (d.invoiceUrl) iv.setAttribute('href', d.invoiceUrl);
        extBtn.hidden = true; extQ.textContent = ''; dn.focus();
      }, function () { extBtn.disabled = false; extBtn.textContent = lbl; show($('pmExtErr'), T('e-generic')); });
    });
  }
  tog.addEventListener('click', function () {
    var on = tog.getAttribute('data-on') !== '1';
    show($('pmMyErr'), '');
    if (needAdm($('pmMyErr'))) return; // 2.128.0
    tog.disabled = true;
    call('autorenew', 'POST', { key: curKey, adminCode: admNow(), on: on }).then(function (r) {
      tog.disabled = false;
      if (r.status !== 200) { show($('pmMyErr'), errText(r)); admFail(r); return; }
      render(r.data); show($('pmMyOk'), res.getAttribute(on ? 'data-saved-on' : 'data-saved-off'));
    }, function () { tog.disabled = false; show($('pmMyErr'), T('e-generic')); });
  });
})();

/* 2.39.0: Umschalter Jährlich/Monatlich. Ohne JavaScript bleibt alles bei den Jahrespreisen.
   Gleicht sich mit den Laufzeit-Optionen des Bestellformulars ab (falls vorhanden).
   2.50.0: zusätzlich Kundenkategorie «Verein» (−16.9 %, nur Jahresabo); Monatsabo ist mit der QR-Rechnung nicht bestellbar. */
(function () {
  'use strict';
  var root = document.getElementById('tsuPremium'), bar = document.getElementById('pmBill');
  if (!root || !bar) return;
  var btns = bar.querySelectorAll('button[data-bill]');
  var cbtns = bar.querySelectorAll('button[data-club]');
  var radios = root.querySelectorAll('input[name=period]');
  var box = document.getElementById('pmClub'), mh = document.getElementById('pmMonthHint');
  var club = false;
  function set(v, fromRadio) {
    v = v === 'month' ? 'month' : 'year';
    if (club && v === 'month') v = 'year'; // Verein: nur jährlich
    root.setAttribute('data-bill', v);
    root.querySelectorAll('.pm-m').forEach(function (e) { e.hidden = (v !== 'month'); });
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-bill') === v)); });
    if (mh) mh.hidden = (v !== 'month');
    if (!fromRadio || club) radios.forEach(function (r) {
      if (r.value === v && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  }
  function setClub(on, fromBox) {
    club = !!on;
    root.setAttribute('data-club', club ? '1' : '0');
    root.querySelectorAll('.pm-c').forEach(function (e) { e.hidden = !club; });
    cbtns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-club') === '1') === club)); });
    btns.forEach(function (b) { if (b.getAttribute('data-bill') === 'month') { if (club) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); } });
    if (box && !fromBox && box.checked !== club) { box.checked = club; box.dispatchEvent(new Event('change', { bubbles: true })); }
    if (club) set('year', false);
  }
  btns.forEach(function (b) { b.addEventListener('click', function () {
    if (club && b.getAttribute('data-bill') === 'month') return;
    set(b.getAttribute('data-bill'), false);
  }); });
  cbtns.forEach(function (b) { b.addEventListener('click', function () { setClub(b.getAttribute('data-club') === '1', false); }); });
  if (box) box.addEventListener('change', function () { setClub(box.checked, true); });
  radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) set(r.value, true); }); });
  bar.hidden = false;
  var clubPage = root.getAttribute('data-clubpage') === '1';
  setClub(clubPage, false); // 2.50.1: auf /preise-vereine startet «Verein»
  set('year', true);
})();

/* 2.39.2: Smartphone – Pläne als Reiter (nur bis 640px). Ohne JavaScript/auf Desktop bleiben alle Pläne sichtbar. */
(function () {
  'use strict';
  var plans = document.querySelector('#tsuPremium .pm-plans');
  if (!plans || !window.matchMedia) return;
  var cards = [].slice.call(plans.querySelectorAll('.pm-card'));
  if (cards.length < 2) return;
  var mq = window.matchMedia('(max-width:640px)');
  var bar = document.createElement('div');
  bar.className = 'pm-tabs'; bar.setAttribute('role', 'tablist');
  var btns = cards.map(function (c, i) {
    var h = c.querySelector('h2'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.textContent = h ? h.textContent.replace(/\s+/g, ' ').trim() : String(i + 1);
    b.addEventListener('click', function () { pick(i); });
    bar.appendChild(b); return b;
  });
  plans.parentNode.insertBefore(bar, plans);
  var cur = Math.max(0, cards.findIndex(function (c) { return c.classList.contains('pm-card--rec'); }));
  function pick(i) {
    cur = i;
    cards.forEach(function (c, k) { c.classList.toggle('is-off', k !== i); });
    btns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
  }
  function apply() {
    var on = mq.matches;
    plans.classList.toggle('has-tabs', on);
    bar.hidden = !on;
    if (on) pick(cur); else cards.forEach(function (c) { c.classList.remove('is-off'); });
  }
  bar.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var n = (cur + (e.key === 'ArrowRight' ? 1 : cards.length - 1)) % cards.length;
    pick(n); btns[n].focus(); e.preventDefault();
  });
  if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply);
  apply();
})();
