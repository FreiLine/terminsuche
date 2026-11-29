// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Darstellung früh anwenden (seit 2.85.0).
 * Winziges, bewusst NICHT verzögertes Skript im <head> (gleiche Herkunft, CSP «script-src 'self'»): setzt die gewählte Darstellung
 * («Hell»/«Dunkel», nur im localStorage dieses Browsers) vor dem ersten Zeichnen, damit die Seite nicht kurz in der falschen Farbe aufblitzt.
 * Ohne Wahl («Automatisch») passiert nichts – dann entscheidet allein die Browser-Einstellung (prefers-color-scheme) per CSS.
 * Keine Cookies, keine Netzwerkzugriffe. Fehler (z. B. gesperrter Speicher) werden ignoriert.
 */
(function () {
  try {
    var t = localStorage.getItem('tsu_theme');
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* ignorieren */ }
})();
