// What a phone holds of Mench: a few intents and entities with the links between them, and all that is read out of them.
// What Mench is, in full: https://mench.com/about
//
// The rows are Mench's own, by their numbers, and what they mean is said by the numbers in `keys` (apps/3901682.phone.js of the
// site). The same is written in Swift for the iPhone (Mench.swift): what is changed here is changed there.
package com.mench.phone

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/** A link between two entities, two intents, or one of each. One made on this phone that is not on Mench yet has a number below 0 */
data class Link(
    val id: Long, val type: Long, val entityIn: Long = 0, val entityOut: Long = 0, val intentIn: Long = 0, val intentOut: Long = 0,
    val num: Long? = null, val value: String? = null, val time: String = "",
)

/** An intent with the links that begin at it, and where it is a task, where it and each of its steps stand. `photos`: files of this phone that are still to be sent with it */
data class Intent(
    val id: Long, val version: Long, val creator: Long, val time: String, val hashtag: String, val body: String,
    val links: List<Link>, val stamp: String = "", val photos: List<String> = emptyList(),
)

/** An entity with what it stands under. `next`: the day the next guest of a home leaves; `zone`: the clock a project goes by */
data class Entity(
    val id: Long, val version: Long, val handle: String, val name: String, val cover: String, val bio: String,
    val links: List<Link>, val stamp: String = "", val next: String = "", val zone: String = "",
)

data class Talk(val with: List<Long>, val project: Boolean, val ids: List<Long>, val unread: Boolean)

/** Something done on this phone, as the interaction it will be on Mench. It is done here at once, and waits until the site has it.
    `photos`: files of this phone that go with it; `sent`: those that are on Mench already; `trouble`: why the site did not take it */
data class Did(
    val key: Long, val at: String, val app: Long, val type: Long,
    val entityIn: Long = 0, val entityOut: Long = 0, val intentIn: Long = 0, val intentOut: Long = 0, val value: String = "",
    val links: List<Link> = emptyList(), val takesBack: Boolean = false, val with: List<Long> = emptyList(),
    val photos: List<String> = emptyList(), val sent: List<Long> = emptyList(), val trouble: String = "",
) {
    fun toSend(mention: Long): Obj = linkedMapOf(
        "at" to at, "app" to app, "type" to type, "entity_in" to entityIn, "entity_out" to entityOut, "intent_in" to intentIn, "intent_out" to intentOut,
        "value" to value, "replaces" to if (takesBack) 1 else 0, "with" to with,
        "links" to (links + sent.map { Link(0, mention, entityIn = it) }).map { linkedMapOf("type" to it.type, "entity_in" to it.entityIn, "intent_out" to it.intentOut, "value" to it.value) },
    )
    fun kept(): Obj = toSend(0) + mapOf("key" to key, "photos" to photos, "sent" to sent, "trouble" to trouble, "links" to links.map { linkedMapOf("type" to it.type, "entity_in" to it.entityIn, "intent_out" to it.intentOut, "value" to it.value) })

    companion object {
        fun read(o: Obj) = Did(
            o["key"].long(), o["at"].text(), o["app"].long(), o["type"].long(), o["entity_in"].long(), o["entity_out"].long(), o["intent_in"].long(), o["intent_out"].long(), o["value"].text(),
            o["links"].list().map { val l = it.obj(); Link(0, l["type"].long(), entityIn = l["entity_in"].long(), intentOut = l["intent_out"].long(), value = l["value"] as? String) },
            o["replaces"].long() != 0L, o["with"].longs(), o["photos"].list().map { it.text() }, o["sent"].longs(), o["trouble"].text(),
        )
    }
}

/** What the app goes by, as the site said it last: its menu, the numbers of what the code names, the lists something is picked from, and what this member may do with each task */
data class Ahead(val from: String, val to: String, val guests: Int, val sleeps: Int)
class Held(val raw: Obj) {
    private val keys = raw["keys"].obj().mapValues { it.value.long() }
    private val numbers = raw["numbers"].obj()
    private fun <T> by(name: String, read: (Any?) -> T) = raw[name].obj().entries.associate { it.key.long() to read(it.value) }
    fun key(name: String): Long = keys[name]?.takeIf { it > 0 } ?: -1
    fun number(name: String, or: Long): Long = numbers[name]?.long()?.takeIf { it > 0 } ?: or
    val me = raw["me"].long()
    val menu = raw["menu"].longs()
    val site = raw["site"].obj()
    val lists: Map<Long, List<Long>> = by("lists") { it.longs() }
    val may: Map<Long, Set<String>> = by("may") { it.text().split(' ').filter(String::isNotEmpty).toSet() }
    /** the first intents of the forms of each app that has any, and of an app whose form picks no home, the projects what is filled in can be for, and whether it can be for none */
    val forms: Map<Long, List<Long>> = by("forms") { it.longs() }
    val goes: Map<Long, Pair<List<Long>, Boolean>> = by("goes") { v -> val o = v.obj(); o["spaces"].longs() to (o["open"] == true) }
    /** the project whose runners read what the member and somebody else write to each other */
    val beside: Map<Long, Long> = by("beside") { it.long() }
    /** who comes next to the home of a task: how many, from which day to which, or how many the home sleeps where nobody is booked */
    val ahead: Map<Long, Ahead> = by("ahead") { v -> val o = v.obj(); Ahead(o["in"].text(), o["out"].text(), o["guests"].long().toInt(), o["sleeps"].long().toInt()) }
    /** the apps that are pages made on the site (Pages.kt), those that are read ahead, each with a mark of how it stands, and the pages that stand beside what this phone draws of an app itself: { name, at, n: how many wait there } */
    val pages: Set<Long> = raw["pages"].longs().toSet()
    val holds: Map<String, String> = raw["holds"].list().associate { it.list().getOrNull(0).text() to it.list().getOrNull(1).text() }
    val also: Map<Long, List<Obj>> = by("also") { v -> v.list().map { it.obj() } }
    /** what can be reported from a task that is about a home, each the number of an app: one with a form, or one whose page is opened on that home */
    val reports: List<Long> = raw["reports"].longs()
    /** whom something can be asked about from where it stands: { name, cover, at }, or nothing where nobody answers this member */
    val agent: Obj = raw["agent"].obj()
    val talks: List<Talk> = raw["talks"].list().map { val t = it.obj(); Talk(t["with"].longs(), t["kind"] == "project", t["ids"].longs(), t["unread"] == true) }
}

/** A day, with an hour where one was said: "2026-12-31 16:00" */
data class Moment(val day: LocalDate, val hour: LocalTime?) {
    fun passed(now: LocalDateTime) = if (hour == null) day < now.toLocalDate() else LocalDateTime.of(day, hour) < now
    /** as Mench has it: "2026-12-31 16:00" */
    val written get() = day.toString() + (hour?.let { " %02d:%02d".format(java.util.Locale.ROOT, it.hour, it.minute) } ?: "")
    companion object {
        fun of(v: String?): Moment? {
            val m = Regex("^(\\d{4}-\\d{2}-\\d{2})(?:[ T](\\d{1,2}):(\\d{2}))?").find((v ?: "").trim()) ?: return null
            return try { Moment(LocalDate.parse(m.groupValues[1]), if (m.groupValues[2].isEmpty()) null else LocalTime.of(m.groupValues[2].toInt(), m.groupValues[3].toInt())) } catch (e: Exception) { null }
        }
    }
}

data class Task(
    val id: Long, val title: String, val state: Long, val start: Moment?, val due: Moment?, val home: Entity?, val project: Entity?,
    val people: List<Entity>, val done: Int, val all: Int, val mine: Boolean, val free: Boolean, val closed: Boolean, val working: Boolean,
) { val at get() = start ?: due }

/** A step of a task: `within` the task it is checked off in; `group`: it stands over others, and is done once they are */
data class Step(val id: Long, val depth: Int, val within: Long, val task: Boolean, val group: Boolean)
data class Option(val id: Long, val title: String, val words: String, val out: Boolean, val asks: Boolean, val need: Boolean)
/** What a step asks: a photo, a choice, words. `least`: how many photos it needs */
data class Ask(val inputs: Set<String>, val need: Boolean, val least: Int, val options: List<Option>) {
    val picks get() = "single" in inputs || "multi" in inputs
    val writes get() = listOf("number", "text", "date", "url").firstOrNull { it in inputs }
}
enum class Kind { INTRO, WORDS, PICK, PICKS, COUNTS, CHOICE, SEVERAL, NUMBER, TEXT, DATE, URL, FILE }
data class Field(val id: Long, val kind: Kind, val title: String, val words: String, val need: Boolean, val under: List<Long>, val list: Long, val options: List<Option>, val cover: String)
/** What was filled in at a field of a form, or at a step of a task */
data class Given(val text: String = "", val picked: List<Long> = emptyList(), val counts: Map<Long, Int> = emptyMap(), val details: Map<Long, String> = emptyMap(), val photos: List<String> = emptyList()) {
    val none get() = text.isBlank() && picked.isEmpty() && counts.values.none { it > 0 } && photos.isEmpty()
}
data class Reminder(val task: Long, val at: Instant, val title: String, val start: Boolean, val hour: LocalTime, val home: String)

/** All of it as it stands on this phone: what Mench said last, and over it what was done here since and is not sent yet */
class World(val held: Held, base: Map<Long, Intent>, val entities: Map<Long, Entity>, val did: List<Did> = emptyList()) {
    private fun k(name: String) = held.key(name)
    private val works = k("given")
    val intents: Map<Long, Intent>
    val may: Map<Long, Set<String>>
    val talks: List<Talk>
    /** what answers each intent, the oldest first */
    val answers: Map<Long, List<Intent>>

    init {
        val all = HashMap(base); val can = HashMap(held.may); var said = held.talks
        fun stands(task: Long, step: Long, state: Long, d: Did) = all[task]?.let { t -> all[task] = t.copy(links = t.links.filterNot { it.type == k("listed") && it.intentIn == step && (!yesno(it) || (it.entityOut == k("no") && state != k("cancelled"))) } + Link(-d.key, k("listed"), held.me, state, step, task, time = d.at)) }
        // (a yes, or a no: a no sets the step aside, and a yes, or the no taken back, has it open again)
        fun says(task: Long, step: Long, what: Long, d: Did) = all[task]?.let { t ->
            val rest = t.links.filterNot { it.type == k("listed") && it.intentIn == step && yesno(it) }; all[task] = t.copy(links = if (d.takesBack) rest else rest + Link(-d.key, k("listed"), held.me, what, step, task, time = d.at))
            val now = rest.lastOrNull { it.type == k("listed") && it.intentIn == step }?.entityOut; val to = if (what == k("no") && !d.takesBack) k("cancelled") else if (now == k("cancelled")) k("pending") else 0; if (to != 0L && to != now) stands(task, step, to, d) }
        for (d in did) when (d.type) {
            k("listed") -> if (d.entityOut == k("yes") || d.entityOut == k("no")) says(d.intentOut, d.intentIn, d.entityOut, d) else stands(d.intentOut, d.intentIn, d.entityOut, d)
            works -> all[d.intentIn]?.let { t ->
                val others = t.links.filterNot { it.type == works && it.entityIn == held.me }
                all[t.id] = t.copy(links = if (d.takesBack) others else others + Link(-d.key, works, held.me, intentIn = t.id, time = d.at))
                can[t.id] = if (d.takesBack) setOf("take") else setOf("mine", "state", "due")
            }
            k("mention") -> all[d.intentIn]?.let { t -> all[t.id] = t.copy(links = t.links.filterNot { it.type == d.type && it.entityIn == d.entityIn } + Link(-d.key, d.type, d.entityIn, intentIn = t.id, value = d.value)) }
            k("seen") -> said = said.map { if (it.with.toSet() == d.with.toSet()) it.copy(unread = false) else it }
            k("intent") -> {
                all[-d.key] = Intent(-d.key, -d.key, held.me, d.at, "", d.value, d.links + d.sent.map { Link(0, k("mention"), entityIn = it) }, photos = d.photos)
                // (a new task stands among the member's own where it was given to them. Nothing is done with it before Mench has it)
                if (d.app == k("tasks") && d.links.none { it.type == k("reply") }) can[-d.key] = if (d.links.any { it.type == works && it.entityIn == held.me }) setOf("mine") else emptySet()
                val to = d.links.filter { it.type == k("only") }.map { it.entityIn }.filter { it != held.me }
                if (to.isNotEmpty()) { val at = said.indexOfFirst { it.with.toSet() == to.toSet() }
                    said = if (at < 0) said + Talk(to, to.any { of(it, "projects") }, listOf(-d.key), false) else said.mapIndexed { i, t -> if (i == at) t.copy(ids = t.ids + -d.key, unread = false) else t } }
                // a step that was answered is checked off by it
                val task = d.links.firstOrNull { it.type == k("reply") }?.intentOut ?: 0; val step = d.links.firstOrNull { it.type == k("next") }?.intentOut ?: 0
                if (task != 0L && step != 0L) stands(task, step, k("finished"), d)
            }
        }
        intents = all; may = can; talks = said
        val to = HashMap<Long, MutableList<Intent>>()
        for (p in all.values) for (l in p.links) if (l.type == k("reply")) to.getOrPut(l.intentOut) { ArrayList() }.add(p)
        answers = to.mapValues { (_, v) -> v.sortedWith(compareBy({ if (it.id < 0) 1 else 0 }, { if (it.id < 0) -it.id else it.id })) }
    }

    /** whether an entity stands under one of the lists the code names: images, videos, listings, projects, people */
    fun of(id: Long, list: String): Boolean = entities[id]?.links?.any { it.entityIn == k(list) } == true
    fun home(id: Long) = of(id, "listings") || held.lists[k("homes")]?.contains(id) == true
    fun name(id: Long) = entities[id]?.name ?: ""

    /* ---------- the words of an intent ---------- */
    /** Its lines as they are read: without those that begin with a reference (they wire it, and are shown as what they say), and with names in place of numbers. `leads`: each name leads to the page of what it names, by an address of the site */
    fun lines(p: Intent, leads: Boolean = false): List<String> = p.body.split('\n').filterNot { line ->
        WIRE.find(line)?.let { m -> val id = m.groupValues[2].toLong(); id > 999 || p.links.any { it.entityIn == id || it.intentOut == id } } == true
    }.map { line ->
        REF.replace(line) { m -> val id = m.groupValues[4].toLong(); val u = if (m.groupValues[3] == "@") entities[id] else null; val i = if (u == null && m.groupValues[3] == "#") intents[id]?.takeIf { it.id != p.id } else null; val said = u?.name ?: i?.let(::title); val at = u?.handle?.let { "@$it" } ?: i?.hashtag ?: ""
            if (said == null) m.value else m.groupValues[1] + if (leads && at.length > 1) "[" + said.replace('[', '(').replace(']', ')') + "](/$at)" else said }.replace("\u200b", "")
    }
    fun title(p: Intent): String = plain(lines(p).firstOrNull { it.isNotBlank() } ?: "")
    fun words(p: Intent): String = lines(p, true).dropWhile { it.isBlank() }.drop(1).joinToString("\n").replace(Regex("\n{3,}"), "\n\n").trim()
    fun text(p: Intent): String = lines(p, true).joinToString("\n").replace(Regex("\n{3,}"), "\n\n").trim()
    /** the photos and videos it shows */
    fun files(p: Intent): List<Entity> = p.links.filter { it.type == k("mention") && it.entityIn != 0L && (of(it.entityIn, "image") || of(it.entityIn, "video")) }.mapNotNull { entities[it.entityIn] }.distinct()
    private fun marks(p: Intent, name: String) = p.links.any { it.type == k("mention") && it.entityIn == k(name) }
    private fun said(p: Intent, name: String) = p.links.lastOrNull { it.type == k("mention") && it.entityIn == k(name) }?.value
    private fun kids(p: Intent) = p.links.filter { it.type == k("next") && it.intentOut != 0L }.mapNotNull { intents[it.intentOut] }

    /* ---------- tasks ---------- */
    private fun yesno(l: Link) = l.entityOut == k("yes") || l.entityOut == k("no")
    /** whether a task asks for a yes or a no of each of its steps */
    fun asks(task: Long) = intents[task]?.let { marks(it, "yesorno") } == true
    /** what was said to one of them: the number of the yes, or of the no, and 0 where nothing was */
    fun told(s: Step): Long = intents[if (s.task) s.id else s.within]?.links?.lastOrNull { it.type == k("listed") && it.intentIn == s.id && yesno(it) }?.entityOut ?: 0
    /** whether one of them is somebody's to answer: one that stands over no other. A yes or a no can be changed for as long as nobody began with it */
    fun open(s: Step, all: List<Step>): Boolean { val i = all.indexOf(s); return (i + 1 >= all.size || all[i + 1].depth <= s.depth) && (state(s, all) == k("pending") || told(s) == k("no")) }
    fun waits(s: Step, all: List<Step>) = told(s) == 0L && open(s, all)
    /** what was pressed here on an intent and is not sent yet: a like, or that it is kept. null where nothing was */
    fun pressed(of: Long, what: String): Boolean? = did.lastOrNull { it.type == k(what) && maxOf(it.intentIn, it.intentOut) == of }?.let { !it.takesBack }
    fun closed(state: Long) = state == k("finished") || state == k("cancelled")
    private fun isTask(p: Intent) = marks(p, "todo") && !marks(p, "perstart")
    private fun asksToPick(p: Intent) = marks(p, "single") || marks(p, "multi")
    // the steps of the forms: what was answered at one of them is no step of the task it stands in
    private val filled: Set<Long> by lazy { val out = HashSet<Long>(); fun go(id: Long) { if (out.add(id)) intents[id]?.let { p -> kids(p).forEach { go(it.id) } } }; held.forms.values.flatten().forEach { root -> intents[root]?.let { p -> kids(p).forEach { go(it.id) } } }; out }

    fun steps(task: Long): List<Step> {
        val out = ArrayList<Step>(); val path = hashSetOf(task)
        fun walk(within: Long, p: Intent, depth: Int, met: HashSet<Long>) {
            if (asksToPick(p) || depth > 12) return
            for (c in kids(p)) {
                if (depth == 1 && c.id in filled || !met.add(c.id)) continue
                val own = isTask(c); out.add(Step(c.id, depth, within, own, !own && !asksToPick(c) && kids(c).isNotEmpty()))
                if (!own) walk(within, c, depth + 1, met) else if (path.add(c.id)) { walk(c.id, c, depth + 1, hashSetOf(c.id)); path.remove(c.id) }
            }
        }
        intents[task]?.let { walk(task, it, 1, hashSetOf(task)) }; return out
    }
    private fun stands(task: Long, step: Long): Long = intents[task]?.links?.lastOrNull { it.type == k("listed") && it.intentIn == step && !yesno(it) }?.entityOut ?: k("pending")
    /** where a step stands: a task among them by itself, one that stands over others once all of them are done */
    fun state(s: Step, all: List<Step>): Long {
        if (s.task) return stands(s.id, s.id)
        if (!s.group) return stands(s.within, s.id)
        val from = all.indexOf(s) + 1; val under = all.drop(from).takeWhile { it.depth > s.depth }.filter { it.within == s.within && !it.group }
        return if (under.isNotEmpty() && under.all { closed(state(it, all)) }) k("finished") else k("pending")
    }
    /** how many of its steps are done, and how many there are */
    fun progress(task: Long): Pair<Int, Int> { val all = steps(task); val own = all.filter { it.within == task }; return own.count { closed(state(it, all)) } to own.size }

    fun ask(step: Long): Ask? {
        val p = intents[step] ?: return null
        val inputs = listOf("file", "single", "multi", "text", "number", "date", "url").filter { marks(p, it) }.toSet(); if (inputs.isEmpty()) return null
        val least = said(p, "minfiles")?.trim()?.toIntOrNull() ?: 0
        return Ask(inputs, marks(p, "required"), if ("file" in inputs) maxOf(least, if (marks(p, "required")) 1 else 0) else 0, if (asksToPick(p)) kids(p).map(::option) else emptyList())
    }
    private fun option(p: Intent) = Option(p.id, title(p), words(p), marks(p, "checkout"), marks(p, "text"), marks(p, "text") && marks(p, "required"))
    /** the last answer that was given at a step of a task */
    fun answer(task: Long, step: Long): Intent? = answers[task]?.lastOrNull { a -> a.links.any { it.type == k("next") && it.intentOut == step } }
    /** what is still to be given before a step can be answered: null where nothing is */
    fun lacks(a: Ask, g: Given): Option? = a.options.firstOrNull { it.id in g.picked && it.need && g.details[it.id].isNullOrBlank() }
    fun enough(a: Ask, g: Given): Boolean = ("file" !in a.inputs || g.photos.size >= a.least) && (!a.picks || !a.need || g.picked.isNotEmpty()) && (a.writes == null || !a.need || g.text.isNotBlank()) && lacks(a, g) == null

    fun task(id: Long): Task? {
        val p = intents[id] ?: return null; val can = may[id] ?: emptySet(); val state = stands(id, id); val (done, all) = progress(id)
        val names = p.links.filter { it.entityIn != 0L && it.intentOut == 0L }
        return Task(id, title(p), state, Moment.of(said(p, "start")), Moment.of(said(p, "due")), names.firstOrNull { it.type == k("mention") && home(it.entityIn) }?.let { entities[it.entityIn] },
            names.firstOrNull { of(it.entityIn, "projects") }?.let { entities[it.entityIn] }, names.filter { it.type == works && !of(it.entityIn, "projects") }.mapNotNull { entities[it.entityIn] }.distinct(),
            done, all, "mine" in can, "take" in can && "mine" !in can, closed(state), state == k("working"))
    }
    /** every task this phone holds, by when it is; those without a day last */
    val tasks: List<Task> by lazy { may.keys.mapNotNull(::task).sortedWith(compareBy({ it.at == null }, { it.at?.day }, { it.at?.hour ?: LocalTime.MAX }, { it.id })) }
    fun late(t: Task, now: LocalDateTime) = !t.closed && (t.due ?: t.start)?.passed(now) == true
    /** the member's own that come next, for the Home Screen */
    fun next(now: LocalDateTime): List<Task> = tasks.filter { it.mine && !it.closed && it.at != null }.sortedBy { if (it.working) 0 else 1 }.let { list -> list.filter { !late(it, now) } + list.filter { late(it, now) } }

    /** what the phone rings for by itself: before each of the member's own tasks begins, or is due where no beginning is said */
    fun reminders(now: Instant, here: ZoneId): List<Reminder> {
        val before = held.number("before", 30) * 60
        return tasks.filter { it.mine && !it.closed && !it.working }.mapNotNull { t ->
            val start = t.start?.hour != null; val at = (if (start) t.start else t.due) ?: return@mapNotNull null; val hour = at.hour ?: return@mapNotNull null
            val zone = t.project?.zone?.let { try { ZoneId.of(it) } catch (e: Exception) { null } } ?: here
            Reminder(t.id, LocalDateTime.of(at.day, hour).atZone(zone).toInstant().minusSeconds(before), t.title, start, hour, t.home?.name ?: "").takeIf { it.at > now }
        }.sortedBy { it.at }.take(50)
    }

    /* ---------- forms ---------- */
    /** the fields of a form, in the order somebody meets them: the tree of intents it is, each once */
    fun form(root: Long): List<Field> {
        val out = ArrayList<Field>(); val met = HashSet<Long>()
        fun walk(p: Intent, depth: Int, under: List<Long>) {
            if (!met.add(p.id)) return
            val need = marks(p, "required"); val many = marks(p, "multi"); val named = p.links.filter { it.type == k("mention") }.map { it.entityIn }
            val list = if (depth > 0 && listOf("text", "single", "multi", "number").any { marks(p, it) }) named.firstOrNull { it in held.lists || it == k("homes") } ?: 0 else 0
            val options = if (depth > 0 && list == 0L && asksToPick(p)) kids(p).filter { it.id !in met } else emptyList()
            val cover = p.links.firstOrNull { it.type == works }?.let { entities[it.entityIn]?.cover } ?: ""
            if (options.isNotEmpty()) {
                out.add(Field(p.id, if (many) Kind.SEVERAL else Kind.CHOICE, title(p), words(p), need, under, 0, options.map(::option), cover))
                met.addAll(options.map { it.id }); options.forEach { o -> kids(o).forEach { walk(it, depth + 2, under) } }; return
            }
            val kind = when {
                depth == 0 -> Kind.INTRO
                list != 0L -> if (marks(p, "number")) Kind.COUNTS else if (many) Kind.PICKS else Kind.PICK
                marks(p, "number") -> Kind.NUMBER; marks(p, "text") -> Kind.TEXT; marks(p, "date") -> Kind.DATE; marks(p, "url") -> Kind.URL; marks(p, "file") -> Kind.FILE
                else -> Kind.WORDS
            }
            out.add(Field(p.id, kind, title(p), words(p), need, under, list, emptyList(), cover))
            kids(p).forEach { walk(it, depth + 1, if (kind == Kind.WORDS || kind == Kind.COUNTS) under + p.id else under) }
        }
        intents[root]?.let { walk(it, 0, emptyList()) }; return out
    }
    /** the first field that still has to be filled in */
    fun lacks(form: List<Field>, given: Map<Long, Given>): Field? = form.firstOrNull { f ->
        val g = given[f.id] ?: Given(); val inside = form.filter { f.id in it.under }
        f.need && if (f.kind == Kind.WORDS || (f.kind == Kind.COUNTS && inside.isNotEmpty())) inside.none { given[it.id]?.none == false } && g.none else f.need && g.none
    }
    /** a filled in form, as the links of the intent it becomes: the first names the form, and `project` is the one it is for, where it picks no home that says so */
    fun links(form: List<Field>, given: Map<Long, Given>, project: Long = 0): List<Link> = listOfNotNull(form.firstOrNull()?.let { Link(0, k("next"), intentOut = it.id) }, if (project > 0) Link(0, k("mention"), entityIn = project) else null) + form.flatMap { f ->
        val g = given[f.id] ?: return@flatMap emptyList(); val next = k("next"); val mention = k("mention")
        when (f.kind) {
            Kind.PICK, Kind.PICKS -> g.picked.map { Link(0, mention, entityIn = it) }
            Kind.COUNTS -> g.counts.filter { it.value > 0 }.map { Link(0, mention, entityIn = it.key, value = it.value.toString()) }
            Kind.CHOICE, Kind.SEVERAL -> g.picked.map { Link(0, next, intentOut = it) }
            Kind.NUMBER, Kind.TEXT, Kind.DATE, Kind.URL -> if (g.text.isBlank()) emptyList() else listOf(Link(0, next, intentOut = f.id, value = g.text.trim()))
            else -> emptyList()
        }
    }
    /** what can be picked at a field */
    fun choices(f: Field): List<Entity> = (held.lists[f.list] ?: emptyList()).mapNotNull { entities[it] }

    /* ---------- a new task ---------- */
    val projects: List<Entity> by lazy { (held.lists[k("projects")] ?: emptyList()).mapNotNull { entities[it] } }
    /** who is in a project besides the member, by name */
    fun mates(project: Long): List<Entity> = (held.lists[project] ?: emptyList()).filter { it != held.me }.mapNotNull { entities[it] }.sortedBy { it.name.lowercase() }
    /** a new task, as the links of the intent it becomes: where it stands, for which home, by when, and who has it */
    fun asks(project: Long, home: Long, who: Long, at: Moment?): List<Link> = listOf(project, home).filter { it > 0 }.map { Link(0, k("mention"), entityIn = it) } +
        listOfNotNull(at?.let { Link(0, k("mention"), entityIn = k("due"), value = it.written) }, if (who > 0) Link(0, works, entityIn = who) else null)

    /* ---------- what guests write ---------- */
    /** what was written here as an answer to a conversation and is not sent yet */
    fun unsent(thread: Long): List<Did> = did.filter { d -> d.type == k("intent") && d.links.any { it.type == k("reply") && it.intentOut == thread } }
    /** whether it was said here that a conversation is done, or pending again: null where nothing was */
    fun settled(thread: Long): Boolean? = did.lastOrNull { it.type == k("mention") && it.entityIn == k("done") && it.intentIn == thread }?.let { !it.takesBack }

    /* ---------- messages ---------- */
    fun messages(t: Talk): List<Intent> = t.ids.mapNotNull { intents[it] }.sortedWith(compareBy({ if (it.id < 0) 1 else 0 }, { if (it.id < 0) -it.id else it.id }))
    fun called(t: Talk): String = t.with.map(::name).filter { it.isNotEmpty() }.joinToString(", ")
    /** whom somebody can write to: everybody this phone holds, by name */
    val folk: List<Entity> by lazy { entities.values.filter { it.id != held.me && (of(it.id, "people") || of(it.id, "projects")) }.sortedBy { it.name.lowercase() } }

    companion object {
        private val REF = Regex("(^|[\\s(\\[{\"'])([+\\-!?:;.,|=_~^*]?)([@#])(\\d+)(?![A-Za-z0-9])")
        private val WIRE = Regex("^\\s*[+\\-!?:;.,|=_~^*]?([@#])(\\d+)(?![A-Za-z0-9])")
        fun intent(o: Obj) = Intent(o["id"].long(), o["version"].long(), o["creator"].long(), o["time"].text(), o["hashtag"].text(), o["body"].text(), o["links"].list().map(::link), o["stamp"].text())
        fun entity(o: Obj) = Entity(o["id"].long(), o["version"].long(), o["handle"].text(), o["name"].text(), o["cover"].text(), o["bio"].text(), o["links"].list().map(::link), o["stamp"].text(), o["next"].text(), o["zone"].text())
        fun link(v: Any?): Link {
            val l = v.list().let { it + List(9 - it.size) { null } }
            return Link(l[0].long(), l[1].long(), l[2].long(), l[3].long(), l[4].long(), l[5].long(), (l[6] as? Number)?.toLong(), l[7] as? String, l[8].text())
        }
    }
}

/* ---------- a tree that is gone through ---------- */
/** One intent of a tree, as the site tells it (apps/44172.onphone.js): what lies behind it (a photo, or a film), what it asks, and where it leads. `quiet`: it says nothing that a press on it has not said already; `web`: only the site can do it yet */
data class Stop(val tag: String, val id: Long, val title: String, val text: String, val shows: List<Pair<String, Boolean>>, val next: List<String>, val pick: String, val options: List<Option>, val tags: List<String>, val asks: List<String>, val need: Boolean, val web: Boolean, val quiet: Boolean)
/** What somebody answered there. `done`: they went through it before */
data class Reply(val picks: List<String> = emptyList(), val values: Map<String, String> = emptyMap(), val photos: List<String> = emptyList(), val sent: Boolean = false, val done: Boolean = false)
/** A tree, and the way through it, by the rules of the site (apps/44328.page.js): a choice leads to what was picked, what else there is waits its turn, and each intent is met once */
class Tree(walk: Obj) {
    data class At(val tag: String, val waits: List<String>, val passed: Boolean = false)
    val root = walk["root"].text(); val id = walk["id"].long()
    val stops: Map<String, Stop> = walk["steps"].obj().mapValues { (tag, v) -> val o = v.obj(); val all = o["options"].list().map { it.list() }
        Stop(tag, o["id"].long(), o["title"].text(), o["text"].text(), o["shows"].list().map { it.list().getOrNull(0).text() to (it.list().getOrNull(1).long() == 1L) }, o["next"].list().map { it.text() }, o["pick"].text(),
            all.mapIndexed { i, x -> Option(i + 1L, x.getOrNull(1).text(), x.getOrNull(2).text(), false, false, false) }, all.map { it.getOrNull(0).text() }, o["asks"].list().map { it.text() }, o["need"] == true, o["web"] == true, o["quiet"] == true) }
    /** what the site knows of an earlier walk */
    val before: Map<String, Reply> = walk["done"].obj().mapValues { (tag, v) -> val o = v.obj(); val one = o["value"].text(); Reply(o["picks"].list().map { it.text() }, o["values"].obj().mapValues { it.value.text() }.ifEmpty { if (one.isEmpty()) emptyMap() else mapOf((stops[tag]?.asks?.firstOrNull { it != "file" } ?: "text") to one) }, sent = o["file"].text().isNotEmpty(), done = true) }
    val begin get() = listOf(At(root, emptyList()))
    /** the way one step further: what is passed without a word on it stands in it too. null where it is at its end */
    fun after(path: List<At>, said: Map<String, Reply>): List<At>? {
        var way = path; while (true) {
            val at = way.last(); val p = stops[at.tag] ?: return null; val met = way.map { it.tag }.toSet(); val kids = if (p.options.isEmpty()) p.next else p.next.filter { it in said[at.tag]?.picks.orEmpty() }
            val line = (kids + at.waits).filter { it in stops && it !in met }.distinct(); if (line.isEmpty()) return null
            val picked = way.any { x -> line[0] in said[x.tag]?.picks.orEmpty() }; way = way + At(line[0], line.drop(1), picked && stops[line[0]]?.quiet == true); if (!way.last().passed) return way
        }
    }
    /** what has to be given before the way goes on from here: "pick", "file" or "answer", "web" where only the site can, and "" where nothing has to */
    fun lacks(tag: String, said: Map<String, Reply>): String {
        val p = stops[tag] ?: return ""; if (p.web) return "web"; val r = said[tag] ?: Reply(); val parts = (if (p.options.isEmpty()) emptyList() else listOf("pick" to r.picks.isNotEmpty())) + p.asks.map { it to if (it == "file") r.photos.isNotEmpty() || r.sent else !r.values[it].isNullOrBlank() }
        val open = parts.firstOrNull { !it.second }?.first ?: return ""; val must = p.need || (p.pick == "single" && open == "pick") || (parts.size > 1 && parts.any { it.second }); return if (!must) "" else if (open == "pick" || open == "file") open else "answer"
    }
    /** how many steps are still to come, as far as the answers say */
    fun left(path: List<At>, said: Map<String, Reply>): Int { var way = path; var n = 0; while (n < 400) { way = after(way, said) ?: break; n++ }; return n }
    /** where somebody goes on: the first step they have not gone through, or the beginning where there is none */
    fun reach(said: Map<String, Reply>): List<At> { var way = begin; while (said[way.last().tag]?.done == true) way = after(way, said) ?: return begin; return way }
    /** a step that was gone through, as the links it is on Mench */
    fun links(tag: String, r: Reply, k: (String) -> Long): List<Link> { val p = stops[tag] ?: return emptyList()
        return p.tags.filter { it in r.picks }.mapNotNull { t -> stops[t]?.let { Link(0, k("next"), intentOut = it.id) } } + p.asks.filter { it != "file" && !r.values[it].isNullOrBlank() }.map { Link(0, k("mention"), entityIn = k(it), value = r.values[it]?.trim()) } }
}

/* ---------- the pages of the site ---------- */
/** an address with the day it is on this phone in it, where it asks for that */
fun today(at: String): String = at.replace("{today}", LocalDate.now().toString())
/** what somebody filled in on a page, as the site takes it: a name with a dot is one inside the other, so "values.name" is { values: { name } } */
fun filled(with: Obj, given: Map<String, Any?>): Obj {
    val out = LinkedHashMap(with); for ((name, v) in given) { val at = name.indexOf('.'); if (at < 0) out[name] = v else out[name.substring(0, at)] = out[name.substring(0, at)].obj() + (name.substring(at + 1) to v) }; return out
}
/** An address of the site that stands in somebody's words, as the page of this app that shows the same: an entity, or an intent. "" where there is none */
fun inside(to: String): String { val p = to.trim('/'); return if (Regex("@[A-Za-z0-9_]+").matches(p)) "5736774?entity=" + p.drop(1) else if (Regex("[A-Za-z0-9]{1,55}").matches(p)) "5736771?intent=$p" else "" }
/** an address of a page with what was filled in on the one before it */
fun carried(at: String, given: Map<String, Any?>): String = given.toSortedMap().entries.fold(at) { s, (k, v) -> s + (if ('?' in s) "&" else "?") + put(k) + "=" + put(v?.toString() ?: "") }
private fun put(s: String) = java.net.URLEncoder.encode(s, "UTF-8").replace("+", "%20")
