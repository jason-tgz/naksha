# Headless screenshot of the running dev server.
#   powershell -f tools/shot.ps1 "floor=EXT&ui=0" out.png [width] [height]
param(
  [string]$Query = "",
  [string]$Out = "shot.png",
  [int]$W = 1600,
  [int]$H = 1000,
  [int]$Budget = 9000
)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }
$prof = Join-Path $env:TEMP ("edgeshot-" + [guid]::NewGuid().ToString("N").Substring(0,8))
$url = "http://localhost:5187/?$Query"
& $edge --headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader `
        --hide-scrollbars --virtual-time-budget=$Budget --window-size=$W,$H `
        --user-data-dir=$prof --screenshot=$Out $url | Out-Null
Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
if (Test-Path $Out) { "wrote $Out  " + (Get-Item $Out).Length + " bytes" } else { "FAILED" }
