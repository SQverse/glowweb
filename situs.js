const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const page = document.documentElement;
const two = number => String(number).padStart(2, "0");

// ---------- gerakan: berhenti saat dijeda, saat di luar layar, atau kalau pengunjung meminta gerakan dikurangi

const loops = new Map();   // elemen -> { run(menyala) }
let paused = false;
const watcher = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    target.toggleAttribute("data-away", !isIntersecting);
    if (loops.has(target)) { loops.get(target).seen = isIntersecting; loops.get(target).run(isIntersecting && !paused && !still.matches); }
  }
});
function keepMoving(element, run) {
  loops.set(element, { run, seen: false });
  watcher.observe(element);
}
function showPause() {
  page.toggleAttribute("data-paused", paused);
  for (const button of all("[data-pause]")) button.lastElementChild.textContent = paused ? "Putar animasi" : "Jeda animasi";
  for (const { run, seen } of loops.values()) run(seen && !paused && !still.matches);
}
for (const button of all("[data-pause]")) {
  button.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path class="bars" d="M5 3h3.500v14H5zM11.500 3H15v14h-3.500z"/><path class="play" d="M5 3v14l12-7z"/></svg><span>Jeda animasi</span>';
  button.addEventListener("click", () => { paused = !paused; showPause(); });
}

// ---------- pemandangan

const CLOUD = '<svg viewBox="0 -14 240 84" aria-hidden="true"><path d="M30 70a24 24 0 0 1 4-48 40 40 0 0 1 72-8 34 34 0 0 1 60 14 21 21 0 0 1 44 42z"/></svg>';

function drawScene(place, id) {
  if (place.dataset.shows === id) return;
  const old = place.querySelector(".view"), view = document.createElement("div");
  view.className = "view";
  view.innerHTML = bigScene(id, { orb: !place.hasAttribute("data-no-sun") });
  if (!old) place.innerHTML = `<div class="clouds">${`<i>${CLOUD}</i>`.repeat(4)}</div>`;
  (old ?? place.firstElementChild).before(view);
  if (old) {                                    // yang lama memudar di atas yang baru
    for (const extra of all(".view", place).slice(2)) extra.remove();
    old.classList.add("leaving");
    setTimeout(() => old.remove(), 700);
  }
  place.dataset.shows = id;
  place.style.setProperty("--sky", PLACES[id].sky[0]);
}

// Bagian yang punya dunianya sendiri memakai tema kedua kalau tema pertamanya sedang dipakai halaman
function paintWorlds() {
  const current = page.dataset.theme;
  for (const world of all("[data-world]")) {
    const [first, second] = world.dataset.world.split(" ");
    paintTheme(world, first === current && second ? second : first);
  }
  for (const place of all("[data-scene]")) drawScene(place, place.closest("[data-theme]").dataset.theme);
}

// ---------- tema, berlaku di semua halaman

const NOTES = {
  senja: "Jingga dan ungu langit sore", laut: "Toska laut tropis", neon: "Kota malam penuh lampu", pagi: "Terang dan segar", merdeka: "Muncul sendiri 16 sampai 18 Agustus",
  ramadan: "Muncul sendiri di bulan Ramadan", tahunbaru: "Muncul sendiri di malam pergantian tahun", dracula: "Klasik, ungu dan pink", catppuccin: "Klasik, pastel lembut", tokyonight: "Klasik, biru malam",
};

function showTheme() {
  const id = page.dataset.theme;
  for (const input of all("[data-themes] input")) input.checked = input.value === id;
  for (const text of all("[data-theme-id]")) text.textContent = id;
  paintWorlds();
  for (const draw of redraws) draw();
  for (const row of all("[data-themes] > div")) {
    const label = row.querySelector(":checked").parentElement;
    row.scrollLeft = label.offsetLeft - (row.clientWidth - label.offsetWidth) / 2;
  }
}
for (const group of all("[data-themes]")) {
  group.lastElementChild.innerHTML = Object.entries(THEMES).map(([id, t]) =>
    `<label style="--edge:${t.glow}"><input type="radio" name="tema" value="${id}">${smallScene(id)}<span class="name"><b>${t.name}</b><small>${NOTES[id]}</small></span></label>`).join("");
  group.addEventListener("change", event => pickTheme(event.target.value));
}
function pickTheme(id) {
  applyTheme(id);
  try { localStorage.setItem("tema", id); } catch { /* tetap berubah, hanya tidak diingat */ }
  showTheme();
}

// ---------- widget. Isinya contoh, kecuali jam dan tanggal

const PRAYERS = [["Subuh", 4, 10], ["Dzuhur", 11, 49], ["Ashar", 15, 14], ["Maghrib", 18, 5], ["Isya", 19, 20]];
const HIJRI = ["Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir", "Rajab", "Sya'ban", "Ramadan", "Syawal", "Dzulqa'dah", "Dzulhijjah"];
const SKIES = [
  ["24°", "Cerah berawan", { kind: "partly", day: true }, [10, 20, 35, 30, 15]], ["22°", "Hujan", { kind: "rain", amount: 13, day: true }, [80, 85, 70, 60, 40]],
  ["21°", "Hujan petir", { kind: "storm", amount: 14, day: true }, [90, 95, 80, 75, 50]], ["29°", "Cerah", { kind: "clear", day: true }, [0, 0, 5, 5, 10]],
  ["18°", "Kabut", { kind: "fog", day: true }, [15, 10, 10, 5, 5]],
];
const QUOTES = [["Terbentur, terbentur, terbentuk.", "Tan Malaka"], ["Kode yang jalan di laptopku belum tentu jalan di laptopmu.", "pepatah programmer"], ["Perjalanan seribu mil dimulai dari satu langkah.", "Lao Tzu"], ["Ctrl+S adalah bentuk kasih sayang paling tulus.", "anonim"], ["Sesungguhnya bersama kesulitan ada kemudahan.", "QS. Al-Insyirah: 6"]];
const APPS = ["Terminal", "File Explorer", "Visual Studio Code", "Chrome", "Spotify", "Kalkulator", "Paint", "Pengaturan Glowdesk"];

const at = (now, h, m, day = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m).getTime();
function prayerTimes(now) {
  return [-1, 0, 1].flatMap(day => [PRAYERS[0], ["Terbit", 5, 32], ...PRAYERS.slice(1)].map(([name, h, m]) => ({ name, at: at(now, h, m, day) })));
}
function nextPrayer(now) {
  const next = prayerTimes(now).find(t => t.name !== "Terbit" && t.at > now), minutes = Math.ceil((next.at - now) / 60000);
  return { ...next, left: [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} jam`, minutes % 60 && `${minutes % 60} menit`].filter(Boolean).join(" ") };
}
const clock = time => { const d = new Date(time); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
function hijri(now) {
  const day = new Date(now.getTime() + (now >= at(now, 18, 5) ? 86400000 : 0));
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(day).map(p => [p.type, p.value]));
  return `${part.day} ${HIJRI[part.month - 1]} ${part.year} H`;
}

const WIDGETS = {
  jam(box) {
    box.innerHTML = '<canvas aria-hidden="true"></canvas><time class="big"></time><p class="date"></p><p class="dim"></p><ul></ul>';
    const arc = skyArc(box.firstElementChild);
    const draw = () => {
      const now = new Date(), next = nextPrayer(now), theme = THEMES[box.closest("[data-theme]").dataset.theme];
      box.querySelector("time").textContent = clock(now);
      box.querySelector(".date").textContent = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" }).format(now);
      box.querySelector(".dim").textContent = hijri(now);
      box.querySelector("ul").innerHTML = PRAYERS.map(([name, h, m]) => `<li${name === next.name ? ' class="next"' : ""}><span>${name}</span><span>${two(h)}:${two(m)}</span>${name === next.name ? `<small>${next.left} lagi</small>` : ""}</li>`).join("");
      arc.paint(theme.glow, theme.fg);
      arc.set(prayerTimes(now), now.getTime());
    };
    draw();
    setInterval(draw, 10000);
    keepMoving(box, arc.setAwake);
    return draw;
  },
  cuaca(box) {
    box.innerHTML = '<button type="button" class="face"><canvas aria-hidden="true"></canvas><span class="big"></span><span class="cond" aria-live="polite"></span><span class="dim">Bandung</span></button><p class="dim">Peluang hujan</p><ol></ol>';
    const scene = weatherScene(box.querySelector("canvas"));
    let turn = 0;
    const draw = () => {
      const [degrees, label, state, chances] = SKIES[turn], hour = new Date().getHours();
      box.querySelector(".big").textContent = degrees;
      box.querySelector(".cond").textContent = label;
      box.querySelector("ol").innerHTML = chances.map((chance, i) => `<li>${chance}%<span>${i ? `${two((hour + i) % 24)}:00` : "Kini"}</span></li>`).join("");
      scene.set(state);
      scene.paint(null, THEMES[box.closest("[data-theme]").dataset.theme].fg);
    };
    box.firstElementChild.addEventListener("click", () => { turn = (turn + 1) % SKIES.length; draw(); });
    draw();
    keepMoving(box, scene.setAwake);
    return draw;
  },
  musik(box) {
    box.innerHTML = `<div class="art">${smallScene("tahunbaru", "560 20 900 820")}</div><div><p class="dim">Dari YouTube Music, Spotify, atau browser</p><p class="song">Judul lagumu</p><p>Nama penyanyinya</p><div class="bar"><i></i></div><div class="keys"><span></span>
      <button type="button" aria-label="Ulang dari awal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></button>
      <button type="button" class="main" aria-label="Putar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></button><span>3:24</span></div></div>`;
    const [back, main] = all("button", box), length = 204;
    let time = 72, playing = false;
    const draw = () => {
      box.querySelector(".bar i").style.scale = `${time / length} 1`;
      box.querySelector(".keys span").textContent = `${Math.floor(time / 60)}:${two(time % 60)}`;
      main.setAttribute("aria-label", playing ? "Jeda" : "Putar");
      main.querySelector("path").setAttribute("d", playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M7 4v16l13-8z");
    };
    main.addEventListener("click", () => { playing = !playing; draw(); });
    back.addEventListener("click", () => { time = 0; draw(); });
    setInterval(() => { if (playing) { time = (time + 1) % length; draw(); } }, 1000);
    draw();
  },
  catatan(box) {
    box.innerHTML = `<b>Tugas <i></i></b>${["Pilih tema", "Coba ikon di dock", "Pasang di laptop"].map((text, i) => `<label><input type="checkbox"${i ? "" : " checked"}><span>${text}</span></label>`).join("")}`;
    const draw = () => { box.querySelector("b i").textContent = all("input:not(:checked)", box).length || ""; };
    box.addEventListener("change", draw);
    draw();
  },
  quotes(box) {
    box.innerHTML = '<button type="button" class="face"><q aria-live="polite"></q><span></span></button>';
    let turn = 0;
    const draw = () => { [box.querySelector("q").textContent, box.querySelector("span").textContent] = QUOTES[turn]; };
    box.firstElementChild.addEventListener("click", () => { turn = (turn + 1) % QUOTES.length; draw(); });
    draw();
  },
  foto(box) {
    const shots = ["catppuccin", "tokyonight", "ramadan", "merdeka", "pagi"];
    let turn = 0;
    box.innerHTML = '<button type="button" class="face" aria-label="Ganti foto"></button>';
    const draw = () => { box.firstElementChild.innerHTML = smallScene(shots[turn], "640 80 820 700"); };
    box.firstElementChild.addEventListener("click", () => { turn = (turn + 1) % shots.length; draw(); });
    draw();
  },
  cari(box) {
    box.innerHTML = '<label><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.500" cy="8.500" r="5.500"/><path d="m12.800 12.800 4.200 4.200"/></svg><input type="text" placeholder="Cari aplikasi atau web" aria-label="Cari aplikasi, contoh" autocomplete="off" spellcheck="false"></label><ul aria-live="polite"></ul>';
    const input = box.querySelector("input");
    const draw = () => {
      const words = input.value.trim().toLowerCase(), found = APPS.filter(app => app.toLowerCase().includes(words)).slice(0, 3);
      box.querySelector("ul").replaceChildren(...[...found.map(app => [app, "Aplikasi"]), ...(words ? [[input.value.trim(), "Cari di Google"]] : [])].slice(0, 4).map(cells => {
        const row = document.createElement("li");
        row.append(...cells.map(text => Object.assign(document.createElement("span"), { textContent: text })));
        return row;
      }));
    };
    input.addEventListener("input", draw);
    draw();
  },
};
const redraws = all("[data-widget]").map(box => WIDGETS[box.dataset.widget](box)).filter(Boolean);

for (const button of all("[data-toggle]")) {
  button.addEventListener("click", () => {
    const shown = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", shown);
    document.getElementById(button.dataset.toggle).classList.toggle("off", !shown);
  });
}
for (const place of all("[data-dock-time]")) {
  const draw = () => { const now = new Date(); place.innerHTML = `${two(now.getHours())}<br>${two(now.getMinutes())}`; };
  draw();
  setInterval(draw, 10000);
}

// ---------- layar pembuka Glowsh: susunan, kalender, dan rumus bulannya sama dengan glowsh.ps1

const LOGO = [" ######  ##       ######  ##     ## ####### ##   ##", "##       ##      ##    ## ##     ## ##      ##   ##", "##   ### ##      ##    ## ##  #  ## ####### #######", "##    ## ##      ##    ## ## ### ##      ## ##   ##", " ######  #######  ######   ### ###  ####### ##   ##"];

function moonArt(now) {
  const theta = 2 * Math.PI * moonPhase(now), k = Math.cos(theta), waxing = moonPhase(now) < 0.5;
  let out = "";
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const ny = (y + 0.5 - 8) / 8, nx = (x + 0.5 - 8) / 8, far = nx * nx + ny * ny;
    if (far > 1) continue;
    const w = Math.sqrt(1 - ny * ny), lit = waxing ? nx >= k * w : nx <= -k * w, t = Math.sqrt(far);
    out += `<path ${lit ? `fill="rgb(${255 - 49 * t | 0} ${246 - 54 * t | 0} ${214 - 64 * t | 0})"` : 'class="dark"'} d="M${x} ${y}h1.030v1.030h-1.030z"/>`;
  }
  return `<svg class="moon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
}

for (const box of all("[data-greeting]")) {
  const now = new Date(), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), offset = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const next = nextPrayer(now), passed = ([, h, m]) => at(now, h, m) < now, bar = value => `<i class="meter" style="--v:${value}%"></i>`;
  const cells = Array.from({ length: days }, (_, i) => `<span class="${i + 1 === now.getDate() ? "today" : (offset + i) % 7 === 6 ? "sunday" : ""}"${i ? "" : ` style="grid-column:${offset + 1}"`}>${i + 1}</span>`).join("");
  const phase = moonPhase(now), names = ["Bulan baru", "Sabit awal", "Separuh awal", "Cembung awal", "Purnama", "Cembung akhir", "Separuh akhir", "Sabit akhir"];
  box.innerHTML = `
    <svg class="logo" viewBox="0 0 51 11.500" role="img" aria-label="GLOWSH"><defs><linearGradient id="huruf"><stop stop-color="var(--a1)"/><stop offset="1" stop-color="var(--a2)"/></linearGradient></defs><g fill="url(#huruf)"><path d="${LOGO.map((row, y) => [...row].map((c, x) => c === "#" ? `M${x} ${y * 2.2}h1.040v2.240h-1.040z` : "").join("")).join("")}"/></g></svg>
    <div class="tui sys"><p class="cap">sistem</p><p><b>Windows</b></p><p><em>RAM</em>${bar(62)}62%</p><p><em>Disk C</em>${bar(48)}48%</p><p><em>Nyala</em>3 jam 12 mnt</p><p><em>Hari ini</em><strong>42</strong> perintah</p></div>
    <div class="tui cal"><p class="cap">${new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(now)}</p><div class="month">${["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"].map((d, i) => `<span class="${i === 6 ? "sunday" : "head"}">${d}</span>`).join("")}${cells}</div>${moonArt(now)}<p class="two">${hijri(now)}</p><p class="mute">${names[Math.floor(phase * 8 + 0.5) % 8]} · ${Math.round((1 - Math.cos(2 * Math.PI * phase)) * 50)}%</p></div>
    <div class="tui pray"><p class="cap">sholat · Bandung</p>${PRAYERS.map(p => `<p class="${p[0] === next.name ? "soon" : passed(p) ? "mute" : ""}"><em>${p[0]}</em>${two(p[1])}:${two(p[2])}${p[0] === next.name ? ` <span>lagi ${next.left}</span>` : ""}</p>`).join("")}</div>
    <div class="tui dirs"><p class="cap">terakhir dibuka</p><p><strong>1</strong> ~\\tugas-web <span>main</span></p><p><strong>2</strong> ~\\portofolio <span>desain-baru</span></p><p><strong>3</strong> ~\\Downloads</p><p class="mute">lompat: glowsh go 1</p></div>
    <div class="tui say"><p class="cap">quote · hidup</p><p><q>Terbentur, terbentur, terbentuk.</q></p><p class="src">- Tan Malaka</p></div>
    <p class="prompt"><span>kamu</span><span>tugas-web</span><span>main</span><span>✓</span></p><p class="line"><b>❯</b> <i class="caret"></i></p>`;
}

// ---------- terminal kecil di pembuka: mengetik contoh satu per satu

const TYPED = [
  ["gti status", "Perintah 'gti' tidak dikenal.\nMungkin maksud kamu: <i>git</i>\nJalankan? [Y/n]"],
  ["rm -rf node_modules", "<i>[!]</i> Menghapus folder beserta SELURUH isinya.\nTidak masuk Recycle Bin dan tidak bisa di-undo.\nTetap jalankan? [y/N]"],
  ["glowsh explain git push", "<i>git push</i>\nMengirim commit ke remote (misalnya GitHub)."],
];
for (const box of all("[data-typing]")) {
  let turn = 0, letters = TYPED[0][0].length, timer = null;
  const draw = () => {
    const [command, answer] = TYPED[turn], done = letters >= command.length;
    box.innerHTML = `<b>❯</b> ${command.slice(0, letters)}${done ? "" : '<i class="caret"></i>'}\n${done ? answer : ""}`;
    return done;
  };
  const step = () => {
    letters++;
    const done = draw();
    timer = setTimeout(done ? () => { turn = (turn + 1) % TYPED.length; letters = 0; step(); } : step, done ? 4200 : 70);
  };
  draw();
  keepMoving(box.closest(".window"), moving => { clearTimeout(timer); if (moving) timer = setTimeout(step, 2500); });
}

// ---------- dock yang menyingkir saat ada aplikasi terbuka

for (const screen of all("[data-hide-dock]")) {
  const button = screen.parentElement.querySelector("[data-open-app]");
  screen.firstElementChild.innerHTML = smallScene("tokyonight", "560 60 1040 660");
  button.addEventListener("click", () => {
    const open = screen.toggleAttribute("data-app-open");
    button.textContent = open ? "Tutup aplikasinya" : "Buka aplikasi";
  });
}

// ---------- Alt+Tab: kartu yang bergeser

for (const deck of all("[data-deck]")) {
  const cards = all("figure", deck), name = deck.parentElement.querySelector("[data-deck-name]");
  for (const art of all("[data-art]", deck)) art.innerHTML = smallScene(art.dataset.art, "640 80 1000 640");
  let current = 1;
  const draw = () => {
    cards.forEach((card, i) => { card.style.setProperty("--at", i - current); card.classList.toggle("front", i === current); });
    name.textContent = cards[current].dataset.name;
  };
  const move = to => { current = (to + cards.length) % cards.length; draw(); };
  cards.forEach((card, i) => card.addEventListener("click", () => move(i)));   // kemudahan untuk mouse; tombol di bawahnya untuk semua
  const [before, after] = all("[data-move]", deck.parentElement);
  before.addEventListener("click", () => move(current - 1));
  after.addEventListener("click", () => move(current + 1));
  draw();
}

// ---------- salin perintah

const timers = new WeakMap();

async function copy(button, target) {
  let message = "Tersalin", state = "data-copied";
  try { await navigator.clipboard.writeText(target.innerText.trim()); }
  catch {
    message = "Gagal menyalin. Perintahnya sudah dipilih, tekan Ctrl+C.";
    state = "data-failed";
    getSelection().selectAllChildren(target);
  }
  const tip = button.nextElementSibling;
  clearTimeout(timers.get(button));
  button.removeAttribute("data-copied");
  button.removeAttribute("data-failed");
  tip.textContent = "";
  button.setAttribute(state, "");
  setTimeout(() => { tip.textContent = message; }, 50);  // dikosongkan dulu, supaya pembaca layar membacakannya lagi
  timers.set(button, setTimeout(() => { button.removeAttribute(state); tip.textContent = ""; }, 4000));
}

if ("CommandEvent" in window) {
  document.addEventListener("command", event => { if (event.command === "--copy") copy(event.source, event.target); }, true);
} else {
  document.addEventListener("click", event => {
    const button = event.target.closest('button[command="--copy"]');
    if (button) copy(button, document.getElementById(button.getAttribute("commandfor")));
  });
}

showTheme();
for (const place of all("[data-scene]")) watcher.observe(place);
