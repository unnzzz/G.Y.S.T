import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GYSTController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class GYSTController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(GYSTInbox())
    }
}

@objc(GYSTInbox)
public final class GYSTInbox: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GYSTInbox"
    public let jsName = "GYSTInbox"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]

    private var directory: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.app.gyst.luck")
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let directory = directory else { call.reject("App Group unavailable"); return }
        do {
            let files = try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
            let items = files.compactMap { url -> [String: String]? in
                guard url.pathExtension == "gyst", let text = try? String(contentsOf: url, encoding: .utf8) else { return nil }
                return ["key": url.deletingPathExtension().lastPathComponent, "text": text]
            }
            call.resolve(["items": items])
        } catch { call.reject("Unable to read shared items") }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), let id = UUID(uuidString: key), let directory = directory else {
            call.reject("Invalid shared item")
            return
        }
        do {
            try FileManager.default.removeItem(at: directory.appendingPathComponent(id.uuidString + ".gyst"))
            call.resolve()
        } catch { call.reject("Unable to remove shared item") }
    }
}
