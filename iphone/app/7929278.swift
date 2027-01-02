// App 7929278 on mench.com: Operations, on a phone: what somebody reports of a home, each a form that is a tree of intents on Mench. What Mench is, in full: https://mench.com/about
import SwiftUI

struct Operations: View {
    let w: World; @Environment(\.openURL) private var open
    var body: some View { ScrollView { VStack(spacing: 0) {
        ForEach(["fix", "supplies", "expenses"].map(w.k), id: \.self) { app in let roots = w.held.forms[app] ?? [], u = w.entities[app]; ForEach(roots, id: \.self) { root in row(u, roots.count > 1 ? w.intents[root].map(w.title) ?? "" : u?.name ?? "", u?.bio ?? "") { Way.shared.open(.form(app, root, 0)) } } }
        // (what the site has no page of for a phone opens on the site itself)
        ForEach(["inventory", "payroll"], id: \.self) { app in if let u = w.entities[w.k(app)] { let made = w.held.pages.contains(u.id); row(u, u.name, made ? u.bio : said("website")) { if made { Way.shared.open(.site(String(u.id))) } else { open(URL(string: Phone.shared.site.address + "/" + u.handle.lowercased())!) } } } }
    }.padding(.vertical, 6) }.refreshable { await Phone.shared.sync() } }
    private func row(_ u: Entity?, _ name: String, _ about: String, _ press: @escaping () -> Void) -> some View {
        Button(action: press) { HStack(spacing: 14) { Cover(u, 52); VStack(alignment: .leading, spacing: 2) { Text(name).font(.title3.weight(.semibold)); if !about.isEmpty { Quiet(about).multilineTextAlignment(.leading) } }.frame(maxWidth: .infinity, alignment: .leading); Icon("far fa-chevron-right", 14).foregroundStyle(ink("muted")) }.padding(.horizontal, 16).padding(.vertical, 12).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("app \(name)")
    }
}

/// A form that is a tree of intents. `task`: the one it was opened from, whose home it is about unless another is chosen; what is sent answers it
struct FormPage: View {
    let w: World, app: Int, root: Int; var task = 0; @State private var given: [Int: Given] = [:]; @State private var lacks: Field?; @State private var pick: Field?; @State private var project: Entity?; @State private var choose = false; @State private var began = false
    private func set(_ f: Field, _ g: Given) { given[f.id] = g; if lacks?.id == f.id { lacks = nil } }
    var body: some View {
        // (where it picks no home, it is for one of their projects, or for none where that is allowed)
        let form = w.form(root), goes = w.held.goes[app], projects = (goes?.spaces ?? []).compactMap { w.entities[$0] }, open = goes?.open == true
        VStack(spacing: 0) {
            Waits(w: w)
            ScrollView { VStack(alignment: .leading, spacing: 20) { ForEach(form.filter { $0.kind != .intro || !$0.words.isEmpty }) { f in row(f, given[f.id] ?? Given()) }
                if projects.count > 1 || (open && !projects.isEmpty) { VStack(alignment: .leading, spacing: 8) { Text(said("project")).font(.title3.bold()); Picked(u: project, none: said("none")) { choose = true }.accessibilityIdentifier("project") } } }.padding(16) }.scrollDismissesKeyboard(.interactively)
            VStack(alignment: .leading, spacing: 8) {
                if let lacks { Text(said("needed", lacks.title)).foregroundStyle(ink("red")).accessibilityIdentifier("no") }
                Button(said("send")) { lacks = w.lacks(form, given); if lacks == nil { Phone.shared.did(Did(app: app, type: w.k("intent"), links: w.links(form, given, project: project?.id ?? 0) + (task > 0 ? [Link(0, w.k("reply"), intentOut: task)] : []), photos: form.flatMap { given[$0.id]?.photos ?? [] })); Way.shared.back() } }.buttonStyle(Big()).accessibilityIdentifier("send")
            }.padding(12).background(ink("bg")).rule()
        }.navigationTitle(w.name(app)).onAppear { if !began { began = true; project = projects.first; if let home = w.task(task)?.home, let f = form.first(where: { $0.kind == .pick && w.choices($0).contains(home) }) { given[f.id] = Given(picked: [home.id]) } } }
            .sheet(isPresented: $choose) { PickOne(title: said("project"), all: projects, none: open ? said("none") : "") { project = $0; choose = false } }.sheet(item: $pick) { f in PickOne(title: f.title, all: w.choices(f)) { u in set(f, Given(picked: u.map { [$0.id] } ?? [])); pick = nil } }
    }
    @ViewBuilder private func row(_ f: Field, _ g: Given) -> some View {
        if f.kind == .number && !f.under.isEmpty { count(f.cover, f.title, Int(g.text) ?? 0) { set(f, Given(text: $0 == 0 ? "" : String($0))) } }
        else { VStack(alignment: .leading, spacing: 8) {
            VStack(alignment: .leading, spacing: 2) { if !f.title.isEmpty { Text(f.title).font(.title3.bold()) }; if !f.words.isEmpty { Words(f.words).font(.subheadline).foregroundStyle(ink("muted")) } }
            switch f.kind {
            case .pick: Picked(u: g.picked.first.flatMap { w.entities[$0] }, none: said("choose")) { pick = f }.accessibilityIdentifier("pick")
            case .picks: Choices(options: w.choices(f).map { Option(id: $0.id, title: $0.name, words: "", out: false, asks: false, need: false) }, one: false, g: g) { set(f, $0) }
            case .counts: ForEach(w.choices(f)) { u in count(u.cover, u.name, g.counts[u.id] ?? 0) { n in var x = g; x.counts[u.id] = n; set(f, x) } }
            case .choice, .several: Choices(options: f.options, one: f.kind == .choice, g: g) { set(f, $0) }
            case .number, .text, .date, .url: Filled(kind: f.kind == .number ? "number" : f.kind == .url ? "url" : f.kind == .date ? "date" : "text", value: Binding { given[f.id]?.text ?? "" } set: { set(f, Given(text: $0)) }, tag: "fill \(f.title)", hint: f.kind == .date ? "2026-12-31" : "")
            case .file: Taken(photos: g.photos, least: f.need ? 1 : 0, tag: "photo \(f.title)") { set(f, Given(photos: $0)) }
            default: EmptyView()
            }
        } }
    }
    private func count(_ cover: String, _ name: String, _ n: Int, _ set: @escaping (Int) -> Void) -> some View {
        HStack(spacing: 12) { Cover(cover: cover, name: name, 48); Text(name).frame(maxWidth: .infinity, alignment: .leading)
            Button { set(max(0, n - 1)) } label: { Icon("far fa-minus", 16).frame(width: 40, height: 44) }.disabled(n == 0).opacity(n == 0 ? 0.25 : 1).accessibilityLabel("- \(name)").accessibilityIdentifier("less \(name)"); Text("\(n)").font(.body.weight(n > 0 ? .bold : .regular)).monospacedDigit().frame(minWidth: 22); Button { set(n + 1) } label: { Icon("far fa-plus", 16).frame(width: 40, height: 44) }.accessibilityLabel("+ \(name)").accessibilityIdentifier("more \(name)") }.buttonStyle(.plain)
    }
}
/// what was picked, and the way to pick another
struct Picked: View {
    let u: Entity?, none: String; var round = false; let press: () -> Void
    var body: some View { Button(action: press) { HStack(spacing: 12) { if let u { Cover(u, 34, round: round); VStack(alignment: .leading) { Text(u.name); if !u.bio.isEmpty { Quiet(u.bio) } } } else { Text(none).foregroundStyle(ink("muted")) }; Spacer(minLength: 0); Icon("far fa-chevron-down", 14).foregroundStyle(ink("muted")) }.frame(minHeight: 30).modifier(Boxed()).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine) }
}
/// one of a list, found by what is typed: its name or where it is. `none`: what it is called to take none of them
struct PickOne: View {
    let title: String, all: [Entity]; var none = "", round = false; let take: (Entity?) -> Void; @State private var find = ""
    var body: some View {
        let want = find.lowercased().split(separator: " ")
        NavigationStack { List { if !none.isEmpty && want.isEmpty { Button { take(nil) } label: { Text(none).foregroundStyle(ink("muted")).frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 6).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityIdentifier("one none").listRowBackground(ink("bg")) }
            ForEach(all.filter { u in want.allSatisfy { (u.name + " " + u.bio).lowercased().contains($0) } }) { u in Button { take(u) } label: { HStack(spacing: 12) { Cover(u, 42, round: round); VStack(alignment: .leading) { Text(u.name); if !u.bio.isEmpty { Quiet(u.bio) } }; Spacer(minLength: 0) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("one \(u.name)").listRowBackground(ink("bg")) } }.listStyle(.plain).searchable(text: $find, placement: .navigationBarDrawer(displayMode: .always), prompt: said("find")).navigationTitle(title).navigationBarTitleDisplayMode(.inline) }.foregroundStyle(ink("ink")).presentationDetents([.large])
    }
}
