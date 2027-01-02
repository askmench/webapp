// App 3541686 on mench.com: Messages, on a phone: what is said between people, and in the group of a project. What Mench is, in full: https://mench.com/about
import SwiftUI

/// the chats of the team, and beside them what guests write, for whoever answers guests, and what is asked of AI models: pages of the site (Pages.swift)
struct Messages: View {
    let w: World; @State private var on: String?
    var body: some View {
        let own = String(w.k("messages")), also = w.held.also[w.k("messages")] ?? []
        // (where the app has no Tasks, guests are what it is there for, and it opens on them)
        let first = !w.held.menu.contains(w.k("tasks")) && also.first.map { text($0["at"]) } == own ? own : "", at = also.contains { text($0["at"]) == on ?? first } ? on ?? first : ""
        if also.isEmpty { Team(w: w) } else { VStack(spacing: 0) {
            TabRowOf { TabOf(name: said("team"), n: w.talks.filter(\.unread).count, on: at.isEmpty) { on = "" }.accessibilityIdentifier("team"); Beside(also: also, on: at) { on = $0 } }
            if at.isEmpty { Team(w: w) } else { SitePage(w: w, first: today(at), inside: true).id(at) }
        } }
    }
}
/// the pages of the site that stand beside what this phone draws of an app itself, each a tab
struct Beside: View {
    let also: [Obj], on: String, take: (String) -> Void
    var body: some View { ForEach(also.indices, id: \.self) { i in let a = also[i], at = text(a["at"]); TabOf(name: text(a["name"]), n: long(a["n"]), on: on == at) { take(at) }.accessibilityIdentifier("also \(text(a["name"]))") } }
}
private struct Team: View {
    let w: World
    var body: some View {
        let all = w.talks.compactMap { t in w.messages(t).last.map { (t, $0) } }.sorted { $0.1.time > $1.1.time }
        List {
            ForEach(all, id: \.0.id) { t, p in
                let who = p.creator == w.held.me ? said("you") + ": " : t.project || t.with.count > 1 ? (w.name(p.creator).split(separator: " ").first.map(String.init) ?? "") + ": " : "", says = w.text(p).components(separatedBy: "\n").prefix(4).map(plain).joined(separator: " ")
                Button { Way.shared.open(.chat(t.with)) } label: { HStack(spacing: 12) {
                    Cover(t.with.first.flatMap { w.entities[$0] }, 50, round: !t.project)
                    VStack(alignment: .leading, spacing: 2) { HStack { Text(w.called(t)).fontWeight(t.unread ? .bold : .semibold).lineLimit(1); Spacer(); Quiet(p.id < 0 ? said("unsent") : Say.ago(p.time)) }; Text(who + (says.isEmpty ? "📷" : says)).font(.subheadline).lineLimit(1).foregroundStyle(ink(t.unread ? "ink" : "muted")) }
                    if t.unread { Circle().fill(ink("blue")).frame(width: 11, height: 11).accessibilityLabel(said("unread")) }
                }.padding(.horizontal, 16).padding(.vertical, 11).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("talk \(w.called(t))").bare()
            }
            if all.isEmpty { Nothing(said("nothing")).bare() }
        }.listStyle(.plain).scrollContentBackground(.hidden).refreshable { await Phone.shared.sync() }.toolbar { ToolbarItem(placement: .topBarTrailing) { Button { Way.shared.open(.newChat) } label: { Icon("far fa-pen-to-square", 19) }.accessibilityLabel(said("newmessage")).accessibilityIdentifier("new") } }
    }
}

struct ChatPage: View {
    let w: World, with: [Int]
    var body: some View {
        let t = w.talks.first { Set($0.with) == Set(with) } ?? Talk(with: with, project: with.contains { w.of($0, "projects") }, ids: [], unread: false), all = Array(w.messages(t).suffix(300))
        VStack(spacing: 0) {
            Waits(w: w)
            ScrollViewReader { to in ScrollView { VStack(spacing: 6) { ForEach(all) { p in let own = p.creator == w.held.me, says = w.text(p)
                VStack(alignment: own ? .trailing : .leading, spacing: 3) {
                    if (t.project || t.with.count > 1) && !own { Quiet(w.name(p.creator)).padding(.leading, 6).padding(.top, 6) }
                    if !says.isEmpty { Words(says, few: true, link: own ? .white : nil).textSelection(.enabled).padding(.horizontal, 14).padding(.vertical, 9).foregroundStyle(own ? .white : ink("ink")).background(ink(own ? "blue" : "soft"), in: RoundedRectangle(cornerRadius: 18)) }
                    Showing(w: w, p: p).fixedSize(horizontal: true, vertical: false); Quiet(p.id < 0 ? said("unsent") : Say.ago(p.time)).padding(.horizontal, 6)
                }.frame(maxWidth: .infinity, alignment: own ? .trailing : .leading).padding(own ? .leading : .trailing, 48)
            }; Color.clear.frame(height: 1).id("end") }.padding(12) }.defaultScrollAnchor(.bottom).scrollDismissesKeyboard(.interactively)
                // (what was said last is in front, also once it is new, and over the keyboard)
                .onChange(of: all.last?.id) { withAnimation { to.scrollTo("end", anchor: .bottom) } }.onGeometryChange(for: CGFloat.self) { $0.size.height } action: { _ in withAnimation { to.scrollTo("end", anchor: .bottom) } } }
            // (who reads it is said before it is sent)
            VStack(spacing: 0) {
                if with.count == 1 && !t.project { let runs = w.held.beside[with[0]].map(w.name) ?? ""; HStack(spacing: 8) { Icon("fas fa-lock", 12); Text(runs.isEmpty ? said("readby", w.name(with[0])) : said("readbyruns", w.name(with[0]), runs)).font(.footnote) }.foregroundStyle(ink("muted")).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.top, 8).accessibilityElement(children: .combine).accessibilityIdentifier("readers") }
                Write { text, photos in Phone.shared.did(Did(app: w.k("messages"), type: w.k("intent"), value: text, links: ((t.project ? [] : [w.held.me]) + with).map { Link(0, w.k("only"), entityIn: $0) }, photos: photos)) }.padding(8)
            }.background(ink("bg")).rule()
        }.navigationTitle(w.called(t)).onChange(of: t.unread, initial: true) { if t.unread { Phone.shared.did(Did(app: w.k("messages"), type: w.k("seen"), entityIn: with[0], entityOut: w.held.me, with: with)) } }
    }
}
struct NewChat: View {
    let w: World
    var body: some View { List(w.folk) { u in Button { Way.shared.back(); Way.shared.open(.chat([u.id])) } label: { HStack(spacing: 12) { Cover(u, 44, round: w.of(u.id, "people")); Text(u.name); Spacer(minLength: 0) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityIdentifier("to \(u.name)").listRowBackground(ink("bg")) }.listStyle(.plain).navigationTitle(said("newmessage")) }
}
