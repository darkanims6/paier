# Tauri desktop wrapper

Tauri packages the static `../web` site directly; no npm frontend or dev server
is involved.

Requirements: Rust/Cargo, the Tauri system dependencies for your OS, and
`tauri-cli` 2.x. See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
cargo install tauri-cli --version '^2' --locked
cd desktop
cargo tauri dev
cargo tauri build
```

The resulting desktop app includes the landing page and both offline demos.
