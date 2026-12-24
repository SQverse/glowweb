// Dimuat di <head>, sebelum halaman digambar, supaya warnanya tidak berkedip. Warna sama dengan themes.py dan glowsh.ps1.
const THEMES = {
  senja: { name: "Senja", glow: "#FFC66D", a1: "#FF8C61", a2: "#FF5F7E", a3: "#C774E8", a4: "#FFC66D", ok: "#B8E986", err: "#FF5F7E", bg: "#1B1426", fg: "#F3E6F0" },
  laut: { name: "Laut", glow: "#3DDCD0", a1: "#3DDCD0", a2: "#4FB3FF", a3: "#FF7A70", a4: "#F7D774", ok: "#5EE6A0", err: "#FF7A70", bg: "#0A1C24", fg: "#D8F3F0" },
  neon: { name: "Neon", glow: "#FF2E88", a1: "#FF2E88", a2: "#00F0FF", a3: "#B84DFF", a4: "#FFE45E", ok: "#3DFFA2", err: "#FF2E88", bg: "#0B0A1A", fg: "#E0E6FF" },
  pagi: { name: "Pagi", glow: "#D9622B", a1: "#D9622B", a2: "#2F7FC1", a3: "#3E9C62", a4: "#C99A1E", ok: "#3E9C62", err: "#D2394B", bg: "#FBF7F0", fg: "#2B2A33" },
  merdeka: { name: "Merdeka", glow: "#E8343F", a1: "#E8343F", a2: "#F4F1EE", a3: "#B71C2B", a4: "#FFD166", ok: "#6FD08C", err: "#FF5C6C", bg: "#1A0E10", fg: "#FFF4F2" },
  ramadan: { name: "Ramadan", glow: "#2FBF71", a1: "#2FBF71", a2: "#E8C15A", a3: "#178A57", a4: "#F2D98B", ok: "#7FE0A8", err: "#F0727A", bg: "#0A1913", fg: "#ECF6EE" },
  tahunbaru: { name: "Tahun Baru", glow: "#FF5DA2", a1: "#FF5DA2", a2: "#FFD23F", a3: "#3BCEAC", a4: "#7B61FF", ok: "#3BCEAC", err: "#FF5D73", bg: "#0A0B1E", fg: "#F2F0FF" },
  dracula: { name: "Dracula", glow: "#FF79C6", a1: "#FF79C6", a2: "#BD93F9", a3: "#8BE9FD", a4: "#F1FA8C", ok: "#50FA7B", err: "#FF5555", bg: "#282A36", fg: "#F8F8F2" },
  catppuccin: { name: "Catppuccin", glow: "#F5C2E7", a1: "#F5C2E7", a2: "#89B4FA", a3: "#94E2D5", a4: "#F9E2AF", ok: "#A6E3A1", err: "#F38BA8", bg: "#1E1E2E", fg: "#CDD6F4" },
  tokyonight: { name: "Tokyo Night", glow: "#BB9AF7", a1: "#BB9AF7", a2: "#7AA2F7", a3: "#7DCFFF", a4: "#E0AF68", ok: "#9ECE6A", err: "#F7768E", bg: "#1A1B26", fg: "#C0CAF5" },
};

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Mewarnai satu elemen. Dipakai untuk seluruh halaman, dan untuk bagian yang punya temanya sendiri.
function paintTheme(element, id) {
  const theme = THEMES[id], light = luminance(theme.bg) > 0.5;
  for (const key of ["glow", "a1", "a2", "a3", "a4", "ok", "err", "bg", "fg"]) element.style.setProperty(`--${key}`, theme[key]);
  element.style.setProperty("--on-glow", luminance(theme.glow) > 0.179 ? "#0a0709" : "#fff");
  element.style.setProperty("--shade", light ? "#fff" : "#000");
  element.style.setProperty("--mix", light ? "58%" : "84%");      // aksen di atas latar terang perlu lebih gelap supaya terbaca
  element.style.setProperty("--cloud", light ? ".75" : ".13");
  element.style.colorScheme = light ? "light" : "dark";
  element.dataset.theme = id;
}

function applyTheme(id) {
  paintTheme(document.documentElement, THEMES[id] ? id : "senja");
}

let savedTheme = null;
try { savedTheme = localStorage.getItem("tema"); } catch { /* penyimpanan diblokir: pakai tema awal */ }
applyTheme(savedTheme);
