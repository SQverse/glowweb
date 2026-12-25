"""Isi folder coba/: widget Glowdesk asli untuk dicoba di situs.

Jalankan lagi setiap kali widget atau gaya di Glowdesk berubah:
    python alat/bangun-coba.py
Yang ditulis tangan hanya coba/coba.js (pengganti Python-nya Glowdesk); sisanya salinan.
"""
import base64
import json
import shutil
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
APP = Path(sys.argv[1]) if len(sys.argv) > 1 else SITE.parent / "glowdesk"
OUT = SITE / "coba"
WIDGETS = ("jam", "sholat", "cuaca", "quotes", "foto", "cari", "musik", "catatan", "dock")
SHARED = ("dasar.css", "dasar.js", "bahasa.js", "gaya.js", "langit.js", "sholat.js")
ICONS = ("folder", "googlechrome", "code", "terminal", "whatsapp", "spotify", "discord")
WIDTH, HEIGHT = 1536, 864  # layar 1920 x 1080 di skala 125%

sys.path.insert(0, str(APP))
sys.dont_write_bytecode = True
import styles  # noqa: E402

for folder in ("widgets", "ikon"):
    shutil.rmtree(OUT / folder, ignore_errors=True)
for name in WIDGETS:
    shutil.copytree(APP / "widgets" / name, OUT / "widgets" / name, ignore=shutil.ignore_patterns("font"))
    page = OUT / "widgets" / name / "index.html"
    text = page.read_text("utf8")
    first = '<script src="../bersama/bahasa.js"></script>'
    assert text.count(first) == 1, name
    page.write_text(text.replace(first, '<script src="../../coba.js"></script>\n' + first), "utf8")
(OUT / "widgets/bersama").mkdir()
for name in SHARED:
    shutil.copy(APP / "widgets/bersama" / name, OUT / "widgets/bersama")
shutil.copytree(APP / "widgets/gaya", OUT / "widgets/gaya", ignore=shutil.ignore_patterns("panel.css"))
# Ditanam sebagai data, karena mask-image dari file lain diblokir kalau situsnya dibuka langsung dari folder
icons = {name: "data:image/png;base64," + base64.b64encode((APP / "ikon/png" / f"{name}.png").read_bytes()).decode() for name in ICONS}
(OUT / "ikon/png").mkdir(parents=True)
shutil.copy(APP / "ikon/png/spotify.png", OUT / "ikon/png")  # dipakai widget musik

# Huruf quotes di Cahaya sudah ada di situs dalam bentuk yang jauh lebih kecil
quotes = OUT / "widgets/quotes/style.css"
text = quotes.read_text("utf8")
assert "font/CormorantGaramond-Italic.ttf" in text
quotes.write_text(text.replace("font/CormorantGaramond-Italic.ttf", "../../../huruf/cormorant-garamond-latin-500-italic.woff2")
                  .replace("lisensi di font/OFL.txt", "lisensi di huruf/LISENSI-cormorant.txt"), "utf8")

found = []
for key, spec in styles.STYLES.items():
    edge, thick = spec["dock"]
    dock = {"left": (0, 0, thick, HEIGHT), "right": (WIDTH - thick, 0, thick, HEIGHT),
            "top": (0, 0, WIDTH, thick), "bottom": (0, HEIGHT - thick, WIDTH, thick)}[edge]
    area = (thick if edge == "left" else 0, thick if edge == "top" else 0,
            WIDTH - (thick if edge == "right" else 0), HEIGHT - (thick if edge == "bottom" else 0))
    boxes = styles.layout(key, area, 1, sorted(styles.widgets(key)))
    if key == "cahaya":  # di aplikasinya, widget yang tidak muat dicarikan tempat lain
        boxes["quotes"] = (560, 640, 600, 144)
        boxes["foto"] = (1235, 291, 282, 198)
    found.append({"id": key, "title": spec["title"], "kind": spec["kind"], "about": spec["about"], "aboutEn": spec["about_en"], "edge": edge, "boxes": {**boxes, "dock": dock}})
(OUT / "gaya.js").write_text("// Dibuat oleh alat/bangun-coba.py dari styles.py Glowdesk\nconst STYLES = " + json.dumps(found, ensure_ascii=False) + ";\nconst ICONS = " + json.dumps(icons) + ";\n", "utf8")
print(len(found), "gaya,", sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file()) // 1024, "KB")
