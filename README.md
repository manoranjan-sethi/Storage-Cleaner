# Storage Cleaner

A cross-platform mobile app (React Native + Expo) that scans device storage and gives a detailed breakdown of what is consuming space — like a smart storage cleaner, not just a file browser.

## Features

- **Storage overview** — Total/used/free with an animated donut chart and color-coded categories (Apps, Photos, Videos, Audio, Documents, Downloads, Cache, System, Other).
- **Deep scan** — Scans app cache and document directories; detects cache, logs, temp files, thumbnails, old downloads, APKs; shows real-time file count.
- **Junk cleaner** — Breakdown by type (cache, logs, temp, etc.), select all or pick items, one-tap “Clean all” with confirmation.
- **Large files** — List files >10 MB sorted by size; open or delete with confirmation.
- **Duplicate detector** — Groups by name + size; “Keep this” to keep one and delete the rest.
- **App storage** — Placeholder for app list (Android Settings link); full list requires native module.
- **Scan history** — Snapshots after each scan; line chart of storage over time.

## Tech stack

- **Framework:** React Native + Expo (SDK 55)
- **Routing:** Expo Router (file-based)
- **Charts:** react-native-svg for donut and history line chart
- **File system:** expo-file-system (legacy API for `readDirectoryAsync` / `getInfoAsync` / disk space)
- **State:** Zustand
- **History:** In-memory snapshots (expo-sqlite can be wired for persistence)

## Run

```bash
cd storage-cleaner
npm install
npx expo start
```

Then run on Android (`a`) or iOS (`i`). For a device: install “Expo Go” and scan the QR code.

## Permissions

- **Android:** READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE, MANAGE_EXTERNAL_STORAGE (in `app.json`). On Android 11+ you may need to grant “All files” in Settings if the scan is limited.
- **iOS:** Photo Library usage description is configured; grant when prompted.

Scanned paths are currently the app’s **cache** and **document** directories (always allowed). Broader scans (e.g. full external storage) require Storage Access Framework (SAF) or `MANAGE_EXTERNAL_STORAGE` and platform-specific handling.

## Project structure

```
app/
  (tabs)/
    index.tsx      → Dashboard / storage overview
    scan.tsx       → Scan screen
    junk.tsx       → Junk cleaner
    large-files.tsx
    duplicates.tsx
    apps.tsx       → App storage
    history.tsx    → Scan history chart
components/
  StorageDonut.tsx
  FileListItem.tsx
  ScanProgress.tsx
  RecommendationCard.tsx
hooks/
  useStorageScan.ts
  useFileSystem.ts
store/
  storageStore.ts  (Zustand)
utils/
  fileScanner.ts
  duplicateFinder.ts
  sizeFormatter.ts
```

## Design

- Dark-first (deep navy/charcoal).
- Category colors and icons per type.
- Confirmations before any delete; no auto-delete.

## Android focus

- Targets Android 10–14.
- For full device scan, use SAF or request “All files” and handle scoped storage; current build scans app-accessible dirs only.
