// The copy of Mench on this phone. It can be thrown away and made again from Mench. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/** The three tables of what is active, as Mench itself has them; `did`, what was done here and is still to be sent, each as the interaction it will be; `said`, what the site said beside them; and `pages`, those it made of what Mench holds,
    as they were shown last (Pages.kt) */
class Store(context: Context) : SQLiteOpenHelper(context, "mench.db", null, 2) {
    override fun onCreate(db: SQLiteDatabase) = listOf(
        "CREATE TABLE active_intents (id INTEGER PRIMARY KEY, version INTEGER, creator INTEGER, time TEXT, hashtag TEXT, body TEXT, stamp TEXT)",
        "CREATE TABLE active_entities (id INTEGER PRIMARY KEY, version INTEGER, handle TEXT, name TEXT, cover TEXT, bio TEXT, next TEXT, zone TEXT, stamp TEXT)",
        "CREATE TABLE active_links (kind TEXT, of INTEGER, place INTEGER, id INTEGER, type INTEGER, entity_in INTEGER, entity_out INTEGER, intent_in INTEGER, intent_out INTEGER, num INTEGER, value TEXT, time TEXT, PRIMARY KEY (kind, of, place))",
        "CREATE TABLE did (key INTEGER PRIMARY KEY AUTOINCREMENT, interaction TEXT NOT NULL)",
        "CREATE TABLE said (name TEXT PRIMARY KEY, value TEXT)", PAGES,
    ).forEach(db::execSQL)

    override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) { if (from < 2) db.execSQL(PAGES) }

    private fun <T> rows(sql: String, read: (Cursor) -> T): List<T> = readableDatabase.rawQuery(sql, null).use { c -> generateSequence { if (c.moveToNext()) read(c) else null }.toList() }
    private fun Cursor.text(i: Int) = getString(i) ?: ""

    private fun links(kind: String): Map<Long, List<Link>> = rows("SELECT of, id, type, entity_in, entity_out, intent_in, intent_out, num, value, time FROM active_links WHERE kind = '$kind' ORDER BY of, place") {
        it.getLong(0) to Link(it.getLong(1), it.getLong(2), it.getLong(3), it.getLong(4), it.getLong(5), it.getLong(6), if (it.isNull(7)) null else it.getLong(7), if (it.isNull(8)) null else it.getString(8), it.text(9))
    }.groupBy({ it.first }, { it.second })

    fun intents(): Map<Long, Intent> { val l = links("intent"); return rows("SELECT id, version, creator, time, hashtag, body, stamp FROM active_intents") { Intent(it.getLong(0), it.getLong(1), it.getLong(2), it.text(3), it.text(4), it.text(5), l[it.getLong(0)] ?: emptyList(), it.text(6)) }.associateBy { it.id } }
    fun entities(): Map<Long, Entity> { val l = links("entity"); return rows("SELECT id, version, handle, name, cover, bio, next, zone, stamp FROM active_entities") { Entity(it.getLong(0), it.getLong(1), it.text(2), it.text(3), it.text(4), it.text(5), l[it.getLong(0)] ?: emptyList(), it.text(8), it.text(6), it.text(7)) }.associateBy { it.id } }

    fun said(name: String): String = rows("SELECT value FROM said WHERE name = '$name'") { it.text(0) }.firstOrNull() ?: ""
    fun say(name: String, value: String, db: SQLiteDatabase = writableDatabase) { db.insertWithOnConflict("said", null, ContentValues().apply { put("name", name); put("value", value) }, SQLiteDatabase.CONFLICT_REPLACE) }

    /** What the site answered: the rows that differ take the place of what stood here, and what is to be held no longer goes */
    fun take(answer: Obj) = change { db ->
        fun put(table: String, kind: String, o: Obj, vararg fields: String) {
            val id = o["id"].long(); db.insertWithOnConflict(table, null, ContentValues().apply { put("id", id); put("version", o["version"].long()); for (f in fields) put(f, if (f == "creator") o[f].long().toString() else o[f].text()) }, SQLiteDatabase.CONFLICT_REPLACE)
            db.delete("active_links", "kind = ? AND of = ?", arrayOf(kind, id.toString()))
            o["links"].list().map(World::link).forEachIndexed { i, l -> db.insert("active_links", null, ContentValues().apply { put("kind", kind); put("of", id); put("place", i); put("id", l.id); put("type", l.type); put("entity_in", l.entityIn); put("entity_out", l.entityOut); put("intent_in", l.intentIn); put("intent_out", l.intentOut); put("num", l.num); put("value", l.value); put("time", l.time) }) }
        }
        for (p in answer["intents"].list()) put("active_intents", "intent", p.obj(), "creator", "time", "hashtag", "body", "stamp")
        for (u in answer["entities"].list()) put("active_entities", "entity", u.obj(), "handle", "name", "cover", "bio", "next", "zone", "stamp")
        for ((table, kind, name) in listOf(Triple("active_intents", "intent", "intents"), Triple("active_entities", "entity", "entities"))) for (id in answer["gone"].obj()[name].longs()) {
            db.delete(table, "id = ?", arrayOf(id.toString())); db.delete("active_links", "kind = ? AND of = ?", arrayOf(kind, id.toString()))
        }
        say("app", Json.write(answer.filterKeys { it !in setOf("intents", "entities", "gone", "words", "ok", "more") }), db)
        (answer["words"] as? Map<*, *>)?.let { say("words", Json.write(it), db); say("wordsof", answer["said"].text(), db) }
        say("mark", answer["mark"].text(), db)
    }
    /** a photo of this phone that is on Mench by now: an entity under Images, as the site will say it itself with what it answers next */
    fun photo(id: Long, url: String, keys: Obj) = change { db ->
        db.insertWithOnConflict("active_entities", null, ContentValues().apply { put("id", id); put("version", 0); put("cover", url); put("stamp", "") }, SQLiteDatabase.CONFLICT_REPLACE); db.delete("active_links", "kind = 'entity' AND of = ?", arrayOf(id.toString()))
        db.insert("active_links", null, ContentValues().apply { put("kind", "entity"); put("of", id); put("place", 0); put("id", 0); put("type", keys["include"].long()); put("entity_in", keys["image"].long()); put("entity_out", id); put("intent_in", 0); put("intent_out", 0) })
    }
    /** what this phone has of each row, for the site to tell what differs: { a number: its stamp } */
    fun has(): Obj = mapOf("intents" to stamps("active_intents"), "entities" to stamps("active_entities"))
    private fun stamps(table: String) = rows("SELECT id, stamp FROM $table") { it.getLong(0).toString() to it.text(1) }.toMap()

    fun did(): List<Did> = rows("SELECT key, interaction FROM did ORDER BY key") { Did.read(Json.read(it.getString(1)).obj()).copy(key = it.getLong(0)) }
    fun add(d: Did): Did { val key = writableDatabase.insert("did", null, ContentValues().apply { put("interaction", Json.write(d.kept())) }); return d.copy(key = key) }
    fun put(d: Did) { writableDatabase.update("did", ContentValues().apply { put("interaction", Json.write(d.kept())) }, "key = ?", arrayOf(d.key.toString())) }
    fun drop(keys: List<Long>) = change { db -> for (k in keys) db.delete("did", "key = ?", arrayOf(k.toString())) }
    fun clear() = change { db -> for (t in listOf("active_intents", "active_entities", "active_links", "did", "said", "pages")) db.delete(t, null, null) }

    /** a page as it was shown last, by its address. `how`: how it stood, where the site said so as it asked for it to be read ahead. Of very many the ones that were not opened for longest go */
    fun page(at: String): Obj? = readableDatabase.rawQuery("SELECT page FROM pages WHERE at = ?", arrayOf(at)).use { c -> if (c.moveToNext()) Json.read(c.getString(0)).obj() else null }
    fun pages(): Map<String, String> = rows("SELECT at, how FROM pages") { it.text(0) to it.text(1) }.toMap()
    fun page(at: String, page: Obj, how: String?) = change { db ->
        val row = ContentValues().apply { put("at", at); if (how != null) put("how", how); put("time", System.currentTimeMillis()); put("page", Json.write(page)) }      // (no `how`: what it is read ahead by stays as it was)
        if (how == null) db.update("pages", row, "at = ?", arrayOf(at)) else db.insertWithOnConflict("pages", null, row, SQLiteDatabase.CONFLICT_REPLACE)
        db.execSQL("DELETE FROM pages WHERE at NOT IN (SELECT at FROM pages ORDER BY time DESC LIMIT 300)")
    }

    private fun change(work: (SQLiteDatabase) -> Unit) { val db = writableDatabase; db.beginTransaction(); try { work(db); db.setTransactionSuccessful() } finally { db.endTransaction() } }
    private companion object { const val PAGES = "CREATE TABLE pages (at TEXT PRIMARY KEY, how TEXT, time INTEGER, page TEXT)" }
}
