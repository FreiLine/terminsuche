<?php
/**
 * Joomla-Adapter: nutzt den Datenbanktreiber von Joomla (mysqli oder PDO).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or die;

use Joomla\Database\DatabaseInterface;

final class JoomlaDb implements Db
{
    public function __construct(private DatabaseInterface $db) {}

    public function t(string $name): string { return $this->db->getPrefix() . 'terminsuche_' . $name; }

    /** Ersetzt ? der Reihe nach durch sicher maskierte Werte (int/float roh, null als NULL, sonst quote()). */
    private function bind(string $sql, array $params): string
    {
        $params = array_values($params); $i = 0; $out = '';
        $parts = explode('?', $sql);
        if (\count($parts) - 1 !== \count($params)) throw new \LogicException('Parameteranzahl stimmt nicht');
        foreach ($parts as $n => $part) {
            $out .= $part;
            if ($n < \count($parts) - 1) {
                $v = $params[$i++];
                $out .= $v === null ? 'NULL' : (\is_int($v) ? (string) $v : (\is_bool($v) ? ($v ? '1' : '0') : $this->db->quote((string) $v)));
            }
        }
        return $out;
    }
    public function one(string $sql, array $params = []): ?array
    {
        $this->db->setQuery($this->bind($sql, $params));
        $r = $this->db->loadAssoc(); return $r ?: null;
    }
    public function all(string $sql, array $params = []): array
    {
        $this->db->setQuery($this->bind($sql, $params)); return $this->db->loadAssocList() ?: [];
    }
    public function exec(string $sql, array $params = []): int
    {
        $this->db->setQuery($this->bind($sql, $params)); $this->db->execute(); return (int) $this->db->getAffectedRows();
    }
    public function transaction(callable $fn): mixed
    {
        $this->db->transactionStart();
        try { $r = $fn(); $this->db->transactionCommit(); return $r; }
        catch (\Throwable $e) { $this->db->transactionRollback(); throw $e; }
    }
    public function forUpdate(): string { return ' FOR UPDATE'; }
}
