// Gaya dan warnanya, dipakai widget, dock, panel, dan pratinjau. Isinya dari styles.py dan themes.py.
const dressing = document.documentElement;
const extra = document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet" }));

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function brightness(color) {
  const [r, g, b] = color.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// Warna digeser ke arah tinta (0 hitam, 255 putih) sampai terbaca di atas latar seterang behind
function readable(color, behind, ink, goal = 4.5) {
  for (let i = 0; i < 20 && ratio(brightness(color), behind) < goal; i++) color = color.map(v => v + (ink - v) * 0.1);
  return `rgb(${color.map(Math.round)})`;
}

// Selesai setelah CSS gayanya siap, supaya ukuran huruf sudah benar saat isinya digambar.
// Isinya true kalau gaya atau bahasanya berganti.
function dress({ style, colors, edge, lang }) {
  const spoken = speak(lang);
  const light = brightness(channels(colors.bg)) > 0.4, set = (name, value) => dressing.style.setProperty(name, value);
  for (const name of ["bg", "fg", "a1", "a2", "glow"]) set(`--${name}`, colors[name]);
  set("--deep", light ? colors.a1 : colors.glow);  // glow tema terang bisa sepucat pastel, jadi tulisannya memakai a1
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
    // fonts.ready bisa tertahan selama jendelanya tidak digambar (tertutup jendela lain), jadi ditunggu sebentar saja
    extra.onload = extra.onerror = () => {
      let late = false;
      const timer = setTimeout(() => { late = true; done(true); }, 1200);
      document.fonts.ready.then(() => {
        clearTimeout(timer);
        if (late && dressing.dataset.style === style) dispatchEvent(new Event("fontslate"));
        done(true);
      });
    };
    extra.href = `../gaya/${style}.css`;
  });
}
