# 서부시장 노가리집 영수증 프린터 서버 v2 (포트 8080)
#  - 기존: 영수증 카드 출력 (노가리 로고 + "매일 17:00 - 02:00" 자동 포함)
#  - 추가: 노래신청 QR 영수증 출력 (mode = "music_qr")
#          영수증 카드 하단에 QR 함께 찍기 (includeQr = true)
#  - 외부 API/인터넷 없이도 QR이 인쇄되도록 QR PNG를 Base64로 내장함
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$port = 8080
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$htmlPath = Join-Path $scriptDir "nogari-card.html"

# 노래신청 QR PNG (내장) - 내용: https://raonface-boop.github.io/nogari-jukebox/guest.html
# ECC H(최고 오류정정) / 흰 여백 4모듈 / 848x848px (45x45 모듈, 모듈당 16px)
$QR_BASE64 = @'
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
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
            $qW = [float]200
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

# 테이블 배치용 노래신청 QR 영수증 (전용 레이아웃)
function Print-MusicQrReceipt {
    $doc = New-Object System.Drawing.Printing.PrintDocument
    $doc.DocumentName = "노래신청 QR 영수증"
    $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(8, 8, 10, 15)
    $fontTitle = New-Object System.Drawing.Font("맑은 고딕", 15, [System.Drawing.FontStyle]::Bold)
    $fontSub   = New-Object System.Drawing.Font("맑은 고딕", 11.5, [System.Drawing.FontStyle]::Bold)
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

        # 1) 상단: 작은 노가리 로고
        if ($null -ne $script:logoImg) {
            $lw = [float]120
            $lh = [float]($lw * $script:logoImg.Height / $script:logoImg.Width)
            $lx = [float]($x + ($w - $lw) / 2)
            $g.DrawImage($script:logoImg, $lx, $y, $lw, $lh)
            $y += [float]($lh + 6)
        }

        # 2) 가게 제목 (굵게)
        $t = "서부시장 노가리집"
        $ft = Get-FitFont -g $g -text $t -baseFont $fontTitle -maxWidth $w -minSize 11
        $tsz = $g.MeasureString($t, $ft, [int]$w, $fmt)
        $trect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($tsz.Height + 4))
        $g.DrawString($t, $ft, $brush, $trect, $fmt)
        $y += [float]($tsz.Height + 4)
        if ($ft -ne $fontTitle) { $ft.Dispose() }

        # 3) 안내 문구
        $t = "♪ 오늘 밤, 듣고 싶은 노래를 신청하세요!"
        $fs = Get-FitFont -g $g -text $t -baseFont $fontSub -maxWidth $w -minSize 9
        $ssz = $g.MeasureString($t, $fs, [int]$w, $fmt)
        $srect = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($ssz.Height + 4))
        $g.DrawString($t, $fs, $brush, $srect, $fmt)
        $y += [float]($ssz.Height + 4)
        if ($fs -ne $fontSub) { $fs.Dispose() }

        # 구분선
        $y += [float]6
        $g.DrawLine($pen, [float]($x + 18), $y, [float]($x + $w - 18), $y)
        $y += [float]10

        # 4) 큼직한 노래신청 QR (폭 240/100 inch = 61mm, 80mm 감열지의 약 76%)
        if ($null -ne $script:qrImg) {
            $qW = [float]240
            $qH = [float]($qW * $script:qrImg.Height / $script:qrImg.Width)
            $qX = [float]($x + ($w - $qW) / 2)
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

        # 5) 안내 2줄
        $t = "카메라로 QR을 찍고"
        $f1 = Get-FitFont -g $g -text $t -baseFont $fontLine1 -maxWidth $w -minSize 8.5
        $s1 = $g.MeasureString($t, $f1, [int]$w, $fmt)
        $r1 = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($s1.Height + 4))
        $g.DrawString($t, $f1, $brush, $r1, $fmt)
        $y += [float]($s1.Height + 4)
        if ($f1 -ne $fontLine1) { $f1.Dispose() }

        $t = "유튜브 링크만 넣으면 순서대로 나와요"
        $f2 = Get-FitFont -g $g -text $t -baseFont $fontLine2 -maxWidth $w -minSize 8
        $s2 = $g.MeasureString($t, $f2, [int]$w, $fmt)
        $r2 = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($s2.Height + 4))
        $g.DrawString($t, $f2, $brush, $r2, $fmt)
        $y += [float]($s2.Height + 4)
        if ($f2 -ne $fontLine2) { $f2.Dispose() }

        # 구분선
        $y += [float]6
        $g.DrawLine($pen, [float]($x + 18), $y, [float]($x + $w - 18), $y)
        $y += [float]6

        # 6) 하단
        $t = "서부시장 노가리집 · 매일 17:00 - 02:00"
        $ff = Get-FitFont -g $g -text $t -baseFont $fontFoot -maxWidth $w -minSize 7.5
        $sf = $g.MeasureString($t, $ff, [int]$w, $fmt)
        $rf = [System.Drawing.RectangleF]::new($x, $y, $w, [float]($sf.Height + 4))
        $g.DrawString($t, $ff, $brush, $rf, $fmt)
        $y += [float]($sf.Height + 4)
        if ($ff -ne $fontFoot) { $ff.Dispose() }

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
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  서부시장 노가리집 영수증 프린터 서버 v2 (노래신청 QR)" -ForegroundColor Green
Write-Host "  연결된 기본 프린터: $defaultPrinter" -ForegroundColor Yellow
Write-Host "  로고: $logoState / 노래신청 QR: $qrState" -ForegroundColor Yellow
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

            $label = "영수증 카드"
            if ($mode -eq "music_qr") { $label = "노래신청 QR 영수증" }
            elseif ($includeQr) { $label = "영수증 카드 + 노래신청 QR" }
            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 인쇄 요청 수신 ($label):" -ForegroundColor Green
            Write-Host $body -ForegroundColor Gray

            try {
                if ($mode -eq "music_qr") {
                    Print-MusicQrReceipt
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
