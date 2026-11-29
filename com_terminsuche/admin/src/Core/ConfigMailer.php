<?php
/**
 * BACKWARD COMPATIBILITY: Versand wie bisher in f/api.php über die Einstellungen aus
 * terminsuche-private/config.php (SMTP mit SSL/465 oder STARTTLS/587, AUTH LOGIN; nie mail()).
 * Testbetrieb: 'mail_dir' legt Mails als .eml-Dateien ab.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class ConfigMailer implements PriorityMailer
{
    public function __construct(private array $c) {}

    /** Konfigurationsdatei suchen (gleiche Orte wie bisher, bevorzugt ausserhalb des Webroots). */
    public static function load(string $root): array
    {
        $cands = [];
        $env = getenv('TSU_CONFIG');
        if (\is_string($env) && $env !== '') $cands[] = $env;
        $cands[] = \dirname($root, 2) . '/terminsuche-private/config.php';
        $cands[] = \dirname($root) . '/terminsuche-private/config.php';
        $cands[] = $root . '/f/private/config.php';
        foreach ($cands as $f) {
            if (@is_file($f) && @is_readable($f)) { $c = include $f; return \is_array($c) ? $c : []; }
        }
        return [];
    }

    public function baseUrl(): string { return (string) ($this->c['base_url'] ?? ''); }

    public function enabled(): bool
    {
        return !empty($this->c['mail_dir']) || !empty($this->c['smtp']['host']);
    }

    public function send(string $to, string $subject, string $text): bool
    {
        return $this->deliver($to, $subject, $text, null);
    }

    /** Seit 2.77.0: multipart/alternative (Klartext + HTML) */
    public function sendHtml(string $to, string $subject, string $text, string $html): bool
    {
        return $this->deliver($to, $subject, $text, $html);
    }

    /** Seit 2.136.0: Mail mit Wichtigkeit «hoch» (Widerruf-Meldung an den Betreiber) */
    public function sendPriority(string $to, string $subject, string $text, string $html): bool
    {
        return $this->deliver($to, $subject, $text, $html, true);
    }

    private function deliver(string $to, string $subject, string $text, ?string $html, bool $high = false): bool
    {
        $c = $this->c;
        $from = (string) ($c['smtp']['from'] ?? ($c['smtp']['user'] ?? ''));
        $fromName = (string) ($c['smtp']['from_name'] ?? 'terminsuche.ch');
        if (!FormApi::validEmail($to) || !FormApi::validEmail($from)) return false;
        $domain = substr((string) strrchr($from, '@'), 1);
        $msg = 'Date: ' . date(DATE_RFC2822) . "\r\n"
            . 'From: =?UTF-8?B?' . base64_encode($fromName) . "?= <$from>\r\n"
            . "To: <$to>\r\n"
            . 'Subject: =?UTF-8?B?' . base64_encode($subject) . "?=\r\n"
            . 'Message-ID: <' . bin2hex(random_bytes(12)) . "@$domain>\r\n"
            . "MIME-Version: 1.0\r\n"
            . "Auto-Submitted: auto-generated\r\n"
            . ($high ? "Importance: High\r\nX-Priority: 1 (Highest)\r\nX-MSMail-Priority: High\r\n" : '');
        if ($html === null) {
            $msg .= "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text), 76, "\r\n");
        } else {
            $bd = 'tsu' . bin2hex(random_bytes(12));
            $msg .= "Content-Type: multipart/alternative; boundary=\"$bd\"\r\n\r\n"
                . "--$bd\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text), 76, "\r\n")
                . "--$bd\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html), 76, "\r\n")
                . "--$bd--\r\n";
        }
        if (!empty($c['mail_dir'])) {
            if (!is_dir($c['mail_dir'])) @mkdir($c['mail_dir'], 0700, true);
            return @file_put_contents($c['mail_dir'] . '/' . microtime(true) . '-' . bin2hex(random_bytes(3)) . '.eml', $msg) !== false;
        }
        $s = $c['smtp'] ?? [];
        $host = (string) ($s['host'] ?? ''); $port = (int) ($s['port'] ?? 465);
        $secure = (string) ($s['secure'] ?? ($port === 465 ? 'ssl' : 'starttls'));
        $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host]]);
        $fp = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
        if (!$fp) { error_log('tsu smtp connect: ' . $errstr); return false; }
        stream_set_timeout($fp, 15);
        $read = function () use ($fp): string { $r = ''; while (($l = fgets($fp, 1024)) !== false) { $r .= $l; if (\strlen($l) < 4 || $l[3] !== '-') break; } return $r; };
        $cmd = function (?string $line, array $ok) use ($fp, $read): bool {
            if ($line !== null) fwrite($fp, $line . "\r\n");
            $r = $read();
            if (!\in_array((int) substr($r, 0, 3), $ok, true)) { error_log('tsu smtp: ' . trim($r)); return false; }
            return true;
        };
        $ehlo = 'EHLO ' . (preg_replace('/[^A-Za-z0-9.-]/', '', (string) parse_url($this->baseUrl(), PHP_URL_HOST)) ?: 'localhost');
        $ok = $cmd(null, [220]) && $cmd($ehlo, [250]);
        if ($ok && $secure === 'starttls') {
            $ok = $cmd('STARTTLS', [220]) && @stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT) && $cmd($ehlo, [250]);
        }
        $ok = $ok && $cmd('AUTH LOGIN', [334]) && $cmd(base64_encode((string) ($s['user'] ?? '')), [334]) && $cmd(base64_encode((string) ($s['pass'] ?? '')), [235])
            && $cmd("MAIL FROM:<$from>", [250]) && $cmd("RCPT TO:<$to>", [250, 251]) && $cmd('DATA', [354])
            && $cmd($msg . "\r\n.", [250]);
        @fwrite($fp, "QUIT\r\n"); @fclose($fp);
        return $ok;
    }
}
