/* =========================================================
   《삼국질주기》 우두머리 인공지능 실행 모듈 — boss_ai.js
   경로: game/tangtang/modules/boss_ai.js
   사용: index.html 에서 game.js 보다 먼저
        <script src="modules/boss_ai.js"></script>
        코드에서는 window.TANGTANG_MODULES.BossAI 로 접근.

   무엇을 하나
   - data/boss_patterns.js 의 window.TANGTANG_DATA.bossPatterns 를 읽어
     우두머리 11인(정원지·배원소·장만성·파재·한충·장보·장량·장각·화웅·서영·동탁)과
     [v75] data/part2_guandu_data.js 의 2부·3부 우두머리 7인(장패·진궁·여포·안량·문추·순우경·원소)의
     3페이즈(100~50% / 50~25% / 25~0%) 전환과
     일곱 가지 공격 패턴(fan · volley · aimLine · sweep · groundZone · dash · summon)을
     실제 게임 루프에서 굴리는 순수 자바스크립트 상태 기계(state machine)다.
     (캔버스·소리·DOM·타이머에 직접 의존하지 않는다. 그림 그리기만 ctx 를 받는다.)

   기본 사용 (game.js 연동은 10줄 이내)
     var TM = window.TANGTANG_MODULES || {};
     var bossAI = TM.BossAI && TM.BossAI.create(S.boss.name, { screenW: W, screenH: H });
     // 매 프레임, 보스 이동(사인 궤적) 코드 뒤에:
     if (bossAI && S.boss) bossAI.update(edt, S.boss, S.player, function (ev) { ... });
     // 그리기:
     if (bossAI) bossAI.drawTelegraphs(ctx);
     // 페이즈 확인:
     bossAI.getPhase().phase;   // 1 | 2 | 3

   update(dt, bossState, playerPos, emit) 가 내보내는 사건(emit 인자의 type)
     phase         {from,to,phase,name,holdSec,gapAfterPattern,extraTelegraphSec}
     patternStart  {patternId,name,patternType,phase,index}
     telegraph     {patternId,name,patternType,kind,duration,baseDuration,extra,x,y}
     fire          {patternId,patternType,phase,bullet:{x,y,vx,vy,r,radius,dmg,damage,speed,
                    angleDeg,projectile,projectileKind,kind,patternId,t}}
     bulletPurge   {count,cap,alive}   ← 화면에 뜬 적탄이 상한(120발)을 넘으려 하면
                                        가장 오래된 탄 count발을 게임이 지워야 한다
     groundBurst   {patternId,x,y,radius,damage,projectile,projectileKind,hitPlayer}
     burnStart     {patternId,x,y,radius,damage,duration,hitPlayer}
     burnEnd       {patternId,x,y,radius}
     dashStart     {patternId,index,times,x,y,originX,originY,dirX,dirY,lengthPx,speed,widthPx,contactDamage}
     dashEnd       {patternId,index,x,y}
     dashReturnStart {patternId,x,y,originX,originY,returnSpeed}
     dashReturnEnd {patternId,x,y}
     dashAborted   {patternId,x,y}     ← 페이즈 전환으로 돌진이 취소되고 원위치로 돌아간 경우
     playerHit     {source:'dash'|'groundZone'|'burn',damage,patternId,x,y}  ← 게임이 피해를 적용
     summon        {patternId,unit,fallbackUnit,count,requested,maxAlive,aliveBefore,
                    spawns:[{x,y,offsetPx,unit,fallbackUnit,lifetimeSec}],lifetimeSec,blocked}
     wait          {kind:'gap'|'hold',duration,phase}

   설계 근거
   - data/boss_patterns.js conventions·fairness (예고 없는 즉발 금지, 탄속 상한 320,
     빈틈 20° 이상, 패턴 사이 휴식, 페이즈 전환 1.0초 무공격 + 다음 예고 0.15초 연장,
     동시 적탄 120발 상한, 소환 상한 4명)
   - 페이즈 경계값은 데이터의 phaseFor 규칙을 따른다(정확히 50% → 2페이즈).
   - 각 페이즈 순서 loop[] 를 차례로 돌고, 마지막 패턴 뒤 처음으로 돌아온다.
   ========================================================= */
window.TANGTANG_MODULES = window.TANGTANG_MODULES || {};
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var VERSION = 1;
  var PATTERN_TYPES = ['fan', 'volley', 'aimLine', 'sweep', 'groundZone', 'dash', 'summon'];
  var DEFAULT_CAP = 120;
  var DEFAULT_SCREEN_W = 430;
  var DEFAULT_SCREEN_H = 932;
  var DEFAULT_PLAYER_RADIUS = 14;
  var DEFAULT_BOSS_Y = 190;
  var DEFAULT_BOSS_R = 30;
  var DASH_HOLD_DEFAULT = 0.3;          /* (구) v92 호환 — v93부터 미사용 */
  var DASH_BETWEEN_DEFAULT = 0.25;      /* [v93] 2연속 돌진 사이 간격 */
  var POST_FIRE_SEC = 0.06;
  var DASH_BAND_DEFAULT = 64;           /* [v93] 레일 폭 64px (판정 반폭 32 + 플레이어 15 = 47px → 회피 이동 0.19초) */
  /* [v93] 돌진 상태머신 — rail(telegraph) → charge 0.30s → dash 960px/s → recover 1.00s → return 0.45s */
  var DASH_CHARGE_DEFAULT = 0.30;
  var DASH_RECOVER_DEFAULT = 1.00;
  var DASH_RETURN_DEFAULT = 0.45;
  var DASH_RAIL_MAX_DEFAULT = 760;
  var DASH_RELOCK_RAIL = 0.55;          /* 2연속 돌진의 두 번째 레일 예고 */
  var DASH_RELOCK_CHARGE = 0.25;        /* 두 번째 돌진 기 모으기 */
  var DASH_ABORT_RETURN = 0.20;         /* 페이즈 전환 취소 시 원위치 복귀 시간 (순간이동 금지) */
  var DEFAULT_SUMMON_HOLD = 1.0;
  /* gap 문장에 적힌 "소환 직후 n초간 공격하지 않는다"를 보스별로 옮긴 값 */
  var SUMMON_HOLD = { '장만성': 0.8, '장보': 1.0, '동탁': 1.0 };
  /* 데이터 탄 id → 현재 game.js EBULLET_ART 키 */
  var BULLET_KIND = {
    proj_arrow: 'arrow',
    proj_fire_arrow: 'firearrow',
    proj_axe: 'axe',
    proj_dagger: 'dagger',
    proj_orb: 'orb',
    proj_rock: 'rock'
  };

  var DEFAULTS = {
    screenW: DEFAULT_SCREEN_W,      // 기본 화면 폭(픽셀) — conventions.coord
    screenH: DEFAULT_SCREEN_H,      // 기본 화면 높이(픽셀)
    playerRadius: DEFAULT_PLAYER_RADIUS,
    bulletCap: null,                // null 이면 conventions.globalProjectileCap(120)
    gapRule: 'add',                 // 'add' | 'max' | 'wrapOnly' — README 참고
    dashBandWidthPx: DASH_BAND_DEFAULT, // fairness.standardGaps.dashBandWidthPx = 60
    summonHoldSec: null,            // null 이면 보스별 표(장만성 0.8 · 장보 1 · 동탁 1) → 기본 1.0
    groundMarginPx: 8,              // 원형 장판 좌우 화면 밖 이탈 방지 여백
    aimLineSpawnY: null,            // null 이면 보스 입 높이(pos.y + r + 8)에서 조준선 탄이 나온다
    angleMode: 'data'               // 'data' → bossPatterns.angleRad 공식(PI/2 + deg)
                                    // 'text' → conventions 문장 기준(양수 = 오른쪽 아래, PI/2 - deg)
  };

  function data() { return window.TANGTANG_DATA || {}; }
  function patternsData() { return data().bossPatterns || null; }
  /* [v75] 2부 여포전·3부 관도대전 7인은 part2_guandu_data.js 의 patterns 를 같은 모양으로 읽는다 */
  function part2Data() { return data().part2Guandu || null; }
  function findBossDef(bossName) {
    var B = patternsData();
    if (B && B.bosses && B.bosses[bossName]) return B.bosses[bossName];
    var P2 = part2Data();
    if (P2 && P2.patterns && P2.patterns[bossName]) return P2.patterns[bossName];
    return null;
  }
  function phaseForName(bossName, ratio) {
    var B = patternsData();
    if (B && typeof B.phaseFor === 'function') { var p = B.phaseFor(bossName, ratio); if (p) return p; }
    var P2 = part2Data();
    if (P2 && typeof P2.phaseFor === 'function') { var q = P2.phaseFor(bossName, ratio); if (q) return q; }
    return null;
  }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function round3(v) { return Math.round(v * 1000) / 1000; }
  function noop() {}
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function angleRadFor(deg, mode) {
    if (mode === 'text') return Math.PI / 2 - deg * Math.PI / 180;
    var B = patternsData();
    if (B && typeof B.angleRad === 'function') return B.angleRad(deg);
    return Math.PI / 2 + deg * Math.PI / 180;
  }

  function kindOfProjectile(projId) {
    if (BULLET_KIND[projId]) return BULLET_KIND[projId];
    var B = patternsData();
    var p = B && B.projectiles && B.projectiles[projId];
    if (p && p.kind === 'line') return projId.indexOf('fire') >= 0 ? 'firearrow' : 'arrow';
    if (p && p.kind === 'spin') return 'axe';
    if (p && p.kind === 'heavy') return 'rock';
    return 'orb';
  }

  function copyStats(s) {
    return {
      patterns: s.patterns, patternsDone: s.patternsDone, shots: s.shots, purges: s.purges,
      dashes: s.dashes, summons: s.summons, bursts: s.bursts, maxBullets: s.maxBullets,
      phaseChanges: s.phaseChanges, playerHits: s.playerHits, dashReflects: 0
    };
  }

  /* ---------------------------------------------------------
     생성자
     --------------------------------------------------------- */
  function BossAI(bossName, opts) {
    opts = opts || {};
    this.rawOpts = opts;
    this.opts = {};
    for (var k in DEFAULTS) if (own(DEFAULTS, k)) this.opts[k] = (opts[k] !== undefined ? opts[k] : DEFAULTS[k]);
    this.opts.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    this.opts.onPhaseChange = typeof opts.onPhaseChange === 'function' ? opts.onPhaseChange : null;
    this.opts.getBulletCount = typeof opts.getBulletCount === 'function' ? opts.getBulletCount : null;
    this.opts.getSummonAlive = typeof opts.getSummonAlive === 'function' ? opts.getSummonAlive : null;
    if (opts.hpRatio !== undefined) this.opts.hpRatio = opts.hpRatio;

    this.screenW = num(this.opts.screenW, DEFAULT_SCREEN_W);
    this.screenH = num(this.opts.screenH, DEFAULT_SCREEN_H);

    var B = patternsData();
    this.bossName = bossName;
    this.dataRef = B;
    this.boss = findBossDef(bossName);
    this.valid = !!(this.boss && this.boss.patterns && this.boss.phases && this.boss.phases.length >= 1);

    var conv = (B && B.conventions) || {};
    this.cap = Math.max(1, Math.round(num(this.opts.bulletCap, num(conv.globalProjectileCap, DEFAULT_CAP))));
    var pt = conv.phaseTransition || {};
    this.holdSec = Math.max(0, num(pt.holdSec, 1.0));
    this.extraTelegraphSec = Math.max(0, num(pt.extraTelegraphSec, 0.15));

    this.phaseNumber = 1;
    this.phase = this.valid ? this.boss.phases[0] : null;
    this.loopIndex = -1;
    this.pendingIndex = 0;
    this.lastPatternId = null;

    this.state = this.valid ? 'gap' : 'invalid';
    this.timer = 0;
    this.holdAfter = 0;

    this.patternId = null;
    this.pat = null;
    this.telegraphKind = null;
    this.telegraphDur = 0;
    this.telegraphT = 0;
    this.telegraphExtra = 0;
    this.execT = 0;
    this.execEnd = 0;
    this.shots = null;
    this.aimLines = null;

    this.zones = [];
    this.summons = [];
    this.dash = null;
    this.bullets = [];

    this.time = 0;
    this.dead = false;
    this.firstOfPhase = true;
    this.phaseChangedOnce = false;
    this.phaseExtraTelegraph = this.extraTelegraphSec;

    this.pos = { x: this.screenW / 2, y: DEFAULT_BOSS_Y, r: DEFAULT_BOSS_R };
    this.player = { x: this.screenW / 2, y: this.screenH * 0.62, r: num(this.opts.playerRadius, DEFAULT_PLAYER_RADIUS) };
    this.bossRef = null;
    /* [v93] 돌진 레일 벽 — game.js가 보스 레인(좌우)·위 70·아래 H−70 을 넘겨준다 */
    this.arena = (opts.arena && typeof opts.arena === 'object') ? {
      left: num(opts.arena.left, 48), right: num(opts.arena.right, this.screenW - 48),
      top: num(opts.arena.top, 70), bottom: num(opts.arena.bottom, this.screenH - 70)
    } : null;
    this.returning = null;   /* [v93] 페이즈 전환으로 취소된 돌진의 0.20초 복귀 보간 */

    this.stats = {
      patterns: 0, patternsDone: 0, shots: 0, purges: 0, dashes: 0, summons: 0,
      bursts: 0, maxBullets: 0, phaseChanges: 0, playerHits: 0
    };

    if (this.valid) {
      this.timer = Math.max(0, num(this.phase.gapAfterPattern, 0.8));
      this.state = 'gap';
      this.pendingIndex = 0;
    }
  }

  /* ---------------------------------------------------------
     조회
     --------------------------------------------------------- */
  BossAI.prototype.getPhase = function () { return this.phase; };
  BossAI.prototype.getPhaseNumber = function () { return this.phaseNumber; };
  BossAI.prototype.getPattern = function () {
    if (!this.pat) return null;
    return { id: this.patternId, name: this.pat.name, type: this.pat.type, telegraphKind: this.telegraphKind || this.pat.telegraphKind };
  };
  BossAI.prototype.getPatternId = function () { return this.patternId; };
  BossAI.prototype.getCap = function () { return this.cap; };
  BossAI.prototype.getBulletCount = function () { return Math.max(this.bullets.length, this._externalAlive()); };
  BossAI.prototype.getAudit = function () {
    var B = this.dataRef || patternsData();
    return (B && B.audit) || null;
  };
  BossAI.prototype.isDashing = function () {
    return !!(this.dash && this.dash.stage !== 'idle');
  };
  BossAI.prototype.isTelegraphing = function () { return this.state === 'telegraph' && !!this.pat; };
  BossAI.prototype.getZones = function () { return this.zones.slice(); };
  BossAI.prototype.getSummons = function () { return this.summons.slice(); };

  BossAI.prototype.getState = function () {
    var d = this.dash;
    return {
      boss: this.bossName,
      valid: this.valid,
      phase: this.phaseNumber,
      phaseName: this.phase ? this.phase.name : null,
      state: this.state,
      patternId: this.patternId,
      patternName: this.pat ? this.pat.name : null,
      patternType: this.pat ? this.pat.type : null,
      telegraphKind: this.state === 'telegraph' ? this.telegraphKind : null,
      telegraphT: round3(Math.max(0, this.telegraphT)),
      telegraphDur: round3(this.telegraphDur),
      timer: round3(Math.max(0, this.timer)),
      loopIndex: this.loopIndex,
      loop: this.phase ? (this.phase.loop || []).slice() : [],
      bulletCount: this.getBulletCount(),
      cap: this.cap,
      zoneCount: this.zones.length,
      summonsAlive: this._aliveSummons(),
      dash: d ? {
        iteration: d.iteration, times: d.times, stage: d.stage,
        dirX: round3(d.dir.x), dirY: round3(d.dir.y), traveled: round3(d.traveled || 0),
        lengthPx: round1(d.lengthPx || 0), railWidthPx: d.railWidthPx || 0,
        lockX: round1(d.lock ? d.lock.x : 0), lockY: round1(d.lock ? d.lock.y : 0),
        chargeT: round3(Math.max(0, d.chargeT || 0)), recoverT: round3(Math.max(0, d.recoverT || 0)),
        returnT: round3(Math.max(0, d.returnT || 0))
      } : null,
      returning: !!this.returning,
      dead: this.dead,
      time: round3(this.time),
      stats: copyStats(this.stats)
    };
  };

  BossAI.prototype.reset = function (opts) {
    BossAI.call(this, this.bossName, opts || this.rawOpts);
    return this;
  };

  /* ---------------------------------------------------------
     입력 읽기
     --------------------------------------------------------- */
  BossAI.prototype._readBoss = function (bossState) {
    if (bossState && typeof bossState === 'object') {
      this.bossRef = bossState;
      if (typeof bossState.x === 'number') this.pos.x = bossState.x;
      if (typeof bossState.y === 'number') this.pos.y = bossState.y;
      if (typeof bossState.r === 'number') this.pos.r = bossState.r;
    }
  };
  BossAI.prototype._readPlayer = function (playerPos) {
    if (playerPos && typeof playerPos === 'object') {
      if (typeof playerPos.x === 'number') this.player.x = playerPos.x;
      if (typeof playerPos.y === 'number') this.player.y = playerPos.y;
      this.player.r = typeof playerPos.r === 'number' ? playerPos.r : num(this.opts.playerRadius, DEFAULT_PLAYER_RADIUS);
    }
  };
  BossAI.prototype._setBossPos = function (x, y) {
    this.pos.x = x;
    this.pos.y = y;
    if (this.bossRef && typeof this.bossRef === 'object') {
      this.bossRef.x = x;
      this.bossRef.y = y;
    }
  };
  BossAI.prototype._emit = function (ev, e) {
    if (typeof ev === 'function') ev(e);
  };
  BossAI.prototype._externalAlive = function () {
    if (this.opts.getBulletCount) {
      var n = this.opts.getBulletCount();
      return Math.max(0, num(n, 0));
    }
    if (this.bossRef && typeof this.bossRef.bulletCount === 'number') return Math.max(0, this.bossRef.bulletCount);
    return 0;
  };
  BossAI.prototype._aliveSummons = function () {
    if (this.opts.getSummonAlive) return Math.max(0, num(this.opts.getSummonAlive(), 0));
    if (this.bossRef && typeof this.bossRef.summonAlive === 'number') return Math.max(0, this.bossRef.summonAlive);
    return this.summons.length;
  };
  BossAI.prototype._hpRatio = function () {
    var b = this.bossRef;
    if (b) {
      if (typeof b.hp === 'number' && typeof b.maxhp === 'number' && b.maxhp > 0) return b.hp / b.maxhp;
      if (typeof b.hp === 'number' && typeof b.maxHp === 'number' && b.maxHp > 0) return b.hp / b.maxHp;
      if (typeof b.hpRatio === 'number') return b.hpRatio;
    }
    if (typeof this.opts.hpRatio === 'number') return this.opts.hpRatio;
    return null;
  };
  BossAI.prototype._dirToPlayer = function () {
    var dx = this.player.x - this.pos.x;
    var dy = this.player.y - this.pos.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-6) return { x: 0, y: 1 };
    return { x: dx / len, y: dy / len };
  };
  BossAI.prototype._muzzleY = function () { return this.pos.y + this.pos.r + 8; };

  /* ---------------------------------------------------------
     매 프레임 갱신
     --------------------------------------------------------- */
  BossAI.prototype.update = function (dt, bossState, playerPos, emit) {
    dt = num(dt, 0);
    if (dt < 0) dt = 0;
    if (dt > 0.25) dt = 0.25;   // 탭 정지 등으로 큰 dt 가 들어와도 한 번에 0.25초까지만 진행
    var ev = typeof emit === 'function' ? emit : noop;

    this._readBoss(bossState);
    this._readPlayer(playerPos);
    this.time += dt;

    if (!this.valid) return this.getState();

    this._advanceBullets(dt);
    if (this.dead) return this.getState();

    this._advanceZones(dt, ev);
    this._advanceSummons(dt);

    this._checkPhase(ev);
    if (this.state === 'dead') return this.getState();

    this._tick(dt, ev);
    this._advanceReturning(dt, ev);
    return this.getState();
  };

  /* [v93] 취소된 돌진 복귀 — 0.20초 동안 원위치로 보간(순간이동 금지) */
  BossAI.prototype._advanceReturning = function (dt, ev) {
    var r = this.returning;
    if (!r) return;
    r.t += dt;
    var p = clamp(r.t / r.dur, 0, 1);
    var e2 = 1 - (1 - p) * (1 - p);
    this._setBossPos(r.fromX + (r.originX - r.fromX) * e2, r.fromY + (r.originY - r.fromY) * e2);
    if (p >= 1) {
      this._setBossPos(r.originX, r.originY);
      this.returning = null;
      this._emit(ev, { type: 'dashAbortEnd', boss: this.bossName, phase: this.phaseNumber, x: round1(r.originX), y: round1(r.originY) });
    }
  };

  /* [v93] 직선 레일 계산 — 보스 위치에서 잠금점 방향으로 화면 벽까지(최대 maxLengthPx) */
  BossAI.prototype._calcRail = function (px, py, lockX, lockY, dd) {
    var ar = this.arena || { left: 48, right: this.screenW - 48, top: 70, bottom: this.screenH - 70 };
    var dx = lockX - px, dy = lockY - py;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-6) { dx = 0; dy = 1; len = 1; }
    var ux = dx / len, uy = dy / len;
    var maxLen = Math.max(1, num(dd.maxLengthPx, DASH_RAIL_MAX_DEFAULT));
    var tMax = Infinity;
    if (ux > 1e-6) tMax = Math.min(tMax, (ar.right - px) / ux);
    else if (ux < -1e-6) tMax = Math.min(tMax, (ar.left - px) / ux);
    if (uy > 1e-6) tMax = Math.min(tMax, (ar.bottom - py) / uy);
    else if (uy < -1e-6) tMax = Math.min(tMax, (ar.top - py) / uy);
    if (!(tMax > 0) || !isFinite(tMax)) tMax = maxLen;
    var wall = tMax <= maxLen + 1e-6;
    return { dir: { x: ux, y: uy }, lengthPx: Math.max(1, Math.min(tMax, maxLen)), wall: wall };
  };

  /* ---------------------------------------------------------
     탄 — 내부 추적(상한 120발 관리용)과 발사
     --------------------------------------------------------- */
  BossAI.prototype._advanceBullets = function (dt) {
    var arr = this.bullets;
    if (!arr.length) return;
    var W = this.screenW, H = this.screenH, m = 60;
    for (var i = arr.length - 1; i >= 0; i--) {
      var b = arr[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.t += dt;
      if (b.x < -m || b.x > W + m || b.y < -m || b.y > H + m || b.t > 14) arr.splice(i, 1);
    }
  };

  BossAI.prototype._fireBullet = function (shot, ev) {
    var cap = this.cap;
    var alive = this.getBulletCount();
    if (alive >= cap) {
      var need = alive + 1 - cap;
      if (this.bullets.length > 0) this.bullets.splice(0, Math.min(this.bullets.length, need));
      this.stats.purges++;
      this._emit(ev, { type: 'bulletPurge', boss: this.bossName, phase: this.phaseNumber, count: need, cap: cap, alive: alive });
    }
    var phaseMul = num(this.phase && this.phase.speedMul, 1);
    var sp = num(shot.speed, 200) * phaseMul;
    var angRad = shot.rad != null ? shot.rad : angleRadFor(num(shot.angleDeg, 0), this.opts.angleMode);
    var x = shot.x != null ? shot.x : this.pos.x;
    var y = shot.y != null ? shot.y : this.pos.y + this.pos.r * 0.5;
    var projId = shot.projectile || 'proj_orb';
    var B = this.dataRef;
    var pdef = (B && B.projectiles && B.projectiles[projId]) || null;
    var rad = num(shot.radius, pdef ? num(pdef.defaultRadius, 10) : 10);
    var dmg = num(shot.damage, pdef ? num(pdef.defaultDamage, 300) : 300);
    var kind = kindOfProjectile(projId);
    var bullet = {
      x: round1(x), y: round1(y),
      vx: Math.cos(angRad) * sp, vy: Math.sin(angRad) * sp,
      r: rad, radius: rad, dmg: dmg, damage: dmg, speed: round1(sp),
      angleDeg: num(shot.angleDeg, 0),
      projectile: projId, projectileKind: (pdef && pdef.kind) || 'orb', kind: kind,
      patternId: this.patternId, t: 0
    };
    this.bullets.push({ x: x, y: y, vx: bullet.vx, vy: bullet.vy, r: rad, t: 0 });
    this.stats.shots++;
    if (this.bullets.length > this.stats.maxBullets) this.stats.maxBullets = this.bullets.length;
    this._emit(ev, {
      type: 'fire', boss: this.bossName, patternId: this.patternId,
      patternType: this.pat ? this.pat.type : null, phase: this.phaseNumber, bullet: bullet
    });
    return bullet;
  };

  /* ---------------------------------------------------------
     페이즈 전환
     --------------------------------------------------------- */
  BossAI.prototype._checkPhase = function (ev) {
    var ratio = this._hpRatio();
    if (typeof ratio !== 'number' || isNaN(ratio)) return false;
    if (ratio <= 0) {
      this.dead = true;
      this._abortPattern(ev);
      this.state = 'dead';
      this.dash = null;
      this.bullets.length = 0;
      return false;
    }
    var B = this.dataRef;
    var ph = null;
    if (typeof ratio === 'number' && !isNaN(ratio)) ph = phaseForName(this.bossName, ratio);
    if (!ph) {
      var pct = clamp(ratio * 100, 0, 100);
      for (var i = 0; i < this.boss.phases.length; i++) {
        var p = this.boss.phases[i];
        if ((pct <= p.hpFromPct && pct > p.hpToPct) || (i === this.boss.phases.length - 1 && pct === 0)) { ph = p; break; }
      }
    }
    if (ph && ph.phase !== this.phaseNumber) {
      this._enterPhase(ph, ev);
      return true;
    }
    return false;
  };

  BossAI.prototype._enterPhase = function (ph, ev) {
    var from = this.phaseNumber;
    this.phase = ph;
    this.phaseNumber = ph.phase;
    this.firstOfPhase = true;
    this.phaseChangedOnce = true;
    this.phaseExtraTelegraph = this.extraTelegraphSec;
    this._abortPattern(ev);
    this.pendingIndex = 0;
    this.holdAfter = Math.max(0, num(ph.gapAfterPattern, 0));
    this.state = 'hold';
    this.timer = this.holdSec;
    this.stats.phaseChanges++;
    this._emit(ev, {
      type: 'phase', boss: this.bossName, from: from, to: ph.phase, phase: ph.phase,
      name: ph.name, holdSec: this.holdSec, gapAfterPattern: this.holdAfter,
      extraTelegraphSec: this.extraTelegraphSec
    });
    if (this.opts.onPhaseChange) this.opts.onPhaseChange(ph, from, this);
  };

  /* 진행 중이던 패턴 취소(페이즈 전환·사망). 이미 깔린 장판(zones)은 예고가 끝난 것이므로 그대로 터뜨린다. */
  BossAI.prototype._abortPattern = function (ev) {
    if (this.dash) {
      var d = this.dash;
      var moved = Math.abs(this.pos.x - d.origin.x) > 0.01 || Math.abs(this.pos.y - d.origin.y) > 0.01;
      if (moved) {
        /* [v93] 순간이동 대신 0.20초 복귀 보간 시작 — 연기 FX는 게임이 dashAborted로 그린다 */
        this.returning = { fromX: this.pos.x, fromY: this.pos.y, originX: d.origin.x, originY: d.origin.y, t: 0, dur: DASH_ABORT_RETURN };
        this._emit(ev, { type: 'dashAborted', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId, x: round1(d.origin.x), y: round1(d.origin.y), fromX: round1(this.pos.x), fromY: round1(this.pos.y) });
      }
    }
    this.dash = null;
    this.shots = null;
    this.aimLines = null;
    this.telegraphT = 0;
    this.telegraphDur = 0;
    this.telegraphKind = null;
    this.pat = null;
    this.patternId = null;
    this.execT = 0;
    this.execEnd = 0;
  };

  /* ---------------------------------------------------------
     상태 기계
     --------------------------------------------------------- */
  BossAI.prototype._tick = function (dt, ev) {
    switch (this.state) {
      case 'gap':
        this.timer -= dt;
        if (this.timer <= 0) this._beginPattern(this.pendingIndex, ev);
        break;
      case 'hold':
        this.timer -= dt;
        if (this.timer <= 0) {
          if (this.holdAfter > 0) {
            this.state = 'gap';
            this.timer = this.holdAfter;
            this.pendingIndex = 0;
            this._emit(ev, { type: 'wait', kind: 'gap', duration: this.holdAfter, phase: this.phaseNumber });
          } else {
            this._beginPattern(0, ev);
          }
        }
        break;
      case 'telegraph':
        this.telegraphT -= dt;
        if (this.telegraphT <= 0) {
          this.telegraphT = 0;
          this._beginExecute(ev);
        }
        break;
      case 'execute':
        this._tickExecute(dt, ev);
        break;
      case 'cool':
        this.timer -= dt;
        if (this.timer <= 0) this._afterCooldown(ev);
        break;
      default:
        break;
    }
  };

  BossAI.prototype._beginPattern = function (index, ev) {
    var loop = (this.phase && this.phase.loop) || [];
    if (!loop.length) { this.state = 'cool'; this.timer = 1; return; }
    index = ((index % loop.length) + loop.length) % loop.length;
    var pid = loop[index];
    var pat = this.boss.patterns && this.boss.patterns[pid];
    var tries = 0;
    while (!pat && tries < loop.length) { index = (index + 1) % loop.length; pid = loop[index]; pat = this.boss.patterns[pid]; tries++; }
    if (!pat) { this.state = 'cool'; this.timer = 1; return; }

    this.loopIndex = index;
    this.pendingIndex = index;
    this.patternId = pid;
    this.pat = pat;
    this.execT = 0;
    this.execEnd = 0;
    this.shots = null;
    this.aimLines = null;
    this.dash = null;

    this.telegraphExtra = (this.firstOfPhase && this.phaseChangedOnce) ? this.phaseExtraTelegraph : 0;
    this.firstOfPhase = false;
    this.telegraphKind = pat.telegraphKind || 'muzzleFlash';
    this.telegraphDur = Math.max(0, num(pat.telegraph, 0)) + this.telegraphExtra;
    this.telegraphT = this.telegraphDur;
    this.state = 'telegraph';

    if (pat.type === 'aimLine') {
      /* lockX: 'player' → 예고 시작 순간의 플레이어 x 고정, 'fixed' → 보스 x 기준 고정 */
      var pl = this.player, bx = this.pos.x;
      this.aimLines = (pat.lines || []).map(function (l) {
        var lx = (l.lockX === 'player') ? (pl.x + num(l.offsetPx, 0)) : (bx + num(l.offsetPx, 0));
        return { x: lx, line: l };
      });
    } else if (pat.type === 'groundZone') {
      var zones = pat.zones || [];
      var margin = num(this.opts.groundMarginPx, 8);
      for (var zi = 0; zi < zones.length; zi++) {
        var z = zones[zi];
        var zr = Math.max(1, num(z.radius, num(pat.radius, 44)));
        var zx = clamp(this.player.x + num(z.dxFromPlayer, 0), zr + margin, this.screenW - zr - margin);
        var zy = this.player.y;
        var zdelay = Math.max(0, num(z.delay, num(pat.telegraph, 0.7)));
        this.zones.push({
          patternId: pid, index: zi, x: zx, y: zy, radius: zr, t: zdelay, delay: zdelay,
          damage: num(pat.damage, 300), projectile: pat.projectile || 'proj_rock',
          burn: Math.max(0, num(pat.burnDuration, 0)), burnLeft: 0, state: 'warn'
        });
      }
    } else if (pat.type === 'dash') {
      /* [v93] 돌진 패턴 시작 — 표적 잠금(현재 플레이어 좌표) + 화면 벽까지 직선 레일 */
      var dd = pat.dash || {};
      var lockX = clamp(this.player.x, 8, this.screenW - 8);
      var lockY = clamp(this.player.y, 8, this.screenH - 8);
      var rl = this._calcRail(this.pos.x, this.pos.y, lockX, lockY, dd);
      this.dash = {
        origin: { x: this.pos.x, y: this.pos.y },
        fromX: this.pos.x, fromY: this.pos.y,
        lock: { x: lockX, y: lockY },
        dir: rl.dir,
        lengthPx: rl.lengthPx,
        wallLimited: rl.wall,
        wallStop: dd.wallStop !== false,
        iteration: 1,
        times: Math.max(1, Math.round(num(pat.times, 1))),
        betweenSec: Math.max(0, num(pat.betweenSec, DASH_BETWEEN_DEFAULT)),
        stage: 'rail', awaitingDash: true, hit: false, traveled: 0,
        betweenT: 0, chargeT: 0, recoverT: 0, returnT: 0, returnFrom: null, reachedWall: false,
        railWidthPx: Math.max(1, num(dd.railWidthPx, num(this.opts.dashBandWidthPx, DASH_BAND_DEFAULT))),
        chargeSec: Math.max(0, num(dd.chargeSec, DASH_CHARGE_DEFAULT)),
        speed: Math.max(1, num(dd.speed, 960)),
        recoverSec: Math.max(0, num(dd.recoverSec, DASH_RECOVER_DEFAULT)),
        returnSec: Math.max(0.05, num(dd.returnSec, DASH_RETURN_DEFAULT)),
        contactDamage: num(dd.contactDamage, 320),
        widthPx: Math.max(1, num(dd.railWidthPx, num(pat.widthPx, num(this.opts.dashBandWidthPx, DASH_BAND_DEFAULT))))
      };
    }

    this.stats.patterns++;
    this._emit(ev, {
      type: 'patternStart', boss: this.bossName, patternId: pid, name: pat.name,
      patternType: pat.type, phase: this.phaseNumber, index: index
    });
    this._emit(ev, {
      type: 'telegraph', boss: this.bossName, patternId: pid, name: pat.name, patternType: pat.type,
      kind: this.telegraphKind, duration: this.telegraphDur, baseDuration: num(pat.telegraph, 0),
      extra: this.telegraphExtra, x: round1(this.pos.x), y: round1(this.pos.y)
    });
  };

  /* 예고 시간이 끝나면 패턴 실행 시작 */
  BossAI.prototype._beginExecute = function (ev) {
    var pat = this.pat;
    if (!pat) { this._finishPattern(ev); return; }
    var type = pat.type;
    this.state = 'execute';
    this.execT = 0;
    this.execEnd = POST_FIRE_SEC;

    if (type === 'fan') {
      this._fireFan(ev);
      this._finishPattern(ev);
      return;
    }
    if (type === 'volley' || type === 'aimLine' || type === 'sweep') {
      this._buildShots(type);
      var lastT = 0;
      for (var i = 0; i < this.shots.length; i++) if (this.shots[i].t > lastT) lastT = this.shots[i].t;
      this.execEnd = lastT + POST_FIRE_SEC;
      return;
    }
    if (type === 'groundZone') {
      var maxT = 0;
      for (var z = 0; z < this.zones.length; z++) {
        var zn = this.zones[z];
        if (zn.patternId === this.patternId && zn.state === 'warn' && zn.t > maxT) maxT = zn.t;
      }
      this.execEnd = Math.max(POST_FIRE_SEC, maxT + POST_FIRE_SEC);
      return;
    }
    if (type === 'dash') {
      this._startDashMove(ev);
      return;
    }
    if (type === 'summon') {
      this._doSummon(ev);
      this.execEnd = this._summonHold();
      return;
    }
    this._finishPattern(ev);
  };

  BossAI.prototype._tickExecute = function (dt, ev) {
    var pat = this.pat;
    if (!pat) { this._finishPattern(ev); return; }
    if (pat.type === 'dash') { this._tickDash(dt, ev); return; }
    this.execT += dt;
    if (this.shots && this.shots.length) {
      while (this.shots.length && this.shots[0].t <= this.execT + 1e-9) {
        var s = this.shots.shift();
        this._fireBullet(s, ev);
      }
    }
    if (this.execT >= this.execEnd) this._finishPattern(ev);
  };

  BossAI.prototype._summonHold = function () {
    if (this.opts.summonHoldSec != null) return Math.max(0, num(this.opts.summonHoldSec, DEFAULT_SUMMON_HOLD));
    if (own(SUMMON_HOLD, this.bossName)) return SUMMON_HOLD[this.bossName];
    return DEFAULT_SUMMON_HOLD;
  };

  /* ---------------------------------------------------------
     패턴별 발사
     --------------------------------------------------------- */
  BossAI.prototype._fireFan = function (ev) {
    var pat = this.pat;
    var ways = Math.max(1, Math.round(num(pat.ways, 1)));
    var arc = num(pat.arcDeg, 0);
    var center = num(pat.centerDeg, 0);
    var skip = pat.skip || [];
    for (var i = 0; i < ways; i++) {
      if (skip.indexOf(i) >= 0) continue;
      var deg = ways === 1 ? center : (center - arc / 2 + (arc * i) / (ways - 1));
      this._fireBullet({
        angleDeg: deg, speed: num(pat.speed, 200),
        radius: num(pat.radius, 11), damage: num(pat.damage, 300),
        projectile: pat.projectile || 'proj_orb'
      }, ev);
    }
  };

  BossAI.prototype._buildShots = function (type) {
    var pat = this.pat;
    var out = [];
    var i, k, l, locked;
    if (type === 'volley') {
      var streams = pat.streams || [];
      for (i = 0; i < streams.length; i++) {
        var s = streams[i];
        var count = Math.max(1, Math.round(num(s.count, 1)));
        var interval = Math.max(0, num(s.interval, 0));
        for (k = 0; k < count; k++) {
          out.push({
            t: k * interval, angleDeg: num(s.angleDeg, 0), speed: num(s.speed, 240),
            radius: num(s.radius, num(pat.radius, 11)),
            damage: num(s.damage, num(pat.damage, 300)),
            projectile: s.projectile || pat.projectile || 'proj_orb'
          });
        }
      }
    } else if (type === 'sweep') {
      var shotN = Math.max(1, Math.round(num(pat.shots, 1)));
      var ways = Math.max(1, Math.round(num(pat.ways, 1)));
      var start = num(pat.startDeg, 0);
      var turn = num(pat.turnDeg, 0);
      var iv = Math.max(0, num(pat.interval, 0.14));
      var step = num(pat.waysStepDeg, 20);
      for (k = 0; k < shotN; k++) {
        var deg = start + turn * k;
        for (var w = 0; w < ways; w++) {
          var off = (w - (ways - 1) / 2) * step;
          out.push({
            t: k * iv, angleDeg: deg + off, speed: num(pat.speed, 200),
            radius: num(pat.radius, 11), damage: num(pat.damage, 300),
            projectile: pat.projectile || 'proj_orb'
          });
        }
      }
    } else if (type === 'aimLine') {
      var lines = pat.lines || [];
      var mY = this.opts.aimLineSpawnY != null ? num(this.opts.aimLineSpawnY, this._muzzleY()) : this._muzzleY();
      for (i = 0; i < lines.length; i++) {
        l = lines[i];
        locked = (this.aimLines && this.aimLines[i]) || { x: this.pos.x + num(l.offsetPx, 0) };
        var lc = Math.max(1, Math.round(num(l.count, 1)));
        var liv = Math.max(0, num(l.interval, 0));
        for (k = 0; k < lc; k++) {
          out.push({
            t: k * liv, x: locked.x, y: mY, angleDeg: 0, speed: num(l.speed, 250),
            radius: num(pat.radius, 10), damage: num(pat.damage, 300),
            projectile: pat.projectile || 'proj_orb'
          });
        }
      }
    }
    out.sort(function (a, b) { return a.t - b.t; });
    this.shots = out;
  };

  BossAI.prototype._finishPattern = function (ev) {
    var pat = this.pat;
    var pid = this.patternId;
    if (pat) {
      this.stats.patternsDone++;
      this._emit(ev, {
        type: 'patternEnd', boss: this.bossName, patternId: pid, name: pat.name,
        patternType: pat.type, phase: this.phaseNumber
      });
    }
    var cd = pat ? Math.max(0, num(pat.cooldown, 1.5) * num(this.phase && this.phase.cooldownMul, 1)) : 1;
    if (this.opts.gapRule === 'max' && this.phase) cd = Math.max(cd, num(this.phase.gapAfterPattern, 0));
    this.state = 'cool';
    this.timer = cd;
    this.shots = null;
    this.aimLines = null;
    this.dash = null;
    this.execT = 0;
    this.execEnd = 0;
    this.telegraphKind = null;
    this.pat = null;
    this.patternId = null;
    this.lastPatternId = pid;
  };

  /* 휴식(cooldown)이 끝난 뒤 다음 패턴 예약 */
  BossAI.prototype._afterCooldown = function (ev) {
    var loop = (this.phase && this.phase.loop) || [];
    if (!loop.length) { this.timer = 1; return; }
    var nextIndex = (this.loopIndex + 1) % loop.length;
    var nextId = loop[nextIndex];
    var gapSec = 0;
    if (this.opts.gapRule === 'add') {
      /* 데이터 주석: "페이즈 첫 패턴 앞, 그리고 패턴이 바뀔 때 두는 무공격 휴식" */
      if (nextId !== this.lastPatternId) gapSec = Math.max(0, num(this.phase.gapAfterPattern, 0));
    } else if (this.opts.gapRule === 'wrapOnly') {
      if (nextIndex === 0) gapSec = Math.max(0, num(this.phase.gapAfterPattern, 0));
    }
    if (gapSec > 0) {
      this.pendingIndex = nextIndex;
      this.state = 'gap';
      this.timer = gapSec;
      this._emit(ev, { type: 'wait', kind: 'gap', duration: gapSec, phase: this.phaseNumber });
    } else {
      this._beginPattern(nextIndex, ev);
    }
  };

  /* ---------------------------------------------------------
     돌진(dash)
     --------------------------------------------------------- */
  /* [v93] 레일 예고가 끝나면 돌진이 아니라 '기 모으기(charge)'를 먼저 연다 */
  BossAI.prototype._startDashMove = function (ev) {
    var dash = this.dash;
    if (!dash) { this._finishPattern(ev); return; }
    dash.stage = 'charge';
    dash.chargeT = dash.chargeSec;
    dash.traveled = 0;
    dash.hit = false;
    dash.awaitingDash = false;
    this._emit(ev, {
      type: 'chargeStart', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId,
      index: dash.iteration, times: dash.times, x: round1(this.pos.x), y: round1(this.pos.y),
      dirX: round3(dash.dir.x), dirY: round3(dash.dir.y), chargeSec: dash.chargeSec,
      lengthPx: round1(dash.lengthPx)
    });
  };
  BossAI.prototype._beginDashRun = function (ev) {
    var dash = this.dash;
    dash.stage = 'dash';
    dash.traveled = 0;
    dash.hit = false;
    dash.reachedWall = false;
    this.stats.dashes++;
    this._emit(ev, {
      type: 'dashStart', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId,
      index: dash.iteration, times: dash.times, x: round1(this.pos.x), y: round1(this.pos.y),
      originX: round1(dash.origin.x), originY: round1(dash.origin.y),
      dirX: round3(dash.dir.x), dirY: round3(dash.dir.y),
      lengthPx: round1(dash.lengthPx), speed: dash.speed, widthPx: dash.railWidthPx,
      contactDamage: dash.contactDamage,
      rail: { x: round1(dash.fromX), y: round1(dash.fromY), dirX: round3(dash.dir.x), dirY: round3(dash.dir.y), lengthPx: round1(dash.lengthPx), widthPx: dash.railWidthPx }
    });
  };

  BossAI.prototype._distPointToSegment = function (px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2;
    t = clamp(t, 0, 1);
    var cx = x1 + dx * t, cy = y1 + dy * t;
    return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
  };

  BossAI.prototype._relockDash = function (ev) {
    var pat = this.pat;
    var dash = this.dash;
    dash.fromX = this.pos.x;
    dash.fromY = this.pos.y;
    var dd = (pat && pat.dash) || {};
    /* 2연속 돌진은 벽에 박힌 자리에서 현재 플레이어 위치를 다시 잠근다 — rail 0.55s · charge 0.25s */
    var lockX = clamp(this.player.x, 8, this.screenW - 8);
    var lockY = clamp(this.player.y, 8, this.screenH - 8);
    var rl = this._calcRail(this.pos.x, this.pos.y, lockX, lockY, dd);
    dash.lock = { x: lockX, y: lockY };
    dash.dir = rl.dir;
    dash.lengthPx = rl.lengthPx;
    dash.chargeSec = Math.min(dash.chargeSec, DASH_RELOCK_CHARGE);
    dash.awaitingDash = true;
    dash.stage = 'rail';
    this.telegraphExtra = 0;
    this.telegraphKind = pat.telegraphKind || 'chargeRail';
    this.telegraphDur = Math.min(Math.max(0, num(pat.telegraph, 0.8)), DASH_RELOCK_RAIL);
    this.telegraphT = this.telegraphDur;
    this.state = 'telegraph';
    this._emit(ev, {
      type: 'telegraph', boss: this.bossName, patternId: this.patternId, name: pat.name,
      patternType: 'dash', kind: this.telegraphKind, duration: this.telegraphDur,
      baseDuration: this.telegraphDur, extra: 0, dashIteration: dash.iteration,
      x: round1(this.pos.x), y: round1(this.pos.y)
    });
  };

  BossAI.prototype._tickDash = function (dt, ev) {
    var dash = this.dash;
    if (!dash) { this._finishPattern(ev); return; }

    /* [v93] 1) 기 모으기 charge 0.30s */
    if (dash.stage === 'charge') {
      dash.chargeT -= dt;
      if (dash.chargeT <= 0) { dash.chargeT = 0; this._beginDashRun(ev); }
      return;
    }
    /* 2) 직선 고속 돌진 dash — 잠금 방향 고정, wallStop(좌우 보스레인·위 70·아래 H−70) 또는 레일 끝에서 정지 */
    if (dash.stage === 'dash') {
      var phaseMul = num(this.phase && this.phase.speedMul, 1);
      var remain = dash.lengthPx - dash.traveled;
      var step = Math.min(remain, dash.speed * phaseMul * dt);
      var ox = this.pos.x, oy = this.pos.y;
      var nx = ox + dash.dir.x * step, ny = oy + dash.dir.y * step;
      var ar = this.arena || { left: 48, right: this.screenW - 48, top: 70, bottom: this.screenH - 70 };
      var wall = false;
      if (dash.wallStop) {
        var cx = clamp(nx, ar.left, ar.right), cy = clamp(ny, ar.top, ar.bottom);
        if (cx !== nx || cy !== ny) { wall = true; nx = cx; ny = cy; }
      }
      this._setBossPos(nx, ny);
      var moved = Math.sqrt((nx - ox) * (nx - ox) + (ny - oy) * (ny - oy));
      dash.traveled += moved;
      if (!dash.hit) {
        var pr = num(this.player.r, num(this.opts.playerRadius, DEFAULT_PLAYER_RADIUS));
        var dist = this._distPointToSegment(this.player.x, this.player.y, ox, oy, nx, ny);
        if (dist <= dash.railWidthPx / 2 + pr) {
          dash.hit = true;
          this.stats.playerHits++;
          this._emit(ev, {
            type: 'playerHit', source: 'dash', phase: this.phaseNumber, damage: dash.contactDamage,
            patternId: this.patternId, x: round1(this.player.x), y: round1(this.player.y)
          });
        }
      }
      var hitWallStop = wall || (dash.wallLimited && dash.traveled >= dash.lengthPx - 1e-6);
      if (hitWallStop || dash.traveled >= dash.lengthPx - 1e-6 || moved < 1e-6) {
        dash.reachedWall = hitWallStop;
        dash.stage = 'recover';
        dash.recoverT = dash.recoverSec;
        this._emit(ev, {
          type: 'dashEnd', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId,
          index: dash.iteration, x: round1(this.pos.x), y: round1(this.pos.y), wall: hitWallStop
        });
      }
      return;
    }
    /* 3) 무방비 후딜 recover 1.00s — 벽에 박힌 채 휘청 */
    if (dash.stage === 'recover') {
      dash.recoverT -= dt;
      if (dash.recoverT > 0) return;
      if (dash.iteration < dash.times) {
        dash.stage = 'between';
        dash.betweenT = dash.betweenSec;
        return;
      }
      dash.stage = 'return';
      dash.returnT = dash.returnSec;
      dash.returnFrom = { x: this.pos.x, y: this.pos.y };
      this._emit(ev, {
        type: 'dashReturnStart', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId,
        x: round1(this.pos.x), y: round1(this.pos.y),
        originX: round1(dash.origin.x), originY: round1(dash.origin.y), returnSec: dash.returnSec
      });
      return;
    }
    /* 2연속 돌진 between 0.25s → 두 번째 레일(0.55s)부터 다시 */
    if (dash.stage === 'between') {
      dash.betweenT -= dt;
      if (dash.betweenT > 0) return;
      dash.iteration += 1;
      this._relockDash(ev);
      return;
    }
    /* 4) 도약 복귀 return 0.45s — origin으로 보간(포물선 연출은 게임 그림이 그린다) */
    if (dash.stage === 'return') {
      dash.returnT -= dt;
      var p = clamp(1 - dash.returnT / dash.returnSec, 0, 1);
      var e2 = 1 - (1 - p) * (1 - p);
      var fx = dash.returnFrom ? dash.returnFrom.x : dash.origin.x;
      var fy = dash.returnFrom ? dash.returnFrom.y : dash.origin.y;
      this._setBossPos(fx + (dash.origin.x - fx) * e2, fy + (dash.origin.y - fy) * e2);
      if (dash.returnT <= 0) {
        this._setBossPos(dash.origin.x, dash.origin.y);
        this._emit(ev, { type: 'dashReturnEnd', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId, x: round1(this.pos.x), y: round1(this.pos.y) });
        this._finishPattern(ev);
      }
      return;
    }
  };

  /* ---------------------------------------------------------
     원형 장판(groundZone) · 불길(burn) · 소환(summon)
     --------------------------------------------------------- */
  BossAI.prototype._advanceZones = function (dt, ev) {
    var zones = this.zones;
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (z.state === 'warn') {
        z.t -= dt;
        if (z.t <= 0) {
          z.state = 'burst';
          var dx = this.player.x - z.x, dy = this.player.y - z.y;
          var hitPlayer = (dx * dx + dy * dy) <= z.radius * z.radius;
          this.stats.bursts++;
          this._emit(ev, {
            type: 'groundBurst', boss: this.bossName, phase: this.phaseNumber, patternId: z.patternId,
            x: round1(z.x), y: round1(z.y), radius: z.radius, damage: z.damage,
            projectile: z.projectile, projectileKind: kindOfProjectile(z.projectile), hitPlayer: hitPlayer
          });
          if (hitPlayer) {
            this.stats.playerHits++;
            this._emit(ev, { type: 'playerHit', source: 'groundZone', phase: this.phaseNumber, damage: z.damage, patternId: z.patternId, x: round1(z.x), y: round1(z.y) });
          }
          if (z.burn > 0) {
            z.state = 'burn';
            z.burnLeft = z.burn;
            this._emit(ev, {
              type: 'burnStart', boss: this.bossName, phase: this.phaseNumber, patternId: z.patternId,
              x: round1(z.x), y: round1(z.y), radius: z.radius, damage: z.damage,
              duration: z.burn, hitPlayer: hitPlayer
            });
          } else {
            zones.splice(i, 1);
          }
        }
      } else if (z.state === 'burn') {
        z.burnLeft -= dt;
        if (z.burnLeft <= 0) {
          this._emit(ev, { type: 'burnEnd', boss: this.bossName, phase: this.phaseNumber, patternId: z.patternId, x: round1(z.x), y: round1(z.y), radius: z.radius });
          zones.splice(i, 1);
        }
      }
    }
  };

  BossAI.prototype._advanceSummons = function (dt) {
    for (var i = this.summons.length - 1; i >= 0; i--) {
      this.summons[i].t -= dt;
      if (this.summons[i].t <= 0) this.summons.splice(i, 1);
    }
  };

  BossAI.prototype._doSummon = function (ev) {
    var pat = this.pat;
    var sm = pat.summon || {};
    var maxAlive = Math.max(0, Math.round(num(sm.maxAlive, 4)));
    var want = Math.max(1, Math.round(num(sm.count, 1)));
    var alive = this._aliveSummons();
    var room = Math.max(0, maxAlive - alive);
    var n = Math.min(want, room);
    var offsets = (sm.spawnOffsetsPx && sm.spawnOffsetsPx.length) ? sm.spawnOffsetsPx : [-90, 90];
    var life = Math.max(0, num(sm.lifetimeSec, 12));
    var spawns = [];
    for (var i = 0; i < n; i++) {
      var off = num(offsets[i % offsets.length], 0);
      var sx = clamp(this.pos.x + off, 16, this.screenW - 16);
      var sy = this.pos.y;
      spawns.push({
        x: round1(sx), y: round1(sy), offsetPx: off, unit: sm.unit || null,
        fallbackUnit: sm.fallbackUnit || null, lifetimeSec: life
      });
      this.summons.push({ t: life });
    }
    if (n > 0) this.stats.summons += n;
    this._emit(ev, {
      type: 'summon', boss: this.bossName, phase: this.phaseNumber, patternId: this.patternId,
      unit: sm.unit || null, fallbackUnit: sm.fallbackUnit || null,
      count: n, requested: want, maxAlive: maxAlive, aliveBefore: alive,
      spawns: spawns, lifetimeSec: life, blocked: n === 0
    });
  };

  /* ---------------------------------------------------------
     예고 그림 — ctx·camera 만 알면 된다
     --------------------------------------------------------- */
  BossAI.prototype.getTelegraphs = function () {
    var out = [];
    var warnZones = [];
    for (var i = 0; i < this.zones.length; i++) {
      var z = this.zones[i];
      if (z.state === 'warn') {
        warnZones.push({
          x: round1(z.x), y: round1(z.y), radius: z.radius, t: round3(z.t),
          delay: z.delay, progress: round3(clamp(1 - z.t / z.delay, 0, 1)), patternId: z.patternId
        });
      }
    }
    var hasGroundEntry = false;
    if (this.state === 'telegraph' && this.pat) {
      var k = this.telegraphDur > 0 ? clamp(1 - this.telegraphT / this.telegraphDur, 0, 1) : 1;
      var kind = this.telegraphKind;
      if (kind === 'aimLine') {
        var lines = [];
        for (var li = 0; li < (this.aimLines || []).length; li++) lines.push(round1(this.aimLines[li].x));
        out.push({ kind: 'aimLine', lines: lines, progress: round3(k) });
      } else if ((kind === 'chargeRail' || kind === 'chargeBand') && this.dash) {
        var d = this.dash;
        out.push({
          kind: 'chargeRail', x: round1(d.fromX), y: round1(d.fromY),
          dirX: round3(d.dir.x), dirY: round3(d.dir.y),
          lengthPx: round1(d.lengthPx), widthPx: d.railWidthPx, progress: round3(k),
          phase: 'rail', showLock: true, lockX: round1(d.lock.x), lockY: round1(d.lock.y),
          iteration: d.iteration, times: d.times
        });
      } else if (kind === 'groundCircle') {
        hasGroundEntry = true;
        out.push({ kind: 'groundCircle', zones: warnZones, progress: round3(k) });
      } else if (kind === 'castCircle') {
        out.push({
          kind: 'castCircle', x: round1(this.pos.x), y: round1(this.pos.y),
          radius: round1(this.pos.r + 14 + 18 * k), progress: round3(k)
        });
      } else {
        out.push({
          kind: 'muzzleFlash', x: round1(this.pos.x), y: round1(this._muzzleY()),
          progress: round3(k)
        });
      }
    }
    if (!hasGroundEntry && warnZones.length) out.push({ kind: 'groundCircle', zones: warnZones, progress: 1 });
    /* [v93] 돌진 실행 단계 — charge(레일 1.5배 밝게) · recover(머리 위 별 2개) */
    if (this.dash && this.pat && this.pat.type === 'dash') {
      var dd = this.dash;
      if (dd.stage === 'charge') {
        out.push({
          kind: 'chargeRail', x: round1(dd.fromX), y: round1(dd.fromY),
          dirX: round3(dd.dir.x), dirY: round3(dd.dir.y),
          lengthPx: round1(dd.lengthPx), widthPx: dd.railWidthPx, progress: 1,
          phase: 'charge', showLock: false, iteration: dd.iteration, times: dd.times
        });
      } else if (dd.stage === 'recover') {
        out.push({
          kind: 'dashRecover', x: round1(this.pos.x), y: round1(this.pos.y), r: this.pos.r,
          progress: round3(clamp(1 - dd.recoverT / Math.max(0.001, dd.recoverSec), 0, 1))
        });
      }
    }
    return out;
  };

  BossAI.prototype.drawTelegraphs = function (ctx, camera) {
    if (!ctx || !this.valid) return 0;
    var list = this.getTelegraphs();
    if (!list.length) return 0;
    var cam = camera || {};
    var cx = num(cam.x, 0), cy = num(cam.y, 0);
    var zoom = num(cam.zoom != null ? cam.zoom : cam.scale, 1);
    if (!(zoom > 0)) zoom = 1;
    ctx.save();
    if (cx || cy) ctx.translate(-cx, -cy);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    var blink = 0.85 + 0.15 * Math.sin(this.time * 22);
    var drawn = 0;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var k = clamp(num(t.progress, 0), 0, 1);
      if (t.kind === 'muzzleFlash') {
        var R = 10 + 10 * k;
        ctx.globalAlpha = Math.min(1, (0.55 + 0.4 * k) * blink);
        ctx.fillStyle = 'rgba(255,170,70,0.85)';
        ctx.beginPath(); ctx.arc(t.x, t.y, R * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff2d0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(t.x - R, t.y); ctx.lineTo(t.x + R, t.y);
        ctx.moveTo(t.x, t.y - R * 0.8); ctx.lineTo(t.x, t.y + R * 0.8); ctx.stroke();
        ctx.globalAlpha = 1;
        drawn++;
      } else if (t.kind === 'castCircle') {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,90,60,' + (0.45 + 0.35 * k).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,80,50,' + (0.10 + 0.14 * k).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.fill();
        drawn++;
      } else if (t.kind === 'aimLine') {
        ctx.strokeStyle = 'rgba(255,42,26,' + Math.min(1, (0.32 + 0.36 * k) * blink).toFixed(2) + ')';
        ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -this.time * 90;
        for (var li = 0; li < t.lines.length; li++) {
          var lx = t.lines[li];
          ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, this.screenH); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
        drawn++;
      } else if (t.kind === 'chargeRail') {
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(Math.atan2(t.dirY, t.dirX));
        var hw = t.widthPx / 2, rlen = t.lengthPx;
        var isCharge = t.phase === 'charge';
        var boost = isCharge ? 1.4 : 1;
        /* [v94a] 보스 돌진 레일 예고 유지 — 톤만 정돈: 자극적인 원색 빨강 대신 차분한 적동·주황 반투명 + 얇은 테두리 */
        /* 1) 띠 — 바깥 채움 */
        ctx.fillStyle = 'rgba(198,58,42,' + Math.min(1, (0.08 + 0.10 * k) * boost).toFixed(2) + ')';
        ctx.fillRect(0, -hw, rlen, t.widthPx);
        /* 2) 진행 채움 — 시작→끝 */
        ctx.fillStyle = 'rgba(255,128,86,' + Math.min(1, (0.08 + 0.13 * k) * boost).toFixed(2) + ')';
        ctx.fillRect(0, -hw, rlen * k, t.widthPx);
        if (isCharge) { ctx.fillStyle = 'rgba(255,146,100,0.2)'; ctx.fillRect(0, -hw, rlen, t.widthPx); }
        /* 3) 테두리 — 얇고 차분한 주홍 */
        ctx.strokeStyle = isCharge ? 'rgba(255,160,115,0.85)' : 'rgba(255,120,92,0.72)';
        ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        ctx.strokeRect(0, -hw, rlen, t.widthPx);
        /* 4) 중앙 점선 — 얇은 흐르는 점선 */
        ctx.strokeStyle = 'rgba(255,104,82,0.9)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.setLineDash([8, 10]); ctx.lineDashOffset = -this.time * 100;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rlen, 0); ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
        /* 5) 끝 화살촉 14px */
        ctx.fillStyle = 'rgba(255,110,82,0.92)';
        ctx.beginPath(); ctx.moveTo(rlen + 14, 0); ctx.lineTo(rlen - 2, -8); ctx.lineTo(rlen - 2, 8); ctx.closePath(); ctx.fill();
        ctx.restore();
        /* 6) 잠금 표시 — 표적 위치 반지름 20px 주홍 원 + 십자선(깜빡임 0.85+0.15sin(time×22)), 레일 0.8초 동안만 */
        if (t.showLock && t.lockX != null) {
          var bl = 0.85 + 0.15 * Math.sin(this.time * 22);
          ctx.save();
          ctx.globalAlpha = bl;
          ctx.strokeStyle = 'rgba(255,104,82,0.92)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(t.lockX, t.lockY, 20, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(t.lockX - 30, t.lockY); ctx.lineTo(t.lockX - 10, t.lockY);
          ctx.moveTo(t.lockX + 10, t.lockY); ctx.lineTo(t.lockX + 30, t.lockY);
          ctx.moveTo(t.lockX, t.lockY - 30); ctx.lineTo(t.lockX, t.lockY - 10);
          ctx.moveTo(t.lockX, t.lockY + 10); ctx.lineTo(t.lockX, t.lockY + 30);
          ctx.stroke();
          ctx.restore();
        }
        drawn++;
      } else if (t.kind === 'dashRecover') {
        /* 후딜 — 머리 위 노란 별 2개 회전 */
        ctx.save();
        var bx = t.x, by = t.y - t.r - 22;
        for (var si = 0; si < 2; si++) {
          var an = this.time * 4.6 + si * Math.PI;
          var sx = bx + Math.cos(an) * 16, sy = by + Math.sin(an) * 5;
          ctx.fillStyle = '#ffe066'; ctx.strokeStyle = 'rgba(60,30,0,0.9)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (var pt = 0; pt < 10; pt++) {
            var rr = (pt % 2 === 0) ? 6.5 : 2.8;
            var pa = -Math.PI / 2 + pt * Math.PI / 5;
            var px = sx + Math.cos(pa) * rr, py = sy + Math.sin(pa) * rr;
            if (pt === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        drawn++;
            } else if (t.kind === 'groundCircle') {
        for (var zi = 0; zi < t.zones.length; zi++) {
          var z = t.zones[zi];
          var zk = clamp(num(z.progress, 0), 0, 1);
          ctx.fillStyle = 'rgba(255,70,40,' + (0.12 + 0.22 * zk).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,60,40,0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,120,60,' + (0.18 + 0.25 * zk).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(z.x, z.y, Math.max(1, z.radius * zk), 0, Math.PI * 2); ctx.fill();
        }
        drawn++;
      }
    }
    ctx.restore();
    return drawn;
  };

  /* ---------------------------------------------------------
     모듈 공개 함수
     --------------------------------------------------------- */
  function create(bossName, opts) { return new BossAI(bossName, opts); }

  /** 한 우두머리를 정해진 시간만큼 무인 시험 실행한다(QA·밸런스 확인용). */
  function simulate(bossName, seconds, opts) {
    opts = opts || {};
    var ai = create(bossName, opts);
    var events = [];
    var dt = num(opts.dt, 1 / 60);
    if (!(dt > 0)) dt = 1 / 60;
    var steps = Math.ceil(num(seconds, 30) / dt);
    var bossState = {
      x: num(opts.bossX, ai.screenW / 2), y: num(opts.bossY, DEFAULT_BOSS_Y), r: DEFAULT_BOSS_R,
      hp: 1, maxhp: 1
    };
    var player = {
      x: num(opts.playerX, ai.screenW / 2), y: num(opts.playerY, ai.screenH * 0.7),
      r: num(opts.playerR, DEFAULT_PLAYER_RADIUS)
    };
    var maxBulletsSeen = 0;
    var emit = function (ev) {
      events.push(ev);
      if (typeof opts.onEvent === 'function') opts.onEvent(ev);
    };
    for (var i = 0; i < steps; i++) {
      if (typeof opts.hpAt === 'function') {
        var r = opts.hpAt(i * dt);
        if (typeof r === 'number') { bossState.hp = r; bossState.maxhp = 1; }
      }
      ai.update(dt, bossState, player, emit);
      var bc = ai.getBulletCount();
      if (bc > maxBulletsSeen) maxBulletsSeen = bc;
    }
    return { ai: ai, events: events, state: ai.getState(), maxBulletsSeen: maxBulletsSeen, bossState: bossState };
  }

  function list() {
    var B = patternsData();
    var P2 = part2Data();
    var out = [];
    if (B && B.bossOrder) out = B.bossOrder.slice();
    else if (B && B.bosses) out = Object.keys(B.bosses);
    if (P2 && P2.bossOrder) {
      for (var i = 0; i < P2.bossOrder.length; i++) if (out.indexOf(P2.bossOrder[i]) < 0) out.push(P2.bossOrder[i]);
    }
    return out;
  }

  window.TANGTANG_MODULES.BossAI = {
    version: VERSION,
    PATTERN_TYPES: PATTERN_TYPES,
    DEFAULTS: DEFAULTS,
    SUMMON_HOLD: SUMMON_HOLD,
    BULLET_KIND: BULLET_KIND,
    create: create,
    simulate: simulate,
    list: list,
    boss: function (name) {
      return findBossDef(name);
    },
    phaseFor: function (name, ratio) { return phaseForName(name, ratio); },
    audit: function () {
      var B = patternsData();
      return (B && B.audit) || null;
    },
    angleRad: function (deg) { return angleRadFor(num(deg, 0), 'data'); },
    kindOfProjectile: kindOfProjectile
  };
})();
