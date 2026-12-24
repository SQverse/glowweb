// Gambar cuaca berwarna. Warnanya tetap, tidak mengikuti tema.
const scene = (() => {
  const WIDTH = 150, HEIGHT = 100;
  const canvas = document.getElementById("scene"), ctx = canvas.getContext("2d");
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
})();
