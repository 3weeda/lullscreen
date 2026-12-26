#!/bin/bash
# Builds saver/build/Rainy Night.saver. `./build.sh install` also puts it in ~/Library/Screen Savers.
# SIGN="Developer ID Application: ..." signs it for other Macs; without it the signature is local only.
set -euo pipefail
cd "$(dirname "$0")"
OUT="build/Rainy Night.saver"
rm -rf "$OUT" && mkdir -p "$OUT/Contents/MacOS" "$OUT/Contents/Resources"
for arch in arm64 x86_64; do
  xcrun swiftc -O -swift-version 5 -module-name RainyNight -target $arch-apple-macos13.0 \
    -emit-library -o build/RainyNight-$arch Sources/*.swift &
done
wait
lipo -create build/RainyNight-arm64 build/RainyNight-x86_64 -output "$OUT/Contents/MacOS/RainyNight"
rm -f build/RainyNight-* build/*.swiftmodule
cp Info.plist "$OUT/Contents/"
for f in room room-lit clock clock-lit cup city; do cp "../web/public/scene/$f.webp" "$OUT/Contents/Resources/"; done
cp ../web/src/scene.json ../web/src/depth.json ../web/src/letters.json "$OUT/Contents/Resources/"
[ -f thumbnail.png ] && cp thumbnail.png thumbnail@2x.png "$OUT/Contents/Resources/"
if [ -n "${SIGN:-}" ]; then
  codesign --force --options runtime --timestamp --sign "$SIGN" "$OUT"
else
  codesign --force --sign - "$OUT"
fi
if [ "${1:-}" = install ]; then
  mkdir -p ~/Library/Screen\ Savers
  rm -rf ~/Library/Screen\ Savers/"Rainy Night.saver"
  cp -R "$OUT" ~/Library/Screen\ Savers/
fi
echo "built $OUT"
