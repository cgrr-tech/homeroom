#!/usr/bin/env python3
"""Read and update Homeroom's data safely.

  python3 tools/homeroom.py summary                 # what's in Homeroom now
  python3 tools/homeroom.py apply changes.json --dry-run   # preview changes
  python3 tools/homeroom.py apply changes.json             # save them

Changes file (every section optional):
{
  "courses": [{"code": "CHEM 201", "name": "Organic Chemistry I", "days": ["Mon","Wed","Fri"],
               "start": "09:00", "end": "09:50", "room": "Hall B 104", "credits": 4,
               "professor": "Prof. Amara Nwosu", "ta": "Chris Alvarez", "color": "Green", "notes": "..."}],
  "assignments": [{"course": "CHEM 201", "title": "Midterm 1", "type": "Exam", "weight": 20,
                   "due": "2026-10-14", "notes": "...", "rename_from": "Exam 1"}],
  "contacts": [{"name": "Prof. Amara Nwosu", "role": "Professor", "org": "CHEM 201 · Office hours Wed 2–4",
                "email": "...", "phone": "...", "tags": ["Office hours"], "notes": "..."}],
  "events": [{"title": "Midterm review", "date": "2026-10-12", "start": "18:00", "end": "19:30",
              "course": "CHEM 201", "location": "Hall B 104", "notes": ""}],
  "tasks": [{"title": "Email Prof. Nwosu about lab makeup", "due": "2026-10-03", "contact": "Prof. Amara Nwosu", "notes": "Ask if Friday works"}],
  "files": [{"course": "CHEM 201", "path": "~/Documents/School/CHEM 201/Exam 1 review"}],
  "remove": {"courses": ["CHEM 201"], "assignments": [{"course": "CHEM 201", "title": "Quiz 9"}],
             "events": [{"title": "...", "date": "..."}]}
}
Items are matched to existing ones (courses by code, assignments by class + title, people by name,
events by title + date, follow-ups by title) and updated in place, so running it twice is safe.
Only the fields you include are changed. Grades ("score") and "done" change only when you include them.

Class "weights" is the grade breakdown by assignment type, the same one the app's class form edits.
A number means every assignment of that type is worth that % ("each"); {"pct": 20, "mode": "split"}
divides 20% evenly across all of them. Assignments of that type then get their weight automatically,
including ones added later. Giving an assignment its own "weight" overrides the breakdown for just
that one. Use null to remove a type's rule.
"""
import argparse
import json
import os
import random
import re
import shutil
import string
import sys
from datetime import date, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "homeroom.json")

ROLES = ["Professor", "TA", "Advisor", "Classmate", "Club", "Recruiter", "Mentor", "Other"]
COLORS = ["Green", "Blue", "Violet", "Orange", "Pink", "Gold", "Teal", "Red"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
TYPES = ["Homework", "Quiz", "Exam", "Paper", "Project", "Lab", "Reading", "Other"]
DAY_ALIASES = {"m": "Mon", "mo": "Mon", "mon": "Mon", "monday": "Mon", "t": "Tue", "tu": "Tue", "tue": "Tue", "tues": "Tue",
               "tuesday": "Tue", "w": "Wed", "we": "Wed", "wed": "Wed", "wednesday": "Wed", "r": "Thu", "th": "Thu",
               "thu": "Thu", "thur": "Thu", "thurs": "Thu", "thursday": "Thu", "f": "Fri", "fr": "Fri", "fri": "Fri",
               "friday": "Fri", "sa": "Sat", "sat": "Sat", "saturday": "Sat", "su": "Sun", "sun": "Sun", "sunday": "Sun"}


def uid():
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=8))


def norm(s):
    return re.sub(r"[\s\-_]+", " ", str(s or "")).strip().lower()


def load(path):
    if not os.path.exists(path):
        sys.exit("Homeroom has no data file yet. Open the Homeroom app once, then try again.")
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    for k in ["contacts", "courses", "assignments", "touches", "deals", "tasks", "events", "files"]:
        d.setdefault(k, [])
    d.setdefault("prefs", {"hideGrades": False})
    return d


def check_date(v, what):
    if v in (None, ""):
        return ""
    try:
        return date.fromisoformat(str(v)).isoformat()
    except ValueError:
        raise SystemExit(f"{what}: '{v}' isn't a date like 2026-10-14")


def check_time(v, what):
    if v in (None, ""):
        return ""
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", str(v).strip())
    if not m or int(m[1]) > 23 or int(m[2]) > 59:
        raise SystemExit(f"{what}: '{v}' isn't a 24-hour time like 09:00 or 14:30")
    return f"{int(m[1]):02d}:{m[2]}"


def check_days(v, what):
    out = []
    for x in (v or []):
        d = DAY_ALIASES.get(str(x).strip().lower().rstrip("."))
        if not d:
            raise SystemExit(f"{what}: '{x}' isn't a weekday")
        if d not in out:
            out.append(d)
    return sorted(out, key=DAYS.index)


def num(v, what):
    if v in (None, ""):
        return ""
    try:
        f = float(str(v).strip().rstrip("%"))
    except ValueError:
        raise SystemExit(f"{what}: '{v}' isn't a number")
    return int(f) if f.is_integer() else round(f, 2)


class Changes:
    def __init__(self):
        self.lines = []

    def add(self, kind, text):
        self.lines.append(f"  {kind:<8} {text}")


def find_contact(d, name):
    return next((c for c in d["contacts"] if norm(c["name"]) == norm(name)), None)


def ensure_contact(d, name, role, org, log):
    c = find_contact(d, name)
    if c:
        return c
    c = {"id": uid(), "name": name.strip(), "role": role, "org": org, "email": "", "phone": "", "tags": [],
         "notes": "", "created": date.today().isoformat()}
    d["contacts"].append(c)
    log.add("+ person", f"{c['name']} ({role})")
    return c


def find_course(d, code):
    return next((c for c in d["courses"] if norm(c.get("code")) == norm(code) or norm(c.get("name")) == norm(code)), None)


def set_fields(obj, new, label, log, kind):
    changed = []
    for k, v in new.items():
        if obj.get(k) != v:
            old = obj.get(k)
            obj[k] = v
            if old not in (None, "", []):
                changed.append(f"{k}: {old} → {v}")
            else:
                changed.append(f"{k}: {v}")
    if changed:
        log.add(kind, f"{label}: " + "; ".join(str(x) for x in changed))


def apply(d, ch, log):
    # People first so classes can link to them.
    for p in ch.get("contacts", []):
        name = (p.get("name") or "").strip()
        if not name:
            raise SystemExit("Every person needs a name")
        role = p.get("role") if p.get("role") in ROLES else None
        c = find_contact(d, name)
        fields = {k: p[k] for k in ("org", "email", "phone", "notes") if k in p}
        if role:
            fields["role"] = role
        if "tags" in p:
            fields["tags"] = list(dict.fromkeys([*(c or {}).get("tags", []), *p["tags"]]))
        if c:
            set_fields(c, fields, c["name"], log, "~ person")
        else:
            c = ensure_contact(d, name, role or "Other", fields.get("org", ""), log)
            set_fields(c, fields, c["name"], Changes(), "")

    used_colors = {c.get("color") for c in d["courses"]}
    for k in ch.get("courses", []):
        code = (k.get("code") or "").strip()
        if not code:
            raise SystemExit("Every class needs a course code (like CHEM 201)")
        c = find_course(d, code)
        is_new = c is None
        if is_new:
            color = k.get("color") if k.get("color") in COLORS else next((x for x in COLORS if x not in used_colors), COLORS[len(d["courses"]) % 8])
            used_colors.add(color)
            c = {"id": uid(), "code": code, "name": k.get("name") or code, "days": [], "start": "", "end": "", "room": "",
                 "credits": "", "professorId": "", "taId": "", "color": color, "notes": ""}
            d["courses"].append(c)
            log.add("+ class", f"{code} · {c['name']}")
        fields = {}
        if "name" in k: fields["name"] = k["name"]
        if "days" in k: fields["days"] = check_days(k["days"], code)
        if "start" in k: fields["start"] = check_time(k["start"], f"{code} start")
        if "end" in k: fields["end"] = check_time(k["end"], f"{code} end")
        if "room" in k: fields["room"] = k["room"]
        if "credits" in k: fields["credits"] = num(k["credits"], f"{code} credits")
        if "notes" in k: fields["notes"] = k["notes"]
        if "color" in k and k["color"] in COLORS and not is_new: fields["color"] = k["color"]
        if "weights" in k:
            fields["typeWeights"] = check_weights(k["weights"], c.get("typeWeights") or {}, code)
        if k.get("professor"):
            fields["professorId"] = ensure_contact(d, k["professor"], "Professor", code, log)["id"]
        if k.get("ta"):
            fields["taId"] = ensure_contact(d, k["ta"], "TA", f"{code} TA", log)["id"]
        set_fields(c, fields, code, Changes() if is_new else log, "~ class")

    for a in ch.get("assignments", []):
        course = find_course(d, a.get("course"))
        if not course:
            raise SystemExit(f"Assignment '{a.get('title')}': no class '{a.get('course')}'. Add the class first.")
        title = (a.get("title") or "").strip()
        if not title:
            raise SystemExit("Every assignment needs a title")
        look = a.get("rename_from") or title
        ex = next((x for x in d["assignments"] if x["courseId"] == course["id"] and norm(x["title"]) == norm(look)), None)
        label = f"{course['code']} · {title}"
        fields = {"title": title}
        if "type" in a: fields["type"] = a["type"] if a["type"] in TYPES else "Other"
        if "weight" in a: fields["weight"] = num(a["weight"], f"{label} weight")
        if "due" in a: fields["due"] = check_date(a["due"], f"{label} due")
        if "notes" in a: fields["notes"] = a["notes"]
        if "score" in a:
            fields["score"] = num(a["score"], f"{label} grade")
            if fields["score"] != "":
                fields["done"] = True
        if "submitted" in a:
            fields["submitted"] = check_date(a["submitted"], f"{label} submitted")
        if "done" in a:
            fields["done"] = bool(a["done"])
            if fields["done"]:
                fields.setdefault("submitted", date.today().isoformat())
        # An explicit weight that differs from the class breakdown overrides it for just this one.
        manual = None
        if "weight" in a:
            typ = fields.get("type") or (ex or {}).get("type")
            r = (course.get("typeWeights") or {}).get(typ)
            if r:
                manual = not (r.get("mode") != "split" and fields["weight"] != "" and float(fields["weight"]) == float(r["pct"]))
        if ex:
            set_fields(ex, fields, label, log, "~ work")
            if manual is not None:
                ex["weightAuto"] = not manual
        else:
            new = {"id": uid(), "courseId": course["id"], "title": title, "type": "Other", "weight": "", "due": "",
                   "score": "", "done": False, "notes": ""}
            new.update(fields)
            if manual is not None:
                new["weightAuto"] = not manual
            d["assignments"].append(new)
            bits = [new["type"], f"{new['weight']}%" if new["weight"] != "" else "", f"due {new['due']}" if new["due"] else "no date"]
            log.add("+ work", f"{label} ({', '.join(b for b in bits if b)})")

    for e in ch.get("events", []):
        title, day = (e.get("title") or "").strip(), check_date(e.get("date"), f"Event '{e.get('title')}'")
        if not title or not day:
            raise SystemExit("Every event needs a title and a date")
        course = find_course(d, e["course"]) if e.get("course") else None
        fields = {"title": title, "date": day}
        if "start" in e: fields["start"] = check_time(e["start"], title)
        if "end" in e: fields["end"] = check_time(e["end"], title)
        if "location" in e: fields["location"] = e["location"]
        if "notes" in e: fields["notes"] = e["notes"]
        if course: fields["courseId"] = course["id"]
        ex = next((x for x in d["events"] if norm(x["title"]) == norm(title) and x["date"] == day), None)
        if ex:
            set_fields(ex, fields, f"{title} ({day})", log, "~ event")
        else:
            new = {"id": uid(), "title": title, "date": day, "start": "", "end": "", "courseId": "", "location": "", "notes": ""}
            new.update(fields)
            d["events"].append(new)
            log.add("+ event", f"{title} on {day}{' at ' + new['start'] if new['start'] else ''}")

    for t in ch.get("tasks", []):
        title = (t.get("title") or "").strip()
        if not title:
            raise SystemExit("Every follow-up needs a title")
        fields = {"title": title}
        if "due" in t: fields["due"] = check_date(t["due"], title)
        if "notes" in t: fields["notes"] = str(t["notes"] or "")
        if "done" in t: fields["done"] = bool(t["done"])
        if t.get("contact"):
            fields["contactId"] = ensure_contact(d, t["contact"], "Other", "", log)["id"]
        ex = next((x for x in d["tasks"] if norm(x["title"]) == norm(title)), None)
        if ex:
            set_fields(ex, fields, title, log, "~ follow")
        else:
            new = {"id": uid(), "title": title, "due": "", "contactId": "", "notes": "", "done": False}
            new.update(fields)
            d["tasks"].append(new)
            log.add("+ follow", f"{title}{' due ' + new['due'] if new['due'] else ''}")

    home = os.path.realpath(os.path.expanduser("~"))
    for f in ch.get("files", []):
        course = find_course(d, f.get("course"))
        if not course:
            raise SystemExit(f"Link '{f.get('path')}': no class '{f.get('course')}'")
        real = os.path.realpath(os.path.expanduser(str(f.get("path") or "")))
        if not real.startswith(home + os.sep) or not os.path.exists(real):
            raise SystemExit(f"Link: '{f.get('path')}' doesn't exist inside your home folder")
        if not any(x.get("path") == real and x.get("courseId") == course["id"] for x in d["files"]):
            d["files"].append({"id": uid(), "name": f.get("name") or os.path.basename(real), "path": real,
                               "dir": os.path.isdir(real), "courseId": course["id"]})
            log.add("+ link", f"{course['code']} → {real.replace(home, '~', 1)}")

    rm = ch.get("remove", {})
    for code in rm.get("courses", []):
        c = find_course(d, code)
        if c:
            n = sum(1 for a in d["assignments"] if a["courseId"] == c["id"])
            d["courses"].remove(c)
            d["assignments"] = [a for a in d["assignments"] if a["courseId"] != c["id"]]
            d["files"] = [f for f in d["files"] if f.get("courseId") != c["id"]]
            log.add("- class", f"{c['code']} and its {n} assignments")
    for a in rm.get("assignments", []):
        c = find_course(d, a.get("course"))
        ex = c and next((x for x in d["assignments"] if x["courseId"] == c["id"] and norm(x["title"]) == norm(a.get("title"))), None)
        if ex:
            d["assignments"].remove(ex)
            log.add("- work", f"{c['code']} · {ex['title']}")
    for e in rm.get("events", []):
        ex = next((x for x in d["events"] if norm(x["title"]) == norm(e.get("title")) and x["date"] == e.get("date")), None)
        if ex:
            d["events"].remove(ex)
            log.add("- event", f"{ex['title']} on {ex['date']}")


def check_weights(v, current, code):
    if not isinstance(v, dict):
        raise SystemExit(f"{code} weights must look like {{\"Homework\": 5}}")
    out = dict(current)
    for t, r in v.items():
        if t not in TYPES:
            raise SystemExit(f"{code} weights: '{t}' isn't a type. Use one of: {', '.join(TYPES)}")
        if r is None or r == "":
            out.pop(t, None)
            continue
        mode = "each"
        if isinstance(r, dict):
            mode = r.get("mode", "each")
            if mode not in ("each", "split"):
                raise SystemExit(f"{code} weights: mode for {t} must be 'each' or 'split'")
            r = r.get("pct")
        pct = num(r, f"{code} {t} weight")
        if pct == "" or pct <= 0:
            out.pop(t, None)
        else:
            out[t] = {"pct": pct, "mode": mode}
    return out


def sync_weights(d, log):
    """Apply each class's breakdown, matching the app's syncWeights()."""
    courses = {c["id"]: c for c in d["courses"]}
    def rule(a):
        r = (courses.get(a["courseId"], {}).get("typeWeights") or {}).get(a.get("type"))
        return r if r and float(r.get("pct") or 0) > 0 else None
    for a in d["assignments"]:
        if a.get("weightAuto") is False:
            continue
        r = rule(a)
        if not r:
            a.pop("weightAuto", None)
            continue
        w = float(r["pct"])
        if r.get("mode") == "split":
            n = sum(1 for x in d["assignments"] if x["courseId"] == a["courseId"] and x.get("type") == a.get("type") and x.get("weightAuto") is not False)
            w = round(w / max(1, n), 2)
        w = int(w) if w == int(w) else w
        if str(a.get("weight", "")) == "" or float(a["weight"]) != w:
            log.add("~ work", f"{courses[a['courseId']]['code']} · {a['title']}: weight -> {w}% (class breakdown)")
        a["weight"] = w
        a["weightAuto"] = True


def weight_warnings(d):
    out = []
    for c in d["courses"]:
        ws = [float(a["weight"]) for a in d["assignments"] if a["courseId"] == c["id"] and str(a.get("weight", "")).strip() not in ("", "0")]
        total = round(sum(ws), 2)
        if ws and abs(total - 100) > 0.5:
            out.append(f"  ! {c['code']}: assignment weights add up to {total}%, not 100%")
    return out


def summary(d):
    print(f"Homeroom data: {DATA}")
    if d.get("sample"):
        print("NOTE: Homeroom still has the example data in it.")
    people = {c["id"]: c for c in d["contacts"]}
    for c in d["courses"]:
        prof = people.get(c.get("professorId"), {}).get("name", "")
        when = " ".join(c.get("days") or []) + (f" {c['start']}-{c['end']}" if c.get("start") else "")
        print(f"\n[{c['code']}] {c['name']}  {when.strip()}  {c.get('room','')}  prof: {prof or '-'}  color: {c.get('color')}")
        for a in sorted((a for a in d["assignments"] if a["courseId"] == c["id"]), key=lambda a: a.get("due") or "9999"):
            g = f" graded {a['score']}%" if str(a.get("score", "")) != "" else (" submitted" if a.get("done") else "")
            print(f"   - {a['title']} | {a.get('type')} | {a.get('weight') or '?'}% | due {a.get('due') or '-'}{g}")
    print(f"\nPeople ({len(d['contacts'])}): " + ", ".join(f"{c['name']} ({c['role']})" for c in d["contacts"]))
    up = sorted((e for e in d["events"] if e["date"] >= date.today().isoformat()), key=lambda e: e["date"])[:10]
    if up:
        print("Upcoming events: " + "; ".join(f"{e['title']} {e['date']} {e.get('start','')}".strip() for e in up))
    open_tasks = [t for t in d["tasks"] if not t.get("done")]
    if open_tasks:
        print("Open follow-ups: " + "; ".join(f"{t['title']} ({t.get('due') or 'no date'})" for t in open_tasks))
    for w in weight_warnings(d):
        print(w)


def main():
    global DATA
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["summary", "apply"])
    ap.add_argument("changes", nargs="?")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--clear-examples", action="store_true", help="remove the example data first")
    ap.add_argument("--data", help="use a different data file (for testing)")
    args = ap.parse_args()
    if args.data:
        DATA = os.path.abspath(args.data)
    d = load(DATA)
    if args.cmd == "summary":
        return summary(d)
    if not args.changes:
        sys.exit("apply needs a changes file")
    with open(args.changes, encoding="utf-8") as f:
        ch = json.load(f)
    log = Changes()
    if args.clear_examples and d.get("sample"):
        keep_prefs = d.get("prefs")
        d = {"contacts": [], "courses": [], "assignments": [], "touches": [], "deals": [], "tasks": [], "events": [],
             "files": [], "sample": False, "version": 3, "prefs": keep_prefs}
        log.add("- all", "example data cleared")
    apply(d, ch, log)
    sync_weights(d, log)
    print("Changes:" if log.lines else "No changes. Everything already matches.")
    print("\n".join(log.lines))
    for w in weight_warnings(d):
        print(w)
    if args.dry_run or not log.lines:
        if args.dry_run:
            print("\n(Preview only. Nothing was saved.)")
        return
    d["sample"] = False if args.clear_examples else d.get("sample", False)
    bdir = os.path.join(os.path.dirname(DATA), "backups")
    os.makedirs(bdir, exist_ok=True)
    shutil.copy2(DATA, os.path.join(bdir, f"before-claude-{datetime.now():%Y-%m-%d-%H%M%S}.json"))
    tmp = DATA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, DATA)
    print(f"\nSaved. A copy of the previous data is in data/backups.")


if __name__ == "__main__":
    main()
