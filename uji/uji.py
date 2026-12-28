"""Menguji installer Glowdesk di mesin Windows 11 kosong (GitHub Actions). JANGAN dijalankan di laptop sendiri:
skrip ini memasang, menghapus, mengirim ketikan, dan mengganti pengaturan Glowdesk.

python uji.py <Setup.exe> <folder hasil>
"""
import ctypes
import json
import os
import shutil
import subprocess
import sys
import time
import traceback
import urllib.request
from ctypes import wintypes as w
from pathlib import Path

if os.environ.get("GITHUB_ACTIONS") != "true":
    sys.exit("Hanya untuk mesin uji GitHub Actions.")

import websocket  # noqa: E402
from PIL import ImageGrab  # noqa: E402

SETUP, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
DATA = Path(os.environ["LOCALAPPDATA"]) / "Glowdesk"
EXE = Path(os.environ["LOCALAPPDATA"]) / "Programs/Glowdesk/Glowdesk.exe"
TEMP = Path(os.environ["TEMP"])
BUILD = sys.getwindowsversion().build
NEW_TASKBAR = BUILD >= 22621  # sama dengan winver.py
u, dwm, shell = ctypes.WinDLL("user32"), ctypes.WinDLL("dwmapi"), ctypes.WinDLL("shell32")
u.SetProcessDPIAware()
for name in ("GetForegroundWindow", "FindWindowW", "GetTopWindow", "GetWindow", "WindowFromPoint", "GetAncestor"):
    getattr(u, name).restype = w.HWND
u.GetWindow.argtypes = u.GetAncestor.argtypes = [w.HWND, w.UINT]
u.FindWindowExW.argtypes, u.FindWindowExW.restype = [w.HWND, w.HWND, w.LPCWSTR, w.LPCWSTR], w.HWND
u.WindowFromPoint.argtypes = [w.POINT]
u.GetWindowLongPtrW.argtypes, u.GetWindowLongPtrW.restype = [w.HWND, ctypes.c_int], ctypes.c_ssize_t
for name in ("IsWindowVisible", "IsIconic", "SetForegroundWindow", "GetTopWindow"):
    getattr(u, name).argtypes = [w.HWND]
u.GetWindowRect.argtypes = [w.HWND, ctypes.POINTER(w.RECT)]
u.GetClassNameW.argtypes = u.GetWindowTextW.argtypes = [w.HWND, w.LPWSTR, ctypes.c_int]
u.GetWindowThreadProcessId.argtypes = [w.HWND, ctypes.POINTER(w.DWORD)]
u.PostMessageW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
dwm.DwmGetWindowAttribute.argtypes = [w.HWND, w.DWORD, ctypes.c_void_p, w.DWORD]

results, notes = [], []


class Mode(ctypes.Structure):  # DEVMODEW, bagian layar saja
    _fields_ = [("name", ctypes.c_wchar * 32), ("version", w.WORD * 2), ("size", w.WORD), ("extra", w.WORD), ("fields", w.DWORD),
                ("skip", ctypes.c_byte * 16), ("skip2", w.SHORT * 5), ("form", ctypes.c_wchar * 32), ("log", w.WORD), ("bits", w.DWORD),
                ("width", w.DWORD), ("height", w.DWORD), ("rest", w.DWORD * 10)]


def bigger_screen():
    mode = Mode(size=ctypes.sizeof(Mode), fields=0x80000 | 0x100000, width=1920, height=1080)
    note(f"ganti resolusi: {u.ChangeDisplaySettingsW(ctypes.byref(mode), 0)}")
    time.sleep(3)


def check(name, passed, detail=""):
    results.append(bool(passed))
    line = f"{'LULUS' if passed else 'GAGAL'}  {name}" + (f"  [{detail}]" if detail != "" else "")
    notes.append(line)
    print(line, flush=True)


def note(text):
    notes.append(f"       {text}")
    print(text, flush=True)


def shot(name):
    try:
        ImageGrab.grab().convert("RGB").save(OUT / f"{name}.jpg", quality=82)
    except Exception as error:
        note(f"foto {name} gagal: {error}")


def text(call, hwnd):
    buf = ctypes.create_unicode_buffer(200)
    call(hwnd, buf, 200)
    return buf.value


def windows():
    """Jendela tingkat atas yang tampil, dari yang paling depan."""
    found, hwnd = [], u.GetTopWindow(None)
    while hwnd:
        if u.IsWindowVisible(hwnd):
            r, cloaked, pid = w.RECT(), ctypes.c_int(), w.DWORD()
            u.GetWindowRect(hwnd, ctypes.byref(r))
            dwm.DwmGetWindowAttribute(hwnd, 14, ctypes.byref(cloaked), 4)
            u.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            found.append({"hwnd": hwnd, "class": text(u.GetClassNameW, hwnd), "title": text(u.GetWindowTextW, hwnd),
                          "rect": (r.left, r.top, r.right, r.bottom), "cloaked": cloaked.value, "pid": pid.value,
                          "ex": hex(u.GetWindowLongPtrW(hwnd, -20) & 0xFFFFFFFF), "iconic": bool(u.IsIconic(hwnd))})
        hwnd = u.GetWindow(hwnd, 2)
    return found


def dump(name):
    (OUT / f"jendela-{name}.txt").write_text("\n".join(
        f"{x['class']} | {x['title'][:50]} | {x['rect']} | cloaked={x['cloaked']} ex={x['ex']} iconic={x['iconic']}"
        for x in windows()), "utf8")


def ours(title):
    return next((x for x in windows() if x["title"] == title and not x["cloaked"]), None)


def front():
    return text(u.GetClassNameW, u.GetForegroundWindow())


def taskbar_shown():
    return bool(u.IsWindowVisible(u.FindWindowW("Shell_TrayWnd", None)))


class BarData(ctypes.Structure):
    _fields_ = [("size", w.DWORD), ("hwnd", w.HWND), ("message", w.UINT), ("edge", w.UINT), ("rect", w.RECT), ("state", w.LPARAM)]


shell.SHAppBarMessage.argtypes, shell.SHAppBarMessage.restype = [w.DWORD, ctypes.POINTER(BarData)], ctypes.c_size_t


def autohide():
    return bool(shell.SHAppBarMessage(4, ctypes.byref(BarData(size=ctypes.sizeof(BarData)))) & 1)


def until(test, seconds=15):
    end = time.time() + seconds
    while time.time() < end:
        if test():
            return True
        time.sleep(0.2)
    return False


def keys(*codes, hold=0.05):
    for code in codes:
        u.keybd_event(code, 0, 0, 0)
    time.sleep(hold)
    for code in reversed(codes):
        u.keybd_event(code, 0, 2, 0)


def click(x, y, right=False):
    u.SetCursorPos(x, y)
    time.sleep(0.2)
    for flag in ((8, 16) if right else (2, 4)):
        u.mouse_event(flag, 0, 0, 0, 0)
        time.sleep(0.05)


def page(part, code):
    """Jalankan JavaScript di halaman Glowdesk yang alamatnya memuat part."""
    # Nomornya dipilih WebView2 dan ditulis di folder datanya; nomor tetap ditolak di sebagian mesin
    ports = sorted(TEMP.rglob("DevToolsActivePort"), key=lambda p: p.stat().st_mtime)
    if not ports:
        raise RuntimeError("DevToolsActivePort tidak ada")
    listing = json.load(urllib.request.urlopen(f"http://127.0.0.1:{ports[-1].read_text().split()[0]}/json", timeout=10))
    target = next(t for t in listing if f"widgets/{part}/" in t["url"])
    link = websocket.create_connection(target["webSocketDebuggerUrl"], timeout=20, suppress_origin=True)
    try:
        link.send(json.dumps({"id": 1, "method": "Runtime.evaluate",
                              "params": {"expression": code, "awaitPromise": True, "returnByValue": True}}))
        while True:
            reply = json.loads(link.recv())
            if reply.get("id") == 1:
                return reply["result"].get("result", {}).get("value")
    finally:
        link.close()


def start(state=None):
    if state is not None:
        DATA.mkdir(parents=True, exist_ok=True)
        (DATA / "state.json").write_text(json.dumps(state), "utf8")
    # Nomor port diikuti argumen yang sama dengan pemakaian biasa
    env = {**os.environ, "GLOWDESK_PERIKSA": "0 --remote-allow-origins=* --disable-gpu --process-per-site --renderer-process-limit=1",
           "GLOWDESK_KOLEKSI": "http://127.0.0.1:8123/"}
    subprocess.Popen([str(EXE)], env=env)


def stop():
    subprocess.run([str(EXE), "--berhenti"], timeout=60)
    return until(lambda: b"Glowdesk.exe" not in subprocess.run(["tasklist"], capture_output=True).stdout, 20)


CITY = {"name": "Bandung", "lat": -6.9, "lon": 107.6}
FULL = {"style": "cahaya", "hidden": [], "dock": True, "desktop_menu": True, "switcher": True, "transparent_taskbar": True,
        "theme": "senja", "lang": "en", "location": CITY, "welcome": False}


def alive():
    return b"Glowdesk.exe" in subprocess.run(["tasklist"], capture_output=True).stdout


def part(call):
    if call not in (install, first_run, wallpapers, dock) and not alive():
        check(f"Glowdesk masih hidup sebelum {call.__name__}", False)
        keep_logs(call.__name__)
        start()
        until(lambda: ours("Glowdesk dock"), 40)
        time.sleep(3)
    try:
        call()
    except Exception as error:
        check(call.__name__, False, f"{type(error).__name__}: {error}")
        (OUT / f"galat-{call.__name__}.txt").write_text(traceback.format_exc(), "utf8")
        shot(f"galat-{call.__name__}")


def keep_logs(when):
    for name in ("glowdesk.log", "berhenti-mendadak.log"):
        if (DATA / name).exists():
            (OUT / f"{when}-{name}").write_bytes((DATA / name).read_bytes())


def clear_screen():
    """Mesin baru menutupi layar dengan pertanyaan privasi dan jendela sistem."""
    for name in ("WWAHost.exe", "UserOOBEBroker.exe", "SystemPropertiesAdvanced.exe", "SystemPropertiesComputerName.exe",
                 "SystemPropertiesPerformance.exe", "wsl.exe", "StartMenuExperienceHost.exe"):
        subprocess.run(["taskkill", "/f", "/im", name], capture_output=True)
    for x in windows():
        if x["class"] in ("#32770", "Shell_OOBEProxy"):
            u.PostMessageW(x["hwnd"], 0x10, 0, 0)
        elif x["class"] in ("ConsoleWindowClass", "CASCADIA_HOSTING_WINDOW_CLASS"):
            u.ShowWindow(x["hwnd"], 6)
    time.sleep(2)


def minimise():
    """Semua jendela aplikasi diperkecil, supaya dock dan widget kelihatan."""
    for x in windows():
        if not x["title"].startswith("Glowdesk") and not x["cloaked"] and not x["iconic"] and int(x["ex"], 16) & 0x100:
            u.ShowWindow(x["hwnd"], 6)
    time.sleep(0.8)


def wallpapers():
    """Di mana Windows memotong wallpaper Fill. Tiap pixel gambarnya menyimpan letaknya sendiri."""
    import winreg
    import numpy as np
    from PIL import Image
    screen_w, screen_h = u.GetSystemMetrics(0), u.GetSystemMetrics(1)
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Desktop", 0, winreg.KEY_ALL_ACCESS) as key:
        original = winreg.QueryValueEx(key, "WallPaper")[0]
        winreg.SetValueEx(key, "WallpaperStyle", 0, winreg.REG_SZ, "10")
    for name, (width, height) in {"16:10": (1920, 1200), "4:3": (1920, 1440), "tegak": (1920, 2400), "lebar": (2880, 1080)}.items():
        x, y = np.meshgrid(np.arange(width), np.arange(height))
        Image.fromarray(np.dstack([x * 255 / width, y * 255 / height, np.full_like(x, 128)]).astype("uint8")).save(TEMP / f"w{width}-{height}.bmp")
        u.SystemParametersInfoW(0x14, 0, str(TEMP / f"w{width}-{height}.bmp"), 3)
        time.sleep(3)
        seen = np.asarray(ImageGrab.grab().convert("RGB"), float)[300:700, screen_w // 2 - 200:screen_w // 2 + 200]
        left = np.median(seen[..., 0]) * width / 255 - screen_w / 2
        top = np.median(seen[..., 1]) * height / 255 - 500
        note(f"wallpaper {name}: terpotong kiri {left:.0f} dari {width - screen_w}, atas {top:.0f} dari {height - screen_h}")
    u.SystemParametersInfoW(0x14, 0, original, 3)
    time.sleep(3)


def install():
    done = subprocess.run([str(SETUP), "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", "/LANG=en", f"/LOG={OUT / 'pasang.log'}"], timeout=180)
    check("installer selesai tanpa galat", done.returncode == 0 and EXE.exists(), done.returncode)


def icons_shown():
    for x in windows():
        if x["class"] in ("Progman", "WorkerW"):
            view = u.FindWindowExW(x["hwnd"], None, "SHELLDLL_DefView", None)
            if view:
                return bool(u.IsWindowVisible(u.FindWindowExW(view, None, "SysListView32", None)))


def first_run():
    """Pemakai baru: hanya widget dan jendela perkenalan, taskbar tidak disentuh."""
    clear_screen()
    before = autohide()
    start()
    check("jendela perkenalan terbuka", until(lambda: ours("Glowdesk settings"), 60))
    time.sleep(4)
    shot("01-pertama")
    dump("pertama")
    check("taskbar tetap ada untuk pemakai baru", taskbar_shown() and autohide() == before)
    clock = ours("Glowdesk jam")
    check("widget jam tampil", clock, clock and clock["rect"])
    if clock:
        color = w.DWORD()
        corner = dwm.DwmGetWindowAttribute(clock["hwnd"], 33, ctypes.byref(color), 4)
        note(f"DWM sudut: hasil={corner & 0xFFFFFFFF:#x} nilai={color.value}")
    page("pengaturan", "openPage('dock')")
    time.sleep(1)
    locked = page("pengaturan", "[document.getElementById('option-transparent_taskbar').disabled, document.getElementById('option-transparent_taskbar').closest('.option').innerText]")
    check("pilihan taskbar transparan sesuai versi Windows", locked and locked[0] == NEW_TASKBAR, locked)
    shot("02-pengaturan")
    page("pengaturan", "openPage('widget')")
    time.sleep(1)
    shot("02-widget")
    had = icons_shown()
    page("pengaturan", "document.getElementById('option-icons').click()")
    check("ikon desktop bisa disembunyikan", had and until(lambda: not icons_shown(), 5), had)
    page("pengaturan", "document.getElementById('page-widget').scrollTop = 9999; document.getElementById('option-icons').scrollIntoView()")
    time.sleep(0.6)
    shot("02-tanpa-ikon")
    check("Glowdesk berhenti dengan rapi", stop())


def backdrops(when):
    """Wallpaper di belakang tiap widget benar-benar tergambar."""
    empty = []
    for name in ("jam", "cuaca", "quotes", "foto", "cari", "musik", "catatan", "dock"):
        seen = page(name, "({kosong: blank(), diulang: glowdesk.repaired ?? 0, gambar: image && [image.naturalWidth, image.naturalHeight], letak: data.placement, susulan: placed})")
        if seen["kosong"] or seen["diulang"]:
            note(f"latar {name}: {seen}")
        if seen["kosong"]:
            empty.append(name)
    check(f"latar semua widget tergambar {when}", not empty, empty)


def dock():
    check("ikon desktop kembali setelah Glowdesk berhenti", icons_shown())
    clear_screen()
    start(FULL)
    check("dock tampil", until(lambda: ours("Glowdesk dock") and ours("Glowdesk dock")["rect"][0] >= 0, 60))
    time.sleep(6)
    shot("03-dock-cahaya")
    dump("dock")
    check("taskbar asli disembunyikan", not taskbar_shown())
    r = w.RECT()
    u.SystemParametersInfoW(0x30, 0, ctypes.byref(r), 0)
    check("tidak ada ruang kosong sisa taskbar", r.bottom == u.GetSystemMetrics(1), (r.bottom, u.GetSystemMetrics(1)))
    clear_screen()  # mesin GitHub kadang membuka jendelanya sendiri, dan dock memang sembunyi karenanya
    until(lambda: ours("Glowdesk dock") and ours("Glowdesk dock")["rect"][0] >= 0, 10)
    names = [x["title"] for x in windows() if x["title"].startswith("Glowdesk ") and not x["cloaked"] and x["rect"][0] >= 0]
    check("semua widget tampil", len(names) >= 8, names)
    time.sleep(3)
    backdrops("setelah dock menyala")
    items = page("dock", "[...document.querySelectorAll('[data-key]')].map(e => e.dataset.key)")
    note(f"isi dock: {items}")


def covered():
    """Aplikasi dibuka: widget di belakang, dock sembunyi. Win+D: kembali."""
    subprocess.Popen(["notepad.exe"])
    subprocess.Popen(["explorer.exe", "C:\\"])
    until(lambda: any(x["class"] == "CabinetWClass" for x in windows()), 20)
    u.SetCursorPos(u.GetSystemMetrics(0) // 2, u.GetSystemMetrics(1) // 2)
    hidden = until(lambda: not ours("Glowdesk dock"), 10)
    time.sleep(1)
    shot("04-aplikasi-terbuka")
    dump("aplikasi")
    check("dock sembunyi saat ada aplikasi", hidden)
    order = [x["title"] if x["title"].startswith("Glowdesk") else x["class"] for x in windows() if not x["cloaked"]]
    check("widget di belakang aplikasi", order.index("CabinetWClass") < order.index("Glowdesk jam"))
    items = page("dock", "[...document.querySelectorAll('[data-key]')].map(e => e.dataset.key)")
    check("aplikasi yang jalan ada di dock", "explorer.exe" in items, items)
    u.SetCursorPos(0, u.GetSystemMetrics(1) // 2)
    check("dock muncul saat kursor di tepi", until(lambda: ours("Glowdesk dock"), 6))
    shot("05-dock-dari-tepi")
    u.SetCursorPos(u.GetSystemMetrics(0) // 2, u.GetSystemMetrics(1) // 2)
    time.sleep(1)


def alt_tab():
    u.keybd_event(0x12, 0, 0, 0)
    u.keybd_event(9, 0, 0, 0)
    u.keybd_event(9, 0, 2, 0)
    time.sleep(1.2)
    shot("06-alt-tab")
    dump("alt-tab")
    seen = any(x["title"].startswith("Glowdesk") and x["rect"][2] - x["rect"][0] >= u.GetSystemMetrics(0) and x["rect"][0] >= 0
               and x["rect"][3] - x["rect"][1] >= u.GetSystemMetrics(1) for x in windows())
    u.keybd_event(0x12, 0, 2, 0)
    check("Alt+Tab carousel tampil", seen)
    check("Alt+Tab bawaan tidak ikut muncul", not any(x["class"] == "XamlExplorerHostIslandWindow" and not x["cloaked"] and x["rect"][2] > x["rect"][0] for x in windows()))
    time.sleep(1)


def show_desktop():
    page("dock", "document.querySelector('[data-action=desktop]').click()")
    check("tombol desktop menampilkan widget dan dock lagi", until(lambda: ours("Glowdesk dock"), 10))
    time.sleep(1.5)
    shot("07-desktop-lagi")
    dump("desktop-lagi")
    jam = ours("Glowdesk jam")
    x, y = (jam["rect"][0] + jam["rect"][2]) // 2, (jam["rect"][1] + jam["rect"][3]) // 2
    check("widget di atas ikon desktop", u.GetAncestor(u.WindowFromPoint(w.POINT(x, y)), 2) == jam["hwnd"])


def right_click():
    width, height = u.GetSystemMetrics(0), u.GetSystemMetrics(1)
    # Titik kosong: jendela di bawahnya milik desktop
    spot = next((x, y) for y in range(height // 2, 80, -30) for x in range(width // 2, width - 60, 30)
                if text(u.GetClassNameW, u.WindowFromPoint(w.POINT(x, y))) in ("SysListView32", "SHELLDLL_DefView", "WorkerW", "Progman"))
    note(f"klik kanan di {spot}, kelas {text(u.GetClassNameW, u.WindowFromPoint(w.POINT(*spot)))}")
    click(*spot, right=True)
    opened = until(lambda: ours("Glowdesk menu desktop"), 6)
    time.sleep(1)
    shot("08-klik-kanan")
    check("menu klik kanan bergaya Glowdesk", opened)
    items = page("konteks", "[...document.querySelectorAll('.item .label')].map(e => e.textContent)")
    check("menu berisi perintah Windows", items and len(items) >= 5, items)
    page("konteks", "api().close()")
    time.sleep(0.6)


def panel(name, title, picture):
    page("dock", f"document.querySelector('{name}').click()")
    opened = until(lambda: ours(title), 25)
    time.sleep(2.5)
    shot(picture)
    check(f"panel {title}", opened)


def panels():
    subprocess.run(["powershell", "-NoProfile", "-Command",
                    "[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null;"
                    "$x=[Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent(1);"
                    "$x.GetElementsByTagName('text').Item(0).InnerText='Uji notifikasi';"
                    "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe')"
                    ".Show([Windows.UI.Notifications.ToastNotification]::new($x))"], timeout=60)
    time.sleep(3)
    panel("#notifications", "Glowdesk notifikasi", "09-notifikasi")
    said = page("notifikasi", "document.getElementById('list').innerText")
    check("notifikasi Windows terbaca", "Uji notifikasi" in (said or ""), said)
    page("notifikasi", "document.getElementById('windows').click()")
    time.sleep(2)
    shot("10-notifikasi-windows")
    dump("notifikasi-windows")
    check("notifikasi Windows terbuka", front() not in ("Progman", "WorkerW"), (front(), text(u.GetWindowTextW, u.GetForegroundWindow())))
    keys(0x1B)
    time.sleep(1)
    panel("#volume", "Glowdesk pengaturan cepat", "11-pengaturan-cepat")
    note("pengaturan cepat: " + repr(page("cepat", "document.getElementById('panel').innerText")))
    time.sleep(5)
    shot("11-pengaturan-cepat")
    page("cepat", "api().close()")
    time.sleep(0.8)
    panel("#time", "Glowdesk kalender", "12-kalender")
    page("kalender", "api().close()")
    time.sleep(0.8)


def taskbar_parts():
    """Isi taskbar menurut UI Automation, untuk memastikan nama tombol panahnya."""
    script = """Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$r=[Windows.Automation.AutomationElement]::RootElement.FindFirst('Children',(New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ClassNameProperty,'Shell_TrayWnd')))
$r.FindAll('Descendants',[Windows.Automation.Condition]::TrueCondition)|%{$c=$_.Current;"$($c.ClassName) | $($c.AutomationId) | $($c.Name) | $($c.BoundingRectangle)"}"""
    (OUT / "isi-taskbar.txt").write_text(subprocess.run(["powershell", "-NoProfile", "-Command", script], capture_output=True, text=True, timeout=60).stdout, "utf8")


def tray():
    """Taskbar asli dipinjamkan, dengan daftar ikon tersembunyi terbuka, lalu disembunyikan lagi."""
    if not NEW_TASKBAR:
        panel("[data-panel=tray]", "Glowdesk ikon tersembunyi", "13-ikon-tersembunyi")
        check("taskbar asli tetap sembunyi", not taskbar_shown())
        page("tray", "api().close()")
        return time.sleep(0.8)
    minimise()
    page("dock", "document.querySelector('[data-panel=tray]').click()")
    lent = until(taskbar_shown, 4)
    time.sleep(2.2)
    shot("13-ikon-tersembunyi")
    dump("tray")
    note(f"di depan: {front()}")
    taskbar_parts()
    check("taskbar asli dipinjamkan", lent and taskbar_shown())
    check("fokus ada di taskbar atau daftar ikonnya", front() in ("Shell_TrayWnd", "TopLevelWindowForOverflowXamlIsland"), front())
    keys(0x1B)
    time.sleep(0.4)
    x, y = u.GetSystemMetrics(0) // 2, u.GetSystemMetrics(1) // 3
    click(x, y)
    check("taskbar sembunyi lagi setelah selesai", until(lambda: not taskbar_shown(), 8))
    time.sleep(1)
    check("dan tetap sembunyi", not taskbar_shown())


def start_menu():
    page("dock", "document.querySelector('[data-action=start]').click()")
    time.sleep(2.5)
    shot("14-start")
    dump("start")
    note(f"Start: {front()} / {text(u.GetWindowTextW, u.GetForegroundWindow())}")
    check("Start Menu terbuka dari dock", front() == "Windows.UI.Core.CoreWindow", front())
    keys(0x1B)
    time.sleep(1)


def reopen_settings(when):
    """Glowdesk dijalankan lagi: Pengaturan muncul di layar, dan isinya siap."""
    began = time.time()
    subprocess.Popen([str(EXE)])
    seen = until(lambda: (ours("Glowdesk settings") or {"rect": (-1,)})["rect"][0] >= 0, 25)
    ready = seen and until(lambda: page("pengaturan", "Boolean(window.pywebview?.api?.set_style && data)"), 15)
    check(f"Pengaturan terbuka lagi ({when})", ready, f"{time.time() - began:.1f} detik")
    return ready


def styles():
    """Tiap gaya bergantian tanpa menyalakan ulang, lewat jendela Pengaturan."""
    if not reopen_settings("awal"):
        return
    for name in ("kartu", "koran", "stasiun", "arloji", "kaset", "peta", "bioskop", "komik", "polos", "galeri", "jurnal", "pita", "kafe"):
        page("pengaturan", f"window.pywebview.api.set_style('{name}')")
        began = time.time()
        applied = until(lambda: page("jam", "data.style") == name, 8)
        state = "({gaya: data.style, dipasang: document.documentElement.dataset.style, css: extra.href.split('/').pop(), tampak: document.visibilityState, huruf: document.fonts.status, lewat: late, urutan: latest, wallpaper: data.wallpaper.src?.slice(-24)})"
        note(f"gaya {name}: {time.time() - began:.1f} detik, {page('jam', state)}")
        shot(f"19-{name}-pengaturan-terbuka")
        if not applied:  # jendelanya baru dibuka, permintaan pertama bisa datang terlalu cepat
            note(f"gaya {name} dikirim ulang")
            page("pengaturan", f"window.pywebview.api.set_style('{name}')")
            applied = until(lambda: page("jam", "data.style") == name, 8)
        check(f"gaya {name} terpasang", applied)
        time.sleep(2)
        page("pengaturan", "window.pywebview.api.close && window.pywebview.api.close()")
        minimise()
        if not until(lambda: ours("Glowdesk dock"), 6):  # jendela milik mesin uji terbuka di tengah jalan; dock memang sembunyi karenanya
            note(f"{name}: ada jendela lain, {[x['title'] for x in windows() if not x['title'].startswith('Glowdesk') and not x['cloaked'] and not x['iconic']]}")
            clear_screen()
            until(lambda: ours("Glowdesk dock"), 10)
        time.sleep(0.6)
        shot(f"20-{name}")
        check(f"gaya {name}: dock dan jam tampil", ours("Glowdesk dock") and ours("Glowdesk jam"))
        if name == "kartu" and NEW_TASKBAR:  # dock di bawah, tempat yang sama dengan taskbar
            page("dock", "document.querySelector('[data-panel=tray]').click()")
            time.sleep(2.5)
            shot("21-kartu-ikon-tersembunyi")
            check("kartu: taskbar pinjaman tidak tertutup dock", taskbar_shown() and not ours("Glowdesk dock"))
            keys(0x1B)
            click(u.GetSystemMetrics(0) // 2, u.GetSystemMetrics(1) // 3)
            check("kartu: dock kembali", until(lambda: ours("Glowdesk dock") and not taskbar_shown(), 8))
        reopen_settings(name)


def colors():
    """Delapan warna baru, masing-masing di salah satu gaya baru."""
    if not reopen_settings("warna"):
        return
    pairs = {"sakura": "pita", "beri": "pita", "peach": "jurnal", "lavender": "jurnal", "latte": "kafe", "mentega": "kafe", "matcha": "galeri", "awan": "polos"}
    for color, style in pairs.items():
        page("pengaturan", f"window.pywebview.api.set_style('{style}').then(() => window.pywebview.api.set_theme('{color}'))")
        wanted = page("pengaturan", f"data.themes.find(t => t.id === '{color}')?.bg")
        fits = until(lambda: page("jam", "[data.style, data.colors.bg]") == [style, wanted], 10)
        check(f"warna {color} di {style}", bool(wanted) and fits, wanted)
        broken = until(lambda: page("jam", "document.fonts.status") == "loaded", 5)
        check(f"huruf {style} termuat", broken)
        time.sleep(1.5)
        page("pengaturan", "window.pywebview.api.close && window.pywebview.api.close()")
        minimise()
        shot(f"20-{color}-{style}")
        if not reopen_settings(f"setelah {color}"):
            return
    page("pengaturan", "window.pywebview.api.set_theme(null)")


def gallery():
    """Wallpaper dari koleksi: diunduh, dipasang, ditolak kalau rusak, dan yang lama kembali persis."""
    import hashlib
    import winreg

    def hung():
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Desktop") as key:
            return [winreg.QueryValueEx(key, name)[0] for name in ("WallPaper", "WallpaperStyle", "TileWallpaper")]

    def hang(name):
        code = f"window.pywebview.api.set_wallpaper({json.dumps(name)}).then(look => look && [look.hung, Boolean(look.before)])"
        return page("pengaturan", code)

    if not reopen_settings("koleksi"):
        return
    folder = Path(__file__).parent / "koleksi"  # beberapa gambar asli, satu di antaranya sengaja dirusak
    good = sorted(f.stem for f in folder.glob("*.jpg") if f.stem != "rusak")
    items = json.loads(page("pengaturan", "JSON.stringify(data.collection)"))
    original, picture = hung(), hashlib.sha256(Path(hung()[0]).read_bytes()).hexdigest()
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8123", "--bind", "127.0.0.1", "-d", str(folder)],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(2)
    try:
        other = next(item["id"] for item in items if item["id"] not in good)
        check("gambar yang tidak ada di situs: tidak ada yang berubah", hang(other) is None and hung() == original, hung())
        shutil.copy(folder / "rusak.jpg", folder / f"{other}.jpg")
        check("gambar rusak ditolak", hang(other) is None and hung() == original and not (DATA / f"wallpaper/{other}.jpg").exists())
        (folder / f"{other}.jpg").unlink()
        for name in good:
            answer = hang(name)
            check(f"{name} terpasang", answer == [name, True] and Path(hung()[0]) == DATA / f"wallpaper/{name}.jpg" and hung()[1:] == ["10", "0"], hung())
            check(f"{name}: widget ikut memakainya", until(lambda: page("jam", "!blank() && image?.naturalWidth") == 2560, 12))
            page("pengaturan", "openPage('wallpaper')")
            time.sleep(1)
            shot(f"24-{name}")
    finally:
        server.kill()
    check("yang sudah diunduh bisa dipakai tanpa internet", hang(good[0]) == [good[0], True])
    answer, now = hang(None), hung()
    same = Path(now[0]).is_file() and hashlib.sha256(Path(now[0]).read_bytes()).hexdigest() == picture
    check("wallpaper semula kembali", answer == [None, False] and same and now[1:] == original[1:], now)
    time.sleep(1.5)
    shot("25-semula")


def dock_off():
    page("pengaturan", "window.pywebview.api.set_option('dock', false)")
    check("dock dimatikan: taskbar kembali", until(taskbar_shown, 8) and not ours("Glowdesk dock"))
    check("setelan sembunyi otomatis taskbar dikembalikan", until(lambda: not autohide(), 5))
    time.sleep(2)
    shot("22-dock-mati")


def uninstall():
    page("pengaturan", "window.pywebview.api.set_option('dock', true)")
    until(lambda: not taskbar_shown(), 8)
    keep_logs("akhir")
    log = DATA / "glowdesk.log"
    errors = log.read_text("utf8") if log.exists() else ""
    (OUT / "glowdesk.log").write_text(errors, "utf8")
    check("log Glowdesk tanpa galat", "ERROR" not in errors, errors.count("ERROR"))
    done = subprocess.run([str(EXE.parent / "unins000.exe"), "/VERYSILENT", "/SUPPRESSMSGBOXES"], timeout=120)
    until(lambda: not EXE.exists(), 30)
    check("uninstall bersih walau dock sedang menyala", done.returncode == 0 and not EXE.exists())
    check("taskbar kembali setelah uninstall", until(taskbar_shown, 8) and not autohide())
    time.sleep(1.5)
    shot("23-setelah-uninstall")


bigger_screen()
clear_screen()
note(f"Windows {sys.getwindowsversion().platform_version}, layar {u.GetSystemMetrics(0)}x{u.GetSystemMetrics(1)}, DPI {u.GetDpiForSystem()}")
shot("00-awal")
dump("awal")
for step in (wallpapers, install, first_run, dock, covered, alt_tab, show_desktop, right_click, panels, tray, start_menu, styles, colors, gallery, dock_off, uninstall):
    part(step)
    (OUT / "hasil.txt").write_text("\n".join(notes), "utf8")
events = subprocess.run(["powershell", "-NoProfile", "-Command", "Get-WinEvent -FilterHashtable @{LogName='Application';Level=2} -MaxEvents 8 |"
                         " Format-List TimeCreated,ProviderName,Message; Get-CimInstance Win32_Process -Filter \"Name='msedgewebview2.exe'\" |"
                         " Select-Object -First 1 -ExpandProperty CommandLine"], capture_output=True, text=True)
(OUT / "galat-windows.txt").write_text(events.stdout, "utf8")
print(f"{sum(results)} dari {len(results)} lulus")
