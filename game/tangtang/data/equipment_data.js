/* =========================================================
   《삼국질주기》 방어구 4부위 × 4등급 — 스탯·합성·강화·상자 데이터 모듈
   파일: game/tangtang/data/equipment_data.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/equipment_data.js"></script>
        코드에서는 window.TANGTANG_DATA.equipment 로 접근.

   담긴 것
   1) slots(투구·갑옷·신발·장갑) · grades(일반·고급·레어·유니크) · items 16종(삼국지 고증 이름)
   2) 각 아이템의 +0 ~ +10 레벨별 스탯 테이블 (미리 계산해 items[].levels 에 넣음)
   3) 3개 합성(등급업) 규칙 · 금화 강화 비용 테이블 · 중복 분해 금화
   4) 상점 상자(비취 상자·황금 상자) 가격·확률·천장, 그리고 추첨 도우미(drawChest)

   근거 문서
   - docs/design/spec/05-progression.md §6 (D49 비취: 비취 상자 100/900, 일반 60·고급 28·레어 10·유니크 2%, 천장 레어 30·유니크 80, 강화 1단계 300금화·단계마다 +40%, 고유 공격 500금화·+50%)
   - docs/design/spec/08-monetization.md (구 다이아 상자 50/450, 55/30/12/3, 분해 금화 일반20·고급50·레어150·유니크500, 천장 레어30·유니크100)
   - docs/design/rework-decisions.md (D32 방어구 4부위·4등급, D49 비취)
   - game/tangtang/game.js 현재 상점 UI: 비취 상자 200/1800, 황금 상자 무료·10금화 / 10회 90금화
     → 문서(100/900)와 현재 코드(200/1800)가 다르다. 이 모듈은 최신 문서값(05-progression)을 기본값으로 두고,
        현재 코드값은 shopCurrentCode 에 그대로 적어 두었다. (아래 CHEST_NOTES 참고)

   수치는 [제안]이며 05-progression §6의 "판 밖 성장 합계 기본 대비 +50%" 상한(고유 공격 Lv10 + 방어구 +10) 안에 들도록 잡았다.
   화면 표시 문장에는 영어·외래어를 쓰지 않는다.
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var T = window.TANGTANG_DATA;

  /* ---------------------------------------------------------
     0. 기본값 — 현재 엔진(game.js newGame) 기준
     --------------------------------------------------------- */
  var PLAYER_BASE = {
    attack: 220,        // game.js: 기본 피해 220
    hp: 1200,           // game.js: newGame().player.hp = 1200
    moveSpeedPx: 250,   // game.js: player.speed = 250
    speedPct: 0,        // 장비로 더하는 이동속도(%)
    critPct: 5,         // [제안] 기본 치명타 확률 5%. 현재 엔진에는 치명타 계산이 없어 새로 연결해야 한다.
    critMultiplier: 2.0 // [제안] 치명타는 피해 2배
  };

  var STAT_LABELS = { attack: '공격력', hp: '체력', speedPct: '이동속도', critPct: '치명타' };
  var STAT_UNITS = { attack: '', hp: '', speedPct: '%', critPct: '%' };

  /* ---------------------------------------------------------
     1. 부위 · 등급
     --------------------------------------------------------- */
  var SLOT_ORDER = ['helm', 'armor', 'boots', 'gloves'];
  var SLOTS = {
    helm:   { id: 'helm',   name: '투구', hanja: '兜鍪', main: 'hp',       icon: 'assets/equip/helm_{grade}.webp' },
    armor:  { id: 'armor',  name: '갑옷', hanja: '鎧甲', main: 'hp',       icon: 'assets/equip/armor_{grade}.webp' },
    boots:  { id: 'boots',  name: '신발', hanja: '靴',   main: 'speedPct', icon: 'assets/equip/boots_{grade}.webp' },
    gloves: { id: 'gloves', name: '장갑', hanja: '手甲', main: 'attack',   icon: 'assets/equip/gloves_{grade}.webp' }
  };

  var GRADE_ORDER = ['common', 'advanced', 'rare', 'unique'];
  var GRADES = {
    common:   { id: 'common',   rank: 0, name: '일반', tone: 'common' },
    advanced: { id: 'advanced', rank: 1, name: '고급', tone: 'advanced' },
    rare:     { id: 'rare',     rank: 2, name: '레어', tone: 'rare' },
    unique:   { id: 'unique',   rank: 3, name: '유니크', tone: 'unique' }
  };

  /* ---------------------------------------------------------
     2. 아이템 16종 — 삼국지 고증 이름
        stats = 강화 +0 기준값
     --------------------------------------------------------- */
  var RAW_ITEMS = [
    /* ---- 투구: 주 스탯 체력, 부 스탯 치명타 ---- */
    { slot: 'helm', grade: 'common',   name: '두모',       hanja: '兜鍪',     stats: { hp: 8,  critPct: 0.3 },
      desc: '한 군졸이 쓰던 철투구. 이마를 가리는 차양이 달려 있다.' },
    { slot: 'helm', grade: 'advanced', name: '할관',       hanja: '鶡冠',     stats: { hp: 15, critPct: 0.6 },
      desc: '싸움새 할계의 깃을 꽂은 무관의 관. 용맹을 상징한다.' },
    { slot: 'helm', grade: 'rare',     name: '사자투구',   hanja: '獅子盔',   stats: { hp: 22, critPct: 0.9 },
      desc: '사자 얼굴을 새긴 은빛 투구. 마초가 쓰고 싸웠다는 옛 이야기가 전한다.' },
    { slot: 'helm', grade: 'unique',   name: '자금관',     hanja: '紫金冠',   stats: { hp: 30, critPct: 1.2 },
      desc: '자줏빛 황금으로 장식한 관. 여포가 머리에 얹고 적토마를 몰았다.' },

    /* ---- 갑옷: 주 스탯 체력, 부 스탯 공격력 ---- */
    { slot: 'armor', grade: 'common',   name: '피갑',       hanja: '皮甲',     stats: { hp: 12, attack: 1 },
      desc: '무두질한 가죽을 엮은 갑옷. 가볍지만 화살에는 약하다.' },
    { slot: 'armor', grade: 'advanced', name: '찰갑',       hanja: '札甲',     stats: { hp: 22, attack: 2 },
      desc: '쇠비늘을 가죽끈으로 엮어 만든 한나라 군대의 주력 갑옷.' },
    { slot: 'armor', grade: 'rare',     name: '명광개',     hanja: '明光鎧',   stats: { hp: 31, attack: 3 },
      desc: '가슴과 등에 둥근 쇠판을 달아 빛나는 갑옷. 삼국 시대 장수들이 즐겨 입었다.' },
    { slot: 'armor', grade: 'unique',   name: '수면련환갑', hanja: '獸面連環鎧', stats: { hp: 40, attack: 4 },
      desc: '짐승 얼굴을 새긴 쇠고리를 이어 만든 갑옷. 여포의 갑옷으로 이름났다.' },

    /* ---- 신발: 주 스탯 이동속도, 부 스탯 체력 ---- */
    { slot: 'boots', grade: 'common',   name: '초리',       hanja: '草履',     stats: { speedPct: 0.6, hp: 3 },
      desc: '짚으로 삼은 신발. 유비가 어릴 적 팔아 생계를 이었다.' },
    { slot: 'boots', grade: 'advanced', name: '포화',       hanja: '布靴',     stats: { speedPct: 1.1, hp: 6 },
      desc: '두꺼운 베로 만든 장화. 먼 길을 걸어도 발이 덜 상한다.' },
    { slot: 'boots', grade: 'rare',     name: '피제',       hanja: '皮鞮',     stats: { speedPct: 1.7, hp: 8 },
      desc: '말 위에서 발목을 잡아 주는 가죽 장화. 기병 장수들이 신었다.' },
    { slot: 'boots', grade: 'unique',   name: '추풍화',     hanja: '追風靴',   stats: { speedPct: 2.2, hp: 10 },
      desc: '바람을 앞지른다는 가죽 장화. 장판파를 누빈 조운의 발걸음을 떠올리게 한다.' },

    /* ---- 장갑: 주 스탯 공격력, 부 스탯 치명타 ---- */
    { slot: 'gloves', grade: 'common',   name: '사결',      hanja: '射決',     stats: { attack: 3,  critPct: 0.5 },
      desc: '활시위를 당길 때 엄지를 감싸던 가죽 고리.' },
    { slot: 'gloves', grade: 'advanced', name: '비구',      hanja: '臂鞲',     stats: { attack: 5,  critPct: 1.0 },
      desc: '활을 쏠 때 소매가 시위에 걸리지 않게 팔뚝을 싸던 가죽 토시.' },
    { slot: 'gloves', grade: 'rare',     name: '철호완',    hanja: '鐵護腕',   stats: { attack: 8,  critPct: 1.6 },
      desc: '쇠판을 댄 팔목 보호대. 창을 휘두르다 팔목을 다치지 않는다.' },
    { slot: 'gloves', grade: 'unique',   name: '백옥사결',  hanja: '白玉射決', stats: { attack: 10, critPct: 2.1 },
      desc: '흰 옥을 깎아 만든 사결. 옛 궁수들이 명궁의 표지로 아꼈다.' }
  ];

  /* ---------------------------------------------------------
     3. 강화(레벨) 규칙 — +0~+10, 단계마다 +0 기준값의 8%씩 (10단계 = ×1.8)
        상한 +10은 05-progression §2·§6의 "방어구 +10" 기준이다.
     --------------------------------------------------------- */
  var ENHANCE = {
    maxLevel: 10,
    stepPct: 8,
    formula: '스탯 = 기본값 × (1 + 0.08 × 단계). 공격력·체력은 정수 반올림, 이동속도·치명타는 소수 첫째 자리 반올림.'
  };

  function roundStat(key, v) {
    if (key === 'speedPct' || key === 'critPct') return Math.round(v * 10) / 10;
    return Math.round(v);
  }
  function scaleStats(baseStats, level) {
    var mul = 1 + (ENHANCE.stepPct * level) / 100;
    var out = {};
    for (var k in baseStats) {
      if (Object.prototype.hasOwnProperty.call(baseStats, k)) out[k] = roundStat(k, baseStats[k] * mul);
    }
    return out;
  }

  /* ---------------------------------------------------------
     4. 금화 강화 비용 테이블
        기본(05-progression §6): 방어구 강화 1단계 300금화, 단계마다 +40%.
        (08-monetization에는 "강화 1회 80~600 점증"으로만 적혀 있어 표가 없다 → alternatives 참고)
     --------------------------------------------------------- */
  function buildCostTable(first, stepPct, count) {
    var rows = [];
    var total = 0;
    var v = first;
    for (var i = 1; i <= count; i++) {
      var cost = i === 1 ? first : Math.round(v / 10) * 10;
      rows.push(cost);
      total += cost;
      v = cost * (1 + stepPct / 100);
    }
    return { from: 0, to: count, costs: rows, total: total };
  }
  var ARMOR_ENHANCE_COST = buildCostTable(300, 40, 10);   // 05-progression §6
  var UNIQUE_ATTACK_UPGRADE_COST = buildCostTable(500, 50, 10); // 05-progression §6 (참고: 고유 공격 업그레이드)

  var ENHANCE_COST = {
    armor: {
      name: '방어구 강화',
      currency: 'gold',
      firstCost: 300,
      stepPct: 40,
      maxLevel: 10,
      source: '05-progression.md §6 (제안): 방어구 강화 1단계 금화 300, 단계마다 +40%',
      table: ARMOR_ENHANCE_COST.costs.slice(), // index 0 = +1로 올리는 비용
      totalPerSlot: ARMOR_ENHANCE_COST.total,
      totalFullSet4Slots: ARMOR_ENHANCE_COST.total * 4,
      note: '부위(투구·갑옷·신발·장갑)마다 따로 계산한다. 등급에 따른 가산은 문서에 없어 두지 않았다.'
    },
    uniqueAttack: {
      name: '고유 공격 업그레이드 (참고)',
      currency: 'gold',
      firstCost: 500,
      stepPct: 50,
      maxLevel: 10,
      source: '05-progression.md §6 (제안): 고유 공격 업그레이드 1단계 금화 500, 단계마다 +50%',
      table: UNIQUE_ATTACK_UPGRADE_COST.costs.slice(),
      totalPerHero: UNIQUE_ATTACK_UPGRADE_COST.total
    },
    alternatives: {
      legacy08: {
        name: '08-monetization.md 구 표기',
        note: '방어구 강화 1회 80~600금화 점증(구체 표 없음). 고유 공격 업그레이드 누적 약 5,360금화.',
        armorPerEnhanceRange: [80, 600],
        uniqueAttackTotal: 5360,
        source: 'docs/design/spec/08-monetization.md'
      },
      balanceNote: '05-progression 방식(300 시작·+40%)은 부위당 +10까지 누적 21,050금화, 네 부위 합계 84,200금화다. 하루 수급 800~1,200금화 기준 네 부위를 다 올리는 데 두 달이 넘게 걸린다. 08 문서의 80~600 점증(합계 수천 금화)과 차이가 크니, 시험판에서 둘 중 하나를 고를 필요가 있다.'
    }
  };

  /* ---------------------------------------------------------
     5. 3개 합성(등급업) 규칙
     --------------------------------------------------------- */
  var SYNTHESIS = {
    rule: '같은 부위·같은 등급 아이템 3개 → 한 등급 위의 같은 부위 아이템 1개',
    consumes: 3,
    produces: 1,
    chain: ['common', 'advanced', 'rare', 'unique'],
    maxGrade: 'unique',
    goldCost: {           // [제안] 문서에 합성 비용 표가 없어 제안값으로 둔다.
      common_to_advanced: 100,
      advanced_to_rare: 300,
      rare_to_unique: 800
    },
    currency: 'gold',
    resultLevel: 0,
    rules: [
      '재료 3개는 부위가 같고 등급이 같아야 한다. (예: 투구 일반 3개 → 투구 고급 1개)',
      '합성 결과의 부위는 재료와 같고, 등급만 한 단계 오른다.',
      '유니크는 가장 높은 등급이라 합성할 수 없다.',
      '재료의 강화 수치는 옮겨지지 않는다. 결과물은 +0으로 시작한다.',
      '잠금(보호)한 아이템은 재료로 쓰이지 않는다. 자동 선택은 ① 강화 수치가 낮은 것 ② 중복이 많은 것 순이다.',
      '합성에는 금화만 쓰고 비취는 쓰지 않는다. (현금 재화로 장비를 합성하지 않는다)',
      '결과물은 도감에 등록된다.'
    ],
    note: '문서(05·08)에 합성 규칙이 따로 없어 "3개 → 등급업" 요청을 바탕으로 이 모듈에서 정리한 [제안]이다. 금화 비용과 결과 강화 초기화는 밸런싱 때 조정한다.'
  };

  /* 중복 장비 분해 금화 — 08-monetization.md */
  var DISMANTLE_GOLD = { common: 20, advanced: 50, rare: 150, unique: 500 };

  /* ---------------------------------------------------------
     6. 상점 상자 — 가격·확률·천장
        - 비취 상자(기본): 05-progression §6 값 그대로
        - 황금 상자: 가격은 현재 game.js 상점 UI, 확률·천장은 문서에 없어 [제안]
     --------------------------------------------------------- */
  var CHESTS = {
    jade: {
      id: 'jade', name: '비취 상자', currency: 'jade', icon: 'assets/ui/icon_chest_jade.webp',
      price: { single: 100, ten: 900 },
      rates: [
        { grade: 'common',   pct: 60 },
        { grade: 'advanced', pct: 28 },
        { grade: 'rare',     pct: 10 },
        { grade: 'unique',   pct: 2 }
      ],
      pity: {
        rarePlusEvery: 30,   // 레어 이상 30회 보장
        uniqueEvery: 80,     // 유니크 80회 보장
        rule: '레어 이상이 30회 연속 나오지 않으면 다음 개봉은 레어 이상 확정. 유니크가 80회 연속 나오지 않으면 다음 개봉은 유니크 확정. 유니크가 나오면 두 수를 모두 0으로 되돌리고, 레어가 나오면 레어 이상 수만 0으로 되돌린다.'
      },
      roll: '등급을 먼저 뽑고, 부위 4종(투구·갑옷·신발·장갑)을 25%씩 균등 추첨한다.',
      source: '05-progression.md §6 (D49 비취) — 100비취(10회 900비취), 일반 60·고급 28·레어 10·유니크 2%, 천장 레어 이상 30·유니크 80'
    },
    gold: {
      id: 'gold', name: '황금 상자', currency: 'gold', icon: 'assets/ui/icon_chest_free.webp',
      price: { single: 10, singleFirstFree: true, ten: 90 },
      rates: [
        { grade: 'common',   pct: 70 },
        { grade: 'advanced', pct: 24 },
        { grade: 'rare',     pct: 5.5 },
        { grade: 'unique',   pct: 0.5 }
      ],
      pity: {
        rarePlusEvery: 40,
        uniqueEvery: 200,
        rule: '비취 상자와 같은 방식. 황금 상자는 금화로 사는 만큼 확률·천장을 더 낮게 잡은 [제안].'
      },
      roll: '등급을 먼저 뽑고, 부위 4종을 25%씩 균등 추첨한다.',
      source: '가격: 현재 game.js 상점 UI(1회 무료/10금화, 10회 90금화). 확률·천장: 문서에 없어 [제안].'
    }
  };

  var CHEST_NOTES = {
    docVsCode: '문서 05-progression은 비취 상자를 1회 100비취·10회 900비취로 적었고, 현재 game.js 상점 버튼은 200비취·1800비취다(2배). 이 모듈의 기본값은 문서(100/900)다. 코드를 문서에 맞출지 문서를 코드에 맞출지 정한 뒤 한 곳만 고치면 된다.',
    legacy08: {
      name: '구 다이아 상자 (08-monetization.md)',
      price: { single: 50, ten: 450 },
      rates: [
        { grade: 'common', pct: 55 },
        { grade: 'advanced', pct: 30 },
        { grade: 'rare', pct: 12 },
        { grade: 'unique', pct: 3 }
      ],
      pity: { rarePlusEvery: 30, uniqueEvery: 100 },
      note: 'D49로 다이아가 비취로 바뀌기 전 표. D49 이후는 05-progression §6(비취 상자)이 최신이다.'
    },
    displayRule: '확률은 게임 안에 공개한다(08-monetization.md).'
  };

  /* ---------------------------------------------------------
     7. 아이템 테이블 완성 (id·icon·levels 미리 계산)
     --------------------------------------------------------- */
  var ITEMS = RAW_ITEMS.map(function (raw) {
    var id = raw.slot + '_' + raw.grade;
    var levels = [];
    for (var lv = 0; lv <= ENHANCE.maxLevel; lv++) levels.push(scaleStats(raw.stats, lv));
    return {
      id: id,
      slot: raw.slot,
      grade: raw.grade,
      name: raw.name,
      hanja: raw.hanja,
      desc: raw.desc,
      icon: 'assets/equip/' + raw.slot + '_' + raw.grade + '.webp',
      stats: raw.stats,
      levels: levels
    };
  });
  var ITEM_MAP = {};
  ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; });

  /* 등급별 4부위 합계(참고 지표) */
  function setTotals(grade, level) {
    var total = { attack: 0, hp: 0, speedPct: 0, critPct: 0 };
    SLOT_ORDER.forEach(function (slot) {
      var st = statsAt(slot + '_' + grade, level);
      for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) total[k] = Math.round((total[k] + st[k]) * 10) / 10;
    });
    return total;
  }

  /* ---------------------------------------------------------
     8. 도우미 함수
     --------------------------------------------------------- */
  function item(id) { return ITEM_MAP[id] || null; }
  function itemsBySlot(slot) { return ITEMS.filter(function (it) { return it.slot === slot; }); }
  function itemsByGrade(grade) { return ITEMS.filter(function (it) { return it.grade === grade; }); }

  /** itemId(또는 아이템 객체)와 강화 단계(0~10) → 스탯 객체 */
  function statsAt(itemOrId, level) {
    var it = typeof itemOrId === 'string' ? ITEM_MAP[itemOrId] : itemOrId;
    if (!it) return null;
    var lv = Math.max(0, Math.min(ENHANCE.maxLevel, Math.round(level || 0)));
    return it.levels[lv];
  }

  /** nextLevel(+1~+10)로 올리는 금화 비용. 범위 밖이면 null. */
  function enhanceCost(nextLevel) {
    if (!(nextLevel >= 1 && nextLevel <= ENHANCE.maxLevel)) return null;
    return ENHANCE_COST.armor.table[nextLevel - 1];
  }

  /** fromLevel에서 toLevel까지 올리는 데 드는 금화 합계 */
  function totalEnhanceCost(fromLevel, toLevel) {
    var sum = 0;
    for (var lv = (fromLevel || 0) + 1; lv <= (toLevel || 0); lv++) sum += enhanceCost(lv) || 0;
    return sum;
  }

  /** 합성 결과(같은 부위의 다음 등급 아이템). 최고 등급이면 null. */
  function synthesisResult(slot, grade) {
    var idx = GRADE_ORDER.indexOf(grade);
    if (idx < 0 || idx >= GRADE_ORDER.length - 1) return null;
    return ITEM_MAP[slot + '_' + GRADE_ORDER[idx + 1]] || null;
  }
  /** fromGrade → 다음 등급 합성에 드는 금화. 최고 등급이면 null. */
  function synthesisGoldCost(fromGrade) {
    var idx = GRADE_ORDER.indexOf(fromGrade);
    if (idx < 0 || idx >= GRADE_ORDER.length - 1) return null;
    return SYNTHESIS.goldCost[fromGrade + '_to_' + GRADE_ORDER[idx + 1]];
  }
  /** 아이템 id 3개가 합성 가능한지 검사: { ok, reason?, result? } */
  function canSynthesize(idA, idB, idC) {
    var its = [idA, idB, idC].map(item);
    if (its.some(function (x) { return !x; })) return { ok: false, reason: '없는 아이템' };
    if (its[0].slot !== its[1].slot || its[0].slot !== its[2].slot) return { ok: false, reason: '부위가 다르다' };
    if (its[0].grade !== its[1].grade || its[0].grade !== its[2].grade) return { ok: false, reason: '등급이 다르다' };
    if (its[0].grade === 'unique') return { ok: false, reason: '유니크는 최고 등급이라 합성할 수 없다' };
    return { ok: true, result: synthesisResult(its[0].slot, its[0].grade), goldCost: synthesisGoldCost(its[0].grade) };
  }

  function pctOf(chest, gradeId) {
    for (var i = 0; i < chest.rates.length; i++) if (chest.rates[i].grade === gradeId) return chest.rates[i].pct;
    return 0;
  }

  /** 등급 1회 추첨(천장 없음). rng: 0~1 난수 함수(기본 Math.random). */
  function rollGrade(kind, rng) {
    var c = CHESTS[kind];
    if (!c) throw new Error('알 수 없는 상자: ' + kind);
    rng = rng || Math.random;
    var r = rng() * 100, acc = 0;
    for (var i = 0; i < c.rates.length; i++) {
      acc += c.rates[i].pct;
      if (r < acc) return c.rates[i].grade;
    }
    return c.rates[c.rates.length - 1].grade;
  }

  /**
   * 상자 1회 개봉(천장 포함).
   * state = { sinceRarePlus: 0, sinceUnique: 0 } 를 넘기면 갱신된 state 를 함께 돌려준다.
   * 반환: { item, slot, grade, state, pityApplied: null|'rare'|'unique' }
   */
  function drawChest(kind, state, rng) {
    var c = CHESTS[kind];
    if (!c) throw new Error('알 수 없는 상자: ' + kind);
    rng = rng || Math.random;
    state = { sinceRarePlus: (state && state.sinceRarePlus) || 0, sinceUnique: (state && state.sinceUnique) || 0 };
    var nextRare = state.sinceRarePlus + 1;
    var nextUnique = state.sinceUnique + 1;
    var gradeId, pityApplied = null;

    if (c.pity.uniqueEvery && nextUnique >= c.pity.uniqueEvery) {
      gradeId = 'unique'; pityApplied = 'unique';
    } else if (c.pity.rarePlusEvery && nextRare >= c.pity.rarePlusEvery) {
      var rp = pctOf(c, 'rare'), up = pctOf(c, 'unique');
      gradeId = (rng() * (rp + up) < up) ? 'unique' : 'rare';
      pityApplied = 'rare';
    } else {
      gradeId = rollGrade(kind, rng);
    }

    if (gradeId === 'unique') { state.sinceUnique = 0; state.sinceRarePlus = 0; }
    else if (gradeId === 'rare') { state.sinceUnique = nextUnique; state.sinceRarePlus = 0; }
    else { state.sinceUnique = nextUnique; state.sinceRarePlus = nextRare; }

    var slot = SLOT_ORDER[Math.floor(rng() * SLOT_ORDER.length) % SLOT_ORDER.length];
    return { item: ITEM_MAP[slot + '_' + gradeId], slot: slot, grade: gradeId, state: state, pityApplied: pityApplied };
  }

  /** n회 연속 개봉. 반환: { results: [...], state } */
  function drawChestMany(kind, n, state, rng) {
    var st = state, out = [];
    for (var i = 0; i < n; i++) {
      var d = drawChest(kind, st, rng);
      st = d.state;
      out.push(d);
    }
    return { results: out, state: st };
  }

  /* 밸런스 점검 수치(참고용) */
  var BALANCE = {
    playerBase: PLAYER_BASE,
    maxLevelSetTotals: {
      common: setTotals('common', 10),
      advanced: setTotals('advanced', 10),
      rare: setTotals('rare', 10),
      unique: setTotals('unique', 10)
    },
    maxLevelSetPctOfBase: (function () {
      var t = setTotals('unique', 10);
      return {
        attackPct: Math.round(t.attack / PLAYER_BASE.attack * 1000) / 10,
        hpPct: Math.round(t.hp / PLAYER_BASE.hp * 1000) / 10,
        speedPct: t.speedPct,
        critPctPoint: t.critPct
      };
    })(),
    capRule: '판 밖 성장 합계 상한 = 기본 대비 +50% (05-progression §2). 방어구 유니크 +10 풀세트 몫을 약 +33%로 잡고, 고유 공격 Lv10 몫을 약 +15%로 남겨 두었다(합계 약 +48%). 수치는 [제안]이며 시험판에서 검증한다.',
    critNote: '현재 game.js에는 치명타 계산이 없다. 연결할 때 baseChance 5%, 피해 2배를 제안한다.'
  };

  T.equipment = {
    version: 1,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/05-progression.md §2·§6',
      'docs/design/spec/08-monetization.md',
      'docs/design/rework-decisions.md (D32·D49)',
      'game/tangtang/game.js shopHTML()·gearHTML() 현재 가격/등급 클래스'
    ],
    iconNote: '아이콘 경로는 assets/equip/{slot}_{grade}.webp 16종 규칙이다. 피클2가 만든 파일명이 다르면 각 아이템의 icon 값만 바꾸면 된다.',
    playerBase: PLAYER_BASE,
    statLabels: STAT_LABELS,
    statUnits: STAT_UNITS,
    slotOrder: SLOT_ORDER,
    slots: SLOTS,
    gradeOrder: GRADE_ORDER,
    grades: GRADES,
    enhance: ENHANCE,
    enhanceCost: ENHANCE_COST,
    synthesis: SYNTHESIS,
    dismantleGold: DISMANTLE_GOLD,
    chests: CHESTS,
    chestNotes: CHEST_NOTES,
    items: ITEMS,
    balance: BALANCE,
    /* 도우미 */
    item: item,
    itemsBySlot: itemsBySlot,
    itemsByGrade: itemsByGrade,
    statsAt: statsAt,
    enhanceCostAt: enhanceCost,
    totalEnhanceCost: totalEnhanceCost,
    synthesisResult: synthesisResult,
    synthesisGoldCost: synthesisGoldCost,
    canSynthesize: canSynthesize,
    rollGrade: rollGrade,
    drawChest: drawChest,
    drawChestMany: drawChestMany,
    setTotals: setTotals
  };
})();
