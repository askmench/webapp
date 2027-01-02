// The copy of Mench on this phone. It can be thrown away and made again from Mench. What Mench is, in full: https://mench.com/about
import Foundation
import SQLite3

/// The three tables of what is active, as Mench itself has them; `did`, what was done here and is still to be sent, each as the interaction it will be; `said`, what the site said beside them; and `pages`, those it made of what Mench holds, as they were shown last (Pages.swift)
final class Store {
    private var db: OpaquePointer?
    private static let copied = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

    init(_ path: String) {
        guard sqlite3_open(path, &db) == SQLITE_OK else { db = nil; return }
        for sql in ["PRAGMA journal_mode = WAL",
                    "CREATE TABLE IF NOT EXISTS active_intents (id INTEGER PRIMARY KEY, version INTEGER, creator INTEGER, time TEXT, hashtag TEXT, body TEXT, stamp TEXT)",
                    "CREATE TABLE IF NOT EXISTS active_entities (id INTEGER PRIMARY KEY, version INTEGER, handle TEXT, name TEXT, cover TEXT, bio TEXT, next TEXT, zone TEXT, stamp TEXT)",
                    "CREATE TABLE IF NOT EXISTS active_links (kind TEXT, of INTEGER, place INTEGER, id INTEGER, type INTEGER, entity_in INTEGER, entity_out INTEGER, intent_in INTEGER, intent_out INTEGER, value TEXT, time TEXT, PRIMARY KEY (kind, of, place))",
                    "CREATE TABLE IF NOT EXISTS did (key INTEGER PRIMARY KEY AUTOINCREMENT, interaction TEXT NOT NULL)",
                    "CREATE TABLE IF NOT EXISTS said (name TEXT PRIMARY KEY, value TEXT)",
                    "CREATE TABLE IF NOT EXISTS pages (at TEXT PRIMARY KEY, how TEXT, time INTEGER, page TEXT)"] { run(sql) }
    }
    deinit { sqlite3_close(db) }

    @discardableResult private func run(_ sql: String, _ args: [Any] = []) -> [[Any]] {
        var s: OpaquePointer?; guard sqlite3_prepare_v2(db, sql, -1, &s, nil) == SQLITE_OK else { return [] }; defer { sqlite3_finalize(s) }
        for (i, v) in args.enumerated() { let at = Int32(i + 1); if let n = v as? Int { sqlite3_bind_int64(s, at, Int64(n)) } else if let t = v as? String { sqlite3_bind_text(s, at, t, -1, Store.copied) } else { sqlite3_bind_null(s, at) } }
        var out: [[Any]] = []
        while sqlite3_step(s) == SQLITE_ROW { out.append((0..<sqlite3_column_count(s)).map { i -> Any in switch sqlite3_column_type(s, i) { case SQLITE_INTEGER: return Int(sqlite3_column_int64(s, i)); case SQLITE_NULL: return NSNull(); default: return String(cString: sqlite3_column_text(s, i)) } }) }
        return out
    }
    private func change(_ work: () -> Void) { run("BEGIN"); work(); run("COMMIT") }

    private func links(_ kind: String) -> [Int: [Any]] {
        var out: [Int: [Any]] = [:]; for r in run("SELECT of, id, type, entity_in, entity_out, intent_in, intent_out, NULL, value, time FROM active_links WHERE kind = ? ORDER BY of, place", [kind]) { out[long(r[0]), default: []].append(Array(r.dropFirst())) }; return out
    }
    private func read(_ table: String, _ kind: String, _ fields: [String]) -> [Obj] {
        let l = links(kind); return run("SELECT id, \(fields.joined(separator: ", ")) FROM \(table)").map { r in var o: Obj = ["id": r[0], "links": l[long(r[0])] ?? []]; for (i, f) in fields.enumerated() { o[f] = r[i + 1] }; return o }
    }
    func intents() -> [Int: Intent] { Dictionary(uniqueKeysWithValues: read("active_intents", "intent", ["creator", "time", "hashtag", "body"]).map { (long($0["id"]), Intent($0)) }) }
    func entities() -> [Int: Entity] { Dictionary(uniqueKeysWithValues: read("active_entities", "entity", ["handle", "name", "cover", "bio", "next", "zone"]).map { (long($0["id"]), Entity($0)) }) }

    func said(_ name: String) -> String { run("SELECT value FROM said WHERE name = ?", [name]).first.map { text($0[0]) } ?? "" }
    func say(_ name: String, _ value: String) { run("INSERT OR REPLACE INTO said (name, value) VALUES (?, ?)", [name, value]) }

    /// What the site answered: the rows that differ take the place of what stood here, and what is to be held no longer goes
    func take(_ answer: Obj) {
        change {
            func put(_ table: String, _ kind: String, _ o: Obj, _ fields: [String]) {
                let id = long(o["id"]); run("INSERT OR REPLACE INTO \(table) (id, version, \(fields.joined(separator: ", "))) VALUES (?, ?, \(fields.map { _ in "?" }.joined(separator: ", ")))", [id, long(o["version"])] + fields.map { $0 == "creator" ? long(o[$0]) as Any : text(o[$0]) as Any })
                run("DELETE FROM active_links WHERE kind = ? AND of = ?", [kind, id])
                for (i, row) in (o["links"] as? [Any] ?? []).enumerated() { let l = Link(row: row); run("INSERT INTO active_links VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [kind, id, i, l.id, l.type, l.entityIn, l.entityOut, l.intentIn, l.intentOut, l.value ?? NSNull(), l.time]) }
            }
            for p in objs(answer["intents"]) { put("active_intents", "intent", p, ["creator", "time", "hashtag", "body", "stamp"]) }
            for u in objs(answer["entities"]) { put("active_entities", "entity", u, ["handle", "name", "cover", "bio", "next", "zone", "stamp"]) }
            for (table, kind, name) in [("active_intents", "intent", "intents"), ("active_entities", "entity", "entities")] { for id in longs(obj(answer["gone"])[name]) { run("DELETE FROM \(table) WHERE id = ?", [id]); run("DELETE FROM active_links WHERE kind = ? AND of = ?", [kind, id]) } }
            say("app", Store.json(answer.filter { !["intents", "entities", "gone", "words", "ok", "more"].contains($0.key) }))
            if let words = answer["words"] { say("words", Store.json(words)); say("wordsof", text(answer["said"])) }
            say("mark", text(answer["mark"]))
        }
    }
    /// a photo of this phone that is on Mench by now: an entity under Images, as the site will say it itself with what it answers next
    func photo(_ id: Int, _ url: String, _ keys: Obj) {
        change { run("INSERT OR REPLACE INTO active_entities (id, version, handle, name, cover, bio, next, zone, stamp) VALUES (?, 0, '', '', ?, '', '', '', '')", [id, url]); run("DELETE FROM active_links WHERE kind = 'entity' AND of = ?", [id])
            run("INSERT INTO active_links VALUES ('entity', ?, 0, 0, ?, ?, ?, 0, 0, NULL, '')", [id, long(keys["include"]), long(keys["image"]), id]) }
    }
    /// what this phone has of each row, for the site to tell what differs: { a number: its stamp }
    func has() -> Obj { func of(_ table: String) -> Obj { Dictionary(uniqueKeysWithValues: run("SELECT id, stamp FROM \(table)").map { (String(long($0[0])), $0[1]) }) }; return ["intents": of("active_intents"), "entities": of("active_entities")] }

    func did() -> [Did] { run("SELECT key, interaction FROM did ORDER BY key").map { r in var d = Did(kept: Store.read(text(r[1]))); d.key = long(r[0]); return d } }
    func add(_ d: Did) { run("INSERT INTO did (interaction) VALUES (?)", [Store.json(d.kept())]) }
    func put(_ d: Did) { run("UPDATE did SET interaction = ? WHERE key = ?", [Store.json(d.kept()), d.key]) }
    func drop(_ keys: [Int]) { change { for k in keys { run("DELETE FROM did WHERE key = ?", [k]) } } }
    func clear() { change { for t in ["active_intents", "active_entities", "active_links", "did", "said", "pages"] { run("DELETE FROM \(t)") } } }

    /// a page as it was shown last, by its address. `how`: how it stood, where the site said so as it asked for it to be read ahead. Of very many the ones that were not opened for longest go
    func page(_ at: String) -> Obj? { run("SELECT page FROM pages WHERE at = ?", [at]).first.map { Store.read(text($0[0])) } }
    func pages() -> [String: String] { Dictionary(uniqueKeysWithValues: run("SELECT at, how FROM pages").map { (text($0[0]), text($0[1])) }) }
    /// (no `how`: what it is read ahead by stays as it was)
    func page(_ at: String, _ page: Obj, _ how: String?) { guard let how else { change { run("UPDATE pages SET page = ? WHERE at = ?", [Store.json(page), at]) }; return }; change { run("INSERT OR REPLACE INTO pages (at, how, time, page) VALUES (?, ?, ?, ?)", [at, how, Int(Date().timeIntervalSince1970 * 1000), Store.json(page)]); run("DELETE FROM pages WHERE at NOT IN (SELECT at FROM pages ORDER BY time DESC LIMIT 300)") } }

    static func json(_ v: Any) -> String { (try? JSONSerialization.data(withJSONObject: v, options: [.fragmentsAllowed])).flatMap { String(data: $0, encoding: .utf8) } ?? "" }
    static func read(_ s: String) -> Obj { (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? Obj ?? [:] }
}
