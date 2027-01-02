// App 44172 on mench.com: Slide (@slide). Intents that fill the screen, one after another, and a tree that is gone through. What Mench is, in full: https://mench.com/about
//
// The same is written in Kotlin for Android (44172.kt): what is changed here is changed there. Which intents, and what each says, is a page of the site (Pages.swift); where the way through a tree leads is worked out in Tree (Mench.swift).
import AVFoundation
import SwiftUI

private let slide = 44172
/// whether a page is one of those that fill the screen on black. Before it is there, its address says so
@MainActor func full(_ at: String) -> Bool { if let p = Pages.shared.of(at) { return p["slides"] != nil || p["walk"] != nil }; return at.split(separator: "?").first.map(String.init) == String(slide) }
/// what fills the screen has nothing of the phone laid over its edges: the newest iPhones would darken them under their bars
private extension View { @ViewBuilder func bareEdges() -> some View { if #available(iOS 26, *) { scrollEdgeEffectHidden(true, for: .all) } else { self } } }
/// what the phone keeps free at the edges of its screen
@MainActor private var edges: UIEdgeInsets { UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.safeAreaInsets ?? .zero }
/// whether the films of this phone are heard: it holds from one to the next. One that is not heard leaves the music of the phone alone
@MainActor @Observable final class Heard { static let shared = Heard(); var on = false { didSet { try? AVAudioSession.sharedInstance().setCategory(on ? .playback : .ambient) } } }

/// A film, over and over while it is in front
struct Film: UIViewRepresentable {
    let url: String, front: Bool, heard: Bool
    final class Screen: UIView { override class var layerClass: AnyClass { AVPlayerLayer.self }; let player = AVQueuePlayer(); var loop: AVPlayerLooper? }
    func makeUIView(context: Context) -> Screen {
        let v = Screen(), site = Phone.shared.site, own = url.hasPrefix("/"); v.backgroundColor = .black
        if let u = URL(string: own ? site.address + url : url) { v.loop = AVPlayerLooper(player: v.player, templateItem: AVPlayerItem(asset: AVURLAsset(url: u, options: own ? [AVURLAssetHTTPCookiesKey: site.cookies] : nil))) }
        let l = v.layer as! AVPlayerLayer; l.player = v.player; l.videoGravity = .resizeAspect; return v
    }
    func updateUIView(_ v: Screen, context: Context) { v.player.isMuted = !heard; if front { v.player.play() } else { v.player.pause() } }
    static func dismantleUIView(_ v: Screen, coordinator: ()) { v.loop?.disableLooping(); v.player.pause(); v.player.removeAllItems() }
}

/// What lies behind a slide: its photos and films, side by side. One without any stands on `under`, what was shown last, out of sight behind the dark
private struct Behind: View {
    let shows: [(url: String, film: Bool)], under: String, front: Bool, size: CGSize; @State private var at: Int? = 0; @State private var heard = Heard.shared
    var body: some View {
        ZStack(alignment: .top) {
            Color.black
            if shows.isEmpty { if !under.isEmpty { Picture(url: under, wide: 60).overlay { Color.black.opacity(0.55) } } }
            else {
                ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 0) { ForEach(shows.indices, id: \.self) { i in
                    ZStack { Color.black; if shows[i].film { Film(url: shows[i].url, front: front && (at ?? 0) == i, heard: heard.on) } else { Picture(url: shows[i].url, wide: 1600) } }.frame(width: size.width, height: size.height).id(i) } }.scrollTargetLayout() }
                    .scrollTargetBehavior(.paging).scrollPosition(id: $at).scrollDisabled(shows.count < 2).accessibilityIdentifier("across")
                if shows.count > 1 { HStack(spacing: 6) { ForEach(shows.indices, id: \.self) { i in Circle().fill(.white.opacity(i == (at ?? 0) ? 1 : 0.4)).frame(width: 7, height: 7) } }.padding(.top, edges.top + 14).accessibilityHidden(true) }
                if shows.contains(where: \.film) { HStack { Spacer(); Button { heard.on.toggle() } label: { Icon(heard.on ? "fas fa-volume-high" : "fas fa-volume-xmark", 20).frame(width: 48, height: 48) }.accessibilityLabel(said(heard.on ? "soundoff" : "soundon")).accessibilityIdentifier("sound") }.padding(.top, edges.top + 44).padding(.trailing, 6) }
            }
        }.frame(width: size.width, height: size.height).clipped().foregroundStyle(.white)
    }
}
/// as high as what is in it, and moved up and down where that is more than `most`
private struct Long<Content: View>: View {
    let most: CGFloat; @ViewBuilder let content: Content; @State private var tall: CGFloat = 0
    var body: some View { ScrollView(showsIndicators: false) { content.frame(maxWidth: .infinity, alignment: .leading).onGeometryChange(for: CGFloat.self) { $0.size.height } action: { tall = $0 } }.frame(height: min(tall, most)).scrollDisabled(tall <= most) }
}
/// the words of a slide, at its foot, over the dark that makes them read
private struct Foot<Content: View>: View {
    let bottom: CGFloat; @ViewBuilder let content: Content
    var body: some View { VStack(spacing: 0) { Spacer(minLength: 0); VStack(alignment: .leading, spacing: 12) { content }.frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 18).padding(.top, 56).padding(.bottom, bottom + 14).background(LinearGradient(colors: [.clear, .black.opacity(0.6), .black.opacity(0.9)], startPoint: .top, endPoint: .bottom)) }.foregroundStyle(.white) }
}
private struct Says: View {
    let title: String, words: String
    var body: some View { VStack(alignment: .leading, spacing: 8) { if !title.isEmpty { Text(title).font(.title.bold()).accessibilityAddTraits(.isHeader) }; if !words.isEmpty { Words(words, link: Color(red: 0.61, green: 0.77, blue: 1)).foregroundStyle(.white.opacity(0.92)) } } }
}
private struct White: ButtonStyle { @Environment(\.isEnabled) private var on; func makeBody(configuration c: Configuration) -> some View { c.label.font(.headline).lineLimit(1).padding(.horizontal, 24).frame(minHeight: 50).foregroundStyle(on ? .black : .white.opacity(0.7)).background(.white.opacity(on ? (c.isPressed ? 0.7 : 1) : 0.3), in: RoundedRectangle(cornerRadius: 14)) } }

/// The intents a page of the site shows one after another: a swipe up goes on, and a press leads into what one begins
struct Slides: View {
    let w: World?, all: [Obj], open: (String) -> Void, more: () -> Void; @State private var at: Int? = 0
    private func shown(_ r: Obj) -> [(url: String, film: Bool)] { (r["photos"] as? [Any] ?? []).map { (url: text($0), film: false) } + (r["films"] as? [Any] ?? []).map { (url: text($0), film: true) } }
    var body: some View {
        // (a slide goes down to the very edge, and its words end over the bar: `bar` is what that covers)
        GeometryReader { free in let bar = free.safeAreaInsets.bottom
            GeometryReader { g in
                ScrollView(.vertical, showsIndicators: false) { LazyVStack(spacing: 0) { ForEach(all.indices, id: \.self) { i in one(i, g.size, bar).frame(width: g.size.width, height: g.size.height) } }.scrollTargetLayout() }
                    .scrollTargetBehavior(.paging).scrollPosition(id: $at).bareEdges().accessibilityIdentifier("slides")
            }.ignoresSafeArea(.container, edges: .vertical)
        }.background(.black).environment(\.colorScheme, .dark).onChange(of: at, initial: true) { if (at ?? 0) >= all.count - 4 { more() } }
    }
    private func one(_ i: Int, _ size: CGSize, _ bar: CGFloat) -> some View {
        let r = all[i], walk = text(r["walk"]), who = text(r["who"])
        return ZStack {
            Behind(shows: shown(r), under: all.prefix(i).compactMap { shown($0).first { !$0.film }?.url }.last ?? "", front: (at ?? 0) == i, size: size)
            Foot(bottom: bar) {
                if !who.isEmpty { Button { open(text(r["at"])) } label: { HStack(spacing: 10) { Cover(cover: text(r["face"]), name: who, 32, round: true); Text(who).fontWeight(.semibold); Text(text(r["when"])).font(.subheadline).foregroundStyle(.white.opacity(0.7)) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityIdentifier("by \(who)") }
                Long(most: size.height * 0.5) { Says(title: text(r["card"]), words: text(r["text"])) }
                HStack(spacing: 18) { if !walk.isEmpty { Button(said("start")) { open(walk) }.buttonStyle(White()).accessibilityIdentifier("start") }; Pressed(w: w, p: obj(r["press"]), color: .white) }
            }
        }.accessibilityElement(children: .contain).accessibilityIdentifier("slide \(text(r["card"]))")
    }
}

/// What its reader says of an intent with one press: that they like it, and that they keep it. It holds here at once, and goes out as anything else does
struct Pressed: View {
    let w: World?, p: Obj, color: Color
    var body: some View { let of = long(p["of"]); if let w, of > 0 { ForEach(["like", "save"], id: \.self) { what in
        let had = yes(p[what + "d"]), on = w.pressed(of, what) ?? had, n = long(p[what + "s"]) + (on && !had ? 1 : !on && had ? -1 : 0), like = what == "like"
        Button { Phone.shared.did(Did(app: max(0, Way.shared.app), type: w.k(what), entityIn: w.held.me, intentIn: like ? 0 : of, intentOut: like ? of : 0, takesBack: on)) } label: { HStack(spacing: 7) { Icon((on ? "fas " : "far ") + (like ? "fa-heart" : "fa-bookmark"), 21).foregroundStyle(on && like ? ink("red") : color); if n > 0 { Text("\(n)").font(.subheadline).foregroundStyle(color) } }.padding(8).contentShape(Rectangle()) }
            .buttonStyle(.plain).accessibilityLabel(said(what)).accessibilityValue(n > 0 ? "\(n)" : "").accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("\(what) \(of)")
    } } }
}

/// Where somebody stands in each tree, and what they answered, kept on this phone: for whoever has no account it is the only place, and nothing of it is sent anywhere
@MainActor private enum Walked {
    static var sent: [String: Reply] = [:]
    static func of(_ t: Tree) -> [String: Reply] { Store.read(Phone.shared.store.said("walk " + t.root)).reduce(into: [:]) { out, x in guard t.stops[x.key] != nil else { return }; let o = obj(x.value); out[x.key] = Reply(picks: (o["picks"] as? [Any] ?? []).map { text($0) }, values: obj(o["values"]).mapValues { text($0) }, sent: truth(o["sent"]), done: truth(o["done"])) } }
    static func keep(_ t: Tree, _ told: [String: Reply]) { Phone.shared.store.say("walk " + t.root, Store.json(told.mapValues { ["picks": $0.picks, "values": $0.values, "sent": $0.sent, "done": $0.done] as Obj })) }
}
/// A tree, gone through: each step on a screen of its own. A swipe up goes on once what has to be answered is, and a swipe down goes back. Where somebody is, is kept on this phone; what they answer goes to Mench for whoever is signed in
struct Walk: View {
    let w: World?, page: Obj; @State private var tree: Tree?; @State private var told: [String: Reply] = [:]; @State private var way: [Tree.At] = []; @State private var at: String?; @State private var over = false; @State private var keys: CGFloat = 0; @Environment(\.openURL) private var web
    private var own: [Tree.At] { way.filter { !$0.passed } }
    /// what was gone through is written as it is left behind, each once as it stands: here for whoever has no account, and on Mench for everybody else
    private func left(_ t: Tree, _ tag: String) {
        let r = told[tag] ?? Reply(); if r.done && (w == nil || Walked.sent[t.root + tag] == r) { return }
        var now = r; now.done = true; now.photos = []; now.sent = r.sent || !r.photos.isEmpty; told[tag] = now; Walked.keep(t, told)
        if let w { Walked.sent[t.root + tag] = now; guard let s = t.stops[tag] else { return }; Phone.shared.did(Did(app: slide, type: w.k("went"), entityIn: w.held.me, intentIn: s.id, intentOut: t.id, links: t.links(tag, r, w.k), photos: r.photos)) }
    }
    private func set(_ t: Tree, _ tag: String, _ r: Reply) { var x = r; x.done = false; told[tag] = x; if let i = way.firstIndex(where: { $0.tag == tag }), i < way.count - 1 { way = Array(way[...i]) }; Walked.keep(t, told) }
    /// the page that came to the front: the step after the last is gone into, and the way is one longer. One before: the way is that much shorter
    private func moved(_ t: Tree, _ now: String) {
        keysAway()
        let own = self.own; if now == "end" { if !over { over = true; left(t, own.last!.tag) }; return }
        if let i = own.firstIndex(where: { $0.tag == now }) { over = false; if i < own.count - 1, let j = way.firstIndex(of: own[i]) { way = Array(way[...j]) } }
        else if let next = t.after(way, told), next.last!.tag == now { left(t, own.last!.tag); way = next }
    }
    private func begin() {
        // (the page is read again while somebody goes through it, and says by then what they answered meanwhile: where they are stays)
        if tree == nil { let t = Tree(obj(page["walk"])); told = t.before.merging(Walked.of(t)) { $1 }; way = t.reach(told); at = own.last?.tag; tree = t }
        // (what was gone through before they signed in goes with them)
        if w != nil, let t = tree { for (tag, r) in told where r.done && t.before[tag] == nil && Walked.sent[t.root + tag] == nil { told[tag]!.done = false; left(t, tag) } }
    }
    var body: some View {
        ZStack(alignment: .topLeading) {
            Color.black
            if let tree, !way.isEmpty { GeometryReader { g in pages(tree, g.size) } }
            Button { Way.shared.back() } label: { Icon("far fa-xmark", 24).frame(width: 48, height: 48) }.padding(.top, edges.top).padding(.leading, 6).accessibilityLabel(said("back")).accessibilityIdentifier("walk close")
        }.foregroundStyle(.white).ignoresSafeArea().environment(\.colorScheme, .dark).toolbar(.hidden, for: .navigationBar).onAppear(perform: begin).onChange(of: w == nil) { begin() }
            .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillChangeFrameNotification)) { n in let to = (n.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect) ?? .zero; withAnimation { keys = max(0, UIScreen.main.bounds.height - to.minY) } }
    }
    private func pages(_ t: Tree, _ size: CGSize) -> some View {
        let next = t.after(way, told), tags = own.map(\.tag) + (t.lacks(way.last!.tag, told).isEmpty ? [next?.last?.tag ?? "end"] : [])
        return ScrollView(.vertical, showsIndicators: false) { LazyVStack(spacing: 0) { ForEach(tags, id: \.self) { tag in Group { if tag == "end" { end(t, size) } else { one(t, tag, tags.firstIndex(of: tag) ?? 0, size) } }.frame(width: size.width, height: size.height) } }.scrollTargetLayout() }
            .scrollTargetBehavior(.paging).scrollPosition(id: $at).scrollDismissesKeyboard(.immediately).bareEdges().accessibilityIdentifier("walk").onChange(of: at) { _, now in if let now { moved(t, now) } }
    }
    private func under(_ t: Tree, _ i: Int) -> String { own.prefix(i).compactMap { t.stops[$0.tag]?.shows.first { !$0.film }?.url }.last ?? "" }
    private func end(_ t: Tree, _ size: CGSize) -> some View {
        ZStack { Behind(shows: [], under: under(t, own.count), front: false, size: size)
            VStack(spacing: 16) { Icon("fas fa-circle-check", 54); Text(said("gonethrough")).font(.title2.bold()); Text(said(w == nil ? "keptonphone" : "keptonmench")).multilineTextAlignment(.center).foregroundStyle(.white.opacity(0.8)); Button(said("done")) { Way.shared.back() }.buttonStyle(White()).accessibilityIdentifier("walk done") }.padding(32) }
            .accessibilityElement(children: .contain).accessibilityIdentifier("end")
    }
    @ViewBuilder private func one(_ t: Tree, _ tag: String, _ i: Int, _ size: CGSize) -> some View { if let s = t.stops[tag] {
        let r = told[tag] ?? Reply(), lacks = t.lacks(tag, told), room = size.height - max(keys, edges.bottom)
        ZStack {
            Behind(shows: s.shows, under: under(t, i), front: at == tag, size: size)
            Foot(bottom: max(keys, edges.bottom)) {
                Long(most: room * (s.pick.isEmpty ? 0.45 : 0.3)) { Says(title: s.title, words: s.text) }
                if !s.pick.isEmpty { Long(most: room * 0.36) { VStack(spacing: 8) { ForEach(s.options.indices, id: \.self) { n in option(t, s, r, n) } } } }
                ForEach(s.asks, id: \.self) { k in
                    if k != "file" { Filled(kind: k, value: Binding { told[tag]?.values[k] ?? "" } set: { v in var x = told[tag] ?? Reply(); if x.values[k] ?? "" != v { x.values[k] = v; set(t, tag, x) } }, tag: "fill \(s.title)", hint: k == "date" ? "2027-12-31" : "").background(.black.opacity(0.4), in: RoundedRectangle(cornerRadius: 12)) }
                    else if w != nil { Taken(photos: r.photos, least: s.need ? 1 : 0, tag: "photo \(s.title)") { l in var x = told[tag] ?? Reply(); x.photos = l; set(t, tag, x) } } else { Text(said("signtoanswer")) }
                }
                HStack(spacing: 12) {
                    if i > 0 { Button { withAnimation { at = own[i - 1].tag } } label: { Icon("far fa-arrow-up", 20).frame(width: 44, height: 50) }.accessibilityLabel(said("back")).accessibilityIdentifier("walk back") }
                    Text("\(i + 1) / \(own.count + t.left(way, told))").font(.subheadline).monospacedDigit().foregroundStyle(.white.opacity(0.7)); Spacer()
                    if lacks == "web" { Button(said("website")) { web(URL(string: Phone.shared.site.address + "/slide/" + t.root)!) }.buttonStyle(White()).accessibilityIdentifier("walk web") }
                    else { let skips = lacks.isEmpty && (!s.asks.isEmpty || !s.pick.isEmpty) && r.picks.isEmpty && r.values.values.allSatisfy { blank($0) } && r.photos.isEmpty && !r.sent
                        Button(said(i == 0 ? "start" : skips ? "skip" : "next")) { let to = i < own.count - 1 ? own[i + 1].tag : t.after(way, told)?.last?.tag ?? "end"; withAnimation { at = to } }.buttonStyle(White()).disabled(!lacks.isEmpty).accessibilityIdentifier("walk next") }
                }
            }
        }.accessibilityElement(children: .contain).accessibilityIdentifier("step \(s.title)")
    } }
    private func option(_ t: Tree, _ s: Stop, _ r: Reply, _ n: Int) -> some View {
        let o = s.options[n], tag = s.tags[n], on = r.picks.contains(tag)
        return Button { var x = r; x.picks = s.pick == "single" ? [tag] : on ? r.picks.filter { $0 != tag } : r.picks + [tag]; set(t, s.tag, x) } label: { HStack(spacing: 10) { Text(o.title).fontWeight(.semibold).multilineTextAlignment(.leading); Spacer(minLength: 0); if !o.words.isEmpty { Text(o.words).font(.subheadline) }; if on { Icon("fas fa-check", 17) } }.padding(.horizontal, 14).padding(.vertical, 13).foregroundStyle(on ? .black : .white).background(.white.opacity(on ? 1 : 0.18), in: RoundedRectangle(cornerRadius: 12)).contentShape(Rectangle()) }
            .buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []).accessibilityIdentifier("option \(o.title)")
    }
}
