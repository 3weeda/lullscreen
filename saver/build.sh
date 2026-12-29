#!/bin/bash
# Builds one saver for each scene into saver/build, such as "Rainy Night.saver".
# ONLY="Snow Cabin" builds just that one.
# `./build.sh install` also puts them in ~/Library/Screen Savers.
# SIGN="Developer ID Application: ..." signs them for other Macs; without it the signature is local only.
set -euo pipefail
cd "$(dirname "$0")"

build() {
  local name=$1 module=${1// /} id
  id=$(tr 'A-Z ' 'a-z-' <<<"$name")
  local out="build/$name.saver" tmp="build/$id" web=../web/public/scenes/$id
  rm -rf "$out" "$tmp" && mkdir -p "$out/Contents/MacOS" "$out/Contents/Resources" "$tmp"
  # a scene with a drawing.glsl is one drawing that moves: see Sources/Drawing
  local arch jobs=() look=../web/src/scenes/$id/drawing.glsl more=()
  [ -f "$look" ] && more=(Sources/Drawing/*.swift)
  for arch in arm64 x86_64; do
    xcrun swiftc -O -swift-version 5 -module-name "$module" -target $arch-apple-macos13.0 \
      -emit-library -o "$tmp/$arch" Sources/Shared/*.swift ${more[@]+"${more[@]}"} "Sources/$module"/*.swift &
    jobs+=($!)
  done
  for arch in "${jobs[@]}"; do wait "$arch"; done
  lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$out/Contents/MacOS/$module"
  rm -rf "$tmp"
  sed -e "s/@MODULE@/$module/; s/@ID@/$id/; s/@NAME@/$name/" Info.plist > "$out/Contents/Info.plist"
  # all pictures but those of the website's first moment and those without the clock
  local f
  for f in "$web"/*.webp; do
    case $f in */first*|*/small*|*-bare.webp) ;; *) cp "$f" "$out/Contents/Resources/" ;; esac
  done
  cp ../web/src/scenes/$id/*.json ../web/src/shared/letters.json \
    "Sources/$module"/thumbnail*.png "$out/Contents/Resources/"
  if [ -f "$look" ]; then
    cat ../web/src/shared/drawing.glsl "$look" > "$out/Contents/Resources/drawing.glsl"
  fi
  if [ -n "${SIGN:-}" ]; then
    codesign --force --options runtime --timestamp --sign "$SIGN" "$out"
  else
    codesign --force --sign - "$out"
  fi
  if [ "${2:-}" = install ]; then
    mkdir -p ~/Library/Screen\ Savers
    rm -rf ~/Library/Screen\ Savers/"$name.saver"
    cp -R "$out" ~/Library/Screen\ Savers/
  fi
  echo "built $out"
}

for name in "Rain Study" "Rainy Night" "Night Train" "Night Shift" "Rooftop" "Rainy Street" "Balcony" "Late Cafe" \
  "Foggy Park" "Tech Corner" "Window Seat" "Snow Cabin" "Sea Terrace" \
  "Morning Kitchen" "Late Desk" "Records" "Country Train" "Breakfast"; do
  if [ -z "${ONLY:-}" ] || [ "$ONLY" = "$name" ]; then build "$name" "${1:-}"; fi
done
# macOS keeps the old code of a saver in memory, where it no longer matches the new files
if [ "${1:-}" = install ] && pgrep -q legacyScreenSaver; then
  echo "now run: killall legacyScreenSaver"
fi
