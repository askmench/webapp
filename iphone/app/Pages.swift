// The apps this phone has no part of its own for: their pages, each a list of lines the site makes of what that app holds (apps/3901682.pages.js of the site), drawn here as this phone draws things.
// What Mench is, in full: https://mench.com/about
//
// The same is written in Kotlin for Android (Pages.kt). None of the apps is known here by name: another one shows once the site has pages of it.
import Observation
import SwiftUI

/// a value of a page as JSON has it
func yes(_ v: Any?) -> Bool { (v as? NSNumber)?.boolValue == true }
private func there(_ v: Any?) -> Bool { !(v == nil || v is NSNull) }

/// The pages as this phone has them: each as the site said it last, kept, so that it is there at once and without a signal
@MainActor @Observable final class Pages {
    static let shared = Pages()
    private var shown: [String: Obj] = [:]
    @ObservationIgnored private var busy = false
    /// a page that is on this phone
    func of(_ at: String) -> Obj? { shown[at] ?? Phone.shared.store.page(at) }
    /// Asks the site for some pages. What is the same is not sent again. "" where that went well, and otherwise why not
    @discardableResult func read(_ ats: [String], _ how: [String: String] = [:]) async -> String {
        let phone = Phone.shared, asks: [[String]] = ats.map { [$0, text(of($0)?["mark"])] }; let r: Obj
        do { r = try await phone.site.post("/api/phone/page", ["pages": asks, "lang": Locale.current.identifier(.bcp47), "tz": TimeZone.current.identifier]) } catch let e as Refused { return e.message } catch { return phone.say("nosignal") }
        for (at, v) in obj(r["pages"]) { let p = obj(v), stands = how[at] ?? ""
            if yes(p["same"]) { if let had = of(at) { if shown[at] == nil { shown[at] = had }; phone.store.page(at, had, stands) } } else { shown[at] = p; if p["no"] == nil { phone.store.page(at, p, stands) } } }
        return ""
    }
    /// The conversations something was just said in, and the lists they stand in, are read again before it stops standing here as not sent. A like, and what is kept, needs none of that: every page that shows the intent says so from now on
    func after(_ all: [Did]) async {
        guard let w = Phone.shared.world else { return }; let quick = { (d: Did) in d.type == w.k("like") || d.type == w.k("save") }
        for d in all where quick(d) { for (at, p) in shown { if let now = press(p, max(d.intentIn, d.intentOut), d.type == w.k("like") ? "like" : "save", !d.takesBack) { shown[at] = now; Phone.shared.store.page(at, now, nil) } } }
        let did = all.filter { !quick($0) && $0.type != w.k("opened") && $0.type != w.k("went") }, ids = Set(did.flatMap { d in [d.intentIn] + d.links.flatMap { [$0.intentOut, $0.entityIn] } }.filter { $0 > 0 }); if ids.isEmpty { return }
        let open = shown.filter { x in let p = x.value; return ids.contains(long(p["thread"])) || (yes(p["chat"]) && ids.contains(long(obj(p["write"])["who"]))) || objs(p["rows"]).contains { ids.contains(long($0["thread"])) || ids.contains(long(obj($0["yesno"])["of"])) } }.map(\.key); if !open.isEmpty { await read(open) }
    }
    /// a page as it is once that was pressed on an intent it shows. nil where it shows none such
    private func press(_ p: Obj, _ of: Int, _ what: String, _ on: Bool) -> Obj? {
        var out = p, any = false; for n in ["rows", "slides"] where p[n] != nil { out[n] = objs(p[n]).map { r -> Obj in var x = obj(r["press"]); guard long(x["of"]) == of, yes(x[what + "d"]) != on else { return r }; any = true; x[what + "d"] = on; x[what + "s"] = max(0, long(x[what + "s"]) + (on ? 1 : -1)); var y = r; y["press"] = x; return y } }
        return any ? out : nil
    }
    /// reads what the site wants held ahead, such as the guests who wait for an answer, so that it is there where no signal is
    func ahead() async {
        guard !busy, let want = Phone.shared.world?.held.holds, !want.isEmpty else { return }; busy = true; defer { busy = false }
        let had = Phone.shared.store.pages(), all = want.filter { had[$0.key] != $0.value }.map(\.key)
        for i in stride(from: 0, to: all.count, by: 8) { let part = Array(all[i..<min(i + 8, all.count)]); if await !read(part, want).isEmpty { return }
            // (a tree that is kept is there with its photos. Its films are not: they would fill a phone)
            for at in part { for s in obj(obj(of(at)?["walk"])["steps"]).values.flatMap({ (obj($0)["shows"] as? [Any] ?? []).map { $0 as? [Any] ?? [] } }).filter({ $0.count > 1 && long($0[1]) == 0 }).prefix(80) { await Pictures.fetch(text(s[0])) } } }
    }
    func clear() { shown = [:] }
}
private func tone(_ name: String) -> String { ["red", "green", "orange", "blue", "muted"].contains(name) ? name : "ink" }
/// where a line leads: to another page, to something this phone draws itself, or to the website
@MainActor private func lead(_ at: String, _ w: World?) {
    let rest = at.split(separator: "/", maxSplits: 1).dropFirst().first.map(String.init) ?? "", web = { (to: String) in if let u = URL(string: to) { UIApplication.shared.open(u) } }, site = Phone.shared.site.address
    if at.first?.isNumber == true { Way.shared.open(.site(at)) }
    else if at.hasPrefix("task/") { if let w, let t = w.may.keys.first(where: { w.intents[$0]?.hashtag.lowercased() == rest.lowercased() }) { Way.shared.open(.task(t)) } else { Way.shared.open(.site("5736771?intent=" + rest)) } }      // (one that is not on this phone is shown as any other intent is)
    else if at.hasPrefix("form/"), let w { let p = rest.split(separator: "/").map { Int($0) ?? 0 }; if p.count == 2, w.held.forms[p[0]]?.contains(p[1]) == true { Way.shared.open(.form(p[0], p[1], 0)) } }
    else if at.hasPrefix("chat/"), let w { let with = rest.split(separator: "+").compactMap { h in w.entities.values.first { $0.handle.lowercased() == h.replacingOccurrences(of: "@", with: "").lowercased() }?.id }; if !with.isEmpty { Way.shared.open(.chat(with)) } }
    else if at.hasPrefix("web/") { web(["http:", "https:", "mailto:", "tel:"].contains { rest.hasPrefix($0) } ? rest : site + "/" + rest) }
}
/// a line with its place in the list
private struct Row: Identifiable { let id: String, r: Obj }
/// what can be done, side by side; one under the other where that is too wide
private struct Sides: View {
    let all: [Obj], does: (Obj) -> Void
    var body: some View {
        ViewThatFits(in: .horizontal) { HStack(spacing: 10) { each; Spacer(minLength: 0) }; VStack(alignment: .leading, spacing: 10) { each }.frame(maxWidth: .infinity, alignment: .leading) }.padding(.horizontal, 16).padding(.vertical, 5)
    }
    private var each: some View { ForEach(all.indices, id: \.self) { i in one(all[i]) } }
    private func one(_ d: Obj) -> some View {
        let main = yes(d["main"]), name = text(d["name"])
        return Button { does(d) } label: {
            Text(name).font(.subheadline.weight(.semibold)).lineLimit(1).padding(.horizontal, 16).padding(.vertical, 10).foregroundStyle(ink(main ? "bg" : tone(text(d["tone"]))))
                .background { if main { RoundedRectangle(cornerRadius: 10).fill(ink("ink")) } else { RoundedRectangle(cornerRadius: 10).stroke(ink("line")) } }
        }.buttonStyle(.plain).accessibilityIdentifier("does " + name)
    }
}
/// buttons that follow each other stand side by side
private func together(_ rows: [Obj]) -> [Row] {
    var out: [Obj] = []; for r in rows { guard let d = r["does"] else { out.append(r); continue }; if let side = out.last?["side"] as? [Any] { out[out.count - 1] = ["side": side + [d]] } else { out.append(["side": [d]]) } }
    return out.enumerated().map { Row(id: $0.element["yesno"].map { "q\(long(obj($0)["of"]))" } ?? "\($0.offset)", r: $0.element) }      // (a question that was answered goes to another place, and what is typed beside it goes along)
}

/// A page of an app. `inside`: it stands within a part of the menu, which has a head of its own
struct SitePage: View {
    let w: World?, first: String; var inside = false
    @State private var at = ""; @State private var later: [String] = []; @State private var no = ""; @State private var busy = false; @State private var given: [String: Any] = [:]; @State private var sure: Obj?; @State private var lacks: Obj?; @State private var before: Obj?; @State private var fetching = false; @Environment(\.scenePhase) private var phase
    private var here: String { at.isEmpty ? first : at }
    private func go(_ to: String) { before = Pages.shared.of(here) ?? before; at = to; later = []; no = ""; lacks = nil; given = [:] }
    private var page: Obj? { Pages.shared.of(here) ?? before }      // (while another page of it is fetched, the one before stays in front: what somebody types into goes on being there)
    // (a conversation that was said here to be done, or pending again, leaves the list of those that are not)
    private var rows: [Obj] { (objs(page?["rows"]) + later.flatMap { objs(Pages.shared.of($0)?["rows"]) }).filter { r in let t = long(r["thread"]), done = yes(r["done"]); return t == 0 || (w?.settled(t) ?? done) == done } }
    private var slides: [Obj] { objs(page?["slides"]) + later.flatMap { objs(Pages.shared.of($0)?["slides"]) } }
    private var next: String { guard let own = Pages.shared.of(here) else { return "" }; return text((later.isEmpty ? own : Pages.shared.of(later.last!))?["next"]) }      // (what goes on behind the page before is none of this one's)

    var body: some View {
        let page = self.page, rows = self.rows, slides = self.slides, refusal = text(page?["no"]), chat = yes(page?["chat"]), dark = full(here)
        Group {
        // (what Slide shows fills the screen)
        if let page, page["walk"] != nil { Walk(w: w, page: page) } else if !slides.isEmpty { Slides(w: w, all: slides, open: { lead($0, w) }, more: more) } else { VStack(spacing: 0) {
            if !inside && !dark, let w { Waits(w: w) }
            if page == nil || (!refusal.isEmpty && rows.isEmpty) { VStack(spacing: 16) { if !refusal.isEmpty { Text(refusal).foregroundStyle(ink("muted")).multilineTextAlignment(.center) } else if !no.isEmpty { Text(no).foregroundStyle(ink("muted")).multilineTextAlignment(.center); Button(said("retry")) { no = ""; Task { no = await Pages.shared.read([here]) } }.buttonStyle(Big(main: false)) } else { ProgressView().tint(dark ? .white : nil) } }.padding(32).frame(maxWidth: .infinity, maxHeight: .infinity) }
            else if let page { if chat { Talked(w: w, page: page, rows: rows, does: does, go: go) } else { list(page, rows) } }
            let wrong = lacks.flatMap { r in none(given[text(r["asks"])]) ? said("needed", text(r["title"])) : nil } ?? no      // (what was still to be filled in is said until it is)
            if !wrong.isEmpty && page != nil { Text(wrong).font(.subheadline).foregroundStyle(ink("red")).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.vertical, 8).accessibilityIdentifier("no") }
            let bottom = objs(page?["does"]); if !bottom.isEmpty { HStack(spacing: 10) { ForEach(bottom.indices, id: \.self) { i in let d = bottom[i]; Button(text(d["name"])) { does(d) }.buttonStyle(Big(main: yes(d["main"]))).disabled(busy).accessibilityIdentifier("does \(text(d["name"]))") } }.frame(maxWidth: .infinity, alignment: .leading).padding(12).background(ink("bg")).rule() }
        }.background(dark ? Color.black : .clear).modifier(OnDark(on: dark)) } }
        .modifier(Titled(title: inside ? nil : text(page?["title"]))).toolbar { if !inside && chat, let w { ToolbarItem(placement: .topBarTrailing) { Settled(w: w, page: page ?? [:]) } } }
        // (a page that is open is read again while it is looked at: a conversation with every beat, what is being worked out as soon as the site says, anything else once a minute)
        .task(id: here + (phase == .active ? "" : " away")) { guard phase == .active else { return }; while !Task.isCancelled { let why = await Pages.shared.read([here]), p = Pages.shared.of(here); if p == nil { no = why }; begin(); let wait = long(p?["wait"]); try? await Task.sleep(for: .seconds(wait > 0 ? wait : yes(p?["chat"]) ? 15 : 60)) } }
        .confirmationDialog(text(sure?["sure"]), isPresented: Binding { sure != nil } set: { if !$0 { sure = nil } }, titleVisibility: .visible, presenting: sure) { d in Button(text(d["name"]), role: text(d["tone"]) == "red" ? .destructive : nil) { press(d) }; Button(said("cancel"), role: .cancel) {} }
    }
    /// what is there to begin with in the fields of a form
    private func begin() { for r in rows where there(r["asks"]) && there(r["value"]) && given[text(r["asks"])] == nil { given[text(r["asks"])] = r["value"] } }
    private func list(_ page: Obj, _ rows: [Obj]) -> some View {
        List {
            if let u = page["photo"] as? String { Picture(url: u, wide: 1200).frame(height: 200).clipped().bare() }
            // (the tabs are first: what stands under them is of the one that is open)
            let tabs = objs(page["tabs"]); if !tabs.isEmpty { Tabs(tabs: tabs, go: go).bare() }
            if let about = page["about"] as? String { Text(about).font(.subheadline).foregroundStyle(ink("muted")).padding(.horizontal, 16).padding(.top, 8).padding(.bottom, 6).frame(maxWidth: .infinity, alignment: .leading).bare() }
            if page["find"] != nil { Find(page: page, go: go).bare() }
            ForEach(together(rows)) { x in LineView(w: w, r: x.r, given: $given, does: does, puts: { _ in }).bare() }
            if !next.isEmpty { ProgressView().frame(maxWidth: .infinity).padding(16).bare().onAppear { more() } }
        }.listStyle(.plain).environment(\.defaultMinListRowHeight, 1).scrollContentBackground(.hidden).scrollDismissesKeyboard(.interactively).refreshable { no = await Pages.shared.read([here]) }.onAppear(perform: begin)
    }
    private func more() { let n = next; guard !n.isEmpty, !later.contains(n), !fetching else { return }; fetching = true; Task { if Pages.shared.of(n) == nil { await Pages.shared.read([n]) }; if Pages.shared.of(n) != nil { later.append(n) }; fetching = false } }
    private func does(_ d: Obj) { if text(d["sure"]).isEmpty { press(d) } else { sure = d } }
    private func press(_ d: Obj) {
        if yes(d["carries"]) || d["at"] == nil { lacks = rows.first { yes($0["need"]) && none(given[text($0["asks"])]) }; if lacks != nil { return } }
        if let to = d["at"] as? String { lead(yes(d["carries"]) ? carried(to, given) : to, w); return }
        busy = true; no = ""; let app = Int(here.split(separator: "?").first ?? "") ?? 0, body = filled(obj(d["with"]), given); Task {
            var why = ""; do { let r = try await Phone.shared.site.post("/api/" + text(d["to"]), body, app: app); if r["ok"] as? Bool == false { why = text(r["error"]) } } catch let e as Refused { why = e.message } catch { why = said("nosignal") }
            busy = false; if !why.isEmpty { no = why; return }; let then = text(d["then"])
            if then == "back" { if case .site(let under)? = Way.shared.under { await Pages.shared.read([under]) }; Way.shared.back() } else if !then.isEmpty { Way.shared.back(); Way.shared.open(.site(then)) } else { given = [:]; no = await Pages.shared.read([here]) }; if Phone.shared.signed { await Phone.shared.sync() }
        }
    }
    private func none(_ v: Any?) -> Bool { guard let v, !(v is NSNull) else { return true }; if let s = v as? String { return blank(s) }; if let l = v as? [Any] { return l.isEmpty }; if let b = v as? Bool { return !b }; return false }
}

/// a page that stands within a part of the menu leaves the name over it alone
private struct Titled: ViewModifier { let title: String?; func body(content: Content) -> some View { if let title { content.navigationTitle(title) } else { content } } }
private struct Tabs: View {
    let tabs: [Obj], go: (String) -> Void
    var body: some View { TabRowOf { ForEach(tabs.indices, id: \.self) { i in let t = tabs[i]; TabOf(name: text(t["name"]), n: long(t["n"]), on: yes(t["on"])) { go(text(t["at"])) }.accessibilityIdentifier("tab \(text(t["name"]))") } } }
}
/// something is looked for as its typing rests, or at once with the key of the keyboard
private struct Find: View {
    let page: Obj, go: (String) -> Void; @State private var typed = ""; @State private var began = false
    private func look() { let want = typed.trimmingCharacters(in: .whitespaces); if want != text(page["typed"]) { go(carried(text(page["find"]).replacing(#/[?&]q=$/#, with: ""), want.isEmpty ? [:] : ["q": want])) } }
    var body: some View { HStack(spacing: 10) { Icon("far fa-magnifying-glass", 15).foregroundStyle(ink("muted")); TextField(said("find"), text: $typed).submitLabel(.search).autocorrectionDisabled().onSubmit(look).accessibilityIdentifier("find") }.padding(11).background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) }.padding(.horizontal, 16).padding(.vertical, 6)
        .onAppear { if !began { typed = text(page["typed"]); began = true } }.task(id: typed) { guard began else { return }; try? await Task.sleep(for: .milliseconds(900)); if !Task.isCancelled { look() } } }
}

/// one line, in the way of its kind
private struct LineView: View {
    let w: World?, r: Obj; @Binding var given: [String: Any]; let does: (Obj) -> Void, puts: (String) -> Void
    var body: some View {
        if r["card"] != nil { CardView(w: w, r: r) } else if r["yesno"] != nil { Question(w: w, r: r) }
        else if let t = r["head"] as? String { Head(t + (there(r["n"]) ? "  \(long(r["n"]))" : "")) }
        else if let id = r["asks"] as? String { FieldView(r: r, v: Binding { given[id] } set: { given[id] = $0 }) }
        else if r["title"] != nil { Entry(w: w, r: r, puts: puts) }
        else if r["numbers"] != nil { let all = objs(r["numbers"]); LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], spacing: 10) { ForEach(all.indices, id: \.self) { i in number(all[i]) } }.padding(.horizontal, 16).padding(.vertical, 8) }
        else if r["bars"] != nil { let all = objs(r["bars"]); VStack(spacing: 14) { ForEach(all.indices, id: \.self) { i in bar(all[i]) } }.padding(.horizontal, 16).padding(.vertical, 8) }
        else if let words = r["words"] as? String { Words(words).font(yes(r["quiet"]) ? .subheadline : .body).foregroundStyle(ink(yes(r["quiet"]) ? "muted" : "ink")).padding(.horizontal, 16).padding(.vertical, 8).frame(maxWidth: .infinity, alignment: .leading) }
        else if r["side"] != nil { Sides(all: objs(r["side"]), does: does) }
    }
    private func number(_ x: Obj) -> some View { let at = text(x["at"]), about = text(x["about"])
        return Button { lead(at, w) } label: { VStack(alignment: .leading, spacing: 2) { Text(text(x["value"])).font(.title2.bold()).foregroundStyle(ink(tone(text(x["tone"])))).minimumScaleFactor(0.6).lineLimit(2); Text(text(x["name"])).font(.subheadline.weight(.semibold)); if !about.isEmpty { Quiet(about).lineLimit(2) }; Spacer(minLength: 0) }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, minHeight: 74, alignment: .topLeading).padding(14).background(ink("soft"), in: RoundedRectangle(cornerRadius: 12)) }.buttonStyle(.plain).allowsHitTesting(!at.isEmpty).accessibilityElement(children: .combine) }
    private func bar(_ x: Obj) -> some View { let at = text(x["at"]), color = tone(text(x["tone"])), about = text(x["about"]), part = min(1, max(0, (x["part"] as? NSNumber)?.doubleValue ?? 0))
        return Button { lead(at, w) } label: { VStack(spacing: 6) { HStack { Text(text(x["name"])); Spacer(); if !about.isEmpty { Quiet(about).lineLimit(1) }; Text(text(x["value"])).bold() }; GeometryReader { g in ZStack(alignment: .leading) { Capsule().fill(ink("line")); Capsule().fill(ink(color == "ink" ? "blue" : color)).frame(width: g.size.width * part) } }.frame(height: 6) }.contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(!at.isEmpty).accessibilityElement(children: .combine) }
}
/// An intent: who wrote it, what it says and shows, and what its reader says of it with one press. `whole`: on the page of its own all of it is there
private struct CardView: View {
    let w: World?, r: Obj
    private var at: String { text(r["at"]) }
    private var whole: Bool { yes(r["whole"]) }
    private var shown: [Viewed] { (r["films"] as? [Any] ?? []).map { Viewed(url: text($0), film: true) } + (r["photos"] as? [Any] ?? []).map { Viewed(url: text($0)) } }
    var body: some View {
        let title = text(r["card"]), words = text(r["text"]), who = text(r["who"])
        VStack(alignment: .leading, spacing: 9) {
            if !who.isEmpty { Button { lead(at, w) } label: { HStack(spacing: 10) { Cover(cover: text(r["face"]), name: who, 34, round: true); Text(who).font(.subheadline.weight(.semibold)).lineLimit(1); Quiet(text(r["when"])) }.contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(!at.isEmpty).accessibilityElement(children: .combine).accessibilityIdentifier("by \(who)") }
            if !title.isEmpty { Text(title).font(whole ? .title2.bold() : .title3.bold()).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle()).onTapGesture { if !whole { lead(at, w) } }.accessibilityAddTraits(whole ? .isHeader : .isButton).accessibilityIdentifier("card \(title)") }
            if !words.isEmpty { Words(words, short: !whole).contentShape(Rectangle()).onTapGesture { if !whole { lead(at, w) } } }
            if shown.count == 1 { Tile(v: shown[0]).frame(maxWidth: .infinity).frame(height: 220).clipShape(RoundedRectangle(cornerRadius: 14)) }
            else if shown.count > 1 { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(shown) { Tile(v: $0).frame(width: 150, height: 150).clipShape(RoundedRectangle(cornerRadius: 12)) } } } }
            HStack(spacing: 10) { Pressed(w: w, p: obj(r["press"]), color: ink("muted")) }.padding(.leading, -8)
        }.padding(.horizontal, 16).padding(.top, 14).padding(.bottom, 4).overlay(alignment: .bottom) { ink("line").frame(height: 1) }
    }
}
/// a photo or a film, small: a film by its first picture. A press shows it as large as the phone
struct Tile: View {
    let v: Viewed
    var body: some View { Button { Way.shared.viewed = v } label: { ZStack { Picture(url: v.url, wide: 1000, film: v.film); if v.film { Icon("fas fa-play", 22).foregroundStyle(.white).frame(width: 56, height: 56).background(.black.opacity(0.5), in: Circle()) } } }.buttonStyle(.plain).accessibilityLabel(said("photos")).accessibilityIdentifier("shown") }
}
/// something that waits for the yes or the no of whoever reads it: what is asked, who asks, and what they said
private struct Question: View {
    let w: World?, r: Obj; @State private var adds: String?
    /// what they said: on this phone, where that is not sent yet, and otherwise as the site knows it
    private func said(_ here: Did?, _ had: String) -> Int { if let here { return here.takesBack ? 0 : here.entityOut }; return had == "yes" || had == "no" ? w?.k(had) ?? 0 : 0 }
    var body: some View {
        let x = obj(r["yesno"]), of = long(x["of"]), title = text(r["title"]), about = text(r["about"]), more = text(r["more"]), at = text(r["at"]), here = w?.did.last { d in d.type == w!.k("listed") && d.intentIn == of && (d.entityOut == w!.k("yes") || d.entityOut == w!.k("no")) }
        let now = said(here, text(x["said"])), had: String = here?.value ?? text(x["words"]), words: String = adds ?? had
        VStack(alignment: .leading, spacing: 7) {
            Button { lead(at, w) } label: { VStack(alignment: .leading, spacing: 3) { Text(title).font(.body.weight(.semibold)); if !about.isEmpty { Quiet(about) } }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(!at.isEmpty).accessibilityElement(children: .combine).accessibilityIdentifier("asks \(title)")
            if !more.isEmpty { Words(more).font(.subheadline).foregroundStyle(ink("muted")) }
            if let w {
                let say = { (what: Int, back: Bool, with: String) in Phone.shared.did(Did(app: w.k("yesorno"), type: w.k("listed"), entityIn: w.held.me, entityOut: what, intentIn: of, intentOut: long(x["under"]), value: with.trimmingCharacters(in: .whitespacesAndNewlines), takesBack: back)); adds = nil; keysAway() }
                YesNo(w: w, told: now, tag: title) { what, back in say(what, back, back ? "" : words) }.padding(.top, 3)
                // (why, in words of theirs, goes with what they said)
                if now != 0 { HStack(alignment: .bottom, spacing: 8) { Filled(kind: "text", value: Binding { words } set: { adds = $0 }, tag: "words \(title)", hint: Phone.shared.say("inyourwords")); if words.trimmingCharacters(in: .whitespacesAndNewlines) != had { Button { say(now, false, words) } label: { Icon("fas fa-paper-plane", 20).frame(width: 40, height: 46) }.foregroundStyle(ink("blue")).buttonStyle(.plain).accessibilityLabel(Phone.shared.say("send")).accessibilityIdentifier("say \(title)") } } }
            }
        }.padding(.horizontal, 16).padding(.vertical, 12)
    }
}
private struct Entry: View {
    let w: World?, r: Obj, puts: (String) -> Void
    var body: some View {
        let at = text(r["at"]), put = text(r["puts"]), fresh = yes(r["fresh"]), color = tone(text(r["tone"])), cover = text(r["cover"]), round = yes(r["round"]), about = text(r["about"]), more = text(r["more"]), when = text(r["when"]), value = text(r["value"]), title = text(r["title"])
        Button { if put.isEmpty { lead(at, w) } else { puts(put) } } label: { HStack(spacing: 12) {
            if !cover.isEmpty || round { Cover(cover: cover, name: title, 44, round: round) }
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline) { Text(title).fontWeight(fresh ? .bold : .semibold).foregroundStyle(ink(color == "muted" ? "muted" : "ink")).lineLimit(3); Spacer(minLength: 4); if !when.isEmpty { Quiet(when) } }
                if !about.isEmpty { Quiet(about).lineLimit(2) }; if !more.isEmpty { Text(more).font(.subheadline).lineLimit(3).foregroundStyle(ink(fresh ? "ink" : color == "red" && value.isEmpty ? "red" : "muted")) }
            }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading)
            if !value.isEmpty { Text(value).fontWeight(.semibold).foregroundStyle(ink(color)) }; if fresh { Circle().fill(ink("blue")).frame(width: 11, height: 11).accessibilityLabel(said("unread")) } else if !at.isEmpty && value.isEmpty { Icon("far fa-chevron-right", 13).foregroundStyle(ink("muted")) }
        }.padding(.horizontal, 16).padding(.vertical, 11).contentShape(Rectangle()) }.buttonStyle(.plain).allowsHitTesting(!at.isEmpty || !put.isEmpty).accessibilityElement(children: .combine).accessibilityIdentifier("row \(title)")
    }
}
/// a field of a form
private struct FieldView: View {
    let r: Obj; @Binding var v: Any?
    var body: some View {
        let id = text(r["asks"]), kind = text(r["kind"]), title = text(r["title"]), about = text(r["about"])
        if kind == "count" { let n = (v as? NSNumber)?.intValue; HStack(spacing: 12) { Cover(cover: text(r["cover"]), name: title, 44); VStack(alignment: .leading) { Text(title); if !about.isEmpty { Quiet(about) } }.frame(maxWidth: .infinity, alignment: .leading)
            Button { v = max(0, (n ?? 0) - 1) } label: { Icon("far fa-minus", 16).frame(width: 40, height: 44) }.accessibilityLabel("- \(title)").accessibilityIdentifier("less \(title)"); Text(n.map(String.init) ?? "–").bold().monospacedDigit().frame(minWidth: 24); Button { v = n.map { $0 + 1 } ?? max(1, long(r["most"])) } label: { Icon("far fa-plus", 16).frame(width: 40, height: 44) }.accessibilityLabel("+ \(title)").accessibilityIdentifier("more \(title)") }.buttonStyle(.plain).padding(.horizontal, 16).padding(.vertical, 8) }
        else if kind == "yes" { let on = yes(v); Button { v = !on } label: { HStack(alignment: .top, spacing: 12) { Icon(on ? "fas fa-square-check" : "far fa-square", 22).foregroundStyle(ink(on ? "blue" : "muted")); Text(title).multilineTextAlignment(.leading); Spacer(minLength: 0) }.contentShape(Rectangle()) }.buttonStyle(.plain).padding(.horizontal, 16).padding(.vertical, 9).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("fill \(id)") }
        else { VStack(alignment: .leading, spacing: 8) {
            VStack(alignment: .leading, spacing: 2) { Text(title).font(.body.bold()); if !about.isEmpty { Quiet(about) } }
            if kind == "one" || kind == "some" { let all = objs(r["choices"]), has = kind == "some" ? (v as? [String] ?? []) : [text(v)]
                Choices(options: all.indices.map { Option(id: $0 + 1, title: text(all[$0]["title"]), words: text(all[$0]["about"]), out: false, asks: false, need: false) }, one: kind == "one", g: Given(picked: all.indices.filter { has.contains(text(all[$0]["id"])) }.map { $0 + 1 })) { g in let ids = g.picked.map { text(all[$0 - 1]["id"]) }; v = kind == "some" ? ids as Any : ids.first ?? "" } }
            else if kind == "date" { HStack { if let day = Moment(text(v))?.date(in: .current) { DatePicker("", selection: Binding { day } set: { v = Moment($0, in: .current).day }, displayedComponents: .date).labelsHidden(); Spacer(); Button { v = "" } label: { Icon("far fa-xmark", 15).frame(width: 34, height: 34) }.accessibilityLabel(said("none")) } else { Button { v = Moment(Date(), in: .current).day } label: { Text(said("choose")).foregroundStyle(ink("muted")); Spacer(); Icon("far fa-calendar", 16) }.accessibilityIdentifier("fill \(id)") } }.foregroundStyle(ink("muted")).buttonStyle(.plain).modifier(Boxed()) }
            else { TextField(kind == "words" ? said("write") : "", text: Binding { text(v) } set: { v = $0 }, axis: kind == "words" ? .vertical : .horizontal).lineLimit(kind == "words" ? 2...8 : 1...1).keyboardType(kind == "number" ? .decimalPad : kind == "email" ? .emailAddress : kind == "phone" ? .phonePad : .default).textContentType(kind == "email" ? .emailAddress : kind == "phone" ? .telephoneNumber : id.hasSuffix("name") ? .name : nil).textInputAutocapitalization(kind == "email" ? .never : .sentences).autocorrectionDisabled(kind == "email").padding(12).background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) }.accessibilityIdentifier("fill \(id)") }
        }.padding(.horizontal, 16).padding(.vertical, 9) }
    }
}

// MARK: a conversation
/// done, or pending again: said on this phone at once
private struct Settled: View {
    let w: World, page: Obj
    var body: some View { let thread = long(page["thread"]), done = w.settled(thread) ?? yes(page["done"]); if thread > 0 { Button(said(done ? "markpending" : "markdone")) { Phone.shared.did(Did(app: w.k("messages"), type: w.k("mention"), entityIn: w.k("done"), intentIn: thread, takesBack: done)); if !done { Way.shared.back() } }.font(.subheadline).accessibilityIdentifier("settle") } }
}
/// What was said, the newest in front, with what was written here and is not sent yet; and under it the box, with what was begun for it
private struct Talked: View {
    let w: World?, page: Obj, rows: [Obj], does: (Obj) -> Void, go: (String) -> Void; @State private var typed = ""; @State private var begun = ""; @State private var older: [String] = []
    var body: some View {
        let write = obj(page["write"]), to = long(write["to"]), who = long(write["who"]), draft = text(write["text"]), leads = objs(page["leads"]), tabs = objs(page["tabs"]), about = text(page["about"]), note = there(page["why"]) ? text(page["why"]) : text(write["about"])
        let waits: [Did] = w.map { w in to > 0 ? w.unsent(to) : who > 0 ? w.did.filter { d in d.type == w.k("intent") && d.links.contains { $0.type == w.k("only") && $0.entityIn == who } } : [] } ?? []
        let all = together(older.flatMap { objs(Pages.shared.of($0)?["rows"]) } + rows), before = text((older.isEmpty ? page : Pages.shared.of(older[0]))?["before"])
        VStack(spacing: 0) {
            if !about.isEmpty || !leads.isEmpty { VStack(alignment: .leading, spacing: 4) { if !about.isEmpty { Text(about).font(.footnote) }; if !leads.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 16) { ForEach(leads.indices, id: \.self) { i in Button(text(leads[i]["title"])) { lead(text(leads[i]["at"]), w) }.font(.subheadline.weight(.semibold)).foregroundStyle(ink("blue")).accessibilityIdentifier("lead \(text(leads[i]["title"]))") } } } } }.padding(.horizontal, 16).padding(.vertical, 8).frame(maxWidth: .infinity, alignment: .leading).background(ink("soft")) }
            if !tabs.isEmpty { Tabs(tabs: tabs, go: go) }
            ScrollViewReader { end in ScrollView { VStack(spacing: 6) {
                if !before.isEmpty { Button(said("earlier")) { Task { if Pages.shared.of(before) == nil { await Pages.shared.read([before]) }; if Pages.shared.of(before) != nil { older.insert(before, at: 0) } } }.foregroundStyle(ink("blue")).padding(8) }
                ForEach(all) { x in if let says = x.r["says"] as? String { bubble(says, text(x.r["way"]), text(x.r["who"]), text(x.r["when"])) } else { LineView(w: w, r: x.r, given: .constant([:]), does: does, puts: { typed = $0 }) } }
                ForEach(waits) { bubble($0.value, "out", "", said("unsent")) }; Color.clear.frame(height: 1).id("end")
            }.padding(.vertical, 12) }.defaultScrollAnchor(.bottom).scrollDismissesKeyboard(.interactively).onChange(of: all.count + waits.count) { withAnimation { end.scrollTo("end", anchor: .bottom) } }.onGeometryChange(for: CGFloat.self) { $0.size.height } action: { _ in withAnimation { end.scrollTo("end", anchor: .bottom) } } }      // (the keyboard, or a line that says there is no signal, takes room from it)
            VStack(alignment: .leading, spacing: 6) {
                if !note.isEmpty { Text(note).font(.footnote).foregroundStyle(ink("muted")).padding(.horizontal, 8).accessibilityIdentifier("how") }
                if let w, to > 0 || who > 0 { let on = !blank(typed); HStack(alignment: .bottom, spacing: 10) { Filled(kind: "text", value: $typed, tag: "write"); Button { let t = typed.trimmingCharacters(in: .whitespacesAndNewlines); typed = ""; Phone.shared.did(Did(app: w.k("messages"), type: w.k("intent"), value: t, links: [to > 0 ? Link(0, w.k("reply"), intentOut: to) : Link(0, w.k("only"), entityIn: who)] + objs(write["names"]).map { $0["entity_in"] != nil ? Link(0, w.k("mention"), entityIn: long($0["entity_in"])) : Link(0, w.k("next"), intentOut: long($0["intent_out"])) })) } label: { Icon("fas fa-paper-plane", 20).frame(width: 40, height: 46) }.foregroundStyle(ink(on ? "blue" : "muted")).disabled(!on).accessibilityLabel(said("send")).accessibilityIdentifier("say") } }
            }.padding(8).background(ink("bg")).rule()
        }.onChange(of: draft, initial: true) { if typed.isEmpty || typed == begun { typed = draft }; begun = draft }      // (what somebody changed in it already stays)
    }
    @ViewBuilder private func bubble(_ says: String, _ way: String, _ who: String, _ when: String) -> some View {
        if way == "note" { Text([says, when].filter { !$0.isEmpty }.joined(separator: " · ")).font(.footnote).foregroundStyle(ink("muted")).multilineTextAlignment(.center).padding(.horizontal, 24).padding(.vertical, 6) }
        else { let own = way == "out"; VStack(alignment: own ? .trailing : .leading, spacing: 3) { if !who.isEmpty { Quiet(who).padding(.horizontal, 6) }
            Words(says, few: true, link: own ? .white : nil).textSelection(.enabled).padding(.horizontal, 14).padding(.vertical, 9).foregroundStyle(own ? .white : ink("ink")).background(ink(own ? "blue" : "soft"), in: RoundedRectangle(cornerRadius: 18)); Quiet(when).padding(.horizontal, 6) }.frame(maxWidth: .infinity, alignment: own ? .trailing : .leading).padding(own ? .leading : .trailing, 40).padding(.horizontal, 12) }
    }
}
