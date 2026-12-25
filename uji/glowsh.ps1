# Menguji Glowsh yang belum dirilis di mesin yang Windows Terminal-nya belum pernah dibuka. Hanya untuk GitHub Actions.
param([string]$Hasil)
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Hanya untuk mesin uji GitHub Actions.' }
New-Item -ItemType Directory -Force $Hasil | Out-Null
$env:GLOWSH_LANG = 'en'; $env:GLOWSH_THEME = 'senja'; $env:GLOWSH_YES = '1'
$akar = Split-Path $PSScriptRoot
$pkg = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe"
$atur = "$pkg\LocalState\settings.json"
function Catat($t) { $t | Out-File "$Hasil\hasil.txt" -Append -Encoding utf8 }
function Cek($nama, $ok, $isi) { Catat ("{0}  {1}  [{2}]" -f $(if ($ok) { 'LULUS' } else { 'GAGAL' }), $nama, $isi) }
function Foto($nama) { python -c "import sys; from PIL import ImageGrab; ImageGrab.grab().convert('RGB').save(sys.argv[1], quality=85)" "$Hasil\$nama.jpg" }
function Bersih { 'WWAHost','UserOOBEBroker','SystemPropertiesAdvanced','SystemPropertiesComputerName','wsl' | ForEach-Object { Stop-Process -Name $_ -Force -ErrorAction SilentlyContinue } }
$punya = Test-Path $pkg
Catat "Terminal terpasang: $punya, settings.json sebelum dipasang: $(Test-Path $atur)"
if ($punya -and (Test-Path $atur)) { Stop-Process -Name WindowsTerminal -Force -ErrorAction SilentlyContinue; Remove-Item $atur; Catat 'settings.json dibuang supaya seperti belum pernah dibuka' }

powershell -NoProfile -ExecutionPolicy Bypass -File "$akar\glowsh\install.ps1" *>&1 | Out-File "$Hasil\pasang.txt" -Encoding utf8
$pasang = Get-Content "$Hasil\pasang.txt" -Raw
Cek 'pemasangan selesai tanpa tanda gagal' ($LASTEXITCODE -eq 0 -and $pasang -notmatch '\[X\]') "kode $LASTEXITCODE"
if ($punya) {
    Cek 'settings.json dibuat' (Test-Path $atur) $atur
    $j = Get-Content $atur -Raw | ConvertFrom-Json
    Cek 'tema Glowsh terpasang' ($j.profiles.defaults.colorScheme -like 'Glowsh *') $j.profiles.defaults.colorScheme
    Copy-Item $atur "$Hasil\settings-dipasang.json"
}
powershell -ExecutionPolicy Bypass -Command 'glowsh version; glowsh doctor; glowsh greet; gti; foreach ($e in $Error) { "GALAT: $e" }' *>&1 | Out-File "$Hasil\pakai.txt" -Encoding utf8
Cek 'versi 0.6.1' ((Get-Content "$Hasil\pakai.txt" -Raw) -match '0\.6\.1') ''
if ($punya) {
    Bersih; Start-Process wt.exe; Start-Sleep 16; Bersih; Start-Sleep 1; Foto 'terminal'
    $j = Get-Content $atur -Raw | ConvertFrom-Json
    Copy-Item $atur "$Hasil\settings-dibuka.json"
    Cek 'tema bertahan setelah Terminal dibuka' ($j.profiles.defaults.colorScheme -like 'Glowsh *') $j.profiles.defaults.colorScheme
    Cek 'Terminal mengisi daftar profilnya' (@($j.profiles.list).Count -gt 0) (@($j.profiles.list).name -join ', ')
    Stop-Process -Name WindowsTerminal -Force -ErrorAction SilentlyContinue; Start-Sleep 2
}
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.glowsh\uninstall.ps1" *>&1 | Out-File "$Hasil\copot.txt" -Encoding utf8
Cek 'uninstall selesai' ((Get-Content "$Hasil\copot.txt" -Raw) -notmatch '\[X\]') "kode $LASTEXITCODE"
if ($punya) {
    $t = Get-Content $atur -Raw
    Cek 'tidak ada sisa tema Glowsh' ($t -notmatch 'Glowsh') ''
    Copy-Item $atur "$Hasil\settings-dicopot.json"
    Bersih; Start-Process wt.exe; Start-Sleep 10; Bersih; Start-Sleep 1; Foto 'terminal-dicopot'
}
exit 0
