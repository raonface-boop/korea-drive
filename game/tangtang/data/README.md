# game/tangtang/data/ — 데이터 모듈 4종 (2026-12-19)

《삼국질주기》의 스토리·보스 패턴·장비·장수/업적/로드맵 데이터를 `game.js`와 분리한 독립 JS 모듈이다.
`game.js`·`index.html`·`style.css`·`assets/`는 건드리지 않았다.

## 파일

| 파일 | 내용 | 노출 경로 |
|---|---|---|
| `story_dialogues.js` | 1-1 / 1-2 / 1-3 / 2-1(동탁전) 입장 컷신 대사(3줄), 도입 1문장, 결과 화면 한 줄, 보스 11인 등장/격파 대사, 도감용 연의 요약·정사 대비 | `window.TANGTANG_DATA.story` |
| `boss_patterns.js` | 보스 11인 3페이즈 패턴 스펙(탄 종류 6종, 발사 각도·연사·쿨타임·돌진·소환·원형 장판, 빈틈 설명, 공정함 자동 점검) | `window.TANGTANG_DATA.bossPatterns` |
| `equipment_data.js` | 방어구 4부위(투구·갑옷·신발·장갑) × 4등급(일반·고급·레어·유니크) 16종, +0~+10 레벨별 스탯, 3개 합성 규칙, 금화 강화 비용표, 상자 가격·확률·천장, 추첨 도우미 | `window.TANGTANG_DATA.equipment` |
| `generals_data.js` | 출시 6장수(관우·장비·서황·장료·태사자·손책) 세력·해금·고유 공격·제외 변형·1~30단계 성장표·연의/정사 도감, 일일/누적 업적과 비취 수급(D49), 연의 1부~10부 로드맵 | `window.TANGTANG_DATA.generals` |

## index.html 연결 (한 줄씩, `game.js` 보다 먼저)

```html
<script src="data/story_dialogues.js?v=1"></script>
<script src="data/boss_patterns.js?v=1"></script>
<script src="data/equipment_data.js?v=1"></script>
<script src="data/generals_data.js?v=1"></script>
<script src="sfx.js?v=2"></script>
<script src="game.js?v=72"></script>
```

네 파일 모두 `window.TANGTANG_DATA = window.TANGTANG_DATA || {};` 로 시작하므로 순서는 상관없고, 빠져도 나머지 파일은 정상 동작한다.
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
```

### 보스 패턴 자료구조 요약
- 각 보스: `{ order, stage, wave, team, epithet, hp, weak, finalBoss, identity, counterplay, patterns{...}, phases[3] }`
- 각 페이즈: `{ phase, name, hpFromPct, hpToPct, speedMul, cooldownMul, gapAfterPattern, loop:[패턴 id...] }`
  - 1페이즈 100→50%, 2페이즈 50→25%, 3페이즈 25→0%. 경계값은 아래 페이즈에 속한다(`phaseFor` 참고).
  - `finalBoss:true` 인 스테이지 최종 보스(장만성·한충·장각·동탁)만 25% 이하 새 최종 패턴(`final:true`)이 있고, 나머지는 기존 패턴 가속·증량(격노)이다.
- 패턴 종류: `fan` / `volley` / `aimLine` / `sweep` / `groundZone` / `dash` / `summon` — 필드 설명은 `BP.conventions.patternFields`.
- 각도: `angleDeg` 는 정면 아래(↓)=0°, 양수=오른쪽. 화면 라디안은 `Math.PI/2 + angleDeg*Math.PI/180` (`BP.angleRad`).
- 모든 패턴에 `gap`(왜 공정한지=어디로 피하면 되는지) 문장이 있고, `BP.audit.ok === true` 로 탄속 상한 320·예고 하한(조준선 0.45초·돌진 0.7초·장판 0.65초)·빈틈 각도 20° 이상·페이즈 3단계 덮개를 자동 확인했다.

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

## 출처
- `docs/design/spec/01-genre.md` ~ `10-mvp.md`, `docs/design/rework-decisions.md`(D1~D51), `docs/muse/tangtang-rework-plan.md`
- `game/tangtang/game.js`(v71 기준: BOSSES 체력, 플레이어 속도 250·체력 1200·공격력 220, 상점 UI 가격, 보스 패턴 boss_fan3/boss_volley/boss_aim/boss_fan, DMG_BOSS 300)
- 연의·정사 대조: 《삼국지연의》 제1·2·5·6·28회 원문, 《삼국지》(진수), 《후한서》 황보숭주준열전·동탁전, 《자치통감》
