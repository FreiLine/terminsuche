<?php
/**
 * PDO-Adapter (lokale Tests mit SQLite; funktioniert auch mit MySQL).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class PdoDb implements Db
{
    public function __construct(private \PDO $pdo, private string $prefix = 'jos_')
    {
        $this->pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
        $this->pdo->setAttribute(\PDO::ATTR_DEFAULT_FETCH_MODE, \PDO::FETCH_ASSOC);
    }
    public function t(string $name): string { return $this->prefix . 'terminsuche_' . $name; }
    public function one(string $sql, array $params = []): ?array
    {
        $st = $this->pdo->prepare($sql); $st->execute(array_values($params));
        $r = $st->fetch(); return $r === false ? null : $r;
    }
    public function all(string $sql, array $params = []): array
    {
        $st = $this->pdo->prepare($sql); $st->execute(array_values($params)); return $st->fetchAll();
    }
    public function exec(string $sql, array $params = []): int
    {
        $st = $this->pdo->prepare($sql); $st->execute(array_values($params)); return $st->rowCount();
    }
    public function transaction(callable $fn): mixed
    {
        $sqlite = $this->pdo->getAttribute(\PDO::ATTR_DRIVER_NAME) === 'sqlite';
        $sqlite ? $this->pdo->exec('BEGIN IMMEDIATE') : $this->pdo->beginTransaction();
        try { $r = $fn(); $sqlite ? $this->pdo->exec('COMMIT') : $this->pdo->commit(); return $r; }
        catch (\Throwable $e) { $sqlite ? $this->pdo->exec('ROLLBACK') : $this->pdo->rollBack(); throw $e; }
    }
    public function forUpdate(): string
    {
        return $this->pdo->getAttribute(\PDO::ATTR_DRIVER_NAME) === 'sqlite' ? '' : ' FOR UPDATE';
    }
}
