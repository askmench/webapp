// How the app looks: the colors of its site, the pictures and icons of entities, and the few pieces every screen is made of. What Mench is, in full: https://mench.com/about
import AVFoundation
import CryptoKit
import ImageIO
import SwiftUI

/// The colors of a site, each as it looks on a light page and on a dark one: Mench says them (@Colors)
struct Look {
    var name = "", logo = "", policy = "", doors: [Obj] = [], joins = false, colors: [String: (UIColor, UIColor)] = [:]
    /// the apps that need no account, and the company whose look this is, by its handle, where the site is there for many
    var open: [(id: Int, name: String, cover: String)] = [], company = ""
    init() {}
    init(_ site: Obj) { open = objs(site["open"]).map { (id: long($0["id"]), name: text($0["name"]), cover: text($0["cover"])) }; company = text(site["company"]); doors = objs(site["doors"]); joins = site["joins"] as? Bool == true; name = text(site["name"]); logo = text(site["logo"]); policy = text(site["policy"]); colors = obj(site["colors"]).compactMapValues { v in let l = (v as? [Any] ?? []).compactMap { Look.hex(text($0)) }; return l.isEmpty ? nil : (l[0], l[l.count - 1]) } }
    static func hex(_ s: String) -> UIColor? {
        var h = s.replacingOccurrences(of: "#", with: ""); if h.count == 3 { h = h.map { "\($0)\($0)" }.joined() }; guard h.count == 6, let n = Int(h, radix: 16) else { return nil }
        return UIColor(red: CGFloat(n >> 16 & 255) / 255, green: CGFloat(n >> 8 & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
    }
}
@MainActor func ink(_ name: String) -> Color {
    let c = Phone.shared.look.colors[name] ?? { switch name { case "bg", "paper": return (.white, UIColor(white: 0.06, alpha: 1)); case "line", "soft", "hover": return (UIColor(white: 0.94, alpha: 1), UIColor(white: 0.15, alpha: 1)); default: return (.black, .white) } }()
    return Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? c.1 : c.0 })
}
/// a word of the app, as Mench has it today
@MainActor func said(_ key: String, _ v: Any...) -> String { var out = Phone.shared.words[key] ?? key; for x in v { if let r = out.range(of: "{}") { out.replaceSubrange(r, with: "\(x)") } }; return out }

// MARK: pictures and icons
/// The pictures this phone has shown before: they show again without a signal
enum Pictures {
    private static let held = NSCache<NSString, UIImage>()
    private static var folder: URL { let u = URL.cachesDirectory.appending(path: "pictures"); try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true); return u }
    private static func file(_ url: String) -> URL { folder.appending(path: SHA256.hash(data: Data(url.utf8)).map { String(format: "%02x", $0) }.joined()) }
    @MainActor private static var sent: [String: String] = [:]      // a photo of this phone, and where the site keeps it since: a page that shows it by its file goes on showing it
    @MainActor static func keep(_ url: String, _ path: String) { sent[path] = url; try? FileManager.default.removeItem(at: file(url)); try? FileManager.default.copyItem(atPath: path, toPath: file(url).path) }
    /// one that is wanted where there is no signal: it is fetched and not shown
    @MainActor static func fetch(_ url: String) async { let at = file(url); if !FileManager.default.fileExists(atPath: at.path), let d = try? await Phone.shared.site.picture(url) { try? d.write(to: at, options: .atomic) } }
    static func clear() { held.removeAllObjects(); try? FileManager.default.removeItem(at: folder) }
    @MainActor static func load(_ url: String, _ wide: CGFloat, film: Bool = false) async -> UIImage? { if let got = await read(url, wide, film) { return got }; if let now = sent[url] { return await read(now, wide, film) }; return nil }
    /// the first picture of a film, kept like any other
    @MainActor private static func still(_ url: String) async -> Data? {
        let site = Phone.shared.site, own = url.hasPrefix("/"); guard let u = URL(string: own ? site.address + url : url) else { return nil }
        let film = AVAssetImageGenerator(asset: AVURLAsset(url: u, options: own ? [AVURLAssetHTTPCookiesKey: site.cookies] : nil)); film.appliesPreferredTrackTransform = true; film.maximumSize = CGSize(width: 1200, height: 1200)
        guard let first = try? await film.image(at: .zero).image else { return nil }; return UIImage(cgImage: first).jpegData(compressionQuality: 0.88)
    }
    @MainActor private static func read(_ url: String, _ wide: CGFloat, _ film: Bool) async -> UIImage? {
        let name = "\(url) \(wide)" as NSString; if let had = held.object(forKey: name) { return had }
        let own = url.contains("/Application Support/"), at = own ? URL(fileURLWithPath: url) : file(url)
        if !own && !FileManager.default.fileExists(atPath: at.path) { guard let d = film ? await still(url) : try? await Phone.shared.site.picture(url) else { return nil }; try? d.write(to: at, options: .atomic) }
        let made = await Task.detached { () -> UIImage? in
            guard let s = CGImageSourceCreateWithURL(at as CFURL, nil), let i = CGImageSourceCreateThumbnailAtIndex(s, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: wide] as CFDictionary) else { return nil }; return UIImage(cgImage: i)
        }.value
        if let made { held.setObject(made, forKey: name) }; return made
    }
}
struct Picture: View {
    // (one that fills its place is larger than that, and what lies beyond it takes no press: it would be that of the words above it)
    let url: String; var wide: CGFloat = 1080, fit = false, film = false; @State private var picture: UIImage?; @State private var shown = ""      // (one that could not be fetched is asked for again once there is a signal)
    var body: some View { ZStack { if !fit { ink("soft") }; if let picture { if fit { Image(uiImage: picture).resizable().scaledToFit() } else { Color.clear.overlay { Image(uiImage: picture).resizable().scaledToFill().allowsHitTesting(false) }.clipped().contentShape([.interaction, .accessibility], Rectangle()) } } }.task(id: url + (Phone.shared.signal ? "1" : "0")) { if picture == nil || shown != url { picture = await Pictures.load(url, wide, film: film); shown = url } } }
}
/// The free icons of Font Awesome (shared/icons.txt): a name → its letter in the font, and which weights have it
enum Icons {
    private static let all: [String: (String, String)] = {
        var out: [String: (String, String)] = [:]; guard let u = Bundle.main.url(forResource: "icons", withExtension: "txt"), let t = try? String(contentsOf: u, encoding: .utf8) else { return out }
        for l in t.split(separator: "\n") { let p = l.split(separator: " "); if p.count == 3, let n = UInt32(p[1], radix: 16), let c = Unicode.Scalar(n) { out[String(p[0])] = (String(c), String(p[2])) } }; return out
    }()
    /// the letter and the font of an icon as Mench writes it: "far fa-square-check"
    static func of(_ cover: String) -> (letter: String, font: String)? {
        let c = cover.split(separator: " ").map(String.init); guard let i = c.lazy.filter({ $0.hasPrefix("fa-") }).compactMap({ all[String($0.dropFirst(3))] }).first else { return nil }
        return (i.0, i.1.contains("s") && (!c.contains("far") || !i.1.contains("r")) ? "FontAwesome6Free-Solid" : "FontAwesome6Free-Regular")
    }
    /// the same as a picture, for the menu at the foot. Drawn once: another picture of the same icon would be a change of the menu
    @MainActor private static var drawn: [String: UIImage] = [:]
    @MainActor static func image(_ cover: String) -> UIImage { if let had = drawn[cover] { return had }; let made = draw(cover, 22); drawn[cover] = made; return made }
    @MainActor private static func draw(_ cover: String, _ size: CGFloat) -> UIImage {
        if !cover.isEmpty && !cover.contains("fa-") && !cover.contains("/") { let s = NSAttributedString(string: cover, attributes: [.font: UIFont.systemFont(ofSize: size)]), box = s.size(); return UIGraphicsImageRenderer(size: CGSize(width: max(box.width, 28), height: 28)).image { _ in s.draw(at: CGPoint(x: (max(box.width, 28) - box.width) / 2, y: (28 - box.height) / 2)) }.withRenderingMode(.alwaysOriginal) }      // (an emoji keeps its colors)
        let i = of(cover) ?? of("far fa-circle")!, s = NSAttributedString(string: i.letter, attributes: [.font: UIFont(name: i.font, size: size) ?? .systemFont(ofSize: size), .foregroundColor: UIColor.black]), box = s.size()
        return UIGraphicsImageRenderer(size: CGSize(width: max(box.width, 28), height: 28)).image { _ in s.draw(at: CGPoint(x: (max(box.width, 28) - box.width) / 2, y: (28 - box.height) / 2)) }.withRenderingMode(.alwaysTemplate)
    }
}
struct Icon: View {
    let cover: String; var size: CGFloat = 20; init(_ cover: String, _ size: CGFloat = 20) { self.cover = cover; self.size = size }
    var body: some View { let i = Icons.of(cover) ?? Icons.of("far fa-circle")!; Text(i.letter).font(.custom(i.font, fixedSize: size)).accessibilityHidden(true) }
}
/// what an entity wears: a photo, an icon or an emoji. People are round, everything else is square
struct Cover: View {
    let cover: String, name: String; var size: CGFloat = 40, round = false
    init(_ u: Entity?, _ size: CGFloat = 40, round: Bool = false) { cover = u?.cover ?? ""; name = u?.name ?? ""; self.size = size; self.round = round }
    init(cover: String, name: String, _ size: CGFloat, round: Bool = false) { self.cover = cover; self.name = name; self.size = size; self.round = round }
    var body: some View {
        ZStack { ink("soft"); if cover.hasPrefix("http") || cover.hasPrefix("/") { Picture(url: cover, wide: 200) } else if cover.contains("fa-") { Icon(cover, size * 0.5) } else if !cover.isEmpty { Text(cover).font(.system(size: size * 0.52)) } else { Text(name.prefix(1).uppercased()).font(.system(size: size * 0.45, weight: .bold)) } }
            .frame(width: size, height: size).clipShape(RoundedRectangle(cornerRadius: round ? size / 2 : size / 5)).accessibilityHidden(true)
    }
}

// MARK: pieces
/// words as they are read, in Markdown: what leads somewhere opens. `few`: in a chat; `short`: before all of it is asked for
struct Words: View {
    let text: String; var few = false, short = false, link: Color?; init(_ text: String, few: Bool = false, short: Bool = false, link: Color? = nil) { self.text = text; self.few = few; self.short = short; self.link = link }
    private static var read: [String: [Para]] = [:]      // (a page is drawn many times, and its words are read once)
    private var all: [Para] { let key = (few ? "1" : "0") + text; if let had = Words.read[key] { return had }; let p = paras(text, few: few); if Words.read.count > 600 { Words.read = [:] }; Words.read[key] = p; return p }
    var body: some View {
        let some = short ? begins(all) : all
        VStack(alignment: .leading, spacing: 0) { ForEach(some.indices, id: \.self) { i in line(some[i]).padding(.top, i == 0 ? 0 : some[i].kind == .head ? 12 : some[i].kind == .item ? 5 : 2) } }.lineLimit(short ? 6 : nil).tint(link ?? ink("blue")).frame(maxWidth: few ? nil : .infinity, alignment: .leading)
            // (an entity and an intent are shown here, and any other address where the phone opens it)
            .environment(\.openURL, OpenURLAction { u in let site = Phone.shared.site.address, to = u.absoluteString, here = to.hasPrefix(site + "/") ? inside(String(to.dropFirst(site.count)).removingPercentEncoding ?? "") : ""; if here.isEmpty { return .systemAction }; Way.shared.open(.site(here)); return .handled })
    }
    @ViewBuilder private func line(_ p: Para) -> some View {
        switch p.kind {
        case .words: if p.bits.isEmpty { Color.clear.frame(width: 1, height: 8) } else { Text(Words.rich(p.bits)) }
        case .head: Text(Words.rich(p.bits)).font(p.deep < 3 ? .title3.bold() : .headline).accessibilityAddTraits(.isHeader)
        case .item: HStack(alignment: .firstTextBaseline, spacing: 8) { Text(p.sign).frame(minWidth: 14, alignment: .leading); Text(Words.rich(p.bits)) }.padding(.leading, 20 * CGFloat(p.deep)).accessibilityElement(children: .combine)
        case .quote: Text(Words.rich(p.bits)).padding(.leading, 12).overlay(alignment: .leading) { Color.gray.opacity(0.5).frame(width: 3) }
        case .rule: Color.gray.opacity(0.4).frame(height: 1).padding(.vertical, 8)
        case .code: ScrollView(.horizontal, showsIndicators: false) { Text(p.bits.first?.says ?? "").font(.system(.footnote, design: .monospaced)).padding(10) }.background(Color.gray.opacity(0.16), in: RoundedRectangle(cornerRadius: 8)).padding(.vertical, 4)
        case .table: ScrollView(.horizontal, showsIndicators: false) { Grid(alignment: .topLeading, horizontalSpacing: 14, verticalSpacing: 7) { ForEach(p.rows.indices, id: \.self) { r in GridRow { ForEach(p.rows[r].indices, id: \.self) { c in Text(Words.rich(p.rows[r][c])).bold(r == 0).frame(maxWidth: 220, alignment: .leading) } }; if r == 0 { Divider().gridCellUnsizedAxes(.horizontal) } } } }.padding(.vertical, 6)
        }
    }
    static func rich(_ bits: [Bit]) -> AttributedString {
        bits.reduce(into: AttributedString()) { out, b in
            var a = AttributedString(b.says), way: InlinePresentationIntent = []; if b.bold { way.insert(.stronglyEmphasized) }; if b.slant { way.insert(.emphasized) }; if b.gone { way.insert(.strikethrough) }; if b.code { way.insert(.code) }
            if !way.isEmpty { a.inlinePresentationIntent = way }; if !b.to.isEmpty, let to = URL(string: b.to.hasPrefix("/") ? Phone.shared.site.address + b.to : b.to) { a.link = to; a.swiftUI.underlineStyle = .single }; out += a }
    }
}
struct Quiet: View { let text: String; init(_ t: String) { text = t }; var body: some View { Text(text).font(.subheadline).foregroundStyle(ink("muted")) } }
struct Head: View { let text: String; var red = false; init(_ t: String, red: Bool = false) { text = t; self.red = red }; var body: some View { Text(text).font(.subheadline.bold()).foregroundStyle(ink(red ? "red" : "ink")).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.top, 20).padding(.bottom, 4).accessibilityAddTraits(.isHeader) } }
struct Big: ButtonStyle {
    var main = true; @Environment(\.isEnabled) private var on
    func makeBody(configuration c: Configuration) -> some View { c.label.font(.headline).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: main ? .infinity : nil, minHeight: 52).padding(.horizontal, main ? 8 : 18).foregroundStyle(ink(main ? "bg" : "ink")).background { if main { RoundedRectangle(cornerRadius: 12).fill(ink("ink")) } else { RoundedRectangle(cornerRadius: 12).stroke(ink("line")) } }.opacity(!on ? 0.35 : c.isPressed ? 0.7 : 1).contentShape(Rectangle()) }
}
struct Nothing: View { let text: String; init(_ t: String) { text = t }; var body: some View { Text(text).foregroundStyle(ink("muted")).frame(maxWidth: .infinity).padding(48) } }
/// above the keyboard: a way to put it away, which a pad of numbers has none of
/// one of the parts of an app that stand side by side: the open one is underlined in yellow, as on the site. `n`: how many there are in it
struct TabOf: View {
    let name: String; var n = 0; let on: Bool, press: () -> Void; @Environment(\.tabs) private var tabs
    var body: some View { Button(action: press) { HStack(spacing: 6) { Text(name).fontWeight(on ? .bold : .medium).foregroundStyle(ink(on ? "ink" : "muted")); if n > 0 { Text("\(n)").foregroundStyle(ink("muted")) } }.padding(.top, 10).padding(.bottom, 12).overlay(alignment: .bottom) { if on { Capsule().fill(ink("yellow")).frame(height: 4) } }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []).id(name).onChange(of: on, initial: true) { if on { Task { withAnimation { tabs?.scrollTo(name, anchor: .center) } } } } }
}
private struct TabsKey: EnvironmentKey { static let defaultValue: ScrollViewProxy? = nil }
private extension EnvironmentValues { var tabs: ScrollViewProxy? { get { self[TabsKey.self] } set { self[TabsKey.self] = newValue } } }
/// tabs side by side, moved sideways where there are more than fit: the one that is open is always in front
struct TabRowOf<Content: View>: View { @ViewBuilder let content: Content; var body: some View { ScrollViewReader { r in ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 20) { content }.padding(.horizontal, 16).padding(.vertical, 2).environment(\.tabs, r) } } } }
struct Typed: ViewModifier { func body(content: Content) -> some View { content.toolbar { ToolbarItemGroup(placement: .keyboard) { Spacer(); Button(said("done")) { keysAway() }.accessibilityIdentifier("typed") } } } }
/// what stands on black is drawn as on a dark phone, whatever the phone is set to
struct OnDark: ViewModifier { let on: Bool; @Environment(\.colorScheme) private var had; func body(content: Content) -> some View { content.environment(\.colorScheme, on ? .dark : had) } }
@MainActor func keysAway() { UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil) }
/// a line of a list as it is, with nothing of the phone's around it
extension View { func bare() -> some View { listRowInsets(EdgeInsets()).listRowSeparator(.hidden).listRowBackground(Color.clear) } }
extension View { func rule() -> some View { overlay(alignment: .top) { ink("line").frame(height: 1) } } }

// MARK: days and hours, in the words of the phone
@MainActor enum Say {
    static var now: Moment { Moment(Date(), in: .current) }
    static func day(_ d: String, short: Bool = false) -> String {
        let now = Date(); for (n, word) in [(0, "today"), (1, "tomorrow"), (-1, "yesterday")] where d == Moment(now.addingTimeInterval(Double(n) * 86400), in: .current).day { return said(word) }
        guard let at = Moment(day: d, hour: "12:00").date(in: .current) else { return d }; let f = Date.FormatStyle.dateTime.weekday(short ? .abbreviated : .wide).day().month(short ? .abbreviated : .wide)
        return at.formatted(d.prefix(4) == Moment(now, in: .current).day.prefix(4) ? f : f.year())
    }
    /// for how many guests a home is got ready, in the words of the site. (a day is said by its name here, and never as today or tomorrow: it stands in a sentence)
    static func ahead(_ a: Ahead) -> String {
        if a.from.isEmpty { return [said("nobooking"), a.sleeps > 0 ? said("sleeps", a.sleeps) : ""].filter { !$0.isEmpty }.joined(separator: " ") }
        let day = { (d: String) in Moment(day: d, hour: "12:00").date(in: .current)?.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)) ?? d }
        return (a.guests == 1 ? said("guest") : a.guests > 0 ? said("guests", a.guests) : said("someguests")) + ", " + said("fromto", day(a.from), day(a.to))
    }
    static func hour(_ h: String) -> String { Moment(day: "2026-06-01", hour: h).date(in: .current)?.formatted(date: .omitted, time: .shortened) ?? h }
    static func at(_ m: Moment) -> String { day(m.day, short: true) + (m.hour.map { ", " + hour($0) } ?? "") }
    /// when a task is, in one line: a day with its hours, or from one to another. Where only its beginning or its end is said, which of them it is
    static func whole(_ w: World, _ t: Todo) -> String {
        if let a = t.start, let b = t.due { return a.day == b.day ? [day(a.day), span(t)].filter { !$0.isEmpty }.joined(separator: ", ") : at(a) + " – " + at(b) }
        guard let m = t.at else { return "" }; return [w.name(w.k(t.start != nil ? "start" : "due")), at(m)].filter { !$0.isEmpty }.joined(separator: ": ")
    }
    /// when something was said: the hour today, the day before that
    static func ago(_ time: String) -> String { let f = ISO8601DateFormatter(); guard let d = Phone.clock.date(from: time) ?? f.date(from: time) else { return "" }; return ago(d) }
    static func ago(_ d: Date) -> String { Calendar.current.isDateInToday(d) ? d.formatted(date: .omitted, time: .shortened) : d.formatted(.dateTime.day().month(.abbreviated)) }
    static func span(_ t: Todo) -> String { if let a = t.start, let b = t.due, a.day == b.day { return [a.hour, b.hour].compactMap { $0.map(hour) }.joined(separator: " – ") }; return t.at?.hour.map(hour) ?? "" }
}
