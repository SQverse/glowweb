// Kode cuaca WMO: [tulisan, gambar, banyaknya tetesan]
const CONDITIONS = {
  0: ["Cerah", "clear"], 1: ["Cerah", "clear"], 2: ["Cerah berawan", "partly"], 3: ["Berawan", "cloudy"],
  45: ["Kabut", "fog"], 48: ["Kabut", "fog"],
  51: ["Gerimis ringan", "rain", 5], 53: ["Gerimis", "rain", 7], 55: ["Gerimis lebat", "rain", 10],
  56: ["Gerimis beku", "rain", 6], 57: ["Gerimis beku", "rain", 9],
  61: ["Hujan ringan", "rain", 8], 63: ["Hujan", "rain", 13], 65: ["Hujan lebat", "rain", 20],
  66: ["Hujan beku", "rain", 9], 67: ["Hujan beku", "rain", 16],
  71: ["Salju ringan", "snow", 8], 73: ["Salju", "snow", 13], 75: ["Salju lebat", "snow", 20], 77: ["Salju", "snow", 10],
  80: ["Hujan sebentar", "rain", 8], 81: ["Hujan sebentar", "rain", 13], 82: ["Hujan sangat lebat", "rain", 22],
  85: ["Salju ringan", "snow", 9], 86: ["Salju lebat", "snow", 18],
  95: ["Hujan petir", "storm", 14], 96: ["Hujan petir dan es", "storm", 16], 99: ["Hujan petir dan es", "storm", 20],
};
const STALE = 90 * MINUTE;
const MESSAGES = {
  loading: ["Mengambil data cuaca", ""],
  failed: ["Cuaca belum bisa diambil", "Cek internet, dicoba lagi tiap 5 menit"],
  "no-location": ["Kota belum diatur", "Klik untuk memilih kota"],
};

// Peluang hujan sebagai kalimat berita, untuk gaya Koran
function story(hours, now) {
  if (!hours.length) return "";
  const first = hours[0], last = hours.at(-1), top = hours.reduce((a, b) => (b.chance > a.chance ? b : a));
  const until = `pukul ${clock(last.at).replace(":", ".")}`;
  if (top.chance <= 15) return `Hampir tidak ada peluang hujan sampai ${until}.`;
  const start = `Peluang hujan ${first.chance} persen ${first.at <= now ? "saat ini" : `pada pukul ${clock(first.at).replace(":", ".")}`}`;
  if (top.chance - first.chance >= 15) return `${start}, lalu naik sampai ${top.chance} persen pada pukul ${clock(top.at).replace(":", ".")}.`;
  if (first.chance - last.chance >= 15) return `${start}, lalu turun sampai ${last.chance} persen pada ${until}.`;
  return `${start}, dan kurang lebih sama sampai ${until}.`;
}

function render(now) {
  const { weather, city } = data;
  const ready = weather.status === "ready";
  $("rain").hidden = $("temperature").hidden = !ready;
  if (!ready) {
    [$("condition").textContent, $("place").textContent] = MESSAGES[weather.status];
    $("story").textContent = MESSAGES[weather.status][1];
    $("widget").style.setProperty("--chance", 0);
    scene.set(null);
    return;
  }
  const [label, kind, amount] = CONDITIONS[weather.code] ?? ["", "cloudy"];
  const fetched = weather.fetched * 1000;
  const old = now - fetched > STALE ? `data pukul ${clock(fetched)}` : "";
  $("temperature").textContent = `${Math.round(weather.temperature)}°`;
  $("condition").textContent = label;
  $("place").textContent = [city, old].filter(Boolean).join(", ");

  const hours = weather.rain.filter(hour => hour.at > now - 60 * MINUTE).slice(0, 5);
  $("rain").hidden = !hours.length;
  $("widget").style.setProperty("--chance", hours[0]?.chance ?? 0);
  $("story").textContent = [story(hours, now), old && `Memakai ${old}.`].filter(Boolean).join(" ");
  $("hours").replaceChildren(...hours.map(({ at, chance }) => {
    const item = document.createElement("li"), time = document.createElement("span"), bar = document.createElement("i");
    time.textContent = at <= now ? "Kini" : clock(at);
    item.style.setProperty("--chance", chance);
    item.append(Object.assign(document.createElement("b"), { textContent: `${chance}%` }), bar, time);
    return item;
  }));
  scene.set({ kind, amount, day: weather.day, phase: moonPhase(now) });
}

const click = () => { if (data?.weather.status === "no-location") window.pywebview.api.open_settings("lokasi"); };
startWidget({ render, click, paint: scene.paint, setAwake: scene.setAwake });
