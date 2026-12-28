import { LAND } from "./earth-land.js";

// Heliocentric planet positions from JPL's approximate Keplerian elements
// (Standish, "Keplerian Elements for Approximate Positions of the Major Planets",
// table 1, valid 1800–2050 AD). Reference frame: J2000 ecliptic.
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
//
// Each element is [value at J2000, rate per Julian century]:
// a (AU), e, I (deg), L mean longitude (deg), ϖ longitude of perihelion (deg),
// Ω longitude of ascending node (deg).
const PLANETS = [
  { name: "Mercury", color: "#a39e98", size: 2.5, a: [0.38709927, 0.00000037], e: [0.20563593, 0.00001906], I: [7.00497902, -0.00594749], L: [252.2503235, 149472.67411175], w: [77.45779628, 0.16047689], O: [48.33076593, -0.12534081] },
  { name: "Venus", color: "#e3c07a", size: 3.5, a: [0.72333566, 0.0000039], e: [0.00677672, -0.00004107], I: [3.39467605, -0.0007889], L: [181.9790995, 58517.81538729], w: [131.60246718, 0.00268329], O: [76.67984255, -0.27769418] },
  { name: "Earth", color: "#4f9de0", size: 3.75, a: [1.00000261, 0.00000562], e: [0.01671123, -0.00004392], I: [-0.00001531, -0.01294668], L: [100.46457166, 35999.37244981], w: [102.93768193, 0.32327364], O: [0, 0] },
  { name: "Mars", color: "#d0643b", size: 3, a: [1.52371034, 0.00001847], e: [0.0933941, 0.00007882], I: [1.84969142, -0.00813131], L: [-4.55343205, 19140.30268499], w: [-23.94362959, 0.44441088], O: [49.55953891, -0.29257343] },
  { name: "Jupiter", color: "#d4a373", size: 6, a: [5.202887, -0.00011607], e: [0.04838624, -0.00013253], I: [1.30439695, -0.00183714], L: [34.39644051, 3034.74612775], w: [14.72847983, 0.21252668], O: [100.47390909, 0.20469106] },
  { name: "Saturn", color: "#e0c98f", size: 5, ring: true, a: [9.53667594, -0.0012506], e: [0.05386179, -0.00050991], I: [2.48599187, 0.00193609], L: [49.95424423, 1222.49362201], w: [92.59887831, -0.41897216], O: [113.66242448, -0.28867794] },
  { name: "Uranus", color: "#8fd3d8", size: 4, a: [19.18916464, -0.00196176], e: [0.04725744, -0.00004397], I: [0.77263783, -0.00242939], L: [313.23810451, 428.48202785], w: [170.9542763, 0.40805281], O: [74.01692503, 0.04240589] },
  { name: "Neptune", color: "#5b7fd6", size: 4, a: [30.06992276, 0.00026291], e: [0.00859048, 0.00005105], I: [1.77004347, 0.00035372], L: [-55.12002969, 218.45945325], w: [44.96476227, -0.32241464], O: [131.78422574, -0.05508612] },
];

const DEG = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12); // JD 2451545.0

const centuriesSinceJ2000 = (date) => (date.getTime() - J2000) / 86400000 / 36525;

const elementsAt = (p, T) => {
  const at = ([v, rate]) => v + rate * T;
  const a = at(p.a), e = at(p.e), I = at(p.I) * DEG, L = at(p.L), w = at(p.w), O = at(p.O);
  return { a, e, I, O: O * DEG, omega: (w - O) * DEG, M: ((((L - w) % 360) + 540) % 360 - 180) * DEG };
};

const solveKepler = (M, e) => {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 10; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  return E;
};

// Ecliptic (x, y) in AU for a given eccentric anomaly.
const toEcliptic = ({ a, e, I, O, omega }, E) => {
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(omega), sw = Math.sin(omega), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I);
  return {
    x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
  };
};

export const planetPositions = (date = new Date()) => {
  const T = centuriesSinceJ2000(date);
  return PLANETS.map((p) => {
    const el = elementsAt(p, T);
    const pos = toEcliptic(el, solveKepler(el.M, el.e));
    const orbit = Array.from({ length: 181 }, (_, i) => toEcliptic(el, (i / 180) * 2 * Math.PI));
    return { ...p, ...pos, orbit };
  });
};

const mod360 = (deg) => ((deg % 360) + 360) % 360;

// Geocentric ecliptic longitude of the Moon, using the low-precision series from
// the Astronomical Almanac (good to ~0.3°).
export const moonPosition = (date = new Date()) => {
  const T = centuriesSinceJ2000(date);
  const s = (deg) => Math.sin(deg * DEG);
  const longitude =
    218.32 + 481267.881 * T +
    6.29 * s(134.9 + 477198.85 * T) - 1.27 * s(259.2 - 413335.38 * T) +
    0.66 * s(235.7 + 890534.23 * T) + 0.21 * s(269.9 + 954397.7 * T) -
    0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.6 + 966404.05 * T);
  return { longitude: mod360(longitude) };
};

// ---- Orientation of the Earth and the camera -------------------------------
//
// Vectors are [x, y, z] in the ecliptic frame (z = ecliptic north). A camera is a
// matrix with rows [right, up, towards the viewer].

const OBLIQUITY = 23.4393 * DEG;

const apply = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (v) => {
  const length = Math.hypot(...v);
  return v.map((c) => c / length);
};

const surfaceVector = (lon, lat) => [
  Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG),
];

// Rotates earth-fixed vectors to the ecliptic frame: spin by sidereal time, then tilt the axis.
export const earthRotation = (date = new Date()) => {
  const spin = mod360(280.46062 + 360.98564737 * ((date.getTime() - J2000) / 86400000)) * DEG;
  const cs = Math.cos(spin), ss = Math.sin(spin), ce = Math.cos(OBLIQUITY), se = Math.sin(OBLIQUITY);
  return [[cs, -ss, 0], [ce * ss, ce * cs, se], [-se * ss, -se * cs, ce]];
};

// Camera looking straight down at a point on Earth, with geographic north up.
const cameraAbove = (point) => {
  const right = normalize(cross([0, Math.sin(OBLIQUITY), Math.cos(OBLIQUITY)], point));
  return [right, cross(point, right), point];
};

// Rotation from the top-down view (t = 0) to the given camera (t = 1), about a single axis.
const turnCamera = (m, t) => {
  // Matrix to quaternion, starting from the largest component for numerical stability
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const [qw, qx, qy, qz] = normalize(
    [
      [1 + a + e + i, h - f, c - g, d - b],
      [h - f, 1 + a - e - i, b + d, c + g],
      [c - g, b + d, 1 - a + e - i, f + h],
      [d - b, c + g, f + h, 1 - a - e + i],
    ].reduce((best, q, n) => (q[n] > Math.max(...best.map(Math.abs)) ? q : best)),
  );
  const sign = qw < 0 ? -1 : 1;
  const half = Math.acos(Math.min(1, Math.abs(qw)));
  const k = half < 1e-6 ? 0 : (sign * Math.sin(half * t)) / Math.sin(half);
  const w = Math.cos(half * t), x = qx * k, y = qy * k, z = qz * k;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
};

const LAND_VECTORS = LAND.map((ring) =>
  Array.from({ length: ring.length / 2 }, (_, i) => surfaceVector(ring[2 * i] / 20, ring[2 * i + 1] / 20)),
);

// ---- Rendering -------------------------------------------------------------

// Real distances span 0.39–30 AU, so the radius is compressed with a power law.
// Angles (the planets' heliocentric longitudes) stay exact.
const RADIAL_EXPONENT = 0.5;
const MAX_AU = 30.4; // Neptune's aphelion
const ZOOM = 120; // how far the camera zooms in on Earth
const ZOOM_DURATION = 1400; // ms
const BRUSSELS = { lat: 50.85, lon: 4.35 };
const EARTH_TO_MOON_ORBIT = 0.55; // far from true scale, so that Europe is recognisable
const MOON_TO_EARTH_RADIUS = 0.14; // half its true size, as its orbit is drawn far too close

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const HOUR = 3600, DAY = 24 * HOUR;
const DAYS_PER_YEAR = 365.2422;
const TRAVEL_DURATION = 1800; // ms it takes to travel back to the present
// Simulated seconds per real second
const SPEEDS = [
  { speed: -365.25 * DAY, label: "−1 year/s" },
  { speed: -30 * DAY, label: "−30 days/s" },
  { speed: -DAY, label: "−1 day/s" },
  { speed: -HOUR, label: "−1 hour/s" },
  { speed: 1, label: "Real time" },
  { speed: HOUR, label: "1 hour/s" },
  { speed: DAY, label: "1 day/s" },
  { speed: 30 * DAY, label: "30 days/s" },
  { speed: 365.25 * DAY, label: "1 year/s" },
];
// Any faster and Earth's day/night side flickers, which can trigger photosensitive seizures
const MAX_ZOOMED_SPEED = DAY;
// The range in which the planets' orbital elements are valid
const MIN_TIME = new Date(1800, 0, 1).getTime();
const MAX_TIME = new Date(2050, 0, 1).getTime() - 1;

// What's left of a time offset (ms) when a fraction `k` of it remains, moving in whole years and
// whole days plus the difference in time of day. Earth then turns at most half a day in total,
// instead of flickering through every day and night on the way.
const steppedOffset = (offset, k) => {
  const day = DAY * 1000;
  const days = Math.round(offset / day);
  const years = Math.trunc(days / DAYS_PER_YEAR);
  const restDays = days - Math.round(years * DAYS_PER_YEAR);
  const wholeDays = Math.round(Math.round(years * k) * DAYS_PER_YEAR) + Math.round(restDays * k);
  return wholeDays * day + (offset - days * day) * k;
};

// A clock that can run faster than, or away from, real time.
const createClock = () => {
  let speed = 1;
  let realStart = Date.now();
  let start = realStart;
  const time = () => start + (Date.now() - realStart) * speed;
  const set = (newStart, newSpeed) => {
    start = newStart;
    realStart = Date.now();
    speed = newSpeed;
  };
  return {
    now: () => new Date(time()),
    speed: () => speed,
    setSpeed: (newSpeed) => set(time(), newSpeed),
    setTime: (newTime) => set(newTime, speed),
    reset: () => set(Date.now(), 1),
  };
};

export const mountSolarSystem = ({ canvas, earthTarget, nameTag, nameButton, profile, backButton, mapPanel, timeControls }) => {
  const ctx = canvas.getContext("2d");
  const narrowScreen = window.matchMedia(
    "(max-width: 799px) and (min-height: 501px), (max-width: 799px) and (max-aspect-ratio: 3/2)",
  );
  const sideControls = window.matchMedia(
    "(max-height: 500px) and (min-aspect-ratio: 3/2), (min-width: 800px) and (max-width: 1100px) and (min-aspect-ratio: 5/4)",
  );
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const clock = createClock();
  const timeButton = (name) => timeControls.querySelector(`[data-time="${name}"]`);
  const slowerButton = timeButton("slower"), pauseButton = timeButton("pause"), fasterButton = timeButton("faster");
  const speedLabel = timeControls.querySelector(".time-speed");
  const dateInput = timeControls.querySelector(".time-date");
  let resumeSpeed = 1; // speed to go back to after a pause
  let now, planets, earth, moon, sunLongitude;
  let w = 0, h = 0;
  let progress = 0; // 0 = whole solar system, 1 = zoomed in on Earth
  let frame = null;

  // Where Earth ends up, and how big things are, once zoomed in.
  const zoomLayout = () => {
    const layout = narrowScreen.matches
      ? { x: w / 2, y: h * 0.27, moonOrbit: Math.min(w * 0.36, h * 0.18) }
      : { x: w * (sideControls.matches ? 0.37 : 0.3), y: h / 2, moonOrbit: Math.min(w * 0.19, h * 0.32) };
    return { ...layout, earthR: layout.moonOrbit * EARTH_TO_MOON_ORBIT };
  };

  const fillCircle = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Shades the night side: the half of the limb facing away from the Sun, closed by the
  // terminator, which projects to half an ellipse. `sun` is a unit vector in camera space.
  const drawShadow = (x, y, r, sun, alpha) => {
    const angle = Math.atan2(-sun[1], sun[0]);
    const quarter = Math.PI / 2;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = css("--solar-night");
    ctx.beginPath();
    ctx.arc(x, y, r + 0.25, angle + quarter, angle + 3 * quarter);
    ctx.ellipse(x, y, (r + 0.25) * Math.abs(sun[2]), r + 0.25, angle, 3 * quarter, quarter, sun[2] > 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  const drawGlobe = (x, y, r, camera, alpha) => {
    const toCamera = earthRotation(now);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = css("--solar-ocean");
    ctx.fill();
    ctx.fillStyle = `rgb(${css("--color-rgb-primary")})`;
    ctx.beginPath();
    for (const ring of LAND_VECTORS) {
      const points = ring.map((v) => apply(camera, apply(toCamera, v)));
      if (points.every((p) => p[2] < 0)) continue;
      const outline = points.map(([px, py, pz]) => {
        // Points on the far side slide to the edge of the disc
        const k = pz < 0 ? r / Math.hypot(px, py) : r;
        return [x + px * k, y - py * k];
      });
      // Curve from midpoint to midpoint, which rounds off the corners
      const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.moveTo(...middle(outline.at(-1), outline[0]));
      outline.forEach((p, i) => ctx.quadraticCurveTo(...p, ...middle(p, outline[(i + 1) % outline.length])));
      ctx.closePath();
    }
    ctx.fill("evenodd");
    ctx.restore();
  };

  const drawBrussels = (x, y, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = css("--color-text");
    ctx.strokeStyle = css("--color-bg");
    ctx.lineWidth = 1.5;
    fillCircle(x, y, 3.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // Moves the name tag's position the shortest way off the map panel, if it overlaps it,
  // preferably without covering Earth.
  const avoidMapPanel = (bx, by, bw, bh, gutter, ex, ey, er) => {
    const gap = 8;
    const panel = mapPanel.getBoundingClientRect();
    const left = panel.left - gap - bw, right = panel.right + gap;
    const top = panel.top - gap - bh, bottom = panel.bottom + gap;
    if (bx <= left || bx >= right || by <= top || by >= bottom) return [bx, by];
    const shift = ([x, y]) => Math.hypot(x - bx, y - by);
    const coversEarth = ([x, y]) => Math.hypot(ex - clamp(ex, x, x + bw), ey - clamp(ey, y, y + bh)) < er + gap;
    const spots = [[left, by], [right, by], [bx, top], [bx, bottom]]
      .filter(([x, y]) => x >= gutter && x <= w - bw - gutter && y >= gutter && y <= h - bh - gutter)
      .sort((a, b) => coversEarth(a) - coversEarth(b) || shift(a) - shift(b));
    return spots[0] ?? [bx, by];
  };

  // Positions the HTML name tag outward from Earth and returns where the arrow starts.
  const placeNameTag = (ex, ey, er, cx, cy) => {
    const d = Math.hypot(ex - cx, ey - cy) || 1;
    const dx = (ex - cx) / d, dy = (ey - cy) / d;
    const length = clamp(Math.min(w, h) * 0.16, 60, 150);
    const ax = ex + dx * (er + length), ay = ey + dy * (er + length);
    const bw = nameTag.offsetWidth, bh = nameTag.offsetHeight;
    const gutter = 16;
    // Sliding the anchor along the tag with the direction keeps it from jumping as Earth orbits
    const [bx, by] = avoidMapPanel(
      clamp(ax - (bw * (1 - dx)) / 2, gutter, w - bw - gutter),
      clamp(ay - (bh * (1 - dy)) / 2, gutter, h - bh - gutter),
      bw, bh, gutter, ex, ey, er,
    );
    nameTag.style.transform = `translate(${bx}px, ${by}px)`;
    // The point of the pill outline closest to Earth: its rounded ends are circles of radius bh / 2
    const pillR = bh / 2;
    const nx = clamp(ex, bx + pillR, bx + bw - pillR), ny = by + pillR;
    const gap = Math.hypot(ex - nx, ey - ny) || 1;
    return [nx + ((ex - nx) / gap) * pillR, ny + ((ey - ny) / gap) * pillR];
  };

  const drawArrow = (sx, sy, ex, ey, er, color) => {
    const d = Math.hypot(ex - sx, ey - sy);
    if (d < er + 20) return;
    const ux = (ex - sx) / d, uy = (ey - sy) / d;
    const x0 = sx + ux * 6, y0 = sy + uy * 6;
    const x1 = ex - ux * (er + 5), y1 = ey - uy * (er + 5);
    const length = 9, halfWidth = 4;
    const bx = x1 - ux * length, by = y1 - uy * length;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    // The shaft stops inside the head: at the tip, its square end would blunt the point
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(bx + ux, by + uy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(bx - uy * halfWidth, by + ux * halfWidth);
    ctx.lineTo(bx + uy * halfWidth, by - ux * halfWidth);
    ctx.closePath();
    ctx.fill();
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const e = easeInOutCubic(progress);
    const cx = w / 2, cy = h / 2;
    const scale = (Math.min(w, h) / 2 - 24) / Math.pow(MAX_AU, RADIAL_EXPONENT);
    const project = ({ x, y }) => {
      const r = Math.hypot(x, y);
      const k = (scale * Math.pow(r, RADIAL_EXPONENT)) / (r || 1);
      return [cx + x * k, cy - y * k]; // canvas y points down; ecliptic north is "up"
    };

    // Camera: scale the scene around Earth while sliding Earth to its zoomed-in spot.
    const layout = zoomLayout();
    const [ewx, ewy] = project(earth);
    const z = Math.pow(ZOOM, e);
    const px = lerp(ewx, layout.x, e), py = lerp(ewy, layout.y, e);
    // Late in the zoom the camera also swings from top-down to straight above Brussels.
    const brussels = apply(earthRotation(now), surfaceVector(BRUSSELS.lon, BRUSSELS.lat));
    const camera = turnCamera(cameraAbove(brussels), smoothstep(0.4, 1, e));
    const view = ([x, y]) => {
      const [dx, dy] = apply(camera, [(x - ewx) * z, (ewy - y) * z, 0]);
      return [px + dx, py - dy];
    };

    const orbitColor = css("--solar-orbit");
    const accent = `rgb(${css("--color-rgb-primary")})`;
    const othersAlpha = 1 - smoothstep(0.55, 0.9, e);

    // Orbits
    ctx.strokeStyle = orbitColor;
    ctx.lineWidth = 1;
    for (const p of planets) {
      ctx.globalAlpha = p === earth ? 1 : othersAlpha;
      ctx.beginPath();
      p.orbit.forEach((pt, i) => {
        const [x, y] = view(project(pt));
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Sun
    const [sx, sy] = view([cx, cy]);
    const sunR = 7;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, sunR * 4);
    glow.addColorStop(0, "rgba(255, 196, 77, 0.55)");
    glow.addColorStop(1, "rgba(255, 196, 77, 0)");
    ctx.fillStyle = glow;
    fillCircle(sx, sy, sunR * 4);
    ctx.fillStyle = "#ffc44d";
    fillCircle(sx, sy, sunR);

    // Planets
    for (const p of planets) {
      if (p === earth) continue;
      const [x, y] = view(project(p));
      ctx.globalAlpha = othersAlpha;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = othersAlpha * 0.7;
        ctx.beginPath();
        ctx.ellipse(x, y, p.size * 2, p.size * 0.7, -0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = othersAlpha;
      }
      ctx.fillStyle = p.color;
      fillCircle(x, y, p.size);
      ctx.globalAlpha = 1;
    }

    // Earth with its day/night side and Brussels, and the Moon passing behind or in front
    const ex = px, ey = py;
    const er = lerp(earth.size, layout.earthR, e);
    const sun = apply(camera, [Math.cos(sunLongitude * DEG), Math.sin(sunLongitude * DEG), 0]);
    const moonAlpha = smoothstep(0.45, 0.95, e);
    const orbitR = layout.moonOrbit * e;
    const onMoonOrbit = (angle) => {
      const [x, y, depth] = apply(camera, [Math.cos(angle) * orbitR, Math.sin(angle) * orbitR, 0]);
      return [ex + x, ey - y, depth];
    };
    const [mx, my, moonDepth] = onMoonOrbit(moon.longitude * DEG);

    const drawMoonLayer = (inFront) => {
      if (moonAlpha === 0) return;
      ctx.globalAlpha = moonAlpha;
      ctx.strokeStyle = orbitColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 180; i++) {
        const from = onMoonOrbit(i * 2 * DEG), to = onMoonOrbit((i + 1) * 2 * DEG);
        if (from[2] + to[2] >= 0 !== inFront) continue;
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(to[0], to[1]);
      }
      ctx.stroke();
      if (moonDepth >= 0 === inFront) {
        const mr = layout.earthR * MOON_TO_EARTH_RADIUS;
        ctx.fillStyle = css("--solar-moon");
        fillCircle(mx, my, mr);
        drawShadow(mx, my, mr, sun, moonAlpha);
      }
      ctx.globalAlpha = 1;
    };

    drawMoonLayer(false);
    const globeAlpha = smoothstep(0.1, 0.4, e);
    ctx.fillStyle = globeAlpha < 1 ? earth.color : css("--solar-ocean");
    fillCircle(ex, ey, er);
    if (globeAlpha > 0) drawGlobe(ex, ey, er, camera, globeAlpha);
    drawShadow(ex, ey, er, sun, smoothstep(0.3, 0.9, e));
    drawMoonLayer(true);
    earthTarget.style.transform = `translate(${ex}px, ${ey}px)`;
    earthTarget.style.visibility = progress === 0 ? "visible" : "hidden";

    const brusselsAlpha = smoothstep(0.8, 1, e);
    if (brusselsAlpha > 0) {
      const [bx, by] = apply(camera, brussels);
      drawBrussels(ex + bx * er, ey - by * er, brusselsAlpha);
    }

    // Name tag with an arrow pointing at Earth (overview only)
    const tagAlpha = 1 - smoothstep(0, 0.25, e);
    nameTag.style.opacity = tagAlpha;
    nameTag.style.visibility = tagAlpha > 0 ? "visible" : "hidden";
    if (tagAlpha > 0) {
      const [ax, ay] = placeNameTag(ewx, ewy, earth.size, cx, cy);
      ctx.globalAlpha = tagAlpha;
      drawArrow(ax, ay, ex, ey, er, accent);
      ctx.globalAlpha = 1;
    }
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const updateDateInput = () => {
    if (document.activeElement === dateInput) return; // don't overwrite a date being typed
    const pad = (n) => String(n).padStart(2, "0");
    const value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    if (dateInput.value !== value) dateInput.value = value;
  };

  const update = () => {
    now = clock.now();
    planets = planetPositions(now);
    earth = planets.find((p) => p.name === "Earth");
    moon = moonPosition(now);
    sunLongitude = mod360(Math.atan2(earth.y, earth.x) / DEG + 180);
    updateDateInput();
    draw();
  };

  const isZoomed = () => document.body.classList.contains("is-zoomed");
  const capSpeed = (speed) => (isZoomed() ? clamp(speed, -MAX_ZOOMED_SPEED, MAX_ZOOMED_SPEED) : speed);

  // Moves focus along with the zoom, unless the user has moved it elsewhere in the meantime.
  const moveFocus = (element) => {
    const active = document.activeElement;
    if (!active || active === document.body || active === nameButton || profile.contains(active)) {
      element.focus({ preventScroll: true });
    }
  };

  // Shorter when a zoom is reversed halfway
  const zoomDuration = (target) => (reducedMotion.matches ? 0 : ZOOM_DURATION * Math.abs(target - progress));

  const animateTo = (target, onDone) => {
    cancelAnimationFrame(frame);
    const from = progress;
    const duration = zoomDuration(target);
    const start = performance.now();
    const step = (t) => {
      const k = duration ? Math.min(1, (t - start) / duration) : 1;
      progress = lerp(from, target, k);
      draw();
      if (k < 1) frame = requestAnimationFrame(step);
      else onDone?.();
    };
    frame = requestAnimationFrame(step);
  };

  const zoomIn = () => {
    if (isZoomed()) return;
    profile.style.setProperty("--zoom-duration", `${zoomDuration(1)}ms`);
    document.body.classList.add("is-zoomed");
    nameButton.setAttribute("aria-expanded", "true");
    resumeSpeed = capSpeed(resumeSpeed);
    if (capSpeed(clock.speed()) !== clock.speed()) setSpeed(clock.speed());
    else updateTimeControls();
    animateTo(1, () => moveFocus(profile));
  };

  const zoomOut = () => {
    if (!isZoomed()) return;
    const hadFocus = profile.contains(document.activeElement);
    document.body.classList.remove("is-zoomed");
    nameButton.setAttribute("aria-expanded", "false");
    updateTimeControls();
    animateTo(0, () => hadFocus && moveFocus(nameButton));
  };

  earthTarget.addEventListener("click", zoomIn);
  nameButton.addEventListener("click", zoomIn);
  backButton.addEventListener("click", zoomOut);
  window.addEventListener("keydown", (event) => event.key === "Escape" && zoomOut());

  // The next speed up (direction 1) or down (-1), if there is one.
  const nextSpeed = (direction) => {
    const current = clock.speed() || resumeSpeed;
    const candidates = SPEEDS.map(({ speed }) => speed).filter(
      (speed) => (speed - current) * direction > 0 && capSpeed(speed) === speed,
    );
    return direction > 0 ? candidates[0] : candidates.at(-1);
  };

  const updateTimeControls = () => {
    const speed = clock.speed();
    const paused = speed === 0;
    speedLabel.textContent = paused ? "Paused" : SPEEDS.find((s) => s.speed === speed).label;
    pauseButton.textContent = paused ? "▶\uFE0E" : "❚❚";
    pauseButton.setAttribute("aria-label", paused ? "Play" : "Pause");
    slowerButton.disabled = nextSpeed(-1) === undefined;
    fasterButton.disabled = nextSpeed(1) === undefined;
  };

  // Redraws every frame, but only while time runs at a different speed than real time.
  let clockFrame = null;
  const syncClock = () => {
    cancelAnimationFrame(clockFrame);
    const time = clock.now().getTime();
    if (time < MIN_TIME || time > MAX_TIME) {
      clock.setTime(clamp(time, MIN_TIME, MAX_TIME));
      clock.setSpeed(0);
      updateTimeControls();
    }
    update();
    if (clock.speed() !== 0 && clock.speed() !== 1) clockFrame = requestAnimationFrame(syncClock);
  };

  const setSpeed = (requestedSpeed) => {
    const speed = capSpeed(requestedSpeed);
    if (speed !== 0) resumeSpeed = speed;
    clock.setSpeed(speed);
    updateTimeControls();
    syncClock();
  };

  const goTo = (time) => {
    clock.setTime(time);
    syncClock();
  };

  // Travels back (or forward) to the present. Uses clockFrame, so any other time control interrupts it.
  const travelToNow = () => {
    const offset = clock.now().getTime() - Date.now();
    setSpeed(1);
    cancelAnimationFrame(clockFrame);
    const duration = reducedMotion.matches ? 0 : TRAVEL_DURATION;
    const start = performance.now();
    const step = (t) => {
      const k = duration ? clamp((t - start) / duration, 0, 1) : 1;
      if (k === 1) {
        clock.reset();
        update();
        return;
      }
      const remaining = 1 - easeInOutCubic(k);
      clock.setTime(Date.now() + (isZoomed() ? steppedOffset(offset, remaining) : offset * remaining));
      update();
      clockFrame = requestAnimationFrame(step);
    };
    clockFrame = requestAnimationFrame(step);
  };

  slowerButton.addEventListener("click", () => setSpeed(nextSpeed(-1)));
  fasterButton.addEventListener("click", () => setSpeed(nextSpeed(1)));
  pauseButton.addEventListener("click", () => setSpeed(clock.speed() === 0 ? resumeSpeed : 0));
  timeButton("reset").addEventListener("click", travelToNow);
  dateInput.addEventListener("change", () => {
    if (!dateInput.value || !dateInput.validity.valid) return;
    const [year, month, day] = dateInput.value.split("-").map(Number);
    const date = clock.now(); // keeps the time of day
    date.setFullYear(year, month - 1, day);
    goTo(date.getTime());
  });
  dateInput.addEventListener("blur", updateDateInput);

  // Animation frames stop in a hidden tab, so a sped-up clock would run on unseen, past the valid range.
  let speedBeforeHidden = null;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && clock.speed() !== 1) {
      speedBeforeHidden = clock.speed();
      clock.setSpeed(0);
    } else if (!document.hidden && speedBeforeHidden !== null) {
      clock.setSpeed(speedBeforeHidden);
      speedBeforeHidden = null;
      syncClock();
    }
  });

  updateTimeControls();
  update();
  new ResizeObserver(resize).observe(canvas);
  document.fonts?.ready.then(draw);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
  setInterval(update, 60 * 1000);
};
