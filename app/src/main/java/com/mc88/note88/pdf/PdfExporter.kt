package com.mc88.note88.pdf

import android.content.Context
import android.graphics.BitmapFactory
import android.graphics.RectF
import android.util.Base64
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

object PdfExporter {
    private const val PAGE_W = 595
    private const val PAGE_H = 842
    private const val MARGIN = 54f
    private const val TOP = 78f
    private const val BOTTOM = 62f

    private val FONT_FILES = mapOf(
        "unifraktur" to "unifrakturmaguntia-400.ttf",
        "unifrakturcook" to "unifrakturcook-700.ttf",
        "pirata" to "pirataone-400.ttf",
        "grenze" to "grenzegotisch-400.ttf",
        "medieval" to "medievalsharp-400.ttf",
        "cinzel" to "cinzeldecorative-400.ttf",
        "fell" to "imfellenglish-400.ttf",
        "amiri" to "amiri-400.ttf",
        "cairo" to "cairo-400.ttf"
    )

    private class Look(
        val ink: Int,
        val soft: Int,
        val accent: Int,
        val paper: Int,
        val rtl: Boolean,
        val face: Typeface
    )

    private class Entry(val layout: StaticLayout, val done: Boolean)

    fun render(context: Context, payload: JSONObject): ByteArray {
        val document = PdfDocument()
        try {
            if (payload.optString("kind") == "tasks") {
                renderTasks(context, document, payload)
            } else {
                renderNote(context, document, payload)
            }
            val out = ByteArrayOutputStream()
            document.writeTo(out)
            return out.toByteArray()
        } finally {
            document.close()
        }
    }

    private fun typeface(context: Context, id: String): Typeface {
        val file = FONT_FILES[id] ?: return Typeface.SERIF
        return try {
            Typeface.createFromAsset(context.assets, "fonts/$file")
        } catch (e: Exception) {
            Typeface.SERIF
        }
    }

    private fun parseColor(value: String, fallback: Int): Int =
        try {
            Color.parseColor(value)
        } catch (e: IllegalArgumentException) {
            fallback
        }

    private fun buildLook(context: Context, payload: JSONObject): Look {
        val colors = payload.optJSONObject("colors")
        return Look(
            ink = parseColor(colors?.optString("ink") ?: "", 0xFF3A2916.toInt()),
            soft = parseColor(colors?.optString("soft") ?: "", 0xFF7A6242.toInt()),
            accent = parseColor(colors?.optString("accent") ?: "", 0xFF8A5A24.toInt()),
            paper = parseColor(colors?.optString("paper") ?: "", 0xFFF4E8C9.toInt()),
            rtl = payload.optBoolean("rtl", false),
            face = typeface(context, payload.optString("font", "plain"))
        )
    }

    private fun buildLayout(text: CharSequence, paint: TextPaint, width: Int, spacing: Float): StaticLayout =
        StaticLayout.Builder.obtain(text, 0, text.length, paint, width)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(0f, spacing)
            .setIncludePad(false)
            .build()

    private fun textPaint(color: Int, size: Float, face: Typeface): TextPaint {
        val paint = TextPaint(Paint.ANTI_ALIAS_FLAG)
        paint.color = color
        paint.textSize = size
        paint.typeface = face
        return paint
    }

    private fun drawChrome(canvas: Canvas, look: Look, brand: String, date: String, copyright: String, index: Int, count: Int) {
        canvas.drawColor(look.paper)
        val small = textPaint(look.soft, 9.5f, Typeface.SANS_SERIF)
        val brandWidth = small.measureText(brand)
        val dateWidth = small.measureText(date)
        if (look.rtl) {
            canvas.drawText(brand, PAGE_W - MARGIN - brandWidth, 40f, small)
            canvas.drawText(date, MARGIN, 40f, small)
        } else {
            canvas.drawText(brand, MARGIN, 40f, small)
            canvas.drawText(date, PAGE_W - MARGIN - dateWidth, 40f, small)
        }
        val rule = Paint(Paint.ANTI_ALIAS_FLAG)
        rule.color = look.accent
        rule.alpha = 90
        rule.strokeWidth = 0.8f
        canvas.drawLine(MARGIN, 48f, PAGE_W - MARGIN, 48f, rule)
        val footer = "${index + 1} / $count"
        canvas.drawText(footer, (PAGE_W - small.measureText(footer)) / 2f, PAGE_H - 34f, small)
        if (copyright.isNotEmpty()) {
            val tiny = textPaint(look.soft, 8f, Typeface.SANS_SERIF)
            canvas.drawText(copyright, (PAGE_W - tiny.measureText(copyright)) / 2f, PAGE_H - 20f, tiny)
        }
    }

    private fun stamp(canvas: Canvas, payload: JSONObject, last: Boolean) {
        val mark = payload.optString("watermark")
        if (mark.isNotEmpty()) {
            val paint = textPaint(Color.argb(40, 128, 128, 128), 60f, Typeface.DEFAULT_BOLD)
            paint.textAlign = Paint.Align.CENTER
            val wide = paint.measureText(mark)
            if (wide > 600f) paint.textSize = 60f * 600f / wide
            canvas.save()
            canvas.rotate(-45f, PAGE_W / 2f, PAGE_H / 2f)
            canvas.drawText(mark, PAGE_W / 2f, PAGE_H / 2f, paint)
            canvas.restore()
        }
        val sign = payload.optString("sign")
        if (!last || sign.isEmpty()) return
        val data = Base64.decode(sign.substringAfter(','), Base64.DEFAULT)
        val image = BitmapFactory.decodeByteArray(data, 0, data.size) ?: return
        val x = payload.optDouble("sx").toFloat() * PAGE_W
        val y = payload.optDouble("sy").toFloat() * PAGE_H
        canvas.drawBitmap(image, null, RectF(x, y, x + 0.3f * PAGE_W, y + 0.1f * PAGE_W), null)
    }

    private fun drawRule(canvas: Canvas, look: Look, y: Float) {
        val rule = Paint(Paint.ANTI_ALIAS_FLAG)
        rule.color = look.accent
        rule.alpha = 120
        rule.strokeWidth = 0.9f
        canvas.drawLine(MARGIN, y, PAGE_W - MARGIN, y, rule)
    }

    private fun paginate(layout: StaticLayout, firstAvailable: Int, available: Int): List<IntArray> {
        val pages = ArrayList<IntArray>()
        val lines = layout.lineCount
        if (lines == 0) {
            pages.add(intArrayOf(0, 0))
            return pages
        }
        var line = 0
        var limit = firstAvailable
        while (line < lines) {
            val top = layout.getLineTop(line)
            var end = line
            while (end < lines && layout.getLineBottom(end) - top <= limit) end++
            if (end == line) end = line + 1
            pages.add(intArrayOf(line, end))
            line = end
            limit = available
        }
        return pages
    }

    private fun drawSlice(canvas: Canvas, layout: StaticLayout, range: IntArray, y: Float, width: Float) {
        if (range[1] <= range[0]) return
        val top = layout.getLineTop(range[0])
        val bottom = layout.getLineBottom(range[1] - 1)
        canvas.save()
        canvas.translate(MARGIN, y)
        canvas.clipRect(0f, 0f, width, (bottom - top).toFloat())
        canvas.translate(0f, -top.toFloat())
        layout.draw(canvas)
        canvas.restore()
    }

    private fun renderNote(context: Context, document: PdfDocument, payload: JSONObject) {
        val look = buildLook(context, payload)
        val brand = payload.optString("brand", "NOTE88")
        val copyright = payload.optString("copyright")
        val date = payload.optString("date")
        val title = payload.optString("title").trim()
        val body = payload.optString("body")
        val width = (PAGE_W - 2 * MARGIN).toInt()

        val titlePaint = textPaint(look.ink, 26f, look.face)
        val bodyPaint = textPaint(look.ink, payload.optDouble("bodySize", 14.0).toFloat(), look.face)
        val titleLayout = if (title.isEmpty()) null else buildLayout(title, titlePaint, width, 1.2f)
        val bodyLayout = buildLayout(if (body.isEmpty()) " " else body, bodyPaint, width, 1.4f)

        val titleBlock = if (titleLayout == null) 0f else titleLayout.height + 22f
        val firstAvailable = (PAGE_H - BOTTOM - TOP - titleBlock).toInt()
        val available = (PAGE_H - BOTTOM - TOP).toInt()
        val ranges = paginate(bodyLayout, firstAvailable, available)

        ranges.forEachIndexed { index, range ->
            val page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_W, PAGE_H, index + 1).create())
            val canvas = page.canvas
            drawChrome(canvas, look, brand, date, copyright, index, ranges.size)
            var y = TOP
            if (index == 0 && titleLayout != null) {
                canvas.save()
                canvas.translate(MARGIN, y)
                titleLayout.draw(canvas)
                canvas.restore()
                y += titleLayout.height + 8f
                drawRule(canvas, look, y)
                y += 14f
            }
            drawSlice(canvas, bodyLayout, range, y, width.toFloat())
            stamp(canvas, payload, index == ranges.size - 1)
            document.finishPage(page)
        }
    }

    private fun drawCheck(canvas: Canvas, look: Look, x: Float, y: Float, done: Boolean) {
        val box = Paint(Paint.ANTI_ALIAS_FLAG)
        box.style = Paint.Style.STROKE
        box.strokeWidth = 1.4f
        box.color = look.accent
        canvas.drawRoundRect(x, y, x + 13f, y + 13f, 3f, 3f, box)
        if (done) {
            val fill = Paint(Paint.ANTI_ALIAS_FLAG)
            fill.style = Paint.Style.FILL
            fill.color = look.accent
            canvas.drawRoundRect(x, y, x + 13f, y + 13f, 3f, 3f, fill)
            val tick = Paint(Paint.ANTI_ALIAS_FLAG)
            tick.style = Paint.Style.STROKE
            tick.strokeWidth = 1.8f
            tick.strokeCap = Paint.Cap.ROUND
            tick.strokeJoin = Paint.Join.ROUND
            tick.color = look.paper
            val path = Path()
            path.moveTo(x + 3f, y + 6.8f)
            path.lineTo(x + 5.8f, y + 9.6f)
            path.lineTo(x + 10.2f, y + 3.8f)
            canvas.drawPath(path, tick)
        }
    }

    private fun renderTasks(context: Context, document: PdfDocument, payload: JSONObject) {
        val look = buildLook(context, payload)
        val brand = payload.optString("brand", "NOTE88")
        val copyright = payload.optString("copyright")
        val date = payload.optString("date")
        val title = payload.optString("title")
        val summary = payload.optString("summary")
        val width = (PAGE_W - 2 * MARGIN).toInt()
        val textWidth = (PAGE_W - 2 * MARGIN - 26f).toInt()

        val titleLayout = buildLayout(if (title.isEmpty()) " " else title, textPaint(look.ink, 26f, look.face), width, 1.2f)
        val summaryLayout = buildLayout(if (summary.isEmpty()) " " else summary, textPaint(look.soft, 12f, Typeface.SANS_SERIF), width, 1.2f)
        val open = textPaint(look.ink, 14f, look.face)
        val closed = textPaint(look.soft, 14f, look.face)
        closed.isStrikeThruText = true

        val items = payload.optJSONArray("items") ?: JSONArray()
        val entries = ArrayList<Entry>()
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: continue
            val done = item.optBoolean("done")
            val text = item.optString("text").ifEmpty { " " }
            entries.add(Entry(buildLayout(text, if (done) closed else open, textWidth, 1.25f), done))
        }

        val headBlock = titleLayout.height + summaryLayout.height + 34f
        val pages = ArrayList<List<Entry>>()
        var current = ArrayList<Entry>()
        var used = 0f
        var limit = PAGE_H - BOTTOM - TOP - headBlock
        for (entry in entries) {
            val height = entry.layout.height + 14f
            if (used + height > limit && current.isNotEmpty()) {
                pages.add(current)
                current = ArrayList()
                used = 0f
                limit = PAGE_H - BOTTOM - TOP
            }
            current.add(entry)
            used += height
        }
        pages.add(current)

        pages.forEachIndexed { index, list ->
            val page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_W, PAGE_H, index + 1).create())
            val canvas = page.canvas
            drawChrome(canvas, look, brand, date, copyright, index, pages.size)
            var y = TOP
            if (index == 0) {
                canvas.save()
                canvas.translate(MARGIN, y)
                titleLayout.draw(canvas)
                canvas.restore()
                y += titleLayout.height + 6f
                canvas.save()
                canvas.translate(MARGIN, y)
                summaryLayout.draw(canvas)
                canvas.restore()
                y += summaryLayout.height + 10f
                drawRule(canvas, look, y)
                y += 18f
            }
            for (entry in list) {
                val boxX = if (look.rtl) PAGE_W - MARGIN - 13f else MARGIN
                val textX = if (look.rtl) MARGIN else MARGIN + 26f
                drawCheck(canvas, look, boxX, y + 2f, entry.done)
                canvas.save()
                canvas.translate(textX, y)
                entry.layout.draw(canvas)
                canvas.restore()
                y += entry.layout.height + 14f
            }
            stamp(canvas, payload, index == pages.size - 1)
            document.finishPage(page)
        }
    }
}
