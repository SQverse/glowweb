const INTERVAL = 15_000;
const message = () => ({
  "no-folder": T("Klik untuk memilih folder foto", "Click to choose a photo folder"),
  empty: T("Belum ada foto di folder ini. Klik untuk memilih folder lain", "No photos in this folder yet. Click to choose another"),
  missing: T("Foldernya tidak ditemukan. Klik untuk memilih lagi", "That folder is gone. Click to choose again"),
  broken: T("Fotonya tidak bisa dibuka. Klik untuk memilih folder lain", "These photos cannot be opened. Click to choose another folder"),
})[status] ?? "";
const layers = [...document.querySelectorAll("#frame canvas")];
let folder, status = null, timer = null, awake = false, busy = false, front = 0;

// Digambar seukuran widget saja, jadi foto besar tidak terus menempati RAM
function draw(canvas, photo) {
  const { clientWidth, clientHeight } = canvas;
  canvas.width = Math.round(clientWidth * devicePixelRatio);
  canvas.height = Math.round(clientHeight * devicePixelRatio);
  const scale = Math.max(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight);
  const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  // Foto tegak dipotong lebih banyak dari bawah, supaya wajah tidak ikut terpotong
  ctx.drawImage(photo, (canvas.width - width) / 2, (canvas.height - height) * 0.15, width, height);
}

async function next() {
  if (busy) return;
  busy = true;
  clearTimeout(timer);
  try {
    let photo = null;
    for (let attempt = 0; attempt < 5 && !photo; attempt++) {
      const result = await window.pywebview.api.next_photo();
      status = result.status;
      if (status !== "ready") break;
      photo = await loadImage(result.src);
      if (!photo) status = "broken";  // file rusak dilewati
    }
    $("message").textContent = message();
    if (photo) {
      front = 1 - front;
      draw(layers[front], photo);
      layers[front].classList.add("shown");
      layers[1 - front].classList.remove("shown");
    }
  } finally {
    busy = false;
    schedule();
  }
}

function schedule() {
  clearTimeout(timer);
  if (awake && status === "ready") timer = setTimeout(next, INTERVAL);
}

// Kotaknya berubah ukuran karena ganti gaya, atau tetangganya di lembar koran dimatikan
let sized = null;
addEventListener("resize", () => {
  clearTimeout(sized);
  sized = setTimeout(() => { if (status === "ready") next(); }, 200);
});

startWidget({
  menu: [["Pilih folder foto", "choose_folder", "Choose photo folder"]],
  restyle() { $("message").textContent = message(); },
  render() {
    if (data.photoFolder === folder) return;
    folder = data.photoFolder;
    next();
  },
  setAwake(value) {
    awake = value;
    schedule();
  },
  click() {
    if (status === "ready") next();
    else window.pywebview.api.choose_folder();
  },
});
