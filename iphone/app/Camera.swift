// The camera of the app: what is taken here is of now, and says so on the photo. What Mench is, in full: https://mench.com/about
import AVFoundation
import SwiftUI

struct Camera: View {
    let shots: Shots; @State private var eye = Eye(); @State private var photos: [String]; @State private var may = AVCaptureDevice.authorizationStatus(for: .video); @State private var busy = false; @Environment(\.openURL) private var open
    init(shots: Shots) { self.shots = shots; _photos = State(initialValue: shots.had) }
    private func close() { Way.shared.shots = nil }
    private func take() { guard !busy, photos.count < shots.most else { return }; busy = true; eye.take { p in if let p { photos.append(Shot.keep(p)) }; busy = false } }
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if may == .denied || may == .restricted {
                VStack(spacing: 20) { Text(said("nocamera")).multilineTextAlignment(.center); Button(said("settings")) { open(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(.borderedProminent) }.padding(32)
            } else {
                Seen(eye: eye).ignoresSafeArea()
                VStack(spacing: 14) {
                    Spacer()
                    if !photos.isEmpty { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8) { ForEach(photos, id: \.self) { f in Button { photos.removeAll { $0 == f } } label: { Picture(url: f, wide: 200).frame(width: 60, height: 60).clipShape(RoundedRectangle(cornerRadius: 8)) }.accessibilityLabel(said("dismiss")) } }.padding(.horizontal, 16) } }
                    ZStack {
                        Button(action: take) { Circle().fill(busy ? .gray : .white).padding(8).overlay(Circle().stroke(.white, lineWidth: 4)).frame(width: 76, height: 76) }.accessibilityLabel(said("photo")).accessibilityIdentifier("shot")
                        if !photos.isEmpty { HStack { Spacer(); Button { close(); shots.done(photos) } label: { Text(said("use") + "  \(photos.count)").font(.headline).padding(12) }.accessibilityIdentifier("use").disabled(busy) } }
                    }.padding(.horizontal, 16)
                }.padding(.bottom, 16)
            }
            VStack { HStack { Button(action: close) { Icon("far fa-xmark", 24).frame(width: 48, height: 48).background(.black.opacity(0.35), in: Circle()) }.accessibilityLabel(said("cancel")).accessibilityIdentifier("close"); Spacer() }; Spacer() }.padding(12)
        }.foregroundStyle(.white).tint(.white).environment(\.colorScheme, .dark).statusBarHidden()
        .task { if may == .notDetermined { _ = await AVCaptureDevice.requestAccess(for: .video); may = AVCaptureDevice.authorizationStatus(for: .video) }; if may == .authorized { eye.begin() } }.onDisappear { eye.end() }
    }
}
/// what the phone sees, and one photo of it at a time
final class Eye: NSObject, AVCapturePhotoCaptureDelegate {
    let session = AVCaptureSession(); private let out = AVCapturePhotoOutput(), line = DispatchQueue(label: "camera"); private var given: ((UIImage?) -> Void)?, ready = false
    func begin() { line.async { [self] in
        if !ready, let d = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back), let i = try? AVCaptureDeviceInput(device: d) { session.beginConfiguration(); session.sessionPreset = .photo; if session.canAddInput(i) { session.addInput(i) }; if session.canAddOutput(out) { session.addOutput(out) }; session.commitConfiguration(); ready = true }
        if ready { session.startRunning() }
    } }
    func end() { line.async { [self] in if session.isRunning { session.stopRunning() } } }
    func take(_ done: @escaping (UIImage?) -> Void) {
        #if targetEnvironment(simulator)
        // (a simulator sees nothing: a picture made up here stands for a photo, so that all the rest can be tried)
        let n = Int.random(in: 0..<360); done(UIGraphicsImageRenderer(size: CGSize(width: 1200, height: 1600)).image { c in UIColor(hue: CGFloat(n) / 360, saturation: 0.35, brightness: 0.9, alpha: 1).setFill(); c.fill(CGRect(x: 0, y: 0, width: 1200, height: 1600)); UIColor(white: 1, alpha: 0.5).setFill(); c.cgContext.fillEllipse(in: CGRect(x: 250, y: 450, width: 700, height: 700)) })
        #else
        given = done; line.async { [self] in guard session.isRunning else { DispatchQueue.main.async { done(nil) }; return }; let s = AVCapturePhotoSettings(); s.flashMode = out.supportedFlashModes.contains(.auto) ? .auto : .off; out.capturePhoto(with: s, delegate: self) }
        #endif
    }
    func photoOutput(_ o: AVCapturePhotoOutput, didFinishProcessingPhoto p: AVCapturePhoto, error: Error?) { let i = p.fileDataRepresentation().flatMap(UIImage.init(data:)); DispatchQueue.main.async { self.given?(i); self.given = nil } }
}
private struct Seen: UIViewRepresentable {
    let eye: Eye
    final class V: UIView { override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self } }
    func makeUIView(context: Context) -> V { let v = V(), l = v.layer as! AVCaptureVideoPreviewLayer; l.session = eye.session; l.videoGravity = .resizeAspect; return v }
    func updateUIView(_ v: V, context: Context) {}
}
/// A photo as it is kept: no larger than Mench says a photo of the app is, with the time it was taken on it, and with nothing of where
@MainActor enum Shot {
    static func keep(_ photo: UIImage, _ at: Date = Date()) -> String {
        let h = Phone.shared.world?.held, wide = CGFloat(h?.number("wide", or: 1600) ?? 1600), by = min(1, wide / max(photo.size.width, photo.size.height)), size = CGSize(width: (photo.size.width * by).rounded(), height: (photo.size.height * by).rounded()), f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        let made = UIGraphicsImageRenderer(size: size, format: f).image { _ in
            photo.draw(in: CGRect(origin: .zero, size: size)); let s = max(size.width, size.height) / 34, dark = NSShadow(); dark.shadowBlurRadius = s / 5; dark.shadowColor = UIColor.black
            (at.formatted(date: .abbreviated, time: .shortened) as NSString).draw(at: CGPoint(x: s * 0.7, y: size.height - s * 2), withAttributes: [.font: UIFont.boldSystemFont(ofSize: s), .foregroundColor: UIColor.white, .shadow: dark])
        }
        let to = Phone.photos.appending(path: UUID().uuidString + ".jpg"); try? made.jpegData(compressionQuality: CGFloat(h?.number("good", or: 75) ?? 75) / 100)?.write(to: to); return to.path
    }
}
