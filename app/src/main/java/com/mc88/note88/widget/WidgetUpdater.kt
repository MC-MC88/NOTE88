package com.mc88.note88.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import com.mc88.note88.MainActivity
import java.util.Locale

object WidgetUpdater {
    fun updateAll(context: Context) {
        val app = context.applicationContext
        val manager = AppWidgetManager.getInstance(app)
        val providers = listOf<Pair<Class<out TasksWidgetBase>, TaskStyle>>(
            TasksListWidget::class.java to TaskStyles.LIST,
            TasksStickyWidget::class.java to TaskStyles.STICKY,
            TasksCardWidget::class.java to TaskStyles.CARD,
            TasksMintWidget::class.java to TaskStyles.MINT,
            TasksSunsetWidget::class.java to TaskStyles.SUNSET
        )
        for ((provider, style) in providers) {
            val ids = manager.getAppWidgetIds(ComponentName(app, provider))
            if (ids.isNotEmpty()) TasksWidgetBase.render(app, manager, ids, provider, style)
        }
        val noteIds = manager.getAppWidgetIds(ComponentName(app, NoteWidget::class.java))
        if (noteIds.isNotEmpty()) NoteWidget.render(app, manager, noteIds)
    }

    fun localized(context: Context, lang: String): Context {
        if (lang.isBlank() || lang == "auto") return context
        val config = Configuration(context.resources.configuration)
        config.setLocale(Locale.forLanguageTag(lang))
        return context.createConfigurationContext(config)
    }

    fun openApp(context: Context, route: String): PendingIntent {
        val intent = Intent(context, MainActivity::class.java)
            .putExtra(MainActivity.EXTRA_ROUTE, route)
            .setData(Uri.parse("note88://open/" + Uri.encode(route)))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        return PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
