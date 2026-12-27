const canvas = document.getElementById('bench');
const ctx = canvas.getContext('2d');
const angleSlider = document.getElementById('ray-angle');
const oxSlider = document.getElementById('ray-ox');
const oySlider = document.getElementById('ray-oy');
const angleVal = document.getElementById('angle-val');
const oxVal = document.getElementById('ox-val');
const oyVal = document.getElementById('oy-val');
const statusEl = document.getElementById('status');

let mirrors = [];
let rayAngle = 45;
let rayOrigin = { x: 100, y: 300 };
let dragging = null;

function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * devicePixelRatio;
  canvas.height = rect.height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  draw();
}
window.addEventListener('resize', resize);
setTimeout(resize, 50);

function addMirror() {
  const w = canvas.width / devicePixelRatio || 900;
  const h = canvas.height / devicePixelRatio || 600;
  mirrors.push({
    x1: w * 0.4, y1: h * 0.3,
    x2: w * 0.6, y2: h * 0.7,
    id: Date.now()
  });
  draw();
  statusEl.textContent = 'Mirror added. Drag the ends to move or rotate.';
}

document.getElementById('add-mirror').onclick = addMirror;
document.getElementById('clear-mirrors').onclick = () => {
  mirrors = [];
  draw();
  statusEl.textContent = 'Mirrors cleared.';
};

angleSlider.oninput = () => {
  rayAngle = +angleSlider.value;
  angleVal.textContent = rayAngle;
  draw();
};
oxSlider.oninput = () => {
  rayOrigin.x = +oxSlider.value;
  oxVal.textContent = rayOrigin.x;
  draw();
};
oySlider.oninput = () => {
  rayOrigin.y = +oySlider.value;
  oyVal.textContent = rayOrigin.y;
  draw();
};

function reflect(incident, normal) {
  const dot = incident.x * normal.x + incident.y * normal.y;
  return {
    x: incident.x - 2 * dot * normal.x,
    y: incident.y - 2 * dot * normal.y
  };
}

function normalize(v) {
  const len = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / len, y: v.y / len };
}

function lineIntersect(p1, d1, p2, p3) {
  const r = d1;
  const s = { x: p3.x - p2.x, y: p3.y - p2.y };
  const denom = r.x * s.y - r.y * s.x;
  if (Math.abs(denom) < 1e-8) return null;
  const t = ((p2.x - p1.x) * s.y - (p2.y - p1.y) * s.x) / denom;
  const u = ((p2.x - p1.x) * r.y - (p2.y - p1.y) * r.x) / denom;
  if (t > 0.01 && u >= 0 && u <= 1) {
    return { t, x: p1.x + t * r.x, y: p1.y + t * r.y };
  }
  return null;
}

function traceRay() {
  const rad = rayAngle * Math.PI / 180;
  let dir = { x: Math.cos(rad), y: Math.sin(rad) };
  let pos = { ...rayOrigin };
  const path = [{ ...pos }];
  const maxBounces = 8;
  for (let b = 0; b < maxBounces; b++) {
    let closest = null;
    let hitMirror = null;
    for (const m of mirrors) {
      const hit = lineIntersect(pos, dir, { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 });
      if (hit && (!closest || hit.t < closest.t)) {
        closest = hit;
        hitMirror = m;
      }
    }
    if (!closest) {
      path.push({ x: pos.x + dir.x * 2000, y: pos.y + dir.y * 2000 });
      break;
    }
    path.push({ x: closest.x, y: closest.y });
    const mx = hitMirror.x2 - hitMirror.x1;
    const my = hitMirror.y2 - hitMirror.y1;
    let normal = normalize({ x: -my, y: mx });
    const toward = { x: dir.x, y: dir.y };
    if (normal.x * toward.x + normal.y * toward.y > 0) {
      normal = { x: -normal.x, y: -normal.y };
    }
    dir = reflect(dir, normal);
    pos = { x: closest.x + dir.x * 0.5, y: closest.y + dir.y * 0.5 };
  }
  return path;
}

function draw() {
  const w = canvas.width / devicePixelRatio || 900;
  const h = canvas.height / devicePixelRatio || 600;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#fafbfc';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e8edf2';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 50) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 50) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  ctx.strokeStyle = '#2c5282';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const m of mirrors) {
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
    ctx.fillStyle = '#2c5282';
    ctx.beginPath();
    ctx.arc(m.x1, m.y1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(m.x2, m.y2, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const path = traceRay();
  ctx.strokeStyle = '#c53030';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) {
    ctx.lineTo(path[i].x, path[i].y);
  }
  ctx.stroke();

  ctx.fillStyle = '#c53030';
  ctx.beginPath();
  ctx.arc(rayOrigin.x, rayOrigin.y, 6, 0, Math.PI * 2);
  ctx.fill();

  if (path.length > 1) {
    const dx = path[1].x - path[0].x;
    const dy = path[1].y - path[0].y;
    const len = Math.hypot(dx, dy) || 1;
    const ax = path[0].x + dx / len * 40;
    const ay = path[0].y + dy / len * 40;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    const ang = Math.atan2(dy, dx);
    ctx.lineTo(ax - 10 * Math.cos(ang - 0.4), ay - 10 * Math.sin(ang - 0.4));
    ctx.lineTo(ax - 10 * Math.cos(ang + 0.4), ay - 10 * Math.sin(ang + 0.4));
    ctx.closePath();
    ctx.fill();
  }
}

canvas.onmousedown = (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  for (const m of mirrors) {
    if (Math.hypot(x - m.x1, y - m.y1) < 12) {
      dragging = { mirror: m, end: 1 };
      return;
    }
    if (Math.hypot(x - m.x2, y - m.y2) < 12) {
      dragging = { mirror: m, end: 2 };
      return;
    }
    const mx = (m.x1 + m.x2) / 2;
    const my = (m.y1 + m.y2) / 2;
    if (Math.hypot(x - mx, y - my) < 20) {
      dragging = { mirror: m, end: 0, ox: x - mx, oy: y - my };
      return;
    }
  }
};

canvas.onmousemove = (e) => {
  if (!dragging) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const m = dragging.mirror;
  if (dragging.end === 1) {
    m.x1 = x; m.y1 = y;
  } else if (dragging.end === 2) {
    m.x2 = x; m.y2 = y;
  } else {
    const mx = (m.x1 + m.x2) / 2;
    const my = (m.y1 + m.y2) / 2;
    const dx = x - dragging.ox - mx;
    const dy = y - dragging.oy - my;
    m.x1 += dx; m.y1 += dy;
    m.x2 += dx; m.y2 += dy;
    dragging.ox = x - (m.x1 + m.x2) / 2;
    dragging.oy = y - (m.y1 + m.y2) / 2;
  }
  draw();
};

canvas.onmouseup = () => { dragging = null; };
canvas.onmouseleave = () => { dragging = null; };

function saveSetup() {
  const data = { mirrors, rayAngle, rayOrigin };
  localStorage.setItem('lantern-mirror-setup', JSON.stringify(data));
  statusEl.textContent = 'Setup saved in this browser.';
}
function loadSetup() {
  const raw = localStorage.getItem('lantern-mirror-setup');
  if (!raw) { statusEl.textContent = 'No saved setup found.'; return; }
  try {
    const data = JSON.parse(raw);
    mirrors = data.mirrors || [];
    rayAngle = data.rayAngle ?? 45;
    rayOrigin = data.rayOrigin || { x: 100, y: 300 };
    angleSlider.value = rayAngle;
    angleVal.textContent = rayAngle;
    oxSlider.value = rayOrigin.x;
    oySlider.value = rayOrigin.y;
    oxVal.textContent = rayOrigin.x;
    oyVal.textContent = rayOrigin.y;
    draw();
    statusEl.textContent = 'Setup loaded.';
  } catch {
    statusEl.textContent = 'Could not load setup.';
  }
}
document.getElementById('save-setup').onclick = saveSetup;
document.getElementById('load-setup').onclick = loadSetup;

addMirror();
draw();
