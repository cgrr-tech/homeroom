# Homeroom

A simple CRM for college life: your classes, deadlines and the people around them, in one place.

Homeroom runs entirely on your Mac. There's no account and no cloud, and nothing is sent anywhere. It opens with example classes and contacts, so you can try everything before adding your own.

![Homeroom dashboard with example data](docs/dashboard.png)

## Why I built it

As a peer mentor in my university's Allied Health Sciences Club, the questions I hear most are about staying organized. Students lose track of due dates, forget which professor they promised to email, and miss chances to reach out to advisors and clinics. Homeroom gives undergraduates one calm place to keep all of that.

## What's inside

| | |
|---|---|
| **Dashboard** | Today's classes, what's due, what's overdue and what you've turned in |
| **Calendar** | Month and week views of classes, assignments, follow-ups and events |
| **Classes** | Meeting times, professor and TA, and linked files and folders from your Mac |
| **Assignments** | Grouped by due date. Check them off when submitted and add the grade later |
| **Focus** | A focus timer for a class or assignment, with breaks, streaks and minutes per class |
| **People** | Professors, TAs, advisors, classmates, clubs, recruiters and mentors, with notes |
| **Follow-ups** | Things you promised or still need to ask |
| **Homeroom Desk** | A phone display with a clock, your next class, a focus timer and what's due |

Grades never appear on the Dashboard, and **Hide grades** in the sidebar blurs them everywhere else.

<table>
  <tr>
    <td><img src="docs/calendar.png" alt="Calendar month view"></td>
    <td><img src="docs/assignments.png" alt="Assignments grouped by due date"></td>
  </tr>
  <tr>
    <td><img src="docs/people.png" alt="People with roles and tags"></td>
    <td></td>
  </tr>
</table>

## Try the demo

**[Download homeroom.html](https://github.com/cgrr-tech/homeroom/releases/latest/download/homeroom.html)** and double-click it. It's one file that opens in any browser on Mac, Windows or Linux. It never connects to the internet or to any server: everything you add is saved in that browser only. Linking files from your computer isn't available in the demo.

To rebuild it after changing the app, run `python3 tools/build_demo.py`.

## Install the full app

You need a Mac with Python 3 (it comes with Apple's command line tools). Google Chrome is optional; it lets Homeroom open in its own window.

1. Download this repo: **Code → Download ZIP**, then unzip it.
2. Double-click **Homeroom.app** in the folder. The first time, macOS may warn you about an app from the internet: right-click it, choose **Open**, then **Open** again.
3. Homeroom opens with example data. Click **Clear examples** when you're ready to add your own.

Or start it from Terminal inside the folder:

```bash
python3 server.py
```

Then open http://127.0.0.1:47615/ in your browser.

## Your data

Everything is saved to `data/homeroom.json` inside the Homeroom folder, with a daily backup in `data/backups` (the last 30 days). **Back up data** in the sidebar downloads a copy. The `data/` folder is never uploaded to this repo.

## Phone display (Homeroom Desk)

Homeroom Desk starts along with Homeroom. On your Mac, open http://127.0.0.1:47616/pair and scan the QR code with your phone on the same Wi-Fi, then use **Share → Add to Home Screen**. It never shows grades, notes or emails. Delete `data/phone-key.txt` to unpair every phone.

## How it's built

- `app/`: the Homeroom app, in plain HTML, CSS and JavaScript with no frameworks
- `server.py`: a small local server, using only Python's standard library, that saves your data and opens linked files. It only answers on `127.0.0.1`.
- `phone.py` and `desk/`: the Homeroom Desk phone display
- `menubar/main.swift`: the source for `HomeroomBar.app`, a menu bar countdown to today's classes
- `tools/homeroom.py`: a command-line tool for reading and safely updating Homeroom's data

Built with [Claude Code](https://claude.com/claude-code).
