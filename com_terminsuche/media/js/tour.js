/**
 * terminsuche – Einführung im Dashboard («Spotlight-Tour», seit 2.114.0).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Zeigt einige Schritte nacheinander: Die Seite wird abgedunkelt, das echte Element bleibt hell und bekommt einen Ring,
 * daneben steht eine Sprechblase (Dialog) mit Text und «Zurück / Weiter / Überspringen».
 * Die Seite (survey.js) liefert Schritte und Texte; dieses Skript kennt keine Inhalte und speichert nichts.
 *
 * Bedienung: Weiter/Zurück, «Überspringen», ✕, Esc, Klick neben die Einführung beenden sie jederzeit.
 * Tastatur: Fokus bleibt in der Sprechblase (Tab-Falle), Pfeil links/rechts blättern, Esc beendet; danach kehrt der Fokus zurück.
 * Bewegung: nur Einblenden (opacity); keine Bewegung bei «Bewegung reduzieren».
 * BROWSER-KOMPATIBILITAET: nur position:fixed, getBoundingClientRect, box-shadow – kein transform an Klickzielen, keine Filter,
 * kein backdrop-filter, kein <dialog>-Zwang (Firefox/Safari gleichrangig). Ohne dieses Skript (Cache) gibt es einfach keine Einführung.
 */
(function () {
  'use strict';
  if (window.TSU_TOUR) return;
  var T = null; // laufende Einführung

  function reduce() { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function fill(s, v) { Object.keys(v || {}).forEach(function (k) { s = String(s).split('{' + k + '}').join(String(v[k])); }); return s; }
  function targets(step) { var x = typeof step.el === 'function' ? step.el() : step.el; return (Array.isArray(x) ? x : [x]).filter(function (n) { return n && n.getClientRects && n.getClientRects().length; }); }
  function rectOf(list) {
    var r = null;
    list.forEach(function (n) { var b = n.getBoundingClientRect(); if (!b.width && !b.height) return; r = r ? { top: Math.min(r.top, b.top), left: Math.min(r.left, b.left), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) } : { top: b.top, left: b.left, right: b.right, bottom: b.bottom }; });
    return r;
  }

  function build() {
    var ov = el('div', 'tour-ov'); ov.setAttribute('aria-hidden', 'true');
    var hole = el('div', 'tour-hole'); hole.setAttribute('aria-hidden', 'true');
    var pop = el('div', 'tour-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.tabIndex = -1;
    pop.id = 'tourPop'; pop.setAttribute('aria-labelledby', 'tourH'); pop.setAttribute('aria-describedby', 'tourP');
    var arrow = el('span', 'tour-arrow'); arrow.setAttribute('aria-hidden', 'true');
    var x = el('button', 'tour-x'); x.type = 'button'; x.setAttribute('aria-label', T.L.close); x.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    var stp = el('p', 'tour-step'); stp.id = 'tourS';
    /* Seit 2.116.0: optionales Abzeichen (z. B. «Beispiel») neben «Schritt n von m» – Text statt nur Farbe, für Screenreader Teil des Dialognamens */
    var meta = el('div', 'tour-meta'), badge = el('span', 'tour-badge'); badge.id = 'tourB'; badge.hidden = !T.badge;
    if (T.badge) { badge.textContent = T.badge; pop.setAttribute('aria-labelledby', 'tourB tourH'); }
    meta.append(stp, badge);
    var h = el('h2', 'tour-h'); h.id = 'tourH';
    var p = el('p', 'tour-p'); p.id = 'tourP';
    var live = el('p', 'tour-sr'); live.setAttribute('aria-live', 'polite'); // Schrittwechsel für Screenreader (Fokus bleibt auf «Weiter»)
    var foot = el('div', 'tour-foot'), dots = el('div', 'tour-dots'), btns = el('div', 'tour-btns');
    dots.setAttribute('aria-hidden', 'true');
    var skip = el('button', 'tour-skip', T.L.skip); skip.type = 'button';
    var back = el('button', 'btn btn-sm btn-ghost tour-back', T.L.back); back.type = 'button';
    var next = el('button', 'btn btn-sm btn-accent tour-next', T.L.next); next.type = 'button';
    btns.append(skip, back, next); foot.append(dots, btns);
    pop.append(arrow, x, meta, h, p, foot, live);
    x.addEventListener('click', function () { end('skip'); });
    skip.addEventListener('click', function () { end('skip'); });
    back.addEventListener('click', function () { go(T.i - 1); });
    next.addEventListener('click', function () { if (T.i >= T.steps.length - 1) end('done'); else go(T.i + 1); });
    // Klick neben die Einführung beendet sie; Klicks auf das hervorgehobene Element werden nur abgefangen (keine Navigation mitten in der Einführung)
    ov.addEventListener('click', function (e) { var r = T.r; if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return; end('skip'); });
    ov.addEventListener('mousedown', function (e) { e.preventDefault(); }); // Klick auf die Abdunkelung nimmt der Sprechblase den Fokus nicht weg (Tastatur bleibt bedienbar)
    document.body.append(ov, hole, pop);
    T.n = { ov: ov, hole: hole, pop: pop, arrow: arrow, stp: stp, h: h, p: p, live: live, dots: dots, back: back, next: next, skip: skip, x: x };
  }

  function onKey(e) {
    if (!T) return;
    if (e.key === 'Escape') { e.preventDefault(); end('skip'); return; }
    var tag = e.target && e.target.tagName;
    if (e.key === 'ArrowRight' && tag !== 'INPUT') { e.preventDefault(); if (T.i < T.steps.length - 1) go(T.i + 1); return; }
    if (e.key === 'ArrowLeft' && tag !== 'INPUT') { e.preventDefault(); if (T.i > 0) go(T.i - 1); return; }
    if (e.key === 'Tab') { // Fokus-Falle: nur die Bedienelemente der Sprechblase
      var f = [T.n.x, T.n.skip, T.n.back, T.n.next].filter(function (b) { return !b.hidden && !b.disabled; });
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    }
  }
  function docKey(e) { if (T) onKey(e); } // alle Tasten über das Dokument (Fokus kann z. B. nach einem Klick auf <body> liegen)
  function docFocus(e) { if (T && T.n && !T.n.pop.contains(e.target)) { try { T.n.next.focus(); } catch (x) { /* ignorieren */ } } } // Fokus darf die Einführung nicht verlassen

  function go(i) {
    if (!T) return;
    // Schritte ohne sichtbares Ziel überspringen (z. B. Bereich auf diesem Konto nicht vorhanden)
    var dir = i >= T.i ? 1 : -1;
    while (i >= 0 && i < T.steps.length) {
      var s0 = T.steps[i];
      if (s0.before) { try { s0.before(); } catch (e) { /* ignorieren */ } }
      if (targets(s0).length) break;
      i += dir;
    }
    if (i < 0 || i >= T.steps.length) { end(i < 0 ? 'skip' : 'done'); return; }
    T.i = i; var s = T.steps[i], n = T.n, last = i === T.steps.length - 1;
    n.stp.textContent = fill(T.L.step, { n: i + 1, m: T.steps.length });
    n.h.textContent = s.title; n.p.textContent = s.text;
    n.back.hidden = i === 0;
    n.next.textContent = last ? T.L.done : T.L.next;
    n.dots.textContent = ''; T.steps.forEach(function (x, k) { n.dots.appendChild(el('i', k === i ? 'on' : '')); });
    n.live.textContent = '';
    var list = targets(s);
    try { list[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); } catch (e) { list[0].scrollIntoView(); }
    // Während des sanften Scrollens laufend nachführen, danach über scroll/resize.
    /* Seit 2.116.0: so lange nachführen, bis das Scrollen steht (mind. 300 ms, höchstens 2.5 s; lange Wege dauern länger als die früheren 700 ms),
       dann fit(): Passt die Sprechblase weder über noch unter das Ziel, wird das Ziel so verschoben, dass sie Platz hat (niedrige Fenster, Handy quer).
       BROWSER-KOMPATIBILITAET: ohne «scrollend» (Safari) – Stillstand wird über die Bildlaufposition erkannt. */
    var t0 = Date.now(), lastY = NaN, still = t0;
    (function follow() {
      if (!T || T.i !== i) return;
      place();
      var y = window.pageYOffset, now = Date.now();
      if (y !== lastY) { lastY = y; still = now; }
      if (now - t0 < 300 || (now - still < 150 && now - t0 < 2500)) requestAnimationFrame(follow); else fit();
    })();
    if (T.started) { setTimeout(function () { if (T && T.i === i) n.live.textContent = (T.badge ? T.badge + '. ' : '') + n.stp.textContent + '. ' + s.title + '. ' + s.text; }, 60); }
    T.started = true; n.next.focus(); // Fokus auf «Weiter»: Enter blättert; beim Betreten liest der Screenreader Titel und Text des Dialogs (aria-labelledby/-describedby)
  }

  function place() {
    if (!T) return;
    var n = T.n, s = T.steps[T.i], r = rectOf(targets(s));
    if (!r) return;
    var pad = 6, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var hr = { top: r.top - pad, left: r.left - pad, right: r.right + pad, bottom: r.bottom + pad };
    T.r = hr;
    n.hole.style.top = hr.top + 'px'; n.hole.style.left = hr.left + 'px';
    n.hole.style.width = (hr.right - hr.left) + 'px'; n.hole.style.height = (hr.bottom - hr.top) + 'px';
    var pw = Math.min(360, vw - 24); n.pop.style.width = pw + 'px';
    var ph = n.pop.offsetHeight, gap = 14, top, below = true;
    var mode = 'below';
    if (hr.bottom + gap + ph <= vh - 12) top = hr.bottom + gap;
    else if (hr.top - gap - ph >= 12) { top = hr.top - gap - ph; below = false; mode = 'above'; }
    else { top = Math.max(12, vh - ph - 12); mode = 'none'; } // kein Platz: unten am Rand (überdeckt notfalls einen Teil; fit() schafft wenn möglich Platz)
    var cx = (hr.left + hr.right) / 2, left = Math.min(Math.max(12, hr.left), vw - pw - 12);
    n.pop.style.top = top + 'px'; n.pop.style.left = left + 'px';
    n.pop.classList.toggle('tour-above', !below);
    n.arrow.style.left = Math.min(Math.max(18, cx - left - 8), pw - 34) + 'px';
    return { mode: mode, top: hr.top, h: hr.bottom - hr.top, ph: ph, vh: vh, gap: gap };
  }
  /** Seit 2.116.0: Ziel und Sprechblase passen zusammen ins Fenster, aber nicht in der zentrierten Lage → einmal sofort (ohne Animation) so scrollen,
      dass die Sprechblase unter (bzw., wenn die Seite unten zu Ende ist, über) das Ziel passt. Höhere Ziele bleiben wie bisher (Sprechblase unten am Rand). */
  function fit() {
    var g = place(); if (!g || g.mode !== 'none' || g.h + g.gap + g.ph + 24 > g.vh) return;
    var want = Math.max(12, Math.round((g.vh - (g.h + g.gap + g.ph)) / 2)), de = document.documentElement, sb = de.style.scrollBehavior;
    de.style.scrollBehavior = 'auto'; // falls ein Website-Template «scroll-behavior:smooth» setzt: hier sofort springen, sonst misst place() die alte Lage
    try {
      window.scrollBy(0, g.top - want);
      g = place();
      if (g && g.mode === 'none') { window.scrollBy(0, g.top - (want + g.ph + g.gap)); place(); }
    } catch (e) { /* ignorieren */ }
    de.style.scrollBehavior = sb;
  }
  var raf = 0;
  function onMove() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; place(); }); }

  function end(reason) {
    if (!T) return;
    var t = T; T = null;
    window.removeEventListener('scroll', onMove, true); window.removeEventListener('resize', onMove);
    document.removeEventListener('keydown', docKey, true); document.removeEventListener('focusin', docFocus, true);
    ['ov', 'hole', 'pop'].forEach(function (k) { if (t.n[k] && t.n[k].parentNode) t.n[k].parentNode.removeChild(t.n[k]); });
    document.documentElement.classList.remove('tour-on');
    try { if (t.onEnd) t.onEnd(reason); } catch (e) { /* ignorieren */ }
    var f = t.returnFocus && typeof t.returnFocus === 'function' ? t.returnFocus() : t.returnFocus;
    try { if (f && f.focus) f.focus(); } catch (e) { /* ignorieren */ }
  }

  /**
   * start({ steps: [{ el: Element|Element[]|() => …, title, text, before?() }], labels: { step, next, back, skip, done, close }, onEnd(reason), returnFocus, badge? })
   * badge (seit 2.116.0): kurzer Text als Abzeichen in der Sprechblase, z. B. «Beispiel» bei Einführungen mit Beispielinhalten
   * reason: 'done' (letzter Schritt «Fertig») | 'skip' (Überspringen, ✕, Esc, Klick daneben) | 'stop' (von aussen beendet, z. B. Abmelden)
   */
  function start(o) {
    if (T) end('stop');
    if (!o || !o.steps || !o.steps.length) return false;
    /* Seit 2.115.2: Schritte mit optional:true nur, wenn ihr Ziel jetzt sichtbar ist – so stimmt «Schritt n von m» (vorher wurde nur beim Blättern übersprungen). */
    o.steps = o.steps.filter(function (s) { return !s.optional || targets(s).length; });
    if (!o.steps.length) return false;
    T = { steps: o.steps, L: o.labels, onEnd: o.onEnd, returnFocus: o.returnFocus || document.activeElement, badge: typeof o.badge === 'string' ? o.badge : '', i: 0, started: false, n: null, r: null };
    build();
    document.documentElement.classList.add('tour-on');
    if (!reduce()) { T.n.pop.classList.add('tour-in'); T.n.hole.classList.add('tour-in'); }
    window.addEventListener('scroll', onMove, true); window.addEventListener('resize', onMove);
    document.addEventListener('keydown', docKey, true); document.addEventListener('focusin', docFocus, true);
    go(0);
    return !!T;
  }
  /* Seit 2.115.0: Übergabe einer Einführung an die nächste Seite (z. B. «Mein Konto» → Terminsuche-Editor → Auswertung).
     Nur im sessionStorage dieses Tabs, nur Art/Teil/ID (keine Schlüssel, keine Links), 10 Minuten gültig, wird beim Lesen gelöscht.
     BACKWARD COMPATIBILITY: ohne sessionStorage (privater Modus, gesperrt) gibt es einfach keine Fortsetzung. */
  var HK = 'tsu_tour';
  var handoff = {
    set: function (o) { try { sessionStorage.setItem(HK, JSON.stringify({ t: String(o.t || ''), p: String(o.p || ''), id: typeof o.id === 'string' && /^[A-Za-z0-9_-]{16,32}$/.test(o.id) ? o.id : '', at: Date.now() })); } catch (e) { /* ignorieren */ } },
    take: function (t, p) {
      try {
        var o = JSON.parse(sessionStorage.getItem(HK) || 'null');
        if (!o || o.t !== t || (p && o.p !== p)) return null;
        sessionStorage.removeItem(HK);
        return Date.now() - (+o.at || 0) < 600000 ? o : null;
      } catch (e) { return null; }
    },
    clear: function () { try { sessionStorage.removeItem(HK); } catch (e) { /* ignorieren */ } }
  };
  window.TSU_TOUR = { start: start, stop: function () { end('stop'); }, active: function () { return !!T; }, handoff: handoff };
})();
