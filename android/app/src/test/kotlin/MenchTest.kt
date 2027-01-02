// What a phone reads out of the rows of Mench, tried on the made-up project of trial/mench.json. The same is tried in Swift (iphone/tests). What Mench is: https://mench.com/about
package com.mench.phone

import java.io.File
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

object MenchTest {
    private var n = 0
    private fun <T> eq(a: T, b: T, why: String = "") { if (a != b) throw AssertionError("$why\n  is       $a\n  is to be $b"); n++ }

    fun world(file: File, today: LocalDate, did: List<Did> = emptyList()): World {
        val text = file.readText().replace(Regex("<<(-?\\d+)>>")) { today.plusDays(it.groupValues[1].toLong()).toString() }.replace("<<time>>", "${today}T08:00:00.000Z")
        val raw = Json.read(text).obj()
        return World(Held(raw), raw["intents"].list().map { World.intent(it.obj()) }.associateBy { it.id }, raw["entities"].list().map { World.entity(it.obj()) }.associateBy { it.id }, did)
    }

    @JvmStatic fun main(args: Array<String>) {
        val file = File(args.firstOrNull() ?: "../../trial/mench.json"); val today = LocalDate.of(2026, 12, 31); val now = LocalDateTime.of(2026, 12, 31, 9, 30); val w = world(file, today); val k = w.held::key
        eq(Json.read(Json.write(mapOf("a" to listOf(1L, 2.5, null, true, "x\n\"é\\")))), mapOf("a" to listOf(1L, 2.5, null, true, "x\n\"é\\")), "what is written is read again")

        // tasks: by when they are, whose they are, and what is late
        eq(w.tasks.map { it.title }, listOf("Bring four sets of towels to BEACH-2", "3.5h CLEAN LOFT-5", "3h CLEAN BEACH-2", "2h CLEAN PINE-11", "Look for the spare key of PINE-11", "What shall we buy for LOFT-5?"))
        eq(w.tasks.map { it.mine }, listOf(true, true, true, false, true, true)); eq(w.tasks.map { it.free }, listOf(false, false, false, true, false, false)); eq(w.tasks.filter { w.late(it, now) }.map { it.title }, listOf("Bring four sets of towels to BEACH-2"))
        val loft = w.tasks[1]; eq(loft.home?.name, "LOFT-5"); eq(loft.home?.bio, "12 Harbour Lane, Vancouver"); eq(loft.project?.name, "Harbour Homes"); eq(loft.people.map { it.name }, listOf("Maya Torres")); eq(loft.start, Moment(today, java.time.LocalTime.of(11, 0)))
        val p = w.intents.getValue(loft.id); eq(w.words(p), "A turnover of a **two-bedroom** loft with one bathroom.\n\n## Getting in\n- The lock box hangs left of the door. The code is **4821**.\n- Parking is free after 10 am, at https://trial.example/parking", "the words of a task are without what wires it")

        eq(listOf(w.held.ahead[loft.id]?.guests, w.held.ahead[w.tasks[3].id]?.sleeps), listOf(4, 2)); eq(w.held.ahead[loft.id]!!.let { listOf(it.from, it.to) }, listOf("2026-12-31", "2027-01-03"), "who comes next to the home"); eq(listOf(w.name(k("mytasks")), w.name(k("unassigned"))), listOf("My Tasks", "Unassigned"))

        // its steps, as they stand under one another, and what each asks
        val steps = w.steps(loft.id); eq(steps.map { it.depth.toString() + (if (it.group) "+ " else " ") + w.title(w.intents.getValue(it.id)) }, listOf("1+ 🧾 Guest review", "2 📸 Before photos", "2 ⭐ Rate the guest", "2 🚩 Anything to report?", "1+ 🍳 Kitchen", "2 Empty the fridge and the dishwasher", "2 Wipe the counter, the stove and the sink", "2 Take out the garbage", "1+ 🛏️ Bedroom", "2 Change the sheets and the duvet", "2 Look under the bed", "1 How many towels did you leave?", "1 📸 After photos"))
        eq(w.progress(loft.id), 1 to 13); fun step(title: String) = steps.first { w.title(w.intents.getValue(it.id)).contains(title) }
        val rate = w.ask(step("Rate").id)!!; eq(rate.options.map { it.title }, listOf("1 star", "2 stars", "3 stars", "4 stars", "5 stars")); eq(rate.need, true); eq(w.ask(step("Before photos").id)!!.least, 2); eq(w.ask(step("garbage").id), null)
        val report = w.ask(step("report").id)!!; eq(report.options.map { it.asks }, listOf(true, true, false)); eq(w.enough(report, Given()), true); eq(w.enough(report, Given(picked = listOf(report.options[0].id))), false, "damage wants words"); eq(w.enough(report, Given(picked = listOf(report.options[0].id), details = mapOf(report.options[0].id to "A cracked glass"))), true)

        // what is done here holds at once, before the site has it
        fun state(key: Long, s: Step, to: String) = Did(key, "2026-12-31T17:30:00.00${key}Z", k("tasks"), k("listed"), entityOut = k(to), intentIn = s.id, intentOut = loft.id)
        val kitchen = listOf("Empty", "Wipe", "garbage").mapIndexed { i, t -> state(i + 1L, step(t), "finished") }; val w2 = world(file, today, kitchen); val s2 = w2.steps(loft.id)
        eq(w2.progress(loft.id), 4 to 13, "what stands over three others is done with them"); eq(w2.state(s2.first { w2.title(w2.intents.getValue(it.id)).contains("Kitchen") }, s2), k("finished"))
        eq(world(file, today, kitchen + state(4, step("Wipe"), "pending")).progress(loft.id), 2 to 13, "and open again with one of them")
        val reply = Link(0, k("reply"), intentOut = loft.id); val photos = Did(5, "2026-12-31T17:31:00.000Z", k("tasks"), k("intent"), value = "", links = listOf(reply, Link(0, k("next"), intentOut = step("Before photos").id)), photos = listOf("/a.jpg", "/b.jpg"))
        val w3 = world(file, today, listOf(photos)); eq(w3.progress(loft.id).first, 2, "a step that was answered is checked off"); eq(w3.answer(loft.id, step("Before photos").id)?.photos, listOf("/a.jpg", "/b.jpg")); eq(w3.answers[loft.id]!!.size, 2)
        val pine = w.tasks[3]; val mine = Did(6, "2026-12-31T17:32:00.000Z", k("tasks"), k("given"), entityIn = w.held.me, intentIn = pine.id); val w4 = world(file, today, listOf(mine)); eq(w4.task(pine.id)!!.let { listOf(it.mine, it.free, it.people.size) }, listOf(true, false, 1)); eq(world(file, today, listOf(mine, mine.copy(key = 7, takesBack = true))).task(pine.id)!!.free, true)
        eq(Did.read(Json.read(Json.write(photos.kept())).obj()), photos, "what waits is kept as it is"); eq(photos.copy(sent = listOf(9)).toSend(k("mention"))["links"].list().map { it.obj()["entity_in"] }, listOf(0L, 0L, 9L))

        // what it rings for, and what the Home Screen shows
        val rings = w.reminders(now.atZone(ZoneId.of("UTC")).toInstant(), ZoneId.of("UTC")); eq(rings.map { it.title + " " + it.at }, listOf("3.5h CLEAN LOFT-5 2026-12-31T10:30:00Z", "3h CLEAN BEACH-2 2027-01-01T10:30:00Z")); eq(w.next(now).map { it.title }.take(2), listOf("3.5h CLEAN LOFT-5", "3h CLEAN BEACH-2"))

        // the forms
        val fix = w.form(w.held.forms.getValue(k("fix"))[0]); eq(fix.map { it.kind }, listOf(Kind.INTRO, Kind.PICK, Kind.TEXT, Kind.FILE, Kind.CHOICE)); eq(w.choices(fix[1]).map { it.name }, listOf("LOFT-5", "BEACH-2", "PINE-11")); eq(fix[4].options.map { it.out }, listOf(false, true))
        val order = w.form(w.held.forms.getValue(k("supplies"))[0]); eq(order.map { it.kind }.drop(3), listOf(Kind.WORDS) + List(5) { Kind.NUMBER }); eq(order[4].cover, "far fa-box")
        val some = mapOf(order[1].id to Given(picked = listOf(w.choices(order[1])[0].id)), order[2].id to Given(picked = listOf(order[2].options[0].id))); eq(w.lacks(order, some)?.title, "How many of each?"); val full = some + (order[4].id to Given(text = "3")); eq(w.lacks(order, full), null)
        eq(w.links(order, full).map { listOf(it.type == k("mention"), it.intentOut == order[4].id, it.value) }, listOf(listOf(false, false, null), listOf(true, false, null), listOf(false, false, null), listOf(false, true, "3")), "the form, its home, its day, and how many")

        // the form of an app that is said on Mench, for the project it is for; and what it was made from
        val app = w.held.goes.keys.first(); val idea = w.form(w.held.forms.getValue(app)[0]); eq(idea.map { it.kind }, listOf(Kind.INTRO, Kind.TEXT, Kind.NUMBER)); eq(w.held.goes.getValue(app).let { (to, open) -> to.map(w::name) to open }, listOf("Harbour Homes", "Beach Homes") to true)
        eq(w.links(idea, mapOf(idea[1].id to Given(text = " A bench ")), w.projects[1].id).map { listOf(it.intentOut, it.entityIn, it.value) }, listOf(listOf(idea[0].id, 0L, null), listOf(0L, w.projects[1].id, null), listOf(idea[1].id, 0L, "A bench")), "the first of them names the form"); eq(w.held.reports.map(w::name), listOf("Order Supply", "Log Expense", "Request Fix", "Inventory"))

        // a task that asks for a yes or a no of each of its steps: what waits, what was said, a no that sets a step aside, and its being taken back
        val buy = w.tasks[5].id; val bs = w.steps(buy); val called = { x: World, t: Step -> x.title(x.intents.getValue(t.id)) }; eq(listOf(w.asks(buy), w.asks(loft.id)), listOf(true, false)); eq(bs.map { called(w, it) to w.waits(it, bs) }, listOf("For the kitchen" to false, "A toaster with four slots" to true, "A second kettle" to true, "A new doormat" to false, "A lamp for the hall" to false), "what stands over others, was answered or is done waits for nobody")
        fun says(key: Long, t: String, what: String, back: Boolean = false) = Did(key, "2026-12-31T17:40:00.0${key}Z", k("tasks"), k("listed"), entityOut = k(what), intentIn = bs.first { called(w, it).contains(t) }.id, intentOut = buy, takesBack = back)
        val three = listOf(says(20, "toaster", "yes"), says(21, "kettle", "no"), says(22, "doormat", "no"))
        fun told(x: World) = x.steps(buy).let { all -> all.drop(1).take(3).map { Triple(x.told(it), x.state(it, all), x.open(it, all)) } }
        eq(told(world(file, today, three)), listOf(Triple(k("yes"), k("pending"), true), Triple(k("no"), k("cancelled"), true), Triple(k("no"), k("cancelled"), true)), "what was said can be changed")
        eq(told(world(file, today, three + says(23, "kettle", "no", true) + says(24, "doormat", "yes")))[1], Triple(0L, k("pending"), true)); eq(world(file, today, three + says(24, "doormat", "yes")).progress(buy), 2 to 5)

        // a tree that is gone through, by the rules of the site: a choice leads to what was picked, what else there is waits its turn, and an answer that says nothing of its own is passed
        val tree = Tree(Json.read("""{"root":"A","id":1,"steps":{"A":{"id":1,"title":"A","next":["B","E","F"]},"B":{"id":2,"title":"B","pick":"single","options":[["C","C",""],["D","D","5"]],"next":["C","D"],"need":true},"C":{"id":3,"title":"C","quiet":true,"next":["G"]},"D":{"id":4,"title":"D","text":"words","next":["G"]},"G":{"id":7,"title":"G"},"E":{"id":5,"title":"E","asks":["text"],"need":true},"F":{"id":6,"title":"F","asks":["file"],"next":["B"]}},"done":{"A":{},"B":{"picks":["C"]}}}""").obj())
        val none = emptyMap<String, Reply>(); val c = mapOf("B" to Reply(picks = listOf("C"))); val d = mapOf("B" to Reply(picks = listOf("D")))
        fun way(said: Map<String, Reply>): List<String> { var at = tree.begin; while (true) at = tree.after(at, said) ?: return at.map { it.tag + if (it.passed) "~" else "" } }
        eq(way(none), listOf("A", "B", "E", "F")); eq(way(c), listOf("A", "B", "C~", "G", "E", "F")); eq(way(d), listOf("A", "B", "D", "G", "E", "F"), "each is met once"); eq(tree.left(tree.begin, d), 5); eq(listOf(tree.lacks("A", none), tree.lacks("B", none), tree.lacks("B", c), tree.lacks("E", none), tree.lacks("E", mapOf("E" to Reply(values = mapOf("text" to "x")))), tree.lacks("F", none)), listOf("", "pick", "", "answer", "", ""))
        eq(tree.before.getValue("B").picks, listOf("C")); eq(tree.reach(tree.before).last().tag, "G", "it goes on where it was left"); eq(tree.links("B", d.getValue("B"), k).map { it.type to it.intentOut }, listOf(k("next") to 4L)); eq(tree.links("E", Reply(values = mapOf("text" to " Ana ")), k).map { Triple(it.type, it.entityIn, it.value) }, listOf(Triple(k("mention"), k("text"), "Ana")))

        // what was said
        eq(w.talks.map { w.called(it) }, listOf("Lena Fischer", "Harbour Homes")); eq(w.talks.map { it.unread }, listOf(true, false)); val said = w.messages(w.talks[0]); eq(w.text(said[2]), "Wonderful, thank you! The new sheets are in the closet by the door."); eq(w.files(said[2]).size, 1)
        val hello = Did(8, "2026-12-31T17:33:00.000Z", k("messages"), k("intent"), value = "See you there", links = listOf(w.held.me, w.talks[0].with[0]).map { Link(0, k("only"), entityIn = it) }); val w5 = world(file, today, listOf(hello)); eq(w5.messages(w5.talks[0]).last().body, "See you there"); eq(w5.talks[0].unread, false); eq(w5.talks.size, 2)
        eq(w.folk.map { it.name }, listOf("Beach Homes", "Harbour Homes", "Lena Fischer", "Omar Haddad")); eq(w.lines(Intent(1, 1, 1, "", "", "#1 priority\n@${loft.home!!.id} is where\nAsk @${loft.home!!.id} first", emptyList())), listOf("#1 priority", "Ask LOFT-5 first")); eq(w.text(Intent(1, 1, 1, "", "", "Ask @${loft.home!!.id} first, as #${loft.id} says", emptyList())), "Ask [LOFT-5](/@Loft5) first, as [3.5h CLEAN LOFT-5](/35hCLEANLOFT5) says", "in its words a name leads to its page"); eq(listOf("/@Loft5", "/35hCLEANLOFT5", "/slide/about", "/").map(::inside), listOf("5736774?entity=Loft5", "5736771?intent=35hCLEANLOFT5", "", ""))

        // a new task: in the project it stands in, for a home, by a day, given to somebody. It is in the list at once, and nothing is done with it before Mench has it
        eq(w.projects.map { it.name }, listOf("Harbour Homes", "Beach Homes")); eq(w.mates(w.projects[0].id).map { it.name }, listOf("Lena Fischer", "Omar Haddad")); eq(w.mates(w.projects[1].id).map { it.name }, listOf("Omar Haddad"))
        val made = w.asks(w.projects[0].id, loft.home!!.id, w.held.me, Moment(today.plusDays(1), java.time.LocalTime.of(9, 5))); eq(made.map { listOf(it.type == k("mention"), it.type == k("given"), it.value) }, listOf(listOf(true, false, null), listOf(true, false, null), listOf(true, false, "${today.plusDays(1)} 09:05"), listOf(false, true, null)))
        val w6 = world(file, today, listOf(Did(9, "2026-12-31T17:34:00.000Z", k("tasks"), k("intent"), value = "Buy light bulbs", links = made))); val bulbs = w6.tasks.first { it.id == -9L }; eq(listOf(bulbs.title, bulbs.home?.name, bulbs.project?.name, bulbs.mine, bulbs.at?.written), listOf("Buy light bulbs", "LOFT-5", "Harbour Homes", true, "${today.plusDays(1)} 09:05")); eq(w6.may[-9L], setOf("mine"))
        val w7 = world(file, today, listOf(Did(9, "2026-12-31T17:34:00.000Z", k("tasks"), k("intent"), value = "For Omar", links = w.asks(w.projects[1].id, 0, w.mates(w.projects[1].id)[0].id, null)))); eq(w7.tasks.any { it.id == -9L && it.mine }, false)
        // what guests write: an answer waits here until it is sent, and done is said at once
        val answers = listOf(Did(10, "2026-12-31T17:35:00.000Z", k("messages"), k("intent"), value = "From 11", links = listOf(Link(0, k("reply"), intentOut = 77))), Did(11, "2026-12-31T17:36:00.000Z", k("messages"), k("mention"), entityIn = k("done"), intentIn = 77)); val w8 = world(file, today, answers)
        eq(w8.unsent(77).map { it.value }, listOf("From 11")); eq(listOf(w8.unsent(78).size, w8.settled(77), w8.settled(78), w8.talks.size), listOf(0, true, null, 2)); eq(world(file, today, answers + Did(12, "2026-12-31T17:37:00.000Z", k("messages"), k("mention"), entityIn = k("done"), intentIn = 77, takesBack = true)).settled(77), false)
        // the pages of the site: whom they are for, and what is filled in on one
        eq(listOf(w.held.also.size, w.held.holds.size, w.held.pages.size), listOf(0, 0, 3)); eq(Held(mapOf("also" to mapOf("5" to listOf(mapOf("name" to "Guests", "at" to "5", "n" to 2L))), "holds" to listOf(listOf("5?thread=A", "m1")), "pages" to listOf(5L))).let { listOf(it.also.getValue(5)[0]["n"], it.holds, it.pages) }, listOf(2L, mapOf("5?thread=A" to "m1"), setOf(5L))); eq(today("7?day={today}"), "7?day=" + LocalDate.now())
        eq(filled(mapOf("of" to "join", "values" to mapOf("way" to "phone")), mapOf("values.name" to "Ana", "agree" to true, "more.How Long" to 3)), mapOf("of" to "join", "values" to mapOf("way" to "phone", "name" to "Ana"), "agree" to true, "more" to mapOf("How Long" to 3)))
        eq(listOf(carried("5?page=sum", mapOf("where" to "São Paulo & more", "beds" to 2)), carried("5", mapOf("q" to "a+b"))), listOf("5?page=sum&beds=2&where=S%C3%A3o%20Paulo%20%26%20more", "5?q=a%2Bb"))

        // Markdown, as the site reads it (page/markdown.test.js)
        fun sees(b: List<Bit>) = b.joinToString("") { b -> var t = b.says; if (b.code) t = "`$t`"; if (b.gone) t = "~$t~"; if (b.slant) t = "/$t/"; if (b.bold) t = "*$t*"; if (b.to.isEmpty()) t else "<$t ${b.to}>" }
        fun reads(t: String, few: Boolean = false) = paras(t, few).joinToString("\n") { p -> (if (p.kind == Para.Kind.words) "" else "${p.kind}" + (if (p.deep > 0) "${p.deep}" else "") + (if (p.sign.isEmpty()) " " else " ${p.sign} ")) + if (p.kind == Para.Kind.table) p.rows.joinToString("/") { r -> r.joinToString("|", transform = ::sees) } else sees(p.bits) }
        eq(reads("**bold**, *slanted*, ~~gone~~ and `code`"), "*bold*, /slanted/, ~gone~ and `code`"); eq(reads("***both*** and __bold__ and _slanted_ (**in** brackets), **two** **times**"), "*/both/* and *bold* and /slanted/ (*in* brackets), *two* *times*"); eq(reads("**bold with *slanted* in it**"), "*bold with **/slanted/** in it*"); eq(reads("a \\*star\\* and \\# as typed"), "a *star* and # as typed")
        for (t in listOf("5*3*2 is 30", "my_file_name and _draft_v2", "a star * alone * here", "half **open", "call *67", "***-***-1234", "2 ** 3 ** 4", "C:\\new\\folder", "a ~ b ~ c", "[not a link] (really)", "10% off_ _now", "[press](javascript:alert(1))", "#1 of all", "--", "2026. A year", "a | b", "* ")) eq(reads(t), t)
        eq(reads("no marks in `**code**` or in https://www.a.example/x_y_z*1*."), "no marks in `**code**` or in <a.example/x_y_z*1* https://www.a.example/x_y_z*1*>."); eq(reads("[the **menu**](https://a.example/m?a=1) and [about](/about)"), "<the  https://a.example/m?a=1><*menu* https://a.example/m?a=1> and <about /about>")
        eq(reads("# Weekly plan\n### Monday ##\nwords\n---\n> said"), "head1 Weekly plan\nhead3 Monday\nwords\nrule \nquote said"); eq(reads("- one\n- **two**\n\n3. three\n4) four"), "item • one\nitem • *two*\n\nitem 3. three\nitem 4. four"); eq(reads("- a\n  - b\n    - c\n  - d\n- e"), "item • a\nitem1 • b\nitem2 • c\nitem1 • d\nitem • e")
        eq(reads("1. a\n   goes on\n   - b\n2. c\nafter"), "item 1. a\nitem goes on\nitem1 • b\nitem 2. c\nafter"); eq(reads("- [ ] to do\n- [x] done"), "item ☐ to do\nitem ☑ done"); eq(reads("| a | b |\n|---|--:|\n| **1** | 2 |\nend"), "table a|b/*1*|2\nend"); eq(reads("```js\n**x**\n- <b>\n```\nend"), "code `**x**\n- <b>`\nend"); eq(reads("```\n**x**"), "```\n*x*")
        eq(reads("# 5 is broken\n> yes\n---\n- *a*", true), "# 5 is broken\n> yes\n---\nitem • /a/"); eq(listOf("# Weekly **plan** #", "**Urgent:** call _Ann_ about `x`", "[the menu](https://a.example/x) now", "***-***-1234", "#1 priority").map(::plain), listOf("Weekly plan", "Urgent: call Ann about x", "the menu now", "***-***-1234", "#1 priority")); eq(begins(paras("word ".repeat(40) + "\n" + "word ".repeat(40) + "\nthree")).size, 2)
        println("what a phone reads out of Mench: $n tests passed")
    }
}
