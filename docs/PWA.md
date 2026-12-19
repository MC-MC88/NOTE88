# Web app (PWA)

The web app is for devices that cannot run the Android app: iPhone, iPad, Mac, Windows and Linux.

URL: https://mc-mc88.github.io/NOTE88/app/

## Install

- iPhone and iPad: open it in Safari, tap Share, then Add to Home Screen.
- Chrome, Edge and other desktop browsers: use the install button in the address bar, or the install button in the NOTE88 menu.

After the first visit the app works offline.

## Data

Notes, tasks and settings live in the browser's local storage on that device. Use **Save a backup** and **Restore a backup** in the menu to move data between browsers or keep a copy. Clearing site data erases the app's data.

## Android section

The web app contains an **Android app** section in its menu, with a download button for the latest APK and a link to the about page. On Android browsers a dismissible banner suggests the native app. Neither appears inside the Android app itself.

## Differences from Android

| Feature | Android | Web app |
| --- | --- | --- |
| Widgets | Yes | No |
| PDF | Native PDF file | Browser print dialog, choose Save as PDF |
| Import text | System picker | File picker |
| Backup | Not needed | JSON file |

## How it is built

`scripts/build_pwa.py` copies the same interface used by the Android app (`app/src/main/assets/www`) into `site/app`, adds the manifest, icons and a service worker, and copies the fonts to `site/fonts`. The Pages workflows run it on every deploy, so the Android app and the web app always share one codebase.
