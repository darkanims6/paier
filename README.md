# Paier prototype monorepo

Two Expo + React Native prototypes sharing a lightweight TypeScript core and
reusable UI package. All payment and student data is in memory; checkout is
simulated and does not connect to a payment provider or backend.

## Requirements

- Node.js 22.13+, 24.3+, or 26+
- npm
- Expo Go on an iOS or Android device, or an iOS/Android simulator

## Run locally

From the repository root, install the workspace dependencies once:

```sh
npm install
```

Start the Paier payment-link and escrow prototype:

```sh
npm run start:paier
```

Start the Elora College School Pay prototype:

```sh
npm run start:school-pay
```

Scan the Expo Go QR code or launch the app in a configured simulator. Press
`a` or `i` in the Expo terminal to open an Android or iOS simulator.

## Android APK release

Push a version tag to build APKs for both apps and publish them as GitHub
Release assets:

```sh
git tag v0.1.0
git push origin v0.1.0
```

Download the APKs from [GitHub Releases](https://github.com/darkanims6/paier/releases).
These debug-signed builds are for testing only, not production distribution.

## Checks

```sh
npm run typecheck
npm run test:core
```
