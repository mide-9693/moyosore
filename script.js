/* ═══════════════════════════════════════════════════════════
   MOYOSORE AYOMIDE — CYBERSECURITY PORTFOLIO
   script.js  |  COS 106 · MIVA Open University
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ── UTILITY ─────────────────────────────────────────────── */
const qs  = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ══════════════════════════════════════════════════════════
   1. NAV — scroll shrink + mobile burger
   ══════════════════════════════════════════════════════════ */
(function initNav() {
  const navbar    = qs('#navbar');
  const burger    = qs('#burger');
  const navLinks  = qs('#navLinks');

  if (!navbar) return;

  // Scroll shrink
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  // Burger toggle
  if (burger && navLinks) {
    burger.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      burger.classList.toggle('open', isOpen);
      burger.setAttribute('aria-expanded', isOpen);
    });

    // Close on link click (mobile)
    qsa('.nav__link', navLinks).forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });

    // Close on outside click
    document.addEventListener('click', e => {
      if (!navbar.contains(e.target)) {
        navLinks.classList.remove('open');
        burger.classList.remove('open');
      }
    });
  }
})();

/* ══════════════════════════════════════════════════════════
   2. SCROLL REVEAL (AOS-lite)
   ══════════════════════════════════════════════════════════ */
(function initAos() {
  const targets = qsa('[data-aos]');
  if (!targets.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('aos-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => observer.observe(el));
})();

/* ══════════════════════════════════════════════════════════
   3. SKILL BAR ANIMATION — trigger when bars scroll into view
   ══════════════════════════════════════════════════════════ */
(function initSkillBars() {
  const bars = qsa('.skill-item__bar');
  if (!bars.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animationPlayState = 'running';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  bars.forEach(bar => {
    bar.style.animationPlayState = 'paused';
    observer.observe(bar);
  });
})();

/* ══════════════════════════════════════════════════════════
   4. ACADEMIC PLANNER
   ══════════════════════════════════════════════════════════ */
(function initPlanner() {
  const taskInput    = qs('#taskInput');
  const taskPriority = qs('#taskPriority');
  const taskDue      = qs('#taskDue');
  const addBtn       = qs('#addTaskBtn');
  const taskList     = qs('#taskList');
  const emptyMsg     = qs('#emptyMsg');
  const statTotal    = qs('#statTotal');
  const statDone     = qs('#statDone');
  const statPending  = qs('#statPending');
  const progressFill = qs('#progressFill');
  const progressLbl  = qs('#progressLabel');
  const filterBtns   = qsa('.filter-btn');

  if (!taskList) return; // Not on planner page

  let tasks  = loadTasks();
  let filter = 'all';

  /* ── Data persistence ── */
  function loadTasks() {
    try { return JSON.parse(localStorage.getItem('ma_tasks') || '[]'); }
    catch { return []; }
  }
  function saveTasks() {
    localStorage.setItem('ma_tasks', JSON.stringify(tasks));
  }

  /* ── Render ── */
  function render() {
    // Filter
    const visible = tasks.filter(t => {
      if (filter === 'done')    return t.done;
      if (filter === 'pending') return !t.done;
      return true;
    });

    taskList.innerHTML = '';

    if (!visible.length) {
      emptyMsg.classList.add('visible');
    } else {
      emptyMsg.classList.remove('visible');
      visible.forEach(task => taskList.appendChild(buildTaskEl(task)));
    }

    updateStats();
  }

  function buildTaskEl(task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.dataset.id = task.id;

    const priorityIcon = { high: '🔴', medium: '🟡', low: '🟢' }[task.priority] || '🟡';
    const dueStr = task.due
      ? `<span>Due: ${formatDate(task.due)}</span>` : '';

    li.innerHTML = `
      <div class="task-item__check ${task.done ? 'checked' : ''}" title="Mark complete">
        ${task.done ? '✓' : ''}
      </div>
      <div class="task-item__body">
        <div class="task-item__text">${escapeHtml(task.text)}</div>
        <div class="task-item__meta">
          <span class="task-item__priority">${priorityIcon} ${capitalize(task.priority)}</span>
          ${dueStr}
        </div>
      </div>
      <button class="task-item__delete" title="Delete task" aria-label="Delete task">✕</button>
    `;

    // Toggle done
    qs('.task-item__check', li).addEventListener('click', () => toggleDone(task.id));

    // Delete
    qs('.task-item__delete', li).addEventListener('click', () => deleteTask(task.id));

    return li;
  }

  /* ── Stats ── */
  function updateStats() {
    const total   = tasks.length;
    const done    = tasks.filter(t => t.done).length;
    const pending = total - done;
    const pct     = total ? Math.round((done / total) * 100) : 0;

    statTotal.textContent   = total;
    statDone.textContent    = done;
    statPending.textContent = pending;
    progressFill.style.width = pct + '%';
    progressLbl.textContent  = pct + '% done';
  }

  /* ── Add task ── */
  function addTask() {
    const text = taskInput.value.trim();
    if (!text) {
      taskInput.focus();
      taskInput.style.borderColor = '#ff5f5f';
      setTimeout(() => taskInput.style.borderColor = '', 1200);
      return;
    }
    const task = {
      id:       Date.now(),
      text,
      priority: taskPriority.value,
      due:      taskDue.value,
      done:     false,
    };
    tasks.unshift(task);
    saveTasks();
    render();
    taskInput.value = '';
    taskDue.value   = '';
    taskPriority.value = 'medium';
    taskInput.focus();
  }

  /* ── Toggle ── */
  function toggleDone(id) {
    const task = tasks.find(t => t.id === id);
    if (task) { task.done = !task.done; saveTasks(); render(); }
  }

  /* ── Delete ── */
  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }

  /* ── Filter buttons ── */
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('filter-btn--active'));
      btn.classList.add('filter-btn--active');
      filter = btn.dataset.filter;
      render();
    });
  });

  /* ── Events ── */
  addBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

  /* ── Helpers ── */
  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
  function formatDate(str) {
    const d = new Date(str + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
  }

  /* ── Seed default tasks if empty ── */
  if (!tasks.length) {
    tasks = [
      { id: 1, text: 'Complete COS 106 Lab Project',      priority: 'high',   due: '', done: false },
      { id: 2, text: 'Review networking chapter 3',       priority: 'medium', due: '', done: false },
      { id: 3, text: 'Practice Python scripting (loops)', priority: 'low',    due: '', done: true  },
    ];
    saveTasks();
  }

  render();
})();

/* ══════════════════════════════════════════════════════════
   5. CONTACT FORM VALIDATION
   ══════════════════════════════════════════════════════════ */
(function initContactForm() {
  const form       = qs('#contactForm');
  if (!form) return;

  const fields = {
    name:    { el: qs('#cf-name'),    err: qs('#err-name') },
    email:   { el: qs('#cf-email'),   err: qs('#err-email') },
    phone:   { el: qs('#cf-phone'),   err: qs('#err-phone') },
    message: { el: qs('#cf-message'), err: qs('#err-message') },
  };
  const success = qs('#formSuccess');

  /* ── Validators ── */
  const validators = {
    name:    v => v.trim().length >= 2       ? '' : 'Please enter your full name (at least 2 characters).',
    email:   v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter a valid email address.',
    phone:   v => /^\d{7,15}$/.test(v.trim())  ? '' : 'Phone number must contain only digits (7–15 digits).',
    message: v => v.trim().length >= 10      ? '' : 'Message must be at least 10 characters.',
  };

  /* ── Show / clear error ── */
  function setError(key, msg) {
    const { el, err } = fields[key];
    err.textContent = msg;
    el.classList.toggle('invalid', !!msg);
  }

  /* ── Live validation ── */
  Object.keys(fields).forEach(key => {
    fields[key].el.addEventListener('input', () => {
      setError(key, validators[key](fields[key].el.value));
    });
  });

  /* ── Submit ── */
  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;

    Object.keys(fields).forEach(key => {
      const msg = validators[key](fields[key].el.value);
      setError(key, msg);
      if (msg) valid = false;
    });

    if (!valid) return;

    // Simulate sending
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending…';

    setTimeout(() => {
      success.classList.add('visible');
      form.reset();
      btn.disabled = false;
      btn.textContent = 'Send Message';
      setTimeout(() => success.classList.remove('visible'), 5000);
    }, 1200);
  });
})();

/* ══════════════════════════════════════════════════════════
   6. HERO TYPEWRITER — subtle animated greeting
   ══════════════════════════════════════════════════════════ */
(function initTypewriter() {
  const el = qs('.hero__eyebrow');
  if (!el) return;
  const text = el.textContent;
  el.textContent = '';
  let i = 0;
  const interval = setInterval(() => {
    el.textContent += text[i++];
    if (i >= text.length) clearInterval(interval);
  }, 30);
})();
