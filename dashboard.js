import { RULES, decideDiverter, thresholdsValid } from './control.js';
import { DEMO_THRESHOLDS, initialReading, nextReading } from './simulator.js';
import { drawLineChart } from './charts.js';

const TICK_MS = 1500;
const MAX_POINTS = 60;
const SEED_POINTS = 40;
const STUCK_TIMEOUT_TICKS = 3; // ticks without limit-switch confirmation before fault

const fmt = (d) => d.toLocaleTimeString('en-GB');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Pure simulation step. Same logic as the React version. `now` lets seeding backdate history.
export function step(s, now = new Date()) {
  const ts = fmt(now);
  const r = nextReading(s.reading, s.actual);
  const valid = !s.sensorFault;
  const log = [];
  let { command, actual, moving, movingTicks, fault } = s;
  let rule;
  let reason;

  if (fault) {
    rule = 'K5';
    reason = fault.msg;
    moving = false;
  } else {
    const d = decideDiverter({ h1: r.h1, h2: r.h2, t: s.thr, prev: command, valid });
    rule = d.rule;
    reason = d.reason;

    if (d.rule === 'K5') {
      fault = { kind: 'sensor', msg: 'Sensor data invalid. Actuator stopped, alarm raised.' };
      moving = false;
      log.push({ ts, type: 'ALARM', msg: fault.msg });
    } else if (d.cmd !== command) {
      command = d.cmd;
      moving = true;
      movingTicks = 0;
      log.push({ ts, type: 'CMD', msg: `Diverter command set to Position ${command}. ${d.reason}` });
    } else if (moving) {
      movingTicks += 1;
      if (s.stuck && movingTicks >= STUCK_TIMEOUT_TICKS) {
        fault = { kind: 'position', msg: 'Limit switch not confirmed within timeout. Actuator stopped, fault logged.' };
        moving = false;
        rule = 'K5';
        reason = fault.msg;
        log.push({ ts, type: 'ALARM', msg: fault.msg });
      } else if (!s.stuck) {
        actual = command;
        moving = false;
        log.push({ ts, type: 'POS', msg: `Limit switch confirmed. Position ${actual} reached.` });
      }
    }
  }

  return {
    ...s,
    reading: r,
    history: [...s.history, { time: ts, H1: r.h1, H2: r.h2 }].slice(-MAX_POINTS),
    command, actual, moving, movingTicks, fault, rule, reason,
    lastTs: ts,
    log: [...log, ...s.log].slice(0, 40),
  };
}

function initialState(now = new Date()) {
  return {
    reading: initialReading(), history: [], command: 'B', actual: 'B', moving: false, movingTicks: 0,
    sensorFault: false, stuck: false, fault: null, rule: 'K4', reason: 'Starting in demo mode.',
    lastTs: fmt(now), thr: { ...DEMO_THRESHOLDS },
    log: [{ ts: fmt(now), type: 'INFO', msg: 'Demo mode started. Data is simulated and not read from a device.' }],
  };
}

// Pre-fills history so the chart is never empty on first open.
function seededState() {
  const now = new Date();
  let s = initialState(now);
  for (let i = SEED_POINTS - 1; i >= 0; i--) s = step(s, new Date(now.getTime() - i * TICK_MS));
  s.log = [{ ts: fmt(now), type: 'INFO', msg: 'Demo mode started. Data is simulated and not read from a device.' }];
  return s;
}

const badge = (tone, text) => `<span class="badge badge-${tone}"><i></i>${esc(text)}</span>`;
const LOG_TONE = { CMD: 'tone-cyan', POS: 'tone-leaf', ALARM: 'tone-alarm', INFO: 'tone-muted' };

let state = null;
let timer = null;
let paused = false;

function render() {
  const { reading, thr, command, actual, moving, rule, reason, history, log, fault, lastTs, sensorFault } = state;
  const h1Ok = reading.h1 >= thr.h1Min;
  const h2Status = reading.h2 <= thr.hMin ? ['info', 'Needs water']
    : reading.h2 >= thr.hMax ? ['warn', 'Field full'] : ['ok', 'Within target range'];

  $('h1-value').innerHTML = `${reading.h1.toFixed(1)}<span class="unit">cm</span>`;
  $('h1-status').innerHTML = h1Ok ? badge('ok', 'Water available') : badge('warn', 'Below H1 Min');
  $('h2-value').innerHTML = `${reading.h2.toFixed(1)}<span class="unit">cm</span>`;
  $('h2-status').innerHTML = badge(h2Status[0], h2Status[1]);

  for (const p of ['A', 'B']) {
    const el = $(`pos-${p}`);
    el.classList.toggle('active', actual === p);
    el.querySelector('.pos-note').textContent = actual === p ? 'Actual position' : '\u00A0';
  }
  $('command-text').innerHTML = `Command <span class="mono">${command}</span> · actuator ${moving ? 'moving (simulated)' : 'idle (simulated)'}`;

  $('history-meta').textContent = `Last ${history.length} readings · cm · updated ${lastTs}`;
  drawLineChart($('chart'), history);

  const sensorTone = sensorFault ? 'fault' : 'ok';
  const sensorText = sensorFault ? 'Invalid' : 'Simulated, valid';
  $('system-status').innerHTML = [
    ['ESP32 connection', badge('muted', 'Not connected (demo)')],
    ['Sensor H1', badge(sensorTone, sensorText)],
    ['Sensor H2', badge(sensorTone, sensorText)],
    ['Limit switch A / B', fault?.kind === 'position' ? badge('fault', 'Not confirmed') : badge('muted', 'Simulated')],
    ['Communication', badge('muted', 'Demo, no telemetry')],
  ].map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('');
  $('decision').textContent = `Last decision (${rule}): ${reason}`;

  $('fault-slot').innerHTML = fault ? `
    <div class="alert-fault" role="alert">
      <p><strong>K5 fault:</strong> ${esc(fault.msg)} Actuator is stopped in simulation only; no physical gate is moved.</p>
      <button type="button" class="btn btn-danger" data-action="clear-fault">Clear fault</button>
    </div>` : '';

  $('rules').innerHTML = RULES.map((r) => `
    <li class="${rule === r.id ? 'rule-active' : ''}">
      <span class="rule-id mono">${r.id}</span>
      <span class="rule-label">${esc(r.label)}</span>
      <span class="rule-action">→ ${esc(r.action)}</span>
      ${rule === r.id ? badge(r.id === 'K5' ? 'fault' : 'info', 'active') : ''}
    </li>`).join('');

  $('thr-current').textContent = `Current demo placeholders: H1 Min ${thr.h1Min} · HMin ${thr.hMin} · HMax ${thr.hMax} cm. Not field-calibrated.`;
  $('log').innerHTML = log.map((e) => `
    <li><span class="mono muted">${esc(e.ts)}</span><span class="mono log-type ${LOG_TONE[e.type]}">${e.type}</span><span>${esc(e.msg)}</span></li>`).join('');
  $('pause-btn').textContent = paused ? 'Resume simulation' : 'Pause simulation';
}

function addLog(type, msg) {
  state.log = [{ ts: fmt(new Date()), type, msg }, ...state.log].slice(0, 40);
}

function startTimer() {
  clearInterval(timer);
  timer = setInterval(() => { state = step(state); render(); }, TICK_MS);
}

function onThresholdSubmit(e) {
  e.preventDefault();
  const next = { h1Min: Number($('h1min').value), hMin: Number($('hmin').value), hMax: Number($('hmax').value) };
  const err = $('thr-error');
  if (![$('h1min').value, $('hmin').value, $('hmax').value].every((v) => v !== '') || !thresholdsValid(next)) {
    err.textContent = 'Check the values: all must be 0 or higher, and HMin must be lower than HMax.';
    err.hidden = false;
    return;
  }
  err.hidden = true;
  state.thr = next;
  addLog('INFO', `Thresholds updated: H1 Min ${next.h1Min} cm, HMin ${next.hMin} cm, HMax ${next.hMax} cm.`);
  e.target.reset();
  render();
}

function onAction(action) {
  if (action === 'pause') {
    paused = !paused;
    if (paused) clearInterval(timer); else startTimer();
  } else if (action === 'inject-sensor') {
    state.sensorFault = true;
    addLog('INFO', 'Demo: sensor fault injected. No hardware affected.');
  } else if (action === 'inject-stuck') {
    state.stuck = true;
    addLog('INFO', 'Demo: stuck actuator simulated. No hardware affected.');
  } else if (action === 'clear-fault') {
    state = { ...state, fault: null, sensorFault: false, stuck: false, moving: state.command !== state.actual, movingTicks: 0 };
    addLog('INFO', 'Demo fault cleared. Simulation resumed.');
  }
  render();
}

export function initDashboard() {
  state = seededState();
  render();
  startTimer();
  $('threshold-form').addEventListener('submit', onThresholdSubmit);
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (btn) onAction(btn.dataset.action);
  });
}
