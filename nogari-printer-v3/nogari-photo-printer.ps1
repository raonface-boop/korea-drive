# 서부시장 노가리집 — 포토 영수증 자동 인쇄기 v3
#
#  · Firebase Realtime Database 의 jukebox/photoQueue 를 4초마다 확인한다.
#  · status 가 "pending" 인 사진이 있으면 프린터 서버(nogari-printer.ps1, 127.0.0.1:8080)로
#    인쇄를 요청한다 (JSON: {"mode":"photo","imageBase64":"..."}).
#  · 인쇄가 끝나면 곧바로:
#       1) 그 항목을 status="printed" 로 바꾸고 imageBase64(사진 데이터)를 null 로 지운다  ← 손님 사진이 DB에 남지 않게
#       2) jukebox.rev 를 +1 (다른 기기들이 즉시 새 상태를 받도록)
#       3) photoQueue 에서 그 항목을 삭제
#  · 사진 출력 기능이 꺼져 있으면(photoSettings.enabled = false) 아무것도 하지 않고 기다린다.
#  · 프린터 서버가 꺼져 있으면(연결 실패) 사진을 지우지 않고 계속 기다렸다가 다시 시도한다.
#
#  실행: run-nogari-photo-printer.bat (더블클릭) — nogari-printer.ps1(프린터 서버)과 함께 켜 두세요.
$ErrorActionPreference = "Stop"
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

$FIREBASE = "https://nogari-jukebox-default-rtdb.asia-southeast1.firebasedatabase.app/jukebox"
$PRINTER_LOCAL = "http://127.0.0.1:8080/"
$POLL_MS = 4000
$MAX_ATTEMPTS = 3

$script:attempts = @{}     # 항목 id -> 인쇄 실패 횟수 (프로그램 메모리에만)
$script:lastOfflineLog = 0

function Get-NowMs {
    # .NET 버전과 무관하게 정확한 유닉스 타임(ms) = (UTC ticks - 1970-01-01 ticks) / 10000
    return [long](([DateTime]::UtcNow.Ticks - 621355968000000000) / 10000)
}

function Invoke-FbGet {
    param([string]$Path)
    $url = $FIREBASE + $Path
    $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Method Get -TimeoutSec 10 -Headers @{ "Cache-Control" = "no-cache" }
    $txt = [string]$r.Content
    if ([string]::IsNullOrWhiteSpace($txt) -or $txt.Trim() -eq "null") { return $null }
    return ($txt | ConvertFrom-Json)
}

function Invoke-FbPatch {
    param([string]$Path, [string]$Json)
    $url = $FIREBASE + $Path
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Json)
    return (Invoke-WebRequest -UseBasicParsing -Uri $url -Method Patch -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 10)
}

function Invoke-FbDelete {
    param([string]$Path)
    $url = $FIREBASE + $Path
    return (Invoke-WebRequest -UseBasicParsing -Uri $url -Method Delete -TimeoutSec 10)
}

# 인쇄가 끝난(또는 실패한) 항목 정리: 사진 데이터 즉시 삭제 → rev+1 → 항목 삭제
function Complete-PhotoItem {
    param([string]$KeyEnc, [string]$Status, [string]$Id)

    $now = Get-NowMs
    # 1) 상태 표시 + 사진 데이터(imageBase64) 즉시 삭제 (null = 키 제거)
    $patch = "{`"status`":`"" + $Status + "`",`"imageBase64`":null,`"printedAt`":" + $now + "}"
    try {
        Invoke-FbPatch -Path ("/photoQueue/" + $KeyEnc + ".json") -Json $patch | Out-Null
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [경고] 상태 갱신 실패: $($_.Exception.Message)" -ForegroundColor Yellow
    }

    # 2) rev+1 — 다른 기기(플레이어·손님 페이지)가 곧바로 새 상태를 받도록
    try {
        $root = Invoke-FbGet -Path ".json"
        $rev = 0
        if ($null -ne $root -and $null -ne $root.rev) { $rev = [int]$root.rev }
        $upd = "{`"rev`":" + ($rev + 1) + ",`"updatedAt`":" + $now + "}"
        Invoke-FbPatch -Path ".json" -Json $upd | Out-Null
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [경고] rev 갱신 실패: $($_.Exception.Message)" -ForegroundColor Yellow
    }

    # 3) 대기열에서 항목 삭제
    try {
        Invoke-FbDelete -Path ("/photoQueue/" + $KeyEnc + ".json") | Out-Null
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 정리 완료: 사진 데이터 삭제 + 대기열에서 제거 ($Id)" -ForegroundColor DarkGray
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [경고] 대기열 항목 삭제 실패: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

function Send-PhotoToLocalPrinter {
    param([string]$Base64)
    $payload = @{ mode = "photo"; imageBase64 = $Base64 } | ConvertTo-Json -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
    $resp = Invoke-WebRequest -UseBasicParsing -Uri $PRINTER_LOCAL -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 90
    return [int]$resp.StatusCode
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  서부시장 노가리집 포토 영수증 인쇄기 v3" -ForegroundColor Green
Write-Host "  - Firebase 대기열: .../jukebox/photoQueue (${POLL_MS}ms 마다 확인)" -ForegroundColor Yellow
Write-Host "  - 프린터 서버: $PRINTER_LOCAL (nogari-printer.ps1 이 켜져 있어야 합니다)" -ForegroundColor Yellow
Write-Host "  - 인쇄가 끝나면 사진 데이터는 곧바로 Firebase에서 삭제됩니다." -ForegroundColor Gray
Write-Host "  (종료하려면 이 창을 닫으세요)" -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Cyan

while ($true) {
    try {
        # 1) 사진 출력 기능이 켜져 있는지
        $ps = Invoke-FbGet -Path "/photoSettings.json"
        $enabled = $true
        if ($null -ne $ps -and $null -ne $ps.enabled) { $enabled = [bool]$ps.enabled }
        if (-not $enabled) { Start-Sleep -Milliseconds $POLL_MS; continue }

        # 2) 대기열에서 pending 항목 찾기
        $q = Invoke-FbGet -Path "/photoQueue.json"
        if ($null -ne $q) {
            $entries = @()
            if ($q -is [System.Array]) {
                # Firebase 가 배열(키 0,1,2…)로 돌려준 경우
                for ($idx = 0; $idx -lt $q.Length; $idx++) {
                    $it = $q[$idx]
                    if ($null -eq $it) { continue }
                    if (([string]$it.status -eq "pending") -and (-not [string]::IsNullOrEmpty([string]$it.imageBase64))) {
                        $entries += [pscustomobject]@{ Key = [string]$idx; Item = $it }
                    }
                }
            } else {
                # 항목이 지워져 키가 듬성듬성한 객체 {"3":{…},"5":{…}} 로 돌려준 경우
                foreach ($prop in $q.PSObject.Properties) {
                    $it = $prop.Value
                    if ($null -eq $it) { continue }
                    if (([string]$it.status -eq "pending") -and (-not [string]::IsNullOrEmpty([string]$it.imageBase64))) {
                        $entries += [pscustomobject]@{ Key = [string]$prop.Name; Item = $it }
                    }
                }
            }
            $entries = @($entries | Sort-Object { [double]$_.Item.at })

            foreach ($en in $entries) {
                $keyEnc = [uri]::EscapeDataString($en.Key)
                $id = [string]$en.Item.id
                if ([string]::IsNullOrEmpty($id)) { $id = $en.Key }

                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 포토 영수증 인쇄 시작 ($id · " + ([string]$en.Item.imageBase64).Length + "글자)" -ForegroundColor Green
                try {
                    $code = Send-PhotoToLocalPrinter -Base64 ([string]$en.Item.imageBase64)
                    if ($code -ne 200) { throw "프린터 서버 응답 HTTP $code" }

                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] 인쇄 완료 → 사진 데이터 삭제" -ForegroundColor Green
                    Complete-PhotoItem -KeyEnc $keyEnc -Status "printed" -Id $id
                    if ($script:attempts.ContainsKey($id)) { $script:attempts.Remove($id) }
                } catch {
                    $ex = $_.Exception
                    $hasHttp = $false
                    try { if ($null -ne $ex.Response) { $hasHttp = $true } } catch { }
                    if (-not $hasHttp) {
                        # 프린터 서버(8080)가 꺼져 있거나 연결이 안 됨 → 사진은 그대로 두고 다음에 다시 시도
                        $nowMs = Get-NowMs
                        if (($nowMs - $script:lastOfflineLog) -gt 30000) {
                            $script:lastOfflineLog = $nowMs
                            Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [대기] 프린터 서버($PRINTER_LOCAL)에 연결하지 못했습니다. 사진은 지우지 않고 기다립니다." -ForegroundColor Yellow
                        }
                        break
                    }
                    # 프린터 서버가 오류를 돌려줌 → 몇 번까지 재시도 후 실패 처리(사진 데이터는 삭제)
                    $n = 0
                    if ($script:attempts.ContainsKey($id)) { $n = [int]$script:attempts[$id] }
                    $n += 1
                    $script:attempts[$id] = $n
                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [오류] 인쇄 실패 ($n/$MAX_ATTEMPTS): $($ex.Message)" -ForegroundColor Red
                    if ($n -ge $MAX_ATTEMPTS) {
                        Complete-PhotoItem -KeyEnc $keyEnc -Status "error" -Id $id
                        $script:attempts.Remove($id)
                    }
                    break
                }
            }
        }
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [오류] $($_.Exception.Message)" -ForegroundColor Red
    }
    Start-Sleep -Milliseconds $POLL_MS
}
