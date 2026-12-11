# Builds the Google Play listing images from the raw phone captures in store/raw/.
#   - store/screenshots/*.png  1080x1920 phone screenshots with a caption
#   - store/feature-graphic.png  1024x500 feature graphic
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File store\make-store-images.ps1
# Raw captures are full-screen phone screenshots (status bar included; it's cropped off).

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$rawDir = Join-Path $root 'raw'
$outDir = Join-Path $root 'screenshots'
New-Item -ItemType Directory -Force $outDir | Out-Null

$slides = @(
  @{ raw = '1-results-light.png'; title = 'Make big files small'; sub = 'PDFs, photos and Office documents in seconds'; dark = $false },
  @{ raw = '2-home-empty.png'; title = 'One tap to start'; sub = 'Pick a single file or a whole batch'; dark = $false },
  @{ raw = '3-levels.png'; title = 'Quality or size: you choose'; sub = 'Light, Balanced or Strong compression'; dark = $false },
  @{ raw = '4-private.png'; title = '100% private'; sub = 'Everything stays on your phone. Nothing is uploaded.'; dark = $false },
  @{ raw = '5-results-dark.png'; title = 'Looks great in dark mode'; sub = 'Follows your phone''s light or dark theme'; dark = $true }
)

function New-Color([string]$hex, [int]$alpha = 255) {
  $c = [System.Drawing.ColorTranslator]::FromHtml($hex)
  return [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
}

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Set-Quality($g) {
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
}

function Fill-Background($g, [int]$w, [int]$h, [bool]$dark) {
  $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  if ($dark) { $a = New-Color '#3A0F1B'; $b = New-Color '#0E080A' }
  else { $a = New-Color '#FF5C78'; $b = New-Color '#B3102B' }
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, $a, $b, 60
  $g.FillRectangle($brush, $rect)
  $brush.Dispose()
  # Soft decorative circles.
  $glow = New-Object System.Drawing.SolidBrush (New-Color '#FFFFFF' 22)
  $g.FillEllipse($glow, [int]($w * 0.55), [int](-$h * 0.12), [int]($w * 0.8), [int]($w * 0.8))
  $g.FillEllipse($glow, [int](-$w * 0.35), [int]($h * 0.55), [int]($w * 0.7), [int]($w * 0.7))
  $glow.Dispose()
}

function Draw-Centered($g, [string]$text, $font, $brush, [float]$y, [float]$w, [float]$h) {
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Near
  $g.DrawString($text, $font, $brush, (New-Object System.Drawing.RectangleF 60, $y, ($w - 120), $h), $fmt)
  $fmt.Dispose()
}

# Draws a phone (bezel + screen) showing $shot, top-left at ($x,$y), screen width $screenW.
function Draw-Phone($g, $shot, [float]$x, [float]$y, [float]$screenW) {
  $statusBar = [int]($shot.Height * 0.04)      # crop the real status bar
  $srcH = $shot.Height - $statusBar
  $screenH = $screenW * $srcH / $shot.Width
  $bezel = 18
  $outerW = $screenW + $bezel * 2
  $outerH = $screenH + $bezel * 2

  # Drop shadow.
  for ($i = 1; $i -le 6; $i++) {
    $sp = New-RoundedPath ($x - $i * 3) ($y + 14 - $i * 2) ($outerW + $i * 6) ($outerH + $i * 6) (78 + $i * 3)
    $sb = New-Object System.Drawing.SolidBrush (New-Color '#000000' 9)
    $g.FillPath($sb, $sp); $sb.Dispose(); $sp.Dispose()
  }

  $outer = New-RoundedPath $x $y $outerW $outerH 78
  $bb = New-Object System.Drawing.SolidBrush (New-Color '#140A0D')
  $g.FillPath($bb, $outer); $bb.Dispose(); $outer.Dispose()

  $screen = New-RoundedPath ($x + $bezel) ($y + $bezel) $screenW $screenH 62
  $state = $g.Save()
  $g.SetClip($screen)
  $src = New-Object System.Drawing.Rectangle 0, $statusBar, $shot.Width, $srcH
  $dst = New-Object System.Drawing.RectangleF ($x + $bezel), ($y + $bezel), $screenW, $screenH
  $g.DrawImage($shot, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Restore($state)
  $screen.Dispose()
}

$titleFont = New-Object System.Drawing.Font 'Segoe UI', 64, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$subFont = New-Object System.Drawing.Font 'Segoe UI Semibold', 36, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
$white = New-Object System.Drawing.SolidBrush (New-Color '#FFFFFF')
$whiteSoft = New-Object System.Drawing.SolidBrush (New-Color '#FFFFFF' 215)

# ---------------------------------------------------------------- screenshots
$W = 1080; $H = 1920
$n = 1
foreach ($s in $slides) {
  $bmp = New-Object System.Drawing.Bitmap $W, $H
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  Set-Quality $g
  Fill-Background $g $W $H $s.dark

  Draw-Centered $g $s.title $titleFont $white 120 $W 180
  Draw-Centered $g $s.sub $subFont $whiteSoft 290 $W 140

  $shot = [System.Drawing.Image]::FromFile((Join-Path $rawDir $s.raw))
  $screenW = 720
  Draw-Phone $g $shot (($W - $screenW) / 2 - 18) 470 $screenW
  $shot.Dispose()

  $out = Join-Path $outDir ("{0:D2}-{1}" -f $n, ($s.raw -replace '^\d-', ''))
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "wrote $out"
  $n++
}

# ------------------------------------------------------------ feature graphic
$FW = 1024; $FH = 500
$bmp = New-Object System.Drawing.Bitmap $FW, $FH
$g = [System.Drawing.Graphics]::FromImage($bmp)
Set-Quality $g
Fill-Background $g $FW $FH $false

$backing = New-RoundedPath 44 58 174 174 46
$bb = New-Object System.Drawing.SolidBrush (New-Color '#FFFFFF' 70)
$g.FillPath($bb, $backing); $bb.Dispose(); $backing.Dispose()
$icon = [System.Drawing.Image]::FromFile((Join-Path (Split-Path -Parent $root) 'assets\icon-512.png'))
$g.DrawImage($icon, 56, 70, 150, 150)
$icon.Dispose()

$fTitle = New-Object System.Drawing.Font 'Segoe UI', 58, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fSub = New-Object System.Drawing.Font 'Segoe UI Semibold', 27, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
$g.DrawString('Doc Compressor', $fTitle, $white, 56, 240)
$g.DrawString("Shrink PDFs, photos and Office files.`nPrivately, right on your phone.", $fSub, $whiteSoft, (New-Object System.Drawing.RectangleF 58, 322, 520, 120))

$shot = [System.Drawing.Image]::FromFile((Join-Path $rawDir '1-results-light.png'))
Draw-Phone $g $shot 640 60 300
$shot.Dispose()

$fg = Join-Path $root 'feature-graphic.png'
$bmp.Save($fg, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "wrote $fg"
