// On the Home Screen: the next tasks, when, and where. The app lays them here (Shown in app/Reminders.swift). What Mench is, in full: https://mench.com/about
import SwiftUI
import WidgetKit

struct Row: Identifiable { let id: Int, title: String, at: String, place: String, ends: Date }
struct Next: TimelineEntry { let date: Date, head: String, none: String, rows: [Row] }
struct Reads: TimelineProvider {
    private func read() -> Next {
        let own = (Bundle.main.bundleIdentifier ?? "").components(separatedBy: ".").dropLast().joined(separator: "."), at = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group." + own)?.appending(path: "next.json")
        let o = at.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any] ?? [:]
        return Next(date: Date(), head: o["head"] as? String ?? "", none: o["none"] as? String ?? "", rows: (o["rows"] as? [[String: Any]] ?? []).map { Row(id: $0["id"] as? Int ?? 0, title: $0["title"] as? String ?? "", at: $0["at"] as? String ?? "", place: $0["where"] as? String ?? "", ends: Date(timeIntervalSince1970: $0["ends"] as? Double ?? 0)) })
    }
    func placeholder(in c: Context) -> Next { Next(date: Date(), head: "", none: "", rows: []) }
    func getSnapshot(in c: Context, completion done: @escaping (Next) -> Void) { done(read()) }
    /// one that is over makes room for the one after it, also while the app is closed
    func getTimeline(in c: Context, completion done: @escaping (Timeline<Next>) -> Void) {
        let n = read(), times = [Date()] + n.rows.map(\.ends).filter { $0 > Date() }; done(Timeline(entries: times.map { t in Next(date: t, head: n.head, none: n.none, rows: n.rows.filter { $0.ends > t }) }, policy: .after(Date(timeIntervalSinceNow: 3600))))
    }
}
struct NextView: View {
    let n: Next; @Environment(\.widgetFamily) private var family
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(n.head).font(.caption.bold()).foregroundStyle(.secondary)
            if n.rows.isEmpty { Text(n.none).font(.subheadline) }
            ForEach(n.rows.prefix(family == .systemSmall ? 1 : family == .systemMedium ? 2 : 5)) { r in Link(destination: URL(string: "mench:task:\(r.id)")!) { VStack(alignment: .leading, spacing: 2) { Text(r.title).font(.subheadline.weight(.semibold)).lineLimit(family == .systemSmall ? 3 : 1); Text(r.at).font(.caption); if !r.place.isEmpty { Text(r.place).font(.caption).foregroundStyle(.secondary).lineLimit(1) } } } }
            Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, alignment: .leading).containerBackground(.background, for: .widget)
    }
}
@main struct NextWidget: Widget { var body: some WidgetConfiguration { StaticConfiguration(kind: "next", provider: Reads()) { NextView(n: $0) }.configurationDisplayName(Text(verbatim: Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "")).supportedFamilies([.systemSmall, .systemMedium, .systemLarge]) } }
