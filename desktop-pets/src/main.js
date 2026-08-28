const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const { PetAgentBridge } = require('./agent-bridge');

const bridge = new PetAgentBridge();
const pets = {};   // petId → { win, emoji, name, x, y, busy }
let tray = null;

const PET_W = 110;
const PET_H = 160;
const COLLISION_DIST = 100; // px — how close before pets "meet"

app.whenReady().then(() => {
  bridge.start();
  createTray();

  // Spawn two pets to start
  setTimeout(() => spawnPet('🐱', 'Mochi'), 1000);
  setTimeout(() => spawnPet('🐶', 'Biscuit'), 1800);
});

function createTray() {
  tray = new Tray(nativeImage.createEmpty());
  tray.setTitle('🐾');
  tray.setToolTip('Desktop Pets — right-click to spawn');
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const petItems = Object.values(pets).map(p => ({
    label: `${p.emoji} ${p.name} — ${p.busy ? '⚙️ working' : '😴 idle'}`,
    enabled: false
  }));

  tray.setContextMenu(Menu.buildFromTemplate([
    ...petItems,
    petItems.length ? { type: 'separator' } : null,
    { label: 'Spawn 🐱 Mochi',   click: () => spawnPet('🐱', 'Mochi')   },
    { label: 'Spawn 🐶 Biscuit', click: () => spawnPet('🐶', 'Biscuit') },
    { label: 'Spawn 🦊 Rusty',   click: () => spawnPet('🦊', 'Rusty')   },
    { label: 'Spawn 🤖 Zap',     click: () => spawnPet('🤖', 'Zap')     },
    { label: 'Spawn 🐙 Bubbles', click: () => spawnPet('🐙', 'Bubbles') },
    { label: 'Spawn 🐸 Kermit',  click: () => spawnPet('🐸', 'Kermit')  },
    { label: 'Spawn 🦄 Sparkle', click: () => spawnPet('🦄', 'Sparkle') },
    { label: 'Spawn 🐼 Po',      click: () => spawnPet('🐼', 'Po')      },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ].filter(Boolean)));
}

function spawnPet(emoji, name, position) {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const x = position?.x ?? Math.floor(Math.random() * (width  - PET_W - 40) + 20);
  const y = position?.y ?? Math.floor(Math.random() * (height - PET_H - 80) + 20);

  const win = new BrowserWindow({
    width: PET_W,
    height: PET_H,
    x, y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  win.loadFile(path.join(__dirname, '../renderer/pet.html'));

  const petId = `${name}-${Date.now()}`;
  pets[petId] = { win, emoji, name, petId, x, y, busy: false };

  win.webContents.once('did-finish-load', () => {
    win.webContents.send('init', { emoji, name, petId });
    updateTrayMenu();
  });

  win.on('closed', () => {
    delete pets[petId];
    updateTrayMenu();
  });

  return petId;
}

// ── Pet position tracking (pets report their screen position) ──────────────────
ipcMain.on('pet-position', (event, { petId, x, y }) => {
  if (!pets[petId]) return;
  pets[petId].x = x;
  pets[petId].y = y;
  checkCollisions(petId);
});

// ── Smooth move (delta) ────────────────────────────────────────────────────────
ipcMain.on('pet-move', (event, { petId, dx, dy }) => {
  const pet = pets[petId];
  if (!pet) return;
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const [cx, cy] = pet.win.getPosition();
  const nx = Math.max(0, Math.min(width  - PET_W, cx + dx));
  const ny = Math.max(0, Math.min(height - PET_H, cy + dy));
  pet.win.setPosition(Math.round(nx), Math.round(ny));
  pet.x = nx;
  pet.y = ny;
});

// ── Set absolute position ──────────────────────────────────────────────────────
ipcMain.on('pet-set-pos', (event, { petId, x, y }) => {
  const pet = pets[petId];
  if (!pet) return;
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const nx = Math.max(0, Math.min(width  - PET_W, x));
  const ny = Math.max(0, Math.min(height - PET_H, y));
  pet.win.setPosition(Math.round(nx), Math.round(ny));
  pet.x = nx;
  pet.y = ny;
});

// ── Task assignment ────────────────────────────────────────────────────────────
ipcMain.handle('assign-task', async (event, { petId, task }) => {
  const pet = pets[petId];
  if (!pet) return { error: 'Pet not found' };
  if (pet.busy) return { error: `${pet.name} is already busy!` };

  pet.busy = true;
  updateTrayMenu();
  pet.win.webContents.send('status', { state: 'working', task });

  try {
    const result = await bridge.runTask(petId, pet.name, task, (update) => {
      pet.win.webContents.send('task-update', update);
    });
    pet.win.webContents.send('status', { state: 'done', result });
    pet.busy = false;
    updateTrayMenu();
    return { result };
  } catch (err) {
    pet.win.webContents.send('status', { state: 'error', message: err.message });
    pet.busy = false;
    updateTrayMenu();
    return { error: err.message };
  }
});

// ── Collision detection & pet chat ────────────────────────────────────────────
const chatCooldowns = new Set(); // avoid spamming chat

function checkCollisions(movedPetId) {
  const moved = pets[movedPetId];
  if (!moved) return;

  for (const [otherId, other] of Object.entries(pets)) {
    if (otherId === movedPetId) continue;
    const dx = Math.abs(moved.x - other.x);
    const dy = Math.abs(moved.y - other.y);
    if (dx < COLLISION_DIST && dy < COLLISION_DIST) {
      triggerPetMeeting(movedPetId, otherId);
    }
  }
}

async function triggerPetMeeting(idA, idB) {
  const key = [idA, idB].sort().join('|');
  if (chatCooldowns.has(key)) return;
  chatCooldowns.add(key);
  setTimeout(() => chatCooldowns.delete(key), 12000); // 12s cooldown

  const petA = pets[idA];
  const petB = pets[idB];
  if (!petA || !petB) return;

  // Ask backend to generate a chat line
  const line = await bridge.requestChatLine(petA.name, petB.name);

  // Show chat bubble on both pets
  petA.win.webContents.send('peer-chat', { from: petA.name, to: petB.name, line, side: 'sender' });
  petB.win.webContents.send('peer-chat', { from: petA.name, to: petB.name, line, side: 'receiver' });
}

app.on('window-all-closed', (e) => e.preventDefault());
