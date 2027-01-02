// The app as it stands: what this phone holds, what waits to be sent, and when the site was reached. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.io.File
import java.io.IOException
import java.time.Instant
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

object Phone {
    lateinit var store: Store private set
    lateinit var site: Site private set
    lateinit var context: Context private set
    /** the photos that were taken here, until they are on Mench */
    val photos get() = File(context.filesDir, "photos").apply { mkdirs() }
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    var world by mutableStateOf<World?>(null); private set
    /** what somebody did and the site did not take */
    var refused by mutableStateOf(emptyList<Did>()); private set
    var words by mutableStateOf<Map<String, String>>(emptyMap()); private set
    var look by mutableStateOf(Look()); private set
    var called by mutableStateOf(""); private set
    var signed by mutableStateOf(false); private set
    var signal by mutableStateOf(true); private set
    /** when the site was reached last, in milliseconds */
    var at by mutableLongStateOf(0L); private set
    var began by mutableStateOf(false); private set
    /** what keeps this phone from ringing before a task, where something does (Reminders.mute) */
    var mute by mutableStateOf(""); private set
    private var last = 0L
    private var moves = 0L

    fun start(context: Context, address: String = BuildConfig.SITE) {
        if (began && site.address == address) return
        this.context = context.applicationContext; store = Store(this.context); site = Site(this.context, address); began = true
        bare(); dress(store.said("site"), store.said("words"))
        signed = site.signedIn; at = store.said("at").toLongOrNull() ?: 0L; last = store.did().lastOrNull()?.at?.let { Instant.parse(it).toEpochMilli() } ?: 0L
        scope.launch { again() }
    }
    /** what the site is called and wears, its words, and what it has open for whoever has no account, for the page where somebody signs in */
    private suspend fun greet() { try { val r = withContext(Dispatchers.IO) { site.get("/api/phone/site") }; if (r["site"] != null) { val s = Json.write(r["site"]); val w = Json.write(r["words"]); store.say("site", s); store.say("words", w); dress(s, w) }; signal = true } catch (e: IOException) { signal = false } catch (e: Refused) { } }
    /** what the app was made with, until the site has said it anew */
    private fun bare() { val own = { name: String -> try { context.assets.open(name).use { it.readBytes().decodeToString() } } catch (e: IOException) { "" } }; dress(own("site.json"), own("words.json")) }
    private fun dress(site: String, words: String) {
        if (words.isNotEmpty()) this.words = Json.read(words).obj().mapValues { it.value.text() }
        if (site.isNotEmpty()) { val s = Json.read(site).obj(); called = s["name"].text(); look = Look.of(s) }
    }
    /** a word of the app, as Mench has it today, with what stands in its {} */
    fun say(key: String, vararg v: Any): String { var i = 0; return (words[key] ?: key).replace(Regex("\\{\\}")) { v.getOrNull(i++)?.toString() ?: "" } }

    /** the copy is too old to be shown: a right that was taken back could not have reached this phone */
    val old get() = world?.let { System.currentTimeMillis() - at > it.held.number("shows", 3) * 86400000 } == true

    /** what the screens show changes on the phone's main thread alone, whoever asks for it: a screen, or the work that is done while the app is closed */
    private suspend fun <T> shown(work: suspend CoroutineScope.() -> T): T = withContext(Dispatchers.Main, work)

    /** reads the copy again, with what was done here laid over it */
    suspend fun again() = shown {
        val made = withContext(Dispatchers.Default) { val app = store.said("app"); if (app.isEmpty()) null else World(Held(Json.read(app).obj()), store.intents(), store.entities(), store.did().filter { it.trouble.isEmpty() }) }
        refused = store.did().filter { it.trouble.isNotEmpty() }; world = made; if (made != null) Reminders.set(context, made); mute = Reminders.mute(context); Widget.draw(context)
    }

    /* ---------- what somebody does ---------- */
    /** something was done: it holds here at once, and goes to Mench as soon as the site is reached */
    fun did(d: Did) {
        // (each has a moment of its own: by it Mench knows one that is sent twice)
        last = maxOf(System.currentTimeMillis(), last + 1); store.add(d.copy(at = Instant.ofEpochMilli(last).toString().let { if (it.length == 20) it.dropLast(1) + ".000Z" else it }))
        scope.launch { again(); sync() }; Sync.soon(context)
    }
    fun dismiss(d: Did) { store.drop(listOf(d.key)); d.photos.forEach { File(it).delete() }; scope.launch { again() } }
    /** once more, as it is meant now: what somebody else did meanwhile is known by then */
    fun retry(d: Did) { store.drop(listOf(d.key)); did(d.copy(key = 0, trouble = "")) }
    /** what waits here, those the site did not take among them */
    fun waiting(): List<Did> = store.did()

    /* ---------- the site ---------- */
    private val one = Mutex()
    /** Sends what waits, in the order it was done, and reads what changed. True where the site was reached and nothing waits any more */
    suspend fun sync(): Boolean = exchanged().also { if (it) Pages.ahead() }
    private suspend fun exchanged(): Boolean = shown { one.withLock {
        if (!site.signedIn) { signed = false; return@shown false }
        val done = try { withContext(Dispatchers.IO) { send() && read() }.also { signal = true } } catch (e: IOException) { signal = false; false } catch (e: Refused) { signal = true; false }
        signed = site.signedIn; if (!signed) leave(); done
    } }
    private suspend fun send(): Boolean {
        while (true) {
            val all = store.did().filter { it.trouble.isEmpty() }; if (all.isEmpty()) return true
            val keys = Json.read(store.said("app")).obj()["keys"].obj(); val mention = keys["mention"].long()
            // the photos first: what they belong to names them by their numbers on Mench
            val d = all.first(); if (d.photos.isNotEmpty()) {
                val path = d.photos.first(); val file = File(path)
                val id = if (!file.exists()) 0 else try { site.send(file).let { r -> val n = r["id"].long(); val url = r["url"].text(); if (n > 0 && url.isNotEmpty()) { Pictures.keep(url, file); store.photo(n, url, keys) }; n } } catch (e: Refused) { store.put(d.copy(trouble = e.message ?: "")); again(); continue }
                store.put(d.copy(photos = d.photos.drop(1), sent = d.sent + listOf(id).filter { it > 0 })); again(); file.delete(); continue
            }
            val batch = all.takeWhile { it.photos.isEmpty() }.take(100); val said = site.post("/api/phone/write", mapOf("did" to batch.map { it.toSend(mention) }), d.app)["did"].list()
            val gone = ArrayList<Long>(); var wait = false
            batch.zip(said) { b, r -> val o = r.obj(); if (o["ok"] == true) gone.add(b.key) else if (o["again"] == true) wait = true else store.put(b.copy(trouble = o["error"].text().ifEmpty { say("retry") })) }
            Pages.after(batch.filter { it.key in gone }); store.drop(gone); moves++; if (wait || said.size < batch.size) return false
        }
    }
    private suspend fun read(): Boolean {
        var body: Obj = mapOf("mark" to store.said("mark"), "words" to store.said("wordsof")); var rounds = 0
        while (rounds++ < 40) {
            val r = site.post("/api/phone/read", body)
            if (r["ask"] == true) { body = mapOf("mark" to store.said("mark"), "words" to store.said("wordsof"), "has" to store.has()); continue }
            val then = System.currentTimeMillis(); store.say("at", then.toString()); if (r["words"] != null) store.say("words", Json.write(r["words"]))
            if (r["same"] != true) { store.take(r); store.say("site", Json.write(r["site"])) } else if (r["words"] != null) store.say("wordsof", r["said"].text())
            if (r["more"].long() > 0) { body = mapOf("has" to store.has(), "words" to store.said("wordsof")); continue }
            shown { at = then; dress(store.said("site"), store.said("words")); again() }; return true
        }
        return false
    }
    /** while the app is open: the site is asked for its pulse, which costs nothing, and for what changed once it moved */
    suspend fun listen() = shown {
        var pulse = ""; again(); if (!site.signedIn) greet(); sync()
        while (true) {
            delay(20000); if (!site.signedIn) continue
            val now = try { withContext(Dispatchers.IO) { site.get("/api/pulse")["v"].toString() } } catch (e: Exception) { signal = e is Refused; continue }
            // (Mench moves all day long, and mostly elsewhere: what is new is read once a minute, and at each beat while a conversation is open)
            val due = Way.pages.lastOrNull() is Page.Chat || System.currentTimeMillis() - at >= 60000
            if ((now != pulse && due) || !signal || waiting().any { it.trouble.isEmpty() }) { pulse = now; sync() }
        }
    }

    /* ---------- who it is ---------- */
    suspend fun code(contact: String): Pair<String, String> = ask { site.post("/api/login/start", mapOf("contact" to contact, "by" to if (contact.contains('@')) "email" else "text")) }.let { (r, no) -> (r["ticket"].text()) to no }
    /** '' once somebody is signed in, and otherwise why not. Whoever has no account says their name first, on a site that takes them in by themselves: `newcomer` is given the pass for that, and what they may be called */
    suspend fun enter(contact: String, code: String, ticket: String, newcomer: (String, String) -> Unit): String = shown {
        val (r, no) = ask { site.post("/api/login/verify", mapOf("contact" to contact, "code" to code, "ticket" to ticket)) }
        if (no.isNotEmpty()) no else if (r["fresh"] == true && look.joins) { newcomer(r["ticket"].text(), r["suggest"].text()); "" } else inside(r["fresh"] != true)
    }
    suspend fun join(name: String, pass: String): String = shown { val (_, no) = ask { site.post("/api/signup", mapOf("ticket" to pass, "name" to name)) }; if (no.isNotEmpty()) no else inside(true) }
    private suspend fun inside(known: Boolean): String = if (!known || !site.signedIn) say("notyours") else { signed = true; sync(); "" }
    private suspend fun ask(what: () -> Obj): Pair<Obj, String> = try { withContext(Dispatchers.IO) { what() }.let { r -> r to if (r["ok"] == false) r["error"].text() else "" } } catch (e: Refused) { emptyMap<String, Any?>() to (e.message ?: "") } catch (e: IOException) { emptyMap<String, Any?>() to say("nosignal") }
    /** What stands about erasing whoever is signed in: what is said of it, and the word that asks for it or takes it back ("" for none). `press`: the one that was pressed. The site decides it (apps/7663199.erase.js) */
    suspend fun erasing(press: String = ""): Pair<String, String> {
        val own = world?.let { it.entities[it.held.me]?.handle } ?: ""; val at = "@$own"; val day = { v: Any? -> v.text().let { d -> try { java.time.LocalDate.parse(d).format(java.time.format.DateTimeFormatter.ofLocalizedDate(java.time.format.FormatStyle.LONG)) } catch (e: Exception) { d } } }
        if (press.isNotEmpty()) ask { site.post("/api/mydata/erase", mapOf("entity" to own) + if (press == "eraseback") "back" to true else "confirm" to own) }.second.let { if (it.isNotEmpty()) return it to "" }
        val (r, no) = ask { site.get("/api/mydata/erase?entity=$own") }; if (no.isNotEmpty()) return no to ""
        r["asked"].obj()["day"]?.let { return say("eraseday", at, day(it)) to "eraseback" }; r["waits"].obj()["day"]?.let { return say("erasewaits", day(it)) to "eraseback" }
        val why = r["why"].list().map { it.text() }; if (why.isNotEmpty()) return (listOf(say("erasefirst")) + why).joinToString("\n") to ""
        return (if (r["needsYes"] == true) say("erasesays", r["wait"].long(), at) else say("erasenow", at, day(r["day"]))) to "erase"
    }
    fun has(word: String) = word in words
    fun signOut() { scope.launch { withContext(Dispatchers.IO) { try { site.post("/api/logout", emptyMap()) } catch (e: Exception) { } }; site.forget(); leave() } }
    /** nothing of Mench stays on this phone once nobody is signed in */
    private suspend fun leave() = shown { withContext(Dispatchers.IO) { store.clear(); photos.deleteRecursively(); Pictures.clear() }; Pages.clear(); Way.pages.clear(); Way.app = 0; world = null; at = 0; signed = false; bare(); Reminders.clear(context); Widget.draw(context); scope.launch { greet() } }
}
