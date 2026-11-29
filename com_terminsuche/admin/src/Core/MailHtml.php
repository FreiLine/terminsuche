<?php
/**
 * terminsuche – HTML-Fassung der Infomails zu Premium/Lizenz (seit 2.77.0).
 *
 * Wandelt den bisherigen Mailtext (Klartext) in eine einfach gestaltete HTML-Mail um: Kopfzeile mit Logo, gut lesbarer Text, hervorgehobener
 * Lizenzschlüssel, Fusszeile mit verlinktem Logo. Der Klartext bleibt als Alternative (multipart/alternative) erhalten. Nur Tabellen-Layout und
 * Inline-Styles (E-Mail-Programme), keine Skripte, keine externen Schriften; das Logo ist ein Bild von terminsuche.ch (Alternativtext vorhanden).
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
    public const LOGO = 'https://terminsuche.ch/media/com_terminsuche/images/icon-192.png';
    private const ACCENT = '#5b43e8';

    private const T = [
        'de' => ['auto' => 'Diese Nachricht wurde automatisch von terminsuche.ch gesendet.', 'pay' => 'Jetzt bezahlen', 'inv' => 'PDF öffnen', 'alt' => 'terminsuche.ch Logo'],
        'fr' => ['auto' => 'Ce message a été envoyé automatiquement par terminsuche.ch.', 'pay' => 'Payer maintenant', 'inv' => 'Ouvrir le PDF', 'alt' => 'Logo terminsuche.ch'],
        'it' => ['auto' => 'Questo messaggio è stato inviato automaticamente da terminsuche.ch.', 'pay' => 'Paga ora', 'inv' => 'Apri il PDF', 'alt' => 'Logo terminsuche.ch'],
        'en' => ['auto' => 'This message was sent automatically by terminsuche.ch.', 'pay' => 'Pay now', 'inv' => 'Open PDF', 'alt' => 'terminsuche.ch logo'],
    ];

    private static function e(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

    /** Wortmarke «terminsuche» (Text, damit sie auch ohne Bilder erscheint) */
    private static function wordmark(string $termin, string $suche, string $size): string
    {
        return '<span style="font-family:Arial,Helvetica,sans-serif;font-size:' . $size . ';font-weight:700;letter-spacing:-0.5px;color:' . $termin . ';">termin<span style="color:' . $suche . ';">suche</span></span>';
    }

    /** Text einer Zeile: maskieren, Adressen verlinken (Zahlungs-/Rechnungslinks mit kurzer Beschriftung), Lizenzschlüssel und Verwaltungscode hervorheben */
    private static function inline(string $line, array $t): string
    {
        $parts = preg_split('~(https?://[^\s<>"]+)~u', $line, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$line];
        $out = '';
        foreach ($parts as $i => $p) {
            if ($i % 2 === 1) {
                $label = str_contains($p, 'action=pay') ? $t['pay'] : (str_contains($p, 'action=invoice') ? $t['inv'] : $p);
                $out .= '<a href="' . self::e($p) . '" style="color:' . self::ACCENT . ';font-weight:700;text-decoration:underline;word-break:break-all;">' . self::e($label) . '</a>';
                continue;
            }
            $e = self::e($p);
            $out .= preg_replace_callback('/\b(?:[A-Z2-9]{5}(?:-[A-Z2-9]{5}){3}|[A-Z2-9]{4}(?:-[A-Z2-9]{4}){4})\b/', // seit 2.128.0 auch der Verwaltungscode (Vierergruppen)
                static fn(array $m): string =>
                '<span style="display:inline-block;margin:4px 0;padding:8px 12px;background:#f2f0ff;border:1px dashed ' . self::ACCENT . ';border-radius:8px;font-family:Consolas,\'Courier New\',monospace;font-size:17px;font-weight:700;letter-spacing:1px;color:#1b1633;">' . $m[0] . '</span>', $e) ?? $e;
        }
        return $out;
    }

    /**
     * Zentraler Versand aller automatischen Mails (Konto, Einladung, Premium, Hinweise): HTML mit Klartext als Alternative, sofern der Mailer das kann;
     * sonst wie bisher Klartext. Rückgabe wie Mailer::send().
     */
    public static function send(?Mailer $mailer, string $to, string $subject, string $text, string $lang = 'de'): bool
    {
        if ($mailer === null) return false;
        if ($mailer instanceof HtmlMailer) return $mailer->sendHtml($to, $subject, $text, self::render($lang, $subject, $text));
        return $mailer->send($to, $subject, $text);
    }

    /**
     * Seit 2.136.0: Meldung an den Betreiber mit Wichtigkeit «hoch» (Widerruf). Mailer ohne PriorityMailer versenden sie als normale Mail.
     * BACKWARD COMPATIBILITY: neue Methode, bestehende Aufrufe unverändert.
     */
    public static function sendPriority(?Mailer $mailer, string $to, string $subject, string $text): bool
    {
        if ($mailer === null) return false;
        if ($mailer instanceof PriorityMailer) return $mailer->sendPriority($to, $subject, $text, self::render('de', $subject, $text));
        return self::send($mailer, $to, $subject, $text, 'de');
    }

    public static function render(string $lang, string $subject, string $text): string
    {
        $t = self::T[LicenseTexts::lang($lang)];
        $paras = preg_split('/\n{2,}/', trim(str_replace("\r", '', $text))) ?: [];
        $body = '';
        foreach ($paras as $para) {
            $lines = array_map(static fn(string $l): string => self::inline($l, $t), explode("\n", $para));
            $body .= '<p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1b1633;">' . implode('<br>', $lines) . '</p>';
        }
        $logo = '<img src="' . self::LOGO . '" width="%d" height="%d" alt="' . self::e($t['alt']) . '" style="display:block;border:0;border-radius:%dpx;">';
        $site = self::SITE;
        return '<!DOCTYPE html><html lang="' . self::e(LicenseTexts::lang($lang)) . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            . '<meta name="color-scheme" content="light"><title>' . self::e($subject) . '</title></head>'
            . '<body style="margin:0;padding:0;background:#f4f3fb;">'
            . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f3fb;"><tr><td align="center" style="padding:24px 12px;">'
            . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6e3f7;">'
            // Kopfzeile
            . '<tr><td bgcolor="' . self::ACCENT . '" style="background:' . self::ACCENT . ';padding:22px 28px;">'
            . '<a href="' . $site . '" style="text-decoration:none;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            . '<td style="padding-right:12px;">' . sprintf($logo, 44, 44, 10) . '</td>'
            . '<td style="vertical-align:middle;">' . self::wordmark('#ffffff', '#d9d4ff', '26px') . '</td></tr></table></a></td></tr>'
            // Inhalt
            . '<tr><td style="padding:28px 28px 12px 28px;"><h1 style="margin:0 0 18px 0;font-family:Arial,Helvetica,sans-serif;font-size:20px;line-height:1.3;color:#1b1633;">' . self::e($subject) . '</h1>' . $body . '</td></tr>'
            // Fusszeile mit verlinktem Logo
            . '<tr><td style="padding:18px 28px 26px 28px;border-top:1px solid #ece9fa;" align="center">'
            . '<a href="' . $site . '" style="text-decoration:none;display:inline-block;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>'
            . '<td style="padding-right:8px;">' . sprintf($logo, 32, 32, 8) . '</td><td style="vertical-align:middle;">' . self::wordmark('#1b1633', self::ACCENT, '20px') . '</td></tr></table></a>'
            . '<p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#6b6786;">FreiLine GmbH · <a href="' . $site . '" style="color:#6b6786;">terminsuche.ch</a><br>' . self::e($t['auto']) . '</p>'
            . '</td></tr></table></td></tr></table></body></html>';
    }
}
