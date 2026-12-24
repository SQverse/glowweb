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
    ctx.drawImage(image, (p.screenWidth - width) / 2, (p.screenHeight - height) / 2, width, height);
  }
  ctx.restore();
}

// ---------- warna: tinta mengikuti terang-gelapnya wallpaper, aksen dari tema. Gaya lain memakai warna dari dress()

const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function paintColors() {
  const { data: px } = backdrop.getContext("2d").getImageData(0, 0, backdrop.width, backdrop.height);
  let behind = 0, count = 0;
  for (let i = 0; i < px.length; i += 4 * 97, count++) behind += brightness([px[i], px[i + 1], px[i + 2]]);
  behind /= count;
  const dark = contrast(1, behind) >= contrast(0, behind);
  const ink = dark ? 255 : 0;
  let accent = channels(data.colors.a1);
  for (let i = 0; i < 20 && contrast(brightness(accent), behind) < 4.5; i++) {
    accent = accent.map(v => v + (ink - v) * 0.1);
  }
  const root = document.documentElement.style;
  root.setProperty("--ink", dark ? "#fff" : "#111");
  root.setProperty("--shade", dark ? "#111" : "#fff");
  root.setProperty("--accent", `rgb(${accent.map(Math.round)})`);
  if (data.style === "cahaya") hooks.paint?.(`rgb(${accent.map(Math.round)})`, dark ? "#fff" : "#111");
  else hooks.paint?.(data.colors.glow, getComputedStyle(document.documentElement).getPropertyValue("--scene-ink").trim() || data.colors.fg);
}

async function loadImage(src) {
  if (!src) return null;
  const next = new Image();
  next.src = src;
  try {
    await next.decode();
    return next;
  } catch {
    return null;
  }
}

// ---------- dipanggil glowdesk.py

window.glowdesk = {
  async update(next) {
    const changed = next.wallpaper.src !== data?.wallpaper.src;
    const [loaded, restyled] = await Promise.all([changed ? loadImage(next.wallpaper.src) : image, dress(next)]);
    data = next;
    image = loaded;
    drawBackdrop();
    paintColors();
    if (restyled) hooks.restyle?.();
    hooks.render(Date.now());
  },
  setAwake: awake => hooks.setAwake?.(awake),
  move(placement) {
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
