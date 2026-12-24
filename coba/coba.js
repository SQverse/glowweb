// Pengganti Python-nya Glowdesk di dalam halaman web. Widgetnya asli, datanya contoh.
// Pesan dari situs: { update, content, art } menggambar ulang, { awake } menjalankan atau menghentikan animasinya.
(() => {
  const EN = location.search === "?en";  // widgetnya sendiri masih berbahasa Indonesia, sama seperti aplikasinya
  const NAME = document.documentElement.dataset.widget;
  // Tepi iframe yang diperkecil ikut transparan, supaya tidak muncul garis gelap di sekelilingnya
  document.head.append(Object.assign(document.createElement("style"), { textContent: "html, body { background: none !important; }" }));
  const tell = message => parent.postMessage({ widget: NAME, ...message }, "*");
  const next = (list, value) => list[(list.indexOf(value) + 1) % list.length];

  const QUOTES = (EN ? [["Struck, struck again, and shaped.", "Tan Malaka"], ["A journey of a thousand miles begins with a single step.", "Lao Tzu"], ["Indeed, with hardship comes ease.", "Quran 94:6"]]
    : [["Terbentur, terbentur, terbentuk.", "Tan Malaka"], ["Perjalanan seribu mil dimulai dari satu langkah.", "Lao Tzu"], ["Sesungguhnya bersama kesulitan ada kemudahan.", "QS. Al-Insyirah: 6"]])
    .map(([text, source]) => ({ text, source }));
  const APPS = [["terminal", "Terminal"], ["folder", "File Explorer"], ["code", "Visual Studio Code"], ["googlechrome", "Chrome"], ["spotify", "Spotify"], ["whatsapp", "WhatsApp"], ["discord", "Discord"]]
    .map(([id, name]) => ({ id, name, pinned: true }));
  const SONGS = EN ? [["First sample song", "Sample artist", 215], ["Second sample song", "Sample artist", 187], ["Third sample song", "Sample artist", 242]]
    : [["Lagu contoh pertama", "Penyanyi contoh", 215], ["Lagu contoh kedua", "Penyanyi contoh", 187], ["Lagu contoh ketiga", "Penyanyi contoh", 242]];
  let art = [], photo = null, song = 0, playing = true, position = 74, since = Date.now();

  const place = () => Math.min(SONGS[song][2], position + (playing ? (Date.now() - since) / 1000 : 0));
  const media = () => {
    const [title, artist, end] = SONGS[song];
    return { active: true, app: "Spotify", icon: "spotify", title, artist, art: art[song % art.length] ?? null, playing, position: place(), end,
      updatedAt: Date.now(), canSeek: true, canToggle: true, canPrevious: true, canNext: true };
  };

  const api = {
    start_drag: () => false,
    notes_load: () => ({ tasks: (EN ? ["Send the lab report", "Buy an HDMI cable", "Tidy the Downloads folder"] : ["Kirim laporan praktikum", "Beli kabel HDMI", "Rapikan folder Unduhan"]).map((text, i) => ({ id: String(i), text, done: i === 2 })), note: "", tab: "tugas" }),
    media_now: media,
    media_command(command, seconds) {
      const at = command === "seek" ? seconds : place();
      if (command === "toggle") playing = !playing;
      if (command === "next" || command === "previous") song = (song + (command === "next" ? 1 : SONGS.length - 1)) % SONGS.length;
      position = ["next", "previous"].includes(command) ? 0 : at;
      since = Date.now();
      window.glowdesk.media(media());
    },
    next_photo: () => ({ status: "ready", src: photo = next(art, photo) }),
    next_quote: text => next(QUOTES, QUOTES.find(quote => quote.text === text)),
    search_apps: text => APPS.filter(({ name }) => name.toLowerCase().includes(text.toLowerCase())).slice(0, 3),
    pin_app: id => { const app = APPS.find(app => app.id === id); return app.pinned = !app.pinned; },
    open_app: id => tell({ open: id }),
    activate: key => tell({ open: key }),
    search_web: text => { window.open(`https://www.google.com/search?q=${encodeURIComponent(text)}`, "_blank", "noopener"); },
    search_files: () => tell({ say: EN ? "File search only works in Glowdesk installed on your laptop." : "Pencarian file hanya ada di Glowdesk yang terpasang di laptop." }),
    resize: height => tell({ height }),
  };
  window.pywebview = { api: new Proxy({}, { get: (_, name) => async (...values) => api[name]?.(...values) }) };

  addEventListener("message", async ({ source, data: message }) => {
    if (source !== parent || !message) return;
    if (message.art) art = message.art;
    if (message.update) {
      await window.glowdesk.update({ ...message.update, quote: QUOTES[0] });
      tell({ done: message.turn });
    }
    if (message.content) window.glowdesk.setContent(message.content);
    if ("awake" in message) window.glowdesk.setAwake(message.awake);
  });
  // Klik kanan memunculkan menu browser biasa; menu Glowdesk butuh aplikasinya
  addEventListener("contextmenu", event => event.stopImmediatePropagation(), true);
  addEventListener("load", () => {
    if (NAME === "dock") for (const id of ["status", "desktop"]) document.getElementById(id).inert = true;  // panelnya juga
    tell({ ready: true });
  });
})();
