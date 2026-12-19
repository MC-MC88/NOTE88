package com.mc88.note88.widget

import android.content.Context
import android.content.Intent
import android.text.SpannableString
import android.text.Spanned
import android.text.style.StrikethroughSpan
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import com.mc88.note88.R
import com.mc88.note88.data.NoteStore
import com.mc88.note88.data.TaskItem

class TasksWidgetService : RemoteViewsService() {

    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        val key = intent.getStringExtra(TasksWidgetBase.EXTRA_STYLE) ?: TasksWidgetBase.STYLE_LIST
        return TasksFactory(applicationContext, TaskStyles.byKey(key))
    }
}

class TasksFactory(
    private val context: Context,
    private val style: TaskStyle
) : RemoteViewsService.RemoteViewsFactory {

    private var items: List<TaskItem> = emptyList()

    override fun onCreate() {
        load()
    }

    override fun onDataSetChanged() {
        load()
    }

    override fun onDestroy() {
        items = emptyList()
    }

    override fun getCount(): Int = items.size

    override fun getViewAt(position: Int): RemoteViews {
        val views = RemoteViews(context.packageName, style.itemLayout)
        if (position !in items.indices) return views
        val task = items[position]
        val label = SpannableString(task.text)
        if (task.done) {
            label.setSpan(StrikethroughSpan(), 0, label.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
        views.setTextViewText(R.id.wi_txt, label)
        views.setTextColor(R.id.wi_txt, if (task.done) style.textDone else style.textOn)
        views.setImageViewResource(R.id.wi_chk, if (task.done) style.checkOn else style.checkOff)
        val fill = Intent().putExtra(TasksWidgetBase.EXTRA_ID, task.id)
        views.setOnClickFillInIntent(R.id.wi_root, fill)
        return views
    }

    override fun getLoadingView(): RemoteViews? = null

    override fun getViewTypeCount(): Int = 1

    override fun getItemId(position: Int): Long = items.getOrNull(position)?.id?.hashCode()?.toLong() ?: position.toLong()

    override fun hasStableIds(): Boolean = true

    private fun load() {
        val snapshot = NoteStore.snapshot(context)
        items = snapshot.tasks.filter { !it.done } + snapshot.tasks.filter { it.done }
    }
}
