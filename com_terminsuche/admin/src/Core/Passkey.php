<?php
/**
 * terminsuche – Anmeldung mit Passkey ohne Passwort (seit 2.133.0).
 *
 * Ein Passkey (WebAuthn, «auffindbar», Gerätebestätigung Pflicht) ersetzt Passwort UND zweiten Faktor. Zero-Knowledge bleibt:
 *  - Der Browser leitet aus der PRF-Erweiterung des Passkeys (WebAuthn «prf», Eingabe = fester Salt) einen Schlüssel ab und verpackt
 *    damit den Tresor-Schlüssel VK («w», AES-256-GCM, nur im Browser lesbar). Ohne den Passkey und die Bestätigung auf dem Gerät
 *    kann niemand – auch der Server nicht – «w» öffnen.
 *  - Der Anmelde-Nachweis «auth» und der Benutzername liegen im Block «a», verschlüsselt mit einem aus VK abgeleiteten Schlüssel
 *    (HKDF, ebenfalls nur im Browser). Nach dem Öffnen von «w» und «a» arbeitet der Browser genau wie nach einer Passwort-Anmeldung.
 *  - Der Server speichert pro Passkey nur Kennung, öffentlichen Schlüssel, Zähler, Domain, Zeitpunkte und die beiden verschlüsselten
 *    Blöcke («w» je Passkey, «a» je Konto) sowie den verschlüsselten Namen («n»).
 *
 * Datenmodell (additiv im Konto-Datensatz, Feld «pkl»; Konten ohne «pkl» verhalten sich exakt wie bisher):
 *   pkl = { uh: Benutzer-Kennung (WebAuthn user.id), k: [Passkeys], a: Block «a», t: Sitzungs-Tokens, s: laufende Einrichtung, u: verbrauchte Challenges }
 * Die Zuordnung Passkey → Konto (für die Anmeldung ohne Benutzername) steht in der Tabelle «meta» unter «pk:<Hash von Domain|Kennung>».
 *
 * SICHERHEIT: userVerification «required» bei Erstellung und Anmeldung und serverseitige Prüfung des UV-Bits (lbuchs/WebAuthn),
 * Signaturzähler, einmalige Challenge (HMAC-signiert, 3 Minuten, im Konto als verbraucht vermerkt), Domainbindung (RP-ID).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

use lbuchs\WebAuthn\WebAuthn;
use lbuchs\WebAuthn\WebAuthnException;

final class Passkey
{
    public const MAX        = 10;      // Passkeys je Konto
    public const TOKEN_TTL  = 28800;   // 8 Stunden, wie Mfa::TOKEN_TTL
    public const MAX_TOKENS = 8;
    public const CH_TTL     = 180;     // Anmelde-Challenge
    public const SETUP_TTL  = 600;
    public const MAX_USED   = 20;
    public const MAX_BLOB   = 400;     // «w», «a», «n» (Base64url)

    /** @var \Closure():int */
    private \Closure $clock;

    public function __construct(private string $secret, private string $accKey, private string $rpId, private string $rpName = 'terminsuche.ch', ?\Closure $clock = null)
    {
        $this->clock = $clock ?? static fn (): int => time();
        Mfa::autoload();
    }

    private function now(): int { return ($this->clock)(); }
    private static function b64(string $bin): string { return Support::b64u($bin); }
    private static function unb64(string $s): string
    {
        $r = base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - \strlen($s) % 4) % 4), true);
        if ($r === false) throw new ApiException('bad_pk');
        return $r;
    }
    private function wa(): WebAuthn { return new WebAuthn($this->rpName, $this->rpId, null, true); }

    /** Ist ein Block ein gültiger, nicht zu grosser Base64url-Text? */
    public static function blobOk(string $v): bool { return $v !== '' && \strlen($v) <= self::MAX_BLOB && preg_match('/\A[A-Za-z0-9_-]+\z/D', $v) === 1; }

    public static function has(array $acc): bool { return !empty($acc['pkl']['k']) && \is_array($acc['pkl']['k']); }

    private static function &st(array &$acc): array
    {
        if (!isset($acc['pkl']) || !\is_array($acc['pkl'])) $acc['pkl'] = [];
        $acc['pkl'] += ['k' => [], 't' => [], 'u' => []];
        return $acc['pkl'];
    }
    /** Räumt leeren Zustand weg (ohne Passkeys bleibt höchstens eine laufende Einrichtung). */
    public static function finish(array &$acc): void
    {
        if (!isset($acc['pkl'])) return;
        if (empty($acc['pkl']['k'])) {
            if (!empty($acc['pkl']['s'])) $acc['pkl'] = ['s' => $acc['pkl']['s']] + (isset($acc['pkl']['uh']) ? ['uh' => $acc['pkl']['uh']] : []);
            else unset($acc['pkl']);
            return;
        }
        foreach (['s', 'a', 't', 'u'] as $k) if (empty($acc['pkl'][$k])) unset($acc['pkl'][$k]);
    }

    /** Übersicht ohne Geheimnisse. «stale»: Block «a» fehlt (Passwort ausserhalb dieses Programmstands geändert) → einmal mit Passwort anmelden. */
    public function summary(array $acc): array
    {
        $out = [];
        foreach ($acc['pkl']['k'] ?? [] as $k) $out[] = ['id' => $k['id'], 'n' => (string) ($k['n'] ?? ''), 'created' => (int) $k['at'], 'last' => (int) ($k['last'] ?? 0), 'rp' => (string) $k['rp']];
        return ['passkeys' => $out, 'stale' => $out !== [] && empty($acc['pkl']['a'])];
    }
    /** Block «a» (für den Abgleich im Browser nach einer Passwort-Anmeldung). */
    public static function authBlob(array $acc): string { return \is_string($acc['pkl']['a'] ?? null) ? $acc['pkl']['a'] : ''; }
    public static function setAuthBlob(array &$acc, string $a): void { if (self::has($acc)) $acc['pkl']['a'] = $a; }
    public static function dropAuthBlob(array &$acc): void { if (isset($acc['pkl']['a'])) unset($acc['pkl']['a']); }
    /** Kennungen (für die Zuordnungstabelle) – [ [rp, cid], … ]. */
    public static function ids(array $acc): array
    {
        $o = [];
        foreach ($acc['pkl']['k'] ?? [] as $k) $o[] = [(string) $k['rp'], (string) $k['cid']];
        return $o;
    }

    /* ------------------------------------------------------------------ Sitzungs-Token (gilt wie ein 2FA-Token) */

    private function tokHash(string $tok): string { return hash_hmac('sha256', 'pk|' . $tok, $this->secret . '|' . $this->accKey); }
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
        if ($tok === '' || \strlen($tok) > 64 || empty($acc['pkl']['t'])) return false;
        $h = $this->tokHash($tok); $ok = false; $now = $this->now();
        foreach ($acc['pkl']['t'] as $t) if ((int) $t['e'] > $now && hash_equals((string) $t['h'], $h)) $ok = true; // alle durchlaufen (konstante Zeit)
        return $ok;
    }
    public static function revokeTokens(array &$acc): void { if (isset($acc['pkl']['t'])) $acc['pkl']['t'] = []; }

    /* ------------------------------------------------------------------ Einrichten */

    /** Optionen für navigator.credentials.create(): auffindbarer Schlüssel, Gerätebestätigung Pflicht. */
    public function begin(array &$acc, string $userName): array
    {
        if (\count($acc['pkl']['k'] ?? []) >= self::MAX) throw new ApiException('mfa_limit', 409);
        $st = &self::st($acc);
        if (empty($st['uh'])) $st['uh'] = self::b64(random_bytes(16)); // eigene Kennung, damit ein 2FA-Passkey auf demselben Gerät nicht überschrieben wird
        $exclude = [];
        foreach ($st['k'] as $k) if ($k['rp'] === $this->rpId) $exclude[] = self::unb64($k['cid']);
        $wa = $this->wa();
        $args = $wa->getCreateArgs(self::unb64($st['uh']), $userName, $userName, 120, true, true, null, $exclude);
        $st['s'] = ['ch' => self::b64($wa->getChallenge()->getBinaryString()), 'e' => $this->now() + self::SETUP_TTL];
        return json_decode((string) json_encode($args), true);
    }

    /**
     * Prüft die Erstellung (Challenge, Herkunft, Domain, Gerätebestätigung). @return array{cid:string,pk:string,cnt:int}|string
     * Die Einrichtung wird dabei verbraucht – auch für den Rückfall «nur als zweiter Faktor» (Mfa::addWa).
     */
    public function verifyCreate(array &$acc, string $clientDataJSON, string $attestationObject): array|string
    {
        $s = $acc['pkl']['s'] ?? null;
        if (!\is_array($s) || (int) $s['e'] < $this->now()) return 'mfa_expired';
        unset($acc['pkl']['s']);
        try {
            $d = $this->wa()->processCreate(self::unb64($clientDataJSON), self::unb64($attestationObject), self::unb64((string) $s['ch']), true, true, false, false);
        } catch (WebAuthnException | ApiException) { return 'bad_code'; }
        return ['cid' => self::b64((string) $d->credentialId), 'pk' => (string) $d->credentialPublicKey, 'cnt' => (int) $d->signatureCounter];
    }

    /** Passkey für die Anmeldung ohne Passwort speichern. @return array|string Eintrag oder Fehlercode */
    public function add(array &$acc, array $c, string $w, string $n, string $a): array|string
    {
        if (!self::blobOk($w) || !self::blobOk($a) || ($n !== '' && !self::blobOk($n))) return 'bad_pk';
        if (\count($acc['pkl']['k'] ?? []) >= self::MAX) return 'mfa_limit';
        foreach ($acc['pkl']['k'] ?? [] as $k) if (hash_equals((string) $k['cid'], $c['cid'])) return 'mfa_exists';
        $st = &self::st($acc);
        $e = ['id' => Support::randomId(6), 'cid' => $c['cid'], 'pk' => $c['pk'], 'cnt' => $c['cnt'], 'rp' => $this->rpId, 'at' => $this->now(), 'last' => $this->now(), 'w' => $w] + ($n !== '' ? ['n' => $n] : []);
        $st['k'][] = $e;
        $st['a'] = $a;
        return $e;
    }

    public function rename(array &$acc, string $id, string $n): bool
    {
        if ($n !== '' && !self::blobOk($n)) return false;
        foreach ($acc['pkl']['k'] ?? [] as $i => $k) if (hash_equals((string) $k['id'], $id)) {
            if ($n === '') unset($acc['pkl']['k'][$i]['n']); else $acc['pkl']['k'][$i]['n'] = $n;
            return true;
        }
        return false;
    }

    /** Entfernt einen Passkey samt seinem verpackten Tresor-Schlüssel. @return array{0:string,1:string}|null [rp, cid] des entfernten Passkeys */
    public function remove(array &$acc, string $id): ?array
    {
        $hit = null; $n = [];
        foreach ($acc['pkl']['k'] ?? [] as $k) { if ($hit === null && hash_equals((string) $k['id'], $id)) $hit = [(string) $k['rp'], (string) $k['cid']]; else $n[] = $k; }
        if ($hit === null) return null;
        $acc['pkl']['k'] = $n;
        if ($n === []) unset($acc['pkl']); // letzter Passkey: Block «a», Tokens und Kennung verfallen
        return $hit;
    }

    /* ------------------------------------------------------------------ Anmelden */

    /** Zustandslose, HMAC-signierte Challenge (Nonce · Ablauf · Signatur). Einmaligkeit wird beim Konto geprüft (login()). */
    public static function loginOptions(string $secret, string $rpId, ?int $now = null): array
    {
        $now ??= time();
        $nonce = random_bytes(32); $exp = pack('N', $now + self::CH_TTL);
        $mac = substr(hash_hmac('sha256', 'tsu-pk-ch|' . $rpId . '|' . $nonce . $exp, $secret, true), 0, 16);
        return ['ch' => self::b64($nonce . $exp . $mac),
                'options' => ['publicKey' => ['challenge' => self::b64($nonce), 'rpId' => $rpId, 'timeout' => 120000, 'userVerification' => 'required']]];
    }
    /** @return string|null Nonce (binär) oder null (falsch, abgelaufen) */
    public static function checkChallenge(string $secret, string $rpId, string $ch, ?int $now = null): ?string
    {
        $now ??= time();
        try { $raw = self::unb64($ch); } catch (ApiException) { return null; }
        if (\strlen($raw) !== 52) return null;
        $nonce = substr($raw, 0, 32); $exp = substr($raw, 32, 4); $mac = substr($raw, 36);
        if (!hash_equals(substr(hash_hmac('sha256', 'tsu-pk-ch|' . $rpId . '|' . $nonce . $exp, $secret, true), 0, 16), $mac)) return null;
        $e = unpack('N', $exp)[1];
        return $e >= $now && $e <= $now + self::CH_TTL ? $nonce : null;
    }

    /**
     * Prüft die Anmeldung (Signatur, Gerätebestätigung, Zähler, Challenge einmalig, Benutzer-Kennung). @return array|null Eintrag oder null
     * Erfolg aktualisiert Zähler und «zuletzt verwendet».
     */
    public function login(array &$acc, string $nonce, string $cid, string $clientDataJSON, string $authenticatorData, string $signature, string $userHandle): ?array
    {
        if (!self::has($acc)) return null;
        $st = &self::st($acc); $now = $this->now();
        $used = hash('sha256', $nonce);
        $st['u'] = array_values(array_filter($st['u'], static fn ($x) => (int) $x['e'] > $now));
        foreach ($st['u'] as $x) if (hash_equals((string) $x['h'], $used)) return null; // Challenge schon verbraucht (Wiederholung)
        $idx = null;
        foreach ($st['k'] as $i => $k) if ($k['rp'] === $this->rpId && hash_equals((string) $k['cid'], $cid)) $idx = $i;
        if ($idx === null) return null;
        try {
            if ($userHandle !== '' && !hash_equals((string) ($st['uh'] ?? ''), $userHandle)) return null;
            $k = $st['k'][$idx]; $wa = $this->wa();
            $wa->processGet(self::unb64($clientDataJSON), self::unb64($authenticatorData), self::unb64($signature), (string) $k['pk'], $nonce,
                (int) $k['cnt'] > 0 ? (int) $k['cnt'] : null, true, true);
            $cnt = (int) $wa->getSignatureCounter();
        } catch (WebAuthnException | ApiException) { return null; }
        $st['u'][] = ['h' => $used, 'e' => $now + self::CH_TTL];
        if (\count($st['u']) > self::MAX_USED) $st['u'] = \array_slice($st['u'], -self::MAX_USED);
        if ($cnt > 0) $st['k'][$idx]['cnt'] = $cnt;
        $st['k'][$idx]['last'] = $now;
        return $st['k'][$idx];
    }
}
