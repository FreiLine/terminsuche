<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

/** Schlanke, framework-unabhängige Sicht auf die HTTP-Anfrage. */
final class Request
{
    public function __construct(
        public readonly string $method,
        public readonly string $action,
        public readonly array $query,
        public readonly string $rawBody,
        public readonly array $server,
    ) {}

    public static function fromGlobals(string $action): self
    {
        $len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
        $raw = '';
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
            // Nie mehr als nötig lesen (Grössenprüfung folgt in der API)
            $raw = (string) file_get_contents('php://input', false, null, 0, max(0, min($len, 5_000_000)) + 1);
        }
        return new self((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'), $action, $_GET, $raw, $_SERVER);
    }
    public function header(string $name): string
    {
        return (string) ($this->server['HTTP_' . strtoupper(str_replace('-', '_', $name))] ?? '');
    }
}
