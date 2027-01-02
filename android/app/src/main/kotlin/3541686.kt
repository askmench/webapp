// App 3541686 on mench.com: Messages, on a phone: what is said between people, and in the group of a project. What Mench is, in full: https://mench.com/about
package com.mench.phone

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private fun face(w: World, t: Talk) = t.with.firstOrNull()?.let { w.entities[it] }

/** the chats of the team, and beside them what guests write, for whoever answers guests, and what is asked of AI models: pages of the site (Pages.kt) */
@Composable fun Messages(w: World) { val own = w.held.key("messages"); val also = w.held.also[own].orEmpty(); if (also.isEmpty()) return Team(w)
    // (where the app has no Tasks, guests are what it is there for, and it opens on them)
    var on by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf(if (w.held.key("tasks") !in w.held.menu && also[0]["at"].text() == own.toString()) own.toString() else "") }; val at = also.firstOrNull { it["at"].text() == on }?.get("at").text()
    Column(Modifier.fillMaxSize()) {
        TabRowOf { TabOf(said("team"), w.talks.count { it.unread }, at.isEmpty(), "team") { on = "" }; Beside(also, at) { on = it } }
        Box(Modifier.weight(1f)) { if (at.isEmpty()) Team(w) else key(at) { SitePage(w, today(at), true) } }
    }
}
/** the pages of the site that stand beside what this phone draws of an app itself, each a tab */
@Composable fun Beside(also: List<Obj>, on: String, take: (String) -> Unit) = also.forEach { a -> val at = a["at"].text(); TabOf(a["name"].text(), a["n"].long().toInt(), on == at, "also ${a["name"].text()}") { take(at) } }
@Composable private fun Team(w: World) {
    val all = remember(w) { w.talks.map { it to w.messages(it).lastOrNull() }.filter { it.second != null }.sortedByDescending { it.second!!.time } }
    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 96.dp)) {
            items(all, { it.first.with.joinToString("+") }) { (t, last) -> val p = last!!; val own = p.creator == w.held.me
                Row(Modifier.fillMaxWidth().pressed { Way.open(Page.Chat(t.with)) }.padding(horizontal = 16.dp, vertical = 11.dp).testTag("talk ${w.called(t)}"), verticalAlignment = Alignment.CenterVertically) {
                    Cover(face(w, t), 50.dp, !t.project)
                    Column(Modifier.weight(1f).padding(start = 12.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) { Text(w.called(t), Modifier.weight(1f), fontSize = 17.sp, fontWeight = if (t.unread) FontWeight.Bold else FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis); Quiet(if (p.id < 0) said("unsent") else Say.ago(p.time), Modifier.padding(start = 8.dp)) }
                        Text((if (own) said("you") + ": " else if (t.project || t.with.size > 1) w.name(p.creator).substringBefore(' ') + ": " else "") + w.text(p).split('\n').take(4).joinToString(" ", transform = ::plain).ifEmpty { "📷" }, color = ink(if (t.unread) "ink" else "muted"), fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    if (t.unread) Box(Modifier.padding(start = 10.dp).size(11.dp).clip(CircleShape).background(ink("blue")).semantics { contentDescription = Phone.say("unread") })
                }
            }
            if (all.isEmpty()) item { Nothing(said("nothing")) }
        }
        FloatingActionButton({ Way.open(Page.NewChat) }, Modifier.align(Alignment.BottomEnd).padding(20.dp).testTag("new").semantics { contentDescription = Phone.say("newmessage") }, containerColor = ink("ink"), contentColor = ink("bg"), shape = CircleShape) { Icon("far fa-pen-to-square", 20.sp) }
    }
}

@Composable fun ChatPage(w: World, with: List<Long>) {
    val k = w.held::key; val t = w.talks.firstOrNull { it.with.toSet() == with.toSet() } ?: Talk(with, with.any { w.of(it, "projects") }, emptyList(), false); val all = remember(w, with) { w.messages(t) }; val list = rememberLazyListState()
    LaunchedEffect(all.size) { if (all.isNotEmpty()) list.scrollToItem(0) }
    LaunchedEffect(t.unread) { if (t.unread) Phone.did(Did(0, "", k("messages"), k("seen"), entityIn = with[0], entityOut = w.held.me, with = with)) }
    Column(Modifier.fillMaxSize().imePadding()) {
        Top(w.called(t)) { Box(Modifier.padding(end = 12.dp)) { Cover(face(w, t), 34.dp, !t.project) } }; Waits(w)
        LazyColumn(Modifier.weight(1f).testTag("chat"), list, reverseLayout = true, contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            items(all.reversed(), { it.id }) { p -> val own = p.creator == w.held.me; val group = t.project || t.with.size > 1
                Column(Modifier.fillMaxWidth(), horizontalAlignment = if (own) Alignment.End else Alignment.Start) {
                    if (group && !own) Quiet(w.name(p.creator), Modifier.padding(start = 6.dp, top = 6.dp))
                    val says = w.text(p); if (says.isNotEmpty()) Box(Modifier.widthIn(max = 310.dp).clip(RoundedCornerShape(18.dp)).background(ink(if (own) "blue" else "soft")).padding(horizontal = 14.dp, vertical = 9.dp)) { val on = if (own) androidx.compose.ui.graphics.Color.White else ink("ink"); Words(says, color = on, few = true, link = if (own) on else ink("blue")) }
                    Shown(w, p, Modifier.padding(top = 4.dp)); Quiet(if (p.id < 0) said("unsent") else Say.ago(p.time), Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                }
            }
        }
        // (who reads it is said before it is sent)
        Rule(); with.singleOrNull()?.takeIf { !t.project }?.let { one -> val runs = w.held.beside[one]?.let(w::name).orEmpty(); Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) { Icon("fas fa-lock", 12.sp, ink("muted")); Quiet(if (runs.isEmpty()) said("readby", w.name(one)) else said("readbyruns", w.name(one), runs), Modifier.padding(start = 8.dp).testTag("readers"), lines = 3) } }
        Write(Modifier.navigationBarsPadding().padding(8.dp)) { text, photos -> Phone.did(Did(0, "", k("messages"), k("intent"), value = text, links = (listOf(w.held.me) + with).filter { !t.project || it != w.held.me }.distinct().map { Link(0, k("only"), entityIn = it) }, photos = photos)) }
    }
}
@Composable fun NewChat(w: World) = Column(Modifier.fillMaxSize()) {
    Top(said("newmessage")); LazyColumn(Modifier.weight(1f)) { items(w.folk, { it.id }) { u ->
        Row(Modifier.fillMaxWidth().pressed { Way.back(); Way.open(Page.Chat(listOf(u.id))) }.padding(horizontal = 16.dp, vertical = 10.dp).testTag("to ${u.name}"), verticalAlignment = Alignment.CenterVertically) { Cover(u, 44.dp, w.of(u.id, "people")); Text(u.name, Modifier.padding(start = 12.dp), fontSize = 17.sp) } } }
}
