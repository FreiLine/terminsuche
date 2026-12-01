<?php
/**
 * terminsuche – Ansicht «Premium» (Frontend, seit 2.20.0).
 *
 * Reine Informationsseite im Rahmen des Website-Templates. Sie enthält weder
 * das Verschlüsselungs-Skript noch Schlüssel; Umfragen und Links sind davon
 * nicht betroffen. Solange `premium_enabled` nicht gesetzt ist (oder keine
 * Bestelladresse hinterlegt ist), zeigen die Pläne den deaktivierten Button
 * «Demnächst verfügbar» (seit 2.52.0 ohne Hinweisbanner).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\View\Premium;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\AppConfig;
use FreiLine\Component\Terminsuche\Site\Service\Lang;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseConfig;
use FreiLine\Component\Terminsuche\Administrator\Core\Pricing;
use FreiLine\Component\Terminsuche\Site\Service\PremiumBillingTexts;
use FreiLine\Component\Terminsuche\Site\Service\PremiumOrderTexts;
use FreiLine\Component\Terminsuche\Site\Service\PremiumTexts;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\Uri\Uri;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;

class HtmlView extends BaseHtmlView
{
    /** Schlüssel der Texte (je _P_DE_ und _P_CH_) */
    public const KEYS = ['badge', 'h1', 'lede', 'planFree', 'planPro', 'planTeam', 'planOrg', 'tagFree', 'tagPro', 'tagTeam', 'tagOrg', 'featFree', 'featPro', 'featTeam', 'featOrg', 'priceFree', 'priceFrom', 'cur', 'perYear', 'perUserYear', 'teamFlat', 'priceNote', 'ctaFree', 'ctaSoon', 'ctaBuy', 'ctaContact', 'recommended', 'whyTitle', 'why1Title', 'why1Text', 'why2Title', 'why2Text', 'why3Title', 'why3Text', 'faqTitle', 'q1', 'a1', 'q2', 'a2', 'q3', 'a3', 'q4', 'a4', 'q5', 'a5', 'q6', 'a6', 'q7', 'a7', 'contactTitle', 'contactText', 'contactBtn', 'freeBtnNote', 'backTool'];

    /** Texte beider Sprachen: ['de' => [key => text], 'ch' => [...]] */
    public array $texts = ['de' => [], 'ch' => [], 'fr' => [], 'it' => [], 'en' => []];

    /** Sprache der Ausgabe (seit 2.23.0) */
    public string $current = 'de';

    /** Premium kann bestellt werden (Schalter gesetzt UND Bestelladresse vorhanden) */
    public bool $enabled = false;

    /** Bestellung per Rechnung möglich (Schalter gesetzt UND Rechnungsangaben vollständig), seit 2.24.0 */
    public bool $orderReady = false;

    /** Online-Zahlung über Payrexx aktiv (Monatsabo bestellbar, Button «Jetzt online bezahlen»), seit 2.60.0 */
    public bool $online = false;

    /** Texte Bestellformular / «Mein Abo» (aktuelle Sprache) und API-Adresse */
    public array $ot = [];
    public string $apiUrl = '';
    /** Seit 2.81.0: Konto-API (Lizenzschlüssel nach der Bestellung im Konto-Tresor ablegen) */
    public string $apiFormUrl = '';
    /** Seit 2.135.6: Adresse der AGB-Seite in der aktuellen Sprache (Häkchen im Bestellformular); de/ch = deutsche Seite, fr/it/en = Übersetzung, sonst deutsche Seite (siehe Lang::SLUGS 'agb') */
    public string $termsUrl = '';
    /** Seit 2.137.0: Konto-Pflicht bei der Bestellung (Option acc_required, Standard Ja; nur wenn bestellbar) */
    public bool $accReq = false;

    /** Preise (Text, damit «ab 290» möglich ist) */
    public array $prices = [];

    /** Adressen: checkout (mit {plan}), contact, termin */
    public array $urls = [];
    /** @var array<string,string> 2.39.0: Monatspreise (pro, team, flat) und Texte des Umschalters */
    public array $monthly = [];
    /** Seit 2.50.0: Vereinspreise (Jahr, −16.9 %) als Text */
    public array $club = [];
    /** Seit 2.50.1: Seite «Preise für Vereine» (/preise-vereine) */
    public bool $clubPage = false;
    public array $bt = [];

    public function display($tpl = null): void
    {
        $app    = Factory::getApplication();
        $p      = AppConfig::params();
        $doc    = $this->getDocument();
        $lang   = $app->getLanguage();
        $lang->load('com_terminsuche', JPATH_SITE, 'de-DE', true, true);

        foreach (['de', 'ch'] as $lg) {
            foreach (self::KEYS as $key) {
                $const = 'COM_TERMINSUCHE_P_' . strtoupper($lg) . '_' . strtoupper($key);
                $this->texts[$lg][$key] = $lang->hasKey($const) ? $lang->_($const) : '';
            }
        }
        // Seit 2.23.0: FR/IT/EN aus der mitgelieferten Textdatei; die Seite wird in der Sprache der Adresse ausgegeben
        foreach (['fr', 'it', 'en'] as $lg) $this->texts[$lg] = PremiumTexts::T[$lg] ?? [];
        $this->current = Lang::current();
        $this->clubPage = Factory::getApplication()->getInput()->getInt('club', 0) === 1;

        $opts = LicenseConfig::options($p, '');
        $this->orderReady = LicenseConfig::orderReady($opts);
        $this->online = $this->orderReady && ($opts['provider'] ?? 'invoice') === 'payrexx'; // seit 2.60.0
        $this->accReq = $this->orderReady && ($opts['accRequired'] ?? true) !== false; // seit 2.137.0
        $this->ot = PremiumOrderTexts::T[$this->current] ?? PremiumOrderTexts::T['de'];
        $this->apiUrl = rtrim(Uri::root(), '/') . '/index.php?option=com_terminsuche&task=api.license&format=raw';
        $this->apiFormUrl = rtrim(Uri::root(), '/') . '/index.php?option=com_terminsuche&task=api.form&format=raw';
        $this->termsUrl = Lang::abs(Uri::root(true), 'agb', $this->current); // seit 2.135.6

        $checkout = trim((string) $p->get('premium_checkout_url', ''));
        $this->enabled = ((int) $p->get('premium_enabled', 0) === 1) && ($checkout !== '' || $this->orderReady);

        // Seit 2.65.0: Team = 2 Konten inklusive (bis 10), Organisation = 10 Konten inklusive (unbegrenzt); je Grundpreis und Preis pro weiteres Konto.
        // BACKWARD COMPATIBILITY: die früheren Optionen «Preis pro Nutzer» (team) und «Pauschale» (flat) werden nicht mehr gelesen.
        $this->prices = [
            'pro'       => self::cleanPrice((string) $p->get('premium_price_pro', '29'), '29'),
            'team'      => self::cleanPrice((string) $p->get('premium_price_team_base', '59'), '59'),
            'teamExtra' => self::cleanPrice((string) $p->get('premium_price_team_extra', '29.50'), '29.50'),
            'org'       => self::cleanPrice((string) $p->get('premium_price_org_base', '299'), '299'),
            'orgExtra'  => self::cleanPrice((string) $p->get('premium_price_org_extra', '29.90'), '29.90'),
        ];

        // 2.39.0: Monatspreis = Jahrespreis ÷ 11, aufgerundet auf 5 Rappen (gleiche Regel wie Pricing::monthlyFromYearly)
        $this->monthly = [];
        foreach (['pro', 'team', 'teamExtra', 'org', 'orgExtra'] as $k) {
            $c = Pricing::cents($this->prices[$k]);
            $this->monthly[$k] = $c === null ? '' : Pricing::fmt(Pricing::monthlyFromYearly($c));
        }
        // 2.50.0: Vereinspreise (nur Jahresabo)
        $this->club = [];
        foreach (['pro', 'team', 'teamExtra', 'org', 'orgExtra'] as $k) {
            $c = Pricing::cents($this->prices[$k]);
            $this->club[$k] = $c === null ? '' : Pricing::fmt(Pricing::clubPrice($c));
        }
        $this->bt = PremiumBillingTexts::T[Lang::current()] ?? PremiumBillingTexts::T['de'];

        $links = AppConfig::links();
        $this->urls = [
            'checkout' => $checkout,
            'contact'  => trim((string) $p->get('premium_contact_url', '')),
            'termin'   => $links['termin'],
            'pricing'  => $links['premium'],
            'pricingClub' => $links['premiumClub'],
            // Seit 2.137.0: Adresse der Konto-Seite (Hinweis in «Mein Abo»; bisher fehlte der Eintrag, die Weiterleitung für Konten mit 2FA hatte deshalb kein Ziel)
            'account'  => (string) ($links['account'] ?? ''),
        ];

        $params = $app->getParams();
        $title  = trim((string) $params->get('page_title', ''));
        if ($title === '') {
            $title = Text::_('COM_TERMINSUCHE_VIEW_PREMIUM_TITLE');
            if ($title === 'COM_TERMINSUCHE_VIEW_PREMIUM_TITLE') $title = 'Premium'; // Sprachschlüssel (sys.ini) nicht geladen
        }
        // 2.50.1: Ohne eigenen Menüpunkt zeigte /preise den Titel der Startseite; jetzt eigener Titel je Sprache
        $act = $app->getMenu()->getActive();
        $ownMenu = $act && (string) ($act->query['view'] ?? '') === 'premium';
        if ($this->clubPage) $title = $this->bt['titleClub'] ?? $title;
        elseif (!$ownMenu || $this->current !== 'de') $title = $this->bt['titlePricing'] ?? $title;
        if ($this->current !== 'de') $doc->setLanguage(Lang::HTML[$this->current]);
        $doc->setTitle($title);
        $this->seo($doc, $title);

        $wam = $doc->getWebAssetManager();
        $wam->getRegistry()->addExtensionRegistryFile('com_terminsuche');
        $wam->useScript('com_terminsuche.theme'); // seit 2.85.3: gewählte Darstellung (Hell/Dunkel) früh anwenden
        $wam->useScript('com_terminsuche.withdraw'); // seit 2.136.0: 14-tägiges Widerrufsrecht («Mein Abo»), vor dem Seitenskript
        $wam->useScript('com_terminsuche.mailverify'); // seit 2.144.0: E-Mail-Adresse vor Kontoerstellung und Kauf bestätigen, vor dem Seitenskript
        $wam->useStyle('com_terminsuche.premium')->useScript('com_terminsuche.premium');
        $wam->useStyle('com_terminsuche.ui'); // seit 2.132.0: Design-System als letzte Stilebene
        $wam->useScript('com_terminsuche.team'); // seit 2.33.0

        // Farben aus den Komponenten-Optionen, auf den Seitenbereich beschränkt
        $vars = AppConfig::vars();
        if ($vars) {
            $css = '.tsu-premium{';
            foreach ($vars as $k => $v) $css .= $k . ':' . $v . ';';
            $doc->addStyleDeclaration($css . '}');
        }

        parent::display($tpl);
    }

    /**
     * Seit 2.50.2: Beschreibung, kanonische Adresse, Indexierung und strukturierte Daten (schema.org) für Suchseiten und KI-Systeme.
     * Die normale Preisseite (/preise) ist die Hauptseite; die Vereinsseite hat eine eigene kanonische Adresse.
     * Preise (Offer) stehen nur im Markup, wenn Premium bestellbar ist – sonst nur Seite und FAQ.
     */
    private function seo(\Joomla\CMS\Document\HtmlDocument $doc, string $title): void
    {
        $lang = $this->current;
        $key  = $this->clubPage ? 'preise-vereine' : 'preise';
        $root = rtrim(Uri::root(), '/');
        $url  = Lang::abs($root, $key, $lang, $lang !== 'de'); // 2.58.0: Mehrdomain = Domain der Sprache
        $desc = (string) ($this->bt[$this->clubPage ? 'metaDescClub' : 'metaDesc'] ?? '');
        if ($desc !== '') $doc->setDescription($desc);
        $doc->setMetaData('robots', 'index, follow, max-snippet:-1, max-image-preview:large');
        $doc->addHeadLink($url, 'canonical');

        $site = ['@type' => 'WebSite', 'name' => 'terminsuche.ch', 'url' => $root . '/'];
        $page = ['@type' => 'WebPage', 'name' => $title, 'description' => $desc, 'url' => $url, 'inLanguage' => Lang::HREFLANG[$lang], 'isPartOf' => $site];
        $graph = [$page];

        if ($this->enabled && !$this->clubPage) {
            $offers = [['@type' => 'Offer', 'name' => (string) ($this->texts[$lang]['planFree'] ?? 'Free'), 'price' => '0.00', 'priceCurrency' => 'CHF', 'url' => $url]];
            foreach (['pro' => 'planPro', 'team' => 'planTeam', 'org' => 'planOrg'] as $k => $tk) {
                $c = Pricing::cents($this->prices[$k]);
                if ($c === null) continue;
                $offers[] = ['@type' => 'Offer', 'name' => (string) ($this->texts[$lang][$tk] ?? ucfirst($k)), 'url' => $url, 'priceCurrency' => 'CHF',
                    'priceSpecification' => ['@type' => 'UnitPriceSpecification', 'price' => Pricing::fmt($c), 'priceCurrency' => 'CHF', 'unitCode' => 'ANN', 'billingDuration' => 1, 'billingIncrement' => 1, 'referenceQuantity' => ['@type' => 'QuantitativeValue', 'value' => 1, 'unitCode' => 'ANN']]];
            }
            $graph[] = ['@type' => 'SoftwareApplication', 'name' => 'terminsuche.ch', 'applicationCategory' => 'BusinessApplication', 'operatingSystem' => 'Web', 'url' => $root . '/', 'offers' => $offers];
        }

        $faq = [];
        for ($i = 1; $i <= 7; $i++) {
            $q = trim((string) ($this->texts[$lang]['q' . $i] ?? '')); $a = trim((string) ($this->texts[$lang]['a' . $i] ?? ''));
            if ($q !== '' && $a !== '') $faq[] = ['@type' => 'Question', 'name' => $q, 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $a]];
        }
        if ($faq) $graph[] = ['@type' => 'FAQPage', 'mainEntity' => $faq];

        $json = json_encode(['@context' => 'https://schema.org', '@graph' => $graph], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
        if ($json !== false) $doc->addScriptDeclaration($json, 'application/ld+json');
    }

    /** Nur harmlose Preis-Zeichen zulassen (Ziffern, Leerzeichen, Punkt, Komma, Apostroph, «ab»). */
    private static function cleanPrice(string $v, string $fallback): string
    {
        $v = trim($v);
        return preg_match("/\\A[0-9][0-9 .,']{0,11}\\z/D", $v) === 1 ? $v : $fallback;
    }
}
