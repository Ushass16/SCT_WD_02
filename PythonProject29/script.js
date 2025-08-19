/**
 * Stopwatch Web App
 * - High-precision timing using performance.now()
 * - Start/Pause, Reset, Lap tracking
 * - Keyboard shortcuts: Space (start/pause), L (lap), R (reset), C (clear laps)
 * - CSV export for laps
 */

const timeEl = document.getElementById("time");
const startPauseBtn = document.getElementById("startPauseBtn");
const lapBtn = document.getElementById("lapBtn");
const resetBtn = document.getElementById("resetBtn");

const lapsEl = document.getElementById("laps");
const noLapsEl = document.getElementById("noLaps");
const clearLapsBtn = document.getElementById("clearLapsBtn");
const exportBtn = document.getElementById("exportBtn");

let startTime = 0;          // performance.now() at (re)start
let accumulated = 0;        // total ms before current run
let rafId = null;           // requestAnimationFrame ID
let running = false;

const laps = [];            // { index, splitMs, totalMs }

/* ---------- Utils ---------- */
function format(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.floor(ms % 1000);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`;
}

function currentElapsed() {
  return running ? accumulated + (performance.now() - startTime) : accumulated;
}

function setUIRunningState(isRunning) {
  running = isRunning;
  startPauseBtn.textContent = isRunning ? "Pause" : (accumulated ? "Resume" : "Start");
  startPauseBtn.setAttribute("aria-pressed", String(isRunning));
  lapBtn.disabled = !isRunning;
  resetBtn.disabled = !accumulated && !isRunning;
}

/* ---------- Core loop ---------- */
function tick() {
  timeEl.textContent = format(currentElapsed());
  rafId = requestAnimationFrame(tick);
}

/* ---------- Controls ---------- */
function start() {
  if (running) return;
  startTime = performance.now();
  setUIRunningState(true);
  tick();
}

function pause() {
  if (!running) return;
  accumulated += performance.now() - startTime;
  setUIRunningState(false);
  cancelAnimationFrame(rafId);
  timeEl.textContent = format(accumulated);
}

function toggleStartPause() {
  running ? pause() : start();
}

function reset() {
  cancelAnimationFrame(rafId);
  startTime = 0;
  accumulated = 0;
  setUIRunningState(false);
  timeEl.textContent = "00:00.000";
  clearLaps();
}

function addLap() {
  const total = currentElapsed();
  const prevTotal = laps.length ? laps[laps.length - 1].totalMs : 0;
  const split = total - prevTotal;

  const lap = {
    index: laps.length + 1,
    splitMs: split,
    totalMs: total
  };
  laps.push(lap);
  renderLaps();
}

function clearLaps() {
  laps.length = 0;
  renderLaps();
}

/* ---------- Rendering ---------- */
function renderLaps() {
  lapsEl.innerHTML = "";
  if (!laps.length) {
    noLapsEl.style.display = "block";
    clearLapsBtn.disabled = true;
    exportBtn.disabled = true;
    return;
  }
  noLapsEl.style.display = "none";
  clearLapsBtn.disabled = false;
  exportBtn.disabled = false;

  // Newest on top
  const list = [...laps].reverse();
  list.forEach(lap => {
    const li = document.createElement("li");

    const idx = document.createElement("div");
    idx.className = "idx";
    idx.textContent = `#${lap.index}`;

    const split = document.createElement("div");
    split.className = "split";
    split.textContent = format(lap.splitMs);

    const total = document.createElement("div");
    total.className = "total";
    total.textContent = format(lap.totalMs);

    li.appendChild(idx);
    li.appendChild(split);
    li.appendChild(total);
    lapsEl.appendChild(li);
  });
}

/* ---------- Export ---------- */
function exportCSV() {
  if (!laps.length) return;
  const rows = [["Lap", "Split", "Total"]].concat(
    laps.map(l => [l.index, format(l.splitMs), format(l.totalMs)])
  );
  const csv = rows.map(r => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "laps.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------- Events ---------- */
startPauseBtn.addEventListener("click", toggleStartPause);
lapBtn.addEventListener("click", addLap);
resetBtn.addEventListener("click", reset);
clearLapsBtn.addEventListener("click", clearLaps);
exportBtn.addEventListener("click", exportCSV);

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (e.code === "Space") {
    e.preventDefault();
    toggleStartPause();
  } else if (e.key.toLowerCase() === "l") {
    if (!lapBtn.disabled) addLap();
  } else if (e.key.toLowerCase() === "r") {
    reset();
  } else if (e.key.toLowerCase() === "c") {
    clearLaps();
  }
});

// Initialize UI
setUIRunningState(false);
renderLaps();
