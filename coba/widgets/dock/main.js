const SMALL = 24, LARGE = 42, REACH = 85;  // ukuran ikon dan jangkauan pembesarannya, pixel CSS
const apps = $("apps"), dock = $("dock");
const buttons = new Map();
const api = () => window.pywebview.api;

// Dock bisa berdiri (kiri, kanan) atau mendatar (atas, bawah), tergantung gayanya
const flat = () => ["top", "bottom"].includes(document.documentElement.dataset.edge);
const head = box => (flat() ? box.left : box.top), tail = box => (flat() ? box.right : box.bottom);
const along = event => (flat() ? event.clientX : event.clientY);
const boxOf = button => { const { left, top, right, bottom } = button.getBoundingClientRect(); return [left, top, right, bottom]; };
const accentNow = () => {
  const style = getComputedStyle(document.documentElement);
  return (style.getPropertyValue("--lit") || style.getPropertyValue("--accent-dark")).trim();
};

// ---------- tinta di atas wallpaper: atas dan bawah dock bisa sangat berbeda terangnya

let tinted = 0;  // jumlah aplikasi saat terakhir dihitung
function tint() {
  tinted = apps.children.length;
  for (const side of [$("desktop"), apps, $("status")]) {
    side.classList.toggle("tinted", data.style === "cahaya");
    if (data.style !== "cahaya") continue;
    const box = side.getBoundingClientRect(), scale = backdrop.width / innerWidth;
    const height = Math.max(1, Math.round(Math.max(box.height, 12) * scale));
    const { data: px } = backdrop.getContext("2d").getImageData(0, Math.max(0, Math.round(box.top * scale)), backdrop.width, height);
    const rows = [];  // terangnya tiap 12 baris
    for (let y = 0; y < height; y += 12) {
      let sum = 0, count = 0;
      for (let i = y * backdrop.width * 4; i < Math.min(y + 12, height) * backdrop.width * 4; i += 4 * 7, count++) sum += brightness([px[i], px[i + 1], px[i + 2]]);
      rows.push(sum / count);
    }
    const worst = ink => Math.min(...rows.map(row => ratio(ink, row)));
    const white = worst(1) >= worst(0.006), average = rows.reduce((a, b) => a + b) / rows.length;
    side.classList.toggle("mixed", Math.max(worst(1), worst(0.006)) < 4.5);
    side.style.setProperty("--side-ink", white ? "#fff" : "#111");
    side.style.setProperty("--side-shade", white ? "#111" : "#fff");
    side.style.setProperty("--side-accent", readable(channels(data.colors.a1), average, white ? 255 : 0));
  }
}
// ---------- ikon membesar mengikuti kursor

function magnify(y) {  // hanya di Cahaya; gaya lain menyorot ikonnya lewat CSS
  if (data?.style !== "cahaya") return apps.querySelectorAll("[style]").forEach(button => button.classList.contains("app") && button.style.removeProperty("--size"));
  // Diukur dari posisi normalnya, supaya ikon tidak bergetar saat tetangganya bergeser
  let top = apps.getBoundingClientRect().top;
  for (const button of apps.children) {
    const center = top + (SMALL + 18) / 2;
    const near = y === null ? 0 : Math.max(0, 1 - Math.abs(y - center) / REACH);
    button.style.setProperty("--size", `${SMALL + (LARGE - SMALL) * near * near * (3 - 2 * near)}px`);
    top += SMALL + 18;
  }
}

apps.addEventListener("pointermove", event => {
  if (drag?.moved || data?.style !== "cahaya") return;
  // Ikon yang membesar mendorong yang di bawahnya; posisi kursor dikembalikan ke skala normal
  const start = apps.getBoundingClientRect().top;
  let normal = start;
  for (const button of apps.children) {
    const box = button.getBoundingClientRect();
    if (event.clientY < box.bottom) {
      normal += Math.max(0, (event.clientY - box.top) / box.height) * (SMALL + 18);
      break;
    }
    normal += SMALL + 18;
  }
  magnify(normal);
});
apps.addEventListener("pointerleave", () => magnify(null));

// ---------- daftar aplikasi

function makeButton(item) {
  const button = document.createElement("button");
  button.className = "app";
  button.dataset.key = item.key;
  let face;
  if (!item.white && item.image) {
    face = Object.assign(new Image(), { src: item.image, alt: "" });
  } else {
    face = Object.assign(document.createElement("span"), { className: "glyph" });
    if (item.white) face.style.setProperty("--icon", `url("${item.white}")`);
    else Object.assign(face, { className: "glyph letter", textContent: item.name[0].toUpperCase() });
  }
  button.append(face);
  return button;
}

function drawApps(items) {
  if (drag?.moved) return;  // urutan sedang diatur pengguna; digambar lagi setelah dilepas
  for (const [key, button] of buttons) {
    if (!items.some(item => item.key === key)) {
      button.remove();
      buttons.delete(key);
    }
  }
  items.forEach((item, i) => {
    if (!buttons.has(item.key)) buttons.set(item.key, makeButton(item));
    const button = buttons.get(item.key);
    if (apps.children[i] !== button) apps.insertBefore(button, apps.children[i] ?? null);
    button.classList.toggle("running", item.count > 0);
    button.classList.toggle("pinned", item.pinned);
    button.classList.toggle("active", item.active);
    button.dataset.accounts = item.accounts ? "1" : "";
    // Aplikasi yang jalan sudah punya pratinjau berisi judul jendelanya; tooltip hanya akan menutupinya
    button.title = item.count ? "" : item.name;
    button.setAttribute("aria-label", item.name);
  });
}

// ---------- status

let status = null;  // disimpan untuk digambar ulang saat bahasanya berganti
function drawStatus(next) {
  status = next;
  const { battery, wifi, volume, unseen, bluetooth } = next;
  $("bluetooth").classList.toggle("gone", bluetooth === null || bluetooth === undefined);
  $("bluetooth").querySelector("svg").classList.toggle("weak", !bluetooth);
  $("bluetooth").title = bluetooth ? T("Bluetooth nyala", "Bluetooth on") : T("Bluetooth mati", "Bluetooth off");
  $("unseen").classList.toggle("gone", !unseen);
  $("unseen").textContent = unseen > 9 ? "9+" : unseen;
  $("notifications").title = T("Notifikasi", "Notifications") + (unseen ? ` (${unseen} ${T("baru", "new")})` : "");

  const weak = (id, part, value) => $(id).querySelector(part).classList.toggle("weak", value);
  $("wifi").title = wifi ? `${wifi.name ?? T("WiFi tersambung", "WiFi connected")} (${wifi.quality}%)` : T("WiFi tidak tersambung", "WiFi not connected");
  weak("wifi", ".dot", !wifi);
  weak("wifi", ".w1", !wifi || wifi.quality < 20);
  weak("wifi", ".w2", !wifi || wifi.quality < 45);
  weak("wifi", ".w3", !wifi || wifi.quality < 70);

  const silent = !volume || volume.muted || volume.percent === 0;
  $("volume").title = volume ? `Volume ${volume.percent}%${volume.muted ? T(" (senyap)", " (muted)") : ""}\n${T("Scroll untuk mengatur, klik tengah untuk senyap", "Scroll to adjust, middle-click to mute")}` : T("Tidak ada perangkat suara", "No audio device");
  $("volume").querySelector(".off").classList.toggle("gone", !silent);
  for (const [part, limit] of [[".v1", 1], [".v2", 50]]) {
    $("volume").querySelector(part).classList.toggle("gone", silent);
    weak("volume", part, !silent && volume.percent < limit);
  }

  $("battery").classList.toggle("gone", !battery);
  if (!battery) return;
  $("battery").title = `${T("Baterai", "Battery")} ${battery.percent}%${battery.charging ? T(", sedang dicas", ", charging") : ""}`;
  $("battery").classList.toggle("charging", battery.charging);
  $("battery").classList.toggle("low", !battery.charging && battery.percent <= 20);
  $("battery").querySelector(".level").setAttribute("width", Math.max(1.5, 13.4 * battery.percent / 100));
  $("percent").textContent = `${battery.percent}%`;
}

// ---------- klik

dock.addEventListener("click", event => {
  if (dropped) { dropped = false; return; }  // klik sisa dari selesai menggeser ikon
  const button = event.target.closest("button");
  clearTimeout(hoverTimer);
  if (button?.dataset.action) api().action(button.dataset.action);
  else if (button?.dataset.panel || button?.dataset.accounts) {
    api().panel(button.dataset.panel || "accounts", boxOf(button), devicePixelRatio, accentNow(), button.dataset.section ?? null);
  } else if (button) api().activate(button.dataset.key);
});
// ---------- geser ikon untuk mengatur urutan; ikon aplikasi yang belum tersemat jadi tersemat

let drag = null, dropped = false;
apps.addEventListener("pointerdown", event => {
  const button = event.target.closest(".app");
  dropped = false;
  if (event.button === 0 && button) drag = { button, from: along(event), pointer: event.pointerId, moved: false };
});
addEventListener("pointermove", event => {
  if (!drag) return;
  if (!drag.moved) {
    if (Math.abs(along(event) - drag.from) < 6) return;
    drag.moved = true;
    drag.button.setPointerCapture(drag.pointer);
    drag.button.classList.add("dragging");
    clearTimeout(hoverTimer);
    magnify(null);
  }
  const others = [...apps.children].filter(button => button !== drag.button);
  const before = others.find(button => {
    const box = button.getBoundingClientRect();
    return along(event) < (head(box) + tail(box)) / 2;
  }) ?? null;
  if (drag.button.nextSibling !== before) apps.insertBefore(drag.button, before);
});
function drop() {
  if (!drag) return;
  const { button, moved } = drag;
  drag = null;
  if (!moved) return;
  button.classList.remove("dragging");
  dropped = true;
  api().arrange([...apps.children].map(item => item.dataset.key), button.dataset.key);
}
addEventListener("pointerup", drop);
addEventListener("pointercancel", drop);

// ---------- pratinjau dan menu klik kanan ikon aplikasi

let hoverTimer, hovered = null, previewing = false;
apps.addEventListener("pointerover", event => {
  const button = event.target.closest(".app");
  if (button === hovered) return;  // masih di ikon yang sama (pindah ke gambar di dalamnya)
  hovered = button;
  clearTimeout(hoverTimer);
  if (!button?.classList.contains("running")) return;
  // Dari ikon ke ikon saat pratinjau sudah terbuka: langsung ganti tanpa menunggu lama
  hoverTimer = setTimeout(() => {
    previewing = true;
    api().preview(button.dataset.key, boxOf(button), devicePixelRatio);
  }, previewing ? 80 : 450);
});
apps.addEventListener("pointerleave", () => { clearTimeout(hoverTimer); hovered = null; previewing = false; });
apps.addEventListener("contextmenu", event => {
  const button = event.target.closest(".app");
  if (!button) return;
  clearTimeout(hoverTimer);
  api().panel("menu", boxOf(button), devicePixelRatio, accentNow(), button.dataset.key);
});

dock.addEventListener("auxclick", event => {  // klik tengah: jendela baru, atau senyap di tombol volume
  if (event.button === 1 && event.target.closest("#volume")) return api().action("mute");
  const key = event.button === 1 && event.target.closest("button")?.dataset.key;
  if (key) api().launch(key);
});
$("volume").addEventListener("wheel", event => api().action(event.deltaY < 0 ? "louder" : "quieter"), { passive: true });
document.addEventListener("contextmenu", event => { event.preventDefault(); event.stopPropagation(); });

window.glowdesk.setContent = ({ items, status, floating }) => {
  document.body.classList.toggle("floating", floating);
  drawApps(items);
  if (data && apps.children.length !== tinted) tint();
  drawStatus(status);
  reshape();
};

// Dock Kartu mengambang: di atas aplikasi, jendelanya dipotong seukuran baloknya
let shaped = null;
function reshape() {
  if (!data || !window.pywebview) return;
  const floats = data.style === "kartu" && document.body.classList.contains("floating");
  const box = floats ? [...boxOf(dock), 22] : null;
  if (JSON.stringify(box) === JSON.stringify(shaped)) return;
  shaped = box;
  api().shape(box, devicePixelRatio);
}
new ResizeObserver(reshape).observe(dock);
window.glowdesk.reset = () => magnify(null);

startWidget({
  paint: tint,
  busy: () => true,  // dock tidak bisa digeser
  restyle() {
    shaped = undefined;  // potongan dari gaya sebelumnya selalu dilepas
    magnify(null);
    reshape();
    if (status) drawStatus(status);
  },
  render(now) {
    const [hour, minute] = clock(now).split(":");
    $("hour").textContent = hour;
    $("minute").textContent = minute;
    $("today").textContent = dates({ day: "numeric", month: "short" }).format(now);
  },
});
