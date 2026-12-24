// Kontrol lagu yang sedang diputar aplikasi lain; datanya dikirim media.py lewat glowdesk.media().
const covers = [...document.querySelectorAll("#cover img")];
const PLAY = "M7 4v16l13-8z", PAUSE = "M6 4h4v16H6zM14 4h4v16h-4z";
let now = null, shownArt, front = 0, awake = true, ticker = null, asked = false;

const minutes = seconds => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Aplikasi hanya melapor posisi saat ada kejadian, jadi posisi sekarang dihitung dari laporan terakhir
function position() {
  if (!now?.active) return 0;
  const passed = now.playing ? (Date.now() - now.updatedAt) / 1000 : 0;
  return Math.min(now.end || Infinity, now.position + passed);
}

function drawProgress() {
  if (!now?.active || !now.end) return;
  const at = position();
  $("fill").style.width = `${(at / now.end) * 100}%`;
  $("widget").style.setProperty("--at", (at / now.end).toFixed(3));
  $("elapsed").textContent = minutes(at);
  $("bar").setAttribute("aria-valuenow", Math.round(at));
}

function tick() {
  clearInterval(ticker);
  document.body.classList.toggle("playing", Boolean(awake && now?.playing));  // memutar kaset di gaya Kaset
  if (awake && now?.playing && now.end) ticker = setInterval(drawProgress, 500);
}

function showCover(src) {
  if (src === shownArt) return;
  shownArt = src;
  if (!src) {
    covers.forEach(img => img.classList.remove("shown"));
    return;
  }
  const next = covers[1 - front];
  next.onload = () => {
    front = 1 - front;
    next.classList.add("shown");
    covers[1 - front].classList.remove("shown");
  };
  next.src = src;
}

function show(state) {
  now = state;
  const active = !!state?.active;
  document.body.classList.toggle("idle", !active);
  if (!active) {
    $("app").textContent = T("Musik", "Music");
    $("app-icon").hidden = true;
    $("title").textContent = T("Belum ada lagu yang diputar", "Nothing is playing");
    $("artist").textContent = T("Putar lagu di Spotify, YT Music, atau browser, nanti muncul di sini.", "Play a song in Spotify, YT Music, or a browser and it shows up here.");
    showCover(null);
    tick();
    return;
  }
  $("app").textContent = state.app;
  $("app-icon").hidden = !state.icon;
  if (state.icon) $("app-icon").src = `../../ikon/png/${state.icon}.png`;
  $("title").textContent = state.title || T("Tanpa judul", "Untitled");
  $("artist").textContent = state.artist;
  showCover(state.art);

  document.body.classList.toggle("untimed", !state.end);
  $("bar").classList.toggle("locked", !state.canSeek);
  $("bar").setAttribute("aria-valuemax", Math.round(state.end));
  $("length").textContent = minutes(state.end);
  drawProgress();

  $("toggle-icon").setAttribute("d", state.playing ? PAUSE : PLAY);
  $("toggle").setAttribute("aria-label", state.playing ? T("Jeda", "Pause") : T("Putar", "Play"));
  $("toggle").disabled = !state.canToggle;
  $("previous").disabled = !state.canPrevious;
  $("next").disabled = !state.canNext;
  tick();
}

window.glowdesk.media = show;

// ---------- tombol: jangan sampai klik di tombol dianggap mulai menggeser widget

for (const id of ["previous", "toggle", "next", "bar"]) {
  $(id).addEventListener("pointerdown", event => event.stopPropagation());
}
$("previous").addEventListener("click", () => window.pywebview.api.media_command("previous"));
$("next").addEventListener("click", () => window.pywebview.api.media_command("next"));
$("toggle").addEventListener("click", () => {
  if (now?.active) show({ ...now, playing: !now.playing, position: position(), updatedAt: Date.now() });
  window.pywebview.api.media_command("toggle");
});
$("bar").addEventListener("click", event => {
  if (!now?.canSeek) return;
  const box = $("bar").getBoundingClientRect();
  const seconds = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * now.end;
  show({ ...now, position: seconds, updatedAt: Date.now() });
  window.pywebview.api.media_command("seek", seconds);
});

startWidget({
  async render() {
    if (asked) return;
    asked = true;
    show(await window.pywebview.api.media_now());
  },
  restyle: () => { if (now) show(now); },
  setAwake(value) {
    awake = value;
    tick();
    if (awake) drawProgress();
  },
});
