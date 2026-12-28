// Desktop yang bisa dicoba: widget Glowdesk asli (coba/) di dalam iframe, disusun dari STYLES (coba/gaya.js).
// Warnanya ikut tema halaman. Dimuat setelah situs.js.
const SCREEN = { width: 1536, height: 864 };  // layar 1920 x 1080 di skala 125%
const FRAME_TITLES = EN ? { jam: "Clock", sholat: "Prayer times", cuaca: "Weather", quotes: "Quotes", foto: "Photo", cari: "Search", musik: "Music", catatan: "Notes", dock: "Dock" }
  : { jam: "Jam", sholat: "Jadwal sholat", cuaca: "Cuaca", quotes: "Quotes", foto: "Foto", cari: "Cari", musik: "Musik", catatan: "Catatan", dock: "Dock" };
const aboutStyle = ({ about, aboutEn }) => T(about, aboutEn);
const CORNERS = { cahaya: 24, kartu: 44, stasiun: 12, arloji: 80, kaset: 18, bioskop: 6, polos: 14, jurnal: 6, pita: 40, kafe: 10 };
const picture = svg => `data:image/svg+xml,${encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" '))}`;

// Gambar kecil tiap gaya: tata letaknya sendiri, dengan warna tema halaman
function layoutSketch({ id, boxes }) {
  const shapes = Object.entries(boxes).map(([name, [x, y, width, height]]) => {
    if (id === "arloji" && name === "jam") return `<circle class="to-jam" cx="${x + width / 2}" cy="${y + 430}" r="230"/><path class="hand" d="M${x + width / 2 - 80} ${y + 370}l80 60 95-105"/>`;
    const round = id === "komik" && name === "quotes" ? height / 2 : Math.min(CORNERS[id] ?? 0, height / 2, width / 2);
    return `<rect class="to-${name}" x="${x + 5}" y="${y + 5}" width="${width - 10}" height="${height - 10}" rx="${name === "dock" ? 0 : round}"/>`;
  });
  return `<svg class="${id}" viewBox="0 0 1536 864" aria-hidden="true">${shapes.join("")}</svg>`;
}

function startDesktop(box) {
  const screen = box.querySelector(".screen"), stage = screen.firstElementChild, picker = box.querySelector(".styles"), about = box.querySelector(".about");
  const frames = new Map(), waiting = new Set();
  let style = STYLES[0], running = [], active = "code", turn = 0, awake = false, late = null, finish = null;

  const groups = { calm: T("Simpel dan klasik", "Simple and classic"), sweet: T("Manis", "Cute"), bold: T("Mencolok", "Eye-catching") };
  picker.lastElementChild.innerHTML = Object.entries(groups).map(([kind, name]) => `<div class="${kind}"><b>${name}</b>` + STYLES.filter(item => item.kind === kind).map(item =>
    `<label><input type="radio" name="gaya" value="${item.id}"${item === style ? " checked" : ""}>${layoutSketch(item)}<span>${item.title}</span></label>`).join("") + "</div>").join("");
  about.textContent = aboutStyle(style);

  const send = (name, message) => frames.get(name).contentWindow.postMessage(message, "*");
  const dockContent = () => ({
    items: Object.entries(ICONS).map(([key, white]) => ({ key, name: key, white, count: Number(running.includes(key)), active: key === active, pinned: true })),
    status: { battery: { percent: 72, charging: false }, wifi: { name: T("WiFi rumah", "Home WiFi"), quality: 80 }, bluetooth: true, volume: { percent: 60, muted: false }, unseen: 2 },
    floating: ["cahaya", "arloji"].includes(style.id),  // dua dock ini tembus pandang di desktop kosong; tampilan pekatnya lebih mudah dilihat di sini
  });
  running = ["googlechrome", "code", "terminal", "spotify"];

  function place(name) {
    const at = style.boxes[name], frame = frames.get(name);
    frame.hidden = !at;
    if (at) ["left", "top", "width", "height"].forEach((side, i) => { frame.style[side] = `${at[i]}px`; });
  }

  // Semua widget meredup, berganti gaya dan tempat, lalu muncul lagi bersamaan
  async function draw() {
    if (!frames.size || waiting.size) return;
    const mine = ++turn, id = page.dataset.theme, { bg, fg, a1, a2, err, glow } = THEMES[id], now = new Date();
    stage.classList.add("busy");
    await new Promise(done => setTimeout(done, still.matches ? 0 : 180));
    if (mine !== turn) return;
    const paper = picture(smallScene(id, "0 0 1600 900")), names = Object.keys(style.boxes);
    stage.style.backgroundImage = `url("${paper}")`;
    const art = ["laut", "ramadan", "senja", "pagi"].filter(other => other !== id).map(other => picture(smallScene(other, "760 100 740 740")));
    const left = new Set(names);
    const drawn = new Promise(done => { finish = (name, which) => { if (which === mine && left.delete(name) && !left.size) done(); }; setTimeout(done, 4000); });
    for (const name of frames.keys()) place(name);
    const [x, , width] = style.boxes.jam;  // di HP, layarnya langsung digeser ke jam
    screen.scrollLeft = (x + width / 2) * stage.style.scale - screen.clientWidth / 2;
    for (const name of names) {
      const [x, y, width, height] = style.boxes[name];
      send(name, { turn: mine, art, content: name === "dock" ? dockContent() : null, awake, update: {
        lang: T("id", "en"), style: style.id, edge: style.edge, colors: { bg, fg, a1, a2, glow, sun: err, muted: a2 },
        wallpaper: { src: paper, background: bg, fit: "fill" }, placement: { x, y, width, height, screenWidth: SCREEN.width, screenHeight: SCREEN.height },
        times: prayerTimes(now), city: "Bandung", hijriOffset: 0, photoFolder: "contoh",
        weather: { status: "ready", temperature: 24, code: 61, day: true, fetched: now.getTime() / 1000, rain: [60, 45, 30, 20, 10].map((chance, i) => ({ chance, at: new Date(now).setMinutes(0, 0, 0) + i * 3600000 })) },
      } });
    }
    await drawn;
    if (mine === turn) stage.classList.remove("busy");
  }

  function load() {
    if (frames.size) return;
    for (const name of Object.keys(FRAME_TITLES)) {
      waiting.add(name);
      const frame = Object.assign(document.createElement("iframe"), { src: `${T("", "../")}coba/widgets/${name}/index.html${T("", "?en")}`, title: `${FRAME_TITLES[name]}, ${T("contoh widget Glowdesk", "sample Glowdesk widget")}` });
      if (!["cari", "musik", "catatan", "dock"].includes(name)) frame.tabIndex = -1;  // tidak ada tombol di dalamnya
      frames.set(name, frame);
      place(name);
      stage.append(frame);
    }
    late = setTimeout(() => { about.textContent = T("Contohnya belum bisa dimuat. Cek internetmu, lalu muat ulang halaman ini.", "The demo could not load. Check your connection, then reload this page."); }, 15000);
  }

  addEventListener("message", ({ source, data: message }) => {
    const name = [...frames].find(([, frame]) => frame.contentWindow === source)?.[0];
    if (!name) return;
    if (message.ready && waiting.delete(name) && !waiting.size) { clearTimeout(late); draw(); }
    if (message.done) finish?.(name, message.done);
    if (message.say) about.textContent = message.say;
    if (message.height && style.boxes[name]) {  // kotak cari memanjang selama ada hasilnya
      frames.get(name).style.height = `${Math.max(style.boxes[name][3], message.height / devicePixelRatio)}px`;
      frames.get(name).classList.toggle("tall", message.height / devicePixelRatio > style.boxes[name][3]);
    }
    if (message.open) {
      active = message.open;
      if (!running.includes(active)) running.push(active);
      send("dock", { content: dockContent() });
    }
  });
  picker.addEventListener("change", event => {
    style = STYLES.find(({ id }) => id === event.target.value);
    about.textContent = aboutStyle(style);
    draw();
  });

  new ResizeObserver(() => { stage.style.scale = stage.parentElement.clientWidth ? Math.max(screen.clientWidth / SCREEN.width, 0.44) : 1; }).observe(screen);
  new IntersectionObserver((entries, watcher) => { if (entries.some(({ isIntersecting }) => isIntersecting)) { watcher.disconnect(); load(); } }, { rootMargin: "600px" }).observe(screen);
  keepMoving(screen, on => { awake = on; if (frames.size && !waiting.size) for (const name of frames.keys()) send(name, { awake }); });
  redraws.push(draw);
}
for (const box of all("[data-desktop]")) startDesktop(box);

// Titik warna: memilih tema yang sama dengan deretan pemandangan
for (const group of all("[data-colors]")) {
  group.lastElementChild.innerHTML = Object.entries(THEMES).map(([id, { name, a1, a2 }]) => `<label title="${name}" style="--first:${a1};--second:${a2}"><input type="radio" name="warna" value="${id}"><i></i><span class="unseen">${name}</span></label>`).join("");
  const mark = () => { group.querySelector(`[value="${page.dataset.theme}"]`).checked = true; };
  group.addEventListener("change", event => pickTheme(event.target.value));
  redraws.push(mark);
  mark();
}
