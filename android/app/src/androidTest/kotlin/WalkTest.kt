// One day of somebody who cleans homes, walked through on a phone: signing in, a task with its steps and photos, a report, a message, and the same without a signal.
// The site is the stand-in of trial/site.js. Each screen is kept as a picture. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.view.inputmethod.InputMethodManager
import android.widget.FrameLayout
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.rule.GrantPermissionRule
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@OptIn(ExperimentalTestApi::class)
@RunWith(AndroidJUnit4::class)
class WalkTest {
    @get:Rule(order = 0) val may: GrantPermissionRule = GrantPermissionRule.grant(android.Manifest.permission.CAMERA, *(if (android.os.Build.VERSION.SDK_INT >= 33) arrayOf(android.Manifest.permission.POST_NOTIFICATIONS) else emptyArray()))
    @get:Rule(order = 1) val rule = createAndroidComposeRule<Main>()
    private val inst = InstrumentationRegistry.getInstrumentation(); private var shots = 0

    // (a picture that is read off the phone comes a moment after its page, and is drawn only as the walk lets the page move on)
    private fun seen(name: String) { repeat(4) { rule.waitForIdle(); Thread.sleep(300) }; shot(name) }
    private fun shot(name: String) { shots++; val dir = File(inst.targetContext.getExternalFilesDir(null), "seen").apply { mkdirs() }
        inst.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false)?.let { b -> File(dir, "%02d-%s.jpg".format(shots, name)).outputStream().use { Bitmap.createScaledBitmap(b, b.width * 1100 / b.height, 1100, true).compress(Bitmap.CompressFormat.JPEG, 60, it) } } }
    private fun ask(path: String): Any? = (URL(BuildConfig.SITE + path).openConnection() as HttpURLConnection).run { Json.read(inputStream.use { it.readBytes().decodeToString() }) }
    // (a page that lies under the one in front is there as well: what stands in front comes last)
    private fun on(tag: String) = rule.onAllNodesWithTag(tag).onLast()
    private fun wait(tag: String, ms: Long = 15000) { try { rule.waitUntilAtLeastOneExists(hasTestTag(tag), ms) } catch (e: Throwable) { shot("not-there-" + tag.filter { it.isLetterOrDigit() || it == ' ' }.replace(' ', '-')); throw e } }
    private fun find(tag: String) { on(tag).performScrollTo(); rule.waitForIdle() }
    // (what somebody typed brings the keyboard, which moves the page a moment later)
    private fun pick(tag: String) { repeat(6) { Thread.sleep(500); find(tag); on(tag).performClick(); rule.waitForIdle(); if (rule.onAllNodes(hasTestTag(tag) and isSelected()).fetchSemanticsNodes().isNotEmpty()) return }; throw AssertionError("$tag is chosen") }
    private fun settled(what: String, ms: Long = 20000, ok: () -> Boolean) { try { rule.waitUntil(ms) { ok() } } catch (e: Throwable) { seen("not-$what"); throw AssertionError(what, e) } }
    private fun dark(on: Boolean) { inst.uiAutomation.executeShellCommand("cmd uimode night " + if (on) "yes" else "no").close(); Thread.sleep(2500) }
    private fun did() = ask("/trial/did").list().map { it.obj() }
    /** the site is as it was made, and the phone holds nothing of the walk before: `own`, the site whose look it wears */
    private fun anew(own: String = "") { ask("/trial/anew"); if (own.isNotEmpty()) ask("/trial/menu?own=$own"); rule.runOnUiThread { Way.pages.clear(); Phone.store.say("begun", "1"); Phone.signOut() }; settled("it begins anew") { Phone.store.said("begun").isEmpty() } }

    /** a line of a list that is drawn only where it is in front */
    private fun reach(tag: String) { rule.onAllNodes(hasScrollToNodeAction()).onLast().performScrollToNode(hasTestTag(tag)); rule.waitForIdle() }
    // (of the steps of a tree the one before or after may still be there as well: what is pressed is the one that is seen)
    private fun front(tag: String): SemanticsNodeInteraction { val all = rule.onAllNodesWithTag(tag); for (i in all.fetchSemanticsNodes().indices.reversed()) if (all[i].isDisplayed()) return all[i]; return all.onLast() }
    private fun press(tag: String, ms: Long = 20000) { wait(tag, ms); front(tag).performClick(); rule.waitForIdle() }
    /** pressed until what it opens is there: the keyboard moves a page a moment after it came or went */
    private fun opens(tag: String, what: String) { repeat(6) { Thread.sleep(500); find(tag); on(tag).performClick(); rule.waitForIdle(); Thread.sleep(700); if (rule.onAllNodesWithTag(what).fetchSemanticsNodes().isNotEmpty()) return }; seen("not-opened"); throw AssertionError("$tag opens $what") }
    private fun out() { while (Way.pages.isNotEmpty()) { rule.runOnUiThread { Way.back() }; rule.waitForIdle() } }
    private fun sync() = runBlocking { withContext(Dispatchers.Main) { Phone.sync() } }

    /** The apps the site makes pages of, guests, and a new task; and what there is for whoever has no account */
    @Test fun theOtherApps() {
        shots = 40; anew(); wait("contact"); settled("what needs no account is offered") { on("door Join our team").isDisplayed() || runCatching { on("door Join our team").performScrollTo() }.isSuccess }; seen("no-account"); on("door Join our team").performClick(); wait("fill values.name"); press("does Send"); wait("no")
        on("fill values.name").performTextInput("Ana Reyes"); on("fill values.phone").performTextInput("604 555 0100"); reach("pick Clean homes"); on("pick Clean homes").performClick(); seen("join"); reach("fill values.years"); on("fill values.years").performTextInput("4"); reach("fill agree"); on("fill agree").performClick(); press("does Send")
        settled("whoever wants to join is on the site") { ask("/trial/moved").obj()["leads"].list().size == 1 }; settled("they are thanked") { rule.onAllNodesWithText("Thank you.", substring = true).fetchSemanticsNodes().isNotEmpty() }; seen("thanks"); ask("/trial/moved").obj()["leads"].list()[0].obj()["values"].obj().let { assertEquals(listOf("Ana Reyes", "604 555 0100", "4"), listOf(it["name"], it["phone"], it["years"])); assertEquals(listOf("clean"), it["work"].list()) }
        out()
        // somebody new says their name, and then has an account
        wait("contact"); on("contact").performTextInput("ana@trial.example"); go(); wait("code"); on("code").performTextInput("482100"); go(); wait("name"); seen("new-here"); on("name").performTextReplacement("Ana Reyes"); go(); wait("task 3.5h CLEAN LOFT-5", 30000); assertEquals(listOf("Ana Reyes"), ask("/trial/joined").list())

        // a new task, made without a signal: it is in the list at once, and goes out by itself
        ask("/trial/down?is=1"); press("new task"); wait("what"); on("add").performClick(); wait("no"); on("what").performTextInput("Buy light bulbs"); opens("home", "one LOFT-5"); press("one LOFT-5"); opens("who", "one Maya Torres"); seen("given-to"); press("one Maya Torres"); opens("day", "set"); press("set"); opens("hour", "set"); press("set"); seen("new-task"); on("add").performClick()
        wait("task Buy light bulbs"); seen("new-task-waits"); assertEquals(1, Phone.waiting().size); ask("/trial/down?is=0"); settled("the new task is on the site", 90000) { Phone.waiting().isEmpty() && did().any { it["value"] == "Buy light bulbs" } }; val k = Phone.world!!.held::key
        did().first { it["value"] == "Buy light bulbs" }["links"].list().map { it.obj() }.let { l -> assertEquals(4, l.size); assertTrue(l.any { it["type"].long() == k("given") && it["entity_in"].long() == Phone.world!!.held.me }); assertTrue(l.any { it["entity_in"].long() == k("due") && it["value"].text().endsWith("12:00") }) }
        settled("it opens as any other") { Phone.world!!.tasks.any { it.title == "Buy light bulbs" && it.id > 0 } }; press("task Buy light bulbs"); wait("begin"); out()

        // what guests write: who waits, what Genie AI wrote for an answer, and the answer that goes out. The next is read and answered without a signal
        press("menu Messages"); wait("talk Lena Fischer"); seen("team-and-guests"); press("also Guests"); wait("row Ida Brandt"); seen("guests"); press("row Ida Brandt"); wait("write"); settled("what was written for it stands in the box") { on("write").fetchSemanticsNode().config.getOrNull(SemanticsProperties.EditableText)?.text?.startsWith("Yes, you can leave") == true }; seen("guest")
        on("write").performTextReplacement("Yes, from 11. See you soon!"); on("say").performClick(); settled("the answer is on the site") { did().any { d -> d["value"] == "Yes, from 11. See you soon!" && d["links"].list().any { it.obj()["intent_out"].long() == 3484971L } } }; settled("it stands in the conversation", 30000) { rule.onAllNodesWithText("Yes, from 11. See you soon!").fetchSemanticsNodes().isNotEmpty() && rule.onAllNodesWithText("Not sent yet").fetchSemanticsNodes().isEmpty() }; seen("guest-answered"); press("settle")
        settled("whoever is done with is out of the list", 30000) { rule.onAllNodesWithTag("row Ida Brandt").fetchSemanticsNodes().isEmpty() }; ask("/trial/down?is=1"); press("row Tom Okafor"); wait("write"); on("write").performTextInput("It is ready"); on("say").performClick(); settled("it waits here") { rule.onAllNodesWithText("Not sent yet").fetchSemanticsNodes().isNotEmpty() }; seen("guest-no-signal"); ask("/trial/down?is=0")
        settled("the answer went out", 90000) { Phone.waiting().isEmpty() && did().any { it["value"] == "It is ready" } }; out()

        // the other apps: numbers, bars, what is looked for, one of them, and a count that is kept
        press("menu Reviews"); wait("row Ida Brandt"); seen("reviews"); press("tab Ratings"); wait("row Ana Duarte"); on("find").performTextInput("tap"); settled("only what was looked for is there") { listOf("row Ana Duarte", "row Ben Adler").all { rule.onAllNodesWithTag(it).fetchSemanticsNodes().isEmpty() } && rule.onAllNodesWithTag("row Tom Okafor").fetchSemanticsNodes().isNotEmpty() }; seen("found"); press("row Tom Okafor"); wait("does Open on the website"); seen("a-review"); out()
        press("menu Operations"); press("app Inventory"); press("row LOFT-5"); press("more Towels"); seen("count"); press("does Save the count"); settled("the count is on the site") { ask("/trial/moved").obj()["counts"].obj()["Towels"].long() == 7L }; wait("row LOFT-5"); seen("inventory"); out(); press("app Payroll"); wait("row 2h CLEAN PINE-11"); seen("payroll"); out()

        // more apps than the bar has room for
        ask("/trial/menu?n=7"); sync(); press("menu More"); wait("app Reservations"); seen("more"); press("app Reservations"); press("row Ida Brandt"); wait("does Write to the guest"); seen("a-reservation"); press("does Write to the guest"); wait("write"); seen("the-guest-of-a-stay"); out()
        press("to more"); press("app Today"); wait("row Guests waiting for an answer"); seen("today"); press("you"); wait("signout"); on("signout").performScrollTo().performClick(); press("sure"); wait("contact"); assertTrue(Phone.store.pages().isEmpty())
    }

    /** a card is opened by its title: a press on its photo shows that alone */
    private fun card(title: String) { wait("card $title"); on("card $title").performTouchInput { click(Offset(centerX, 62.dp.toPx())) }; rule.waitForIdle() }
    private fun tap(tag: String, ms: Long = 20000) { wait(tag, ms); find(tag); on(tag).performClick(); rule.waitForIdle() }
    private fun links(d: Obj) = d["links"].list().map { it.obj() }
    private fun there(text: String) = rule.onAllNodesWithText(text, substring = true).fetchSemanticsNodes().isNotEmpty()
    // (the keyboard moves the page a moment after it came: what is pressed is pressed once it stands still)
    private fun go() { Thread.sleep(900); rule.waitForIdle(); on("go").performClick() }
    private fun enters() { wait("contact"); on("contact").performTextInput("maya@trial.example"); go(); wait("code"); on("code").performTextInput("482100"); go() }

    /** What stands beside Tasks and Messages: a task that asks for a yes or a no, the homes of the day in their order, Genie, a report made from its task, what waits for a yes or a no, an app that is said on Mench, and the look of a company */
    @Test fun whatElseThereIs() {
        shots = 100; anew(); enters(); wait("task What shall we buy for LOFT-5?", 30000); seen("tasks-and-more"); val k = Phone.world!!.held::key

        // a yes and a no, said without a signal: both hold at once, and go out by themselves
        press("task What shall we buy for LOFT-5?"); wait("waits for you"); seen("yes-or-no"); assertTrue(rule.onAllNodesWithTag("check A lamp for the hall").fetchSemanticsNodes().isEmpty()); ask("/trial/down?is=1"); tap("yes A toaster with four slots"); tap("no A second kettle")
        settled("both are said") { listOf("yes A toaster with four slots", "no A second kettle").all { rule.onAllNodes(hasTestTag(it) and isSelected()).fetchSemanticsNodes().isNotEmpty() } && there("Nothing waits for your yes or no") }; seen("yes-and-no"); tap("no A second kettle"); tap("yes A second kettle"); tap("which steps"); wait("check A lamp for the hall"); find("check A lamp for the hall"); seen("all-steps"); ask("/trial/down?is=0")
        settled("what was said is on the site", 90000) { Phone.waiting().isEmpty() && did().count { it["entity_out"].long() == k("yes") } == 2 }; assertTrue(did().any { it["type"].long() == k("opened") && it["intent_in"].long() == 3485030L }); out()

        // the day, and a task out of it; what Genie is asked about it has it as its context
        press("also Day Plan"); wait("row LOFT-5"); seen("day-plan"); press("tab Tomorrow"); settled("nothing is planned for tomorrow") { there("Nothing is to be done") }; press("tab Today"); press("row LOFT-5"); wait("begin"); tap("ask"); wait("does I agree"); seen("genie-before"); press("does I agree"); wait("write"); on("write").performTextInput("What is the code of the door?"); press("say")
        settled("it is asked about that task") { did().any { d -> d["value"] == "What is the code of the door?" && links(d).any { it["entity_in"].long() == 3484999L } && links(d).any { it["type"].long() == k("next") && it["intent_out"].long() == 3484801L } } }; settled("Genie answers", 60000) { there("The sheets are in the closet by the door") }; seen("genie-answers")
        on("write").performTextInput("Give it to Omar"); press("say"); wait("does Approve", 60000); seen("genie-asks"); press("does Approve"); settled("what was approved is done", 30000) { there("Done. Omar has it") }; out()

        // what is reported from a cleaning is for its home, and answers it
        press("which mine"); wait("task 3.5h CLEAN LOFT-5"); press("task 3.5h CLEAN LOFT-5"); find("report Request Fix"); seen("reports"); tap("report Request Fix"); wait("send"); on("fill What is broken, or could be better?").performScrollTo().performTextInput("The lamp flickers"); pick("pick Today"); seen("report-of-this-home"); on("send").performClick()
        settled("the report answers the cleaning") { did().any { d -> links(d).any { it["value"] == "The lamp flickers" } && links(d).any { it["type"].long() == k("reply") && it["intent_out"].long() == 3484801L } && links(d).any { it["entity_in"].long() == 3484727L } } }; out()

        // what a loop, an agent or a teammate asks, with words of their own
        press("also Yes or No"); wait("asks Can I leave at 3 on Friday?"); seen("questions"); press("yes Can I leave at 3 on Friday?"); wait("words Can I leave at 3 on Friday?"); reach("asks Can I leave at 3 on Friday?"); on("words Can I leave at 3 on Friday?").performTextInput("Two is fine too"); press("say Can I leave at 3 on Friday?")
        settled("the words go with it") { did().any { it["value"] == "Two is fine too" && it["entity_out"].long() == k("yes") && it["app"].long() == k("yesorno") } }; Thread.sleep(1500); seen("question-answered"); press("which mine")

        // an app that an intent says: its list, and its form for the project that is chosen
        ask("/trial/menu?n=8"); sync(); press("menu More"); press("app House Ideas"); wait("row A hook for wet coats"); seen("house-ideas"); press("does Tell us an idea"); wait("send"); on("fill What is your idea?").performTextInput("A bell at the door"); opens("project", "one Beach Homes"); press("one Beach Homes"); seen("an-idea"); on("send").performClick()
        settled("the idea is on the site") { did().any { d -> d["app"].long() == 3485010L && links(d)[0]["intent_out"].long() == 3485020L && links(d).any { it["entity_in"].long() == 3484965L } && links(d).any { it["value"] == "A bell at the door" } } }; out()

        // where a site is there for many companies, whoever works for one has its look and its menu
        ask("/trial/menu?own=genie:Seaside%20Stays"); sync(); settled("the look is the company's") { Phone.look.company.isNotEmpty() }; press("menu Messages"); press("also AI"); wait("row Genie"); seen("a-company"); press("you"); wait("company"); seen("a-company-you"); out()
    }

    /** Mench's own app: for whoever has no account it opens on Slide; a tree is gone through there, and goes with them as they sign in */
    @Test fun menchsOwn() {
        shots = 140; anew("mench"); wait("slides", 40000); wait("slide A day in Vancouver"); seen("slide"); val up = { on("slides").performTouchInput { swipeUp() }; rule.waitForIdle() }
        up(); wait("slide The light before the rain"); Thread.sleep(3000); seen("slide-film"); up(); wait("slide Four things every kitchen needs"); seen("slide-words"); up(); wait("slide Green hills", 20000); on("across").performTouchInput { swipeLeft() }; seen("slide-across")
        press("menu Feed"); wait("card Green hills"); seen("feed"); press("menu Search"); wait("find"); on("find").performTextInput("sea"); wait("row Lena Fischer", 20000); seen("search"); press("row Lena Fischer"); wait("card A day in Vancouver"); seen("an-entity"); card("A day in Vancouver"); wait("does Start"); seen("an-intent")

        press("does Start"); wait("step A day in Vancouver"); seen("walk"); press("walk next"); wait("option With children"); assertTrue(rule.onAllNodes(hasTestTag("walk next") and isEnabled()).fetchSemanticsNodes().isEmpty()); seen("walk-choice"); press("option With children"); seen("walk-chosen"); press("walk next"); wait("step The aquarium"); press("walk back"); wait("option Just me"); press("option Just me"); press("walk next"); wait("step The seawall"); seen("walk-other-way")
        press("walk next"); wait("fill What may we call you?"); on("fill What may we call you?").performTextInput("Ana"); seen("walk-words"); press("walk next"); wait("step How was it?"); press("walk next"); wait("step Have a good day"); press("walk next"); wait("end"); seen("walk-end"); assertTrue(did().isEmpty()); press("walk done"); out()

        press("enter"); wait("contact"); seen("sign-in-over"); enters(); wait("you", 40000); rule.runOnUiThread { Way.open(Page.Site("44172?walk=ADayInVancouver")) }; val k = Phone.world!!.held::key
        settled("what was gone through goes with them", 60000) { did().filter { it["type"].long() == k("went") }.map { it["intent_in"].long() }.toSet().containsAll(listOf(3485200L, 3485210L, 3485213L, 3485215L, 3485216L, 3485217L)) }; did().first { it["intent_in"].long() == 3485210L }.let { assertEquals(listOf(3485211L), links(it).map { l -> l["intent_out"].long() }) }; did().first { it["intent_in"].long() == 3485215L }.let { assertEquals("Ana", links(it)[0]["value"]) }; seen("walk-again"); out()
        // somebody is followed, reported and blocked
        val social = { ask("/trial/moved").obj()["social"].list().map { it.obj() } }; rule.runOnUiThread { Way.open(Page.Site("5736774?entity=Lena")) }; press("does Follow"); wait("does Following"); seen("followed"); press("does Report"); wait("fill reason"); on("fill reason").performTextInput("She sells something here"); seen("report"); press("does Report"); settled("it is reported") { social().any { it["what"] == "report" && it["entity"] == "Lena" && it["reason"] == "She sells something here" } }
        press("does Block"); press("sure"); wait("does Unblock"); seen("blocked"); press("does Unblock"); wait("does Block"); assertEquals(listOf("follow", "block", "block"), social().filter { it["what"] == "act" }.map { it["verb"] }); out()
        // a like, and a tree that is kept: it is there without a signal
        press("menu Feed"); wait("like 3485203"); press("like 3485203"); settled("the like is on the site") { did().any { it["type"].long() == k("like") && it["intent_out"].long() == 3485203L } }; seen("liked"); rule.runOnUiThread { Way.open(Page.Site("5736771?intent=ADayInVancouver")) }; press("save 3485200"); settled("it is kept") { did().any { it["type"].long() == k("save") } && Phone.waiting().isEmpty() }; out(); sync(); settled("the tree is on this phone") { Phone.store.pages().containsKey("44172?walk=ADayInVancouver") }
        ask("/trial/down?is=1"); rule.runOnUiThread { Way.open(Page.Site("44172?walk=ADayInVancouver")) }; wait("walk"); seen("walk-no-signal"); ask("/trial/down?is=0"); out(); dark(true); press("menu Feed"); wait("card Green hills"); seen("dark-feed"); dark(false)
    }

    /** What the stores show of each app, as large as the phone has it (apps/<name>/store). Only a commit that names this walk makes them: tools/android.sh */
    @Test fun forTheStores() {
        fun full(app: String, n: Int) { rule.runOnUiThread { (rule.activity.getSystemService(InputMethodManager::class.java)).hideSoftInputFromWindow(rule.activity.window.decorView.windowToken, 0) }; repeat(5) { rule.waitForIdle(); Thread.sleep(300) }; val dir = File(inst.targetContext.getExternalFilesDir(null), "seen").apply { mkdirs() }; inst.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false)?.let { b -> File(dir, "store-$app-android-$n.jpeg").outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 93, it) } } }
        anew("superhost"); enters(); wait("task 3.5h CLEAN LOFT-5", 30000); full("superhost", 1)
        press("task 3.5h CLEAN LOFT-5"); press("begin"); wait("finish"); ask("/trial/photos?task=3484801"); sync(); tap("pick 5 stars"); wait("answer ⭐ Rate the guest"); tap("check Take out the garbage"); find("check 🧾 Guest review"); wait("shown"); full("superhost", 2); out(); press("also Day Plan"); wait("row LOFT-5"); full("superhost", 3)
        press("menu Messages"); press("also Guests"); wait("row Ida Brandt"); full("superhost", 4); press("menu Tasks"); press("which mine"); ask("/trial/down?is=1"); sync(); wait("waits"); full("superhost", 5); ask("/trial/down?is=0")

        anew("genie"); enters(); wait("menu Messages", 30000); press("menu Messages"); press("also Guests"); wait("row Ida Brandt"); full("genie", 1); press("row Ida Brandt"); wait("write"); full("genie", 2); out()
        press("menu Tasks"); press("task 3.5h CLEAN LOFT-5"); wait("begin"); tap("ask"); press("does I agree"); wait("write"); on("write").performTextInput("What is the code of the door?"); press("say"); settled("Genie answers", 60000) { there("The sheets are in the closet by the door") }; full("genie", 3); out(); press("menu Today"); wait("row Ida Brandt"); full("genie", 4); press("menu Reservations"); press("row Ida Brandt"); wait("does Write to the guest"); full("genie", 5)

        anew("mench"); wait("slide A day in Vancouver", 40000); Thread.sleep(1500); full("mench", 1); press("start"); wait("step A day in Vancouver"); press("walk next"); press("option With children"); Thread.sleep(800); full("mench", 2); press("walk close"); press("menu Feed"); wait("card Green hills"); full("mench", 3); press("menu Search"); wait("find"); on("find").performTextInput("sea"); wait("row Lena Fischer", 20000); full("mench", 4)
        press("row Lena Fischer"); wait("card A day in Vancouver"); full("mench", 5)
    }

    @Test fun aDay() {
        // signing in, once with a wrong code
        anew()
        wait("contact"); seen("sign-in"); on("contact").performTextInput("maya@trial.example"); go(); wait("code"); on("code").performTextInput("111111"); go(); wait("no"); on("code").performTextClearance(); on("code").performTextInput("482100"); go()
        wait("task 3.5h CLEAN LOFT-5", 30000); seen("tasks"); on("which free").performClick(); wait("task 2h CLEAN PINE-11"); on("which mine").performClick()

        // a task: what it says, its steps, and what each asks
        on("task 3.5h CLEAN LOFT-5").performClick(); wait("begin"); seen("task"); on("begin").performClick(); wait("finish")
        find("check Wipe the counter, the stove and the sink"); on("check Wipe the counter, the stove and the sink").performClick(); find("check Take out the garbage"); on("check Take out the garbage").performClick()
        settled("the kitchen is done with its last step") { rule.onAllNodesWithTag("check 🍳 Kitchen").fetchSemanticsNodes().any { it.config.getOrNull(SemanticsProperties.StateDescription) == "Finished" } }; seen("steps")
        find("pick 4 stars"); on("pick 4 stars").performClick(); wait("answer ⭐ Rate the guest")
        find("pick Damage"); on("pick Damage").performClick(); find("detail Damage"); on("detail Damage").performTextInput("A cracked glass"); find("send 🚩 Anything to report?"); seen("report"); on("send 🚩 Anything to report?").performClick(); wait("answer 🚩 Anything to report?")
        find("photo 📸 Before photos"); on("photo 📸 Before photos").performClick(); settled("the camera is ready", 90000) { rule.onAllNodes(hasTestTag("shot") and isEnabled()).fetchSemanticsNodes().isNotEmpty() }; Thread.sleep(1500); on("shot").performClick(); wait("use", 30000); seen("camera"); on("shot").performClick()
        settled("a second photo") { rule.onAllNodes(hasTestTag("use") and hasText("2", substring = true) and isEnabled()).fetchSemanticsNodes().isNotEmpty() }; on("use").performClick(); find("check 📸 Before photos"); seen("photos"); rule.onAllNodesWithTag("shown").onFirst().performClick(); seen("photo"); rule.runOnUiThread { Way.back() }
        settled("what was done is on the site") { did().size >= 6 && Phone.waiting().isEmpty() }
        did().let { all -> val k = Phone.world!!.held::key; assertEquals(all.map { it["at"].text() }, all.map { it["at"].text() }.distinct()); assertTrue(all.any { d -> d["links"].list().count { it.obj()["type"].long() == k("mention") } == 2 }); assertTrue(all.any { d -> d["links"].list().any { it.obj()["value"] == "A cracked glass" } }) }

        // the same without a signal: it holds here, waits, and goes out by itself
        ask("/trial/down?is=1"); find("check Change the sheets and the duvet"); on("check Change the sheets and the duvet").performClick(); find("write"); on("write").performTextInput("The sheets are in the wash"); on("say").performClick(); wait("waits", 60000); seen("no-signal"); val had = did().size
        rule.activityRule.scenario.recreate(); wait("waits"); assertEquals(2, Phone.waiting().size); ask("/trial/down?is=0"); settled("what waited went out", 90000) { Phone.waiting().isEmpty() && did().size == had + 2 }

        // a report of a home, a message, and one's own page
        while (Way.pages.isNotEmpty()) { rule.runOnUiThread { Way.back() }; rule.waitForIdle() }; on("menu Operations").performClick(); wait("app Request Fix"); seen("operations"); on("app Request Fix").performClick(); wait("send"); on("send").performClick(); wait("no")
        on("pick").performClick(); wait("one BEACH-2"); seen("which-home"); on("one BEACH-2").performClick(); on("fill What is broken, or could be better?").performScrollTo().performTextInput("The kitchen tap drips"); pick("pick Today"); seen("form"); on("send").performClick(); settled("the report is on the site") { did().any { d -> d["links"].list().any { it.obj()["value"] == "The kitchen tap drips" } } }
        on("app Order Supply").performClick(); wait("more Shampoo"); on("more Shampoo").performScrollTo().performClick(); seen("supplies"); rule.runOnUiThread { Way.back() }
        on("menu Messages").performClick(); wait("talk Lena Fischer"); seen("messages"); on("talk Lena Fischer").performClick(); wait("write"); on("write").performTextInput("I am on my way"); on("say").performClick(); settled("the message is on the site") { did().any { it["value"] == "I am on my way" } }; seen("chat")
        ask("/trial/say?text=Drive%20**safely**"); settled("an answer comes by itself", 60000) { rule.onAllNodesWithText("Drive safely").fetchSemanticsNodes().isNotEmpty() }; seen("answer")
        on("write").performTextInput("refuse me"); on("say").performClick(); wait("refused"); rule.onAllNodesWithTag("refused").onLast().performClick();      // (the page under it says it too)
        wait("dismiss"); seen("refused"); on("dismiss").performClick(); settled("nothing is left of it") { Phone.refused.isEmpty() }; while (Way.pages.isNotEmpty()) { rule.runOnUiThread { Way.back() }; rule.waitForIdle() }

        // a task that is free is theirs with one press
        val much = { did().count { it["type"].long() != Phone.world!!.held.key("opened") } }; val before = much(); on("menu Tasks").performClick(); wait("which free"); on("which free").performClick(); wait("task 2h CLEAN PINE-11"); on("task 2h CLEAN PINE-11").performClick(); wait("take"); on("take").performClick(); wait("begin"); settled("the site knows whose it is") { much() == before + 1 }; wait("mute"); seen("taken"); rule.runOnUiThread { Way.back() }; wait("task 2h CLEAN PINE-11")

        // it rings by itself before a task begins, and once, though nobody let the app set alarms (the phone that runs here is as new as any): the one of tomorrow is laid to begin in half an hour. Then signing out: nothing of it stays
        ask("/trial/soon?task=3484813&in=1"); runBlocking { withContext(Dispatchers.Main) { Phone.sync() } }; assertEquals(1, Phone.world!!.reminders(java.time.Instant.now(), java.time.ZoneId.systemDefault()).count { it.task == 3484813L })
        val phone = UiDevice.getInstance(inst); phone.pressHome(); phone.openNotification(); if (phone.wait(Until.hasObject(By.textContains("BEACH-2")), 200000) != true) { shot("not-ringing"); throw AssertionError("the phone rings before a task") }; Thread.sleep(1500); shot("reminder")
        phone.findObject(By.textContains("BEACH-2")).click(); wait("begin"); seen("from-the-reminder"); dark(true); wait("begin"); find("more"); on("more").performClick(); seen("dark-task"); while (Way.pages.isNotEmpty()) { rule.runOnUiThread { Way.back() }; rule.waitForIdle() }
        wait("tasks"); seen("dark"); dark(false); assertEquals(0, inst.targetContext.getSystemService(android.app.NotificationManager::class.java).activeNotifications.size)
        rule.runOnUiThread { val v = Widget.view(inst.targetContext).apply(inst.targetContext, FrameLayout(inst.targetContext)); val wide = 1000; v.measure(View.MeasureSpec.makeMeasureSpec(wide, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(560, View.MeasureSpec.EXACTLY)); v.layout(0, 0, wide, 560)
            val b = Bitmap.createBitmap(wide, 560, Bitmap.Config.ARGB_8888); v.draw(Canvas(b)); File(File(inst.targetContext.getExternalFilesDir(null), "seen"), "80-widget.jpg").outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 80, it) } }
        on("you").performClick(); wait("signout"); seen("you"); on("erase").performScrollTo().performClick(); wait("erase it"); seen("erase"); on("erase it").performClick(); settled("it was asked for") { rule.onAllNodesWithText("Take it back").fetchSemanticsNodes().isNotEmpty() }; seen("erase-asked"); on("erase it").performClick(); settled("it was taken back") { rule.onAllNodesWithText("Take it back").fetchSemanticsNodes().isEmpty() }; on("leave it").performClick(); on("signout").performClick(); wait("sure"); on("sure").performClick(); wait("contact", 30000); assertNull(Phone.world); assertTrue(Phone.store.intents().isEmpty()); dark(true); wait("contact"); seen("dark-sign-in"); dark(false)
    }
}
