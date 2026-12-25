# Menguji pemasangan Glowsh dari GitHub di mesin Windows 11 kosong. Hanya untuk GitHub Actions.
param([string]$Hasil)
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Hanya untuk mesin uji GitHub Actions.' }
New-Item -ItemType Directory -Force $Hasil | Out-Null
$env:GLOWSH_LANG = 'en'; $env:GLOWSH_THEME = 'senja'; $env:GLOWSH_YES = '1'
powershell -NoProfile -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/SQverse/glowsh/main/install.ps1 | iex" *>&1 | Out-File "$Hasil\pasang.txt" -Encoding utf8
"kode pasang: $LASTEXITCODE" | Out-File "$Hasil\hasil.txt" -Encoding utf8
$cek = 'glowsh version; glowsh doctor; glowsh greet; glowsh explain rm; gti; foreach ($e in $Error) { "GALAT: $e" }'
powershell -ExecutionPolicy Bypass -Command $cek *>&1 | Out-File "$Hasil\pakai.txt" -Encoding utf8
$wt = (Get-Command wt.exe -ErrorAction SilentlyContinue).Source
"terminal: $wt" | Out-File "$Hasil\hasil.txt" -Append -Encoding utf8
if ($wt) { Start-Process wt.exe } else { Start-Process powershell }
Start-Sleep 14
python -c "import sys; from PIL import ImageGrab; ImageGrab.grab().convert('RGB').save(sys.argv[1], quality=85)" "$Hasil\terminal.jpg"
Start-Process cmd.exe; Start-Sleep 8
python -c "import sys; from PIL import ImageGrab; ImageGrab.grab().convert('RGB').save(sys.argv[1], quality=85)" "$Hasil\cmd.jpg"
