// What the site and a phone say to each other, read and written. What Mench is, in full: https://mench.com/about
package com.mench.phone

typealias Obj = Map<String, Any?>

/** JSON as maps, lists, texts, whole numbers (Long), others (Double), true, false and null */
object Json {
    fun read(text: String): Any? = Reader(text).run { val v = value(); space(); if (at < text.length) wrong(); v }

    fun write(v: Any?): String = StringBuilder().also { put(it, v) }.toString()

    private fun put(out: StringBuilder, v: Any?) {
        when (v) {
            null -> out.append("null")
            is String -> quoted(out, v)
            is Map<*, *> -> { out.append('{'); v.entries.forEachIndexed { i, (k, x) -> if (i > 0) out.append(','); quoted(out, k.toString()); out.append(':'); put(out, x) }; out.append('}') }
            is Iterable<*> -> { out.append('['); v.forEachIndexed { i, x -> if (i > 0) out.append(','); put(out, x) }; out.append(']') }
            else -> out.append(v.toString())
        }
    }

    private fun quoted(out: StringBuilder, s: String) {
        out.append('"')
        for (c in s) when {
            c == '"' || c == '\\' -> out.append('\\').append(c)
            c == '\n' -> out.append("\\n")
            c < ' ' || c == '\u2028' || c == '\u2029' -> out.append("\\u%04x".format(c.code))
            else -> out.append(c)
        }
        out.append('"')
    }

    private class Reader(val text: String) {
        var at = 0
        fun wrong(): Nothing = throw IllegalArgumentException("not JSON at $at")
        fun space() { while (at < text.length && text[at] <= ' ') at++ }
        fun value(): Any? {
            space(); if (at >= text.length) wrong()
            return when (val c = text[at]) {
                '{' -> { at++; val out = LinkedHashMap<String, Any?>(); space(); if (peek('}')) return out
                    while (true) { space(); val k = string(); space(); need(':'); out[k] = value(); space(); if (peek('}')) return out; need(',') } }
                '[' -> { at++; val out = ArrayList<Any?>(); space(); if (peek(']')) return out
                    while (true) { out.add(value()); space(); if (peek(']')) return out; need(',') } }
                '"' -> string()
                't' -> word("true", true); 'f' -> word("false", false); 'n' -> word("null", null)
                else -> if (c == '-' || c.isDigit()) number() else wrong()
            }
        }
        fun peek(c: Char): Boolean { if (at < text.length && text[at] == c) { at++; return true }; return false }
        fun need(c: Char) { if (!peek(c)) wrong() }
        fun word(w: String, v: Any?): Any? { if (!text.startsWith(w, at)) wrong(); at += w.length; return v }
        fun number(): Any {
            val from = at; while (at < text.length && (text[at].isDigit() || text[at] in "+-.eE")) at++
            val s = text.substring(from, at); return s.toLongOrNull() ?: s.toDoubleOrNull() ?: wrong()
        }
        fun string(): String {
            need('"'); val out = StringBuilder()
            while (true) {
                if (at >= text.length) wrong()
                when (val c = text[at++]) {
                    '"' -> return out.toString()
                    '\\' -> when (val e = text[at++]) {
                        'n' -> out.append('\n'); 't' -> out.append('\t'); 'r' -> out.append('\r'); 'b' -> out.append('\b'); 'f' -> out.append('\u000c')
                        'u' -> { out.append(text.substring(at, at + 4).toInt(16).toChar()); at += 4 }
                        else -> out.append(e)
                    }
                    else -> out.append(c)
                }
            }
        }
    }
}

@Suppress("UNCHECKED_CAST") fun Any?.obj(): Obj = this as? Obj ?: emptyMap()
fun Any?.list(): List<Any?> = this as? List<Any?> ?: emptyList()
fun Any?.long(): Long = (this as? Number)?.toLong() ?: (this as? String)?.toLongOrNull() ?: 0L
fun Any?.longs(): List<Long> = list().map { it.long() }
fun Any?.text(): String = this as? String ?: ""
