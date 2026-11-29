<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

/** Beendet eine API-Anfrage mit einem Fehlercode (JSON {"error":code}). */
final class ApiException extends \RuntimeException
{
    public function __construct(public readonly string $errorCode, public readonly int $status = 400, public readonly array $headers = [], public readonly array $extra = [])
    {
        parent::__construct($errorCode, $status);
    }
}
