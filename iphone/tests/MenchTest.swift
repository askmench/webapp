// What a phone reads out of the rows of Mench, tried on the made-up project of trial/mench.json. The same is tried in Kotlin (android/app/src/test). What Mench is: https://mench.com/about
import Foundation
#if canImport(XCTest) && !NO_XCTEST
import XCTest
#endif

enum MenchTest {
    static func world(_ file: String, today: String, did: [Did] = []) throws -> World {
        var said = try String(contentsOfFile: file, encoding: .utf8); let utc = TimeZone(identifier: "UTC")!, first = Moment(day: today, hour: nil).date(in: utc)!
        for n in -9..<40 { said = said.replacingOccurrences(of: "<<\(n)>>", with: Moment(first.addingTimeInterval(Double(n) * 86400), in: utc).day) }
        let raw = try JSONSerialization.jsonObject(with: Data(said.replacingOccurrences(of: "<<time>>", with: today + "T08:00:00.000Z").utf8)) as! Obj
        return World(held: Held(raw), base: Dictionary(uniqueKeysWithValues: objs(raw["intents"]).map { (long($0["id"]), Intent($0)) }), entities: Dictionary(uniqueKeysWithValues: objs(raw["entities"]).map { (long($0["id"]), Entity($0)) }), did: did)
    }

    private static func here(_ at: String) -> String { today(at) }      // (`run` has a day of that name)
    static func run(_ file: String) throws -> (tried: Int, wrong: [String]) {
        var n = 0, wrong: [String] = []; func eq<T: Equatable>(_ a: T, _ b: T, _ why: String = "", line: Int = #line) { n += 1; if a != b { wrong.append("line \(line) \(why)\n  is       \(a)\n  is to be \(b)") } }
        let today = "2026-12-31", now = Moment(day: today, hour: "09:30"), w = try world(file, today: today), k = w.held.key, utc = TimeZone(identifier: "UTC")!

        // tasks: by when they are, whose they are, and what is late
        eq(w.tasks.map(\.title), ["Bring four sets of towels to BEACH-2", "3.5h CLEAN LOFT-5", "3h CLEAN BEACH-2", "2h CLEAN PINE-11", "Look for the spare key of PINE-11", "What shall we buy for LOFT-5?"])
        eq(w.tasks.map(\.mine), [true, true, true, false, true, true]); eq(w.tasks.map(\.free), [false, false, false, true, false, false]); eq(w.tasks.filter { w.late($0, now) }.map(\.title), ["Bring four sets of towels to BEACH-2"])
        let loft = w.tasks[1]; eq(loft.home?.name, "LOFT-5"); eq(loft.home?.bio, "12 Harbour Lane, Vancouver"); eq(loft.project?.name, "Harbour Homes"); eq(loft.people.map(\.name), ["Maya Torres"]); eq(loft.start, Moment(day: today, hour: "11:00"))
        let p = w.intents[loft.id]!; eq(w.words(p), "A turnover of a **two-bedroom** loft with one bathroom.\n\n## Getting in\n- The lock box hangs left of the door. The code is **4821**.\n- Parking is free after 10 am, at https://trial.example/parking", "the words of a task are without what wires it")

        eq([w.held.ahead[loft.id]?.guests, w.held.ahead[w.tasks[3].id]?.sleeps], [4, 2]); eq([w.held.ahead[loft.id]!.from, w.held.ahead[loft.id]!.to], [today, "2027-01-03"], "who comes next to the home"); eq([w.name(k("mytasks")), w.name(k("unassigned"))], ["My Tasks", "Unassigned"])

        // its steps, as they stand under one another, and what each asks
        let steps = w.steps(loft.id); eq(steps.map { "\($0.depth)" + ($0.group ? "+ " : " ") + w.title(w.intents[$0.step]!) }, ["1+ 🧾 Guest review", "2 📸 Before photos", "2 ⭐ Rate the guest", "2 🚩 Anything to report?", "1+ 🍳 Kitchen", "2 Empty the fridge and the dishwasher", "2 Wipe the counter, the stove and the sink", "2 Take out the garbage", "1+ 🛏️ Bedroom", "2 Change the sheets and the duvet", "2 Look under the bed", "1 How many towels did you leave?", "1 📸 After photos"])
        eq([w.progress(loft.id).done, w.progress(loft.id).all], [1, 13]); func step(_ t: String) -> Step { steps.first { w.title(w.intents[$0.step]!).contains(t) }! }
        let rate = w.ask(step("Rate").step)!; eq(rate.options.map(\.title), ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"]); eq(rate.need, true); eq(w.ask(step("Before photos").step)!.least, 2); eq(w.ask(step("garbage").step), nil)
        let report = w.ask(step("report").step)!; eq(report.options.map(\.asks), [true, true, false]); eq(w.enough(report, Given()), true); eq(w.enough(report, Given(picked: [report.options[0].id])), false, "damage wants words"); eq(w.enough(report, Given(picked: [report.options[0].id], details: [report.options[0].id: "A cracked glass"])), true)

        // what is done here holds at once, before the site has it
        func state(_ key: Int, _ s: Step, _ to: String) -> Did { Did(key: key, at: "2026-12-31T17:30:00.00\(key)Z", app: k("tasks"), type: k("listed"), entityOut: k(to), intentIn: s.step, intentOut: loft.id) }
        let kitchen = ["Empty", "Wipe", "garbage"].enumerated().map { state($0.offset + 1, step($0.element), "finished") }, w2 = try world(file, today: today, did: kitchen), s2 = w2.steps(loft.id)
        eq(w2.progress(loft.id).done, 4, "what stands over three others is done with them"); eq(w2.state(s2.first { w2.title(w2.intents[$0.step]!).contains("Kitchen") }!, among: s2), k("finished"))
        eq(try world(file, today: today, did: kitchen + [state(4, step("Wipe"), "pending")]).progress(loft.id).done, 2, "and open again with one of them")
        let reply = Link(0, k("reply"), intentOut: loft.id), photos = Did(key: 5, at: "2026-12-31T17:31:00.000Z", app: k("tasks"), type: k("intent"), links: [reply, Link(0, k("next"), intentOut: step("Before photos").step)], photos: ["/a.jpg", "/b.jpg"])
        let w3 = try world(file, today: today, did: [photos]); eq(w3.progress(loft.id).done, 2, "a step that was answered is checked off"); eq(w3.answer(loft.id, step("Before photos").step)?.photos, ["/a.jpg", "/b.jpg"]); eq(w3.answers[loft.id]!.count, 2)
        let pine = w.tasks[3], mine = Did(key: 6, at: "2026-12-31T17:32:00.000Z", app: k("tasks"), type: k("given"), entityIn: w.held.me, intentIn: pine.id), w4 = try world(file, today: today, did: [mine]).task(pine.id)!; eq([w4.mine, w4.free], [true, false]); eq(w4.people.count, 1)
        var back = mine; back.key = 7; back.takesBack = true; eq(try world(file, today: today, did: [mine, back]).task(pine.id)!.free, true)
        eq(Did(kept: try JSONSerialization.jsonObject(with: JSONSerialization.data(withJSONObject: photos.kept())) as! Obj), photos, "what waits is kept as it is"); var sent = photos; sent.sent = [9]; eq(objs(sent.toSend(mention: k("mention"))["links"]).map { long($0["entity_in"]) }, [0, 0, 9])

        // what it rings for, and what the Home Screen shows
        let rings = w.reminders(now.date(in: utc)!, here: utc); eq(rings.map { $0.title + " " + ISO8601DateFormatter().string(from: $0.at) }, ["3.5h CLEAN LOFT-5 2026-12-31T10:30:00Z", "3h CLEAN BEACH-2 2027-01-01T10:30:00Z"]); eq(w.next(now).prefix(2).map(\.title), ["3.5h CLEAN LOFT-5", "3h CLEAN BEACH-2"])

        // the forms
        let fix = w.form(w.held.forms[k("fix")]![0]); eq(fix.map(\.kind), [.intro, .pick, .text, .file, .choice]); eq(w.choices(fix[1]).map(\.name), ["LOFT-5", "BEACH-2", "PINE-11"]); eq(fix[4].options.map(\.out), [false, true])
        let order = w.form(w.held.forms[k("supplies")]![0]); eq(order.dropFirst(3).map(\.kind), [.words, .number, .number, .number, .number, .number]); eq(order[4].cover, "far fa-box")
        let some = [order[1].id: Given(picked: [w.choices(order[1])[0].id]), order[2].id: Given(picked: [order[2].options[0].id])]; eq(w.lacks(order, some)?.title, "How many of each?"); var full = some; full[order[4].id] = Given(text: "3"); eq(w.lacks(order, full), nil)
        eq(w.links(order, full).map { "\($0.type == k("mention")) \($0.intentOut == order[4].id) \($0.value ?? "-")" }, ["false false -", "true false -", "false false -", "false true 3"], "the form, its home, its day, and how many")

        // the form of an app that is said on Mench, for the project it is for; and what can be reported from a task
        let app = w.held.goes.keys.first!, idea = w.form(w.held.forms[app]![0]); eq(idea.map(\.kind), [.intro, .text, .number]); eq(w.held.goes[app]!.spaces.map(w.name), ["Harbour Homes", "Beach Homes"]); eq(w.held.goes[app]!.open, true)
        eq(w.links(idea, [idea[1].id: Given(text: " A bench ")], project: w.projects[1].id).map { "\($0.intentOut) \($0.entityIn) \($0.value ?? "-")" }, ["\(idea[0].id) 0 -", "0 \(w.projects[1].id) -", "\(idea[1].id) 0 A bench"], "the first of them names the form"); eq(w.held.reports.map(w.name), ["Order Supply", "Log Expense", "Request Fix", "Inventory"])

        // a task that asks for a yes or a no of each of its steps: what waits, what was said, a no that sets a step aside, and its being taken back
        let buy = w.tasks[5].id, bs = w.steps(buy), called = { (s: Step) in w.title(w.intents[s.step]!) }; eq([w.asks(buy), w.asks(loft.id)], [true, false]); eq(bs.map { called($0) + (w.waits($0, among: bs) ? " ?" : "") }, ["For the kitchen", "A toaster with four slots ?", "A second kettle ?", "A new doormat", "A lamp for the hall"], "what stands over others, was answered or is done waits for nobody")
        func says(_ key: Int, _ t: String, _ what: String, _ back: Bool = false) -> Did { Did(key: key, at: "2026-12-31T17:40:00.0\(key)Z", app: k("tasks"), type: k("listed"), entityOut: k(what), intentIn: bs.first { called($0).contains(t) }!.step, intentOut: buy, takesBack: back) }
        let three = [says(20, "toaster", "yes"), says(21, "kettle", "no"), says(22, "doormat", "no")]; func told(_ x: World) -> [[Int]] { let all = x.steps(buy); return all[1...3].map { [x.told($0), x.state($0, among: all), x.open($0, among: all) ? 1 : 0] } }
        eq(told(try world(file, today: today, did: three)), [[k("yes"), k("pending"), 1], [k("no"), k("cancelled"), 1], [k("no"), k("cancelled"), 1]], "what was said can be changed"); eq(told(try world(file, today: today, did: three + [says(23, "kettle", "no", true), says(24, "doormat", "yes")]))[1], [0, k("pending"), 1]); eq(try world(file, today: today, did: three + [says(24, "doormat", "yes")]).progress(buy).done, 2)

        // a tree that is gone through, by the rules of the site: a choice leads to what was picked, what else there is waits its turn, and an answer that says nothing of its own is passed
        let tree = Tree(try JSONSerialization.jsonObject(with: Data(#"{"root":"A","id":1,"steps":{"A":{"id":1,"title":"A","next":["B","E","F"]},"B":{"id":2,"title":"B","pick":"single","options":[["C","C",""],["D","D","5"]],"next":["C","D"],"need":true},"C":{"id":3,"title":"C","quiet":true,"next":["G"]},"D":{"id":4,"title":"D","text":"words","next":["G"]},"G":{"id":7,"title":"G"},"E":{"id":5,"title":"E","asks":["text"],"need":true},"F":{"id":6,"title":"F","asks":["file"],"next":["B"]}},"done":{"A":{},"B":{"picks":["C"]}}}"#.utf8)) as! Obj)
        let c = ["B": Reply(picks: ["C"])], d = ["B": Reply(picks: ["D"])]; func way(_ told: [String: Reply]) -> [String] { var at = tree.begin; while let on = tree.after(at, told) { at = on }; return at.map { $0.tag + ($0.passed ? "~" : "") } }
        eq(way([:]), ["A", "B", "E", "F"]); eq(way(c), ["A", "B", "C~", "G", "E", "F"]); eq(way(d), ["A", "B", "D", "G", "E", "F"], "each is met once"); eq(tree.left(tree.begin, d), 5); eq([tree.lacks("A", [:]), tree.lacks("B", [:]), tree.lacks("B", c), tree.lacks("E", [:]), tree.lacks("E", ["E": Reply(values: ["text": "x"])]), tree.lacks("F", [:])], ["", "pick", "", "answer", "", ""])
        eq(tree.before["B"]!.picks, ["C"]); eq(tree.reach(tree.before).last!.tag, "G", "it goes on where it was left"); eq(tree.links("B", d["B"]!, k).map { [$0.type, $0.intentOut] }, [[k("next"), 4]]); eq(tree.links("E", Reply(values: ["text": " Ana "]), k).map { "\($0.type == k("mention")) \($0.entityIn == k("text")) \($0.value ?? "-")" }, ["true true Ana"])

        // what was said
        eq(w.talks.map(w.called), ["Lena Fischer", "Harbour Homes"]); eq(w.talks.map(\.unread), [true, false]); let said = w.messages(w.talks[0]); eq(w.text(said[2]), "Wonderful, thank you! The new sheets are in the closet by the door."); eq(w.files(said[2]).count, 1)
        let hello = Did(key: 8, at: "2026-12-31T17:33:00.000Z", app: k("messages"), type: k("intent"), value: "See you there", links: [w.held.me, w.talks[0].with[0]].map { Link(0, k("only"), entityIn: $0) }), w5 = try world(file, today: today, did: [hello]); eq(w5.messages(w5.talks[0]).last!.body, "See you there"); eq(w5.talks[0].unread, false); eq(w5.talks.count, 2)
        eq(w.folk.map(\.name), ["Beach Homes", "Harbour Homes", "Lena Fischer", "Omar Haddad"]); eq(w.lines(Intent(id: 1, creator: 1, time: "", body: "#1 priority\n@\(loft.home!.id) is where\nAsk @\(loft.home!.id) first", links: [])), ["#1 priority", "Ask LOFT-5 first"]); eq(w.text(Intent(id: 1, creator: 1, time: "", body: "Ask @\(loft.home!.id) first, as #\(loft.id) says", links: [])), "Ask [LOFT-5](/@Loft5) first, as [3.5h CLEAN LOFT-5](/35hCLEANLOFT5) says", "in its words a name leads to its page"); eq(["/@Loft5", "/35hCLEANLOFT5", "/slide/about", "/"].map(inside), ["5736774?entity=Loft5", "5736771?intent=35hCLEANLOFT5", "", ""])

        // a new task: in the project it stands in, for a home, by a day, given to somebody. It is in the list at once, and nothing is done with it before Mench has it
        eq(w.projects.map(\.name), ["Harbour Homes", "Beach Homes"]); eq(w.mates(w.projects[0].id).map(\.name), ["Lena Fischer", "Omar Haddad"]); eq(w.mates(w.projects[1].id).map(\.name), ["Omar Haddad"])
        let soon = Moment(day: "2027-01-01", hour: "09:05"), made = w.asks(project: w.projects[0].id, home: loft.home!.id, who: w.held.me, at: soon); eq(made.map { "\($0.type == k("mention")) \($0.type == k("given")) \($0.value ?? "-")" }, ["true false -", "true false -", "true false 2027-01-01 09:05", "false true -"])
        let w6 = try world(file, today: today, did: [Did(key: 9, at: "2026-12-31T17:34:00.000Z", app: k("tasks"), type: k("intent"), value: "Buy light bulbs", links: made)]), bulbs = w6.tasks.first { $0.id == -9 }!; eq([bulbs.title, bulbs.home?.name, bulbs.project?.name, "\(bulbs.mine)", bulbs.at?.written], ["Buy light bulbs", "LOFT-5", "Harbour Homes", "true", "2027-01-01 09:05"]); eq(w6.may[-9], ["mine"])
        let w7 = try world(file, today: today, did: [Did(key: 9, at: "2026-12-31T17:34:00.000Z", app: k("tasks"), type: k("intent"), value: "For Omar", links: w.asks(project: w.projects[1].id, home: 0, who: w.mates(w.projects[1].id)[0].id, at: nil))]); eq(w7.tasks.contains { $0.id == -9 && $0.mine }, false)
        // what guests write: an answer waits here until it is sent, and done is said at once
        let answers = [Did(key: 10, at: "2026-12-31T17:35:00.000Z", app: k("messages"), type: k("intent"), value: "From 11", links: [Link(0, k("reply"), intentOut: 77)]), Did(key: 11, at: "2026-12-31T17:36:00.000Z", app: k("messages"), type: k("mention"), entityIn: k("done"), intentIn: 77)], w8 = try world(file, today: today, did: answers)
        eq(w8.unsent(77).map(\.value), ["From 11"]); eq(w8.unsent(78).count, 0); eq(w8.settled(77), true); eq(w8.settled(78), nil); eq(w8.talks.count, 2); eq(try world(file, today: today, did: answers + [Did(key: 12, at: "2026-12-31T17:37:00.000Z", app: k("messages"), type: k("mention"), entityIn: k("done"), intentIn: 77, takesBack: true)]).settled(77), false)
        // the pages of the site: whom they are for, and what is filled in on one
        eq([w.held.also.count, w.held.holds.count, w.held.pages.count], [0, 0, 3]); let some2 = Held(["also": ["5": [["name": "Guests", "at": "5", "n": NSNumber(value: 2)]]], "holds": [["5?thread=A", "m1"]], "pages": [NSNumber(value: 5)]]); eq(long(some2.also[5]![0]["n"]), 2); eq(here("7?day={today}"), "7?day=" + Moment(Date(), in: .current).day); eq(some2.holds, ["5?thread=A": "m1"]); eq(some2.pages, [5])
        let put = filled(["of": "join", "values": ["way": "phone"]], ["values.name": "Ana", "agree": true, "more.How Long": 3]); eq([text(put["of"]), text(obj(put["values"])["way"]), text(obj(put["values"])["name"]), "\(put["agree"] as? Bool ?? false)", "\(obj(put["more"])["How Long"] as? Int ?? 0)"], ["join", "phone", "Ana", "true", "3"])
        eq([carried("5?page=sum", ["where": "São Paulo & more", "beds": 2]), carried("5", ["q": "a+b"])], ["5?page=sum&beds=2&where=S%C3%A3o%20Paulo%20%26%20more", "5?q=a%2Bb"])

        // Markdown, as the site reads it (page/markdown.test.js)
        func sees(_ b: [Bit]) -> String { b.map { b in var t = b.says; if b.code { t = "`" + t + "`" }; if b.gone { t = "~" + t + "~" }; if b.slant { t = "/" + t + "/" }; if b.bold { t = "*" + t + "*" }; return b.to.isEmpty ? t : "<" + t + " " + b.to + ">" }.joined() }
        func reads(_ t: String, _ few: Bool = false) -> String { paras(t, few: few).map { p in "\(p.kind == .words ? "" : "\(p.kind)" + (p.deep > 0 ? "\(p.deep)" : "") + (p.sign.isEmpty ? " " : " " + p.sign + " "))" + (p.kind == .table ? p.rows.map { $0.map(sees).joined(separator: "|") }.joined(separator: "/") : sees(p.bits)) }.joined(separator: "\n") }
        eq(reads("**bold**, *slanted*, ~~gone~~ and `code`"), "*bold*, /slanted/, ~gone~ and `code`"); eq(reads("***both*** and __bold__ and _slanted_ (**in** brackets), **two** **times**"), "*/both/* and *bold* and /slanted/ (*in* brackets), *two* *times*"); eq(reads("**bold with *slanted* in it**"), "*bold with **/slanted/** in it*"); eq(reads("a \\*star\\* and \\# as typed"), "a *star* and # as typed")
        for t in ["5*3*2 is 30", "my_file_name and _draft_v2", "a star * alone * here", "half **open", "call *67", "***-***-1234", "2 ** 3 ** 4", "C:\\new\\folder", "a ~ b ~ c", "[not a link] (really)", "10% off_ _now", "[press](javascript:alert(1))", "#1 of all", "--", "2026. A year", "a | b", "* "] { eq(reads(t), t) }
        eq(reads("no marks in `**code**` or in https://www.a.example/x_y_z*1*."), "no marks in `**code**` or in <a.example/x_y_z*1* https://www.a.example/x_y_z*1*>."); eq(reads("[the **menu**](https://a.example/m?a=1) and [about](/about)"), "<the  https://a.example/m?a=1><*menu* https://a.example/m?a=1> and <about /about>")
        eq(reads("# Weekly plan\n### Monday ##\nwords\n---\n> said"), "head1 Weekly plan\nhead3 Monday\nwords\nrule \nquote said"); eq(reads("- one\n- **two**\n\n3. three\n4) four"), "item • one\nitem • *two*\n\nitem 3. three\nitem 4. four"); eq(reads("- a\n  - b\n    - c\n  - d\n- e"), "item • a\nitem1 • b\nitem2 • c\nitem1 • d\nitem • e")
        eq(reads("1. a\n   goes on\n   - b\n2. c\nafter"), "item 1. a\nitem goes on\nitem1 • b\nitem 2. c\nafter"); eq(reads("- [ ] to do\n- [x] done"), "item ☐ to do\nitem ☑ done"); eq(reads("| a | b |\n|---|--:|\n| **1** | 2 |\nend"), "table a|b/*1*|2\nend"); eq(reads("```js\n**x**\n- <b>\n```\nend"), "code `**x**\n- <b>`\nend"); eq(reads("```\n**x**"), "```\n*x*")
        eq(reads("# 5 is broken\n> yes\n---\n- *a*", true), "# 5 is broken\n> yes\n---\nitem • /a/"); eq(["# Weekly **plan** #", "**Urgent:** call _Ann_ about `x`", "[the menu](https://a.example/x) now", "***-***-1234", "#1 priority"].map(plain), ["Weekly plan", "Urgent: call Ann about x", "the menu now", "***-***-1234", "#1 priority"]); eq(begins(paras(String(repeating: "word ", count: 40) + "\n" + String(repeating: "word ", count: 40) + "\nthree")).count, 2)
        return (n, wrong)
    }
}
