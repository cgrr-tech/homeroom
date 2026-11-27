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

## Download for Mac

**[Download Homeroom for Mac](https://github.com/cgrr-tech/homeroom/releases/latest/download/Homeroom-mac.zip)** (macOS 12 or later, Apple silicon and Intel).

1. Open the downloaded zip, then drag **Homeroom** into your Applications folder.
2. Double-click it. Homeroom is not from the App Store, so the first time macOS says it can't verify the developer. Click **Done**, open **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to Homeroom.
3. Homeroom opens with example data. Click **Clear examples** when you're ready to add your own.

The downloadable app is self-contained: no Python, no server, and nothing to install. It runs in the macOS App Sandbox, keeps everything on your Mac, and never sends anything anywhere. **Back up data** and **Restore backup** in Settings save and load a copy. Linking files from your Mac, class cover pictures and the phone display need the full install below.

To check your download matches the release, compare its SHA-256 with the one listed on the [release page](https://github.com/cgrr-tech/homeroom/releases/latest):

```bash
shasum -a 256 ~/Downloads/Homeroom-mac.zip
```

## Install the full version (from source)

This adds linked files, cover pictures and the phone display. You need a Mac with Python 3 (it comes with Apple's command line tools). Google Chrome is optional; it lets Homeroom open in its own window.

1. Download this repo: **Code → Download ZIP**, then unzip it.
2. Double-click **Homeroom.app** in the folder, then allow it in **System Settings → Privacy & Security** the same way.
3. Homeroom opens with example data. Click **Clear examples** when you're ready to add your own.

Or start it from Terminal inside the folder:

```bash
python3 server.py
```

Then open http://127.0.0.1:47615/ in your browser.

## Your data

Everything is saved to `data/homeroom.json` inside the Homeroom folder, with a daily backup in `data/backups` (the last 30 days). **Back up data** in the sidebar downloads a copy. The `data/` folder is never uploaded to this repo.

## Phone display (Homeroom Desk)

Homeroom Desk is off until you turn it on, so nothing listens on your network unless you use it. To set it up, run `python3 phone.py` inside the Homeroom folder, open http://127.0.0.1:47616/pair on your Mac, and scan the QR code with your phone on the same Wi-Fi. Then use **Share → Add to Home Screen**. After that it starts with Homeroom. It never shows grades, notes or emails. Delete `data/phone-key.txt` to unpair every phone and turn it off.

Homeroom Desk talks to your phone over plain HTTP on your local network, so only use it on a network you trust, like your home Wi-Fi.

## How it's built

- `app/`: the Homeroom app, in plain HTML, CSS and JavaScript with no frameworks
- `server.py`: a small local server, using only Python's standard library, that saves your data and opens linked files. It only answers on `127.0.0.1`.
- `phone.py` and `desk/`: the Homeroom Desk phone display
- `macapp/main.swift` and `tools/build_mac.sh`: the downloadable Mac app. Run `bash tools/build_mac.sh` to build it into `dist/`.
- `menubar/main.swift`: the source for `HomeroomBar.app`, a menu bar countdown to today's classes
- `tools/homeroom.py`: a command-line tool for reading and safely updating Homeroom's data

## Security

See [SECURITY.md](SECURITY.md) for how Homeroom protects your data and how to report a problem privately.

Built with [Claude Code](https://claude.com/claude-code).
