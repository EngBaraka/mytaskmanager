/* ═══════════════════════════════════════════════
   MY TASK MANAGER — app.js
   All application logic: state, localStorage,
   rendering, and event handling.
════════════════════════════════════════════════ */

'use strict';

/* ── Storage Keys ── */
const KEYS = {
  tasks:   'mytm_tasks',
  weekly:  'mytm_weekly',
  monthly: 'mytm_monthly',
  yearly:  'mytm_yearly',
  savings: 'mytm_savings',
};

/* ── Helpers ── */
const uid   = () => Math.random().toString(36).slice(2);
const store = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch(e) {} };
const load  = (key, def) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
  catch(e) { return def; }
};

/* ─────────────────────────────────────────────
   STATE
───────────────────────────────────────────── */
const state = {
  currentTab: 'home',
  tasks:   load(KEYS.tasks,   []),
  weekly:  load(KEYS.weekly,  []),
  monthly: load(KEYS.monthly, []),
  yearly:  load(KEYS.yearly,  []),
  savings: load(KEYS.savings, { target: 100000, saved: 0, history: [] }),
};

/* ─────────────────────────────────────────────
   NAVIGATION
───────────────────────────────────────────── */
const sectionLabels = {
  home: 'Dashboard', tasks: 'Tasks', goals: 'Goals', savings: 'Savings',
};

function goTo(tab) {
  // Hide all panels
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  // Show target panel
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('nav-' + tab).classList.add('active');
  document.getElementById('sectionLabel').textContent = sectionLabels[tab];

  state.currentTab = tab;

  // Refresh the active view
  if (tab === 'home')    renderDashboard();
  if (tab === 'tasks')   renderTasks();
  if (tab === 'goals')   renderGoals();
  if (tab === 'savings') renderSavings();
}

/* ─────────────────────────────────────────────
   GREETING
───────────────────────────────────────────── */
function initGreeting() {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  document.getElementById('greetingText').textContent = greet + ' Baraka 👋';
  document.getElementById('greetingDate').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

/* ─────────────────────────────────────────────
   DASHBOARD RENDER
───────────────────────────────────────────── */
function renderDashboard() {
  const done    = state.tasks.filter(t => t.done).length;
  const pending = state.tasks.filter(t => !t.done).length;

  document.getElementById('dashDone').textContent    = done;
  document.getElementById('dashPending').textContent = pending;

  // Savings
  const { saved, target } = state.savings;
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  document.getElementById('dashSavingsPct').textContent    = pct + '%';
  document.getElementById('dashSavingsBar').style.width    = pct + '%';
  document.getElementById('dashSavingsAmt').textContent    = 'KSh ' + saved.toLocaleString();
  document.getElementById('dashSavingsTarget').textContent = 'of KSh ' + target.toLocaleString();
  document.getElementById('dashSavingsBar').classList.toggle('complete', pct >= 100);

  // Tasks preview
  const preview = document.getElementById('dashTasksPreview');
  const slice   = state.tasks.slice(0, 3);
  if (slice.length === 0) {
    preview.innerHTML = '<p class="muted-text small">No tasks yet. Add some!</p>';
  } else {
    preview.innerHTML = slice.map(t => `
      <div class="preview-item">
        <div class="preview-dot ${t.done ? 'done' : 'pending'}"></div>
        <span class="preview-text ${t.done ? 'done' : ''}">${escHtml(t.title)}</span>
      </div>
    `).join('');
  }

  // Goals counts
  const gc = (id, list) => {
    const n = list.length;
    document.getElementById(id).textContent = n + ' goal' + (n !== 1 ? 's' : '');
  };
  gc('dashWeeklyCount',  state.weekly);
  gc('dashMonthlyCount', state.monthly);
  gc('dashYearlyCount',  state.yearly);
}

/* ─────────────────────────────────────────────
   TASKS
───────────────────────────────────────────── */
function addTask() {
  const input = document.getElementById('taskInput');
  const title = input.value.trim();
  if (!title) return;
  state.tasks.unshift({ id: uid(), title, done: false });
  store(KEYS.tasks, state.tasks);
  input.value = '';
  renderTasks();
}

function toggleTask(id) {
  const t = state.tasks.find(t => t.id === id);
  if (t) t.done = !t.done;
  store(KEYS.tasks, state.tasks);
  renderTasks();
  if (state.currentTab === 'home') renderDashboard();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  store(KEYS.tasks, state.tasks);
  renderTasks();
  if (state.currentTab === 'home') renderDashboard();
}

function renderTasks() {
  const pending   = state.tasks.filter(t => !t.done);
  const completed = state.tasks.filter(t =>  t.done);

  const total = state.tasks.length;
  document.getElementById('taskSubtitle').textContent =
    `${pending.length} pending · ${completed.length} completed`;

  document.getElementById('taskEmpty').style.display = total === 0 ? 'block' : 'none';

  // Pending
  const pLabel = document.getElementById('pendingLabel');
  const pList  = document.getElementById('pendingList');
  pLabel.style.display = pending.length ? 'block' : 'none';
  pList.innerHTML = pending.map(t => taskHTML(t)).join('');

  // Completed
  const cLabel = document.getElementById('completedLabel');
  const cList  = document.getElementById('completedList');
  cLabel.style.display = completed.length ? 'block' : 'none';
  cList.innerHTML = completed.map(t => taskHTML(t)).join('');
}

function taskHTML(t) {
  return `
    <div class="task-item">
      <button class="task-check ${t.done ? 'done' : ''}"
              onclick="App.toggleTask('${t.id}')"
              aria-label="${t.done ? 'Mark incomplete' : 'Mark complete'}">
        ${t.done ? '✓' : ''}
      </button>
      <span class="task-title ${t.done ? 'done' : ''}">${escHtml(t.title)}</span>
      <button class="task-del" onclick="App.deleteTask('${t.id}')" aria-label="Delete task">×</button>
    </div>
  `;
}

/* ─────────────────────────────────────────────
   GOALS
───────────────────────────────────────────── */
const goalConfig = {
  weekly:  { key: KEYS.weekly,  inputId: 'weeklyInput',  listId: 'weeklyList',  accent: 'purple', stateKey: 'weekly'  },
  monthly: { key: KEYS.monthly, inputId: 'monthlyInput', listId: 'monthlyList', accent: 'green',  stateKey: 'monthly' },
  yearly:  { key: KEYS.yearly,  inputId: 'yearlyInput',  listId: 'yearlyList',  accent: 'amber',  stateKey: 'yearly'  },
};

function addGoal(type) {
  const cfg   = goalConfig[type];
  const input = document.getElementById(cfg.inputId);
  const title = input.value.trim();
  if (!title) return;
  state[cfg.stateKey].push({ id: uid(), title });
  store(cfg.key, state[cfg.stateKey]);
  input.value = '';
  renderGoalList(type);
}

function deleteGoal(type, id) {
  const cfg = goalConfig[type];
  state[cfg.stateKey] = state[cfg.stateKey].filter(g => g.id !== id);
  store(cfg.key, state[cfg.stateKey]);
  renderGoalList(type);
}

function renderGoalList(type) {
  const cfg  = goalConfig[type];
  const list = state[cfg.stateKey];
  const el   = document.getElementById(cfg.listId);
  if (list.length === 0) {
    el.innerHTML = '<p class="muted-text small">No goals yet.</p>';
  } else {
    el.innerHTML = list.map(g => `
      <div class="goal-item">
        <div class="goal-accent ${cfg.accent}"></div>
        <span class="goal-title">${escHtml(g.title)}</span>
        <button class="goal-del" onclick="App.deleteGoal('${type}','${g.id}')" aria-label="Delete goal">×</button>
      </div>
    `).join('');
  }
}

function renderGoals() {
  renderGoalList('weekly');
  renderGoalList('monthly');
  renderGoalList('yearly');
}

/* ─────────────────────────────────────────────
   SAVINGS
───────────────────────────────────────────── */
function toggleTargetEdit() {
  const form    = document.getElementById('targetEditForm');
  const display = document.getElementById('targetDisplay');
  const btn     = document.getElementById('editTargetBtn');
  const isOpen  = form.style.display !== 'none';

  if (isOpen) {
    form.style.display    = 'none';
    display.style.display = 'block';
    btn.textContent       = 'Edit';
  } else {
    document.getElementById('targetInput').value = state.savings.target;
    form.style.display    = 'flex';
    display.style.display = 'none';
    btn.textContent       = 'Cancel';
  }
}

function setTarget() {
  const val = parseFloat(document.getElementById('targetInput').value) || 0;
  state.savings.target = val;
  store(KEYS.savings, state.savings);
  // Close form
  document.getElementById('targetEditForm').style.display = 'none';
  document.getElementById('targetDisplay').style.display  = 'block';
  document.getElementById('editTargetBtn').textContent    = 'Edit';
  renderSavings();
}

function addSaving() {
  const amt  = parseFloat(document.getElementById('savingAmtInput').value) || 0;
  const note = document.getElementById('savingNoteInput').value.trim() || 'Added savings';
  if (amt <= 0) return;

  state.savings.saved += amt;
  state.savings.history.unshift({
    id: uid(), amount: amt, note,
    date: new Date().toLocaleDateString(),
  });
  store(KEYS.savings, state.savings);

  document.getElementById('savingAmtInput').value  = '';
  document.getElementById('savingNoteInput').value = '';
  renderSavings();
}

function renderSavings() {
  const { saved, target, history } = state.savings;
  const remaining = Math.max(0, target - saved);
  const pct       = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  document.getElementById('savingSaved').textContent  = 'KSh ' + saved.toLocaleString();
  document.getElementById('savingTarget').textContent = 'KSh ' + target.toLocaleString();
  document.getElementById('savingLeft').textContent   = 'KSh ' + remaining.toLocaleString();
  document.getElementById('savingPct').textContent    = pct + '%';

  const bar = document.getElementById('savingBar');
  bar.style.width = pct + '%';
  bar.classList.toggle('complete', pct >= 100);

  // History
  const histCard = document.getElementById('historyCard');
  const histEl   = document.getElementById('savingsHistory');
  if (history.length === 0) {
    histCard.style.display = 'none';
  } else {
    histCard.style.display = 'block';
    histEl.innerHTML = history.slice(0, 10).map(h => `
      <div class="history-item">
        <div>
          <div class="history-note">${escHtml(h.note)}</div>
          <div class="history-date">${escHtml(h.date)}</div>
        </div>
        <span class="history-amount">+KSh ${h.amount.toLocaleString()}</span>
      </div>
    `).join('');
  }
}

/* ─────────────────────────────────────────────
   SECURITY — Escape HTML
───────────────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ─────────────────────────────────────────────
   KEYBOARD SHORTCUTS
───────────────────────────────────────────── */
function initKeyboard() {
  document.getElementById('taskInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask();
  });
  document.getElementById('weeklyInput').addEventListener('keydown',  e => { if (e.key === 'Enter') addGoal('weekly');  });
  document.getElementById('monthlyInput').addEventListener('keydown', e => { if (e.key === 'Enter') addGoal('monthly'); });
  document.getElementById('yearlyInput').addEventListener('keydown',  e => { if (e.key === 'Enter') addGoal('yearly');  });
  document.getElementById('savingAmtInput').addEventListener('keydown', e => { if (e.key === 'Enter') addSaving(); });
}

/* ─────────────────────────────────────────────
   PUBLIC API (called from HTML onclick attrs)
───────────────────────────────────────────── */
const App = {
  goTo,
  addTask, toggleTask, deleteTask,
  addGoal, deleteGoal,
  toggleTargetEdit, setTarget, addSaving,
};

/* ─────────────────────────────────────────────
   INIT
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initGreeting();
  initKeyboard();
  renderDashboard();
  renderTasks();
  renderGoals();
  renderSavings();
});