/* =========================================================
   《삼국질주기》 장수 · 업적 · 연의 로드맵 데이터 모듈
   파일: game/tangtang/data/generals_data.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/generals_data.js"></script>
        코드에서는 window.TANGTANG_DATA.generals 로 접근.

   담긴 것
   1) generals    — 출시 6장수(관우·장비·서황·장료·태사자·손책) 마스터 데이터
                    세력(위/촉/오) · 등급/해금(진행 보상, D50) · 고유 무기·공격(D30·D39·D41)
                    판 안 변형 제외 규칙(D41·D42·D51) · 1~30단계 성장표(공격/체력/고유 특성)
                    연의·정사 열전 도감
   2) achievements — 일일/누적 업적과 비취 수급 구조(D49: 현금 비취 충전 + 무과금 광고/업적)
   3) roadmap     — 연의 1부~10부 마스터 로드맵 + 1부에서 밀려난 십상시·동탁 구간
   4) futureGenerals — 추후 추가 확정 메인 장수 12명(사장님 확정 2026-12-19)과 보류 3명(강유·방덕·황개) 메타

   근거 문서
   - docs/design/spec/02-generals.md   (D29~D31·D37~D39, 6장수 고유 공격·패시브 [제안]·스탯 [제안])
   - docs/design/spec/03-weapons.md    (D41·D42·D51, 변형 8종·장수별 제외 규칙·캡)
   - docs/design/spec/05-progression.md(D49 비취·일일 광고·업적 비취·성장 상한 10단계)
   - docs/design/spec/07-story-history.md (D46 1부 황건적 8보스 3스테이지, 2부~10부+ 로드맵)
   - docs/design/spec/08-monetization.md  (구 다이아 시절 표 — D49 이전 기록)
   - docs/design/rework-decisions.md      (D3·D8·D10·D11·D15·D26·D30·D32·D35·D39·D41·D42·D46·D49·D50·D51)
   - game/tangtang/game.js (GENERALS·KINGDOM·HERO_ORDER·VARIANTS·상점 비취 가격)

   수치 중 문서에 [제안]으로만 있는 것과 1~30단계 확장 구간(11~30)은 [제안]으로 표시했다.
   화면에 보이는 문장에는 영어·외래어를 쓰지 않는다(식별자 id와 근거 문서 경로에만 영문).
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var T = window.TANGTANG_DATA;

  /* ---------------------------------------------------------
     0. 공통 기준값 — game.js newGame() 기준
     --------------------------------------------------------- */
  var PLAYER_BASE = { attack: 220, hp: 1200, speed: 250 };

  var PART1_CAP = 10;      // 05-progression·08-monetization: 1부 출시 시점 고유 공격 상한 10단계
  var MAX_LEVEL = 30;      // 요청서 기준 장수 성장표 1~30단계 (11~30은 상한 해제 뒤 확장 [제안])

  var GROWTH = {
    maxLevel: MAX_LEVEL,
    part1Cap: PART1_CAP,
    lv1Mul: 1.0,
    lv10Pct: 15,           // 1부 상한(10단계)에서 기본 대비 +15% — equipment_data가 고유 공격 몫으로 남겨 둔 수치
    lv30Pct: 50,           // 확장 상한(30단계, [제안])에서 기본 대비 +50%
    formula: '1~10단계: 1단계 기본값 × (1 + 0.15 × (단계−1) ÷ 9). 11~30단계: 1단계 기본값 × (1.15 + 0.35 × (단계−10) ÷ 20). 공격력·체력은 정수 반올림, 고유 특성 값은 소수 첫째 자리 반올림.',
    passiveRule: '비율형 고유 특성은 1단계 값에서 단계마다 +0.5%p. 장비의 되풀이 시간형 특성은 1단계 8.0초에서 단계마다 −0.1초.',
    statFormula: '1단계 공격력 = 220 × 공 ÷ 100, 1단계 체력 = 1200 × 체 ÷ 100, 이동속도 = 250 × 속 ÷ 100. 문서 02의 기준 수치 [제안, 기준 100], 기본값 220·1200·250 기준.',
    capNote: '05-progression §2·§6의 판 밖 성장 합계 상한은 기본 대비 +50%(1부: 고유 공격 10단계 + 방어구 +10)다. 이 모듈은 1~10단계 성장을 각 장수 1단계 값 대비 +15%로 두고, equipment_data.js의 방어구 유니크 +10 풀세트(공격 +25·체력 +144, 기본값 220·1200 대비 공격 +11.4%·체력 +12%)까지 더해도 각 장수 1단계 대비 약 +24~28%로 상한 +50% 안에 든다. 11~30단계는 상한 해제 뒤의 확장 [제안]이다.',
    costNote: '다음 단계 강화 비용(nextGold)은 08-monetization의 고유 공격 업그레이드 표(100/150/220/320/450/620/850/1,150/1,500, 누적 5,360금화 [제안])를 1~9단계에만 [참고]로 실었다. 05-progression §6은 "1단계 500금화, 단계마다 +50%"(10단계 누적 57,220금화)로 값이 달라 택일이 필요하며(equipment_data.js에 같은 차이 기록), 10단계 이후 비용은 문서에 없어 비워 두었다.',
    tierLabels: {
      lv1: '기본',
      part1: '1부 상한',
      extended: '확장(제안)'
    }
  };

  // 08-monetization.md 고유 공격 업그레이드 표 (1→2 … 9→10 [참고])
  var UPGRADE_GOLD_08 = [100, 150, 220, 320, 450, 620, 850, 1150, 1500];

  function round1(v) { return Math.round(v * 10) / 10; }

  function growthMul(lv) {
    if (lv <= 1) return 1;
    if (lv <= PART1_CAP) return 1 + (GROWTH.lv10Pct / 100) * (lv - 1) / (PART1_CAP - 1);
    return (1 + GROWTH.lv10Pct / 100) + ((GROWTH.lv30Pct - GROWTH.lv10Pct) / 100) * (lv - PART1_CAP) / (MAX_LEVEL - PART1_CAP);
  }

  function passiveValueAt(def, lv) {
    return round1(def.passive.base + def.passive.step * (lv - 1));
  }

  function passiveTextAt(def, lv) {
    var v = passiveValueAt(def, lv);
    return def.passive.textTemplate.replace('{값}', String(v));
  }

  /* ---------------------------------------------------------
     1. 판 안 변형 8종 · 장수별 제외 규칙 (D41·D42·D51)
     --------------------------------------------------------- */
  var VARIANT_POOL = [
    { id: 'jaung',       name: '자웅일대검', tag: '전방 쌍발' },
    { id: 'bangcheon',   name: '방천화극',   tag: '다중 연사' },
    { id: 'samcheom',    name: '삼첨도',     tag: '사선 발사' },
    { id: 'jangpal',     name: '장팔사모',   tag: '도탄' },
    { id: 'cheonggang',  name: '청강검',     tag: '관통' },
    { id: 'chilseong',   name: '칠성보도',   tag: '벽 반사' },
    { id: 'uicheon',     name: '의천검',     tag: '신속 연타' },
    { id: 'cheongryong', name: '청룡언월도', tag: '충격 파동' }
  ];

  var VARIANT_RULES = {
    '관우': {
      excludedIds: ['cheongryong'],
      excludedNames: ['청룡언월도'],
      notInPool: ['유도'],
      note: '기본 공격이 이미 유도 참격이라 유도 변형은 풀에 없다. 청룡언월도[충격 파동]는 기본 무기와 겹쳐 뺀다. 유도 강화는 분기표로만 한다.'
    },
    '장비': {
      excludedIds: ['jangpal'],
      excludedNames: ['장팔사모'],
      notInPool: [],
      note: '기본 공격이 이미 도탄 창이라 장팔사모[도탄]를 뺀다. 굴절 강화는 분기표로만 한다.'
    },
    '손책': {
      excludedIds: [],
      excludedNames: [],
      notInPool: [],
      note: '옛 제외 목록의 "폭발 부여"는 지금 변형 8종에 없는 이름이다. 변형 8종에서 손책을 빼는 것은 없고, 청룡언월도[충격 파동]를 빼는 장수는 관우뿐이다. 확률·범위 강화는 분기표로만 한다.'
    },
    '태사자': {
      excludedIds: [],
      excludedNames: [],
      notInPool: [],
      specialRule: '기본 여러 발 발사와 방천화극[다중 연사]를 합산한 연사 수에 상한을 둔다.',
      note: '제외 변형은 없다. 다만 기본 여러 발 발사와 방천화극[다중 연사] 중첩은 합산 상한을 넘기지 못한다.'
    },
    '장료': {
      excludedIds: ['chilseong'],
      excludedNames: ['칠성보도'],
      notInPool: [],
      note: '직선 돌파 궤적과 벽 반사가 충돌해 칠성보도[벽 반사]를 뺀다.'
    },
    '서황': {
      excludedIds: ['chilseong'],
      excludedNames: ['칠성보도'],
      notInPool: ['유도'],
      note: '근접 부채꼴 베기에는 날아가는 투사체 변형이 맞지 않아 벽 반사를 빼고, 유도는 풀에 없다.'
    }
  };

  var VARIANT_GLOBAL_RULES = [
    '변형은 따로 나가는 보조 무기가 아니라 내 장수 기본 공격 자체에 누적 중첩된다. 같은 변형을 다시 고르면 중첩 단계가 오른다.',
    '판 안 변형 칸은 5칸 상한을 유지하고, 5칸이 차면 보유 변형 강화만 카드에 나온다.',
    '벽 반사는 세로로 흐르는 화면에서 좌우 화면 경계에서만 반사한다. 위아래 경계에서는 화면 밖으로 사라진다.',
    '1:1 우두머리전 보정: 도탄은 튈 대상이 없으면 우두머리에게 최소 1회 더 타격하고, 확산은 부채꼴 가운데 최소 1발이 우두머리를 향한다.',
    '첫 승급 카드 3장 가운데 최소 1장은 그 장수의 기본 변형으로 보장한다.',
    '동시에 날아가는 투사체 수 상한은 60개, 다중 발사 발당 위력 감쇠 하한은 40%로 둔다. 수치는 시험판에서 확인한다.',
    '유도 변형은 풀에서 빠져 있고 관우 고유 공격으로만 남는다. 태평요술서·화공서·백우선은 속성 부여용으로 보류한다.',
    '제외된 변형은 카드 3택에 등장하지 않는다. 다시 뽑기가 없으므로 쓸모없는 카드가 나오면 안 된다.'
  ];

  /* ---------------------------------------------------------
     2. 출시 6장수 마스터 데이터
        order = game.js GENERALS 배열 순서
        heroOrderIndex = 장수 탭 3×2 배치 순서 (HERO_ORDER = [0,1,5,4,3,2])
     --------------------------------------------------------- */
  var RAW_GENERALS = [
    {
      id: 'guanyu', name: '관우', hanja: '關羽', courtesy: '운장', courtesyHanja: '雲長',
      kingdom: '촉', kingdomKey: 'green', order: 0, heroOrderIndex: 0, img: 'guanyu',
      epithet: '무성',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '기본', conditionId: null, achievementId: null, condition: '처음부터 출전할 수 있다', source: 'D3' },
      statBasis: { hp: 110, speed: 95, attack: 115 },
      base: {
        weapon: '청룡언월도', weaponHanja: '靑龍偃月刀', attack: '유도 참격', attackKind: 'homing', attr: '뇌',
        desc: '청룡이 적을 쫓아가는 유도 참격',
        feature: '앞으로 날린 참격이 가까운 적을 향해 휘어져 따라간다. 겨룰 적이 하나뿐이면 다음 적을 다시 찾아 날아간다. 판 안 변형 8종 가운데 청룡언월도를 뺀 7종이 이 참격에 누적된다.',
        codeKind: 'homing', codeAttr: '뇌'
      },
      weaponNote: '청룡언월도는 《삼국지연의》의 무기다. 정사에는 안량을 만군 가운데서 찌르고 목을 벤 기록만 있고 칼 이름은 나오지 않는다.',
      passive: {
        id: 'bossDamagePct', name: '청룡의 가호', stateLine: '청룡의 가호 · 무력97 통솔93',
        base: 15, step: 0.5, unit: '%', textTemplate: '우두머리 피해 +{값}%',
        effect: '우두머리 피해 +15%', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '청룡의 가호 · 무력97 통솔93',
        passiveEff: '약점 피해 +20% · 부장 관평(업적 해금)',
        baseDesc: '청룡이 적을 쫓아가는 유도 참격', passiveKey: 'atk'
      },
      codex: {
        heading: '만인의 적, 청룡언월도를 든 의형제',
        romance: '《삼국지연의》는 복숭아밭에서 유비·장비와 의형제를 맺는 도원결의로 그를 처음 내세운다. 184년 황건적을 칠 때 대흥산에서 정원지를 베고, 호뢰관에서는 장비·유비와 힘을 합쳐 여포에게 맞섰다. 서주 하비에서 조조에게 잠시 몸을 맡겼다가 세 가지 조건을 걸었고, 백마 싸움에서 안량을 벤 은혜를 갚은 뒤 다섯 관문과 여섯 장수를 지나 유비에게 돌아갔다. 적벽 싸움 뒤에는 화용도에서 패주하는 조조를 놓아주었고, 215년에는 익양에서 노숙과 단도부회를 벌였다. 219년 번성에서 우금의 군사를 물에 잠기게 하고 방덕을 베었으나, 여몽이 형주를 빼앗자 맥성으로 물러나 임저에서 아들 관평과 함께 사로잡혀 처형되었다.',
        history: '정사 《삼국지》 촉서 관우전에 따르면 자는 운장이고 하동 해량 사람이다. 유비를 평생 주군으로 섬겼으며, 조조에게 잠시 몸을 맡았을 때도 유비가 떠나자 후한 대우를 뿌리치고 돌아갔다. 백마 싸움에서 안량을 적진 한가운데서 찌르고 목을 베어 조조군을 놀라게 했다. 219년 번성을 포위해 우금을 항복받고 방덕을 베는 위세를 떨쳤지만, 서황에게 패하고 여몽에게 뒤를 빼앗긴 끝에 임저에서 아들 관평과 함께 죽었다. 연의의 도원결의·오관참육장·화용도·단도부회는 소설과 민간 전승이 더한 각색이다. 청룡언월도도 연의의 무기로, 정사에는 안량을 창으로 찌른 기록만 있고 칼 이름은 나오지 않는다.',
        firstAppearance: '《삼국지연의》 제1회',
        historicalSource: '《삼국지》 촉서 권36 관우전',
        keywords: ['도원결의', '유도 참격', '안량', '번성', '청룡언월도']
      }
    },

    {
      id: 'zhangfei', name: '장비', hanja: '張飛', courtesy: '익덕', courtesyHanja: '益德',
      kingdom: '촉', kingdomKey: 'green', order: 1, heroOrderIndex: 1, img: 'zhangfei',
      epithet: '환후',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '진행 보상', conditionId: 'stage_1-1_clear', achievementId: 'ach_stage_1_1', condition: '1-1 구간을 처음으로 마치면 받는다', source: 'D50 (진행 보상 해금) · 조건은 [제안]' },
      statBasis: { hp: 130, speed: 90, attack: 110 },
      base: {
        weapon: '장팔사모', weaponHanja: '丈八蛇矛', attack: '도탄 창', attackKind: 'bounce', attr: '물리',
        desc: '적을 맞추면 튕겨 다른 적에게 가는 도탄 창',
        feature: '앞으로 창을 날려 적을 맞히면 옆 적에게 튀어 오른다. 적이 하나뿐이면 우두머리에게 최소 1회 더 튕기도록 보정한다. 판 안 변형 8종 가운데 장팔사모를 뺀 7종이 이 창에 누적된다.',
        codeKind: 'bounce', codeAttr: '물리'
      },
      weaponNote: '장팔사모는 《삼국지연의》의 무기다. 정사에는 그가 창을 썼다고만 전하고 장팔사모라는 이름은 나오지 않는다.',
      passive: {
        id: 'knockbackCooldown', name: '호통', stateLine: '호통 · 무력98 통솔80',
        base: 8, step: -0.1, unit: '초', textTemplate: '공격을 맞으면 주변 적을 밀쳐 낸다 (다시 쓰기까지 {값}초)',
        effect: '공격을 맞으면 주변 적을 밀쳐 낸다 (다시 쓰기까지 8초)', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '호통 · 무력98 통솔80',
        passiveEff: '적을 밀쳐낸다 · 부장 장포(업적 해금)',
        baseDesc: '적을 맞추면 튕겨 다른 적에게 가는 도탄 창', passiveKey: 'knock'
      },
      codex: {
        heading: '장판교를 혼자 막아선 만인의 적',
        romance: '유비·관우와 도원결의를 맺은 뒤 황건적 토벌에 나서 대흥산에서 등무를 창으로 찔렀다. 호뢰관에서는 삼형제가 함께 여포와 맞섰고, 208년 장판파에서는 스무 기병을 거느리고 다리를 끊은 뒤 홀로 말을 세워 "나는 장익덕이다. 죽고 싶은 자는 덤벼라!" 하고 호통쳤다. 연의는 이 소리에 놀란 조조의 장수 하후걸이 말에서 떨어져 죽었다고 그린다. 213년 익주로 들어가면서 엄안을 사로잡았으나 그 의로움을 높이 사 풀어 주었고, 221년 유비가 황제에 오르자 차기장군에 봉해졌다. 그러나 오나라 정벌을 앞두고 술 취한 채 부하를 혹독하게 때린 탓에 원한을 산 장달과 범강에게 목이 잘렸다.',
        history: '정사 《삼국지》 촉서 장비전에 따르면 자는 익덕이며 탁군 사람이다. 유비와는 형제와 다름없는 친분이었고, 진수는 그를 관우와 함께 "만인의 적"이라 평했다. 장판에서 스무 기병으로 다리를 끊고 눈을 부릅뜨고 창을 짚으며 결사전을 청하자 적이 감히 다가오지 못했다는 대목은 정사에도 전한다. 다만 호통에 놀란 하후걸이 말에서 떨어졌다는 이야기는 연의의 각색이다. 215년 탕거에서 장합을 대파했고, 221년 부하 장달·범강에게 살해되었다. 장팔사모는 연의의 무기이고 정사에는 그가 창을 썼다고만 나온다.',
        firstAppearance: '《삼국지연의》 제1회',
        historicalSource: '《삼국지》 촉서 권36 장비전',
        keywords: ['도원결의', '도탄 창', '장판교', '하후걸', '장팔사모']
      }
    },

    {
      id: 'sunce', name: '손책', hanja: '孫策', courtesy: '백부', courtesyHanja: '伯符',
      kingdom: '오', kingdomKey: 'red', order: 2, heroOrderIndex: 5, img: 'sunce',
      epithet: '소패왕',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '진행 보상', conditionId: 'ach_part1_all', achievementId: 'ach_part1_all', condition: '1부 황건적 우두머리 8명을 모두 격파하면 받는다', source: 'D50 (진행 보상 해금) · 조건은 [제안]' },
      statBasis: { hp: 95, speed: 115, attack: 105 },
      base: {
        weapon: '고정도', weaponHanja: '古錠刀', attack: '확률 폭발', attackKind: 'burst', attr: '화염',
        desc: '적을 맞히면 일정 확률로 폭발한다',
        feature: '앞으로 창을 찌르듯 날려 맞은 적을 일정 확률로 폭발시켜 주변 적까지 함께 흔든다. 빠른 이동 속도로 앞을 밀고 들어가는 돌격형 기본 공격이다. 판 안 변형 8종 모두가 이 공격에 누적된다.',
        codeKind: 'trail', codeAttr: '화염'
      },
      weaponNote: '고정도는 《삼국지연의》 제5회에서 아버지 손견이 들었던 칼이다. 이 작품에서는 손책의 고유 무기로 둔다.',
      passive: {
        id: 'moveAttackPct', name: '소패왕', stateLine: '소패왕 · 무력92 통솔91',
        base: 10, step: 0.5, unit: '%', textTemplate: '이동 중 공격력 +{값}%',
        effect: '이동 중 공격력 +10%', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '소패왕 · 무력92 통솔91',
        passiveEff: '화염 피해 +20% · 부장 주유(업적 해금)',
        baseDesc: '지나간 자리에 불꽃이 남는다', passiveKey: 'fire'
      },
      codex: {
        heading: '강동을 손에 넣은 소패왕',
        romance: '《삼국지연의》 제7회에서 아버지 손견을 따라 전장에 섰고, 손견이 죽은 뒤 원술 밑에서 힘을 못 펴다가 제15회에서 아버지가 남긴 전국옥새를 원술에게 맡기고 군사 삼천과 말 오백 필을 빌려 강동으로 돌아간다. 사람들은 항우를 이른 초패왕에 빗대어 그를 소패왕이라 불렀다. 신정에서 태사자와 창과 투구를 주고받으며 싸웠고, 뒤에 사로잡은 태사자가 약속한 날에 병사를 거느리고 돌아오자 그를 부하로 받아들였다. 유요·엄백호·왕랑을 차례로 물리쳐 강동을 평정했으나, 제29회에서 도사 우길의 혼에 시달리다 스물여섯 살에 죽었다.',
        history: '정사 《삼국지》 오서 손파로토전에 따르면 자는 백부이며 손견의 장자로 175년에 태어났다. 195년 원술에게 전국옥새를 맡기고 빌린 군사로 강동에 건너가 유요와 왕랑 등을 격파하고 강동 지배의 기초를 닦았다. 200년 옛 오군 태수 허공의 문객 몇이 사냥길에 숨어 있다가 습격해 입힌 상처가 악화되어 스물여섯 살에 죽었다. 우길의 저주로 죽었다는 이야기는 배송지 주 《강표전》의 전설을 연의가 키운 것이다. 고정도는 연의에서 아버지 손견이 들었던 칼이며, 이 작품에서는 손책의 고유 무기로 둔다.',
        firstAppearance: '《삼국지연의》 제7회',
        historicalSource: '《삼국지》 오서 권46 손파로토전',
        keywords: ['소패왕', '고정도', '태사자', '강동 평정', '허공의 문객']
      }
    },

    {
      id: 'taishici', name: '태사자', hanja: '太史慈', courtesy: '자의', courtesyHanja: '子義',
      kingdom: '오', kingdomKey: 'red', order: 3, heroOrderIndex: 4, img: 'taishici',
      epithet: '신궁',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '진행 보상', conditionId: 'stage_1-2_clear', achievementId: 'ach_stage_1_2', condition: '1-2 구간을 처음으로 마치면 받는다', source: 'D50 (진행 보상 해금) · 조건은 [제안]' },
      statBasis: { hp: 90, speed: 105, attack: 110 },
      base: {
        weapon: '활', weaponHanja: '弓', attack: '여러 발 발사', docTerm: '멀티샷', attackKind: 'fan', attr: '바람',
        desc: '한 번에 여러 발의 화살을 부채꼴로 발사한다',
        feature: '한 번 공격할 때 여러 발의 화살을 부채꼴로 흩어 날린다. 방천화극[다중 연사]와 합산한 연사 수에는 상한을 둔다. 판 안 변형 8종 모두가 이 활에 누적된다.',
        codeKind: 'fan', codeAttr: '바람'
      },
      weaponNote: '활은 따로 붙은 무기 이름이 없다. 정사 《삼국지》 태사자전에 활을 잘 쏘아 활시위를 헛되이 당긴 적이 드물었다고 기록되어 있다.',
      passive: {
        id: 'projectileSpeedRangePct', name: '신궁', stateLine: '신궁 · 무력93 통솔76',
        base: 20, step: 0.5, unit: '%', textTemplate: '투사체 속도·사거리 +{값}%',
        effect: '투사체 속도·사거리 +20%', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '신궁 · 무력93 통솔76',
        passiveEff: '이동 속도 +12% · 부장 슬롯(업적 해금)',
        baseDesc: '7갈래 부채꼴 멀티샷', passiveKey: 'spd'
      },
      codex: {
        heading: '북해의 포위를 뚫고 손책과 겨룬 명궁',
        romance: '제11회에서 북해 태수 공융이 황건적 두목 관해에게 포위되자, 어머니가 공융에게 받은 은혜를 갚으려고 홀로 말을 몰아 포위를 뚫고 평원의 유비에게 구원을 청해 공융을 구하였다. 그 뒤 유요의 밑에 들어갔다가 제15회에서 정찰을 나섰다가 손책과 마주쳐, 창과 투구를 빼앗으며 오래도록 승부를 가리지 못하는 일대일 싸움을 벌였다. 유요가 패한 뒤 사로잡혔으나 손책이 결박을 풀어 주었고, 흩어진 군사를 모아 오겠다고 약속한 날에 그대로 돌아와 신의를 지켰다. 적벽 싸움 뒤에는 합비 공략에 나섰다가 장료의 복병이 쏜 화살을 맞아 그 상처로 죽었다.',
        history: '정사 《삼국지》 오서 태사자전에 따르면 자는 자의이며 청주 동래군 황현 사람으로 166년에 태어났다. 활을 잘 쏘아 활시위를 헛되이 당긴 적이 드물었다고 전한다. 공융의 포위를 뚫고 유비를 불러 구원한 일과 신정에서 손책과 일대일로 맞붙은 일은 정사에도 있다. 손책에게 귀순한 뒤에는 건창도위가 되어 유표의 조카 유반이 여러 차례 들이치는 것을 막았다. 206년 마흔한 살에 병으로 세상을 떠났고, 임종에 "대장부가 세상에 나서 일곱 자 칼을 차고 천자의 섬돌에 오르려 하였으나, 뜻을 이루지 못한 채 어찌 죽는가" 하고 탄식하였다. 합비에서 장료의 화살을 맞고 죽었다는 것은 연의가 훗날의 합비 싸움을 앞당겨 붙인 각색이다.',
        firstAppearance: '《삼국지연의》 제11회',
        historicalSource: '《삼국지》 오서 권49 태사자전',
        keywords: ['공융', '신정', '손책', '건창도위', '활']
      }
    },

    {
      id: 'zhangliao', name: '장료', hanja: '張遼', courtesy: '문원', courtesyHanja: '文遠',
      kingdom: '위', kingdomKey: 'blue', order: 4, heroOrderIndex: 3, img: 'zhangliao',
      epithet: '강후',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '진행 보상', conditionId: 'ach_kills_1000', achievementId: 'ach_kills_1000', condition: '적을 누적으로 1,000명 격파하면 받는다', source: 'D50 (진행 보상 해금) · 조건은 [제안]' },
      statBasis: { hp: 100, speed: 110, attack: 105 },
      base: {
        weapon: '장료지제', weaponHanja: '張遼之戟', attack: '직선 돌파 / 연타', attackKind: 'pierce', attr: '냉기',
        desc: '곧게 뻗는 직선 돌파와 연타',
        feature: '직선으로 곧게 뻗는 돌파 창을 연달아 내보내 앞줄을 꿰뚫는다. 직선 궤적과 부딪히는 칠성보도[벽 반사]는 쓸 수 없다. 판 안 변형 8종 가운데 칠성보도를 뺀 7종이 이 공격에 누적된다.',
        codeKind: 'laser', codeAttr: '냉기'
      },
      weaponNote: '장료지제는 이 작품에서 정한 고유 무기 이름이다. 정사와 연의에 장료의 특정 무기 이름은 없다.',
      passive: {
        id: 'killSpeedPct', name: '돌격', stateLine: '돌격 · 무력92 통솔94',
        base: 15, step: 0.5, unit: '%', textTemplate: '적을 처치하면 3초간 이동 속도 +{값}%',
        effect: '적을 처치하면 3초간 이동 속도 +15%', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '돌격 · 무력92 통솔94',
        passiveEff: '경험치 +15% · 부장 이전(업적 해금)',
        baseDesc: '곧게 뻗는 직선 돌파/연타', passiveKey: 'exp'
      },
      codex: {
        heading: '팔백으로 십만을 깬 합비의 수호장',
        romance: '제11회에서 여포의 부하로 처음 이름을 올렸고, 여포가 하비에서 패하자 제20회에서 조조에게 귀순한다. 관우가 조조에게 잠시 몸을 맡았을 때 세 가지 죄를 들어 설득하였고, 관우가 유비를 찾아 떠날 때도 끝까지 전송을 말렸다. 하북과 적벽의 여러 싸움에서 공을 세웠으며, 합비에서 손권의 큰 군세를 맞아 팔백 명으로 기습해 소요진까지 쫓았다. 연의는 태사자가 합비 공략 중에 장료의 화살을 맞아 죽은 것으로 바꾸어 놓았다. 조비가 오나라를 정벌할 때 따라갔다가 정봉의 화살을 맞아 목숨을 잃은 것으로 그려진다.',
        history: '정사 《삼국지》 위서 장료전에 따르면 자는 문원이고 안문군 마읍 사람이다. 정원·하진·동탁·여포를 거쳐 조조에게 귀순한 뒤, 207년 백랑산에서 오환을 칠 때 선봉을 맡아 답돈을 베었다. 215년 합비에서는 이전·악진과 더불어 칠천 군으로 손권의 십만 대군을 맞아, 밤에 팔백 명을 추려 새벽에 기습해 손권의 막사를 치고 소요진에서 퇴각하는 손권을 크게 쫓았다. 오나라에서는 어린아이까지 장료의 이름을 들으면 두려워했다고 한다. 222년 병으로 강도에서 죽었고 시호는 강후이며, 오자양장의 한 사람이다. 정봉의 화살을 맞아 죽었다는 것은 연의의 각색이다.',
        firstAppearance: '《삼국지연의》 제11회',
        historicalSource: '《삼국지》 위서 권17 장료전',
        keywords: ['여포', '합비', '소요진', '팔백', '오자양장']
      }
    },

    {
      id: 'xuhuang', name: '서황', hanja: '徐晃', courtesy: '공명', courtesyHanja: '公明',
      kingdom: '위', kingdomKey: 'blue', order: 5, heroOrderIndex: 2, img: 'xuhuang',
      epithet: '장후',
      grade: { tier: '출시', stars: 3, label: '출시 장수' },
      unlock: { type: '진행 보상', conditionId: 'stage_1-3_clear', achievementId: 'ach_stage_1_3', condition: '1-3 구간을 처음으로 마치면 받는다', source: 'D50 (진행 보상 해금) · 조건은 [제안]' },
      statBasis: { hp: 120, speed: 92, attack: 112 },
      base: {
        weapon: '대부', weaponHanja: '大斧', attack: '부채꼴 베기', attackKind: 'arc', attr: '물리',
        desc: '눈앞의 적을 부채꼴로 넓게 베어 낸다',
        feature: '눈앞의 적을 부채꼴로 넓게 베어 낸다. 근접 공격이라 날아가는 투사체 변형이 맞지 않아 칠성보도를 뺐고, 유도는 풀에 없다. 판 안 변형 8종 가운데 칠성보도를 뺀 7종이 이 베기에 누적된다.',
        codeKind: 'boomerang', codeAttr: '물리'
      },
      weaponNote: '대부는 《삼국지연의》에서 서황이 휘두른 큰 도끼다. 정사에 무기 이름은 없다.',
      passive: {
        id: 'weaponRangePct', name: '엄정', stateLine: '엄정 · 무력90 통솔88',
        base: 12, step: 0.5, unit: '%', textTemplate: '무기 범위 +{값}%',
        effect: '무기 범위 +12%', source: '02-generals 표 [제안]'
      },
      codeCurrent: {
        passiveName: '엄정 · 무력90 통솔88',
        passiveEff: '레벨업 시 체력 회복 · 부장 슬롯(업적 해금)',
        baseDesc: '돌아오는 도끼 부메랑', passiveKey: 'heal'
      },
      codex: {
        heading: '번성의 포위를 뚫은 장구직입의 명장',
        romance: '제14회에서 양봉의 부하로 헌제의 수레를 호송하다가 길을 막은 이락을 큰 도끼로 한 합에 베어 쓰러뜨리며 이름을 알렸다. 조조가 그 무용을 아껴 만총을 보내 불러들이자, 양봉과 한섬을 해치라는 권유를 "섬긴 주인을 시해할 수 없다"며 거절하고 조조에게 귀순하였다. 백마 싸움에서는 안량에게 밀렸고, 관도 싸움에서는 한맹이 지키던 군량 수송대를 습격해 불태웠다. 219년 번성에서 관우의 포위를 뚫고 조인을 구하여 큰 공을 세웠으며, 제94회에서는 신성의 맹달을 토벌하러 갔다가 맹달이 쏜 화살을 맞아 전사한 것으로 그려진다.',
        history: '정사 《삼국지》 위서 서황전에 따르면 자는 공명이고 사례 하동군 양현 사람이다. 처음 양봉을 따라 헌제를 호송했고 196년 조조에게 귀순하였다. 관도 싸움에서 원소의 군량 수송대를 요격해 큰 공을 세웠고, 219년 번성에서 관우를 물리쳐 포위를 풀었다. 군율이 엄정하기로 이름나 조조가 "주아부의 풍모가 있다"고 칭찬하였고, 오자양장의 한 사람으로 꼽힌다. 227년 병으로 죽어 장후의 시호를 받았다. 큰 도끼를 휘두르는 모습은 연의의 인물 묘사이며, 맹달의 화살을 맞아 전사했다는 것도 연의의 각색이다.',
        firstAppearance: '《삼국지연의》 제14회',
        historicalSource: '《삼국지》 위서 권17 서황전',
        keywords: ['양봉', '만총', '번성', '장구직입', '대부']
      }
    }
  ];

  /* ---------------------------------------------------------
     3. 장수별 성장표 만들기 (1~30단계)
     --------------------------------------------------------- */
  function buildGeneral(raw) {
    var g = {};
    for (var k in raw) {
      if (Object.prototype.hasOwnProperty.call(raw, k)) g[k] = raw[k];
    }

    var a1 = Math.round(PLAYER_BASE.attack * raw.statBasis.attack / 100);
    var h1 = Math.round(PLAYER_BASE.hp * raw.statBasis.hp / 100);
    var s1 = Math.round(PLAYER_BASE.speed * raw.statBasis.speed / 100);

    var levels = [];
    for (var lv = 1; lv <= MAX_LEVEL; lv++) {
      var m = growthMul(lv);
      var pv = passiveValueAt(raw, lv);
      levels.push({
        lv: lv,
        stage: lv === 1 ? GROWTH.tierLabels.lv1 : (lv <= PART1_CAP ? GROWTH.tierLabels.part1 : GROWTH.tierLabels.extended),
        inPart1: lv <= PART1_CAP,
        attack: Math.round(a1 * m),
        hp: Math.round(h1 * m),
        passiveValue: pv,
        passiveText: passiveTextAt(raw, lv),
        nextGold: lv < PART1_CAP ? UPGRADE_GOLD_08[lv - 1] : null
      });
    }

    g.baseStats = {
      attack: a1, hp: h1, speed: s1,
      basis: raw.statBasis,
      formula: '1단계 공격력 = 220 × 공 ÷ 100, 1단계 체력 = 1200 × 체 ÷ 100, 이동속도 = 250 × 속 ÷ 100. 문서 02의 기준 수치 [제안, 기준 100], 기본값 220·1200·250 기준.'
    };

    g.growth = {
      maxLevel: MAX_LEVEL,
      part1Cap: PART1_CAP,
      activeCap: {
        lv: PART1_CAP,
        attack: levels[PART1_CAP - 1].attack,
        hp: levels[PART1_CAP - 1].hp,
        passiveValue: levels[PART1_CAP - 1].passiveValue,
        passiveText: levels[PART1_CAP - 1].passiveText
      },
      max: {
        lv: MAX_LEVEL,
        attack: levels[MAX_LEVEL - 1].attack,
        hp: levels[MAX_LEVEL - 1].hp,
        passiveValue: levels[MAX_LEVEL - 1].passiveValue,
        passiveText: levels[MAX_LEVEL - 1].passiveText
      },
      levels: levels
    };

    var rule = VARIANT_RULES[raw.name];
    var allowed = [];
    var allowedNames = [];
    var excluded = {};
    for (var i = 0; i < (rule.excludedIds || []).length; i++) excluded[rule.excludedIds[i]] = true;
    for (var j = 0; j < VARIANT_POOL.length; j++) {
      var v = VARIANT_POOL[j];
      if (!excluded[v.id]) { allowed.push(v.id); allowedNames.push(v.name); }
    }
    g.variantRule = {
      excludedIds: rule.excludedIds.slice(),
      excludedNames: rule.excludedNames.slice(),
      notInPool: rule.notInPool.slice(),
      allowedIds: allowed,
      allowedNames: allowedNames,
      specialRule: rule.specialRule || null,
      note: rule.note
    };

    return g;
  }

  var GENERALS = RAW_GENERALS.map(buildGeneral);
  var GENERAL_BY_NAME = {};
  GENERALS.forEach(function (g) { GENERAL_BY_NAME[g.name] = g; });

  function growthAt(name, lv) {
    var g = GENERAL_BY_NAME[name];
    if (!g) return null;
    if (lv == null) lv = 1;
    lv = Number(lv);
    if (!(lv >= 1 && lv <= MAX_LEVEL)) return null;
    return g.growth.levels[Math.round(lv) - 1];
  }

  function growthTable(name) {
    var g = GENERAL_BY_NAME[name];
    return g ? g.growth.levels : null;
  }

  /* ---------------------------------------------------------
     3-2. 추후 추가 확정 메인 장수 12명 · 보류 3명 (사장님 확정 2026-12-19)
        - 기존 출시 6장수(관우·장비·손책·태사자·장료·서황)와 합쳐 세력별 6명씩 총 18명 체제
        - 촉 4명: 조운·황충·마초·위연 / 오 4명: 주유·육손·여몽·감녕 / 위 4명: 하후돈·하후연·장합·조인
        - 보류 3명: 강유·방덕·황개 (등장 여부 미정)
        - 확정은 명단과 세력뿐이다. 능력치·고유 공격·해금 조건·에셋은 아직 정하지 않았다.
     --------------------------------------------------------- */
  var FUTURE_GENERAL_CONFIRMED = [
    { id: 'zhaoyun',    name: '조운',   courtesy: '자룡', courtesyHanja: '子龍', kingdom: '촉', status: '확정', note: '부장 [제안]에서 메인 장수로 승격. 184년 황건적 시점에는 아직 등장하지 않는다(07-story-history §5 D3 원칙).' },
    { id: 'huangzhong', name: '황충',   courtesy: '한승', courtesyHanja: '漢升', kingdom: '촉', status: '확정', note: '부장 [제안]에서 메인 장수로 승격.' },
    { id: 'machao',     name: '마초',   courtesy: '맹기', courtesyHanja: '孟起', kingdom: '촉', status: '확정', note: '02-generals 출시 후 후보(3부)에 이름이 있던 장수.' },
    { id: 'weiyan',     name: '위연',   courtesy: '문장', courtesyHanja: '文長', kingdom: '촉', status: '확정', note: '이번에 새로 확정 추가된 촉 장수.' },
    { id: 'zhouyu',     name: '주유',   courtesy: '공근', courtesyHanja: '公瑾', kingdom: '오', status: '확정', note: 'game.js 손책 문구에 부장 주유(업적 해금)로 이름이 있던 인물.' },
    { id: 'luxun',      name: '육손',   courtesy: '백언', courtesyHanja: '伯言', kingdom: '오', status: '확정', note: '이번에 새로 확정 추가된 오 장수.' },
    { id: 'lumeng',     name: '여몽',   courtesy: '자명', courtesyHanja: '子明', kingdom: '오', status: '확정', note: '이번에 새로 확정 추가된 오 장수.' },
    { id: 'ganning',    name: '감녕',   courtesy: '흥패', courtesyHanja: '興霸', kingdom: '오', status: '확정', note: '02-generals 출시 후 후보(2부)에 이름이 있던 장수.' },
    { id: 'xiahoudun',  name: '하후돈', courtesy: '원양', courtesyHanja: '元讓', kingdom: '위', status: '확정', note: '02-generals 출시 후 후보(2부)에 이름이 있던 장수.' },
    { id: 'xiahouyuan', name: '하후연', courtesy: '묘재', courtesyHanja: '妙才', kingdom: '위', status: '확정', note: '이번에 새로 확정 추가된 위 장수.' },
    { id: 'zhanghe',    name: '장합',   courtesy: '준예', courtesyHanja: '儁乂', kingdom: '위', status: '확정', note: '02-generals 출시 후 후보(3부)에 이름이 있던 장수.' },
    { id: 'caoren',     name: '조인',   courtesy: '자효', courtesyHanja: '子孝', kingdom: '위', status: '확정', note: '이번에 새로 확정 추가된 위 장수.' }
  ];
  var FUTURE_GENERAL_PENDING = [
    { id: 'jiangwei', name: '강유', courtesy: '백약', courtesyHanja: '伯約', kingdom: '촉', status: '보류', note: '등장 여부 미정 — 사장님 보류 목록.' },
    { id: 'pangde',   name: '방덕', courtesy: '영명', courtesyHanja: '令明', kingdom: '위', status: '보류', note: '등장 여부 미정 — 사장님 보류 목록.' },
    { id: 'huanggai', name: '황개', courtesy: '공복', courtesyHanja: '公覆', kingdom: '오', status: '보류', note: '등장 여부 미정 — 사장님 보류 목록. 02-generals 출시 후 후보(3부)에 이름이 있었다.' }
  ];
  function buildFutureGeneral(row) {
    var g = {};
    for (var k in row) if (Object.prototype.hasOwnProperty.call(row, k)) g[k] = row[k];
    g.unlock = null;
    g.specStatus = '명단 확정 — 능력치·고유 공격·해금 조건 미정';
    g.basis = '사장님 확정 2026-12-19';
    return g;
  }
  var FUTURE_GENERALS_CONFIRMED = FUTURE_GENERAL_CONFIRMED.map(buildFutureGeneral);
  var FUTURE_GENERALS_PENDING = FUTURE_GENERAL_PENDING.map(buildFutureGeneral);
  var FUTURE_GENERALS_BY_KINGDOM = { '촉': [], '오': [], '위': [] };
  var FUTURE_GENERAL_BY_NAME = {};
  FUTURE_GENERALS_CONFIRMED.concat(FUTURE_GENERALS_PENDING).forEach(function (g) {
    if (FUTURE_GENERALS_BY_KINGDOM[g.kingdom]) FUTURE_GENERALS_BY_KINGDOM[g.kingdom].push(g);
    FUTURE_GENERAL_BY_NAME[g.name] = g;
  });
  var FUTURE_GENERALS = {
    basis: '사장님 확정 2026-12-19 — 기존 출시 6장수와 합쳐 세력별 6명씩 총 18명 체제',
    note: '확정 12명의 명단과 세력만 정해졌다. 능력치·고유 공격·해금 조건·에셋은 아직 정하지 않았다.',
    confirmed: FUTURE_GENERALS_CONFIRMED,
    pending: FUTURE_GENERALS_PENDING,
    byKingdom: FUTURE_GENERALS_BY_KINGDOM,
    byName: FUTURE_GENERAL_BY_NAME,
    counts: {
      launch: GENERALS.length,
      confirmed: FUTURE_GENERALS_CONFIRMED.length,
      pending: FUTURE_GENERALS_PENDING.length,
      totalWithLaunch: GENERALS.length + FUTURE_GENERALS_CONFIRMED.length
    }
  };

  /* ---------------------------------------------------------
     4. 일일/누적 업적과 비취 수급 (D49)
        - 비취 업적 지급: 단계마다 20~100비취 (05-progression §6 [제안] 범위)
        - 비취 일일 광고: 1회 10비취, 하루 최대 5회 = 50비취 (05-progression §6 [제안])
        - 업적 조건·이름·배분은 문서에 표가 없어 이 모듈의 [제안]이다.
     --------------------------------------------------------- */
  var DAILY_ACHIEVEMENTS = [
    {
      id: 'daily_clear', name: '하루 첫 승리', desc: '오늘 처음으로 한 구간을 마친다',
      target: 1, unit: '회', condition: { type: 'dailyStageClear', count: 1 },
      reward: { jade: 20 }, reset: '매일', status: '제안', source: '05-progression §6 업적 비취 20~100 범위 [제안]'
    },
    {
      id: 'daily_kills', name: '오늘의 전장 정리', desc: '오늘 적을 500명 격파한다',
      target: 500, unit: '명', condition: { type: 'dailyKills', count: 500 },
      reward: { jade: 20 }, reset: '매일', status: '제안', source: '05-progression §6 업적 비취 20~100 범위 [제안]'
    },
    {
      id: 'daily_boss', name: '오늘의 우두머리 사냥', desc: '오늘 우두머리 1명을 격파한다',
      target: 1, unit: '명', condition: { type: 'dailyBossKill', count: 1 },
      reward: { jade: 20 }, reset: '매일', status: '제안', source: '05-progression §6 업적 비취 20~100 범위 [제안]'
    }
  ];

  var CUMULATIVE_GROUPS = [
    {
      id: 'story', name: '연의 행보',
      items: [
        { id: 'ach_first_clear', name: '첫 승리', desc: '어느 구간이든 처음으로 한 구간을 마친다', target: 1, unit: '회', condition: { type: 'stageClearTotal', count: 1 }, reward: { jade: 20 } },
        { id: 'ach_stage_1_1', name: '대흥산을 넘다', desc: '1-1 구간을 처음으로 마친다', target: 1, unit: '회', condition: { type: 'stageFirstClear', stage: '1-1' }, reward: { jade: 30, unlockGeneral: '장비' } },
        { id: 'ach_stage_1_2', name: '불씨를 끄다', desc: '1-2 구간을 처음으로 마친다', target: 1, unit: '회', condition: { type: 'stageFirstClear', stage: '1-2' }, reward: { jade: 40, unlockGeneral: '태사자' } },
        { id: 'ach_stage_1_3', name: '창천은 죽었다', desc: '1-3 구간을 처음으로 마치고 장각을 격파한다', target: 1, unit: '회', condition: { type: 'stageFirstClear', stage: '1-3' }, reward: { jade: 50, unlockGeneral: '서황' } },
        { id: 'ach_part1_all', name: '황건의 하늘을 꺾은 자', desc: '1부 황건적 우두머리 8명을 모두 격파한다', target: 8, unit: '명', condition: { type: 'bossUniqueKills', part: '1부', count: 8 }, reward: { jade: 100, unlockGeneral: '손책' } },
        { id: 'ach_dongtak_clear', name: '낙양의 불꽃을 끄다', desc: '동탁 토벌 구간을 처음으로 마치고 동탁을 격파한다', target: 1, unit: '회', condition: { type: 'stageFirstClear', stage: '2-1' }, reward: { jade: 100 } }
      ]
    },
    {
      id: 'combat', name: '전투',
      items: [
        { id: 'ach_kills_100', name: '백 명 베기', desc: '적을 누적으로 100명 격파한다', target: 100, unit: '명', condition: { type: 'killsTotal', count: 100 }, reward: { jade: 20 } },
        { id: 'ach_kills_1000', name: '천 명 베기', desc: '적을 누적으로 1,000명 격파한다', target: 1000, unit: '명', condition: { type: 'killsTotal', count: 1000 }, reward: { jade: 50, unlockGeneral: '장료' } },
        { id: 'ach_kills_5000', name: '오천 명 베기', desc: '적을 누적으로 5,000명 격파한다', target: 5000, unit: '명', condition: { type: 'killsTotal', count: 5000 }, reward: { jade: 100 } },
        { id: 'ach_boss_10', name: '우두머리 열 명', desc: '우두머리를 누적으로 10명 격파한다', target: 10, unit: '명', condition: { type: 'bossKillsTotal', count: 10 }, reward: { jade: 30 } },
        { id: 'ach_boss_100', name: '우두머리 백 명', desc: '우두머리를 누적으로 100명 격파한다', target: 100, unit: '명', condition: { type: 'bossKillsTotal', count: 100 }, reward: { jade: 100 } },
        { id: 'ach_perfect_clear', name: '무피격 승리', desc: '공격을 한 번도 맞지 않고 한 구간을 마친다', target: 1, unit: '회', condition: { type: 'noHitStageClear', count: 1 }, reward: { jade: 80 } }
      ]
    },
    {
      id: 'growth', name: '성장',
      items: [
        { id: 'ach_upgrade_1', name: '첫 강화', desc: '고유 공격을 처음으로 1번 강화한다', target: 1, unit: '회', condition: { type: 'uniqueAttackUpgradeTotal', count: 1 }, reward: { jade: 20 } },
        { id: 'ach_upgrade_10', name: '고유 공격 10단계', desc: '고유 공격을 10단계까지 올린다', target: 10, unit: '단계', condition: { type: 'uniqueAttackMaxLevel', level: 10 }, reward: { jade: 100 } },
        { id: 'ach_armor_5', name: '방어구 다섯 단계', desc: '방어구 하나를 다섯 단계까지 강화한다', target: 5, unit: '단계', condition: { type: 'armorMaxEnhance', level: 5 }, reward: { jade: 50 } },
        { id: 'ach_armor_10', name: '방어구 열 단계', desc: '방어구 하나를 열 단계까지 강화한다', target: 10, unit: '단계', condition: { type: 'armorMaxEnhance', level: 10 }, reward: { jade: 100 } },
        { id: 'ach_all_generals', name: '여섯 장수 모두', desc: '출시 장수 6명을 모두 해금한다', target: 6, unit: '명', condition: { type: 'generalsUnlocked', count: 6 }, reward: { jade: 100 } }
      ]
    },
    {
      id: 'collection', name: '수집',
      items: [
        { id: 'ach_codex_first', name: '첫 도감 등록', desc: '도감에 첫 항목을 등록한다', target: 1, unit: '개', condition: { type: 'codexEntries', count: 1 }, reward: { jade: 20 } },
        { id: 'ach_codex_part1', name: '황건 도감 완성', desc: '1부 황건적 우두머리 8명을 도감에 모두 등록한다', target: 8, unit: '명', condition: { type: 'codexPart', part: '1부', count: 8 }, reward: { jade: 80 } },
        { id: 'ach_chest_10', name: '비취 상자 열 번', desc: '비취 상자를 10회 개봉한다', target: 10, unit: '회', condition: { type: 'jadeChestOpened', count: 10 }, reward: { jade: 40 } },
        { id: 'ach_sub_first', name: '첫 부장', desc: '부장 한 명을 해금한다', target: 1, unit: '명', condition: { type: 'subGeneralsUnlocked', count: 1 }, reward: { jade: 30 } }
      ]
    }
  ];

  // 누적 업적 평탄화
  var CUMULATIVE_ACHIEVEMENTS = [];
  var CUMULATIVE_GROUPS_OUT = [];
  var CUMULATIVE_JADE_TOTAL = 0;
  var CUMULATIVE_BY_CATEGORY = {};
  for (var gi = 0; gi < CUMULATIVE_GROUPS.length; gi++) {
    var grp = CUMULATIVE_GROUPS[gi];
    var items = [];
    var catJade = 0;
    for (var ii = 0; ii < grp.items.length; ii++) {
      var it = grp.items[ii];
      it.category = grp.id;
      it.categoryName = grp.name;
      it.status = '제안';
      it.source = '05-progression §6 업적 비취 20~100 범위 [제안]';
      CUMULATIVE_ACHIEVEMENTS.push(it);
      items.push(it);
      catJade += it.reward.jade;
      CUMULATIVE_JADE_TOTAL += it.reward.jade;
    }
    CUMULATIVE_GROUPS_OUT.push({ id: grp.id, name: grp.name, items: items, jadeTotal: catJade });
    CUMULATIVE_BY_CATEGORY[grp.id] = { name: grp.name, count: items.length, jadeTotal: catJade };
  }

  var DAILY_JADE_TOTAL = 0;
  for (var di = 0; di < DAILY_ACHIEVEMENTS.length; di++) DAILY_JADE_TOTAL += DAILY_ACHIEVEMENTS[di].reward.jade;

  // 장수 해금 연결표 (D50 진행 보상)
  var GENERAL_UNLOCK_MAP = [];
  GENERALS.forEach(function (g) {
    var link = { general: g.name, kingdom: g.kingdom, type: g.unlock.type, achievementId: g.unlock.achievementId, condition: g.unlock.condition };
    if (g.unlock.achievementId) {
      for (var i = 0; i < CUMULATIVE_ACHIEVEMENTS.length; i++) {
        if (CUMULATIVE_ACHIEVEMENTS[i].id === g.unlock.achievementId) {
          link.achievementName = CUMULATIVE_ACHIEVEMENTS[i].name;
          link.achievementJade = CUMULATIVE_ACHIEVEMENTS[i].reward.jade;
          break;
        }
      }
    }
    GENERAL_UNLOCK_MAP.push(link);
  });

  var JADE_SUPPLY = {
    currency: '비취',
    rule: '현금 결제는 비취 충전만 할 수 있고, 상점 상품은 비취로 산다. 일일 광고와 업적으로 비취를 계속 지급해 돈을 쓰지 않는 수급 경로를 둔다.',
    cash: {
      id: 'charge', name: '비취 충전', note: '현금으로 비취만 충전한다(D49). 현재 game.js 상점의 비취 충전 카드 2종.',
      packs: [
        { id: 'jade_pouch', name: '비취 주머니', priceKrw: 1500, jade: null, note: '지급 비취 수량은 문서와 현재 상점 화면에 없다 — 확인 필요', source: 'game.js 상점 비취 충전 카드' },
        { id: 'jade_box', name: '비취 상자', priceKrw: 6000, jade: null, note: '지급 비취 수량은 문서와 현재 상점 화면에 없다 — 확인 필요', source: 'game.js 상점 비취 충전 카드' }
      ]
    },
    freeSources: [
      {
        id: 'dailyAd', name: '매일 광고', kind: '일일', unitJade: 10, maxPerDay: 5, dailyMax: 50,
        source: '05-progression §6 [제안]: 광고 1회 10비취, 하루 최대 5회',
        legacy: '옛 문서 08의 옛 재화 표: 로비 보급 광고 1회 5, 하루 3회 = 하루 15'
      },
      {
        id: 'dailyAchievement', name: '일일 업적', kind: '일일', count: DAILY_ACHIEVEMENTS.length, jadeEach: 20, dailyMax: DAILY_JADE_TOTAL,
        source: '이 모듈 [제안] — 05-progression §6의 업적 단계당 20~100비취 범위 안'
      },
      {
        id: 'cumulativeAchievement', name: '누적 업적', kind: '누적', count: CUMULATIVE_ACHIEVEMENTS.length, totalJade: CUMULATIVE_JADE_TOTAL, rangePerTier: [20, 100],
        source: '이 모듈 [제안] — 05-progression §6의 업적 단계당 20~100비취 범위 안'
      }
    ],
    uses: [
      { id: 'jadeChest', name: '비취 상자', docPrice: { single: 100, ten: 900 }, codePrice: { single: 200, ten: 1800 }, note: '문서 05는 비취 상자 100·900비취, 현재 상점 버튼은 200·1,800비취다. 장비 자료와 같은 차이다.' },
      { id: 'shopItems', name: '상점 상품', note: '상점 상품은 비취로 산다. 현재 상점 화면의 오늘의 특가에 옥패 50비취가 있다.' }
    ],
    dailyFreeTotal: {
      ad: 50,
      dailyAchievements: DAILY_JADE_TOTAL,
      total: 50 + DAILY_JADE_TOTAL,
      chestPaceDoc: '하루 무과금 비취 110 = 문서 기준 비취 상자 1회(100비취)에 하루 10비취가 남는다.',
      chestPaceCode: '현재 상점 화면(1회 200비취) 기준으로는 이틀에 1회꼴이다.',
      status: '제안'
    },
    gold: {
      note: '비취와 따로 금화는 판 안·구간·일일 임무에서 얻는다. 비취는 현금 충전과 무과금 광고·업적으로만 얻는다.',
      stageClearRange: [300, 500],
      dailyMissionsTotal: 1000,
      source: '05-progression §6 [제안]',
      legacy08: '구 08 문서: 일일 임무 약 200금화, 로비 보급 광고 1회 100금화(하루 3회), 하루 평균 800~1,200금화'
    },
    legacyDiamond: {
      note: '결정 49 이전 문서 08의 옛 재화 표. 결정 49로 옛 재화가 비취로 바뀌었다.',
      dailyMissions: 10, achievementRange: [20, 50], lobbyAdPerDay: { each: 5, times: 3 }, dailyAverage: [25, 40],
      chestPrice: { single: 50, ten: 450 }
    }
  };

  var ACHIEVEMENTS = {
    version: 1,
    updated: '2026-12-19',
    meta: {
      textRule: '화면에 보이는 업적 이름과 설명에는 영어·외래어를 쓰지 않는다.',
      dailyResetNote: '초기화 시각은 문서에 없다 — 하루 한 번으로만 적고 시각은 확인 필요.',
      jadeRangePerTier: [20, 100],
      dailyCount: DAILY_ACHIEVEMENTS.length,
      cumulativeCount: CUMULATIVE_ACHIEVEMENTS.length
    },
    daily: DAILY_ACHIEVEMENTS,
    cumulative: CUMULATIVE_ACHIEVEMENTS,
    cumulativeGroups: CUMULATIVE_GROUPS_OUT,
    generalUnlockMap: GENERAL_UNLOCK_MAP,
    summary: {
      dailyCount: DAILY_ACHIEVEMENTS.length,
      dailyJadeTotal: DAILY_JADE_TOTAL,
      cumulativeCount: CUMULATIVE_ACHIEVEMENTS.length,
      cumulativeJadeTotal: CUMULATIVE_JADE_TOTAL,
      cumulativeByCategory: CUMULATIVE_BY_CATEGORY,
      adDailyJade: 50,
      dailyFreeJadeTotal: 50 + DAILY_JADE_TOTAL,
      allTimeFreeJadeTotal: CUMULATIVE_JADE_TOTAL + 50 + DAILY_JADE_TOTAL
    },
    jadeSupply: JADE_SUPPLY,
    byId: (function () {
      var map = {};
      DAILY_ACHIEVEMENTS.forEach(function (a) { map[a.id] = a; });
      CUMULATIVE_ACHIEVEMENTS.forEach(function (a) { map[a.id] = a; });
      return map;
    })(),
    generalUnlock: function (name) {
      for (var i = 0; i < GENERAL_UNLOCK_MAP.length; i++) if (GENERAL_UNLOCK_MAP[i].general === name) return GENERAL_UNLOCK_MAP[i];
      return null;
    }
  };

  /* ---------------------------------------------------------
     5. 연의 1부~10부 마스터 로드맵 (07-story-history.md 기반)
     --------------------------------------------------------- */
  var ROADMAP_PARTS = [
    {
      id: 'part1', no: 1, span: '184', era: '184년', title: '황건적의 난',
      stagePlan: '황건적 우두머리 8명 · 3구간', stagePlanType: '확정', status: '확정',
      stages: [
        { id: '1-1', name: '대흥산의 첫 칼', difficulty: '강', bosses: ['정원지', '배원소', '장만성'], waves: { 5: '정원지', 10: '배원소', 15: '장만성' } },
        { id: '1-2', name: '꺼지지 않는 불씨', difficulty: '약', bosses: ['파재', '한충'], waves: { 5: '파재', 10: '한충', 15: '한충' }, note: '우두머리가 둘뿐이라 15웨이브는 한충이 결전 형태로 다시 나온다.' },
        { id: '1-3', name: '창천은 죽었다', difficulty: '강', bosses: ['장보', '장량', '장각'], waves: { 5: '장보', 10: '장량', 15: '장각' } }
      ],
      flow: ['1-1 정원지·배원소·장만성', '1-2 파재·한충', '1-3 장보·장량·장각'],
      climax: { title: '장각 처치', where: '1-3', desc: '태평도 교주 장각을 꺾어 황건적의 하늘을 무너뜨린다.' },
      unlock: [{ name: '태평요술서', condition: '장각 격파', source: 'D26·D11' }],
      bossPool: ['정원지', '배원소', '장만성', '파재', '한충', '장보', '장량', '장각'],
      bossCount: 8,
      notes: ['문서 07의 2-1절은 장량·장보 순으로 적었지만, 결정 46과 3절 표, 이야기 대사 자료는 장보 → 장량 → 장각 순이다. 이 자료는 그 순을 따른다.'],
      source: '07-story-history §1·§2·§3, D46'
    },
    {
      id: 'part2', no: 2, span: '192~199', era: '192~199년', title: '군웅할거와 비장군',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['이각·곽사 장안 난전', '서주 공방', '원술 칭제·수춘 토벌'],
      climax: { title: '여포전 · 하비 백문루', where: '', desc: '하비 백문루에서 여포를 꺾는다.' },
      unlock: [{ name: '방천화극', condition: '(구) 여포 격파', source: 'D11 → D50 개정', status: '결정 50으로 여포 우두머리 해금이 폐기되어 방천화극은 기본 변형 8종으로 남는다. 추후 해금은 구간·업적 진행 보상으로 다시 설계한다.' }],
      bossPool: ['이각', '곽사', '우보', '장제', '번조', '기령', '장훈', '원술', '여포'],
      notes: ['서주 학살(193~194)은 2부 초반에 이각·곽사와 함께 배치한다(§5-3).'],
      source: '07-story-history §3·§4·§5-3'
    },
    {
      id: 'part3', no: 3, span: '197~200', era: '197~200년', title: '하북의 패권',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['완성 전투(장수전)', '서주 탈출·오관참육장', '백마·연진'],
      climax: { title: '관도대전', where: '', desc: '중원 패권의 분수령.' },
      unlock: [],
      bossPool: ['장수', '가후', '안량', '문추', '장합', '원소'],
      notes: ['3부 앞은 완성 전투(197년) → 오관참육장(200년)으로 이어 연대 역행을 없앴다.'],
      source: '07-story-history §3·§4·§5-3'
    },
    {
      id: 'part4', no: 4, span: '195~208', era: '195~208년', title: '강동과 형주',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['강동 평정(손책)', '신야·박망파'],
      climax: { title: '장판파', where: '', desc: '유비군이 남하한다.' },
      unlock: [],
      bossPool: ['유요', '엄백호', '왕랑', '태사자', '하후돈', '조인', '문빙', '조순', '조조'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part5', no: 5, span: '208', era: '208년', title: '천하삼분의 분수령',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['강하·삼강구 전초', '연환계·화공 전선'],
      climax: { title: '적벽대전', where: '', desc: '조조의 남하를 막아낸다.' },
      unlock: [],
      bossPool: ['채모', '장윤', '장료', '서황', '조조'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part6', no: 6, span: '208~214', era: '208~214년', title: '서량과 익주',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['형남 4군 평정', '동관·위수(마초전)', '부수관'],
      climax: { title: '익주 입촉', where: '', desc: '촉한 건국의 기반을 닦는다.' },
      unlock: [],
      bossPool: ['한현', '형도영', '마초', '한수', '방덕', '장임', '유괴'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part7', no: 7, span: '215~219', era: '215~219년', title: '삼국 격돌',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['합비 공방전(장료)', '유수구·강하', '한수 전선'],
      climax: { title: '한중 정군산', where: '', desc: '조조와 유비의 정면 승부.' },
      unlock: [],
      bossPool: ['장료', '악진', '이전', '진무', '서성', '하후연', '장합', '조조'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part8', no: 8, span: '219~222', era: '219~222년', title: '형주와 동오',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['번성 공방전(수공)', '맥성 포위'],
      climax: { title: '이릉대전', where: '', desc: '형주 상실과 동오 결전.' },
      unlock: [],
      bossPool: ['조인', '우금', '방덕', '여몽', '반장', '주연', '육손', '감녕'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part9', no: 9, span: '225~228', era: '225~228년', title: '남만과 1차 북벌',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['남만 7종(칠종칠금)', '천수·안정(강유)'],
      climax: { title: '가정 결전', where: '', desc: '제갈량의 남정과 1차 북벌.' },
      unlock: [],
      bossPool: ['맹획', '축융', '올돌골', '강유', '장합', '사마의'],
      notes: [],
      source: '07-story-history §3·§4'
    },
    {
      id: 'part10', no: 10, span: '228~234+', era: '228~234년 이후', title: '최후의 북벌',
      stagePlan: '유동', stagePlanType: '유동', status: '로드맵',
      flow: ['기산·진창(학소)', '상방곡'],
      climax: { title: '오장원', where: '', desc: '제갈량이 오장원에서 눈을 감는다.' },
      unlock: [],
      bossPool: ['학소', '왕쌍', '사마의', '사마사', '사마소', '곽회'],
      notes: ['이후 11부+에서 강유의 북벌과 삼국통일로 확장한다.'],
      source: '07-story-history §3·§4'
    }
  ];

  var ROADMAP_INTERLUDE = [
    {
      id: 'interlude_sipsangsi', era: '189년', title: '십상시의 난',
      movedFrom: '1부', status: '구간 번호 확인 필요',
      placement: '결정 46으로 1부에서 빠졌다. 문서 07의 3절 부별 표에는 부 번호가 비어 있어 어느 부 앞에 둘지 확인이 필요하다. 연대 순서로는 2부 앞(189년)이 자연스럽다.',
      entryLine: '영제 사후 황궁을 장악한 환관들이 검을 빼 들며 낙양이 피로 물든다.',
      bosses: [
        { name: '건석', role: '서원교위 · 무관형 환관', desc: '군권을 쥔 환관. 대장군 하진 암살을 꾀한 첫 번째 핵심 우두머리(189년 하진·곽승에게 처형).' },
        { name: '장양', role: '십상시 수장 · 십상시 최종 우두머리', desc: '영제가 아버지라 부른 환관 우두머리. 하진 암살 뒤 소제를 데리고 달아나다 황하에 몸을 던졌다.' }
      ],
      bossPool: ['건석', '장양'],
      note: '조충·단규·곽승·봉서 등은 호위 정예나 도감 서사로 압축한다. 《후한서》 12인과 《삼국지연의》 10인의 명단 차이는 문서 07의 2-2절 참고.',
      source: '07-story-history §2-2'
    },
    {
      id: 'interlude_dongtak', era: '190~192년', title: '동탁 토벌 · 반동탁 연합',
      movedFrom: '1부', status: '구간 번호 확인 필요',
      placement: '결정 46으로 1부에서 빠졌다. 이야기 대사 자료에 2-1(동탁전) 구간으로 먼저 들어가 있다.',
      storyStageId: '2-1',
      entryLine: '낙양을 불태우고 폭정을 일삼는 동탁을 치기 위해 18로 제후가 모였다.',
      bosses: [
        { name: '화웅', role: '사수관 맹장', desc: '사수관을 지키며 연합군 선봉을 격파한 맹장(관우에게 패사).' },
        { name: '서영', role: '형양 매복 장수', desc: '낙양 방화와 장안 천도 뒤 추격하던 조조군을 형양 매복으로 대파한 서량 맹장.' },
        { name: '동탁', role: '이후 부의 절정 우두머리', desc: '장안 폭정의 원흉. 플레이어가 직접 처치하며 격파 시 적토마 해금.' }
      ],
      bossPool: ['화웅', '서영', '동탁'],
      climax: { title: '동탁 처치', desc: '장안 폭정의 원흉 동탁을 플레이어가 직접 처치한다.' },
      unlock: [{ name: '적토마', condition: '동탁 격파', source: 'D11·07 §2-3', status: '결정 50의 진행 보상 재설계 대상인지 확인 필요' }],
      note: '연의 순서(결정 8): 화웅(사수관) → 서영(형양) → 동탁. 호뢰관 여포를 버티기 우두머리로 넣는 안(미결 4)은 아직 결정되지 않았다.',
      source: '07-story-history §2-3·§5-2'
    }
  ];

  var ROADMAP = {
    title: '연의 1부~10부 마스터 로드맵',
    rules: [
      '역사 순서와 장수 선택은 분리한다. 어느 장수로 시작해도 이야기는 184년 황건적의 난부터 간다.',
      '실제 시간 흐름대로 전개하고, 각 부의 가장 큰 사건을 그 부의 마지막에 둔다.',
      '부마다 3구간·우두머리 3명 고정 구조는 폐기하고, 사건 비중에 따라 유동 편성한다.',
      '전투 중에는 글이 뜨지 않는다. 이야기는 구간 시작 1문장, 우두머리 등장 띠 1줄, 카드 1줄, 결과 화면 1줄, 도감 상세에서만 보여준다.'
    ],
    partCount: ROADMAP_PARTS.length,
    parts: ROADMAP_PARTS,
    interlude: ROADMAP_INTERLUDE,
    after: { title: '11부+ 확장', desc: '강유의 북벌과 삼국통일.' },
    part: function (no) {
      for (var i = 0; i < ROADMAP_PARTS.length; i++) if (ROADMAP_PARTS[i].no === Number(no)) return ROADMAP_PARTS[i];
      return null;
    },
    partById: function (id) {
      for (var i = 0; i < ROADMAP_PARTS.length; i++) if (ROADMAP_PARTS[i].id === id) return ROADMAP_PARTS[i];
      return null;
    }
  };

  /* ---------------------------------------------------------
     6. 문서와 코드가 다른 부분 (확인 필요)
     --------------------------------------------------------- */
  var DOC_VS_CODE = [
    '요청서에는 02-characters.md로 적혀 있지만 저장소의 실제 문서는 docs/design/spec/02-generals.md다.',
    '고유 특성: 02-generals 표는 [제안]이고 game.js GENERALS의 passiveEff 문구와 다르다(관우: 우두머리 피해 +15% ↔ 약점 피해 +20%, 장비: 맞으면 주변 적 밀치기 ↔ 적을 밀쳐낸다, 손책: 이동 중 공격력 +10% ↔ 화염 피해 +20%, 태사자: 투사체 속도·사거리 +20% ↔ 이동 속도 +12%, 장료: 처치 시 3초간 속도 +15% ↔ 경험치 +15%, 서황: 무기 범위 +12% ↔ 레벨업 시 체력 회복). 이 모듈은 문서 02를 기준으로 하고, 현재 코드 문구는 각 장수의 codeCurrent.passiveEff에 남겼다.',
    '고유 공격 이름·효과: D39·03-weapons를 기준으로 했다. game.js의 일부 base.desc(손책 "지나간 자리에 불꽃이 남는다", 태사자 "7갈래 부채꼴 멀티샷", 서황 "돌아오는 도끼 부메랑")·kind(trail·fan·boomerang)와 차이가 있다. 현재 코드 값은 codeCurrent에 있다.',
    '성장 단계: 05-progression·08-monetization의 1부 상한은 고유 공격 10단계다. 요청서의 1~30단계 표에 맞춰 1~10단계는 확정 상한 구간, 11~30단계는 상한 해제 뒤 확장으로 두고 [제안]으로 표시했다.',
    '고유 공격 강화 비용: 05-progression(1단계 500금화, 단계마다 +50%, 10단계 누적 57,220금화)과 08-monetization(100~1,500금화 표, 누적 5,360금화)이 다르다(equipment_data.js에 같은 차이를 기록). 이 모듈의 nextGold는 08 표를 1~9단계에만 [참고]로 싣고, 10단계부터는 비용을 두지 않았다.',
    '판 밖 성장 상한: equipment_data.js의 balance.capRule 문구는 "방어구 유니크 +10 풀세트 몫 약 +33%"라고 적었지만, 같은 객체의 계산값(maxLevelSetPctOfBase)은 공격 +11.4%·체력 +12%다. 이 모듈은 계산값 기준으로 10단계 +15%를 잡아 합계 약 +26~27%로 상한 +50% 안에 둔다.',
    '손책 고유 무기 고정도: 연의에서는 아버지 손견의 칼이다. D30 확정대로 손책의 고유 무기로 두고 codex와 weaponNote에 밝혀 적었다.',
    '부장: 사장님 확정(2026-12-19)으로 초기 부장 3명은 관평·장포·전위다(부장 데이터는 weapons_adjutants_data.js). 02-generals [제안]의 조운·황충은 부장에서 빠져 이 모듈의 futureGenerals 확정 12명으로 옮겼고, game.js 장수 탭 문구는 관평·장포·주유를 적는다.',
    '추후 장수: 사장님 확정(2026-12-19)은 추가 메인 장수 12명(촉 조운·황충·마초·위연 / 오 주유·육손·여몽·감녕 / 위 하후돈·하후연·장합·조인)과 보류 3명(강유·방덕·황개)이다. 02-generals의 옛 "출시 후" 목록(2부 하후돈·허저·감녕, 3부 마초·황개·장합, 장기 제갈량·방통·사마의)과 달라 허저·제갈량·방통·사마의는 확정 12명에 없다. 능력치·고유 공격·해금 조건은 아직 없다. 이 내용은 futureGenerals 에 따로 두었다.',
    'D49: game.js SAVE에는 아직 diamond 필드가 남아 있고, 상점 비취 충전 카드의 지급 비취 수량은 문서·코드에 없다. achievements.jadeSupply.cash.packs에 수량을 확인 필요로 두었다.',
    '십상시·동탁: D46으로 1부에서 빠졌고 07-story-history §3 부별 표에는 부 번호가 비어 있다. roadmap.interlude에 따로 두고, story_dialogues.js의 2-1(동탁전) 구간을 연결했다.',
    '장수 해금 조건: D50은 "스테이지·업적 진행 보상으로 해금" 구조만 확정했고 어떤 장수를 어디서 주는지는 문서에 없다. 이 모듈의 해금 조건(관우 기본, 장비 1-1, 태사자 1-2, 서황 1-3, 장료 적 1,000명, 손책 1부 8보스)은 [제안]이다.'
  ];

  /* ---------------------------------------------------------
     7. 내보내기
     --------------------------------------------------------- */
  T.generals = {
    version: 2,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/02-generals.md (D29~D31·D37~D39)',
      'docs/design/spec/03-weapons.md (D41·D42·D51)',
      'docs/design/spec/05-progression.md (D49)',
      'docs/design/spec/07-story-history.md (D46)',
      'docs/design/spec/08-monetization.md (D49 이전 표)',
      'docs/design/rework-decisions.md (D3·D8·D10·D11·D15·D26·D30·D32·D35·D39·D41·D42·D46·D49·D50·D51)',
      'game/tangtang/game.js (GENERALS·KINGDOM·HERO_ORDER·VARIANTS·상점)'
    ],
    meta: {
      locale: 'ko-KR',
      textRule: '화면에 보이는 문장에는 영어·외래어를 쓰지 않는다. 식별자(id)와 근거 문서 경로에만 영문을 쓴다.',
      generalCount: GENERALS.length,
      gameOrder: ['관우', '장비', '손책', '태사자', '장료', '서황'],
      heroOrder: ['관우', '장비', '서황', '장료', '태사자', '손책'],
      unlockOrder: ['관우', '장비', '태사자', '서황', '장료', '손책'],
      kingdoms: { '촉': 'green', '위': 'blue', '오': 'red' },
      kingdomColorNote: 'game.js KINGDOM·D44 시안 색: 촉 초록, 위 파랑, 오 빨강.',
      part1Cap: PART1_CAP,
      maxLevel: MAX_LEVEL,
      futureConfirmedGenerals: ['조운', '황충', '마초', '위연', '주유', '육손', '여몽', '감녕', '하후돈', '하후연', '장합', '조인'],
      pendingGenerals: ['강유', '방덕', '황개'],
      futureConfirmedCount: FUTURE_GENERALS_CONFIRMED.length,
      pendingCount: FUTURE_GENERALS_PENDING.length,
      totalWithFutureCount: GENERALS.length + FUTURE_GENERALS_CONFIRMED.length,
      growthMode: '판 밖 장수 성장은 고유 공격 강화(1~10단계, 1부 상한)와 장수 고유 특성으로 이뤄진다. 판 안 변형 카드는 기본 공격에 누적 중첩된다.'
    },
    playerBase: PLAYER_BASE,
    growthRules: GROWTH,
    growthFormula: growthMul,
    passiveValueAt: function (name, lv) {
      var g = GENERAL_BY_NAME[name];
      return g ? passiveValueAt(g, lv) : null;
    },
    passiveTextAt: function (name, lv) {
      var g = GENERAL_BY_NAME[name];
      return g ? passiveTextAt(g, lv) : null;
    },
    variantPool: VARIANT_POOL,
    variantRules: VARIANT_RULES,
    variantGlobalRules: VARIANT_GLOBAL_RULES,
    list: GENERALS,
    byName: GENERAL_BY_NAME,
    growthAt: growthAt,
    growthTable: growthTable,
    achievements: ACHIEVEMENTS,
    roadmap: ROADMAP,
    futureGenerals: FUTURE_GENERALS,
    docVsCode: DOC_VS_CODE
  };
})();
