/**
 * Agent Bridge — Electron ↔ Python WebSocket
 */
const { spawn } = require('child_process');
const WebSocket  = require('ws');
const path       = require('path');

class PetAgentBridge {
  constructor() {
    this.ws         = null;
    this.connected  = false;
    this.pending    = new Map();   // taskId / requestId → { resolve, reject, onUpdate }
    this.queue      = [];          // messages waiting for connection
  }

  start() {
    const backendPath = path.join(__dirname, '../../agent/main.py');
    const py = spawn('python', [backendPath], {
      stdio: 'pipe',
      env: { ...process.env }
    });
    py.stdout.on('data', (d) => process.stdout.write('[agent] ' + d));
    py.stderr.on('data', (d) => process.stderr.write('[agent-err] ' + d));
    py.on('exit', (code) => console.log('[agent] exited with', code));

    setTimeout(() => this._connect(), 1800);
  }

  _connect() {
    this.ws = new WebSocket('ws://localhost:8765');

    this.ws.on('open', () => {
      this.connected = true;
      console.log('[bridge] connected');
      this.queue.forEach((msg) => this.ws.send(msg));
      this.queue = [];
    });

    this.ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }

      const id = msg.task_id || msg.request_id;
      const handler = this.pending.get(id);
      if (!handler) return;

      if (msg.type === 'update')      { handler.onUpdate?.(msg.message); }
      else if (msg.type === 'result') { handler.resolve(msg.result);  this.pending.delete(id); }
      else if (msg.type === 'error')  { handler.reject(new Error(msg.message)); this.pending.delete(id); }
      else if (msg.type === 'chat_reply') { handler.resolve(msg.line); this.pending.delete(id); }
    });

    this.ws.on('close', () => {
      this.connected = false;
      setTimeout(() => this._connect(), 3000);
    });

    this.ws.on('error', (e) => console.error('[bridge] ws error:', e.message));
  }

  _send(payload) {
    const raw = JSON.stringify(payload);
    if (this.connected) this.ws.send(raw);
    else this.queue.push(raw);
  }

  runTask(petId, petName, task, onUpdate) {
    return new Promise((resolve, reject) => {
      const taskId = `task-${petId}-${Date.now()}`;
      this.pending.set(taskId, { resolve, reject, onUpdate });
      this._send({ task_id: taskId, pet_id: petId, pet_name: petName, task });
    });
  }

  requestChatLine(fromPet, toPet) {
    return new Promise((resolve, reject) => {
      const requestId = `chat-${Date.now()}`;
      this.pending.set(requestId, { resolve, reject: (e) => resolve('Hey there!') });
      this._send({ type: 'chat_request', request_id: requestId, from_pet: fromPet, to_pet: toPet });
      // timeout fallback
      setTimeout(() => {
        if (this.pending.has(requestId)) {
          this.pending.delete(requestId);
          resolve('Hey, stay busy! 👋');
        }
      }, 5000);
    });
  }
}

module.exports = { PetAgentBridge };
