// Gaya dan warnanya, dipakai widget, dock, panel, dan pratinjau. Isinya dari styles.py dan themes.py.
const dressing = document.documentElement;
const extra = document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet" }));

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function brightness(color) {
  const [r, g, b] = color.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Selesai setelah CSS gayanya siap, supaya ukuran huruf sudah benar saat isinya digambar.
// Isinya true kalau gaya atau bahasanya berganti.
function dress({ style, colors, edge, lang }) {
  const spoken = speak(lang);
  const light = brightness(channels(colors.bg)) > 0.4, set = (name, value) => dressing.style.setProperty(name, value);
  for (const name of ["bg", "fg", "a1", "a2", "glow"]) set(`--${name}`, colors[name]);
  set("--on-glow", brightness(channels(colors.glow)) > 0.179 ? "#0a0709" : "#fff");
  set("--mix", light ? "58%" : "84%");  // aksen di atas latar terang perlu lebih gelap supaya terbaca
  dressing.classList.toggle("light", light);
  if (edge) dressing.dataset.edge = edge;
  if (dressing.dataset.style === style) return Promise.resolve(spoken);
  dressing.dataset.style = style;
  if (style === "cahaya" || !dressing.dataset.widget) {
    extra.removeAttribute("href");
    return Promise.resolve(true);
  }
  return new Promise(done => {
    extra.onload = extra.onerror = () => document.fonts.ready.then(() => done(true));
    extra.href = `../gaya/${style}.css`;
  });
}
