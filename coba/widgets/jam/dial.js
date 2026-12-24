// Jam jarum di gaya Arloji. Lingkaran luarnya 24 jam: tengah malam di atas, waktu sholat menempel di tepinya.
const dial = (() => {
  const X = 320, Y = 290, FACE = 205, RING = 222, LABEL = 252;
  const svg = document.getElementById("dial");
  const at = (radius, turn) => [X + radius * Math.sin(turn * 2 * Math.PI), Y - radius * Math.cos(turn * 2 * Math.PI)].map(v => v.toFixed(1));
  const arc = (from, to) => `M${at(RING, from)}A${RING} ${RING} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(RING, to)}`;
  const hand = (name, turn, length) => `<path class="${name}" d="M${at(-22, turn)}L${at(length, turn)}"/>`;
  const turnOf = time => { const d = new Date(time); return (d.getHours() * 60 + d.getMinutes()) / 1440; };

  const ticks = Array.from({ length: 60 }, (_, i) =>
    `<path${i % 5 ? "" : ' class="long"'} d="M${at(i % 5 ? 184 : 174, i / 60)}L${at(190, i / 60)}"/>`).join("");
  const numbers = [12, 3, 6, 9].map((n, i) => { const [x, y] = at(146, i / 4); return `<text class="number" x="${x}" y="${+y + 14}" text-anchor="middle">${n}</text>`; }).join("");

  // Label yang waktunya berdekatan (Maghrib dan Isya) digeser supaya tidak bertumpuk
  function spread(marks) {
    for (let round = 0; round < 40; round++) {
      let clash = false;
      for (let i = 0; i < marks.length; i++) {
        for (let j = i + 1; j < marks.length; j++) {
          const [a, b] = [marks[i], marks[j]], near = Math.abs(a.x - b.x) < 90 && Math.abs(a.y - b.y) < 50;
          if (!near) continue;
          clash = true;
          const step = a.y <= b.y ? 2 : -2;
          a.y -= step;
          b.y += step;
        }
      }
      if (!clash) break;
    }
  }

  function draw(now, prayers) {
    const time = new Date(now), minute = time.getMinutes() / 60, hour = (time.getHours() % 12 + minute) / 12;
    const marks = (prayers?.listed ?? []).map(prayer => {
      const turn = turnOf(prayer.at), [x, y] = at(LABEL, turn).map(Number);
      return { ...prayer, dot: at(RING, turn), x, y, side: x < X - 60 ? "end" : x > X + 60 ? "start" : "middle" };
    });
    spread(marks);
    svg.innerHTML = `<circle class="face" cx="${X}" cy="${Y}" r="${FACE}"/><circle class="track" cx="${X}" cy="${Y}" r="${RING}"/>
      <path class="passed" d="${arc(0, Math.max(turnOf(now), 0.0005))}"/><g class="ticks">${ticks}</g>${numbers}
      ${hand("hour", hour, 96)}${hand("minute", minute, 152)}<circle class="pin" cx="${X}" cy="${Y}" r="8"/>
      ${marks.map(m => `<circle class="dot ${m.state || "later"}" cx="${m.dot[0]}" cy="${m.dot[1]}" r="${m.state === "next" ? 11 : 6}"/>
        <text class="label ${m.state}" x="${m.x}" y="${m.y}" text-anchor="${m.side}">${prayerName(m.name)}<tspan x="${m.x}" dy="${m.state === "next" ? 25 : 20}">${clock(m.at)}</tspan></text>`).join("")}`;
  }
  return { draw };
})();
