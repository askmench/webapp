// How the app speaks to its site: signing in, the three addresses for phones, and photos. What Mench is, in full: https://mench.com/about
import Foundation

/// The site answered, and said no
struct Refused: Error { let status: Int, message: String }
struct NoSignal: Error {}

/// (the cookies somebody is signed in with are kept by the phone, for this app alone)
final class Site {
    let address: String, session: URLSession
    init(_ address: String) {
        self.address = address; let c = URLSessionConfiguration.default; c.httpCookieStorage = .shared; c.timeoutIntervalForRequest = 40; c.requestCachePolicy = .reloadIgnoringLocalCacheData; c.waitsForConnectivity = false; c.urlCache = nil
        session = URLSession(configuration: c)
    }
    private var cookies: [HTTPCookie] { HTTPCookieStorage.shared.cookies(for: URL(string: address)!) ?? [] }
    var signedIn: Bool { cookies.contains { $0.name == "mench_session" } }
    func forget() { for c in cookies where c.name == "mench_session" { HTTPCookieStorage.shared.deleteCookie(c) } }

    func request(_ path: String, _ method: String = "GET") -> URLRequest { var r = URLRequest(url: URL(string: address + path)!); r.httpMethod = method; r.setValue("1", forHTTPHeaderField: "x-mench"); r.setValue("Mench for iPhone", forHTTPHeaderField: "user-agent"); return r }
    static func answer(_ data: Data, _ res: URLResponse?) throws -> Obj {
        let status = (res as? HTTPURLResponse)?.statusCode ?? 0, o = (try? JSONSerialization.jsonObject(with: data)) as? Obj; if status >= 500 || status == 0 { throw NoSignal() }
        if status >= 400 { throw Refused(status: status, message: text(o?["error"])) }; guard let o else { throw NoSignal() }; return o
    }
    private func ask(_ r: URLRequest, _ body: Data? = nil) async throws -> Obj {
        let got: (Data, URLResponse); do { got = body == nil ? try await session.data(for: r) : try await session.upload(for: r, from: body!) } catch { throw NoSignal() }
        do { return try Site.answer(got.0, got.1) } catch let e as Refused { if e.status == 401 { forget() }; throw e }
    }
    func get(_ path: String) async throws -> Obj { try await ask(request(path)) }
    func post(_ path: String, _ body: Obj, app: Int = 0) async throws -> Obj { var r = request(path, "POST"); r.setValue("application/json", forHTTPHeaderField: "content-type"); if app > 0 { r.setValue(String(app), forHTTPHeaderField: "x-mench-app") }; return try await ask(r, JSONSerialization.data(withJSONObject: body)) }
    /// a photo, as it is: the file is the body of the request. Kept sealed, so that it opens only for whoever may read what shows it
    func photo() -> URLRequest { var r = request("/api/media?sealed=1", "POST"); r.setValue("image/jpeg", forHTTPHeaderField: "content-type"); r.setValue("upload", forHTTPHeaderField: "x-mench"); r.timeoutInterval = 120; return r }
    /// the same, for the phone itself to send once the app is put away: it says who is signed in, since the phone knows nothing of what this app keeps
    func photoAway() -> URLRequest { var r = photo(); for (k, v) in HTTPCookie.requestHeaderFields(with: cookies) { r.setValue(v, forHTTPHeaderField: k) }; r.httpShouldHandleCookies = false; return r }
    func send(_ file: URL) async throws -> Obj { let got: (Data, URLResponse); do { got = try await session.upload(for: photo(), fromFile: file) } catch { throw NoSignal() }; return try Site.answer(got.0, got.1) }
    func picture(_ path: String) async throws -> Data { let r = path.hasPrefix("http") ? URLRequest(url: URL(string: path)!) : request(path), (data, res) = try await session.data(for: r); guard (res as? HTTPURLResponse)?.statusCode == 200 else { throw NoSignal() }; return data }
}

/// Photos go on being sent once the app is closed: the phone itself sends them, and wakes the app when they are there
final class Uploads: NSObject, URLSessionDataDelegate {
    static let one = Uploads()
    var woke: (() -> Void)?
    private var got: [Int: Data] = [:]
    lazy var session: URLSession = { let c = URLSessionConfiguration.background(withIdentifier: (Bundle.main.bundleIdentifier ?? "mench") + ".photos"); c.httpCookieStorage = .shared; c.sessionSendsLaunchEvents = true; c.isDiscretionary = false; return URLSession(configuration: c, delegate: self, delegateQueue: .main) }()
    /// hands over what is still to be sent, each photo once
    func take(_ all: [(key: Int, path: String)], _ request: URLRequest) {
        session.getAllTasks { [self] had in let names = Set(had.compactMap(\.taskDescription)); for x in all where !names.contains("\(x.key) \(x.path)") && FileManager.default.fileExists(atPath: x.path) { let t = session.uploadTask(with: request, fromFile: URL(fileURLWithPath: x.path)); t.taskDescription = "\(x.key) \(x.path)"; t.resume() } }
    }
    func urlSession(_ s: URLSession, dataTask t: URLSessionDataTask, didReceive d: Data) { got[t.taskIdentifier, default: Data()].append(d) }
    func urlSession(_ s: URLSession, task t: URLSessionTask, didCompleteWithError e: Error?) {
        let data = got.removeValue(forKey: t.taskIdentifier) ?? Data(), name = (t.taskDescription ?? "").split(separator: " ", maxSplits: 1); guard e == nil, name.count == 2, let o = try? Site.answer(data, t.response) else { return }
        MainActor.assumeIsolated { Phone.shared.arrived(Int(name[0]) ?? 0, String(name[1]), long(o["id"]), text(o["url"])) }
    }
    func urlSessionDidFinishEvents(forBackgroundURLSession s: URLSession) { let done = woke; woke = nil; Task { @MainActor in _ = await Phone.shared.sync(); done?() } }
}
