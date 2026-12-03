// The pink cardboard puzzle book in CSS 3D, built to the real book's measures (2026-12-03):
// 40.5 cm high, 34 cm wide, 12.5 cm deep; the boards stick out about 2 cm at the top, the bottom and the fore edge (snede).
// Front: a big circle of blue glitter with sequins, the title inside it, the QR sticker below.
// It turns to show the face Anne has to scan next; that face glows and shows a pulsing NFC mark in its centre.
export const FACES = {
  1: { id: "voorkant", label: "voorkant", rot: [-14, -26] },
  2: { id: "rug", label: "rug", rot: [-14, 64] },
  3: { id: "achterkant", label: "achterkant", rot: [-14, 154] },
  4: { id: "bovenkant", label: "bovenkant", rot: [-58, -22] },
  5: { id: "onderkant", label: "onderkant", rot: [58, -22] },
  6: { id: "snede", label: "snede", rot: [-14, -66] },
};

// Real measures in cm.
const H = 40.5, W = 34, D = 12.5, O = 2, T = 0.5;   // height, width, depth, overhang, board thickness
const S = 5.2;                                         // px per cm (book is ~210 px high)

// Origin in the middle of the book; x to the fore edge, y down (CSS), z towards the viewer.
// Each part is a box [x0, x1, y0, y1, z0, z1]; faces named by their outward normal.
const PARTS = {
  front: [-W / 2, W / 2, -H / 2, H / 2, D / 2 - T, D / 2],
  back: [-W / 2, W / 2, -H / 2, H / 2, -D / 2, -D / 2 + T],
  spine: [-W / 2, -W / 2 + T, -H / 2, H / 2, -D / 2, D / 2],
  block: [-W / 2 + T, W / 2 - O, -H / 2 + O, H / 2 - O, -D / 2 + T, D / 2 - T],
};
// Which part face carries each tag.
const TARGET = {
  voorkant: ["front", "pz"], achterkant: ["back", "nz"], rug: ["spine", "nx"],
  bovenkant: ["block", "ny"], onderkant: ["block", "py"], snede: ["block", "px"],
};

function faceEls(part, [x0, x1, y0, y1, z0, z1]) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const f = (name, fw, fh, tx, ty, tz, rot) => {
    const e = document.createElement("div");
    e.className = `bf ${part} ${name}`;
    e.style.cssText = `width:${fw * S}px;height:${fh * S}px;margin:${-fh * S / 2}px 0 0 ${-fw * S / 2}px;` +
      `transform:translate3d(${tx * S}px,${ty * S}px,${tz * S}px) ${rot}`;
    return e;
  };
  return [
    f("pz", w, h, cx, cy, z1, ""),
    f("nz", w, h, cx, cy, z0, "rotateY(180deg)"),
    f("px", d, h, x1, cy, cz, "rotateY(90deg)"),
    f("nx", d, h, x0, cy, cz, "rotateY(-90deg)"),
    f("ny", w, d, cx, y0, cz, "rotateX(90deg)"),
    f("py", w, d, cx, y1, cz, "rotateX(-90deg)"),
  ];
}

// Small seeded random, so the glitter looks the same every time.
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

// The front cover as SVG in millimetres (340 x 405): glitter ring, sequins, title, a QR-like sticker (not the real code).
function coverSvg() {
  const r = rng(5122025), cx = 170, cy = 158, R = 128;
  let dots = "";
  for (let i = 0; i < 2200; i++) {
    const a = r() * Math.PI * 2;
    const spread = (r() + r() + r() - 1.5) * 24;          // soft edge, densest on the ring
    const rad = R + spread, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 1.02;
    const s = 0.6 + r() * r() * 3.2, col = ["#1c3561", "#24507f", "#1f7f8c", "#2c9aa6", "#3a6fb0"][Math.floor(r() * 5)];
    dots += r() < 0.55 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s / 2).toFixed(2)}" fill="${col}"/>`
      : `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${s.toFixed(1)}" height="${(s * (0.5 + r())).toFixed(1)}" fill="${col}" transform="rotate(${(r() * 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  const seq = [[-60, "#d9e4ec", 5], [-25, "#2aa3a0", 4.5], [10, "#cfd8e0", 4], [55, "#1f8f9a", 5],
    [100, "#d7e0e8", 4.5], [150, "#1d2f55", 5.5], [200, "#2aa3a0", 4], [245, "#dfe7ee", 4.5]];
  const sequins = seq.map(([deg, col, s], i) => {
    const a = deg * Math.PI / 180, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    return i % 3 === 2
      ? `<rect class="seq" style="animation-delay:${i * 0.4}s" x="${x - s}" y="${y - s}" width="${2 * s}" height="${2 * s}" rx="1" fill="${col}" stroke="#fff8" stroke-width=".8" transform="rotate(20 ${x} ${y})"/>`
      : `<circle class="seq" style="animation-delay:${i * 0.4}s" cx="${x}" cy="${y}" r="${s}" fill="${col}" stroke="#fff9" stroke-width=".8"/>`;
  }).join("");
  // QR-like sticker: three finder squares and random modules (decoration only, never the real key).
  const q = rng(77), m = 25, qs = 64, qx = 140, qy = 300, c = qs / m;
  let mods = "";
  const finder = (i, j) => i < 7 && j < 7 || i > m - 8 && j < 7 || i < 7 && j > m - 8;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) if (!finder(i, j) && q() < 0.48) mods += `M${qx + i * c} ${qy + j * c}h${c}v${c}h${-c}z`;
  const fsq = (i, j) => `<rect x="${qx + i * c}" y="${qy + j * c}" width="${7 * c}" height="${7 * c}" fill="#111"/>` +
    `<rect x="${qx + (i + 1) * c}" y="${qy + (j + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/>` +
    `<rect x="${qx + (i + 2) * c}" y="${qy + (j + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#111"/>`;
  return `<svg class="cover" viewBox="0 0 340 405" preserveAspectRatio="none" aria-hidden="true">
    <g>${dots}</g><g>${sequins}</g>
    <text x="170" y="118" text-anchor="middle" class="t1">Anne’s</text>
    <text x="170" y="166" text-anchor="middle" class="t2">Puzzelboek</text>
    <rect x="${qx - 3}" y="${qy - 3}" width="${qs + 6}" height="${qs + 6}" fill="#fff"/>
    <path d="${mods}" fill="#111"/>${fsq(0, 0)}${fsq(m - 7, 0)}${fsq(0, m - 7)}
  </svg>`;
}

export function makeBook() {
  const wrap = document.createElement("div");
  wrap.className = "book3d";
  const spin = document.createElement("div");
  spin.className = "book-spin";
  wrap.appendChild(spin);
  for (const [part, box] of Object.entries(PARTS)) faceEls(part, box).forEach(e => spin.appendChild(e));
  spin.querySelector(".front.pz").innerHTML = coverSvg();
  for (const [id, [part, side]] of Object.entries(TARGET)) {
    const e = spin.querySelector(`.${part}.${side}`);
    e.dataset.face = id;
    e.insertAdjacentHTML("beforeend", '<i class="nfc"></i>');
  }
  return {
    el: wrap,
    show(face) {
      const f = FACES[face];
      spin.querySelectorAll("[data-face]").forEach(e => e.classList.toggle("target", e.dataset.face === f.id));
      spin.style.transform = `rotateX(${f.rot[0]}deg) rotateY(${f.rot[1]}deg)`;
    },
  };
}
