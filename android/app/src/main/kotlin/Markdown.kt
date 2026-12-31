// Markdown in the words of an intent, read as the site reads it (page/markdown.js): what only looks like it stays as it was typed. What Mench is, in full: https://mench.com/about
package com.mench.phone

/** some words of a line: how they stand, and what opens with them */
data class Bit(val says: String, val to: String = "", val bold: Boolean = false, val slant: Boolean = false, val gone: Boolean = false, val code: Boolean = false)
/** one line as it is read. `sign`: what stands before an entry of a list; `deep`: how far in it stands, or how small a heading is; `rows`: those of a table, the first is its head */
data class Para(val kind: Kind = Kind.words, val bits: List<Bit> = emptyList(), val deep: Int = 0, val sign: String = "", val rows: List<List<List<Bit>>> = emptyList()) { enum class Kind { words, head, item, quote, rule, code, table } }

private class Mark(val sign: Char, val n: Int, val way: (Bit) -> Bit)
private val MARKS = listOf(Mark('*', 3) { it.copy(bold = true, slant = true) }, Mark('*', 2) { it.copy(bold = true) }, Mark('_', 2) { it.copy(bold = true) }, Mark('~', 2) { it.copy(gone = true) }, Mark('*', 1) { it.copy(slant = true) }, Mark('_', 1) { it.copy(slant = true) })
// what is put aside before a mark is looked for: code, a sign with \ before it, a link, an address
private val ASIDE = Regex("""(`+)([^`]|[^`].*?[^`])\1(?!`)|\\([\\`*_~\[\]()#>.|\-])|!?\[([^\]\[\n]{1,400})\]\(((?:https?://|/(?!/))[^\s()<>"]*(?:\([^\s()<>"]*\)[^\s()<>"]*)*)(?:[ \t]+"[^"]*")?\)|((?:https?://|www\.)[^\s<>"]*[^\s<>".,;:!?)\]}])""")
private val ENTRY = Regex("""([-*+•]|\d{1,3}[.)])[ \t]+(\S.*)"""); private val BOX = Regex("""\[([ xX])\][ \t]+(\S.*)"""); private val HEADING = Regex("""(#{1,6})[ \t]+(\S.*?)(?:[ \t]+#+)?"""); private val ACROSS = Regex("""(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,}"""); private val BAR = Regex("""\s*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)+\|?\s*""")
private const val OWN = 0xE000

/** A line in its pieces */
fun bits(line: String): List<Bit> {
    if (line.length >= 4000 || line.none { it in "*_~`\\" } && "](" !in line && "http" !in line && "www." !in line) return if (line.isEmpty()) emptyList() else listOf(Bit(line))
    val held = ArrayList<List<Bit>>(); val out = StringBuilder(); var at = 0
    for (m in ASIDE.findAll(line).take(6000)) { val (_, code, sign, says, to, web) = m.destructured; out.append(line, at, m.range.first).append((OWN + held.size).toChar()); at = m.range.last + 1
        held.add(when { code.isNotEmpty() -> listOf(Bit(code.trim().ifEmpty { code }, code = true)); sign.isNotEmpty() -> listOf(Bit(sign)); says.isNotEmpty() -> bits(says).map { it.copy(to = to) }
            else -> listOf(Bit(web.replace(Regex("^https?://(www\\.)?"), ""), if (web.startsWith("www")) "https://$web" else web)) }) }      // (it is read without its https://)
    return pairs(out.append(line, at, line.length).toString(), Bit(""), held, 0)
}
// what pairs of marks stand around: each outside a word, and around one
private fun pairs(s: String, way: Bit, held: List<List<Bit>>, from: Int): List<Bit> {
    val out = ArrayList<Bit>(); fun own(c: Char) = held.getOrNull(c.code - OWN)
    if (from == MARKS.size) {
        val b = StringBuilder(); fun put() { if (b.isNotEmpty()) out.add(way.copy(says = b.toString())); b.clear() }
        for (c in s) { val h = own(c); if (h == null) b.append(c) else { put(); h.forEach { out.add(it.copy(bold = it.bold || way.bold, slant = it.slant || way.slant, gone = it.gone || way.gone)) } } }; put(); return out
    }
    val m = MARKS[from]; val sign = m.sign; val n = m.n
    fun stands(i: Int) = i + n <= s.length && (i until i + n).all { s[it] == sign }
    fun free(i: Int) = i !in s.indices || !s[i].isLetterOrDigit() && s[i] != sign
    fun holds(i: Int) = i in s.indices && !s[i].isWhitespace() && s[i] != sign
    var start = 0; var i = 0
    while (i < s.length) {
        val j = if (s[i] == sign && stands(i) && free(i - 1) && holds(i + n)) (i + n + 1 until minOf(s.length, i + 1500)).firstOrNull { s[it] == sign && stands(it) && holds(it - 1) && free(it + n) } else null
        if (j == null) { i++; continue }
        if (s.substring(i + n, j).any { it.isLetterOrDigit() || own(it) != null }) { out += pairs(s.substring(start, i), way, held, from + 1); out += pairs(s.substring(i + n, j), m.way(way), held, from + 1); start = j + n }
        i = j + n
    }
    return out + pairs(s.substring(start), way, held, from + 1)
}
private fun cells(line: String) = line.trim().removePrefix("|").let { if (it.endsWith("|") && !it.endsWith("\\|")) it.dropLast(1) else it }.replace("\\|", "\u0001").split('|').map { it.replace('\u0001', '|').trim() }

/** The words of an intent, line by line. `few`: in a chat, where a line is somebody's own way of writing, only a list and its words are read so */
fun paras(text: String, few: Boolean = false): List<Para> {
    val rows = text.replace("\t", "    ").split('\n'); val fences = rows.indices.filter { val t = rows[it].trim(); t.startsWith("```") || t.startsWith("~~~") }
    val out = ArrayList<Para>(); val ins = ArrayList<Int>(); var i = 0      // (ins: how far in the lists stand that go on)
    while (i < rows.size) {
        val f = fences.indexOf(i); if (f >= 0 && f % 2 == 0 && f + 1 < fences.size) { out.add(Para(Para.Kind.code, listOf(Bit(rows.subList(i + 1, fences[f + 1]).joinToString("\n"), code = true)))); ins.clear(); i = fences[f + 1] + 1; continue }
        if (!few && i + 1 < rows.size && '|' in rows[i] && '-' in rows[i + 1] && BAR.matches(rows[i + 1]) && cells(rows[i]).size == cells(rows[i + 1]).size) {
            val wide = cells(rows[i]).size; var to = i + 2; while (to < rows.size && '|' in rows[to]) to++
            out.add(Para(Para.Kind.table, rows = (listOf(rows[i]) + rows.subList(i + 2, to)).map { r -> val c = cells(r); (0 until wide).map { bits(c.getOrElse(it) { "" }) } })); ins.clear(); i = to; continue
        }
        val line = rows[i]; val t = line.trim(); val into = line.takeWhile { it == ' ' }.length; i++; val entry = ENTRY.matchEntire(t); val head = if (few) null else HEADING.matchEntire(t)
        when {
            !few && ACROSS.matches(t) -> { out.add(Para(Para.Kind.rule)); ins.clear() }
            entry != null -> {
                while (ins.isNotEmpty() && ins.last() > into) ins.removeAt(ins.size - 1); if (ins.isEmpty() || into > ins.last() + 1) ins.add(into)
                val (sign, says) = entry.destructured; val box = BOX.matchEntire(says); out.add(Para(Para.Kind.item, bits(box?.groupValues?.get(2) ?: says), ins.size - 1, if (box != null) (if (box.groupValues[1] == " ") "☐" else "☑") else if (sign.length < 2) "•" else sign.dropLast(1) + "."))
            }
            head != null -> { out.add(Para(Para.Kind.head, bits(head.groupValues[2]), head.groupValues[1].length)); ins.clear() }
            !few && t.startsWith(">") -> { out.add(Para(Para.Kind.quote, bits(t.drop(1).trim()))); ins.clear() }
            ins.isNotEmpty() && t.isNotEmpty() && into > 1 -> out.add(Para(Para.Kind.item, bits(t), ins.size - 1))      // (a line that stands in under its entry goes on with it)
            else -> { out.add(Para(bits = bits(line))); ins.clear() }
        }
    }
    return out
}
/** a line in plain words, as a title stands in a list */
fun plain(line: String): String { val t = line.trim(); return bits(if (t.startsWith("#")) HEADING.matchEntire(t)?.groupValues?.get(2) ?: t else t).joinToString("") { it.says } }
/** what is shown before all of it is asked for */
fun begins(all: List<Para>, most: Int = 260): List<Para> { var n = 0; return all.take(6).takeWhile { p -> (n < most).also { n += p.bits.sumOf { it.says.length } } } }
