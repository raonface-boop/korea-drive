# 서부시장 노가리집 영수증 프린터 서버 v3.1 (포트 8080)
#  - 기존: 영수증 카드 출력 (노가리 로고 + "매일 17:00 - 02:00" 자동 포함)
#  - 노래신청 QR 영수증 출력 (mode = "music_qr") — v3.1: 상단 실제 로고 + 음표/사진기 아이콘 문구
#    + qr.arman.wtf Doodle QR(192/100in, 캡션 없는 QR 영역만) + 안내 2줄 + 맨 아래 영업시간
#  - 영수증 카드 하단에 QR 함께 찍기 (includeQr = true) — 같은 Doodle QR 80%
#  - 추가: 포토 영수증 출력 (mode = "photo") — v6.3: 상단 실제 노가리집 로고(1비트 PNG, 154px = v6.2 192px의 80%) + 3:4 흑백 디더링 사진 + 하단 문구(10.5pt Regular)
#          v3.2: 상단 로고 ↔ 사진 여백 12/100in → 24/100in(6.10mm, v6.2 하단 여백 20/100in과 균형) · 하단 문구 "언제나 행복하세요~^^"
#          (포스 PC의 nogari-photo-printer.ps1이 Firebase 대기열의 사진을 받아 이 서버로 인쇄를 요청함)
#  - 외부 API/인터넷 없이도 QR이 인쇄되도록 QR PNG를 Base64로 내장함
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$port = 8080
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$htmlPath = Join-Path $scriptDir "nogari-card.html"

# 노래신청 Doodle QR PNG (내장) - 내용: https://raonface-boop.github.io/nogari-jukebox/guest.html
# qr.arman.wtf 에서 doodle 스타일 · black 잉크로 뽑은 실제 Doodle QR (2000x2000 원본 → 감열 203dpi 인쇄 폭 그대로)
# 인쇄 폭 192/100in(≈390px)에 맞춰 1비트 흑백으로 변환. 아래 "노래 신청!" 캡션 없이 QR 영역만 들어 있음.
$QR_BASE64 = @'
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
'@

# 포토 영수증 상단에 찍는 실제 노가리집 로고 PNG (내장, 1비트 흑백 154x91)
# 원본 assets/logo-full.png(물고기 + 노가리집 + 서부시장 한식포차)에서 빈 여백만 줄인 320x189 로고를
# v6.2 60%(192x113) → v6.3 그 80%(154x91)로 고품질 리샘플링(회색조 LANCZOS → 1비트 임계처리 190)한 것 — 그림·글씨는 그대로, 크기만 80%.
$PHOTO_LOGO_BASE64 = @'
iVBORw0KGgoAAAANSUhEUgAAAJoAAABbAQAAAACjMKGrAAAC30lEQVR42tWVP4/cRBjGfzPr7DrS5XZTRNoi0i1NhKDI0iAq1uki0UBHBS74ACcqipPOAomKIvkEd+Ib0KLA+ZRmlWYvFQhFOgeduE2DfNwesh3vPBT+w+6xBW2mGfvn531n/Pp5x0ZcH+lz+x9GwgYYbIBiAyxWlY/qOYsw7ep+Vs1nT976V/lOPZ+t5NRH9cV0BTobcBwBjyJQPXL5YCQ3mcStMvskM0f7Pi6gVaZgJNHLXKvUoEqf5a9oF/q6H7NHRi+5RxNeopmkSx2o7/br8MUOYwgcKWkb/jiBM/AJgLiCF99CNCBs6mABBh8gHHjREExV+WU/xsQ+Y0vJnF0ssNhlXsXFA34DPOBxBIQdMMDRzw9zJPWkSx2UOtdB7vz+eWxBviIASqB4f1FiofgUuoxtNIDO9MFP2yC9vNQk18zt55o5o+y92ML3jqTDkBgotvF+waLvfCLA0GE4Tel8hcUBqY22SMB/CoQRynqZZm5yqYNy3/UlZdjRK7xq22NLMQa6gZ3/AQyhCyaaBoCJvB+nEZSEkKEHDgDv/mfJkgGIEb9vV3XxtgC6pB7DW4tJXeWyr1K5ZtKcTuWBmOxYZWOHSQ1tfj8oATihFzff6K+taWOnYXPhnd3NDYCBUQOtT+LDlaHyW20tVSl3sr3GqrGFTgT0ku6TlV6SVLIj6Xar9AA6AviyFa503Beb4HAT5I2AgpRiFZ5Up9HxaF15MUa8nazDfsySO5sWKq/DASVahxlx4lMEq/D2gMPxh1yFq3AnI0gD5mtKRQIOT+7VDmnOqogf9KzorsGrWzz/89q7X/wNDvnVXXVUGiRDevOmAzj2mhIBmOz/1NPAoMm5puy5N9Qh16CSc14sQ4pY+MsGAthdsiBlXkZ1eLxN7MA7nBPfCKuOK06ld5efa3Ek9crTqjeXvOBjG3IDx686rHvz9LVeu1NJpfum6eL2j4c1e+0+Rx6eCeli6sf/APljg/186TuYAAAAAElFTkSuQmCC
'@

# 방화벽 & URL 예약 (관리자 권한일 때 자동 등록)
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($isAdmin) {
    netsh http add urlacl url="http://+:$port/" user=Everyone 2>$null | Out-Null
    netsh advfirewall firewall delete rule name="NogariPrinter8080" 2>$null | Out-Null
    netsh advfirewall firewall add rule name="NogariPrinter8080" dir=in action=allow protocol=TCP localport=$port 2>$null | Out-Null
}

# 현재 PC 내부 IP 확인
$localIPs = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {
    $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown"
} | Select-Object -ExpandProperty IPAddress

# 로고 이미지: nogari-card.html 안에 들어 있는 로고(base64 중 가장 긴 것)를 꺼내서 씀 (기존과 동일)
$script:logoImg = $null
$script:logoStream = $null
if (Test-Path $htmlPath) {
    try {
        $rawHtml = [System.IO.File]::ReadAllText($htmlPath, [System.Text.Encoding]::UTF8)
        $b64Matches = [regex]::Matches($rawHtml, 'data:image/png;base64,([A-Za-z0-9+/=]+)')
        $logoB64 = $null
        foreach ($m in $b64Matches) {
            $v = $m.Groups[1].Value
            if (($null -eq $logoB64) -or ($v.Length -gt $logoB64.Length)) { $logoB64 = $v }
        }
        if ($logoB64) {
            $logoBytes = [Convert]::FromBase64String($logoB64)
            $script:logoStream = New-Object System.IO.MemoryStream(,$logoBytes)
            $script:logoImg = [System.Drawing.Image]::FromStream($script:logoStream)
        }
    } catch { $script:logoImg = $null }
}

# 노래신청 QR 이미지 (내장 Base64에서 로드)
$script:qrImg = $null
$script:qrStream = $null
try {
    $qrBytes = [Convert]::FromBase64String(($QR_BASE64 -replace "\s", ""))
    $script:qrStream = New-Object System.IO.MemoryStream(,$qrBytes)
    $script:qrImg = [System.Drawing.Image]::FromStream($script:qrStream)
} catch {
    Write-Host "[경고] 내장 QR 이미지를 읽지 못했습니다: $_" -ForegroundColor Yellow
}

# 포토 영수증 상단 로고 이미지 (내장 Base64에서 로드)
$script:photoLogoImg = $null
$script:photoLogoStream = $null
try {
    $plBytes = [Convert]::FromBase64String(($PHOTO_LOGO_BASE64 -replace "\s", ""))
    $script:photoLogoStream = New-Object System.IO.MemoryStream(,$plBytes)
    $script:photoLogoImg = [System.Drawing.Image]::FromStream($script:photoLogoStream)
} catch {
    $script:photoLogoImg = $null
    Write-Host "[경고] 내장 포토 로고 이미지를 읽지 못했습니다: $_" -ForegroundColor Yellow
}

# 글자가 용지 폭을 넘으면 조금씩 줄여서 맞추는 도우미
# (줄바꿈 없는 왼쪽 정렬 기준으로 실제 글자 폭을 재서 판단)
function Get-FitFont {
    param(
        [System.Drawing.Graphics]$g,
        [string]$text,
        [System.Drawing.Font]$baseFont,
        [float]$maxWidth,
        [single]$minSize = 8
    )
    $mfmt = New-Object System.Drawing.StringFormat
    $mfmt.Alignment = [System.Drawing.StringAlignment]::Near
    $mfmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap
    $f = $baseFont
    while ($f.Size -gt $minSize) {
        $sz = $g.MeasureString($text, $f, 10000, $mfmt)
        if ($sz.Width -le $maxWidth) { break }
        $next = [single]([Math]::Max($minSize, [Math]::Round($f.Size - 0.5, 1)))
        $nf = New-Object System.Drawing.Font($baseFont.FontFamily, $next, $baseFont.Style)
        if ($f -ne $baseFont) { $f.Dispose() }
        $f = $nf
    }
    $mfmt.Dispose()
    return $f
}

# 기존 영수증 카드 출력 (includeQr = $true 이면 하단에 노래신청 QR도 추가)
function Print-ReceiptText {
    param([string]$text, [bool]$includeQr = $false)

    if ($text -notmatch "17:00") { $text = $text.TrimEnd() + "`n서부시장 노가리집`n매일 17:00 - 02:00" }

    $doc = New-Object System.Drawing.Printing.PrintDocument
    $doc.DocumentName = "노가리집 영수증 카드"
    $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(8, 8, 10, 15)
    $fontTitle = New-Object System.Drawing.Font("맑은 고딕", 11.5, [System.Drawing.FontStyle]::Bold)
    $fontBody  = New-Object System.Drawing.Font("맑은 고딕", 9.5)

    $script:rcLines = $text -split "`r?`n"
    $script:rcIdx = 0
    $script:rcLogoDone = ($null -eq $script:logoImg)
    $script:rcQrDone = ((-not $includeQr) -or ($null -eq $script:qrImg))

    $doc.add_PrintPage({
        param($s, $e)
        $g = $e.Graphics
        $w = [float][Math]::Min($e.MarginBounds.Width, 275)
        $y = [float]$e.MarginBounds.Top
        $x = [float]$e.MarginBounds.Left
        $fmt = New-Object System.Drawing.StringFormat
        $fmt.Alignment = [System.Drawing.StringAlignment]::Center

        while ($script:rcIdx -lt $script:rcLines.Count) {
            $ln = if ([string]::IsNullOrEmpty($script:rcLines[$script:rcIdx])) { " " } else { $script:rcLines[$script:rcIdx] }
            $f = if ($script:rcIdx -eq 0) { $fontTitle } else { $fontBody }
            $sz = $g.MeasureString($ln, $f, [int]$w, $fmt)
            $rect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($sz.Height + 4))
            $g.DrawString($ln, $f, [System.Drawing.Brushes]::Black, $rect, $fmt)
            $y += [float]($sz.Height + 4)
            $script:rcIdx++
            if ($y -gt ($e.MarginBounds.Bottom - 20)) { $e.HasMorePages = $true; return }
        }

        if (-not $script:rcLogoDone) {
            $imgW = [float]210
            $imgH = [float]($imgW * $script:logoImg.Height / $script:logoImg.Width)
            if (($y + 8 + $imgH) -gt $e.MarginBounds.Bottom) { $e.HasMorePages = $true; return }
            $imgX = [float]($x + ($w - $imgW) / 2)
            $y += [float]8
            $g.DrawImage($script:logoImg, $imgX, $y, $imgW, $imgH)
            $y += $imgH
            $script:rcLogoDone = $true
        }

        if (-not $script:rcQrDone) {
            $caption = "♪ 노래 신청"
            $capSz = $g.MeasureString($caption, $fontBody, [int]$w, $fmt)
            $qW = [float]160   # v3: Doodle QR 80% (v2 200/100in -> 160/100in)
            $qH = [float]($qW * $script:qrImg.Height / $script:qrImg.Width)
            if (($y + 10 + $capSz.Height + 4 + $qH) -gt $e.MarginBounds.Bottom) { $e.HasMorePages = $true; return }
            $y += [float]10
            $capRect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($capSz.Height + 4))
            $g.DrawString($caption, $fontBody, [System.Drawing.Brushes]::Black, $capRect, $fmt)
            $y += [float]($capSz.Height + 4)
            $qX = [float]($x + ($w - $qW) / 2)
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
            $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
            $g.DrawImage($script:qrImg, $qX, $y, $qW, $qH)
            $y += $qH
            $script:rcQrDone = $true
        }

        $e.HasMorePages = $false
    })

    $doc.Print()
    $fontTitle.Dispose()
    $fontBody.Dispose()
    $doc.Dispose()
}

# ── QR 영수증용 아이콘 (GDI+ 도형으로 직접 그린다 — 이모지/□ 깨짐 없음) ─────────────────────────
# 음표 아이콘(♪ 두 개를 이어 붙인 ♫ 모양). 정규화 상자 100×100, $h = 아이콘 높이(1/100in)
function Draw-NoteIcon {
    param([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$h)
    $s = [float]($h / 100.0)
    $brush = [System.Drawing.Brushes]::Black

    # 꼬리 연결 빔
    $pts = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new([float]($x + 34 * $s), [float]($y + 16 * $s)),
        [System.Drawing.PointF]::new([float]($x + 90 * $s), [float]($y + 2 * $s)),
        [System.Drawing.PointF]::new([float]($x + 90 * $s), [float]($y + 18 * $s)),
        [System.Drawing.PointF]::new([float]($x + 34 * $s), [float]($y + 32 * $s))
    )
    $g.FillPolygon($brush, $pts)
    # 두 기둥
    $g.FillRectangle($brush, [float]($x + 34 * $s), [float]($y + 16 * $s), [float](8 * $s), [float](60 * $s))
    $g.FillRectangle($brush, [float]($x + 82 * $s), [float]($y + 2 * $s), [float](8 * $s), [float](64 * $s))
    # 두 음표 머리 (살짝 기울인 타원)
    $st = $g.Save()
    $g.TranslateTransform([float]($x + 22 * $s), [float]($y + 76 * $s))
    $g.RotateTransform([float]-20)
    $g.FillEllipse($brush, [float](-17 * $s), [float](-12 * $s), [float](34 * $s), [float](24 * $s))
    $g.Restore($st)
    $st = $g.Save()
    $g.TranslateTransform([float]($x + 72 * $s), [float]($y + 66 * $s))
    $g.RotateTransform([float]-20)
    $g.FillEllipse($brush, [float](-17 * $s), [float](-12 * $s), [float](34 * $s), [float](24 * $s))
    $g.Restore($st)
}

# 사진기 아이콘. 정규화 상자 100×78, $h = 아이콘 높이(1/100in), 폭 = $h * 100/78
function Draw-CameraIcon {
    param([System.Drawing.Graphics]$g, [float]$x, [float]$y, [float]$h)
    $s = [float]($h / 78.0)
    $black = [System.Drawing.Brushes]::Black
    $white = [System.Drawing.Brushes]::White

    # 위쪽 뷰파인더 돌출부
    $pts = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new([float]($x + 32 * $s), [float]($y + 0 * $s)),
        [System.Drawing.PointF]::new([float]($x + 68 * $s), [float]($y + 0 * $s)),
        [System.Drawing.PointF]::new([float]($x + 78 * $s), [float]($y + 14 * $s)),
        [System.Drawing.PointF]::new([float]($x + 22 * $s), [float]($y + 14 * $s))
    )
    $g.FillPolygon($black, $pts)
    # 몸체
    $g.FillRectangle($black, [float]($x + 0 * $s), [float]($y + 12 * $s), [float](100 * $s), [float](66 * $s))
    # 플래시
    $g.FillEllipse($white, [float]($x + 77 * $s), [float]($y + 21 * $s), [float](10 * $s), [float](10 * $s))
    # 렌즈 (흰 테 → 검은 원 → 흰 하이라이트)
    $g.FillEllipse($white, [float]($x + 23 * $s), [float]($y + 23 * $s), [float](46 * $s), [float](46 * $s))
    $g.FillEllipse($black, [float]($x + 30.5 * $s), [float]($y + 30.5 * $s), [float](31 * $s), [float](31 * $s))
    $g.FillEllipse($white, [float]($x + 35 * $s), [float]($y + 35 * $s), [float](10 * $s), [float](10 * $s))
}

# [아이콘][간격][글자] 묶음을 영역 가운데에 그린다. 글자가 영역보다 길면 0.5pt 씩 줄여 맞춘다.
# $icon = "note" | "camera" | ""   ·   반환값 = 이 줄이 차지한 높이(1/100in)
function Draw-IconTextLine {
    param(
        [System.Drawing.Graphics]$g,
        [float]$areaX,
        [float]$areaW,
        [float]$y,
        [string]$text,
        [System.Drawing.Font]$font,
        [string]$icon,
        [float]$minSize = 8.0
    )
    $fmtNear = New-Object System.Drawing.StringFormat
    $fmtNear.Alignment = [System.Drawing.StringAlignment]::Near
    $fmtNear.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap

    $useFont = $font
    $sz = $g.MeasureString($text, $useFont, 10000, $fmtNear)
    while ($true) {
        $em = [float]($useFont.Size / 72.0 * 100.0)
        $ih = [float]($em * 0.85)
        $iw = 0.0
        if ($icon -eq "note") { $iw = [float]$ih }
        elseif ($icon -eq "camera") { $iw = [float]($ih * 100.0 / 78.0) }
        $gp = 0.0
        if ($iw -gt 0) { $gp = [float]($ih * 0.32) }
        $need = [float]($iw + $gp + $sz.Width)
        if (($need -le $areaW) -or ($useFont.Size -le $minSize)) { break }
        $nextSize = [single]([Math]::Max($minSize, [Math]::Round($useFont.Size - 0.5, 1)))
        $nf = New-Object System.Drawing.Font($font.FontFamily, $nextSize, $font.Style)
        if ($useFont -ne $font) { $useFont.Dispose() }
        $useFont = $nf
        $sz = $g.MeasureString($text, $useFont, 10000, $fmtNear)
    }

    $boxH = [float]$sz.Height
    $groupW = [float]($iw + $gp + $sz.Width)
    $gx = [float]($areaX + ($areaW - $groupW) / 2.0)
    if ($gx -lt $areaX) { $gx = $areaX }
    if ($icon -eq "note") {
        Draw-NoteIcon -g $g -x $gx -y ([float]($y + ($boxH - $ih) / 2.0)) -h $ih
    } elseif ($icon -eq "camera") {
        Draw-CameraIcon -g $g -x $gx -y ([float]($y + ($boxH - $ih) / 2.0)) -h $ih
    }
    $tx = [float]($gx + $iw + $gp)
    $rect = [System.Drawing.RectangleF]::new($tx, $y, [float]($sz.Width + 6), [float]($boxH + 4))
    $g.DrawString($text, $useFont, [System.Drawing.Brushes]::Black, $rect, $fmtNear)
    $fmtNear.Dispose()
    if ($useFont -ne $font) { $useFont.Dispose() }
    return [float]($boxH + 4)
}

# 테이블 배치용 노래신청 QR 영수증 (v3.1 — 실제 로고 + 아이콘 문구 2줄 + Doodle QR + 안내 2줄 + 영업시간)
function Print-MusicQrReceipt {
    $doc = New-Object System.Drawing.Printing.PrintDocument
    $doc.DocumentName = "노래신청 QR 영수증"
    $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(8, 8, 10, 15)
    $fontTitle = New-Object System.Drawing.Font("맑은 고딕", 17, [System.Drawing.FontStyle]::Bold)
    $fontSub   = New-Object System.Drawing.Font("맑은 고딕", 12.5, [System.Drawing.FontStyle]::Bold)
    $fontLine1 = New-Object System.Drawing.Font("맑은 고딕", 10.5, [System.Drawing.FontStyle]::Bold)
    $fontLine2 = New-Object System.Drawing.Font("맑은 고딕", 9.5, [System.Drawing.FontStyle]::Regular)
    $fontFoot  = New-Object System.Drawing.Font("맑은 고딕", 9, [System.Drawing.FontStyle]::Regular)

    $doc.add_PrintPage({
        param($s, $e)
        $g = $e.Graphics
        $w = [float][Math]::Min($e.MarginBounds.Width, 275)
        $x = [float]$e.MarginBounds.Left
        $y = [float]$e.MarginBounds.Top
        $fmt = New-Object System.Drawing.StringFormat
        $fmt.Alignment = [System.Drawing.StringAlignment]::Center
        $brush = [System.Drawing.Brushes]::Black
        $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 1.5)

        # 1) 상단: 실제 노가리집 로고(물고기 일러스트 + 노가리집) — v2처럼 가운데, 보기 좋은 크기 140/100in
        if ($null -ne $script:logoImg) {
            $lw = [float]140
            $lh = [float]($lw * $script:logoImg.Height / $script:logoImg.Width)
            if ($lw -gt $w) {
                $lh = [float]($lh * $w / $lw)
                $lw = $w
            }
            $lx = [float]($x + ($w - $lw) / 2.0)
            $g.DrawImage($script:logoImg, $lx, $y, $lw, $lh)
            $y += [float]($lh + 8)
        } else {
            # 로고 이미지를 못 읽었을 때만 글자로 대신 찍는다
            $t = "서부시장 노가리집"
            $ft = Get-FitFont -g $g -text $t -baseFont $fontTitle -maxWidth $w -minSize 12
            $tsz = $g.MeasureString($t, $ft, [int]$w, $fmt)
            $trect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($tsz.Height + 4))
            $g.DrawString($t, $ft, $brush, $trect, $fmt)
            $y += [float]($tsz.Height + 4)
            if ($ft -ne $fontTitle) { $ft.Dispose() }
        }

        # 2) 문구 2줄 — [음표 아이콘] 듣고 싶은 노래를 신청하세요! / [사진기 아이콘] 사진을 출력하세요!
        $y += [float](Draw-IconTextLine -g $g -areaX $x -areaW $w -y $y -text "듣고 싶은 노래를 신청하세요!" -font $fontSub -icon "note" -minSize 9.0)
        $y += [float](Draw-IconTextLine -g $g -areaX $x -areaW $w -y $y -text "사진을 출력하세요!" -font $fontSub -icon "camera" -minSize 9.0)

        # 구분선 1 — 위아래 여백 9/100in 씩 균형
        $y += [float]9
        $g.DrawLine($pen, [float]($x + 18), $y, [float]($x + $w - 18), $y)
        $y += [float]9

        # 3) qr.arman.wtf Doodle QR — 192/100in = v2(240/100in)의 80%, 캡션 없는 QR 영역만
        if ($null -ne $script:qrImg) {
            $qW = [float]192
            $qH = [float]($qW * $script:qrImg.Height / $script:qrImg.Width)
            if ($qW -gt $w) {
                $qH = [float]($qH * $w / $qW)
                $qW = $w
            }
            $qX = [float]($x + ($w - $qW) / 2.0)
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
            $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
            $g.DrawImage($script:qrImg, $qX, $y, $qW, $qH)
            $y += [float]($qH + 10)
        } else {
            $t = "QR 이미지를 불러오지 못했습니다."
            $msz = $g.MeasureString($t, $fontLine2, [int]$w, $fmt)
            $mrect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($msz.Height + 4))
            $g.DrawString($t, $fontLine2, $brush, $mrect, $fmt)
            $y += [float]($msz.Height + 10)
        }

        # 4) QR 바로 아래 안내 2줄
        $y += [float](Draw-IconTextLine -g $g -areaX $x -areaW $w -y $y -text "카메라로 QR을 찍고 제목만 검색하세요." -font $fontLine1 -icon "" -minSize 8.5)
        $y += [float](Draw-IconTextLine -g $g -areaX $x -areaW $w -y $y -text "사진은 파일첨부나 찍으시면 됩니다 ^^" -font $fontLine2 -icon "" -minSize 8.0)

        # 구분선 2
        $y += [float]9
        $g.DrawLine($pen, [float]($x + 18), $y, [float]($x + $w - 18), $y)
        $y += [float]9

        # 5) 맨 아래 영업시간
        $y += [float](Draw-IconTextLine -g $g -areaX $x -areaW $w -y $y -text "서부시장 노가리집 · 매일 17:00 - 02:00" -font $fontFoot -icon "" -minSize 7.5)

        $pen.Dispose()
        $e.HasMorePages = $false
    })

    $doc.Print()
    $fontTitle.Dispose()
    $fontSub.Dispose()
    $fontLine1.Dispose()
    $fontLine2.Dispose()
    $fontFoot.Dispose()
    $doc.Dispose()
}


# 포토 영수증 — 상단 실제 노가리집 로고(1비트 PNG) + 중앙 3:4 흑백 디더링 사진 + 하단 "언제나 행복하세요~^^" (다른 글자 없음)
#  v6.1: 상단 글자("노가리집") 대신 내장 로고 PNG($PHOTO_LOGO_BASE64)를 203dpi 점 대 점(1:1)으로 찍는다.
#  v6.2: 로고를 v6.1(320x189 = 157/100in)의 60%인 192x113(94/100in)으로 축소 · 사진-문구 여백 20/100in(5.08mm) · 하단 문구 10.5pt Regular
#  v6.3: 로고를 v6.2(192x113 = 94/100in)의 80%인 154x91(75.86/100in)으로 추가 축소 · 사진-문구 여백 20/100in · 하단 문구 10.5pt Regular 는 v6.2 그대로
#  v3.2: 로고 ↔ 사진 여백 12/100in(3.05mm) → 24/100in(6.10mm, 203dpi 약 49px)로 2배 확대 · 하단 문구 "언제나 행복하세요~^^" (10.5pt Regular 그대로)
function Print-PhotoReceipt {
    param([string]$imageBase64)

    $b64 = ($imageBase64 -replace "\s", "")
    if ([string]::IsNullOrEmpty($b64)) { throw "사진 데이터가 비어 있습니다." }
    $bytes = [Convert]::FromBase64String($b64)
    $ms = New-Object System.IO.MemoryStream(,$bytes)
    $img = $null
    try {
        $img = [System.Drawing.Image]::FromStream($ms)
    } catch {
        throw "사진 PNG를 읽지 못했습니다: $($_.Exception.Message)"
    }
    if ($null -eq $img) { throw "사진 PNG를 읽지 못했습니다." }

    $script:photoImg = $img

    $doc = New-Object System.Drawing.Printing.PrintDocument
    $doc.DocumentName = "포토 영수증"
    $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(8, 8, 10, 15)
    $fontTitle = New-Object System.Drawing.Font("맑은 고딕", 26, [System.Drawing.FontStyle]::Bold)
    $fontFoot  = New-Object System.Drawing.Font("맑은 고딕", 10.5, [System.Drawing.FontStyle]::Regular)

    $doc.add_PrintPage({
        param($s, $e)
        $g = $e.Graphics
        $w = [float][Math]::Min($e.MarginBounds.Width, 275)
        $x = [float]$e.MarginBounds.Left
        $y = [float]$e.MarginBounds.Top
        $fmt = New-Object System.Drawing.StringFormat
        $fmt.Alignment = [System.Drawing.StringAlignment]::Center
        $brush = [System.Drawing.Brushes]::Black

        # 1) 상단: 실제 노가리집 로고 (1비트 PNG — v6.3 추가 20% 축소: 203dpi에서 154px = 75.86/100in, 점 대 점 1:1, 가운데 정렬)
        $phLogo = $script:photoLogoImg
        if ($null -ne $phLogo) {
            $lgW = [float]($phLogo.Width / 203.0 * 100.0)
            $lgH = [float]($lgW * $phLogo.Height / $phLogo.Width)
            if ($lgW -gt $w) {
                $lgH = [float]($lgH * $w / $lgW)
                $lgW = $w
            }
            $lgX = [float]($x + ($w - $lgW) / 2)
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
            $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
            $g.DrawImage($phLogo, $lgX, $y, $lgW, $lgH)
            # v3.2: 로고 ↔ 사진 여백 12/100in(3.05mm) → 24/100in(6.10mm, 203dpi 약 49px) — 하단 사진-문구 여백 20/100in과 균형
            $y += [float]($lgH + 24)
        } else {
            # 로고 이미지를 못 읽었을 때만 예전처럼 글자로 대신 찍는다
            $t = "노가리집"
            $ft = Get-FitFont -g $g -text $t -baseFont $fontTitle -maxWidth $w -minSize 16
            $tsz = $g.MeasureString($t, $ft, [int]$w, $fmt)
            $trect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($tsz.Height + 4))
            $g.DrawString($t, $ft, $brush, $trect, $fmt)
            $y += [float]($tsz.Height + 8)
            if ($ft -ne $fontTitle) { $ft.Dispose() }
        }

        # 2) 중앙: 3:4 흑백 디더링 사진 — 203dpi 감열지에서 점 대 점(1:1)이 되도록 폭을 계산해 그린다
        $phW = [float]($script:photoImg.Width / 203.0 * 100.0)
        $phH = [float]($phW * $script:photoImg.Height / $script:photoImg.Width)
        if ($phW -gt $w) {
            $phH = [float]($phH * $w / $phW)
            $phW = $w
        }
        $phX = [float]($x + ($w - $phW) / 2)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
        $g.DrawImage($script:photoImg, $phX, $y, $phW, $phH)
        # v6.2: 사진과 하단 문구 사이 여백 — 10/100in(2.54mm)에서 20/100in(5.08mm, 203dpi 약 41px)로 넓힘
        $y += [float]($phH + 20)

        # 3) 하단: 언제나 행복하세요~^^ (v6.2: 10.5pt Regular — v6.1 15pt 굵게의 70% · v3.2: 문구 뒤 ~^^ 추가)
        $t = "언제나 행복하세요~^^"
        $ff = Get-FitFont -g $g -text $t -baseFont $fontFoot -maxWidth $w -minSize 8
        $fsz = $g.MeasureString($t, $ff, [int]$w, $fmt)
        $frect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($fsz.Height + 4))
        $g.DrawString($t, $ff, $brush, $frect, $fmt)
        $y += [float]($fsz.Height + 4)
        if ($ff -ne $fontFoot) { $ff.Dispose() }

        $e.HasMorePages = $false
    })

    $doc.Print()
    $fontTitle.Dispose()
    $fontFoot.Dispose()
    $doc.Dispose()
    $script:photoImg = $null
    $img.Dispose()
    $ms.Dispose()
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$port/")
try {
    $listener.Start()
} catch {
    Write-Host "[오류] 8080 포트를 열지 못했습니다. 'run-nogari-printer.bat'을 우클릭 -> '관리자 권한으로 실행' 해주세요." -ForegroundColor Red
    Write-Host $_
    Read-Host "엔터를 누르면 종료합니다"
    exit 1
}

$defaultPrinter = (New-Object System.Drawing.Printing.PrinterSettings).PrinterName
$logoState = if ($null -ne $script:logoImg) { "OK" } else { "없음" }
$qrState = if ($null -ne $script:qrImg) { "OK" } else { "없음" }
$photoLogoState = if ($null -ne $script:photoLogoImg) { "OK" } else { "없음" }
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  서부시장 노가리집 영수증 프린터 서버 v3 (Doodle QR · 포토 영수증)" -ForegroundColor Green
Write-Host "  연결된 기본 프린터: $defaultPrinter" -ForegroundColor Yellow
Write-Host "  로고: $logoState / Doodle QR: $qrState / 포토 로고: $photoLogoState" -ForegroundColor Yellow
Write-Host "  폰 브라우저에서 아래 주소로 들어가세요:" -ForegroundColor White
foreach ($ip in $localIPs) {
    Write-Host "    http://${ip}:$port/" -ForegroundColor Cyan
}
Write-Host "  (종료하려면 이 창을 닫으세요)" -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Cyan

while ($listener.IsListening) {
    try {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response

        $res.Headers.Add("Access-Control-Allow-Origin", "*")
        $res.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $res.Headers.Add("Access-Control-Allow-Headers", "Content-Type")

        if ($req.HttpMethod -eq "OPTIONS") {
            $res.StatusCode = 204
            $res.Close()
            continue
        }

        if ($req.HttpMethod -eq "GET") {
            if (Test-Path $htmlPath) {
                $bytes = [System.IO.File]::ReadAllBytes($htmlPath)
                $res.ContentType = "text/html; charset=utf-8"
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $msg = [System.Text.Encoding]::UTF8.GetBytes("nogari-card.html 파일이 같은 폴더에 없습니다.")
                $res.StatusCode = 404
                $res.ContentType = "text/plain; charset=utf-8"
                $res.OutputStream.Write($msg, 0, $msg.Length)
            }
            $res.Close()
            continue
        }

        if ($req.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
            $body = $reader.ReadToEnd()
            $reader.Close()

            $mode = "receipt"
            $includeQr = $false
            $text = $body
            $photoB64 = ""
            $trim = $body.Trim()

            # JSON 요청({mode:"music_qr", ...} / {mode:"receipt", includeQr:true, text:"..."})과
            # 예전 일반 텍스트 요청 둘 다 지원
            if ($trim.StartsWith("{")) {
                try {
                    $j = $trim | ConvertFrom-Json
                } catch {
                    $bad = [System.Text.Encoding]::UTF8.GetBytes("ERROR: JSON 형식 오류")
                    $res.StatusCode = 400
                    $res.ContentType = "text/plain; charset=utf-8"
                    $res.OutputStream.Write($bad, 0, $bad.Length)
                    $res.Close()
                    continue
                }
                if ($j.mode -eq "music_qr") {
                    $mode = "music_qr"
                } elseif ($j.mode -eq "photo") {
                    $mode = "photo"
                    if ($null -ne $j.imageBase64) { $photoB64 = [string]$j.imageBase64 }
                } else {
                    if ($null -ne $j.text) { $text = [string]$j.text } else { $text = "" }
                    if ($j.includeQr -eq $true) { $includeQr = $true }
                }
            } elseif ($trim -match "__MUSIC_QR__") {
                $mode = "music_qr"
            } else {
                $text = $body
            }

            if (($mode -eq "receipt") -and [string]::IsNullOrWhiteSpace($text)) {
                $bad = [System.Text.Encoding]::UTF8.GetBytes("ERROR: 인쇄할 내용이 비어 있습니다.")
                $res.StatusCode = 400
                $res.ContentType = "text/plain; charset=utf-8"
                $res.OutputStream.Write($bad, 0, $bad.Length)
                $res.Close()
                continue
            }
            if (($mode -eq "photo") -and [string]::IsNullOrWhiteSpace($photoB64)) {
                $bad = [System.Text.Encoding]::UTF8.GetBytes("ERROR: 사진 데이터가 비어 있습니다.")
                $res.StatusCode = 400
                $res.ContentType = "text/plain; charset=utf-8"
                $res.OutputStream.Write($bad, 0, $bad.Length)
                $res.Close()
                continue
            }

            $label = "영수증 카드"
            if ($mode -eq "music_qr") { $label = "노래신청 QR 영수증" }
            elseif ($mode -eq "photo") { $label = "포토 영수증" }
            elseif ($includeQr) { $label = "영수증 카드 + 노래신청 QR" }
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 인쇄 요청 수신 ($label):" -ForegroundColor Green
            if ($mode -eq "photo") {
                Write-Host ("  사진 데이터 " + $photoB64.Length + "글자 (base64 PNG)") -ForegroundColor Gray
            } else {
                Write-Host $body -ForegroundColor Gray
            }

            try {
                if ($mode -eq "music_qr") {
                    Print-MusicQrReceipt
                } elseif ($mode -eq "photo") {
                    Print-PhotoReceipt -imageBase64 $photoB64
                } else {
                    Print-ReceiptText -text $text -includeQr $includeQr
                }
                $ok = [System.Text.Encoding]::UTF8.GetBytes("OK")
                $res.StatusCode = 200
                $res.ContentType = "text/plain; charset=utf-8"
                $res.OutputStream.Write($ok, 0, $ok.Length)
            } catch {
                Write-Host "[오류] 인쇄 실패: $_" -ForegroundColor Red
                $errMsg = [System.Text.Encoding]::UTF8.GetBytes("ERROR: " + $_.Exception.Message)
                $res.StatusCode = 500
                $res.ContentType = "text/plain; charset=utf-8"
                $res.OutputStream.Write($errMsg, 0, $errMsg.Length)
            }
            $res.Close()
            continue
        }

        $res.StatusCode = 405
        $res.Close()
    } catch {
        Write-Host "[오류] $_" -ForegroundColor Red
    }
}
