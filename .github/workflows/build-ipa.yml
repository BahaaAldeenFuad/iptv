name: Build IPA

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: macos-15
    timeout-minutes: 90
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Create Expo project (SDK 54)
        run: |
          npx --yes create-expo-app@latest app --template blank@sdk-54 --no-install
          cp App.js app/App.js
          cp app.json app/app.json
          cp index.js app/index.js
          cd app
          npm install
          npx expo install expo-linear-gradient @react-native-async-storage/async-storage @expo/vector-icons
          npm install react-native-vlc-media-player@1.0.98

      - name: Generate iOS project
        run: |
          cd app
          npx expo prebuild --platform ios --clean --no-install
          cd ios
          pod install

      - name: Build (unsigned)
        run: |
          cd app/ios
          WS=$(ls -d *.xcworkspace | head -1)
          SCHEME="${WS%.xcworkspace}"
          xcodebuild -workspace "$WS" -scheme "$SCHEME" -configuration Release \
            -sdk iphoneos -destination 'generic/platform=iOS' \
            -archivePath "$PWD/build/App.xcarchive" archive \
            CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" | tail -n 50
          mkdir -p Payload
          cp -R build/App.xcarchive/Products/Applications/*.app Payload/
          echo "===== DIAG: app contents ====="
          APP=$(ls -d Payload/*.app); ls "$APP"; ls "$APP/Frameworks" || echo "NO Frameworks folder"
          BIN="$APP/$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$APP/Info.plist")"
          echo "===== DIAG: linked libraries ====="; otool -L "$BIN" | grep -v "/usr/lib\|/System" || true
          echo "===== DIAG: JS bundle ====="; ls -lh "$APP"/main.jsbundle || echo "NO JS BUNDLE"
          zip -qry "$GITHUB_WORKSPACE/IPTV.ipa" Payload
          ls -lh "$GITHUB_WORKSPACE/IPTV.ipa"

      - name: Publish to release
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest
          name: IPTV (latest build)
          make_latest: true
          files: IPTV.ipa
