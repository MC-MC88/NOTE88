# Architecture

NOTE88 is a native Android shell around a web interface, and the same interface is published as a PWA.

```
www/ (HTML, CSS, JavaScript)           one interface
  |-- Android: WebView in MainActivity, with window.AndroidBridge
  |-- Web: site/app, with manifest and service worker
MainActivity     WebView host, file pickers, sharing, system bars
NoteStore        state.json in the app files directory
WidgetUpdater    redraws the home screen widgets
TasksWidgets     List, Sticky and Card task widgets
NoteWidget       pinned note widget
PdfExporter      A4 PDF writer using PdfDocument and StaticLayout
```

## Why a web interface

One interface serves both platforms. The native layer adds what a web page cannot do: widgets, real PDF files, device language, file pickers and sharing. When `window.AndroidBridge` is absent the interface switches to browser behaviour: local storage, print for PDF, JSON backups, install prompt.

## Data flow

1. The interface keeps all state in one object: notes, tasks and preferences.
2. Every change is saved through `AndroidBridge.saveState`, which writes `state.json` atomically and refreshes the widgets.
3. When a widget toggles a task it edits `state.json` directly. When the app returns to the foreground it reloads the task list.

## Web view hardening

- Content is served through `WebViewAssetLoader`, with no file access.
- A Content-Security-Policy limits everything to the app's own origin.
- Any request to another host is answered with a blocked response, and external links open in the browser.

## Native bridge

| Method | Purpose |
| --- | --- |
| `loadState`, `saveState` | Persistence |
| `getLocale`, `getVersion` | Device language and app version |
| `exportPdf(payload, mode)` | Create a PDF and save or share it |
| `importText`, `shareText` | Open a text file, share text |
| `requestWidget(kind)`, `widgetsSupported` | Ask the launcher to pin a widget (`list`, `sticky`, `card`, `note`) |
| `consumeRoute` | Deep link from a widget or shortcut |
| `setBars(color, dark)` | Colour the system bars |
