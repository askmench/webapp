// What a phone holds of Mench: a few intents and entities with the links between them, and all that is read out of them.
// What Mench is, in full: https://mench.com/about
//
// The rows are Mench's own, by their numbers, and what they mean is said by the numbers in `keys` (apps/3901682.phone.js of the
// site). The same is written in Kotlin for Android (Mench.kt): what is changed here is changed there.
import Foundation

typealias Obj = [String: Any]

/// JSON as Foundation reads it, asked for by what it should be
func long(_ v: Any?) -> Int { if let n = v as? NSNumber { return n.intValue }; if let s = v as? String { return Int(s) ?? 0 }; return 0 }
func longs(_ v: Any?) -> [Int] { (v as? [Any])?.map { long($0) } ?? [] }
func text(_ v: Any?) -> String { v as? String ?? "" }
func obj(_ v: Any?) -> Obj { v as? Obj ?? [:] }
func truth(_ v: Any?) -> Bool { (v as? NSNumber)?.boolValue == true }
func objs(_ v: Any?) -> [Obj] { (v as? [Any])?.map { obj($0) } ?? [] }

/// A link between two entities, two intents, or one of each. One made on this phone that is not on Mench yet has a number below 0
struct Link: Hashable {
    var id = 0, type = 0, entityIn = 0, entityOut = 0, intentIn = 0, intentOut = 0
    var value: String? = nil
    var time = ""
    init(_ id: Int, _ type: Int, entityIn: Int = 0, entityOut: Int = 0, intentIn: Int = 0, intentOut: Int = 0, value: String? = nil, time: String = "") {
        self.id = id; self.type = type; self.entityIn = entityIn; self.entityOut = entityOut; self.intentIn = intentIn; self.intentOut = intentOut; self.value = value; self.time = time
    }
    init(row: Any) {
        let l = (row as? [Any] ?? []) + Array(repeating: NSNull() as Any, count: 9)
        self.init(long(l[0]), long(l[1]), entityIn: long(l[2]), entityOut: long(l[3]), intentIn: long(l[4]), intentOut: long(l[5]), value: l[7] as? String, time: text(l[8]))
    }
}

/// An intent with the links that begin at it, and where it is a task, where it and each of its steps stand. `photos`: files of this phone that are still to be sent with it
struct Intent: Hashable, Identifiable {
    var id: Int, creator: Int, time: String, hashtag: String, body: String, links: [Link], photos: [String] = []
    init(id: Int, creator: Int, time: String, hashtag: String = "", body: String, links: [Link], photos: [String] = []) { self.id = id; self.creator = creator; self.time = time; self.hashtag = hashtag; self.body = body; self.links = links; self.photos = photos }
    init(_ o: Obj) { self.init(id: long(o["id"]), creator: long(o["creator"]), time: text(o["time"]), hashtag: text(o["hashtag"]), body: text(o["body"]), links: (o["links"] as? [Any] ?? []).map(Link.init(row:))) }
}

/// An entity with what it stands under. `next`: the day the next guest of a home leaves; `zone`: the clock a project goes by
struct Entity: Hashable, Identifiable {
    var id: Int, handle: String, name: String, cover: String, bio: String, links: [Link], next: String, zone: String
    init(_ o: Obj) { id = long(o["id"]); handle = text(o["handle"]); name = text(o["name"]); cover = text(o["cover"]); bio = text(o["bio"]); links = (o["links"] as? [Any] ?? []).map(Link.init(row:)); next = text(o["next"]); zone = text(o["zone"]) }
}

struct Talk: Hashable, Identifiable { var with: [Int], project: Bool, ids: [Int], unread: Bool; var id: [Int] { with.sorted() } }

/// Something done on this phone, as the interaction it will be on Mench. It is done here at once, and waits until the site has it.
/// `photos`: files of this phone that go with it; `sent`: those that are on Mench already; `trouble`: why the site did not take it
struct Did: Hashable, Identifiable {
    var key = 0, at = "", app = 0, type = 0, entityIn = 0, entityOut = 0, intentIn = 0, intentOut = 0, value = ""
    var links: [Link] = [], takesBack = false, with: [Int] = [], photos: [String] = [], sent: [Int] = [], trouble = ""
    var id: Int { key }
    private func rows(_ of: [Link]) -> [Obj] { of.map { l in var o: Obj = ["type": l.type, "entity_in": l.entityIn, "intent_out": l.intentOut]; if let v = l.value { o["value"] = v }; return o } }
    func toSend(mention: Int) -> Obj {
        ["at": at, "app": app, "type": type, "entity_in": entityIn, "entity_out": entityOut, "intent_in": intentIn, "intent_out": intentOut, "value": value, "replaces": takesBack ? 1 : 0, "with": with, "links": rows(links + sent.map { Link(0, mention, entityIn: $0) })]
    }
    func kept() -> Obj { toSend(mention: 0).merging(["key": key, "photos": photos, "sent": sent, "trouble": trouble, "links": rows(links)]) { $1 } }
    init(key: Int = 0, at: String = "", app: Int = 0, type: Int, entityIn: Int = 0, entityOut: Int = 0, intentIn: Int = 0, intentOut: Int = 0, value: String = "", links: [Link] = [], takesBack: Bool = false, with: [Int] = [], photos: [String] = []) {
        self.key = key; self.at = at; self.app = app; self.type = type; self.entityIn = entityIn; self.entityOut = entityOut; self.intentIn = intentIn; self.intentOut = intentOut; self.value = value; self.links = links; self.takesBack = takesBack; self.with = with; self.photos = photos
    }
    init(kept o: Obj) {
        self.init(key: long(o["key"]), at: text(o["at"]), app: long(o["app"]), type: long(o["type"]), entityIn: long(o["entity_in"]), entityOut: long(o["entity_out"]), intentIn: long(o["intent_in"]), intentOut: long(o["intent_out"]), value: text(o["value"]),
                  links: objs(o["links"]).map { Link(0, long($0["type"]), entityIn: long($0["entity_in"]), intentOut: long($0["intent_out"]), value: $0["value"] as? String) }, takesBack: long(o["replaces"]) != 0, with: longs(o["with"]), photos: (o["photos"] as? [Any] ?? []).map { text($0) })
        sent = longs(o["sent"]); trouble = text(o["trouble"])
    }
}

/// What the app goes by, as the site said it last: its menu, the numbers of what the code names, the lists something is picked from, and what this member may do with each task
struct Ahead: Hashable { let from: String, to: String, guests: Int, sleeps: Int; init(_ o: Obj) { from = text(o["in"]); to = text(o["out"]); guests = long(o["guests"]); sleeps = long(o["sleeps"]) } }
struct Held {
    let raw: Obj, me: Int, menu: [Int], site: Obj, lists: [Int: [Int]], may: [Int: Set<String>], talks: [Talk]
    /// the first intents of the forms of each app that has any, and of an app whose form picks no home, the projects what is filled in can be for, and whether it can be for none
    let forms: [Int: [Int]], goes: [Int: (spaces: [Int], open: Bool)]
    /// the project whose runners read what the member and somebody else write to each other
    let beside: [Int: Int]
    /// who comes next to the home of a task: how many, from which day to which, or how many the home sleeps where nobody is booked
    let ahead: [Int: Ahead]
    /// the apps that are pages made on the site (Pages.swift), those that are read ahead, each with a mark of how it stands, and the pages that stand beside what this phone draws of an app itself: { name, at, n: how many wait there }
    let pages: Set<Int>, holds: [String: String], also: [Int: [Obj]]
    /// what can be reported from a task that is about a home, each the number of an app: one with a form, or one whose page is opened on that home
    let reports: [Int]
    /// whom something can be asked about from where it stands: { name, cover, at }, or nothing where nobody answers this member
    let agent: Obj
    private let keys: [String: Int], numbers: Obj
    init(_ raw: Obj) {
        self.raw = raw; me = long(raw["me"]); menu = longs(raw["menu"]); site = obj(raw["site"]); keys = obj(raw["keys"]).mapValues { long($0) }; numbers = obj(raw["numbers"])
        lists = Dictionary(uniqueKeysWithValues: obj(raw["lists"]).map { (long($0.key), longs($0.value)) })
        may = Dictionary(uniqueKeysWithValues: obj(raw["may"]).map { (long($0.key), Set(text($0.value).split(separator: " ").map(String.init))) })
        forms = Dictionary(uniqueKeysWithValues: obj(raw["forms"]).map { (long($0.key), longs($0.value)) }); goes = Dictionary(uniqueKeysWithValues: obj(raw["goes"]).map { let o = obj($0.value); return (long($0.key), (spaces: longs(o["spaces"]), open: truth(o["open"]))) })
        also = Dictionary(uniqueKeysWithValues: obj(raw["also"]).map { (long($0.key), objs($0.value)) }); reports = longs(raw["reports"]); agent = obj(raw["agent"]); beside = Dictionary(uniqueKeysWithValues: obj(raw["beside"]).map { (long($0.key), long($0.value)) }); ahead = Dictionary(uniqueKeysWithValues: obj(raw["ahead"]).map { (long($0.key), Ahead(obj($0.value))) })
        pages = Set(longs(raw["pages"]))
        holds = Dictionary((raw["holds"] as? [Any] ?? []).compactMap { ($0 as? [Any]).flatMap { $0.count > 1 ? (text($0[0]), text($0[1])) : nil } }) { $1 }
        talks = objs(raw["talks"]).map { Talk(with: longs($0["with"]), project: text($0["kind"]) == "project", ids: longs($0["ids"]), unread: ($0["unread"] as? Bool) ?? false) }
    }
    func key(_ name: String) -> Int { let k = keys[name] ?? 0; return k > 0 ? k : -1 }
    func number(_ name: String, or: Int) -> Int { let n = long(numbers[name]); return n > 0 ? n : or }
}

/// A day, with an hour where one was said: "2026-12-31 16:00". Kept as it is written, since that is the order of days too
struct Moment: Hashable, Comparable {
    let day: String, hour: String?
    init(day: String, hour: String?) { self.day = day; self.hour = hour }
    init?(_ v: String?) {
        guard let v, let m = v.trimmingCharacters(in: .whitespaces).prefixMatch(of: #/(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}):(\d{2}))?/#) else { return nil }
        day = String(m.1); if let h = m.2, let min = m.3 { hour = (h.count == 1 ? "0" : "") + h + ":" + min } else { hour = nil }
    }
    /// what a clock shows at a moment in a zone
    init(_ at: Date, in zone: TimeZone) { let c = Moment.calendar(zone).dateComponents([.year, .month, .day, .hour, .minute], from: at); day = String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!); hour = String(format: "%02d:%02d", c.hour!, c.minute!) }
    static func calendar(_ zone: TimeZone) -> Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = zone; return c }
    static func < (a: Moment, b: Moment) -> Bool { a.day == b.day ? (a.hour ?? "99") < (b.hour ?? "99") : a.day < b.day }
    func passed(_ now: Moment) -> Bool { hour == nil ? day < now.day : self < now }
    /// as Mench has it: "2026-12-31 16:00"
    var written: String { hour.map { day + " " + $0 } ?? day }
    func date(in zone: TimeZone) -> Date? {
        let d = day.split(separator: "-").compactMap { Int($0) }, h = (hour ?? "00:00").split(separator: ":").compactMap { Int($0) }; guard d.count == 3, h.count == 2 else { return nil }
        return Moment.calendar(zone).date(from: DateComponents(year: d[0], month: d[1], day: d[2], hour: h[0], minute: h[1]))
    }
}

/// A task as it is shown. (`Task` is another thing in Swift: a todo is what it references on Mench)
struct Todo: Hashable, Identifiable {
    var id: Int, title: String, state: Int, start: Moment?, due: Moment?, home: Entity?, project: Entity?, people: [Entity], done: Int, all: Int, mine: Bool, free: Bool, closed: Bool, working: Bool
    var at: Moment? { start ?? due }
}
/// A step of a task: `within` the task it is checked off in; `group`: it stands over others, and is done once they are
struct Step: Hashable, Identifiable { var step: Int, depth: Int, within: Int, task: Bool, group: Bool; var id: String { "\(within):\(step)" } }
struct Option: Hashable, Identifiable { var id: Int, title: String, words: String, out: Bool, asks: Bool, need: Bool }
/// What a step asks: a photo, a choice, words. `least`: how many photos it needs
struct Ask: Hashable {
    var inputs: Set<String>, need: Bool, least: Int, options: [Option]
    var picks: Bool { inputs.contains("single") || inputs.contains("multi") }
    var writes: String? { ["number", "text", "date", "url"].first { inputs.contains($0) } }
}
enum Kind { case intro, words, pick, picks, counts, choice, several, number, text, date, url, file }
struct Field: Hashable, Identifiable { var id: Int, kind: Kind, title: String, words: String, need: Bool, under: [Int], list: Int, options: [Option], cover: String }
/// What was filled in at a field of a form, or at a step of a task
struct Given: Hashable {
    var text = "", picked: [Int] = [], counts: [Int: Int] = [:], details: [Int: String] = [:], photos: [String] = []
    var none: Bool { blank(text) && picked.isEmpty && !counts.values.contains { $0 > 0 } && photos.isEmpty }
}
struct Reminder: Hashable { var task: Int, at: Date, title: String, start: Bool, hour: String, home: String }
func blank(_ s: String?) -> Bool { (s ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }

/// All of it as it stands on this phone: what Mench said last, and over it what was done here since and is not sent yet
final class World {
    let held: Held, entities: [Int: Entity], did: [Did], intents: [Int: Intent], may: [Int: Set<String>], talks: [Talk]
    /// what answers each intent, the oldest first
    let answers: [Int: [Intent]]
    private let works: Int
    func k(_ name: String) -> Int { held.key(name) }

    init(held: Held, base: [Int: Intent], entities: [Int: Entity], did: [Did] = []) {
        self.held = held; self.entities = entities; self.did = did; let k = held.key; works = k("given"); let works = works
        var all = base, can = held.may, said = held.talks
        let answer = { (e: Int) in e == k("yes") || e == k("no") }
        func stands(_ task: Int, _ step: Int, _ state: Int, _ d: Did) {
            all[task]?.links.removeAll { $0.type == k("listed") && $0.intentIn == step && (!answer($0.entityOut) || ($0.entityOut == k("no") && state != k("cancelled"))) }
            all[task]?.links.append(Link(-d.key, k("listed"), entityIn: held.me, entityOut: state, intentIn: step, intentOut: task, time: d.at))
        }
        // (a yes, or a no: a no sets the step aside, and a yes, or the no taken back, has it open again)
        func says(_ task: Int, _ step: Int, _ what: Int, _ d: Did) {
            guard all[task] != nil else { return }; all[task]!.links.removeAll { $0.type == k("listed") && $0.intentIn == step && answer($0.entityOut) }; let now = all[task]!.links.last { $0.type == k("listed") && $0.intentIn == step }?.entityOut
            if !d.takesBack { all[task]!.links.append(Link(-d.key, k("listed"), entityIn: held.me, entityOut: what, intentIn: step, intentOut: task, time: d.at)) }
            let to = what == k("no") && !d.takesBack ? k("cancelled") : now == k("cancelled") ? k("pending") : 0; if to != 0 && to != now { stands(task, step, to, d) }
        }
        for d in did {
            if d.type == k("listed") { if answer(d.entityOut) { says(d.intentOut, d.intentIn, d.entityOut, d) } else { stands(d.intentOut, d.intentIn, d.entityOut, d) } }
            else if d.type == works, all[d.intentIn] != nil {
                all[d.intentIn]!.links.removeAll { $0.type == works && $0.entityIn == held.me }
                if !d.takesBack { all[d.intentIn]!.links.append(Link(-d.key, works, entityIn: held.me, intentIn: d.intentIn, time: d.at)) }
                can[d.intentIn] = d.takesBack ? ["take"] : ["mine", "state", "due"]
            } else if d.type == k("mention"), all[d.intentIn] != nil {
                all[d.intentIn]!.links.removeAll { $0.type == d.type && $0.entityIn == d.entityIn }
                all[d.intentIn]!.links.append(Link(-d.key, d.type, entityIn: d.entityIn, intentIn: d.intentIn, value: d.value))
            } else if d.type == k("seen") {
                for i in said.indices where Set(said[i].with) == Set(d.with) { said[i].unread = false }
            } else if d.type == k("intent") {
                all[-d.key] = Intent(id: -d.key, creator: held.me, time: d.at, body: d.value, links: d.links + d.sent.map { Link(0, k("mention"), entityIn: $0) }, photos: d.photos)
                // (a new task stands among the member's own where it was given to them. Nothing is done with it before Mench has it)
                if d.app == k("tasks") && !d.links.contains(where: { $0.type == k("reply") }) { can[-d.key] = d.links.contains { $0.type == works && $0.entityIn == held.me } ? ["mine"] : [] }
                let to = d.links.filter { $0.type == k("only") && $0.entityIn != held.me }.map(\.entityIn)
                if !to.isEmpty {
                    if let i = said.firstIndex(where: { Set($0.with) == Set(to) }) { said[i].ids.append(-d.key); said[i].unread = false }
                    else { said.append(Talk(with: to, project: to.contains { id in entities[id]?.links.contains { $0.entityIn == k("projects") } == true }, ids: [-d.key], unread: false)) }
                }
                // a step that was answered is checked off by it
                if let task = d.links.first(where: { $0.type == k("reply") })?.intentOut, let step = d.links.first(where: { $0.type == k("next") })?.intentOut { stands(task, step, k("finished"), d) }
            }
        }
        intents = all; may = can; talks = said
        var to: [Int: [Intent]] = [:]; for p in all.values { for l in p.links where l.type == k("reply") { to[l.intentOut, default: []].append(p) } }
        answers = to.mapValues { $0.sorted { World.before($0.id, $1.id) } }
    }
    // those of this phone that are still to be sent come after all others
    private static func before(_ a: Int, _ b: Int) -> Bool { a < 0 && b < 0 ? a > b : a < 0 ? false : b < 0 ? true : a < b }

    /// whether an entity stands under one of the lists the code names: images, videos, listings, projects, people
    func of(_ id: Int, _ list: String) -> Bool { entities[id]?.links.contains { $0.entityIn == k(list) } == true }
    func home(_ id: Int) -> Bool { of(id, "listings") || held.lists[k("homes")]?.contains(id) == true }
    func name(_ id: Int) -> String { entities[id]?.name ?? "" }

    // MARK: the words of an intent
    private static let ref = #/(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])(\d+)(?![A-Za-z0-9])/#, wire = #/\s*[+\-!?:;.,|=_~^*]?([@#])(\d+)(?![A-Za-z0-9])/#
    /// Its lines as they are read: without those that begin with a reference (they wire it, and are shown as what they say), and with names in place of numbers. `leads`: each name leads to the page of what it names, by an address of the site
    func lines(_ p: Intent, leads: Bool = false) -> [String] {
        p.body.components(separatedBy: "\n").filter { line in
            guard let m = line.prefixMatch(of: World.wire), let id = Int(m.2) else { return true }
            return !(id > 999 || p.links.contains { $0.entityIn == id || $0.intentOut == id })
        }.map { line in
            line.replacing(World.ref) { m -> String in
                let id = Int(m.4) ?? 0, u = m.3 == "@" ? entities[id] : nil, i = m.3 == "#" && id != p.id ? intents[id] : nil, at = u.map { "@" + $0.handle } ?? i?.hashtag ?? ""; guard let said = u?.name ?? i.map(title) else { return String(m.0) }
                return String(m.1) + (leads && at.count > 1 ? "[" + said.replacingOccurrences(of: "[", with: "(").replacingOccurrences(of: "]", with: ")") + "](/" + at + ")" : said)
            }.replacingOccurrences(of: "\u{200b}", with: "")
        }
    }
    private func tidy(_ lines: [String]) -> String { lines.joined(separator: "\n").replacing(#/\n{3,}/#, with: "\n\n").trimmingCharacters(in: .whitespacesAndNewlines) }
    func title(_ p: Intent) -> String { plain(lines(p).first { !blank($0) } ?? "") }
    func words(_ p: Intent) -> String { tidy(Array(lines(p, leads: true).drop { blank($0) }.dropFirst())) }
    func text(_ p: Intent) -> String { tidy(lines(p, leads: true)) }
    /// the photos and videos it shows
    func files(_ p: Intent) -> [Entity] { var met = Set<Int>(); return p.links.filter { $0.type == k("mention") && (of($0.entityIn, "image") || of($0.entityIn, "video")) && met.insert($0.entityIn).inserted }.compactMap { entities[$0.entityIn] } }
    private func marks(_ p: Intent, _ name: String) -> Bool { p.links.contains { $0.type == k("mention") && $0.entityIn == k(name) } }
    private func said(_ p: Intent, _ name: String) -> String? { p.links.last { $0.type == k("mention") && $0.entityIn == k(name) }?.value }
    private func kids(_ p: Intent) -> [Intent] { p.links.filter { $0.type == k("next") && $0.intentOut != 0 }.compactMap { intents[$0.intentOut] } }

    // MARK: tasks
    private func yesno(_ l: Link) -> Bool { l.entityOut == k("yes") || l.entityOut == k("no") }
    /// whether a task asks for a yes or a no of each of its steps
    func asks(_ task: Int) -> Bool { intents[task].map { marks($0, "yesorno") } == true }
    /// what was said to one of them: the number of the yes, or of the no, and 0 where nothing was
    func told(_ s: Step) -> Int { intents[s.task ? s.step : s.within]?.links.last { $0.type == k("listed") && $0.intentIn == s.step && yesno($0) }?.entityOut ?? 0 }
    /// whether one of them is somebody's to answer: one that stands over no other. A yes or a no can be changed for as long as nobody began with it
    func open(_ s: Step, among all: [Step]) -> Bool { guard let i = all.firstIndex(of: s) else { return false }; return (i + 1 >= all.count || all[i + 1].depth <= s.depth) && (state(s, among: all) == k("pending") || told(s) == k("no")) }
    func waits(_ s: Step, among all: [Step]) -> Bool { told(s) == 0 && open(s, among: all) }
    /// what was pressed here on an intent and is not sent yet: a like, or that it is kept. nil where nothing was
    func pressed(_ of: Int, _ what: String) -> Bool? { did.last { $0.type == k(what) && max($0.intentIn, $0.intentOut) == of }.map { !$0.takesBack } }
    func closed(_ state: Int) -> Bool { state == k("finished") || state == k("cancelled") }
    private func isTask(_ p: Intent) -> Bool { marks(p, "todo") && !marks(p, "perstart") }
    private func asksToPick(_ p: Intent) -> Bool { marks(p, "single") || marks(p, "multi") }
    // the steps of the forms: what was answered at one of them is no step of the task it stands in
    private lazy var filled: Set<Int> = {
        var out = Set<Int>(); func go(_ p: Intent) { for c in kids(p) where out.insert(c.id).inserted { go(c) } }
        for root in held.forms.values.joined() { if let p = intents[root] { go(p) } }; return out
    }()

    func steps(_ task: Int) -> [Step] {
        var out: [Step] = [], path: Set<Int> = [task]
        func walk(_ within: Int, _ p: Intent, _ depth: Int, _ met: inout Set<Int>) {
            if asksToPick(p) || depth > 12 { return }
            for c in kids(p) {
                if (depth == 1 && filled.contains(c.id)) || !met.insert(c.id).inserted { continue }
                let own = isTask(c); out.append(Step(step: c.id, depth: depth, within: within, task: own, group: !own && !asksToPick(c) && !kids(c).isEmpty))
                if !own { walk(within, c, depth + 1, &met) } else if path.insert(c.id).inserted { var fresh: Set<Int> = [c.id]; walk(c.id, c, depth + 1, &fresh); path.remove(c.id) }
            }
        }
        if let p = intents[task] { var met: Set<Int> = [task]; walk(task, p, 1, &met) }; return out
    }
    private func stands(_ task: Int, _ step: Int) -> Int { intents[task]?.links.last { $0.type == k("listed") && $0.intentIn == step && !yesno($0) }?.entityOut ?? k("pending") }
    /// where a step stands: a task among them by itself, one that stands over others once all of them are done
    func state(_ s: Step, among all: [Step]) -> Int {
        if s.task { return stands(s.step, s.step) }; if !s.group { return stands(s.within, s.step) }
        guard let i = all.firstIndex(of: s) else { return k("pending") }
        let under = all[(i + 1)...].prefix { $0.depth > s.depth }.filter { $0.within == s.within && !$0.group }
        return !under.isEmpty && under.allSatisfy { closed(state($0, among: all)) } ? k("finished") : k("pending")
    }
    /// how many of its steps are done, and how many there are
    func progress(_ task: Int) -> (done: Int, all: Int) { let all = steps(task), own = all.filter { $0.within == task }; return (own.filter { closed(state($0, among: all)) }.count, own.count) }

    func ask(_ step: Int) -> Ask? {
        guard let p = intents[step] else { return nil }
        let inputs = Set(["file", "single", "multi", "text", "number", "date", "url"].filter { marks(p, $0) }); if inputs.isEmpty { return nil }
        let least = Int((said(p, "minfiles") ?? "").trimmingCharacters(in: .whitespaces)) ?? 0, need = marks(p, "required")
        return Ask(inputs: inputs, need: need, least: inputs.contains("file") ? max(least, need ? 1 : 0) : 0, options: asksToPick(p) ? kids(p).map(option) : [])
    }
    private func option(_ p: Intent) -> Option { Option(id: p.id, title: title(p), words: words(p), out: marks(p, "checkout"), asks: marks(p, "text"), need: marks(p, "text") && marks(p, "required")) }
    /// the last answer that was given at a step of a task
    func answer(_ task: Int, _ step: Int) -> Intent? { answers[task]?.last { $0.links.contains { $0.type == k("next") && $0.intentOut == step } } }
    /// a choice that was picked and still wants its words
    func lacks(_ a: Ask, _ g: Given) -> Option? { a.options.first { g.picked.contains($0.id) && $0.need && blank(g.details[$0.id]) } }
    func enough(_ a: Ask, _ g: Given) -> Bool { (!a.inputs.contains("file") || g.photos.count >= a.least) && (!a.picks || !a.need || !g.picked.isEmpty) && (a.writes == nil || !a.need || !blank(g.text)) && lacks(a, g) == nil }

    func task(_ id: Int) -> Todo? {
        guard let p = intents[id] else { return nil }
        let can = may[id] ?? [], state = stands(id, id), (done, all) = progress(id), names = p.links.filter { $0.entityIn != 0 && $0.intentOut == 0 }; var met = Set<Int>()
        return Todo(id: id, title: title(p), state: state, start: Moment(said(p, "start")), due: Moment(said(p, "due")), home: names.first { $0.type == k("mention") && home($0.entityIn) }.flatMap { entities[$0.entityIn] },
                    project: names.first { of($0.entityIn, "projects") }.flatMap { entities[$0.entityIn] }, people: names.filter { $0.type == works && !of($0.entityIn, "projects") && met.insert($0.entityIn).inserted }.compactMap { entities[$0.entityIn] },
                    done: done, all: all, mine: can.contains("mine"), free: can.contains("take") && !can.contains("mine"), closed: closed(state), working: state == k("working"))
    }
    /// every task this phone holds, by when it is; those without a day last
    lazy var tasks: [Todo] = may.keys.compactMap(task).sorted { a, b in if let x = a.at, let y = b.at { return x == y ? a.id < b.id : x < y }; return a.at != nil ? true : b.at != nil ? false : a.id < b.id }
    func late(_ t: Todo, _ now: Moment) -> Bool { !t.closed && (t.due ?? t.start)?.passed(now) == true }
    /// the member's own that come next, for the Home Screen
    func next(_ now: Moment) -> [Todo] {
        let own = tasks.filter { $0.mine && !$0.closed && $0.at != nil }, all = own.filter(\.working) + own.filter { !$0.working }; return all.filter { !late($0, now) } + all.filter { late($0, now) }
    }

    /// what the phone rings for by itself: before each of the member's own tasks begins, or is due where no beginning is said
    func reminders(_ now: Date, here: TimeZone) -> [Reminder] {
        let before = Double(held.number("before", or: 30) * 60)
        return Array(tasks.filter { $0.mine && !$0.closed && !$0.working }.compactMap { t -> Reminder? in
            let start = t.start?.hour != nil; guard let at = start ? t.start : t.due, let hour = at.hour else { return nil }
            guard let rings = at.date(in: t.project.flatMap { TimeZone(identifier: $0.zone) } ?? here)?.addingTimeInterval(-before), rings > now else { return nil }
            return Reminder(task: t.id, at: rings, title: t.title, start: start, hour: hour, home: t.home?.name ?? "")
        }.sorted { $0.at < $1.at }.prefix(50))
    }

    // MARK: forms
    /// the fields of a form, in the order somebody meets them: the tree of intents it is, each once
    func form(_ root: Int) -> [Field] {
        var out: [Field] = [], met = Set<Int>()
        func walk(_ p: Intent, _ depth: Int, _ under: [Int]) {
            if !met.insert(p.id).inserted { return }
            let need = marks(p, "required"), many = marks(p, "multi"), named = p.links.filter { $0.type == k("mention") }.map(\.entityIn)
            let list = depth > 0 && ["text", "single", "multi", "number"].contains { marks(p, $0) } ? named.first { held.lists[$0] != nil || $0 == k("homes") } ?? 0 : 0
            let options = depth > 0 && list == 0 && asksToPick(p) ? kids(p).filter { !met.contains($0.id) } : [], cover = p.links.first { $0.type == works }.flatMap { entities[$0.entityIn]?.cover } ?? ""
            if !options.isEmpty {
                out.append(Field(id: p.id, kind: many ? .several : .choice, title: title(p), words: words(p), need: need, under: under, list: 0, options: options.map(option), cover: cover))
                met.formUnion(options.map(\.id)); for o in options { for c in kids(o) { walk(c, depth + 2, under) } }; return
            }
            let kind: Kind = depth == 0 ? .intro : list != 0 ? (marks(p, "number") ? .counts : many ? .picks : .pick) : marks(p, "number") ? .number : marks(p, "text") ? .text : marks(p, "date") ? .date : marks(p, "url") ? .url : marks(p, "file") ? .file : .words
            out.append(Field(id: p.id, kind: kind, title: title(p), words: words(p), need: need, under: under, list: list, options: [], cover: cover))
            for c in kids(p) { walk(c, depth + 1, kind == .words || kind == .counts ? under + [p.id] : under) }
        }
        if let p = intents[root] { walk(p, 0, []) }; return out
    }
    /// the first field that still has to be filled in
    func lacks(_ form: [Field], _ given: [Int: Given]) -> Field? {
        form.first { f in
            let none = given[f.id]?.none ?? true, inside = form.filter { $0.under.contains(f.id) }; if !f.need || !none { return false }
            return f.kind == .words || (f.kind == .counts && !inside.isEmpty) ? !inside.contains { given[$0.id]?.none == false } : true
        }
    }
    /// a filled in form, as the links of the intent it becomes: the first names the form, and `project` is the one it is for, where it picks no home that says so
    func links(_ form: [Field], _ given: [Int: Given], project: Int = 0) -> [Link] {
        (form.first.map { [Link(0, k("next"), intentOut: $0.id)] } ?? []) + (project > 0 ? [Link(0, k("mention"), entityIn: project)] : []) + form.flatMap { f -> [Link] in
            guard let g = given[f.id] else { return [] }; let next = k("next"), mention = k("mention")
            switch f.kind {
            case .pick, .picks: return g.picked.map { Link(0, mention, entityIn: $0) }
            case .counts: return g.counts.filter { $0.value > 0 }.sorted { $0.key < $1.key }.map { Link(0, mention, entityIn: $0.key, value: String($0.value)) }
            case .choice, .several: return g.picked.map { Link(0, next, intentOut: $0) }
            case .number, .text, .date, .url: return blank(g.text) ? [] : [Link(0, next, intentOut: f.id, value: g.text.trimmingCharacters(in: .whitespacesAndNewlines))]
            default: return []
            }
        }
    }
    /// what can be picked at a field
    func choices(_ f: Field) -> [Entity] { (held.lists[f.list] ?? []).compactMap { entities[$0] } }

    // MARK: a new task
    lazy var projects: [Entity] = (held.lists[k("projects")] ?? []).compactMap { entities[$0] }
    /// who is in a project besides the member, by name
    func mates(_ project: Int) -> [Entity] { (held.lists[project] ?? []).filter { $0 != held.me }.compactMap { entities[$0] }.sorted { $0.name.lowercased() < $1.name.lowercased() } }
    /// a new task, as the links of the intent it becomes: where it stands, for which home, by when, and who has it
    func asks(project: Int, home: Int, who: Int, at: Moment?) -> [Link] {
        [project, home].filter { $0 > 0 }.map { Link(0, k("mention"), entityIn: $0) } + (at.map { [Link(0, k("mention"), entityIn: k("due"), value: $0.written)] } ?? []) + (who > 0 ? [Link(0, works, entityIn: who)] : [])
    }

    // MARK: what guests write
    /// what was written here as an answer to a conversation and is not sent yet
    func unsent(_ thread: Int) -> [Did] { did.filter { d in d.type == k("intent") && d.links.contains { $0.type == k("reply") && $0.intentOut == thread } } }
    /// whether it was said here that a conversation is done, or pending again: nil where nothing was
    func settled(_ thread: Int) -> Bool? { did.last { $0.type == k("mention") && $0.entityIn == k("done") && $0.intentIn == thread }.map { !$0.takesBack } }

    // MARK: messages
    func messages(_ t: Talk) -> [Intent] { t.ids.compactMap { intents[$0] }.sorted { World.before($0.id, $1.id) } }
    func called(_ t: Talk) -> String { t.with.map(name).filter { !$0.isEmpty }.joined(separator: ", ") }
    /// whom somebody can write to: everybody this phone holds, by name
    lazy var folk: [Entity] = entities.values.filter { $0.id != held.me && (of($0.id, "people") || of($0.id, "projects")) }.sorted { $0.name.lowercased() < $1.name.lowercased() }
}

// MARK: a tree that is gone through
/// One intent of a tree, as the site tells it (apps/44172.onphone.js): what lies behind it (a photo, or a film), what it asks, and where it leads. `quiet`: it says nothing that a press on it has not said already; `web`: only the site can do it yet
struct Stop { let tag: String, id: Int, title: String, text: String, shows: [(url: String, film: Bool)], next: [String], pick: String, options: [Option], tags: [String], asks: [String], need: Bool, web: Bool, quiet: Bool }
/// What somebody answered there. `done`: they went through it before
struct Reply: Hashable { var picks: [String] = [], values: [String: String] = [:], photos: [String] = [], sent = false, done = false }
/// A tree, and the way through it, by the rules of the site (apps/44328.page.js): a choice leads to what was picked, what else there is waits its turn, and each intent is met once
struct Tree {
    struct At: Hashable { var tag: String, waits: [String], passed = false }
    let root: String, id: Int, stops: [String: Stop], before: [String: Reply]
    init(_ walk: Obj) {
        root = text(walk["root"]); id = long(walk["id"]); let words = { (v: Any?) in (v as? [Any] ?? []).map { text($0) } }; var all: [String: Stop] = [:]
        for (tag, v) in obj(walk["steps"]) { let o = obj(v), rows = (o["options"] as? [Any] ?? []).map { $0 as? [Any] ?? [] }, at = { (l: [Any], i: Int) in i < l.count ? text(l[i]) : "" }
            all[tag] = Stop(tag: tag, id: long(o["id"]), title: text(o["title"]), text: text(o["text"]), shows: (o["shows"] as? [Any] ?? []).map { $0 as? [Any] ?? [] }.map { (url: at($0, 0), film: $0.count > 1 && long($0[1]) == 1) }, next: words(o["next"]), pick: text(o["pick"]),
                            options: rows.enumerated().map { Option(id: $0.offset + 1, title: at($0.element, 1), words: at($0.element, 2), out: false, asks: false, need: false) }, tags: rows.map { at($0, 0) }, asks: words(o["asks"]), need: truth(o["need"]), web: truth(o["web"]), quiet: truth(o["quiet"])) }
        stops = all
        // (what the site knows of an earlier walk)
        before = obj(walk["done"]).reduce(into: [:]) { out, x in let o = obj(x.value), one = text(o["value"]), had = obj(o["values"]).mapValues { text($0) }; out[x.key] = Reply(picks: words(o["picks"]), values: had.isEmpty && !one.isEmpty ? [all[x.key]?.asks.first { $0 != "file" } ?? "text": one] : had, sent: !text(o["file"]).isEmpty, done: true) }
    }
    var begin: [At] { [At(tag: root, waits: [])] }
    /// the way one step further: what is passed without a word on it stands in it too. nil where it is at its end
    func after(_ path: [At], _ told: [String: Reply]) -> [At]? {
        var way = path; while true {
            let at = way.last!; guard let p = stops[at.tag] else { return nil }; var met = Set(way.map(\.tag)); let kids = p.options.isEmpty ? p.next : p.next.filter { told[at.tag]?.picks.contains($0) == true }
            let line = (kids + at.waits).filter { stops[$0] != nil && met.insert($0).inserted }; guard let to = line.first else { return nil }
            let picked = way.contains { told[$0.tag]?.picks.contains(to) == true }; way.append(At(tag: to, waits: Array(line.dropFirst()), passed: picked && stops[to]!.quiet)); if !way.last!.passed { return way }
        }
    }
    /// what has to be given before the way goes on from here: "pick", "file" or "answer", "web" where only the site can, and "" where nothing has to
    func lacks(_ tag: String, _ told: [String: Reply]) -> String {
        guard let p = stops[tag] else { return "" }; if p.web { return "web" }; let r = told[tag] ?? Reply(), parts = (p.options.isEmpty ? [] : [("pick", !r.picks.isEmpty)]) + p.asks.map { ($0, $0 == "file" ? !r.photos.isEmpty || r.sent : !blank(r.values[$0])) }
        guard let open = parts.first(where: { !$0.1 })?.0 else { return "" }; let must = p.need || (p.pick == "single" && open == "pick") || (parts.count > 1 && parts.contains { $0.1 }); return !must ? "" : open == "pick" || open == "file" ? open : "answer"
    }
    /// how many steps are still to come, as far as the answers say
    func left(_ path: [At], _ told: [String: Reply]) -> Int { var way = path, n = 0; while n < 400, let on = after(way, told) { way = on; n += 1 }; return n }
    /// where somebody goes on: the first step they have not gone through, or the beginning where there is none
    func reach(_ told: [String: Reply]) -> [At] { var way = begin; while told[way.last!.tag]?.done == true { guard let on = after(way, told) else { return begin }; way = on }; return way }
    /// a step that was gone through, as the links it is on Mench
    func links(_ tag: String, _ r: Reply, _ k: (String) -> Int) -> [Link] {
        guard let p = stops[tag] else { return [] }
        return p.tags.filter { r.picks.contains($0) }.compactMap { stops[$0].map { Link(0, k("next"), intentOut: $0.id) } } + p.asks.filter { $0 != "file" && !blank(r.values[$0]) }.map { Link(0, k("mention"), entityIn: k($0), value: r.values[$0]!.trimmingCharacters(in: .whitespacesAndNewlines)) }
    }
}

// MARK: the pages of the site
/// an address with the day it is on this phone in it, where it asks for that
func today(_ at: String) -> String { at.replacingOccurrences(of: "{today}", with: Moment(Date(), in: .current).day) }
/// what somebody filled in on a page, as the site takes it: a name with a dot is one inside the other, so "values.name" is { values: { name } }
func filled(_ with: Obj, _ given: [String: Any]) -> Obj {
    var out = with; for (name, v) in given { guard let at = name.firstIndex(of: ".") else { out[name] = v; continue }; let a = String(name[..<at]); var inside = obj(out[a]); inside[String(name[name.index(after: at)...])] = v; out[a] = inside }; return out
}
/// An address of the site that stands in somebody's words, as the page of this app that shows the same: an entity, or an intent. "" where there is none
func inside(_ to: String) -> String { let p = to.trimmingCharacters(in: ["/"]); return p.wholeMatch(of: #/@[A-Za-z0-9_]+/#) != nil ? "5736774?entity=" + p.dropFirst() : p.wholeMatch(of: #/[A-Za-z0-9]{1,55}/#) != nil ? "5736771?intent=" + p : "" }
/// an address of a page with what was filled in on the one before it
func carried(_ at: String, _ given: [String: Any]) -> String {
    var safe = CharacterSet.alphanumerics; safe.insert(charactersIn: "-._*"); let put = { (s: String) in s.addingPercentEncoding(withAllowedCharacters: safe) ?? "" }
    return given.sorted { $0.key < $1.key }.reduce(at) { s, x in s + (s.contains("?") ? "&" : "?") + put(x.key) + "=" + put("\(x.value)") }
}
