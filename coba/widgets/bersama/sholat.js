// Jadwal sholat yang akan datang. Dipakai widget jam (Cahaya, Arloji) dan widget sholat (gaya lain).
const JUST_STARTED = 10 * MINUTE;
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

function nextPrayer(prayers, now) {
  const started = prayers.find(t => t.at <= now && now - t.at < JUST_STARTED);
  if (started) return { ...started, note: T("sudah masuk waktunya", "has begun"), short: T("Sekarang", "Now") };
  const next = prayers.find(t => t.at > now);
  if (!next) return null;
  const minutes = Math.ceil((next.at - now) / MINUTE);
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  const left = [hours && `${hours}${T(" jam", "h")}`, rest && `${rest}${T(" menit", "m")}`].filter(Boolean).join(" ");
  return { ...next, note: T(`${left} lagi`, `in ${left}`), short: left };
}

// { next, listed }: listed berisi jadwal di hari sholat berikutnya, jadi setelah Isya pindah ke besok
function prayersOf(times, now) {
  const prayers = times.filter(t => t.name !== "Terbit");
  const next = nextPrayer(prayers, now);
  if (!next) return null;
  const before = prayers.filter(t => t.at <= now && t.at !== next.at).at(-1);
  return {
    next, progress: before ? Math.min(1, (now - before.at) / (next.at - before.at)) : 0,
    listed: prayers.filter(t => sameDay(t.at, next.at))
      .map(t => ({ ...t, state: t.at === next.at ? "next" : t.at < now ? "past" : "" })),
  };
}
