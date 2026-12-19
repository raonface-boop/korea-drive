/* =========================================================
   《삼국질주기》 이야기 · 도감 · 뽑기 결과 UI 모듈 (CutsceneUI)
   파일: game/tangtang/modules/cutscene_ui.js
   사용: index.html 에서 game.js 보다 먼저
        <script src="data/story_dialogues.js?v=73"></script>
        <script src="data/generals_data.js?v=73"></script>
        <script src="data/equipment_data.js?v=73"></script>   (선택: part2_guandu_data.js)
        <script src="modules/cutscene_ui.js?v=1"></script>
        코드에서는 window.TANGTANG_MODULES.CutsceneUI 로 접근한다.

   이 모듈이 읽는 데이터
   - window.TANGTANG_DATA.story       : stage(id) · boss(name) · stages · bosses
   - window.TANGTANG_DATA.generals    : byName[name] · list
   - window.TANGTANG_DATA.equipment   : grades · slots · chests · drawChest/drawChestMany 결과
   - window.TANGTANG_DATA.part2Guandu : 있으면 stage(id) · bosses[name] 를 이어서 찾는다(선택)

   공개 API (모두 DOM · 인라인 스타일 · 주입 <style> 만 써서 외부 CSS 에 기대지 않는다)
   1) playStageIntro(stageId, onDone)
        구간 입장 이야기 3줄 컷신. 화자 초상 + 이름 + 대사 타자기 효과 + 건너뛰기 / 다음 버튼.
   2) showBossBanner(bossName)
        우두머리 등장 시 화면 위에서 내려오는 띠. 2.5초 뒤 스스로 내려간다.
   3) openCodexDetail(bossOrGeneralName)
        도감 상세. '연의 이야기 / 정사 기록' 탭 전환 모달.
   4) openChestResult(results, options?)
        비취 · 황금 상자 1회/10회 뽑기 결과 카드 팝업. 등급별 테두리 색 · 표식 · 신규/보유 표시.
   그 밖에 closeAll(), isOpen(), 조회 도우미(findStage · findBoss · findGeneral · codexModel ·
   normalizeChestResults · gradeInfo · portraitFor)를 내보낸다.

   화면에 보이는 문장에는 영어 · 외래어를 쓰지 않는다(지침). 등급 이름은 equipment_data.js 의
   공식 표기(일반 · 고급 · 레어 · 유니크)를 그대로 읽어 쓴다.
   문서 객체가 없는 환경(검증 스크립트)에서는 아무것도 그리지 않고 안전하게 끝난다.
   ========================================================= */
window.TANGTANG_MODULES = window.TANGTANG_MODULES || {};
(function () {
  'use strict';

  var M = window.TANGTANG_MODULES;
  var VERSION = 1;
  var STYLE_ID = 'tt-cutscene-ui-style';
  var TYPE_MS = 26;            /* 타자기 한 글자 간격(밀리초) */
  var BANNER_MS = 2500;        /* 우두머리 띠 자동 퇴장(밀리초) */

  /* ---------------------------------------------------------
     0. 초상 경로 · 세력 색 · 등급 표
     --------------------------------------------------------- */
  var PORTRAIT_SRC = {
    /* 1부 황건적 · 동탁전 (story_dialogues.js portrait 키 — game.js SPRITE_SRC 와 같은 경로) */
    boss: './assets/enemies/boss_jeongwonji/idle.webp',
    bossBaewonso: './assets/enemies/boss_baewonso/idle.webp',
    bossJangmanseong: './assets/enemies/boss_jangmanseong/idle.webp',
    bossPajae: './assets/enemies/boss_pajae/idle.webp',
    bossHanchung: './assets/enemies/boss_hanchung/idle.webp',
    bossJangbo: './assets/enemies/boss_jangbo/idle.webp',
    bossJangryang: './assets/enemies/boss_jangryang/idle.webp',
    bossJanggak: './assets/enemies/boss_janggak/idle.webp',
    bossHwaeung: './assets/enemies/boss_hwaeung/idle.webp',
    bossSeoyeong: './assets/enemies/boss_seoyeong/idle.webp',
    bossDongtak: './assets/enemies/boss_dongtak/idle.webp',
    /* 2부 여포전 · 3부 관도대전 — 전용 그림이 아직 없으므로 [제안] 키. 그림이 없으면 글자 표식으로 대신한다. */
    bossJangpae: './assets/enemies/boss_jangpae/idle.webp',
    bossJingung: './assets/enemies/boss_jingung/idle.webp',
    bossYeopo: './assets/enemies/boss_yeopo/idle.webp',
    bossAnryang: './assets/enemies/boss_anryang/idle.webp',
    bossMunchou: './assets/enemies/boss_munchou/idle.webp',
    bossSunugyeong: './assets/enemies/boss_sunugyeong/idle.webp',
    bossWonso: './assets/enemies/boss_wonso/idle.webp'
  };

  var GENERAL_IMG = {
    '관우': './assets/generals/guanyu_neo_front.webp?v=85',
    '장비': './assets/generals/zhangfei_neo_front.webp?v=85',
    '손책': './assets/generals/sunce_neo_front.webp?v=85',
    '태사자': './assets/generals/taishici_neo_front.webp?v=85',
    '장료': './assets/generals/zhangliao_neo_front.webp?v=85',
    '서황': './assets/generals/xuhuang_neo_front.webp?v=85'
  };

  var TEAM_COLORS = {
    '황건': '#e0a800',
    '동탁군': '#7d4bb5',
    '여포군': '#c53b32',
    '원소군': '#2f6fb5',
    '해설': '#6b5842',
    '촉': '#2f8f5b',
    '위': '#2f6fb5',
    '오': '#c53b32'
  };

  /* 등급 기본값(equipment_data.js 의 GRADES 가 있으면 이름을 그것으로 덮어쓴다) */
  var GRADES = {
    common:   { id: 'common',   name: '일반',   color: '#7d828c', bg: '#f2efe6', mark: '●' },
    advanced: { id: 'advanced', name: '고급',   color: '#2e9e56', bg: '#e6f4e9', mark: '◆' },
    rare:     { id: 'rare',     name: '레어',   color: '#2f6fd0', bg: '#e6effd', mark: '★' },
    unique:   { id: 'unique',   name: '유니크', color: '#c98a00', bg: '#fff3cf', mark: '★' }
  };
  var GRADE_ORDER = ['common', 'advanced', 'rare', 'unique'];
  var GRADE_ALIAS = { '일반': 'common', '고급': 'advanced', '희귀': 'rare', '전설': 'unique' };

  var SLOT_LABEL = { helm: '투구', armor: '갑옷', boots: '신발', gloves: '장갑' };
  var STAT_ORDER = ['attack', 'hp', 'speedPct', 'critPct'];
  var STAT_LABEL = { attack: '공격력', hp: '체력', speedPct: '이동속도', critPct: '치명타' };

  /* ---------------------------------------------------------
     1. 기본 도우미
     --------------------------------------------------------- */
  function doc() { return (typeof document !== 'undefined') ? document : null; }
  function data() { return (typeof window !== 'undefined' && window.TANGTANG_DATA) || {}; }

  function later(fn, ms) {
    if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') return window.setTimeout(fn, ms);
    if (typeof setTimeout === 'function') return setTimeout(fn, ms);
    return null;
  }
  function cancelLater(id) {
    if (id == null) return;
    if (typeof window !== 'undefined' && typeof window.clearTimeout === 'function') { window.clearTimeout(id); return; }
    if (typeof clearTimeout === 'function') clearTimeout(id);
  }

  function addEv(node, type, fn) { if (node && typeof node.addEventListener === 'function') node.addEventListener(type, fn); }
  function remEv(node, type, fn) { if (node && typeof node.removeEventListener === 'function') node.removeEventListener(type, fn); }
  function setText(node, text) { if (node) node.textContent = (text == null ? '' : String(text)); }
  function clearChildren(node) { if (!node) return; while (node.firstChild) node.removeChild(node.firstChild); }
  function el(tag, cls) {
    var d = doc();
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }
  function btn(label, cls) {
    var b = el('button', cls || 'ttc-btn');
    b.setAttribute('type', 'button');
    setText(b, label);
    return b;
  }
  function append(parent, child) { if (parent && child) parent.appendChild(child); return child; }
  function removeNode(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }

  /* ---------------------------------------------------------
     2. 스타일 주입 (외부 CSS 의존 없음)
     --------------------------------------------------------- */
  var CSS = [
    '.ttc-overlay{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(20,12,8,.74);box-sizing:border-box;font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;-webkit-tap-highlight-color:transparent;animation:ttcFade .16s ease-out}',
    '.ttc-overlay *{box-sizing:border-box}',
    '.ttc-panel{width:100%;max-width:430px;max-height:92vh;display:flex;flex-direction:column;background:#f8ebc8;color:#23160a;border:4px solid #1a120b;border-radius:20px;box-shadow:8px 8px 0 #1a120b;overflow:hidden;animation:ttcPop .2s cubic-bezier(.2,1.4,.5,1);font-family:inherit}',
    '.ttc-btn{flex:1 1 0;min-height:52px;border:3px solid #1a120b;border-radius:14px;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:18px;font-weight:900;cursor:pointer;box-shadow:0 5px 0 #1a120b;background:#fffdf5;color:#1a120b;touch-action:manipulation;padding:0 10px;line-height:1.15}',
    '.ttc-btn:active{transform:translateY(4px);box-shadow:0 1px 0 #1a120b}',
    '.ttc-btn-skip{flex:0 0 34%;background:#e9d7a8;font-size:16px}',
    '.ttc-btn-next{background:#e8452c;color:#fff;text-shadow:-1.5px -1.5px 0 #140b05,0 -1.5px 0 #140b05,1.5px -1.5px 0 #140b05,-1.5px 0 0 #140b05,1.5px 0 0 #140b05,-1.5px 1.5px 0 #140b05,0 1.5px 0 #140b05,1.5px 1.5px 0 #140b05,0 2.5px 0 #140b05}',
    '.ttc-btn-ok{background:#ffd23f}',
    '.ttc-btn-close{flex:0 0 auto;width:46px;height:46px;min-height:46px;border-radius:12px;padding:0;font-size:20px;background:#fffdf5}',
    /* --- 입장 컷신 --- */
    '.ttc-cs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px 10px;background:#ffd23f;border-bottom:4px solid #1a120b}',
    '.ttc-cs-headl{min-width:0}',
    '.ttc-cs-sub{display:inline-block;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;background:#1a120b;color:#ffd23f;font-size:12.5px;font-weight:900;padding:2px 9px;border-radius:999px;letter-spacing:.3px}',
    '.ttc-cs-title{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:21px;font-weight:900;line-height:1.2;margin-top:4px}',
    '.ttc-cs-place{font-size:13px;font-weight:800;color:#5a3b12;margin-top:2px}',
    '.ttc-cs-progress{flex:0 0 auto;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:13px;font-weight:900;background:#fffdf5;border:2px solid #1a120b;border-radius:999px;padding:3px 9px;white-space:nowrap}',
    '.ttc-cs-entry{padding:8px 14px;font-size:13.5px;line-height:1.45;background:#fff7df;border-bottom:3px dashed #1a120b;color:#4a3520;font-weight:700;word-break:keep-all}',
    '.ttc-cs-stage{display:flex;gap:12px;padding:16px 14px 14px;align-items:flex-end;cursor:pointer;min-height:196px;background:radial-gradient(circle at 50% 28%, #ffe9a8 0%, #f3d98f 58%, #e4bf66 100%);touch-action:manipulation;-webkit-user-select:none;user-select:none}',
    '.ttc-cs-avatar-host{flex:0 0 auto}',
    '.ttc-avatar{position:relative;width:112px;height:112px;border:4px solid #1a120b;border-radius:18px;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:4px 4px 0 #1a120b;background:#e0a800}',
    '.ttc-avatar-fallback{font-size:54px;font-weight:900;color:#fff;text-shadow:0 1.5px 0 rgba(0,0,0,.45);line-height:1}',
    '.ttc-avatar-img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;display:block}',
    '.ttc-cs-bubble{position:relative;flex:1 1 auto;min-width:0;min-height:112px;background:#fffdf5;border:4px solid #1a120b;border-radius:16px 16px 16px 4px;padding:10px 12px 12px;box-shadow:4px 4px 0 #1a120b}',
    '.ttc-cs-who{display:flex;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap}',
    '.ttc-speaker{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:18px;font-weight:900;line-height:1.1}',
    '.ttc-team{display:inline-block;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:12px;font-weight:900;padding:1px 8px;border-radius:999px;background:#1a120b;color:#fff;line-height:1.5}',
    '.ttc-cs-text{font-size:17px;line-height:1.52;font-weight:700;min-height:3.1em;word-break:keep-all;color:#23160a}',
    '.ttc-cs-foot{display:flex;gap:10px;padding:12px 14px;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px));background:#f1dfae;border-top:4px solid #1a120b}',
    /* --- 우두머리 등장 띠 --- */
    '.ttc-banner{position:fixed;left:0;right:0;top:0;z-index:9500;margin:0 auto;width:100%;max-width:540px;padding-top:env(safe-area-inset-top,0px);transform:translateY(-130%);opacity:0;transition:transform .28s cubic-bezier(.2,1.3,.4,1),opacity .22s ease;pointer-events:auto;cursor:pointer;font-family:"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;-webkit-tap-highlight-color:transparent}',
    '.ttc-banner-inner{position:relative;margin:10px 12px 0;background:#1a120b;color:#fff7df;border:4px solid #1a120b;border-radius:16px;box-shadow:0 6px 0 rgba(0,0,0,.35);overflow:hidden}',
    '.ttc-banner-stripe{position:absolute;left:0;top:0;bottom:0;width:12px;background:#e8452c}',
    '.ttc-banner-body{padding:9px 14px 10px 24px}',
    '.ttc-banner-top{display:flex;align-items:center;flex-wrap:wrap;gap:6px}',
    '.ttc-banner-label{display:inline-block;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;background:#e8452c;color:#fff;font-size:12px;font-weight:900;padding:2px 8px;border-radius:999px;line-height:1.5}',
    '.ttc-banner-name{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:22px;font-weight:900;line-height:1.15;color:#fff7df}',
    '.ttc-banner-epithet{font-size:13px;font-weight:800;color:#ffd23f}',
    '.ttc-banner-line{font-size:15px;line-height:1.42;margin-top:4px;font-weight:700;color:#fff7df;word-break:keep-all}',
    /* --- 공통 팝업(도감·뽑기) --- */
    '.ttc-pop-head{display:flex;align-items:center;gap:8px;padding:12px 12px 10px 14px;background:#ffd23f;border-bottom:4px solid #1a120b}',
    '.ttc-pop-titlewrap{flex:1 1 auto;min-width:0}',
    '.ttc-pop-title{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:20px;font-weight:900;line-height:1.15}',
    '.ttc-pop-hanja{font-size:13px;font-weight:800;opacity:.72;margin-left:6px}',
    '.ttc-pop-sub{font-size:13px;font-weight:800;color:#5a3b12;margin-top:2px}',
    '.ttc-tabs{display:flex;gap:8px;background:#f1dfae;border-bottom:4px solid #1a120b;padding:8px 10px 0}',
    '.ttc-tab{flex:1 1 0;min-height:46px;border:3px solid #1a120b;border-bottom:none;border-radius:12px 12px 0 0;background:#e5cf98;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:16px;font-weight:900;color:#6b5327;cursor:pointer;padding:0 6px;touch-action:manipulation;position:relative;top:3px}',
    '.ttc-tab-on{background:#fffdf5;color:#1a120b;top:0;padding-bottom:3px}',
    '.ttc-codex-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px 16px;background:#fffdf5;flex:1 1 auto;min-height:120px}',
    '.ttc-codex-heading{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:17px;font-weight:900;color:#a2291b;line-height:1.3;margin-bottom:7px}',
    '.ttc-codex-text{font-size:16px;line-height:1.68;font-weight:700;word-break:keep-all;color:#2b1c0d;white-space:pre-wrap}',
    '.ttc-codex-info{margin:13px 0 0;display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:13.5px;background:#f8ebc8;border:2px solid #1a120b;border-radius:12px;padding:8px 10px}',
    '.ttc-codex-info dt{font-weight:900;color:#7a5216;white-space:nowrap}',
    '.ttc-codex-info dd{margin:0;font-weight:700;word-break:keep-all}',
    '.ttc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
    '.ttc-chip{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:13px;font-weight:800;padding:3px 10px;border-radius:999px;background:#ffe28a;border:2px solid #1a120b;color:#3b2609}',
    '.ttc-pop-foot{padding:10px 14px;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px));border-top:4px solid #1a120b;background:#f1dfae;display:flex;gap:10px}',
    /* --- 뽑기 결과 --- */
    '.ttc-chest-summary{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px 0;background:#fffdf5;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:13px;font-weight:900}',
    '.ttc-chest-sum{padding:2px 9px;border-radius:999px;border:2px solid #1a120b;background:#f1dfae;line-height:1.5}',
    '.ttc-chest-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 14px;background:#fffdf5;flex:1 1 auto}',
    '.ttc-chest-grid{display:grid;gap:8px}',
    '.ttc-chest-card{position:relative;display:flex;flex-direction:column;align-items:center;border:4px solid #7d828c;border-radius:14px;background:#f2efe6;padding:6px 4px 7px;box-shadow:3px 3px 0 #1a120b;text-align:center;min-width:0;animation:ttcCardIn .28s cubic-bezier(.2,1.5,.5,1) both}',
    '.ttc-chest-card-single{padding:16px 14px 16px;border-radius:18px;box-shadow:6px 6px 0 #1a120b}',
    '.ttc-chest-tags{width:100%;display:flex;justify-content:space-between;align-items:center;gap:3px;margin-bottom:5px}',
    '.ttc-grade-pill{display:inline-block;font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:11px;font-weight:900;color:#fff;padding:1px 6px;border-radius:999px;border:2px solid #1a120b;white-space:nowrap;line-height:1.5}',
    '.ttc-new-badge{display:inline-block;font-size:10.5px;font-weight:900;padding:1px 6px;border-radius:999px;border:2px solid #1a120b;white-space:nowrap;line-height:1.5}',
    '.ttc-badge-new{background:#e8452c;color:#fff}',
    '.ttc-badge-owned{background:#d8cfb8;color:#4d3d24}',
    '.ttc-chest-icon{position:relative;width:46px;height:46px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:#fff8e2;border:2px solid rgba(26,18,11,.25);margin:0 auto 4px;overflow:hidden}',
    '.ttc-chest-icon img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;display:block}',
    '.ttc-chest-icon-fb{font-size:19px;font-weight:900;color:#5a3b12;line-height:1}',
    '.ttc-chest-card-single .ttc-chest-icon{width:92px;height:92px;border-radius:18px;margin-bottom:10px}',
    '.ttc-chest-card-single .ttc-chest-icon-fb{font-size:40px}',
    '.ttc-chest-name{font-family:\"Gmarket Sans\",\"GmarketSansBold\",\"Pretendard\",\"Noto Sans KR\",sans-serif;font-size:12.5px;font-weight:900;line-height:1.2;word-break:keep-all;color:#23160a}',
    '.ttc-chest-card-single .ttc-chest-name{font-size:22px}',
    '.ttc-chest-slot{font-size:10.5px;font-weight:800;color:#6b5327;margin-top:2px;line-height:1.3}',
    '.ttc-chest-card-single .ttc-chest-slot{font-size:14px}',
    '.ttc-chest-stat{font-size:10.5px;font-weight:800;color:#3b2609;margin-top:3px;line-height:1.28;word-break:keep-all}',
    '.ttc-chest-card-single .ttc-chest-stat{font-size:15px}',
    '.ttc-chest-pity{font-size:10px;font-weight:900;color:#a2291b;margin-top:2px;line-height:1.3}',
    '.ttc-chest-card-single .ttc-chest-pity{font-size:13px}',
    '@keyframes ttcFade{from{opacity:0}to{opacity:1}}',
    '@keyframes ttcPop{from{transform:scale(.86) translateY(10px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}',
    '@keyframes ttcCardIn{from{transform:scale(.6) translateY(8px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}',
    '@media (prefers-reduced-motion: reduce){.ttc-panel,.ttc-overlay,.ttc-chest-card{animation:none}.ttc-banner{transition:none}}',
    '@media (max-height:640px){.ttc-cs-stage{min-height:150px;padding:10px 12px 10px}.ttc-avatar{width:88px;height:88px}.ttc-cs-text{font-size:15.5px;min-height:2.6em}}'
  ].join('\n');

  var styleNode = null;
  function ensureStyle() {
    var d = doc();
    if (!d) return null;
    if (styleNode && styleNode.parentNode) return styleNode;
    if (typeof d.getElementById === 'function') {
      var found = d.getElementById(STYLE_ID);
      if (found) { styleNode = found; return found; }
    }
    var s = d.createElement('style');
    s.setAttribute('id', STYLE_ID);
    s.textContent = CSS;
    var host = d.head || d.body || d.documentElement;
    if (host) host.appendChild(s);
    styleNode = s;
    return s;
  }

  /* ---------------------------------------------------------
     3. 상태 · 스크롤 잠금 · 키보드
     --------------------------------------------------------- */
  var state = { intro: null, banner: null, codex: null, chest: null };
  var scrollLock = 0;
  var savedOverflow = null;
  var keyBound = false;

  function lockScroll() {
    var d = doc();
    if (!d || !d.body || !d.body.style) return;
    if (scrollLock === 0) {
      savedOverflow = d.body.style.overflow;
      d.body.style.overflow = 'hidden';
    }
    scrollLock += 1;
  }
  function unlockScroll() {
    var d = doc();
    if (!d || !d.body || !d.body.style) return;
    scrollLock = Math.max(0, scrollLock - 1);
    if (scrollLock === 0) d.body.style.overflow = savedOverflow || '';
  }

  function onKeyDown(e) {
    if (!e) return;
    var k = e.key;
    var prevent = function () { if (typeof e.preventDefault === 'function') e.preventDefault(); };
    if (state.intro) {
      if (k === 'Enter' || k === ' ' || k === 'Spacebar' || k === 'ArrowRight') { prevent(); state.intro.next(); }
      else if (k === 'Escape') { prevent(); state.intro.skip(); }
      return;
    }
    if (state.chest) {
      if (k === 'Escape' || k === 'Enter' || k === ' ') { prevent(); state.chest.close(); }
      return;
    }
    if (state.codex) {
      if (k === 'Escape') { prevent(); state.codex.close(); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { prevent(); state.codex.setTab(state.codex.tab() === 'romance' ? 'history' : 'romance'); }
    }
  }
  function bindKeys() {
    var d = doc();
    if (!d || keyBound || typeof d.addEventListener !== 'function') return;
    d.addEventListener('keydown', onKeyDown);
    keyBound = true;
  }

  /* ---------------------------------------------------------
     4. 데이터 조회 도우미
     --------------------------------------------------------- */
  function findStage(id) {
    var D = data();
    var st = null;
    if (D.story) {
      if (typeof D.story.stage === 'function') st = D.story.stage(id);
      if (!st && D.story.stages) st = D.story.stages[id] || null;
    }
    if (!st && D.part2Guandu) {
      if (typeof D.part2Guandu.stage === 'function') st = D.part2Guandu.stage(id);
      if (!st && D.part2Guandu.stages) st = D.part2Guandu.stages[id] || null;
    }
    return st || null;
  }

  function findBoss(name) {
    var D = data();
    var b = null;
    if (D.story) {
      if (typeof D.story.boss === 'function') b = D.story.boss(name);
      if (!b && D.story.bosses) b = D.story.bosses[name] || null;
    }
    if (!b && D.part2Guandu) {
      if (typeof D.part2Guandu.boss === 'function') b = D.part2Guandu.boss(name);
      if (!b && D.part2Guandu.bosses) b = D.part2Guandu.bosses[name] || null;
    }
    return b || null;
  }

  function findGeneral(name) {
    var D = data();
    var G = D.generals;
    if (!G) return null;
    if (G.byName && G.byName[name]) return G.byName[name];
    var list = G.list || G.generals || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].name === name) return list[i];
    }
    return null;
  }

  function teamColor(team) { return TEAM_COLORS[team] || '#e0a800'; }

  function portraitFor(name, portraitKey, team) {
    var src = '';
    var key = portraitKey;
    if (!key && name) {
      var b = findBoss(name);
      if (b && b.portrait) key = b.portrait;
    }
    if (key && PORTRAIT_SRC[key]) src = PORTRAIT_SRC[key];
    if (!src && name && GENERAL_IMG[name]) src = GENERAL_IMG[name];
    return { src: src, initial: (name || '?').charAt(0), color: teamColor(team) };
  }

  function buildAvatar(name, portraitKey, team) {
    var p = portraitFor(name, portraitKey, team);
    var box = el('div', 'ttc-avatar');
    box.style.background = p.color;
    var fb = el('span', 'ttc-avatar-fallback');
    setText(fb, p.initial);
    append(box, fb);
    if (p.src) {
      var img = el('img', 'ttc-avatar-img');
      img.setAttribute('alt', name || '인물');
      img.setAttribute('draggable', 'false');
      img.src = p.src;
      img.onerror = function () { img.style.display = 'none'; };
      append(box, img);
    }
    return box;
  }

  /* ---------------------------------------------------------
     5. 구간 입장 이야기 (playStageIntro)
     --------------------------------------------------------- */
  function playStageIntro(stageId, onDone) {
    var d = doc();
    var doneCalled = false;
    function done() {
      if (doneCalled) return;
      doneCalled = true;
      if (typeof onDone === 'function') {
        try { onDone(); } catch (err) { if (typeof console !== 'undefined' && console.error) console.error(err); }
      }
    }
    if (!d) { done(); return null; }
    var st = findStage(stageId);
    if (!st || !st.cutscene || !st.cutscene.length) { done(); return null; }

    ensureStyle();
    bindKeys();
    if (state.intro) state.intro.skip();

    var lines = st.cutscene;
    var idx = 0;
    var typed = 0;
    var typing = false;
    var timer = null;
    var full = '';
    var closed = false;

    var overlay = el('div', 'ttc-overlay ttc-overlay-intro');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', (st.title || st.id || '구간') + ' 입장 이야기');

    var panel = el('div', 'ttc-panel ttc-panel-intro');
    append(overlay, panel);

    /* 머리말 */
    var head = el('div', 'ttc-cs-head');
    var headL = el('div', 'ttc-cs-headl');
    var sub = el('span', 'ttc-cs-sub');
    setText(sub, st.subtitle || st.id || '');
    var title = el('div', 'ttc-cs-title');
    setText(title, st.title || '');
    var place = el('div', 'ttc-cs-place');
    var placeBits = [];
    if (st.year) placeBits.push(st.year + '년');
    if (st.place) placeBits.push(st.place);
    setText(place, placeBits.join(' · '));
    append(headL, sub); append(headL, title); append(headL, place);
    var prog = el('span', 'ttc-cs-progress');
    append(head, headL); append(head, prog);
    append(panel, head);

    /* 도입 한 문장 */
    if (st.entryLine) {
      var entry = el('div', 'ttc-cs-entry');
      setText(entry, st.entryLine);
      append(panel, entry);
    }

    /* 대사 무대 */
    var stageEl = el('div', 'ttc-cs-stage');
    var avatarHost = el('div', 'ttc-cs-avatar-host');
    var bubble = el('div', 'ttc-cs-bubble');
    var who = el('div', 'ttc-cs-who');
    var speakerEl = el('span', 'ttc-speaker');
    var teamEl = el('span', 'ttc-team');
    append(who, speakerEl); append(who, teamEl);
    var textEl = el('div', 'ttc-cs-text');
    append(bubble, who); append(bubble, textEl);
    append(stageEl, avatarHost); append(stageEl, bubble);
    append(panel, stageEl);

    /* 단추 */
    var foot = el('div', 'ttc-cs-foot');
    var skipBtn = btn('건너뛰기', 'ttc-btn ttc-btn-skip');
    var nextBtn = btn('다음', 'ttc-btn ttc-btn-next');
    append(foot, skipBtn); append(foot, nextBtn);
    append(panel, foot);

    function stopTimer() { if (timer != null) { cancelLater(timer); timer = null; } }
    function finishTyping() {
      stopTimer();
      typing = false;
      typed = full.length;
      setText(textEl, full);
    }
    function tick() {
      if (!typing) return;
      typed += 1;
      setText(textEl, full.slice(0, typed));
      if (typed >= full.length) { typing = false; timer = null; }
      else timer = later(tick, TYPE_MS);
    }
    function startTyping(str) {
      stopTimer();
      full = str || '';
      typed = 0;
      typing = full.length > 0;
      setText(textEl, '');
      if (typing) timer = later(tick, TYPE_MS);
    }
    function renderLine() {
      var line = lines[idx] || {};
      var speaker = line.speaker || '해설';
      var team = line.team || (speaker === '해설' ? '해설' : '');
      var pkey = line.portrait;
      clearChildren(avatarHost);
      append(avatarHost, buildAvatar(speaker, pkey, team));
      setText(speakerEl, speaker);
      setText(teamEl, team || '');
      teamEl.style.display = team ? 'inline-block' : 'none';
      teamEl.style.background = teamColor(team);
      teamEl.style.color = (team === '황건') ? '#1a120b' : '#fff';
      setText(prog, (idx + 1) + ' / ' + lines.length);
      setText(nextBtn, idx === lines.length - 1 ? '전투 시작!' : '다음');
      startTyping(line.text || '');
    }
    function advance() {
      if (closed) return;
      if (typing) { finishTyping(); return; }
      if (idx < lines.length - 1) { idx += 1; renderLine(); return; }
      finish();
    }
    function finish() {
      if (closed) return;
      closed = true;
      stopTimer();
      remEv(skipBtn, 'click', onSkipClick);
      remEv(nextBtn, 'click', onNextClick);
      remEv(stageEl, 'click', onStageClick);
      removeNode(overlay);
      unlockScroll();
      if (state.intro === handle) state.intro = null;
      done();
    }
    function onSkipClick(e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation(); finish(); }
    function onNextClick(e) { if (e && typeof e.stopPropagation === 'function') e.stopPropagation(); advance(); }
    function onStageClick() { advance(); }

    var handle = {
      type: 'intro',
      stageId: st.id || stageId,
      element: overlay,
      next: advance,
      skip: finish,
      close: finish,
      lineIndex: function () { return idx; },
      lineCount: function () { return lines.length; },
      isTyping: function () { return typing; },
      text: function () { return textEl.textContent; },
      speaker: function () { return speakerEl.textContent; }
    };

    addEv(skipBtn, 'click', onSkipClick);
    addEv(nextBtn, 'click', onNextClick);
    addEv(stageEl, 'click', onStageClick);

    lockScroll();
    append(d.body, overlay);
    state.intro = handle;
    renderLine();
    return handle;
  }

  /* ---------------------------------------------------------
     6. 우두머리 등장 띠 (showBossBanner)
     --------------------------------------------------------- */
  function showBossBanner(bossName) {
    var d = doc();
    if (!d || bossName == null) return null;
    ensureStyle();
    if (state.banner) state.banner.close(true);

    var b = findBoss(bossName) || { name: bossName };
    var team = b.team || '';
    var banner = el('div', 'ttc-banner');
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    var inner = el('div', 'ttc-banner-inner');
    var stripe = el('div', 'ttc-banner-stripe');
    stripe.style.background = teamColor(team);
    append(inner, stripe);

    var body = el('div', 'ttc-banner-body');
    var top = el('div', 'ttc-banner-top');
    var label = el('span', 'ttc-banner-label');
    setText(label, '우두머리 등장');
    var nm = el('span', 'ttc-banner-name');
    setText(nm, b.name || bossName);
    append(top, label); append(top, nm);
    if (b.epithet) {
      var ep = el('span', 'ttc-banner-epithet');
      setText(ep, b.epithet);
      append(top, ep);
    }
    append(body, top);
    if (b.intro) {
      var line = el('div', 'ttc-banner-line');
      setText(line, b.intro);
      append(body, line);
    }
    append(inner, body);
    append(banner, inner);

    banner.style.transform = 'translateY(-130%)';
    banner.style.opacity = '0';

    var closed = false;
    var showT = null, hideT = null, removeT = null;
    function close(immediate) {
      if (closed) return;
      closed = true;
      if (showT != null) { cancelLater(showT); showT = null; }
      if (hideT != null) { cancelLater(hideT); hideT = null; }
      if (removeT != null) { cancelLater(removeT); removeT = null; }
      if (state.banner === handle) state.banner = null;
      if (immediate) { removeNode(banner); return; }
      banner.style.transform = 'translateY(-130%)';
      banner.style.opacity = '0';
      removeT = later(function () { removeT = null; removeNode(banner); }, 320);
    }
    var handle = {
      type: 'banner',
      name: b.name || bossName,
      element: banner,
      close: close,
      text: function () { return (b.epithet || '') + '|' + (b.intro || ''); }
    };

    addEv(banner, 'click', function () { close(false); });
    append(d.body, banner);
    state.banner = handle;

    showT = later(function () {
      showT = null;
      if (closed) return;
      banner.style.transform = 'translateY(0)';
      banner.style.opacity = '1';
    }, 20);
    hideT = later(function () { hideT = null; close(false); }, BANNER_MS + 20);
    return handle;
  }

  /* ---------------------------------------------------------
     7. 도감 상세 (openCodexDetail)
     --------------------------------------------------------- */
  function codexModel(name) {
    var boss = findBoss(name);
    if (boss) {
      var bc = boss.codex || {};
      return {
        kind: 'boss',
        name: boss.name || name,
        hanja: boss.hanja || '',
        epithet: boss.epithet || '',
        team: boss.team || '',
        heading: bc.heading || '',
        romance: bc.romance || '',
        history: bc.history || '',
        firstAppearance: bc.firstAppearance || '',
        historicalSource: bc.historicalSource || '',
        keywords: bc.keywords || [],
        extra: []
      };
    }
    var g = findGeneral(name);
    if (g) {
      var gc = g.codex || {};
      var extra = [];
      if (g.base) {
        if (g.base.weapon) extra.push({ k: '고유 무기', v: g.base.weapon + (g.base.attr ? ' · ' + g.base.attr : '') });
        if (g.base.attack) extra.push({ k: '고유 공격', v: g.base.attack });
        if (g.base.desc) extra.push({ k: '특징', v: g.base.desc });
      }
      if (g.passive && g.passive.name) extra.push({ k: '고유 특성', v: g.passive.name + (g.passive.effect ? ' — ' + g.passive.effect : '') });
      return {
        kind: 'general',
        name: g.name || name,
        hanja: g.hanja || '',
        epithet: g.epithet || '',
        team: g.kingdom || '',
        heading: gc.heading || '',
        romance: gc.romance || '',
        history: gc.history || '',
        firstAppearance: gc.firstAppearance || '',
        historicalSource: gc.historicalSource || '',
        keywords: gc.keywords || [],
        extra: extra
      };
    }
    return null;
  }

  function openCodexDetail(bossOrGeneralName) {
    var d = doc();
    if (!d) return null;
    var m = codexModel(bossOrGeneralName);
    if (!m) return null;

    ensureStyle();
    bindKeys();
    if (state.codex) state.codex.close();
    if (state.chest) state.chest.close();

    var overlay = el('div', 'ttc-overlay ttc-overlay-codex');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', m.name + ' 도감 상세');
    var panel = el('div', 'ttc-panel ttc-pop');
    append(overlay, panel);

    /* 머리말 */
    var head = el('div', 'ttc-pop-head');
    var tw = el('div', 'ttc-pop-titlewrap');
    var title = el('div', 'ttc-pop-title');
    setText(title, m.name);
    if (m.hanja) {
      var hj = el('span', 'ttc-pop-hanja');
      setText(hj, m.hanja);
      append(title, hj);
    }
    var sub = el('div', 'ttc-pop-sub');
    var subBits = [];
    if (m.team) subBits.push(m.team);
    if (m.epithet) subBits.push(m.epithet);
    subBits.push(m.kind === 'general' ? '장수 도감' : '우두머리 도감');
    setText(sub, subBits.join(' · '));
    append(tw, title); append(tw, sub);
    var closeBtn = btn('✕', 'ttc-btn ttc-btn-close');
    closeBtn.setAttribute('aria-label', '닫기');
    append(head, tw); append(head, closeBtn);
    append(panel, head);

    /* 탭 */
    var tabs = el('div', 'ttc-tabs');
    tabs.setAttribute('role', 'tablist');
    var tabRom = btn('연의 이야기', 'ttc-tab ttc-tab-on');
    tabRom.setAttribute('role', 'tab');
    tabRom.setAttribute('aria-selected', 'true');
    var tabHis = btn('정사 기록', 'ttc-tab');
    tabHis.setAttribute('role', 'tab');
    tabHis.setAttribute('aria-selected', 'false');
    append(tabs, tabRom); append(tabs, tabHis);
    append(panel, tabs);

    /* 본문 */
    var scroll = el('div', 'ttc-codex-scroll');
    var heading = el('div', 'ttc-codex-heading');
    setText(heading, m.heading || '');
    var textEl = el('div', 'ttc-codex-text');
    append(scroll, heading); append(scroll, textEl);

    var info = el('dl', 'ttc-codex-info');
    function addInfo(k, v) {
      if (!v) return;
      var dt = el('dt');
      setText(dt, k);
      var dd = el('dd');
      setText(dd, v);
      append(info, dt); append(info, dd);
    }
    addInfo('첫 등장', m.firstAppearance);
    addInfo('사료', m.historicalSource);
    for (var i = 0; i < m.extra.length; i++) addInfo(m.extra[i].k, m.extra[i].v);
    append(scroll, info);

    if (m.keywords && m.keywords.length) {
      var chips = el('div', 'ttc-chips');
      for (var k = 0; k < m.keywords.length; k++) {
        var chip = el('span', 'ttc-chip');
        setText(chip, m.keywords[k]);
        append(chips, chip);
      }
      append(scroll, chips);
    }
    append(panel, scroll);

    var foot = el('div', 'ttc-pop-foot');
    var okBtn = btn('닫기', 'ttc-btn ttc-btn-ok');
    append(foot, okBtn);
    append(panel, foot);

    var tab = 'romance';
    function setTab(t) {
      tab = (t === 'history') ? 'history' : 'romance';
      var isR = (tab === 'romance');
      tabRom.className = 'ttc-tab' + (isR ? ' ttc-tab-on' : '');
      tabHis.className = 'ttc-tab' + (isR ? '' : ' ttc-tab-on');
      tabRom.setAttribute('aria-selected', isR ? 'true' : 'false');
      tabHis.setAttribute('aria-selected', isR ? 'false' : 'true');
      var body = isR ? m.romance : m.history;
      if (!body) body = isR ? '연의 이야기가 아직 없다.' : '정사 기록이 아직 없다.';
      setText(textEl, body);
      if (scroll && scroll.scrollTop !== undefined) scroll.scrollTop = 0;
      return tab;
    }

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      remEv(closeBtn, 'click', close);
      remEv(okBtn, 'click', close);
      remEv(tabRom, 'click', onRomClick);
      remEv(tabHis, 'click', onHisClick);
      remEv(overlay, 'click', onOverlayClick);
      removeNode(overlay);
      unlockScroll();
      if (state.codex === handle) state.codex = null;
    }
    function onRomClick() { setTab('romance'); }
    function onHisClick() { setTab('history'); }
    function onOverlayClick(e) { if (e && e.target === overlay) close(); }

    var handle = {
      type: 'codex',
      name: m.name,
      kind: m.kind,
      element: overlay,
      close: close,
      setTab: setTab,
      tab: function () { return tab; },
      text: function () { return textEl.textContent; },
      heading: function () { return heading.textContent; }
    };

    addEv(closeBtn, 'click', close);
    addEv(okBtn, 'click', close);
    addEv(tabRom, 'click', onRomClick);
    addEv(tabHis, 'click', onHisClick);
    addEv(overlay, 'click', onOverlayClick);

    lockScroll();
    append(d.body, overlay);
    state.codex = handle;
    setTab('romance');
    return handle;
  }

  /* ---------------------------------------------------------
     8. 뽑기 결과 (openChestResult)
     --------------------------------------------------------- */
  function normalizeGrade(grade) {
    var raw = (grade == null ? '' : String(grade));
    var id = raw.toLowerCase();
    if (GRADES[id]) return id;
    if (GRADE_ALIAS[raw]) return GRADE_ALIAS[raw];
    for (var i = 0; i < GRADE_ORDER.length; i++) {
      if (GRADES[GRADE_ORDER[i]].name === raw) return GRADE_ORDER[i];
    }
    return 'common';
  }

  function gradeInfo(grade) {
    var D = data();
    var id = normalizeGrade(grade);
    var g = GRADES[id];
    var name = g.name;
    if (D.equipment && D.equipment.grades && D.equipment.grades[id] && D.equipment.grades[id].name) name = D.equipment.grades[id].name;
    return { id: id, name: name, color: g.color, bg: g.bg, mark: g.mark };
  }

  function slotName(slot) {
    var D = data();
    if (slot && D.equipment && D.equipment.slots && D.equipment.slots[slot] && D.equipment.slots[slot].name) return D.equipment.slots[slot].name;
    return SLOT_LABEL[slot] || '';
  }

  function chestName(kind) {
    var D = data();
    if (kind && D.equipment && D.equipment.chests && D.equipment.chests[kind] && D.equipment.chests[kind].name) return D.equipment.chests[kind].name;
    return '';
  }

  function statText(item) {
    if (!item || !item.stats) return '';
    var bits = [];
    for (var i = 0; i < STAT_ORDER.length; i++) {
      var key = STAT_ORDER[i];
      if (item.stats[key] == null) continue;
      var v = item.stats[key];
      var unit = (key === 'speedPct' || key === 'critPct') ? '%' : '';
      bits.push(STAT_LABEL[key] + ' +' + v + unit);
    }
    return bits.join(' · ');
  }

  /**
   * 뽑기 결과 배열을 카드 표시용으로 정리한다.
   * 신규/보유 판정 순서:
   *   1) 결과 항목의 isNew(또는 new) 불리언
   *   2) options.owned(또는 options.ownedBefore) 맵 { 아이템 id 또는 이름: 보유 수 } — 0이면 신규, 1 이상이면 보유
   *   3) 결과 항목의 owned 숫자 — 0 이하이면 신규
   *   4) 위 셋이 없으면 한 번 뽑기 안에서 처음 보이는 항목 = 신규, 같은 항목의 중복 = 보유
   */
  function normalizeChestResults(results, options) {
    var opts = options || {};
    var arr;
    if (results == null) arr = [];
    else if (Object.prototype.toString.call(results) === '[object Array]') arr = results;
    else if (results.results && Object.prototype.toString.call(results.results) === '[object Array]') arr = results.results;
    else arr = [results];

    var owned = opts.owned || opts.ownedBefore || null;
    var seen = {};
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var r = arr[i] || {};
      var item = r.item || r;
      var grade = normalizeGrade(r.grade || item.grade);
      var gi = gradeInfo(grade);
      var itemId = item.id || r.itemId || ((r.slot || item.slot) && (r.grade || item.grade) ? (r.slot || item.slot) + '_' + (r.grade || item.grade) : '') || item.name || ('알수없음_' + i);
      var ownedCount;
      if (owned) {
        if (Object.prototype.hasOwnProperty.call(owned, itemId)) ownedCount = owned[itemId];
        else if (item.name && Object.prototype.hasOwnProperty.call(owned, item.name)) ownedCount = owned[item.name];
      }
      var isNew;
      if (r.isNew === true || r.new === true) isNew = true;
      else if (r.isNew === false || r.new === false) isNew = false;
      else if (ownedCount !== undefined) isNew = !(ownedCount > 0);
      else if (typeof r.owned === 'number') isNew = r.owned <= 0;
      else isNew = !seen[itemId];

      seen[itemId] = true;
      var slot = r.slot || item.slot || '';
      out.push({
        index: i,
        item: item,
        itemId: itemId,
        name: item.name || '이름 없는 유물',
        hanja: item.hanja || '',
        slot: slot,
        slotName: slotName(slot),
        grade: grade,
        gradeName: gi.name,
        gradeColor: gi.color,
        gradeBg: gi.bg,
        icon: item.icon || '',
        statsText: statText(item),
        isNew: isNew,
        pityApplied: r.pityApplied || null
      });
    }
    return out;
  }

  function buildChestCard(e, single) {
    var card = el('div', 'ttc-chest-card' + (single ? ' ttc-chest-card-single' : ''));
    card.style.borderColor = e.gradeColor;
    card.style.background = e.gradeBg;
    if (!single) card.style.animationDelay = (e.index * 45) + 'ms';

    var tags = el('div', 'ttc-chest-tags');
    var pill = el('span', 'ttc-grade-pill');
    setText(pill, e.gradeName);
    pill.style.background = e.gradeColor;
    append(tags, pill);
    var badge = el('span', 'ttc-new-badge ' + (e.isNew ? 'ttc-badge-new' : 'ttc-badge-owned'));
    setText(badge, e.isNew ? '신규' : '보유');
    append(tags, badge);
    append(card, tags);

    var iconBox = el('div', 'ttc-chest-icon');
    var fb = el('span', 'ttc-chest-icon-fb');
    setText(fb, (e.slotName || e.name || '?').charAt(0));
    append(iconBox, fb);
    if (e.icon) {
      var img = el('img');
      img.setAttribute('alt', e.name);
      img.setAttribute('draggable', 'false');
      img.src = e.icon;
      img.onerror = function () { img.style.display = 'none'; };
      append(iconBox, img);
    }
    append(card, iconBox);

    var nm = el('div', 'ttc-chest-name');
    setText(nm, e.name);
    append(card, nm);

    var subBits = [];
    if (e.slotName) subBits.push(e.slotName);
    if (single && e.hanja) subBits.push(e.hanja);
    if (subBits.length) {
      var slotEl = el('div', 'ttc-chest-slot');
      setText(slotEl, subBits.join(' · '));
      append(card, slotEl);
    }

    if (e.statsText) {
      var st = el('div', 'ttc-chest-stat');
      setText(st, e.statsText);
      append(card, st);
    }
    if (e.pityApplied) {
      var pt = el('div', 'ttc-chest-pity');
      if (e.pityApplied === 'unique') setText(pt, '천장 확정 — 유니크');
      else if (e.pityApplied === 'rare') setText(pt, '천장 확정 — 레어 이상');
      else setText(pt, '천장 확정');
      append(card, pt);
    }
    return card;
  }

  function openChestResult(results, options) {
    var d = doc();
    if (!d) return null;
    if (results && results.ok === false) return null;   /* Progression.drawChest 실패 반환은 열지 않는다 */
    var opts = options || {};
    var list = normalizeChestResults(results, opts);
    if (!list.length) return null;

    ensureStyle();
    bindKeys();
    if (state.chest) state.chest.close();
    if (state.codex) state.codex.close();

    var kind = opts.kind || opts.chest || '';
    if (!kind && results && results.results) kind = results.kind || results.chest || '';
    var cName = chestName(kind);
    var single = list.length === 1;

    var overlay = el('div', 'ttc-overlay ttc-overlay-chest');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '뽑기 결과');
    var panel = el('div', 'ttc-panel ttc-pop ttc-chest-pop');
    append(overlay, panel);

    /* 머리말 */
    var head = el('div', 'ttc-pop-head');
    var tw = el('div', 'ttc-pop-titlewrap');
    var title = el('div', 'ttc-pop-title');
    setText(title, '뽑기 결과');
    var sub = el('div', 'ttc-pop-sub');
    var subBits = [];
    if (cName) subBits.push(cName);
    subBits.push(list.length + '회');
    setText(sub, subBits.join(' · '));
    append(tw, title); append(tw, sub);
    var closeBtn = btn('✕', 'ttc-btn ttc-btn-close');
    closeBtn.setAttribute('aria-label', '닫기');
    append(head, tw); append(head, closeBtn);
    append(panel, head);

    /* 등급별 요약 */
    var counts = {};
    for (var c = 0; c < list.length; c++) counts[list[c].grade] = (counts[list[c].grade] || 0) + 1;
    var sumBits = [];
    for (var gi = GRADE_ORDER.length - 1; gi >= 0; gi--) {
      var gid = GRADE_ORDER[gi];
      if (!counts[gid]) continue;
      var giInfo = gradeInfo(gid);
      var s = el('span', 'ttc-chest-sum');
      setText(s, giInfo.name + ' ' + counts[gid]);
      s.style.borderColor = '#1a120b';
      s.style.background = giInfo.bg;
      s.style.color = '#23160a';
      sumBits.push(s);
    }
    if (sumBits.length) {
      var summary = el('div', 'ttc-chest-summary');
      for (var sb = 0; sb < sumBits.length; sb++) append(summary, sumBits[sb]);
      append(panel, summary);
    }

    /* 카드 판 */
    var scroll = el('div', 'ttc-chest-scroll');
    var grid = el('div', 'ttc-chest-grid');
    if (single) grid.style.gridTemplateColumns = '1fr';
    else if (list.length <= 5) grid.style.gridTemplateColumns = 'repeat(' + list.length + ', minmax(0, 1fr))';
    else grid.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
    if (single) grid.style.maxWidth = '240px';
    if (single) grid.style.margin = '0 auto';

    for (var i = 0; i < list.length; i++) append(grid, buildChestCard(list[i], single));
    append(scroll, grid);
    append(panel, scroll);

    /* 단추 */
    var foot = el('div', 'ttc-pop-foot');
    var okBtn = btn('확인', 'ttc-btn ttc-btn-ok');
    append(foot, okBtn);
    append(panel, foot);

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      remEv(closeBtn, 'click', close);
      remEv(okBtn, 'click', close);
      remEv(overlay, 'click', onOverlayClick);
      removeNode(overlay);
      unlockScroll();
      if (state.chest === handle) state.chest = null;
    }
    function onOverlayClick(e) { if (e && e.target === overlay) close(); }

    var handle = {
      type: 'chest',
      element: overlay,
      close: close,
      results: list,
      count: list.length,
      newCount: (function () { var n = 0; for (var j = 0; j < list.length; j++) if (list[j].isNew) n++; return n; })()
    };

    addEv(closeBtn, 'click', close);
    addEv(okBtn, 'click', close);
    addEv(overlay, 'click', onOverlayClick);

    lockScroll();
    append(d.body, overlay);
    state.chest = handle;
    return handle;
  }

  /* ---------------------------------------------------------
     9. 전체 닫기 · 내보내기
     --------------------------------------------------------- */
  function closeAll() {
    if (state.intro) state.intro.skip();
    if (state.chest) state.chest.close();
    if (state.codex) state.codex.close();
    if (state.banner) state.banner.close(true);
  }
  function isOpen() { return !!(state.intro || state.banner || state.codex || state.chest); }

  M.CutsceneUI = {
    version: VERSION,
    updated: '2026-12-19',
    playStageIntro: playStageIntro,
    showBossBanner: showBossBanner,
    openCodexDetail: openCodexDetail,
    openChestResult: openChestResult,
    closeAll: closeAll,
    isOpen: isOpen,
    /* 조회 · 검증용 */
    findStage: findStage,
    findBoss: findBoss,
    findGeneral: findGeneral,
    codexModel: codexModel,
    normalizeChestResults: normalizeChestResults,
    gradeInfo: gradeInfo,
    portraitFor: portraitFor,
    teams: TEAM_COLORS,
    portraits: PORTRAIT_SRC,
    generalImages: GENERAL_IMG
  };
})();
