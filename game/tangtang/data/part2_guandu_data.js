/* =========================================================
   《삼국질주기》 2부 여포전 · 3부 관도대전 데이터 모듈
   파일: game/tangtang/data/part2_guandu_data.js
   사용: index.html 에서 game.js 보다 먼저 <script src="data/part2_guandu_data.js"></script>
        코드에서는 window.TANGTANG_DATA.part2Guandu 로 접근.
        (기존 TANGTANG_DATA.story · TANGTANG_DATA.bossPatterns 는 건드리지 않는다.)

   담긴 것
   1) stages   — 3구간 입장 컷신(3줄) · 도입 1문장 · 결과 한 줄
                 · '2-2' 하비성(198년, 장패·진궁·여포)
                 · '3-1' 백마·연진(200년, 안량·문추)
                 · '3-2' 오소·관도 결전(200년, 순우경·원소)
   2) bosses   — 7명(장패·진궁·여포·안량·문추·순우경·원소)
                 등장 띠 대사 1줄 · 격파 대사 1줄 · 도감용 연의 요약·정사 대비·첫 등장·사료·찾아보기 낱말
   3) patterns — 위 7명의 3페이즈 보스 패턴(boss_patterns.js와 같은 모양)
                 공정함 자동 점검(validate) 내장: 탄속 320 이하, 예고 하한,
                 모든 패턴 빈틈 20도 이상, 페이즈 100→50→25→0, 최종 보스 규칙
   4) helpers  — stage(id) · boss(name) · bossesOfStage(id) · pattern(name,id) · phaseFor(name,hpRatio) · angleRad(deg) · validate()

   근거 문서
   - docs/design/spec/07-story-history.md
       §3 부별 로드맵: 2부 클라이맥스 '여포전 · 하비 백문루', 3부 클라이맥스 '관도대전'(백마·연진 → 원소)
       §4 보스 풀: 2부 …여포, 3부 장수/가후 → 오관참육장 → 안량/문추/장합/원소
   - docs/design/spec/04-enemies-bosses.md
       보스 패턴 원칙(체력 50% 이하 강화 1개, 구간 최종 보스만 25% 이하 최종 패턴), 예고 3종
   - docs/design/rework-decisions.md
       D2(한 판 15물결·보스 5·10·15) · D8(연의 순서) · D11(격파 시 도감·해금) · D15(전투 중 글 금지)
       · D33(네오 브루탈) · D36(부별 유동 편성) · D41·D43(공정한 빈틈) · D46(1부 확정)
   - 기존 game/tangtang/data/story_dialogues.js · boss_patterns.js 와 같은 필드 이름을 쓴다.

   수치(체력·속도·쿨타임)와 구간 번호('2-2', '3-1', '3-2')는 2부·3부 전체 편성이 아직
   '유동'(07-story-history §3)이므로 [제안]이다. 연의·정사 고증은 《삼국지연의》 해당 회차
   원문과 《삼국지》(진수)·배송지 주·《후한서》·《자치통감》 기록을 대조해 적었다.
   ※ 화면에 보이는 문장에는 영어·외래어를 쓰지 않는다(지침). 한자는 hanja 필드에만 둔다.
   ========================================================= */
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var T = window.TANGTANG_DATA;

  /* ---------------------------------------------------------
     0. 구간 (입장 컷신 3줄 + 도입 1문장 + 결과 한 줄)
        - bossWaves: 물결 번호 → 우두머리 이름 (5·10·15, D2)
        - repeatFinal: 우두머리가 둘뿐이라 15물결에 결전 형태로 다시 나오는 구간(1-2 한충과 같은 규칙)
        - cutscene[].speaker 가 '해설' 이면 portrait 는 null
        - 구간 번호와 편성은 2부·3부 전체 로드맵이 '유동'이므로 [제안]이다.
     --------------------------------------------------------- */
  var STAGES = {
    '2-2': {
      id: '2-2',
      alias: ['yeopo', '여포전', '하비', '하비성'],
      order: 5,
      part: '2부 군웅할거와 비장군',
      year: 198,
      place: '서주 하비성 백문루',
      difficulty: '강',
      title: '백문루에 묶인 호랑이',
      subtitle: '2-2 하비 여포전',
      entryLine: '198년 겨울, 사수와 이수의 물길이 하비성을 삼키자 백문루 위의 여포가 마지막 발버둥을 쳤다.',
      bossWaves: { 5: '장패', 10: '진궁', 15: '여포' },
      cutscene: [
        { speaker: '장패', portrait: 'bossJangpae', team: '여포군', text: '태산에서부터 이 하비까지 따라온 사내들이 여기서 끝을 보겠다. 조조의 군사든 유비의 군사든 이 성문을 넘으려면 내 도끼부터 꺾어야 한다!' },
        { speaker: '진궁', portrait: 'bossJingung', team: '여포군', text: '장군은 내 각세지세 계책을 사흘 동안 마다했다. 이제 성 밖의 물은 발목을 넘었고, 남은 길은 백문루 위뿐이다.' },
        { speaker: '여포', portrait: 'bossYeopo', team: '여포군', text: '인중여포, 말중적토라 하지 않았던가! 묶인 호랑이라도 이 화극을 잡으면 천하가 두려워한다. 백문루 위에서 마지막 일합을 겨루어 주마!' }
      ],
      result: {
        win: '하비성의 물이 빠지고 백문루에 호랑이의 목이 걸렸다. 조조는 적토마를 거두고 천천히 관도 쪽으로 눈을 돌렸다.',
        lose: '발목까지 찬 물결이 백문루를 삼켰다. 여포의 화극은 아직 하비성 위에서 반짝인다.'
      },
      source: '07-story-history §3(2부 클라이맥스 여포전·하비 백문루), §4(2부 보스 풀 …여포)',
      note: '연의 제19회 하비성 공방전을 바탕으로 세 우두머리(장패·진궁·여포)를 5·10·15물결에 배치한 [제안]이다. 여포 격파 해금은 D50으로 폐기되어 방천화극은 기본 변형 8종으로 남는다.'
    },

    '3-1': {
      id: '3-1',
      alias: ['baima', '백마', '연진', '백마연진'],
      order: 6,
      part: '3부 하북의 패권',
      year: 200,
      place: '백마와 연진 황하 나루',
      difficulty: '강',
      title: '흰 말이 쓰러진 날',
      subtitle: '3-1 백마·연진',
      entryLine: '200년 봄, 원소의 대군이 황하를 건너 백마의 포위망을 조이자 하북의 쌍벽이 차례로 나섰다.',
      bossWaves: { 5: '안량', 10: '문추', 15: '문추' },
      repeatFinal: true,
      cutscene: [
        { speaker: '안량', portrait: 'bossAnryang', team: '원소군', text: '하북의 대장 안량이다! 백마성을 에워싸고 조조의 원군이 오는 길목에서 기다려 주마. 내 앞에서 고개를 드는 놈은 없을 것이다!' },
        { speaker: '해설', portrait: null, team: '해설', text: '백마의 포위가 풀리자 원소의 기병이 황하를 건너 추격해 왔다. 나루 곁에 버려진 군수 수레가 길을 막았고, 병사들이 다투어 수레로 달려들었다.' },
        { speaker: '문추', portrait: 'bossMunchou', team: '원소군', text: '안량 형님이 쓰러졌다고? 좋다, 이번에는 연진의 나루에서 내가 기다린다. 짐수레를 줍기에 바빴다면 발밑의 창날은 보지 못했겠지!' }
      ],
      result: {
        win: '흰 말의 들판에서 안량이 쓰러지고 연진의 나루에서 문추까지 멈췄다. 하북의 두 날개가 같은 해에 부러졌다.',
        lose: '연진의 나루에서 원소의 기병이 군수 수레를 뒤덮었다. 하북의 쌍벽은 아직 꺾이지 않았다.'
      },
      source: '07-story-history §3(3부 전개 백마·연진), §4(3부 보스 풀 안량/문추)',
      note: '우두머리가 둘뿐이라 1-2(파재·한충)처럼 15물결에 문추가 결전 형태로 다시 나온다(repeatFinal). D2의 5·10·15물결 규칙을 그대로 따른 [제안] 편성이다.'
    },

    '3-2': {
      id: '3-2',
      alias: ['guandu', '관도', '관도대전', '오소', '관도결전'],
      order: 7,
      part: '3부 하북의 패권',
      year: 200,
      place: '오소 군량 창고와 관도 진영',
      difficulty: '강',
      title: '오소의 불길, 관도의 결전',
      subtitle: '3-2 오소·관도 결전',
      entryLine: '200년 가을, 관도에서 백여 날을 맞선 조조군의 식량이 바닥나려 할 때 하북의 군량이 오소에 산처럼 쌓였다.',
      bossWaves: { 5: '순우경', 10: '원소', 15: '원소' },
      repeatFinal: true,
      cutscene: [
        { speaker: '해설', portrait: null, team: '해설', text: '관도에서 백여 날을 버틴 조조군의 식량이 바닥나려 하고, 원소의 군량은 오소에 쌓였다. 허유가 뛰어든 밤, 오천 기병이 원소군의 깃발을 세웠다.' },
        { speaker: '순우경', portrait: 'bossSunugyeong', team: '원소군', text: '오소의 군량 창고를 맡은 순우경이다. 밤이 깊어 술잔이 돌 때쯤, 군량 수레를 호위하러 온 아군이 등불을 던졌다.' },
        { speaker: '원소', portrait: 'bossWonso', team: '원소군', text: '사세삼공의 명문 원씨다. 하북 사주의 군사가 이곳에 다 모였다. 관도의 조조는 식량도 병사도 바닥났으니, 오늘의 결전으로 중원을 통째로 삼키리라!' }
      ],
      result: {
        win: '오소의 군량이 재가 되자 관도의 대군은 스스로 무너졌다. 원소는 황하를 건너 겨우 팔백 기만 이끌고 달아났다.',
        lose: '오소의 군량은 아직 타오르지 않았다. 하북의 대군이 관도를 천천히 삼킨다.'
      },
      source: '07-story-history §3(3부 클라이맥스 관도대전), §4(3부 보스 풀 …원소)',
      note: '장합·고람의 항복과 허유의 투항, 순우경의 오소 수비를 [제안] 세 우두머리(순우경·원소)로 압축했다. 원소는 15물결 결전에서 다시 나온다(repeatFinal).'
    }
  };

  /* ---------------------------------------------------------
     1. 우두머리 7명 — 등장 띠 대사 / 격파 대사 / 도감
        - intro  : 물결 시작 띠에 뜨는 1줄 대사 (D15)
        - defeat : 격파 순간 1줄
        - codex  : 도감 상세 (romance = 연의 요약, history = 정사와 차이)
        - portrait: 아직 전용 그림 키가 없으므로 [제안] 키를 적어 두었다(그림이 없으면 글자 표식으로 대신한다).
     --------------------------------------------------------- */
  var BOSSES = {
    '장패': {
      name: '장패', hanja: '臧霸', courtesy: '선고', team: '여포군', epithet: '태산의 호걸',
      stage: '2-2', wave: 5, order: 1, portrait: 'bossJangpae',
      intro: '태산에서 따라온 이 도끼로 하비의 물길을 막아 주마!',
      defeat: '성안의 물이… 배신부터 불렀구나…',
      codex: {
        heading: '태산에서 하비까지 이어 온 의리',
        romance: '여포 휘하의 여덟 장수 가운데 한 사람으로, 태산 일대의 도적 두목 출신이다. 하비성이 조조에게 포위되자 끝까지 성을 지켰다. 여포가 백문루에서 묶이자 장료가 먼저 항복하고, 장패는 그 소식을 듣고 손관·오돈·윤례를 이끌고 조조에게 몸을 던졌다. 조조는 그를 낭야상으로 삼아 청주와 서주 일대를 맡겼다.',
        history: '정사 《삼국지》 장패전에 따르면 자는 선고이고 태산군 화현 사람이다. 열여덟 살에 아버지를 옥에서 빼내어 용맹으로 이름났고, 도겸을 따라 황건적을 쳤다. 본래는 독자 세력의 우두머리로 손관·오돈·윤례를 거느리고 개양에 주둔했으며, 여포와는 부하라기보다 동맹에 가까웠다. 여포가 하비에서 패한 뒤 조조가 그를 찾아내어 낭야상으로 삼고 청·서 두 주를 맡겼다. 관도대전 때는 청주를 침공해 원소의 동쪽을 흔들어 조조를 도왔다. 연의는 그를 여포의 팔건장 한 사람으로 단순하게 그렸다.',
        firstAppearance: '《삼국지연의》 제11회(여포 휘하 팔건장), 제19~20회 하비성',
        historicalSource: '《삼국지》 위서 권18 장패전',
        keywords: ['태산', '하비', '낭야상', '팔건장']
      }
    },

    '진궁': {
      name: '진궁', hanja: '陳宮', courtesy: '공태', team: '여포군', epithet: '하비의 책사',
      stage: '2-2', wave: 10, order: 2, portrait: 'bossJingung',
      intro: '각세지세의 계책은 이미 엎어졌다. 이 성벽 위에서 목숨을 걸고 버텨 주마!',
      defeat: '장군이 내 말을 들었더라면…',
      codex: {
        heading: '조조를 버리고 여포를 택한 책사',
        romance: '중모현의 관리였던 진궁은 조조가 동탁을 치려다 실패하고 도망치는 길에 그를 붙잡았다가, 조조가 아버지의 친구 여백사 일가를 죽이는 것을 보고 등을 돌렸다. 훗날 여포에게 가담해 연주를 넘겨받고, 하비성에서는 성 안팎이 서로 돕는 각세지세의 계책을 내었지만 여포가 처첩의 말만 듣고 받아들이지 않았다. 성이 함락되자 조조는 목숨을 살려 주려 했으나 진궁은 “오늘은 오직 죽을 뿐”이라며 스스로 형벌을 받았다. 조조는 눈물로 그를 배웅하고 노모와 처자를 허도로 보내 봉양하게 했다.',
        history: '정사에는 진궁의 별도 열전이 없고 《삼국지》 여포전과 배송지 주에 기록이 남아 있다. 진궁은 동군 사람으로 자는 공태이며, 조조를 섬겼다가 뒤에 여포를 따랐다. 194년 장묘와 함께 여포를 맞아들여 연주를 넘겼고, 하비에서 여포와 함께 사로잡혀 처형되었다. 조조를 떠난 까닭을 두고 연의는 여백사 일가를 죽인 일을 크게 다루지만, 정사 기록은 진궁이 조조에게 품은 의심에서 갈라섰다고만 전한다. 조조가 그의 가족을 돌본 일은 연의가 덧붙인 장면이다.',
        firstAppearance: '《삼국지연의》 제4회',
        historicalSource: '《삼국지》 위서 권7 여포전과 배송지 주 《전략》',
        keywords: ['중모현', '각세지세', '여포', '하비', '백문루']
      }
    },

    '여포': {
      name: '여포', hanja: '呂布', courtesy: '봉선', team: '여포군', epithet: '인중여포',
      stage: '2-2', wave: 15, order: 3, portrait: 'bossYeopo',
      intro: '인중여포, 말중적토다! 이 백문루 위에서 누가 나의 화극을 막아 보겠느냐!',
      defeat: '내 화극도… 적토마도… 이제 끝이구나…',
      codex: {
        heading: '인중여포, 백문루에 묶인 호랑이',
        romance: '정원의 부하로 시작해 동탁의 꾐에 넘어가 정원을 죽이고, 훗날 왕윤의 연환계에 속아 동탁까지 베었다. 장안을 쫓겨난 뒤 원소에게 몸을 의탁했다가 서주로 달아나 유비의 성을 빼앗았고, 원문에서 화살을 쏘아 맞혀 원술의 장수 기령을 물러가게 했다. 198년 하비성에서 조조와 유비의 연합군에게 포위되어 사수와 이수의 물에 성이 잠기자, 부하 후성·송헌·위속이 등을 돌려 그를 묶어 바쳤다. 백문루에 오른 여포는 유비에게 살려 달라고 애걸했으나 “정원과 동탁을 보라”는 한마디에 목이 졸려 죽었다.',
        history: '정사 《삼국지》 여포전에 따르면 자는 봉선이고 오원군 구원 사람이다. 활과 말을 잘 타 “비장”이라 불렸고, 정원을 죽이고 동탁에게 붙었다가 192년 왕윤과 함께 동탁을 죽였다. 이각과 곽사에게 장안을 쫓겨난 뒤 원소를 거쳐 장묘·진궁의 영입으로 연주에 들어갔으나 조조에게 패하고, 195년 서주로 달아나 유비에게 몸을 의탁했다가 이듬해 유비를 밀어내고 자리를 잡았다. 197년 원문에서 화살로 극을 맞힌 일화는 정사에도 전한다. 198년 하비에서 물에 잠긴 성이 함락되며 사로잡혀 교수형을 당했다. 적토마는 정사에도 이름이 보이지만, 방천화극과 초선 이야기는 연의와 민간 전승이 빚은 것이다.',
        firstAppearance: '《삼국지연의》 제3회',
        historicalSource: '《삼국지》 위서 권7 여포전',
        keywords: ['인중여포', '적토마', '방천화극', '백문루', '원문사극']
      }
    },

    '안량': {
      name: '안량', hanja: '顏良', courtesy: '', team: '원소군', epithet: '하북의 맹장',
      stage: '3-1', wave: 5, order: 4, portrait: 'bossAnryang',
      intro: '하북의 대장 안량이 나섰다! 내 칼날 앞에서 감히 고개를 들 수 있겠느냐!',
      defeat: '만군 속에서… 누가 이토록 빨리…',
      codex: {
        heading: '만군 가운데서 홀로 베인 하북의 맹장',
        romance: '원소가 백마성을 포위할 때 대장으로 나선 하북의 맹장. 조조군의 송헌과 위속을 잇달아 베고 서황까지 물리쳐 여러 장수를 떨게 했다. 그러나 관우가 청룡언월도를 들고 산을 내려와 만군 속으로 곧장 뛰어들어 그를 한 칼에 베었다. 연의는 이 장면을 관우의 첫 번째 큰 공으로 그린다.',
        history: '정사 《삼국지》 관우전에 따르면 원소가 대장 안량을 보내 동군 태수 유연을 백마성에 포위했다. 조조는 장료와 관우를 선봉으로 내보냈고, 관우는 안량의 휘개를 멀리서 보고 말을 달려 만군 가운데서 안량을 찌르고 목을 베어 왔다. 원소의 장수들 가운데 막을 자가 없었다고 한다. 송헌·위속·서황과의 일대일 싸움은 연의가 더한 각색이며, 관우가 안량을 베었다는 사실 자체는 정사에도 분명히 남아 있다.',
        firstAppearance: '《삼국지연의》 제25회',
        historicalSource: '《삼국지》 촉서 권36 관우전 · 위서 권1 무제기',
        keywords: ['백마', '관우', '휘개', '하북 쌍벽']
      }
    },

    '문추': {
      name: '문추', hanja: '文醜', courtesy: '', team: '원소군', epithet: '하북의 쌍벽',
      stage: '3-1', wave: 10, order: 5, portrait: 'bossMunchou',
      intro: '안량을 잃었다고? 이 문추가 그 빚을 갚아 주마!',
      defeat: '수레를 줍다가… 창날을 놓쳤구나…',
      codex: {
        heading: '연진의 나루, 미끼에 걸린 하북의 쌍벽',
        romance: '안량과 나란히 하북의 쌍벽으로 불린 원소의 대장. 연의에서는 반하에서 조운과 맞섰고, 연진에서는 장료의 말을 활로 쏘아 떨어뜨리고 서황을 물리쳤다. 그러나 관우가 뒤따라와 한 칼에 베었다. 관우는 이렇게 안량과 문추를 잇달아 베어 하북 군사를 떨게 했다.',
        history: '정사 《삼국지》 무제기·원소전에 따르면 원소는 백마를 잃은 뒤 황하를 건너 유비와 문추에게 연진 남쪽에서 조조군을 추격하게 했다. 조조는 순유의 계책으로 군수 수레를 버리고 군사를 매복시켰다. 원소의 병사들이 다투어 수레를 줍느라 흩어지는 틈을 타 기습해 크게 무찌르고 문추를 베었다. 그러나 누가 문추를 베었는지는 정사에 적혀 있지 않다. 반하에서 조운과 싸웠거나 관우가 문추를 베었다는 이야기는 모두 연의가 지어낸 각색이다.',
        firstAppearance: '《삼국지연의》 제26회',
        historicalSource: '《삼국지》 위서 권1 무제기 · 권6 원소전 · 권10 순유전',
        keywords: ['연진', '관우', '조운', '하북 쌍벽']
      }
    },

    '순우경': {
      name: '순우경', hanja: '淳于瓊', courtesy: '중간', team: '원소군', epithet: '오소의 수비장',
      stage: '3-2', wave: 5, order: 6, portrait: 'bossSunugyeong',
      intro: '오소의 군량은 산처럼 쌓였다. 조조가 친히 왔다는 말인가? 술이 깨기 전에 돌려보내 주마!',
      defeat: '아직… 술잔이 남았는데…',
      codex: {
        heading: '오소의 군량을 잃은 술 좋아하는 장수',
        romance: '원소가 군량미를 쌓아 둔 오소를 맡긴 대장. 성품이 거칠고 술을 좋아해 병사들이 두려워했다. 허유가 조조에게 오소의 허점을 알려 주자, 조조는 직접 오천 기병을 이끌고 원소군의 깃발을 꽂고 밤길을 달려 와 군량을 불태웠다. 순우경은 술에 취해 잠들었다가 그대로 사로잡혔고, 조조는 그의 코와 귀와 손가락을 베어 원소에게 돌려보냈다. 원소는 오소를 잃은 까닭을 묻고 그 자리에서 목을 베었다.',
        history: '정사 《삼국지》 무제기와 원소전에 따르면 200년 10월, 원소는 순우경 등 다섯 장수에게 만여 명을 주어 군량 수레를 지키게 했다. 허유의 귀띔을 받은 조조가 오천 기병으로 밤에 기습해 순우경을 베고 군량과 군수 물자를 모두 불살랐다. 코를 베었다는 이야기는 배송지 주가 인용한 《조만전》에 보이며, 조조가 살려 주려 했으나 거절하자 죽였다는 옛 기록도 전한다. 술에 취해 잠들었다는 것과 원소가 그를 처형했다는 것은 연의의 각색이다.',
        firstAppearance: '《삼국지연의》 제30회',
        historicalSource: '《삼국지》 위서 권1 무제기 · 권6 원소전, 배송지 주 《조만전》',
        keywords: ['오소', '허유', '군량', '조조']
      }
    },

    '원소': {
      name: '원소', hanja: '袁紹', courtesy: '본초', team: '원소군', epithet: '사세삼공의 패자',
      stage: '3-2', wave: 10, order: 7, portrait: 'bossWonso',
      intro: '사세삼공의 명문 원씨가 중원의 주인이 된다! 하북의 군사여, 관도를 짓밟아라!',
      defeat: '팔백 기만… 황하를 건너 돌아가야 하다니…',
      codex: {
        heading: '관도에서 팔백 기만 남은 사세삼공의 패자',
        romance: '사세삼공을 배출한 여남 원씨의 마지막 패자. 반동탁 연합의 맹주로 이름을 떨치고 하북 사주를 손에 넣은 뒤, 200년 칠십만 대군을 일으켜 관도에서 조조와 맞섰다. 그러나 허유가 배신해 오소의 군량을 알려 주었고, 장합과 고람이 등을 돌렸으며, 군량 창고가 불타자 대군은 스스로 무너졌다. 원소는 갑옷도 갖추지 못한 채 아들 원상과 함께 황하를 건너 겨우 팔백여 기만 이끌고 달아났다. 연의는 그가 관도 패전의 충격으로 피를 토하고 죽었다고 그린다.',
        history: '정사 《삼국지》 원소전에 따르면 자는 본초이고 여남 여양 사람이다. 사세삼공의 명문인 원씨 가문에서 태어나 190년 반동탁 연합의 맹주가 되었고, 191년 기주를 넘겨받아 하북을 평정했다. 200년 관도 싸움에서 허유·장합·고람이 이탈하고 오소의 군량을 잃어 크게 패했으나, 곧 패군을 수습해 세력을 되찾았다. 다음 해 창정에서 한 번 더 지고, 202년 병이 나 피를 토하며 죽었다. 연의의 칠십만 대군은 과장된 수치이며, 정사 《무제기》에는 원소군이 십여만, 조조군의 병력은 기록상 만 명을 넘지 않는다고 적었다(배송지가 이 수치가 과장됐다고 주를 달았다).',
        firstAppearance: '《삼국지연의》 제3회(황궁 다툼), 제30회 관도대전',
        historicalSource: '《삼국지》 위서 권6 원소전 · 권1 무제기, 《후한서》 권74 원소전',
        keywords: ['관도', '오소', '허유', '사세삼공', '사주']
      }
    }
  };

  var BOSS_ORDER = ['장패', '진궁', '여포', '안량', '문추', '순우경', '원소'];

  /* ---------------------------------------------------------
     2. 공통 규약 · 탄 종류 — boss_patterns.js 와 같은 규칙을 그대로 쓴다.
     --------------------------------------------------------- */
  var CONVENTIONS = {
    coord: 'x: 화면 왼쪽 0 → 오른쪽 (기본 430칸). y: 위 0 → 아래 (기본 932칸). 우두머리는 y 140~240 구역에서만 움직인다.',
    angleDeg: '각도는 정면 아래(↓)를 0°로 한다. 양수 = 오른쪽 아래(↘), 음수 = 왼쪽 아래(↙). 엔진 라디안 = Math.PI/2 + angleDeg * Math.PI/180.',
    speed: '칸/초. 플레이어 걷기 속도 250칸/초. 상한 320.',
    damage: '한 발 피격 피해. 현재 엔진 우두머리 탄 DMG_BOSS = 300.',
    telegraph: '발사(또는 돌진·장판·소환) 전에 미리 보여 주는 예고 시간(초).',
    cooldown: '그 패턴을 끝낸 뒤 다음 패턴까지의 기본 휴식(초). 페이즈의 cooldownMul 을 곱한다(<1이면 더 빠르게).',
    gapAfterPattern: '페이즈 첫 패턴 앞, 그리고 패턴이 바뀔 때 두는 무공격 휴식(초).',
    speedMul: '페이즈에 붙는 탄속 배율(예: 1.05).',
    skip: 'fan 의 skip 은 비워 두는 갈래 번호(0부터, 왼쪽→오른쪽). 이 자리가 곧 빈틈이다.',
    telegraphKind: {
      muzzleFlash: '우두머리 공격 자세·발광 섬광',
      aimLine: '얇은 빨간 점선 조준선 — 조준선/0.45초 이상',
      chargeBand: '돌진 띠 — 폭 56~64칸 반투명 붉은 띠',
      groundCircle: '원형 장판 — 반투명 붉은 원, 시간이 다 되면 낙석·불씨 낙하',
      castCircle: '소환진 — 우두머리 좌우 원형 발광 후 소환'
    },
    weakByWave: { 5: '뇌', 10: '화염', 15: '냉기' },
    weakNote: '현재 엔진은 물결 번호로 약점을 정한다(5=뇌, 10=화염, 15=냉기). 각 우두머리의 weak 필드는 그 규칙을 그대로 옮긴 것이다. repeatFinal 우두머리는 10물결 기준 약점을 적는다(1-2 한충과 같은 규칙).',
    phaseTransition: { holdSec: 1.0, extraTelegraphSec: 0.15, note: '페이즈가 바뀌면 1.0초 동안 공격하지 않고, 새 페이즈 첫 패턴의 예고 시간을 0.15초 늘린다.' },
    globalProjectileCap: 120,
    defaultPhaseHp: { 1: [100, 50], 2: [50, 25], 3: [25, 0] },
    patternFields: {
      '공통': 'name · type · projectile · radius · damage · telegraph(초) · telegraphKind · cooldown(초) · gap(빈틈 설명) · final(최종 우두머리의 25% 이하 전용 패턴이면 true)',
      fan: 'ways(갈래 수) · arcDeg(전체 벌어짐 각도) · centerDeg(기본 0) · skip(비워 두는 갈래 번호 배열) · speed',
      volley: 'streams: [{ angleDeg, count, interval(초), speed, projectile?(줄기별 덮어쓰기) }]',
      aimLine: 'lines: [{ lockX(\'player\'|\'fixed\'), offsetPx, count, interval, speed }] — lockX=player 이면 예고 시작 순간의 플레이어 x를 기준으로 고정된다.',
      groundZone: 'zones: [{ dxFromPlayer(플레이어 기준 좌우 오프셋, 칸), radius, delay(초) }] · damage',
      dash: '[v93] dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 960, recoverSec: 1.00, returnSec: 0.45, contactDamage: 320 } · times(기본 1, 연속 돌진 횟수) · betweenSec(연속 돌진 사이 간격 0.25) — 레일 0.80s → 기 모으기 → 고속 돌진(벽에서 정지) → 후딜 1.00s → 도약 복귀 0.45s',
      summon: 'summon: { unit, fallbackUnit, count, maxAlive, spawnOffsetsPx, lifetimeSec } — 소환은 우두머리 좌우에서만, 화면에 최대 4명.'
    }
  };

  var PROJECTILES = {
    proj_arrow: { name: '화살', asset: 'assets/projectiles/proj_arrow.webp', kind: 'line', defaultSpeed: 250, defaultRadius: 9, defaultDamage: 280 },
    proj_fire_arrow: { name: '불화살', asset: 'assets/projectiles/proj_fire_arrow.webp', kind: 'line', defaultSpeed: 220, defaultRadius: 10, defaultDamage: 300 },
    proj_axe: { name: '투척 도끼', asset: 'assets/projectiles/proj_axe.webp', kind: 'spin', defaultSpeed: 240, defaultRadius: 13, defaultDamage: 330 },
    proj_dagger: { name: '단검', asset: 'assets/projectiles/proj_dagger.webp', kind: 'line', defaultSpeed: 300, defaultRadius: 9, defaultDamage: 260 },
    proj_orb: { name: '발광 구슬', asset: 'assets/projectiles/proj_orb.webp', kind: 'orb', defaultSpeed: 200, defaultRadius: 11, defaultDamage: 300 },
    proj_rock: { name: '돌', asset: 'assets/projectiles/proj_rock.webp', kind: 'heavy', defaultSpeed: 180, defaultRadius: 12, defaultDamage: 330 }
  };

  var FAIRNESS = {
    rules: [
      '예고 없는 즉발 금지: 조준선형 telegraph ≥ 0.45초, 돌진 telegraph ≥ 0.70초, 원형 장판 delay ≥ 0.65초.',
      '탄속 상한 320칸/초. 무거운 탄(돌·도끼)은 170~250칸/초.',
      '모든 패턴에 지나갈 빈틈 1개 이상: 각도 간격 20° 이상 또는 칸 56칸 이상.',
      '패턴 사이 휴식 gapAfterPattern ≥ 0.65초. 이 동안 우두머리는 발사하지 않는다.',
      '페이즈 전환 시 1.0초 무공격 + 다음 패턴 예고 0.15초 연장.',
      '화면 위쪽(우두머리 뒤)이나 화면 밖에서 탄이 튀어나오지 않는다. 소환은 우두머리 좌우에서만, 최대 4명.',
      '동시에 화면에 떠 있는 적탄은 120발을 넘기지 않는다(오래된 탄부터 정리).',
      '플레이어 기준 430칸 폭 화면에서 좌우 끝(±200칸)까지 이동 거리 200칸 = 0.8초(250칸/초). 어떤 패턴도 0.8초 안에 피할 수 있는 크기로만 잡는다.'
    ],
    standardGaps: {
      fanSpacingDegMin: 20,
      pixelGapMin: 56,
      dashBandWidthPx: 64,
      groundZoneGapNote: '원형 장판 두 개는 중심 간격 160~180칸, 반지름 42~44칸로 잡아 가운데 76~92칸 통로를 남긴다.'
    }
  };

  /* ---------------------------------------------------------
     3. 우두머리 7명 패턴 — boss_patterns.js 와 같은 모양
        - hp: 2-1 동탁전(32000/76000/140000) 기준 [제안]
        - finalBoss: 구간 마지막(15물결) 우두머리만 true → 25% 이하에 final:true 패턴
        - 나머지(장패·진궁·안량·순우경)는 3페이즈에서 기존 패턴 가속·증량(격노)만
     --------------------------------------------------------- */
  var PATTERNS = {

    /* ============ 2-2 W5 장패 ============ */
    '장패': {
      order: 1, stage: '2-2', wave: 5, team: '여포군', epithet: '태산의 호걸',
      hp: 38000, hpSource: '제안(2-1 화웅 32000 기준, 2-2 강 구간 +19%)',
      weak: '뇌', finalBoss: false,
      identity: '태산 도적다운 노련한 견제형. 좌우 도끼와 느린 구슬 부채로 길을 좁히고, 짧은 단검 연사와 띠 예고 돌진으로 옆을 막는다.',
      projectileMix: ['proj_orb', 'proj_axe', 'proj_dagger'],
      counterplay: '구슬 부채는 21° 간격 틈으로 걸어 지나가고, 좌우 도끼는 정가운데가 통째로 비어 있다. 돌진 띠가 보이면 옆으로 반걸음.',
      patterns: {
        fan5: {
          name: '태산 구슬 부채', type: 'fan', projectile: 'proj_orb',
          ways: 5, arcDeg: 84, centerDeg: 0, speed: 190, radius: 11, damage: 290,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '다섯 갈래가 -42°·-21°·0°·+21°·+42°로 벌어져 사이가 21°다. 느린 구슬이라 21° 틈으로 걸어 지나간다.'
        },
        sideAxe: {
          name: '좌우 투척 도끼', type: 'volley', projectile: 'proj_axe',
          radius: 13, damage: 320,
          streams: [
            { angleDeg: -55, count: 1, interval: 0, speed: 230 },
            { angleDeg: 55, count: 1, interval: 0, speed: 230 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '정가운데 ±55° 사이 110° 통로는 완전히 비어 있다. 도끼는 느려서 옆으로도 충분히 피한다.'
        },
        daggerRain: {
          name: '태산 단검 연사', type: 'volley', projectile: 'proj_dagger',
          radius: 9, damage: 270,
          streams: [
            { angleDeg: -25, count: 2, interval: 0.16, speed: 290 },
            { angleDeg: 25, count: 2, interval: 0.16, speed: 290 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '±25° 두 줄기만 날아오고 정가운데 50° 통로는 비어 있다. 두 발은 0.16초 간격이라 한 줄만 벗어나면 된다.'
        },
        dashCharge: {
          name: '성문 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 960, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          telegraph: 0.85, telegraphKind: 'chargeRail', cooldown: 2.4,
          gap: '폭 64픽셀 직선 레일이 0.85초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.3초 기 모으기 뒤 960픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        }
      },
      phases: [
        { phase: 1, name: '도적의 견제', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['fan5', 'sideAxe'] },
        { phase: 2, name: '태산의 반격', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.8, loop: ['daggerRain', 'sideAxe', 'dashCharge'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.9, gapAfterPattern: 0.75, loop: ['fan5', 'daggerRain', 'dashCharge'] }
      ]
    },

    /* ============ 2-2 W10 진궁 ============ */
    '진궁': {
      order: 2, stage: '2-2', wave: 10, team: '여포군', epithet: '하비의 책사',
      hp: 88000, hpSource: '제안(2-1 서영 76000 기준, 2-2 강 구간 +16%)',
      weak: '화염', finalBoss: false,
      identity: '지략가답게 판을 짜서 옥죄는 티어형. 조준선 사격으로 발을 묶고, 양옆 원형 불길 장판으로 빈틈을 지우며, 복병 궁병 두 줄기로 정면을 압박한다.',
      projectileMix: ['proj_arrow', 'proj_rock'],
      counterplay: '조준선은 뜨는 순간 옆으로 반걸음. 불길 장판은 양옆 80칸에만 생기니 가운데 76칸 통로로. 복병 궁병은 정가운데 64°가 비어 있다.',
      patterns: {
        aimLines: {
          name: '책사의 조준선', type: 'aimLine', projectile: 'proj_arrow',
          radius: 9, damage: 280,
          lines: [{ lockX: 'player', offsetPx: 0, count: 3, interval: 0.18, speed: 255 }],
          telegraph: 0.55, telegraphKind: 'aimLine', cooldown: 2.0,
          gap: '조준선이 0.55초 먼저 뜨고, 한 줄로 세 발이 0.18초 간격으로 날아온다. 조준선에서 옆으로 반걸음만 나가면 세 발 모두 빗나간다.'
        },
        fireZones: {
          name: '불길 장판', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -80, radius: 42, delay: 0.75 }, { dxFromPlayer: 80, radius: 42, delay: 0.75 }],
          radius: 42, damage: 320,
          telegraph: 0.75, telegraphKind: 'groundCircle', cooldown: 2.2,
          gap: '플레이어 양옆 80칸에만 반지름 42칸 원이 생긴다. 가운데 76칸 통로로 걸어가거나 원 밖으로 빠지면 된다.'
        },
        archerVolley: {
          name: '복병 궁병', type: 'volley', projectile: 'proj_arrow',
          radius: 9, damage: 270,
          streams: [
            { angleDeg: -32, count: 2, interval: 0.2, speed: 240 },
            { angleDeg: 32, count: 2, interval: 0.2, speed: 240 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '±32° 두 줄기만 날아오고 정가운데 64° 통로는 완전히 비어 있다. 줄기마다 두 발이 0.2초 간격으로 온다.'
        }
      },
      phases: [
        { phase: 1, name: '책사의 함정', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['aimLines', 'fireZones'] },
        { phase: 2, name: '복병을 부른다', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.78, loop: ['aimLines', 'archerVolley', 'fireZones'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.72, loop: ['archerVolley', 'fireZones', 'aimLines'] }
      ]
    },

    /* ============ 2-2 W15 여포 (2부 최종) ============ */
    '여포': {
      order: 3, stage: '2-2', wave: 15, team: '여포군', epithet: '인중여포',
      hp: 165000, hpSource: '제안(2-1 동탁 140000 기준, 2부 최종 우두머리 +18%)',
      weak: '냉기', finalBoss: true,
      identity: '관도 이전 최강의 호랑이. 화극 부채와 단검 조준으로 정면을 누르고, 적토마 연속 돌진으로 옆을 쓸며, 화극 투척 세 자루로 길을 끊는다. 25% 이하에서 천하무쌍의 최후 일격.',
      projectileMix: ['proj_orb', 'proj_dagger', 'proj_axe'],
      counterplay: '화극 부채는 22.5° 간격 틈으로, 조준은 옆으로 반걸음. 적토마 돌진은 띠 밖으로 나갔다가 두 번째 띠까지 확인한다. 천하무쌍은 정중앙 36° 구멍 그대로 들어간다.',
      patterns: {
        halberdFan: {
          name: '화극 다섯 갈래', type: 'fan', projectile: 'proj_orb',
          ways: 5, arcDeg: 90, centerDeg: 0, speed: 215, radius: 11, damage: 300,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '다섯 갈래가 22.5° 간격(-45°·-22.5°·0°·+22.5°·+45°)으로 벌어져 있다. 사이 틈 22.5°로 걸어서 빠져나간다.'
        },
        aimShot: {
          name: '인중여포의 조준', type: 'aimLine', projectile: 'proj_dagger',
          radius: 9, damage: 280,
          lines: [{ lockX: 'player', offsetPx: 0, count: 2, interval: 0.2, speed: 285 }],
          telegraph: 0.5, telegraphKind: 'aimLine', cooldown: 1.7,
          gap: '조준선이 0.5초 먼저 뜬다. 두 발이 한 줄로 날아오므로 옆으로 반걸음만 움직이면 둘 다 빗나간다.'
        },
        halberdThrow: {
          name: '화극 투척', type: 'volley', projectile: 'proj_axe',
          radius: 13, damage: 330,
          streams: [
            { angleDeg: -40, count: 1, interval: 0, speed: 225 },
            { angleDeg: 0, count: 1, interval: 0, speed: 225 },
            { angleDeg: 40, count: 1, interval: 0, speed: 225 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 2.1,
          gap: '세 자루가 -40°·0°·+40°로 벌어져 40° 틈이 두 군데나 있다. 도끼는 느려서 걸어서 지나간다.'
        },
        horseDash: {
          name: '적토마 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.26, speed: 1040, recoverSec: 1.00, returnSec: 0.45, contactDamage: 360 },
          times: 2, betweenSec: 0.25,
          telegraph: 0.80, telegraphKind: 'chargeRail', cooldown: 2.6,
          gap: '폭 64픽셀 직선 레일이 0.8초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.26초 기 모으기 뒤 1040픽셀/초로 곧장 돌진해 벽에서 멈추며, 벽에 박힌 1.00초 후딜 뒤 0.25초 틈을 두고 두 번째 레일(0.55초)이 다시 그어진다. 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 두 번 모두 빗나가고, 후딜 1.00초가 공격 창이다.'
        },
        finalFury: {
          name: '천하무쌍', type: 'fan', projectile: 'proj_orb', final: true,
          ways: 7, arcDeg: 108, centerDeg: 0, skip: [3], speed: 275, radius: 11, damage: 320,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '일곱 갈래 가운데 정중앙(3번)을 비워 36° 구멍을 남긴다. 구멍이 매번 같은 자리라 읽고 들어간다.'
        }
      },
      phases: [
        { phase: 1, name: '호랑이의 첫걸음', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['halberdFan', 'aimShot'] },
        { phase: 2, name: '적토마의 달음', hpFromPct: 50, hpToPct: 25, speedMul: 1.04, cooldownMul: 0.9, gapAfterPattern: 0.8, loop: ['halberdFan', 'halberdThrow', 'horseDash'] },
        { phase: 3, name: '최종 — 천하무쌍', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.86, gapAfterPattern: 0.7, loop: ['finalFury', 'horseDash', 'halberdThrow'] }
      ]
    },

    /* ============ 3-1 W5 안량 ============ */
    '안량': {
      order: 4, stage: '3-1', wave: 5, team: '원소군', epithet: '하북의 맹장',
      hp: 42000, hpSource: '제안(3-1 강 구간, 장패 38000 기준 +11%)',
      weak: '뇌', finalBoss: false,
      identity: '하북 맹장다운 굵고 빠른 직선 압박. 가운데가 뚫린 일곱 갈래 화살 부채와 조준선 연사로 피할 곳을 줄이고, 띠 예고 돌격으로 마무리한다.',
      projectileMix: ['proj_arrow'],
      counterplay: '일제 사격은 정중앙 32° 구멍으로, 조준선은 뜨는 순간 옆으로 반걸음. 돌격 띠는 밖으로 비켜선다.',
      patterns: {
        arrowFan: {
          name: '하북 일제 사격', type: 'fan', projectile: 'proj_arrow',
          ways: 7, arcDeg: 96, centerDeg: 0, skip: [3], speed: 250, radius: 9, damage: 270,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '일곱 갈래 가운데 정중앙(3번)을 비워 32° 구멍을 남긴다. 매번 같은 자리가 비어 탄을 읽기 쉽다.'
        },
        aimShot: {
          name: '맹장의 조준', type: 'aimLine', projectile: 'proj_arrow',
          radius: 9, damage: 280,
          lines: [{ lockX: 'player', offsetPx: 0, count: 2, interval: 0.2, speed: 260 }],
          telegraph: 0.5, telegraphKind: 'aimLine', cooldown: 1.8,
          gap: '조준선이 0.5초 먼저 뜨고 두 발이 한 줄로 날아온다. 옆으로 반걸음만 움직이면 된다.'
        },
        braveDash: {
          name: '맹장의 돌격', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.28, speed: 990, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          telegraph: 0.80, telegraphKind: 'chargeRail', cooldown: 2.3,
          gap: '폭 64픽셀 직선 레일이 0.8초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.28초 기 모으기 뒤 990픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        }
      },
      phases: [
        { phase: 1, name: '하북의 맹장', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.85, loop: ['arrowFan', 'aimShot'] },
        { phase: 2, name: '전열을 무너뜨린다', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.78, loop: ['arrowFan', 'aimShot', 'braveDash'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.72, loop: ['arrowFan', 'braveDash', 'aimShot'] }
      ]
    },

    /* ============ 3-1 W10·W15 문추 (3-1 구간 최종·repeatFinal) ============ */
    '문추': {
      order: 5, stage: '3-1', wave: 10, team: '원소군', epithet: '하북의 쌍벽',
      hp: 96000, hpSource: '제안(3-1 강 구간, 진궁 88000 기준 +9%)',
      finalWaveHp: 175000, finalWaveSpeedMul: 1.08,
      finalWaveNote: '3-1은 우두머리가 둘뿐이라 15물결에 문추가 결전 형태로 다시 나온다. 체력 175000, 탄속 +8%.',
      weak: '화염', finalBoss: true,
      identity: '쌍벽다운 속사형. 좌우 두 줄기 연사와 도끼 부채로 쏟아 붓고, 띠 예고 돌진으로 거리를 좁힌다. 25% 이하에서 미끼를 벗어 던진 듯한 최후 연사를 퍼붓는다.',
      projectileMix: ['proj_arrow', 'proj_axe'],
      counterplay: '속사 두 줄기는 정가운데 50° 통로가 비어 있고, 도끼 부채는 21° 간격 틈으로. 돌진은 띠 밖으로. 최후 연사는 정중앙 28° 구멍으로 들어간다.',
      patterns: {
        arrowStreams: {
          name: '쌍벽 속사', type: 'volley', projectile: 'proj_arrow',
          radius: 9, damage: 280,
          streams: [
            { angleDeg: -25, count: 3, interval: 0.14, speed: 270 },
            { angleDeg: 25, count: 3, interval: 0.14, speed: 270 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 2.0,
          gap: '±25° 두 줄기만 쏟아지고 정가운데 50° 통로는 비어 있다. 세 발은 0.14초 간격이라 한 줄만 벗어나면 된다.'
        },
        axeFan: {
          name: '도끼 부채', type: 'fan', projectile: 'proj_axe',
          ways: 5, arcDeg: 84, centerDeg: 0, speed: 215, radius: 13, damage: 320,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 2.2,
          gap: '다섯 갈래가 21° 간격(-42°·-21°·0°·+21°·+42°)이다. 도끼는 느려서 21° 틈으로 걸어 통과한다.'
        },
        truckDash: {
          name: '수레길 돌진', type: 'dash',
          dash: { railWidthPx: 64, maxLengthPx: 760, wallStop: true, chargeSec: 0.30, speed: 960, recoverSec: 1.00, returnSec: 0.45, contactDamage: 340 },
          telegraph: 0.85, telegraphKind: 'chargeRail', cooldown: 2.4,
          gap: '폭 64픽셀 직선 레일이 0.85초 먼저 화면 벽까지 그어지고 잠금 원이 표적을 표시한다. 0.3초 기 모으기 뒤 960픽셀/초로 곧장 돌진해 벽에서 멈추며, 레일 밖으로 반걸음(47픽셀)만 옆으로 나가면 피하고, 벽에 박힌 1.00초 후딜이 공격 창이다.'
        },
        finalVolley: {
          name: '쌍벽 최후의 연사', type: 'fan', projectile: 'proj_arrow', final: true,
          ways: 9, arcDeg: 112, centerDeg: 0, skip: [4], speed: 285, radius: 9, damage: 300,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '아홉 갈래가 14° 간격으로 촘촘하지만 정중앙(4번)을 비워 28° 구멍을 남긴다. 그 구멍으로만 곧장 들어간다.'
        }
      },
      phases: [
        { phase: 1, name: '하북의 속사', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.88, loop: ['arrowStreams', 'axeFan'] },
        { phase: 2, name: '수레를 등진 맹장', hpFromPct: 50, hpToPct: 25, speedMul: 1.03, cooldownMul: 0.92, gapAfterPattern: 0.8, loop: ['arrowStreams', 'truckDash', 'axeFan'] },
        { phase: 3, name: '최종 — 쌍벽 최후의 연사', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.88, gapAfterPattern: 0.72, loop: ['finalVolley', 'truckDash', 'arrowStreams'] }
      ]
    },

    /* ============ 3-2 W5 순우경 ============ */
    '순우경': {
      order: 6, stage: '3-2', wave: 5, team: '원소군', epithet: '오소의 수비장',
      hp: 44000, hpSource: '제안(3-1 안량 42000 기준, 3-2 강 구간 +5%)',
      weak: '뇌', finalBoss: false,
      identity: '술독에 잠긴 방비를 깨우듯 느리고 무거운 원형 장판과 돌 던지기. 빈틈은 넓지만 방심하면 발밑이 잠긴다.',
      projectileMix: ['proj_rock', 'proj_orb'],
      counterplay: '낙석 장판은 양옆 85칸에만 생기니 가운데 82칸 통로나 원 밖으로. 구슬 부채는 21° 간격 틈으로, 돌팔매는 정가운데 90° 통로로.',
      patterns: {
        rockZones: {
          name: '오소 낙석', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -85, radius: 44, delay: 0.75 }, { dxFromPlayer: 85, radius: 44, delay: 0.75 }],
          radius: 44, damage: 330,
          telegraph: 0.75, telegraphKind: 'groundCircle', cooldown: 2.2,
          gap: '플레이어 양옆 85칸에만 반지름 44칸 원이 생긴다. 가운데 82칸 통로나 원 밖으로 피한다.'
        },
        grainFan: {
          name: '군량 구슬 부채', type: 'fan', projectile: 'proj_orb',
          ways: 5, arcDeg: 84, centerDeg: 0, speed: 185, radius: 11, damage: 290,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '다섯 갈래가 21° 간격이다. 느린 구슬이라 21° 틈으로 걸어 지나간다.'
        },
        rockVolley: {
          name: '오소 돌팔매', type: 'volley', projectile: 'proj_rock',
          radius: 12, damage: 330,
          streams: [
            { angleDeg: -45, count: 1, interval: 0, speed: 205 },
            { angleDeg: 45, count: 1, interval: 0, speed: 205 }
          ],
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.8,
          gap: '±45° 두 개만 날아오고 정가운데 90° 통로는 비어 있다. 돌은 느리다.'
        }
      },
      phases: [
        { phase: 1, name: '오소의 방비', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['grainFan', 'rockVolley'] },
        { phase: 2, name: '술잔을 깬다', hpFromPct: 50, hpToPct: 25, speedMul: 1.04, cooldownMul: 0.92, gapAfterPattern: 0.8, loop: ['rockZones', 'grainFan', 'rockVolley'] },
        { phase: 3, name: '격노', hpFromPct: 25, hpToPct: 0, speedMul: 1.08, cooldownMul: 0.9, gapAfterPattern: 0.76, loop: ['grainFan', 'rockVolley', 'rockZones'] }
      ]
    },

    /* ============ 3-2 W10·W15 원소 (3부 클라이맥스·repeatFinal) ============ */
    '원소': {
      order: 7, stage: '3-2', wave: 10, team: '원소군', epithet: '사세삼공의 패자',
      hp: 102000, hpSource: '제안(3-2 강 구간, 문추 96000 기준 +6%)',
      finalWaveHp: 190000, finalWaveSpeedMul: 1.08,
      finalWaveNote: '3-2는 원소가 10물결과 15물결 결전에 다시 나온다. 결전 체력 190000, 탄속 +8%.',
      weak: '화염', finalBoss: true,
      identity: '대군을 지휘하듯 판을 넓게 채우는 광역형. 가운데 뚫린 아홉 갈래 일제 사격과 조준선, 하북 기병 소환, 양옆 불길 장판으로 압박한다. 25% 이하에서 사주 최후의 일제 사격.',
      projectileMix: ['proj_arrow', 'proj_rock'],
      counterplay: '일제 사격은 정중앙 구멍으로, 조준은 옆으로 반걸음. 불길 장판은 가운데 통로로. 기병은 소환 후 5초 휴식 동안 정리한다. 최후 사격은 정중앙 24° 구멍으로.',
      patterns: {
        grandFan: {
          name: '사주 대군 일제 사격', type: 'fan', projectile: 'proj_arrow',
          ways: 9, arcDeg: 104, centerDeg: 0, skip: [4], speed: 250, radius: 9, damage: 270,
          telegraph: 0.5, telegraphKind: 'muzzleFlash', cooldown: 1.9,
          gap: '아홉 갈래 가운데 정중앙(4번)을 비워 26° 구멍을 남긴다. 그 구멍으로 곧장 들어간다.'
        },
        commandAim: {
          name: '본진 조준', type: 'aimLine', projectile: 'proj_arrow',
          radius: 9, damage: 280,
          lines: [{ lockX: 'player', offsetPx: 0, count: 2, interval: 0.2, speed: 270 }],
          telegraph: 0.55, telegraphKind: 'aimLine', cooldown: 1.8,
          gap: '조준선이 0.55초 먼저 뜨고 두 발이 한 줄로 날아온다. 옆으로 반걸음만 움직이면 된다.'
        },
        fireZones: {
          name: '관도 불길', type: 'groundZone', projectile: 'proj_rock',
          zones: [{ dxFromPlayer: -90, radius: 44, delay: 0.7 }, { dxFromPlayer: 90, radius: 44, delay: 0.7 }],
          radius: 44, damage: 330,
          telegraph: 0.7, telegraphKind: 'groundCircle', cooldown: 2.2,
          gap: '양옆 90칸에만 반지름 44칸 불길 원이 생긴다. 가운데 92칸 통로로 지나간다.'
        },
        cavalrySummon: {
          name: '하북 기병 소환', type: 'summon',
          summon: { unit: 'enemy', fallbackUnit: 'enemy', count: 2, maxAlive: 4, spawnOffsetsPx: [-120, 120], lifetimeSec: 14 },
          telegraph: 0.6, telegraphKind: 'castCircle', cooldown: 5.0,
          gap: '소환은 우두머리 좌우 ±120칸에서만 나오며 화면에 최대 4명까지다. 소환 뒤 5초 휴식 동안 기병을 정리할 수 있다.'
        },
        finalBarrage: {
          name: '사주 최후의 일제 사격', type: 'fan', projectile: 'proj_arrow', final: true,
          ways: 11, arcDeg: 120, centerDeg: 0, skip: [5], speed: 275, radius: 9, damage: 300,
          telegraph: 0.55, telegraphKind: 'muzzleFlash', cooldown: 1.5,
          gap: '열한 갈래 가운데 정중앙(5번)을 비워 24° 구멍을 남긴다. 촘촘해 보여도 구멍은 매번 같은 자리다.'
        }
      },
      phases: [
        { phase: 1, name: '사주의 대군', hpFromPct: 100, hpToPct: 50, speedMul: 1.0, cooldownMul: 1.0, gapAfterPattern: 0.9, loop: ['grandFan', 'commandAim'] },
        { phase: 2, name: '오소가 타오른다', hpFromPct: 50, hpToPct: 25, speedMul: 1.04, cooldownMul: 0.9, gapAfterPattern: 0.8, loop: ['grandFan', 'cavalrySummon', 'fireZones', 'commandAim'] },
        { phase: 3, name: '최종 — 사주 최후의 일격', hpFromPct: 25, hpToPct: 0, speedMul: 1.06, cooldownMul: 0.86, gapAfterPattern: 0.7, loop: ['finalBarrage', 'fireZones', 'cavalrySummon'] }
      ]
    }
  };

  /* ---------------------------------------------------------
     4. 각도 변환 · 공정함 자동 점검 (boss_patterns.js validate 와 같은 기준)
     --------------------------------------------------------- */
  function angleRad(deg) { return Math.PI / 2 + deg * Math.PI / 180; }

  function validate() {
    var errors = [], warnings = [];
    var MAX_SPEED = 320, MAX_DMG = 380;

    BOSS_ORDER.forEach(function (name) {
      var b = PATTERNS[name];
      if (!b) { errors.push(name + ': 우두머리 패턴 데이터 없음'); return; }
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
          if (pat.type === 'fan' || pat.type === 'sweep') {
            if (pat.speed * spdMul > MAX_SPEED + 0.01) errors.push(name + '.' + pid + ': 탄속 초과 ' + (pat.speed * spdMul));
          }
          if (pat.type === 'volley') {
            (pat.streams || []).forEach(function (s) {
              var sp = s.speed * spdMul;
              if (sp > MAX_SPEED + 0.01) errors.push(name + '.' + pid + ': 탄속 초과 ' + sp);
            });
            if (!pat.streams || !pat.streams.length) errors.push(name + '.' + pid + ': volley 줄기(streams)가 없다');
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
            if (!pat.zones || !pat.zones.length) errors.push(name + '.' + pid + ': groundZone zones 가 없다');
          }
          if (pat.type !== 'summon' && pat.type !== 'dash') {
            if (!(pat.damage > 0)) errors.push(name + '.' + pid + ': 피해(damage) 값이 없다');
            else if (pat.damage > MAX_DMG) errors.push(name + '.' + pid + ': 피해 상한 초과 ' + pat.damage);
          }
          if (pat.type === 'dash' && !(pat.dash && pat.dash.contactDamage > 0)) errors.push(name + '.' + pid + ': 돌진 접촉 피해가 없다');
          if (!pat.gap) errors.push(name + '.' + pid + ': 빈틈 설명(gap)이 없다');
          if (pat.projectile && !PROJECTILES[pat.projectile]) errors.push(name + '.' + pid + ': 없는 탄 종류 ' + pat.projectile);
          if (pat.type === 'summon') {
            if (!pat.summon || pat.summon.maxAlive > 4) errors.push(name + '.' + pid + ': 소환 상한이 4명을 넘는다');
            if (pat.summon) {
              (pat.summon.spawnOffsetsPx || []).forEach(function (x) { if (x === 0) errors.push(name + '.' + pid + ': 소환이 우두머리 정중앙에서 나온다'); });
            }
          }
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
      if (!b.finalBoss && phases[2]) {
        phases[2].loop.forEach(function (pid) {
          var pat = b.patterns[pid];
          if (pat && pat.final) errors.push(name + ': 구간 중간 우두머리인데 최종 패턴이 있다');
        });
      }
      if (b.finalBoss && phases[2]) {
        var hasFinal = phases[2].loop.some(function (pid) { var pat = b.patterns[pid]; return pat && pat.final; });
        if (!hasFinal) errors.push(name + ': 구간 최종 우두머리인데 25% 이하 최종 패턴이 없다');
      }
    });

    // 구간-우두머리 연결 확인
    Object.keys(STAGES).forEach(function (sid) {
      var st = STAGES[sid];
      Object.keys(st.bossWaves).forEach(function (w) {
        var nm = st.bossWaves[w];
        if (!BOSSES[nm]) errors.push('구간 ' + sid + ' ' + w + '물결: 도감·대사가 없는 우두머리 ' + nm);
        else if (PATTERNS[nm] && String(PATTERNS[nm].stage) !== sid) errors.push('구간 ' + sid + ': ' + nm + ' 패턴의 stage 가 다르다');
      });
    });

    return { ok: errors.length === 0, errors: errors, warnings: warnings, checkedBosses: BOSS_ORDER.length };
  }

  /* ---------------------------------------------------------
     5. 조회 도우미
     --------------------------------------------------------- */
  var STAGE_ALIAS = {
    yeopo: '2-2', '여포전': '2-2', '하비': '2-2', '하비성': '2-2',
    baima: '3-1', '백마': '3-1', '연진': '3-1', '백마연진': '3-1',
    guandu: '3-2', '관도': '3-2', '관도대전': '3-2', '오소': '3-2', '관도결전': '3-2'
  };

  function stage(id) {
    if (id == null) return null;
    var key = STAGE_ALIAS[id] || id;
    return STAGES[key] || null;
  }
  function boss(name) { return BOSSES[name] || null; }
  function bossesOfStage(id) {
    var st = stage(id);
    if (!st) return [];
    var out = [];
    for (var w in st.bossWaves) {
      if (!Object.prototype.hasOwnProperty.call(st.bossWaves, w)) continue;
      var b = BOSSES[st.bossWaves[w]];
      if (b) out.push({ wave: Number(w), boss: b });
    }
    return out.sort(function (a, b2) { return a.wave - b2.wave; });
  }
  function pattern(bossName, patternId) {
    var b = PATTERNS[bossName];
    return (b && b.patterns && b.patterns[patternId]) || null;
  }
  /** 현재 체력 비율(0~1)에 해당하는 페이즈. 경계값은 아래 페이즈에 속한다(정확히 50% → 2페이즈). */
  function phaseFor(bossName, hpRatio) {
    var b = PATTERNS[bossName];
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
    console.warn('[TANGTANG_DATA.part2Guandu] 공정함 점검 실패:', AUDIT.errors);
  }

  T.part2Guandu = {
    version: 1,
    updated: '2026-12-19',
    sources: [
      'docs/design/spec/07-story-history.md §3·§4',
      'docs/design/spec/04-enemies-bosses.md',
      'docs/design/rework-decisions.md (D2·D8·D11·D15·D33·D36·D41·D43·D46·D50)',
      'game/tangtang/data/story_dialogues.js · boss_patterns.js (같은 필드 이름·같은 공정함 기준)'
    ],
    meta: {
      locale: 'ko-KR',
      textRules: '화면 표시 문장에는 영어·외래어를 쓰지 않는다. 한자는 hanja 필드에만 둔다.',
      part: '2부 여포전(하비) + 3부 관도대전(백마·연진·오소·관도)',
      bossCount: 7,
      stageIds: ['2-2', '3-1', '3-2'],
      bossOrder: BOSS_ORDER,
      stageIdNote: '구간 번호(2-2·3-1·3-2)와 우두머리 배치는 2부·3부 로드맵이 유동 편성이라 [제안]이다. 2-1은 기존 동탁전(story_dialogues.js)이 쓰고 있다.',
      portraitNote: '7명의 전용 그림 키는 아직 없다. portrait 값은 [제안] 키이며, 그림이 없으면 UI가 글자 표식으로 대신한다.',
      hpNote: '체력·속도·쿨타임은 모두 [제안]이다. 기존 2-1 동탁전(32000·76000·140000)과 1부 값을 기준으로 잡았다.',
      affinityNote: 'repeatFinal 구간(3-1 문추, 3-2 원소)은 1-2 한충처럼 10물결 약점(화염)을 적고, 15물결 결전은 finalWaveHp·finalWaveSpeedMul 로 따로 적는다.',
      historicalNote: '연의·정사 고증은 《삼국지연의》 해당 회차와 《삼국지》(진수)·배송지 주·《후한서》를 대조했다. 불확실한 것은 화면 문구에 단정하지 않았다.'
    },
    stages: STAGES,
    bosses: BOSSES,
    bossOrder: BOSS_ORDER,
    patterns: PATTERNS,
    conventions: CONVENTIONS,
    projectiles: PROJECTILES,
    fairness: FAIRNESS,
    audit: AUDIT,
    stage: stage,
    boss: boss,
    bossesOfStage: bossesOfStage,
    pattern: pattern,
    phaseFor: phaseFor,
    angleRad: angleRad,
    validate: validate
  };
})();
