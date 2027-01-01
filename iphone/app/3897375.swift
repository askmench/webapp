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
        let kinds: [(String, [Todo])] = [("mine", open.filter(\.mine)), ("free", open.filter(\.free)), ("all", others.isEmpty ? [] : open)].filter { $0.0 == "mine" || !$0.1.isEmpty }, shown = (kinds.first { $0.0 == which } ?? kinds[0]).1
        List {
            if kinds.count > 1 { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(kinds, id: \.0) { k, of in
                Button { which = k } label: { Text(called(k) + "  \(of.count)").font(.subheadline.weight(.medium)).padding(.horizontal, 14).padding(.vertical, 9).foregroundStyle(ink(which == k ? "bg" : "ink")).background { if which == k { Capsule().fill(ink("ink")) } else { Capsule().stroke(ink("line")) } } }.accessibilityIdentifier("which \(k)").accessibilityAddTraits(which == k ? .isSelected : [])
            } }.padding(.horizontal, 16).padding(.vertical, 6) }.bare() }
            ForEach(lines(shown, now)) { l in Group { switch l { case .head(let t, let red): Head(t, red: red); case .row(let t, let late): TaskRow(w: w, t: t, late: late) } }.bare() }
            if shown.isEmpty { Nothing(said("nothing")).bare() }
        }.listStyle(.plain).environment(\.defaultMinListRowHeight, 1).scrollContentBackground(.hidden).refreshable { await Phone.shared.sync() }
    }
}
private struct TaskRow: View {
    let w: World, t: Todo, late: Bool
    var body: some View {
        let at = late ? (t.due ?? t.start).map(Say.at) ?? "" : Say.span(t), says = [at, t.home?.bio ?? "", t.free ? said("nobody") : t.mine ? "" : t.people.map(\.name).joined(separator: ", ")].filter { !$0.isEmpty }
        Button { Way.shared.open(.task(t.id)) } label: { HStack(spacing: 12) {
            Cover(t.home ?? t.project, 44)
            VStack(alignment: .leading, spacing: 3) {
                Text(t.title).font(.body.weight(.semibold)).lineLimit(2).multilineTextAlignment(.leading).foregroundStyle(ink(t.closed ? "muted" : "ink"))
                if !says.isEmpty { Text(says.joined(separator: " · ")).font(.subheadline).lineLimit(1).foregroundStyle(ink(late ? "red" : "muted")) }
                if t.all > 0 && !t.closed { Bar(done: t.done, all: t.all).padding(.top, 4) }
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

// MARK: one task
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
                }.padding(.horizontal, 16).padding(.top, 8)
                if !steps.isEmpty {
                    HStack(spacing: 16) { Text(said("steps")).font(.title3.bold()); Bar(done: t.done, all: t.all) }.padding(.horizontal, 16).padding(.top, 24).padding(.bottom, 6)
                    ForEach(steps) { s in StepRow(w: w, s: s, all: steps, can: can) { stand(w.closed(w.state(s, among: steps)) ? "pending" : "finished", s.step, s.task ? s.step : s.within) } }
                }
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
        }.navigationTitle(t.home?.name ?? t.project?.name ?? "").onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in typing = true }.onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in typing = false }
    }
}
private struct StepRow: View {
    let w: World, s: Step, all: [Step], can: Bool, turn: () -> Void
    var body: some View { if let p = w.intents[s.step] {
        let a = s.task ? nil : w.ask(s.step), state = w.state(s, among: all), done = w.closed(state), title = w.title(p), about = w.words(p), press = can && a == nil && !s.group
        HStack(alignment: .top, spacing: 4) {
            // what asks something is checked off by its answer, and what stands over others with the last of them
            Button(action: turn) { Standing(w: w, state: state, size: 24).frame(width: 34, height: 30, alignment: .topLeading).contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(press).accessibilityLabel(title).accessibilityValue(w.name(state)).accessibilityIdentifier("check \(title)")
            VStack(alignment: .leading, spacing: 4) {
                Text(title).fontWeight(s.group ? .bold : .regular).foregroundStyle(ink(done ? "muted" : "ink")).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle()).onTapGesture { if press { turn() } }.accessibilityHidden(true)
                if !about.isEmpty { Words(about).font(.subheadline).foregroundStyle(ink("muted")) }; Showing(w: w, p: p)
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
    if had.id > 0 { return w.text(had).components(separatedBy: "\n").dropFirst().joined(separator: "\n").trimmingCharacters(in: .whitespacesAndNewlines) }      // (its first line is the title of the step)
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
