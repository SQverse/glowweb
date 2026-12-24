// Jalur matahari di gaya Peta: digambar seperti profil ketinggian, puncaknya di waktu Dzuhur.
// Di bawah garis cakrawala berarti matahari sudah terbenam.
const course = (() => {
  const WIDTH = 760, HORIZON = 82, HEIGHT = 54;
  const svg = document.getElementById("course");
  const minutes = at => { const d = new Date(at); return d.getHours() * 60 + d.getMinutes(); };

  function draw(now, prayers) {
    const noon = minutes(prayers.find(({ name }) => name === "Dzuhur")?.at ?? new Date(now).setHours(12, 0));
    const x = minute => minute / 1440 * WIDTH, y = minute => HORIZON - HEIGHT * Math.cos((minute - noon) / 1440 * 2 * Math.PI);
    const path = (from, to) => Array.from({ length: 73 }, (_, i) => from + (to - from) * i / 72).map((m, i) => `${i ? "L" : "M"}${x(m).toFixed(1)} ${y(m).toFixed(1)}`).join("");
    const here = Math.min(1425, Math.max(15, minutes(now)));  // penandanya tidak terpotong di tepi
    svg.innerHTML = `<path class="land" d="${path(0, 1440)}L${WIDTH} 160L0 160Z"/><path class="horizon" d="M0 ${HORIZON}H${WIDTH}"/>
      <path class="ahead" d="${path(0, 1440)}"/><path class="walked" d="${path(0, here)}"/>
      ${prayers.map(({ name, at, state }) => {
        const m = minutes(at), left = m < noon - 60, top = Math.abs(m - noon) <= 60;
        return `<circle class="stop ${state}" cx="${x(m)}" cy="${y(m)}" r="${state === "next" ? 8 : 5.5}"/>
          <text class="${state}" x="${x(m) + (top ? 0 : left ? -14 : 14)}" y="${y(m) + (top ? -13 : 4)}" text-anchor="${top ? "middle" : left ? "end" : "start"}">${prayerName(name)} <tspan>${clock(at)}</tspan></text>`;
      }).join("")}
      <path class="here" d="M${x(here)} ${y(here) + 3}l-8 13v9h16v-9z"/>`;
  }
  return { draw };
})();
