// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Team-Bereich (Premium, Plan «Team», seit 2.33.0).
 *
 * Gemeinsamer, im Browser verschlüsselter Tresor (AES-256-GCM). Schlüssel und Zugriffstoken stehen nur im
 * Einladungslink (URL-Fragment) und im localStorage dieses Browsers (Eintrag «tsu_team»); der Server speichert nur den
 * verschlüsselten Block und sieht weder Titel noch Links der Umfragen. Keine Cookies, keine externen Skripte.
 *
 * Aufbau: window.TSU_TEAM (Kern, auch von den Werkzeug-Seiten genutzt: «Im Team-Bereich speichern») und – nur auf der
 * Premium-Seite – das Dashboard (#pmTeam).
 */
(function () {
  'use strict';
  if (window.TSU_TEAM) return;

  var LS = 'tsu_team', AAD = new TextEncoder().encode('tsu-team-v1');
  var ITEM_MAX = 400, TITLE_MAX = 150, LINK_MAX = 400;
  var LOGO_MAX = 24000, LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/; // wie in den Werkzeugen (Branding)
  var TPL_MAX = 20, TPL_BYTES = 40000;

  /* ---------- Hilfen ---------- */
  function b64u(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }

  function apiBase() {
    var root = document.getElementById('tsuPremium');
    if (root && root.getAttribute('data-api')) return root.getAttribute('data-api');
    try { var el = document.getElementById('tsu-config'); var c = el ? JSON.parse(el.textContent) : null; if (c && c.pro && c.pro.api) return c.pro.api; } catch (e) { /* ignorieren */ }
    return '';
  }
  function call(action, body) {
    var api = apiBase();
    if (!api) return Promise.resolve({ status: 0, data: { error: 'no_api' } });
    return fetch(api + '&action=' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d || {} }; }); });
  }

  /* ---------- Lokale Verbindung ---------- */
  function current() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || 'null');
      if (o && /^[A-Za-z0-9_-]{16}$/.test(o.id) && /^[A-Za-z0-9_-]{43}$/.test(o.key) && /^[A-Za-z0-9_-]{16,64}$/.test(o.token)) return o;
    } catch (e) { /* ignorieren */ }
    return null;
  }
  function store(o) { try { localStorage.setItem(LS, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function leave() { try { localStorage.removeItem(LS); } catch (e) { /* ignorieren */ } }

  /* ---------- Verschlüsselung ---------- */
  function importKey(k) { return crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function seal(obj, keyB64) {
    var key = await importKey(keyB64), iv = rnd(12);
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD }, key, new TextEncoder().encode(JSON.stringify(obj))));
    var out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return b64u(out);
  }
  async function open(blob, keyB64) {
    var raw = unb64u(blob), key = await importKey(keyB64);
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12), additionalData: AAD }, key, raw.slice(12));
    return cleanVault(JSON.parse(new TextDecoder().decode(pt)));
  }

  /* Tresor prüfen: nur bekannte, kurze Textfelder; Links nur http(s) */
  function safeUrl(u) { try { var x = new URL(String(u)); return (x.protocol === 'https:' || x.protocol === 'http:') ? String(u).slice(0, LINK_MAX) : ''; } catch (e) { return ''; } }
  function cleanVault(v) {
    var out = { v: 1, name: '', items: [] };
    if (!v || typeof v !== 'object') return out;
    if (typeof v.name === 'string') out.name = v.name.slice(0, 80);
    (Array.isArray(v.items) ? v.items : []).slice(0, ITEM_MAX).forEach(function (x) {
      if (!x || typeof x !== 'object' || typeof x.id !== 'string') return;
      var s = safeUrl(x.s), a = safeUrl(x.a);
      if (!s && !a) return;
      out.items.push({ id: x.id.slice(0, 24), k: x.k === 'survey' ? 'survey' : 'termin', t: String(x.t || '').slice(0, TITLE_MAX), s: s, a: a, d: Number(x.d) > 0 ? Number(x.d) : 0 });
    });
    // seit 2.34.0 (additiv): Team-Branding und Team-Vorlagen
    var br = v.brand;
    if (br && typeof br === 'object') {
      var color = typeof br.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(br.color) ? br.color.toLowerCase() : '';
      var logo = typeof br.logo === 'string' && br.logo.length <= LOGO_MAX && LOGO_RE.test(br.logo) ? br.logo : '';
      if (color || logo) out.brand = { color: color, logo: logo };
    }
    out.tpl = [];
    (Array.isArray(v.tpl) ? v.tpl : []).slice(0, TPL_MAX).forEach(function (x) {
      if (!x || typeof x.n !== 'string' || !x.d || typeof x.d !== 'object') return;
      if (x.d.kind === 'termin') { // Vorlage für Terminumfragen (seit 2.36.0)
        var td = cleanTermin(x.d); if (!td || JSON.stringify(td).length > TPL_BYTES) return;
        out.tpl.push({ n: x.n.slice(0, 60), d: td }); return;
      }
      if (!Array.isArray(x.d.questions) || x.d.questions.length > 60) return;
      var d = { title: String(x.d.title || '').slice(0, 150), desc: String(x.d.desc || '').slice(0, 3000), thanks: String(x.d.thanks || '').slice(0, 1000), questions: x.d.questions };
      if (JSON.stringify(d).length > TPL_BYTES) return;
      out.tpl.push({ n: x.n.slice(0, 60), d: d });
    });
    return out;
  }

  /* Vorlage für Terminumfragen (seit 2.36.0): nur bekannte Felder, Texte gekürzt */
  function cleanTermin(d) {
    function arr(a, n) { return (Array.isArray(a) ? a : []).filter(function (z) { return typeof z === 'string'; }).slice(0, n || 60).map(function (z) { return z.slice(0, 300); }); }
    var o = { kind: 'termin', title: String(d.title || '').slice(0, 120), desc: String(d.desc || '').slice(0, 1500),
      type: ['date', 'text', 'list'].indexOf(d.type) >= 0 ? d.type : 'date', requiredDecision: !!d.requiredDecision,
      allowMaybe: typeof d.allowMaybe === 'boolean' ? d.allowMaybe : !d.requiredDecision, /* seit 2.86.0, BACKWARD COMPATIBILITY: fehlend = wie bisher */
      slotOnce: d.slotOnce === true, slotOne: d.slotOne !== false, hideNames: d.hideNames === true, /* seit 2.125.0 (additiv): Platzvergabe, verborgene Namen */
      slotMax: (typeof d.slotMax === 'number' && d.slotMax % 1 === 0 && d.slotMax >= 1 && d.slotMax <= 999) ? d.slotMax : 1, /* seit 2.126.0 (additiv): Höchstzahl Eintragungen, fehlt = 1 */
      textOptions: arr(d.textOptions), textAnswerMode: d.textAnswerMode === 'text' ? 'text' : 'choice',
      listFormat: ['dateText', 'textDate', 'textOnly', 'rsvp'].indexOf(d.listFormat) >= 0 ? d.listFormat : 'dateText',
      listPrimary: arr(d.listPrimary), listSecondary: arr(d.listSecondary), includeNote: !!d.includeNote,
      eventStart: String(d.eventStart || '').slice(0, 5), eventEnd: String(d.eventEnd || '').slice(0, 5), eventLocation: String(d.eventLocation || '').slice(0, 160) };
    if (typeof d.oneChoice === 'boolean') o.oneChoice = d.oneChoice; /* seit 2.151.0 (additiv): «Pro Person nur eine Option»; fehlt = wie bisher (aus slotOnce/slotOne abgeleitet) */
    o.textOptionNumbers = o.textOptions.map(function (_, i) { return !!(d.textOptionNumbers && d.textOptionNumbers[i]); });
    o.extra = (Array.isArray(d.extra) ? d.extra : []).filter(function (e) { return e && typeof e.label === 'string' && e.label.trim(); }).slice(0, 5).map(function (e) { return { label: e.label.slice(0, 60), required: !!e.required }; });
    return o;
  }

  /* Logo verkleinern (wie in den Werkzeugen): höchstens 240 px, WebP/PNG, höchstens LOGO_MAX Zeichen */
  function loadLogo(file) {
    return new Promise(function (resolve, reject) {
      if (!file || file.size > 4 * 1024 * 1024) return reject(new Error('size'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; if (!w || !h) throw 0;
          var widths = [240, 180, 120];
          for (var a = 0; a < widths.length; a++) {
            var sc = Math.min(1, widths[a] / w, (widths[a] * 0.4) / h), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
            var c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(img, 0, 0, cw, ch);
            var tries = [['image/webp', 0.85], ['image/webp', 0.6], ['image/png', undefined]];
            for (var k = 0; k < tries.length; k++) { var u = c.toDataURL(tries[k][0], tries[k][1]); if (u.length <= LOGO_MAX && LOGO_RE.test(u)) { URL.revokeObjectURL(url); return resolve(u); } }
          }
          throw 0;
        } catch (e) { URL.revokeObjectURL(url); reject(new Error('big')); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  /* ---------- Operationen ---------- */
  /* 2.128.0 (SICHERHEIT): Ersetzen eines bestehenden Team-Bereichs nur mit dem Verwaltungscode (adm); erstmaliges Anlegen weiterhin nur mit dem Schlüssel */
  async function create(licKey, name, replace, adm) {
    var key = b64u(rnd(32)), token = b64u(rnd(16));
    var vault = await seal({ v: 1, name: String(name || '').slice(0, 80), items: [] }, key);
    var body = { key: licKey, token: token, vault: vault, replace: replace === true };
    if (replace === true && adm) body.adminCode = String(adm);
    var r = await call('team_create', body);
    if (r.status !== 201 || !r.data.id) return { ok: false, error: r.data.error || 'error', status: r.status };
    store({ id: r.data.id, key: key, token: token });
    return { ok: true };
  }
  async function load() {
    var c = current(); if (!c) return { ok: false, error: 'no_team' };
    var r = await call('team_get', { id: c.id, token: c.token });
    if (r.status !== 200) return { ok: false, error: r.data.error || 'error', status: r.status };
    try { return { ok: true, vault: await open(r.data.vault, c.key), rev: r.data.rev, license: r.data.license }; }
    catch (e) { return { ok: false, error: 'bad_key' }; }
  }
  /* Ändern mit Revisionsprüfung: bei Konflikt neu laden und erneut anwenden */
  async function mutate(fn) {
    var c = current(); if (!c) return { ok: false, error: 'no_team' };
    for (var i = 0; i < 4; i++) {
      var l = await load(); if (!l.ok) return l;
      if (fn(l.vault) === false) return { ok: true, vault: l.vault, unchanged: true };
      var r = await call('team_save', { id: c.id, token: c.token, vault: await seal(l.vault, c.key), rev: l.rev });
      if (r.status === 200) return { ok: true, vault: l.vault, rev: r.data.rev, license: l.license };
      if (r.status !== 409) return { ok: false, error: r.data.error || 'error', status: r.status };
    }
    return { ok: false, error: 'conflict' };
  }
  function newId() { return b64u(rnd(9)); }
  function addItem(it) {
    var s = safeUrl(it.s), a = safeUrl(it.a);
    if (!s && !a) return Promise.resolve({ ok: false, error: 'bad_link' });
    return mutate(function (v) {
      if (v.items.some(function (x) { return (a && x.a === a) || (!a && s && x.s === s); })) {
        // bereits vorhanden: nur fehlende Admin-/Teilnehmerlinks ergänzen
        var ex = v.items.filter(function (x) { return (a && x.a === a) || (!a && s && x.s === s); })[0];
        var ch = false; if (a && !ex.a) { ex.a = a; ch = true; } if (s && !ex.s) { ex.s = s; ch = true; }
        return ch;
      }
      if (v.items.length >= ITEM_MAX) return false;
      v.items.unshift({ id: newId(), k: it.k === 'survey' ? 'survey' : 'termin', t: String(it.t || '').trim().slice(0, TITLE_MAX) || '–', s: s, a: a, d: Date.now() });
    });
  }
  function removeItem(id) { return mutate(function (v) { var n = v.items.length; v.items = v.items.filter(function (x) { return x.id !== id; }); return v.items.length !== n; }); }
  function rename(name) { return mutate(function (v) { v.name = String(name || '').trim().slice(0, 80); }); }
  /* Team-Branding (seit 2.34.0): {color, logo} oder null */
  function setBrand(b) { return mutate(function (v) { if (b && (b.color || b.logo)) v.brand = { color: b.color || '', logo: b.logo || '' }; else delete v.brand; }); }
  /* Team-Vorlagen (seit 2.34.0, Umfragen): gleichnamige werden ersetzt */
  function addTemplate(n, d) {
    var name = String(n || '').trim().slice(0, 60);
    return mutate(function (v) {
      if (!name || JSON.stringify(d).length > TPL_BYTES) return false;
      var i = v.tpl.length; v.tpl = v.tpl.filter(function (x) { return x.n !== name; });
      if (v.tpl.length >= TPL_MAX) return false;
      v.tpl.push({ n: name, d: d });
    });
  }
  function removeTemplate(n) { return mutate(function (v) { var k = v.tpl.length; v.tpl = v.tpl.filter(function (x) { return x.n !== n; }); return v.tpl.length !== k; }); }
  async function removeTeam() {
    var c = current(); if (!c) return { ok: false };
    var r = await call('team_delete', { id: c.id, token: c.token });
    if (r.status === 200 || r.status === 404) { leave(); return { ok: true }; }
    return { ok: false, error: r.data.error || 'error' };
  }

  /* Einladungslink: <Premium-Seite>?team=<id>#<key>.<token> */
  function inviteLink() {
    var c = current(); if (!c) return '';
    return location.origin + location.pathname + '?team=' + c.id + '#' + c.key + '.' + c.token;
  }
  function parseLink(text) {
    try {
      var u = new URL(String(text).trim(), location.href), id = u.searchParams.get('team') || '', h = u.hash.replace(/^#/, '').split('.');
      if (/^[A-Za-z0-9_-]{16}$/.test(id) && /^[A-Za-z0-9_-]{43}$/.test(h[0] || '') && /^[A-Za-z0-9_-]{16,64}$/.test(h[1] || '')) return { id: id, key: h[0], token: h[1] };
    } catch (e) { /* ignorieren */ }
    return null;
  }
  async function join(text) {
    var o = parseLink(text); if (!o) return { ok: false, error: 'bad_link' };
    var before = current(); store(o);
    var l = await load();
    if (!l.ok) { if (before) store(before); else leave(); return l; }
    return { ok: true };
  }

  window.TSU_TEAM = { current: current, create: create, join: join, load: load, addItem: addItem, removeItem: removeItem, rename: rename, setBrand: setBrand, addTemplate: addTemplate, removeTemplate: removeTemplate, removeTeam: removeTeam, leave: leave, inviteLink: inviteLink, parseLink: parseLink };

  /* ================= Dashboard (nur Premium-Seite) ================= */
  function dashboard() {
    var root = document.getElementById('pmTeam'); if (!root) return;
    var T = {}; try { T = JSON.parse(root.getAttribute('data-texts') || '{}'); } catch (e) { /* ignorieren */ }
    var $ = function (id) { return document.getElementById(id); };
    var tx = function (k, r) { var s = T[k] || ''; if (r) Object.keys(r).forEach(function (n) { s = s.replace('{' + n + '}', r[n]); }); return s; };
    var busy = false, readOnly = false;
    function say(id, msg, ok) { var el = $(id); if (!el) return; el.textContent = msg || ''; el.hidden = !msg; el.className = ok ? 'pm-ok' : 'pm-err'; }
    function errMsg(res) {
      var e = res && res.error;
      if (res && res.status === 429) return tx('tm_e_rate');
      return { plan_required: tx('tm_e_plan'), license_inactive: tx('tm_e_license'), unknown_key: tx('tm_e_key'), exists: tx('tm_e_exists'),
        not_found: tx('tm_e_notfound'), bad_link: tx('tm_e_link'), bad_key: tx('tm_e_notfound'), conflict: tx('tm_e_conflict'),
        // 2.128.0: Verwaltungscode
        admin_required: tx('tm_e_admin'), admin_invalid: tx('tm_e_admin_invalid'), admin_is_key: tx('tm_e_admin_is_key'), admin_missing: tx('tm_e_admin_missing') }[e] || tx('tm_e_generic');
    }
    function applyRo() { root.querySelectorAll('.tm-ro').forEach(function (x) { x.disabled = readOnly; }); root.querySelectorAll('.tm-needs-share').forEach(function (x) { if (x.getAttribute('data-empty') === '1') x.disabled = true; }); }
    function setBusy(b) { busy = b; root.querySelectorAll('button').forEach(function (x) { x.disabled = b; }); if (!b) applyRo(); }
    function fmtDate(ms) { var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); }
    function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

    function showStart() { $('tmStart').hidden = false; $('tmDash').hidden = true; }
    function showDash() { $('tmStart').hidden = true; $('tmDash').hidden = false; }

    function render(l) {
      var v = l.vault;
      showDash();
      $('tmName').value = v.name;
      var heading = $('tmHeading'); heading.textContent = v.name || tx('tm_title');
      var lic = l.license || {};
      $('tmSeats').textContent = lic.seats ? tx('tm_seats', { n: String(lic.seats) }) : '';
      var ro = !!(lic.state && lic.state !== 'active' && lic.state !== 'grace'); readOnly = ro;
      say('tmLicense', ro ? tx('tm_expired') : '', false);
      $('tmInvite').value = inviteLink();
      var list = $('tmList'); while (list.firstChild) list.removeChild(list.firstChild);
      $('tmEmpty').hidden = v.items.length > 0;
      v.items.forEach(function (it) {
        var li = mk('li', 'tm-item');
        var head = mk('div', 'tm-item-head');
        head.appendChild(mk('strong', '', it.t));
        head.appendChild(mk('span', 'tm-kind', tx(it.k === 'survey' ? 'tm_kind_survey' : 'tm_kind_termin')));
        li.appendChild(head);
        if (it.d) li.appendChild(mk('div', 'tm-date', tx('tm_added', { d: fmtDate(it.d) })));
        var act = mk('div', 'tm-actions');
        var open = mk('a', 'pm-btn pm-btn--ghost', tx('tm_open')); open.href = it.a || it.s; open.target = '_blank'; open.rel = 'noopener'; act.appendChild(open);
        var cp = mk('button', 'pm-btn pm-btn--ghost tm-needs-share', tx('tm_copy_part')); cp.type = 'button'; cp.setAttribute('data-empty', it.s ? '0' : '1'); cp.disabled = !it.s;
        cp.addEventListener('click', function () { copy(it.s, 'tmMsg'); }); act.appendChild(cp);
        if (it.a) { var ca = mk('button', 'pm-btn pm-btn--ghost', tx('tm_copy_admin')); ca.type = 'button'; ca.addEventListener('click', function () { copy(it.a, 'tmMsg'); }); act.appendChild(ca); }
        var rm = mk('button', 'pm-btn pm-btn--ghost tm-ro', tx('tm_remove')); rm.type = 'button'; rm.disabled = ro;
        rm.addEventListener('click', function () { if (!confirm(tx('tm_remove_confirm'))) return; run(function () { return removeItem(it.id); }); });
        act.appendChild(rm);
        li.appendChild(act); list.appendChild(li);
      });
      $('tmAddBtn').disabled = ro; $('tmNameBtn').disabled = ro;
      renderBrand(v); renderTpl(v);
    }
    var brandDraft = { color: '', logo: '' };
    function renderBrand(v) {
      brandDraft = { color: (v.brand && v.brand.color) || '', logo: (v.brand && v.brand.logo) || '' };
      $('tmBrandColor').value = brandDraft.color || '#5b43e8';
      var img = $('tmBrandLogo'); img.hidden = !brandDraft.logo; if (brandDraft.logo) img.src = brandDraft.logo;
      $('tmBrandLogoRm').hidden = !brandDraft.logo;
      var pv = $('tmBrandPrev'); pv.style.setProperty('--tm-accent', brandDraft.color || '#5b43e8');
    }
    function renderTpl(v) {
      var ul = $('tmTplList'); while (ul.firstChild) ul.removeChild(ul.firstChild);
      $('tmTplEmpty').hidden = v.tpl.length > 0;
      v.tpl.forEach(function (x) {
        var li = mk('li', 'tm-item'); var head = mk('div', 'tm-item-head');
        head.appendChild(mk('strong', '', x.n)); head.appendChild((x.d.kind === 'termin' ? mk('span', 'tm-kind tsi tsi-calendar', '') : mk('span', 'tm-kind', (x.d.questions || []).length + ' ?')));
        li.appendChild(head);
        var act = mk('div', 'tm-actions'); var rm = mk('button', 'pm-btn pm-btn--ghost tm-ro', tx('tm_tpl_remove')); rm.type = 'button'; rm.disabled = readOnly;
        rm.addEventListener('click', function () { if (!confirm(tx('tm_tpl_remove_confirm'))) return; run(function () { return removeTemplate(x.n); }); });
        act.appendChild(rm); li.appendChild(act); ul.appendChild(li);
      });
    }
    function copy(text, msgId) {
      var done = function () { say(msgId, tx('tm_copied'), true); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { window.prompt('', text); });
      else window.prompt('', text);
    }
    async function refresh(quiet) {
      setBusy(true); say('tmMsg', '');
      try {
        var l = await load();
        if (!l.ok) { if (l.error === 'not_found' || l.error === 'bad_key') { leave(); showStart(); } say(quiet ? 'tmStartMsg' : 'tmMsg', errMsg(l)); return; }
        render(l);
      } finally { setBusy(false); }
    }
    async function run(op) {
      setBusy(true); say('tmMsg', '');
      try { var r = await op(); if (!r.ok) { say('tmMsg', errMsg(r)); return; } var l = await load(); if (l.ok) render(l); }
      finally { setBusy(false); }
    }

    /* Start: anlegen / beitreten */
    if ($('tmAdm')) $('tmAdm').addEventListener('input', function () { this.removeAttribute('aria-invalid'); }); // 2.128.1
    $('tmCreate').addEventListener('submit', async function (e) {
      e.preventDefault(); if (busy) return;
      var key = $('tmKey').value.trim(); if (!key) return;
      var admRow = $('tmAdmRow'), admIn = $('tmAdm'), adm = admIn ? admIn.value.trim() : '';
      setBusy(true); say('tmStartMsg', '');
      try {
        var r = await create(key, $('tmNewName').value, false);
        /* 2.128.0: Es gibt schon einen Team-Bereich → Ersetzen nur mit Verwaltungscode. Zuerst das Feld zeigen; mit Code und Bestätigung ersetzen. */
        if (!r.ok && r.error === 'exists' && admRow && !adm) { admRow.hidden = false; say('tmStartMsg', tx('tm_e_exists_adm') || errMsg(r)); admIn.setAttribute('aria-invalid', 'true'); admIn.focus(); return; }
        if (!r.ok && r.error === 'exists' && confirm(tx('tm_replace_confirm'))) r = await create(key, $('tmNewName').value, true, adm);
        if (!r.ok) { say('tmStartMsg', errMsg(r)); if (admRow && /^admin_/.test(r.error || '')) { admRow.hidden = false; admIn.setAttribute('aria-invalid', 'true'); admIn.focus(); } return; }
        if (admIn) { admIn.value = ''; admIn.removeAttribute('aria-invalid'); }
        var l = await load(); if (l.ok) render(l);
      } finally { setBusy(false); }
    });
    $('tmJoin').addEventListener('submit', async function (e) {
      e.preventDefault(); if (busy) return;
      var v = $('tmLink').value.trim(); if (!v) return;
      setBusy(true); say('tmStartMsg', '');
      try { var r = await join(v); if (!r.ok) { say('tmStartMsg', errMsg(r)); return; } var l = await load(); if (l.ok) render(l); }
      finally { setBusy(false); }
    });

    /* Dashboard */
    $('tmNameForm').addEventListener('submit', function (e) { e.preventDefault(); run(function () { return rename($('tmName').value); }); });
    $('tmCopyInvite').addEventListener('click', function () { copy(inviteLink(), 'tmMsg'); });
    $('tmReload').addEventListener('click', function () { refresh(false); });
    $('tmAddForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('tmAddTitle').value.trim(), link = $('tmAddLink').value.trim();
      if (!link) return;
      var admin = /#[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]+$/.test(link) || /#[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{16,}$/.test(link);
      var share = admin ? link.replace(/\.[A-Za-z0-9_-]+$/, '') : link;
      var survey = /\/(umfragen|survey|sondage|sondaggi)|[?&]f=|\/u\//i.test(link);
      run(async function () {
        var r = await addItem({ k: survey ? 'survey' : 'termin', t: t || link.slice(0, 60), s: share, a: admin ? link : '' });
        if (r.ok) { $('tmAddTitle').value = ''; $('tmAddLink').value = ''; }
        return r;
      });
    });
    $('tmLeave').addEventListener('click', function () { if (!confirm(tx('tm_leave_confirm'))) return; leave(); showStart(); say('tmStartMsg', ''); });
    $('tmDelete').addEventListener('click', async function () {
      if (!confirm(tx('tm_delete_confirm'))) return;
      setBusy(true); try { var r = await removeTeam(); if (r.ok) { showStart(); } else say('tmMsg', errMsg(r)); } finally { setBusy(false); }
    });

    /* Team-Branding */
    $('tmBrandColor').addEventListener('input', function (e) { brandDraft.color = e.target.value; $('tmBrandPrev').style.setProperty('--tm-accent', brandDraft.color); });
    $('tmBrandFile').addEventListener('change', async function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      try { brandDraft.logo = await loadLogo(f); var img = $('tmBrandLogo'); img.src = brandDraft.logo; img.hidden = false; $('tmBrandLogoRm').hidden = false; say('tmBrandMsg', ''); }
      catch (err) { say('tmBrandMsg', tx('tm_brand_logo_err')); }
      e.target.value = '';
    });
    $('tmBrandLogoRm').addEventListener('click', function () { brandDraft.logo = ''; $('tmBrandLogo').hidden = true; $('tmBrandLogoRm').hidden = true; });
    $('tmBrandSave').addEventListener('click', function () { run(function () { return setBrand({ color: brandDraft.color, logo: brandDraft.logo }); }); });
    $('tmBrandClear').addEventListener('click', function () { run(function () { return setBrand(null); }); });

    /* Einstieg: Einladungslink in der Adresse (?team=…#…) → beitreten, Adresse bereinigen */
    (async function init() {
      var q = new URLSearchParams(location.search);
      if (q.get('team') && location.hash.length > 40) {
        var o = parseLink(location.href);
        history.replaceState(null, '', location.pathname);
        if (o) {
          setBusy(true);
          try { var r = await join(location.origin + location.pathname + '?team=' + o.id + '#' + o.key + '.' + o.token); if (r.ok) { var l = await load(); if (l.ok) { render(l); root.scrollIntoView(); return; } } say('tmStartMsg', errMsg(r)); showStart(); }
          finally { setBusy(false); }
          return;
        }
      }
      if (current()) { showDash(); refresh(true); } else showStart();
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dashboard); else dashboard();
})();
