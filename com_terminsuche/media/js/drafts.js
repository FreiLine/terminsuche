// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/* Entwürfe (seit 2.99.0) – Terminsuchen und Umfragen als Entwurf speichern, später weiterbearbeiten und veröffentlichen.
 *
 * SPEICHERORT (verschlüsselt bzw. nur lokal, nie im Klartext auf dem Server):
 *  - Mit Konto: im verschlüsselten Konto-Tresor (optionales Feld «drafts»; auf allen Geräten verfügbar). Der Server sieht nur den
 *    verschlüsselten Tresor-Block wie bisher.
 *  - Ohne Konto: nur in diesem Browser (localStorage «tsu_drafts», wie die Vorlagen), nie auf dem Server.
 *  - Ein Entwurf ist KEINE Umfrage: Er erzeugt keinen Link, keine Server-Umfrage und wird erst mit «Erstellen» veröffentlicht.
 *    Nach dem Erstellen wird der zugehörige Entwurf automatisch gelöscht.
 *
 * BACKWARD COMPATIBILITY: Neues, optionales Tresorfeld «drafts». Fehlt es (alle bestehenden Konten), bleibt alles unverändert.
 * Ältere Programmversionen lassen unbekannte Tresorfelder unberührt (termin.js) bzw. kennen sie nicht; Umfragen, Links, API und
 * Datenformat der Umfragen ändern sich nicht. Grenzen: höchstens 20 Entwürfe, je Entwurf ≤ 40 000 Zeichen, im Tresor Summe ≤ 80 000
 * Zeichen (das Tresor-Limit des Servers von 256 KB gilt für Einträge, Branding und Entwürfe zusammen).
 *
 * Die Anwendungen (termin.js, survey.js) übergeben einen «Host» mit: kind, t(), lang(), user(), vaultList(), vaultSet(fn), capture(),
 * restore(entry), toast(). Hier steht nur die gemeinsame Logik und Darstellung (CSP-tauglich: keine Inline-Skripte/-Handler).
 */
(function () {
  'use strict';
  var KEY = 'tsu_drafts', OPEN_KEY = 'tsu_draft_open';
  var MAX = 20, MAX_ONE = 40000, MAX_SUM_VAULT = 80000, MAX_LOCAL = 300000;
  var ID_RE = /^[A-Za-z0-9_-]{12,32}$/;
  var LOCALE = { de: 'de-CH', ch: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' };
  var cur = {}; // kind → { id, src } des gerade bearbeiteten Entwurfs

  function newId() {
    var b = crypto.getRandomValues(new Uint8Array(12)), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + 'd';
  }
  function size(o) { try { return JSON.stringify(o).length; } catch (e) { return Infinity; } }

  /* Bereinigung: unbekannte oder defekte Einträge fallen einzeln weg, der Rest bleibt erhalten. */
  function clean(list) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (e) {
      if (out.length >= MAX || !e || typeof e !== 'object' || typeof e.id !== 'string' || !ID_RE.test(e.id) || seen[e.id]) return;
      if (e.kind !== 'termin' && e.kind !== 'survey') return;
      if (!e.d || typeof e.d !== 'object' || Array.isArray(e.d) || size(e.d) > MAX_ONE) return;
      seen[e.id] = 1;
      out.push({ id: e.id, kind: e.kind, title: String(e.title || '').slice(0, 120), t: +e.t > 0 ? +e.t : 0, d: e.d });
    });
    return out;
  }

  /* ---------- lokal (nur dieser Browser) ---------- */
  function localList() {
    try { return clean(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return []; }
  }
  function localWrite(list) {
    try {
      var s = JSON.stringify(list);
      if (s.length > MAX_LOCAL) return false;
      if (list.length) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }

  /* Alle Entwürfe einer Art (oder aller), neueste zuerst; src = 'acct' (Konto) oder 'local' (nur dieser Browser). */
  function all(host, kind) {
    var res = [], ids = {};
    var user = host.user();
    if (user) clean(host.vaultList()).forEach(function (e) { ids[e.id] = 1; res.push(Object.assign({ src: 'acct' }, e)); });
    localList().forEach(function (e) { if (!ids[e.id]) res.push(Object.assign({ src: 'local' }, e)); });
    return res.filter(function (e) { return !kind || e.kind === kind; }).sort(function (a, b) { return b.t - a.t; });
  }

  /* Speichern: mit Konto im Tresor (ein lokaler Entwurf gleicher ID wandert dabei ins Konto), sonst lokal.
     Rückgabe: { ok, where:'acct'|'local' } oder { ok:false, error:'empty'|'full'|'big'|'fail' } */
  async function save(host) {
    var cap = host.capture();
    if (!cap || !cap.has) return { ok: false, error: 'empty' };
    var c = cur[host.kind], id = c && c.id && ID_RE.test(c.id) ? c.id : newId();
    var entry = { id: id, kind: host.kind, title: String(cap.title || '').trim().slice(0, 120), t: Date.now(), d: cap.d };
    if (size(entry.d) > MAX_ONE) return { ok: false, error: 'big' };
    var isNew = !all(host).some(function (e) { return e.id === id; });
    if (isNew && all(host).length >= MAX) return { ok: false, error: 'full' };
    try {
      if (host.user()) {
        var sum = clean(host.vaultList()).filter(function (e) { return e.id !== id; }).reduce(function (n, e) { return n + size(e.d); }, size(entry.d));
        if (sum > MAX_SUM_VAULT) return { ok: false, error: 'full' };
        await host.vaultSet(function (list) { return [entry].concat(clean(list).filter(function (e) { return e.id !== id; })); });
        localWrite(localList().filter(function (e) { return e.id !== id; }));
        cur[host.kind] = { id: id, src: 'acct' };
        return { ok: true, where: 'acct', entry: entry };
      }
      var rest = localList().filter(function (e) { return e.id !== id; });
      if (!localWrite([entry].concat(rest).slice(0, MAX))) return { ok: false, error: 'big' };
      cur[host.kind] = { id: id, src: 'local' };
      return { ok: true, where: 'local', entry: entry };
    } catch (e) { return { ok: false, error: 'fail' }; }
  }

  async function remove(host, id) {
    if (host.user() && clean(host.vaultList()).some(function (e) { return e.id === id; })) {
      await host.vaultSet(function (list) { return clean(list).filter(function (e) { return e.id !== id; }); });
    }
    if (localList().some(function (e) { return e.id === id; })) localWrite(localList().filter(function (e) { return e.id !== id; }));
    if (cur[host.kind] && cur[host.kind].id === id) cur[host.kind] = null;
  }

  /* Nach erfolgreichem Erstellen: den bearbeiteten Entwurf löschen (still; ein Fehler darf das Erstellen nie beeinträchtigen). */
  async function afterPublish(host) {
    var c = cur[host.kind];
    if (!c || !c.id) return;
    try { await remove(host, c.id); } catch (e) { /* Entwurf bleibt dann in der Liste und kann von Hand gelöscht werden */ }
    cur[host.kind] = null;
    status(host);
    paint(host);
  }

  /* ---------- Übergabe zwischen Seiten (Dashboard → Werkzeug), nur sessionStorage, nur die ID ---------- */
  function handoff(id) { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify({ id: id, at: Date.now() })); } catch (e) { /* ohne sessionStorage kein Sprung */ } }
  function peekHandoff() {
    try {
      var o = JSON.parse(sessionStorage.getItem(OPEN_KEY) || 'null');
      return o && typeof o.id === 'string' && ID_RE.test(o.id) && Date.now() - (+o.at || 0) < 15 * 60 * 1000 ? o.id : '';
    } catch (e) { return ''; }
  }
  function dropHandoff() { try { sessionStorage.removeItem(OPEN_KEY); } catch (e) { /* ignorieren */ } }

  /* ---------- Darstellung ---------- */
  function when(host, ts) {
    try { return new Date(ts).toLocaleString(LOCALE[host.lang()] || 'de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function row(host, e, opts) {
    var t = host.t, li = el('li', 'dr-item');
    var main = el('div', 'dr-main');
    var h = el('p', 'dr-title');
    if (opts.showKind) h.appendChild(el('span', 'pill dr-kind', t(e.kind === 'termin' ? 'drKindT' : 'drKindS')));
    h.appendChild(document.createTextNode(e.title || t('drUntitled')));
    main.appendChild(h);
    var meta = el('p', 'hint dr-meta');
    meta.appendChild(document.createTextNode(when(host, e.t) + ' · '));
    meta.appendChild(el('span', 'dr-src' + (e.src === 'acct' ? ' dr-src-acct' : ''), t(e.src === 'acct' ? 'drSrcAcc' : 'drSrcLocal')));
    main.appendChild(meta);
    var act = el('div', 'dr-actions');
    var b1 = el('button', 'btn btn-sm btn-ghost dr-edit', t('drEdit'));
    b1.type = 'button'; b1.setAttribute('aria-label', t('drEdit') + ': ' + (e.title || t('drUntitled')));
    b1.addEventListener('click', function () { opts.onEdit(e); });
    var b2 = el('button', 'btn btn-sm btn-ghost dr-del', t('drDel'));
    b2.type = 'button'; b2.setAttribute('aria-label', t('drDel') + ': ' + (e.title || t('drUntitled')));
    b2.addEventListener('click', async function () {
      if (!confirm(t('drDelAsk', { t: e.title || t('drUntitled') }))) return; // benannte, nicht umkehrbare Aktion
      b2.disabled = true;
      try { await remove(host, e.id); host.toast(t('drDeleted')); } catch (er) { host.toast(t('drFail')); }
      paint(host);
    });
    act.appendChild(b1); act.appendChild(b2);
    li.appendChild(main); li.appendChild(act);
    return li;
  }

  var painters = {};
  /* Entwurfsliste im Werkzeug (nur Entwürfe dieser Art), aufklappbar; ohne Entwürfe unsichtbar. */
  function mount(host, box) {
    painters[host.kind] = function () {
      var list = all(host, host.kind), t = host.t;
      box.textContent = '';
      box.hidden = !list.length;
      if (!list.length) return;
      var d = el('details', 'panel dr-box'); d.open = list.length <= 3;
      var s = el('summary', null, t('drH', { n: list.length })); d.appendChild(s);
      d.appendChild(el('p', 'hint dr-hint-top', t(host.kind === 'termin' ? 'drHintT' : 'drHintS')));
      var ul = el('ul', 'dr-list');
      list.forEach(function (e) { ul.appendChild(row(host, e, { onEdit: function (x) { openEntry(host, x); } })); });
      d.appendChild(ul); box.appendChild(d);
    };
    painters[host.kind]();
  }
  /* Dashboard: Entwürfe beider Arten; «Weiterbearbeiten» öffnet das passende Werkzeug. */
  function mountDash(host, box, onEdit) {
    var list = all(host), t = host.t;
    box.textContent = '';
    box.hidden = !list.length;
    if (!list.length) return;
    box.appendChild(el('h3', 'dr-dash-h', t('drDashH', { n: list.length })));
    var ul = el('ul', 'dr-list');
    list.forEach(function (e) { ul.appendChild(row(host, e, { showKind: true, onEdit: onEdit })); });
    box.appendChild(ul);
    painters.__dash = function () { mountDash(host, box, onEdit); };
  }
  function paint(host) {
    if (painters[host.kind]) painters[host.kind]();
    if (painters.__dash) painters.__dash();
  }

  /* Eintrag ins Formular laden (mit Rückfrage, falls schon Eingaben vorhanden sind) */
  function openEntry(host, e) {
    if (host.hasInput() && !(cur[host.kind] && cur[host.kind].id === e.id) && !confirm(host.t('drReplace'))) return;
    cur[host.kind] = { id: e.id, src: e.src };
    host.restore(e);
    status(host);
    host.toast(host.t('drLoaded'));
  }
  /* Entwurf nach Übergabe vom Dashboard öffnen. Ist der Entwurf (noch) nicht auffindbar, z. B. weil der Konto-Tresor erst lädt, bleibt die Übergabe
     bis zum nächsten Versuch bestehen (max. 15 Minuten). Hat das Formular bereits Eingaben, wird nichts überschrieben und die Übergabe verworfen. */
  function resume(host) {
    var id = peekHandoff(); if (!id) return false;
    var e = all(host, host.kind).filter(function (x) { return x.id === id; })[0];
    if (!e) return false;
    dropHandoff();
    if (host.hasInput()) return false;
    cur[host.kind] = { id: e.id, src: e.src };
    host.restore(e);
    status(host);
    host.toast(host.t('drLoaded'));
    return true;
  }

  /* Hinweis unter der Überschrift (role=status): welcher Entwurf bearbeitet wird und wo er liegt; leer, wenn keiner bearbeitet wird. */
  function status(host) {
    var p = document.getElementById('drHint'); if (!p) return;
    var c = cur[host.kind], text = '';
    if (c) {
      var e = all(host, host.kind).filter(function (x) { return x.id === c.id; })[0];
      if (e) text = host.t(e.src === 'acct' ? 'drEditing' : 'drEditingLocal', { t: e.title || host.t('drUntitled') });
    }
    p.textContent = text; p.hidden = !text;
  }

  /* Klick auf «Als Entwurf speichern»: Rückmeldung sofort (Button gesperrt, Text «Speichert …»), danach Ergebnis als Status + Hinweis. */
  async function onSave(host, btn) {
    var t = host.t, label = btn.textContent;
    btn.disabled = true; btn.textContent = t('drSaving'); btn.setAttribute('aria-busy', 'true');
    try {
      var r = await save(host);
      if (!r.ok) {
        host.toast(t(r.error === 'empty' ? 'drNeedContent' : r.error === 'full' ? 'drFull' : r.error === 'big' ? 'drBig' : 'drFail'));
        return;
      }
      var cap = host.capture(), note = cap && cap.note ? ' ' + t(cap.note) : '';
      var msg = t(r.where === 'acct' ? 'drSavedAcc' : 'drSavedLocal') + note;
      status(host); host.toast(msg); // Bestätigung kurz als Hinweis, der bleibende Zustand steht im Hinweis unter der Überschrift
      if (host.afterSave) host.afterSave();
      paint(host);
    } finally { btn.disabled = false; btn.textContent = label; btn.removeAttribute('aria-busy'); }
  }

  window.TSU_DRAFTS = {
    clean: clean, all: all, save: save, remove: remove, afterPublish: afterPublish, mount: mount, mountDash: mountDash, paint: paint,
    onSave: onSave, resume: resume, handoff: handoff, status: status, forget: function (kind) { cur[kind] = null; }, current: function (kind) { return cur[kind] || null; },
    open: openEntry, limits: { max: MAX, one: MAX_ONE, vault: MAX_SUM_VAULT }
  };
})();
