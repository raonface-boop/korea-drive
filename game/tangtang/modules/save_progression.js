/* =========================================================
   《삼국질주기》 진행·세이브 모듈 — save_progression.js
   경로: game/tangtang/modules/save_progression.js
   사용: index.html 에서 game.js 보다 먼저
        <script src="modules/save_progression.js"></script>
        코드에서는 window.TANGTANG_MODULES.Progression 로 접근.

   무엇을 하나
   - data/equipment_data.js · data/generals_data.js · data/story_dialogues.js 를 읽어
     localStorage 기반 세이브(load / save / reset)와 진행 기능을 제공한다.
   - 스테이지 클리어 기록 · 다음 스테이지 자동 해금(1-1 → 1-2 → 1-3 → 2-1)
     · 장수 진행 보상 해금(D50)
   - 방어구 4부위 장착/해제 · 금화 강화(+0~+10) · 같은 부위·같은 등급 3개 합성
     (common → advanced → rare → unique) · 분해 · 총 보너스 스탯(atk/hp/spd/crit) 합산
   - 비취/황금 상자 1회/10회 뽑기(천장 카운터 포함)
   - 일일/누적 업적 진행도 기록 · 비취 보상 수령(D49)

   생성
     var P = TANGTANG_MODULES.Progression.create({
       key: 'tangtang.v2.progression',   // 생략 시 이 값
       storage: window.localStorage,      // 생략 시 localStorage, 없으면 메모리 저장소
       startingGold: 0, startingJade: 0,  // 새 세이브 시작 재화
       now: function () { return Date.now(); },  // 시각 주입(시험용)
       rng: Math.random,                  // 뽑기 난수 주입(시험용)
       autoSave: true
     });
     P.load(); P.save(); P.reset();

   설계 메모
   - 장수 해금은 업적 조건을 달성한 순간 '진행 보상'으로 열리고(완료 검사는 매 행동 뒤 자동),
     비취는 claimAchievement 로 받는다. (generals.achievements.reward.unlockGeneral 기준)
   - 일일 업적은 날짜(YYYY-MM-DD, 로컬 시각)가 바뀌면 진행도·수령 표시가 함께 초기화된다.
     초기화 시각은 문서에 없어 자정 기준이다.
   - 방어구 등급 id 는 데이터 기준 'advanced' 이며, 요청서 표기의 'uncommon' 도 같은 등급으로 받는다.
   - 이 모듈은 game.js 의 SAVE('tangtang.v2.save')와 별도 키를 쓴다(서로 덮어쓰지 않는다).
   ========================================================= */
window.TANGTANG_MODULES = window.TANGTANG_MODULES || {};
window.TANGTANG_DATA = window.TANGTANG_DATA || {};
(function () {
  'use strict';

  var VERSION = 1;
  var DEFAULT_KEY = 'tangtang.v2.progression';
  var GRADES = ['common', 'advanced', 'rare', 'unique'];
  var GRADE_ALIAS = { common: 'common', advanced: 'advanced', uncommon: 'advanced', rare: 'rare', unique: 'unique' };
  var CHEST_ALIAS = {
    jade: 'jade', '비취': 'jade', '비취 상자': 'jade', jade_chest: 'jade', jadeChest: 'jade',
    gold: 'gold', '황금': 'gold', '황금 상자': 'gold', gold_chest: 'gold', goldChest: 'gold'
  };

  function data() { return window.TANGTANG_DATA || {}; }
  function eqData() { return data().equipment || null; }
  function gnData() { return data().generals || null; }
  function stData() { return data().story || null; }
  /* [v75] 2부 여포전·3부 관도대전 구간(2-2·3-1·3-2)은 part2_guandu_data.js 에서 읽는다 */
  function p2Data() { return data().part2Guandu || null; }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function dateStr(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function uniqStrings(v) {
    var out = [], seen = {};
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) {
        if (typeof v[i] === 'string' && !seen[v[i]]) { seen[v[i]] = 1; out.push(v[i]); }
      }
    }
    return out;
  }
  function copyNumMap(o) {
    var out = {};
    if (isObj(o)) for (var k in o) if (own(o, k) && typeof o[k] === 'number' && isFinite(o[k])) out[k] = o[k];
    return out;
  }
  function copyBoolMap(o) {
    var out = {};
    if (isObj(o)) for (var k in o) if (own(o, k) && o[k]) out[k] = true;
    return out;
  }
  function normalizeGrade(g) {
    if (typeof g !== 'string') return null;
    var k = g.toLowerCase();
    return GRADE_ALIAS[k] || null;
  }
  function normalizeChestKind(kind) {
    if (typeof kind !== 'string') return null;
    return CHEST_ALIAS[kind] || CHEST_ALIAS[kind.toLowerCase()] || null;
  }
  function memoryStorage() {
    var map = {};
    return {
      getItem: function (k) { return own(map, k) ? map[k] : null; },
      setItem: function (k, v) { map[k] = String(v); },
      removeItem: function (k) { delete map[k]; },
      _data: map
    };
  }
  function resolveStorage(opts) {
    if (opts && opts.storage && typeof opts.storage.getItem === 'function' && typeof opts.storage.setItem === 'function') return opts.storage;
    try {
      if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') return window.localStorage;
    } catch (e) { /* 저장소 접근 불가 — 메모리 저장소로 대신한다 */ }
    return memoryStorage();
  }

  /* ---------------------------------------------------------
     기본 세이브 만들기·정규화
     --------------------------------------------------------- */
  function createDefaultState(inst) {
    var iso = inst._iso();
    var firstStage = inst.stageOrder()[0] || '1-1';
    return {
      version: VERSION,
      createdAt: iso,
      updatedAt: iso,
      gold: Math.max(0, Math.round(num(inst.startingGold, 0))),
      jade: Math.max(0, Math.round(num(inst.startingJade, 0))),
      stages: { clears: {}, firstClears: {}, best: {}, unlocked: uniqStrings([firstStage]) },
      generals: { unlocked: inst._defaultGenerals() },
      inventory: [],
      equipped: { helm: null, armor: null, boots: null, gloves: null },
      nextUid: 1,
      pity: {
        jade: { sinceRarePlus: 0, sinceUnique: 0 },
        gold: { sinceRarePlus: 0, sinceUnique: 0 }
      },
      goldFreeUsed: false,
      counters: {
        killsTotal: 0, bossKillsTotal: 0, stageClearTotal: 0, noHitStageClear: 0,
        uniqueAttackUpgradeTotal: 0, uniqueAttackMaxLevel: 0, armorMaxEnhance: 0,
        jadeChestOpened: 0, goldChestOpened: 0,
        bossesKilled: {}, bossesKilledPart1: {},
        codexEntries: [], subGeneralsUnlocked: []
      },
      daily: { date: '', stageClear: 0, kills: 0, bossKills: 0, claimed: {} },
      achievements: { claimed: {} }
    };
  }

  function normalizeSave(raw, inst) {
    var d = createDefaultState(inst);
    if (!isObj(raw)) return d;
    var eq = eqData();
    var maxLevel = (eq && eq.enhance && typeof eq.enhance.maxLevel === 'number') ? eq.enhance.maxLevel : 10;

    if (typeof raw.createdAt === 'string') d.createdAt = raw.createdAt;
    if (typeof raw.updatedAt === 'string') d.updatedAt = raw.updatedAt;
    d.gold = Math.max(0, Math.round(num(raw.gold, d.gold)));
    d.jade = Math.max(0, Math.round(num(raw.jade, d.jade)));

    if (isObj(raw.stages)) {
      var stOrder = inst.stageOrder();
      d.stages.clears = copyNumMap(raw.stages.clears);
      d.stages.firstClears = copyBoolMap(raw.stages.firstClears);
      if (isObj(raw.stages.best)) {
        for (var sid in raw.stages.best) {
          if (own(raw.stages.best, sid) && isObj(raw.stages.best[sid])) {
            var b = raw.stages.best[sid], nb = {};
            for (var bk in b) if (own(b, bk)) nb[bk] = b[bk];
            d.stages.best[sid] = nb;
          }
        }
      }
      var unlocked = uniqStrings(raw.stages.unlocked).filter(function (id) { return stOrder.indexOf(id) >= 0; });
      if (!unlocked.length) unlocked = [stOrder[0] || '1-1'];
      if (unlocked.indexOf(stOrder[0]) < 0) unlocked.unshift(stOrder[0]);
      d.stages.unlocked = unlocked;
    }
    if (isObj(raw.generals)) {
      var names = inst.generalNames();
      var gu = uniqStrings(raw.generals.unlocked);
      if (names.length) gu = gu.filter(function (n) { return names.indexOf(n) >= 0; });
      d.generals.unlocked = uniqStrings(inst._defaultGenerals().concat(gu));
    }
    var seenUid = {};
    if (Array.isArray(raw.inventory)) {
      for (var i = 0; i < raw.inventory.length; i++) {
        var e = raw.inventory[i];
        if (!isObj(e) || typeof e.uid !== 'string' || seenUid[e.uid]) continue;
        var def = eq && eq.item ? eq.item(e.itemId) : null;
        if (eq && !def) continue;
        seenUid[e.uid] = 1;
        d.inventory.push({
          uid: e.uid,
          itemId: e.itemId,
          slot: def ? def.slot : (e.slot || 'helm'),
          grade: def ? def.grade : (e.grade || 'common'),
          level: clamp(Math.round(num(e.level, 0)), 0, maxLevel),
          locked: !!e.locked,
          obtainedAt: typeof e.obtainedAt === 'string' ? e.obtainedAt : d.createdAt
        });
      }
    }
    if (isObj(raw.equipped)) {
      for (var si = 0; si < 4; si++) {
        var slot = ['helm', 'armor', 'boots', 'gloves'][si];
        var uid = raw.equipped[slot];
        if (typeof uid !== 'string') continue;
        for (var j = 0; j < d.inventory.length; j++) {
          if (d.inventory[j].uid === uid && d.inventory[j].slot === slot) { d.equipped[slot] = uid; break; }
        }
      }
    }
    var maxUidNum = 0;
    for (var u = 0; u < d.inventory.length; u++) {
      var m = /^u(\d+)$/.exec(d.inventory[u].uid);
      if (m) maxUidNum = Math.max(maxUidNum, parseInt(m[1], 10));
    }
    d.nextUid = Math.max(Math.round(num(raw.nextUid, 1)), maxUidNum + 1, 1);

    if (isObj(raw.pity)) {
      ['jade', 'gold'].forEach(function (k) {
        var p = raw.pity[k];
        if (isObj(p)) {
          d.pity[k] = {
            sinceRarePlus: Math.max(0, Math.round(num(p.sinceRarePlus, 0))),
            sinceUnique: Math.max(0, Math.round(num(p.sinceUnique, 0)))
          };
        }
      });
    }
    d.goldFreeUsed = !!raw.goldFreeUsed;

    if (isObj(raw.counters)) {
      var c = raw.counters, dc = d.counters;
      ['killsTotal', 'bossKillsTotal', 'stageClearTotal', 'noHitStageClear',
        'uniqueAttackUpgradeTotal', 'uniqueAttackMaxLevel', 'armorMaxEnhance',
        'jadeChestOpened', 'goldChestOpened'].forEach(function (k) {
        dc[k] = Math.max(0, Math.round(num(c[k], 0)));
      });
      dc.bossesKilled = copyNumMap(c.bossesKilled);
      dc.bossesKilledPart1 = copyNumMap(c.bossesKilledPart1);
      dc.codexEntries = uniqStrings(c.codexEntries);
      dc.subGeneralsUnlocked = uniqStrings(c.subGeneralsUnlocked);
    }
    if (isObj(raw.daily)) {
      d.daily.date = typeof raw.daily.date === 'string' ? raw.daily.date : '';
      d.daily.stageClear = Math.max(0, Math.round(num(raw.daily.stageClear, 0)));
      d.daily.kills = Math.max(0, Math.round(num(raw.daily.kills, 0)));
      d.daily.bossKills = Math.max(0, Math.round(num(raw.daily.bossKills, 0)));
      d.daily.claimed = copyBoolMap(raw.daily.claimed);
    }
    if (isObj(raw.achievements)) {
      d.achievements.claimed = copyBoolMap(raw.achievements.claimed);
    }
    return d;
  }

  /* ---------------------------------------------------------
     생성자
     --------------------------------------------------------- */
  function Progression(opts) {
    opts = opts || {};
    this.opts = opts;
    this.key = typeof opts.key === 'string' && opts.key ? opts.key : DEFAULT_KEY;
    this.storage = resolveStorage(opts);
    this.autoSave = opts.autoSave !== false;
    this.now = typeof opts.now === 'function' ? opts.now : function () { return Date.now(); };
    this.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    this.startingGold = Math.max(0, Math.round(num(opts.startingGold, 0)));
    this.startingJade = Math.max(0, Math.round(num(opts.startingJade, 0)));
    this.state = null;
    this.loaded = false;
    this.corruptOnLoad = false;
    this.lastError = null;
    this._achAll = null;
    this._part1BossCache = null;
    this.load();
  }

  /* ---------------------------------------------------------
     시각·기본값 도우미
     --------------------------------------------------------- */
  Progression.prototype._now = function () { return num(this.now(), Date.now()); };
  Progression.prototype._iso = function () { return new Date(this._now()).toISOString(); };
  Progression.prototype._today = function () { return dateStr(this._now()); };
  /* [v79] 기본 6장수(관우·장비·손책·태사자·장료·서황)는 처음부터 항상 해금.
     normalizeSave 가 기존 세이브에도 _defaultGenerals() 를 합치므로 구세이브도 최소 6명이 열린다. */
  var BASE_GENERALS = ['관우', '장비', '손책', '태사자', '장료', '서황'];
  Progression.prototype._defaultGenerals = function () {
    var gn = gnData();
    var out = BASE_GENERALS.slice();
    if (gn && Array.isArray(gn.list)) {
      for (var i = 0; i < gn.list.length; i++) {
        var g = gn.list[i];
        if (g && g.unlock && g.unlock.type === '기본') out.push(g.name);
      }
    }
    return uniqStrings(out);
  };
  Progression.prototype.generalNames = function () {
    var gn = gnData();
    if (!gn || !Array.isArray(gn.list)) return [];
    return gn.list.map(function (g) { return g.name; });
  };
  Progression.prototype.stageOrder = function () {
    var st = stData();
    var p2 = p2Data();
    var ids = [];
    if (st && isObj(st.stages)) {
      var sids = Object.keys(st.stages);
      sids.sort(function (a, b) {
        var oa = (st.stages[a] && typeof st.stages[a].order === 'number') ? st.stages[a].order : 99;
        var ob = (st.stages[b] && typeof st.stages[b].order === 'number') ? st.stages[b].order : 99;
        return oa - ob;
      });
      ids = sids;
    }
    if (p2 && isObj(p2.stages)) {
      var pids = Object.keys(p2.stages);
      for (var i = 0; i < pids.length; i++) if (ids.indexOf(pids[i]) < 0) ids.push(pids[i]);
      ids.sort(function (a, b) {
        var da = (st && st.stages && st.stages[a]) || (p2.stages && p2.stages[a]);
        var db = (st && st.stages && st.stages[b]) || (p2.stages && p2.stages[b]);
        var oa = (da && typeof da.order === 'number') ? da.order : 99;
        var ob = (db && typeof db.order === 'number') ? db.order : 99;
        return oa - ob;
      });
    }
    if (ids.length) return ids;
    return ['1-1', '1-2', '1-3', '2-1'];
  };
  /* [v75] 1부·동탁전(story) → 2부·3부(part2Guandu) 순으로 구간 정의를 찾는다 */
  Progression.prototype._stageDef = function (stageId) {
    var st = stData();
    if (st && typeof st.stage === 'function') { var s = st.stage(stageId); if (s) return s; }
    var p2 = p2Data();
    if (p2 && typeof p2.stage === 'function') { var q = p2.stage(stageId); if (q) return q; }
    return null;
  };
  Progression.prototype._part1Stages = function () {
    var st = stData();
    var order = this.stageOrder();
    var out = [];
    if (st && isObj(st.stages)) {
      for (var i = 0; i < order.length; i++) {
        var s = st.stages[order[i]];
        if (s && typeof s.part === 'string' && s.part.indexOf('1부') === 0) out.push(order[i]);
      }
    }
    return out;
  };
  Progression.prototype._part1Bosses = function () {
    if (this._part1BossCache) return this._part1BossCache;
    var st = stData();
    var out = [];
    if (st && typeof st.bossesOfStage === 'function') {
      var stages = this._part1Stages();
      for (var i = 0; i < stages.length; i++) {
        var list = st.bossesOfStage(stages[i]) || [];
        for (var j = 0; j < list.length; j++) {
          var b = list[j] && list[j].boss;
          if (b && b.name && out.indexOf(b.name) < 0) out.push(b.name);
        }
      }
    }
    this._part1BossCache = out;
    return out;
  };

  /* ---------------------------------------------------------
     세이브 — load / save / reset
     --------------------------------------------------------- */
  Progression.prototype.load = function () {
    var raw = null, corrupt = false;
    try { raw = this.storage.getItem(this.key); } catch (e) { raw = null; }
    var parsed = null;
    if (raw != null && raw !== '') {
      try { parsed = JSON.parse(raw); } catch (e) { parsed = null; corrupt = true; }
    }
    this.corruptOnLoad = corrupt;
    this.state = normalizeSave(parsed, this);
    this.loaded = true;
    this._ensureDaily();
    this._syncGeneralUnlocks();
    return this.state;
  };

  Progression.prototype.save = function () {
    if (!this.state) return false;
    this.state.updatedAt = this._iso();
    try {
      this.storage.setItem(this.key, JSON.stringify(this.state));
      this.lastError = null;
      return true;
    } catch (e) {
      this.lastError = String((e && e.message) || e);
      return false;
    }
  };

  Progression.prototype._persist = function () {
    if (this.autoSave && this.loaded) return this.save();
    return false;
  };

  Progression.prototype.reset = function (opts) {
    opts = opts || {};
    this.state = createDefaultState(this);
    this._ensureDaily();
    if (opts.clearStorage) {
      try { this.storage.removeItem(this.key); } catch (e) { /* 무시 */ }
    }
    this.save();
    return this.state;
  };

  Progression.prototype.exportSave = function () { return JSON.stringify(this.state); };

  Progression.prototype.importSave = function (input) {
    var obj = input;
    if (typeof input === 'string') {
      try { obj = JSON.parse(input); } catch (e) { return { ok: false, error: '저장 데이터를 읽지 못했다' }; }
    }
    if (!isObj(obj)) return { ok: false, error: '저장 데이터를 읽지 못했다' };
    this.state = normalizeSave(obj, this);
    this._ensureDaily();
    this._syncGeneralUnlocks();
    this._persist();
    return { ok: true, state: this.state };
  };

  Progression.prototype._ensureDaily = function () {
    var today = this._today();
    if (!isObj(this.state.daily) || this.state.daily.date !== today) {
      this.state.daily = { date: today, stageClear: 0, kills: 0, bossKills: 0, claimed: {} };
      return true;
    }
    return false;
  };

  /* ---------------------------------------------------------
     재화
     --------------------------------------------------------- */
  Progression.prototype.getGold = function () { return this.state.gold; };
  Progression.prototype.getJade = function () { return this.state.jade; };
  Progression.prototype.getCurrency = function () { return { gold: this.state.gold, jade: this.state.jade }; };
  Progression.prototype.addGold = function (n) {
    n = Math.max(0, Math.round(num(n, 0)));
    this.state.gold += n; this._persist();
    return { ok: true, gold: this.state.gold };
  };
  Progression.prototype.addJade = function (n) {
    n = Math.max(0, Math.round(num(n, 0)));
    this.state.jade += n; this._persist();
    return { ok: true, jade: this.state.jade };
  };
  Progression.prototype.setGold = function (n) {
    this.state.gold = Math.max(0, Math.round(num(n, 0))); this._persist();
    return { ok: true, gold: this.state.gold };
  };
  Progression.prototype.setJade = function (n) {
    this.state.jade = Math.max(0, Math.round(num(n, 0))); this._persist();
    return { ok: true, jade: this.state.jade };
  };
  Progression.prototype.spendGold = function (n) {
    n = Math.max(0, Math.round(num(n, 0)));
    if (this.state.gold < n) return { ok: false, error: '금화가 부족하다', need: n, gold: this.state.gold };
    this.state.gold -= n; this._persist();
    return { ok: true, gold: this.state.gold };
  };
  Progression.prototype.spendJade = function (n) {
    n = Math.max(0, Math.round(num(n, 0)));
    if (this.state.jade < n) return { ok: false, error: '비취가 부족하다', need: n, jade: this.state.jade };
    this.state.jade -= n; this._persist();
    return { ok: true, jade: this.state.jade };
  };

  /* ---------------------------------------------------------
     업적 — 진행도 계산·완료·수령
     --------------------------------------------------------- */
  Progression.prototype._allAchievements = function () {
    if (this._achAll) return this._achAll;
    var gn = gnData();
    var a = gn && gn.achievements;
    var out = [];
    if (a) {
      (a.daily || []).forEach(function (x) {
        var c = {};
        for (var k in x) if (own(x, k)) c[k] = x[k];
        c.__daily = true;
        out.push(c);
      });
      (a.cumulative || []).forEach(function (x) {
        var c = {};
        for (var k in x) if (own(x, k)) c[k] = x[k];
        c.__daily = false;
        out.push(c);
      });
    }
    this._achAll = out;
    return out;
  };

  Progression.prototype._achById = function (id) {
    var all = this._allAchievements();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  };

  Progression.prototype._achProgress = function (ach) {
    var c = ach.condition || {};
    var k = this.state.counters;
    var d = this.state.daily;
    switch (c.type) {
      case 'dailyStageClear': return d.stageClear;
      case 'dailyKills': return d.kills;
      case 'dailyBossKill': return d.bossKills;
      case 'stageClearTotal': return k.stageClearTotal;
      case 'stageFirstClear': return this.state.stages.firstClears[c.stage] ? 1 : 0;
      case 'bossUniqueKills':
        if (c.part === '1부') return Object.keys(k.bossesKilledPart1).length;
        return Object.keys(k.bossesKilled).length;
      case 'killsTotal': return k.killsTotal;
      case 'bossKillsTotal': return k.bossKillsTotal;
      case 'noHitStageClear': return k.noHitStageClear;
      case 'uniqueAttackUpgradeTotal': return k.uniqueAttackUpgradeTotal;
      case 'uniqueAttackMaxLevel': return k.uniqueAttackMaxLevel;
      case 'armorMaxEnhance': return k.armorMaxEnhance;
      case 'generalsUnlocked': return this.state.generals.unlocked.length;
      case 'codexEntries': return k.codexEntries.length;
      case 'codexPart':
        if (c.part === '1부') {
          var p1 = this._part1Bosses();
          var n = 0;
          for (var i = 0; i < k.codexEntries.length; i++) if (p1.indexOf(k.codexEntries[i]) >= 0) n++;
          return n;
        }
        return k.codexEntries.length;
      case 'jadeChestOpened': return k.jadeChestOpened;
      case 'subGeneralsUnlocked': return k.subGeneralsUnlocked.length;
      default: return 0;
    }
  };

  Progression.prototype._completedIds = function () {
    var out = {};
    var all = this._allAchievements();
    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      var target = Math.max(1, num(a.target, 1));
      if (this._achProgress(a) >= target) out[a.id] = true;
    }
    return out;
  };

  /* 업적 조건 달성 → 장수 진행 보상 해금(D50). 연쇄(장수 수 조건 등)가 끝날 때까지 돈다. */
  Progression.prototype._syncGeneralUnlocks = function () {
    var newly = [];
    var gn = gnData();
    if (!gn) return newly;
    var unlocked = this.state.generals.unlocked;
    var guard = 0;
    var changed = true;
    while (changed && guard < 8) {
      changed = false;
      guard++;
      var completed = this._completedIds();
      var all = this._allAchievements();
      for (var i = 0; i < all.length; i++) {
        var a = all[i];
        var rw = a.reward || {};
        if (completed[a.id] && rw.unlockGeneral && unlocked.indexOf(rw.unlockGeneral) < 0) {
          unlocked.push(rw.unlockGeneral);
          newly.push(rw.unlockGeneral);
          changed = true;
        }
      }
      var map = (gn.achievements && gn.achievements.generalUnlockMap) || [];
      for (var j = 0; j < map.length; j++) {
        var m = map[j];
        if (m && m.achievementId && completed[m.achievementId] && m.general && unlocked.indexOf(m.general) < 0) {
          unlocked.push(m.general);
          newly.push(m.general);
          changed = true;
        }
      }
    }
    return uniqStrings(newly);
  };

  Progression.prototype._commit = function (beforeIds) {
    var gen = this._syncGeneralUnlocks();
    var after = this._completedIds();
    var all = this._allAchievements();
    var newly = [];
    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      if (after[a.id] && !(beforeIds && beforeIds[a.id])) {
        newly.push({ id: a.id, name: a.name, isDaily: a.__daily === true, jade: num(a.reward && a.reward.jade, 0) });
      }
    }
    return { newlyCompleted: newly, newlyUnlockedGenerals: gen };
  };

  Progression.prototype.getAchievements = function (kind) {
    this._ensureDaily();
    this._syncGeneralUnlocks();
    var all = this._allAchievements();
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      if (kind === 'daily' && !a.__daily) continue;
      if (kind === 'cumulative' && a.__daily) continue;
      var cur = Math.max(0, this._achProgress(a));
      var target = Math.max(1, num(a.target, 1));
      var completed = cur >= target;
      var map = a.__daily ? this.state.daily.claimed : this.state.achievements.claimed;
      var claimed = !!map[a.id];
      out.push({
        id: a.id, name: a.name, desc: a.desc || '', unit: a.unit || '', target: target,
        reward: a.reward || {}, condition: a.condition || null,
        isDaily: a.__daily === true,
        category: a.category || (a.__daily ? 'daily' : 'etc'),
        categoryName: a.categoryName || (a.__daily ? '일일' : '누적'),
        current: cur, progress: Math.min(target, cur),
        completed: completed, claimed: claimed, claimable: completed && !claimed
      });
    }
    return out;
  };

  Progression.prototype.getAchievement = function (id) {
    var list = this.getAchievements();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  Progression.prototype.claimAchievement = function (id) {
    this._ensureDaily();
    var before = this._completedIds();
    var gen = this._syncGeneralUnlocks();
    var a = this._achById(id);
    if (!a) return { ok: false, error: '없는 업적이다' };
    var cur = this._achProgress(a);
    var target = Math.max(1, num(a.target, 1));
    if (cur < target) return { ok: false, error: '아직 조건을 이루지 못했다', current: cur, target: target };
    var map = a.__daily ? this.state.daily.claimed : this.state.achievements.claimed;
    if (map[id]) return { ok: false, error: '이미 받은 보상이다' };
    map[id] = true;
    var jade = Math.max(0, Math.round(num(a.reward && a.reward.jade, 0)));
    this.state.jade += jade;
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, id: id, name: a.name, jade: jade, jadeTotal: this.state.jade,
      reward: a.reward || {}, general: (a.reward && a.reward.unlockGeneral) || null,
      newlyCompleted: commit.newlyCompleted,
      newlyUnlockedGenerals: uniqStrings(gen.concat(commit.newlyUnlockedGenerals || []))
    };
  };

  Progression.prototype.claimAllAchievements = function () {
    var list = this.getAchievements();
    var claimed = [], totalJade = 0;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].claimable) continue;
      var r = this.claimAchievement(list[i].id);
      if (r.ok) { claimed.push({ id: r.id, name: r.name, jade: r.jade }); totalJade += r.jade; }
    }
    return { ok: true, count: claimed.length, jade: totalJade, claimed: claimed, jadeTotal: this.state.jade };
  };

  /* ---------------------------------------------------------
     진행 기록 — 적 처치 · 우두머리 · 도감 · 보조 장수 · 고유 공격 강화
     --------------------------------------------------------- */
  Progression.prototype._addCodex = function (name) {
    if (!name) return false;
    if (this.state.counters.codexEntries.indexOf(name) >= 0) return false;
    this.state.counters.codexEntries.push(name);
    return true;
  };

  Progression.prototype._recordBossKillInternal = function (name) {
    var k = this.state.counters;
    k.bossKillsTotal += 1;
    this.state.daily.bossKills += 1;
    k.bossesKilled[name] = (k.bossesKilled[name] || 0) + 1;
    if (this._part1Bosses().indexOf(name) >= 0) k.bossesKilledPart1[name] = (k.bossesKilledPart1[name] || 0) + 1;
    this._addCodex(name);
  };

  Progression.prototype.recordKill = function (n) {
    this._ensureDaily();
    n = Math.max(0, Math.round(num(n, 1)));
    var before = this._completedIds();
    this.state.counters.killsTotal += n;
    this.state.daily.kills += n;
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, added: n, killsTotal: this.state.counters.killsTotal,
      dailyKills: this.state.daily.kills,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordBossKill = function (name) {
    this._ensureDaily();
    if (typeof name !== 'string' || !name) return { ok: false, error: '우두머리 이름이 없다' };
    var before = this._completedIds();
    this._recordBossKillInternal(name);
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, boss: name, bossKillsTotal: this.state.counters.bossKillsTotal,
      dailyBossKills: this.state.daily.bossKills,
      part1Unique: Object.keys(this.state.counters.bossesKilledPart1).length,
      codexCount: this.state.counters.codexEntries.length,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordCodexEntry = function (name) {
    if (typeof name !== 'string' || !name) return { ok: false, error: '도감 항목 이름이 없다' };
    var before = this._completedIds();
    var added = this._addCodex(name);
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, added: added, codexCount: this.state.counters.codexEntries.length,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordSubGeneral = function (name) {
    if (typeof name !== 'string' || !name) name = '보조 장수 ' + (this.state.counters.subGeneralsUnlocked.length + 1);
    var before = this._completedIds();
    var added = false;
    if (this.state.counters.subGeneralsUnlocked.indexOf(name) < 0) {
      this.state.counters.subGeneralsUnlocked.push(name);
      added = true;
    }
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, added: added, subGeneralsUnlocked: this.state.counters.subGeneralsUnlocked.length,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordUniqueAttackUpgrade = function (level) {
    var before = this._completedIds();
    var k = this.state.counters;
    k.uniqueAttackUpgradeTotal += 1;
    var lv = (typeof level === 'number' && isFinite(level)) ? Math.floor(level) : k.uniqueAttackMaxLevel + 1;
    if (lv > k.uniqueAttackMaxLevel) k.uniqueAttackMaxLevel = Math.max(0, lv);
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, uniqueAttackUpgradeTotal: k.uniqueAttackUpgradeTotal,
      uniqueAttackMaxLevel: k.uniqueAttackMaxLevel,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordArmorEnhance = function (level) {
    var before = this._completedIds();
    var k = this.state.counters;
    var lv = Math.max(0, Math.round(num(level, k.armorMaxEnhance)));
    if (lv > k.armorMaxEnhance) k.armorMaxEnhance = Math.min(10, lv);
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, armorMaxEnhance: k.armorMaxEnhance,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.recordChestOpened = function (kind, n) {
    var k = normalizeChestKind(kind);
    n = Math.max(0, Math.round(num(n, 1)));
    var before = this._completedIds();
    if (k === 'jade') this.state.counters.jadeChestOpened += n;
    else if (k === 'gold') this.state.counters.goldChestOpened += n;
    else return { ok: false, error: '알 수 없는 상자다' };
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, kind: k, added: n,
      jadeChestOpened: this.state.counters.jadeChestOpened,
      goldChestOpened: this.state.counters.goldChestOpened,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.getCounters = function () { return this.state.counters; };

  /* ---------------------------------------------------------
     스테이지 클리어 · 해금
     --------------------------------------------------------- */
  Progression.prototype.isStageUnlocked = function (stageId) {
    var def = this._stageDef(stageId);
    var id = def ? def.id : stageId;
    return this.state.stages.unlocked.indexOf(id) >= 0;
  };

  Progression.prototype.getUnlockedStages = function () { return this.state.stages.unlocked.slice(); };

  Progression.prototype.getStageInfo = function (stageId) {
    var def = this._stageDef(stageId);
    var id = def ? def.id : stageId;
    var rec = this.state.stages.best[id] || null;
    return {
      id: id,
      order: def && typeof def.order === 'number' ? def.order : null,
      title: def ? def.title : null,
      subtitle: def ? def.subtitle : null,
      part: def ? def.part : null,
      place: def ? def.place : null,
      year: def ? def.year : null,
      unlocked: this.state.stages.unlocked.indexOf(id) >= 0,
      cleared: !!this.state.stages.firstClears[id],
      firstClear: !!this.state.stages.firstClears[id],
      clears: this.state.stages.clears[id] || 0,
      best: rec
    };
  };

  Progression.prototype.getStageRecords = function () {
    var order = this.stageOrder();
    var out = [];
    for (var i = 0; i < order.length; i++) out.push(this.getStageInfo(order[i]));
    return out;
  };

  Progression.prototype.recordStageClear = function (stageId, info) {
    this._ensureDaily();
    info = info || {};
    var st = stData();
    var p2 = p2Data();
    var def = this._stageDef(stageId);
    if (!def && (st || p2)) return { ok: false, error: '없는 구간이다', stageId: stageId };
    var id = def ? def.id : stageId;
    var order = this.stageOrder();
    if (order.indexOf(id) < 0) return { ok: false, error: '없는 구간이다', stageId: id };
    if (!this.isStageUnlocked(id)) return { ok: false, error: '아직 열리지 않은 구간이다', stageId: id };

    var before = this._completedIds();
    var s = this.state.stages;
    var firstClear = !s.firstClears[id];
    s.clears[id] = (s.clears[id] || 0) + 1;
    if (firstClear) s.firstClears[id] = true;
    this.state.counters.stageClearTotal += 1;
    this.state.daily.stageClear += 1;
    if (info.noHit) this.state.counters.noHitStageClear += 1;

    var rec = s.best[id] || { timeSec: null, kills: 0, noHit: false, clears: 0 };
    if (typeof info.timeSec === 'number' && isFinite(info.timeSec) && info.timeSec >= 0) {
      if (rec.timeSec == null || info.timeSec < rec.timeSec) rec.timeSec = round1(info.timeSec);
    }
    if (typeof info.kills === 'number' && isFinite(info.kills) && info.kills > (rec.kills || 0)) rec.kills = Math.round(info.kills);
    if (info.noHit) rec.noHit = true;
    if (typeof info.hero === 'string' && info.hero) rec.lastHero = info.hero;
    rec.clears = s.clears[id];
    rec.lastClearAt = this._iso();
    s.best[id] = rec;

    var kills = [];
    if (Array.isArray(info.bossKills)) {
      for (var i = 0; i < info.bossKills.length; i++) {
        var nm = info.bossKills[i];
        if (typeof nm === 'string' && nm && kills.indexOf(nm) < 0) kills.push(nm);
      }
    } else if (def && def.bossWaves && def.bossWaves) {
      var fin = def.bossWaves['15'] || def.bossWaves[15];
      if (fin) kills.push(fin);
    }
    for (var k = 0; k < kills.length; k++) this._recordBossKillInternal(kills[k]);

    var idx = order.indexOf(id);
    var next = idx >= 0 && idx + 1 < order.length ? order[idx + 1] : null;
    var unlockNow = null;
    if (next && s.unlocked.indexOf(next) < 0) { s.unlocked.push(next); unlockNow = next; }

    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, stageId: id, firstClear: firstClear, clears: s.clears[id],
      nextStage: next, newStageUnlocked: unlockNow,
      bossKills: kills, best: s.best[id],
      unlockedStages: s.unlocked.slice(),
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.getUnlockedGenerals = function () { return this.state.generals.unlocked.slice(); };
  Progression.prototype.isGeneralUnlocked = function (name) { return this.state.generals.unlocked.indexOf(name) >= 0; };

  /* ---------------------------------------------------------
     방어구 — 목록 · 장착 · 강화 · 합성 · 분해 · 스탯
     --------------------------------------------------------- */
  Progression.prototype._findItem = function (uid) {
    var inv = this.state.inventory;
    for (var i = 0; i < inv.length; i++) if (inv[i].uid === uid) return { idx: i, e: inv[i] };
    return null;
  };

  Progression.prototype._nextUid = function () {
    var id = 'u' + this.state.nextUid;
    this.state.nextUid += 1;
    return id;
  };

  Progression.prototype._viewItem = function (e) {
    var eq = eqData();
    var def = eq && eq.item ? eq.item(e.itemId) : null;
    if (!def) return null;
    var stats = eq.statsAt ? eq.statsAt(e.itemId, e.level) : null;
    return {
      uid: e.uid, itemId: e.itemId, slot: e.slot, grade: e.grade,
      gradeName: eq.grades && eq.grades[e.grade] ? eq.grades[e.grade].name : e.grade,
      slotName: eq.slots && eq.slots[e.slot] ? eq.slots[e.slot].name : e.slot,
      level: e.level, locked: !!e.locked,
      equipped: this.state.equipped[e.slot] === e.uid,
      name: def.name, hanja: def.hanja, desc: def.desc, icon: def.icon,
      stats: stats, baseStats: def.stats
    };
  };

  Progression.prototype.addItem = function (itemId, opts) {
    var eq = eqData();
    if (!eq) return { ok: false, error: '장비 데이터를 읽지 못했다' };
    var def = eq.item(itemId);
    if (!def) return { ok: false, error: '없는 장비다' };
    opts = opts || {};
    var maxLevel = eq.enhance && typeof eq.enhance.maxLevel === 'number' ? eq.enhance.maxLevel : 10;
    var entry = {
      uid: this._nextUid(), itemId: def.id, slot: def.slot, grade: def.grade,
      level: clamp(Math.round(num(opts.level, 0)), 0, maxLevel),
      locked: !!opts.locked, obtainedAt: this._iso()
    };
    this.state.inventory.push(entry);
    var out = { ok: true, item: this._viewItem(entry) };
    if (opts.equip) {
      var eqd = this.equip(entry.uid);
      out.equipped = !!eqd.ok;
      out.total = eqd.total;
    } else {
      this._persist();
    }
    return out;
  };

  Progression.prototype.getItem = function (uid) {
    var f = this._findItem(uid);
    return f ? this._viewItem(f.e) : null;
  };

  Progression.prototype.getInventory = function (filter) {
    var out = [];
    var inv = this.state.inventory;
    var slot = filter && filter.slot;
    var grade = filter && filter.grade ? normalizeGrade(filter.grade) : null;
    for (var i = 0; i < inv.length; i++) {
      if (slot && inv[i].slot !== slot) continue;
      if (grade && inv[i].grade !== grade) continue;
      out.push(this._viewItem(inv[i]));
    }
    return out;
  };

  Progression.prototype.getEquipped = function () {
    var out = {};
    for (var slot in this.state.equipped) {
      if (!own(this.state.equipped, slot)) continue;
      var uid = this.state.equipped[slot];
      out[slot] = uid ? this.getItem(uid) : null;
    }
    return out;
  };

  Progression.prototype.equip = function (uid) {
    var f = this._findItem(uid);
    if (!f) return { ok: false, error: '없는 장비다' };
    var e = f.e;
    var prev = this.state.equipped[e.slot] || null;
    if (prev === uid) return { ok: true, already: true, slot: e.slot, uid: uid, total: this.getTotalStats() };
    this.state.equipped[e.slot] = uid;
    this._persist();
    return { ok: true, already: false, slot: e.slot, uid: uid, previous: prev, total: this.getTotalStats() };
  };

  Progression.prototype.unequip = function (slotOrUid) {
    var slot = null;
    if (typeof slotOrUid === 'string' && own(this.state.equipped, slotOrUid)) slot = slotOrUid;
    else {
      var f = this._findItem(slotOrUid);
      if (f) slot = f.e.slot;
    }
    if (!slot) return { ok: false, error: '없는 부위나 장비다' };
    var uid = this.state.equipped[slot];
    if (!uid) return { ok: true, slot: slot, uid: null, changed: false, total: this.getTotalStats() };
    this.state.equipped[slot] = null;
    this._persist();
    return { ok: true, slot: slot, uid: uid, changed: true, total: this.getTotalStats() };
  };

  Progression.prototype.getItemStats = function (uid) {
    var f = this._findItem(uid);
    var eq = eqData();
    if (!f || !eq) return null;
    return eq.statsAt(f.e.itemId, f.e.level);
  };

  Progression.prototype.getEnhanceCost = function (uid) {
    var eq = eqData();
    var f = this._findItem(uid);
    if (!eq || !f) return null;
    if (f.e.level >= eq.enhance.maxLevel) return null;
    return eq.enhanceCostAt(f.e.level + 1);
  };

  Progression.prototype.enhance = function (uid) {
    var eq = eqData();
    if (!eq) return { ok: false, error: '장비 데이터를 읽지 못했다' };
    var f = this._findItem(uid);
    if (!f) return { ok: false, error: '없는 장비다' };
    var e = f.e;
    var maxLevel = eq.enhance.maxLevel;
    if (e.level >= maxLevel) return { ok: false, error: '이미 가장 높은 강화 단계다', level: e.level, maxLevel: maxLevel };
    var cost = eq.enhanceCostAt(e.level + 1);
    if (cost == null) return { ok: false, error: '강화 비용을 찾지 못했다' };
    if (this.state.gold < cost) return { ok: false, error: '금화가 부족하다', need: cost, gold: this.state.gold };
    var before = this._completedIds();
    this.state.gold -= cost;
    e.level += 1;
    if (e.level > this.state.counters.armorMaxEnhance) this.state.counters.armorMaxEnhance = e.level;
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, uid: uid, slot: e.slot, level: e.level, cost: cost, gold: this.state.gold,
      stats: eq.statsAt(e.itemId, e.level), total: this.getTotalStats(),
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.enhanceTo = function (uid, targetLevel) {
    var eq = eqData();
    if (!eq) return { ok: false, error: '장비 데이터를 읽지 못했다' };
    var target = clamp(Math.round(num(targetLevel, 0)), 0, eq.enhance.maxLevel);
    var spent = 0, steps = 0, last = null;
    for (;;) {
      var f = this._findItem(uid);
      if (!f) return { ok: false, error: '없는 장비다' };
      if (f.e.level >= target) break;
      var r = this.enhance(uid);
      if (!r.ok) return { ok: false, error: r.error, need: r.need, gold: r.gold, level: f.e.level, spent: spent, steps: steps, target: target };
      spent += r.cost; steps++; last = r;
    }
    var f2 = this._findItem(uid);
    return {
      ok: true, uid: uid, level: f2 ? f2.e.level : target, spent: spent, steps: steps,
      gold: this.state.gold,
      newlyCompleted: last ? last.newlyCompleted : [],
      newlyUnlockedGenerals: last ? last.newlyUnlockedGenerals : []
    };
  };

  Progression.prototype.findSynthesizeCandidates = function (slot, grade) {
    var g = normalizeGrade(grade);
    var out = [];
    if (!g) return { ok: false, slot: slot, grade: grade, uids: [], count: 0, error: '알 수 없는 등급이다' };
    var inv = this.state.inventory;
    for (var i = 0; i < inv.length; i++) {
      var e = inv[i];
      if (e.slot !== slot || e.grade !== g) continue;
      if (e.locked) continue;
      if (this.state.equipped[e.slot] === e.uid) continue;
      out.push(e);
    }
    out.sort(function (a, b) {
      if (a.level !== b.level) return a.level - b.level;
      return a.uid < b.uid ? -1 : (a.uid > b.uid ? 1 : 0);
    });
    var uids = out.slice(0, 3).map(function (e) { return e.uid; });
    return { ok: uids.length >= 3, slot: slot, grade: g, uids: uids, count: out.length };
  };

  Progression.prototype.synthesize = function (uidA, uidB, uidC) {
    var ids = Array.isArray(uidA) ? uidA.slice(0, 3) : [uidA, uidB, uidC];
    if (ids.length !== 3) return { ok: false, error: '합성에는 장비 세 개가 필요하다' };
    if (ids[0] === ids[1] || ids[0] === ids[2] || ids[1] === ids[2]) return { ok: false, error: '같은 장비를 두 번 쓸 수 없다' };
    var eq = eqData();
    if (!eq) return { ok: false, error: '장비 데이터를 읽지 못했다' };
    var entries = [];
    for (var i = 0; i < 3; i++) {
      var f = this._findItem(ids[i]);
      if (!f) return { ok: false, error: '없는 장비다' };
      if (this.state.equipped[f.e.slot] === f.e.uid) return { ok: false, error: '장착 중인 장비는 합성에 쓸 수 없다', uid: ids[i] };
      if (f.e.locked) return { ok: false, error: '잠근 장비는 합성에 쓸 수 없다', uid: ids[i] };
      entries.push(f);
    }
    var chk = eq.canSynthesize(entries[0].e.itemId, entries[1].e.itemId, entries[2].e.itemId);
    if (!chk || !chk.ok) {
      var rs = chk && chk.reason;
      if (rs === '없는 아이템') rs = '없는 장비다';
      return { ok: false, error: rs || '합성할 수 없는 장비다' };
    }
    var goldCost = Math.max(0, Math.round(num(chk.goldCost, 0)));
    if (this.state.gold < goldCost) return { ok: false, error: '금화가 부족하다', need: goldCost, gold: this.state.gold };
    var before = this._completedIds();
    var removeSet = {};
    removeSet[entries[0].e.uid] = true; removeSet[entries[1].e.uid] = true; removeSet[entries[2].e.uid] = true;
    this.state.inventory = this.state.inventory.filter(function (e) { return !removeSet[e.uid]; });
    this.state.gold -= goldCost;
    var resDef = chk.result;
    var entry = {
      uid: this._nextUid(), itemId: resDef.id, slot: resDef.slot, grade: resDef.grade,
      level: 0, locked: false, obtainedAt: this._iso()
    };
    this.state.inventory.push(entry);
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, result: this._viewItem(entry), consumed: ids.slice(),
      goldCost: goldCost, gold: this.state.gold, total: this.getTotalStats(),
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  Progression.prototype.synthesizeBySlot = function (slot, grade) {
    var c = this.findSynthesizeCandidates(slot, grade);
    if (!c.uids || c.uids.length < 3) return { ok: false, error: '합성할 장비가 세 개보다 적다', count: c.count || 0 };
    return this.synthesize(c.uids[0], c.uids[1], c.uids[2]);
  };

  Progression.prototype.dismantle = function (uid) {
    var eq = eqData();
    var f = this._findItem(uid);
    if (!f) return { ok: false, error: '없는 장비다' };
    if (this.state.equipped[f.e.slot] === f.e.uid) return { ok: false, error: '장착 중인 장비는 분해할 수 없다' };
    if (f.e.locked) return { ok: false, error: '잠근 장비는 분해할 수 없다' };
    var gold = Math.max(0, Math.round(num(eq && eq.dismantleGold ? eq.dismantleGold[f.e.grade] : 0, 0)));
    var grade = f.e.grade, itemId = f.e.itemId;
    this.state.inventory.splice(f.idx, 1);
    this.state.gold += gold;
    this._persist();
    return { ok: true, uid: uid, grade: grade, itemId: itemId, gold: gold, goldTotal: this.state.gold };
  };

  Progression.prototype.getTotalStats = function () {
    var eq = eqData();
    var sums = { attack: 0, hp: 0, speedPct: 0, critPct: 0 };
    var slots = {};
    var count = 0;
    if (eq) {
      for (var i = 0; i < eq.slotOrder.length; i++) {
        var slot = eq.slotOrder[i];
        var uid = this.state.equipped[slot] || null;
        slots[slot] = uid;
        if (!uid) continue;
        var f = this._findItem(uid);
        if (!f) continue;
        var st = eq.statsAt(f.e.itemId, f.e.level);
        if (!st) continue;
        count++;
        for (var key in st) {
          if (own(st, key) && typeof st[key] === 'number') sums[key] = (sums[key] || 0) + st[key];
        }
      }
    }
    var base = (eq && eq.playerBase) || { attack: 220, hp: 1200, moveSpeedPx: 250, critPct: 5, critMultiplier: 2 };
    var atk = Math.round(sums.attack), hp = Math.round(sums.hp);
    var spd = round1(sums.speedPct), crit = round1(sums.critPct);
    return {
      atk: atk, hp: hp, spd: spd, crit: crit,
      attack: atk, speedPct: spd, critPct: crit,
      bonus: { atk: atk, hp: hp, spd: spd, crit: crit },
      base: { atk: base.attack, hp: base.hp, spd: base.moveSpeedPx, crit: base.critPct, critMultiplier: base.critMultiplier },
      final: {
        attack: Math.round(base.attack + atk),
        hp: Math.round(base.hp + hp),
        moveSpeedPx: round1(base.moveSpeedPx * (1 + spd / 100)),
        critPct: round1(base.critPct + crit),
        critMultiplier: base.critMultiplier
      },
      slots: slots, equippedCount: count
    };
  };

  /* ---------------------------------------------------------
     상자 — 비취/황금 1회·10회, 천장 카운터
     --------------------------------------------------------- */
  Progression.prototype.getPity = function (kind) {
    var k = normalizeChestKind(kind);
    if (!k) return null;
    return { sinceRarePlus: this.state.pity[k].sinceRarePlus, sinceUnique: this.state.pity[k].sinceUnique };
  };

  Progression.prototype.getChestPrice = function (kind, count) {
    var eq = eqData();
    var k = normalizeChestKind(kind);
    if (!eq || !k) return null;
    var chest = eq.chests[k];
    var n = count === 10 ? 10 : 1;
    var list = n === 10 ? chest.price.ten : chest.price.single;
    var free = (k === 'gold' && n === 1 && !!chest.price.singleFirstFree && !this.state.goldFreeUsed);
    return { kind: k, count: n, currency: chest.currency, cost: free ? 0 : list, listPrice: list, free: free };
  };

  Progression.prototype.drawChest = function (kind, count, opts) {
    this._ensureDaily();
    var eq = eqData();
    if (!eq) return { ok: false, error: '장비 데이터를 읽지 못했다' };
    var k = normalizeChestKind(kind);
    if (!k) return { ok: false, error: '알 수 없는 상자다' };
    if (count === undefined || count === null) count = 1;
    if (count !== 1 && count !== 10) return { ok: false, error: '상자는 한 번에 한 개나 열 개만 열 수 있다' };
    var chest = eq.chests[k];
    var listPrice = count === 10 ? chest.price.ten : chest.price.single;
    var freeSingle = (k === 'gold' && count === 1 && !!chest.price.singleFirstFree && !this.state.goldFreeUsed && !(opts && opts.useFree === false));
    var cost = freeSingle ? 0 : listPrice;
    var wallet = k === 'jade' ? 'jade' : 'gold';
    if (this.state[wallet] < cost) {
      return { ok: false, error: (k === 'jade' ? '비취가 부족하다' : '금화가 부족하다'), need: cost, have: this.state[wallet] };
    }
    var before = this._completedIds();
    this.state[wallet] -= cost;
    if (freeSingle) this.state.goldFreeUsed = true;

    var st = this.state.pity[k] || { sinceRarePlus: 0, sinceUnique: 0 };
    var results = [];
    for (var i = 0; i < count; i++) {
      var d = eq.drawChest(k, st, this.rng);
      st = d.state;
      var def = d.item;
      var entry = {
        uid: this._nextUid(), itemId: def.id, slot: def.slot, grade: def.grade,
        level: 0, locked: false, obtainedAt: this._iso()
      };
      this.state.inventory.push(entry);
      results.push({
        uid: entry.uid, itemId: def.id, slot: def.slot, grade: def.grade,
        gradeName: eq.grades && eq.grades[def.grade] ? eq.grades[def.grade].name : def.grade,
        name: def.name, icon: def.icon, stats: def.stats, pityApplied: d.pityApplied || null
      });
    }
    this.state.pity[k] = {
      sinceRarePlus: Math.max(0, Math.round(num(st.sinceRarePlus, 0))),
      sinceUnique: Math.max(0, Math.round(num(st.sinceUnique, 0)))
    };
    if (k === 'jade') this.state.counters.jadeChestOpened += count;
    else this.state.counters.goldChestOpened += count;
    var commit = this._commit(before);
    this._persist();
    return {
      ok: true, kind: k, count: count, cost: cost, currency: wallet, free: freeSingle,
      results: results,
      pity: { sinceRarePlus: this.state.pity[k].sinceRarePlus, sinceUnique: this.state.pity[k].sinceUnique },
      jade: this.state.jade, gold: this.state.gold,
      newlyCompleted: commit.newlyCompleted, newlyUnlockedGenerals: commit.newlyUnlockedGenerals
    };
  };

  /* ---------------------------------------------------------
     한눈 요약(로비 표시용)
     --------------------------------------------------------- */
  Progression.prototype.getSummary = function () {
    this._ensureDaily();
    var achs = this.getAchievements();
    var comp = 0, cl = 0, cm = 0;
    for (var i = 0; i < achs.length; i++) {
      if (achs[i].completed) comp++;
      if (achs[i].claimed) cl++;
      if (achs[i].claimable) cm++;
    }
    return {
      gold: this.state.gold, jade: this.state.jade,
      stagesUnlocked: this.state.stages.unlocked.slice(),
      stagesCleared: Object.keys(this.state.stages.firstClears),
      generalsUnlocked: this.state.generals.unlocked.slice(),
      inventoryCount: this.state.inventory.length,
      equipped: { helm: this.state.equipped.helm, armor: this.state.equipped.armor, boots: this.state.equipped.boots, gloves: this.state.equipped.gloves },
      achievements: { total: achs.length, completed: comp, claimable: cm, claimed: cl },
      daily: { date: this.state.daily.date, stageClear: this.state.daily.stageClear, kills: this.state.daily.kills, bossKills: this.state.daily.bossKills },
      totalStats: this.getTotalStats()
    };
  };

  /* ---------------------------------------------------------
     모듈 공개
     --------------------------------------------------------- */
  function create(opts) { return new Progression(opts); }

  var _defaultInstance = null;
  function defaultInstance() {
    if (!_defaultInstance) _defaultInstance = create({});
    return _defaultInstance;
  }

  window.TANGTANG_MODULES.Progression = {
    version: VERSION,
    DEFAULT_KEY: DEFAULT_KEY,
    GRADES: GRADES,
    normalizeGrade: normalizeGrade,
    normalizeChestKind: normalizeChestKind,
    memoryStorage: memoryStorage,
    create: create,
    /* 기본 인스턴스에 바로 쓰는 지름길 */
    load: function () { return defaultInstance().load(); },
    save: function () { return defaultInstance().save(); },
    reset: function (opts) { return defaultInstance().reset(opts); }
  };
})();
