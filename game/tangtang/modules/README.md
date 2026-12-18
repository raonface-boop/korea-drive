# game/tangtang/modules/ — 실행 모듈 2종 (2026-12-19)

《삼국질주기》 데이터 모듈 6종(`game/tangtang/data/*.js`)을 실제 게임 루프와 로비 화면에서 바로 굴릴 수 있게 만든 **독립 실행 모듈**이다.
`game.js`·`index.html`·`style.css`·`assets/`·`data/` 기존 파일은 건드리지 않았고 이 폴더만 새로 만들었다.

| 파일 | 내용 | 노출 경로 |
|---|---|---|
| `boss_ai.js` | 우두머리 11인 3페이즈 전환 · 7가지 공격 패턴(`fan` / `volley` / `aimLine` / `sweep` / `groundZone` / `dash` / `summon`) 실행 · 예고 타이머 · 공정성 탄막 상한(120발) 관리를 담당하는 순수 JS 상태 기계 | `window.TANGTANG_MODULES.BossAI` |
| `save_progression.js` | `localStorage` 기반 영속 세이브(`load` / `save` / `reset`) + 스테이지 해금 · 장수 진행 보상 해금(D50) · 방어구 장착/강화/합성/분해 · 상자 뽑기(천장) · 일일/누적 업적과 비취 수령(D49) | `window.TANGTANG_MODULES.Progression` |

두 파일 모두 `window.TANGTANG_MODULES = window.TANGTANG_MODULES || {};` 로 시작하고, 데이터는 `window.TANGTANG_DATA` 에서 읽는다.
데이터 모듈이 없어도 예외 없이 안전하게 로드된다(BossAI는 `valid:false`, Progression은 빈 목록/기본값).

## index.html 연결 (data 다음, game.js 앞)

```html
<script src="data/story_dialogues.js?v=73"></script>
<script src="data/boss_patterns.js?v=73"></script>
<script src="data/equipment_data.js?v=73"></script>
<script src="data/generals_data.js?v=73"></script>
<script src="data/weapons_adjutants_data.js?v=73"></script>
<script src="data/waves_data.js?v=73"></script>
<script src="modules/boss_ai.js?v=1"></script>
<script src="modules/save_progression.js?v=1"></script>
<script src="sfx.js?v=3"></script>
<script src="game.js?v=73"></script>
```

---

## 1. `boss_ai.js` — `window.TANGTANG_MODULES.BossAI`

### 만드는 법

```js
var BA = window.TANGTANG_MODULES && window.TANGTANG_MODULES.BossAI;
var bossAI = BA.create(S.boss.name, {
  screenW: W, screenH: H,                 // 기본 430 × 932
  getBulletCount: function () { return S.ebullets.length; },  // 게임의 실제 적탄 수(선택)
  // getSummonAlive: function () { ... }, // 게임의 실제 소환 생존 수(선택, 없으면 내부 수명 타이머)
  // bulletCap: 120, gapRule: 'add', angleMode: 'data', summonHoldSec: null, aimLineSpawnY: null
});
// → 인스턴스: { update(dt, bossState, playerPos, emit), drawTelegraphs(ctx, camera), getPhase(), ... }
```

`bossState` 는 `S.boss`(`{ x, y, r, hp, maxhp, name, ... }`)를 그대로 넘기면 된다. `playerPos` 는 `S.player`.
`getPhase()` 는 현재 페이즈 스펙 객체(`{ phase:1|2|3, name, hpFromPct, hpToPct, speedMul, cooldownMul, gapAfterPattern, loop }`)를 돌려준다. 숫자만 필요하면 `.phase` 또는 `getPhaseNumber()`.

### game.js 연동 예시 (10줄 이내)

```js
/* 1) 보스 웨이브 시작(startWave) — S.boss 를 만든 직후 */
var bossAI = TM && TM.BossAI && TM.BossAI.create(S.boss.name, {
  screenW: W, screenH: H, getBulletCount: function () { return S.ebullets.length; }
});

/* 2) 프레임 갱신 — 보스 이동·기존 예고 계산 코드 뒤, 기존 bossNextPattern 경로 대신 */
if (bossAI && S.boss) {
  if (!bossAI.isDashing()) { /* 기존 보스 사인 이동 그대로 */ }   // 돌진 중에는 모듈이 S.boss.x/y 를 잡는다
  else if (S.boss) { /* 이동 생략 */ }
  bossAI.update(edt, S.boss, S.player, onBossEvent);   // 기존 e.wind/e.cd/bossNextPattern 블록은 건너뛴다
}

/* 3) 그리기 — 기존 drawTelegraphs() 안 아무 자리 */
if (bossAI) bossAI.drawTelegraphs(ctx);   // 카메라가 있으면 drawTelegraphs(ctx, { x, y, zoom })

/* 4) 사건 처리 */
function onBossEvent(ev) {
  if (ev.type === 'fire') {
    var b = ev.bullet;   // { x, y, vx, vy, r, dmg, kind, projectile, patternId, ... }
    S.ebullets.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, dmg: b.dmg, kind: b.kind, t: 0, trail: [] });
  } else if (ev.type === 'bulletPurge') {   // 상한 120발 — 가장 오래된 탄부터 정리
    var keep = ev.cap - ev.count;
    if (S.ebullets.length > keep) S.ebullets.splice(0, S.ebullets.length - keep);
  } else if (ev.type === 'groundBurst') {
    /* 연출·낙석은 게임 몫. ev.hitPlayer 면 플레이어가 장판 안이었다는 뜻 */
    if (ev.hitPlayer) hurt(ev.damage);        // playerHit 사건과 중복 적용하지 말 것 — 둘 중 하나만 쓴다
  } else if (ev.type === 'burnStart') { addBurnZone(ev); }      // 불길 장판 { x, y, radius, duration, damage }
  else if (ev.type === 'burnEnd') { removeBurnZone(ev); }
  else if (ev.type === 'summon') { ev.spawns.forEach(function (s) { spawnMinion(s.unit || s.fallbackUnit, s.x, s.y, s.lifetimeSec); }); }
  else if (ev.type === 'playerHit') { hurt(ev.damage); }        // source: 'dash' | 'groundZone' | 'burn'
  // phase · telegraph · patternStart/End · dashStart/End/ReturnStart/ReturnEnd · wait 는 연출·소리·HUD 용
}
```

- 기존 `game.js` 의 `bossNextPattern`/`startEnemyWind`/`fireEnemyPattern`(보스 탄)과 `BP.phaseFor` 로 `e.phaseSpeedMul` 만 갱신하던 부분은 `bossAI` 가 대신하므로 보스에 한해 그 경로를 끄면 된다. 일반 적(궁수·방패 정예)은 기존 코드 그대로.
- `bossState` 를 넘기면 `update` 가 매 틱 `x/y/r` 을 읽고, **돌진(dash) 중에만** 모듈이 `bossState.x/y` 를 직접 옮긴다(돌진이 끝나면 원래 자리로 복귀). 그동안 게임의 사인 이동을 멈추려면 `bossAI.isDashing()` 을 쓰면 된다(돌진 예고 띠가 뜬 순간부터 복귀가 끝날 때까지 true).
- 한 번의 `update` 에서 `dt` 는 최대 0.25초까지만 진행한다(탭 정지로 큰 `dt` 가 들어와도 안전).
- 보스가 죽으면(`hp <= 0` 또는 `bossState.dead`) 모듈은 `state:'dead'` 로 멈추고 새 패턴·발사를 내지 않는다.
- 다음 보스/재시작 때는 `bossAI.reset()` 이나 새 `create(...)`.

### emit 사건 목록

| type | 주요 필드 | 게임이 할 일 |
|---|---|---|
| `phase` | `from, to, phase, name, holdSec, gapAfterPattern, extraTelegraphSec` | 연출·소리·UI. `holdSec + gapAfterPattern` 초 동안 무공격(모듈이 자동으로 지킨다) |
| `patternStart` | `patternId, name, patternType, phase, index` | (선택) 패턴 이름 표시·기록 |
| `telegraph` | `patternId, patternType, kind, duration, baseDuration, extra, x, y` (+돌진 2회째는 `dashIteration`) | 공격 자세·소리(`fireKick` 등). 실제 그림은 `drawTelegraphs` 몫 |
| `fire` | `bullet:{x, y, vx, vy, r, radius, dmg, damage, speed, angleDeg, projectile, projectileKind, kind, patternId, t}` | `S.ebullets.push(...)` — `kind` 는 현재 `EBULLET_ART` 키(`orb/axe/dagger/arrow/firearrow/rock`) |
| `bulletPurge` | `count, cap, alive` | 오래된 적탄 `count` 발을 지운다(상한 120발, fairness 규칙) |
| `groundBurst` | `patternId, x, y, radius, damage, projectile, projectileKind, hitPlayer` | 원형 장판이 터진 순간. `hitPlayer` 는 플레이어 중심이 원 안이었는지 |
| `burnStart` / `burnEnd` | `patternId, x, y, radius, damage, duration` / `patternId, x, y, radius` | 불길 장판 시작/끝(현재 데이터는 파재 `fireZone` 1.2초). 지속 피해량은 게임이 정한다 |
| `dashStart` | `patternId, index, times, x, y, originX, originY, dirX, dirY, lengthPx, speed, widthPx, contactDamage` | 돌진 시작(모듈이 이미 `bossState` 를 옮기기 시작) |
| `dashEnd` | `patternId, index, x, y` | 돌진 거리 도달 |
| `dashReturnStart` / `dashReturnEnd` | `x, y, originX, originY, returnSpeed` / `x, y` | 복귀 시작/끝(복귀 중에는 접촉 피해 없음) |
| `dashAborted` | `patternId, x, y` | 페이즈 전환 등으로 돌진 취소 → 원위치 복귀 |
| `playerHit` | `source:'dash'|'groundZone'|'burn', damage, patternId, x, y` | 피해 적용. `groundBurst.hitPlayer` 와 겹치지 않게 한쪽만 쓴다 |
| `summon` | `patternId, unit, fallbackUnit, count, requested, maxAlive, aliveBefore, spawns:[{x, y, offsetPx, unit, fallbackUnit, lifetimeSec}], lifetimeSec, blocked` | `spawns` 위치에 소환. `unit` 이 게임에 없으면 `fallbackUnit`(동탁전 `dongtak_grunt`→`hwanggeon_grunt`) |
| `wait` | `kind:'gap', duration, phase` | (선택) 휴식 표시 |

### 상태 기계 규칙 (데이터 근거 포함)

- **페이즈**: `bossState.hp / maxhp` 비율을 `bossPatterns.phaseFor` 로 판정(정확히 50% → 2페이즈, 25% → 3페이즈). 전환하면 `phase` 사건 → **1.0초 무공격(`holdSec`) + 페이즈 `gapAfterPattern`** → 새 페이즈 `loop[0]`부터 다시 시작, 새 페이즈 첫 패턴의 예고 시간은 **+0.15초**(`conventions.phaseTransition`). 전환 중 돌진·예약 발사·예고는 취소된다(깔린 장판은 예정대로 터진다).
- **패턴 순서**: 페이즈 `loop[]` 를 차례로. 패턴이 끝나면 `cooldown × phase.cooldownMul` 만큼 휴식.
  - `gapAfterPattern` 해석은 `opts.gapRule` 로 고를 수 있다. 기본 `'add'` = 패턴이 바뀔 때(그리고 페이즈 첫 패턴 앞) `cooldown` 에 더해 `gapAfterPattern` 무공격 휴식. `'max'` = `max(cooldown, gapAfterPattern)`. `'wrapOnly'` = `loop` 한 바퀴 돌아 `loop[0]` 로 돌아올 때만 `gapAfterPattern`.
  - 예: 정원지 1페이즈(기본 `'add'`) → 0.9초 뒤 `fan3`(예고 0.55, 휴식 1.9 + 0.9) → `sideAxe`(예고 0.5, 휴식 1.7 + 0.9) → `fan3`…
- **예고(telegraph)**: 모든 패턴이 `telegraph` 사건 → 시간 경과 후 실행. `aimLine` 은 예고 시작 순간의 플레이어 x(=`lockX:'player'`) 또는 보스 x+`offsetPx`(=`lockX:'fixed'`)로 세로줄을 고정한다. `dash` 는 예고 시작 순간의 플레이어 방향으로 띠(폭 60px, 길이 `lengthPx`)를 고정한다. `groundZone` 은 예고 시작 순간의 플레이어 x + `dxFromPlayer`(화면 안으로 clamp), 플레이어 y 에 원을 깐다(데이터에 dx 만 있어 y 는 플레이어 y 를 쓴다).
- **fan**: `ways` 갈래를 `centerDeg ± arcDeg/2` 로 균등 배치, `skip` 번호는 비운다. `angleMode:'data'`(기본)는 데이터의 `BP.angleRad(deg)=π/2 + deg·π/180` 그대로, `'text'` 는 `conventions` 문장 기준(양수 = 오른쪽 아래, `π/2 − deg`).
- **volley**: `streams[]` 마다 `count` 발을 `interval` 간격으로. **sweep**: `shots` 발을 `startDeg` 에서 `turnDeg` 씩 돌려 `interval` 간격으로(`ways>1` 이면 `waysStepDeg`(20°) 간격).
- **aimLine**: 줄마다 `count` 발 `interval` 간격, 고정 x 에서 아래로. 탄 시작 y = 보스 입 높이(`pos.y + r + 8`, `opts.aimLineSpawnY` 로 바꿀 수 있다).
- **groundZone**: 각 원은 `delay`(예고 시작 기준) 뒤에 `groundBurst` → `hitPlayer` 면 `playerHit`. `burnDuration` 이 있으면 불길 장판 `burnStart` → `burnDuration` 뒤 `burnEnd`.
- **dash**: 예고(띠) → `dir` 으로 `speed` 로 `lengthPx` 이동(이 구간만 `bossState.x/y` 를 모듈이 옮김, 띠 폭 60px+플레이어 반지름 안이면 `playerHit` 1회) → `holdSec` 정지 → `times>1` 이면 `betweenSec` 뒤 **다시 띠 예고부터** → 모두 끝나면 `origin` 으로 `returnSpeed` 복귀(복귀 중 무피해).
- **summon**: `count` 마리(최대 `maxAlive−현재 생존`)를 보스 좌우 `spawnOffsetsPx` 위치에서. 소환 뒤 `summonHoldSec` 동안 다음 패턴으로 넘어가지 않는다. 기본값은 `gap` 문장에서 옮긴 보스별 표(장만성 0.8초, 장보 1초, 동탁 1초, 그 밖 1초).
- **탄막 상한**: `conventions.globalProjectileCap` 120발(또는 `opts.bulletCap`). 모듈은 자기 발사 탄을 화면 밖으로 나갈 때까지 추적하고, 상한을 넘으려 하면 가장 오래된 탄을 정리하라고 `bulletPurge` 를 내보낸다. 게임이 `getBulletCount`(또는 `bossState.bulletCount`)를 주면 실제 탄 수와 내부 추적 중 큰 쪽으로 판정한다.
- **소환 상한**: `summon.maxAlive`(데이터 최대 4). 생존 수는 `opts.getSummonAlive()` → `bossState.summonAlive` → 내부 `lifetimeSec` 타이머 순으로 참고한다.

### 인스턴스 메서드

| 메서드 | 설명 |
|---|---|
| `update(dt, bossState, playerPos, emit)` | 한 프레임 진행. 현재 상태 스냅샷을 돌려준다 |
| `drawTelegraphs(ctx, camera)` | 지금 떠 있어야 하는 예고를 그린다(`camera` 는 `{x, y, zoom|scale}` 선택). 그린 항목 수를 돌려준다 |
| `getPhase()` / `getPhaseNumber()` | 현재 페이즈 스펙 객체 / 숫자·이름 |
| `getState()` | `{ boss, valid, phase, state, patternId, patternType, telegraphT, telegraphDur, timer, loopIndex, bulletCount, cap, dash, zones, ... , stats }` (JSON 직렬화 가능) |
| `getTelegraphs()` | 예고 데이터 목록(`aimLine` 이면 `lines:[x...]`, `chargeBand` 면 `dirX/dirY/lengthPx/widthPx`, `groundCircle` 이면 `zones:[{x,y,radius,t,delay,progress}]` 등) — HUD·시험용 |
| `getPattern()` / `getPatternId()` | 현재 패턴 정보 |
| `getBulletCount()` / `getCap()` | 추적 중 탄 수 / 상한 |
| `getZones()` / `getSummons()` | 깔린 장판 / 내부 소환 생존 목록 |
| `isTelegraphing()` / `isDashing()` | 예고 중인지 / 돌진(예고~복귀) 중인지 |
| `getAudit()` | `bossPatterns.audit` |
| `reset(opts)` | 같은 보스로 처음 상태로 되돌림 |

### 모듈 공개 함수

- `BossAI.create(bossName, opts)` — 모르는 이름이면 `valid:false` 인 안전 객체.
- `BossAI.simulate(bossName, seconds, opts)` — 무인 시험 실행(QA·밸런스용, `opts.dt`, `opts.hpAt(t)`, `opts.onEvent`, `opts.playerX/Y`). 반환 `{ ai, events, state, maxBulletsSeen, bossState }`.
- `BossAI.list()` — 보스 11인 순서. `BossAI.boss(name)`, `BossAI.audit()`, `BossAI.angleRad(deg)`, `BossAI.kindOfProjectile(projId)`.
- 상수: `BossAI.PATTERN_TYPES`, `BossAI.DEFAULTS`, `BossAI.SUMMON_HOLD`, `BossAI.BULLET_KIND`, `BossAI.version`.

---

## 2. `save_progression.js` — `window.TANGTANG_MODULES.Progression`

### 만드는 법

```js
var PG = window.TANGTANG_MODULES && window.TANGTANG_MODULES.Progression;
var P = PG.create({
  key: 'tangtang.v2.progression',   // 생략 시 이 값(game.js 의 'tangtang.v2.save' 와 별도 키)
  storage: window.localStorage,     // 생략 시 localStorage, 막히면 메모리 저장소
  startingGold: 0, startingJade: 0, // 새 세이브 시작 재화
  autoSave: true,                   // 바꾸는 동작마다 자동 save
  now: function () { return Date.now(); },   // 시각 주입(시험용)
  rng: Math.random                            // 뽑기 난수 주입(시험용)
});
P.load();   // 저장소 → state (생성자에서 자동 호출)
P.save();   // state → 저장소
P.reset();  // 처음 세이브로 되돌리고 저장
```

모듈 수준 지름길 `Progression.load() / save() / reset()` 은 기본 인스턴스에 위임한다(시험·간단한 쓰기용).

### game.js 연동 예시 (10줄 이내)

```js
var P = PG && PG.create({ startingGold: SAVE.gold, startingJade: 0 });
/* 로비: 구간 목록 */
P.getStageRecords().forEach(function (st) { /* st.id, st.title, st.unlocked, st.cleared, st.best.timeSec */ });
/* 전투 중: 처치·우두머리 */
P.recordKill(1);                      // 처치 수는 몰아서 P.recordKill(n) 도 가능
P.recordBossKill(S.boss.name);        // 우두머리 격파 순간
/* 승리 화면: 구간 클리어 + 업적 수령 */
if (won) P.recordStageClear(STAGE_ID, { timeSec: S.t, kills: S.kills, noHit: !S.hitTaken, hero: GENERALS[heroIdx].name, bossKills: clearedBossNames });
P.getAchievements().filter(function (a) { return a.claimable; }).forEach(function (a) { P.claimAchievement(a.id); });
/* 상점·장비 탭 */
var draw = P.drawChest('jade', 10);        // 비취 900, draw.results[10]
var up = P.enhance(uid);                   // 금화 강화(+1), up.stats / up.total
P.equip(uid); P.synthesize(uidA, uidB, uidC); P.dismantle(uid);
var final = P.getTotalStats().final;       // { attack: 220+atk, hp: 1200+hp, moveSpeedPx, critPct }
```

> `game.js` 의 기존 `SAVE`(`tangtang.v2.save`)에는 `gold`·`diamond`·`hero`·`wins` 가 있다. 이 모듈은 별도 키(`tangtang.v2.progression`)에 `gold`·`jade` 를 따로 갖는다.
> 한쪽 재화로 합칠 거면 `P.setGold(SAVE.gold)` / `SAVE.gold = P.getGold()` 처럼 동기화 지점을 한 곳으로 정하거나, 금화·비취를 이 모듈로 일원화하면 된다(게임 쪽 결정).

### API 한눈표

| 분류 | 메서드 |
|---|---|
| 세이브 | `load()`, `save()`, `reset(opts)`, `exportSave()`, `importSave(json|obj)`, `state` |
| 재화 | `getGold()`, `getJade()`, `getCurrency()`, `addGold(n)`, `addJade(n)`, `setGold(n)`, `setJade(n)`, `spendGold(n)`, `spendJade(n)` |
| 스테이지 | `stageOrder()`, `getUnlockedStages()`, `isStageUnlocked(id)`, `getStageInfo(id)`, `getStageRecords()`, `recordStageClear(id, {timeSec, kills, noHit, hero, bossKills})` |
| 장수(D50) | `getUnlockedGenerals()`, `isGeneralUnlocked(name)`, `generalNames()` |
| 기록 | `recordKill(n)`, `recordBossKill(name)`, `recordCodexEntry(name)`, `recordSubGeneral(name)`, `recordUniqueAttackUpgrade(level)`, `recordArmorEnhance(level)`, `recordChestOpened(kind, n)`, `getCounters()` |
| 장비 | `addItem(itemId, {level, locked, equip})`, `getInventory({slot, grade})`, `getItem(uid)`, `getEquipped()`, `equip(uid)`, `unequip(slot|uid)`, `getEnhanceCost(uid)`, `enhance(uid)`, `enhanceTo(uid, target)`, `synthesize(a, b, c)`, `findSynthesizeCandidates(slot, grade)`, `synthesizeBySlot(slot, grade)`, `dismantle(uid)`, `getItemStats(uid)`, `getTotalStats()` |
| 상자 | `getChestPrice(kind, count)`, `getPity(kind)`, `drawChest(kind, count, opts)` — `kind`: `'jade'`(비취) / `'gold'`(황금), `count`: 1 또는 10 |
| 업적 | `getAchievements(kind?)`(`'daily'`/`'cumulative'`), `getAchievement(id)`, `claimAchievement(id)`, `claimAllAchievements()` |
| 요약 | `getSummary()` — 재화·해금·장비 수·업적 현황·총 스탯 한 묶음(로비 표시용) |

### 동작 규칙

- **세이브 구조**: `{ version, createdAt, updatedAt, gold, jade, stages:{clears, firstClears, best, unlocked}, generals:{unlocked}, inventory:[{uid, itemId, slot, grade, level, locked, obtainedAt}], equipped:{helm, armor, boots, gloves}, nextUid, pity:{jade, gold:{sinceRarePlus, sinceUnique}}, goldFreeUsed, counters:{...}, daily:{date, stageClear, kills, bossKills, claimed}, achievements:{claimed} }`.
  깨진 JSON 이나 빠진 항목은 기본값으로 복구한다(`corruptOnLoad`). `importSave` 도 같은 정규화를 거친다.
- **스테이지 해금**: `story.stages` 의 `order` 순서(`1-1 → 1-2 → 1-3 → 2-1`, 별칭 `dongtak`/`동탁전` → `2-1`). 처음엔 `1-1` 만 열려 있고, 클리어하면 다음 구간이 열린다. 잠긴 구간은 클리어 기록을 거부한다.
  `recordStageClear` 는 `best.timeSec`(최소)·`best.kills`(최대)·`best.noHit`·`lastHero`·`clears` 를 갱신하고, `bossKills`(없으면 그 구간 15물결 최종 우두머리)를 격파 기록·도감에 넣는다.
- **장수 진행 보상 해금(D50)**: 업적 조건을 **달성한 순간** `reward.unlockGeneral`(및 `generalUnlockMap`)에 따라 장수가 열린다(기본 `관우` 는 처음부터). 비취는 `claimAchievement` 로 받는다. 조건 달성은 매 동작 뒤 자동 검사되고 장수 수 조건(`ach_all_generals`)처럼 연쇄되는 업적도 함께 처리한다.
  - 장비←`ach_stage_1_1`(1-1 클리어), 태사자←`ach_stage_1_2`, 서황←`ach_stage_1_3`, 손책←`ach_part1_all`(1부 보스 8인 고유 격파), 장료←`ach_kills_1000`(누적 1,000명).
- **방어구**: 데이터의 4부위(`helm·armor·boots·gloves`) × 4등급(`common·advanced·rare·unique`). 강화 비용은 `equipment.enhanceCostAt(다음단계)`(+0→+10, 부위당 누적 21,050금화), 합성은 같은 부위·같은 등급 3개 → 다음 등급 1개(+0, 금화 100/300/800), 분해는 `equipment.dismantleGold`(20/50/150/500). 장착·잠금(`locked`)된 장비는 합성·분해 재료로 못 쓴다.
  - 요청서 표기의 `uncommon` 은 데이터 등급 id `advanced` 와 같은 등급으로 받는다(`normalizeGrade('uncommon') === 'advanced'`, `synthesizeBySlot(slot, 'uncommon')` 가능).
  - **`getTotalStats()`** → `{ atk, hp, spd, crit, bonus:{...}, base:{atk, hp, spd, crit, critMultiplier}, final:{ attack, hp, moveSpeedPx, critPct, critMultiplier }, slots, equippedCount }`. `atk/hp/spd/crit` 는 장착 4부위 스탯 합(보너스), `final` 은 기본값(`equipment.playerBase`: 공격 220·체력 1200·이동 250·치명타 5%)에 합산한 값.
- **상자**: `equipment.drawChest` 를 그대로 써서 등급→부위 추첨·천장(비취 상자 레어 이상 30·유니크 80 / 황금 상자 40·200)을 지킨다. `pity` 상태는 세이브에 남는다. 비취 상자 100/900비취(데이터 문서값), 황금 상자 첫 1회 무료·다음 10금화·10회 90금화(`goldFreeUsed`). 뽑은 장비는 +0 으로 소지품에 들어가고 `jadeChestOpened` 를 센다(업적 `ach_chest_10`).
- **업적**: `generals.achievements` 의 일일 3종(60비취/일)+누적 21종(1,260비취)을 조건 종류 17가지(`dailyStageClear`, `dailyKills`, `dailyBossKill`, `stageClearTotal`, `stageFirstClear`, `bossUniqueKills`, `killsTotal`, `bossKillsTotal`, `noHitStageClear`, `uniqueAttackUpgradeTotal`, `uniqueAttackMaxLevel`, `armorMaxEnhance`, `generalsUnlocked`, `codexEntries`, `codexPart`, `jadeChestOpened`, `subGeneralsUnlocked`)로 계산한다. 일일 업적은 로컬 날짜(`YYYY-MM-DD`)가 바뀌면 진행도·수령 표시가 초기화되고, 누적 업적과 수령은 유지된다.
- **오류 반환**: 바꾸는 함수는 실패해도 예외를 던지지 않고 `{ ok:false, error:'…', need?, have? }` 를 돌려준다. 오류 문구는 한국어만 쓴다(화면 문구 규칙).

---

## 검증 (QuickJS 1.19.4 / 파이썬 `quickjs` 패키지)

저장소 밖 작업 스크립트 `/workspace/tmp/tangtang_modules_verify.py` 로, 데이터 6종 + 모듈 2종을 **한 컨텍스트**에 올려 실행했다(검증 결과: `ALL CHECKS PASSED — 19,344 checks`, BossAI 19,085 · Progression 259).

- **BossAI (19,085 check)**
  - 보스 11인 각각 `create → 1페이즈(70초) → 2페이즈(70초) → 3페이즈(70초)` 전수 시뮬레이션.
  - 각 페이즈 `loop[]` 의 모든 패턴이 실행됐는지, 패턴별 기대 발사 수(`fan ways−skip`, `volley Σcount`, `sweep shots×ways`, `aimLine Σcount`), `groundZone` 장판 수, `dash` `times` 배수, `summon` 발동.
  - 모든 발사에 앞서 예고가 있고(`t_fire − t_telegraph ≥ telegraph`), 예고 시간 = `telegraph(+0.15 첫 패턴)`, 탄속 ≤ 320·위쪽으로 안 날아감·피해/반지름 > 0, 장판 x 화면 안 clamp, 소환 수 ≤ maxAlive, 탄 상한 120 미초과.
  - 페이즈 `1→2→3` 사건 정확히 2회, 전환 직후 `holdSec(1.0)+gapAfterPattern` 무공격, 새 페이즈 첫 예고 `+0.15`, 첫 패턴 = `loop[0]`, 최종 보스(`장만성·한충·장각·동탁`)의 `final:true` 패턴 실행.
  - 패턴 세부: `한충 arrowWall` skip(7갈래 중 가운데 0° 제외 6발), `배원소 daggerBurst` 4연발 0.12초 간격(페이즈 2 배율 1.05 포함 309.75), `서영 snipeLine` 예고 시작 x 고정(320, 예고 중 이동해도 320), `tripleSnipe` 230/300/370, `장만성 bannerSweep` fixed 155/215/275×3, `장보 sweep` −63→+63 21°×7, `sweepWide` 63→−63 15.75°×9, `장만성 rockRain` 135/295·0.7초·가운데 무피격, 장판 위 피격 판정, `장각 stoneRain` 양옆 0.7초·가운데 +0.35초, `파재 fireZone` 불길 1.2초, `정원지 dashCharge` 150px·420px/s·왕복·접촉 1회·회피 시 0회, `화웅 rageCharge` 2연속 각각 띠 예고, 돌진 중 페이즈 전환 시 `dashAborted`·원위치, 소환 3종의 offset·maxAlive(`getSummonAlive` 0/1/2/3/4 조합)·소환 후 정지(0.8/1/1초)·내부 수명 12초 만료.
  - 탄 상한: 기본 120, `bulletCap:4` 에서 `bulletPurge` 로 오래된 탄 정리·상한 미초과, 외부 탄 120발이면 purge 1 요청.
  - `drawTelegraphs`: 모의 캔버스에서 11인 모두 그리기 호출, 5종 예고(`muzzleFlash·castCircle·aimLine·chargeBand·groundCircle`) 모두 확인, `null` ctx·유휴 상태 0 반환, camera 변환.
  - 타이밍: 정원지 1페이즈 첫 3패턴 시각(0.9 / 3.35 / 3.1 간격), `gapRule` `'add'/'max'/'wrapOnly'`, `angleMode` `'data'/'text'`.
  - 사망(`hp 0`), 모르는 보스(`valid:false`, 무예외), `reset`, 경계값 50%→2페이즈·25%→3페이즈, `BossAI.simulate` 도우미.
  - 7가지 패턴 유형 전부 실행 확인(`fan, volley, aimLine, sweep, groundZone, dash, summon`).
- **Progression (259 check)**
  - 첫 세이브 기본값(금화·비취 0, `1-1` 해금, `관우` 기본, 업적 24종·비취 합 60/1,260).
  - 잠긴 구간 거부 → `1-1 → 1-2 → 1-3 → 2-1` 순차 해금(별칭 `dongtak` 정규화), 구간별 장수 해금(장비·태사자·서황·손책), 1부 보스 8인 고유 격파·도감 8인.
  - 처치 100/1,000/5,000, 우두머리 10/100, 고유 공격 강화 1/10, 보조 장수, 무피격 승리, 비취 상자 10회 → 누적 21종 전부 완료·수령 합 1,260비취, 연쇄(`ach_all_generals`) 확인.
  - 장비: 지급·장착·스탯 합(`atk/hp/spd/crit`, `final`), 강화 +1(300금화)·+10(누적 20,750)·최고 단계 거부·금화 부족, 합성 `common→advanced→rare→unique`(비용 100/300/800, `uncommon` 별칭), 장착/잠금/부위 불일치/등급 불일치/유니크/중복 uid 거부, 분해(20/50/150/500)와 장착·잠금 거부, 유니크 +10 풀세트가 `equipment.setTotals('unique',10)`(atk 25·hp 144·spd 4·crit 6)와 일치, 교체 장착·해제.
  - 상자: 비취 1회 100·10회 900, 부족 거부, 황금 첫 1회 무료/10/90, 천장(고정 난수로 30번째 레어·60번째 레어·80번째 유니크, 카운터 리셋) 확인.
  - 일일 초기화(날짜 변경 시 일일 진행·수령만 리셋, 누적 유지), `load/save/reset/export/import`, 깨진 저장 복구, `autoSave:false`, `startingGold/Jade`, 데이터 없는 상태 안전.
  - 오류 문구 영문 0건.

---

## 문서·코드와 다른 점 / 확인 필요

1. **각도 부호 (`boss_patterns.angleRad`)**: 데이터의 `BP.angleRad(deg) = π/2 + deg·π/180` 공식은 양수 각도를 화면 **왼쪽 아래**로 보낸다. 반면 `conventions.angleDeg` 문장은 "양수 = 오른쪽 아래"라고 적어 서로 반대다. 대칭 fan 들은 차이가 없고, 비대칭인 `장보 sweep/sweepWide` 만 좌우가 뒤집힌다(공식대로면 `sweep` 는 "시계처럼"(오른쪽→왼쪽)이 맞고 `sweepWide` 의 "오른쪽에서 왼쪽으로" 문장은 반대가 된다). 모듈 기본값 `angleMode:'data'` 는 데이터 공식(`BP.angleRad`)을 따르고, 문장 기준으로 맞추려면 `{ angleMode:'text' }` 를 주면 된다.
2. **탄 상한 48 ↔ 120**: 현재 `game.js` 1702행 `if (S.ebullets.length > 48) ...` 이 적탄을 48발에서 스스로 자른다. 모듈·데이터의 공정성 상한은 120발이다. 48발 유지도 동작에는 문제없지만(더 보수적), 120발을 살리려면 그 줄을 120으로 올리거나 `bulletPurge` 처리로 대체해야 한다.
3. **패턴 사이 휴식 해석**: 데이터 주석은 `cooldown` 을 "패턴을 끝낸 뒤 다음 패턴까지의 기본 휴식", `gapAfterPattern` 을 "페이즈 첫 패턴 앞, 그리고 패턴이 바뀔 때 두는 무공격 휴식"이라고 적어 둘 다 "사이 휴식"처럼 읽힌다. 기본 `gapRule:'add'` 는 둘을 더한 값(정원지 1페이즈 fan3→sideAxe 3.35초)으로 잡았고, 더 촘촘하게 하려면 `'max'`/`'wrapOnly'` 로 바꾸면 된다.
4. **소환 후 정지 시간**: 데이터에 필드가 없고 `gap` 문장("소환 직후 0.8/1초간 공격하지 않는다")에서만 보스별 표(`SUMMON_HOLD`)로 옮겼다. `opts.summonHoldSec` 으로 덮어쓸 수 있다.
5. **원형 장판 y 좌표**: 데이터에 `dxFromPlayer` 만 있어 y 는 예고 시작 순간의 플레이어 y 를 쓴다.
6. **aimLine 탄 시작 위치**: 데이터는 고정 x 만 정하므로 시작 y 는 보스 입 높이(`pos.y + r + 8`)다. `opts.aimLineSpawnY` 로 바꿀 수 있다.
7. **돌진 2회(`화웅 rageCharge`)**: `gap` 문장("매번 띠가 0.75초 먼저 뜨고, 두 번째 전 0.45초 틈")대로 두 번째 돌진도 방향을 다시 잡아 띠 예고부터 다시 한다. 돌진 중 `bossState.x/y` 를 모듈이 옮기므로 게임 사인 이동과 겹치지 않게 `isDashing()` 을 쓰는 것이 좋다.
8. **장비 등급 id**: 데이터는 `advanced`(요청서 표기는 `uncommon`). `normalizeGrade('uncommon') → 'advanced'` 로 둘 다 받는다.
9. **상자 가격**: `equipment_data.js` 기본값은 문서값(비취 100/900비취)이고 현재 `game.js` 상점 버튼은 200/1,800비취다. 모듈은 데이터 값을 쓰므로 상점 표시와 다르면 상점 값을 모듈에 맞추거나 반대로 데이터를 고쳐야 한다.
10. **세이브 키 이중화**: `game.js` 의 `tangtang.v2.save`(gold·diamond·hero…)와 이 모듈의 `tangtang.v2.progression` 이 따로 있다. 금화·비취를 어느 쪽이 소유할지(동기화 지점 또는 일원화) 게임 쪽에서 정해야 한다. `jade`(비취) ↔ 기존 `SAVE.diamond` 도 D49 이후 정리 필요.
11. **일일 초기화 시각**: 문서에 시각이 없어 로컬 자정(`YYYY-MM-DD`) 기준으로 초기화한다.
12. **`getPhase()` 반환값**: 숫자가 아니라 페이즈 스펙 객체를 돌려준다(`getPhase().phase` 가 1·2·3). 숫자만 필요하면 `getPhaseNumber()` 를 쓴다.
