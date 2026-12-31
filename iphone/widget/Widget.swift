// On the Home Screen: the next tasks, when, and where. The app lays them here (Shown in app/Reminders.swift). What Mench is, in full: https://mench.com/about
import SwiftUI
import WidgetKit

struct Row: Identifiable { let id: Int, title: String, day: String, hour: String, place: String, ends: Date }
/// what is shown from a moment on. `until`: when the copy is too old to be shown, and `old` what is said then
struct Next: TimelineEntry {
    var date = Date(), head = "", none = "", old = "", words: [String: String] = [:], rows: [Row] = [], until = Date.distantFuture
    static func key(_ d: Date) -> String { var c = Calendar(identifier: .gregorian); c.timeZone = .current; let p = c.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", p.year!, p.month!, p.day!) }
    /// today is said of the day it is by then: the app may not have been opened since yesterday
    func when(_ r: Row) -> String {
        for (n, word) in [(0, "today"), (1, "tomorrow"), (-1, "yesterday")] where Next.key(date.addingTimeInterval(Double(n) * 86400)) == r.day { return [words[word] ?? "", r.hour].filter { !$0.isEmpty }.joined(separator: ", ") }
        let p = r.day.split(separator: "-").compactMap { Int($0) }; guard p.count == 3, let d = Calendar(identifier: .gregorian).date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)) else { return r.hour }
        return [d.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)), r.hour].filter { !$0.isEmpty }.joined(separator: ", ")
    }
}
struct Reads: TimelineProvider {
    private func read() -> Next {
        let own = (Bundle.main.bundleIdentifier ?? "").components(separatedBy: ".").dropLast().joined(separator: "."), at = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group." + own)?.appending(path: "next.json")
        let o = at.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any] ?? [:], text = { (k: String) in o[k] as? String ?? "" }, until = o["until"] as? Double ?? 0
        let rows = (o["rows"] as? [[String: Any]] ?? []).map { r in Row(id: r["id"] as? Int ?? 0, title: r["title"] as? String ?? "", day: r["day"] as? String ?? "", hour: r["hour"] as? String ?? "", place: r["where"] as? String ?? "", ends: Date(timeIntervalSince1970: r["ends"] as? Double ?? 0)) }
        return Next(head: text("head"), none: text("none"), old: text("old"), words: o["words"] as? [String: String] ?? [:], rows: rows, until: until > 0 ? Date(timeIntervalSince1970: until) : .distantFuture)
    }
    /// how it looks at a moment: without what is over by then, and with nothing at all once the copy is too old to be shown
    private func at(_ t: Date, _ n: Next) -> Next { var x = n; x.date = t; if t >= n.until { x.rows = []; x.none = n.old } else { x.rows = n.rows.filter { $0.ends > t } }; return x }
    func placeholder(in c: Context) -> Next { Next() }
    func getSnapshot(in c: Context, completion done: @escaping (Next) -> Void) { done(at(Date(), read())) }
    func getTimeline(in c: Context, completion done: @escaping (Timeline<Next>) -> Void) {
        let n = read(), now = Date(), midnights = (1...3).map { Calendar.current.startOfDay(for: now.addingTimeInterval(Double($0) * 86400)) }, times = [now] + (n.rows.map(\.ends) + [n.until] + midnights).filter { $0 > now && $0 < now.addingTimeInterval(4 * 86400) }.sorted()
        done(Timeline(entries: times.map { at($0, n) }, policy: .after(now.addingTimeInterval(3600))))
    }
}
struct NextView: View {
    let n: Next; @Environment(\.widgetFamily) private var family
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(n.head).font(.caption.bold()).foregroundStyle(.secondary)
            if n.rows.isEmpty { Text(n.none).font(.subheadline) }
            ForEach(n.rows.prefix(family == .systemSmall ? 1 : family == .systemMedium ? 2 : 5)) { r in Link(destination: URL(string: "mench:task:\(r.id)")!) { VStack(alignment: .leading, spacing: 2) { Text(r.title).font(.subheadline.weight(.semibold)).lineLimit(family == .systemSmall ? 3 : 1); Text(n.when(r)).font(.caption); if !r.place.isEmpty { Text(r.place).font(.caption).foregroundStyle(.secondary).lineLimit(1) } } } }
            Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, alignment: .leading).containerBackground(.background, for: .widget)
            // (a small one is one thing to press)
            .widgetURL(n.rows.first.flatMap { URL(string: "mench:task:\($0.id)") })
    }
}
@main struct NextWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "next", provider: Reads()) { NextView(n: $0) }.configurationDisplayName(Text(verbatim: Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "")).supportedFamilies([.systemSmall, .systemMedium, .systemLarge]) } }
