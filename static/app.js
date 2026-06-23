const gridEl = document.getElementById("grid");
const axisXEl = document.getElementById("axisX");
const axisYEl = document.getElementById("axisY");
const linksSvg = document.getElementById("links");

const zoom = document.getElementById("zoom");
const zoomVal = document.getElementById("zoomVal");

const gridOpacity = document.getElementById("gridOpacity");
const gridOpacityVal = document.getElementById("gridOpacityVal");

const cellSize = document.getElementById("cellSize");
const cellSizeVal = document.getElementById("cellSizeVal");

const finishPathBtn = document.getElementById("finishPath");
const clearPathsBtn = document.getElementById("clearPaths");

const mapImg = document.getElementById("mapImg");

let savedPaths = [];     // array of paths, each path = [{c,r,x,y}]
let currentPath = [];    // in-progress path

function setCSSVar(name, val) {
  document.documentElement.style.setProperty(name, val);
}

function getCellPx() {
  return parseInt(getComputedStyle(document.documentElement).getPropertyValue("--cell"), 10);
}

function getBoardSize() {
  const content = document.getElementById("content");
  const W = parseInt(content.style.width || content.offsetWidth, 10);
  const H = parseInt(content.style.height || content.offsetHeight, 10);
  return { W, H };
}

function setSvgSize() {
  const { W, H } = getBoardSize();
  linksSvg.setAttribute("width", String(W));
  linksSvg.setAttribute("height", String(H));
  linksSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
}

function pointToStr(p) {
  return `${p.x},${p.y}`;
}

function renderLinks() {
  // Clear SVG
  while (linksSvg.firstChild) linksSvg.removeChild(linksSvg.firstChild);

  setSvgSize();

  // Helper to draw a polyline
  const drawPolyline = (pts, dashed=false) => {
    if (pts.length < 2) return;

    const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    pl.setAttribute("fill", "none");
    pl.setAttribute("stroke", "rgba(255,255,255,0.9)");
    pl.setAttribute("stroke-width", "3");
    pl.setAttribute("stroke-linejoin", "round");
    pl.setAttribute("stroke-linecap", "round");
    if (dashed) pl.setAttribute("stroke-dasharray", "8 8");

    pl.setAttribute("points", pts.map(pointToStr).join(" "));
    linksSvg.appendChild(pl);

    // Add small node circles
    for (const p of pts) {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", String(p.x));
      c.setAttribute("cy", String(p.y));
      c.setAttribute("r", "5");
      c.setAttribute("fill", "rgba(255,255,255,0.95)");
      c.setAttribute("stroke", "rgba(0,0,0,0.35)");
      c.setAttribute("stroke-width", "2");
      linksSvg.appendChild(c);
    }
  };

  // Draw saved paths
  for (const path of savedPaths) drawPolyline(path, false);

  // Draw current path as dashed
  drawPolyline(currentPath, true);
}

function clearSelectedHighlights() {
  const selected = gridEl.querySelectorAll(".cell.selected");
  selected.forEach(el => el.classList.remove("selected"));
}

function highlightCurrent() {
  clearSelectedHighlights();
  for (const p of currentPath) {
    const sel = gridEl.querySelector(`.cell[data-c="${p.c}"][data-r="${p.r}"]`);
    if (sel) sel.classList.add("selected");
  }
}

function addPointFromCell(cellDiv) {
  const c = parseInt(cellDiv.dataset.c, 10);
  const r = parseInt(cellDiv.dataset.r, 10);
  const cell = getCellPx();

  const x = c * cell + cell / 2;
  const y = r * cell + cell / 2;

  // Avoid immediate duplicates
  const last = currentPath[currentPath.length - 1];
  if (last && last.c === c && last.r === r) return;

  currentPath.push({ c, r, x, y });
  highlightCurrent();
  renderLinks();
}

function undoLastPoint() {
  if (currentPath.length === 0) return;
  currentPath.pop();
  highlightCurrent();
  renderLinks();
}

function cancelCurrentPath() {
  currentPath = [];
  highlightCurrent();
  renderLinks();
}

function finishCurrentPath() {
  if (currentPath.length < 2) return; // must connect 2+ cells
  savedPaths.push([...currentPath]);
  currentPath = [];
  highlightCurrent();
  renderLinks();
}

function clearAllPaths() {
  savedPaths = [];
  currentPath = [];
  highlightCurrent();
  renderLinks();
}

function buildGrid() {
  gridEl.innerHTML = "";
  axisXEl.innerHTML = "";
  axisYEl.innerHTML = "";

  const { W, H } = getBoardSize();
  const cell = getCellPx();

  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);

  // Axis X ticks
  for (let c = 0; c < cols; c++) {
    const t = document.createElement("div");
    t.className = "tick-x";
    t.style.width = `${cell}px`;
    t.textContent = c;
    axisXEl.appendChild(t);
  }

  // Axis Y ticks
  for (let r = 0; r < rows; r++) {
    const t = document.createElement("div");
    t.className = "tick-y";
    t.style.height = `${cell}px`;
    t.textContent = r;
    axisYEl.appendChild(t);
  }

  // Cells
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellDiv = document.createElement("div");
      cellDiv.className = "cell";
      cellDiv.style.left = `${c * cell}px`;
      cellDiv.style.top = `${r * cell}px`;
      cellDiv.style.width = `${cell}px`;
      cellDiv.style.height = `${cell}px`;
      cellDiv.textContent = `(${c}, ${r})`;
      cellDiv.dataset.c = String(c);
      cellDiv.dataset.r = String(r);
      gridEl.appendChild(cellDiv);
    }
  }

  // Re-apply highlights after rebuild
  highlightCurrent();
  renderLinks();
}

function sizeBoardToImage() {
  const content = document.getElementById("content");
  const w = mapImg.naturalWidth;
  const h = mapImg.naturalHeight;
  if (!w || !h) return;

  content.style.width = `${w}px`;
  content.style.height = `${h}px`;

  buildGrid();
}

// Controls
zoom.addEventListener("input", () => {
  const v = parseFloat(zoom.value);
  setCSSVar("--zoom", v);
  zoomVal.textContent = `${v.toFixed(2)}×`;
});

gridOpacity.addEventListener("input", () => {
  const v = parseFloat(gridOpacity.value);
  setCSSVar("--gridOpacity", v);
  gridOpacityVal.textContent = v.toFixed(2);
});

cellSize.addEventListener("input", () => {
  const v = parseInt(cellSize.value, 10);
  setCSSVar("--cell", `${v}px`);
  cellSizeVal.textContent = `${v}px`;
  buildGrid();
});

// Click-to-connect (event delegation)
gridEl.addEventListener("click", (e) => {
  const cellDiv = e.target.closest(".cell");
  if (!cellDiv) return;
  addPointFromCell(cellDiv);
});

// Buttons
finishPathBtn.addEventListener("click", () => finishCurrentPath());
clearPathsBtn.addEventListener("click", () => clearAllPaths());

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  // avoid interfering with sliders/buttons focus weirdness
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON")) {
    // allow Enter even if focus is button
    if (e.key !== "Enter") return;
  }

  if (e.key === "Enter") {
    e.preventDefault();
    finishCurrentPath();
  } else if (e.key === "Backspace") {
    e.preventDefault();
    undoLastPoint();
  } else if (e.key === "Escape") {
    e.preventDefault();
    cancelCurrentPath();
  }
});

// Init
(function init() {
  setCSSVar("--zoom", parseFloat(zoom.value));
  setCSSVar("--gridOpacity", parseFloat(gridOpacity.value));
  setCSSVar("--cell", `${parseInt(cellSize.value, 10)}px`);

  zoomVal.textContent = `${parseFloat(zoom.value).toFixed(2)}×`;
  gridOpacityVal.textContent = parseFloat(gridOpacity.value).toFixed(2);
  cellSizeVal.textContent = `${parseInt(cellSize.value, 10)}px`;

  mapImg.addEventListener("load", () => {
    sizeBoardToImage();
  });

  if (mapImg.complete) {
    sizeBoardToImage();
  }

  window.addEventListener("resize", () => {
    buildGrid();
  });
})();
