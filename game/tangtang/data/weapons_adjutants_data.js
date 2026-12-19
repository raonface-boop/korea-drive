/* =========================================================
   《삼국질주기》 무기 변형 · 부장 데이터 모듈
   파일: game/tangtang/data/weapons_adjutants_data.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/weapons_adjutants_data.js"></script>
        코드에서는 window.TANGTANG_DATA.weaponsAdjutants 로 접근.

   담긴 것
   1) base            — 주무기 누적 중첩 엔진 기준값 · 상한(문서/코드) · 코드 계산식
   2) variants        — D42·D51 확정 변형 보물 8종(방천화극·자웅일대검·삼첨도·청강검·칠성보도·의천검·장팔사모·청룡언월도)
                        중첩 1~5중첩별 배율·투사체 수·관통/벽반사/도탄/공속 수치, 장수별 제외 규칙
   3) bossAdjust        — 1:1 우두머리전 최소 보정(도탄·확산 등) 문서 규칙과 현재 코드 구현 상태
   4) reserved          — 유물/속성 보류 목록(태평요술서·화공서·백우선·유도)과 구버전 코드 보조 5종
   5) adjutants         — 부장(보조 장수) 마스터: 02-generals.md 와 현 코드 차이, 1부 솔로 0명 시작,
                          도감 실루엣, 초기 부장 3명(관평·장포·전위, 사장님 확정) 스펙·동행 시너지 [제안], 추후 합류 후보
   6) docVsCode         — 문서와 game.js v72 가 다른 부분(확인 필요)

   근거 문서
   - docs/design/spec/03-weapons.md   (D41·D42·D51 변형 8종·제외 규칙·보스전 보정·캡)
   - docs/design/spec/02-generals.md  (D30·D31·D38·D39 부장, 초기 부장 3명 [제안])
   - docs/design/spec/05-progression.md·08-monetization.md (부장 육성 단가·상한)
   - docs/design/spec/07-story-history.md (초기 부장 조운 연대 표기)
   - docs/design/spec/10-mvp.md       (1차 완성 범위: 부장 솔로 0명 시작)
   - docs/design/rework-decisions.md  (D11·D12·D23·D26·D29·D30·D31·D37·D38·D39·D41·D42·D49·D50·D51)
   - game/tangtang/game.js v72 (VARIANTS·attackInterval·fireVolley·spawnShockwave·pickBounceTarget·GENERALS·SUPPORTS·codexHTML)

   상태 표시: [확정] = 결정문 확정, [코드] = game.js v72 현재 값, [제안] = 문서 제안 또는 이 모듈 제안(시험판 확인 필요).
   화면에 보이는 문장(name·tag·screenText·desc·note)에는 영어·외래어를 쓰지 않는다.
   식별자(id)와 근거 문서 경로(basis·docVsCode)에만 영문을 쓴다.
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var T = window.TANGTANG_DATA;

  function round2(v) { return Math.round(v * 100) / 100; }
  function round3(v) { return Math.round(v * 1000) / 1000; }
  function round1(v) { return Math.round(v * 10) / 10; }

  /* ---------------------------------------------------------
     0. 기준값 — game.js v72 newGame()·fireVolley()·attackInterval()
     --------------------------------------------------------- */
  var BASE = {
    attack: 220,                 // [코드] 기본 공격력
    stackAttackBonus: 22,        // [코드] 변형 총중첩 1당 공격력 +22 (fireVolley: 220 + totalStacks × 22)
    attackIntervalSec: 0.46,     // [코드] 기본 공격 간격
    intervalPerBurstSec: 0.075,  // [코드] 방천화극 연속 발사 사이 간격
    projectileSpeed: 480,        // [코드] 기본 탄 속도(px/초)
    shotOffsetY: 42,             // [코드] 발사 시작점 앞쪽 오프셋(px)
    baseRadiusPx: 6,             // [코드] 기본 탄 반지름(px)
    lineSpacingPx: 24,           // [코드] 자웅일대검 나란한 줄 간격(px)
    wallInsetPx: 10,             // [코드] 좌우 벽 반사 경계 안쪽 여백(px)
    screenWidthPx: 430,          // [코드] 세로 화면 기본 너비(px)
    weakAttrMul: 1.6,            // [코드] 적 약점 속성 피해 배율
    shieldFrontMul: 0.35,        // [코드] 방패 정예 앞면 피격 시 피해 배율
    maxLevel: 16                 // [코드] 한 판 장수 성장 상한
  };
  BASE.rightWallPx = BASE.screenWidthPx - BASE.wallInsetPx;

  // 문서 상한 vs 코드 상한
  var CAPS = {
    doc: {
      variantSlots: 5,               // [확정 D41] 판 안 변형 칸 5칸 상한 (5칸이 차면 보유 변형 강화만 등장)
      simultaneousProjectiles: 60,   // [제안 03-weapons §9] 화면 동시 투사체 수 상한
      multiShotDamageFloorPct: 40,   // [제안 03-weapons §9] 다중 발사 발당 위력 감쇠 하한
      firstLevelUpGuarantee: '첫 승급 카드 3장 가운데 최소 1장은 기본 변형으로 보장 [확정 D41]'
    },
    code: {
      variantMaxSlots: 8,            // VARIANTS 8종 전부 보유 가능(hud 는 5칸 최소)
      maxVolleyBullets: 56,          // fireVolley 안 한 번의 발사에서 만드는 탄 상한
      bulletsArrayCap: 96,           // S.bullets 96개 초과 시 오래된 탄부터 삭제
      lineMulFormula: '1 ÷ √(발사 줄 수)',
      burstMulFormula: '1 ÷ (1 + 0.35 × (연사 횟수 − 1))',
      diagMul: 0.62,                 // 삼첨도 사선 탄 피해 배율
      fanPelletMul: 0.55,            // 태사자 부채꼴 7갈래 발당 피해 배율
      attackIntervalFormula: 'max(0.14, 0.46 × 0.82^의천검 중첩)',
      shockwaveRadiusFormula: '58 + 22 × 청룡언월도 중첩 (px)',
      shockwaveDamageFormula: '탄 피해 × (0.30 + 0.12 × 청룡언월도 중첩)',
      bounceSpeedRange: [430, 540],  // 튕긴 뒤 탄 속도 범위(px/초)
      wallBouncePerStack: 2          // 칠성보도 중첩 1당 좌우 왕복 반사 횟수(좌 1 + 우 1)
    }
  };

  /* ---------------------------------------------------------
     1. 장수별 기본 공격 형태 — game.js GENERALS[].base.kind [코드]
     --------------------------------------------------------- */
  var GENERAL_BASE = {
    '관우': { kind: 'homing',    kindName: '유도 참격',       weapon: '청룡언월도', attr: '뇌',   pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 8,  excludedIds: ['cheongryong'], excludedNames: ['청룡언월도'], note: '기본 공격이 이미 유도 참격이라 유도 변형은 풀에 없고, 기본 무기와 겹치는 청룡언월도[충격 파동]를 뺀다.' },
    '장비': { kind: 'bounce',    kindName: '도탄 창',         weapon: '장팔사모',   attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 2, radius: 8,  excludedIds: ['jangpal'],     excludedNames: ['장팔사모'],   note: '기본 공격이 이미 도탄 창(기본 튕김 2회)이라 장팔사모[도탄]를 뺀다.' },
    '손책': { kind: 'trail',     kindName: '확률 폭발',       weapon: '고정도',     attr: '화염', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 7,  excludedIds: [],              excludedNames: [],             note: '변형 8종에서 빼는 것은 없다.' },
    '태사자': { kind: 'fan',     kindName: '여러 발 발사',     weapon: '활',         attr: '바람', pellets: 7, pelletMul: 0.55, basePierce: 0, baseBounce: 0, radius: 6,  excludedIds: [],              excludedNames: [],             note: '변형 8종에서 빼는 것은 없다. 기본 7갈래 발사와 방천화극 연사는 합산 상한을 넘기지 못한다.' },
    '장료': { kind: 'laser',     kindName: '직선 돌파/연타', weapon: '장료지제',   attr: '냉기', pellets: 1, pelletMul: 1,    basePierce: 2, baseBounce: 0, radius: 9,  excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '직선 돌파 궤적과 벽 반사가 충돌해 칠성보도[벽 반사]를 뺀다. 기본 관통 2회가 있다.' },
    '서황': { kind: 'boomerang', kindName: '부채꼴 베기',     weapon: '대부',       attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 10, excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '근접 부채꼴 베기에는 벽 반사를 뺀다. 유도는 풀에 없다.' },
    /* [v77] 추가 12장수 — 2026-12-19 편입 */
    '조운': { kind: 'laser',     kindName: '관통 창',         weapon: '용담창',     attr: '냉기', pellets: 1, pelletMul: 1,    basePierce: 2, baseBounce: 0, radius: 9,  excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '직선 돌파 궤적과 벽 반사가 충돌해 칠성보도를 뺀다.' },
    '황충': { kind: 'fan',       kindName: '노 연사',         weapon: '천석궁',     attr: '바람', pellets: 7, pelletMul: 0.55, basePierce: 0, baseBounce: 0, radius: 6,  excludedIds: [],              excludedNames: [],             note: '제외 변형은 없다.' },
    '마초': { kind: 'bounce',    kindName: '도탄 장창',       weapon: '호담창',     attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 2, radius: 8,  excludedIds: ['jangpal'],     excludedNames: ['장팔사모'],   note: '기본 공격이 이미 도탄 장창이라 장팔사모를 뺀다.' },
    '위연': { kind: 'homing',    kindName: '추격 칼날',       weapon: '파군도',     attr: '뇌',   pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 8,  excludedIds: ['cheongryong'], excludedNames: ['청룡언월도'], note: '기본 공격이 이미 유도 칼날이라 청룡언월도를 뺀다.' },
    '주유': { kind: 'trail',     kindName: '화공 불길',       weapon: '화운선',     attr: '화염', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 7,  excludedIds: [],              excludedNames: [],             note: '제외 변형은 없다.' },
    '육손': { kind: 'trail',     kindName: '불길 연쇄',       weapon: '화공검',     attr: '화염', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 7,  excludedIds: [],              excludedNames: [],             note: '제외 변형은 없다.' },
    '여몽': { kind: 'boomerang', kindName: '회전 도',         weapon: '설랑도',     attr: '냉기', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 10, excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '회전 베기 궤적과 벽 반사가 충돌해 칠성보도를 뺀다.' },
    '감녕': { kind: 'homing',    kindName: '추격 곡도',       weapon: '금범도',     attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 8,  excludedIds: ['cheongryong'], excludedNames: ['청룡언월도'], note: '기본 공격이 이미 유도 곡도라 청룡언월도를 뺀다.' },
    '하후돈': { kind: 'boomerang', kindName: '회전 대도',     weapon: '노호도',     attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 0, radius: 10, excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '회전 베기 궤적과 벽 반사가 충돌해 칠성보도를 뺀다.' },
    '하후연': { kind: 'fan',     kindName: '원거리 연사',     weapon: '천리궁',     attr: '바람', pellets: 7, pelletMul: 0.55, basePierce: 0, baseBounce: 0, radius: 6,  excludedIds: [],              excludedNames: [],             note: '제외 변형은 없다.' },
    '장합': { kind: 'laser',     kindName: '직선 돌파',       weapon: '철기창',     attr: '냉기', pellets: 1, pelletMul: 1,    basePierce: 2, baseBounce: 0, radius: 9,  excludedIds: ['chilseong'],   excludedNames: ['칠성보도'],   note: '직선 돌파 궤적과 벽 반사가 충돌해 칠성보도를 뺀다.' },
    '조인': { kind: 'bounce',    kindName: '도탄 대도',       weapon: '철벽도',     attr: '물리', pellets: 1, pelletMul: 1,    basePierce: 0, baseBounce: 2, radius: 8,  excludedIds: ['jangpal'],     excludedNames: ['장팔사모'],   note: '기본 공격이 이미 도탄 대도라 장팔사모를 뺀다.' }
  };
  var GENERAL_ORDER = ['관우', '장비', '손책', '태사자', '장료', '서황', '조운', '황충', '마초', '위연', '주유', '육손', '여몽', '감녕', '하후돈', '하후연', '장합', '조인'];

  /* ---------------------------------------------------------
     2. 변형 8종 — D42·D51 확정 (문서 순서: 방천화극→…→청룡언월도)
        중첩 1~5중첩 표는 아래 계산식으로 만든다.
     --------------------------------------------------------- */
  // 방천화극 [다중 연사]: 연사 횟수 = 1 + 중첩, 발당 배율 1 ÷ (1 + 0.35 × (연사 − 1))
  function bangcheonStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      var bursts = 1 + s;
      var burstMul = 1 / (1 + 0.35 * (bursts - 1));
      out.push({
        stack: s, bursts: bursts,
        burstDamageMul: round3(burstMul),
        volleyDamageMul: round3(bursts * burstMul),
        interShotSec: BASE.intervalPerBurstSec,
        volleySpanSec: round3((bursts - 1) * BASE.intervalPerBurstSec),
        bulletsPerAttack: bursts,
        fanBulletsPerAttack: bursts * 7,
        dpsMul: round3(bursts * burstMul),
        status: s <= 4 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 자웅일대검 [전방 쌍발]: 발사 줄 수 = 1 + 중첩, 줄당 배율 1 ÷ √줄 수
  function jaungStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      var lines = 1 + s;
      var lineMul = 1 / Math.sqrt(lines);
      out.push({
        stack: s, lines: lines,
        lineDamageMul: round3(lineMul),
        totalLineDamageMul: round3(lines * lineMul),
        spacingPx: BASE.lineSpacingPx,
        bulletsPerAttack: lines,
        fanBulletsPerAttack: lines * 7,
        dpsMul: round3(lines * lineMul),
        floorOk: lineMul >= 0.4,
        status: s <= 3 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 삼첨도 [사선 발사]: 쌓인 각도마다 좌우 1발씩(발당 0.62). 줄 수와 무관하게 더해진다.
  var SAMCHEOM_ANGLES = {
    1: [-30, 30],
    2: [-60, -30, 30, 60],
    3: [-60, -30, -15, 15, 30, 60],
    4: [-60, -45, -30, -15, 15, 30, 45, 60],
    5: [-75, -60, -45, -30, -15, 15, 30, 45, 60, 75]
  };
  var SAMCHEOM_ADDED_PAIRS = { 1: [-30, 30], 2: [-60, 60], 3: [-15, 15], 4: [-45, 45], 5: [-75, 75] };
  function samcheomStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      var n = s * 2;
      out.push({
        stack: s,
        anglesDeg: SAMCHEOM_ANGLES[s].slice(),
        addedAnglesDeg: SAMCHEOM_ADDED_PAIRS[s].slice(),
        bulletsAdded: n,
        damageMulPerBullet: CAPS.code.diagMul,
        addedDamageMul: round2(n * CAPS.code.diagMul),
        independentOfLines: true,
        status: s <= 2 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 청강검 [관통]: 관통 수 = 중첩. 관통할 때마다 탄 반지름 −0.4(최소 5)[코드]
  function cheonggangStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      out.push({
        stack: s,
        pierceCount: s,
        maxTargetsPerBullet: s + 1,
        maxTargetsPerBulletLaser: s + 3,       // 장료 기본 관통 2회 합산
        damagePctPerTarget: 100,
        radiusShrinkPerPierce: 0.4,
        minRadiusPx: 5,
        radiusAfterAllPierces: Math.max(5, round2(6 - 0.4 * s)),
        laserRadiusAfterAllPierces: Math.max(5, round2(9 - 0.4 * s)),
        status: s <= 3 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 칠성보도 [벽 반사]: 좌우 경계 반사 총 2×중첩(좌우 각 중첩만큼). 위아래 반사 없음.
  function chilseongStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      out.push({
        stack: s,
        wallBounceTotal: s * 2,
        wallBouncePerSide: s,
        leftBoundaryPx: BASE.wallInsetPx,
        rightBoundaryPx: BASE.rightWallPx,
        verticalReflect: false,
        launchTiltDeg: 34.4,  // [코드] 반사가 보이도록 좌우 교차 ±0.6 라디안(약 ±34.4°)로 발사
        status: s <= 2 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 의천검 [신속 연타]: 공격 간격 = max(0.14, 0.46 × 0.82^중첩)
  function uicheonStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      var raw = BASE.attackIntervalSec * Math.pow(0.82, s);
      var interval = Math.max(0.14, raw);
      var intervalMul = interval / BASE.attackIntervalSec;
      out.push({
        stack: s,
        intervalMul: round3(intervalMul),
        intervalSec: Math.round(interval * 10000) / 10000,
        attacksPerSec: round2(1 / interval),
        speedUpPct: round1((1 / intervalMul - 1) * 100),
        dpsMul: round3(1 / intervalMul),
        floorApplied: raw < 0.14,
        laserVisualFrom: s >= 2,
        status: s <= 4 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 장팔사모 [도탄]: 튕김 횟수 = 중첩 (가장 가까운 아직 맞히지 않은 적)
  function jangpalStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      out.push({
        stack: s,
        bounceCount: s,
        maxTargetsPerBullet: s + 1,
        bounceSpeedMinPx: CAPS.code.bounceSpeedRange[0],
        bounceSpeedMaxPx: CAPS.code.bounceSpeedRange[1],
        bossExtraHitMul: 0.5,
        bossExtraHitsPerBullet: 1,
        status: s <= 3 ? '코드 반영' : '제안'
      });
    }
    return out;
  }
  // 청룡언월도 [충격 파동]: 반지름 58 + 22×중첩, 피해 = 탄 피해 × (0.30 + 0.12×중첩)
  function cheongryongStacks() {
    var out = [];
    for (var s = 1; s <= 5; s++) {
      var mul = 0.30 + 0.12 * s;
      out.push({
        stack: s,
        radiusPx: 58 + 22 * s,
        damageMul: round2(mul),
        primaryTargetTotalMul: round2(1 + mul),
        waveLifeSec: 0.34,
        maxWavesAtOnce: 18,
        dupThrottleSec: 0.12,
        dupThrottlePx: 28,
        status: s <= 3 ? '코드 반영' : '제안'
      });
    }
    return out;
  }

  var VARIANTS = [
    {
      id: 'bangcheon', order: 1, name: '방천화극', tag: '다중 연사',
      screenText: '방천화극 [다중 연사] — 한 번 공격할 때 연속 발사 횟수 +1',
      effect: '한 번 공격할 때 연속 발사 횟수 +1. 중첩하면 연속 발사가 한 번씩 더 늘어난다.',
      docText: '한 번 공격 시 연속 발사 횟수 +1 (멀티샷)',
      attr: '물리', icon: 'assets/weapons/bangcheon.webp',
      codeMaxStack: 4, testedStackRange: [1, 5], excludedFor: [], exclusionReason: null,
      unitNote: '연사 1회마다 0.075초 뒤에 다음 발사가 나간다. 발당 피해는 연사 수가 늘수록 1 ÷ (1 + 0.35 × (연사 − 1))로 줄어든다.',
      stacks: bangcheonStacks()
    },
    {
      id: 'jaung', order: 2, name: '자웅일대검', tag: '전방 쌍발',
      screenText: '자웅일대검 [전방 쌍발] — 주무기 전방 발사 줄 수 +1 (2줄→3줄→4줄)',
      effect: '주무기 전방 발사 줄 수 +1. 중첩하면 2줄에서 3줄, 4줄로 늘어난다.',
      docText: '주무기 전방 발사 줄 수 +1 (2줄→3줄→4줄)',
      attr: '바람', icon: 'assets/weapons/jaung.webp',
      codeMaxStack: 3, testedStackRange: [1, 5], excludedFor: [], exclusionReason: null,
      unitNote: '줄 간격은 24px이며 줄 수가 늘면 줄당 피해가 1 ÷ √줄 수로 줄어든다. 5중첩에서도 줄당 배율 40.8%로 감쇠 하한 40%를 지킨다.',
      stacks: jaungStacks()
    },
    {
      id: 'samcheom', order: 3, name: '삼첨도', tag: '사선 발사',
      screenText: '삼첨도 [사선 발사] — 주무기 좌우 대각선(+30°/-30°) 발사 추가',
      effect: '주무기 좌우 대각선(+30°/-30°)으로 한 발씩 더 쏜다. 중첩하면 큰 각도와 중간 각도의 사선이 더해진다.',
      docText: '주무기 좌우 대각선(+30°/-30°) 발사 추가',
      attr: '바람', icon: 'assets/weapons/samcheom.webp',
      codeMaxStack: 2, testedStackRange: [1, 5], excludedFor: [], exclusionReason: null,
      unitNote: '사선 탄은 자웅일대검 줄 수와 곱해지지 않고 한 번씩만 더해지며, 발당 피해는 기본의 62%다. 2중첩(±60°)까지 코드 반영, 3~5중첩 각도는 제안이다.',
      stacks: samcheomStacks()
    },
    {
      id: 'cheonggang', order: 4, name: '청강검', tag: '관통',
      screenText: '청강검 [관통] — 내 주무기가 적을 뚫고 뒤 적까지 관통',
      effect: '내 주무기가 적 하나를 뚫고 뒤에 있는 적까지 관통한다. 중첩하면 관통하는 적 수가 늘어난다.',
      docText: '내 주무기가 적을 뚫고 뒤 적까지 관통 (중첩 시 관통 수↑)',
      attr: '냉기', icon: 'assets/weapons/cheonggang.webp',
      codeMaxStack: 3, testedStackRange: [1, 5], excludedFor: [], exclusionReason: null,
      unitNote: '관통한 적에게도 피해가 줄지 않는다. 관통할 때마다 탄 반지름이 0.4px 줄어든다(최소 5px).',
      stacks: cheonggangStacks()
    },
    {
      id: 'chilseong', order: 5, name: '칠성보도', tag: '벽 반사',
      screenText: '칠성보도 [벽 반사] — 내 주무기가 좌우 화면 경계에서 반사',
      effect: '내 주무기가 좌우 화면 경계에서 튕겨 반사된다. 중첩하면 반사 횟수가 늘어난다.',
      docText: '주무기가 좌우 화면 경계에서 반사 (중첩 시 반사 횟수↑)',
      attr: '냉기', icon: 'assets/weapons/chilseong.webp',
      codeMaxStack: 2, testedStackRange: [1, 5],
      excludedFor: ['장료', '서황', '조운', '여몽', '하후돈', '장합'], exclusionReason: '장료·조운·장합은 직선 돌파 궤적과 충돌하고, 서황·여몽·하후돈은 회전 베기·근접 궤적이라 날아가는 탄 변형이 맞지 않는다.',
      unitNote: '위아래 경계에서는 반사하지 않고 화면 밖으로 사라진다. 반사가 남아 있으면 위쪽 화면 밖(높이의 절반)까지 날아가 되돌아온다.',
      stacks: chilseongStacks()
    },
    {
      id: 'uicheon', order: 6, name: '의천검', tag: '신속 연타',
      screenText: '의천검 [신속 연타] — 공격 속도 대폭 상승',
      effect: '공격 속도가 크게 빨라진다. 중첩하면 빛줄기처럼 연속으로 사출한다.',
      docText: '공격 속도 대폭 상승 (중첩 시 레이저처럼 연속 사출)',
      attr: '화염', icon: 'assets/weapons/uicheon.webp',
      codeMaxStack: 4, testedStackRange: [1, 5], excludedFor: [], exclusionReason: null,
      unitNote: '중첩마다 공격 간격이 0.82배가 되고 최하 0.14초를 지킨다. 2중첩부터 발사구 화염 잔불 연출이 추가된다.',
      stacks: uicheonStacks()
    },
    {
      id: 'jangpal', order: 7, name: '장팔사모', tag: '도탄',
      screenText: '장팔사모 [도탄] — 내 주무기가 적에게 맞으면 옆 적으로 튕김',
      effect: '내 주무기가 적에게 맞으면 옆의 다른 적으로 튕긴다. 중첩하면 튕기는 횟수가 늘어난다.',
      docText: '내 주무기가 적 명중 시 옆 적으로 튕김 (장비 제외, 중첩 시 튕김 횟수↑)',
      attr: '물리', icon: 'assets/weapons/jangpal.webp',
      codeMaxStack: 3, testedStackRange: [1, 5],
      excludedFor: ['장비', '마초', '조인'], exclusionReason: '장비·마초·조인의 기본 공격이 이미 도탄 계열(기본 튕김 2회)이라 겹친다.',
      unitNote: '튈 대상은 아직 맞히지 않은 가장 가까운 적이다. 튕긴 뒤 속도는 430~540px/초로 맞춰진다.',
      stacks: jangpalStacks()
    },
    {
      id: 'cheongryong', order: 8, name: '청룡언월도', tag: '충격 파동',
      screenText: '청룡언월도 [충격 파동] — 적에게 맞히면 주변 범위 폭발 파동 추가',
      effect: '적에게 맞히면 그 자리 주변에 범위 폭발 파동이 터진다. 중첩하면 파동의 범위와 위력이 커진다.',
      docText: '적 명중 시 주변 범위 폭발 파동 추가 (관우 제외)',
      attr: '뇌', icon: 'assets/weapons/cheongryong.webp',
      codeMaxStack: 3, testedStackRange: [1, 5],
      excludedFor: ['관우', '위연', '감녕'], exclusionReason: '관우의 기본 무기(청룡언월도)와 겹치고, 위연·감녕은 기본 공격이 이미 유도 계열이라 겹친다.',
      unitNote: '파동은 원래 맞힌 적을 포함해 반지름 안의 모든 적에게 들어간다. 같은 자리 연타는 0.12초 안에 28px 안이면 표시만 한 번 생략하고 피해는 매번 들어간다.',
      stacks: cheongryongStacks()
    }
  ];
  var VARIANT_MAP = {};
  VARIANTS.forEach(function (v) { VARIANT_MAP[v.id] = v; });

  /* ---------------------------------------------------------
     3. 발사 계산 — 코드 공식을 그대로 옮긴 도우미
     --------------------------------------------------------- */
  function attackIntervalAt(stacks) {
    var ui = (stacks && stacks.uicheon) || 0;
    return Math.max(0.14, BASE.attackIntervalSec * Math.pow(0.82, ui));
  }

  // 장수 1명 + 변형 중첩표를 넣으면 한 번 발사·초당 화력 요약을 돌려준다.
  function simulate(generalName, stacks) {
    var g = GENERAL_BASE[generalName];
    if (!g) return null;
    stacks = stacks || {};
    var totalStacks = 0;
    for (var i = 0; i < VARIANTS.length; i++) totalStacks += stacks[VARIANTS[i].id] || 0;

    var lines = 1 + (stacks.jaung || 0);
    var bursts = 1 + (stacks.bangcheon || 0);
    var sam = stacks.samcheom || 0;
    var samBullets = sam * 2;
    var pierced = g.basePierce + (stacks.cheonggang || 0);
    var bounce = g.baseBounce + (stacks.jangpal || 0);
    var wallBounce = (stacks.chilseong || 0) * 2;
    var shock = stacks.cheongryong || 0;
    var ui = stacks.uicheon || 0;

    var lineMul = 1 / Math.sqrt(lines);
    var burstMul = 1 / (1 + 0.35 * (bursts - 1));
    var interval = attackIntervalAt(stacks);
    var intervalMul = interval / BASE.attackIntervalSec;
    var atk = BASE.attack + BASE.stackAttackBonus * totalStacks;
    var baseLineDmg = atk * burstMul * lineMul * g.pelletMul;
    var diagDmg = atk * burstMul * CAPS.code.diagMul * g.pelletMul;

    var bulletsRaw = lines * bursts * g.pellets + samBullets;
    var bullets = Math.min(bulletsRaw, CAPS.code.maxVolleyBullets);

    // 기본형(같은 장수 0중첩) 대비 한 발사 화력 배율과 초당 화력 배율
    var baseVolleyRaw = g.pellets * g.pelletMul;                        // 0중첩 한 줄 한 번
    var volleyMul = (lines * lineMul * bursts * burstMul * g.pellets * g.pelletMul + samBullets * CAPS.code.diagMul) / baseVolleyRaw;
    var dpsMul = volleyMul / intervalMul;
    var atkBonusMul = atk / BASE.attack;

    return {
      general: generalName,
      stacks: stacks,
      totalStacks: totalStacks,
      atk: atk,
      atkBonusMul: round3(atkBonusMul),
      lines: lines,
      bursts: bursts,
      pelletsPerLine: g.pellets,
      samcheomBullets: samBullets,
      bulletsPerVolleyRaw: bulletsRaw,
      bulletsPerVolley: bullets,
      volleyCapped: bulletsRaw > CAPS.code.maxVolleyBullets,
      attackIntervalSec: Math.round(interval * 10000) / 10000,
      attackIntervalMul: round3(intervalMul),
      lineDamageMul: round3(lineMul),
      burstDamageMul: round3(burstMul),
      perBulletDmg: Math.round(baseLineDmg),
      diagBulletDmg: Math.round(diagDmg),
      pierceCount: pierced,
      bounceCount: bounce,
      wallBounceTotal: wallBounce,
      shockRadiusPx: shock ? 58 + 22 * shock : 0,
      shockDamageMul: shock ? round2(0.30 + 0.12 * shock) : 0,
      volleyMulVsBase: round3(volleyMul),
      dpsMulVsBase: round3(dpsMul),
      dpsMulWithStackBonus: round3(dpsMul * atkBonusMul)
    };
  }

  function allowedFor(generalName) {
    var g = GENERAL_BASE[generalName];
    if (!g) return null;
    var ids = [], names = [];
    for (var i = 0; i < VARIANTS.length; i++) {
      var v = VARIANTS[i];
      if (v.excludedFor.indexOf(generalName) < 0) { ids.push(v.id); names.push(v.name); }
    }
    return {
      general: generalName,
      excludedIds: g.excludedIds.slice(),
      excludedNames: g.excludedNames.slice(),
      allowedIds: ids,
      allowedNames: names,
      allowedCount: ids.length,
      note: g.note
    };
  }

  /* ---------------------------------------------------------
     4. 1:1 우두머리전 보정 (D41 · 03-weapons §9)
     --------------------------------------------------------- */
  var BOSS_ADJUST = {
    rule: '1:1 우두머리전에서는 탄이 빗나가 한쪽이 죽은 카드가 되지 않도록 최소 보정을 둔다 [확정 D41]. 수치는 시험판 확인 필요.',
    bounce: {
      docRule: '도탄은 튈 대상이 없을 때 우두머리에게 최소 1회 추가 타격',
      codeStatus: '반영됨',
      codeRule: '우두머리에게 맞혔는데 다른 대상이 없으면 같은 탄이 우두머리에게 탄 피해의 50%를 한 번 더 준다 (탄 하나당 1회).',
      values: { extraHitDamageMul: 0.5, extraHitsPerBullet: 1 },
      verify: '50% 수치는 코드 임의값 — 시험판 확인 필요'
    },
    spread: {
      docRule: '확산은 부채꼴 가운데 최소 1발이 우두머리를 향하도록 보정',
      codeStatus: '미반영',
      codeRule: '삼첨도 사선 탄(±30° 등)과 태사자 부채꼴(7갈래 ±0.17 라디안)은 모두 조준각을 가운데로 좌우 대칭으로 벌어진다. 우두머리가 멀면 가운데 탄만 맞고 사선 탄은 비껴갈 수 있다.',
      proposal: '우두머리전에서 삼첨도 사선 탄 가운데 한 발을 우두머리 방향으로 꺾어 보내거나(예: 좌우 사선 중 한 발을 0°로), 우두머리 판정 반지름을 사선 탄에만 조금 키우는 보정이 필요하다. [제안, 시험판 확인 필요]',
      verify: '미구현 — 확인 필요'
    },
    pierce: {
      docRule: '문서에 별도 보정 없음',
      codeStatus: '보정 없음',
      codeRule: '관통은 우두머리 뒤에 다른 적이 있을 때만 추가 타격이 생긴다. 우두머리 하나만 있으면 1회 타격이다.',
      verify: '시험판 확인 필요'
    },
    wallBounce: {
      docRule: '벽 반사는 좌우 경계만 반사하고 위아래 경계는 없다',
      codeStatus: '반영됨',
      codeRule: '좌우 x=10·420 경계에서 반사한다. 우두머리는 화면 위쪽 고정 구역(y 140~240)에 있어 반사 탄이 위쪽으로 날아가 되돌아올 수 있다.',
      verify: '시험판 확인 필요'
    },
    shockwave: {
      docRule: '문서에 별도 보정 없음',
      codeStatus: '보정 없음',
      codeRule: '우두머리에게 맞히면 충격 파동이 우두머리 반지름 안에 들어가 파동 피해가 그대로 한 번 더 들어간다(한 발에 탄 피해 + 파동 피해).',
      verify: '우두머리 상대로 과대하지 않은지 시험판 확인 필요'
    },
    speed: {
      docRule: '의천검으로 공격 속도가 빨라져도 우두머리전에서 탄 수 상한을 지킨다',
      codeStatus: '반영됨',
      codeRule: '한 번 발사에서 만드는 탄은 56개까지, 화면 전체 탄은 96개까지로 묶는다. 공격 간격 최하 0.14초.',
      verify: '문서 제안 동시 탄 60개와 코드 56/96개가 서로 다름 — 확인 필요'
    }
  };

  /* ---------------------------------------------------------
     5. 유물/속성 보류 목록 (추후 확장 메타) · 구버전 코드 보조 5종
     --------------------------------------------------------- */
  var RESERVED = [
    {
      id: 'taepyeong', name: '태평요술서', kind: '보류 유물', element: '번개',
      screenText: '태평요술서 — 번개 속성 부여 (보류)',
      note: '지금 변형 카드 풀에 넣지 않는다. 장각 격파 해금은 유지하고 속성 시스템을 도입할 때 재검토한다.',
      basis: 'D12·D26·D42·03-weapons §10'
    },
    {
      id: 'hwagong', name: '화공서', kind: '보류 유물', element: '불',
      screenText: '화공서 — 불 속성 부여 (보류)',
      note: '지금 변형 카드 풀에 넣지 않는다. 속성 부여용으로 보류.',
      basis: 'D12·D42·03-weapons §10'
    },
    {
      id: 'baeku', name: '백우선', kind: '보류 유물', element: null,
      screenText: '백우선 — 속성 부여 (보류)',
      note: '지금 변형 카드 풀에 넣지 않는다. 속성은 문서에 적혀 있지 않아 확인이 필요하다.',
      basis: 'D42·03-weapons §10',
      elementStatus: '문서 미기재 — 확인 필요'
    },
    {
      id: 'yudo', name: '유도', kind: '제외 변형', element: null,
      screenText: '유도 — 변형 풀에서 제외 (관우 고유 공격 전용)',
      note: 'D42로 변형 풀에서 뺐다. 관우의 고유 공격인 유도 참격으로만 남는다.',
      basis: 'D39·D42·03-weapons §3·§10'
    }
  ];
  // [코드에만 남은 구버전 보조 5종] — D51 변형 8종과 별개. 문서 어디에도 없음.
  var LEGACY_CODE_SUPPORTS = [
    { id: 'saddle', name: '명마 안장', owner: '일반', screenDesc: '이동 속도가 빨라진다', codeEffect: '이동 속도 +32, 단계마다 +18' },
    { id: 'herb', name: '화타의 약초', owner: '화타의 것', screenDesc: '최대 체력 증가와 회복', codeEffect: '최대 체력 +260, 단계마다 +160' },
    { id: 'book', name: '손자병법', owner: '손무의 것', screenDesc: '경험치 획득 증가', codeEffect: '경험치 획득 ×1.25' },
    { id: 'paljin', name: '팔진도', owner: '진법', screenDesc: '피격을 15% 확률로 흘린다', codeEffect: '문구만 있고 실제 동작 없음(확인 필요)' },
    { id: 'gourd', name: '표주박', owner: '술법사의 것', screenDesc: '경험치 자석 범위 증가', codeEffect: '경험치 흡수 범위 185 → 260px' }
  ];

  /* ---------------------------------------------------------
     6. 부장(보조 장수) 마스터 데이터
        - 문서: 02-generals.md, D31·D38, 05-progression, 08-monetization, 10-mvp
        - 코드: game.js GENERALS[].passiveEff 문구 · 도감 부장 탭 잠금 화면
     --------------------------------------------------------- */
  var ADJUTANT_RULES = {
    atLaunch: '출시 포함 [확정 D31]',
    soloStartCount: 0,                       // [확정 D38] 솔로 편성은 처음 0명
    soloMaxPending: true,                    // 최종 편성 상한은 사장님 결정 필요 (02-generals)
    coOpFormation: { leader: 2, adjutant: 4 }, // [확정 D31·D38] 협동 주장 2 + 부장 4
    unlockVia: '장수도감 해금 [확정 D31·D38]',
    codexHidden: '미해금 부장은 검은 실루엣으로 가렸다가 해금 시 공개 [확정 D38]',
    growth: {
      currency: '금화',
      unitCostPctOfGeneral: 60,              // 08-monetization [제안] 부장 육성 단가는 장수의 60%
      maxStage: 10,                          // 08-monetization [제안] 부장당 Lv10 → 화면 문구는 '10단계'
      tableNote: '08-monetization 에 부장 단가표(장수 단가의 60%)가 있다. 05-progression §6 의 고유 공격 500금화 시작 표와 08 의 100~1,500금화 표가 서로 달라 어느 쪽을 기준으로 할지 확인이 필요하다.'
    },
    synergyStatus: '인연 보너스는 출시 후 [02-generals]',
    rosterConfirmed: ['관평', '장포', '전위'],
    rosterConfirmedNote: '사장님 확정(2026-12-19). 02-generals [제안] 표의 조운·황충·전위에서 조운·황충을 빼고 관평·장포로 교체했다. 조운·황충은 추후 확정 메인 장수 12명으로 옮겼다(generals_data.js futureGenerals).',
    assetBase: 'assets/adjutants/',
    assetDirs: { '관평': 'assets/adjutants/guanping/', '장포': 'assets/adjutants/zhangbao_jr/', '전위': 'assets/adjutants/dianwei/' },
    soloSlotProposal: { 
      basis: '제안 — D38 은 "해금으로 늘린다"만 확정, 상한은 사장님 결정 필요',
      rows: [
        { state: '출진 처음', slots: 0, unlock: '없음' },
        { state: '1-1 첫 승리', slots: 1, unlock: '관평 합류 [제안]' },
        { state: '1-2 승리', slots: 2, unlock: '부장 칸 하나 더 열림 [제안]' },
        { state: '1-3 승리', slots: 3, unlock: '부장 칸 하나 더 열림 [제안]' },
        { state: '2-1 동탁전 승리', slots: 4, unlock: '부장 칸 하나 더 열림 [제안]' }
      ],
      options: [
        { cap: 2, label: '최대 2칸', note: '주장에 집중하고 부장은 거들기만 한다. 화면이 단순하다.' },
        { cap: 3, label: '최대 3칸', note: '1부 초기 부장 3명이 모두 합류하는 시점과 맞는다. 추천.' },
        { cap: 4, label: '최대 4칸', note: '협동 편성의 부장 4칸과 같은 수로 맞춘다.' }
      ],
      recommendedCap: 3
    }
  };

  // 초기 부장 후보 3명 — 사장님 확정(2026-12-19): 관평 · 장포 · 전위.
  //   이전 02-generals.md [제안] 표의 조운 · 황충은 추후 확정 메인 장수 12명으로 옮겨 부장에서 뺐다(generals_data.js futureGenerals).
  //   에셋 경로는 이미 제작된 assets/adjutants/{guanping,zhangbao_jr,dianwei}/ 4포즈(idle·walk1·walk2·attack)와 맞췄다.
  //   공격·동행 시너지 수치는 문서에 없어 관평·장포는 비워 두고(스펙 확인 필요), 전위는 옛 [제안] 값을 유지한다.
  var ADJUTANTS = [
    {
      id: 'guanping', name: '관평', courtesy: '', courtesyNote: '자(字)는 기록에 남아 있지 않다.',
      team: '촉', relatedTo: '관우', role: '관우의 아들 · 근접 베기 보조 [제안]',
      weapon: '미정', weaponNote: '무기는 아직 정하지 않았다(스펙 확인 필요).',
      assetDir: 'assets/adjutants/guanping/',
      sprites: {
        idle: 'assets/adjutants/guanping/idle.webp', walk1: 'assets/adjutants/guanping/walk1.webp',
        walk2: 'assets/adjutants/guanping/walk2.webp', attack: 'assets/adjutants/guanping/attack.webp'
      },
      unlock: {
        type: '업적 해금',
        screenText: '업적 달성 [조건 확인 필요]',
        docText: '업적 해금 — game.js 문구 "부장 관평(업적 해금)"',
        basis: 'game.js GENERALS[].passiveEff 문구'
      },
      status: '확정 명단 — 역할·공격·시너지 스펙 미정',
      attack: null,
      synergy: null,
      historyNote: '관우의 아들. 정사에서는 219년 임저에서 아버지 관우와 함께 오군에 사로잡혀 죽은 것으로 전한다. 연의에서는 관우를 따라 각지를 누빈다.'
    },
    {
      id: 'zhangbao_jr', name: '장포', courtesy: '', courtesyNote: '자(字)는 기록에 남아 있지 않다.',
      team: '촉', relatedTo: '장비', role: '장비의 아들 · 밀치기 보조 [제안]',
      weapon: '미정', weaponNote: '무기는 아직 정하지 않았다(스펙 확인 필요).',
      assetDir: 'assets/adjutants/zhangbao_jr/',
      sprites: {
        idle: 'assets/adjutants/zhangbao_jr/idle.webp', walk1: 'assets/adjutants/zhangbao_jr/walk1.webp',
        walk2: 'assets/adjutants/zhangbao_jr/walk2.webp', attack: 'assets/adjutants/zhangbao_jr/attack.webp'
      },
      unlock: {
        type: '업적 해금',
        screenText: '업적 달성 [조건 확인 필요]',
        docText: '업적 해금 — game.js 문구 "부장 장포(업적 해금)"',
        basis: 'game.js GENERALS[].passiveEff 문구'
      },
      status: '확정 명단 — 역할·공격·시너지 스펙 미정',
      attack: null,
      synergy: null,
      historyNote: '장비의 아들. 정사에는 아버지의 뒤를 이어 촉의 장수가 되었다는 기록이 있고, 연의에서는 이릉대전에서 활약하다 일찍 죽는다.'
    },
    {
      id: 'dianwei', name: '전위', courtesy: '', courtesyNote: '자(字)는 기록에 남아 있지 않다. 이전 판의 "문원"은 장료의 자라 오기였다.',
      team: '위', relatedTo: '조조', role: '쌍철극 부메랑, 광역',
      weapon: '쌍철극',
      weaponNote: '전위의 쌍철극은 부장 고유 공격으로 유지한다 [확정 D26].',
      assetDir: 'assets/adjutants/dianwei/',
      sprites: {
        idle: 'assets/adjutants/dianwei/idle.webp', walk1: 'assets/adjutants/dianwei/walk1.webp',
        walk2: 'assets/adjutants/dianwei/walk2.webp', attack: 'assets/adjutants/dianwei/attack.webp'
      },
      unlock: {
        type: '진행 보상',
        screenText: '장비로 체력 20% 이하로 승리',
        docText: '장비로 체력 20% 이하 클리어',
        basis: '02-generals [제안]'
      },
      status: '확정 명단 — 공격·시너지 [제안]',
      attack: {
        name: '쌍철극 부메랑', kind: '왕복 관통 광역',
        screenDesc: '쌍철극 두 자루를 부채꼴로 던져 나갔다가 되돌아오며 적을 쓸어낸다.',
        targetRule: '전방 부채꼴(±35°)의 적, 한 번 갈 때 최대 3명 꿰뚫고 돌아올 때 한 번 더 맞힌다',
        intervalSec: 1.8, damagePct: 70, damageFlat: 154,
        pierceCount: 2, maxTargetsPerHit: 3, passes: 2, blades: 2,
        rangePx: 240, projectileSpeed: 420
      },
      synergy: {
        name: '맹장의 북',
        screenDesc: '주장의 체력이 30% 이하가 되면 전위의 공격 주기가 25% 짧아지고 주장이 받는 피해가 10% 줄어든다.',
        trigger: '주장 체력 30% 이하일 때',
        values: { hpThresholdPct: 30, intervalCutPct: 25, damageTakenCutPct: 10 },
        basis: '제안'
      },
      dpsNote: '한 대상이 왕복 두 번을 맞으면 초당 피해는 기본 공격의 약 34% (154 × 2 ÷ 1.8초). 적이 모이면 훨씬 커진다.',
      historyNote: '연의에서 장비와 함께 장판교를 막은 맹장. 쌍철극은 연의 무기다. 조조를 섬긴 위나라 장수다.'
    }
  ];

  // [코드 문구에만 이름이 나오는 부장] — game.js GENERALS[].passiveEff. 스펙·역할·공격 데이터는 문서에 없다.
  //   관평·장포는 2026-12-19 사장님 확정으로 초기 부장 후보(ADJUTANTS)로 옮겨 이 목록에서 뺐다.
  var CODE_HINTED = [
    { name: '주유', relatedTo: '손책', codeText: '화염 피해 +20% · 부장 주유(업적 해금)', status: '이름만 있음 — 스펙·역할 확인 필요', note: '손책의 벗. 오의 도독. 추후 확정 메인 장수 12명(오)에도 이름이 있다(generals_data.js futureGenerals).' },
    { name: '부장 슬롯', relatedTo: '태사자·서황', codeText: '부장 슬롯(업적 해금)', status: '이름 없는 슬롯 문구', note: '이름이 정해지지 않고 슬롯 표시만 있다.' },
    { name: '부장 이전', relatedTo: '장료', codeText: '부장 이전(업적 해금)', status: '원문 그대로 — 뜻 확인 필요', note: '장료의 문구 "부장 이전"은 다른 장수 문구(부장 슬롯)와 달리 이름처럼 읽힌다. 오기인지 인물 이름인지 확인 필요.' }
  ];

  // 추후 합류 후보 — 02-generals.md "출시 후" 목록(옛 부장 후보). 이름과 계획 부만 있고 역할·스펙은 없다.
  //   사장님 확정 메인 장수 12명과 보류 3명은 generals_data.js futureGenerals·pendingGenerals 를 본다(2026-12-19).
  var FUTURE_POOL = [
    { name: '하후돈', plannedPart: '2부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '허저', plannedPart: '2부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '감녕', plannedPart: '2부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '마초', plannedPart: '3부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '황개', plannedPart: '3부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '장합', plannedPart: '3부', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '제갈량', plannedPart: '장기', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '방통', plannedPart: '장기', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' },
    { name: '사마의', plannedPart: '장기', role: null, status: '문서에 이름만 있음 — 역할·스펙 확인 필요' }
  ];

  var SYNERGY_RULES = {
    what: '동행 시너지 = 부장을 편성했을 때 저절로 켜지는 부장 고유 효과 + 주장과 같은 편일 때의 조합 효과.',
    rules: [
      '부장은 따로 조작하지 않고 자동으로만 공격한다.',
      '솔로 편성은 0칸에서 시작해 해금으로 늘어난다. 칸 하나에 부장 한 명.',
      '협동 편성은 주장 2 + 부장 4칸이다.',
      '동행 시너지는 부장을 편성한 동안 계속 켜진다.',
      '인연(역사적 접점) 효과는 출시 후에 다룬다.'
    ],
    bondReserved: '인연(역사적 접점) 효과는 출시 후 [02-generals]. 이 모듈에는 인연 수치를 넣지 않았다.'
  };

  /* ---------------------------------------------------------
     7. 문서와 코드가 다른 부분 (확인 필요)
     --------------------------------------------------------- */
  var DOC_VS_CODE = [
    '변형 최대 중첩: 문서 D51 은 1~5중첩표를 요구하지만 game.js VARIANTS.max 는 자웅일대검 3, 방천화극 4, 삼첨도 2, 장팔사모 3, 청강검 3, 칠성보도 2, 의천검 4, 청룡언월도 3이다. 이 모듈은 1~5중첩을 모두 싣고 코드 반영분(1~codeMaxStack)과 제안분(그 위)을 status 로 구분했다.',
    '판 안 변형 칸: 문서 D41 은 5칸 상한인데 game.js VARIANT_MAX_SLOTS = 8(8종 모두 보유 가능, 화면 표시만 보유 수만큼 확장)이다.',
    '동시 탄 수 상한: 문서 03-weapons §9 [제안]은 60개인데 game.js 는 한 번 발사 56개(maxVolleyBullets), 화면 전체 96개(S.bullets)로 묶는다.',
    '다중 발사 감쇠 하한: 문서 [제안]은 발당 40%인데 game.js 는 줄 감쇠 1÷√줄(5중첩 40.8%로 통과), 연사 감쇠 1÷(1+0.35×(연사−1))(5중첩 36.4%로 40% 아래), 사선 62% 고정이다. 연사 감쇠는 다중 발사 감쇠와 다른 항목이라 그대로 두었고, 5중첩 연사만 40% 아래로 내려간다.',
    '첫 승급 보장: 문서 D41 은 "첫 승급 카드 3장 가운데 최소 1장은 그 장수의 기본 변형"이라 하지만 game.js pickCards 는 레벨 2에서 "새 변형 카드 아무거나 1장"을 보장한다(기본 변형 지정 없음).',
    '1:1 우두머리전 확산 보정: 문서 D41 은 "확산은 부채꼴 가운데 최소 1발이 우두머리를 향하도록 보정"이라 하지만 game.js 에는 삼첨도·태사자 부채꼴을 우두머리 쪽으로 꺾는 보정이 없다. 도탄 보정(탄 피해 50% 추가 1회)만 구현돼 있다.',
    '삼첨도 2중첩: 문서 D51 은 ±30° 사선 추가만 적었는데 game.js 는 2중첩에 ±60° 발사를 더한다. 이 모듈의 2중첩 행이 코드 기준이고, 3~5중첩 각도(±15°·±45°·±75°)는 이 모듈 제안이다.',
    '의천검: 문서는 "공격 속도 대폭 상승"만 있고 수치가 없다. game.js 는 0.82^중첩, 최하 0.14초(6중첩에서 하한 도달)다.',
    '속성 배정: 문서에 변형 8종의 속성표가 없다. game.js VARIANTS 의 attr(자웅 바람·방천 물리·삼첨 바람·장팔 물리·청강 냉기·칠성 냉기·의천 화염·청룡 뇌)을 그대로 실었고, 약점 피해 1.6배와 관우 고유 특성 "+20%"가 붙는다.',
    '총중첩 공격력 보너스: game.js fireVolley 는 변형 총중첩 1당 공격력 +22(220 + 22 × 총중첩)를 더한다. 문서에 없는 코드 전용 보정이다.',
    '칠성보도 발사 각도: game.js 는 반사가 보이도록 좌우 교차 ±0.6 라디안(약 ±34.4°)으로 꺾어 쏜다. 문서는 좌우 경계 반사만 적었다.',
    '구버전 보조 5종(명마 안장·화타의 약초·손자병법·팔진도·표주박): game.js SUPPORTS 에 남아 있어 D51 변형 8종과 함께 카드 풀에 나온다. 문서 D51 에는 없는 구버전 항목이다. 팔진도는 문구만 있고 동작이 없다.',
    '부장 초기 3명: 사장님 확정(2026-12-19)은 관평·장포·전위다. 02-generals [제안] 표의 조운·황충은 추후 확정 메인 장수 12명으로 옮겼고, game.js GENERALS[].passiveEff 는 관우=관평, 장비=장포, 손책=주유, 태사자·서황="부장 슬롯", 장료="부장 이전"으로 적는다(업적 해금 문구).',
    '전위 오기 정정: 이전 판의 전위 courtesy "문원", team "촉" 은 오기였다(문원은 장료의 자). 사장님 확정으로 전위는 team "위", 자(字)는 기록에 없어 courtesy 를 비웠다.',
    '부장 해금 방식: 문서 D31·D38 은 "장수도감 해금", game.js 도감 부장 탭은 "업적을 달성하면 부장 4칸이 열린다"는 잠금 화면 하나뿐이다. 실제 부장 편성·전투 구현은 없고 SAVE 에도 부장 칸이 없다.',
    '부장 솔로 칸: 문서 D38 은 "처음 0명, 해금으로 증가"인데 game.js 문구는 4칸이 한 번에 열린다. 4칸은 협동 부장 4칸(D31) 수와 같아 솔로 칸인지 협동 칸인지 확인이 필요하다.',
    '부장 육성: 08-monetization 은 "부장 육성 Lv1→10, 장수 단가의 60%"라 적었지만 05-progression §6 표(500금화 시작)와 08 표(100~1,500금화)가 서로 달라 기준이 하나로 정해지지 않았다. 부장 전용 단가표는 없다.',
    '부장 역할·시너지·수치: 02-generals 에는 옛 [제안] 3명(조운·황충·전위)의 역할 한 줄만 있고 공격 주기·피해·시너지 수치는 없다. 확정 명단 관평·장포는 스펙이 문서에 없어 attack·synergy 를 비워 두었고, 전위의 attack·synergy 값은 [제안]이다.',
    '초기 부장 조운 연대: 조운은 부장에서 빠져 추후 확정 메인 장수 12명으로 옮겼다. 07-story-history §5 는 184년 시점에 조운이 없음을 밝히고 D3 원칙으로 편성은 허용, 도감 연대만 191년 이후로 적는다(조운을 메인 장수로 낼 때 참고).'
  ];

  /* ---------------------------------------------------------
     8. 내보내기
     --------------------------------------------------------- */
  T.weaponsAdjutants = {
    version: 2,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/03-weapons.md (D41·D42·D51)',
      'docs/design/spec/02-generals.md (D30·D31·D38·D39 부장)',
      'docs/design/spec/05-progression.md',
      'docs/design/spec/08-monetization.md (부장 육성 60% 단가)',
      'docs/design/spec/07-story-history.md (초기 부장 조운 연대)',
      'docs/design/spec/10-mvp.md',
      'docs/design/rework-decisions.md (D12·D26·D30·D31·D37·D38·D39·D41·D42·D49·D50·D51)',
      'game/tangtang/game.js v72 (VARIANTS·fireVolley·attackInterval·spawnShockwave·GENERALS·SUPPORTS·codexHTML)'
    ],
    meta: {
      locale: 'ko-KR',
      textRule: '화면에 보이는 문장에는 영어·외래어를 쓰지 않는다. 식별자(id)와 근거 문서 경로에만 영문을 쓴다.',
      variantOrder: '문서 D42·D51 순서: 방천화극 → 자웅일대검 → 삼첨도 → 청강검 → 칠성보도 → 의천검 → 장팔사모 → 청룡언월도',
      codeVariantOrder: 'game.js VARIANTS 순서: 자웅일대검 → 방천화극 → 삼첨도 → 장팔사모 → 청강검 → 칠성보도 → 의천검 → 청룡언월도',
      stackRange: [1, 5],
      generalOrder: GENERAL_ORDER,
      variantCount: VARIANTS.length,
      adjutantCandidateCount: ADJUTANTS.length,
      adjutantCandidateNames: ADJUTANTS.map(function (a) { return a.name; }),
      adjutantRosterConfirmed: ['관평', '장포', '전위'],
      adjutantAssetBase: 'assets/adjutants/',
      adjutantAssetDirs: { '관평': 'assets/adjutants/guanping/', '장포': 'assets/adjutants/zhangbao_jr/', '전위': 'assets/adjutants/dianwei/' }
    },
    base: BASE,
    caps: CAPS,
    generalBase: GENERAL_BASE,
    variants: VARIANTS,
    variantById: VARIANT_MAP,
    simulate: simulate,
    attackIntervalAt: attackIntervalAt,
    allowedFor: allowedFor,
    bossAdjust: BOSS_ADJUST,
    reserved: RESERVED,
    legacyCodeSupports: LEGACY_CODE_SUPPORTS,
    adjutants: {
      rules: ADJUTANT_RULES,
      synergyRules: SYNERGY_RULES,
      candidates: ADJUTANTS,
      codeHinted: CODE_HINTED,
      futurePool: FUTURE_POOL,
      assetBase: 'assets/adjutants/',
      candidateByName: (function () {
        var m = {};
        ADJUTANTS.forEach(function (a) { m[a.name] = a; });
        return m;
      })(),
      candidateById: (function () {
        var m = {};
        ADJUTANTS.forEach(function (a) { m[a.id] = a; });
        return m;
      })()
    },
    docVsCode: DOC_VS_CODE
  };
})();
