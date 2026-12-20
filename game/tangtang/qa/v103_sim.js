// v103 라이브 헤드리스 러너 — 페이지 메모리에서만 실행(서버·저장소 무수정)
//   __runV103Idle({seed, stopAtT})                    : 순정 1렙 관우(변형 0) 정지 — W1 생존 시간·첫 피격·첫 레벨업
//   __runV103Static({seed})                           : 순정 1렙(HP 1200) + 상위 15중첩 정지 — 클리어 불가 확인
//   __runV103Dodge({seed})                            : 첫 레벨업부터 p50 빌드 + 회피 이동 봇 — 클리어 + 진입선/교전/사망 y 분포 계측
//   __runV103Build({seed, variants, duration, bot})   : 고정 빌드로 탄 외형 다양성·동시 탄 상한 계측
//   지표: dmg_below_engage(진입선 위 피해 0) · 일반몹 사망 y 분포(상단 밴드 ≤30% · 중앙 ≥45% · 졸병 최대 y ≥0.75H)
//         · 최대 동시 탄 ≤72 · 서로 다른 외형 ≥3종 · 보스전 30~50초 · 회피 4/4 클리어 5:00~6:20
(function () {
  function mulberry(seed) { let a = seed >>> 0; return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const STUB = ['syncHUD','renderSlots','sfx','triggerJuice','spawnMuzzleFx','spawnHitFx','spawnHitParticles','addFloat','spawnGroundBurstFx','spawnWallFx','addVfx','toast','showBanner','showMission','markCodexSeen','saveNow','markCutSeen','showSkillToast'];
  function homingFormDraw(b) {
    return b.slotForm || (b.pierceMax > 0 ? 'cheonggang' : b.wallMax > 0 ? 'chilseong' : b.jangpal > 0 ? 'jangpal' : b.shock > 0 ? 'cheongryong'
      : b.dokangae > 0 ? 'dokangae' : b.uicheon > 0 ? 'uicheon' : b.jaung > 0 ? 'jaung' : 'orb');
  }
  function withHooks(fn) {
    const savedStub = {};
    for (const k of STUB) if (typeof window[k] === 'function') { savedStub[k] = window[k]; window[k] = () => {}; }
    const origHurt = window.hurt, origEnd = window.endGame, origUpdate = window.update, origDeathFx = window.spawnDeathFx;
    const H = { hits: [], hitsByWave: {}, endWin: null, endCalled: false,
      tx: { dmgBelow: 0, dmgCross: 0, below: [], deaths: [], gruntMaxY: 0, maxBullets: 0, forms: {}, maxOrbDrawR: 10, bossAlive: [] } };
    /* 치사 처리(spawnDeathFx)는 매개변수로 위치·종류를 받으므로 그대로 계측에 쓴다(일반몹 사망 y 분포) */
    window.spawnDeathFx = function (x, y, r, isBoss, kind, homingKill) {
      if (!isBoss) H.tx.deaths.push({ x: Math.round(x), y: Math.round(y), kind: kind || '?' });
      return origDeathFx ? origDeathFx.apply(this, arguments) : undefined;
    };
    window.hurt = function (n) {
      const before = S.player.hp, w = S.wave, t = S.t;
      const r = origHurt.apply(this, arguments);
      const after = S.player.hp;
      if (after < before) H.hits.push({ w, t: +t.toFixed(2), dmg: Math.round(before - after) });
      H.hitsByWave[w] = (H.hitsByWave[w] || 0) + 1;
      return r;
    };
    window.endGame = function (win) { H.endCalled = true; H.endWin = !!win; return origEnd.apply(this, arguments); };
    /* v103 계측 래퍼 — update() 직후 적 HP 변화·사망 위치·탄 밀도/외형을 훑는다 */
    window.update = function (dt) {
      const r = origUpdate.apply(this, arguments);
      if (S && S.state === 'play') {
        const tx = H.tx;
        if (S.bullets.length > tx.maxBullets) tx.maxBullets = S.bullets.length;
        for (const b of S.bullets) {
          if (b.kind === 'homing') { const f = homingFormDraw(b); if (b.t > 0.03) tx.forms[f] = (tx.forms[f] || 0) + 1; }
        }
        /* 보스 생존 시간(보스가 나타난 뒤 쓰러질 때까지) */
        if (S.boss) { if (tx._bossStart === undefined) tx._bossStart = S.t; }
        else if (tx._bossStart !== undefined) { tx.bossAlive.push({ wave: S.wave, dur: +(S.t - tx._bossStart).toFixed(1) }); tx._bossStart = undefined; }
        const cur = tx._prev || (tx._prev = new Map());
        const nowSet = new Set(S.enemies);
        for (const e of S.enemies) {
          let p = cur.get(e);
          if (!p) { cur.set(e, { hp: e.hp, y: e.y, r: e.r, kind: e.kind, boss: !!e.boss, maxY: e.y }); continue; }
          if (e.hp < p.hp && !e.boss) {
            /* 이전 프레임 y + 최대 진입 이동(≈6px), 이번 프레임 y + 최대 넉백(15px) 모두 진입선 위면 위반 */
            const limit = ENGAGE_Y - 0.5;
            if (Math.max(p.y + 6, e.y + 15) - e.r < limit) {
              tx.dmgBelow++;
              if (tx.below.length < 12) tx.below.push({ kind: e.kind, y: Math.round(p.y), y2: Math.round(e.y), r: e.r });
            } else if (p.y - e.r < limit) tx.dmgCross = (tx.dmgCross || 0) + 1;
          }
          p.hp = e.hp; p.y = e.y;
          if (e.y > p.maxY) p.maxY = e.y;
        }
        for (const [e, p] of cur) {
          if (p.kind === 'grunt' && p.maxY > tx.gruntMaxY) tx.gruntMaxY = p.maxY;
          if (!nowSet.has(e)) cur.delete(e);
        }
      }
      return r;
    };
    try { return fn(H); }
    finally {
      for (const k in savedStub) window[k] = savedStub[k];
      window.hurt = origHurt; window.endGame = origEnd; window.update = origUpdate; window.spawnDeathFx = origDeathFx;
    }
  }
  function boot(seed) {
    Math.random = mulberry(seed);
    heroIdx = 0;
    newGame();
    const dt = 1 / 60;
    let guard = 0;
    while (S.state === 'play' && !S.introDone && guard++ < 600) update(dt);
    const luEl = document.getElementById('levelup'); if (luEl) luEl.classList.add('hidden');
    S.player.maxhp = 1200; S.player.hp = 1200;
    S.state = 'play'; S.startAt = performance.now();
    S.player.px = S.player.x; S.player.py = S.player.y;
    return dt;
  }
  function txSummary(tx) {
    const total = tx.deaths.length || 1;
    const top = tx.deaths.filter((d) => d.y < ENGAGE_Y + 70).length;
    const mid = tx.deaths.filter((d) => d.y >= H * 0.35 && d.y <= H * 0.65).length;
    const hist = new Array(20).fill(0);
    for (const d of tx.deaths) hist[Math.max(0, Math.min(19, Math.floor(d.y / (H / 20))))]++;
    return {
      dmgBelowEngage: tx.dmgBelow, belowSamples: tx.below.slice(0, 6), dmgCrossEdge: tx.dmgCross || 0,
      deathsTotal: tx.deaths.length, topBand: top, topBandPct: +(top * 100 / total).toFixed(1),
      center: mid, centerPct: +(mid * 100 / total).toFixed(1),
      gruntMaxY: Math.round(tx.gruntMaxY), gruntMaxYPct: +(tx.gruntMaxY * 100 / H).toFixed(1),
      maxBullets: tx.maxBullets, forms: Object.assign({}, tx.forms), formCount: Object.keys(tx.forms).length,
      orbDrawRadiusPx: 10, orbCollisionRadiusPx: 14, deathHist20: hist, bossAlive: tx.bossAlive.slice()
    };
  }
  window.__runV103Idle = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      const limit = P.stopAtT || 40;
      let steps = 0, curWave = S.wave, firstLv = null, minHp = 1200;
      const waveTimes = [], timeline = [];
      while (S.state !== 'end' && steps++ < 60 * 300) {
        if (S.state === 'levelup') { if (firstLv === null) firstLv = { t: +S.t.toFixed(2), at: S.firstLvAt }; S.pending = 0; S.state = 'play'; continue; }
        if (S.state === 'roulette') { S.state = 'play'; continue; }
        if (S.state === 'revive') { endGame(false); break; }
        if (S.state !== 'play') break;
        update(dt);
        if (S.player.hp < minHp) minHp = S.player.hp;
        if (S.wave !== curWave) { waveTimes.push({ w: curWave, t: +S.t.toFixed(2) }); curWave = S.wave; }
        if (steps % 60 === 0) timeline.push({ t: Math.round(S.t), w: S.wave, hp: Math.round(S.player.hp), hits: H.hits.length, kills: S.kills, lvl: S.player.level, en: S.enemies.length });
        if (!H.endCalled && S.t >= limit && S.player.hp > 0) break;
      }
      return { seed: SEED, mode: 'idle-lv1', ended: H.endCalled, win: H.endWin === true, t: +S.t.toFixed(2), wave: S.wave, kills: S.kills,
        level: S.player.level, firstLv, minHp: Math.round(minHp), firstHit: H.hits[0] || null, hitsCount: H.hits.length, hits: H.hits.slice(0, 12), hitsByWave: H.hitsByWave, waveTimes, timeline };
    });
  };
  window.__runV103Static = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      const top = { jaung: 3, bangcheon: 4, cheonggang: 3, chilseong: 2, uicheon: 3 };
      Object.keys(top).forEach((id) => { S.variants[id] = top[id]; });
      if (typeof renderSlots === 'function') renderSlots();
      let steps = 0, curWave = S.wave, minHp = 1200, firstHit = null;
      const waveTimes = [], timeline = [];
      const MAXSTEPS = 60 * 700;
      while (S.state !== 'end' && steps++ < MAXSTEPS) {
        if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; continue; }
        if (S.state === 'roulette') { S.state = 'play'; continue; }
        if (S.state === 'revive') { endGame(false); break; }
        if (S.state !== 'play') break;
        update(dt);
        if (S.player.hp < minHp) minHp = S.player.hp;
        if (!firstHit && H.hits.length) firstHit = H.hits[0];
        if (S.wave !== curWave) { waveTimes.push({ w: curWave, t: +S.t.toFixed(2), lvl: S.player.level }); curWave = S.wave; }
        if (S.t - (window.__lastLog || 0) >= 10) { window.__lastLog = S.t; timeline.push({ t: Math.round(S.t), w: S.wave, hp: Math.round(S.player.hp), kills: S.kills, lvl: S.player.level, en: S.enemies.length }); }
      }
      return { seed: SEED, mode: 'static-top', variants: top, endState: S.state, win: H.endWin === true, endCalled: H.endCalled,
        t: +S.t.toFixed(2), waveReached: S.wave, kills: S.kills, level: S.player.level, hitsCount: H.hits.length, hitsByWave: H.hitsByWave,
        firstHit, minHp: Math.round(minHp), waveTimes, timeline, steps, tx: txSummary(H.tx) };
    });
  };
  const PICKS = ['samcheom', 'jaung', 'bangcheon', 'dokangae', 'uicheon', 'samcheom', 'jaung', 'bangcheon', 'dokangae', 'uicheon', 'cheonggang', 'uicheon', 'cheonggang', 'uicheon', 'jangpal'];
  function segDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1; const l2 = dx * dx + dy * dy;
    let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2; t = Math.max(0, Math.min(1, t));
    const cx = x1 + dx * t, cy = y1 + dy * t; return Math.hypot(px - cx, py - cy);
  }
  function botMove(dt) {
    const BC = window.__BOT || {};
    const hz = BC.hz || 1.15, margin = BC.margin || 18, hyst = BC.hyst || 0.55, yLoF = BC.yLo || 0.42, yHiF = BC.yHi || 0.86, ew = BC.ew || 0.6, er = BC.er || 26, ewx = BC.ewx || 7;
    const p = S.player;
    const minX = sideFrameMax() + PLAYER_SPRITE_PAD + 2, maxX = W - sideFrameMax() - PLAYER_SPRITE_PAD - 2;
    const yLo = H * yLoF, yHi = H * yHiF;
    const bx = S.ebullets;
    let best = null, bestSc = 1e18;
    /* [v103 QA] 회피 봇 — 예측 지평 hz(초)·여유 margin·5×15 격자 */
    for (let gy = 0; gy < 5; gy++) {
      const cy = yLo + (yHi - yLo) * gy / 4;
      for (let gx = 0; gx < 15; gx++) {
        const cx = minX + (maxX - minX) * gx / 14;
        let sc = Math.hypot(cx - p.x, cy - p.y) * hyst + Math.abs(cx - W / 2) * 0.04;
        for (let i = 0; i < bx.length; i++) {
          const b = bx[i];
          const d = segDist(cx, cy, b.x, b.y, b.x + b.vx * hz, b.y + b.vy * hz);
          const need = p.r + (b.r || 10) + margin;
          if (d < need) { const k = need - d; sc += k * k * 10; }
        }
        for (let i = 0; i < S.enemies.length; i++) {
          const e = S.enemies[i];
          const ey = e.boss ? e.y : e.y + (e.vy || 0) * ew;
          const rr = p.r + e.r + er;
          const d = Math.hypot(cx - e.x, cy - ey);
          if (d < rr) { const k = rr - d; sc += k * k * ewx; }
          if (!e.boss && e.kind === 'spear' && (e.state === 'rail' || e.state === 'wind' || e.state === 'dash')) {
            const len = e.state === 'dash' ? 160 : (e.railLen || 250);
            const d2 = segDist(cx, cy, e.x, e.y, e.x + (e.dirX || 0) * len, e.y + (e.dirY || 0) * len);
            const need2 = p.r + 34; if (d2 < need2) { const k = need2 - d2; sc += k * k * 8; }
          }
        }
        if (S.burnZones) for (const z of S.burnZones) { const d = Math.hypot(cx - z.x, cy - z.y); if (d < z.radius + p.r) sc += 3000; }
        if (sc < bestSc) { bestSc = sc; best = { x: cx, y: cy }; }
      }
    }
    const dx = best.x - p.x, dy = best.y - p.y, dist = Math.hypot(dx, dy), step = 250 * dt;
    if (dist > 1) { const k = Math.min(1, step / dist); p.x += dx * k; p.y += dy * k; }
    p.x = playerClampX(p.x); p.y = Math.max(152, Math.min(H - 60, p.y));
  }
  window.__runV103Dodge = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      let pi = 0, steps = 0, curWave = S.wave, lastLog = -5, minHp = 1200, minHpAt = null, firstLv = null;
      const waveTimes = [], timeline = [], pickLog = [];
      /* [v103 QA] 중급 플레이어 빌드 우선순위 — 1티어: 삼첨도·방천·의천 / 2티어: 청강·독안개 / 3티어: 자웅·팔진도·약초.
         v103 연사 감쇠(5연 0.180)로 방천 4중첩은 오히려 손해 → 2중첩 상한을 두고 다른 변형으로 분산하는 판단을 넣는다. */
      const PRIORITY = { samcheom: 0, bangcheon: 0, uicheon: 0, cheonggang: 1, dokangae: 1, jaung: 1, paljin: 2, herb: 2, chilseong: 3, jangpal: 3, saddle: 4, book: 4, gourd: 4 };
      const PICK_CAP = { samcheom: 2, bangcheon: 2, uicheon: 3, cheonggang: 2, dokangae: 2, jaung: 3 };
      function findPreferred() {
        let chosen = null, bestK = 1e9;
        for (const c of LU.picks) {
          const id = c.def && c.def.id; const k = PRIORITY[id]; if (k === undefined) continue;
          if (PICK_CAP[id] !== undefined && (S.variants[id] || 0) >= PICK_CAP[id]) continue;
          if (k < bestK) { bestK = k; chosen = c; }
        }
        return chosen ? { c: chosen, k: bestK } : null;
      }
      function nextPick() {
        if (!LU.picks || !LU.picks.length) { S.state = 'play'; return; }
        let hit = findPreferred();
        /* 우선 카드가 없으면 남은 새로고침 1회 사용(실제 플레이처럼) */
        if (!hit && LU.rerolls > 0 && typeof rerollLevelup === 'function') {
          rerollLevelup();
          hit = findPreferred();
        }
        let chosen;
        if (hit) { chosen = hit.c; pi = hit.k + 1; }
        else chosen = LU.picks.find((c) => (c.type === 'variant' || c.type === 'variantUp')) || LU.picks[0];
        applyCard(chosen); pickLog.push(chosen.def ? chosen.def.id : '?');
        /* [v103 QA 수정] 연속 레벨업(pending) 시 실제 게임처럼 다음 3택을 새로 뽑는다(이전엔 같은 카드를 재적용해 빌드가 고정되곤 했다) */
        if (S.pending > 0) { S.pending--; LU.locking = false; if (typeof showLevelUp === 'function') showLevelUp(); else S.state = 'play'; } else S.state = 'play';
      }
      const MAXSTEPS = 60 * 900;
      while (S.state !== 'end' && steps++ < MAXSTEPS) {
        if (S.state === 'levelup') { if (firstLv === null) firstLv = { t: +S.t.toFixed(2), at: S.firstLvAt }; nextPick(); continue; }
        if (S.state === 'roulette') { S.state = 'play'; continue; }
        if (S.state === 'revive') { endGame(false); break; }
        if (S.state !== 'play') break;
        if (P.bot !== false) botMove(dt);
        update(dt);
        if (S.player.hp < minHp) { minHp = S.player.hp; minHpAt = { w: S.wave, t: +S.t.toFixed(2) }; }
        if (S.wave !== curWave) { waveTimes.push({ w: curWave, t: +S.t.toFixed(2), lvl: S.player.level }); curWave = S.wave; }
        if (S.t - lastLog >= 10) { lastLog = S.t; timeline.push({ t: Math.round(S.t), w: S.wave, hp: Math.round(S.player.hp), hits: H.hits.length, kills: S.kills, lvl: S.player.level, en: S.enemies.length, eb: S.ebullets.length }); }
      }
      const waveDur = {};
      let prevT = 0;
      for (const wt of waveTimes) { waveDur[wt.w] = +(wt.t - prevT).toFixed(1); prevT = wt.t; }
      if (S.wave >= 15 && (H.endCalled || S.state === 'end')) waveDur[15] = +(S.t - prevT).toFixed(1);
      const bossDurations = { 5: waveDur[5], 10: waveDur[10], 15: waveDur[15] };
      return { seed: SEED, mode: 'dodge-p50', endState: S.state, win: H.endWin === true, endCalled: H.endCalled,
        t: +S.t.toFixed(2), waveReached: S.wave, kills: S.kills, level: S.player.level, firstLv,
        hitsCount: H.hits.length, hitsByWave: H.hitsByWave, hits: H.hits.slice(-25), minHp: Math.round(minHp), minHpAt, bossDurations, waveDur,
        waveTimes, timeline, picks: pickLog, variants: Object.assign({}, S.variants), steps, hp: Math.round(S.player.hp),
        tx: txSummary(H.tx) };
    });
  };
  window.__runV103Build = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      const vs = P.variants || { jaung: 2, bangcheon: 2, samcheom: 1, cheonggang: 1, dokangae: 1, chilseong: 1 };
      Object.keys(vs).forEach((id) => { S.variants[id] = vs[id]; });
      if (typeof renderSlots === 'function') renderSlots();
      const dur = P.duration || 40;
      let steps = 0, peak = 0, peakAt = 0;
      while (S.state !== 'end' && S.t < dur && steps++ < 60 * 300) {
        if (S.state === 'levelup') { S.pending = 0; S.state = 'play'; continue; }
        if (S.state === 'roulette') { S.state = 'play'; continue; }
        if (S.state === 'revive') { endGame(false); break; }
        if (S.state !== 'play') break;
        if (P.bot !== false) botMove(dt);
        update(dt);
        if (S.bullets.length > peak) { peak = S.bullets.length; peakAt = +S.t.toFixed(2); }
      }
      return { seed: SEED, mode: 'build-diversity', variants: vs, t: +S.t.toFixed(2), wave: S.wave, kills: S.kills, hp: Math.round(S.player.hp),
        peakBullets: peak, peakAt, tx: txSummary(H.tx) };
    });
  };
})();
'ok'
