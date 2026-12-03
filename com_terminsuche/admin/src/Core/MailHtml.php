<?php
/**
 * terminsuche – HTML-Fassung aller automatischen Systemmails (seit 2.77.0; Design-System 2.132 seit 2.139.0).
 *
 * Wandelt den Mailtext (Klartext) in eine HTML-Mail im Design-System 2.132 um: weisse Kopfzeile mit Logo und Wortmarke, Symbolkachel und
 * Kennzeichnung je Mailart, gut lesbarer Text (Atkinson Hyperlegible mit Rückfallschriften, 16 px), Handlungsknopf in #5B43E8, hervorgehobene Codes
 * (Lizenzschlüssel, Verwaltungscode, Wiederherstellungscode), Tabellen für Belege und Angaben, Fusszeile. Der Klartext bleibt als Alternative
 * (multipart/alternative) unverändert erhalten.
 *
 * Mailtauglich: nur Tabellen-Layout und Inline-Styles, keine Skripte, keine Verläufe, keine Schatten, Radien 6/10/14 px (Outlook ignoriert Radien
 * und zeigt eckige Flächen – gewollt). Schriften und Bilder liegen auf terminsuche.ch (kein CDN, kein Drittanbieter); ohne geladene Bilder/Schriften
 * erscheinen Alternativtexte und Rückfallschriften. Dunkelmodus über prefers-color-scheme (Apple Mail, iOS-Mail, Outlook-Apps); andere Programme
 * zeigen die helle Fassung oder färben selbst um.
 *
 * BACKWARD COMPATIBILITY: send()/sendPriority()/render() behalten ihre bisherigen Parameter; die Mailart ($kind) ist ein zusätzlicher, optionaler
 * letzter Parameter. Ohne Mailart erscheint die Mail im neuen Design ohne Symbolkachel und ohne Kennzeichnung.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class MailHtml
{
    public const SITE = 'https://terminsuche.ch';
    public const IMG = 'https://terminsuche.ch/media/com_terminsuche/images/';
    public const LOGO = 'https://terminsuche.ch/media/com_terminsuche/images/icon-192.png';
    /** Cache-Parameter für Mailbilder/-schriften (bei neuen Bildern erhöhen) */
    private const V = '2139';

    // Design-System 2.132 (ui.css): Akzent, Tinte, Linien, Töne
    private const ACCENT = '#5b43e8';
    private const ACCENT_TX = '#4a33d1';
    private const INK = '#1a1730';
    private const INK2 = '#5a5672';
    private const PAPER = '#f7f6fb';
    private const LINE = '#e3e0ee';
    private const LINE_S = '#cfcae0';
    private const TINT = '#f1effa';
    private const FONT = "'Atkinson Hyperlegible','Segoe UI','Helvetica Neue',Arial,sans-serif";
    private const MONO = "'IBM Plex Mono',Consolas,'SF Mono',Menlo,'Courier New',monospace";

    /**
     * Mailarten: [Symbol, Ton, Kennzeichnung, Knopf]. Symbol/Ton entsprechen den Dateien media/images/mail/ic-<Symbol>-<Ton>.png (seit 2.149.1 nur das helle Symbol, die Dateien -d.png bleiben für ältere Mails).
     * Kennzeichnung (eyebrow) und Knopf verweisen auf T[...]['eyebrow'] bzw. T[...]['btn'].
     */
    public const KINDS = [
        // Konto und Organisation (FormApi)
        'account_key'   => ['mail', 'accent', 'account', 'confirm'],
        'account_reset' => ['key', 'accent', 'account', 'reset'],
        'account_email' => ['mail', 'accent', 'account', 'newaddr'],
        'account_delete' => ['alert', 'coral', 'account', 'delete'], // seit 2.140.0
        'account_verify' => ['mail', 'accent', 'account', 'confirm'], // seit 2.144.0: Code und Link zur Bestätigung der Adresse
        'org_invite'    => ['org', 'accent', 'org', 'invite'],
        'org_join'      => ['team', 'accent', 'org', 'account'],
        // Premium (LicenseTexts::MAIL)
        'order'         => ['receipt', 'accent', 'premium', ''],
        'seats'         => ['team', 'accent', 'premium', ''],
        'renewal'       => ['refresh', 'accent', 'premium', ''],
        'paid'          => ['check', 'green', 'premium', ''],
        'paidnew'       => ['check', 'green', 'premium', ''],
        'reissue'       => ['key', 'accent', 'premium', ''],
        'issued'        => ['key', 'accent', 'premium', ''],
        'admincode'     => ['key', 'accent', 'premium', ''],
        'clubwait'      => ['clock', 'accent', 'premium', ''],
        'clubwaittok'   => ['clock', 'accent', 'premium', ''],
        'clubno'        => ['x', 'coral', 'premium', ''],
        'clubnotok'     => ['x', 'coral', 'premium', ''],
        'clubexp'       => ['clock', 'coral', 'premium', ''],
        'clubexptok'    => ['clock', 'coral', 'premium', ''],
        'renewauto'     => ['refresh', 'accent', 'premium', ''],
        'chargefail'    => ['alert', 'coral', 'premium', ''],
        'chargefinal'   => ['alert', 'coral', 'premium', ''],
        // Widerruf an die Kundschaft (Withdrawal::MAIL)
        'wd_ok'         => ['wallet', 'green', 'wd', ''],
        'wd_manual'     => ['wallet', 'accent', 'wd', ''],
        'wd_review'     => ['clock', 'accent', 'wd', ''],
        'wd_rejected'   => ['x', 'coral', 'wd', ''],
        // Meldungen an den Betreiber (nur Deutsch)
        'op_ok'         => ['check', 'green', 'op', ''],
        'op_manual'     => ['alert', 'coral', 'op', ''],
        'op_review'     => ['alert', 'coral', 'op', ''],
        'op_notice'     => ['info', 'accent', 'op', ''],
        'monitor'       => ['db', 'accent', 'monitor', ''],
    ];

    private const T = [
        'de' => ['auto' => 'Diese Nachricht wurde automatisch von terminsuche.ch gesendet.', 'pay' => 'Jetzt bezahlen', 'inv' => 'PDF öffnen', 'alt' => 'terminsuche.ch Logo',
            'eyebrow' => ['account' => 'Konto', 'org' => 'Organisation', 'premium' => 'Premium', 'wd' => 'Widerruf', 'op' => 'Meldung an den Betreiber', 'monitor' => 'Speicher-Wächter'],
            'btn' => ['confirm' => 'E-Mail-Adresse bestätigen', 'reset' => 'Neues Passwort festlegen', 'newaddr' => 'Neue Adresse bestätigen', 'invite' => 'Einladung öffnen', 'account' => 'Konto öffnen', 'delete' => 'Löschung bestätigen'],
            'st' => ['crit' => 'Kritisch', 'warn' => 'Warnung', 'ok' => 'In Ordnung'], 'imp' => 'Wichtig', 'ft' => 'Eine Entwicklung der FreiLine GmbH'],
        'ch' => ['auto' => 'Die Nachricht isch automatisch vo terminsuche.ch gschickt worde.', 'pay' => 'Jetzt zahle', 'inv' => 'PDF ufmache', 'alt' => 'terminsuche.ch Logo',
            'eyebrow' => ['account' => 'Konto', 'org' => 'Organisation', 'premium' => 'Premium', 'wd' => 'Widerruf', 'op' => 'Meldig a de Betreiber', 'monitor' => 'Speicher-Wächter'],
            'btn' => ['confirm' => 'E-Mail-Adrässe bestätige', 'reset' => 'Neus Passwort setze', 'newaddr' => 'Neui Adrässe bestätige', 'invite' => 'Iiladig ufmache', 'account' => 'Konto ufmache', 'delete' => 'Löschig bestätige'],
            'st' => ['crit' => 'Kritisch', 'warn' => 'Warnig', 'ok' => 'I Ornig'], 'imp' => 'Wichtig', 'ft' => 'E Entwicklig vo de FreiLine GmbH'],
        'fr' => ['auto' => 'Ce message a été envoyé automatiquement par terminsuche.ch.', 'pay' => 'Payer maintenant', 'inv' => 'Ouvrir le PDF', 'alt' => 'Logo terminsuche.ch',
            'eyebrow' => ['account' => 'Compte', 'org' => 'Organisation', 'premium' => 'Premium', 'wd' => 'Rétractation', 'op' => 'Message à l’exploitante', 'monitor' => 'Surveillance du stockage'],
            'btn' => ['confirm' => 'Confirmer l’adresse e-mail', 'reset' => 'Définir un nouveau mot de passe', 'newaddr' => 'Confirmer la nouvelle adresse', 'invite' => 'Ouvrir l’invitation', 'account' => 'Ouvrir le compte', 'delete' => 'Confirmer la suppression'],
            'st' => ['crit' => 'Critique', 'warn' => 'Avertissement', 'ok' => 'Correct'], 'imp' => 'Important', 'ft' => 'Un développement de FreiLine GmbH'],
        'it' => ['auto' => 'Questo messaggio è stato inviato automaticamente da terminsuche.ch.', 'pay' => 'Paga ora', 'inv' => 'Apri il PDF', 'alt' => 'Logo terminsuche.ch',
            'eyebrow' => ['account' => 'Account', 'org' => 'Organizzazione', 'premium' => 'Premium', 'wd' => 'Revoca', 'op' => 'Messaggio alla gestrice', 'monitor' => 'Controllo dello spazio'],
            'btn' => ['confirm' => 'Conferma l’indirizzo e-mail', 'reset' => 'Imposta una nuova password', 'newaddr' => 'Conferma il nuovo indirizzo', 'invite' => 'Apri l’invito', 'account' => 'Apri l’account', 'delete' => 'Conferma l’eliminazione'],
            'st' => ['crit' => 'Critico', 'warn' => 'Avviso', 'ok' => 'In ordine'], 'imp' => 'Importante', 'ft' => 'Uno sviluppo di FreiLine GmbH'],
        'en' => ['auto' => 'This message was sent automatically by terminsuche.ch.', 'pay' => 'Pay now', 'inv' => 'Open PDF', 'alt' => 'terminsuche.ch logo',
            'eyebrow' => ['account' => 'Account', 'org' => 'Organisation', 'premium' => 'Premium', 'wd' => 'Withdrawal', 'op' => 'Message to the operator', 'monitor' => 'Storage monitor'],
            'btn' => ['confirm' => 'Confirm email address', 'reset' => 'Set a new password', 'newaddr' => 'Confirm new address', 'invite' => 'Open invitation', 'account' => 'Open account', 'delete' => 'Confirm deletion'],
            'st' => ['crit' => 'Critical', 'warn' => 'Warning', 'ok' => 'OK'], 'imp' => 'Important', 'ft' => 'A product of FreiLine GmbH'],
    ];

    /** Codes: Lizenzschlüssel (5×4 Zeichen), Verwaltungscode (4×5, seit 2.128.0) und Wiederherstellungscode (Vierergruppen) */
    /** Codes in Gruppen zu 4–5 Zeichen mit Bindestrich, mind. 4 Gruppen und vollständig (Lizenzschlüssel 4×5, Verwaltungscode, Wiederherstellungscode 8×4, auch längere) */
    private const CODE_RE = '/(?<![A-Z0-9-])[A-Z2-9]{4,5}(?:-[A-Z2-9]{4,5}){3,}(?![A-Z0-9-])/';
    private const URL_RE = '~(https?://[^\s<>"]+)~u';
    /** Seit 2.144.0: Bestätigungscode (6 Ziffern, «123 456») allein auf einer Zeile → Codeblock */
    private const OTP_RE = '/\A\d{3} \d{3}\z/';

    private static function e(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

    /** Sprache der Mail: de, ch (Schweizerdeutsch), fr, it, en; alles andere = de */
    private static function lang(string $l): string { return \in_array($l, ['ch', 'fr', 'it', 'en'], true) ? $l : 'de'; }

    /** Wortmarke «terminsuche.ch» (Text, damit sie auch ohne Bilder erscheint) wie in Kopfzeile und Footer-Banner */
    private static function wordmark(string $size): string
    {
        return '<span class="m-tx" style="font-family:' . self::FONT . ';font-size:' . $size . ';font-weight:700;letter-spacing:-0.02em;color:' . self::INK . ';">termin<span class="m-ac" style="color:' . self::ACCENT . ';">suche</span><span class="m-tx2" style="color:' . self::INK2 . ';">.ch</span></span>';
    }

    // ------------------------------------------------------------------ Textteile

    /** Zeile: maskieren, Adressen verlinken (Zahlungs-/Rechnungslinks mit kurzer Beschriftung), Codes hervorheben (Rückfall, wenn nicht als Block ausgegeben) */
    private static function inline(string $line, array $t): string
    {
        $parts = preg_split(self::URL_RE, $line, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$line];
        $out = '';
        foreach ($parts as $i => $p) {
            if ($i % 2 === 1) {
                $label = str_contains($p, 'action=pay') ? $t['pay'] : (str_contains($p, 'action=invoice') ? $t['inv'] : $p);
                $out .= '<a class="m-lnk" href="' . self::e($p) . '" style="color:' . self::ACCENT_TX . ';font-weight:700;text-decoration:underline;word-break:break-all;">' . self::e($label) . '</a>';
                continue;
            }
            $e = self::e($p);
            $out .= preg_replace_callback(self::CODE_RE, static fn(array $m): string => self::codeSpan($m[0]), $e) ?? $e;
        }
        return $out;
    }

    private static function codeSpan(string $code): string
    {
        return '<span class="m-code" style="display:inline-block;margin:2px 0;padding:6px 10px;background:' . self::TINT . ';border:1px solid ' . self::LINE_S . ';border-radius:6px;font-family:' . self::MONO . ';font-size:16px;font-weight:700;letter-spacing:1px;color:' . self::INK . ';">' . $code . '</span>';
    }

    /** Code als eigener Block (Lizenzschlüssel, Verwaltungscode, Wiederherstellungscode): gut lesbar, markierbar, auf Mobil umbrechend */
    private static function codeBlock(string $code): string
    {
        return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px 0;"><tr><td class="m-code" style="padding:14px 16px;background:' . self::TINT . ';border:1px solid ' . self::LINE_S . ';border-radius:10px;font-family:' . self::MONO . ';font-size:18px;line-height:1.35;font-weight:700;letter-spacing:1px;color:' . self::INK . ';word-break:break-all;">' . self::e($code) . '</td></tr></table>';
    }

    private static function para(string $html, string $margin = '16px'): string
    {
        return '<p class="m-tx" style="margin:0 0 ' . $margin . ' 0;font-family:' . self::FONT . ';font-size:16px;line-height:1.55;color:' . self::INK . ';">' . $html . '</p>';
    }

    /** Handlungsknopf (primär: Akzent, sekundär: weiss mit Linie); mindestens 44 px hoch */
    private static function button(string $url, string $label, bool $primary = true, bool $showUrl = true): string
    {
        $href = self::e($url);
        if ($primary) {
            $btn = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px 0;"><tr><td bgcolor="' . self::ACCENT . '" style="background:' . self::ACCENT . ';border-radius:6px;">'
                . '<a href="' . $href . '" style="display:inline-block;padding:14px 24px;font-family:' . self::FONT . ';font-size:16px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;border-radius:6px;">' . self::e($label) . '</a></td></tr></table>';
        } else {
            $btn = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px 0;"><tr><td class="m-btn2" bgcolor="#ffffff" style="background:#ffffff;border:1px solid ' . self::LINE_S . ';border-radius:6px;">'
                . '<a class="m-tx" href="' . $href . '" style="display:inline-block;padding:13px 23px;font-family:' . self::FONT . ';font-size:16px;line-height:1.2;font-weight:700;color:' . self::INK . ';text-decoration:none;border-radius:6px;">' . self::e($label) . '</a></td></tr></table>';
        }
        $fallback = $showUrl ? '<p class="m-tx2" style="margin:0 0 16px 0;font-family:' . self::FONT . ';font-size:13px;line-height:1.5;color:' . self::INK2 . ';word-break:break-all;"><a class="m-lnk2" href="' . $href . '" style="color:' . self::INK2 . ';text-decoration:underline;">' . self::e($url) . '</a></p>' : '<div style="height:8px;line-height:8px;font-size:8px;">&nbsp;</div>';
        return $btn . $fallback;
    }

    /** Kleine Überschrift über einer Gruppe von Angaben (wie «Eyebrow» im Design-System: Grossbuchstaben, 13 px, Tintenton gedämpft) */
    private static function h2(string $text): string
    {
        return '<p class="m-tx2" style="margin:0 0 8px 0;font-family:' . self::FONT . ';font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.06em;color:' . self::INK2 . ';">' . self::e(mb_strtoupper($text)) . '</p>';
    }

    private static function kv(string $line): ?array
    {
        if (preg_match('/^([^:\n]{2,48}):\s+(\S.*)$/u', $line, $m) !== 1) return null;
        if (str_contains($m[1], 'http') || preg_match('/[.!?]\s/u', $m[1]) === 1) return null;
        return [trim($m[1]), trim($m[2])];
    }

    private static function isUpper(string $s): bool
    {
        return preg_match('/\p{L}/u', $s) === 1 && mb_strtoupper($s) === $s;
    }

    /** Tabelle aus «Angabe: Wert»-Zeilen; Zeilen ohne Doppelpunkt laufen über die ganze Breite */
    private static function table(array $lines, array $t, bool $bold = true): string
    {
        $rows = '';
        $fw = $bold ? '700' : '400';
        foreach ($lines as $l) {
            $kv = self::kv($l);
            if ($kv === null) {
                $rows .= '<tr><td colspan="2" class="m-ln m-tx" style="padding:9px 0;border-top:1px solid ' . self::LINE . ';font-family:' . self::FONT . ';font-size:15px;line-height:1.5;color:' . self::INK . ';">' . self::inline($l, $t) . '</td></tr>';
                continue;
            }
            $rows .= '<tr><td class="m-ln m-tx2" width="38%" valign="top" style="padding:9px 14px 9px 0;border-top:1px solid ' . self::LINE . ';font-family:' . self::FONT . ';font-size:14px;line-height:1.5;color:' . self::INK2 . ';">' . self::e($kv[0]) . '</td>'
                . '<td class="m-ln m-tx" valign="top" style="padding:9px 0;border-top:1px solid ' . self::LINE . ';font-family:' . self::FONT . ';font-size:15px;line-height:1.5;font-weight:' . $fw . ';color:' . self::INK . ';word-break:break-word;">' . self::inline($kv[1], $t) . '</td></tr>';
        }
        return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="m-ln" style="margin:0 0 16px 0;border-bottom:1px solid ' . self::LINE . ';">' . $rows . '</table>';
    }

    /** Hervorgehobener Hinweis (getönt, ohne Rand; wie .note/.warn im Design-System) */
    private static function note(string $inner, string $cls = 'm-note', string $bg = self::TINT, string $color = self::INK): string
    {
        return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px 0;"><tr><td class="' . $cls . '" bgcolor="' . $bg . '" style="padding:14px 16px;background:' . $bg . ';border-radius:10px;font-family:' . self::FONT . ';font-size:16px;line-height:1.55;color:' . $color . ';">' . $inner . '</td></tr></table>';
    }

    /** Speicher-Wächter: Zeilen «!! KRITISCH …», «!  Warnung …», «   ok …» (mit eingerückter Notiz) als Statuszeilen */
    private static function monitorRows(array $lines, array $t): ?string
    {
        $items = [];
        foreach ($lines as $l) {
            if (preg_match('/^(!! KRITISCH|!  Warnung|   ok)\s+(.*)$/u', $l, $m) === 1) {
                $items[] = [$m[1] === '!! KRITISCH' ? 'crit' : ($m[1] === '!  Warnung' ? 'warn' : 'ok'), trim($m[2]), ''];
            } elseif ($items && preg_match('/^\s{4,}\S/u', $l) === 1) {
                $items[\count($items) - 1][2] .= ($items[\count($items) - 1][2] !== '' ? ' ' : '') . trim($l);
            } else {
                return null;
            }
        }
        if (!$items) return null;
        $sty = ['crit' => ['m-b-crit', '#fcefe9', '#9b3217'], 'warn' => ['m-b-warn', '#fbf3e0', '#5c3f00'], 'ok' => ['m-b-ok', '#e7f4f0', '#0b5c48']];
        $rows = '';
        foreach ($items as [$st, $txt, $note]) {
            [$cls, $bg, $fg] = $sty[$st];
            $rows .= '<tr><td class="m-ln" valign="top" width="1%" style="padding:10px 12px 10px 0;border-top:1px solid ' . self::LINE . ';white-space:nowrap;"><span class="' . $cls . '" style="display:inline-block;padding:3px 8px;background:' . $bg . ';color:' . $fg . ';border-radius:6px;font-family:' . self::FONT . ';font-size:13px;line-height:1.4;font-weight:700;">' . self::e($t['st'][$st]) . '</span></td>'
                . '<td class="m-ln m-tx" valign="top" style="padding:10px 0;border-top:1px solid ' . self::LINE . ';font-family:' . self::FONT . ';font-size:15px;line-height:1.5;color:' . self::INK . ';">' . self::e($txt)
                . ($note !== '' ? '<br><span class="m-tx2" style="font-size:13px;color:' . self::INK2 . ';">' . self::e($note) . '</span>' : '') . '</td></tr>';
        }
        return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="m-ln" style="margin:0 0 16px 0;border-bottom:1px solid ' . self::LINE . ';">' . $rows . '</table>';
    }

    /** Zeilen eines Absatzes als Text, Knöpfe, Codeblöcke und Listen */
    private static function segments(array $lines, array $t, string $btnLabel, bool &$btnUsed): string
    {
        $out = ''; $buf = []; $list = [];
        $flush = static function () use (&$out, &$buf, &$list, $t): void {
            if ($buf) { $out .= self::para(implode('<br>', array_map(static fn(string $l): string => self::inline($l, $t), $buf))); $buf = []; }
            if ($list) {
                $li = '';
                foreach ($list as $l) $li .= '<li style="margin:0 0 6px 0;">' . self::inline($l, $t) . '</li>';
                $out .= '<ul class="m-tx" style="margin:0 0 16px 0;padding:0 0 0 22px;font-family:' . self::FONT . ';font-size:16px;line-height:1.55;color:' . self::INK . ';">' . $li . '</ul>';
                $list = [];
            }
        };
        foreach ($lines as $l) {
            $l = rtrim($l);
            if ($l === '') continue;
            if (preg_match('~^https?://\S+$~u', trim($l)) === 1) { // Adresse allein in der Zeile: Handlungsknopf bzw. Link
                $flush(); $u = trim($l);
                if (str_contains($u, 'action=pay')) $out .= self::button($u, $t['pay'], true, false);
                elseif (str_contains($u, 'action=invoice')) $out .= self::button($u, $t['inv'], false, false);
                elseif ($btnLabel !== '' && !$btnUsed) { $out .= self::button($u, $btnLabel, true, true); $btnUsed = true; }
                else $out .= self::para(self::inline($u, $t));
                continue;
            }
            if (preg_match('~^(.*?):\s*(https?://\S*action=pay\S*)$~u', $l, $pm) === 1) { // «Online bezahlen …: <Link>»: Text, dann Knopf
                $flush();
                $out .= self::para(self::inline(trim($pm[1]) . ':', $t), '8px') . self::button($pm[2], $t['pay'], true, false);
                continue;
            }
            if (preg_match(self::OTP_RE, trim($l)) === 1) { $flush(); $out .= self::codeBlock(trim($l)); continue; } // seit 2.144.0
            if (preg_match(self::CODE_RE, $l) === 1) { // Code: Text davor, Block, Text danach
                $flush();
                $p = preg_split(self::CODE_RE, $l, 2) ?: [$l, ''];
                preg_match(self::CODE_RE, $l, $m);
                if (trim($p[0]) !== '') $out .= self::para(self::inline(trim($p[0]), $t), '8px');
                $out .= self::codeBlock($m[0]);
                if (trim($p[1] ?? '') !== '') $buf[] = trim($p[1]);
                continue;
            }
            if (str_starts_with($l, '- ')) { if ($buf) { $flush(); } $list[] = substr($l, 2); continue; }
            if ($list) $flush();
            $buf[] = $l;
        }
        $flush();
        return $out;
    }

    /** Inhalt der Mail: Absätze → Text, Tabellen, Hinweise, Listen, Knöpfe, Codeblöcke */
    private static function body(string $text, array $t, string $kind): string
    {
        $info = self::KINDS[$kind] ?? null;
        $btnLabel = $info !== null && $info[3] !== '' ? ($t['btn'][$info[3]] ?? '') : '';
        $btnUsed = false;
        $op = str_starts_with($kind, 'op_') || $kind === 'monitor';
        $paras = preg_split('/\n{2,}/', trim(str_replace("\r", '', $text))) ?: [];
        $out = '';
        // Der Zahlungshinweis wird dem Text nachträglich angehängt (LicenseService::sendOrderMail) und stünde hinter dem Gruss: in der HTML-Fassung davor setzen
        $n = \count($paras);
        if ($n >= 3 && str_contains($paras[$n - 1], 'action=pay') && str_contains($paras[$n - 2], 'terminsuche.ch (FreiLine GmbH)')) {
            [$paras[$n - 2], $paras[$n - 1]] = [$paras[$n - 1], $paras[$n - 2]];
        }
        foreach ($paras as $i => $para) {
            $lines = explode("\n", rtrim($para));
            if ($kind === 'monitor' && ($rows = self::monitorRows($lines, $t)) !== null) { $out .= $rows; continue; }
            if (str_starts_with($kind, 'op_') && $i === 0 && \count($lines) === 1) { // erste Zeile der Betreibermeldung: Handlungshinweis
                $ok = $kind === 'op_ok';
                $out .= self::note('<strong>' . self::e(trim($lines[0])) . '</strong>', $ok ? 'm-ok' : 'm-warn', $ok ? '#e7f4f0' : '#fbf3e0', $ok ? '#0b4a3b' : '#3d2c00');
                continue;
            }
            $lines = array_values(array_filter($lines, static fn(string $l): bool => trim($l) !== ''));
            if (!$lines) continue;
            // Überschrift: Zeile in Grossbuchstaben (mit Text darunter) oder kurze Zeile über einer Angabenliste
            $head = null;
            if (\count($lines) >= 2 && preg_match(self::URL_RE, $lines[0]) !== 1 && self::kv($lines[0]) === null) {
                $rest = \array_slice($lines, 1); $kvN = \count(array_filter($rest, static fn(string $l): bool => self::kv($l) !== null));
                if (self::isUpper(trim($lines[0])) || (mb_strlen(trim($lines[0])) <= 60 && preg_match('/[.:!?;,]$/u', trim($lines[0])) !== 1 && \count($rest) >= 2 && $kvN >= (int) ceil(0.6 * \count($rest)))) {
                    $head = trim($lines[0]); $lines = $rest;
                }
            }
            $kvN = \count(array_filter($lines, static fn(string $l): bool => self::kv($l) !== null));
            $hasBlock = false;
            foreach ($lines as $l) if (preg_match('~^https?://\S+$~u', trim($l)) === 1 || preg_match(self::CODE_RE, $l) === 1 || preg_match(self::OTP_RE, trim($l)) === 1) { $hasBlock = true; break; }
            if ($kvN >= 2 && $kvN >= (int) ceil(0.6 * \count($lines)) && !$hasBlock) {
                $out .= ($head !== null ? self::h2($head) : '') . self::table($lines, $t, !$op);
            } elseif ($head !== null && self::isUpper($head) && !$op) { // z. B. «BEWAHRE DIESE E-MAIL AUF.»: Hinweis mit fetter Überschrift
                $out .= self::note('<strong>' . self::e($head) . '</strong><br>' . implode('<br>', array_map(static fn(string $l): string => self::inline($l, $t), $lines)));
            } else {
                $out .= ($head !== null ? self::h2($head) : '') . self::segments($lines, $t, $btnLabel, $btnUsed);
            }
        }
        return $out;
    }

    /** Kurzer Vorschautext (Preheader): erster Fliesstext ohne Adresse und Code; nie ein Schlüssel */
    private static function preheader(string $text): string
    {
        $paras = preg_split('/\n{2,}/', trim(str_replace("\r", '', $text))) ?: [];
        foreach ($paras as $i => $p) {
            $one = trim(preg_replace('/\s+/u', ' ', $p) ?? '');
            if ($one === '' || $i === 0 && \count($paras) > 1 && mb_strlen($one) <= 40) continue;
            if (preg_match(self::URL_RE, $one) === 1 || preg_match(self::CODE_RE, $one) === 1 || preg_match(self::OTP_RE, $one) === 1 || self::isUpper($one)) continue;
            return mb_strlen($one) > 110 ? rtrim(mb_substr($one, 0, 107)) . '…' : $one;
        }
        return '';
    }

    // ------------------------------------------------------------------ Versand

    /**
     * Zentraler Versand aller automatischen Mails (Konto, Einladung, Premium, Hinweise): HTML mit Klartext als Alternative, sofern der Mailer das kann;
     * sonst wie bisher Klartext. Rückgabe wie Mailer::send(). $kind: Mailart (siehe KINDS) für Symbol, Kennzeichnung und Knopf; leer = neutral.
     */
    public static function send(?Mailer $mailer, string $to, string $subject, string $text, string $lang = 'de', string $kind = ''): bool
    {
        if ($mailer === null) return false;
        if ($mailer instanceof HtmlMailer) return $mailer->sendHtml($to, $subject, $text, self::render($lang, $subject, $text, $kind));
        return $mailer->send($to, $subject, $text);
    }

    /**
     * Seit 2.136.0: Meldung an den Betreiber mit Wichtigkeit «hoch» (Widerruf). Mailer ohne PriorityMailer versenden sie als normale Mail.
     * BACKWARD COMPATIBILITY: neue Methode, bestehende Aufrufe unverändert; $kind seit 2.139.0 optional.
     */
    public static function sendPriority(?Mailer $mailer, string $to, string $subject, string $text, string $kind = ''): bool
    {
        if ($mailer === null) return false;
        if ($mailer instanceof PriorityMailer) return $mailer->sendPriority($to, $subject, $text, self::render('de', $subject, $text, $kind));
        return self::send($mailer, $to, $subject, $text, 'de', $kind);
    }

    public static function render(string $lang, string $subject, string $text, string $kind = ''): string
    {
        $l = self::lang($lang); $t = self::T[$l];
        $info = self::KINDS[$kind] ?? null;
        $body = self::body($text, $t, $kind);
        $pre = self::preheader($text);
        // Betreff als Überschrift ohne den Zusatz « – terminsuche.ch [Premium]» (Marke steht in der Kopfzeile)
        $h1 = trim((string) preg_replace('/\s+[–·-]\s*terminsuche\.ch(?:\s+Premium)?\s*$/u', '', $subject));
        if ($h1 === '') $h1 = $subject;
        $site = self::SITE; $v = '?v=' . self::V;
        $fonts = '@font-face{font-family:\'Atkinson Hyperlegible\';font-style:normal;font-weight:400;font-display:swap;src:url(' . $site . '/media/com_terminsuche/fonts/atkinson-400.woff2' . $v . ') format(\'woff2\');}'
            . '@font-face{font-family:\'Atkinson Hyperlegible\';font-style:normal;font-weight:700;font-display:swap;src:url(' . $site . '/media/com_terminsuche/fonts/atkinson-700.woff2' . $v . ') format(\'woff2\');}'
            . '@font-face{font-family:\'IBM Plex Mono\';font-style:normal;font-weight:400;font-display:swap;src:url(' . $site . '/media/com_terminsuche/fonts/plexmono-400.woff2' . $v . ') format(\'woff2\');}';
        // Dunkelmodus: Grund #151027, Fläche #1C1733, Linien #2F2850/#3D3563, Text weiss/#CFC9E8, Akzenttext #C9BFFF; Knöpfe in Akzentfarbe bleiben
        $dark = '@media (prefers-color-scheme: dark){'
            . 'body,.m-page{background:#151027!important}.m-card{background:#1c1733!important;border-color:#2f2850!important}.m-foot{background:#151027!important}'
            . '.m-ln{border-color:#2f2850!important}.m-tx,.m-tx a{color:#ffffff!important}.m-tx2{color:#cfc9e8!important}.m-ac{color:#c9bfff!important}'
            . 'a.m-lnk{color:#c9bfff!important}a.m-lnk2{color:#cfc9e8!important}'
            . '.m-code{background:#261f45!important;border-color:#3d3563!important;color:#ffffff!important}.m-note{background:#241e40!important;color:#ffffff!important}'
            . '.m-warn{background:#3a2f18!important;color:#f6e3b4!important}.m-ok{background:#123a31!important;color:#bfebdd!important}'
            . '.m-btn2{background:#1c1733!important;border-color:#3d3563!important}'
            . '.m-b-crit{background:#4a2218!important;color:#ffc9b8!important}.m-b-warn{background:#3a2f18!important;color:#f6e3b4!important}.m-b-ok{background:#123a31!important;color:#bfebdd!important}}'
            . '@media (max-width:620px){.m-pad{padding-left:20px!important;padding-right:20px!important}.m-wrap{padding:12px 8px!important}}';
        $logo = '<img src="' . self::LOGO . $v . '" width="40" height="40" alt="' . self::e($t['alt']) . '" style="display:block;border:0;width:40px;height:40px;border-radius:10px;">';
        $ico = '';
        if ($info !== null) {
            [$sym, $tone] = $info;
            if ($kind === 'monitor' && (str_contains($text, '!! KRITISCH') || str_contains($text, '!  Warnung'))) $tone = 'coral';
            $u = self::IMG . 'mail/ic-' . $sym . '-' . $tone;
            /* Seit 2.149.1: nur noch das helle Symbol, auch im Dunkelmodus (Auftrag des Inhabers 03.12.2026). Vorher stand zusätzlich ein dunkles Symbol
               im HTML, das nur per CSS umgeschaltet wurde. Mailprogramme ohne Unterstützung dafür (z. B. Outlook, Webmailer) zeigten beide nebeneinander.
               BACKWARD COMPATIBILITY: Die Dateien ic-…-d.png bleiben auf dem Server, weil bereits versandte Mails darauf verweisen. */
            $ico = '<img class="m-ico-l" src="' . $u . '.png' . $v . '" width="48" height="48" alt="" style="display:block;border:0;width:48px;height:48px;margin:0 0 16px 0;">';
        }
        $eyebrow = $info !== null && ($t['eyebrow'][$info[2]] ?? '') !== ''
            ? '<p class="m-tx2" style="margin:0 0 6px 0;font-family:' . self::FONT . ';font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.06em;color:' . self::INK2 . ';">' . self::e(mb_strtoupper($t['eyebrow'][$info[2]])) . '</p>' : '';
        return '<!DOCTYPE html><html lang="' . ($l === 'ch' ? 'de-CH' : $l) . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            . '<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>' . self::e($subject) . '</title>'
            . '<style>' . $fonts . $dark . '</style></head>'
            . '<body class="m-page" style="margin:0;padding:0;background:' . self::PAPER . ';">'
            . ($pre !== '' ? '<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">' . self::e($pre) . '</div>' : '')
            . '<table role="presentation" class="m-page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' . self::PAPER . ';"><tr><td class="m-wrap" align="center" style="padding:24px 12px;">'
            . '<table role="presentation" class="m-card" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;border:1px solid ' . self::LINE . ';">'
            // Kopfzeile: deckend, Linie unten, ohne Verlauf und Glas
            . '<tr><td class="m-pad m-ln" style="padding:18px 28px;border-bottom:1px solid ' . self::LINE . ';">'
            . '<a href="' . $site . '" style="text-decoration:none;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            . '<td style="padding-right:12px;vertical-align:middle;">' . $logo . '</td>'
            . '<td style="vertical-align:middle;">' . self::wordmark('24px') . '</td></tr></table></a></td></tr>'
            // Inhalt
            . '<tr><td class="m-pad" style="padding:28px 28px 12px 28px;">' . $ico . $eyebrow
            . '<h1 class="m-tx" style="margin:0 0 20px 0;font-family:' . self::FONT . ';font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.01em;color:' . self::INK . ';">' . self::e($h1) . '</h1>' . $body . '</td></tr>'
            // Fusszeile: Fläche #F7F6FB, Linie oben
            . '<tr><td class="m-pad m-foot m-ln" bgcolor="' . self::PAPER . '" style="padding:18px 28px 22px 28px;background:' . self::PAPER . ';border-top:1px solid ' . self::LINE . ';border-radius:0 0 14px 14px;">'
            . '<p class="m-tx2" style="margin:0;font-family:' . self::FONT . ';font-size:13px;line-height:1.55;color:' . self::INK2 . ';">' . self::e($t['ft']) . ' · <a class="m-lnk2" href="' . $site . '" style="color:' . self::INK2 . ';text-decoration:underline;">terminsuche.ch</a><br>' . self::e($t['auto']) . '</p>'
            . '</td></tr></table></td></tr></table></body></html>';
    }
}
