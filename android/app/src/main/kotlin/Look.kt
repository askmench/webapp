// How the app looks: the colors of its site, the pictures and icons of entities, and the few pieces every screen is made of. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.io.File
import java.security.MessageDigest
import android.text.format.DateFormat
import java.time.*
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** The colors of a site, each as it looks on a light page and on a dark one: Mench says them (@Colors) */
data class Look(val name: String = "", val logo: String = "", val colors: Map<String, Pair<Color, Color>> = emptyMap(), val policy: String = "") {
    fun of(name: String, dark: Boolean): Color = colors[name]?.let { if (dark) it.second else it.first } ?: when (name) { "bg", "paper" -> if (dark) Color(0xFF101214) else Color.White; "line", "soft", "hover" -> if (dark) Color(0xFF24272B) else Color(0xFFF0F1F3); else -> if (dark) Color.White else Color.Black }
    companion object {
        fun of(site: Obj) = Look(site["name"].text(), site["logo"].text(), site["colors"].obj().mapNotNull { (k, v) -> val l = v.list().mapNotNull { hex(it.text()) }; if (l.isEmpty()) null else k to (l[0] to l.last()) }.toMap(), site["policy"].text())
        fun hex(s: String): Color? { val h = s.removePrefix("#").let { if (it.length == 3) it.map { c -> "$c$c" }.joinToString("") else it }; return h.toLongOrNull(16)?.takeIf { h.length == 6 }?.let { Color(0xFF000000 or it) } }
    }
}
@Composable fun ink(name: String): Color = Phone.look.of(name, isSystemInDarkTheme())

@Composable fun Dressed(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme(); val l = Phone.look; fun c(n: String) = l.of(n, dark)
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(primary = c("ink"), onPrimary = c("bg"), secondary = c("blue"), onSecondary = Color.White, background = c("bg"), onBackground = c("ink"), surface = c("bg"), onSurface = c("ink"), surfaceVariant = c("soft"), onSurfaceVariant = c("muted"),
        outline = c("line"), outlineVariant = c("line"), error = c("red"), secondaryContainer = c("hover"), onSecondaryContainer = c("ink"), surfaceContainer = c("bg"), surfaceContainerHigh = c("soft"), surfaceContainerLow = c("bg"), surfaceContainerHighest = c("soft"))
    MaterialTheme(colorScheme = scheme, content = content)
}

/** say(…) as every screen says it */
@Composable fun said(key: String, vararg v: Any): String { Phone.words; return Phone.say(key, *v) }

/* ---------- pictures and icons ---------- */
/** The pictures this phone has shown before: they show again without a signal */
object Pictures {
    private val held = object : LruCache<String, Bitmap>(24 * 1024 * 1024) { override fun sizeOf(key: String, value: Bitmap) = value.byteCount }
    private val folder get() = File(Phone.context.cacheDir, "pictures").apply { mkdirs() }
    private fun fileOf(url: String) = File(folder, MessageDigest.getInstance("SHA-256").digest(url.encodeToByteArray()).joinToString("") { "%02x".format(it) })
    fun keep(url: String, file: File) { if (url.isNotEmpty()) file.copyTo(fileOf(url), true) }
    fun clear() { held.evictAll(); folder.deleteRecursively() }
    suspend fun load(url: String, wide: Int): Bitmap? = held.get("$url $wide") ?: withContext(Dispatchers.IO) {
        try {
            val f = if (url.startsWith("/data/") || url.startsWith("/storage/")) File(url) else fileOf(url).also { if (!it.exists()) Phone.site.picture(url, it) }
            val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeFile(f.path, size); var by = 1; while (size.outWidth / (by * 2) >= wide) by *= 2
            BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = by })?.also { held.put("$url $wide", it) }
        } catch (e: Exception) { null }
    }
}
@Composable fun Picture(url: String, modifier: Modifier = Modifier, wide: Int = 1080, scale: ContentScale = ContentScale.Crop, says: String? = null) {
    val picture by produceState<Bitmap?>(null, url) { value = withContext(Dispatchers.Main) { Pictures.load(url, wide) } }
    Box(modifier.background(ink("soft"))) { picture?.let { Image(it.asImageBitmap(), says, Modifier.matchParentSize(), contentScale = scale) } }
}

/** The free icons of Font Awesome (shared/icons.txt): a name → its letter in the font, and which weights have it */
object Icons {
    private val all by lazy { Phone.context.assets.open("icons.txt").bufferedReader().useLines { l -> l.map { it.split(' ') }.filter { it.size == 3 }.associate { it[0] to (String(Character.toChars(it[1].toInt(16))) to it[2]) } } }
    val regular by lazy { FontFamily(Font("fa-regular-400.ttf", Phone.context.assets)) }
    val solid by lazy { FontFamily(Font("fa-solid-900.ttf", Phone.context.assets, FontWeight.Black)) }
    /** the letter and the font of an icon as Mench writes it: "far fa-square-check" */
    fun of(cover: String): Pair<String, Boolean>? { val c = cover.split(' '); return c.firstNotNullOfOrNull { all[it.removePrefix("fa-").takeIf { _ -> it.startsWith("fa-") }] }?.let { (letter, has) -> letter to ("s" in has && ("far" !in c || "r" !in has)) } }
}
@Composable fun Icon(cover: String, size: TextUnit = 20.sp, color: Color = LocalContentColor.current, modifier: Modifier = Modifier) {
    val i = Icons.of(cover.ifEmpty { "far fa-circle" }) ?: Icons.of("far fa-circle")!!
    Text(i.first, modifier.semantics { contentDescription = "" }, color = color, fontSize = size, fontFamily = if (i.second) Icons.solid else Icons.regular, lineHeight = size)
}
/** what an entity wears: a photo, an icon or an emoji. People are round, everything else is square */
@Composable fun Cover(u: Entity?, size: Dp = 40.dp, round: Boolean = false) {
    val c = u?.cover ?: ""; val shape = if (round) CircleShape else RoundedCornerShape(size / 5)
    Box(Modifier.size(size).clip(shape).background(ink("soft")), contentAlignment = Alignment.Center) {
        when {
            c.startsWith("http") || c.startsWith("/") -> Picture(c, Modifier.fillMaxSize(), 200)
            c.contains("fa-") -> Icon(c, (size.value * 0.5f).sp, ink("ink"))
            c.isNotEmpty() -> Text(c, fontSize = (size.value * 0.52f).sp)
            else -> Text(u?.name?.take(1)?.uppercase() ?: "", fontSize = (size.value * 0.45f).sp, fontWeight = FontWeight.Bold)
        }
    }
}

/* ---------- pieces ---------- */
/** words as they are read: a web address opens, and **what stands so** is bold */
@Composable fun Words(text: String, modifier: Modifier = Modifier, color: Color = LocalContentColor.current, size: TextUnit = 16.sp, lines: Int = Int.MAX_VALUE) {
    val link = ink("blue"); val open = LocalUriHandler.current
    val rich = remember(text, link) { buildAnnotatedString {
        text.split("**").let { if (it.size % 2 == 0) listOf(text) else it }.forEachIndexed { i, part ->
            pushStyle(SpanStyle(fontWeight = if (i % 2 == 1) FontWeight.Bold else null)); var at = 0
            for (m in Regex("(https?://|www\\.)[^\\s<>\"]*[^\\s<>\".,;:!?)\\]}]").findAll(part)) {
                append(part.substring(at, m.range.first)); pushLink(LinkAnnotation.Clickable("web", TextLinkStyles(SpanStyle(color = link, textDecoration = TextDecoration.Underline))) { open.openUri(if (m.value.startsWith("www")) "https://" + m.value else m.value) }); append(m.value.removePrefix("https://").removePrefix("http://")); pop(); at = m.range.last + 1
            }
            append(part.substring(at)); pop()
        }
    } }
    Text(rich, modifier, color = color, fontSize = size, lineHeight = size * 1.4f, maxLines = lines, overflow = TextOverflow.Ellipsis)
}
@Composable fun Quiet(text: String, modifier: Modifier = Modifier, lines: Int = 1) = Text(text, modifier, color = ink("muted"), fontSize = 14.sp, maxLines = lines, overflow = TextOverflow.Ellipsis)
@Composable fun Head(text: String, modifier: Modifier = Modifier, color: Color = ink("ink")) = Text(text, modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 6.dp), color = color, fontSize = 15.sp, fontWeight = FontWeight.Bold)
@Composable fun Main(text: String, modifier: Modifier = Modifier, on: Boolean = true, press: () -> Unit) = Button(press, modifier.heightIn(min = 52.dp), enabled = on, shape = RoundedCornerShape(12.dp)) { Text(text, fontSize = 17.sp, fontWeight = FontWeight.SemiBold) }
@Composable fun Other(text: String, modifier: Modifier = Modifier, press: () -> Unit) = OutlinedButton(press, modifier.heightIn(min = 52.dp), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { Text(text, fontSize = 17.sp, color = ink("ink")) }
@Composable fun Rule() = HorizontalDivider(color = ink("line"), thickness = 1.dp)
/** a line that is pressed whole */
fun Modifier.pressed(press: () -> Unit) = this.clickable(role = Role.Button, onClick = press)
@Composable fun Boxed(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) = Column(modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, ink("line"), RoundedCornerShape(12.dp)).padding(14.dp), content = content)
@Composable fun Nothing(text: String) = Box(Modifier.fillMaxWidth().padding(48.dp), contentAlignment = Alignment.Center) { Text(text, color = ink("muted"), fontSize = 16.sp) }

/* ---------- days and hours, in the words of the phone ---------- */
object Say {
    fun hour(h: LocalTime): String = h.format(DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT))
    // (a day in the order its language says it)
    private fun of(parts: String) = DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(Locale.getDefault(), parts))
    fun day(d: LocalDate, today: LocalDate = LocalDate.now(), short: Boolean = false): String = when (d) { today -> Phone.say("today"); today.plusDays(1) -> Phone.say("tomorrow"); today.minusDays(1) -> Phone.say("yesterday"); else -> d.format(of((if (short) "EEEMMMd" else "EEEEMMMMd") + if (d.year == today.year) "" else "y")) }
    fun at(m: Moment): String = day(m.day, short = true) + (m.hour?.let { ", " + hour(it) } ?: "")
    /** when a task is, in one line: a day with its hours, or from one to another. Where only its beginning or its end is said, which of them it is */
    fun whole(w: World, t: Task): String { val a = t.start; val b = t.due
        return if (a != null && b != null) { if (a.day == b.day) listOf(day(a.day), span(t)).filter { it.isNotEmpty() }.joinToString(", ") else at(a) + " – " + at(b) } else (a ?: b)?.let { listOf(w.name(w.held.key(if (a != null) "start" else "due")), at(it)).filter { x -> x.isNotEmpty() }.joinToString(": ") } ?: "" }
    /** when something was said: the hour today, the day before that */
    fun ago(time: String): String = try { val t = Instant.parse(time).atZone(ZoneId.systemDefault()); if (t.toLocalDate() == LocalDate.now()) hour(t.toLocalTime()) else t.format(of("MMMd")) } catch (e: Exception) { "" }
    fun span(t: Task): String = listOfNotNull(t.start, t.due).let { l -> if (l.size == 2 && l[0].day == l[1].day) listOfNotNull(l[0].hour, l[1].hour).joinToString(" – ", transform = ::hour) else l.firstOrNull()?.hour?.let(::hour) ?: "" }
}
