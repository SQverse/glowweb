// Gambar matahari dan bulan, plus pengatur animasi. Dipakai widget jam dan cuaca.
const still = matchMedia("(prefers-reduced-motion: reduce)");

// 15 gambar per detik: cukup halus untuk gerakan pelan, dan ringan
function animation(draw) {
  let timer = null;
  const frame = () => draw(performance.now());
  return {
    frame,
    run(awake) {
      clearInterval(timer);
      timer = awake && !still.matches ? setInterval(frame, 1000 / 15) : null;
      if (awake) frame();
    },
  };
}

// Rumus yang sama dengan Glowsh: 0 = bulan baru, 0.5 = purnama
function moonPhase(now) {
  const days = (now - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  return (days / 29.530588853) % 1;
}

function drawSun(ctx, x, y, r, time, color) {
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4 + time / 9000;
    const reach = r * (1.94 + Math.sin(time / 900 + i * Math.PI) * 0.19);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * r * 1.5, y + Math.sin(angle) * r * 1.5);
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    ctx.stroke();
  }
}

function drawMoon(ctx, x, y, r, phase, color) {
  const bulge = Math.cos(2 * Math.PI * phase) * r;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  if (phase > 0.5) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  ctx.ellipse(0, 0, Math.abs(bulge), r, 0, Math.PI / 2, -Math.PI / 2, bulge > 0);
  ctx.fill();
  ctx.restore();
}
