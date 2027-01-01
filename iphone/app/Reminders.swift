// What the phone does by itself: it rings before a task, sends what waits, reads what is new, and shows what comes next on the Home Screen. What Mench is, in full: https://mench.com/about
import BackgroundTasks
import SwiftUI
import UserNotifications
import WidgetKit

/// It rings with no signal at all: each is set on the phone as soon as the task is known here. A phone set to silence lets it through, as long as its owner allows that
@MainActor enum Reminders {
    private static var had: [Reminder] = []
    static func ask() { UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in } }
    static func set(_ w: World?) {
        let all = w?.reminders(Date(), here: .current) ?? []; if all == had { return }; had = all; let c = UNUserNotificationCenter.current(); c.removeAllPendingNotificationRequests(); if w == nil { c.removeAllDeliveredNotifications() }
        for r in all { c.add(UNNotificationRequest(identifier: "task \(r.task)", content: content(r), trigger: UNTimeIntervalNotificationTrigger(timeInterval: max(1, r.at.timeIntervalSinceNow), repeats: false))) }
    }
    /// what keeps this phone from ringing: the word that says so
    static func look() async { Phone.shared.mute = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .denied ? "remindersoff" : "" }
    static func content(_ r: Reminder) -> UNNotificationContent {
        let n = UNMutableNotificationContent(); n.title = r.title; n.body = [said(r.start ? "starts" : "dueat", Say.hour(r.hour)), r.home].filter { !$0.isEmpty }.joined(separator: " · "); n.sound = .default; n.interruptionLevel = .timeSensitive; n.userInfo = ["task": r.task]; return n
    }
}

/// Reads and sends while the app is closed, when the phone lets it: tomorrow's work is there before anybody opens the app
enum Background {
    private static let often = (Bundle.main.bundleIdentifier ?? "mench") + ".often"
    static func known() { BGTaskScheduler.shared.register(forTaskWithIdentifier: often, using: .main) { t in
        soon(); let work = Task { @MainActor in let done = await Phone.shared.sync(); t.setTaskCompleted(success: done) }; t.expirationHandler = { work.cancel() }
    } }
    static func soon() { let r = BGAppRefreshTaskRequest(identifier: often); r.earliestBeginDate = Date(timeIntervalSinceNow: 1800); try? BGTaskScheduler.shared.submit(r) }
}

/// What the Home Screen shows is laid where the widget finds it (widget/Widget.swift): the next tasks, and nothing else of Mench
@MainActor enum Shown {
    static let group = "group." + (Bundle.main.bundleIdentifier ?? "mench")
    static func next(_ w: World?, old: Bool) {
        guard let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else { return }
        let rows: [Obj] = old ? [] : (w?.next(Say.now) ?? []).prefix(6).map { t in ["id": t.id, "title": t.title, "day": t.at?.day ?? "", "hour": t.at?.hour.map(Say.hour) ?? "", "where": [t.home?.name ?? "", t.home?.bio ?? ""].filter { !$0.isEmpty }.joined(separator: ", "), "ends": (t.due ?? t.start)?.date(in: .current)?.timeIntervalSince1970 ?? 0] }
        // (the widget takes the copy for too old by itself, to the hour: nobody may have opened the app since)
        let days = w?.held.number("shows", or: 3) ?? 0, until = w == nil ? 0 : ((Phone.shared.at.timeIntervalSince1970 + Double(days) * 86400) / 3600).rounded(.down) * 3600
        let shown: Obj = ["rows": rows, "head": said("next"), "none": said(w == nil ? "signin" : "nonext"), "old": said("tooold", days), "until": until, "words": ["today": said("today"), "tomorrow": said("tomorrow"), "yesterday": said("yesterday")]], data = Data(Store.json(shown).utf8), to = folder.appending(path: "next.json")
        if (try? Data(contentsOf: to)) != data { try? data.write(to: to, options: .atomic); WidgetCenter.shared.reloadAllTimelines() }
    }
}
