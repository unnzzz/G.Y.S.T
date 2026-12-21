import UIKit
import Social
import UniformTypeIdentifiers

final class ShareController: SLComposeServiceViewController {
    private var link = ""
    private var loading = false

    override func viewDidLoad() {
        super.viewDidLoad()
        placeholder = "Add a note for your private GYST inbox"
        title = "Save to GYST"
        let items = extensionContext?.inputItems as? [NSExtensionItem] ?? []
        let attachments = items.flatMap { $0.attachments ?? [] }
        for type in [UTType.url, UTType.plainText] {
            guard let provider = attachments.first(where: {
                $0.hasItemConformingToTypeIdentifier(type.identifier)
            }) else { continue }
            loading = true
            provider.loadItem(forTypeIdentifier: type.identifier, options: nil) { [weak self] item, _ in
                let value = (item as? URL)?.absoluteString ?? (item as? String) ?? ""
                DispatchQueue.main.async {
                    guard let self = self else { return }
                    if type == .url { self.link = value }
                    else if self.textView.text.isEmpty { self.textView.text = value }
                    self.loading = false
                    self.validateContent()
                }
            }
            break
        }
    }

    override func isContentValid() -> Bool {
        !loading && (!link.isEmpty || !(contentText ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
    }

    override func didSelectPost() {
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.app.gyst.luck") else {
            extensionContext?.cancelRequest(withError: CocoaError(.fileWriteNoPermission))
            return
        }
        let note = String((contentText ?? "").prefix(1800))
        let text = note.contains(link) ? note : note + "\n" + link
        do {
            let file = dir.appendingPathComponent(UUID().uuidString + ".gyst")
            try Data(text.utf8).write(to: file, options: [.atomic, .completeFileProtection])
            extensionContext?.completeRequest(returningItems: nil)
        } catch {
            extensionContext?.cancelRequest(withError: error)
        }
    }
}
