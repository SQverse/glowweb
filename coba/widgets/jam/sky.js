// Matahari dan bulan di samping jam. Posisinya di lengkungan mengikuti waktu asli:
// kiri = terbit, kanan = tenggelam. Bentuk bulannya mengikuti fase malam ini.
const sky = (() => {
  const WIDTH = 136, HEIGHT = 92, GROUND = 78, LEFT = 18, RIGHT = 118, PEAK = 56;
  const RISE = 1600;        // lama animasi naik saat widget kembali terlihat
  const STARS = [[10, 34], [30, 12], [52, 44], [74, 8], [84, 50], [108, 14], [127, 38]];

  const canvas = document.getElementById("sky"), ctx = canvas.getContext("2d");
  let accent = "#fff", ink = "#fff", state = null, shownAt = 0;

  function locate(times, now) {
    const turns = times.filter(t => t.name === "Terbit" || t.name === "Maghrib");
    const next = turns.findIndex(t => t.at > now);
    if (next < 1) {
      const hour = new Date(now).getHours() + new Date(now).getMinutes() / 60;
      const day = hour >= 6 && hour < 18;
      return { day, progress: day ? (hour - 6) / 12 : ((hour + 6) % 24) / 12 };
    }
    const from = turns[next - 1], to = turns[next];
    return { day: from.name === "Terbit", progress: (now - from.at) / (to.at - from.at) };
  }

  const point = t => [LEFT + (RIGHT - LEFT) * t, GROUND - Math.sin(Math.PI * t) * PEAK];

  function draw(time) {
    if (!state) return;
    const scale = devicePixelRatio;
    if (canvas.width !== Math.round(WIDTH * scale)) {
      canvas.width = Math.round(WIDTH * scale);
      canvas.height = Math.round(HEIGHT * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const t = still.matches ? 1 : Math.min(1, (time - shownAt) / RISE);
    const [x, y] = point(state.progress * (1 - (1 - t) ** 3));

    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) ctx.lineTo(...point(i / 40));
    ctx.stroke();
    if (!state.day) {
      STARS.forEach(([sx, sy], i) => {
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time / 1300 + i * 2.1);
        ctx.beginPath();
        ctx.arc(sx, sy, i % 3 ? 0.8 : 1.2, 0, 7);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;

    // Lengkungan dan bintang diberi jarak dari matahari/bulan
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, state.day ? 20 : 15, 0, 7);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";

    if (state.day) drawSun(ctx, x, y, 8, time, accent);
    else drawMoon(ctx, x, y, 11, state.phase, ink);
  }

  const loop = animation(draw);

  return {
    set(times, now) {
      state = { ...locate(times, now), phase: moonPhase(now) };
      loop.frame();
    },
    paint(nextAccent, nextInk) {
      [accent, ink] = [nextAccent, nextInk];
      loop.frame();
    },
    setAwake(awake) {
      if (awake) shownAt = performance.now();
      loop.run(awake);
    },
  };
})();
