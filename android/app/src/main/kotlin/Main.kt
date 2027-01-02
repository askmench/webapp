// The app begins here: who it is, the menu of its site, and the page in front. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import java.time.Instant
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** A page over the menu */
sealed interface Page {
    data class Todo(val task: Long) : Page
    /** `task`: the one it was opened from: it is filled in for its home, and answers it */
    data class Form(val app: Long, val root: Long, val task: Long = 0) : Page
    data class Chat(val with: List<Long>) : Page
    data class Shots(val most: Int, val had: List<String>, val done: (List<String>) -> Unit) : Page
    data class Photo(val url: String) : Page
    data class Shown(val url: String) : Page
    data class Site(val at: String) : Page
    data object NewTask : Page
    data object NewChat : Page
    data object You : Page
    data object Enter : Page
}
/** whether what it shows fills the screen on black: a photo, a film, the camera, and what Slide shows */
private fun black(p: Page) = p is Page.Shots || p is Page.Photo || p is Page.Shown || (p is Page.Site && full(p.at))
/** Where somebody is: the app of the menu, and what was opened over it */
object Way {
    /** what stands for the apps of the menu that the bar at the bottom has no room for */
    const val MORE = -1L
    var app by mutableLongStateOf(0L)
    val pages = mutableStateListOf<Page>()
    fun open(p: Page) { pages.add(p) }
    fun back() { pages.removeLastOrNull() }
    /** an address of the site that was pressed somewhere on this phone: a task, a conversation, an app of the menu */
    fun follow(path: String, w: World?) {
        val p = path.trim('/').split('/').map { android.net.Uri.decode(it) }; if (w == null || p.isEmpty()) return; val first = w.held.menu.firstOrNull { w.entities[it]?.handle.equals(p[0], true) }
        if (first != null) { app = first; pages.clear() }; val what = p.getOrNull(1) ?: return
        if (first == w.held.key("tasks")) w.intents.values.firstOrNull { it.hashtag.equals(what, true) && it.id in w.may }?.let { open(Page.Todo(it.id)) }
        else if (first == w.held.key("messages")) what.split('+').mapNotNull { h -> w.entities.values.firstOrNull { it.handle.equals(h.removePrefix("@"), true) }?.id }.takeIf { it.isNotEmpty() }?.let { open(Page.Chat(it)) }
    }
}

class Main : ComponentActivity() {
    private var address by mutableStateOf("")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState); enableEdgeToEdge(); Phone.start(this, intent.getStringExtra("site") ?: BuildConfig.SITE); taken(intent); Sync.often(this)
        setContent { Dressed { Box(Modifier.fillMaxSize().background(ink("bg")).semantics { testTagsAsResourceId = true }) { App(address) { address = "" } } } }
    }
    override fun onNewIntent(intent: android.content.Intent) { super.onNewIntent(intent); taken(intent) }
    private fun taken(i: android.content.Intent) { address = i.data?.path ?: i.getLongExtra("task", 0).let { if (it > 0) "task:$it" else "" } }
}

@Composable fun App(address: String, followed: () -> Unit) {
    val owner = LocalLifecycleOwner.current; LaunchedEffect(owner) { owner.repeatOnLifecycle(Lifecycle.State.STARTED) { Phone.listen() } }
    val w = Phone.world
    LaunchedEffect(Phone.signed) { if (Phone.signed) Way.pages.remove(Page.Enter) }
    // (once another page is in front, whoever typed on the one before is done: a keyboard that stays would hide what can be done here)
    val typing = LocalSoftwareKeyboardController.current; val focus = LocalFocusManager.current; LaunchedEffect(Way.app, Way.pages.lastOrNull()) { focus.clearFocus(); typing?.hide() }
    LaunchedEffect(address, w) { if (address.isNotEmpty() && w != null) { if (address.startsWith("task:")) Way.open(Page.Todo(address.drop(5).toLong())) else Way.follow(address, w); followed() } }
    when {
        // (what the site has open for whoever has no account lies over it, or is what the app opens on)
        !Phone.signed && w == null -> { if (Phone.look.open.isEmpty()) SignIn() else Around(Phone.look.open); BackHandler(Way.pages.isNotEmpty()) { Way.back() }; Bright(Way.pages.lastOrNull()?.let(::black) ?: (Phone.look.open.isNotEmpty() && full(Way.app.toString())))
            for (p in Way.pages) key(p) { Surface(Modifier.fillMaxSize(), color = if (black(p)) Color.Black else ink("bg")) { when (p) { is Page.Site -> SitePage(null, p.at); is Page.Photo -> PhotoPage(p.url); is Page.Shown -> FilmPage(p.url); Page.Enter -> SignIn(true); else -> Unit } } } }
        w == null -> Whole { Progress(); Spacer(Modifier.height(16.dp)); Text(said(if (Phone.signal) "getting" else "nosignal"), color = ink("muted")) }
        Phone.old -> Whole { Text(said("tooold", w.held.number("shows", 3)), textAlign = TextAlign.Center, fontSize = 17.sp); Spacer(Modifier.height(20.dp)); Main(said("retry")) { Phone.scope.launch { Phone.sync() } } }
        else -> Frame(w)
    }
}
@Composable fun Progress() = CircularProgressIndicator(Modifier.size(32.dp), color = LocalContentColor.current, strokeWidth = 3.dp)
@Composable private fun Whole(content: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxSize().safeDrawingPadding().padding(32.dp), Arrangement.Center, Alignment.CenterHorizontally, content)

/** on a black page the hour and the battery are white */
@Composable private fun Bright(black: Boolean) { val view = LocalView.current; val night = isSystemInDarkTheme(); LaunchedEffect(black, night) { (view.context as? android.app.Activity)?.let { WindowCompat.getInsetsController(it.window, view).isAppearanceLightStatusBars = !black && !night } } }
/** the bar at the bottom: the apps that have a place in it, and how many wait in each */
@Composable private fun Bar(bar: List<Entity>, on: Long, n: (Long) -> Int, take: (Long) -> Unit) { Rule(); NavigationBar(containerColor = ink("bg"), tonalElevation = 0.dp) { bar.forEach { u -> val more = u.id == Way.MORE; val waits = n(u.id)
    NavigationBarItem(on == u.id, { take(u.id) }, { BadgedBox({ if (waits > 0) Badge(containerColor = ink("red"), contentColor = Color.White) { Text(waits.toString()) } }) { if (more) Icon("fas fa-ellipsis", 22.sp) else Worn(u) } }, Modifier.testTag("menu " + if (more) "More" else u.name), label = { Text(u.name, fontSize = 12.sp, maxLines = 1) },
        colors = NavigationBarItemDefaults.colors(selectedIconColor = ink("ink"), selectedTextColor = ink("ink"), indicatorColor = ink("hover"), unselectedIconColor = ink("muted"), unselectedTextColor = ink("muted"))) } } }
/** The apps that need no account, for whoever has not signed in */
@Composable private fun Around(open: List<Entity>) { if (open.none { it.id == Way.app }) Way.app = open[0].id; val at = Way.app.toString(); val whole = full(at)
    val types = WindowInsets.ime.getBottom(LocalDensity.current) > 0
    Column(Modifier.fillMaxSize().imePadding()) { Box(Modifier.weight(1f)) { Column(Modifier.fillMaxSize().then(if (whole) Modifier else Modifier.statusBarsPadding())) {
        if (!whole) Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 8.dp, top = 6.dp), verticalAlignment = Alignment.CenterVertically) { Text(open.first { it.id == Way.app }.name, Modifier.weight(1f).padding(vertical = 10.dp), fontSize = 28.sp, fontWeight = FontWeight.Bold); TextButton({ Way.open(Page.Enter) }, Modifier.testTag("enter")) { Text(said("signin"), color = ink("blue"), fontSize = 16.sp, fontWeight = FontWeight.SemiBold) } }
        key(at) { SitePage(null, at, true) } }
        if (whole) Button({ Way.open(Page.Enter) }, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(8.dp).testTag("enter"), colors = ButtonDefaults.buttonColors(Color.Black.copy(alpha = 0.45f), Color.White)) { Text(said("signin"), fontSize = 15.sp, fontWeight = FontWeight.SemiBold) } }
        if (open.size > 1 && !types) Bar(open.take(5), Way.app, { 0 }) { Way.app = it } } }

@Composable private fun Frame(w: World) {
    // (the parts that are made for phones, by the number of the app on Mench, and the apps the site makes pages of. What the bar has no room for stands behind its last place)
    val made = listOf(w.held.key("tasks"), w.held.key("operations"), w.held.key("messages")); val menu = w.held.menu.filter { it in made || it in w.held.pages }; val more = menu.size > 5; val bar = if (more) menu.take(4) + Way.MORE else menu; if (menu.isNotEmpty() && Way.app !in menu && !(more && Way.app == Way.MORE)) Way.app = menu[0]
    val called = @Composable { id: Long -> if (id == Way.MORE) said("more") else w.name(id) }
    Asks()
    // (what Slide shows fills the screen down to the bar)
    val whole = Way.app !in made && Way.app != Way.MORE && full(Way.app.toString()); Bright(Way.pages.lastOrNull()?.let(::black) ?: whole)
    // (while somebody types, the keyboard has the room of the bar)
    val types = WindowInsets.ime.getBottom(LocalDensity.current) > 0
    Column(Modifier.fillMaxSize().imePadding()) {
        Box(Modifier.weight(1f)) { if (whole) { SitePage(w, Way.app.toString(), true); IconButton({ Way.open(Page.You) }, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(end = 4.dp).testTag("you").semantics { contentDescription = Phone.say("you") }) { Cover(w.entities[w.held.me], 34.dp, true) }
            if (Way.app !in bar) IconButton({ Way.app = Way.MORE }, Modifier.statusBarsPadding().testTag("to more").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-arrow-left", 20.sp, Color.White) } }
        else Column(Modifier.fillMaxSize().statusBarsPadding()) {
            Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 8.dp, top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                if (Way.app !in bar) IconButton({ Way.app = Way.MORE }, Modifier.testTag("to more").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-arrow-left", 20.sp) }
                // (on a site that is there for many companies, whoever works for one sees whose app it is)
                if (Phone.look.company.isNotEmpty() && Phone.look.logo.isNotEmpty()) { Cover(Entity(0, 0, "", Phone.look.name, Phone.look.logo, "", emptyList()), 32.dp); Spacer(Modifier.width(10.dp)) }
                Text(called(Way.app), Modifier.weight(1f).padding(vertical = 10.dp), fontSize = 28.sp, fontWeight = FontWeight.Bold)
                IconButton({ Way.open(Page.You) }, Modifier.testTag("you").semantics { contentDescription = Phone.say("you") }) { Cover(w.entities[w.held.me], 34.dp, true) }
            }
            Waits(w); Box(Modifier.weight(1f)) { when (Way.app) { made[0] -> Tasks(w); made[1] -> Operations(w); made[2] -> Messages(w); Way.MORE -> MoreApps(w, menu.drop(4)); else -> SitePage(w, Way.app.toString(), true) } }
        } }
        if (menu.size > 1 && !types) Bar(bar.map { id -> w.entities[id]?.copy(id = id) ?: Entity(id, 0, "", if (id == Way.MORE) Phone.say("more") else "", "", "", emptyList()) }, if (Way.app in bar) Way.app else Way.MORE, { id -> w.held.also[id].orEmpty().sumOf { it["n"].long().toInt() } + if (id == made[2]) w.talks.count { it.unread } else 0 }) { Way.app = it }
    }
    BackHandler(Way.app !in bar && Way.pages.isEmpty()) { Way.app = Way.MORE }; BackHandler(Way.pages.isNotEmpty()) { Way.back() }
    for (p in Way.pages) key(p) { Surface(Modifier.fillMaxSize(), color = if (black(p)) Color.Black else ink("bg")) { when (p) {
        is Page.Todo -> TaskPage(w, p.task); is Page.Form -> FormPage(w, p.app, p.root, p.task); is Page.Chat -> ChatPage(w, p.with); is Page.Shots -> Camera(p.most, p.had, p.done); is Page.Photo -> PhotoPage(p.url); is Page.Shown -> FilmPage(p.url); is Page.Site -> SitePage(w, p.at); Page.NewTask -> NewTask(w); Page.NewChat -> NewChat(w); Page.You -> You(w); Page.Enter -> Unit
    } } }
}
/** what an app wears in the bar: an icon as it is, an emoji in the same size */
@Composable private fun Worn(u: Entity?) { val c = u?.cover ?: ""; if (c.isEmpty() || c.contains("fa-")) Icon(c, 22.sp) else if (c.startsWith("http") || c.startsWith("/")) Picture(c, Modifier.size(24.dp).clip(RoundedCornerShape(6.dp)), 100) else Text(c, fontSize = 20.sp) }
/** the apps of the menu that the bar has no room for */
@Composable private fun MoreApps(w: World, apps: List<Long>) = Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(vertical = 6.dp)) { apps.forEach { id -> val u = w.entities[id]
    Row(Modifier.fillMaxWidth().pressed { Way.app = id }.padding(horizontal = 16.dp, vertical = 12.dp).testTag("app ${u?.name ?: ""}"), verticalAlignment = Alignment.CenterVertically) { Cover(u, 52.dp); Column(Modifier.weight(1f).padding(start = 14.dp)) { Text(u?.name ?: "", fontSize = 18.sp, fontWeight = FontWeight.SemiBold); val about = u?.bio ?: ""; if (about.isNotEmpty()) Quiet(about, lines = 2) }; Icon("far fa-chevron-right", 14.sp, ink("muted")) } } }
/** what waits here, and since when there is no signal */
@Composable fun Waits(w: World) {
    // (what goes out at once is not worth a line: one stands here where there is no signal, or where something has waited for a while)
    val n = w.did.count { it.type != w.held.key("opened") }; var long by remember { mutableStateOf(false) }; LaunchedEffect(n > 0) { long = false; if (n > 0) { delay(8000); long = true } }
    Phone.refused.lastOrNull()?.let { d -> Text(said("notsent", d.trouble), Modifier.fillMaxWidth().background(ink("red")).pressed { Way.open(Page.You) }.padding(horizontal = 16.dp, vertical = 8.dp).testTag("refused"), Color.White, 14.sp) }; if (Phone.signal && !(n > 0 && long)) return
    Text(listOfNotNull(if (Phone.signal) null else said("offline", Say.ago(Instant.ofEpochMilli(Phone.at).toString())), if (n > 0) said("waiting", n) else null).joinToString(". "), Modifier.fillMaxWidth().background(ink("soft")).padding(horizontal = 16.dp, vertical = 8.dp).testTag("waits"), fontSize = 14.sp)
}
/** the top of a page over the menu: its name, and the way back */
@Composable fun Top(title: String, more: @Composable RowScope.() -> Unit = {}) = Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 4.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
    IconButton({ Way.back() }, Modifier.testTag("back").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-arrow-left", 20.sp) }
    Text(title, Modifier.weight(1f).padding(start = 4.dp), fontSize = 18.sp, fontWeight = FontWeight.SemiBold, maxLines = 1); more()
}
/** a phone lets an app tell of something only where it is asked: once, as the first tasks are there */
@Composable private fun Asks() { if (Build.VERSION.SDK_INT < 33) return; val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}; LaunchedEffect(Unit) { ask.launch(Manifest.permission.POST_NOTIFICATIONS) } }
/** a photo or a film, as large as the phone */
@Composable private fun Large(modifier: Modifier = Modifier, shown: @Composable () -> Unit) = Box(modifier.fillMaxSize().background(Color.Black)) { shown(); IconButton({ Way.back() }, Modifier.statusBarsPadding().padding(4.dp).testTag("shown close").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-xmark", 24.sp, Color.White) } }
@Composable private fun FilmPage(url: String) { Large { Film(url, true, Modifier.fillMaxSize()) }; LaunchedEffect(Unit) { heard = true } }
@Composable fun PhotoPage(url: String) = Large(Modifier.pressed { Way.back() }) { Picture(url, Modifier.fillMaxSize(), 2000, ContentScale.Fit) }

/* ---------- who it is ---------- */
/** `over`: it was opened over the apps that need no account, and the way back leads to them */
@Composable private fun SignIn(over: Boolean = false) {
    var contact by remember { mutableStateOf("") }; var code by remember { mutableStateOf("") }; var ticket by remember { mutableStateOf("") }; var pass by remember { mutableStateOf("") }; var name by remember { mutableStateOf("") }; var no by remember { mutableStateOf("") }; var busy by remember { mutableStateOf(false) }
    fun next() { if (busy || (if (pass.isNotEmpty()) name else if (ticket.isEmpty()) contact else code).isBlank()) return; busy = true; no = ""; Phone.scope.launch {
        if (pass.isNotEmpty()) no = Phone.join(name.trim(), pass) else if (ticket.isEmpty()) Phone.code(contact.trim()).let { (t, why) -> ticket = t; no = why } else no = Phone.enter(contact.trim(), code, ticket) { p, called -> pass = p; name = called }; busy = false } }
    Box(Modifier.fillMaxSize()) { Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp), Arrangement.Center, Alignment.CenterHorizontally) {
        // (the picture the site wears on Mench. One that wears an icon or an emoji there shows what the app itself wears)
        val logo = Phone.look.logo; val as_ = Modifier.size(84.dp).clip(RoundedCornerShape(18.dp)); if (logo.startsWith("http") || logo.startsWith("/")) Picture(logo, as_, 400) else Image(painterResource(R.drawable.logo), null, as_)
        Text(Phone.called, Modifier.padding(top = 18.dp, bottom = 28.dp), fontSize = 28.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
        // (whoever is new says their name, and then has an account)
        if (pass.isNotEmpty()) { Text(said("confirmed", contact.trim()), Modifier.fillMaxWidth().padding(bottom = 14.dp), ink("muted"), 16.sp); OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth().testTag("name"), label = { Text(said("yourname")) }, singleLine = true, keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Go), keyboardActions = KeyboardActions { next() }, shape = RoundedCornerShape(12.dp)) }
        else if (ticket.isEmpty()) OutlinedTextField(contact, { contact = it }, Modifier.fillMaxWidth().testTag("contact"), label = { Text(said("address")) }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Go, autoCorrectEnabled = false), keyboardActions = KeyboardActions { next() }, shape = RoundedCornerShape(12.dp))
        else OutlinedTextField(code, { code = it.filter(Char::isDigit).take(8) }, Modifier.fillMaxWidth().testTag("code"), label = { Text(said("code")) }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Go), keyboardActions = KeyboardActions { next() }, shape = RoundedCornerShape(12.dp))
        if (no.isNotEmpty()) Text(no, Modifier.fillMaxWidth().padding(top = 10.dp).testTag("no"), color = ink("red"))
        Main(said(if (ticket.isEmpty()) "sendcode" else "signin"), Modifier.fillMaxWidth().padding(top = 16.dp).testTag("go"), !busy) { next() }
        if (ticket.isNotEmpty()) TextButton({ ticket = ""; code = ""; pass = ""; no = "" }, Modifier.padding(top = 8.dp)) { Text(said("another"), color = ink("blue")) }
        // what the site has open for whoever has no account
        if (ticket.isEmpty() && Phone.look.doors.isNotEmpty()) Column(Modifier.fillMaxWidth().padding(top = 28.dp)) { Text(said("noaccount"), Modifier.padding(bottom = 8.dp), fontSize = 17.sp, fontWeight = FontWeight.Bold); Phone.look.doors.forEachIndexed { i, d -> if (i > 0) Rule()
            Row(Modifier.fillMaxWidth().pressed { Way.open(Page.Site(d["at"].text())) }.padding(vertical = 12.dp).testTag("door ${d["title"].text()}"), verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(d["title"].text(), fontSize = 17.sp, fontWeight = FontWeight.SemiBold); Quiet(d["about"].text(), lines = 3) }; Icon("far fa-chevron-right", 14.sp, ink("muted"), Modifier.padding(start = 10.dp)) } } }
        Policy()
    }
    if (over) IconButton({ Way.back() }, Modifier.align(Alignment.TopStart).statusBarsPadding().padding(4.dp).testTag("back").semantics { contentDescription = Phone.say("back") }) { Icon("far fa-arrow-left", 20.sp) } }
}
/** where the privacy policy is read, before and after somebody has signed in */
@Composable private fun Policy() { val web = LocalUriHandler.current; val at = Phone.look.policy; if (at.isNotEmpty()) TextButton({ web.openUri(Phone.site.address + "/" + at) }, Modifier.padding(top = 10.dp)) { Text(said("privacy"), color = ink("muted"), fontSize = 15.sp) } }
@Composable private fun You(w: World) {
    var erase by remember { mutableStateOf<Pair<String, String>?>(null) }; val scope = rememberCoroutineScope(); fun erasing(press: String = "") { scope.launch { erase = Phone.erasing(press) } }
    val web = LocalUriHandler.current; var sure by remember { mutableStateOf(false) }; val waits = remember(w) { Phone.waiting().filter { it.type != w.held.key("opened") } }; val me = w.entities[w.held.me]
    Column(Modifier.fillMaxSize()) { Top(said("you")); Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding().padding(16.dp), Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) { Cover(me, 60.dp, true); Column(Modifier.padding(start = 14.dp)) { Text(me?.name ?: "", fontSize = 22.sp, fontWeight = FontWeight.Bold); Quiet("@" + (me?.handle ?: "")) } }
        if (Phone.look.company.isNotEmpty()) Row(Modifier.testTag("company"), verticalAlignment = Alignment.CenterVertically) { Cover(Entity(0, 0, "", Phone.look.name, Phone.look.logo, "", emptyList()), 40.dp); Text(Phone.look.name, Modifier.padding(start = 12.dp), fontSize = 17.sp, fontWeight = FontWeight.SemiBold) }
        if (waits.isNotEmpty()) { Text(said("waiting", waits.size), Modifier.padding(top = 12.dp), fontWeight = FontWeight.Bold); waits.forEach { d -> Boxed {
            Text(called(w, d), fontWeight = FontWeight.SemiBold); Quiet(Say.ago(d.at)); if (d.trouble.isNotEmpty()) { Text(said("notsent", d.trouble), Modifier.padding(top = 6.dp), color = ink("red")); Row { TextButton({ Phone.retry(d) }) { Text(said("retry"), color = ink("blue")) }; TextButton({ Phone.dismiss(d) }, Modifier.testTag("dismiss")) { Text(said("dismiss"), color = ink("red")) } } }
        } } }
        Other(said("website"), Modifier.fillMaxWidth().padding(top = 12.dp)) { web.openUri(Phone.site.address) }
        Other(said("signout"), Modifier.fillMaxWidth().testTag("signout")) { sure = true }
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) { Policy(); if (Phone.has("erase")) TextButton({ erasing() }, Modifier.testTag("erase")) { Text(said("erase"), color = ink("muted"), fontSize = 15.sp) } }
    } }
    erase?.let { (says, press) -> AlertDialog({ erase = null }, { if (press.isNotEmpty()) TextButton({ erasing(press) }, Modifier.testTag("erase it")) { Text(said(press), color = ink(if (press == "erase") "red" else "blue")) } }, dismissButton = { TextButton({ erase = null }, Modifier.testTag("leave it")) { Text(said(if (press == "erase") "cancel" else "back"), color = ink("ink")) } }, title = { Text(said("erase")) }, text = { Text(says) }, containerColor = ink("bg")) }
    if (sure) AlertDialog({ sure = false }, { TextButton({ sure = false; Way.pages.clear(); Phone.signOut() }, Modifier.testTag("sure")) { Text(said("signout"), color = ink("red")) } }, dismissButton = { TextButton({ sure = false }) { Text(said("cancel"), color = ink("ink")) } }, title = { Text(said("signout")) }, text = if (waits.isEmpty()) null else ({ Text(said("leaving")) }), containerColor = ink("bg"))
}
/** what something that waits here is about */
fun called(w: World, d: Did): String {
    val task = d.links.firstOrNull { it.type == w.held.key("reply") }?.intentOut ?: if (d.type == w.held.key("listed")) d.intentOut else d.intentIn
    return w.intents[task]?.let(w::title)?.ifEmpty { null } ?: d.value.lineSequence().first().ifEmpty { w.name(d.app) }
}
