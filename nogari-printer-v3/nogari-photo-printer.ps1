# 서부시장 노가리집 — 포토 영수증 자동 인쇄기 v3.1 (2027-01-02 수신 버그 수정)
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
#  v3.1 수정(2027-01-02) — "창에 아무 로그도 없고 pending 사진을 인쇄하지 않던" 문제:
#   1) 기동 직후 1초 안에 "Firebase 연결 확인 중..." → photoSettings.enabled 값 → photoQueue 대기 건수를 창에 바로 출력
#      (0건이면 처음 1회만 "대기열 정상 연결 (현재 0건 대기 중)", 1건 이상이면 즉시 건수 출력)
#   2) 항목이 1개뿐인 JSON 배열 [ {...} ] 이 Windows PowerShell 5.1 의 ConvertFrom-Json 에서
#      배열이 아닌 객체 1개로 풀려 아무것도 못 찾던 버그 수정 —
#      JavaScriptSerializer 로 읽고, 배열 / 단일 객체(.status 있음) / 키-딕셔너리 3가지 모양을 모두 처리
#   3) 통신을 curl.exe(-m 10) 우선으로 하고, 없거나 실패하면 WebClient(시간제한)로 대체.
#      GET/PATCH/DELETE 오류는 응답 내용까지 창에 그대로 출력
#   4) "포토 영수증 인쇄 시작 (id · N글자)" 로그의 문자열 결합 버그 수정
#
#  실행: run-nogari-photo-printer.bat (더블클릭) — nogari-printer.ps1(프린터 서버)과 함께 켜 두세요.
$ErrorActionPreference = "Stop"
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

$VERSION = "v3.1"
$FIREBASE = "https://nogari-jukebox-default-rtdb.asia-southeast1.firebasedatabase.app/jukebox"
$PRINTER_LOCAL = "http://127.0.0.1:8080/"
$POLL_MS = 4000
$MAX_ATTEMPTS = 3
$HTTP_TIMEOUT = 10
$PRINTER_TIMEOUT = 90

$script:attempts = @{}     # 항목 id -> 인쇄 실패 횟수 (프로그램 메모리에만)
$script:lastOfflineLog = 0
$script:useCurl = $null
$script:serializer = $null
$script:serializerChecked = $false
$script:tmpDir = Join-Path ([System.IO.Path]::GetTempPath()) "nogari-photo-printer"
try {
    if (-not (Test-Path $script:tmpDir)) { New-Item -ItemType Directory -Force -Path $script:tmpDir | Out-Null }
} catch { }

function Get-NowMs {
    # .NET 버전과 무관하게 정확한 유닉스 타임(ms) = (UTC ticks - 1970-01-01 ticks) / 10000
    return [long](([DateTime]::UtcNow.Ticks - 621355968000000000) / 10000)
}

function Write-Log {
    param([string]$Message, [string]$Color = "Gray")
    Write-Host ("[" + (Get-Date -Format 'HH:mm:ss') + "] " + $Message) -ForegroundColor $Color
}

# ---------------------------------------------------------------------------------------------------
# JSON 읽기: JavaScriptSerializer 우선 (1개짜리 배열도 절대 풀리지 않음) → 실패 시 ConvertFrom-Json
# ---------------------------------------------------------------------------------------------------
function Get-JsonSerializer {
    if ($script:serializerChecked) { return $script:serializer }
    $script:serializerChecked = $true
    try {
        Add-Type -AssemblyName System.Web.Extensions -ErrorAction Stop
        $s = New-Object System.Web.Script.Serialization.JavaScriptSerializer
        $s.MaxJsonLength = 67108864
        $script:serializer = $s
    } catch {
        $script:serializer = $null
        Write-Log ("[안내] JavaScriptSerializer 를 쓸 수 없어 ConvertFrom-Json 으로 대신 읽습니다: " + $_.Exception.Message) "Yellow"
    }
    return $script:serializer
}

function ConvertFrom-JsonText {
    param([string]$Text)
    if ($null -eq $Text) { return $null }
    $t = $Text.Trim()
    if ($t.Length -eq 0) { return $null }
    if ($t -eq "null") { return $null }
    $result = $null
    $ser = Get-JsonSerializer
    if ($null -ne $ser) {
        $result = $ser.DeserializeObject($t)
    } else {
        $result = ($t | ConvertFrom-Json)
    }
    # 배열(1개짜리 포함)이 파이프라인에서 풀리지 않도록 NoEnumerate 로 그대로 넘긴다
    Write-Output -NoEnumerate $result
}

function Get-Field {
    # JavaScriptSerializer 의 Dictionary<string,object> 와 ConvertFrom-Json 의 PSCustomObject 둘 다 지원
    param($Obj, [string]$Name)
    if ($null -eq $Obj) { return $null }
    if ($Obj -is [System.Collections.IDictionary]) {
        $has = $false
        try { if ($Obj.ContainsKey($Name)) { $has = $true } } catch { $has = $false }
        if (-not $has) {
            try {
                foreach ($k in $Obj.Keys) {
                    if ([string]$k -ceq $Name) { $has = $true; break }
                }
            } catch { }
        }
        if ($has) { return $Obj[$Name] }
        return $null
    }
    $prop = $null
    try { $prop = $Obj.PSObject.Properties[$Name] } catch { $prop = $null }
    if ($null -ne $prop) { return $prop.Value }
    return $null
}

# ---------------------------------------------------------------------------------------------------
# 통신: curl.exe -sS -m <초> 우선 (Windows 10/11 기본 내장) → 없거나 실패하면 WebClient 대체
#   모든 함수는 @{ Ok; Status; Body; Error } 를 돌려준다 (예외 던지지 않음)
# ---------------------------------------------------------------------------------------------------
function Test-HasCurl {
    if ($null -ne $script:useCurl) { return [bool]$script:useCurl }
    $found = $false
    try {
        $cmd = Get-Command "curl.exe" -ErrorAction SilentlyContinue
        if ($null -ne $cmd) { $found = $true }
    } catch { $found = $false }
    $script:useCurl = $found
    return [bool]$found
}

function Invoke-WithCurl {
    param([string]$Method, [string]$Url, [string]$Json = $null, [int]$TimeoutSec = 10)

    $bodyFile = Join-Path $script:tmpDir "req-body.json"
    $outFile  = Join-Path $script:tmpDir "resp-body.txt"
    $errFile  = Join-Path $script:tmpDir "curl-err.txt"
    try {
        foreach ($f in @($outFile, $errFile)) {
            if (Test-Path $f) { Remove-Item $f -Force -ErrorAction SilentlyContinue }
        }
    } catch { }

    $curlArgs = @("-sS", "-m", [string]$TimeoutSec, "--connect-timeout", "5", "-X", $Method, "-H", "Cache-Control: no-cache", "-H", "Expect:")
    if ($null -ne $Json) {
        [System.IO.File]::WriteAllText($bodyFile, $Json, (New-Object System.Text.UTF8Encoding($false)))
        $curlArgs += @("-H", "Content-Type: application/json; charset=utf-8", "--data-binary", ("@" + $bodyFile))
    }
    $curlArgs += @("-o", $outFile, "-w", "%{http_code}", "--stderr", $errFile, $Url)

    $codeOut = ""
    $exitCode = -1
    try {
        $codeOut = (& curl.exe @curlArgs | Out-String).Trim()
        $exitCode = $LASTEXITCODE
    } catch {
        return @{ Ok = $false; Status = 0; Body = ""; Error = ("curl 실행 실패: " + $_.Exception.Message) }
    }

    $errText = ""
    try { if (Test-Path $errFile) { $errText = [System.IO.File]::ReadAllText($errFile, [System.Text.Encoding]::UTF8).Trim() } } catch { }
    if ($exitCode -ne 0) {
        # 28 = 제한시간 초과. 프린터로 POST 한 요청이 실제로는 인쇄까지 갔을 수 있으니 WebClient 로 다시 보내지 않는다
        $noFallback = ($exitCode -eq 28)
        if ($noFallback) { $errText = $errText + " (제한시간 " + $TimeoutSec + "초 초과)" }
        return @{ Ok = $false; Status = 0; Body = ""; Error = ("curl 오류 (종료코드 " + $exitCode + "): " + $errText); NoFallback = $noFallback }
    }

    $body = ""
    try { if (Test-Path $outFile) { $body = [System.IO.File]::ReadAllText($outFile, [System.Text.Encoding]::UTF8) } } catch { }

    $status = 0
    try { [void][int]::TryParse($codeOut, [ref]$status) } catch { $status = 0 }
    if ($status -ne 200) {
        $snip = $body
        if ($snip.Length -gt 300) { $snip = $snip.Substring(0, 300) }
        return @{ Ok = $false; Status = $status; Body = $body; Error = ("HTTP " + $codeOut + " 응답: " + $snip) }
    }
    return @{ Ok = $true; Status = 200; Body = $body; Error = "" }
}

function Invoke-WithWebClient {
    param([string]$Method, [string]$Url, [string]$Json = $null, [int]$TimeoutSec = 10)
    $ms = $TimeoutSec * 1000
    $wc = New-Object System.Net.WebClient
    try {
        $wc.Encoding = [System.Text.Encoding]::UTF8
        $wc.Headers.Add("Cache-Control", "no-cache")
        $task = $null
        if ($Method -eq "GET") {
            $task = $wc.DownloadDataTaskAsync($Url)
        } elseif ($Method -eq "DELETE") {
            $wc.Headers["Content-Type"] = "application/json; charset=utf-8"
            $task = $wc.UploadStringTaskAsync($Url, "DELETE", "")
        } else {
            $wc.Headers["Content-Type"] = "application/json; charset=utf-8"
            if ($null -eq $Json) { $Json = "" }
            $task = $wc.UploadStringTaskAsync($Url, $Method, $Json)
        }
        if (-not $task.Wait($ms)) {
            try { $wc.CancelAsync() } catch { }
            return @{ Ok = $false; Status = 0; Body = ""; Error = ("응답 시간 초과 (" + $TimeoutSec + "초)") }
        }
        if ($Method -eq "GET") {
            $bytes = $task.Result
            $txt = [System.Text.Encoding]::UTF8.GetString($bytes)
            return @{ Ok = $true; Status = 200; Body = $txt; Error = "" }
        }
        return @{ Ok = $true; Status = 200; Body = [string]$task.Result; Error = "" }
    } catch {
        $ex = $_.Exception
        if ($ex -is [System.AggregateException] -and $null -ne $ex.InnerException) { $ex = $ex.InnerException }
        if ($ex -is [System.Net.WebException]) {
            $resp = $ex.Response
            if ($null -ne $resp) {
                $code = 0
                $body = ""
                try { $code = [int]$resp.StatusCode } catch { }
                try {
                    $rs = $resp.GetResponseStream()
                    if ($null -ne $rs) {
                        $sr = New-Object System.IO.StreamReader($rs, [System.Text.Encoding]::UTF8)
                        $body = $sr.ReadToEnd()
                        $sr.Close()
                    }
                } catch { }
                return @{ Ok = $false; Status = $code; Body = $body; Error = ("HTTP " + $code + " 응답 (" + $ex.Message + ")") }
            }
        }
        return @{ Ok = $false; Status = 0; Body = ""; Error = $ex.Message }
    } finally {
        try { $wc.Dispose() } catch { }
    }
}

function Invoke-Http {
    param([string]$Method, [string]$Url, [string]$Json = $null, [int]$TimeoutSec = 10)
    $curlErr = ""
    if (Test-HasCurl) {
        $r = Invoke-WithCurl -Method $Method -Url $Url -Json $Json -TimeoutSec $TimeoutSec
        # 성공이거나, 서버가 HTTP 상태를 돌려준 경우(4xx/5xx), 제한시간 초과(curl 28)에는 그대로 사용 (같은 요청을 두 번 보내지 않음)
        if ($r.Ok -or ($r.Status -gt 0) -or $r.NoFallback) { return $r }
        $curlErr = $r.Error
    }
    $r2 = Invoke-WithWebClient -Method $Method -Url $Url -Json $Json -TimeoutSec $TimeoutSec
    if ($r2.Ok -or ($r2.Status -gt 0)) { return $r2 }
    if ($curlErr -ne "") { $r2.Error = "curl: " + $curlErr + " / WebClient: " + $r2.Error }
    return $r2
}

function Invoke-FbGet {
    param([string]$Path)
    $url = $FIREBASE + $Path
    $r = Invoke-Http -Method "GET" -Url $url -TimeoutSec $HTTP_TIMEOUT
    if (-not $r.Ok) { throw ("GET " + $Path + " 실패 — " + $r.Error) }
    $body = [string]$r.Body
    if ([string]::IsNullOrWhiteSpace($body)) { return $null }
    if ($body.Trim() -eq "null") { return $null }
    $v = ConvertFrom-JsonText -Text $body
    Write-Output -NoEnumerate $v
}

function Invoke-FbRequest {
    param([string]$Method, [string]$Path, [string]$Json = $null)
    $url = $FIREBASE + $Path
    return (Invoke-Http -Method $Method -Url $url -Json $Json -TimeoutSec $HTTP_TIMEOUT)
}

# ---------------------------------------------------------------------------------------------------
# 대기열 모양 3가지 모두 처리:
#   ① 배열 [ {...}, {...} ] (Firebase 가 키 0,1,2… 를 배열로 돌려준 경우 — 1개짜리도 포함)
#   ② 객체 1개 { status, id, imageBase64, ... }  (ConvertFrom-Json 이 1개짜리 배열을 벗겨낸 경우 → 키 "0")
#   ③ 키-딕셔너리 { "p_xxx": {...}, "3": {...} }  (항목이 지워져 키가 듬성듬성한 경우)
# ---------------------------------------------------------------------------------------------------
function Get-QueueEntries {
    param($Q)
    $list = New-Object System.Collections.ArrayList
    if ($null -eq $Q) { return @() }

    if ($Q -is [System.Array]) {
        for ($i = 0; $i -lt $Q.Length; $i++) {
            $it = $Q[$i]
            if ($null -eq $it) { continue }
            [void]$list.Add([pscustomobject]@{ Key = [string]$i; Item = $it })
        }
        return $list.ToArray()
    }

    if ($Q -is [System.Collections.IDictionary]) {
        foreach ($k in @($Q.Keys)) {
            $it = $Q[$k]
            if ($null -eq $it) { continue }
            [void]$list.Add([pscustomobject]@{ Key = [string]$k; Item = $it })
        }
        return $list.ToArray()
    }

    $hasStatusProp = $false
    try { if ($null -ne $Q.PSObject -and $null -ne $Q.PSObject.Properties["status"]) { $hasStatusProp = $true } } catch { }
    if ($hasStatusProp) {
        # ② 1개짜리 배열이 벗겨진 단일 항목 → Firebase 배열의 0번 키
        [void]$list.Add([pscustomobject]@{ Key = "0"; Item = $Q })
        return $list.ToArray()
    }

    foreach ($p in $Q.PSObject.Properties) {
        if ($null -eq $p.Value) { continue }
        [void]$list.Add([pscustomobject]@{ Key = [string]$p.Name; Item = $p.Value })
    }
    return $list.ToArray()
}

function Get-PendingEntries {
    param($Q)
    $out = New-Object System.Collections.ArrayList
    $all = @(Get-QueueEntries -Q $Q)
    foreach ($e in $all) {
        $it = $e.Item
        if ($null -eq $it) { continue }
        $status = [string](Get-Field $it "status")
        if ($status -ne "pending") { continue }
        $b64 = [string](Get-Field $it "imageBase64")
        if ([string]::IsNullOrEmpty($b64)) { continue }
        $id = [string](Get-Field $it "id")
        $at = 0.0
        try { $at = [double](Get-Field $it "at") } catch { $at = 0.0 }
        [void]$out.Add([pscustomobject]@{ Key = [string]$e.Key; Id = $id; Base64 = $b64; ImageLength = $b64.Length; At = $at })
    }
    $sorted = @($out.ToArray() | Sort-Object At)
    return $sorted
}

function Send-PhotoToLocalPrinter {
    param([string]$Base64)
    $payload = '{"mode":"photo","imageBase64":"' + $Base64 + '"}'
    $r = Invoke-Http -Method "POST" -Url $PRINTER_LOCAL -Json $payload -TimeoutSec $PRINTER_TIMEOUT
    if (-not $r.Ok) { throw $r.Error }
    return 200
}

# 인쇄가 끝난(또는 실패한) 항목 정리: 사진 데이터 즉시 삭제 → rev+1 → 항목 삭제
function Complete-PhotoItem {
    param([string]$KeyEnc, [string]$Status, [string]$Id)

    $now = Get-NowMs
    # 1) 상태 표시 + 사진 데이터(imageBase64) 즉시 삭제 (null = 키 제거)
    $patch = '{"status":"' + $Status + '","imageBase64":null,"printedAt":' + $now + '}'
    $r1 = Invoke-FbRequest -Method "PATCH" -Path ("/photoQueue/" + $KeyEnc + ".json") -Json $patch
    if ($r1.Ok) {
        Write-Log ("상태 갱신 완료: status=" + $Status + " · 사진 데이터 삭제 (" + $Id + ")") "Gray"
    } else {
        Write-Log ("[경고] 상태 갱신 실패 (" + $Id + "): " + $r1.Error) "Yellow"
    }

    # 2) rev+1 — 다른 기기(플레이어·손님 페이지)가 곧바로 새 상태를 받도록
    try {
        $root = Invoke-FbGet -Path ".json"
        $rev = 0
        $revVal = Get-Field $root "rev"
        if ($null -ne $revVal) { $rev = [int]$revVal }
        $upd = '{"rev":' + ($rev + 1) + ',"updatedAt":' + $now + '}'
        $r2 = Invoke-FbRequest -Method "PATCH" -Path ".json" -Json $upd
        if (-not $r2.Ok) { Write-Log ("[경고] rev 갱신 실패: " + $r2.Error) "Yellow" }
    } catch {
        Write-Log ("[경고] rev 갱신 실패: " + $_.Exception.Message) "Yellow"
    }

    # 3) 대기열에서 항목 삭제
    $r3 = Invoke-FbRequest -Method "DELETE" -Path ("/photoQueue/" + $KeyEnc + ".json")
    if ($r3.Ok) {
        Write-Log ("정리 완료: 사진 데이터 삭제 + 대기열에서 제거 (" + $Id + ")") "DarkGray"
    } else {
        Write-Log ("[경고] 대기열 항목 삭제 실패 (" + $Id + "): " + $r3.Error) "Yellow"
    }
}

# ===================================================================================================
# 시작
# ===================================================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ("  서부시장 노가리집 포토 영수증 인쇄기 " + $VERSION) -ForegroundColor Green
Write-Host "  - Firebase 대기열: .../jukebox/photoQueue (${POLL_MS}ms 마다 확인)" -ForegroundColor Yellow
Write-Host "  - 프린터 서버: $PRINTER_LOCAL (nogari-printer.ps1 이 켜져 있어야 합니다)" -ForegroundColor Yellow
Write-Host "  - 인쇄가 끝나면 사진 데이터는 곧바로 Firebase에서 삭제됩니다." -ForegroundColor Gray
Write-Host "  (종료하려면 이 창을 닫으세요)" -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Cyan

if (Test-HasCurl) {
    Write-Log ("통신 도구: curl.exe (요청당 " + $HTTP_TIMEOUT + "초 제한, 실패 시 WebClient 대체)") "DarkGray"
} else {
    Write-Log ("통신 도구: WebClient (curl.exe 없음 · 요청당 " + $HTTP_TIMEOUT + "초 제한)") "DarkGray"
}

Write-Log "Firebase 연결 확인 중..." "Cyan"

$script:queueConnectedLogged = $false
$script:lastEnabledState = $null
$script:lastPendingCount = -1
$script:lastErrorText = ""
$script:lastErrorAtMs = 0

while ($true) {
    try {
        # 1) 사진 출력 기능이 켜져 있는지
        $ps = Invoke-FbGet -Path "/photoSettings.json"
        $enabled = $true
        $enVal = Get-Field $ps "enabled"
        if ($null -ne $enVal) { $enabled = [bool]$enVal }

        if (($script:lastEnabledState -ne $enabled) -or ($null -eq $script:lastEnabledState)) {
            if ($enabled) {
                Write-Log "사진 출력 설정: photoSettings.enabled = true (사진 출력 ON)" "Green"
            } else {
                Write-Log "사진 출력 설정: photoSettings.enabled = false (사진 출력 OFF) — 켜질 때까지 기다립니다" "Yellow"
            }
            $script:lastEnabledState = $enabled
        }

        if (-not $enabled) {
            $script:lastErrorText = ""
            Start-Sleep -Milliseconds $POLL_MS
            continue
        }

        # 2) 대기열에서 pending 항목 찾기
        $q = Invoke-FbGet -Path "/photoQueue.json"
        $entries = @(Get-PendingEntries -Q $q)
        $pendingCount = $entries.Length
        $script:lastErrorText = ""

        if (-not $script:queueConnectedLogged) {
            $script:queueConnectedLogged = $true
            if ($pendingCount -eq 0) {
                Write-Log "대기열 정상 연결 (현재 0건 대기 중)" "Cyan"
            } else {
                Write-Log ("대기열 정상 연결 — 대기 중인 사진 " + $pendingCount + "건 발견. 곧 인쇄를 시작합니다.") "Cyan"
            }
            $script:lastPendingCount = $pendingCount
        } elseif ($pendingCount -ne $script:lastPendingCount) {
            if ($pendingCount -gt 0) {
                Write-Log ("대기 중인 사진 " + $pendingCount + "건 확인") "Yellow"
            } else {
                Write-Log "대기 중인 사진 0건 (대기열 비어 있음)" "DarkGray"
            }
            $script:lastPendingCount = $pendingCount
        }

        foreach ($en in $entries) {
            $keyEnc = [uri]::EscapeDataString($en.Key)
            $id = [string]$en.Id
            if ([string]::IsNullOrEmpty($id)) { $id = $en.Key }
            $len = [int]$en.ImageLength

            Write-Log ("포토 영수증 인쇄 시작 (" + $id + " · " + $len + "글자 · 대기열 키 " + $en.Key + ")") "Green"
            try {
                [void](Send-PhotoToLocalPrinter -Base64 $en.Base64)
                Write-Log "인쇄 완료 → 사진 데이터 삭제" "Green"
                Complete-PhotoItem -KeyEnc $keyEnc -Status "printed" -Id $id
                if ($script:attempts.ContainsKey($id)) { $script:attempts.Remove($id) }
                $script:lastPendingCount = -1
            } catch {
                $ex = $_.Exception
                $msg = $ex.Message
                $isPrinterHttpError = ($msg -match '^HTTP \d+ ')
                if (-not $isPrinterHttpError) {
                    # 프린터 서버(8080)가 꺼져 있거나 연결이 안 됨 → 사진은 그대로 두고 다음에 다시 시도
                    $nowMs = Get-NowMs
                    if (($nowMs - $script:lastOfflineLog) -gt 30000) {
                        $script:lastOfflineLog = $nowMs
                        Write-Log ("[대기] 프린터 서버(" + $PRINTER_LOCAL + ")에 연결하지 못했습니다. 사진은 지우지 않고 기다립니다. (" + $msg + ")") "Yellow"
                    }
                    break
                }
                # 프린터 서버가 오류를 돌려줌 → 몇 번까지 재시도 후 실패 처리(사진 데이터는 삭제)
                $n = 0
                if ($script:attempts.ContainsKey($id)) { $n = [int]$script:attempts[$id] }
                $n += 1
                $script:attempts[$id] = $n
                Write-Log ("[오류] 인쇄 실패 (" + $n + "/" + $MAX_ATTEMPTS + "): " + $msg) "Red"
                if ($n -ge $MAX_ATTEMPTS) {
                    Complete-PhotoItem -KeyEnc $keyEnc -Status "error" -Id $id
                    $script:attempts.Remove($id)
                    $script:lastPendingCount = -1
                }
                break
            }
        }
    } catch {
        $msg = $_.Exception.Message
        $nowMs = Get-NowMs
        if (($msg -ne $script:lastErrorText) -or (($nowMs - $script:lastErrorAtMs) -gt 30000)) {
            Write-Log ("[오류] " + $msg) "Red"
            $script:lastErrorText = $msg
            $script:lastErrorAtMs = $nowMs
        }
    }
    Start-Sleep -Milliseconds $POLL_MS
}
