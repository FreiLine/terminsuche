// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/* terminsuche – E-Mail-Adresse bestätigen (seit 2.144.0). Gemeinsam für «Konto erstellen» (survey.js), Bestellung auf /preise (premium.js)
   und «Beitritt per Code» (org.js).
   Ablauf: Der Server sendet einen 6-stelligen Code und einen Link an die Adresse (Aktion mv_send). Die Person gibt den Code hier ein (mv_check)
   ODER öffnet den Link in einem anderen Tab bzw. auf einem anderen Gerät (mv_link). Dieser Dialog fragt dann alle 4 s nach (mv_status) und
   schliesst sich von selbst. Ergebnis ist ein kurzlebiger Nachweis («mailProof», 30 Minuten, an die Adresse gebunden), den der Server bei
   Kontoerstellung, Kauf und Beitritt verlangt.
   TSU_MAILVERIFY(email, { post, lang, editable }) → Promise<string|null>   (null = abgebrochen)
     post(action, body) → Promise<Antwort-JSON>; Fehler werfen ein Objekt mit .code (Fehlercode des Servers) und .data.
   TSU_MAILVERIFY.landing(ok, lang) → zeigt nach dem Öffnen des Links «Adresse bestätigt» bzw. «Link abgelaufen».
   Keine Cookies, keine externen Quellen, Texte nur per textContent. Der Nachweis bleibt nur in der Tab-Sitzung (sessionStorage).
   WCAG 2.2 (Barrierefreie Anmeldung): Code einfügen ist erlaubt (autocomplete="one-time-code"), der Link ist die Alternative ohne Abtippen.
   BACKWARD COMPATIBILITY: Ein älterer Server kennt mv_send nicht (unknown_action). Dann liefert die Funktion den Wert '' (kein Nachweis nötig),
   der Ablauf geht wie bisher weiter.
   BROWSER-KOMPATIBILITAET: <dialog>.showModal() mit Fokus-Rückgabe, echtes Eingabefeld und echte Schaltflächen, keine Overlays/Transforms
   (Chromium, Firefox, Safari inkl. iOS). Ohne showModal: Rückfall auf window.prompt. */
(function () {
  'use strict';
  var TX = {
    de: { h: 'E-Mail-Adresse bestätigen', sending: 'Wir senden einen Code an {m} …', sent: 'Wir haben einen 6-stelligen Code an {m} gesendet. Er gilt 15 Minuten.',
      label: 'Code aus der E-Mail', link: 'Du kannst auch den Link in der E-Mail öffnen. Dieses Fenster merkt das von selbst.', spam: 'Keine E-Mail erhalten? Schau im Spam-Ordner nach.',
      ok: 'Bestätigen', cancel: 'Abbrechen', edit: 'Adresse ändern', resend: 'Code erneut senden', resendIn: 'Neuer Code in {n} s', busy: 'Wird geprüft …', done: 'Adresse bestätigt.',
      wrong: 'Der Code stimmt nicht. Noch {n} Versuche.', wrong1: 'Der Code stimmt nicht. Noch 1 Versuch.', locked: 'Zu viele Fehlversuche. Fordere einen neuen Code an.',
      expired: 'Der Code ist abgelaufen. Fordere einen neuen Code an.', wait: 'Bitte warte noch {n} Sekunden.', rate: 'Zu viele Anfragen. Versuche es später erneut.',
      mail: 'Die E-Mail konnte nicht gesendet werden. Prüfe die Adresse oder versuche es später erneut.', bad: 'Diese E-Mail-Adresse ist ungültig.',
      net: 'Keine Verbindung zum Server. Bitte versuche es erneut.', len: 'Bitte gib alle 6 Ziffern ein.',
      lh: 'E-Mail-Adresse bestätigt', lok: 'Danke. Deine Adresse ist bestätigt. Du kannst dieses Fenster schliessen und im ersten Fenster weitermachen.',
      lbh: 'Link nicht gültig', lbad: 'Dieser Link ist abgelaufen oder ungültig. Fordere im ersten Fenster einen neuen Code an.', close: 'Schliessen' },
    ch: { h: 'E-Mail-Adrässe bestätige', sending: 'Mir schicked en Code a {m} …', sent: 'Mir händ dir en 6-stellige Code a {m} gschickt. Er gilt 15 Minute.',
      label: 'Code us de E-Mail', link: 'Du chasch au de Link i de E-Mail ufmache. Das Fänster merkt das vo sälber.', spam: 'Kei E-Mail übercho? Lueg im Spam-Ordner noh.',
      ok: 'Bestätige', cancel: 'Abbräche', edit: 'Adrässe ändere', resend: 'Code nomal schicke', resendIn: 'Neue Code in {n} s', busy: 'Wird prüeft …', done: 'Adrässe bestätigt.',
      wrong: 'De Code stimmt nöd. No {n} Versüech.', wrong1: 'De Code stimmt nöd. No 1 Versuech.', locked: 'Zvill Fählversüech. Forder en neue Code aa.',
      expired: 'De Code isch abgloffe. Forder en neue Code aa.', wait: 'Bitte wart no {n} Sekunde.', rate: 'Zvill Aafrage. Probier s spöter nomal.',
      mail: 'D E-Mail het nöd chönne gschickt werde. Prüef d Adrässe oder probier s spöter nomal.', bad: 'Die E-Mail-Adrässe isch ungültig.',
      net: 'Kei Verbindig zum Server. Bitte probier s nomal.', len: 'Bitte gib alli 6 Ziffere ii.',
      lh: 'E-Mail-Adrässe bestätigt', lok: 'Merci. Dini Adrässe isch bestätigt. Du chasch das Fänster zuemache und im erste Fänster wiitermache.',
      lbh: 'Link nöd gültig', lbad: 'De Link isch abgloffe oder ungültig. Forder im erste Fänster en neue Code aa.', close: 'Schliesse' },
    fr: { h: 'Confirmer l’adresse e-mail', sending: 'Envoi d’un code à {m} …', sent: 'Nous avons envoyé un code à 6 chiffres à {m}. Il est valable 15 minutes.',
      label: 'Code reçu par e-mail', link: 'Tu peux aussi ouvrir le lien dans l’e-mail. Cette fenêtre le détecte automatiquement.', spam: 'Pas d’e-mail reçu ? Vérifie le dossier spam.',
      ok: 'Confirmer', cancel: 'Annuler', edit: 'Modifier l’adresse', resend: 'Renvoyer le code', resendIn: 'Nouveau code dans {n} s', busy: 'Vérification …', done: 'Adresse confirmée.',
      wrong: 'Le code est incorrect. Encore {n} essais.', wrong1: 'Le code est incorrect. Encore 1 essai.', locked: 'Trop d’essais. Demande un nouveau code.',
      expired: 'Le code a expiré. Demande un nouveau code.', wait: 'Merci d’attendre encore {n} secondes.', rate: 'Trop de demandes. Réessaie plus tard.',
      mail: 'L’e-mail n’a pas pu être envoyé. Vérifie l’adresse ou réessaie plus tard.', bad: 'Cette adresse e-mail n’est pas valide.',
      net: 'Pas de connexion au serveur. Réessaie.', len: 'Saisis les 6 chiffres.',
      lh: 'Adresse e-mail confirmée', lok: 'Merci. Ton adresse est confirmée. Tu peux fermer cette fenêtre et continuer dans la première.',
      lbh: 'Lien non valable', lbad: 'Ce lien a expiré ou n’est pas valable. Demande un nouveau code dans la première fenêtre.', close: 'Fermer' },
    it: { h: 'Conferma l’indirizzo e-mail', sending: 'Invio di un codice a {m} …', sent: 'Abbiamo inviato un codice di 6 cifre a {m}. È valido 15 minuti.',
      label: 'Codice dall’e-mail', link: 'Puoi anche aprire il link nell’e-mail. Questa finestra se ne accorge da sola.', spam: 'Nessuna e-mail? Controlla la cartella spam.',
      ok: 'Conferma', cancel: 'Annulla', edit: 'Modifica indirizzo', resend: 'Invia di nuovo il codice', resendIn: 'Nuovo codice tra {n} s', busy: 'Verifica …', done: 'Indirizzo confermato.',
      wrong: 'Il codice non è corretto. Ancora {n} tentativi.', wrong1: 'Il codice non è corretto. Ancora 1 tentativo.', locked: 'Troppi tentativi. Richiedi un nuovo codice.',
      expired: 'Il codice è scaduto. Richiedi un nuovo codice.', wait: 'Attendi ancora {n} secondi.', rate: 'Troppe richieste. Riprova più tardi.',
      mail: 'Non è stato possibile inviare l’e-mail. Controlla l’indirizzo o riprova più tardi.', bad: 'Questo indirizzo e-mail non è valido.',
      net: 'Nessuna connessione al server. Riprova.', len: 'Inserisci tutte le 6 cifre.',
      lh: 'Indirizzo e-mail confermato', lok: 'Grazie. Il tuo indirizzo è confermato. Puoi chiudere questa finestra e continuare nella prima.',
      lbh: 'Link non valido', lbad: 'Questo link è scaduto o non è valido. Richiedi un nuovo codice nella prima finestra.', close: 'Chiudi' },
    en: { h: 'Confirm your e-mail address', sending: 'Sending a code to {m} …', sent: 'We sent a 6-digit code to {m}. It is valid for 15 minutes.',
      label: 'Code from the e-mail', link: 'You can also open the link in the e-mail. This window notices it by itself.', spam: 'No e-mail? Check your spam folder.',
      ok: 'Confirm', cancel: 'Cancel', edit: 'Change address', resend: 'Send code again', resendIn: 'New code in {n} s', busy: 'Checking …', done: 'Address confirmed.',
      wrong: 'The code is not correct. {n} attempts left.', wrong1: 'The code is not correct. 1 attempt left.', locked: 'Too many attempts. Request a new code.',
      expired: 'The code has expired. Request a new code.', wait: 'Please wait {n} more seconds.', rate: 'Too many requests. Please try again later.',
      mail: 'The e-mail could not be sent. Check the address or try again later.', bad: 'This e-mail address is not valid.',
      net: 'No connection to the server. Please try again.', len: 'Please enter all 6 digits.',
      lh: 'E-mail address confirmed', lok: 'Thank you. Your address is confirmed. You can close this window and continue in the first one.',
      lbh: 'Link not valid', lbad: 'This link has expired or is not valid. Request a new code in the first window.', close: 'Close' }
  };
  var REQ = 'tsu_mv_req', PROOF = 'tsu_mv_proof', GAP = 60, POLL = 4000;

  function pickLang(l) {
    if (l && TX[l]) return l;
    var hl = (document.documentElement.lang || 'de').toLowerCase();
    return hl === 'de-ch' || hl === 'gsw' ? 'ch' : (TX[hl.slice(0, 2)] ? hl.slice(0, 2) : 'de');
  }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? String(o[k]) : m; }); }
  function load(k) { try { var x = JSON.parse(window.sessionStorage.getItem(k) || 'null'); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } }
  function store(k, v) { try { if (v) window.sessionStorage.setItem(k, JSON.stringify(v)); else window.sessionStorage.removeItem(k); } catch (e) { /* ohne Speicher */ } }
  /* Nachweis aus dieser Tab-Sitzung wiederverwenden (gleiche Adresse, mind. 2 Minuten Restzeit) */
  function cachedProof(email) {
    var p = load(PROOF);
    if (!p || p.e !== email || typeof p.p !== 'string') return '';
    var m = /^p1\.(\d{10})\./.exec(p.p);
    return m && (+m[1] * 1000 - Date.now()) > 120000 ? p.p : '';
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  function verify(email, opts) {
    opts = opts || {};
    email = String(email || '').trim().toLowerCase();
    var T = TX[pickLang(opts.lang)], post = opts.post;
    if (typeof post !== 'function') return Promise.resolve(null);
    var hit = cachedProof(email);
    if (hit) return Promise.resolve(hit);
    var d = document.createElement('dialog');
    if (typeof d.showModal !== 'function') return fallback(email, post, T);
    return new Promise(function (resolve) {
      var back = document.activeElement, done = false, req = '', pollT = 0, tickT = 0, sentAt = 0, busy = false;
      var uid = 'tsuMv' + Date.now();
      d.className = 'tsu-cfm tsu-mv'; d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', uid + 'h'); d.setAttribute('aria-describedby', uid + 's');
      var h = el('h2', 'tsu-mv-h', T.h); h.id = uid + 'h';
      var st = el('p', 'tsu-mv-lead'); st.id = uid + 's'; st.setAttribute('aria-live', 'polite');
      var lab = el('label', 'tsu-mv-label', T.label); lab.htmlFor = uid + 'c';
      var inp = el('input', 'tsu-mv-code'); inp.id = uid + 'c'; inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'one-time-code';
      inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('spellcheck', 'false'); inp.maxLength = 7; inp.setAttribute('pattern', '[0-9 ]*'); inp.setAttribute('aria-describedby', uid + 'e');
      var err = el('p', 'tsu-mv-err'); err.id = uid + 'e'; err.setAttribute('role', 'alert'); err.hidden = true;
      var hint = el('p', 'tsu-mv-hint', T.link);
      var spam = el('p', 'tsu-mv-hint', T.spam);
      var row = el('div', 'tsu-cfm-actions');
      var no = el('button', 'btn', opts.editable ? T.edit : T.cancel); no.type = 'button';
      var yes = el('button', 'btn btn-accent', T.ok); yes.type = 'button';
      var again = el('button', 'tsu-mv-again', T.resend); again.type = 'button';
      row.appendChild(no); row.appendChild(yes);
      [h, st, lab, inp, err, hint, again, spam, row].forEach(function (x) { d.appendChild(x); });
      document.body.appendChild(d);

      function showErr(m) { err.textContent = m || ''; err.hidden = !m; if (m) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
      function end(v) {
        if (done) return; done = true; clearTimeout(pollT); clearInterval(tickT);
        document.removeEventListener('visibilitychange', onVis);
        if (v) store(PROOF, { e: email, p: v });
        try { d.close(); } catch (e) { /* ignorieren */ }
        if (d.parentNode) d.parentNode.removeChild(d);
        try { if (back && back.focus) back.focus(); } catch (e) { /* ignorieren */ }
        resolve(v);
      }
      function codeOf(e) { return e && (e.code || (e.data && e.data.error)) || 'network'; }
      function errText(e) {
        var c = codeOf(e), x = e && e.data || {};
        if (c === 'mv_wrong') return +x.left === 1 ? T.wrong1 : fmt(T.wrong, { n: x.left || 0 });
        if (c === 'mv_locked') return T.locked;
        if (c === 'mv_expired') return T.expired;
        if (c === 'mail_wait') return fmt(T.wait, { n: x.wait || GAP });
        if (c === 'rate_limited' || c === 'locked' || c === 'http_429') return T.rate;
        if (c === 'mail_failed' || c === 'mail_unavailable') return T.mail;
        if (c === 'bad_email') return T.bad;
        return T.net;
      }
      function tick() {
        var left = Math.max(0, Math.ceil((sentAt + GAP * 1000 - Date.now()) / 1000));
        again.disabled = left > 0 || busy;
        again.textContent = left > 0 ? fmt(T.resendIn, { n: left }) : T.resend;
      }
      function startPoll() { clearTimeout(pollT); if (req && !done) pollT = setTimeout(poll, POLL); }
      function poll() {
        if (done || !req) return;
        if (document.hidden) { startPoll(); return; } /* im Hintergrund nicht abfragen, beim Zurückkehren sofort (onVis) */
        Promise.resolve().then(function () { return post('mv_status', { req: req, email: email }); }).then(function (j) {
          if (done) return;
          if (j && j.proof) { st.textContent = T.done; end(j.proof); return; }
          startPoll();
        }, function (e) {
          if (done) return;
          if (codeOf(e) === 'mv_expired') { req = ''; store(REQ, null); showErr(T.expired); return; }
          startPoll();
        });
      }
      function onVis() { if (!document.hidden && req && !done) { clearTimeout(pollT); poll(); } }
      function send() {
        if (busy) return;
        busy = true; showErr(''); st.textContent = fmt(T.sending, { m: email }); tick();
        Promise.resolve().then(function () { return post('mv_send', { email: email, lang: pickLang(opts.lang) }); }).then(function (j) {
          busy = false;
          req = j && j.req || ''; sentAt = Date.now();
          if (req) store(REQ, { e: email, r: req, t: sentAt }); /* auch nach schnellem Abbrechen merken: kein zweiter Versand beim Wiederöffnen */
          if (done) return;
          st.textContent = fmt(T.sent, { m: email }); tick(); startPoll();
          try { inp.focus(); } catch (e) { /* ignorieren */ }
        }, function (e) {
          busy = false;
          if (done) return;
          var c = codeOf(e);
          if (c === 'unknown_action') { end(''); return; } /* älterer Server: keine Bestätigung nötig */
          if (c === 'mail_wait') { var w = e.data && +e.data.wait || GAP; sentAt = Date.now() - (GAP - w) * 1000; }
          st.textContent = req ? fmt(T.sent, { m: email }) : '';
          showErr(errText(e)); tick();
        });
      }
      function check() {
        if (busy) return;
        var code = inp.value.replace(/\D/g, '');
        if (code.length !== 6) { showErr(T.len); try { inp.focus(); } catch (e) { /* ignorieren */ } return; }
        if (!req) { showErr(T.expired); return; }
        busy = true; yes.disabled = true; var lbl = yes.textContent; yes.textContent = T.busy; showErr('');
        Promise.resolve().then(function () { return post('mv_check', { req: req, email: email, code: code }); }).then(function (j) {
          busy = false; yes.disabled = false; yes.textContent = lbl;
          if (j && j.proof) { st.textContent = T.done; end(j.proof); return; }
          showErr(T.net);
        }, function (e) {
          busy = false; yes.disabled = false; yes.textContent = lbl;
          var c = codeOf(e);
          if (c === 'mv_expired' || c === 'mv_locked') { req = ''; store(REQ, null); clearTimeout(pollT); }
          showErr(errText(e)); tick();
          try { inp.select(); } catch (x) { /* ignorieren */ }
        });
      }
      no.addEventListener('click', function () { end(null); });
      yes.addEventListener('click', check);
      again.addEventListener('click', function () { if (!again.disabled) { inp.value = ''; send(); } });
      inp.addEventListener('input', function () {
        if (!err.hidden) showErr('');
        var v = inp.value.replace(/\D/g, '');
        if (v.length === 6 && !busy) check(); /* sechs Ziffern (auch eingefügt): gleich prüfen */
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      d.addEventListener('cancel', function (e) { e.preventDefault(); end(null); });
      document.addEventListener('visibilitychange', onVis);
      tickT = setInterval(tick, 1000);
      d.showModal();
      /* Anforderung aus derselben Tab-Sitzung wiederverwenden (z. B. Dialog geschlossen und wieder geöffnet), sonst neuen Code senden */
      var prev = load(REQ);
      if (prev && prev.e === email && typeof prev.r === 'string' && Date.now() - (+prev.t || 0) < 14 * 60000) {
        req = prev.r; sentAt = +prev.t; st.textContent = fmt(T.sent, { m: email }); tick(); startPoll(); inp.focus();
      } else { inp.focus(); send(); }
    });
  }

  /* Sehr alte Browser ohne <dialog>: Code per window.prompt (Link funktioniert ebenfalls, wird aber nicht automatisch erkannt). */
  function fallback(email, post, T) {
    return Promise.resolve().then(function () { return post('mv_send', { email: email }); }).then(function (j) {
      var code = window.prompt(fmt(T.sent, { m: email }) + '\n' + T.label + ':');
      if (!code) return null;
      return post('mv_check', { req: j.req, email: email, code: code }).then(function (r) { if (r && r.proof) store(PROOF, { e: email, p: r.proof }); return r && r.proof || null; }, function () { return null; });
    }, function (e) { return e && e.code === 'unknown_action' ? '' : null; });
  }

  /* Ergebnis nach dem Öffnen des Links (Konto-Seite, Fragment #mv.<id>.<token>) */
  function landing(ok, lang) {
    var T = TX[pickLang(lang)], d = document.createElement('dialog');
    if (typeof d.showModal !== 'function') { window.alert(ok ? T.lok : T.lbad); return; }
    var uid = 'tsuMvL' + Date.now();
    d.className = 'tsu-cfm tsu-mv'; d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', uid + 'h'); d.setAttribute('aria-describedby', uid + 's');
    var h = el('h2', 'tsu-mv-h', ok ? T.lh : T.lbh); h.id = uid + 'h';
    var p = el('p', 'tsu-mv-lead', ok ? T.lok : T.lbad); p.id = uid + 's';
    var row = el('div', 'tsu-cfm-actions'), c = el('button', 'btn btn-accent', T.close); c.type = 'button';
    row.appendChild(c); d.appendChild(h); d.appendChild(p); d.appendChild(row); document.body.appendChild(d);
    function end() { try { d.close(); } catch (e) { /* ignorieren */ } if (d.parentNode) d.parentNode.removeChild(d); }
    c.addEventListener('click', end); d.addEventListener('cancel', function (e) { e.preventDefault(); end(); });
    d.showModal(); c.focus();
  }

  verify.landing = landing;
  verify.cached = cachedProof;
  window.TSU_MAILVERIFY = window.TSU_MAILVERIFY || verify;
})();
