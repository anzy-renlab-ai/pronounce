// cjs.swift — talk to one Chrome by process id (the plain `tell application "Google Chrome"`
// is delivered to any running Chrome with that bundle id; on 2026-12-08 it reached a headless one).
//
//   cjs wlist <pid>                         windows: index | id | active tab | name
//   cjs tlist <pid> <window-index>          tabs: index | id | title | url
//   cjs js <pid> <window-index> <tab-index> <js-file> [<js-file> ...]
//   cjs newtab <pid> <window-index> <url>   makes a tab at the end (raises Chrome), prints its index
//   cjs active <pid> <window-index> [n]     reads (or sets) the active tab index
import Foundation

func four(_ text: String) -> UInt32 {
    let b = Array(text.utf8)
    precondition(b.count == 4, "four-character code expected, got \(text)")
    return UInt32(b[0]) << 24 | UInt32(b[1]) << 16 | UInt32(b[2]) << 8 | UInt32(b[3])
}
func spec(want: String, form: String, seld: NSAppleEventDescriptor, from: NSAppleEventDescriptor?) -> NSAppleEventDescriptor {
    var rec = AEDesc()
    var w = four(want), f = four(form)
    AECreateList(nil, 0, true, &rec)
    AEPutParamPtr(&rec, four("want"), four("type"), &w, 4)
    AEPutParamPtr(&rec, four("form"), four("enum"), &f, 4)
    AEPutParamDesc(&rec, four("seld"), seld.aeDesc)
    AEPutParamDesc(&rec, four("from"), (from ?? NSAppleEventDescriptor.null()).aeDesc)
    rec.descriptorType = four("obj ")
    return NSAppleEventDescriptor(aeDescNoCopy: &rec)
}
func win(_ i: Int32) -> NSAppleEventDescriptor { spec(want: "cwin", form: "indx", seld: NSAppleEventDescriptor(int32: i), from: nil) }
func tab(_ w: Int32, _ t: Int32) -> NSAppleEventDescriptor { spec(want: "CrTb", form: "indx", seld: NSAppleEventDescriptor(int32: t), from: win(w)) }
func prop(_ code: String, _ of: NSAppleEventDescriptor) -> NSAppleEventDescriptor { spec(want: "prop", form: "prop", seld: NSAppleEventDescriptor(typeCode: four(code)), from: of) }

final class Chrome {
    let pid: pid_t
    init(_ pid: pid_t) { self.pid = pid }
    func send(_ cls: String, _ id: String, _ direct: NSAppleEventDescriptor, _ params: [(String, NSAppleEventDescriptor)] = []) -> (NSAppleEventDescriptor?, String) {
        let target = NSAppleEventDescriptor(processIdentifier: pid)
        let ev = NSAppleEventDescriptor(eventClass: four(cls), eventID: four(id), targetDescriptor: target, returnID: AEReturnID(kAutoGenerateReturnID), transactionID: AETransactionID(kAnyTransactionID))
        ev.setParam(direct, forKeyword: four("----"))
        for (k, v) in params { ev.setParam(v, forKeyword: four(k)) }
        do {
            let reply = try ev.sendEvent(options: [.waitForReply], timeout: 60)
            if reply.descriptorType == four("errr") {
                return (nil, "error \(reply.int32Value): \(reply.forKeyword(four("errs"))?.stringValue ?? "")")
            }
            let errn = reply.forKeyword(four("errn"))
            if let errn, errn.descriptorType != 0, errn.descriptorType != four("null"), errn.int32Value != 0 {
                return (nil, "error \(errn.int32Value): \(reply.forKeyword(four("errs"))?.stringValue ?? "")")
            }
            let d = reply.descriptorType == four("aevt") ? reply.paramDescriptor(forKeyword: four("----")) : reply
            if d == nil || d!.descriptorType == 0 || d!.descriptorType == four("null") || d!.descriptorType == four("msng") { return (nil, "missing value") }
            return (d, "ok")
        } catch {
            let ns = error as NSError
            return (nil, "send error \(ns.domain) \(ns.code) \(ns.localizedDescription)")
        }
    }
    func text(_ o: NSAppleEventDescriptor) -> (String, String) {
        let (r, s) = send("core", "getd", o)
        guard let r else { return ("", s) }
        switch r.descriptorType {
        case four("long"), four("magn"), four("shor"): return (String(r.int32Value), s)
        case four("doub"): return (String(r.doubleValue), s)
        case four("bool"): return (r.booleanValue ? "true" : "false", s)
        default: return (r.stringValue ?? "", s)
        }
    }
}

let a = CommandLine.arguments
guard a.count >= 3, Int32(a[2]) != nil, Int32(a[2])! > 0 else {
    FileHandle.standardError.write("usage: cjs wlist <pid> | tlist <pid> <widx> | js <pid> <widx> <tidx> <file>... | newtab <pid> <widx> <url> | active <pid> <widx> [n]\n".data(using: .utf8)!)
    exit(2)
}
let c = Chrome(pid_t(Int32(a[2])!))
func fail(_ s: String) -> Never { fputs("cjs: \(s)\n", stderr); exit(1) }
switch a[1] {
case "wlist":
    var lastOk = false
    for wi in Int32(1)...40 {
        let (id, s1) = c.text(prop("ID  ", win(wi)))
        if !s1.hasPrefix("ok") { if lastOk { break } else { fail("window \(wi): \(s1)") } }
        lastOk = true
        let (act, _) = c.text(prop("acTI", win(wi)))
        let (name, _) = c.text(prop("pnam", win(wi)))
        print("\(wi) | \(id) | active \(act) | \(name.prefix(60))")
    }
case "tlist":
    let wi = Int32(a[3])!
    var lastOk = false
    for ti in Int32(1)...80 {
        let (id, s1) = c.text(prop("ID  ", tab(wi, ti)))
        if !s1.hasPrefix("ok") { if lastOk { break } else { fail("tab \(ti): \(s1)") } }
        lastOk = true
        let (title, _) = c.text(prop("pnam", tab(wi, ti)))
        let (url, _) = c.text(prop("URL ", tab(wi, ti)))
        print("\(ti) | \(id) | \(title.prefix(50)) | \(url.prefix(160))")
    }
case "js":
    guard a.count >= 6, let wi = Int32(a[3]), let ti = Int32(a[4]) else { fail("js needs <widx> <tidx> <file>...") }
    for f in a[5...] {
        guard let code = try? String(contentsOfFile: f, encoding: .utf8) else { fail("cannot read \(f)") }
        let (r, s) = c.send("CrSu", "ExJa", tab(wi, ti), [("JvSc", NSAppleEventDescriptor(string: code))])
        var shown = "nil"
        if let r = r {
            let t = r.descriptorType
            if t == four("utxt") || t == four("utf8") || t == four("TEXT") {
                shown = r.stringValue ?? ""
            } else {
                shown = "type " + String(t, radix: 16) + " int " + String(r.int32Value)
            }
        }
        let name = String(f.split(separator: "/").last ?? "?")
        print("[" + name + "] " + shown + (s.hasPrefix("ok") ? "" : " | " + s))
        if !s.hasPrefix("ok") { exit(1) }
    }
case "newtab":
    // `make new tab at end of tabs of window w with properties {URL: url}`; shapes of the event are tried in turn
    guard a.count >= 5, let wi = Int32(a[3]) else { fail("newtab needs <widx> <url>") }
    let props = NSAppleEventDescriptor.record()
    props.setDescriptor(NSAppleEventDescriptor(string: a[4]), forKeyword: four("URL "))
    let eAll = NSAppleEventDescriptor(enumCode: four("all "))
    let eEnd = NSAppleEventDescriptor(enumCode: four("end "))
    let everyTab = spec(want: "CrTb", form: "abso", seld: eAll, from: win(wi))
    let variants: [(String, NSAppleEventDescriptor, [(String, NSAppleEventDescriptor)])] = [
        ("V1 type+insh(end of window)", NSAppleEventDescriptor(typeCode: four("CrTb")), [("insh", spec(want: "CrTb", form: "kpos", seld: eEnd, from: win(wi))), ("prdt", props)]),
        ("V2 type+insh(end of every tab)", NSAppleEventDescriptor(typeCode: four("CrTb")), [("insh", spec(want: "CrTb", form: "kpos", seld: eEnd, from: everyTab)), ("prdt", props)]),
        ("V3 direct(end of window)", spec(want: "CrTb", form: "kpos", seld: eEnd, from: win(wi)), [("prdt", props)]),
        ("V4 direct(end of every tab)", spec(want: "CrTb", form: "kpos", seld: eEnd, from: everyTab), [("prdt", props)]),
        ("V5 type+insh(window)", NSAppleEventDescriptor(typeCode: four("CrTb")), [("insh", win(wi)), ("prdt", props)]),
    ]
    var done = false
    for (name, direct, params) in variants {
        let (r, s2) = c.send("core", "crel", direct, params)
        if s2.hasPrefix("ok") || (r == nil && s2 == "missing value") {
            print("made (" + name + ") | " + s2)
            done = true
            break
        }
        print("failed (" + name + "): " + s2)
    }
    if !done { exit(1) }
case "active":
    guard a.count >= 4, let wi = Int32(a[3]) else { fail("active needs <widx> [n]") }
    if a.count >= 5 {
        let (r, s) = c.send("core", "sdat", NSAppleEventDescriptor(int32: Int32(a[4])!), [("kdat", prop("acTI", win(wi)))])
        _ = r; print(s)
    } else {
        let (v, s) = c.text(prop("acTI", win(wi))); print("\(v) \(s)")
    }
default:
    fail("unknown command \(a[1])")
}
