// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/* Verteiler-Abgleich (seit 2.110.0, Premium) – Antworten einer Umfrage mit einer Mailverteilerliste vergleichen.
 *
 * Wer hat schon geantwortet, wer noch nicht? Die Admin-Ansicht entschlüsselt die Antworten ohnehin im Browser; der Abgleich
 * läuft deshalb vollständig hier. ZERO-KNOWLEDGE / DATENSPARSAMKEIT:
 *  - Die Verteilerliste (Adressen Dritter) wird NIE an den Server gesendet und NIE gespeichert (kein localStorage, kein Tresor,
 *    kein Cookie). Sie lebt nur im Arbeitsspeicher dieser Seite und ist nach Schliessen/Neuladen weg (Entscheid des Nutzers).
 *  - Erinnerungen verschickt der Admin aus dem eigenen Mailprogramm (mailto mit BCC bzw. Kopieren) – kein Serverversand.
 *  - Abgeglichen werden nur Fragen vom Typ «E-Mail» ({type:'short', fmt:'email'}, siehe survey.js).
 *
 * EINGABE: Excel (.xlsx), CSV/Text oder eingefügter Text (Semikolon, Komma, Zeilenumbruch, «Name <adresse>»). Aus allem werden
 * nur die E-Mail-Adressen herausgelesen. Excel wird ohne externe Bibliothek gelesen: ZIP-Verzeichnis selbst auswerten,
 * Einträge mit DecompressionStream('deflate-raw') entpacken (Chromium 103+, Firefox 113+, Safari 16.4+). Das alte Format .xls
 * (BIFF) wird erkannt und mit einem klaren Hinweis abgelehnt. Grenzen gegen Fehlbedienung/ZIP-Bomben: Datei ≤ 10 MB,
 * entpackt je Eintrag ≤ 30 MB und gesamt ≤ 60 MB, höchstens 10 000 Adressen.
 *
 * BROWSER-KOMPATIBILITAET: Datei-Auswahl über eine echte Schaltfläche, die das (verborgene) Dateifeld per click() öffnet – kein
 * unsichtbares Overlay-Feld. Kopieren mit Clipboard-API, sonst execCommand('copy') über ein markiertes Textfeld (ältere Firefox).
 * Kein transform an Klickzielen. CSP-tauglich: keine Inline-Skripte/-Handler.
 *
 * Die Anwendung (survey.js) übergibt einen «Host» mit: t(k,vars), esc(s), formId(), form(), responses(), visible(q,a),
 * qTitle(q), unlocked(), shareUrl(), toast(msg), premiumUrl. Hier steht nur die Logik und Darstellung.
 */
(function () {
  'use strict';
  var MAX_FILE = 10 * 1024 * 1024, MAX_ENTRY = 30 * 1024 * 1024, MAX_TOTAL = 60 * 1024 * 1024;
  var MAX_ADDR = 10000, MAX_TEXT = 500000, SHOW = 200, MAILTO_MAX = 1900;
  // Adresse: lokaler Teil ohne Anführungs-/Trennzeichen, Domain mit mindestens einem Punkt und Buchstaben-Endung (auch Umlaut-Domains)
  var RE = /[\p{L}\p{N}!#$%&*+\/=?^_{|}~.-]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,}/gu;

  /* Nur im Arbeitsspeicher (nie gespeichert). */
  var S = { fid: '', list: null, src: '', dup: 0, bad: 0, cut: false, text: '', qid: '', busy: false, err: '', all: {} };

  function reset(keepText) {
    S.list = null; S.src = ''; S.dup = 0; S.bad = 0; S.cut = false; S.err = ''; S.all = {};
    if (!keepText) S.text = '';
  }

  /* ---------- Adressen aus Text herauslesen ---------- */
  function norm(a) { return String(a || '').trim().toLowerCase(); }
  function tidy(m) {
    var at = m.lastIndexOf('@'), loc = m.slice(0, at).replace(/^\.+|\.+$/g, ''), dom = m.slice(at + 1);
    var a = loc + '@' + dom;
    return loc && loc.length <= 64 && a.length <= 254 ? a : '';
  }
  /* Teilt in Einträge (Zellen bzw. ;/,/Zeilen) und zählt Einträge mit «@», aber ohne gültige Adresse (Tippfehler). */
  function collect(chunks, out) {
    chunks.forEach(function (c) {
      String(c).split(/[;,\r\n\t]+/).forEach(function (seg) {
        if (!seg.trim()) return;
        var found = seg.match(RE), any = false;
        (found || []).forEach(function (m) { var a = tidy(m); if (a) { out.addr.push(a); any = true; } });
        if (!any && seg.indexOf('@') >= 0) out.bad++;
      });
    });
    return out;
  }
  function build(raw, src) {
    var seen = {}, list = [], dup = 0, cut = false;
    raw.addr.forEach(function (a) {
      var k = norm(a);
      if (seen[k]) { dup++; return; }
      if (list.length >= MAX_ADDR) { cut = true; return; }
      seen[k] = 1; list.push({ k: k, a: a });
    });
    S.list = list; S.src = src; S.dup = dup; S.bad = raw.bad; S.cut = cut; S.err = ''; S.all = {};
  }

  /* ---------- Dateien ---------- */
  function decodeText(u8) {
    if (u8.length >= 2 && ((u8[0] === 0xFF && u8[1] === 0xFE) || (u8[0] === 0xFE && u8[1] === 0xFF))) {
      try { return new TextDecoder(u8[0] === 0xFF ? 'utf-16le' : 'utf-16be').decode(u8); } catch (e) { /* weiter */ }
    }
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { /* kein UTF-8 */ }
    try { return new TextDecoder('windows-1252').decode(u8); } catch (e) { return new TextDecoder('utf-8').decode(u8); }
  }
  function u16(b, p) { return b[p] | (b[p + 1] << 8); }
  function u32(b, p) { return (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24)) >>> 0; }
  function fail(code) { var e = new Error(code); e.code = code; return e; }

  async function inflate(data, cap) {
    if (typeof DecompressionStream !== 'function') throw fail('browser');
    var ds;
    try { ds = new DecompressionStream('deflate-raw'); } catch (e) { throw fail('browser'); }
    var reader = new Blob([data]).stream().pipeThrough(ds).getReader(), parts = [], n = 0;
    for (;;) {
      var r = await reader.read();
      if (r.done) break;
      n += r.value.length;
      if (n > cap) { try { reader.cancel(); } catch (e) { /* ignorieren */ } throw fail('big'); }
      parts.push(r.value);
    }
    var out = new Uint8Array(n), o = 0;
    parts.forEach(function (p) { out.set(p, o); o += p.length; });
    return out;
  }
  /* ZIP-Verzeichnis lesen (ohne ZIP64), gewünschte Einträge entpacken. */
  async function unzip(b, want) {
    var e = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) { if (u32(b, i) === 0x06054b50) { e = i; break; } }
    if (e < 0) throw fail('format');
    var cnt = u16(b, e + 10), off = u32(b, e + 16), files = {}, total = 0;
    if (off === 0xFFFFFFFF || off >= b.length) throw fail('format');
    for (var k = 0, p = off; k < cnt; k++) {
      if (p + 46 > b.length || u32(b, p) !== 0x02014b50) throw fail('format');
      var method = u16(b, p + 10), csize = u32(b, p + 20), nlen = u16(b, p + 28), xlen = u16(b, p + 30), clen = u16(b, p + 32), lho = u32(b, p + 42);
      var name = new TextDecoder('utf-8').decode(b.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (!want(name)) continue;
      if (lho + 30 > b.length || u32(b, lho) !== 0x04034b50 || csize === 0xFFFFFFFF) throw fail('format');
      var start = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28), raw = b.subarray(start, start + csize);
      var data = method === 0 ? raw : method === 8 ? await inflate(raw, MAX_ENTRY) : null;
      if (!data) throw fail('format');
      total += data.length;
      if (total > MAX_TOTAL) throw fail('big');
      files[name] = new TextDecoder('utf-8').decode(data);
    }
    return files;
  }
  function unxml(s) {
    return String(s).replace(/<[^>]*>/g, '').replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function (m, g) {
      if (g[0] === '#') { var c = g[1] === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10); try { return String.fromCodePoint(c); } catch (e) { return ''; } }
      return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[g];
    });
  }
  function siText(x) { var t = '', m, r = /<t\b[^>]*>([\s\S]*?)<\/t>/g; while ((m = r.exec(x))) t += unxml(m[1]); return t; }
  /* Zellen der Blätter in Lesereihenfolge (Zeile für Zeile), gemeinsame Texte aufgelöst. */
  function xlsxCells(files) {
    var shared = [], m, r = /<si\b[^>]*>([\s\S]*?)<\/si>/g, sst = files['xl/sharedStrings.xml'] || '';
    while ((m = r.exec(sst))) shared.push(siText(m[1]));
    var sheets = Object.keys(files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/i.test(n); })
      .sort(function (a, b) { return parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10); });
    if (!sheets.length) throw fail('format');
    var cells = [];
    sheets.forEach(function (n) {
      var c, rc = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, x = files[n];
      while ((c = rc.exec(x))) {
        var attr = c[1] || '', body = c[2] || '', ty = (attr.match(/\bt="([^"]*)"/) || [])[1] || '', v = (body.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (ty === 's') { var s = shared[parseInt(v, 10)]; if (s) cells.push(s); }
        else if (ty === 'inlineStr') cells.push(siText(body));
        else if (ty === 'str' && v) cells.push(unxml(v));
      }
    });
    return cells;
  }
  async function readFile(file) {
    if (!file) return null;
    if (file.size > MAX_FILE) throw fail('big');
    var b = new Uint8Array(await file.arrayBuffer());
    if (b.length >= 8 && u32(b, 0) === 0xE011CFD0 && u32(b, 4) === 0xE11AB1A1) throw fail('xls'); // altes Excel (BIFF/OLE)
    if (b.length >= 4 && u32(b, 0) === 0x04034b50) { // ZIP → .xlsx
      var files = await unzip(b, function (n) { return n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/i.test(n); });
      return collect(xlsxCells(files), { addr: [], bad: 0 });
    }
    return collect([decodeText(b)], { addr: [], bad: 0 });
  }

  /* ---------- Abgleich ---------- */
  function emailQs(h) { var f = h.form(); return f ? f.questions.filter(function (q) { return q.type === 'short' && q.fmt === 'email'; }) : []; }
  function compare(h, q) {
    var got = {}, gotList = [];
    (h.responses() || []).forEach(function (r) {
      if (!r || !r.a || !h.visible(q, r.a)) return;
      var v = r.a[q.id];
      if (typeof v !== 'string' || !v.trim()) return;
      var k = norm(v);
      if (!got[k]) { got[k] = 1; gotList.push({ k: k, a: v.trim() }); }
    });
    var onList = {}, done = [], open = [];
    S.list.forEach(function (e) { onList[e.k] = 1; (got[e.k] ? done : open).push(e.a); });
    var extra = gotList.filter(function (e) { return !onList[e.k]; }).map(function (e) { return e.a; });
    return { done: done, open: open, extra: extra };
  }

  /* ---------- Darstellung ---------- */
  function listHtml(h, key, arr) {
    var esc = h.esc, all = !!S.all[key], shown = all ? arr : arr.slice(0, SHOW);
    var s = '<ul class="ml-list" aria-label="' + esc(h.t('ml' + key + 'H', { n: arr.length })) + '">' + shown.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>';
    if (arr.length > shown.length) s += '<button type="button" class="btn btn-ghost btn-sm ml-more" data-ml="more" data-k="' + key + '">' + esc(h.t('mlMore', { n: arr.length - shown.length })) + '</button>';
    return s;
  }
  function mailHref(h, arr, withBcc) {
    var t = h.t, title = (h.form() || {}).title || '';
    var q = 'subject=' + encodeURIComponent(t('mlMailSubj', { t: title })) + '&body=' + encodeURIComponent(t('mlMailBody', { t: title, l: h.shareUrl() }).replace(/\n/g, '\r\n'));
    return 'mailto:' + (withBcc ? '?bcc=' + arr.map(encodeURIComponent).join(',') + '&' : '?') + q;
  }
  function resultHtml(h, q) {
    var t = h.t, esc = h.esc, r = compare(h, q), n = S.list.length, locked = !h.unlocked();
    var full = mailHref(h, r.open, true), fits = full.length <= MAILTO_MAX;
    var s = '<div class="sum-card ml-res">' +
      '<h3>' + esc(t('mlResH')) + '</h3>' +
      '<p class="meta">' + esc(t('mlSum', { a: r.done.length, n: n })) + '</p>' +
      '<div class="stats ml-stats"><div><b>' + r.open.length + '</b>' + esc(t('mlStatOpen')) + '</div><div><b>' + r.done.length + '</b>' + esc(t('mlStatDone')) + '</div><div><b>' + n + '</b>' + esc(t('mlStatList')) + '</div></div>';
    // Noch nicht erfasst – Hauptaktion: Erinnerung
    s += '<section class="ml-sec" aria-labelledby="mlOpenH"><h4 id="mlOpenH">' + esc(t('mlOpenH', { n: r.open.length })) + '</h4>';
    if (r.open.length) {
      s += '<div class="row ml-acts">' +
        (locked ? '' : '<a class="btn btn-accent btn-sm" data-ml="mail" href="' + esc(fits ? full : mailHref(h, r.open, false)) + '"' + (fits ? '' : ' data-long="1"') + '><span class="tsi tsi-mail" aria-hidden="true"></span>' + esc(t('mlMail')) + '</a>') +
        '<button type="button" class="btn btn-ghost btn-sm" data-ml="copy" data-k="Open"' + (locked ? ' disabled' : '') + '><span class="tsi tsi-copy" aria-hidden="true"></span>' + esc(t('mlCopy')) + '</button></div>' +
        '<p class="hint">' + esc(t(fits ? 'mlMailHint' : 'mlMailHintLong')) + '</p>' + listHtml(h, 'Open', r.open);
    } else s += '<p class="pro-note ok">' + esc(t('mlAllDone')) + '</p>';
    s += '</section>';
    // Bereits erfasst
    s += '<section class="ml-sec" aria-labelledby="mlDoneH"><h4 id="mlDoneH">' + esc(t('mlDoneH', { n: r.done.length })) + '</h4>';
    if (r.done.length) s += '<div class="row ml-acts"><button type="button" class="btn btn-ghost btn-sm" data-ml="copy" data-k="Done"' + (locked ? ' disabled' : '') + '><span class="tsi tsi-copy" aria-hidden="true"></span>' + esc(t('mlCopy')) + '</button></div>' + listHtml(h, 'Done', r.done);
    else s += '<p class="hint">' + esc(t('mlNoneDone')) + '</p>';
    s += '</section>';
    // Nicht auf der Liste (Hinweis auf andere Adressen/Tippfehler) – eingeklappt
    if (r.extra.length) s += '<details class="ml-sec ml-extra"><summary>' + esc(t('mlExtraH', { n: r.extra.length })) + '</summary><p class="hint">' + esc(t('mlExtraHint')) + '</p>' + listHtml(h, 'Extra', r.extra) + '</details>';
    S.last = r;
    return s + '</div>';
  }
  function statusHtml(h) {
    var t = h.t, esc = h.esc;
    if (S.busy) return '<p class="hint">' + esc(t('mlReading')) + '</p>';
    if (S.err) return '<p class="pro-note warn" role="alert">' + esc(t(S.err)) + '</p>';
    if (!S.list) return '';
    var bits = [S.src, t('mlRead', { n: S.list.length })];
    if (S.dup) bits.push(t('mlDup', { n: S.dup }));
    if (S.bad) bits.push(t('mlBad', { n: S.bad }));
    var s = '<p class="hint ml-src">' + esc(bits.join(' · ')) + '</p>';
    if (S.cut) s += '<p class="pro-note warn">' + esc(t('mlTooMany', { n: MAX_ADDR })) + '</p>';
    if (!S.list.length) s += '<p class="pro-note warn" role="alert">' + esc(t('mlEmpty')) + '</p>';
    return s;
  }

  function render(h, box) {
    if (!box) return;
    if (S.fid !== h.formId()) { reset(); S.fid = h.formId(); S.qid = ''; }
    var t = h.t, esc = h.esc, qs = emailQs(h), locked = !h.unlocked();
    if (!qs.some(function (q) { return q.id === S.qid; })) S.qid = qs.length ? qs[0].id : '';
    var q = qs.filter(function (x) { return x.id === S.qid; })[0];
    var s = '<div class="sum-card ml-card">' +
      '<h3>' + esc(t('mlH')) + ' <span class="pro-badge" data-i="' + (locked ? 'proBadge' : 'proBadgeOn') + '">' + esc(t(locked ? 'proBadge' : 'proBadgeOn')) + '</span></h3>' +
      '<p class="hint ml-intro">' + esc(t('mlIntro')) + '</p>' +
      '<div class="part-link ml-privacy" role="note"><span class="tsi tsi-lock" aria-hidden="true"></span><span><strong>' + esc(t('mlPrivacyH')) + '</strong> ' + esc(t('mlPrivacy')) + '</span></div>';
    if (locked) s += '<p class="pro-note warn">' + esc(t('mlLocked')) + (h.premiumUrl ? ' <a href="' + esc(h.premiumUrl) + '">' + esc(t('proPremiumLink')) + '</a>' : '') + '</p>';
    if (qs.length > 1) s += '<div class="field ml-q"><label for="mlQ">' + esc(t('mlQ')) + '</label><select id="mlQ" data-ml="q">' + qs.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === S.qid ? ' selected' : '') + '>' + esc(h.qTitle(x)) + '</option>'; }).join('') + '</select></div>';
    s += '<div class="field"><label for="mlText">' + esc(t('mlTextL')) + '</label>' +
      '<textarea id="mlText" rows="4" maxlength="' + MAX_TEXT + '" spellcheck="false" autocapitalize="off" placeholder="' + esc(t('mlTextPh')) + '" aria-describedby="mlTextHint"' + (locked ? ' disabled' : '') + '>' + esc(S.text) + '</textarea>' +
      '<span class="hint" id="mlTextHint">' + esc(t('mlTextHint')) + '</span></div>' +
      '<div class="row ml-acts">' +
      '<button type="button" class="btn btn-accent btn-sm" data-ml="run"' + (locked || S.busy ? ' disabled' : '') + '>' + esc(t('mlRun')) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-ml="file"' + (locked || S.busy ? ' disabled' : '') + ' aria-describedby="mlFileHint"><span class="tsi tsi-clip" aria-hidden="true"></span>' + esc(t('mlFile')) + '</button>' +
      '<input type="file" id="mlFileIn" hidden accept=".xlsx,.csv,.txt,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">' +
      (S.list || S.text ? '<button type="button" class="btn btn-ghost btn-sm" data-ml="clear">' + esc(t('mlClear')) + '</button>' : '') +
      '</div><p class="hint" id="mlFileHint">' + esc(t('mlFileHint')) + '</p>' +
      '<div class="ml-status" role="status" aria-live="polite"' + (S.busy ? ' aria-busy="true"' : '') + '>' + statusHtml(h) + '</div></div>';
    if (S.list && S.list.length && q) s += resultHtml(h, q);
    box.innerHTML = s;
    wire(h, box);
  }

  function copy(h, arr) {
    var text = arr.join('; ');
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'sr-only';
      document.body.appendChild(ta); ta.select(); var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta); h.toast(h.t(ok ? 'copied' : 'mlCopyFail'));
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { h.toast(h.t('copied')); }, fallback); else fallback(); } catch (e) { fallback(); }
  }

  function wire(h, box) {
    if (box.__mlWired) { box.__mlHost = h; return; }
    box.__mlWired = true; box.__mlHost = h;
    box.addEventListener('input', function (e) { if (e.target && e.target.id === 'mlText') S.text = e.target.value; });
    box.addEventListener('change', async function (e) {
      var H = box.__mlHost, el = e.target;
      if (el.dataset && el.dataset.ml === 'q') { S.qid = el.value; render(H, box); return; }
      if (el.id !== 'mlFileIn' || !el.files || !el.files[0]) return;
      if (!H.unlocked()) return;
      var f = el.files[0];
      S.busy = true; S.err = ''; render(H, box);
      try { var raw = await readFile(f); build(raw, H.t('mlSrcFile', { f: f.name })); }
      catch (err) { reset(true); S.err = ({ xls: 'mlErrXls', big: 'mlErrBig', browser: 'mlErrBrowser' })[err && err.code] || 'mlErrFormat'; }
      S.busy = false; render(H, box);
      var st = box.querySelector('.ml-res h3'); if (st) { st.setAttribute('tabindex', '-1'); try { st.focus({ preventScroll: false }); } catch (x) { /* ignorieren */ } }
    });
    box.addEventListener('click', function (e) {
      var H = box.__mlHost, b = e.target.closest('[data-ml]'); if (!b) return;
      var act = b.dataset.ml;
      if (act === 'file') { var fi = box.querySelector('#mlFileIn'); if (fi) { fi.value = ''; fi.click(); } return; }
      if (act === 'run') {
        if (!H.unlocked()) return;
        var ta = box.querySelector('#mlText'); S.text = ta ? ta.value : S.text;
        if (!S.text.trim()) { reset(true); S.err = 'mlNeedInput'; render(H, box); if (ta) ta.focus(); return; }
        build(collect([S.text], { addr: [], bad: 0 }), H.t('mlSrcText'));
        render(H, box);
        var st = box.querySelector('.ml-res h3'); if (st) { st.setAttribute('tabindex', '-1'); try { st.focus(); } catch (x) { /* ignorieren */ } }
        return;
      }
      if (act === 'clear') { reset(); render(H, box); H.toast(H.t('mlCleared')); var t2 = box.querySelector('#mlText'); if (t2) t2.focus(); return; }
      if (act === 'more') { S.all[b.dataset.k] = 1; render(H, box); return; }
      if (act === 'copy' && S.last) { copy(H, S.last[{ Open: 'open', Done: 'done', Extra: 'extra' }[b.dataset.k]] || []); return; }
      if (act === 'mail' && b.dataset.long && S.last) { copy(H, S.last.open); H.toast(H.t('mlMailLong')); } // Link öffnet trotzdem (ohne BCC)
    });
  }

  window.TSU_MAILLIST = {
    render: render,
    has: function (h) { return emailQs(h).length > 0; },
    /* nur für Tests: reine Funktionen */
    _test: { collect: collect, readFile: readFile, build: build, compare: compare, state: S, reset: reset }
  };
})();
