// The app begins here: who it is, the menu of its site, and the page in front. What Mench is, in full: https://mench.com/about
import SwiftUI
import UserNotifications

/// A page over the menu
enum Page: Hashable { case task(Int), form(String, Int), chat([Int]), newChat }
struct Shots: Identifiable { let id = UUID(); let most: Int, had: [String], done: ([String]) -> Void }
struct Viewed: Identifiable { let url: String; var id: String { url } }

/// Where somebody is: the app of the menu, and what was opened over it
@MainActor @Observable final class Way {
    static let shared = Way()
    var app = 0
    var pages: [Int: [Page]] = [:]
    var shots: Shots?
    var viewed: Viewed?
    var you = false
    /// an address that was pressed before the phone had read its copy
    var address = ""
    func open(_ p: Page) { pages[app, default: []].append(p) }
    func back() { _ = pages[app]?.popLast() }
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
            } else if phone.signed { VStack(spacing: 16) { ProgressView(); Text(said(phone.signal ? "getting" : "nosignal")).foregroundStyle(ink("muted")) } } else { SignIn() }
        }
        .foregroundStyle(ink("ink")).tint(ink("blue"))
        .task(id: phase == .active && phone.signed) { if phase == .active && phone.signed { await Reminders.look(); await phone.listen() } }
        .onChange(of: phone.world == nil) { way.follow(phone.world) }
        .fullScreenCover(item: $way.shots) { Camera(shots: $0) }
        .fullScreenCover(item: $way.viewed) { v in ZStack { Color.black.ignoresSafeArea(); Picture(url: v.url, wide: 2400, fit: true) }.onTapGesture { way.viewed = nil }.accessibilityAddTraits(.isButton) }
    }
}
private struct Frame: View {
    let w: World; @State private var way = Way.shared
    // (the parts that are made for phones, by the number of the app on Mench)
    private var menu: [Int] { let made = ["tasks", "operations", "messages"].map(w.k); return w.held.menu.filter(made.contains) }
    var body: some View {
        TabView(selection: $way.app) { ForEach(menu, id: \.self) { id in
            NavigationStack(path: Binding { way.pages[id] ?? [] } set: { if $0 != way.pages[id] ?? [] { way.pages[id] = $0 } }) {
                Group { if id == w.k("tasks") { Tasks(w: w) } else if id == w.k("operations") { Operations(w: w) } else { Messages(w: w) } }.safeAreaInset(edge: .bottom, spacing: 0) { Waits(w: w, floats: true) }
                    .background(ink("bg")).navigationTitle(w.name(id)).toolbar { ToolbarItem(placement: .topBarTrailing) { Button { way.you = true } label: { Cover(w.entities[w.held.me], 32, round: true) }.accessibilityLabel(said("you")).accessibilityIdentifier("you") } }
                    .navigationDestination(for: Page.self) { p in Group { switch p { case .task(let id): TaskPage(w: w, id: id).modifier(Typed()); case .form(let app, let root): FormPage(w: w, app: app, root: root).modifier(Typed()); case .chat(let with): ChatPage(w: w, with: with); case .newChat: NewChat(w: w) } }.background(ink("bg")).toolbar(.hidden, for: .tabBar).navigationBarTitleDisplayMode(.inline) }
            }
            .tabItem { Label { Text(w.name(id)) } icon: { Image(uiImage: Icons.image(w.entities[id]?.cover ?? "")) } }.badge(id == w.k("messages") ? w.talks.filter(\.unread).count : 0).tag(id)
        } }
        .tint(ink("ink")).onAppear { if !menu.contains(way.app) { way.app = menu.first ?? 0 }; way.follow(w); Reminders.ask() }
        .sheet(isPresented: $way.you) { You(w: w) }
    }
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
    var body: some View { let n = w.did.count; VStack(spacing: 0) {
        if let d = phone.refused.last { Button { Way.shared.you = true } label: { Text(said("notsent", d.trouble)).font(.subheadline).multilineTextAlignment(.leading).modifier(Over(floats: floats, on: "red")) }.buttonStyle(.plain).accessibilityIdentifier("refused") }
        if !phone.signal || (n > 0 && long) { Text([phone.signal ? nil : said("offline", Say.ago(phone.at)), n > 0 ? said("waiting", n) : nil].compactMap { $0 }.joined(separator: ". ")).font(.subheadline).modifier(Over(floats: floats)).accessibilityIdentifier("waits") }
    }.task(id: n > 0) { long = false; if n > 0 { try? await Task.sleep(for: .seconds(8)); long = !Task.isCancelled } } }
}

// MARK: who it is
private struct SignIn: View {
    private var phone: Phone { Phone.shared }; @State private var contact = ""; @State private var code = ""; @State private var ticket = ""; @State private var no = ""; @State private var busy = false; @FocusState private var typing: Bool
    private func next() { guard !busy, !blank(ticket.isEmpty ? contact : code) else { return }; busy = true; no = ""; Task { if ticket.isEmpty { (ticket, no) = await phone.code(contact.trimmingCharacters(in: .whitespaces)) } else { no = await phone.enter(contact.trimmingCharacters(in: .whitespaces), code, ticket) }; busy = false; typing = true } }
    var body: some View {
        ScrollView { VStack(spacing: 14) {
            // (the picture the site wears on Mench. One that wears an icon or an emoji there shows what the app itself wears)
            ZStack { if phone.look.logo.hasPrefix("http") || phone.look.logo.hasPrefix("/") { Picture(url: phone.look.logo, wide: 400) } else { Image("Logo").resizable() } }.frame(width: 84, height: 84).clipShape(RoundedRectangle(cornerRadius: 18)).accessibilityHidden(true)
            Text(phone.look.name).font(.largeTitle.bold()).multilineTextAlignment(.center).padding(.bottom, 14)
            if ticket.isEmpty { TextField(said("address"), text: $contact).keyboardType(.emailAddress).textContentType(.username).textInputAutocapitalization(.never).autocorrectionDisabled().submitLabel(.go).onSubmit(next).modifier(Boxed()).focused($typing).accessibilityIdentifier("contact") }
            else { TextField(said("code"), text: $code).keyboardType(.numberPad).textContentType(.oneTimeCode).modifier(Boxed()).focused($typing).accessibilityIdentifier("code") }
            if !no.isEmpty { Text(no).foregroundStyle(ink("red")).frame(maxWidth: .infinity, alignment: .leading).accessibilityIdentifier("no") }
            Button(said(ticket.isEmpty ? "sendcode" : "signin"), action: next).buttonStyle(Big()).disabled(busy).accessibilityIdentifier("go")
            if !ticket.isEmpty { Button(said("another")) { ticket = ""; code = ""; no = "" }.padding(.top, 6) }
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
        let me = w.entities[w.held.me], waits = phone.waiting()
        NavigationStack { ScrollView { VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) { Cover(me, 60, round: true); VStack(alignment: .leading) { Text(me?.name ?? "").font(.title2.bold()); Quiet("@" + (me?.handle ?? "")) } }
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
        let task = d.links.first { $0.type == w.k("reply") }?.intentOut ?? (d.type == w.k("listed") ? d.intentOut : d.intentIn), t = w.intents[task].map(w.title) ?? ""; return !t.isEmpty ? t : !w.name(d.app).isEmpty ? w.name(d.app) : d.value
    }
}
