# MLauncher

MLauncher is a Windows-first Electron launcher for Minecraft: Java Edition. It provides a focused, Modrinth-inspired interface while keeping the implementation and branding original.

## Current features

- Vanilla Minecraft releases
- Fabric, Forge, and NeoForge instances
- Modrinth project discovery and `.mrpack` imports
- Microsoft device-code login and offline profiles
- Encrypted account storage through Electron `safeStorage`
- Separate game directories for each instance
- Fast Vite/SWC renderer builds

## Development

Requirements: Node.js 22.16 or newer, npm, and a compatible Java runtime.

```bash
npm install
npm run dev
```

Run the full verification pass:

```bash
npm run check
```

Build Windows installers:

```bash
npm run dist:win
```

## Microsoft login

Microsoft login requires a public-client application ID. Enter the UUID in **Settings → Application client ID**, or set `MLAUNCHER_MICROSOFT_CLIENT_ID` before starting the launcher. Do not commit account tokens or credentials.

The application registration must support the Microsoft device-code flow and the `XboxLive.signin offline_access` scopes. Microsoft and Minecraft platform policies still apply.

## Project structure

- `src/main` — Electron main process and launcher services
- `src/preload` — isolated renderer bridge
- `src/renderer` — React interface

## License

MIT. Third-party code retained in nested source folders remains under its original license.
