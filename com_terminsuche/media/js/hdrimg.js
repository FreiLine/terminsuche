// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/* Header-Bild für Umfragen (seit 2.111.0) – hochladen, frei zuschneiden, verkleinern.
 *
 * ZERO-KNOWLEDGE / DATENSPARSAMKEIT: Das Bild wird nur im Browser verarbeitet. Das Original verlässt das Gerät nie; gespeichert wird
 * ausschliesslich der zugeschnittene, verkleinerte Ausschnitt als data:-URL im verschlüsselten Umfrage-Block (wie die Bilder der Bildfragen).
 * Das Original bleibt nur im Arbeitsspeicher dieser Seite (für «Zuschnitt ändern») und ist nach dem Neuladen weg.
 *
 * GRÖSSE (Entscheid des Nutzers): ohne Premium höchstens 300 KB, längste Seite 1600 px; mit Premium höchstens 1 MB, 2400 px.
 * Kodiert wird als WebP (wo der Browser es kann), sonst JPEG. Die Qualität sinkt stufenweise (0.88 … 0.6), danach die Auflösung,
 * bis das Ergebnis passt. 1600 px reichen für die Formularbreite auf Retina-Bildschirmen.
 *
 * BROWSER-KOMPATIBILITAET: Dateiwahl über echte Schaltfläche + input.click() (kein unsichtbares Overlay-Feld). Zuschneiden mit Pointer
 * Events (Maus, Finger, Stift; setPointerCapture) und Tastatur. Dialog = <dialog>.showModal() (Chromium, Firefox ≥ 98, Safari ≥ 15.4).
 * Safari kann kein WebP kodieren → JPEG. Kein transform an Klickzielen; der Rahmen bewegt sich nur beim Ziehen unter dem Zeiger mit.
 *
 * Die Anwendung (survey.js) übergibt einen «Host» mit: t(k,vars), esc(s), get(), set(h|null), unlocked(), toast(msg).
 */
(function () {
  'use strict';
  var FREE = { side: 1600, bytes: 300 * 1024 }, PRO = { side: 2400, bytes: 1024 * 1024 };
  var MAX_FILE = 25 * 1024 * 1024, MAX_CHARS = 1420000, MIN_OUT = 200, MIN_BOX = 40;
  var RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/]+=*$/;
  var RATIOS = [['free', 0], ['4:1', 4], ['3:1', 3], ['16:9', 16 / 9], ['1:1', 1], ['orig', -1]];
  var orig = null; // { url, name } – Original nur im Arbeitsspeicher (für «Zuschnitt ändern»)

  function bytesOf(u) { var i = String(u || '').indexOf(','); if (i < 0) return 0; var b = u.length - i - 1; return Math.floor(b * 3 / 4) - (u.slice(-2) === '==' ? 2 : u.slice(-1) === '=' ? 1 : 0); }
  /* LEGACY NORMALIZATION / Validierung des gespeicherten Felds «header»: {img: data:-URL, w, h, alt?}. Alles andere → null. */
  function valid(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
    if (typeof h.img !== 'string' || h.img.length > MAX_CHARS || !RE.test(h.img)) return null;
    var w = h.w, ht = h.h; if (!Number.isInteger(w) || !Number.isInteger(ht) || w < 1 || ht < 1 || w > 4000 || ht > 4000) return null;
    var o = { img: h.img, w: w, h: ht }, alt = typeof h.alt === 'string' ? h.alt.trim().slice(0, 200) : '';
    if (alt) o.alt = alt;
    return o;
  }

  /* ---------- Kodieren ---------- */
  var webpOk = null;
  function canWebp() {
    if (webpOk === null) { try { var c = document.createElement('canvas'); c.width = c.height = 1; webpOk = c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { webpOk = false; } }
    return webpOk;
  }
  function toBlob(c, type, q) { return new Promise(function (res) { try { c.toBlob(function (b) { res(b); }, type, q); } catch (e) { res(null); } }); }
  function blobUrl(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(b); }); }
  async function encode(img, crop, budget) {
    var type = canWebp() ? 'image/webp' : 'image/jpeg', side = budget.side;
    for (var round = 0; round < 6; round++) {
      var s = Math.min(1, side / Math.max(crop.w, crop.h)), cw = Math.max(1, Math.round(crop.w * s)), ch = Math.max(1, Math.round(crop.h * s));
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); } // JPEG kennt keine Transparenz
      x.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, cw, ch);
      var qs = [0.88, 0.82, 0.75, 0.68, 0.6];
      for (var i = 0; i < qs.length; i++) {
        var b = await toBlob(c, type, qs[i]);
        if (!b) break;
        if (b.type !== type) { if (type === 'image/webp') { webpOk = false; type = 'image/jpeg'; round--; break; } else break; }
        if (b.size <= budget.bytes) { var u = await blobUrl(b); if (RE.test(u) && u.length <= MAX_CHARS) return { img: u, w: cw, h: ch }; }
      }
      side = Math.round(Math.max(cw, ch) * 0.82);
      if (side < 480) break;
    }
    throw fail('big');
  }
  function fail(c) { var e = new Error(c); e.code = c; return e; }
  function loadImg(url) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { if (im.naturalWidth && im.naturalHeight) res(im); else rej(fail('type')); };
      im.onerror = function () { rej(fail('type')); };
      im.src = url;
    });
  }
  /* Vorhandenes Bild auf ein Budget verkleinern (z. B. «Auf 300 KB verkleinern»). */
  async function shrink(h, budget) {
    var im = await loadImg(h.img);
    var r = await encode(im, { x: 0, y: 0, w: im.naturalWidth, h: im.naturalHeight }, budget);
    if (h.alt) r.alt = h.alt;
    return r;
  }

  /* ---------- Zuschneide-Dialog ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] === false || attrs[k] == null) return; if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); });
    (kids || []).forEach(function (k) { if (k) e.appendChild(k); });
    return e;
  }
  function crop(H, url, budget, back) {
    var t = H.t;
    return new Promise(function (resolve) {
      loadImg(url).then(function (im) {
        var W = im.naturalWidth, Hh = im.naturalHeight, ratio = 4, box = null, done = false;
        var minS = Math.max(16, Math.min(W, Hh) * 0.04);
        // Rahmen in Pixeln des Originals
        function fit(r, cx, cy) {
          if (r === -1) return { x: 0, y: 0, w: W, h: Hh };
          var w = W, h = Hh;
          if (r > 0) { w = Math.min(W, Hh * r); h = w / r; } else if (box) { return box; }
          cx = cx == null ? W / 2 : cx; cy = cy == null ? Hh / 2 : cy;
          return clampMove({ x: cx - w / 2, y: cy - h / 2, w: w, h: h });
        }
        function clampMove(b) { b.x = Math.max(0, Math.min(W - b.w, b.x)); b.y = Math.max(0, Math.min(Hh - b.h, b.y)); return b; }
        var chips = el('div', { class: 'hdr-ratios', role: 'radiogroup', 'aria-label': t('hdrRatio') });
        RATIOS.forEach(function (r) {
          var lbl = r[0] === 'free' ? t('hdrFree') : r[0] === '4:1' ? t('hdrBanner') : r[0] === 'orig' ? t('hdrOrig') : r[0];
          var b = el('button', { type: 'button', role: 'radio', class: 'hdr-chip', 'data-r': r[0], 'aria-checked': String(r[1] === ratio), text: lbl });
          chips.appendChild(b);
        });
        var img = el('img', { class: 'hdr-src', alt: '', draggable: 'false' }); img.src = url;
        var frame = el('div', { class: 'hdr-frame' }, [img]);
        var cbox = el('div', { class: 'hdr-crop', tabindex: '0', role: 'group', 'aria-label': t('hdrCropAria'), 'aria-describedby': 'hdrDlgHint' });
        ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(function (k) { cbox.appendChild(el('span', { class: 'hdr-h hdr-h-' + k, 'data-h': k, 'aria-hidden': 'true' })); });
        cbox.appendChild(el('span', { class: 'hdr-grid', 'aria-hidden': 'true' }));
        frame.appendChild(cbox);
        var out = el('p', { class: 'hint hdr-out', 'aria-live': 'polite' });
        var err = el('p', { class: 'pro-note warn', role: 'alert', hidden: true });
        var bOk = el('button', { type: 'button', class: 'btn btn-accent btn-sm', 'data-act': 'ok', text: t('hdrApply') });
        var bNo = el('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-act': 'cancel', text: t('hdrCancel') });
        var card = el('div', { class: 'sum-card hdr-card' }, [
          el('h2', { id: 'hdrDlgH', text: t('hdrDlgH') }),
          el('p', { class: 'hint', id: 'hdrDlgHint', text: t('hdrDlgHint') }),
          chips, el('div', { class: 'hdr-stage' }, [frame]), out, err,
          el('div', { class: 'row hdr-acts' }, [bNo, bOk])
        ]);
        var dlg = el('dialog', { class: 'hdr-dlg', 'aria-labelledby': 'hdrDlgH' }, [card]);
        document.body.appendChild(dlg);

        function scale() { return img.clientWidth / W || 1; }
        function draw() {
          var s = scale();
          cbox.style.left = (box.x * s) + 'px'; cbox.style.top = (box.y * s) + 'px';
          cbox.style.width = (box.w * s) + 'px'; cbox.style.height = (box.h * s) + 'px';
          cbox.classList.toggle('hdr-locked', ratio !== 0);
          var k = Math.min(1, budget.side / Math.max(box.w, box.h));
          out.textContent = t('hdrOut', { w: Math.round(box.w * k), h: Math.round(box.h * k) });
        }
        function setRatio(key) {
          var r = RATIOS.filter(function (x) { return x[0] === key; })[0]; if (!r) return;
          // «Frei»: Rahmen bleibt, Format offen · «Original»: ganzes Bild, Format des Bildes gesperrt · sonst festes Format um die bisherige Mitte
          if (r[1] === 0) ratio = 0;
          else if (r[1] === -1) { ratio = W / Hh; box = fit(-1); }
          else { ratio = r[1]; box = fit(r[1], box ? box.x + box.w / 2 : null, box ? box.y + box.h / 2 : null); }
          Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute('aria-checked', String(c.dataset.r === key)); });
          draw();
        }
        box = fit(ratio);

        /* Ziehen: Verschieben (Fläche) oder Grösse (Griffe). Gegenüberliegende Ecke/Kante bleibt fest. */
        var drag = null;
        function resizeTo(h, px, py) {
          var b = drag.b, ax = h.indexOf('w') >= 0 ? b.x + b.w : b.x, ay = h.indexOf('n') >= 0 ? b.y + b.h : b.y;
          var useX = h.indexOf('e') >= 0 || h.indexOf('w') >= 0, useY = h.indexOf('n') >= 0 || h.indexOf('s') >= 0;
          var dirX = h.indexOf('w') >= 0 ? -1 : 1, dirY = h.indexOf('n') >= 0 ? -1 : 1;
          var maxW = dirX > 0 ? W - ax : ax, maxH = dirY > 0 ? Hh - ay : ay;
          var w = useX ? Math.max(minS, Math.min(maxW, (px - ax) * dirX)) : b.w, hh = useY ? Math.max(minS, Math.min(maxH, (py - ay) * dirY)) : b.h;
          if (ratio) {
            if (useX && useY) { w = Math.max(w, hh * ratio); } else if (useY) { w = hh * ratio; }
            w = Math.min(w, maxW, maxH * ratio); hh = w / ratio;
            if (!useX) { // nur oben/unten gezogen: waagrecht um die Mitte
              var cx = b.x + b.w / 2; w = Math.min(w, 2 * Math.min(cx, W - cx)); hh = w / ratio;
              box = { x: cx - w / 2, y: dirY > 0 ? ay : ay - hh, w: w, h: hh }; return;
            }
            if (!useY) { var cy = b.y + b.h / 2; hh = Math.min(hh, 2 * Math.min(cy, Hh - cy)); w = hh * ratio; box = { x: dirX > 0 ? ax : ax - w, y: cy - hh / 2, w: w, h: hh }; return; }
          }
          box = { x: useX ? (dirX > 0 ? ax : ax - w) : b.x, y: useY ? (dirY > 0 ? ay : ay - hh) : b.y, w: w, h: hh };
        }
        function pt(e) { var r = img.getBoundingClientRect(), s = scale(); return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
        cbox.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return;
          var h = e.target.dataset && e.target.dataset.h; var p = pt(e);
          drag = { h: h || '', p0: p, b: { x: box.x, y: box.y, w: box.w, h: box.h }, id: e.pointerId };
          try { cbox.setPointerCapture(e.pointerId); } catch (x) { /* ignorieren */ }
          cbox.classList.add('hdr-drag'); e.preventDefault();
        });
        cbox.addEventListener('pointermove', function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          var p = pt(e);
          if (!drag.h) box = clampMove({ x: drag.b.x + p.x - drag.p0.x, y: drag.b.y + p.y - drag.p0.y, w: drag.b.w, h: drag.b.h });
          else { // relativ zum Griff: kein Sprung beim Anfassen, egal wo der Griff getroffen wurde
            var b0 = drag.b, ex = drag.h.indexOf('w') >= 0 ? b0.x : b0.x + b0.w, ey = drag.h.indexOf('n') >= 0 ? b0.y : b0.y + b0.h;
            resizeTo(drag.h, ex + p.x - drag.p0.x, ey + p.y - drag.p0.y);
          }
          draw();
        });
        function endDrag(e) { if (!drag || (e && e.pointerId !== drag.id)) return; drag = null; cbox.classList.remove('hdr-drag'); }
        cbox.addEventListener('pointerup', endDrag); cbox.addEventListener('pointercancel', endDrag);
        cbox.addEventListener('keydown', function (e) {
          var k = e.key, st = Math.max(1, Math.round(Math.min(W, Hh) * 0.01)) * (e.altKey ? 5 : 1), dx = k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, dy = k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0;
          if (!dx && !dy) return;
          e.preventDefault();
          if (e.shiftKey) { drag = { b: { x: box.x, y: box.y, w: box.w, h: box.h } }; resizeTo('se', box.x + box.w + dx, box.y + box.h + (ratio ? dx / ratio : dy)); drag = null; }
          else box = clampMove({ x: box.x + dx, y: box.y + dy, w: box.w, h: box.h });
          draw();
        });
        chips.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) setRatio(b.dataset.r); });
        chips.addEventListener('keydown', function (e) { // Pfeiltasten in der Format-Auswahl (Radiogruppe)
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
          var l = Array.prototype.slice.call(chips.children), i = l.indexOf(document.activeElement); if (i < 0) return;
          e.preventDefault(); var n = l[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? l.length - 1 : 1)) % l.length]; n.focus(); setRatio(n.dataset.r);
        });
        function rove() { Array.prototype.forEach.call(chips.children, function (c) { c.tabIndex = c.getAttribute('aria-checked') === 'true' ? 0 : -1; }); }
        chips.addEventListener('click', rove); chips.addEventListener('keyup', rove);
        function finish(v) {
          if (done) return; done = true;
          try { dlg.close(); } catch (e) { /* ignorieren */ }
          if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
          window.removeEventListener('resize', draw);
          try { if (back && back.focus) back.focus(); } catch (e) { /* ignorieren */ }
          resolve(v);
        }
        bNo.addEventListener('click', function () { finish(null); });
        dlg.addEventListener('cancel', function (e) { e.preventDefault(); finish(null); });
        bOk.addEventListener('click', async function () {
          var k = Math.min(1, budget.side / Math.max(box.w, box.h));
          if (Math.max(box.w, box.h) * k < MIN_OUT && Math.max(W, Hh) >= MIN_OUT) { err.textContent = t('hdrErrSmall'); err.hidden = false; return; }
          bOk.disabled = bNo.disabled = true; bOk.textContent = t('hdrBusy'); err.hidden = true;
          try { var r = await encode(im, { x: Math.round(box.x), y: Math.round(box.y), w: Math.max(1, Math.round(box.w)), h: Math.max(1, Math.round(box.h)) }, budget); finish(r); }
          catch (x) { err.textContent = t('hdrErrBig'); err.hidden = false; bOk.disabled = bNo.disabled = false; bOk.textContent = t('hdrApply'); }
        });
        window.addEventListener('resize', draw);
        try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
        var go = function () { setRatio('4:1'); rove(); var c = chips.querySelector('[aria-checked="true"]'); if (c) c.focus(); };
        if (img.complete && img.clientWidth) go(); else img.addEventListener('load', go, { once: true });
      }, function () { H.toast(t('hdrErrType')); resolve(null); });
    });
  }

  /* ---------- Bereich im Editor ---------- */
  function budgetFor(H) { return H.unlocked() ? PRO : FREE; }
  function kb(n) { return Math.max(1, Math.round(n / 1024)); }
  function render(H, box) {
    if (!box) return;
    var t = H.t, esc = H.esc, h = valid(H.get()), s = '';
    if (!h) {
      s = '<button type="button" class="hdr-add" data-hdr="pick"><span class="tsi tsi-image" aria-hidden="true"></span><span>' + esc(t('hdrAdd')) + '</span></button>' +
        '<p class="hint">' + esc(t('hdrHint')) + '</p>';
    } else {
      var big = bytesOf(h.img) > FREE.bytes && !H.unlocked();
      s = '<figure class="hdr-prev"><img src="' + esc(h.img) + '" width="' + h.w + '" height="' + h.h + '" alt="' + esc(h.alt || '') + '"></figure>' +
        '<p class="hint hdr-meta">' + esc(t('hdrMeta', { w: h.w, h: h.h, kb: kb(bytesOf(h.img)) })) + '</p>' +
        (big ? '<div class="pro-note warn hdr-big" role="alert"><span>' + esc(t('hdrBigWarn')) + '</span> <button type="button" class="btn btn-sm" data-hdr="shrink">' + esc(t('hdrShrink')) + '</button></div>' : '') +
        '<div class="row hdr-acts">' +
        '<button type="button" class="btn btn-sm" data-hdr="recrop"><span class="tsi tsi-crop" aria-hidden="true"></span>' + esc(t('hdrRecrop')) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-hdr="pick">' + esc(t('hdrReplace')) + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-hdr="remove">' + esc(t('hdrRemove')) + '</button></div>' +
        '<div class="field hdr-alt"><label for="hdrAlt">' + esc(t('hdrAltL')) + '</label><input type="text" id="hdrAlt" maxlength="200" autocomplete="off" value="' + esc(h.alt || '') + '" aria-describedby="hdrAltHint">' +
        '<span class="hint" id="hdrAltHint">' + esc(t('hdrAltHint')) + '</span></div>';
    }
    s += '<p class="hint hdr-nosave">' + esc(t('hdrNoSave')) + '</p>' +
      '<input type="file" id="hdrFile" hidden accept="image/jpeg,image/png,image/webp,image/gif,image/avif">';
    box.innerHTML = s;
    if (box.__hdrW) { box.__hdrH = H; return; }
    box.__hdrW = true; box.__hdrH = H;
    box.addEventListener('click', async function (e) {
      var HH = box.__hdrH, b = e.target.closest('[data-hdr]'); if (!b) return;
      var act = b.dataset.hdr, cur = valid(HH.get());
      if (act === 'pick') { var fi = box.querySelector('#hdrFile'); if (fi) { fi.value = ''; fi.click(); } return; }
      if (act === 'remove') { HH.set(null); if (orig) { try { URL.revokeObjectURL(orig.url); } catch (x) { /* ignorieren */ } orig = null; } render(HH, box); HH.toast(HH.t('hdrRemoved')); var a = box.querySelector('[data-hdr="pick"]'); if (a) a.focus(); return; }
      if (act === 'recrop' && cur) {
        var r = await crop(HH, orig ? orig.url : cur.img, budgetFor(HH), b);
        if (r) { if (cur.alt) r.alt = cur.alt; HH.set(r); render(HH, box); focusAfter(box); }
        return;
      }
      if (act === 'shrink' && cur) {
        b.disabled = true;
        try { HH.set(await shrink(cur, FREE)); } catch (x) { HH.toast(HH.t('hdrErrBig')); }
        render(HH, box); focusAfter(box);
      }
    });
    box.addEventListener('input', function (e) {
      if (e.target.id !== 'hdrAlt') return;
      var HH = box.__hdrH, cur = valid(HH.get()); if (!cur) return;
      var v = e.target.value.slice(0, 200); if (v.trim()) cur.alt = v; else delete cur.alt; HH.set(cur, true);
    });
    box.addEventListener('change', async function (e) {
      if (e.target.id !== 'hdrFile' || !e.target.files || !e.target.files[0]) return;
      var HH = box.__hdrH, f = e.target.files[0], cur = valid(HH.get());
      e.target.value = ''; // dieselbe Datei kann erneut gewählt werden
      if (f.size > MAX_FILE) { HH.toast(HH.t('hdrErrSize')); return; }
      if (!/^image\//.test(f.type || 'image/')) { HH.toast(HH.t('hdrErrType')); return; }
      var url = URL.createObjectURL(f);
      var r = await crop(HH, url, budgetFor(HH), box.querySelector('[data-hdr="pick"]'));
      if (!r) { URL.revokeObjectURL(url); return; }
      if (orig) { try { URL.revokeObjectURL(orig.url); } catch (x) { /* ignorieren */ } }
      orig = { url: url, name: f.name };
      if (cur && cur.alt) r.alt = cur.alt;
      HH.set(r); render(HH, box); focusAfter(box);
    });
  }
  function focusAfter(box) { var b = box.querySelector('[data-hdr="recrop"]'); if (b) try { b.focus(); } catch (e) { /* ignorieren */ } }
  function reset() { if (orig) { try { URL.revokeObjectURL(orig.url); } catch (e) { /* ignorieren */ } orig = null; } }

  window.TSU_HDR = { FREE: FREE, PRO: PRO, valid: valid, bytes: bytesOf, render: render, reset: reset, shrink: shrink,
    _test: { encode: encode, crop: crop, loadImg: loadImg } };
})();
