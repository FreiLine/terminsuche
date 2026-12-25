<?php
/**
 * terminsuche – API der Terminsuche (Datenbank-Version von t/api.php).
 *
 * BACKWARD COMPATIBILITY: Aktionen, Feldnamen, Antwortformate und Grenzwerte sind
 * identisch mit t/api.php (API-Vertrag). Der Server speichert nur verschlüsselte Blobs.
 * Unterschied: Stimmen haben ab dem Import immer eine ID → «get» schreibt nichts mehr
 * (behebt den dokumentierten Prüfpunkt «GET mit Schreibnebenwirkung»).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class TerminApi
{
    public const DEFAULT_DAYS = 548;
    public const ALLOWED_DAYS = [7, 30, 90, 180, 365, 548, 730];
    /** Seit 2.28.0 (Premium): längere Aufbewahrung (3, 5, 10 Jahre) nur mit aktivem Lizenzschlüssel (Feld «licenseKey»). Bestehende Werte unverändert. */
    public const PRO_DAYS = [1095, 1825, 3650];
    public const MAX_BLOB     = 65536;
    /** Seit 2.53.0 (Premium): Umfragen, die mit aktiver Lizenz erstellt werden, nehmen bis zu PRO_MAX_VOTES Antworten an (Spalte max_votes; 0/fehlend = MAX_VOTES). */
    public const PRO_MAX_VOTES = 10000; // 2.53.2: 10'000 (in 2.53.0/.1 noch 5000)
    /** Seit 2.53.3: Gesamtgrösse aller Antworten einer Premium-Umfrage (ab 500 Antworten geprüft), damit der Abruf (alle Antworten in einer Antwort) den PHP-Speicher nicht sprengt. Normale Antworten (<1 KB) erreichen 10'000 Stück bei ca. 6 MB. */
    public const PRO_MAX_BYTES = 25000000;
    public const MAX_VOTES    = 500;   // seit 2.52.2: 500 (vorher 300), passend zu den Texten «bis zu 500 Teilnehmende»
    public const MAX_BODY     = 220000;
    public const RATE_CREATE  = 20;
    public const RATE_VOTE    = 120;
    public const RATE_ADMIN   = 30;
    public const VOTE_EDIT_SHOW    = 3600; // seit 2.152.0: 1 Stunde (vorher 60 s) – diese Frist zeigt der Browser an (Feld «editSeconds»)
    public const VOTE_EDIT_SECONDS = self::VOTE_EDIT_SHOW + 15; // seit 2.70.0: Änderungsfenster für die eigene Stimme (15 s Toleranz für Netzlaufzeit)
    public const ATT_MAX      = 2800000;  // seit 2.37.0: Zeichen des verschlüsselten Anhangs (≈ 2 MB Datei)
    public const ATT_BODY     = 2900000;
    public const ATT_RATE     = 10;
    public const ATT_TOTAL    = 3000;     // höchstens so viele Anhänge gleichzeitig
    public const RATE_READ    = 240;
    public const BUDGET_DAY   = 50000000; // seit 2.53.5: Datenbudget (Bytes) je Client und Tag für neue Umfragen/Stimmen
    public const RATE_CREATE_DAY = 300;   // seit 2.46.2: neue Umfragen je Client und Tag
    public const RATE_MISS    = 30;       // seit 2.46.2: Fehlzugriffe (unbekannte ID) je Client und Minute
    public const RATE_VOTE_POLL = 60;     // seit 2.46.2: Stimmen je Umfrage und Minute (alle Clients zusammen)
    public const RATE_VOTE_IP_POLL = 60;  // seit 2.46.2: Stimmen je Client und Umfrage und Stunde
    public const RATE_ATT_POLL = 120;     // seit 2.46.2: Anhang-Abrufe je Umfrage und Minute
    /** Seit 2.125.0: «Option darf nur 1x gewählt werden» – höchstens so viele Platz-Kennungen je Stimme (= höchstens 100 Optionen) bzw. je Umfrage. */
    public const SLOT_MAX_VOTE = 100;
    /** Seit 2.126.0: 20'000 statt 200 – bei «Maximale Eintragungen pro Termin» (1–999) belegt jede Ja-Eintragung eine eigene Kennung (Platz),
     *  eine Umfrage braucht also bis zu (Optionen × Höchstzahl) Kennungen. Weiterhin begrenzt (Speicher), ca. 110 Byte je Kennung. */
    public const SLOT_MAX_POLL = 20000;
    /** Seit 2.139.2 (SICHERHEIT): Anrechnung je Platz-Kennung auf das Datenbudget (Zeile inkl. Index, vgl. Kommentar zu SLOT_MAX_POLL). */
    public const SLOT_BYTES = 110;

    private Support $s;

    /** @param array{maxPolls?:int,acceptNew?:bool,legacyDir?:string} $options */
    public function __construct(private Db $db, private Request $req, private array $options = [])
    {
        $this->s = new Support($db, $req);
    }

    /** @return array{0:int,1:?array} Status und JSON-Daten (null = kein Inhalt) */
    public function handle(): array
    {
        $this->headers = self::securityHeaders((string) ($this->req->server['HTTP_HOST'] ?? ''));
        // OPTIONS-Preflight wie bisher direkt beantworten
        if ($this->req->method === 'OPTIONS') {
            $this->headers += ['Access-Control-Allow-Methods' => 'GET, POST', 'Access-Control-Allow-Headers' => 'Content-Type', 'Access-Control-Max-Age' => '86400'];
            return [204, null];
        }
        try {
            if (random_int(1, 50) === 1) $this->cleanupExpired();
            return match ($this->req->action) {
                'create'      => $this->create(),
                'get'         => $this->get(),
                'vote'        => $this->vote(),
                'update_vote' => $this->updateVote(),
                'delete_vote' => $this->deleteVote(),
                'close'       => $this->close(),
                'update_poll' => $this->updatePoll(), // seit 2.8.0 (additiv): Umfragedaten, z. B. Beschreibung, ersetzen
                'attach'      => $this->attach(),     // seit 2.37.0 (additiv): verschlüsselter Dateianhang (Premium)
                'attachment'  => $this->attachment(),
                'detach'      => $this->detach(),
                'delete'      => $this->delete(),
                'check'       => $this->checkAdmin(), // seit 2.139.3 (additiv): Admin-Link prüfen, ohne etwas zu ändern
                default       => throw new ApiException('unknown_action', 404),
            };
        } catch (ApiException $e) {
            foreach ($e->headers as $k => $v) $this->headers[$k] = $v;
            return [$e->status, ['error' => $e->errorCode]];
        }
    }
    /** Antwort-Header (Security-Header wie t/api.php plus Retry-After, Allow …) */
    public array $headers = [];

    /** BACKWARD COMPATIBILITY: dieselben Security-Header wie t/api.php */
    public static function securityHeaders(string $host): array
    {
        return [
            'Content-Type' => 'application/json; charset=utf-8',
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'no-referrer',
            'Cache-Control' => 'no-store, max-age=0',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
            'Content-Security-Policy' => "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
            'X-Frame-Options' => 'DENY',
            'Access-Control-Allow-Origin' => $host !== '' ? 'https://' . $host : '',
            'Vary' => 'Origin',
        ];
    }

    /** JSON wie bisher kodieren */
    public static function encode(?array $data): string
    {
        return $data === null ? '' : (string) json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * BACKWARD COMPATIBILITY: Umfragen, die noch im alten Dateiformat liegen (t/data), werden beim
     * ersten Zugriff automatisch und unverändert übernommen. Aufruf immer ausserhalb von Transaktionen.
     */
    private function legacy(string $id): void
    {
        $dir = (string) ($this->options['legacyDir'] ?? '');
        if ($dir === '' || !Support::validId($id)) return;
        if ($this->db->one('SELECT id FROM ' . $this->polls() . ' WHERE id = ?', [$id])) return;
        (new TerminImporter($this->db))->importFile($dir, $id);
    }

    private function polls(): string { return $this->db->t('polls'); }
    private function votes(): string { return $this->db->t('poll_votes'); }

    /** Lädt eine gültige Umfrage (optional gesperrt) oder wirft 404; Abgelaufene werden gelöscht. */
    private function poll(string $id, bool $lock = false): array
    {
        if (!Support::validId($id)) throw new ApiException('not_found', 404);
        $p = $this->db->one('SELECT * FROM ' . $this->polls() . ' WHERE id = ?' . ($lock ? $this->db->forUpdate() : ''), [$id]);
        if (!$p) throw new ApiException('not_found', 404);
        if (time() > (int) $p['expires_at']) { $this->deletePoll($id); throw new ApiException('not_found', 404); }
        return $p;
    }
    /**
     * Wie poll() (ohne Sperre), zählt aber Fehlzugriffe: Wer viele unbekannte IDs abfragt (Raten/Scannen), wird gebremst.
     * Seit 2.46.2. Nicht innerhalb einer Transaktion aufrufen. Legitime Nutzer treffen selten auf «not_found» (nur abgelaufene Links).
     */
    private function pollOrMiss(string $id): array
    {
        try { return $this->poll($id); }
        catch (ApiException $e) { if ($e->status === 404) $this->s->rateLimit('miss', self::RATE_MISS); throw $e; }
    }
    /** Löscht eine Umfrage samt Stimmen – und eine allfällige Sicherungsdatei der alten Version. */
    public function deletePoll(string $id): int
    {
        $this->db->exec('DELETE FROM ' . $this->votes() . ' WHERE poll_id = ?', [$id]);
        $this->db->exec('DELETE FROM ' . $this->db->t('attachments') . ' WHERE poll_id = ?', [$id]);
        $this->releaseSlots($id, null); // seit 2.125.0
        $n = $this->db->exec('DELETE FROM ' . $this->polls() . ' WHERE id = ?', [$id]);
        $dir = (string) ($this->options['legacyDir'] ?? '');
        if ($dir !== '' && Support::validId($id)) {
            @unlink(rtrim($dir, '/') . '/' . $id . '.json.imported'); // gelöscht heisst gelöscht
        }
        return $n;
    }
    private function checkToken(array $p, string $token): void
    {
        if (!hash_equals((string) $p['admin_hash'], hash('sha256', $token))) throw new ApiException('forbidden', 403);
    }

    private function create(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit('create', self::RATE_CREATE);
        $this->s->rateLimit('create_day', self::RATE_CREATE_DAY, 86400); // seit 2.46.2: Tagesgrenze je Client gegen Speicher-Flut
        if (($this->options['acceptNew'] ?? true) === false) throw new ApiException('maintenance', 503);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $blob = Support::blob($b['blob'] ?? null, self::MAX_BLOB);
        $daysRaw = $b['expiresDays'] ?? self::DEFAULT_DAYS;
        $days = \is_int($daysRaw) && \in_array($daysRaw, self::ALLOWED_DAYS, true) ? $daysRaw : self::DEFAULT_DAYS;
        if (\is_int($daysRaw) && \in_array($daysRaw, self::PRO_DAYS, true)) {
            $ls = $this->options['licenses'] ?? null;
            if (!($ls instanceof LicenseService) || !$ls->activeKey(Support::str($b, 'licenseKey'))) throw new ApiException('license_required', 402);
            $days = $daysRaw;
        }
        $this->storageGuard(true);
        $this->s->budget('bytes_day', \strlen($blob), self::BUDGET_DAY);
        $max = (int) ($this->options['maxPolls'] ?? 50000);
        if ((int) $this->db->one('SELECT COUNT(*) AS n FROM ' . $this->polls())['n'] >= $max) throw new ApiException('storage_full', 507);
        $token = Support::randomId(24); $now = time();
        do { $id = Support::randomId(12); } while ($this->db->one('SELECT id FROM ' . $this->polls() . ' WHERE id = ?', [$id]));
        // Seit 2.53.0: Mit aktivem Lizenzschlüssel (Feld «licenseKey») gilt für diese Umfrage das höhere Antwortlimit.
        // Ohne/mit inaktivem Schlüssel bleibt es beim bisherigen Limit (kein Fehler). Der Schlüssel wird nicht gespeichert.
        $ls2 = $this->options['licenses'] ?? null; $lk = Support::str($b, 'licenseKey');
        $proVotes = $lk !== '' && $ls2 instanceof LicenseService && $ls2->activeKey($lk);
        $args = [$id, $blob, hash('sha256', $token), $now, $now + $days * 86400, 'new'];
        $done = false;
        if ($proVotes) {
            // BACKWARD COMPATIBILITY: fehlt die Spalte max_votes (Datenbank-Update noch nicht ausgeführt), wird ohne sie gespeichert.
            try {
                $this->db->exec('INSERT INTO ' . $this->polls() . ' (id, data, admin_hash, closed, created_at, expires_at, votes_count, source, max_votes) VALUES (?, ?, ?, 0, ?, ?, 0, ?, ?)', [...$args, self::PRO_MAX_VOTES]);
                $done = true;
            } catch (\Throwable $e) { $done = false; }
        }
        if (!$done) $this->db->exec('INSERT INTO ' . $this->polls() . ' (id, data, admin_hash, closed, created_at, expires_at, votes_count, source) VALUES (?, ?, ?, 0, ?, ?, 0, ?)', $args);
        return [201, ['id' => $id, 'adminToken' => $token]];
    }

    /**
     * Seit 2.53.5: globale Speichergrenze (Bytes, Option maxBytes; 0 = aus). Betrifft nur NEUE Umfragen/Stimmen, nie bestehende Daten.
     * Gemessen über information_schema (MySQL); auf anderen Datenbanken (z. B. Tests mit SQLite) oder bei Fehlern wird nicht geprüft.
     * Bei Stimmen nur stichprobenartig (1:20), bei neuen Umfragen immer.
     */
    private function storageGuard(bool $always): void
    {
        $max = (int) ($this->options['maxBytes'] ?? 0);
        if ($max <= 0 || (!$always && random_int(1, 20) !== 1)) return;
        try {
            // Seit 2.139.2: auch die Platz-Kennungen (poll_slots) zählen; fehlt die Tabelle (vor 2.125.0), wird sie hier einfach nicht gefunden.
            $r = $this->db->one('SELECT COALESCE(SUM(data_length + index_length), 0) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN (?, ?, ?)', [$this->polls(), $this->votes(), $this->db->t('poll_slots')]);
        } catch (\Throwable $e) { return; }
        if ($r && (int) $r['n'] >= $max) throw new ApiException('storage_full', 507);
    }

    private function get(): array
    {
        $this->s->requireMethod('GET'); $this->s->rateLimit('read', self::RATE_READ);
        $qid = \is_string($this->req->query['id'] ?? null) ? $this->req->query['id'] : '';
        $this->legacy($qid);
        $p = $this->pollOrMiss($qid);
        $votes = [];
        foreach ($this->db->all('SELECT vote_id, data, ts, updated_at FROM ' . $this->votes() . ' WHERE poll_id = ? ORDER BY seq', [$p['id']]) as $v) {
            // LEGACY: Einträge ohne Inhalt (historisch defekt) werden wie bisher ohne blob geliefert
            $o = ['id' => $v['vote_id']]; if ($v['data'] !== '') $o['blob'] = $v['data']; $o['ts'] = (int) $v['ts'];
            if ($v['updated_at'] !== null) $o['updatedAt'] = (int) $v['updated_at'];
            $votes[] = $o;
        }
        return [200, ['blob' => $p['data'], 'votes' => $votes, 'closed' => (bool) $p['closed'], 'expiresAt' => (int) $p['expires_at']]];
    }

    private function vote(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit('vote', self::RATE_VOTE);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $id = Support::str($b, 'id'); $blob = Support::blob($b['blob'] ?? null, self::MAX_BLOB);
        $slots = self::slotList($b); // seit 2.125.0 (additiv): anonyme Platz-Kennungen; fehlt das Feld, gilt das bisherige Verhalten
        $voteId = Support::randomId(12); $ts = time();
        // Seit 2.46.2: Schutz gegen das Volllaufen einer fremden Umfrage (500-Stimmen-Grenze) durch verteilte Quellen:
        // je Umfrage gesamt und je Client und Umfrage. Normale Nutzung (einige Stimmen pro Minute) ist unberührt.
        if (Support::validId($id)) {
            // Seit 2.100.0 (SICHERHEIT): zuerst die Grenze je Client, erst dann der gemeinsame Zähler der Umfrage – sonst belastet ein
            // einzelner, bereits gebremster Client weiter den gemeinsamen Zähler und sperrt die Umfrage für alle anderen.
            $this->s->rateLimit('vote_ip_poll', self::RATE_VOTE_IP_POLL, 3600, ($this->req->server['REMOTE_ADDR'] ?? '') . '|' . $id);
            $this->s->rateLimit('vote_poll', self::RATE_VOTE_POLL, 60, $id);
        }
        $this->legacy($id);
        $this->storageGuard(false);
        // Seit 2.139.2 (SICHERHEIT): Platz-Kennungen zählen zum Datenbudget (bisher nur der Stimm-Block).
        $this->s->budget('bytes_day', \strlen($blob) + self::slotBytes($slots), self::BUDGET_DAY);
        $this->db->transaction(function () use ($id, $blob, $voteId, $ts, $slots) {
            $p = $this->poll($id, true);
            if (!empty($p['closed'])) throw new ApiException('closed', 409);
            // Seit 2.53.0: Limit je Umfrage (max_votes > 0 = Premium-Limit), sonst wie bisher MAX_VOTES. Bestehende Umfragen: Spalte 0/fehlend → 500.
            $lim = (int) ($p['max_votes'] ?? 0) > 0 ? self::PRO_MAX_VOTES : self::MAX_VOTES; // gespeicherter Wert > 0 = Premium (immer aktuelles Premium-Limit)
            if ((int) $p['votes_count'] >= $lim) throw new ApiException('full', 409);
            // Seit 2.53.3: Premium-Umfragen mit sehr grossen Antworten – Gesamtgrösse begrenzen (siehe PRO_MAX_BYTES).
            if ($lim > self::MAX_VOTES && (int) $p['votes_count'] >= self::MAX_VOTES) {
                $sum = (int) ($this->db->one('SELECT COALESCE(SUM(LENGTH(data)), 0) AS n FROM ' . $this->votes() . ' WHERE poll_id = ?', [$id])['n'] ?? 0);
                if ($sum + \strlen($blob) > self::PRO_MAX_BYTES) throw new ApiException('full', 409);
            }
            if ($slots) $this->claimSlots($id, $voteId, $slots, false); // seit 2.125.0: vor dem Speichern, damit eine abgelehnte Stimme nichts hinterlässt
            $this->db->exec('INSERT INTO ' . $this->votes() . ' (poll_id, vote_id, data, ts) VALUES (?, ?, ?, ?)', [$id, $voteId, $blob, $ts]);
            $this->db->exec('UPDATE ' . $this->polls() . ' SET votes_count = votes_count + 1 WHERE id = ?', [$id]);
        });
        // Seit 2.70.0 (additiv): Änderungs-Code nur für den Absender (HMAC, zustandslos, nicht aus «get» ableitbar); gilt VOTE_EDIT_SECONDS ab Eintragung.
        return [201, ['ok' => true, 'voteId' => $voteId, 'editToken' => $this->editToken($id, $voteId, $ts), 'editSeconds' => self::VOTE_EDIT_SHOW]];
    }

    /** Seit 2.70.0: zustandsloser Änderungs-Code einer Stimme (HMAC über Umfrage, Stimme und Eintragungszeit; Server-Geheimnis in meta). */
    private function editToken(string $pollId, string $voteId, int $ts): string
    {
        return Support::b64u(hash_hmac('sha256', 'vote-edit|' . $pollId . '|' . $voteId . '|' . $ts, $this->s->secret('voteedit'), true));
    }

    private function adminBody(bool $needBlob = false): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit('admin', self::RATE_ADMIN);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $r = ['id' => Support::str($b, 'id'), 'token' => Support::str($b, 'token'), 'voteId' => Support::str($b, 'voteId'), 'editToken' => Support::str($b, 'editToken')];
        if ($needBlob) $r['blob'] = Support::blob($b['blob'] ?? null, self::MAX_BLOB);
        $r['slots'] = self::slotList($b); // seit 2.125.0 (additiv): null = Feld fehlt (bisheriges Verhalten, Platz-Kennungen bleiben unverändert)
        $this->legacy($r['id']);
        return $r;
    }

    private function updateVote(): array
    {
        $b = $this->adminBody(true);
        if (!Support::validId($b['voteId'])) throw new ApiException('not_found', 404);
        // Seit 2.70.0: Datenbudget auch für Änderungen ohne Admin-Token (eigene Transaktion, deshalb vor der Haupttransaktion)
        // Seit 2.139.2 (SICHERHEIT): auch Änderungen MIT Admin-Token belasten das Budget – angerechnet wird nur das Wachstum gegenüber
        // dem bisherigen Block (wie FormApi::update), dazu die Platz-Kennungen. Vorher konnte ein Client Stimmen eigener Umfragen ohne
        // Budget auf 64 KB aufblähen und so die globale Speichergrenze (storageGuard) für alle füllen.
        // BACKWARD COMPATIBILITY: API, Felder und Antworten unverändert; normale Änderungen liegen weit unter BUDGET_DAY (50 MB je Client und Tag).
        $own = $b['token'] === '' && $b['editToken'] !== '';
        $grow = $own ? \strlen($b['blob']) : $this->growth($this->votes(), 'poll_id = ? AND vote_id = ?', [$b['id'], $b['voteId']], \strlen($b['blob']));
        $grow += self::slotBytes($b['slots']);
        if ($grow > 0) $this->s->budget('bytes_day', $grow, self::BUDGET_DAY);
        $this->db->transaction(function () use ($b) {
            $p = $this->poll($b['id'], true);
            // Seit 2.70.0 (additiv): Mit Admin-Token wie bisher. Ohne Admin-Token darf der Absender seine EIGENE Stimme innerhalb VOTE_EDIT_SECONDS
            // nach der Eintragung ersetzen – nur mit seinem Änderungs-Code (hash_equals), nur in offenen Umfragen, ohne Verlängerung des Fensters.
            $own = $b['token'] === '' && $b['editToken'] !== '';
            // Existenz separat prüfen (MySQL meldet 0 betroffene Zeilen, wenn sich nichts ändert)
            $row = $this->db->one('SELECT seq, ts FROM ' . $this->votes() . ' WHERE poll_id = ? AND vote_id = ?', [$b['id'], $b['voteId']]);
            if ($own) {
                if (!$row) throw new ApiException('not_found', 404);
                if (!empty($p['closed'])) throw new ApiException('closed', 409);
                if (!hash_equals($this->editToken($b['id'], $b['voteId'], (int) $row['ts']), $b['editToken'])) throw new ApiException('forbidden', 403);
                if (time() - (int) $row['ts'] > self::VOTE_EDIT_SECONDS) throw new ApiException('edit_expired', 403);
            } else {
                $this->checkToken($p, $b['token']);
                if (!$row) throw new ApiException('not_found', 404);
            }
            if ($b['slots'] !== null) $this->claimSlots($b['id'], $b['voteId'], $b['slots'], true); // seit 2.125.0: Platz-Kennungen dieser Stimme ersetzen
            $this->db->exec('UPDATE ' . $this->votes() . ' SET data = ?, updated_at = ? WHERE poll_id = ? AND vote_id = ?', [$b['blob'], time(), $b['id'], $b['voteId']]);
        });
        return [200, ['ok' => true]];
    }

    private function deleteVote(): array
    {
        $b = $this->adminBody();
        if (!Support::validId($b['voteId'])) throw new ApiException('not_found', 404);
        $this->db->transaction(function () use ($b) {
            $p = $this->poll($b['id'], true); $this->checkToken($p, $b['token']);
            $n = $this->db->exec('DELETE FROM ' . $this->votes() . ' WHERE poll_id = ? AND vote_id = ?', [$b['id'], $b['voteId']]);
            if ($n < 1) throw new ApiException('not_found', 404);
            $this->releaseSlots($b['id'], $b['voteId']); // seit 2.125.0: belegte Optionen der gelöschten Stimme freigeben
            $this->db->exec('UPDATE ' . $this->polls() . ' SET votes_count = (SELECT COUNT(*) FROM ' . $this->votes() . ' WHERE poll_id = ?) WHERE id = ?', [$b['id'], $b['id']]);
        });
        return [200, ['ok' => true]];
    }

    /** Seit 2.8.0 (additiv): ersetzt den verschlüsselten Umfrage-Block (nur mit Admin-Token). Stimmen bleiben unberührt. */
    private function updatePoll(): array
    {
        $b = $this->adminBody(true);
        // Seit 2.139.2 (SICHERHEIT): Wachstum des Umfrage-Blocks belastet das Datenbudget (wie FormApi::update). Eigene Transaktion, deshalb davor.
        $grow = $this->growth($this->polls(), 'id = ?', [$b['id']], \strlen($b['blob']));
        if ($grow > 0) $this->s->budget('bytes_day', $grow, self::BUDGET_DAY);
        $this->db->transaction(function () use ($b) {
            $p = $this->poll($b['id'], true); $this->checkToken($p, $b['token']);
            $this->db->exec('UPDATE ' . $this->polls() . ' SET data = ? WHERE id = ?', [$b['blob'], $b['id']]);
        });
        return [200, ['ok' => true]];
    }

    private function close(): array
    {
        $b = $this->adminBody();
        $this->db->transaction(function () use ($b) {
            $p = $this->poll($b['id'], true); $this->checkToken($p, $b['token']);
            $this->db->exec('UPDATE ' . $this->polls() . ' SET closed = 1 WHERE id = ?', [$b['id']]);
        });
        return [200, ['ok' => true]];
    }

    private function delete(): array
    {
        $b = $this->adminBody();
        $p = $this->poll($b['id']); $this->checkToken($p, $b['token']);
        $this->db->transaction(fn () => $this->deletePoll($b['id']));
        return [200, ['ok' => true]];
    }

    /**
     * Seit 2.139.3 (SICHERHEIT, additiv): prüft nur, ob der Admin-Token zur Umfrage passt (200 / 403 / 404) – ohne Nebenwirkung.
     * Damit übernimmt das Konto einen per Link hinzugefügten Admin-Link einer Terminsuche nur, wenn er echt ist (wie bei Umfragen über «results»).
     * Gleiche Grenzen wie die übrigen Admin-Aktionen (POST, Origin, Rate-Limit «admin»). Ein Token mit 24 Zufallszeichen ist nicht erratbar.
     * BACKWARD COMPATIBILITY: bestehende Aktionen und Antworten unverändert; ältere Clients rufen «check» nicht auf.
     */
    private function checkAdmin(): array
    {
        $b = $this->adminBody();
        $p = $this->poll($b['id']); $this->checkToken($p, $b['token']);
        return [200, ['ok' => true]];
    }

    // ---------------------------------------------------------------- Dateianhang (seit 2.37.0)
    /** Speichert den im Browser verschlüsselten Anhang (Admin-Token + gültiger Lizenzschlüssel). Ersetzt einen vorhandenen. */
    private function attach(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit('attach', self::ATT_RATE);
        $b = $this->s->jsonBody(self::ATT_BODY);
        $id = Support::str($b, 'id'); $token = Support::str($b, 'token'); $blob = Support::blob($b['blob'] ?? null, self::ATT_MAX);
        $ls = $this->options['licenses'] ?? null;
        // Seit 2.67.9: alternativ Nachweis «Organisations-Lizenz aktiv» (proToken, ausgestellt über org_pro); sonst wie bisher der Lizenzschlüssel.
        $viaOrg = $this->s->proCheck(Support::str($b, 'proToken'));
        if (!$viaOrg && (!($ls instanceof LicenseService) || !$ls->activeKey(Support::str($b, 'licenseKey')))) throw new ApiException('license_required', 402);
        $this->legacy($id);
        $this->db->transaction(function () use ($id, $token, $blob) {
            $p = $this->poll($id, true); $this->checkToken($p, $token);
            $t = $this->db->t('attachments');
            $has = $this->db->one("SELECT poll_id FROM $t WHERE poll_id = ?", [$id]);
            if (!$has && (int) $this->db->one("SELECT COUNT(*) AS n FROM $t")['n'] >= self::ATT_TOTAL) throw new ApiException('storage_full', 507);
            if ($has) $this->db->exec("DELETE FROM $t WHERE poll_id = ?", [$id]);
            $this->db->exec("INSERT INTO $t (poll_id, data, size, created_at) VALUES (?, ?, ?, ?)", [$id, $blob, \strlen($blob), time()]);
        });
        return [201, ['ok' => true]];
    }

    /** Liefert den verschlüsselten Anhang (Chiffretext; ohne Schlüssel unlesbar). */
    private function attachment(): array
    {
        $this->s->requireMethod('GET'); $this->s->rateLimit('read', self::RATE_READ);
        $qid = \is_string($this->req->query['id'] ?? null) ? $this->req->query['id'] : '';
        $this->legacy($qid);
        $p = $this->pollOrMiss($qid);
        $this->s->rateLimit('att_poll', self::RATE_ATT_POLL, 60, (string) $p['id']); // Bandbreite: je Umfrage begrenzen
        $a = $this->db->one('SELECT data FROM ' . $this->db->t('attachments') . ' WHERE poll_id = ?', [$p['id']]);
        if (!$a) throw new ApiException('not_found', 404);
        return [200, ['blob' => $a['data']]];
    }

    private function detach(): array
    {
        $b = $this->adminBody();
        $this->db->transaction(function () use ($b) {
            $p = $this->poll($b['id'], true); $this->checkToken($p, $b['token']);
            $this->db->exec('DELETE FROM ' . $this->db->t('attachments') . ' WHERE poll_id = ?', [$b['id']]);
        });
        return [200, ['ok' => true]];
    }

    /** Seit 2.139.2: Anrechnung der Platz-Kennungen auf das Datenbudget (null/leer = 0). */
    private static function slotBytes(?array $slots): int
    {
        return $slots ? \count($slots) * self::SLOT_BYTES : 0;
    }

    /**
     * Seit 2.139.2: Wachstum eines bestehenden Blocks in Bytes (neue Länge minus bisherige, nie negativ). Fehlt die Zeile,
     * zählt die volle neue Länge (die Anfrage scheitert danach ohnehin mit 404 – belastet wird nur das Budget des Absenders).
     */
    private function growth(string $table, string $where, array $args, int $newLen): int
    {
        $r = $this->db->one("SELECT LENGTH(data) AS n FROM $table WHERE $where", $args);
        return max(0, $newLen - ($r ? (int) $r['n'] : 0));
    }

    // ---------------------------------------------------------------- Platz-Kennungen (seit 2.125.0)
    /*
     * «Option darf nur 1x gewählt werden»: Der Browser berechnet je gewählter Option eine Kennung HMAC-SHA-256(aus dem Umfrage-Schlüssel abgeleitet,
     * Option) und sendet sie mit der Stimme («slots»).
     * Seit 2.126.0 («Maximale Eintragungen pro Termin», Höchstzahl k): je Option k Plätze; die Kennung wird über Option UND Platz gebildet
     * (Platz 0 = unveränderte Kennung von 2.125.x). Der Server bleibt dabei unverändert und kennt weder Option, Platz noch Höchstzahl. Der Server sieht nur zufällig wirkende Zeichenketten: Er weiss nicht, welche Option belegt ist,
     * und kann Kennungen verschiedener Umfragen nicht vergleichen. Er stellt nur sicher, dass jede Kennung in einer Umfrage höchstens einmal vorkommt
     * (Primärschlüssel; die Umfragezeile ist in der Transaktion gesperrt), auch wenn zwei Personen gleichzeitig eintragen.
     * ZERO-KNOWLEDGE-GRENZE: Ob die Kennungen zu den Ja-Antworten in der verschlüsselten Stimme passen, kann der Server nicht prüfen. Wer den
     * Teilnehmerlink hat und das Frontend umgeht, kann Optionen blockieren – das konnte er schon bisher (z. B. mit vielen Stimmen).
     * BACKWARD COMPATIBILITY: Stimmen ohne «slots» verhalten sich wie bisher. Fehlt die Tabelle (Datenbank-Update noch nicht ausgeführt),
     * wird nicht geprüft (nur die Browser-Sperre wirkt) statt die Stimme abzulehnen.
     */
    /** @return ?list<string> null = Feld fehlt; sonst eindeutige, gültige Kennungen */
    private static function slotList(array $b): ?array
    {
        if (!\array_key_exists('slots', $b) || $b['slots'] === null) return null;
        $a = $b['slots'];
        if (!\is_array($a) || !array_is_list($a) || \count($a) > self::SLOT_MAX_VOTE) throw new ApiException('bad_slots');
        foreach ($a as $x) if (!\is_string($x) || preg_match('/\A[A-Za-z0-9_-]{43}\z/D', $x) !== 1) throw new ApiException('bad_slots');
        if (\count(array_unique($a)) !== \count($a)) throw new ApiException('bad_slots');
        return $a;
    }
    private function slotsReady(): bool
    {
        try { $this->db->one('SELECT poll_id FROM ' . $this->db->t('poll_slots') . ' WHERE poll_id = ?', ['']); return true; }
        catch (\Throwable $e) { return false; }
    }
    /** Belegt Kennungen für eine Stimme (innerhalb der Transaktion mit gesperrter Umfragezeile). $replace = bisherige Kennungen dieser Stimme ersetzen. */
    private function claimSlots(string $pollId, string $voteId, array $slots, bool $replace): void
    {
        if (!$this->slotsReady()) return;
        $t = $this->db->t('poll_slots');
        if ($replace) $this->db->exec("DELETE FROM $t WHERE poll_id = ? AND vote_id = ?", [$pollId, $voteId]);
        if (!$slots) return;
        $ph = implode(', ', array_fill(0, \count($slots), '?'));
        if ($this->db->one("SELECT slot FROM $t WHERE poll_id = ? AND slot IN ($ph)", [$pollId, ...$slots])) throw new ApiException('slot_taken', 409);
        if ((int) ($this->db->one("SELECT COUNT(*) AS n FROM $t WHERE poll_id = ?", [$pollId])['n'] ?? 0) + \count($slots) > self::SLOT_MAX_POLL) throw new ApiException('full', 409);
        foreach ($slots as $slot) {
            try { $this->db->exec("INSERT INTO $t (poll_id, slot, vote_id) VALUES (?, ?, ?)", [$pollId, $slot, $voteId]); }
            catch (\Throwable $e) { throw new ApiException('slot_taken', 409); } // gleichzeitige Belegung (Primärschlüssel)
        }
    }
    /** Gibt die Kennungen einer Stimme ($voteId) bzw. der ganzen Umfrage (null) frei. Ohne Tabelle: nichts zu tun. */
    private function releaseSlots(string $pollId, ?string $voteId): void
    {
        if (!$this->slotsReady()) return;
        $t = $this->db->t('poll_slots');
        if ($voteId === null) $this->db->exec("DELETE FROM $t WHERE poll_id = ?", [$pollId]);
        else $this->db->exec("DELETE FROM $t WHERE poll_id = ? AND vote_id = ?", [$pollId, $voteId]);
    }

    public function cleanupExpired(): int
    {
        $now = time();
        $ids = array_column($this->db->all('SELECT id FROM ' . $this->polls() . ' WHERE expires_at < ?', [$now]), 'id');
        foreach ($ids as $id) $this->deletePoll((string) $id);
        return \count($ids);
    }
}
