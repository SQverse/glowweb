# Menguji Glowsh yang belum dirilis di mesin yang Windows Terminal-nya belum pernah dibuka. Hanya untuk GitHub Actions.
param([string]$Hasil)
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Hanya untuk mesin uji GitHub Actions.' }
New-Item -ItemType Directory -Force $Hasil | Out-Null
$ErrorActionPreference = 'Continue'
$env:GLOWSH_LANG = 'en'; $env:GLOWSH_THEME = 'senja'; $env:GLOWSH_YES = '1'
$akar = Split-Path $PSScriptRoot
$pkg = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe"
$atur = "$pkg\LocalState\settings.json"
function Catat($t) { $t | Out-File "$Hasil\hasil.txt" -Append -Encoding utf8 }
function Cek($nama, $ok, $isi) { Catat ("{0}  {1}  [{2}]" -f $(if ($ok) { 'LULUS' } else { 'GAGAL' }), $nama, $isi) }
function Foto($nama) { python -c "import sys; from PIL import ImageGrab; ImageGrab.grab().convert('RGB').save(sys.argv[1], quality=85)" "$Hasil\$nama.jpg" }
# Keluarannya ke file, dan yang ditunggu hanya proses itu sendiri: Terminal yang ikut dibuka tidak menahan pengujian
function Jalankan($file, $menit, $argumen) {
    Catat "mulai $file $(Get-Date -Format HH:mm:ss)"
    $p = Start-Process powershell -ArgumentList $argumen -PassThru -WindowStyle Hidden -RedirectStandardOutput "$Hasil\$file" -RedirectStandardError "$Hasil\galat-$file"
    [void]$p.Handle
    if (-not $p.WaitForExit($menit * 60000)) { Catat "MACET $file"; Foto "macet-$file"; Stop-Process -Id $p.Id -Force; return 'macet' }
    return $p.ExitCode
}
# Di windows-2025 program pengujinya sendiri berjalan di dalam Terminal, jadi yang sudah ada sejak awal dibiarkan
$awal = @(Get-Process WindowsTerminal -ErrorAction SilentlyContinue).Id
function Tutup-Terminal { Get-Process WindowsTerminal -ErrorAction SilentlyContinue | Where-Object { $_.Id -notin $awal } | Stop-Process -Force -ErrorAction SilentlyContinue }
# PowerShell 5.1 harus mulai dengan daftar modulnya sendiri, bukan warisan PowerShell 7 yang menjalankan uji ini
$env:PSModulePath = "$HOME\Documents\WindowsPowerShell\Modules;$env:ProgramFiles\WindowsPowerShell\Modules;$env:WINDIR\system32\WindowsPowerShell\v1.0\Modules"
function Bersih { 'WWAHost','UserOOBEBroker','SystemPropertiesAdvanced','SystemPropertiesComputerName','wsl' | ForEach-Object { Stop-Process -Name $_ -Force -ErrorAction SilentlyContinue } }
$punya = Test-Path $pkg
Catat "Terminal terpasang: $punya, settings.json sebelum dipasang: $(Test-Path $atur)"
if ($punya -and (Test-Path $atur)) { Tutup-Terminal; Remove-Item $atur; Catat 'settings.json dibuang supaya seperti belum pernah dibuka' }

$kode = Jalankan 'pasang.txt' 6 ('-NoProfile -ExecutionPolicy Bypass -File "' + "$akar\glowsh\install.ps1" + '"')
$pasang = Get-Content "$Hasil\pasang.txt" -Raw
Cek 'pemasangan selesai tanpa tanda gagal' ($kode -eq 0 -and $pasang -notmatch '\[X\]') "kode $kode"
$paket = [bool](Get-AppxPackage Microsoft.WindowsTerminal -ErrorAction SilentlyContinue)
Catat "paket Terminal: $paket, wt: $((Get-Command wt.exe -ErrorAction SilentlyContinue).Source)"
$punya = $punya -or $paket
$cmdKey = 'HKCU:\Software\Microsoft\Command Processor'
Cek 'Clink terpasang di CMD' ((Get-ItemProperty $cmdKey -Name AutoRun -ErrorAction SilentlyContinue).AutoRun -match 'glowsh') ''
if ($punya) {
    Cek 'settings.json dibuat' (Test-Path $atur) $atur
    $j = Get-Content $atur -Raw | ConvertFrom-Json
    Cek 'tema Glowsh terpasang' ($j.profiles.defaults.colorScheme -like 'Glowsh *') $j.profiles.defaults.colorScheme
    Copy-Item $atur "$Hasil\settings-dipasang.json"
}
[void](Jalankan 'pakai.txt' 3 '-ExecutionPolicy Bypass -Command "glowsh version; glowsh greet; foreach ($e in $Error) { \"GALAT: $e\" }"')
Cek 'versi 0.7.0' ((Get-Content "$Hasil\pakai.txt" -Raw) -match '0\.7\.0') ''
# Dua versi PowerShell bergantian memuat file bantunya sendiri
foreach ($sh in 'pwsh', 'powershell', 'pwsh') {
    $asli = (& $sh -ExecutionPolicy Bypass -Command "'ASLI ' + [bool]('GlowshSys.Native' -as [type])" 2>&1 | Out-String)
    Cek "file bantu termuat di $sh" ($asli -match 'ASLI True') (@($asli -split "`n" | Select-Object -Last 2) -join ' ').Trim()
}
Catat "isi bin: $((Get-ChildItem "$HOME\.glowsh\bin" -Filter 'GlowshSys*').Name -join ', ')"
if ($punya) {
    Bersih; Tutup-Terminal; Start-Process explorer.exe 'shell:AppsFolder\Microsoft.WindowsTerminal_8wekyb3d8bbwe!App'; Start-Sleep 16; Bersih; Start-Sleep 1; Foto 'terminal'
    $j = Get-Content $atur -Raw | ConvertFrom-Json
    Copy-Item $atur "$Hasil\settings-dibuka.json"
    Cek 'tema bertahan setelah Terminal dibuka' ($j.profiles.defaults.colorScheme -like 'Glowsh *') $j.profiles.defaults.colorScheme
    Cek 'Terminal mengisi daftar profilnya' (@($j.profiles.list).Count -gt 0) (@($j.profiles.list).name -join ', ')
    Tutup-Terminal; Start-Sleep 2
}
# Delapan warna baru dan pagi, yang warna terminalnya ikut digelapkan
foreach ($w in 'sakura','peach','mentega','matcha','awan','lavender','latte','beri','pagi') {
    [void](Jalankan "tema-$w.txt" 2 "-ExecutionPolicy Bypass -Command `"glowsh theme $w; glowsh greet; foreach (`$e in `$Error) { 'GALAT: ' + `$e }`"")
    $isi = Get-Content "$Hasil\tema-$w.txt" -Raw
    # Pesan yang juga muncul sebelum temanya diganti datang dari keluaran yang dialihkan ke file, bukan dari temanya
    $biasa = @(Get-Content "$Hasil\pakai.txt" | Where-Object { $_ -match '^GALAT' })
    $galat = @($isi -split "`r?`n" | Where-Object { $_ -match '^GALAT' -and $_ -notin $biasa })
    if ($punya) { $nama = (Get-Content $atur -Raw | ConvertFrom-Json).profiles.defaults.colorScheme; Cek "tema $w terpasang" ($nama -eq "Glowsh $w" -and -not $galat) "$nama $galat" }
    else { Cek "tema $w tanpa galat" ($isi -and -not $galat) "$galat" }
    if ($punya -and $w -in 'sakura','matcha','beri') { Bersih; Tutup-Terminal; Start-Process explorer.exe 'shell:AppsFolder\Microsoft.WindowsTerminal_8wekyb3d8bbwe!App'; Start-Sleep 12; Bersih; Foto "terminal-$w" }
}
if ($punya) { Tutup-Terminal; Start-Sleep 2 }
# Terminal lain dengan sapaan Glowsh dibiarkan terbuka, seperti di laptop sungguhan
$lain = Start-Process powershell -PassThru -ArgumentList '-NoExit -ExecutionPolicy Bypass -Command "glowsh version"'; Start-Sleep 12
$kode = Jalankan 'copot.txt' 3 "-NoProfile -ExecutionPolicy Bypass -File `"$HOME\.glowsh\uninstall.ps1`""
Catat "terminal lain masih terbuka: $(-not $lain.HasExited), memuat GlowshSys: $([bool]($lain.Modules.ModuleName -match 'GlowshSys'))"
Cek 'uninstall selesai' ((Get-Content "$Hasil\copot.txt" -Raw) -notmatch '\[X\]') "kode $kode"
Cek 'folder .glowsh terhapus' (-not (Test-Path "$HOME\.glowsh")) ((Get-ChildItem "$HOME\.glowsh" -Recurse -File -ErrorAction SilentlyContinue | Select-Object -First 5).Name -join ', ')
Cek 'CMD tidak lagi memanggil Glowsh' (-not ((Get-ItemProperty $cmdKey -Name AutoRun -ErrorAction SilentlyContinue).AutoRun -match 'glowsh')) ''
$cmd = (cmd /c "echo halo" 2>&1 | Out-String).Trim()
Cek 'CMD terbuka tanpa galat' ($cmd -eq 'halo') $cmd
if ($punya) {
    $t = Get-Content $atur -Raw
    Cek 'tidak ada sisa tema Glowsh' ($t -notmatch 'Glowsh') ''
    Copy-Item $atur "$Hasil\settings-dicopot.json"
    Bersih; Start-Process explorer.exe 'shell:AppsFolder\Microsoft.WindowsTerminal_8wekyb3d8bbwe!App'; Start-Sleep 10; Bersih; Start-Sleep 1; Foto 'terminal-dicopot'
}
exit 0
