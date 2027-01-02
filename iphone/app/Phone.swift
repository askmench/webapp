// The app as it stands: what this phone holds, what waits to be sent, and when the site was reached. What Mench is, in full: https://mench.com/about
import Observation
import SwiftUI

@MainActor @Observable final class Phone {
    static let shared = Phone()
    private(set) var world: World?
    /// what somebody did and the site did not take
    private(set) var refused: [Did] = []
    /// what keeps this phone from ringing before a task, where something does (Reminders.look)
    var mute = ""
    private(set) var words: [String: String] = [:]
    private(set) var look = Look()
    private(set) var signed = false
    private(set) var signal = true
    /// when the site was reached last
    private(set) var at = Date.distantPast
    @ObservationIgnored let store: Store
    @ObservationIgnored let site: Site
    @ObservationIgnored private var last = Date.distantPast
    @ObservationIgnored private var running: Task<Bool, Never>?
    static let clock: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f }()

    /// the photos that were taken here, until they are on Mench
    static let photos: URL = { let u = URL.applicationSupportDirectory.appending(path: "photos"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true); return u }()
    private init() {
        try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        // (what is held here is a copy: it goes into no backup of the phone)
        var folder = URL.applicationSupportDirectory, never = URLResourceValues(); never.isExcludedFromBackup = true; try? folder.setResourceValues(never)
        store = Store(folder.appending(path: "mench.db").path); site = Site(ProcessInfo.processInfo.environment["SITE"] ?? Bundle.main.object(forInfoDictionaryKey: "MenchSite") as? String ?? "https://mench.com")
        if ProcessInfo.processInfo.environment["ANEW"] != nil { store.clear(); site.forget() }      // (a walk begins with nothing of the one before: iphone/walk)
        bare(); dress(store.said("site"), store.said("words"))
        signed = site.signedIn; at = Double(store.said("at")).map(Date.init(timeIntervalSince1970:)) ?? .distantPast; last = store.did().last.flatMap { Phone.clock.date(from: $0.at) } ?? .distantPast      // (what it holds is read by `again`, once it is there for all who ask it for a word)
    }
    /// what the site is called and wears, its words, and what it has open for whoever has no account, for the page where somebody signs in
    func greet() async { guard !site.signedIn else { return }; do { let r = try await site.get("/api/phone/site"); if r["site"] != nil { let s = Store.json(r["site"] ?? [:]), w = Store.json(r["words"] ?? [:]); store.say("site", s); store.say("words", w); dress(s, w) }; signal = true } catch is Refused {} catch { signal = false } }
    /// what the app was made with, until the site has said it anew
    private func bare() { let own = { (name: String) in Bundle.main.url(forResource: name, withExtension: "json").flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? "" }; dress(own("site"), own("words")) }
    private func dress(_ site: String, _ words: String) { if !words.isEmpty { self.words = Store.read(words).compactMapValues { $0 as? String } }; if !site.isEmpty { look = Look(Store.read(site)) } }
    /// a word of the app, as Mench has it today, with what stands in its {}
    func say(_ key: String, _ v: Any...) -> String { var out = words[key] ?? key; for x in v { if let r = out.range(of: "{}") { out.replaceSubrange(r, with: "\(x)") } }; return out }

    /// the copy is too old to be shown: a right that was taken back could not have reached this phone
    var old: Bool { world.map { Date().timeIntervalSince(at) > Double($0.held.number("shows", or: 3)) * 86400 } == true }

    /// reads the copy again, with what was done here laid over it
    func again() {
        let app = store.said("app"); world = app.isEmpty ? nil : World(held: Held(Store.read(app)), base: store.intents(), entities: store.entities(), did: store.did().filter { $0.trouble.isEmpty }); refused = store.did().filter { !$0.trouble.isEmpty }; Reminders.set(world); Shown.next(world, old: old)
    }

    // MARK: what somebody does
    /// something was done: it holds here at once, and goes to Mench as soon as the site is reached
    func did(_ d: Did) {
        // (each has a moment of its own: by it Mench knows one that is sent twice)
        last = max(Date(), last.addingTimeInterval(0.001)); var x = d; x.at = Phone.clock.string(from: last); store.add(x); again(); Task { await sync() }
    }
    func dismiss(_ d: Did) { store.drop([d.key]); for p in d.photos { try? FileManager.default.removeItem(atPath: p) }; again() }
    /// once more, as it is meant now: what somebody else did meanwhile is known by then
    func retry(_ d: Did) { var x = d; x.trouble = ""; x.key = 0; store.drop([d.key]); did(x) }
    /// what waits here, those the site did not take among them
    func waiting() -> [Did] { store.did() }

    // MARK: the site
    /// Sends what waits, in the order it was done, and reads what changed. True where the site was reached and nothing waits any more
    @discardableResult func sync() async -> Bool {
        if let running { _ = await running.value }; if let running { return await running.value }
        let t = Task { await once() }; running = t; let done = await t.value; running = nil; if done { await Pages.shared.ahead() }; return done
    }
    private func once() async -> Bool {
        guard site.signedIn else { signed = false; return false }; var done = false
        do { done = try await send(); if done { done = try await read() }; signal = true } catch is Refused { signal = true } catch { signal = false }
        signed = site.signedIn; if !signed { leave() }; return done
    }
    private func send() async throws -> Bool {
        while true {
            let all = store.did().filter { $0.trouble.isEmpty }; guard let d = all.first else { return true }
            // the photos first: what they belong to names them by their numbers on Mench
            if let path = d.photos.first {
                guard FileManager.default.fileExists(atPath: path) else { arrived(d.key, path, 0, ""); continue }
                do { let r = try await site.send(URL(fileURLWithPath: path)); arrived(d.key, path, long(r["id"]), text(r["url"])) } catch let e as Refused { var x = d; x.trouble = e.message; store.put(x); again() }; continue
            }
            let mention = long(obj(Store.read(store.said("app"))["keys"])["mention"]), batch = Array(all.prefix { $0.photos.isEmpty }.prefix(100)), said = objs(try await site.post("/api/phone/write", ["did": batch.map { $0.toSend(mention: mention) }], app: d.app)["did"]); var gone: [Int] = [], wait = said.count < batch.count
            for (b, r) in zip(batch, said) { if r["ok"] as? Bool == true { gone.append(b.key) } else if r["again"] as? Bool == true { wait = true } else { var x = b; x.trouble = text(r["error"]).isEmpty ? say("retry") : text(r["error"]); store.put(x) } }
            await Pages.shared.after(batch.filter { gone.contains($0.key) }); store.drop(gone); if wait { return false }
        }
    }
    /// a photo is on Mench: what it belongs to names it by its number from now on
    func arrived(_ key: Int, _ path: String, _ id: Int, _ url: String) {
        guard var d = store.did().first(where: { $0.key == key }), let i = d.photos.firstIndex(of: path) else { return }
        d.photos.remove(at: i); if id > 0 { d.sent.append(id); if !url.isEmpty { Pictures.keep(url, path); store.photo(id, url, obj(Store.read(store.said("app"))["keys"])) } }; store.put(d); again(); try? FileManager.default.removeItem(atPath: path)
    }
    private func read() async throws -> Bool {
        var body: Obj = ["mark": store.said("mark"), "words": store.said("wordsof")]
        for _ in 0..<40 {
            let r = try await site.post("/api/phone/read", body)
            if r["ask"] as? Bool == true { body["has"] = store.has(); continue }
            at = Date(); store.say("at", String(at.timeIntervalSince1970))
            if r["same"] as? Bool != true { store.take(r); store.say("site", Store.json(r["site"] ?? [:])) } else if let w = r["words"] { store.say("words", Store.json(w)); store.say("wordsof", text(r["said"])) }
            if long(r["more"]) > 0 { body = ["has": store.has(), "words": store.said("wordsof")]; continue }
            dress(store.said("site"), store.said("words")); again(); return true
        }
        return false
    }
    /// while the app is open: the site is asked for its pulse, which costs nothing, and for what changed once it moved
    func listen() async {
        var pulse = ""; await sync()
        while !Task.isCancelled {
            try? await Task.sleep(for: .seconds(20)); guard site.signedIn, !Task.isCancelled else { continue }
            guard let now = try? await site.get("/api/pulse")["v"].map({ "\($0)" }) else { signal = false; continue }
            // (Mench moves all day long, and mostly elsewhere: what is new is read once a minute, and at each beat while a conversation is open)
            let way = Way.shared; var due = Date().timeIntervalSince(at) >= 60; if case .chat? = way.pages[way.app]?.last { due = true }
            if (now != pulse && due) || !signal || store.did().contains(where: { $0.trouble.isEmpty }) { pulse = now; await sync() }
        }
    }
    /// the app is put away: the phone sends the photos that are left by itself
    func away() { Uploads.one.take(store.did().filter { $0.trouble.isEmpty }.flatMap { d in d.photos.map { (key: d.key, path: $0) } }, site.photoAway()); Background.soon() }

    // MARK: who it is
    private func ask(_ path: String, _ body: Obj? = nil) async -> (Obj, String) { do { let r = try await body == nil ? site.get(path) : site.post(path, body!); return (r, r["ok"] as? Bool == false ? text(r["error"]) : "") } catch let e as Refused { return ([:], e.message) } catch { return ([:], say("nosignal")) } }
    func code(_ contact: String) async -> (ticket: String, no: String) { let (r, no) = await ask("/api/login/start", ["contact": contact, "by": contact.contains("@") ? "email" : "text"]); return (text(r["ticket"]), no) }
    /// "" once somebody is signed in, and otherwise why not. Whoever has no account says their name first, on a site that takes them in by themselves: `pass` is for that, and `called` what they may be called
    func enter(_ contact: String, _ code: String, _ ticket: String) async -> (no: String, pass: String, called: String) {
        let (r, no) = await ask("/api/login/verify", ["contact": contact, "code": code, "ticket": ticket]), new = r["fresh"] as? Bool == true
        return !no.isEmpty ? (no, "", "") : new && look.joins ? ("", text(r["ticket"]), text(r["suggest"])) : (await inside(!new), "", "")
    }
    func join(_ name: String, _ pass: String) async -> String { let (_, no) = await ask("/api/signup", ["ticket": pass, "name": name]); return no.isEmpty ? await inside(true) : no }
    private func inside(_ known: Bool) async -> String { guard known && site.signedIn else { return say("notyours") }; signed = true; await sync(); return "" }
    /// What stands about erasing whoever is signed in: what is said of it, and the word that asks for it or takes it back ("" for none). `press`: the one that was pressed. The site decides it (apps/7663199.erase.js)
    func erasing(_ press: String = "") async -> (says: String, press: String) {
        let own = world.flatMap { $0.entities[$0.held.me]?.handle } ?? "", at = "@" + own, day = { (o: Any?) in Moment(day: text(o), hour: "12:00").date(in: .current)?.formatted(date: .long, time: .omitted) ?? text(o) }
        if !press.isEmpty { let (_, no) = await ask("/api/mydata/erase", press == "eraseback" ? ["entity": own, "back": true] : ["entity": own, "confirm": own]); if !no.isEmpty { return (no, "") } }
        let (r, no) = await ask("/api/mydata/erase?entity=" + own); if !no.isEmpty { return (no, "") }
        if let given = r["asked"] as? Obj { return (say("eraseday", at, day(given["day"])), "eraseback") }; if let asked = r["waits"] as? Obj { return (say("erasewaits", day(asked["day"])), "eraseback") }
        let why = (r["why"] as? [Any] ?? []).map(text); if !why.isEmpty { return (([say("erasefirst")] + why).joined(separator: "\n"), "") }
        return (r["needsYes"] as? Bool == true ? say("erasesays", long(r["wait"]), at) : say("erasenow", at, day(r["day"])), "erase")
    }
    func signOut() { Task { _ = await ask("/api/logout", [:]); site.forget(); leave() } }
    /// nothing of Mench stays on this phone once nobody is signed in
    private func leave() { store.clear(); try? FileManager.default.removeItem(at: Phone.photos); try? FileManager.default.createDirectory(at: Phone.photos, withIntermediateDirectories: true); Pictures.clear(); Pages.shared.clear(); Way.shared.pages = [:]; Way.shared.app = 0; world = nil; at = .distantPast; signed = false; bare(); Reminders.set(nil); Shown.next(nil, old: false); Task { await greet() } }
}
