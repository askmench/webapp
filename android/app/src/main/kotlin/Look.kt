// How the app looks: the colors of its site, the pictures and icons of entities, and the few pieces every screen is made of. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import android.os.Build
import android.util.LruCache
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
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
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.text.font.FontStyle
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
data class Look(val name: String = "", val logo: String = "", val colors: Map<String, Pair<Color, Color>> = emptyMap(), val policy: String = "", val doors: List<Obj> = emptyList(), val joins: Boolean = false,
    /** the apps that need no account, and the company whose look this is, by its handle, where the site is there for many */
    val open: List<Entity> = emptyList(), val company: String = "") {
    fun of(name: String, dark: Boolean): Color = colors[name]?.let { if (dark) it.second else it.first } ?: when (name) { "bg", "paper" -> if (dark) Color(0xFF101214) else Color.White; "line", "soft", "hover" -> if (dark) Color(0xFF24272B) else Color(0xFFF0F1F3); else -> if (dark) Color.White else Color.Black }
    companion object {
        fun of(site: Obj) = Look(site["name"].text(), site["logo"].text(), site["colors"].obj().mapNotNull { (k, v) -> val l = v.list().mapNotNull { hex(it.text()) }; if (l.isEmpty()) null else k to (l[0] to l.last()) }.toMap(), site["policy"].text(), site["doors"].list().map { it.obj() }, site["joins"] == true, site["open"].list().map { val o = it.obj(); Entity(o["id"].long(), 0, "", o["name"].text(), o["cover"].text(), "", emptyList()) }, site["company"].text())
        fun hex(s: String): Color? { val h = s.removePrefix("#").let { if (it.length == 3) it.map { c -> "$c$c" }.joinToString("") else it }; return h.toLongOrNull(16)?.takeIf { h.length == 6 }?.let { Color(0xFF000000 or it) } }
    }
}
/** whether what is drawn stands on the dark: as the phone is set, but for what always does, such as the words over a slide */
private val OnDark = compositionLocalOf<Boolean?> { null }
@Composable private fun onDark(): Boolean = OnDark.current ?: isSystemInDarkTheme()
@Composable fun ink(name: String): Color = Phone.look.of(name, onDark())

@Composable fun Dressed(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val l = Phone.look; fun c(n: String) = l.of(n, dark)
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(primary = c("ink"), onPrimary = c("bg"), secondary = c("blue"), onSecondary = Color.White, background = c("bg"), onBackground = c("ink"), surface = c("bg"), onSurface = c("ink"), surfaceVariant = c("soft"), onSurfaceVariant = c("muted"),
        outline = c("line"), outlineVariant = c("line"), error = c("red"), secondaryContainer = c("hover"), onSecondaryContainer = c("ink"), surfaceContainer = c("bg"), surfaceContainerHigh = c("soft"), surfaceContainerLow = c("bg"), surfaceContainerHighest = c("soft"))
    // (what stands on the page itself is written in its color: without it a word on a dark page is black)
    MaterialTheme(colorScheme = scheme) { CompositionLocalProvider(OnDark provides dark, LocalContentColor provides c("ink"), content = content) }
}

/** say(…) as every screen says it */
@Composable fun said(key: String, vararg v: Any): String { Phone.words; return Phone.say(key, *v) }

/* ---------- pictures and icons ---------- */
/** The pictures this phone has shown before: they show again without a signal */
object Pictures {
    private val held = object : LruCache<String, Bitmap>(24 * 1024 * 1024) { override fun sizeOf(key: String, value: Bitmap) = value.byteCount }
    private val folder get() = File(Phone.context.cacheDir, "pictures").apply { mkdirs() }
    private fun fileOf(url: String) = File(folder, MessageDigest.getInstance("SHA-256").digest(url.encodeToByteArray()).joinToString("") { "%02x".format(it) })
    private val sent = java.util.concurrent.ConcurrentHashMap<String, String>()      // a photo of this phone, and where the site keeps it since: a page that shows it by its file goes on showing it
    fun keep(url: String, file: File) { file.copyTo(fileOf(url), true); sent[file.path] = url }
    fun clear() { held.evictAll(); folder.deleteRecursively() }
    /** one that is wanted where there is no signal: it is fetched and not shown */
    suspend fun fetch(url: String) { withContext(Dispatchers.IO) { val f = fileOf(url); if (!f.exists()) try { Phone.site.picture(url, f) } catch (e: Exception) { } } }
    suspend fun load(url: String, wide: Int, film: Boolean = false): Bitmap? = read(url, wide, film) ?: sent[url]?.let { read(it, wide, film) }
    /** the first picture of a film, kept like any other */
    private fun still(url: String, into: File) { val own = url.startsWith("/"); val film = MediaMetadataRetriever()
        try { film.setDataSource(if (own) Phone.site.address + url else url, if (own) Phone.site.asks() else emptyMap()); (if (Build.VERSION.SDK_INT >= 27) film.getScaledFrameAtTime(0, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 1200, 1200) else film.getFrameAtTime(0))?.let { b -> val part = File(into.path + ".part"); part.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 88, it) }; part.renameTo(into) } } finally { film.release() } }
    private suspend fun read(url: String, wide: Int, film: Boolean): Bitmap? = held.get("$url $wide") ?: withContext(Dispatchers.IO) {
        try {
            val f = if (url.startsWith("/data/") || url.startsWith("/storage/")) File(url) else fileOf(url).also { if (!it.exists()) { if (film) still(url, it) else Phone.site.picture(url, it) } }
            val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeFile(f.path, size); var by = 1; while (size.outWidth / (by * 2) >= wide) by *= 2
            BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = by })?.also { held.put("$url $wide", it) }
        } catch (e: Exception) { null }
    }
}
@Composable fun Picture(url: String, modifier: Modifier = Modifier, wide: Int = 1080, scale: ContentScale = ContentScale.Crop, says: String? = null, film: Boolean = false) {
    // (one that could not be fetched is asked for again once there is a signal)
    var picture by remember(url) { mutableStateOf<Bitmap?>(null) }; LaunchedEffect(url, Phone.signal) { if (picture == null) picture = Pictures.load(url, wide, film) }
    Box(if (scale == ContentScale.Fit) modifier else modifier.background(ink("soft"))) { picture?.let { Image(it.asImageBitmap(), says, Modifier.matchParentSize(), contentScale = scale) } }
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
/** words as they are read, in Markdown: what leads somewhere opens. `few`: in a chat; `short`: before all of it is asked for */
@Composable fun Words(text: String, modifier: Modifier = Modifier, color: Color = LocalContentColor.current, size: TextUnit = 16.sp, few: Boolean = false, short: Boolean = false, link: Color = ink("blue")) {
    val all = remember(text, few, short) { paras(text, few).let { if (short) begins(it) else it } }; val open = LocalUriHandler.current; val faint = LocalContentColor.current.copy(alpha = 0.14f)
    fun rich(bits: List<Bit>) = buildAnnotatedString { for (b in bits) {
        pushStyle(SpanStyle(fontWeight = if (b.bold) FontWeight.Bold else null, fontStyle = if (b.slant) FontStyle.Italic else null, textDecoration = if (b.gone) TextDecoration.LineThrough else null, fontFamily = if (b.code) FontFamily.Monospace else null, background = if (b.code) faint else Color.Unspecified))
        if (b.to.isEmpty()) append(b.says) else withLink(LinkAnnotation.Clickable("web", TextLinkStyles(SpanStyle(color = link, textDecoration = TextDecoration.Underline))) { val here = if (b.to.startsWith("/")) inside(b.to) else ""; if (here.isNotEmpty()) Way.open(Page.Site(here)) else open.openUri(if (b.to.startsWith("/")) Phone.site.address + b.to else b.to) }) { append(b.says) }; pop() } }
    @Composable fun Line(bits: List<Bit>, m: Modifier = Modifier, big: Float = 1f, weight: FontWeight? = null) = Text(remember(bits, link, faint) { rich(bits) }, m, color, size * big, fontWeight = weight, lineHeight = size * big * 1.4f, maxLines = if (short) 6 else Int.MAX_VALUE, overflow = TextOverflow.Ellipsis)
    Column(modifier) { all.forEachIndexed { i, p -> val top = Modifier.padding(top = if (i == 0) 0.dp else if (p.kind == Para.Kind.head) 12.dp else if (p.kind == Para.Kind.item) 5.dp else 2.dp); when (p.kind) {
        Para.Kind.words -> if (p.bits.isEmpty()) Spacer(Modifier.height(8.dp)) else Line(p.bits, top)
        Para.Kind.head -> Line(p.bits, top.semantics { heading() }, if (p.deep < 3) 1.2f else 1.06f, FontWeight.Bold)
        Para.Kind.item -> Row(top.padding(start = 20.dp * p.deep).semantics(true) {}) { Text(p.sign, Modifier.widthIn(min = 22.dp).padding(end = 6.dp), color, size, lineHeight = size * 1.4f); Line(p.bits) }
        Para.Kind.quote -> Line(p.bits, top.drawBehind { drawRect(faint, size = androidx.compose.ui.geometry.Size(3.dp.toPx(), this.size.height)) }.padding(start = 12.dp))
        Para.Kind.rule -> Box(top.padding(vertical = 8.dp).fillMaxWidth().height(1.dp).background(faint))
        Para.Kind.code -> Text(p.bits.firstOrNull()?.says ?: "", top.padding(vertical = 4.dp).clip(RoundedCornerShape(8.dp)).background(faint).horizontalScroll(rememberScrollState()).padding(10.dp), color, size * 0.85f, fontFamily = FontFamily.Monospace, softWrap = false)
        Para.Kind.table -> { val wide = p.rows[0].indices.map { c -> (p.rows.maxOf { r -> r[c].sumOf { it.says.length } } * 10 + 24).coerceIn(56, 240).dp }
            Column(top.padding(vertical = 6.dp).horizontalScroll(rememberScrollState())) { p.rows.forEachIndexed { r, row -> Row(Modifier.padding(vertical = 3.dp)) { row.forEachIndexed { c, bits -> Line(bits, Modifier.width(wide[c]).padding(end = 12.dp), weight = if (r == 0) FontWeight.Bold else null) } }; if (r == 0) Box(Modifier.width(wide.reduce { a, b -> a + b }).height(1.dp).background(faint)) } } }
    } } }
}
@Composable fun Quiet(text: String, modifier: Modifier = Modifier, lines: Int = 1) = Text(text, modifier, color = ink("muted"), fontSize = 14.sp, maxLines = lines, overflow = TextOverflow.Ellipsis)
@Composable fun Head(text: String, modifier: Modifier = Modifier, color: Color = ink("ink")) = Text(text, modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 6.dp), color = color, fontSize = 15.sp, fontWeight = FontWeight.Bold)
@Composable fun Main(text: String, modifier: Modifier = Modifier, on: Boolean = true, press: () -> Unit) = Button(press, modifier.heightIn(min = 52.dp), enabled = on, shape = RoundedCornerShape(12.dp)) { Text(text, fontSize = 17.sp, fontWeight = FontWeight.SemiBold) }
@Composable fun Other(text: String, modifier: Modifier = Modifier, press: () -> Unit) = OutlinedButton(press, modifier.heightIn(min = 52.dp), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { Text(text, fontSize = 17.sp, color = ink("ink")) }
/** one of the parts of an app that stand side by side: the open one is underlined in yellow, as on the site. [n]: how many there are in it */
@OptIn(ExperimentalFoundationApi::class)
@Composable fun TabOf(name: String, n: Int, on: Boolean, tag: String, press: () -> Unit) { val near = remember { BringIntoViewRequester() }; LaunchedEffect(on) { if (on) near.bringIntoView() }
    Column(Modifier.bringIntoViewRequester(near).width(IntrinsicSize.Max).clickable(role = Role.Tab, onClick = press).semantics { selected = on }.testTag(tag)) {
        Row(Modifier.padding(top = 12.dp, bottom = 8.dp)) { Text(name, fontSize = 16.sp, fontWeight = if (on) FontWeight.Bold else FontWeight.Medium, color = ink(if (on) "ink" else "muted"), maxLines = 1); if (n > 0) Text(n.toString(), Modifier.padding(start = 6.dp), ink("muted"), 16.sp) }
        Box(Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp)).background(if (on) ink("yellow") else Color.Transparent))
    }
}
/** tabs side by side, moved sideways where there are more than fit: the one that is open is always in front */
@Composable fun TabRowOf(content: @Composable RowScope.() -> Unit) = Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 2.dp), Arrangement.spacedBy(20.dp), content = content)
@Composable fun Rule() = HorizontalDivider(color = ink("line"), thickness = 1.dp)
/** what opens something over a page puts the keyboard away first: it would come back with what is under it, and move that */
@Composable fun calm(press: () -> Unit): () -> Unit { val typing = androidx.compose.ui.platform.LocalFocusManager.current; return { typing.clearFocus(); press() } }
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
    /** for how many guests a home is got ready, in the words of the site. (a day is said by its name here, and never as today or tomorrow: it stands in a sentence) */
    fun ahead(a: Ahead): String {
        if (a.from.isEmpty()) return listOf(Phone.say("nobooking"), if (a.sleeps > 0) Phone.say("sleeps", a.sleeps) else "").filter { it.isNotEmpty() }.joinToString(" ")
        val day = { d: String -> try { LocalDate.parse(d).format(of("EEEMMMd")) } catch (e: Exception) { d } }
        return (if (a.guests == 1) Phone.say("guest") else if (a.guests > 0) Phone.say("guests", a.guests) else Phone.say("someguests")) + ", " + Phone.say("fromto", day(a.from), day(a.to))
    }
    fun at(m: Moment): String = day(m.day, short = true) + (m.hour?.let { ", " + hour(it) } ?: "")
    /** when a task is, in one line: a day with its hours, or from one to another. Where only its beginning or its end is said, which of them it is */
    fun whole(w: World, t: Task): String { val a = t.start; val b = t.due
        return if (a != null && b != null) { if (a.day == b.day) listOf(day(a.day), span(t)).filter { it.isNotEmpty() }.joinToString(", ") else at(a) + " – " + at(b) } else (a ?: b)?.let { listOf(w.name(w.held.key(if (a != null) "start" else "due")), at(it)).filter { x -> x.isNotEmpty() }.joinToString(": ") } ?: "" }
    /** when something was said: the hour today, the day before that */
    fun ago(time: String): String = try { val t = Instant.parse(time).atZone(ZoneId.systemDefault()); if (t.toLocalDate() == LocalDate.now()) hour(t.toLocalTime()) else t.format(of("MMMd")) } catch (e: Exception) { "" }
    fun span(t: Task): String = listOfNotNull(t.start, t.due).let { l -> if (l.size == 2 && l[0].day == l[1].day) listOfNotNull(l[0].hour, l[1].hour).joinToString(" – ", transform = ::hour) else l.firstOrNull()?.hour?.let(::hour) ?: "" }
}
