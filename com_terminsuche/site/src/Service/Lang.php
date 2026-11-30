<?php
/**
 * terminsuche – Sprachschicht (seit 2.23.0): Deutsch, Schweizerdeutsch, Französisch, Italienisch, Englisch.
 *
 * Sprache steckt im ersten Pfadsegment: /de /ch /fr /it /en. Ohne Zusatz gilt immer Deutsch.
 * BACKWARD COMPATIBILITY: Alle bisherigen Adressen (/?p=<ID>#<Schlüssel>, /u/<ID>#…, /terminsuche,
 * /umfragen, /funktionen …) bleiben unverändert gültig und zeigen Deutsch. Mit Präfix funktionieren
 * dieselben Adressen ebenfalls (/fr/?p=<ID>#<Schlüssel>, /fr/u/<ID> …). Der Präfix wird vom Systemplugin
 * früh abgetrennt (kein Joomla-Sprachfilter, keine Cookies, keine Sprachpakete).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

final class Lang
{
    public const LANGS = ['de', 'ch', 'fr', 'it', 'en'];
    public const HTML  = ['de' => 'de', 'ch' => 'de-CH', 'fr' => 'fr-CH', 'it' => 'it-CH', 'en' => 'en'];
    public const HREFLANG = ['de' => 'de', 'ch' => 'de-CH', 'fr' => 'fr', 'it' => 'it', 'en' => 'en'];
    /** Kürzel im Menü und Eigenbezeichnung */
    public const CODE  = ['de' => 'DE', 'ch' => 'CH-DE', 'fr' => 'FR', 'it' => 'IT', 'en' => 'EN'];
    public const NAME  = ['de' => 'Deutsch', 'ch' => 'Schwiizerdütsch', 'fr' => 'Français', 'it' => 'Italiano', 'en' => 'English'];

    /**
     * seit 2.57.0 – Landingpages des Page Builders mit eigenem Menüeintrag je Sprache (Doodle-/Nuudel-Alternative, SPPB-Seiten 67–71).
     * Bewusst NICHT in SLUGS: Das Routing bleibt unverändert (jede Sprache hat ihren eigenen Menüeintrag mit der Adresse unten);
     * die Tabelle dient nur Kopfangaben (canonical, hreflang, noindex für ch), Sitemap, Sprachmenü und strukturierten Daten.
     */
    public const LANDING = [
        'doodle' => ['de' => 'doodle-alternative', 'ch' => 'doodle-alternative-schwiiz', 'fr' => 'alternative-a-doodle-suisse', 'it' => 'alternativa-a-doodle-svizzera', 'en' => 'free-doodle-alternative'],
        // seit 2.141.0: Anlass-Seiten (SEO). Vorerst nur Deutsch. Fehlende Sprachen erscheinen weder in Sitemap noch in hreflang;
        // das Sprachmenü führt dort auf die Startseite der Sprache (landingPath). Übersetzung = Adressteil hier ergänzen.
        'verein'         => ['de' => 'verein-sitzung-gv'],
        'klassentreffen' => ['de' => 'klassentreffen-planen'],
        'helfer'         => ['de' => 'helferliste'],
    ];

    /**
     * seit 2.141.0: Titel und Beschreibung der Anlass-Seiten je Sprache (setzt das Plugin, damit die Angaben versioniert sind).
     * Seiten ohne Eintrag (Doodle) behalten Titel und Beschreibung aus ihrem Menüeintrag. BACKWARD COMPATIBILITY: rein additiv.
     */
    public const LANDING_SEO = [
        'verein' => ['de' => ['Termin für Vereinssitzung und GV finden | terminsuche.ch',
            'Sitzungstermin für Vorstand oder GV finden, Anmeldungen sammeln, Helfende einteilen. Kostenlos, ohne Konto, verschlüsselt auf Schweizer Server.']],
        'klassentreffen' => ['de' => ['Klassentreffen planen: Termin finden | terminsuche.ch',
            'Klassentreffen, Geburtstag oder Familienfest planen: Datum finden, Ort abstimmen, Zusagen und Mitbringliste sammeln. Kostenlos und ohne Konto.']],
        'helfer' => ['de' => ['Helferliste und Schichtplan online | terminsuche.ch',
            'Helferliste online erstellen: Schichten anlegen, Plätze begrenzen, Helfende tragen sich selbst ein. Für Vereinsfest, Turnier und Kuchenbuffet. Kostenlos.']],
    ];

    /**
     * seit 2.141.0: Zusätzliche Linkzeile der Fusszeile (Seiten des Page Builders): Schlüssel aus LANDING → Linktext je Sprache.
     * Eine Sprache ohne eigene Seite verlinkt bei ch die deutsche Seite, bei fr/it/en entfällt der Link.
     */
    public const FOOTER_LANDING = [
        'verein'         => ['de' => 'Vereinssitzung und GV', 'ch' => 'Vereinssitzung und GV'],
        'klassentreffen' => ['de' => 'Klassentreffen', 'ch' => 'Klassentreffen'],
        'helfer'         => ['de' => 'Helferliste', 'ch' => 'Helferliste'],
        'doodle'         => ['de' => 'Doodle-Alternative', 'ch' => 'Doodle-Alternative', 'fr' => 'Alternative à Doodle', 'it' => 'Alternativa a Doodle', 'en' => 'Doodle alternative'],
    ];

    /**
     * seit 2.58.0 – eigene Domain je Sprache (nur aktiv, wenn das Plugin «Mehrere Domains» eingeschaltet ist UND die Anfrage
     * an einer dieser Domains ankommt; auf Testservern und unter anderen Hostnamen bleibt alles beim bisherigen Präfix-Modell).
     * Die Domain ist dann die Sprache: Adressen tragen keinen Präfix (/sondages statt /fr/sondages).
     */
    public const DOMAINS = ['de' => 'terminsuche.ch', 'ch' => 'terminsuechi.ch', 'fr' => 'trouvedate.ch', 'it' => 'trovadata.ch', 'en' => 'finddate.ch'];

    /** Seiten (SP Page Builder) und Werkzeuge: Schlüssel → Adressteil je Sprache (de und ch gleich). */
    public const SLUGS = [
        // seit 2.52.0: übersetzte Adressen (zuvor überall «terminsuche»); die alten Adressen leiten das Plugin per 301 um
        'terminsuche'         => ['de' => 'terminsuche', 'fr' => 'trouver-une-date', 'it' => 'trova-una-data', 'en' => 'find-a-date'],
        'premium-funktionen'  => ['de' => 'premium-funktionen', 'fr' => 'fonctions-premium', 'it' => 'funzioni-premium', 'en' => 'premium-features'], // seit 2.52.0
        'umfragen'            => ['de' => 'umfragen', 'fr' => 'sondages', 'it' => 'sondaggi', 'en' => 'surveys'],
        'funktionen'          => ['de' => 'funktionen', 'fr' => 'fonctionnalites', 'it' => 'funzioni', 'en' => 'features'],
        'terminumfrage'       => ['de' => 'terminumfrage', 'fr' => 'sondage-de-dates', 'it' => 'sondaggio-date', 'en' => 'date-poll'],
        'freitext-abstimmung' => ['de' => 'freitext-abstimmung', 'fr' => 'vote-texte-libre', 'it' => 'votazione-testo-libero', 'en' => 'free-text-vote'],
        'eintragungslisten'   => ['de' => 'eintragungslisten', 'fr' => 'listes-d-inscription', 'it' => 'liste-di-iscrizione', 'en' => 'sign-up-lists'],
        'sicherheit'          => ['de' => 'sicherheit', 'fr' => 'securite', 'it' => 'sicurezza', 'en' => 'security'],
        'konto-hilfe'         => ['de' => 'konto-hilfe', 'fr' => 'aide-compte', 'it' => 'aiuto-account', 'en' => 'account-help'],
        'anleitung'           => ['de' => 'anleitung', 'fr' => 'guide', 'it' => 'guida', 'en' => 'guide'],
        'faq'                 => ['de' => 'faq', 'fr' => 'faq', 'it' => 'faq', 'en' => 'faq'],
        'feedback'            => ['de' => 'feedback', 'fr' => 'avis', 'it' => 'feedback', 'en' => 'feedback'],
        'fragebogen'          => ['de' => 'fragebogen', 'fr' => 'questionnaire', 'it' => 'questionario', 'en' => 'questionnaire'],
        'preise'              => ['de' => 'preise', 'fr' => 'tarifs', 'it' => 'prezzi', 'en' => 'pricing'], // seit 2.50.0: Seite «Pläne und Preise» (Ansicht premium)
        'preise-vereine'      => ['de' => 'preise-vereine', 'fr' => 'tarifs-associations', 'it' => 'prezzi-associazioni', 'en' => 'pricing-clubs'], // seit 2.50.1
        'impressum'           => ['de' => 'impressum', 'fr' => 'mentions-legales', 'it' => 'note-legali', 'en' => 'legal-notice'],
        'datenschutz'         => ['de' => 'datenschutz', 'fr' => 'protection-des-donnees', 'it' => 'protezione-dei-dati', 'en' => 'privacy'],
        // seit 2.135.5: AGB mit Übersetzung je Sprache (SPPB-Seiten «AGB [fr|it|en]»; ch zeigt die deutsche Seite). BACKWARD COMPATIBILITY: /agb leitet auf den anderen Domains per 301 weiter.
        'agb'                 => ['de' => 'agb', 'fr' => 'conditions-generales', 'it' => 'condizioni-generali', 'en' => 'terms'],
    ];

    /** Seiten des SP Page Builder (Schlüssel → Titel der deutschen Seite; Varianten heissen «<Titel> [fr]»). */
    public const PAGES = [
        'home' => 'Umfragen Startseite', 'funktionen' => 'Funktionen', 'terminumfrage' => 'Terminumfrage',
        'freitext-abstimmung' => 'Freitext-Abstimmung', 'eintragungslisten' => 'Eintragungslisten',
        'sicherheit' => 'Sicherheit', 'konto-hilfe' => 'Konto-Hilfe', 'anleitung' => 'Anleitung', 'faq' => 'FAQ',
        'feedback' => 'Feedback', 'fragebogen' => 'Fragebogen', 'impressum' => 'Impressum', 'datenschutz' => 'Datenschutz',
        'agb' => 'AGB', // seit 2.135.5
    ];

    public const SITE = ['de'=>['login'=>'Anmelden','langMenu'=>'Sprache','langMenuLabel'=>'Sprache wählen','titleTermin'=>'Terminsuche','titleSurvey'=>'Umfragen','titleAccount'=>'Konto','titlePremium'=>'Premium','brandAria'=>'Zur Startseite'],'ch'=>['login'=>'Aamälde','langMenu'=>'Sprach','langMenuLabel'=>'Sprach uswähle','titleTermin'=>'Terminsuche','titleSurvey'=>'Umfrage','titleAccount'=>'Konto','titlePremium'=>'Premium','brandAria'=>'Zur Startsiite'],'fr'=>['login'=>'Se connecter','langMenu'=>'Langue','langMenuLabel'=>'Choisir la langue','titleTermin'=>'Créer un sondage de dates','titleSurvey'=>'Créer un sondage ou un questionnaire','titleAccount'=>'Mon compte','titlePremium'=>'Premium','brandAria'=>'Page d\'accueil'],'it'=>['login'=>'Accedi','langMenu'=>'Lingua','langMenuLabel'=>'Scegli la lingua','titleTermin'=>'Creare un sondaggio sulle date','titleSurvey'=>'Creare sondaggi e questionari','titleAccount'=>'Il mio account','titlePremium'=>'Premium','brandAria'=>'Alla pagina iniziale'],'en'=>['login'=>'Log in','langMenu'=>'Language','langMenuLabel'=>'Choose language','titleTermin'=>'Create a date poll','titleSurvey'=>'Create surveys and questionnaires','titleAccount'=>'My account','titlePremium'=>'Premium','brandAria'=>'To the home page']];
    public const TITLES = ['de'=>['home'=>'Terminsuche & Umfragen','funktionen'=>'Funktionen','terminumfrage'=>'Terminumfrage','freitext-abstimmung'=>'Freitext-Abstimmung','eintragungslisten'=>'Eintragungslisten','sicherheit'=>'Sicherheit','konto-hilfe'=>'Konto-Hilfe','anleitung'=>'Anleitung','faq'=>'FAQ','feedback'=>'Feedback','fragebogen'=>'Fragebogen','impressum'=>'Impressum','datenschutz'=>'Datenschutz','agb'=>'AGB'],'ch'=>['home'=>'Terminsuechi & Umfrage','funktionen'=>'Funktione','terminumfrage'=>'Terminumfrag','freitext-abstimmung'=>'Freitext-Abstimmig','eintragungslisten'=>'Iitragigslischte','sicherheit'=>'Sicherheit','konto-hilfe'=>'Konto-Hilf','anleitung'=>'Aaleitig','faq'=>'FAQ','feedback'=>'Feedback','fragebogen'=>'Fragebogä','impressum'=>'Impressum','datenschutz'=>'Datenschutz','agb'=>'AGB'],'fr'=>['home'=>'Sondage de dates gratuit et chiffré','funktionen'=>'Fonctionnalités en un coup d\'œil','terminumfrage'=>'Sondage de dates avec horaires','freitext-abstimmung'=>'Vote à texte libre, sans compte','eintragungslisten'=>'Créer une liste d\'inscription','sicherheit'=>'Sécurité et chiffrement','konto-hilfe'=>'Compte facultatif','anleitung'=>'Guide : créer, partager, analyser','faq'=>'Questions fréquentes (FAQ)','feedback'=>'Retour et contact','fragebogen'=>'Questionnaire avec analyse','impressum'=>'Mentions légales','datenschutz'=>'Protection des données','agb'=>'Conditions générales'],'it'=>['home'=>'Sondaggio date gratuito e cifrato','funktionen'=>'Funzioni in sintesi','terminumfrage'=>'Sondaggio date con orari','freitext-abstimmung'=>'Votazione a testo libero, senza account','eintragungslisten'=>'Creare una lista di iscrizione','sicherheit'=>'Sicurezza e cifratura','konto-hilfe'=>'Account facoltativo','anleitung'=>'Guida: creare, condividere, analizzare','faq'=>'Domande frequenti (FAQ)','feedback'=>'Feedback e contatto','fragebogen'=>'Questionario con analisi','impressum'=>'Note legali','datenschutz'=>'Protezione dei dati','agb'=>'Condizioni generali'],'en'=>['home'=>'Free encrypted scheduling polls','funktionen'=>'Features at a glance','terminumfrage'=>'Date poll with times','freitext-abstimmung'=>'Free-text voting poll, no account','eintragungslisten'=>'Create a sign-up list','sicherheit'=>'Security and encryption','konto-hilfe'=>'Optional account','anleitung'=>'Guide: create, share, analyse','faq'=>'Frequently asked questions (FAQ)','feedback'=>'Feedback and contact','fragebogen'=>'Questionnaire with analysis','impressum'=>'Legal notice','datenschutz'=>'Privacy','agb'=>'Terms and conditions']];

    private static string $current = 'de';
    /** Schlüssel der aktuellen Seite (z. B. «funktionen», «terminsuche») oder null */
    private static ?string $key = null;
    /** Seite wurde mit Sprachpräfix aufgerufen */
    private static bool $prefixed = false;
    /** Pfad hinter dem Präfix (ohne Basis), z. B. «/component/terminsuche/premium» */
    private static string $rest = '/';
    /** seit 2.57.0: Schlüssel der Landingpage (LANDING) der aktuellen Anfrage oder null */
    private static ?string $landing = null;
    /** seit 2.58.0: Mehrdomain-Modus aktiv (Plugin-Option + bekannter Hostname) */
    private static bool $multi = false;

    public static function valid(string $l): bool { return \in_array($l, self::LANGS, true); }

    public static function current(): string { return self::$current; }
    public static function key(): ?string { return self::$key; }
    public static function prefixed(): bool { return self::$prefixed; }
    public static function rest(): string { return self::$rest; }

    public static function set(string $lang, ?string $key = null, bool $prefixed = false, string $rest = '/'): void
    {
        self::$current  = self::valid($lang) ? $lang : 'de';
        self::$key      = $key;
        self::$prefixed = $prefixed;
        self::$rest     = $rest;
        self::$landing  = null;
    }

    public static function multi(): bool { return self::$multi; }
    public static function setMulti(bool $on): void { self::$multi = $on; }

    /** seit 2.58.0: Sprache zu einem Hostnamen (ohne «www.»), null = keine unserer Domains. */
    public static function langOfHost(string $host): ?string
    {
        $host = strtolower(trim($host));
        if (strpos($host, 'www.') === 0) $host = substr($host, 4);
        $host = preg_replace('~:\d+$~', '', $host) ?? $host;
        $l = array_search($host, self::DOMAINS, true);
        return $l === false ? null : (string) $l;
    }

    /**
     * seit 2.142.0: true, wenn der Hostname eine unserer Live-Domains ist (Lang::DOMAINS, auch mit «www.»).
     * Testserver (z. B. tsetved.terminsuche.ch) und Entwicklungsadressen liefern false. Die Werkzeugseiten zeigen
     * den Beta-Hinweis nur dort, wo diese Funktion false liefert.
     * BACKWARD COMPATIBILITY: reine Hilfsfunktion, ändert keine bestehende Funktion.
     */
    public static function isLiveHost(string $host): bool
    {
        return self::langOfHost($host) !== null;
    }

    /** seit 2.58.0: Ursprung (https://domain) einer Sprache. */
    public static function origin(string $lang): string
    {
        return 'https://' . (self::DOMAINS[$lang] ?? self::DOMAINS['de']);
    }

    /**
     * seit 2.58.0: Absolute Adresse einer Seite in einer Sprache. Mehrdomain: Domain der Sprache, kein Präfix;
     * sonst bisheriges Modell ($root = Ursprung der Website, Präfix wie path()).
     */
    public static function abs(string $root, ?string $key, string $lang, bool $explicit = false): string
    {
        return self::$multi ? self::origin($lang) . self::path($key, $lang) : rtrim($root, '/') . self::path($key, $lang, $explicit);
    }

    /** seit 2.58.0: wie abs() für Landingpages. */
    public static function absLanding(string $root, string $k, string $lang, bool $explicit = false): string
    {
        return self::$multi ? self::origin($lang) . self::landingPath($k, $lang) : rtrim($root, '/') . self::landingPath($k, $lang, $explicit);
    }

    public static function landing(): ?string { return self::$landing; }
    public static function setLanding(?string $k): void { self::$landing = $k; }

    /** Schlüssel der Landingpage zur Adresse (genau die Adresse der jeweiligen Sprache), sonst null. */
    public static function landingKey(string $lang, string $slug): ?string
    {
        $slug = strtolower($slug);
        foreach (self::LANDING as $k => $v) {
            if (isset($v[$lang]) && $v[$lang] === $slug) return $k;
        }
        return null;
    }

    /** Pfad (mit führendem «/») einer Landingpage; Deutsch ohne Präfix, ausser $explicit. */
    public static function landingPath(string $k, string $lang, bool $explicit = false): string
    {
        // seit 2.141.0: Sprache ohne eigene Seite → Startseite dieser Sprache (zuvor eine nicht vorhandene Adresse mit deutschem Adressteil).
        // BACKWARD COMPATIBILITY: die Doodle-Seite hat alle Sprachen, ihr Ergebnis bleibt unverändert.
        if (!isset(self::LANDING[$k][$lang])) return self::path('home', $lang, $explicit);
        $slug = self::LANDING[$k][$lang];
        return ((self::$multi || ($lang === 'de' && !$explicit)) ? '' : '/' . $lang) . '/' . $slug;
    }

    /** seit 2.141.0: Sprachen, in denen die Landingpage existiert (Reihenfolge wie LANGS). */
    public static function landingLangs(string $k): array
    {
        return array_values(array_filter(self::LANGS, static fn (string $l): bool => isset(self::LANDING[$k][$l])));
    }

    /** seit 2.141.0: Titel und Beschreibung einer Landingpage oder null. */
    public static function landingSeo(string $k, string $lang): ?array
    {
        return self::LANDING_SEO[$k][$lang] ?? null;
    }

    /** Adressteil für Schlüssel und Sprache (de und ch teilen die deutschen Adressen). */
    public static function slug(string $key, string $lang): string
    {
        $s = self::SLUGS[$key] ?? null;
        if (!$s) return $key;
        return $s[$lang === 'ch' ? 'de' : $lang] ?? $s['de'];
    }

    /** Schlüssel zu einem Adressteil in irgendeiner Sprache (null = unbekannt). */
    public static function keyFromSlug(string $slug): ?string
    {
        $slug = strtolower($slug);
        foreach (self::SLUGS as $key => $variants) {
            if (\in_array($slug, $variants, true)) return $key;
        }
        return null;
    }

    /**
     * Pfad (ohne Basisverzeichnis, mit führendem «/») einer Seite in einer Sprache.
     * Deutsch ohne Präfix, ausser $explicit (Auswahl im Sprachmenü).
     */
    public static function path(?string $key, string $lang, bool $explicit = false): string
    {
        $pre = (self::$multi || ($lang === 'de' && !$explicit)) ? '' : '/' . $lang; // 2.58.0: Mehrdomain = kein Präfix
        if ($key === null || $key === 'home') return $pre === '' ? '/' : $pre . '/';
        return $pre . '/' . self::slug($key, $lang);
    }

    public static function site(string $lang, string $k): string
    {
        return (string) (self::SITE[$lang][$k] ?? self::SITE['de'][$k] ?? '');
    }

    /** seit 2.52.7: Meta-Beschreibungen je Sprache (de/ch: nur die Werkzeugseiten; die deutschen Seiten tragen ihre Beschreibung im Page Builder). */
    public const DESCS = [
        'de' => [
            'terminsuche' => 'Terminumfrage in wenigen Klicks erstellen: Datum und Uhrzeiten vorschlagen, Link teilen, Antworten sammeln. Kostenlos, ohne Konto, verschlüsselt.',
            'umfragen' => 'Abstimmungen, Fragebögen und Eintragungslisten erstellen: Link teilen, Antworten sammeln und auswerten. Kostenlos, ohne Konto, verschlüsselt.',
            // seit 2.141.0 (SEO): überschreiben die Beschreibung aus dem Page Builder (gilt auch für ch, dort noindex)
            'home' => 'Terminumfrage und Terminabstimmung online: Termine vorschlagen, Link teilen, abstimmen lassen. Kostenlos, ohne Konto, verschlüsselt, Server in der Schweiz.',
            'fragebogen' => 'Umfrage online erstellen und auswerten: Auswahl, Skala, Sterne, Freitext. Kostenlos, ohne Konto, Antworten im Browser verschlüsselt. Excel-Export.',
            'freitext-abstimmung' => 'Abstimmung online erstellen: Orte, Essen oder Ideen zur Wahl stellen, Link teilen, Ergebnis sehen. Kostenlos, ohne Konto, Ende-zu-Ende verschlüsselt.',
        ],
        'fr' => [
            'home' => 'terminsuche.ch : trouver des dates, voter et tenir des listes. Gratuit, sans inscription ni suivi, chiffré de bout en bout. Serveur en Suisse.',
            'funktionen' => 'Sondages de dates, votes, listes d\'inscription et questionnaires : toutes les fonctionnalités de terminsuche.ch, gratuites et sans suivi.',
            'terminumfrage' => 'Propose des dates avec plusieurs horaires ; les participants répondent par oui, non ou peut-être. La meilleure option est mise en évidence automatiquement.',
            'freitext-abstimmung' => 'Soumets des lieux, des idées ou des repas au vote : avec oui/non/peut-être ou des réponses libres, même uniquement des chiffres. Chiffré, sans compte.',
            'eintragungslisten' => 'Aide bénévole, buffet de gâteaux ou inscription : listes d\'inscription en quatre formats, sans enregistrement et chiffrées.',
            'sicherheit' => 'Comment fonctionne le chiffrement zero-knowledge (AES-256-GCM) : la clé reste dans le lien, le serveur ne voit que du texte chiffré.',
            'konto-hilfe' => 'Un compte est facultatif et enregistre uniquement les liens d\'administration, chiffrés, à un seul endroit. Voici comment ça marche.',
            'anleitung' => 'Pas à pas : créer un sondage, partager le lien, évaluer les réponses et exporter les résultats vers Excel.',
            'faq' => 'Réponses sur les coûts, la protection des données, les liens perdus, le compte et l\'export Excel de terminsuche.ch.',
            'feedback' => 'Signaler un retour, une question ou un abus via le formulaire de contact.',
            'fragebogen' => 'Sondages à choix unique ou multiple, échelle, étoiles et plus. Évaluation avec barres, moyenne et export Excel.',
            'terminsuche' => 'Crée un sondage de dates en quelques clics : propose des dates et horaires, partage le lien, collecte les réponses. Gratuit, sans compte, chiffré.',
            'umfragen' => 'Crée des votes, questionnaires et listes d\'inscription : partage le lien, collecte et évalue les réponses. Gratuit, sans compte, chiffré.',
        ],
        'it' => [
            'home' => 'terminsuche.ch: trova date, vota e gestisci liste. Gratuito, senza registrazione né tracciamento, crittografia end-to-end. Server in Svizzera.',
            'funktionen' => 'Sondaggi sulle date, votazioni, liste di iscrizione e questionari: tutte le funzioni di terminsuche.ch, gratuite e senza tracciamento.',
            'terminumfrage' => 'Proponi date con più orari: i partecipanti rispondono con sì, no o forse. La migliore opzione viene evidenziata automaticamente.',
            'freitext-abstimmung' => 'Metti ai voti luoghi, idee o piatti: con sì/no/forse o risposte libere, anche solo numeri. Crittografato, senza account.',
            'eintragungslisten' => 'Turni di aiuto, buffet di torte o iscrizioni: liste di iscrizione in quattro formati, senza registrazione e crittografate.',
            'sicherheit' => 'Come funziona la crittografia zero-knowledge (AES-256-GCM): la chiave resta nel link, il server vede solo testo cifrato.',
            'konto-hilfe' => 'Un account è facoltativo e salva solo i link di amministrazione, crittografati, in un unico posto. Ecco come funziona.',
            'anleitung' => 'Passo dopo passo: creare un sondaggio, condividere il link, valutare le risposte ed esportare i risultati in Excel.',
            'faq' => 'Risposte su costi, protezione dei dati, link smarriti, account ed esportazione Excel di terminsuche.ch.',
            'feedback' => 'Segnala un riscontro, una domanda o un abuso tramite il modulo di contatto.',
            'fragebogen' => 'Sondaggi con scelta singola e multipla, scala, stelle e altro. Valutazione con barre, media ed esportazione Excel.',
            'terminsuche' => 'Crea un sondaggio sulle date in pochi clic: proponi date e orari, condividi il link, raccogli le risposte. Gratuito, senza account, crittografato.',
            'umfragen' => 'Crea votazioni, questionari e liste di iscrizione: condividi il link, raccogli e valuta le risposte. Gratuito, senza account, crittografato.',
        ],
        'en' => [
            'home' => 'terminsuche.ch: find dates, vote and manage sign-up lists. Free, no registration or tracking, end-to-end encrypted. Servers in Switzerland.',
            'funktionen' => 'Date polls, votes, sign-up lists and questionnaires: all features of terminsuche.ch, free and without tracking.',
            'terminumfrage' => 'Propose dates with several times; participants answer yes, no or maybe. The best option is highlighted automatically.',
            'freitext-abstimmung' => 'Put places, ideas or meals to a vote: with yes/no/maybe or free answers, even numbers only. Encrypted, no account needed.',
            'eintragungslisten' => 'Helper shifts, cake buffet or registration: sign-up lists in four formats, without registration and encrypted.',
            'sicherheit' => 'How zero-knowledge encryption (AES-256-GCM) works: the key stays in the link, the server only sees ciphertext.',
            'konto-hilfe' => 'An account is optional and only stores admin links, encrypted, in one place. Here is how it works.',
            'anleitung' => 'Step by step: create a poll, share the link, evaluate the responses and export the results to Excel.',
            'faq' => 'Answers about costs, privacy, lost links, accounts and Excel export at terminsuche.ch.',
            'feedback' => 'Send feedback, questions or report abuse via the contact form.',
            'fragebogen' => 'Surveys with single and multiple choice, scales, stars and more. Results with bars, averages and Excel export.',
            'terminsuche' => 'Create a date poll in a few clicks: propose dates and times, share the link, collect answers. Free, no account, encrypted.',
            'umfragen' => 'Create votes, questionnaires and sign-up lists: share the link, collect and evaluate answers. Free, no account, encrypted.',
        ],
    ];

    /**
     * Schlüssel, die nicht in Suchmaschinen erscheinen sollen (noindex, nicht in der Sitemap).
     * seit 2.141.0 auch die Werkzeugseiten (Entscheid 30.11.2026): Die Startseite soll für «Terminsuche» ranken, nicht /terminsuche.
     * «noindex, follow»: Links werden weiter verfolgt. robots.txt darf die Werkzeuge NICHT sperren, sonst sieht Google das noindex nicht.
     * BACKWARD COMPATIBILITY: Adressen, Umfrage-Links und Funktion der Werkzeuge bleiben unverändert.
     */
    public const NOINDEX = ['impressum', 'datenschutz', 'agb', 'terminsuche', 'umfragen']; // agb seit 2.135.5, Werkzeuge seit 2.141.0

    /**
     * seit 2.141.0: Seitentitel der deutschen Seiten (SEO). Überschreibt den Titel aus dem Page Builder bzw. Menüeintrag nur für diese Schlüssel.
     * Die Beschreibungen dazu stehen in DESCS['de'].
     */
    public const SEO_TITLE_DE = [
        'home'                => 'Terminsuche und Terminumfrage online | terminsuche.ch',
        'fragebogen'          => 'Umfrage online erstellen, kostenlos | terminsuche.ch',
        'freitext-abstimmung' => 'Abstimmung online erstellen, kostenlos | terminsuche.ch',
    ];

    public static function desc(string $lang, string $key): ?string
    {
        return self::DESCS[$lang === 'ch' ? 'de' : $lang][$key] ?? null;
    }

    public static function title(string $lang, string $key): ?string
    {
        return self::TITLES[$lang][$key] ?? null;
    }

    /** Fertig übersetzte Adresse eines relativen deutschen Pfads wie «/faq» oder «/impressum?x=1». */
    public static function translatePath(string $url, string $lang): string
    {
        if ($lang === 'de' || $url === '' || $url[0] !== '/' || substr($url, 0, 2) === '//') return $url;
        if (!preg_match('~^/([A-Za-z0-9-]+)(.*)$~s', $url, $m)) return $url;
        $key = self::keyFromSlug($m[1]);
        if ($key === null) return $url;
        return (self::$multi ? '' : '/' . $lang) . '/' . self::slug($key, $lang) . $m[2]; // 2.58.0: Mehrdomain ohne Präfix
    }

    /**
     * Sprachmenü (Dropdown mit Symbol).
     *
     * @param string               $current aktuelle Sprache
     * @param array<string,string> $urls    Sprache → Adresse (relativ oder absolut)
     * @param string               $base    Basisverzeichnis der Website (Uri::root(true))
     * @param bool                 $app     true = Werkzeugseite (Umschaltung ohne Neuladen durch das Skript)
     */
    public static function dropdown(string $current, array $urls, string $base = '', bool $app = false): string
    {
        $h = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $label = self::site($current, 'langMenuLabel');
        $globe = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.8 2.7 4.2 5.9 4.2 9.5s-1.4 6.8-4.2 9.5c-2.8-2.7-4.2-5.9-4.2-9.5S9.2 5.2 12 2.5z"/></svg>';
        $chev  = '<svg class="ts-lang-chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
        $out  = '<div class="ts-lang" id="tsLang" data-cur="' . $h($current) . '"' . ($app ? ' data-app="1"' : '') . '>';
        $out .= '<button type="button" class="ts-lang-btn" aria-haspopup="true" aria-expanded="false" aria-controls="tsLangMenu" aria-label="' . $h($label) . '" title="' . $h($label) . '">'
              . '<span class="ts-lang-ico">' . $globe . '</span><span class="ts-lang-cur">' . $h(self::CODE[$current]) . '</span>' . $chev . '</button>';
        $out .= '<ul class="ts-lang-menu" id="tsLangMenu" hidden>';
        foreach (self::LANGS as $l) {
            $url = $urls[$l] ?? (self::$multi ? self::origin($l) . '/' : $base . self::path(null, $l, true));
            $out .= '<li><a href="' . $h($url) . '" lang="' . $h(self::HREFLANG[$l]) . '" hreflang="' . $h(self::HREFLANG[$l]) . '" data-lang="' . $l . '"'
                  . ($l === $current ? ' aria-current="true"' : '') . '><b>' . $h(self::CODE[$l]) . '</b><span>' . $h(self::NAME[$l]) . '</span></a></li>';
        }
        return $out . '</ul></div>';
    }
}
