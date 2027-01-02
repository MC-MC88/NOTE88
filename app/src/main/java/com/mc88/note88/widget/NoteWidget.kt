package com.mc88.note88.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.view.View
import android.widget.RemoteViews
import com.mc88.note88.R
import com.mc88.note88.data.NoteStore
import java.text.DateFormat
import java.util.Date

class NoteWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        render(context, appWidgetManager, appWidgetIds)
    }

    companion object {
        private val DARK_THEMES = setOf("midnight", "amoled", "forest", "copper", "royal")

        fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
            val snapshot = NoteStore.snapshot(context)
            val localized = WidgetUpdater.localized(context, snapshot.lang)
            val note = snapshot.notes.firstOrNull { it.pinned } ?: snapshot.notes.maxByOrNull { it.updated }
            val views = RemoteViews(context.packageName, R.layout.widget_note)

            val dark = snapshot.theme in DARK_THEMES
            views.setInt(
                R.id.wn_root,
                "setBackgroundResource",
                if (dark) R.drawable.widget_bg_note_dark else R.drawable.widget_bg_note
            )
            views.setTextColor(R.id.wn_title, if (dark) 0xFFE6E9F2.toInt() else 0xFF3A2916.toInt())
            views.setTextColor(R.id.wn_body, if (dark) 0xFFB4BBD0.toInt() else 0xFF5A4630.toInt())
            views.setTextColor(R.id.wn_date, if (dark) 0xFF8B93A8.toInt() else 0xFF7A6242.toInt())
            views.setOnClickPendingIntent(R.id.wn_new, WidgetUpdater.openApp(context, "new_note"))

            if (note == null) {
                views.setTextViewText(R.id.wn_title, localized.getString(R.string.widget_note_label))
                views.setTextViewText(R.id.wn_body, localized.getString(R.string.widget_note_empty))
                views.setTextViewText(R.id.wn_date, "")
                views.setViewVisibility(R.id.wn_date, View.GONE)
                views.setOnClickPendingIntent(R.id.wn_root, WidgetUpdater.openApp(context, "notes"))
            } else {
                val firstLine = note.body.lineSequence().firstOrNull { it.isNotBlank() }?.trim()
                val title = note.title.trim().ifEmpty {
                    firstLine ?: localized.getString(R.string.widget_note_untitled)
                }
                val body = note.body.trim().take(600)
                val locale = localized.resources.configuration.locales.get(0)
                views.setTextViewText(R.id.wn_title, title)
                views.setTextViewText(R.id.wn_body, body)
                views.setTextViewText(
                    R.id.wn_date,
                    DateFormat.getDateInstance(DateFormat.MEDIUM, locale).format(Date(note.updated))
                )
                views.setViewVisibility(R.id.wn_date, View.VISIBLE)
                views.setOnClickPendingIntent(R.id.wn_root, WidgetUpdater.openApp(context, "note:" + note.id))
            }

            manager.updateAppWidget(ids, views)
        }
    }
}
