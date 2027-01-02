# 🖨️ 서부시장 노가리집 영수증 프린터 v3.3 (QR 안내 영수증 v3.1 레이아웃 + v3.3 기본 고인식 QR 192/100in · 포토 영수증 v3.2 — 실제 로고 154px · `언제나 행복하세요~^^`)

포스 PC(`C:\nogari-printer\`)에서 도는 80mm 감열지 프린터 서버(`SEWOO SLK-TS100`)에
**기본 고인식 QR 노래신청 영수증(v3.1 레이아웃 — 실제 로고 · 아이콘 문구 · v3.3 기본 각진 QR 192/100in)** 과 **손님 사진을 찍어 주는 포토 영수증 자동 인쇄**를 더한 v3.3입니다. (v3.3은 QR 그림만 v3.1 Doodle QR → v2의 기본 각진 고인식 QR로 되돌렸고, v3.1 QR 레이아웃과 v3.2 포토 영수증은 그대로입니다.)

- 기존 v1 영수증 카드 출력, v2 QR 옵션은 그대로 동작합니다.
- 노래신청 QR 주소: `https://raonface-boop.github.io/nogari-jukebox/guest.html`
- QR은 **오프라인 내장**(PNG Base64)이라 외부 API/인터넷이 막혀도 인쇄됩니다.
- 포토 영수증은 Firebase Realtime Database `…/jukebox/photoQueue` 를 포스 PC가 4초마다 확인해 자동으로 찍습니다.


### 🆕 v3.3 (2027-01-02) — QR 인식률 우선: 기본 각진 고인식 QR로 복귀 (80% 크기·레이아웃 유지)
- **인식률 우선 기본 QR로 복귀 (v3.3)** — QR 그림 교체: v3.1의 `qr.arman.wtf` 손그림 Doodle QR → **v2의 기본 각진 QR**(`downloads/nogari-printer-v2/nogari-jukebox-qr.png`, ECC H, 41×41 모듈 = version 6, 848×848, quiet zone 6모듈)로 복귀. 어두운 매장 조명·감열지에서 Doodle 낙서 획이 기본 카메라에 잘 안 잡히던 문제 때문입니다.
- **값**: `nogari-printer.ps1` `$QR_BASE64`, `nogari-card.html` `QR_IMG_URL` 미리보기, `doodle-qr-80.png` 모두 **v2 QR 원본 PNG 바이트 그대로**(2,817B, base64 3,756자, sha256 `6c74cd9c…`)로 교체. 파일명 `doodle-qr-80.png` 는 `install-update.ps1` 호환 때문에 그대로 둡니다.
- **레이아웃·크기 그대로**: 인쇄 크기는 **192/100in(≈48.8mm, v2 240/100in의 80%)**, `NearestNeighbor` 보간 그대로. v3.1 QR 안내 영수증 레이아웃(로고 · ♫/📷 문구 · QR · 안내 2줄 · 영업시간)과 v3.2 포토 영수증(`$lgH + 24`, `언제나 행복하세요~^^`)은 한 줄도 바뀌지 않았습니다.
- **디코딩 검증**: 최종 영수증 미리보기(`work/nogari-v3-3-qa/receipt-qr-sample-v33.png`)에서 **zxingcpp·OpenCV `QRCodeDetector` 둘 다** `https://raonface-boop.github.io/nogari-jukebox/guest.html` 디코딩 통과(전체·QR 영역·여백 크롭 모두). v3.1 Doodle QR은 OpenCV 기본 검출기에서 실패했었습니다.
- 바뀌는 파일: `nogari-printer.ps1` · `nogari-card.html` · `doodle-qr-80.png` · `doodle-qr-verify-log.txt` · `README.md` (`nogari-photo-printer.ps1` · `install-update.ps1` 변경 없음).

### 🆕 v3.2 (2027-01-02) — 포토 영수증 로고↔사진 여백 확대 · 하단 문구 `언제나 행복하세요~^^`
- **상단 로고 ↔ 사진 여백 2배 확대**: `12/100in`(3.05mm, 203dpi 약 24px) → **`24/100in`(6.10mm, 203dpi 약 49px)**. 하단 `사진 ↔ 문구` 여백 20/100in(5.08mm)과 균형이 맞도록 로고 아래 여백만 넓혔습니다(`$y += [float]($lgH + 24)`).
- **하단 문구**: `언제나 행복하세요` → **`언제나 행복하세요~^^`** (10.5pt Regular · 가운데 정렬 그대로).
- 상단 로고(154×91, `$PHOTO_LOGO_BASE64`)·사진(3:4, 1:1)·`사진 ↔ 문구` 여백(20/100in)·QR 안내 영수증(v3.1)은 그대로입니다. `nogari-printer.ps1` · `README.md`만 바뀝니다.

### 🆕 v3.1 (2027-01-02) — QR 안내 영수증 새 레이아웃 · 포토 인쇄기 수신 버그 수정
- **노래신청 QR 안내 영수증(`mode:"music_qr"`) 확정 레이아웃** (`nogari-printer.ps1`):
  1. 상단: 글자 `서부시장 노가리집` 삭제 → **실제 노가리집 로고**(물고기 일러스트 + 노가리집, 140/100in, 가운데 정렬)
  2. 문구 2줄: **[음표 아이콘] `듣고 싶은 노래를 신청하세요!`** / **[사진기 아이콘] `사진을 출력하세요!`** — 아이콘은 글꼴·이모지가 아니라 GDI+ 도형(원·사각형·다각형)을 직접 그려 `□` 깨짐 없음. 구분선 위아래 여백 9/100in 씩 균형
  3. **QR**: `https://qr.arman.wtf/` 에서 `style=doodle` · `ink=Black(#000000)` · `says=♥` 로 새로 뽑은 **진짜 Doodle QR**(손그림 아이콘들)을 192/100in(v2의 80%)로 인쇄. 캡션 없이 QR 영역만 1비트 흑백 390×390으로 변환해 내장
  4. QR 바로 아래: `카메라로 QR을 찍고 제목만 검색하세요.` / `사진은 파일첨부나 찍으시면 됩니다 ^^`
  5. 맨 아래: `서부시장 노가리집 · 매일 17:00 - 02:00`
  - `nogari-card.html`(8080 페이지)의 QR 미리보기·문구도 같은 새 Doodle QR로 갱신. `doodle-qr-80.png`·`doodle-qr-verify-log.txt`도 새 QR 기준으로 교체
- **포토 인쇄기(`nogari-photo-printer.ps1`) v3.1** — "창에 아무 로그도 없고 pending 사진을 인쇄하지 않던" 문제 수정:
  - 기동 직후 `[HH:mm:ss] Firebase 연결 확인 중...` → `사진 출력 설정: photoSettings.enabled = true/false` → `대기열 정상 연결 (현재 0건 대기 중)` 또는 `대기열 정상 연결 — 대기 중인 사진 N건 발견` 을 1초 안에 출력
  - **원인**: Windows PowerShell 5.1 의 `ConvertFrom-Json` 이 **1개짜리 배열 `[ {...} ]` 을 배열이 아닌 객체 1개로 풀어버려** `$q -is [System.Array]` 가 거짓 → 아무 항목도 못 찾고 조용히 넘어감
  - 수정: `JavaScriptSerializer`(1개짜리 배열도 그대로 유지)로 읽고, **①배열 ②단일 객체(.status 있음 → 배열 0번 키) ③키-딕셔너리** 3가지 모양을 모두 처리
  - 통신을 `curl.exe -sS -m 10` 우선(Windows 10/11 내장)으로 하고, 없거나 실패하면 `WebClient`(시간제한)로 대체. GET/PATCH/DELETE 실패는 응답 내용까지 `[오류]`/`[경고]`로 창에 출력
  - `포토 영수증 인쇄 시작 (id · N글자)` 로그 문자열 결합 버그 수정

### 🆕 v6.3 (2027-01-02) — 포토 영수증 상단 로고 20% 추가 축소
- **상단 로고 20% 추가 축소**: v6.2 192×113(94/100in) → **154×91(75.86/100in, 792B)**. `$PHOTO_LOGO_BASE64`를 원본 `assets/logo-full.png`에서 빈 여백만 정리한 320×189 배치를 거쳐 회색조 LANCZOS + 1비트 임계값 190으로 리샘플링해 교체. 203dpi 점 대 점(1:1)·가운데 정렬.
- 손님 화면(`guest.html`) 미리보기 로고 폭도 50.4% → **40.3%** (50.4 × 0.8). 사진·여백 20/100in·`언제나 행복하세요` 10.5pt Regular 등 나머지는 v6.2 그대로. 파일 구성(6종) 그대로이며 `nogari-printer.ps1` · `README.md`만 바뀝니다.
- 154px에서는 물고기 외곽선과 `노가리집` 글씨는 또렷하지만, 맨 아래 초소형 `서부시장 한식포차` 글씨는 픽셀 높이 8px로 일부 획이 뭉개져 보일 수 있습니다.

### 🆕 v6.2 (2027-01-02) — 포토 영수증 미세 조정 4종
- **상단 로고 60% 축소**: v6.1 320×189(157/100in) → **192×113(94/100in)**. `$PHOTO_LOGO_BASE64`를 회색조 LANCZOS → 1비트 임계처리로 고품질 리샘플링해 내장(그림·글씨는 그대로, 크기만 60%). 203dpi 점 대 점(1:1)·가운데 정렬.
- **하단 문구**: `언제나 행복하세요` (문구 자체가 바뀜).
- **사진 ↔ 하단 문구 여백 확대**: 10/100in(2.54mm) → **20/100in(5.08mm, 203dpi 약 41px)**.
- **하단 문구 글씨**: 15pt Bold → **10.5pt Regular**(크기 70% · 굵게 해제).
- 손님 화면(`guest.html`) 미리보기도 같은 비율로 조정(로고 폭 84% → 50.4%, 사진 아래 여백 8px → 20px, 하단 문구 14px/800 → 9.8px/400). 파일 구성(6종)은 그대로이며 `nogari-printer.ps1` · `README.md`만 바뀝니다.

### 🆕 v6.1 (2027-01-02)
- **포토 영수증 상단 = 실제 노가리집 로고 이미지** (1비트 흑백 PNG 320×189, `$PHOTO_LOGO_BASE64` 내장). 텍스트 `노가리집` 대체, `@west__nohgali` 계정명은 넣지 않음.
- 손님 화면(`guest.html`)과 함께 배포: 원본 카세트 사진·`신청곡 접수 / 영수증사진 출력 접수` 타이틀·유튜브 제목 자동 조회(성공 시 미리보기만 / 실패 시만 직접 입력칸)·**사진 3:4 구도 맞춤(드래그 이동·핀치/슬라이더 확대 1.0x~3.0x·위치 초기화)**·영수증 미리보기 상단 실제 로고.
- 이번 v6.1에서 파일 구성(6종)은 그대로이며 `nogari-printer.ps1` · `README.md`만 내용이 바뀌었습니다. 기존 업데이트 한 줄(아래 방법 A)을 그대로 다시 실행하면 됩니다.

---

## 📁 파일 구성

| 파일 | 역할 |
|---|---|
| `nogari-card.html` | 폰/PC 브라우저에서 여는 인쇄 페이지 (v3.3: 기본 고인식 QR 미리보기) |
| `nogari-printer.ps1` | 프린터 서버 (포트 8080). `mode:"music_qr"` (**v3.1 레이아웃 + v3.3 기본 고인식 QR: 실제 로고 + 음표/사진기 아이콘 문구 + 기본 각진 QR 192/100in + 안내 2줄 + 영업시간**), `includeQr:true`, **`mode:"photo"` (포토 영수증 — v3.2: 상단 실제 노가리집 로고 1비트 PNG 154×91 Base64 내장 · 로고↔사진 여백 24/100in · 10.5pt Regular `언제나 행복하세요~^^`)** 처리. 기본 QR Base64 내장 |
| `nogari-photo-printer.ps1` | **포토 영수증 자동 인쇄기 v3.1** — `jukebox/photoQueue` 를 4초마다 확인 → `pending` 사진을 8080 서버로 인쇄 요청 → 인쇄 후 **사진 데이터 즉시 삭제** + 상태 정리. 기동 즉시 연결·대기 건수 로그 출력, `curl.exe` 우선 + `WebClient` 대체, 1개짜리 배열 포함 3가지 큐 모양 처리 |
| `run-nogari-printer.bat` | 프린터 서버 실행 (더블클릭). `install-update.ps1`이 `run.bat`이라는 이름으로도 하나 더 복사해 둠 |
| `run-nogari-photo-printer.bat` | 포토 인쇄기 실행 (더블클릭) |
| `doodle-qr-80.png` | **노래신청 QR** 이미지 (v3.3: v2의 기본 각진 고인식 QR, ECC H · 848×848 8비트 흑백, 2,817B — 파일명은 `install-update.ps1` 호환용으로 그대로) — `nogari-printer.ps1` 내장 base64와 같은 파일 |
| `doodle-qr-verify-log.txt` | v3.3 기본 QR 디코딩 검증 로그 (zxingcpp + OpenCV: 원본 848px·인쇄 크기 변환 8종·번짐×임계값 20/20·기울임 ±12°·거리 축소·최종 영수증 미리보기) |
| `install-update.ps1` | 포스 PC 업데이트 스크립트 (백업 → 복사/다운로드 → BOM 저장 → 서버 + 포토 인쇄기 재시작) |
| `README.md` | 이 문서 |

---

## 🚀 포스 PC에 업데이트하기 (v2 → v3)

### 방법 A — 관리자 PowerShell에 한 줄 붙여넣기 (권장, 제일 쉬움)

포스 PC에서 **관리자 권한 PowerShell**을 열고 아래 한 줄을 그대로 복사·붙여넣고 엔터:

```powershell
curl.exe -fsSL -o "$env:TEMP\nogari-update-v3.ps1" "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v3/install-update.ps1"; powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\nogari-update-v3.ps1"
```

> (`curl.exe`는 윈도우 10 1803 이상에 기본 내장. 실행 정책(ExecutionPolicy) 때문에 막히지 않도록 `-ExecutionPolicy Bypass`로 실행합니다.
> 혹시 `curl.exe`가 없다면: `$t="$env:TEMP\nogari-update-v3.ps1"; iwr -UseBasicParsing "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v3/install-update.ps1" -OutFile $t; powershell -NoProfile -ExecutionPolicy Bypass -File $t`)

이 한 줄이 하는 일:
1. `install-update.ps1`을 임시 폴더에 받아 실행
2. 8080 포트를 쓰던 기존 프린터 서버(파란 PowerShell 창)와 v3 포토 인쇄기를 종료
3. `C:\nogari-printer\backup-<날짜시각>\`에 기존 파일 백업
4. 새 파일 6종 설치 (`nogari-card.html`, `nogari-printer.ps1`, `nogari-photo-printer.ps1`, `run-nogari-printer.bat`, `run-nogari-photo-printer.bat`, `doodle-qr-80.png`) (+ `run.bat` 갱신)
5. 새 프린터 서버 + 포토 인쇄기를 각각 새 창에서 실행

> 실행 후 창이 **2개** 뜹니다.
> - **프린터 서버 창**: `서부시장 노가리집 영수증 프린터 서버 v3.3 (기본 고인식 QR · 포토 영수증)` + `로고: OK / 기본 QR: OK / 포토 로고: OK` + 폰 접속 주소(예: `http://192.168.45.6:8080/`)
> - **포토 인쇄기 창**: `서부시장 노가리집 포토 영수증 인쇄기 v3.1` + `- Firebase 대기열: .../jukebox/photoQueue (4000ms 마다 확인)` + 바로 아래 `[HH:mm:ss] Firebase 연결 확인 중...` → `사진 출력 설정: photoSettings.enabled = true` → `대기열 정상 연결 (현재 0건 대기 중)` (또는 `대기 중인 사진 N건 발견`)
>
> 두 창이 모두 떠 있어야 QR 영수증과 포토 영수증이 나옵니다. (업데이트 전에 떠 있던 예전 창은 X로 닫아도 됩니다.
> 파일은 GitHub `raonface-boop/korea-drive` 저장소의 `nogari-printer-v3/` 폴더에도 올라가 있습니다.)

### 방법 C — 포토 인쇄기만 5초 만에 바꾸기 (관리자 권한 필요 없음)

포토 인쇄기 창이 **`v3.1`이 아닐 때만** 쓰는 빠른 방법입니다. `C:\nogari-printer\nogari-photo-printer.ps1` 파일 하나만 바꿔 끼우고 창만 새로 띄웁니다. (프린터 서버 창은 그대로 두어도 됩니다. 단, QR 안내 영수증 새 디자인까지 받으려면 아래 방법 A 한 줄을 그대로 실행해 주세요.)

```powershell
curl.exe -fsSL -o "$env:USERPROFILE\nogari-photo-printer.ps1" "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v3/nogari-photo-printer.ps1"; Copy-Item "$env:USERPROFILE\nogari-photo-printer.ps1" "C:\nogari-printer\nogari-photo-printer.ps1" -Force; Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -match 'nogari-photo-printer\.ps1' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Start-Process "C:\nogari-printer\run-nogari-photo-printer.bat"
```

> 받은 파일은 GitHub에 UTF-8 BOM으로 올라가 있어 그대로 덮어써도 한글이 깨지지 않습니다. 실행 후 새로 뜬 창에 `포토 영수증 인쇄기 v3.1` 과 `대기열 정상 연결 ...` 이 보이면 성공입니다.

### 방법 B — 파일을 이미 포스 PC에 받아 둔 경우

이 폴더(`nogari-printer-v3`)를 통째로 포스 PC에 복사한 뒤, 관리자 PowerShell에서:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\nogari-printer-v3\install-update.ps1"
```

(폴더 위치가 다르면 경로만 바꾸면 됩니다. 스크립트가 있는 폴더에 파일이 있으면 그 파일을 복사하고,
없으면 GitHub에서 자동으로 다운로드합니다.)

### 🔄 되돌리기

`C:\nogari-printer\backup-<날짜시각>\` 폴더에 업데이트 직전 파일들이 그대로 있습니다.
그 폴더의 파일을 `C:\nogari-printer\`에 다시 복사하고 `run.bat`을 실행하면 v2로 돌아갑니다.
(포토 인쇄기가 따로 떠 있으면 그 창은 닫습니다.)

### 매일 켤 때

- 포스 PC를 켜면 `C:\nogari-printer\run.bat`(프린터 서버)과 `C:\nogari-printer\run-nogari-photo-printer.bat`(포토 인쇄기)을 **둘 다** 더블클릭합니다.
- 창을 닫으면 서버도 멈춥니다. 시작프로그램 등록은 아직 하지 않았습니다(원하면 `shell:startup`에 두 bat의 바로가기를 넣으면 됩니다).

---

## 🎵 노래신청 QR 영수증 (v3.1 레이아웃 + v3.3 기본 고인식 QR — 확정)

`http://<포스 PC IP>:8080/` → **🎵 노래신청 QR 영수증 출력** 버튼 (기존과 같은 버튼, 장 수 반복 출력 1~20장).

### 레이아웃 (80mm 감열지)

```
              ~~~~ 노가리 물고기 ~~~~             ← 1) 실제 노가리집 로고 (물고기 일러스트 + 노가리집, 140/100in, 가운데)
                    노 가 리 집
                  서부시장 한식포차
        ♫ 듣고 싶은 노래를 신청하세요!             ← 2) 음표 아이콘 + 12.5pt 굵게
           📷 사진을 출력하세요!                  ←    사진기 아이콘 + 12.5pt 굵게 (아이콘은 GDI+ 도형으로 직접 그림)
  ─────────────────────────────────────
        ████ 기본 고인식 QR (각진)  ████        ← 3) 192/100in (≈48.8mm, v2의 80%) · ECC H · 41×41 모듈
        ████ (quiet zone 6모듈)      ████
    카메라로 QR을 찍고 제목만 검색하세요.          ← 4) 10.5pt 굵게
       사진은 파일첨부나 찍으시면 됩니다 ^^        ←    9.5pt 보통
  ─────────────────────────────────────
    서부시장 노가리집 · 매일 17:00 - 02:00        ← 5) 9pt 보통
```

- 구분선은 문구 2줄 아래와 영업시간 위에 들어가며, 위아래 여백은 각각 **9/100in** 으로 균형을 맞췄습니다.
- 아이콘은 이모지/특수문자가 아니라 **GDI+ 도형(타원·사각형·다각형)** 으로 직접 그립니다 — 감열지에서 `□` 로 깨질 일이 없습니다.
- QR은 v2 대비 가로·세로 **80%** (v2 240/100in → **192/100in**). `영수증 하단에 노래신청 QR도 같이 찍기` 체크 옵션은 v2 200/100in → **160/100in (80%)** 이고, 이제 QR에 캡션이 박혀 있지 않아 위에 찍히는 `♪ 노래 신청` 글자만 보입니다.
- QR 내용은 그대로 `https://raonface-boop.github.io/nogari-jukebox/guest.html`.
- `nogari-card.html`(8080 페이지)의 QR 미리보기와 문구도 같은 기본 고인식 QR로 바뀌었습니다 (v3.3 · v2의 80%).

### 기본 고인식 QR (`doodle-qr-80.png`, v3.3 — v2 QR 복귀)

- **v2에서 실물 영수증 스캔이 됐던 기본 각진 QR을 그대로 되돌렸습니다**: `downloads/nogari-printer-v2/nogari-jukebox-qr.png` — ECC **H** · 41×41 모듈(version 6) · 848×848 8비트 흑백 · quiet zone 6모듈(96px) · 2,817B · sha256 `6c74cd9c9dc01df8819430c8889a948259888c6a510cb2af2e18117c8c538bbe`
- **원본 바이트 그대로** 세 곳에 들어 있습니다 — `doodle-qr-80.png` · `nogari-printer.ps1` `$QR_BASE64`(base64 3,756자, v2의 `$QR_BASE64` 와 동일) · `nogari-card.html` `QR_IMG_URL`. 인쇄할 때만 **192/100in = 389.76px @203dpi(v2 240/100in의 80%)** 로 줄여 `NearestNeighbor` 로 샘플링합니다(모듈 폭 7.35px). 카드 하단 `includeQr` 옵션은 160/100in = 325px.
- **디코딩 검증**(`doodle-qr-verify-log.txt`, **zxingcpp + OpenCV `QRCodeDetector` 둘 다**):
  - 원본 848×848: 두 검출기 모두 `https://raonface-boop.github.io/nogari-jukebox/guest.html` (zxingcpp ECC level **H**)
  - 인쇄 크기 변환 8종(192/100in GDI+ NN 390px·389px, PIL NEAREST, LANCZOS·BICUBIC 1비트, 160/100in 325px, v2 487px, 200/100in 406px): 두 검출기 모두 **8/8 통과**
  - 감열 시뮬레이션(번짐 blur 0.0~1.2 × 임계값 100/128/160/190): zxing **20/20** · OpenCV **20/20**
  - 기울임 ±3°/±6°/±10°/±12°: 두 검출기 모두 **8/8 통과** · 거리(축소) 300~150px: 두 검출기 모두 **5/5 통과**
  - 최종 영수증 미리보기(`work/nogari-v3-3-qa/receipt-qr-sample-v33.png`) — **전체(576×983)·QR 영역(390×390)·여백 크롭(460×460) 모두 두 검출기 통과**
  - 비교: v3.1 Doodle QR은 zxing만 통과하고 OpenCV 기본 검출기는 실패했습니다(원본 2000px에서도). v3.3은 둘 다 통과합니다.

---

## 📸 포토 영수증 (자동 인쇄)

### 전체 흐름

```
손님 폰 guest.html 아래쪽 「📸 영수증 사진 출력」
   카메라 촬영 / 앨범 선택 → 3:4 중앙 크롭 → 자동 밝기·대비(감마) 보정 → 흑백 디더링(Floyd–Steinberg)
   → [영수증으로 출력하기] → 384×512 1비트 PNG(payload) 를 Firebase jukebox/photoQueue 에 push
        ↓ (Firebase Realtime Database — 기존 보안 규칙의 jukebox/ 하위 그대로 사용)
포스 PC  nogari-photo-printer.ps1  (4초마다 확인)
   status == "pending" → 프린터 서버(127.0.0.1:8080)에 {"mode":"photo","imageBase64":"..."} POST
        ↓
포스 PC  nogari-printer.ps1 → Print-PhotoReceipt → SEWOO SLK-TS100 출력
        ↓ 인쇄 성공 직후
   1) photoQueue/<항목>: status="printed", imageBase64=null  ← 사진 데이터 즉시 삭제(DB에 남지 않음)
   2) jukebox.rev += 1                                   ← 플레이어·손님 화면이 곧바로 새 상태를 받음
   3) photoQueue/<항목> 삭제
```

### 포토 영수증 레이아웃 (v3.2 — 군더더기 0%)

```
        [ 실제 노가리집 로고 ]          ← 1비트 흑백 PNG 154×91 = v6.2(192×113)의 80% (물고기 + 노가리집 + 서부시장 한식포차)
                                      203dpi에서 154px = 75.86/100in, 점 대 점(1:1)·가운데 정렬
                                      ← v3.2: 로고 아래 여백 24/100in (6.10mm ≈ 49px)   [v6.3은 12/100in = 3.05mm]
        ┌──────────────────────┐
        │                      │
        │   3:4 흑백 디더링 사진    │       ← 384×512 1비트, 203dpi에서 점 대 점(1:1) ≈ 48×64mm
        │                      │
        └──────────────────────┘
                                      ← 사진 아래 여백 20/100in (5.08mm ≈ 41px)
         언제나 행복하세요~^^            ← 10.5pt Regular (가운데, v6.1 15pt 굵게의 70%)
```

- 날짜·시간·번호·URL·안내 문구·계정명(`@west__nohgali`) **없음**. **실제 로고 + 사진 + `언제나 행복하세요~^^`** 세 요소만 찍습니다.
- **v3.2 변경**: 로고 ↔ 사진 여백을 `12/100in`(3.05mm)에서 **`24/100in`(6.10mm)**로 2배 넓히고, 하단 문구를 **`언제나 행복하세요~^^`**로 바꿨습니다. 하단 `사진 ↔ 문구` 여백은 20/100in(5.08mm) 그대로라 상단이 1.02mm 더 넓어 보기 좋게 균형을 맞춥니다. `Get-FitFont` 실측상 새 문구 폭도 559px 안에 넉넉히 들어가 글자 크기는 줄지 않습니다.
- **v6.1 변경**: 상단 `노가리집` 글자(26pt)를 **실제 노가리집 로고 이미지**로 교체했습니다. `nogari-printer.ps1` 안에 `$PHOTO_LOGO_BASE64`(1비트 흑백 PNG, 320×189, 1,838B)로 내장되어 외부 파일·인터넷 없이 인쇄됩니다. (원본 `assets/logo-full.png`에서 물고기·글자 사이 빈 여백만 줄이고 고대비 1비트로 변환한 것 — 그림·글꼴은 그대로)
- **v6.2 변경**: 그 로고를 **60%(192×113, 969B)**로 고품질 리샘플링(회색조 LANCZOS → 1비트)해 `$PHOTO_LOGO_BASE64`에 다시 내장했습니다. 로고 출력 폭은 `$phLogo.Width / 203 × 100` = **94.58/100in**(203dpi 192px)로 v6.1(157.64/100in)의 정확히 60%이고, 그리기 폭이 용지 폭을 넘을 때만 줄이는 안전 코드는 그대로입니다. 로고 그림·글씨는 손대지 않았습니다.
- **v6.3 변경**: 그 로고를 **v6.2의 80%(154×91, 792B)**로 한 번 더 축소해 `$PHOTO_LOGO_BASE64`에 다시 내장했습니다. 로고 출력 폭은 `$phLogo.Width / 203 × 100` = **75.86/100in**(203dpi 154px)로 v6.2(94.58/100in)의 80%이고, 출력 좌표 계산식·여백(20/100in)·하단 문구(10.5pt Regular)는 그대로입니다. 원본은 `assets/logo-full.png`(384×315)이며 빈 여백만 정리한 320×189 배치를 회색조로 거쳐 LANCZOS → 임계값 190으로 1비트 변환했습니다. 154px에서는 맨 아래 초소형 `서부시장 한식포차` 글씨 일부 획이 뭉개져 보일 수 있습니다(154px의 한계).
- 로고 이미지를 못 읽은 경우에만 예전처럼 `노가리집` 글자로 대체 출력합니다(안전장치).
- 사진은 `NearestNeighbor` 보간으로 점 대 점 출력해 디더 무늬가 뭉개지지 않습니다.
- 시작 창에 `로고: OK / 기본 QR: OK / 포토 로고: OK`가 떠야 정상입니다.

### 포토 인쇄기 v3.1 창에서 꼭 보여야 하는 것

```
========================================
  서부시장 노가리집 포토 영수증 인쇄기 v3.1
  ...
========================================
[HH:mm:ss] 통신 도구: curl.exe (요청당 10초 제한, 실패 시 WebClient 대체)
[HH:mm:ss] Firebase 연결 확인 중...
[HH:mm:ss] 사진 출력 설정: photoSettings.enabled = true (사진 출력 ON)
[HH:mm:ss] 대기열 정상 연결 (현재 0건 대기 중)
```

- 사진이 대기 중이면 `[HH:mm:ss] 대기열 정상 연결 — 대기 중인 사진 1건 발견. 곧 인쇄를 시작합니다.` → `포토 영수증 인쇄 시작 (p_xxx · 33544글자 · 대기열 키 0)` → `인쇄 완료 → 사진 데이터 삭제` → `정리 완료: 사진 데이터 삭제 + 대기열에서 제거 (p_xxx)` 순서로 찍힙니다.
- 관리자가 OFF면 `사진 출력 설정: photoSettings.enabled = false (사진 출력 OFF) — 켜질 때까지 기다립니다` 가 한 번 찍히고 기다립니다. 다시 ON이 되면 `... = true` 가 찍힙니다.
- 통신이 실패하면 `[오류] GET /photoQueue.json 실패 — curl: ... / WebClient: ...` 처럼 원인이 그대로 찍히고, 같은 오류는 30초에 한 번씩만 다시 찍습니다.

### 무한 출력 방지 (손님 화면 + 관리자)

| 장치 | 위치 | 내용 |
|---|---|---|
| 기기당 하루 5장 | 손님 브라우저 `localStorage` (`nogari_photo_device_v1`, 날짜별) | `남은 출력: N / 5장` 표시 · 다 쓰면 버튼 잠김 |
| 매장 하루 총량 | Firebase `jukebox/photoSettings.dayCount` (기본 상한 **30장**/일) | 날짜(`day`)가 바뀌면 0부터 시작 · 상한에 닿으면 손님 화면에서 잠김 |
| 관리자 ON/OFF | `player.html` → 「📸 영수증 사진 출력」 카드 | `사진 출력 ON/OFF` 스위치 · `오늘 N / 30장` · 하루 상한 10/20/30/50/100장 선택 · `인쇄 대기 N장` |
| 중복 클릭·연타 방지 | 손님 화면 | 요청 직후 버튼 잠금 + **10초 쿨다운**, 대기열 최대 6장 |

- 관리자가 OFF(`photoSettings.enabled = false`)면 손님 화면 버튼이 잠기고 `지금은 사진 출력을 잠시 쉬고 있어요.` 안내가 뜹니다. 포토 인쇄기도 이 경우 아무것도 하지 않고 기다립니다.
- **어두운 사진 보정**: 손님 폰에서 디더링 전에 2%·98% 분위로 대비를 펴고, 평균 밝기로 감마를 정합니다(어두우면 밝게 끌어올림·너무 밝으면 살짝 눌러줌). 야간·어두운 매장 실내 사진이 새까맣게 뭉개지지 않게 하기 위함입니다.

### Firebase 데이터 (변경 없음 · 기존 규칙 그대로)

기존 `jukebox/` 하위 경로만 씁니다. **영구 보안 규칙은 다시 만질 필요 없습니다.**

```jsonc
// …/jukebox/photoSettings
{ "enabled": true, "dailyLimit": 30, "day": "2027-01-02", "dayCount": 5 }

// …/jukebox/photoQueue/<항목>  (인쇄 전)
{ "id": "p_...", "imageBase64": "<384x512 1비트 PNG base64>", "by": "3번 테이블", "at": 1767..., "status": "pending" }
// 인쇄 직후 → status:"printed", imageBase64:null → 곧바로 항목 삭제
```

- `photoQueue`·`photoSettings` 는 `jukebox` 아래에 있으므로 기존 규칙(`jukebox` 하위 허용)으로 읽고 쓸 수 있습니다.
- 손님 화면·플레이어 모두 `photoSettings`·`photoQueue` 를 상태의 일부로 보존해 저장합니다(v6). 프린터가 항목을 지워도 두 화면이 최신 상태를 반영합니다.

---

## 🔧 서버 동작 (API — v3)

`POST /` 본문은 **JSON**과 **기존 일반 텍스트** 둘 다 지원합니다.

| 요청 | 예 | 결과 |
|---|---|---|
| 기존 텍스트 | 본문에 `서부시장 노가리집\n...` 그대로 | 영수증 카드 (v1과 동일, `매일 17:00 - 02:00`·로고 자동) |
| 노래신청 QR | `{"mode":"music_qr","title":"서부시장 노가리집"}` | v3.3 기본 고인식 QR 영수증 (위 문구) |
| 마커 텍스트 | 본문에 `__MUSIC_QR__` 포함 | 노래신청 QR 영수증 |
| 카드 + QR | `{"mode":"receipt","includeQr":true,"text":"서부시장 노가리집\n..."}` | 영수증 카드 하단에 기본 QR(80%, 160/100in) 추가 |
| **포토 영수증** | `{"mode":"photo","imageBase64":"<PNG base64>"}` | 노가리집 로고(154px) + 로고↔사진 여백 24/100in + 3:4 사진 + `언제나 행복하세요~^^`(10.5pt Regular) |
| 빈 본문/잘못된 JSON/사진 없음 | — | HTTP 400 + `ERROR: ...` |

- `GET /` → `nogari-card.html` 서빙 (기존과 동일).
- 성공 시 `OK`(200), 인쇄 실패 시 `ERROR: ...`(500). 포트 8080. 관리자 권한이면 `netsh http add urlacl` + 방화벽(`NogariPrinter8080`) 자동 등록.
- 서버는 `nogari-card.html` 안 `data:image/png;base64,…` 중 **가장 긴 것**을 로고로 씁니다(로고 52,816자 > 기본 QR 3,756자 → 로고를 그대로 집음).

### QR 다시 만들기 (필요할 때)

- v3.3 QR은 `downloads/nogari-printer-v2/nogari-jukebox-qr.png`(v2의 기본 QR)을 그대로 씁니다. v2 README의 `cv2.QRCodeEncoder` 코드로 URL `https://raonface-boop.github.io/nogari-jukebox/guest.html` · ECC H 를 다시 뽑을 수 있고, 그러면 `doodle-qr-80.png` · `$QR_BASE64` · `QR_IMG_URL` 세 곳을 같은 바이트로 함께 바꿔야 합니다.
- 바꾼 뒤에는 `work/nogari-v3-3-qa/verify_qr_v33.py` 로 **zxingcpp + cv2 둘 다** 디코딩을 다시 통과시켜야 합니다.
- (v3.1 Doodle QR은 `qr.arman.wtf` 에서 뽑은 손그림 생성본이었습니다 — 인식률이 떨어져 v3.3에서 기본 QR로 되돌렸고, 생성 스크립트는 `work/nogari-v6-build/make_doodle_qr.py` 계열입니다.)

---

## ✅ 검증 기록 (2027-01-02)

### v3.3 (QR을 v2의 기본 각진 고인식 QR로 복귀 · 80% 크기·레이아웃 유지)

- **미리보기**: `work/nogari-v3-3-qa/receipt-qr-sample-v33.png` (576×983, 203dpi 1비트) — v3.1과 같은 레이아웃에서 QR만 기본 각진 QR로 바뀐 모습. 렌더 스크립트: `work/nogari-v3-3-qa/make_receipt_sample_v33.py` (GDI+ NearestNeighbor 샘플링 식 그대로: 목적지 픽셀 중심 `(i+0.5)·848/389.76 → floor`).
- **QR 값**: `doodle-qr-80.png` == `nogari-printer-v2/nogari-jukebox-qr.png`(2,817B, sha256 `6c74cd9c…`) == `$QR_BASE64` == `QR_IMG_URL`. base64 3,756자로 v2 `$QR_BASE64` 와 동일.
- **디코딩(최종 미리보기, zxingcpp + OpenCV `QRCodeDetector`)**: 전체 `576×983` OK/OK · QR 영역 `390×390` OK/OK · QR+여백 `460×460` OK/OK → `https://raonface-boop.github.io/nogari-jukebox/guest.html`
- **스트레스**: 인쇄 크기 변환 8종 8/8 · 번짐×임계값 zxing 20/20·OpenCV 20/20 · 기울임 ±12°까지 8/8 · 거리 축소 150px까지 5/5 (두 검출기 모두).
- **정적 검사**: `nogari-printer.ps1`(651줄) · `nogari-photo-printer.ps1`(494줄) · `install-update.ps1`(120줄) UTF-8 BOM + CRLF, 괄호/따옴표/히어스트링 균형 **0 errors** (`work/nogari-v3-3-build/static_check.py`).
- **바뀐 범위**: ps1은 `$QR_BASE64` 1줄과 주석·시작 배너 문구만, HTML은 `QR_IMG_URL`·alt·캡션만. `Print-MusicQrReceipt`(v3.1)·`Print-PhotoReceipt`(v3.2) 코드 로직은 무변경(diff 확인). `nogari-photo-printer.ps1`·`install-update.ps1` 무변경.
- ⚠️ 이 환경에는 Windows PowerShell·감열 프린터가 없어 **실제 인쇄·실기기 스캔은 미검증**입니다. 포스 PC에서 업데이트(방법 A 한 줄) 후 폰 카메라로 한 번 찍어 확인해 주세요.

### v3.2 (포토 영수증 로고↔사진 여백 · 하단 문구 `~^^`)

- **미리보기(비교 1장)**: `work/nogari-v3-2-qa/receipt-photo-sample-v32.png` — 왼쪽 기존 v6.3 / 오른쪽 변경 v3.2 (203dpi · 576px · 1비트 시뮬). 단독 샘플: `work/nogari-v3-2-qa/receipt-photo-v32.png`.
- **수치**: 로고↔사진 `12/100in`(3.05mm, 24.4px) → **`24/100in`(6.10mm, 48.7px)** = +24.4px (+3.05mm, 2.0배). 사진↔문구는 `20/100in`(5.08mm, 40.6px) 그대로. 전체 길이 750px → 774px (+24px).
- **문구**: `언제나 행복하세요` → `언제나 행복하세요~^^` (10.5pt Regular). Noto Sans CJK 기준 폭 282px(기존 231px)로 허용 폭 559px 안에 들어가 `Get-FitFont` 축소 없음.
- **정적 검사**: `nogari-printer.ps1`(650줄) UTF-8 BOM + CRLF, 괄호/따옴표/히어스트링 균형 검사 0 errors. `$PHOTO_LOGO_BASE64`는 v6.3 로고 PNG와 바이트 일치(154×91, 792B).
- ⚠️ 이 환경에는 Windows PowerShell·감열 프린터가 없어 **실제 인쇄·실행은 미검증**입니다. 샘플은 `Print-PhotoReceipt` 좌표 계산을 같은 규칙(1/100in, 203dpi)으로 옮긴 시뮬레이션입니다.

### v3.1 (QR 안내 영수증 새 레이아웃 · 포토 인쇄기 수신 수정)

- **QR Doodle QR(qr.arman.wtf)**: 실제 브라우저로 `https://qr.arman.wtf/` 접속해 doodle·black·says=♥ 로 PNG 저장 → 390×390 1비트 변환 → zxingcpp 원본/390px/블러·임계 20/20/기울임 6/6/최종 영수증 미리보기 모두 디코딩 통과 (`work/nogari-v3-1-qa/verify-log.txt`).
- **미리보기**: `work/nogari-v3-1-qa/receipt-qr-sample-v31.png` (576×983, 203dpi 1비트) — 로고·아이콘 문구 2줄·구분선·Doodle QR·안내 2줄·구분선·영업시간 순서와 여백 확인.
- **정적 검사**: `nogari-printer.ps1`(647줄)·`nogari-photo-printer.ps1`(495줄) UTF-8 BOM + CRLF, 괄호/따옴표/히어스트링 균형 검사 0 errors. 내장 `$QR_BASE64` == `doodle-qr-80.png`, `nogari-card.html` QR 미리보기 == 같은 QR 확인.
- ⚠️ 이번 작업 환경에도 Windows PowerShell·실제 감열 프린터가 없어 **실제 인쇄·실행 테스트는 못 했습니다.** 포스 PC에서 업데이트 후 첫 테스트를 꼭 해 주세요(아래).

- (v3.1 Doodle QR 때의 기록: 정밀 59/59·스트레스 zxing 858/858 — 단 OpenCV 기본 검출기는 실패. v3.3에서 기본 QR로 복귀하며 위「기본 고인식 QR」 항목으로 대체)
- 감열 출력 시뮬레이션: 203dpi(8dots/mm)·인쇄 폭 48.8mm(≈390px) 환산에서 원본 URL 그대로 디코딩.
- 렌더 샘플: `receipt-photo-sample.png`(포토), `receipt-qr-sample.png`(QR) — QR 영수증 샘플에서도 실제 디코딩 확인.
- `nogari-printer.ps1` · `nogari-photo-printer.ps1` · `install-update.ps1`: UTF-8 BOM + CRLF, 괄호/따옴표/히어스트링 균형 검사 통과(v6.1·v6.3 재검사 0 errors).
  ⚠️ 이번 작업 환경에는 PowerShell/실제 감열 프린터가 없어 **실제 윈도우에서의 실행·출력 테스트는 못 했습니다.** 포스 PC에서 첫 테스트(아래)를 꼭 해 주세요.
- 손님 화면 흐름(Playwright·모바일 390×844): 제목 칸 숨김/링크 시 표시/자동 채움, 관리자 OFF·매장 한도·기기 한도 잠금 문구, 출력 요청·10초 쿨다운·중복 방지·1비트 PNG(384×512, 25,156B) 생성 — 24/24 통과.
- 매장 화면: 사진 출력 ON/OFF·오늘 출력 수·하한 변경이 상태에 저장되고 사진 대기열이 보존됨 — 확인.

### 포스 PC에서 첫 테스트 순서

1. 업데이트 후 창 2개(프린터 서버 v3 / 포토 인쇄기 v3)가 떴는지 확인.
2. 폰에서 `http://<포스 PC IP>:8080/` 열고 **🎵 노래신청 QR 영수증 출력** → 로고 + `♫ 듣고 싶은 노래를 신청하세요!` / `📷 사진을 출력하세요!` + 기본 각진 고인식 QR(v3.3) + `카메라로 QR을 찍고 제목만 검색하세요.` / `사진은 파일첨부나 찍으시면 됩니다 ^^` + `서부시장 노가리집 · 매일 17:00 - 02:00` 이 찍히는지, 실제 폰 카메라로 스캔되는지 확인.
3. 손님 페이지 `https://raonface-boop.github.io/nogari-jukebox/guest.html` 아래쪽 **📸 영수증 사진 출력**에서 사진 선택 → 3:4 프레임에서 끌어 이동·확대 → 미리보기 → **[영수증으로 출력하기]** → 포스 프린터에서 `노가리집 로고(154px) / (넓은 여백 24/100in) / 사진 / (20/100in) / 언제나 행복하세요~^^(10.5pt Regular)` 영수증이 나오는지 확인.
4. Firebase 콘솔에서 `jukebox/photoQueue` 가 비었는지(사진 데이터가 남지 않았는지) 확인.
5. 포스 프린터가 꺼져 있을 때 요청한 사진은 지워지지 않고, 프린터를 켜면 다음 확인(4초) 때 인쇄됩니다.

---

## 🩺 문제 해결

- **`8080 포트를 열지 못했습니다`** → `run-nogari-printer.bat` 우클릭 → `관리자 권한으로 실행`, 또는 예전 파란 창을 X로 닫고 다시 실행.
- **한글이 깨져 나옴** → `nogari-printer.ps1`·`nogari-photo-printer.ps1`이 UTF-8 BOM으로 저장됐는지 확인(install-update가 자동 처리).
- **QR이 찍히지만 스캔이 안 됨** → 렌즈/감열지에 번짐이 없는지, 프린터 드라이버 농도(다크니스)가 너무 진하지 않은지 확인. 서버 창에 `기본 QR: OK`가 떠 있는지, 창 제목이 `v3.3 (기본 고인식 QR · 포토 영수증)`인지 확인(예전 `Doodle QR` 창이면 v3.1 이하 구버전).
- **노래신청 QR 영수증 문구가 예전(v2) 그대로 나옴** → v3 서버 창인지 확인(`…프린터 서버 v3`). 페이지는 Ctrl+F5, 서버 창은 닫고 `run.bat` 다시 실행.
- **포토 인쇄기 창에 `[대기] 프린터 서버에 연결하지 못했습니다`** → `run.bat`(프린터 서버) 창이 꺼져 있음. 둘 다 켜 두세요. 사진은 지워지지 않고 기다립니다.
- **포토 인쇄기 창이 `v3` 로 떠 있고 아무 로그도 없음** → v3.1 이전 버전입니다. 위 「방법 A」 한 줄(또는 방법 C)로 업데이트하세요. v3.1 은 시작하자마자 `Firebase 연결 확인 중...` → `대기열 정상 연결 ...` 이 찍힙니다.
- **포토 인쇄기 창에 `[오류] GET /photoQueue.json 실패 — ...`** → 그 뒤의 `curl:`/`WebClient:` 메시지가 원인입니다(인터넷 끊김·방화벽·Firebase 주소 오타 등). 4초마다 다시 시도합니다.
- **사진이 인쇄되지 않음** →
  - `player.html` 「📸 영수증 사진 출력」이 **켜짐**인지, `오늘 N / 30장`이 상한에 닿지 않았는지 확인.
  - 손님 화면에 `지금은 사진 출력을 잠시 쉬고 있어요.` / `오늘 매장 사진 출력이 다 됐어요.` / `이 기기에서는 오늘 5장을 다 출력했어요.` 중 어느 안내가 떴는지 확인.
  - 포토 인쇄기 창에 `포토 영수증 인쇄 시작` 로그가 찍히는지 확인. (v3.1 은 `대기열 정상 연결 — 대기 중인 사진 N건 발견` 이 바로 찍힙니다)
- **사진이 세로로 잘려 보임 / 구도를 바꾸고 싶음** → 사진을 고른 뒤 나오는 **3:4 프레임을 손가락으로 끌어(이동)·두 손가락 또는 슬라이더로 확대(1.0x~3.0x)**한 뒤 출력하면 그 구도 그대로 찍힙니다. `위치 초기화`를 누르면 처음(1.0x 중앙)으로 돌아갑니다.
- **포토 영수증 상단이 예전 `노가리집` 글자로 나옴** → 예전 v3 서버 창이 떠 있음. `run.bat`을 닫고 다시 실행해 `포토 로고: OK`가 뜨는지 확인하세요(파일 새로 받기: 위 「포스 PC에 업데이트하기」).
- **버튼을 눌러도 아무 반응 없음** → 페이지 새로고침(Ctrl+F5)으로 새 HTML을 받고, 서버 창에 요청 로그가 찍히는지 확인.
