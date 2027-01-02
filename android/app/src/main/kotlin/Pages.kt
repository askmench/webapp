// The apps this phone has no part of its own for: their pages, each a list of lines the site makes of what that app holds (apps/3901682.pages.js of the site), drawn here as this phone draws things.
// What Mench is, in full: https://mench.com/about
//
// The same is written in Swift for the iPhone (Pages.swift). None of the apps is known here by name: another one shows once the site has pages of it.
package com.mench.phone

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import java.io.IOException
import java.time.LocalDate
import java.time.ZoneId
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

/** The pages as this phone has them: each as the site said it last, kept, so that it is there at once and without a signal */
object Pages {
    private val shown = mutableStateMapOf<String, Obj>()
    /** a page that is on this phone */
    fun of(at: String): Obj? = shown[at] ?: Phone.store.page(at)?.also { shown[at] = it }
    /** Asks the site for some pages. What is the same is not sent again. '' where that went well, and otherwise why not */
    suspend fun read(ats: List<String>, how: Map<String, String> = emptyMap()): String {
        val asks = ats.map { at -> listOf(at, of(at)?.get("mark").text()) }
        val r = try { withContext(Dispatchers.IO) { Phone.site.post("/api/phone/page", mapOf("pages" to asks, "lang" to Locale.getDefault().toLanguageTag(), "tz" to ZoneId.systemDefault().id)) } } catch (e: IOException) { return Phone.say("nosignal") } catch (e: Refused) { return e.message ?: "" }
        withContext(Dispatchers.Main) { for ((at, v) in r["pages"].obj()) { val p = v.obj(); val stands = how[at] ?: ""; if (p["same"] == true) of(at)?.let { Phone.store.page(at, it, stands) } else { shown[at] = p; if (p["no"] == null) Phone.store.page(at, p, stands) } } }
        return ""
    }
    /** The conversations something was just said in, and the lists they stand in, are read again before it stops standing here as not sent. A like, and what is kept, needs none of that: every page that shows the intent says so from now on */
    suspend fun after(did: List<Did>) { val k = { n: String -> Phone.world?.held?.key(n) ?: -1 }; val (pressed, rest) = did.partition { it.type == k("like") || it.type == k("save") }; withContext(Dispatchers.Main) { for (d in pressed) for ((at, p) in shown.toMap()) press(p, maxOf(d.intentIn, d.intentOut), if (d.type == k("like")) "like" else "save", !d.takesBack).let { if (it != p) { shown[at] = it; Phone.store.page(at, it, null) } } }
        val ids = rest.filter { it.type != k("opened") && it.type != k("went") }.flatMap { d -> listOf(d.intentIn) + d.links.flatMap { listOf(it.intentOut, it.entityIn) } }.filter { it > 0 }.toSet()
        if (ids.isNotEmpty()) shown.filter { (_, p) -> p["thread"].long() in ids || (p["chat"] == true && p["write"].obj()["who"].long() in ids) || p["rows"].list().any { val r = it.obj(); r["thread"].long() in ids || r["yesno"].obj()["of"].long() in ids } }.keys.toList().takeIf { it.isNotEmpty() }?.let { read(it) } }
    private fun press(p: Obj, of: Long, what: String, on: Boolean): Obj { fun row(r: Obj): Obj { val x = r["press"].obj(); return if (x["of"].long() != of || (x[what + "d"] == true) == on) r else r + ("press" to x + mapOf(what + "d" to on, what + "s" to maxOf(0, x[what + "s"].long() + if (on) 1 else -1))) }
        return if (listOf("rows", "slides").none { n -> p[n].list().any { it.obj()["press"].obj()["of"].long() == of } }) p else p + listOf("rows", "slides").filter { p[it] != null }.associateWith { n -> p[n].list().map { row(it.obj()) } } }
    /** reads what the site wants held ahead, such as the guests who wait for an answer, so that it is there where no signal is */
    private val one = Mutex()
    suspend fun ahead() = one.withLock {
        val want = Phone.world?.held?.holds ?: return@withLock; val had = withContext(Dispatchers.IO) { Phone.store.pages() }
        for (part in want.filter { (at, how) -> had[at] != how }.keys.chunked(8)) { if (read(part, want).isNotEmpty()) return@withLock
            // (a tree that is kept is there with its photos. Its films are not: they would fill a phone)
            for (at in part) of(at)?.get("walk").obj()["steps"].obj().values.flatMap { it.obj()["shows"].list() }.map { it.list() }.filter { it.getOrNull(1).long() == 0L }.take(80).forEach { Pictures.fetch(it.getOrNull(0).text()) } }
    }
    fun clear() = shown.clear()
}

private const val INTENT = 5736771L
private fun tone(name: String): String = when (name) { "red", "green", "orange", "blue", "muted" -> name; else -> "ink" }
/** where a line leads: to another page, to something this phone draws itself, or to the website */
@Composable private fun leads(w: World?): (String) -> Unit {
    val web = LocalUriHandler.current; return { at ->
        val rest = at.substringAfter('/'); when {
            at.isEmpty() -> Unit
            at[0].isDigit() -> Way.open(Page.Site(at))
            // (one that is not on this phone is shown as any other intent is)
            at.startsWith("task/") -> { val t = w?.intents?.values?.firstOrNull { it.hashtag.equals(rest, true) && it.id in w.may }; Way.open(if (t != null) Page.Todo(t.id) else Page.Site("$INTENT?intent=" + android.net.Uri.encode(rest))) }
            at.startsWith("form/") -> { val (app, root) = rest.split('/').map { it.toLongOrNull() ?: 0 }.let { (it.getOrNull(0) ?: 0) to (it.getOrNull(1) ?: 0) }; if (w != null && root in w.held.forms[app].orEmpty()) Way.open(Page.Form(app, root)) }
            at.startsWith("chat/") && w != null -> rest.split('+').mapNotNull { h -> w.entities.values.firstOrNull { it.handle.equals(h.removePrefix("@"), true) }?.id }.takeIf { it.isNotEmpty() }?.let { Way.open(Page.Chat(it)) }
            at.startsWith("web/") -> try { web.openUri(if (Regex("^(https?|mailto|tel):").containsMatchIn(rest)) rest else Phone.site.address + "/" + rest) } catch (e: Exception) { }
        }
    }
}

/** A page of an app. `inside`: it stands within a part of the menu, which has a head of its own */
@Composable fun SitePage(w: World?, first: String, inside: Boolean = false) {
    var at by remember(first) { mutableStateOf(first) }; var later by remember(at) { mutableStateOf(emptyList<String>()) }; var no by remember(at) { mutableStateOf("") }; var busy by remember(at) { mutableStateOf(false) }
    // (while another page of it is fetched, the one before stays in front: what somebody types into goes on being there)
    val own = Pages.of(at); var before by remember(first) { mutableStateOf<Obj?>(null) }; LaunchedEffect(own) { if (own != null) before = own }; val page = own ?: before; val app = at.substringBefore('?').toLongOrNull() ?: 0; val owner = LocalLifecycleOwner.current; val scope = rememberCoroutineScope(); val open = leads(w)
    val given = remember(at) { mutableStateMapOf<String, Any?>() }; var lacks by remember(at) { mutableStateOf<Obj?>(null) }; var sure by remember(at) { mutableStateOf<Obj?>(null) }; var box by remember(at) { mutableStateOf<String?>(null) }
    // (a page that is open is read again while it is looked at: a conversation with every beat, what is being worked out as soon as the site says, anything else once a minute)
    val chat = page?.get("chat") == true
    LaunchedEffect(at) { owner.repeatOnLifecycle(Lifecycle.State.STARTED) { while (true) { val why = Pages.read(listOf(at)); val p = Pages.of(at); if (p == null) no = why; val wait = p?.get("wait").long(); delay(if (wait > 0) wait * 1000 else if (p?.get("chat") == true) 15000 else 60000) } } }
    // (a conversation that was said here to be done, or pending again, leaves the list of those that are not)
    val slides = page?.get("slides").list() + later.flatMap { Pages.of(it)?.get("slides").list() }; val rows = (page?.get("rows").list() + later.flatMap { Pages.of(it)?.get("rows").list() }).map { it.obj() }.filter { r -> r["thread"] == null || (w?.settled(r["thread"].long()) ?: (r["done"] == true)) == (r["done"] == true) }; val next = if (own == null) "" else (if (later.isEmpty()) own else Pages.of(later.last()))?.get("next").text()      // (what goes on behind the page before is none of this one's)
    LaunchedEffect(page) { for (r in rows) if (r["asks"] != null && r["asks"].text() !in given && r["value"] != null) given[r["asks"].text()] = r["value"] }
    fun press(d: Obj) {
        if (d["at"] == null || d["carries"] == true) { lacks = rows.firstOrNull { it["need"] == true && blankly(given[it["asks"].text()]) }; if (lacks != null) return }
        if (d["at"] != null) { open(if (d["carries"] == true) carried(d["at"].text(), given) else d["at"].text()); return }
        busy = true; no = ""; scope.launch {
            val r = try { withContext(Dispatchers.IO) { Phone.site.post("/api/" + d["to"].text(), filled(d["with"].obj(), given), app) } } catch (e: IOException) { mapOf("ok" to false, "error" to Phone.say("nosignal")) } catch (e: Refused) { mapOf("ok" to false, "error" to (e.message ?: "")) }
            busy = false; if (r["ok"] == false) { no = r["error"].text(); return@launch }
            val then = d["then"].text(); if (then == "back") { (Way.pages.getOrNull(Way.pages.size - 2) as? Page.Site)?.let { Pages.read(listOf(it.at)) }; Way.back() } else if (then.isNotEmpty()) { Way.back(); Way.open(Page.Site(then)) } else { given.clear(); no = Pages.read(listOf(at)) }; if (Phone.signed) Phone.sync()
        }
    }
    fun does(d: Obj) { if (d["sure"].text().isNotEmpty()) sure = d else press(d) }
    val name = page?.get("title").text()
    // (what Slide shows fills the screen)
    if (page?.get("walk") != null) return Walk(w, page)
    if (slides.isNotEmpty()) return Slides(w, slides.map { it.obj() }, open) { if (next.isNotEmpty() && next !in later) scope.launch { if (Pages.of(next) == null) Pages.read(listOf(next)); if (Pages.of(next) != null) later = later + next } }
    val dark = full(at); Dressed(dark || isSystemInDarkTheme()) {
    Column(Modifier.fillMaxSize().then(if (dark) Modifier.background(Color.Black) else Modifier).then(if (inside) Modifier else Modifier.imePadding())) {
        if (!inside) { Top(name) { if (chat && w != null) Settled(w, page) }; if (w != null && !dark) Waits(w) }
        val refusal = page?.get("no").text(); when {
            page == null || (refusal.isNotEmpty() && rows.isEmpty()) -> Column(Modifier.weight(1f).fillMaxWidth().padding(32.dp), Arrangement.Center, Alignment.CenterHorizontally) { if (refusal.isNotEmpty()) Text(refusal, color = ink("muted"), fontSize = 16.sp) else if (no.isNotEmpty()) { Text(no, color = ink("muted"), fontSize = 16.sp); Spacer(Modifier.height(16.dp)); Other(said("retry")) { scope.launch { no = ""; no = Pages.read(listOf(at)) } } } else Progress() }
            chat -> Talked(w, page, rows, Modifier.weight(1f), inside, open, ::does) { at = it }
            else -> {
                val list = rememberLazyListState(); val end by remember { derivedStateOf { list.layoutInfo.let { i -> (i.visibleItemsInfo.lastOrNull()?.index ?: 0) >= i.totalItemsCount - 4 } } }
                LaunchedEffect(end, next) { if (end && next.isNotEmpty() && next !in later) { if (Pages.of(next) == null) Pages.read(listOf(next)); if (Pages.of(next) != null) later = later + next } }
                val gathered = remember(rows) { together(rows) }
                LazyColumn(Modifier.weight(1f).testTag("page"), list, contentPadding = PaddingValues(bottom = 24.dp)) {
                    page["photo"].text().takeIf { it.isNotEmpty() }?.let { item { Picture(it, Modifier.fillMaxWidth().height(200.dp)) } }
                    item { Column(Modifier.fillMaxWidth()) {
                        // (the tabs are first: what stands under them is of the one that is open)
                        Tabs(page["tabs"].list().map { it.obj() }) { at = it }; val about = page["about"].text(); if (about.isNotEmpty()) Text(about, Modifier.padding(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 6.dp), ink("muted"), 15.sp); if (page["find"] != null) Find(page) { at = it }
                    } }
                    itemsIndexed(gathered, { i, r -> if (r["yesno"] != null) "q" + r["yesno"].obj()["of"].long() else i }) { _, r -> Line(w, r, given, open, ::does, { box = it }) }
                }
            }
        }
        val wrong = lacks?.takeIf { blankly(given[it["asks"].text()]) }?.let { said("needed", it["title"].text()) } ?: no      // (what was still to be filled in is said until it is)
        if (wrong.isNotEmpty() && page != null) Text(wrong, Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp).testTag("no"), ink("red"), 15.sp)
        val bottom = page?.get("does").list().map { it.obj() }; if (bottom.isNotEmpty()) { Rule(); Row(Modifier.fillMaxWidth().then(if (inside) Modifier else Modifier.navigationBarsPadding()).padding(12.dp), Arrangement.spacedBy(10.dp)) { bottom.forEach { d -> if (d["main"] == true) Main(d["name"].text(), Modifier.weight(1f).testTag("does ${d["name"].text()}"), !busy) { does(d) } else Other(d["name"].text(), Modifier.testTag("does ${d["name"].text()}")) { does(d) } } } }
    } }
    sure?.let { d -> AlertDialog({ sure = null }, { TextButton({ sure = null; press(d) }, Modifier.testTag("sure")) { Text(d["name"].text(), color = ink(if (d["tone"].text() == "red") "red" else "blue")) } }, dismissButton = { TextButton({ sure = null }) { Text(said("cancel"), color = ink("ink")) } }, text = { Text(d["sure"].text(), fontSize = 17.sp) }, containerColor = ink("bg")) }
}
private fun blankly(v: Any?) = v == null || v == false || (v is String && v.isBlank()) || (v is Collection<*> && v.isEmpty())
/** buttons that follow each other stand side by side */
private fun together(rows: List<Obj>): List<Obj> { val out = ArrayList<Obj>(); for (r in rows) { val last = out.lastOrNull(); if (r["does"] != null && last?.get("side") != null) out[out.size - 1] = mapOf("side" to (last["side"].list() + r["does"])) else if (r["does"] != null) out.add(mapOf("side" to listOf(r["does"]))) else out.add(r) }; return out }

@Composable private fun Tabs(tabs: List<Obj>, take: (String) -> Unit) { if (tabs.isEmpty()) return
    TabRowOf { tabs.forEach { t -> TabOf(t["name"].text(), t["n"].long().toInt(), t["on"] == true, "tab ${t["name"].text()}") { take(t["at"].text()) } } } }
/** something is looked for as its typing rests, or at once with the key of the keyboard */
@Composable private fun Find(page: Obj, go: (String) -> Unit) {
    val at = page["find"].text(); var typed by remember(at) { mutableStateOf(page["typed"].text()) }; fun look() { if (typed.trim() != page["typed"].text()) go(carried(at.replace(Regex("[?&]q=$"), ""), if (typed.isBlank()) emptyMap() else mapOf("q" to typed.trim()))) }
    LaunchedEffect(typed) { if (typed.trim() != page["typed"].text()) { delay(900); look() } }
    OutlinedTextField(typed, { typed = it }, Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp).testTag("find"), placeholder = { Text(said("find"), color = ink("muted")) }, leadingIcon = { Icon("far fa-magnifying-glass", 16.sp, ink("muted")) }, singleLine = true, shape = RoundedCornerShape(12.dp), keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), keyboardActions = KeyboardActions { look() }, colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = ink("line"), focusedBorderColor = ink("ink")))
}

/** one line, in the way of its kind */
@OptIn(ExperimentalLayoutApi::class)
@Composable private fun Line(w: World?, r: Obj, given: MutableMap<String, Any?>, open: (String) -> Unit, does: (Obj) -> Unit, puts: (String) -> Unit) { when {
    r["card"] != null -> Card(w, r, open)
    r["yesno"] != null -> Question(w, r, open)
    r["head"] != null -> Head(r["head"].text() + if (r["n"] != null) "  " + r["n"].long() else "")
    r["asks"] != null -> Field(r, given[r["asks"].text()]) { given[r["asks"].text()] = it }
    r["title"] != null -> Entry(r, open, puts)
    r["numbers"] != null -> Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), Arrangement.spacedBy(10.dp)) { r["numbers"].list().map { it.obj() }.chunked(2).forEach { two -> Row(Modifier.height(IntrinsicSize.Min), Arrangement.spacedBy(10.dp)) { two.forEach { x -> val at = x["at"].text()
        Column(Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(12.dp)).background(ink("soft")).then(if (at.isEmpty()) Modifier else Modifier.pressed { open(at) }).padding(14.dp).semantics(true) {}) { Text(x["value"].text(), fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold, color = ink(tone(x["tone"].text()))); Text(x["name"].text(), fontSize = 14.sp, lineHeight = 18.sp, fontWeight = FontWeight.SemiBold); val about = x["about"].text(); if (about.isNotEmpty()) Quiet(about, lines = 2) }
    }; if (two.size == 1) Spacer(Modifier.weight(1f)) } } }
    r["bars"] != null -> Column(Modifier.padding(horizontal = 16.dp, vertical = 6.dp), Arrangement.spacedBy(12.dp)) { r["bars"].list().map { it.obj() }.forEach { x -> val at = x["at"].text(); val color = tone(x["tone"].text())
        Column(Modifier.fillMaxWidth().then(if (at.isEmpty()) Modifier else Modifier.pressed { open(at) }).semantics(true) {}) { Row { Text(x["name"].text(), Modifier.weight(1f), fontSize = 16.sp); val about = x["about"].text(); if (about.isNotEmpty()) Quiet(about, Modifier.padding(end = 10.dp)); Text(x["value"].text(), fontSize = 16.sp, fontWeight = FontWeight.Bold) }
            LinearProgressIndicator({ ((x["part"] as? Number)?.toFloat() ?: 0f).coerceIn(0f, 1f) }, Modifier.fillMaxWidth().padding(top = 5.dp).height(6.dp).clip(CircleShape), color = ink(if (color == "ink") "blue" else color), trackColor = ink("line"), gapSize = 0.dp, drawStopIndicator = {}) } } }
    r["words"] != null -> Words(r["words"].text(), Modifier.padding(horizontal = 16.dp, vertical = 8.dp), ink(if (r["quiet"] == true) "muted" else "ink"), if (r["quiet"] == true) 15.sp else 17.sp)
    r["side"] != null -> FlowRow(Modifier.padding(horizontal = 16.dp, vertical = 4.dp), Arrangement.spacedBy(10.dp)) { r["side"].list().map { it.obj() }.forEach { d -> if (d["main"] == true) Button({ does(d) }, Modifier.testTag("does ${d["name"].text()}"), shape = RoundedCornerShape(10.dp)) { Text(d["name"].text(), fontWeight = FontWeight.SemiBold) } else OutlinedButton({ does(d) }, Modifier.testTag("does ${d["name"].text()}"), shape = RoundedCornerShape(10.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { Text(d["name"].text(), color = ink(tone(d["tone"].text()))) } } }
} }
/** An intent: who wrote it, what it says and shows, and what its reader says of it with one press. `whole`: on the page of its own all of it is there */
@Composable private fun Card(w: World?, r: Obj, open: (String) -> Unit) { val at = r["at"].text(); val whole = r["whole"] == true; val who = r["who"].text(); val title = r["card"].text(); val text = r["text"].text(); val photos = r["photos"].list().map { it.text() }; val films = r["films"].list().map { it.text() }; val go = if (at.isEmpty() || whole) Modifier else Modifier.pressed { open(at) }
    Column(Modifier.fillMaxWidth().testTag("card $title")) {
        Column(go.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 14.dp), Arrangement.spacedBy(8.dp)) {
            if (who.isNotEmpty()) Row((if (whole && at.isNotEmpty()) Modifier.pressed { open(at) } else Modifier).testTag("by $who"), verticalAlignment = Alignment.CenterVertically) { Cover(Entity(0, 0, "", who, r["face"].text(), "", emptyList()), 34.dp, true); Text(who, Modifier.padding(start = 10.dp).weight(1f, false), fontSize = 15.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis); Quiet(r["when"].text(), Modifier.padding(start = 8.dp)) }
            if (title.isNotEmpty()) Text(title, fontSize = if (whole) 24.sp else 19.sp, lineHeight = if (whole) 30.sp else 25.sp, fontWeight = FontWeight.Bold)
            if (text.isNotEmpty()) Words(text, size = if (whole) 17.sp else 16.sp, short = !whole)
        }
        if (photos.size + films.size == 1) Box(Modifier.padding(start = 16.dp, end = 16.dp, top = 10.dp).fillMaxWidth().height(220.dp).clip(RoundedCornerShape(14.dp)).pressed { Way.open(if (films.isEmpty()) Page.Photo(photos[0]) else Page.Shown(films[0])) }.testTag("shown"), Alignment.Center) { Tile((films + photos)[0], films.isNotEmpty()) }
        else if (photos.size + films.size > 1) Row(Modifier.padding(top = 10.dp).horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp), Arrangement.spacedBy(8.dp)) { (films.map { it to true } + photos.map { it to false }).forEach { (url, film) -> Box(Modifier.size(150.dp).clip(RoundedCornerShape(12.dp)).pressed { Way.open(if (film) Page.Shown(url) else Page.Photo(url)) }.testTag("shown"), Alignment.Center) { Tile(url, film) } } }
        Row(Modifier.padding(horizontal = 8.dp, vertical = 4.dp), Arrangement.spacedBy(10.dp)) { Pressed(w, r["press"].obj(), ink("muted")) }; Rule()
    } }
/** a photo or a film, small: a film by its first picture */
@Composable fun Tile(url: String, film: Boolean) { Picture(url, Modifier.fillMaxSize(), 900, says = said("photos"), film = film); if (film) Box(Modifier.size(56.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.5f)), Alignment.Center) { Icon("fas fa-play", 22.sp, Color.White) } }
/** something that waits for the yes or the no of whoever reads it: what is asked, who asks, and what they said */
@Composable private fun Question(w: World?, r: Obj, open: (String) -> Unit) { val x = r["yesno"].obj(); val of = x["of"].long(); val k = { n: String -> w?.held?.key(n) ?: -1 }; val title = r["title"].text(); val at = r["at"].text()
    val here = w?.did?.lastOrNull { it.type == k("listed") && it.intentIn == of && (it.entityOut == k("yes") || it.entityOut == k("no")) }; val now = if (here != null) (if (here.takesBack) 0 else here.entityOut) else when (x["said"].text()) { "yes" -> k("yes"); "no" -> k("no"); else -> 0 }
    val had = (if (here != null) here.value else x["words"].text()); var adds by remember(of, had) { mutableStateOf(had) }; fun say(what: Long, back: Boolean, with: String) = Phone.did(Did(0, "", k("yesorno"), k("listed"), entityIn = w!!.held.me, entityOut = what, intentIn = of, intentOut = x["under"].long(), value = with.trim(), takesBack = back))
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp).testTag("asks $title"), Arrangement.spacedBy(6.dp)) {
        Column(if (at.isEmpty()) Modifier else Modifier.pressed { open(at) }, Arrangement.spacedBy(4.dp)) { Text(title, fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold); val about = r["about"].text(); if (about.isNotEmpty()) Quiet(about, lines = 2) }
        val words = r["more"].text(); if (words.isNotEmpty()) Words(words, color = ink("muted"), size = 15.sp)
        if (w != null) { YesNo(w, now, title, Modifier.padding(top = 4.dp)) { what, back -> say(what, back, if (back) "" else adds) }
            // (why, in words of theirs, goes with what they said)
            val typing = LocalFocusManager.current
            if (now != 0L) Row(verticalAlignment = Alignment.CenterVertically) { Filled("text", adds, said("inyourwords"), Modifier.weight(1f).testTag("words $title")) { adds = it }; if (adds.trim() != had) IconButton({ say(now, false, adds); typing.clearFocus() }, Modifier.testTag("say $title").semantics { contentDescription = Phone.say("send") }) { Icon("fas fa-paper-plane", 20.sp, ink("blue")) } } }
    } }
@Composable private fun Entry(r: Obj, open: (String) -> Unit, puts: (String) -> Unit) { val at = r["at"].text(); val put = r["puts"].text(); val color = tone(r["tone"].text()); val fresh = r["fresh"] == true; val cover = r["cover"].text()
    Row(Modifier.fillMaxWidth().then(if (at.isEmpty() && put.isEmpty()) Modifier else Modifier.pressed { if (put.isNotEmpty()) puts(put) else open(at) }).padding(horizontal = 16.dp, vertical = 11.dp).semantics(true) {}.testTag("row ${r["title"].text()}"), verticalAlignment = Alignment.CenterVertically) {
        if (cover.isNotEmpty() || r["round"] == true) { Cover(Entity(0, 0, "", r["title"].text(), cover, "", emptyList()), 44.dp, r["round"] == true); Spacer(Modifier.width(12.dp)) }
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) { Text(r["title"].text(), Modifier.weight(1f), fontSize = 17.sp, lineHeight = 22.sp, fontWeight = if (fresh) FontWeight.Bold else FontWeight.SemiBold, maxLines = 3, overflow = TextOverflow.Ellipsis, color = ink(if (color == "muted") "muted" else "ink")); val whenever = r["when"].text(); if (whenever.isNotEmpty()) Quiet(whenever, Modifier.padding(start = 8.dp)) }
            val about = r["about"].text(); if (about.isNotEmpty()) Quiet(about, lines = 2); val more = r["more"].text(); if (more.isNotEmpty()) Text(more, color = ink(if (fresh) "ink" else if (color == "red" && r["value"] == null) "red" else "muted"), fontSize = 15.sp, lineHeight = 20.sp, maxLines = 3, overflow = TextOverflow.Ellipsis)
        }
        val value = r["value"].text(); if (value.isNotEmpty()) Text(value, Modifier.padding(start = 12.dp), fontSize = 17.sp, fontWeight = FontWeight.SemiBold, color = ink(color)); if (fresh) Box(Modifier.padding(start = 10.dp).size(11.dp).clip(CircleShape).background(ink("blue")).semantics { contentDescription = Phone.say("unread") }) else if (at.isNotEmpty() && value.isEmpty()) Icon("far fa-chevron-right", 13.sp, ink("muted"), Modifier.padding(start = 10.dp))
    } }
/** a field of a form */
@Composable private fun Field(r: Obj, v: Any?, set: (Any?) -> Unit) { val id = r["asks"].text(); val kind = r["kind"].text(); val title = r["title"].text(); val about = r["about"].text()
    if (kind == "count") { Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) { val n = (v as? Number)?.toInt(); Cover(Entity(0, 0, "", title, r["cover"].text(), "", emptyList()), 44.dp); Column(Modifier.weight(1f).padding(horizontal = 12.dp)) { Text(title, fontSize = 16.sp); if (about.isNotEmpty()) Quiet(about) }
        IconButton({ set(maxOf(0, (n ?: 0) - 1)) }, Modifier.testTag("less $title").semantics { contentDescription = "- $title" }) { Icon("far fa-minus", 16.sp) }; Text(n?.toString() ?: "–", Modifier.widthIn(min = 26.dp), fontSize = 18.sp, fontWeight = FontWeight.Bold, textAlign = androidx.compose.ui.text.style.TextAlign.Center); IconButton({ set(if (n == null) r["most"].long().toInt().coerceAtLeast(1) else n + 1) }, Modifier.testTag("more $title").semantics { contentDescription = "+ $title" }) { Icon("far fa-plus", 16.sp) } }; return }
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 9.dp), Arrangement.spacedBy(8.dp)) {
        if (kind == "yes") { Row(Modifier.fillMaxWidth().pressed { set(v != true) }.testTag("fill $id"), verticalAlignment = Alignment.CenterVertically) { Icon(if (v == true) "fas fa-square-check" else "far fa-square", 22.sp, ink(if (v == true) "blue" else "muted")); Text(title, Modifier.padding(start = 12.dp), fontSize = 16.sp) }; return@Column }
        Column { Text(title, fontSize = 17.sp, lineHeight = 23.sp, fontWeight = FontWeight.Bold); if (about.isNotEmpty()) Quiet(about, lines = 4) }
        when (kind) {
            "one", "some" -> { val all = r["choices"].list().map { it.obj() }; val has = if (kind == "some") v.list().map { it.text() } else listOf(v.text()); Choices(all.mapIndexed { i, o -> Option(i + 1L, o["title"].text(), o["about"].text(), false, false, false) }, kind == "one", Given(picked = all.mapIndexedNotNull { i, o -> if (o["id"].text() in has) i + 1L else null }), title) { g -> val ids = g.picked.map { all[(it - 1).toInt()]["id"].text() }; set(if (kind == "some") ids else ids.firstOrNull() ?: "") } }
            "date" -> { var pick by remember { mutableStateOf(false) }; val day = Moment.of(v.text())?.day; OutlinedButton(calm { pick = true }, Modifier.fillMaxWidth().heightIn(min = 56.dp).testTag("fill $id"), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { Text(day?.let { Say.day(it) } ?: said("choose"), Modifier.weight(1f), ink(if (day == null) "muted" else "ink"), 17.sp); Icon("far fa-calendar", 16.sp, ink("muted")) }
                if (pick) PickDay(day, { pick = false }) { set(it?.toString() ?: ""); pick = false } }
            else -> OutlinedTextField(v.text(), { set(it) }, Modifier.fillMaxWidth().testTag("fill $id"), singleLine = kind != "words", minLines = if (kind == "words") 2 else 1, maxLines = if (kind == "words") 8 else 1, shape = RoundedCornerShape(12.dp),
                keyboardOptions = KeyboardOptions(keyboardType = when (kind) { "number" -> KeyboardType.Decimal; "email" -> KeyboardType.Email; "phone" -> KeyboardType.Phone; else -> KeyboardType.Text }, autoCorrectEnabled = kind != "email"), colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = ink("line"), focusedBorderColor = ink("ink")))
        }
    } }

/* ---------- a conversation ---------- */
/** done, or pending again: said on this phone at once */
@Composable private fun Settled(w: World, page: Obj?) { val thread = page?.get("thread").long(); if (thread <= 0) return; val done = w.settled(thread) ?: (page?.get("done") == true); val k = w.held::key
    TextButton({ Phone.did(Did(0, "", k("messages"), k("mention"), entityIn = k("done"), intentIn = thread, takesBack = done)); if (!done) Way.back() }, Modifier.testTag("settle")) { Text(said(if (done) "markpending" else "markdone"), color = ink("blue"), fontSize = 15.sp) } }
/** What was said, the newest in front, with what was written here and is not sent yet; and under it the box, with what was begun for it */
@Composable private fun Talked(w: World?, page: Obj, rows: List<Obj>, modifier: Modifier, inside: Boolean, open: (String) -> Unit, does: (Obj) -> Unit, go: (String) -> Unit) {
    val write = page["write"].obj(); val to = write["to"].long(); val who = write["who"].long(); val k = { n: String -> w?.held?.key(n) ?: -1 }; val list = rememberLazyListState(); var older by remember(page["thread"]) { mutableStateOf(emptyList<String>()) }; val scope = rememberCoroutineScope()
    val waits = if (w == null) emptyList() else if (to > 0) w.unsent(to) else w.did.filter { d -> who > 0 && d.type == k("intent") && d.links.any { it.type == k("only") && it.entityIn == who } }
    val all = together(older.flatMap { Pages.of(it)?.get("rows").list() }.map { it.obj() } + rows); val before = (if (older.isEmpty()) page else Pages.of(older.first()))?.get("before").text()
    var text by remember(write["text"].text(), to, who) { mutableStateOf(write["text"].text()) }
    LaunchedEffect(all.size, waits.size) { if (all.isNotEmpty()) list.scrollToItem(0) }
    Column(modifier) {
        val leads = page["leads"].list().map { it.obj() }; if (leads.isNotEmpty() || page["about"] != null) Column(Modifier.fillMaxWidth().background(ink("soft")).padding(horizontal = 16.dp, vertical = 8.dp)) { Text(page["about"].text(), fontSize = 14.sp); if (leads.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()).padding(top = 2.dp), Arrangement.spacedBy(16.dp)) { leads.forEach { l -> Text(l["title"].text(), Modifier.pressed { open(l["at"].text()) }.padding(vertical = 4.dp).testTag("lead ${l["title"].text()}"), ink("blue"), 15.sp, fontWeight = FontWeight.SemiBold) } } }
        Tabs(page["tabs"].list().map { it.obj() }, go)
        LazyColumn(Modifier.weight(1f).testTag("chat"), list, reverseLayout = true, contentPadding = PaddingValues(vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            items(waits.reversed(), { "w" + it.key }) { Bubble(it.value, "out", "", said("unsent")) }
            itemsIndexed(all.reversed(), { i, _ -> all.size - i }) { _, r -> if (r["says"] != null) Bubble(r["says"].text(), r["way"].text(), r["who"].text(), r["when"].text()) else Line(w, r, HashMap(), open, does) { text = it } }
            if (before.isNotEmpty()) item { Box(Modifier.fillMaxWidth(), Alignment.Center) { TextButton({ scope.launch { if (Pages.of(before) == null) Pages.read(listOf(before)); if (Pages.of(before) != null) older = listOf(before) + older } }) { Text(said("earlier"), color = ink("blue")) } } }
        }
        Rule(); val about = (page["why"] ?: write["about"]).text(); if (about.isNotEmpty()) Quiet(about, Modifier.padding(start = 16.dp, end = 16.dp, top = 8.dp).testTag("how"), lines = 4)
        if (w != null && (to > 0 || who > 0)) Row((if (inside) Modifier else Modifier.navigationBarsPadding()).padding(8.dp), verticalAlignment = Alignment.Bottom) {
            Filled("text", text, said("write"), Modifier.weight(1f).testTag("write")) { text = it }
            IconButton({ Phone.did(Did(0, "", k("messages"), k("intent"), value = text.trim(), links = listOf(if (to > 0) Link(0, k("reply"), intentOut = to) else Link(0, k("only"), entityIn = who)) + write["names"].list().map { it.obj() }.map { Link(0, if (it["entity_in"] != null) k("mention") else k("next"), entityIn = it["entity_in"].long(), intentOut = it["intent_out"].long()) })); text = "" }, Modifier.padding(bottom = 4.dp).testTag("say").semantics { contentDescription = Phone.say("send") }, text.isNotBlank()) { Icon("fas fa-paper-plane", 20.sp, ink(if (text.isNotBlank()) "blue" else "muted")) }
        } else Spacer((if (inside) Modifier else Modifier.navigationBarsPadding()).height(8.dp))
    }
}
@Composable private fun Bubble(says: String, way: String, who: String, whenever: String) { val own = way == "out"
    if (way == "note") { Text(listOf(says, whenever).filter { it.isNotEmpty() }.joinToString(" · "), Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 6.dp), ink("muted"), 14.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center); return }
    Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp), horizontalAlignment = if (own) Alignment.End else Alignment.Start) {
        if (who.isNotEmpty()) Quiet(who, Modifier.padding(horizontal = 6.dp)); val on = if (own) Color.White else ink("ink")
        Box(Modifier.widthIn(max = 320.dp).clip(RoundedCornerShape(18.dp)).background(ink(if (own) "blue" else "soft")).padding(horizontal = 14.dp, vertical = 9.dp)) { Words(says, color = on, few = true, link = if (own) on else ink("blue")) }; Quiet(whenever, Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
    } }
