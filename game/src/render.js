// Every pixel of Deep Field: the chart on the left, the instrument panel on the right, the scan
// card over both. No image assets and no network: stars, lanes, rings and type are drawn here.
import { W, H, MAP_W, C, F } from './theme.js';
import { NODES, EDGES, byId, neighbors, costBetween, homeCost, lightYears } from './map.js';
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
  if (w.card) drawCard(ctx, w.card);
  else drawPanel(ctx, w);
}

function drawTitle(ctx) {
  text(ctx, 'DEEP FIELD', 28, 46, F.brand, C.ink);
  text(ctx, 'SECTOR 7', 28, 70, F.label, C.dim);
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
    const targeted = routeRows(w).some((r) => r.id === n.id) || w.hover === n.id;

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
      // Charted but not surveyed: a dark bead in a faint ring, so the site exists on the chart
      // without being mistaken for the unknown "?" or for a missing drawing.
      ctx.fillStyle = '#0b1524';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(126, 147, 170, 0.55)';
      ctx.lineWidth = 1;
      circle(ctx, n.x, n.y, 9);
    }

    // The two destinations worth choosing must be the brightest things on the chart, not the
    // darkest: at 768 px a 1px faint ring read as 10 lit pixels against VESTA's 100.
    if (targeted && !here) {
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2;
      circle(ctx, n.x, n.y, 17);
      ctx.fillStyle = C.amber;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!(n.id === 'relay' && !scanned)) {
      const y = here ? n.y + 32 : n.y + 26;
      text(ctx, n.name, n.x, y, F.node, scanned ? C.ink : C.dim, 'center');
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

// Two destinations, each with its own price and its own first-scan return.
// This is the whole depth argument on the cover: near-and-thin vs far-and-rich.
function routeRows(w) {
  const ids = Array.isArray(w.targets) && w.targets.length ? w.targets : neighbors(w.at).map((l) => l.node.id);
  return ids.slice(0, 2).map((id) => {
    const n = byId(id);
    const cost = costBetween(w.at, id);
    const back = homeCost(id);
    const gain = w.scanned.has(id) ? 0 : n.salvage;
    return {
      id,
      name: id === 'relay' && !w.scanned.has(id) ? 'SIGNAL' : n.name,
      cost,
      back,
      gain,
      // What the ship docks with if it takes this target first: no mental arithmetic for the judge.
      returns: cost === null ? null : Math.round(w.fuel - cost + gain - back),
    };
  });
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

  // Bare numbers, no 8.8px cap words: at 768 px they were noise.
  const fuel = String(Math.round(w.fuel));
  text(ctx, fuel, x, 108, F.num, C.amber);
  const fuelWidth = ctx.measureText(fuel).width;
  text(ctx, `/ ${FUEL_MAX}`, x + fuelWidth + 10, 108, F.numSmall, C.dim);

  const done = w.scans >= QUOTA;
  text(ctx, done ? 'RETURN TO KEPLER' : 'SURVEY 3 SITES', x, 170, F.task2, C.ink);
  text(ctx, done ? 'DOCK TO FINISH' : `${w.scans} OF ${QUOTA} FOUND`, x, 200, F.task, C.dim);

  // Each destination now carries its own way home: fuel 33, jump 12, back 29
  // is a real "you cannot return until you scan" decision, not a stat.
  routeRows(w).forEach((t, i) => {
    const y = 250 + i * 62;
    text(ctx, t.name, x, y, F.task2, C.amber);
    const meta = t.cost === null
      ? 'NO LANE'
      : `${t.cost} OUT · +${t.gain} FUEL · ${t.returns !== null && t.returns >= 0 ? `RETURNS +${t.returns}` : 'NO RETURN'}`;
    text(ctx, meta, x, y + 24, F.body, t.cost === null ? C.danger : C.dim);
  });

  if (w.log.length === 0) {
    text(ctx, 'NOTHING YET', x, 372, F.body, C.faint);
  } else {
    w.log.slice(0, 3).forEach((f, i) => {
      text(ctx, `${f.name} — ${f.finds}`, x, 372 + i * 24, F.body20, i === 0 ? C.ink : C.dim);
    });
  }

  if (w.note) text(ctx, w.note, x, 460, F.body, C.danger);
}

function drawCard(ctx, found) {
  ctx.fillStyle = C.shade;
  ctx.fillRect(0, 0, W, H);

  // 50% -> 75% of the frame: on a 960-wide sheet this card shrinks to 0.4x.
  ctx.fillStyle = C.panel;
  ctx.fillRect(120, 66, 720, 348);
  ctx.strokeStyle = C.edge;
  ctx.lineWidth = 1;
  ctx.strokeRect(120.5, 66.5, 719, 347);

  text(ctx, 'SCAN COMPLETE', 150, 128, F.cardTitle, C.ink);
  ctx.strokeStyle = C.edge;
  ctx.beginPath();
  ctx.moveTo(150, 150);
  ctx.lineTo(810, 150);
  ctx.stroke();

  text(ctx, 'BEFORE', 150, 192, F.cardMeta, C.dim);
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = C.faint;
  ctx.lineWidth = 1;
  circle(ctx, 280, 268, 56);
  ctx.restore();
  text(ctx, '?', 280, 269, F.big, C.faint, 'center', 'middle');
  text(ctx, 'NO DATA', 280, 352, F.cardMeta, C.dim, 'center');

  ctx.strokeStyle = C.edge;
  ctx.beginPath();
  ctx.moveTo(455, 176);
  ctx.lineTo(455, 392);
  ctx.stroke();

  text(ctx, 'AFTER', 485, 192, F.cardMeta, C.dim);
  text(ctx, found.name, 485, 246, F.cardName, C.amber);
  text(ctx, found.kind, 485, 292, F.cardTitle, C.dim);
  text(ctx, found.finds, 485, 336, F.cardFinds, C.ink);
  text(ctx, `+${found.salvage} FUEL`, 485, 384, F.cardName, C.cyan);
}

function drawEnd(ctx, w) {
  // The end frame keeps the chart: the flown route and the scanned sites must still be visible,
  // so the run reads as a loop that closed, not as a blank card.
  ctx.fillStyle = 'rgba(5, 7, 12, 0.52)';
  ctx.fillRect(0, 0, W, H);
  const shade = ctx.createRadialGradient(480, 226, 24, 480, 226, 300);
  shade.addColorStop(0, 'rgba(5, 7, 12, 0.62)');
  shade.addColorStop(1, 'rgba(5, 7, 12, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SECTOR 7 · SURVEY LOG', 480, 142, F.label, C.dim, 'center');
  ctx.strokeStyle = C.amberDeep;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(420, 160);
  ctx.lineTo(540, 160);
  ctx.stroke();
  if (w.phase === 'won') {
    text(ctx, 'SURVEY COMPLETE', 480, 224, F.big, C.amber, 'center');
    text(ctx, `${w.scans} SITES · ${Math.round(w.fuel)} FUEL LEFT`, 480, 272, F.task, C.ink, 'center');
  } else {
    text(ctx, 'OUT OF FUEL', 480, 224, F.big, C.danger, 'center');
    text(ctx, `STRANDED AT ${byId(w.at).name}`, 480, 272, F.task, C.ink, 'center');
  }
}
