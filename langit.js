// Gambar cuaca dan lengkungan matahari dari widget Glowdesk, kodenya sama dengan yang di aplikasi.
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

// Gambar cuaca berwarna. Warnanya tetap, tidak mengikuti tema.
function weatherScene(canvas) {
  const WIDTH = 150, HEIGHT = 100;
  const ctx = canvas.getContext("2d");
  const SUN = "#FFB02E", MOON = "#FFE7AE", RAIN = "#58B7FF", SNOW = "#E3F1FF", BOLT = "#FFD43B", FOG = "#AFC2DB";
  // Gradasi awan: [atas, bawah]
  const CLOUDS = {
    day: ["#FFFFFF", "#9DBCE4"], night: ["#CBD6F0", "#6479A8"],
    back: ["#B9CBE6", "#6F89B3"], rain: ["#DCE6F5", "#7590BA"], storm: ["#A3AFCB", "#4A587C"],
  };
  let ink = "#fff", state = null;

  // Angka acak yang tetap untuk tiap nomor, supaya tetesan tidak melompat-lompat
  const scatter = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const sway = (time, seconds, reach) => Math.sin(time / 1000 / seconds * 2 * Math.PI) * reach;

  function cloudShape(x, y, s) {
    ctx.beginPath();
    for (const [dx, dy, r] of [[-20, 2, 11], [-5, -8, 16], [14, 0, 13]]) {
      ctx.moveTo(x + (dx + r) * s, y + dy * s);
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, 2 * Math.PI);
    }
    ctx.rect(x - 20 * s, y, 34 * s, 13 * s);
  }

  function cloud(x, y, s, look = state.day ? "day" : "night") {
    const [top, bottom] = CLOUDS[look];
    const body = ctx.createLinearGradient(0, y - 24 * s, 0, y + 13 * s);
    body.addColorStop(0, top);
    body.addColorStop(1, bottom);
    ctx.save();
    cloudShape(x, y, s);
    ctx.fillStyle = body;
    ctx.fill();
    // Sisi atas yang kena cahaya, supaya awannya terasa bervolume
    ctx.clip();
    ctx.fillStyle = "rgb(255 255 255 / .35)";
    for (const [dx, dy, r] of [[-9, -13, 13], [11, -5, 9]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function orb(x, y, r, time) {
    if (state.day) {
      drawSun(ctx, x, y, r, time, SUN);
      const core = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      core.addColorStop(0, "#FFE27A");
      core.addColorStop(1, SUN);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
      return;
    }
    ctx.fillStyle = ink;
    [[18, 20], [40, 62], [64, 14], [128, 78], [138, 26], [92, 88]].forEach(([sx, sy], i) => {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time / 1300 + i * 2.1);
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 ? 0.9 : 1.3, 0, 7);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    drawMoon(ctx, x, y, r * 1.35, state.phase, MOON);
  }

  function falling(time, snow) {
    const top = 56, bottom = 92;
    ctx.strokeStyle = ctx.fillStyle = snow ? SNOW : RAIN;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < state.amount; i++) {
      const speed = snow ? 4200 : 1100 - state.amount * 18;
      const t = (time / speed + scatter(i + 1)) % 1;
      const y = top + t * (bottom - top);
      const lane = 52 + ((i + 0.5) / state.amount) * 52;
      ctx.globalAlpha = Math.min(1, t * 5, (1 - t) * 4);
      ctx.beginPath();
      if (snow) {
        ctx.arc(lane + Math.sin(time / 900 + i) * 4, y, 1.5, 0, 7);
        ctx.fill();
      } else {
        ctx.moveTo(lane - t * 6, y);
        ctx.lineTo(lane - t * 6 - 1.2, y + 7);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Satu kilat pelan tiap tujuh detik, tidak berkedip cepat
  function lightning(time) {
    const t = still.matches ? 0 : (time % 7000) / 900;
    if (t > 1) return;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = BOLT;
    ctx.beginPath();
    [[80, 54], [69, 75], [77, 75], [71, 95], [90, 69], [81, 69], [88, 54]].forEach(p => ctx.lineTo(...p));
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const draws = {
    clear: time => orb(84, 50, 17, time),
    partly(time) {
      orb(98, 36, 13, time);
      cloud(72 + sway(time, 16, 7), 62, 1.15);
    },
    cloudy(time) {
      cloud(98 + sway(time, 19, 8), 36, 0.85, "back");
      cloud(70 - sway(time, 14, 7), 60, 1.2);
    },
    fog(time) {
      cloud(78 + sway(time, 19, 4), 36, 1.1);
      ctx.strokeStyle = FOG;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      [[64, 62], [76, 78], [88, 50]].forEach(([y, length], i) => {
        const x = 78 - length / 2 + sway(time + i * 2600, 9, 9);
        ctx.globalAlpha = 1 - i * 0.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + length, y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    },
    rain(time) {
      falling(time, false);
      cloud(78 + sway(time, 17, 4), 38, 1.25, state.day ? "rain" : "night");
    },
    snow(time) {
      falling(time, true);
      cloud(78 + sway(time, 17, 4), 38, 1.25);
    },
    storm(time) {
      falling(time, false);
      lightning(time);
      cloud(78 + sway(time, 17, 4), 38, 1.25, "storm");
    },
  };

  const loop = animation(time => {
    const scale = devicePixelRatio;
    if (canvas.width !== Math.round(WIDTH * scale)) {
      canvas.width = Math.round(WIDTH * scale);
      canvas.height = Math.round(HEIGHT * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    if (state) draws[state.kind](time);
  });

  return {
    set(next) {
      state = next;
      loop.frame();
    },
    paint(_accent, nextInk) {
      ink = nextInk;
      loop.frame();
    },
    setAwake: loop.run,
  };
}

// Matahari dan bulan di samping jam. Posisinya di lengkungan mengikuti waktu asli:
// kiri = terbit, kanan = tenggelam. Bentuk bulannya mengikuti fase malam ini.
function skyArc(canvas) {
  const WIDTH = 136, HEIGHT = 92, GROUND = 78, LEFT = 18, RIGHT = 118, PEAK = 56;
  const RISE = 1600;        // lama animasi naik saat widget kembali terlihat
  const STARS = [[10, 34], [30, 12], [52, 44], [74, 8], [84, 50], [108, 14], [127, 38]];

  const ctx = canvas.getContext("2d");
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
}
