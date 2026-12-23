// A dotted globe on a 2D canvas. `show` gives it a scene; it moves there and then stops drawing.
//   focus  points the camera should fit, [lat, lon]; zoom, when given, says how close (1: the whole globe)
//   lines  { id, trip, done, faint, icons }   the trip (sphere.js) solid up to `done`, 0 to 1, and dashed after it; `icons: false`: none on its legs
//   marks  { point, label, color } or { point, kind }   where something went wrong, or where the goods are now
//   places { at: [lat, lon], label, color, pulse }   the most important first: a later label that has no room is left out
import { DOTS, LAND } from './land.js';
import { angle, unit, vector } from './sphere.js';

const COLORS = { truck: '#f2c14e', ship: '#5aa9ff', plane: '#c49bff', faint: '#6b747e' };
const ICONS = { // drawn in a box of 24 by 24
  truck: 'M1 7h12v9H1zM14.5 9.5h4l3.5 4V16h-7.5zM4 17.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15.5 17.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  ship: 'M2 14h20l-3 6H5zM6 9h12v4H6zM10.5 4h3v4h-3z',
  plane: 'M12 1c1.2 0 1.8 1.5 1.8 3.2V9L22 14v2.2L13.8 14v4l2.4 1.8v1.7L12 20.5l-4.2 1v-1.7L10.2 18v-4L2 16.2V14l8.2-5V4.2C10.2 2.5 10.8 1 12 1z',
};

const TURN = Math.PI * (3 - Math.sqrt(5)); // the golden angle: every dot of the spiral is turned this much further
const MOVE = 1400, DRAW = 1900, PULSE = 1200, PULSES = 3; // milliseconds
const MOST_NORTH = 1, CLOSEST = 2.8, ICON = 12;
const still = matchMedia('(prefers-reduced-motion: reduce)');

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const mix = (a, b, t) => a + (b - a) * t;

function landDots() {
  const bits = Uint8Array.from(atob(LAND), (c) => c.charCodeAt(0));
  const dots = [];
  for (let i = 0; i < DOTS; i++) {
    if (!(bits[i >> 3] & (1 << (i & 7)))) continue;
    const y = 1 - (2 * i + 1) / DOTS, r = Math.sqrt(1 - y * y);
    dots.push(r * Math.sin(i * TURN), y, r * Math.cos(i * TURN));
  }
  return new Float32Array(dots);
}

// The camera that fits these points: what it looks at, and how close. North stays up, so it never looks from above.
function camera(focus, zoom, closest) {
  const vectors = focus.map(vector);
  let ends = [vectors[0], vectors[0]], apart = 0; // the two that are furthest apart
  for (const a of vectors) for (const b of vectors) if (angle(a, b) > apart) [ends, apart] = [[a, b], angle(a, b)];
  const middle = unit(ends[0].map((x, i) => x + ends[1][i]));
  const lat = Math.max(-MOST_NORTH, Math.min(MOST_NORTH, Math.asin(middle[1]))), lon = Math.atan2(middle[0], middle[2]);
  const at = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  const widest = Math.max(...vectors.map((v) => angle(v, at)));
  return {
    lat, lon,
    zoom: zoom ?? Math.min(closest, Math.max(1, 0.62 / Math.sin(Math.min(widest, Math.PI / 2)))),
  };
}

export function createGlobe(canvas) {
  const context = canvas.getContext('2d'), land = landDots();
  const dots = new Float32Array(land.length * 4), shades = [0, 0, 0, 0]; // the land on the screen, sorted by shade, and how many of each
  const icons = Object.fromEntries(Object.entries(ICONS).map(([kind, path]) => [kind, new Path2D(path)]));
  let width, height, radius, middle, scale;
  let view = { lat: 0.75, lon: 0.35, zoom: 1 }, start = view, goal = view;
  let lines = [], spots = [], began = 0, frame = 0;

  function resize() {
    scale = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const narrow = width < 820;
    middle = narrow ? [width / 2, height * 0.25] : [width * 0.69, height * 0.5];
    radius = narrow ? Math.min(width * 0.4, height * 0.21) : Math.min(width * 0.27, height * 0.4);
    if (!frame) draw(performance.now());
  }

  function show(scene) {
    start = view;
    goal = camera(scene.focus, scene.zoom, Math.max(CLOSEST, Math.min(5, 640 / radius))); // a small globe may come closer
    goal.lon = start.lon + (((goal.lon - start.lon + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); // the short way round
    lines = scene.lines.map((line) => ({ ...line, start: lines.find(({ id }) => id === line.id)?.now ?? 0 }));
    spots = [
      ...(scene.marks ?? []).map((mark) => ({ ...mark, mark: !mark.kind, pulse: !mark.kind })),
      ...scene.places.map((place) => ({ ...place, point: vector(place.at) })),
    ];
    began = performance.now();
    frame ||= requestAnimationFrame(tick);
  }

  function tick(time) {
    const moving = draw(time);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  // Draws one frame. True while something still moves.
  function draw(time) {
    const age = still.matches ? Infinity : Math.max(0, time - began);
    const t = ease(Math.min(1, age / MOVE));
    view = { lat: mix(start.lat, goal.lat, t), lon: mix(start.lon, goal.lon, t), zoom: mix(start.zoom, goal.zoom, t) };
    const r = radius * view.zoom, [cx, cy] = middle;
    const sinLat = Math.sin(view.lat), cosLat = Math.cos(view.lat), sinLon = Math.sin(view.lon), cosLon = Math.cos(view.lon);
    // A point on the screen, with z towards the viewer.
    const project = (x, y, z) => {
      const side = x * cosLon - z * sinLon, depth = x * sinLon + z * cosLon;
      return [cx + r * side, cy - r * (y * cosLat - depth * sinLat), y * sinLat + depth * cosLat];
    };
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);

    const glow = context.createRadialGradient(cx, cy, r * 0.98, cx, cy, r * 1.14);
    glow.addColorStop(0, '#7fa6c922');
    glow.addColorStop(1, '#7fa6c900');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    const ball = context.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.1, cx, cy, r);
    ball.addColorStop(0, '#1a2028');
    ball.addColorStop(1, '#0d1014');
    context.fillStyle = ball;
    context.beginPath();
    context.arc(cx, cy, r, 0, 2 * Math.PI);
    context.fill();
    context.strokeStyle = '#2a323c';
    context.lineWidth = 1;
    context.stroke();

    // Land, in four shades from the edge to the middle. The same sums as `project`, without an array for every dot.
    const size = 1.5 * Math.sqrt(view.zoom) * Math.sqrt(radius / 330);
    shades.fill(0);
    for (let i = 0; i < land.length; i += 3) {
      const depth = land[i] * sinLon + land[i + 2] * cosLon, z = land[i + 1] * sinLat + depth * cosLat;
      if (z <= 0.02) continue;
      const x = cx + r * (land[i] * cosLon - land[i + 2] * sinLon), y = cy - r * (land[i + 1] * cosLat - depth * sinLat);
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const shade = Math.min(3, Math.floor(z * 4)), k = shade * land.length + shades[shade]++ * 2;
      dots[k] = x - size / 2;
      dots[k + 1] = y - size / 2;
    }
    context.fillStyle = '#b4c2cf';
    shades.forEach((count, shade) => {
      context.globalAlpha = 0.3 + shade * 0.18;
      for (let k = shade * land.length, end = k + count * 2; k < end; k += 2) context.fillRect(dots[k], dots[k + 1], size, size);
    });
    context.globalAlpha = 1;

    const seen = ([x, y, z]) => z > 0 || (x - cx) ** 2 + (y - cy) ** 2 > r * r;
    const drawn = ease(Math.min(1, age / DRAW));
    // The screen points of a leg between two moments of the trip.
    const stretch = ({ points, at }, from, to) => {
      if (from >= to) return [];
      const found = [];
      for (let i = 1; i < points.length; i++) {
        const a = Math.max(from, at[i - 1]), b = Math.min(to, at[i]);
        if (a >= b) continue;
        for (const t of found.length ? [b] : [a, b]) {
          const part = (t - at[i - 1]) / (at[i] - at[i - 1]);
          found.push(project(...points[i].map((x, j) => mix(points[i - 1][j], x, part))));
        }
      }
      return found;
    };
    const stroke = (points, color, wide, dash = []) => {
      let pen = false;
      context.beginPath();
      for (const point of points) {
        if (!seen(point)) pen = false;
        else if (pen) context.lineTo(point[0], point[1]);
        else { context.moveTo(point[0], point[1]); pen = true; }
      }
      context.strokeStyle = color;
      context.lineWidth = wide;
      context.setLineDash(dash);
      context.stroke();
    };
    context.lineCap = context.lineJoin = 'round';
    for (const line of lines) {
      if (!line.faint) line.now = mix(line.start, line.done, drawn);
      for (const leg of line.trip) {
        if (line.faint) stroke(stretch(leg, 0, 1), COLORS.faint, 1.2);
        else {
          stroke(stretch(leg, line.now, 1), COLORS[leg.kind], 1.8, [2, 6]);
          stroke(stretch(leg, 0, line.now), COLORS[leg.kind], 3);
        }
      }
    }
    context.setLineDash([]);

    const taken = []; // boxes on the screen that already hold something: [left, top, right, bottom]
    const free = (box) => taken.every(([l, t, r, b]) => box[0] > r || box[2] < l || box[1] > b || box[3] < t);
    const around = ([x, y], size) => [x - size, y - size, x + size, y + size];

    const visible = spots.map((spot) => ({ ...spot, on: project(...spot.point) })).filter(({ on }) => on[2] > 0);
    for (const { on, mark, kind } of visible) taken.push(around(on, kind ? ICON : mark ? 10 : 5));
    for (const { on, color, pulse, mark, kind } of visible.toReversed()) {
      if (kind) {
        icon(kind, [on], 0);
        continue;
      }
      const beat = age / PULSE;
      if (pulse && beat < PULSES) {
        context.globalAlpha = 1 - (beat % 1);
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(on[0], on[1], 5 + 22 * (beat % 1), 0, 2 * Math.PI);
        context.stroke();
        context.globalAlpha = 1;
      }
      disc(on, mark ? 10 : 5, color);
      if (mark) { // an exclamation mark
        context.fillStyle = '#0b0d10';
        context.fillRect(on[0] - 1.25, on[1] - 6, 2.5, 7);
        context.fillRect(on[0] - 1.25, on[1] + 3, 2.5, 2.5);
      }
    }
    context.font = '500 14px "Familjen Grotesk", sans-serif';
    for (const { on: [x, y], label } of visible) {
      if (!label) continue;
      const wide = context.measureText(label).width, gap = 15;
      const box = [[x + gap, y], [x - gap - wide, y], [x - wide / 2, y - gap - 8], [x - wide / 2, y + gap + 8]]
        .map(([left, line]) => [left, line - 8, left + wide, line + 8])
        .find((b) => b[0] > 4 && b[2] < width - 4 && free(b));
      if (!box) continue;
      taken.push(box);
      context.lineWidth = 4;
      context.strokeStyle = '#0b0d10';
      context.strokeText(label, box[0], box[1] + 13);
      context.fillStyle = '#ece7dc';
      context.fillText(label, box[0], box[1] + 13);
    }

    // A small icon on every leg that is long enough, once the camera stands still.
    const shown = Math.min(1, (age - MOVE) / 300);
    if (shown > 0) {
      context.globalAlpha = shown;
      for (const { trip, faint, icons: wanted = true } of lines) {
        if (faint || !wanted) continue;
        for (const leg of trip) {
          const points = stretch(leg, 0, 1).filter(seen), i = roomFor(points, (p) => free(around(p, ICON + 1)));
          if (i === undefined) continue;
          icon(leg.kind, points, i);
          taken.push(around(points[i], ICON));
        }
      }
      context.globalAlpha = 1;
    }
    return age < Math.max(MOVE, DRAW, spots.some((s) => s.pulse) ? PULSE * PULSES : 0);
  }

  // Which point of a line can carry an icon, the middle first. None when the line is too short to see.
  function roomFor(points, free) {
    let length = 0;
    const along = points.map((p, i) => (length += i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
    if (length < 4 * ICON) return undefined;
    return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].map((t) => along.findIndex((l) => l >= t * length))
      .find((i) => free(points[i]) && points[i][0] > ICON && points[i][0] < width - ICON);
  }

  function icon(kind, points, i) {
    disc(points[i], ICON, COLORS[kind]);
    disc(points[i], ICON - 1.5, '#0b0d10');
    context.save();
    context.translate(points[i][0], points[i][1]);
    if (kind === 'plane') { // it flies along its line
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      context.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
    }
    context.scale(0.62, 0.62);
    context.translate(-12, -12);
    context.fillStyle = COLORS[kind];
    context.fill(icons[kind]);
    context.restore();
  }

  function disc([x, y], size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, size, 0, 2 * Math.PI);
    context.fill();
  }

  resize();
  new ResizeObserver(resize).observe(canvas);
  document.fonts.load('500 14px "Familjen Grotesk"').then(() => frame || draw(performance.now()));
  return { show };
}
