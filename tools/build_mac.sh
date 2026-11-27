#!/bin/bash
# Build the standalone Mac app: dist/Homeroom.app and dist/Homeroom-mac.zip
#   bash tools/build_mac.sh
# Needs Apple's command line tools (xcode-select --install). Runs on Apple silicon and Intel Macs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
APP="$DIST/Homeroom.app"
BUILD="$DIST/build"
VERSION="${HOMEROOM_VERSION:-1.0}"

rm -rf "$APP" "$BUILD" "$DIST/Homeroom-mac.zip"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web" "$BUILD"

# 1. Compile for Apple silicon and Intel, then join them into one universal binary.
for arch in arm64 x86_64; do
  xcrun swiftc -O -target "$arch-apple-macos12.0" -o "$BUILD/Homeroom-$arch" "$ROOT/macapp/main.swift"
done
lipo -create "$BUILD/Homeroom-arm64" "$BUILD/Homeroom-x86_64" -output "$APP/Contents/MacOS/Homeroom"

# 2. The Homeroom pages, with a strict content security policy and no helper hook.
CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'"
python3 - "$ROOT/app/index.html" "$APP/Contents/Resources/web/index.html" "$CSP" <<'PY'
import sys
src, out, csp = sys.argv[1:4]
html = open(src, encoding="utf-8").read()
meta = '<meta charset="utf-8">'
assert meta in html and "<!--HOMEROOM-->" in html, "app/index.html changed: update tools/build_mac.sh"
html = html.replace(meta, meta + f'\n<meta http-equiv="Content-Security-Policy" content="{csp}">', 1)
html = html.replace("<!--HOMEROOM-->\n", "")
open(out, "w", encoding="utf-8").write(html)
PY
cp "$ROOT/app/app.js" "$ROOT/app/styles.css" "$APP/Contents/Resources/web/"
cp "$ROOT/Homeroom.app/Contents/Resources/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"

# 3. App info.
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Homeroom</string>
  <key>CFBundleDisplayName</key><string>Homeroom</string>
  <key>CFBundleIdentifier</key><string>io.github.cgrr-tech.homeroom</string>
  <key>CFBundleExecutable</key><string>Homeroom</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.productivity</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSSupportsAutomaticTermination</key><false/>
  <key>NSHumanReadableCopyright</key><string>Homeroom keeps everything on this Mac.</string>
</dict>
</plist>
PLIST

# 4. Sandbox: no files except the ones chosen in Open and Save panels.
#    WebKit's helper processes need network.client to show any page in a sandboxed app, even
#    one that is entirely offline. Homeroom itself still can't reach the network: the content
#    security policy blocks every request outside the app, and navigation away is refused.
cat > "$BUILD/Homeroom.entitlements" <<'ENT'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.app-sandbox</key><true/>
  <key>com.apple.security.files.user-selected.read-write</key><true/>
  <key>com.apple.security.network.client</key><true/>
</dict>
</plist>
ENT

# 5. Sign with the hardened runtime. "-" is an ad-hoc signature; set HOMEROOM_SIGN_ID to a
#    Developer ID to sign for notarization instead.
codesign --force --options runtime --timestamp=none \
  --entitlements "$BUILD/Homeroom.entitlements" \
  --sign "${HOMEROOM_SIGN_ID:--}" "$APP"
codesign --verify --strict --verbose=1 "$APP"

# 6. Zip it for download, keeping the signature intact.
(cd "$DIST" && ditto -c -k --sequesterRsrc --keepParent Homeroom.app Homeroom-mac.zip)
rm -rf "$BUILD"
shasum -a 256 "$DIST/Homeroom-mac.zip"
echo "Built $APP"
