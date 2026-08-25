# Export the tour's key frames as social-ready stills.
#
#   powershell -f tools/stills.ps1 [outDir] [preset]
#
#   preset:  x        1600x900   (16:9 - Twitter/X in-thread, Reddit)
#            li       1200x1200  (1:1  - LinkedIn carousel, best in-feed size)
#            hero     2048x1152  (big, for the blog/README)
#
# Frames come from the SAME storyboard the video uses (src/data/tour.js), via
# ?tourAt=<ms>, so a thread image is literally a frame of the video rather than
# a separate thing that has to be kept in sync by hand.
param(
  [string]$Out = "shots",
  [string]$Preset = "x"
)

$sizes = @{ x = @(1600, 900); li = @(1200, 1200); hero = @(2048, 1152) }
if (-not $sizes.ContainsKey($Preset)) { "unknown preset '$Preset' - use x | li | hero"; exit 1 }
$W = $sizes[$Preset][0]; $H = $sizes[$Preset][1]

# one frame per beat, taken just before each cut so the state has settled
$frames = [ordered]@{
  "01-hero"          = 2600
  "02-ground-floor"  = 5000
  "03-architect-sheet" = 7800
  "04-furniture-off" = 9100
  "05-furniture-on"  = 10400
  "06-first-person"  = 13400
  "07-first-floor"   = 16000
  "08-sunlight"      = 19200
  "09-controls"      = 21600
  "10-terrace"       = 24000
  "11-proposed"      = 26600
  "12-outro"         = 29200
}

if (-not (Test-Path $Out)) { New-Item -ItemType Directory -Force $Out | Out-Null }
# Headless Edge resolves --screenshot against ITS OWN working directory, not
# ours, so a relative path here silently writes nowhere. Always hand it an
# absolute one.
$Out = (Resolve-Path $Out).Path
$ok = 0
foreach ($name in $frames.Keys) {
  $ms = $frames[$name]
  $file = Join-Path $Out "$name.png"
  powershell -f tools/shot.ps1 "tourAt=$ms" $file $W $H 6000 | Out-Null
  if (Test-Path $file) { $ok++; "  $name  ->  $file" } else { "  $name  FAILED" }
}
"$ok/$($frames.Count) stills at ${W}x${H} in $Out"
if ($ok -lt $frames.Count) { exit 1 }
