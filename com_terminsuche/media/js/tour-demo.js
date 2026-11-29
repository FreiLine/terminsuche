/**
 * terminsuche – Beispielinhalte für die Einführungen (seit 2.116.0).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Damit alle dieselbe Einführung sehen, laufen die Einführungen (Dashboard, Terminsuche, Umfrage) an Beispielinhalten statt an den
 * eigenen Daten des Kontos. Grundlage sind die Standardvorlagen (tpl-defaults.js: «Teamsitzung», «Kundenfeedback»), ergänzt um eine
 * Frage «E-Mail-Adresse» (damit der Verteiler-Abgleich erscheint) und erfundene Antworten in allen fünf Sprachen.
 *
 * NUR IM BROWSER: Die Beispiele entstehen hier im Arbeitsspeicher. Nichts wird gespeichert, nichts geht an den Server, nichts landet
 * im Konto-Tresor, in Entwürfen oder Vorlagen.
 *
 * SPERRE (im Code, nicht nur optisch), solange ein Beispiel läuft (on() … off()):
 *  1. Jede Anfrage an die API der Komponente (option=com_terminsuche&task=api.*) wird abgewiesen – ausser reinen Leseaktionen
 *     (Anmeldung wiederherstellen, Team-/Organisationsstand, Lizenzprüfung). Erstellen, Abstimmen, Speichern, Beenden, Löschen,
 *     Termin festlegen, Tresor-/Team-Änderungen usw. kommen damit nie beim Server an, auch nicht über künftige Aufrufe.
 *  2. Die Seite (alle Kinder von <body> ausser der Einführung) ist «inert»: keine Klicks, kein Fokus, keine Eingaben.
 *  3. Die Werkzeuge (survey.js, termin.js) verlassen das Beispiel beim Ende der Einführung sofort und verwerfen die Beispieldaten.
 * BROWSER-KOMPATIBILITAET: «inert» gibt es in Chromium, Firefox (ab 112) und Safari (ab 15.5); ältere Browser schützt weiterhin die
 * Abdunkelung der Einführung (fängt alle Klicks ab) samt Fokus-Falle, und die API-Sperre gilt überall.
 * BACKWARD COMPATIBILITY: keine Änderung an Umfragen, Antworten, Links, API oder Speicherformaten. Fehlt dieses Skript (Cache), blenden
 * die Werkzeuge die Einführungen «Terminsuche/Umfrage» aus; die Dashboard-Einführung läuft dann wie bisher am echten Dashboard.
 */
(function () {
  'use strict';
  if (window.TSU_DEMO) return;
  var LANGS = ['de', 'ch', 'fr', 'it', 'en'];
  function pick(v, l) { var i = LANGS.indexOf(l); return v[i < 0 ? 0 : i]; }
  var on = ''; // '' | 'dash' | 'survey' | 'termin'
  var inerted = [];

  /* ---------- 1. API-Sperre ---------- */
  var READ = /^(acc_login|acc_salt|acc_features|acc_mfa_list|org_state|org_join_info|org_invite_info|team_get|check)$/;
  function apiAction(u) {
    try {
      var s = typeof u === 'string' ? u : (u && u.url) ? u.url : String(u);
      var url = new URL(s, location.href);
      if (url.searchParams.get('option') !== 'com_terminsuche') return null;
      if ((url.searchParams.get('task') || '').indexOf('api.') !== 0) return null;
      return url.searchParams.get('action') || '';
    } catch (e) { return null; }
  }
  /** true = diese Anfrage ist im Beispiel gesperrt */
  function blocked(u) { if (!on) return false; var a = apiAction(u); return a !== null && !READ.test(a); }
  var nativeFetch = window.fetch;
  if (typeof nativeFetch === 'function') {
    window.fetch = function (u) {
      if (blocked(u)) return Promise.reject(new TypeError('demo'));
      return nativeFetch.apply(this, arguments);
    };
  }

  /* ---------- 2. Seite sperren / freigeben ---------- */
  function lock() {
    unlock();
    Array.prototype.forEach.call(document.body ? document.body.children : [], function (n) {
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName) || n.id === 'toast' || n.inert) return;
      try { n.inert = true; inerted.push(n); } catch (e) { /* älterer Browser: Abdunkelung der Einführung schützt */ }
    });
  }
  function unlock() { inerted.forEach(function (n) { try { n.inert = false; } catch (e) { /* ignorieren */ } }); inerted = []; }

  /** Hinweisband oben in einer Ansicht (role=note, Text statt nur Farbe). */
  function band(container, text) {
    if (!container) return;
    var old = container.querySelector(':scope > .demo-band'); if (old) old.remove();
    var p = document.createElement('p'); p.className = 'demo-band'; p.setAttribute('role', 'note');
    p.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg>';
    var s = document.createElement('span'); s.textContent = text; p.appendChild(s);
    container.insertBefore(p, container.firstChild);
  }
  function clearBands() { Array.prototype.forEach.call(document.querySelectorAll('.demo-band'), function (n) { n.remove(); }); }

  /* ---------- Beispielinhalte ---------- */
  var T = {
    desc: ['Deine Meinung hilft uns, unseren Service zu verbessern. Die Umfrage dauert rund 2 Minuten.',
      'Dini Meinig hilft eus, eusen Service z verbessere. D Umfrag duuret öppe 2 Minute.',
      'Ton avis nous aide à améliorer notre service. Le sondage dure environ 2 minutes.',
      'La tua opinione ci aiuta a migliorare il nostro servizio. Il sondaggio dura circa 2 minuti.',
      'Your opinion helps us improve our service. The survey takes about 2 minutes.'],
    email: ['E-Mail-Adresse (freiwillig, für Rückfragen)', 'E-Mail-Adrässe (freiwillig, für Rückfrage)', 'Adresse e-mail (facultatif, pour d’éventuelles questions)',
      'Indirizzo e-mail (facoltativo, per eventuali domande)', 'Email address (optional, for follow-up questions)'],
    texts: [
      ['Schnellere Antworten per E-Mail wären toll.', 'Mehr Termine am Abend anbieten.', 'Alles bestens, weiter so!', 'Die Website könnte übersichtlicher sein.'],
      ['Schnälleri Antworte per E-Mail wäred toll.', 'Meh Termin am Abig aabiete.', 'Alles bestens, wiiter so!', 'D Website chönnt übersichtlicher sii.'],
      ['Des réponses plus rapides par e-mail seraient top.', 'Proposer plus de rendez-vous en soirée.', 'Tout est parfait, continuez ainsi !', 'Le site web pourrait être plus clair.'],
      ['Risposte più rapide via e-mail sarebbero ottime.', 'Offrire più appuntamenti di sera.', 'Tutto perfetto, continuate così!', 'Il sito web potrebbe essere più chiaro.'],
      ['Faster replies by email would be great.', 'Offer more appointments in the evening.', 'All good, keep it up!', 'The website could be clearer.']],
    dept: [['Marketing', 'Verkauf', 'IT', 'Personal', 'Finanzen', 'Logistik'], ['Marketing', 'Verkauf', 'IT', 'Personal', 'Finanze', 'Logistik'],
      ['Marketing', 'Vente', 'Informatique', 'RH', 'Finances', 'Logistique'], ['Marketing', 'Vendite', 'Informatica', 'Risorse umane', 'Finanze', 'Logistica'],
      ['Marketing', 'Sales', 'IT', 'HR', 'Finance', 'Logistics']],
    team: ['Marketing', 'Marketing', 'Marketing', 'Marketing', 'Marketing']
  };
  var NAMES = ['Anna', 'Marco', 'Lea', 'Luca', 'Sophie', 'Noah'];
  var MAILS = ['anna.muster@example.ch', 'marco.rossi@example.ch', 'lea.meier@example.ch', 'luca.bianchi@example.ch', 'sophie.dubois@example.ch'];

  function tpl(kind, lang, pred) {
    try { var l = window.TSU_TPL && window.TSU_TPL.list(kind, lang); return (l || []).filter(function (x) { return x && x.d && pred(x.d); }); } catch (e) { return []; }
  }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return d; }
  function available() { return !!(tpl('survey', 'de', isSurvey).length && tpl('termin', 'de', isTermin).length); }
  function isSurvey(d) { return Array.isArray(d.questions) && d.questions.length > 0; }
  function isTermin(d) { return d.type === 'date'; }

  /**
   * Beispiel-Umfrage: draft (Format der Vorlagen für den Editor) und form/responses (Format der Auswertung).
   * Antworten werden je Fragetyp erzeugt, damit sie auch zu einer später geänderten Standardvorlage passen.
   */
  function survey(lang) {
    var src = tpl('survey', lang, isSurvey)[0]; if (!src) return null;
    var d = JSON.parse(JSON.stringify(src.d)), qn = 0;
    d.desc = pick(T.desc, lang);
    d.questions.push({ id: '', type: 'short', fmt: 'email', title: pick(T.email, lang), help: '', required: false });
    var draft = JSON.parse(JSON.stringify(d)); // IDs vergibt der Editor beim Laden
    d.questions.forEach(function (q) { qn++; q.id = 'q' + qn; (q.options || []).forEach(function (o, j) { o.id = 'q' + qn + 'o' + (j + 1); }); });
    var form = { title: d.title, desc: d.desc, thanks: d.thanks || '', questions: d.questions, pub: '' };
    var RATE = [5, 4, 5, 3, 4, 5, 4, 2], SC = [9, 8, 10, 6, 7, 9, 8, 4], MU = [[0, 1], [1], [0, 2, 4], [3], [1, 4], [0, 1, 2], [2], []], SI = [0, 1, 0, 2, 3, 0, 1, 4], NUM = [3, 5, 2, 8, 4, 6, 3, 7];
    var texts = pick(T.texts, lang), responses = [];
    for (var k = 0; k < 8; k++) {
      var a = {};
      form.questions.forEach(function (q) {
        var n = (q.options || []).length;
        if (q.type === 'rating') a[q.id] = Math.min(q.max || 5, RATE[k]);
        else if (q.type === 'scale') { var lo = q.min === 0 ? 0 : 1, hi = q.max || 5; a[q.id] = lo + Math.round(SC[k] / 10 * (hi - lo)); }
        else if (q.type === 'multi' && n) { var m = MU[k].filter(function (j) { return j < n; }).map(function (j) { return q.options[j].id; }); if (m.length) a[q.id] = m; }
        else if ((q.type === 'single' || q.type === 'dropdown') && n) a[q.id] = q.options[SI[k] % n].id;
        else if (q.type === 'number') a[q.id] = NUM[k];
        else if (q.type === 'short' && q.fmt === 'email') { if (k < MAILS.length) a[q.id] = MAILS[k]; }
        else if ((q.type === 'long' || q.type === 'short') && k % 2 === 0) a[q.id] = texts[(k / 2) % texts.length];
      });
      responses.push({ rid: 'demo' + (k + 1), d: ymd(daysAgo(1 + k)), a: a });
    }
    return { draft: draft, form: form, responses: responses };
  }

  /** Beispiel-Terminsuche: draft (Format der Entwürfe, inkl. Terminen) und poll/votes (Format der Umfrage, unverschlüsselt). */
  function termin(lang) {
    var src = tpl('termin', lang, isTermin)[0]; if (!src) return null;
    var d = JSON.parse(JSON.stringify(src.d));
    // Drei Tage in der übernächsten Woche (Di, Mi, Do), mehrere Uhrzeiten → Tabelle mit Tagesgruppen
    var base = new Date(); base.setHours(12, 0, 0, 0); base.setDate(base.getDate() + ((8 - base.getDay()) % 7 || 7) + 7);
    function day(off) { var x = new Date(base); x.setDate(x.getDate() + off); return ymd(x); }
    var dates = [day(1) + ' 09:00', day(1) + ' 14:00', day(2) + ' 10:00', day(3) + ' 09:00', day(3) + ' 16:00'];
    d.dates = dates.slice(); d.expire = '180'; d.v = 1;
    var CH = [[1, 0, 1, 1, 0], [1, 1, 0, 1, 0], [0, 1, 1, 1, 1], [1, 0, 0, 1, 0], [1, 1, 1, 0, 0], [0, 0, 1, 1, 1]];
    var extra = (d.extra || []).filter(function (e) { return e && e.label; }).slice(0, 5).map(function (e, i) { return { id: 'x' + (i + 1), label: e.label, required: !!e.required }; });
    var dept = pick(T.dept, lang);
    var poll = { schemaVersion: 3, title: d.title, desc: d.desc || '', type: 'date', options: dates, listConfig: null, location: d.location || '', duration: d.duration || 0,
      requiredDecision: !!d.requiredDecision, allowMaybe: !!d.allowMaybe, textAnswerMode: 'choice', textOptionNumbers: [] };
    if (extra.length) poll.extraFields = extra;
    var votes = NAMES.map(function (nm, i) {
      var v = { name: nm, choices: CH[i].slice() };
      if (extra.length) { v.extras = {}; v.extras[extra[0].id] = dept[i % dept.length]; }
      return v;
    });
    return { draft: d, poll: poll, votes: votes };
  }

  /** Beispielkarten für das Dashboard (Format der Konto-Einträge, ohne Schlüssel und ohne Links). */
  function cards(lang) {
    var t0 = tpl('termin', lang, isTermin)[0], s = tpl('survey', lang, isSurvey), now = Date.now(), day = 86400000, out = [];
    if (t0) out.push({ kind: 'termin', id: 'demo1', title: t0.d.title, created: now - 2 * day, exp: Math.floor((now + 178 * day) / 1000), vis: 'me' });
    if (s[0]) out.push({ kind: 'survey', id: 'demo2', title: s[0].d.title, created: now - 5 * day, exp: Math.floor((now + 175 * day) / 1000), vis: 'team', team: pick(T.team, lang) });
    if (s[1]) out.push({ kind: 'survey', id: 'demo3', title: s[1].d.title, created: now - 12 * day, exp: Math.floor((now + 168 * day) / 1000), vis: 'me' });
    return out;
  }

  window.TSU_DEMO = {
    available: available,
    on: function (kind) { on = String(kind || 'demo'); lock(); },
    off: function () { on = ''; unlock(); clearBands(); },
    active: function () { return !!on; },
    kind: function () { return on; },
    blocked: blocked,
    band: band,
    survey: survey,
    termin: termin,
    cards: cards
  };
})();
