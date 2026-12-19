# Privacy

- On Android, notes, tasks and settings are stored in one file inside the app's private storage. In the web app they are stored in the browser's local storage.
- The app collects nothing and sends nothing.
- The embedded web view blocks every request that is not a local asset.
- PDF export goes to a location you choose or to an app you pick in the share sheet.
- Uninstalling the app deletes its data.

Android requires the internet permission to be declared for the embedded web view to start normally. The app never uses it.
