// Bahasa tampilan, dikirim Python bersama gaya dan warnanya (lihat dress di gaya.js).
// Di skrip: T("Indonesia", "Inggris"). Di HTML: data-en untuk tulisannya, data-en-title dan sejenisnya untuk atribut.
let language = "id";
const T = (indonesian, english) => (language === "en" ? english : indonesian);
const dates = options => new Intl.DateTimeFormat(T("id-ID", "en-US"), options);

const PRAYERS = { Subuh: "Fajr", Terbit: "Sunrise", Dzuhur: "Dhuhr", Ashar: "Asr", Isya: "Isha" };
const prayerName = name => T(name, PRAYERS[name] ?? name);

const HIJRI_MONTHS = [["Muharram"], ["Safar"], ["Rabiul Awal", "Rabi al-Awwal"], ["Rabiul Akhir", "Rabi al-Thani"],
  ["Jumadil Awal", "Jumada al-Ula"], ["Jumadil Akhir", "Jumada al-Akhirah"], ["Rajab"], ["Sya'ban", "Shaban"], ["Ramadan"],
  ["Syawal", "Shawwal"], ["Dzulqa'dah", "Dhu al-Qadah"], ["Dzulhijjah", "Dhu al-Hijjah"]];
const hijriMonth = number => { const [indonesian, english = indonesian] = HIJRI_MONTHS[number - 1]; return T(indonesian, english); };
const hijriYear = year => `${year}\u00a0${T("H", "AH")}`;  // tahunnya tidak terpisah baris

// Mengembalikan true kalau bahasanya berganti
function speak(next = "id") {
  if (next === language) return false;
  language = next;
  document.documentElement.lang = next;
  const swap = (element, key, now, write) => {
    const kept = `id${key.slice(2)}`;  // aslinya disimpan untuk kembali ke bahasa Indonesia
    element.dataset[kept] ??= now;
    write(T(element.dataset[kept], element.dataset[key]));
  };
  for (const element of document.querySelectorAll("[data-en]")) {
    const text = [...element.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
    swap(element, "en", text.data.trim(), words => { text.data = text.data.replace(text.data.trim(), () => words); });
  }
  for (const name of ["title", "placeholder", "aria-label"]) {
    const key = `en${name.split("-").map(part => part[0].toUpperCase() + part.slice(1)).join("")}`;
    for (const element of document.querySelectorAll(`[data-en-${name}]`)) swap(element, key, element.getAttribute(name), words => element.setAttribute(name, words));
  }
  return true;
}
