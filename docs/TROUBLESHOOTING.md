# Troubleshooting

**Fonts look plain.** The font download failed during the build. Re-run the workflow, or see [FONTS.md](FONTS.md).

**The release cannot be updated over the old one.** It was signed with a different key. Add the signing secrets described in [RELEASING.md](RELEASING.md) and uninstall once.

**Widgets show old data.** Open the app once. Widgets refresh on every change.

**The widget button does nothing.** Some launchers do not support pinning from inside an app. Add the widget from the home screen instead.

**Pages site is empty.** In Settings, Pages, set Source to GitHub Actions and run the Pages workflow.

**The build fails on GitHub.** Open the failed step. Run `python3 scripts/verify.py` locally to catch XML and comment errors.

**The web app does not update.** Close every tab of the app and open it again. The service worker replaces its cache on the next visit after a deploy.

**My web app data is gone.** Data lives in the browser. Clearing site data removes it. Use Save a backup regularly.
