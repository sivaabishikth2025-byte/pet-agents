const { ipcRenderer } = require('electron');

window.petAPI = {
  onInit:       (cb) => ipcRenderer.on('init',        (_, d) => cb(d)),
  onStatus:     (cb) => ipcRenderer.on('status',      (_, d) => cb(d)),
  onTaskUpdate: (cb) => ipcRenderer.on('task-update', (_, d) => cb(d)),
  assignTask:   (petId, task) => ipcRenderer.invoke('assign-task', { petId, task }),
  move:         (petId, dx, dy) => ipcRenderer.send('pet-move', { petId, dx, dy })
};
