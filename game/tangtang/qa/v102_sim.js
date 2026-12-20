// v102 라이브 헤드리스 러너 — 페이지 메모리에서만 실행(서버·저장소 무수정)
//   __runV102Idle({seed, stopAtT, pick})      : 순정 1렙 관우(변형 0) 정지 — W1 생존 시간·첫 피격·첫 레벨업
//   __runV102Static({seed})                   : 순정 1렙(HP 1200) + 상위 15중첩 정지 — 클리어 불가 확인
//   __runV102Dodge({seed, stopOn, stopAtWave, stopAtT}) : 첫 레벨업부터 p50 빌드 + 회피 이동 봇 — 클리어 확인
(function () {
  function mulberry(seed) { let a = seed >>> 0; return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const STUB = ['syncHUD','renderSlots','sfx','triggerJuice','spawnMuzzleFx','spawnHitFx','spawnHitParticles','spawnDeathFx','addFloat','spawnGroundBurstFx','spawnWallFx','addVfx','toast','showBanner','showMission','markCodexSeen','saveNow','markCutSeen'];
  function withHooks(fn) {
    const savedStub = {};
    for (const k of STUB) if (typeof window[k] === 'function') { savedStub[k] = window[k]; window[k] = () => {}; }
    const origHurt = window.hurt, origEnd = window.endGame;
    const H = { hits: [], hitsByWave: {}, endWin: null, endCalled: false };
    window.hurt = function (n) {
      const before = S.player.hp, w = S.wave, t = S.t;
      const r = origHurt.apply(this, arguments);
      const after = S.player.hp;
      if (after < before) H.hits.push({ w, t: +t.toFixed(2), dmg: Math.round(before - after), hpBefore: Math.round(before), hpAfter: Math.round(after) });
      H.hitsByWave[w] = (H.hitsByWave[w] || 0) + 1;
      return r;
    };
    window.endGame = function (win) { H.endCalled = true; H.endWin = !!win; return origEnd.apply(this, arguments); };
    try { return fn(H); }
    finally { for (const k in savedStub) window[k] = savedStub[k]; window.hurt = origHurt; window.endGame = origEnd; }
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
  window.__runV102Idle = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      const limit = P.stopAtT || 40;
      let steps = 0, curWave = S.wave, firstLv = null, minHp = 1200;
      const waveTimes = [], timeline = [];
      while (S.state !== 'end' && steps++ < 60 * 300) {
        if (S.state === 'levelup') {
          if (firstLv === null) firstLv = { t: +S.t.toFixed(2), at: S.firstLvAt };
          if (P.pick) { const c = LU.picks[0]; applyCard(c); if (S.pending > 0) S.pending--; S.state = 'play'; } else { S.pending = 0; S.state = 'play'; }
          continue;
        }
        if (S.state === 'roulette') { S.state = 'play'; continue; }
        if (S.state === 'revive') { endGame(false); break; }
        if (S.state !== 'play') break;
        update(dt);
        if (S.player.hp < minHp) minHp = S.player.hp;
        if (S.wave !== curWave) { waveTimes.push({ w: curWave, t: +S.t.toFixed(2) }); curWave = S.wave; }
        if (steps % 60 === 0) timeline.push({ t: Math.round(S.t), w: S.wave, hp: Math.round(S.player.hp), hits: H.hits.length, kills: S.kills, lvl: S.player.level, en: S.enemies.length, eb: S.ebullets.length });
        if (!H.endCalled && S.t >= limit && S.player.hp > 0) break;
      }
      return { seed: SEED, mode: P.pick ? 'idle-pick' : 'idle-lv1', ended: H.endCalled, win: H.endWin === true,
        t: +S.t.toFixed(2), wave: S.wave, kills: S.kills, level: S.player.level, firstLv, minHp: Math.round(minHp),
        firstHit: H.hits[0] || null, hitsCount: H.hits.length, hits: H.hits.slice(0, 12), hitsByWave: H.hitsByWave, waveTimes, timeline, hp: Math.round(S.player.hp) };
    });
  };
  window.__runV102Static = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      const top = { jaung: 3, bangcheon: 4, cheonggang: 3, chilseong: 2, uicheon: 3 };
      Object.keys(top).forEach((id) => { S.variants[id] = top[id]; });
      if (typeof renderSlots === 'function') renderSlots();
      let steps = 0, curWave = S.wave, minHp = 1200, firstHit = null;
      const waveTimes = [], timeline = [], bossTimes = [];
      let bossHpAt = {};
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
        firstHit, minHp: Math.round(minHp), waveTimes, timeline, hits: H.hits.slice(-20), steps };
    });
  };
  const PICKS = ['samcheom', 'jaung', 'bangcheon', 'dokangae', 'uicheon', 'samcheom', 'jaung', 'bangcheon', 'dokangae', 'uicheon', 'cheonggang', 'uicheon', 'cheonggang', 'uicheon'];
  function segDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1; const l2 = dx * dx + dy * dy;
    let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2; t = Math.max(0, Math.min(1, t));
    const cx = x1 + dx * t, cy = y1 + dy * t; return Math.hypot(px - cx, py - cy);
  }
  function botMove(dt) {
    const p = S.player;
    const minX = sideFrameMax() + PLAYER_SPRITE_PAD + 2, maxX = W - sideFrameMax() - PLAYER_SPRITE_PAD - 2;
    const yLo = H * 0.44, yHi = H * 0.84;
    const bx = S.ebullets;
    /* [v102 QA] 경로 인식 회피 봇 — 목표 칸까지 가는 도중(0.33·0.66 지점)에서의 탄·적 위치도 함께 평가한다 */
    const cellCost = (cx, cy, tArr) => {
      let sc = 0;
      for (let i = 0; i < bx.length; i++) {
        const b = bx[i];
        const d = Math.hypot(cx - (b.x + b.vx * tArr), cy - (b.y + b.vy * tArr));
        const dSeg = segDist(cx, cy, b.x, b.y, b.x + b.vx * tArr, b.y + b.vy * tArr);
        const need = p.r + (b.r || 10) + 16;
        const dd = Math.min(d, dSeg);
        if (dd < need) { const k = need - dd; sc += k * k * 10; }
      }
      for (let i = 0; i < S.enemies.length; i++) {
        const e = S.enemies[i];
        const ey = e.boss ? e.y : e.y + (e.vy || 0) * Math.min(tArr, 0.5);
        const rr = p.r + e.r + 22;
        const d = Math.hypot(cx - e.x, cy - ey);
        if (d < rr) { const k = rr - d; sc += k * k * 7; }
        if (!e.boss && e.kind === 'spear' && (e.state === 'rail' || e.state === 'wind' || e.state === 'dash')) {
          const len = e.state === 'dash' ? 140 : (e.railLen || 250);
          const d2 = segDist(cx, cy, e.x, e.y, e.x + (e.dirX || 0) * len, e.y + (e.dirY || 0) * len);
          const need2 = p.r + 32; if (d2 < need2) { const k = need2 - d2; sc += k * k * 8; }
        }
      }
      if (S.burnZones) for (const z of S.burnZones) { const d = Math.hypot(cx - z.x, cy - z.y); if (d < z.radius + p.r) sc += 4000; }
      return sc;
    };
    let best = null, bestSc = 1e18;
    for (let gy = 0; gy < 5; gy++) {
      const cy = yLo + (yHi - yLo) * gy / 4;
      for (let gx = 0; gx < 15; gx++) {
        const cx = minX + (maxX - minX) * gx / 14;
        const dist = Math.hypot(cx - p.x, cy - p.y);
        const tau = Math.min(0.9, dist / 250);
        let sc = dist * 0.55 + Math.abs(cx - W / 2) * 0.04;
        sc += cellCost(cx, cy, tau);
        sc += cellCost(p.x + (cx - p.x) * 0.45, p.y + (cy - p.y) * 0.45, tau * 0.45) * 0.8;
        if (sc < bestSc) { bestSc = sc; best = { x: cx, y: cy }; }
      }
    }
    const dx = best.x - p.x, dy = best.y - p.y, dist = Math.hypot(dx, dy), step = 250 * dt;
    if (dist > 1) { const k = Math.min(1, step / dist); p.x += dx * k; p.y += dy * k; }
    p.x = playerClampX(p.x); p.y = Math.max(152, Math.min(H - 60, p.y));
  }
  window.__runV102Dodge = function (P) {
    P = P || {};
    return withHooks(function (H) {
      const SEED = (P.seed || 123456789) >>> 0;
      const dt = boot(SEED);
      let pi = 0, steps = 0, curWave = S.wave, lastLog = -5, minHp = 1200, minHpAt = null, firstLv = null;
      const waveTimes = [], timeline = [], pickLog = [], lvlLog = [];
      const stopOn = P.stopOn || null;
      function findPreferred() {
        let chosen = null, bestK = 1e9;
        for (const c of LU.picks) { const id = c.def && c.def.id; for (let k = pi; k < PICKS.length; k++) if (PICKS[k] === id && k < bestK) { bestK = k; chosen = c; break; } }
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
        if (S.pending > 0) S.pending--; else S.state = 'play';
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
        if (stopOn === 'battle') {
          if (S.wave >= (P.stopAtWave || 4) && S.t >= (P.stopAtT || 0) && S.ebullets.length >= (P.minBullets || 4) && S.enemies.length >= 5) {
            let low = 0; for (const e of S.enemies) if (!e.boss && e.y > H * 0.38) low++;
            if (low >= 3) { S.state = 'snap'; break; }
          }
        } else if (stopOn === 'boss') {
          if (S.boss && S.wave === (P.stopAtWave || 10) && S.ebullets.length >= 4 && S.t >= (S.bossSpawnT || 0)) { S.state = 'snap'; break; }
        }
      }
      // 보스 처치 시간: 보스 웨이브 진입~다음 웨이브 진입(클리어 시 마지막)
      const bossDurations = {};
      [5, 10, 15].forEach((w) => {
        const s0 = waveTimes.find((x) => x.w === w);
        const s1 = waveTimes.find((x) => x.w === w + 1);
        if (s0) bossDurations[w] = +(((s1 ? s1.t : S.t) - s0.t)).toFixed(1);
      });
      return { seed: SEED, mode: 'dodge-p50', endState: S.state, win: H.endWin === true, endCalled: H.endCalled,
        t: +S.t.toFixed(2), waveReached: S.wave, kills: S.kills, level: S.player.level, firstLv,
        hitsCount: H.hits.length, hitsByWave: H.hitsByWave, hits: H.hits.slice(-25), minHp: Math.round(minHp), minHpAt, bossDurations,
        waveTimes, timeline, picks: pickLog, variants: Object.assign({}, S.variants), steps, hp: Math.round(S.player.hp),
        snapshot: stopOn ? { boss: S.boss ? { name: S.boss.name, hp: Math.round(S.boss.hp), maxhp: S.boss.maxhp, y: Math.round(S.boss.y) } : null, enemies: S.enemies.length, ebullets: S.ebullets.length, poisonZones: (S.poisonZones || []).length } : null };
    });
  };
})();
'ok'
