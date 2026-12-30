#!/bin/bash
# Makes the savers that other people can install, and puts them where the site offers them.
#
# It needs a certificate and a password from Apple first: docs/releasing.md says how to get them.
# After it, `pnpm deploy:site` in web/ puts them on the site.
set -euo pipefail
cd "$(dirname "$0")"

SIGN=${SIGN:-$(security find-identity -v -p codesigning | sed -n 's/.*"\(Developer ID Application: .*\)"/\1/p' | head -1)}
[ -n "$SIGN" ] || { echo "There is no Developer ID Application certificate on this Mac. See docs/releasing.md."; exit 1; }
xcrun notarytool history --keychain-profile lullscreen >/dev/null 2>&1 ||
  { echo "The password for Apple's check is missing. See docs/releasing.md."; exit 1; }
export SIGN

./build.sh
all=build/check.zip out=../web/downloads/mac
rm -f "$all"
(cd build && zip -qry check.zip ./*.saver)
xcrun notarytool submit "$all" --keychain-profile lullscreen --wait | tee build/check.log
grep -q 'status: Accepted' build/check.log
rm -f "$all"

rm -rf "$out" && mkdir -p "$out"
out=$(cd "$out" && pwd)
for saver in build/*.saver; do
  xcrun stapler staple -q "$saver"
  # as a Mac that downloaded it would judge it
  spctl --assess --type install -v "$saver" || codesign --verify --strict --check-notarization "$saver"
  name=$(basename "$saver" .saver)
  (cd build && zip -qry "$out/$(tr 'A-Z ' 'a-z-' <<<"$name").zip" "$name.saver")
done
(cd build && zip -qry "$out/all.zip" ./*.saver)
ls -lh "$out"
