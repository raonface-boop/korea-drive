# game/tangtang/data/ — 데이터 모듈 6종 (2026-12-19)

《삼국질주기》의 스토리·보스 패턴·장비·장수/업적/로드맵·무기 변형/부장·스테이지 웨이브 데이터를 `game.js`와 분리한 독립 JS 모듈이다.
`game.js`·`index.html`·`style.css`·`assets/`는 건드리지 않았다.

## 파일

| 파일 | 내용 | 노출 경로 |
|---|---|---|
| `story_dialogues.js` | 1-1 / 1-2 / 1-3 / 2-1(동탁전) 입장 컷신 대사(3줄), 도입 1문장, 결과 화면 한 줄, 보스 11인 등장/격파 대사, 도감용 연의 요약·정사 대비 | `window.TANGTANG_DATA.story` |
| `boss_patterns.js` | 보스 11인 3페이즈 패턴 스펙(탄 종류 6종, 발사 각도·연사·쿨타임·돌진·소환·원형 장판, 빈틈 설명, 공정함 자동 점검) | `window.TANGTANG_DATA.bossPatterns` |
| `equipment_data.js` | 방어구 4부위(투구·갑옷·신발·장갑) × 4등급(일반·고급·레어·유니크) 16종, +0~+10 레벨별 스탯, 3개 합성 규칙, 금화 강화 비용표, 상자 가격·확률·천장, 추첨 도우미 | `window.TANGTANG_DATA.equipment` |
| `generals_data.js` | 출시 6장수(관우·장비·서황·장료·태사자·손책) 세력·해금·고유 공격·제외 변형·1~30단계 성장표·연의/정사 도감, 일일/누적 업적과 비취 수급(D49), 연의 1부~10부 로드맵, 추후 추가 확정 메인 장수 12명·보류 3명 메타(futureGenerals) | `window.TANGTANG_DATA.generals` |
| `weapons_adjutants_data.js` | D42·D51 확정 변형 8종(방천화극·자웅일대검·삼첨도·청강검·칠성보도·의천검·장팔사모·청룡언월도) 중첩 1~5중첩별 배율·투사체 수·관통/벽반사/도탄/공속 수치, 1:1 우두머리전 보정, 장수별 제외 규칙, 유물/속성 보류 목록, 부장 마스터(02-generals와 현 코드 차이·초기 부장 3명 관평·장포·전위(사장님 확정)·동행 시너지·추후 후보) | `window.TANGTANG_DATA.weaponsAdjutants` |
| `waves_data.js` | 1-1 / 1-2 / 1-3 / 2-1(동탁전) 1~15물결별 출현 수·간격·적 종류 비율·빈 길 보장 수·체력·기본 공격 타수·경험치 보석/첫 승급 곡선·목표 단계, 5·10·15물결 우두머리 처리 규칙 | `window.TANGTANG_DATA.waves` |

## index.html 연결 (한 줄씩, `game.js` 보다 먼저)

```html
<script src="data/story_dialogues.js?v=1"></script>
<script src="data/boss_patterns.js?v=1"></script>
<script src="data/equipment_data.js?v=1"></script>
<script src="data/generals_data.js?v=1"></script>
<script src="data/weapons_adjutants_data.js?v=1"></script>
<script src="data/waves_data.js?v=1"></script>
<script src="sfx.js?v=2"></script>
<script src="game.js?v=72"></script>
```

여섯 파일 모두 `window.TANGTANG_DATA = window.TANGTANG_DATA || {};` 로 시작하므로 순서는 상관없고, 빠져도 나머지 파일은 정상 동작한다.
값이 없을 때를 대비해 `game.js`에서는 `var D = window.TANGTANG_DATA || {};` 로 받는 것을 권한다.

## game.js 연동 예시

```js
var D = window.TANGTANG_DATA || {};

/* 1) 스테이지 입장 컷신 (전투 시작 전 2~3줄) */
var st = D.story && D.story.stage('1-1');      // '1-1' | '1-2' | '1-3' | '2-1'(= 'dongtak', '동탁전')
st.entryLine;                                   // 스테이지 시작 1문장 (D15)
st.cutscene.forEach(function (line) { /* line.speaker, line.portrait, line.team, line.text */ });

/* 2) 보스 등장 띠 대사 / 격파 대사 */
var boss = D.story && D.story.boss(S.boss.name);
boss.intro;   // 띠 대사 1줄 (D15)
boss.defeat;  // 격파 1줄
boss.codex;   // { heading, romance, history, firstAppearance, historicalSource, keywords }

/* 3) 결과 화면 '오늘의 삼국지 한 줄' */
D.story.stage('1-1').result.win;   // 또는 .lose

/* 4) 보스 패턴 */
var BP = D.bossPatterns;
var spec = BP && BP.bosses[S.boss.name];
var phase = BP.phaseFor(S.boss.name, S.boss.hp / S.boss.maxhp); // .phase, .loop[], .speedMul, .cooldownMul, .gapAfterPattern
var pat = BP.pattern(S.boss.name, phase.loop[0]);               // pat.type 에 따라 fan/volley/aimLine/sweep/groundZone/dash/summon
BP.angleRad(pat.angleDeg || 0);                                  // 정면 아래 0° → 화면 라디안(PI/2 + deg)
BP.audit;                                                        // { ok:true, errors:[], warnings:[] } 로드 시 자동 점검 결과

/* 5) 장비 탭·상점 */
var EQ = D.equipment;
EQ.item('helm_unique');                 // { name:'자금관', hanja:'紫金冠', stats, levels[0..10], icon }
EQ.statsAt('helm_unique', 7);           // +7 스탯
EQ.enhanceCostAt(3);                    // +3으로 올리는 금화 (표: EQ.enhanceCost.armor.table[2])
EQ.canSynthesize('helm_common', 'helm_common', 'helm_common'); // { ok:true, result: 고급 투구, goldCost:100 }
var draw = EQ.drawChest('jade', pityState); // { item, slot, grade, state, pityApplied }
EQ.chests.jade.rates;                   // [{grade:'common',pct:60}, ...]
EQ.chests.jade.pity;                    // { rarePlusEvery:30, uniqueEvery:80 }

/* 6) 장수·업적·연의 로드맵 */
var GN = D.generals;
GN.growthAt('관우', 10);                     // { lv, stage, attack, hp, passiveValue, passiveText, nextGold }
GN.byName['관우'].variantRule.allowedIds;    // 제외 변형을 뺀 변형 id 목록
GN.achievements.jadeSupply;                  // D49 비취 충전·광고·업적 수급 구조
GN.roadmap.parts;                            // 연의 1부~10부 (+ interlude 십상시·동탁)
GN.futureGenerals.confirmed;                // 추후 추가 확정 메인 장수 12명(촉·오·위 각 4명)
GN.futureGenerals.pending;                  // 보류 3명(강유·방덕·황개)

/* 7) 무기 변형 8종(중첩 1~5) · 부장 */
var WA = D.weaponsAdjutants;
WA.variants[0].stacks[4];                   // 방천화극 5중첩 { bursts:6, burstDamageMul:0.364, volleyDamageMul:2.182, ... }
WA.simulate('관우', { jaung: 2, bangcheon: 1, cheonggang: 1, uicheon: 1 }); // 한 번 발사·초당 화력 요약
WA.allowedFor('장비').allowedIds;           // 장팔사모를 뺀 7종
WA.bossAdjust.bounce;                       // 1:1 우두머리전 도탄 보정(코드 반영 0.5× 추가 타격)
WA.reserved.map(function (r) { return r.name; }); // ['태평요술서','화공서','백우선','유도']
WA.adjutants.candidates[0];                 // 관평(초기 부장 3명: 관평·장포·전위, 사장님 확정)

/* 8) 스테이지별 1~15물결 밸런스 */
var WV = D.waves;
WV.stage('1-1').waves[0];                   // 1물결: 20마리·0.38초·졸병17/궁수3·빈 길 2개 보장·hp.design 180···
WV.wave('1-2', 15).boss;                    // { name:'한충', hp:110000, weak:'냉기', finalBoss:true, repeat:true, weakDocField:'화염' }
WV.firstLevelUp('1-1');                     // { gemsNeeded:10, spawnAtSec:3.42, targetSec:20, codeMeasuredSec:[19,26] }
WV.levelAtExp(1565);                        // 13
WV.bossRules;                               // 5·10·15물결 처리 규칙·약점·페이즈
```

### 보스 패턴 자료구조 요약
- 각 보스: `{ order, stage, wave, team, epithet, hp, weak, finalBoss, identity, counterplay, patterns{...}, phases[3] }`
- 각 페이즈: `{ phase, name, hpFromPct, hpToPct, speedMul, cooldownMul, gapAfterPattern, loop:[패턴 id...] }`
  - 1페이즈 100→50%, 2페이즈 50→25%, 3페이즈 25→0%. 경계값은 아래 페이즈에 속한다(`phaseFor` 참고).
  - `finalBoss:true` 인 스테이지 최종 보스(장만성·한충·장각·동탁)만 25% 이하 새 최종 패턴(`final:true`)이 있고, 나머지는 기존 패턴 가속·증량(격노)이다.
- 패턴 종류: `fan` / `volley` / `aimLine` / `sweep` / `groundZone` / `dash` / `summon` — 필드 설명은 `BP.conventions.patternFields`.
- 각도: `angleDeg` 는 정면 아래(↓)=0°, 양수=오른쪽. 화면 라디안은 `Math.PI/2 + angleDeg*Math.PI/180` (`BP.angleRad`).
- 모든 패턴에 `gap`(왜 공정한지=어디로 피하면 되는지) 문장이 있고, `BP.audit.ok === true` 로 탄속 상한 320·예고 하한(조준선 0.45초·돌진 0.7초·장판 0.65초)·빈틈 각도 20° 이상·페이즈 3단계 덮개를 자동 확인했다.

## 무기 변형·부장 모듈 요약 (weapons_adjutants_data.js)
- 변형 8종 순서는 D42·D51(방천화극→자웅일대검→삼첨도→청강검→칠성보도→의천검→장팔사모→청룡언월도). game.js VARIANTS 순서와는 다름(meta.codeVariantOrder).
- 1~5중첩표는 모두 `stacks[stack-1]`에 있고, `status`가 '코드 반영'(1~codeMaxStack)과 '제안'(그 위)을 구분한다. 코드 최대 중첩은 자웅3·방천4·삼첨2·장팔3·청강3·칠성2·의천4·청룡3이다.
- `simulate(장수, 중첩표)`는 game.js fireVolley 공식(줄 1÷√줄, 연사 1÷(1+0.35×(연사−1)), 사선 0.62, 부채꼴 발당 0.55, 총중첩 +22, 의천검 0.82^중첩·최하 0.14초, 한 번 발사 56개 상한)을 그대로 옮긴 도우미다.
- `bossAdjust`: 도탄 보정(우두머리에게 탄 피해 50% 추가 1회)만 코드 반영, 확산(부채꼴 1발을 우두머리 방향으로) 보정은 미반영이다.
- `reserved`: 태평요술서(번개)·화공서(불)·백우선(속성 미기재)·유도(제외 변형). `legacyCodeSupports`는 game.js에만 남은 구버전 보조 5종.
- `adjutants`: D38 솔로 0명 시작·협동 주장 2+부장 4·도감 검은 실루엣. 초기 부장 3명은 사장님 확정(2026-12-19)으로 관평·장포·전위이며, 에셋 경로 `assets/adjutants/{guanping,zhangbao_jr,dianwei}/`와 맞췄다. 조운·황충은 부장에서 빠져 `generals.futureGenerals` 확정 메인 장수 12명으로 옮겼다. 전위는 위나라(team '위'), 자(字) 미상(courtesy '')으로 정정했다. 관평·장포의 공격·수치·동행 시너지는 문서에 없어 비워 두었고, 전위의 값은 [제안]이다. game.js 문구의 주유·"부장 슬롯"·"부장 이전"은 코드 힌트로 따로 적었다.

## 웨이브 밸런스 모듈 요약 (waves_data.js)
- 4구간(1-1·1-2·1-3·2-1 동탁전) × 15물결. 1-1은 game.js v72 WAVE_COUNT·WAVE_INTERVAL·ENEMY_HP와 같고 1-2(92%)·1-3(108%)·2-1(105%)는 [제안] 배율이다.
- 물결마다 출현 수·간격·졸병/창병/방패/궁수 마리 수·비율·빈 길 보장(1~2물결 빈 길 2개, 3~9물결 1~2개, 10~15물결 1개)·행 속도·체력(design [제안]/code)·기본 공격 타수·보석/경험치/물결 끝 단계를 담았다.
- 경험치: EXP_NEED(코드) + 보석 가치 1~5물결 1·6~15물결 2 [제안] + 1-2 경험치 106% [제안]으로 05-progression §7의 목표 단계(1물결 2단계 · 4물결 4 · 5물결 5 · 9물결 8 · 10물결 9 · 14물결 12 · 15물결 13)를 4구간 모두 맞췄다.
- 첫 승급: 1-1 기준 10번째 보석(10번째 출현 3.42초) → 실측 19~26초(코드 주석), 목표 20초 전후.
- 우두머리 물결: 5·10·15물결에 우두머리가 잡몹과 함께 나온다. 5·10물결은 우두머리를 잡아도 남은 잡몹을 정리해야 다음 물결로 가고(우두머리 격파 금화 500), 15물결은 우두머리를 잡는 순간 승리. 1-2 15물결은 한충이 체력 110000으로 재등장.
- 문서와 코드가 다른 21건(1~2물결 체력이 D43 1~2타와 어긋남, 스테이지별 표 부재, 경험치 946개로는 9단계에 그침, ENTER_Y 주석 68 vs 실제 124 등)은 `waves.docVsCode`에 적었다.

## 문서와 코드가 다른 부분 (확인 필요)

1. **`docs/design/spec/06-ui-economy.md` 파일은 저장소에 없다.** 실제 근거는 `05-progression.md` §2·§6(비취 상자 100/900비취, 60/28/10/2%, 천장 30/80, 강화 300금화·+40%)와 `06-ui.md`(화면), `08-monetization.md`(구 다이아 상자 50/450, 55/30/12/3%)다.
2. **비취 상자 가격**: 문서 05는 1회 100비취·10회 900비취, 현재 `game.js shopHTML` 버튼은 200비취·1800비취(2배). `equipment_data.js` 기본값은 문서(100/900)이고 현재 코드 값은 `chestNotes.docVsCode`에 적어 두었다.
3. **방어구 강화 비용**: 05는 300금화 시작·단계마다 +40%(부위당 +10까지 21,050금화, 네 부위 84,200금화). 08은 "1회 80~600 점증"으로 표가 없다. 기본값은 05 표이며 `enhanceCost.alternatives`에 차이를 적었다.
4. **황금 상자 확률·천장**: 문서에 없다. 가격만 현재 상점 UI(무료/10금화, 10회 90금화)를 따르고 확률(70/24/5.5/0.5)과 천장(40/200)은 [제안]으로 표시했다.
5. **등급별 장비 합성**: 문서에 규칙이 없다. "같은 부위·같은 등급 3개 → 한 등급 위 1개", 합성 금화(일반→고급 100 / 고급→레어 300 / 레어→유니크 800)는 [제안]이다.
6. **장비 아이콘 경로**: `assets/equip/{slot}_{grade}.webp` 16종(`helm_common.webp` … `gloves_unique.webp`)을 전제했다. 피클2가 만든 파일명이 다르면 `items[].icon` 값만 맞추면 된다.
7. **새 보스 초상 키**: 장보·장량·장각은 `bossJangbo`·`bossJangryang`·`bossJanggak` 을 전제했다(`SPRITE_SRC` 키 규칙에 맞춤). 실제 등록 키가 다르면 `story.bosses['장보'].portrait` 등만 고치면 된다.
8. **치명타**: 현재 `game.js`에는 치명타 계산이 없다. `equipment.playerBase.critPct = 5`, `critMultiplier = 2.0`은 [제안]이다.
9. **1-2 15웨이브**: 1-2는 보스가 둘(파재·한충)뿐이라(D46 '약' 구간) 15웨이브에 한충이 결전 형태로 다시 나온다고 잡았다(`story.stages['1-2'].repeatFinal = true`, `bossPatterns.bosses['한충'].finalWaveHp = 110000`).
10. **무기 변형·부장 (`weapons_adjutants_data.js` `docVsCode` 19건)**: 변형 최대 중첩 코드값(자웅3·방천4·삼첨2·장팔3·청강3·칠성2·의천4·청룡3)과 1~5중첩표 차이, 판 안 칸 문서 5칸↔코드 8칸, 동시 탄 문서 60↔코드 56/96개, 연사 감쇠 5중첩 36.4%가 40% 하한 아래, 첫 승급 기본 변형 지정 없음, 우두머리전 확산 보정 미구현, 부장 초기 3명(사장님 확정 관평·장포·전위, 옛 문서 [제안] 조운·황충·전위 ↔ 코드 관평·장포·주유), 전위 자·세력 오기 정정, 부장 해금·4칸 문구 차이, 부장 육성 단가표 기준 미정 등.
11. **웨이브 밸런스 (`waves_data.js` `docVsCode` 21건)**: 1~2물결 체력이 D43 '1~2타'와 어긋남(코드 880×0.85=748 → 4방), 스테이지별 표가 없어 1-1만 코드값, 코드 경험치 946개로는 9단계에 그침(문서 목표 13단계), §1 16회↔§7 12~13회 목표 불일치, 1-2 15물결 한충 약점 냉기↔화염, ENTER_Y 주석 68↔상수 124 등.

## 출처
- `docs/design/spec/01-genre.md` ~ `10-mvp.md`, `docs/design/rework-decisions.md`(D1~D51), `docs/muse/tangtang-rework-plan.md`
- `game/tangtang/game.js`(v71 기준: BOSSES 체력, 플레이어 속도 250·체력 1200·공격력 220, 상점 UI 가격, 보스 패턴 boss_fan3/boss_volley/boss_aim/boss_fan, DMG_BOSS 300)
- 연의·정사 대조: 《삼국지연의》 제1·2·5·6·28회 원문, 《삼국지》(진수), 《후한서》 황보숭주준열전·동탁전, 《자치통감》
