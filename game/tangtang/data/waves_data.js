/* =========================================================
   《삼국질주기》 스테이지별 웨이브 밸런스 데이터 모듈
   파일: game/tangtang/data/waves_data.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/waves_data.js"></script>
        코드에서는 window.TANGTANG_DATA.waves 로 접근.

   담긴 것
   1) field        — 전장 좌표·길(레인) 5개·출현 위치·진입선·행 속도(코드 v72)
   2) enemyKinds   — 졸병·창병·방패 정예·궁수의 체력·속도·반지름·원거리 공격 [코드]
   3) spawnRules   — 전방 종스크롤 진형 규칙(D43): 상단 출현·가로 행 대열·빈 길 1~2개 보장
   4) expRules     — 경험치 요구량·보석 가치·첫 승급(20초 전후)·단계별 목표 단계 커브
   5) stages       — 1-1 / 1-2 / 1-3 / 2-1(동탁전) 각각 1~15물결:
                     출현 수·간격·적 종류 비율·빈 길 보장 수·체력·기본 공격 횟수·보석/경험치·목표 단계
   6) bossWaves    — 5·10·15물결 우두머리 처리 규칙과 우두머리 체력·약점·최종 여부
   7) docVsCode    — 문서와 game.js v72 가 다른 부분(확인 필요)

   근거 문서
   - docs/design/spec/04-waves.md     (D43 전방 종스크롤·1~2물결 초반 곡선)
   - docs/design/spec/04-enemies-bosses.md (D36 5물결마다 우두머리, 적 4종 [제안])
   - docs/design/spec/05-progression.md (§7 15물결 경험치/웨이브 표 - 7분, 첫 승급 20초 내)
   - docs/design/spec/02-generals.md  (D38 부장), 06-ui.md, 10-mvp.md
   - docs/design/rework-decisions.md  (D2·D15·D36·D41·D43·D46·D51)
   - game/tangtang/data/story_dialogues.js (stage bossWaves·repeatFinal)
   - game/tangtang/data/boss_patterns.js   (우두머리 체력·약점·페이즈)
   - game/tangtang/game.js v72 (WAVE_COUNT·WAVE_INTERVAL·ENEMY_HP·EXP_NEED·spawnEnemy·startWave)

   상태 표시:
   - [확정] = 결정문 확정 (D2 15물결·5/10/15 우두머리, D43 전방 종스크롤)
   - [코드] = game.js v72 현재 값
   - [제안] = 문서 제안 또는 이 모듈 제안 (시험판 확인 필요)
   화면에 보이는 문장(tier·guaranteed·identity·name 등)에는 영어·외래어를 쓰지 않는다.
   식별자(id)와 근거 문서 경로(basis·docVsCode)에만 영문을 쓴다.
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};(function () {
  'use strict';

  var T = window.TANGTANG_DATA;
  /* ---------------------------------------------------------
     1. 전장 좌표·진형 기준값 — game.js v72 [코드]
     --------------------------------------------------------- */
  var FIELD = {
    widthPx: 430, heightPx: 932,          // 기본 캔버스(세로). 실제 너비는 기기에 맞춰 320 이상으로 바뀐다
    laneCount: 5,                          // 일반 적 길 5개 (LANE_COUNT)
    lanePadPx: 46,                         // 양쪽 끝 길의 좌우 여백
    laneX: [46, 130.5, 215, 299.5, 384],   // 너비 430 기준 길 0~4의 x 좌표
    spawnY: -20,                           // 적이 태어나는 화면 위 바깥 좌표
    enterY: 38,                            // [v88] 적 위쪽 끝(e.y − e.r)이 이 선 아래로 내려오면 피격·조준 대상 (ENTER_Y) — 124 → 38
    enterYNote: 'v88에서 124 → 38로 낮췄다(오소리 측 요청: 상단 진입 직후 조기 타겟팅). game.js 상수 ENTER_Y = 38과 같다.',
    maxEnemiesOnField: 60,                 // 적이 60명을 넘으면 그 출현은 건너뛴다 (출현 수는 그대로 차감)
    rowSpeedMinPx: 56, rowSpeedMaxPx: 80,  // 행 속도 기본 범위(px/초)
    rowSpeedPerWave: 3,                    // 물결 1마다 행 속도 +3px/초 → 물결 w의 행 속도 [56+3w, 80+3w]
    contactDamage: 240,                    // 적 접촉 피해 (DMG_CONTACT)
    shooterDamage: 280,                    // 궁수 화살·방패 정예 투척 피해 (DMG_ARROW·DMG_ELITE)
    bossShotDamage: 300,                   // 우두머리 탄 피해 (DMG_BOSS)
    playerBaseAttack: 200,                 // [v88] 기본 공격력 220→200 — hitsAtBase 계산 기준
    passDash: {                            // 중반 구간(y 20%~74%)에서 돌격형 가속 [코드 v70]
      zoneFromPct: 20, zoneToPct: 74,
      gruntDashMul: 0.55, spearDashMul: 0.42
    },
    reenterRule: '[v93] 일반 적이 화면 아래로 빠지면 재진입하지 않고 소멸한다(처치 수·보석 없음). 물결은 그 물결의 편성 큐를 다 보내고 화면의 적을 모두 잡으면 끝난다.'
  };
  /* ---------------------------------------------------------
     2. 적 4종 — 체력·속도 배율은 물결 기본 체력에 곱한다 [코드]
        화면 이름은 황건 구간 / 동탁전 구간에서 바뀐다 (04-enemies-bosses: 동탁 구간은 동탁군 병사로 외형 교체)
     --------------------------------------------------------- */
  var ENEMY_KINDS = {
    grunt: {
      id: 'grunt', name: '졸병', screenName: '황건 졸병', dongzhuoName: '동탁군 병사',
      role: '소형 떼몰이', screenDesc: '[v93] 횡렬·V자·포위 편대로 들어온다. 탄을 쏘지 않고, 화면 아래로 빠지면 사라진다.',
      hpMul: 0.85, speedMul: 1.3, radiusPx: 14, ranged: false,
      dash: '직진 하강 + 중반 구간(y 20~74%) 가속(최대 +55%). 편대: 횡렬·V자·포위', basis: 'game.js v93 updateEnemyRole [코드]'
    },
    spear: {
      id: 'spear', name: '황건 돌진병', screenName: '황건 돌진병', dongzhuoName: '동탁군 돌진병',
      role: '직선 레일 돌진병', screenDesc: '[v93] 정지선에서 멈춰 0.55초 직선 레일을 예고하고 560픽셀/초로 돌진한 뒤 0.80초 후딜을 보낸다. 동시 레일 1명.',
      hpMul: 1.15, speedMul: 0.95, radiusPx: 15, ranged: false,
      shot: {
        pattern: '직선 레일 돌진 (정지선 → 레일 0.55초 → 기 모으기 0.12초 → 560픽셀/초 돌진 → 후딜 0.80초)',
        windSec: 0.55, speedPx: 560, damage: 280, railWidthPx: 44, railLenPx: [180, 260], pauseSec: 0.80,
        nextCooldownSec: 2.2
      },
      dash: '정지선(화면 36~46%)에서 0.55초 레일 예고 → 560픽셀/초 돌진(레일 길이 180~260px, 폭 44px) → 0.80초 후딜. 동시 레일 1명 제한.', basis: 'game.js v93 updateEnemyRole [코드]'
    },
    shield: {
      id: 'shield', name: '방패 정예', screenName: '방패 정예', dongzhuoName: '동탁군 방패 정예',
      role: '앞줄 버티개 탱커', screenDesc: '[v93] 정지선(화면 26~34%)에서 서서 3.4~4.2초마다 정면 아래로 한 발 던진다. 플레이어가 위로 올라가면 버팀을 풀고 천천히 내려온다.',
      hpMul: 1.0, speedMul: 0.62, radiusPx: 16, ranged: true,
      shot: {
        pattern: '정면 아래 한 발 (고정)', windSec: 0.40, speedPx: 250, damage: 280,
        firstCooldownSec: [1.2, 1.2], nextCooldownSec: [3.4, 4.2],
        frontHitMul: 0.50, frontNote: '[v93] 앞면(탄이 적 중심보다 아래에서 맞음)으로 맞히면 피해가 50%만 들어간다(0.35→0.50, hpMul 1.80→1.00). 뒤에서 맞히면 100%.',
        projectileNameFromWave: { 1: '도끼', 10: '단검' }
      },
      basis: 'game.js v93 updateEnemyRole [코드]'
    },
    archer: {
      id: 'archer', name: '궁수', screenName: '황건 궁수', dongzhuoName: '동탁군 궁수',
      role: '사격병 (조준선)', screenDesc: '[v93] 정지선(화면 30~42%)에서 0.60초 빨간 점선으로 잠근 자리를 향해 쏜다. 동시 조준 2명, W9~ 3줄 부채.',
      hpMul: 0.7, speedMul: 0.95, radiusPx: 14, ranged: true,
      shot: {
        pattern: '잠금 위치 조준선 화살 (0.60초 빨간 점선, 잠근 뒤 이동해도 안 쫓아감) · W9~ 3줄 부채(±46px)', windSec: 0.60, speedPx: 320, damage: 280,
        firstCooldownSec: [0.4, 0.8], nextCooldownSec: [0.90, 0.90],
        tripleFromWave: 9, fastSpeedFromWave: 12, fastSpeedPx: 360, maxAiming: 2,
        projectileNameFromWave: { 1: '화살', 6: '불화살' }
      },
      basis: 'game.js v93 updateEnemyRole [코드]'
    }
  };
  var KIND_ORDER = ['grunt', 'spear', 'shield', 'archer'];
  /* ---------------------------------------------------------
     3. 출현 규칙 — 전방 종스크롤 진형 (D43 확정)
     --------------------------------------------------------- */
  var SPAWN_RULES = {
    direction: '적은 화면 위쪽(전방)에서만 나와 아래로 밀고 내려온다. 좌우·아래쪽 포위 출현은 쓰지 않는다 [확정 D43].',
    formation: '적은 한 줄씩 가로 행 대열로 나온다. 행마다 5개 길 가운데 3~4개만 쓴다.',
    lanePlan: '행이 바뀔 때마다 쓸 길을 무작위로 고른다. 남는 길이 곧 빈 통로다.',
    emptyLaneRule: [
      '1~2물결: 5개 길 가운데 3개만 써서 빈 길 2개를 보장한다 [제안 — 코드는 3~4개 무작위].',
      '3~9물결: 3~4개 길을 써서 빈 길 1~2개를 보장한다 [제안 — 코드와 같음].',
      '10~15물결: 4개 길을 써서 빈 길 1개를 보장한다 [제안 — 코드는 3~4개 무작위].'
    ],
    rowSpeed: '행 속도 = 56~80 + 3 × 물결 번호 (px/초). 적 종류마다 속도 배율이 다르다(졸병 1.3, 창병 0.72, 방패 정예 0.66, 궁수 0.95).',
    spawnClock: '물결이 시작되면 바로 첫 적이 나오고, 그 뒤 spawnInterval 간격으로 한 명씩 나온다. 출현에 걸리는 시간 = 출현 수 × 간격.',
    earlyGuarantee: '1~2물결은 세 번째로 나오는 적(idx 2)을 궁수로 못 박는다 [코드]. 설명 주석은 "첫 줄 가운데 칸"이라고 적혀 있다.',
    capRule: '화면에 적이 60명을 넘으면 그 출현은 건너뛴다(출현 수 차감은 그대로).',
    enemyFireRule: '적은 주장보다 위(주장 y − 40 이상 위)에 있을 때만 쏜다. 예고 0.3초 동안 멈춰 선 뒤 쏜다. 주장을 지나친 적은 쏘지 않는다.',
    waveEndRule: '그 물결의 출현 수를 다 보내고(spawnLeft 0) 화면에 적이 하나도 없을 때 다음 물결로 넘어간다. 적이 화면 아래로 빠지면 같은 길 위쪽에서 다시 들어오므로 잡아야 끝난다.'
  };
  /* ---------------------------------------------------------
     4. 경험치·보석·첫 승급 규칙
        - EXP_NEED·보석 값·자석 범위는 game.js v72 [코드]
        - 보석 가치 2배(6물결~)와 첫 승급 20초 전후 목표는 [제안]
     --------------------------------------------------------- */
  var EXP_RULES = {
    expNeed: [10, 30, 54, 82, 114, 140, 160, 175, 185, 195, 205, 215, 225, 235, 245, 255],
    levelThresholds: [0, 10, 40, 94, 176, 290, 430, 590, 765, 950, 1145, 1350, 1565, 1790, 2025, 2270, 2525],
    maxLevel: 16,
    levelFormula: '단계 N에 오르려면 앞선 요구량을 모두 더한 만큼의 경험치가 필요하다. 예) 2단계 10, 5단계 176, 13단계 1565.',
    gem: {
      normalValue: 1, bossValue: 40,           // [코드] 일반 적 보석 1, 우두머리 보석 40
      waveValueProposal: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],                   // [제안] 1~5물결 1, 6~15물결 2 — 05 문서 §7 목표 단계에 맞춤
      fallSpeedPx: 65, magnetPx: 185, magnetWithGourdPx: 260, pickupRadiusPx: 26,
      note: '보석은 적이 쓰러진 자리에서 초당 65px로 천천히 내려온다. 자석 범위(185px, 표주박 260px)에 들면 주장에게 빨려 오고 26px 안에서 주워진다. 화면 아래로 벗어나면 사라진다.'
    },
    levelUpHealPct: 8, levelUpHealPctSeohwang: 12,   // [코드] 승급 시 최대 체력 8% 회복(서황 12%)
    expBonus: { bookSupportPct: 25, jangryoPassivePct: 15 },  // [코드] 손자병법 +25%, 장료 +15%
    firstLevelUp: {
      wave: 1, gemNumber: 10, needExp: 10,
      tenthSpawnAtSec: 3.42,                    // 1-1 1물결: 첫 적 즉시 + 0.38초 × 9
      codeMeasuredSec: [19, 26],                // game.js v56 주석 실측 19~26초
      targetSec: 20,
      basis: '05-progression §7 "1물결 안 20초 내 첫 승급", D43 "1물결 안 첫 승급", game.js EXP_NEED[0] = 10'
    },
    curveNote: '현재 코드 값(EXP_NEED + 보석 1)만으로는 1-1 한 판 보석 946개 → 마지막이 9단계(950 미만)에 머문다. 05 문서 §7 목표 13단계와 맞추려면 6물결부터 보석 가치를 2로 올린다 [제안]. 이 모듈의 stages[].waves[].exp 값은 그 제안(1-2는 경험치 106%)을 넣어 계산한 값이다.',
    docTargets: { 1: 2, 4: 4, 5: 5, 9: 8, 10: 9, 14: 12, 15: 13 },
    docNote: '05-progression §7 표의 목표 단계. 7분(420초) 기준 시간표도 이 표를 따랐다.'
  };
  /* ---------------------------------------------------------
     5. 스테이지별 1~15물결 표
        각 물결 항목 설명
        - timeSec: 05-progression §7 시간표(누적 초) [제안]
        - spawnCount·spawnInterval: 출현 수·출현 간격(초). 1-1은 game.js v72 [코드], 다른 구간은 배율 [제안]
        - composition·ratioPct: 졸병·창병·방패·궁수 마리 수와 비율(%%)
        - lanes: openMin/Max = 한 행에서 쓰는 길 수, emptyMin/Max = 빈 길 보장 수
        - rowSpeedPx: 그 물결의 행 속도 범위(px/초)
        - hp.design: 물결 기본 체력 [제안, D43 반영], hp.code: game.js ENEMY_HP [코드]
        - hitsAtBase: 기본 공격력 220으로 그 적을 잡는 데 드는 타수 (적 종류별 체력 = 기본 체력 × 종류 배율)
        - exp: 보석 수(gems), 보석 가치(gemValue), 물결 경험치(waveExp), 누적 경험치(cumulative), 물결 끝 단계(levelAtEnd), 목표 단계(targetLevel)
        - boss: 5·10·15물결 우두머리 정보, 나머지는 null
     --------------------------------------------------------- */
  var STAGES = [
    {
      id: '1-1', order: 1, name: '대흥산의 첫 칼', subtitle: '1-1 황건적 토벌', part: '1부 황건적의 난', difficulty: '강',
      race: 'yellowturban', raceName: '황건', mapTheme: 'yellowturban', mapLabel: '황건적편',
      identity: '[v94b] 기준 구간. W1~W3은 1방 파워 판타지, W4부터 돌진병(5명)과 함께 졸병 3→4→5방 단계 상승. 보스 보급은 W5·W10·W15 3회. 레벨업 8~10회(최종 Lv.9~11)·헤드리스 실측 15웨이브 6.5~6.8분·보스 TTK 15~25초.',
      modifiers: { countScale: 1, hpScale: 1, expScale: 1, source: '[v94b] 1-1은 game.js WAVE_COUNT_FB·WAVE_INTERVAL_FB·ENEMY_HP_FB·WAVE_COMP_FB [코드] / 다른 구간은 [제안]', hitsAtBaseRule: '기본 공격력 200(스킬 0) 기준 · 방패는 전면 50% 경감 반영(200×0.5)' },
      bosses: {
        5: { name: '정원지', hp: 21000, weak: '낙뢰', finalBoss: false, repeat: false },
        10: { name: '배원소', hp: 12500, weak: '불', finalBoss: false, repeat: false },
        15: { name: '장만성', hp: 13000, weak: '물', finalBoss: true, repeat: false }
      },
      summary: { totalEnemies: 407, note: '[v94b] WAVE_COUNT_FB 합계 407 · 기준 빌드 종료 Lv.10(레벨업 9회, 레벨업 실측 8~10회) · 15웨이브 실측 6.5~6.8분 · 보스 21,000 / 12,500 / 13,000',
        anchors: [ { wave: 1, levelAtEnd: 2 }, { wave: 2, levelAtEnd: 3 }, { wave: 3, levelAtEnd: 3 }, { wave: 4, levelAtEnd: 4 }, { wave: 6, levelAtEnd: 5 }, { wave: 7, levelAtEnd: 6 }, { wave: 9, levelAtEnd: 7 }, { wave: 10, levelAtEnd: 8 }, { wave: 12, levelAtEnd: 9 }, { wave: 14, levelAtEnd: 10 }, { wave: 15, levelAtEnd: 10 } ] },
      waves: [
        {
          wave: 1, tier: '입문', timeSec: [0, 28],
          spawnCount: 16, spawnInterval: 0.30, spawnDurationSec: 4.5,
          composition: { grunt: 16, spear: 0, shield: 0, archer: 0 },
          ratioPct: { grunt: 100, spear: 0, shield: 0, archer: 0 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [59, 83], hp: { design: 220, code: 220 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: null }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 20, gemValue: 1, waveExp: 20, cumulative: 20, levelAtEnd: 2, targetLevel: 2 }
        },
        {
          wave: 2, tier: '입문', timeSec: [28, 55],
          spawnCount: 18, spawnInterval: 0.32, spawnDurationSec: 5.44,
          composition: { grunt: 15, spear: 0, shield: 0, archer: 3 },
          ratioPct: { grunt: 83, spear: 0, shield: 0, archer: 17 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [62, 86], hp: { design: 440, code: 440 },
          hitsAtBase: { grunt: 2, spear: null, shield: null, archer: 2 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 20, gemValue: 1, waveExp: 20, cumulative: 40, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 3, tier: '상승', timeSec: [55, 82],
          spawnCount: 20, spawnInterval: 0.30, spawnDurationSec: 5.7,
          composition: { grunt: 16, spear: 0, shield: 0, archer: 4 },
          ratioPct: { grunt: 80, spear: 0, shield: 0, archer: 20 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [65, 89], hp: { design: 470, code: 470 },
          hitsAtBase: { grunt: 2, spear: null, shield: null, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 44, gemValue: 1, waveExp: 44, cumulative: 84, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 4, tier: '상승', timeSec: [82, 110],
          spawnCount: 24, spawnInterval: 0.30, spawnDurationSec: 6.9,
          composition: { grunt: 15, spear: 5, shield: 0, archer: 4 },
          ratioPct: { grunt: 62, spear: 21, shield: 0, archer: 17 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [68, 92], hp: { design: 1550, code: 1550 },
          hitsAtBase: { grunt: 5, spear: 6, shield: null, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 48, gemValue: 1, waveExp: 48, cumulative: 132, levelAtEnd: 4, targetLevel: 4 }
        },
        {
          wave: 5, tier: '첫 우두머리', timeSec: [110, 140],
          spawnCount: 18, spawnInterval: 0.34, spawnDurationSec: 5.78,
          composition: { grunt: 10, spear: 2, shield: 2, archer: 4 },
          ratioPct: { grunt: 56, spear: 11, shield: 11, archer: 22 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [71, 95], hp: { design: 2050, code: 2050 },
          hitsAtBase: { grunt: 6, spear: 8, shield: 13, archer: 5 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '정원지', hp: 21000, weak: '낙뢰', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 71, gemValue: 1, waveExp: 71, cumulative: 203, levelAtEnd: 5, targetLevel: 5 }
        },
        {
          wave: 6, tier: '정예 구간', timeSec: [140, 165],
          spawnCount: 28, spawnInterval: 0.28, spawnDurationSec: 7.56,
          composition: { grunt: 16, spear: 6, shield: 1, archer: 5 },
          ratioPct: { grunt: 57, spear: 21, shield: 4, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [74, 98], hp: { design: 2500, code: 2500 },
          hitsAtBase: { grunt: 7, spear: 10, shield: 16, archer: 6 }, guaranteed: '',
          boss: null,
          exp: { gems: 54, gemValue: 2, waveExp: 108, cumulative: 311, levelAtEnd: 6, targetLevel: null }
        },
        {
          wave: 7, tier: '정예 구간', timeSec: [165, 190],
          spawnCount: 30, spawnInterval: 0.27, spawnDurationSec: 7.83,
          composition: { grunt: 15, spear: 7, shield: 3, archer: 5 },
          ratioPct: { grunt: 50, spear: 23, shield: 10, archer: 17 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [77, 101], hp: { design: 2950, code: 2950 },
          hitsAtBase: { grunt: 8, spear: 11, shield: 19, archer: 7 }, guaranteed: '',
          boss: null,
          exp: { gems: 60, gemValue: 2, waveExp: 120, cumulative: 431, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 8, tier: '정예 구간', timeSec: [190, 215],
          spawnCount: 32, spawnInterval: 0.26, spawnDurationSec: 8.06,
          composition: { grunt: 15, spear: 8, shield: 3, archer: 6 },
          ratioPct: { grunt: 47, spear: 25, shield: 9, archer: 19 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [80, 104], hp: { design: 3450, code: 3450 },
          hitsAtBase: { grunt: 10, spear: 13, shield: 22, archer: 8 }, guaranteed: '',
          boss: null,
          exp: { gems: 64, gemValue: 2, waveExp: 128, cumulative: 559, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 9, tier: '정예 구간', timeSec: [215, 240],
          spawnCount: 34, spawnInterval: 0.25, spawnDurationSec: 8.25,
          composition: { grunt: 16, spear: 8, shield: 4, archer: 6 },
          ratioPct: { grunt: 47, spear: 24, shield: 12, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [83, 107], hp: { design: 3850, code: 3850 },
          hitsAtBase: { grunt: 11, spear: 15, shield: 25, archer: 9 }, guaranteed: '',
          boss: null,
          exp: { gems: 70, gemValue: 2, waveExp: 140, cumulative: 699, levelAtEnd: 8, targetLevel: 8 }
        },
        {
          wave: 10, tier: '둘째 우두머리', timeSec: [240, 270],
          spawnCount: 22, spawnInterval: 0.30, spawnDurationSec: 6.3,
          composition: { grunt: 11, spear: 4, shield: 3, archer: 4 },
          ratioPct: { grunt: 50, spear: 18, shield: 14, archer: 18 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [86, 110], hp: { design: 4050, code: 4050 },
          hitsAtBase: { grunt: 11, spear: 15, shield: 26, archer: 9 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '배원소', hp: 12500, weak: '불', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 86, gemValue: 2, waveExp: 132, cumulative: 831, levelAtEnd: 9, targetLevel: 9 }
        },
        {
          wave: 11, tier: '최고 밀도', timeSec: [270, 300],
          spawnCount: 34, spawnInterval: 0.24, spawnDurationSec: 7.92,
          composition: { grunt: 15, spear: 9, shield: 3, archer: 7 },
          ratioPct: { grunt: 44, spear: 26, shield: 9, archer: 21 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [89, 113], hp: { design: 4400, code: 4400 },
          hitsAtBase: { grunt: 12, spear: 17, shield: 28, archer: 10 }, guaranteed: '',
          boss: null,
          exp: { gems: 74, gemValue: 2, waveExp: 148, cumulative: 979, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 12, tier: '최고 밀도', timeSec: [300, 330],
          spawnCount: 35, spawnInterval: 0.23, spawnDurationSec: 7.82,
          composition: { grunt: 15, spear: 9, shield: 4, archer: 7 },
          ratioPct: { grunt: 43, spear: 26, shield: 11, archer: 20 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [92, 116], hp: { design: 4900, code: 4900 },
          hitsAtBase: { grunt: 14, spear: 18, shield: 31, archer: 11 }, guaranteed: '',
          boss: null,
          exp: { gems: 78, gemValue: 2, waveExp: 156, cumulative: 1135, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 13, tier: '최고 밀도', timeSec: [330, 360],
          spawnCount: 36, spawnInterval: 0.22, spawnDurationSec: 7.7,
          composition: { grunt: 15, spear: 8, shield: 5, archer: 8 },
          ratioPct: { grunt: 42, spear: 22, shield: 14, archer: 22 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [95, 119], hp: { design: 5450, code: 5450 },
          hitsAtBase: { grunt: 15, spear: 20, shield: 35, archer: 13 }, guaranteed: '',
          boss: null,
          exp: { gems: 78, gemValue: 2, waveExp: 156, cumulative: 1291, levelAtEnd: 11, targetLevel: null }
        },
        {
          wave: 14, tier: '최고 밀도', timeSec: [360, 380],
          spawnCount: 36, spawnInterval: 0.21, spawnDurationSec: 7.35,
          composition: { grunt: 14, spear: 9, shield: 5, archer: 8 },
          ratioPct: { grunt: 39, spear: 25, shield: 14, archer: 22 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [98, 122], hp: { design: 6450, code: 6450 },
          hitsAtBase: { grunt: 18, spear: 24, shield: 41, archer: 15 }, guaranteed: '',
          boss: null,
          exp: { gems: 78, gemValue: 2, waveExp: 156, cumulative: 1447, levelAtEnd: 12, targetLevel: 12 }
        },
        {
          wave: 15, tier: '마지막 우두머리', timeSec: [380, 420],
          spawnCount: 24, spawnInterval: 0.28, spawnDurationSec: 6.44,
          composition: { grunt: 10, spear: 5, shield: 4, archer: 5 },
          ratioPct: { grunt: 42, spear: 21, shield: 17, archer: 21 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [101, 125], hp: { design: 4300, code: 4300 },
          hitsAtBase: { grunt: 19, spear: 25, shield: 43, archer: 16 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '장만성', hp: 13000, weak: '물', finalBoss: true, docFinalBoss: true, repeat: false },
          exp: { gems: 101, gemValue: 2, waveExp: 162, cumulative: 1609, levelAtEnd: 13, targetLevel: 13 }
        }
      ]
    },
    {
      id: '1-2', order: 2, name: '꺼지지 않는 불씨', subtitle: '1-2 황건의 불씨', part: '1부 황건적의 난', difficulty: '약',
      race: 'yellowturban', raceName: '황건', mapTheme: 'yellowturban', mapLabel: '황건적편',
      identity: '약 구간. 성벽 아래 완성의 황건이라 궁수 비중이 26%로 높고 방패 정예는 10%로 적다. 물량·체력이 1-1의 92%다. 우두머리가 둘(파재·한충)뿐이라 15물결은 한충이 결전 형태로 다시 나온다.',
      modifiers: { countScale: 0.92, hpScale: 0.92, expScale: 1.06, source: '1-1은 코드 기준 / 다른 구간은 [제안]' },
      bosses: {
        5: { name: '파재', hp: 24000, weak: '뇌', finalBoss: false, repeat: false },
        10: { name: '한충', hp: 58000, weak: '화염', finalBoss: false, repeat: false },
        15: { name: '한충', hp: 110000, weak: '냉기', finalBoss: true, repeat: true }
      },
      summary: { totalEnemies: 759, totalGems: 879, totalExp: 1579, finalLevel: 13, firstLevelUpTargetSec: 20,
        anchors: [ { wave: 1, targetLevel: 2, levelAtEnd: 2, met: true, cumulative: 19 }, { wave: 4, targetLevel: 4, levelAtEnd: 4, met: true, cumulative: 127 }, { wave: 5, targetLevel: 5, levelAtEnd: 5, met: true, cumulative: 200 }, { wave: 9, targetLevel: 8, levelAtEnd: 8, met: true, cumulative: 684 }, { wave: 10, targetLevel: 9, levelAtEnd: 9, met: true, cumulative: 815 }, { wave: 14, targetLevel: 12, levelAtEnd: 12, met: true, cumulative: 1418 }, { wave: 15, targetLevel: 13, levelAtEnd: 13, met: true, cumulative: 1579 } ] },
      waves: [
        {
          wave: 1, tier: '입문', timeSec: [0, 28],
          spawnCount: 18, spawnInterval: 0.38, spawnDurationSec: 6.84,
          composition: { grunt: 15, spear: 0, shield: 0, archer: 3 },
          ratioPct: { grunt: 83, spear: 0, shield: 0, archer: 17 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [59, 83], hp: { design: 166, code: 880 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 18, gemValue: 1, waveExp: 19, cumulative: 19, levelAtEnd: 2, targetLevel: 2 }
        },
        {
          wave: 2, tier: '입문', timeSec: [28, 55],
          spawnCount: 18, spawnInterval: 0.55, spawnDurationSec: 9.9,
          composition: { grunt: 15, spear: 0, shield: 0, archer: 3 },
          ratioPct: { grunt: 83, spear: 0, shield: 0, archer: 17 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [62, 86], hp: { design: 184, code: 920 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 18, gemValue: 1, waveExp: 19, cumulative: 38, levelAtEnd: 2, targetLevel: null }
        },
        {
          wave: 3, tier: '상승', timeSec: [55, 82],
          spawnCount: 40, spawnInterval: 0.38, spawnDurationSec: 15.2,
          composition: { grunt: 30, spear: 0, shield: 0, archer: 10 },
          ratioPct: { grunt: 75, spear: 0, shield: 0, archer: 25 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [65, 89], hp: { design: 276, code: 980 },
          hitsAtBase: { grunt: 2, spear: null, shield: null, archer: 1 }, guaranteed: '',
          boss: null,
          exp: { gems: 40, gemValue: 1, waveExp: 42, cumulative: 80, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 4, tier: '상승', timeSec: [82, 110],
          spawnCount: 44, spawnInterval: 0.36, spawnDurationSec: 15.84,
          composition: { grunt: 33, spear: 0, shield: 0, archer: 11 },
          ratioPct: { grunt: 75, spear: 0, shield: 0, archer: 25 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [68, 92], hp: { design: 386, code: 1060 },
          hitsAtBase: { grunt: 2, spear: null, shield: null, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 44, gemValue: 1, waveExp: 47, cumulative: 127, levelAtEnd: 4, targetLevel: 4 }
        },
        {
          wave: 5, tier: '첫 우두머리', timeSec: [110, 140],
          spawnCount: 29, spawnInterval: 0.35, spawnDurationSec: 10.15,
          composition: { grunt: 14, spear: 5, shield: 3, archer: 7 },
          ratioPct: { grunt: 49, spear: 17, shield: 10, archer: 24 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [71, 95], hp: { design: 442, code: 1120 },
          hitsAtBase: { grunt: 2, spear: 4, shield: 4, archer: 2 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '파재', hp: 24000, weak: '뇌', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 69, gemValue: 1, waveExp: 73, cumulative: 200, levelAtEnd: 5, targetLevel: 5 }
        },
        {
          wave: 6, tier: '정예 구간', timeSec: [140, 165],
          spawnCount: 50, spawnInterval: 0.33, spawnDurationSec: 16.5,
          composition: { grunt: 24, spear: 8, shield: 5, archer: 13 },
          ratioPct: { grunt: 48, spear: 16, shield: 10, archer: 26 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [74, 98], hp: { design: 644, code: 1280 },
          hitsAtBase: { grunt: 3, spear: 5, shield: 6, archer: 3 }, guaranteed: '',
          boss: null,
          exp: { gems: 50, gemValue: 2, waveExp: 106, cumulative: 306, levelAtEnd: 6, targetLevel: null }
        },
        {
          wave: 7, tier: '정예 구간', timeSec: [165, 190],
          spawnCount: 55, spawnInterval: 0.31, spawnDurationSec: 17.05,
          composition: { grunt: 26, spear: 9, shield: 6, archer: 14 },
          ratioPct: { grunt: 48, spear: 16, shield: 11, archer: 25 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [77, 101], hp: { design: 828, code: 1490 },
          hitsAtBase: { grunt: 4, spear: 7, shield: 7, archer: 3 }, guaranteed: '',
          boss: null,
          exp: { gems: 55, gemValue: 2, waveExp: 117, cumulative: 423, levelAtEnd: 6, targetLevel: null }
        },
        {
          wave: 8, tier: '정예 구간', timeSec: [190, 215],
          spawnCount: 59, spawnInterval: 0.29, spawnDurationSec: 17.11,
          composition: { grunt: 28, spear: 10, shield: 6, archer: 15 },
          ratioPct: { grunt: 48, spear: 17, shield: 10, archer: 25 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [80, 104], hp: { design: 1012, code: 1570 },
          hitsAtBase: { grunt: 4, spear: 8, shield: 9, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 59, gemValue: 2, waveExp: 125, cumulative: 548, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 9, tier: '정예 구간', timeSec: [215, 240],
          spawnCount: 64, spawnInterval: 0.27, spawnDurationSec: 17.28,
          composition: { grunt: 31, spear: 10, shield: 6, archer: 17 },
          ratioPct: { grunt: 48, spear: 16, shield: 9, archer: 27 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [83, 107], hp: { design: 1159, code: 1660 },
          hitsAtBase: { grunt: 5, spear: 9, shield: 10, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 64, gemValue: 2, waveExp: 136, cumulative: 684, levelAtEnd: 8, targetLevel: 8 }
        },
        {
          wave: 10, tier: '둘째 우두머리', timeSec: [240, 270],
          spawnCount: 42, spawnInterval: 0.26, spawnDurationSec: 10.92,
          composition: { grunt: 20, spear: 7, shield: 4, archer: 11 },
          ratioPct: { grunt: 47, spear: 17, shield: 10, archer: 26 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [86, 110], hp: { design: 1242, code: 1650 },
          hitsAtBase: { grunt: 5, spear: 10, shield: 11, archer: 4 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '한충', hp: 58000, weak: '화염', finalBoss: false, docFinalBoss: true, repeat: false, note: '한충은 10물결과 15물결에 두 번 나온다. 10물결은 마지막 우두머리가 아니고 15물결이 결전(체력 110000)이다.' },
          exp: { gems: 82, gemValue: 2, waveExp: 131, cumulative: 815, levelAtEnd: 9, targetLevel: 9 }
        },
        {
          wave: 11, tier: '최고 밀도', timeSec: [270, 300],
          spawnCount: 68, spawnInterval: 0.25, spawnDurationSec: 17,
          composition: { grunt: 32, spear: 11, shield: 7, archer: 18 },
          ratioPct: { grunt: 48, spear: 16, shield: 10, archer: 26 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [89, 113], hp: { design: 1564, code: 1950 },
          hitsAtBase: { grunt: 7, spear: 12, shield: 13, archer: 5 }, guaranteed: '',
          boss: null,
          exp: { gems: 68, gemValue: 2, waveExp: 144, cumulative: 959, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 12, tier: '최고 밀도', timeSec: [300, 330],
          spawnCount: 72, spawnInterval: 0.24, spawnDurationSec: 17.28,
          composition: { grunt: 35, spear: 11, shield: 7, archer: 19 },
          ratioPct: { grunt: 49, spear: 15, shield: 10, archer: 26 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [92, 116], hp: { design: 1840, code: 2340 },
          hitsAtBase: { grunt: 8, spear: 14, shield: 16, archer: 6 }, guaranteed: '',
          boss: null,
          exp: { gems: 72, gemValue: 2, waveExp: 153, cumulative: 1112, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 13, tier: '최고 밀도', timeSec: [330, 360],
          spawnCount: 72, spawnInterval: 0.23, spawnDurationSec: 16.56,
          composition: { grunt: 35, spear: 11, shield: 7, archer: 19 },
          ratioPct: { grunt: 49, spear: 15, shield: 10, archer: 26 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [95, 119], hp: { design: 2116, code: 2500 },
          hitsAtBase: { grunt: 9, spear: 16, shield: 18, archer: 7 }, guaranteed: '',
          boss: null,
          exp: { gems: 72, gemValue: 2, waveExp: 153, cumulative: 1265, levelAtEnd: 11, targetLevel: null }
        },
        {
          wave: 14, tier: '최고 밀도', timeSec: [360, 380],
          spawnCount: 72, spawnInterval: 0.22, spawnDurationSec: 15.84,
          composition: { grunt: 35, spear: 11, shield: 7, archer: 19 },
          ratioPct: { grunt: 49, spear: 15, shield: 10, archer: 26 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [98, 122], hp: { design: 2392, code: 2670 },
          hitsAtBase: { grunt: 10, spear: 18, shield: 20, archer: 8 }, guaranteed: '',
          boss: null,
          exp: { gems: 72, gemValue: 2, waveExp: 153, cumulative: 1418, levelAtEnd: 12, targetLevel: 12 }
        },
        {
          wave: 15, tier: '마지막 우두머리', timeSec: [380, 420],
          spawnCount: 56, spawnInterval: 0.21, spawnDurationSec: 11.76,
          composition: { grunt: 27, spear: 9, shield: 6, archer: 14 },
          ratioPct: { grunt: 48, spear: 16, shield: 11, archer: 25 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [101, 125], hp: { design: 2668, code: 2900 },
          hitsAtBase: { grunt: 11, spear: 20, shield: 22, archer: 9 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '한충', hp: 110000, weak: '냉기', finalBoss: true, docFinalBoss: true, repeat: true, weakDocField: '화염' },
          exp: { gems: 96, gemValue: 2, waveExp: 161, cumulative: 1579, levelAtEnd: 13, targetLevel: 13 }
        }
      ]
    },
    {
      id: '1-3', order: 3, name: '황천의 제단', subtitle: '1-3 황건의 본거지', part: '1부 황건적의 난', difficulty: '강',
      race: 'yellowturban', raceName: '황건', mapTheme: 'yellowturban', mapLabel: '황건적편',
      identity: '강 구간. 황건 본대라 창병 24%·방패 정예 20%로 막아서는 적이 많고 궁수는 16%로 줄었다. 물량 108%·체력 110%. 11~14물결 밀도가 1부에서 가장 높다.',
      modifiers: { countScale: 1.08, hpScale: 1.1, expScale: 1, source: '1-1은 코드 기준 / 다른 구간은 [제안]' },
      bosses: {
        5: { name: '장보', hp: 30000, weak: '뇌', finalBoss: false, repeat: false },
        10: { name: '장량', hp: 70000, weak: '화염', finalBoss: false, repeat: false },
        15: { name: '장각', hp: 132000, weak: '냉기', finalBoss: true, repeat: false }
      },
      summary: { totalEnemies: 893, totalGems: 1013, totalExp: 1729, finalLevel: 13, firstLevelUpTargetSec: 20,
        anchors: [ { wave: 1, targetLevel: 2, levelAtEnd: 2, met: true, cumulative: 22 }, { wave: 4, targetLevel: 4, levelAtEnd: 4, met: true, cumulative: 144 }, { wave: 5, targetLevel: 5, levelAtEnd: 5, met: true, cumulative: 217 }, { wave: 9, targetLevel: 8, levelAtEnd: 8, met: true, cumulative: 753 }, { wave: 10, targetLevel: 9, levelAtEnd: 9, met: true, cumulative: 893 }, { wave: 14, targetLevel: 12, levelAtEnd: 12, met: true, cumulative: 1557 }, { wave: 15, targetLevel: 13, levelAtEnd: 13, met: true, cumulative: 1729 } ] },
      waves: [
        {
          wave: 1, tier: '입문', timeSec: [0, 28],
          spawnCount: 22, spawnInterval: 0.38, spawnDurationSec: 8.36,
          composition: { grunt: 18, spear: 0, shield: 0, archer: 4 },
          ratioPct: { grunt: 82, spear: 0, shield: 0, archer: 18 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [59, 83], hp: { design: 198, code: 880 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 22, gemValue: 1, waveExp: 22, cumulative: 22, levelAtEnd: 2, targetLevel: 2 }
        },
        {
          wave: 2, tier: '입문', timeSec: [28, 55],
          spawnCount: 22, spawnInterval: 0.55, spawnDurationSec: 12.1,
          composition: { grunt: 18, spear: 0, shield: 0, archer: 4 },
          ratioPct: { grunt: 82, spear: 0, shield: 0, archer: 18 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [62, 86], hp: { design: 220, code: 920 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 22, gemValue: 1, waveExp: 22, cumulative: 44, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 3, tier: '상승', timeSec: [55, 82],
          spawnCount: 48, spawnInterval: 0.38, spawnDurationSec: 18.24,
          composition: { grunt: 32, spear: 7, shield: 0, archer: 9 },
          ratioPct: { grunt: 66, spear: 15, shield: 0, archer: 19 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [65, 89], hp: { design: 330, code: 980 },
          hitsAtBase: { grunt: 2, spear: 3, shield: null, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 48, gemValue: 1, waveExp: 48, cumulative: 92, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 4, tier: '상승', timeSec: [82, 110],
          spawnCount: 52, spawnInterval: 0.36, spawnDurationSec: 18.72,
          composition: { grunt: 34, spear: 7, shield: 0, archer: 11 },
          ratioPct: { grunt: 66, spear: 13, shield: 0, archer: 21 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [68, 92], hp: { design: 462, code: 1060 },
          hitsAtBase: { grunt: 2, spear: 4, shield: null, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 52, gemValue: 1, waveExp: 52, cumulative: 144, levelAtEnd: 4, targetLevel: 4 }
        },
        {
          wave: 5, tier: '첫 우두머리', timeSec: [110, 140],
          spawnCount: 33, spawnInterval: 0.35, spawnDurationSec: 11.55,
          composition: { grunt: 13, spear: 8, shield: 7, archer: 5 },
          ratioPct: { grunt: 40, spear: 24, shield: 21, archer: 15 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [71, 95], hp: { design: 528, code: 1120 },
          hitsAtBase: { grunt: 3, spear: 4, shield: 5, archer: 2 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '장보', hp: 30000, weak: '뇌', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 73, gemValue: 1, waveExp: 73, cumulative: 217, levelAtEnd: 5, targetLevel: 5 }
        },
        {
          wave: 6, tier: '정예 구간', timeSec: [140, 165],
          spawnCount: 58, spawnInterval: 0.33, spawnDurationSec: 19.14,
          composition: { grunt: 23, spear: 14, shield: 12, archer: 9 },
          ratioPct: { grunt: 39, spear: 24, shield: 21, archer: 16 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [74, 98], hp: { design: 770, code: 1280 },
          hitsAtBase: { grunt: 3, spear: 6, shield: 7, archer: 3 }, guaranteed: '',
          boss: null,
          exp: { gems: 58, gemValue: 2, waveExp: 116, cumulative: 333, levelAtEnd: 6, targetLevel: null }
        },
        {
          wave: 7, tier: '정예 구간', timeSec: [165, 190],
          spawnCount: 65, spawnInterval: 0.31, spawnDurationSec: 20.15,
          composition: { grunt: 26, spear: 16, shield: 13, archer: 10 },
          ratioPct: { grunt: 40, spear: 25, shield: 20, archer: 15 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [77, 101], hp: { design: 990, code: 1490 },
          hitsAtBase: { grunt: 4, spear: 8, shield: 9, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 65, gemValue: 2, waveExp: 130, cumulative: 463, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 8, tier: '정예 구간', timeSec: [190, 215],
          spawnCount: 69, spawnInterval: 0.29, spawnDurationSec: 20.01,
          composition: { grunt: 28, spear: 16, shield: 14, archer: 11 },
          ratioPct: { grunt: 41, spear: 23, shield: 20, archer: 16 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [80, 104], hp: { design: 1210, code: 1570 },
          hitsAtBase: { grunt: 5, spear: 9, shield: 10, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 69, gemValue: 2, waveExp: 138, cumulative: 601, levelAtEnd: 8, targetLevel: null }
        },
        {
          wave: 9, tier: '정예 구간', timeSec: [215, 240],
          spawnCount: 76, spawnInterval: 0.27, spawnDurationSec: 20.52,
          composition: { grunt: 31, spear: 18, shield: 15, archer: 12 },
          ratioPct: { grunt: 40, spear: 24, shield: 20, archer: 16 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [83, 107], hp: { design: 1386, code: 1660 },
          hitsAtBase: { grunt: 6, spear: 11, shield: 12, archer: 5 }, guaranteed: '',
          boss: null,
          exp: { gems: 76, gemValue: 2, waveExp: 152, cumulative: 753, levelAtEnd: 8, targetLevel: 8 }
        },
        {
          wave: 10, tier: '둘째 우두머리', timeSec: [240, 270],
          spawnCount: 50, spawnInterval: 0.26, spawnDurationSec: 13,
          composition: { grunt: 20, spear: 12, shield: 10, archer: 8 },
          ratioPct: { grunt: 40, spear: 24, shield: 20, archer: 16 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [86, 110], hp: { design: 1485, code: 1650 },
          hitsAtBase: { grunt: 6, spear: 11, shield: 13, archer: 5 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '장량', hp: 70000, weak: '화염', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 90, gemValue: 2, waveExp: 140, cumulative: 893, levelAtEnd: 9, targetLevel: 9 }
        },
        {
          wave: 11, tier: '최고 밀도', timeSec: [270, 300],
          spawnCount: 80, spawnInterval: 0.25, spawnDurationSec: 20,
          composition: { grunt: 32, spear: 19, shield: 16, archer: 13 },
          ratioPct: { grunt: 40, spear: 24, shield: 20, archer: 16 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [89, 113], hp: { design: 1870, code: 1950 },
          hitsAtBase: { grunt: 8, spear: 14, shield: 16, archer: 6 }, guaranteed: '',
          boss: null,
          exp: { gems: 80, gemValue: 2, waveExp: 160, cumulative: 1053, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 12, tier: '최고 밀도', timeSec: [300, 330],
          spawnCount: 84, spawnInterval: 0.24, spawnDurationSec: 20.16,
          composition: { grunt: 34, spear: 20, shield: 17, archer: 13 },
          ratioPct: { grunt: 41, spear: 24, shield: 20, archer: 15 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [92, 116], hp: { design: 2200, code: 2340 },
          hitsAtBase: { grunt: 9, spear: 16, shield: 18, archer: 7 }, guaranteed: '',
          boss: null,
          exp: { gems: 84, gemValue: 2, waveExp: 168, cumulative: 1221, levelAtEnd: 11, targetLevel: null }
        },
        {
          wave: 13, tier: '최고 밀도', timeSec: [330, 360],
          spawnCount: 84, spawnInterval: 0.23, spawnDurationSec: 19.32,
          composition: { grunt: 34, spear: 20, shield: 17, archer: 13 },
          ratioPct: { grunt: 41, spear: 24, shield: 20, archer: 15 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [95, 119], hp: { design: 2530, code: 2500 },
          hitsAtBase: { grunt: 10, spear: 19, shield: 21, archer: 9 }, guaranteed: '',
          boss: null,
          exp: { gems: 84, gemValue: 2, waveExp: 168, cumulative: 1389, levelAtEnd: 12, targetLevel: null }
        },
        {
          wave: 14, tier: '최고 밀도', timeSec: [360, 380],
          spawnCount: 84, spawnInterval: 0.22, spawnDurationSec: 18.48,
          composition: { grunt: 34, spear: 20, shield: 17, archer: 13 },
          ratioPct: { grunt: 41, spear: 24, shield: 20, archer: 15 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [98, 122], hp: { design: 2860, code: 2670 },
          hitsAtBase: { grunt: 12, spear: 21, shield: 24, archer: 10 }, guaranteed: '',
          boss: null,
          exp: { gems: 84, gemValue: 2, waveExp: 168, cumulative: 1557, levelAtEnd: 12, targetLevel: 12 }
        },
        {
          wave: 15, tier: '마지막 우두머리', timeSec: [380, 420],
          spawnCount: 66, spawnInterval: 0.21, spawnDurationSec: 13.86,
          composition: { grunt: 26, spear: 16, shield: 13, archer: 11 },
          ratioPct: { grunt: 39, spear: 24, shield: 20, archer: 17 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [101, 125], hp: { design: 3190, code: 2900 },
          hitsAtBase: { grunt: 13, spear: 24, shield: 27, archer: 11 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '장각', hp: 132000, weak: '냉기', finalBoss: true, docFinalBoss: true, repeat: false },
          exp: { gems: 106, gemValue: 2, waveExp: 172, cumulative: 1729, levelAtEnd: 13, targetLevel: 13 }
        }
      ]
    },
    {
      id: '2-1', order: 4, name: '낙양 성문 앞', subtitle: '2-1 동탁전', part: '동탁 토벌', difficulty: '동탁전',
      race: 'dongzhuo', raceName: '동탁군', mapTheme: 'dongzhuo', mapLabel: '동탁전편',
      identity: '동탁전. 겉모습만 동탁군 병사·창병·방패 정예·궁수로 바꾼다. 방패 정예 22%·궁수 18%로 진영이 단단하고, 체력이 1-1의 120%다. 낙양 성곽 배경(동탁전편)을 쓴다.',
      modifiers: { countScale: 1.05, hpScale: 1.2, expScale: 1, source: '1-1은 코드 기준 / 다른 구간은 [제안]' },
      bosses: {
        5: { name: '화웅', hp: 32000, weak: '뇌', finalBoss: false, repeat: false },
        10: { name: '서영', hp: 76000, weak: '화염', finalBoss: false, repeat: false },
        15: { name: '동탁', hp: 140000, weak: '냉기', finalBoss: true, repeat: false }
      },
      summary: { totalEnemies: 868, totalGems: 988, totalExp: 1685, finalLevel: 13, firstLevelUpTargetSec: 20,
        anchors: [ { wave: 1, targetLevel: 2, levelAtEnd: 2, met: true, cumulative: 21 }, { wave: 4, targetLevel: 4, levelAtEnd: 4, met: true, cumulative: 138 }, { wave: 5, targetLevel: 5, levelAtEnd: 5, met: true, cumulative: 211 }, { wave: 9, targetLevel: 8, levelAtEnd: 8, met: true, cumulative: 733 }, { wave: 10, targetLevel: 9, levelAtEnd: 9, met: true, cumulative: 869 }, { wave: 14, targetLevel: 12, levelAtEnd: 12, met: true, cumulative: 1517 }, { wave: 15, targetLevel: 13, levelAtEnd: 13, met: true, cumulative: 1685 } ] },
      waves: [
        {
          wave: 1, tier: '입문', timeSec: [0, 28],
          spawnCount: 21, spawnInterval: 0.38, spawnDurationSec: 7.98,
          composition: { grunt: 17, spear: 0, shield: 0, archer: 4 },
          ratioPct: { grunt: 81, spear: 0, shield: 0, archer: 19 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [59, 83], hp: { design: 216, code: 880 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 21, gemValue: 1, waveExp: 21, cumulative: 21, levelAtEnd: 2, targetLevel: 2 }
        },
        {
          wave: 2, tier: '입문', timeSec: [28, 55],
          spawnCount: 21, spawnInterval: 0.55, spawnDurationSec: 11.55,
          composition: { grunt: 17, spear: 0, shield: 0, archer: 4 },
          ratioPct: { grunt: 81, spear: 0, shield: 0, archer: 19 },
          lanes: { openMin: 3, openMax: 3, emptyMin: 2, emptyMax: 2 },
          rowSpeedPx: [62, 86], hp: { design: 240, code: 920 },
          hitsAtBase: { grunt: 1, spear: null, shield: null, archer: 1 }, guaranteed: '세 번째로 나오는 적을 궁수로 보장(설명상 첫 줄 가운데 길)',
          boss: null,
          exp: { gems: 21, gemValue: 1, waveExp: 21, cumulative: 42, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 3, tier: '상승', timeSec: [55, 82],
          spawnCount: 46, spawnInterval: 0.38, spawnDurationSec: 17.48,
          composition: { grunt: 29, spear: 6, shield: 4, archer: 7 },
          ratioPct: { grunt: 63, spear: 13, shield: 9, archer: 15 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [65, 89], hp: { design: 360, code: 980 },
          hitsAtBase: { grunt: 2, spear: 3, shield: 3, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 46, gemValue: 1, waveExp: 46, cumulative: 88, levelAtEnd: 3, targetLevel: null }
        },
        {
          wave: 4, tier: '상승', timeSec: [82, 110],
          spawnCount: 50, spawnInterval: 0.36, spawnDurationSec: 18,
          composition: { grunt: 31, spear: 7, shield: 4, archer: 8 },
          ratioPct: { grunt: 62, spear: 14, shield: 8, archer: 16 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [68, 92], hp: { design: 504, code: 1060 },
          hitsAtBase: { grunt: 2, spear: 4, shield: 5, archer: 2 }, guaranteed: '',
          boss: null,
          exp: { gems: 50, gemValue: 1, waveExp: 50, cumulative: 138, levelAtEnd: 4, targetLevel: 4 }
        },
        {
          wave: 5, tier: '첫 우두머리', timeSec: [110, 140],
          spawnCount: 33, spawnInterval: 0.35, spawnDurationSec: 11.55,
          composition: { grunt: 13, spear: 7, shield: 7, archer: 6 },
          ratioPct: { grunt: 40, spear: 21, shield: 21, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [71, 95], hp: { design: 576, code: 1120 },
          hitsAtBase: { grunt: 3, spear: 5, shield: 5, archer: 2 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '화웅', hp: 32000, weak: '뇌', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 73, gemValue: 1, waveExp: 73, cumulative: 211, levelAtEnd: 5, targetLevel: 5 }
        },
        {
          wave: 6, tier: '정예 구간', timeSec: [140, 165],
          spawnCount: 57, spawnInterval: 0.33, spawnDurationSec: 18.81,
          composition: { grunt: 23, spear: 11, shield: 13, archer: 10 },
          ratioPct: { grunt: 40, spear: 19, shield: 23, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [74, 98], hp: { design: 840, code: 1280 },
          hitsAtBase: { grunt: 4, spear: 7, shield: 7, archer: 3 }, guaranteed: '',
          boss: null,
          exp: { gems: 57, gemValue: 2, waveExp: 114, cumulative: 325, levelAtEnd: 6, targetLevel: null }
        },
        {
          wave: 7, tier: '정예 구간', timeSec: [165, 190],
          spawnCount: 63, spawnInterval: 0.31, spawnDurationSec: 19.53,
          composition: { grunt: 25, spear: 13, shield: 14, archer: 11 },
          ratioPct: { grunt: 40, spear: 21, shield: 22, archer: 17 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [77, 101], hp: { design: 1080, code: 1490 },
          hitsAtBase: { grunt: 5, spear: 8, shield: 9, archer: 4 }, guaranteed: '',
          boss: null,
          exp: { gems: 63, gemValue: 2, waveExp: 126, cumulative: 451, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 8, tier: '정예 구간', timeSec: [190, 215],
          spawnCount: 67, spawnInterval: 0.29, spawnDurationSec: 19.43,
          composition: { grunt: 27, spear: 13, shield: 15, archer: 12 },
          ratioPct: { grunt: 41, spear: 19, shield: 22, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [80, 104], hp: { design: 1320, code: 1570 },
          hitsAtBase: { grunt: 6, spear: 10, shield: 11, archer: 5 }, guaranteed: '',
          boss: null,
          exp: { gems: 67, gemValue: 2, waveExp: 134, cumulative: 585, levelAtEnd: 7, targetLevel: null }
        },
        {
          wave: 9, tier: '정예 구간', timeSec: [215, 240],
          spawnCount: 74, spawnInterval: 0.27, spawnDurationSec: 19.98,
          composition: { grunt: 30, spear: 15, shield: 16, archer: 13 },
          ratioPct: { grunt: 40, spear: 20, shield: 22, archer: 18 },
          lanes: { openMin: 3, openMax: 4, emptyMin: 1, emptyMax: 2 },
          rowSpeedPx: [83, 107], hp: { design: 1512, code: 1660 },
          hitsAtBase: { grunt: 6, spear: 11, shield: 13, archer: 5 }, guaranteed: '',
          boss: null,
          exp: { gems: 74, gemValue: 2, waveExp: 148, cumulative: 733, levelAtEnd: 8, targetLevel: 8 }
        },
        {
          wave: 10, tier: '둘째 우두머리', timeSec: [240, 270],
          spawnCount: 48, spawnInterval: 0.26, spawnDurationSec: 12.48,
          composition: { grunt: 19, spear: 10, shield: 10, archer: 9 },
          ratioPct: { grunt: 39, spear: 21, shield: 21, archer: 19 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [86, 110], hp: { design: 1620, code: 1650 },
          hitsAtBase: { grunt: 7, spear: 12, shield: 14, archer: 6 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '서영', hp: 76000, weak: '화염', finalBoss: false, docFinalBoss: false, repeat: false },
          exp: { gems: 88, gemValue: 2, waveExp: 136, cumulative: 869, levelAtEnd: 9, targetLevel: 9 }
        },
        {
          wave: 11, tier: '최고 밀도', timeSec: [270, 300],
          spawnCount: 78, spawnInterval: 0.25, spawnDurationSec: 19.5,
          composition: { grunt: 31, spear: 16, shield: 17, archer: 14 },
          ratioPct: { grunt: 39, spear: 21, shield: 22, archer: 18 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [89, 113], hp: { design: 2040, code: 1950 },
          hitsAtBase: { grunt: 8, spear: 15, shield: 17, archer: 7 }, guaranteed: '',
          boss: null,
          exp: { gems: 78, gemValue: 2, waveExp: 156, cumulative: 1025, levelAtEnd: 10, targetLevel: null }
        },
        {
          wave: 12, tier: '최고 밀도', timeSec: [300, 330],
          spawnCount: 82, spawnInterval: 0.24, spawnDurationSec: 19.68,
          composition: { grunt: 33, spear: 16, shield: 18, archer: 15 },
          ratioPct: { grunt: 40, spear: 20, shield: 22, archer: 18 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [92, 116], hp: { design: 2400, code: 2340 },
          hitsAtBase: { grunt: 10, spear: 18, shield: 20, archer: 8 }, guaranteed: '',
          boss: null,
          exp: { gems: 82, gemValue: 2, waveExp: 164, cumulative: 1189, levelAtEnd: 11, targetLevel: null }
        },
        {
          wave: 13, tier: '최고 밀도', timeSec: [330, 360],
          spawnCount: 82, spawnInterval: 0.23, spawnDurationSec: 18.86,
          composition: { grunt: 33, spear: 16, shield: 18, archer: 15 },
          ratioPct: { grunt: 40, spear: 20, shield: 22, archer: 18 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [95, 119], hp: { design: 2760, code: 2500 },
          hitsAtBase: { grunt: 11, spear: 21, shield: 23, archer: 9 }, guaranteed: '',
          boss: null,
          exp: { gems: 82, gemValue: 2, waveExp: 164, cumulative: 1353, levelAtEnd: 12, targetLevel: null }
        },
        {
          wave: 14, tier: '최고 밀도', timeSec: [360, 380],
          spawnCount: 82, spawnInterval: 0.22, spawnDurationSec: 18.04,
          composition: { grunt: 33, spear: 16, shield: 18, archer: 15 },
          ratioPct: { grunt: 40, spear: 20, shield: 22, archer: 18 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [98, 122], hp: { design: 3120, code: 2670 },
          hitsAtBase: { grunt: 13, spear: 23, shield: 26, archer: 10 }, guaranteed: '',
          boss: null,
          exp: { gems: 82, gemValue: 2, waveExp: 164, cumulative: 1517, levelAtEnd: 12, targetLevel: 12 }
        },
        {
          wave: 15, tier: '마지막 우두머리', timeSec: [380, 420],
          spawnCount: 64, spawnInterval: 0.21, spawnDurationSec: 13.44,
          composition: { grunt: 26, spear: 13, shield: 14, archer: 11 },
          ratioPct: { grunt: 41, spear: 20, shield: 22, archer: 17 },
          lanes: { openMin: 4, openMax: 4, emptyMin: 1, emptyMax: 1 },
          rowSpeedPx: [101, 125], hp: { design: 3480, code: 2900 },
          hitsAtBase: { grunt: 14, spear: 26, shield: 29, archer: 12 }, guaranteed: '우두머리 하나가 앞줄 가운데에 등장',
          boss: { name: '동탁', hp: 140000, weak: '냉기', finalBoss: true, docFinalBoss: true, repeat: false },
          exp: { gems: 104, gemValue: 2, waveExp: 168, cumulative: 1685, levelAtEnd: 13, targetLevel: 13 }
        }
      ]
    }
  ];

  /* ---------------------------------------------------------
     6. 우두머리 물결(5·10·15) 처리 규칙
     --------------------------------------------------------- */
  var BOSS_WAVES = [
    {
      wave: 5, label: '첫 우두머리',
      rule: '우두머리 하나가 앞줄 가운데(y 190)에 등장하고 그 물결의 잡몹이 함께 계속 나온다. 우두머리를 잡으면 금화 500을 받지만 물결은 남은 잡몹을 모두 잡아야 끝난다.',
      weak: '뇌', weakBonusPct: 60, bossShotDamage: 300,
      ringN: 10, bannerText: '황건 대장 ○○ / 동탁군 대장 ○○ (띠 대사 1줄)',
      hpNote: '우두머리 체력은 boss_patterns.js 값과 같다.'
    },
    {
      wave: 10, label: '둘째 우두머리',
      rule: '우두머리 하나가 등장하고 잡몹이 함께 계속 나온다. 잡으면 금화 500, 남은 잡몹을 모두 잡아야 다음 물결로 간다.',
      weak: '화염', weakBonusPct: 60, bossShotDamage: 300,
      ringN: 12, bannerText: '우두머리 등장 띠 1줄',
      hpNote: '우두머리 체력은 boss_patterns.js 값과 같다.'
    },
    {
      wave: 15, label: '마지막 우두머리',
      rule: '최종 우두머리. 잡는 순간 승리로 판이 끝난다(남은 잡몹은 정리하지 않아도 된다). 1-2는 우두머리가 둘뿐이라 한충이 결전 형태(체력 110000)로 다시 나온다.',
      weak: '냉기', weakBonusPct: 60, bossShotDamage: 300,
      ringN: 14, bannerText: '우두머리 등장 띠 1줄',
      hpNote: '최종 우두머리만 체력 25% 이하에서 최종 패턴이 하나 더 생긴다(boss_patterns.js finalBoss).'
    }
  ];
  var BOSS_RULES = {
    waves: [5, 10, 15],
    appearance: '우두머리는 화면 위쪽 고정 구역(y 140~240px, 가운데 y 190)에서 좌우·위아래로 천천히 움직이며 패턴을 쏜다. 주장을 추격하지 않는다 [코드 v59·v70].',
    banner: '등장할 때 띠 대사 1줄만 띄운다(전투 중 글 금지, D15). 이름 앞에 "황건 대장 " 또는 "동탁군 대장 "을 붙인다.',
    weakByWave: { 5: '뇌', 10: '화염', 15: '냉기' },
    weakNote: '현재 엔진은 물결 번호로 약점을 정한다(5 뇌, 10 화염, 15 냉기). 약점 속성으로 맞히면 피해 1.6배. 관우 고유 특성은 약점 피해 +20%가 더 붙는다.',
    phase: 'boss_patterns.js 의 3페이즈(100→50%%, 50→25%%, 25→0%%) 패턴 순서를 따른다. 페이즈가 바뀌면 1.0초 멈추고 새 패턴 예고를 0.15초 늘린다.',
    minionRule: '우두머리 물결에도 그 물결의 잡몹이 정상 출현 수만큼 나온다 [코드].',
    killReward: '우두머리를 잡으면 금화 500, 도감 등록. 5·10물결은 남은 잡몹을 모두 잡아야 다음 물결, 15물결은 우두머리를 잡는 순간 승리.',
    repeatFinal: { stage: '1-2', wave: 15, boss: '한충', hp: 110000, note: 'story_dialogues.js 1-2 repeatFinal·boss_patterns.js 한충 finalWaveHp 110000.' },
    weakConflict: '1-2 15물결 한충은 엔진 물결 규칙으로는 약점이 냉기인데 boss_patterns.js 한충의 weak 필드는 화염이다. 물결 규칙(냉기)을 따르되 확인이 필요하다.'
  };

  /* ---------------------------------------------------------
     7. 문서와 코드가 다른 부분 (확인 필요)
     --------------------------------------------------------- */
  var DOC_VS_CODE = [
    'stage 범위: game.js v72 는 BOSSES = {5 정원지, 10 배원소, 15 장만성} 한 벌만 돌린다(사실상 1-1). 1-2·1-3·2-1 은 ?boss=pajae|hanchung|hwaeung|seoyeong|dongtak, ?map=dongzhuo 로 QA만 할 수 있고 스테이지 선택·보스 표는 없다.',
    'D46 위치: 2-1 동탁전은 story_dialogues.js 에만 있고 D46 으로 1부에서 빠져 이후 부로 옮겨졌다. 이 모듈은 story_dialogues 와 같은 4구간(1-1·1-2·1-3·2-1) 표를 만든다.',
    'D43 초반 곡선: 문서는 "1~2물결 잡몹은 기본 공격 1~2타 안에 정리"인데 game.js ENEMY_HP 1물결 880 × 졸병 0.85 = 748 → 기본 공격 220으로 4방이다. hp.design(1물결 180·2물결 200)은 D43 에 맞춘 [제안]이고 hp.code 가 현재 코드값이다.',
    '체력 곡선: game.js ENEMY_HP 는 1-1 기준 한 벌뿐이고 스테이지별 구분이 없다. 1-2(92%)·1-3(110%)·2-1(120%) 배율과 hp.design 은 [제안].',
    '출현 수·간격: game.js WAVE_COUNT·WAVE_INTERVAL 은 1-1 [코드]와 같고 1-2(92%)·1-3(108%)·2-1(105%) 는 [제안] 배율이다. 2-1 물결 1 출현 수 21은 20×1.05 반올림.',
    '어종 비율: 게임 코드는 w<=4 에서 궁수 16%·졸병 84%, w>=5 에서 궁수 20%·창병 18%·방패 16%·졸병 46% 하나뿐이다(1-1 표와 같음). 다른 구간 비율은 [제안].',
    '빈 길: game.js 는 모든 물결에서 행마다 3~4길을 무작위(반반)로 골라 빈 길이 1개만 남는 행도 생긴다. 1~2물결 빈 길 2개 보장과 10~15물결 4길 고정은 [제안].',
    '궁수 보장: 코드는 "idx === 2 인 적을 궁수로" 못 박는데 그 적이 어느 길에 서는지는 행 길 계획에 달려 있다. 주석은 "첫 줄 가운데 칸"이라고 적혀 있다.',
    '경험치: game.js EXP_NEED(합계 2270까지 16단계)와 보석 1(우두머리 40)으로 1-1 보석 946개 → 마지막 9단계다. 05-progression §7 목표는 15물결 13단계(누적 1565). 이 모듈은 6물결부터 보석 가치 2 [제안]으로 모든 구간 목표 단계를 맞췄다.',
    '레벨업 횟수: 05-progression §1 은 "한 판 레벨업 16회 목표", §7 은 "12~13회 목표"로 서로 다르다. 이 모듈은 §7(1→13단계, 12회)을 기준으로 삼았다.',
    '1-2 경험치 106%: 1-2 는 물량이 759로 1-1(826)보다 적어 같은 보석 가치로는 14물결 11단계·15물결 12단계에 그친다. §7 목표(12·13단계)에 맞추려고 1-2 보석 경험치를 106%로 두었다 [제안].',
    '목표 단계 표기: 05-progression §7 "Lv2" 등을 화면 문구용으로 "2단계"로 적었다.',
    '위쪽 피격선: v88에서 ENTER_Y를 124 → 38로 낮췄다(상단 진입 직후 조기 타겟팅).',
    '우두머리 물결 잡몹: 문서는 5·10·15 물결의 잡몹 수를 따로 정하지 않았다. 코드는 그 물결의 정상 출현 수(1-1 31·46·61)를 그대로 보낸다. 표도 코드 기준.',
    '우두머리 추격: game.js 의 보스 speed 36·46 값은 있으나 실제 이동은 사인 궤적(y 140~240 고정)이라 speed 값은 쓰이지 않는다.',
    '1-2 15물결 한충 약점: 엔진은 물결 번호로 냉기를 주는데 boss_patterns.js 한충 weak 필드는 화염이다(한충은 10물결과 15물결에 두 번 나온다).',
    '일반 적 2종(황건 기병·황건 술사): 04-enemies-bosses.md [제안]에 있지만 game.js 에는 grunt·spear·shield·archer 4종뿐이라 뺐다.',
    '방패 정예 앞면 감소: 04-enemies-bosses.md 에는 없고 game.js 에만 있는 피해 35% 규칙(탄이 적 중심보다 아래에서 맞을 때)을 enemyKinds.shield.shot.frontHitMul 에 적었다.',
    '궁수·방패 사격 쿨타임: 코드 첫 사격 1.4~2.0초·2.6~3.6초, 사격 뒤 1.8~2.6초·4.2~5.6초(종류별). 문서에 수치 없음.',
    '보석·자석·승급 회복: 문서 05 §1 은 승급 회복 8%를 [미확인/시험판 검증 필요]로 두었고 코드는 8%(서황 12%)다. 자석 185px, 표주박 260px, 낙하 65px/초는 코드값이다.',
    '스테이지 이름: 1-3 의 "황천의 제단"과 2-1 의 "낙양 성문 앞"은 이 모듈이 붙인 화면용 이름 [제안]이다. story_dialogues.js 의 title 은 따로 있다.'
  ];

  /* ---------------------------------------------------------
     8. 도우미 · 내보내기
     --------------------------------------------------------- */
  var STAGE_BY_ID = {};
  STAGES.forEach(function (s) { STAGE_BY_ID[s.id] = s; });

  function stage(id) {
    if (id === 'dongtak' || id === '동탁전') id = '2-1';
    return STAGE_BY_ID[id] || null;
  }
  function wave(stageId, n) {
    var s = stage(stageId);
    if (!s) return null;
    n = Number(n);
    return (s.waves[n - 1]) || null;
  }
  function levelAtExp(exp) {
    var lv = 1;
    for (var i = 1; i < EXP_RULES.levelThresholds.length; i++) {
      if (exp >= EXP_RULES.levelThresholds[i]) lv = i + 1; else break;
    }
    return Math.min(EXP_RULES.maxLevel, lv);
  }
  function firstLevelUp(stageId) {
    var s = stage(stageId);
    if (!s) return null;
    var w1 = s.waves[0];
    var need = EXP_RULES.expNeed[0];
    var gemExp = w1.exp.gemValue;
    var gemsNeeded = Math.ceil(need / gemExp);
    return {
      stage: s.id, wave: 1, needExp: need, gemValue: gemExp, gemsNeeded: gemsNeeded,
      spawnAtSec: Math.round((gemsNeeded - 1) * w1.spawnInterval * 100) / 100,
      targetSec: 20, codeMeasuredSec: EXP_RULES.firstLevelUp.codeMeasuredSec,
      targetCardRule: '첫 승급 카드 3장 가운데 최소 1장은 새 변형 카드 [확정 D41]'
    };
  }
  function wavesOf(stageId) {
    var s = stage(stageId);
    return s ? s.waves : null;
  }
  function finalLevelOf(stageId) {
    var s = stage(stageId);
    return s ? s.summary.finalLevel : null;
  }

  T.waves = {
    version: 1,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/04-waves.md (D43)',
      'docs/design/spec/04-enemies-bosses.md (D36)',
      'docs/design/spec/05-progression.md (§7 15물결 경험치 표)',
      'docs/design/spec/06-ui.md·10-mvp.md',
      'docs/design/rework-decisions.md (D2·D15·D36·D41·D43·D46)',
      'game/tangtang/data/story_dialogues.js (bossWaves·repeatFinal)',
      'game/tangtang/data/boss_patterns.js (우두머리 체력·약점)',
      'game/tangtang/game.js v72 (WAVE_COUNT·WAVE_INTERVAL·ENEMY_HP·EXP_NEED·spawnEnemy·startWave)'
    ],
    meta: {
      locale: 'ko-KR',
      textRule: '화면에 보이는 문장에는 영어·외래어를 쓰지 않는다. 식별자(id)와 근거 문서 경로에만 영문을 쓴다.',
      stageOrder: ['1-1', '1-2', '1-3', '2-1'],
      waveCount: 15,
      bossWaves: [5, 10, 15],
      totalTimeSec: 420,
      totalTimeText: '7분',
      word: '물결 = 웨이브, 구간 = 스테이지, 우두머리 = 보스, 길 = 레인'
    },
    field: FIELD,
    enemyKinds: ENEMY_KINDS,
    kindOrder: KIND_ORDER,
    spawnRules: SPAWN_RULES,
    expRules: EXP_RULES,
    stages: STAGES,
    bossWaves: BOSS_WAVES,
    bossRules: BOSS_RULES,
    stage: stage,
    wave: wave,
    wavesOf: wavesOf,
    levelAtExp: levelAtExp,
    firstLevelUp: firstLevelUp,
    finalLevelOf: finalLevelOf,
    docVsCode: DOC_VS_CODE
  };
})();
