// App 3897375 on mench.com: Tasks, on a phone. What Mench is, in full: https://mench.com/about
import SwiftUI

// MARK: the list
struct Tasks: View {
    let w: World; @State private var which = "mine"
    /// what a list of Tasks is called on Mench
    private func called(_ k: String) -> String { let name = k == "mine" ? w.name(w.k("mytasks")) : k == "free" ? w.name(w.k("unassigned")) : ""; return name.isEmpty ? said(k) : name }
    /// a line of the list: what stands over some tasks, or one of them
    private enum Line: Identifiable { case head(String, Bool), row(Todo, Bool); var id: String { switch self { case .head(let t, _): "head " + t; case .row(let t, _): "row \(t.id)" } } }
    private func lines(_ shown: [Todo], _ now: Moment) -> [Line] {
        let late = shown.filter { w.late($0, now) }, rest = Dictionary(grouping: shown.filter { !w.late($0, now) }) { t in t.at.map { max($0.day, now.day) } ?? "" }, done = which == "mine" ? w.tasks.filter { $0.closed && $0.mine } : []
        var out: [Line] = late.isEmpty ? [] : [.head(said("overdue"), true)] + late.map { .row($0, true) }
        for day in rest.keys.sorted(by: { $0 == "" ? false : $1 == "" ? true : $0 < $1 }) { out.append(.head(day.isEmpty ? said("noday") : Say.day(day), false)); out += rest[day]!.map { .row($0, false) } }
        if !done.isEmpty { out.append(.head(said("done"), false)); out += done.map { .row($0, false) } }; return out
    }
    var body: some View {
        let now = Say.now, open = w.tasks.filter { !$0.closed }, others = open.filter { !$0.mine && !$0.free }
        let kinds: [(String, [Todo])] = [("mine", open.filter(\.mine)), ("free", open.filter(\.free)), ("all", others.isEmpty ? [] : open)].filter { $0.0 == "mine" || !$0.1.isEmpty }, at = kinds.first { $0.0 == which }?.0 ?? kinds[0].0, shown = (kinds.first { $0.0 == at } ?? kinds[0]).1
        // (beside them stand the pages of the site that belong to Tasks: the homes of the day, and what waits for a yes or a no)
        let also = w.held.also[w.k("tasks")] ?? [], beside = also.contains { text($0["at"]) == which }
        VStack(spacing: 0) {
        if kinds.count + also.count > 1 { TabRowOf { ForEach(kinds, id: \.0) { k, of in TabOf(name: called(k), n: of.count, on: !beside && at == k) { which = k }.accessibilityIdentifier("which \(k)") }; Beside(also: also, on: beside ? which : "") { which = $0 } } }
        if beside { SitePage(w: w, first: today(which), inside: true).id(which) } else { List {
            ForEach(lines(shown, now)) { l in Group { switch l { case .head(let t, let red): Head(t, red: red); case .row(let t, let late): TaskRow(w: w, t: t, late: late) } }.bare() }
            if shown.isEmpty { Nothing(said("nothing")).bare() }
        }.listStyle(.plain).environment(\.defaultMinListRowHeight, 1).scrollContentBackground(.hidden).refreshable { await Phone.shared.sync() } }
        }.toolbar { if Phone.shared.words["newtask"] != nil { ToolbarItem(placement: .topBarTrailing) { Button { Way.shared.open(.newTask) } label: { Icon("far fa-plus", 20) }.accessibilityLabel(said("newtask")).accessibilityIdentifier("new task") } } }
    }
}
private struct TaskRow: View {
    let w: World, t: Todo, late: Bool
    var body: some View {
        let at = late ? (t.due ?? t.start).map(Say.at) ?? "" : Say.span(t), says = [t.id < 0 ? said("unsent") : "", at, t.home?.bio ?? "", t.free ? said("nobody") : t.mine ? "" : t.people.map(\.name).joined(separator: ", ")].filter { !$0.isEmpty }, waits = t.closed || !w.asks(t.id) || w.may[t.id]?.contains("state") != true ? 0 : { let all = w.steps(t.id); return all.filter { w.waits($0, among: all) }.count }()
        Button { if t.id > 0 { Way.shared.open(.task(t.id)) } } label: { HStack(spacing: 12) {
            Cover(t.home ?? t.project, 44)
            VStack(alignment: .leading, spacing: 3) {
                Text(t.title).font(.body.weight(.semibold)).lineLimit(2).multilineTextAlignment(.leading).foregroundStyle(ink(t.closed ? "muted" : "ink"))
                if !says.isEmpty { Text(says.joined(separator: " · ")).font(.subheadline).lineLimit(1).foregroundStyle(ink(late ? "red" : "muted")) }
                if t.all > 0 && !t.closed { Bar(done: t.done, all: t.all).padding(.top, 4) }
                if waits > 0 { Text(waits == 1 ? said("onewaits") : said("waitforyou", waits)).font(.subheadline.weight(.semibold)).foregroundStyle(ink("blue")) }
            }.frame(maxWidth: .infinity, alignment: .leading)
            Standing(w: w, state: t.state)
        }.padding(.horizontal, 16).padding(.vertical, 10).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("task \(t.title)")
    }
}
struct Bar: View {
    let done: Int, all: Int
    var body: some View { HStack(spacing: 10) { GeometryReader { g in ZStack(alignment: .leading) { Capsule().fill(ink("line")); Capsule().fill(ink("green")).frame(width: all == 0 ? 0 : g.size.width * CGFloat(done) / CGFloat(all)) } }.frame(height: 5); Quiet("\(done) / \(all)").monospacedDigit() }.accessibilityElement(children: .combine) }
}
/// where something stands, in the picture its state has on Mench
struct Standing: View {
    let w: World, state: Int; var size: CGFloat = 22
    var body: some View { Icon(w.entities[state]?.cover ?? "far fa-circle", size).foregroundStyle(ink(state == w.k("finished") ? "green" : state == w.k("working") ? "orange" : state == w.k("cancelled") ? "red" : "muted")).accessibilityHidden(false).accessibilityLabel(w.name(state)) }
}

// MARK: a new task
/// What somebody wants to have done: for which home, in which project, by whom and by when, with photos. It stands in their list at once, and goes out as anything else does once there is a signal
struct NewTask: View {
    let w: World; @State private var text = ""; @State private var home: Entity?; @State private var project: Entity?; @State private var who: Entity?; @State private var dated = false; @State private var timed = false; @State private var at = Date(); @State private var photos: [String] = []; @State private var pick = ""; @State private var lacks = false; @State private var began = false
    private var due: Moment? { let m = Moment(at, in: .current); return dated ? Moment(day: m.day, hour: timed ? m.hour : nil) : nil }
    var body: some View {
        let homes = (w.held.lists[w.k("homes")] ?? []).compactMap { w.entities[$0] }
        VStack(spacing: 0) {
            Waits(w: w)
            ScrollView { VStack(alignment: .leading, spacing: 20) {
                part(said("whattodo")) { Filled(kind: "text", value: $text, tag: "what") }
                if !homes.isEmpty { part(said("whichhome")) { Picked(u: home, none: said("none")) { pick = "home" }.accessibilityIdentifier("home") } }
                if w.projects.count > 1 { part(said("project")) { Picked(u: project, none: said("none")) { pick = "project" }.accessibilityIdentifier("project") } }
                part(said("givento")) { Picked(u: who, none: said("nobody"), round: true) { pick = "who" }.accessibilityIdentifier("who") }
                // (days and hours are picked as everywhere on this phone)
                part(said("duewhen")) { VStack(spacing: 10) { HStack { Toggle(said("day"), isOn: $dated).accessibilityIdentifier("day"); if dated { DatePicker("", selection: $at, displayedComponents: .date).labelsHidden().accessibilityIdentifier("which day") } }; if dated { HStack { Toggle(said("hour"), isOn: $timed).accessibilityIdentifier("hour"); if timed { DatePicker("", selection: $at, displayedComponents: .hourAndMinute).labelsHidden() } } } }.tint(ink("blue")).modifier(Boxed()) }
                part(said("photos")) { Taken(photos: photos, least: 0, tag: "photos") { photos = $0 } }
            }.padding(16) }.scrollDismissesKeyboard(.interactively)
            VStack(alignment: .leading, spacing: 10) {
                if lacks { Text(said("needed", said("whattodo"))).foregroundStyle(ink("red")).accessibilityIdentifier("no") }
                // (who will read it is said before it is made)
                HStack(spacing: 8) { Icon("fas fa-lock", 12); Text(project.map { said("onlypeople", $0.name) } ?? said("onlyyou")).font(.footnote) }.foregroundStyle(ink("muted")).accessibilityElement(children: .combine).accessibilityIdentifier("readers")
                Button(said("add")) { if blank(text) { lacks = true; return }; Phone.shared.did(Did(app: w.k("tasks"), type: w.k("intent"), value: text.trimmingCharacters(in: .whitespacesAndNewlines), links: w.asks(project: project?.id ?? 0, home: home?.id ?? 0, who: who?.id ?? 0, at: due), photos: photos)); Way.shared.back() }.buttonStyle(Big()).accessibilityIdentifier("add")
            }.padding(12).background(ink("bg")).rule()
        }.navigationTitle(said("newtask")).onAppear { if !began { began = true; project = w.projects.first; who = w.entities[w.held.me]; at = Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: Date()) ?? Date() } }.onChange(of: text) { lacks = false }
            .sheet(isPresented: Binding { !pick.isEmpty } set: { if !$0 { pick = "" } }) {
                if pick == "home" { PickOne(title: said("whichhome"), all: homes, none: said("none")) { home = $0; pick = "" } }
                else if pick == "project" { PickOne(title: said("project"), all: w.projects) { project = $0; if who != nil { who = w.entities[w.held.me] }; pick = "" } }
                else { PickOne(title: said("givento"), all: [w.entities[w.held.me]].compactMap { $0 } + w.mates(project?.id ?? 0), none: said("nobody"), round: true) { who = $0; pick = "" } }
            }
    }
    private func part(_ name: String, @ViewBuilder _ content: () -> some View) -> some View { VStack(alignment: .leading, spacing: 8) { Text(name).font(.body.bold()); content() } }
}

// MARK: one task
/// which tasks were opened here, and when: one that is opened again within half an hour was looked at once
@MainActor private var looked: [Int: Date] = [:]
struct TaskPage: View {
    let w: World, id: Int; @State private var whole = false; @State private var typing = false; @State private var wrote = 0
    private func stand(_ to: String, _ step: Int? = nil, _ within: Int? = nil) { Phone.shared.did(Did(app: w.k("tasks"), type: w.k("listed"), entityOut: w.k(to), intentIn: step ?? id, intentOut: within ?? id)) }
    private func give(back: Bool) { Phone.shared.did(Did(app: w.k("tasks"), type: w.k("given"), entityIn: w.held.me, intentIn: id, takesBack: back)) }
    var body: some View { if let t = w.task(id), let p = w.intents[id] { page(t, p) } else { Color.clear.onAppear { Way.shared.back() } } }
    @ViewBuilder private func page(_ t: Todo, _ p: Intent) -> some View {
        let can = w.may[id]?.contains("state") == true, steps = w.steps(id), about = w.words(p), late = w.late(t, Say.now), left = t.all - t.done
        VStack(spacing: 0) {
            Waits(w: w)
            // (all of it is there at once, so that what somebody typed stays while they look elsewhere on it)
            ScrollViewReader { to in ScrollView { VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: 10) {
                    Text(t.title).font(.title2.bold()).accessibilityAddTraits(.isHeader)
                    HStack(spacing: 8) { Standing(w: w, state: t.state, size: 18).accessibilityHidden(true); Text(w.name(t.state)).font(.body.weight(.semibold)) }
                    if t.at != nil { HStack(spacing: 9) { Icon("far fa-clock", 17); Text(Say.whole(w, t)) }.foregroundStyle(ink(late ? "red" : "ink")).accessibilityElement(children: .combine) }
                    // (where the phone will not ring for it, that is said here, and pressing it leads to where it is changed)
                    if let off = Phone.shared.words[Phone.shared.mute], w.reminders(Date(), here: .current).contains(where: { $0.task == id }) { Button(off) { UIApplication.shared.open(URL(string: UIApplication.openNotificationSettingsURLString)!) }.font(.footnote).foregroundStyle(ink("blue")).multilineTextAlignment(.leading).accessibilityIdentifier("mute") }
                    if let h = t.home { HStack(spacing: 12) { Cover(h, 44); VStack(alignment: .leading) { Text(h.name).font(.body.weight(.semibold)); if !h.bio.isEmpty { Quiet(h.bio) } } } }
                    if !t.closed, let a = w.held.ahead[id] { HStack(alignment: .top, spacing: 9) { Icon("fas fa-user-group", 15).padding(.top, 3); VStack(alignment: .leading, spacing: 1) { Quiet(said("nextguests")); Text(Say.ahead(a)) } }.accessibilityElement(children: .combine).accessibilityIdentifier("ahead") }
                    if t.people.isEmpty { Quiet(said("nobody")) } else { ForEach(t.people) { u in HStack(spacing: 8) { Cover(u, 30, round: true); Quiet(u.name) } } }
                    if !about.isEmpty { Words(about, short: !whole && (about.count > 260 || about.filter { $0 == "\n" }.count > 6)).textSelection(.enabled).padding(.top, 6)
                        if about.count > 260 || about.filter({ $0 == "\n" }).count > 6 { Button(said(whole ? "less" : "more")) { whole.toggle() }.font(.body.weight(.semibold)).accessibilityIdentifier("more") } }
                    Showing(w: w, p: p)
                    // (the agent of the site is asked about a task from here, and has it as its context)
                    Asking(w: w, about: p.hashtag)
                }.padding(.horizontal, 16).padding(.top, 8)
                if !steps.isEmpty { Steps(w: w, t: t, steps: steps, can: can) { s, to in stand(to, s.step, s.task ? s.step : s.within) } }
                // (what is reported of its home from here answers this task)
                if can, let home = t.home { Reports(w: w, home: home, task: id) }
                Text(said("updates")).font(.title3.bold()).padding(.horizontal, 16).padding(.top, 24).padding(.bottom, 6)
                ForEach(w.answers[id] ?? []) { SaidRow(w: w, p: $0) }
                Write { text, photos in Phone.shared.did(Did(app: w.k("tasks"), type: w.k("intent"), value: text, links: [Link(0, w.k("reply"), intentOut: id)], photos: photos)); wrote += 1 }.padding(.horizontal, 16).padding(.vertical, 8)
                Color.clear.frame(height: typing ? 60 : 24).id("end")
            } }.scrollDismissesKeyboard(.interactively).onChange(of: wrote) { withAnimation { to.scrollTo("end", anchor: .bottom) } } }      // (what was written stands above the field, which stays in front)
            if !typing { HStack(spacing: 10) {      // (while somebody types, the page is theirs)
                if t.free { Button(said("takeit")) { give(back: false) }.buttonStyle(Big()).accessibilityIdentifier("take") }
                else if can && t.closed { Button(said("reopen")) { stand("pending") }.buttonStyle(Big()) }
                else if can && t.working { Button(said("pause")) { stand("pending") }.buttonStyle(Big(main: false)); Button(left > 0 ? said("stillopen", left) : said("finish")) { stand("finished"); Way.shared.back() }.buttonStyle(Big()).disabled(left > 0).accessibilityIdentifier("finish") }
                else if can { if t.mine { Button(said("letgo")) { give(back: true) }.buttonStyle(Big(main: false)) }; Button(said("begin")) { stand("working") }.buttonStyle(Big()).accessibilityIdentifier("begin") }
                else { Quiet(w.name(t.state)).padding(8) }
            }.padding(12).background(ink("bg")).rule() }
        }.onAppear { if id > 0 && w.k("opened") > 0 && Date().timeIntervalSince(looked[id] ?? .distantPast) > 1800 { looked[id] = Date(); Phone.shared.did(Did(app: w.k("tasks"), type: w.k("opened"), entityIn: w.held.me, intentIn: id)) } }
        .navigationTitle(t.home?.name ?? t.project?.name ?? "").onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in typing = true }.onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in typing = false }
    }
}
/// The steps of a task. One that asks for a yes or a no of each of them opens on those that wait, with what they stand under; what is answered stays in its place, so that it can be changed
private struct Steps: View {
    let w: World, t: Todo, steps: [Step], can: Bool, stand: (Step, String) -> Void; @State private var first: Set<String>?; @State private var all: Bool?
    var body: some View {
        let asks = can && w.asks(t.id), waits = asks ? steps.filter { w.waits($0, among: steps) } : [], began = first ?? Set(waits.map(\.id)), whole = all ?? began.isEmpty
        HStack(spacing: 16) { Text(said("steps")).font(.title3.bold()); Bar(done: t.done, all: t.all) }.padding(.horizontal, 16).padding(.top, 24).padding(.bottom, 6).onAppear { if first == nil { first = began; all = began.isEmpty } }
        if asks {
            Text(waits.isEmpty ? said("nonewaits") : waits.count == 1 ? said("onewaits") : said("waitforyou", waits.count)).font(.body.weight(.semibold)).foregroundStyle(ink(waits.isEmpty ? "muted" : "ink")).padding(.horizontal, 16).accessibilityIdentifier("waits for you")
            if !began.isEmpty && began.count < steps.count { Button(said(whole ? "onlythese" : "showall")) { all = !whole }.font(.subheadline.weight(.semibold)).foregroundStyle(ink("blue")).padding(.horizontal, 16).padding(.vertical, 8).accessibilityIdentifier("which steps") }
        }
        ForEach(whole ? steps : some(began, waits)) { s in StepRow(w: w, s: s, all: steps, can: can, asks: asks) { stand(s, w.closed(w.state(s, among: steps)) ? "pending" : "finished") } }
    }
    private func some(_ began: Set<String>, _ waits: [Step]) -> [Step] {
        let on = steps.indices.filter { began.contains(steps[$0].id) || waits.contains(steps[$0]) }; var with = Set(on); for i in on { var d = steps[i].depth; for j in stride(from: i - 1, through: 0, by: -1) where steps[j].depth < d { with.insert(j); d = steps[j].depth } }; return steps.indices.filter(with.contains).map { steps[$0] }
    }
}
/// the way to ask the agent of the site about a task, where it answers this member
private struct Asking: View {
    let w: World, about: String
    var body: some View { let agent = w.held.agent, at = text(agent["at"]), name = text(agent["name"])
        if !at.isEmpty && !about.isEmpty { Button { Way.shared.open(.site(at + "&about=%23" + about)) } label: { HStack(spacing: 10) { Cover(cover: text(agent["cover"]), name: name, 26); Text(said("ask", name)).font(.body.weight(.semibold)) }.padding(.horizontal, 12).padding(.vertical, 9).background(ink("soft"), in: RoundedRectangle(cornerRadius: 12)).contentShape(Rectangle()) }.buttonStyle(.plain).padding(.top, 2).accessibilityElement(children: .combine).accessibilityIdentifier("ask") } }
}
/// what can be reported of a home from a task: each opens with the home filled in
private struct Reports: View {
    let w: World, home: Entity, task: Int
    var body: some View { if !w.held.reports.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 10) { ForEach(w.held.reports, id: \.self) { one($0) } }.padding(.horizontal, 16).padding(.vertical, 1) }.padding(.top, 20) } }
    private func one(_ app: Int) -> some View { let name = w.name(app), cover = w.entities[app]?.cover ?? ""
        return Button { if let form = w.held.forms[app]?.first { Way.shared.open(.form(app, form, task)) } else { Way.shared.open(.site("\(app)?home=\(home.handle)")) } } label: { HStack(spacing: 8) { if cover.contains("fa-") { Icon(cover, 15) }; Text(name) }.padding(.horizontal, 16).frame(minHeight: 46).background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("report \(name)") }
}
/// a yes and a no: the one that was said is filled, and a press on it takes it back
struct YesNo: View {
    let w: World, told: Int, tag: String, say: (Int, Bool) -> Void
    var body: some View { HStack(spacing: 10) { ForEach(["yes", "no"], id: \.self) { x in let k = w.k(x), on = told == k, color = ink(x == "yes" ? "green" : "red")
        Button { say(k, on) } label: { Text(said(x)).font(.body.weight(.semibold)).frame(minWidth: 72, minHeight: 44).padding(.horizontal, 10).foregroundStyle(on ? .white : ink("ink")).background { if on { RoundedRectangle(cornerRadius: 12).fill(color) } else { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) } }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("\(x) \(tag)") } } }
}
private struct StepRow: View {
    let w: World, s: Step, all: [Step], can: Bool, asks: Bool, turn: () -> Void
    var body: some View { if let p = w.intents[s.step] {
        let a = s.task ? nil : w.ask(s.step), state = w.state(s, among: all), done = w.closed(state), title = w.title(p), about = w.words(p), press = can && a == nil && !s.group
        HStack(alignment: .top, spacing: 4) {
            // what asks something is checked off by its answer, and what stands over others with the last of them
            Button(action: turn) { Standing(w: w, state: state, size: 24).frame(width: 34, height: 30, alignment: .topLeading).contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(press).accessibilityLabel(title).accessibilityValue(w.name(state)).accessibilityIdentifier("check \(title)")
            VStack(alignment: .leading, spacing: 4) {
                Text(title).fontWeight(s.group ? .bold : .regular).foregroundStyle(ink(done ? "muted" : "ink")).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle()).onTapGesture { if press { turn() } }.accessibilityHidden(true)
                if !about.isEmpty { Words(about).font(.subheadline).foregroundStyle(ink("muted")) }; Showing(w: w, p: p)
                if asks && w.open(s, among: all) { YesNo(w: w, told: w.told(s), tag: title) { what, back in Phone.shared.did(Did(app: w.k("tasks"), type: w.k("listed"), entityOut: what, intentIn: s.step, intentOut: s.task ? s.step : s.within, takesBack: back)) }.padding(.top, 4).padding(.bottom, 6) }
                if let a { Asked(w: w, s: s, a: a, title: title, can: can) }
            }
        }.padding(.leading, 16 + 22 * CGFloat(s.depth - 1)).padding(.trailing, 16).padding(.top, s.group ? 14 : 5).padding(.bottom, 5)
    } }
}
/// what a step asks: a photo, a choice, words, a number. Its answer is an update of the task that names the step
private struct Asked: View {
    let w: World, s: Step, a: Ask, title: String, can: Bool; @State private var again = false; @State private var g = Given()
    private func send(_ x: Given) {
        Phone.shared.did(Did(app: w.k("tasks"), type: w.k("intent"), links: [Link(0, w.k("reply"), intentOut: s.within), Link(0, w.k("next"), intentOut: s.step, value: x.text.trimmingCharacters(in: .whitespacesAndNewlines))] + x.picked.map { Link(0, w.k("next"), intentOut: $0, value: (x.details[$0] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)) }, photos: x.photos)); again = false
    }
    var body: some View {
        if let had = w.answer(s.within, s.step), !again {
            let says = given(w, had, s.step)
            HStack(alignment: .top) { VStack(alignment: .leading, spacing: 6) { if !says.isEmpty { Text(says).font(.subheadline.weight(.semibold)).accessibilityIdentifier("answer \(title)") }; Showing(w: w, p: had) }.frame(maxWidth: .infinity, alignment: .leading)
                if can { Button { again = true; g = Given() } label: { Icon("far fa-pen", 16).foregroundStyle(ink("muted")).padding(6) }.accessibilityLabel(said("edit")) } }.padding(.top, 2)
        } else if can {
            let one = a.inputs.contains("single"), file = a.inputs.contains("file"), by = one && !file && a.writes == nil
            VStack(alignment: .leading, spacing: 8) {
                if a.picks { Choices(options: a.options, one: one, g: g) { x in g = x; if by && !x.picked.isEmpty && !a.options.contains(where: { x.picked.contains($0.id) && $0.asks }) { send(x) } } }
                if let writes = a.writes { Filled(kind: writes, value: $g.text, tag: "fill \(title)") }
                if file { Taken(photos: g.photos, least: a.least, tag: "photo \(title)") { l in g.photos = l; if !a.picks && a.writes == nil && w.enough(a, g) { send(g) } } }
                if a.writes != nil || (a.picks && (file || !one || a.options.contains { $0.asks })) { Button(said("send")) { send(g) }.buttonStyle(Big()).disabled(!w.enough(a, g) || (a.writes != nil && !a.need && g.none)).accessibilityIdentifier("send \(title)") }
            }.padding(.top, 6)
        }
    }
}
/// what was answered, in words: what was picked with what was written for it, or what was written
@MainActor private func given(_ w: World, _ had: Intent, _ step: Int) -> String {
    if had.id > 0 { return w.text(had).components(separatedBy: "\n").dropFirst().map(plain).joined(separator: "\n").trimmingCharacters(in: .whitespacesAndNewlines) }      // (its first line is the title of the step)
    return had.links.filter { $0.type == w.k("next") }.compactMap { l in l.intentOut == step ? (blank(l.value) ? nil : l.value) : w.intents[l.intentOut].map { w.title($0) + (blank(l.value) ? "" : ": " + l.value!) } }.joined(separator: "\n")
}

// MARK: pieces that forms and messages have too
struct Choices: View {
    let options: [Option], one: Bool, g: Given, set: (Given) -> Void
    var body: some View {
        VStack(spacing: 0) { ForEach(Array(options.enumerated()), id: \.element.id) { i, o in
            let on = g.picked.contains(o.id)
            VStack(spacing: 8) {
                Button { var x = g; x.picked = one ? [o.id] : on ? g.picked.filter { $0 != o.id } : g.picked + [o.id]; set(x) } label: { HStack(spacing: 12) { Icon(on ? (one ? "far fa-circle-dot" : "fas fa-square-check") : one ? "far fa-circle" : "far fa-square", 20).foregroundStyle(ink(on ? "blue" : "muted")); VStack(alignment: .leading, spacing: 2) { Text(o.title).multilineTextAlignment(.leading); if !o.words.isEmpty { Quiet(o.words).multilineTextAlignment(.leading) } }; Spacer(minLength: 0) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("pick \(o.title)")
                if on && o.asks { Filled(kind: "text", value: Binding { g.details[o.id] ?? "" } set: { var x = g; x.details[o.id] = $0; set(x) }, tag: "detail \(o.title)") }
            }.padding(.horizontal, 14).padding(.vertical, 12).overlay(alignment: .top) { if i > 0 { ink("line").frame(height: 1) } }
        } }.background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) }
    }
}
struct Filled: View {
    let kind: String; @Binding var value: String; let tag: String; var hint = ""
    var body: some View { TextField(hint.isEmpty ? said("write") : hint, text: $value, axis: kind == "text" ? .vertical : .horizontal).lineLimit(kind == "text" ? 1...6 : 1...1).keyboardType(kind == "number" ? .decimalPad : kind == "url" ? .URL : .default).textInputAutocapitalization(kind == "url" ? .never : .sentences).padding(12).background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) }.accessibilityIdentifier(tag) }
}
/// the photos taken for something, and the way to take more
struct Taken: View {
    let photos: [String], least: Int, tag: String, set: ([String]) -> Void
    var body: some View { VStack(alignment: .leading, spacing: 8) {
        if !photos.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(photos, id: \.self) { f in Picture(url: f, wide: 300).frame(width: 84, height: 84).clipShape(RoundedRectangle(cornerRadius: 10)).overlay(alignment: .topTrailing) { Button { set(photos.filter { $0 != f }) } label: { Icon("far fa-xmark", 13).frame(width: 26, height: 26).background(ink("bg"), in: Circle()) }.padding(4).accessibilityLabel(said("dismiss")) } } } } }
        Button { Way.shared.shots = Shots(most: 40, had: photos, done: set) } label: { HStack(spacing: 10) { Icon("far fa-camera", 18); Text(said("photo") + (least > photos.count ? "  ·  " + said("atleast", least) : "")) } }.buttonStyle(Big(main: false)).accessibilityIdentifier(tag)
    } }
}
/// the photos and videos an intent shows, those still to be sent among them
struct Showing: View {
    let w: World, p: Intent; @Environment(\.openURL) private var open
    var body: some View {
        let all = w.files(p).map { ($0.cover, w.of($0.id, "video")) } + p.photos.map { ($0, false) }, size: CGFloat = all.count == 1 ? 200 : 110
        if !all.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(all, id: \.0) { url, video in
            Button { if video { if let u = URL(string: url.hasPrefix("/") ? Phone.shared.site.address + url : url) { open(u) } } else { Way.shared.viewed = Viewed(url: url) } } label: { ZStack { if video { ink("soft"); Icon("fas fa-play", 28) } else { Picture(url: url, wide: 700) } }.frame(width: size, height: size).clipShape(RoundedRectangle(cornerRadius: 12)) }.buttonStyle(.plain).accessibilityLabel(said("photo")).accessibilityIdentifier("shown")
        } } }.scrollBounceBehavior(.basedOnSize, axes: .horizontal) }
    }
}
/// something that was said on a task: who, when, their words and what they show
private struct SaidRow: View {
    let w: World, p: Intent
    var body: some View {
        let step = p.links.first { $0.type == w.k("next") }?.intentOut, says = p.id < 0 && step != nil ? [w.intents[step!].map(w.title) ?? "", given(w, p, step!)].filter { !$0.isEmpty }.joined(separator: "\n") : w.text(p)
        HStack(alignment: .top, spacing: 10) { Cover(w.entities[p.creator], 34, round: true); VStack(alignment: .leading, spacing: 4) { HStack { Text(w.name(p.creator)).font(.subheadline.weight(.semibold)); Quiet(p.id < 0 ? said("unsent") : Say.ago(p.time)) }; if !says.isEmpty { Words(says).textSelection(.enabled) }; Showing(w: w, p: p) } }.padding(.horizontal, 16).padding(.vertical, 8)
    }
}
/// where something is written, with photos where they are wanted
struct Write: View {
    let send: (String, [String]) -> Void; @State private var text = ""; @State private var photos: [String] = []
    var body: some View { VStack(alignment: .leading, spacing: 8) {
        if !photos.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(photos, id: \.self) { f in Button { photos.removeAll { $0 == f } } label: { Picture(url: f, wide: 300).frame(width: 72, height: 72).clipShape(RoundedRectangle(cornerRadius: 10)) }.accessibilityLabel(said("dismiss")) } } } }
        HStack(alignment: .bottom, spacing: 10) {
            Button { Way.shared.shots = Shots(most: 10, had: photos) { photos = $0 } } label: { Icon("far fa-camera", 22).frame(width: 40, height: 46) }.foregroundStyle(ink("ink")).accessibilityLabel(said("photo")).accessibilityIdentifier("camera")
            Filled(kind: "text", value: $text, tag: "write"); let on = !blank(text) || !photos.isEmpty
            Button { send(text.trimmingCharacters(in: .whitespacesAndNewlines), photos); text = ""; photos = [] } label: { Icon("fas fa-paper-plane", 20).frame(width: 40, height: 46) }.foregroundStyle(ink(on ? "blue" : "muted")).disabled(!on).accessibilityLabel(said("send")).accessibilityIdentifier("say")
        }
    } }
}
