/**
 * Pet renderer — handles smooth wandering movement, task UI,
 * collision chat bubbles, and all visual state.
 */
const { ipcRenderer } = require('electron');

// ── State ──────────────────────────────────────────────────────────────────────
let petId   = null;
let petName = '';
let busy    = false;
let wanderTimer  = null;
let progressTimer = null;

// Current screen position (we track it ourselves for smooth animation)
let posX = 0, posY = 0;

// Walking direction
let facingRight = true;

// DOM refs
const emojiEl    = document.getElementById('emoji');
const nameTag    = document.getElementById('nametag');
const bubble     = document.getElementById('bubble');
const chatBubble = document.getElementById('chat-bubble');
const shadow     = document.getElementById('shadow');
const progWrap   = document.getElementById('progress-wrap');
const progBar    = document.getElementById('progress-bar');
const popup      = document.getElementById('task-popup');
const popupLabel = document.getElementById('popup-label');
const taskInput  = document.getElementById('task-input');
const taskSend   = document.getElementById('task-send');

// ── Init ───────────────────────────────────────────────────────────────────────
ipcRenderer.on('init', (_, { emoji, name, petId: id }) => {
  petId   = id;
  petName = name;
  emojiEl.textContent = emoji;
  nameTag.textContent = name;
  popupLabel.textContent = `Give a task to ${name}:`;

  posX = window.screenX || 200;
  posY = window.screenY || 400;

  startWander();
});

// ── Status updates from main ───────────────────────────────────────────────────
ipcRenderer.on('status', (_, { state, task, result, message }) => {
  if (state === 'working') {
    busy = true;
    stopWander();
    showBubble(`📋 ${task}`, 0);
    startProgressBar();
    emojiEl.classList.add('excited');
    setTimeout(() => emojiEl.classList.remove('excited'), 1200);
    nameTag.textContent = `⚙️ ${petName}`;
  } else if (state === 'done') {
    busy = false;
    stopProgressBar();
    showBubble(`✅ Done!\n${(result || '').slice(0, 120)}`, 6000);
    nameTag.textContent = petName;
    setTimeout(startWander, 1000);
  } else if (state === 'error') {
    busy = false;
    stopProgressBar();
    showBubble(`❌ ${message}`, 5000);
    nameTag.textContent = petName;
    setTimeout(startWander, 1500);
  }
});

ipcRenderer.on('task-update', (_, { message }) => {
  showBubble(`🔧 ${message.slice(0, 100)}`, 3000);
  nudgeProgressBar();
});

// ── Peer chat (collision) ─────────────────────────────────────────────────────
ipcRenderer.on('peer-chat', (_, { from, to, line, side }) => {
  stopWander();

  const text = side === 'sender'
    ? `💬 "${line}"`
    : `(to ${to}): "${line}"`;

  chatBubble.textContent = text;
  chatBubble.classList.add('show');

  // Do a little excited bounce
  emojiEl.classList.add('excited');
  setTimeout(() => emojiEl.classList.remove('excited'), 800);

  setTimeout(() => {
    chatBubble.classList.remove('show');
    if (!busy) setTimeout(startWander, 500);
  }, 4000);
});

// ── Smooth wandering movement ─────────────────────────────────────────────────
function startWander() {
  if (busy || wanderTimer) return;
  scheduleNextStep();
}

function scheduleNextStep() {
  const delay = 1800 + Math.random() * 2800;
  wanderTimer = setTimeout(doStep, delay);
}

function doStep() {
  wanderTimer = null;
  if (busy) return;

  const sw = window.screen.width;
  const sh = window.screen.height;

  const stepX = (Math.random() - 0.5) * 180;
  const stepY = (Math.random() - 0.5) * 100;

  const targetX = Math.max(0, Math.min(sw - 110, posX + stepX));
  const targetY = Math.max(0, Math.min(sh - 160, posY + stepY));

  // Face the right direction
  const movingRight = targetX > posX;
  setFacing(movingRight);

  // Animate walk
  emojiEl.classList.add('walk');

  // Smooth move using short ipc steps
  animateTo(targetX, targetY, 600 + Math.random() * 400, () => {
    emojiEl.classList.remove('walk');
    if (!busy) scheduleNextStep();
  });
}

function animateTo(tx, ty, duration, onDone) {
  const startX = posX, startY = posY;
  const start  = performance.now();

  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; // easeInOut

    const nx = Math.round(startX + (tx - startX) * ease);
    const ny = Math.round(startY + (ty - startY) * ease);

    if (nx !== posX || ny !== posY) {
      ipcRenderer.send('pet-set-pos', { petId, x: nx, y: ny });
      ipcRenderer.send('pet-position', { petId, x: nx, y: ny });
      posX = nx;
      posY = ny;
    }

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      onDone?.();
    }
  }

  requestAnimationFrame(frame);
}

function stopWander() {
  clearTimeout(wanderTimer);
  wanderTimer = null;
  emojiEl.classList.remove('walk');
}

function setFacing(right) {
  facingRight = right;
  if (right) {
    emojiEl.classList.remove('flip');
  } else {
    emojiEl.classList.add('flip');
  }
}

// ── Progress bar ──────────────────────────────────────────────────────────────
let progressVal = 0;
function startProgressBar() {
  progressVal = 0;
  progWrap.classList.add('show');
  progBar.style.width = '5%';
  // slowly crawl
  progressTimer = setInterval(() => {
    progressVal = Math.min(progressVal + Math.random() * 4, 88);
    progBar.style.width = progressVal + '%';
  }, 1200);
}
function nudgeProgressBar() {
  progressVal = Math.min(progressVal + 5, 90);
  progBar.style.width = progressVal + '%';
}
function stopProgressBar() {
  clearInterval(progressTimer);
  progBar.style.width = '100%';
  setTimeout(() => {
    progWrap.classList.remove('show');
    progressVal = 0;
    progBar.style.width = '0%';
  }, 700);
}

// ── Speech bubble ─────────────────────────────────────────────────────────────
let bubbleTimer = null;
function showBubble(text, autoDismissMs) {
  clearTimeout(bubbleTimer);
  bubble.textContent = text;
  bubble.classList.add('show');
  if (autoDismissMs > 0) {
    bubbleTimer = setTimeout(hideBubble, autoDismissMs);
  }
}
function hideBubble() { bubble.classList.remove('show'); }

// ── Drag to move ──────────────────────────────────────────────────────────────
let isDragging = false;
let dragOrigin = { x: 0, y: 0 };

emojiEl.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  isDragging = true;
  dragOrigin = { x: e.screenX - posX, y: e.screenY - posY };
  stopWander();
  e.preventDefault();
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const nx = e.screenX - dragOrigin.x;
  const ny = e.screenY - dragOrigin.y;
  ipcRenderer.send('pet-set-pos', { petId, x: nx, y: ny });
  ipcRenderer.send('pet-position', { petId, x: nx, y: ny });
  posX = nx;
  posY = ny;
});

window.addEventListener('mouseup', () => {
  if (!isDragging) return;
  isDragging = false;
  if (!busy) setTimeout(startWander, 800);
});

// ── Double-click → open task popup ───────────────────────────────────────────
emojiEl.addEventListener('dblclick', () => {
  popup.classList.toggle('open');
  if (popup.classList.contains('open')) taskInput.focus();
});

// Close popup on outside click
window.addEventListener('click', (e) => {
  if (!popup.contains(e.target) && e.target !== emojiEl) {
    popup.classList.remove('open');
  }
});

// ── Send task ─────────────────────────────────────────────────────────────────
taskSend.addEventListener('click', sendTask);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendTask(); }
});

async function sendTask() {
  const task = taskInput.value.trim();
  if (!task || !petId) return;
  taskInput.value = '';
  popup.classList.remove('open');
  showBubble(`📋 "${task.slice(0, 80)}"`, 3000);

  const result = await ipcRenderer.invoke('assign-task', { petId, task });
  if (result?.error) showBubble(`❌ ${result.error}`, 5000);
}
