// Boot, input and the one loop. The game is a fixed 960x480 logical frame scaled by CSS, so the
// screenshots and the play window show the same layout. ?shot=cover|scan|end draws one staged
// frame synchronously and sets window.__shotReady for the capture tool.
import { W, H } from './theme.js';
import { NODES } from './map.js';
import { createWorld, reset, travel } from './world.js';
import { draw } from './render.js';
import { stage } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const w = createWorld();
window.__state = w;

function pointTo(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function nearest(point) {
  let best = null;
  let bestDistance = 28;
  for (const node of NODES) {
    const distance = Math.hypot(node.x - point.x, node.y - point.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = node;
    }
  }
  return best;
}

let noteTimer = 0;
function flash(message) {
  w.note = message;
  window.clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => { w.note = ''; }, 1800);
}

canvas.addEventListener('click', (event) => {
  if (w.phase !== 'play') {
    reset(w);
    return;
  }
  if (w.card) {
    w.card = null;
    return;
  }
  const node = nearest(pointTo(event));
  if (!node) return;
  const result = travel(w, node.id);
  if (!result.ok) flash(result.reason);
});

canvas.addEventListener('mousemove', (event) => {
  const node = nearest(pointTo(event));
  w.hover = node ? node.id : null;
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'r' || event.key === 'R') reset(w);
  else if (event.key === 'Escape' || event.key === ' ') w.card = null;
});

if (shot) {
  stage(w, shot);
  draw(ctx, w);
  window.__shotReady = true;
} else {
  const frame = () => {
    draw(ctx, w);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}
