<?php
/**
 * terminsuche – Preise und Laufzeiten für Premium (alle Beträge in Rappen).
 *
 * Regel (Auftrag 05.10.2026): Das Monatsabo kostet auf ein Jahr gerechnet einen Monat mehr als das
 * Jahresabo, d. h. Monatspreis = Jahrespreis ÷ 11, aufgerundet auf 5 Rappen.
 * Seit 2.65.0: Team = Grundpreis inkl. 2 Konten, jedes weitere Konto einzeln (bis 10 Konten); Organisation = Grundpreis inkl.
 * 10 Konten, jedes weitere Konto einzeln, ohne Obergrenze. Beide sind online bestellbar und nachträglich erweiterbar.
 * BACKWARD COMPATIBILITY: Die alten Optionen «Preis je Person» und «Pauschale» werden nicht mehr gelesen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class Pricing
{
    public const PLANS = ['pro', 'team', 'org'];
    public const PERIODS = ['year', 'month'];
    public const FLAT_MAX = 10; // nur noch Altbestand (Pauschale bis 2.64); wird nicht mehr verwendet
    /** Seit 2.65.0: Organisation hat keine Obergrenze; technische Grenze gegen Fehleingaben */
    public const SEATS_MAX = 10000;
    /** Seit 2.65.0: inbegriffene Konten und Obergrenze je Plan (Pro = 1 Konto) */
    public const TEAM_INCLUDED = 2;
    public const TEAM_MAX = 10;
    public const ORG_INCLUDED = 10;
    /** Seit 2.50.0: Vereinsrabatt in Basispunkten (16.9 %). Gilt nur für Jahresabos (QR-Rechnung). */
    public const CLUB_BP = 1690;

    /** @param array{pro?:string,team?:string,teamExtra?:string,org?:string,orgExtra?:string} $prices Preise in Franken als Text (team/org = Grundpreis inkl. Konten, …Extra = jedes weitere Konto) */
    public function __construct(private array $prices) {}

    /** «1'290.50», «29», «29,5» → Rappen; ungültig → null */
    public static function cents(string $v): ?int
    {
        $v = str_replace(["'", '’', ' '], '', trim($v));
        $v = str_replace(',', '.', $v);
        if (preg_match('/\A[0-9]{1,7}(\.[0-9]{1,2})?\z/D', $v) !== 1) return null;
        return (int) round(((float) $v) * 100);
    }

    public static function orderable(string $plan): bool { return \in_array($plan, self::PLANS, true); }

    /** Seit 2.50.0: Vereinspreis = Normalpreis − 16.9 %, gerundet auf 5 Rappen */
    public static function clubPrice(int $cents): int
    {
        return (int) (round($cents * (10000 - self::CLUB_BP) / 10000 / 5) * 5);
    }

    /** Seit 2.65.0: inbegriffene Konten (Pro 1, Team 2, Organisation 10) */
    public static function included(string $plan): int { return $plan === 'team' ? self::TEAM_INCLUDED : ($plan === 'org' ? self::ORG_INCLUDED : 1); }
    /** Seit 2.65.0: kleinste und grösste bestellbare Kontenzahl je Plan */
    public static function minSeats(string $plan): int { return self::included($plan); }
    public static function maxSeats(string $plan): int { return $plan === 'team' ? self::TEAM_MAX : ($plan === 'org' ? self::SEATS_MAX : 1); }

    /** Jahrespreis für Plan und Plätze (Rappen); null = nicht bestellbar/ungültig. $club: Vereinsrabatt (seit 2.50.0) */
    public function yearly(string $plan, int $seats, bool $club = false): ?int
    {
        if (!self::orderable($plan) || $seats < 1 || $seats > self::SEATS_MAX) return null;
        if ($plan === 'pro') { $p = self::cents((string) ($this->prices['pro'] ?? '')); return ($p !== null && $club) ? self::clubPrice($p) : $p; }
        // Seit 2.65.0: Grundpreis (inkl. Konten) + jedes weitere Konto. Weniger Konten als inbegriffen (Altbestand) = Grundpreis.
        $key = $plan === 'team' ? 'team' : 'org';
        $base = self::cents((string) ($this->prices[$key] ?? '')); $extra = self::cents((string) ($this->prices[$key . 'Extra'] ?? ''));
        if ($base === null) return null;
        $more = max(0, $seats - self::included($plan));
        if ($more > 0 && $extra === null) return null;
        $sum = $base + $more * (int) $extra;
        return $club ? self::clubPrice($sum) : $sum;
    }

    /** Monatspreis = Jahrespreis ÷ 11, aufgerundet auf 5 Rappen */
    public static function monthlyFromYearly(int $yearly): int
    {
        return (int) (ceil($yearly / 11 / 5) * 5);
    }

    /** Betrag für eine Abrechnungsperiode. Vereinsabos gibt es nur jährlich (month → null). */
    public function amount(string $plan, int $seats, string $period, bool $club = false): ?int
    {
        if ($club && $period !== 'year') return null;
        $y = $this->yearly($plan, $seats, $club);
        if ($y === null || !\in_array($period, self::PERIODS, true)) return null;
        return $period === 'year' ? $y : self::monthlyFromYearly($y);
    }

    /** Enddatum einer Periode (Zeitstempel), ausgehend von $from */
    public static function periodEnd(int $from, string $period): int
    {
        $d = (new \DateTimeImmutable('@' . $from))->setTimezone(new \DateTimeZone('Europe/Zurich'));
        return $d->modify($period === 'year' ? '+1 year' : '+1 month')->getTimestamp();
    }

    /** «CHF 29.00» */
    public static function fmt(int $cents): string
    {
        return number_format($cents / 100, 2, '.', "'");
    }
}
