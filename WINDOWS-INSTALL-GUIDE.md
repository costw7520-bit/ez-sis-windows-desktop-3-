# Installing EZ Student Information System on Windows

This project has been converted into a **Windows Desktop App (Electron)** that installs just like a normal Windows program with a Desktop shortcut, Start Menu shortcut, and full offline storage.

## Option 1: Build the Windows `.exe` Installer (Recommended)

1. Make sure **Node.js LTS** is installed from [https://nodejs.org/](https://nodejs.org/).
2. Extract this entire ZIP folder to your computer (for example, `C:\EZ-SIS`).
3. Double-click **`BUILD-WINDOWS-INSTALLER.bat`**.
4. Wait a few minutes for it to finish. A `release` folder will open automatically containing:
   - **`EZ Student Information System-Setup-1.0.0.exe`** — Standard Windows installer (adds Desktop & Start Menu shortcuts and lets you choose the install folder).
   - **`EZ Student Information System-Portable-1.0.0.exe`** — No-install portable version you can run directly or copy to a USB drive.
5. Double-click the **Setup `.exe`** to install on any Windows 10/11 (64-bit) PC.

## Option 2: Build the `.exe` in the Cloud (No Node.js Needed)

1. Upload this folder to a new GitHub repository.
2. Open the **Actions** tab and run **Build Windows Installer** (it also runs automatically on push to `main`/`master`).
3. When it finishes, download **`EZ-SIS-Windows-Installer`** from the workflow run's **Artifacts** section.

## Quick Run Without Building an Installer

Double-click **`RUN-DESKTOP-APP.bat`** to build and launch the desktop window immediately (requires Node.js on the PC).

## What Was Changed for Windows Desktop Compatibility

- Added Electron desktop wrapper (`electron/main.cjs`, `electron/preload.cjs`) with single-instance lock, maximized startup window, and external-link handling (links open in your default browser).
- Added multi-size Windows app icon (`build/icon.ico`) generated from your app icon.
- Configured `electron-builder` in `package.json` for both NSIS Setup (`.exe`) and Portable (`.exe`) Windows 64-bit targets.
- Updated `vite.config.ts`, `index.html`, and `src/data/seedData.ts` to use relative (`./`) paths so all icons, school logos, and assets load offline from `file://`.
- Disabled service worker registration and hid the browser "Install PWA" button inside the desktop app (`src/main.tsx`, `src/hooks/usePWAInstall.ts`).
- Added `BUILD-WINDOWS-INSTALLER.bat`, `RUN-DESKTOP-APP.bat`, and `.github/workflows/build-windows.yml`.

## Where Your Data Is Stored

All student records, grades, fees, health notes, and backups are saved locally inside the app's Windows user data folder:
`%APPDATA%\ez-student-information-system`

Use the app's built-in **Sync & Backup** view to export Excel/JSON backups regularly, especially before uninstalling or moving to a new PC.
