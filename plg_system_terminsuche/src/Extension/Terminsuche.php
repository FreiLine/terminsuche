<?php
/**
 * terminsuche – Systemplugin: Cookie-Wächter, alte Adressen und Sicherheits-Header.
 *
 * 1. Cookies: Joomla legt auch für Besucher ohne Anmeldung eine Sitzung an und setzt
 *    dafür ein Cookie. Das widerspricht dem Versprechen «Keine Cookies». Im Modus
 *    «block» werden im Frontend für nicht angemeldete Besucher alle Set-Cookie-Header
 *    entfernt (Ausnahmen konfigurierbar, Standard com_users für die Anmeldung).
 * 2. BACKWARD COMPATIBILITY: Bereits verschickte Links bleiben gültig –
 *    /?p=<ID>#<Schlüssel> (Terminsuche), /?s=<ID> und /u/<ID> (Umfragen).
 * 3. Seit 2.23.0: Mehrsprachigkeit über den Adresspräfix /de /ch /fr /it /en (ohne Präfix = Deutsch),
 *    Sprachmenü, <html lang>, hreflang und übersetzte Seiten des SP Page Builders.
 * 4. Sicherheits-Header für die beiden Werkzeugseiten (CSP, Clickjacking-Schutz,
 *    Referrer, Berechtigungen). Abschaltbar, damit die Erweiterung sich auf
 *    fremden Websites nicht in deren Konfiguration einmischt.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Plugin\System\Terminsuche\Extension;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\Lang;
use FreiLine\Component\Terminsuche\Site\Service\Prefill;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Plugin\CMSPlugin;
use Joomla\CMS\Uri\Uri;
use Joomla\Event\SubscriberInterface;

final class Terminsuche extends CMSPlugin implements SubscriberInterface
{
    /** Kennungen der Umfragen und Terminumfragen (Base64url, 16–32 Zeichen) */
    private const ID = '[A-Za-z0-9_-]{16,32}';

    public static function getSubscribedEvents(): array
    {
        return [
            'onAfterInitialise' => 'onAfterInitialise',
            'onAfterRoute'      => 'onAfterRoute',
            'onBeforeRespond'   => 'onBeforeRespond',
            'onBeforeCompileHead' => 'onBeforeCompileHead',
            'onAfterRender'     => 'onAfterRender',
        ];
    }

    /** Frühere Adresse /u/<ID> der Umfragen in ?s=<ID> übersetzen. */
    public function onAfterInitialise(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site')) return;

        $this->nridGuardRegister(); // seit 2.15.11
        $this->multiInit();
        $this->sitemap();
        $this->robots();
        $this->indexPhpRedirect();
        $this->languageRoute();
        $this->errorPageRegister(); // seit 2.15.0: gestaltete Fehlerseite 404

        if (!$this->params->get('legacy_links', 1)) return;

        $uri  = Uri::getInstance();
        $base = Uri::base(true);
        $rel  = substr($uri->getPath(), \strlen($base));

        if (preg_match('#^/u/(' . self::ID . ')/?$#D', $rel, $m) === 1) {
            $uri->setPath($base . '/');
            $uri->setVar('s', $m[1]);
        }
    }

    /** /?p=<ID> und /?s=<ID> auf die passende Ansicht der Komponente lenken. */
    public function onAfterRoute(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site') || !$this->params->get('legacy_links', 1)) return;

        $input = $app->getInput();
        if ((string) $input->getCmd('option', '') === 'com_terminsuche') return;

        // Nur an der Wurzel der Website (/ bzw. /index.php). Nach dem Routing trägt die
        // Anfrage bereits die Komponente des Startseiten-Menüpunkts (z. B. com_content),
        // deshalb darf hier nicht auf «option ist leer» geprüft werden – das war der
        // Grund, weshalb /?p=… auf der Startseite landete (behoben in 2.0.1).
        $rel = trim(substr(Uri::getInstance()->getPath(), \strlen(Uri::base(true))), '/');
        if ($rel !== '' && $rel !== 'index.php') return;

        $poll   = (string) $input->getString('p', '');
        $survey = (string) $input->getString('s', '');

        if ($poll !== '' && preg_match('/\A' . self::ID . '\z/D', $poll) === 1) {
            $this->switchToView('termin');
            return;
        }

        if ($survey !== '' && preg_match('/\A' . self::ID . '\z/D', $survey) === 1) {
            $this->switchToView('survey');
        }
    }


    /* ------------------------------------------------------------------
     * Seit 2.23.0: Sprachschicht
     * ------------------------------------------------------------------ */

    /**
     * seit 2.58.0: Mehrdomain-Modus. Aktiv nur, wenn die Option «Mehrere Domains» eingeschaltet ist UND die Anfrage an einer der Sprachdomains
     * (Lang::DOMAINS) ankommt. Auf Testservern, Entwicklungsadressen und anderen Hostnamen bleibt das bisherige Präfix-Modell (/fr/…) unverändert.
     */
    private function multiInit(): void
    {
        if (!class_exists(Lang::class) || !(int) $this->params->get('multidomain', 0)) return;
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site')) return;
        if (Lang::langOfHost((string) ($_SERVER['HTTP_HOST'] ?? '')) !== null) Lang::setMulti(true);
    }

    /** Sprache der aktuellen Domain (nur im Mehrdomain-Modus). */
    private function hostLang(): ?string
    {
        return Lang::multi() ? Lang::langOfHost((string) ($_SERVER['HTTP_HOST'] ?? '')) : null;
    }

    /**
     * seit 2.58.0: robots.txt je Domain, seit 2.142.0 auch ohne Mehrdomain-Modus und versioniert.
     * Inhalt: plugins/system/terminsuche/seo/robots.txt (im Paket). Fehlt die Datei, gilt wie bisher /robots-base.txt im Webroot.
     * Die Zeilen «Sitemap:» werden durch die der aufgerufenen Domain ersetzt.
     * Erreicht das Plugin nur über «RewriteRule ^(robots|llms|llms-full)\.txt$ index.php [L]» in der .htaccess,
     * sonst liefert Apache eine physische Datei aus. BACKWARD COMPATIBILITY: ohne diese Regel ändert sich nichts.
     */
    private function robots(): void
    {
        $uri  = Uri::getInstance();
        $base = Uri::base(true);
        $rel  = substr($uri->getPath(), \strlen($base));
        if ($rel === '/llms.txt' || $rel === '/llms-full.txt') { $this->llms(substr($rel, 1)); return; } // seit 2.142.0
        if ($rel !== '/robots.txt') return;
        $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($m !== 'GET' && $m !== 'HEAD') return;

        $txt = $this->seoFile('robots.txt');
        if ($txt === '') {
            $f = (\defined('JPATH_ROOT') ? JPATH_ROOT : '') . '/robots-base.txt';
            if (is_file($f) && is_readable($f)) $txt = (string) @file_get_contents($f, false, null, 0, 20000);
        }
        if (trim($txt) === '') $txt = "User-agent: *\nAllow: /\n";
        $txt = preg_replace('~^[ \t]*Sitemap:.*(?:\r?\n|$)~im', '', $txt) ?? $txt;
        $root = Lang::multi() ? 'https://' . Lang::DOMAINS[$this->hostLang() ?? 'de'] . '/' : rtrim(Uri::root(), '/') . '/';
        $txt = rtrim($txt) . "\n\nSitemap: " . $root . "sitemap.xml\n";
        $this->sendText($txt, $m === 'HEAD', false);
    }

    /**
     * seit 2.142.0: llms.txt und llms-full.txt aus dem Paket (seo/), mit Zeichensatz UTF-8 (die statische Datei kam ohne Zeichensatz,
     * Umlaute erschienen verstümmelt). Gleicher Inhalt auf allen Domains. «X-Robots-Tag: noindex»: KI-Systeme lesen die Datei,
     * in der Websuche soll sie nicht als eigene Seite erscheinen. Fehlt die Datei im Paket, läuft die Anfrage normal weiter.
     */
    private function llms(string $name): void
    {
        $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($m !== 'GET' && $m !== 'HEAD') return;
        $txt = $this->seoFile($name);
        if ($txt === '') return;
        $this->sendText($txt, $m === 'HEAD', true);
    }

    /** seit 2.142.0: Textdatei aus seo/ im Pluginordner (nur feste Namen, kein Pfad aus der Anfrage). */
    private function seoFile(string $name): string
    {
        if (!\in_array($name, ['robots.txt', 'llms.txt', 'llms-full.txt'], true)) return '';
        $f = \dirname(__DIR__, 2) . '/seo/' . $name;
        return (is_file($f) && is_readable($f)) ? (string) @file_get_contents($f, false, null, 0, 200000) : '';
    }

    /** seit 2.142.0: Text mit UTF-8 ausliefern und die Anfrage beenden. */
    private function sendText(string $txt, bool $head, bool $noindex): void
    {
        http_response_code(200);
        header('Content-Type: text/plain; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        header('X-Content-Type-Options: nosniff');
        if ($noindex) header('X-Robots-Tag: noindex');
        if (!$head) echo $txt;
        $this->getApplication()->close();
    }

    /**
     * seit 2.58.0: Sitemap einer Sprachdomain. Jede Domain listet nur ihre eigenen Adressen (Sitemaps dürfen nur Adressen der eigenen Domain enthalten),
     * jeweils mit den hreflang-Alternativen auf den anderen Domains. Die Domain für Schweizerdeutsch (ch) ist noindex und bleibt ohne Einträge.
     */
    private function sitemapMulti(string $m): void
    {
        $hl   = $this->hostLang() ?? 'de';
        $keys = array_diff(array_merge(['home'], array_keys(Lang::SLUGS)), Lang::NOINDEX);
        $mod  = gmdate('Y-m-d', (int) @filemtime(__FILE__) ?: time());
        $e    = static fn (string $v): string => htmlspecialchars($v, ENT_XML1);
        $x = '<?xml version="1.0" encoding="UTF-8"?>' . "\n"
           . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
        if ($hl === 'ch') $x .= "  <!-- terminsuechi.ch ist noindex: keine Einträge -->\n";
        else {
            $mk = static function (string $loc, callable $abs, ?array $only = null) use ($hl, $mod, $e): string {
                $alt = '';
                foreach (Lang::LANGS as $l) {
                    if ($l === 'ch') continue;
                    if ($only !== null && !\in_array($l, $only, true)) continue; // seit 2.141.0
                    $alt .= '    <xhtml:link rel="alternate" hreflang="' . Lang::HREFLANG[$l] . '" href="' . $e($abs($l)) . '"/>' . "\n";
                }
                $alt .= '    <xhtml:link rel="alternate" hreflang="de-CH" href="' . $e($abs('de')) . '"/>' . "\n";
                $alt .= '    <xhtml:link rel="alternate" hreflang="x-default" href="' . $e($abs('de')) . '"/>' . "\n";
                return '  <url><loc>' . $e($loc) . '</loc><lastmod>' . $mod . '</lastmod>' . "\n" . $alt . "  </url>\n";
            };
            foreach ($keys as $k) $x .= $mk(Lang::abs('', $k, $hl), static fn (string $l): string => Lang::abs('', $k, $l));
            // seit 2.141.0: nur Sprachen, in denen die Landingpage existiert (Anlass-Seiten vorerst nur Deutsch)
            foreach (array_keys(Lang::LANDING) as $k) {
                $ll = Lang::landingLangs($k);
                if (!\in_array($hl, $ll, true)) continue;
                $x .= $mk(Lang::absLanding('', $k, $hl), static fn (string $l): string => Lang::absLanding('', $k, $l), $ll);
            }
        }
        $x .= "</urlset>\n";

        http_response_code(200);
        header('Content-Type: application/xml; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        header('X-Content-Type-Options: nosniff');
        if ($m !== 'HEAD') echo $x;
        $this->getApplication()->close();
    }

    /**
     * seit 2.52.6: /sitemap.xml wird aus den Seitenschlüsseln (Lang::SLUGS) erzeugt, mit hreflang-Alternativen.
     * Erreicht das Plugin über die .htaccess-Regel «RewriteRule ^sitemap\.xml$ index.php [L]»;
     * eine statische sitemap.xml im Webroot hätte Vorrang und muss entfernt werden.
     */
    private function sitemap(): void
    {
        $uri  = Uri::getInstance();
        $base = Uri::base(true);
        if (substr($uri->getPath(), \strlen($base)) !== '/sitemap.xml') return;
        $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($m !== 'GET' && $m !== 'HEAD') return;

        if (Lang::multi()) { $this->sitemapMulti((string) $m); return; } // seit 2.58.0

        $root = rtrim(Uri::root(), '/');
        $keys = array_diff(array_merge(['home'], array_keys(Lang::SLUGS)), Lang::NOINDEX); // seit 2.52.7 ohne Impressum/Datenschutz
        $mod  = gmdate('Y-m-d', (int) @filemtime(__FILE__) ?: time());
        $x = '<?xml version="1.0" encoding="UTF-8"?>' . "\n"
           . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
        foreach ($keys as $k) {
            $alt = '';
            foreach (Lang::LANGS as $l) {
                if ($l === 'ch') continue; // seit 2.8.7: Schweizerdeutsch nicht im hreflang-Verbund → Suchmaschinen zeigen standardmässig die deutsche Seite
                $alt .= '    <xhtml:link rel="alternate" hreflang="' . Lang::HREFLANG[$l] . '" href="' . htmlspecialchars($root . Lang::path($k, $l, $l !== 'de'), ENT_XML1) . '"/>' . "\n";
            }
            // seit 2.9.0: de-CH zeigt auf die deutsche Seite (Schweizer Nutzer erhalten Deutsch, nicht Schweizerdeutsch)
            $alt .= '    <xhtml:link rel="alternate" hreflang="de-CH" href="' . htmlspecialchars($root . Lang::path($k, 'de'), ENT_XML1) . '"/>' . "\n";
            $alt .= '    <xhtml:link rel="alternate" hreflang="x-default" href="' . htmlspecialchars($root . Lang::path($k, 'de'), ENT_XML1) . '"/>' . "\n";
            foreach (Lang::LANGS as $l) {
                $x .= '  <url><loc>' . htmlspecialchars($root . Lang::path($k, $l, $l !== 'de'), ENT_XML1) . '</loc><lastmod>' . $mod . '</lastmod>' . "\n" . ($l === 'ch' ? '' : $alt) . "  </url>\n";
            }
        }
        // seit 2.57.0: Landingpages (Doodle-/Nuudel-Alternative) mit demselben hreflang-Verbund; ch bleibt wie überall ohne Alternativen (noindex)
        foreach (array_keys(Lang::LANDING) as $k) {
            $ll  = Lang::landingLangs($k); // seit 2.141.0: nur vorhandene Sprachen
            $alt = '';
            foreach (Lang::LANGS as $l) {
                if ($l === 'ch' || !\in_array($l, $ll, true)) continue;
                $alt .= '    <xhtml:link rel="alternate" hreflang="' . Lang::HREFLANG[$l] . '" href="' . htmlspecialchars($root . Lang::landingPath($k, $l, $l !== 'de'), ENT_XML1) . '"/>' . "\n";
            }
            $alt .= '    <xhtml:link rel="alternate" hreflang="de-CH" href="' . htmlspecialchars($root . Lang::landingPath($k, 'de'), ENT_XML1) . '"/>' . "\n";
            $alt .= '    <xhtml:link rel="alternate" hreflang="x-default" href="' . htmlspecialchars($root . Lang::landingPath($k, 'de'), ENT_XML1) . '"/>' . "\n";
            foreach (Lang::LANGS as $l) {
                if (!\in_array($l, $ll, true)) continue; // seit 2.141.0
                $x .= '  <url><loc>' . htmlspecialchars($root . Lang::landingPath($k, $l, $l !== 'de'), ENT_XML1) . '</loc><lastmod>' . $mod . '</lastmod>' . "\n" . ($l === 'ch' ? '' : $alt) . "  </url>\n";
            }
        }
        $x .= "</urlset>\n";

        http_response_code(200);
        header('Content-Type: application/xml; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        header('X-Content-Type-Options: nosniff');
        if ($m !== 'HEAD') echo $x;
        $this->getApplication()->close();
    }

    /**
     * Seit 2.8.3: Doppelte Adressen vermeiden. /index.php/<seite> liefert denselben Inhalt wie /<seite>;
     * GET/HEAD-Anfragen werden per 301 auf die saubere Adresse umgeleitet (Abfrageteil bleibt erhalten).
     * Unberührt bleiben /index.php?option=… (API der Werkzeuge) und alle POST-Anfragen.
     */
    private function indexPhpRedirect(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site') || headers_sent()) return;
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        if ($method !== 'GET' && $method !== 'HEAD') return;

        $uri  = Uri::getInstance();
        $base = Uri::base(true);
        $path = (string) $uri->getPath();
        $pre  = $base . '/index.php/';
        if (strncmp($path, $pre, \strlen($pre)) !== 0) return;
        $rest = substr($path, \strlen($pre));
        if ($rest === '' || !preg_match('#^[A-Za-z0-9._~%/-]+$#D', $rest)) return;

        $to = rtrim(Uri::root(), '/') . '/' . $rest;
        $q  = (string) $uri->getQuery();
        if ($q !== '') $to .= '?' . $q;
        $app->redirect($to, 301);
    }

    /** Sprachpräfix abtrennen und die Anfrage auf die bisherige (deutsche) Adresse oder die übersetzte Seite lenken. */
    private function languageRoute(): void
    {
        if (!(int) $this->params->get('multilang', 1) || !class_exists(Lang::class)) return;

        $uri  = Uri::getInstance();
        $base = Uri::base(true);
        $rel  = substr($uri->getPath(), \strlen($base));
        if ($rel === '' || $rel === false) $rel = '/';

        $isGet    = \in_array(strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')), ['GET', 'HEAD'], true);
        $hostLang = $this->hostLang(); // seit 2.58.0: nur im Mehrdomain-Modus gesetzt
        $viaHost  = false;

        // seit 2.58.0 – «www.» der Sprachdomains auf die Domain ohne «www.» (sonst entstehen doppelte Adressen)
        if ($hostLang !== null && $isGet && stripos((string) ($_SERVER['HTTP_HOST'] ?? ''), 'www.') === 0) {
            $q = (string) $uri->getQuery();
            $this->getApplication()->redirect(Lang::origin($hostLang) . $rel . ($q !== '' ? '?' . $q : ''), 301);
            return;
        }

        $hasPrefix = (bool) preg_match('#^/(de|ch|fr|it|en)(?:/(.*))?$#D', $rel, $m);

        // seit 2.58.0 – BACKWARD COMPATIBILITY im Mehrdomain-Modus: alle bisherigen Adressen mit Sprachpräfix (/fr/sondages, /fr/?p=<ID>#<Schlüssel>,
        // /fr/u/<ID>, /ch/…) bleiben gültig und leiten per 301 auf die Domain der Sprache um (Abfrageteil bleibt, das #-Fragment mit dem
        // Schlüssel behält der Browser auch über Domaingrenzen). Nicht-GET-Anfragen laufen wie bisher mit Präfix weiter.
        if ($hostLang !== null && $hasPrefix && $isGet) {
            $pl   = $m[1];
            $rs   = trim((string) ($m[2] ?? ''), '/');
            $new  = '/';
            if ($rs !== '' && strpos($rs, '/') === false) {
                $k2 = Lang::keyFromSlug($rs);
                if ($k2 !== null) $new = '/' . Lang::slug($k2, $pl);
                else {
                    $new = '/' . $rs;
                    foreach (Lang::LANDING as $lk2 => $lv2) {
                        if (isset($lv2[$pl]) && $lv2[$pl] === strtolower($rs)) { $new = '/' . $lv2[$pl]; break; }
                    }
                }
            } elseif ($rs !== '') {
                $new = '/' . $rs;
            }
            $q = (string) $uri->getQuery();
            $this->getApplication()->redirect(Lang::origin($pl) . $new . ($q !== '' ? '?' . $q : ''), 301);
            return;
        }

        // seit 2.58.0: Anfrage ohne Präfix auf einer Sprachdomain (nicht Deutsch) = Seite dieser Sprache (wie bisher mit Präfix)
        if (!$hasPrefix && $hostLang !== null && $hostLang !== 'de') {
            $first   = trim(explode('/', trim($rel, '/'))[0] ?? '', '/');
            $single  = substr_count(trim($rel, '/'), '/') === 0;
            $isRoot  = ($rel === '/' || $rel === '/index.php') && $uri->getVar('option') === null;
            $pageKey = (!$isRoot && $single) ? Lang::keyFromSlug($first) : null;
            if ($isRoot || $pageKey !== null || ($single && $first === 'konto')) {
                $viaHost = true;
                $m = [1 => $hostLang, 2 => $isRoot ? '' : $first];
                $hasPrefix = true;
            }
        }

        // Keine Sprachwahl für Verwaltung, API und Dateien
        if (!$hasPrefix) {
            $first = trim(explode('/', trim($rel, '/'))[0] ?? '', '/');
            // seit 2.15.10 – Mail-Links /konto#org=… bzw. /konto#key.… ohne Sprachpräfix (Deutsch; auch /de/konto und /ch/konto leiten hierher um):
            // Konto der Umfragen. Ohne diese Regel lieferte Joomla für /konto einen Fehler 404 (Einladung zu einer Organisation, Passwort-Link, E-Mail-Bestätigung).
            // BACKWARD COMPATIBILITY: gleiche Weiterleitung wie bei /fr/konto, /it/konto und /en/konto; Fragment (#…) bleibt im Browser.
            if ($first === 'konto' && substr_count(trim($rel, '/'), '/') === 0) {
                Lang::set($hostLang ?? 'de', null, false, '/konto');
                $uri->setPath($base . '/' . Lang::slug('umfragen', 'de'));
                $uri->setVar('mode', 'account');
                return;
            }
            $hasPoll = $uri->getVar('p') !== null || $uri->getVar('s') !== null;
            $key = ($rel === '/' || $rel === '/index.php')
                ? ($hasPoll || $uri->getVar('option') !== null ? null : 'home')
                : (substr_count(trim($rel, '/'), '/') === 0 ? Lang::keyFromSlug($first) : null);
            // seit 2.58.0: auf einer Sprachdomain (nicht Deutsch) gilt deren Sprache auch für Werkzeuge, /u/<ID> und Sonstiges
            $dl = ($hostLang !== null) ? $hostLang : 'de';
            Lang::set($dl, $key, false, $rel);
            if ($key === null && !$hasPoll && substr_count(trim($rel, '/'), '/') === 0) Lang::setLanding(Lang::landingKey($dl, $first)); // seit 2.57.0
            $this->pricingRoute($key, $uri, $base);
            return;
        }

        $lang = $m[1];
        $rest = trim((string) ($m[2] ?? ''), '/');
        $hasPoll = $uri->getVar('p') !== null || $uri->getVar('s') !== null;

        $key = null;
        if ($rest === '') {
            $key = $hasPoll ? null : 'home';
        } elseif (strpos($rest, '/') === false) {
            $key = Lang::keyFromSlug($rest);
        }

        Lang::set($lang, $key, !$viaHost, $rest === '' ? '/' : '/' . $rest);
        if ($key === null && !$hasPoll && $rest !== '' && strpos($rest, '/') === false) Lang::setLanding(Lang::landingKey($lang, $rest)); // seit 2.57.0

        // Seit 2.52.0 – BACKWARD COMPATIBILITY: Seiten mit übersetzter Adresse (z. B. /fr/trouver-une-date). Die bisherigen Adressen
        // (/fr/terminsuche, /fr/premium-funktionen, Adressen anderer Sprachen) bleiben gültig und leiten per 301 auf die
        // übersetzte Adresse um; Abfrageparameter bleiben erhalten (das #-Fragment mit dem Schlüssel behält der Browser).
        if ($key !== null && $key !== 'home' && !$hasPoll && $rest !== '' && strpos($rest, '/') === false
            && strtolower($rest) !== Lang::slug($key, $lang)
            && $isGet) {
            $q = (string) $uri->getQuery();
            $to = Lang::abs(rtrim(Uri::root(), '/'), $key, $lang, true) . ($q !== '' ? '?' . $q : '');
            $this->getApplication()->redirect($to, 301);
            return;
        }

        // Standard: Anfrage auf die deutsche Adresse zurückführen (Werkzeuge, /u/<ID>, ?p=<ID>, sonstige Pfade)
        $path = $base . '/' . ($key !== null && $key !== 'home' ? Lang::slug($key, 'de') : $rest);
        $uri->setPath($path === $base . '/' ? $base . '/' : $path);

        $this->pricingRoute($key, $uri, $base);

        // Mail-Link /<sprache>/konto#key.… → Konto der Umfragen (BACKWARD COMPATIBILITY: /konto leitet wie bisher um)
        if ($rest === 'konto') {
            $uri->setPath($base . '/' . Lang::slug('umfragen', 'de'));
            $uri->setVar('mode', 'account');
            return;
        }

        // Übersetzte Seite des SP Page Builders (nur nicht deutsch)
        if ($key !== null && isset(Lang::PAGES[$key]) && $lang !== 'de') {
            try {
                $id = $this->pageId($lang, $key);
                if ($id > 0) {
                    $uri->setPath($base . '/index.php');
                    $uri->setVar('option', 'com_sppagebuilder');
                    $uri->setVar('view', 'page');
                    $uri->setVar('id', (string) $id);
                    $item = $this->germanItemId($key);
                    if ($item > 0) $uri->setVar('Itemid', (string) $item);
                }
            } catch (\Throwable $e) {
                // Fehlt die übersetzte Seite, bleibt die deutsche Seite sichtbar
            }
        }
    }

    /**
     * Seit 2.50.0: Kurzadresse /preise (fr: /fr/tarifs, it: /it/prezzi, en: /en/pricing) und /preise-vereine (fr: tarifs-associations, it: prezzi-associazioni, en: pricing-clubs) zeigen die Ansicht «premium».
     * BACKWARD COMPATIBILITY: /component/terminsuche/premium und ein vorhandener Menüpunkt funktionieren unverändert.
     */
    private function pricingRoute(?string $key, $uri, string $base): void
    {
        if ($key !== 'preise' && $key !== 'preise-vereine') return;
        $uri->setPath($base . '/index.php');
        $uri->setVar('option', 'com_terminsuche');
        $uri->setVar('view', 'premium');
        if ($key === 'preise-vereine') $uri->setVar('club', '1'); // seit 2.50.1: Preisseite für Vereine
    }

    /** ID der Seitenvariante «<Titel> [lang]» im SP Page Builder (0 = nicht vorhanden). */
    private function pageId(string $lang, string $key): int
    {
        static $cache = [];
        if (!isset($cache[$lang])) {
            $cache[$lang] = [];
            $db = Factory::getContainer()->get('DatabaseDriver');
            $like = '% [' . $lang . ']';
            $q = $db->getQuery(true)->select([$db->quoteName('id'), $db->quoteName('title')])
                ->from($db->quoteName('#__sppagebuilder'))
                ->where($db->quoteName('title') . ' LIKE :t')->where($db->quoteName('published') . ' = 1')
                ->bind(':t', $like);
            $db->setQuery($q);
            $suffix = ' [' . $lang . ']';
            foreach ((array) $db->loadObjectList() as $row) {
                $title = (string) $row->title;
                if (substr($title, -\strlen($suffix)) === $suffix) $cache[$lang][substr($title, 0, -\strlen($suffix))] = (int) $row->id;
            }
        }
        return $cache[$lang][Lang::PAGES[$key] ?? ''] ?? 0;
    }

    /** Menüpunkt der deutschen Seite (damit Module und Seitenparameter gleich bleiben). */
    private function germanItemId(string $key): int
    {
        $menu = $this->getApplication()->getMenu();
        if (!$menu) return 0;
        if ($key === 'home') { $d = $menu->getDefault(); return $d ? (int) $d->id : 0; }
        $item = $menu->getItems('route', Lang::slug($key, 'de'), true);
        return $item ? (int) $item->id : 0;
    }

    /** Alternativ-Adressen (hreflang) und <html lang> / Titel in der gewählten Sprache. */
    private function languageHead($doc): void
    {
        if (!class_exists(Lang::class) || !(int) $this->params->get('multilang', 1)) return;
        $lang = Lang::current();
        $key  = Lang::key();

        if ($lang !== 'de') {
            $doc->setLanguage(Lang::HTML[$lang]);
            if ($key !== null && isset(Lang::PAGES[$key]) && ($t = Lang::title($lang, $key)) !== null) $doc->setTitle($t);
        }
        // seit 2.141.0 (SEO): Titel ausgewählter deutscher Seiten; nur Deutsch (ch behält seine Titel und ist ohnehin noindex)
        if ($lang === 'de' && $key !== null && isset(Lang::SEO_TITLE_DE[$key])) $doc->setTitle(Lang::SEO_TITLE_DE[$key]);
        // seit 2.141.0: Titel und Beschreibung der Anlass-Seiten (Landingpages mit Eintrag in Lang::LANDING_SEO)
        if ($key === null && Lang::landing() !== null && ($ls = Lang::landingSeo((string) Lang::landing(), $lang)) !== null) {
            $doc->setTitle($ls[0]);
            $doc->setDescription($ls[1]);
        }

        // seit 2.52.7: Beschreibung in der Sprache der Seite (fehlt sie im Page Builder oder ist sie nur deutsch)
        if ($key !== null && ($d = Lang::desc($lang, $key)) !== null) $doc->setDescription($d);
        // seit 2.52.7: Impressum und Datenschutz sollen nicht in Suchmaschinen erscheinen
        $noindex = $key !== null && \in_array($key, Lang::NOINDEX, true);
        if ($noindex) $doc->setMetaData('robots', 'noindex, follow');

        // seit 2.9.0 (2.56.0): Schweizerdeutsche Seiten (ch) bekommen «noindex, follow». Damit erscheint in den Suchergebnissen
        // (auch in der Schweiz) garantiert nur die deutsche Seite; /ch/ bleibt erreichbar, im Sprachmenü wählbar und weiter crawlbar
        // (robots.txt darf es nicht sperren, sonst sähe Google das noindex nicht). Die ch-Seiten tragen keine hreflang-Links.
        if (($key !== null || Lang::landing() !== null) && $lang === 'ch') $doc->setMetaData('robots', 'noindex, follow'); // seit 2.57.0 auch Landingpage ch

        // seit 2.8.7: Schweizerdeutsche Seiten (ch) erscheinen nicht im hreflang-Verbund; die deutsche Seite ist die Standardseite.
        // seit 2.9.0: hreflang «de», «de-CH» (Schweizer Deutsch sprechende Nutzer erhalten die deutsche Seite) und «x-default» zeigen auf
        // dieselbe Adresse. addHeadLink() schlüsselt nach Adresse, mehrere hreflang auf derselben URL gingen verloren (bisher fehlte «de»),
        // darum für die deutsche Adresse einzelne Link-Tags über addCustomTag().
        if ($key !== null && !$noindex && $lang !== 'ch' && !headers_sent()) {
            $root = rtrim(Uri::root(), '/');
            $deUrl = Lang::abs($root, $key, 'de'); // seit 2.58.0: im Mehrdomain-Modus Adressen auf den Sprachdomains
            foreach (Lang::LANGS as $l) {
                if ($l === 'ch' || $l === 'de') continue;
                $doc->addHeadLink(Lang::abs($root, $key, $l, true), 'alternate', 'rel', ['hreflang' => Lang::HREFLANG[$l]]);
            }
            foreach (['de', 'de-CH', 'x-default'] as $hl) {
                $doc->addCustomTag('<link href="' . htmlspecialchars($deUrl, ENT_QUOTES) . '" rel="alternate" hreflang="' . $hl . '">');
            }
        }
    }

    /**
     * Seit 2.51.0: Einheitliche Fusszeile für alle Seiten (Modul «Fusszeile» des SP Page Builders, Position footer).
     * Das Modul enthält je Sprache Absätze der Form <p class="ts-fl ts-fl-de|ch|fr|it|en">. Hier bleiben nur die der
     * aktuellen Sprache übrig; fehlt die Sprache im Modul, bleibt die deutsche Fassung (Absicherung gegen eine leere Fusszeile).
     */
    private function footerLanguage(string $body): string
    {
        if (!class_exists(Lang::class)) return $body;
        $cur = Lang::current();
        $has = (bool) preg_match('~<p class="ts-fl ts-fl-' . preg_quote($cur, '~') . '[ "]~', $body);
        $keep = $has ? $cur : 'de';
        $out = preg_replace_callback(
            '~<p class="ts-fl ts-fl-(de|ch|fr|it|en)[^"]*">.*?</p>\s*~s',
            static fn (array $m): string => $m[1] === $keep ? $m[0] : '',
            $body
        );
        return $out ?? $body;
    }

    /**
     * seit 2.141.0: Zusätzliche Linkzeile unter der Fusszeile des Page Builders (Anlass-Seiten und Doodle-Alternative, Lang::FOOTER_LANDING).
     * Eigener Absatz mit derselben Klasse «ts-fl» wie die Fusszeile: gleiche Schrift, Farben, Abstände und Dunkelmodus, kein neues CSS.
     * Nur auf Seiten, deren Fusszeile noch genau einen Sprachabsatz trägt (nach footerLanguage), und nur einmal.
     * Die Werkzeugseiten (eigene Fusszeile, Sprache ohne Neuladen umschaltbar) bleiben unverändert.
     */
    private function footerLanding(string $body): string
    {
        if (!class_exists(Lang::class) || strpos($body, 'ts-fl-use') !== false) return $body;
        $lang = Lang::current();
        $base = Uri::base(true);
        $e    = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $cur  = Lang::landing();
        $a    = [];
        foreach (Lang::FOOTER_LANDING as $k => $labels) {
            $label = $labels[$lang] ?? null;
            if ($label === null || !isset(Lang::LANDING[$k])) continue;
            if (isset(Lang::LANDING[$k][$lang])) {
                $href = Lang::multi() ? Lang::absLanding('', $k, $lang) : $base . Lang::landingPath($k, $lang, $lang !== 'de');
            } elseif ($lang === 'ch' && isset(Lang::LANDING[$k]['de'])) {
                // Schweizerdeutsch ohne eigene Seite: deutsche Seite (absolut im Mehrdomain-Modus, damit multiLinks sie nicht umschreibt)
                $href = Lang::multi() ? Lang::absLanding('', $k, 'de') : $base . Lang::landingPath($k, 'de');
            } else {
                continue;
            }
            $a[] = '<a href="' . $e($href) . '"' . ($cur === $k && isset(Lang::LANDING[$k][$lang]) ? ' aria-current="page"' : '') . '>' . $e($label) . '</a>';
        }
        if (!$a) return $body;
        $line = '<p class="ts-fl ts-fl-use">' . implode(' · ', $a) . '</p>';
        $out = preg_replace_callback('~<p class="ts-fl ts-fl-(?:de|ch|fr|it|en)[^"]*">.*?</p>~s', static fn (array $m): string => $m[0] . "\n" . $line, $body, 1, $n);
        return ($n === 1 && \is_string($out)) ? $out : $body;
    }

    /**
     * seit 2.58.0: Interne Links der Seiten im Mehrdomain-Modus. Die Seiten des Page Builders verlinken mit Sprachpräfix (href="/fr/sondages");
     * hier werden sie zu sauberen Adressen der Sprachdomain (gleiche Sprache: href="/sondages"; andere Sprache: https://<domain>/…).
     * Auf Nicht-Deutsch-Domains werden ausserdem unpräfixierte deutsche Adressen (href="/faq") in die Adresse der Seitensprache übersetzt.
     * Gilt nur für href-Attribute mit führendem «/» (Sprachmenü und absolute Adressen bleiben unberührt); nur bei Installation im Webroot.
     */
    private function multiLinks(string $body): string
    {
        if (Uri::base(true) !== '' || !class_exists(Lang::class)) return $body;
        $cur = Lang::current();
        $out = preg_replace_callback('~(\shref=")/(de|ch|fr|it|en)((?:/[^"?#]*)?)([?#][^"]*)?"~', static function (array $m) use ($cur): string {
            $L   = $m[2];
            $seg = trim($m[3], '/');
            $np  = '/';
            if ($seg !== '') {
                $np = '/' . $seg . (substr($m[3], -1) === '/' ? '/' : '');
                if (strpos($seg, '/') === false) {
                    $k = Lang::keyFromSlug($seg);
                    if ($k !== null) $np = '/' . Lang::slug($k, $L);
                    else foreach (Lang::LANDING as $lv) if (isset($lv[$L]) && $lv[$L] === strtolower($seg)) { $np = '/' . $lv[$L]; break; }
                }
            }
            return $m[1] . ($L === $cur ? '' : Lang::origin($L)) . $np . ($m[4] ?? '') . '"';
        }, $body);
        if (!\is_string($out)) return $body;
        if ($cur !== 'de') {
            $o2 = preg_replace_callback('~(\shref=")/([A-Za-z0-9-]+)([?#][^"]*)?"~', static function (array $m) use ($cur): string {
                $k = Lang::keyFromSlug($m[2]);
                return $k === null ? $m[0] : $m[1] . '/' . Lang::slug($k, $cur) . ($m[3] ?? '') . '"';
            }, $out);
            if (\is_string($o2)) $out = $o2;
        }
        return $out;
    }

    /** Merker: Seite ist die gestaltete Fehlerseite (siehe errorPageFilter()). */
    private bool $errorPage = false;

    /** Texte der Fehlerseite 404 (Du-Form; FR/IT «tu»). Reihenfolge der Links: Startseite, Terminsuche, Umfrage. */
    private const ERR = [
        'de' => ['title' => 'Seite nicht gefunden', 'kick' => 'Fehler 404 · Seite nicht gefunden', 'h1' => 'Hier ist nichts zu finden',
                 'p' => 'Diese Seite gibt es nicht (mehr) oder die Adresse enthält einen Tippfehler. Von hier aus kommst du schnell weiter.',
                 'b' => ['Zur Startseite', 'Neue Terminsuche', 'Neue Umfrage'], 'l' => ['Funktionen', 'Anleitung', 'FAQ'], 'aria' => 'Weitere Seiten'],
        'ch' => ['title' => 'Siite nöd gfunde', 'kick' => 'Fehler 404 · Siite nöd gfunde', 'h1' => 'Da isch nüt z finde',
                 'p' => 'Die Siite gits nöd (meh) oder d Adrässe het en Tippfehler. Vo da us chunnsch schnäll wiiter.',
                 'b' => ['Zur Startsiite', 'Neui Terminsuche', 'Neui Umfrag'], 'l' => ['Funktione', 'Aaleitig', 'FAQ'], 'aria' => 'Witeri Siite'],
        'fr' => ['title' => 'Page introuvable', 'kick' => 'Erreur 404 · Page introuvable', 'h1' => 'Il n’y a rien à trouver ici',
                 'p' => 'Cette page n’existe pas (ou plus), ou l’adresse contient une faute de frappe. D’ici, tu retrouves vite ton chemin.',
                 'b' => ['Page d’accueil', 'Nouveau sondage de dates', 'Nouveau sondage'], 'l' => ['Fonctionnalités', 'Guide', 'FAQ'], 'aria' => 'Autres pages'],
        'it' => ['title' => 'Pagina non trovata', 'kick' => 'Errore 404 · Pagina non trovata', 'h1' => 'Qui non c’è nulla',
                 'p' => 'Questa pagina non esiste (più) oppure l’indirizzo contiene un errore di battitura. Da qui trovi subito la strada.',
                 'b' => ['Pagina iniziale', 'Nuovo sondaggio sulle date', 'Nuovo sondaggio'], 'l' => ['Funzioni', 'Guida', 'FAQ'], 'aria' => 'Altre pagine'],
        'en' => ['title' => 'Page not found', 'kick' => 'Error 404 · Page not found', 'h1' => 'Nothing to see here',
                 'p' => 'This page doesn’t exist (any more) or the address has a typo. From here you can quickly get back on track.',
                 'b' => ['Go to the home page', 'New date poll', 'New survey'], 'l' => ['Features', 'Guide', 'FAQ'], 'aria' => 'More pages'],
    ];

    /**
     * Seit 2.15.0 (Option «error_page», Standard Ein; BACKWARD COMPATIBILITY: bei Aus/Fehlschlag bleibt die bisherige Joomla-Fehlerseite).
     * Joomla löst bei Fehlerseiten keine Plugin-Ereignisse aus. Deshalb wird – nur für 404 – der Ausnahme-Handler ergänzt:
     * Er startet einen Ausgabepuffer, ruft den ursprünglichen Joomla-Handler auf (der die Fehlerseite mit Kopf, Fuss und Modulen des Templates erzeugt)
     * und ersetzt beim Ausliefern nur den Inhaltsbereich durch die gestaltete 404-Seite (errorPageFilter). Jeder Fehler dabei → Original unverändert.
     */
    private function errorPageRegister(): void
    {
        if (!(int) $this->params->get('error_page', 1) || !class_exists(Lang::class)) return;
        $self = $this;
        $prev = null;
        $prev = set_exception_handler(static function (\Throwable $e) use (&$prev, $self): void {
            try {
                if ((int) $e->getCode() === 404 && !headers_sent() && $self->errorPageWanted()) {
                    if (ob_get_contents()) ob_end_clean(); // wie Joomla: bereits Ausgegebenes verwerfen, sonst bliebe es vor der Seite stehen
                    ob_start(static function (string $buf) use ($self) {
                        try {
                            $o = $self->errorPageFilter($buf);
                            return $o === '' ? false : $o;
                        } catch (\Throwable $x) {
                            return false;
                        }
                    });
                }
            } catch (\Throwable $x) {
                // optional – Standard-Fehlerseite bleibt
            }
            if (\is_callable($prev)) {
                $prev($e);
                return;
            }
            throw $e;
        });
    }

    /**
     * Seit 2.15.1: zweiter Weg – Joomla rendert Fehlerseiten teils über die Anwendung (Ereignisse laufen), dann ersetzen wir
     * den Inhalt direkt im Seitentext. Idempotent; bei jedem Zweifel bleibt die Joomla-Seite unverändert.
     */
    private function errorPageBody($app): void
    {
        $why = 'x';
        try {
            if (!(int) $this->params->get('error_page', 1) || !class_exists(Lang::class)) { $why = 'off'; return; }
            if (!$this->errorPageWanted()) { $why = 'notwanted'; return; }
            $is404 = http_response_code() === 404;
            if (!$is404) {
                $doc = $app->getDocument();
                $err = null;
                if ($doc instanceof \Joomla\CMS\Document\ErrorDocument) {
                    if (method_exists($doc, 'getError')) {
                        $err = $doc->getError();
                    } else { // Joomla 6: keine Zugriffsmethode – geschützte Eigenschaft lesen
                        $rp = new \ReflectionProperty($doc, 'error');
                        if (PHP_VERSION_ID < 80100) $rp->setAccessible(true); // PHP 8.5 COMPATIBILITY: ab PHP 8.1 wirkungslos, ab 8.5 veraltet
                        $err = $rp->getValue($doc);
                    }
                }
                $is404 = $err instanceof \Throwable && (int) $err->getCode() === 404;
            }
            if (!$is404) {
                $st = $app->getHeaders();
                foreach ((array) $st as $h) if (isset($h['name'], $h['value']) && strtolower((string) $h['name']) === 'status' && (int) $h['value'] === 404) $is404 = true;
            }
            if (!$is404) { $why = 'no404'; return; }
            $b = (string) $app->getBody();
            if ($b === '') { $why = 'empty'; return; }
            if (strpos($b, 'ts404-wrap') !== false) { $why = 'done'; return; }
            $o = $this->errorPageFilter($b);
            if ($o === '') { $why = 'filter'; return; }
            $app->setBody($o);
            $why = 'ok';
        } catch (\Throwable $e) {
            $why = 'exc ' . preg_replace('~[^A-Za-z0-9_ .:-]~', '', substr(basename(\get_class($e)) . ' ' . $e->getMessage(), 0, 90)) . ' L' . $e->getLine();
        } finally {
            if ((int) $this->params->get('diag_header', 0) && !headers_sent() && $why !== 'x' && $why !== 'off') header('X-Terminsuche-404: ' . $why . ($app->getBody() === '' ? '' : ''), false);
        }
    }

    private function errorPageWanted(): bool
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site')) return false;
        $in = $app->getInput();
        if ((string) $in->getCmd('format', 'html') !== 'html' || (string) $in->getCmd('tmpl', '') === 'component') return false;
        if ((string) $in->getCmd('option', '') === 'com_sppagebuilder' && (string) $in->getCmd('layout', '') === 'edit') return false;
        $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        return $m === 'GET' || $m === 'HEAD';
    }

    /** Ersetzt in der von Joomla erzeugten Fehlerseite nur den Inhaltsbereich; '' = nichts ändern. */
    private function errorPageFilter(string $html): string
    {
        if (strpos($html, 'ts404-wrap') !== false) return '';
        if (stripos($html, '<html') === false || strpos($html, 'class="site-grid"') === false || stripos($html, '<footer') === false) return '';
        $lang = Lang::current();
        if (!\in_array($lang, Lang::LANGS, true)) $lang = 'de';
        $t = self::ERR[$lang];
        $base = Uri::base(true);
        $h = static fn(string $x): string => htmlspecialchars($x, ENT_QUOTES, 'UTF-8');
        $u = static fn(string $k): string => $base . Lang::path($k, $lang);

        $block = '<div class="grid-child ts404-wrap"><div class="tsh ts404" role="region" aria-label="' . $h($t['title']) . '"><div class="tsh-in"><div class="tsh-txt">'
            . '<span class="tsh-kick">' . $h($t['kick']) . '</span><h1>' . $h($t['h1']) . '</h1><p class="tsh-zk">' . $h($t['p']) . '</p>'
            . '<div class="ts404-btns"><a class="ts404-btn ts404-btn-p" href="' . $h($u('home')) . '">' . $h($t['b'][0]) . '</a>'
            . '<a class="ts404-btn" href="' . $h($u('terminsuche')) . '">' . $h($t['b'][1]) . '</a>'
            . '<a class="ts404-btn" href="' . $h($u('umfragen')) . '">' . $h($t['b'][2]) . '</a></div>'
            . '<ul class="ts404-links" aria-label="' . $h($t['aria']) . '"><li><a href="' . $h($u('funktionen')) . '">' . $h($t['l'][0]) . '</a></li>'
            . '<li><a href="' . $h($u('anleitung')) . '">' . $h($t['l'][1]) . '</a></li><li><a href="' . $h($u('faq')) . '">' . $h($t['l'][2]) . '</a></li></ul>'
            . '</div><div class="tsh-stage ts404-stage" aria-hidden="true"><i class="tsh-ring"></i><i class="tsh-ring r2"></i><i class="tsh-ring r3"></i><i class="tsh-glow"></i>'
            . '<div class="ts404-num">404</div></div></div></div></div>';

        $n = 0;
        $out = preg_replace_callback('~(<div class="site-grid">).*?(</div>\s*)(?=<footer\b)~s', static fn(array $m): string => $m[1] . $block . $m[2], $html, 1, $n);
        if (!\is_string($out) || $n !== 1) return '';

        $out = preg_replace_callback('~<title>.*?</title>~is', static fn(): string => '<title>' . $h($t['title']) . '</title>' /* seit 2.15.18: einheitlich ohne Zusatz «– terminsuche.ch» (wie alle Seitentitel) */, $out, 1) ?? $out;

        $ver = static function (string $f): int { $m = @filemtime(JPATH_ROOT . $f); return $m ? (int) $m : 1; };
        $head = '<meta name="robots" content="noindex, nofollow">';
        if (strpos($out, 'com_terminsuche/css/common.css') === false) {
            $head .= '<link rel="stylesheet" href="' . $h($base . '/media/com_terminsuche/css/common.css?v=' . $ver('/media/com_terminsuche/css/common.css')) . '">';
        }
        if (strpos($out, 'com_terminsuche/css/ui.css') === false) { // seit 2.132.0: Design-System auch auf der Fehlerseite
            $head .= '<link rel="stylesheet" href="' . $h($base . '/media/com_terminsuche/css/ui.css?v=' . $ver('/media/com_terminsuche/css/ui.css')) . '">';
        }
        $out = preg_replace_callback('~</head>~i', static fn(): string => $head . '</head>', $out, 1) ?? $out;
        // Seit 2.15.17 (Paket 2.135.3): Die Fehlerseite bindet die Template-user.css ohne Versionsangabe ein. Browser lieferten deshalb
        // nach einer Änderung der user.css noch lange die alte Fassung aus dem Zwischenspeicher (Live-Audit 28.11.2026: «Anmelden» mit
        // altem Radius 12 px). Hier wird – nur auf der Fehlerseite – der Änderungszeitpunkt der Datei angehängt.
        // BACKWARD COMPATIBILITY: Adresse und Inhalt der Datei bleiben gleich; bereits vorhandene Abfrageparameter bleiben unberührt.
        $out = preg_replace_callback('~(\shref=")(' . preg_quote($base, '~') . '(/media/templates/site/[A-Za-z0-9_-]+/css/user\.css))(")~',
            static fn(array $m): string => $m[1] . $m[2] . '?v=' . $ver($m[3]) . $m[4], $out) ?? $out;
        if (strpos($out, 'com_terminsuche/js/common.js') === false) {
            $js = '<script src="' . $h($base . '/media/com_terminsuche/js/common.js?v=' . $ver('/media/com_terminsuche/js/common.js')) . '" defer></script>';
            $out = preg_replace_callback('~</body>~i', static fn(): string => $js . '</body>', $out, 1) ?? $out;
        }

        // Kopf/Fuss wie auf den übrigen Seiten (Logo, Sprachmenü, Fusszeile der Seitensprache, <html lang>)
        try {
            $out = $this->errorPageChrome($out, $lang);
        } catch (\Throwable $e) {
            // Kopf/Fuss bleiben wie von Joomla erzeugt
        }

        if (!headers_sent()) {
            header('Referrer-Policy: no-referrer');
            header('X-Content-Type-Options: nosniff');
            header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()');
        }
        return $out;
    }

    private function errorPageChrome(string $html, string $lang): string
    {
        if (isset(Lang::HTML[$lang])) {
            $html = preg_replace('~(<html\b[^>]*?\blang=")[^"]*(")~i', '${1}' . Lang::HTML[$lang] . '${2}', $html, 1) ?? $html;
        }
        if (strpos($html, 'class="brand-logo"') !== false || strpos($html, 'class="logo"') !== false) $html = $this->headerLogo($html);
        if (strpos($html, 'ts-fl ts-fl-') !== false) $html = $this->footerLanguage($html);
        if (Lang::multi()) $html = $this->multiLinks($html);
        $this->errorPage = true;
        try {
            $html = $this->languageMenu($html);
        } finally {
            $this->errorPage = false;
        }
        return $html;
    }

    /** Sprachmenü und sprachabhängige Links im Kopf der Website-Seiten (nicht in den Werkzeugen). */
    private function languageMenu(string $body): string
    {
        if (!class_exists(Lang::class) || !(int) $this->params->get('multilang', 1)) return $body;
        if (strpos($body, 'id="tsLang"') !== false || strpos($body, '</header>') === false) return $body;

        $base = Uri::base(true);
        $lang = Lang::current();
        $key  = Lang::key();
        $urls = [];
        foreach (Lang::LANGS as $l) {
            if ($this->errorPage) { // seit 2.15.0: Fehlerseite – jede Sprache führt auf ihre Startseite (der bisherige Pfad existiert ja nicht)
                $urls[$l] = Lang::multi() ? Lang::abs('', 'home', $l) : $base . Lang::path('home', $l, true);
                continue;
            }
            // seit 2.57.0: Landingpages haben je Sprache eine eigene Adresse (zuvor führte das Sprachmenü dort auf nicht vorhandene Adressen)
            if (Lang::multi()) { // seit 2.58.0: Adresse auf der Domain der Sprache (kein Präfix)
                $urls[$l] = $key !== null ? Lang::abs('', $key, $l)
                    : (Lang::landing() !== null ? Lang::absLanding('', Lang::landing(), $l) : Lang::origin($l) . (Lang::rest() === '/' ? '/' : Lang::rest()));
                continue;
            }
            $urls[$l] = $base . ($key !== null
                ? Lang::path($key, $l, true)
                : (Lang::landing() !== null
                    ? Lang::landingPath(Lang::landing(), $l, true)
                    : '/' . $l . (Lang::rest() === '/' ? '/' : Lang::rest())));
        }
        $menu = Lang::dropdown($lang, $urls, $base);

        $done = 0;
        $body = preg_replace_callback(
            '~<a class="ts-login" href="([^"]*)">([^<]*)</a>~',
            function (array $m) use ($lang, $base, $menu): string {
                $h = $m[1];
                if ($lang !== 'de' && $h !== '' && $h[0] === '/') {
                    $r = substr($h, \strlen($base));
                    $t = Lang::translatePath($r, $lang);
                    if ($t === $r && !Lang::multi()) $t = '/' . $lang . $r;
                    $h = $base . $t;
                }
                return '<a class="ts-login" href="' . htmlspecialchars($h, ENT_QUOTES, 'UTF-8') . '">'
                    . htmlspecialchars(Lang::site($lang, 'login'), ENT_QUOTES, 'UTF-8') . '</a>' . $menu;
            },
            $body, 1, $done
        ) ?? $body;
        if ($done === 0) $body = preg_replace('~</header>~', $menu . '</header>', $body, 1) ?? $body;

        if ($lang !== 'de') {
            $home = $base . Lang::path('home', $lang, true);
            $body = str_replace('class="brand-logo" href="' . ($base === '' ? '/' : $base . '/') . '"', 'class="brand-logo" href="' . $home . '"', $body);
        }
        return $body;
    }

    /**
     * seit 2.59.0: SVG-Logo je Sprache bzw. Domain im Seitenkopf. Option «logo_<sprache>» = Pfad einer SVG-Datei auf dieser Website
     * (z. B. images/logo-fr.svg). Leer, ungültig oder Datei fehlt → bisheriges Textlogo «termin|suche» (BACKWARD COMPATIBILITY).
     * Gilt für die Seitenköpfe (Template, Klasse «brand-logo») und die Werkzeugseiten (Klasse «logo»); nur Bild von der eigenen Domain (CSP «img-src \'self\'»).
     */
    private function headerLogo(string $body): string
    {
        $lang = class_exists(Lang::class) && \in_array(Lang::current(), Lang::LANGS, true) ? Lang::current() : 'de';
        $raw  = trim((string) $this->params->get('logo_' . $lang, ''));
        if ($raw === '') return $body;
        $raw  = (string) preg_replace('~[#?].*$~', '', $raw);   // Werte des Medienfelds («…svg#joomlaImage://…») tolerieren
        $raw  = ltrim($raw, '/');
        if (!preg_match('~^[A-Za-z0-9_\-./]{1,200}\.svg$~D', $raw) || strpos($raw, '..') !== false) return $body;
        $file = JPATH_ROOT . '/' . $raw;
        if (!is_file($file)) return $body;

        $h = (int) $this->params->get('logo_height', 36);
        if ($h < 16 || $h > 120) $h = 36;
        $dom = class_exists(Lang::class) && isset(Lang::DOMAINS[$lang]) ? ucfirst(Lang::DOMAINS[$lang]) : 'Terminsuche.ch';
        $img = '<img class="ts-logo-img" src="' . htmlspecialchars(Uri::root(true) . '/' . $raw, ENT_QUOTES, 'UTF-8') . '?v=' . (int) @filemtime($file)
            . '" alt="' . htmlspecialchars($dom, ENT_QUOTES, 'UTF-8') . '" height="' . $h . '" style="height:' . $h . 'px;width:auto;max-width:100%;display:block">';

        $n = 0;
        $out = preg_replace_callback(
            '~(<a class="(?:brand-logo|logo)"[^>]*>)(.*?)(</a>)~s',
            // seit 2.59.1: Logo im Seitenkopf senkrecht mittig (Template-Zeilenhöhe und oberer Rand verschoben es nach oben)
            fn(array $m): string => (strpos($m[1], 'brand-logo') !== false
                ? '<style>.container-header .grid-child:has(>.navbar-brand){align-items:center}.container-header .navbar-brand{line-height:0}</style>'
                : '') . $m[1] . $img . $m[3],
            $body, 1, $n
        );
        return ($out !== null && $n > 0) ? $out : $body;
    }

    /**
     * Anfrage auf eine Ansicht der Komponente umlenken. Gibt es einen passenden
     * Menüpunkt, wird er aktiv gesetzt, damit Adressen und Seitenparameter stimmen.
     */
    private function switchToView(string $view): void
    {
        $app   = $this->getApplication();
        $input = $app->getInput();

        $input->set('option', 'com_terminsuche');
        $input->set('view', $view);

        $menu = $app->getMenu();
        if (!$menu) return;

        foreach ($menu->getItems('component', 'com_terminsuche') ?: [] as $item) {
            if ((string) ($item->query['view'] ?? '') === $view) {
                $input->set('Itemid', (int) $item->id);
                $menu->setActive((int) $item->id);
                return;
            }
        }
    }

    /**
     * Seit 2.22.0: Der SP Page Builder legt im Seitenkopf ein kleines Skript ab, das per
     * JavaScript das Cookie «sppb_user_timezone» setzt (12 Stunden). Es dient nur dazu,
     * Datums-/Zeitangaben dynamischer Inhalte in der Zeitzone des Besuchers darzustellen.
     * Das widerspricht dem Versprechen «Keine Cookies». Dieses Skript wird deshalb aus der
     * Seite entfernt und ersetzt durch eine Zeile, die ein bereits vorhandenes Cookie löscht.
     * Die Seiten laufen ohne das Cookie unverändert (Serverzeitzone). Wer dynamische
     * Zeitangaben in der Besucher-Zeitzone braucht, schaltet die Option «sppb_timezone» ab.
     * Es werden weder Cookies gesetzt noch Daten gespeichert.
     */
    public function onAfterRender(): void
    {
        $this->afterRenderBody();
    }

    /**
     * Seit 2.15.6 – LEGACY NORMALIZATION (Seiteninhalt): Der Premium-Abschnitt der Startseiten («Jetzt kostenlos starten …») ist ein
     * Text-Block des Page Builders. Beim Bearbeiten im visuellen Editor (TinyMCE) gehen die umhüllenden <div>/<svg> der Karte
     * verloren; übrig bleiben Überschrift, Text, Liste.ts-account-facts und Knopfzeile.ts-account-actions ohne Karte.
     * Fehlt der Kartenrahmen, setzen wir ihn beim Ausliefern wieder ein (Karte mit Stern-Symbol, Tonwechsel orange).
     * Vorhandene Karten (mit ts-account-icon) bleiben unberührt; der Seiteninhalt in der Datenbank wird nie verändert.
     */
    private function premiumCard(string $body): string
    {
        $svg = '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"></path></svg>';
        $r = preg_replace_callback(
            '~(<div class="sppb-addon-content[^"]*">)(\s*<h3>(?:(?!</div>).)*?</div>)~s',
            static function (array $m) use ($svg): string {
                $in = $m[2];
                if (strpos($in, 'ts-account-facts') === false || strpos($in, 'ts-account-actions') === false) return $m[0];
                $inner = substr($in, 0, -6); // ohne das schliessende </div> des Text-Blocks
                if (stripos($inner, '<div') !== false || strpos($inner, 'ts-account-icon') !== false) return $m[0];
                return $m[1] . '<div class="ts-card ts-account ts-tone-2"><div class="ts-account-icon" aria-hidden="true">' . $svg . '</div><div>' . $inner . '</div></div></div>';
            },
            $body
        );
        return \is_string($r) ? $r : $body;
    }

    private function afterRenderBody(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site')) return;

        $this->errorPageBody($app); // seit 2.15.1

        // Seit 2.15.6: Premium-Karte der Startseiten (alle Sprachen) – Kartenrahmen wiederherstellen
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html') {
            $pc0 = (string) $app->getBody();
            if ($pc0 !== '' && strpos($pc0, 'ts-account-facts') !== false) {
                $pc1 = $this->premiumCard($pc0);
                if ($pc1 !== $pc0) $app->setBody($pc1);
            }
        }

        // Seit 2.5.0: Logo (Favicon) und Vorschaubild für geteilte Links (Open Graph)
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html' && (int) $this->params->get('brand_head', 1)
            && !((string) $app->getInput()->getCmd('option', '') === 'com_sppagebuilder' && (string) $app->getInput()->getCmd('layout', '') === 'edit')) {
            $h0 = (string) $app->getBody();
            if ($h0 !== '') {
                $h1 = $this->brandHead($h0);
                if ($h1 !== $h0) $app->setBody($h1);
            }
        }

        // Seit 2.59.4: Texte der Werkzeugseiten (Terminsuche, Umfrage) serverseitig einsetzen – sofort sichtbar, ohne JavaScript lesbar
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html' && (string) $app->getInput()->getCmd('option', '') === 'com_terminsuche'
            && class_exists(Prefill::class) && \in_array((string) $app->getInput()->getCmd('view', ''), ['termin', 'survey'], true)) {
            $pf0 = (string) $app->getBody();
            if ($pf0 !== '') {
                $pf1 = Prefill::apply($pf0, Prefill::dict((string) $app->getInput()->getCmd('view', ''), Lang::current(), JPATH_ROOT . '/media/com_terminsuche/i18n'));
                if ($pf1 !== $pf0) $app->setBody($pf1);
            }
        }

        // Seit 2.59.0: Kopfzeilen-Logo je Sprache/Domain (SVG), optional
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html'
            && !((string) $app->getInput()->getCmd('option', '') === 'com_sppagebuilder' && (string) $app->getInput()->getCmd('layout', '') === 'edit')) {
            $lg0 = (string) $app->getBody();
            if ($lg0 !== '' && (strpos($lg0, 'class="brand-logo"') !== false || strpos($lg0, 'class="logo"') !== false)) {
                $lg1 = $this->headerLogo($lg0);
                if ($lg1 !== $lg0) $app->setBody($lg1);
            }
        }

        // Seit 2.4.0: Emojis in Seitentexten (z. B. SP Page Builder) durch Umrissymbole ersetzen bzw. entfernen
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html'
            && !((string) $app->getInput()->getCmd('option', '') === 'com_sppagebuilder' && (string) $app->getInput()->getCmd('layout', '') === 'edit')) {
            $e0 = (string) $app->getBody();
            if ($e0 !== '') {
                $e1 = $this->emojiToIcons($e0);
                if ($e1 !== $e0) $app->setBody($e1);
            }
        }

        // Seit 2.51.0: Fusszeilen-Modul des Page Builders enthält alle Sprachen; nur die aktuelle bleibt stehen
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html') {
            $f0 = (string) $app->getBody();
            if ($f0 !== '' && strpos($f0, 'ts-fl ts-fl-') !== false) {
                $f1 = $this->footerLanguage($f0);
                $f1 = $this->footerLanding($f1); // seit 2.141.0
                if ($f1 !== $f0) $app->setBody($f1);
            }
        }

        // Seit 2.8.2: Generator-Angabe «Joomla!» aus dem Seitenkopf entfernen (kein Versions-/Systemhinweis)
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html') {
            $g0 = (string) $app->getBody();
            if ($g0 !== '' && stripos($g0, 'name="generator"') !== false) {
                $g1 = preg_replace('~[ \t]*<meta\s+name="generator"[^>]*>\s*~i', '', $g0);
                if (\is_string($g1) && $g1 !== $g0) $app->setBody($g1);
            }
        }

        // Seit 2.8.1: <html lang> passend zur gewählten Sprache (SP-Page-Builder-Seiten lieferten auf fr/it/en/ch «de-de»)
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html' && class_exists(Lang::class) && (int) $this->params->get('multilang', 1)
            && !((string) $app->getInput()->getCmd('option', '') === 'com_sppagebuilder' && (string) $app->getInput()->getCmd('layout', '') === 'edit')) {
            $cl = Lang::current();
            if (isset(Lang::HTML[$cl])) {
                $l0 = (string) $app->getBody();
                $l1 = $l0 === '' ? $l0 : preg_replace('~(<html\b[^>]*?\blang=")[^"]*(")~i', '${1}' . Lang::HTML[$cl] . '${2}', $l0, 1);
                if (\is_string($l1) && $l1 !== $l0) $app->setBody($l1);
            }
        }

        // Seit 2.57.0: strukturierte Daten (JSON-LD) und Landingpage-Kopfangaben für Suchmaschinen und KI-Dienste
        if ((string) $app->getInput()->getCmd('format', 'html') === 'html' && (string) $app->getInput()->getCmd('tmpl', '') !== 'component'
            && !((string) $app->getInput()->getCmd('option', '') === 'com_sppagebuilder' && (string) $app->getInput()->getCmd('layout', '') === 'edit')) {
            $j0 = (string) $app->getBody();
            if ($j0 !== '') {
                try {
                    $j1 = $this->structuredData($j0);
                    if ($j1 !== $j0) $app->setBody($j1);
                } catch (\Throwable $e) {
                    // optional – nie die Seite deswegen stören
                }
            }
        }

        // Seit 2.23.0: Sprachmenü im Seitenkopf (nur HTML-Seiten des Website-Templates)
        if ((string) $app->getInput()->getCmd('tmpl', '') !== 'component' && (string) $app->getInput()->getCmd('format', 'html') === 'html') {
            $b0 = (string) $app->getBody();
            if ($b0 !== '') {
                if (Lang::multi()) $b0 = $this->multiLinks($b0); // seit 2.58.0
                $b1 = $this->languageMenu($b0);
                if ($b1 !== $b0) $app->setBody($b1);
            }
        }

        if (!(int) $this->params->get('sppb_timezone', 1)) return;

        $body = (string) $app->getBody();
        if ($body === '' || strpos($body, 'sppb_user_timezone') === false) return;

        $clean = '<script>try{document.cookie="sppb_user_timezone=;path=/;max-age=0"}catch(e){}</script>';
        $out = preg_replace(
            '~<script\b[^>]*>(?:(?!</script>).)*?sppb_user_timezone(?:(?!</script>).)*?</script>~s',
            $clean,
            $body,
            -1,
            $count
        );

        // Nur ersetzen, wenn der Treffer eindeutig das SPPB-Skript war (fehlerhafte Regex-Ergebnisse ignorieren).
        if (\is_string($out) && $count > 0 && $count <= 2) {
            $app->setBody($out);
        }
    }

    /**
     * Seit 2.57.0: JSON-LD (schema.org) und Kopfangaben der Landingpages.
     * Nur öffentliche Seiten (Startseite, FAQ, Landingpages), nie Werkzeuge, Umfrage-Links oder schweizerdeutsche Seiten (noindex).
     * Inhalt stammt ausschliesslich aus der Seite selbst (Titel, Beschreibung, <details>-Fragen) und festen Angaben zum Dienst.
     * FAQPage wird aus den <details><summary>-Blöcken der Seite gelesen; fehlen sie, entfällt der Abschnitt.
     */
    private function structuredData(string $body): string
    {
        if (!class_exists(Lang::class) || !(int) $this->params->get('multilang', 1)) return $body;
        $lang = Lang::current();
        $key  = Lang::key();
        $lk   = Lang::landing();
        if ($lang === 'ch') return $body;
        $isHome = $key === 'home';
        $isFaq  = $key === 'faq';
        if (!$isHome && !$isFaq && $lk === null) return $body;
        $pos = stripos($body, '</head>');
        if ($pos === false || stripos($body, 'application/ld+json') !== false) return $body;
        $head = substr($body, 0, $pos);

        $root = rtrim(Uri::root(), '/');
        $e    = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $url  = $lk !== null ? Lang::absLanding($root, $lk, $lang, $lang !== 'de') : Lang::abs($root, (string) $key, $lang, $lang !== 'de');
        $tags = '';

        // Landingpages: canonical und hreflang (ihr Routing läuft über eigene Menüeinträge, nicht über Lang::SLUGS)
        if ($lk !== null) {
            if (stripos($head, 'rel="canonical"') === false) $tags .= '<link href="' . $e($url) . '" rel="canonical">' . "\n";
            if (stripos($head, 'hreflang=') === false) {
                $de = Lang::absLanding($root, $lk, 'de');
                foreach (['fr', 'it', 'en'] as $l) {
                    if (!isset(Lang::LANDING[$lk][$l])) continue; // seit 2.141.0: Sprache ohne eigene Seite
                    $tags .= '<link href="' . $e(Lang::absLanding($root, $lk, $l, true)) . '" rel="alternate" hreflang="' . $l . '">' . "\n";
                }
                foreach (['de', 'de-CH', 'x-default'] as $hl) $tags .= '<link href="' . $e($de) . '" rel="alternate" hreflang="' . $hl . '">' . "\n";
            }
        }

        $title = '';
        $desc  = '';
        if (preg_match('~<title>(.*?)</title>~is', $head, $m)) $title = trim(html_entity_decode(strip_tags($m[1]), ENT_QUOTES, 'UTF-8'));
        if (preg_match('~<meta\s+name="description"\s+content="([^"]*)"~i', $head, $m)) $desc = trim(html_entity_decode($m[1], ENT_QUOTES, 'UTF-8'));
        $inLang = ['de' => 'de-CH', 'fr' => 'fr-CH', 'it' => 'it-CH', 'en' => 'en'][$lang] ?? 'de-CH';
        $logo   = $root . '/media/com_terminsuche/images/icon-192.png';
        $site   = $root . '/';

        $features = [
            'de' => ['Terminumfragen', 'Freitext-Abstimmungen', 'Eintragungslisten', 'Fragebögen', 'Ende-zu-Ende-Verschlüsselung (Zero-Knowledge)', 'Ohne Registrierung', 'Excel-Export'],
            'fr' => ['Sondages de dates', 'Votes à texte libre', 'Listes d\'inscription', 'Questionnaires', 'Chiffrement de bout en bout (zero-knowledge)', 'Sans inscription', 'Export Excel'],
            'it' => ['Sondaggi sulle date', 'Votazioni a testo libero', 'Liste di iscrizione', 'Questionari', 'Crittografia end-to-end (zero-knowledge)', 'Senza registrazione', 'Esportazione Excel'],
            'en' => ['Date polls', 'Free-text votes', 'Sign-up lists', 'Questionnaires', 'End-to-end encryption (zero-knowledge)', 'No registration', 'Excel export'],
        ][$lang] ?? [];

        $graph = [];
        $org   = ['@type' => 'Organization', '@id' => $root . '/#organization', 'name' => 'terminsuche.ch', 'legalName' => 'FreiLine GmbH', 'url' => $site,
                  'logo' => $logo, 'areaServed' => 'CH',
                  // Seit 2.15.13: Kontaktformular statt Mailadresse (Adresse nur in Impressum/Datenschutzerklärung)
                  'contactPoint' => ['@type' => 'ContactPoint', 'contactType' => 'customer support', 'url' => Lang::abs($root, 'feedback', $lang, $lang !== 'de'), 'availableLanguage' => ['de', 'fr', 'it', 'en']]];
        $web   = ['@type' => 'WebSite', '@id' => $root . '/#website', 'url' => $site, 'name' => 'terminsuche.ch', 'inLanguage' => ['de-CH', 'fr-CH', 'it-CH', 'en'],
                  'publisher' => ['@id' => $root . '/#organization']];
        $app   = ['@type' => 'WebApplication', '@id' => $root . '/#app', 'name' => 'terminsuche.ch', 'url' => $site, 'applicationCategory' => 'BusinessApplication',
                  'operatingSystem' => 'Web', 'isAccessibleForFree' => true, 'inLanguage' => ['de-CH', 'fr-CH', 'it-CH', 'en'],
                  'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'CHF'], 'featureList' => $features,
                  'publisher' => ['@id' => $root . '/#organization'], 'countriesSupported' => 'CH'];
        if ($desc !== '' && $isHome) $app['description'] = $desc;
        // seit 2.58.0: Mehrdomain – die Sprachdomains gehören zum selben Dienst (sameAs bündelt sie zu einer Organisation)
        if (Lang::multi()) {
            $org['sameAs'] = array_values(array_map(static fn (string $h): string => 'https://' . $h . '/', array_filter(Lang::DOMAINS, static fn (string $h): bool => $h !== Lang::DOMAINS['ch'] && 'https://' . $h !== $root)));
        }

        if ($isHome) {
            $graph = [$org, $web, $app];
        }
        $page = ['@type' => 'WebPage', '@id' => $url . '#webpage', 'url' => $url, 'inLanguage' => $inLang, 'isPartOf' => ['@id' => $root . '/#website']];
        if ($title !== '') $page['name'] = $title;
        if ($desc !== '') $page['description'] = $desc;
        if ($lk !== null) {
            $page['about'] = ['@id' => $root . '/#app'];
            $graph = [$org, $web, $app, $page];
        } elseif ($isFaq) {
            $graph = [$org, $web, $page];
        }

        // FAQPage aus <details><summary>Frage</summary><p>Antwort</p></details>
        if (($isFaq || $lk !== null) && preg_match_all('~<details\b[^>]*>\s*<summary\b[^>]*>(.*?)</summary>(.*?)</details>~is', $body, $mm, PREG_SET_ORDER)) {
            $qs = [];
            foreach ($mm as $d) {
                $q = trim((string) preg_replace('~\s+~u', ' ', html_entity_decode(strip_tags($d[1]), ENT_QUOTES, 'UTF-8')));
                $a = trim((string) preg_replace('~\s+~u', ' ', html_entity_decode(strip_tags($d[2]), ENT_QUOTES, 'UTF-8')));
                if ($q === '' || $a === '') continue;
                $qs[] = ['@type' => 'Question', 'name' => $q, 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $a]];
                if (\count($qs) >= 60) break;
            }
            if ($qs) {
                $graph[] = ['@type' => 'FAQPage', '@id' => $url . '#faq', 'url' => $url, 'inLanguage' => $inLang, 'mainEntity' => $qs];
            }
        }

        if ($graph) {
            $json = json_encode(['@context' => 'https://schema.org', '@graph' => $graph], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
            if (\is_string($json)) $tags .= '<script type="application/ld+json">' . $json . '</script>' . "\n";
        }
        if ($tags === '') return $body;
        return $head . $tags . substr($body, $pos);
    }

    /**
     * Seit 2.5.0: Eigenes Logo als Browser-Symbol und Vorschaubild für geteilte Links.
     * Ersetzt die Standard-Symbole von Joomla und ergänzt Open-Graph-/Twitter-Angaben, sofern die Seite
     * keine eigenen hat. Reine Kopfzeilen-Angaben: keine Cookies, keine externen Quellen, keine
     * Umfrageinhalte (Titel und Beschreibung stammen von der Seite, nie aus verschlüsselten Daten).
     */
    private function brandHead(string $body): string
    {
        $pos = stripos($body, '</head>');
        if ($pos === false) return $body;
        $head = substr($body, 0, $pos);
        $rest = substr($body, $pos);

        // Sprache der Seite: Adresspräfix (/de /ch /fr /it /en), sonst <html lang>. Ein geteilter Link trägt den Präfix
        // der Sprache, in der er erstellt wurde – dadurch zeigt die Vorschau Bild und Text in derselben Sprache.
        $lang = 'de';
        if (class_exists(Lang::class) && \in_array(Lang::current(), Lang::LANGS, true)) {
            $lang = Lang::current();
        } elseif (preg_match('~<html[^>]*\blang="([a-zA-Z]{2})~i', $body, $m)) {
            $lang = strtolower($m[1]);
        }
        if (!\in_array($lang, ['de', 'ch', 'fr', 'it', 'en'], true)) $lang = 'de';
        $img  = 'og-' . $lang . '.png';
        $loc  = ['de' => 'de_CH', 'ch' => 'de_CH', 'fr' => 'fr_CH', 'it' => 'it_CH', 'en' => 'en_GB'][$lang];
        // Allgemeine Beschreibung je Sprache, falls die Seite keine eigene hat (nie Umfrageinhalte)
        $fallback = [
            'de' => 'Termine finden, abstimmen und Umfragen erstellen. Kostenlos, ohne Registrierung und Tracking, Ende-zu-Ende verschlüsselt. Server in der Schweiz.',
            'ch' => 'Termin finde, abstimme und Umfrage erstelle. Gratis, ohni Registrierig und Tracking, Ende-zu-Ende verschlüsslet. Server i de Schwiiz.',
            'fr' => 'Trouver des dates, voter et créer des sondages. Gratuit, sans inscription ni tracking, chiffré de bout en bout. Serveur en Suisse.',
            'it' => 'Trovare date, votare e creare sondaggi. Gratis, senza registrazione né tracking, cifrato end-to-end. Server in Svizzera.',
            'en' => 'Find dates, vote and run surveys. Free, no sign-up, no tracking, end-to-end encrypted. Server in Switzerland.',
        ][$lang];
        $base = rtrim(Uri::root(), '/') . '/media/com_terminsuche/images/';
        // Seit 2.15.19 – BACKWARD COMPATIBILITY: nur ein Cache-Parameter an den Bildadressen (Dateinamen unverändert). Browser und soziale Netze
        // laden Favicon und Vorschaubild dadurch nach einem Designwechsel neu. Bei neuen Bildern die Zahl erhöhen.
        $iv   = '?v=2138';
        $e    = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        // seit 2.141.0: ungültige twitter:site-Angabe entfernen (Handle mit Punkt, z. B. «@Terminsuche.ch» aus den Seiteneinstellungen).
        // Gültige Handles (Buchstaben, Ziffern, Unterstrich) bleiben unverändert.
        $head = preg_replace_callback('~[ \t]*<meta\b[^>]*\bname="twitter:site"[^>]*>\s*~i', static function (array $m): string {
            return preg_match('~\bcontent="@?[A-Za-z0-9_]{1,15}"~', $m[0]) ? $m[0] : '';
        }, $head) ?? $head;

        // Standard-Symbole von Joomla entfernen
        $head = preg_replace('~<link\b[^>]*(?:joomla-favicon|/favicon\.ico|rel="mask-icon")[^>]*>\s*~i', '', $head) ?? $head;

        $tags = '<link href="' . $e($base . 'favicon.svg' . $iv) . '" rel="icon" type="image/svg+xml">' . "\n"
            . '<link href="' . $e($base . 'favicon.ico' . $iv) . '" rel="alternate icon" sizes="48x48">' . "\n"
            . '<link href="' . $e($base . 'apple-touch-icon.png' . $iv) . '" rel="apple-touch-icon" sizes="180x180">' . "\n"
            . '<link href="' . $e($base . 'icon-192.png' . $iv) . '" rel="icon" type="image/png" sizes="192x192">' . "\n";

        if (stripos($head, 'property="og:image"') === false) {
            $title = '';
            $desc  = '';
            if (preg_match('~<title>(.*?)</title>~is', $head, $m)) $title = trim(html_entity_decode(strip_tags($m[1]), ENT_QUOTES, 'UTF-8'));
            if (preg_match('~<meta\s+name="description"\s+content="([^"]*)"~i', $head, $m)) $desc = trim(html_entity_decode($m[1], ENT_QUOTES, 'UTF-8'));
            // seit 2.141.0: og:title ohne Markenzusatz (og:site_name nennt die Marke bereits)
            $title = trim((string) preg_replace('~\s*\|\s*terminsuche\.ch$~iu', '', $title));
            if ($title === '') $title = 'terminsuche.ch';
            if ($desc === '') $desc = $fallback;
            $tags .= '<meta property="og:type" content="website">' . "\n"
                . '<meta property="og:site_name" content="terminsuche.ch">' . "\n"
                . '<meta property="og:locale" content="' . $e($loc) . '">' . "\n"
                . '<meta property="og:title" content="' . $e($title) . '">' . "\n"
                . ($desc !== '' ? '<meta property="og:description" content="' . $e($desc) . '">' . "\n" : '')
                . '<meta property="og:image" content="' . $e($base . $img . $iv) . '">' . "\n"
                . '<meta property="og:image:width" content="1200">' . "\n"
                . '<meta property="og:image:height" content="630">' . "\n"
                . '<meta property="og:image:alt" content="terminsuche.ch">' . "\n"
                . '<meta name="twitter:card" content="summary_large_image">' . "\n"
                . '<meta name="twitter:image" content="' . $e($base . $img . $iv) . '">' . "\n";
        }
        // Seit 2.50.3: Kanonische Adresse (zuerst nur Preisseiten, seit 2.8.3 alle bekannten Seiten). Joomla gab den über das Dokument gesetzten Link nicht aus (live geprüft).
        $pk = class_exists(Lang::class) ? Lang::key() : null;
        // Seit 2.8.3: für alle bekannten Seiten und Werkzeuge (Schlüssel aus Lang::SLUGS bzw. «home»), ohne Query-Parameter
        if ($pk !== null && ($pk === 'home' || isset(Lang::SLUGS[$pk])) && stripos($head, 'rel="canonical"') === false) {
            $tags .= '<link href="' . $e(Lang::abs(rtrim(Uri::root(), '/'), $pk, $lang, $lang !== 'de')) . '" rel="canonical">' . "\n";
        }
        return $head . $tags . $rest;
    }

    /**
     * Seit 2.4.0: Keine Emojis in der Oberfläche. Die Baustelle wird zum Umrissymbol (Kolben); Schloss, Stern,
     * Auge und Personen entfallen (die Seiten tragen daneben bereits ein eigenes Symbol). Nur reiner Text
     * zwischen Tags; Skripte, Stile und Attribute bleiben unberührt.
     */
    private function emojiToIcons(string $body): string
    {
        $set = '[\x{1F6A7}\x{1F512}\x{2B50}\x{1F441}\x{1F465}]';
        if (!preg_match('~' . $set . '~u', $body)) return $body;
        $svg = '<svg class="tsi-inline" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.2em"><path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7.5 15h9"/></svg>';
        $parts = preg_split('~(<script\b.*?</script>|<style\b.*?</style>|<textarea\b.*?</textarea>)~isu', $body, -1, PREG_SPLIT_DELIM_CAPTURE);
        if (!\is_array($parts)) return $body;
        foreach ($parts as $i => $chunk) {
            if ($i % 2 === 1) continue;
            $r = preg_replace_callback('~>([^<>]*)<~u', static function (array $m) use ($svg, $set): string {
                $t = $m[1];
                if (!preg_match('~' . $set . '~u', $t)) return $m[0];
                $t = preg_replace('~\x{1F6A7}\x{FE0F}?~u', $svg, $t) ?? $t;
                $t = preg_replace('~' . $set . '\x{FE0F}?[ \x{00A0}]?~u', '', $t) ?? $t;
                return '>' . $t . '<';
            }, $chunk);
            if (\is_string($r)) $parts[$i] = $r;
        }
        return implode('', $parts);
    }

    /**
     * Seit 2.1.0: Gemeinsame Effekte der Komponente (Hintergrundpunkte, Einblenden beim
     * Scrollen, Tipp-Feedback) auch auf den übrigen Seiten der Website laden, damit sich
     * alle Seiten gleich verhalten. Abschaltbar («fx_sitewide»). Reine Darstellung, keine
     * Cookies, keine externen Quellen. Die Oberflächen der Komponente laden die Effekte selbst.
     */
    public function onBeforeCompileHead(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site')) return;

        try {
            $d0 = $app->getDocument();
            if ($d0 && $d0->getType() === 'html') $this->languageHead($d0);
        } catch (\Throwable $e) {
            // Sprachangaben sind optional
        }

        if (!(int) $this->params->get('fx_sitewide', 1)) return;

        $input = $app->getInput();
        if ((string) $input->getCmd('option', '') !== 'com_terminsuche' && (string) $input->getCmd('tmpl', '') === 'component') return;

        try {
            $doc = $app->getDocument();
            if (!$doc || $doc->getType() !== 'html' || !ComponentHelper::isEnabled('com_terminsuche')) return;
            $wam = $doc->getWebAssetManager();
            $wam->getRegistry()->addExtensionRegistryFile('com_terminsuche');
            $wam->useStyle('com_terminsuche.common')->useScript('com_terminsuche.common');
            $wam->useStyle('com_terminsuche.ui'); // seit 2.132.0 (Plugin 2.x): Design-System auch auf den Website-Seiten
        } catch (\Throwable $e) {
            // Effekte sind optional – nie die Seite deswegen stören
        }
    }

    public function onBeforeRespond(): void
    {
        $app = $this->getApplication();
        if (!$app || !$app->isClient('site') || headers_sent()) return;

        $this->errorPageBody($app); // seit 2.15.1

        $seen = 0;
        foreach (headers_list() as $h) if (stripos($h, 'Set-Cookie:') === 0) $seen++;

        $option = (string) $app->getInput()->getCmd('option', '');

        $block = $this->params->get('mode', 'report') === 'block'
            && $app->getIdentity() && $app->getIdentity()->guest
            && !$this->isExcluded($option);

        $removed = 0;
        if ($block && $seen > 0) { header_remove('Set-Cookie'); $removed = $seen; }
        $app->setHeader('X-Terminsuche-Cookies', 'seen:' . $seen . ' removed:' . $removed, true);

        $this->stripBlockedInlineScripts($app, $option); // seit 2.15.7
        $this->securityHeaders($option);
        $this->siteHeaders($option);

        // Seit 2.14.1: Skript-Hashes für die strenge Inhaltsrichtlinie – hier (nach onAfterRender), weil die Grundrichtlinie
        // erst jetzt feststeht und der Seitentext endgültig ist.
        try {
            $this->strictScriptCsp($app);
        } catch (\Throwable $e) {
            // optional – nie die Seite deswegen stören (es bleibt bei der bisherigen Richtlinie)
        }
    }

    /**
     * Seit 2.15.7 – HARDENING (reine Aufräumarbeit, keine Funktionsänderung): Auf den Werkzeugseiten (Termin, Umfragen) gilt die Richtlinie
     * «script-src 'self'». Inline-Skripte des Templates bzw. des Page Builders (Farbmodus, Zeitzonen-Cookie-Löschung, htmlAddContent) und
     * Speculation-Rules werden dort vom Browser ohnehin blockiert und erzeugten nur Konsolenfehler. Sie werden hier vor der Auslieferung entfernt.
     * Nicht berührt: Skripte mit src, Datenblöcke (JSON, JSON-LD) und alle Seiten ausserhalb der Werkzeugseiten. Bei jedem Zweifel bleibt der Seitentext unverändert.
     * Greift nur, wenn auch securityHeaders() die strenge Richtlinie setzt (gleiche Bedingungen).
     */
    private function stripBlockedInlineScripts($app, string $option): void
    {
        try {
            if (!$this->params->get('security_headers', 1) || $option !== 'com_terminsuche') return;
            $view = (string) $app->getInput()->getCmd('view', '');
            if (!\in_array($view, ['termin', 'survey'], true)) return;
            if ((string) $app->getInput()->getCmd('format', 'html') !== 'html') return;
            $body = (string) $app->getBody();
            if ($body === '' || stripos($body, '<script') === false) return;

            $out = preg_replace_callback('~<script\b([^>]*)>(.*?)</script>~is', static function (array $m): string {
                if (preg_match('~\bsrc\s*=~i', $m[1])) return $m[0]; // externe Skripte: bleiben
                if (preg_match('~\btype\s*=\s*["\']?([^"\'\s>]+)~i', $m[1], $t)) {
                    $type = strtolower($t[1]);
                    if ($type === 'speculationrules') return '';
                    if (!\in_array($type, ['text/javascript', 'application/javascript', 'module', 'importmap'], true)) return $m[0]; // Datenblock (JSON usw.)
                    if ($type === 'importmap') return $m[0];
                }
                return trim($m[2]) === '' ? $m[0] : ''; // ausführbares Inline-Skript (wäre ohnehin blockiert)
            }, $body);

            if (\is_string($out) && $out !== '' && $out !== $body) $app->setBody($out);
        } catch (\Throwable $e) {
            // optional – Seitentext bleibt unverändert
        }
    }

    /** Sicherheits-Header nur für die eigenen Werkzeugseiten. */
    private function securityHeaders(string $option): void
    {
        if (!$this->params->get('security_headers', 1) || $option !== 'com_terminsuche') return;

        $app  = $this->getApplication();
        $view = (string) $app->getInput()->getCmd('view', '');
        if (!\in_array($view, ['termin', 'survey'], true)) return;

        $headers = [
            'Content-Security-Policy' => "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                . "font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; "
                . "base-uri 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
            'Referrer-Policy'         => 'no-referrer',
            'X-Content-Type-Options'  => 'nosniff',
            'X-Frame-Options'         => 'DENY',
            'Permissions-Policy'      => 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
            'Cross-Origin-Opener-Policy'   => 'same-origin',
            'Cross-Origin-Resource-Policy' => 'same-origin',
            'Cache-Control'           => 'no-store, no-cache, must-revalidate',
        ];

        foreach ($headers as $name => $value) $app->setHeader($name, $value, true);
    }

    /**
     * Seit 2.8.2: Sicherheits-Header für die übrigen Website-Seiten (SP Page Builder, Joomla-Seiten).
     * Die Werkzeugseiten (Termin, Umfragen) behalten ihre eigene, strengere Richtlinie (securityHeaders()).
     *  - Referrer-Policy «no-referrer» (wie in der Datenschutzerklärung beschrieben), Permissions-Policy.
     *  - Content-Security-Policy: Parameter «site_csp» = off | report (Report-Only, Standard) | enforce.
     *    Nur für Besucher ohne Anmeldung (Page-Builder-Editor und Administration bleiben unberührt).
     *    «unsafe-inline» bleibt für Skripte/Stile erlaubt, weil der Page Builder Inline-Code ausgibt;
     *    blockiert werden fremde Quellen, Plug-ins, base-Umbiegen und fremde Formularziele.
     */
    private function siteHeaders(string $option): void
    {
        if (!$this->params->get('security_headers', 1)) return;

        $app = $this->getApplication();
        $view = (string) $app->getInput()->getCmd('view', '');
        if ($option === 'com_terminsuche' && \in_array($view, ['termin', 'survey'], true)) return;
        if ((string) $app->getInput()->getCmd('format', 'html') !== 'html') return;
        try {
            $doc = $app->getDocument();
            // Seit 2.15.7 – HARDENING: auch die Joomla-Fehlerseite (ErrorDocument, z. B. gestaltete 404-Seite) erhält die Sicherheits-Header
            // (bisher fehlten sie dort, weil der Dokumenttyp «error» statt «html» lautet). Andere Seiten unverändert.
            if (!$doc || ($doc->getType() !== 'html' && !($doc instanceof \Joomla\CMS\Document\ErrorDocument))) return;
        } catch (\Throwable $e) {
            return;
        }

        $app->setHeader('Referrer-Policy', 'no-referrer', true);
        $app->setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()', true);

        $mode = (string) $this->params->get('site_csp', 'report');
        $id = $app->getIdentity();
        if ($mode === 'off' || !$id || !$id->guest) return;

        $csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            . "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self'; "
            . "object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'";
        $app->setHeader($mode === 'enforce' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', $csp, true);
        $this->siteCspBase = $csp; // 2.14.0: Grundlage für die strenge Variante ohne «unsafe-inline» bei Skripten (siehe strictScriptCsp())
        $this->siteCspMode = $mode;
    }

    /** Merker für strictScriptCsp() (Grundrichtlinie und Modus der Website-Seiten). */
    private string $siteCspBase = '';
    private string $siteCspMode = '';

    /**
     * Seit 2.14.0 (BACKWARD COMPATIBILITY: Standard «off» = Verhalten wie bisher).
     * Parameter «site_csp_strict» = off | report | enforce. Ersetzt «'unsafe-inline'» bei script-src durch SHA-256-Hashes der
     * tatsächlich ausgelieferten Inline-Skripte (Hash statt Nonce, damit Seiten-Caches nicht kollidieren).
     * Reine Datenblöcke (JSON, JSON-LD) werden nicht ausgeführt und brauchen keinen Hash. Stile bleiben «unsafe-inline».
     *  - report:  zusätzlich Content-Security-Policy-Report-Only mit der strengen Richtlinie (zum gefahrlosen Testen)
     *  - enforce: strenge Richtlinie ersetzt die bisherige (nur wenn site_csp = enforce, sonst als Report-Only)
     * Aufruf am Ende von onAfterRender, wenn der Seitentext feststeht.
     */
    private function strictScriptCsp(\Joomla\CMS\Application\CMSApplicationInterface $app): void
    {
        $strict = (string) $this->params->get('site_csp_strict', 'off');
        if ($strict === 'off' || $this->siteCspBase === '' || $this->siteCspMode === 'off') return;
        $body = (string) $app->getBody();
        if ($body === '') return;

        $hashes = [];
        if (preg_match_all('~<script\b([^>]*)>(.*?)</script>~is', $body, $m, PREG_SET_ORDER)) {
            foreach ($m as $x) {
                if (preg_match('~\bsrc\s*=~i', $x[1])) continue; // externe Skripte: durch 'self' gedeckt
                if (preg_match('~\btype\s*=\s*["\']?([^"\'\s>]+)~i', $x[1], $t)
                    && !\in_array(strtolower($t[1]), ['text/javascript', 'application/javascript', 'module', 'importmap'], true)) continue; // Datenblock
                // Seit 2.15.16: auch leere Skripte (SP Page Builder gibt «<script> </script>» aus) erhalten ihren Hash – sonst meldet der Browser
                // bei jedem Aufruf einen CSP-Verstoss. Ein leeres Skript freizugeben ist ohne Risiko.
                $hashes["'sha256-" . base64_encode(hash('sha256', $x[2], true)) . "'"] = true;
            }
        }
        $src = "script-src 'self'" . ($hashes ? ' ' . implode(' ', array_keys($hashes)) : '');
        $csp = str_replace("script-src 'self' 'unsafe-inline'", $src, $this->siteCspBase);
        if ($csp === $this->siteCspBase) return;

        $enforceMain = $this->siteCspMode === 'enforce';
        if ($strict === 'enforce' && $enforceMain) {
            $app->setHeader('Content-Security-Policy', $csp, true);
        } else {
            // zum Testen: bestehende Richtlinie bleibt, die strenge läuft daneben nur im Meldemodus
            $app->setHeader('Content-Security-Policy-Report-Only', $csp, true);
        }
    }

    /**
     * Seit 2.15.11 – COOKIE «nrid» (Convert Forms / Tassos Framework): Die Formular-Software setzt beim Absenden des
     * Feedback-Formulars serverseitig das Cookie «nrid» (zufällige Besucher-ID, ca. 2.8 Jahre). Das widerspricht dem Versprechen
     * «Keine Cookies». Die Antwort des Formulars (/component/convertforms?task=submit) beendet die Anfrage selbst, bevor
     * onBeforeRespond läuft – der Cookie-Wächter dort greift deshalb nicht. Darum wird ein Header-Rückruf von PHP registriert,
     * der unmittelbar vor dem Senden der Header läuft (egal, wie die Anfrage endet) und nur «nrid» entfernt.
     * BACKWARD COMPATIBILITY: Formular, Einträge und Mailbenachrichtigung funktionieren unverändert; nur die Besucher-ID
     * im Eintrag ist dann nicht mehr dauerhaft einem Browser zugeordnet. Schaltbar über den Parameter «block_nrid» (Standard: Ja).
     * Ein bereits vorhandenes Cookie «nrid» wird beim nächsten Besuch gelöscht.
     */
    private function nridGuardRegister(): void
    {
        try {
            if (!(int) $this->params->get('block_nrid', 1) || headers_sent()) return;
            header_register_callback(static function (): void {
                $keep = [];
                $hit = false;
                foreach (headers_list() as $h) {
                    if (stripos($h, 'Set-Cookie:') !== 0) continue;
                    if (preg_match('~^Set-Cookie:\s*nrid=~i', $h)) { $hit = true; continue; }
                    $keep[] = $h;
                }
                if ($hit) {
                    header_remove('Set-Cookie');
                    foreach ($keep as $h) header($h, false);
                }
                // vorhandenes Cookie beim Besucher löschen (nur wenn der Browser es mitsendet)
                // Mehrere Varianten (ohne Domain, Host, .Host), weil das Cookie je nach Konfiguration mit Domain gesetzt sein kann (seit 2.15.12)
                if (isset($_COOKIE['nrid'])) {
                    $del = 'Set-Cookie: nrid=; Expires=Thu, 01 Jan 1970 00:00:01 GMT; Max-Age=0; Path=/; SameSite=Lax';
                    header($del, false);
                    $host = strtolower((string) preg_replace('~:\d+$~', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
                    if ($host !== '' && preg_match('~^[a-z0-9.-]+$~', $host)) {
                        header($del . '; Domain=' . $host, false);
                        header($del . '; Domain=.' . $host, false);
                    }
                }
            });
        } catch (\Throwable $e) {
            // optional – nie die Seite deswegen stören
        }
    }

    private function isExcluded(string $option): bool
    {
        if ($option === '') return false;
        $list = preg_split('/[\s,]+/', (string) $this->params->get('exclude', 'com_users'), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return \in_array($option, $list, true);
    }
}
