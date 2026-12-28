const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const page = document.documentElement;
const EN = page.lang === "en", LOCALE = EN ? "en-US" : "id-ID";
const T = (indonesian, english) => EN ? english : indonesian;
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
  for (const button of all("[data-pause]")) button.lastElementChild.textContent = paused ? T("Putar animasi", "Play animation") : T("Jeda animasi", "Pause animation");
  for (const { run, seen } of loops.values()) run(seen && !paused && !still.matches);
}
for (const button of all("[data-pause]")) {
  button.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path class="bars" d="M5 3h3.500v14H5zM11.500 3H15v14h-3.500z"/><path class="play" d="M5 3v14l12-7z"/></svg><span></span>';
  button.addEventListener("click", () => { paused = !paused; showPause(); });
}
showPause();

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

const NOTES = EN ? {
  senja: "Orange, taking the long way home", laut: "Turquoise, salt, and a little wind", neon: "A city that forgot to sleep", pagi: "Dew, and coffee still warm", merdeka: "Red and white, arrives by itself August 16 to 18",
  ramadan: "Green and gold, arrives by itself in Ramadan", tahunbaru: "Fireworks, arrive by themselves on New Year's Eve", dracula: "Purple, pink, and a long night", catppuccin: "Pastels, soft as a blanket", tokyonight: "Midnight blue, after the rain",
  sakura: "Blossoms that fall without a rush", peach: "Balloons in a peach-colored evening", mentega: "Butter yellow, and a field of sunflowers", matcha: "Tea hills and warm milk", awan: "Kites, wind, and nothing on the calendar",
  lavender: "Purple rows, and a small house at the end", latte: "The cafe on the corner, still quiet", beri: "A fairground night, berry pink",
} : {
  senja: "Jingga yang pulang pelan-pelan", laut: "Toska, asin, dan sedikit angin", neon: "Kota yang lupa tidur", pagi: "Embun, dan kopi yang masih hangat", merdeka: "Merah putih, datang sendiri 16 sampai 18 Agustus",
  ramadan: "Hijau dan emas, datang sendiri di bulan Ramadan", tahunbaru: "Kembang api, datang sendiri di malam pergantian tahun", dracula: "Ungu, pink, dan malam yang panjang", catppuccin: "Pastel selembut selimut", tokyonight: "Biru tengah malam, sesudah hujan",
  sakura: "Bunga yang gugur tanpa buru-buru", peach: "Balon udara di sore warna persik", mentega: "Kuning mentega dan ladang bunga matahari", matcha: "Bukit teh dan susu hangat", awan: "Layangan, angin, dan hari libur",
  lavender: "Barisan ungu, dan rumah kecil di ujungnya", latte: "Kafe di pojok jalan, masih sepi", beri: "Pasar malam, pink buah beri",
};

function showTheme() {
  const id = page.dataset.theme;
  for (const input of all("[data-themes] input")) input.checked = input.value === id;
  for (const text of all("[data-theme-id]")) text.textContent = id;
  for (const text of all("[data-theme-name]")) text.textContent = THEMES[id].name;
  paintWorlds();
  for (const draw of redraws) draw();
  for (const row of all("[data-themes] > div")) {
    const label = row.querySelector(":checked")?.parentElement;
    if (!label) continue;
    row.scrollLeft = label.offsetLeft - (row.clientWidth - label.offsetWidth) / 2;
  }
}
for (const group of all("[data-themes]")) {
  // Dua baris: langit gelap di atas, langit terang di bawah
  const row = light => Object.entries(THEMES).filter(([, t]) => luminance(t.bg) > 0.5 === light).map(([id, t]) =>
    `<label style="--edge:${light ? t.a1 : t.glow}"><input type="radio" name="tema" value="${id}">${smallScene(id)}<span class="name"><b>${t.name}</b><small>${NOTES[id]}</small></span></label>`).join("");
  group.lastElementChild.outerHTML = `<div>${row(false)}</div><div>${row(true)}</div>`;
  group.addEventListener("change", event => pickTheme(event.target.value));
}
function pickTheme(id) {
  applyTheme(id);
  try { localStorage.setItem("tema", id); } catch { /* tetap berubah, hanya tidak diingat */ }
  showTheme();
}

// ---------- widget. Isinya contoh, kecuali jam dan tanggal

const PRAYERS = [["Subuh", 4, 10], ["Dzuhur", 11, 49], ["Ashar", 15, 14], ["Maghrib", 18, 5], ["Isya", 19, 20]];
const PRAYER_NAMES = { Subuh: "Fajr", Dzuhur: "Dhuhr", Ashar: "Asr", Isya: "Isha" };
const prayerName = name => EN ? PRAYER_NAMES[name] ?? name : name;
const longDate = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const HIJRI = EN ? ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"]
  : ["Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir", "Rajab", "Sya'ban", "Ramadan", "Syawal", "Dzulqa'dah", "Dzulhijjah"];
const SKIES = [
  ["24°", T("Cerah berawan", "Partly cloudy"), { kind: "partly", day: true }, [10, 20, 35, 30, 15]], ["22°", T("Hujan", "Rain"), { kind: "rain", amount: 13, day: true }, [80, 85, 70, 60, 40]],
  ["21°", T("Hujan petir", "Thunderstorm"), { kind: "storm", amount: 14, day: true }, [90, 95, 80, 75, 50]], ["29°", T("Cerah", "Clear"), { kind: "clear", day: true }, [0, 0, 5, 5, 10]],
  ["18°", T("Kabut", "Fog"), { kind: "fog", day: true }, [15, 10, 10, 5, 5]],
];
const QUOTES = EN ? [["Struck, struck again, and shaped.", "Tan Malaka"], ["Code that runs on my laptop may not run on yours.", "programmer proverb"], ["A journey of a thousand miles begins with a single step.", "Lao Tzu"], ["Ctrl+S is the sincerest form of love.", "anonymous"], ["Indeed, with hardship comes ease.", "Quran 94:6"]]
  : [["Terbentur, terbentur, terbentuk.", "Tan Malaka"], ["Kode yang jalan di laptopku belum tentu jalan di laptopmu.", "pepatah programmer"], ["Perjalanan seribu mil dimulai dari satu langkah.", "Lao Tzu"], ["Ctrl+S adalah bentuk kasih sayang paling tulus.", "anonim"], ["Sesungguhnya bersama kesulitan ada kemudahan.", "QS. Al-Insyirah: 6"]];
const APPS = ["Terminal", "File Explorer", "Visual Studio Code", "Chrome", "Spotify", T("Kalkulator", "Calculator"), "Paint", T("Pengaturan Glowdesk", "Glowdesk settings")];

const at = (now, h, m, day = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m).getTime();
function prayerTimes(now) {
  return [-1, 0, 1].flatMap(day => [PRAYERS[0], ["Terbit", 5, 32], ...PRAYERS.slice(1)].map(([name, h, m]) => ({ name, at: at(now, h, m, day) })));
}
function nextPrayer(now) {
  const next = prayerTimes(now).find(t => t.name !== "Terbit" && t.at > now), minutes = Math.ceil((next.at - now) / 60000);
  return { ...next, left: [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}${T(" jam", "h")}`, minutes % 60 && `${minutes % 60}${T(" menit", "m")}`].filter(Boolean).join(" ") };
}
const clock = time => { const d = new Date(time); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
function hijri(now) {
  const day = new Date(now.getTime() + (now >= at(now, 18, 5) ? 86400000 : 0));
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(day).map(p => [p.type, p.value]));
  return `${part.day} ${HIJRI[part.month - 1]} ${part.year}\u00a0${T("H", "AH")}`;
}

const WIDGETS = {
  jam(box) {
    box.innerHTML = '<canvas aria-hidden="true"></canvas><time class="big"></time><p class="date"></p><p class="dim"></p><ul></ul>';
    const arc = skyArc(box.firstElementChild);
    const draw = () => {
      const now = new Date(), next = nextPrayer(now), theme = THEMES[box.closest("[data-theme]").dataset.theme];
      box.querySelector("time").textContent = clock(now);
      box.querySelector(".date").textContent = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" }).format(now);
      box.querySelector(".dim").textContent = hijri(now);
      box.querySelector("ul").innerHTML = PRAYERS.map(([name, h, m]) => `<li${name === next.name ? ' class="next"' : ""}><span>${prayerName(name)}</span><span>${two(h)}:${two(m)}</span>${name === next.name ? `<small>${T(`${next.left} lagi`, `in ${next.left}`)}</small>` : ""}</li>`).join("");
      arc.paint(theme.glow, theme.fg);
      arc.set(prayerTimes(now), now.getTime());
    };
    draw();
    setInterval(draw, 10000);
    keepMoving(box, arc.setAwake);
    return draw;
  },
  cuaca(box) {
    box.innerHTML = '<button type="button" class="face"><canvas aria-hidden="true"></canvas><span class="big"></span><span class="cond" aria-live="polite"></span><span class="dim">Bandung</span></button><p class="dim"></p><ol></ol>';
    box.lastElementChild.previousElementSibling.textContent = T("Peluang hujan", "Chance of rain");
    const scene = weatherScene(box.querySelector("canvas"));
    let turn = 0;
    const draw = () => {
      const [degrees, label, state, chances] = SKIES[turn], hour = new Date().getHours();
      box.querySelector(".big").textContent = degrees;
      box.querySelector(".cond").textContent = label;
      box.querySelector("ol").innerHTML = chances.map((chance, i) => `<li>${chance}%<span>${i ? `${two((hour + i) % 24)}:00` : T("Kini", "Now")}</span></li>`).join("");
      scene.set(state);
      scene.paint(null, THEMES[box.closest("[data-theme]").dataset.theme].fg);
    };
    box.firstElementChild.addEventListener("click", () => { turn = (turn + 1) % SKIES.length; draw(); });
    draw();
    keepMoving(box, scene.setAwake);
    return draw;
  },
  musik(box) {
    box.innerHTML = `<div class="art">${smallScene("tahunbaru", "560 20 900 820")}</div><div><p class="dim">${T("Dari YouTube Music, Spotify, atau browser", "From YouTube Music, Spotify, or a browser")}</p><p class="song">${T("Judul lagumu", "Your song title")}</p><p>${T("Nama penyanyinya", "Its artist")}</p><div class="bar"><i></i></div><div class="keys"><span></span>
      <button type="button" aria-label="${T("Ulang dari awal", "Restart")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></button>
      <button type="button" class="main"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></button><span>3:24</span></div></div>`;
    const [back, main] = all("button", box), length = 204;
    let time = 72, playing = false;
    const draw = () => {
      box.querySelector(".bar i").style.scale = `${time / length} 1`;
      box.querySelector(".keys span").textContent = `${Math.floor(time / 60)}:${two(time % 60)}`;
      main.setAttribute("aria-label", playing ? T("Jeda", "Pause") : T("Putar", "Play"));
      main.querySelector("path").setAttribute("d", playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M7 4v16l13-8z");
    };
    main.addEventListener("click", () => { playing = !playing; draw(); });
    back.addEventListener("click", () => { time = 0; draw(); });
    setInterval(() => { if (playing) { time = (time + 1) % length; draw(); } }, 1000);
    draw();
  },
  catatan(box) {
    box.innerHTML = `<b>${T("Tugas", "Tasks")} <i></i></b>${(EN ? ["Pick a theme", "Try the dock icons", "Install it"] : ["Pilih tema", "Coba ikon di dock", "Pasang di laptop"]).map((text, i) => `<label><input type="checkbox"${i ? "" : " checked"}><span>${text}</span></label>`).join("")}`;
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
    box.innerHTML = `<button type="button" class="face" aria-label="${T("Ganti foto", "Change photo")}"></button>`;
    const draw = () => { box.firstElementChild.innerHTML = smallScene(shots[turn], "640 80 820 700"); };
    box.firstElementChild.addEventListener("click", () => { turn = (turn + 1) % shots.length; draw(); });
    draw();
  },
  cari(box) {
    box.innerHTML = `<label><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.500" cy="8.500" r="5.500"/><path d="m12.800 12.800 4.200 4.200"/></svg><input type="text" placeholder="${T("Cari aplikasi atau web", "Search apps or the web")}" aria-label="${T("Cari aplikasi, contoh", "Search apps, sample")}" autocomplete="off" spellcheck="false"></label><ul aria-live="polite"></ul>`;
    const input = box.querySelector("input");
    const draw = () => {
      const words = input.value.trim().toLowerCase(), found = APPS.filter(app => app.toLowerCase().includes(words)).slice(0, 3);
      box.querySelector("ul").replaceChildren(...[...found.map(app => [app, T("Aplikasi", "App")]), ...(words ? [[input.value.trim(), T("Cari di Google", "Search Google")]] : [])].slice(0, 4).map(cells => {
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

// ---------- layar pembuka Glowsh: susunannya sama dengan Show-GlowshDashboard di glowsh.ps1

const LOGO = [" ######  ##       ######  ##     ## ####### ##   ##", "##       ##      ##    ## ##     ## ##      ##   ##", "##   ### ##      ##    ## ##  #  ## ####### #######", "##    ## ##      ##    ## ## ### ##      ## ##   ##", " ######  #######  ######   ### ###  ####### ##   ##"];
const MOONS = EN ? ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"]
  : ["Bulan baru", "Sabit awal", "Separuh awal", "Cembung awal", "Purnama", "Cembung akhir", "Separuh akhir", "Sabit akhir"];

// Sisi luar selalu setengah lingkaran; garis gelap-terangnya setengah elips yang menyempit ke arah separuh bulan
function moonIcon(phase) {
  const k = Math.cos(2 * Math.PI * phase), waxing = phase < 0.5;
  return `<svg class="moon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.500"/><path d="M8 .5A7.500 7.500 0 0 ${Number(waxing)} 8 15.500A${Math.abs(k) * 7.5} 7.500 0 0 ${Number(waxing !== k > 0)} 8 .5z"/></svg>`;
}

for (const box of all("[data-greeting]")) {
  const now = new Date(), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), offset = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const next = nextPrayer(now), phase = moonPhase(now), hour = now.getHours(), bar = value => `<i class="meter" style="--v:${value}%"></i>${value}%`;
  const hello = hour < 4 || hour >= 18 ? T("Selamat malam", "Good evening") : hour < 11 ? T("Selamat pagi", "Good morning") : hour < 15 ? T("Selamat siang", "Good afternoon") : T("Selamat sore", "Good afternoon");
  const cells = Array.from({ length: days }, (_, i) => `<span class="${i + 1 === now.getDate() ? "today" : (offset + i) % 7 === 6 ? "sunday" : ""}"${i ? "" : ` style="grid-column:${offset + 1}"`}>${i + 1}</span>`).join("");
  const week = EN ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"];
  box.innerHTML = `
    <svg class="logo" viewBox="0 0 51 11.500" role="img" aria-label="GLOWSH"><defs><linearGradient id="huruf"><stop stop-color="var(--a1)"/><stop offset="1" stop-color="var(--a2)"/></linearGradient></defs><g fill="url(#huruf)"><path d="${LOGO.map((row, y) => [...row].map((c, x) => c === "#" ? `M${x} ${y * 2.2}h1.040v2.240h-1.040z` : "").join("")).join("")}"/></g></svg>
    <div class="hello"><p class="soon">${hello}, Raka</p><p>${longDate.format(now)}</p><p class="mute">${hijri(now)} · ${moonIcon(phase)} ${MOONS[Math.floor(phase * 8 + 0.5) % 8]}</p><p class="mute">${T("Baterai", "Battery")} 72% · ${T("Tema", "Theme")} <span data-theme-name></span></p></div>
    <div class="col"><p><b>${T("Sholat", "Prayer")}</b> <span>Bandung</span></p>${PRAYERS.map(([name, h, m]) => `<p class="${name === next.name ? "soon" : at(now, h, m) < now ? "mute" : ""}"><em>${prayerName(name)}</em>${two(h)}:${two(m)}${name === next.name ? ` <span>${next.left}</span>` : ""}</p>`).join("")}</div>
    <div class="col"><p><b>${new Intl.DateTimeFormat(LOCALE, { month: "long" }).format(now)}</b></p><div class="month">${week.map((d, i) => `<span class="${i === 6 ? "sunday" : "mute"}">${d}</span>`).join("")}${cells}</div></div>
    <div class="col sys"><p><b>${T("Sistem", "System")}</b></p><p><em>RAM</em>${bar(62)}</p><p><em>Disk C</em>${bar(48)}</p><p><em>${T("Nyala", "Uptime")}</em>${T("3 jam 12 mnt", "3h 12m")}</p><p><em>${T("Hari ini", "Today")}</em>42 ${T("perintah", "commands")}</p><p><em>Streak</em>5 ${T("hari", "days")}</p></div>
    <div class="col"><p><b>${T("Folder", "Folders")}</b> <span>glowsh go 1</span></p><p><span>1</span> ${T("~\\tugas-web", "~\\web-app")} <span>main</span></p><p><span>2</span> ${T("~\\portofolio", "~\\portfolio")} <span>${T("desain", "design")}</span></p><p><span>3</span> ~\\Downloads</p></div>
    <p class="saying mute">"${QUOTES[0][0]}" ${QUOTES[0][1]}</p>
    <p class="prompt"><span>raka</span><span>${T("tugas-web", "web-app")}</span><span>main</span><span>✓</span></p><p class="line"><b>❯</b> <i class="caret"></i></p>`;
}

// ---------- terminal kecil di pembuka: mengetik contoh satu per satu

const TYPED = EN ? [
  ["gti status", "Unknown command 'gti'.\nDid you mean: <i>git</i>\nRun it? [Y/n]"],
  ["rm -rf node_modules", "<i>[!]</i> Deletes a folder and EVERYTHING in it.\nIt skips the Recycle Bin and cannot be undone.\nRun anyway? [y/N]"],
  ["glowsh explain git push", "<i>git push</i>\nUploads your commits to the remote (e.g. GitHub)."],
] : [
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
  const button = screen.parentElement.querySelector("[data-open-app]"), edge = screen.querySelector(".edge");
  screen.firstElementChild.innerHTML = smallScene("tokyonight", "560 60 1040 660");
  const peek = on => { screen.toggleAttribute("data-peek", on); edge.setAttribute("aria-expanded", on); };
  button.addEventListener("click", () => {
    const open = screen.toggleAttribute("data-app-open");
    edge.hidden = !open;
    peek(false);
    button.textContent = open ? T("Tutup aplikasinya", "Close the app") : T("Buka aplikasi", "Open an app");
  });
  // Kursor cukup menyentuh tepinya (CSS); ketukan dan keyboard lewat klik
  edge.addEventListener("click", event => { event.stopPropagation(); peek(!screen.hasAttribute("data-peek")); });
  screen.addEventListener("click", () => peek(false));
  edge.addEventListener("blur", () => peek(false));
}

// ---------- desktop yang dirapikan: ikon menghilang, wallpaper terlihat

const LITTER = EN ? ["Recycle Bin", "Final report", "Final report (2)", "Final REALLY", "New folder", "Screenshot 41", "Invoice", "Setup", "New folder (2)", "Notes", "Photos", "Old laptop", "Game", "Untitled", "Tax 2025", "Screenshot 42"]
  : ["Recycle Bin", "Tugas akhir", "Tugas akhir (2)", "Tugas FIX BANGET", "New folder", "Screenshot 41", "Kuitansi", "Setup", "New folder (2)", "Catatan", "Foto liburan", "Laptop lama", "Game", "Tanpa judul", "Laporan", "Screenshot 42"];
const SHAPES = {
  folder: '<path fill="#f2b84b" d="M3 9h12l3 4h19v20H3z"/><path fill="#ffd57a" d="M3 16h34v17H3z"/>',
  page: '<path fill="#fff" d="M9 4h16l8 8v24H9z"/><path fill="#c9ced8" d="M25 4l8 8h-8z"/><path fill="#8b95a7" d="M13 17h16v2H13zM13 22h16v2H13zM13 27h10v2H13z"/>',
  photo: '<path fill="#fff" d="M4 8h32v24H4z"/><path fill="#7cb7e8" d="M6 10h28v20H6z"/><path fill="#3f7d5c" d="m6 30 10-12 7 8 4-4 7 8z"/>',
  app: '<rect x="5" y="5" width="30" height="30" rx="7" fill="#5b6ee1"/><path fill="#fff" d="M13 13h14v4H13zM13 20h9v4h-9z"/>',
  bin: '<path fill="#dfe6ee" d="M9 11h22l-3 25H12z"/><path fill="#9fb0c3" d="M8 7h24v4H8zM16 16h2v15h-2zM22 16h2v15h-2z"/>',
};
const LITTER_SHAPES = ["bin", "page", "page", "page", "folder", "photo", "page", "app", "folder", "page", "folder", "folder", "app", "photo", "page", "photo"];
for (const box of all("[data-tidy]")) {
  const button = box.querySelector("[data-tidy-button]"), screen = box.querySelector(".mini");
  for (const widget of all("[data-widget]", screen)) widget.inert = true;  // hanya gambar; yang bisa diklik ada di bagian gaya
  box.querySelector(".icons").innerHTML = LITTER.map((name, i) => `<span style="--i:${i}"><svg viewBox="0 0 40 40">${SHAPES[LITTER_SHAPES[i]]}</svg>${name}</span>`).join("");
  box.querySelector(".menu").innerHTML = `<div><span class="on">${T("Tampilan", "View")}<i>›</i></span><span>${T("Urutkan menurut", "Sort by")}<i>›</i></span><span>Refresh</span></div><div><span>${T("Ikon besar", "Large icons")}</span><span>${T("Ikon sedang", "Medium icons")}</span><span>${T("Ikon kecil", "Small icons")}</span><span class="press">${T("Tampilkan ikon desktop", "Show desktop icons")}</span></div>`;
  const flip = () => { button.textContent = box.toggleAttribute("data-clean") ? T("Munculkan lagi ikonnya", "Bring the icons back") : T("Sembunyikan ikonnya", "Hide the icons"); };
  button.addEventListener("click", flip);
  box.querySelector(".menu .press").addEventListener("click", flip);  // kemudahan untuk mouse; tombolnya untuk semua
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
  let message = T("Tersalin", "Copied"), state = "data-copied";
  try { await navigator.clipboard.writeText(target.innerText.trim()); }
  catch {
    message = T("Gagal menyalin. Perintahnya sudah dipilih, tekan Ctrl+C.", "Copying failed. The command is selected, press Ctrl+C.");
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

// Tautan bahasa ditonjolkan kalau browser pengunjung memakai bahasa halaman yang satunya
const reads = code => navigator.languages.some(language => language.startsWith(code));
if (EN ? reads("id") : !reads("id") && !reads("ms")) document.querySelector(".lang").classList.add("offer");

showTheme();
for (const place of all("[data-scene]")) watcher.observe(place);
