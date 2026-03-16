// constants that set the grid
const CELL_SIZE = 24;
const CELL_GAP = 1;
const CELL_TOTAL = CELL_SIZE + CELL_GAP;

const STATE = { EMPTY: 0, WALL: 1, START: 2, END: 3, VISITED: 4, PATH: 5 };

const ALGO_NAMES = { astar: 'A* SEARCH', bfs: 'BFS', dfs: 'DFS' };
const SPEED_LABELS = ['', 'SLOW', 'SLOW+', 'NORMAL', 'FAST', 'TURBO'];
const SPEED_DELAYS = [0, 60, 30, 12, 4, 0];

let ROWS = 20, COLS = 30;
let grid = [];
let startCell = null, endCell = null;
let currentMode = 'wall';
let currentAlgo = 'astar';
let isMouseDown = false;
let isRunning = false;
let animFrames = [];
let canvas, ctx;

// intial set-up of the grid and canvas
window.addEventListener('load', () => {
  canvas = document.getElementById('grid-canvas');
  ctx = canvas.getContext('2d');
  initGrid();
  resizeCanvas();
  setDefaultStartEnd();
  drawGrid();
  bindEvents();
});

// resizing button
window.addEventListener('resize', () => {
  resizeCanvas();
  drawGrid();
});
// resize the canvas function
function resizeCanvas() {
  const wrap = document.querySelector('.grid-wrap');
  const wrapW = wrap.clientWidth - 32;
  const wrapH = wrap.clientHeight - 32;

  COLS = Math.max(10, Math.floor(wrapW / CELL_TOTAL));
  ROWS = Math.max(8, Math.floor(wrapH / CELL_TOTAL));

  canvas.width = COLS * CELL_TOTAL - CELL_GAP;
  canvas.height = ROWS * CELL_TOTAL - CELL_GAP;

  const oldGrid = grid;
  const oldRows = oldGrid.length;
  const oldCols = oldRows ? oldGrid[0].length : 0;

  grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      if (r < oldRows && c < oldCols) return oldGrid[r][c];
      return STATE.EMPTY;
    })
  );

  if (startCell && (startCell[0] >= ROWS || startCell[1] >= COLS)) startCell = null;
  if (endCell && (endCell[0] >= ROWS || endCell[1] >= COLS)) endCell = null;
  if (!startCell || !endCell) setDefaultStartEnd();
}
// generating empty array or grid 
function initGrid() {
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(STATE.EMPTY));
}
// setting the start and end default position
function setDefaultStartEnd() {
  if (!startCell) {
    startCell = [Math.floor(ROWS / 2), Math.floor(COLS * 0.15)];
  }
  if (!endCell) {
    endCell = [Math.floor(ROWS / 2), Math.floor(COLS * 0.85)];
  }
  grid[startCell[0]][startCell[1]] = STATE.START;
  grid[endCell[0]][endCell[1]] = STATE.END;
}
// the colors for wall, empty, start and end positions 
const COLORS = {
  [STATE.EMPTY]: '#0d1525',
  [STATE.WALL]: null,
  [STATE.START]: '#10b981',
  [STATE.END]: '#ef4444',
  [STATE.VISITED]: null,
  [STATE.PATH]: '#f59e0b',
};
// colors for path while algo is running
function cellColor(state) {
  switch (state) {
    case STATE.EMPTY:   return '#f1f5f9';
    case STATE.WALL:    return '#334155';
    case STATE.START:   return '#16a34a';
    case STATE.END:     return '#dc2626';
    case STATE.VISITED: return '#93c5fd';
    case STATE.PATH:    return '#f59e0b';
    default:            return '#f1f5f9';
  }
}

function drawCell(r, c, color, glowColor) {
  const x = c * CELL_TOTAL;
  const y = r * CELL_TOTAL;
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
  ctx.shadowBlur = 0;
}
// coloring the cells acc to algo run using above function
function drawGrid() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const state = grid[r][c];
      const color = cellColor(state, r, c);
      let glow = null;
      if (state === STATE.START) glow = '#10b981';
      if (state === STATE.END) glow = '#ef4444';
      if (state === STATE.PATH) glow = '#f59e0b';
      drawCell(r, c, color, glow);
    }
  }
}
// coloring start and end 
function drawSpecialNodes() {
  if (startCell) {
    const [r, c] = startCell;
    const x = c * CELL_TOTAL + CELL_SIZE / 2;
    const y = r * CELL_TOTAL + CELL_SIZE / 2;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Syne';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', x, y);
  }
  if (endCell) {
    const [r, c] = endCell;
    const x = c * CELL_TOTAL + CELL_SIZE / 2;
    const y = r * CELL_TOTAL + CELL_SIZE / 2;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Syne';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', x, y);
  }
}
// reset the grid option 
function fullRedraw() {
  drawGrid();
  drawSpecialNodes();
}

// setting the button options for A*, BFS & DFS
function bindEvents() {
  document.querySelectorAll('.algo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRunning) return;
      document.querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentAlgo = btn.dataset.algo;
      document.getElementById('algo-display').textContent = ALGO_NAMES[currentAlgo];
    });
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentMode = btn.dataset.mode;
    });
  });

  const speedSlider = document.getElementById('speed-slider');
  speedSlider.addEventListener('input', () => {
    document.getElementById('speed-display').textContent = SPEED_LABELS[speedSlider.value];
  });

  canvas.addEventListener('mousedown', e => {
    if (isRunning) return;
    isMouseDown = true;
    handleCellInteraction(e);
  });
  canvas.addEventListener('mousemove', e => {
    if (!isMouseDown || isRunning) return;
    handleCellInteraction(e);
  });
  document.addEventListener('mouseup', () => { isMouseDown = false; });

  canvas.addEventListener('touchstart', e => {
    if (isRunning) return;
    e.preventDefault();
    isMouseDown = true;
    handleCellInteraction(e.touches[0]);
  });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!isMouseDown || isRunning) return;
    handleCellInteraction(e.touches[0]);
  });
  document.addEventListener('touchend', () => { isMouseDown = false; });

  document.getElementById('run-btn').addEventListener('click', runAlgorithm);
  document.getElementById('clear-path-btn').addEventListener('click', clearPath);
  document.getElementById('clear-all-btn').addEventListener('click', clearAll);
  document.getElementById('maze-btn').addEventListener('click', generateMaze);
  document.getElementById('random-btn').addEventListener('click', randomWalls);
}

function getCellFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;
  const c = Math.floor(x / CELL_TOTAL);
  const r = Math.floor(y / CELL_TOTAL);
  if (r >= 0 && r < ROWS && c >= 0 && c < COLS) return [r, c];
  return null;
}

function handleCellInteraction(e) {
  const cell = getCellFromEvent(e);
  if (!cell) return;
  const [r, c] = cell;

  const current = grid[r][c];

  if (currentMode === 'wall') {
    if (current === STATE.EMPTY) {
      grid[r][c] = STATE.WALL;
    }
  } else if (currentMode === 'erase') {
    if (current === STATE.WALL || current === STATE.VISITED || current === STATE.PATH) {
      grid[r][c] = STATE.EMPTY;
    }
    if (startCell && startCell[0] === r && startCell[1] === c) {
      grid[r][c] = STATE.EMPTY;
      startCell = null;
    }
    if (endCell && endCell[0] === r && endCell[1] === c) {
      grid[r][c] = STATE.EMPTY;
      endCell = null;
    }
  } else if (currentMode === 'start') {
    if (endCell && endCell[0] === r && endCell[1] === c) return;
    if (startCell) grid[startCell[0]][startCell[1]] = STATE.EMPTY;
    startCell = [r, c];
    grid[r][c] = STATE.START;
  } else if (currentMode === 'end') {
    if (startCell && startCell[0] === r && startCell[1] === c) return;
    if (endCell) grid[endCell[0]][endCell[1]] = STATE.EMPTY;
    endCell = [r, c];
    grid[r][c] = STATE.END;
  }

  fullRedraw();
}
// run algo execution
async function runAlgorithm() {
  if (isRunning) return;
  if (!startCell || !endCell) {
    setStatus('PLACE START AND END NODES FIRST', 'status-no-path');
    return;
  }

  clearPath();

  const speed = parseInt(document.getElementById('speed-slider').value);
  const delay = SPEED_DELAYS[speed];

  isRunning = true;
  document.getElementById('run-btn').classList.add('running');
  document.getElementById('run-btn').querySelector('span:last-child').textContent = 'RUNNING...';
  setStatus('EXPLORING GRID...', 'status-running');

  const t0 = performance.now();

  const rawGrid = grid.map(row => row.map(v =>
    (v === STATE.WALL) ? 1 : 0
  ));

  try {
    const response = await fetch('/solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grid: rawGrid,
        start: startCell,
        end: endCell,
        algorithm: currentAlgo,
      })
    });

    const data = await response.json();
    const elapsed = ((performance.now() - t0) / 1000).toFixed(3);

    await animateVisited(data.visited, delay);

    if (data.path && data.path.length > 0) {
      await animatePath(data.path, delay);
      setStatus(`PATH FOUND ✓  ${data.path_length} NODES  ${elapsed}s`, 'status-done');
    } else {
      setStatus('NO PATH EXISTS  ✗', 'status-no-path');
    }

    document.getElementById('visited-count').textContent = data.visited_count;
    document.getElementById('path-count').textContent = data.path_length || 0;
    document.getElementById('time-val').textContent = elapsed + 's';

  } catch (err) {
    setStatus('ERROR: ' + err.message, 'status-no-path');
  }

  isRunning = false;
  document.getElementById('run-btn').classList.remove('running');
  document.getElementById('run-btn').querySelector('span:last-child').textContent = 'RUN ALGORITHM';
}

function animateVisited(visited, delay) {
  return new Promise(resolve => {
    if (!visited.length) { resolve(); return; }

    let i = 0;
    const batchSize = delay === 0 ? visited.length : 1;

    function step() {
      const end = Math.min(i + batchSize, visited.length);
      for (; i < end; i++) {
        const [r, c] = visited[i];
        if (grid[r][c] === STATE.EMPTY) {
          grid[r][c] = STATE.VISITED;
        animateCell(r, c, '#93c5fd', null);
        }
      }
      drawSpecialNodes();

      if (i < visited.length) {
        if (delay === 0) {
          requestAnimationFrame(step);
        } else {
          setTimeout(() => requestAnimationFrame(step), delay);
        }
      } else {
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function animatePath(path, delay) {
  return new Promise(resolve => {
    if (!path.length) { resolve(); return; }

    let i = 0;
    const pathDelay = Math.max(delay * 2, 15);

    function step() {
      const [r, c] = path[i];
      grid[r][c] = STATE.PATH;
      drawCell(r, c, '#f59e0b', '#f59e0b');
      drawSpecialNodes();
      i++;
      if (i < path.length) {
        setTimeout(() => requestAnimationFrame(step), pathDelay);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function animateCell(r, c, color, glow) {
  drawCell(r, c, color, glow);
}
// clear , resetting maze
function clearPath() {
  cancelAnimations();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === STATE.VISITED || grid[r][c] === STATE.PATH) {
        grid[r][c] = STATE.EMPTY;
      }
    }
  }
  fullRedraw();
  setStatus('SELECT MODE → DRAW → RUN', 'status-idle');
}

function clearAll() {
  cancelAnimations();
  if (isRunning) {
    isRunning = false;
    document.getElementById('run-btn').classList.remove('running');
    document.getElementById('run-btn').querySelector('span:last-child').textContent = 'RUN ALGORITHM';
  }
  startCell = null;
  endCell = null;
  initGrid();
  setDefaultStartEnd();
  fullRedraw();
  document.getElementById('visited-count').textContent = '—';
  document.getElementById('path-count').textContent = '—';
  document.getElementById('time-val').textContent = '—';
  setStatus('GRID RESET', 'status-idle');
}

function cancelAnimations() {
  animFrames.forEach(clearTimeout);
  animFrames = [];
}
// for maze genration and random maze 
function generateMaze() {
  if (isRunning) return;
  clearAll();

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === STATE.EMPTY) {
        grid[r][c] = Math.random() < 0.32 ? STATE.WALL : STATE.EMPTY;
      }
    }
  }

  if (startCell) clearAround(startCell[0], startCell[1]);
  if (endCell) clearAround(endCell[0], endCell[1]);

  fullRedraw();
  setStatus('MAZE GENERATED — RUN AN ALGORITHM', 'status-idle');
}

function randomWalls() {
  if (isRunning) return;
  clearAll();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === STATE.EMPTY && Math.random() < 0.22) {
        grid[r][c] = STATE.WALL;
      }
    }
  }
  if (startCell) clearAround(startCell[0], startCell[1]);
  if (endCell) clearAround(endCell[0], endCell[1]);
  fullRedraw();
  setStatus('WALLS PLACED — RUN AN ALGORITHM', 'status-idle');
}

function clearAround(r, c) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
        if (grid[nr][nc] === STATE.WALL) grid[nr][nc] = STATE.EMPTY;
      }
    }
  }
}

function setStatus(msg, cls) {
  const el = document.getElementById('status-text');
  el.textContent = msg;
  el.className = cls;
}