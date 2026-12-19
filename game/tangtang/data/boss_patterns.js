/* =========================================================
   《삼국질주기》 보스 11인 패턴 데이터 모듈
   파일: game/tangtang/data/boss_patterns.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/boss_patterns.js"></script>
        코드에서는 window.TANGTANG_DATA.bossPatterns 로 접근.

   대상 11인 (D46 확정 1부 3스테이지 + 동탁전)
   - 1-1 : 정원지(W5) · 배원소(W10) · 장만성(W15)
   - 1-2 : 파재(W5) · 한충(W10 → W15 결전 재등장)
   - 1-3 : 장보(W5) · 장량(W10) · 장각(W15, 1부 최종)
   - 2-1(동탁전) : 화웅(W5) · 서영(W10) · 동탁(W15, 최종)

   설계 원칙 (04-enemies-bosses.md·05-progression.md·D43)
   - 슬로우 없음·리롤 없음. 탄속은 걸어서 피할 수 있는 수준(≤320픽셀/초, 플레이어 이동 250픽셀/초).
   - 예고 없는 즉발 금지. 조준선(≥0.45초)·돌진 띠(≥0.7초)·원형 장판(≥0.65초) 셋 중 하나로 항상 먼저 알린다.
   - 탕탕에이스식 공정함: 모든 패턴에 "지나갈 빈틈"이 각도 20° 이상 또는 픽셀 56픽셀 이상 있다. 각 패턴의 gap 문장이 근거다.
   - 페이즈 3단계: 100~50% / 50~25% / 25~0%. 25% 이하 최종 패턴은 스테이지 최종 보스(finalBoss=true)에만 새 패턴으로 넣고,
     중간 보스(finalBoss=false)는 3페이즈에서 기존 패턴의 가속·증량(격노)으로 둔다.
   - 패턴과 패턴 사이 gapAfterPattern(≥0.65초) 동안은 발사하지 않는 휴식(빈틈)이다.

   수치(체력·속도·쿨타임)는 [제안]이며 현재 엔진 값(1-1 체력 26000·62000·118000, 탄속 165~320, 피해 300)을 기준으로 잡았다.
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var T = window.TANGTANG_DATA;

  /* ---------------------------------------------------------
     0. 공통 규약
     --------------------------------------------------------- */
  var CONVENTIONS = {
    coord: 'x: 화면 왼쪽 0 → 오른쪽 (기본 430픽셀). y: 위 0 → 아래 (기본 932픽셀). 보스는 y 140~240 구역에서만 움직인다(현재 엔진 BOSS_Y_MIN/MAX).',
    angleDeg: '각도는 정면 아래(↓)를 0°로 한다. 양수 = 오른쪽 아래(↘), 음수 = 왼쪽 아래(↙). 엔진 라디안 = Math.PI/2 + angleDeg * Math.PI/180.',
    speed: '픽셀/초. 플레이어 걷기 속도 250픽셀/초(현재 엔진 S.player.speed). 상한 320.',
    damage: '한 발 피격 피해. 현재 엔진 보스 탄 DMG_BOSS = 300.',
    telegraph: '발사(또는 돌진·장판) 전에 미리 보여 주는 예고 시간(초).',
    cooldown: '그 패턴을 끝낸 뒤 다음 패턴까지의 기본 휴식(초). 페이즈의 cooldownMul 을 곱한다(<1이면 더 빠르게).',
    gapAfterPattern: '페이즈 첫 패턴 앞, 그리고 패턴이 바뀔 때 두는 무공격 휴식(초).',
    speedMul: '페이즈에 붙는 탄속 배율(예: 1.05).',
    skip: "fan 의 skip 은 비워 두는 갈래 번호(0부터, 왼쪽→오른쪽). 이 자리가 곧 '빈틈'이다.",
    telegraphKind: {
      muzzleFlash: '보스 공격 자세·발광 섬광(현재 엔진 fireKick/flash 계열)',
      aimLine: '얇은 빨간 점선 조준선 — 조준선/0.45초 이상',
      chargeBand: '돌진 띠 — 폭 56~64픽셀 반투명 붉은 띠 (구)',
      chargeRail: '[v93] 돌진 레일 — 폭 64픽셀 직선 띠 + 점선 중앙선 + 화살촉 + 잠금 원. 0.80초 레일 → 0.30초 기 모으기 → 960px/s 돌진',
      groundCircle: '원형 장판 — 반투명 붉은 원, 시간이 다 되면 낙석·불씨 낙하',
      castCircle: '요술진 — 보스 발밑 원형 발광 후 탄 발사'
    },
    weakByWave: { 5: '낙뢰', 10: '불', 15: '물' },
    weakNote: '[v90] 현재 엔진은 웨이브 번호로 약점을 정한다(5=낙뢰, 10=불, 15=물). 각 보스의 weak 필드는 그 규칙을 그대로 옮긴 것이다.',
    phaseTransition: { holdSec: 1.0, extraTelegraphSec: 0.15, note: '페이즈가 바뀌면 1.0초 동안 공격하지 않고, 새 페이즈 첫 패턴의 예고 시간을 0.15초 늘린다.' },
    globalProjectileCap: 120,
    defaultPhaseHp: { 1: [100, 50], 2: [50, 25], 3: [25, 0] },
    patternFields: {
      공통: 'name · type · projectile · radius · damage · telegraph(초) · telegraphKind · cooldown(초) · gap(빈틈 설명) · final(최종 보스의 25% 이하 전용 패턴이면 true)',
      fan: 'ways(갈래 수) · arcDeg(전체 벌어짐 각도) · centerDeg(기본 0) · skip(비워 두는 갈래 번호 배열) · speed',
      volley: 'streams: [{ angleDeg, count, interval(초), speed, projectile?(stream별 덮어쓰기) }]',
      aimLine: 'lines: [{ lockX(\'player\'|\'fixed\'), offsetPx, count, interval, speed }] — lockX=player 이면 예고 시작 순간의 플레이어 x를 기준으로 고정된다.',
      sweep: 'ways(기본 1) · shots(쏘는 횟수) · startDeg · turnDeg(한 발마다 더 회전하는 각) · interval(초) · speed',
      groundZone: 'zones: [{ dxFromPlayer(플레이어 기준 좌우 오프셋, 픽셀), radius, delay(초) }] · damage · burnDuration?(초, 불길 장판이 남는 시간)',
      dash: '[v93] dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 960, recoverSec: 1.00, returnSec: 0.45, contactDamage: 320 } · times(기본 1, 연속 돌진 횟수) · betweenSec(연속 돌진 사이 간격 0.25) — 레일 0.80s → 기 모으기 → 고속 돌진(벽에서 정지) → 후딜 1.00s → 도약 복귀 0.45s',
      summon: 'summon: { unit, count, maxAlive, spawnOffsetsPx, lifetimeSec } — unit 은 적 종류 키. 동탁전 일반몹 키가 정해지기 전에는 fallbackUnit 을 쓴다.'
    }
  };

  /* ---------------------------------------------------------
     1. 탄 종류 — assets/projectiles/*.webp 와 1:1
     --------------------------------------------------------- */
  var PROJECTILES = {
    proj_arrow: {
      name: '화살', asset: 'assets/projectiles/proj_arrow.webp', kind: 'line',
      defaultSpeed: 250, defaultRadius: 9, defaultDamage: 280,
      note: '가늘고 빠르다. 직선으로 곧게 날아간다.'
    },
    proj_fire_arrow: {
      name: '불화살', asset: 'assets/projectiles/proj_fire_arrow.webp', kind: 'line',
      defaultSpeed: 220, defaultRadius: 10, defaultDamage: 300,
      note: '화살보다 굵고 밝게 빛난다. 맞으면 불꽃이 튄다.'
    },
    proj_axe: {
      name: '투척 도끼', asset: 'assets/projectiles/proj_axe.webp', kind: 'spin',
      defaultSpeed: 240, defaultRadius: 13, defaultDamage: 330,
      note: '크고 무거워 느리다. 맞으면 아프지만 옆으로 피하기 쉽다.'
    },
    proj_dagger: {
      name: '단검', asset: 'assets/projectiles/proj_dagger.webp', kind: 'line',
      defaultSpeed: 300, defaultRadius: 9, defaultDamage: 260,
      note: '작고 빠르다. 여러 자루가 쏟아지면 한 줄만 벗어나면 된다.'
    },
    proj_orb: {
      name: '발광 구슬', asset: 'assets/projectiles/proj_orb.webp', kind: 'orb',
      defaultSpeed: 200, defaultRadius: 11, defaultDamage: 300,
      note: '흰 핵에 붉은 테두리가 도는 요술 구슬. 보스 탄의 기본형.'
    },
    proj_rock: {
      name: '돌', asset: 'assets/projectiles/proj_rock.webp', kind: 'heavy',
      defaultSpeed: 180, defaultRadius: 12, defaultDamage: 330,
      note: '느리고 묵직하다. 원형 장판(낙석)의 낙하물로도 쓴다.'
    }
  };

  /* ---------------------------------------------------------
     2. 전역 공정함 규칙 (감사용 — validate() 가 실제 값으로 확인한다)
     --------------------------------------------------------- */
  var FAIRNESS = {
    rules: [
      '예고 없는 즉발 금지: 조준선형 telegraph ≥ 0.45초, 돌진 telegraph ≥ 0.70초, 원형 장판 delay ≥ 0.65초.',
      '탄속 상한 320픽셀/초. 무거운 탄(돌·도끼)은 170~250픽셀/초.',
      '모든 패턴에 지나갈 빈틈 1개 이상: 각도 간격 20° 이상 또는 픽셀 56픽셀 이상.',
      '패턴 사이 휴식 gapAfterPattern ≥ 0.65초. 이 동안 보스는 발사하지 않는다.',
      '페이즈 전환 시 1.0초 무공격 + 다음 패턴 예고 0.15초 연장.',
      '화면 위쪽(보스 뒤)이나 화면 밖에서 탄이 튀어나오지 않는다. 소환은 보스 좌우에서만.',
      '동시에 화면에 떠 있는 적탄은 120발을 넘기지 않는다(오래된 탄부터 정리).',
      '플레이어 기준 430픽셀 폭 화면에서 좌우 끝(±200픽셀)까지 이동 거리 200픽셀 = 0.8초(250픽셀/초). 어떤 패턴도 0.8초 안에 피할 수 있는 크기로만 잡는다.'
    ],
    standardGaps: {
      fanSpacingDegMin: 20,
      pixelGapMin: 56,
      dashBandWidthPx: 64,
      groundZoneGapNote: '원형 장판 두 개는 중심 간격 160~220픽셀, 반지름 42~46픽셀로 잡아 가운데 68~132픽셀 통로를 남긴다.'
    }
  };

  /* ---------------------------------------------------------
     3. 보스 11인
        - hp: 1-1 세 명은 현재 game.js BOSSES 확정값. 나머지는 1-1 값 기준 [제안].
     --------------------------------------------------------- */
  var BOSSES = {

    /* ============ 1-1 W5 정원지 ============ */
    '정원지': {
      order: 1, stage: '1-1', wave: 5, team: '황건', epithet: '오만한 돌격 대장',
      hp: 21000, hpSource: 'v94b game.js BOSSES 값(헤드리스 실측 TTK 15~25초)',
      weak: '낙뢰', finalBoss: false,
      identity: '느린 세 갈래 구슬로 길을 열고, 좁은 부채·투척 도끼·띠 예고 돌진으로 옆을 막는다. 가장 느린 첫 보스.',
      projectileMix: ['proj_orb', 'proj_axe'],
      counterplay: '구슬 사이나 가운데 통로로 걸어 지나가고, 돌진 띠가 보이면 옆으로 반걸음만 피한다.',
      patterns: {
        fan3: {
          name: '세 갈래 구슬', type: 'fan', projectile: 'proj_orb',
          ways: 3, arcDeg: 57, centerDeg: 0, speed: 175, radius: 11, damage: 300,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '세 갈래가 -28.5°·0°·+28.5°로 벌어져 사이가 28.5°(보스 앞 200픽셀에서 약 100픽셀). 좌우 어디로도 걸어서 빠져나갈 수 있다.'
        },
        sideAxe: {
          name: '양옆 도끼', type: 'volley', projectile: 'proj_axe',
          radius: 13, damage: 320,
          streams: [
            { angleDeg: -50, count: 1, interval: 0, speed: 230 },
            { angleDeg: 50, count: 1, interval: 0, speed: 230 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.7,
          gap: '정가운데 ±50° 사이 100° 통로는 완전히 비어 있다. 도끼는 느려서 옆으로도 충분히 피한다.'
        },
        dashCharge: {
          name: '오만한 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 900, recoverSec: 1.00, returnSec: 0.45, contactDamage: 300 },
          telegraph: 0.85, telegraphKind: 'chargeRail', cooldown: 2.4,
          gap: '폭 64픽셀 직선 레일이 0.85초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.3초 기 모으기 뒤 900픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        fan5Rage: {
          name: '분노의 다섯 갈래', type: 'fan', projectile: 'proj_orb',
          ways: 5, arcDeg: 96, centerDeg: 0, speed: 195, radius: 11, damage: 300,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '다섯 갈래가 24° 간격(-48°·-24°·0°·+24°·+48°). 사이 틈이 넓어 걸어서 통과할 수 있다.'
        }
      },
      phases: [
        { phase: 1, name: '오만한 발사', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['fan3', 'sideAxe'] },
        { phase: 2, name: '돌진하는 대장', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.9, gapAfterPattern: 0.8, loop: ['dashCharge', 'fan3', 'sideAxe'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.88, gapAfterPattern: 0.75, loop: ['fan5Rage', 'dashCharge'] }
      ]
    },

    /* ============ 1-1 W10 배원소 ============ */
    '배원소': {
      order: 2, stage: '1-1', wave: 10, team: '황건', epithet: '말을 탐한 잔당 두목',
      hp: 12500, hpSource: 'v94b game.js BOSSES 값(헤드리스 실측 TTK 15~25초)',
      weak: '불', finalBoss: false,
      identity: '빠른 단검을 좁은 각도로 쏘고, 약탈하듯 띠 예고 돌진을 건다. 정면 한 줄만 피하면 되는 패턴이 많다.',
      projectileMix: ['proj_dagger', 'proj_axe'],
      counterplay: '단검은 좁은 줄기라 줄기만 벗어나면 되고, 도끼는 가운데 100°가 빈 통로다. 돌진은 띠 폭 60픽셀 밖으로 피한다.',
      patterns: {
        tripleDagger: {
          name: '세 갈래 단검', type: 'volley', projectile: 'proj_dagger',
          radius: 9, damage: 260,
          streams: [
            { angleDeg: -18, count: 1, interval: 0, speed: 300 },
            { angleDeg: 0, count: 1, interval: 0, speed: 300 },
            { angleDeg: 18, count: 1, interval: 0, speed: 300 }
          ],
          telegraph: 0.45, telegraphKind: 'muzzleFlash', cooldown: 1.6,
          gap: '세 자루가 ±18°로 좁게 모여 있다. 좌우 끝으로 40픽셀만 움직여도 안 맞는다.'
        },
        axeArc: {
          name: '양옆 도끼', type: 'volley', projectile: 'proj_axe',
          radius: 13, damage: 320,
          streams: [
            { angleDeg: -35, count: 1, interval: 0, speed: 240 },
            { angleDeg: 35, count: 1, interval: 0, speed: 240 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.7,
          gap: '가운데 70° 통로가 통째로 비어 있다.'
        },
        daggerBurst: {
          name: '단검 연사', type: 'volley', projectile: 'proj_dagger',
          radius: 9, damage: 270,
          streams: [{ angleDeg: 0, count: 4, interval: 0.12, speed: 295 }],
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '한 줄기로 네 발이 0.12초 간격. 그 줄만 옆으로 벗어나면 된다.'
        },
        lootDash: {
          name: '약탈 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.28, speed: 950, recoverSec: 1.00, returnSec: 0.45, contactDamage: 320 },
          telegraph: 0.80, telegraphKind: 'chargeRail', cooldown: 2.2,
          gap: '폭 64픽셀 직선 레일이 0.8초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.28초 기 모으기 뒤 950픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        rageBarrage: {
          name: '격노 연사', type: 'volley', projectile: 'proj_dagger',
          radius: 9, damage: 270,
          streams: [
            { angleDeg: 0, count: 4, interval: 0.10, speed: 295 },
            { angleDeg: -55, count: 1, interval: 0, speed: 220, projectile: 'proj_axe' },
            { angleDeg: 55, count: 1, interval: 0, speed: 220, projectile: 'proj_axe' }
          ],
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '가운데 한 줄기(단검)와 양 끝 도끼(±55°) 사이 50° 구역이 비어 있다.'
        }
      },
      phases: [
        { phase: 1, name: '약탈자의 첫 수', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.8, loop: ['tripleDagger', 'axeArc'] },
        { phase: 2, name: '약탈 돌진', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.95, gapAfterPattern: 0.7, loop: ['daggerBurst', 'lootDash', 'tripleDagger'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.9, gapAfterPattern: 0.7, loop: ['rageBarrage', 'lootDash'] }
      ]
    },

    /* ============ 1-1 W15 장만성 (스테이지 최종) ============ */
    '장만성': {
      order: 3, stage: '1-1', wave: 15, team: '황건', epithet: '신상사',
      hp: 13000, hpSource: 'v94b game.js BOSSES 값(헤드리스 실측 TTK 15~25초)',
      weak: '물', finalBoss: true,
      identity: '무거운 돌을 넓게 뿌리고, 원형 장판(낙석)으로 양옆을 막고, 황건 졸병을 불러내 시선을 끈다. 25% 이하에서 여섯 갈래 대지 뒤집기가 온다.',
      projectileMix: ['proj_rock', 'proj_orb'],
      counterplay: '돌은 170픽셀/초로 느리니 사이로 걸어 지나간다. 원형 장판이 뜨면 가운데 68픽셀 통로나 원 밖으로. 소환된 졸병은 최대 4명.',
      patterns: {
        rockFan: {
          name: '돌 부채', type: 'fan', projectile: 'proj_rock',
          ways: 5, arcDeg: 90, centerDeg: 0, speed: 170, radius: 12, damage: 320,
          telegraph: 0.6, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '다섯 돌이 22.5° 간격. 사이가 충분히 넓고 돌이 느려(170) 걸어서 지나갈 수 있다.'
        },
        rockRain: {
          name: '낙석 장판', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -80, radius: 46, delay: 0.7 }, { dxFromPlayer: 80, radius: 46, delay: 0.7 }],
          radius: 46, damage: 340,
          telegraph: 0.7, telegraphKind: 'groundCircle', cooldown: 2.0,
          gap: '플레이어 좌우 80픽셀 두 곳에만 원이 생긴다. 가운데 68픽셀 폭 통로는 통째로 안전하다.'
        },
        bannerSweep: {
          name: '깃발 탄막 세 줄', type: 'aimLine', projectile: 'proj_orb',
          radius: 11, damage: 300,
          lines: [
            { lockX: 'fixed', offsetPx: -60, count: 3, interval: 0.14, speed: 250 },
            { lockX: 'fixed', offsetPx: 0, count: 3, interval: 0.14, speed: 250 },
            { lockX: 'fixed', offsetPx: 60, count: 3, interval: 0.14, speed: 250 }
          ],
          telegraph: 0.7, telegraphKind: 'aimLine', cooldown: 2.2,
          gap: '조준선 세 줄 사이가 60픽셀씩 비어 있다. 선이 뜬 뒤 0.7초 후에 발사한다.'
        },
        summonGrunt: {
          name: '황건 불러내기', type: 'summon', projectile: 'proj_orb',
          summon: { unit: 'hwanggeon_grunt', count: 2, maxAlive: 4, spawnOffsetsPx: [-90, 90], lifetimeSec: 12 },
          radius: 0, damage: 0,
          telegraph: 0.5, telegraphKind: 'castCircle', cooldown: 3.2,
          gap: '보스 좌우 90픽셀에서만 나온다. 최대 4명까지만 남고, 소환 직후 0.8초간 공격하지 않는다.'
        },
        finalQuake: {
          name: '대지 뒤집기', type: 'fan', projectile: 'proj_orb', final: true,
          ways: 6, arcDeg: 120, centerDeg: 0, speed: 200, radius: 12, damage: 340,
          telegraph: 0.6, telegraphKind: 'muzzleFlash', cooldown: 1.4,
          gap: '여섯 갈래가 24° 간격(-60°·-36°·-12°·+12°·+36°·+60°). 정중앙 24° 틈이 열려 있다.'
        }
      },
      phases: [
        { phase: 1, name: '신상사의 돌', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['rockFan', 'rockRain'] },
        { phase: 2, name: '깃발과 졸병', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.92, gapAfterPattern: 0.8, loop: ['rockRain', 'bannerSweep', 'summonGrunt', 'rockFan'] },
        { phase: 3, name: '최종 — 대지 뒤집기', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['finalQuake', 'rockRain', 'bannerSweep'] }
      ]
    },

    /* ============ 1-2 W5 파재 ============ */
    '파재': {
      order: 4, stage: '1-2', wave: 5, team: '황건', epithet: '영천의 불씨',
      hp: 24000, hpSource: '제안(1-1 정원지 26000 기준, 1-2는 D46 약 구간이라 -8%)',
      weak: '낙뢰', finalBoss: false,
      identity: '불화살 부채와 불씨 장판으로 들판을 태운다. 불은 빠르지 않지만 넓게 깔려 옆길을 좁힌다.',
      projectileMix: ['proj_fire_arrow', 'proj_orb'],
      counterplay: '불화살 사이 21~22° 틈으로 지나가고, 불길 장판은 가운데 132픽셀가 안전하다. 불화살은 200~210픽셀/초로 느리다.',
      patterns: {
        fireFan: {
          name: '불화살 부채', type: 'fan', projectile: 'proj_fire_arrow',
          ways: 5, arcDeg: 84, centerDeg: 0, speed: 200, radius: 10, damage: 290,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '다섯 갈래가 21° 간격(-42°·-21°·0°·+21°·+42°). 보스 앞 220픽셀에서 탄 사이가 약 80픽셀 벌어진다.'
        },
        emberVolley: {
          name: '불씨 연사', type: 'volley', projectile: 'proj_fire_arrow',
          radius: 10, damage: 280,
          streams: [
            { angleDeg: 0, count: 3, interval: 0.18, speed: 260 },
            { angleDeg: -42, count: 1, interval: 0, speed: 210 },
            { angleDeg: 42, count: 1, interval: 0, speed: 210 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '가운데 연사 3발은 한 줄이라 옆으로 벗어나면 되고, 좌우 불화살(±42°) 바깥은 아예 닿지 않는다.'
        },
        fireZone: {
          name: '불길 장판', type: 'groundZone', projectile: 'proj_fire_arrow',
          zones: [{ dxFromPlayer: -110, radius: 44, delay: 0.65 }, { dxFromPlayer: 110, radius: 44, delay: 0.65 }],
          radius: 44, damage: 300, burnDuration: 1.2,
          telegraph: 0.65, telegraphKind: 'groundCircle', cooldown: 2.2,
          gap: '플레이어 양옆 110픽셀에만 원이 생긴다. 가운데 132픽셀 폭은 통째로 안전하고, 원은 1.2초 타오른 뒤 사라진다.'
        },
        wildfire: {
          name: '들불 번짐', type: 'fan', projectile: 'proj_fire_arrow',
          ways: 6, arcDeg: 110, centerDeg: 0, speed: 205, radius: 10, damage: 290,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '여섯 갈래가 22° 간격(-55°·-33°·-11°·+11°·+33°·+55°). 정중앙 22° 틈이 열려 있다.'
        }
      },
      phases: [
        { phase: 1, name: '불씨', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['fireFan', 'emberVolley'] },
        { phase: 2, name: '번지는 불', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['fireZone', 'fireFan', 'emberVolley'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.9, gapAfterPattern: 0.7, loop: ['wildfire', 'fireZone'] }
      ]
    },

    /* ============ 1-2 W10 한충 → W15 결전 재등장 ============ */
    '한충': {
      order: 5, stage: '1-2', wave: 10, team: '황건', epithet: '완성의 성주',
      hp: 58000, hpSource: '제안(1-1 배원소 62000 기준, 1-2 약 구간 보정)',
      finalWaveHp: 110000, finalWaveSpeedMul: 1.08,
      finalWaveNote: '1-2는 보스가 둘뿐이라(D46) 15웨이브에 한충이 결전 형태로 다시 나온다. 체력 110000, 탄속 +8%.',
      weak: '불', finalBoss: true,
      identity: '성벽 일제 사격(가운데가 뚫린 화살벽)과 낙석, 성문을 열고 나오는 돌격. 25% 이하에서 촘촘한 최후 사격이 온다.',
      projectileMix: ['proj_arrow', 'proj_rock'],
      counterplay: '화살벽은 늘 가운데 28° 구멍이 열려 있다. 낙석은 양옆 70픽셀 두 곳만 떨어진다. 돌격은 띠 밖으로.',
      patterns: {
        arrowWall: {
          name: '성벽 일제 사격', type: 'fan', projectile: 'proj_arrow',
          ways: 7, arcDeg: 84, centerDeg: 0, skip: [3], speed: 250, radius: 9, damage: 260,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '일곱 갈래 중 정중앙(3번)을 비워 28° 구멍을 남긴다. 매번 같은 자리가 비어 탄을 읽기 쉽다.'
        },
        boulderDrop: {
          name: '낙석', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -70, radius: 40, delay: 0.7 }, { dxFromPlayer: 70, radius: 40, delay: 0.7 }],
          radius: 40, damage: 340,
          telegraph: 0.7, telegraphKind: 'groundCircle', cooldown: 2.1,
          gap: '플레이어 양옆 70픽셀 두 곳만 떨어진다. 가운데 60픽셀 틈 또는 원 밖으로 피한다.'
        },
        gateCharge: {
          name: '성문 돌격', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 960, recoverSec: 1.00, returnSec: 0.45, contactDamage: 320 },
          telegraph: 0.80, telegraphKind: 'chargeRail', cooldown: 2.2,
          gap: '폭 64픽셀 직선 레일이 0.8초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.3초 기 모으기 뒤 960픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        lastStand: {
          name: '완성 최후의 방어', type: 'fan', projectile: 'proj_arrow', final: true,
          ways: 9, arcDeg: 96, centerDeg: 0, skip: [4], speed: 265, radius: 9, damage: 280,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '아홉 갈래가 12° 간격으로 촘촘하지만 정중앙(4번)을 비워 24° 구멍을 남긴다. 그 구멍으로만 곧장 들어간다.'
        }
      },
      phases: [
        { phase: 1, name: '성을 지킨다', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['arrowWall', 'boulderDrop'] },
        { phase: 2, name: '성문을 연다', hpFromPct: 50, hpToPct: 25, speedMul: 1.0, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['arrowWall', 'boulderDrop', 'gateCharge'] },
        { phase: 3, name: '최종 — 완성 최후의 방어', hpFromPct: 25, hpToPct: 0, speedMul: 1.05, cooldownMul: 0.9, gapAfterPattern: 0.7, loop: ['lastStand', 'boulderDrop', 'gateCharge'] }
      ]
    },

    /* ============ 1-3 W5 장보 ============ */
    '장보': {
      order: 6, stage: '1-3', wave: 5, team: '황건', epithet: '지공장군',
      hp: 30000, hpSource: '제안(1-1 정원지 26000 기준, 1-3 강 구간이라 +15%)',
      weak: '낙뢰', finalBoss: false,
      identity: '구슬을 시계처럼 쓸고 지나가는 요술, 세 갈래 돌, 궁수 소환. 쓸고 간 자리로 다시 들어가는 리듬 싸움.',
      projectileMix: ['proj_orb', 'proj_rock'],
      counterplay: '구슬이 쓸고 간 반대쪽 끝으로 돌아가면 빈틈. 돌 세 갈래는 사이 30° 틈. 궁수는 최대 2명.',
      patterns: {
        sweep: {
          name: '소용돌이 구슬', type: 'sweep', projectile: 'proj_orb',
          ways: 1, shots: 7, startDeg: -63, turnDeg: 21, interval: 0.16, speed: 200, radius: 11, damage: 300,
          telegraph: 0.5, telegraphKind: 'castCircle', cooldown: 2.3,
          gap: '구슬이 -63°에서 +63°까지 21°씩 시계처럼 쓸고 지나간다. 0.16초 간격이라 쓸고 간 자리로 비집고 들어가면 된다.'
        },
        rockToss: {
          name: '돌 던지기', type: 'fan', projectile: 'proj_rock',
          ways: 3, arcDeg: 60, centerDeg: 0, speed: 190, radius: 12, damage: 320,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '세 돌 사이 간격이 30°씩 벌어져 있다.'
        },
        darkMist: {
          name: '검은 기운', type: 'summon', projectile: 'proj_orb',
          summon: { unit: 'hwanggeon_archer', count: 2, maxAlive: 2, spawnOffsetsPx: [-80, 80], lifetimeSec: 12 },
          radius: 0, damage: 0,
          telegraph: 0.6, telegraphKind: 'castCircle', cooldown: 3.4,
          gap: '궁수는 최대 2명까지만 남고, 소환 직후 1초간 조준하지 않는다.'
        },
        sweepWide: {
          name: '되쓸기', type: 'sweep', projectile: 'proj_orb',
          ways: 1, shots: 9, startDeg: 63, turnDeg: -15.75, interval: 0.14, speed: 215, radius: 11, damage: 300,
          telegraph: 0.5, telegraphKind: 'castCircle', cooldown: 2.2,
          gap: '이번엔 오른쪽에서 왼쪽으로 15.75°씩 쓸고 온다. 쓸고 간 오른쪽 끝으로 돌아가면 안전하다.'
        }
      },
      phases: [
        { phase: 1, name: '지공의 요술', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['sweep', 'rockToss'] },
        { phase: 2, name: '검은 기운', hpFromPct: 50, hpToPct: 25, speedMul: 1.0, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['sweep', 'darkMist', 'rockToss'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.05, cooldownMul: 0.9, gapAfterPattern: 0.7, loop: ['sweepWide', 'rockToss', 'darkMist'] }
      ]
    },

    /* ============ 1-3 W10 장량 ============ */
    '장량': {
      order: 7, stage: '1-3', wave: 10, team: '황건', epithet: '인공장군',
      hp: 70000, hpSource: '제안(1-1 배원소 62000 기준, 1-3 강 구간이라 +13%)',
      weak: '불', finalBoss: false,
      identity: '빠른 세 번 찌르기와 사선 네 갈래, 새벽을 노린 띠 예고 돌진. 정면 한 줄을 피하는 것이 핵심.',
      projectileMix: ['proj_dagger', 'proj_orb'],
      counterplay: '세 번 찌르기는 한 줄만 벗어나면 된다. 사선 네 갈래는 가운데 60°가 통째로 빈 통로다. 돌진은 띠 밖으로.',
      patterns: {
        tripleThrust: {
          name: '세 번 찌르기', type: 'volley', projectile: 'proj_dagger',
          radius: 10, damage: 290,
          streams: [{ angleDeg: 0, count: 3, interval: 0.14, speed: 300 }],
          telegraph: 0.45, telegraphKind: 'muzzleFlash', cooldown: 1.7,
          gap: '한 줄로 이어지는 세 발(0.14초 간격). 그 줄만 옆으로 벗어나면 된다.'
        },
        vCross: {
          name: '사선 협공', type: 'volley', projectile: 'proj_orb',
          radius: 11, damage: 300,
          streams: [
            { angleDeg: -60, count: 1, interval: 0, speed: 240 },
            { angleDeg: -30, count: 1, interval: 0, speed: 240 },
            { angleDeg: 30, count: 1, interval: 0, speed: 240 },
            { angleDeg: 60, count: 1, interval: 0, speed: 240 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '±30° 사이 정가운데 60° 통로가 통째로 비어 있다.'
        },
        dawnDash: {
          name: '새벽 기습 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.28, speed: 980, recoverSec: 1.00, returnSec: 0.45, contactDamage: 330 },
          telegraph: 0.75, telegraphKind: 'chargeRail', cooldown: 2.2,
          gap: '폭 64픽셀 직선 레일이 0.75초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.28초 기 모으기 뒤 980픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        dawnBarrage: {
          name: '동트는 창비', type: 'volley', projectile: 'proj_dagger',
          radius: 10, damage: 290,
          streams: [
            { angleDeg: 0, count: 3, interval: 0.11, speed: 295 },
            { angleDeg: -35, count: 1, interval: 0, speed: 230, projectile: 'proj_orb' },
            { angleDeg: 35, count: 1, interval: 0, speed: 230, projectile: 'proj_orb' }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.4,
          gap: '가운데 세 발 줄과 좌우 구슬(±35°) 사이 약 20°가 비어 있고, ±35° 바깥도 안전하다.'
        }
      },
      phases: [
        { phase: 1, name: '인공의 창', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.8, loop: ['tripleThrust', 'vCross'] },
        { phase: 2, name: '새벽을 노린다', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['vCross', 'dawnDash', 'tripleThrust'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['dawnBarrage', 'dawnDash'] }
      ]
    },

    /* ============ 1-3 W15 장각 (1부 최종) ============ */
    '장각': {
      order: 8, stage: '1-3', wave: 15, team: '황건', epithet: '천공장군',
      hp: 132000, hpSource: '제안(1-1 장만성 118000 기준, 1-3 최종 보스라 +12%)',
      weak: '물', finalBoss: true,
      unlock: '태평요술서',
      identity: '부적 구슬 일곱 갈래, 불화살, 하늘의 돌(시간차 장판), 나선 쓸기, 그리고 25% 이하의 황천의 제사(가운데 한 갈래가 빠진 아홉 갈래).',
      projectileMix: ['proj_orb', 'proj_fire_arrow', 'proj_rock'],
      counterplay: '모든 패턴에 한 곳 이상 빈틈이 있다: 일곱 갈래는 15° 간격, 장판은 양옆이 먼저 떨어지면 가운데로, 제사는 정중앙 30° 구멍으로.',
      patterns: {
        talismanFan: {
          name: '부적 구슬', type: 'fan', projectile: 'proj_orb',
          ways: 7, arcDeg: 120, centerDeg: 0, speed: 195, radius: 11, damage: 300,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '일곱 갈래가 20° 간격(-60°·-40°·-20°·0°·+20°·+40°·+60°). 보스 앞 260픽셀에서 탄 사이가 약 90픽셀 벌어져 지나갈 수 있다. 구슬은 느리다(195).'
        },
        fireCross: {
          name: '불화살 십자', type: 'volley', projectile: 'proj_fire_arrow',
          radius: 10, damage: 290,
          streams: [
            { angleDeg: 0, count: 2, interval: 0.2, speed: 280 },
            { angleDeg: -40, count: 1, interval: 0, speed: 230 },
            { angleDeg: 40, count: 1, interval: 0, speed: 230 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '가운데 한 줄과 ±40° 사이 40° 구역이 통째로 비어 있다.'
        },
        stoneRain: {
          name: '하늘의 돌', type: 'groundZone', projectile: 'proj_rock',
          zones: [
            { dxFromPlayer: -90, radius: 42, delay: 0.7 },
            { dxFromPlayer: 90, radius: 42, delay: 0.7 },
            { dxFromPlayer: 0, radius: 42, delay: 1.05 }
          ],
          radius: 42, damage: 350,
          telegraph: 0.7, telegraphKind: 'groundCircle', cooldown: 2.2,
          gap: '양옆 원이 0.7초, 가운데 원이 1.05초 뒤에 떨어진다. 양옆이 먼저 떨어지면 빈 자리인 가운데(또는 그 반대)로 옮겨 가면 된다.'
        },
        taepyeongSpiral: {
          name: '태평 나선', type: 'sweep', projectile: 'proj_orb',
          ways: 1, shots: 9, startDeg: -64, turnDeg: 16, interval: 0.14, speed: 205, radius: 11, damage: 300,
          telegraph: 0.5, telegraphKind: 'castCircle', cooldown: 2.4,
          gap: '왼쪽에서 오른쪽으로 16°씩 쓸고 지나간다. 쓸고 간 왼쪽 끝으로 돌아가면 빈틈이다.'
        },
        hwangcheonRite: {
          name: '황천의 제사', type: 'fan', projectile: 'proj_orb', final: true,
          ways: 9, arcDeg: 120, centerDeg: 0, skip: [4], speed: 215, radius: 11, damage: 320,
          telegraph: 0.6, telegraphKind: 'castCircle', cooldown: 1.3,
          gap: '아홉 갈래가 15° 간격으로 쏟아지지만 정중앙(4번)을 비워 30° 구멍을 남긴다. 그 구멍으로만 통과한다.'
        }
      },
      phases: [
        { phase: 1, name: '천공의 부적', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['talismanFan', 'fireCross', 'stoneRain'] },
        { phase: 2, name: '태평도', hpFromPct: 50, hpToPct: 25, speedMul: 1.05, cooldownMul: 0.9, gapAfterPattern: 0.8, loop: ['taepyeongSpiral', 'fireCross', 'stoneRain', 'talismanFan'] },
        { phase: 3, name: '최종 — 황천의 제사', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['hwangcheonRite', 'taepyeongSpiral', 'stoneRain'] }
      ]
    },

    /* ============ 2-1 동탁전 W5 화웅 ============ */
    '화웅': {
      order: 9, stage: '2-1', wave: 5, team: '동탁군', epithet: '사수관의 맹장',
      hp: 32000, hpSource: '제안(1-1 정원지 26000 기준, 동탁전 W5 +23%)',
      weak: '낙뢰', finalBoss: false,
      identity: '도끼 세 갈래와 단검 세 줄, 그리고 거침없는 돌진. 25% 이하에서 두 번 연달아 돌진한다.',
      projectileMix: ['proj_axe', 'proj_dagger'],
      counterplay: '도끼는 크지만 느리고, 단검 세 줄은 줄 사이가 비었다. 맹장 돌진은 띠가 0.8초 먼저 뜬다.',
      patterns: {
        axeFan: {
          name: '도끼 세 갈래', type: 'fan', projectile: 'proj_axe',
          ways: 3, arcDeg: 64, centerDeg: 0, speed: 230, radius: 13, damage: 330,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '도끼 사이가 32°씩 벌어져 있고, 도끼는 무거워 230픽셀/초로 느리다.'
        },
        daggerRain: {
          name: '단검 세 줄', type: 'volley', projectile: 'proj_dagger',
          radius: 9, damage: 270,
          streams: [
            { angleDeg: -25, count: 2, interval: 0.16, speed: 300 },
            { angleDeg: 0, count: 2, interval: 0.16, speed: 300 },
            { angleDeg: 25, count: 2, interval: 0.16, speed: 300 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '세 줄이 25° 간격으로 서 있다. 줄과 줄 사이가 비어 있다.'
        },
        fierceDash: {
          name: '맹장 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 1000, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          telegraph: 0.80, telegraphKind: 'chargeRail', cooldown: 2.2,
          gap: '폭 64픽셀 직선 레일이 0.8초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.3초 기 모으기 뒤 1000픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        rageCharge: {
          name: '두 번 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.26, speed: 980, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          times: 2, betweenSec: 0.25,
          telegraph: 0.75, telegraphKind: 'chargeRail', cooldown: 2.4,
          gap: '폭 64픽셀 직선 레일이 0.75초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.26초 기 모으기 뒤 980픽셀/초로 곧장 돌진해 벽에서 멈추며, 벽에 박힌 1.00초 후딜 뒤 0.25초 틈을 두고 두 번째 레일(0.55초)이 다시 그어진다. 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 두 번 모두 빗나가고, 후딜 1.00초가 공격 창이다.'
        }
      },
      phases: [
        { phase: 1, name: '사수관의 맹장', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['axeFan', 'daggerRain'] },
        { phase: 2, name: '거침없는 돌진', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['daggerRain', 'fierceDash', 'axeFan'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['rageCharge', 'daggerRain', 'axeFan'] }
      ]
    },

    /* ============ 2-1 동탁전 W10 서영 ============ */
    '서영': {
      order: 10, stage: '2-1', wave: 10, team: '동탁군', epithet: '형양의 매복장',
      hp: 76000, hpSource: '제안(1-1 배원소 62000 기준, 동탁전 W10 +23%)',
      weak: '불', finalBoss: false,
      identity: '조준선 저격(한 줄·세 줄), 화살 부채, 불화살 세 줄, 그리고 매복에서 튀어나오는 기습 돌진.',
      projectileMix: ['proj_arrow', 'proj_fire_arrow'],
      counterplay: '조준선이 뜨면 그 줄에서 옆으로 반걸음. 세 줄 저격은 70픽셀 틈 또는 세 줄 모두 밖으로. 화살 부채는 21° 간격.',
      patterns: {
        snipeLine: {
          name: '저격 조준선', type: 'aimLine', projectile: 'proj_arrow',
          radius: 9, damage: 330,
          lines: [{ lockX: 'player', offsetPx: 0, count: 1, interval: 0, speed: 320 }],
          telegraph: 0.8, telegraphKind: 'aimLine', cooldown: 2.0,
          gap: '굵은 빨간 점선 한 줄이 0.8초 먼저 뜨고 그 자리에서만 날아온다. 선에서 반걸음(40픽셀) 옆으로 서면 된다.'
        },
        arrowVolley: {
          name: '형양의 화살비', type: 'fan', projectile: 'proj_arrow',
          ways: 5, arcDeg: 84, centerDeg: 0, speed: 250, radius: 9, damage: 280,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '다섯 갈래가 21° 간격. 사이로 지나가면 된다.'
        },
        tripleSnipe: {
          name: '삼중 저격', type: 'aimLine', projectile: 'proj_arrow',
          radius: 9, damage: 320,
          lines: [
            { lockX: 'player', offsetPx: -70, count: 1, interval: 0, speed: 300 },
            { lockX: 'player', offsetPx: 0, count: 1, interval: 0, speed: 300 },
            { lockX: 'player', offsetPx: 70, count: 1, interval: 0, speed: 300 }
          ],
          telegraph: 0.85, telegraphKind: 'aimLine', cooldown: 2.2,
          gap: '플레이어 좌표 기준 좌우 70픽셀 세 줄이 0.85초 먼저 뜬다. 세 줄 사이 70픽셀 틈으로 서거나 세 줄 모두 밖으로 나가면 된다.'
        },
        ambushDash: {
          name: '매복 기습', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.25, speed: 1020, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          telegraph: 0.75, telegraphKind: 'chargeRail', cooldown: 2.3,
          gap: '폭 64픽셀 직선 레일이 0.75초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.25초 기 모으기 뒤 1020픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        fireArrowRain: {
          name: '불화살 탄막 세 줄', type: 'aimLine', projectile: 'proj_fire_arrow',
          radius: 10, damage: 300,
          lines: [
            { lockX: 'fixed', offsetPx: -60, count: 2, interval: 0.16, speed: 260 },
            { lockX: 'fixed', offsetPx: 0, count: 2, interval: 0.16, speed: 260 },
            { lockX: 'fixed', offsetPx: 60, count: 2, interval: 0.16, speed: 260 }
          ],
          telegraph: 0.75, telegraphKind: 'aimLine', cooldown: 2.1,
          gap: '세 줄 사이 60픽셀가 비어 있다. 각 줄은 두 발이 0.16초 간격으로 날아온다.'
        }
      },
      phases: [
        { phase: 1, name: '형양의 매복', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['snipeLine', 'arrowVolley'] },
        { phase: 2, name: '풀숲에서 튀어나온다', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.75, loop: ['tripleSnipe', 'arrowVolley', 'ambushDash'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['fireArrowRain', 'tripleSnipe', 'ambushDash'] }
      ]
    },

    /* ============ 2-1 동탁전 W15 동탁 (최종) ============ */
    '동탁': {
      order: 11, stage: '2-1', wave: 15, team: '동탁군', epithet: '미오의 폭군',
      hp: 140000, hpSource: '제안(1-1 장만성 118000 기준, 동탁전 최종 보스라 +18%)',
      weak: '물', finalBoss: true,
      identity: '미오의 낙석(양옆 장판), 폭군의 부채(일곱 갈래), 도끼 내던지기, 서량군 소환, 그리고 25% 이하 미오의 분노(가운데 빠진 아홉 갈래).',
      projectileMix: ['proj_rock', 'proj_orb', 'proj_axe'],
      counterplay: '낙석은 가운데 112픽셀 통로가 통째로 비어 있다. 부채는 20° 간격, 미오의 분노는 정중앙 33° 구멍으로만 통과한다. 소환은 최대 3명.',
      patterns: {
        stoneFall: {
          name: '미오의 낙석', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -100, radius: 44, delay: 0.7 }, { dxFromPlayer: 100, radius: 44, delay: 0.7 }],
          radius: 44, damage: 350,
          telegraph: 0.7, telegraphKind: 'groundCircle', cooldown: 2.0,
          gap: '플레이어 양옆 100픽셀 두 곳만 떨어진다. 가운데 112픽셀 폭 통로가 통째로 비어 있다.'
        },
        tyrantFan: {
          name: '폭군의 부채', type: 'fan', projectile: 'proj_orb',
          ways: 7, arcDeg: 120, centerDeg: 0, speed: 190, radius: 12, damage: 320,
          telegraph: 0.6, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '일곱 갈래가 20° 간격. 구슬은 190픽셀/초로 느려 사이로 지나갈 수 있다.'
        },
        axeHurl: {
          name: '도끼 내던지기', type: 'volley', projectile: 'proj_axe',
          radius: 13, damage: 340,
          streams: [
            { angleDeg: -50, count: 1, interval: 0, speed: 250 },
            { angleDeg: 50, count: 1, interval: 0, speed: 250 }
          ],
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '가운데 ±50° 사이 100° 통로가 통째로 비어 있다.'
        },
        summonGuards: {
          name: '서량군 불러내기', type: 'summon', projectile: 'proj_orb',
          summon: { unit: 'dongtak_grunt', fallbackUnit: 'hwanggeon_grunt', count: 2, maxAlive: 3, spawnOffsetsPx: [-100, 100], lifetimeSec: 14 },
          radius: 0, damage: 0,
          telegraph: 0.6, telegraphKind: 'castCircle', cooldown: 3.5,
          gap: '보스 좌우 100픽셀에서만 나오고 최대 3명까지. 소환 직후 1초간 공격하지 않는다.'
        },
        miowFury: {
          name: '미오의 분노', type: 'fan', projectile: 'proj_orb', final: true,
          ways: 9, arcDeg: 132, centerDeg: 0, skip: [4], speed: 210, radius: 12, damage: 340,
          telegraph: 0.6, telegraphKind: 'muzzleFlash', cooldown: 1.35,
          gap: '아홉 갈래가 16.5° 간격으로 쏟아지지만 정중앙(4번)을 비워 33° 구멍을 남긴다. 그곳으로만 빠져나간다.'
        }
      },
      phases: [
        { phase: 1, name: '미오의 주인', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['stoneFall', 'tyrantFan', 'axeHurl'] },
        { phase: 2, name: '서량군을 부른다', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.8, loop: ['tyrantFan', 'summonGuards', 'stoneFall', 'axeHurl'] },
        { phase: 3, name: '최종 — 미오의 분노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.7, loop: ['miowFury', 'stoneFall', 'tyrantFan'] }
      ]
    }
  };

  var BOSS_ORDER = ['정원지', '배원소', '장만성', '파재', '한충', '장보', '장량', '장각', '화웅', '서영', '동탁'];

  /* ---------------------------------------------------------
     4. 각도 변환 도우미
        angleDeg(정면 아래=0°, +오른쪽) → 화면 라디안(아래 = PI/2)
     --------------------------------------------------------- */
  function angleRad(deg) { return Math.PI / 2 + deg * Math.PI / 180; }

  /* ---------------------------------------------------------
     5. 자동 점검 — 공정함 규칙을 데이터에서 실제로 확인한다.
        반환: { ok, errors:[], warnings:[] }
     --------------------------------------------------------- */
  function validate() {
    var errors = [], warnings = [];
    var MAX_SPEED = 320, MAX_DMG = 380;

    BOSS_ORDER.forEach(function (name) {
      var b = BOSSES[name];
      if (!b) { errors.push(name + ': 보스 데이터 없음'); return; }
      // 페이즈가 100%→0%를 빈틈없이 덮는지
      var phases = b.phases || [];
      if (phases.length !== 3) errors.push(name + ': 페이즈가 3개가 아니다');
      if (phases[0] && phases[0].hpFromPct !== 100) errors.push(name + ': 첫 페이즈가 100%에서 시작하지 않는다');
      if (phases[phases.length - 1] && phases[phases.length - 1].hpToPct !== 0) errors.push(name + ': 마지막 페이즈가 0%에서 끝나지 않는다');
      for (var p = 1; p < phases.length; p++) {
        if (phases[p].hpFromPct !== phases[p - 1].hpToPct) errors.push(name + ': 페이즈 경계가 끊겼다 (' + phases[p - 1].phase + '→' + phases[p].phase + ')');
      }
      (phases || []).forEach(function (ph) {
        if ((ph.gapAfterPattern || 0) < 0.65) errors.push(name + ' ' + ph.phase + '페이즈: 패턴 사이 휴식이 0.65초 미만이다');
        (ph.loop || []).forEach(function (pid) {
          var pat = b.patterns[pid];
          if (!pat) { errors.push(name + ' ' + ph.phase + '페이즈: 없는 패턴 id ' + pid); return; }
          var spdMul = ph.speedMul || 1;
          // 탄속 상한
          if (pat.type === 'fan' || pat.type === 'sweep') {
            if (pat.speed * spdMul > MAX_SPEED + 0.01) errors.push(name + '.' + pid + ': 탄속 초과 ' + (pat.speed * spdMul));
          }
          if (pat.type === 'volley') {
            (pat.streams || []).forEach(function (s) {
              var sp = s.speed * spdMul;
              if (sp > MAX_SPEED + 0.01) errors.push(name + '.' + pid + ': 탄속 초과 ' + sp);
            });
          }
          if (pat.type === 'aimLine') {
            (pat.lines || []).forEach(function (l) {
              if (l.speed * spdMul > MAX_SPEED + 0.01) errors.push(name + '.' + pid + ': 탄속 초과 ' + (l.speed * spdMul));
            });
            if ((pat.telegraph || 0) < 0.45) errors.push(name + '.' + pid + ': 조준선 예고가 0.45초 미만이다');
          }
          if (pat.type === 'dash') {
            if ((pat.telegraph || 0) < 0.7) errors.push(name + '.' + pid + ': 돌진 예고가 0.7초 미만이다');
            /* [v93] 돌진 상태머신 파라미터 검증 — recoverSec ≥ 0.9 · chargeSec 0.2~0.4 · speed 800~1200 · railWidthPx ≥ 56 */
            var dcheck = pat.dash || {};
            if (!((dcheck.recoverSec || 0) >= 0.9)) errors.push(name + '.' + pid + ': 돌진 후딜(recoverSec)이 0.9초 미만이다');
            if (!(dcheck.chargeSec >= 0.2 && dcheck.chargeSec <= 0.4)) errors.push(name + '.' + pid + ': 기 모으기(chargeSec)가 0.2~0.4초 밖이다');
            if (!(dcheck.speed >= 800 && dcheck.speed <= 1200)) errors.push(name + '.' + pid + ': 돌진 속도(speed)가 800~1200 밖이다');
            if (!((dcheck.railWidthPx || 0) >= 56)) errors.push(name + '.' + pid + ': 레일 폭(railWidthPx)이 56픽셀 미만이다');
          }
          if (pat.type === 'groundZone') {
            (pat.zones || []).forEach(function (z) {
              if ((z.delay || 0) < 0.65) errors.push(name + '.' + pid + ': 장판 예고가 0.65초 미만이다');
              if (z.dxFromPlayer === 0 && pat.zones.length === 1) warnings.push(name + '.' + pid + ': 장판이 플레이어 발밑 한가운데에만 생긴다');
            });
          }
          if (pat.type !== 'summon' && pat.type !== 'dash') {
            if (pat.damage > MAX_DMG) errors.push(name + '.' + pid + ': 피해 상한 초과 ' + pat.damage);
          }
          if (!pat.gap) errors.push(name + '.' + pid + ': 빈틈 설명(gap)이 없다');
          if (pat.type === 'summon') {
            if (!pat.summon || pat.summon.maxAlive > 4) errors.push(name + '.' + pid + ': 소환 상한이 4명을 넘는다');
          }
          // fan 빈틈: ways·skip 으로 실제 간격 계산
          if (pat.type === 'fan') {
            var ways = pat.ways, arc = pat.arcDeg;
            var step = arc / (ways - 1);
            var gaps = [];
            for (var i = 0; i < ways - 1; i++) {
              if (pat.skip && (pat.skip.indexOf(i) !== -1 || pat.skip.indexOf(i + 1) !== -1)) gaps.push(step * 2);
              else gaps.push(step);
            }
            var maxGap = Math.max.apply(null, gaps);
            if (maxGap < 20) errors.push(name + '.' + pid + ': fan 빈틈 각도가 20° 미만이다 (' + maxGap.toFixed(1) + '°)');
            pat._computed = { stepDeg: Number(step.toFixed(2)), maxGapDeg: Number(maxGap.toFixed(2)) };
          }
        });
      });
      // 페이즈 3 최종 패턴 규칙: finalBoss 가 아니면 새 '최종' 패턴(final:true)을 쓰지 않는다(격노만)
      if (!b.finalBoss && phases[2]) {
        phases[2].loop.forEach(function (pid) {
          var pat = b.patterns[pid];
          if (pat && pat.final) errors.push(name + ': 중간 보스인데 최종 패턴이 있다');
        });
      }
      if (b.finalBoss && phases[2]) {
        var hasFinal = phases[2].loop.some(function (pid) { var pat = b.patterns[pid]; return pat && pat.final; });
        if (!hasFinal) errors.push(name + ': 최종 보스인데 25% 이하 최종 패턴이 없다');
      }
    });

    return { ok: errors.length === 0, errors: errors, warnings: warnings, checkedBosses: BOSS_ORDER.length };
  }

  /* ---------------------------------------------------------
     6. 조회 도우미
     --------------------------------------------------------- */
  function boss(name) { return BOSSES[name] || null; }
  function bossesOf(stageId) {
    return BOSS_ORDER.filter(function (n) { return BOSSES[n].stage === stageId; }).map(function (n) { return BOSSES[n]; });
  }
  function pattern(bossName, patternId) {
    var b = BOSSES[bossName];
    return (b && b.patterns && b.patterns[patternId]) || null;
  }
  /** 현재 체력 비율(0~1)에 해당하는 페이즈를 돌려준다. 경계값은 아래 페이즈에 속한다(예: 정확히 50% → 2페이즈). */
  function phaseFor(bossName, hpRatio) {
    var b = BOSSES[bossName];
    if (!b) return null;
    var pct = Math.max(0, Math.min(100, hpRatio * 100));
    for (var i = 0; i < b.phases.length; i++) {
      var ph = b.phases[i];
      if (pct <= ph.hpFromPct && pct > ph.hpToPct) return ph;
      if (i === b.phases.length - 1 && pct === 0) return ph;
    }
    return b.phases[b.phases.length - 1];
  }

  var AUDIT = validate();
  if (!AUDIT.ok && typeof console !== 'undefined' && console.warn) {
    console.warn('[TANGTANG_DATA.bossPatterns] 공정함 점검 실패:', AUDIT.errors);
  }

  T.bossPatterns = {
    version: 1,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/04-enemies-bosses.md',
      'docs/design/spec/04-waves.md',
      'docs/design/spec/05-progression.md',
      'docs/design/rework-decisions.md (D2·D8·D15·D36·D43·D46)',
      'game/tangtang/game.js 현재 보스 패턴(boss_fan3·boss_volley·boss_aim·boss_fan)과 피해·속도 상수'
    ],
    conventions: CONVENTIONS,
    projectiles: PROJECTILES,
    fairness: FAIRNESS,
    bosses: BOSSES,
    bossOrder: BOSS_ORDER,
    audit: AUDIT,
    boss: boss,
    bossesOf: bossesOf,
    pattern: pattern,
    phaseFor: phaseFor,
    angleRad: angleRad
  };
})();
