<?php
/**
 * terminsuche – Datenbank-Schnittstelle (unabhängig von Joomla, damit die Kernlogik
 * lokal mit SQLite getestet werden kann). Platzhalter: ? (positionell).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

interface Db
{
    /** Tabellenname inkl. Präfix, z. B. t('polls') → jos_terminsuche_polls */
    public function t(string $name): string;
    public function one(string $sql, array $params = []): ?array;
    public function all(string $sql, array $params = []): array;
    /** Führt eine Änderung aus und liefert die Anzahl betroffener Zeilen. */
    public function exec(string $sql, array $params = []): int;
    /** Führt $fn in einer Transaktion aus (bei Fehler: Rollback und Weiterwerfen). */
    public function transaction(callable $fn): mixed;
    /** Zeilensperre für SELECT innerhalb einer Transaktion (MySQL: FOR UPDATE, SQLite: leer). */
    public function forUpdate(): string;
}
