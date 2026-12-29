// Dipakai semua widget: latar transparan, warna, geser, dan menu klik kanan.
// Tiap widget cukup memanggil startWidget({ render, ... }); lihat pemakaian hooks di bawah.
const $ = id => document.getElementById(id);
const MINUTE = 60_000;

const clockFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const clock = at => clockFormat.format(at).replace(".", ":");

let data = null, image = null, hooks = {}, drawnMinute = null, settle = null;

const backdrop = document.createElement("canvas");
backdrop.id = "backdrop";
const menu = document.createElement("div");
menu.id = "menu";
menu.hidden = true;
function menuButton([label, action, english]) {
  const button = document.createElement("button");
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.en = english;
  return button;
}
menu.append(...[
  ["Pengaturan", "open_settings", "Settings"],
  ["Ke posisi awal", "reset_position", "Reset position"],
  ["Sembunyikan", "hide", "Hide"],
  ["Matikan Glowdesk", "quit", "Quit Glowdesk"],
  ["Batal", "", "Cancel"],
].map(menuButton));
document.body.prepend(backdrop);
document.body.append(menu);

// ---------- wallpaper di belakang widget

function drawBackdrop() {
  const { wallpaper, placement: p } = data;
  // Letak widget di layar, dipakai gaya Peta supaya garis konturnya menyambung antar widget
  for (const side of ["x", "y"]) document.documentElement.style.setProperty(`--${side}`, `${-p[side] * innerWidth / p.width}px`);
  if (backdrop.width !== p.width || backdrop.height !== p.height) {
    backdrop.width = p.width;
    backdrop.height = p.height;
  }
  const ctx = backdrop.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = wallpaper.background;
  ctx.fillRect(0, 0, p.width, p.height);
  if (!image) return;
  ctx.save();
  ctx.translate(-p.x, -p.y);
  const { naturalWidth: w, naturalHeight: h } = image;
  if (wallpaper.fit === "tile") {
    ctx.fillStyle = ctx.createPattern(image, "repeat");
    ctx.fillRect(0, 0, p.screenWidth, p.screenHeight);
  } else {
    const ratios = [p.screenWidth / w, p.screenHeight / h];
    const scale = { fill: Math.max(...ratios), fit: Math.min(...ratios), center: 1 }[wallpaper.fit];
    const width = scale ? w * scale : p.screenWidth, height = scale ? h * scale : p.screenHeight;
    // Pilihan Fill: Windows memotong sepertiga dari atas dan dua pertiga dari bawah
    const top = (p.screenHeight - height) / (wallpaper.fit === "fill" ? 3 : 2);
    ctx.drawImage(image, (p.screenWidth - width) / 2, top, width, height);
  }
  ctx.restore();
}

// ---------- warna: tinta mengikuti terang-gelapnya wallpaper, aksen dari tema. Gaya lain memakai warna dari dress()

function paintColors() {
  const { data: px } = backdrop.getContext("2d").getImageData(0, 0, backdrop.width, backdrop.height);
  const spots = [], at = i => brightness([px[i], px[i + 1], px[i + 2]]);
  let rough = 0;  // titik yang terangnya jauh berbeda dari titik 8 px di sebelahnya: tekstur yang mengganggu tulisan
  for (let i = 0; i < px.length; i += 4 * 97) {
    spots.push(at(i));
    if (i + 32 < px.length && ratio(spots.at(-1), at(i + 32)) > 1.3) rough++;
  }
  // Polos tidak punya alas, jadi tintanya mengikuti sebagian besar latar; rata-rata mudah tertarik satu matahari terang
  const behind = data.style === "polos" ? [...spots].sort((a, b) => a - b)[spots.length >> 1] : spots.reduce((sum, v) => sum + v, 0) / spots.length;
  const dark = ratio(1, behind) >= ratio(0, behind);
  const ink = dark ? 255 : 0;
  const accent = readable(channels(data.colors.a1), behind, ink);
  // Wallpaper ramai: satu warna tinta tidak terbaca di semua titiknya, jadi gaya yang tulisannya tanpa alas (Polos) memberi alas
  const lost = spots.filter(v => ratio(dark ? 1 : 0.006, v) < 4.5).length / spots.length;
  document.documentElement.classList.toggle("busy", lost > 0.12 || rough / spots.length > 0.25);
  const root = document.documentElement.style;
  root.setProperty("--ink", dark ? "#fff" : "#111");
  root.setProperty("--shade", dark ? "#111" : "#fff");
  root.setProperty("--accent", accent);
  root.setProperty("--accent-dark", readable(channels(data.colors.a1), 0.008, 255));  // untuk dipakai di atas #161616
  if (data.style === "cahaya") hooks.paint?.(accent, dark ? "#fff" : "#111");
  else hooks.paint?.(data.colors.glow, getComputedStyle(document.documentElement).getPropertyValue("--scene-ink").trim() || data.colors.fg);
}

// Browser bisa menahan decode() dan tanda CSS siap tanpa batas. Tidak satu pun boleh menahan data baru.
const late = {};  // langkah yang pernah lewat batas, dibaca pengujian
const within = (ms, step, work) => Promise.race([work, new Promise(done => setTimeout(done, ms, "late"))])
  .then(result => (result === "late" && (late[step] = (late[step] ?? 0) + 1), result));

const again = (src, mark) => src + (src.includes("?") ? "&" : "?") + mark;  // alamat baru, supaya tidak diambil dari cache
async function loadImage(src) {
  if (!src) return null;
  for (let turn = 1; turn <= 6; turn++) {  // berkasnya bisa sedang ditulis ulang oleh Windows
    const next = new Image();
    next.src = turn > 1 ? again(src, `lagi=${turn}`) : src;
    try {
      if (await within(3000, "gambar", next.decode()) !== "late" || next.naturalWidth) return next;
    } catch {
      await new Promise(done => setTimeout(done, 250 * turn));
    }
  }
  return null;
}

// Gambar besar (wallpaper 4K) kadang gagal digambar tanpa galat saat semua widget memuatnya bersamaan:
// kanvasnya tinggal warna latar. Kalau begitu, muat dan gambar lagi.
function blank() {
  const { width, height } = backdrop, { data: px } = backdrop.getContext("2d").getImageData(0, 0, width, height);
  const step = 4 * Math.max(1, Math.floor(width * height / 400));
  for (let i = step; i < px.length; i += step) if (px[i] !== px[0] || px[i + 1] !== px[1] || px[i + 2] !== px[2]) return false;
  return true;
}

let repairing = false, plain = null;  // plain: wallpaper yang memang satu warna, tidak perlu dicoba terus
async function repair() {
  if (repairing || plain === data.wallpaper.src) return;
  repairing = true;
  for (let turn = 1; turn <= 6 && data.wallpaper.src && blank(); turn++) {
    await new Promise(done => setTimeout(done, 300 * turn));
    const { src } = data.wallpaper;
    const fresh = await loadImage(again(src, `ulang=${turn}`));
    if (src !== data.wallpaper.src) continue;
    image = fresh ?? image;
    drawBackdrop();
    paintColors();
    window.glowdesk.repaired = turn;
  }
  if (data.wallpaper.src && blank()) plain = data.wallpaper.src;
  repairing = false;
}

// ---------- dipanggil glowdesk.py

// Hurufnya baru siap setelah isinya digambar: ukur dan gambar lagi
addEventListener("fontslate", () => {
  if (!data) return;
  hooks.restyle?.();
  hooks.render(Date.now());
});

let latest = 0, restyle = false;  // update() yang datang selagi yang lama masih memuat, yang lama dilepas
let placed = null;  // letak terbaru, juga yang datang selagi update() menunggu gambarnya

window.glowdesk = {
  async update(next) {
    placed = null;
    const turn = ++latest, changed = next.wallpaper.src !== data?.wallpaper.src;
    const [loaded, restyled] = await Promise.all([changed ? loadImage(next.wallpaper.src) : image, within(3000, "css", dress(next))]);
    restyle ||= Boolean(restyled);
    if (turn !== latest) return;
    data = next;
    if (placed) data.placement = placed;
    image = loaded;
    drawBackdrop();
    paintColors();
    repair();
    if (restyle) hooks.restyle?.();
    restyle = false;
    hooks.render(Date.now());
  },
  setAwake: awake => hooks.setAwake?.(awake),
  move(placement) {
    placed = placement;
    if (!data) return;
    data.placement = placement;
    drawBackdrop();
    clearTimeout(settle);
    settle = setTimeout(paintColors, 120);
  },
};

// ---------- mouse dan menu

function showMenu(visible) {
  if (menu.hidden === !visible) return;
  menu.hidden = !visible;
  hooks.menuChanged?.(visible);
}

document.addEventListener("pointerdown", async event => {
  if (event.button !== 0 || !menu.hidden || hooks.busy?.() || !window.pywebview) return;
  const moved = await window.pywebview.api.start_drag();
  if (!moved) hooks.click?.();
});
addEventListener("contextmenu", event => {
  event.preventDefault();
  showMenu(true);
});
menu.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  showMenu(false);
  if (button.dataset.action) window.pywebview?.api[button.dataset.action]();
});
addEventListener("keydown", event => { if (event.key === "Escape") showMenu(false); });

function startWidget(widget) {
  hooks = widget;
  menu.prepend(...(widget.menu ?? []).map(menuButton));
  setInterval(() => {
    const minute = Math.floor(Date.now() / MINUTE);
    if (data && minute !== drawnMinute) {
      drawnMinute = minute;
      hooks.render(Date.now());
    }
  }, 1000);
}
