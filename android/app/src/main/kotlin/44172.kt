// App 44172 on mench.com: Slide (@slide). Intents that fill the screen, one after another, and a tree that is gone through. What Mench is, in full: https://mench.com/about
//
// The same is written in Swift for the iPhone (44172.swift): what is changed here is changed there. Which intents, and what each says, is a page of the site (Pages.kt); where the way through a tree leads is worked out here (Tree, Mench.kt).
package com.mench.phone

import android.media.MediaPlayer
import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.VideoView
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.VerticalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.launch

/** whether the films of this phone are heard: it holds from one to the next */
var heard by mutableStateOf(false)
/** whether a page is one of those that fill the screen on black. Before it is there, its address says so */
private const val SLIDE = 44172L
fun full(at: String): Boolean = Pages.of(at)?.let { it["slides"] != null || it["walk"] != null } ?: (at.substringBefore('?') == SLIDE.toString())

/** A film, over and over while it is in front. One that is shown whole keeps its shape on black */
@Composable fun Film(url: String, front: Boolean, modifier: Modifier = Modifier) {
    var player by remember(url) { mutableStateOf<MediaPlayer?>(null) }; val loud = heard; LaunchedEffect(player, loud) { try { player?.setVolume(if (loud) 1f else 0f, if (loud) 1f else 0f) } catch (e: IllegalStateException) { } }
    AndroidView({ c -> FrameLayout(c).apply { addView(VideoView(c).apply { setVideoURI(Uri.parse(if (url.startsWith("/")) Phone.site.address + url else url), if (url.startsWith("/")) Phone.site.asks() else emptyMap()); setOnPreparedListener { it.isLooping = true; player = it; start() }; setOnErrorListener { _, _, _ -> true } }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, android.view.Gravity.CENTER)) } },
        modifier.background(Color.Black), update = { v -> (v.getChildAt(0) as VideoView).let { if (front) it.start() else it.pause() } }, onRelease = { (it.getChildAt(0) as VideoView).stopPlayback() })
}

/** What lies behind a slide: its photos and films, side by side. One without any stands on `under`, what was shown last, out of sight behind the dark */
@OptIn(ExperimentalFoundationApi::class)
@Composable private fun Behind(shows: List<Pair<String, Boolean>>, under: String, front: Boolean) = Box(Modifier.fillMaxSize().background(Color.Black)) {
    if (shows.isEmpty()) { if (under.isNotEmpty()) Picture(under, Modifier.fillMaxSize(), 60); Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = if (under.isEmpty()) 0f else 0.55f))) }
    else { val at = rememberPagerState { shows.size }
        HorizontalPager(at, Modifier.fillMaxSize().testTag("across")) { i -> val (url, film) = shows[i]; if (film) Film(url, front && at.currentPage == i, Modifier.fillMaxSize()) else Picture(url, Modifier.fillMaxSize().background(Color.Black), 1400) }
        if (shows.size > 1) Row(Modifier.align(Alignment.TopCenter).statusBarsPadding().padding(top = 14.dp), Arrangement.spacedBy(6.dp)) { shows.indices.forEach { Box(Modifier.size(7.dp).clip(CircleShape).background(Color.White.copy(alpha = if (it == at.currentPage) 1f else 0.4f))) } }
        if (shows.any { it.second }) IconButton({ heard = !heard }, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(top = 44.dp, end = 4.dp).testTag("sound").semantics { contentDescription = Phone.say(if (heard) "soundoff" else "soundon") }) { Icon(if (heard) "fas fa-volume-high" else "fas fa-volume-xmark", 20.sp, Color.White) }
    }
}
/** the words of a slide, at its foot, over the dark that makes them read */
@Composable private fun BoxScope.Foot(content: @Composable ColumnScope.() -> Unit) { val high = LocalConfiguration.current.screenHeightDp
    Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.55f), Color.Black.copy(alpha = 0.88f))))) {
        Dressed(true) { CompositionLocalProvider(LocalContentColor provides Color.White) { Column(Modifier.fillMaxWidth().heightIn(max = (high * 0.66f).dp).padding(start = 18.dp, end = 18.dp, top = 56.dp, bottom = 14.dp), Arrangement.spacedBy(10.dp), content = content) } } } }
@Composable private fun Says(title: String, text: String, modifier: Modifier = Modifier) = Column(modifier.verticalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) {
    if (title.isNotEmpty()) Text(title, fontSize = 26.sp, lineHeight = 32.sp, fontWeight = FontWeight.Bold, color = Color.White); if (text.isNotEmpty()) Words(text, color = Color.White.copy(alpha = 0.92f), size = 17.sp, link = Color(0xFF9CC4FF)) }
@Composable private fun Press(name: String, tag: String, on: Boolean = true, modifier: Modifier = Modifier, press: () -> Unit) = Button(press, modifier.heightIn(min = 50.dp).testTag(tag), on, RoundedCornerShape(14.dp), ButtonDefaults.buttonColors(Color.White, Color.Black, Color.White.copy(alpha = 0.3f), Color.White.copy(alpha = 0.7f))) { Text(name, fontSize = 17.sp, fontWeight = FontWeight.SemiBold) }

/** The intents a page of the site shows one after another: a swipe up goes on, and a press leads into what one begins */
@OptIn(ExperimentalFoundationApi::class)
@Composable fun Slides(w: World?, all: List<Obj>, open: (String) -> Unit, more: () -> Unit) {
    if (all.isEmpty()) return Nothing(said("nothing")); val at = rememberPagerState { all.size }; LaunchedEffect(at.currentPage, all.size) { if (at.currentPage >= all.size - 4) more() }
    VerticalPager(at, Modifier.fillMaxSize().background(Color.Black).testTag("slides"), key = { all[it]["at"].text() + it }) { i -> val r = all[i]; val shows = shown(r)
        Box(Modifier.fillMaxSize().testTag("slide ${r["card"].text()}")) {
            Behind(shows, all.take(i).lastOrNull { shown(it).any { x -> !x.second } }?.let { shown(it).first { x -> !x.second }.first } ?: "", at.currentPage == i)
            Foot {
                val who = r["who"].text(); if (who.isNotEmpty()) Row(Modifier.pressed { open(r["at"].text()) }, verticalAlignment = Alignment.CenterVertically) { Cover(Entity(0, 0, "", who, r["face"].text(), "", emptyList()), 32.dp, true); Text(who, Modifier.padding(start = 10.dp), Color.White, 16.sp, fontWeight = FontWeight.SemiBold); Text(r["when"].text(), Modifier.padding(start = 8.dp), Color.White.copy(alpha = 0.7f), 14.sp) }
                Says(r["card"].text(), r["text"].text(), Modifier.weight(1f, false))
                Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(18.dp), Alignment.CenterVertically) { val walk = r["walk"].text(); if (walk.isNotEmpty()) Press(said("start"), "start") { open(walk) }; Pressed(w, r["press"].obj(), Color.White) }
            }
        }
    }
}
private fun shown(r: Obj): List<Pair<String, Boolean>> = r["photos"].list().map { it.text() to false } + r["films"].list().map { it.text() to true }

/** What its reader says of an intent with one press: that they like it, and that they keep it. It holds here at once, and goes out as anything else does */
@Composable fun Pressed(w: World?, p: Obj, color: Color) { val of = p["of"].long(); if (w == null || of <= 0) return
    for ((what, plain, n, had) in listOf(listOf("like", "fa-heart", p["likes"].long(), p["liked"] == true), listOf("save", "fa-bookmark", p["saves"].long(), p["saved"] == true))) { val key = what as String; val on = w.pressed(of, key) ?: (had as Boolean); val many = (n as Long) + (if (on && had == false) 1 else if (!on && had == true) -1 else 0)
        Row(Modifier.clip(RoundedCornerShape(10.dp)).pressed { Phone.did(Did(0, "", maxOf(0, Way.app), w.held.key(key), entityIn = w.held.me, intentIn = if (key == "save") of else 0, intentOut = if (key == "like") of else 0, takesBack = on)) }.padding(8.dp).testTag("$key $of").semantics(true) { contentDescription = Phone.say(key) }, verticalAlignment = Alignment.CenterVertically) {
            Icon((if (on) "fas " else "far ") + plain, 21.sp, if (on && key == "like") ink("red") else color); if (many > 0) Text(many.toString(), Modifier.padding(start = 7.dp), color, 15.sp) } }
}

/** A tree, gone through: each step on a screen of its own. A swipe up goes on once what has to be answered is, and a swipe down goes back. Where somebody is, is kept on this phone; what they answer goes to Mench for whoever is signed in */
@OptIn(ExperimentalFoundationApi::class)
@Composable fun Walk(w: World?, page: Obj) {
    // (the page is read again while somebody goes through it, and says by then what they answered meanwhile: where they are stays)
    val tree = remember(page["walk"].obj()["steps"]) { Tree(page["walk"].obj()) }; val told = remember(tree) { mutableStateMapOf<String, Reply>().apply { putAll(tree.before); putAll(Walked.of(tree)) } }; var way by remember(tree) { mutableStateOf(tree.reach(told)) }; var over by remember(tree) { mutableStateOf(false) }; val web = LocalUriHandler.current; val scope = rememberCoroutineScope()
    val own = way.filter { !it.passed }; val next = tree.after(way, told); val lacks = tree.lacks(way.last().tag, told); val count = own.size + (if (lacks.isEmpty()) 1 else 0); val at = rememberPagerState(own.size - 1) { count }
    /** what was gone through is written as it is left behind, each once as it stands: here for whoever has no account, and on Mench for everybody else */
    fun left(tag: String) { val r = told[tag] ?: Reply(); if (r.done && (w == null || Walked.sent[tree.root + tag] == r)) return; val now = r.copy(done = true, photos = emptyList(), sent = r.sent || r.photos.isNotEmpty()); told[tag] = now; Walked.keep(tree, told); if (w == null) return; Walked.sent[tree.root + tag] = now
        tree.stops[tag]?.let { s -> Phone.did(Did(0, "", SLIDE, w.held.key("went"), entityIn = w.held.me, intentIn = s.id, intentOut = tree.id, links = tree.links(tag, r, w.held::key), photos = r.photos)) } }
    fun set(tag: String, r: Reply) { told[tag] = r.copy(done = false); val i = way.indexOfFirst { it.tag == tag }; if (i >= 0 && i < way.size - 1) way = way.take(i + 1); Walked.keep(tree, told) }
    // (what was gone through before they signed in goes with them)
    LaunchedEffect(tree, w != null) { if (w != null) for ((tag, r) in told.toMap()) if (r.done && tag !in tree.before && Walked.sent[tree.root + tag] == null) { told[tag] = r.copy(done = false); left(tag) } }
    // (the pager has come to rest on the step after the last: that one is gone through, and the way is one longer. On one before: the way is that much shorter)
    LaunchedEffect(at.settledPage, way.size) { val i = at.settledPage; if (i == own.size && !over) { left(own.last().tag); if (next != null) way = next else over = true } else if (i < own.size - 1) { val to = way.indexOf(own[i]); way = way.take(to + 1); over = false } else if (i < own.size) over = false }
    // (whoever goes on is done typing)
    val typing = LocalFocusManager.current; LaunchedEffect(at.targetPage) { typing.clearFocus() }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        VerticalPager(at, Modifier.fillMaxSize().testTag("walk"), key = { i -> own.getOrNull(i)?.tag ?: next?.last()?.tag ?: "end" }) { i ->
            val s = tree.stops[own.getOrNull(i)?.tag ?: next?.last()?.tag ?: ""]; val under = own.take(i).lastOrNull { x -> tree.stops[x.tag]?.shows?.any { !it.second } == true }?.let { x -> tree.stops[x.tag]!!.shows.first { !it.second }.first } ?: ""
            if (s == null) Box(Modifier.fillMaxSize().testTag("end")) { Behind(emptyList(), under, false); Column(Modifier.align(Alignment.Center).padding(32.dp), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally) { Icon("fas fa-circle-check", 54.sp, Color.White); Text(said("gonethrough"), color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.Bold); Text(said(if (w == null) "keptonphone" else "keptonmench"), color = Color.White.copy(alpha = 0.8f), fontSize = 16.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center); Press(said("done"), "walk done") { Way.back() } } }
            else Box(Modifier.fillMaxSize().imePadding().testTag("step ${s.title}")) { Behind(s.shows, under, at.currentPage == i); val r = told[s.tag] ?: Reply()
                Foot {
                    Says(s.title, s.text, Modifier.weight(1f, false)); if (s.pick.isNotEmpty()) Options(s, r, Modifier.weight(1f, false)) { set(s.tag, it) }
                    for (k in s.asks) if (k == "file") (if (w != null) Taken(r.photos, if (s.need) 1 else 0, "photo ${s.title}") { set(s.tag, r.copy(photos = it)) } else Text(said("signtoanswer"), color = Color.White)) else Written(k, r.values[k] ?: "", "fill ${s.title}") { set(s.tag, r.copy(values = r.values + (k to it))) }
                    val rest = tree.left(way, told); val now = tree.lacks(s.tag, told)
                    Row(Modifier.fillMaxWidth().navigationBarsPadding(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                        if (i > 0) IconButton({ scope.launch { at.animateScrollToPage(i - 1) } }, Modifier.testTag("walk back").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-arrow-up", 20.sp, Color.White) }
                        Text("${i + 1} / ${own.size + rest}", Modifier.weight(1f), Color.White.copy(alpha = 0.7f), 14.sp)
                        if (now == "web") Press(said("website"), "walk web") { web.openUri(Phone.site.address + "/slide/" + tree.root) } else Press(said(if (i == 0) "start" else if (now.isEmpty() && (s.asks.isNotEmpty() || s.pick.isNotEmpty()) && r.picks.isEmpty() && r.values.isEmpty() && r.photos.isEmpty() && !r.sent) "skip" else "next"), "walk next", now.isEmpty()) { scope.launch { at.animateScrollToPage(i + 1) } }
                    }
                }
            }
        }
        IconButton({ Way.back() }, Modifier.align(Alignment.TopStart).statusBarsPadding().padding(4.dp).testTag("walk close").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-xmark", 24.sp, Color.White) }
    }
}
@Composable private fun Options(s: Stop, r: Reply, modifier: Modifier, set: (Reply) -> Unit) = Column(modifier.verticalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { s.options.forEachIndexed { i, o -> val tag = s.tags[i]; val on = tag in r.picks
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (on) Color.White else Color.White.copy(alpha = 0.18f)).pressed { set(r.copy(picks = if (s.pick == "single") listOf(tag) else if (on) r.picks - tag else r.picks + tag)) }.padding(horizontal = 14.dp, vertical = 13.dp).testTag("option ${o.title}"), verticalAlignment = Alignment.CenterVertically) {
        Text(o.title, Modifier.weight(1f), if (on) Color.Black else Color.White, 17.sp, fontWeight = FontWeight.SemiBold); if (o.words.isNotEmpty()) Text(o.words, Modifier.padding(start = 10.dp), if (on) Color.Black else Color.White, 15.sp); if (on) Icon("fas fa-check", 17.sp, Color.Black, Modifier.padding(start = 10.dp)) } } }
@Composable private fun Written(kind: String, value: String, tag: String, set: (String) -> Unit) = Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(ink("bg"))) { Filled(kind, value, if (kind == "date") "2027-12-31" else said("write"), Modifier.testTag(tag), set) }

/** Where somebody stands in each tree, and what they answered, kept on this phone: for whoever has no account it is the only place, and nothing of it is sent anywhere */
private object Walked {
    val sent = HashMap<String, Reply>()
    fun of(t: Tree): Map<String, Reply> = Json.read(Phone.store.said("walk " + t.root).ifEmpty { "{}" }).obj().mapValues { (_, v) -> val o = v.obj(); Reply(o["picks"].list().map { it.text() }, o["values"].obj().mapValues { it.value.text() }, sent = o["sent"] == true, done = o["done"] == true) }.filterKeys { it in t.stops }
    fun keep(t: Tree, said: Map<String, Reply>) = Phone.store.say("walk " + t.root, Json.write(said.mapValues { (_, r) -> mapOf("picks" to r.picks, "values" to r.values, "sent" to r.sent, "done" to r.done) }))
}
