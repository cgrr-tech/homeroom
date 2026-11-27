// Homeroom Bar: a tiny menu bar countdown for today's classes.
// Reads ../data/homeroom.json (read-only). Never writes anything, never uses the network.
import AppKit

struct ClassBlock {
    let code: String, name: String, room: String
    let start: Date, end: Date
    var isEvent = false
    var short: String {
        if isEvent {
            // "PNB SI (Exam #3)" -> "PNB SI"; keep it short for the menu bar.
            var t = code
            if let r = t.range(of: " (") { t = String(t[..<r.lowerBound]) }
            return t.count > 18 ? String(t.prefix(17)) + "…" : t
        }
        return String(code.split(whereSeparator: { $0 == " " || $0 == "-" }).first ?? Substring(code))
    }
}

final class Bar: NSObject, NSApplicationDelegate {
    let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    let dataURL: URL
    var courses: [[String: Any]] = []
    var events: [[String: Any]] = []
    var breakDays = Set<String>()
    var lastMod: Date?
    var timer: Timer?
    let cal = Calendar.current

    init(dataURL: URL) { self.dataURL = dataURL }

    func applicationDidFinishLaunching(_ n: Notification) {
        refresh()
        timer = Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { [weak self] _ in self?.refresh() }
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] _ in self?.refresh() }
    }

    // MARK: data
    func loadIfChanged() {
        let mod = (try? FileManager.default.attributesOfItem(atPath: dataURL.path)[.modificationDate]) as? Date
        guard mod != lastMod || lastMod == nil else { return }
        lastMod = mod
        guard let d = try? Data(contentsOf: dataURL),
              let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { courses = []; return }
        courses = j["courses"] as? [[String: Any]] ?? []
        breakDays = []
        events = j["events"] as? [[String: Any]] ?? []
        for e in j["events"] as? [[String: Any]] ?? [] {
            let t = (e["title"] as? String ?? "").lowercased()
            let allDay = (e["start"] as? String ?? "").isEmpty
            if allDay && (t.contains("break") || t.contains("no class") || t.contains("holiday")),
               let date = e["date"] as? String { breakDays.insert(date) }
        }
    }

    static let dayNums: [String: Int] = ["sun": 1, "su": 1, "mon": 2, "m": 2, "tue": 3, "tu": 3, "t": 3,
        "wed": 4, "w": 4, "thu": 5, "th": 5, "r": 5, "fri": 6, "f": 6, "sat": 7, "sa": 7]

    func ymd(_ d: Date) -> String {
        let c = cal.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }

    func at(_ hhmm: String, on day: Date) -> Date? {
        let p = hhmm.split(separator: ":").compactMap { Int($0) }
        guard p.count == 2 else { return nil }
        return cal.date(bySettingHour: p[0], minute: p[1], second: 0, of: day)
    }

    func classes(on day: Date) -> [ClassBlock] {
        let key = ymd(day)
        var out: [ClassBlock] = []
        // Timed events you add in Homeroom (study sessions, SI, office hours, exams).
        for e in events where (e["date"] as? String) == key {
            guard let s = at(e["start"] as? String ?? "", on: day) else { continue }
            let end = at(e["end"] as? String ?? "", on: day).flatMap { $0 > s ? $0 : nil } ?? s.addingTimeInterval(3600)
            out.append(ClassBlock(code: e["title"] as? String ?? "Event", name: "", room: e["location"] as? String ?? "",
                                  start: s, end: end, isEvent: true))
        }
        if breakDays.contains(key) { return out.sorted { $0.start < $1.start } }
        let wd = cal.component(.weekday, from: day)
        for c in courses {
            let days = (c["days"] as? [String] ?? []).compactMap { Bar.dayNums[$0.lowercased()] }
            guard days.contains(wd),
                  let s = at(c["start"] as? String ?? "", on: day),
                  let e = at(c["end"] as? String ?? "", on: day), e > s else { continue }
            out.append(ClassBlock(code: c["code"] as? String ?? "", name: c["name"] as? String ?? "",
                                  room: c["room"] as? String ?? "", start: s, end: e))
        }
        return out.sorted { $0.start < $1.start }
    }

    // MARK: formatting
    func span(_ secs: TimeInterval) -> String {
        let m = Int((secs / 60).rounded(.up))
        if m < 1 { return "<1m" }
        if m < 60 { return "\(m)m" }
        let h = m / 60, r = m % 60
        if h >= 24 { return "\(h / 24)d" }
        return r == 0 ? "\(h)h" : "\(h)h \(r)m"
    }

    let clock: DateFormatter = { let f = DateFormatter(); f.dateFormat = "h:mm a"; f.amSymbol = "AM"; f.pmSymbol = "PM"; return f }()
    let dayName: DateFormatter = { let f = DateFormatter(); f.dateFormat = "EEE"; return f }()

    // MARK: render
    func refresh() {
        loadIfChanged()
        let now = Date()
        let today = classes(on: now)
        let current = today.last { $0.start <= now && now < $0.end }
        let nextToday = today.first { $0.start > now }

        var title: String
        var symbol = "book.closed"
        if let c = current {
            title = "\(c.short) · \(span(c.end.timeIntervalSince(now))) left"
            symbol = "book"
            if let n = nextToday, n.start.timeIntervalSince(c.end) < 30 * 60 {
                title += "  →  \(n.short)"
            }
        } else if let n = nextToday {
            title = "\(n.short) in \(span(n.start.timeIntervalSince(now)))"
        } else if let (d, n) = nextAfterToday(now) {
            let tomorrow = cal.isDate(d, inSameDayAs: cal.date(byAdding: .day, value: 1, to: now)!)
            title = "\(n.short) \(tomorrow ? "tmrw" : dayName.string(from: d)) \(clock.string(from: n.start))"
            symbol = "moon.zzz"
        } else {
            title = "No classes"
            symbol = "moon.zzz"
        }

        if let b = item.button {
            b.image = NSImage(systemSymbolName: symbol, accessibilityDescription: "Homeroom")
            b.image?.isTemplate = true
            b.imagePosition = .imageLeading
            b.attributedTitle = NSAttributedString(string: " " + title,
                attributes: [.font: NSFont.monospacedDigitSystemFont(ofSize: NSFont.systemFontSize, weight: .medium)])
        }
        item.menu = buildMenu(now: now, today: today, current: current, next: nextToday)
    }

    func nextAfterToday(_ now: Date) -> (Date, ClassBlock)? {
        for i in 1...21 {
            guard let d = cal.date(byAdding: .day, value: i, to: cal.startOfDay(for: now)) else { continue }
            if let first = classes(on: d).first { return (d, first) }
        }
        return nil
    }

    func buildMenu(now: Date, today: [ClassBlock], current: ClassBlock?, next: ClassBlock?) -> NSMenu {
        let m = NSMenu()
        func label(_ s: String, bold: Bool = false, dim: Bool = false) {
            let i = NSMenuItem(title: s, action: nil, keyEquivalent: "")
            i.attributedTitle = NSAttributedString(string: s, attributes: [
                .font: bold ? NSFont.boldSystemFont(ofSize: 13) : NSFont.menuFont(ofSize: 13),
                .foregroundColor: dim ? NSColor.secondaryLabelColor : NSColor.labelColor])
            i.isEnabled = false
            m.addItem(i)
        }
        if let c = current {
            label("In \(c.code) until \(clock.string(from: c.end))", bold: true)
            label("\(span(c.end.timeIntervalSince(now))) left\(c.room.isEmpty ? "" : " · " + c.room)", dim: true)
        } else if let n = next {
            label("Next: \(n.code) at \(clock.string(from: n.start))", bold: true)
            label("Starts in \(span(n.start.timeIntervalSince(now)))\(n.room.isEmpty ? "" : " · " + n.room)", dim: true)
        } else if let (d, n) = nextAfterToday(now) {
            label("Done for today", bold: true)
            label("Next: \(n.code), \(dayName.string(from: d)) \(clock.string(from: n.start))", dim: true)
        } else {
            label("No upcoming classes", bold: true)
        }

        m.addItem(.separator())
        label(breakDays.contains(ymd(now)) ? "Today · Break" : "Today", bold: true)
        if today.isEmpty { label("No classes", dim: true) }
        for c in today {
            let done = c.end <= now
            let mark = done ? "✓ " : (c === current ? "● " : "   ")
            label("\(mark)\(clock.string(from: c.start))–\(clock.string(from: c.end))  \(c.code)", dim: done)
        }

        m.addItem(.separator())
        let open = NSMenuItem(title: "Open Homeroom", action: #selector(openHomeroom), keyEquivalent: "o")
        open.target = self
        m.addItem(open)
        let quit = NSMenuItem(title: "Quit Homeroom Bar", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        m.addItem(quit)
        return m
    }

    @objc func openHomeroom() {
        let app = dataURL.deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("Homeroom.app")
        NSWorkspace.shared.openApplication(at: app, configuration: NSWorkspace.OpenConfiguration())
    }
}

func === (a: ClassBlock, b: ClassBlock?) -> Bool { b != nil && a.code == b!.code && a.start == b!.start }

// The app lives in the Homeroom folder; data is next to it.
let homeroom = Bundle.main.bundleURL.deletingLastPathComponent()
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let bar = Bar(dataURL: homeroom.appendingPathComponent("data/homeroom.json"))
app.delegate = bar
app.run()
