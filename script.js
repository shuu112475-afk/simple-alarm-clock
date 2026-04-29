const currentTimeEl = document.getElementById('currentTime');
const currentDateEl = document.getElementById('currentDate');
const alarmTimeInput = document.getElementById('alarmTime');
const addAlarmBtn = document.getElementById('addAlarmBtn');
const alarmList = document.getElementById('alarmList');
const ringOverlay = document.getElementById('ringOverlay');
const ringTimeEl = document.getElementById('ringTime');
const stopBtn = document.getElementById('stopBtn');

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];
let alarms = [];
let ringingAlarmId = null;
let audioCtx = null;
let gainNode = null;

function pad(n) {
  return String(n).padStart(2, '0');
}

function tick() {
  const now = new Date();
  const h = pad(now.getHours());
  const m = pad(now.getMinutes());
  const s = pad(now.getSeconds());
  currentTimeEl.textContent = `${h}:${m}:${s}`;

  const day = DAYS[now.getDay()];
  currentDateEl.textContent =
    `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 (${day})`;

  const hm = `${h}:${m}`;
  if (s === '00') {
    alarms.forEach(alarm => {
      if (alarm.enabled && alarm.time === hm && ringingAlarmId === null) {
        triggerAlarm(alarm);
      }
    });
  }
}

function addAlarm() {
  const time = alarmTimeInput.value;
  if (!time) return;

  const id = Date.now();
  alarms.push({ id, time, enabled: true });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  renderAlarms();
  alarmTimeInput.value = '';
}

function deleteAlarm(id) {
  alarms = alarms.filter(a => a.id !== id);
  renderAlarms();
}

function toggleAlarm(id) {
  const alarm = alarms.find(a => a.id === id);
  if (alarm) alarm.enabled = !alarm.enabled;
  renderAlarms();
}

function renderAlarms() {
  alarmList.innerHTML = '';
  if (alarms.length === 0) {
    alarmList.innerHTML = '<li class="empty-state">アラームがありません</li>';
    return;
  }
  alarms.forEach(alarm => {
    const li = document.createElement('li');
    li.className = `alarm-item ${alarm.enabled ? 'active' : 'inactive'}`;
    li.innerHTML = `
      <div class="alarm-item-left">
        <span class="alarm-item-time">${alarm.time}</span>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} data-id="${alarm.id}">
          <span class="toggle-slider"></span>
        </label>
        <button class="btn btn-delete" data-id="${alarm.id}">✕</button>
      </div>
    `;
    alarmList.appendChild(li);
  });

  alarmList.querySelectorAll('.toggle input').forEach(cb => {
    cb.addEventListener('change', () => toggleAlarm(Number(cb.dataset.id)));
  });
  alarmList.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => deleteAlarm(Number(btn.dataset.id)));
  });
}

function triggerAlarm(alarm) {
  ringingAlarmId = alarm.id;
  ringTimeEl.textContent = alarm.time;
  ringOverlay.classList.add('show');
  startBeep();
}

function stopAlarm() {
  ringingAlarmId = null;
  ringOverlay.classList.remove('show');
  stopBeep();
}

function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  gainNode = audioCtx.createGain();
  gainNode.gain.value = 0.4;
  gainNode.connect(audioCtx.destination);

  function beepOnce() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.setValueAtTime(1100, audioCtx.currentTime + 0.15);
    osc.connect(gainNode);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.3);
    osc.onended = () => {
      if (audioCtx) setTimeout(beepOnce, 600);
    };
  }
  beepOnce();
}

function stopBeep() {
  if (audioCtx) {
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    audioCtx.close();
    audioCtx = null;
    gainNode = null;
  }
}

addAlarmBtn.addEventListener('click', addAlarm);
alarmTimeInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addAlarm();
});
stopBtn.addEventListener('click', stopAlarm);

setInterval(tick, 1000);
tick();
renderAlarms();
