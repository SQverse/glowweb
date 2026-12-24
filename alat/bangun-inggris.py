"""Isi folder en/: halaman berbahasa Inggris, dibuat dari halaman Indonesia.

Jalankan lagi setiap kali index.html, glowsh.html, atau glowdesk.html berubah:
    python alat/bangun-inggris.py
Gagal kalau ada kalimat yang belum punya terjemahan di bawah ini, jadi dua bahasa tidak saling ketinggalan.
Teks yang digambar lewat skrip ada di situs.js dan desktop.js, lewat T("Indonesia", "Inggris").
"""
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
PAGES = ("index", "glowsh", "glowdesk")
INDONESIAN_APP = " Glowdesk itself is still in Indonesian."

WORDS = [
    # judul halaman
    ("Glowsh: terminal dan desktop Windows yang senada", "Glowsh: a Windows terminal and desktop that match"),
    ("Glowsh mempercantik terminal Windows, Glowdesk menaruh jam, cuaca, catatan, dan dock di desktop. Pilih satu tema, dua-duanya ikut.",
     "Glowsh dresses up the Windows terminal, Glowdesk puts a clock, weather, notes, and a dock on the desktop. Pick one theme and both follow."),
    ("Glowsh: terminal Windows yang ikut membantu", "Glowsh: a Windows terminal that helps out"),
    ("Tema, jadwal sholat, bantuan salah ketik, dan penjelasan error untuk PowerShell dan Command Prompt.",
     "Themes, typo help, plain explanations of errors, and prayer times for PowerShell and Command Prompt."),
    ("Glowdesk: widget dan dock untuk desktop Windows", "Glowdesk: widgets and a dock for the Windows desktop"),
    ("Jam, jadwal sholat, cuaca, musik, catatan, dan dock yang menyatu dengan wallpaper Windows.",
     "A clock, weather, music, notes, prayer times, and a dock that blend into your Windows wallpaper."),
    # kepala dan kaki
    ("Langsung ke isi", "Skip to content"),
    ('aria-label="Utama"', 'aria-label="Main"'),
    ('index.html#pasang">Pasang<', 'index.html#pasang">Install<'),
    ("Glowsh: alat kecil untuk Windows yang lebih enak dilihat.", "Glowsh: small tools for a better-looking Windows."),
    ("Kode Glowsh di GitHub", "Glowsh source on GitHub"),
    # beranda
    ("Dock, klik untuk menampilkan atau menyembunyikan", "Dock, click to show or hide"),
    ('"Widget jam"', '"Clock widget"'), ('"Widget cuaca"', '"Weather widget"'), ('"Widget musik"', '"Music widget"'), ('"Widget catatan"', '"Notes widget"'),
    ("Satu cahaya untuk terminal dan desktopmu", "One glow for your terminal and desktop"),
    ("Glowsh merapikan terminal Windows. Glowdesk menaruh jam, cuaca, catatan, dan dock di desktop. Pilih satu tema, dua-duanya ikut.",
     "Glowsh tidies up the Windows terminal. Glowdesk puts a clock, weather, notes, and a dock on the desktop. Pick one theme and both follow."),
    ("Pasang di laptopku", "Install on my laptop"), ("Pilih temanya dulu", "Pick a theme first"),
    ("Sepuluh tema, sepuluh suasana", "Ten themes, ten moods"),
    ("Klik satu, seluruh halaman ikut berubah.", "Click one and the whole page changes."),
    ("Gambar pemandangannya khusus situs ini. Di laptopmu, Glowdesk tetap memakai wallpapermu sendiri.",
     "The scenery is only for this site. On your laptop, Glowdesk keeps your own wallpaper."),
    ("Glowsh menyambutmu tiap buka terminal", "Glowsh greets you in every new terminal"),
    ("Jadwal sholat, kalender, fase bulan malam ini, kondisi laptop, dan folder terakhirmu. Untuk PowerShell dan Command Prompt.",
     "Your calendar, tonight's moon, how the laptop is doing, your last folders, and prayer times for your city. For PowerShell and Command Prompt."),
    ("Dibuat ulang untuk web. Kalendernya hari ini, sisanya contoh.", "Rebuilt for the web. The calendar is today's, the rest is sample data."),
    ("Lihat semua yang bisa Glowsh lakukan", "See everything Glowsh can do"),
    ("Glowdesk mengisi desktop yang kosong", "Glowdesk fills the empty desktop"),
    ("Ada sembilan gaya, masing-masing dengan letak, huruf, dan dock sendiri, dan semuanya bisa dipadukan dengan sepuluh warna. Widget di layar ini asli dengan data contoh, jadi klik saja.",
     "There are nine styles, each with its own layout, type, and dock, and every one works with all ten color themes. The widgets on this screen are the real ones with sample data, so click away. They speak Indonesian, because Glowdesk still does."),
    ("<legend>Gaya</legend>", "<legend>Style</legend>"), ("<legend>Warna</legend>", "<legend>Color</legend>"),
    ("Geser layarnya ke samping untuk melihat sisi lainnya.", "Swipe the screen sideways to see the rest."),
    ("Lihat widget, dock, dan Alt+Tab-nya", "See the widgets, the dock, and Alt+Tab"),
    ("Yang terjadi di laptopmu", "What happens on your laptop"),
    ("Izin admin", "Admin rights"), ("Tidak perlu", "Not needed"), ("Yang disimpan", "What is stored"),
    ("Nama perintah saja, tanpa argumennya. Bisa dimatikan.", "Command names only, never their arguments. You can turn it off."),
    ("Pilihan dan catatanmu, di laptop ini saja.", "Your choices and notes, on this laptop only."),
    ("Saat dipasang, mengunduh huruf dan alat pendukung dari sumber resminya.", "During setup, it downloads fonts and supporting tools from their official sources."),
    ("Cuaca dan pencarian kota lewat Open-Meteo.", "Weather and city search through Open-Meteo."),
    ('<th scope="row">Kalau tidak cocok</th>', '<th scope="row">If you change your mind</th>'),
    ("Ketik <code>glowsh uninstall</code>, tampilan lama kembali.", "Type <code>glowsh uninstall</code> and your old look comes back."),
    ("Uninstall dari Settings Windows, taskbar asli kembali.", "Uninstall it from Windows Settings and the original taskbar comes back."),
    ("Windows 10 (build 19041 ke atas) atau 11", "Windows 10 (build 19041 or later) or 11"),
    ("Dicoba di Windows 10 22H2. Windows 11 belum dicoba.", "Tested on Windows 10 22H2. Not tested on Windows 11 yet."),
    ("Glowlink sedang dibuat", "Glowlink is in the works"),
    ("Kirim file antara HP dan laptop lewat WiFi yang sama. Belum bisa diunduh, karena keamanannya masih dikerjakan.",
     "Send files between your phone and laptop over the same WiFi. There is no download yet, because its security is still being worked on."),
    ("Pasang salah satu, atau dua-duanya", "Install one, or both"),
    ("Buka PowerShell, tempel perintah ini, lalu tekan Enter. Kamu bisa memilih bahasa dan tema dulu sebelum ada yang diubah.",
     "Open PowerShell, paste this command, and press Enter. You choose a language and a theme before anything is changed."),
    ("Salin perintah pasang Glowsh", "Copy the Glowsh install command"), (">Salin</button>", ">Copy</button>"),
    ("Versi 0.9.0, 13 MB. Masih versi uji, jadi jangan simpan catatan penting di sini dulu.",
     "Version 0.9.0, 13 MB. It is a test version, so keep important notes somewhere else for now." + INDONESIAN_APP),
    ("Unduh Glowdesk", "Download Glowdesk"),
    ('Windows mungkin menampilkan "Windows protected your PC", karena Glowdesk belum punya sertifikat penerbit. Klik <strong>More info</strong>, lalu <strong>Run anyway</strong>.',
     'Windows may show "Windows protected your PC", because Glowdesk has no publisher certificate yet. Click <strong>More info</strong>, then <strong>Run anyway</strong>.'),
    # empat bantuan, kalimat terminalnya sama dengan keluaran Glowsh berbahasa Inggris
    ("<h3>Salah ketik</h3><p>Glowsh menebak perintah yang kamu maksud.</p>", "<h3>Typos</h3><p>Glowsh guesses the command you meant.</p>"),
    ("  Perintah 'gti' tidak dikenal.\n  Mungkin maksud kamu: <i>git</i>\n  Jalankan? [Y/n]", "  Unknown command 'gti'.\n  Did you mean: <i>git</i>\n  Run it? [Y/n]"),
    ("<h3>Perintah berbahaya</h3><p>Ada jeda sebelum sesuatu terhapus.</p>", "<h3>Dangerous commands</h3><p>A pause before anything is deleted.</p>"),
    ("Menghapus folder beserta SELURUH isinya. Tidak masuk Recycle Bin dan tidak bisa di-undo.\n  Tetap jalankan? [y/N]",
     "Deletes a folder and EVERYTHING in it. It skips the Recycle Bin and cannot be undone.\n  Run anyway? [y/N]"),
    ("<h3>Error yang membingungkan</h3><p>Dijelaskan penyebabnya, lalu cara membereskannya.</p>", "<h3>Confusing errors</h3><p>What caused it, then how to fix it.</p>"),
    ("Port sedang dipakai", "Port already in use"),
    ("Port 3000 sudah dipakai program lain, biasanya server yang masih jalan di tab lain.\n  Coba ini:\n    1. Cari pemakainya:",
     "Port 3000 is taken by another program, usually a server still running in another tab.\n  Try this:\n    1. Find it:"),
    ("2. Hentikan:", "2. Stop it:"),
    ("<h3>Perintah yang belum kamu kenal</h3><p>Arti perintah dan opsinya, dalam bahasa sehari-hari.</p>", "<h3>Commands you have not met</h3><p>What a command and its options mean, in everyday words.</p>"),
    ("Mengirim commit ke remote (misalnya GitHub).\n  Opsi yang dipakai:", "Uploads your commits to the remote (e.g. GitHub).\n  Options used:"),
    ("set upstream: ingat remote/branch untuk push berikutnya", "set upstream: remember the remote/branch for next time"),
    # halaman Glowsh
    ("Terminal Windows yang enak dilihat, dan ikut membantu saat kamu salah ketik, ragu, atau ketemu error.",
     "A Windows terminal that looks good, and helps when you mistype, hesitate, or hit an error."),
    ("Salin perintah untuk PowerShell", "Copy the PowerShell command"),
    ('Untuk PowerShell. Dari Command Prompt, <a href="#cmd">pakai perintah ini</a>.', 'For PowerShell. From Command Prompt, <a href="#cmd">use this command</a>.'),
    ("Yang menyambutmu di terminal baru", "What greets you in a new terminal"),
    ("<dt>Jadwal sholat</dt><dd>Sesuai kotamu dengan metode Kemenag, dihitung tanpa internet.</dd>",
     "<dt>Prayer times</dt><dd>For your city, using the method of Indonesia's Ministry of Religious Affairs, calculated offline. One command turns them off.</dd>"),
    ("<dt>Kalender</dt><dd>Tanggal Masehi dan Hijriah, libur nasional, dan fase bulan malam ini.</dd>",
     "<dt>Calendar</dt><dd>Gregorian and Hijri dates, Indonesian public holidays, and tonight's moon phase.</dd>"),
    ("<dt>Kondisi laptop</dt><dd>RAM, disk, lama menyala, dan jumlah perintah hari ini.</dd>", "<dt>Your laptop</dt><dd>RAM, disk, uptime, and how many commands you ran today.</dd>"),
    ("<dt>Folder terakhir</dt><dd>Lengkap dengan branch git-nya. Kembali ke sana dengan", "<dt>Recent folders</dt><dd>With their git branch. Jump back with"),
    ("<dt>Quote harian</dt><dd>Lucu, hidup, agama, atau pengembangan diri.</dd>", "<dt>A daily quote</dt><dd>Fun, life, faith, or growth.</dd>"),
    ("<dt>Mau lebih singkat?</dt><dd><code>glowsh greet ringkas</code> cukup tiga baris. Tiap bagian juga bisa dimatikan sendiri.</dd>",
     "<dt>Prefer it short?</dt><dd><code>glowsh greet compact</code> takes three lines. Each part can be turned off too.</dd>"),
    ("Dibantu, tanpa pindah ke browser", "Help, without leaving for the browser"),
    ("Rekap setahun di terminal", "Your year in the terminal"),
    ("Perintah favorit, jam paling produktif, dan salah ketik yang terselamatkan. Bisa disimpan sebagai gambar untuk story.",
     "Favorite commands, your most productive hour, and the typos that were rescued. You can save it as an image to share."),
    ("Glowsh hanya mencatat nama perintah, misalnya <code>git push</code>, tidak pernah argumennya. Datanya tetap di laptopmu, dan pencatatannya berhenti dengan",
     "Glowsh only records command names, such as <code>git push</code>, never their arguments. The data stays on your laptop, and recording stops with"),
    ("glowsh wrapped (angka contoh)", "glowsh wrapped (sample numbers)"),
    ('1.284</span>perintah kamu jalankan tahun ini', '1,284</span>commands you ran this year'),
    ("Jam paling produktif: 21:00<br>Salah ketik diselamatkan Glowsh: 37x<br>Kamu adalah: <b>Anak Malam</b>",
     "Most productive hour: 21:00<br>Typos rescued by Glowsh: 37x<br>You are: <b>Night Coder</b>"),
    ("Sepuluh tema, atau dari wallpapermu", "Ten themes, or one from your wallpaper"),
    ("Ketik <code>glowsh wallpaper</code> dan temanya dibuat dari wallpaper sekarang. <code>glowsh auto on</code> mengganti pagi, senja, dan neon mengikuti jam.",
     "Type <code>glowsh wallpaper</code> and a theme is made from your current wallpaper. <code>glowsh auto on</code> moves through Pagi (morning), Senja (dusk), and Neon by the clock."),
    ("Dari Command Prompt</h2>", "From Command Prompt</h2>"), ("Salin perintah untuk Command Prompt", "Copy the Command Prompt command"),
    ('font-size:36px">Kalau tidak cocok</h2>', 'font-size:36px">If it is not for you</h2>'), ("Salin perintah uninstall", "Copy the uninstall command"),
    ("Glowsh membuat cadangan sebelum mengubah apa pun, jadi tampilan lamamu kembali. Kodenya bisa dibaca di", "Glowsh makes a backup before it changes anything, so your old look comes back. Read the code on"),
    # halaman Glowdesk
    ("Widget dan dock yang menyatu dengan wallpapermu, jadi desktop ikut berguna sebelum ada aplikasi yang dibuka.",
     "Widgets and a dock that blend into your wallpaper, so the desktop is useful before you open a single app."),
    ("Cara memasang", "How to install"),
    ("Versi uji 0.9.0, 13 MB. Dicoba di Windows 10 22H2.", "Test version 0.9.0, 13 MB. Tested on Windows 10 22H2." + INDONESIAN_APP),
    ("Jendela Pengaturan Glowdesk: miniatur desktop di kiri, sakelar tiap widget di kanan", "The Glowdesk settings window, in Indonesian: a miniature desktop on the left, a switch for each widget on the right"),
    ("Nyalakan, matikan, dan geser semua widget dari satu miniatur desktop.", "Turn every widget on or off, and move it, from one miniature desktop."),
    ("Sembilan gaya untuk desktop yang sama", "Nine styles for the same desktop"),
    ("Letak, huruf, dan bentuknya ikut berganti, begitu juga sisi dock-nya. Widget di layar ini asli dengan data contoh, jadi klik saja.",
     "The layout, type, and shapes all change, and so does the side the dock sits on. The widgets on this screen are the real ones with sample data, so click away. They speak Indonesian, because Glowdesk still does."),
    ("Tujuh widget, pilih yang perlu", "Seven widgets, keep the ones you need"),
    ("<h3>Jam</h3><p>Tanggal Masehi dan Hijriah, dan sholat yang berikutnya.</p>", "<h3>Clock</h3><p>Gregorian and Hijri dates, and the next prayer.</p>"),
    ("<h3>Cuaca</h3><p>Klik untuk melihat gambar cuaca lainnya.</p>", "<h3>Weather</h3><p>Click to see the other skies.</p>"),
    ("<h3>Foto</h3><p>Acak dari satu folder pilihanmu. Klik untuk ganti.</p>", "<h3>Photo</h3><p>Shuffled from one folder you choose. Click to change it.</p>"),
    ("<h3>Cari</h3><p>Aplikasi, file, atau Google dari satu kotak. Coba ketik.</p>", "<h3>Search</h3><p>Apps, files, or Google from one box. Try typing.</p>"),
    ("<h3>Musik</h3><p>Ikut lagu yang sedang diputar, lengkap dengan tombolnya.</p>", "<h3>Music</h3><p>Follows whatever is playing, with working controls.</p>"),
    ("<h3>Catatan</h3><p>Tugas dan catatan bebas, disimpan di laptop ini saja.</p>", "<h3>Notes</h3><p>Tasks and free notes, stored on this laptop only.</p>"),
    ("<h3>Quotes</h3><p>Satu kutipan setiap hari, sama dengan yang di Glowsh.</p>", "<h3>Quotes</h3><p>One a day, the same as in Glowsh.</p>"),
    ("Dock yang tahu kapan menyingkir", "A dock that knows when to step aside"),
    ("Lengkap dengan pin, notifikasi, kalender, WiFi, Bluetooth, volume, dan baterai. Saat ada aplikasi terbuka, dock bersembunyi sampai kursor menyentuh tepi layar.",
     "It has pins, notifications, a calendar, WiFi, Bluetooth, volume, and battery. While an app is open, the dock hides until the cursor touches the edge of the screen."),
    ("data-open-app>Buka aplikasi<", "data-open-app>Open an app<"), ("<b>Aplikasi terbuka</b>", "<b>An open app</b>"),
    ("Alt+Tab bergeser seperti di HP", "Alt+Tab that slides like a phone"),
    ("Jendela tampil sebagai kartu, isinya tetap bergerak. Fitur ini dan dock mati di awal, jadi kamu yang menyalakannya.",
     "Windows appear as cards, and what is in them keeps moving. This and the dock are off at first, so you decide when to turn them on."),
    ('data-name="Foto"', 'data-name="Photo"'), ('data-name="Kode"', 'data-name="Code"'), ('data-name="Galeri"', 'data-name="Gallery"'), ('data-name="Peta"', 'data-name="Map"'),
    ('<i>const</i> tema = <b>"senja"</b>;\n\n<i>function</i> pasang(tema) {\n  desktop.warna = tema;\n  terminal.warna = tema;\n}',
     '<i>const</i> theme = <b>"senja"</b>;\n\n<i>function</i> apply(theme) {\n  desktop.colors = theme;\n  terminal.colors = theme;\n}'),
    ("Jendela sebelumnya", "Previous window"), ("Jendela berikutnya", "Next window"),
    ("Warnanya sama dengan Glowsh", "The same colors as Glowsh"),
    ("Kalau Glowsh juga terpasang, warna, kota, dan quotes di Glowdesk mengikutinya. Tanpa Glowsh pun bisa, semuanya diatur dari Pengaturan.",
     "If Glowsh is installed too, Glowdesk follows its colors, city, and quotes. It also works without Glowsh, with everything set from its own settings."),
    ('font-size:44px">Memasang<', 'font-size:44px">Installing<'), ('font-size:44px">Melepas<', 'font-size:44px">Removing<'),
    ("Unduh lalu buka file Setup-nya.", "Download the Setup file and open it."),
    ("Klik <strong>Pasang</strong>, lalu pilih gaya, widget, dan warna di layar perkenalan.",
     "The installer is in Indonesian: click <strong>Pasang</strong> (install), then choose a style, widgets, and colors on the welcome screen."),
    ("Buka Settings Windows, bagian Apps, pilih Glowdesk, lalu Uninstall. Taskbar asli kembali. Catatan dan pilihanmu tetap ada di folder <code>%LOCALAPPDATA%\\Glowdesk</code>, hapus sendiri kalau tidak perlu.",
     "Open Windows Settings, go to Apps, choose Glowdesk, then Uninstall. The original taskbar comes back. Your notes and choices stay in <code>%LOCALAPPDATA%\\Glowdesk</code>, so delete that folder yourself if you do not need them."),
]
# Teks yang memang sama di dua bahasa
SAME = {"Glowsh", "Glowdesk", "Terminal", "Desktop", "PowerShell", "Internet", "Windows", "GitHub", "More info", "Run anyway", "Quotes", "git", "npm", "cd", "code", "main", "[!]", "git push",
        "On branch", "nothing to commit, working tree clean", "412x", "256x", "193x", "115x",
        '"senja"', "const", "function", "Pasang"}  # Pasang: tombol di installer-nya


def texts(html):
    html = re.sub(r"<(script|svg)\b.*?</\1>", "", html, flags=re.S)
    found = re.findall(r'(?:aria-label|alt|data-name|content)="([^"]+)"', html) + re.sub(r"<[^>]+>", "\n", html).split("\n")
    return {text.strip() for text in found if re.search("[A-Za-z]{2}", text)}


def translate(name):
    source = (SITE / f"{name}.html").read_text("utf8")
    page = source
    # yang panjang dulu, supaya potongan pendek tidak merusak kalimat yang memuatnya
    for old, new in sorted(WORDS, key=lambda pair: -len(pair[0])):
        if old in page:
            used.add(old)
            page = page.replace(old, new)
    # tautan bahasa dan alamat berkas
    page = page.replace('<html lang="id">', '<html lang="en">')
    page = re.sub(r'<a class="lang".*?</a>', f'<a class="lang" href="../{name}.html" lang="id" hreflang="id" aria-label="Indonesia"><span class="long">Indonesia</span><span class="short">ID</span></a>', page)
    command = re.compile(r"^(❯ )?(gti|rm|npm|glowsh|irm|powershell|git) |^Error: |width=|%LOCALAPPDATA%")
    left = sorted(text for text in texts(source) & texts(page) if text not in SAME and not command.search(text))
    address = "" if name == "index" else f"{name}.html"
    page = page.replace(f'rel="canonical" href="https://glowwwshy.com/{address}"', f'rel="canonical" href="https://glowwwshy.com/en/{address}"')
    page = re.sub(r'((?:href|src)=")(?!https?:|#|\.\./|(?:index|glowsh|glowdesk)\.html)', r"\1../", page)
    page = re.sub(r"(gambar/pengaturan-\d+\.webp \d+w)", r"../\1", page)
    return page, left


used, failed = set(), False
pages = {}
for name in PAGES:
    pages[name], left = translate(name)
    for text in left:
        failed = True
        print(f"Belum diterjemahkan di {name}.html: {text}")
for old, _ in WORDS:
    if old not in used:
        failed = True
        print("Tidak dipakai lagi:", old[:90])
if failed:
    sys.exit(1)
(SITE / "en").mkdir(exist_ok=True)
for name, page in pages.items():
    (SITE / "en" / f"{name}.html").write_text(page, "utf8", newline="\n")
print(len(pages), "halaman Inggris")
