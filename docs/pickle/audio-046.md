# 046 출시용 음악(Suno)·효과음 — 약관 확인 · 곡 4개 프롬프트 · CC0 내려받기 링크

- 작성: 2026-12-09 KST · 요청서 `docs/requests/046-audio-release.md`
- 표기: **[확인]** 원문·페이지·파일을 직접 열어 확인 / **[측정]** 파일을 받아 재서 잰 값 / **[추정]** 확인한 사실에서 내가 계산·판단한 것 / **[미확인]** 근거를 못 찾음
- 이 문서의 Suno 부분은 **2026-12-09에 실제로 연 페이지만** 근거로 썼다. 약관은 `suno.com/terms` (Date of Last Revision **2026-08-10**, Effective **2026-09-03**) 판본이다.

---

## 0. 결론부터 (숫자·근거)

1. **Suno Pro(월 $10)로 만든 곡은 우리 게임에 써도 된다.** Suno 고객센터가 상업 이용 예시로 **"Use them in film, tv, or video games"**를 직접 적어 두었다 **[확인]**. 무료(Free/Basic) 플랜 곡은 **상업 이용 자체가 금지** **[확인]**.
2. **구독을 해지해도, 이미 다운로드한 곡의 상업 이용권은 영구히 남는다.** 약관 원문에 "perpetual ... not affected by ... the expiry, cancellation, downgrade or suspension of your subscription" **[확인]**.
3. **단, "다운로드한 곡"만 그렇다.** 약관이 상업 이용의 전제로 `permitted Download`를 요구한다 **[확인]**. → **구독 중에 반드시 다운로드해서 파일을 보관**해야 한다. 무료 체험 다운로드(계정당 평생 7곡)는 **상업권이 없다** **[확인]**.
4. **지금 게임에 깔린 BGM 4곡(`a/bgm/*.mp3`)은 제미나이 곡이다.** 커밋 `871862f4`(2026-12-08) 메시지에 "제미나이 배경음악 반복"으로 적혀 있다 **[확인]**. 036에서 "금지도 허가도 없음(회색지대)"으로 본 그 경로다. **출시 전에 Suno Pro 한 달($10)로 4곡을 바꾸는 것이 가장 싼 안전책** **[추정]**.
5. **곡 4개 프롬프트를 게임 루프 길이에 맞춰 계산해 뒀다** — 달리기 A 51.2초 / B 49.2초 / 일기토 57.6초 / 적토마 21.8초 (모두 마디 경계에 딱 떨어지는 값) **[측정: 현재 곡 52.8·52.5·55.2·54.0초]**.
6. **효과음 6종은 오늘 다시 받아 확인했다 — 전부 CC0, 로그인 없이 바로 다운로드(HTTP 200, 크기 일치)**. 예외는 **북 소리 1개(Freesound taiko tom 5)**로 다운로드에 무료 로그인이 필요해, **로그인 없이 되는 대안**을 같이 적었다 **[확인]**.

---

## 1. Suno — 요금제와 상업 이용 조건

### 1-1. 요금제 (2026-12-09 `suno.com/pricing` 화면)

| 플랜 | 가격 | 월 다운로드 | 상업 이용권 | 비고 |
|---|---|---|---|---|
| **Free** | $0 | **없음**(평생 체험 7곡, 비상업) | **없음** | 모델 v6-mini만, 스템 분리 없음 |
| **Pro** | **$10/월** (연 결제 $8/월, $96/년) | **20곡/월** | **있음** | 최고 모델(v6·v6-wild), 스템 2종 |
| **Premier** | **$30/월** (연 $24/월, $288/년) | **60곡/월** | **있음** | **Suno Studio 포함**(BPM 고정·스템·MIDI) |
| **Platinum** | **$120/월** (연 $100/월, $1,200/년) | **120곡/월** | **있음** | Studio + 영상 크레딧 |

- 추가 다운로드·크레딧은 별도 구매 가능(Pro 이상) **[확인]**.
- 미사용 다운로드는 다음 달로 **이월되지 않음** **[확인]**. 같은 곡을 다시 받는 것은 한도에 **안 들어감** **[확인]**.
- **036 문서의 Pro $10 / Premier $30과 값은 그대로**이고, 그사이 **Platinum 티어가 새로 생겼다** **[확인]**.

### 1-2. 질문별 답 — 원문 근거

| 질문 | 확인된 답 | 근거(원문) | 판정 |
|---|---|---|---|
| **소유권 (Pro·Premier)** | Suno가 가진 Output 권리를 **나에게 양도**한다 | 약관 「Intellectual Property Rights → Pro and Premier Accounts」: *"Suno hereby assigns to you all of its right, title and interest in and to any Output owned by Suno and generated from Submissions made by you"* — https://suno.com/terms | **[확인]** |
| **소유권 (Free·Basic)** | **Suno가 소유**, 나는 **비상업**으로만 사용 | 같은 약관 *"Free or Basic Tier Accounts: ... you will only use such Outputs for your lawful, personal and non-commercial purposes"* / 고객센터 2416769 *"we retain ownership of the songs you generate"* | **[확인]** |
| **게임(앱·상업 게임)에 써도 되나** | **된다** | 고객센터 9601665(2026-09-03 개정): 상업 이용으로 할 수 있는 일 목록에 *"Distribute them to streaming platforms / **Use them in film, tv, or video games** / Sell them independently"* — https://help.suno.com/en/articles/9601665 | **[확인]** |
| **상업 이용의 전제 조건** | **"허용된 다운로드"를 받은 Output만** 상업 이용 가능 | 약관 「Permitted Commercial Use」: *"You may not commercially exploit Output that has not been downloaded by you through an approved channel"* | **[확인]** |
| **구독 해지 후 이미 만든 곡의 권리** | **유지된다(영구)** | 약관: *"Any assignment made to you ... are **perpetual** and are not affected by your exhaustion of your Download allotment, by any later change to allotments or pricing, or by the **expiry, cancellation, downgrade or suspension of your subscription**"* / 고객센터 2416769: *"You also retain the rights to commercial use for the song, even if you end your subscription"* / FAQ 13614785: *"Do I still have commercial rights to my music? Yes."* | **[확인]** |
| **해지 후 다운로드는?** | **무료 한도로 떨어진다** | FAQ 13614785: *"If you cancel your subscription ... **downloads follow free tier limits**"*, 무료 다운로드(7곡)는 *"You do not get commercial rights to trial downloaded songs"* | **[확인]** |
| **무료로 만든 곡, 나중에 구독하면 소급되나** | **기본적으로 안 된다** | 고객센터 2425729: *"Subscribing ... does not give you retroactive commercial use licensing for the songs made with a free plan by default"* (예외는 Suno 재량, 보장 없음) | **[확인]** |
| **출처 표기(크레딧) 의무** | **없다.** 다만 Suno가 "이 곡은 Suno로 만들었다"고 **공개적으로 밝힐 권리**를 가진다 | 약관: Suno에 *"the ... irrevocable right to identify to the public (both on and off the Service) that Output ... was generated via the Service"* 를 준다. 같은 조항에 내 쪽 **저작인격권(moral rights) 포기**도 적혀 있다 | **[확인]** |
| **워터마크·메타데이터** | **지우거나 속이면 안 된다.** 단 **포맷 변환·편집은 "부수적"이면 허용** | 약관: *"You agree not to remove, alter, obscure or circumvent any fingerprint, watermark or metadata ... for the purpose of concealing or misrepresenting the provenance"*, *"You may edit, process, or convert the format of an Output ... to the extent such use is incidental"* | **[확인: 조항]** / 게임용 mp3 변환이 "incidental"에 드는지는 **[추정]** |
| **리믹스(Remix)** | 다른 사람이 리믹스한 곡은 **티어와 무관하게 비상업만** 허용 | 약관 「Remixes」: *"the Remix may only be used for lawful, personal and non-commercial purposes, regardless of your subscription tier"* | **[확인]** |
| **저작권 등록** | **보장 없음** | 약관: *"Suno makes no representation or warranty to you that any copyright will vest in any Output"* / 고객센터 2746945: *"In both cases, however, the material may not be eligible for copyright protection"* (한국 등록 기준은 036 문서 참고) | **[확인]** |
| **경쟁 서비스** | Output으로 **음악 생성 서비스를 만드는 것은 금지** | 약관 「User Conduct」 10항: *"use the Services (and any Output ...) to create, develop or improve any competing products or services"* | **[확인]** |

### 1-3. 실무 함정 4개 (여기서 사고가 난다)

| # | 함정 | 실제로 해야 할 일 |
|---|---|---|
| 1 | **"다운로드"가 상업권의 스위치다.** 곡을 만들어 라이브러리에만 두고 구독을 끊으면, 그 곡의 상업권은 "받은 적 없는 곡"이 된다 | 구독 살아 있을 때 **4곡 모두 다운로드**하고, 원본을 **구글 드라이브·PC에 백업**해 둘 것 **[확인: 약관]** |
| 2 | **해지 후 재다운로드는 무료 한도(7곡)로 계산되고, 그 다운로드엔 상업권이 안 붙는다** | 구독 중에 한 번 받은 곡은 나중에 다시 받아도 한도에 안 들어가지만, **구독이 끝난 뒤의 다운로드는 무료 취급**이다 **[확인: FAQ].** → 파일을 잃어버리지 않는 게 핵심 |
| 3 | **리믹스를 허용해 둔 곡은 리믹스 결과물이 비상업 전용**이 된다 | 게임용 곡은 **비공개(private) 또는 리믹스 금지 설정**으로 만들 것 **[확인: 약관 / 설정 위치는 미확인]** |
| 4 | **Platinum이 요금제표엔 상업권 포함으로 나오는데, 약관 본문은 아직 "Pro and Premier Accounts"만 적고 있다** | 우리가 쓸 건 Pro라 문제 없음. Platinum을 살 경우엔 문의 메일로 확인 필요 **[확인: 불일치]** |

### 1-4. 우리가 쓸 돈

| 안 | 비용 | 4곡 만들기에 충분한가 |
|---|---|---|
| **Pro 1개월** (추천) | **$10** (원화 청구 시 환율·부가세에 따라 달라짐 **[미확인]**) | 20곡 다운로드 → 4곡 × 3~4번 시도해도 남는다 **[추정]** |
| Premier 1개월 | $30 | Studio의 **BPM 고정**으로 루프 박자를 정확히 맞출 수 있다. 루프 이음매가 계속 어긋날 때만 **[추정]** |
| Free | 0 | **상업권 없음 → 출시 불가** **[확인]** |

> 036에서 본 "Suno가 가장 싼 안전한 길"이라는 결론은 그대로 유효하다. 036과 달라진 점은 **다운로드 한도(2026-09-03 시행)** 와 **Platinum 신설** 두 가지다.

---

## 2. 우리 곡 4개 — Suno 프롬프트

### 2-1. 게임 쪽 조건 (코드에서 직접 읽은 것)

`game/samguk/index.html`의 BGM 부분 **[확인: 코드]**

| 항목 | 내용 | 우리가 맞춰야 할 것 |
|---|---|---|
| 파일 경로 | `a/bgm/run_a.mp3`·`run_b.mp3`·`ilgito.mp3`·`dash.mp3` 를 `fetch`해서 디코드 | **파일 이름을 그대로 쓰면 코드 수정 0** |
| 언제 나오나 | `G.dash → dash` / 보스 살아 있음 → `ilgito` / 그 외 `stage % 2 ? run_b : run_a` | 홀수 판 B, 짝수 판 A |
| 루프 방식 | 앞뒤 무음을 최대 4,000샘플(**44.1kHz에서 약 90ms**)까지 잘라내고 `loopStart~loopEnd` 반복 | **파일 앞에 무음·페이드인을 넣으면 안 된다**(잘려나가지 않고 그대로 들린다) |
| 곡 전환 | 0.6초 페이드아웃 → 다음 곡 0.6초 페이드인 | 곡 끝에 잔향이 길면 겹쳐서 지저분해진다 |
| 음량 | 고정 게인 **0.35** | 마스터는 **-14 LUFS 안팎**이 무난 **[추정]** |
| 현재 곡 길이 | 52.8 / 52.5 / 55.2 / 54.0초, 통합 음량 -12.7~-13.5 LUFS **[측정]** | 비슷한 길이로 맞추면 체감이 안 바뀐다 |
| **대시 곡 재생 시간** | 적토마 질주는 `dur = 6 + 0.4×강화` → **약 6~8초만 재생**되고 원래 곡으로 돌아간다 | **dash 곡은 1마디부터 훅이 나와야 한다. 긴 인트로는 버려진다** **[확인: 코드]** |

### 2-2. 공통 설정 (Suno Create 화면)

| 항목 | 설정 | 근거 |
|---|---|---|
| 모드 | **Custom** | 스타일·Exclude를 따로 넣어야 함 |
| **Instrumental** | **켜기** (보컬 없음) | 공식 도움말에 "Toggle Instrumental if you prefer not using lyrics" **[확인]** |
| Style of Music | 아래 영어 프롬프트 **그대로 복사** | — |
| **Exclude(제외)** | Advanced Options 안의 Exclude 칸에 **부정어를 여기에만** 넣기 | 공식 도움말 「How do I exclude elements of a song?」 **[확인]** |
| 부정어를 Style 칸에 쓰지 말 것 | "no drums"처럼 쓰면 v6는 그 단어를 **넣으라는 말로 읽는다** | 비공식 실측 블로그 다수 **[추정]** |
| Weirdness | **낮게(Safe 쪽)** | 공식 문서에 존재 확인 **[확인]**, 어떤 값이 좋은지는 **[추정]** |
| Style Influence | **강하게(Strong)** | 〃 **[확인/추정]** |
| 가사 칸 | **비워 두기** | Instrumental이면 가사가 필요 없다 **[확인]**. `[Intro][A][Break]` 같은 구조 태그를 넣는 방법도 쓰이지만 **공식 문서로 확인 못 함 [미확인]** |
| 길이 | 길게 뽑고 잘라 쓴다(아래 2-4) | Suno 곡 최대 길이는 **[미확인]**, 보통 2~4분 나온다 **[추정]** |

### 2-3. 곡별 프롬프트

각 곡은 **① 한국어 설명 ② 영어 스타일(복붙) ③ Exclude(복붙) ④ 마디·초 계산 ⑤ 받은 뒤 자르는 법** 순서다.
영어 프롬프트는 **부정어 없이 "원하는 것"만** 적었다(부정어는 Exclude 칸).

#### 곡 1 — 달리기 A (`run_a.mp3`, 짝수 판)

- **한국어 설명**: 장터 축제 같은 밝은 질주곡. 장구·북이 8분음표로 굴러가고 그 위에 태평소가 계면조 5음계 훅을 분다. 해금이 짧게 받아주고 가야금이 베이스선을 따라 튕긴다. 4마디 질문–4마디 답 구조가 계속 반복돼서 어디서 잘라 붙여도 이어지는 느낌. 고음은 부드럽게, 중역 중심.
- **영어 스타일 (복붙)**

```
Korean fusion folk rock, instrumental, 150 BPM, 4/4, straight driving eighth-note groove, janggu and buk hand drums under a tight rock kit backbeat, taepyeongso shawm carrying a bright minor-pentatonic hook, haegeum bowed answer phrases, gayageum plucks doubling the bass line, round electric bass on the root, clean rhythm guitar, warm analogue mix, mid-forward with soft highs and controlled low end, energetic, playful, heroic market-festival feel, built from repeating four-bar call-and-response phrases, steady tempo with no rubato and no breaks, clean downbeat ending
```

- **Exclude (복붙)**

```
vocals, singing, choir, humming, rap, chiptune, 8-bit, retro game synth, distorted guitar, wall of sound, harsh cymbals, sizzling hi-hats, piercing high synth, white noise, risers, EDM drop, trap hi-hats, orchestral strings, timpani, reverb wash, long reverb tail, fade in, fade out, tempo change, drum fill ending, applause
```

- **마디·초**: 150 BPM 4/4 → 1마디 **1.6초**. **32마디 = 51.2초** (현재 52.8초와 거의 같다) **[측정/추정 계산]**

#### 곡 2 — 달리기 B (`run_b.mp3`, 홀수 판)

- **한국어 설명**: A의 변주. 같은 국악 퓨전이지만 **대금(피리)이 앞으로 나오고 꽹과리가 16분음표로 쨍하게 얹힌다.** 베이스는 살짝 펑크하게 튕겨서 A와 리듬 결이 다르다. A를 2판 연속 들을 때 "같은 곡" 느낌이 안 나게 하는 게 목적. A와 조(키)를 바꾸면 더 산다.
- **영어 스타일 (복붙)**

```
Korean fusion folk funk, instrumental, 156 BPM, 4/4, syncopated janggu groove with kkwaenggwari accents, daegeum bamboo flute lead playing a bright major-pentatonic melody, haegeum short bowed stabs, gayageum ostinato, light slap electric bass, muted funk guitar chops, tight drums, crisp but soft highs, warm body, upbeat, curious, forward-leaning momentum, repeating four-bar call-and-response phrases, consistent tempo, clean downbeat ending
```

- **Exclude (복붙)**

```
vocals, singing, choir, rap, ballad, slow tempo, downtempo, EDM, chiptune, 8-bit, orchestral strings, brass fanfare, harsh cymbals, piercing highs, white noise, reverb wash, fade in, fade out, tempo change, applause
```

- **마디·초**: 156 BPM → 1마디 **1.538초**. **32마디 = 49.2초** (현재 52.5초) **[측정/추정 계산]**

#### 곡 3 — 일기토 (`ilgito.mp3`, 보스)

- **한국어 설명**: 1:1 결투. 템포를 확 떨어뜨려 무게를 싣고, 큰 북과 낮은 타악이 반마디 단위로 쿵쿵 들어온다. 해금은 떨림(tremolo)으로 계속 긴장을 만들고, 태평소가 길게 우는 소리로 군기를 잡는다. 8마디마다 2마디 drum break로 숨을 끊어 준다. 사나운데 시끄럽지 않게.
- **영어 스타일 (복붙)**

```
Korean fusion folk, instrumental, 100 BPM, 4/4, heavy half-time pulse, huge buk war drums and low taiko hits, janggu sixteenth-note tension pattern, haegeum tremolo ostinato, taepyeongso long crying notes in a minor pentatonic, low bowed daegeum drone, dark round electric bass, sparse soft cymbal swells, wide but not muddy, dark heroic duel mood, one-on-one standoff, restrained menace with sudden accents, eight-bar phrases with a two-bar drum break between them, steady tempo, ends on one hard downbeat hit
```

- **Exclude (복붙)**

```
vocals, choir, epic trailer choir, orchestral strings, brass fanfare, dubstep, EDM, chiptune, 8-bit, harsh cymbals, sibilance, piercing high synth, white noise, gunshots, reverb wash, fade in, fade out, tempo change
```

- **마디·초**: 100 BPM → 1마디 **2.4초**. **24마디 = 57.6초** (현재 55.2초) **[측정/추정 계산]**

#### 곡 4 — 적토마 질주 (`dash.mp3`)

- **한국어 설명**: 6~8초만 울리는 짧은 질주. 말발굽 리듬(3연음 갤럽)을 북·장구로 깔고 꽹과리 16분음표, 태평소가 비명처럼 치솟는다. **인트로 없이 첫 마디부터 최고조**, 4마디 단위로 훅이 돌아온다. 끝은 뚝 끊는다.
- **영어 스타일 (복붙)**

```
Korean fusion folk rock, instrumental, 176 BPM, 4/4 with a galloping triplet feel, horse-hoof rhythm on buk and janggu, kkwaenggwari sixteenth notes, taepyeongso fast screaming licks, haegeum rapid bowed runs, gayageum tremolo, driving eighth-note electric bass, four-on-the-floor kick with tom fills, bright and punchy with smooth highs, exhilarating sprint, heroic, triumphant, hook from the first bar, four-bar phrases repeating, no intro build-up, steady tempo, hard stop ending
```

- **Exclude (복붙)**

```
slow intro, build-up, ambient, vocals, choir, rap, EDM, chiptune, 8-bit, orchestral strings, harsh cymbals, piercing highs, white noise, reverb wash, fade in, fade out, tempo change, long outro
```

- **마디·초**: 176 BPM → 1마디 **1.364초**. **16마디 = 21.8초** **[측정/추정 계산]**. 6~8초만 재생되므로 **16마디면 충분**하고, 그 안에 훅이 2~3번 돌아온다.

> **국악기 이름이 실제로 그 악기처럼 나오는지는 내가 들어서 확인하지 못했다 [미확인].** Suno가 `taepyeongso`·`haegeum`·`janggu`를 알아듣는 것은 확인했지만(비슷한 프롬프트 사례 [추정]), 결과물은 **귀로 들어보고** 고쳐야 한다. 태평소가 너무 날카로우면 Exclude에 `piercing high reed`를 추가 **[추정]**.

### 2-4. Suno에서 받아 → 게임용 루프로 만드는 법

**Suno 안에서 쓸 수 있는 도구 [확인: suno.com/llms.txt]**

| 도구 | 되는 일 | 요금제 |
|---|---|---|
| **Song Editor** | 파형에서 구간 자르기(crop), 페이드 인/아웃 | 전 플랜 |
| **Extend / Quick Extend + Get Whole Song** | 곡을 이어 붙여 길게 | 전 플랜 |
| **Export** | MP3 / WAV / **tempo-locked WAV** / MIDI | 스템 관련은 Pro 이상, **tempo-locked WAV가 어느 플랜부터인지는 [미확인]** |
| **Suno Studio** | **수동 BPM 지정**으로 템포 고정, 멀티트랙 익스포트 | **Premier** |

**루프 만드는 순서 (추천)**

1. 프롬프트로 **길게(2~4분)** 뽑는다. 2개씩 나오니 4곡이면 8개.
2. **4마디 단위가 반복되는 구간**을 찾는다(1절이 끝나고 새 악기 들어가기 전, 가장 단순한 구간).
3. 그 구간 시작이 **다운비트**인 지점의 초를 적는다. 목표 길이(51.2 / 49.2 / 57.6 / 21.8초)만큼 자른다.
4. 끝 0.3초를 **다음 구간과 크로스페이드**해 이음매를 감춘다(아래 명령).
5. MP3 128kbps로 저장하고 파일 이름을 `run_a.mp3` 등으로 바꿔 넣는다.

**PC에서 한 줄로 처리 (ffmpeg)** — `SRC`=받은 곡, `T`=자를 시작 초, `LEN`=목표 초

```bash
SRC=raw_run_a.wav; T=37.4; LEN=51.2
ffmpeg -y -ss $T -t $LEN -i "$SRC" -ss $(python3 -c "print($T+$LEN)") -t 0.3 -i "$SRC" \
 -filter_complex "[0][1]acrossfade=d=0.3:c1=tri:c2=tri" -c:a libmp3lame -b:a 128k -ar 44100 a/bgm/run_a.mp3
```

- 이 명령은 **자를 구간 + 그 뒤 0.3초**를 겹쳐 붙여서, 끝이 시작과 자연스럽게 이어지게 만든다 **[추정: 표준 기법, 이 파일들에 시험해 보지는 않음]**.
- **앞에 무음이나 페이드인을 넣지 말 것** — 게임이 앞 90ms만 잘라내므로 0.5초 페이드인이 있으면 루프마다 음량이 꺼졌다 켜진다 **[확인: 코드]**.
- 손으로 맞추기 어려우면 같은 방식으로 **Audacity**(무료)에서 "Effect → Crossfade Tracks"로 해도 된다 **[추정]**.

### 2-5. 프롬프트를 쓸 때 (짧게)

- **부정어는 Exclude 칸에만.** Style 칸의 "no X"는 v6에서 X를 넣으라는 신호로 읽힌다 **[추정: 비공식 실측]**. 공식 확인은 "Exclude 칸이 있다"까지만 **[확인]**.
- Style 칸은 **1,000자 제한**이 있다고 알려져 있다 **[추정]**. 위 프롬프트는 **444~573자**라 여유가 크다 **[측정]**. 짧게 쓰는 게 Suno가 지시를 덜 흘리는 데도 낫다 **[추정]**.
- 4곡 모두 **같은 날 같은 세션에서** 뽑으면 악기·믹스가 비슷해져 한 게임처럼 들린다 **[추정]**. 대신 A/B가 너무 비슷해지지 않게 B는 키·리듬을 바꿨다.
- 결과가 계속 별로면 **Cover(리메이크)** 로 뽑은 곡을 다시 덮는 방법이 있다 **[확인: 기능 존재]**. 이 경우 커버본도 **구독 중에 다운로드**해야 상업권이 붙는다 **[확인: 약관]**.

---

## 3. 효과음 — 실제로 받을 파일 (036 목록 재확인)

**오늘(2026-12-09) 다시 확인한 것**: 6개 페이지를 직접 열어 **라이선스 표기(CC0)** 와 **다운로드 링크의 HTTP 200·실제 크기**를 확인했고, zip 3개는 **받아서 압축을 풀어 안의 파일 이름·길이까지 쟀다 [확인/측정]**.

### 3-1. 받기 쉬운 순서 (위에서부터)

| 순서 | 소리 | 파일 | 다운로드 링크 | 크기 / 길이 | 라이선스 | 받기 난이도 |
|---|---|---|---|---|---|---|
| **1** | **말발굽**(걷는 톡톡) | `Trot.ogg` | https://opengameart.org/sites/default/files/Trot.ogg | 138,357B / **12.45초** | **CC0** [확인] | ★ 1탭. 로그인 없음 |
| **2** | **함성 "와아"** | `cheers_1.ogg` | https://opengameart.org/sites/default/files/cheers_1.ogg | 50,104B / **2.03초** | **CC0** [확인] | ★ 1탭 |
| **3** | **칼 베기** | zip 안 `melee sounds/sword sound.wav` | https://opengameart.org/sites/default/files/melee%20sounds.zip | 247,705B / wav **0.54초** | **CC0** [확인] | ★★ zip 1개 → 안에 1개만 씀 |
| **4** | **엽전(동전)** | zip 안 `coin.1.ogg`~`coin.12.ogg` | https://opengameart.org/sites/default/files/coins_-_starninjas.zip | 116,352B / **0.34~0.45초** | **CC0** [확인] | ★★ zip 1개 → 12개 중 골라 쓰기 |
| **5** | **기합 "하앗"** | zip 안 `attackbig0~5.wav`, `attack0~8.wav` | https://opengameart.org/sites/default/files/RPG%20Male%20Adventurer.zip | 3,717,331B / **0.38~1.51초** | **CC0** [확인] | ★★★ 3.7MB zip, 36개 파일 |
| **6** | **북 "둥"** (대안) | `horde_war_drums_by_william_hector.wav` 첫 타 | https://opengameart.org/sites/default/files/horde_war_drums_by_william_hector.wav | 3,908,120B / **14.77초** (130BPM) | **CC0** [확인] | ★★★ 3.9MB 단일 파일 → 앞부분만 잘라 씀 |
| (참고) | 북 "둥" (원래 것) | `taiko tom 5` (WAV 44.1k/32bit) | 페이지 https://freesound.org/people/Logicogonist/sounds/802248/ | **0.143초** | **CC0** [확인] | ★★★★ **다운로드 버튼이 무료 로그인 요구** [확인: `.../download/...wav` → 로그인 페이지로 넘어감] |
| (추가) | **말 갤럽**(질주) | `gallop_01.ogg` / `gallop_02.ogg` | https://opengameart.org/sites/default/files/gallop.zip | 125,541B / **6.03 · 6.19초** | **CC-BY 3.0 → 표기 필수** [확인] | ★★ zip 1개 |

- **말발굽은 `Trot.ogg`가 "톡톡 걷는" 소리**라서 적토마 질주에는 약하다 **[추정: 설명·길이]** → 질주용으로는 **gallop.zip(CC-BY 3.0)** 을 쓰고 크레딧에 "Galloping sounds recorded by Alan McKinney (alanmcki)" 한 줄 넣는 쪽을 권한다 **[확인: zip 안 README 원문]**.
- CC0가 꼭 필요하면 갤럽도 CC0가 있다: Freesound `Horse Gallop Loop`(DeadxCreed, sounds/322448) · `Horse Gallop - Loopable`(HebronTheatre, sounds/197212) — 둘 다 페이지 라이선스 **CC0 [확인]**, 단 **다운로드는 로그인 필요**.
- **페이지에 적힌 파일명과 실제 링크가 다른 경우가 있다**: 함성 페이지에는 `cheers.ogg`로 적혀 있지만 실제 다운로드 파일은 **`cheers_1.ogg`** 다 **[확인]**. `cheers.ogg`를 찾지 말 것.
- 036에서 확인한 6종 외에 **새로 찾은 것**: 위 gallop.zip과 CC0 갤럽 2종, 그리고 RPG 팩 안의 **`hurt0~9.wav`(피격 신음)·`death0~1.wav`(사망)·`victory0~1.wav`(승리)** — 게임에 'hurt'·'bossdie'가 있으니 같이 쓰면 좋다 **[확인: zip 목록]**.

### 3-2. 파일명 제안 + 게임 키 매핑

036의 규칙 `sfx_<동작>.ogg`를 그대로 쓴다. **왼쪽은 지금 코드가 쓰는 효과음 이름**이다(`sfx('coin')` 처럼 호출되는 값) **[확인: 코드]**.

| 게임 키 | 지금 소리 | 넣을 파일 | 원본 → 제안 이름 |
|---|---|---|---|
| `coin` | 합성 2음 | 엽전 | `coin.1.ogg` → **`sfx_coin.ogg`** (12개 중 제일 짧은 것 `coin.7.ogg` 0.34초도 후보) |
| `special` / `kill` | 합성 노이즈 | 칼 베기 | `sword sound.wav` → **`sfx_slash.ogg`** |
| `kiai` | 합성 목소리 | 기합 | `attackbig0.wav` → **`sfx_kiai.ogg`** (여러 개면 `sfx_kiai1~`) |
| `boss` / `stone` | 저음 합성 | 북 | 갤럽/타이코 첫 타 → **`sfx_drum.ogg`** |
| `hurt` | 합성 | (추가) | `hurt0.wav` → **`sfx_hurt.ogg`** |
| `bossdie` | 합성 | (추가) | `death0.wav` → **`sfx_bossdie.ogg`** |
| — | 없음 | 함성 | `cheers_1.ogg` → **`sfx_cheer.ogg`** (전멸! / 보스 격파 뒤) |
| — | 없음 | 말발굽 | `Trot.ogg` → **`sfx_hoof.ogg`**, `gallop_01.ogg` → **`sfx_gallop.ogg`** |

- **지금 게임의 효과음은 전부 코드로 합성한 소리**다(파일을 안 읽는다) **[확인: 코드]**. 이 파일들을 실제로 쓰려면 `fetch`+`decodeAudioData`로 불러오는 코드를 추가해야 한다. **파일만 넣는다고 소리가 바뀌지 않는다** — 044(앱 포장)와 같이 처리할 일감이다.
- **ogg는 안드로이드 WebView·크롬에서 잘 되지만 iOS 계열은 불안정**하다고 알려져 있다 **[추정]**. 구글 플레이(안드로이드)만 보면 ogg로 충분하고, 아이폰까지 보면 **mp3 권장**.

### 3-3. 폰으로 받을 때

- OpenGameArt 링크는 **로그인 없이** 바로 받아진다(오늘 세션·쿠키 없이 HTTP 200 확인) **[확인]**.
- 폰 브라우저에서 링크를 **길게 눌러 "링크 다운로드"** → `다운로드` 폴더. zip은 **내 파일 앱에서 압축 풀기**.
- 6번(타이코)만 **Freesound 무료 계정 로그인**이 필요하니 제일 뒤로 뺐다. 로그인하기 싫으면 **6번 대신 OGA 대안**을 쓰면 된다.
- 파일 이름 맨 앞에 `!`를 붙여 달라는 규칙에 맞춰, 사본을 `downloads/`에 둘 때는 `!sfx_coin.ogg` 처럼 저장하면 된다.

---

## 4. 확인하지 못한 것 (출시 전에 꼭 짚을 것)

| 항목 | 상태 | 왜 중요한가 |
|---|---|---|
| Suno가 만든 4곡이 **실제로 국악기처럼 들리는지** | **[미확인]** — 귀로 들어본 사람이 아직 없다 | 프롬프트를 아무리 잘 써도 결과는 뽑아 봐야 안다 |
| **tempo-locked WAV 익스포트가 Pro에서 되는지** | **[미확인]** | 되면 루프 박자 맞추기가 훨씬 쉬워진다. 안 되면 Premier($30) 또는 수동 컷 |
| Suno 곡 **최대 길이·커스텀 길이 설정** | **[미확인]** | 2분 이상 뽑을 수 있는지만 확인되면 된다 |
| **비공개/리믹스 금지 설정 위치** | **[미확인]** | 리믹스가 열려 있으면 그 리믹스는 비상업 전용이 된다 |
| Style 칸 **1,000자 제한**·"no X 역효과" | **[추정: 비공식 실측 블로그]** | 공식 문서에는 없다 |
| **원화 결제 금액**(환율·부가세) | **[미확인]** | $10이 실제 얼마로 빠져나가는지 |
| **진짜 한국 북(북·장구) 녹음 CC0** | **[미확인: 036과 동일]** | 여전히 못 찾았다. 필요하면 1~2만원 의뢰 또는 합성 |
| **효과음 6종을 게임에 넣었을 때의 음량 균형** | **[미확인]** | 지금은 합성음이라 파일로 바꾸면 다시 맞춰야 한다 |

---

## 5. 다음 할 일 (순서대로)

1. **Suno Pro 한 달 결제** ($10) → 위 4개 프롬프트로 곡 생성. 한 곡당 2~3번 시도.
2. **좋은 것 4곡을 구독 중에 다운로드**(WAV 또는 MP3) → 구글 드라이브·PC에 백업. **이 단계를 건너뛰면 상업권이 안 붙는다.**
3. 2-4의 방법으로 51.2 / 49.2 / 57.6 / 21.8초 루프로 잘라 `a/bgm/run_a.mp3`·`run_b.mp3`·`ilgito.mp3`·`dash.mp3` **교체**(지금 파일은 제미나이 곡).
4. 효과음은 3-1 표 **1~5번부터** 받아 `docs/pickle/audio/sfx/`에 넣고 `sfx_*.ogg`로 이름 통일. `CREDITS.md`에 한 줄씩 추가(CC0는 의무 없지만 증빙용).
5. 게임 코드에 효과음 파일 로딩을 추가(현재는 합성음만) — 044 앱 포장과 함께.
6. 게임 안 크레딧 화면에 "음악: Suno(v6) 생성·편집 / 효과음: CC0(OpenGameArt 등)" 한 줄. Suno는 표기 의무가 없지만 **[확인]**, 구글 플레이 데이터 보안·AI 관련 안내를 생각하면 남겨 두는 편이 낫다 **[추정]**.

---

## 6. 출처 (오늘 직접 연 것)

| 문서 | URL | 확인한 내용 |
|---|---|---|
| Suno 이용약관 (2026-08-10 개정, 2026-09-03 시행) | https://suno.com/terms | 소유권 양도, 무료 티어 제한, Permitted Commercial Use, 영구성, 리믹스, 워터마크 |
| Suno 요금제 | https://suno.com/pricing | Free/Pro/Premier/Platinum 가격·다운로드 한도·상업권 |
| Suno 고객센터 «Does Suno own the music I make?» | https://help.suno.com/en/articles/2416769 | 구독 중 만든 곡 소유·해지 후 상업권 유지 |
| Suno 고객센터 «What rights do I have with a paid subscription?» (2026-09-03) | https://help.suno.com/en/articles/9601665 | **"Use them in film, tv, or video games"** |
| Suno 고객센터 «소급 권리» | https://help.suno.com/en/articles/2425729 | 무료로 만든 곡은 소급 안 됨 |
| Suno 고객센터 «Upcoming Changes FAQ» (2026-11-25) | https://help.suno.com/en/articles/13614785 | 티어별 다운로드 수, 해지 후 상업권 |
| Suno 고객센터 «Do I have the copyrights to songs I made?» (2026-09-04) | https://help.suno.com/en/articles/2746945 | 소유와 저작권은 다르다 |
| Suno 고객센터 «How do I exclude elements of a song?» (2025-12-19) | https://help.suno.com/en/articles/3161921 | Exclude 칸 위치 |
| Suno 기능 공식 요약 | https://suno.com/llms.txt | Instrumental 토글, Song Editor, Export(tempo-locked WAV), Studio BPM 고정 |
| OpenGameArt «3 Melee sounds» | https://opengameart.org/content/3-melee-sounds | CC0, zip 안 `sword sound.wav` |
| OpenGameArt «Horse Trotting» | https://opengameart.org/content/horse-trotting | CC0, `Trot.ogg` |
| OpenGameArt «12 Coin Sound Effects» | https://opengameart.org/content/12-coin-sound-effects | CC0, `coin.1~12.ogg` |
| OpenGameArt «Cheers» | https://opengameart.org/content/cheers-0 | CC0, `cheers_1.ogg`(페이지 표기는 cheers.ogg) |
| OpenGameArt «Voice Clip Pack - Male Adventurer RPG» | https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg | CC0, `attackbig0~5`·`attack0~8` |
| OpenGameArt «Horde War Drums loop» | https://opengameart.org/content/horde-war-drums-loop | CC0, 130BPM, 14.77초 |
| OpenGameArt «Horse Gallop Loop» | https://opengameart.org/content/horse-gallop-loop | **CC-BY 3.0**, `gallop_01/02.ogg` |
| Freesound «taiko tom 5» | https://freesound.org/people/Logicogonist/sounds/802248/ | CC0, 0.143초, 다운로드 로그인 필요 |
| Freesound «Horse Gallop Loop» (DeadxCreed) | https://freesound.org/people/DeadxCreed/sounds/322448/ | CC0, 로그인 필요 |
| Freesound «Horse Gallop - Loopable» (HebronTheatre) | https://freesound.org/people/HebronTheatre/sounds/197212/ | CC0, 로그인 필요 |
| 저장소 코드 | `game/samguk/index.html` (커밋 `871862f4`) | BGM 경로·루프·무음 트림·게인, 제미나이 곡 4개 |
