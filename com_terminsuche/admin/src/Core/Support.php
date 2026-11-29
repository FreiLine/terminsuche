<?php
/**
 * Gemeinsame Hilfen für beide APIs: Base64url, Origin-Prüfung (CSRF-Schutz),
 * JSON-Body, Blob-Validierung, Rate-Limit (in der Datenbank, IP nur als HMAC).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class Support
{
    public const RATE_WINDOW = 60;

    public function __construct(private Db $db, private Request $req) {}

    public static function b64u(string $bin): string { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
    public static function randomId(int $bytes = 12): string { return self::b64u(random_bytes($bytes)); }
    public static function validId(string $id): bool { return preg_match('/\A[A-Za-z0-9_-]{16,32}\z/D', $id) === 1; }

    public function requireMethod(string $method): void
    {
        if ($this->req->method !== $method) throw new ApiException('method_not_allowed', 405, ['Allow' => $method]);
    }

    /** Wie bisher: nur die eigene Origin (https) – lokal zusätzlich http://localhost. */
    /**
     * SECURITY-HINWEIS: Das ist reine Browser-Hygiene (blockiert fremde Webseiten, die per Browser anfragen). Anfragen ohne
     * Origin/Referer (curl, Skripte) werden bewusst durchgelassen; es gibt keine Cookies/Sessions, also kein CSRF. Gegen
     * Missbrauch durch Skripte schützen nur die Rate-Limits (rateLimit), nicht diese Prüfung.
     */
    public function validateOrigin(): void
    {
        $host   = (string) ($this->req->server['HTTP_HOST'] ?? '');
        $origin = $this->req->header('Origin');
        $local  = \in_array($this->req->server['SERVER_NAME'] ?? '', ['localhost', '127.0.0.1'], true);
        $ok = ['https://' . $host]; if ($local) $ok[] = 'http://' . $host;
        if ($origin !== '') { if (!\in_array(rtrim($origin, '/'), $ok, true)) throw new ApiException('forbidden', 403); return; }
        $ref = $this->req->header('Referer');
        if ($ref !== '') { foreach ($ok as $o) if (str_starts_with($ref, $o . '/')) return; throw new ApiException('forbidden', 403); }
    }

    public function jsonBody(int $maxBody): array
    {
        if ((int) ($this->req->server['CONTENT_LENGTH'] ?? 0) > $maxBody || \strlen($this->req->rawBody) > $maxBody) throw new ApiException('body_too_large', 413);
        $type = strtolower(trim(explode(';', (string) ($this->req->server['CONTENT_TYPE'] ?? ''))[0]));
        if ($type !== 'application/json') throw new ApiException('unsupported_media_type', 415);
        try { $b = json_decode($this->req->rawBody, true, 32, JSON_THROW_ON_ERROR); } catch (\JsonException) { throw new ApiException('invalid_json'); }
        if (!\is_array($b)) throw new ApiException('invalid_json');
        return $b;
    }

    public static function blob(mixed $blob, int $max): string
    {
        if (!\is_string($blob) || $blob === '' || \strlen($blob) > $max) throw new ApiException('bad_blob');
        if (preg_match('/\A[A-Za-z0-9_-]+\z/D', $blob) !== 1) throw new ApiException('bad_blob');
        return $blob;
    }

    public static function str(array $b, string $k): string { return \is_string($b[$k] ?? null) ? $b[$k] : ''; }

    /** Geheimer Server-Schlüssel (einmal erzeugt, in der Tabelle meta). */
    public function secret(string $name = 'salt'): string
    {
        $r = $this->db->one('SELECT v FROM ' . $this->db->t('meta') . ' WHERE k = ?', [$name]);
        if ($r) return (string) $r['v'];
        $v = self::b64u(random_bytes(32));
        try { $this->db->exec('INSERT INTO ' . $this->db->t('meta') . ' (k, v) VALUES (?, ?)', [$name, $v]); }
        catch (\Throwable) { /* gleichzeitig angelegt */ }
        return (string) $this->db->one('SELECT v FROM ' . $this->db->t('meta') . ' WHERE k = ?', [$name])['v'];
    }

    /**
     * Seit 2.67.9: kurzlebiger Nachweis «Konto einer Organisation mit aktiver Lizenz» (Format «Ablauf.HMAC»). Wird nach Konto-Nachweis ausgestellt (org_pro)
     * und von TerminApi::attach akzeptiert – der Lizenzschlüssel selbst liegt nur als Hash vor und ist Mitgliedern nicht bekannt.
     */
    public function proIssue(int $ttl = 900): string
    {
        $e = time() + $ttl;
        return $e . '.' . self::b64u(hash_hmac('sha256', 'pro|' . $e, $this->secret('pro'), true));
    }

    public function proCheck(string $tok): bool
    {
        if (preg_match('/\A(\d{10})\.([A-Za-z0-9_-]{43})\z/D', $tok, $m) !== 1 || (int) $m[1] < time()) return false;
        return hash_equals(self::b64u(hash_hmac('sha256', 'pro|' . $m[1], $this->secret('pro'), true)), $m[2]);
    }

    /** Rate-Limit pro Bucket und IP (IP nur als HMAC gespeichert, Einträge laufen nach 60 s ab). */
    /**
     * Zählt eine Anfrage und wirft 429, wenn das Limit überschritten ist.
     * Seit 2.46.2 (additiv): $window (Sekunden, Standard 60) und $subject. Ohne $subject zählt die Client-IP; mit $subject
     * zählt dieser Wert (z. B. die Umfrage-ID für ein Limit je Umfrage, unabhängig von der IP). Nie innerhalb einer
     * anderen Transaktion aufrufen.
     */
    public function rateLimit(string $bucket, int $limit, int $window = self::RATE_WINDOW, ?string $subject = null): void
    {
        $who = $subject !== null ? 'subj:' . $subject : (string) ($this->req->server['REMOTE_ADDR'] ?? 'unknown');
        $key = substr(hash_hmac('sha256', $who, $this->secret()), 0, 40);
        $t = $this->db->t('ratelimit'); $now = time();
        $this->db->transaction(function () use ($t, $bucket, $key, $limit, $now, $window) {
            $row = $this->db->one("SELECT cnt, reset_at FROM $t WHERE bucket = ? AND client = ?" . $this->db->forUpdate(), [$bucket, $key]);
            if (!$row || (int) $row['reset_at'] <= $now) {
                if ($row) $this->db->exec("UPDATE $t SET cnt = 1, reset_at = ? WHERE bucket = ? AND client = ?", [$now + $window, $bucket, $key]);
                else $this->db->exec("INSERT INTO $t (bucket, client, cnt, reset_at) VALUES (?, ?, 1, ?)", [$bucket, $key, $now + $window]);
                return;
            }
            if ((int) $row['cnt'] >= $limit) throw new ApiException('rate_limited', 429, ['Retry-After' => (string) max(1, (int) $row['reset_at'] - $now)]);
            $this->db->exec("UPDATE $t SET cnt = cnt + 1 WHERE bucket = ? AND client = ?", [$bucket, $key]);
        });
        if (random_int(1, 100) === 1) $this->db->exec("DELETE FROM $t WHERE reset_at < ?", [$now - 3600]);
    }

    /**
     * Seit 2.53.5: Tagesbudget in Bytes je Client (gleiche Tabelle wie rateLimit, IP nur als HMAC). Zählt $bytes zum Zähler
     * und wirft 429 («quota»), wenn $limit überschritten würde. Normale Nutzung (wenige hundert Bytes je Stimme) ist unberührt.
     * Nie innerhalb einer anderen Transaktion aufrufen.
     */
    public function budget(string $bucket, int $bytes, int $limit, int $window = 86400): void
    {
        $key = substr(hash_hmac('sha256', (string) ($this->req->server['REMOTE_ADDR'] ?? 'unknown'), $this->secret()), 0, 40);
        $t = $this->db->t('ratelimit'); $now = time();
        $this->db->transaction(function () use ($t, $bucket, $key, $bytes, $limit, $now, $window) {
            $row = $this->db->one("SELECT cnt, reset_at FROM $t WHERE bucket = ? AND client = ?" . $this->db->forUpdate(), [$bucket, $key]);
            if (!$row || (int) $row['reset_at'] <= $now) {
                if ($bytes > $limit) throw new ApiException('quota', 429);
                if ($row) $this->db->exec("UPDATE $t SET cnt = ?, reset_at = ? WHERE bucket = ? AND client = ?", [$bytes, $now + $window, $bucket, $key]);
                else $this->db->exec("INSERT INTO $t (bucket, client, cnt, reset_at) VALUES (?, ?, ?, ?)", [$bucket, $key, $bytes, $now + $window]);
                return;
            }
            if ((int) $row['cnt'] + $bytes > $limit) throw new ApiException('quota', 429, ['Retry-After' => (string) max(1, (int) $row['reset_at'] - $now)]);
            $this->db->exec("UPDATE $t SET cnt = cnt + ? WHERE bucket = ? AND client = ?", [$bytes, $bucket, $key]);
        });
    }
}
