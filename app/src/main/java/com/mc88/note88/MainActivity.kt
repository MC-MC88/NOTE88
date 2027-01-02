package com.mc88.note88

import android.annotation.SuppressLint
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.util.Base64
import android.os.Bundle
import android.provider.OpenableColumns
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.core.view.WindowCompat
import androidx.webkit.WebViewAssetLoader
import com.mc88.note88.data.NoteStore
import com.mc88.note88.pdf.PdfExporter
import com.mc88.note88.widget.NoteWidget
import com.mc88.note88.widget.TasksCardWidget
import com.mc88.note88.widget.TasksListWidget
import com.mc88.note88.widget.TasksMintWidget
import com.mc88.note88.widget.TasksStickyWidget
import com.mc88.note88.widget.TasksSunsetWidget
import com.mc88.note88.widget.WidgetUpdater
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private var pendingRoute: String? = null
    private var pendingPdf: ByteArray? = null

    private val saveLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/pdf")
    ) { uri: Uri? -> onSaveTarget(uri) }

    private val fileLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/octet-stream")
    ) { uri: Uri? -> onSaveTarget(uri) }

    private var pickCallback: ValueCallback<Array<Uri>>? = null

    private val pickLauncher = registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        pickCallback?.onReceiveValue(uris.toTypedArray())
        pickCallback = null
    }

    private val importLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? -> onImportPicked(uri) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        pendingRoute = intent?.getStringExtra(EXTRA_ROUTE)
        WindowCompat.setDecorFitsSystemWindows(window, true)

        val root = FrameLayout(this)
        webView = WebView(this)
        root.addView(
            webView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        setContentView(root)
        configureWebView()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                handleBack(this)
            }
        })

        webView.loadUrl(START_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                pickCallback?.onReceiveValue(null)
                pickCallback = callback
                val types = params?.acceptTypes?.joinToString() ?: ""
                pickLauncher.launch(
                    when {
                        types.startsWith("image") -> arrayOf("image/*")
                        types.startsWith("text") -> arrayOf("text/*", "application/json")
                        else -> arrayOf("application/pdf")
                    }
                )
                return true
            }
        }

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false

        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.setBackgroundColor(0xFFE9D7AC.toInt())

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val uri = request.url
                if (uri.scheme == "data" || uri.scheme == "blob") return null
                if (uri.host != HOST) {
                    return WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        403,
                        "Blocked",
                        emptyMap(),
                        ByteArrayInputStream(ByteArray(0))
                    )
                }
                return loader.shouldInterceptRequest(uri)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.host == HOST) return false
                openExternal(uri)
                return true
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                runOnUiThread { recreate() }
                return true
            }
        }

        webView.addJavascriptInterface(Bridge(), "AndroidBridge")
    }

    private fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: ActivityNotFoundException) {
            return
        }
    }

    private fun handleBack(callback: OnBackPressedCallback) {
        webView.evaluateJavascript(
            "(function(){return !!(window.n88&&window.n88.back&&window.n88.back());})()"
        ) { result ->
            if (result != "true") {
                callback.isEnabled = false
                onBackPressedDispatcher.onBackPressed()
            }
        }
    }

    private fun callJs(script: String) {
        runOnUiThread { webView.evaluateJavascript(script, null) }
    }

    private fun notifyJs(event: String) {
        callJs("window.n88&&window.n88.onNative&&window.n88.onNative(" + JSONObject.quote(event) + ")")
    }

    private fun applyBars(colorHex: String, dark: Boolean) {
        val color = try {
            Color.parseColor(colorHex)
        } catch (e: IllegalArgumentException) {
            return
        }
        window.statusBarColor = color
        window.navigationBarColor = color
        webView.setBackgroundColor(color)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = !dark
        controller.isAppearanceLightNavigationBars = !dark
    }

    private fun safeFileName(raw: String): String {
        val cleaned = raw.replace(Regex("[\\\\/:*?\"<>|\\s]+"), "_").trim('_', '.')
        return cleaned.take(48).ifEmpty { "note88" }
    }

    private fun onSaveTarget(uri: Uri?) {
        val bytes = pendingPdf
        pendingPdf = null
        if (uri == null || bytes == null) {
            notifyJs("pdf-cancelled")
            return
        }
        Thread {
            try {
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                notifyJs("pdf-saved")
            } catch (e: Exception) {
                notifyJs("pdf-error")
            }
        }.start()
    }

    private fun sharePdf(bytes: ByteArray, name: String) {
        try {
            val dir = File(cacheDir, "exports")
            dir.mkdirs()
            val file = File(dir, name)
            file.writeBytes(bytes)
            val uri = FileProvider.getUriForFile(this, "$packageName.files", file)
            val send = Intent(Intent.ACTION_SEND)
                .setType("application/pdf")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            startActivity(Intent.createChooser(send, null))
        } catch (e: Exception) {
            notifyJs("pdf-error")
        }
    }

    private fun onImportPicked(uri: Uri?) {
        if (uri == null) return
        Thread {
            try {
                var name = "note"
                contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                    val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (index >= 0 && cursor.moveToFirst()) name = cursor.getString(index) ?: "note"
                }
                val text = contentResolver.openInputStream(uri)?.use { stream ->
                    val data = stream.readBytes()
                    String(data, 0, minOf(data.size, MAX_IMPORT_BYTES), Charsets.UTF_8)
                } ?: ""
                callJs(
                    "window.n88&&window.n88.onImport&&window.n88.onImport(" +
                        JSONObject.quote(name) + "," + JSONObject.quote(text) + ")"
                )
            } catch (e: Exception) {
                notifyJs("import-error")
            }
        }.start()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        pendingRoute = intent.getStringExtra(EXTRA_ROUTE)
        callJs("window.n88&&window.n88.route&&window.n88.route()")
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        callJs("window.n88&&window.n88.reload&&window.n88.reload()")
    }

    override fun onPause() {
        callJs("window.n88&&window.n88.flush&&window.n88.flush()")
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        (webView.parent as? ViewGroup)?.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    inner class Bridge {
        @JavascriptInterface
        fun loadState(): String = NoteStore.readRaw(applicationContext) ?: ""

        @JavascriptInterface
        fun saveState(json: String) {
            NoteStore.writeRaw(applicationContext, json)
            WidgetUpdater.updateAll(applicationContext)
        }

        @JavascriptInterface
        fun getLocale(): String = resources.configuration.locales.get(0).toLanguageTag()

        @JavascriptInterface
        fun getVersion(): String = try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: ""
        } catch (e: Exception) {
            ""
        }

        @JavascriptInterface
        fun consumeRoute(): String {
            val route = pendingRoute ?: ""
            pendingRoute = null
            return route
        }

        @JavascriptInterface
        fun setBars(color: String, dark: Boolean) {
            runOnUiThread { applyBars(color, dark) }
        }

        @JavascriptInterface
        fun exportPdf(payload: String, mode: String) {
            Thread {
                try {
                    val json = JSONObject(payload)
                    val bytes = PdfExporter.render(applicationContext, json)
                    val name = safeFileName(json.optString("fileName", "note88")) + ".pdf"
                    runOnUiThread {
                        if (mode == "share") {
                            sharePdf(bytes, name)
                        } else {
                            pendingPdf = bytes
                            saveLauncher.launch(name)
                        }
                    }
                } catch (e: Exception) {
                    notifyJs("pdf-error")
                }
            }.start()
        }

        @JavascriptInterface
        fun saveFile(data: String, name: String, ext: String) {
            val bytes = Base64.decode(data, Base64.DEFAULT)
            runOnUiThread {
                pendingPdf = bytes
                fileLauncher.launch(safeFileName(name) + "." + ext)
            }
        }

        @JavascriptInterface
        fun importText() {
            runOnUiThread { importLauncher.launch(arrayOf("text/*")) }
        }

        @JavascriptInterface
        fun shareText(title: String, text: String) {
            runOnUiThread {
                val send = Intent(Intent.ACTION_SEND)
                    .setType("text/plain")
                    .putExtra(Intent.EXTRA_SUBJECT, title)
                    .putExtra(Intent.EXTRA_TEXT, text)
                startActivity(Intent.createChooser(send, null))
            }
        }

        @JavascriptInterface
        fun widgetsSupported(): Boolean =
            AppWidgetManager.getInstance(applicationContext).isRequestPinAppWidgetSupported

        @JavascriptInterface
        fun requestWidget(kind: String): Boolean {
            val manager = AppWidgetManager.getInstance(applicationContext)
            if (!manager.isRequestPinAppWidgetSupported) return false
            val target: Class<*> = when (kind) {
                "note" -> NoteWidget::class.java
                "list" -> TasksListWidget::class.java
                "sticky" -> TasksStickyWidget::class.java
                "mint" -> TasksMintWidget::class.java
                "sunset" -> TasksSunsetWidget::class.java
                else -> TasksCardWidget::class.java
            }
            return manager.requestPinAppWidget(ComponentName(applicationContext, target), null, null)
        }
    }

    companion object {
        const val EXTRA_ROUTE = "route"
        private const val HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://appassets.androidplatform.net/assets/www/index.html"
        private const val MAX_IMPORT_BYTES = 2_000_000
    }
}
