// The app begins here: who it is, the menu of its site, and the page in front. What Mench is, in full: https://mench.com/about
import SwiftUI
import UserNotifications

/// A page over the menu
/// (a form: its app, its first intent, and the task it was opened from, where it was)
enum Page: Hashable { case task(Int), form(Int, Int, Int), chat([Int]), newChat, newTask, site(String), app(Int) }
struct Shots: Identifiable { let id = UUID(); let most: Int, had: [String], done: ([String]) -> Void }
struct Viewed: Identifiable { let url: String; var film = false; var id: String { url } }

/// Where somebody is: the app of the menu, and what was opened over it
@MainActor @Observable final class Way {
    static let shared = Way()
    var app = 0
    var pages: [Int: [Page]] = [:]
    var shots: Shots?
    var viewed: Viewed?
    var you = false
    /// whoever looks around without an account signs in over it
    var enter = false
    /// an address that was pressed before the phone had read its copy
    var address = ""
    /// (the keyboard is put away first: it would come back with the page that is gone back to)
    func open(_ p: Page) { keysAway(); pages[app, default: []].append(p) }
    func back() { _ = pages[app]?.popLast() }
    /// the page behind the one in front
    var under: Page? { pages[app]?.dropLast().last }
    /// what stands for the apps of the menu that the bar at the bottom has no room for
    static let more = -2
    /// an address of the site that was pressed somewhere on this phone: a task, a conversation, an app of the menu
    func follow(_ w: World?) {
        guard let w, !address.isEmpty else { return }; let at = address; address = ""; if at.hasPrefix("task:") { app = w.k("tasks"); pages[app] = [.task(Int(at.dropFirst(5)) ?? 0)]; return }
        let p = at.split(separator: "/").map { String($0).removingPercentEncoding ?? "" }; guard let name = p.first, let first = w.held.menu.first(where: { w.entities[$0]?.handle.lowercased() == name.lowercased() }) else { return }
        app = first; pages[app] = []; guard p.count > 1 else { return }; let what = p[1].lowercased()
        if first == w.k("tasks"), let t = w.may.keys.first(where: { w.intents[$0]?.hashtag.lowercased() == what }) { open(.task(t)) }
        else if first == w.k("messages") { let with = what.split(separator: "+").compactMap { h in w.entities.values.first { $0.handle.lowercased() == h.replacingOccurrences(of: "@", with: "") }?.id }; if !with.isEmpty { open(.chat(with)) } }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool { UNUserNotificationCenter.current().delegate = self; Phone.shared.again(); Background.known(); return true }
    func application(_ a: UIApplication, handleEventsForBackgroundURLSession id: String, completionHandler: @escaping () -> Void) { Uploads.one.woke = completionHandler; _ = Uploads.one.session }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound, .list] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async { let t = r.notification.request.content.userInfo["task"] as? Int ?? 0; await MainActor.run { if t > 0 { Way.shared.address = "task:\(t)"; Way.shared.follow(Phone.shared.world) } } }
}

@main struct MenchApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        // (what was pressed is a link of the site, or a task on the Home Screen, which the widget names by its number: mench:task:3484801)
        WindowGroup { Whole().onOpenURL { u in go(u.scheme == "mench" ? String(u.absoluteString.dropFirst(6)) : u.path) }.onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { a in go(a.webpageURL?.path ?? "") } }
            .onChange(of: phase) { if phase == .background { Phone.shared.away() } }
    }
}
@MainActor private func go(_ address: String) { Way.shared.address = address; Way.shared.follow(Phone.shared.world) }
struct Whole: View {
    private var phone: Phone { Phone.shared }; @Environment(\.scenePhase) private var phase; @State private var way = Way.shared
    var body: some View {
        ZStack {
            ink("bg").ignoresSafeArea()
            if let w = phone.world {
                if phone.old { VStack(spacing: 20) { Text(said("tooold", w.held.number("shows", or: 3))).multilineTextAlignment(.center); Button(said("retry")) { Task { await phone.sync() } }.buttonStyle(Big()) }.padding(32) } else { Frame(w: w) }
            } else if phone.signed { VStack(spacing: 16) { ProgressView(); Text(said(phone.signal ? "getting" : "nosignal")).foregroundStyle(ink("muted")) } }
            else if !phone.look.open.isEmpty { Around(open: phone.look.open).task { await phone.greet() } }
            else {      // (what the site has open for whoever has no account lies over it)
                NavigationStack(path: Binding { way.pages[way.app] ?? [] } set: { way.pages[way.app] = $0 }) { SignIn().background(ink("bg")).toolbar(.hidden, for: .navigationBar).navigationDestination(for: Page.self) { p in Group { if case .site(let at) = p { SitePage(w: nil, first: at).modifier(Typed()) } }.background(ink("bg")).navigationBarTitleDisplayMode(.inline).modifier(Headed(page: p)) } }.task { await phone.greet() }
            }
        }
        .foregroundStyle(ink("ink")).tint(ink("blue"))
        .task(id: phase == .active && phone.signed) { if phase == .active && phone.signed { await Reminders.look(); await phone.listen() } }
        .onChange(of: phone.world == nil) { way.follow(phone.world) }
        .fullScreenCover(item: $way.shots) { Camera(shots: $0) }
        .fullScreenCover(item: $way.viewed) { Large(v: $0) }
        .onChange(of: phone.signed) { way.enter = false }
    }
}
/// a photo or a film, as large as the phone
private struct Large: View {
    let v: Viewed
    private func back() { Way.shared.viewed = nil }
    var body: some View {
        ZStack(alignment: .topLeading) {
            Color.black.ignoresSafeArea()
            if v.film { Film(url: v.url, front: true, heard: true).ignoresSafeArea() } else { Picture(url: v.url, wide: 2400, fit: true).frame(maxWidth: .infinity, maxHeight: .infinity).contentShape(Rectangle()).onTapGesture(perform: back) }
            Button(action: back) { Icon("far fa-xmark", 24).foregroundStyle(.white).frame(width: 48, height: 48).contentShape(Rectangle()) }.buttonStyle(.plain).padding(.leading, 6).accessibilityLabel(said("back")).accessibilityIdentifier("shown close")
        }
    }
}
/// what fills the screen has nothing of the phone over it but what can be pressed there, in white
private struct Filling: ViewModifier {
    let full: Bool, title: String
    func body(content: Content) -> some View {
        // (before iOS 26 what stands in the bar is white only where the bar has a ground of its own)
        if full, #available(iOS 26, *) { content.navigationTitle("").navigationBarTitleDisplayMode(.inline).toolbarBackground(.hidden, for: .navigationBar).toolbarColorScheme(.dark, for: .navigationBar, .tabBar) }
        else if full { content.navigationTitle("").navigationBarTitleDisplayMode(.inline).toolbarBackground(Color.black.opacity(0.01), for: .navigationBar).toolbarBackground(.visible, for: .navigationBar).toolbarColorScheme(.dark, for: .navigationBar, .tabBar) }
        else { content.navigationTitle(title) }
    }
}
/// a page that lies over another has a head with a ground of its own: what goes by under it is not read through it. (Where the menu stands at the foot the title is large, and such a ground would lie over it)
private struct Headed: ViewModifier {
    let page: Page
    @MainActor private var fills: Bool { if case .site(let at) = page { return full(at) }; return false }
    func body(content: Content) -> some View { content.toolbarBackground(fills ? Color.clear : ink("bg"), for: .navigationBar).toolbarBackground(fills ? .automatic : .visible, for: .navigationBar) }
}
/// The apps that need no account, for whoever has not signed in
private struct Around: View {
    let open: [(id: Int, name: String, cover: String)]; @State private var way = Way.shared
    var body: some View {
        TabView(selection: $way.app) { ForEach(open.prefix(5), id: \.id) { a in
            NavigationStack(path: Binding { way.pages[a.id] ?? [] } set: { if $0 != way.pages[a.id] ?? [] { way.pages[a.id] = $0 } }) {
                SitePage(w: nil, first: String(a.id), inside: true).background(ink("bg")).modifier(Filling(full: full(String(a.id)), title: a.name))
                    .toolbar { ToolbarItem(placement: .topBarTrailing) { Button(said("signin")) { way.enter = true }.fontWeight(.semibold).accessibilityIdentifier("enter") } }
                    .navigationDestination(for: Page.self) { p in Group { if case .site(let at) = p { SitePage(w: nil, first: at).modifier(Typed()) } }.background(ink("bg")).toolbar(.hidden, for: .tabBar).navigationBarTitleDisplayMode(.inline).modifier(Headed(page: p)) }
            }.tabItem { Label { Text(a.name) } icon: { Image(uiImage: Icons.image(a.cover)) } }.tag(a.id)
        } }.tint(full(String(way.app)) ? .white : ink("ink")).onAppear { if !open.contains(where: { $0.id == way.app }) { way.app = open[0].id } }
            .sheet(isPresented: $way.enter) { NavigationStack { SignIn().background(ink("bg")).toolbar { ToolbarItem(placement: .topBarLeading) { Button { way.enter = false } label: { Icon("far fa-xmark", 18) }.accessibilityLabel(said("back")).accessibilityIdentifier("close") } } }.foregroundStyle(ink("ink")).tint(ink("blue")) }
    }
}
private struct Frame: View {
    let w: World; @State private var way = Way.shared
    // (the parts that are made for phones, by the number of the app on Mench, and the apps the site makes pages of. What the bar has no room for stands behind its last place)
    private var made: [Int] { ["tasks", "operations", "messages"].map(w.k) }
    private var menu: [Int] { let made = self.made; return w.held.menu.filter { made.contains($0) || w.held.pages.contains($0) } }
    private var bar: [Int] { menu.count > 5 ? Array(menu.prefix(4)) + [Way.more] : menu }
    private func called(_ id: Int) -> String { id == Way.more ? said("more") : w.name(id) }
    @ViewBuilder private func part(_ id: Int) -> some View {
        if id == w.k("tasks") { Tasks(w: w) } else if id == w.k("operations") { Operations(w: w) } else if id == w.k("messages") { Messages(w: w) } else if id == Way.more { MoreApps(w: w, apps: Array(menu.dropFirst(4))) } else { SitePage(w: w, first: String(id), inside: true) }
    }
    @ViewBuilder private func page(_ p: Page) -> some View {
        switch p {
        case .task(let id): TaskPage(w: w, id: id).modifier(Typed())
        case .form(let app, let root, let task): FormPage(w: w, app: app, root: root, task: task).modifier(Typed())
        case .chat(let with): ChatPage(w: w, with: with)
        case .newChat: NewChat(w: w)
        case .newTask: NewTask(w: w).modifier(Typed())
        case .site(let at): SitePage(w: w, first: at).modifier(Typed())
        case .app(let id): part(id).navigationTitle(w.name(id))
        }
    }
    // (on a site that is there for many companies, whoever works for one sees whose app it is)
    @ToolbarContentBuilder private func head() -> some ToolbarContent {
        let look = Phone.shared.look
        if !look.company.isEmpty && !look.logo.isEmpty { ToolbarItem(placement: .topBarLeading) { Cover(cover: look.logo, name: look.name, 30).accessibilityIdentifier("company") } }
        ToolbarItem(placement: .topBarTrailing) { Button { way.you = true } label: { Cover(w.entities[w.held.me], 32, round: true) }.accessibilityLabel(said("you")).accessibilityIdentifier("you") }
    }
    private func fills(_ id: Int) -> Bool { id > 0 && !made.contains(id) && full(String(id)) }
    private func waits(_ id: Int) -> Int { let beside = (w.held.also[id] ?? []).reduce(0) { $0 + long($1["n"]) }; return id == w.k("messages") ? beside + w.talks.filter(\.unread).count : beside }
    private func within(_ id: Int) -> Binding<[Page]> { Binding { way.pages[id] ?? [] } set: { if $0 != way.pages[id] ?? [] { way.pages[id] = $0 } } }
    private func stack(_ id: Int) -> some View {
        NavigationStack(path: within(id)) {
            part(id).safeAreaInset(edge: .bottom, spacing: 0) { Waits(w: w, floats: true) }.background(ink("bg")).modifier(Filling(full: fills(id), title: called(id))).modifier(Typed()).toolbar { head() }
                .navigationDestination(for: Page.self) { p in Group { page(p) }.background(ink("bg")).toolbar(.hidden, for: .tabBar).navigationBarTitleDisplayMode(.inline).modifier(Headed(page: p)) }
        }
    }
    private func sign(_ id: Int) -> UIImage { Icons.image(id == Way.more ? "fas fa-ellipsis" : w.entities[id]?.cover ?? "") }
    var body: some View {
        TabView(selection: $way.app) { ForEach(bar, id: \.self) { id in stack(id).tabItem { Label { Text(called(id)) } icon: { Image(uiImage: sign(id)) } }.badge(waits(id)).tag(id) } }
            .tint(fills(way.app) ? .white : ink("ink")).onAppear { if !bar.contains(way.app) { way.app = bar.first ?? 0 }; way.follow(w); Reminders.ask() }
            .sheet(isPresented: $way.you) { You(w: w) }
    }
}
/// the apps of the menu that the bar has no room for
private struct MoreApps: View {
    let w: World, apps: [Int]
    var body: some View { ScrollView { VStack(spacing: 0) { ForEach(apps, id: \.self) { id in let u = w.entities[id], about = u?.bio ?? ""
        Button { Way.shared.open(.app(id)) } label: { HStack(spacing: 14) { Cover(u, 52); VStack(alignment: .leading, spacing: 2) { Text(u?.name ?? "").font(.title3.weight(.semibold)); if !about.isEmpty { Quiet(about).multilineTextAlignment(.leading).lineLimit(2) } }.frame(maxWidth: .infinity, alignment: .leading); Icon("far fa-chevron-right", 14).foregroundStyle(ink("muted")) }.padding(.horizontal, 16).padding(.vertical, 12).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityIdentifier("app \(u?.name ?? "")")
    } }.padding(.vertical, 6) } }
}
/// over the menu it lies by itself, and on a page it is a line of it
private struct Over: ViewModifier {
    let floats: Bool; var on = ""
    func body(content: Content) -> some View {
        if floats { content.foregroundStyle(on.isEmpty ? ink("bg") : .white).multilineTextAlignment(.center).padding(.horizontal, 18).padding(.vertical, 10).background(ink(on.isEmpty ? "ink" : on), in: RoundedRectangle(cornerRadius: 20)).padding(.horizontal, 16).padding(.bottom, 10) }
        else { content.foregroundStyle(on.isEmpty ? ink("ink") : .white).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.vertical, 8).background(ink(on.isEmpty ? "soft" : on), ignoresSafeAreaEdges: on.isEmpty ? .top : []) }
    }
}
/// what waits here, and since when there is no signal
struct Waits: View {
    let w: World; var floats = false; private var phone: Phone { Phone.shared }; @State private var long = false
    // (what goes out at once is not worth a line: one stands here where there is no signal, or where something has waited for a while)
    var body: some View { let n = w.did.filter { $0.type != w.k("opened") }.count; VStack(spacing: 0) {
        if let d = phone.refused.last { Button { Way.shared.you = true } label: { Text(said("notsent", d.trouble)).font(.subheadline).multilineTextAlignment(.leading).modifier(Over(floats: floats, on: "red")) }.buttonStyle(.plain).accessibilityIdentifier("refused") }
        if !phone.signal || (n > 0 && long) { Text([phone.signal ? nil : said("offline", Say.ago(phone.at)), n > 0 ? said("waiting", n) : nil].compactMap { $0 }.joined(separator: ". ")).font(.subheadline).modifier(Over(floats: floats)).accessibilityIdentifier("waits") }
    }.task(id: n > 0) { long = false; if n > 0 { try? await Task.sleep(for: .seconds(8)); long = !Task.isCancelled } } }
}

// MARK: who it is
private struct SignIn: View {
    private var phone: Phone { Phone.shared }; @State private var contact = ""; @State private var code = ""; @State private var ticket = ""; @State private var pass = ""; @State private var name = ""; @State private var no = ""; @State private var busy = false; @FocusState private var typing: Bool
    private func next() { guard !busy, !blank(!pass.isEmpty ? name : ticket.isEmpty ? contact : code) else { return }; busy = true; no = ""; let to = contact.trimmingCharacters(in: .whitespaces); Task {
        if !pass.isEmpty { no = await phone.join(name.trimmingCharacters(in: .whitespaces), pass) } else if ticket.isEmpty { (ticket, no) = await phone.code(to) } else { let r = await phone.enter(to, code, ticket); no = r.no; pass = r.pass; name = r.called }; busy = false; typing = true } }
    var body: some View {
        ScrollView { VStack(spacing: 14) {
            // (the picture the site wears on Mench. One that wears an icon or an emoji there shows what the app itself wears)
            ZStack { if phone.look.logo.hasPrefix("http") || phone.look.logo.hasPrefix("/") { Picture(url: phone.look.logo, wide: 400) } else { Image("Logo").resizable() } }.frame(width: 84, height: 84).clipShape(RoundedRectangle(cornerRadius: 18)).accessibilityHidden(true)
            Text(phone.look.name).font(.largeTitle.bold()).multilineTextAlignment(.center).padding(.bottom, 14)
            // (whoever is new says their name, and then has an account)
            if !pass.isEmpty { Text(said("confirmed", contact.trimmingCharacters(in: .whitespaces))).foregroundStyle(ink("muted")).frame(maxWidth: .infinity, alignment: .leading); TextField(said("yourname"), text: $name).textContentType(.name).textInputAutocapitalization(.words).submitLabel(.go).onSubmit(next).modifier(Boxed()).focused($typing).accessibilityIdentifier("name") }
            else if ticket.isEmpty { TextField(said("address"), text: $contact).keyboardType(.emailAddress).textContentType(.username).textInputAutocapitalization(.never).autocorrectionDisabled().submitLabel(.go).onSubmit(next).modifier(Boxed()).focused($typing).accessibilityIdentifier("contact") }
            else { TextField(said("code"), text: $code).keyboardType(.numberPad).textContentType(.oneTimeCode).modifier(Boxed()).focused($typing).accessibilityIdentifier("code") }
            if !no.isEmpty { Text(no).foregroundStyle(ink("red")).frame(maxWidth: .infinity, alignment: .leading).accessibilityIdentifier("no") }
            Button(said(ticket.isEmpty ? "sendcode" : "signin"), action: next).buttonStyle(Big()).disabled(busy).accessibilityIdentifier("go")
            if !ticket.isEmpty { Button(said("another")) { ticket = ""; code = ""; pass = ""; no = "" }.foregroundStyle(ink("blue")).padding(.top, 6) }
            // what the site has open for whoever has no account
            let doors = phone.look.doors; if ticket.isEmpty && !doors.isEmpty { VStack(alignment: .leading, spacing: 0) { Text(said("noaccount")).font(.body.bold()).padding(.bottom, 8); ForEach(doors.indices, id: \.self) { i in let d = doors[i]
                Button { Way.shared.enter = false; Way.shared.open(.site(text(d["at"]))) } label: { HStack(spacing: 10) { VStack(alignment: .leading, spacing: 2) { Text(text(d["title"])).fontWeight(.semibold); Quiet(text(d["about"])).lineLimit(3) }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading); Icon("far fa-chevron-right", 14).foregroundStyle(ink("muted")) }.padding(.vertical, 12).contentShape(Rectangle()) }.buttonStyle(.plain).overlay(alignment: .top) { if i > 0 { ink("line").frame(height: 1) } }.accessibilityElement(children: .combine).accessibilityIdentifier("door \(text(d["title"]))") } }.padding(.top, 26) }
            Policy()
        }.padding(24).padding(.top, 90) }.scrollBounceBehavior(.basedOnSize)
    }
}
/// where the privacy policy is read, before and after somebody has signed in
private struct Policy: View {
    @Environment(\.openURL) private var open
    var body: some View { let at = Phone.shared.look.policy; if !at.isEmpty { Button(said("privacy")) { open(URL(string: Phone.shared.site.address + "/" + at)!) }.font(.subheadline).foregroundStyle(ink("muted")).frame(maxWidth: .infinity).padding(.top, 10) } }
}
struct Boxed: ViewModifier { func body(content: Content) -> some View { content.padding(14).background { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) } } }

private struct You: View {
    let w: World; private var phone: Phone { Phone.shared }; @State private var sure = false; @State private var erase: (says: String, press: String)?; @Environment(\.openURL) private var open; @Environment(\.dismiss) private var close
    private func erasing(_ press: String = "") { Task { let now = await phone.erasing(press); if !press.isEmpty { try? await Task.sleep(for: .milliseconds(600)) }; erase = now } }      // (the window that was pressed closes before the next one opens)
    var body: some View {
        let me = w.entities[w.held.me], waits = phone.waiting().filter { $0.type != w.k("opened") }, look = phone.look
        NavigationStack { ScrollView { VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) { Cover(me, 60, round: true); VStack(alignment: .leading) { Text(me?.name ?? "").font(.title2.bold()); Quiet("@" + (me?.handle ?? "")) } }
            if !look.company.isEmpty { HStack(spacing: 12) { Cover(cover: look.logo, name: look.name, 40); Text(look.name).font(.body.weight(.semibold)) }.accessibilityElement(children: .combine).accessibilityIdentifier("whose") }
            if !waits.isEmpty { Text(said("waiting", waits.count)).font(.headline).padding(.top, 10); ForEach(waits) { d in VStack(alignment: .leading, spacing: 6) {
                Text(called(w, d)).font(.body.weight(.semibold)); Quiet(Say.ago(d.at)); if !d.trouble.isEmpty { Text(said("notsent", d.trouble)).foregroundStyle(ink("red")); HStack(spacing: 20) { Button(said("retry")) { phone.retry(d) }; Button(said("dismiss"), role: .destructive) { phone.dismiss(d) }.accessibilityIdentifier("dismiss") } } }.frame(maxWidth: .infinity, alignment: .leading).modifier(Boxed()) } }
            Button(said("website")) { open(URL(string: phone.site.address)!) }.buttonStyle(Big(main: false)).padding(.top, 10); Button(said("signout")) { sure = true }.buttonStyle(Big(main: false)).accessibilityIdentifier("signout"); Policy()
            if phone.words["erase"] != nil { Button(said("erase")) { erasing() }.font(.subheadline).foregroundStyle(ink("muted")).frame(maxWidth: .infinity).accessibilityIdentifier("erase") }
        }.frame(maxWidth: .infinity, alignment: .leading).padding(16) }.background(ink("bg")).navigationTitle(said("you")).navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .topBarLeading) { Button { close() } label: { Icon("far fa-xmark", 18) }.accessibilityLabel(said("back")).accessibilityIdentifier("close") } } }
        .alert(said("erase"), isPresented: Binding { erase != nil } set: { if !$0 { erase = nil } }, presenting: erase) { e in if !e.press.isEmpty { Button(said(e.press), role: e.press == "erase" ? .destructive : nil) { erasing(e.press) } }; Button(said(e.press == "erase" ? "cancel" : "back"), role: .cancel) {} } message: { Text($0.says) }
        .foregroundStyle(ink("ink")).confirmationDialog(said("signout"), isPresented: $sure, titleVisibility: .visible) { Button(said("signout"), role: .destructive) { close(); Way.shared.pages = [:]; phone.signOut() }; Button(said("cancel"), role: .cancel) {} } message: { if !waits.isEmpty { Text(said("leaving")) } }
    }
    /// what something that waits here is about
    private func called(_ w: World, _ d: Did) -> String {
        let task = d.links.first { $0.type == w.k("reply") }?.intentOut ?? (d.type == w.k("listed") ? d.intentOut : d.intentIn), t = w.intents[task].map(w.title) ?? "", first = d.value.components(separatedBy: "\n")[0]; return !t.isEmpty ? t : first.isEmpty ? w.name(d.app) : first
    }
}
