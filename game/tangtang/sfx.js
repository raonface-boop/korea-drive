/* 《삼국질주기》 사운드 모듈 — WebAudio 합성 효과음 8종 + BGM 3곡(assets/audio/*.mp3 루프)
   효과음: SFX.play('shoot'|'hit'|'kill'|'boss_warn'|'levelup'|'pick'|'gem'|'boss_kill'|'tick')
   음소거: SFX.muted = true/false 또는 SFX.toggle() — localStorage에 저장됨
   BGM: BGM.setScene('lobby'|'battle'|'boss') · BGM.setEnabled(bool) · 첫 터치/클릭에서 자동재생 잠금 해제
   [v73] boss 트랙(bgm_boss.mp3)은 보스 등장 시점에 지연 로드해 첫 로딩 부담을 줄인다. */
(function () {
  'use strict';
  var store = {
    get: function () { try { return localStorage.getItem('sfx_muted') === '1'; } catch (e) { return false; } },
    set: function (v) { try { localStorage.setItem('sfx_muted', v ? '1' : '0'); } catch (e) {} }
  };
  var muted = store.get();
  var ctx = null, master = null, noiseBuf = null;

  function init() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 8;
      comp.attack.value = 0.002; comp.release.value = 0.12;
      master = ctx.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(ctx.destination);
      var len = ctx.sampleRate; // 1초 화이트노이즈 버퍼 재사용
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx.state === 'running';
  }
  // 첫 터치/클릭/키 입력에서 잠금 해제 (안드로이드·iOS 공통)
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function unlock() {
      init();
      if (window.BGM) window.BGM.unlock();
      if (ctx && ctx.state === 'running') {
        ['pointerdown', 'touchend', 'keydown'].forEach(function (e2) {
          document.removeEventListener(e2, unlock);
        });
      }
    });
  });

  function tone(at, f0, f1, dur, type, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(30, f0), at);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g); g.connect(master);
    o.start(at); o.stop(at + dur + 0.02);
  }
  function noise(at, dur, fType, f0, f1, vol, q) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var flt = ctx.createBiquadFilter(); flt.type = fType; flt.Q.value = q || 0.8;
    flt.frequency.setValueAtTime(f0, at);
    if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    s.connect(flt); flt.connect(g); g.connect(master);
    s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.02);
  }

  var sounds = {
    shoot: function (t) { // 바람 가르기: 밴드패스 노이즈 하강 + 가벼운 톤
      noise(t, 0.12, 'bandpass', 3200, 700, 0.16, 1.4);
      tone(t, 880, 320, 0.1, 'sawtooth', 0.035);
    },
    hit: function (t) { // 둔탁한 타격: 노이즈 버스트 + 낮은 사각파, 피치 랜덤
      var r = 1 + (Math.random() - 0.5) * 0.16;
      noise(t, 0.07, 'lowpass', 1600 * r, 300, 0.22);
      tone(t, 170 * r, 80, 0.09, 'square', 0.16);
    },
    kill: function (t) { // 짧고 묵직한 펑: 노이즈 + 저음 하강 (휴대폰에서도 들리는 대역 포함)
      noise(t, 0.22, 'lowpass', 2400, 160, 0.3);
      tone(t, 220, 55, 0.24, 'sine', 0.32);
      tone(t, 440, 110, 0.12, 'triangle', 0.1);
    },
    boss_warn: function (t) { // 북 3박 + 낮은 경고음
      [0, 0.28, 0.56].forEach(function (dt) {
        tone(t + dt, 150, 60, 0.22, 'sine', 0.4);
        noise(t + dt, 0.1, 'lowpass', 900, 200, 0.14);
      });
      tone(t, 196, 196, 0.8, 'sawtooth', 0.05);
      tone(t + 0.02, 185, 185, 0.8, 'sawtooth', 0.05);
    },
    levelup: function (t) { // 상승 팡파르
      [523, 659, 784, 1046].forEach(function (f, i) {
        tone(t + i * 0.09, f, f, 0.2, 'triangle', 0.18);
        tone(t + i * 0.09, f * 2, f * 2, 0.12, 'sine', 0.05);
      });
    },
    pick: function (t) { tone(t, 740, 980, 0.06, 'square', 0.1); },
    tick: function (t) { tone(t, 1320, 1040, 0.035, 'square', 0.045); },   // [v93] 보급 룰렛 칸 이동 틱
    gem: function (t) { // 맑은 딩, 피치 랜덤으로 연속 획득이 단조롭지 않게
      var f = 1180 * (1 + Math.random() * 0.35);
      tone(t, f, f * 1.25, 0.12, 'sine', 0.1);
      tone(t, f * 2, f * 2.5, 0.07, 'sine', 0.03);
    },
    boss_kill: function (t) { // 대형 폭발: 긴 노이즈 하강 + 저음 + 여진 타격
      noise(t, 0.7, 'lowpass', 3600, 90, 0.42);
      tone(t, 160, 38, 0.7, 'sine', 0.45);
      tone(t + 0.18, 110, 45, 0.4, 'sine', 0.3);
      noise(t + 0.18, 0.3, 'lowpass', 1200, 120, 0.2);
    }
  };

  window.SFX = {
    init: init,
    play: function (name) {
      if (muted || !sounds[name]) return;
      if (!init()) return; // 잠금 해제 전이면 쌓아두지 않고 버림 (해제 순간 몰아 울림 방지)
      sounds[name](ctx.currentTime);
    },
    toggle: function () { this.muted = !muted; return muted; }
  };
  Object.defineProperty(window.SFX, 'muted', {
    get: function () { return muted; },
    set: function (v) { muted = !!v; store.set(muted); }
  });

  /* ---------- BGM: 로비·전투 테마 (mp3 루프 · 브라우저 자동재생 정책 준수) ---------- */
  var bgmStore = {
    get: function () { try { return localStorage.getItem('bgm_enabled') !== '0'; } catch (e) { return true; } },
    set: function (v) { try { localStorage.setItem('bgm_enabled', v ? '1' : '0'); } catch (e) {} }
  };
  var TRACKS = {
    lobby:  { src: 'assets/audio/bgm_lobby.mp3',  el: null, vol: 0.55 },
    battle: { src: 'assets/audio/bgm_battle.mp3', el: null, vol: 0.50 },
    boss:   { src: 'assets/audio/bgm_boss.mp3',   el: null, vol: 0.52, lazy: true }
  };
  var TRACK_KEYS = ['lobby', 'battle', 'boss'];
  var scene = 'lobby', unlocked = false, enabled = bgmStore.get();
  function mkAudio(key) {
    var t = TRACKS[key];
    if (!t.el) {
      var a = new Audio(t.src);
      a.loop = true; a.preload = 'auto'; a.volume = t.vol;
      t.el = a;
      window[key === 'lobby' ? 'bgmLobby' : key === 'boss' ? 'bgmBoss' : 'bgmBattle'] = a;
    }
    return t.el;
  }
  function playKey(key) {
    if (!enabled || !unlocked) return;
    var t = TRACKS[key], a = mkAudio(key);
    TRACK_KEYS.forEach(function (k) {
      if (k === key) return;
      var o = TRACKS[k].el;
      if (o && !o.paused) { o.pause(); o.currentTime = 0; }
    });
    if (a.paused) {
      a.volume = t.vol;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { unlocked = false; });   // 잠금 상태면 다음 입력에서 다시 시도
    }
  }
  function stopAll() {
    TRACK_KEYS.forEach(function (k) { var a = TRACKS[k].el; if (a && !a.paused) a.pause(); });
  }
  function unlockBgm() {
    if (unlocked) return;
    unlocked = true;
    playKey(scene);
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockBgm, { passive: true });
  });
  window.BGM = {
    setScene: function (s) {
      if (s !== 'lobby' && s !== 'battle' && s !== 'boss') return;
      if (scene === s && TRACKS[s].el && !TRACKS[s].el.paused) return;
      scene = s;
      playKey(s);
    },
    setEnabled: function (v) {
      v = !!v; enabled = v; bgmStore.set(v);
      if (!v) { stopAll(); return; }
      var a = mkAudio(scene);
      a.volume = TRACKS[scene].vol;
      playKey(scene);
    },
    unlock: unlockBgm,
    state: function () {
      var out = { scene: scene, unlocked: unlocked, enabled: enabled, lobby: null, battle: null, boss: null };
      TRACK_KEYS.forEach(function (k) {
        var a = TRACKS[k].el;
        out[k] = a ? { src: a.src, paused: a.paused, time: a.currentTime, duration: a.duration, volume: a.volume, loop: a.loop, readyState: a.readyState, error: a.error ? a.error.code : null } : null;
      });
      return out;
    }
  };
  Object.defineProperty(window.BGM, 'enabled', { get: function () { return enabled; } });
  Object.defineProperty(window.BGM, 'scene', { get: function () { return scene; } });
  // 로비·전투 트랙은 미리 만들어 두고, 보스 트랙은 보스 등장 때 지연 생성한다 (window.bgmLobby / window.bgmBattle / window.bgmBoss)
  mkAudio('lobby'); mkAudio('battle');
})();
