# 서부시장 노가리집 영수증 프린터 v3 설치/업데이트 (관리자 PowerShell용)
#
# [방법 1] 인터넷에서 한 줄 (관리자 PowerShell에 붙여넣고 엔터) -> README.md 참고
# [방법 2] 이 파일이 들어 있는 폴더를 통째로 포스 PC에 받아 둔 경우:
#     powershell -NoProfile -ExecutionPolicy Bypass -File .\install-update.ps1
#
# 하는 일:
#   1) 8080 포트를 쓰는 기존 프린터 서버(nogari-printer.ps1)와 포토 인쇄기(nogari-photo-printer.ps1) 종료
#   2) C:\nogari-printer 기존 파일을 backup-<날짜시각> 폴더로 백업
#   3) 새 파일 6종 복사(같은 폴더에 있으면 복사, 없으면 BaseUrl에서 다운로드)
#   4) nogari-printer.ps1 · nogari-photo-printer.ps1을 UTF-8 BOM으로 저장 (한글 깨짐 방지)
#   5) run.bat도 같이 갱신하고 새 프린터 서버 + 포토 인쇄기를 새 창에서 실행
param(
    [string]$BaseUrl = "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v3",
    [string]$TargetDir = "C:\nogari-printer",
    [switch]$NoStart
)

$ErrorActionPreference = "Stop"
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

$files = @("nogari-card.html", "nogari-printer.ps1", "nogari-photo-printer.ps1", "run-nogari-printer.bat", "run-nogari-photo-printer.bat", "doodle-qr-80.png")
$srcDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[안내] 관리자 권한이 아닙니다. 방화벽/URL 예약은 이미 되어 있으면 그대로 동작합니다." -ForegroundColor Yellow
}

Write-Host "== 서부시장 노가리집 영수증 프린터 v3 업데이트 ==" -ForegroundColor Cyan

# 1) 기존 프린터 서버(8080)와 포토 인쇄기 종료
try {
    $conns = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        $proc = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
        if ($proc -and ($proc.ProcessName -match "powershell|pwsh")) {
            Write-Host "  기존 프린터 서버 종료 (PID $($proc.Id))" -ForegroundColor Yellow
            Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
            Start-Sleep -Milliseconds 800
        } elseif ($proc) {
            Write-Host "  [경고] 8080 포트를 다른 프로그램($($proc.ProcessName))이 쓰고 있습니다. 먼저 닫아 주세요." -ForegroundColor Red
        }
    }
} catch { }
try {
    $procs = Get-CimInstance Win32_Process -Filter "Name = 'powershell.exe' OR Name = 'pwsh.exe'" -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
        if ($p.CommandLine -and ($p.CommandLine -match "nogari-photo-printer\.ps1")) {
            Write-Host "  기존 포토 인쇄기 종료 (PID $($p.ProcessId))" -ForegroundColor Yellow
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        }
    }
} catch { }

# 2) 기존 파일 백업
if (-not (Test-Path $TargetDir)) { New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null }
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $TargetDir ("backup-" + $stamp)
$backupFiles = @("nogari-card.html", "nogari-printer.ps1", "nogari-photo-printer.ps1", "run-nogari-printer.bat", "run-nogari-photo-printer.bat", "run.bat", "nogari-jukebox-qr.png")
$madeBackup = $false
foreach ($f in $backupFiles) {
    $p = Join-Path $TargetDir $f
    if (Test-Path $p) {
        if (-not $madeBackup) {
            New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
            $madeBackup = $true
        }
        Copy-Item -Path $p -Destination (Join-Path $backupDir $f) -Force
    }
}
if ($madeBackup) { Write-Host "  기존 파일 백업: $backupDir" -ForegroundColor DarkGray }

# 3) 새 파일 복사 (같은 폴더에 있으면 복사, 없으면 다운로드)
foreach ($f in $files) {
    $dest = Join-Path $TargetDir $f
    $local = Join-Path $srcDir $f
    if (Test-Path $local) {
        Copy-Item -Path $local -Destination $dest -Force
        Write-Host "  복사: $f" -ForegroundColor Green
    } else {
        $url = $BaseUrl.TrimEnd("/") + "/" + $f
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $dest
        Write-Host "  다운로드: $f" -ForegroundColor Green
    }
}

# 4) ps1 두 파일은 UTF-8 BOM으로 저장 (한글 깨짐 방지)
foreach ($pf in @("nogari-printer.ps1", "nogari-photo-printer.ps1")) {
    $ps1Target = Join-Path $TargetDir $pf
    if (Test-Path $ps1Target) {
        $ps1Text = [System.IO.File]::ReadAllText($ps1Target, [System.Text.Encoding]::UTF8)
        [System.IO.File]::WriteAllText($ps1Target, $ps1Text, (New-Object System.Text.UTF8Encoding($true)))
    }
}

# 5) run.bat도 같은 내용으로 하나 더 둠 (예전처럼 run.bat 더블클릭해도 동작)
$batSrc = Join-Path $TargetDir "run-nogari-printer.bat"
if (Test-Path $batSrc) { Copy-Item -Path $batSrc -Destination (Join-Path $TargetDir "run.bat") -Force }

# 6) 서버 + 포토 인쇄기 시작
if ($NoStart) {
    Write-Host "  -NoStart 옵션: 서버는 직접 run.bat / run-nogari-photo-printer.bat으로 켜세요." -ForegroundColor Yellow
} else {
    $bat = Join-Path $TargetDir "run-nogari-printer.bat"
    Start-Process -FilePath $bat
    Write-Host "  새 프린터 서버를 새 창에서 실행했습니다." -ForegroundColor Green
    Start-Sleep -Milliseconds 1200
    $pbat = Join-Path $TargetDir "run-nogari-photo-printer.bat"
    if (Test-Path $pbat) {
        Start-Process -FilePath $pbat
        Write-Host "  포토 영수증 자동 인쇄기를 새 창에서 실행했습니다." -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "완료! 서버 창에 뜨는 주소(예: http://192.168.45.6:8080/)를 폰 브라우저에서 열어 확인하세요." -ForegroundColor Cyan
Write-Host "  - '🎵 노래신청 QR 영수증 출력' 버튼을 눌러 새 Doodle QR 영수증을 테스트해 보세요." -ForegroundColor Gray
Write-Host "  - 포토 인쇄기 창에는 '포토 영수증 자동 인쇄기 v3' 안내가 떠 있어야 합니다." -ForegroundColor Gray
Write-Host "  - 문제가 있으면 백업 폴더의 예전 파일로 되돌릴 수 있습니다." -ForegroundColor Gray
