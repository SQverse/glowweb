// Satu pemandangan untuk tiap tema, digambar sebagai SVG 1600×900. Cakrawala di y 600.
// Matahari/bulannya selalu logo Glowdesk: lingkaran yang dipotong garis cakrawala, sisanya pantulan di air.
const HORIZON = 600, ORB_X = 1130, ORB_R = 270;

const PLACES = {
  senja: { sky: ["#1a1335", "#472257", "#83345f", "#cf5d5b"], orb: "#ffc66d", halo: "#ff8c61", hills: ["#7a315d", "#4d2250", "#2c173c"], water: ["#7d3358", "#1b1426"], stars: 26 },
  laut: { sky: ["#062231", "#0b3645", "#0d4955", "#2f9c9a"], orb: "#d9fff0", halo: "#3ddcd0", hills: ["#11535d", "#0c414d", "#08323f"], water: ["#168088", "#0a1c24"], stars: 14 },
  neon: { sky: ["#0b0a1a", "#1f0f45", "#4a1268", "#a81a70"], orb: "#ff2e88", halo: "#b84dff", hills: ["#3d1463", "#24104a", "#120d2b"], water: ["#4d1467", "#0b0a1a"], stars: 20 },
  pagi: { sky: ["#a9d7ee", "#cfe8ee", "#f6ecd6", "#ffdcae"], orb: "#ff9d4d", halo: "#ffd08a", hills: ["#b9d3cf", "#8dbbab", "#5f9d85"], water: ["#f3dfc0", "#fbf7f0"], stars: 0 },
  merdeka: { sky: ["#1f0b10", "#4a0f1a", "#7f1724", "#c22a35"], orb: "#f7efe9", halo: "#ff5c6c", hills: ["#6d1420", "#450e18", "#28090f"], water: ["#751722", "#1a0e10"], stars: 16 },
  ramadan: { sky: ["#05130e", "#0a2c1f", "#0f4a33", "#1f7a4f"], orb: "#f2d98b", halo: "#e8c15a", hills: ["#12543a", "#0b3827", "#061f16"], water: ["#125038", "#0a1913"], stars: 44 },
  tahunbaru: { sky: ["#0a0b1e", "#17164a", "#2f2170", "#5c2f86"], orb: "#ffd23f", halo: "#ff5da2", hills: ["#2c2468", "#1b1849", "#0f0f2d"], water: ["#33276f", "#0a0b1e"], stars: 34 },
  dracula: { sky: ["#1c1d28", "#33304c", "#51406f", "#86549a"], orb: "#f6d5ea", halo: "#ff79c6", hills: ["#54437a", "#393454", "#22232e"], water: ["#54437a", "#282a36"], stars: 26 },
  catppuccin: { sky: ["#1b1b2b", "#2b2c49", "#383b61", "#785e90"], orb: "#fbe3c8", halo: "#f5c2e7", hills: ["#3e4068", "#343659", "#2b2c45"], water: ["#6b679b", "#1e1e2e"], stars: 30 },
  tokyonight: { sky: ["#13141f", "#20264a", "#30386e", "#7059a8"], orb: "#dccbff", halo: "#bb9af7", hills: ["#323a6c", "#272d58", "#171928"], water: ["#424a88", "#1a1b26"], stars: 30 },
  sakura: { sky: ["#fbd3df", "#fde0e6", "#ffeceb", "#ffdcd6"], orb: "#fff7f2", halo: "#ffffff", hills: ["#f3bccb", "#e59db4", "#c9738f"], water: ["#f6c3d0", "#fff4f6"], stars: 0 },
  peach: { sky: ["#ffd3b8", "#ffdfc6", "#ffe9d2", "#ffd0a8"], orb: "#ff9a72", halo: "#ffc39a", hills: ["#f9c0a0", "#ee9f80", "#d57a5f"], water: ["#ffc9a6", "#fff4ec"], stars: 0 },
  mentega: { sky: ["#fdeeb0", "#fef3c6", "#fff8dc", "#ffeeb4"], orb: "#ffc93c", halo: "#ffe08a", hills: ["#f2dd92", "#dfc162", "#a98a35"], water: ["#fbe7a4", "#fffae6"], stars: 0 },
  matcha: { sky: ["#dbe8c0", "#e7f0d0", "#f3f5dd", "#f5ecc8"], orb: "#fff3c4", halo: "#fffbe2", hills: ["#c2d6a0", "#9dbb74", "#5f8445"], water: ["#cfdfae", "#f5f7e8"], stars: 0 },
  awan: { sky: ["#a9d3f2", "#c3e1f7", "#dceffb", "#f3f6fb"], orb: "#fff1c9", halo: "#ffffff", hills: ["#bcd9ec", "#94bfdc", "#5c90b6"], water: ["#b5d9f0", "#f1f8fe"], stars: 0 },
  lavender: { sky: ["#d3c5f5", "#e0d5f8", "#eee6fb", "#fbdfe6"], orb: "#fff0dd", halo: "#fff6ee", hills: ["#cdbdf0", "#ad97e0", "#7c62b8"], water: ["#cfc0f2", "#f7f4ff"], stars: 0 },
  latte: { sky: ["#ecd9c2", "#f2e3cf", "#f8ecdc", "#f8dfc0"], orb: "#fff6e8", halo: "#fffaf2", hills: ["#e0c4a4", "#c49c74", "#7d5638"], water: ["#e3c8a8", "#faf3ea"], stars: 0 },
  beri: { sky: ["#2b1026", "#53193f", "#832b5a", "#d2587f"], orb: "#ffd0d8", halo: "#ff8fae", hills: ["#7a2751", "#53193d", "#30102a"], water: ["#7b2850", "#2b1220"], stars: 26 },
};

function dice(seed) {
  let value = seed * 7919 + 17;
  return (min = 0, max = 1) => { value = value * 16807 % 2147483647; return min + (max - min) * (value - 1) / 2147483646; };
}
const n = value => Math.round(value * 10) / 10;

// Punggung bukit yang halus. Merendah di depan matahari supaya potongannya terlihat.
function ridge(seed, base, height, step = 130) {
  const roll = dice(seed), points = [];
  for (let x = -step; x <= 1600 + step; x += step) {
    const open = Math.min(1, Math.abs(x - ORB_X) / 420) ** 1.6;
    points.push([x, base - roll(0.25, 1) * height * open]);
  }
  let d = `M${points[0][0]} 900V${n(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    d += `Q${x} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
  }
  return `${d}V900z`;
}

function stars(count, seed = 3) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => `<circle cx="${n(roll(0, 1600))}" cy="${n(roll(10, 440))}" r="${n(roll(0.9, 2.6))}" opacity="${n(roll(0.4, 1))}"/>`).join("");
}

function city(seed, from, to, low, high, fill, lights) {
  const roll = dice(seed);
  let out = "", lit = "";
  for (let x = from; x < to;) {
    const w = roll(34, 74), h = roll(low, high), top = HORIZON - h;
    out += `<path d="M${n(x)} ${HORIZON}V${n(top)}h${n(w)}V${HORIZON}z"/>`;
    if (roll() > 0.6) out += `<path d="M${n(x + w / 2 - 1.5)} ${n(top)}v-${n(roll(16, 40))}h3v60z"/>`;
    for (let wy = top + 12; wy < HORIZON - 12; wy += 15)
      for (let wx = x + 8; wx < x + w - 9; wx += 12)
        if (roll() > 0.52) lit += `<path fill="${lights[Math.floor(roll(0, lights.length))]}" d="M${n(wx)} ${n(wy)}h5v7h-5z"/>`;
    x += w + roll(2, 12);
  }
  return `<g fill="${fill}">${out}</g><g opacity=".9">${lit}</g>`;
}

const birds = (x, y, s = 1) => `<g fill="none" stroke-width="${3 / s}" stroke-linecap="round" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0q10-12 20 0q10-12 20 0M56 22q8-10 16 0q8-10 16 0M70-20q7-9 14 0q7-9 14 0"/></g>`;

const palm = (x, y, s, lean) => `<g transform="translate(${x} ${y}) scale(${s * lean} ${s})"><path d="M-7 0q6-90 34-168l9 3q-22 82-25 165z"/><path d="M32-168q-46-34-92 4 46-16 92-4zM32-168q-20-56-76-58 50 16 76 58zM32-168q2-54 56-70-34 28-56 70zM32-168q48-40 96-6-50-10-96 6zM32-168q50-4 74 46-34-34-74-46zM32-168q-46 0-64 48 26-34 64-48z"/></g>`;

// Yang khas di tiap tempat: berdiri di cakrawala, di kiri dan kanan matahari
const LANDMARKS = {
  senja: p => `<g fill="${p.hills[2]}"><path d="M770 604q120-34 250 0zM1370 604q120-40 260 0z"/>${palm(850, 590, 1.05, 1)}${palm(925, 592, 0.74, -1)}${palm(1478, 588, 1.2, -1)}${palm(1550, 590, 0.85, 1)}</g>
    <g stroke="${p.hills[2]}">${birds(860, 210, 1.1)}</g>`,
  laut: p => `<path fill="${p.hills[2]}" d="M1390 604q30-60 86-66 40-46 84 2 40 8 60 64z"/>
    <g stroke="#d9fff0">${birds(1330, 170, 0.9)}${birds(1420, 300, 0.7)}</g>`,
  neon: () => city(5, 760, 990, 90, 270, "#140d30", ["#00f0ff", "#ff2e88", "#ffe45e"]) + city(9, 1330, 1620, 130, 330, "#140d30", ["#00f0ff", "#b84dff", "#ff6eae"]) + city(12, -10, 750, 16, 64, "#1a1040", ["#00f0ff", "#ff2e88"]),
  pagi: p => `<g fill="${p.hills[2]}">${[[800, 1], [858, 1.35], [914, 0.9], [1400, 1.2], [1462, 1.6], [1530, 1.1]].map(([x, s]) => `<g transform="translate(${x} 604) scale(${s})"><path d="M-3 0v-40h6V0z"/><ellipse cy="-62" rx="24" ry="38"/></g>`).join("")}</g>
    <g transform="translate(985 604)"><path fill="#fff" d="M-40 0v-44h80V0z"/><path fill="#c8553d" d="M-52-42 0-86l52 44z"/><path fill="#5b7f8c" d="M-24-32h16v16h-16zM8-32h18V0H8z"/></g><g stroke="#4b7d86">${birds(830, 190, 1)}</g>`,
  merdeka: p => `<g>${[800, 862, 922, 1400, 1480, 1566].map((x, i) => { const s = [0.9, 1.1, 0.8, 1, 1.25, 0.95][i]; return `<g transform="translate(${x} 604) scale(${s})"><path fill="none" stroke="#f4d9d5" stroke-width="4" d="M0 0V-190q0-46 44-44"/>${[0, 1, 2, 3, 4, 5].map(k => `<path fill="${k % 2 ? "#f7efe9" : "#e8343f"}" d="M${2 + k * 0.5} ${-214 + k * 30}h${n(40 - k * 6)}l-3 30H${2 + k * 0.5}z"/>`).join("")}</g>`; }).join("")}</g>
    <g transform="translate(1000 604)"><path fill="${p.hills[2]}" d="M-34 0v-16h20l8-176h12l8 176h20V0z"/><path fill="#ffd166" d="M-8-192q8-34 8-34t8 34z"/></g>
    <g><path fill="none" stroke="#f4d9d5" stroke-width="2" d="M560 60q280 120 560 20t520 10"/>${Array.from({ length: 16 }, (_, i) => { const x = 590 + i * 64, y = 72 + Math.sin(i / 2.55) * 38 + (i > 8 ? 6 : 0); return `<path fill="${i % 2 ? "#f7efe9" : "#e8343f"}" d="M${x} ${n(y)}h34l-17 40z"/>`; }).join("")}</g>`,
  ramadan: p => `<g fill="${p.hills[2]}"><path transform="translate(120)" d="M690 604V474h26q6-70 84-104 78 34 84 104h26v130z"/><path transform="translate(120)" d="M640 604V300l14-44 14 44v304zM932 604V300l14-44 14 44v304zM630 330h48v10h-48zM922 330h48v10h-48z"/><path d="M1390 604V430l12-36 12 36v40h30q8-56 60-78 52 22 60 78h50v134z"/></g>
    <g fill="#f2d98b"><path transform="translate(120)" d="M798 370v-26h4v26zM800 344a11 11 0 1 1 9-18 9 9 0 1 0-9 18z"/><path transform="translate(120)" d="M782 604v-60q0-22 18-30 18 8 18 30v60zM720 570v-34q0-14 11-20 11 6 11 20v34zM858 570v-34q0-14 11-20 11 6 11 20v34z"/><path d="M1490 604v-46q0-18 14-24 14 6 14 24v46zM1440 580v-24q0-10 8-14 8 4 8 14v24z"/></g>
    <g><path fill="none" stroke="#e8c15a" stroke-width="2" d="M860 0v86M948 0v150M1350 0v120M1452 0v64M1540 0v170"/>${[[860, 86], [948, 150], [1350, 120], [1452, 64], [1540, 170]].map(([x, y]) => `<path fill="#e8c15a" d="M${x - 10} ${y}h20l8 14-6 40h-24l-6-40z"/><path fill="#fff3c4" d="M${x - 7} ${y + 18}h14l-3 28h-8z"/>`).join("")}</g>`,
  tahunbaru: p => { const roll = dice(21); return city(15, 760, 1000, 50, 180, "#120f33", ["#ffd23f", "#ff5da2"]) + city(17, 1330, 1620, 60, 210, "#120f33", ["#3bceac", "#ffd23f"]) + city(19, -10, 750, 14, 54, "#1a1645", ["#ffd23f", "#7b61ff"]) +
    [[820, 210, 110, "#ff5da2"], [1400, 150, 140, "#3bceac"], [960, 96, 84, "#ffd23f"], [1510, 330, 90, "#ff8f6b"], [1180, 78, 60, "#9d8cff"]].map(([x, y, r, c]) => `<g stroke="${c}" fill="${c}" stroke-width="4" stroke-linecap="round">${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, k = r * roll(0.8, 1.05); return `<path d="M${n(x + Math.cos(a) * r * 0.32)} ${n(y + Math.sin(a) * r * 0.32)}L${n(x + Math.cos(a) * k * 0.8)} ${n(y + Math.sin(a) * k * 0.8)}"/><circle cx="${n(x + Math.cos(a) * k)}" cy="${n(y + Math.sin(a) * k)}" r="3" stroke="none"/>`; }).join("")}</g>`).join(""); },
  dracula: p => `<g fill="${p.hills[2]}"><path transform="translate(120)" d="M560 604q60-20 90-90 40-30 110-34h110q50 30 90 124z"/><path transform="translate(120)" d="M700 500V350h34V300l22-56 22 56v80h28V270l26-70 26 70v120h22v110z"/><path d="M1392 604q40-70 90-80 70 10 140 80z"/><path d="M1450 540v-90l18-50 18 50v20h24v-50l16-46 16 46v120z"/></g>
    <g fill="#ffb3e0"><path transform="translate(120)" d="M748 320h14v20h-14zM824 300h14v22h-14zM824 350h14v22h-14zM748 400h14v20h-14z"/><path d="M1462 470h11v16h-11zM1520 450h11v16h-11z"/></g>
    <g fill="${p.hills[2]}">${[[960, 210, 1.2], [1030, 160, 0.8], [1350, 230, 1], [1290, 140, 0.7], [1210, 90, 0.8]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0q-8-14-22-16-14 2-30 16 14-4 20 8 8-8 18 0 6-6 14 4 8-10 14-4 10-8 18 0 6-12 20-8-16-14-30-16-14 2-22 16z"/>`).join("")}</g>`,
  catppuccin: p => `<path fill="${p.hills[2]}" d="M710 604q90-70 210-70t190 70zM1370 604q100-60 250-60v60z"/>
    <g fill="${p.hills[2]}" transform="translate(915 540) scale(1.25)"><path d="M-34 0q-10-70 34-84 44 14 34 84z"/><circle cy="-98" r="27"/><path d="m-26-106-2-36 24 16zM26-106l2-36-24 16z"/><path fill="none" stroke="${p.hills[2]}" stroke-width="11" stroke-linecap="round" d="M30-8q50 6 52-34 0-24 18-22"/></g>
    <g fill="${p.hills[2]}" transform="translate(1500 552) scale(.72)"><path d="M-34 0q-10-70 34-84 44 14 34 84z"/><circle cy="-98" r="27"/><path d="m-26-106-2-36 24 16zM26-106l2-36-24 16z"/><path fill="none" stroke="${p.hills[2]}" stroke-width="11" stroke-linecap="round" d="M-30-8q-50 6-52-34 0-24-18-22"/></g>`,
  tokyonight: p => `<path fill="#3a437d" transform="translate(245)" d="M330 604 610 330q40-30 80 0l280 274z"/><path fill="#dfe6ff" transform="translate(245)" d="m540 398 70-68q40-30 80 0l70 68-36-12-28 30-30-34-36 34-34-30z"/>` + city(23, 770, 960, 30, 110, "#171a33", ["#e0af68", "#7dcfff"]) + city(27, 1340, 1620, 60, 200, "#171a33", ["#e0af68", "#bb9af7", "#7dcfff"]) +
    `<g transform="translate(1020 604)"><path fill="none" stroke="#f7768e" stroke-width="7" stroke-linejoin="round" d="M-58 0Q-14-120-7-270H7Q14-120 58 0M-7-270 0-330l7 60M-44-40h88M-32-84h64M-22-132h44M-14-184h28M-44-40l76-44M44-40l-76-44M-32-84l54-48M32-84l-54-48M-22-132l36-52M22-132l-36-52"/><path fill="#ffd7a0" d="M-30-94h60v12h-60zM-15-194h30v10h-30z"/></g>`,
  sakura: p => { const roll = dice(41), tree = (x, s) => `<g transform="translate(${x} 604) scale(${s})"><path fill="none" stroke="#7d4a55" stroke-width="13" stroke-linecap="round" d="M0 0q-8-58 4-118M2-92q-34-18-52-46M4-104q30-16 50-48"/>${[["#f08fb0", -58, -150, 46], ["#f6a9c2", 56, -160, 50], ["#f7b4ca", 0, -186, 62], ["#fbc9d8", -30, -196, 34], ["#fbc9d8", 30, -178, 28]].map(([c, cx, cy, r]) => `<circle fill="${c}" cx="${cx}" cy="${cy}" r="${r}"/>`).join("")}</g>`;
    return tree(810, 0.95) + tree(905, 1.35) + tree(1420, 1.1) + tree(1535, 1.6) + `<g fill="#ee8dae">${Array.from({ length: 34 }, () => `<ellipse transform="translate(${n(roll(740, 1600))} ${n(roll(210, 590))}) rotate(${n(roll(0, 180))})" rx="7" ry="3.600" opacity="${n(roll(0.5, 1))}"/>`).join("")}</g>`; },
  peach: p => { const balloon = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${a}" d="M0-84c50 0 78 36 78 76 0 42-44 66-62 92h-32c-18-26-62-50-62-92 0-40 28-76 78-76z"/><path fill="${b}" d="M0-84c20 0 32 36 32 76 0 42-18 66-24 92H-8c-6-26-24-50-24-92 0-40 12-76 32-76z"/><path fill="none" stroke="#8a4a35" stroke-width="2.500" d="m-14 84 4 24M14 84l-4 24"/><path fill="#8a4a35" d="M-13 108h26l-4 22H-9z"/></g>`;
    return `<path fill="${p.hills[2]}" d="M720 604q110-46 230 0zM1340 604q130-64 280-8v8z"/>` + balloon(880, 350, 1.25, "#e8694a", "#fff0e2") + balloon(1000, 190, 0.62, "#3f938b", "#d8efe6") + balloon(1480, 260, 1, "#fff0e2", "#e8694a") + balloon(1375, 120, 0.5, "#c65b83", "#ffe0e4") + `<g stroke="#a4563f">${birds(800, 160, 0.8)}</g>`; },
  mentega: p => { const flower = (x, s) => `<g transform="translate(${x} 606) scale(${s})"><path fill="none" stroke="#7a8a3a" stroke-width="7" d="M0 0q-5-44 0-88"/><path fill="#7a8a3a" d="M0-26q26-22 40-12-14 22-40 12zM0-40q-26-22-40-12 14 22 40 12z"/><g fill="#f6b81f">${Array.from({ length: 12 }, (_, i) => `<ellipse transform="translate(0 -104) rotate(${i * 30})" cy="-25" rx="8" ry="17"/>`).join("")}</g><circle cy="-104" r="16" fill="#6b4a1c"/></g>`;
    return `<g transform="translate(925 604)"><path fill="#fffaf0" d="M-36 0-24-150h48L36 0z"/><path fill="#b5652f" d="M-30-150q30-46 60 0z"/><path fill="#8a6a30" d="M-10 0v-34q10-14 20 0V0zM-7-98h14v20H-7z"/><g transform="translate(0 -154) rotate(24)">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path fill="none" stroke="#8a6a30" stroke-width="5" d="M0 0v-118"/><path fill="#fff" stroke="#8a6a30" stroke-width="3" d="M3-112h26v82H3z"/></g>`).join("")}<circle r="8" fill="#8a6a30"/></g></g>` + [[770, 0.9], [820, 1.15], [1010, 0.8], [1400, 1], [1450, 1.35], [1506, 1.05], [1564, 1.5]].map(([x, s]) => flower(x, s)).join(""); },
  matcha: p => { const rows = (x, w, h, k) => Array.from({ length: k }, (_, i) => { const y = 604 - h + i * h / k, half = w * (0.34 + 0.66 * (i + 1) / k) / 2; return `<path stroke="${i % 2 ? "#739a52" : "#5f8445"}" stroke-width="${n(h / k + 1)}" stroke-linecap="round" fill="none" d="M${n(x - half)} ${n(y + 14)}q${n(half)}-26 ${n(half * 2)} 0"/>`; }).join("");
    return `<path fill="#5f8445" d="M720 610V590q130-60 270 0v20zM1360 610V580q120-60 260 0v30z"/>` + rows(860, 290, 130, 6) + rows(1500, 330, 190, 8) + `<g transform="translate(886 480)"><path fill="#fbf6e2" d="M-34 0v-44h68V0z"/><path fill="#7b4a2b" d="M-60-40q40-6 60-38 20 32 60 38z"/><path fill="#7b4a2b" d="M-8 0v-28H8V0zM-28-30h12v12h-12zM16-30h12v12H16z"/></g><g stroke="#55743d">${birds(1370, 200, 0.9)}</g>`; },
  awan: p => { const kite = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="none" stroke="#5c90b6" stroke-width="2.500" d="M0 60q-30 60 6 120t-26 130"/><path fill="${a}" d="M0-62 44 0 0 62z"/><path fill="${b}" d="M0-62-44 0 0 62z"/><path fill="${a}" d="m-4 96-18-9v18zM2 96l18-9v18zM2 150l-18-9v18zM8 150l18-9v18z"/></g>`, puff = (x, y, s) => `<path fill="#fff" transform="translate(${x} ${y}) scale(${s})" d="M-90 30a30 30 0 0 1 6-60 46 46 0 0 1 84-20 38 38 0 0 1 62 24 29 29 0 0 1 22 56z"/>`;
    return puff(800, 470, 1.1) + puff(950, 540, 1.3) + puff(1420, 520, 1.3) + puff(1560, 440, 1.2) + puff(1500, 170, 0.7) + kite(880, 240, 1.1, "#e27a9d", "#ffd3df") + kite(1450, 260, 0.9, "#f5c65b", "#fff0c4") + kite(990, 150, 0.55, "#7f78d2", "#d9d5fa") + `<path fill="#fff" d="M700 604q40-50 100-30 50-56 120-14 60-30 100 44zM1330 604q40-56 110-30 60-54 120-6 40-14 70 6v30z"/>`; },
  lavender: p => { const field = (x, w, h) => { const roll = dice(Math.round(x)); let out = ""; for (let r = 0; r < 5; r++) { const y = 606 - h * (1 - r / 5), k = 9 + r * 2, half = w * (0.6 + r * 0.1) / 2; for (let i = 0; i < k; i++) { const px = x - half + i * 2 * half / (k - 1), t = 14 + r * 5; out += `<ellipse cx="${n(px + roll(-3, 3))}" cy="${n(y)}" rx="${n(4 + r * 1.3)}" ry="${t}" fill="${["#8f74d0", "#7c62b8", "#a58be2"][i % 3]}"/>`; } } return out; }, cypress = (x, s) => `<path fill="#4f6b57" transform="translate(${x} 560) scale(${s})" d="M0-150q26 60 18 150h-36q-8-90 18-150z"/>`;
    return `<path fill="#9b83d6" d="M700 610v-40q150-60 300 0v40zM1340 610v-46q140-60 290 0v46z"/>` + cypress(810, 0.9) + cypress(842, 1.15) + cypress(1540, 1.2) + cypress(1578, 0.9) + `<g transform="translate(915 566)"><path fill="#fff6ea" d="M-48 0v-60h96V0z"/><path fill="#c9745c" d="M-60-56 0-98l60 42z"/><path fill="#8a6aa8" d="M-32-42h18v20h-18zM14-42h18v20H14zM-8 0v-32H8V0z"/></g>` + field(870, 300, 34) + field(1490, 330, 40); },
  latte: p => { const house = (x, w, h, wall, roof, awning) => `<g transform="translate(${x} 604)"><path fill="${wall}" d="M0 0v-${h}h${w}V0z"/><path fill="${roof}" d="M-8-${h}l14-34h${w - 12}l14 34z"/>${[0, 1, 2].map(i => `<path fill="#6d4a30" d="M${n(w * (0.14 + i * 0.29))}-${h - 16}h${n(w * 0.16)}v26h-${n(w * 0.16)}z"/>`).join("")}<path fill="#5b3b25" d="M8 0v-46h${w - 16}V0z"/><path fill="#ffe3ac" d="M14-6v-34h${n(w * 0.46)}v34zM${n(w * 0.66)} 0v-40h${n(w * 0.2)}V0z"/>${Array.from({ length: 8 }, (_, i) => `<path fill="${i % 2 ? "#fff8ec" : awning}" d="M${n(i * w / 8)}-68h${n(w / 8 + 0.4)}v20q-${n(w / 16)} 10-${n(w / 8)} 0z"/>`).join("")}</g>`;
    return house(752, 116, 150, "#f6e6cf", "#8a5a3c", "#b5533c") + house(872, 104, 196, "#e7c9a5", "#6d4630", "#5f7350") + house(1392, 110, 170, "#e7c9a5", "#6d4630", "#b5533c") + house(1506, 122, 214, "#f6e6cf", "#8a5a3c", "#8f5a33") +
    `<g fill="none" stroke="#fffaf2" stroke-width="9" stroke-linecap="round" opacity=".8"><path d="M930 356q-22-26 0-52t0-52M1560 340q-22-26 0-52t0-52"/></g>`; },
  beri: p => { const wheel = (x, y, r) => `<g transform="translate(${x} ${y})"><path fill="none" stroke="#f7b6cd" stroke-width="5" d="m-${n(r * 0.52)} ${604 - y}L0 0l${n(r * 0.52)} ${604 - y}"/><circle r="${r}" fill="none" stroke="#f7b6cd" stroke-width="5"/><circle r="${n(r * 0.72)}" fill="none" stroke="#f7b6cd" stroke-width="2.500"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, cx = Math.cos(a) * r, cy = Math.sin(a) * r; return `<path stroke="#f7b6cd" stroke-width="2.500" d="M0 0L${n(cx)} ${n(cy)}"/><path fill="${["#ff6b93", "#ffd08a", "#c99beb"][i % 3]}" d="M${n(cx - 13)} ${n(cy + 4)}h26v12q-13 14-26 0z"/><circle cx="${n(cx)}" cy="${n(cy)}" r="5" fill="#fff1d6"/>`; }).join("")}<circle r="11" fill="#fff1d6"/></g>`, tent = (x, w, h, c) => `<g transform="translate(${x} 604)">${Array.from({ length: 6 }, (_, i) => `<path fill="${i % 2 ? "#ffe6ec" : c}" d="M${n(w * (i / 6 - 0.5))} 0L${n(w * (i / 6 - 0.5) * 0.9)}-${n(h * 0.55)} 0-${h} ${n(w * ((i + 1) / 6 - 0.5) * 0.9)}-${n(h * 0.55)} ${n(w * ((i + 1) / 6 - 0.5))} 0z"/>`).join("")}<path fill="#ffd08a" d="M0-${h}v-26l22 9-22 9z"/></g>`;
    return wheel(890, 420, 128) + tent(785, 96, 92, "#d9486f") + tent(1000, 84, 78, "#8f5bb5") + tent(1420, 130, 128, "#d9486f") + tent(1550, 150, 160, "#b23a63") + `<path fill="none" stroke="#f7b6cd" stroke-width="2" d="M1420 476q60 40 130-32"/><g fill="#ffd08a">${[[1445, 488], [1470, 494], [1496, 487], [1522, 470]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("")}</g>`; },
};

// Perahu mengapung di depan garis air
const BOATS = {
  senja: `<g transform="translate(60 14)"><path fill="#1b1426" d="M690 634h150q-14 30-46 30h-62q-28 0-42-30zM756 630V516l70 108z"/><path fill="#ffc66d" d="m748 540-40 84h40z"/></g>`,
  laut: `<g transform="translate(880 640) scale(1.35)"><path fill="#04161f" d="M-96-4q104 20 206-20-10 48-38 54H-60q-28-6-36-34z"/><path fill="#ff7a70" d="M-52-16q16-52 4-112 36 50 44 108zM6-24q18-66 4-140 44 62 52 134z"/><path fill="#f7d774" d="M-60-16q-16-34-36-44l-2 40zM72-32q22-26 16-70 26 34 30 64z"/><path fill="#04161f" d="M-50-136h3v128h-3zM8-172h3V-8H8z"/></g>`,
};

function parts(id, options = {}) {
  const p = PLACES[id], cut = HORIZON - ORB_R * 0.232, roll = dice(31);
  const glints = Array.from({ length: 15 }, (_, i) => { const w = roll(30, 210) * (1 - i / 22), y = HORIZON + 18 + i * 17; return `<path d="M${n(ORB_X - w + roll(-50, 50))} ${n(y)}h${n(w * 2)}"/>`; }).join("");
  const ripples = Array.from({ length: 34 }, () => { const w = roll(30, 150); return `<path d="M${n(roll(-20, 1560))} ${n(roll(HORIZON + 16, 890))}h${n(w)}"/>`; }).join("");
  const u = options.uid;
  return {
    sky: `<defs><linearGradient id="${u}s" x2="0" y2="1">${p.sky.map((c, i) => `<stop offset="${[0, 0.42, 0.78, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient><radialGradient id="${u}h"><stop stop-color="${p.halo}" stop-opacity=".75"/><stop offset="1" stop-color="${p.halo}" stop-opacity="0"/></radialGradient></defs><path fill="url(#${u}s)" d="M0 0h1600V${HORIZON}H0z"/>${options.orb === false ? "" : `<circle cx="${ORB_X}" cy="${cut}" r="470" fill="url(#${u}h)"/>`}`,
    stars: `<g fill="#fff">${stars(p.stars)}</g>`,
    stars2: `<g fill="#fff">${stars(p.stars, 8)}</g>`,
    orb: options.orb === false ? "" : `<clipPath id="${u}c"><path d="M0-200h1600V${HORIZON}H0z"/></clipPath><circle clip-path="url(#${u}c)" cx="${ORB_X}" cy="${cut}" r="${ORB_R}" fill="${p.orb}"/>`,
    far: `<path fill="${p.hills[0]}" d="${ridge(id.length + 4, HORIZON + 6, 210)}"/>`,
    mid: `<path fill="${p.hills[1]}" d="${ridge(id.length + 11, HORIZON + 8, 120, 100)}"/>`,
    marks: LANDMARKS[id](p),
    boat: BOATS[id] ?? "",
    water: `<defs><linearGradient id="${u}w" x2="0" y2="1"><stop stop-color="${p.water[0]}"/><stop offset=".62" stop-color="${p.water[1]}"/></linearGradient><clipPath id="${u}d"><path d="M0 ${n(cut + ORB_R * 0.482)}h1600V900H0z"/></clipPath></defs><path fill="url(#${u}w)" d="M0 ${HORIZON}h1600v300H0z"/>${options.orb === false ? "" : `<circle clip-path="url(#${u}d)" cx="${ORB_X}" cy="${n(cut)}" r="${ORB_R}" fill="${p.orb}" opacity=".5"/><g stroke="${p.orb}" stroke-width="4" stroke-linecap="round" opacity=".55">${glints}</g>`}`,
    ripples: `<g stroke="${p.orb}" stroke-width="3" stroke-linecap="round" opacity=".2">${ripples}</g>`,
  };
}

let scenes = 0;
const layer = (name, inner, box = "0 0 1600 900") => `<svg class="layer ${name}" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;

// Pemandangan besar: tiap lapisan SVG terpisah, supaya geraknya ditangani kartu grafis tanpa menggambar ulang
function bigScene(id, options = {}) {
  const p = parts(id, { ...options, uid: `p${++scenes}` });
  return layer("sky", p.sky) + layer("stars", p.stars) + layer("stars late", p.stars2) + layer("orb", p.orb) + layer("far", p.far) + layer("mid", p.mid + p.marks) + layer("water", p.water) + layer("ripples", p.ripples) + (p.boat && layer("boat", p.boat));
}

// Pemandangan kecil, satu SVG diam, dipusatkan di matahari
function smallScene(id, box = "700 60 860 780", options = {}) {
  const p = parts(id, { ...options, uid: `p${++scenes}` });
  return layer("whole", p.sky + p.stars + p.orb + p.far + p.mid + p.marks + p.water + p.ripples + p.boat, box);
}
