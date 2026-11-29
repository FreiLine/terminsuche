<?php
/**
 * terminsuche – Zwei-Faktor-Authentifizierung (2FA) für Konten (seit 2.54.0).
 *
 * Methoden (pro Konto mehrere möglich): Authenticator-App (TOTP, RFC 6238) sowie Passkey / Sicherheitsschlüssel wie YubiKey
 * (WebAuthn / FIDO2) und einmalig verwendbare Wiederherstellungscodes.
 *
 * Eingesetzte Open-Source-Bibliotheken (unverändert eingebunden, siehe lib/THIRD-PARTY.md):
 *  - lbuchs/WebAuthn (MIT) – WebAuthn-Server (Registrierung und Prüfung der Signatur)
 *  - RobThree/TwoFactorAuth 3.0.3 (MIT) – TOTP (Secret, Code, Zeitfenster, otpauth-URI)
 *
 * Die Zustände liegen additiv im Konto-Datensatz (accounts.data → «mfa»). Konten ohne «mfa» verhalten sich wie bisher.
 * Zero-Knowledge bleibt unberührt: 2FA ist eine zusätzliche Zugangssperre des Servers; der Tresor bleibt mit dem
 * Passwort bzw. Wiederherstellungsschlüssel verschlüsselt. TOTP-Geheimnisse werden mit einem Schlüssel aus dem
 * Joomla-Geheimnis (nicht in der Datenbank) verschlüsselt abgelegt; von Passkeys wird nur der öffentliche Schlüssel gespeichert.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

use RobThree\Auth\TwoFactorAuth;
use lbuchs\WebAuthn\WebAuthn;
use lbuchs\WebAuthn\WebAuthnException;

final class Mfa
{
    public const MAX_FACTORS  = 10;
    public const BACKUP_COUNT = 10;
    public const TOKEN_TTL    = 28800; // 8 Stunden (Sitzung im Browser-Tab)
    public const PENDING_TTL  = 300;
    public const SETUP_TTL    = 600;
    public const MAX_TOKENS   = 8;
    public const MAX_TRIES    = 5;

    private static bool $loaded = false;
    /** @var \Closure():int */
    private \Closure $clock;

    /**
     * @param string $secret   Server-Geheimnis (Joomla-«secret», mind. 16 Zeichen) für die Verschlüsselung der TOTP-Geheimnisse
     * @param string $accKey   Konto-Schlüssel (macht den Schlüssel pro Konto verschieden)
     * @param string $rpId     WebAuthn Relying-Party-ID = Domain (ohne Port)
     */
    public function __construct(private string $secret, private string $accKey, private string $rpId, private string $rpName = 'terminsuche.ch', ?\Closure $clock = null, private string $legacyRp = '')
    {
        $this->clock = $clock ?? static fn (): int => time();
        self::autoload();
    }

    /** PSR-4-Autoloader für die mitgelieferten Bibliotheken (kein Composer nötig). */
    public static function autoload(): void
    {
        if (self::$loaded) return;
        self::$loaded = true;
        $lib = \dirname(__DIR__, 2) . '/lib';
        spl_autoload_register(static function (string $c) use ($lib): void {
            foreach (['lbuchs\\WebAuthn\\' => $lib . '/lbuchs-webauthn/src/', 'RobThree\\Auth\\' => $lib . '/robthree-twofactorauth/lib/'] as $p => $dir) {
                if (str_starts_with($c, $p)) {
                    $f = $dir . str_replace('\\', '/', substr($c, \strlen($p))) . '.php';
                    if (is_file($f)) require_once $f;
                    return;
                }
            }
        });
    }

    private function now(): int { return ($this->clock)(); }
    private static function b64(string $bin): string { return Support::b64u($bin); }
    private static function unb64(string $s): string
    {
        $r = base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - \strlen($s) % 4) % 4), true);
        if ($r === false) throw new ApiException('bad_mfa');
        return $r;
    }

    /* ------------------------------------------------------------------ Zustand */

    /**
     * seit 2.58.0 – Passkeys sind an eine Domain gebunden (WebAuthn-RP-ID). Neue Passkeys speichern ihre Domain in «rp».
     * BACKWARD COMPATIBILITY: Passkeys ohne «rp» (angelegt vor 2.58.0) gehören zur bisherigen Domain ($legacyRp, sonst die aktuelle).
     */
    private function rpOf(array $f): string
    {
        $rp = (string) ($f['rp'] ?? '');
        return $rp !== '' ? $rp : ($this->legacyRp !== '' ? $this->legacyRp : $this->rpId);
    }

    public static function enabled(array $acc): bool { return !empty($acc['mfa']['f']) && \is_array($acc['mfa']['f']); }

    private static function &st(array &$acc): array
    {
        if (!isset($acc['mfa']) || !\is_array($acc['mfa'])) $acc['mfa'] = [];
        $acc['mfa'] += ['f' => [], 'b' => [], 't' => []];
        return $acc['mfa'];
    }
    /** Räumt leeren Zustand weg, damit Konten ohne 2FA unverändert aussehen. */
    private static function tidy(array &$acc): void
    {
        if (empty($acc['mfa']['f'])) {
            // Ohne Methoden bleibt höchstens ein laufender Einrichtungsschritt («s») erhalten.
            if (!empty($acc['mfa']['s'])) $acc['mfa'] = ['s' => $acc['mfa']['s']] + (isset($acc['mfa']['uh']) ? ['uh' => $acc['mfa']['uh']] : []);
            else unset($acc['mfa']);
        } else foreach (['p', 's'] as $k) if (empty($acc['mfa'][$k])) unset($acc['mfa'][$k]);
    }

    /** Öffentliche Übersicht (ohne Geheimnisse). */
    public function summary(array $acc): array
    {
        $out = [];
        foreach ($acc['mfa']['f'] ?? [] as $f) $out[] = ['id' => $f['id'], 'type' => $f['type'], 'name' => $f['name'], 'created' => (int) $f['at'], 'last' => (int) ($f['last'] ?? 0)] + ($f['type'] === 'wa' ? ['rp' => $this->rpOf($f)] : []);
        return ['factors' => $out, 'backup' => \count($acc['mfa']['b'] ?? [])];
    }

    /* ------------------------------------------------------------------ Sitzungs-Token */

    private function tokHash(string $tok): string { return hash_hmac('sha256', $tok, $this->secret . '|' . $this->accKey); }

    public function issueToken(array &$acc): string
    {
        $st = &self::st($acc); $now = $this->now();
        $st['t'] = array_values(array_filter($st['t'], static fn ($t) => (int) $t['e'] > $now));
        $tok = Support::randomId(32);
        $st['t'][] = ['h' => $this->tokHash($tok), 'e' => $now + self::TOKEN_TTL];
        if (\count($st['t']) > self::MAX_TOKENS) $st['t'] = \array_slice($st['t'], -self::MAX_TOKENS);
        return $tok;
    }
    public function validToken(array $acc, string $tok): bool
    {
        if ($tok === '' || \strlen($tok) > 64) return false;
        $h = $this->tokHash($tok); $ok = false; $now = $this->now();
        foreach ($acc['mfa']['t'] ?? [] as $t) if ((int) $t['e'] > $now && hash_equals((string) $t['h'], $h)) $ok = true; // alle durchlaufen (konstante Zeit)
        return $ok;
    }
    public function revokeTokens(array &$acc): void { if (isset($acc['mfa'])) $acc['mfa']['t'] = []; }

    /* ------------------------------------------------------------------ TOTP */

    private function sealKey(): string { return hash_hmac('sha256', 'tsu-mfa-v1|' . $this->accKey, $this->secret, true); }
    private function seal(string $plain): string
    {
        $iv = random_bytes(12); $tag = '';
        $ct = openssl_encrypt($plain, 'aes-256-gcm', $this->sealKey(), OPENSSL_RAW_DATA, $iv, $tag, 'tsu-mfa');
        if ($ct === false) throw new ApiException('server_error', 500);
        return self::b64($iv . $tag . $ct);
    }
    private function open(string $blob): ?string
    {
        try { $raw = self::unb64($blob); } catch (ApiException) { return null; }
        if (\strlen($raw) < 29) return null;
        $pt = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', $this->sealKey(), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16), 'tsu-mfa');
        return \is_string($pt) ? $pt : null;
    }
    private function tfa(): TwoFactorAuth
    {
        return new TwoFactorAuth(new MfaQrProvider(), $this->rpName, 6, 30, \RobThree\Auth\Algorithm::Sha1);
    }
    private static function cleanName(string $n, string $fallback): string
    {
        $n = trim(preg_replace('/[\x00-\x1F\x7F<>]+/u', '', $n) ?? '');
        $n = mb_substr($n, 0, 40);
        return $n !== '' ? $n : $fallback;
    }
    private function checkCapacity(array $acc): void
    {
        if (\count($acc['mfa']['f'] ?? []) >= self::MAX_FACTORS) throw new ApiException('mfa_limit', 409);
    }

    /** Neues TOTP-Geheimnis vorbereiten (wird erst mit totpAdd() gültig). */
    public function totpBegin(array &$acc, string $label): array
    {
        $this->checkCapacity($acc);
        $tfa = $this->tfa(); $secret = $tfa->createSecret();
        $st = &self::st($acc);
        $st['s'] = ['k' => 'totp', 'sec' => $this->seal($secret), 'e' => $this->now() + self::SETUP_TTL];
        return ['secret' => $secret, 'uri' => $tfa->getQRText($label, $secret), 'qr' => $tfa->getQRCodeImageAsDataUri($label, $secret, 220)];
    }
    /** @return array|string Faktor-Daten oder Fehlercode */
    public function totpAdd(array &$acc, string $code, string $name): array|string
    {
        $s = $acc['mfa']['s'] ?? null;
        if (!\is_array($s) || ($s['k'] ?? '') !== 'totp' || (int) $s['e'] < $this->now()) return 'mfa_expired';
        $secret = $this->open((string) $s['sec']);
        if ($secret === null) return 'mfa_expired';
        $slice = 0;
        if (!$this->tfa()->verifyCode($secret, self::digits($code), 1, $this->now(), $slice)) return 'bad_code';
        $this->checkCapacity($acc);
        $st = &self::st($acc);
        $f = ['id' => Support::randomId(6), 'type' => 'totp', 'name' => self::cleanName($name, 'Authenticator'), 'at' => $this->now(), 'last' => $this->now(), 'sec' => $s['sec'], 'slice' => $slice];
        $st['f'][] = $f; unset($st['s']);
        return $f;
    }
    private static function digits(string $c): string { return preg_replace('/\D/', '', $c) ?? ''; }

    /* ------------------------------------------------------------------ WebAuthn */

    private function wa(): WebAuthn
    {
        return new WebAuthn($this->rpName, $this->rpId, null, true); // true: Binärdaten als Base64url in JSON
    }
    private function userHandle(array &$acc): string
    {
        $st = &self::st($acc);
        if (empty($st['uh'])) $st['uh'] = self::b64(random_bytes(16));
        return self::unb64($st['uh']);
    }

    /** Optionen für navigator.credentials.create(). */
    public function waBegin(array &$acc, string $userName): array
    {
        $this->checkCapacity($acc);
        $wa = $this->wa();
        $exclude = [];
        foreach ($acc['mfa']['f'] ?? [] as $f) if ($f['type'] === 'wa' && $this->rpOf($f) === $this->rpId) $exclude[] = self::unb64($f['cid']); // 2.58.0: nur Passkeys dieser Domain
        $args = $wa->getCreateArgs($this->userHandle($acc), $userName, $userName, 60, false, false, null, $exclude);
        $st = &self::st($acc);
        $st['s'] = ['k' => 'wa', 'ch' => self::b64($wa->getChallenge()->getBinaryString()), 'e' => $this->now() + self::SETUP_TTL];
        return json_decode((string) json_encode($args), true);
    }
    /** @return array|string Faktor-Daten oder Fehlercode */
    public function waAdd(array &$acc, string $clientDataJSON, string $attestationObject, string $name): array|string
    {
        $s = $acc['mfa']['s'] ?? null;
        if (!\is_array($s) || ($s['k'] ?? '') !== 'wa' || (int) $s['e'] < $this->now()) return 'mfa_expired';
        $this->checkCapacity($acc);
        try {
            $d = $this->wa()->processCreate(self::unb64($clientDataJSON), self::unb64($attestationObject), self::unb64($s['ch']), false, true, false, false);
        } catch (WebAuthnException) { return 'bad_code'; }
        $cid = self::b64((string) $d->credentialId);
        foreach ($acc['mfa']['f'] ?? [] as $f) if (($f['cid'] ?? '') === $cid) return 'mfa_exists';
        $st = &self::st($acc);
        $f = ['id' => Support::randomId(6), 'type' => 'wa', 'name' => self::cleanName($name, 'Passkey'), 'at' => $this->now(), 'last' => $this->now(),
              'cid' => $cid, 'pk' => (string) $d->credentialPublicKey, 'cnt' => (int) $d->signatureCounter, 'rp' => $this->rpId];
        $st['f'][] = $f; unset($st['s']);
        return $f;
    }

    /**
     * Seit 2.133.0: Passkey, der bereits über Passkey::verifyCreate geprüft wurde (Challenge, Herkunft, Gerätebestätigung), als zweiten
     * Faktor speichern – Rückfall, wenn das Gerät die Anmeldung ohne Passwort (PRF) nicht unterstützt. @return array|string Faktor oder Fehlercode
     */
    public function addWa(array &$acc, string $cid, string $pk, int $cnt, string $name): array|string
    {
        $this->checkCapacity($acc);
        foreach ($acc['mfa']['f'] ?? [] as $f) if (($f['cid'] ?? '') === $cid) return 'mfa_exists';
        $st = &self::st($acc);
        $f = ['id' => Support::randomId(6), 'type' => 'wa', 'name' => self::cleanName($name, 'Passkey'), 'at' => $this->now(), 'last' => $this->now(),
              'cid' => $cid, 'pk' => $pk, 'cnt' => $cnt, 'rp' => $this->rpId];
        $st['f'][] = $f;
        return $f;
    }

    /* ------------------------------------------------------------------ Wiederherstellungscodes */

    private function codeHash(string $code): string { return hash_hmac('sha256', 'bk|' . $code, $this->secret . '|' . $this->accKey); }
    private static function normCode(string $c): string { return strtoupper(preg_replace('/[^A-Za-z2-9]/', '', $c) ?? ''); }

    /** Erzeugt neue Codes (alte werden ungültig). Die Klartext-Codes werden nur hier zurückgegeben. */
    public function newBackup(array &$acc): array
    {
        $alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $codes = []; $hashes = [];
        for ($i = 0; $i < self::BACKUP_COUNT; $i++) {
            $c = '';
            for ($j = 0; $j < 10; $j++) $c .= $alpha[random_int(0, 31)];
            $codes[] = substr($c, 0, 5) . '-' . substr($c, 5);
            $hashes[] = $this->codeHash($c);
        }
        $st = &self::st($acc); $st['b'] = $hashes;
        return $codes;
    }

    /* ------------------------------------------------------------------ Anmelde-Schritt (Pending) */

    /** Startet die Zweitprüfung nach korrektem Passwort/Schlüssel. Bis zu 5 offene Anmeldungen je Konto (damit niemand mit blossem Passwort die echte Anmeldung blockieren kann). */
    public function challenge(array &$acc, string $kind): array
    {
        $st = &self::st($acc); $now = $this->now();
        $pending = Support::randomId(24); $out = ['mfa' => true, 'pending' => $pending, 'methods' => []];
        $p = ['h' => $this->tokHash($pending), 'e' => $now + self::PENDING_TTL, 'k' => $kind, 'n' => 0];
        $types = array_unique(array_map(static fn ($f) => $f['type'], $st['f']));
        if (\in_array('totp', $types, true)) $out['methods'][] = 'totp';
        $ids = []; $other = [];
        foreach ($st['f'] as $f) {
            if ($f['type'] !== 'wa') continue;
            if ($this->rpOf($f) === $this->rpId) $ids[] = self::unb64($f['cid']); // 2.58.0: nur Passkeys dieser Domain anbieten
            else $other[$this->rpOf($f)] = true;
        }
        if ($other) $out['waOther'] = array_keys($other); // Hinweis: Passkey gehört zu einer anderen Domain
        if ($ids) {
            $wa = $this->wa();
            $args = $wa->getGetArgs($ids, 60, true, true, true, true, true, false);
            $p['ch'] = self::b64($wa->getChallenge()->getBinaryString());
            $out['methods'][] = 'wa';
            $out['wa'] = json_decode((string) json_encode($args), true);
        }
        if (!empty($st['b'])) $out['methods'][] = 'backup';
        $list = array_values(array_filter($st['p'] ?? [], static fn ($x) => (int) $x['e'] > $now));
        $list[] = $p;
        $st['p'] = \array_slice($list, -5);
        return $out;
    }

    /**
     * Prüft den zweiten Faktor. @return string|null  null = ok; sonst Fehlercode ('mfa_expired' | 'bad_code').
     * Bei 'bad_code' wurde die Anzahl Versuche dieser Anmeldung erhöht (höchstens MAX_TRIES).
     */
    public function complete(array &$acc, string $kind, string $pending, string $method, array $b): ?string
    {
        $st = &self::st($acc); $now = $this->now(); $h = $this->tokHash($pending); $idx = null;
        foreach ($st['p'] ?? [] as $i => $x) if (hash_equals((string) $x['h'], $h) && (int) $x['e'] >= $now && ($x['k'] ?? '') === $kind) $idx = $i;
        if ($idx === null) return 'mfa_expired';
        $p = $st['p'][$idx];
        if ((int) $p['n'] >= self::MAX_TRIES) { unset($st['p'][$idx]); $st['p'] = array_values($st['p']); return 'mfa_expired'; }
        $st['p'][$idx]['n'] = (int) $p['n'] + 1;
        $ok = match ($method) {
            'totp' => $this->completeTotp($acc, Support::str($b, 'code')),
            'wa' => $this->completeWa($acc, $p, $b),
            'backup' => $this->completeBackup($acc, Support::str($b, 'code')),
            default => false,
        };
        if (!$ok) return 'bad_code';
        unset($acc['mfa']['p'][$idx]); $acc['mfa']['p'] = array_values($acc['mfa']['p']);
        return null;
    }
    private function completeTotp(array &$acc, string $code): bool
    {
        $code = self::digits($code); $tfa = $this->tfa(); $hit = false;
        foreach ($acc['mfa']['f'] as &$f) {
            if ($f['type'] !== 'totp') continue;
            $secret = $this->open((string) $f['sec']); if ($secret === null) continue;
            $slice = 0;
            // Jeder Code gilt nur einmal: Zeitfenster muss grösser sein als das zuletzt verwendete.
            if ($tfa->verifyCode($secret, $code, 1, $this->now(), $slice) && $slice > (int) ($f['slice'] ?? 0) && !$hit) { $f['slice'] = $slice; $f['last'] = $this->now(); $hit = true; }
        }
        unset($f);
        return $hit;
    }
    private function completeWa(array &$acc, array $p, array $b): bool
    {
        if (empty($p['ch'])) return false;
        try {
            $cid = Support::str($b, 'id');
            $idx = null;
            foreach ($acc['mfa']['f'] as $i => $f) if ($f['type'] === 'wa' && hash_equals((string) $f['cid'], $cid) && $this->rpOf($f) === $this->rpId) $idx = $i;
            if ($idx === null) return false;
            $f = $acc['mfa']['f'][$idx]; $wa = $this->wa();
            $wa->processGet(self::unb64(Support::str($b, 'clientDataJSON')), self::unb64(Support::str($b, 'authenticatorData')), self::unb64(Support::str($b, 'signature')),
                (string) $f['pk'], self::unb64($p['ch']), (int) $f['cnt'] > 0 ? (int) $f['cnt'] : null, false, true);
            $cnt = (int) $wa->getSignatureCounter();
            if ($cnt > 0) $acc['mfa']['f'][$idx]['cnt'] = $cnt;
            $acc['mfa']['f'][$idx]['last'] = $this->now();
            return true;
        } catch (WebAuthnException | ApiException) { return false; }
    }
    private function completeBackup(array &$acc, string $code): bool
    {
        $c = self::normCode($code); if (\strlen($c) !== 10) return false;
        $h = $this->codeHash($c); $hit = null;
        foreach ($acc['mfa']['b'] as $i => $x) if (hash_equals((string) $x, $h)) $hit = $i;
        if ($hit === null) return false;
        unset($acc['mfa']['b'][$hit]); $acc['mfa']['b'] = array_values($acc['mfa']['b']);
        return true;
    }

    /* ------------------------------------------------------------------ Entfernen */

    /** Entfernt eine Methode. Ist es die letzte, wird die 2FA ganz ausgeschaltet (Codes und Sitzungen verfallen). */
    public function remove(array &$acc, string $id): bool
    {
        $before = \count($acc['mfa']['f'] ?? []); $n = [];
        foreach ($acc['mfa']['f'] ?? [] as $f) if (!hash_equals((string) $f['id'], $id)) $n[] = $f;
        if (\count($n) === $before) return false;
        if ($n === []) unset($acc['mfa']);
        else $acc['mfa']['f'] = $n;
        return true;
    }

    public static function finish(array &$acc): void { self::tidy($acc); }
}
