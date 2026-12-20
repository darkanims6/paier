# Paier demo apps

Paier and Elora College School Pay are self-contained HTML, CSS, and JavaScript
demos. The web apps have no npm dependencies, build step, or server runtime;
the same files are used by the mobile and desktop wrappers.

## Try the web apps

Open `web/index.html` in a browser, or serve the files locally:

```sh
python3 -m http.server 8000 --directory web
```

Then visit `http://localhost:8000/`, `http://localhost:8000/paier/`, or
`http://localhost:8000/school-pay/`. A local HTTP server is recommended for
consistent browser storage behavior; it does not install project dependencies.

The static files under `web/` can be published to GitHub Pages or any static
host without npm. **The repository's current Pages workflow has not yet been
switched to deploy these files**; it still runs the legacy Expo/npm export.
Until that workflow is migrated, use the local server above to try the new
static versions. After migration, the public pages can be
`https://darkanims6.github.io/paier/`,
`https://darkanims6.github.io/paier/paier/`, and
`https://darkanims6.github.io/paier/school-pay/`.

## What the demos do

- **Paier:** create a payment link, preview checkout, switch the mock failure
  state, optionally hold a mock payment in escrow, and mark delivery to settle
  it.
- **School Pay:** look up a student such as `ELR-2026-001`, select outstanding
  fees, preview a mock checkout, and print a receipt. The **Bursar** tab lets
  you edit the sample students and fees.

For example, a parent can enter `ELR-2026-001`, select the tuition and PTA fee,
and press **Pay fees (Mock)**. A successful demo checkout marks those items paid
and displays a receipt. No card is charged. Bursar changes are stored only in
that app's local browser/WebView storage; they are not shared with a school or
other devices. The admin demo has no login or authorization controls.

## Mobile: Flutter WebViews

The Flutter project at `mobile/` packages a copy of the static site as local
assets, so the demos open without a network connection. Install Flutter 3.38+
and the platform toolchains first (Android Studio/SDK; Xcode on macOS for iOS):

```sh
cd mobile
./create_platforms.sh       # once: generate Android and iOS host projects
flutter pub get
./sync_web_assets.sh        # run again after changing files under ../web
flutter run
```

Build an Android APK with `flutter build apk`. Build for iOS on macOS with
`flutter build ios`, then sign and distribute from Xcode. The wrapper opens the
landing page, from which either demo can be selected.

## Desktop: Tauri

The Tauri v2 configuration at `desktop/` points to the static `web/` files, so
the intended desktop bundle needs no npm frontend or web server. The desktop
wrapper is not build-ready yet: its required Cargo build script is missing.
After that build setup is completed, install Rust/Cargo, the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), and the
Tauri CLI:

```sh
cargo install tauri-cli --version '^2' --locked
cd desktop
cargo tauri dev
cargo tauri build
```

Then `cargo tauri dev` should open both apps in a native desktop window and
`cargo tauri build` should create a bundle for the current operating system.

## How this would work in production

These are UI prototypes, not payment software. A real deployment would keep
the HTML frontend but connect it to a trusted backend:

1. A creator creates a link; the backend stores it and returns a public URL,
   for example `https://pay.example.com/leo/design`.
2. The payer reviews the amount and starts checkout. The server creates a
   payment-provider session and returns a redirect or secure checkout token;
   the browser must never receive payment-provider secret keys.
3. The provider sends a signed webhook to the backend. The backend verifies it,
   records the transaction, and returns a receipt page. Escrow release would
   be an authenticated server-side action, not a local button update.
4. A school administrator signs in with an authorized account. Student records
   and fee status live in a protected database; each request checks the
   administrator's role. Parents see only the records they are allowed to view.

For instance, tapping **Pay Now** in a production Paier app could open the
provider's hosted checkout, then deep-link back to a verified receipt. A school
payment would only mark selected fee items paid after the backend receives and
verifies the provider's confirmation. The current mock checkout deliberately
simulates those states and must not be used to claim that money moved.

The web files can be hosted on GitHub Pages or another static host. Flutter and
Tauri can bundle the same files for offline app shells. The wrappers do not add
a backend, payment processing, secure admin login, or cross-device data sync.
The production examples above describe an architecture, not permission to use
this code for a commercial service; see the license below.

## License

This project uses the
[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/).
It permits use, modification, and redistribution only for permitted
noncommercial purposes. It is source-available, not an OSI-approved open-source
license. Commercial use requires separate permission from the licensor.

## Checks

Run the dependency-free JavaScript tests with Node.js:

```sh
node --test web/tests/core.test.mjs
```

The static web apps do not need Node/npm to open, host, or use. This repository
still contains the legacy Expo package manifests, and its current GitHub Pages
workflow still uses npm; those legacy paths need npm until they are removed or
migrated. Flutter and Rust/Tauri are separate toolchains for producing native
app packages.
