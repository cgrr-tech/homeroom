Homeroom: a college CRM for your classes, calendar and the people around them.
Runs entirely on your computer. Nothing is sent anywhere.

HOW TO OPEN
  Double-click "Homeroom App" on your Desktop (or Homeroom.app in this folder).
  It opens in its own window. Drag it to your Dock to keep it one click away.
  The first time, macOS may ask if you want to open it. Choose Open.

WHAT'S INSIDE
  Dashboard    – today's classes and events, deadlines, what you've turned in
  Calendar     – month and week views of classes, assignments, follow-ups and events.
                 Click an empty spot in the week view to add an event at that time.
  Classes      – meeting times, professor/TA, grade so far, and linked files & folders
  Assignments  – grouped by due date. Check off when submitted, add the grade later.
  People       – professors, TAs, advisors, classmates, clubs, recruiters, mentors
  Requests     – drag cards across Idea → Reached out → In progress → Done
  Follow-ups   – things you promised or need to ask

FILES & FOLDERS
  Open a class and use "Link folder" or "Link file" to pick something from your Mac
  (for example your exam study guides). You can browse the folder and open files
  right from Homeroom. Removing a link never deletes the file.

GRADES
  Grades never show on the Dashboard. Use "Hide grades" in the sidebar to blur
  them everywhere else too.

PHONE DISPLAY (Homeroom Desk)
  A clock, your next class, a focus timer and what's due, for your phone while you work.
  It starts with Homeroom. On your Mac open http://127.0.0.1:47616/pair and scan the QR
  code with your phone (same Wi-Fi). Then Share → Add to Home Screen.
  Tap something due to focus on it; finished sessions and check-offs save to Homeroom.
  It never shows grades, notes or emails. Delete data/phone-key.txt to unpair every phone.

YOUR DATA
  Saved automatically to data/homeroom.json in this folder, with a daily copy
  in data/backups (last 30 days). "Back up data" in the sidebar downloads a copy too.

FOLDER CONTENTS
  Homeroom.app   the launcher
  server.py      small local helper that saves your data and opens files (Python 3)
  phone.py       the phone display helper; desk/ holds its pages
  app/           the Homeroom pages
  data/          your data and backups
