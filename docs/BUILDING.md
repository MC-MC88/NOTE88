# Building

## On GitHub (recommended)

1. Push the repository to GitHub.
2. Open Actions, choose **Build** and run it, or push to `main`.
3. Download the `NOTE88-debug` artifact from the finished run.

The workflow installs Java 17 and Gradle 8.7, downloads the fonts, verifies the sources, builds the web app and builds the debug APK.

## Locally

Requirements: JDK 17, Android SDK 34, Gradle 8.7 (or the included wrapper), Python 3.

```
python3 scripts/fetch_fonts.py
python3 scripts/verify.py
./gradlew :app:assembleDebug
python3 scripts/build_pwa.py
```

The APK is written to `app/build/outputs/apk/debug/` and the web app to `site/app/`.

## Scripts

| Script | Purpose |
| --- | --- |
| `fetch_fonts.py` | Download fonts into `app/src/main/assets/fonts` |
| `build_pwa.py` | Build the web app into `site/app` |
| `make_png.py` | Regenerate PNG icons and artwork from the SVG files (needs Playwright) |
| `verify.py` | Check XML and make sure no code file has comments |
