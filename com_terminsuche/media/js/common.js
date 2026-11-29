/**
 * terminsuche – gemeinsame Effekte für alle Seiten (seit 2.5.0).
 *
 * Eine Implementierung für Terminsuche, Umfragen, Konto und – über das Systemplugin –
 * die übrigen Seiten der Website (z. B. die Startseite). Enthält:
 *   1. Dezente Hintergrundpartikel mit Scroll-Parallax (bisher nur in termin.js)
 *   2. Einblenden beim Scrollen für Elemente mit der Klasse «reveal»
 *   3. Karten-Animation beim Scrollen auf Touch-/schmalen Geräten
 *      (setzt --mobile-progress und .mobile-icon-active, wie bisher in termin.js)
 *   4. Aktiviert :active-Zustände auf iOS (Tipp-Feedback)
 *
 * Reine Darstellung: keine Daten, keine Netzwerkzugriffe, keine Cookies.
 * «prefers-reduced-motion: reduce» schaltet Partikel und Bewegungen ab (Karten: nur Farbwechsel).
 * Seit 2.67.11: BROWSER-KOMPATIBILITAET der Animationen (Safari/iOS, Firefox, Chromium, Handy/Tablet, 120-Hz-Geräte).
 * Mehrfaches Einbinden ist harmlos (Wächter window.TSU_FX).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
(function () {
  'use strict';
  if (window.TSU_FX) return;
  window.TSU_FX = true;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('tsu-fx');

  /* iOS Safari zeigt :active nur, wenn ein Touch-Listener existiert */
  document.addEventListener('touchstart', function () {}, { passive: true });

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  /* 1. Hintergrundpartikel ------------------------------------------------
     Seit 2.67.11 (BROWSER-KOMPATIBILITAET): Bewegung zeitbasiert (gleich schnell auf 60-/90-/120-Hz-Bildschirmen),
     Grössenänderung ohne Neustart der Punkte (mobile Adressleiste löst beim Scrollen ständig «resize» aus),
     kein doppelter Animationsstart nach Tab-Wechsel. */
  function initParticles() {
    if (reduce) return;
    var canvas = document.getElementById('particleCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'particleCanvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(canvas, document.body.firstChild);
    }
    var ctx = canvas.getContext && canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    var particles = [], w = 0, h = 0, dpr = 1, scrollY = window.pageYOffset || 0, lastScroll = scrollY, scrollVelocity = 0, raf = 0, lastT = 0, resizing = false;
    /* BROWSER-KOMPATIBILITAET (seit 2.84.0): Firefox zeichnet das Vollbild-Canvas auf dem Hauptthread; dort höchstens 30 Bilder/s und weniger Punkte
       (Aussehen praktisch gleich, deutlich weniger Last, schont auch Akku/Lüfter). Andere Browser unverändert. */
    var FF = /firefox|fxios/i.test(navigator.userAgent || ''), lastDraw = 0;
    var tones = ['111,92,255', '142,124,255', '255,122,89', '37,194,160'];
    var rand = function (a, b) { return a + Math.random() * (b - a); };
    function make(i) {
      return { x: rand(0, w), y: rand(0, h), r: rand(1.1, 3.2), vx: rand(-.055, .055), vy: rand(-.12, -.035),
        a: rand(.18, .55), phase: rand(0, Math.PI * 2), depth: rand(.25, 1), tone: tones[i % tones.length] };
    }
    function resize() {
      var nw = window.innerWidth || document.documentElement.clientWidth, nh = window.innerHeight || document.documentElement.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nw !== w || nh !== h || !canvas.width) {
        w = nw; h = nh;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      var count = Math.max(24, Math.min(FF ? 40 : 70, Math.round((w * h) / 24000)));
      // Vorhandene Punkte bleiben erhalten; nur die Anzahl wird angepasst.
      while (particles.length > count) particles.pop();
      while (particles.length < count) particles.push(make(particles.length));
    }
    function onResize() {
      if (resizing) return; resizing = true;
      requestAnimationFrame(function () { resizing = false; resize(); });
    }
    function onScroll() {
      var now = window.pageYOffset || 0; scrollVelocity += (now - lastScroll) * .035; lastScroll = now; scrollY = now;
    }
    function draw(time) {
      time = time || Date.now();
      if (FF && lastDraw && time - lastDraw < 30) { raf = requestAnimationFrame(draw); return; }
      lastDraw = time;
      var dt = lastT ? Math.min(50, Math.max(0, time - lastT)) : 16.7, k = dt / 16.7;
      lastT = time;
      ctx.clearRect(0, 0, w, h); scrollVelocity *= Math.pow(.91, k);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += (p.vx + Math.sin(time * .00022 + p.phase) * .035) * k;
        p.y += (p.vy - scrollVelocity * p.depth * .025) * k;
        if (p.y < -12) p.y = h + 12; if (p.y > h + 12) p.y = -12; if (p.x < -12) p.x = w + 12; if (p.x > w + 12) p.x = -12;
        var drift = Math.sin(time * .0005 + p.phase) * 5;
        var py = p.y + drift - (scrollY * .018 * p.depth % 24);
        ctx.beginPath(); ctx.arc(p.x, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.tone + ',' + p.a + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    resize();
    addEventListener('resize', onResize, { passive: true });
    addEventListener('orientationchange', onResize, { passive: true });
    addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { lastT = 0; raf = requestAnimationFrame(draw); }
    });
    // Zurück-Navigation aus dem Seiten-Cache (Safari/Firefox): Animation sicher wieder starten
    addEventListener('pageshow', function (e) { if (e.persisted && !raf && !document.hidden) { lastT = 0; raf = requestAnimationFrame(draw); } });
  }

  /* 2. Einblenden beim Scrollen -----------------------------------------
     Seit 2.67.11: Schwelle 0 (sobald ein Pixel sichtbar ist) statt 10 % Sichtbarkeit – sehr hohe Elemente (grösser als das Zehnfache
     des Bildschirms) blieben sonst unsichtbar. Fällt der Observer aus, bleibt alles sichtbar. */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    var io = null;
    if ('IntersectionObserver' in window && !reduce) {
      try {
        io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { threshold: 0 });
      } catch (err) { io = null; }
    }
    for (var j = 0; j < els.length; j++) { if (io) io.observe(els[j]); else els[j].classList.add('in'); }
  }

  /* 3. Karten-Animation beim Scrollen (Touch / schmale Bildschirme) -------
     Seit 2.67.11: zeitbasiertes Nachlaufen (gleich auf 60-/120-Hz), Touch-Erkennung bei jedem Durchlauf (Maus an Tablet),
     zusätzliche Auslöser (load, pageshow, Drehen, Schriften geladen), und bei «Bewegung reduzieren» nur Farbwechsel
     (Rahmen, Symbol) ohne jede Verschiebung – CSS neutralisiert dort alle Transformationen. */
  function initScrollCards() {
    var cards = [].slice.call(document.querySelectorAll('.feature-card,.ts-card,.steps > div'));
    if (!cards.length) return;
    var states = cards.map(function () { return { current: 0, target: 0 }; });
    var running = false, lastTs = 0;
    var mqTouch = window.matchMedia ? matchMedia('(hover: none), (pointer: coarse)') : null;
    function active() { return (window.innerWidth || 0) <= 820 || !!(mqTouch && mqTouch.matches); }
    function paint(i) {
      var v = Math.max(0, Math.min(1, states[i].current));
      cards[i].style.setProperty('--mobile-progress', v.toFixed(4));
      cards[i].classList.toggle('mobile-icon-active', v > .72);
      // Balken oben (2.67.12): füllt sich, sobald die Karte im Bild ist, und leert sich wieder, wenn sie weit draussen ist (Hysterese gegen Flackern)
      var t = states[i].target, on = cards[i].classList.contains('bar-on');
      if (!on && t > .2) cards[i].classList.add('bar-on'); else if (on && t < .08) cards[i].classList.remove('bar-on');
    }
    function updateTargets() {
      if (!active()) {
        cards.forEach(function (card, i) {
          states[i].target = 0; states[i].current = 0;
          card.style.removeProperty('--mobile-progress'); card.classList.remove('mobile-icon-active'); card.classList.remove('bar-on');
        });
        return;
      }
      var vh = window.innerHeight || document.documentElement.clientHeight, focus = vh * .53, range = vh * .48;
      cards.forEach(function (card, i) {
        var r = card.getBoundingClientRect();
        if (!r.height) { states[i].target = 0; return; }   // ausgeblendete Ansicht
        var p = 1 - Math.min(1, Math.abs(r.top + r.height / 2 - focus) / range);
        states[i].target = p * p * (3 - 2 * p);
      });
      if (reduce) {                                         // keine Bewegung: Farbwechsel direkt, ohne Nachlaufen
        cards.forEach(function (card, i) { states[i].current = states[i].target; paint(i); });
        return;
      }
      if (!running) { running = true; lastTs = 0; requestAnimationFrame(tick); }
    }
    function tick(ts) {
      ts = ts || Date.now();
      var dt = lastTs ? Math.min(100, Math.max(0, ts - lastTs)) : 16.7, f = 1 - Math.pow(1 - .075, dt / 16.7), moving = false;
      lastTs = ts;
      cards.forEach(function (card, i) {
        var st = states[i];
        st.current += (st.target - st.current) * f;
        if (Math.abs(st.target - st.current) > .002) moving = true;
        paint(i);
      });
      if (moving) requestAnimationFrame(tick); else { running = false; lastTs = 0; }
    }
    var scheduled = false;
    function schedule() {
      if (scheduled) return; scheduled = true;
      requestAnimationFrame(function () { scheduled = false; updateTargets(); });
    }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });
    addEventListener('orientationchange', schedule, { passive: true });
    addEventListener('load', schedule);
    addEventListener('pageshow', schedule);
    if (mqTouch) { if (mqTouch.addEventListener) mqTouch.addEventListener('change', schedule); else if (mqTouch.addListener) mqTouch.addListener(schedule); }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(schedule);
    // Ansichtswechsel innerhalb der App (hidden → sichtbar) ebenfalls erfassen
    document.addEventListener('click', function () { setTimeout(schedule, 60); }, { passive: true });
    updateTargets();
    setTimeout(schedule, 350);   // Layout nach Bildern/Schriften und Scroll-Wiederherstellung
  }

  ready(function () { initParticles(); initReveal(); initScrollCards(); });
})();

/* ------------------------------------------------------------------
 * Sprachmenü (seit 2.23.0): Dropdown öffnen/schliessen, Tastatur, Anzeige der gewählten Sprache.
 * Auf Website-Seiten sind die Einträge normale Links; in den Werkzeugen schaltet das jeweilige
 * Skript ohne Neuladen um und ruft window.tsuLangMark(<sprache>) auf.
 * ------------------------------------------------------------------ */
(function () {
  'use strict';
  function init() {
    var box = document.getElementById('tsLang');
    if (!box || box.dataset.ready === '1') return;
    box.dataset.ready = '1';
    var btn = box.querySelector('.ts-lang-btn'), menu = box.querySelector('.ts-lang-menu');
    if (!btn || !menu) return;
    function items() { return Array.prototype.slice.call(menu.querySelectorAll('a')); }
    function open(o, focus) {
      menu.hidden = !o;
      btn.setAttribute('aria-expanded', String(o));
      if (o && focus !== false) { var cur = menu.querySelector('[aria-current]') || items()[0]; if (cur) cur.focus(); }
    }
    /* 2.52.1: Bei Mausklick den Fokus nicht in das Menü ziehen (nur per Tastatur, detail===0). */
    btn.addEventListener('click', function (e) { e.stopPropagation(); open(menu.hidden, e.detail === 0); });
    /* 2.52.1: Auf Website-Seiten Zielseite beim Überfahren vorladen, damit der Wechsel sofort erfolgt. */
    var pre = {};
    menu.addEventListener('pointerover', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || pre[a.href] || a.dataset.lang === undefined || box.dataset.cur === a.dataset.lang) return;
      if (/^\/?(termin|umfrage|survey)/.test(location.pathname.replace(/^\/(de|ch|fr|it|en)/, ''))) return;
      pre[a.href] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l);
    }, { passive: true });
    menu.addEventListener('click', function () { open(false, false); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) open(false, false); });
    box.addEventListener('keydown', function (e) {
      var k = e.key, list = items(), i = list.indexOf(document.activeElement);
      if (k === 'Escape' && !menu.hidden) { open(false, false); btn.focus(); }
      else if (k === 'ArrowDown') { e.preventDefault(); if (menu.hidden) open(true); else (list[i + 1] || list[0]).focus(); }
      else if (k === 'ArrowUp' && !menu.hidden) { e.preventDefault(); (list[i - 1] || list[list.length - 1]).focus(); }
      else if (k === 'Home' && !menu.hidden) { e.preventDefault(); list[0].focus(); }
      else if (k === 'End' && !menu.hidden) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (k === 'Tab' && !menu.hidden) open(false, false);
    });
  }
  window.tsuLangMark = function (lang) {
    var box = document.getElementById('tsLang');
    if (!box) return;
    box.dataset.cur = lang;
    Array.prototype.forEach.call(box.querySelectorAll('a[data-lang]'), function (a) {
      if (a.dataset.lang === lang) {
        a.setAttribute('aria-current', 'true');
        var c = box.querySelector('.ts-lang-cur'), b = a.querySelector('b');
        if (c && b) c.textContent = b.textContent;
      } else a.removeAttribute('aria-current');
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Seit 2.48.0: Schweber-Schild mit 3D-Neigung (Platzhalter [data-tsh]). Reine Darstellung, keine Daten, keine Netzwerkzugriffe. */
(function () {
  'use strict';
  if (window.TSU_SHIELD) return;
  window.TSU_SHIELD = true;
  var n = 0;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function build(el) {
    if (el.getAttribute('data-ready')) return;
    el.setAttribute('data-ready', '1'); el.setAttribute('aria-hidden', 'true');
    var id = 'tshG' + (++n);
    var kind = el.getAttribute('data-tsh') || 'shield';
    if (kind === 'vertrag') {
      /* Seit 2.124.0: Vertrag mit Unterschrift und Siegel (AGB). Unterschrift zeichnet sich (stroke-dashoffset), Siegel «stempelt». Reine Darstellung. */
      el.innerHTML = '<div class="tsh-float"><div class="tsh-tilt"><span class="tsh-glow"></span><span class="tsh-ring r1"></span><span class="tsh-ring r2"></span><span class="tsh-ring r3"></span>' +
        '<svg class="tsh-doc" viewBox="0 0 64 72" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C8CFF"/><stop offset="1" stop-color="#4A33D6"/></linearGradient></defs><path d="M17 5h23l12 12v42a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z" transform="translate(4 -2)" fill="#fff" fill-opacity=".16"/><path d="M14 8h25l13 13v40a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="url(#' + id + ')"/><path d="M14 8h25l13 13v6C40 24 22 19 9 26V13a5 5 0 0 1 5-5z" fill="#fff" opacity=".12"/><path d="M39 8v9a4 4 0 0 0 4 4h9z" fill="#fff" fill-opacity=".38"/><path d="M14 8h25l13 13v40a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round"/><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.6"><path d="M16 24h15" stroke-opacity=".95"/><path d="M16 31h27" stroke-opacity=".7"/><path d="M16 38h22" stroke-opacity=".7"/></g><path d="M15.500 57.500h21" stroke="#fff" stroke-opacity=".38" stroke-width="1.3" stroke-linecap="round"/><path class="tsh-sig" pathLength="1" d="M16 53c2.200-4.800 4.200-6.200 5.200-3.400s-.800 5.800 1.800 3.900 2.600-6.600 5.100-4.800.900 4.600 3.300 3.700 2.700-2.700 4.400-2.700" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><g class="tsh-seal"><circle cx="47.500" cy="54" r="10.500" fill="#fff"/><circle cx="47.500" cy="54" r="7.800" fill="none" stroke="#7B66FF" stroke-width="1.3" stroke-dasharray="1.500 1.300"/><path d="M43.400 54.200l2.900 2.900 5.300-5.900" fill="none" stroke="#5B43E8" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></g></svg></div></div>';
    } else
    if (kind === 'berg') {
      /* Seit 2.49.0: Berg mit wehender Schweizer Fahne (Impressum). Fahne = 26 schmale Vektorstreifen, die fliessend auf und ab schwingen. */
      var N = 26, X0 = 27, W = 13, w = W / N, reds = '', whites = '', bars = [[32.3, 6.9, 34.7, 14.1], [29.9, 9.3, 37.1, 11.7]];
      for (var i = 0; i < N; i++) {
        var x0 = X0 + i * w - (i ? .15 : 0), x1 = X0 + (i + 1) * w + (i < N - 1 ? .15 : 0), a = (Math.pow(i / (N - 1), 1.1) * 1.15).toFixed(3);
        reds += '<g class="tsh-fs" style="--a:' + a + ';--i:' + i + '"><rect x="' + x0.toFixed(3) + '" y="4" width="' + (x1 - x0).toFixed(3) + '" height="13" fill="#E5322D"/></g>';
        var wg = '';
        bars.forEach(function (b) { var lo = Math.max(b[0], x0), hi = Math.min(b[2], x1); if (hi > lo) wg += '<rect x="' + lo.toFixed(3) + '" y="' + b[1] + '" width="' + (hi - lo).toFixed(3) + '" height="' + (b[3] - b[1]).toFixed(3) + '" fill="#fff"/>'; });
        whites += '<g class="tsh-fs" style="--a:' + a + ';--i:' + i + '">' + wg + '</g>';
      }
      el.innerHTML = '<div class="tsh-float"><div class="tsh-tilt"><span class="tsh-glow"></span><span class="tsh-ring r1"></span><span class="tsh-ring r2"></span><span class="tsh-ring r3"></span>' +
        '<svg class="tsh-berg" viewBox="0 0 64 72" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C8CFF"/><stop offset="1" stop-color="#4A33D6"/></linearGradient></defs>' +
        '<path d="M3 64 26 22l7 11 8-13 20 44z" fill="url(#' + id + ')"/><path d="M3 64 26 22l7 11 8-13 20 44z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M26 22l-7.500 13.500 4-2.500 3.500 4 3-3.500 3 4.500-1.500-4.500 5 2.500z" fill="#fff" fill-opacity=".95"/><path d="M41 20l-5.500 9 3-1.500 2.500 3 2.500-3 3 1.500z" fill="#fff" fill-opacity=".9"/>' +
        '<path d="M33 33 61 64H41z" fill="#1B1245" fill-opacity=".22"/><path d="M26 22V6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' + reds + whites + '</svg></div></div>';
    } else
    el.innerHTML = '<div class="tsh-float"><div class="tsh-tilt"><span class="tsh-glow"></span><span class="tsh-ring r1"></span><span class="tsh-ring r2"></span><span class="tsh-ring r3"></span>' +
      '<svg class="tsh-shield" viewBox="0 0 64 72" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C8CFF"/><stop offset="1" stop-color="#4A33D6"/></linearGradient></defs>' +
      '<path d="M32 3 57 12v21c0 17-10.5 29.5-25 36C17.500 62.500 7 50 7 33V12z" fill="url(#' + id + ')"/><path d="M32 3 57 12v10C46 20 38 14 32 3z" fill="#fff" opacity=".18"/>' +
      '<path d="M32 3 57 12v21c0 17-10.5 29.5-25 36C17.500 62.500 7 50 7 33V12z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>' +
      '<g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="21" y="32" width="22" height="16" rx="4" fill="#fff" fill-opacity=".18"/><path d="M25.500 32v-5a6.500 6.500 0 0 1 13 0v5"/><circle cx="32" cy="40" r="1.800" fill="#fff"/></g></svg></div></div>';
    if (still) return;
    var ti = el.querySelector('.tsh-tilt'), MAX = 24, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, on = false;
    function loop() {
      cx += (tx - cx) * .14; cy += (ty - cy) * .14;
      ti.style.setProperty('--rx', cx.toFixed(2) + 'deg'); ti.style.setProperty('--ry', cy.toFixed(2) + 'deg');
      raf = (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05 || on) ? requestAnimationFrame(loop) : 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function aim(e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      px = Math.max(-.9, Math.min(.9, px)); py = Math.max(-.9, Math.min(.9, py));
      ty = px * MAX * 2; tx = -py * MAX * 2; on = true; kick();
    }
    function rest() { tx = 0; ty = 0; on = false; kick(); }
    el.addEventListener('pointermove', aim);
    el.addEventListener('pointerdown', aim);
    el.addEventListener('pointerleave', rest);
    el.addEventListener('pointercancel', rest);
    el.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') rest(); });
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-tsh]'), build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Seit 2.132.4: Symbolbibliothek (Grundstock, Phase 2 wird ergänzt) und Symbole für die Kennzeichnungen im Hero der Systemseiten
   (Datenschutz, Impressum, AGB, Fehler 404). Linien-Symbole 24 × 24, Strich 2, currentColor, aria-hidden (Text daneben trägt die Bedeutung).
   Zuordnung über Stichwörter in allen 5 Sprachen bzw. über das Link-Ziel; unbekannt → Häkchen im Kreis. Ohne JavaScript bleibt das bisherige ✓.
   Reine Darstellung, keine Daten, keine Netzwerkzugriffe, kein innerHTML (CSP script-src 'self'). */
window.TSU_ICONS = window.TSU_ICONS || {
  check:    ['c12,12,9', 'M8 12.5l2.7 2.7L16 9.8'],
  cookieOff:['M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3-3 3 3 0 0 1-3-3 3 3 0 0 1-3-3z', 'M8.5 11.5h.01', 'M12 15.5h.01', 'M15.5 13.5h.01', 'M3 3l18 18'],
  eyeOff:   ['M3 3l18 18', 'M10.6 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3.1 4.2', 'M6.6 6.6C4.3 8 2.6 10.2 2 12c1 2.5 5 7 10 7a9.8 9.8 0 0 0 5.4-1.6', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  pin:      ['M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z', 'c12,9,2.5'],
  timer:    ['c12,13,8', 'M12 9v4l2.5 2', 'M9 2h6'],
  building: ['M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16', 'M16 9h2a2 2 0 0 1 2 2v10', 'M3 21h18', 'M8 7h4', 'M8 11h4', 'M8 15h4'],
  mail:     ['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M3 7l9 6 9-6'],
  gift:     ['M4 8h16v4H4z', 'M12 8v13', 'M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7', 'M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5'],
  calendarX:['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M16 3v4', 'M8 3v4', 'M3 10h18', 'M10 14l4 4', 'M14 14l-4 4'],
  scale:    ['M12 3v18', 'M7 21h10', 'M5 7h14', 'M5 7l-3 7a3 3 0 0 0 6 0z', 'M19 7l-3 7a3 3 0 0 0 6 0z'],
  grid:     ['M4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3z', 'M15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5v-4A1.5 1.5 0 0 1 15.5 3z', 'M4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14z', 'M15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z'],
  book:     ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z', 'M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5'],
  help:     ['c12,12,9', 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5', 'M12 17.5h.01']
};
/* Seit 2.132.6: Bestätigungsdialog im Design (ersetzt window.confirm bei Lösch-Aktionen). Rückgabe: Promise<boolean>.
   opts: { ok: Knopftext, cancel: Knopftext, danger: true (roter Bestätigungsknopf, Standard) }. Fokus startet auf «Abbrechen» (sichere Wahl),
   Esc und Klick auf den Hintergrund brechen ab, Fokus kehrt zum auslösenden Element zurück. Text per textContent (keine HTML-Einschleusung).
   BROWSER-KOMPATIBILITAET: ohne <dialog>.showModal (sehr alte Browser) Rückfall auf window.confirm. */
window.TSU_CONFIRM = window.TSU_CONFIRM || function (msg, opts) {
  opts = opts || {};
  var L = { de: ['Löschen', 'Abbrechen'], ch: ['Lösche', 'Abbräche'], fr: ['Supprimer', 'Annuler'], it: ['Elimina', 'Annulla'], en: ['Delete', 'Cancel'] };
  var hl = (document.documentElement.lang || 'de').toLowerCase(), lg = hl === 'de-ch' || hl === 'gsw' ? 'ch' : hl.slice(0, 2);
  var tx = L[lg] || L.de;
  var d = document.createElement('dialog');
  if (typeof d.showModal !== 'function') return Promise.resolve(window.confirm(msg));
  return new Promise(function (resolve) {
    var back = document.activeElement, done = false;
    d.className = 'tsu-cfm'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    var p = document.createElement('p'); p.className = 'tsu-cfm-msg'; p.id = 'tsuCfm' + Date.now(); p.textContent = String(msg || ''); d.setAttribute('aria-labelledby', p.id);
    var row = document.createElement('div'); row.className = 'tsu-cfm-actions';
    var no = document.createElement('button'); no.type = 'button'; no.className = 'btn'; no.textContent = opts.cancel || tx[1];
    var yes = document.createElement('button'); yes.type = 'button'; yes.className = 'btn ' + (opts.danger === false ? 'btn-accent' : 'btn-danger-solid'); yes.textContent = opts.ok || tx[0];
    row.appendChild(no); row.appendChild(yes); d.appendChild(p); d.appendChild(row); document.body.appendChild(d);
    function end(v) { if (done) return; done = true; try { d.close(); } catch (e) { /* ignorieren */ } if (d.parentNode) d.parentNode.removeChild(d); try { if (back && back.focus) back.focus(); } catch (e) { /* ignorieren */ } resolve(v); }
    no.addEventListener('click', function () { end(false); });
    yes.addEventListener('click', function () { end(true); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); end(false); });
    d.addEventListener('click', function (e) { if (e.target !== d) return; var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(false); }); // nur Klick auf den Hintergrund, nicht in den Innenabstand
    d.showModal(); no.focus();
  });
};
window.TSU_ICON = window.TSU_ICON || function (name, cls) {
  var NS = 'http://www.w3.org/2000/svg', d = window.TSU_ICONS[name] || window.TSU_ICONS.check, s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls || 'tsu-ic'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  d.forEach(function (x) {
    var e;
    if (x.charAt(0) === 'c') { var a = x.slice(1).split(','); e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', a[0]); e.setAttribute('cy', a[1]); e.setAttribute('r', a[2]); }
    else { e = document.createElementNS(NS, 'path'); e.setAttribute('d', x); }
    s.appendChild(e);
  });
  return s;
};
(function () {
  'use strict';
  // Reihenfolge zählt: «Schweizer GmbH» ist Firma (nicht Standort), «Schweizer Recht» ist Recht (nicht Standort).
  var RULES = [
    ['building', /gmbh|s\.?a\.?r\.?l|sagl/i],
    ['mail', /mail|kontakt|contact|contatto/i],
    ['cookieOff', /cookie/i],
    ['eyeOff', /track|suivi|tracciam/i],
    ['timer', /lösch|losch|suppression|eliminaz|delet/i],
    ['scale', /recht|droit|diritto|law/i],
    ['gift', /kostenlos|choschtelos|gratuit|gratis|free/i],
    ['calendarX', /kündig|chündig|résili|resili|disdett|cancel/i],
    ['pin', /server|serveur|hosting|héberg|heberg|schweiz|schwiiz|suisse|svizzera|switzerland/i],
    ['grid', /funktion|fonction|funzion|feature/i],
    ['book', /anleitung|aaleitig|guide|guida/i],
    ['help', /faq/i]
  ];
  function pick(txt) { for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(txt)) return RULES[i][0]; return 'check'; }
  function deco(list, isLink) {
    if (!list || list.getAttribute('data-ic-done')) return;
    Array.prototype.forEach.call(list.querySelectorAll(isLink ? 'a' : 'li'), function (it) {
      if (it.querySelector('.tsh-ci')) return;
      var key = it.getAttribute('data-ic') || pick(isLink ? (it.getAttribute('href') || '') + ' ' + it.textContent : it.textContent);
      it.insertBefore(window.TSU_ICON(key, 'tsh-ci'), it.firstChild);
    });
    list.setAttribute('data-ic-done', '1'); list.classList.add('has-ic');
  }
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.tsh .tsh-chips'), function (l) { deco(l, false); });
    Array.prototype.forEach.call(document.querySelectorAll('.ts404-links'), function (l) { deco(l, true); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Seit 2.49.0: Rechtsseiten im Page Builder – Inhaltsverzeichnis aus den Karten-Überschriften, E-Mail-Link ohne Klartext-mailto, Hero-Neigung. Reine Darstellung. */
(function () {
  'use strict';
  function init() {
    /* Inhaltsverzeichnis */
    Array.prototype.forEach.call(document.querySelectorAll('[data-tsl-toc]'), function (nav) {
      if (nav.getAttribute('data-ready')) return; nav.setAttribute('data-ready', '1');
      var hs = document.querySelectorAll('.tsl-card h2'); if (!hs.length) return;
      var li = '';
      Array.prototype.forEach.call(hs, function (h, i) {
        if (!h.id) h.id = 'tsl-s' + (i + 1);
        var t = h.textContent.replace(/[<>&]/g, '');
        li += '<li><a href="#' + h.id + '"><b>' + (i + 1) + '</b>' + t + '</a></li>';
      });
      var label = nav.getAttribute('data-label') || 'Inhalt';
      nav.className = (nav.className + ' tsl-toc').trim();
      nav.innerHTML = '<details><summary></summary><ol>' + li + '</ol></details>';
      nav.querySelector('summary').textContent = label;
      var d = nav.querySelector('details'), mq = window.matchMedia('(min-width:1180px)');
      function f() { if (mq.matches) d.open = true; }
      f(); if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f);
      nav.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a'); if (a && !mq.matches) d.open = false; });
    });
    /* E-Mail-Adresse: Text sichtbar, mailto erst beim Klick zusammengesetzt */
    Array.prototype.forEach.call(document.querySelectorAll('a.tsl-mail'), function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); location.href = 'mailto:' + ['k','o','n','t','a','k','t'].join('') + '@' + ['t','e','r','m','i','n','s','u','c','h','e'].join('') + '.' + ['c','h'].join(''); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Seit 2.117.0: FAQ im Page Builder – Suche, Rubriken-Leiste und Direktlink je Frage (Aufklapp-Symbol per CSS, siehe common.css).
   Aktiv nur, wenn die Seite einen Block mit [data-tsd-faq] enthält (im Hero der FAQ-Seite). Texte kommen aus data-Attributen dieses Blocks,
   damit sie je Sprache im Page Builder gepflegt werden (Standard: Deutsch). Reine Darstellung im Browser: nichts wird gespeichert oder gesendet,
   die Suche läuft nur über den Seitentext. Ohne JavaScript bleibt das FAQ wie bisher (alle Fragen, aufklappbar).
   Direktlink: Jede Frage (<details>) und jede Rubrik (<h2>) erhält eine Adresse (#…). Bevorzugt die im Inhalt gesetzte id (gleich in allen Sprachen),
   sonst aus dem Text gebildet. Ein Aufruf mit #… öffnet die Frage; Öffnen schreibt die Adresse ohne neuen Verlaufseintrag (history.replaceState).
   Die JSON-LD-Daten (Plugin, serverseitig) sind davon unberührt: Knöpfe und Suchfeld entstehen erst im Browser.
   BROWSER-KOMPATIBILITAET: ES5, ohne :scope/:has; Kopieren über Clipboard-API mit Rückfall execCommand; String.normalize mit Rückfall. */
(function () {
  'use strict';
  var ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var ICON_LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
  function norm(t) {
    t = String(t || '').toLowerCase();
    try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* älterer Browser: ohne Akzent-Vereinheitlichung */ }
    return t.replace(/ß/g, 'ss').replace(/[\u2019\u2018`\u00b4]/g, "'").replace(/\s+/g, ' ').trim();
  }
  function slug(t) { return norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function copyText(txt, done) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); done(ok);
    }
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(txt).then(function () { done(true); }, fallback); return; } } catch (e) { /* Rückfall */ }
    fallback();
  }
  function init() {
    var host = document.querySelector('[data-tsd-faq]');
    if (!host || host.getAttribute('data-ready')) return;
    host.setAttribute('data-ready', '1');
    var A = function (k, d) { var v = host.getAttribute('data-' + k); return v === null || v === '' ? d : v; };
    var L = {
      label: A('label', 'Fragen durchsuchen'), ph: A('placeholder', 'Stichwort, z. B. Konto, Excel, Vielleicht'), nav: A('nav', 'Rubriken'),
      count: A('count', '{n} Fragen gefunden'), count1: A('count1', '1 Frage gefunden'), none: A('none', 'Keine passende Frage gefunden. Versuch ein anderes Stichwort.'),
      clear: A('clear', 'Suche löschen'), copy: A('copy', 'Link zu dieser Frage kopieren'), copied: A('copied', 'Link kopiert'), copyFail: A('copyfail', 'Kopieren nicht möglich – Adresse aus der Adresszeile kopieren.')
    };
    var root = document.getElementById('sp-page-builder') || document.body;
    var used = {}, groups = [], items = [];
    function uid(base, pre) { var id = base || pre, x = id, n = 2; while (used[x] || document.getElementById(x)) { x = id + '-' + n++; } used[x] = 1; return x; }
    Array.prototype.forEach.call(root.querySelectorAll('.tsd'), function (b) {
      var h2 = null, ds = [];
      Array.prototype.forEach.call(b.children, function (c) { if (c.tagName === 'H2' && !h2) h2 = c; else if (c.tagName === 'DETAILS') ds.push(c); });
      if (!h2 || !ds.length) return;
      if (!h2.id) h2.id = uid('r-' + slug(h2.textContent), 'r'); else used[h2.id] = 1;
      var sec = b.closest ? b.closest('.sppb-section') : null;
      var g = { h2: h2, wrap: (sec && sec.querySelectorAll('details').length === ds.length) ? sec : b, items: [], chip: null };
      ds.forEach(function (d) {
        var sm = d.querySelector('summary'); if (!sm) return;
        if (!d.id) d.id = uid('f-' + slug(sm.textContent), 'f'); else used[d.id] = 1;
        var q = sm.textContent.replace(/\s+/g, ' ').trim();
        var it = { d: d, sm: sm, q: q, text: norm(d.textContent), g: g, auto: false, want: null };
        g.items.push(it); items.push(it);
        /* Direktlink-Knopf am Ende der Antwort */
        var p = document.createElement('p'); p.className = 'tsd-faq-link';
        p.innerHTML = '<button type="button" class="tsd-faq-copy">' + ICON_LINK + '<span></span></button>';
        p.querySelector('span').textContent = L.copy;
        d.appendChild(p);
        var btn = p.firstChild, timer = 0;
        btn.addEventListener('click', function () {
          var url = location.origin + location.pathname + location.search + '#' + d.id;
          copyText(url, function (ok) {
            btn.querySelector('span').textContent = ok ? L.copied : L.copyFail; status.textContent = ok ? L.copied : L.copyFail;
            clearTimeout(timer); timer = setTimeout(function () { btn.querySelector('span').textContent = L.copy; }, 2500);
          });
        });
        d.addEventListener('toggle', function () {
          /* Vom Skript ausgelöst (Suche, Direktlink)? Das toggle-Ereignis kommt asynchron, darum je Frage den gewollten Zustand merken. */
          if (it.want === d.open) { it.want = null; return; }
          it.want = null; it.auto = false;
          try {
            if (d.open) history.replaceState(history.state, '', '#' + d.id);
            else if (location.hash === '#' + d.id) history.replaceState(history.state, '', location.pathname + location.search);
          } catch (e) { /* ignorieren */ }
        });
      });
      groups.push(g);
    });
    if (!items.length) return;
    document.body.classList.add('tsd-faq-on');
    /* Werkzeuge: Suchfeld, Status, Rubriken-Leiste, «keine Treffer» */
    var tools = document.createElement('div'); tools.className = 'tsd-faq-tools';
    tools.innerHTML = '<label class="tsd-faq-lbl" for="tsdFaqQ"></label><div class="tsd-faq-search" role="search">' + ICON_SEARCH +
      '<input id="tsdFaqQ" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="tsd-faq-clear" hidden>' + ICON_X + '</button></div>' +
      '<p class="tsd-faq-status" role="status" aria-live="polite"></p><nav class="tsd-faq-nav"></nav><p class="tsd-faq-none" hidden></p>';
    host.appendChild(tools);
    var inp = tools.querySelector('input'), clr = tools.querySelector('.tsd-faq-clear'), status = tools.querySelector('.tsd-faq-status'),
        nav = tools.querySelector('nav'), none = tools.querySelector('.tsd-faq-none');
    tools.querySelector('label').textContent = L.label; inp.setAttribute('placeholder', L.ph); clr.setAttribute('aria-label', L.clear); clr.title = L.clear;
    nav.setAttribute('aria-label', L.nav); none.textContent = L.none;
    groups.forEach(function (g) {
      var a = document.createElement('a'); a.className = 'tsd-faq-chip'; a.href = '#' + g.h2.id;
      a.innerHTML = '<span></span><b></b>'; a.firstChild.textContent = g.h2.textContent.replace(/\s+/g, ' ').trim(); a.lastChild.textContent = g.items.length;
      nav.appendChild(a); g.chip = a;
    });
    /* Treffer markieren: Textknoten in Frage und Antwort (ohne den Direktlink-Knopf). Vergleich zeichenweise über keep() (Kleinschreibung,
       ohne Akzente); Wörter mit «ß» werden gefunden (norm), aber nicht markiert. */
    function unmark(el) {
      Array.prototype.forEach.call(el.querySelectorAll('mark.tsd-hit'), function (m) { var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
    }
    function mark(el, words) {
      unmark(el); if (!words.length) return;
      var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), nodes = [], n;
      while ((n = walk.nextNode())) { if (!n.parentNode.closest || !n.parentNode.closest('.tsd-faq-link')) nodes.push(n); }
      nodes.forEach(function (tn) {
        var raw = tn.nodeValue, low = keep(raw);
        if (!raw.trim()) return;
        var hits = [];
        words.forEach(function (w) { var p = 0, k; while ((k = low.indexOf(w, p)) > -1) { hits.push([k, k + w.length]); p = k + w.length; } });
        if (!hits.length) return;
        hits.sort(function (x, y) { return x[0] - y[0]; });
        var frag = document.createDocumentFragment(), i = 0;
        hits.forEach(function (h) {
          var a = Math.max(h[0], i); if (h[1] <= a) return;
          if (a > i) frag.appendChild(document.createTextNode(raw.slice(i, a)));
          var m = document.createElement('mark'); m.className = 'tsd-hit'; m.textContent = raw.slice(a, h[1]); frag.appendChild(m); i = h[1];
        });
        if (i < raw.length) frag.appendChild(document.createTextNode(raw.slice(i)));
        tn.parentNode.replaceChild(frag, tn);
      });
    }
    /* Wie norm(), aber Zeichen für Zeichen (gleiche Länge), damit Trefferpositionen im Originaltext stimmen */
    function keep(t) {
      var o = '', i, c, d;
      for (i = 0; i < t.length; i++) {
        c = t.charAt(i).toLowerCase(); d = c;
        try { d = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { d = c; }
        if (/[\u2019\u2018`\u00b4]/.test(d)) d = "'"; else if (/\s/.test(d)) d = ' ';
        o += d.length === 1 ? d : c.length === 1 ? c : ' ';
      }
      return o;
    }
    function setOpen(it, on) {
      if (it.d.open === on) return;
      it.want = on; it.d.open = on;
      setTimeout(function () { if (it.want === on) it.want = null; }, 400); // falls der Browser kein toggle meldet
    }
    function apply() {
      var words = norm(inp.value).split(' ').filter(Boolean), total = 0, hitList = [];
      /* Markiert werden nur Wörter ab 3 Zeichen (sonst färbt «de», «la» … die ganze Seite) – ausser es gibt nur kurze */
      var hl = words.filter(function (w) { return w.length > 2; }); if (!hl.length) hl = words;
      clr.hidden = !inp.value;
      groups.forEach(function (g) {
        var n = 0;
        g.items.forEach(function (it) {
          var ok = words.every(function (w) { return it.text.indexOf(w) > -1; });
          it.d.hidden = !ok; if (ok) { n++; hitList.push(it); }
          mark(it.d, ok ? hl : []);
          if (it.auto && (!ok || !words.length)) { it.auto = false; setOpen(it, false); }
        });
        g.wrap.hidden = n === 0; g.chip.hidden = n === 0; g.chip.lastChild.textContent = n; total += n;
      });
      /* Wenige Treffer (≤ 3): direkt aufklappen, damit die Antwort sofort sichtbar ist; beim Löschen der Suche wieder zuklappen */
      if (words.length && total <= 3) hitList.forEach(function (it) { if (!it.d.open) { it.auto = true; setOpen(it, true); } });
      else hitList.forEach(function (it) { if (it.auto) { it.auto = false; setOpen(it, false); } });
      none.hidden = !(words.length && total === 0);
      status.textContent = words.length ? (total === 1 ? L.count1 : L.count.replace('{n}', total)) : '';
    }
    var t = 0;
    inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(apply, 120); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && inp.value) { e.preventDefault(); inp.value = ''; apply(); } });
    clr.addEventListener('click', function () { inp.value = ''; apply(); inp.focus(); });
    /* Aufruf mit #… : Frage öffnen und zeigen (auch wenn die Suche sie gerade ausblendet) */
    function fromHash() {
      var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
      if (!h) return;
      var el = document.getElementById(h); if (!el) return;
      var it = null; items.forEach(function (x) { if (x.d === el) it = x; });
      if (it && (it.d.hidden || it.g.wrap.hidden)) { inp.value = ''; apply(); }
      if (it) { it.auto = false; setOpen(it, true); }
      setTimeout(function () { try { el.scrollIntoView({ block: 'start' }); } catch (e) { el.scrollIntoView(); } }, 30);
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Seit 2.59.10: KEINE Übergabe der Anmeldung zwischen Domains (in 2.59.9 kurz vorhanden, bewusst wieder entfernt).
   Die Anmeldung gilt nur für die jeweilige Domain und den Browser-Tab (sessionStorage); beim Wechsel auf eine andere Domain
   meldet man sich neu an. Hier wird nur ein eventuell noch vorhandenes Übergabe-Fragment («#tsx=…» aus 2.59.9) ungelesen
   aus der Adresse entfernt – es wird weder ausgewertet noch gespeichert. */
(function () {
  'use strict';
  try { if (location.hash.indexOf('#tsx=') === 0) history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
})();

/* Seit 2.59.8: Anmeldestatus im Seitenkopf der Website-Seiten.
   Wer im Konto angemeldet ist (Sitzung dieses Browser-Tabs, sessionStorage «tsu_acc_sess», gleiches Format wie termin.js/survey.js),
   sieht statt «Anmelden» den Benutzernamen bzw. die E-Mail-Adresse – wie in den Werkzeugen. Es wird nur gelesen:
   nichts gespeichert, kein Netzwerkzugriff, kein Passwort/Schlüssel angefasst. Fehlt die Sitzung oder ist sie abgelaufen
   (8 Stunden), bleibt der Link «Anmelden» unverändert (BACKWARD COMPATIBILITY). */
(function () {
  'use strict';
  if (window.TSU_HDR_ACC) return;
  window.TSU_HDR_ACC = true;
  var AS = { de: 'Angemeldet als {user}', ch: 'Aagmäldet als {user}', fr: 'Connecté en tant que {user}', it: 'Connesso come {user}', en: 'Logged in as {user}' };
  function user() {
    try {
      var s = JSON.parse(sessionStorage.getItem('tsu_acc_sess') || 'null');
      if (s && typeof s.u === 'string' && s.u && Date.now() - (+s.t || 0) < 8 * 3600 * 1000) return s.u;
    } catch (e) {}
    return '';
  }
  function lang() {
    var b = document.getElementById('tsLang'), c = b && b.getAttribute('data-cur');
    if (c && AS[c]) return c;
    var h = (document.documentElement.lang || 'de').toLowerCase();
    return h.indexOf('fr') === 0 ? 'fr' : h.indexOf('it') === 0 ? 'it' : h.indexOf('en') === 0 ? 'en' : 'de';
  }
  function render() {
    var a = document.querySelector('a.ts-login');
    if (!a) return;
    var u = user();
    if (!u) {
      if (a.getAttribute('data-ts-user') && a.getAttribute('data-ts-orig') !== null) { // Abgemeldet: ursprünglichen Text wiederherstellen
        a.textContent = a.getAttribute('data-ts-orig'); a.removeAttribute('data-ts-user'); a.removeAttribute('title'); a.style.maxWidth = '';
      }
      return;
    }
    if (a.getAttribute('data-ts-user') === u) return;
    if (a.getAttribute('data-ts-orig') === null) a.setAttribute('data-ts-orig', a.textContent);
    a.textContent = '';
    var ic = document.createElement('span');
    ic.className = 'tsi tsi-user'; ic.setAttribute('aria-hidden', 'true');
    var tx = document.createElement('span');
    tx.textContent = ' ' + u;
    tx.style.cssText = 'display:inline-block;max-width:16em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom';
    a.appendChild(ic); a.appendChild(tx);
    a.setAttribute('data-ts-user', u);
    a.title = AS[lang()].replace('{user}', u);
  }
  function init() { render(); }
  window.TSU_HDR_ACC_RENDER = function () { render(); if (window.TSU_HDR_MENU_SYNC) window.TSU_HDR_MENU_SYNC(); }; // seit 2.82.1: Anmeldung auf der Seite selbst (Premium-Bestellung) aktualisiert den Seitenkopf sofort
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('pageshow', render);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
})();

/* Seit 2.89.1: Konto-Menü im Seitenkopf – auf jeder Seite (Website-Seiten, Terminsuche, Umfragen).
   Wer angemeldet ist (Tab-Sitzung «tsu_acc_sess»), öffnet per Klick auf den Namen/die E-Mail-Adresse ein Menü mit «Dashboard» und «Abmelden»;
   ohne Anmeldung bleibt der Link «Anmelden» unverändert (Klick mit Strg/Cmd/Shift ebenfalls: normales Verhalten des Links). «Abmelden» löscht nur den
   Sitzungseintrag dieses Tabs und meldet das per Ereignis «tsu-logout» an die Werkzeuge (termin.js/survey.js leeren dort ihren Speicher); es wird
   nichts gespeichert, kein Netzwerkzugriff, kein Passwort/Schlüssel angefasst.
   BACKWARD COMPATIBILITY: Ohne Sitzung und ohne JavaScript bleibt der Kopf wie bisher; Ziel von «Dashboard» ist die bisherige Adresse des Links. */
(function () {
  'use strict';
  if (window.TSU_HDR_MENU) return;
  window.TSU_HDR_MENU = true;
  var T = {
    de: { dash: 'Dashboard', out: 'Abmelden', as: 'Angemeldet als {user}', done: 'Du bist abgemeldet.' },
    ch: { dash: 'Dashboard', out: 'Abmälde', as: 'Aagmäldet als {user}', done: 'Du bisch abgmäldet.' },
    fr: { dash: 'Tableau de bord', out: 'Se déconnecter', as: 'Connecté en tant que {user}', done: 'Tu es déconnecté(e).' },
    it: { dash: 'Dashboard', out: 'Esci', as: 'Connesso come {user}', done: 'Sei uscito dall’account.' },
    en: { dash: 'Dashboard', out: 'Log out', as: 'Logged in as {user}', done: 'You have been logged out.' }
  };
  var SEL = '#accBtn, a.ts-login';
  var menu = null, trig = null;
  function user() {
    try {
      var s = JSON.parse(sessionStorage.getItem('tsu_acc_sess') || 'null');
      if (s && typeof s.u === 'string' && s.u && Date.now() - (+s.t || 0) < 8 * 3600 * 1000) return s.u;
    } catch (e) {}
    return '';
  }
  function lang() {
    var b = document.getElementById('tsLang'), c = b && b.getAttribute('data-cur');
    if (c && T[c]) return c;
    var h = (document.documentElement.lang || 'de').toLowerCase();
    return h.indexOf('fr') === 0 ? 'fr' : h.indexOf('it') === 0 ? 'it' : h.indexOf('en') === 0 ? 'en' : (h.indexOf('ch') > 0 || h.indexOf('gsw') === 0) ? 'ch' : 'de';
  }
  /* Zeigt am Namen im Kopf den Pfeil (Menü vorhanden) – nur solange eine Sitzung besteht. */
  function sync() {
    var on = !!user();
    Array.prototype.forEach.call(document.querySelectorAll(SEL), function (a) {
      if (on) { a.setAttribute('aria-haspopup', 'menu'); if (!a.hasAttribute('aria-expanded')) a.setAttribute('aria-expanded', 'false'); }
      else { a.removeAttribute('aria-haspopup'); a.removeAttribute('aria-expanded'); }
    });
  }
  window.TSU_HDR_MENU_SYNC = sync;
  function close(focusBack) {
    if (!menu) return;
    if (menu.parentNode) menu.parentNode.removeChild(menu);
    menu = null;
    if (trig) { trig.setAttribute('aria-expanded', 'false'); if (focusBack) trig.focus(); }
    trig = null;
  }
  function place() {
    if (!menu || !trig) return;
    var r = trig.getBoundingClientRect(), w = menu.offsetWidth, vw = document.documentElement.clientWidth;
    menu.style.top = Math.round(r.bottom + 6) + 'px';
    menu.style.left = Math.round(Math.max(8, Math.min(r.right - w, vw - w - 8))) + 'px';
  }
  /* kurze Bestätigung (Statusmeldung für Hilfstechnik), verschwindet nach 3 s */
  function note(msg) {
    var n = document.createElement('div');
    n.className = 'ts-accnote'; n.setAttribute('role', 'status'); n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 3000);
  }
  function open(a, u) {
    close(false);
    var tx = T[lang()];
    trig = a; trig.setAttribute('aria-expanded', 'true');
    menu = document.createElement('div');
    menu.className = 'ts-accmenu'; menu.setAttribute('role', 'menu');
    var who = document.createElement('div');
    who.className = 'ts-accmenu-who'; who.textContent = tx.as.replace('{user}', u);
    var d = document.createElement('a');
    d.className = 'ts-accmenu-item'; d.setAttribute('role', 'menuitem'); d.textContent = tx.dash;
    d.href = a.getAttribute('href') || '/';
    if (a.hasAttribute('data-nav')) d.setAttribute('data-nav', ''); // Umfragen: interne Navigation ohne Neuladen (Konto bleibt im Speicher)
    var o = document.createElement('button');
    o.type = 'button'; o.className = 'ts-accmenu-item ts-accmenu-out'; o.setAttribute('role', 'menuitem'); o.textContent = tx.out;
    o.addEventListener('click', function () {
      try { sessionStorage.removeItem('tsu_acc_sess'); } catch (e) {}
      close(false);
      note(tx.done);
      try { document.dispatchEvent(new CustomEvent('tsu-logout')); } catch (e) {}
      if (window.TSU_HDR_ACC_RENDER) window.TSU_HDR_ACC_RENDER();
      sync();
    });
    d.addEventListener('click', function () { close(false); });
    menu.appendChild(who); menu.appendChild(d); menu.appendChild(o);
    document.body.appendChild(menu);
    place();
    d.focus();
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (a) {
      var u = user();
      if (!u || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return; // nicht angemeldet / besondere Klicks: normaler Link
      e.preventDefault(); e.stopPropagation();
      if (menu && trig === a) close(false); else open(a, u);
      return;
    }
    if (menu && !(e.target.closest && e.target.closest('.ts-accmenu'))) close(false);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!menu) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      var it = Array.prototype.slice.call(menu.querySelectorAll('.ts-accmenu-item')), i = it.indexOf(document.activeElement);
      e.preventDefault();
      i = e.key === 'Home' ? 0 : e.key === 'End' ? it.length - 1 : e.key === 'ArrowDown' ? (i + 1) % it.length : (i + it.length - 1) % it.length;
      it[i].focus();
    } else if (e.key === 'Tab') close(false);
  });
  window.addEventListener('resize', place);
  window.addEventListener('scroll', function () { if (menu) place(); }, true);
  document.addEventListener('tsu-logout', function () { close(false); sync(); });
  function init() { sync(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
})();

/* Seit 2.59.17: 404-Seite – die grosse «404» neigt sich 3D bei Mausbewegung bzw. Tippen/Wischen (wie Impressum/Datenschutz).
   Umhüllt die vorhandenen Elemente der Bühne (.ts404-stage) nachträglich; ohne JavaScript bleibt die Seite unverändert (nur Pulsieren). Reine Darstellung. */
(function () {
  'use strict';
  function build(el) {
    if (el.getAttribute('data-tilt')) return;
    el.setAttribute('data-tilt', '1');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) return;
    var fl = document.createElement('div'), ti = document.createElement('div'), num = el.querySelector('.ts404-num'), z = null;
    fl.className = 'tsh-float'; ti.className = 'tsh-tilt';
    if (num) { z = document.createElement('div'); z.className = 'ts404-z'; el.replaceChild(z, num); z.appendChild(num); }
    while (el.firstChild) ti.appendChild(el.firstChild);
    fl.appendChild(ti); el.appendChild(fl);
    var MAX = 24, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, on = false;
    function loop() {
      cx += (tx - cx) * .14; cy += (ty - cy) * .14;
      ti.style.setProperty('--rx', cx.toFixed(2) + 'deg'); ti.style.setProperty('--ry', cy.toFixed(2) + 'deg');
      raf = (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05 || on) ? requestAnimationFrame(loop) : 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function aim(e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      px = Math.max(-.9, Math.min(.9, px)); py = Math.max(-.9, Math.min(.9, py));
      ty = px * MAX * 2; tx = -py * MAX * 2; on = true; kick();
    }
    function rest() { tx = 0; ty = 0; on = false; kick(); }
    el.addEventListener('pointermove', aim);
    el.addEventListener('pointerdown', aim);
    el.addEventListener('pointerleave', rest);
    el.addEventListener('pointercancel', rest);
    el.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') rest(); });
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('.ts404-stage'), build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* DARSTELLUNG (seit 2.85.0): Umschalter «Automatisch / Hell / Dunkel» in der Fusszeile.
   «Automatisch» folgt der Browser-Einstellung (prefers-color-scheme, rein per CSS). «Hell»/«Dunkel» setzen html[data-theme] und werden nur im
   localStorage dieses Browsers gemerkt («tsu_theme»; Zugriffe in try/catch – bei gesperrtem Speicher gilt die Wahl nur für diese Seite).
   theme-init.js wendet die Wahl schon im <head> an; hier steht der Umschalter und die Wiederholung (falls theme-init.js fehlt). */
(function () {
  'use strict';
  var KEY = 'tsu_theme', root = document.documentElement;
  var TXT = {
    de: ['Darstellung', 'Automatisch (Browser)', 'Hell', 'Dunkel'],
    ch: ['Darstellig', 'Automatisch (Browser)', 'Hell', 'Dunkel'],
    fr: ['Apparence', 'Automatique (navigateur)', 'Clair', 'Sombre'],
    it: ['Aspetto', 'Automatico (browser)', 'Chiaro', 'Scuro'],
    en: ['Appearance', 'Automatic (browser)', 'Light', 'Dark']
  };
  function pref() { try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function apply(p) {
    /* Seit 2.132.6: Während des Wechsels keine Farbübergänge (sonst blitzen Knöpfe kurz hellgrau auf); zwei Frames später wieder normal. */
    root.classList.add('tsu-theme-switch');
    var rf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
    rf(function () { rf(function () { root.classList.remove('tsu-theme-switch'); }); });
    if (p === 'dark' || p === 'light') root.setAttribute('data-theme', p); else root.removeAttribute('data-theme');
    var m = document.querySelector('meta[name="color-scheme"]');
    if (!m) { m = document.createElement('meta'); m.name = 'color-scheme'; document.head.appendChild(m); }
    m.content = p === 'dark' ? 'dark' : p === 'light' ? 'light' : 'light dark';
  }
  function lang() {
    var l = (root.getAttribute('lang') || 'de').toLowerCase();
    if (l.indexOf('de-ch') === 0 || l.indexOf('gsw') === 0) return 'ch';
    l = l.slice(0, 2);
    return TXT[l] ? l : 'de';
  }
  function build() {
    if (document.getElementById('tsTheme')) return;
    var all = document.querySelectorAll('footer'), f = null;
    for (var i = all.length - 1; i >= 0; i--) { if (!all[i].closest('article')) { f = all[i]; break; } }
    if (!f) return;
    var t = TXT[lang()], box = document.createElement('div'), lb = document.createElement('label'), sel = document.createElement('select');
    box.className = 'ts-theme'; lb.htmlFor = 'tsTheme'; lb.textContent = t[0]; sel.id = 'tsTheme';
    [['auto', t[1]], ['light', t[2]], ['dark', t[3]]].forEach(function (o) {
      var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
    });
    sel.value = pref();
    sel.addEventListener('change', function () {
      var v = sel.value;
      try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (e) { /* nur für diese Seite */ }
      apply(v);
    });
    box.appendChild(lb); box.appendChild(sel); f.appendChild(box);
  }
  apply(pref());
  window.addEventListener('storage', function (e) { if (e.key === KEY) { apply(pref()); var s = document.getElementById('tsTheme'); if (s) s.value = pref(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

/* =====================================================================
   GLEITENDE TAB-LINIE (seit 2.89.20)
   Die Unterstreichung des gewählten Reiters (Dashboard: Umfragen · Organisation · Mein Konto sowie die Reiter der Organisation) gleitet beim
   Wechsel vom zuletzt gewählten zum neuen Reiter. Reine Darstellung, keine Daten.
   BACKWARD COMPATIBILITY / Fallback: Ohne diese Funktion (kein JS, kein Web-Animations-API) bleibt die bisherige Unterstreichung am Reiter selbst.
   Die Bewegung entfällt (Linie springt), wenn «prefers-reduced-motion», wenig Rechenleistung (≤2 Kerne bzw. ≤2 GB) oder ein Ruckeln während
   der Bewegung erkannt wird (Bildabstand >50 ms mehrfach bzw. Dauer >700 ms): dann wird sofort ans Ziel gesprungen und die Animation für diese Sitzung abgeschaltet.
   BROWSER-KOMPATIBILITAET: nur transform (läuft auf dem Compositor, Chromium/Firefox/Safari); kein Filter, keine Layout-Animation.
   ===================================================================== */
(function () {
  'use strict';
  if (window.TSU_TABS) return;
  var mem = {};          // Schlüssel -> {l, w, t} letzte Lage (für neu aufgebaute Leisten, z. B. Organisation)
  var slow = false;      // einmal zu langsam -> keine Bewegung mehr in dieser Sitzung
  var BASE = 100;        // Grundbreite der Linie in px; die Breite entsteht über scaleX
  function weak() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return true;
      if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
    } catch (e) { /* ignorieren */ }
    return slow;
  }
  function tf(l, w) { return 'translateX(' + l + 'px) scaleX(' + (w / BASE) + ')'; }
  function sel(bar) { return bar.querySelector('[role="tab"][aria-selected="true"]'); }
  function ink(bar) {
    var i = bar._ink;
    if (!i || i.parentNode !== bar) {
      i = document.createElement('span'); i.className = 'tab-ink'; i.setAttribute('aria-hidden', 'true');
      bar.appendChild(i); bar._ink = i;
    }
    return i;
  }
  function run(i, from, to, kf) { // kf (seit 2.107.0): eigene Keyframes, z. B. clip-path der Segment-Markierung; sonst die Linie
    var a;
    try { a = i.animate(kf || [{ transform: tf(from.l, from.w) }, { transform: tf(to.l, to.w) }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' }); } catch (e) { return; }
    var t0 = performance.now(), last = t0, bad = 0, done = false;
    function stop(isSlow) { if (done) return; done = true; if (isSlow) slow = true; try { a.finish(); } catch (e) { /* ignorieren */ } }
    a.onfinish = a.oncancel = function () { done = true; };
    (function frame(now) {
      if (done) return;
      if (now - last > 50) bad++;
      last = now;
      if (bad >= 3 || now - t0 > 700) { stop(true); return; }
      requestAnimationFrame(frame);
    })(t0);
  }
  /* sync(bar, key): setzt die Linie unter den gewählten Reiter. Ist die Leiste sichtbar und die Lage hat sich geändert, gleitet sie von der letzten Lage. */
  function sync(bar, key, instant) {
    if (!bar || !bar.isConnected || !window.Element || !Element.prototype.animate) return;
    var s = sel(bar), i = ink(bar);
    if (!s || !s.offsetWidth) { return; } // ausgeblendet (z. B. anderer Bereich): später per ResizeObserver
    bar.classList.add('ink-on');
    var to = { l: s.offsetLeft, w: s.offsetWidth }, k = key || bar.getAttribute('data-ink') || '';
    var from = bar._pos || (k && mem[k] && Date.now() - mem[k].t < 1500 ? mem[k] : null); // neu aufgebaute Leiste: nur direkt nach einem Klick anknüpfen
    i.style.transform = tf(to.l, to.w);
    if (!instant && from && (Math.abs(from.l - to.l) > 1 || Math.abs(from.w - to.w) > 1) && !weak()) run(i, from, to);
    bar._pos = to; if (k) mem[k] = { l: to.l, w: to.w, t: Date.now() };
  }
  function watch(bar, key) {
    if (!bar || bar._inkW) { sync(bar, key); return; }
    bar._inkW = true; if (key) bar.setAttribute('data-ink', key);
    try {
      new MutationObserver(function () { sync(bar, key); }).observe(bar, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
      if (window.ResizeObserver) new ResizeObserver(function () { sync(bar, key, true); }).observe(bar);
    } catch (e) { /* ohne Beobachter bleibt die Unterstreichung am Reiter */ }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sync(bar, key, true); });
    sync(bar, key);
  }
  /* GLEITENDE SEGMENT-MARKIERUNG (seit 2.107.0)
     Segment-Leiste der Organisation (Ablage · Mitglieder · Teams · Einstellungen): Die violette Markierung gleitet beim Wechsel zum neuen Reiter –
     gleiche Dauer und Kurve wie die Tab-Linie und der Rollen-Schalter (320 ms, cubic-bezier(.4,0,.2,1)). Die Leiste wird bei jedem Wechsel neu aufgebaut,
     darum knüpft die Bewegung über «mem» an die letzte Lage an (nur direkt nach einem Klick, ≤ 1.5 s).
     Aufbau: ein Element in der Grösse der ganzen Leiste, sichtbar ist nur der Ausschnitt unter dem gewählten Reiter (clip-path: inset(… round 10px)).
     So können unterschiedlich breite Reiter ohne Layout-Animation (keine width/left) und ohne verzerrte Ecken (kein scaleX) angefahren werden.
     BACKWARD COMPATIBILITY / Fallback: Ohne diese Funktion bzw. ohne Klasse «seg-on» trägt der gewählte Reiter seine Farbe wie bisher selbst.
     Keine Bewegung (Markierung springt) bei «prefers-reduced-motion», schwachen Geräten oder erkanntem Ruckeln – gleiche Regeln wie bei der Tab-Linie.
     BROWSER-KOMPATIBILITAET: Die Reiter selbst bewegen sich nicht (kein transform an Klickzielen, Firefox); clip-path inset() mit round und dessen
     Animation gibt es in Chromium, Firefox und Safari. Kann der Browser es nicht, bleibt die Markierung ohne Bewegung am Ziel. */
  function segClip(bar, r) { return 'inset(' + r.t + 'px ' + Math.max(0, bar._segW - r.l - r.w) + 'px ' + Math.max(0, bar._segH - r.t - r.h) + 'px ' + r.l + 'px round 10px)'; }
  function seg(bar, key, instant) {
    if (!bar || !bar.isConnected) return;
    var s = sel(bar);
    if (!s || !s.offsetWidth) return; // ausgeblendet: später per ResizeObserver
    var th = bar._seg, tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
    if (!th || th.parentNode !== bar) {
      th = document.createElement('span'); th.className = 'org-seg-thumb'; th.setAttribute('aria-hidden', 'true');
      bar.insertBefore(th, bar.firstChild); bar._seg = th;
      try {
        if (window.ResizeObserver) new ResizeObserver(function () { seg(bar, key, true); }).observe(bar);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { seg(bar, key, true); });
      } catch (e) { /* ohne Beobachter: Lage wird beim nächsten Zeichnen gesetzt */ }
      /* Seit 2.107.1: Die Frist zum Anknüpfen beginnt beim Klick (auch Pfeiltasten lösen einen Klick aus), nicht beim letzten Zeichnen.
         Fehler in 2.107.0 (Testserver): Der erste Wechsel nach mehr als 1.5 s Ruhe glitt nicht. Erfasst wird in der Capture-Phase, also vor dem
         Klick-Handler des Reiters, der die Leiste neu zeichnet. */
      bar.addEventListener('click', function () { var m = key && mem['seg:' + key]; if (m) m.c = Date.now(); }, true);
    }
    th.style.width = '0'; th.style.height = '0'; // eigene Grösse nicht mitmessen
    bar._segW = bar.scrollWidth; bar._segH = bar.clientHeight;
    th.style.width = bar._segW + 'px'; th.style.height = bar._segH + 'px';
    var to = { l: s.offsetLeft, t: s.offsetTop, w: s.offsetWidth, h: s.offsetHeight, i: tabs.indexOf(s) }, k = key || '';
    var from = bar._segPos || (k && mem['seg:' + k] && Date.now() - (mem['seg:' + k].c || 0) < 1500 ? mem['seg:' + k] : null); // nur direkt nach einem Klick (seit 2.107.1)
    if (instant) { // ResizeObserver/Schriften: nur bei wirklich geänderter Lage eingreifen (der Beobachter meldet sich auch einmal direkt nach dem Anmelden)
      var pv = bar._segPos;
      if (pv && pv.w0 === bar._segW && Math.abs(pv.l - to.l) < 1 && Math.abs(pv.w - to.w) < 1 && Math.abs(pv.h - to.h) < 1) return;
      try { th.getAnimations().forEach(function (x) { x.cancel(); }); } catch (e) { /* ignorieren */ } // Grössenänderung mitten im Gleiten: alte Zielwerte verwerfen
    }
    th.style.clipPath = segClip(bar, to);
    bar.classList.add('seg-on');
    var can = !!(window.Element && Element.prototype.animate);
    if (can && !instant && from && (Math.abs(from.l - to.l) > 1 || Math.abs(from.w - to.w) > 1) && !weak()) {
      run(th, null, null, [{ clipPath: segClip(bar, from) }, { clipPath: segClip(bar, to) }]);
      // Schriftfarbe der beiden beteiligten Reiter mitführen (die Leiste ist neu aufgebaut, eine CSS-Transition greift darum nicht)
      try {
        var o = tabs[from.i], cs = window.getComputedStyle(s).color, co = o && o !== s ? window.getComputedStyle(o).color : '';
        if (co && co !== cs) {
          var opt = { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' };
          s.animate([{ color: co }, { color: cs }], opt); o.animate([{ color: cs }, { color: co }], opt);
        }
      } catch (e) { /* Farbe springt */ }
    }
    to.w0 = bar._segW; bar._segPos = to; if (k) mem['seg:' + k] = { l: to.l, t: to.t, w: to.w, h: to.h, i: to.i, c: 0 }; // c = Zeitpunkt des Klicks; ein Klick erlaubt ein Gleiten
  }
  /* REVEAL (seit 2.108.0): Bereich «von oben» ein- bzw. ausblenden – gleiche Dauer und Kurve wie Tab-Linie und Segment-Markierung (320 ms).
     Die Höhe des Bereichs wächst bzw. schrumpft, die Inhalte darunter gleiten mit (statt zu springen); der Inhalt sitzt dabei unten im
     Bereich (flex-end) und erscheint so von oben. Zusätzlich Deckkraft. Kein transform an den Klickzielen (Firefox).
     Keine Bewegung (sofort) bei «Bewegung reduzieren», schwachen Geräten, erkanntem Ruckeln oder unsichtbarem Bereich.
     BACKWARD COMPATIBILITY: Endzustand ist immer das hidden-Attribut wie bisher. */
  function reveal(el, show) {
    if (!el) return;
    var want = !show;                                   // Ziel für das hidden-Attribut
    var now = el._rv ? el._rvTo : el.hidden;            // aktueller bzw. bereits angesteuerter Zustand
    if (now === want) return;
    var h0 = null;
    if (el._rv) { h0 = el.offsetHeight; var old = el._rv; el._rv = null; try { old.cancel(); } catch (e) { /* ignorieren */ } } // Richtungswechsel mitten im Gleiten: ab aktueller Höhe weiter
    var parentVis = el.parentNode && el.parentNode.offsetParent !== null;
    if (!el._rvSeen || !parentVis || weak() || !Element.prototype.animate || (!show && el.offsetParent === null)) { el._rvSeen = true; clean(el); el.hidden = want; return; }
    el.hidden = false; clean(el);
    var cs = window.getComputedStyle(el), h = el.offsetHeight, mt = cs.marginTop, mb = cs.marginBottom;
    var shut = { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }, open = { height: h + 'px', marginTop: mt, marginBottom: mb, opacity: 1 };
    // Seit 2.109.0 (für TSU_TABS.fly): Lage der Knöpfe im offenen Zustand und Weg, um den der Inhalt darunter wandert
    try { el._rvRects = Array.prototype.map.call(el.querySelectorAll('.btn'), function (x) { return x.getBoundingClientRect(); }); el._rvShift = h + (parseFloat(mt) || 0) + (parseFloat(mb) || 0); } catch (e) { el._rvRects = null; el._rvShift = 0; }
    var from = show ? shut : open;
    if (h0 !== null && h > 0) { var f = Math.max(0, Math.min(1, h0 / h)); from = { height: h0 + 'px', marginTop: 'calc(' + mt + ' * ' + f + ')', marginBottom: 'calc(' + mb + ' * ' + f + ')', opacity: f }; }
    el.style.overflow = 'hidden'; el.style.alignItems = 'flex-end'; el.style.alignContent = 'flex-end';
    var a;
    try { a = el.animate([from, show ? open : shut], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' }); } catch (e) { a = null; }
    if (!a) { clean(el); el.hidden = want; return; }
    el._rv = a; el._rvTo = want;
    a.onfinish = function () { if (el._rv !== a) return; el._rv = null; clean(el); el.hidden = want; };
    // oncancel bewusst ohne Wirkung: der Abbruch kommt nur von einer neueren Animation, die Stile und Endzustand selbst setzt
  }
  function clean(el) { el.style.overflow = ''; el.style.alignItems = ''; el.style.alignContent = ''; }
  /* FLUG (seit 2.109.0): Ein Knopf «schwebt» in einem Bogen von einer Lage zur anderen – zeigt, wohin die Erstellen-Funktion beim Reiterwechsel
     wandert («+ Neu» der Team-Ablage ⇄ «+ Neue Terminsuche» / «+ Neue Umfrage» oben). Geflogen wird mit Stellvertretern (aria-hidden, kein Klickziel,
     position:fixed über der Seite); die echten Knöpfe bleiben an ihrem Platz und werden erst bei der Landung eingeblendet (kein transform an Klickzielen, Firefox).
     list: [{ from: Rect, to: Rect, a: Text am Start, b: Text am Ziel, fs: Schriftgrösse Start, ts: Schriftgrösse Ziel, fr/tr: Eckenradius }].
     Bahn: quadratische Bézier-Kurve mit Scheitel über Start und Ziel (Bogen nach oben), 16 Stützpunkte; Grösse, Ecken und Beschriftung gehen fliessend über.
     Dauer 400 ms mit derselben Kurve wie die übrigen Bewegungen. Rückgabe false = nicht geflogen (Bewegung reduziert, schwaches Gerät, Ruckeln, kein WAAPI). */
  var FLY_MS = 400;
  function fly(list) {
    if (weak() || !window.Element || !Element.prototype.animate || !list || !list.length) return false;
    var vw = window.innerWidth || document.documentElement.clientWidth, ok = false;
    list.forEach(function (it) {
      var f = it.from, t = it.to; if (!f || !t || !f.width || !t.width) return;
      var sx = f.left + f.width / 2, sy = f.top + f.height / 2, tx = t.left + t.width / 2, ty = t.top + t.height / 2;
      // Scheitelpunkt: über dem höheren der beiden Punkte, waagrecht näher am unteren – der Knopf steigt zuerst und schwenkt dann hinüber
      var lowX = sy > ty ? sx : tx, highX = sy > ty ? tx : sx, top = Math.min(sy, ty), rise = Math.min(90, Math.max(36, Math.abs(sy - ty) * 0.45));
      var cx = lowX + (highX - lowX) * 0.3, cy = Math.max(12 + Math.max(f.height, t.height) / 2, top - rise);
      var N = 16, kf = [], i, u, x, y, w, h;
      for (i = 0; i <= N; i++) {
        u = i / N; x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * tx; y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ty;
        w = f.width + (t.width - f.width) * u; h = f.height + (t.height - f.height) * u;
        x = Math.max(w / 2, Math.min(vw - w / 2, x));
        kf.push({ transform: 'translate(' + (x - w / 2).toFixed(1) + 'px,' + (y - h / 2).toFixed(1) + 'px)', width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px', borderRadius: ((it.fr || 15) + ((it.tr || 15) - (it.fr || 15)) * u).toFixed(1) + 'px' });
      }
      var g = document.createElement('span'), a = document.createElement('span'), b = document.createElement('span');
      g.className = 'tsu-fly'; g.setAttribute('aria-hidden', 'true');
      a.textContent = it.a || ''; b.textContent = it.b || ''; if (it.fs) a.style.fontSize = it.fs; if (it.ts) b.style.fontSize = it.ts;
      g.appendChild(a); g.appendChild(b); document.body.appendChild(g);
      var gone = false, rm = function () { if (gone) return; gone = true; if (g.parentNode) g.parentNode.removeChild(g); };
      try {
        var opt = { duration: FLY_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }, an = g.animate(kf, opt);
        a.animate([{ opacity: 1 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], { duration: FLY_MS, fill: 'forwards' });
        b.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: FLY_MS, fill: 'forwards' });
        an.onfinish = rm; an.oncancel = rm; setTimeout(rm, FLY_MS + 250); ok = true;
      } catch (e) { rm(); }
    });
    return ok;
  }
  /** Echten Knopf bis zur Landung des Stellvertreters unsichtbar halten (ms = Dauer; land = false: bis zum Ende unsichtbar, z. B. beim Abflug). */
  function flyHide(el, ms, land) {
    try { el.animate(land === false ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: 0.92 }, { opacity: 1 }], { duration: ms || FLY_MS, fill: 'none' }); } catch (e) { /* bleibt sichtbar */ }
  }
  window.TSU_TABS = { sync: sync, watch: watch, seg: seg, reveal: reveal, fly: fly, flyHide: flyHide, FLY_MS: FLY_MS };
  /* Seit 2.108.0: Im Dashboard (Konto) bleibt der Platz der Bildlaufleiste reserviert. Sonst rutscht die zentrierte Seite um die halbe Breite
     der Leiste (z. B. 7.5 px), sobald ein Reiter höher als das Fenster ist (gemeldet: «Einstellungen» gegenüber «Teams»/«Mitglieder»).
     Betrifft nur sichtbare Bildlaufleisten (Windows, macOS mit Maus); bei überlagernden Leisten (macOS-Standard, iOS, Android) ohne Wirkung.
     BROWSER-KOMPATIBILITAET: scrollbar-gutter in Chromium 94+, Firefox 97+, Safari 18.2+; ältere Browser verhalten sich wie bisher. */
  function boot() { var b = document.querySelector('.dash-tabs'); if (b) { watch(b, 'dash'); document.documentElement.classList.add('tsu-gutter'); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* ------------------------------------------------------------------
 * Seit 2.135.0: Wartungshinweis (Ein/Aus im Backend mit Ablaufzeit).
 * Band ganz oben auf jeder Seite (über der Kopfzeile, im normalen Fluss – kein Overlay, verdeckt nie den Fokus),
 * mit Endzeit in Ortszeit und echtem Schliessen-Knopf. Kein Modal: blockiert keine Eingaben.
 * DATENSCHUTZ: Einzige Abfrage ist ein GET an die eigene Domain (api.notice) ohne Cookies, ohne Referrer, ohne Daten
 * aus der Seite; das URL-Fragment (Schlüssel) wird nie gesendet. Zustand nur im sessionStorage dieses Tabs:
 *   tsu_notice  = {u: Ablauf (Server-Sekunden, 0 = aus), d: Uhrabweichung ms, c: Prüfzeitpunkt}  → höchstens 1 Abfrage pro Minute
 *   tsu_notice_x = Ablauf des weggeklickten Hinweises → bleibt weg, bis die Wartung neu gesetzt wird.
 * Texte fest (DE, CH, FR, IT, EN) – nichts aus der Serverantwort wird als HTML ausgegeben.
 * BROWSER-KOMPATIBILITAET: nur fetch/sessionStorage/Intl (Chromium, Firefox, Safari inkl. iOS); Fehler → kein Hinweis.
 * BACKWARD COMPATIBILITY: ohne Backend-Eintrag oder bei älterem Server (Aufgabe fehlt → Fehler) erscheint nichts.
 * ------------------------------------------------------------------ */
(function () {
  'use strict';
  if (window.TSU_NOTICE) return;
  window.TSU_NOTICE = true;

  var TX = {
    de: { t: 'Wartungsarbeiten', b: 'Bis ca. {t} Uhr kann es zu kurzen Unterbrüchen kommen. Falls etwas nicht klappt, versuche es in ein paar Minuten nochmals.', x: 'Hinweis schliessen', loc: 'de-CH' },
    ch: { t: 'Wartigsarbeite', b: 'Bis öppe {t} cha s zu churze Unterbrüch cho. Wenn öppis nöd klappt, probier s in es paar Minute nomal.', x: 'Hiiwis schliesse', loc: 'de-CH' },
    fr: { t: 'Maintenance en cours', b: 'Jusqu’à {t} environ, de brèves interruptions sont possibles. Si quelque chose ne fonctionne pas, réessaie dans quelques minutes.', x: 'Fermer l’avis', loc: 'fr-CH' },
    it: { t: 'Manutenzione in corso', b: 'Fino alle {t} circa potrebbero verificarsi brevi interruzioni. Se qualcosa non funziona, riprova tra qualche minuto.', x: 'Chiudi l’avviso', loc: 'it-CH' },
    en: { t: 'Maintenance in progress', b: 'Until about {t}, there may be brief interruptions. If something doesn’t work, try again in a few minutes.', x: 'Dismiss notice', loc: 'en-GB' }
  };
  var K = 'tsu_notice', KX = 'tsu_notice_x', EVERY = 60000;

  /* Pfad der Website aus der eigenen Skriptadresse (…/media/com_terminsuche/…): gilt für alle 5 Domains und Unterverzeichnis-Installationen. */
  var me = document.currentScript && document.currentScript.src || '';
  var cut = me.indexOf('/media/com_terminsuche/');
  if (cut < 0) return;
  var api = me.slice(0, cut) + '/index.php?option=com_terminsuche&task=api.notice&format=raw';

  function ss(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* gesperrter Speicher: ohne Merken */ }
    return null;
  }
  function lang() {
    var box = document.getElementById('tsLang'), c = box && box.dataset.cur;
    if (c && TX[c]) return c;
    var h = (document.documentElement.getAttribute('lang') || 'de').toLowerCase();
    if (h === 'de-ch') return 'ch';
    h = h.slice(0, 2);
    return TX[h] ? h : 'de';
  }
  function fmt(ms, l) {
    var d = new Date(ms), now = new Date(), o = { hour: '2-digit', minute: '2-digit' };
    if (d.toDateString() !== now.toDateString()) { o.day = 'numeric'; o.month = 'numeric'; }
    try { return new Intl.DateTimeFormat(TX[l].loc, o).format(d); } catch (e) { return d.toLocaleTimeString(); }
  }

  var el = null, endMs = 0, timer = 0, uKey = 0;

  function svg(paths, cls) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); s.setAttribute('class', cls);
    paths.forEach(function (p) { var e = document.createElementNS(ns, 'path'); e.setAttribute('d', p); s.appendChild(e); });
    return s;
  }
  function text() {
    if (!el) return;
    var l = lang(), x = TX[l];
    el.querySelector('.tsu-notice-t').textContent = x.t;
    el.querySelector('.tsu-notice-b').textContent = ' ' + x.b.replace('{t}', fmt(endMs, l));
    var btn = el.querySelector('.tsu-notice-x');
    btn.setAttribute('aria-label', x.x); btn.title = x.x;
    el.setAttribute('aria-label', x.t);
  }
  /* Scroller der Seite: auf den Werkzeugseiten ist <body> selbst der Scroll-Container (overflow-x:hidden). */
  function scroller() {
    var b = document.body, r = document.scrollingElement || document.documentElement;
    return b && b.scrollTop > 0 ? b : r;
  }
  function show() {
    if (el || !document.body) { text(); return; }
    el = document.createElement('section');
    el.className = 'tsu-notice';
    el.setAttribute('role', 'status'); /* höflich angesagt, raubt keinen Fokus */
    var w = document.createElement('div'); w.className = 'tsu-notice-in';
    w.appendChild(svg(['M14.7 6.3a4 4 0 0 0-5.4 5.2L3.6 17.2a1.6 1.6 0 0 0 2.3 2.3l5.7-5.7a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.1-.6-.6-2.1z'], 'tsu-notice-ic'));
    var p = document.createElement('p'); p.className = 'tsu-notice-txt';
    var t = document.createElement('strong'); t.className = 'tsu-notice-t';
    var b = document.createElement('span'); b.className = 'tsu-notice-b';
    p.appendChild(t); p.appendChild(b); w.appendChild(p);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'tsu-notice-x';
    x.appendChild(svg(['M6 6l12 12', 'M18 6L6 18'], 'tsu-notice-xi'));
    x.addEventListener('click', function () {
      ss(KX, String(uKey));
      /* Fokus nicht ins Leere fallen lassen: auf den Seitenanfang (Hauptinhalt) setzen, ohne zu scrollen */
      var next = document.querySelector('main, [role=main], header, .container-header') || document.body;
      hide();
      if (next && next.focus) { if (!next.hasAttribute('tabindex')) next.setAttribute('tabindex', '-1'); try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); } }
    });
    w.appendChild(x); el.appendChild(w);
    text();
    /* Einfügen ganz oben, aber nach einem allfälligen Sprunglink («Zum Inhalt»), damit dieser der erste Tabstopp bleibt */
    var ref = document.body.firstChild;
    while (ref && (ref.nodeType !== 1 || ref.id === 'particleCanvas' || (ref.tagName === 'A' && /^#/.test(ref.getAttribute('href') || '')))) ref = ref.nextSibling;
    var sc = scroller(), before = sc.scrollTop;
    document.body.insertBefore(el, ref);
    /* Kein Springen des Inhalts: Browser ohne Scroll-Verankerung (Safari) gleichen wir selbst aus */
    if (before > 0 && sc.scrollTop === before) sc.scrollTop = before + el.offsetHeight;
  }
  function hide() {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (el && el.parentNode) el.parentNode.removeChild(el);
    el = null;
  }
  function apply(u, drift) {
    uKey = u;
    if (!u) { hide(); return; }
    endMs = u * 1000 + drift;
    var left = endMs - Date.now();
    if (left <= 0 || ss(KX) === String(u)) { hide(); return; }
    show();
    if (timer) clearTimeout(timer);
    timer = setTimeout(hide, Math.min(left, 2147483000)); /* erlischt pünktlich auch ohne neue Abfrage */
  }
  /* force = Zeitgeber-Takt (alle 60 s): immer neu abfragen. Sonst läge der Zwischenspeicher knapp unter 60 s alt und der Takt würde ihn noch einmal nutzen –
     eine Änderung im Backend käme erst nach bis zu 2 Minuten an (auf dem Testserver mit 2.135.0 beobachtet). Seitenaufrufe und Tab-Rückkehr nutzen den Zwischenspeicher weiterhin (höchstens 1 Abfrage pro Minute). */
  function check(force) {
    var st = null;
    try { st = JSON.parse(ss(K) || 'null'); } catch (e) { st = null; }
    if (!force && st && typeof st.c === 'number' && Date.now() - st.c < EVERY && Date.now() >= st.c) { apply(+st.u || 0, +st.d || 0); return; }
    if (!window.fetch) return;
    fetch(api, { method: 'GET', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || typeof j.now !== 'number') return;
        var u = j.active === true && typeof j.until === 'number' && j.until > j.now ? Math.floor(j.until) : 0;
        var drift = Date.now() - j.now * 1000; /* Uhr des Geräts gegenüber Server */
        ss(K, JSON.stringify({ u: u, d: drift, c: Date.now() }));
        apply(u, drift);
      })
      .catch(function () { /* Server nicht erreichbar (z. B. mitten in der Wartung): bisherigen Zustand behalten */ });
  }

  /* Sprachwechsel ohne Neuladen (Werkzeuge): Text mitziehen */
  var mark = window.tsuLangMark;
  if (typeof mark === 'function') window.tsuLangMark = function (l) { var r = mark.apply(this, arguments); text(); return r; };

  function start() {
    check();
    setInterval(function () { if (!document.hidden) check(true); }, EVERY);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
