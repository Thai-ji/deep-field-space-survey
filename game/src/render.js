// Every pixel of Deep Field: the chart on the left, the instrument panel on the right, the scan
// card over both. No image assets and no network: stars, lanes, rings and type are drawn here.
import { W, H, MAP_W, C, F } from './theme.js';
import { NODES, EDGES, byId, neighbors, costBetween, lightYears } from './map.js';
import { FUEL_MAX, QUOTA } from './world.js';

// A fixed star field, the same every run and every screenshot.
const STARS = (() => {
  let seed = 20261207;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const out = [];
  for (let i = 0; i < 260; i += 1) {
    out.push({ x: next() * MAP_W, y: next() * H, r: 0.3 + next() * 1.2, a: 0.16 + next() * 0.5 });
  }
  return out;
})();

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function text(ctx, str, x, y, font, color, align = 'left', base = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(str, x, y);
}

export function draw(ctx, w) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.space;
  ctx.fillRect(0, 0, W, H);

  drawNebula(ctx);
  drawStars(ctx);
  drawLanes(ctx, w);
  drawTrail(ctx, w);
  drawNodes(ctx, w);
  if (w.phase === 'won' || w.phase === 'lost') {
    drawEnd(ctx, w);
    return;
  }
  drawShip(ctx, w);
  drawTitle(ctx);
  drawPanel(ctx, w);
  if (w.card) drawCard(ctx, w.card);
}

function drawTitle(ctx) {
  text(ctx, 'DEEP FIELD', 28, 46, F.brand, C.ink);
  text(ctx, 'SECTOR 7 · CLICK A LINKED STAR TO FLY', 28, 70, F.label, C.dim);
}

// Three soft clouds behind the chart, so the left half reads as sky and not as a black table.
// Fixed, faint, never interactive: no gameplay meaning is encoded here.
function drawNebula(ctx) {
  const clouds = [
    [250, 180, 260, '44, 86, 140', 0.16],
    [470, 320, 240, '96, 58, 138', 0.12],
    [120, 410, 220, '36, 110, 120', 0.09],
  ];
  for (const [x, y, r, rgb, alpha] of clouds) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, MAP_W, H);
  }
}

// The route already flown: a dotted wake along every lane in `trail`, behind the markers.
function drawTrail(ctx, w) {
  const trail = w.trail ?? [];
  ctx.fillStyle = 'rgba(150, 236, 255, 0.45)';
  for (let i = 1; i < trail.length; i += 1) {
    const a = byId(trail[i - 1]);
    const b = byId(trail[i]);
    const steps = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 10);
    for (let k = 1; k < steps; k += 1) {
      const t = k / steps;
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStars(ctx) {
  for (const s of STARS) {
    ctx.fillStyle = `rgba(220, 235, 255, ${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanes(ctx, w) {
  for (const [a, b] of EDGES) {
    const A = byId(a);
    const B = byId(b);
    const known = w.scanned.has(a) && w.scanned.has(b);
    ctx.save();
    ctx.strokeStyle = known ? C.laneHot : C.lane;
    ctx.lineWidth = 1;
    if (!known) ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawNodes(ctx, w) {
  for (const n of NODES) {
    const scanned = w.scanned.has(n.id);
    const here = w.at === n.id;
    const targeted = w.target === n.id || w.hover === n.id;

    if (targeted && !here) {
      ctx.strokeStyle = C.ring;
      ctx.lineWidth = 1;
      circle(ctx, n.x, n.y, 16);
    }

    if (n.id === 'relay' && !scanned) {
      // The one site off the chart: two dashed rings, no name.
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(111, 227, 255, 0.45)';
      ctx.lineWidth = 1;
      circle(ctx, n.x, n.y, 15);
      ctx.strokeStyle = 'rgba(111, 227, 255, 0.18)';
      circle(ctx, n.x, n.y, 23);
      ctx.restore();
      text(ctx, '?', n.x, n.y + 1, F.node, C.cyan, 'center', 'middle');
    }

    if (scanned) {
      ctx.fillStyle = C.amber;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.amberDeep;
      ctx.lineWidth = 1;
      circle(ctx, n.x, n.y, 11);
    } else if (n.id !== 'relay') {
      // Charted but not surveyed: an empty ring, no name yet on the instrument.
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = C.faint;
      ctx.lineWidth = 1;
      circle(ctx, n.x, n.y, 7);
      ctx.restore();
    }

    if (!(n.id === 'relay' && !scanned)) {
      const y = here ? n.y + 32 : n.y + 26;
      text(ctx, n.name, n.x, y, F.node, scanned ? C.ink : C.dim, 'center');
      if (scanned) text(ctx, n.kind, n.x, y + 18, F.label, C.dim, 'center');
    }
  }
}

function drawShip(ctx, w) {
  const n = byId(w.at);
  const d = w.dir ?? { x: 1, y: 0 };
  const len = Math.hypot(d.x, d.y) || 1;
  const angle = Math.atan2(d.y / len, d.x / len);
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.rotate(angle);
  // A thin halo, then a hull with a bright edge: at 768 px this must read as a ship, not a dot.
  ctx.strokeStyle = 'rgba(111, 227, 255, 0.3)';
  ctx.lineWidth = 1;
  circle(ctx, 0, 0, 14);
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-10, 8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -8);
  ctx.closePath();
  ctx.fillStyle = '#0a1626';
  ctx.fill();
  // A soft glow on the edge, then a bright rim: the hull survives the 0.8x sheet.
  ctx.shadowColor = 'rgba(111, 227, 255, 0.8)';
  ctx.shadowBlur = 6;
  ctx.strokeStyle = '#c8f6ff';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Two short fins off the tail: the silhouette reads as a craft, not a cursor.
  ctx.beginPath();
  ctx.moveTo(-6, 7);
  ctx.lineTo(-13, 12);
  ctx.moveTo(-6, -7);
  ctx.lineTo(-13, -12);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = C.cyan;
  ctx.beginPath();
  ctx.arc(4, 0, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPanel(ctx, w) {
  const x = 664;
  ctx.fillStyle = C.panel;
  ctx.fillRect(MAP_W, 0, W - MAP_W, H);
  ctx.strokeStyle = C.edge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MAP_W + 0.5, 0);
  ctx.lineTo(MAP_W + 0.5, H);
  ctx.stroke();

  text(ctx, 'FUEL', x, 42, F.label, C.dim);
  const fuel = String(Math.round(w.fuel));
  text(ctx, fuel, x, 110, F.num, C.amber);
  const fuelWidth = ctx.measureText(fuel).width;
  text(ctx, `/ ${FUEL_MAX}`, x + fuelWidth + 10, 110, F.numSmall, C.dim);

  text(ctx, 'TASK', x, 164, F.label, C.dim);
  const done = w.scans >= QUOTA;
  text(ctx, done ? 'RETURN TO KEPLER' : 'SURVEY 3 SITES', x, 194, F.task, C.ink);
  text(ctx, done ? 'DOCK TO FINISH' : `${w.scans} OF ${QUOTA} FOUND`, x, 220, F.label, C.dim);

  text(ctx, 'TARGET', x, 268, F.label, C.dim);
  const targetId = w.hover ?? w.target;
  const target = targetId ? byId(targetId) : null;
  if (target) {
    const cost = costBetween(w.at, target.id);
    const name = !w.scanned.has(target.id) && target.id === 'relay' ? 'UNKNOWN SIGNAL' : target.name;
    text(ctx, name, x, 298, F.task, C.amber);
    const meta = cost === null ? 'NO LANE' : `${lightYears(cost)} ly · ${cost} fuel`;
    text(ctx, meta, x, 324, F.body, cost === null ? C.danger : C.dim);
  } else {
    text(ctx, 'PICK A STAR', x, 298, F.task, C.dim);
    text(ctx, 'CLICK A LINKED SITE', x, 324, F.body, C.dim);
  }

  text(ctx, 'FINDS', x, 368, F.label, C.dim);
  if (w.log.length === 0) {
    text(ctx, 'NOTHING YET', x, 394, F.label, C.faint);
  } else {
    w.log.slice(0, 3).forEach((f, i) => {
      text(ctx, f.name, x, 394 + i * 24, F.label, C.ink);
      text(ctx, f.finds, x + 92, 394 + i * 24, F.label, C.dim);
    });
  }

  // No standing hint down here: it was noise at 768 px. The one hint lives under the title.
  if (w.note) text(ctx, w.note, x, 466, F.label, C.danger);
}

function drawCard(ctx, found) {
  ctx.fillStyle = C.shade;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = C.panel;
  ctx.fillRect(170, 80, 620, 320);
  ctx.strokeStyle = C.edge;
  ctx.lineWidth = 1;
  ctx.strokeRect(170.5, 80.5, 619, 319);

  text(ctx, 'SCAN COMPLETE', 190, 132, F.title, C.ink);
  ctx.strokeStyle = C.edge;
  ctx.beginPath();
  ctx.moveTo(190, 152);
  ctx.lineTo(770, 152);
  ctx.stroke();

  text(ctx, 'BEFORE', 200, 186, F.label, C.dim);
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = C.faint;
  ctx.lineWidth = 1;
  circle(ctx, 300, 252, 34);
  ctx.restore();
  text(ctx, '?', 300, 252, F.title, C.faint, 'center', 'middle');
  text(ctx, 'NO DATA', 300, 314, F.label, C.dim, 'center');

  ctx.strokeStyle = C.edge;
  ctx.beginPath();
  ctx.moveTo(470, 176);
  ctx.lineTo(470, 360);
  ctx.stroke();

  text(ctx, 'AFTER', 490, 186, F.label, C.dim);
  text(ctx, found.name, 490, 222, F.task, C.amber);
  text(ctx, found.kind, 490, 248, F.body, C.dim);
  text(ctx, found.finds, 490, 288, F.task, C.ink);
  text(ctx, `+${found.salvage} FUEL`, 490, 314, F.bodyBold, C.cyan);

  text(ctx, 'CLICK TO CONTINUE', 480, 372, F.label, C.dim, 'center');
}

function drawEnd(ctx, w) {
  // The end card is its own frame: the chart stays as a ghost, the panel steps out.
  ctx.fillStyle = 'rgba(5, 7, 12, 0.93)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SECTOR 7 · SURVEY LOG', 480, 142, F.label, C.dim, 'center');
  ctx.strokeStyle = C.amberDeep;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(420, 160);
  ctx.lineTo(540, 160);
  ctx.stroke();
  if (w.phase === 'won') {
    text(ctx, 'SURVEY COMPLETE', 480, 214, F.big, C.amber, 'center');
    text(ctx, `${w.scans} SITES · ${Math.round(w.fuel)} FUEL LEFT`, 480, 252, F.task, C.ink, 'center');
    text(ctx, 'R TO FLY AGAIN', 480, 312, F.body, C.dim, 'center');
  } else {
    text(ctx, 'OUT OF FUEL', 480, 200, F.big, C.danger, 'center');
    text(ctx, `STRANDED AT ${byId(w.at).name}`, 480, 252, F.task, C.ink, 'center');
    text(ctx, 'R TO TRY AGAIN', 480, 312, F.body, C.dim, 'center');
  }
}
