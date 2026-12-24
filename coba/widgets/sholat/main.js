const NAME = 8, REST = 15;  // banyaknya kotak huruf di papan Stasiun

const dayPart = at => { const d = new Date(at); return (d.getHours() * 60 + d.getMinutes()) / 14.4; };  // persen dari 24 jam

// Papan Stasiun: satu kotak per huruf, dan hanya huruf yang berubah yang berputar
function flap(cell, text, length) {
  const letters = [...text.toUpperCase().slice(0, length).padEnd(length)];
  cell.setAttribute("aria-label", text);
  cell.setAttribute("role", "text");
  letters.forEach((letter, i) => {
    let box = cell.children[i];
    if (!box) box = cell.appendChild(document.createElement("b"));
    if (box.textContent === letter) return;
    box.textContent = letter;
    box.classList.remove("flip");
    void box.offsetWidth;
    box.classList.add("flip");
  });
}

function render(now = Date.now()) {
  const found = prayersOf(data.times, now), list = $("prayers"), board = data.style === "stasiun";
  $("empty").hidden = Boolean(found);
  for (const id of ["prayers", "heading", "note"]) $(id).hidden = !found;
  if (!found) return;
  const { next, listed, progress } = found;
  $("note").textContent = `${prayerName(next.name)} ${next.note}`;
  list.style.setProperty("--now", dayPart(now).toFixed(2));  // jarum di gaya Kaset
  if (data.style === "peta") course.draw(now, listed);
  while (list.children.length < listed.length) {
    const row = document.createElement("li");
    row.append(...["time", "name", "rest"].map(name => Object.assign(document.createElement("span"), { className: name })));
    list.append(row);
  }
  listed.forEach((prayer, i) => {
    const row = list.children[i], [time, name, rest] = row.children;
    const status = prayer.state === "next" ? next.short : prayer.state === "past" ? T("Lewat", "Passed") : "";
    row.className = prayer.state;
    row.style.setProperty("--at", dayPart(prayer.at).toFixed(2));
    row.style.setProperty("--progress", `${Math.round(progress * 100)}%`);
    if (board) {
      flap(time, clock(prayer.at), 5);
      flap(name, prayerName(prayer.name), NAME);
      flap(rest, status, REST);
    } else {
      time.textContent = clock(prayer.at);
      name.textContent = prayerName(prayer.name);
      rest.textContent = status;
    }
  });
}

startWidget({
  render,
  restyle: () => $("prayers").replaceChildren(),
  click: () => { if (!$("empty").hidden) window.pywebview.api.open_settings("lokasi"); },
});
