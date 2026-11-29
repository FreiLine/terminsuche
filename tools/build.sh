#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 FreiLine GmbH
#
# Baut das installierbare Joomla-Paket und die Prüfsummen der ausgelieferten JS-/CSS-Dateien.
#   tools/build.sh   ->  dist/pkg_terminsuche_<Version>.zip
#                        dist/SHA256SUMS-<Version>.txt
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(sed -n 's:.*<version>\(.*\)</version>.*:\1:p' pkg/pkg_terminsuche.xml | head -1)
[ -n "$VERSION" ] || { echo "Version in pkg/pkg_terminsuche.xml nicht gefunden" >&2; exit 1; }

# Ein Lizenztext für alle: LICENSE (Repo) muss mit den Kopien in Komponente und Plugin übereinstimmen.
for copy in com_terminsuche/admin/LICENSE.txt plg_system_terminsuche/LICENSE.txt; do
  cmp -s LICENSE "$copy" || { echo "$copy weicht von LICENSE ab" >&2; exit 1; }
done

OUT="$PWD/dist"
WORK=$(mktemp -d)
trap 'rm -r -- "$WORK"' EXIT
mkdir -p "$OUT" "$WORK/pkg/packages"

(cd com_terminsuche && zip -q -r -X "$WORK/pkg/packages/com_terminsuche.zip" . -x '.*')
(cd plg_system_terminsuche && zip -q -r -X "$WORK/pkg/packages/plg_system_terminsuche.zip" . -x '.*')
cp pkg/pkg_terminsuche.xml pkg/script.php pkg/README.md pkg/CHANGELOG.md "$WORK/pkg/"
cp LICENSE "$WORK/pkg/LICENSE.txt"

ZIP="$OUT/pkg_terminsuche_${VERSION}.zip"
rm -f -- "$ZIP"
(cd "$WORK/pkg" && zip -q -r -X "$ZIP" .)

# Prüfsummen: Pfade relativ zu /media/com_terminsuche/ auf dem Server.
SUMS="$OUT/SHA256SUMS-${VERSION}.txt"
(cd com_terminsuche/media && find js css -type f \( -name '*.js' -o -name '*.css' \) | LC_ALL=C sort | xargs sha256sum) > "$SUMS"

echo "Paket:      $ZIP"
echo "Prüfsummen: $SUMS"
