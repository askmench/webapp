// App 7929278 on mench.com: Operations, on a phone: what somebody reports of a home, each a form that is a tree of intents on Mench. What Mench is, in full: https://mench.com/about
package com.mench.phone

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable fun Operations(w: World) {
    val web = LocalUriHandler.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(vertical = 6.dp)) {
        for (app in listOf("fix", "supplies", "expenses").map(w.held::key)) { val roots = w.held.forms[app] ?: continue; val u = w.entities[app]
            roots.forEach { root -> val own = if (roots.size > 1) w.intents[root]?.let(w::title) else null; App(u, own ?: u?.name ?: "", u?.bio ?: "") { Way.open(Page.Form(app, root)) } } }
        // (what the site has no page of for a phone opens on the site itself)
        for (app in listOf("inventory", "payroll")) w.entities[w.held.key(app)]?.let { u -> val made = u.id in w.held.pages; App(u, u.name, if (made) u.bio else said("website")) { if (made) Way.open(Page.Site(u.id.toString())) else web.openUri(Phone.site.address + "/" + u.handle.lowercase()) } }
    }
}
@Composable private fun App(u: Entity?, name: String, about: String, press: () -> Unit) = Row(Modifier.fillMaxWidth().pressed(press).padding(horizontal = 16.dp, vertical = 12.dp).testTag("app $name"), verticalAlignment = Alignment.CenterVertically) {
    Cover(u, 52.dp); Column(Modifier.weight(1f).padding(start = 14.dp)) { Text(name, fontSize = 18.sp, fontWeight = FontWeight.SemiBold); if (about.isNotEmpty()) Quiet(about, lines = 2) }; Icon("far fa-chevron-right", 14.sp, ink("muted"))
}

/** A form that is a tree of intents. `task`: the one it was opened from, whose home it is about unless another is chosen; what is sent answers it */
@Composable fun FormPage(w: World, app: Long, root: Long, task: Long = 0) {
    val form = remember(root) { w.form(root) }; val home = w.task(task)?.home?.id; var given by remember { mutableStateOf(form.filter { f -> f.kind == Kind.PICK && home != null && w.choices(f).any { it.id == home } }.take(1).associate { it.id to Given(picked = listOfNotNull(home)) }) }; var lacks by remember { mutableStateOf<Field?>(null) }; var pick by remember { mutableStateOf<Field?>(null) }; val k = w.held::key
    // (where it picks no home, it is for one of their projects, or for none where that is allowed)
    val (spaces, open) = w.held.goes[app] ?: (emptyList<Long>() to false); val projects = spaces.mapNotNull { w.entities[it] }; var project by remember { mutableStateOf(projects.firstOrNull()) }; var choose by remember { mutableStateOf(false) }
    fun set(f: Field, g: Given) { given = given + (f.id to g); if (lacks?.id == f.id) lacks = null }
    Column(Modifier.fillMaxSize().imePadding()) {
        Top(w.name(app)); Waits(w)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp).testTag("form"), Arrangement.spacedBy(18.dp)) {
            form.forEach { f -> if (f.kind != Kind.INTRO || f.words.isNotEmpty()) FieldRow(w, f, given[f.id] ?: Given(), { set(f, it) }) { pick = f } }
            if (projects.size > 1 || (open && projects.isNotEmpty())) Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) { Text(said("project"), fontSize = 18.sp, fontWeight = FontWeight.Bold); Picked(project, said("none"), "project") { choose = true } }
        }
        Rule(); Column(Modifier.navigationBarsPadding().padding(12.dp)) {
            lacks?.let { Text(said("needed", it.title), Modifier.padding(bottom = 8.dp).testTag("no"), color = ink("red")) }
            Main(said("send"), Modifier.fillMaxWidth().testTag("send")) {
                lacks = w.lacks(form, given); if (lacks == null) { Phone.did(Did(0, "", app, k("intent"), links = w.links(form, given, project?.id ?: 0) + (if (task > 0) listOf(Link(0, k("reply"), intentOut = task)) else emptyList()), photos = given.values.flatMap { it.photos })); Way.back() }
            }
        }
    }
    pick?.let { f -> PickOne(w.choices(f), { pick = null }) { u -> set(f, Given(picked = listOfNotNull(u?.id))); pick = null } }
    if (choose) PickOne(projects, { choose = false }, if (open) said("none") else "") { project = it; choose = false }
}
@Composable private fun FieldRow(w: World, f: Field, g: Given, set: (Given) -> Unit, pick: () -> Unit) {
    val number = f.kind == Kind.NUMBER && f.under.isNotEmpty()
    if (number) { Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Cover(Entity(0, 0, "", f.title, f.cover, "", emptyList()), 48.dp); Text(f.title, Modifier.weight(1f).padding(horizontal = 12.dp), fontSize = 16.sp); Count(g.text.toIntOrNull() ?: 0, f.title) { set(Given(text = if (it == 0) "" else it.toString())) } }; return }
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
        Column { if (f.title.isNotEmpty()) Text(f.title, fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.Bold); if (f.words.isNotEmpty()) Words(f.words, color = ink("muted"), size = 15.sp) }
        when (f.kind) {
            Kind.PICK -> Picked(g.picked.firstOrNull()?.let { w.entities[it] }, said("choose"), "pick", press = pick)
            Kind.PICKS -> Choices(w.choices(f).map { Option(it.id, it.name, "", false, false, false) }, false, g, f.title, set)
            Kind.COUNTS -> w.choices(f).forEach { u -> Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) { Cover(u, 48.dp); Text(u.name, Modifier.weight(1f).padding(horizontal = 12.dp), fontSize = 16.sp); Count(g.counts[u.id] ?: 0, u.name) { set(g.copy(counts = g.counts + (u.id to it))) } } }
            Kind.CHOICE, Kind.SEVERAL -> Choices(f.options, f.kind == Kind.CHOICE, g, f.title, set)
            Kind.NUMBER, Kind.TEXT, Kind.DATE, Kind.URL -> Filled(f.kind.name.lowercase(), g.text, if (f.kind == Kind.DATE) "2026-12-31" else said("write"), Modifier.testTag("fill ${f.title}")) { set(g.copy(text = it)) }
            Kind.FILE -> Taken(g.photos, if (f.need) 1 else 0, "photo ${f.title}") { set(g.copy(photos = it)) }
            else -> Unit
        }
    }
}
/** what was picked, and the way to pick another */
@Composable fun Picked(u: Entity?, none: String, tag: String, round: Boolean = false, press: () -> Unit) = OutlinedButton(calm(press), Modifier.fillMaxWidth().heightIn(min = 56.dp).testTag(tag), shape = RoundedCornerShape(12.dp), border = androidx.compose.foundation.BorderStroke(1.dp, ink("line")), contentPadding = PaddingValues(horizontal = 14.dp)) {
    if (u != null) { Cover(u, 34.dp, round); Column(Modifier.weight(1f).padding(start = 12.dp)) { Text(u.name, color = ink("ink"), fontSize = 16.sp); if (u.bio.isNotEmpty()) Quiet(u.bio) } } else Text(none, Modifier.weight(1f), color = ink("muted"), fontSize = 16.sp); Icon("far fa-chevron-down", 14.sp, ink("muted"))
}
@Composable private fun Count(n: Int, name: String, set: (Int) -> Unit) = Row(verticalAlignment = Alignment.CenterVertically) {
    IconButton({ set(maxOf(0, n - 1)) }, Modifier.testTag("less $name").semantics { contentDescription = "- $name" }, n > 0) { Icon("far fa-minus", 16.sp, ink(if (n > 0) "ink" else "line")) }
    Text(n.toString(), Modifier.widthIn(min = 26.dp), fontSize = 18.sp, fontWeight = if (n > 0) FontWeight.Bold else FontWeight.Normal, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    IconButton({ set(n + 1) }, Modifier.testTag("more $name").semantics { contentDescription = "+ $name" }) { Icon("far fa-plus", 16.sp) }
}
/** one of a list, found by what is typed: its name or where it is. `none`: what it is called to take none of them */
@OptIn(ExperimentalMaterial3Api::class)
@Composable fun PickOne(all: List<Entity>, close: () -> Unit, none: String = "", round: Boolean = false, take: (Entity?) -> Unit) = ModalBottomSheet(close, sheetState = rememberModalBottomSheetState(true), containerColor = ink("bg")) {
    var find by remember { mutableStateOf("") }; val want = find.trim().lowercase().split(' ').filter { it.isNotEmpty() }
    Column(Modifier.fillMaxHeight(0.9f)) {
        if (all.size > 6) Filled("find", find, said("find"), Modifier.padding(horizontal = 16.dp).testTag("find")) { find = it }
        LazyColumn { if (none.isNotEmpty() && want.isEmpty()) item { Text(none, Modifier.fillMaxWidth().pressed { take(null) }.padding(horizontal = 16.dp, vertical = 16.dp).testTag("one none"), ink("muted"), 17.sp) }; items(all.filter { u -> want.all { (u.name + " " + u.bio).lowercase().contains(it) } }, { it.id }) { u ->
            Row(Modifier.fillMaxWidth().pressed { take(u) }.padding(horizontal = 16.dp, vertical = 10.dp).testTag("one ${u.name}"), verticalAlignment = Alignment.CenterVertically) { Cover(u, 42.dp, round); Column(Modifier.padding(start = 12.dp)) { Text(u.name, fontSize = 17.sp); if (u.bio.isNotEmpty()) Quiet(u.bio) } } } }
    }
}
