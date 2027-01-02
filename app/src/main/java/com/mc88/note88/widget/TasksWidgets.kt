package com.mc88.note88.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import com.mc88.note88.R
import com.mc88.note88.data.NoteStore

class TaskStyle(
    val key: String,
    val layout: Int,
    val itemLayout: Int,
    val textOn: Int,
    val textDone: Int,
    val checkOn: Int,
    val checkOff: Int
)

object TaskStyles {
    val LIST = TaskStyle(
        TasksWidgetBase.STYLE_LIST,
        R.layout.widget_tasks_list,
        R.layout.widget_task_item_list,
        0xFF2C2C2C.toInt(),
        0xFFA0A0A0.toInt(),
        R.drawable.ic_wl_on,
        R.drawable.ic_wl_off
    )
    val STICKY = TaskStyle(
        TasksWidgetBase.STYLE_STICKY,
        R.layout.widget_tasks_sticky,
        R.layout.widget_task_item_sticky,
        0xFF3D3722.toInt(),
        0xFF8A7F4E.toInt(),
        R.drawable.ic_ws_on,
        R.drawable.ic_ws_off
    )
    val CARD = TaskStyle(
        TasksWidgetBase.STYLE_CARD,
        R.layout.widget_tasks_card,
        R.layout.widget_task_item_card,
        0xFFE8EAF0.toInt(),
        0xFF6B7280.toInt(),
        R.drawable.ic_w_check_on,
        R.drawable.ic_w_check_off
    )

    val MINT = TaskStyle(
        TasksWidgetBase.STYLE_MINT,
        R.layout.widget_tasks_mint,
        R.layout.widget_task_item_mint,
        0xFF0F3B2E.toInt(),
        0xFF6E9C8B.toInt(),
        R.drawable.ic_ws_on,
        R.drawable.ic_ws_off
    )
    val SUNSET = TaskStyle(
        TasksWidgetBase.STYLE_SUNSET,
        R.layout.widget_tasks_sunset,
        R.layout.widget_task_item_sunset,
        0xFFFFE9DF.toInt(),
        0xFF8F6A5E.toInt(),
        R.drawable.ic_w_check_on,
        R.drawable.ic_w_check_off
    )

    fun byKey(key: String): TaskStyle = when (key) {
        TasksWidgetBase.STYLE_STICKY -> STICKY
        TasksWidgetBase.STYLE_CARD -> CARD
        TasksWidgetBase.STYLE_MINT -> MINT
        TasksWidgetBase.STYLE_SUNSET -> SUNSET
        else -> LIST
    }
}

abstract class TasksWidgetBase : AppWidgetProvider() {

    abstract val style: TaskStyle

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        render(context, appWidgetManager, appWidgetIds, javaClass, style)
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_TOGGLE) {
            val id = intent.getStringExtra(EXTRA_ID)
            if (!id.isNullOrEmpty()) NoteStore.toggleTask(context, id)
            WidgetUpdater.updateAll(context)
            return
        }
        super.onReceive(context, intent)
    }

    companion object {
        const val ACTION_TOGGLE = "com.mc88.note88.action.TOGGLE_TASK"
        const val EXTRA_ID = "task_id"
        const val EXTRA_STYLE = "style_key"
        const val STYLE_LIST = "list"
        const val STYLE_STICKY = "sticky"
        const val STYLE_CARD = "card"
        const val STYLE_MINT = "mint"
        const val STYLE_SUNSET = "sunset"

        private fun togglePending(context: Context, provider: Class<*>, key: String): PendingIntent {
            val intent = Intent(context, provider).setAction(ACTION_TOGGLE)
            return PendingIntent.getBroadcast(
                context,
                key.hashCode(),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
            )
        }

        fun render(context: Context, manager: AppWidgetManager, ids: IntArray, provider: Class<*>, style: TaskStyle) {
            val snapshot = NoteStore.snapshot(context)
            val localized = WidgetUpdater.localized(context, snapshot.lang)
            val active = snapshot.tasks.filter { !it.done }
            val ordered = active + snapshot.tasks.filter { it.done }
            val views = RemoteViews(context.packageName, style.layout)

            views.setTextViewText(R.id.wt_title, localized.getString(R.string.widget_tasks_title))
            views.setTextViewText(R.id.wt_count, localized.getString(R.string.widget_tasks_left, active.size))
            views.setOnClickPendingIntent(R.id.wt_add, WidgetUpdater.openApp(context, "add_task"))
            views.setOnClickPendingIntent(R.id.wt_title, WidgetUpdater.openApp(context, "tasks"))

            if (ordered.isEmpty()) {
                views.setViewVisibility(R.id.wt_empty, View.VISIBLE)
                views.setViewVisibility(R.id.wt_list, View.GONE)
                views.setTextViewText(R.id.wt_empty, localized.getString(R.string.widget_tasks_empty))
            } else {
                views.setViewVisibility(R.id.wt_empty, View.GONE)
                views.setViewVisibility(R.id.wt_list, View.VISIBLE)
            }

            for (id in ids) {
                val service = Intent(context, TasksWidgetService::class.java)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                    .putExtra(EXTRA_STYLE, style.key)
                service.data = Uri.parse(service.toUri(Intent.URI_INTENT_SCHEME))
                views.setRemoteAdapter(R.id.wt_list, service)
                views.setPendingIntentTemplate(R.id.wt_list, togglePending(context, provider, style.key))
                manager.updateAppWidget(id, views)
            }
            manager.notifyAppWidgetViewDataChanged(ids, R.id.wt_list)
        }
    }
}

class TasksListWidget : TasksWidgetBase() {
    override val style: TaskStyle = TaskStyles.LIST
}

class TasksStickyWidget : TasksWidgetBase() {
    override val style: TaskStyle = TaskStyles.STICKY
}

class TasksCardWidget : TasksWidgetBase() {
    override val style: TaskStyle = TaskStyles.CARD
}

class TasksMintWidget : TasksWidgetBase() {
    override val style: TaskStyle = TaskStyles.MINT
}

class TasksSunsetWidget : TasksWidgetBase() {
    override val style: TaskStyle = TaskStyles.SUNSET
}
