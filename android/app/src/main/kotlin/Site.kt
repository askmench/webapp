// How the app speaks to its site: signing in, the three addresses for phones, and photos. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.content.Context
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

/** The site answered, and said no */
class Refused(val status: Int, message: String) : Exception(message)

class Site(context: Context, val address: String) {
    // the cookies somebody is signed in with, where no other app of this phone reads them
    private val kept = context.getSharedPreferences("session", Context.MODE_PRIVATE)
    val signedIn get() = kept.contains("mench_session")
    fun forget() { kept.edit().remove("mench_session").commit() }

    private fun open(path: String, method: String) = (URL(address + path).openConnection() as HttpURLConnection).apply {
        requestMethod = method; connectTimeout = 15000; readTimeout = 40000; useCaches = false
        setRequestProperty("accept-encoding", "gzip"); setRequestProperty("user-agent", "Mench for Android")
        cookie().takeIf { it.isNotEmpty() }?.let { setRequestProperty("cookie", it) }
    }
    private fun cookie() = kept.all.entries.joinToString("; ") { it.key + "=" + it.value }
    /** what the player of this phone asks the site for a film with: it opens for whoever may see it */
    fun asks(): Map<String, String> = cookie().let { if (it.isEmpty()) emptyMap() else mapOf("cookie" to it) }
    private fun HttpURLConnection.cookies() = headerFields.filterKeys { it.equals("set-cookie", true) }.values.flatten().forEach { line ->
        val (name, value) = line.substringBefore(';').split('=', limit = 2).let { it[0].trim() to it.getOrElse(1) { "" } }
        if (name.startsWith("mench_")) kept.edit().apply { if (value.isEmpty() || line.contains("max-age=0", true)) remove(name) else putString(name, value) }.commit()
    }
    private fun HttpURLConnection.answer(): Obj {
        val status = responseCode; cookies()
        val said = (if (status < 400) inputStream else errorStream)?.let { if (contentEncoding == "gzip") GZIPInputStream(it) else it }?.use { it.readBytes().decodeToString() } ?: ""
        val o = try { Json.read(said).obj() } catch (e: IllegalArgumentException) { if (status < 400) throw IOException("no answer of the site") else emptyMap() }
        if (status == 401) forget()
        if (status >= 500) throw IOException("the site answered $status"); if (status >= 400) throw Refused(status, o["error"].text()); return o
    }

    fun get(path: String): Obj = open(path, "GET").run { setRequestProperty("x-mench", "1"); try { answer() } finally { disconnect() } }
    fun post(path: String, body: Obj, app: Long = 0): Obj = open(path, "POST").run {
        setRequestProperty("content-type", "application/json"); setRequestProperty("x-mench", "1"); if (app > 0) setRequestProperty("x-mench-app", app.toString()); doOutput = true
        try { val bytes = Json.write(body).encodeToByteArray(); setFixedLengthStreamingMode(bytes.size); outputStream.use { it.write(bytes) }; answer() } finally { disconnect() }
    }
    /** a photo, as it is: the file is the body of the request. Kept sealed, so that it opens only for whoever may read what shows it */
    fun send(file: File): Obj = open("/api/media?sealed=1", "POST").run {
        setRequestProperty("content-type", "image/jpeg"); setRequestProperty("x-mench", "upload"); doOutput = true; setFixedLengthStreamingMode(file.length()); readTimeout = 120000
        try { outputStream.use { out -> file.inputStream().use { it.copyTo(out) } }; answer() } finally { disconnect() }
    }
    fun picture(path: String, into: File) = (if (path.startsWith("http")) URL(path).openConnection() as HttpURLConnection else open(path, "GET")).run {
        try { if (responseCode != 200) throw IOException("no picture: $responseCode"); val part = File(into.path + ".part"); inputStream.use { from -> part.outputStream().use { from.copyTo(it) } }; part.renameTo(into) } finally { disconnect() }
    }
}
