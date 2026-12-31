// Markdown in the words of an intent, read as the site reads it (page/markdown.js): what only looks like it stays as it was typed. What Mench is, in full: https://mench.com/about
import Foundation

/// some words of a line: how they stand, and what opens with them
struct Bit: Hashable { var says: String, to = "", bold = false, slant = false, gone = false, code = false }
/// one line as it is read. `sign`: what stands before an entry of a list; `deep`: how far in it stands, or how small a heading is; `rows`: those of a table, the first is its head
struct Para: Hashable { enum Kind { case words, head, item, quote, rule, code, table }; var kind = Kind.words, bits: [Bit] = [], deep = 0, sign = "", rows: [[[Bit]]] = [] }

private let marks: [(sign: Character, n: Int, as: (inout Bit) -> Void)] = [("*", 3, { $0.bold = true; $0.slant = true }), ("*", 2, { $0.bold = true }), ("_", 2, { $0.bold = true }), ("~", 2, { $0.gone = true }), ("*", 1, { $0.slant = true }), ("_", 1, { $0.slant = true })]
// what is put aside before a mark is looked for: code, a sign with \ before it, a link, an address
private let aside = #/(`+)([^`]|[^`].*?[^`])\1(?!`)|\\([\\`*_~\[\]()#>.|\-])|!?\[([^\]\[\n]{1,400})\]\(((?:https?:\/\/|\/(?!\/))[^\s()<>"]*(?:\([^\s()<>"]*\)[^\s()<>"]*)*)(?:[ \t]+"[^"]*")?\)|((?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)\]}])/#
private let entry = #/([-*+•]|\d{1,3}[.)])[ \t]+(\S.*)/#, box = #/\[([ xX])\][ \t]+(\S.*)/#, heading = #/(#{1,6})[ \t]+(\S.*?)(?:[ \t]+#+)?/#, across = #/(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,}/#, bar = #/\s*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)+\|?\s*/#

/// A line in its pieces
func bits(_ line: String) -> [Bit] {
    guard line.count < 4000, line.contains(where: { "*_~`\\".contains($0) }) || line.contains("](") || line.contains("http") || line.contains("www.") else { return line.isEmpty ? [] : [Bit(says: line)] }
    var held: [[Bit]] = [], out: [Character] = [], at = line.startIndex; let own = { (n: Int) in Character(UnicodeScalar(0xE000 + n)!) }
    for m in line.matches(of: aside).prefix(6000) {
        out += line[at..<m.range.lowerBound]; at = m.range.upperBound; let x = m.output; out.append(own(held.count))
        if let c = x.2 { let t = c.trimmingCharacters(in: .whitespaces); held.append([Bit(says: t.isEmpty ? String(c) : t, code: true)]) } else if let c = x.3 { held.append([Bit(says: String(c))]) }
        else if let c = x.4, let to = x.5 { held.append(bits(String(c)).map { b in var b = b; b.to = String(to); return b }) }
        else if let c = x.6 { held.append([Bit(says: String(c.replacing(#/^https?:\/\/(www\.)?/#, with: "")), to: (c.hasPrefix("www") ? "https://" : "") + c)]) }      // (it is read without its https://)
    }
    return pairs((out + line[at...])[...], Bit(says: ""), held)
}
// what pairs of marks stand around: each outside a word, and around one
private func pairs(_ s: ArraySlice<Character>, _ way: Bit, _ held: [[Bit]], _ from: Int = 0) -> [Bit] {
    let own = { (c: Character) -> Int? in let n = Int(c.unicodeScalars.first!.value) - 0xE000; return held.indices.contains(n) ? n : nil }; var out: [Bit] = []
    if from == marks.count {
        var b = way
        for c in s { if let n = own(c) { if !b.says.isEmpty { out.append(b); b.says = "" }; out += held[n].map { h in var h = h; h.bold = h.bold || way.bold; h.slant = h.slant || way.slant; h.gone = h.gone || way.gone; return h } } else { b.says.append(c) } }
        return b.says.isEmpty ? out : out + [b]
    }
    let (sign, n, turn) = marks[from], word = { (c: Character) in c.isLetter || c.isNumber }, stands = { (i: Int) in i + n <= s.endIndex && s[i..<i + n].allSatisfy { $0 == sign } }, free = { (i: Int) in !s.indices.contains(i) || !word(s[i]) && s[i] != sign }, holds = { (i: Int) in s.indices.contains(i) && !s[i].isWhitespace && s[i] != sign }
    var start = s.startIndex, i = start, inner = way; turn(&inner)
    while i < s.endIndex {
        guard s[i] == sign, stands(i), free(i - 1), holds(i + n), let j = (i + n + 1..<max(i + n + 1, min(s.endIndex, i + 1500))).first(where: { s[$0] == sign && stands($0) && holds($0 - 1) && free($0 + n) }) else { i += 1; continue }
        if s[i + n..<j].contains(where: { word($0) || own($0) != nil }) { out += pairs(s[start..<i], way, held, from + 1) + pairs(s[i + n..<j], inner, held, from + 1); start = j + n }
        i = j + n
    }
    return out + pairs(s[start...], way, held, from + 1)
}
private func cells(_ line: String) -> [String] {
    var t = line.trimmingCharacters(in: .whitespaces); if t.hasPrefix("|") { t.removeFirst() }; if t.hasSuffix("|") && !t.hasSuffix("\\|") { t.removeLast() }
    return t.replacingOccurrences(of: "\\|", with: "\u{1}").components(separatedBy: "|").map { $0.replacingOccurrences(of: "\u{1}", with: "|").trimmingCharacters(in: .whitespaces) }
}

/// The words of an intent, line by line. `few`: in a chat, where a line is somebody's own way of writing, only a list and its words are read so
func paras(_ text: String, few: Bool = false) -> [Para] {
    let rows = text.replacingOccurrences(of: "\t", with: "    ").components(separatedBy: "\n"), fences = rows.indices.filter { let t = rows[$0].trimmingCharacters(in: .whitespaces); return t.hasPrefix("```") || t.hasPrefix("~~~") }
    var out: [Para] = [], ins: [Int] = [], i = 0      // (ins: how far in the lists stand that go on)
    while i < rows.count {
        if let f = fences.firstIndex(of: i), f % 2 == 0, f + 1 < fences.count { out.append(Para(kind: .code, bits: [Bit(says: rows[(i + 1)..<fences[f + 1]].joined(separator: "\n"), code: true)])); ins = []; i = fences[f + 1] + 1; continue }
        if !few, i + 1 < rows.count, rows[i].contains("|"), rows[i + 1].contains("-"), rows[i + 1].wholeMatch(of: bar) != nil, cells(rows[i]).count == cells(rows[i + 1]).count {
            let wide = cells(rows[i]).count; var to = i + 2; while to < rows.count, rows[to].contains("|") { to += 1 }
            out.append(Para(kind: .table, rows: ([rows[i]] + rows[(i + 2)..<to]).map { let c = cells($0); return (0..<wide).map { $0 < c.count ? bits(c[$0]) : [] } })); ins = []; i = to; continue
        }
        let line = rows[i], t = line.trimmingCharacters(in: .whitespaces), into = line.prefix { $0 == " " }.count; i += 1
        if !few, t.wholeMatch(of: across) != nil { out.append(Para(kind: .rule)); ins = [] }
        else if let m = t.wholeMatch(of: entry) {
            while let last = ins.last, last > into { ins.removeLast() }; if ins.last.map({ into > $0 + 1 }) ?? true { ins.append(into) }
            let ticks = String(m.2).wholeMatch(of: box), n = m.1.dropLast(); out.append(Para(kind: .item, bits: bits(String(ticks?.2 ?? m.2)), deep: ins.count - 1, sign: ticks.map { $0.1 == " " ? "☐" : "☑" } ?? (n.isEmpty ? "•" : n + ".")))
        }
        else if !few, let m = t.wholeMatch(of: heading) { out.append(Para(kind: .head, bits: bits(String(m.2)), deep: m.1.count)); ins = [] }
        else if !few, t.hasPrefix(">") { out.append(Para(kind: .quote, bits: bits(t.dropFirst().trimmingCharacters(in: .whitespaces)))); ins = [] }
        else if !ins.isEmpty, !t.isEmpty, into > 1 { out.append(Para(kind: .item, bits: bits(t), deep: ins.count - 1)) }      // (a line that stands in under its entry goes on with it)
        else { out.append(Para(bits: bits(line))); ins = [] }
    }
    return out
}
/// a line in plain words, as a title stands in a list
func plain(_ line: String) -> String { let t = line.trimmingCharacters(in: .whitespaces); return bits(t.hasPrefix("#") ? t.wholeMatch(of: heading).map { String($0.2) } ?? t : t).map(\.says).joined() }
/// what is shown before all of it is asked for
func begins(_ all: [Para], _ most: Int = 260) -> [Para] { var n = 0; return Array(all.prefix(6).prefix { p in defer { n += p.bits.reduce(0) { $0 + $1.says.count } }; return n < most }) }
