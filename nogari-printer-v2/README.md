# 🖨️ 서부시장 노가리집 영수증 프린터 v2 (노래신청 QR 추가)

포스 PC(`C:\nogari-printer\`)에서 도는 80mm 감열지 프린터 서버(`SEWOO SLK-TS100`)에
**노래신청 QR 영수증** 출력을 추가한 v2입니다. 기존 영수증 카드 출력은 그대로 유지했습니다.

- 대상 QR URL: `https://raonface-boop.github.io/nogari-jukebox/guest.html`
- QR은 **오프라인 내장**(PNG Base64)이라 외부 API/인터넷이 막혀도 인쇄됩니다.

---

## 📁 파일 구성

| 파일 | 역할 |
|---|---|
| `nogari-card.html` | 폰/PC 브라우저에서 여는 인쇄 페이지 (v2: 🎵 노래신청 QR 버튼 + QR 미리보기 + `영수증 하단에 QR도 같이 찍기` 체크박스) |
| `nogari-printer.ps1` | 프린터 서버 (포트 8080). v2에서 `mode:"music_qr"` / `includeQr:true` 처리, QR Base64 내장 |
| `run-nogari-printer.bat` | 서버 실행 배치 (더블클릭). `install-update.ps1`이 `run.bat`이라는 이름으로도 하나 더 복사해 둠 |
| `nogari-jukebox-qr.png` | 노래신청 QR PNG 파일 (848×848, ECC H, 여백 4모듈, 검정/흰색) — 보관·재사용용 |
| `install-update.ps1` | 포스 PC 업데이트 스크립트 (백업 → 복사/다운로드 → BOM 저장 → 서버 재시작) |
| `README.md` | 이 문서 |

---

## 🚀 포스 PC에 업데이트하기 (v1 → v2)

### 방법 A — 관리자 PowerShell에 한 줄 붙여넣기 (권장, 제일 쉬움)

포스 PC에서 **관리자 권한 PowerShell**을 열고 아래 한 줄을 그대로 복사·붙여넣고 엔터:

```powershell
curl.exe -fsSL -o "$env:TEMP\nogari-update.ps1" "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v2/install-update.ps1"; powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\nogari-update.ps1"
```

> (`curl.exe`는 윈도우 10 1803 이상에 기본 내장. 실행 정책(ExecutionPolicy) 때문에 막히지 않도록 `-ExecutionPolicy Bypass`로 실행합니다.
> 혹시 `curl.exe`가 없다면: `$t="$env:TEMP\nogari-update.ps1"; iwr -UseBasicParsing "https://raw.githubusercontent.com/raonface-boop/korea-drive/main/nogari-printer-v2/install-update.ps1" -OutFile $t; powershell -NoProfile -ExecutionPolicy Bypass -File $t`)

이 한 줄이 하는 일:
1. `install-update.ps1`을 임시 폴더에 받아 실행
2. 8080 포트를 쓰던 기존 프린터 서버(파란 PowerShell 창)를 종료
3. `C:\nogari-printer\backup-<날짜시각>\`에 기존 파일 백업
4. `nogari-card.html`, `nogari-printer.ps1`, `run-nogari-printer.bat`, `nogari-jukebox-qr.png` 새 버전 설치 (+ `run.bat` 갱신)
5. 새 서버를 새 창에서 실행

> 실행 후 새로 뜬 PowerShell 창에 `서부시장 노가리집 영수증 프린터 서버 v2 (노래신청 QR)`와
> `로고: OK / 노래신청 QR: OK`가 보이면 성공입니다. 창에 뜨는 주소(예: `http://192.168.45.6:8080/`)를
> 폰 브라우저에서 열어 `🎵 노래신청 QR 영수증 출력` 버튼으로 테스트하세요.
> (업데이트 전에 떠 있던 예전 프린터 창은 "계속하려면 아무 키나 누르세요"에서 멈춰 있을 수 있습니다. X로 닫아도 됩니다.
> 파일은 GitHub `raonface-boop/korea-drive` 저장소의 `nogari-printer-v2/` 폴더에도 올라가 있습니다.)

### 방법 B — 파일을 이미 포스 PC에 받아 둔 경우

이 폴더(`nogari-printer-v2`)를 통째로 포스 PC에 복사한 뒤, 관리자 PowerShell에서:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\nogari-printer-v2\install-update.ps1"
```

(폴더 위치가 다르면 경로만 바꾸면 됩니다. 스크립트가 있는 폴더에 파일이 있으면 그 파일을 복사하고,
없으면 GitHub에서 자동으로 다운로드합니다.)

### 🔄 되돌리기

`C:\nogari-printer\backup-<날짜시각>\` 폴더에 업데이트 직전 파일 4종이 그대로 있습니다.
그 폴더의 파일을 `C:\nogari-printer\`에 다시 복사하고 `run.bat`을 실행하면 v1으로 돌아갑니다.

---

## 🎵 사용 방법 (웹 화면)

`http://<포스 PC IP>:8080/` (예: `http://192.168.45.6:8080/`)

1. **바로 인쇄하기** — 기존 영수증 카드 그대로 출력 (v1과 동일).
   - `영수증 하단에 노래신청 QR도 같이 찍기` 체크박스는 **기본 꺼짐(OFF)** — 체크하면 카드 맨 아래에 `♪ 노래 신청` 캡션 + QR(폭 200/100in ≈ 50.8mm)이 붙습니다.
2. **🎵 노래신청 QR 영수증 출력** — 테이블에 세워 둘 전용 QR 영수증 출력.
   - 상태 표시: `노래신청 QR 인쇄 요청 보냈어요!`
   - 왼쪽의 `장` 숫자만큼 반복 출력합니다(1~20).
   - 버튼 아래에 작은 QR 미리보기가 항상 보입니다.
3. 인쇄 서버가 꺼져 있으면 버튼을 눌렀을 때 실패 메시지가 상태줄/알림에 뜹니다.

### 노래신청 QR 영수증 레이아웃 (80mm 감열지)

```
        [노가리 로고 작게 120/100in ≈ 30mm]
             서부시장 노가리집   (15pt 굵게)
   ♪ 오늘 밤, 듣고 싶은 노래를 신청하세요!   (11.5pt 굵게)
  ────────────────────────────────
        ██████  큼직한 QR  ██████
        ██████  240/100in  ██████   ← 80mm 용지 폭의 약 76% (61mm)
        ██████  ≈ 61mm     ██████
  ────────────────────────────────
              카메라로 QR을 찍고
     유튜브 링크만 넣으면 순서대로 나와요
  ────────────────────────────────
    서부시장 노가리집 · 매일 17:00 - 02:00
```

- QR은 흰 바탕·검은 모듈 고대비 PNG를 `NearestNeighbor` 보간으로 확대 출력합니다.
- 글자가 용지 폭(275/100in ≈ 70mm)을 넘으면 0.5pt씩 자동으로 줄여서 한 줄에 맞춥니다.
- 전체 높이는 약 131mm라 80mm 감열지 한 장(1페이지)에 들어갑니다.

---

## 🔧 서버 동작 (API)

`POST /` 본문은 **JSON**과 **기존 일반 텍스트** 둘 다 지원합니다.

| 요청 | 예 | 결과 |
|---|---|---|
| 기존 텍스트 | 본문에 `서부시장 노가리집\n...` 그대로 | 영수증 카드 (v1과 동일, `매일 17:00 - 02:00`·로고 자동) |
| 노래신청 QR | `{"mode":"music_qr","title":"서부시장 노가리집"}` | 노래신청 QR 영수증 |
| 마커 텍스트 | 본문에 `__MUSIC_QR__` 포함 | 노래신청 QR 영수증 |
| 카드 + QR | `{"mode":"receipt","includeQr":true,"text":"서부시장 노가리집\n..."}` | 영수증 카드 하단에 QR 추가 |
| 빈 본문/잘못된 JSON | — | HTTP 400 + `ERROR: ...` |

- `GET /` → `nogari-card.html` 서빙 (기존과 동일).
- 성공 시 `OK`(200), 인쇄 실패 시 `ERROR: ...`(500)를 돌려줍니다.
- 포트 8080, 관리자 권한으로 실행하면 `netsh http add urlacl` + 방화벽 규칙(`NogariPrinter8080`) 자동 등록(기존과 동일).

### QR 내장 정보

- 원본 PNG: `nogari-jukebox-qr.png` (2817 bytes, 848×848 px, 8bit 흑백, ECC **H**, 여백 4모듈 = 16px, 모듈 45×45)
- 같은 PNG의 Base64가 `nogari-printer.ps1`의 `$QR_BASE64`에 내장 → **ps1 한 파일만 덮어써도 QR 인쇄 100% 동작**
- `nogari-card.html`에도 같은 Base64가 `QR_IMG_URL`로 들어가 화면 미리보기에 사용 (로고는 기존처럼 HTML의 로고 Base64 사용)
- 서버는 HTML 안의 `data:image/png;base64,...` 중 **가장 긴 것**을 로고로 꺼내 씁니다 (QR이 먼저 나와도 로고를 잘못 집지 않음)

### QR 다시 만들기 (필요할 때)

```python
import cv2, numpy as np
from PIL import Image
URL = "https://raonface-boop.github.io/nogari-jukebox/guest.html"
pp = cv2.QRCodeEncoder_Params(); pp.correction_level = cv2.QRCODE_ENCODER_CORRECT_LEVEL_H
qr = cv2.QRCodeEncoder_create(pp).encode(URL)          # 45x45 모듈
q = 4
qz = np.full((qr.shape[0]+2*q, qr.shape[1]+2*q), 255, dtype=np.uint8)
qz[q:q+qr.shape[0], q:q+qr.shape[1]] = qr
big = cv2.resize(qz, None, fx=16, fy=16, interpolation=cv2.INTER_NEAREST)  # 848x848
Image.fromarray(big, mode='L').save("nogari-jukebox-qr.png", optimize=True)
```

---

## ✅ 검증 기록 (2026-12-31)

- `nogari-jukebox-qr.png` 디코딩: OpenCV `QRCodeDetector` / `QRCodeDetectorAruco` 둘 다
  `https://raonface-boop.github.io/nogari-jukebox/guest.html` 로 정확히 읽힘
- 인쇄 크기 시뮬레이션(406px·480px·300px, nearest/area/linear → 128 임계값 흑백)에서도 전부 동일 URL로 디코딩
- `nogari-card.html` JS 구문 검사(esprima) OK — 원본도 OK
- `nogari-printer.ps1`, `install-update.ps1` PowerShell 파서(`System.Management.Automation.Language.Parser`) OK,
  UTF-8 BOM 확인
- 대상 URL `https://raonface-boop.github.io/nogari-jukebox/guest.html` 200 응답 확인

---

## 🩺 문제 해결

- **`8080 포트를 열지 못했습니다`** → `run.bat` 우클릭 → `관리자 권한으로 실행`, 또는 예전 파란 창을 X로 닫고 다시 실행.
- **한글이 깨져 나옴** → `nogari-printer.ps1`이 UTF-8 BOM으로 저장됐는지 확인(install-update가 자동 처리).
- **QR이 찍히지만 스캔이 안 됨** → 렌즈/감열지에 번짐이 없는지, 프린터 드라이버 농도(다크니스)가 너무 진하지 않은지 확인.
  서버 창에 `노래신청 QR: OK`가 떠 있는지도 확인.
- **버튼을 눌러도 아무 반응 없음** → 페이지를 새로고침(Ctrl+F5)해 v2 HTML을 다시 받고, 서버 창에 요청 로그가 찍히는지 확인.
