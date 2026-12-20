# Paier prototype monorepo

Two Expo + React Native prototypes sharing a lightweight TypeScript core and
reusable UI package. Both apps can also be exported as browser apps and hosted
on GitHub Pages.

## Requirements

- Node.js 22.13+, 24.3+, or 26+
- npm
- Expo Go on an iOS or Android device, an iOS/Android simulator, or a browser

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

Start the browser versions with Expo:

```sh
npm run start:paier -- --web
npm run start:school-pay -- --web
```

Or build both static browser apps:

```sh
npm run build:web
```

The exports are written to `apps/paier/web-build` and
`apps/school-pay/web-build`. The Pages workflow assembles them under
`/paier/paier/` and `/paier/school-pay/`, with a landing page at the repository
root. Once deployed, visit `https://darkanims6.github.io/paier/`,
`https://darkanims6.github.io/paier/paier/`, or
`https://darkanims6.github.io/paier/school-pay/`. Open
**Actions → Deploy web apps to GitHub Pages → Run workflow** to publish them.
The first run enables Pages with **GitHub Actions** as its source when
repository permissions allow; otherwise, a repository admin must enable Pages
in Settings.

On the mobile commands, scan the Expo Go QR code or launch a configured
simulator. Press `a` or `i` in the Expo terminal to open an Android or iOS
simulator.

## Demo data and admin

Checkout in both apps is simulated; no payment provider is connected. School
Pay's **Bursar** tab is a demo admin panel for editing students and fee items.
On the web, School Pay saves records in that browser's local storage; they are
not shared across browsers or devices and there is no secure admin sign-in.
This is not a shared database. Use a hosted backend with authentication and
server-side access controls before entering real student data or relying on
admin permissions.

## Checks

```sh
npm run typecheck
npm run test:core
```
