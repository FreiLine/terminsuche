/**
 * terminsuche – Formatierte Beschreibungen (fett, kursiv, unterstrichen, Textfarbe).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Seit 2.122.0. Gemeinsames Modul für Umfragen (survey.js) und Terminsuche (termin.js), global TSU_RT.
 *
 * DATENFORMAT (BACKWARD COMPATIBILITY): Der Text bleibt unverändert Klartext (z. B. «desc»). Die Formatierung steht additiv daneben
 *   {v:1, h:<FNV-1a-Prüfsumme des Klartexts>, r:[[von, bis, flags, farbe], …]}
 *   flags: 1 = fett, 2 = kursiv, 4 = unterstrichen; farbe: Schlüssel der festen Palette (COLORS) oder ''.
 *   Bereiche sind sortiert, überlappen nicht und zählen in UTF-16-Zeichen (wie JavaScript-Strings).
 * Ältere Programmstände, Excel/PDF und Mailtexte zeigen einfach den Klartext. Ändert ein älterer Stand den Text (z. B. «Beschreibung
 * bearbeiten»), passt die Prüfsumme nicht mehr und die Formatierung wird ignoriert – nie falsch zugeordnet (LEGACY NORMALIZATION).
 *
 * SICHERHEIT: Es wird nie HTML gespeichert oder aus gespeicherten Daten übernommen. Die Anzeige baut Textknoten bzw. maskierten Text
 * mit festen Klassennamen (rt-b, rt-i, rt-u, rt-c-<palette>); Farben sind nur Palettenschlüssel. Einfügen übernimmt nur reinen Text.
 * CSP-KOMPATIBILITÄT: keine Inline-Handler, keine Inline-Styles in gespeicherten Daten.
 * BROWSER-KOMPATIBILITAET: contenteditable mit eigener Steuerung von Zeilenumbruch, Einfügen, Formatierung und Rückgängig
 * (keine execCommand-Abhängigkeit, kein Blink/WebKit-Sonderverhalten); Chromium, Firefox und Safari (inkl. iOS) gleichrangig.
 */
(function () {
  'use strict';
  var COLORS = ['red', 'orange', 'green', 'blue', 'violet', 'gray'];
  var CNAME = { red: 'rtRed', orange: 'rtOrange', green: 'rtGreen', blue: 'rtBlue', violet: 'rtViolet', gray: 'rtGray' };
  // Farben der Palette (hell/dunkel) – nur zum Zurückerkennen von Farben, die der Browser beim Bearbeiten als style einsetzt
  var CHEX = { red: ['#c92a2a', '#ff8a8a'], orange: ['#b54708', '#ffb266'], green: ['#2b7a3b', '#6fdb85'], blue: ['#1864ab', '#7cc4ff'], violet: ['#6741d9', '#b9a2ff'], gray: ['#5c6370', '#c4c7cf'] };
  var B = 1, I = 2, U = 4, MAXRUNS = 400;
  var IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');

  function hash(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* ---------- Datenformat ---------- */
  function runsFrom(text, fm) {
    var r = [], i = 0, n = text.length;
    while (i < n) {
      var a = fm[i] || 0, f = a ? a[0] : 0, c = a ? a[1] : '', j = i + 1;
      while (j < n) { var b = fm[j] || 0; if ((b ? b[0] : 0) !== f || (b ? b[1] : '') !== c) break; j++; }
      if (f || c) r.push([i, j, f, c]);
      i = j;
    }
    return r.slice(0, MAXRUNS);
  }
  function charsFrom(text, runs) {
    var fm = new Array(text.length);
    (runs || []).forEach(function (x) { for (var k = x[0]; k < x[1] && k < text.length; k++) fm[k] = [x[2], x[3]]; });
    return fm;
  }
  function make(text, runs) { runs = (runs || []).filter(function (x) { return x[1] > x[0] && (x[2] || x[3]); }); return runs.length ? { v: 1, h: hash(text), r: runs } : null; }
  /** Prüft ein gespeichertes Format gegen den Klartext. Ungültig/abweichend → null (Text ohne Formatierung). */
  function clean(fmt, text) {
    if (!fmt || typeof fmt !== 'object' || Array.isArray(fmt) || typeof text !== 'string' || typeof fmt.h !== 'string' || fmt.h !== hash(text) || !Array.isArray(fmt.r)) return null;
    var out = [], last = 0;
    fmt.r.slice(0, MAXRUNS).forEach(function (x) {
      if (!Array.isArray(x)) return;
      var a = x[0], e = x[1], f = Number.isInteger(x[2]) ? x[2] & 7 : 0, c = COLORS.indexOf(x[3]) >= 0 ? x[3] : '';
      if (!Number.isInteger(a) || !Number.isInteger(e) || a < last || e <= a || e > text.length || (!f && !c)) return;
      out.push([a, e, f, c]); last = e;
    });
    return out.length ? { v: 1, h: fmt.h, r: out } : null;
  }
  /** Text wie beim Speichern kürzen (trim, Höchstlänge) und die Bereiche mitverschieben. */
  function pack(text, fmt, max) {
    text = typeof text === 'string' ? text : '';
    var f = clean(fmt, text), lead = text.length - text.replace(/^\s+/, '').length, t = text.trim();
    if (max) t = t.slice(0, max);
    if (!f) return { text: t, fmt: null };
    var runs = [];
    f.r.forEach(function (x) { var a = Math.max(0, x[0] - lead), e = Math.min(t.length, x[1] - lead); if (e > a) runs.push([a, e, x[2], x[3]]); });
    return { text: t, fmt: make(t, runs) };
  }
  function cls(f, c) { var k = []; if (f & B) k.push('rt-b'); if (f & I) k.push('rt-i'); if (f & U) k.push('rt-u'); if (c) k.push('rt-c-' + c); return k.join(' '); }
  /** Anzeige: Element leeren und Text mit Formatierung einsetzen (nur Textknoten und Spans mit festen Klassen). */
  function render(el, text, fmt) {
    if (!el) return;
    text = typeof text === 'string' ? text : '';
    var f = clean(fmt, text);
    el.textContent = '';
    if (!f) { el.textContent = text; return; }
    var pos = 0;
    f.r.forEach(function (x) {
      if (x[0] > pos) el.appendChild(document.createTextNode(text.slice(pos, x[0])));
      var s = document.createElement('span'); s.className = cls(x[2], x[3]); s.textContent = text.slice(x[0], x[1]); el.appendChild(s); pos = x[1];
    });
    if (pos < text.length) el.appendChild(document.createTextNode(text.slice(pos)));
  }
  /** Wie render(), aber als maskierter HTML-Text für Vorlagen-Strings (z. B. Abschnittskopf). */
  function html(text, fmt) {
    text = typeof text === 'string' ? text : '';
    var f = clean(fmt, text);
    if (!f) return esc(text);
    var out = '', pos = 0;
    f.r.forEach(function (x) { out += esc(text.slice(pos, x[0])) + '<span class="' + cls(x[2], x[3]) + '">' + esc(text.slice(x[0], x[1])) + '</span>'; pos = x[1]; });
    return out + esc(text.slice(pos));
  }

  /* ---------- Editor ---------- */
  var EDITORS = [];
  var VDESC = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  function rgbOf(v) { var m = String(v || '').replace(/\s/g, '').match(/^rgba?\((\d+),(\d+),(\d+)/i); if (m) return '#' + [m[1], m[2], m[3]].map(function (n) { return ('0' + (+n).toString(16)).slice(-2); }).join(''); return String(v || '').toLowerCase(); }
  function colorKey(v) { var h = rgbOf(v); for (var k in CHEX) if (CHEX[k].indexOf(h) >= 0) return k; return ''; }

  function Editor(ta, opts) {
    var self = this;
    this.ta = ta; this.t = opts.t || function (k) { return k; };
    this.max = Number(ta.getAttribute('maxlength')) || 0;
    this.text = ''; this.fm = []; this.pending = null; this.undo = []; this.redo = []; this.lastPush = 0; this.sel = [0, 0]; this.composing = false;
    var wrap = document.createElement('div'); wrap.className = 'rt-wrap';
    var bar = document.createElement('div'); bar.className = 'rt-bar'; bar.setAttribute('role', 'toolbar');
    var mk = function (k, inner, extra) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rt-btn' + (extra ? ' ' + extra : ''); b.dataset.rt = k; b.innerHTML = inner; return b; };
    this.bB = mk('b', '<span aria-hidden="true" class="rt-g rt-gb">B</span>'); this.bI = mk('i', '<span aria-hidden="true" class="rt-g rt-gi">I</span>'); this.bU = mk('u', '<span aria-hidden="true" class="rt-g rt-gu">U</span>');
    [this.bB, this.bI, this.bU].forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    var sep = document.createElement('span'); sep.className = 'rt-sep'; sep.setAttribute('aria-hidden', 'true');
    this.bC = mk('color', '<span aria-hidden="true" class="rt-g rt-ga">A</span><span class="rt-sw" aria-hidden="true"></span><span class="rt-caret" aria-hidden="true"></span>', 'rt-cbtn');
    this.bC.setAttribute('aria-haspopup', 'true'); this.bC.setAttribute('aria-expanded', 'false');
    var pop = document.createElement('div'); pop.className = 'rt-pop'; pop.hidden = true; pop.setAttribute('role', 'group');
    // seit 2.122.1: Schwarz (= Standardfarbe, im Dunkelmodus weiss) als erster Farbpunkt – gespeichert wird «keine Farbe»
    var none = document.createElement('button'); none.type = 'button'; none.className = 'rt-swb rt-none'; none.dataset.rtc = ''; none.innerHTML = '<span class="rt-dot rt-dot-default" aria-hidden="true"></span>'; pop.appendChild(none);
    COLORS.forEach(function (c) { var s = document.createElement('button'); s.type = 'button'; s.className = 'rt-swb'; s.dataset.rtc = c; s.innerHTML = '<span class="rt-dot rt-bg-' + c + '" aria-hidden="true"></span>'; pop.appendChild(s); });
    this.pop = pop;
    var cwrap = document.createElement('span'); cwrap.className = 'rt-cwrap'; cwrap.appendChild(this.bC); cwrap.appendChild(pop);
    bar.appendChild(this.bB); bar.appendChild(this.bI); bar.appendChild(this.bU); bar.appendChild(sep); bar.appendChild(cwrap);
    var ed = document.createElement('div'); ed.className = 'rt-ed'; ed.contentEditable = 'true'; ed.setAttribute('role', 'textbox'); ed.setAttribute('aria-multiline', 'true'); ed.spellcheck = true;
    ed.style.minHeight = Math.max(2, Number(ta.getAttribute('rows')) || 3) * 1.6 + 1.4 + 'em';
    // Beschriftung: Label des Textfelds übernehmen
    var lbl = ta.id ? document.querySelector('label[for="' + ta.id + '"]') : ta.closest('label');
    if (lbl) { if (!lbl.id) lbl.id = 'rtl-' + Math.random().toString(36).slice(2, 9); ed.setAttribute('aria-labelledby', lbl.id); if (lbl.htmlFor) lbl.addEventListener('click', function (e) { e.preventDefault(); ed.focus(); }); }
    if (ta.getAttribute('aria-describedby')) ed.setAttribute('aria-describedby', ta.getAttribute('aria-describedby'));
    wrap.appendChild(bar); wrap.appendChild(ed);
    ta.parentNode.insertBefore(wrap, ta);
    ta.classList.add('rt-src'); ta.hidden = true; ta.setAttribute('aria-hidden', 'true'); ta.tabIndex = -1;
    this.wrap = wrap; this.bar = bar; this.ed = ed;
    // Programmatisches Setzen von textarea.value (bestehender Code) lädt den Text ohne Formatierung in den Editor
    Object.defineProperty(ta, 'value', { configurable: true, get: function () { return VDESC.get.call(ta); }, set: function (v) { VDESC.set.call(ta, v); if (!self.syncing) self.load(String(v == null ? '' : v), null, true); } });
    this.label();
    this.load(VDESC.get.call(ta), null, true);
    // Werkzeugleiste: Fokus/Auswahl im Editor behalten (Maus/Touch)
    bar.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    bar.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rtc !== undefined) { self.color(b.dataset.rtc); self.closePop(true); return; }
      var k = b.dataset.rt;
      if (k === 'b') self.toggle(B); else if (k === 'i') self.toggle(I); else if (k === 'u') self.toggle(U);
      else if (k === 'color') { if (pop.hidden) self.openPop(e.detail === 0); else self.closePop(true); }
    });
    pop.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(pop.querySelectorAll('button')), i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); self.closePop(true); self.bC.focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    this.cwrap = cwrap;
    // Editor-Ereignisse
    ed.addEventListener('beforeinput', function (e) { self.onBefore(e); });
    ed.addEventListener('input', function () { if (!self.composing) self.fromDom(); });
    ed.addEventListener('compositionstart', function () { self.composing = true; });
    ed.addEventListener('compositionend', function () { self.composing = false; self.fromDom(); });
    ed.addEventListener('keydown', function (e) { self.onKey(e); });
    ed.addEventListener('paste', function (e) { e.preventDefault(); var d = (e.clipboardData || window.clipboardData); self.insert(d ? d.getData('text/plain') || d.getData('text') || '' : ''); });
    ed.addEventListener('drop', function (e) { e.preventDefault(); }); // nur Text über Einfügen (keine fremde Formatierung)
    ed.addEventListener('dragover', function (e) { e.preventDefault(); });
    ed.addEventListener('focus', function () { wrap.classList.add('rt-focus'); });
    ed.addEventListener('blur', function () { wrap.classList.remove('rt-focus'); });
    EDITORS.push(this);
  }
  var P = Editor.prototype;
  P.label = function () {
    var t = this.t, mod = IS_MAC ? '⌘' : (t('rtCtrl') + '+');
    this.bar.setAttribute('aria-label', t('rtBar'));
    [[this.bB, 'rtBold', 'B'], [this.bI, 'rtItalic', 'I'], [this.bU, 'rtUnderline', 'U']].forEach(function (x) { x[0].setAttribute('aria-label', t(x[1])); x[0].title = t(x[1]) + ' (' + mod + x[2] + ')'; x[0].setAttribute('aria-keyshortcuts', (IS_MAC ? 'Meta+' : 'Control+') + x[2]); });
    this.bC.setAttribute('aria-label', t('rtColor')); this.bC.title = t('rtColor'); this.pop.setAttribute('aria-label', t('rtColor'));
    Array.prototype.forEach.call(this.pop.querySelectorAll('[data-rtc]'), function (b) { var c = b.dataset.rtc, n = c ? t(CNAME[c]) : t('rtColorNone'); b.setAttribute('aria-label', n); b.title = n; });
  };
  /* Text (+ Format) setzen und darstellen. quiet: ohne input-Ereignis */
  P.load = function (text, fmt, quiet) {
    var f = clean(fmt, text);
    this.text = text; this.fm = charsFrom(text, f ? f.r : []); this.pending = null; this.undo = []; this.redo = [];
    this.paint(null); if (!quiet) this.emit(); else this.state();
  };
  P.fmt = function () { return make(this.text, runsFrom(this.text, this.fm)); };
  P.htmlModel = function () {
    var r = runsFrom(this.text, this.fm), out = '', pos = 0, t = this.text;
    r.forEach(function (x) { out += esc(t.slice(pos, x[0])) + '<span class="' + cls(x[2], x[3]) + '">' + esc(t.slice(x[0], x[1])) + '</span>'; pos = x[1]; });
    out += esc(t.slice(pos));
    if (t.slice(-1) === '\n') out += '<br data-rt-end="1">'; // letzte, leere Zeile sichtbar halten
    return out;
  };
  P.paint = function (sel) { this.ed.innerHTML = this.htmlModel(); if (sel) this.setSel(sel[0], sel[1]); };
  P.emit = function () {
    this.syncing = true; VDESC.set.call(this.ta, this.text); this.syncing = false;
    this.ta.dispatchEvent(new Event('input', { bubbles: true }));
    this.state();
  };
  /* DOM → Modell (nach Eingaben des Browsers: Tippen, Löschen, Autokorrektur, IME) */
  P.fromDom = function () {
    var old = this.text, txt = '', fm = [], ed = this.ed;
    (function walk(node, f, c) {
      for (var n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) { var d = n.data; for (var k = 0; k < d.length; k++) fm.push(f || c ? [f, c] : 0); txt += d; continue; }
        if (n.nodeType !== 1) continue;
        var tag = n.nodeName;
        if (tag === 'BR') { if (n.getAttribute('data-rt-end') && !n.nextSibling) continue; txt += '\n'; fm.push(0); continue; }
        var block = /^(DIV|P|LI|H[1-6])$/.test(tag);
        if (block && txt.length && txt.slice(-1) !== '\n') { txt += '\n'; fm.push(0); }
        var nf = f, nc = c, st = n.style || {};
        if (/^(B|STRONG)$/.test(tag) || n.classList.contains('rt-b') || st.fontWeight === 'bold' || parseInt(st.fontWeight, 10) >= 600) nf |= B;
        if (/^(I|EM)$/.test(tag) || n.classList.contains('rt-i') || st.fontStyle === 'italic') nf |= I;
        if (tag === 'U' || n.classList.contains('rt-u') || /underline/.test(st.textDecorationLine || st.textDecoration || '')) nf |= U;
        COLORS.forEach(function (k) { if (n.classList.contains('rt-c-' + k)) nc = k; });
        if (st.color) { var ck = colorKey(st.color); if (ck) nc = ck; }
        if (tag === 'FONT' && n.getAttribute('color')) { var fk = colorKey(n.getAttribute('color')); if (fk) nc = fk; }
        walk(n, nf, nc);
      }
    })(ed, 0, '');
    var sel = this.getSel();
    // Neu eingefügte Zeichen: vorgemerkte Formatierung (Knopf bei leerer Auswahl) anwenden
    if (this.pending && txt.length > old.length) {
      var p = 0; while (p < old.length && old[p] === txt[p]) p++;
      var s = 0; while (s < old.length - p && old[old.length - 1 - s] === txt[txt.length - 1 - s]) s++;
      for (var k = p; k < txt.length - s; k++) if (txt[k] !== '\n') fm[k] = this.pending[0] || this.pending[1] ? [this.pending[0], this.pending[1]] : 0;
      this.pending = null;
    }
    if (this.max && txt.length > this.max) { txt = txt.slice(0, this.max); fm = fm.slice(0, this.max); }
    if (txt !== old) this.snap('type');
    this.text = txt; this.fm = fm;
    if (ed.innerHTML !== this.htmlModel()) this.paint(sel ? [Math.min(sel[0], txt.length), Math.min(sel[1], txt.length)] : null); // nur bei fremdem Markup neu zeichnen
    this.emit();
  };
  /* Auswahl als Zeichenpositionen */
  P.posOf = function (node, off) {
    var ed = this.ed, pos = 0, found = -1;
    if (!ed.contains(node)) return -1;
    (function walk(n) {
      if (found >= 0) return;
      if (n === node && n.nodeType === 3) { found = pos + off; return; }
      if (n === node && n.nodeType === 1) { for (var i = 0; i < off && i < n.childNodes.length; i++) pos += lenOf(n.childNodes[i]); found = pos; return; }
      if (n.nodeType === 3) { pos += n.data.length; return; }
      if (n.nodeName === 'BR') { if (!(n.getAttribute('data-rt-end') && !n.nextSibling)) pos += 1; return; }
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
    })(ed);
    return found < 0 ? pos : found;
  };
  function lenOf(n) { if (n.nodeType === 3) return n.data.length; if (n.nodeName === 'BR') return n.getAttribute('data-rt-end') && !n.nextSibling ? 0 : 1; var s = 0; for (var c = n.firstChild; c; c = c.nextSibling) s += lenOf(c); return s; }
  P.getSel = function () {
    var s = window.getSelection(); if (!s || !s.rangeCount) return null;
    var r = s.getRangeAt(0); if (!this.ed.contains(r.startContainer)) return null;
    var a = this.posOf(r.startContainer, r.startOffset), b = this.posOf(r.endContainer, r.endOffset);
    return a <= b ? [a, b] : [b, a];
  };
  P.locate = function (pos) {
    var ed = this.ed, rest = pos, hit = null;
    (function walk(n) {
      for (var c = n.firstChild; c && !hit; c = c.nextSibling) {
        if (c.nodeType === 3) { if (rest <= c.data.length) { hit = [c, rest]; return; } rest -= c.data.length; }
        else if (c.nodeName === 'BR') { var idx = Array.prototype.indexOf.call(c.parentNode.childNodes, c); if (rest === 0) { hit = [c.parentNode, idx]; return; } if (!(c.getAttribute('data-rt-end') && !c.nextSibling)) rest -= 1; }
        else walk(c);
      }
    })(ed);
    return hit || [ed, ed.childNodes.length];
  };
  P.setSel = function (a, b) {
    try {
      var s = window.getSelection(), r = document.createRange(), x = this.locate(a), y = this.locate(b);
      r.setStart(x[0], x[1]); r.setEnd(y[0], y[1]); s.removeAllRanges(); s.addRange(r); this.sel = [a, b];
    } catch (e) { /* Auswahl ist nur Komfort */ }
  };
  /* Rückgängig/Wiederholen */
  P.snap = function (kind) {
    var now = Date.now();
    if (kind === 'type' && this.lastKind === 'type' && now - this.lastPush < 900) { this.lastPush = now; return; }
    this.undo.push({ t: this.text, r: runsFrom(this.text, this.fm), s: this.sel.slice() }); if (this.undo.length > 100) this.undo.shift();
    this.redo = []; this.lastPush = now; this.lastKind = kind;
  };
  P.restore = function (from, to) {
    var x = from.pop(); if (!x) return;
    to.push({ t: this.text, r: runsFrom(this.text, this.fm), s: this.sel.slice() });
    this.text = x.t; this.fm = charsFrom(x.t, x.r); this.pending = null; this.lastKind = '';
    this.paint(x.s); this.emit();
  };
  /* Text einfügen (Einfügen aus Zwischenablage, Zeilenumbruch) */
  P.insert = function (str) {
    str = String(str || '').replace(/\r\n?/g, '\n');
    var s = this.getSel() || this.sel, a = s[0], b = s[1];
    if (this.max) str = str.slice(0, Math.max(0, this.max - (this.text.length - (b - a))));
    if (!str && a === b) return;
    this.snap('ins');
    var base = this.pending ? (this.pending[0] || this.pending[1] ? [this.pending[0], this.pending[1]] : 0) : (a > 0 && this.text[a - 1] !== '\n' ? this.fm[a - 1] || 0 : 0);
    var add = []; for (var k = 0; k < str.length; k++) add.push(str[k] === '\n' ? 0 : base);
    this.text = this.text.slice(0, a) + str + this.text.slice(b);
    this.fm = this.fm.slice(0, a).concat(add, this.fm.slice(b));
    this.pending = null;
    this.paint([a + str.length, a + str.length]); this.emit();
  };
  P.onBefore = function (e) {
    var it = e.inputType || '';
    if (it === 'insertParagraph' || it === 'insertLineBreak') { e.preventDefault(); this.insert('\n'); return; }
    if (it === 'insertFromPaste' || it === 'insertFromDrop' || it === 'insertFromPasteAsQuotation') { e.preventDefault(); if (it !== 'insertFromDrop' && e.dataTransfer) this.insert(e.dataTransfer.getData('text/plain')); return; }
    if (it === 'formatBold') { e.preventDefault(); this.toggle(B); return; }
    if (it === 'formatItalic') { e.preventDefault(); this.toggle(I); return; }
    if (it === 'formatUnderline') { e.preventDefault(); this.toggle(U); return; }
    if (it.indexOf('format') === 0) { e.preventDefault(); return; } // übrige Browser-Formatierungen (Schrift, Grösse, Ausrichtung) nicht zulassen
    if (it === 'historyUndo') { e.preventDefault(); this.restore(this.undo, this.redo); return; }
    if (it === 'historyRedo') { e.preventDefault(); this.restore(this.redo, this.undo); return; }
    if (this.max && (it === 'insertText' || it === 'insertReplacementText' || it === 'insertCompositionText') && e.data) {
      var s = this.getSel() || this.sel; if (this.text.length - (s[1] - s[0]) + e.data.length > this.max && !this.composing) e.preventDefault();
    }
  };
  P.onKey = function (e) {
    var mod = IS_MAC ? e.metaKey : e.ctrlKey; if (!mod || e.altKey) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'b') { e.preventDefault(); this.toggle(B); }
    else if (k === 'i') { e.preventDefault(); this.toggle(I); }
    else if (k === 'u') { e.preventDefault(); this.toggle(U); }
    else if (k === 'z' && !e.shiftKey) { e.preventDefault(); this.restore(this.undo, this.redo); }
    else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); this.restore(this.redo, this.undo); }
  };
  P.curSel = function () { var s = document.activeElement === this.ed ? this.getSel() : null; return s || this.sel; };
  P.at = function (a) { return a > 0 && this.text[a - 1] !== '\n' ? this.fm[a - 1] || 0 : 0; };
  P.apply = function (fn) {
    var s = this.curSel(), a = Math.min(s[0], this.text.length), b = Math.min(s[1], this.text.length);
    if (a === b) { var cur = this.pending || (this.at(a) ? [this.at(a)[0], this.at(a)[1]] : [0, '']); this.pending = fn(cur.slice(), true); this.ed.focus(); this.setSel(a, b); this.state(); return; }
    this.snap('fmt');
    for (var k = a; k < b; k++) { if (this.text[k] === '\n') continue; var v = this.fm[k] ? [this.fm[k][0], this.fm[k][1]] : [0, '']; v = fn(v, false, a, b); this.fm[k] = v[0] || v[1] ? v : 0; }
    this.paint([a, b]); this.ed.focus(); this.setSel(a, b); this.emit();
  };
  P.toggle = function (flag) {
    var s = this.curSel(), a = s[0], b = s[1], all = true;
    if (a !== b) { for (var k = a; k < b; k++) { if (this.text[k] === '\n') continue; var f = this.fm[k] ? this.fm[k][0] : 0; if (!(f & flag)) { all = false; break; } } }
    this.apply(function (v, collapsed) { if (collapsed) { v[0] = v[0] ^ flag; return v; } v[0] = all ? v[0] & ~flag : v[0] | flag; return v; });
  };
  P.color = function (c) { this.apply(function (v) { v[1] = COLORS.indexOf(c) >= 0 ? c : ''; return v; }); };
  P.openPop = function (kb) {
    this.sel = this.curSel(); this.pop.hidden = false; this.bC.setAttribute('aria-expanded', 'true');
    var nb = this.pop.querySelector('.rt-none'), dot = nb && nb.firstChild; if (dot) { var m = getComputedStyle(dot).backgroundColor.match(/\d+/g) || [0, 0, 0], light = (+m[0] + +m[1] + +m[2]) > 382, n = this.t(light ? 'rtColorNoneDark' : 'rtColorNone'); nb.setAttribute('aria-label', n); nb.title = n; } // Standardfarbe heisst im Dunkelmodus «Weiss»
    this.pop.style.left = ''; var r = this.pop.getBoundingClientRect(), vw = document.documentElement.clientWidth, over = r.right - (vw - 8); if (over > 0) this.pop.style.left = Math.round(-Math.min(over, r.left - 8)) + 'px'; // im Bildschirm halten (schmale Handys)
    var cur = this.pop.querySelector('[aria-pressed="true"]') || this.pop.querySelector('button'); if (kb && cur) cur.focus(); };
  P.closePop = function (back) { if (this.pop.hidden) return; this.pop.hidden = true; this.bC.setAttribute('aria-expanded', 'false'); if (back) { this.ed.focus(); this.setSel(this.sel[0], this.sel[1]); } };
  /* Zustand der Knöpfe (aria-pressed) aus der Auswahl */
  P.state = function () {
    var s = this.sel || [0, 0], a = s[0], b = s[1], f = 0, c = null, first = true;
    if (a === b) { var v = this.pending || this.at(a); f = v ? v[0] : 0; c = v ? v[1] : ''; }
    else for (var k = a; k < b && k < this.text.length; k++) { if (this.text[k] === '\n') continue; var w = this.fm[k] || [0, '']; if (first) { f = w[0]; c = w[1]; first = false; } else { f &= w[0]; if (c !== w[1]) c = null; } }
    this.bB.setAttribute('aria-pressed', String(!!(f & B))); this.bI.setAttribute('aria-pressed', String(!!(f & I))); this.bU.setAttribute('aria-pressed', String(!!(f & U)));
    var sw = this.bC.querySelector('.rt-sw'); sw.className = 'rt-sw' + (c ? ' rt-bg-' + c : '');
    Array.prototype.forEach.call(this.pop.querySelectorAll('[data-rtc]'), function (x) { x.setAttribute('aria-pressed', String(c !== null && x.dataset.rtc === (c || ''))); });
  };

  /* Gemeinsame Dokument-Ereignisse (einmal registriert, gelten für alle Editoren) */
  document.addEventListener('selectionchange', function () {
    var a = document.activeElement; if (!a || !a.classList || !a.classList.contains('rt-ed')) return;
    EDITORS.forEach(function (e) { if (e.ed === a) { e.sel = e.getSel() || e.sel; e.state(); } });
  });
  document.addEventListener('pointerdown', function (ev) {
    EDITORS = EDITORS.filter(function (e) { return document.contains(e.ed); });
    EDITORS.forEach(function (e) { if (!e.pop.hidden && !e.cwrap.contains(ev.target)) e.closePop(false); });
  });
  function enhance(ta, opts) {
    if (!ta || ta._rt || !window.getSelection) return ta && ta._rt || null;
    try { ta._rt = new Editor(ta, opts || {}); } catch (e) { ta._rt = null; } // ohne Editor bleibt das Textfeld wie bisher nutzbar
    return ta._rt;
  }
  window.TSU_RT = {
    COLORS: COLORS, hash: hash, clean: clean, pack: pack, render: render, html: html, enhance: enhance,
    /** aktuelles Format eines (erweiterten) Textfelds, bezogen auf textarea.value */
    get: function (ta) { return ta && ta._rt ? ta._rt.fmt() : null; },
    /** Text und Format in ein (erweitertes) Textfeld laden; ohne Editor nur den Text */
    set: function (ta, text, fmt) { if (!ta) return; text = typeof text === 'string' ? text : ''; if (ta._rt) { ta._rt.syncing = true; VDESC.set.call(ta, text); ta._rt.syncing = false; ta._rt.load(text, fmt, true); } else ta.value = text; },
    relabel: function () { EDITORS = EDITORS.filter(function (e) { return document.contains(e.ed); }); EDITORS.forEach(function (e) { e.label(); }); }
  };
})();
