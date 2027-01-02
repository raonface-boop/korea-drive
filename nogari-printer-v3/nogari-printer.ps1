# 서부시장 노가리집 영수증 프린터 서버 v3.3 (포트 8080)
#  - 기존: 영수증 카드 출력 (노가리 로고 + "매일 17:00 - 02:00" 자동 포함)
#  - 노래신청 QR 영수증 출력 (mode = "music_qr") — v3.1: 상단 실제 로고 + 음표/사진기 아이콘 문구
#    + v3.3: 기본 각진 고인식 QR(192/100in = v2의 80%, ECC H) + 안내 2줄 + 맨 아래 영업시간
#  - 영수증 카드 하단에 QR 함께 찍기 (includeQr = true) — 같은 기본 고인식 QR 80%
#  - 추가: 포토 영수증 출력 (mode = "photo") — v6.3: 상단 실제 노가리집 로고(1비트 PNG, 154px = v6.2 192px의 80%) + 3:4 흑백 디더링 사진 + 하단 문구(10.5pt Regular)
#          v3.2: 상단 로고 ↔ 사진 여백 12/100in → 24/100in(6.10mm, v6.2 하단 여백 20/100in과 균형) · 하단 문구 "언제나 행복하세요~^^"
#          v3.3: QR을 v3.1 Doodle QR → v2의 기본 각진 고인식 QR(ECC H, 41x41 모듈, 848x848 원본 바이트 그대로 내장)로 복귀
#          (인쇄 폭 192/100in = v2의 80%, NearestNeighbor. v3.1 QR 레이아웃 · v3.2 포토 영수증 레이아웃은 그대로)
#          (포스 PC의 nogari-photo-printer.ps1이 Firebase 대기열의 사진을 받아 이 서버로 인쇄를 요청함)
#  - 외부 API/인터넷 없이도 QR이 인쇄되도록 QR PNG를 Base64로 내장함
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$port = 8080
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$htmlPath = Join-Path $scriptDir "nogari-card.html"

# 노래신청 기본 고인식 QR PNG (내장) - 내용: https://raonface-boop.github.io/nogari-jukebox/guest.html
# v3.3: v2의 기본 각진 고인식 QR(downloads/nogari-printer-v2/nogari-jukebox-qr.png, ECC H, 41x41 모듈, 848x848)로 복귀 — 원본 PNG 바이트 그대로 내장
# 인쇄 시 192/100in(v2 240/100in의 80% ≈ 390px @203dpi)로 NearestNeighbor 보간해 또렷하게 찍음. 같은 바이트가 doodle-qr-80.png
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
            $qW = [float]160   # v3.3: 기본 QR 80% (v2 200/100in -> 160/100in)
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

# 테이블 배치용 노래신청 QR 영수증 (v3.1 레이아웃 — 실제 로고 + 아이콘 문구 2줄 + v3.3 기본 고인식 QR + 안내 2줄 + 영업시간)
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

        # 3) v3.3 기본 각진 고인식 QR(ECC H, 848x848) — 192/100in = v2(240/100in)의 80%, NearestNeighbor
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
Write-Host "  서부시장 노가리집 영수증 프린터 서버 v3.3 (기본 고인식 QR · 포토 영수증)" -ForegroundColor Green
Write-Host "  연결된 기본 프린터: $defaultPrinter" -ForegroundColor Yellow
Write-Host "  로고: $logoState / 기본 QR: $qrState / 포토 로고: $photoLogoState" -ForegroundColor Yellow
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
