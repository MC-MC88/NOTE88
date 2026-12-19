package com.mc88.note88.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

data class TaskItem(val id: String, val text: String, val done: Boolean)

data class NoteItem(
    val id: String,
    val title: String,
    val body: String,
    val updated: Long,
    val pinned: Boolean
)

data class Snapshot(
    val tasks: List<TaskItem>,
    val notes: List<NoteItem>,
    val lang: String,
    val theme: String
)

object NoteStore {
    private const val FILE_NAME = "state.json"
    private val lock = Any()

    private fun stateFile(context: Context): File = File(context.filesDir, FILE_NAME)

    fun readRaw(context: Context): String? = synchronized(lock) {
        val file = stateFile(context)
        if (file.exists()) file.readText(Charsets.UTF_8) else null
    }

    fun writeRaw(context: Context, json: String) {
        synchronized(lock) {
            val file = stateFile(context)
            val temp = File(context.filesDir, "$FILE_NAME.tmp")
            temp.writeText(json, Charsets.UTF_8)
            if (!temp.renameTo(file)) {
                file.writeText(json, Charsets.UTF_8)
                temp.delete()
            }
        }
    }

    fun snapshot(context: Context): Snapshot {
        val raw = readRaw(context) ?: return Snapshot(emptyList(), emptyList(), "auto", "parchment")
        return try {
            val root = JSONObject(raw)
            val tasks = ArrayList<TaskItem>()
            val taskArray = root.optJSONArray("tasks") ?: JSONArray()
            for (i in 0 until taskArray.length()) {
                val item = taskArray.optJSONObject(i) ?: continue
                tasks.add(TaskItem(item.optString("id"), item.optString("text"), item.optBoolean("done")))
            }
            val notes = ArrayList<NoteItem>()
            val noteArray = root.optJSONArray("notes") ?: JSONArray()
            for (i in 0 until noteArray.length()) {
                val item = noteArray.optJSONObject(i) ?: continue
                notes.add(
                    NoteItem(
                        item.optString("id"),
                        item.optString("title"),
                        item.optString("body"),
                        item.optLong("updated"),
                        item.optBoolean("pinned")
                    )
                )
            }
            val prefs = root.optJSONObject("prefs")
            val lang = prefs?.optString("lang", "auto") ?: "auto"
            val theme = prefs?.optString("theme", "parchment") ?: "parchment"
            Snapshot(tasks, notes, lang, theme)
        } catch (e: Exception) {
            Snapshot(emptyList(), emptyList(), "auto", "parchment")
        }
    }

    fun toggleTask(context: Context, id: String): Boolean = synchronized(lock) {
        val raw = readRaw(context) ?: return@synchronized false
        try {
            val root = JSONObject(raw)
            val tasks = root.optJSONArray("tasks") ?: return@synchronized false
            var changed = false
            for (i in 0 until tasks.length()) {
                val item = tasks.optJSONObject(i) ?: continue
                if (item.optString("id") == id) {
                    item.put("done", !item.optBoolean("done"))
                    changed = true
                    break
                }
            }
            if (changed) writeRaw(context, root.toString())
            changed
        } catch (e: Exception) {
            false
        }
    }
}
