(() => {
'use strict';

/* ============ Helpers ============ */
const KEY = 'homeroom-crm-v1';
const THEME_KEY = 'homeroom-theme';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 864e5;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const addDays = n => iso(new Date(today().getTime() + n * DAY));
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const diff = s => Math.round((parse(s) - today()) / DAY);
const fmt = s => parse(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

function ago(s) {
  if (!s) return 'Not yet';
  const d = -diff(s);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.round(d / 7)} weeks ago`;
  return `${Math.round(d / 30)} months ago`;
}
function dueLabel(s) {
  if (!s) return { text: 'No date', cls: '' };
  const d = diff(s);
  if (d < 0) return { text: `Overdue · ${fmt(s)}`, cls: 'overdue' };
  if (d === 0) return { text: 'Today', cls: 'today' };
  if (d === 1) return { text: 'Tomorrow', cls: 'soon' };
  if (d < 7) return { text: parse(s).toLocaleDateString(undefined, { weekday: 'long' }), cls: 'soon' };
  return { text: fmt(s), cls: '' };
}

const ROLES = {
  Professor: '#1F8A70', TA: '#2A9BB5', Advisor: '#8A5CD1', Classmate: '#3B7DD8',
  Club: '#D2558A', Recruiter: '#B7862A', Mentor: '#E07A2F', Other: '#7A8580'
};
const COURSE_COLORS = {
  Green: '#1F8A70', Blue: '#3B7DD8', Violet: '#8A5CD1', Orange: '#E07A2F',
  Pink: '#D2558A', Gold: '#B7862A', Teal: '#2A9BB5', Red: '#CF4B42'
};
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WORK_TYPES = ['Homework', 'Quiz', 'Exam', 'Paper', 'Project', 'Lab', 'Reading', 'Other'];
const STAGES = [
  { name: 'Idea', color: '#8A9690' },
  { name: 'Reached out', color: '#3B7DD8' },
  { name: 'In progress', color: '#EFA22A' },
  { name: 'Done', color: '#1F8A70' }
];
const REQ_TYPES = ['Recommendation letter', 'Internship', 'Research', 'Club / team', 'Scholarship', 'Advising', 'Other'];
const TOUCH_TYPES = ['Office hours', 'Talked in person', 'Email', 'Meeting', 'Message', 'Call'];
const initials = n => {
  const w = String(n).replace(/^(Ms\.?|Mr\.?|Mrs\.?|Dr\.?|Coach|Prof\.?|Professor)\s+/i, '').split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || '?') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};
const color = c => ROLES[c?.role] || ROLES.Other;

/* ============ Data ============ */
function sampleData() {
  const c = (name, role, org, extra = {}) => ({ id: uid(), name, role, org, email: '', phone: '', tags: [], notes: '', created: addDays(-60), ...extra });
  const nwosu = c('Prof. Amara Nwosu', 'Professor', 'CHEM 201 · Office hours Wed 2–4, Hall B 318', { email: 'anwosu@university.edu', tags: ['Rec letter', 'Office hours'], notes: 'Likes when you bring worked problems to office hours. Mentioned undergrad research spots in her lab for spring.' });
  const kim = c('Prof. Daniel Kim', 'Professor', 'MATH 221 · Office hours Tue 3–4', { email: 'dkim@university.edu', tags: ['Office hours'] });
  const morgan = c('Dr. Leah Morgan', 'Professor', 'ENGL 150 · Humanities 3.12', { email: 'lmorgan@university.edu', notes: 'Gave great feedback on Essay 2 draft: tighten the thesis, cut the second example.' });
  const shah = c('Prof. Ravi Shah', 'Professor', 'CS 110 · CS Building 120', { email: 'rshah@university.edu' });
  const grant = c('Prof. Helen Grant', 'Professor', 'PSYC 101 · Lecture Hall A', { email: 'hgrant@university.edu' });
  const chris = c('Chris Alvarez', 'TA', 'CS 110 lab TA · Fri lab section', { email: 'calvarez@university.edu', tags: ['Project help'], notes: 'Holds help hours Thursday 6–8pm in the CS lounge.' });
  const janelle = c('Janelle Ortiz', 'Advisor', 'Academic advisor · College of Science', { email: 'jortiz@university.edu', phone: '(555) 210-4412', tags: ['Major plan'], notes: 'Wants my 4-year plan before spring registration opens. Ask about the chem minor.' });
  const jordan = c('Jordan Lee', 'Classmate', 'Orgo study group', { phone: '(555) 381-0072', tags: ['Study group'], notes: 'Study group meets Sundays 4pm, library 3rd floor.' });
  const maya = c('Maya Chen', 'Classmate', 'Linear algebra homework partner', { tags: ['Study group'] });
  const robotics = c('Robotics Club', 'Club', 'Thursdays 7pm · Engineering lab', { tags: ['Leadership'], notes: 'Build season starts in January. Looking for a drivetrain sub-team lead.' });
  const sam = c('Dr. Samuel Brooks', 'Mentor', 'Plant genetics lab · summer research', { email: 's.brooks@university.edu', tags: ['Research', 'Rec letter'], notes: 'Worked in his lab for 6 weeks last summer. Offered to write a letter if I keep him posted.' });
  const priya = c('Priya Raman', 'Recruiter', 'Campus recruiter · Northwind Labs', { email: 'priya.raman@northwind.example', tags: ['Internship'], notes: 'Met at the fall career fair. Summer internship applications close in January.' });
  const contacts = [nwosu, kim, morgan, shah, grant, chris, janelle, jordan, maya, robotics, sam, priya];

  const co = (code, name, prof, days, start, end, room, color, extra = {}) => ({ id: uid(), code, name, professorId: prof?.id || '', taId: '', days, start, end, room, color, credits: 3, notes: '', ...extra });
  const chem = co('CHEM 201', 'Organic Chemistry I', nwosu, ['Mon', 'Wed', 'Fri'], '09:00', '09:50', 'Hall B 104', 'Green', { credits: 4, notes: 'Lowest problem set is dropped. Model kits allowed on exams.' });
  const math = co('MATH 221', 'Linear Algebra', kim, ['Tue', 'Thu'], '11:00', '12:15', 'Science 210', 'Blue');
  const engl = co('ENGL 150', 'Writing & Rhetoric', morgan, ['Tue', 'Thu'], '14:00', '15:15', 'Humanities 3.12', 'Pink');
  const cs = co('CS 110', 'Intro to Programming', shah, ['Mon', 'Wed'], '13:00', '14:15', 'CS Building 120', 'Orange', { taId: chris.id, credits: 4 });
  const psyc = co('PSYC 101', 'Intro to Psychology', grant, ['Mon', 'Wed', 'Fri'], '11:00', '11:50', 'Lecture Hall A', 'Violet');
  const courses = [chem, math, engl, cs, psyc];

  const a = (course, title, type, weight, due, score = '', done = false) => ({ id: uid(), courseId: course.id, title, type, weight, due: due == null ? '' : addDays(due), score, done: done || score !== '', notes: '' });
  const assignments = [
    a(chem, 'Problem Set 4', 'Homework', 5, -9, 92),
    a(chem, 'Midterm 1', 'Exam', 20, -14, 84),
    a(chem, 'Lab report 3: recrystallization', 'Lab', 5, 2),
    a(chem, 'Problem Set 5', 'Homework', 5, 4),
    a(chem, 'Midterm 2', 'Exam', 20, 16),
    a(math, 'WebWork 8', 'Homework', 4, -6, 100),
    a(math, 'Quiz 3', 'Quiz', 8, -8, 88),
    a(math, 'WebWork 9', 'Homework', 4, -1),
    a(math, 'Exam 2', 'Exam', 25, 9),
    a(engl, 'Essay 2 draft', 'Paper', 10, -10, 95),
    a(engl, 'Reading response 7', 'Reading', 3, 0),
    a(engl, 'Essay 2 final', 'Paper', 15, 5),
    a(cs, 'Project 2: text adventure', 'Project', 15, -12, 97),
    a(cs, 'Lab 9', 'Lab', 3, -5, 100),
    a(cs, 'Lab 10', 'Lab', 3, 1),
    a(cs, 'Project 3: data explorer', 'Project', 15, 11),
    a(psyc, 'Quiz 5', 'Quiz', 5, -7, 78),
    a(psyc, 'Chapter 9 reading', 'Reading', 0, 1),
    a(psyc, 'Research participation credit', 'Other', 5, 20),
    a(psyc, 'Final exam', 'Exam', 30, 34)
  ];

  const t = (contact, type, days, note) => ({ id: uid(), contactId: contact.id, type, date: addDays(days), note });
  const touches = [
    t(nwosu, 'Office hours', -4, 'Went over Midterm 1 mechanisms. She said to practice more E1/E2 problems.'),
    t(janelle, 'Meeting', -12, 'Talked about adding a chem minor. Need to finish my 4-year plan.'),
    t(chris, 'Office hours', -2, 'Got help debugging the file parser for Project 3.'),
    t(jordan, 'Message', -1, 'Confirmed Sunday study group for the lab report.'),
    t(maya, 'Talked in person', -6, 'Split up the WebWork problems to compare answers.'),
    t(robotics, 'Meeting', -9, 'Went to the general meeting.'),
    t(sam, 'Email', -41, 'Sent a thank-you and a summary of my poster.'),
    t(priya, 'Talked in person', -33, 'Met at the career fair. She said to apply by early January.'),
    t(morgan, 'Office hours', -10, 'Feedback on Essay 2 draft.'),
    t(kim, 'Email', -35, 'Asked about the Quiz 3 regrade.')
  ];

  const d = (title, contact, type, stage, due) => ({ id: uid(), title, contactId: contact?.id || '', type, stage, due: due == null ? '' : addDays(due) });
  const deals = [
    d('Undergrad research spot in spring', nwosu, 'Research', 'Reached out', 30),
    d('Summer internship at Northwind Labs', priya, 'Internship', 'In progress', 55),
    d('Rec letter for summer research program', sam, 'Recommendation letter', 'Idea', 60),
    d('Drivetrain sub-team lead', robotics, 'Club / team', 'Idea', null),
    d('Declare chem minor', janelle, 'Advising', 'In progress', 21),
    d('Orgo study group for Midterm 1', jordan, 'Other', 'Done', null)
  ];

  const k = (title, contact, due, done = false) => ({ id: uid(), title, contactId: contact?.id || '', due: due == null ? '' : addDays(due), done });
  const tasks = [
    k('Send Janelle my 4-year plan', janelle, -1),
    k('Ask Prof. Nwosu about research openings', nwosu, 0),
    k('Ask Chris about the Project 3 rubric', chris, 3),
    k('Email Dr. Brooks a check-in', sam, 2),
    k('Follow up with Priya after the career fair', priya, 4),
    k('Send Maya my WebWork 9 answers to compare', maya, 1),
    k('Thank Dr. Morgan for the essay feedback', morgan, -3, true)
  ];
  const events = [
    { id: uid(), title: 'Orgo study group', date: addDays(3), start: '16:00', end: '18:00', courseId: chem.id, location: 'Library, 3rd floor', notes: '' },
    { id: uid(), title: 'Linear algebra review session', date: addDays(7), start: '18:00', end: '19:30', courseId: math.id, location: 'Science 210', notes: '' },
    { id: uid(), title: 'Career fair follow-up deadline', date: addDays(10), start: '', end: '', courseId: '', location: '', notes: '' }
  ];
  return normalize({ contacts, courses, assignments, touches, deals, tasks, events, files: [], sample: true, version: 3 });
}

let state;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.contacts)) {
        // Old example data from the high-school version: swap in the college examples.
        if (s.sample && !s.courses) return sampleData();
        return normalize(s);
      }
    }
  } catch (e) { /* storage unavailable */ }
  return sampleData();
}
// IDs end up inside HTML attributes, so a restored or edited data file may only use plain ID characters.
const safeId = v => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) : '';
function cleanIds(rec) {
  if (!rec || typeof rec !== 'object') return;
  Object.keys(rec).forEach(k => {
    if (k === 'id' || /Id$/.test(k)) rec[k] = safeId(rec[k]);
    else if (/Ids$/.test(k) && Array.isArray(rec[k])) rec[k] = rec[k].map(safeId);
  });
}
function normalize(s) {
  ['contacts', 'courses', 'assignments', 'touches', 'deals', 'tasks', 'events', 'files', 'focus'].forEach(k => {
    if (!Array.isArray(s[k])) s[k] = [];
    s[k] = s[k].filter(r => r && typeof r === 'object' && !Array.isArray(r));
    s[k].forEach(cleanIds);
  });
  if (!s.prefs || typeof s.prefs !== 'object') s.prefs = { hideGrades: false };
  return s;
}
const blankData = () => normalize({ contacts: [], courses: [], assignments: [], touches: [], deals: [], tasks: [], sample: false, version: 3 });
let saveTimer = null, saveFailed = false, rev = null, saving = false;
function save() {
  syncWeights();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  updateCounts();
  if (window.HOMEROOM) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null; saving = true;
      try { const r = await api('/api/data', { data: state, base: rev }); rev = r.rev; saveFailed = false; }
      catch (e) {
        if (e.status === 409) { await pullLatest(); toast('Claude just updated Homeroom, so your last change didn’t save. Please make it again.'); }
        else if (!saveFailed) { toast("Couldn't save to your Homeroom folder. Is the Homeroom app still running?"); saveFailed = true; }
      }
      finally { saving = false; }
    }, 400);
  }
}
state = load();

const byId = id => state.contacts.find(c => c.id === id);
const courseById = id => state.courses.find(c => c.id === id);
const courseColor = c => COURSE_COLORS[c?.color] || COURSE_COLORS.Green;

/* ---------- Grade breakdown by type ----------
   A class can say how much each type of work is worth, e.g. { Homework: { pct: 5, mode: 'each' } }.
   'each'  → every Homework in the class weighs 5%.
   'split' → the 5% is divided evenly across all Homework in the class.
   Assignments whose weight you set by hand (weightAuto === false) keep their own weight. */
function typeRule(course, type) {
  const r = course?.typeWeights?.[type];
  return r && +r.pct > 0 ? r : null;
}
// The weight a class's breakdown gives this type. `extra` counts an item not saved yet (for 'split').
function autoWeight(courseId, type, extra = 0) {
  const r = typeRule(state.courses.find(c => c.id === courseId), type);
  if (!r) return null;
  if (r.mode !== 'split') return +r.pct;
  const n = state.assignments.filter(a => a.courseId === courseId && a.type === type && a.weightAuto !== false).length + extra;
  return Math.round(+r.pct / Math.max(1, n) * 100) / 100;
}
// Apply every class's breakdown. Returns how many assignments changed weight.
function syncWeights() {
  let changed = 0;
  state.assignments.forEach(a => {
    if (a.weightAuto === false) return;
    const w = autoWeight(a.courseId, a.type);
    if (w == null) { delete a.weightAuto; return; }
    if (+a.weight !== w || a.weight === '') changed++;
    a.weight = w; a.weightAuto = true;
  });
  return changed;
}

// Weighted grade from graded assignments only. Returns null when nothing is graded.
function courseGrade(courseId) {
  const graded = state.assignments.filter(a => a.courseId === courseId && a.score !== '' && a.score != null && +a.weight > 0);
  const w = graded.reduce((s, a) => s + +a.weight, 0);
  if (!w) return null;
  return { pct: graded.reduce((s, a) => s + +a.score * +a.weight, 0) / w, weight: w };
}
function letter(p) {
  if (p == null) return '–';
  return p >= 93 ? 'A' : p >= 90 ? 'A-' : p >= 87 ? 'B+' : p >= 83 ? 'B' : p >= 80 ? 'B-' : p >= 77 ? 'C+' : p >= 73 ? 'C' : p >= 70 ? 'C-' : p >= 67 ? 'D+' : p >= 60 ? 'D' : 'F';
}
function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}
function fmtRange(a, b) {
  if (!a) return '';
  if (!b) return fmtTime(a);
  const s = fmtTime(a), e = fmtTime(b);
  return s.slice(-2) === e.slice(-2) ? `${s.slice(0, -2)}–${e}` : `${s}–${e}`;
}
const courseWhen = c => [(c.days || []).join(' '), fmtRange(c.start, c.end)].filter(Boolean).join(' · ');
const todayName = () => WEEKDAYS[(new Date().getDay() + 6) % 7];
const openWork = () => state.assignments.filter(a => !a.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));

const lastTouch = id =>state.touches.filter(t => t.contactId === id).reduce((m, t) => (!m || t.date > m ? t.date : m), '');

/* ============ UI state ============ */
const ui = {
  view: 'dashboard',
  roleFilter: 'All',
  sort: 'recent',
  query: '',
  openContact: null,
  openCourse: null,
  confirmDelete: false,
  workFilter: 'upcoming',
  workCourse: 'All',
  taskShowDone: true,
  calMode: 'month',
  calSel: iso(today()),
  browse: {}
};

/* ============ Rendering ============ */
const VIEWS = {
  dashboard: { title: 'Dashboard', add: 'Add assignment', render: renderDashboard },
  calendar: { title: 'Calendar', add: 'Add event', render: renderCalendar },
  classes: { title: 'Classes', add: 'Add class', render: renderClasses },
  assignments: { title: 'Assignments', add: 'Add assignment', render: renderAssignments },
  focus: { title: 'Focus', add: 'Add assignment', render: renderFocus },
  settings: { title: 'Settings', add: 'Add assignment', render: renderSettings },
  people: { title: 'People', add: 'Add person', render: renderPeople },
  tasks: { title: 'Follow-ups', add: 'Add follow-up', render: renderTasks },
  course: { title: 'Classes', add: 'Add assignment', render: renderCoursePage, nav: 'classes' }
};

/* ---------- Smooth motion helpers ---------- */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Cross-fade a whole-screen change (page switch, theme) when the browser supports it.
function transition(fn, kind) {
  if (calm() || !document.startViewTransition) { fn(); return; }
  document.documentElement.dataset.vt = kind;
  const t = document.startViewTransition(fn);
  t.finished.finally(() => { delete document.documentElement.dataset.vt; });
}
// Re-render in place, letting rows and cards glide to their new spots instead of jumping.
const FLIP_SEL = '.task[data-task], .task[data-work], .deal[data-deal], .person[data-id], .course[data-id]';
const flipKey = el => (el.dataset.task ? 't' + el.dataset.task : el.dataset.work ? 'w' + el.dataset.work : el.dataset.deal ? 'd' + el.dataset.deal : el.className.split(' ')[0] + el.dataset.id);
function flipSnapshot(root) {
  const m = new Map();
  if (!root || calm()) return m;
  root.querySelectorAll(FLIP_SEL).forEach(el => {
    const k = flipKey(el);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(el.getBoundingClientRect());
  });
  return m;
}
function flipPlay(root, before) {
  if (!root || calm() || !before.size) return;
  const seen = new Map();
  root.querySelectorAll(FLIP_SEL).forEach(el => {
    const k = flipKey(el), n = seen.get(k) || 0;
    seen.set(k, n + 1);
    const b = (before.get(k) || [])[n];
    el.style.animation = 'none'; // no replayed entrance animation on in-place updates
    if (!b) {
      el.animate([{ opacity: 0, transform: 'translateY(6px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return;
    }
    const a = el.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}

function go(view, { animate = true } = {}) {
  if (view.startsWith('class/')) { ui.courseId = decodeURIComponent(view.slice(6)); view = 'course'; }
  if (!VIEWS[view] || (view === 'course' && !courseById(ui.courseId))) view = view === 'course' ? 'classes' : 'dashboard';
  const changing = view !== ui.view || view === 'course';
  ui.view = view;
  const hash = view === 'course' ? 'class/' + encodeURIComponent(ui.courseId) : view;
  if (location.hash.slice(1) !== hash) {
    // A class page gets its own history entry, so the browser's Back returns to where you were.
    if (view === 'course') history.pushState(null, '', '#' + hash); else history.replaceState(null, '', '#' + hash);
  }
  if (changing && animate && $('#view').innerHTML) transition(() => { render(true); window.scrollTo({ top: 0, behavior: 'instant' }); }, 'page');
  else render(animate);
}

function render(animate = false) {
  syncWeights(); // also covers data Claude just wrote, before it's saved again
  const v = VIEWS[ui.view];
  $('#view-title').textContent = v.title;
  $('#quick-add-label').textContent = v.add;
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.go === (v.nav || ui.view)));
  moveGlider();
  const el = $('#view');
  const before = animate ? null : flipSnapshot(el);
  el.innerHTML = v.render();
  el.classList.remove('enter');
  if (animate) { void el.offsetWidth; el.classList.add('enter'); }
  after();
  updateCounts();
  if (before) flipPlay(el, before);
}

function moveGlider() {
  const g = $('.nav-glider'), a = $('.nav .nav-item.active');
  if (g) g.style.opacity = a ? '' : '0';
  if (!g || !a) return;
  g.style.transform = `translateY(${a.offsetTop}px)`;
  g.style.height = a.offsetHeight + 'px';
}

function updateCounts() {
  $('#count-people').textContent = state.contacts.length || '';
  const due = state.tasks.filter(t => !t.done && t.due && diff(t.due) <= 0).length;
  $('#count-tasks').textContent = due || '';
  $('#count-classes').textContent = state.courses.length || '';
  $('#count-work').textContent = state.assignments.filter(a => !a.done && a.due && diff(a.due) <= 0).length || '';
}

// Runs after a view renders: count-ups and bar fills.
function after() {
  $$('[data-count]').forEach(el => countUp(el, +el.dataset.count));
  whatIfPaint();
  fxPaint();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.track > div[data-w]').forEach(b => { b.style.width = b.dataset.w + '%'; });
    $$('[data-ring]').forEach(r => { r.style.strokeDashoffset = r.dataset.ring; });
  }));
}
function countUp(el, to) {
  if (reduceMotion || to === 0) { el.textContent = to; return; }
  const start = performance.now(), dur = 900;
  const step = now => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Shared pieces ---------- */
const icon = (name, cls = '') => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;
const avatar = (c, size = '') => `<span class="avatar ${size}" style="--c:${color(c)}" aria-hidden="true">${esc(initials(c?.name || '?'))}</span>`;
const rolePill = c => `<span class="pill role" style="--c:${color(c)}">${esc(c.role)}</span>`;

function taskRow(t, { showContact = true } = {}) {
  const c = byId(t.contactId);
  const due = t.done ? { text: 'Done', cls: '' } : dueLabel(t.due);
  return `<div class="task ${t.done ? 'done' : ''}" data-task="${t.id}">
    <button class="check" data-act="toggle-task" data-id="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Mark as done'}">${icon('check')}</button>
    <div class="task-body" data-act="edit-task" data-id="${t.id}" role="button" tabindex="0" aria-label="Edit follow-up">
      <div class="task-title">${esc(t.title)}</div>
      ${t.notes ? `<div class="task-note">${esc(t.notes.trim().split('\n')[0])}</div>` : ''}
      ${showContact && c ? `<div class="task-meta">${avatar(c, 'sm')}<button class="link" data-act="open-contact" data-id="${c.id}">${esc(c.name)}</button></div>` : ''}
    </div>
    <span class="pill ${due.cls}">${esc(due.text)}</span>
    <button class="icon-btn danger del" data-act="del-task" data-id="${t.id}" aria-label="Delete follow-up">${icon('trash')}</button>
  </div>`;
}

function emptyState(ic, title, body, btn) {
  return `<div class="empty">${icon(ic)}<strong>${title}</strong><span>${body}</span>${btn || ''}</div>`;
}

const openTasks = () => state.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9999') .localeCompare(b.due || '9999'));

/* ---------- Workload heatmap ---------- */
// Each day is shaded by the total grade weight (%) due that day across every class.
// Items with no weight count a little, so they still show up.
const HEAT_STEPS = [1, 5, 12, 20];
const heatLevel = w => (w <= 0 ? 0 : HEAT_STEPS.findIndex(s => w < s) + 1 || 5);
const itemWeight = a => (+a.weight > 0 ? +a.weight : 0.5);
const pct = w => `${Math.round(w * 10) / 10}%`;
let heatDays = new Map();

function workloadHeatmap() {
  const dated = state.assignments.filter(a => a.due);
  if (!dated.length) return '';
  heatDays = new Map();
  dated.forEach(a => {
    const d = heatDays.get(a.due) || { w: 0, items: [] };
    d.w += itemWeight(a); d.items.push(a);
    heatDays.set(a.due, d);
  });
  const t = iso(today());
  const dates = [...heatDays.keys(), t].sort();
  const start = mondayOf(dates[0]), end = mondayOf(dates[dates.length - 1]);
  const weeks = Math.round((parse(end) - parse(start)) / (7 * DAY)) + 1;

  let months = '', cells = '', lastMonth = -1;
  for (let wk = 0; wk < weeks; wk++) {
    const mon = shift(start, wk * 7), m = parse(mon).getMonth();
    // Label a month above the first week that starts in it.
    months += `<span style="grid-column:${wk + 2}">${m !== lastMonth ? parse(mon).toLocaleDateString(undefined, { month: 'short' }) : ''}</span>`;
    lastMonth = m;
    for (let dy = 0; dy < 7; dy++) {
      const d = shift(mon, dy), h = heatDays.get(d), lvl = h ? heatLevel(h.w) : 0;
      const cls = `hm-cell l${lvl}${d === t ? ' today' : ''}${d < t ? ' past' : ''}`;
      const pos = `grid-column:${wk + 2};grid-row:${dy + 2};--w:${wk}`;
      cells += h
        ? `<button class="${cls}" data-act="heat-day" data-date="${d}" style="${pos}" aria-label="${esc(fmt(d))}: ${h.items.length} due, ${pct(h.w)} of grade weight"></button>`
        : `<span class="${cls}" style="${pos}"></span>`;
    }
  }
  const dayLabels = WEEKDAYS.map((n, i) => `<span style="grid-row:${i + 2}">${i % 2 ? '' : n}</span>`).join('');

  // Heaviest weeks still ahead, counting only what isn't turned in yet.
  const thisMon = mondayOf(t), ahead = new Map();
  dated.filter(a => !a.done && a.due >= t).forEach(a => {
    const k = mondayOf(a.due), x = ahead.get(k) || { w: 0, items: [] };
    x.w += itemWeight(a); x.items.push(a); ahead.set(k, x);
  });
  const top = [...ahead.entries()].sort((a, b) => b[1].w - a[1].w).slice(0, 3);
  const maxW = Math.max(1, ...top.map(([, x]) => x.w));
  const weekName = mon => mon === thisMon ? 'This week' : mon === shift(thisMon, 7) ? 'Next week' : `${fmt(mon)} – ${parse(shift(mon, 6)).getMonth() === parse(mon).getMonth() ? parse(shift(mon, 6)).getDate() : fmt(shift(mon, 6))}`;
  const heaviest = top.length ? top.map(([mon, x], i) => {
    const big = [...x.items].sort((a, b) => itemWeight(b) - itemWeight(a)).slice(0, 2);
    const more = x.items.length - big.length;
    return `<button class="hm-week" data-act="heat-week" data-date="${mon}" style="--k:${i === 0 ? 'var(--danger)' : 'var(--accent)'}">
      <span class="row"><b>${weekName(mon)}</b><span>${x.items.length} due · ${pct(x.w)}</span></span>
      <span class="track"><div data-w="${Math.round(x.w / maxW * 100)}"></div></span>
      <small>${big.map(a => `${esc(courseById(a.courseId)?.code || a.type)} ${esc(a.title)}`).join(', ')}${more > 0 ? ` +${more} more` : ''}</small>
    </button>`; }).join('') : emptyState('check', 'Nothing left', 'Every dated assignment is turned in.');

  return `<section class="panel heat" style="--i:3">
    <div class="panel-head"><div><h2>Workload</h2><span class="sub">Grade weight due each day, all classes</span></div>
      <div class="hm-legend" aria-hidden="true">Light${[1, 2, 3, 4, 5].map(l => `<i class="hm-cell l${l}"></i>`).join('')}Heavy</div></div>
    <div class="heat-body">
      <div class="hm-scroll"><div class="hm-grid" style="--weeks:${weeks}">
        <span class="hm-corner"></span>${months}${dayLabels}${cells}
      </div></div>
      <div class="hm-side"><h3 class="group-title">Heaviest weeks ahead</h3>${heaviest}</div>
    </div>
  </section>`;
}

// Hover/focus card for a heatmap day.
function heatTip(cell) {
  let tip = $('#hm-tip');
  if (!cell) { if (tip) tip.classList.remove('show'); return; }
  const d = cell.dataset.date, h = heatDays.get(d);
  if (!h) return;
  if (!tip) { tip = document.createElement('div'); tip.id = 'hm-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  tip.innerHTML = `<b>${parse(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b><span class="hm-tw">${pct(h.w)} of grade weight</span>
    ${h.items.map(a => { const c = courseById(a.courseId); return `<div class="hm-ti ${a.done ? 'done' : ''}" style="--c:${courseColor(c)}"><i></i><span>${esc(a.title)}</span><small>${+a.weight > 0 ? pct(+a.weight) : '–'}</small></div>`; }).join('')}`;
  const r = cell.getBoundingClientRect();
  tip.classList.add('show');
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const x = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), innerWidth - tw - 8);
  const y = r.top - th - 8 < 8 ? r.bottom + 8 : r.top - th - 8;
  tip.style.transform = `translate(${x}px, ${y}px)`;
}

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const now = new Date();
  const hr = now.getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const open = openTasks();
  const overdue = open.filter(t => t.due && diff(t.due) < 0).length;
  const week = open.filter(t => t.due && diff(t.due) >= 0 && diff(t.due) < 7).length;
  const month = state.touches.filter(t => -diff(t.date) <= 30 && diff(t.date) <= 0);
  const monthPeople = new Set(month.map(t => t.contactId)).size;
  const quiet = state.contacts
    .map(c => ({ c, last: lastTouch(c.id) }))
    .filter(x => !x.last || -diff(x.last) >= 30)
    .sort((a, b) => (a.last || '').localeCompare(b.last || ''))
    .slice(0, 4);
  const recent = [...state.touches].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  const work = openWork();
  const workLate = work.filter(a => a.due && diff(a.due) < 0).length;
  const workWeek = work.filter(a => a.due && diff(a.due) >= 0 && diff(a.due) < 7);
  const todays = state.courses.filter(c => (c.days || []).includes(todayName()));
  const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const turnedIn = state.assignments.filter(a => a.done && (a.submitted || a.due) && -diff(a.submitted || a.due) >= 0 && -diff(a.submitted || a.due) < 7).length;
  const todayISO = iso(today());
  const sched = scheduleFor(todayISO);
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;

  let lede;
  if (!state.courses.length && !state.contacts.length) lede = 'Start by adding your classes for this term, then the people who help you through them.';
  else {
    const bits = [];
    if (todays.length) bits.push(`${pl(todays.length, 'class')} today`);
    if (workWeek.length) bits.push(`${pl(workWeek.length, 'assignment')} due this week`);
    if (workLate + overdue) bits.push(`${workLate + overdue} overdue`);
    lede = bits.length ? bits.join(' · ').replace(/^./, m => m.toUpperCase()) + '.' : 'Nothing due this week. A good time to get ahead or check in with someone.';
  }

  const stat = (label, ic, n, foot, go, k, ksoft, suffix = '') => `
    <div class="stat" data-go="${go}" role="button" tabindex="0" style="--k:${k};--k-soft:${ksoft}">
      <span class="label"><i>${icon(ic)}</i>${label}</span>
      <span class="num">${n == null ? '–' : `<span data-count="${n}">0</span>${suffix}`}</span>
      <span class="foot">${foot}</span>
    </div>`;

  return `<div class="dash">
    ${state.sample ? `<div class="sample-banner" style="--i:0"><span><b>These are example classes and contacts</b> so you can see how Homeroom works. Clear them when you're ready to add your own.</span><button class="btn sm" data-act="clear-sample">Clear examples</button></div>` : ''}
    <section class="hero" style="--i:1">
      <div>
        <p class="eyebrow">${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h2>${greet}</h2>
        <p class="lede">${lede}</p>
      </div>
      <div class="hero-actions">
        <button class="btn primary" data-act="add-work">${icon('plus')}Add assignment</button>
        <button class="btn glass" data-act="add-touch">${icon('chat')}Log a conversation</button>
        <button class="btn glass" data-act="show-brief">${icon('sun')}Today's brief</button>
      </div>
    </section>
    <div class="stats" style="--i:2">
      ${stat('Assignments due', 'doc', workWeek.length + workLate, workLate ? `${workLate} overdue` : 'In the next 7 days', 'assignments', 'var(--warn)', 'var(--accent-soft)')}
      ${stat('Turned in', 'check', turnedIn, turnedIn ? 'In the last 7 days. Nice work.' : 'Check things off as you submit them', 'assignments', 'var(--primary)', 'var(--primary-soft)')}
      ${stat('Follow-ups', 'check-list', week + overdue, overdue ? `${overdue} overdue` : `${monthPeople} people talked to this month`, 'tasks', '#D2558A', 'color-mix(in srgb, #D2558A 16%, var(--surface))')}
      ${(() => { const fs = focusStats(); return stat('Focus minutes', 'clock', fs.week, fs.streak ? `This week · ${fs.streak}-day streak` : 'This week. Start a session on Focus.', 'focus', '#3B7DD8', 'color-mix(in srgb, #3B7DD8 16%, var(--surface))'); })()}
    </div>
    ${workloadHeatmap()}
    <div class="dash-grid" style="--i:4">
      <div class="dash-col">
        <section class="panel">
          <div class="panel-head"><h2>Deadlines</h2><button class="link" data-go="assignments">All assignments</button></div>
          <div class="task-list">
            ${work.length ? work.slice(0, 6).map(a => workRow(a)).join('') : emptyState('doc', 'Nothing due', state.courses.length ? 'No open assignments. Enjoy it.' : 'Add your classes, then their assignments.', state.courses.length ? '' : '<button class="btn primary sm" data-act="add-course">Add class</button>')}
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>Follow-ups</h2><button class="link" data-go="tasks">See all</button></div>
          <div class="task-list">
            ${open.length ? open.slice(0, 4).map(t => taskRow(t)).join('') : emptyState('check-list', 'All caught up', 'No open follow-ups. Add one when you promise someone something.')}
          </div>
        </section>
      </div>
      <div class="dash-col">
        <section class="panel">
          <div class="panel-head"><h2>Today</h2><button class="link" data-go="calendar">Calendar</button></div>
          <div class="today-classes">
            ${sched.length ? sched.map(x => {
              const st = x.end && nowHM > x.end ? 'past' : x.start && nowHM >= x.start ? 'now' : '';
              return `<div class="tc ${st}" ${itemAttrs(x)} role="button" tabindex="0" style="--c:${x.color}">
                <span class="tc-time">${fmtTime(x.start) || (x.kind === 'class' ? 'Time not set' : 'All day')}<small>${fmtTime(x.end)}</small></span>
                <span class="tc-body"><b>${esc(x.title)}</b><small>${esc(x.sub)}${st === 'now' ? ' · <em>Now</em>' : ''}</small></span>
              </div>`; }).join('') : emptyState('calendar', 'Nothing scheduled today', state.courses.length ? 'A free day. Get ahead on something due soon.' : 'Add a class with its meeting days to see your schedule here.')}
          </div>
        </section>
        ${SERVER && state.files.length ? `<section class="panel">
          <div class="panel-head"><h2>Quick open</h2><span class="sub">Linked files and folders</span></div>
          <div class="quick-files">${state.files.slice(0, 8).map(f => { const c = courseById(f.courseId); return `
            <button class="qf" data-act="open-path" data-path="${esc(f.path)}" style="--c:${courseColor(c)}"><span class="file-ic sm ${f.dir ? 'dir' : ''}">${icon(fileIcon(f))}</span><span class="qf-name">${esc(f.name)}</span>${courseChip(c)}</button>`; }).join('')}</div>
        </section>` : ''}
        <section class="panel">
          <div class="panel-head"><h2>Going quiet</h2><span class="sub">No contact in 30+ days</span></div>
          <div class="quiet-list">
            ${quiet.length ? quiet.map(({ c, last }) => `
              <div class="quiet" data-act="open-contact" data-id="${c.id}" role="button" tabindex="0">
                ${avatar(c, 'md')}
                <div class="who"><b>${esc(c.name)}</b><small>${last ? 'Last talked ' + ago(last).toLowerCase() : 'Never logged'}</small></div>
                <button class="btn sm" data-act="add-touch" data-id="${c.id}">Log</button>
              </div>`).join('') : emptyState('people', 'Everyone is in the loop', "You've talked to everyone in the last month.")}
          </div>
        </section>
      </div>
    </div>
  </div>`;
}

/* ---------- People ---------- */
function filteredPeople() {
  const q = ui.query.trim().toLowerCase();
  let list = state.contacts.filter(c => ui.roleFilter === 'All' || c.role === ui.roleFilter);
  if (q) list = list.filter(c => [c.name, c.role, c.org, c.email, c.notes, ...(c.tags || [])].join(' ').toLowerCase().includes(q));
  const lt = new Map(list.map(c => [c.id, lastTouch(c.id)]));
  if (ui.sort === 'recent') list.sort((a, b) => (lt.get(b.id) || '').localeCompare(lt.get(a.id) || ''));
  if (ui.sort === 'quiet') list.sort((a, b) => (lt.get(a.id) || '').localeCompare(lt.get(b.id) || ''));
  if (ui.sort === 'name') list.sort((a, b) => initials(a.name).localeCompare(initials(b.name)) || a.name.localeCompare(b.name));
  return { list, lt };
}

function renderPeople() {
  const roles = ['All', ...Object.keys(ROLES).filter(r => state.contacts.some(c => c.role === r))];
  const { list, lt } = filteredPeople();
  return `
    <div class="toolbar" style="--i:0">
      <div class="chips" role="group" aria-label="Filter by role">
        ${roles.map(r => `<button class="chip ${ui.roleFilter === r ? 'on' : ''}" data-act="role-filter" data-role="${r}" style="${r !== 'All' ? `--c:${ROLES[r]}` : ''}">${r !== 'All' ? '<i></i>' : ''}${r}</button>`).join('')}
      </div>
      <select class="select" id="people-sort" aria-label="Sort people">
        <option value="recent" ${ui.sort === 'recent' ? 'selected' : ''}>Recently talked</option>
        <option value="quiet" ${ui.sort === 'quiet' ? 'selected' : ''}>Longest since talked</option>
        <option value="name" ${ui.sort === 'name' ? 'selected' : ''}>Name</option>
      </select>
    </div>
    <div style="--i:1">
    ${list.length ? `<div class="people">${list.map((c, i) => {
      const last = lt.get(c.id);
      const days = last ? -diff(last) : 999;
      const f = days <= 14 ? 'var(--ok)' : days <= 30 ? 'var(--accent)' : 'var(--danger)';
      const openN = state.tasks.filter(t => t.contactId === c.id && !t.done).length + state.deals.filter(d => d.contactId === c.id && d.stage !== 'Done').length;
      return `<article class="person" data-act="open-contact" data-id="${c.id}" role="button" tabindex="0" style="--c:${color(c)};--i:${i}">
        <div class="person-top">${avatar(c)}<div><h3>${esc(c.name)}</h3><div class="org">${esc(c.org || c.role)}</div></div></div>
        <div class="tags">${rolePill(c)}${(c.tags || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <div class="person-foot"><span class="freshness" style="--f:${f}">${last ? ago(last) : 'Not logged yet'}</span><span>${openN ? `${openN} open` : ''}</span></div>
      </article>`; }).join('')}</div>`
    : ui.query || ui.roleFilter !== 'All'
      ? emptyState('search', 'No one matches', `Nobody matches${ui.query ? ` “${esc(ui.query)}”` : ''}${ui.roleFilter !== 'All' ? ` in ${ui.roleFilter}` : ''}.`, '<button class="btn sm" data-act="clear-filters">Clear filters</button>')
      : emptyState('people', 'No people yet', 'Add a teacher, counselor, coach or classmate to get started.', '<button class="btn primary sm" data-act="add-contact">Add person</button>')}
    </div>`;
}

/* ---------- Pipeline ---------- */
function renderPipeline() {
  return `<div class="board" style="--i:0">${STAGES.map((s, si) => {
    const deals = state.deals.filter(d => d.stage === s.name);
    return `<section class="col" data-stage="${s.name}" style="--k:${s.color}">
      <div class="col-head"><span class="dot"></span>${s.name}<span class="count">${deals.length}</span></div>
      <div class="col-body" data-drop="${s.name}">
        ${deals.map((d, i) => dealCard(d, i, si)).join('')}
      </div>
      <button class="btn sm col-add" data-act="add-deal" data-stage="${s.name}">${icon('plus')}Add request</button>
    </section>`; }).join('')}</div>`;
}
function dealCard(d, i, si) {
  const c = byId(d.contactId);
  const due = d.due && d.stage !== 'Done' ? dueLabel(d.due) : null;
  return `<article class="deal" draggable="true" data-deal="${d.id}" data-act="edit-deal" data-id="${d.id}" tabindex="0" style="--i:${i}">
    <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill">${esc(d.type)}</span>${due ? `<span class="pill ${due.cls}">${esc(due.text)}</span>` : ''}</div>
    <h4>${esc(d.title)}</h4>
    <div class="deal-foot">
      <span class="who">${c ? `${avatar(c, 'sm')}<span>${esc(c.name)}</span>` : '<span>No one linked</span>'}</span>
      <span class="movers">
        ${si > 0 ? `<button class="icon-btn" data-act="move-deal" data-id="${d.id}" data-dir="-1" aria-label="Move to ${STAGES[si - 1].name}">${icon('chev-l')}</button>` : ''}
        ${si < STAGES.length - 1 ? `<button class="icon-btn" data-act="move-deal" data-id="${d.id}" data-dir="1" aria-label="Move to ${STAGES[si + 1].name}">${icon('chev-r')}</button>` : ''}
      </span>
    </div>
  </article>`;
}

/* ---------- Tasks ---------- */
function renderTasks() {
  const open = openTasks();
  const groups = [
    { name: 'Overdue', red: true, items: open.filter(t => t.due && diff(t.due) < 0) },
    { name: 'Today', items: open.filter(t => t.due && diff(t.due) === 0) },
    { name: 'This week', items: open.filter(t => t.due && diff(t.due) > 0 && diff(t.due) < 7) },
    { name: 'Later', items: open.filter(t => t.due && diff(t.due) >= 7) },
    { name: 'No date', items: open.filter(t => !t.due) }
  ].filter(g => g.items.length);
  const done = state.tasks.filter(t => t.done);
  return `
    <form class="quick-add" id="quick-task" style="--i:0" autocomplete="off">
      <input class="input" id="qt-title" placeholder="Add a follow-up, like “Ask about extra credit”" aria-label="Follow-up">
      <input class="input" id="qt-due" type="date" aria-label="Due date" value="${addDays(1)}">
      <select class="input" id="qt-contact" aria-label="Person">${contactOptions('')}</select>
      <button class="btn primary" type="submit">${icon('plus')}Add</button>
    </form>
    <div class="task-groups" style="--i:1">
      ${groups.length ? groups.map(g => `
        <section class="panel">
          <h3 class="group-title ${g.red ? 'red' : ''}">${g.name}<span class="n">${g.items.length}</span></h3>
          <div class="task-list">${g.items.map(t => taskRow(t)).join('')}</div>
        </section>`).join('') : `<section class="panel">${emptyState('check-list', 'All caught up', 'Nothing open. Add a follow-up above whenever you promise someone something.')}</section>`}
      ${done.length ? `<section class="panel">
        <h3 class="group-title">Completed<span class="n">${done.length}</span><button class="link" data-act="toggle-done" style="margin-left:auto;text-transform:none;letter-spacing:0">${ui.taskShowDone ? 'Hide' : 'Show'}</button></h3>
        ${ui.taskShowDone ? `<div class="task-list">${done.map(t => taskRow(t)).join('')}</div>` : ''}
      </section>` : ''}
    </div>`;
}

function contactOptions(sel, none = 'No one in particular') {
  const sorted = [...state.contacts].sort((a, b) => a.name.localeCompare(b.name));
  return `<option value="">${none}</option>` + sorted.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
}

/* ---------- Classwork pieces ---------- */
function gradeRing(g, size = 64, { pct: showPct = true } = {}) {
  const r = size / 2 - 5, C = 2 * Math.PI * r;
  const pct = g ? Math.max(0, Math.min(100, g.pct)) : 0;
  return `<div class="ring gradeable" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-ring="${C * (1 - pct / 100)}"/>
    </svg>
    <span><b>${letter(g?.pct)}</b>${!showPct ? '' : g ? `<small>${g.pct.toFixed(1)}%</small>` : '<small>No grades</small>'}</span>
  </div>`;
}
const courseChip = c => c ? `<span class="course-chip" style="--c:${courseColor(c)}">${esc(c.code || c.name)}</span>` : '';
const workTypePill = a => `<span class="pill ${a.type === 'Exam' || a.type === 'Quiz' ? 'exam' : ''}">${esc(a.type)}${+a.weight ? ` · ${+a.weight}%` : ''}</span>`;

function workRow(a, { showCourse = true } = {}) {
  const c = courseById(a.courseId);
  const graded = a.score !== '' && a.score != null;
  const due = a.done ? null : dueLabel(a.due);
  return `<div class="task work ${a.done ? 'done' : ''}" data-work="${a.id}" style="--c:${courseColor(c)}">
    <button class="check" data-act="toggle-work" data-id="${a.id}" aria-label="${a.done ? 'Mark as not submitted' : 'Mark as submitted'}">${icon('check')}</button>
    <div class="task-body" data-act="edit-work" data-id="${a.id}" role="button" tabindex="0">
      <div class="task-title">${esc(a.title)}</div>
      <div class="task-meta">${showCourse ? courseChip(c) : ''}${workTypePill(a)}</div>
    </div>
    ${graded ? `<span class="score gradeable" style="--g:${gradeColor(+a.score)}">${+a.score}%</span>`
      : a.done ? `<button class="btn sm ghost" data-act="edit-work" data-id="${a.id}">Add grade</button>`
      : `<span class="pill ${due.cls}">${esc(due.text)}</span>`}
    <button class="icon-btn danger del" data-act="del-work" data-id="${a.id}" aria-label="Delete assignment">${icon('trash')}</button>
  </div>`;
}
const gradeColor = p => p >= 90 ? 'var(--ok)' : p >= 80 ? 'var(--primary)' : p >= 70 ? 'var(--warn)' : 'var(--danger)';

/* ---------- Classes ---------- */
function renderClasses() {
  if (!state.courses.length) return `<section class="panel" style="--i:0">${emptyState('book', 'No classes yet', 'Add your classes for this term to track assignments, grades and when they meet.', '<button class="btn primary sm" data-act="add-course">Add class</button>')}</section>`;
  const graded = state.courses.map(c => ({ c, g: courseGrade(c.id) }));
  const withG = graded.filter(x => x.g);
  const credits = state.courses.reduce((s, c) => s + (+c.credits || 0), 0);
  const avg = withG.length ? withG.reduce((s, x) => s + x.g.pct * (+x.c.credits || 1), 0) / withG.reduce((s, x) => s + (+x.c.credits || 1), 0) : null;
  const dueWeek = openWork().filter(a => a.due && diff(a.due) < 7).length;
  return `
    <div class="term-strip" style="--i:0">
      <button class="btn sm ghost grade-toggle" data-act="toggle-grades">${icon(state.prefs.hideGrades ? 'eye' : 'eye-off')}${state.prefs.hideGrades ? 'Show grades' : 'Hide grades'}</button>
      <div><span class="label">This term</span><b>${state.courses.length} classes · ${credits} credits</b></div>
      <div class="gradeable"><span class="label">Average</span><b>${avg == null ? '–' : `${avg.toFixed(1)}% (${letter(avg)})`}</b></div>
      <div><span class="label">Due in 7 days</span><b>${dueWeek} assignment${dueWeek === 1 ? '' : 's'}</b></div>
    </div>
    <div class="courses" style="--i:1">${graded.map(({ c, g }, i) => {
      const prof = byId(c.professorId);
      const next = openWork().find(a => a.courseId === c.id);
      const meetsToday = (c.days || []).includes(todayName());
      const cv = coverStyle(c);
      return `<article class="course has-cover" data-act="open-course" data-id="${c.id}" role="button" tabindex="0" style="--c:${courseColor(c)};--i:${i}">
        <div class="course-banner ${cv.cls}" style="${cv.style}" aria-hidden="true"><span class="course-code">${esc(c.code)}</span></div>
        <div class="course-top">
          <div style="min-width:0">
            <h3>${esc(c.name)}</h3>
            <div class="course-when">${icon('calendar')}<span>${esc(courseWhen(c) || 'No meeting times')}${meetsToday ? ' <em class="today-dot">Today</em>' : ''}</span></div>
            ${prof ? `<div class="course-when">${avatar(prof, 'sm')}<span>${esc(prof.name)}</span></div>` : ''}
          </div>
          ${gradeRing(g, 64, { pct: false })}
        </div>
        <div class="course-next">${next ? `<span class="label">Next up</span><span class="nx">${esc(next.title)}</span><span class="pill ${dueLabel(next.due).cls}">${esc(dueLabel(next.due).text)}</span>` : '<span class="label">Nothing due</span>'}</div>
      </article>`; }).join('')}
      <button class="course course-add" data-act="add-course">${icon('plus')}<span>Add class</span></button>
    </div>`;
}

/* ---------- Assignments ---------- */
function renderAssignments() {
  const chips = ['All', ...state.courses.map(c => c.id)];
  let list = state.assignments.filter(a => ui.workCourse === 'All' || a.courseId === ui.workCourse);
  const q = ui.query.trim().toLowerCase();
  const open = list.filter(a => !a.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const done = list.filter(a => a.done).sort((a, b) => (b.due || '').localeCompare(a.due || ''));
  const groups = [
    { name: 'Overdue', red: true, items: open.filter(a => a.due && diff(a.due) < 0) },
    { name: 'Today', items: open.filter(a => a.due && diff(a.due) === 0) },
    { name: 'Next 7 days', items: open.filter(a => a.due && diff(a.due) > 0 && diff(a.due) < 7) },
    { name: 'Later', items: open.filter(a => a.due && diff(a.due) >= 7) },
    { name: 'No due date', items: open.filter(a => !a.due) }
  ].filter(g => g.items.length);
  const showOpen = ui.workFilter !== 'done', showDone = ui.workFilter !== 'upcoming';
  const pos = workPos();
  return `
    <div class="work-pos" style="--i:0">
      <span class="wp-label">${icon('layout')}Position</span>
      <div class="wp-track">
        <input type="range" id="work-pos" min="0" max="100" step="1" value="${pos}" style="--v:${pos}%" aria-label="Move the assignment list left, center or right">
        <div class="wp-ticks">${[[0, 'Left'], [50, 'Center'], [100, 'Right']].map(([v, l]) => `<button class="${pos === v ? 'on' : ''}" data-act="work-pos" data-v="${v}">${l}</button>`).join('')}</div>
      </div>
    </div>
    <div class="work-col" style="--pos:${pos}">
    <form class="quick-add work-add" id="quick-work" style="--i:1" autocomplete="off">
      <input class="input" id="qw-title" placeholder="Add an assignment, like “Problem Set 6”" aria-label="Assignment">
      <select class="input" id="qw-course" aria-label="Class">${state.courses.map(c => `<option value="${c.id}" ${c.id === ui.workCourse ? 'selected' : ''}>${esc(c.code || c.name)}</option>`).join('') || '<option value="">Add a class first</option>'}</select>
      <select class="input" id="qw-type" aria-label="Type">${WORK_TYPES.map(t => `<option>${t}</option>`).join('')}</select>
      <input class="input" id="qw-due" type="date" aria-label="Due date" value="${addDays(7)}">
      <button class="btn primary" type="submit">${icon('plus')}Add</button>
    </form>
    <div class="toolbar" style="--i:2">
      <div class="chips" role="group" aria-label="Filter by class">
        ${chips.map(id => { const c = courseById(id); return `<button class="chip ${ui.workCourse === id ? 'on' : ''}" data-act="work-course" data-id="${id}" style="${c ? `--c:${courseColor(c)}` : ''}">${c ? '<i></i>' + esc(c.code || c.name) : 'All classes'}</button>`; }).join('')}
      </div>
      <div class="seg" role="group" aria-label="Show">
        ${[['upcoming', 'To do'], ['done', 'Submitted'], ['all', 'All']].map(([k, l]) => `<button class="${ui.workFilter === k ? 'on' : ''}" data-act="work-filter" data-f="${k}">${l}</button>`).join('')}
      </div>
    </div>
    <div class="task-groups" style="--i:3">
      ${showOpen ? (groups.length ? groups.map(g => `
        <section class="panel">
          <h3 class="group-title ${g.red ? 'red' : ''}">${g.name}<span class="n">${g.items.length}</span></h3>
          <div class="task-list">${g.items.map(a => workRow(a)).join('')}</div>
        </section>`).join('') : `<section class="panel">${emptyState('check-list', 'Nothing due', state.courses.length ? 'No open assignments here. Add one above when you get a new one.' : 'Add your classes first, then their assignments.')}</section>`) : ''}
      ${showDone && done.length ? `<section class="panel">
        <h3 class="group-title">Submitted<span class="n">${done.length}</span></h3>
        <div class="task-list">${done.map(a => workRow(a)).join('')}</div>
      </section>` : ''}
      ${showDone && !showOpen && !done.length ? `<section class="panel">${emptyState('check-list', 'Nothing submitted yet', 'Check off an assignment when you turn it in.')}</section>` : ''}
    </div>
    </div>`;
}
// Where the Assignments column sits: 0 = left, 50 = center, 100 = right.
const workPos = () => { const v = +state.prefs.workPos; return v >= 0 && v <= 100 ? v : 0; };
// Snap to left, center and right when you get close.
const snapPos = v => [0, 50, 100].find(s => Math.abs(v - s) <= 4) ?? v;
function setWorkPos(v, { persist = true } = {}) {
  v = snapPos(Math.round(v));
  state.prefs.workPos = v;
  const col = $('.work-col'), r = $('#work-pos');
  if (col) col.style.setProperty('--pos', v);
  if (r) { r.value = v; r.style.setProperty('--v', v + '%'); }
  $$('.wp-ticks button').forEach(b => b.classList.toggle('on', +b.dataset.v === v));
  if (persist) save();
}

/* ---------- Course drawer ---------- */
function openCourse(id) {
  if (!courseById(id)) return;
  closeDrawer();
  ui.courseId = id;
  ui.whatIf = null;
  go('course');
}

/* ---------- Class page ---------- */
// Covers: a built-in pattern in the class color, or a picture copied into data/covers.
const COVER_PATTERNS = [
  ['aurora', 'Aurora'], ['grid', 'Graph paper'], ['dots', 'Dots'],
  ['stripes', 'Chalk lines'], ['rings', 'Ripples'], ['plain', 'Plain']
];
const coverOf = c => c.cover || 'pattern:aurora';
function coverStyle(c) {
  const cv = coverOf(c);
  if (cv.startsWith('image:') && SERVER) return { cls: 'img', style: `--img:url('/covers/${encodeURIComponent(cv.slice(6))}')` };
  const p = cv.startsWith('pattern:') ? cv.slice(8) : 'aurora';
  return { cls: 'p-' + (COVER_PATTERNS.some(x => x[0] === p) ? p : 'aurora'), style: '' };
}
// The next time this class meets, from now.
function nextMeeting(c) {
  if (!(c.days || []).length) return null;
  const now = new Date(), nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  for (let i = 0; i < 8; i++) {
    const d = addDays(i);
    if (!c.days.includes(weekdayOf(d))) continue;
    if (i === 0 && c.end && nowHM >= c.end) continue;
    const live = i === 0 && c.start && nowHM >= c.start;
    return { date: d, label: live ? 'Now' : i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : parse(d).toLocaleDateString(undefined, { weekday: 'long' }), time: fmtRange(c.start, c.end) };
  }
  return null;
}
function gradeBreakdown(c) {
  const work = state.assignments.filter(a => a.courseId === c.id);
  const g = courseGrade(c.id);
  const totalW = work.reduce((s, a) => s + (+a.weight || 0), 0);
  const byType = WORK_TYPES.map(t => {
    const items = work.filter(a => a.type === t && +a.weight > 0);
    const gr = items.filter(isGraded);
    const w = gr.reduce((s, a) => s + +a.weight, 0);
    return { t, weight: items.reduce((s, a) => s + +a.weight, 0), avg: w ? gr.reduce((s, a) => s + a.score * a.weight, 0) / w : null, rule: typeRule(c, t) };
  }).filter(x => x.weight);
  return `<p class="grade-note">${g ? `Based on ${pct(g.weight)} of the course graded${totalW ? ` (of ${pct(totalW)} entered)` : ''}.` : 'Add grades to assignments to see where you stand.'}</p>
    ${byType.length ? `<div class="stage-bars">${byType.map(x => `
      <div class="stage-bar" style="--k:${x.avg == null ? 'var(--line)' : gradeColor(x.avg)}">
        <div class="row"><span>${x.t} <small style="color:var(--muted)">· ${pct(x.weight)}${x.rule ? ` · ${x.rule.mode === 'split' ? 'split evenly' : `${x.rule.pct}% each`}` : ''}</small></span><b>${x.avg == null ? 'Not graded' : x.avg.toFixed(1) + '%'}</b></div>
        <div class="track"><div data-w="${x.avg == null ? 0 : Math.round(x.avg)}"></div></div>
      </div>`).join('')}</div>` : ''}`;
}

function renderCoursePage() {
  const c = courseById(ui.courseId);
  if (!c) return emptyState('book', 'Class not found', 'It may have been deleted.', '<button class="btn sm" data-go="classes">All classes</button>');
  const g = courseGrade(c.id);
  const prof = byId(c.professorId), ta = byId(c.taId);
  const work = state.assignments.filter(a => a.courseId === c.id);
  const open = work.filter(a => !a.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const done = work.filter(a => a.done).sort((a, b) => (b.due || '').localeCompare(a.due || ''));
  const weekDue = open.filter(a => a.due && diff(a.due) < 7).length;
  const late = open.filter(a => a.due && diff(a.due) < 0).length;
  const meet = nextMeeting(c);
  const next = open.find(a => a.due && diff(a.due) >= 0) || open[0];
  const files = state.files.filter(f => f.courseId === c.id);
  const cv = coverStyle(c);
  const upcomingEvents = state.events.filter(e => e.courseId === c.id && e.date >= iso(today())).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 4);
  const person = (p, label) => p ? `<div class="mini-deal" data-act="open-contact" data-id="${p.id}" role="button" tabindex="0">${avatar(p, 'sm')}<span>${esc(p.name)}</span><span class="pill">${label}</span></div>` : '';
  const stat = (label, value, sub, cls = '') => `<div class="cp-stat ${cls}"><span class="label">${label}</span><b>${value}</b><small>${sub}</small></div>`;

  return `<div class="cpage" style="--c:${courseColor(c)}">
    <button class="link cp-back" data-go="classes" style="--i:0">${icon('chev-l')}All classes</button>
    <header class="cp-cover ${cv.cls}" style="${cv.style};--i:1">
      <div class="cp-tools">
        <button class="btn sm glass" data-act="course-cover" data-id="${c.id}">${icon('palette')}<span>Cover</span></button>
        <button class="icon-btn glass" data-act="edit-course" data-id="${c.id}" aria-label="Edit class" title="Edit class">${icon('edit')}</button>
        <button class="icon-btn glass" data-act="del-course" data-id="${c.id}" aria-label="Delete class" title="Delete class">${icon('trash')}</button>
      </div>
      <div class="cp-head">
        <div class="cp-title">
          <span class="cp-code">${esc(c.code)}</span>
          <h2>${esc(c.name)}</h2>
          <p>${esc([courseWhen(c), c.room, c.credits ? `${c.credits} credits` : ''].filter(Boolean).join(' · ') || 'No meeting times yet')}</p>
          ${prof || ta ? `<div class="cp-people">${[prof && [prof, 'Professor'], ta && [ta, 'TA']].filter(Boolean).map(([p, r]) => `<button class="cp-person" data-act="open-contact" data-id="${p.id}">${avatar(p, 'sm')}<span>${esc(p.name)}<small>${r}</small></span></button>`).join('')}</div>` : ''}
        </div>
        <div class="cp-ring">${gradeRing(g, 96)}</div>
      </div>
    </header>

    <div class="cp-stats" style="--i:2">
      ${stat('Next class', meet ? meet.label : '–', meet ? esc(meet.time || 'Time not set') : 'No meeting days set', meet?.label === 'Now' ? 'live' : '')}
      ${stat('Next due', next ? esc(next.title) : 'Nothing', next ? esc(dueLabel(next.due).text) : 'All caught up', next && diff(next.due) <= 1 ? 'warn' : '')}
      ${stat('Due this week', weekDue, late ? `${late} overdue` : 'Next 7 days', late ? 'warn' : '')}
      ${stat('Turned in', `${done.length}<small>/${work.length}</small>`, 'Assignments')}
    </div>

    <div class="cp-grid" style="--i:3">
      <div class="cp-col">
        <section class="panel">
          <div class="panel-head"><h2>To do</h2><button class="btn sm primary" data-act="add-work" data-id="${c.id}">${icon('plus')}Add assignment</button></div>
          ${open.length ? `<div class="task-list">${open.map(a => workRow(a, { showCourse: false })).join('')}</div>` : emptyState('check', 'Nothing due', 'No open assignments for this class.')}
        </section>
        <section class="panel">
          <div class="panel-head"><h2>My files</h2><span class="sub">${files.length ? `${files.length} linked` : 'Notes, slides, study guides'}</span></div>
          ${filesSection(c.id)}
        </section>
        ${done.length ? `<section class="panel">
          <div class="panel-head"><h2>Submitted</h2><button class="link" data-act="toggle-submitted">${ui.showSubmitted ? 'Hide' : `Show all ${done.length}`}</button></div>
          <div class="task-list">${(ui.showSubmitted ? done : done.slice(0, 3)).map(a => workRow(a, { showCourse: false })).join('')}</div>
        </section>` : ''}
      </div>
      <div class="cp-col">
        <section class="panel gradeable"><div class="panel-head"><h2>Grade so far</h2></div>${gradeBreakdown(c)}</section>
        ${whatIfSection(c.id)}
        ${upcomingEvents.length ? `<section class="panel"><div class="panel-head"><h2>Coming up</h2><button class="link" data-act="add-event" data-date="${iso(today())}">Add event</button></div>
          <div class="today-classes">${upcomingEvents.map(e => `<div class="tc" data-act="edit-event" data-id="${e.id}" role="button" tabindex="0" style="--c:${courseColor(c)}">
            <span class="tc-time">${fmt(e.date)}<small>${fmtTime(e.start)}</small></span>
            <span class="tc-body"><b>${esc(e.title)}</b><small>${esc(e.location || '')}</small></span></div>`).join('')}</div></section>` : ''}
        <section class="panel"><div class="panel-head"><h2>People</h2></div>
          ${person(prof, 'Professor')}${person(ta, 'TA')}
          ${!prof && !ta ? '<p class="muted-p">Link your professor or TA by editing this class.</p>' : ''}
        </section>
        <section class="panel"><div class="panel-head"><h2>Notes</h2><span class="saved" id="notes-saved">Saved</span></div>
          <div class="field"><textarea id="course-notes" data-id="${c.id}" placeholder="Syllabus rules, dropped grades, exam format, what the professor emphasizes…">${esc(c.notes)}</textarea></div>
        </section>
      </div>
    </div>
  </div>`;
}

function chooseCover(id) {
  const c = courseById(id);
  if (!c) return;
  const cur = coverOf(c);
  const m = $('#modal'), box = $('.modal', m);
  box.innerHTML = `<h2 id="modal-title">Cover for ${esc(c.code)}</h2>
    <p class="modal-sub">Pick a pattern in the class color, or use a picture from your Mac. Pictures are copied into your Homeroom folder and never leave your computer.</p>
    <div class="cover-picks" style="--c:${courseColor(c)}">
      ${COVER_PATTERNS.map(([k, l]) => `<button class="cover-pick p-${k} ${cur === 'pattern:' + k ? 'on' : ''}" data-act="set-cover" data-id="${c.id}" data-cover="pattern:${k}"><span>${l}</span></button>`).join('')}
      ${cur.startsWith('image:') ? `<button class="cover-pick img on" style="--img:url('/covers/${encodeURIComponent(cur.slice(6))}')" data-act="close-modal"><span>Your picture</span></button>` : ''}
    </div>
    <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Done</button><button class="btn primary" data-act="cover-photo" data-id="${c.id}">${icon('upload')}Choose a picture…</button></div>`;
  m.hidden = false; m.classList.remove('closing');
}
async function coverPhoto(id) {
  const c = courseById(id);
  if (!SERVER) { needsHelper('Using pictures', 'use pictures'); return; }
  try {
    const old = coverOf(c).startsWith('image:') ? coverOf(c).slice(6) : '';
    const r = await api('/api/cover', { courseId: id, replace: old });
    if (r.cancelled) return;
    c.cover = 'image:' + r.file;
    save(); closeModal(); render(); toast('Cover updated');
  } catch (e) { toast(e.status === 404 ? 'Restart Homeroom to use pictures (the helper needs updating)' : e.message); }
}

/* ---------- Grade what-if ---------- */
// A sandbox for "what do I need on the rest?". Nothing here is ever saved.
const CUTOFFS = [['A', 93], ['A-', 90], ['B+', 87], ['B', 83], ['B-', 80], ['C+', 77], ['C', 73]];
const isGraded = a => a.score !== '' && a.score != null;
function whatIfModel(courseId) {
  const work = state.assignments.filter(a => a.courseId === courseId && +a.weight > 0);
  const left = work.filter(a => !isGraded(a));
  const totalW = work.reduce((s, a) => s + +a.weight, 0);
  const earned = work.filter(isGraded).reduce((s, a) => s + +a.score * +a.weight, 0);
  const leftW = left.reduce((s, a) => s + +a.weight, 0);
  const g = courseGrade(courseId);
  if (!ui.whatIf || ui.whatIf.courseId !== courseId) ui.whatIf = { courseId, rest: g ? g.pct : 85, items: {} };
  const wi = ui.whatIf;
  const big = [...left].filter(a => +a.weight >= 5)
    .sort((a, b) => b.weight - a.weight || (a.due || '9').localeCompare(b.due || '9')).slice(0, 5);
  const scoreOf = a => wi.items[a.id] ?? wi.rest;
  const projected = totalW ? (earned + left.reduce((s, a) => s + scoreOf(a) * +a.weight, 0)) / totalW : null;
  // Average needed on everything left to finish at `target`.
  const need = target => (target * totalW - earned) / leftW;
  return { left, totalW, earned, leftW, big, projected, current: g?.pct ?? null, scoreOf, need, wi };
}

function whatIfSection(courseId) {
  const m = whatIfModel(courseId);
  if (!m.totalW) return '';
  if (!m.left.length) return `<section class="panel gradeable"><div class="panel-head"><h2>What if…</h2></div><p class="muted-p">Everything with a weight is graded. This is your final grade.</p></section>`;
  const rest = m.left.filter(a => !m.big.includes(a));
  const restW = rest.reduce((s, a) => s + +a.weight, 0);
  const slider = (key, label, sub, val) => `
    <label class="wi-row">
      <span class="wi-name"><b>${label}</b><small>${sub}</small></span>
      <input type="range" min="0" max="100" step="any" value="${val}" data-wi="${key}" style="--v:${val}%" aria-label="Score on ${label}">
      <output data-wi-out="${key}">${Math.round(val)}%</output>
    </label>`;
  const targets = CUTOFFS.map(([l, cut]) => {
    const n = m.need(cut);
    const cls = n <= 0 ? 'locked' : n > 100 ? 'out' : n > 90 ? 'hard' : 'ok';
    const txt = n <= 0 ? 'Locked in' : n > 100 ? 'Out of reach' : `${Math.ceil(n)}% avg`;
    return `<div class="wi-target ${cls}"><b>${l}</b><span>${txt}</span></div>`;
  }).join('');
  return `<section class="panel gradeable whatif" id="whatif" data-course="${courseId}">
    <div class="panel-head"><h2>What if…</h2><button class="link" data-act="whatif-reset">Reset</button></div>
    <div class="wi-result">
      <div class="wi-final"><span>Projected final</span><b id="wi-letter"></b><em id="wi-pct"></em></div>
      <span class="wi-delta" id="wi-delta"></span>
    </div>
    <p class="grade-note">Drag to guess your scores on what's left (${pct(m.leftW)} of the grade).</p>
    <div class="wi-sliders">
      ${m.big.map(a => slider(a.id, esc(a.title), `${esc(a.type)} · ${pct(+a.weight)}${a.due ? ' · ' + fmt(a.due) : ''}`, m.scoreOf(a))).join('')}
      ${rest.length ? slider('rest', m.big.length ? 'Everything else' : 'All remaining work', `${rest.length} item${rest.length === 1 ? '' : 's'} · ${pct(restW)}`, m.wi.rest) : ''}
    </div>
    <h4 class="wi-sub">To finish with…</h4>
    <div class="wi-targets">${targets}</div>
    <p class="grade-note" style="margin:10px 0 0">The average you'd need across all remaining work.${Math.abs(m.totalW - 100) > 0.5 ? ` Weights in this class add up to ${pct(m.totalW)}, so they're scaled to 100.` : ''}</p>
  </section>`;
}

// Update the numbers in place so sliders stay smooth while dragging.
function whatIfPaint() {
  const box = $('#whatif');
  if (!box) return;
  const m = whatIfModel(box.dataset.course);
  const p = m.projected;
  $('#wi-letter').textContent = letter(p);
  $('#wi-letter').style.color = gradeColor(p);
  $('#wi-pct').textContent = `${p.toFixed(1)}%`;
  const d = m.current == null ? null : p - m.current;
  const delta = $('#wi-delta');
  delta.textContent = d == null ? 'No grades yet' : Math.abs(d) < 0.05 ? 'Same as now' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)} from now`;
  delta.className = 'wi-delta' + (d > 0.05 ? ' up' : d < -0.05 ? ' down' : '');
  $$('[data-wi]', box).forEach(i => {
    const v = i.dataset.wi === 'rest' ? m.wi.rest : m.wi.items[i.dataset.wi] ?? m.wi.rest;
    i.value = v; i.style.setProperty('--v', v + '%');
    const o = $(`[data-wi-out="${i.dataset.wi}"]`, box); if (o) o.textContent = Math.round(v) + '%';
  });
}

/* ---------- Classwork forms ---------- */
function courseFields() {
  return [
    { name: 'code', label: 'Course code', required: true, placeholder: 'BIO 110' },
    { name: 'name', label: 'Class name', required: true, placeholder: 'Cell Biology' },
    { name: 'days', label: 'Meets on', type: 'days', full: true },
    { name: 'start', label: 'Starts', type: 'time' },
    { name: 'end', label: 'Ends', type: 'time' },
    { name: 'room', label: 'Room', placeholder: 'Science 210' },
    { name: 'credits', label: 'Credits', type: 'number', placeholder: '3' },
    { name: 'professorId', label: 'Professor', type: 'contact', none: 'Not linked' },
    { name: 'taId', label: 'TA', type: 'contact', none: 'Not linked' },
    { name: 'color', label: 'Color', type: 'select', options: Object.keys(COURSE_COLORS), required: true, value: Object.keys(COURSE_COLORS)[state.courses.length % 8] },
    { name: 'typeWeights', label: 'Grade breakdown', type: 'weights', full: true,
      hint: 'Set it once and every assignment of that type gets its weight automatically, including ones already added. <b>Each</b>: every Homework is worth that much. <b>Total</b>: the % is split evenly across all of them. You can still change the weight on any single assignment.' }
  ];
}
function weightsInput(v = {}) {
  return `<div class="tw-grid">${WORK_TYPES.map(t => {
    const r = v[t] || {};
    return `<div class="tw-row">
      <span class="tw-name">${t}</span>
      <span class="tw-in"><input type="number" min="0" max="100" step="any" inputmode="decimal" name="tw-pct" data-type="${t}" value="${esc(r.pct ?? '')}" placeholder="–" aria-label="${t} weight (%)"><i>%</i></span>
      <select name="tw-mode" data-type="${t}" aria-label="How the ${t} weight applies">
        <option value="each" ${r.mode !== 'split' ? 'selected' : ''}>each</option>
        <option value="split" ${r.mode === 'split' ? 'selected' : ''}>total, split evenly</option>
      </select>
    </div>`; }).join('')}</div>`;
}
function readWeights(box) {
  const out = {};
  $$('[name="tw-pct"]', box).forEach(i => {
    const p = parseFloat(i.value);
    if (p > 0) out[i.dataset.type] = { pct: p, mode: $(`[name="tw-mode"][data-type="${i.dataset.type}"]`, box).value };
  });
  return out;
}

// In the assignment form: fill the weight from the class breakdown and keep it in step
// when the class or type changes, unless you've typed your own.
const WEIGHT_HINT = 'From the syllabus. Used to work out your grade.';
function wireWeight(a = null) {
  const box = $('#modal'), w = $('#f-weight', box), c = $('#f-courseId', box), t = $('#f-type', box);
  if (!w || !c || !t) return;
  const hint = w.parentElement.querySelector('.hint');
  let shown = null;
  const refresh = (first = false) => {
    const same = a && a.courseId === c.value && a.type === t.value && a.weightAuto !== false;
    const auto = autoWeight(c.value, t.value, same ? 0 : 1);
    const r = typeRule(courseById(c.value), t.value);
    if (auto == null) {
      if (shown != null && +w.value === shown) w.value = a?.weightAuto ? '' : (a?.weight ?? '');
      shown = null; w.dataset.auto = ''; hint.textContent = WEIGHT_HINT; return;
    }
    const rule = `${t.value} in ${courseById(c.value).code}: ${r.mode === 'split' ? `${r.pct}% total, split evenly` : `${r.pct}% each`}.`;
    const byHand = first && a && a.weightAuto === false;
    if (!byHand && (w.value === '' || shown != null || (first && a))) { w.value = auto; shown = auto; }
    w.dataset.auto = auto;
    hint.textContent = byHand ? `${rule} You set this one by hand. Clear it to use ${auto}%.` : `${rule} Change it to override just this one.`;
  };
  w.addEventListener('input', () => { if (+w.value !== shown) shown = null; });
  c.addEventListener('change', () => refresh());
  t.addEventListener('change', () => refresh());
  refresh(true);
}
// Whether a submitted assignment follows its class breakdown or was set by hand.
function weightFlag(d) {
  if (!typeRule(courseById(d.courseId), d.type)) return {};
  const auto = $('#f-weight')?.dataset.auto;
  return { weightAuto: d.weight === '' || (auto !== '' && auto != null && +d.weight === +auto) };
}
function addCourse() {
  openForm({
    title: 'Add a class', sub: 'You can link your professor and TA from your People list.',
    fields: courseFields(), submit: 'Add class',
    onSubmit: d => {
      const c = { id: uid(), notes: '', ...d };
      state.courses.push(c); save(); render(); toast(`Added ${c.code}`); openCourse(c.id);
    }
  });
}
function editCourse(id) {
  const c = courseById(id);
  openForm({
    title: `Edit ${esc(c.code)}`, fields: courseFields(), values: c, submit: 'Save changes',
    onSubmit: d => {
      Object.assign(c, d);
      const n = syncWeights();
      save(); render(); renderDrawer();
      toast(n ? `Changes saved. Updated the weight on ${n} assignment${n === 1 ? '' : 's'}.` : 'Changes saved');
    }
  });
}
function workFields() {
  return [
    { name: 'title', label: 'Assignment', required: true, placeholder: 'Problem Set 6', full: true },
    { name: 'courseId', label: 'Class', type: 'course', required: true },
    { name: 'type', label: 'Type', type: 'select', options: WORK_TYPES, required: true },
    { name: 'due', label: 'Due', type: 'date' },
    { name: 'weight', label: 'Worth (% of grade)', type: 'number', placeholder: '10', hint: 'From the syllabus. Used to work out your grade.' },
    { name: 'score', label: 'Grade (%)', type: 'number', placeholder: '92', hint: 'Fill in when it comes back.' },
    { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Rubric, chapters covered, what to bring', full: true }
  ];
}
function addWork(courseId = '') {
  if (!state.courses.length) { addCourse(); toast('Add a class first'); return; }
  openForm({
    title: 'Add an assignment', sub: 'Homework, quizzes, exams, papers, projects.',
    fields: workFields(), values: { courseId: courseId || (ui.workCourse !== 'All' ? ui.workCourse : state.courses[0].id), due: addDays(7), type: 'Homework' }, submit: 'Add assignment',
    onSubmit: d => {
      state.assignments.push({ id: uid(), ...d, ...weightFlag(d), done: d.score !== '' }); save(); render(); toast('Assignment added');
    }
  });
  wireWeight();
}
function editWork(id) {
  const a = state.assignments.find(x => x.id === id);
  if (!a) return;
  openForm({
    title: 'Edit assignment', fields: workFields(), values: a, submit: 'Save changes',
    onSubmit: d => {
      const hadScore = a.score !== '' && a.score != null;
      Object.assign(a, d, weightFlag(d));
      if (d.score !== '') a.done = true;
      save(); render(); renderDrawer();
      if (!hadScore && d.score !== '') toast(`Graded: ${d.score}% (${letter(+d.score)})`); else toast('Assignment saved');
    }
  });
  const foot = $('#modal .modal-foot');
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'btn ghost'; del.style.marginRight = 'auto'; del.style.color = 'var(--danger)';
  del.innerHTML = icon('trash') + 'Delete';
  del.onclick = () => { withUndo(`Deleted “${a.title}”`, () => { state.assignments = state.assignments.filter(x => x.id !== id); }); closeModal(); };
  foot.prepend(del);
  wireWeight(a);
}
function toggleWork(id, btn) {
  const a = state.assignments.find(x => x.id === id);
  if (!a) return;
  a.done = !a.done;
  a.submitted = a.done ? iso(today()) : '';
  if (!a.done) a.score = '';
  save();
  btn.closest('.task').classList.toggle('done', a.done);
  if (a.done) { celebrate(btn, 14); toast(`Submitted “${a.title}”`); }
  setTimeout(() => { render(); renderDrawer(); }, a.done ? 650 : 0);
}

/* ============ Local helper (files + saving to the Homeroom folder) ============ */
const SERVER = window.HOMEROOM || null;
// The downloadable Mac app runs Homeroom on its own, without the local helper.
const MAC_APP = !SERVER && window.HOMEROOM_APP === 'mac';
const needsHelper = (what, todo) => toast(MAC_APP ? `${what} isn't available in the downloadable Homeroom app` : `Open Homeroom from the Desktop app to ${todo}`);
async function api(path, body) {
  const r = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Homeroom-Token': SERVER.token },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) { const err = new Error(out.error || 'Homeroom helper did not respond'); err.status = r.status; throw err; }
  return out;
}
const listings = new Map(); // folder path -> { items, error }

const prettyPath = p => SERVER && p.startsWith(SERVER.home) ? '~' + p.slice(SERVER.home.length) : p;
const fileIcon = f => f.dir ? 'folder' : 'file';
function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 ** 2).toFixed(1)} MB`;
}

async function openPath(path, reveal = false) {
  if (!SERVER) { needsHelper('Opening files', 'open files'); return; }
  try { await api(reveal ? '/api/reveal' : '/api/open', { path }); }
  catch (e) { toast(e.message); }
}
async function linkPath(kind, courseId) {
  if (!SERVER) { needsHelper('Linking files', 'link files'); return; }
  try {
    const r = await api('/api/pick', { kind });
    if (r.cancelled) return;
    if (state.files.some(f => f.path === r.path && f.courseId === courseId)) { toast('Already linked'); return; }
    state.files.push({ id: uid(), name: r.name, path: r.path, dir: r.dir, courseId: courseId || '' });
    save(); render(); renderDrawer();
    toast(`Linked ${r.name}`);
  } catch (e) { toast(e.message); }
}
async function browse(fileId, path) {
  const open = ui.browse[fileId];
  if (open && !path) { delete ui.browse[fileId]; render(); renderDrawer(); return; }
  const f = state.files.find(x => x.id === fileId);
  const target = path || f.path;
  ui.browse[fileId] = target;
  if (!listings.has(target)) {
    listings.set(target, { loading: true });
    render(); renderDrawer();
    try { const r = await api('/api/list', { path: target }); listings.set(target, { items: r.items, more: r.more }); }
    catch (e) { listings.set(target, { error: e.message }); }
  }
  render(); renderDrawer();
}
function filesSection(courseId) {
  const files = state.files.filter(f => f.courseId === courseId);
  if (!SERVER) return MAC_APP ? '' : `<div class="helper-note">${icon('folder')}<span>Link folders and files (like exam study guides) when you open Homeroom from the <b>Homeroom app</b> on your Desktop.</span></div>`;
  const row = f => {
    const at = ui.browse[f.id];
    const list = at ? listings.get(at) : null;
    return `<div class="file-card ${at ? 'open' : ''}">
      <div class="file-row">
        <span class="file-ic ${f.dir ? 'dir' : ''}">${icon(fileIcon(f))}</span>
        <button class="file-name" data-act="${f.dir ? 'browse' : 'open-path'}" data-id="${f.id}" data-path="${esc(f.path)}"><b>${esc(f.name)}</b><small>${esc(prettyPath(f.path))}</small></button>
        <button class="icon-btn" data-act="open-path" data-path="${esc(f.path)}" aria-label="Open ${esc(f.name)}" title="Open">${icon('external')}</button>
        <button class="icon-btn danger" data-act="unlink-file" data-id="${f.id}" aria-label="Remove link" title="Remove link (doesn't delete the file)">${icon('x')}</button>
      </div>
      ${at ? `<div class="file-list">
        ${at !== f.path ? `<button class="file-item up" data-act="browse-to" data-id="${f.id}" data-path="${esc(at.slice(0, at.lastIndexOf('/')))}">${icon('chev-l')}<span>Back</span><small>${esc(at.slice(at.lastIndexOf('/') + 1))}</small></button>` : ''}
        ${!list || list.loading ? '<p class="muted-p">Loading…</p>'
          : list.error ? `<p class="muted-p">${esc(list.error)}</p>`
          : list.items.length ? list.items.map(it => `<button class="file-item" data-act="${it.dir ? 'browse-to' : 'open-path'}" data-id="${f.id}" data-path="${esc(it.path)}">
              <span class="file-ic sm ${it.dir ? 'dir' : ''}">${icon(it.dir ? 'folder' : 'file')}</span><span>${esc(it.name)}</span><small>${it.dir ? '' : fmtSize(it.size)}</small></button>`).join('') + (list.more ? '<p class="muted-p">Showing the first 500 items.</p>' : '')
          : '<p class="muted-p">This folder is empty.</p>'}
        <div class="file-list-foot"><button class="link" data-act="reveal-path" data-path="${esc(at)}">Show in Finder</button><button class="link" data-act="refresh-list" data-id="${f.id}" data-path="${esc(at)}">Refresh</button></div>
      </div>` : ''}
    </div>`;
  };
  return `${files.length ? files.map(row).join('') : '<p class="muted-p" style="margin-bottom:10px">Nothing linked yet. Link the folder where you keep notes, slides or study guides for this class.</p>'}
    <div class="file-actions"><button class="btn sm" data-act="link-folder" data-id="${courseId}">${icon('folder')}Link folder</button><button class="btn sm" data-act="link-file" data-id="${courseId}">${icon('file')}Link file</button></div>`;
}

/* ============ Calendar ============ */
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const weekdayOf = s => WEEKDAYS[(parse(s).getDay() + 6) % 7];
const mondayOf = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };

// Timed things on a day: class meetings and events.
function scheduleFor(date) {
  const classes = state.courses.filter(c => (c.days || []).includes(weekdayOf(date))).map(c => ({
    kind: 'class', id: c.id, act: 'open-course', title: `${c.code} · ${c.name}`, sub: c.room || '', start: c.start, end: c.end, color: courseColor(c)
  }));
  const events = state.events.filter(e => e.date === date).map(e => {
    const c = courseById(e.courseId);
    return { kind: 'event', id: e.id, act: 'edit-event', title: e.title, sub: e.location || (c ? c.code : ''), start: e.start, end: e.end, color: c ? courseColor(c) : 'var(--accent)' };
  });
  return [...classes, ...events].sort((a, b) => (a.start || '99').localeCompare(b.start || '99'));
}
// Deadlines on a day: assignments, follow-ups, request deadlines.
function deadlinesFor(date) {
  const out = [];
  state.assignments.filter(a => a.due === date).forEach(a => {
    const c = courseById(a.courseId);
    out.push({ kind: 'work', id: a.id, act: 'edit-work', title: a.title, tag: c?.code || a.type, color: courseColor(c), done: a.done, big: a.type === 'Exam' });
  });
  state.tasks.filter(t => t.due === date).forEach(t => out.push({ kind: 'task', id: t.contactId, act: t.contactId ? 'open-contact' : '', go: t.contactId ? '' : 'tasks', title: t.title, tag: 'Follow-up', color: '#D2558A', done: t.done }));
  state.events.filter(e => e.date === date && !e.start).forEach(e => out.push({ kind: 'event', id: e.id, act: 'edit-event', title: e.title, tag: 'Event', color: 'var(--accent)' }));
  return out.sort((a, b) => (b.big ? 1 : 0) - (a.big ? 1 : 0));
}
const itemAttrs = it => it.act ? `data-act="${it.act}" data-id="${it.id}"` : `data-go="${it.go}"`;

function renderCalendar() {
  const sel = ui.calSel;
  const title = ui.calMode === 'month'
    ? parse(sel).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : (() => { const m = mondayOf(sel), e = shift(m, 6); return `${fmt(m)} – ${fmt(e)}, ${parse(e).getFullYear()}`; })();
  return `
    <div class="cal-bar" style="--i:0">
      <div class="cal-nav">
        <button class="icon-btn" data-act="cal-prev" aria-label="Previous">${icon('chev-l')}</button>
        <button class="btn sm" data-act="cal-today">Today</button>
        <button class="icon-btn" data-act="cal-next" aria-label="Next">${icon('chev-r')}</button>
        <h2>${title}</h2>
      </div>
      <div class="seg" role="group" aria-label="Calendar view">
        ${[['month', 'Month'], ['week', 'Week']].map(([k, l]) => `<button class="${ui.calMode === k ? 'on' : ''}" data-act="cal-mode" data-f="${k}">${l}</button>`).join('')}
      </div>
    </div>
    <div class="cal-wrap ${ui.calMode}" style="--i:1">
      <div class="cal-main">${ui.calMode === 'month' ? monthGrid() : weekGrid()}</div>
      <aside class="panel cal-day">${dayAgenda(sel)}</aside>
    </div>`;
}

function monthGrid() {
  const sel = ui.calSel, first = parse(sel); first.setDate(1);
  const start = mondayOf(iso(first)), month = first.getMonth(), t = iso(today());
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = shift(start, i), pd = parse(d);
    if (i === 35 && pd.getMonth() !== month) break;
    const items = deadlinesFor(d);
    const evs = state.events.filter(e => e.date === d && e.start);
    const all = [...evs.map(e => ({ act: 'edit-event', id: e.id, title: `${fmtTime(e.start)} ${e.title}`, color: courseById(e.courseId) ? courseColor(courseById(e.courseId)) : 'var(--accent)' })), ...items];
    cells += `<div class="cal-cell ${pd.getMonth() !== month ? 'other' : ''} ${d === t ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-act="cal-day" data-date="${d}" style="--i:${i}">
      <span class="cal-num">${pd.getDate()}</span>
      ${all.slice(0, 3).map(it => `<button class="cal-chip ${it.done ? 'done' : ''} ${it.big ? 'big' : ''}" ${itemAttrs(it)} style="--c:${it.color}" title="${esc(it.title)}">${esc(it.title)}</button>`).join('')}
      ${all.length > 3 ? `<span class="cal-more">+${all.length - 3} more</span>` : ''}
    </div>`;
  }
  return `<div class="month">
    <div class="month-head">${WEEKDAYS.map(d => `<span>${d}</span>`).join('')}</div>
    <div class="month-grid">${cells}</div>
  </div>`;
}

function weekGrid() {
  const mon = mondayOf(ui.calSel), t = iso(today());
  const H0 = 7, H1 = 22, PX = 46;
  const days = [...Array(7)].map((_, i) => shift(mon, i));
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  return `<div class="week-scroll"><div class="week" style="--rows:${H1 - H0};--px:${PX}px">
    <div class="wk-corner"></div>
    ${days.map(d => `<button class="wk-head ${d === t ? 'today' : ''} ${d === ui.calSel ? 'sel' : ''}" data-act="cal-day" data-date="${d}"><span>${weekdayOf(d)}</span><b>${parse(d).getDate()}</b></button>`).join('')}
    <div class="wk-corner small">Due</div>
    ${days.map(d => `<div class="wk-allday" data-act="cal-day" data-date="${d}">${deadlinesFor(d).map(it => `<button class="cal-chip ${it.done ? 'done' : ''} ${it.big ? 'big' : ''}" ${itemAttrs(it)} style="--c:${it.color}" title="${esc(it.title)}">${esc(it.title)}</button>`).join('')}</div>`).join('')}
    <div class="wk-hours">${[...Array(H1 - H0)].map((_, i) => `<span>${fmtTime(`${H0 + i}:00`).replace(':00', '')}</span>`).join('')}</div>
    ${days.map(d => `<div class="wk-col ${d === t ? 'today' : ''}" data-act="cal-slot" data-date="${d}">
      ${scheduleFor(d).filter(x => x.start).map(x => {
        const s = Math.max(toMin(x.start), H0 * 60), e = Math.min(toMin(x.end) || s + 60, H1 * 60);
        if (e <= H0 * 60 || s >= H1 * 60) return '';
        return `<button class="wk-block ${x.kind}" ${itemAttrs(x)} style="--c:${x.color};top:${(s - H0 * 60) / 60 * PX}px;height:${Math.max(22, (e - s) / 60 * PX - 3)}px">
          <b>${esc(x.title)}</b><small>${fmtRange(x.start, x.end)}${x.sub ? ' · ' + esc(x.sub) : ''}</small></button>`;
      }).join('')}
      ${d === t && nowMin > H0 * 60 && nowMin < H1 * 60 ? `<span class="now-line" style="top:${(nowMin - H0 * 60) / 60 * PX}px"></span>` : ''}
    </div>`).join('')}
  </div></div>`;
}

function dayAgenda(date) {
  const sched = scheduleFor(date), dl = deadlinesFor(date);
  const label = diff(date) === 0 ? 'Today' : diff(date) === 1 ? 'Tomorrow' : parse(date).toLocaleDateString(undefined, { weekday: 'long' });
  return `
    <div class="panel-head"><div><h2>${label}</h2><span class="sub">${parse(date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</span></div>
      <button class="btn sm primary" data-act="add-event" data-date="${date}">${icon('plus')}Event</button></div>
    ${sched.length ? `<div class="today-classes">${sched.map(x => `
      <div class="tc" ${itemAttrs(x)} role="button" tabindex="0" style="--c:${x.color}">
        <span class="tc-time">${fmtTime(x.start) || (x.kind === 'class' ? 'Time not set' : 'All day')}<small>${fmtTime(x.end)}</small></span>
        <span class="tc-body"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span>
      </div>`).join('')}</div>` : '<p class="muted-p">No classes or events.</p>'}
    <h3 class="group-title" style="margin-top:18px">Due<span class="n">${dl.length}</span></h3>
    ${dl.length ? `<div class="agenda-due">${dl.map(it => `<button class="agenda-item ${it.done ? 'done' : ''}" ${itemAttrs(it)} style="--c:${it.color}"><i></i><span>${esc(it.title)}</span><small>${esc(it.tag)}</small></button>`).join('')}</div>` : '<p class="muted-p">Nothing due.</p>'}`;
}

function eventFields() {
  return [
    { name: 'title', label: 'What', required: true, placeholder: 'Orgo study session', full: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'courseId', label: 'Class', type: 'course', none: 'Not for a class' },
    { name: 'start', label: 'Starts', type: 'time', hint: 'Leave empty for an all-day event.' },
    { name: 'end', label: 'Ends', type: 'time' },
    { name: 'location', label: 'Where', placeholder: 'Library, 3rd floor', full: true },
    { name: 'notes', label: 'Notes', type: 'textarea', full: true }
  ];
}
function addEvent(date) {
  openForm({
    title: 'Add an event', sub: 'Study sessions, office hours, review sessions, club meetings.',
    fields: eventFields(), values: { date: date || ui.calSel || iso(today()) }, submit: 'Add event',
    onSubmit: d => { state.events.push({ id: uid(), ...d }); ui.calSel = d.date; save(); render(); toast('Event added'); }
  });
}
function editEvent(id) {
  const e = state.events.find(x => x.id === id);
  if (!e) return;
  openForm({
    title: 'Edit event', fields: eventFields(), values: e, submit: 'Save changes',
    onSubmit: d => { Object.assign(e, d); save(); render(); toast('Event saved'); }
  });
  const foot = $('#modal .modal-foot');
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'btn ghost'; del.style.marginRight = 'auto'; del.style.color = 'var(--danger)';
  del.innerHTML = icon('trash') + 'Delete';
  del.onclick = () => { withUndo(`Deleted “${e.title}”`, () => { state.events = state.events.filter(x => x.id !== id); }); closeModal(); };
  foot.prepend(del);
}

/* ============ Grade privacy ============ */
function applyGradePref() {
  const hidden = !!state.prefs?.hideGrades;
  document.body.classList.toggle('hide-grades', hidden);
}
function toggleGrades() {
  state.prefs = state.prefs || {};
  state.prefs.hideGrades = !state.prefs.hideGrades;
  save(); applyGradePref(); render(); renderDrawer();
  toast(state.prefs.hideGrades ? 'Grades hidden' : 'Grades showing');
}

/* ============ Drawer ============ */
function openContact(id) {
  const c = byId(id);
  if (!c) return;
  ui.openContact = id;
  ui.confirmDelete = false;
  showDrawer();
}
function showDrawer() {
  const d = $('#drawer'), s = $('#drawer-scrim');
  // Only animate the drawer's contents when it opens, not on every save while it's open.
  d.classList.add('fresh');
  clearTimeout(showDrawer.t);
  showDrawer.t = setTimeout(() => d.classList.remove('fresh'), 1000);
  renderDrawer();
  s.hidden = false;
  requestAnimationFrame(() => { s.classList.add('show'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); d.focus({ preventScroll: true }); });
}
function closeDrawer() {
  const d = $('#drawer'), s = $('#drawer-scrim');
  if (!d.classList.contains('open')) return;
  d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
  s.classList.remove('show');
  setTimeout(() => { if (!d.classList.contains('open')) s.hidden = true; }, 300);
  ui.openContact = null;
}
function renderDrawer() {
  const d = $('#drawer'), before = flipSnapshot(d);
  if (ui.openContact) renderContactDrawer();
  whatIfPaint();
  flipPlay(d, before);
}
function renderContactDrawer() {
  const c = byId(ui.openContact);
  if (!c) { closeDrawer(); return; }
  const tasks = state.tasks.filter(t => t.contactId === c.id).sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9'));
  const deals = state.deals.filter(d => d.contactId === c.id);
  const touches = state.touches.filter(t => t.contactId === c.id).sort((a, b) => b.date.localeCompare(a.date));
  const classes = state.courses.filter(k => k.professorId === c.id || k.taId === c.id);
  const info = (ic, val, label) => val
    ? `<div class="info-row">${icon(ic)}<span>${esc(val)}</span><button class="icon-btn" data-act="copy" data-val="${esc(val)}" aria-label="Copy ${label}">${icon('copy')}</button></div>`
    : `<div class="info-row empty-row">${icon(ic)}<span>No ${label}</span></div>`;
  $('#drawer').style.setProperty('--c', color(c));
  $('#drawer').innerHTML = `
    <div class="drawer-head">
      <button class="icon-btn close" data-act="close-drawer" aria-label="Close">${icon('x')}</button>
      ${avatar(c, 'xl')}
      <h2>${esc(c.name)}</h2>
      <p>${esc(c.org || '')}</p>
      <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">${rolePill(c)}${(c.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      ${ui.confirmDelete ? `<div class="confirm-bar">Delete ${esc(c.name)} and their history?
          <button class="btn sm danger" data-act="del-contact-yes">Delete</button><button class="btn sm" data-act="del-contact-no">Keep</button></div>`
        : `<div class="drawer-actions">
          <button class="btn sm primary" data-act="add-touch" data-id="${c.id}">${icon('chat')}Log conversation</button>
          <button class="btn sm" data-act="add-task" data-id="${c.id}">${icon('plus')}Follow-up</button>
          <button class="icon-btn" data-act="edit-contact" data-id="${c.id}" aria-label="Edit">${icon('edit')}</button>
          <button class="icon-btn danger" data-act="del-contact" aria-label="Delete">${icon('trash')}</button>
        </div>`}
    </div>
    <div class="drawer-body">
      <section style="--i:0"><h3>Contact</h3>${info('mail', c.email, 'email')}${info('phone', c.phone, 'phone')}</section>
      <section style="--i:1"><h3>Notes <span class="saved" id="notes-saved">Saved</span></h3>
        <div class="field"><textarea id="contact-notes" data-id="${c.id}" placeholder="What do you want to remember about ${esc(c.name)}? Office hours, interests, what they asked of you…">${esc(c.notes)}</textarea></div>
      </section>
      ${classes.length ? `<section style="--i:2"><h3>Classes</h3>${classes.map(k => `<div class="mini-deal" data-act="open-course" data-id="${k.id}" role="button" tabindex="0" style="--c:${courseColor(k)}">${icon('book')}<span>${esc(k.code)} · ${esc(k.name)}</span><span class="pill">${k.taId === c.id ? 'TA' : 'Professor'}</span></div>`).join('')}</section>` : ''}
      <section style="--i:2"><h3>Follow-ups <button class="link" data-act="add-task" data-id="${c.id}" style="text-transform:none;letter-spacing:0">Add</button></h3>
        ${tasks.length ? `<div class="task-list">${tasks.map(t => taskRow(t, { showContact: false })).join('')}</div>` : '<p style="margin:0;color:var(--muted);font-size:14px">No follow-ups with this person.</p>'}
      </section>
      <section style="--i:4"><h3>History</h3>
        ${touches.length ? `<div class="timeline">${touches.map(t => `
          <div class="tl"><div class="tl-head"><b>${esc(t.type)}</b><span>${fmt(t.date)} · ${ago(t.date)}</span>
            <button class="icon-btn danger del" data-act="del-touch" data-id="${t.id}" aria-label="Delete entry">${icon('trash')}</button></div>
            ${t.note ? `<p>${esc(t.note)}</p>` : ''}</div>`).join('')}</div>`
          : '<p style="margin:0;color:var(--muted);font-size:14px">No conversations logged yet.</p>'}
      </section>
    </div>`;
}

/* ============ Modal forms ============ */
let modalSubmit = null;
function openForm({ title, sub, fields, values = {}, submit, onSubmit }) {
  const m = $('#modal'), box = $('.modal', m);
  const f = fld => {
    const v = values[fld.name] ?? fld.value ?? '';
    const id = 'f-' + fld.name;
    let input;
    if (fld.type === 'select') input = `<select id="${id}" name="${fld.name}">${fld.options.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (fld.type === 'contact') input = `<select id="${id}" name="${fld.name}">${contactOptions(v, fld.none)}</select>`;
    else if (fld.type === 'course') input = `<select id="${id}" name="${fld.name}">${fld.none ? `<option value="">${fld.none}</option>` : ''}${state.courses.map(c => `<option value="${c.id}" ${c.id === v ? 'selected' : ''}>${esc(c.code)} · ${esc(c.name)}</option>`).join('')}</select>`;
    else if (fld.type === 'days') input = `<div class="day-picks" id="${id}">${WEEKDAYS.map(d => `<label class="day-pick"><input type="checkbox" name="${fld.name}" value="${d}" ${(v || []).includes(d) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div>`;
    else if (fld.type === 'weights') input = weightsInput(v || {});
    else if (fld.type === 'textarea') input = `<textarea id="${id}" name="${fld.name}" placeholder="${esc(fld.placeholder || '')}">${esc(v)}</textarea>`;
    else input = `<input id="${id}" name="${fld.name}" type="${fld.type || 'text'}" value="${esc(v)}" placeholder="${esc(fld.placeholder || '')}">`;
    return `<div class="field ${fld.full ? 'full' : ''}"><label ${fld.type === 'days' || fld.type === 'weights' ? '' : `for="${id}"`}>${fld.label}${fld.required ? '' : ' <span style="font-weight:500">(optional)</span>'}</label>${input}${fld.hint ? `<span class="hint">${fld.hint}</span>` : ''}<span class="field-error" hidden></span></div>`;
  };
  box.innerHTML = `<form id="modal-form" novalidate>
    <h2 id="modal-title">${title}</h2>${sub ? `<p class="modal-sub">${sub}</p>` : '<div style="height:16px"></div>'}
    <div class="form-grid">${fields.map(f).join('')}</div>
    <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary" type="submit">${submit}</button></div>
  </form>`;
  modalSubmit = () => {
    const data = {};
    let bad = null;
    fields.forEach(fl => {
      const el = $(`[name="${fl.name}"]`, box);
      if (fl.type === 'days') { data[fl.name] = $$(`[name="${fl.name}"]:checked`, box).map(x => x.value); return; }
      if (fl.type === 'weights') { data[fl.name] = readWeights(box); return; }
      data[fl.name] = el.value.trim();
      const err = el.parentElement.querySelector('.field-error');
      if (fl.required && !data[fl.name]) { err.textContent = `Add ${fl.label.toLowerCase()} to continue.`; err.hidden = false; bad = bad || el; }
      else err.hidden = true;
    });
    if (bad) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); bad.focus(); return; }
    onSubmit(data);
    closeModal();
  };
  m.hidden = false; m.classList.remove('closing');
  setTimeout(() => { const first = $('input, select, textarea', box); first && first.focus(); }, 60);
}
function closeModal() {
  const m = $('#modal');
  if (m.hidden) return;
  m.classList.add('closing');
  setTimeout(() => { m.hidden = true; m.classList.remove('closing'); $('.modal', m).classList.remove('brief'); }, 190);
}
function confirmModal({ title, body, yes, danger, onYes }) {
  const m = $('#modal'), box = $('.modal', m);
  box.innerHTML = `<h2 id="modal-title">${title}</h2><p class="modal-sub">${body}</p>
    <div class="modal-foot"><button class="btn ghost" data-act="close-modal">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="confirm-yes">${yes}</button></div>`;
  m.hidden = false; m.classList.remove('closing');
  $('#confirm-yes').onclick = () => { onYes(); closeModal(); };
  setTimeout(() => $('#confirm-yes').focus(), 60);
}

const contactFields = () => [
  { name: 'name', label: 'Name', required: true, placeholder: 'Ms. Rivera', full: true },
  { name: 'role', label: 'Role', type: 'select', options: Object.keys(ROLES), required: true, value: 'Teacher' },
  { name: 'org', label: 'Class, team or organization', placeholder: 'AP Chemistry · Room 112' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'name@school.edu' },
  { name: 'phone', label: 'Phone', type: 'tel', placeholder: '(555) 123-4567' },
  { name: 'tags', label: 'Tags', placeholder: 'Rec letter, Study group', hint: 'Separate tags with commas.', full: true },
  { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Office hours, what they teach, anything to remember', full: true }
];

function addContact() {
  openForm({
    title: 'Add a person', sub: 'Teachers, counselors, coaches, classmates, clubs or colleges.',
    fields: contactFields(), submit: 'Add person',
    onSubmit: d => {
      const c = { id: uid(), ...d, tags: splitTags(d.tags), created: iso(today()) };
      state.contacts.push(c); save();
      if (ui.view === 'people' || ui.view === 'dashboard') render();
      toast(`Added ${c.name}`);
      openContact(c.id);
    }
  });
}
function editContact(id) {
  const c = byId(id);
  openForm({
    title: `Edit ${esc(c.name)}`, fields: contactFields(), values: { ...c, tags: (c.tags || []).join(', ') }, submit: 'Save changes',
    onSubmit: d => { Object.assign(c, d, { tags: splitTags(d.tags) }); save(); render(); renderDrawer(); toast('Changes saved'); }
  });
}
const splitTags = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);

const taskFields = (contactId = '') => [
  { name: 'title', label: 'What to do', required: true, placeholder: 'Send Mr. Okafor my activities list', full: true },
  { name: 'contactId', label: 'With', type: 'contact', value: contactId },
  { name: 'due', label: 'Due', type: 'date', value: addDays(1) },
  { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Details, links, what to say or bring', full: true }
];
function addTask(contactId = '') {
  openForm({
    title: 'Add a follow-up', sub: 'Something you promised, or something you need to ask.',
    fields: taskFields(contactId),
    submit: 'Add follow-up',
    onSubmit: d => { state.tasks.push({ id: uid(), ...d, done: false }); save(); render(); if (ui.openContact) renderDrawer(); toast('Follow-up added'); }
  });
}
function editTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  openForm({
    title: 'Edit follow-up', fields: taskFields(), values: { notes: '', ...t }, submit: 'Save changes',
    onSubmit: d => { Object.assign(t, d); save(); render(); if (ui.openContact) renderDrawer(); toast('Follow-up saved'); }
  });
  const foot = $('#modal .modal-foot');
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'btn ghost'; del.style.marginRight = 'auto'; del.style.color = 'var(--danger)';
  del.innerHTML = icon('trash') + 'Delete';
  del.onclick = () => { withUndo(`Deleted “${t.title}”`, () => { state.tasks = state.tasks.filter(x => x.id !== id); }); closeModal(); };
  foot.prepend(del);
}
function addTouch(contactId = '') {
  if (!state.contacts.length) { addContact(); return; }
  openForm({
    title: 'Log a conversation', sub: 'Write down what you talked about while you still remember.',
    fields: [
      { name: 'contactId', label: 'Who', type: 'contact', value: contactId, required: true, none: 'Choose a person' },
      { name: 'type', label: 'How', type: 'select', options: TOUCH_TYPES, required: true },
      { name: 'date', label: 'When', type: 'date', value: iso(today()), required: true },
      { name: 'note', label: 'What you talked about', type: 'textarea', placeholder: 'She suggested I look at the summer program at…', full: true }
    ],
    submit: 'Save conversation',
    onSubmit: d => {
      state.touches.push({ id: uid(), ...d }); save(); render(); if (ui.openContact) renderDrawer();
      toast(`Logged with ${byId(d.contactId)?.name || 'contact'}`);
    }
  });
}
function dealFields() {
  return [
    { name: 'title', label: 'What you’re asking for', required: true, placeholder: 'Chemistry rec letter', full: true },
    { name: 'type', label: 'Type', type: 'select', options: REQ_TYPES, required: true },
    { name: 'stage', label: 'Stage', type: 'select', options: STAGES.map(s => s.name), required: true },
    { name: 'contactId', label: 'Who', type: 'contact', none: 'No one yet' },
    { name: 'due', label: 'Deadline', type: 'date' }
  ];
}
function addDeal(stage = 'Idea', contactId = '') {
  openForm({
    title: 'New request', sub: 'Rec letters, internships, club roles, college steps. Anything you’re working toward.',
    fields: dealFields(), values: { stage, contactId }, submit: 'Add request',
    onSubmit: d => { state.deals.push({ id: uid(), ...d }); save(); render(); if (ui.openContact) renderDrawer(); toast('Request added'); }
  });
}
function editDeal(id) {
  const d = state.deals.find(x => x.id === id);
  if (!d) return;
  openForm({
    title: 'Edit request', fields: [...dealFields()], values: d, submit: 'Save changes',
    onSubmit: v => {
      const was = d.stage; Object.assign(d, v); save(); render(); if (ui.openContact) renderDrawer();
      if (v.stage === 'Done' && was !== 'Done') celebrate($(`[data-deal="${d.id}"]`));
      toast('Request saved');
    }
  });
  // Add a delete button inside the form footer
  const foot = $('#modal .modal-foot');
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'btn ghost'; del.style.marginRight = 'auto'; del.style.color = 'var(--danger)';
  del.innerHTML = icon('trash') + 'Delete';
  del.onclick = () => { withUndo(`Deleted “${d.title}”`, () => { state.deals = state.deals.filter(x => x.id !== id); }); closeModal(); };
  foot.prepend(del);
}

/* ============ Actions ============ */
function withUndo(msg, mutate) {
  const snap = JSON.stringify(state);
  mutate(); save(); render(); if (ui.openContact) renderDrawer();
  toast(msg, { undo: () => { state = JSON.parse(snap); save(); render(); if (ui.openContact) renderDrawer(); toast('Restored'); } });
}

function toggleTask(id, btn) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  save();
  const row = btn.closest('.task');
  row.classList.toggle('done', t.done);
  if (t.done) celebrate(btn, 14);
  setTimeout(() => { render(); if (ui.openContact) renderDrawer(); }, t.done ? 650 : 0);
}

function moveDeal(id, stageName) {
  const d = state.deals.find(x => x.id === id);
  if (!d || d.stage === stageName) return;
  d.stage = stageName; save(); render();
  const el = $(`[data-deal="${id}"]`);
  if (el) { el.classList.add('moved'); if (stageName === 'Done') celebrate(el); }
  toast(stageName === 'Done' ? `Nice work! “${d.title}” is done` : `Moved to ${stageName}`);
}

function celebrate(el, n = 28) {
  if (reduceMotion || !el) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const colors = ['var(--primary)', 'var(--accent)', '#3B7DD8', '#D2558A', '#E07A2F'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = 'confetti';
    const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * (n > 20 ? 110 : 55);
    p.style.cssText = `left:${cx}px;top:${cy}px;background:${colors[i % colors.length]};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist + 40}px;--rot:${Math.random() * 720 - 360}deg;width:${5 + Math.random() * 5}px;height:${7 + Math.random() * 7}px`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 950);
  }
}

function toast(msg, { undo } = {}) {
  const wrap = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon('check')}<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`;
  wrap.appendChild(t);
  if (undo) t.querySelector('button').onclick = () => { undo(); dismiss(); };
  function dismiss() { t.classList.add('out'); setTimeout(() => t.remove(), 250); }
  setTimeout(dismiss, undo ? 5500 : 2600);
  while (wrap.children.length > 3) wrap.firstChild.remove();
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch { toast('Copy failed. Select the text instead.'); }
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `homeroom-backup-${iso(today())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup downloaded');
}
function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const s = JSON.parse(r.result);
      if (!s || !Array.isArray(s.contacts) || !Array.isArray(s.tasks)) throw new Error('bad');
      normalize(s);
      confirmModal({
        title: 'Restore this backup?', body: `It has ${s.courses.length} classes, ${s.assignments.length} assignments, ${s.contacts.length} people and ${s.deals.length} requests. It replaces what's in Homeroom now.`,
        yes: 'Restore', onYes: () => { state = s; save(); closeDrawer(); render(true); toast('Backup restored'); }
      });
    } catch { toast("That file isn't a Homeroom backup."); }
  };
  r.readAsText(file);
}

/* ============ Focus (pomodoro) ============ */
// Timer state lives outside the data file (it's per-window) and survives reloads via localStorage.
// Finished focus sessions are saved to state.focus so they show up everywhere.
const FOCUS_KEY = 'homeroom-focus';
const FOCUS_MODES = { focus: 'Focus', short: 'Short break', long: 'Long break' };
const focusPrefs = () => ({ focus: 25, short: 5, long: 15, every: 4, autoBreak: true, sound: true, ...(state.prefs.focus || {}) });
const modeSecs = m => Math.round(+focusPrefs()[m] * 60) || 60;
let fx = (() => {
  try { const s = JSON.parse(localStorage.getItem(FOCUS_KEY)); if (s && FOCUS_MODES[s.mode]) return s; } catch (e) { /* ignore */ }
  return null;
})() || { mode: 'focus', running: false, endAt: 0, left: 25 * 60, total: 25 * 60, round: 0, startedAt: null, courseId: '', workId: '' };
let fxTimer = null;
const fxSave = () => { try { localStorage.setItem(FOCUS_KEY, JSON.stringify(fx)); } catch (e) { /* ignore */ } };
const fxLeft = () => fx.running ? Math.max(0, Math.ceil((fx.endAt - Date.now()) / 1000)) : fx.left;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const fmtMin = m => { m = Math.round(m); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`; };
const fxColor = () => fx.mode === 'focus' ? (courseById(fx.courseId) ? courseColor(courseById(fx.courseId)) : 'var(--primary)') : 'var(--ok)';

function fxSetMode(mode, { keepRunning = false } = {}) {
  fx.mode = mode;
  fx.total = fx.left = modeSecs(mode);
  fx.running = false; fx.startedAt = null;
  if (keepRunning) fxStart(); else { fxSave(); fxPaint(); }
}
function fxStart() {
  if (fx.running) return;
  if (!fx.startedAt) fx.startedAt = new Date().toISOString();
  fx.running = true;
  fx.endAt = Date.now() + fx.left * 1000;
  fxSave(); fxLoop(); fxPaint();
  // Ask once so the end-of-session alert can show even when Homeroom is in the background.
  if (window.Notification && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
}
function fxPause() {
  if (!fx.running) return;
  fx.left = fxLeft(); fx.running = false;
  fxSave(); fxPaint();
}
function fxReset() {
  fx.running = false; fx.left = fx.total; fx.startedAt = null;
  fxSave(); fxPaint();
}
// Log a focus session. `secs` is how long you actually focused.
function fxLog(secs) {
  const minutes = Math.round(secs / 60);
  if (minutes < 1) return 0;
  state.focus.push({ id: uid(), date: iso(today()), at: fx.startedAt || new Date().toISOString(), minutes, courseId: fx.courseId || '', workId: fx.workId || '' });
  save();
  return minutes;
}
function fxSkip() {
  if (fx.mode === 'focus') {
    const done = fx.total - fxLeft();
    // Count it if you got at least 5 minutes in.
    const m = done >= 300 ? fxLog(done) : 0;
    if (m) toast(`Logged ${fmtMin(m)} of focus`);
    fx.round++;
  }
  fxSetMode(fx.mode === 'focus' ? (fx.round % focusPrefs().every === 0 ? 'long' : 'short') : 'focus');
  if (ui.view === 'focus') render();
}
function fxComplete() {
  const wasFocus = fx.mode === 'focus';
  if (wasFocus) {
    const m = fxLog(fx.total);
    fx.round++;
    fxNotify('Focus session done', `${fmtMin(m)} logged${courseById(fx.courseId) ? ` for ${courseById(fx.courseId).code}` : ''}. Time for a break.`);
  } else fxNotify('Break over', 'Ready for the next focus session?');
  fxChime(wasFocus);
  const next = wasFocus ? (fx.round % focusPrefs().every === 0 ? 'long' : 'short') : 'focus';
  fxSetMode(next, { keepRunning: wasFocus && focusPrefs().autoBreak });
  if (ui.view === 'focus') render();
}
function fxLoop() {
  clearInterval(fxTimer);
  if (!fx.running) return;
  fxTimer = setInterval(() => {
    if (!fx.running) { clearInterval(fxTimer); return; }
    if (fxLeft() <= 0) { clearInterval(fxTimer); fxComplete(); return; }
    fxPaint();
  }, 250);
}
// A soft two-note chime, made on the spot (no sound files, nothing downloaded).
function fxChime(up = true) {
  if (!focusPrefs().sound) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    (up ? [660, 880, 1320] : [880, 660]).forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1);
    });
    setTimeout(() => ac.close(), 2000);
  } catch (e) { /* no audio */ }
}
function fxNotify(title, body) {
  toast(`${title}. ${body}`);
  try { if (document.hidden && window.Notification && Notification.permission === 'granted') new Notification(title, { body, silent: true }); } catch (e) { /* ignore */ }
}

// Update just the moving parts: ring, time, buttons, sidebar badge and window title.
function fxPaint() {
  const left = fxLeft(), frac = fx.total ? left / fx.total : 0;
  const badge = $('#count-focus');
  if (badge) { badge.textContent = fx.running || left !== fx.total ? mmss(left) : ''; badge.classList.toggle('live', fx.running); }
  document.title = fx.running ? `${mmss(left)} · ${FOCUS_MODES[fx.mode]} · Homeroom` : 'Homeroom';
  const ring = $('#fx-ring');
  if (!ring) return;
  const C = +ring.dataset.c;
  ring.style.strokeDashoffset = C * (1 - frac);
  $('#fx-time').textContent = mmss(left);
  const wrap = $('.fx-timer');
  wrap.style.setProperty('--fc', fxColor());
  wrap.classList.toggle('running', fx.running);
  const go = $('#fx-go');
  go.innerHTML = fx.running ? `${icon('pause')}Pause` : `${icon('play')}${left !== fx.total ? 'Resume' : 'Start'}`;
  $$('.fx-modes button').forEach(b => b.classList.toggle('on', b.dataset.f === fx.mode));
}

function focusStats() {
  const s = state.focus, t = iso(today());
  const sum = list => list.reduce((n, x) => n + (+x.minutes || 0), 0);
  const todayList = s.filter(x => x.date === t);
  const mon = mondayOf(t);
  const week = s.filter(x => x.date >= mon && x.date <= t);
  const days = new Set(s.map(x => x.date));
  let streak = 0;
  for (let d = days.has(t) ? t : shift(t, -1); days.has(d); d = shift(d, -1)) streak++;
  const byClass = new Map();
  week.forEach(x => byClass.set(x.courseId, (byClass.get(x.courseId) || 0) + (+x.minutes || 0)));
  const last14 = [...Array(14)].map((_, i) => { const d = shift(t, i - 13); return { d, m: sum(s.filter(x => x.date === d)) }; });
  return { today: sum(todayList), todayCount: todayList.length, week: sum(week), streak, byClass: [...byClass.entries()].sort((a, b) => b[1] - a[1]), last14 };
}

function renderFocus() {
  const p = focusPrefs(), st = focusStats();
  const R = 118, C = 2 * Math.PI * R;
  const c = courseById(fx.courseId);
  const work = c ? state.assignments.filter(a => a.courseId === c.id && !a.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')) : [];
  if (fx.workId && !work.some(a => a.id === fx.workId)) fx.workId = '';
  const maxDay = Math.max(30, ...st.last14.map(x => x.m));
  const maxClass = Math.max(1, ...st.byClass.map(x => x[1]));
  const recent = [...state.focus].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const dots = [...Array(p.every)].map((_, i) => `<i class="${i < fx.round % p.every ? 'on' : ''}"></i>`).join('');
  return `<div class="fx">
    <section class="panel fx-main" style="--i:0">
      <div class="seg fx-modes" role="group" aria-label="Timer mode">
        ${Object.entries(FOCUS_MODES).map(([k, l]) => `<button data-act="fx-mode" data-f="${k}" class="${fx.mode === k ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="fx-timer" style="--fc:${fxColor()}">
        <svg viewBox="0 0 260 260" aria-hidden="true">
          <circle cx="130" cy="130" r="${R}" class="fx-track"/>
          <circle cx="130" cy="130" r="${R}" class="fx-prog" id="fx-ring" data-c="${C}" stroke-dasharray="${C}" stroke-dashoffset="0"/>
        </svg>
        <div class="fx-center">
          <span class="fx-mode-label">${FOCUS_MODES[fx.mode]}</span>
          <b id="fx-time" role="timer" aria-live="off">${mmss(fxLeft())}</b>
          <span class="fx-dots" title="Round ${fx.round % p.every + 1} of ${p.every} before a long break">${dots}</span>
        </div>
      </div>
      <div class="fx-controls">
        <button class="icon-btn fx-side" data-act="fx-reset" aria-label="Reset timer" title="Reset">${icon('reset')}</button>
        <button class="btn primary fx-go" id="fx-go" data-act="fx-toggle"></button>
        <button class="icon-btn fx-side" data-act="fx-skip" aria-label="Skip to next" title="${fx.mode === 'focus' ? 'Finish early (logs it if 5+ minutes)' : 'Skip break'}">${icon('skip')}</button>
      </div>
      <div class="fx-on">
        <label class="field"><span>Working on</span>
          <select id="fx-course"><option value="">No class in particular</option>${state.courses.map(k => `<option value="${k.id}" ${k.id === fx.courseId ? 'selected' : ''}>${esc(k.code)} · ${esc(k.name)}</option>`).join('')}</select>
        </label>
        <label class="field"><span>Assignment</span>
          <select id="fx-work" ${c ? '' : 'disabled'}><option value="">${c ? 'Anything for this class' : 'Pick a class first'}</option>${work.map(a => `<option value="${a.id}" ${a.id === fx.workId ? 'selected' : ''}>${esc(a.title)}${a.due ? ` · ${esc(dueLabel(a.due).text)}` : ''}</option>`).join('')}</select>
        </label>
      </div>
      <details class="fx-settings">
        <summary>Timer settings</summary>
        <div class="fx-set-grid">
          ${[['focus', 'Focus'], ['short', 'Short break'], ['long', 'Long break']].map(([k, l]) => `<label class="field"><span>${l} (min)</span><input type="number" min="1" max="180" data-fx-set="${k}" value="${p[k]}"></label>`).join('')}
          <label class="field"><span>Long break every</span><input type="number" min="2" max="8" data-fx-set="every" value="${p.every}"></label>
        </div>
        <div class="fx-presets"><span>Quick:</span>${[[25, 5, 15], [50, 10, 20], [90, 15, 30]].map(([f, s, l]) => `<button class="chip ${p.focus === f && p.short === s ? 'on' : ''}" data-act="fx-preset" data-f="${f}" data-s="${s}" data-l="${l}">${f}/${s}</button>`).join('')}</div>
        <label class="fx-check"><input type="checkbox" data-fx-set="autoBreak" ${p.autoBreak ? 'checked' : ''}> Start breaks automatically</label>
        <label class="fx-check"><input type="checkbox" data-fx-set="sound" ${p.sound ? 'checked' : ''}> Play a chime when time's up</label>
      </details>
    </section>

    <div class="fx-side-col">
      <div class="fx-stats" style="--i:1">
        <div class="stat-mini"><span class="label">Today</span><b>${fmtMin(st.today)}</b><small>${st.todayCount} session${st.todayCount === 1 ? '' : 's'}</small></div>
        <div class="stat-mini"><span class="label">This week</span><b>${fmtMin(st.week)}</b><small>Since Monday</small></div>
        <div class="stat-mini"><span class="label">Streak</span><b>${st.streak} day${st.streak === 1 ? '' : 's'}</b><small>${st.streak ? 'Keep it going' : 'Start one today'}</small></div>
      </div>
      <section class="panel" style="--i:2">
        <div class="panel-head"><h2>Last 14 days</h2><span class="sub">Minutes focused</span></div>
        <div class="fx-days">${st.last14.map(x => `<div class="fx-day ${x.d === iso(today()) ? 'today' : ''}" title="${fmt(x.d)}: ${fmtMin(x.m)}"><i style="height:${Math.max(x.m ? 6 : 2, x.m / maxDay * 100)}%"></i><span>${parse(x.d).toLocaleDateString(undefined, { weekday: 'narrow' })}</span></div>`).join('')}</div>
      </section>
      <section class="panel" style="--i:3">
        <div class="panel-head"><h2>This week by class</h2></div>
        ${st.byClass.length ? `<div class="stage-bars">${st.byClass.map(([id, m]) => { const k = courseById(id); return `
          <div class="stage-bar" style="--k:${k ? courseColor(k) : 'var(--muted)'}">
            <div class="row"><span>${k ? esc(k.code) : 'No class'}</span><b>${fmtMin(m)}</b></div>
            <div class="track"><div data-w="${Math.round(m / maxClass * 100)}"></div></div>
          </div>`; }).join('')}</div>` : '<p class="muted-p">Finish a focus session and it shows up here.</p>'}
      </section>
      <section class="panel" style="--i:4">
        <div class="panel-head"><h2>Recent sessions</h2></div>
        ${recent.length ? `<div class="fx-log">${recent.map(x => { const k = courseById(x.courseId), a = state.assignments.find(w => w.id === x.workId); return `
          <div class="fx-entry" style="--c:${k ? courseColor(k) : 'var(--muted)'}"><i></i>
            <span><b>${a ? esc(a.title) : k ? esc(k.name) : 'Focus'}</b><small>${k ? esc(k.code) + ' · ' : ''}${ago(x.date)} · ${new Date(x.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</small></span>
            <em>${fmtMin(x.minutes)}</em>
            <button class="icon-btn danger del" data-act="fx-del" data-id="${x.id}" aria-label="Delete session">${icon('x')}</button>
          </div>`; }).join('')}</div>` : emptyState('clock', 'No sessions yet', 'Pick what you are working on and press Start.')}
      </section>
    </div>
  </div>`;
}

/* ============ Morning brief ============ */
// Shows once per day, the first time Homeroom is opened (or come back to) that day.
// A "day" starts at 4am so a late night still counts as the day before. Never shows grades.
const BRIEF_KEY = 'homeroom-brief';
const briefDay = () => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return iso(d); };

// The one thing to start with: weight × urgency, overdue first.
function briefPick() {
  const score = a => {
    const d = diff(a.due), w = +a.weight > 0 ? +a.weight : 1;
    return d < 0 ? 1000 + w : w / (d + 1);
  };
  return openWork().filter(a => a.due && diff(a.due) <= 7).sort((a, b) => score(b) - score(a))[0] || null;
}

function renderBrief() {
  const now = new Date(), t = iso(today());
  const hr = now.getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const sched = scheduleFor(t);
  const nowHM = `${String(hr).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const work = openWork();
  const late = work.filter(a => a.due && diff(a.due) < 0);
  const dueToday = work.filter(a => a.due && diff(a.due) === 0);
  const dueTmrw = work.filter(a => a.due && diff(a.due) === 1);
  const soon = [...late, ...dueToday, ...dueTmrw];
  const radar = work.filter(a => a.due && diff(a.due) >= 2 && diff(a.due) <= 14 && /Exam|Project|Paper/.test(a.type))
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
  const tasksToday = state.tasks.filter(x => !x.done && x.due && diff(x.due) <= 0);
  const pick = briefPick();
  const yest = shift(t, -1);
  const yMin = state.focus.filter(x => x.date === yest).reduce((n, x) => n + (+x.minutes || 0), 0);
  const st = focusStats();
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;

  const bits = [];
  bits.push(sched.length ? `${pl(sched.filter(x => x.kind === 'class').length, 'class')}${sched.some(x => x.kind === 'event') ? ` and ${pl(sched.filter(x => x.kind === 'event').length, 'event')}` : ''} today` : 'No classes today');
  if (dueToday.length) bits.push(`${dueToday.length} due today`);
  if (late.length) bits.push(`${late.length} overdue`);
  if (radar[0]) bits.push(`${radar[0].title} in ${diff(radar[0].due)} days`);

  const item = (a, i) => {
    const c = courseById(a.courseId), d = diff(a.due);
    const when = d < 0 ? `Overdue · ${fmt(a.due)}` : d === 0 ? 'Today' : 'Tomorrow';
    return `<button class="brief-item ${d < 0 ? 'late' : ''}" data-act="brief-open" data-id="${a.id}" style="--c:${courseColor(c)};--i:${i}">
      <i></i><span><b>${esc(a.title)}</b><small>${esc(c?.code || a.type)}${+a.weight ? ` · ${+a.weight}%` : ''}</small></span><em>${when}</em></button>`;
  };

  return `<div class="brief-head">
      <p class="eyebrow">${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <h2>${greet}</h2>
      <p class="lede">${esc(bits.join(' · '))}.</p>
      <button class="icon-btn brief-x" data-act="close-modal" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="brief-body">
      ${pick ? (() => { const c = courseById(pick.courseId), d = diff(pick.due); return `
      <section class="brief-sec brief-pick" style="--i:0;--c:${courseColor(c)}">
        <h3>Start here</h3>
        <div class="bp-row">
          <div class="bp-text"><b>${esc(pick.title)}</b>
            <small>${esc(c?.code || '')}${+pick.weight ? ` · worth ${+pick.weight}%` : ''} · ${d < 0 ? 'overdue' : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : `due ${dueLabel(pick.due).text}`}</small></div>
          <button class="btn primary sm" data-act="brief-focus" data-id="${pick.id}">${icon('play')}Focus on this</button>
        </div>
      </section>`; })() : ''}

      <section class="brief-sec" style="--i:1">
        <h3>Today</h3>
        ${sched.length ? `<div class="today-classes">${sched.map(x => {
          const st2 = x.end && nowHM > x.end ? 'past' : x.start && nowHM >= x.start ? 'now' : '';
          return `<div class="tc ${st2}" style="--c:${x.color}">
            <span class="tc-time">${fmtTime(x.start) || 'All day'}<small>${fmtTime(x.end)}</small></span>
            <span class="tc-body"><b>${esc(x.title)}</b><small>${esc(x.sub)}${st2 === 'now' ? ' · <em>Now</em>' : ''}</small></span></div>`; }).join('')}</div>`
          : '<p class="muted-p">Nothing scheduled. A good day to get ahead.</p>'}
      </section>

      <section class="brief-sec" style="--i:2">
        <h3>Due soon</h3>
        ${soon.length ? `<div class="brief-list">${soon.slice(0, 6).map(item).join('')}</div>${soon.length > 6 ? `<p class="muted-p">+${soon.length - 6} more</p>` : ''}`
          : '<p class="muted-p">Nothing due today or tomorrow.</p>'}
        ${tasksToday.length ? `<p class="brief-note">${icon('check-list')}${pl(tasksToday.length, 'follow-up')} due: ${esc(tasksToday.slice(0, 2).map(x => x.title).join('; '))}${tasksToday.length > 2 ? '…' : ''}</p>` : ''}
      </section>

      ${radar.length ? `<section class="brief-sec brief-wide" style="--i:3">
        <h3>On the radar</h3>
        <div class="brief-radar">${radar.map(a => { const c = courseById(a.courseId); return `
          <button class="br-card" data-act="brief-open" data-id="${a.id}" style="--c:${courseColor(c)}"><b>${diff(a.due)}</b><span>days</span><small>${esc(a.title)}</small><em>${esc(c?.code || '')}</em></button>`; }).join('')}</div>
      </section>` : ''}

      <section class="brief-sec brief-focus" style="--i:4">
        <div><span class="label">Focused yesterday</span><b>${yMin ? fmtMin(yMin) : '–'}</b></div>
        <div><span class="label">Streak</span><b>${st.streak ? `${st.streak} day${st.streak === 1 ? '' : 's'}` : '–'}</b></div>
        <div><span class="label">This week</span><b>${st.week ? fmtMin(st.week) : '–'}</b></div>
      </section>
    </div>
    <div class="brief-foot">
      <label class="fx-check"><input type="checkbox" id="brief-auto" ${state.prefs.brief === false ? '' : 'checked'}> Show this every morning</label>
      <button class="btn primary" data-act="close-modal">Start my day</button>
    </div>`;
}

function showBrief() {
  const m = $('#modal'), box = $('.modal', m);
  box.classList.add('brief');
  box.innerHTML = renderBrief();
  m.hidden = false; m.classList.remove('closing');
  setTimeout(() => { const b = $('.brief-foot .btn', box); b && b.focus({ preventScroll: true }); }, 80);
}
function maybeBrief() {
  if (state.prefs.brief === false || !$('#modal').hidden) return;
  const day = briefDay();
  try {
    if (localStorage.getItem(BRIEF_KEY) === day) return;
    localStorage.setItem(BRIEF_KEY, day);
  } catch (e) { return; } // can't remember it: don't nag on every load
  showBrief();
}


/* ============ Settings ============ */
function renderSettings() {
  const t = document.documentElement.getAttribute('data-theme') || 'auto';
  const id = state.prefs?.scheme || 'chalkboard', cur = state.prefs?.customColor || '#13735F';
  const sw = (key, on, label, sub) => `<label class="set-row">
      <span class="set-text"><b>${label}</b><small>${sub}</small></span>
      <input type="checkbox" class="switch" data-set="${key}" ${on ? 'checked' : ''}></label>`;
  return `<div class="settings">
    <section class="panel" style="--i:0">
      <div class="panel-head"><h2>Appearance</h2></div>
      <div class="set-row">
        <span class="set-text"><b>Mode</b><small>Light, dark, or follow your Mac.</small></span>
        <div class="seg" id="appearance-seg" role="group" aria-label="Appearance">
          ${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match my Mac']].map(([v, l]) => `<button type="button" class="${t === v ? 'on' : ''}" data-act="set-appearance" data-id="${v}">${l}</button>`).join('')}
        </div>
      </div>
      <h3 class="colors-h">Color scheme</h3>
      <div class="scheme-grid">
        ${Object.entries(SCHEMES).map(([k, sc]) => `<button type="button" class="scheme ${id === k ? 'on' : ''}" data-act="pick-scheme" data-id="${k}" style="--sp:${sc.p};--sa:${sc.a};--spd:${sc.pd};--sad:${sc.ad}">
          <span class="scheme-swatch"><i></i><b></b></span><span class="scheme-name">${sc.name}</span></button>`).join('')}
        <label class="scheme ${id === 'custom' ? 'on' : ''}" data-id="custom" style="--sp:${cur};--sa:#EFA22A">
          <span class="scheme-swatch"><i></i><b></b><input type="color" id="custom-color" value="${cur}" aria-label="Pick your own color"></span><span class="scheme-name">Your color</span></label>
      </div>
    </section>

    <section class="panel" style="--i:1">
      <div class="panel-head"><h2>General</h2></div>
      ${sw('hideGrades', !!state.prefs?.hideGrades, 'Hide grades', 'Blur scores and letter grades everywhere, for when someone is looking over your shoulder.')}
      ${sw('brief', state.prefs?.brief !== false, 'Morning brief', 'Show today’s plan the first time you open Homeroom each day.')}
      <div class="set-row">
        <span class="set-text"><b>Focus timer</b><small>Session lengths, breaks and sounds live on the Focus page.</small></span>
        <button class="btn sm" data-go="focus">${icon('clock')}Open Focus</button>
      </div>
    </section>

    <section class="panel" style="--i:2">
      <div class="panel-head"><h2>Your data</h2></div>
      <p class="set-note">${SERVER ? 'Homeroom saves to the data folder inside your Homeroom folder on this Mac and keeps a copy of each day in data/backups.' : (MAC_APP ? 'Saved on this Mac, inside the Homeroom app. Back up to keep a copy somewhere else.' : 'Saved in this browser only. Back up to keep a copy.')}</p>
      <div class="set-row">
        <span class="set-text"><b>Back up</b><small>Download everything as one file.</small></span>
        <button class="btn sm" data-act="export">${icon('download')}Back up data</button>
      </div>
      <div class="set-row">
        <span class="set-text"><b>Restore</b><small>Replace what’s here with a backup file.</small></span>
        <button class="btn sm" data-act="import">${icon('upload')}Restore backup</button>
      </div>
      <div class="set-row">
        <span class="set-text"><b>Reset</b><small>Start over empty, or with examples.</small></span>
        <button class="btn sm danger-btn" data-act="reset">${icon('reset')}Reset data</button>
      </div>
    </section>
  </div>`;
}

/* ============ Events ============ */
document.addEventListener('pointerover', e => heatTip(e.target.closest?.('.hm-cell[data-date]')));
document.addEventListener('focusin', e => heatTip(e.target.closest?.('.hm-cell[data-date]')));
addEventListener('scroll', () => heatTip(null), true);
document.addEventListener('click', e => {
  const goEl = e.target.closest('[data-go]');
  if (goEl) { closeDrawer(); go(goEl.dataset.go); return; }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const { act, id } = el.dataset;
  // Nested buttons inside a clickable card should win.
  if (el !== e.target.closest('button, [data-act]')) return;
  switch (act) {
    case 'open-contact': openContact(id); break;
    case 'close-drawer': closeDrawer(); break;
    case 'close-modal': closeModal(); break;
    case 'quick-add':
      if (ui.view === 'calendar') addEvent(ui.calSel);
      else if (ui.view === 'tasks') addTask(); else if (ui.view === 'classes') addCourse();
      else if (ui.view === 'people') addContact(); else addWork(ui.view === 'course' ? ui.courseId : ui.view === 'focus' ? fx.courseId : ''); break;
    case 'open-course': openCourse(id); break;
    case 'toggle-grades': toggleGrades(); break;
    case 'open-path': openPath(el.dataset.path); break;
    case 'reveal-path': openPath(el.dataset.path, true); break;
    case 'link-folder': linkPath('folder', id); break;
    case 'link-file': linkPath('file', id); break;
    case 'unlink-file': withUndo('Link removed. The file is still on your computer.', () => { state.files = state.files.filter(f => f.id !== id); }); break;
    case 'browse': browse(id); break;
    case 'browse-to': browse(id, el.dataset.path); break;
    case 'refresh-list': listings.delete(el.dataset.path); browse(id, el.dataset.path); break;
    case 'cal-mode': ui.calMode = el.dataset.f; render(); break;
    case 'cal-today': ui.calSel = iso(today()); render(); break;
    case 'cal-prev': case 'cal-next': {
      const dir = act === 'cal-next' ? 1 : -1;
      if (ui.calMode === 'week') ui.calSel = shift(ui.calSel, 7 * dir);
      else { const d = parse(ui.calSel); d.setDate(1); d.setMonth(d.getMonth() + dir); ui.calSel = iso(d); }
      render(); break;
    }
    case 'cal-day': ui.calSel = el.dataset.date; render(); break;
    case 'whatif-reset': ui.whatIf = null; render(); break;
    case 'heat-day': case 'heat-week': heatTip(null); ui.calSel = el.dataset.date; ui.calMode = 'week'; go('calendar'); break;
    case 'cal-slot': {
      const r = el.getBoundingClientRect();
      const mins = Math.floor(((e.clientY - r.top) / 46) * 2) * 30 + 7 * 60;
      const hh = String(Math.floor(mins / 60)).padStart(2, '0'), mm = String(mins % 60).padStart(2, '0');
      ui.calSel = el.dataset.date;
      addEvent(el.dataset.date);
      const st = $('#f-start'), en = $('#f-end');
      if (st) st.value = `${hh}:${mm}`;
      if (en) en.value = `${String(Math.min(23, Math.floor(mins / 60) + 1)).padStart(2, '0')}:${mm}`;
      break;
    }
    case 'add-event': addEvent(el.dataset.date); break;
    case 'edit-event': editEvent(id); break;
    case 'add-course': addCourse(); break;
    case 'edit-course': editCourse(id); break;
    case 'fx-mode': if (fx.mode !== el.dataset.f) { fxSetMode(el.dataset.f); render(); } break;
    case 'fx-toggle': fx.running ? fxPause() : fxStart(); break;
    case 'fx-reset': fxReset(); break;
    case 'fx-skip': fxSkip(); break;
    case 'fx-preset': {
      state.prefs.focus = { ...focusPrefs(), focus: +el.dataset.f, short: +el.dataset.s, long: +el.dataset.l };
      save();
      if (!fx.running) fxSetMode(fx.mode);
      render(); break;
    }
    case 'fx-del': withUndo('Session deleted', () => { state.focus = state.focus.filter(x => x.id !== id); }); break;
    case 'show-brief': showBrief(); break;
    case 'work-pos': setWorkPos(+el.dataset.v); break;
    case 'brief-open': {
      const a = state.assignments.find(x => x.id === id);
      closeModal();
      if (a) setTimeout(() => editWork(a.id), 200);
      break;
    }
    case 'brief-focus': {
      const a = state.assignments.find(x => x.id === id);
      closeModal();
      if (!a) break;
      fx.courseId = a.courseId; fx.workId = a.id;
      if (fx.mode !== 'focus') fxSetMode('focus');
      fxSave(); go('focus'); fxStart();
      break;
    }
    case 'course-cover': chooseCover(id); break;
    case 'set-cover': { const c = courseById(id); c.cover = el.dataset.cover; save(); render(); chooseCover(id); break; }
    case 'cover-photo': coverPhoto(id); break;
    case 'toggle-submitted': ui.showSubmitted = !ui.showSubmitted; render(); break;
    case 'del-course': {
      const c = courseById(id);
      confirmModal({ title: `Delete ${esc(c.code || c.name)}?`, body: `This removes the class and its ${state.assignments.filter(a => a.courseId === c.id).length} assignments. Linked files stay on your Mac. You can undo right after.`, yes: 'Delete class', danger: true,
        onYes: () => { go('classes'); withUndo(`Deleted ${c.code || c.name}`, () => {
          state.courses = state.courses.filter(x => x.id !== c.id);
          state.assignments = state.assignments.filter(x => x.courseId !== c.id);
          state.files = state.files.filter(x => x.courseId !== c.id);
          state.events.forEach(x => { if (x.courseId === c.id) x.courseId = ''; });
        }); } });
      break;
    }
    case 'del-course-yes': {
      const c = courseById(ui.courseId);
      closeDrawer();
      withUndo(`Deleted ${c.code || c.name}`, () => {
        state.courses = state.courses.filter(x => x.id !== c.id);
        state.assignments = state.assignments.filter(x => x.courseId !== c.id);
        state.files = state.files.filter(x => x.courseId !== c.id);
        state.events.forEach(x => { if (x.courseId === c.id) x.courseId = ''; });
      });
      break;
    }
    case 'add-work': addWork(id || (ui.view === 'course' ? ui.courseId : '')); break;
    case 'edit-work': editWork(id); break;
    case 'toggle-work': toggleWork(id, el); break;
    case 'del-work': withUndo('Assignment deleted', () => { state.assignments = state.assignments.filter(a => a.id !== id); }); break;
    case 'work-course': ui.workCourse = id; render(); break;
    case 'work-filter': ui.workFilter = el.dataset.f; render(); break;
    case 'add-contact': addContact(); break;
    case 'edit-contact': editContact(id); break;
    case 'del-contact': ui.confirmDelete = true; renderDrawer(); break;
    case 'del-contact-no': ui.confirmDelete = false; renderDrawer(); break;
    case 'del-contact-yes': {
      const c = byId(ui.openContact);
      const cid = c.id;
      closeDrawer();
      withUndo(`Deleted ${c.name}`, () => {
        state.contacts = state.contacts.filter(x => x.id !== cid);
        state.touches = state.touches.filter(x => x.contactId !== cid);
        state.tasks = state.tasks.filter(x => x.contactId !== cid);
        state.deals.forEach(d => { if (d.contactId === cid) d.contactId = ''; });
        state.courses.forEach(k => { if (k.professorId === cid) k.professorId = ''; if (k.taId === cid) k.taId = ''; });
      });
      break;
    }
    case 'add-task': addTask(id || ui.openContact || ''); break;
    case 'edit-task': editTask(id); break;
    case 'toggle-task': toggleTask(id, el); break;
    case 'del-task': withUndo('Follow-up deleted', () => { state.tasks = state.tasks.filter(t => t.id !== id); }); break;
    case 'add-touch': addTouch(id || ui.openContact || ''); break;
    case 'del-touch': withUndo('Entry deleted', () => { state.touches = state.touches.filter(t => t.id !== id); }); break;
    case 'add-deal': closeDrawer(); addDeal(el.dataset.stage || 'Idea', id || ''); break;
    case 'edit-deal': editDeal(id); break;
    case 'move-deal': {
      const d = state.deals.find(x => x.id === id);
      const i = STAGES.findIndex(s => s.name === d.stage) + +el.dataset.dir;
      if (STAGES[i]) moveDeal(id, STAGES[i].name);
      break;
    }
    case 'role-filter': ui.roleFilter = el.dataset.role; render(); break;
    case 'clear-filters': ui.roleFilter = 'All'; ui.query = ''; $('#search').value = ''; render(true); break;
    case 'toggle-done': ui.taskShowDone = !ui.taskShowDone; render(); break;
    case 'copy': copy(el.dataset.val); break;
    case 'toggle-theme': toggleTheme(); break;
    case 'open-colors': openColors(); break;
    case 'pick-scheme': setScheme(id); break;
    case 'set-appearance': setAppearance(id); break;
    case 'export': exportData(); break;
    case 'import': $('#import-file').click(); break;
    case 'clear-sample':
      confirmModal({ title: 'Clear the examples?', body: 'This removes the example people, follow-ups and requests so you can start with your own.', yes: 'Clear examples', danger: true,
        onYes: () => { state = blankData(); save(); render(true); toast('Ready for your own people'); } });
      break;
    case 'reset':
      confirmModal({ title: 'Reset Homeroom?', body: 'Choose what to start over with. This replaces everything saved in Homeroom. Back up first if you want a copy.', yes: 'Start empty', danger: true,
        onYes: () => { state = blankData(); save(); closeDrawer(); go('dashboard'); toast('Homeroom is empty'); } });
      {
        const foot = $('#modal .modal-foot');
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Load examples';
        b.onclick = () => { state = sampleData(); save(); closeModal(); closeDrawer(); go('dashboard'); toast('Examples loaded'); };
        foot.insertBefore(b, foot.lastElementChild);
      }
      break;
  }
});

$('#drawer-scrim').addEventListener('click', closeDrawer);
$('#import-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) importData(f); e.target.value = ''; });

document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'modal-form' && modalSubmit) modalSubmit();
  if (e.target.id === 'quick-task') {
    const title = $('#qt-title').value.trim();
    if (!title) { $('#qt-title').focus(); e.target.classList.remove('shake'); void e.target.offsetWidth; e.target.classList.add('shake'); return; }
    state.tasks.push({ id: uid(), title, due: $('#qt-due').value, contactId: $('#qt-contact').value, notes: '', done: false });
    save(); render(); toast('Follow-up added');
    $('#qt-title').focus();
  }
  if (e.target.id === 'quick-work') {
    const title = $('#qw-title').value.trim();
    if (!state.courses.length) { addCourse(); return; }
    if (!title) { $('#qw-title').focus(); e.target.classList.remove('shake'); void e.target.offsetWidth; e.target.classList.add('shake'); return; }
    state.assignments.push({ id: uid(), title, courseId: $('#qw-course').value, type: $('#qw-type').value, due: $('#qw-due').value, weight: '', score: '', done: false, notes: '' });
    save(); render(); toast('Assignment added');
    $('#qw-title').focus();
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'people-sort') { ui.sort = e.target.value; render(); }
  if (e.target.dataset?.set === 'hideGrades') { if (!!state.prefs.hideGrades !== e.target.checked) toggleGrades(); }
  if (e.target.dataset?.set === 'brief') { state.prefs.brief = e.target.checked; save(); toast(e.target.checked ? 'The brief will show each morning' : "The brief won't open by itself. It's on the Dashboard anytime."); }
  if (e.target.id === 'custom-color' && ui.view === 'settings') setScheme('custom', e.target.value);
  if (e.target.id === 'work-pos') setWorkPos(+e.target.value);
  if (e.target.id === 'fx-course') { fx.courseId = e.target.value; fx.workId = ''; fxSave(); render(); }
  if (e.target.id === 'fx-work') { fx.workId = e.target.value; fxSave(); }
  if (e.target.id === 'brief-auto') { state.prefs.brief = e.target.checked; save(); toast(e.target.checked ? 'The brief will show each morning' : "The brief won't open by itself. It's on the Dashboard anytime."); }
  const k = e.target.dataset?.fxSet;
  if (k) {
    const p = focusPrefs();
    if (e.target.type === 'checkbox') p[k] = e.target.checked;
    else { const lim = k === 'every' ? [2, 8] : [1, 180]; p[k] = Math.min(lim[1], Math.max(lim[0], Math.round(+e.target.value) || p[k])); }
    state.prefs.focus = p; save();
    // Apply a new length right away unless a session is under way.
    if (!fx.running && fx.left === fx.total) fxSetMode(fx.mode);
    render();
  }
});

let notesTimer;
document.addEventListener('input', e => {
  if (e.target.id === 'custom-color' && ui.view === 'settings') {
    const v = e.target.value; e.target.closest('.scheme').style.setProperty('--sp', v);
    state.prefs.customColor = v; if (state.prefs.scheme === 'custom') applyScheme(); return;
  }
  if (e.target.id === 'work-pos') { setWorkPos(+e.target.value, { persist: false }); return; }
  const wiKey = e.target.dataset?.wi;
  if (wiKey && ui.whatIf) {
    const v = Math.round(+e.target.value);
    if (wiKey === 'rest') ui.whatIf.rest = v; else ui.whatIf.items[wiKey] = v;
    whatIfPaint();
    return;
  }
  if (e.target.id === 'search') {
    ui.query = e.target.value;
    if (ui.view !== 'people') { closeDrawer(); go('people'); } else render();
    const s = $('#search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length);
  }
  if (e.target.id === 'contact-notes' || e.target.id === 'course-notes') {
    const c = e.target.id === 'course-notes' ? courseById(e.target.dataset.id) : byId(e.target.dataset.id);
    if (!c) return;
    c.notes = e.target.value;
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => { save(); const s = $('#notes-saved'); if (s) { s.classList.add('show'); setTimeout(() => s.classList.remove('show'), 1400); } }, 500);
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('#modal').hidden) closeModal();
    else if (ui.openContact) closeDrawer();
    else if (document.activeElement === $('#search') && ui.query) { $('#search').value = ''; ui.query = ''; render(); }
    return;
  }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if (e.key === '/' && !typing) { e.preventDefault(); $('#search').focus(); }
  if ((e.key === 'Enter' || e.key === ' ') && !typing) {
    const el = document.activeElement;
    if (el && el.getAttribute('role') === 'button') { e.preventDefault(); el.click(); }
    else if (el && el.classList.contains('deal') && e.key === 'Enter') { e.preventDefault(); editDeal(el.dataset.id); }
  }
});

/* Drag & drop on the board */
let dragId = null;
document.addEventListener('dragstart', e => {
  const card = e.target.closest?.('.deal');
  if (!card) return;
  dragId = card.dataset.deal;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragId);
  requestAnimationFrame(() => card.classList.add('dragging'));
});
document.addEventListener('dragend', () => { $$('.deal.dragging').forEach(c => c.classList.remove('dragging')); $$('.col-body.over').forEach(c => c.classList.remove('over')); dragId = null; });
document.addEventListener('dragover', e => {
  const zone = e.target.closest?.('.col');
  if (!zone || !dragId) return;
  e.preventDefault();
  const body = $('.col-body', zone);
  $$('.col-body.over').forEach(c => c !== body && c.classList.remove('over'));
  body.classList.add('over');
});
document.addEventListener('drop', e => {
  const zone = e.target.closest?.('.col');
  if (!zone || !dragId) return;
  e.preventDefault();
  moveDeal(dragId, zone.dataset.stage);
});


/* ---------- Color schemes ---------- */
// p/pd = primary in light/dark, a/ad = accent in light/dark, h = hue of the neutrals, k = how tinted they are.
const SCHEMES = {
  chalkboard: { name: 'Chalkboard', p: '#13735F', pd: '#3CC3A2', a: '#EFA22A', ad: '#F5B445' },
  ocean:    { name: 'Ocean',    p: '#1F64C2', pd: '#62A6F7', a: '#E8714C', ad: '#FF9A78', h: 214, k: 1 },
  grape:    { name: 'Grape',    p: '#6B4ACF', pd: '#A88EFF', a: '#E0588F', ad: '#F48BB8', h: 258, k: 1 },
  rose:     { name: 'Rose',     p: '#BF3B69', pd: '#F27DA6', a: '#E39A2E', ad: '#F5B958', h: 340, k: .9 },
  sunset:   { name: 'Sunset',   p: '#C24E1C', pd: '#FF8C59', a: '#24918F', ad: '#4CC9C4', h: 22, k: .9 },
  midnight: { name: 'Midnight', p: '#2E3F9E', pd: '#8C9EFF', a: '#E2A72E', ad: '#F2C14E', h: 232, k: 1 },
  slate:    { name: 'Slate',    p: '#3A4B63', pd: '#AFC2DB', a: '#2F74E0', ad: '#6EA8FF', h: 215, k: .5 },
  mono:     { name: 'Mono',     p: '#262626', pd: '#EDEDED', a: '#DD553F', ad: '#FF7A63', h: 0, k: 0 }
};
const SCHEME_KEY = 'homeroom-scheme';
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lum = h => { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
function hueOf(hex) {
  const [r, g, b] = hexRgb(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return [0, 0];
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), d / (1 - Math.abs(mx + mn - 1))];
}
function customScheme(hex) {
  const [h, sat] = hueOf(hex), L = lum(hex);
  return { name: 'Custom', p: hex, pd: L < .3 ? `color-mix(in srgb, ${hex} 62%, white)` : hex, a: '#EFA22A', ad: '#F5B445',
    h, k: Math.min(1, sat * 1.2), lightInk: L > .45 };
}
function schemeCSS(sc) {
  if (sc.h == null) return '';
  const h = sc.h, k = sc.k ?? 1, hs = (sat, l) => `hsl(${h} ${Math.round(sat * k)}% ${l}%)`;
  const light = `--bg:${hs(16, 94.5)};--surface:#FFFFFF;--surface-2:${hs(16, 97.5)};--ink:${hs(22, 11)};--muted:${hs(8, 40)};--line:${hs(16, 89)};
    --primary:${sc.p};--primary-hover:color-mix(in srgb, ${sc.p} 86%, black);--primary-ink:${sc.lightInk ? '#111' : '#FFFFFF'};
    --primary-soft:color-mix(in srgb, ${sc.p} 14%, white);--hero:${sc.lightInk ? `color-mix(in srgb, ${sc.p} 55%, black)` : sc.p};--hero-ink:#FFFFFF;
    --accent:${sc.a};--accent-soft:color-mix(in srgb, ${sc.a} 18%, white);`;
  const dark = `--bg:${hs(22, 6)};--surface:${hs(18, 10)};--surface-2:${hs(16, 13)};--ink:${hs(16, 92)};--muted:${hs(9, 62)};--line:${hs(13, 18)};
    --primary:${sc.pd};--primary-hover:color-mix(in srgb, ${sc.pd} 85%, white);--primary-ink:color-mix(in srgb, ${sc.pd} 15%, black);
    --primary-soft:color-mix(in srgb, ${sc.pd} 22%, var(--bg));--hero:color-mix(in srgb, ${sc.pd} 38%, var(--bg));--hero-ink:#F2F5F4;
    --accent:${sc.ad};--accent-soft:color-mix(in srgb, ${sc.ad} 22%, var(--bg));`;
  return `:root{${light}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${dark}}}:root[data-theme="dark"]{${dark}}`;
}
function currentScheme() {
  const id = state?.prefs?.scheme || 'chalkboard';
  if (id === 'custom' && /^#[0-9a-f]{6}$/i.test(state.prefs.customColor || '')) return customScheme(state.prefs.customColor);
  return SCHEMES[id] || SCHEMES.chalkboard;
}
function applyScheme(sc = currentScheme()) {
  let tag = document.getElementById('scheme-style');
  if (!tag) { tag = document.createElement('style'); tag.id = 'scheme-style'; document.head.appendChild(tag); }
  const css = schemeCSS(sc);
  tag.textContent = css;
  try { localStorage.setItem(SCHEME_KEY, css); } catch (e) { /* ignore */ }
}
function setScheme(id, color) {
  state.prefs = state.prefs || {};
  state.prefs.scheme = id;
  if (color) state.prefs.customColor = color;
  transition(() => { applyScheme(); markSchemePicker(); }, 'theme');
  clearTimeout(setScheme.t);
  setScheme.t = setTimeout(save, 300);
}
function markSchemePicker() {
  const id = state.prefs?.scheme || 'chalkboard';
  $$('.scheme').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const t = document.documentElement.getAttribute('data-theme') || 'auto';
  $$('#appearance-seg button').forEach(b => b.classList.toggle('on', b.dataset.id === t));
}
function openColors() {
  const m = $('#modal'), box = $('.modal', m);
  const cur = state.prefs?.customColor || '#13735F';
  box.innerHTML = `<div class="colors-panel">
    <h2 id="modal-title">Colors</h2>
    <p class="modal-sub">Pick a color scheme. Homeroom changes right away.</p>
    <div class="scheme-grid">
      ${Object.entries(SCHEMES).map(([id, sc]) => `<button type="button" class="scheme" data-act="pick-scheme" data-id="${id}" style="--sp:${sc.p};--sa:${sc.a};--spd:${sc.pd};--sad:${sc.ad}">
        <span class="scheme-swatch"><i></i><b></b></span><span class="scheme-name">${sc.name}</span></button>`).join('')}
      <label class="scheme" data-id="custom" style="--sp:${cur};--sa:#EFA22A">
        <span class="scheme-swatch"><i></i><b></b><input type="color" id="custom-color" value="${cur}" aria-label="Pick your own color"></span><span class="scheme-name">Your color</span></label>
    </div>
    <h3 class="colors-h">Appearance</h3>
    <div class="seg" id="appearance-seg" role="group" aria-label="Appearance">
      <button type="button" data-act="set-appearance" data-id="light">Light</button>
      <button type="button" data-act="set-appearance" data-id="dark">Dark</button>
      <button type="button" data-act="set-appearance" data-id="auto">Match my Mac</button>
    </div>
    <div class="modal-foot"><button type="button" class="btn primary" data-act="close-modal">Done</button></div>
  </div>`;
  modalSubmit = null;
  const input = $('#custom-color', box);
  input.addEventListener('input', () => { input.closest('.scheme').style.setProperty('--sp', input.value); state.prefs.customColor = input.value; if (state.prefs.scheme === 'custom') applyScheme(); });
  input.addEventListener('change', () => setScheme('custom', input.value));
  input.addEventListener('click', () => { if (state.prefs.scheme !== 'custom') setScheme('custom', input.value); });
  markSchemePicker();
  m.hidden = false; m.classList.remove('closing');
  setTimeout(() => { const on = $('.scheme.on', box) || $('.scheme', box); on && on.focus(); }, 60);
}
function setAppearance(t) {
  try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
  transition(() => { applyTheme(t === 'auto' ? null : t); markSchemePicker(); }, 'theme');
}
// Apply the last scheme right away so there's no flash of the default colors while data loads.
try { const css = localStorage.getItem(SCHEME_KEY); if (css) { const tag = document.createElement('style'); tag.id = 'scheme-style'; tag.textContent = css; document.head.appendChild(tag); } } catch (e) { /* ignore */ }

/* Theme */
function applyTheme(t) {
  if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
  transition(() => applyTheme(next), 'theme');
}
let savedTheme = null;
try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
applyTheme(savedTheme);

window.addEventListener('hashchange', () => {
  const v = decodeURIComponent(location.hash.slice(1));
  const isClass = v.startsWith('class/');
  if (isClass ? (v.slice(6) !== ui.courseId || ui.view !== 'course') : (v !== ui.view && VIEWS[v])) { closeDrawer(); go(v); }
});
window.addEventListener('resize', moveGlider);

// Picks up changes made outside this window (for example by Claude).
async function pullLatest() {
  const r = await api('/api/data');
  if (!r.data) return;
  state = normalize(r.data);
  rev = r.rev;
  applyGradePref();
  applyScheme();
  if (document.activeElement?.id !== 'course-notes') render();
  const typing = document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && $('#drawer').contains(document.activeElement);
  if (!typing) renderDrawer();
}
async function checkForUpdates() {
  if (!SERVER || saving || saveTimer || document.hidden) return;
  try {
    const r = await api('/api/rev');
    if (r.rev !== rev && !saving && !saveTimer) { await pullLatest(); toast('Homeroom updated'); }
  } catch (e) { /* helper not reachable right now */ }
}

async function boot() {
  if (SERVER) {
    try {
      const r = await api('/api/data');
      rev = r.rev;
      if (r.data && Array.isArray(r.data.contacts)) state = normalize(r.data);
      else { state = load(); save(); }
      setInterval(checkForUpdates, 2500);
      window.addEventListener('focus', checkForUpdates);
    } catch (e) { toast("Couldn't reach the Homeroom helper. Changes save in this browser only."); }
  }
  applyGradePref();
  applyScheme();
  // Pick up a timer that was running before a reload, or new lengths from settings.
  if (!fx.running && fx.left === fx.total && fx.total !== modeSecs(fx.mode)) { fx.total = fx.left = modeSecs(fx.mode); fxSave(); }
  fxLoop();
  go(location.hash.slice(1) || 'dashboard');
  setTimeout(maybeBrief, 500);
  // Left open overnight? Show the new day's brief when you come back.
  window.addEventListener('focus', maybeBrief);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) maybeBrief(); });
}
boot();
})();
