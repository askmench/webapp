// One day of somebody who cleans homes, walked through on an iPhone: signing in, a task with its steps and photos, a report, a message, and the same without a signal.
// The site is the stand-in of trial/site.js. Each screen is kept as a picture. What Mench is, in full: https://mench.com/about
import XCTest

final class WalkTest: XCTestCase {
    private let app = XCUIApplication(), home = XCUIApplication(bundleIdentifier: "com.apple.springboard"), site = "http://127.0.0.1:8787"; private var shots = 0
    override func setUp() { continueAfterFailure = false }

    private func seen(_ name: String) { usleep(700_000); shots += 1; try? FileManager.default.createDirectory(atPath: "/tmp/seen", withIntermediateDirectories: true); try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: String(format: "/tmp/seen/%02d-%@.png", shots, name))) }
    @discardableResult private func ask(_ path: String) -> Any? {
        var out: Any?; let s = DispatchSemaphore(value: 0); URLSession.shared.dataTask(with: URL(string: site + path)!) { d, _, _ in out = d.flatMap { try? JSONSerialization.jsonObject(with: $0) }; s.signal() }.resume(); s.wait(); return out
    }
    private func did() -> [[String: Any]] { ask("/trial/did") as? [[String: Any]] ?? [] }
    private func says(_ value: String) -> Bool { did().contains { d in d["value"] as? String == value || (d["links"] as? [[String: Any]] ?? []).contains { $0["value"] as? String == value } } }
    private func on(_ tag: String) -> XCUIElement { app.descendants(matching: .any).matching(identifier: tag).firstMatch }
    private func no(_ what: String) -> Never { seen("not-there"); print("walk: \(what) is not there\n" + app.debugDescription.prefix(9000)); XCTFail(what); fatalError(what) }
    private func wait(_ tag: String, _ s: Double = 20) { if !on(tag).waitForExistence(timeout: s) { no(tag) } }
    private func settled(_ what: String, _ s: Double = 30, _ ok: () -> Bool) { let till = Date(timeIntervalSinceNow: s); while !ok() { if Date() > till { no(what) }; usleep(400_000) } }
    /// down the page until it is in front, by a finger that stays above the keyboard
    private func drag(up: Bool) { let at = { (y: Double) in self.app.coordinate(withNormalizedOffset: CGVector(dx: 0.96, dy: y)) }; at(up ? 0.24 : 0.48).press(forDuration: 0.05, thenDragTo: at(up ? 0.48 : 0.24), withVelocity: .default, thenHoldForDuration: 0.1) }
    /// (whether something can be pressed is asked only once it is on the screen: of what lies far below it the phone cannot tell)
    private func inFront(_ tag: String) -> Bool { let e = on(tag); guard e.exists else { return false }; let f = e.frame; return !f.isEmpty && f.midY > 50 && f.midY < app.frame.height - 30 && e.isHittable }
    private func find(_ tag: String, up: Bool = false) { var n = 0; while !inFront(tag) { if n == 24 { no(tag) }; n += 1; drag(up: up) } }
    /// the keyboard is put away, as somebody does who is done typing
    private func typed() { let b = on("typed"); if b.waitForExistence(timeout: 3) { b.tap() } }
    private func press(_ tag: String, find first: Bool = false) { if first { find(tag) } else { wait(tag) }; on(tag).tap() }
    private func type(_ tag: String, _ text: String, find first: Bool = false) {
        press(tag, find: first); var n = 0      // (the page makes room for the keyboard before the cursor stands there)
        while on(tag).value(forKey: "hasKeyboardFocus") as? Bool != true { n += 1; if n == 24 { no("the cursor in " + tag) }; usleep(300_000); if n % 8 == 0 { on(tag).tap() } }
        fill(tag, text)
    }
    /// typed until the field says it: a slow machine loses keys
    private func fill(_ tag: String, _ text: String) {
        let says = { let v = self.on(tag).value as? String ?? ""; return v == self.on(tag).placeholderValue ? "" : v }
        for _ in 0..<4 { let had = says(); if !had.isEmpty { on(tag).typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: had.count)) }; on(tag).typeText(text); for _ in 0..<5 { if says() == text { return }; usleep(400_000) }; print("walk: \(tag) says \(says()) in place of \(text)") }
        no("what was typed in " + tag)
    }
    private func back() { app.navigationBars.buttons.element(boundBy: 0).tap() }
    /// the phone turns dark, or light again: tools/iphone.sh does it, which reads this
    private func night(_ on: Bool) { try? (on ? "dark" : "light").write(toFile: "/tmp/appearance", atomically: true, encoding: .utf8); sleep(7) }
    /// what the phone itself asks: whether it may notify, whether the camera may be used
    private func allow() { let yes = home.buttons["Allow"]; if yes.waitForExistence(timeout: 4) { yes.tap() } }

    /// the widget, laid on the Home Screen as somebody lays it there: the picture of the app is held, and grown to one
    private func widget() {
        XCUIDevice.shared.press(.home); let icon = home.icons["Harbour Homes"].firstMatch, wide = home.buttons["Medium-sized widget"]; settled("the app is on the Home Screen") { icon.exists }
        for held in [1.3, 0.9, 1.6] { icon.press(forDuration: held); if wide.waitForExistence(timeout: 6) { break }; if home.buttons["Done"].exists { home.buttons["Done"].tap(); sleep(1) } }      // (held for too long, every picture begins to move in place of its menu opening)
        settled("it can be a widget") { wide.exists }; wide.tap(); sleep(6); seen("widget"); app.activate()
    }

    private func moved() -> [String: Any] { ask("/trial/moved") as? [String: Any] ?? [:] }
    private func menu(_ name: String) { app.tabBars.buttons[name].tap() }
    private func there(_ words: String) -> Bool { app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", words)).firstMatch.exists }
    /// (a switch turns where its knob is, and not by its name)
    private func flip(_ tag: String) { find(tag); on(tag).coordinate(withNormalizedOffset: CGVector(dx: 0.93, dy: 0.5)).tap() }
    private func signOut() { press("you"); wait("signout"); on("signout").tap(); let sure = app.buttons.matching(NSPredicate(format: "label == 'Sign out' AND identifier != 'signout'")).firstMatch; settled("it asks once more") { sure.exists }; sure.tap(); wait("contact", 30) }

    /// The apps the site makes pages of, guests, and a new task; and what there is for whoever has no account
    func testTheOtherApps() {
        shots = 40; ask("/trial/anew"); app.launch(); wait("contact"); find("door Join our team"); seen("no-account"); on("door Join our team").tap(); wait("fill values.name"); press("does Send"); wait("no")
        type("fill values.name", "Ana Reyes"); type("fill values.phone", "604 555 0100"); typed(); press("pick Clean homes", find: true); seen("join"); type("fill values.years", "4", find: true); typed(); press("fill agree", find: true); press("does Send")
        settled("whoever wants to join is on the site") { (moved()["leads"] as? [Any])?.count == 1 }; sleep(1); seen("thanks"); let given = ((moved()["leads"] as? [[String: Any]])?.first?["values"] as? [String: Any]) ?? [:]; XCTAssertEqual(given["name"] as? String, "Ana Reyes"); XCTAssertEqual(given["work"] as? [String], ["clean"]); XCTAssertEqual(given["years"] as? String, "4"); back()
        // somebody new says their name, and then has an account
        type("contact", "ana@trial.example"); on("go").tap(); type("code", "482100"); on("go").tap(); wait("name"); seen("new-here"); on("name").tap(); on("go").tap(); wait("task 3.5h CLEAN LOFT-5", 40); allow(); XCTAssertEqual(ask("/trial/joined") as? [String], ["new here"])

        // a new task, made without a signal: it is in the list at once, and goes out by itself
        ask("/trial/down?is=1"); press("new task"); press("add"); wait("no"); type("what", "Buy light bulbs"); typed(); press("home", find: true); press("one LOFT-5"); press("who", find: true); wait("one Maya Torres"); seen("given-to"); on("one Maya Torres").tap(); flip("day"); flip("hour"); seen("new-task"); press("add")
        wait("task Buy light bulbs"); seen("new-task-waits"); ask("/trial/down?is=0"); settled("the new task is on the site", 90) { says("Buy light bulbs") }; let links = did().first { $0["value"] as? String == "Buy light bulbs" }?["links"] as? [[String: Any]] ?? []; XCTAssertEqual(links.count, 4); XCTAssertTrue(links.contains { ($0["value"] as? String)?.hasSuffix("12:00") == true })
        settled("it opens as any other", 60) { on("task Buy light bulbs").tap(); return on("begin").waitForExistence(timeout: 3) }; back()

        // what guests write: who waits, what Genie AI wrote for an answer, and it goes out as it is. The next is read and answered without a signal
        menu("Messages"); wait("talk Lena Fischer"); seen("team-and-guests"); press("guests"); wait("row Ida Brandt"); seen("guests"); on("row Ida Brandt").tap(); wait("write"); settled("what was written for it stands in the box") { (on("write").value as? String)?.hasPrefix("Yes, you can leave") == true }; seen("guest"); let draft = on("write").value as? String ?? ""
        on("say").tap(); settled("the answer is on the site") { says(draft) }; settled("it stands in the conversation", 40) { !there("Not sent yet") }; seen("guest-answered"); press("settle"); settled("whoever is done with is out of the list", 40) { !on("row Ida Brandt").exists }
        ask("/trial/down?is=1"); press("row Tom Okafor"); type("write", "It is ready"); on("say").tap(); settled("it waits here") { there("Not sent yet") }; seen("guest-no-signal"); ask("/trial/down?is=0"); settled("the answer went out", 90) { says("It is ready") }; back()

        // the other apps: numbers, bars, what is looked for, one of them, and a count that is kept
        menu("Reviews"); find("row Ida Brandt"); seen("reviews"); find("tab Ratings", up: true); on("tab Ratings").tap(); wait("row Ana Duarte"); type("find", "tap"); settled("only what was looked for is there") { !on("row Ana Duarte").exists && !on("row Ben Adler").exists && on("row Tom Okafor").exists }; seen("found"); press("row Tom Okafor"); wait("does Open on the website"); seen("a-review"); back()
        menu("Operations"); press("app Inventory"); press("row LOFT-5"); press("more Towels"); seen("count"); press("does Save the count"); settled("the count is on the site") { (moved()["counts"] as? [String: Any])?["Towels"] as? Int == 7 }; wait("row LOFT-5"); seen("inventory"); back(); press("app Payroll"); wait("row 2h CLEAN PINE-11"); seen("payroll"); back()

        // more apps than the bar has room for
        ask("/trial/menu?n=7"); settled("the menu is longer", 100) { app.tabBars.buttons["More"].exists }; menu("More"); wait("app Reservations"); seen("more"); on("app Reservations").tap(); press("row Ida Brandt"); wait("does Write to the guest"); seen("a-reservation"); on("does Write to the guest").tap(); wait("write"); seen("the-guest-of-a-stay"); back(); back(); back()
        press("app Today"); wait("row Guests waiting for an answer"); seen("today"); back(); signOut()
    }

    func testADay() {
        ask("/trial/anew"); app.launch()
        // signing in, once with a wrong code
        wait("contact"); seen("sign-in"); type("contact", "maya@trial.example"); on("go").tap(); type("code", "111111"); on("go").tap(); wait("no"); on("code").tap(); fill("code", "482100"); on("go").tap()
        wait("task 3.5h CLEAN LOFT-5", 40); allow(); seen("tasks"); press("which free"); wait("task 2h CLEAN PINE-11"); press("which mine")

        // a task: what it says, its steps, and what each asks
        press("task 3.5h CLEAN LOFT-5"); wait("begin"); seen("task"); on("begin").tap(); wait("finish")
        press("check Wipe the counter, the stove and the sink", find: true); press("check Take out the garbage", find: true); settled("the kitchen is done with its last step") { on("check 🍳 Kitchen").value as? String == "Finished" }; seen("steps")
        find("check 🧾 Guest review", up: true); press("pick 4 stars", find: true); wait("answer ⭐ Rate the guest")
        press("pick Damage", find: true); type("detail Damage", "A cracked glass", find: true); seen("report"); typed(); press("send 🚩 Anything to report?", find: true); wait("answer 🚩 Anything to report?")
        find("check 🧾 Guest review", up: true); press("photo 📸 Before photos", find: true); allow(); press("shot"); wait("use"); seen("camera"); usleep(800_000); on("shot").tap(); settled("a second photo") { on("use").label.contains("2") }; on("use").tap(); settled("the camera is closed") { !on("shot").exists }; seen("photos"); press("shown", find: true); usleep(1_200_000); seen("photo"); app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        settled("what was done is on the site") { did().count >= 6 }
        let all = did(); XCTAssertEqual(Set(all.map { $0["at"] as? String ?? "" }).count, all.count); XCTAssertTrue(says("A cracked glass"))

        // the same without a signal: it holds here, waits, and goes out by itself, also after the app was closed
        ask("/trial/down?is=1"); press("check Change the sheets and the duvet", find: true); type("write", "The sheets are in the wash", find: true); on("say").tap(); find("waits", up: true); seen("no-signal"); let had = did().count
        app.terminate(); app.launch(); wait("waits"); seen("still-waiting"); ask("/trial/down?is=0"); settled("what waited went out", 90) { did().count == had + 2 }

        // a report of a home, a message, and one's own page
        app.tabBars.buttons["Operations"].tap(); wait("app Request Fix"); seen("operations"); on("app Request Fix").tap(); press("send"); wait("no")
        press("pick"); wait("one BEACH-2"); seen("which-home"); on("one BEACH-2").tap(); type("fill What is broken, or could be better?", "The kitchen tap drips"); typed(); press("pick Today", find: true); seen("form"); press("send"); settled("the report is on the site") { says("The kitchen tap drips") }
        press("app Order Supply"); press("more Shampoo", find: true); seen("supplies"); back()
        app.tabBars.buttons["Messages"].tap(); wait("talk Lena Fischer"); seen("messages"); on("talk Lena Fischer").tap(); type("write", "I am on my way"); on("say").tap(); settled("the message is on the site") { says("I am on my way") }; seen("chat")
        ask("/trial/say?text=Drive%20**safely**"); settled("an answer comes by itself", 60) { app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Drive safely'")).firstMatch.exists }; seen("answer")
        type("write", "refuse me"); on("say").tap(); wait("refused"); seen("not-taken"); on("refused").tap(); wait("dismiss"); seen("refused"); on("dismiss").tap(); on("close").tap(); settled("nothing is left of it") { !on("refused").exists }

        // a photo goes on being sent once the app is put away: here it is still on its way as that is done
        let sent = did().count; ask("/trial/slow?is=1"); press("camera"); press("shot"); wait("use"); on("use").tap(); settled("the camera is closed") { !on("shot").exists }; press("say"); sleep(1); XCUIDevice.shared.press(.home); sleep(8); ask("/trial/slow?is=0")
        settled("the photo goes out with the app put away", 120) { did().count == sent + 1 }; app.activate(); wait("say"); seen("sent-while-away"); back()

        // a task that is free is theirs with one press
        let before = did().count; app.tabBars.buttons["Tasks"].tap(); press("which free"); press("task 2h CLEAN PINE-11"); press("take"); wait("begin"); settled("the site knows whose it is") { did().count == before + 1 }; back(); wait("task 2h CLEAN PINE-11")

        // it rings by itself before a task begins: the one of tomorrow is laid to begin in half an hour
        wait("task 3h CLEAN BEACH-2"); let was = on("task 3h CLEAN BEACH-2").label; ask("/trial/soon?task=3484813&in=2"); drag(up: true); settled("the phone was told of the change", 100) { on("task 3h CLEAN BEACH-2").label != was }; seen("tomorrow-is-soon")
        XCUIDevice.shared.press(.home); let ring = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'BEACH-2'")).firstMatch; settled("the phone rings before a task", 220) { ring.exists }; seen("reminder"); ring.tap(); wait("begin"); seen("from-the-reminder"); night(true); press("more"); seen("dark-task")

        // signing out: nothing of it stays
        back(); seen("dark"); night(false); widget(); press("you"); wait("signout"); seen("you"); on("erase").tap(); let ask = app.alerts.buttons["Ask to be erased"]; settled("it says what erasing is") { ask.exists }; seen("erase"); ask.tap(); let undo = app.alerts.buttons["Take it back"]; settled("it was asked for") { undo.exists }; seen("erase-asked"); undo.tap(); settled("it was taken back") { ask.exists }; app.alerts.buttons["Cancel"].tap(); on("signout").tap(); let sure = app.buttons.matching(NSPredicate(format: "label == 'Sign out' AND identifier != 'signout'")).firstMatch; settled("it asks once more") { sure.exists }; sure.tap(); wait("contact", 30); seen("signed-out"); night(true); seen("dark-sign-in"); night(false)
    }
}
