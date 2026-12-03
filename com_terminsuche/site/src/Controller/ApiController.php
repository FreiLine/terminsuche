<?php
/**
 * terminsuche – JSON-API im Joomla-Frontend.
 * Aufrufe: index.php?option=com_terminsuche&task=api.termin&format=raw&action=<create|get|vote|…>  (Terminsuche)
 *          index.php?option=com_terminsuche&task=api.form&format=raw&action=<create|get|respond|acc_…> (Umfragen, Konten)
 *
 * BACKWARD COMPATIBILITY: gleicher API-Vertrag wie t/api.php bzw. f/api.php (siehe Core\TerminApi, Core\FormApi).
 * DATENSCHUTZ: Die API setzt nie Cookies – ein allenfalls von Joomla vorbereitetes
 * Session-Cookie wird vor der Ausgabe entfernt.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Controller;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\ConfigMailer;
use FreiLine\Component\Terminsuche\Administrator\Core\FormApi;
use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\Mailer;
use FreiLine\Component\Terminsuche\Administrator\Core\Monitor;
use FreiLine\Component\Terminsuche\Administrator\Core\OrgStore;
use FreiLine\Component\Terminsuche\Administrator\Core\JoinMail;
use FreiLine\Component\Terminsuche\Administrator\Core\Notice;
use FreiLine\Component\Terminsuche\Administrator\Core\Legacy;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseApi;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseConfig;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use FreiLine\Component\Terminsuche\Administrator\Core\Request;
use FreiLine\Component\Terminsuche\Administrator\Core\TerminApi;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use FreiLine\Component\Terminsuche\Site\Service\JoomlaMailer;
use FreiLine\Component\Terminsuche\Site\Service\Lang;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Uri\Uri;
use Joomla\Database\DatabaseInterface;

class ApiController extends BaseController
{
    public function termin(): void
    {
        $params = ComponentHelper::getParams('com_terminsuche');
        $action = \is_string($_GET['action'] ?? null) ? $_GET['action'] : '';
        try {
            $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
            $api = new TerminApi(
                $db,
                Request::fromGlobals($action),
                ['acceptNew' => (bool) $params->get('accept_new', 1), 'maxPolls' => (int) $params->get('max_polls', 50000), 'maxBytes' => (int) $params->get('max_storage_mb', 3072) * 1048576, 'legacyDir' => Legacy::dir($params),
                 // Seit 2.28.0: Prüfung des Lizenzschlüssels für längere Aufbewahrung (nur beim Erstellen, nichts wird gespeichert)
                 'licenses' => new LicenseService($db, LicenseConfig::options($params, ''))]
            );
            [$status, $data] = $api->handle();
            $headers = $api->headers;
        } catch (\Throwable $e) {
            // Keine Details nach aussen (Fehler landen im Server-Log)
            error_log('terminsuche api: ' . $e->getMessage());
            [$status, $data, $headers] = [500, ['error' => 'server_error'], TerminApi::securityHeaders((string) ($_SERVER['HTTP_HOST'] ?? ''))];
        }
        self::send($status, $headers, TerminApi::encode($data));
        $this->app->close();
    }

    public function form(): void
    {
        $params = ComponentHelper::getParams('com_terminsuche');
        $action = \is_string($_GET['action'] ?? null) ? $_GET['action'] : '';
        try {
            [$mailer, $base] = self::mailer((string) $params->get('mail_source', 'auto'));
            $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
            $api = new FormApi(
                $db,
                Request::fromGlobals($action),
                [
                    'licenses' => new LicenseService($db, LicenseConfig::options($params, '')), // seit 2.28.0
                    'acceptNew' => (bool) $params->get('accept_new', 1),
                    'maxForms' => (int) $params->get('max_forms', 20000),
                    'maxBytes' => (int) $params->get('max_storage_mb', 3072) * 1048576, // seit 2.100.0: Speichergrenze auch für Formulare/Konten (eigene Messung)
                    'legacyDir' => Legacy::formDir($params),
                    'legacyAccDir' => Legacy::accDir($params),
                    'allowMail' => (bool) $params->get('allow_mail', 1),
                    'allowComfort' => (bool) $params->get('allow_comfort', 1),
                    'mailProof' => (bool) $params->get('mail_proof', 1), // seit 2.144.0: E-Mail-Adresse vor Kontoerstellung, Kauf und Beitritt bestätigen
                    // Seit 2.13.0: Schlüssel für die Hinterlegung bei Komfort-Konten stammt aus dem Joomla-Geheimnis (nicht aus der Datenbank)
                    'escrowSecret' => (string) Factory::getApplication()->get('secret', ''),
                    'mailer' => $mailer,
                    'baseUrl' => $base,
                ]
            );
            [$status, $data] = $api->handle();
            $headers = $api->headers;
        } catch (\Throwable $e) {
            error_log('terminsuche form api: ' . $e->getMessage());
            [$status, $data, $headers] = [500, ['error' => 'server_error'], TerminApi::securityHeaders((string) ($_SERVER['HTTP_HOST'] ?? ''))];
        }
        self::send($status, $headers, TerminApi::encode($data));
        $this->app->close();
    }


    /**
     * Seit 2.55.0: Cron-Aufruf des Speicher-Wächters. index.php?option=com_terminsuche&task=api.monitor&format=raw&key=<Schlüssel aus den Optionen>
     * Antwort nur «ok» bzw. die höchste Stufe – keine Messwerte nach aussen. Ohne gesetzten Schlüssel ist der Aufruf abgeschaltet.
     */
    public function monitor(): void
    {
        $params = ComponentHelper::getParams('com_terminsuche');
        $want = (string) $params->get('monitor_key', ''); $key = \is_string($_GET['key'] ?? null) ? $_GET['key'] : '';
        $status = 200; $body = ['ok' => true];
        if (strlen($want) < 16 || !hash_equals($want, $key)) { usleep(random_int(150000, 300000)); $status = 404; $body = ['error' => 'not_found']; }
        else {
            try {
                [$mailer] = self::mailer((string) $params->get('mail_source', 'auto'));
                $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
                $m = new Monitor($db, Monitor::config($params, (string) Factory::getApplication()->get('sitename', 'terminsuche.ch'), rtrim(Uri::root(), '/') . '/administrator/index.php?option=com_terminsuche'), $mailer, JPATH_ROOT);
                $r = $m->run(true); $body = ['ok' => true, 'level' => $r['level'], 'mailed' => $r['mailed']];
                // Seit 2.119.0: Derselbe Cron-Aufruf führt den Abrechnungslauf aus (Verlängerungen, automatische Belastungen über Payrexx, Abläufe).
                // Fehler dort beeinflussen den Speicher-Wächter nicht.
                try {
                    [, $base] = self::mailer((string) $params->get('mail_source', 'auto'));
                    $bill = (new LicenseService($db, LicenseConfig::options($params, $base), $mailer))->runBilling();
                    $body['billing'] = ['created' => (int) $bill['created'], 'paid' => (int) ($bill['charged']['paid'] ?? 0), 'failed' => (int) ($bill['charged']['failed'] ?? 0)];
                } catch (\Throwable $e) { error_log('terminsuche cron billing: ' . $e->getMessage()); }
                // Seit 2.149.0: Derselbe Cron-Aufruf versendet die täglichen Zusammenfassungen der Beitrittsanfragen (nur Anzahlen, keine Personendaten).
                // Ohne Update 2.149.0 oder bei ausgeschalteten Mails geschieht nichts. Fehler beeinflussen Wächter und Abrechnung nicht.
                try {
                    if ((bool) $params->get('allow_mail', 1)) {
                        [, $base] = self::mailer((string) $params->get('mail_source', 'auto'));
                        $org = new OrgStore($db, new LicenseService($db, LicenseConfig::options($params, $base), $mailer));
                        $body['joinDigest'] = JoinMail::runDigest($org, $mailer, $base, time());
                    }
                } catch (\Throwable $e) { error_log('terminsuche cron join digest: ' . $e->getMessage()); }
            } catch (\Throwable $e) { error_log('terminsuche monitor: ' . $e->getMessage()); $status = 500; $body = ['error' => 'server_error']; }
        }
        self::send($status, ['Content-Type' => 'application/json; charset=utf-8', 'Cache-Control' => 'no-store', 'X-Robots-Tag' => 'noindex'], TerminApi::encode($body));
        $this->app->close();
    }

    /**
     * Seit 2.135.0: Wartungshinweis. index.php?option=com_terminsuche&task=api.notice&format=raw
     * Öffentlich und nur lesend: Antwort ausschliesslich {active, until?, now} – keine Texte, keine Personendaten,
     * keine Cookies (send() entfernt sie), nicht zwischenspeicherbar. Nur GET/HEAD.
     * BACKWARD COMPATIBILITY: neue, zusätzliche Aufgabe; bestehende API-Aufrufe unverändert.
     */
    public function notice(): void
    {
        $headers = TerminApi::securityHeaders((string) ($_SERVER['HTTP_HOST'] ?? ''));
        $headers['X-Robots-Tag'] = 'noindex';
        $m = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        if ($m !== 'GET' && $m !== 'HEAD') {
            $headers['Allow'] = 'GET, HEAD';
            self::send(405, $headers, TerminApi::encode(['error' => 'method_not_allowed']));
            $this->app->close();
            return;
        }
        try {
            $body = (new Notice(new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class))))->publicState();
        } catch (\Throwable $e) {
            error_log('terminsuche notice: ' . $e->getMessage());
            $body = ['active' => false, 'now' => time()]; // Im Zweifel kein Hinweis – nie die Seite stören
        }
        self::send(200, $headers, TerminApi::encode($body));
        $this->app->close();
    }

    /** Premium: Bestellung, Rechnung (PDF), Lizenzprüfung, Abo kündigen (seit 2.24.0) */
    public function license(): void
    {
        $params = ComponentHelper::getParams('com_terminsuche');
        $action = \is_string($_GET['action'] ?? null) ? $_GET['action'] : '';
        $raw = null;
        try {
            [$mailer, $base] = self::mailer((string) $params->get('mail_source', 'auto'));
            // Seit 2.60.0: Rückkehradresse nach der Zahlung bei Payrexx = Preise-Seite der Sprache der Bestellung (je Sprache eigene Domain)
            $opts = LicenseConfig::options($params, $base);
            // Seit 2.137.0: Optionen für die Konto-Prüfung bei der Bestellung (gleiche Quellen wie in form())
            $opts += ['allowMail' => (bool) $params->get('allow_mail', 1), 'allowComfort' => (bool) $params->get('allow_comfort', 1), 'mailProof' => (bool) $params->get('mail_proof', 1), // seit 2.144.0
                      'escrowSecret' => (string) Factory::getApplication()->get('secret', ''), 'legacyAccDir' => Legacy::accDir($params)];
            $opts['returnUrls'] = [];
            foreach (Lang::LANGS as $lg) $opts['returnUrls'][$lg] = Lang::abs($base, 'preise', $lg);
            $api = new LicenseApi(
                new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class)),
                Request::fromGlobals($action),
                $opts,
                $mailer
            );
            [$status, $data] = $api->handle();
            $headers = $api->headers;
            $raw = $api->raw;
        } catch (\Throwable $e) {
            error_log('terminsuche license api: ' . $e->getMessage());
            [$status, $data, $headers] = [500, ['error' => 'server_error'], TerminApi::securityHeaders((string) ($_SERVER['HTTP_HOST'] ?? ''))];
        }
        if ($raw !== null && $status === 200) {
            $headers['Content-Type'] = $raw['type'];
            $headers['Content-Disposition'] = 'inline; filename="' . preg_replace('/[^A-Za-z0-9._-]/', '_', $raw['name']) . '"';
            $headers['Cache-Control'] = 'private, no-store';
            $headers['X-Robots-Tag'] = 'noindex';
            self::send($status, $headers, $raw['body']);
        } else {
            self::send($status, $headers, TerminApi::encode($data));
        }
        $this->app->close();
    }

    /**
     * Mail-Quelle: «joomla» = Joomla-Mailer (SMTP in der Systemkonfiguration),
     * «config» = terminsuche-private/config.php (bisheriger Weg), «auto» = config.php falls
     * vorhanden, sonst Joomla. @return array{0:?Mailer,1:string} Mailer und Basis-URL der Links
     */
    public static function mailer(string $source): array
    {
        $root = self::safeRoot(rtrim(Uri::root(), '/'));
        $cfg = $source === 'joomla' || $source === 'off' ? [] : ConfigMailer::load(JPATH_ROOT);
        if ($source !== 'joomla' && $source !== 'off') {
            $cm = new ConfigMailer($cfg);
            if ($cm->enabled()) return [$cm, $cm->baseUrl() !== '' ? $cm->baseUrl() : $root];
            if ($source === 'config') return [null, $root];
        }
        if ($source === 'off') return [null, $root];
        return [new JoomlaMailer(), $root];
    }

    /** Seit 2.100.0: bekannte Domains, für die die Ersatz-Basis-URL der Mail-Links (ohne base_url) verwendet werden darf. */
    public const MAIL_HOSTS = ['terminsuche.ch', 'terminsuechi.ch', 'trouvedate.ch', 'trovadata.ch', 'finddate.ch'];

    /**
     * Seit 2.100.0 (SICHERHEIT): Uri::root() kann (ohne live_site) aus dem Host-Header der Anfrage stammen. Damit ein gefälschter Host
     * nie in Reset-/Bestätigungs-/Einladungslinks landet, gilt die Ersatzadresse nur für die bekannten Domains (mit/ohne www.) und deren
     * Subdomains (z. B. Testserver). Sonst '' → FormApi::mailEnabled() ist für diese Anfrage aus. Eine feste base_url hat weiterhin Vorrang.
     */
    public static function safeRoot(string $root): string
    {
        $host = strtolower((string) parse_url($root, PHP_URL_HOST));
        $scheme = strtolower((string) parse_url($root, PHP_URL_SCHEME));
        if ($host === '' || !\in_array($scheme, ['http', 'https'], true)) return '';
        foreach (self::MAIL_HOSTS as $d) if ($host === $d || str_ends_with($host, '.' . $d)) return $root;
        return '';
    }

    /** Sendet die Antwort direkt (ohne Joomla-Dokument/Template) und entfernt Cookies. */
    public static function send(int $status, array $headers, string $body): void
    {
        if (!headers_sent()) {
            header_remove('Set-Cookie');
            header_remove('Expires');
            header_remove('Pragma');
            http_response_code($status);
            foreach ($headers as $k => $v) header($k . ': ' . $v);
        }
        echo $body;
    }
}
