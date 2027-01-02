// App 3897375 on mench.com: Tasks, on a phone. What Mench is, in full: https://mench.com/about
package com.mench.phone

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/* ---------- the list ---------- */
@Composable fun Tasks(w: World) {
    val now = LocalDateTime.now(); val today = now.toLocalDate(); var which by remember { mutableStateOf("mine") }
    val open = w.tasks.filter { !it.closed }; val mine = open.filter { it.mine }; val free = open.filter { it.free }; val others = open.filter { !it.mine && !it.free }
    val also = w.held.also[w.held.key("tasks")].orEmpty(); val kinds = listOfNotNull("mine" to mine, if (free.isNotEmpty()) "free" to free else null, if (others.isNotEmpty()) "all" to open else null); val shown = (kinds.firstOrNull { it.first == which } ?: kinds[0]).second
    val late = shown.filter { w.late(it, now) }; val rest = shown.filter { it !in late }.groupBy { t -> t.at?.day?.let { if (it < today) today else it } }.toSortedMap(compareBy(nullsLast<LocalDate>()) { it })
    val done = w.tasks.filter { it.closed && it.mine }
    val beside = also.firstOrNull { it["at"].text() == which }?.get("at").text(); Column(Modifier.fillMaxSize()) {
    if (kinds.size + also.size > 1) TabRowOf { kinds.forEach { (k, of) -> TabOf(called(w, k), of.size, shown === of && beside.isEmpty(), "which $k") { which = k } }; Beside(also, beside) { which = it } }
    if (beside.isNotEmpty()) Box(Modifier.weight(1f)) { key(beside) { SitePage(w, today(beside), true) } } else Box(Modifier.weight(1f)) { LazyColumn(Modifier.fillMaxSize().testTag("tasks"), contentPadding = PaddingValues(bottom = 96.dp)) {
        if (late.isNotEmpty()) { item { Head(said("overdue"), color = ink("red")) }; items(late, { it.id }) { TaskRow(w, it, true) } }
        rest.forEach { (day, of) -> item { Head(day?.let { Say.day(it, today) } ?: said("noday")) }; items(of, { it.id }) { TaskRow(w, it, false) } }
        if (shown.isEmpty()) item { Nothing(said("nothing")) }
        if (which == "mine" && done.isNotEmpty()) { item { Head(said("done")) }; items(done, { it.id }) { TaskRow(w, it, false) } }
    }
        if (Phone.has("newtask")) FloatingActionButton({ Way.open(Page.NewTask) }, Modifier.align(Alignment.BottomEnd).padding(20.dp).testTag("new task").semantics { contentDescription = Phone.say("newtask") }, containerColor = ink("ink"), contentColor = ink("bg"), shape = CircleShape) { Icon("far fa-plus", 22.sp) }
    } }
}
@Composable private fun TaskRow(w: World, t: Task, late: Boolean) = Row(Modifier.fillMaxWidth().then(if (t.id < 0) Modifier else Modifier.pressed { Way.open(Page.Todo(t.id)) }).padding(horizontal = 16.dp, vertical = 10.dp).testTag("task " + t.title), verticalAlignment = Alignment.CenterVertically) {
    Cover(t.home ?: t.project, 44.dp)
    Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
        Text(t.title, fontSize = 17.sp, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis, color = ink(if (t.closed) "muted" else "ink"))
        val at = if (late) (t.due ?: t.start)?.let(Say::at) ?: "" else Say.span(t); val says = listOf(if (t.id < 0) said("unsent") else "", at, t.home?.bio ?: "", if (t.free) said("nobody") else if (!t.mine) t.people.joinToString(", ") { it.name } else "").filter { it.isNotEmpty() }
        if (says.isNotEmpty()) Text(says.joinToString(" · "), color = ink(if (late) "red" else "muted"), fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (t.all > 0 && !t.closed) Bar(t.done, t.all, Modifier.padding(top = 7.dp))
        if (!t.closed && w.asks(t.id) && "state" in w.may[t.id].orEmpty()) { val steps = w.steps(t.id); val waits = steps.count { w.waits(it, steps) }; if (waits > 0) Text(if (waits == 1) said("onewaits") else said("waitforyou", waits), Modifier.padding(top = 5.dp), ink("blue"), 14.sp, fontWeight = FontWeight.SemiBold) }
    }
    State(w, t.state)
}
@Composable fun Bar(done: Int, all: Int, modifier: Modifier = Modifier) = Row(modifier, verticalAlignment = Alignment.CenterVertically) {
    LinearProgressIndicator({ if (all == 0) 0f else done.toFloat() / all }, Modifier.weight(1f).height(5.dp).clip(CircleShape), color = ink("green"), trackColor = ink("line"), strokeCap = androidx.compose.ui.graphics.StrokeCap.Round, gapSize = 0.dp, drawStopIndicator = {})
    Quiet("$done / $all", Modifier.padding(start = 10.dp))
}
/** where something stands, in the picture its state has on Mench */
@Composable fun State(w: World, state: Long, size: Int = 22) = Icon(w.entities[state]?.cover ?: "far fa-circle", size.sp, ink(when (state) { w.held.key("finished") -> "green"; w.held.key("working") -> "orange"; w.held.key("cancelled") -> "red"; else -> "muted" }), Modifier.semantics { contentDescription = w.name(state) })

/** what a list of Tasks is called on Mench */
@Composable private fun called(w: World, k: String) = when (k) { "mine" -> w.name(w.held.key("mytasks")); "free" -> w.name(w.held.key("unassigned")); else -> "" }.ifEmpty { said(k) }

/* ---------- a new task ---------- */
/** What somebody wants to have done: for which home, in which project, by whom and by when, with photos. It stands in their list at once, and goes out as anything else does once there is a signal */
@OptIn(ExperimentalMaterial3Api::class)
@Composable fun NewTask(w: World) {
    val k = w.held::key; val homes = w.held.lists[k("homes")].orEmpty().mapNotNull { w.entities[it] }; var text by remember { mutableStateOf("") }; var home by remember { mutableStateOf<Entity?>(null) }; var project by remember { mutableStateOf(w.projects.firstOrNull()) }; var who by remember { mutableStateOf(w.entities[w.held.me]) }
    var day by remember { mutableStateOf<LocalDate?>(null) }; var hour by remember { mutableStateOf<LocalTime?>(null) }; var photos by remember { mutableStateOf(emptyList<String>()) }; var pick by remember { mutableStateOf("") }; var lacks by remember { mutableStateOf(false) }; val context = LocalContext.current
    @Composable fun Part(name: String, content: @Composable () -> Unit) = Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) { Text(name, fontSize = 17.sp, fontWeight = FontWeight.Bold); content() }
    Column(Modifier.fillMaxSize().imePadding()) {
        Top(said("newtask")); Waits(w)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp).testTag("form"), Arrangement.spacedBy(18.dp)) {
            Part(said("whattodo")) { Filled("text", text, said("write"), Modifier.testTag("what")) { text = it; lacks = false } }
            if (homes.isNotEmpty()) Part(said("whichhome")) { Picked(home, said("none"), "home") { pick = "home" } }
            if (w.projects.size > 1) Part(said("project")) { Picked(project, said("none"), "project") { pick = "project" } }
            Part(said("givento")) { Picked(who, said("nobody"), "who", true) { pick = "who" } }
            Part(said("duewhen")) { Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp)) { for ((kind, says) in listOf("day" to day?.let { Say.day(it, LocalDate.now()) }, "hour" to hour?.let { Say.hour(it) })) if (kind == "day" || day != null) OutlinedButton(calm { pick = kind }, Modifier.weight(1f).heightIn(min = 56.dp).testTag(kind), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { Text(says ?: said(kind), color = ink(if (says == null) "muted" else "ink"), fontSize = 16.sp) } } }
            Part(said("photos")) { Taken(photos, 0, "photos") { photos = it } }
        }
        Rule(); Column(Modifier.navigationBarsPadding().padding(12.dp)) {
            if (lacks) Text(said("needed", Phone.say("whattodo")), Modifier.padding(bottom = 8.dp).testTag("no"), color = ink("red"))
            // (who will read it is said before it is made)
            Row(Modifier.padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) { Icon("fas fa-lock", 12.sp, ink("muted")); Quiet(project?.let { said("onlypeople", it.name) } ?: said("onlyyou"), Modifier.padding(start = 8.dp).testTag("readers"), lines = 2) }
            Main(said("add"), Modifier.fillMaxWidth().testTag("add")) { if (text.isBlank()) lacks = true else { Phone.did(Did(0, "", k("tasks"), k("intent"), value = text.trim(), links = w.asks(project?.id ?: 0, home?.id ?: 0, who?.id ?: 0, day?.let { Moment(it, hour) }), photos = photos)); Way.back() } }
        }
    }
    when (pick) {
        "home" -> PickOne(homes, { pick = "" }, said("none")) { home = it; pick = "" }
        "project" -> PickOne(w.projects, { pick = "" }) { project = it; if (who != null && who?.id != w.held.me) who = w.entities[w.held.me]; pick = "" }
        "who" -> PickOne(listOfNotNull(w.entities[w.held.me]) + w.mates(project?.id ?: 0), { pick = "" }, said("nobody"), true) { who = it; pick = "" }
        // (days and hours are picked as everywhere on this phone)
        "day" -> PickDay(day, { pick = "" }) { day = it; if (it == null) hour = null; pick = "" }
        "hour" -> { val s = rememberTimePickerState(hour?.hour ?: 12, hour?.minute ?: 0, android.text.format.DateFormat.is24HourFormat(context)); AlertDialog({ pick = "" }, { TextButton({ hour = LocalTime.of(s.hour, s.minute); pick = "" }, Modifier.testTag("set")) { Text(said("use"), color = ink("blue")) } }, dismissButton = { TextButton({ hour = null; pick = "" }) { Text(said("none"), color = ink("ink")) } }, text = { TimePicker(s) }, containerColor = ink("bg")) }
    }
}

/** a day out of a calendar, or none */
@OptIn(ExperimentalMaterial3Api::class) @Composable fun PickDay(day: LocalDate?, close: () -> Unit, take: (LocalDate?) -> Unit) { val s = rememberDatePickerState((day ?: LocalDate.now()).toEpochDay() * 86400000L)
    DatePickerDialog(close, { TextButton({ take(s.selectedDateMillis?.let { LocalDate.ofEpochDay(Math.floorDiv(it, 86400000L)) }) }, Modifier.testTag("set")) { Text(said("use"), color = ink("blue")) } }, dismissButton = { TextButton({ take(null) }) { Text(said("none"), color = ink("ink")) } }) { DatePicker(s) } }

/* ---------- one task ---------- */
/** which tasks were opened here, and when: one that is opened again within half an hour was looked at once */
private val looked = HashMap<Long, Long>()
@OptIn(ExperimentalLayoutApi::class)
@Composable fun TaskPage(w: World, id: Long) {
    val t = w.task(id); val p = w.intents[id]; if (t == null || p == null) { LaunchedEffect(id) { Way.back() }; return }
    val k = w.held::key; val can = "state" in (w.may[id] ?: emptySet()); val steps = remember(w, id) { w.steps(id) }
    fun stand(to: String, step: Long = id, within: Long = id) = Phone.did(Did(0, "", k("tasks"), k("listed"), entityOut = k(to), intentIn = step, intentOut = within))
    LaunchedEffect(id) { val now = System.currentTimeMillis(); if (id > 0 && k("opened") > 0 && now - (looked[id] ?: 0) > 1800000) { looked[id] = now; Phone.did(Did(0, "", k("tasks"), k("opened"), entityIn = w.held.me, intentIn = id)) } }
    fun give(back: Boolean) = Phone.did(Did(0, "", k("tasks"), k("given"), entityIn = w.held.me, intentIn = id, takesBack = back))
    Column(Modifier.fillMaxSize().imePadding()) {
        Top(t.home?.name ?: t.project?.name ?: ""); Waits(w)
        // (all of it is there at once, so that what somebody typed stays while they look elsewhere on it)
        Column(Modifier.weight(1f).testTag("task").verticalScroll(rememberScrollState()).padding(bottom = 24.dp)) {
            Column(Modifier.padding(horizontal = 16.dp)) {
                Text(t.title, fontSize = 24.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold)
                Row(Modifier.padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) { State(w, t.state, 18); Text(w.name(t.state), Modifier.padding(start = 8.dp), fontSize = 16.sp, fontWeight = FontWeight.SemiBold) }
                if (t.at != null) Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) { val color = ink(if (w.late(t, LocalDateTime.now())) "red" else "ink"); Icon("far fa-clock", 17.sp, color); Text(Say.whole(w, t), Modifier.padding(start = 9.dp), color = color, fontSize = 16.sp) }
                // (where the phone will not ring for it, or not in time, that is said here, and pressing it leads to where it is changed)
                if (Phone.has(Phone.mute) && w.reminders(Instant.now(), ZoneId.systemDefault()).any { it.task == id }) { val context = LocalContext.current; Text(said(Phone.mute), Modifier.pressed { Reminders.settings(context) }.padding(top = 4.dp).testTag("mute"), ink("blue"), 14.sp) }
                t.home?.let { h -> Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) { Cover(h, 44.dp); Column(Modifier.padding(start = 12.dp)) { Text(h.name, fontSize = 16.sp, fontWeight = FontWeight.SemiBold); if (h.bio.isNotEmpty()) Quiet(h.bio) } } }
                if (!t.closed) w.held.ahead[id]?.let { a -> Row(Modifier.padding(top = 12.dp).semantics(true) {}.testTag("ahead")) { Icon("fas fa-user-group", 15.sp, ink("ink"), Modifier.padding(top = 4.dp)); Column(Modifier.padding(start = 9.dp)) { Quiet(said("nextguests")); Text(Say.ahead(a), fontSize = 16.sp) } } }
                Row(Modifier.padding(top = 12.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) { if (t.people.isEmpty()) Quiet(said("nobody")) else t.people.forEach { Cover(it, 30.dp, true); Quiet(it.name) } }
                val about = w.words(p); if (about.isNotEmpty()) { var whole by remember { mutableStateOf(false) }; val long = about.length > 260 || about.count { it == '\n' } > 6
                    Words(about, Modifier.padding(top = 16.dp), short = long && !whole); if (long) Text(said(if (whole) "less" else "more"), Modifier.pressed { whole = !whole }.padding(vertical = 8.dp).testTag("more"), color = ink("blue"), fontWeight = FontWeight.SemiBold) }
                if (w.files(p).isNotEmpty()) Shown(w, p, Modifier.padding(top = 12.dp))
                // (the agent of the site is asked about a task from here, and has it as its context)
                w.held.agent.takeIf { it["at"].text().isNotEmpty() && p.hashtag.isNotEmpty() }?.let { g -> Row(Modifier.padding(top = 12.dp).clip(RoundedCornerShape(12.dp)).background(ink("soft")).pressed { Way.open(Page.Site(g["at"].text() + "&about=%23" + p.hashtag)) }.padding(horizontal = 12.dp, vertical = 9.dp).testTag("ask"), verticalAlignment = Alignment.CenterVertically) {
                    Cover(Entity(0, 0, "", g["name"].text(), g["cover"].text(), "", emptyList()), 26.dp); Text(said("ask", g["name"].text()), Modifier.padding(start = 10.dp), fontSize = 16.sp, fontWeight = FontWeight.SemiBold) } }
            }
            if (steps.isNotEmpty()) Steps(w, t, steps, can) { s, to -> stand(to, s.id, if (s.task) s.id else s.within) }
            // what is reported of its home from here answers this task
            val forms = if (can && t.home != null) w.held.reports else emptyList()
            if (forms.isNotEmpty()) FlowRow(Modifier.padding(start = 16.dp, end = 16.dp, top = 20.dp), Arrangement.spacedBy(10.dp)) { forms.forEach { app -> OutlinedButton({ val form = w.held.forms[app].orEmpty().firstOrNull(); Way.open(if (form != null) Page.Form(app, form, id) else Page.Site("$app?home=" + t.home!!.handle)) }, Modifier.heightIn(min = 46.dp).testTag("report ${w.name(app)}"), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) { val c = w.entities[app]?.cover ?: ""; if (c.contains("fa-")) { Icon(c, 15.sp, ink("ink")); Spacer(Modifier.width(8.dp)) }; Text(w.name(app), color = ink("ink"), fontSize = 16.sp) } } }
            Text(said("updates"), Modifier.padding(start = 16.dp, top = 24.dp, bottom = 6.dp), fontSize = 18.sp, fontWeight = FontWeight.Bold)
            w.answers[id]?.forEach { a -> key("u", a.id) { Said(w, a) } }
            Write(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) { text, photos -> Phone.did(Did(0, "", k("tasks"), k("intent"), value = text, links = listOf(Link(0, k("reply"), intentOut = id)), photos = photos)) }
        }
        Rule(); val left = t.all - t.done
        // (while somebody types, the page is theirs)
        if (WindowInsets.ime.getBottom(LocalDensity.current) == 0) Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(12.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
            if (t.free) Main(said("takeit"), Modifier.weight(1f).testTag("take")) { give(false) }
            else if (can && t.closed) Other(said("reopen"), Modifier.weight(1f)) { stand("pending") }
            else if (can && t.working) { Other(said("pause")) { stand("pending") }; Main(if (left > 0) said("stillopen", left) else said("finish"), Modifier.weight(1f).testTag("finish"), left == 0) { stand("finished"); Way.back() } }
            else if (can) { if (t.mine) Other(said("letgo")) { give(true) }; Main(said("begin"), Modifier.weight(1f).testTag("begin")) { stand("working") } }
            else Quiet(w.name(t.state), Modifier.padding(8.dp))
        }
    }
}
/** The steps of a task. One that asks for a yes or a no of each of them opens on those that wait, with what they stand under; what is answered stays in its place, so that it can be changed */
@Composable private fun Steps(w: World, t: Task, steps: List<Step>, can: Boolean, stand: (Step, String) -> Unit) {
    val asks = can && w.asks(t.id); val waits = if (asks) steps.filter { w.waits(it, steps) } else emptyList(); val first = remember(t.id) { waits.map { it.within to it.id }.toSet() }; var all by remember(t.id) { mutableStateOf(waits.isEmpty()) }
    Row(Modifier.padding(start = 16.dp, end = 16.dp, top = 24.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) { Text(said("steps"), Modifier.padding(end = 16.dp), fontSize = 18.sp, fontWeight = FontWeight.Bold); Bar(t.done, t.all, Modifier.weight(1f)) }
    if (asks) { Text(if (waits.isEmpty()) said("nonewaits") else if (waits.size == 1) said("onewaits") else said("waitforyou", waits.size), Modifier.padding(horizontal = 16.dp).testTag("waits for you"), ink(if (waits.isEmpty()) "muted" else "ink"), 16.sp, fontWeight = FontWeight.SemiBold)
        if (first.isNotEmpty() && first.size < steps.size) Text(said(if (all) "onlythese" else "showall"), Modifier.pressed { all = !all }.padding(horizontal = 16.dp, vertical = 8.dp).testTag("which steps"), ink("blue"), 15.sp, fontWeight = FontWeight.SemiBold) }
    val shown = if (all) steps else { val on = steps.indices.filter { i -> (steps[i].within to steps[i].id) in first || steps[i] in waits }; val with = on.toMutableSet(); for (i in on) { var d = steps[i].depth; for (j in i - 1 downTo 0) if (steps[j].depth < d) { with.add(j); d = steps[j].depth } }; steps.filterIndexed { i, _ -> i in with } }
    shown.forEach { s -> key("s", s.within, s.id) { StepRow(w, s, steps, can, asks) { stand(s, if (w.closed(w.state(s, steps))) "pending" else "finished") } } }
}
/** a yes and a no: the one that was said is filled, and a press on it takes it back */
@Composable fun YesNo(w: World, said: Long, tag: String, modifier: Modifier = Modifier, say: (Long, Boolean) -> Unit) = Row(modifier, Arrangement.spacedBy(10.dp)) { for (what in listOf("yes", "no")) { val k = w.held.key(what); val on = said == k; val color = ink(if (what == "yes") "green" else "red")
    OutlinedButton({ say(k, on) }, Modifier.widthIn(min = 92.dp).heightIn(min = 44.dp).testTag("$what $tag").semantics { selected = on }, shape = RoundedCornerShape(12.dp), colors = ButtonDefaults.outlinedButtonColors(if (on) color else androidx.compose.ui.graphics.Color.Transparent), border = androidx.compose.foundation.BorderStroke(1.dp, if (on) color else ink("line"))) { Text(said(what), color = if (on) androidx.compose.ui.graphics.Color.White else ink("ink"), fontSize = 16.sp, fontWeight = FontWeight.SemiBold) } } }
@Composable private fun StepRow(w: World, s: Step, all: List<Step>, can: Boolean, asks: Boolean, turn: () -> Unit) {
    val p = w.intents[s.id] ?: return; val a = remember(w, s.id) { if (s.task) null else w.ask(s.id) }; val state = w.state(s, all); val done = w.closed(state); val title = w.title(p); val about = w.words(p)
    Row(Modifier.fillMaxWidth().padding(start = 16.dp + 22.dp * (s.depth - 1), end = 16.dp, top = if (s.group) 14.dp else 5.dp, bottom = 5.dp)) {
        // what asks something is checked off by its answer, and what stands over others with the last of them
        val press = if (can && a == null && !s.group) Modifier.pressed(turn) else Modifier
        Box(press.padding(top = 2.dp).size(34.dp).testTag("check $title").semantics { stateDescription = w.name(state) }, contentAlignment = Alignment.TopStart) { State(w, state, 24) }
        Column(Modifier.weight(1f).padding(start = 4.dp)) {
            Text(title, press.fillMaxWidth(), fontSize = 17.sp, lineHeight = 23.sp, fontWeight = if (s.group) FontWeight.Bold else FontWeight.Normal, color = ink(if (done) "muted" else "ink"))
            if (about.isNotEmpty()) Words(about, Modifier.padding(top = 2.dp), ink("muted"), 14.sp); if (w.files(p).isNotEmpty()) Shown(w, p, Modifier.padding(top = 8.dp))
            if (asks && w.open(s, all)) YesNo(w, w.told(s), title, Modifier.padding(top = 8.dp, bottom = 6.dp)) { what, back -> Phone.did(Did(0, "", w.held.key("tasks"), w.held.key("listed"), entityOut = what, intentIn = s.id, intentOut = if (s.task) s.id else s.within, takesBack = back)) }
            if (a != null) Asked(w, s, a, title, can)
        }
    }
}
/** what a step asks: a photo, a choice, words, a number. Its answer is an update of the task that names the step */
@Composable private fun Asked(w: World, s: Step, a: Ask, title: String, can: Boolean) {
    val had = w.answer(s.within, s.id); var again by remember(had?.id) { mutableStateOf(false) }; var g by remember(s.id) { mutableStateOf(Given()) }; val k = w.held::key
    if (had != null && !again) { Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) {
        val says = given(w, had, s.id); if (says.isNotEmpty()) Text(says, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.testTag("answer $title")); Shown(w, had, Modifier.padding(top = 4.dp)) }
        if (can) IconButton({ again = true; g = Given() }) { Icon("far fa-pen", 16.sp, ink("muted"), Modifier.semantics { contentDescription = Phone.say("edit") }) } }; return }
    if (!can) return
    fun send(x: Given) { Phone.did(Did(0, "", k("tasks"), k("intent"), links = listOf(Link(0, k("reply"), intentOut = s.within), Link(0, k("next"), intentOut = s.id, value = x.text.trim())) + x.picked.map { Link(0, k("next"), intentOut = it, value = (x.details[it] ?: "").trim()) }, photos = x.photos)); again = false }
    Column(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp)) {
        if (a.picks) Choices(a.options, "single" in a.inputs, g, title) { x -> g = x; if ("single" in a.inputs && a.writes == null && "file" !in a.inputs && x.picked.isNotEmpty() && a.options.none { it.id in x.picked && it.asks }) send(x) }
        a.writes?.let { Filled(it, g.text, said(if (a.need) "write" else "write"), Modifier.testTag("fill $title")) { v -> g = g.copy(text = v) } }
        if ("file" in a.inputs) Taken(g.photos, a.least, "photo $title") { l -> g = g.copy(photos = l); if (!a.picks && a.writes == null && w.enough(a, g)) send(g) }
        if ("file" !in a.inputs && !("single" in a.inputs && a.options.none { it.asks }) || a.picks && "file" in a.inputs || a.writes != null) Main(said("send"), Modifier.fillMaxWidth().testTag("send $title"), w.enough(a, g) && (a.need || !g.none || a.picks)) { send(g) }
    }
}
/** what was answered, in words: what was picked with what was written for it, or what was written */
private fun given(w: World, had: Intent, step: Long): String {
    val names = had.links.filter { it.type == w.held.key("next") }; if (had.id < 0) return names.mapNotNull { l -> if (l.intentOut == step) l.value?.ifEmpty { null } else w.intents[l.intentOut]?.let { w.title(it) + if (l.value.isNullOrEmpty()) "" else ": " + l.value } }.joinToString("\n")
    return w.text(had).split('\n').drop(1).joinToString("\n", transform = ::plain).trim()      // (its first line is the title of the step)
}

/* ---------- pieces that forms and messages have too ---------- */
@Composable fun Choices(options: List<Option>, one: Boolean, g: Given, tag: String, set: (Given) -> Unit) = Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, ink("line"), RoundedCornerShape(12.dp))) {
    options.forEachIndexed { i, o -> val on = o.id in g.picked; if (i > 0) Rule(); val press = { set(g.copy(picked = if (one) listOf(o.id) else if (on) g.picked - o.id else g.picked + o.id)) }
        Row(Modifier.fillMaxWidth().then(if (one) Modifier.selectable(on, role = Role.RadioButton, onClick = press) else Modifier.toggleable(on, role = Role.Checkbox) { press() }).padding(horizontal = 14.dp, vertical = 12.dp).testTag("pick ${o.title}"), verticalAlignment = Alignment.CenterVertically) {
            Icon(if (on) (if (one) "far fa-circle-dot" else "fas fa-square-check") else if (one) "far fa-circle" else "far fa-square", 20.sp, ink(if (on) "blue" else "muted")); Column(Modifier.padding(start = 12.dp)) { Text(o.title, fontSize = 16.sp); if (o.words.isNotEmpty()) Quiet(o.words, lines = 3) }
        }
        if (on && o.asks) Filled("text", g.details[o.id] ?: "", said("write"), Modifier.padding(start = 14.dp, end = 14.dp, bottom = 12.dp).testTag("detail ${o.title}")) { v -> set(g.copy(details = g.details + (o.id to v))) }
    }
}
@Composable fun Filled(kind: String, value: String, hint: String, modifier: Modifier = Modifier, set: (String) -> Unit) = OutlinedTextField(value, set, modifier.fillMaxWidth(), placeholder = { Text(hint, color = ink("muted")) }, singleLine = kind != "text", minLines = 1, maxLines = if (kind == "text") 6 else 1, shape = RoundedCornerShape(12.dp),
    keyboardOptions = KeyboardOptions(keyboardType = when (kind) { "number" -> KeyboardType.Decimal; "url" -> KeyboardType.Uri; else -> KeyboardType.Text }), colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = ink("line"), focusedBorderColor = ink("ink")))
/** the photos taken for something, and the way to take more */
@Composable fun Taken(photos: List<String>, least: Int, tag: String, set: (List<String>) -> Unit) = Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
    if (photos.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { photos.forEach { f -> Box { Picture(f, Modifier.size(84.dp).clip(RoundedCornerShape(10.dp)), 300)
        Box(Modifier.align(Alignment.TopEnd).padding(4.dp).size(26.dp).clip(CircleShape).background(ink("bg")).pressed { set(photos - f) }, contentAlignment = Alignment.Center) { Icon("far fa-xmark", 14.sp) } } } }
    OutlinedButton({ Way.open(Page.Shots(40, photos, set)) }, Modifier.fillMaxWidth().heightIn(min = 52.dp).testTag(tag), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line"))) {
        Icon("far fa-camera", 18.sp, ink("ink")); Text(said("photo") + if (least > photos.size) "  ·  " + said("atleast", least) else "", Modifier.padding(start = 10.dp), color = ink("ink"), fontSize = 16.sp) }
}
/** the photos and videos an intent shows, those still to be sent among them */
@Composable fun Shown(w: World, p: Intent, modifier: Modifier = Modifier) {
    val all = w.files(p).map { it.cover to w.of(it.id, "video") } + p.photos.map { it to false }; if (all.isEmpty()) return; val web = androidx.compose.ui.platform.LocalUriHandler.current
    Row(modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { all.forEach { (url, video) -> Box(Modifier.size(if (all.size == 1) 200.dp else 110.dp).clip(RoundedCornerShape(12.dp)).testTag("shown").pressed { if (video) web.openUri(if (url.startsWith("/")) Phone.site.address + url else url) else Way.open(Page.Photo(url)) }, contentAlignment = Alignment.Center) {
        if (video) { Box(Modifier.fillMaxSize().background(ink("soft"))); Icon("fas fa-play", 28.sp) } else Picture(url, Modifier.fillMaxSize(), 700) } } }
}
/** something that was said on a task: who, when, their words and what they show */
@Composable private fun Said(w: World, p: Intent) = Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)) {
    Cover(w.entities[p.creator], 34.dp, true)
    Column(Modifier.padding(start = 10.dp)) {
        Row { Text(w.name(p.creator), fontSize = 15.sp, fontWeight = FontWeight.SemiBold); Quiet(if (p.id < 0) said("unsent") else Say.ago(p.time), Modifier.padding(start = 8.dp)) }
        val step = p.links.firstOrNull { it.type == w.held.key("next") }?.intentOut; val says = if (p.id < 0 && step != null) (listOfNotNull(w.intents[step]?.let(w::title)) + given(w, p, step)).filter { it.isNotBlank() }.joinToString("\n") else w.text(p)
        if (says.isNotEmpty()) Words(says, Modifier.padding(top = 2.dp)); Shown(w, p, Modifier.padding(top = 6.dp))
    }
}
/** where something is written, with photos where they are wanted */
@Composable fun Write(modifier: Modifier = Modifier, send: (String, List<String>) -> Unit) {
    var text by remember { mutableStateOf("") }; var photos by remember { mutableStateOf(emptyList<String>()) }
    Column(modifier, Arrangement.spacedBy(8.dp)) {
        if (photos.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { photos.forEach { f -> Picture(f, Modifier.size(72.dp).clip(RoundedCornerShape(10.dp)).pressed { photos = photos - f }, 300) } }
        Row(verticalAlignment = Alignment.Bottom) {
            IconButton({ Way.open(Page.Shots(10, photos) { photos = it }) }, Modifier.padding(bottom = 4.dp).testTag("camera").semantics { contentDescription = Phone.say("photo") }) { Icon("far fa-camera", 22.sp) }
            Filled("text", text, said("write"), Modifier.weight(1f).testTag("write")) { text = it }
            val on = text.isNotBlank() || photos.isNotEmpty(); IconButton({ send(text.trim(), photos); text = ""; photos = emptyList() }, Modifier.padding(bottom = 4.dp).testTag("say").semantics { contentDescription = Phone.say("send") }, on) { Icon("fas fa-paper-plane", 20.sp, ink(if (on) "blue" else "muted")) }
        }
    }
}
