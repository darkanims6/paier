# Flutter mobile wrapper

This Flutter app opens the self-contained demo site from its bundled assets. It
includes both Paier and School Pay and works without a network connection.

Requirements: Flutter 3.38+ and the platform build tools (Android Studio/SDK for
Android; Xcode on macOS for iOS).

```sh
cd mobile
./create_platforms.sh       # once, to generate Android and iOS host projects
flutter pub get
./sync_web_assets.sh        # repeat after editing files under ../web
flutter run
```

Build with `flutter build apk` for Android or `flutter build ios` on macOS for
iOS. Open `ios/Runner.xcworkspace` in Xcode to sign and distribute an iOS app.
