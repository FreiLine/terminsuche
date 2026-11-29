<?php
/**
 * terminsuche – QR-Code (SVG) für die 2FA-Einrichtung, erzeugt mit dem vorhandenen QrCode-Generator (keine externen Dienste).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

use RobThree\Auth\Providers\Qr\IQRCodeProvider;

Mfa::autoload(); // Bibliotheken registrieren, bevor das Interface gebraucht wird

/** QR-Code als SVG mit dem bereits vorhandenen QrCode-Generator (keine externen Dienste, das Geheimnis verlässt den Server nur zum Nutzer). */
final class MfaQrProvider implements IQRCodeProvider
{
    public function getQRCodeImage(string $qrText, int $size): string
    {
        $qr = QrCode::encode($qrText); $n = $qr->size; $q = 4; $d = '';
        for ($y = 0; $y < $n; $y++) {
            for ($x = 0; $x < $n; $x++) if ($qr->dark($x, $y)) $d .= 'M' . ($x + $q) . ',' . ($y + $q) . 'h1v1h-1z';
        }
        $v = $n + 2 * $q;
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $v . ' ' . $v . '" width="' . $size . '" height="' . $size . '" shape-rendering="crispEdges"><rect width="' . $v . '" height="' . $v . '" fill="#fff"/><path d="' . $d . '" fill="#000"/></svg>';
    }
    public function getMimeType(): string { return 'image/svg+xml'; }
}
