// Kode cuaca WMO: [tulisan, dalam bahasa Inggris, gambar, banyaknya tetesan]
const CONDITIONS = {
  0: ["Cerah", "Clear", "clear"], 1: ["Cerah", "Clear", "clear"], 2: ["Cerah berawan", "Partly cloudy", "partly"], 3: ["Berawan", "Cloudy", "cloudy"],
  45: ["Kabut", "Fog", "fog"], 48: ["Kabut", "Fog", "fog"],
  51: ["Gerimis ringan", "Light drizzle", "rain", 5], 53: ["Gerimis", "Drizzle", "rain", 7], 55: ["Gerimis lebat", "Heavy drizzle", "rain", 10],
  56: ["Gerimis beku", "Freezing drizzle", "rain", 6], 57: ["Gerimis beku", "Freezing drizzle", "rain", 9],
  61: ["Hujan ringan", "Light rain", "rain", 8], 63: ["Hujan", "Rain", "rain", 13], 65: ["Hujan lebat", "Heavy rain", "rain", 20],
  66: ["Hujan beku", "Freezing rain", "rain", 9], 67: ["Hujan beku", "Freezing rain", "rain", 16],
  71: ["Salju ringan", "Light snow", "snow", 8], 73: ["Salju", "Snow", "snow", 13], 75: ["Salju lebat", "Heavy snow", "snow", 20], 77: ["Salju", "Snow", "snow", 10],
  80: ["Hujan sebentar", "Showers", "rain", 8], 81: ["Hujan sebentar", "Showers", "rain", 13], 82: ["Hujan sangat lebat", "Very heavy rain", "rain", 22],
  85: ["Salju ringan", "Light snow", "snow", 9], 86: ["Salju lebat", "Heavy snow", "snow", 18],
  95: ["Hujan petir", "Thunderstorm", "storm", 14], 96: ["Hujan petir dan es", "Thunderstorm, hail", "storm", 16], 99: ["Hujan petir dan es", "Thunderstorm, hail", "storm", 20],
};
const STALE = 90 * MINUTE;
const message = status => ({
  loading: [T("Mengambil data cuaca", "Getting the weather"), ""],
  failed: [T("Cuaca belum bisa diambil", "No weather data yet"), T("Cek internet, dicoba lagi tiap 5 menit", "Check your internet, trying again every 5 minutes")],
  "no-location": [T("Kota belum diatur", "No city yet"), T("Klik untuk memilih kota", "Click to choose a city")],
})[status];

// Peluang hujan sebagai kalimat berita, untuk gaya Koran
function story(hours, now) {
  if (!hours.length) return "";
  const first = hours[0], last = hours.at(-1), top = hours.reduce((a, b) => (b.chance > a.chance ? b : a));
  if (language === "en") return englishStory(first, last, top, now);
  const until = `pukul ${clock(last.at).replace(":", ".")}`;
  if (top.chance <= 15) return `Hampir tidak ada peluang hujan sampai ${until}.`;
  const start = `Peluang hujan ${first.chance} persen ${first.at <= now ? "saat ini" : `pada pukul ${clock(first.at).replace(":", ".")}`}`;
  if (top.chance - first.chance >= 15) return `${start}, lalu naik sampai ${top.chance} persen pada pukul ${clock(top.at).replace(":", ".")}.`;
  if (first.chance - last.chance >= 15) return `${start}, lalu turun sampai ${last.chance} persen pada ${until}.`;
  return `${start}, dan kurang lebih sama sampai ${until}.`;
}
function englishStory(first, last, top, now) {
  const until = clock(last.at);
  if (top.chance <= 15) return `Almost no chance of rain until ${until}.`;
  const start = `${first.chance} percent chance of rain ${first.at <= now ? "right now" : `at ${clock(first.at)}`}`;
  if (top.chance - first.chance >= 15) return `${start}, rising to ${top.chance} percent at ${clock(top.at)}.`;
  if (first.chance - last.chance >= 15) return `${start}, dropping to ${last.chance} percent by ${until}.`;
  return `${start}, and about the same until ${until}.`;
}

function render(now) {
  const { weather, city } = data;
  const ready = weather.status === "ready";
  $("rain").hidden = $("temperature").hidden = !ready;
  if (!ready) {
    [$("condition").textContent, $("place").textContent] = message(weather.status);
    $("story").textContent = message(weather.status)[1];
    $("widget").style.setProperty("--chance", 0);
    scene.set(null);
    return;
  }
  const [indonesian, english, kind, amount] = CONDITIONS[weather.code] ?? ["", "", "cloudy"];
  const fetched = weather.fetched * 1000;
  const old = now - fetched > STALE ? T(`data pukul ${clock(fetched)}`, `data from ${clock(fetched)}`) : "";
  $("temperature").textContent = `${Math.round(weather.temperature)}°`;
  $("condition").textContent = T(indonesian, english);
  $("place").textContent = [city, old].filter(Boolean).join(", ");

  const hours = weather.rain.filter(hour => hour.at > now - 60 * MINUTE).slice(0, 5);
  $("rain").hidden = !hours.length;
  $("widget").style.setProperty("--chance", hours[0]?.chance ?? 0);
  $("story").textContent = [story(hours, now), old && T(`Memakai ${old}.`, `Using ${old}.`)].filter(Boolean).join(" ");
  $("hours").replaceChildren(...hours.map(({ at, chance }) => {
    const item = document.createElement("li"), time = document.createElement("span"), bar = document.createElement("i");
    time.textContent = at <= now ? T("Kini", "Now") : clock(at);
    item.style.setProperty("--chance", chance);
    item.append(Object.assign(document.createElement("b"), { textContent: `${chance}%` }), bar, time);
    return item;
  }));
  scene.set({ kind, amount, day: weather.day, phase: moonPhase(now) });
}

const click = () => { if (data?.weather.status === "no-location") window.pywebview.api.open_settings("lokasi"); };
startWidget({ render, click, paint: scene.paint, setAwake: scene.setAwake });
