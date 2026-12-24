const hijriFormat = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" });

// Hari Hijriah berganti saat Maghrib; koreksinya dari "glowsh hijri"
function hijriDate(now) {
  const maghrib = data.times.find(t => t.name === "Maghrib" && sameDay(t.at, now));
  const day = new Date(now);
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + data.hijriOffset + (maghrib && now >= maghrib.at ? 1 : 0));
  const part = Object.fromEntries(hijriFormat.formatToParts(day).map(p => [p.type, p.value]));
  return `${part.day} ${hijriMonth(part.month)} ${hijriYear(part.year)}`;
}

function drawPrayers(now) {
  const found = prayersOf(data.times, now), list = $("prayers");
  $("empty").hidden = Boolean(found);
  list.hidden = !found;
  if (!found) return null;
  while (list.children.length < found.listed.length) {
    const row = document.createElement("li");
    row.append(...["", "", "note"].map(name => Object.assign(document.createElement("span"), { className: name })));
    list.append(row);
  }
  found.listed.forEach((prayer, i) => {
    const [name, time, note] = list.children[i].children;
    name.textContent = prayerName(prayer.name);
    time.textContent = clock(prayer.at);
    note.textContent = prayer.state === "next" ? found.next.note : "";
    list.children[i].className = prayer.state;
  });
  return found;
}

// Tiap angka punya kotak sendiri: di Stasiun angkanya berputar saat berganti, di Kartu jam dan menitnya bertumpuk
const digits = [0, 1].map(() => {
  const pair = document.createElement("span");
  pair.append(document.createElement("b"), document.createElement("b"));
  return pair;
});
$("clock").append(digits[0], Object.assign(document.createElement("i"), { textContent: ":" }), digits[1]);
function drawClock(now) {
  const text = clock(now);
  $("clock").setAttribute("datetime", text);
  [...text.replace(":", "")].forEach((digit, i) => {
    const box = digits[i >> 1].children[i % 2];
    if (box.textContent === digit) return;
    box.textContent = digit;
    box.classList.remove("flip");
    void box.offsetWidth;  // animasinya diulang dari awal
    box.classList.add("flip");
  });
}

function render(now = Date.now()) {
  drawClock(now);
  $("weekday").textContent = dates({ weekday: "long" }).format(now);
  $("day").textContent = dates({ day: "numeric", month: "long" }).format(now);
  $("hijri").textContent = hijriDate(now);
  $("city").textContent = data.city;
  const found = drawPrayers(now);
  sky.set(data.times, now);
  if (data.style === "arloji") dial.draw(now, found);
}

const click = () => { if (!$("empty").hidden) window.pywebview.api.open_settings("lokasi"); };
startWidget({ render, click, paint: sky.paint, setAwake: sky.setAwake });
