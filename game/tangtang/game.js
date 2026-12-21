'use strict';
/* =========================================================
   삼국질주기 (삼국지 탕탕 v2) · D51 주무기 누적 중첩 엔진
   - 화면 1 로비 / 2 인게임 / 3 레벨업(전술 3택) / 4 보급 룰렛 / 일시정지·부활·결과
   - [D51] 기본 공격 1개(장수 고유) + 변형 보물 8종 누적 중첩 + 보조 5종 · 15웨이브 · 보스 5/10/15
   ---------------------------------------------------------
   구조 지도 (새 한글판 UI 10종 시안 2단계 조립용)
   1) ICONS·attrTone ........ 공통 SVG 아이콘 (보조/재화/UI)
   2) 데이터 ................. VARIANTS(변형 8) · SUPPORTS(보조 5) · GENERALS(고유 기본 공격)
   3) 로비·탭 시트 .......... renderLobby / openSheet('shop'|'gear'|'hero'|'book')
   4) 전투 엔진 .............. newGame / fireBasic·fireVolley(D51) / update / 충돌 / 충격 파동
   5) 카드·룰렛 .............. cardPool / cardHTML / showLevelUp / openRoulette
   6) HUD·그리기 ............. syncHUD / renderSlots / draw / drawBulletPath / drawBullet
   7) 입력·화면 전환 ......... pointer / 버튼 배선 / loop
   ========================================================= */
window.__errors = [];
window.addEventListener('error', (e) => { window.__errors.push(String(e.message || e.error)); });
window.addEventListener('unhandledrejection', (e) => { window.__errors.push('promise: ' + String(e.reason)); });

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const OL = '#231306';
/* [v73] 오소리 측 데이터 모듈 4종 (index.html에서 game.js보다 먼저 로드) — 값이 없어도 게임은 기존과 같이 동작한다 */
const TD = window.TANGTANG_DATA || {};
const STORY = TD.story || null;
const BP = TD.bossPatterns || null;
const EQ = TD.equipment || null;
const GN = TD.generals || null;
const WA = TD.weaponsAdjutants || null;
const WV = TD.waves || null;
/* [v75] 마일스톤 3 본체 연동 — 2부·3부 데이터 + 실행 모듈 3종 (boss_ai / save_progression / cutscene_ui) */
const P2 = TD.part2Guandu || null;
const TM = window.TANGTANG_MODULES || {};
const BossAI = TM.BossAI || null;
const PROG_MOD = TM.Progression || null;
const CUTUI = TM.CutsceneUI || null;

/* ---------------------- 아이콘 (전부 손그림 SVG) ---------------------- */
const ICONS = {
  coin: `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="21" fill="#ffcf3f" stroke="#8a5a00" stroke-width="4"/><circle cx="32" cy="34" r="15" fill="#ffe58a" stroke="#d09b00" stroke-width="2.6"/><rect x="26.5" y="28.5" width="11" height="11" rx="1.6" fill="#8a5a00"/><path d="M20 18 q12 -6 24 0" stroke="#fffbd0" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  rice: `<svg viewBox="0 0 64 64"><path d="M8 32 h48 c0 13 -11 22 -24 22 S8 45 8 32 Z" fill="#eef5ff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M12 31 c3 -9 11 -13 20 -13 s17 4 20 13 Z" fill="#ffffff" stroke="${OL}" stroke-width="3.5"/><path d="M22 47 h20" stroke="#2f6fa8" stroke-width="4" stroke-linecap="round"/><path d="M26 22 v-6 M32 20 v-8 M38 22 v-6" stroke="${OL}" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>`,
  gear: `<svg viewBox="0 0 64 64"><path d="M32 12 l5 2 4 -3 4 4 -1 5 3 4 5 1 v6 l-5 1 -3 4 1 5 -4 4 -4 -3 -5 2 -5 -2 -4 3 -4 -4 1 -5 -3 -4 -5 -1 v-6 l5 -1 3 -4 -1 -5 4 -4 4 3 z" fill="#cfd9e6" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="32" r="7" fill="#7d95ae" stroke="${OL}" stroke-width="3"/></svg>`,
  gem: `<svg viewBox="0 0 64 64"><path d="M32 6 L54 26 L32 58 L10 26 Z" fill="#59e07a" stroke="#0d5c2a" stroke-width="4" stroke-linejoin="round"/><path d="M32 6 L40 26 L32 58 L24 26 Z" fill="#b6ffcb" opacity=".75"/><path d="M10 26 h44" stroke="#0d5c2a" stroke-width="3" opacity=".5"/></svg>`,
  skull: `<svg viewBox="0 0 64 64"><path d="M32 8 c14 0 22 9 22 21 0 8 -4 12 -6 14 v9 h-32 v-9 c-2 -2 -6 -6 -6 -14 0 -12 8 -21 22 -21 Z" fill="#f5f2ea" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><circle cx="23" cy="30" r="5.5" fill="${OL}"/><circle cx="41" cy="30" r="5.5" fill="${OL}"/><path d="M28 42 h8 l-4 6 z" fill="${OL}"/><path d="M25 50 v6 M32 50 v6 M39 50 v6" stroke="${OL}" stroke-width="3"/></svg>`,
  star: `<svg viewBox="0 0 32 32"><path d="M16 2 l4.3 9 10 1.3 -7.3 6.9 1.9 9.9 -8.9 -4.9 -8.9 4.9 1.9 -9.9 -7.3 -6.9 10 -1.3 z" fill="#ffd23f" stroke="#8a5a00" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
  starOff: `<svg viewBox="0 0 32 32"><path d="M16 2 l4.3 9 10 1.3 -7.3 6.9 1.9 9.9 -8.9 -4.9 -8.9 4.9 1.9 -9.9 -7.3 -6.9 10 -1.3 z" fill="#cdbfa4" stroke="#8a7a60" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
  chest: `<svg viewBox="0 0 64 64"><rect x="8" y="26" width="48" height="28" rx="5" fill="#b5713a" stroke="${OL}" stroke-width="4"/><path d="M8 30 c0 -10 10 -16 24 -16 s24 6 24 16" fill="#d68d4c" stroke="${OL}" stroke-width="4"/><rect x="27" y="30" width="10" height="12" rx="2" fill="#ffd23f" stroke="${OL}" stroke-width="3"/><path d="M12 48 h40" stroke="#8a4a1e" stroke-width="3" opacity=".6"/></svg>`,
  shop: `<svg viewBox="0 0 64 64"><path d="M8 24 L16 12 H48 L56 24 Z" fill="#7a5ae0" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><rect x="12" y="24" width="40" height="28" rx="3" fill="#f2e2c0" stroke="${OL}" stroke-width="4"/><rect x="24" y="34" width="16" height="18" rx="2" fill="#8a5a2b" stroke="${OL}" stroke-width="3"/><circle cx="40" cy="43" r="2.5" fill="#ffd23f"/><path d="M8 24 h48" stroke="${OL}" stroke-width="4"/></svg>`,
  armor: `<svg viewBox="0 0 64 64"><path d="M32 4 L54 12 V32 C54 46 44 54 32 60 C20 54 10 46 10 32 V12 Z" fill="#cfd9e6" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M32 4 L54 12 V32 C54 46 44 54 32 60 Z" fill="#b3c1d3"/><path d="M32 16 V50" stroke="${OL}" stroke-width="3.4" opacity=".6"/><path d="M20 24 H44" stroke="${OL}" stroke-width="3.4" opacity=".6"/><circle cx="32" cy="24" r="4" fill="#ffd23f" stroke="${OL}" stroke-width="2"/></svg>`,
  general: `<svg viewBox="0 0 64 64"><path d="M14 58 c0 -12 8 -20 18 -20 s18 8 18 20 Z" fill="#3f8f42" stroke="${OL}" stroke-width="4"/><circle cx="32" cy="28" r="13" fill="#f6d6a8" stroke="${OL}" stroke-width="4"/><path d="M17 22 c2 -10 28 -10 30 0 l-4 3 c-3 -6 -19 -6 -22 0 Z" fill="#ffd23f" stroke="${OL}" stroke-width="3"/><circle cx="27" cy="27" r="2.2" fill="${OL}"/><circle cx="37" cy="27" r="2.2" fill="${OL}"/><path d="M26 36 c3 3 9 3 12 0" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  book: `<svg viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="4" fill="#b5713a" stroke="${OL}" stroke-width="4"/><rect x="14" y="14" width="36" height="36" rx="2" fill="#f6ead0" stroke="${OL}" stroke-width="2.5"/><path d="M32 14 v36" stroke="${OL}" stroke-width="2.5"/><text x="23" y="40" font-size="20" text-anchor="middle" fill="#5a3d06" font-family="Jua,sans-serif">魏</text><text x="42" y="40" font-size="20" text-anchor="middle" fill="#5a3d06" font-family="Jua,sans-serif">蜀</text></svg>`,
  swords: `<svg viewBox="0 0 64 64"><path d="M10 54 L46 16" stroke="#e9eef7" stroke-width="8" stroke-linecap="round"/><path d="M10 54 L46 16" stroke="${OL}" stroke-width="2" opacity=".4"/><path d="M18 16 L54 54" stroke="#c3ccdd" stroke-width="8" stroke-linecap="round"/><rect x="6" y="49" width="12" height="8" rx="3" transform="rotate(-45 12 53)" fill="#c98a2e" stroke="${OL}" stroke-width="2"/><rect x="46" y="49" width="12" height="8" rx="3" transform="rotate(45 52 53)" fill="#c98a2e" stroke="${OL}" stroke-width="2"/></svg>`,

  /* ---- 무기 12종 ---- */
  cheongryong: `<svg viewBox="0 0 64 64"><path d="M16 58 L40 22" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M16 58 L40 22" stroke="#8a5a2b" stroke-width="6.5" stroke-linecap="round"/><path d="M16 58 l-5 5" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><path d="M40 2 C64 10 64 40 42 54 C56 36 52 14 40 2 Z" fill="#4fd47a" stroke="${OL}" stroke-width="3.4" stroke-linejoin="round"/><path d="M49 16 c7 8 6 20 0 28" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="44" cy="10" r="3" fill="#ffd23f" stroke="${OL}" stroke-width="1.5"/></svg>`,
  jangpal: `<svg viewBox="0 0 64 64"><path d="M14 56 L38 24" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M14 56 L38 24" stroke="#8f3b2a" stroke-width="6" stroke-linecap="round"/><path d="M38 26 c10 -4 3 -14 12 -17 c-1 8 8 11 11 7 c-3 11 -13 16 -23 15 Z" fill="#e4ebf5" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><path d="M35 30 l8 -8" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><path d="M14 56 l-4 4" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/></svg>`,
  ssangcheol: `<svg viewBox="0 0 64 64"><g stroke-linecap="round"><path d="M12 52 L44 20" stroke="${OL}" stroke-width="9"/><path d="M12 52 L44 20" stroke="#7d5a3a" stroke-width="5.5"/><path d="M52 52 L20 20" stroke="${OL}" stroke-width="9"/><path d="M52 52 L20 20" stroke="#7d5a3a" stroke-width="5.5"/></g><path d="M43 12 c7 2 9 8 6 13 c-4 -3 -6 -8 -6 -13 Z" fill="#d7dee9" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M21 12 c-7 2 -9 8 -6 13 c4 -3 6 -8 6 -13 Z" fill="#d7dee9" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="4" fill="#ffd23f" stroke="${OL}" stroke-width="2"/></svg>`,
  cheonggang: `<svg viewBox="0 0 64 64"><path d="M32 4 L38 14 V42 H26 V14 Z" fill="#9fe4ff" stroke="${OL}" stroke-width="3.4" stroke-linejoin="round"/><path d="M32 6 V42" stroke="#ffffff" stroke-width="2" opacity=".8"/><rect x="20" y="42" width="24" height="6" rx="3" fill="#ffd23f" stroke="${OL}" stroke-width="3"/><rect x="29" y="48" width="6" height="12" rx="3" fill="#6b4a2a" stroke="${OL}" stroke-width="3"/><circle cx="32" cy="60" r="3" fill="#ffd23f" stroke="${OL}" stroke-width="2"/></svg>`,
  jaung: `<svg viewBox="0 0 64 64"><path d="M16 52 L40 10 l6 4 L22 56 Z" fill="#dfe7f2" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><path d="M48 52 L24 10 l-6 4 L42 56 Z" fill="#c3d3e6" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><circle cx="32" cy="34" r="4" fill="#69c7ff" stroke="${OL}" stroke-width="2"/><path d="M12 54 h16 M36 54 h16" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></svg>`,
  gojeong: `<svg viewBox="0 0 64 64"><path d="M12 56 C20 30 34 22 50 16" stroke="${OL}" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M12 56 C20 30 34 22 50 16" stroke="#c3ccdd" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M50 14 c5 -6 10 -2 8 4 c-3 -2 -6 -1 -8 -4 Z" fill="#ff8a3d" stroke="${OL}" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 56 l-2 4" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><path d="M22 44 c-4 6 -8 8 -12 10 c6 1 10 -2 12 -10 Z" fill="#ff8a3d" stroke="${OL}" stroke-width="2.4"/></svg>`,
  bangcheon: `<svg viewBox="0 0 64 64"><path d="M16 56 L40 20" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M16 56 L40 20" stroke="#8f3b2a" stroke-width="6" stroke-linecap="round"/><path d="M40 20 l10 -14" stroke="#e8402e" stroke-width="5" stroke-linecap="round"/><path d="M38 12 c12 3 18 14 12 24 c-2 -12 -6 -18 -12 -24 Z" fill="#ffb020" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><path d="M16 56 l-3 3" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><circle cx="45" cy="16" r="3" fill="#ffd23f" stroke="${OL}" stroke-width="1.6"/></svg>`,
  sugeuk: `<svg viewBox="0 0 64 64"><g stroke-linecap="round"><path d="M14 52 L46 24" stroke="${OL}" stroke-width="8"/><path d="M14 52 L46 24" stroke="#c9a24a" stroke-width="5"/><path d="M50 52 L18 24" stroke="${OL}" stroke-width="8"/><path d="M50 52 L18 24" stroke="#c9a24a" stroke-width="5"/></g><path d="M46 14 c8 0 12 6 9 12 c-5 -3 -8 -7 -9 -12 Z" fill="#e7eef8" stroke="${OL}" stroke-width="2.8" stroke-linejoin="round"/><path d="M18 14 c-8 0 -12 6 -9 12 c5 -3 8 -7 9 -12 Z" fill="#e7eef8" stroke="${OL}" stroke-width="2.8" stroke-linejoin="round"/><circle cx="32" cy="38" r="4" fill="#ff5f45" stroke="${OL}" stroke-width="2"/></svg>`,
  cheolsae: `<svg viewBox="0 0 64 64"><g fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"><path d="M12 20 c8 -8 16 8 24 0 c8 -8 16 8 16 6"/></g><g fill="none" stroke="#a9b8cc" stroke-width="3.4" stroke-linecap="round"><path d="M12 20 c8 -8 16 8 24 0 c8 -8 16 8 16 6"/></g><circle cx="14" cy="42" r="6" fill="#cfd8e6" stroke="${OL}" stroke-width="3"/><circle cx="30" cy="42" r="6" fill="#cfd8e6" stroke="${OL}" stroke-width="3"/><circle cx="46" cy="42" r="6" fill="#cfd8e6" stroke="${OL}" stroke-width="3"/><circle cx="38" cy="56" r="5" fill="#9fb0c8" stroke="${OL}" stroke-width="3"/></svg>`,
  daebu: `<svg viewBox="0 0 64 64"><path d="M26 58 L36 22" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M26 58 L36 22" stroke="#8a5a2b" stroke-width="5.5" stroke-linecap="round"/><path d="M30 24 C14 22 10 4 26 2 C40 0 50 8 50 20 C46 14 38 13 30 24 Z" fill="#d7dee9" stroke="${OL}" stroke-width="3.4" stroke-linejoin="round"/><path d="M32 22 C24 24 18 20 17 13" stroke="#ffd23f" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>`,
  chilseong: `<svg viewBox="0 0 64 64"><path d="M32 10 L36 18 V46 H28 V18 Z" fill="#d7c2f7" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><rect x="22" y="46" width="20" height="5" rx="2.5" fill="#8a5a2b" stroke="${OL}" stroke-width="2.6"/><rect x="29.5" y="51" width="5" height="9" rx="2.5" fill="#6b4a2a" stroke="${OL}" stroke-width="2.6"/><path d="M14 16 l3 5 -3 5 -3 -5 z M50 26 l3 5 -3 5 -3 -5 z M46 8 l3 5 -3 5 -3 -5 z" fill="#ffd23f" stroke="${OL}" stroke-width="2"/><path d="M40 22 l6 8 -4 2 4 8" stroke="#9b6bff" stroke-width="2.6" fill="none"/></svg>`,
  uicheon: `<svg viewBox="0 0 64 64"><path d="M32 6 L37 16 V40 H27 V16 Z" fill="#ffd0a8" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/><rect x="22" y="40" width="20" height="5" rx="2.5" fill="#e8402e" stroke="${OL}" stroke-width="2.6"/><rect x="29" y="45" width="6" height="12" rx="3" fill="#8a3a1a" stroke="${OL}" stroke-width="2.6"/><path d="M20 34 c-4 4 -6 8 -5 12 c4 -2 7 -6 9 -10 Z" fill="#ff8a3d" stroke="${OL}" stroke-width="2.4"/><path d="M44 34 c4 4 6 8 5 12 c-4 -2 -7 -6 -9 -10 Z" fill="#ff8a3d" stroke="${OL}" stroke-width="2.4"/></svg>`,

  /* ---- 지원 5종 ---- */
  saddle: `<svg viewBox="0 0 64 64"><path d="M12 34 c6 -10 34 -10 40 0 c-2 12 -10 20 -20 20 s-18 -8 -20 -20 Z" fill="#b5713a" stroke="${OL}" stroke-width="3.6" stroke-linejoin="round"/><path d="M18 30 c6 -6 22 -6 28 0" stroke="#ffd23f" stroke-width="4" fill="none"/><path d="M24 44 h16" stroke="#7a4a1e" stroke-width="4" stroke-linecap="round"/><path d="M12 34 c-4 0 -6 4 -4 8 M52 34 c4 0 6 4 4 8" stroke="${OL}" stroke-width="3" fill="none"/></svg>`,
  herb: `<svg viewBox="0 0 64 64"><path d="M32 54 c-2 -14 -10 -22 -20 -24 c10 -4 18 2 20 10 c2 -8 10 -14 20 -10 c-10 2 -18 10 -20 24 Z" fill="#5fc46a" stroke="${OL}" stroke-width="3.4" stroke-linejoin="round"/><path d="M32 54 v-8" stroke="#2f7a36" stroke-width="3"/><rect x="26" y="40" width="12" height="7" rx="3" fill="#e8402e" stroke="${OL}" stroke-width="2.6"/><circle cx="32" cy="14" r="5" fill="#ffd23f" stroke="${OL}" stroke-width="2.6"/></svg>`,
  book2: `<svg viewBox="0 0 64 64"><path d="M12 14 c8 -4 14 -2 20 2 c6 -4 12 -6 20 -2 v36 c-8 -4 -14 -2 -20 2 c-6 -4 -12 -6 -20 -2 Z" fill="#7fc46a" stroke="${OL}" stroke-width="3.6" stroke-linejoin="round"/><path d="M32 16 v36" stroke="${OL}" stroke-width="2.6"/><text x="32" y="40" font-size="17" text-anchor="middle" fill="#2b4a1a" font-family="Jua,sans-serif">兵</text></svg>`,
  paljin: `<svg viewBox="0 0 64 64"><rect x="10" y="14" width="44" height="36" rx="4" fill="#f2e2bd" stroke="${OL}" stroke-width="3.6"/><path d="M10 20 h44 M10 44 h44" stroke="${OL}" stroke-width="2.6" opacity=".45"/><circle cx="32" cy="32" r="9" fill="#fff" stroke="${OL}" stroke-width="2.6"/><path d="M32 23 a4.5 4.5 0 0 1 0 9 a4.5 4.5 0 0 0 0 9 a9 9 0 0 0 0 -18 Z" fill="${OL}"/><circle cx="14" cy="32" r="2.6" fill="#8a5a2b"/><circle cx="50" cy="32" r="2.6" fill="#8a5a2b"/></svg>`,
  gourd: `<svg viewBox="0 0 64 64"><circle cx="32" cy="17" r="9" fill="#f0a13c" stroke="${OL}" stroke-width="3.4"/><circle cx="32" cy="42" r="17" fill="#f0a13c" stroke="${OL}" stroke-width="3.4"/><rect x="29" y="7" width="6" height="6" rx="1.5" fill="#8a5a2b" stroke="${OL}" stroke-width="2"/><rect x="18" y="33" width="28" height="6" rx="3" fill="#e8402e" stroke="${OL}" stroke-width="2.4"/><path d="M24 26 c3 -3 7 -4 10 -3" stroke="#fff3d0" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="27" cy="43" r="2" fill="#c4791f"/></svg>`,
  lock: `<svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="28" rx="7" fill="#93a3bb" stroke="${OL}" stroke-width="4"/><path d="M22 28 v-8 a10 10 0 0 1 20 0 v8" fill="none" stroke="${OL}" stroke-width="4"/><circle cx="32" cy="40" r="3.6" fill="${OL}"/><path d="M32 43 v6" stroke="${OL}" stroke-width="3.6"/></svg>`,
  plus: `<svg viewBox="0 0 64 64"><path d="M32 16 v32 M16 32 h32" stroke="#9fb0c8" stroke-width="9" stroke-linecap="round"/></svg>`,
  /* ---- [v59] D44 UI용 추가 아이콘 ---- */
  helmet: `<svg viewBox="0 0 64 64"><path d="M10 38 C10 20 20 10 32 10 C44 10 54 20 54 38 L54 46 H10 Z" fill="#cfe0f5" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M32 10 V46" stroke="${OL}" stroke-width="3" opacity=".5"/><rect x="8" y="44" width="48" height="8" rx="3" fill="#4D96FF" stroke="${OL}" stroke-width="3.4"/><path d="M32 4 c6 0 9 4 8 9 c-4 -2 -8 -2 -12 0 c-1 -5 2 -9 4 -9 Z" fill="#FF6B6B" stroke="${OL}" stroke-width="2.8"/></svg>`,
  boots: `<svg viewBox="0 0 64 64"><path d="M20 8 H38 V34 L54 42 C58 44 56 54 50 54 H16 C12 54 10 50 10 46 V34 H20 Z" fill="#a9d2ff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M20 18 H38 M20 28 H38" stroke="${OL}" stroke-width="3" opacity=".55"/><path d="M10 46 H56" stroke="${OL}" stroke-width="3.4"/></svg>`,
  gloves: `<svg viewBox="0 0 64 64"><path d="M20 8 c4 0 6 3 6 7 v10 h3 v-13 c0 -4 5 -4 5 0 v13 h3 v-11 c0 -4 5 -4 5 0 v11 h2 v-7 c0 -4 5 -4 5 0 v18 c0 9 -6 16 -15 16 c-8 0 -14 -5 -15 -13 L15 24 c-2 -4 3 -7 5 -3 Z" fill="#9ff0b0" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><rect x="18" y="46" width="31" height="8" rx="3" fill="#46C94F" stroke="${OL}" stroke-width="3"/></svg>`,
  potion: `<svg viewBox="0 0 64 64"><rect x="26" y="6" width="12" height="8" rx="2" fill="#b5713a" stroke="${OL}" stroke-width="3"/><path d="M24 14 h16 v8 c8 4 12 12 12 20 c0 10 -8 16 -20 16 s-20 -6 -20 -16 c0 -8 4 -16 12 -20 Z" fill="#c8f7ff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M14 40 c8 -4 28 -4 36 0 v2 c0 10 -8 16 -18 16 s-18 -6 -18 -16 Z" fill="#46C94F" stroke="${OL}" stroke-width="3"/></svg>`,
  trophy: `<svg viewBox="0 0 64 64"><path d="M18 8 H46 V24 C46 34 40 40 32 40 C24 40 18 34 18 24 Z" fill="#FFD93D" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M18 12 H8 c0 12 4 18 12 18 M46 12 h10 c0 12 -4 18 -12 18" fill="none" stroke="${OL}" stroke-width="4"/><rect x="28" y="40" width="8" height="10" fill="#FFD93D" stroke="${OL}" stroke-width="3"/><rect x="20" y="50" width="24" height="7" rx="3" fill="#b5713a" stroke="${OL}" stroke-width="3"/></svg>`,
  scroll: `<svg viewBox="0 0 64 64"><path d="M14 12 h36 v40 H14 Z" fill="#fff6e0" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M10 12 c0 -4 4 -6 8 -6 h32 c4 0 4 8 0 8 H14 c-4 0 -4 -2 -4 -2 Z" fill="#e6d2a8" stroke="${OL}" stroke-width="3"/><path d="M22 24 H42 M22 32 H42 M22 40 H34" stroke="${OL}" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="44" r="5" fill="#FF6B6B" stroke="${OL}" stroke-width="2.4"/></svg>`,
  gift: `<svg viewBox="0 0 64 64"><rect x="10" y="26" width="44" height="30" rx="4" fill="#FF6B6B" stroke="${OL}" stroke-width="4"/><rect x="6" y="18" width="52" height="12" rx="3" fill="#4D96FF" stroke="${OL}" stroke-width="4"/><path d="M32 18 V56" stroke="${OL}" stroke-width="4"/><path d="M32 18 c-4 -10 -18 -8 -14 0 M32 18 c4 -10 18 -8 14 0" fill="none" stroke="#FFD93D" stroke-width="4.5" stroke-linecap="round"/></svg>`,
  heart: `<svg viewBox="0 0 64 64"><path d="M32 54 C10 40 6 26 14 18 C21 11 29 14 32 20 C35 14 43 11 50 18 C58 26 54 40 32 54 Z" fill="#FF6B6B" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M20 24 c2 -4 6 -5 9 -3" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  sword: `<svg viewBox="0 0 64 64"><path d="M50 6 L56 12 L28 40 L22 34 Z" fill="#dfe7f2" stroke="${OL}" stroke-width="3.6" stroke-linejoin="round"/><path d="M22 34 L30 42" stroke="${OL}" stroke-width="4"/><path d="M14 42 L22 50 L16 56 L10 48 Z" fill="#FFD93D" stroke="${OL}" stroke-width="3"/><path d="M16 48 L8 56" stroke="${OL}" stroke-width="5" stroke-linecap="round"/></svg>`,
  map: `<svg viewBox="0 0 64 64"><path d="M8 14 L24 8 L40 14 L56 8 V50 L40 56 L24 50 L8 56 Z" fill="#f6e7c4" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M24 8 V50 M40 14 V56" stroke="${OL}" stroke-width="3" opacity=".6"/><path d="M32 24 L36 34 L46 34 L38 40 L41 50 L32 44 L23 50 L26 40 L18 34 L28 34 Z" fill="#FF6B6B" stroke="${OL}" stroke-width="2.6"/></svg>`,
  jade: `<svg viewBox="0 0 64 64"><path d="M32 6 L54 26 L32 58 L10 26 Z" fill="#4fd47a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M32 6 L40 26 L32 58 L24 26 Z" fill="#b6ffcb" opacity=".75"/><path d="M10 26 h44" stroke="${OL}" stroke-width="3" opacity=".5"/><circle cx="32" cy="30" r="4.5" fill="none" stroke="${OL}" stroke-width="2.4"/></svg>`
};

const attrTone = {
  '낙뢰': ['#ffd93d', '#b7791f'],
  '불': ['#ff6b3d', '#c62828'],
  '물': ['#3ea6ff', '#1565c0'],
  '바람': ['#58d68d', '#1e8449'],
  '독성': ['#a45cf0', '#5b2a9e'],
  '물리': ['#dfe6ef', '#77839a']
};
/* [v90] 5대 속성 체계 — 물·불·독성·바람·낙뢰. 배지/테두리 색과 한 글자 표기 */
const ATTR_META = {
  '물':   { cls: 'water',   main: '#3ea6ff', dark: '#1565c0', glyph: '물' },
  '불':   { cls: 'fire',    main: '#ff6b3d', dark: '#c62828', glyph: '불' },
  '독성': { cls: 'poison',  main: '#a45cf0', dark: '#5b2a9e', glyph: '독' },
  '바람': { cls: 'wind',    main: '#58d68d', dark: '#1e8449', glyph: '풍' },
  '낙뢰': { cls: 'thunder', main: '#ffd93d', dark: '#b7791f', glyph: '雷' },
  /* [v91] 비속성 보조 아이템(명마 안장·손자병법 등) — 은은한 중립 실버 바 */
  '물리': { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' },
  '자연': { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' },
  '지략': { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' },
  '진법': { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' },
  '자석': { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' }
};
/* [v103] 스킬·속성 탄환 색표 (설계서 §3.2) — 속성별 주색·코어·명중 이펙트 */
const ATTR_GLOW = {
  '낙뢰': { main: '#FFD93D', core: '#FFF8D0' },
  '불':   { main: '#FF6B3D', core: '#FFF1D6' },
  '물':   { main: '#3EA6FF', core: '#EAF7FF' },
  '독성': { main: '#A45CF0', core: '#F3EAFF' },
  '바람': { main: '#58D68D', core: '#EFFFF4' },
  '물리': { main: '#FFE9A8', core: '#FFF8E2' }
};

/* ---------------------- 데이터 ---------------------- */
/* [D51] 변형 보물 8종 — 별도 보조 무기가 아니라 내 장수 기본 공격 자체에 누적 중첩된다.
   카드/UI 문구는 D51 정의로 통일(구버전 문구 폐기). 아이콘은 assets/weapons/ WebP. */
const VARIANT_MAX_SLOTS = 9;   // [v90] 변형 보물 9종(독안개 추가) 전부 보유 가능 (HUD는 최소 5칸, 보유 수만큼 확장 표시)
const VARIANTS = [
  { id: 'jaung',       name: '자웅일대검', tag: '전방 쌍발', attr: '바람', tone: 'blue',   icon: 'assets/weapons/jaung.webp?v=93',       max: 3, excl: [],               desc: '주무기 전방 발사 줄 수 +1 (중첩 시 2줄→3줄→4줄)' },
  { id: 'bangcheon',   name: '방천화극',   tag: '다중 연사', attr: '불',   tone: 'green',  icon: 'assets/weapons/bangcheon.webp?v=93',   max: 4, excl: [],               desc: '한 번 공격 시 연속 발사 횟수 +1 (멀티샷)' },
  { id: 'samcheom',    name: '삼첨도',     tag: '사선 발사', attr: '바람', tone: 'blue',   icon: 'assets/weapons/samcheom.webp?v=93',    max: 2, excl: [],               desc: '주무기 좌우 대각선(+30°/-30°)에 1발씩 추가 (자웅일대검 줄 수와 무관, 중첩 시 ±60°도 1발씩)' },
  { id: 'jangpal',     name: '장팔사모',   tag: '도탄 중독', attr: '독성', tone: 'blue',   icon: 'assets/weapons/jangpal.webp?v=93',     max: 3, excl: ['장비', '마초', '조인'],         desc: '내 주무기가 적 명중 시 옆 적으로 튕김 (도탄 명중 적 3초 중독 · 장비·마초·조인 제외, 중첩 시 튕김 횟수↑)' },
  { id: 'cheonggang',  name: '청강검',     tag: '관통',      attr: '물',   tone: 'blue',   icon: 'assets/weapons/cheonggang.webp?v=93',  max: 3, excl: [],               desc: '내 주무기가 적을 뚫고 뒤 적까지 관통' },
  { id: 'chilseong',   name: '칠성보도',   tag: '벽 반사',   attr: '물',   tone: 'purple', icon: 'assets/weapons/chilseong.webp?v=93',   max: 2, excl: ['장료', '서황', '조운', '여몽', '하후돈', '장합'], desc: '내 주무기가 좌우·상단 화면 경계에서 반사 (장팔사모 도탄과 연동)' },
  { id: 'uicheon',     name: '의천검',     tag: '신속 연타', attr: '불',   tone: 'gold',   icon: 'assets/weapons/uicheon.webp?v=93',     max: 4, excl: [],               desc: '공격 속도 대폭 상승 (중첩 시 레이저처럼 연속 사출)' },
  { id: 'cheongryong', name: '청룡언월도', tag: '충격 파동', attr: '낙뢰', tone: 'green',  icon: 'assets/weapons/cheongryong.webp?v=93', max: 3, excl: ['관우', '위연', '감녕'],         desc: '적 명중 시 주변 범위 폭발 파동 추가 (관우·위연·감녕 제외)' },
  { id: 'dokangae',    name: '독안개',     tag: '독 장판',   attr: '독성', tone: 'purple', icon: 'assets/weapons/dokangae.webp?v=93',    max: 2, excl: [],               desc: '공격 명중 지점에 2.6초간 독안개 장판(최대 4개) — 범위 내 적에게 0.5초마다 공격력 14% 독 피해(총 70%)' }
];
const VARIANT_MAP = Object.fromEntries(VARIANTS.map((v) => [v.id, v]));
const SUPPORTS = [
  { id: 'saddle', name: '명마 안장', owner: '일반', icon: 'assets/weapons/saddle.webp?v=93', attr: '물리', desc: '이동 속도가 빨라진다' },
  { id: 'herb', name: '화타의 약초', owner: '화타의 것', icon: 'assets/weapons/herb.webp?v=93', attr: '자연', desc: '최대 체력 증가와 회복' },
  { id: 'book', name: '손자병법', owner: '손무의 것', icon: 'assets/weapons/book2.webp?v=93', attr: '지략', desc: '경험치 획득 증가' },
  { id: 'paljin', name: '팔진도', owner: '진법', icon: 'assets/weapons/paljin.webp?v=93', attr: '진법', desc: '피격을 15% 확률로 흘린다' },
  { id: 'gourd', name: '표주박', owner: '술법사의 것', icon: 'assets/weapons/gourd.webp?v=93', attr: '자석', desc: '경험치 자석 범위 증가' }
];
const SUPPORT_MAP = Object.fromEntries(SUPPORTS.map((s) => [s.id, s]));
/* 장수 고유 기본 공격(D39). D51 변형 8종은 이 기본 공격 자체에 누적 중첩된다. */
const GENERALS = [
  { name: '관우', img: 'guanyu', base: { name: '청룡언월도', attack: '청룡 구슬', kind: 'homing', attr: '낙뢰', desc: '청록빛 구형 에너지볼이 적을 추적한다' }, passiveName: '청룡의 가호 · 무력97 통솔93', passiveEff: '약점 피해 +20% · 부장 관평(업적 해금)', passive: 'atk' },
  { name: '장비', img: 'zhangfei', base: { name: '장팔사모', attack: '도탄 창', kind: 'bounce', attr: '독성', desc: '적을 맞추면 튕겨 다른 적에게 가는 도탄 창' }, passiveName: '호통 · 무력98 통솔80', passiveEff: '적을 밀쳐낸다 · 부장 장포(업적 해금)', passive: 'knock' },
  { name: '손책', img: 'sunce', base: { name: '고정도', attack: '확률 폭발', kind: 'trail', attr: '불', desc: '지나간 자리에 불꽃이 남는다' }, passiveName: '소패왕 · 무력92 통솔91', passiveEff: '불 피해 +20% · 부장 주유(업적 해금)', passive: 'fire' },
  { name: '태사자', img: 'taishici', base: { name: '활', attack: '멀티샷', kind: 'fan', attr: '바람', desc: '7갈래 부채꼴 멀티샷' }, passiveName: '신궁 · 무력93 통솔76', passiveEff: '이동 속도 +12% · 부장 슬롯(업적 해금)', passive: 'spd' },
  { name: '장료', img: 'zhangliao', base: { name: '장료지제', attack: '직선 돌파/연타', kind: 'laser', attr: '물', desc: '곧게 뻗는 직선 돌파/연타' }, passiveName: '돌격 · 무력92 통솔94', passiveEff: '경험치 +15% · 부장 이전(업적 해금)', passive: 'exp' },
  { name: '서황', img: 'xuhuang', base: { name: '대부', attack: '부채꼴 베기', kind: 'boomerang', attr: '바람', desc: '돌아오는 도끼 부메랑' }, passiveName: '엄정 · 무력90 통솔88', passiveEff: '레벨업 시 체력 회복 · 부장 슬롯(업적 해금)', passive: 'heal' },
  /* [v77] 추가 12장수 — 2026-12-19 편입, 18명 체제(촉 6 · 오 6 · 위 6). 순서는 generals_data.js RAW_GENERALS와 같다 */
  { name: '조운', img: 'zhaoyun', base: { name: '용담창', attack: '관통 창', kind: 'laser', attr: '물', desc: '곧게 뻗는 창으로 앞줄을 꿰뚫는다' }, passiveName: '백룡의 기세 · 무력96 통솔91', passiveEff: '이동 속도 +12%', passive: 'spd' },
  { name: '황충', img: 'huangzhong', base: { name: '천석궁', attack: '노 연사', kind: 'fan', attr: '바람', desc: '한 번에 여러 발의 화살을 부채꼴로 발사한다' }, passiveName: '노장의 명중 · 무력93 통솔82', passiveEff: '약점 피해 +20%', passive: 'atk' },
  { name: '마초', img: 'machao', base: { name: '호담창', attack: '도탄 장창', kind: 'bounce', attr: '낙뢰', desc: '적을 맞히면 튕겨 다른 적에게 가는 장창' }, passiveName: '서량의 철기 · 무력97 통솔88', passiveEff: '적을 밀쳐낸다', passive: 'knock' },
  { name: '위연', img: 'weiyan', base: { name: '파군도', attack: '뇌전 구슬', kind: 'homing', attr: '낙뢰', desc: '보랏빛 번개 구슬이 적을 추적한다' }, passiveName: '반골의 칼날 · 무력92 통솔80', passiveEff: '약점 피해 +20%', passive: 'atk' },
  { name: '주유', img: 'zhouyu', base: { name: '화운선', attack: '화공 불길', kind: 'trail', attr: '불', desc: '지나간 자리에 불길이 남는다' }, passiveName: '적벽의 화공 · 무력70 통솔97', passiveEff: '불 피해 +20%', passive: 'fire' },
  { name: '육손', img: 'luxun', base: { name: '화공검', attack: '불길 연쇄', kind: 'trail', attr: '불', desc: '지나간 자리에 불길이 남는다' }, passiveName: '이릉의 불길 · 무력68 통솔95', passiveEff: '불 피해 +20%', passive: 'fire' },
  { name: '여몽', img: 'lumeng', base: { name: '설랑도', attack: '회전 도', kind: 'boomerang', attr: '물', desc: '돌아오는 큰 칼' }, passiveName: '손권의 권학 · 무력84 통솔92', passiveEff: '경험치 +15%', passive: 'exp' },
  { name: '감녕', img: 'ganning', base: { name: '금범도', attack: '벽해 구슬', kind: 'homing', attr: '물', desc: '물빛 구슬이 적을 추적한다' }, passiveName: '백기겁조 · 무력94 통솔86', passiveEff: '이동 속도 +12%', passive: 'spd' },
  { name: '하후돈', img: 'xiahoudun', base: { name: '노호도', attack: '회전 대도', kind: 'boomerang', attr: '불', desc: '돌아오는 큰 칼' }, passiveName: '독안의 투지 · 무력90 통솔89', passiveEff: '레벨업 시 체력 회복', passive: 'heal' },
  { name: '하후연', img: 'xiahouyuan', base: { name: '천리궁', attack: '원거리 연사', kind: 'fan', attr: '바람', desc: '한 번에 여러 발의 화살을 부채꼴로 발사한다' }, passiveName: '정서의 대응 · 무력88 통솔86', passiveEff: '레벨업 시 체력 회복', passive: 'heal' },
  { name: '장합', img: 'zhanghe', base: { name: '철기창', attack: '직선 돌파', kind: 'laser', attr: '물', desc: '곧게 뻗는 창으로 앞줄을 꿰뚫는다' }, passiveName: '준예의 판단 · 무력91 통솔89', passiveEff: '경험치 +15%', passive: 'exp' },
  { name: '조인', img: 'caoren', base: { name: '철벽도', attack: '도탄 대도', kind: 'bounce', attr: '물', desc: '적을 맞히면 튕겨 다른 적에게 가는 큰 칼' }, passiveName: '철벽의 수비 · 무력87 통솔90', passiveEff: '적을 밀쳐낸다', passive: 'knock' }
];
/* [v75] 속성 유물 3종(보류 유물) — assets/weapons/relic_{taiping,hwagong,baeguseon}.webp */
const RELICS = [
  { id: 'taiping', name: '태평요술서', attr: '낙뢰', img: 'relicTaiping', icon: 'assets/weapons/relic_taiping.webp?v=93', max: 3, desc: '태평요술서 — 낙뢰 속성 부여 · 낙뢰 피해 강화' },
  { id: 'hwagong', name: '화공서', attr: '불', img: 'relicHwagong', icon: 'assets/weapons/relic_hwagong.webp?v=93', max: 3, desc: '화공서 — 불 속성 부여 · 불 피해 강화' },
  { id: 'baeguseon', name: '백우선', attr: '바람', img: 'relicBaeguseon', icon: 'assets/weapons/relic_baeguseon.webp?v=93', max: 3, desc: '백우선 — 바람 속성 부여 · 바람 피해 강화' }
];
const RELIC_MAP = Object.fromEntries(RELICS.map((r) => [r.id, r]));
/* [v75] 부장 3인 — 오소리 님 지시로 조운·황충 대신 관평·장포·전위로 교체(2026-12-19 2e8780f 데이터 확정).
   에셋은 assets/adjutants/{guanping,zhangbao_jr,dianwei} */
const ADJUTANT_SPRITE_KEY = { guanping: 'adjGuanping', zhangbao_jr: 'adjZhangbao', dianwei: 'adjDianwei' };
/* [v76] 부장 도감 표시 문구 정리 — 내부 검토용 메타 문구([제안]·[조건 확인 필요]·[확정 D26] 등)는 화면에 내보내지 않는다. */
function cleanAdjutantText(s) {
  return String(s == null ? '' : s)
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s*\([^)]*확인 필요[^)]*\)/g, '')
    .replace(/\s*\([^)]*스펙 확인 중[^)]*\)?/g, '')
    .replace(/\s+([.,])/g, '$1')
    .replace(/\s*[·\-]\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
const ADJUTANT_CODEX = (function () {
  const waList = (WA && WA.adjutants && WA.adjutants.candidates) ? WA.adjutants.candidates : [];
  if (waList.length) {
    return waList.map((a) => ({
      name: a.name, img: ADJUTANT_SPRITE_KEY[a.id] || null, team: a.team || '',
      role: cleanAdjutantText(a.role || ''), weapon: a.weapon || '', relatedTo: a.relatedTo || '',
      unlockText: cleanAdjutantText((a.unlock && a.unlock.screenText) || '업적 해금')
    }));
  }
  return [
    { name: '관평', img: 'adjGuanping', team: '촉', role: '관우의 아들', weapon: '미정', relatedTo: '관우', unlockText: '업적 해금' },
    { name: '장포', img: 'adjZhangbao', team: '촉', role: '장비의 아들', weapon: '미정', relatedTo: '장비', unlockText: '업적 해금' },
    { name: '전위', img: 'adjDianwei', team: '위', role: '쌍철극 부메랑, 광역', weapon: '쌍철극', relatedTo: '조조', unlockText: '진행 보상' }
  ];
})();
function adjutantInfo(name) {
  const ui = ADJUTANT_CODEX.find((a) => a.name === name);
  const wa = (WA && WA.adjutants && WA.adjutants.candidateByName) ? WA.adjutants.candidateByName[name] : null;
  if (!ui && !wa) return null;
  const base = wa ? Object.assign({}, wa) : {};
  if (!wa) { base.unlock = {}; base.courtesy = ''; }
  if (ui) {
    base.name = ui.name; base.team = ui.team || base.team; base.courtesy = base.courtesy || '';
    base.weapon = base.weapon || ui.weapon || ''; base.role = base.role || ui.role || ''; base.img = ui.img; base.relation = ui.relatedTo || '';
    if (!base.unlock) base.unlock = {};
    if (!base.unlock.screenText) base.unlock.screenText = ui.unlockText;
  }
  /* [v76] 표시 문구에서 메타 표기 제거 */
  base.role = cleanAdjutantText(base.role || '');
  if (base.weaponNote) base.weaponNote = cleanAdjutantText(base.weaponNote);
  if (base.unlock) base.unlock.screenText = cleanAdjutantText(base.unlock.screenText || '');
  return base;
}
/* [v73] 데이터 모듈 연동 — 스테이지 QA ?stage=1-2|1-3|2-1 이면 story_dialogues·boss_patterns의 보스 편성/체력을 쓴다 (기본 1-1은 기존 값 그대로)
   [v75] 2부 여포전·3부 관도대전(2-2·3-1·3-2)을 part2_guandu_data.js 에서 이어 읽고, 로비에서 해금된 구간을 골라 출진한다 */
const STAGE_ALIAS_ALL = {
  dongtak: '2-1', '동탁전': '2-1',
  yeopo: '2-2', '여포전': '2-2', habi: '2-2', '하비': '2-2', '하비성': '2-2',
  baima: '3-1', '백마': '3-1', yeonjin: '3-1', '연진': '3-1', '백마연진': '3-1',
  guandu: '3-2', '관도': '3-2', '관도대전': '3-2', oso: '3-2', '오소': '3-2', '관도결전': '3-2'
};
function normStageId(id) {
  if (id == null) return null;
  const k = String(id).trim();
  if (!k) return null;
  if (STAGE_ALIAS_ALL[k]) return STAGE_ALIAS_ALL[k];
  const kl = k.toLowerCase();
  if (STAGE_ALIAS_ALL[kl]) return STAGE_ALIAS_ALL[kl];
  if (STORY && STORY.stages && STORY.stages[k]) return k;
  if (P2 && P2.stages && P2.stages[k]) return k;
  return null;
}
function stageDefOf(id) {
  const k = normStageId(id) || '1-1';
  if (STORY && STORY.stage) { const s = STORY.stage(k); if (s) return s; }
  if (P2 && P2.stage) { const s = P2.stage(k); if (s) return s; }
  return null;
}
const STAGE_ORDER = (function () {
  const ids = [];
  if (STORY && STORY.stages) Object.keys(STORY.stages).forEach((k) => { if (ids.indexOf(k) < 0) ids.push(k); });
  if (P2 && P2.stages) Object.keys(P2.stages).forEach((k) => { if (ids.indexOf(k) < 0) ids.push(k); });
  ids.sort((a, b) => { const da = stageDefOf(a), db = stageDefOf(b); return ((da && da.order) || 99) - ((db && db.order) || 99); });
  return ids;
})();
const URL_STAGE = normStageId(new URLSearchParams(location.search).get('stage'));
/* QA: ?freeze=aimLine|chargeBand|groundCircle|castCircle|muzzleFlash — 그 예고가 뜨는 순간 화면을 멈춰 확인한다 */
const QA_FREEZE = (new URLSearchParams(location.search).get('freeze') || '').toLowerCase();
/* [v88] QA: ?variants=jangpal:1,chilseong:1 — 검증용 변형 중첩을 메모리에서만 부여한다(저장하지 않음) */
const QA_VARIANTS = (function () {
  const raw = new URLSearchParams(location.search).get('variants');
  const out = {};
  if (!raw) return out;
  raw.split(',').forEach((pair) => {
    const kv = pair.split(':');
    const id = kv[0].trim(), n = parseInt(kv[1] || '1', 10) || 1;
    if (VARIANT_MAP[id]) out[id] = Math.max(1, Math.min(VARIANT_MAP[id].max, n));
  });
  return out;
})();
let ACTIVE_STAGE = URL_STAGE || '1-1';
let STAGE_DATA = null, BOSSES = null, WAVE_DATA = null, WAVE_COUNT = null, WAVE_INTERVAL = null, ENEMY_HP = null;
function applyStage(id) {
  const k = normStageId(id) || '1-1';
  ACTIVE_STAGE = k;
  STAGE_DATA = stageDefOf(k);
  const fallback = { 5: { name: '정원지', hp: 16000 }, 10: { name: '배원소', hp: 32000 }, 15: { name: '장만성', hp: 60000 } };   // [v103] 보스 HP 16,000 / 32,000 / 60,000 — 보스전 30~50초 목표
  if (!STAGE_DATA || !STAGE_DATA.bossWaves || k === '1-1') {
    BOSSES = fallback;
  } else {
    const out = {};
    [5, 10, 15].forEach((w) => {
      const nm = STAGE_DATA.bossWaves[w] || fallback[w].name;
      const spec = (BP && BP.bosses && BP.bosses[nm]) || (P2 && P2.patterns ? P2.patterns[nm] : null);
      out[w] = { name: nm, hp: (spec && spec.hp) || fallback[w].hp };
    });
    BOSSES = out;
  }
  /* [v73] waves_data.js — QA 스테이지(1-2·1-3·2-1)는 물결별 출현 수·간격·체력(.hp.code)을 모듈에서 읽는다. 기본 1-1은 기존 코드 값 그대로 */
  WAVE_DATA = (k !== '1-1' && WV && WV.stage) ? ((WV.stage(k) || {}).waves || null) : null;
  WAVE_COUNT = ((WAVE_DATA && WAVE_DATA.length === 15) ? WAVE_DATA.map((w) => w.spawnCount) : WAVE_COUNT_FB).slice();
  WAVE_INTERVAL = ((WAVE_DATA && WAVE_DATA.length === 15) ? WAVE_DATA.map((w) => w.spawnInterval) : WAVE_INTERVAL_FB).slice();
  ENEMY_HP = (WAVE_DATA && WAVE_DATA.length === 15) ? WAVE_DATA.map((w) => (w.hp && w.hp.code) || 1000) : ENEMY_HP_FB;
  /* [v88] 시작 스킬 1개 지급에 맞춰 초반 1~3웨이브 스폰 수·밀도를 축소한다 (1-1: 20/20/44 → 13/14/30, 0.38/0.55/0.38 → 0.46/0.64/0.44초) */
  // [v90] 1-1 폴백 값은 안 C 최종 스폰 수·간격을 직접 넣었으므로 데이터 모듈 스테이지에만 초반 축소 배율을 적용한다
  if (WAVE_DATA) for (let i = 0; i < 3 && i < WAVE_COUNT.length; i++) {
    WAVE_COUNT[i] = Math.max(1, Math.round(WAVE_COUNT[i] * EARLY_COUNT_SCALE[i]));
    WAVE_INTERVAL[i] = +(WAVE_INTERVAL[i] * EARLY_INTERVAL_SCALE[i]).toFixed(2);
  }
  return STAGE_DATA;
}
// [v88] 초반 스폰 수·밀도 축소 배율 (웨이브 1~3) — 데이터 모듈 스테이지에도 동일 적용
const EARLY_COUNT_SCALE = [0.65, 0.70, 0.68];
const EARLY_INTERVAL_SCALE = [1.21, 1.16, 1.16];
// [v94b] 성장 곡선 — 한 판(15웨이브) 레벨업 8~10회(최종 Lv.9~11) 페이스: 초반 1분 2~3회, 중반(W4~W10) +4~5회, 후반(W11~W15) +2~3회.
// [v88] 커브(8·20·38·60…)는 W1~W3 54처치(108exp)에 이미 Lv.4 → 0:24 W4에서 Lv.5가 되는 과속이었다. 초반 요구량을 올리고 후반을 완만하게 폈다(보석 2exp·보스 60exp 유지).
// [v96] 최대 레벨 Lv.15 — 시작 스킬 선택 1회 + 레벨업 14회(Lv.2~15) = 총 선택 15회. EXP_NEED는 Lv.1→15 구간 14개 값.
// [v97] 레벨업 페이스 재조정 — "웨이브당 약 1레벨업": W1 진입 Lv.1 → Wk 진입 Lv.k → W15 진입 Lv.15(MAX).
//   · 웨이브별 일반몹 보석 경험치 WAVE_GEM_EXP[v]를 v=5부터 ×1.55씩 키우고(보스 보석 60 유지),
//     EXP_NEED 누적 문턱 C_k를 그 웨이브 최대 드롭 누적 A_k의 65%로 잡는다(C_{k+1}=1.55·C_k).
//   · 그러면 회수율 r(실제로 모은 경험치/해당 웨이브까지 최대 드롭)이 65%≤r≤100% 구간 어디에 있어도
//     r·A_k ∈ [C_k, C_{k+1}) 이므로 각 웨이브 진입 시 정확히 Lv.k가 된다(100% 전량 회수도 Lv.k 유지, 65% 정지 플레이어도 Lv.k).
//   · 초반 W1~W4는 A 성장률이 1.55배보다 낮아(W4→W5 ×1.44) 문턱을 직접 잡았다: C2=24, C3=48, C4=86, C5=118 (1-1 실측 회수 94%~82% 구간에서 W2 Lv.2 … W5 Lv.5).
const MAX_LEVEL = 15;
// [v99] v99 확정 설계 — EXP_NEED 누적 문턱 C2~C15 = 16·40·68·106·190·295·457·708·1097·1700·2635·4084·6330·9812
//   100% 자동 흡수 기준: W5 진입 Lv.5 · W10 진입 Lv.10 · W15 진입 Lv.15 (70·85·100% 모두 동일)
const EXP_NEED = [16, 24, 28, 38, 84, 105, 162, 251, 389, 603, 935, 1449, 2246, 3482];   // 누적 9812(Lv.15) — 마지막 3482는 Lv.14→15
// [v97] 웨이브별 일반몹 보석 경험치(1-1 기준 15웨이브). 보스 보석은 60 고정.
//   W1~W4=2 → W5 3.64 → … → W14 143.33 (×1.55/웨이브). W15는 상한 Lv.15 도달 후라 값 무관(연속값 유지).
// [v100] 웨이브 재설계 — EXP_NEED(합 9,812) 유지, 100% 자동 흡수 기준 W5=Lv.5 · W10=Lv.10 · W15=Lv.15 앵커 100% 일치(85% 회수까지 동일)
// [v102] 웨이브별 보석 경험치 재산출(646마리 편성) — 누적 문턱 W5 진입 Lv.5(106) · W10 진입 Lv.10(1,097) · W15 진입 Lv.15(9,812) 앵커 유지, 첫 레벨업(W1 16번째 처치) 15초 내외
const WAVE_GEM_EXP = [1.091, 1.273, 0.857, 0.968, 1.097, 2.105, 3.000, 4.348, 10.354, 17.279, 24.000, 30.357, 36.066, 44.635, 0.500];
// 웨이브별 난이도 곡선(W1~W15): 스폰 수 · 스폰 간격(초) · 일반몹 기본 HP
// [v93] 1-1 난이도 곡선 — W1~W3 1방 파워 판타지, W4부터 체력·컷 단계 상승 (《탕탕에이스》 벤치마크 §1)
// [v100] 1-1 편성 — 일반 적 303마리(졸병 219 · 궁수 36 · 돌진병 31 · 방패 정예 17) + 보스 3 · W1~W4 15/16/19/20(70)로 초반 시간 확보(설계 §2.1)
// [v102] 600킬대 페이스 — 일반 적 646마리(졸병 477 · 궁수 78 · 돌진병 74 · 방패 정예 34) + 보스 3.
// [v104] 《탕탕에이스》 기준 초반 편성 개편 — W1부터 졸병 편대 + 궁수 사격형을 섞고, W2에 돌진병을 조기 투입, W3는 궁수·돌진병 비중을 늘려 매 웨이브 조합이 다르게 체감되게 한다(방패 정예는 W4~)
const WAVE_COUNT_FB    = [17, 22, 28, 31, 31, 38, 40, 46, 48, 43, 50, 56, 61, 63, 53];
const WAVE_INTERVAL_FB = [0.50, 0.50, 0.45, 0.40, 0.34, 0.30, 0.28, 0.26, 0.24, 0.28, 0.22, 0.20, 0.20, 0.20, 0.24];
// [v103] 일반몹 HP — W1~W3 1~2방 컷(300/300/320: 약점 1방·일반 2방 → 첫 레벨업 14~20초), W4~W15 설계서 시작값 그대로(클리어 5:00~6:20·보스전 길이 실측으로 확정)
const ENEMY_HP_FB      = [300, 300, 320, 380, 480, 600, 700, 820, 960, 1120, 1000, 1150, 1300, 1450, 1600];
// [v104] 웨이브별 편성 [졸병, 궁수, 돌진병, 방패 정예] — W1 [13,4,0,0](17) · W2 [14,5,3,0](22) · W3 [15,7,6,0](28). W4~W15는 v103 편성 유지
const WAVE_COMP_FB = [[13,4,0,0],[14,5,3,0],[15,7,6,0],[15,8,6,2],[15,7,7,2],[18,8,8,4],[19,9,8,4],
                      [20,10,10,6],[21,11,10,6],[19,9,9,6],[22,11,11,6],[24,12,12,8],[26,13,13,9],[27,14,13,9],[22,11,11,9]];
applyStage(ACTIVE_STAGE);
const ENTER_Y = 38;         // [v88] 124 → 38 — 적 푸시 클램프·겹침 분리·표식에 사용
/* [v103] 진입 무적선 — HUD 아래(화면 22%)까지 내려온 적만 피격·자동 타겟팅 대상. resize()에서 H 기준으로 갱신 */
let ENGAGE_Y = 205;
const BOSS_DROP_SEC = 0.8;  // [v103] 보스 상단 하강 등장 연출(0.8초)
const SPAWN_Y = -20;        // [v52] 적 스폰은 화면 밖 바로 위(y=-20) 기준 — 화면에 보이자마자 진입선(ENTER_Y=38)으로 들어온다
const GEM_VY = 65;          // 경험치 보석 하강 속도 (배경 bg_mid 92px/s의 약 70%)
/* [v99] 경험치 구슬 100% 자동 흡수(자석 호밍) — 드롭 후 0.28초 낙하 연출 뒤 빠르게 플레이어에게 빨려 들어온다 */
const GEM_HOME_DELAY = 0.28;
const GEM_HOME_SPD0 = 620;  // 호밍 시작 속도(px/s)
const GEM_HOME_ACC = 2600;  // 호밍 가속
const GEM_HOME_MAX = 1400;  // 호밍 최고 속도
const LANE_COUNT = 5;       // 일반몹 고정 레인 수 (탕탕에이스식 수직 종스크롤 대열)
const SHOT_OFFSET_Y = 42;   // 관우 발사 시작점 앞쪽 오프셋 (캐릭터와 발사체 겹침 방지)
const ATTRS = ['물', '불', '독성', '바람', '낙뢰'];   // [v90] 5대 속성 랜덤
/* [v59] 적 공격·보스·밸런스 상수 */
const DIAG_A = 0.5;                         // 적 고정 대각선 각도(수직에서 ±약 28.6°)
const BOSS_Y_MIN = 200, BOSS_Y_MAX = 290;   // [v103] 보스 상단 고정 구역(y 200~290px, 화면 21~31%)
const DMG_CONTACT = 120;                    // [v102] 적 접촉 피해(최대 HP의 10%) — 240→120
const DMG_ARROW = 150;                      // [v102] 궁수 화살 피해 — 280→150
const DMG_ELITE = 150;                      // [v102] 정예(방패병) 전방 1발 피해 — 280→150
const DMG_BOSS = 170;                       // [v102] 보스 탄막 피해 — 300→170
const HURT_IFRAME = 0.95;                   // [v103] 궁수·돌진병 대량 증원에 따른 피격 연쇄 완화 0.65→0.95초
const SAFE_SEC = 10;                        // [v102] 첫 10초 안전 구간 — 초반 피해 50% 감소 + 보호막 링
const LEVELUP_HEAL = 0.12;                  // [v102] 레벨업 회복 8% → 12%
const WAVE_CLEAR_HEAL = 0.06;               // [v102] 웨이브 클리어 회복 6% (보스 웨이브 10%)
const BOSS_WAVE_CLEAR_HEAL = 0.10;
/* [v77] 18명 체제 — GENERALS 순서(관우·장비·손책·태사자·장료·서황 → 촉4·오4·위4)에 맞춘 세력 색 */
const KINGDOM = ['green', 'green', 'red', 'red', 'blue', 'blue',
  'green', 'green', 'green', 'green',
  'red', 'red', 'red', 'red',
  'blue', 'blue', 'blue', 'blue'];   // 관우·장비·조운·황충·마초·위연=촉(초록), 손책·태사자·주유·육손·여몽·감녕=오(빨강), 장료·서황·하후돈·하후연·장합·조인=위(파랑)
/* 장수 탭 3열 × 6줄 배치 — 세력별 두 줄씩 (촉6 → 오6 → 위6) */
const HERO_ORDER = [0, 1, 6,  7, 8, 9,  2, 3, 10,  11, 12, 13,  4, 5, 14,  15, 16, 17];
const SPRITE_SRC = {
  guanyu:       './assets/generals/guanyu_neo_front.webp?v=85',
  guanyuMove1:  './assets/generals/guanyu/guanyu_neo_walk1.webp',
  guanyuMove2:  './assets/generals/guanyu/guanyu_neo_walk2.webp',
  guanyuAttack: './assets/generals/guanyu/guanyu_neo_attack.webp',
  guanyuBack:   './assets/generals/guanyu/guanyu_neo_idle.webp',
  zhangfei:     './assets/generals/zhangfei_neo_front.webp?v=85',
  sunce:        './assets/generals/sunce_neo_front.webp?v=85',
  sunceMove1:   './assets/generals/sunce/sunce_neo_walk1.webp',
  sunceMove2:   './assets/generals/sunce/sunce_neo_walk2.webp',
  sunceAttack:  './assets/generals/sunce/sunce_neo_attack.webp',
  sunceBack:    './assets/generals/sunce/sunce_neo_idle.webp',
  taishici:     './assets/generals/taishici_neo_front.webp?v=85',
  zhangliao:    './assets/generals/zhangliao_neo_front.webp?v=85',
  xuhuang:      './assets/generals/xuhuang_neo_front.webp?v=85',
  /* [v101] 적 4종 외형 완전 분리 — 졸병(황건·갈색 몽둥이·소형) / 궁수(청록·큰 활·슬림) / 돌진병(붉은 투구·긴 창·중형) / 방패병(보라 중갑·거대 철방패·대형) */
  enemy:        './assets/enemies/v101/grunt/idle.webp?v=101',
  enemyWalk1:   './assets/enemies/v101/grunt/idle.webp?v=101',
  enemyWalk2:   './assets/enemies/v101/grunt/idle.webp?v=101',
  enemySpear:   './assets/enemies/v101/spear/idle.webp?v=101',
  enemySpearWalk1:'./assets/enemies/v101/spear/idle.webp?v=101',
  enemySpearWalk2:'./assets/enemies/v101/spear/idle.webp?v=101',
  enemyArcher:  './assets/enemies/v101/archer/idle.webp?v=101',
  enemyArcherWalk1:'./assets/enemies/v101/archer/idle.webp?v=101',
  enemyArcherWalk2:'./assets/enemies/v101/archer/idle.webp?v=101',
  enemyElite:   './assets/enemies/v101/shield/idle.webp?v=101',
  enemyEliteWalk1:'./assets/enemies/v101/shield/idle.webp?v=101',
  enemyEliteWalk2:'./assets/enemies/v101/shield/idle.webp?v=101',
  /* [v73] 동탁군 일반몹·정예 4종 (?map=dongzhuo 동탁전편에서 사용) */
  dzGrunt:      './assets/enemies/dongtak_grunt/idle.webp',
  dzGruntWalk1: './assets/enemies/dongtak_grunt/walk1.webp',
  dzGruntWalk2: './assets/enemies/dongtak_grunt/walk2.webp',
  dzSpear:      './assets/enemies/dongtak_spear/idle.webp',
  dzSpearWalk1: './assets/enemies/dongtak_spear/walk1.webp',
  dzSpearWalk2: './assets/enemies/dongtak_spear/walk2.webp',
  dzArcher:     './assets/enemies/dongtak_archer/idle.webp',
  dzArcherWalk1:'./assets/enemies/dongtak_archer/walk1.webp',
  dzArcherWalk2:'./assets/enemies/dongtak_archer/walk2.webp',
  dzElite:      './assets/enemies/dongtak_elite/idle.webp',
  dzEliteWalk1: './assets/enemies/dongtak_elite/walk1.webp',
  dzEliteWalk2: './assets/enemies/dongtak_elite/walk2.webp',
  boss:         './assets/enemies/boss_jeongwonji/idle.webp',
  bossWalk1:    './assets/enemies/boss_jeongwonji/walk1.webp',
  bossWalk2:    './assets/enemies/boss_jeongwonji/walk2.webp',
  bossAttack:   './assets/enemies/boss_jeongwonji/attack.webp',
  bossBaewonso: './assets/enemies/boss_baewonso/idle.webp',
  bossBaewonsoWalk1:'./assets/enemies/boss_baewonso/walk1.webp',
  bossBaewonsoWalk2:'./assets/enemies/boss_baewonso/walk2.webp',
  bossBaewonsoAttack:'./assets/enemies/boss_baewonso/attack.webp',
  bossJangmanseong: './assets/enemies/boss_jangmanseong/idle.webp',
  bossJangmanseongWalk1:'./assets/enemies/boss_jangmanseong/walk1.webp',
  bossJangmanseongWalk2:'./assets/enemies/boss_jangmanseong/walk2.webp',
  bossJangmanseongAttack:'./assets/enemies/boss_jangmanseong/attack.webp',
  bossPajae:    './assets/enemies/boss_pajae/idle.webp',
  bossPajaeWalk1:'./assets/enemies/boss_pajae/walk1.webp',
  bossPajaeWalk2:'./assets/enemies/boss_pajae/walk2.webp',
  bossPajaeAttack:'./assets/enemies/boss_pajae/attack.webp',
  bossHanchung: './assets/enemies/boss_hanchung/idle.webp',
  bossHanchungWalk1:'./assets/enemies/boss_hanchung/walk1.webp',
  bossHanchungWalk2:'./assets/enemies/boss_hanchung/walk2.webp',
  bossHanchungAttack:'./assets/enemies/boss_hanchung/attack.webp',
  /* [v73] 1-3 황건적 보스 3인 (장보·장량·장각) — 오소리 측 키 규칙 bossJangbo/bossJangryang/bossJanggak */
  bossJangbo:   './assets/enemies/boss_jangbo/idle.webp',
  bossJangboWalk1:'./assets/enemies/boss_jangbo/walk1.webp',
  bossJangboWalk2:'./assets/enemies/boss_jangbo/walk2.webp',
  bossJangboAttack:'./assets/enemies/boss_jangbo/attack.webp',
  bossJangryang: './assets/enemies/boss_jangryang/idle.webp',
  bossJangryangWalk1:'./assets/enemies/boss_jangryang/walk1.webp',
  bossJangryangWalk2:'./assets/enemies/boss_jangryang/walk2.webp',
  bossJangryangAttack:'./assets/enemies/boss_jangryang/attack.webp',
  bossJanggak:  './assets/enemies/boss_janggak/idle.webp',
  bossJanggakWalk1:'./assets/enemies/boss_janggak/walk1.webp',
  bossJanggakWalk2:'./assets/enemies/boss_janggak/walk2.webp',
  bossJanggakAttack:'./assets/enemies/boss_janggak/attack.webp',
  bossHwaeung:  './assets/enemies/boss_hwaeung/idle.webp',
  bossHwaeungWalk1:'./assets/enemies/boss_hwaeung/walk1.webp',
  bossHwaeungWalk2:'./assets/enemies/boss_hwaeung/walk2.webp',
  bossHwaeungAttack:'./assets/enemies/boss_hwaeung/attack.webp',
  bossSeoyeong: './assets/enemies/boss_seoyeong/idle.webp',
  bossSeoyeongWalk1:'./assets/enemies/boss_seoyeong/walk1.webp',
  bossSeoyeongWalk2:'./assets/enemies/boss_seoyeong/walk2.webp',
  bossSeoyeongAttack:'./assets/enemies/boss_seoyeong/attack.webp',
  bossDongtak:  './assets/enemies/boss_dongtak/idle.webp',
  bossDongtakWalk1:'./assets/enemies/boss_dongtak/walk1.webp',
  bossDongtakWalk2:'./assets/enemies/boss_dongtak/walk2.webp',
  bossDongtakAttack:'./assets/enemies/boss_dongtak/attack.webp',
  pArrow:       './assets/projectiles/proj_arrow.webp',
  pFireArrow:   './assets/projectiles/proj_fire_arrow.webp',
  pAxe:         './assets/projectiles/proj_axe.webp',
  pDagger:      './assets/projectiles/proj_dagger.webp',
  pOrb:         './assets/projectiles/proj_orb.webp',
  pRock:        './assets/projectiles/proj_rock.webp',
  /* [v75] 부장 3인(관평·장포·전위) 4포즈 — assets/adjutants/{guanping,zhangbao_jr,dianwei} */
  adjGuanping:    './assets/adjutants/guanping/idle.webp',
  adjGuanpingW1:  './assets/adjutants/guanping/walk1.webp',
  adjGuanpingW2:  './assets/adjutants/guanping/walk2.webp',
  adjGuanpingAtk: './assets/adjutants/guanping/attack.webp',
  adjZhangbao:    './assets/adjutants/zhangbao_jr/idle.webp',
  adjZhangbaoW1:  './assets/adjutants/zhangbao_jr/walk1.webp',
  adjZhangbaoW2:  './assets/adjutants/zhangbao_jr/walk2.webp',
  adjZhangbaoAtk: './assets/adjutants/zhangbao_jr/attack.webp',
  adjDianwei:     './assets/adjutants/dianwei/idle.webp',
  adjDianweiW1:   './assets/adjutants/dianwei/walk1.webp',
  adjDianweiW2:   './assets/adjutants/dianwei/walk2.webp',
  adjDianweiAtk:  './assets/adjutants/dianwei/attack.webp',
  /* [v75] 속성 유물 3종(태평요술서·화공서·백우선) — 보류 유물 아이콘 */
  relicTaiping:  './assets/weapons/relic_taiping.webp?v=93',
  relicHwagong:  './assets/weapons/relic_hwagong.webp?v=93',
  relicBaeguseon:'./assets/weapons/relic_baeguseon.webp?v=93',
  bgFar:        './assets/parallax/bg_far.webp',
  bgMid:        './assets/parallax/bg_mid.webp',
  bgNear:       './assets/parallax/bg_near.webp',
  bgFarDz:      './assets/parallax/dongzhuo/bg_far.webp',
  bgMidDz:      './assets/parallax/dongzhuo/bg_mid.webp',
  bgNearDz:     './assets/parallax/dongzhuo/bg_near.webp',
  /* [v86] 3겹 깊이 레이어 — 원경(0.30×)·중경(0.60×) 색보정 에셋(중경은 RGBA 반투명) / 전경 테두리는 코드 생성·오프스크린 캐시 */
  bgFar86:      './assets/parallax/v103/yt_far.webp?v=103',
  bgMid86:      './assets/parallax/v103/yt_mid.webp?v=103',
  bgFarDz86:    './assets/parallax/v103/dz_far.webp?v=103',
  bgMidDz86:    './assets/parallax/v103/dz_mid.webp?v=103',
  fxGuanyuSlash:'./assets/fx/fx_guanyu_slash.webp',
  fxMuzzle:'./assets/fx/fx_muzzle.webp',
  fxHitSpark:'./assets/fx/fx_hit_spark.webp',
  fxBulletImpact:'./assets/fx/fx_bullet_impact.webp',
  fxExplosionSmall:'./assets/fx/fx_explosion_small.webp',
  fxExplosionBig:'./assets/fx/fx_explosion_big.webp',
  fxTracer:'./assets/fx/fx_tracer.webp'
};
/* [v77] 장수 18명 전원 — 정면 초상화 + 12시 정후면 4포즈(idle·walk1·walk2·attack) 실물 WebP 경로를 한 번에 연결한다.
   파일 규칙: assets/generals/{id}_neo_front.webp · assets/generals/{id}/{id}_neo_{idle,walk1,walk2,attack}.webp */
const HERO_IMG_IDS = ['guanyu', 'zhangfei', 'sunce', 'taishici', 'zhangliao', 'xuhuang',
  'zhaoyun', 'huangzhong', 'machao', 'weiyan', 'zhouyu', 'luxun', 'lumeng', 'ganning',
  'xiahoudun', 'xiahouyuan', 'zhanghe', 'caoren'];
HERO_IMG_IDS.forEach((id) => {
  if (!SPRITE_SRC[id]) SPRITE_SRC[id] = './assets/generals/' + id + '_neo_front.webp';
  SPRITE_SRC[id + 'Back'] = './assets/generals/' + id + '/' + id + '_neo_idle.webp';
  SPRITE_SRC[id + 'Move1'] = './assets/generals/' + id + '/' + id + '_neo_walk1.webp';
  SPRITE_SRC[id + 'Move2'] = './assets/generals/' + id + '/' + id + '_neo_walk2.webp';
  SPRITE_SRC[id + 'Attack'] = './assets/generals/' + id + '/' + id + '_neo_attack.webp';
});
/* [v77] 인게임 12시 정후면 4포즈 세트 — 18명 전원 연결. 공격 전용 변환(attackSpecial)은 관우만 쓴다 */
const HERO_SPRITE_SET = {};
HERO_IMG_IDS.forEach((id) => {
  HERO_SPRITE_SET[id] = { idle: id + 'Back', move1: id + 'Move1', move2: id + 'Move2', attack: id + 'Attack', attackSpecial: id === 'guanyu' };
});
/* [v70] 적 종류별 3포즈(대기·걷기1·걷기2) · 보스별 4포즈(대기·걷기1·걷기2·공격) 매핑 */
const ENEMY_ART = {
  grunt:  { idle: 'enemy',       walk1: 'enemy',       walk2: 'enemy' },
  spear:  { idle: 'enemySpear',  walk1: 'enemySpear',  walk2: 'enemySpear' },
  archer: { idle: 'enemyArcher', walk1: 'enemyArcher', walk2: 'enemyArcher' },
  shield: { idle: 'enemyElite',  walk1: 'enemyElite',  walk2: 'enemyElite' }
};
/* [v104] 적 4종 그리기 크기 — 화면에서 큼직한 존재감을 주도록 15~20% 확대(졸병 52→62 · 궁수 54→66 · 돌진병 60→72 · 방패병 80→92) */
const ENEMY_DRAW_SIZE = { grunt: 62, archer: 66, spear: 72, shield: 92 };
/* [v102] 적 역할별 후광 색 — 졸병 초록 · 궁수 청록 · 돌진병 주황 · 방패 보라 */
const ENEMY_ROLE_GLOW = { grunt: '#8BE05A', archer: '#58D4FF', spear: '#FF7A4D', shield: '#B07CFF' };
/* [v104] 역할별 발밑 바닥 대비 링 색 — 밝은 황톳길 위에서도 적 실루엣이 배경에 묻히지 않게 하는 진한 색(졸병 짙은 풀빛 · 궁수 진청 · 돌진병 붉은 기운 · 방패 철색) */
const ENEMY_ROLE_GROUND = { grunt: '#2F5A1E', archer: '#1B4A8C', spear: '#B32018', shield: '#46525E' };
/* [v102] 관우 구형 에너지볼 색 — 청록 몸통 + 흰 코어 + 금 장식 (위연·감녕은 세력색 변형) */
const ORB_STYLE = {
  guanyu: { body: '#4DFF9A', mid: '#16B56B', edge: '#0D5B37', core: '#F7FFF2', gold: '#FFD34E', arc: '#EAFFF1' },
  weiyan: { body: '#C79BFF', mid: '#7A4FD0', edge: '#331A5C', core: '#FBF4FF', gold: '#FFD34E', arc: '#F0E4FF' },
  ganning: { body: '#5FE0FF', mid: '#1B8FC7', edge: '#0C3B5B', core: '#F4FEFF', gold: '#FFD34E', arc: '#E8F9FF' }
};
/* [v73] 동탁전편(?map=dongzhuo) 일반몹·정예 4종 — 황건적편과 같은 4종 구조 */
const ENEMY_ART_DONGZHUO = {
  grunt:  { idle: 'dzGrunt',  walk1: 'dzGruntWalk1',  walk2: 'dzGruntWalk2' },
  spear:  { idle: 'dzSpear',  walk1: 'dzSpearWalk1',  walk2: 'dzSpearWalk2' },
  archer: { idle: 'dzArcher', walk1: 'dzArcherWalk1', walk2: 'dzArcherWalk2' },
  shield: { idle: 'dzElite',  walk1: 'dzEliteWalk1',  walk2: 'dzEliteWalk2' }
};
const BOSS_ART = { 
  '장보':   { idle: 'bossJangbo',        walk1: 'bossJangboWalk1',       walk2: 'bossJangboWalk2',       attack: 'bossJangboAttack' },
  '장량':   { idle: 'bossJangryang',     walk1: 'bossJangryangWalk1',    walk2: 'bossJangryangWalk2',    attack: 'bossJangryangAttack' },
  '장각':   { idle: 'bossJanggak',       walk1: 'bossJanggakWalk1',      walk2: 'bossJanggakWalk2',      attack: 'bossJanggakAttack' },
  '정원지': { idle: 'boss',             walk1: 'bossWalk1',             walk2: 'bossWalk2',             attack: 'bossAttack' },
  '배원소': { idle: 'bossBaewonso',      walk1: 'bossBaewonsoWalk1',     walk2: 'bossBaewonsoWalk2',     attack: 'bossBaewonsoAttack' },
  '장만성': { idle: 'bossJangmanseong',  walk1: 'bossJangmanseongWalk1', walk2: 'bossJangmanseongWalk2', attack: 'bossJangmanseongAttack' },
  '파재':   { idle: 'bossPajae',         walk1: 'bossPajaeWalk1',        walk2: 'bossPajaeWalk2',        attack: 'bossPajaeAttack' },
  '한충':   { idle: 'bossHanchung',      walk1: 'bossHanchungWalk1',     walk2: 'bossHanchungWalk2',     attack: 'bossHanchungAttack' },
  '화웅':   { idle: 'bossHwaeung',       walk1: 'bossHwaeungWalk1',      walk2: 'bossHwaeungWalk2',      attack: 'bossHwaeungAttack' },
  '서영':   { idle: 'bossSeoyeong',      walk1: 'bossSeoyeongWalk1',     walk2: 'bossSeoyeongWalk2',     attack: 'bossSeoyeongAttack' },
  '동탁':   { idle: 'bossDongtak',       walk1: 'bossDongtakWalk1',      walk2: 'bossDongtakWalk2',      attack: 'bossDongtakAttack' }
};
/* [v75] 2부 보스 4인(여포·안량·문추·원소) 아트 — 에셋 묶음 B(boss_{lvbu,anliang,wenchou,yuanshao}) 합류 시 켜진다 */
const PART2_BOSS_ART_READY = true;   // 12d0a09 에셋 묶음 B 합류 확인 (boss_lvbu·boss_anliang·boss_wenchou·boss_yuanshao 4포즈)
const PART2_BOSS_ART_MAP = {
  '여포': { key: 'bossLvbu', base: 'boss_lvbu', portrait: 'bossYeopo' },
  '안량': { key: 'bossAnliang', base: 'boss_anliang', portrait: 'bossAnryang' },
  '문추': { key: 'bossWenchou', base: 'boss_wenchou', portrait: 'bossMunchou' },
  '원소': { key: 'bossYuanshao', base: 'boss_yuanshao', portrait: 'bossWonso' }
};
if (PART2_BOSS_ART_READY) {
  Object.keys(PART2_BOSS_ART_MAP).forEach((nm) => {
    const m = PART2_BOSS_ART_MAP[nm];
    SPRITE_SRC[m.key] = './assets/enemies/' + m.base + '/idle.webp';
    SPRITE_SRC[m.key + 'Walk1'] = './assets/enemies/' + m.base + '/walk1.webp';
    SPRITE_SRC[m.key + 'Walk2'] = './assets/enemies/' + m.base + '/walk2.webp';
    SPRITE_SRC[m.key + 'Attack'] = './assets/enemies/' + m.base + '/attack.webp';
    BOSS_ART[nm] = { idle: m.key, walk1: m.key + 'Walk1', walk2: m.key + 'Walk2', attack: m.key + 'Attack' };
  });
  if (CUTUI && CUTUI.portraits) {
    Object.keys(PART2_BOSS_ART_MAP).forEach((nm) => {
      const m = PART2_BOSS_ART_MAP[nm];
      CUTUI.portraits[m.portrait] = './assets/enemies/' + m.base + '/idle.webp';
    });
  }
}
/* [v75] 2부 우두머리 중 전용 그림이 없는 인물의 초상 경로(assets/enemies/boss_jangpae 등)를 지워
   CutsceneUI·컷신이 404 이미지를 요청하지 않고 글자 표식으로 대신하게 한다 */
if (CUTUI && CUTUI.portraits) {
  const noPortrait = PART2_BOSS_ART_READY
    ? ['bossJangpae', 'bossJingung', 'bossSunugyeong']
    : ['bossJangpae', 'bossJingung', 'bossYeopo', 'bossAnryang', 'bossMunchou', 'bossSunugyeong', 'bossWonso'];
  noPortrait.forEach((k) => { delete CUTUI.portraits[k]; });
}
/* QA: ?wave=5&boss=pajae 처럼 1-2 황건 보스(파재·한충)와 동탁전 보스(화웅·서영·동탁) 아트를 바로 확인할 수 있다 */
const QA_BOSS = (new URLSearchParams(location.search).get('boss') || '').toLowerCase();
const QA_BOSS_NAME = { pajae: '파재', hanchung: '한충', jangbo: '장보', jangryang: '장량', janggak: '장각', hwaeung: '화웅', seoyeong: '서영', dongtak: '동탁', lvbu: '여포', yeopo: '여포', anliang: '안량', wenchou: '문추', yuanshao: '원소', jangpae: '장패', jingung: '진궁', sunugyeong: '순우경' };
const DONGZHUO_BOSSES = ['화웅', '서영', '동탁'];   // [v71] 동탁전 보스 3인(D8·D36) — 이후 부 편성, 1-1 황건 전투 흐름과 분리
/* [v72] 스테이지 테마별 패럴랙스(3겹) 매핑 — 기본 1-1은 황건적편 유지, ?map=dongzhuo 로 동탁전편(낙양 성곽) QA */
const MAP_THEMES = {
  /* [v86] 3겹 깊이 레이어 — far(원경 0.30×) · mid(중경 0.60×, RGBA 반투명) · 전경 좌우 테두리(1.18×, _fgBuild*) */
  yellowturban: { label: '황건적편', far: 'bgFar86',   mid: 'bgMid86',   near: 'bgNear', fg: 'yt' },
  dongzhuo:     { label: '동탁전편', far: 'bgFarDz86', mid: 'bgMidDz86', near: 'bgNearDz', fg: 'dz' }
};
let MAP_THEME = ((new URLSearchParams(location.search).get('map') || '').toLowerCase() === 'dongzhuo') ? 'dongzhuo' : 'yellowturban';
function setMapTheme(name) {
  MAP_THEME = MAP_THEMES[name] ? name : 'yellowturban';
  if (typeof _plx !== 'undefined') { _plx.far = _plx.mid = _plx.near = null; }   // 테마 교체 시 패럴랙스 타일 캐시 무효화
  if (typeof _fgCache !== 'undefined') _fgCache.key = '';                          // [v86] 좌우 전경 테두리 캐시 무효화
  return MAP_THEME;
}
window.setMapTheme = setMapTheme;
/* Leira PixelFX 무료 에셋(MIT:pixelfx.io / CC0:OpenGameArt)을 가로 스프라이트 스트립 WebP로 변환한 타격 연출 시트 */
const FX_DEFS = {
  muzzle:       { key: 'fxMuzzle',          frames: 15, cw: 84,  ch: 71,  dur: 0.22, ax: 0.50, ay: 0.50 },
  hitSpark:     { key: 'fxHitSpark',        frames: 6,  cw: 96,  ch: 59,  dur: 0.16, ax: 0.33, ay: 0.50 },
  bulletImpact: { key: 'fxBulletImpact',    frames: 19, cw: 88,  ch: 49,  dur: 0.30, ax: 0.68, ay: 0.54 },
  explosionSmall:{ key: 'fxExplosionSmall', frames: 25, cw: 90,  ch: 92,  dur: 0.44, ax: 0.50, ay: 0.58 },
  explosionBig: { key: 'fxExplosionBig',    frames: 19, cw: 120, ch: 113, dur: 0.68, ax: 0.50, ay: 0.62 }
};
function hexRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
const IMG = {};
Object.keys(SPRITE_SRC).forEach((k) => { const im = new Image(); im.src = SPRITE_SRC[k]; IMG[k] = im; });
/* [v103] 카드 아이콘 부팅 프리로드 — 첫 레벨업 카드에서 아이콘 디코드 지연이 생기지 않게 VARIANTS·SUPPORTS·RELICS 아이콘을 미리 디코드한다 */
const _preloadedIcons = [];
try {
  VARIANTS.concat(SUPPORTS, RELICS).forEach((d) => {
    if (!d || !d.icon) return;
    const im = new Image();
    im.decoding = 'sync';
    im.src = d.icon;
    if (im.decode) im.decode().catch(() => {});
    _preloadedIcons.push(im);
  });
} catch (e) { /* 무시 */ }

/* ---------------------- 저장 ---------------------- */
const SAVE_KEY = 'tangtang.v2.save';
try { if (new URLSearchParams(location.search).has('reset')) { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('tangtang.v2.progression'); } } catch (e) { /* 저장소 없음 */ }
let SAVE = { gold: 12345, diamond: 0, rice: 30, riceMax: 30, hero: 0, wins: 0, bestWave: 0, bgm: true, sfx: true, vib: true, vibChosen: false };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* 저장소 없음 */ }
/* [v88] 피격 진동 추가에 맞춰 진동을 기본 활성으로 둔다 — 설정에서 직접 끈 적이 없으면 켠다 */
try { if (!JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').vibChosen) SAVE.vib = true; } catch (e) { SAVE.vib = true; }
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* 무시 */ } }

/* [v75] 진행·세이브 모듈(save_progression.js) — 금화·비취는 모듈 세이브(tangtang.v2.progression)가 기준이고
   기존 SAVE(tangtang.v2.save)의 gold·diamond 는 화면 표시와 구세이브 이관용으로만 동기화한다. */
let PROG = (function () {
  if (!PROG_MOD || !PROG_MOD.create) return null;
  try {
    const p = PROG_MOD.create({ key: 'tangtang.v2.progression', startingGold: SAVE.gold, startingJade: SAVE.diamond || 0 });
    SAVE.gold = p.getGold();
    SAVE.diamond = p.getJade();
    return p;
  } catch (e) { return null; }
})();
function syncCurrencyFromProg() {
  if (!PROG) return;
  SAVE.gold = PROG.getGold();
  SAVE.diamond = PROG.getJade();
  saveNow();
}
function grantGold(n) {
  n = Math.max(0, Math.round(n || 0));
  if (PROG) { PROG.addGold(n); SAVE.gold = PROG.getGold(); } else SAVE.gold += n;
  saveNow();
}
function reportProgUnlocks(res) {
  if (!res) return;
  if (res.newlyUnlockedGenerals && res.newlyUnlockedGenerals.length) toast('장수 해금 · ' + res.newlyUnlockedGenerals.join(', '), 2200);
}

/* [v82] QA: ?gold=26419 — 화면 검증용으로 표시 금화만 메모리에서 바꾼다(저장하지 않음) */
(function qaGoldDisplay() {
  const g = new URLSearchParams(location.search).get('gold');
  if (g == null || g === '') return;
  const n = Math.max(0, Math.round(Number(g)));
  if (isFinite(n)) SAVE.gold = n;
})();
/* [v83] QA: ?frame=390x844 — 검증용으로 #frame 렌더 크기만 정확히 맞춘다(저장하지 않음, cqw 레이아웃 실측용) */
(function qaFrameSize() {
  const m = /^(\d{3,4})x(\d{3,4})$/.exec(new URLSearchParams(location.search).get('frame') || '');
  if (!m) return;
  const el = document.getElementById('frame');
  if (!el) return;
  el.style.width = m[1] + 'px'; el.style.height = m[2] + 'px'; el.style.maxHeight = 'none';
})();
let heroIdx = Math.max(0, Math.min(GENERALS.length - 1, SAVE.hero | 0));
/* [v79] 기본 6장수(관우·장비·손책·태사자·장료·서황)는 세이브 상태와 무관하게 항상 해금.
   save_progression.js 의 _defaultGenerals 와 같은 목록이며, 구세이브·모듈 누락 시에도 6명이 열려 있게 보강한다. */
const BASE_HEROES = ['관우', '장비', '손책', '태사자', '장료', '서황'];
function isHeroUnlocked(name) {
  if (BASE_HEROES.indexOf(name) >= 0) return true;
  if (!PROG || !PROG.isGeneralUnlocked) return true;
  return PROG.isGeneralUnlocked(name);
}
/* [v77] QA: ?unlock=all — 화면 검증용으로 18명 전원 해금 상태를 메모리에만 만든다(저장하지 않음) */
const URL_UNLOCK_ALL = (new URLSearchParams(location.search).get('unlock') || '').toLowerCase() === 'all';
if (URL_UNLOCK_ALL && PROG && PROG.state && PROG.state.generals && Array.isArray(PROG.state.generals.unlocked)) {
  GENERALS.forEach((g) => { if (PROG.state.generals.unlocked.indexOf(g.name) < 0) PROG.state.generals.unlocked.push(g.name); });
}
/* [v77] QA: ?hero=machao|조운 — 잠금과 무관하게 그 장수로 로비·출진을 연다 (18명 아무 장수나 바로 확인) */
const URL_HERO = (new URLSearchParams(location.search).get('hero') || '').trim();
if (URL_HERO) {
  const ql = URL_HERO.toLowerCase();
  const hi = GENERALS.findIndex((g) => g.img === ql || g.name === URL_HERO);
  if (hi >= 0) heroIdx = hi;
}
if (!URL_HERO && !isHeroUnlocked(GENERALS[heroIdx].name)) {
  const ui = GENERALS.findIndex((g) => isHeroUnlocked(g.name));
  if (ui >= 0) heroIdx = ui;
}
/* [v75] 해금된 구간 중 저장된 구간(또는 URL ?stage= QA)으로 시작 */
(function initActiveStage() {
  if (URL_STAGE) { applyStage(URL_STAGE); return; }
  let st = normStageId(SAVE.stage) || '1-1';
  if (PROG && !PROG.isStageUnlocked(st)) {
    const un = PROG.getUnlockedStages();
    st = un.length ? un[un.length - 1] : '1-1';
  }
  applyStage(st);
})();

/* ---------------------- 공통 UI ---------------------- */
function toast(msg, ms = 1600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), ms);
}
/* [v103] 스킬 획득 토스트 — 《궁수의 전설》식 상단 중앙 한 줄(이름 20px + 설명 1줄, 1.4초) */
function showSkillToast(name, desc) {
  const el = $('#skillToast'); if (!el) { toast(name + ' 장착!', 1400); return; }
  const nm = $('#skillToastName'), ds = $('#skillToastDesc');
  if (nm) nm.textContent = name || '';
  if (ds) ds.textContent = desc || '';
  el.classList.remove('hidden');
  clearTimeout(showSkillToast._t);
  showSkillToast._t = setTimeout(() => el.classList.add('hidden'), 1400);
}
function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
function starRow(n, total = 3) {
  let s = '';
  for (let i = 0; i < total; i++) s += i < n ? ICONS.star : ICONS.starOff;
  return s;
}
function iconOf(id) {
  const v = VARIANT_MAP[id]; if (v) return `<img src="${v.icon}" alt="${v.name}">`;
  const p = SUPPORTS.find((x) => x.id === id); if (p) return `<img src="${p.icon}" alt="${p.name}">`;
  return ICONS.gem;
}

/* ---------------------- 로비 ---------------------- */
function renderLobby() {
  const g = GENERALS[heroIdx];
  $('#goldTxt').textContent = fmt(SAVE.gold);
  $('#diamondTxt').textContent = fmt(SAVE.diamond || 0);
  $('#genName').textContent = g.name;
  const gs = $('#genStars'); if (gs) gs.innerHTML = starRow(3);
  $('#genWeapon').textContent = g.base.name + ' · ' + g.base.attack + ' · ' + g.base.attr;
  $('#heroImg').src = SPRITE_SRC[g.img];
  const lbP = $('#lbPortrait'); if (lbP) lbP.src = SPRITE_SRC[g.img];
  const lbLv = $('#lbLv'); if (lbLv) lbLv.textContent = '1';
  const lbLv2 = $('#lbLv2'); if (lbLv2) lbLv2.textContent = '1';
  $('#genPassiveName').textContent = g.passiveName;
  $('#genPassiveEff').textContent = g.passiveEff;
  $('#passiveIcon').innerHTML = `<img src="${SPRITE_SRC[g.img]}" alt="${g.name}">`;
  SAVE.hero = heroIdx; saveNow();
  /* [v75] 로비 구간 표시 — 지금 고른 구간(해금 목록은 구간 배너를 눌러 고른다) */
  const sd = STAGE_DATA || stageDefOf(ACTIVE_STAGE);
  if (sd) {
    const sn = $('.stageNum'); if (sn) sn.textContent = sd.id;
    const ss = $('.stageSub');
    if (ss) {
      const main = (sd.subtitle || '').replace(/^\s*\d+-\d+\s*/, '') || sd.title || '';
      ss.innerHTML = `<b>${main}</b>`;
    }
    const st2 = $('.stageTitle2');
    if (st2) { st2.textContent = (sd.title && sd.title !== (sd.subtitle || '').replace(/^\s*\d+-\d+\s*/, '')) ? sd.title : ''; }
  }
}
function cycleGen(dir) {
  for (let k = 1; k <= GENERALS.length; k++) {
    const i = (heroIdx + dir * k + GENERALS.length * 2) % GENERALS.length;
    if (isHeroUnlocked(GENERALS[i].name)) { heroIdx = i; break; }
  }
  renderLobby();
  const art = $('#heroArt');
  art.style.animation = 'none'; void art.offsetWidth; art.style.animation = '';
}

/* 아이콘 주입 */
function injectIcons(root = document) {
  $$('[data-ic]', root).forEach((el) => {
    const k = el.getAttribute('data-ic');
    if (ICONS[k]) el.innerHTML = ICONS[k];
  });
}

/* ---------------------- 탭 시트 ---------------------- */
const SHOP = [
  { id: 'weaponbox', name: '무기 보급 상자', desc: '다음 장에서 열린다 (체험판 준비 중).', price: null, icon: 'chest' },
  { id: 'supportbox', name: '지원 보급 상자', desc: '다음 장에서 열린다 (체험판 준비 중).', price: null, icon: 'gourd' }
];
let codexTab = 'monster';
/* =========================================================
   [v59] D44 한글 시안 톤 4탭(상점·장비·장수·도감)
   위(파랑)·촉(초록)·오(빨강) 삼국 컬러 + 네오 브루탈(굵은 검정 외곽선·하드 그림자·고대비 배지)
   ========================================================= */
const SHEET_TITLES = { shop: '상점', gear: '장비', hero: '장수', book: '도감', ach: '업적', stage: '구간 선택' };
function openSheet(kind) {
  const title = SHEET_TITLES[kind] || '';
  const sc = $('#sheetCard');
  sc.className = 'parchment sheetCard ' + kind;
  /* [v79] 장비 탭의 상단 명판은 현재 선택 장수 이름(관우·장비 등)을 띄운다 (D44 시안) */
  $('#sheetTitle').textContent = (kind === 'gear' && GENERALS[heroIdx]) ? GENERALS[heroIdx].name : title;
  const body = $('#sheetBody');
  body.className = 'sheetBody ' + kind + 'Body';
  if (kind === 'shop') body.innerHTML = shopHTML();
  else if (kind === 'gear') body.innerHTML = gearHTML();
  else if (kind === 'hero') body.innerHTML = heroSheetHTML();
  else if (kind === 'ach') body.innerHTML = achievementsHTML();
  else if (kind === 'stage') body.innerHTML = stageListHTML();
  else { codexTab = 'monster'; body.innerHTML = codexHTML(); }
  injectIcons(body);
  body.scrollTop = 0;   /* [v79] 탭을 열 때마다 맨 위부터 보여 준다 */
  $$('.tab').forEach((t) => t.classList.toggle('on', t.getAttribute('data-tab') === kind));
  $('#tabBar').className = 'tabs theme-' + kind;
  $('#topBar').className = 'lbTop theme-' + kind;
  bindSheet(kind, body);
  $('#sheet').classList.remove('hidden');
}
function closeSheet() {
  $('#sheet').classList.add('hidden');
  $$('.tab').forEach((t) => t.classList.toggle('on', t.getAttribute('data-tab') === 'lobby'));
  $('#tabBar').className = 'tabs theme-lobby';
  $('#topBar').className = 'lbTop theme-lobby';
}
function bindSheet(kind, body) {
  if (kind === 'shop') {
    $$('[data-shop]', body).forEach((b) => b.addEventListener('click', () => {
      const key = b.getAttribute('data-shop') || '';
      const m = /^(황금|비취) 상자 (\d+)회 열기$/.exec(key);
      if (m && PROG) {
        const chestKind = m[1] === '황금' ? 'gold' : 'jade';
        const count = parseInt(m[2], 10) === 10 ? 10 : 1;
        const res = PROG.drawChest(chestKind, count);
        if (!res.ok) {
          sfx('pick');
          toast(res.error + (res.need != null ? ' · 필요 ' + fmt(res.need) + ' / 보유 ' + fmt(res.have != null ? res.have : 0) : ''), 2000);
          return;
        }
        syncCurrencyFromProg();
        sfx('levelup');
        reportProgUnlocks(res);
        if (CUTUI && CUTUI.openChestResult) CUTUI.openChestResult(res, { kind: chestKind });
        renderLobby();
        openSheet('shop');
        return;
      }
      sfx('pick');
      toast(key + ' · 체험판에서는 다음 장에서 열린다');
    }));
  } else if (kind === 'gear') {
    /* [v79] D44 시안 — 필터 탭(전체·투구·갑옷·신발·장갑) · 보유 장비 카드 선택 시 상세 동작 버튼 */
    $$('[data-gfilter]', body).forEach((b) => b.addEventListener('click', () => {
      gearFilter = b.getAttribute('data-gfilter') || 'all';
      gearSelUid = null;
      sfx('pick');
      body.innerHTML = gearHTML(); injectIcons(body); bindSheet('gear', body);
    }));
    $$('[data-gitem]', body).forEach((b) => b.addEventListener('click', () => {
      const uid = b.getAttribute('data-gitem');
      gearSelUid = (gearSelUid === uid) ? null : uid;
      sfx('pick');
      body.innerHTML = gearHTML(); injectIcons(body); bindSheet('gear', body);
    }));
    $$('[data-gact]', body).forEach((b) => b.addEventListener('click', () => {
      gearAction(b.getAttribute('data-gact'), b.getAttribute('data-uid'), b.getAttribute('data-slot'), b.getAttribute('data-grade'));
    }));
  } else if (kind === 'hero') {
    $$('[data-hero]', body).forEach((el) => el.addEventListener('click', () => {
      const idx = +el.getAttribute('data-hero');
      const g = GENERALS[idx];
      if (PROG && g && !isHeroUnlocked(g.name)) {
        sfx('pick'); toast('??? 장수는 아직 잠겨 있다 — 업적을 달성하면 열린다', 1900); return;
      }
      heroIdx = idx;
      sfx('pick'); renderLobby(); openSheet('hero');
    }));
    $$('[data-hero-act]', body).forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('data-hero-act') === 'upgrade') {
        const gg = GENERALS[heroIdx];
        const l1 = GN && GN.growthAt ? GN.growthAt(gg.name, 1) : null;
        const l2 = GN && GN.growthAt ? GN.growthAt(gg.name, 2) : null;
        const cost = l1 && l1.nextGold != null ? l1.nextGold : null;
        const gain = (l1 && l2 && l2.attack > l1.attack) ? (l2.attack - l1.attack) : null;
        toast(cost != null ? '강화는 다음 장에서 열린다 · 비용 금화 ' + fmt(cost) + (gain ? ' · 공격 +' + gain : '') : '강화는 다음 장에서 열린다', 1900);
      }
      else toast(GENERALS[heroIdx].name + ' 출전 준비 완료!');
      sfx('pick');
    }));
  } else if (kind === 'ach') {
    $$('[data-claim]', body).forEach((b) => b.addEventListener('click', () => {
      if (!PROG) return;
      const r = PROG.claimAchievement(b.getAttribute('data-claim'));
      if (!r.ok) { toast(r.error || '아직 받을 수 없다'); return; }
      syncCurrencyFromProg();
      sfx('levelup');
      toast('비취 +' + fmt(r.jade) + (r.general ? ' · 장수 해금 ' + r.general : ''), 1800);
      renderLobby(); openSheet('ach');
    }));
    const all = $('[data-claim-all]', body);
    if (all) all.addEventListener('click', () => {
      if (!PROG) return;
      const r = PROG.claimAllAchievements();
      syncCurrencyFromProg();
      if (r.count > 0) { sfx('levelup'); toast(r.count + '개 업적 보상 · 비취 +' + fmt(r.jade), 1900); }
      renderLobby(); openSheet('ach');
    });
  } else if (kind === 'stage') {
    $$('[data-stage]', body).forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-stage');
      if (PROG && !PROG.isStageUnlocked(id)) {
        sfx('pick'); toast('아직 열리지 않은 구간이다 — 앞 구간을 먼저 클리어하면 열린다', 1800); return;
      }
      applyStage(id);
      SAVE.stage = ACTIVE_STAGE; saveNow();
      sfx('pick');
      closeSheet(); renderLobby();
      toast((STAGE_DATA ? STAGE_DATA.id + ' ' + (STAGE_DATA.title || '') : id) + ' 선택', 1400);
    }));
  } else {
    $$('[data-cx]', body).forEach((b) => b.addEventListener('click', () => {
      codexTab = b.getAttribute('data-cx');
      body.innerHTML = codexHTML(); injectIcons(body); bindSheet('book', body); body.scrollTop = 0; sfx('pick');
    }));
    $$('[data-cx-open]', body).forEach((el) => el.addEventListener('click', () => {
      openCodexModal(el.getAttribute('data-cx-open'), el.getAttribute('data-cx-key'));
    }));
  }
}
/* [v75] 장비 탭 동작 — 장착·해제·강화·3합성·분해 (save_progression.js) */
function gearAction(act, uid, slot, grade) {
  if (!PROG) return;
  let r = null, msg = '';
  if (act === 'equip') { r = PROG.equip(uid); msg = r.ok ? '장착 완료' : r.error; }
  else if (act === 'unequip') { r = PROG.unequip(uid); msg = r.ok ? '장착 해제' : r.error; }
  else if (act === 'enhance') {
    const before = PROG.getItem(uid);
    r = PROG.enhance(uid);
    msg = r.ok ? (before ? before.name : '장비') + ' +' + r.level + ' 강화! (금화 -' + fmt(r.cost) + ')' : r.error;
  } else if (act === 'synth') {
    r = PROG.synthesizeBySlot(slot, grade);
    msg = r.ok ? '합성 성공 · ' + r.result.name + ' 획득' : (r.error || '합성할 수 없다');
  } else if (act === 'dismantle') {
    const before = PROG.getItem(uid);
    r = PROG.dismantle(uid);
    msg = r.ok ? (before ? before.name : '장비') + ' 분해 · 금화 +' + fmt(r.gold) : r.error;
  }
  if (r && r.ok) {
    sfx('levelup');
    if (r.newlyUnlockedGenerals && r.newlyUnlockedGenerals.length) msg += ' · 장수 해금 ' + r.newlyUnlockedGenerals.join(', ');
  } else sfx('pick');
  syncCurrencyFromProg();
  toast(msg, 1800);
  renderLobby();
  openSheet('gear');
}
/* [v75] 업적 24종(일일 3 + 누적 21) — 완료·수령 가능 상태와 비취 보상(D49) */
function achievementsHTML() {
  if (!PROG) return '<p class="sheetNote">진행 모듈을 읽지 못했다.</p>';
  const list = PROG.getAchievements();
  const daily = list.filter((a) => a.isDaily);
  const cum = list.filter((a) => !a.isDaily);
  const claimable = list.filter((a) => a.claimable).length;
  const card = (a) => {
    const pct = Math.max(0, Math.min(100, Math.round(a.progress / a.target * 100)));
    return `<div class="achCard ${a.completed ? 'done' : ''} ${a.claimed ? 'claimed' : ''}">
      <div class="achTop"><b>${a.name}</b><span class="achCat">${a.isDaily ? '일일' : '누적'}</span></div>
      <p class="achDesc">${a.desc || ''}</p>
      <div class="achProg"><div class="achTrack"><div class="achFill" style="width:${pct}%"></div></div><em>${fmt(a.progress)} / ${fmt(a.target)}${a.unit || ''}</em></div>
      <div class="achFoot"><span class="achReward">비취 ${a.reward && a.reward.jade ? a.reward.jade : 0}</span>
        ${a.reward && a.reward.unlockGeneral ? `<span class="achGen">장수 해금 · ${a.reward.unlockGeneral}</span>` : ''}
        ${a.claimed ? '<span class="achState">수령 완료</span>' : a.claimable ? `<button class="achBtn" data-claim="${a.id}">보상 받기</button>` : '<span class="achState">진행 중</span>'}
      </div></div>`;
  };
  return `<div class="achHead"><b>진행 보상</b><span>수령 가능 ${claimable}개</span>${claimable ? '<button class="achAllBtn" data-claim-all="1">모두 받기</button>' : ''}</div>
    <div class="cxSectionTitle">일일 업적</div><div class="achGrid">${daily.map(card).join('')}</div>
    <div class="cxSectionTitle">누적 업적</div><div class="achGrid">${cum.map(card).join('')}</div>`;
}
/* [v75] 구간 선택 — 1-1 → 1-2 → 1-3 → 2-1 → 2-2 → 3-1 → 3-2 자동 해금 */
function stageListHTML() {
  const cards = STAGE_ORDER.map((id) => {
    const d = stageDefOf(id);
    if (!d) return '';
    const info = PROG ? PROG.getStageInfo(id) : { unlocked: true, cleared: false, clears: 0, best: null };
    const cur = id === ACTIVE_STAGE;
    const rec = info.best && info.best.timeSec != null ? '최고 ' + Math.floor(info.best.timeSec / 60) + ':' + String(Math.floor(info.best.timeSec % 60)).padStart(2, '0') : '';
    return `<button class="stgCard ${info.unlocked ? 'open' : 'locked'} ${cur ? 'cur' : ''}" data-stage="${id}">
      <div class="stgTop"><b class="stgNo">${d.id}</b><span class="stgTag">${info.unlocked ? (info.cleared ? '클리어' : '도전 가능') : '잠김'}</span></div>
      <div class="stgTitle">${d.title || d.subtitle || ''}</div>
      <small class="stgMeta">${[d.part, d.place].filter(Boolean).join(' · ')}</small>
      <span class="stgRec">${info.unlocked ? (info.clears ? '클리어 ' + info.clears + '회' + (rec ? ' · ' + rec : '') : (d.difficulty ? '난이도 ' + d.difficulty : '')) : '앞 구간을 클리어하면 열린다'}</span>
    </button>`;
  }).join('');
  return `<div class="stgHead"><b>구간 선택</b><span>해금 ${PROG ? PROG.getUnlockedStages().length : STAGE_ORDER.length} / ${STAGE_ORDER.length}</span></div>
    <div class="stgList">${cards}</div>
    <p class="sheetNote">구간을 클리어하면 다음 구간이 자동으로 열린다.</p>`;
}
function shopHTML() {
  const ui = (n, cls = 'dealArt') => `<img class="${cls}" src="assets/ui/${n}.webp" alt="">`;
  /* [v73] 상자 가격·확률은 equipment_data.js 기준으로 통일 — 비취 상자 100/900비취(문서 05-progression §6), 황금 상자 무료·10금화/90금화 */
  const CH = EQ && EQ.chests ? EQ.chests : null;
  const goldP = (CH && CH.gold && CH.gold.price) || { single: 10, singleFirstFree: true, ten: 90 };
  const jadeP = (CH && CH.jade && CH.jade.price) || { single: 100, ten: 900 };
  const gradeKo = (gr) => (EQ && EQ.grades && EQ.grades[gr]) ? EQ.grades[gr].name : ({ common: '일반', advanced: '고급', rare: '레어', unique: '유니크' }[gr] || gr);
  const rateRow = (kind) => {
    const c = CH ? CH[kind] : null;
    if (!c || !c.rates) return '';
    return `<div class="chestRates">${c.rates.map((r) => {
      const it = EQ && EQ.item ? EQ.item('armor_' + r.grade) : null;
      const icon = it ? it.icon : `assets/equip/armor_${r.grade}.webp`;
      return `<span class="chestRate g-${r.grade}" title="${gradeKo(r.grade)} ${r.pct}%"><img src="${icon}" alt="${gradeKo(r.grade)}"><i>${gradeKo(r.grade)} ${r.pct}%</i></span>`;
    }).join('')}</div>`;
  };
  const deal = [
    { ic: 'icon_potion', name: '회복약', price: 100, cur: 'gold' },
    { ic: 'icon_sword', name: '청룡도', price: 1200, cur: 'gold' },
    { ic: 'icon_jade_token', name: '옥패', price: 50, cur: 'jade' }
  ];
  const deals = deal.map((d) => `<button class="dealCard" data-shop="${d.name}">
      <b class="dealName">${d.name}</b>
      <span class="dealArtWrap">${ui(d.ic)}</span>
      <span class="priceTag"><span class="priceInner">${ui(d.cur === 'gold' ? 'icon_gold' : 'icon_jade', 'curIcon')}<b>${fmt(d.price)}</b></span></span>
    </button>`).join('');
  const goldFreeNow = (PROG && PROG.getChestPrice) ? PROG.getChestPrice('gold', 1).free : goldP.singleFirstFree;
  /* [v78] D44 상점 시안의 '남은 시간' 갱신 문구 — 자정(KST)까지 남은 시간 */
  const nowK = new Date(Date.now() + 9 * 3600000);
  const leftMin = Math.max(1, 1440 - (nowK.getUTCHours() * 60 + nowK.getUTCMinutes()));
  const timerTxt = Math.floor(leftMin / 60) + '시간 ' + (leftMin % 60) + '분 후 갱신';
  return `
    <div class="shopSec dealSec">
      <div class="secHead"><div class="secRibbon blue" role="heading" aria-label="오늘의 특가"><span>오늘의 특가</span></div>
        <div class="dealTimer"><span class="tmrIc">◷</span><span id="dealTimerTxt">${timerTxt}</span></div>
      </div>
      <div class="dealRow">${deals}</div>
    </div>
    <div class="shopSec chestSec">
      <div class="secHead"><div class="secRibbon red chest" role="heading" aria-label="보물 상자"><span>보물 상자</span></div></div>
      <div class="chestRow">
        <div class="chestCard gold">
          <b class="chestName">황금 상자</b>
          <span class="chestArtWrap">${ui('icon_chest_free', 'chestArt')}</span>
          <div class="chestBtns">
            <button class="buyBtn gold" data-shop="황금 상자 1회 열기"><span>1회 열기</span><small>${goldFreeNow ? '<em class="freeTag">무료 /</em>' : ''}${ui('icon_gold', 'curIcon')}<b>${fmt(goldP.single)}</b></small></button>
            <button class="buyBtn gold" data-shop="황금 상자 10회 열기"><span>10회 열기</span><small>${ui('icon_gold', 'curIcon')}<b>${fmt(goldP.ten)}</b></small></button>
          </div>
          ${rateRow('gold')}
        </div>
        <div class="chestCard jade">
          <b class="chestName">비취 상자</b>
          <span class="chestArtWrap">${ui('icon_chest_jade', 'chestArt')}</span>
          <div class="chestBtns">
            <button class="buyBtn jade" data-shop="비취 상자 1회 열기"><span>1회 열기</span><small>${ui('icon_jade', 'curIcon')}<b>${fmt(jadeP.single)}</b></small></button>
            <button class="buyBtn jade" data-shop="비취 상자 10회 열기"><span>10회 열기</span><small>${ui('icon_jade', 'curIcon')}<b>${fmt(jadeP.ten)}</b></small></button>
          </div>
          ${rateRow('jade')}
        </div>
      </div>
    </div>
    <div class="shopSec jadeSec">
      <div class="secHead"><div class="secRibbon red jade" role="heading" aria-label="비취 충전"><span>비취 충전</span></div></div>
      <div class="jadeRow">
        <button class="jadeCard" data-shop="비취 주머니"><b>비취 주머니</b><span class="jadeArtWrap">${ui('icon_jade_bag', 'jadeArt')}</span><em>1,500원</em></button>
        <button class="jadeCard" data-shop="비취 상자"><b>비취 상자</b><span class="jadeArtWrap">${ui('icon_chest_jade_open', 'jadeArt')}</span><em>6,000원</em></button>
        <button class="jadeCard" data-shop="매일 광고"><b>매일 광고</b><span class="jadeArtWrap">${ui('icon_ad', 'jadeArt')}</span><em>무료 획득</em></button>
      </div>
    </div>`;
}
/* [v79] 장비 탭 — D44 시안 1:1 (큰 장수 + 4빈/장착 슬롯 + 공격력·체력 캡슐 + 보유 장비 패널) */
let gearFilter = 'all';
let gearSelUid = null;
function gearHTML() {
  const g = GENERALS[heroIdx];
  const gradeName = (gr) => (EQ && EQ.grades && EQ.grades[gr]) ? EQ.grades[gr].name : ({ common: '일반', advanced: '고급', rare: '레어', unique: '유니크' }[gr] || gr);
  const slotDefs = ['helm', 'armor', 'boots', 'gloves'];
  const SLOT_KO = { helm: '투구', armor: '갑옷', boots: '신발', gloves: '장갑' };
  const slotNameOf = (slot) => (EQ && EQ.slots && EQ.slots[slot]) ? EQ.slots[slot].name : (SLOT_KO[slot] || slot);
  const equipMap = PROG ? PROG.getEquipped() : {};
  const tot = PROG ? PROG.getTotalStats() : null;
  const inv = PROG ? PROG.getInventory() : [];
  if (gearSelUid && !inv.some((it) => it.uid === gearSelUid)) gearSelUid = null;
  const stTxtOf = (st) => Object.keys(st || {}).map((k) => (EQ && EQ.statLabels && EQ.statLabels[k] ? EQ.statLabels[k] : k) + ' +' + st[k] + ((EQ && EQ.statUnits && EQ.statUnits[k]) || '')).join(' · ');

  /* 장착 슬롯 — 비어 있으면 그림 없는 빈 프레임, 장착 시 등급 색 + 아이콘 + LV + 별 */
  const slotCell = (slot) => {
    const nm = slotNameOf(slot);
    const item = equipMap[slot] || null;
    if (item) {
      return `<div class="gearSlotCell">
        <div class="gearSlot r-${item.grade} canTap" data-gact="unequip" data-uid="${item.uid}" role="button" title="누르면 장착 해제">
          <span class="gsArt"><img src="${item.icon}" alt="${item.name}"></span>
          <i class="gsStar">${ICONS.star}</i>
          <em class="gsLv">LV.${item.level}</em>
        </div>
        <div class="gsName">${nm}</div>
      </div>`;
    }
    return `<div class="gearSlotCell">
      <div class="gearSlot empty" aria-label="${nm} 비어 있음"><span class="gsHole"></span></div>
      <div class="gsName">${nm}</div>
    </div>`;
  };

  /* 필터별 보유 방어구 목록 */
  const filtList = inv.filter((it) => gearFilter === 'all' || it.slot === gearFilter);
  const sel = gearSelUid ? inv.find((it) => it.uid === gearSelUid) : null;
  let detailHTML = '';
  if (sel) {
    const cost = PROG.getEnhanceCost(sel.uid);
    const syn = PROG.findSynthesizeCandidates(sel.slot, sel.grade);
    const canSyn = syn && syn.ok && sel.grade !== 'unique' && !sel.equipped;
    const stTxt = stTxtOf(sel.stats);
    detailHTML = `<div class="gearDetail r-${sel.grade}">
      <span class="gdArt"><img src="${sel.icon}" alt="${sel.name}"></span>
      <div class="gdInfo">
        <div class="gdTop"><b>${sel.name}</b><i>${sel.gradeName}</i>${sel.equipped ? '<em>장착 중</em>' : ''}</div>
        <small>${sel.slotName} · +${sel.level}${stTxt ? ' · ' + stTxt : ''}</small>
        <div class="gdBtns">
          ${sel.equipped ? `<button class="invBtn blue" data-gact="unequip" data-uid="${sel.uid}">해제</button>` : `<button class="invBtn green" data-gact="equip" data-uid="${sel.uid}">장착</button>`}
          ${cost != null ? `<button class="invBtn gold" data-gact="enhance" data-uid="${sel.uid}">강화 +${sel.level + 1}<small>${fmt(cost)}</small></button>` : '<span class="invMax">최고 강화</span>'}
          ${canSyn ? `<button class="invBtn purple" data-gact="synth" data-slot="${sel.slot}" data-grade="${sel.grade}">합성 ${syn.count}/3</button>` : ''}
          ${sel.equipped ? '' : `<button class="invBtn red" data-gact="dismantle" data-uid="${sel.uid}">분해</button>`}
        </div>
      </div>
    </div>`;
  }
  const cards = filtList.map((it) => `<button class="gItem r-${it.grade}${gearSelUid === it.uid ? ' sel' : ''}${it.equipped ? ' eq' : ''}" data-gitem="${it.uid}" aria-label="${it.name} 강화 ${it.level}${it.equipped ? ' 장착 중' : ''}">
      <span class="giArt"><img src="${it.icon}" alt="${it.name}"></span>
      <i class="giStar">${ICONS.star}</i>
      <em class="giLv">LV.${it.level}</em>
      ${it.equipped ? '<b class="giEq">장착</b>' : ''}
    </button>`).join('');
  const emptyHTML = `<div class="gearEmptyBox">
      <span class="gearEmptyMark" aria-hidden="true">❖</span>
      <p>${gearFilter === 'all' ? '보유한 장비가 없습니다' : slotNameOf(gearFilter) + ' 장비가 없습니다'}</p>
      <small>${gearFilter === 'all' ? '상점의 황금·비취 상자에서 획득할 수 있습니다' : '다른 부위를 눌러 보유 장비를 확인하세요'}</small>
    </div>`;
  const filters = [['all', '전체'], ['helm', '투구'], ['armor', '갑옷'], ['boots', '신발'], ['gloves', '장갑']]
    .map(([id, label]) => `<button class="gFilter${gearFilter === id ? ' on' : ''}" data-gfilter="${id}">${label}</button>`).join('');
  const gd = GN && GN.growthAt ? GN.growthAt(g.name, 1) : null;
  const fin = tot ? tot.final : null;
  const gAtk = fin ? fin.attack : (gd ? gd.attack : 220), gHp = fin ? fin.hp : (gd ? gd.hp : 1200);
  return `
    <div class="gearStage">
      <div class="gearSlots left">${slotCell('helm')}${slotCell('boots')}</div>
      <div class="gearChar"><img src="${SPRITE_SRC[g.img]}" alt="${g.name}"></div>
      <div class="gearSlots right">${slotCell('armor')}${slotCell('gloves')}</div>
    </div>
    <div class="gearStats">
      <span class="gStat"><i data-ic="sword"></i><em>공격력</em><b>${fmt(gAtk)}</b></span>
      <span class="gStat"><i data-ic="heart"></i><em>체력</em><b>${fmt(gHp)}</b></span>
    </div>
    <div class="gearPanel">
      <div class="gearPanelHead"><span>보유 장비</span></div>
      <div class="gearFilterRow">${filters}</div>
      ${detailHTML}
      ${filtList.length ? `<div class="gearGrid">${cards}</div>` : emptyHTML}
    </div>`;
}

/* [v79] 장수 탭 — D44 시안 1:1 (석재 단상 + 갈색 리본 이름표 + 별 5 + 스탯 박스 + 3열 카드) */
function heroSheetHTML() {
  const g = GENERALS[heroIdx];
  const KN = { green: '촉', blue: '위', red: '오' };
  const cards = HERO_ORDER.map((i) => {
    const h = GENERALS[i];
    const k = KINGDOM[i];
    const locked = !isHeroUnlocked(h.name);
    const isSel = i === heroIdx;
    return `<button class="heroCard k-${k} ${isSel ? 'sel' : ''}${locked ? ' locked' : ''}" data-hero="${i}"${locked ? ' aria-disabled="true"' : ''} aria-label="${locked ? '??? 미해금' : h.name}">
      ${locked ? '' : `<span class="hcKingdom k-${k}">${KN[k]}</span>`}
      <span class="hcArt"><img src="${SPRITE_SRC[h.img]}" alt="${locked ? '' : h.name}"></span>
      ${locked
        ? `<span class="hcLockTag"><i aria-hidden="true">${ICONS.lock}</i><em>미해금</em></span>`
        : `<span class="hcStars">${starRow(5, 5)}</span>${isSel ? '<i class="hcCheck">✓</i>' : ''}`}
      <span class="hcPlate">${locked ? '???' : h.name}</span>
    </button>`;
  }).join('');
  const gr = (GN && GN.growthAt) ? GN.growthAt(g.name, 1) : null;
  const gr2 = (GN && GN.growthAt) ? GN.growthAt(g.name, 2) : null;
  const upCost = gr && gr.nextGold != null ? gr.nextGold : null;
  const upGain = (gr && gr2 && gr2.attack > gr.attack) ? (gr2.attack - gr.attack) : null;
  const waAl = (WA && WA.allowedFor) ? WA.allowedFor(g.name) : null;
  return `
    <div class="heroSheetTop">
      <div class="heroStand">
        <img src="${SPRITE_SRC[g.img]}" alt="${g.name}">
        <div class="pedestal" aria-hidden="true"></div>
      </div>
      <div class="heroInfo">
        <div class="heroRibbon"><span>${g.name}</span></div>
        <div class="heroStars">${starRow(5, 5)}</div>
        <div class="uniqBadge"><span class="ubArt" data-ic="sword"></span><div><b>${g.base.name} · ${g.base.attack}</b><small>고유 공격</small></div></div>
        <div class="heroStats">
          <span><i data-ic="sword"></i>공격력 <b>${gr ? gr.attack : 220}</b></span>
          <span><i data-ic="heart"></i>체력 <b>${gr ? gr.hp : 1200}</b></span>
        </div>
        ${waAl ? `<small class="heroVarNote">변형 무기 허용 ${waAl.allowedCount}종${(waAl.excludedNames || []).length ? ' · 제외: ' + waAl.excludedNames.join(', ') : ''}</small>` : ''}
        <div class="heroCostRow">${upCost != null ? `<span>강화 비용</span><img class="curIcon" src="assets/ui/icon_gold.webp" alt="금화"><b>${fmt(upCost)}</b>` : '<span>최고 강화</span>'}</div>
        <div class="heroBtns">
          <button class="hBtn green" data-hero-act="upgrade"${upGain != null || upCost != null ? ` title="${upGain != null ? '공격 +' + upGain : ''}${upGain != null && upCost != null ? ' · ' : ''}${upCost != null ? '비용 금화 ' + fmt(upCost) : ''}"` : ''}>강화</button>
          <button class="hBtn gold" data-hero-act="deploy">출전 중</button>
        </div>
      </div>
    </div>
    <div class="heroCardsPanel">
      <div class="heroGrid4">${cards}</div>
    </div>`;
}

const CODEX_BOSSES = [
  /* [v82] 초기 도감은 전원 미확인(??? 0/18) — 실제 전투에서 조우하면 codexEntries 에 등록된다 */
  { name: '정원지', img: 'boss', known: false },
  { name: '배원소', img: 'bossBaewonso', known: false },
  { name: '장만성', img: 'bossJangmanseong', known: false },
  { name: '파재', img: 'bossPajae', known: false }, { name: '한충', img: 'bossHanchung', known: false },
  { name: '장보', img: 'bossJangbo', known: false },
  { name: '장량', img: 'bossJangryang', known: false }, { name: '장각', img: 'bossJanggak', known: false }
];
/* [v71] 동탁전 보스 3인(D8·D36: 화웅 → 서영 → 동탁). 이후 부 편성이라 도감에는 별도 구역·미확인으로 표시 */
const CODEX_BOSSES_DONGZHUO = [
  { name: '화웅', img: 'bossHwaeung', known: false },
  { name: '서영', img: 'bossSeoyeong', known: false },
  { name: '동탁', img: 'bossDongtak', known: false }
];
/* [v75] 2부 여포전·3부 관도대전 우두머리 7인 — part2_guandu_data.js (전용 그림은 에셋 묶음 B 합류 시 연결) */
const CODEX_BOSSES_PART2 = [
  { name: '장패', img: null, part2: true },
  { name: '진궁', img: null, part2: true },
  { name: '여포', img: PART2_BOSS_ART_MAP['여포'].key, part2: true },
  { name: '안량', img: PART2_BOSS_ART_MAP['안량'].key, part2: true },
  { name: '문추', img: PART2_BOSS_ART_MAP['문추'].key, part2: true },
  { name: '순우경', img: null, part2: true },
  { name: '원소', img: PART2_BOSS_ART_MAP['원소'].key, part2: true }
];
const CODEX_MOBS = [
  { name: '황건 졸병', img: 'enemy', kind: 'grunt', section: '황건' },
  { name: '황건 돌진병', img: 'enemySpear', kind: 'spear', section: '황건' },
  { name: '황건 궁수', img: 'enemyArcher', kind: 'archer', section: '황건' },
  { name: '방패 정예', img: 'enemyElite', kind: 'shield', section: '황건' }
];
/* [v73] 동탁전 일반몹·정예 4종 (04-enemies-bosses.md 동탁군 병사 외형 교체) */
const CODEX_MOBS_DONGZHUO = [
  { name: '동탁군 졸병', img: 'dzGrunt', kind: 'grunt', section: '동탁군' },
  { name: '동탁군 돌진병', img: 'dzSpear', kind: 'spear', section: '동탁군' },
  { name: '동탁군 궁수', img: 'dzArcher', kind: 'archer', section: '동탁군' },
  { name: '동탁군 방패 정예', img: 'dzElite', kind: 'shield', section: '동탁군' }
];
/* =========================================================
   [v74] 도감 상세 모달 — 장수·부장·몬스터·우두머리 카드를 누르면
   큰 일러스트 + 이름/자·호 + 연의·정사 고증 탭 + 우두머리 3페이즈 패턴 요약
   ========================================================= */
let CXM = { type: null, key: null, tab: null };
const CXM_TABS = {
  boss: [['romance', '연의'], ['history', '정사'], ['pattern', '패턴']],
  hero: [['romance', '연의'], ['history', '정사'], ['unique', '고유']],
  mob: [['info', '소개']],
  adj: [['info', '부장 정보']]
};
const KINGDOM_KO = { green: '촉', blue: '위', red: '오' };
function cxmMobHTML(m, kd) {
  if (!kd) return '<p class="cxmEmpty">설명이 없다.</p>';
  const rows = [`<p class="cxmText">${kd.screenDesc || ''}</p>`];
  if (kd.shot && kd.shot.pattern) {
    rows.push(`<div class="cxmSection"><span class="cxmSectionTitle">공격</span><p class="cxmText">${kd.shot.pattern} · 예고 ${kd.shot.windSec}초 · 피해 ${kd.shot.damage}</p>${kd.shot.frontNote ? `<span class="cxmSrc">${kd.shot.frontNote}</span>` : ''}</div>`);
  }
  if (kd.dash) rows.push(`<div class="cxmSection s3"><span class="cxmSectionTitle">이동</span><p class="cxmText">${kd.dash}</p></div>`);
  rows.push(`<span class="cxmSrc">${m.section === '동탁군' ? '동탁군 병사로 겉모습만 바뀐 같은 몬스터다.' : '황건적편 일반 몬스터.'}</span>`);
  return rows.join('');
}
function cxmAdjHTML(a) {
  const atk = a.attack || {}, syn = a.synergy || {};
  const sec = [];
  if (a.weaponNote) sec.push(`<span class="cxmSrc">${a.weaponNote}</span>`);
  if (atk.name) {
    sec.push(`<div class="cxmSection"><span class="cxmSectionTitle">공격</span>
      <p class="cxmText"><b>${atk.name}</b>${atk.kind ? ' · ' + atk.kind : ''}<br>${atk.screenDesc || ''}</p>
      ${(atk.intervalSec || atk.damageFlat) ? `<span class="cxmSrc">${atk.intervalSec ? atk.intervalSec + '초마다' : ''}${atk.damageFlat ? (atk.intervalSec ? ' · ' : '') + '피해 ' + atk.damageFlat + (atk.damagePct ? ' (주장 공격의 ' + atk.damagePct + '%)' : '') : ''}</span>` : ''}
    </div>`);
  } else if (a.role) {
    sec.push(`<div class="cxmSection"><span class="cxmSectionTitle">역할</span><p class="cxmText">${a.role}</p></div>`);
  }
  if (syn.name) sec.push(`<div class="cxmSection s2"><span class="cxmSectionTitle">인연</span><p class="cxmText"><b>${syn.name}</b><br>${syn.screenDesc || ''}</p></div>`);
  if (a.unlock && a.unlock.screenText) sec.push(`<div class="cxmSection s3"><span class="cxmSectionTitle">해금</span><p class="cxmText">${a.unlock.screenText}</p></div>`);
  if (a.historyNote) sec.push(`<span class="cxmSrc">${a.historyNote}</span>`);
  return sec.join('');
}
function cxmPatternHTML(bsp) {
  if (!bsp) return '<p class="cxmEmpty">패턴 자료가 없다.</p>';
  const ph = (bsp.phases || []).map((p, i) => {
    const names = (p.loop || []).map((id) => (bsp.patterns && bsp.patterns[id] ? bsp.patterns[id].name : id)).join(' · ');
    const hasFinal = (p.loop || []).some((id) => bsp.patterns && bsp.patterns[id] && bsp.patterns[id].final);
    return `<div class="cxmPhase p${i + 1}">
      <div class="cxmPhaseTop"><span class="cxmPhaseNo">${p.phase}페이즈</span><span class="cxmPhaseName">${p.name}</span><span class="cxmPhaseHp">체력 ${p.hpFromPct}% → ${p.hpToPct}%</span></div>
      <p class="cxmPhasePat">${names}</p>
      ${hasFinal ? '<span class="cxmPhaseNote">25% 이하에서 이 스테이지의 최종 패턴이 열린다.</span>' : ''}
    </div>`;
  }).join('');
  return `<p class="cxmHeadline">${bsp.epithet ? bsp.epithet + ' · ' : ''}3페이즈 패턴</p>
    ${bsp.identity ? `<p class="cxmText">${bsp.identity}</p>` : ''}
    ${ph}
    ${bsp.counterplay ? `<div class="cxmSection s3"><span class="cxmSectionTitle">대처</span><p class="cxmText">${bsp.counterplay}</p></div>` : ''}
    <span class="cxmSrc">체력 ${fmt(bsp.hp)} · 약점 ${bsp.weak || '-'}${bsp.finalBoss ? ' · 스테이지 최종 우두머리' : ''}</span>`;
}
function renderCodexModal() {
  if (!CXM.type || !CXM.key) return;
  const tabsDef = CXM_TABS[CXM.type] || [];
  const tabsEl = $('#cxmTabs'), bodyEl = $('#cxmBody');
  const art = $('#cxmArt'), img = $('#cxmImg');
  let tag = '', name = '', hanja = '', sub = '', imgKey = null, artClass = 'cxmArt', parts = {}, keys = [];
  const chips = [];
  if (CXM.type === 'boss') {
    const bInStory = STORY && STORY.boss ? STORY.boss(CXM.key) : null;
    const b = bInStory || (P2 && P2.boss ? P2.boss(CXM.key) : null);
    if (!b) { closeCodexModal(); return; }
    const bsp = (BP && BP.boss ? BP.boss(CXM.key) : null) || (P2 && P2.patterns ? P2.patterns[CXM.key] : null);
    const c = b.codex || {};
    const isPart2 = !bInStory;
    const isDong = b.team === '동탁군';
    tag = isPart2 ? ((b.team || '우두머리') + ' 대장') : (isDong ? '동탁군 대장' : '황건적 두목');
    artClass += isDong ? ' t-dongtak' : isPart2 ? ' t-part2' : ' t-hwanggeon';
    imgKey = null;
    if (b.portrait && SPRITE_SRC[b.portrait]) imgKey = b.portrait;
    else if (isPart2) {
      const cd = CODEX_BOSSES_PART2.find((x) => x.name === b.name);
      imgKey = (cd && cd.img && SPRITE_SRC[cd.img]) ? cd.img : null;
    } else imgKey = (CODEX_BOSSES.find((x) => x.name === b.name) || {}).img || 'boss';
    name = b.name; hanja = b.hanja || ''; sub = b.epithet || '';
    if (b.stage) chips.push(b.stage + ' · ' + b.wave + '웨이브');
    if (bsp && bsp.weak) chips.push('약점 ' + bsp.weak);
    if (bsp && bsp.finalBoss) chips.push('스테이지 최종 우두머리');
    keys = c.keywords || [];
    parts.romance = `<p class="cxmHeadline">${c.heading || b.name + ' 해설'}</p>
      <p class="cxmText">${c.romance || '연의 해설이 없다.'}</p>
      <span class="cxmSrc">처음 나온 곳 · ${c.firstAppearance || '기록 없음'}</span>`;
    parts.history = `<p class="cxmText">${c.history || '정사 기록이 없다.'}</p>
      <span class="cxmSrc">근거 · ${c.historicalSource || '기록 없음'}</span>`;
    parts.pattern = cxmPatternHTML(bsp);
  } else if (CXM.type === 'hero') {
    const gi = GENERALS.findIndex((g) => g.name === CXM.key);
    const g = GENERALS[gi];
    if (!g) { closeCodexModal(); return; }
    const gd = GN && GN.byName ? GN.byName[g.name] : null;
    const c = (gd && gd.codex) || {};
    const kk = KINGDOM[gi] || 'green';
    tag = (KINGDOM_KO[kk] || '') + ' 장수';
    artClass += ' t-' + kk;
    imgKey = g.img;
    name = g.name; hanja = gd ? (gd.hanja || '') : '';
    const subBits = [];
    if (gd && gd.courtesy) subBits.push('자 ' + gd.courtesy + (gd.courtesyHanja ? '(' + gd.courtesyHanja + ')' : ''));
    if (gd && gd.epithet) subBits.push('호 ' + gd.epithet);
    sub = subBits.join(' · ');
    chips.push('고유 무기 ' + g.base.name);
    if (gd && gd.grade && gd.grade.label) chips.push(gd.grade.label);
    keys = c.keywords || [];
    parts.romance = `<p class="cxmHeadline">${c.heading || g.name + ' 열전'}</p>
      <p class="cxmText">${c.romance || '연의 열전이 없다.'}</p>
      <span class="cxmSrc">처음 나온 곳 · ${c.firstAppearance || '기록 없음'}</span>`;
    parts.history = `<p class="cxmText">${c.history || '정사 기록이 없다.'}</p>
      <span class="cxmSrc">근거 · ${c.historicalSource || '기록 없음'}</span>`;
    const gr = (GN && GN.growthAt) ? GN.growthAt(g.name, 1) : null;
    parts.unique = `<div class="cxmSection"><span class="cxmSectionTitle">고유 공격</span>
        <p class="cxmHeadline">${g.base.name} · ${g.base.attack} (${g.base.attr})</p>
        <p class="cxmText">${g.base.desc || ''}${gd && gd.base && gd.base.feature ? ' — ' + gd.base.feature : ''}</p>
      </div>
      <div class="cxmSection s2"><span class="cxmSectionTitle">고유 특성</span>
        <p class="cxmHeadline">${g.passiveName}</p>
        <p class="cxmText">${g.passiveEff || ''}</p>
      </div>
      ${gr ? `<div class="cxmSection s3"><span class="cxmSectionTitle">1단계 능력치</span><p class="cxmText">공격력 ${gr.attack} · 체력 ${gr.hp}</p></div>` : ''}
      ${gd && gd.weaponNote ? `<span class="cxmSrc">무기 고증 · ${gd.weaponNote}</span>` : ''}`;
  } else if (CXM.type === 'mob') {
    const m = CODEX_MOBS.concat(CODEX_MOBS_DONGZHUO).find((x) => x.name === CXM.key);
    if (!m) { closeCodexModal(); return; }
    const kd = (WV && WV.enemyKinds && m.kind) ? WV.enemyKinds[m.kind] : null;
    tag = m.section === '동탁군' ? '동탁군 몬스터' : '황건적 몬스터';
    artClass += ' t-mob';
    imgKey = m.img;
    name = m.name;
    sub = kd ? (kd.role || '') : '일반 몬스터';
    if (kd) {
      chips.push('체력 ×' + kd.hpMul, '속도 ×' + kd.speedMul);
      chips.push(kd.ranged ? '원거리 공격' : '탄 없음');
    }
    parts.info = cxmMobHTML(m, kd);
  } else if (CXM.type === 'adj') {
    const a = adjutantInfo(CXM.key);
    if (!a) { closeCodexModal(); return; }
    tag = '부장 후보';
    artClass += ' t-adj';
    imgKey = (a.img && SPRITE_SRC[a.img]) ? a.img : null;
    name = a.name;
    sub = [a.team || '', (a.weapon && a.weapon !== '미정') ? '무기 ' + a.weapon : '', a.relation || ''].filter(Boolean).join(' · ');
    if (a.role) chips.push(a.role);
    if (a.unlock && a.unlock.screenText) chips.push('해금 ' + a.unlock.screenText);
    parts.info = cxmAdjHTML(a);
  } else { closeCodexModal(); return; }

  $('#cxmTag').textContent = tag;
  $('#cxmName').textContent = name;
  const hj = $('#cxmHanja'); hj.textContent = hanja || ''; hj.style.display = hanja ? '' : 'none';
  const sb = $('#cxmSub'); sb.textContent = sub || ''; sb.style.display = sub ? '' : 'none';
  $('#cxmChips').innerHTML = chips.map((x) => `<span class="cxmChip">${x}</span>`).join('');
  if (imgKey && SPRITE_SRC[imgKey]) { art.className = artClass; img.src = SPRITE_SRC[imgKey]; img.alt = name; }
  else { art.className = artClass + ' no-img'; img.removeAttribute('src'); img.alt = ''; }
  if (tabsDef.length > 1) {
    tabsEl.style.display = '';
    tabsEl.innerHTML = tabsDef.map(([id, label]) => `<button type="button" class="cxmTab${id === CXM.tab ? ' on' : ''}" data-cxm-tab="${id}">${label}</button>`).join('');
  } else { tabsEl.style.display = 'none'; tabsEl.innerHTML = ''; }
  let html = parts[CXM.tab] || '';
  if (keys.length) html += `<span class="cxmKeys">키워드 · ${keys.join(' · ')}</span>`;
  bodyEl.innerHTML = html || '<p class="cxmEmpty">해설이 없다.</p>';
  bodyEl.scrollTop = 0;
  injectIcons($('#codexModal'));
}
function openCodexModal(type, key) {
  CXM = { type, key, tab: (CXM_TABS[type] && CXM_TABS[type][0]) ? CXM_TABS[type][0][0] : null };
  renderCodexModal();
  $('#codexModal').classList.remove('hidden');
  sfx('pick');
}
function closeCodexModal() {
  $('#codexModal').classList.add('hidden');
  CXM = { type: null, key: null, tab: null };
}
/* [v82] 도감 조우 해금 — 실제 전투에서 적(일반 몹·보스)을 만나면 이름을 도감에 등록한다 */
function codexSeen(name) {
  if (!name) return false;
  if (PROG && PROG.state && PROG.state.counters && Array.isArray(PROG.state.counters.codexEntries)) {
    return PROG.state.counters.codexEntries.indexOf(name) >= 0;
  }
  return false;
}
function markCodexSeen(name) {
  if (!name || codexSeen(name)) return false;
  if (PROG && typeof PROG.recordCodexEntry === 'function') {
    try { const r = PROG.recordCodexEntry(name); return !!(r && r.ok); } catch (e) { return false; }
  }
  return false;
}
/* [v79] 도감 탭 — D44 시안 1:1 (용 문양 머리 + 장수·부장·몬스터 탭 + 수집률 + 금테 카드)
   미확인 항목은 가짜 검은 자루 대신 실제 캐릭터 이미지를 블랙 실루엣(외곽선 유지) + ? 로 표시한다. */
function codexHTML() {
  const tabs = `<div class="codexTabs">
      <button class="cxTab cxTabHero ${codexTab === 'hero' ? 'on' : ''}" data-cx="hero">장수</button>
      <button class="cxTab cxTabSub ${codexTab === 'sub' ? 'on' : ''}" data-cx="sub">부장</button>
      <button class="cxTab cxTabMon ${codexTab === 'monster' ? 'on' : ''}" data-cx="monster">몬스터</button>
    </div>`;
  const progress = (count, total) => {
    const pct = total ? Math.round(count / total * 100) : 0;
    return `<div class="cxProgress">
      <div class="cxCount">수집 <b>${count}</b> / ${total}</div>
      <div class="cxTrack"><div class="cxFill" style="width:${pct}%"></div><em>${pct}%</em></div>
    </div>`;
  };
  /* 미확인 카드 — 실제 캐릭터 이미지의 블랙 실루엣 + 금색 ? 오버레이 */
  const unknownCard = (name, imgKey, extraCls = '') => `<div class="cxCard unknown${extraCls ? ' ' + extraCls : ''}" title="??? 미확인">
      <div class="cxArt">${imgKey && SPRITE_SRC[imgKey] ? `<img class="cxSilImg" src="${SPRITE_SRC[imgKey]}" alt="">` : ''}<span class="cxQ">?</span></div>
      <div class="cxPlate">???</div>
      <small class="cxNo">미확인</small>
    </div>`;
  if (codexTab === 'monster') {
    const allBosses = CODEX_BOSSES.concat(CODEX_BOSSES_DONGZHUO, CODEX_BOSSES_PART2);
    /* [v82] 초기 0 / 18 — 실제 조우(codexEntries)한 우두머리만 확인됨으로 센다 */
    const known = allBosses.filter((b) => codexSeen(b.name)).length;
    const bossCard = (b) => {
      if (!codexSeen(b.name)) return unknownCard(b.name, b.img || null);
      if (b.part2) {
        const hasArt = b.img && SPRITE_SRC[b.img];
        return `<div class="cxCard known part2" data-cx-open="boss" data-cx-key="${b.name}" role="button" tabindex="0" title="${b.name} 연의·정사 해설과 패턴 보기">
          <div class="cxArt">${hasArt ? `<img src="${SPRITE_SRC[b.img]}" alt="${b.name}">` : `<span class="cxInitial">${b.name.charAt(0)}</span>`}</div>
          <div class="cxPlate">${b.name}</div><div class="cxStars">${starRow(3)}</div><small class="cxOk">확인됨</small></div>`;
      }
      return `<div class="cxCard known" data-cx-open="boss" data-cx-key="${b.name}" role="button" tabindex="0" title="연의·정사 해설과 패턴 보기">
        <div class="cxArt"><img src="${SPRITE_SRC[b.img]}" alt="${b.name}"></div>
        <div class="cxPlate">${b.name}</div><div class="cxStars">${starRow(3)}</div><small class="cxOk">확인됨</small></div>`;
    };
    const cards = CODEX_BOSSES.map(bossCard).join('');
    const dongCards = CODEX_BOSSES_DONGZHUO.map(bossCard).join('');
    const p2Cards = CODEX_BOSSES_PART2.map(bossCard).join('');
    const mobCard = (m) => {
      /* [v82] 일반 몬스터도 초기 미확인(??? 실루엣) — 전투에서 조우하면 해금 */
      if (!codexSeen(m.name)) return unknownCard(m.name, m.img, 'mob');
      return `<div class="cxCard mob" data-cx-open="mob" data-cx-key="${m.name}" role="button" tabindex="0" title="${m.name} 소개 보기">
        <div class="cxArt"><img src="${SPRITE_SRC[m.img]}" alt="${m.name}"></div>
        <div class="cxPlate">${m.name}</div><small class="cxOk">확인됨</small></div>`;
    };
    const mobs = CODEX_MOBS.map(mobCard).join('');
    const dzMobs = CODEX_MOBS_DONGZHUO.map(mobCard).join('');
    return `${tabs}
      ${progress(known, allBosses.length)}
      <div class="cxSectionTitle">황건적 두목</div>
      <div class="codexGrid">${cards}</div>
      <div class="cxSectionTitle">동탁 토벌</div>
      <div class="codexGrid">${dongCards}</div>
      <div class="cxSectionTitle">2부 여포전 · 3부 관도대전</div>
      <div class="codexGrid">${p2Cards}</div>
      <div class="cxSectionTitle">일반 몬스터</div>
      <div class="codexGrid mobGrid">${mobs}</div>
      <div class="cxSectionTitle">동탁군 몬스터</div>
      <div class="codexGrid mobGrid">${dzMobs}</div>
      <p class="cxTapHint">카드를 누르면 큰 그림과 연의·정사 해설, 우두머리 3페이즈 패턴이 열린다.</p>`;
  }
  if (codexTab === 'hero') {
    const heroTotal = GENERALS.length;
    const unlockedCount = GENERALS.filter((h) => isHeroUnlocked(h.name)).length;
    const cards = GENERALS.map((h, i) => {
      const kd = (GN && GN.byName && GN.byName[h.name] && GN.byName[h.name].kingdomKey) ? GN.byName[h.name].kingdomKey : KINGDOM[i];
      if (!isHeroUnlocked(h.name)) return unknownCard(h.name, h.img, `cxHero k-${kd}`);
      return `<div class="cxCard cxHero known k-${kd}" data-cx-open="hero" data-cx-key="${h.name}" role="button" tabindex="0" title="${h.name} 열전 보기">
        <div class="cxArt"><img src="${SPRITE_SRC[h.img]}" alt="${h.name}"></div>
        <div class="cxPlate">${h.name}</div>
        <div class="cxStars">${starRow(3)}</div>
        <small class="cxOk">확인됨</small>
      </div>`;
    }).join('');
    return `${tabs}
      ${progress(unlockedCount, heroTotal)}
      <div class="codexGrid">${cards}</div>
      <p class="cxTapHint">장수 카드를 누르면 큰 그림과 연의·정사 열전이 열린다.</p>`;
  }
  /* [v75] 부장 탭 — 관평·장포·전위 3인(에셋 assets/adjutants/{guanping,zhangbao_jr,dianwei}) */
  const subs = ADJUTANT_CODEX;
  const subUnlocked = (PROG && PROG.state && PROG.state.counters && Array.isArray(PROG.state.counters.subGeneralsUnlocked))
    ? PROG.state.counters.subGeneralsUnlocked : [];
  const subCards = subs.map((a) => {
    const known = subUnlocked.indexOf(a.name) >= 0;
    if (!known) return unknownCard(a.name, (a.img && SPRITE_SRC[a.img]) ? a.img : null, 'cxSub');
    return `<div class="cxCard cxSub known" data-cx-open="adj" data-cx-key="${a.name}" role="button" tabindex="0" title="${a.name} 정보 보기">
      <div class="cxArt"><img src="${SPRITE_SRC[a.img]}" alt="${a.name}"></div>
      <div class="cxPlate">${a.name}</div>
      <small class="cxOk">확인됨</small></div>`;
  }).join('');
  return `${tabs}
    <div class="cxLock"><span class="cxLockArt" data-ic="lock"></span><b>부장 슬롯</b><p>업적을 달성하면 부장 4칸이 열린다.</p></div>
    <div class="cxSectionTitle">부장 후보</div>
    <div class="codexGrid">${subCards}</div>
    <p class="cxTapHint">업적을 달성해 부장을 해금하면 카드를 눌러 공격·인연·해금 정보를 볼 수 있다.</p>`;
}

function buy(id) {
  const item = SHOP.find((s) => s.id === id); if (!item || item.price == null) return;
  if (SAVE.gold < item.price) { toast('금화가 모자라다'); return; }
  SAVE.gold -= item.price;
  toast('상자는 다음 장에서 연다 (체험판)');
  saveNow(); renderLobby(); openSheet('shop');
}

/* =========================================================
   전투 엔진
   ========================================================= */
const cv = $('#cv');
const ctx = cv.getContext('2d');
let W = 430, H = 932, DPR = 1;
/* [v58] 모바일 웹 캔버스 성능 최적화 상한 */
const DPR_CAP = 1.5;        // 1) 고해상도(DPR 3 등) 기기 픽셀 처리량 제한
const MAX_PARTICLES = 60;   // 4) 타격 파편 최대 60개
const MAX_FLOATS = 25;      // 4) 데미지 팝업 최대 25개
const MAX_RIBBON = 4;       // [v103] 유도 구슬 꼬리 6점→10px에서 4점·폭 6px로 슬림화
const MAX_VFX = 20;         // 4) 동시 fx 스트립 최대 20개
let bg = null;
const _plx = { far: null, mid: null, near: null };   // [v58] 패럴랙스 타일 캐시
let S = null;
let lastT = performance.now();
let hintShown = false;

function resize() {
  const r = $('#frame').getBoundingClientRect();
  W = Math.max(320, Math.round(r.width));
  H = Math.max(460, Math.round(r.height));
  ENGAGE_Y = Math.round(H * 0.22);   // [v103] 진입 무적선 — HUD 바로 아래(화면 22%, H=932 → 205px)
  DPR = Math.min(DPR_CAP, window.devicePixelRatio || 1);   // [v58] DPR 캡 1.5
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  _plx.far = _plx.mid = _plx.near = null;   // [v58] 화면 크기·DPR 확정 시 패럴랙스 타일 캐시 재생성
  if (typeof _fgCache !== 'undefined') _fgCache.key = '';   // [v86] 좌우 전경 테두리 타일 재생성
  buildBG();
  if (S) clampPlayer();
}
function rnd(a, b) { return a + Math.random() * (b - a); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
/* [v58] 4) 매 프레임 filter() 새 배열 할당 대신 in-place 정리 */
function pruneArr(arr, alive) {
  let n = 0;
  for (let i = 0; i < arr.length; i++) {
    const it = arr[i];
    if (alive(it)) { arr[n] = it; n++; }
  }
  arr.length = n;
}

/* ---------- 전장 배경 (한 번만 그려 캐시) ---------- */
function buildBG() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  // 모래 바닥
  const base = g.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#f6e0ae'); base.addColorStop(.4, '#efd198'); base.addColorStop(1, '#d6b077');
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // 위쪽 햇빛
  const glow = g.createRadialGradient(W * .72, H * .12, 10, W * .72, H * .12, H * .85);
  glow.addColorStop(0, 'rgba(255,252,225,.85)'); glow.addColorStop(.45, 'rgba(255,248,215,.28)'); glow.addColorStop(1, 'rgba(255,248,215,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // 모래 결 (얕은 곡선 무늬)
  for (let i = 0; i < 9; i++) {
    const y = H * (.24 + i * .085);
    g.beginPath();
    g.moveTo(-30, y);
    g.bezierCurveTo(W * .3, y - 18, W * .66, y + 22, W + 30, y - 8);
    g.strokeStyle = i % 2 === 0 ? 'rgba(255,250,226,.16)' : 'rgba(180,140,84,.07)';
    g.lineWidth = i % 2 === 0 ? 12 : 9;
    g.lineCap = 'round';
    g.stroke();
  }
  // 밝은 모래 반짝임
  for (let i = 0; i < 5; i++) {
    const x = rnd(0, W), y = rnd(H * .3, H * .95), r = rnd(50, 120);
    const rg = g.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgba(255,252,230,.35)'); rg.addColorStop(1, 'rgba(255,252,230,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // 모래 알갱이
  for (let i = 0; i < 700; i++) {
    const x = rnd(0, W), y = rnd(0, H), r = rnd(.5, 1.8);
    g.beginPath(); g.arc(x, y, r, 0, 7);
    g.fillStyle = Math.random() < .5 ? 'rgba(178,138,84,.30)' : 'rgba(255,252,230,.65)';
    g.fill();
  }
  // 자갈
  for (let i = 0; i < 26; i++) {
    const x = rnd(10, W - 10), y = rnd(H * .3, H - 16), r = rnd(2.5, 6);
    g.beginPath(); g.ellipse(x, y, r, r * .78, rnd(0, 3), 0, 7);
    g.fillStyle = '#d7cbb2'; g.fill();
    g.strokeStyle = 'rgba(140,120,86,.55)'; g.lineWidth = 1.4; g.stroke();
  }
  // 풀포기
  for (let i = 0; i < 44; i++) {
    const leftSide = i % 2 === 0;
    const x = leftSide ? rnd(0, W * .22) : rnd(W * .78, W);
    const y = rnd(H * .3, H - 6), s = rnd(.7, 1.25);
    g.strokeStyle = Math.random() < .5 ? '#8dbf4d' : '#6fa93c'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      g.beginPath(); g.moveTo(x + k * 3 * s, y);
      g.quadraticCurveTo(x + k * 7 * s, y - 11 * s, x + k * 11 * s, y - 19 * s); g.stroke();
    }
  }
  // 나무 울타리
  const fence = (x, y, w) => {
    g.strokeStyle = '#8a5a2b'; g.lineCap = 'round';
    for (let i = 0; i <= w; i += 17) {
      g.lineWidth = 6; g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + 3, y - 19); g.stroke();
      g.strokeStyle = 'rgba(255,220,160,.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + i - 1, y); g.lineTo(x + i + 2, y - 18); g.stroke();
      g.strokeStyle = '#8a5a2b';
    }
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + w, y - 9); g.stroke();
    g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + w, y - 16); g.stroke();
  };
  fence(W - 132, H - 40, 104); fence(52, H - 26, 78);
  // 깃발
  const banner = (x, y, col) => {
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 66); g.stroke();
    g.beginPath(); g.moveTo(x + 2, y - 64); g.lineTo(x + 34, y - 55); g.lineTo(x + 2, y - 30); g.closePath();
    g.fillStyle = col; g.fill();
    g.strokeStyle = 'rgba(43,26,14,.5)'; g.lineWidth = 2.5; g.stroke();
  };
  banner(W * .2, H - 100, '#e8402e');
  banner(W - 30, H * .38, '#e8b422');
  banner(W * .84, H - 150, '#2f8f36');
  // 바위
  const rock = (x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(-26, 12); g.quadraticCurveTo(-24, -14, 0, -18); g.quadraticCurveTo(24, -14, 26, 12); g.closePath();
    g.fillStyle = '#d3c9b1'; g.strokeStyle = '#8a7c60'; g.lineWidth = 3; g.fill(); g.stroke();
    g.restore();
  };
  rock(W * .8, H - 190, .9); rock(34, H - 176, .62);
  g.fillStyle = 'rgba(90,70,40,.5)'; g.font = 'bold 20px Jua, sans-serif'; g.textAlign = 'center';
  g.fillText('義', W * .8, H - 182);
  // 통
  const barrel = (x, y) => {
    g.fillStyle = '#b5713a'; g.strokeStyle = '#5a3a1a'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x - 14, y - 24, 28, 26, 4); g.fill(); g.stroke();
    g.strokeStyle = '#7a4a1e'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x - 14, y - 16); g.lineTo(x + 14, y - 16); g.stroke();
    g.beginPath(); g.moveTo(x - 14, y - 6); g.lineTo(x + 14, y - 6); g.stroke();
  };
  barrel(30, H - 44);
  // 가장자리 어둡게
  const vg = g.createRadialGradient(W / 2, H * .45, H * .22, W / 2, H * .5, H * .78);
  vg.addColorStop(0, 'rgba(90,60,20,0)'); vg.addColorStop(1, 'rgba(90,60,20,.22)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  bg = c;
}

/* ---------- 게임 상태 ---------- */
/* [v59] 사운드는 sfx.js의 window.SFX.play(...) 단일 경로만 사용한다.
   기존 자체 WebAudio 타격음(playHitSfx · 자체 AudioContext 생성)은 완전히 삭제 — 효과음 이중 중첩 방지. */
const _sfxLast = {};
function sfx(name, minMs) {
  if (!SAVE.sfx || !window.SFX || typeof window.SFX.play !== 'function') return;
  if (minMs) {
    const now = performance.now();
    if (_sfxLast[name] && now - _sfxLast[name] < minMs) return;
    _sfxLast[name] = now;
  }
  try { window.SFX.play(name); } catch (e) { /* 무시 */ }
}
function triggerJuice(hitstopSec, shakePx, vibMs) {
  if (!S) return;
  if (hitstopSec > 0) S.hitstop = Math.max(S.hitstop || 0, hitstopSec);
  if (shakePx > 0) S.shake = Math.max(S.shake || 0, shakePx);
  if (vibMs > 0 && navigator.vibrate && SAVE.vib) navigator.vibrate(vibMs);
}
function newGame() {
  S = {
    t: 0, wave: 1, state: 'play',  startAt: performance.now(), firstDragMs: null, guideGone: false, guideRefX: null, guideRefY: null, revived: false, kills: 0, gold: 0, hitTaken: 0, bossKills: [],
    hitstop: 0, shake: 0, firstLvAt: null, bossAI: null, burnZones: [], poisonZones: [], relics: {}, forceAttr: null,
    variants: {}, supports: [], enemies: [], bullets: [], ebullets: [], ebursts: [], gems: [], trails: [], volleys: [], shocks: [],
    floats: [], particles: [], rings: [], vfx: [], box: null, boss: null, pending: 0, rouletteCount: 0, spawnLeft: 0, spawnT: 0, hurtCd: 0, spawnIdx: 0, rowSpeed: 0, rowPlan: null, atkCd: 0, waveT: 0, spawnQueue: [], waveBreak: 0, bossBreakArmed: false,
    /* [v102] 시작 연출 0~0.8초 미션 목표 배너 + 자동 발사·전진 후 바로 전투(초기 무기 3택 없음) — 첫 선택은 첫 레벨업 */
    introT: 0, introDone: false, introMoved: false, waveEscapes: 0, missionHidden: false,
    swing: { t: 1, life: 0.12, side: 1, ang: -Math.PI / 2 }, swingSide: 1, _poisonLastAt: -9,
    player: { x: W / 2, y: H * .66, r: 15, hp: 1200, maxhp: 1200, speed: 250, level: 1, exp: 0, px: W / 2, py: H * .66, vx: 0, vy: 0, moveAmt: 0, hitT: 0, atkT: 0, atkPose: 0, walkT: 0, recoil: 0, hitFlash: 0 }
  };
  /* [v75] 장비 스탯(장착 4부위 합산)을 전투 시작 체력·공격력에 반영한다 */
  if (PROG && PROG.getTotalStats) {
    const fin = PROG.getTotalStats().final;
    if (fin) {
      S.player.maxhp = Math.round(1200 + (fin.hp - 1200));
      S.player.hp = S.player.maxhp;
    }
  }
  /* 병량 소모 없음 */
  saveNow();
  /* [v88] QA 전용 — ?variants=... 로 시작 변형 중첩을 메모리에만 부여 */
  Object.keys(QA_VARIANTS).forEach((id) => { S.variants[id] = QA_VARIANTS[id]; });
  if (GENERALS[heroIdx].passive === 'spd') S.player.speed *= 1.12;
  // QA용: ?wave=5 처럼 웨이브를 지정해 보스 화면을 바로 확인할 수 있다
  const qa = parseInt(new URLSearchParams(location.search).get('wave') || '0', 10);
  const qaWave = (qa >= 1 && qa <= 15);
  if (!qaWave) { S.wave = 1; }   // [v99] 인트로 동안엔 아직 웨이브 1 편성이 시작되지 않는다(1.8초 후 startWave(1))
  else { S.player.level = Math.min(MAX_LEVEL, qa + 2); startWave(qa); }
  renderSlots(); syncHUD();
  $('#lobby').classList.add('hidden');
  $('#battle').classList.remove('hidden');
  $('#topBar').classList.add('hidden');
  $('#tabBar').classList.add('hidden');
  $('#sheet').classList.add('hidden');
  $('#topBar').className = 'lbTop theme-lobby hidden';
  $('#tabBar').className = 'tabs theme-lobby hidden';
  const dh = $('#dragHint'); if (dh) dh.style.opacity = '0';   // [v102] 하단 알약 문구 폐기 — 장수 주변 드래그 손가락 가이드(캔버스)로 대체
  hintShown = false;
  if (window.BGM) window.BGM.setScene(S.boss ? 'boss' : 'battle');   // [v70] 로비 → 전투 테마 전환 · [v73] ?wave= 보스 웨이브로 바로 시작하면 보스 테마
  const entryLine = STAGE_DATA && STAGE_DATA.entryLine;   // [v73] D15 입장 1문장 (story_dialogues.js)
  if (entryLine) toast(entryLine, 2600);
  /* [v88] QA: ?box=1 — 보급 상자 검증용으로 플레이어 바로 앞에 보급 상자를 놓는다(메모리에서만) */
  if (new URLSearchParams(location.search).get('box') === '1') S.box = { x: S.player.x, y: S.player.y - 30, r: 20 };
  /* [v99] 시작 연출 — 0~1.8초 미션 목표 배너 + 기본 무기 발사, 1.8초에 초기 무기 3택 팝업(update가 전환) */
  showMission();
  if (qaWave) { S.introDone = true; S.introT = INTRO_SEC; hideMission(); S.startAt = performance.now(); S.guideRefX = S.player.x; S.guideRefY = S.player.y; if (qa > 1) S.guideGone = true; }   // QA ?wave= 직행 · [v103b] W2 이상 점프 시 드래그 가이드 미표시
}
/* [v99] 미션 목표 배너 — 시작 연출(0~1.8초) 동안 화면 중앙에 표시한다. 초기 무기 3택 팝업이 뜨면 사라진다 */
function showMission() {
  const mb = $('#missionBanner'); if (!mb) return;
  const txt = $('#missionText');
  if (txt) {
    if (ACTIVE_STAGE === '1-1' || !STAGE_DATA) txt.innerHTML = '<span class="hl">적을 처치</span>하고 살아남으세요!';
    else if (STAGE_DATA.entryLine) txt.textContent = STAGE_DATA.entryLine;
    else txt.innerHTML = MAP_THEME === 'dongzhuo' ? '<span class="hl">동탁군</span>을 모두 물리치고 성문을 여세요!' : '<span class="hl">황건적</span>을 모두 물리치고 보스를 격파하세요!';
  }
  mb.classList.remove('hidden');
  mb.style.animation = 'none'; void mb.offsetWidth; mb.style.animation = '';
}
function hideMission() { const mb = $('#missionBanner'); if (mb) mb.classList.add('hidden'); }

function startWave(n) {
  if (n > 1) S.guideGone = true;   // [v103b] 드래그 가이드는 1웨이브에서만 — 2웨이브 이후 영구 소멸
  S.wave = n; S.spawnT = 0; S.enemies = S.enemies.filter((e) => e.boss); S.ebullets = []; S.ebursts = []; S.spawnIdx = 0; S.rowSpeed = 0; S.rowPlan = null; S.poisonZones = [];
  S.waveBreak = 0; S.bossBreakArmed = false;   // [v98] 웨이브 전환 브레이크 초기화
  S.waveHealGiven = false;                      // [v102] 웨이브 클리어 회복 1회 지급 플래그
  /* [v93] 웨이브 시작 시 편대 편성 큐를 1회 생성한다(틱마다 확률 추첨 폐기) */
  S.waveT = 0; S.spawnQueue = buildWaveQueue(n); S.spawnLeft = S.spawnQueue.length;
  const boss = BOSSES[n];
  if (boss) {
    // [v59] 보스는 화면 상단 고정 구역(y 140~240px)에서만 이동·공격 — 플레이어를 추격하지 않는다
    // [v70] QA ?boss=pajae|hanchung 으로 1-2 보스(파재·한충) 아트를 바로 확인
    // [v71] QA ?boss=hwaeung|seoyeong|dongtak 로 동탁전 보스 3인 아트도 바로 확인
    const bname = QA_BOSS_NAME[QA_BOSS] || boss.name;
    S.boss = {
      x: W / 2, y: 96, r: 30, hp: boss.hp, maxhp: boss.hp, name: bname, drop: BOSS_DROP_SEC,   // [v103] 상단 하강 등장 0.8초
      boss: true, speed: n === 15 ? 46 : 36, weak: ['낙뢰', '불', '물'][Math.max(0, Math.min(2, n / 5 - 1))], t: 0, seed: Math.random() * 9,
      wind: 0, windMax: 0, pattern: null, aimA: Math.PI / 2, cd: 2.0, bossAlt: false, phase: 1, phaseName: '',
      walkT: rnd(0, 2), fireKick: 0, dash: 0, vx: 0, vy: 0,
      ringN: n >= 15 ? 14 : n >= 10 ? 12 : 10, ringOff: Math.random() * Math.PI * 2
    };
    S.enemies.push(S.boss);
    markCodexSeen(bname);   /* [v82] 우두머리 조우 → 도감 해금 */
    /* [v75] 우두머리 AI 모듈 연결 — 3페이즈·7패턴·예고·탄 상한 120발 (보스 11인 + 2부·3부 7인) */
    S.bossAI = null;
    if (BossAI && BossAI.create) {
      const ai = BossAI.create(bname, {
        screenW: W, screenH: H, playerRadius: S.player.r,
        arena: { left: bossLaneInset(), right: W - bossLaneInset(), top: 70, bottom: H - 70 },   // [v93] 돌진 레일 벽
        getBulletCount: function () { return S && S.ebullets ? S.ebullets.length : 0; },
        getSummonAlive: function () { return S && S.enemies ? S.enemies.filter((x) => x.summoned).length : 0; }
      });
      if (ai && ai.valid) {
        S.bossAI = ai;
        const ph = ai.getPhase();
        if (ph) { S.boss.phase = ph.phase; S.boss.phaseName = ph.name; }
      }
    }
    showBanner();
    sfx('boss_warn');
    if (window.BGM) window.BGM.setScene('boss');   // [v73] 보스 등장 → 보스전 전용 BGM(bgm_boss)으로 전환
  } else {
    S.boss = null;
    S.bossAI = null;
    S.burnZones = [];
  }
  /* [v94b] 보스 보급 3회 — 보스 웨이브 W5·W10·W15 시작에만 보급 상자가 떨어진다(무작위 추가 상자 폐기, 판당 정확히 3회) */
  if ([5, 10, 15].includes(n)) S.box = { x: rnd(enemyLaneInset(), W - enemyLaneInset()), y: rnd(170, H * .6), r: 20 };   // [v87] 상자도 레인 안쪽
  if (S.box) toast('본진에서 보급이 도착했습니다', 1800);   // [v88] 보급 상자 등장 문구 통일
  syncHUD();
}
function showBanner() {
  const b = $('#banner');
  const nmEl = $('#bannerName');
  const bn = (S && S.boss) ? S.boss.name : '';
  const bstory = ((STORY && STORY.boss) ? STORY.boss(bn) : null) || ((P2 && P2.boss) ? P2.boss(bn) : null);
  /* [v75] 2부·3부 우두머리(여포·안량·문추·원소·장패·진궁·순우경)는 CutsceneUI 띠로 별칭·대사 1줄을 보여 준다 */
  if (P2 && P2.boss && P2.boss(bn)) {
    b.classList.add('hidden');
    if (CUTUI && CUTUI.showBossBanner) CUTUI.showBossBanner(bn);
    return;
  }
  if (nmEl) nmEl.textContent = bn ? ((DONGZHUO_BOSSES.includes(bn) ? '동탁군 대장 ' : '황건 대장 ') + bn) : '강적 출현';
  const lineEl = $('#bannerLine');   // [v73] D15 보스 등장 띠 대사 1줄 (story_dialogues.js)
  if (lineEl) lineEl.textContent = (bstory && bstory.intro) ? bstory.intro : '';
  b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(showBanner._t); showBanner._t = setTimeout(() => b.classList.add('hidden'), 2200);
}

/* =========================================================
   [v75] 우두머리 AI 모듈(boss_ai.js) 연동
   · fire -> 적 탄 추가 / bulletPurge -> 오래된 탄 정리
   · telegraph -> 공격 자세·예고(wind) / groundBurst·burnStart·playerHit·summon 처리
   · drawTelegraphs 는 drawTelegraphs() 안에서 호출
   ========================================================= */
const EBULLET_CAP = 120;   // [v75] boss_patterns·part2 conventions.globalProjectileCap
function spawnGroundBurstFx(x, y, radius, kind) {
  if (!S) return;
  const r = radius || 44;
  S.rings.push({ x, y, r0: r * 0.35, r1: r * 1.15, t: 0, life: 0.34 });
  /* [v91] 뭉게구름 폭발 스프라이트·파편 제거 — 선명한 링 + 짧은 스파크만 */
  addVfx({ type: 'spark', x, y, rot: 0, color: '#ffb060', size: Math.max(16, r * 0.45), lines: 5, dur: 0.16 });
  sfx('hit', 90);
  if (S.shake < 3) S.shake = 3;
}
function spawnMinion(unit, x, y, lifeSec) {
  if (!S) return;
  if (S.enemies.filter((e) => e.summoned).length >= 8) return;
  const w = S.wave;
  const baseHp = ENEMY_HP[Math.max(0, Math.min(ENEMY_HP.length - 1, w - 1))];
  const hp = Math.round(baseHp * 0.8);
  S.enemies.push({
    x: enemyClampX(x), lane: 2, y: Math.max(ENTER_Y + 24, y + 26), r: 14, hp, maxhp: hp,   // [v87] 테두리 안쪽 클램프
    speed: rnd(42, 60), vy: 0, kind: 'grunt', hitT: 0, hitFlash: 0, vx: 0, weak: ATTRS[Math.floor(Math.random() * ATTRS.length)],
    t: 0, seed: rnd(0, 9), push: 0, wind: 0, windMax: 0, pattern: null, aimA: Math.PI / 2, walkT: rnd(0, 2), fireKick: 0, dash: 0, cd: 0,
    state: 'march', stT: 0, stateDur: 0, stopY: H + 80, lockX: null, lockY: null, dirX: 0, dirY: 1, railLen: 0, traveled: 0,
    summoned: true, life: (typeof lifeSec === 'number' && lifeSec > 0) ? lifeSec : 12
  });
}
function onBossEvent(ev) {
  if (!S || !ev) return;
  const boss = S.boss;
  switch (ev.type) {
    case 'phase':
      if (boss) { boss.phase = ev.to; boss.phaseName = ev.name || ''; }
      toast(ev.to + '페이즈 · ' + (ev.name || ''), 1400);
      break;
    case 'telegraph':
      if (boss) { boss.wind = ev.duration; boss.windMax = ev.duration; boss.pattern = 'mod_' + ev.patternType; }
      sfx('shoot', 160);
      break;
    case 'fire': {
      const b = ev.bullet;
      if (!b) break;
      /* [v101] 보스 탄막도 보고 피할 수 있는 속도(최대 240px/s)로 제한 */
      let bvx = b.vx, bvy = b.vy;
      const bsp = Math.hypot(bvx, bvy);
      if (bsp > 240) { const k = 240 / bsp; bvx *= k; bvy *= k; }
      S.ebullets.push({ x: b.x, y: b.y, vx: bvx, vy: bvy, r: b.r, dmg: b.dmg, kind: b.kind, t: 0, trail: [], boss: true });
      if (boss) boss.fireKick = 1;
      break;
    }
    case 'bulletPurge': {
      const n = Math.min(S.ebullets.length, Math.max(0, ev.count | 0));
      if (n > 0) S.ebullets.splice(0, n);
      break;
    }
    case 'groundBurst':
      spawnGroundBurstFx(ev.x, ev.y, ev.radius, ev.projectileKind);
      break;
    case 'burnStart':
      S.burnZones = S.burnZones || [];
      S.burnZones.push({ x: ev.x, y: ev.y, radius: ev.radius, dmg: ev.damage, dur: ev.duration, t: ev.duration, tick: 0 });
      break;
    case 'burnEnd':
      if (S.burnZones) S.burnZones = S.burnZones.filter((z) => !(Math.abs(z.x - ev.x) < 2 && Math.abs(z.y - ev.y) < 2));
      break;
    case 'playerHit':
      /* [v93] 접촉 피해 중복 차단 — 보스 돌진·장판 피해는 hurtCd 안에서 1회만 들어간다 */
      if (ev.source === 'dash' || ev.source === 'groundZone') {
        if (S.hurtCd <= 0) { hurt(ev.damage); S.hurtCd = HURT_IFRAME; }
      }
      break;
    case 'chargeStart':
      if (boss) boss.fireKick = Math.max(boss.fireKick || 0, 0.6);
      sfx('shoot', 140);
      break;
    case 'dashStart':
      triggerJuice(0, 3, 20);
      sfx('shoot', 120);
      break;
    case 'dashEnd':
      if (boss) {
        S.rings.push({ x: boss.x, y: boss.y, r0: 14, r1: ev.wall === false ? 40 : 58, t: 0, life: 0.28 });
        if (ev.wall !== false) { S.shake = Math.max(S.shake || 0, 7); sfx('hit', 120); }
      }
      break;
    case 'dashAborted':
      if (boss) {
        S.rings.push({ x: ev.fromX != null ? ev.fromX : boss.x, y: ev.fromY != null ? ev.fromY : boss.y, r0: 12, r1: 44, t: 0, life: 0.24 });
        S.rings.push({ x: ev.x, y: ev.y, r0: 12, r1: 44, t: 0, life: 0.24 });
      }
      break;
    case 'dashAbortEnd':
      if (boss) S.rings.push({ x: ev.x, y: ev.y, r0: 10, r1: 34, t: 0, life: 0.22 });
      break;
    case 'summon':
      (ev.spawns || []).forEach((sp) => spawnMinion(sp.unit || sp.fallbackUnit, sp.x, sp.y, sp.lifetimeSec));
      break;
    default:
      break;
  }
}

function waveSpawnInterval(w) {
  return WAVE_INTERVAL[Math.max(0, Math.min(WAVE_INTERVAL.length - 1, w - 1))];
}
/* [v87] 좌우 전경 테두리(최대 돌출 = 화면 폭의 약 9.4%) 안쪽 전투 레인 경계.
   적 스프라이트가 숲·목책·성벽 테두리 위로 걸치지 않도록 테두리 폭 + 스프라이트 반폭 여유를 더한다. */
const SIDE_FRAME_FRAC = 0.094;      // v86 전경 테두리 기본 폭 9.4%(390px 기준 36.7px)
const ENEMY_SPRITE_PAD = 46;        // [v104] 방패병 92px 확대에 맞춰 적 스프라이트 반폭 최대 46px + 걷기 기울기 여유
const BOSS_SPRITE_PAD = 48;         // 보스 110px 스프라이트 반폭 ~39px + 좌우 기울기(±0.17rad) 여유
const PLAYER_SPRITE_PAD = 26;       // 장수 74px 스프라이트 반폭 ~21px + 기울기 여유
/* 테두리 안쪽 최대 돌출 — 기본 폭 + 구조물(황건: 깃발·목책 ~5px / 동탁: 화로 철망 ~8px + 외곽선) */
function sideFrameMax() { return W * SIDE_FRAME_FRAC + (MAP_THEME === 'dongzhuo' ? 8 : 5); }   // 390px → 황건 41.7 / 동탁 44.7px
function enemyLaneInset() { return sideFrameMax() + ENEMY_SPRITE_PAD; }                  // 390px → 황건 71.7 / 동탁 75.7px
function bossLaneInset() { return Math.max(46, sideFrameMax() + BOSS_SPRITE_PAD); }      // 390px → 황건 89.7 / 동탁 92.7px
function enemyClampX(x) { const m = enemyLaneInset(); return Math.max(m, Math.min(W - m, x)); }
function bossClampX(x) { const m = bossLaneInset(); return Math.max(m, Math.min(W - m, x)); }
function playerClampX(x) { const m = sideFrameMax() + PLAYER_SPRITE_PAD; return Math.max(m, Math.min(W - m, x)); }
function laneX(lane) {
  const pad = enemyLaneInset();      // [v87] 테두리 안쪽 전투 레인에 5레인 균등 배치
  return pad + (W - pad * 2) * (LANE_COUNT <= 1 ? 0 : lane / (LANE_COUNT - 1));
}
/* [v93] 적 역할 4종 상태머신 — 《탕탕에이스》 벤치마크 §2
   · grunt  (졸병)       : 횡렬·V자·포위 떼몰이, 직진 하강(중반 가속 +55%)
   · archer (궁수)       : 정지선 → settle 0.15s → aim 0.60s(빨간 점선 잠금) → fire 0.10s → cool 0.90s
                           W2~8 단발 · W9~ 3줄 부채(잠금 ±46px) · W6~ 불화살 · W12~ 속도 360
   · spear  (황건 돌진병): 정지선 → rail 0.55s(직선 레일 예고) → wind 0.12s → dash 560px/s → pause 0.80s
   · shield (방패 정예)  : 정지선 버팀(guard) + 0.40s wind → ↓ 직선 투척, 주기 3.4~4.2s
   화면 아래로 빠진 적은 재진입하지 않고 소멸한다(처치·보석 없음). */
const ENEMY_ROLE_MUL = {
  grunt:  { hp: 0.85, spd: 1.30, r: 15, stop: null },
  archer: { hp: 1.00, spd: 0.95, r: 15, stop: [0.35, 30, 250, 0.39] },   // [v103] hp 1.00 · 정지선 35~39%H(326~363) — 화면 중앙 교전 밴드(0.35H~0.65H) 안에서 궁수를 상대
  spear:  { hp: 1.25, spd: 0.95, r: 17, stop: [0.36, 30, 280, 0.42] },   // [v103] 정지선 36~42%H(335~391)
  shield: { hp: 1.30, spd: 0.62, r: 19, stop: [0.40, 24, 300, 0.44] }    // [v103] 정지선 40~44%H(373~410)
  /* [v104] 스프라이트 15~20% 확대에 맞춰 피격 판정 r도 14/14/16/18 → 15/15/17/19로 소폭 조율(체감 크기 대비 과대 판정 없게) */
};
/* [v104] 적 공격 수치 — 《탕탕에이스》 기준 탄막 밀도·부채꼴·가시성 개편(탄속 170~210px/s)
   · 궁수: aim 1.15 / cool 2.00 / 탄속 190(W13~ 210) · 조준 단발 + 아래쪽 부채 3갈래(W2~7) / 4갈래(W8~) · 동시 조준 2명
   · 돌진병: rail 0.60 / wind 0.15 / dash 500 / pause 0.85 / 쿨 2.9 · 플레이어 방향 대각 조준(수직에서 ±55°)
   · 방패 정예: wind 0.45 / 투척 175px/s · 부채 3갈래 / 주기 6.3~7.3초 */
const ARCHER_SETTLE = 0.10, ARCHER_AIM = 1.15, ARCHER_FIRE = 0.08, ARCHER_COOL = 2.00, ARCHER_MAX_AIM = 2;   // [v104] 동시 조준 1→2명 — 여러 갈래 탄막이 날아다니되 조준 1.15초 예고를 보고 피할 틈을 남긴다
const ARCHER_SPD = 190, ARCHER_SPD_FAST = 210, ARCHER_FAN_WAVE = 2, ARCHER_FAN4_WAVE = 8, ARCHER_FAN_SPD_MUL = 0.90;   // [v104] W2~W7 3갈래 · W8+ 4갈래 부채꼴(앞당김) · 탄속 190~210px/s(부채탄 0.90배 = 171~189px/s)
const SPEAR_RAIL_WIND = 0.60, SPEAR_WIND_SEC = 0.15, SPEAR_DASH_SPD = 500, SPEAR_PAUSE = 0.85, SPEAR_RAIL_W = 44, SPEAR_DASH_DMG = 150, SPEAR_COOL = 2.9;   // [v102] 돌진 피해 280→150
const SPEAR_AIM_MAX_OFF = 0.96;   // [v101] 수직 아래(π/2)에서 ±55°까지 조준
const SHIELD_WIND_SEC = 0.45, SHIELD_THROW_SPD = 190, SHIELD_CD_MIN = 6.3, SHIELD_CD_MAX = 7.3;   // [v104] 투척 속도 165→190(×0.92 = 175px/s) · 주기 6.3~7.3초 유지
const EBULLET_R = 10;             // [v101] 일반 적 원형 탄환 반지름(시인성 확보)
/* [v104] 일반 적(궁수·방패) 탄환 동시 상한 — 6→22로 올려 붉은 탄막이 여러 갈래 날아다니게 한다(보스 탄 제외, 화면을 덮지 않는 선) */
const NORMAL_EBULLET_CAP = 22;
function countNormalEb() {
  let n = 0;
  for (let i = 0; i < S.ebullets.length; i++) if (!S.ebullets[i].boss) n++;
  return n;
}
/* [v99] 보스 웨이브(W5·W10·W15) 클리어 후 웨이브 전환 브레이크 — 1.10초 유예(스폰·돌진 없음), W15는 유예 뒤 승리 */
const BOSS_BREAK_WAVES = [5, 10, 15];
const BOSS_BREAK_SEC = 1.10;
/* [v102] 시작 연출 0~0.8초 — 미션 목표 배너 + 기본 고유 주무기 자동 발사·전진(y 0.66H→0.62H). 초기 무기 3택 제거 — 첫 선택은 첫 레벨업(15초 내외) */
const INTRO_SEC = 0.8;
const POISON_ZONE_MAX = 4;          // [v102] 독안개 동시 최대 4개
const POISON_ZONE_MERGE = 65;       // [v102] 65px 이내 병합
const POISON_ZONE_CD = 0.35;         // [v102] 0.35초 쿨다운당 1개 생성
const POISON_ZONE_DUR = 2.6;         // [v102] 2.6초 지속
/* [v99] 궁수 3줄 발사 간격 — 레인 간격과 같다(390px 기준 61.65px). 3줄이 레인 3개를 덮어 안전 레인 2개가 남는다 */
function archerFanOffsets() {
  const st = LANE_COUNT <= 1 ? 61.65 : (W - enemyLaneInset() * 2) / (LANE_COUNT - 1);
  return [-st, 0, st];
}
function enemyStopY(kind) {
  const s = ENEMY_ROLE_MUL[kind] && ENEMY_ROLE_MUL[kind].stop;
  if (!s) return H + 80;
  return Math.max(s[2], Math.min(H * s[3], H * s[0] + rnd(0, s[1])));
}
function countEnemyState(states) {
  let n = 0;
  for (const e of S.enemies) if (!e.boss && states.indexOf(e.state) >= 0) n++;
  return n;
}
function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + dx * t, cy = y1 + dy * t;
  return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
}
/* 웨이브 편성 수량 — 1-1은 WAVE_COMP_FB, 데이터 모듈 스테이지는 waves_data.js composition */
function waveComposition(w) {
  const i = Math.max(0, Math.min(14, w - 1));
  if (WAVE_DATA && WAVE_DATA[i] && WAVE_DATA[i].composition) {
    const c = WAVE_DATA[i].composition;
    return { grunt: c.grunt || 0, archer: c.archer || 0, spear: c.spear || 0, shield: c.shield || 0 };
  }
  const c = WAVE_COMP_FB[i] || WAVE_COMP_FB[WAVE_COMP_FB.length - 1];
  return { grunt: c[0], archer: c[1], spear: c[2], shield: c[3] };
}
/* [v99] 편대 편성 큐 — 웨이브 시작 때 1회 생성. 항목 { t(초), kind, lane } 시각순 정렬
   편대 블록(설계 §5.2): 가로열 L5/L4/L3 · V자 V5 · 삼각 T6 · 궁수 E2/E3 · 돌진병 S2/S3 · 방패 B1/B2
   기본 티어 간격: 가로열 0.06 / V 0.22 / 삼각 0.14 / 궁수 0.20 / 돌진병 0.32 / 방패 0.30초 · 블록 사이 0.22초
   포위(pincer) 편대는 폐지 — 모든 적이 자기 레인을 유지한 채 수직 하강한다. 첫 블록은 0.15초 뒤 출현.
   [v100] 웨이브별 블록 간격·티어 간격(설계 §2.2): W1 0.70(W1~W4는 티어 간격도 확대) · W2 0.60 · W3 0.70 · W4 0.65 · W5 0.32 · W10 0.26 · 나머지 0.22 */
const FORM_GAP = 0.22;
const FORM_T0 = 0.15;
// [v103] 웨이브별 블록 간격 — W1~W4 첫 레벨업 14~20초 페이스 · W5+ 동시 교전 밀도 완화 + 보스 웨이브 길이 확보
const FORM_GAP_W = [1.05, 0.72, 0.66, 0.62, 1.50, 0.46, 0.44, 0.42, 0.40, 0.80, 0.40, 0.38, 0.36, 0.36, 0.36];
const FORM_TIER_W = {                         // [v103] W1~W4 티어 간격 유지(첫 레벨업 14~20초) · W5+는 기본 0.04/0.14/0.10/0.12/0.20/0.18
  1: { L: 0.16, V: 0.38, T: 0.20 },
  2: { L: 0.12, V: 0.28, E: 0.26 },
  3: { L: 0.10, V: 0.24, T: 0.16, E: 0.24 },
  4: { L: 0.10, V: 0.24, T: 0.16, E: 0.22, S: 0.34 }
};
/* [v102] 편대 편성 큐 — 웨이브 편성(졸병/궁수/돌진병/방패)을 블록 단위로 시간순 배치.
   한 웨이브에 새 역할은 한 종류씩만 섞고, 졸병 블록 사이에 궁수·돌진병·방패 블록을 끼워 넣는다. 편성 수와 큐 수는 항상 일치한다. */
function buildWaveQueue(w) {
  const comp = waveComposition(w);
  const rem = { grunt: comp.grunt, archer: comp.archer, spear: comp.spear, shield: comp.shield };
  const q = [];
  let t = (w === 1 ? 1.0 : FORM_T0);
  const gapW = FORM_GAP_W[Math.max(0, Math.min(14, w - 1))] || FORM_GAP;
  const tgW = FORM_TIER_W[w] || {};
  const TG_L = tgW.L || 0.04, TG_V = tgW.V || 0.14, TG_T = tgW.T || 0.10, TG_E = tgW.E || 0.12, TG_S = tgW.S || 0.20, TG_B = tgW.B || 0.18;   // [v103] 편대가 3~5마리 한 덩어리로 빠르게 진입
  const add = (kind, lane, at, extra) => {
    if (rem[kind] <= 0) return false;
    rem[kind]--;
    q.push(Object.assign({ t: Math.max(0, at), kind, lane }, extra || {}));
    return true;
  };
  const block = (kind, lanes, tierGap, extraOf, form) => {
    let placed = 0, last = 0;
    for (let i = 0; i < lanes.length; i++) {
      const extra = Object.assign({ form: form || 'line' }, extraOf ? extraOf(i) : null);
      if (add(kind, lanes[i], t + i * tierGap, extra)) { placed++; last = i * tierGap; }
    }
    if (placed) t += last + gapW;
    return placed;
  };
  const L = () => block('grunt', [0, 1, 2, 3, 4], TG_L, null, 'line');
  const V = () => {
    const tiers = [[2], [1, 3], [0, 4]]; let placed = 0, last = 0;
    for (let ti = 0; ti < tiers.length; ti++) for (const ln of tiers[ti]) if (add('grunt', ln, t + ti * TG_V, { form: 'v' })) { placed++; last = ti * TG_V; }
    if (placed) t += last + gapW; return placed;
  };
  const T = () => {
    const tiers = [[2], [1, 3], [0, 2, 4]]; let placed = 0, last = 0;
    for (let ti = 0; ti < tiers.length; ti++) for (const ln of tiers[ti]) if (add('grunt', ln, t + ti * TG_T, { form: 't' })) { placed++; last = ti * TG_T; }
    if (placed) t += last + gapW; return placed;
  };
  const gruntShapes = [L, V, T];
  const archerSets = [[0, 4], [1, 3], [0, 2, 4], [1, 4], [0, 3]];
  const spearSets = [[0, 4], [0, 2, 4], [1, 3], [1, 4]];
  const shieldSets = [[2], [1, 3], [0, 4]];
  let gi = 0, ai = 0, si = 0, bi = 0, step = 0;
  while (rem.grunt > 0 || rem.archer > 0 || rem.spear > 0 || rem.shield > 0) {
    let did = 0;
    if (rem.grunt > 0) did += gruntShapes[gi++ % 3]();
    if (rem.archer > 0 && (step % 2 === 1 || w === 1 || rem.grunt === 0)) did += block('archer', archerSets[ai++ % archerSets.length], TG_E, null, 'archer');   // [v104] W1은 첫 블록부터 궁수 사격형을 섞어 첫 웨이브부터 붉은 탄막을 본다
    if (rem.spear > 0 && (step % 3 === 2 || rem.grunt === 0)) did += block('spear', spearSets[si++ % spearSets.length], TG_S, null, 'spear');
    if (rem.shield > 0 && (step % 4 === 3 || rem.grunt === 0)) did += block('shield', shieldSets[bi++ % shieldSets.length], TG_B, (i) => (i > 0 ? { stagger: i * 0.5 } : null), 'shield');
    step++;
    if (!did) break;
  }
  const order = ['grunt', 'archer', 'spear', 'shield'];
  const lanes = [2, 1, 3, 0, 4];
  let li = 0;
  for (const k of order) while (rem[k] > 0) { add(k, lanes[li++ % lanes.length], t, { form: 'line' }); t += gapW; }
  q.sort((a, b) => a.t - b.t);
  return q;
}
function mobNameOf(kind) {
  const dongzhuo = /^2-/.test(ACTIVE_STAGE || '');
  if (dongzhuo) return { grunt: '동탁군 졸병', spear: '동탁군 돌진병', archer: '동탁군 궁수', shield: '동탁군 방패 정예' }[kind];
  return { grunt: '황건 졸병', spear: '황건 돌진병', archer: '황건 궁수', shield: '방패 정예' }[kind];   // [v93] spear 표기명 '황건 돌진병'
}
function spawnFromQueue(item) {
  if (!item || !S) return null;
  const w = S.wave;
  if (S.enemies.length > 60) return null;
  const kind = item.kind;
  const role = ENEMY_ROLE_MUL[kind] || ENEMY_ROLE_MUL.grunt;
  const baseHp = ENEMY_HP[Math.max(0, Math.min(ENEMY_HP.length - 1, w - 1))];
  const hp = Math.round(baseHp * role.hp);
  const rowSpeed = rnd(48, 66) + w * 2.2;   // [v99] 행 속도 rnd(48,66)+2.2w (W1 48~66 … W15 78~96 px/s)
  const speed = Math.max(24, rowSpeed * role.spd);
  const lane = item.lane;
  /* [v101] 편대별 스웨이(S자 횡진동) · 대각 이동 성향 — V자/삼각은 통째로 같은 위상으로 흔들려 V자 모양을 유지한다 */
  const form = item.form || 'line';
  let swayAmp, swayFreq, swayPhase, diagVx = 0;
  if (form === 'v' || form === 't') { swayAmp = 28; swayFreq = 1.65; swayPhase = 0.55; }
  else if (form === 'archer') { swayAmp = 20; swayFreq = 1.45; swayPhase = lane * 1.1; }
  else if (form === 'spear') { swayAmp = 24; swayFreq = 1.9; swayPhase = lane * 1.7; }
  else if (form === 'shield') { swayAmp = 8; swayFreq = 1.0; swayPhase = lane; }
  else {
    swayAmp = rnd(16, 30); swayFreq = rnd(1.4, 2.3); swayPhase = rnd(0, 6.28);
    if (lane === 0) diagVx = rnd(12, 20);
    else if (lane === 4) diagVx = -rnd(12, 20);
    else if (Math.random() < 0.22) diagVx = (Math.random() < 0.5 ? -1 : 1) * rnd(12, 20);
  }
  const e = {
    x: laneX(lane), lane, y: SPAWN_Y, r: role.r,
    hp, maxhp: hp, speed, vy: speed, kind, role: kind, hitT: 0, hitFlash: 0, vx: 0,
    weak: ATTRS[Math.floor(Math.random() * ATTRS.length)], t: 0, seed: rnd(0, 9), push: 0,
    wind: 0, windMax: 0, pattern: null, aimA: Math.PI / 2,
    walkT: rnd(0, 2), fireKick: 0, dash: 0,
    state: 'march', stT: 0, stateDur: 0, stopY: enemyStopY(kind),
    lockX: null, lockY: null, dirX: 0, dirY: 1, railLen: 0, traveled: 0, dashHit: false,
    swayAmp, swayFreq, swayPhase, diagVx, formDrift: 0, form,
    entering: true, entered: false,
    stagger: item.stagger || 0,
    cd: kind === 'archer' ? rnd(0.4, 0.8) : kind === 'shield' ? 1.2 + (item.stagger || 0) : kind === 'spear' ? rnd(0.6, 1.2) : 0
  };
  if (item.driftFrom !== undefined) { e.driftFrom = item.driftFrom; e.driftTo = item.driftTo; }
  S.enemies.push(e);
  /* [v103] 진입 중 발밑 먼지 링 1회(0.25초) — "아직 진입선 위라 안 맞는다"가 눈에 보이게 */
  S.rings.push({ x: e.x, y: Math.max(8, SPAWN_Y + 24), r0: 8, r1: 26, t: 0, life: 0.25 });
  /* [v82] 일반 몬스터 조우 → 도감 해금 (구간에 따라 황건 / 동탁군 이름) */
  markCodexSeen(mobNameOf(kind));
  return e;
}
/* [v104] 궁수 탄막 — 보고 피할 수 있는 붉은 원형 탄환(190~210px/s)
   · 플레이어 방향 조준 단발 1발 + 아래쪽 부채꼴 확산탄: W2~7 3갈래(±0.20) / W8+ 4갈래(±0.30·±0.10) · 부채탄은 0.90배 속도 */
function fireArcher(e) {
  const p = S.player;
  if (countNormalEb() >= NORMAL_EBULLET_CAP) return;   // [v104] 일반 탄환 상한 22 — 넘치면 이번 발사는 건너뛴다
  const sp = S.wave >= 13 ? ARCHER_SPD_FAST : ARCHER_SPD;
  const kind = S.wave >= 6 ? 'firearrow' : 'arrow';
  const by = e.y + e.r * 0.6;
  /* [v102] 조준 단발 — 예고선이 잠긴 위치(lockX·lockY)로 발사(조준 중 이동하면 전고를 보고 피할 수 있다) */
  const tx = e.lockX != null ? e.lockX : p.x, ty = e.lockY != null ? e.lockY : p.y;
  const aa = Math.atan2(ty - by, tx - e.x);
  S.ebullets.push({ x: e.x, y: by, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, r: EBULLET_R, dmg: DMG_ARROW, kind, t: 0, trail: [], aimed: true });
  /* [v104] 부채꼴 확산탄(W2~) — 조준 단발과 함께 갈래가 갈라져 날아간다 */
  if (S.wave < ARCHER_FAN_WAVE) return;
  const four = S.wave >= ARCHER_FAN4_WAVE;
  /* [v103] 부채꼴 폭을 좁혀(±0.30/±0.48 → ±0.20/±0.30) 레인 사이에 피할 틈을 남긴다 */
  const offs = four ? [-0.30, -0.10, 0.10, 0.30] : [-0.20, 0, 0.20];
  for (let i = 0; i < offs.length; i++) {
    const a = Math.PI / 2 + offs[i];
    S.ebullets.push({ x: e.x, y: by, vx: Math.cos(a) * sp * ARCHER_FAN_SPD_MUL, vy: Math.sin(a) * sp * ARCHER_FAN_SPD_MUL, r: EBULLET_R, dmg: DMG_ARROW, kind, t: 0, trail: [], fan: true });
  }
}
/* [v102] 방패 정예 — 정면 아래쪽 3갈래 투척만(느린 원형 탄환 200px/s). 조준 단발 제거로 탄막 밀도 완화 */
function throwShieldWeapon(e) {
  if (countNormalEb() >= NORMAL_EBULLET_CAP) return;   // [v103] 일반 탄환 상한
  const by = e.y + e.r * 0.6;
  const kind = S.wave >= 10 ? 'dagger' : 'axe';
  const offs = [-0.38, 0, 0.38];
  for (let i = 0; i < offs.length; i++) {
    const a = Math.PI / 2 + offs[i];
    S.ebullets.push({ x: e.x, y: by, vx: Math.cos(a) * SHIELD_THROW_SPD * 0.92, vy: Math.sin(a) * SHIELD_THROW_SPD * 0.92, r: EBULLET_R + 1, dmg: DMG_ELITE, kind, t: 0, trail: [], fan: true });
  }
}
/* [v93] 일반 몹 역할 상태머신 — 매 프레임 1회 호출 */
function updateEnemyRole(e, edt) {
  e.stT += edt;
  const p = S.player;
  const toState = (st, dur) => { e.state = st; e.stT = 0; e.stateDur = dur || 0; };
  const marchDown = () => {
    let bonus = 0;
    if (e.kind === 'grunt' || e.kind === 'spear') {
      const inZone = e.y > H * 0.20 && e.y < H * 0.74;
      e.dash = (e.dash || 0) + ((inZone ? 1 : 0) - (e.dash || 0)) * Math.min(1, edt * 4.2);
      bonus = (e.dash || 0) * (e.kind === 'grunt' ? 0.55 : 0.42);
    } else e.dash = 0;
    e.vx = 0; e.vy = e.speed * (1 + bonus) * (e.y < ENGAGE_Y ? 2.4 : 1);   // [v103] 진입 질주 ×2.4 — 진입선까지 공격·피격·정지 없이 통과
    /* [v101] 수직 직선 해제 — 레인 중심에 S자 스웨이(sin 횡진동) + 대각 이동(diagVx)을 더해 살아 움직이는 편대를 만든다 */
    if (!e.summoned && e.driftFrom === undefined) {
      if (e.diagVx) {
        const lim = Math.max(24, laneX(e.lane) * 0.55);
        e.formDrift = Math.max(-lim, Math.min(lim, (e.formDrift || 0) + e.diagVx * edt));
      }
      const sw = Math.sin((e.t || 0) * (e.swayFreq || 1.6) + (e.swayPhase || 0)) * (e.swayAmp || 0);
      const tx = enemyClampX(laneX(e.lane) + sw + (e.formDrift || 0));
      e.x += (tx - e.x) * Math.min(1, edt * 3.0);
      e.x = enemyClampX(e.x);
    } else if (e.summoned) {
      const sw = Math.sin((e.t || 0) * 1.8 + (e.seed || 0)) * 14;
      e.x = enemyClampX(e.x + sw * edt);
    }
    e.y += e.vy * edt;
    e.walkT = (e.walkT || 0) + (Math.abs(e.vy) / (e.r * 2.2)) * edt;
  };
  const applyDrift = () => {   // 포위 편대 — 하강하며 안쪽 레인으로 수렴
    if (e.driftFrom === undefined) return;
    const k = Math.max(0, Math.min(1, (e.y - (SPAWN_Y + 20)) / (H * 0.34)));
    e.x = e.driftFrom + (e.driftTo - e.driftFrom) * k;
  };
  switch (e.state) {
    case 'march': {
      if (e.kind === 'archer') {
        marchDown();
        if (e.driftFrom !== undefined) applyDrift();
        if (e.y >= e.stopY && canEnemyFire(e)) {
          e.vy = 0; e.y = Math.min(e.y, e.stopY);
          toState('settle', ARCHER_SETTLE);
        }
        return;
      }
      if (e.kind === 'spear') {
        if (e.cd > 0) e.cd -= edt;
        if (e.y >= e.stopY && e.y < H * 0.58 && e.cd <= 0) {
          // 동시 레일 1명 제한 — 다른 돌진병이 예고·기력·돌진 중이면 정지선에서 대기
          if (countEnemyState(['rail', 'wind', 'dash']) > 0) { e.vy = 0; e.walkT = (e.walkT || 0) + edt * 2.4; return; }
          /* [v101] 돌진 방향 복원 — 플레이어를 향한 대각·조준 돌진(수직 아래에서 ±55° 이내), 레일 길이는 플레이어까지 거리 기반 */
          let da = Math.atan2(p.y - e.y, p.x - e.x);
          da = Math.max(Math.PI / 2 - SPEAR_AIM_MAX_OFF, Math.min(Math.PI / 2 + SPEAR_AIM_MAX_OFF, da));
          e.dirX = Math.cos(da); e.dirY = Math.sin(da);
          e.lockX = e.x; e.lockY = e.y;
          e.railLen = Math.max(200, Math.min(360, Math.hypot(p.x - e.x, p.y - e.y) + 60));
          e.traveled = 0; e.dashHit = false; e.vy = 0; e.vx = 0;
          toState('rail', SPEAR_RAIL_WIND);
          return;
        }
        marchDown();
        if (e.driftFrom !== undefined) applyDrift();
        return;
      }
      if (e.kind === 'shield') {
        if (e.y >= e.stopY && p.y >= e.y - 10) {
          e.vy = 0; e.vx = 0;
          toState('guard', 0);
          if (!e.guardArrived) { e.guardArrived = true; e.cd = 1.2 + (e.stagger || 0); }   // 도착 후 첫 투척까지 1.2초(2명이면 0.5초 엇갈림)
          return;
        }
        if (e.y >= e.stopY) e.stopY = Math.max(e.stopY, e.y);   // 플레이어가 위로 올라갔으면 버팀 해제하고 천천히 통과
        marchDown();
        if (e.driftFrom !== undefined) applyDrift();
        return;
      }
      marchDown();
      if (e.driftFrom !== undefined) applyDrift();
      return;
    }
    case 'settle': {     // 궁수: 정지선 0.15초 정지 후 조준(동시 조준 2명 제한)
      e.vy = 0;
      if (e.stT >= ARCHER_SETTLE) {
        if (canEnemyFire(e) && countEnemyState(['aim']) < ARCHER_MAX_AIM) {
          /* [v101] 조준 복원 — 플레이어 현재 위치를 향해 조준(조준 단발 + 아래쪽 부채꼴의 기준) */
          e.lockX = p.x; e.lockY = p.y;
          e.aimA = Math.atan2(p.y - e.y, p.x - e.x);
          toState('aim', ARCHER_AIM);
        } else if (!canEnemyFire(e)) toState('march', 0);
        else e.stT = ARCHER_SETTLE - 0.05;
      }
      return;
    }
    case 'aim': {        // 조준 0.60초 — 잠금 위치(lockX·lockY) 고정, 피격돼도 취소 없음
      e.vy = 0;
      if (e.stT >= ARCHER_AIM) toState('fire', ARCHER_FIRE);
      return;
    }
    case 'fire': {       // 발사 0.10초
      e.vy = 0;
      if (e.stT >= ARCHER_FIRE) {
        fireArcher(e); e.fireKick = 1;
        toState('cool', ARCHER_COOL);
      }
      return;
    }
    case 'cool': {       // 0.90초 정지 → 정지선을 24px 내려 다시 march
      e.vy = 0;
      if (e.stT >= ARCHER_COOL) {
        e.stopY = Math.min(H * 0.42, e.stopY + 24);
        toState('march', 0);
      }
      return;
    }
    case 'rail': {       // 돌진병: 0.55초 직선 레일 예고
      e.vy = 0; e.vx = 0;
      if (e.stT >= SPEAR_RAIL_WIND) toState('wind', SPEAR_WIND_SEC);
      return;
    }
    case 'wind': {       // 기 모으기 — 돌진병 0.12초 / 방패 정예 0.40초
      e.vy = 0; e.vx = 0;
      if (e.kind === 'shield') {
        if (e.stT >= SHIELD_WIND_SEC) { throwShieldWeapon(e); e.fireKick = 1; toState('guard', 0); e.cd = rnd(SHIELD_CD_MIN, SHIELD_CD_MAX); }
        return;
      }
      if (e.stT >= SPEAR_WIND_SEC) { e.traveled = 0; e.dashHit = false; toState('dash', 0); }
      return;
    }
    case 'dash': {       // 돌진 560px/s — 레일 길이 또는 벽(좌우 레인·아래 H−70)에서 정지
      const step = Math.min(SPEAR_DASH_SPD * edt, Math.max(0, e.railLen - e.traveled));
      const ox = e.x, oy = e.y;
      const nx = ox + e.dirX * step, ny = oy + e.dirY * step;
      const m = enemyLaneInset();
      const cx = Math.max(m, Math.min(W - m, nx)), cy = Math.max(ENTER_Y + 4, Math.min(H - 70, ny));
      const hitWall = (cx !== nx || cy !== ny);
      e.vx = e.dirX * SPEAR_DASH_SPD; e.vy = e.dirY * SPEAR_DASH_SPD;
      e.x = cx; e.y = cy;
      const moved = Math.hypot(cx - ox, cy - oy);
      e.traveled += moved;
      e.walkT = (e.walkT || 0) + edt * 9;
      if (!e.dashHit && distPointToSegment(p.x, p.y, ox, oy, cx, cy) <= 22 + p.r) {
        if (S.hurtCd <= 0) { e.dashHit = true; hurt(SPEAR_DASH_DMG); S.hurtCd = HURT_IFRAME; }
      }
      if (hitWall || e.traveled >= e.railLen - 1e-6) { e.vx = 0; e.vy = 0; toState('pause', SPEAR_PAUSE); }
      return;
    }
    case 'pause': {      // 후딜 0.80초 정지 → 다시 하강(다음 레일까지 쿨 2.2초)
      e.vy = 0; e.vx = 0;
      if (e.stT >= SPEAR_PAUSE) {
        e.stopY = Math.min(H * 0.58, e.y + 90);
        e.cd = SPEAR_COOL;
        toState('march', 0);
      }
      return;
    }
    case 'guard': {      // 방패 정예: 정지선 버팀 + 주기 3.4~4.2초 투척
      e.vy = 0;
      /* [v103] 진입선 위로 넉백되어 버린 방패 정예는 버팀을 풀고 내려온다 — 진입선 위 무적(피격 불가) 버팀 고착 방지 */
      if (e.y - e.r < ENGAGE_Y + 2) { toState('march', 0); return; }
      /* [v103] 플레이어를 지나쳐 아래로 내려간 방패는 버팀을 풀고 통과→재등장(뒤쪽 무적 고충 방지) */
      if (e.y > p.y + 20) { e.stopY = H + 80; toState('march', 0); return; }
      if (p.y < e.y - 10) { toState('march', 0); return; }
      e.cd -= edt;
      if (e.cd <= 0) toState('wind', SHIELD_WIND_SEC);
      return;
    }
    default:
      toState('march', 0);
      return;
  }
}

function clampPlayer() {
  const p = S.player;
  p.x = playerClampX(p.x);   // [v87] 좌우 전경 테두리 안쪽(대칭) — 기존 40 ~ W-24 비대칭 클램프 정리
  p.y = Math.max(152, Math.min(H - 60, p.y));   // [v59] 상단 HUD+슬롯 줄 아래로 — 장수가 슬롯에 가리지 않게
}

/* ---------- 무기 발사 ---------- */
// [v103] 진입 무적선 ENGAGE_Y(≈22%H) 아래로 내려온 적만 피격·자동 타겟팅 대상 — 화면 상단에서 전멸하지 않게 한다
function targetable(e) {
  return !!e.boss || (e.y - e.r) >= ENGAGE_Y - 0.5;   // [v94b] 밀어내기로 진입선에 딱 붙은 적이 부동소수점 오차로 타겟 불가(웨이브 영구 정지)가 되지 않게 0.5px 여유
}
/* [v103] 순백 히트 플래시 점화 — 일반 0.06초(연타 재점화 제한) · 보스 0.05초·alpha 0.85·0.16초 스로틀 */
function igniteHitFlash(e) {
  if (!e) return;
  if (!e.boss) { if ((e.hitFlash || 0) < 0.35) e.hitFlash = 1; return; }
  if (S.t - (e._bossFlashT === undefined ? -9 : e._bossFlashT) >= 0.16) { e._bossFlashT = S.t; e.hitFlash = 0.85; }
}
/* [v103] 피격 넉백 — 상단 밴드(ENGAGE_Y~+70) 안으로는 밀려 올라가지 않게 하한을 두어 진입선 바로 위에 쌓여 죽지 않게 한다 */
function knockUp(e, amt) {
  const floor = H * 0.35 + e.r;   // [v103] 중앙 교전 밴드 아래(0.35H)로만 빼앗김 — 상단 밴드로 밀려 올라가지 않는다
  const ny = e.y - amt;
  e.y = (e.y >= floor && ny < floor) ? floor : ny;
}
// [v59] 이미 플레이어를 지나친 적(적 y > 플레이어 y - 40)은 발사하지 않는다. 보스는 상단 고정이라 예외.
function canEnemyFire(e) {
  if (e.boss) return true;
  return e.y < S.player.y - 40;
}
/* [v59] 적 공격 예고 — 플레이어 조준(atan2) 완전 제거.
   모든 적 탄은 고정 수직(↓) 또는 고정 대각선(↙/↘)으로만 발사한다.
   · 궁수: 왼쪽 레인(0·1) ↘ / 가운데 레인(2) ↓ / 오른쪽 레인(3·4) ↙ (고정)
   · 방패 정예: 전방 하향 1발(↓)
   · 보스: 패턴별 고정 하향(↓) 부채 — 아래 fireEnemyPattern 참고 */
function startEnemyWind(e, pattern, dur) {
  e.wind = dur; e.windMax = dur; e.pattern = pattern;
  if (pattern === 'arrow') {
    // 왼쪽 레인(0·1)은 안쪽 ↘, 가운데(2)는 ↓, 오른쪽 레인(3·4)은 안쪽 ↙ 고정
    const dir = e.lane === 2 ? 0 : (e.lane < 2 ? -1 : 1);
    e.aimA = Math.PI / 2 + dir * DIAG_A;
  } else {
    e.aimA = Math.PI / 2;
  }
}
/* [v59] 보스 3종 패턴 차별화
   · 정원지(W5)  : 3갈래 부채꼴(↓ + 좌우 ↘/↙ 고정)
   · 배원소(W10) : 전방 연사(↓ 4연발) + 좌우 고정 대각선
   · 장만성(W15) : 얇은 예고선 1줄(↓ 고정) 후 탄막 ↔ 방사 탄막(하향 부채) 교대 */
function bossNextPattern(e) {
  if (S.wave >= 15) { e.bossAlt = !e.bossAlt; return e.bossAlt ? 'boss_aim' : 'boss_fan'; }
  if (S.wave >= 10) return 'boss_volley';
  return 'boss_fan3';
}
function fireEnemyPattern(e) {
  const sm = e.phaseSpeedMul || 1;   // [v73] boss_patterns 페이즈 speedMul
  const shot = (ang, sp, r, dmg, kind) => S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * sp * sm, vy: Math.sin(ang) * sp * sm, r, dmg, kind, t: 0, trail: [], boss: true });
  const pat = e.pattern;
  const D = Math.PI / 2;   // 고정 하향(↓)
  if (pat === 'arrow') shot(e.aimA, 320, 9, DMG_ARROW, S.wave >= 6 ? 'firearrow' : 'arrow');   // 궁수: 화살(W6~ 불화살) — 실물 WebP
  else if (pat === 'shock') shot(D, 250, 11, DMG_ELITE, S.wave >= 10 ? 'dagger' : 'axe');        // 방패 정예: 투척 도끼(W10~ 단검) — 물리 공격 실물 WebP
  else if (pat === 'boss_fan3') {                                                  // 정원지: 3갈래 부채꼴
    for (const da of [-DIAG_A, 0, DIAG_A]) shot(D + da, 175, 11, DMG_BOSS, 'orb');
  } else if (pat === 'boss_volley') {                                             // 배원소: 전방 연사 4발 + 좌우 대각선
    for (let i = 0; i < 4; i++) S.ebursts.push({ x: e.x, y: e.y + 12, ang: D, sp: 320 * sm, r: 11, dmg: DMG_BOSS, kind: 'orb', t: i * 0.11, src: e });
    for (const da of [-DIAG_A * 1.2, DIAG_A * 1.2]) shot(D + da, 210, 11, DMG_BOSS, 'orb');
  } else if (pat === 'boss_aim') {                                                // 장만성: 예고선 1줄(↓) 후 탄막 3줄
    for (const da of [-0.22, 0, 0.22]) shot(D + da, 250, 12, DMG_BOSS, 'orb');
    S.ebursts.push({ x: e.x, y: e.y + 12, ang: D, sp: 300 * sm, r: 12, dmg: DMG_BOSS, kind: 'orb', t: 0.14, src: e });
  } else if (pat === 'boss_fan') {                                                // 장만성: 방사 탄막(하향 부채 고정 각도)
    const n = 11, spread = 1.15;
    for (let i = 0; i < n; i++) shot(D - spread + (2 * spread) * i / (n - 1), 165, 11, DMG_BOSS, 'orb');
  }
  e.pattern = null;
}
function nearest(x, y) {
  let best = null, bd = Infinity;
  for (const e of S.enemies) { if (!targetable(e)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function hurtMul(attr) {
  const g = GENERALS[heroIdx].passive;
  let m = 1;
  if (g === 'atk' && attr && attr === currentWeak()) m *= 1.2;
  if (g === 'fire' && attr === '불') m *= 1.2;
  return m;
}
/* ========== [D51] 주무기 누적 중첩 엔진 ==========
   변형 보물 8종은 별도 무기가 아니라 장수의 기본 공격 자체에 누적 중첩된다.
   - 자웅일대검: 발사 줄 수 +1 (2줄→3줄→4줄, 나란히 발사)
   - 방천화극: 한 번 공격에 연속 발사 횟수 +1 (멀티샷, 연속 볼리)
   - 삼첨도: 좌우 대각선 ±30°(2중첩 ±60°) 발사 추가
   - 장팔사모: 적 명중 시 옆 적으로 튕김 (장비 제외, 중첩 시 튕김 횟수↑)
   - 청강검: 적을 뚫고 뒤 적까지 관통
   - 칠성보도: 좌우 화면 경계에서 반사
   - 의천검: 공격 속도 대폭 상승 (중첩 시 레이저처럼 연속 사출)
   - 청룡언월도: 적 명중 시 주변 범위 폭발 파동 (관우 제외) */
function vstack(id) { return (S && S.variants && S.variants[id]) || 0; }
function attackInterval() {
  const ui = vstack('uicheon');
  // [v101] 의천검 공속 완화: 중첩당 0.89배, 최소 0.22초 (연사 폭주 정리)
  return Math.max(0.22, 0.46 * Math.pow(0.89, ui));
}
let _wallSide = 1;
const DIAG_OFFS_1 = [-Math.PI / 6, Math.PI / 6];   // [v58] 삼첨도 1중첩 ±30° (상수 재사용)
const DIAG_OFFS_2 = [-Math.PI / 3, Math.PI / 3];   // [v58] 삼첨도 2중첩 ±60°

/* [v102] 유도 로직 재작성 — 발사 시 1회 락온 · 전방 ±55° 콘 · 1.8rad/s 선회 · 총 선회각 70° 예산 · 타겟 소실 후 0.08초 직진 뒤 ±35° 콘 재탐색 */
function wrapAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function acquireHomingTarget(x, y, heading, heroY, maxAngRad, minD, maxD, assigned) {
  let best = null, bestScore = 1e9;
  for (const e of S.enemies) {
    if (!targetable(e) || e.hp <= 0) continue;
    if (!e.boss && e.y > heroY + 12) continue;             // 플레이어 뒤/아래 제외
    const dx = e.x - x, dy = e.y - y;
    const dist = Math.hypot(dx, dy);
    /* [v102] 보스는 상단 고정(y 140~240)이라 기본 거리 상한(380)보다 멀어도 추적한다 — 보스전에서 유도가 아예 안 걸리던 문제 방지 */
    if (dist < minD || dist > (e.boss ? 720 : maxD)) continue;   // 근접·원거리 제외
    const ang = Math.abs(wrapAngle(Math.atan2(dy, dx) - heading));
    /* [v102] 근거리(160px 이내) 예외 — 바로 옆에 붙은 적은 콘 밖이라도 직접 조준 발사(측면 적을 영원히 못 맞히는 소프트락 방지)
       [v103] 플레이어와 같거나 위쪽(y <= heroY)의 적은 각도와 무관하게 허용 — 정지선이 중앙으로 내려와 나란한 높이의 사각 적을 못 맞히는 스톨 방지 */
    if (ang > maxAngRad && e.y > heroY && !(dist < 160)) continue;             // 전방 콘 제한(플레이어 뒤쪽만)
    /* [v103] 거리 가중 0.04→0.16 — 화면 안쪽(플레이어에 가까운) 적을 먼저 잡아 진입선 바로 위에서 연쇄 소거되지 않게 한다(중앙 교전 ≥45%)
       · 원거리 위험도(궁수·방패 정예)와 돌진 중 돌진병은 우선 처치 대상으로 앞당긴다 */
    /* [v103] 궁수는 정지선(280~317)에 도달한 뒤에만 우선 처치 — 진입선 바로 위에서 무더기로 죽지 않게 */
    const roleBonus = e.kind === 'archer' ? (e.y >= 260 ? -18 : 0) : e.kind === 'shield' ? -16 : e.kind === 'spear' ? -8 : 0;
    /* [v103] 보스전: 보스를 우선 조준하고 소환수는 후순위 — 소환수에 탄을 빼앗겨 보스전이 80초 넘게 늘어지는 것 방지 */
    const bossBonus = e.boss ? -45 : (e.summoned ? 25 : 0);
    /* [v103] 상단 밴드(ENGAGE_Y~+70) 적은 후순위 — 더 깊이 들어온 다른 적에게 탄을 먼저 쓰고, 그 밖에 없을 때만 처리 */
    const topPen = e.y < ENGAGE_Y + 70 ? 45 : 0;
    const score = ang * 180 / Math.PI + dist * 0.20 + roleBonus + bossBonus + topPen + (assigned && assigned.has(e) ? 14 : 0);   // 각도+깊이+역할+보스 우선, 중복 보조
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}
/* [v103] 정지선이 화면 중앙(30~44%H)으로 내려와 플레이어와 나란한 높이의 원거리 적이 생김 → 전방 콘을 넓혀(±80°/재탐색 ±60°) 사각의 적을 영원히 못 맞히는 스톨 방지 */
const HOMING_CONE = 80 * Math.PI / 180, HOMING_RETARGET_CONE = 60 * Math.PI / 180;
const HOMING_TURN = 1.8, HOMING_BUDGET = 70 * Math.PI / 180, HOMING_BUDGET_DIAG = 25 * Math.PI / 180;
/* [v102] 세로 932px 화면에서 적이 상단(130~230px)에 머무는 구조라 380px로는 하단 회피 중 닿지 않는다 → 620px까지 확장 */
const HOMING_MIN_D = 60, HOMING_MAX_D = 620;

function fireBasic() {
  const p = S.player;
  sfx('shoot', 55);   // [v59] 발사음 — SFX.play('shoot')
  const bursts = 1 + vstack('bangcheon');   // 방천화극: 연속 발사 횟수 +1 (멀티샷)
  S.volleys = S.volleys || [];
  for (let k = 0; k < bursts; k++) {
    if (k === 0) fireVolley(0);
    else S.volleys.push({ t: k * 0.075 });
  }
  p.atkT = 1;
  p.atkPose = 0.18;   // 공격 포즈 유지 시간(초)
  p.recoil = 1;
  /* [v102] 좌/우 번갈아 스윙 모션 — 스윙 잔상 호는 draw에서 그림 */
  S.swingSide = -(S.swingSide || 1);
  S.swing = { t: 0, life: 0.12, side: S.swingSide, ang: S.lastAim === undefined ? -Math.PI / 2 : S.lastAim };
}

function fireVolley(burstIdx) {
  burstIdx = burstIdx || 0;
  const p = S.player, g = GENERALS[heroIdx], base = g.base;
  const swing = S.swing && S.swing.t < S.swing.life ? S.swing.side : (S.swingSide || 1);
  const ox = p.x + (base.kind === 'homing' ? swing * 4 : 0), oy = p.y - SHOT_OFFSET_Y;   // 발사 시작점을 장수 앞쪽(y-42)으로 띄워 겹침 방지
  const tgt = nearest(p.x, p.y);
  const sp = 480;
  const aim = tgt ? Math.atan2(tgt.y - oy, tgt.x - ox) : -Math.PI / 2;
  S.lastAim = aim; if (S.swing) S.swing.ang = aim;
  let totalStacks = 0;   // [v58] Object.values() 배열 할당 제거
  for (let vi = 0; vi < VARIANTS.length; vi++) totalStacks += vstack(VARIANTS[vi].id);
  const nLines = 1 + vstack('jaung');      // 자웅일대검: 전방 평행 발사 줄 수 1→2→3→4
  const sam = vstack('samcheom');          // 삼첨도: 자웅 줄 수와 무관하게 좌우 사선 ±30°(2중첩 ±60°) 1발씩 덧셈
  const bursts = 1 + vstack('bangcheon');  // 방천화극: 연속 발사 횟수
  // [v103] 다중 발사·중첩 보정 — 줄 수 4줄 0.314 · 3줄 0.455 · 2줄 0.68 / 연사 5연 0.180 · 4연 0.262 · 3연 0.403 (상위 빌드 DPS -28~30%)
  const lineMul = 1 / (1 + 0.34 * (nLines - 1) + 0.13 * (nLines - 1) * (nLines - 1));
  const diagMul = 0.50;
  const burstMul = 1 / (1 + 0.34 * (bursts - 1) + 0.20 * (bursts - 1) * (bursts - 1));
  /* [v90] 5대 속성 · 속성 유물(태평요술서·화공서·백우선): 속성 부여 + 해당 속성 피해 강화(중첩당 +15%) */
  const atkAttr = (S.forceAttr && ATTR_META[S.forceAttr]) ? S.forceAttr : base.attr;
  const dmg = (200 + totalStacks * 10) * hurtMul(atkAttr) * relicMul(atkAttr) * burstMul;   // [v103] 중첩당 12→10 (15중첩 350)
  const jp = vstack('jangpal');            // 장팔사모: 도탄
  const cg = vstack('cheonggang');         // 청강검: 관통
  const cs = vstack('chilseong');          // 칠성보도: 벽 반사
  const shock = vstack('cheongryong');     // 청룡언월도: 충격 파동
  const ui = vstack('uicheon');            // 의천검: 신속 연타
  const dk = vstack('dokangae');           // [v90] 독안개: 명중 지점 독 장판
  const poisonBounce = jp > 0 || (base.kind === 'bounce' && atkAttr === '독성');   // [v90] 장팔사모(독성) 도탄 중독
  const baseBounce = base.kind === 'bounce' ? 2 : 0;
  // [v58] 삼첨도 사선 각도는 상수 배열 DIAG_OFFS_1/2 재사용 (매 발사 배열 할당 제거)
  const perp = aim + Math.PI / 2;
  const spacing = 24;
  const maxVolleyBullets = 36;
  let made = 0;
  let homingAssigned = null;   // [v102] 유도탄 줄·사선이 같은 적에게 몰리지 않게 발사 시점에 한 번만 분산 락온
  const pushShot = (ang, x, y, extra, mul) => {
    if (made >= maxVolleyBullets) return;
    /* [v103] 동시 탄 상한 72 — 상한에 닿으면 오래된 탄(적 바로 앞의 탄)을 지우는 대신 새 탄 생성을 막는다(소거 버그 수정) */
    if (S.bullets.length >= 72) return;
    const spd0 = (extra && extra.sp) || sp;
    const b = Object.assign({
      x, y, vx: Math.cos(ang) * spd0, vy: Math.sin(ang) * spd0, r: 6, dmg: dmg * (mul === undefined ? 1 : mul),
      attr: atkAttr, kind: base.kind, t: 0, rot: Math.random() * 6, dokangae: dk, poisonBounce, jangpal: jp,
      pierceLeft: cg, pierceMax: cg,
      bounce: baseBounce + jp, bounceMax: baseBounce + jp,
      wallBounce: cs > 0 ? cs + ((baseBounce + jp) > 0 ? 1 : 0) : 0, wallMax: cs > 0 ? cs + ((baseBounce + jp) > 0 ? 1 : 0) : 0,   // [v101] 칠성보도 반사 횟수를 중첩당 1회로 정리(기존 2회) · 도탄 연동 +1
      shock, uicheon: ui, jaung: nLines > 1 ? nLines : 0, samcheom: sam, bursts: bursts > 1 ? bursts : 0,
      path: [], pathT: 0, hitSet: null
    }, extra || {});
    S.bullets.push(b); made++;
  };
  const fireLine = (ang, x, y, mul, diag, slotForm) => {
    switch (base.kind) {
      case 'homing': {
        /* [v102] 구형 에너지볼 — 발사 시 1회만 락온(전방 ±55°·60~380px), 속도 300→560(0.10초), 수명 1.10초, 관통 0, 충돌 r 14 */
        const heading = diag ? ang : -Math.PI / 2;
        if (!homingAssigned) homingAssigned = new Set();
        const tg = acquireHomingTarget(x, y, heading, p.y, HOMING_CONE, HOMING_MIN_D, HOMING_MAX_D, homingAssigned);
        let a = heading;
        if (tg) {
          a = Math.atan2(tg.y - y, tg.x - x);
          homingAssigned.add(tg);
        } else if (diag) a = ang;
        pushShot(a, x, y, {
          homing: true, r: 14, sp: 300, accel: 2600, maxSp: 560, life: 1.10, hist: [],
          target: tg, homingStart: 0.03, homingDur: 0.55, homingDone: !tg,
          turnBudget: diag ? HOMING_BUDGET_DIAG : HOMING_BUDGET, retargetAt: 0, diag: !!diag,
          slotForm: slotForm || (burstIdx > 0 ? 'bangcheon' : null),   // [v103] 추가 사선·연사·줄은 각자 외형
          orbHero: g.img, pierceLeft: cg, pierceMax: cg
        }, mul);
        break;
      }
      case 'bounce': pushShot(ang, x, y, { r: 8 }, mul); break;
      case 'laser': pushShot(ang, x, y, { r: 9, life: 0.36, pierceLeft: 2 + cg, pierceMax: 2 + cg }, mul); break;
      case 'fan': {
        const n = 7;
        for (let i = 0; i < n; i++) pushShot(ang + (i - (n - 1) / 2) * 0.17, x, y, { r: 6, dmg: dmg * mul * 0.55 });
        break;
      }
      case 'boomerang': pushShot(ang, x, y, { boomerang: true, r: 10 }, mul); break;
      case 'trail':
      default: pushShot(ang, x, y, { r: 7 }, mul); break;
    }
  };
  // 전방 줄: 자웅일대검 스택만큼 평행 발사 (1스택 = 2줄)
  for (let li = 0; li < nLines; li++) {
    const off = (li - (nLines - 1) / 2) * spacing;
    const bx = ox + Math.cos(perp) * off, by = oy + Math.sin(perp) * off;
    let ang = aim;
    // 칠성보도: 좌우 벽 반사가 뚜렷이 보이도록 좌우 교차 사선 궤적 부여
    if (cs > 0) ang = -Math.PI / 2 + _wallSide * 0.6 + (aim + Math.PI / 2) * 0.25;
    fireLine(ang, bx, by, lineMul, false, li > 0 ? 'jaung' : null);
    if (cs > 0) _wallSide = -_wallSide;
  }
  // 사선: 삼첨도 스택당 좌(-30°)·우(+30°) 각 1발씩만 추가 — 자웅일대검 줄 수와 곱해지지 않는다
  /* [v102] 관우 구슬 사선은 12시 기준 ±30°·±60° 고정 발사 후 완만하게(최대 25°)만 추적한다 */
  const diagBase = base.kind === 'homing' ? -Math.PI / 2 : aim;
  if (sam >= 1) { fireLine(diagBase + DIAG_OFFS_1[0], ox, oy, diagMul, true, 'samcheom'); fireLine(diagBase + DIAG_OFFS_1[1], ox, oy, diagMul, true, 'samcheom'); }
  if (sam >= 2) { fireLine(diagBase + DIAG_OFFS_2[0], ox, oy, diagMul, true, 'samcheom'); fireLine(diagBase + DIAG_OFFS_2[1], ox, oy, diagMul, true, 'samcheom'); }
  /* [v102] 관우 구슬 머즐 — 링 22px 0.06초 + 전기 스파크 3가닥 */
  if (base.kind === 'homing') {
    S.rings.push({ x: ox, y: oy, r0: 8, r1: 22, t: 0, life: 0.06, teal: true });
    addVfx({ type: 'spark', x: ox, y: oy, rot: aim, color: '#EAFFF1', size: 16, lines: 3, dur: 0.08 });
    if (bursts > 1) addVfx({ type: 'spark', x: ox, y: oy, rot: aim, color: '#FF8A3D', size: 14, lines: 4, dur: 0.08 });   // [v103] 방천화극 화염 창촉 머즐 주황 스파크
  }
  // 발사 연출
  spawnMuzzleFx(ox, oy, aim, atkAttr);
  if (base.kind === 'trail') S.trails.push({ x: ox, y: oy, r: 28, t: 1.4, dmg: dmg * 0.55, attr: base.attr });
  if (ui >= 2) spawnMuzzleFx(ox + rnd(-5, 5), oy + rnd(-5, 5), aim, '불');   // 의천검 중첩: 연속 사출 잔불
}

/* ---------- 경험치/카드 ---------- */
function gainExp(n) {
  const mul = (S.supports.some((s) => s.id === 'book') ? 1.25 : 1) * (GENERALS[heroIdx].passive === 'exp' ? 1.15 : 1);
  S.player.exp += n * mul;
  while (S.player.level < MAX_LEVEL && S.player.exp >= EXP_NEED[S.player.level - 1]) {
    S.player.exp -= EXP_NEED[S.player.level - 1];
    S.player.level++;
    S.pending++;
    const heal = S.player.maxhp * (GENERALS[heroIdx].passive === 'heal' ? .18 : LEVELUP_HEAL);   // [v102] 레벨업 회복 12%(회복 특성 18%)
    S.player.hp = Math.min(S.player.maxhp, S.player.hp + heal);
  }
  if (S.player.level >= MAX_LEVEL) S.player.exp = 0;   // [v96] Lv.15 상한 — 더 이상 경험치를 쌓지 않는다(HUD는 MAX)
  syncHUD();
}
function currentWeak() {
  if (!S) return null;
  if (S.boss) return S.boss.weak;
  const e = S.enemies.find((x) => !x.boss);
  return e ? e.weak : null;
}
function variantCount() { return Object.keys(S.variants || {}).filter((id) => S.variants[id] > 0).length; }
function cardPool() {
  const hero = GENERALS[heroIdx].name;
  const pool = [];
  const distinct = variantCount();
  for (const v of VARIANTS) {
    if (v.excl.includes(hero)) continue;   // 장비=장팔사모 제외, 관우=청룡언월도 제외, 장료·서황=칠성보도 제외
    const st = S.variants[v.id] || 0;
    if (st === 0) { if (distinct < VARIANT_MAX_SLOTS) pool.push({ type: 'variant', def: v, weight: 1.7 }); }
    else if (st < v.max) pool.push({ type: 'variantUp', def: v, weight: 2.0 });
  }
  if (S.supports.length < 4) for (const s of SUPPORTS) if (!S.supports.some((x) => x.id === s.id)) pool.push({ type: 'support', def: s, weight: 0.85 });
  for (const s of S.supports) if ((s.stage || 1) < 5) pool.push({ type: 'supupgrade', def: s, weight: 1.4 });
  return pool;
}
function pickCards(n, exclude) {
  const pool = cardPool(); const out = [];
  if (exclude && exclude.size) {
    const alt = pool.filter((c) => !exclude.has(c.def && c.def.id));
    if (alt.length >= n) { pool.length = 0; alt.forEach((c) => pool.push(c)); }
  }
  // D41: 첫 레벨업(레벨 2) 카드 3장 중 1장은 새 변형 카드 보장
  if (S.player.level === 2) {
    const wi = pool.findIndex((c) => c.type === 'variant');
    if (wi >= 0) out.push(pool.splice(wi, 1)[0]);
  }
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, c) => a + c.weight, 0);
    let r = Math.random() * total, i = 0;
    while (r > pool[i].weight) { r -= pool[i].weight; i++; }
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
function applyCard(c) {
  if (c.type === 'variant') S.variants[c.def.id] = 1;
  else if (c.type === 'variantUp') S.variants[c.def.id] = Math.min(c.def.max, (S.variants[c.def.id] || 0) + 1);
  else if (c.type === 'support') {
    S.supports.push({ ...c.def, stage: 1 });
    if (c.def.id === 'herb') { S.player.maxhp += 260; S.player.hp += 260; }
    if (c.def.id === 'saddle') S.player.speed += 32;
  } else if (c.type === 'supupgrade') {
    c.def.stage = (c.def.stage || 1) + 1;
    if (c.def.id === 'herb') { S.player.maxhp += 160; S.player.hp += 160; }
    if (c.def.id === 'saddle') S.player.speed += 18;
  }
  renderSlots(); syncHUD();
}

/* ---------- 레벨업 3택 카드 [v89] — 13385·13387 레퍼런스: 다크 카드·육각 크림 아트·3단계 다이아몬드·핵심 수치 강조 ---------- */
const ATTR_CARD = {
  '바람': ['바람', 'wind'], '불': ['불', 'fire'], '물': ['물', 'water'],
  '독성': ['독성', 'poison'], '낙뢰': ['낙뢰', 'thunder'],
  '물리': ['물리', 'phys'], '자연': ['자연', 'nature'], '지략': ['지략', 'wis'], '진법': ['진법', 'paljin'], '자석': ['자석', 'magnet']
};
function richCardDesc(str) {
  let h = String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  h = h.replace(/([+＋]?\d+(?:\.\d+)?\s?(?:%|줄|발|회|도|초|중첩|칸|개|번|배|단계|°)?)/g, '<span class="num">$1</span>');
  return h;
}
function cardHTML(c) {
  const d = c.def;
  const weak = currentWeak();
  const isVariant = c.type === 'variant' || c.type === 'variantUp';
  const cur = isVariant ? (S.variants[d.id] || 0) : 0;
  const nextStack = isVariant ? cur + 1 : (c.type === 'supupgrade' ? (d.stage || 1) + 1 : 1);
  const isNew = c.type === 'variant' || c.type === 'support';
  const hitWeak = isVariant && d.attr && weak === d.attr;
  const lead = isVariant
    ? `${d.name}${isNew ? ' 획득' : ' ' + nextStack + '중첩'}, `
    : (c.type === 'support' ? `${d.name} 획득, ` : `${d.name} ${nextStack}단계, `);
  const bodyText = richCardDesc(lead + d.desc);
  const ac = isVariant ? (ATTR_CARD[d.attr] || ATTR_CARD['물리']) : (ATTR_CARD[d.attr] || ['보조', 'sup']);
  const subTag = isVariant ? d.tag : d.owner;
  const pips = [];
  for (let i = 0; i < 3; i++) pips.push(`<i class="pip${i < Math.min(3, nextStack) ? ' on' : ''}"></i>`);
  return `<div class="card ${isVariant ? 'r-purple' : 'r-green'}" data-card>
    ${isNew ? '<span class="newBadge">신규</span>' : ''}
    <div class="cardHead"><b>${d.name}</b></div>
    <div class="cardArt"><div class="hex"><img src="${d.icon}" alt="${d.name}" decoding="sync" loading="eager" width="78" height="78"></div>${hitWeak ? '<span class="weakTag">▲ 약점</span>' : ''}</div>
    <div class="pipRow">${pips.join('')}</div>
    <div class="cardBody">
      <div class="cardTag">[${isVariant ? d.tag : '보조'}]${!isVariant && d.owner && d.owner !== '일반' ? ' · ' + d.owner : ''}</div>
      <p class="cardDesc">${bodyText}</p>
    </div>
    <div class="cardFoot"><span class="attrBadge ${ac[1]}">${ac[0]}</span></div>
  </div>`;
}
function pickStartCards(n, exclude) {
  const hero = GENERALS[heroIdx].name;
  const pool = [];
  for (const v of VARIANTS) {
    if (v.excl.includes(hero)) continue;
    pool.push({ type: 'variant', def: v, weight: 1 });
  }
  let src = exclude && exclude.size ? pool.filter((p) => !exclude.has(p.def.id)) : pool.slice();
  if (src.length < n) src = pool.slice();
  const out = [];
  while (out.length < n && src.length) out.push(src.splice(Math.floor(Math.random() * src.length), 1)[0]);
  if (out.length < n) {
    const rest = cardPool().filter((c) => !exclude || !exclude.has(c.def.id));
    while (out.length < n && rest.length) out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  }
  return out;
}
/* [v89] 레벨업/시작 선택 팝업 상태 — 후보 3장 · 남은 갱신 횟수 1/1 · 새로고침 1회 리롤 */
const LU = { kind: 'start', picks: [], rerolls: 1 };
/* [v102] 선택창 보유 슬롯 줄 — 잠금 칸·빈 칸을 없애고 보유(고유+획득 변형)만 1줄로 표시(넘치면 가로 스크롤) */
function renderLuSlots() {
  const el = $('#luSlots'); if (!el) return;
  const g = GENERALS[heroIdx];
  let h = `<div class="luSlot unique" title="${g.base.name}"><img src="${SPRITE_SRC[g.img]}" alt=""><span class="cnt">고유</span></div>`;
  let owned = 0;
  for (const v of VARIANTS) {
    const n = (S && S.variants[v.id]) || 0;
    if (n > 0) { h += `<div class="luSlot owned" title="${v.name} ×${n}"><img src="${v.icon}" alt=""><span class="cnt">×${n}</span></div>`; owned++; }
  }
  if (!owned) h += '<span class="luSlotsNone">보유 변형 없음</span>';
  el.innerHTML = h;
  el.classList.toggle('scroll', owned > 6);
}
function handleLuChoose(i) {
  const c = LU.picks[i]; if (!c || LU.locking) return;
  LU.locking = true;
  sfx('pick');
  applyCard(c);
  const box = $('#levelCards'); const el = box ? $$('[data-card]', box)[i] : null;
  const finish = () => {
    LU.locking = false;
    const lv = $('#levelup'); if (lv) lv.classList.add('hidden');
    if (LU.kind === 'start') {
      S.state = 'play'; S.startAt = performance.now(); S.t = 0; syncHUD();
    } else if (S.pending > 0) { S.pending--; showLevelUp(); }
    else S.state = 'play';
  };
  if (el) {
    el.classList.add('picked');   // [v102] 선택 카드 1.12배 상승 + 120ms 플래시
    /* [v103] 상단 중앙 스킬 토스트 — 이름 20px + 설명 1줄, 1.4초 (0.5초 장착 토스트 대체) */
    showSkillToast(c.def && c.def.name ? c.def.name : '장착 완료', c.def && c.def.desc ? c.def.desc : '');
    setTimeout(finish, 120);
  } else finish();
}
function renderLevelupCards(picks) {
  LU.picks = picks; LU.locking = false;
  const box = $('#levelCards');
  box.innerHTML = picks.map(cardHTML).join('');
  $$('[data-card]', box).forEach((el, i) => el.addEventListener('click', () => handleLuChoose(i)));
  const cnt = $('#luRerollCount'); if (cnt) cnt.textContent = LU.rerolls + '/1';
  const rb = $('#luRerollBtn'); if (rb) rb.disabled = LU.rerolls <= 0;
  renderLuSlots();
}
function rerollLevelup() {
  if (LU.rerolls <= 0 || !S) return;
  LU.rerolls--;
  const exclude = new Set(LU.picks.map((c) => c.def.id));
  const picks = LU.kind === 'start' ? pickStartCards(3, exclude) : pickCards(3, exclude);
  if (!picks.length) { LU.rerolls++; return; }
  sfx('pick');
  renderLevelupCards(picks);
}
/* [v89] 전투 진입 0초 — 초기 무기 3택 팝업. 고르기 전까지 전투 일시정지(S.state='startpick') */
function showStartSelect() {
  if (!S) return;
  S.state = 'startpick';
  LU.kind = 'start'; LU.rerolls = 1;
  const ribbon = $('#luRibbonTxt');
  if (ribbon) ribbon.textContent = '초기 무기';
  const mb = $('#missionBanner'); if (mb) mb.classList.add('hidden');
  renderLevelupCards(pickStartCards(3));
  $('#levelup').classList.remove('hidden');
}
/* [v89] 레벨업 — 업그레이드 3택 팝업(새로고침 1/1) */
function showLevelUp() {
  if (S && S.firstLvAt === null) { S.firstLvAt = Number(S.t.toFixed(1)); }
  sfx('levelup');
  if (S) triggerJuice(0, 4, 15);
  S.state = 'levelup';
  const ribbon = $('#luRibbonTxt');
  if (ribbon) ribbon.textContent = '업그레이드';
  const mb = $('#missionBanner'); if (mb) mb.classList.add('hidden');
  const picks = pickCards(3);
  if (!picks.length) {   // 고를 것이 없으면 금화로 바꾼다
    S.gold += 400; grantGold(400);
    S.state = 'play';
    return;
  }
  LU.kind = 'level'; LU.rerolls = 1;
  renderLevelupCards(picks);
  $('#levelup').classList.remove('hidden');
}

/* =========================================================
   본진 보급 [v89 · 13388 레퍼런스 5×5]
   · 상단 노랑 리본 "본진 보급" + 안내 "본진에서 보급이 도착했습니다" (X 버튼 없음)
   · 바깥 둘레 16칸: 밝은 크림+육각 배경 + 굵은 카툰 스킬 아이콘 (동전/잡보상 없음, 보유 스킬 위주)
   · 가운데 3×3: 현재 출격 장수 카툰 일러스트 + 광선/별 배경
   · 하단 노랑 3D 버튼 "보급 받기!"
   ========================================================= */
const SUP_LAYOUT = [
  { r: 1, c: 1, id: 'jaung' }, { r: 1, c: 2, id: 'bangcheon' }, { r: 1, c: 3, id: 'samcheom' }, { r: 1, c: 4, id: 'cheonggang' },
  { r: 2, c: 4, id: 'chilseong' }, { r: 3, c: 4, id: 'uicheon' }, { r: 4, c: 4, id: 'dokangae' }, { r: 4, c: 3, id: 'jangpal' },
  { r: 4, c: 2, id: 'cheongryong' }, { r: 4, c: 1, id: 'taiping' }, { r: 3, c: 1, id: 'hwagong' }, { r: 2, c: 1, id: 'baeguseon' }
];   // [v90] 4×4 외곽 12칸 시계 방향(좌상단 시작) — 속성 바람3/불3/물2/독성2/낙뢰2
function relicMul(attr) {
  let m = 1;
  if (S && S.relics) for (const r of RELICS) if (r.attr === attr && S.relics[r.id]) m *= 1 + 0.15 * Math.min(r.max, S.relics[r.id]);
  return m;
}
/* [v93] 보급 칸 표기 — 기능 태그(1~2단어)로 검 4종·창 3종·책 2종을 글자로도 구분한다 */
const SUPPLY_TAG = {
  jaung: '쌍검', bangcheon: '연사', samcheom: '삼지', cheonggang: '관통', chilseong: '반사', uicheon: '신속',
  dokangae: '독안개', jangpal: '도탄', cheongryong: '파동',
  taiping: '번개책', hwagong: '불꽃책', baeguseon: '깃부채',
  saddle: '안장', book: '병법', paljin: '팔진도', herb: '약초', gourd: '표주박'
};
const SUP_SUP_MAX = 5;
/* [v91] 12칸 고정 배정 — 장수별 제외 무기는 같은 유물 중복 대체를 폐기하고 비속성 보조 아이템으로 채워 항상 서로 다른 12종
   · 관우·위연·감녕 = 청룡언월도 제외 → 명마 안장 / 장비·마초·조인 = 장팔사모 제외 → 손자병법
   · 칠성보도 제외(장료·서황·조운·여몽·하후돈·장합) → 팔진도 */
const SUP_SUPPORT_ALT = { cheongryong: 'saddle', jangpal: 'book', chilseong: 'paljin' };
const SUP_SUPPORT_ORDER = ['saddle', 'book', 'paljin', 'herb', 'gourd'];
function supplySupportItem(id) {
  const s = SUPPORT_MAP[id];
  return { kind: 'support', def: s, label: s.name, icon: s.icon, attr: s.attr, tag: SUPPLY_TAG[id] || '' };
}
function supplyCellItem(id, hero) {
  const v0 = VARIANT_MAP[id];
  if (v0 && v0.excl.includes(hero)) return supplySupportItem(SUP_SUPPORT_ALT[id] || 'saddle');
  const v = VARIANT_MAP[id];
  if (v) return { kind: 'variant', def: v, label: v.name, icon: v.icon, attr: v.attr, tag: SUPPLY_TAG[id] || '' };
  const r = RELIC_MAP[id];
  return { kind: 'relic', def: r, label: r.name, icon: r.icon, attr: r.attr, tag: SUPPLY_TAG[id] || '' };
}
/* [v93] 칸 상태 배지 — 신규(초록) / 중첩 n/max(주황) / 만렙(회색) */
function supplyStatus(it) {
  const id = it.def.id;
  if (it.kind === 'variant' || it.kind === 'relic') {
    const cur = it.kind === 'relic' ? (S.relics[id] || 0) : (S.variants[id] || 0);
    const mx = it.def.max;
    if (cur <= 0) return { cls: 'new', text: '신규', cur: 0, max: mx };
    if (cur >= mx) return { cls: 'own', text: '만렙', cur, max: mx };
    return { cls: 'up', text: '중첩 ' + cur + '/' + mx, cur, max: mx };
  }
  const cur = (S.supports || []).find((x) => x.id === id);
  const st = cur ? (cur.stage || 1) : 0;
  if (st <= 0) return { cls: 'new', text: '신규', cur: 0, max: SUP_SUP_MAX };
  if (st >= SUP_SUP_MAX) return { cls: 'own', text: '만렙', cur: st, max: SUP_SUP_MAX };
  return { cls: 'up', text: '중첩 ' + st + '/' + SUP_SUP_MAX, cur: st, max: SUP_SUP_MAX };
}
/* [v93] 3·5칸 추가 보상 — 12칸 중 아직 안 뽑힌 칸에서 가중 선택(보유 강화 4 : 신규 1 : 만렙 0.25) */
function pickExtraFromGrid(picked, used) {
  const cand = [];
  let total = 0;
  for (let i = 0; i < picked.length; i++) {
    if (used.has(i)) continue;
    const st = supplyStatus(picked[i]);
    const w = st.cls === 'up' ? 4 : st.cls === 'new' ? 1 : 0.25;
    cand.push({ i, w }); total += w;
  }
  if (!cand.length || total <= 0) return -1;
  let r = Math.random() * total;
  for (const c of cand) { r -= c.w; if (r <= 0) return c.i; }
  return cand[cand.length - 1].i;
}
function supplyStatusLine(r) {
  if (r.maxed || !r.ok) return '최대 — 다른 아이템으로 대체';
  if (r.kind === 'support') return r.prev > 0 ? ('강화 ' + r.prev + ' → ' + r.next + ' / ' + r.max) : '신규 획득';
  return r.prev > 0 ? ('중첩 ' + r.prev + ' → ' + r.next + ' / ' + r.max) : '신규 획득';
}
function supAttrChip(attr, cls) {
  const am = ATTR_META[attr] || { main: '#c3ccd9', dark: '#5a6578', glyph: '' };
  const glyph = am.glyph || '보조';
  return `<span class="${cls || 'supChip'}" style="--ac:${am.main};--acd:${am.dark}"><i></i>${glyph}</span>`;
}
/* [v93] 결과 패널 — 당첨 아이콘 56px(금테) + 이름 22px + 속성 배지 + 신규/중첩 변화 + 효과 1줄, 3·5칸이면 ②③④⑤ 칩 나열 */
function renderSupplyResult(got) {
  const el = $('#rouletteMsg'); if (!el) return;
  const r = got[0];
  let h = `<div class="supRes">
    <div class="supResIcon" style="--ac:${(ATTR_META[r.attr] || { main: '#c3ccd9' }).main}"><img src="${r.icon}" alt="${r.name}"></div>
    <div class="supResBody">
      <div class="supResTop"><b class="supResName">${r.name}</b>${supAttrChip(r.attr)}<span class="supResUp${r.maxed || !r.ok ? ' max' : ''}">${supplyStatusLine(r)}</span></div>
      <div class="supResDesc">${r.desc || ''}</div>
    </div>
  </div>`;
  if (got.length > 1) {
    const NUMS = ['①', '②', '③', '④', '⑤'];
    h += '<div class="supResChips">' + got.map((g, k) => `<span class="supResChip"><i>${NUMS[k]}</i>${g.name} · ${supplyStatusLine(g)}</span>`).join('') + '</div>';
  }
  el.innerHTML = h;
}
function openRoulette() {
  S.state = 'roulette';
  const gridEl = $('#wheelGrid');
  const hero = GENERALS[heroIdx].name;
  /* [v91] 12칸 모두 서로 다른 아이템 — 제외 장수 대체 칸이 다른 칸과 겹치면 아직 안 쓴 보조 아이템으로 바꾼다 */
  const picked = [], usedIds = new Set();
  for (const cell of SUP_LAYOUT) {
    let it = supplyCellItem(cell.id, hero);
    if (usedIds.has(it.def.id)) {
      const altId = SUP_SUPPORT_ORDER.find((sid) => !usedIds.has(sid));
      if (altId) it = supplySupportItem(altId);
    }
    usedIds.add(it.def.id);
    picked.push(it);
  }
  const weakAttr = currentWeak();
  let html = '';
  for (let i = 0; i < SUP_LAYOUT.length; i++) {
    const { r, c } = SUP_LAYOUT[i];
    const it = picked[i];
    const am = ATTR_META[it.attr] || { cls: 'neutral', main: '#c3ccd9', dark: '#5a6578', glyph: '' };
    const st = supplyStatus(it);
    const isWeak = (it.kind === 'variant' || it.kind === 'relic') && it.attr === weakAttr;
    const glyph = am.glyph || '보조';
    html += `<div class="wcell attr-${am.cls}${isWeak ? ' weak' : ''}" data-cell data-ring="${i}" style="grid-row:${r};grid-column:${c};--ac:${am.main};--acd:${am.dark}" aria-label="${it.label} · ${it.tag}">
      <span class="wAttr">${glyph}</span>
      <span class="wState ${st.cls}">${st.text}</span>
      <img class="wcellImg" src="${it.icon}" alt="${it.label}">
      <span class="wTag">${it.tag || ''}</span>
      <span class="wName">${it.label}</span>
    </div>`;
  }
  const g = GENERALS[heroIdx];
  html += `<div class="dial supArt">
    <img class="supHero" src="${SPRITE_SRC[g.img]}" alt="${g.name}">
  </div>`;
  gridEl.innerHTML = html;
  /* 속성 범례 — 색+문자 이중 표기(색맹 대응) */
  const lg = $('#supLegend');
  if (lg) {
    const keys = ['물', '불', '독성', '바람', '낙뢰', '물리'];
    lg.innerHTML = keys.map((k) => supAttrChip(k, 'supChip')).join('') + '<span class="supLegendTxt">속성 배지</span>';
  }
  $('#rouletteMsg').innerHTML = '';
  const btn = $('#rouletteBtn');
  btn.disabled = false; btn.textContent = '보급 받기!';
  btn.onclick = () => spinRoulette(picked, btn);
  $('#roulette').classList.remove('hidden');
}
function closeRoulette() {
  $('#roulette').classList.add('hidden');
  S.state = 'play';
}
/* [v93] 룰렛 — 칸 이동마다 틱 소리, 멈춘 칸 1.22배 금테+광선, 3·5칸은 12칸 안에서 ②③④⑤ 순번 */
function spinRoulette(picked, btn) {
  btn.disabled = true; btn.textContent = '보급 받는 중…';
  const cells = $$('[data-cell]', $('#wheelGrid'));
  const n = cells.length || 12;
  const total = 30 + Math.floor(Math.random() * 14);
  let step = 0, prev = -1;
  const msg = $('#rouletteMsg'); if (msg) msg.innerHTML = '';
  const tick = () => {
    if (prev >= 0) cells[prev].classList.remove('lit');
    const cur = step % n;
    cells[cur].classList.add('lit');
    prev = cur;
    if (step > 3) { sfx('tick', 35); if (navigator.vibrate && SAVE.vib && step % 3 === 0) navigator.vibrate(5); }
    step++;
    if (step >= total) { finishSpin((step - 1) % n); return; }
    const p = step / total;
    setTimeout(tick, 34 + Math.pow(p, 2.4) * 190);
  };
  setTimeout(tick, 40);
  function finishSpin(idx) {
    if (prev >= 0) cells[prev].classList.remove('lit');
    const roll = Math.random();
    const count = S.rouletteCount === 0 ? 1 : (roll < .05 ? 5 : roll < .25 ? 3 : 1);   // [v94b] 1·3·5칸 = 75/20/5% (05-progression 기준) — 첫 상자 1칸 확정
    S.rouletteCount++;
    const idxs = [idx % picked.length];
    const used = new Set(idxs);
    let guard = 0;
    while (idxs.length < count && guard++ < 80) {
      const next = pickExtraFromGrid(picked, used);
      if (next < 0) break;
      idxs.push(next); used.add(next);
    }
    const got = idxs.map((ci) => awardItem(picked[ci]));
    saveNow();
    cells.forEach((c, i) => {
      c.classList.remove('lit');
      if (!used.has(i)) c.classList.add('dim');
    });
    const NUMS = ['①', '②', '③', '④', '⑤'];
    idxs.forEach((ci, k) => {
      const cell = cells[ci]; if (!cell) return;
      cell.classList.add(k === 0 ? 'win' : 'winSub');
      const badge = document.createElement('span');
      badge.className = 'wNum'; badge.textContent = NUMS[k] || String(k + 1);
      cell.appendChild(badge);
      if (k === 0) {
        for (let pi = 0; pi < 8; pi++) {
          const a = (pi / 8) * Math.PI * 2;
          const dot = document.createElement('i');
          dot.className = 'wSpark';
          dot.style.setProperty('--sx', (Math.cos(a) * 34).toFixed(1) + 'px');
          dot.style.setProperty('--sy', (Math.sin(a) * 34).toFixed(1) + 'px');
          cell.appendChild(dot);
        }
      }
    });
    renderSupplyResult(got);
    sfx('levelup');   // 당첨 팡파레
    if (navigator.vibrate && SAVE.vib) navigator.vibrate(count > 1 ? 30 : 15);
    btn.disabled = false; btn.textContent = '확인';
    btn.onclick = () => closeRoulette();
  }
}

/* [v93] 보급 보상 지급 — 구조화 결과 반환 { ok, id, name, kind, attr, icon, desc, prev, next, max, maxed }
   · 변형 보물(보유 시 중첩 강화)·속성 유물(속성 부여 + 피해 강화, 최대 3중첩)·비속성 보조 아이템(최대 5단계) */
function awardItem(it) {
  const v = it.def;
  const out = { ok: false, id: v.id, name: v.name || it.label, kind: it.kind, attr: it.attr, icon: it.icon, desc: v.desc || '', prev: 0, next: 0, max: 0, maxed: false };
  if (it.kind === 'support') {
    S.supports = S.supports || [];
    const cur = S.supports.find((s) => s.id === v.id);
    if (cur) {
      out.prev = cur.stage || 1; out.max = SUP_SUP_MAX;
      if ((cur.stage || 1) < SUP_SUP_MAX) {
        cur.stage = (cur.stage || 1) + 1; out.next = cur.stage; out.ok = true;
        if (v.id === 'herb') { S.player.maxhp += 160; S.player.hp += 160; }
        if (v.id === 'saddle') S.player.speed += 18;
        syncHUD();
      } else out.maxed = true;
      return out;
    }
    if (S.supports.length < 4) {
      S.supports.push(Object.assign({}, v, { stage: 1 }));
      out.prev = 0; out.next = 1; out.max = SUP_SUP_MAX; out.ok = true;
      if (v.id === 'herb') { S.player.maxhp += 260; S.player.hp += 260; }
      if (v.id === 'saddle') S.player.speed += 32;
      syncHUD();
      return out;
    }
    out.maxed = true;
    return out;
  }
  if (it.kind === 'relic') {
    const cur = S.relics[v.id] || 0;
    out.prev = cur; out.max = v.max;
    if (cur < v.max) {
      S.relics[v.id] = cur + 1; out.next = cur + 1; out.ok = true;
      S.forceAttr = v.attr;   // [v90] 속성 부여 — 내 공격 속성을 유물 속성으로 바꾼다
      syncHUD();
    } else out.maxed = true;
    return out;
  }
  const cur = S.variants[v.id] || 0;
  out.prev = cur; out.max = v.max;
  if (cur > 0) {
    if (cur < v.max) { S.variants[v.id] = cur + 1; out.next = cur + 1; out.ok = true; renderSlots(); syncHUD(); }
    else out.maxed = true;
    return out;
  }
  if (variantCount() < VARIANT_MAX_SLOTS) {
    S.variants[v.id] = 1; out.prev = 0; out.next = 1; out.ok = true; renderSlots(); syncHUD();
  } else out.maxed = true;
  return out;
}

/* =========================================================
   HUD · 슬롯 · 웨이브 바
   ========================================================= */
function syncHUD() {
  if (!S) return;
  const p = S.player;
  $('#hudLv').textContent = p.level;
  $('#hudWave').textContent = S.wave;
  $('#hudKills').textContent = S.kills;
  const sec = Math.floor(S.introDone ? S.t : 0);   // [v99] 시작 연출 중에는 0:00, 초기 무기 선택 완료 시점부터 시계 시작
  $('#hudTime').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  const pct = Math.max(0, p.hp / p.maxhp);
  $('#hpFill').style.width = (pct * 100).toFixed(1) + '%';
  /* [v102] HP 에너지바 대비 강화 — 밝은 초록 #59E35C / 노랑 / 빨강 */
  $('#hpFill').style.background = pct > .5 ? 'linear-gradient(#d6ffb0 0%,#59E35C 45%,#2fa644 100%)' : pct > .25 ? 'linear-gradient(#fff6b8 0%,#FFD93D 48%,#d99a22 100%)' : 'linear-gradient(#ffc4b8 0%,#FF6B6B 48%,#c8352a 100%)';
  $('#hpNum').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxhp);
  const isMaxLv = p.level >= MAX_LEVEL;   // [v96] Lv.15 상한 — 게이지 100% + MAX 표시
  const expTrack = $('#expTrack'); if (expTrack) expTrack.classList.toggle('max', isMaxLv);
  const expTxt = $('#expTxt');
  if (isMaxLv) {
    $('#expFill').style.width = '100%';
    $('#expNum').textContent = 'MAX';
    if (expTxt) expTxt.textContent = 'MAX';
  } else {
    const need = EXP_NEED[p.level - 1];
    $('#expFill').style.width = Math.min(100, (p.exp / need) * 100).toFixed(1) + '%';
    $('#expNum').textContent = Math.floor(p.exp) + '/' + need;
    if (expTxt) expTxt.textContent = Math.floor(p.exp) + ' / ' + need;
  }
  const br = $('#bossRow');
  if (S.boss) {
    br.classList.remove('hidden');
    $('#bossName').textContent = S.boss.name + (S.boss.phase ? ' · ' + S.boss.phase + '페이즈' : '');
    $('#bossFill').style.width = Math.max(0, S.boss.hp / S.boss.maxhp * 100) + '%';
  } else br.classList.add('hidden');
  const fill = $('#wbFill'); if (fill) fill.style.height = Math.min(100, (S.wave - 1) / 14 * 100) + '%';
  const now = $('#wbNow'); if (now) now.textContent = S.wave;
}
function tierClass(stage) { return stage >= 3 ? 't3' : stage >= 2 ? 't2' : 't1'; }
function renderSlots() {
  if (!S) return;
  const panel = $('#slotPanel');
  const g = GENERALS[heroIdx];
  const order = VARIANTS.map((v) => v.id).filter((id) => (S.variants[id] || 0) > 0);
  const total = Math.max(5, order.length);
  /* [v102] 슬롯이 늘어나도 한 줄 유지 — --cols로 칸 너비를 자동 축소(빈 칸이 6번째에서 줄바꿈되던 문제 해결) */
  let html = `<div class="slotRow" style="--cols:${1 + total}">`;
  html += `<div class="slotItem"><div class="slot unique t1" title="${g.base.name} · ${g.base.attack}"><img src="${SPRITE_SRC[g.img]}" alt=""><span class="slotOwn">고유</span></div><span class="slotName">${g.base.name}</span></div>`;
  for (let i = 0; i < total; i++) {
    const id = order[i], n = id ? S.variants[id] : 0;
    if (id) {
      const v = VARIANT_MAP[id];
      html += `<div class="slotItem"><div class="slot ${tierClass(n)}" title="${v.name} ×${n}"><img src="${v.icon}" alt=""><span class="stg">×${n}</span></div><span class="slotName">${v.name}</span></div>`;
    } else {
      html += `<div class="slotItem"><div class="slot empty">${ICONS.plus}</div><span class="slotName dim">빈 칸</span></div>`;
    }
  }
  html += '</div>';
  panel.innerHTML = html;
}
function buildWaveBar() {
  const el = $('#waveBar');
  let h = '<div class="wbFill" id="wbFill" style="height:0%"></div>';
  [5, 10, 15].forEach((n) => {
    h += `<div class="mark" style="bottom:${((n - 1) / 14 * 100).toFixed(1)}%">${ICONS.skull}<b>${n}</b></div>`;
  });
  h += '<div class="now" id="wbNow">1</div>';
  el.innerHTML = h;
}

/* =========================================================
   업데이트
   ========================================================= */
function update(dt) {
  if (!S || S.state !== 'play') return;
  /* [v75] QA 전용 — 지정한 보스 예고가 중간에 왔을 때 화면을 멈춘다 (?freeze=aimLine 등) */
  if (QA_FREEZE && S.bossAI && S.boss) {
    const aiSt = S.bossAI.getState();
    if (aiSt.state === 'telegraph' && String(aiSt.telegraphKind || '').toLowerCase() === QA_FREEZE && aiSt.telegraphT > 0 && aiSt.telegraphT <= aiSt.telegraphDur * 0.55) {
      S.state = 'qafreeze';
      return;
    }
    if (QA_FREEZE === 'charge' && aiSt.dash && aiSt.dash.stage === 'charge') { S.state = 'qafreeze'; return; }
    if (QA_FREEZE === 'recover' && aiSt.dash && aiSt.dash.stage === 'recover' && aiSt.dash.recoverT < 0.05) { S.state = 'qafreeze'; return; }
  }
  /* [v93] QA: ?freeze=aim(궁수 조준선) · ?freeze=rail(돌진병 레일) — 해당 상태가 화면에 차면 정지 */
  if (QA_FREEZE === 'aim' || QA_FREEZE === 'rail') {
    for (const e of S.enemies) {
      if (!e.boss && e.state === QA_FREEZE && e.stT >= (e.stateDur || 0) * 0.78) { S.state = 'qafreeze'; return; }
    }
  }
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 28);
  if (S.hitstop > 0) { S.hitstop = Math.max(0, S.hitstop - dt); return; }
  const p = S.player;
  const scale = 1;
  const edt = dt * scale;
  S.t += edt;
  if (S.waveBreak > 0) S.waveBreak = Math.max(0, S.waveBreak - dt);   // [v98] 보스 웨이브 클리어 브레이크 타이머(일시정지·팝업 중에는 흐르지 않는다)
  /* [v102] 시작 연출 0~0.8초 — 장수가 기본 고유 주무기만으로 자동 발사하며 y 0.66H→0.62H 전진.
     초기 무기 3택 팝업 없이 0.8초 뒤 바로 웨이브 1 시작(HUD 시계 0:00부터), 첫 선택은 첫 레벨업(15초 내외) 시점. */
  if (!S.introDone) {
    S.introT = (S.introT || 0) + edt;
    const ik = Math.min(1, S.introT / INTRO_SEC);
    if (!S.introMoved) p.y = H * (0.66 - 0.04 * ik);
    if (S.introT >= INTRO_SEC) {
      S.introDone = true;
      S.t = 0;
      S.guideRefX = p.x; S.guideRefY = p.y;   // [v103b] 가이드 이동 판정 기준점(연출 전진 완료 위치)
      p.moveAmt = 0; p.vx = 0; p.vy = 0; p.px = p.x; p.py = p.y;   // [v103b] 연출 자동 전진의 이동량이 가이드 이동 판정에 새지 않게
      startWave(1);
      syncHUD();
      return;
    }
  }
  /* [v103b] 드래그 가이드 영구 소멸 조건 — 전투 누적 9초 경과 또는 플레이어가 어느 방식(드래그·봇 직접 좌표 이동)으로든 14px 이상 이동 */
  if (!S.guideGone && S.introDone) {
    if (S.t >= 9) S.guideGone = true;
    else if (S.guideRefX === null || S.guideRefY === null) { S.guideRefX = p.x; S.guideRefY = p.y; }
    else if (Math.hypot(p.x - S.guideRefX, p.y - S.guideRefY) > 14) dismissDragGuide(true);
  }
  /* [v102] 미션 띠는 4.5초만 표시하고 자동으로 사라진다(방해하지 않는 상단 얇은 띠) */
  if (!S.missionHidden && S.t >= 4.5) { S.missionHidden = true; hideMission(); }
  if (dt > 0) {
    const ivx = (p.x - p.px) / dt, ivy = (p.y - p.py) / dt;
    p.vx += (ivx - p.vx) * Math.min(1, dt * 10);
    p.vy += (ivy - p.vy) * Math.min(1, dt * 10);
    const sp = Math.hypot(p.vx, p.vy);
    p.moveAmt += (Math.min(1, sp / 260) - p.moveAmt) * Math.min(1, dt * 8);
    p.px = p.x; p.py = p.y;
  }
  p.hitT = Math.max(0, p.hitT - dt * 5);
  p.hitFlash = Math.max(0, (p.hitFlash || 0) - dt * 12.5);   // [v102] 피격 순백 실루엣 0.08초
  p.atkT = Math.max(0, p.atkT - dt * 6);
  p.atkPose = Math.max(0, (p.atkPose || 0) - dt);
  p.recoil = Math.max(0, (p.recoil || 0) - dt * 9);
  if (p.moveAmt > 0.12) p.walkT = (p.walkT || 0) + dt * (0.85 + 0.55 * Math.min(1, p.moveAmt));   // 이동 중에만 걷기 1↔2 교차(속도 따라 빨라짐)
  if (S.swing) S.swing.t += dt;
  S.hurtCd = Math.max(0, (S.hurtCd || 0) - dt);

  /* [v93] 편대 편성 큐 — 웨이브 시작 때 buildWaveQueue()로 만든 항목을 시각순으로 출현 */
  if (S.spawnQueue && S.spawnQueue.length) {
    S.waveT = (S.waveT || 0) + edt;
    /* [v102] 화면 동시 60체 상한 — 상한에 닿으면 큐를 버리지 않고 잠시 대기한다(편성 유실 방지) */
    while (S.spawnQueue.length && S.spawnQueue[0].t <= S.waveT) {
      if (S.enemies.length >= 60) break;
      spawnFromQueue(S.spawnQueue.shift());
    }
    S.spawnLeft = S.spawnQueue.length;
  }
  // [D51] 기본 공격 1개 + 변형 8종 누적 중첩 (의천검이 공격 간격을 줄인다)
  S.atkCd = (S.atkCd || 0) - dt;
  if (S.atkCd <= 0) { fireBasic(); S.atkCd = attackInterval(); }
  if (S.volleys && S.volleys.length) {
    let ready = 0;
    for (let i = 0; i < S.volleys.length; i++) { const v = S.volleys[i]; v.t -= dt; if (v.t <= 0) ready++; }
    if (ready > 0) {
      pruneArr(S.volleys, (v) => v.t > 0);   // [v58] in-place 정리
      for (let i = 0; i < ready; i++) fireVolley(1);   // 방천화극: 연속 발사(멀티샷) — 추가 연사는 화염 창촉 외형
    }
  }
  // [v59] 보스 전방 연사(예약 탄) — 배원소·장만성 패턴
  if (S.ebursts.length) {
    for (let i = 0; i < S.ebursts.length; i++) {
      const q = S.ebursts[i]; q.t -= edt;
      if (q.t <= 0) {
        q.done = true;
        if (!q.src || q.src.hp > 0) {
          S.ebullets.push({ x: q.x, y: q.y, vx: Math.cos(q.ang) * q.sp, vy: Math.sin(q.ang) * q.sp, r: q.r, dmg: q.dmg, kind: q.kind, t: 0, trail: [], boss: true });
        }
      }
    }
    pruneArr(S.ebursts, (q) => !q.done);
  }
  // 탄
  for (const b of S.bullets) {
    b.t += dt;
    /* [v102] 유도 재작성 — 락온 1회 · 1.8rad/s 선회 · 총 70° 예산 소진/0.55초 후 직진 · 소실 시 0.08초 직진 후 현재 방향 ±35° 콘 재탐색 */
    if (b.homing && !b.homingDone && b.t >= (b.homingStart || 0)) {
      const hEnd = (b.homingStart || 0) + (b.homingDur || 0.55);
      if (b.t > hEnd || (b.turnBudget || 0) <= 0) b.homingDone = true;
      let tg = b.target;
      if (!tg || tg.hp <= 0) {
        b.target = null; tg = null;
        if (!b.retargetAt) b.retargetAt = b.t + 0.08;   // 타겟 소실 → 0.08초 직진
        if (b.t >= b.retargetAt && b.t <= hEnd) {
          b.retargetAt = 0;
          const cur0 = Math.atan2(b.vy, b.vx);
          tg = acquireHomingTarget(b.x, b.y, cur0, p.y, HOMING_RETARGET_CONE, HOMING_MIN_D, HOMING_MAX_D, null);
          if (tg) b.target = tg; else b.homingDone = true;
        }
      }
      if (tg && !b.homingDone) {
        const to = Math.atan2(tg.y - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx);
        const diff = wrapAngle(to - cur);
        const dist = Math.hypot(tg.x - b.x, tg.y - b.y);
        if (dist < 36 || Math.abs(diff) > Math.PI * 0.5) b.homingDone = true;   // 36px 이내 또는 타겟이 뒤로 지나감
        else {
          const maxStep = Math.min(Math.abs(diff), HOMING_TURN * dt);
          const apply = Math.min(maxStep, b.turnBudget || 0);
          const na = cur + (diff >= 0 ? 1 : -1) * apply;
          const spd = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * spd; b.vy = Math.sin(na) * spd;
          b.turnBudget = (b.turnBudget || 0) - apply;
        }
      }
    }
    if (b.accel) {
      const cur = Math.hypot(b.vx, b.vy) || 0.001;
      const ns = Math.min(b.maxSp || 620, cur + b.accel * dt);
      b.vx *= ns / cur; b.vy *= ns / cur;
    }
    if (b.boomerang && b.t > .45) {
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      b.vx = Math.cos(a) * 500; b.vy = Math.sin(a) * 500;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.rot += dt * 12;
    // 변형 궤적(도탄·벽반사·관통·연사) 기록
    if (b.path) {
      b.pathT = (b.pathT || 0) + dt;
      if (b.pathT >= 0.04) { b.pathT = 0; b.path.push({ x: b.x, y: b.y }); if (b.path.length > 18) b.path.shift(); }
    }
    if (b.kind === 'homing') {
      // [v91] 짧은 모션 트레일용 최근 위치만 기록 (에코 잔상 제거)
      if (!b.hist) b.hist = [];
      b.hist.push({ x: b.x, y: b.y });
      if (b.hist.length > MAX_RIBBON) b.hist.shift();   // [v58] 리본 트레일 포인트 12→6
    }
  }
  // [D51/v88 칠성보도] 좌우·상단 화면 경계에서 반사 (벽에 부딪히면 wallBounce 1회 소모, 장팔사모 도탄과 연동해 도탄 1회 추가)
  const wallBX = sideFrameMax() + 4;   // [v87] 반사 벽도 테두리 안쪽 레인 경계(10 → 테두리 끝+4 ≈ 45.7px)
  const wallTopY = 6;                  // [v88] 상단 경계 반사 — 화면 맨 위 밖으로 나가기 전에 튕긴다
  for (const b of S.bullets) {
    if (b.wallBounce > 0) {
      let hitWall = false;
      if (b.x < wallBX) { b.x = wallBX; b.vx = Math.abs(b.vx); hitWall = true; }
      else if (b.x > W - wallBX) { b.x = W - wallBX; b.vx = -Math.abs(b.vx); hitWall = true; }
      else if (b.y < wallTopY) { b.y = wallTopY; b.vy = Math.abs(b.vy); hitWall = true; }
      if (hitWall) {
        b.wallBounce--;
        b.dmg *= 0.25;   // [v101b] 벽 반사 탄 데미지 대폭 감쇠 — 반사 연쇄로 총피해가 3~5배로 폭주하지 않도록
        /* [v88] 장팔사모 도탄 탄이 벽에 튕기면 도탄 1회를 더 얻는다 (벽 반사+도탄 연동) */
        if (b.bounceMax > 0 && b.bounce < b.bounceMax) b.bounce = Math.min(b.bounceMax, b.bounce + 1);
        b.path.push({ x: b.x, y: b.y });
        spawnWallFx(b.x, b.y);
      }
    }
  }
  pruneArr(S.bullets, (b) => b.x > -40 && b.x < W + 40 && b.y > (b.wallBounce > 0 ? -H * 0.5 : -60) && b.y < H + 40 && (!b.life || b.t < b.life));
  // 화염 잔상 (진입선 아래로 내려온 적만 피격)
  for (const tr of S.trails) {
    tr.t -= dt;
    for (const e of S.enemies) if (targetable(e) && Math.hypot(e.x - tr.x, e.y - tr.y) < e.r + tr.r) e.hp -= tr.dmg * dt;
  }
  pruneArr(S.trails, (t) => t.t > 0);
  /* [v90] 독안개 장판(S.poisonZones) — 0.5초마다 범위 내 적에게 독 피해, 보스에게도 적용 */
  if (S.poisonZones && S.poisonZones.length) {
    for (const z of S.poisonZones) {
      z.t -= dt;
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick += 0.5;
        for (const e of S.enemies) {
          if (!targetable(e)) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) > z.r + e.r * 0.6) continue;
          e.hp -= z.dmg; igniteHitFlash(e);
          addFloat(e.x + rnd(-8, 8), e.y - e.r - 6, '-' + Math.round(z.dmg), '#b98cff');
        }
      }
    }
    pruneArr(S.poisonZones, (z) => z.t > 0);
  }
  // 적
  for (const e of S.enemies) {
    e.t += edt;
    e.hitT = Math.max(0, (e.hitT || 0) - edt * 5);
    e.hitFlash = Math.max(0, (e.hitFlash || 0) - edt * (e.boss ? 17 : 16.7));   // [v102] 순백 히트 플래시 0.06초(보스 0.05초)
    /* [v103] 진입선을 넘으면 피격 가능 — 흰 링 팝 1회(0.12초) + 알파 1.0 */
    if (!e.boss && e.entering && (e.y - e.r) >= ENGAGE_Y - 0.5) {
      e.entering = false; e.entered = true;
      S.rings.push({ x: e.x, y: e.y, r0: e.r * 0.7, r1: e.r * 1.6, t: 0, life: 0.12 });
    }
    /* [v90] 독성 도트(장팔사모 도탄 중독 등) — 0.5초 틱, 보라색 피해 숫자(#b98cff) */
    if (e.poisonT > 0) {
      e.poisonT -= edt;
      e.poisonTickT = (e.poisonTickT || 0) - edt;
      if (e.poisonTickT <= 0) {
        e.poisonTickT += 0.5;
        const pd = e.poisonTickDmg || 0;
        if (pd > 0 && targetable(e)) { e.hp -= pd; igniteHitFlash(e); addFloat(e.x + rnd(-8, 8), e.y - e.r - 8, '-' + Math.round(pd), '#b98cff'); }   // [v103] 진입선 위 적은 독 틱도 받지 않는다
      }
      if (e.poisonT <= 0) { e.poisonT = 0; e.poisonTickDmg = 0; }
    }
    e.fireKick = Math.max(0, (e.fireKick || 0) - edt * 4.2);   // [v70] 발사 반동(0.24초)
    if (e.push) { e.y += e.push * edt; e.push *= 0.92; }
    // [v52] 발사 전 예고(텔레그래프) 중에는 멈춰서 발사한다 — 예고를 보고 피할 틈을 준다
    if (e.boss && S.bossAI) {
      /* [v75] 우두머리 AI 모듈(boss_ai.js) — 3페이즈·7패턴·예고·탄 상한 120발 */
      if (e.wind > 0) e.wind = Math.max(0, e.wind - edt);
      if (e.drop > 0) {
        /* [v103] 보스 상단 하강 등장 0.8초 — 내려오는 동안에는 공격하지 않는다 */
        e.drop = Math.max(0, e.drop - edt);
        const dk = 1 - e.drop / BOSS_DROP_SEC, de = 1 - (1 - dk) * (1 - dk);
        e.x += (W / 2 - e.x) * Math.min(1, edt * 6);
        e.y = 96 + (245 - 96) * de;
        e.vx = 0; e.vy = 0;
        e.walkT = (e.walkT || 0) + edt * 2;
        continue;
      }
      const bx0 = e.x, by0 = e.y;
      const bossBusy = S.bossAI.isDashing();   // [v93] 레일·기 모으기·돌진·후딜·도약 복귀 중에는 사인 궤도를 멈춘다
      if (!bossBusy) {
        // 보스 상단 고정 구역(y 200~290px)을 2차 사인파로 오간다
        const cx = W / 2 + Math.sin(e.t * 0.9 + e.seed) * Math.max(24, W / 2 - bossLaneInset() - 16) + Math.sin(e.t * 1.9 + e.seed * 2.1) * 14;
        const cy = 245 + Math.sin(e.t * 0.62 + e.seed * 1.7) * 45;
        e.x += (bossClampX(cx) - e.x) * Math.min(1, edt * 3.2);   // [v87] 테두리 안쪽 보스 레인
        e.y += (Math.max(BOSS_Y_MIN, Math.min(BOSS_Y_MAX, cy)) - e.y) * Math.min(1, edt * 2.6);
        e.y = Math.max(BOSS_Y_MIN, Math.min(BOSS_Y_MAX, e.y));
        e.vx = (e.x - bx0) / Math.max(edt, 0.001);
        e.vy = (e.y - by0) / Math.max(edt, 0.001);
      } else { e.vx = 0; e.vy = 0; }
      S.bossAI.update(edt, e, S.player, onBossEvent);
      e.x = bossClampX(e.x);   // [v87] 보스 돌진(dash)도 테두리 안쪽에서 멈춘다
      if (bossBusy) {
        /* [v93] 돌진 상태머신은 보스 위치를 직접 잡는다 — 위 여백 70 / 아래 H−70, 미끄러짐 없도록 이동량으로 걷기 위상을 굴린다 */
        e.y = Math.max(70, Math.min(H - 70, e.y));
        e.vx = (e.x - bx0) / Math.max(edt, 0.001);
        e.vy = (e.y - by0) / Math.max(edt, 0.001);
      }
      e.walkT = (e.walkT || 0) + (Math.hypot(e.vx, e.vy) / (e.r * 1.5)) * edt;
      const ph = S.bossAI.getPhase();
      if (ph) { e.phase = ph.phase; e.phaseName = ph.name; }
    } else if (e.wind > 0) {
      e.wind -= edt;
      e.vx = 0;
      if (e.wind <= 0) {
        e.wind = 0;
        // [v59] 플레이어를 지나친 적은 발사하지 않고 예고만 취소한다
        if (canEnemyFire(e)) { fireEnemyPattern(e); e.fireKick = 1; } else e.pattern = null;
        e.cd = e.boss ? 2.1 * (e.phaseCdMul || 1) : e.kind === 'archer' ? rnd(1.8, 2.6) : e.kind === 'shield' ? rnd(4.2, 5.6) : 999;
      }
    } else if (e.boss) {
      // [v59] 보스 상단 고정 구역(y 140~240px) — 보스 AI 모듈이 없는 경우의 기존 사인 이동
      const bx0 = e.x, by0 = e.y;
      const cx = W / 2 + Math.sin(e.t * 0.9 + e.seed) * Math.max(24, W / 2 - bossLaneInset() - 16) + Math.sin(e.t * 1.9 + e.seed * 2.1) * 14;
      const cy = 245 + Math.sin(e.t * 0.62 + e.seed * 1.7) * 45;   // 200 ~ 290
      e.x += (bossClampX(cx) - e.x) * Math.min(1, edt * 3.2);   // [v87] 테두리 안쪽 보스 레인
      e.y += (Math.max(BOSS_Y_MIN, Math.min(BOSS_Y_MAX, cy)) - e.y) * Math.min(1, edt * 2.6);
      e.y = Math.max(BOSS_Y_MIN, Math.min(BOSS_Y_MAX, e.y));
      e.vx = (e.x - bx0) / Math.max(edt, 0.001);
      e.vy = (e.y - by0) / Math.max(edt, 0.001);
      e.walkT = (e.walkT || 0) + (Math.hypot(e.vx, e.vy) / (e.r * 1.5)) * edt;
      if (BP && BP.bosses && BP.bosses[e.name]) {
        const ph = BP.phaseFor(e.name, e.hp / e.maxhp);
        if (ph) { e.phase = ph.phase; e.phaseName = ph.name; e.phaseSpeedMul = ph.speedMul || 1; e.phaseCdMul = ph.cooldownMul || 1; }
      }
    } else {
      /* [v93] 일반 몹 4종 역할 상태머신 (졸병 march · 궁수 settle/aim/fire/cool · 돌진병 rail/wind/dash/pause · 방패 guard/wind) */
      updateEnemyRole(e, edt);
      /* [v102] 플레이어를 지나친 적은 화면 끝까지 내려가길 기다리지 않고 약간 아래(p.y+110)에서 상단으로 재등장시킨다 —
         유도 콘(±55°) 제한으로 플레이어 뒤 적을 못 맞히는 동안 웨이브가 멈춰 보이던 공백 제거 */
      if (e.y > (e.summoned ? H + 40 : Math.min(H + 40, p.y + 110))) {
        if (e.summoned) { e.hp = 0; e.expired = true; }   // [v75] 소환수는 화면 아래로 나가면 사라진다
        else {
          /* [v99] 웨이브 전멸제 — 화면 아래로 빠진 일반 적은 소멸(gone)하지 않고 남은 HP 그대로 상단 SPAWN_Y에서 재등장한다.
             처치·보석 없음, stopY 유지, 방패 첫 투척 1.2초·돌진병 쿨 0.6~1.2초 재설정 */
          S.waveEscapes = (S.waveEscapes || 0) + 1;
          e.y = SPAWN_Y; e.x = laneX(e.lane);
          e.entering = true; e.entered = false;
          e.state = 'march'; e.stT = 0; e.stateDur = 0;
          e.push = 0; e.poisonT = 0; e.poisonTickDmg = 0; e.poisonTickT = 0;
          e.wind = 0; e.windMax = 0; e.pattern = null; e.aimA = Math.PI / 2;
          e.vx = 0; e.vy = e.speed; e.traveled = 0; e.dashHit = false;
          e.lockX = null; e.lockY = null; e.dirX = 0; e.dirY = 1; e.dash = 0;
          e.formDrift = 0;
          e.hitFlash = 0; e.hitT = 0; e.fireKick = 0; e.stagger = 0;
          e.stopY = enemyStopY(e.kind);   // [v103] 통과 후 재등장 시엔 원래 정지선으로 복귀(방패 정지선이 플레이어 아래로 굳는 것 방지)
          if (e.kind === 'shield') { e.guardArrived = false; e.cd = 1.2; }
          else if (e.kind === 'spear') e.cd = rnd(0.6, 1.2);
          else if (e.kind === 'archer') e.cd = rnd(0.4, 0.8);
        }
      }
    }
    /* [v75] 소환수 수명 — 다하면 소리 없이 사라진다 */
    if (e.summoned) {
      e.life -= edt;
      if (e.life <= 0) { e.hp = 0; e.expired = true; }
    }
    // [v59] 적 공격 예고 시작 — 일반 몹은 updateEnemyRole 상태머신이 잡고, 여기서는 보스 AI 모듈이 없는 폴백 보스만 처리한다
    if (e.boss && !S.bossAI && e.wind <= 0 && targetable(e)) {
      e.cd -= edt;
      if (e.cd <= 0) {
        const pat = bossNextPattern(e);
        startEnemyWind(e, pat, pat === 'boss_aim' ? 0.9 : 0.6);
      }
    }
    /* [v93] 접촉 피해 — 보스 돌진 상태머신 중이거나 돌진 중인 돌진병은 면제(돌진 판정으로 단일 적용) */
    const noContact = (e.boss && S.bossAI && S.bossAI.isDashing()) || (e.kind === 'spear' && e.state === 'dash');
    if (targetable(e) && !noContact && Math.hypot(p.x - e.x, p.y - e.y) < p.r + e.r && S.hurtCd <= 0) { hurt(DMG_CONTACT); S.hurtCd = HURT_IFRAME; }
  }
  /* [v75] 불길 장판(burnStart) — 원 안에 서 있으면 0.35초마다 피해 */
  if (S.burnZones && S.burnZones.length) {
    for (const z of S.burnZones) {
      z.t -= edt;
      z.tick = (z.tick || 0) - edt;
      const inside = Math.hypot(S.player.x - z.x, S.player.y - z.y) <= z.radius + S.player.r * 0.3;
      if (inside && z.tick <= 0) { z.tick = 0.35; hurt(Math.round(z.dmg * 0.28)); }
    }
    S.burnZones = S.burnZones.filter((z) => z.t > 0);
  }
  // 적끼리 밀어내기 — 한 점에 겹쳐 쌓이지 않게 한다
  /* [v93] 예고·돌진 상태의 돌진병은 밀어내기에서 제외한다 — 레일·조준선 위치가 틀어지지 않게 */
  const noPush = (x) => !x.boss && x.kind === 'spear' && (x.state === 'rail' || x.state === 'wind' || x.state === 'dash' || x.state === 'pause');
  for (let i = 0; i < S.enemies.length; i++) {
    const a = S.enemies[i];
    if (a.boss || noPush(a)) continue;
    const aIn = a.y >= ENGAGE_Y + a.r - 0.5;   // [v103] 진입선 아래로 내려온 적은 적끼리 밀어내기로 진입선 위로 끌려 올라가지 않게 한다
    for (let j = i + 1; j < S.enemies.length; j++) {
      const b = S.enemies[j];
      if (b.boss || noPush(b)) continue;
      const bIn = b.y >= ENGAGE_Y + b.r - 0.5;
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = (a.r + b.r) * 1.25;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        /* [v94b] 적끼리 밀어내기가 적을 진입선 위로 밀어 올려 타겟 불가(웨이브 영구 정지)가 되지 않도록 y 하한 고정 */
        if (aIn) a.y = Math.max(ENGAGE_Y + a.r, a.y);
        if (bIn) b.y = Math.max(ENGAGE_Y + b.r, b.y);
      }
    }
    a.x = enemyClampX(a.x);   // [v87] 적끼리 밀어내기에도 테두리 안쪽 클램프
    if (aIn) a.y = Math.max(ENGAGE_Y + a.r, a.y);   // [v94b] 진입선 아래 고정
  }
  // 적 탄 (꼬리 잔상 기록 + 피격 판정)
  for (const b of S.ebullets) {
    b.t = (b.t || 0) + edt;
    b.x += b.vx * edt; b.y += b.vy * edt;
    if (!b.trail) b.trail = [];
    b.trailT = (b.trailT || 0) + edt;
    if (b.trailT >= 0.034) { b.trailT = 0; b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 6) b.trail.shift(); }
    if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r && S.hurtCd <= 0) { hurt(b.dmg || DMG_ARROW); S.hurtCd = HURT_IFRAME; b.dead = true; }
  }
  pruneArr(S.ebullets, (b) => !b.dead && b.x > -60 && b.x < W + 60 && b.y < H + 40 && b.y > -40);
  if (S.ebullets.length > EBULLET_CAP) S.ebullets.splice(0, S.ebullets.length - EBULLET_CAP);

  // [v88] 충돌 (진입선 ENTER_Y=38 아래로 진입한 적만 피격)
  for (const b of S.bullets) {
    if (b.dead) continue;
    for (const e of S.enemies) {
      if (!targetable(e)) continue;
      if (b.hitSet && b.hitSet.has(e)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) >= b.r + e.r) continue;
      let dmg = b.dmg;
      const isWeak = !!(b.attr && b.attr === e.weak);
      if (isWeak) dmg *= 1.6;
      if (e.kind === 'shield' && b.y > e.y) dmg *= .50;   // [v93] 방패 정예 전면 경감 0.35→0.50 (hpMul 1.80→1.00)
      e.hp -= dmg; e.hitT = 1;
      igniteHitFlash(e);
      /* [v102] 구형 에너지볼 명중 — 같은 적 0.08초 내 중복 히트 이펙트는 1회로 병합 */
      const homingHit = b.kind === 'homing';
      const fxDup = homingHit && (S.t - (e.lastOrbFxT === undefined ? -9 : e.lastOrbFxT)) < 0.08;
      if (homingHit && !fxDup) e.lastOrbFxT = S.t;
      e.lastHitHoming = homingHit;
      // 타격감: 짧은 뒤로 밀림(넉백 y -= 10~14) + 흰 번쩍임 + 타격 파편 · [v102] 방패 정예 버팀(guard) 중에는 밀리지 않아 상단으로 떠내려가지 않는다
      if (!e.boss && !(e.kind === 'shield' && e.state === 'guard')) {
        knockUp(e, rnd(10, 14));   // [v103] 넉백 하한 — 상단 밴드로 밀려 올라가지 않는다
        e.x = enemyClampX(e.x);   // [v87]
      }
      const isHeavy = !!e.boss || e.kind === 'shield';
      const hitAng = Math.atan2(b.vy, b.vx);
      if (!fxDup) {
        spawnHitFx(e.x, e.y, e.r, b.attr, hitAng, isHeavy, isWeak);
        if (homingHit) { S.rings.push({ x: e.x, y: e.y, r0: 15, r1: 22, t: 0, life: 0.12, teal: true }); addVfx({ type: 'spark', x: e.x, y: e.y, rot: hitAng, color: '#4DFF9A', size: 14, lines: 6, dur: 0.12 }); }
      }
      spawnHitParticles(e.x, e.y, e.r, b.attr, hitAng);
      // [v59] 효과음은 SFX.play('hit') 단일 경로 · 일반몹 피격 hitstop=0(연타 끊김 제거), 보스 타격은 흔들림만
      if (!fxDup) sfx('hit', 45);
      if (isHeavy) triggerJuice(0, e.boss ? 4 : 2.5, 15);
      else if (b.kind === 'homing') triggerJuice(0, 1.6, 0);
      addFloat(e.x, e.y - e.r - 6, '-' + Math.round(dmg), isWeak ? '#ffe066' : '#ffffff');
      if (GENERALS[heroIdx].passive === 'knock') e.push = 60;
      // [D51 청룡언월도] 적 명중 시 주변 범위 폭발 파동 추가
      if (b.shock > 0) spawnShockwave(e.x, e.y, b.shock, b.dmg, b.attr);
      if (b.dokangae > 0) spawnPoisonZone(e.x, e.y, b.dmg, b.dokangae);   // [v90] 독안개 장판
      if (b.poisonBounce) applyPoison(e, b.dmg);                          // [v90] 장팔사모(독성) 도탄 중독
      if (!b.hitSet) b.hitSet = new Set();
      b.hitSet.add(e);
      // [v88] 장팔사모/장비 기본 도탄 — 바로 옆 가장 가까운 안 맞은 적을 향해 정확히 꺾는다
      if (b.bounce > 0) {
        const next = pickBounceTarget(b, e);
        if (next) {
          const a = Math.atan2(next.y - b.y, next.x - b.x);
          const spd = Math.max(430, Math.min(560, Math.hypot(b.vx, b.vy)));
          b.vx = Math.cos(a) * spd; b.vy = Math.sin(a) * spd;
          b.bounce--;
          b.path.push({ x: b.x, y: b.y });   // 꺾임 궤적 꼭짓점
          spawnHitFx(b.x, b.y, 8, b.jangpal > 0 ? '#8BE05A' : '#ffb020', a, false, false);
          break;   // 새 방향으로 꺾었으니 같은 프레임의 추가 충돌 판정은 멈춘다
        }
        b.bounce = 0;
        // 1:1 보스전 보정(D41): 튈 대상이 없으면 보스에게 최소 1회 추가 타격
        if (S.boss && e === S.boss && b.idx === undefined) {
          const extra = b.dmg * 0.5;
          e.hp -= extra; addFloat(e.x, e.y - e.r - 24, '-' + Math.round(extra), '#ffd93d');
        }
        // [v88] 탐색 반경 내 다음 적이 없으면 튕기듯 직진하다가 사거리 종료로 소멸
        if (b.pierceLeft > 0) { const used = (b.pierceMax || 0) - b.pierceLeft; b.pierceLeft--; b.dmg *= (used === 0 ? 0.55 : 0.35); b.r = Math.max(5, b.r - 0.4); continue; }
        b.life = Math.min(b.life || 9, b.t + 0.30);
        break;
      }
      // [D51 청강검] 적을 뚫고 뒤 적까지 관통 — [v101b] 첫 관통 0.55배, 그 이후 관통은 0.35배로 감쇠
      if (b.pierceLeft > 0) {
        const used = (b.pierceMax || 0) - b.pierceLeft;
        b.pierceLeft--; b.dmg *= (used === 0 ? 0.55 : 0.35); b.r = Math.max(5, b.r - 0.4); continue;
      }
      b.dead = true;
      break;
    }
  }
  pruneArr(S.bullets, (b) => !b.dead);

  // 죽음 (in-place 정리 — filter 새 배열 할당 제거)
  let aliveN = 0;
  for (let i = 0; i < S.enemies.length; i++) {
    const e = S.enemies[i];
    if (e.hp > 0) { S.enemies[aliveN++] = e; continue; }
    if (e.gone) continue;   // [v93] 화면 아래로 빠져 소멸 — 처치 수·보석·이펙트 없음
    if (e.expired) { spawnDeathFx(e.x, e.y, e.r, false, e.kind); continue; }   // [v75] 소환수 수명 만료 — 처치 수·보석 없음
    S.kills++;
    if (e.boss) sfx('boss_kill'); else sfx('kill', 40);
    S.gems.push({ x: e.x, y: Math.max(ENTER_Y, e.y), vy: GEM_VY, v: e.boss ? 60 : WAVE_GEM_EXP[Math.max(0, Math.min(WAVE_GEM_EXP.length - 1, S.wave - 1))], t: 0, homing: false, hspd: 0 });   // [v97] 웨이브별 보석 경험치(WAVE_GEM_EXP) · 보스 60 고정 · [v99] 100% 호밍 회수
    spawnDeathFx(e.x, e.y, e.r, !!e.boss, e.kind, !!e.lastHitHoming);   // 묵직한 폭발(Leira) + 충격파 링 + 파편 · [v102] 관우 구슬 킬 파열
    // [v59] 적이 처치되거나 화면 밖으로 나가도 이미 발사된 적 탄막(S.ebullets)은 건드리지 않는다 — 독립 유지(끝까지 날아간다)
    if (e.boss) {
      S.boss = null;
      S.bossAI = null;
      S.burnZones = [];
      S.bossKills.push(e.name);
      /* [v75] 우두머리 격파 기록·도감 등록·장수 해금(save_progression.js) */
      let killNote = '';
      if (PROG && PROG.recordBossKill) {
        const r = PROG.recordBossKill(e.name);
        if (r && r.newlyUnlockedGenerals && r.newlyUnlockedGenerals.length) killNote = ' · 장수 해금 ' + r.newlyUnlockedGenerals.join(', ');
      }
      S.gold += 500;
      const bdef = ((STORY && STORY.boss) ? STORY.boss(e.name) : null) || ((P2 && P2.boss) ? P2.boss(e.name) : null);
      if (bdef && bdef.defeat) toast(bdef.defeat + killNote, 2400);   // [v73] 격파 대사 1줄 · [v75] 2부·3부 대사
      else if (killNote) toast(killNote.slice(3), 2000);
      /* [v99] W15 보스 격파 — 즉시 승리 대신 BOSS_BREAK_SEC(1.10초) 유예 뒤 승리 화면(웨이브 진행 블록에서 처리) */
      if (S.wave !== 15 && window.BGM) window.BGM.setScene('battle');   // [v73] 보스 처치 → 일반 전투 BGM 복귀
    }
  }
  S.enemies.length = aliveN;

  /* [v99] 경험치 구슬 100% 자동 흡수(자석 호밍) — 드롭 후 GEM_HOME_DELAY 동안 낙하 연출, 이후 100% 플레이어에게 빨려 들어온다.
     화면 아래로 흘러 소멸하지 않는다(보스 보석 포함). */
  const magnet = S.supports.some((s) => s.id === 'gourd') ? 260 : 185;
  let gemN = 0;   // [v58] in-place 정리
  for (let i = 0; i < S.gems.length; i++) {
    const g = S.gems[i];
    g.t = (g.t || 0) + dt;
    let d = Math.hypot(p.x - g.x, p.y - g.y);
    if (!g.homing && (d < magnet || g.t >= GEM_HOME_DELAY)) g.homing = true;
    if (g.homing) {
      g.hspd = Math.min(GEM_HOME_MAX, (g.hspd || GEM_HOME_SPD0) + GEM_HOME_ACC * dt);
      const step = g.hspd * dt;
      if (step >= d || d < 26) { sfx('gem', 55); gainExp(g.v); continue; }   // 흡수(제거) · 보석 획득음
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      g.x += Math.cos(a) * step; g.y += Math.sin(a) * step;
    } else {
      g.y += GEM_VY * dt;
    }
    if (Math.hypot(p.x - g.x, p.y - g.y) < 26) { sfx('gem', 55); gainExp(g.v); continue; }
    S.gems[gemN++] = g;   // [v99] 화면 밖 이탈 소멸 없음 — 남은 구슬은 전부 회수된다
  }
  S.gems.length = gemN;

  // 떠오르는 데미지 숫자
  for (let i = 0; i < S.floats.length; i++) { const f = S.floats[i]; f.t -= dt; f.y -= 46 * dt; }
  pruneArr(S.floats, (f) => f.t > 0);

  // 타격 파편 · 처치 터짐 링
  for (let i = 0; i < S.particles.length; i++) { const pt = S.particles[i]; pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; pt.vx *= 0.92; }
  pruneArr(S.particles, (pt) => pt.t > 0);
  for (let i = 0; i < S.rings.length; i++) S.rings[i].t += dt;
  pruneArr(S.rings, (rg) => rg.t < rg.life);
  // [D51 청룡언월도] 충격 파동
  if (S.shocks) { for (let i = 0; i < S.shocks.length; i++) S.shocks[i].t += dt; pruneArr(S.shocks, (sh) => sh.t < sh.life); }
  // 발광·스프라이트 연출(머즐/피격/폭발/잔상)
  for (let i = 0; i < S.vfx.length; i++) S.vfx[i].t += dt;
  pruneArr(S.vfx, (v) => v.t < v.dur);

  // 보급 상자
  if (S.box && Math.hypot(p.x - S.box.x, p.y - S.box.y) < p.r + S.box.r) {
    S.box = null; sfx('pick'); openRoulette(); return;
  }
  // 레벨업
  if (S.pending > 0 && S.state === 'play') { S.pending--; showLevelUp(); return; }
  // 웨이브 진행 — [v99] 전멸제: 스폰 큐 소진 + 화면의 적 0(보스·소환수 포함)일 때만 다음 웨이브. 보스 돌진 중에는 판정 보류
  const bossDashing = !!(S.boss && S.bossAI && S.bossAI.isDashing());
  if (S.introDone && !bossDashing && (!S.spawnQueue || S.spawnQueue.length === 0) && S.enemies.length === 0) {
    /* [v99] 보스 웨이브(W5·W10·W15) 클리어 직후 1.10초 브레이크 — 다음 웨이브/승리 화면 전에 숨 고르는 유예.
       유예 중에는 보스가 이미 없으므로 S.bossAI.update·예고·돌진·새 탄 생성이 없다(남은 적탄은 그대로 비행·소멸).
       일시정지·보급 룰렛·레벨업 팝업 중에는 update()가 멈추므로 타이머도 함께 멈추고, 팝업을 닫으면 남은 시간부터 이어진다. */
    /* [v102] 웨이브 클리어 회복 — 일반 6%, 보스 웨이브 10% (웨이브당 1회) */
    if (!S.waveHealGiven) {
      S.waveHealGiven = true;
      const hm = BOSS_BREAK_WAVES.indexOf(S.wave) >= 0 ? BOSS_WAVE_CLEAR_HEAL : WAVE_CLEAR_HEAL;
      const hAmt = Math.round(p.maxhp * hm);
      if (p.hp > 0) { p.hp = Math.min(p.maxhp, p.hp + hAmt); addFloat(p.x, p.y - 52, '+' + hAmt, '#59E35C'); }
    }
    if (BOSS_BREAK_WAVES.indexOf(S.wave) >= 0 && !S.bossBreakArmed) {
      S.bossBreakArmed = true; S.waveBreak = BOSS_BREAK_SEC;
    } else if (S.waveBreak > 0) {
      /* 유예 시간 대기 — 스폰·돌진 없음 */
    } else if (S.wave >= 15) endGame(true);
    else startWave(S.wave + 1);
  }
  // HUD
  syncHUD();
}
function addFloat(x, y, text, color) {
  if (S.floats.length >= MAX_FLOATS) S.floats.shift();   // [v58] 데미지 팝업 상한 25개
  S.floats.push({ x, y, text, color, t: .65 });
}
/* [v58] fx 스트립·파티클 상한 유지 푸시 */
function addVfx(v) {
  if (!S) return;
  if (S.vfx.length >= MAX_VFX) S.vfx.shift();   // [v58] 동시 fx 스트립 상한 20개
  if (v.t === undefined) v.t = 0;   // [v103] t 미지정 시 NaN으로 즉시 소멸하던 문제 수정 — 스파크·스플래시가 실제로 그려지게
  S.vfx.push(v);
}
function addParticle(pt) {
  if (!S) return;
  if (S.particles.length >= MAX_PARTICLES) S.particles.shift();   // [v58] 파티클 상한 60개
  S.particles.push(pt);
}
/* ---------- 타격 파편 · 처치 터짐 이펙트 ---------- */
const ATTR_TONES = { '낙뢰': '#FFD93D', '불': '#FF6B3D', '물': '#3EA6FF', '바람': '#58D68D', '독성': '#A45CF0', '물리': '#FFE9A8' };
/* ---------- [v91] 연출 스폰: 《궁수의 전설》 미니멀 클린 — 연기·뭉게구름 스프라이트 폐기, 짧은 스파크·히트 플래시만 ---------- */
function spawnMuzzleFx(x, y, ang, attr) {
  const tone = ATTR_TONES[attr] || '#ffe066';
  addVfx({ type: 'spark', x: x + Math.cos(ang) * 5, y: y + Math.sin(ang) * 5, rot: ang, color: tone, size: 14, lines: 3, dur: 0.09 });
}
function spawnHitFx(x, y, r, attr, ang, isHeavy, isWeak) {
  const tone = ATTR_TONES[attr] || '#FFE9A8';
  const a0 = ang === undefined ? 0 : ang;
  /* 작고 선명한 히트 스파크 1개만 — 흰 코어 + 속성색 짧은 잔선 */
  addVfx({ type: 'spark', x, y, rot: a0, color: tone, size: (isHeavy ? 14 : 10) * (isWeak ? 1.15 : 1), lines: isHeavy ? 4 : 3, dur: 0.12 });
  if (isWeak) addVfx({ type: 'spark', x, y, rot: a0 + Math.PI / 2, color: '#ffffff', size: 8, lines: 2, dur: 0.10 });
  /* [v103] 속성별 소형 스플래시 1개(0.10초) — 연타로 타격이 겹치면 0.06초 스로틀에 1개만 */
  if (ATTR_GLOW[attr] && S && (S.t - (S._splashAt === undefined ? -9 : S._splashAt)) >= 0.06) {
    S._splashAt = S.t;
    addVfx({ type: 'splash', attr, x, y, rot: a0, size: isHeavy ? 28 : 22, dur: 0.10 });
  }
}
function spawnHitParticles() { /* [v91] 과한 타격 파편 스팸 제거 — 히트 플래시 + 히트 스파크만 유지 */ }
/* [D51/v88] 도탄 대상 선택: 직전 타격 적·이미 맞힌 적을 제외한, 바로 옆 탐색 반경 내 가장 가까운 적 */
const BOUNCE_RANGE = 170;   // 390px 기준 인접 레인(≈61px)+위아래 2줄까지
function pickBounceTarget(b, e) {
  let best = null, bd = BOUNCE_RANGE * BOUNCE_RANGE;
  for (const x of S.enemies) {
    if (x === e || !targetable(x) || x.hp <= 0) continue;
    if (b.hitSet && b.hitSet.has(x)) continue;
    const d = (x.x - e.x) ** 2 + (x.y - e.y) ** 2;
    if (d < bd) { bd = d; best = x; }
  }
  return best;
}
/* [D51] 청룡언월도 충격 파동: 적 명중 지점에서 주변 범위 폭발 */
function spawnShockwave(x, y, stack, dmg, attr) {
  const r = 58 + stack * 22;
  S.shocks = S.shocks || [];
  // 같은 자리 연타로 파동 링이 겹쳐 화면을 덮지 않도록 표시만 스로틀(피해는 매 타격 정상 적용)
  const dup = S.shocks.some((sh) => sh.t < 0.12 && Math.hypot(sh.x - x, sh.y - y) < 28);
  if (!dup && S.shocks.length < 18) S.shocks.push({ x, y, r, t: 0, life: 0.34, stack });
  for (const e of S.enemies) {
    if (!targetable(e)) continue;
    if (Math.hypot(e.x - x, e.y - y) > r + e.r) continue;
    const dd = dmg * (0.22 + 0.08 * stack);   // [v90 안 C] 청룡 파동 0.30+0.12s → 0.22+0.08s
    e.hp -= dd; e.hitT = Math.max(e.hitT || 0, 0.6);
    igniteHitFlash(e);
    if (!e.boss && !(e.kind === 'shield' && e.state === 'guard')) knockUp(e, rnd(4, 8));
    addFloat(e.x, e.y - e.r - 14, '-' + Math.round(dd), '#ffe066');
  }
  if (!dup) spawnHitFx(x, y, 20, '낙뢰', 0, true, false);
  triggerJuice(0, 0, 0);
}
/* [v90] 독성 — 장팔사모 도탄 중독(3.0초, 0.5초 틱당 b.dmg×15%, 총 90%) · 독안개 장판(3.5초, 반경 62, 0.5초 틱당 b.dmg×10%, 총 70%) */
function applyPoison(e, dmg) {
  if (!e) return;
  const tickDmg = dmg * 0.15;
  e.poisonDur = 3.0;
  e.poisonT = 3.0;
  e.poisonTickT = 0.5;
  e.poisonTickDmg = Math.max(e.poisonTickDmg || 0, tickDmg);   // 중첩 시 지속시간만 갱신(틱 피해는 큰 값 유지)
}
/* [v102] 독안개 재설계 — 반경 36(+6/중첩), 2.6초, 동시 최대 4개, 65px 병합, 0.35초 쿨다운당 1개, 0.5초 틱(중첩1 14%×5틱=70%) */
function spawnPoisonZone(x, y, dmg, stack) {
  if (!S) return;
  S.poisonZones = S.poisonZones || [];
  if (S.introDone && S.t - (S._poisonLastAt === undefined ? -9 : S._poisonLastAt) < POISON_ZONE_CD) return;
  S._poisonLastAt = S.t;
  const dur = POISON_ZONE_DUR;
  const radius = 36 + (stack - 1) * 6;
  const tickDmg = dmg * (0.14 + 0.03 * (stack - 1));   // 1중첩 0.5초당 14% × 5틱 = 70% · 2중첩 17% × 5틱
  for (const z of S.poisonZones) {
    if (Math.hypot(z.x - x, z.y - y) < POISON_ZONE_MERGE) { z.x = x; z.y = y; z.r = Math.max(z.r, radius); z.t = dur; z.dur = dur; z.dmg = Math.max(z.dmg, tickDmg); return; }
  }
  if (S.poisonZones.length >= POISON_ZONE_MAX) S.poisonZones.shift();
  S.poisonZones.push({ x, y, r: radius, t: dur, dur, tick: 0.5, dmg: tickDmg, stack });
}
/* [D51 칠성보도] 좌우 벽 반사 스파크 — [v103] 금색 스파크 6px */
function spawnWallFx(x, y) {
  addVfx({ type: 'spark', x, y, rot: 0, color: '#FFD34E', size: 12, lines: 4, dur: 0.10 });
}
/* [v91] 처치 이펙트 — 뭉게구름 폭발 스프라이트·파편 스팸 제거, 선명한 링 + 짧은 스파크만 */
function spawnDeathFx(x, y, r, boss, kind, homingKill) {
  if (homingKill && !boss) {
    /* [v102] 관우 구슬 킬 파열 — 반경 46px 청록 링 1개 + 흰 잔점 6개(0.18초) */
    S.rings.push({ x, y, r0: 10, r1: 46, t: 0, life: 0.18, teal: true });
    addVfx({ type: 'spark', x, y, rot: S.t, color: '#4DFF9A', size: 18, lines: 6, dur: 0.18 });
    return;
  }
  S.rings.push({ x, y, r0: r * 0.5, r1: boss ? 94 : 40, t: 0, life: boss ? 0.34 : 0.24 });
  addVfx({ type: 'spark', x, y, rot: 0, color: '#ffe27a', size: boss ? 30 : 15, lines: boss ? 6 : 4, dur: 0.16 });
  if (boss) triggerJuice(0.07, 7, 80);
}
function hurt(n) {
  const p = S.player;
  p.hitT = 1; p.hitFlash = 1; triggerJuice(0, 5, 0);   // [v59] 피격 hitstop 0 — 흔들림만 (진동은 아래 피격 진동 단일 경로) · [v102] 피격 순백 플래시
  if (S.supports.some((s) => s.id === 'paljin') && Math.random() < .15) { sfx('pick', 80); return; }
  /* [v102] 첫 10초 안전 구간 — 초반 피해 50% 감소(보호막 링 표시) */
  if (S.introDone && S.t < SAFE_SEC) n = Math.max(1, Math.round(n * 0.5));
  S.hitTaken = (S.hitTaken || 0) + 1;   // [v75] 무피격 승리 업적(noHitStageClear) 판정용
  p.hp -= n; sfx('hit', 90);
  /* [v88] 피격 진동 — 적 접촉·적 탄·보스 장판 공통 경로(hurt). 설정의 진동 토글(SAVE.vib)과 연동 */
  if (navigator.vibrate && SAVE.vib) navigator.vibrate(40);
  if (p.hp <= 0) {
    p.hp = 0;
    if (!S.revived) { S.state = 'revive'; $('#revive').classList.remove('hidden'); }
    else endGame(false);
  }
  syncHUD();
}

/* =========================================================
   그리기
   ========================================================= */
/* 타격 연출·탄 시인성 감쇠 계수 (draw에서 탄 수 기준으로 갱신) */
let _visD = 1;
/* [v58] 3) 패럴랙스 타일(bgFar/bgMid/bgNear)을 화면 크기×DPR 오프스크린 캔버스에 1회 캐싱 — 매 프레임 스케일링 부하 제거 */
function parallaxTile(key, img) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  const t = _plx[key];
  if (t && t.img === img && t.w === W && t.h === H && t.dpr === DPR) return t.cv;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * DPR));
  c.height = Math.max(1, Math.round((H + 1) * DPR));
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, c.width, c.height);
  _plx[key] = { img, w: W, h: H, dpr: DPR, cv: c };
  return c;
}
function drawParallaxLayer(key, img, speed) {
  const tile = parallaxTile(key, img);
  if (!tile) return false;
  // 세로 무한 타일: 12시 전방 종스크롤에 맞춰 배경이 위→아래(+y 증가)로 내려온다.
  // 위·아래 1px 오버랩 + 짝/홀 타일 대칭 미러 루프(scale(1,-1))로 타일 경계 가로선을 없앤다.
  const scroll = S.t * speed;
  const base = Math.floor(scroll / H), frac = scroll - base * H;
  for (let k = 0; k < 2; k++) {
    const n = base + k, y = frac - k * H;
    if (n % 2 === 0) ctx.drawImage(tile, 0, y, W, H + 1);
    else { ctx.save(); ctx.translate(0, y + H); ctx.scale(1, -1); ctx.drawImage(tile, 0, -1, W, H + 1); ctx.restore(); }
  }
  return true;
}
/* [v58] 3) 그라디언트·발광 스프라이트 1회 캐시 — 매 프레임 createRadialGradient/createLinearGradient 제거 */
function makeGlowSprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i < stops.length; i++) rad.addColorStop(stops[i][0], stops[i][1]);
  g.fillStyle = rad; g.fillRect(0, 0, size, size);
  return c;
}
let _sprTrail = null, _sprAura = null, _sprHomingGlow = null, _sprHomingTail = null, _sprGemGlow = null;
const _sprShock = [];
const _sprGlowByColor = {};
const _linGrads = {};
/* [v72] 부드러운 2D 카툰용 캐시 스프라이트 — 발밑 그림자·피격 글로우·둥근 링·경험치 보석 (전부 1회 생성, shadowBlur 미사용) */
let _sprShadow = null, _sprHitGlow = null, _sprGem = null, _sprGemBig = null;
const _sprRingByColor = {};
function sprTrail() { return _sprTrail || (_sprTrail = makeGlowSprite(48, [[0, 'rgba(255,240,170,.9)'], [.5, 'rgba(255,150,40,.55)'], [1, 'rgba(220,60,10,0)']])); }
function sprAura() { return _sprAura || (_sprAura = makeGlowSprite(64, [[0, 'rgba(53,224,127,.45)'], [.55, 'rgba(53,224,127,.18)'], [1, 'rgba(53,224,127,0)']])); }   // [v102] 촉 청록 오라
/* [v102] 관우 구형 에너지볼 캐시 스프라이트 — 흰 코어 + 청록 몸통 + 바깥 테두리 */
const _sprOrbByHero = {};
function sprOrb(hero) {
  const key = ORB_STYLE[hero] ? hero : 'guanyu';
  if (_sprOrbByHero[key]) return _sprOrbByHero[key];
  const st = ORB_STYLE[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = st.edge; g.beginPath(); g.arc(32, 32, 29, 0, Math.PI * 2); g.fill();
  const rad = g.createRadialGradient(27, 27, 1, 32, 32, 25);
  rad.addColorStop(0, st.core); rad.addColorStop(0.3, st.core); rad.addColorStop(0.55, st.body); rad.addColorStop(1, st.mid);
  g.fillStyle = rad; g.beginPath(); g.arc(32, 32, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = st.core; g.beginPath(); g.arc(32, 32, 6.5, 0, Math.PI * 2); g.fill();
  _sprOrbByHero[key] = c; return c;
}
function sprHomingGlow() { return _sprHomingGlow || (_sprHomingGlow = makeGlowSprite(48, [[0, 'rgba(255,246,176,.5)'], [.38, 'rgba(110,255,150,.28)'], [1, 'rgba(60,200,90,0)']])); }
function sprHomingTail() { return _sprHomingTail || (_sprHomingTail = makeGlowSprite(24, [[0, 'rgba(255,240,150,.45)'], [1, 'rgba(60,200,90,0)']])); }
function sprGemGlow() { return _sprGemGlow || (_sprGemGlow = makeGlowSprite(48, [[0, 'rgba(70,255,130,.62)'], [.55, 'rgba(70,255,130,.3)'], [1, 'rgba(70,255,130,0)']])); }
function sprShock(stack) {
  const idx = stack >= 3 ? 3 : stack >= 2 ? 2 : 1;
  return _sprShock[idx] || (_sprShock[idx] = makeGlowSprite(48, [[0, 'rgba(79,212,122,0)'], [.75, 'rgba(120,255,170,' + (0.10 + 0.10 * idx).toFixed(2) + ')'], [1, 'rgba(255,217,61,0)']]));
}
function sprGlow(color) {
  let s = _sprGlowByColor[color];
  if (!s) s = _sprGlowByColor[color] = makeGlowSprite(48, [[0, hexRgba(color, .5)], [.45, hexRgba(color, .2)], [1, hexRgba(color, 0)]]);
  return s;
}
/* [v94a] 전투 드롭 보급 상자 — 2D 카툰 보물상자 WebP 아이콘(256px 투명) 1회 로드 */
let _chestBoxImg = null;
function chestBoxSprite() {
  if (!_chestBoxImg) { _chestBoxImg = new Image(); _chestBoxImg.src = 'assets/ui/icon_chest_free.webp?v=95'; }
  return _chestBoxImg;
}
/* [v72] 부드러운 발밑 타원 그림자(radial gradient) — 1회 캐시 후 타원 스케일 drawImage */
function sprShadow() {
  if (_sprShadow) return _sprShadow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  rad.addColorStop(0, 'rgba(16,10,4,.70)');
  rad.addColorStop(.46, 'rgba(16,10,4,.44)');
  rad.addColorStop(.76, 'rgba(16,10,4,.17)');
  rad.addColorStop(1, 'rgba(16,10,4,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 128, 128);
  _sprShadow = c; return c;
}
function drawSoftShadow(x, y, rx, ry, alpha) {
  /* [v103] 광원 좌상단 통일 — 그림자를 우하단(+5,+6)으로 살짝 오프셋 */
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(sprShadow(), x - rx + 5, y - ry + 6, rx * 2, ry * 2);
  ctx.restore();
}
/* [v72] 부드러운 흰 피격 글로우(중심 밝음 → 가장자리 0) */
function sprHitGlow() {
  if (_sprHitGlow) return _sprHitGlow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255,255,255,.95)');
  rad.addColorStop(.42, 'rgba(255,250,232,.55)');
  rad.addColorStop(.78, 'rgba(255,244,214,.16)');
  rad.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
  _sprHitGlow = c; return c;
}
/* [v91] 흰색 히트 플래시용 실루엣 캐시 — 적 스프라이트 알파 모양 그대로 흰색으로 채운 1회 생성 캔버스 */
const _sprWhiteByKey = {};
function sprWhite(key, img) {
  let c = _sprWhiteByKey[key];
  if (c) return c;
  const w = img.naturalWidth || 256, h = img.naturalHeight || 256;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  _sprWhiteByKey[key] = c; return c;
}
/* [v104] 색 실루엣 캐시 — 적 스프라이트 알파 모양 그대로 한 가지 색으로 채운 1회 생성 캔버스.
   밝은 황톳길에서도 적이 묻히지 않는 짙은 외곽 대비(테두리)와 돌진병 잔상에 쓴다. */
const _sprSilByKey = {};
function sprSil(key, img, color) {
  const ck = key + '|' + color;
  let c = _sprSilByKey[ck];
  if (c) return c;
  const w = img.naturalWidth || 256, h = img.naturalHeight || 256;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  _sprSilByKey[ck] = c; return c;
}
/* [v72] 색상별 둥근 링 스프라이트 — 거친 stroke 대신 부드러운 띠(radial gradient) 1회 캐시 */
function sprRing(color) {
  let s = _sprRingByColor[color];
  if (!s) {
    s = _sprRingByColor[color] = makeGlowSprite(96, [
      [0, hexRgba(color, 0)], [.55, hexRgba(color, 0)], [.68, hexRgba(color, .5)],
      [.8, hexRgba(color, .95)], [.9, hexRgba(color, .34)], [1, hexRgba(color, 0)]
    ]);
  }
  return s;
}
/* [v72] 경험치 보석 — 둥글고 반짝이는 부드러운 2D 벡터 카툰 보석(그라디언트 + 하이라이트 + 스파클) */
function buildGemSprite(big) {
  const S0 = 96, c = document.createElement('canvas'); c.width = c.height = S0;
  const g = c.getContext('2d');
  g.scale(S0 / 64, S0 / 64);
  const gem = (pts) => {
    g.beginPath();
    g.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
    for (let i = 1; i <= pts.length; i++) {
      const a = pts[i % pts.length], b = pts[(i + 1) % pts.length];
      g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    g.closePath();
  };
  const shape = [[32, 7], [53, 24], [32, 57], [11, 24]];
  /* [v103] 밝은 황토 바탕에서도 선명한 고채도 초록 + 흰 테두리 */
  const lg = g.createLinearGradient(12, 8, 52, 56);
  lg.addColorStop(0, big ? '#f2fff6' : '#eafff2');
  lg.addColorStop(.42, big ? '#3cf07e' : '#2fe56c');
  lg.addColorStop(1, big ? '#0bb04c' : '#0c9e46');
  gem(shape); g.fillStyle = lg; g.fill();
  g.save(); g.clip();
  g.beginPath(); g.moveTo(32, 7); g.lineTo(11, 24); g.lineTo(32, 34); g.closePath();
  g.fillStyle = 'rgba(255,255,255,.36)'; g.fill();
  g.beginPath(); g.moveTo(32, 7); g.lineTo(53, 24); g.lineTo(32, 34); g.closePath();
  g.fillStyle = 'rgba(4,80,36,.16)'; g.fill();
  g.restore();
  gem(shape); g.lineJoin = 'round'; g.lineWidth = 7.0; g.strokeStyle = '#ffffff'; g.stroke();
  gem(shape); g.lineWidth = 2.2; g.strokeStyle = '#0a7a36'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath(); g.ellipse(24, 19, 4.6, 2.9, -0.7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(18, 28, 1.7, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(46, 14); g.fillStyle = 'rgba(255,255,255,.95)';
  g.beginPath();
  g.moveTo(0, -7); g.quadraticCurveTo(1.4, -1.4, 7, 0); g.quadraticCurveTo(1.4, 1.4, 0, 7);
  g.quadraticCurveTo(-1.4, 1.4, -7, 0); g.quadraticCurveTo(-1.4, -1.4, 0, -7); g.closePath(); g.fill();
  g.restore();
  return c;
}
function sprGem(big) {
  if (big) return _sprGemBig || (_sprGemBig = buildGemSprite(true));
  return _sprGem || (_sprGem = buildGemSprite(false));
}
/* 선형 그라디언트는 좌표가 사용 시점의 변환(CTM)을 따르므로 한 번 만들어 재사용한다 */
function linGrad(key, x0, y0, x1, y1, stops) {
  let g = _linGrads[key];
  if (!g) {
    g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    _linGrads[key] = g;
  }
  return g;
}
/* =========================================================
   [v86] 3겹 깊이 레이어 — 좌우 전경 테두리 프레임(오프스크린 캔버스 캐싱)
   · 스크롤 비율(기준 110px/s): 원경 0.30× · 중경 0.60× · 전경 테두리 1.18×(1.1~1.25×)
   · 화면 좌우 가장자리 각 약 7~9% 폭. 굵은 검정 외곽선 + 고대비 3톤 음영(2D 네오 브루탈 카툰 톤)
     - 황건적편: 짙은 숲 · 목책 · 바위 절벽
     - 동탁전편: 성벽 · 화염 성루
   · 세로 타일(FG_TILE_H)을 오프스크린 캔버스에 1회 캐싱 → 매 프레임 drawImage 2장(좌·우)만 사용
   ========================================================= */
const PLX_BASE = 110;
const PLX_SPEED = { far: Math.round(PLX_BASE * 0.30), mid: Math.round(PLX_BASE * 0.60), fg: Math.round(PLX_BASE * 1.18) };
const FG_TILE_H = 1120;
const _fgCache = { key: '', L: null, R: null, TW: 0, flames: null };
function _fgRng(seed) {
  let s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* 둥근 덩어리 다발 — 검정 외곽선 합집합(굵게 stroke 후 fill 덮기) + 좌상단 하이라이트 */
function _fgBlobCluster(g, cx, cy, R, rng, cMain, cHi, cLo, OUT, lw) {
  const n = 5;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.6;
    const d = R * (0.26 + rng() * 0.18);
    pts.push([cx + Math.cos(a) * d * 1.05, cy + Math.sin(a) * d * 1.15, R * (0.56 + rng() * 0.16)]);
  }
  g.save();
  g.lineJoin = 'round';
  for (const p of pts) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.3); g.fillStyle = OUT; g.strokeStyle = OUT; g.lineWidth = lw * 2; g.stroke(); }
  for (const p of pts) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, 6.3); g.fillStyle = cLo; g.fill(); }
  for (const p of pts) { g.beginPath(); g.arc(p[0] - p[2] * 0.14, p[1] - p[2] * 0.18, p[2] * 0.8, 0, 6.3); g.fillStyle = cMain; g.fill(); }
  // 좌상단 하이라이트 잎
  g.beginPath(); g.ellipse(cx + R * 0.16, cy - R * 0.34, R * 0.36, R * 0.22, -0.6, 0, 6.3); g.fillStyle = cHi; g.fill();
  g.restore();
}
/* 바위 절벽 덩어리 — 각진 다각형 + 밝은 면/어두운 면 */
function _fgRock(g, cx, cy, R, rng, OUT) {
  const base = [[-1.0, 0.35], [-0.82, -0.42], [-0.30, -0.86], [0.34, -0.80], [0.86, -0.22], [0.92, 0.44], [0.30, 0.86], [-0.46, 0.80]];
  const pts = base.map((p) => [cx + p[0] * R * (0.9 + rng() * 0.16), cy + p[1] * R * (0.9 + rng() * 0.16)]);
  g.save(); g.lineJoin = 'round';
  const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  path(); g.fillStyle = '#5E5848'; g.fill();
  // 위쪽 밝은 면
  g.save(); path(); g.clip();
  g.beginPath(); g.moveTo(cx - R, cy - R); g.lineTo(cx + R, cy - R); g.lineTo(cx + R * 0.55, cy - R * 0.15); g.lineTo(cx - R * 0.4, cy - R * 0.32); g.closePath();
  g.fillStyle = '#B4AD93'; g.fill();
  g.beginPath(); g.moveTo(cx - R, cy + R); g.lineTo(cx + R, cy + R); g.lineTo(cx + R * 0.5, cy + R * 0.42); g.lineTo(cx - R * 0.3, cy + R * 0.5); g.closePath();
  g.fillStyle = 'rgba(12,10,6,.42)'; g.fill();
  g.restore();
  // 균열선
  g.beginPath(); g.moveTo(cx - R * 0.22, cy - R * 0.5); g.lineTo(cx - R * 0.05, cy + R * 0.08); g.lineTo(cx - R * 0.22, cy + R * 0.46);
  g.strokeStyle = 'rgba(14,10,6,.55)'; g.lineWidth = Math.max(1.4, R * 0.1); g.stroke();
  path(); g.strokeStyle = OUT; g.lineWidth = Math.max(3.4, R * 0.19); g.stroke();
  g.restore();
}
/* 목책 말뚝(가로로 레인 안쪽을 향해 뻗은 통나무) — sections of 4 stakes */
function _fgPalisade(g, edgeFn, y0, rng, W, OUT) {
  const maxX = W * 0.094;
  let lastX = 0;
  for (let i = 0; i < 4; i++) {
    const y = y0 + i * 13.5 + (rng() - 0.5) * 1.6;
    const ex = edgeFn(y);
    const len = Math.min(maxX - ex - 1.5, 15 + rng() * 8);
    const x0 = ex - 9, x1 = ex + len, h = 5.5;
    const pts = [[x0, y - h], [x1 - 5.5, y - h], [x1, y - h * 0.2], [x1, y + h * 0.2], [x1 - 5.5, y + h], [x0, y + h]];
    g.save(); g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = i % 2 ? '#A56B33' : '#B67B3E'; g.fill();
    g.beginPath(); g.moveTo(x0, y - h + 2); g.lineTo(x1 - 7, y - h + 2); g.strokeStyle = '#E5AE64'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(x0 + 2, y + 1); g.lineTo(x1 - 8, y + 1); g.strokeStyle = 'rgba(30,14,4,.5)'; g.lineWidth = 1.4; g.stroke();
    g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.strokeStyle = OUT; g.lineWidth = 3.2; g.stroke();
    g.restore();
    lastX = Math.max(lastX, x1);
  }
  // 묶음 밧줄
  const ey = edgeFn(y0 + 20);
  g.save();
  g.fillStyle = '#d9b25e'; g.strokeStyle = OUT; g.lineWidth = 2.2;
  _fgRound(g, ey + 1, y0 + 3, 4.4, 50, 2);
  g.fill(); g.stroke();
  g.restore();
}
function _fgRound(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
/* 깃발 — 테두리 안쪽으로 살짝 걸친 가로 깃대에 매달린 기(황건=노랑 · 동탁=암적) */
function _fgFlag(g, edgeFn, y0, W, OUT, colMain, colHi, colLo, emblem) {
  const ex = edgeFn(y0);
  const x1 = Math.min(W * 0.094, ex + 13);
  const fx = Math.max(0, ex - 2.5), fw2 = Math.max(8, x1 - fx), fy = y0 + 1, fh = 27;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  // 가로 깃대
  g.beginPath(); g.moveTo(ex - 10, y0); g.lineTo(x1 + 1.5, y0); g.strokeStyle = OUT; g.lineWidth = 5.2; g.stroke();
  g.beginPath(); g.moveTo(ex - 10, y0); g.lineTo(x1 + 1.5, y0); g.strokeStyle = '#8a5a2c'; g.lineWidth = 2.2; g.stroke();
  // 천(꼬리 끝 홈)
  const pts = [[fx, fy], [fx + fw2, fy + 2], [fx + fw2 * 0.72, fy + fh * 0.55], [fx + fw2, fy + fh], [fx, fy + fh - 1]];
  g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
  g.fillStyle = colMain; g.fill();
  g.save(); g.clip();
  g.fillStyle = colHi; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + fw2, fy + 2); g.lineTo(fx + fw2, fy + 8); g.lineTo(fx, fy + 7); g.closePath(); g.fill();
  g.fillStyle = colLo; g.beginPath(); g.moveTo(fx, fy + fh - 8); g.lineTo(fx + fw2, fy + fh - 6); g.lineTo(fx + fw2, fy + fh + 2); g.lineTo(fx, fy + fh + 2); g.closePath(); g.fill();
  g.restore();
  g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
  g.strokeStyle = OUT; g.lineWidth = 3; g.stroke();
  if (emblem) { g.beginPath(); g.arc(fx + fw2 * 0.42, fy + fh * 0.5, 3.6, 0, 6.3); g.fillStyle = emblem; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke(); }
  g.restore();
}
/* 풀숲 잔털 */
function _fgGrass(g, edgeFn, y0, rng, OUT) {
  const ex = edgeFn(y0);
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = -0.9 + i * 0.55 + (rng() - 0.5) * 0.3;
    const len = 9 + rng() * 7, bx = ex + 1 + i * 1.4, by = y0 + i * 2.2;
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a) * len * 0.6 + 2, by + Math.sin(a) * len * 0.5, bx + Math.cos(a) * len + 1.5, by + Math.sin(a) * len * 0.9); g.strokeStyle = OUT; g.lineWidth = 4.2; g.stroke();
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a) * len * 0.6 + 2, by + Math.sin(a) * len * 0.5, bx + Math.cos(a) * len + 1.5, by + Math.sin(a) * len * 0.9); g.strokeStyle = '#6FB85A'; g.lineWidth = 2.2; g.stroke();
  }
  g.restore();
}

/* ---------- 황건적편: 짙은 숲·목책·바위 절벽 테두리 ---------- */
function _fgBuildYT(side, W, DPR) {
  const TH = FG_TILE_H, fw = W * 0.080;
  const TW = Math.ceil(W * 0.0965 + 30);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(TW * DPR); cv.height = Math.ceil(TH * DPR);
  const g = cv.getContext('2d');
  g.scale(DPR, DPR); g.lineJoin = 'round'; g.lineCap = 'round';
  const rng = _fgRng(side === 'L' ? 8611 : 8623);
  const p1 = side === 'L' ? 0.5 : 2.3, p2 = side === 'L' ? 1.1 : 4.0;
  const edge = (y) => { const a = (y / TH) * Math.PI * 2; return fw * (0.925 + 0.080 * Math.sin(a * 3 + p1) + 0.040 * Math.sin(a * 7 + p2)); };
  const OUT = '#120b05';

  // 1) 레인 드롭섀도 — 테두리 안쪽 가장자리에서 레인으로 깊이감
  const sh = g.createLinearGradient(fw * 0.82, 0, TW - 2, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(.40, 'rgba(0,0,0,.24)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(fw * 0.7, 0, TW - fw * 0.7, TH);

  // 2) 기본 바탕(짙은 숲·절벽 띠)
  const edgePath = () => { g.beginPath(); for (let y = 0; y <= TH; y += 8) { const x = edge(y); if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); } };
  const basePath = () => { g.beginPath(); g.moveTo(-6, 0); for (let y = 0; y <= TH; y += 8) g.lineTo(edge(y), y); g.lineTo(-6, TH); g.closePath(); };
  basePath();
  const bg1 = g.createLinearGradient(0, 0, fw * 1.06, 0);
  bg1.addColorStop(0, '#2B6B3E'); bg1.addColorStop(.52, '#3F8B4E'); bg1.addColorStop(1, '#64B45C');
  g.fillStyle = bg1; g.fill();
  g.save(); basePath(); g.clip();
  for (let i = 0; i < 130; i++) {
    const y = rng() * TH, x = rng() * fw * 1.06, r = 3 + rng() * 6;
    g.fillStyle = rng() < .55 ? 'rgba(0,0,0,.20)' : 'rgba(160,220,120,.10)';
    g.beginPath(); g.ellipse(x, y, r * 1.5, r * .85, 0, 0, 6.3); g.fill();
  }
  g.restore();
  // 가장자리 림라이트 + 굵은 검정 외곽선(이음새 가로선 없음)
  edgePath(); g.strokeStyle = 'rgba(154,216,116,.40)'; g.lineWidth = 2.4; g.stroke();
  edgePath(); g.strokeStyle = OUT; g.lineWidth = 4.2; g.stroke();

  // 3) 구조물 — 붙박이 위치(타일 안에서만 완결되어 이음새에 잘리지 않는다)
  const place = (f) => Math.round(TH * f);
  // 바위 절벽 3
  [[0.075, 13.5], [0.395, 14.5], [0.74, 12.5]].forEach(([f, R]) => { const y = place(f); const ex = edge(y); _fgRock(g, ex - R * 0.72, y, R, rng, OUT); });
  // 숲 덤불 5
  [[0.165, 12.5], [0.30, 11], [0.475, 12.8], [0.60, 11.5], [0.845, 12.5], [0.925, 10.5]].forEach(([f, R]) => { const y = place(f); const ex = edge(y); _fgBlobCluster(g, ex - R * 0.66, y, R, rng, '#3F8B4E', '#8CC864', '#23522E', OUT, 3.2); });
  // 풀숲
  [0.21, 0.34, 0.525, 0.665, 0.79, 0.885].forEach((f) => _fgGrass(g, edge, place(f), rng, OUT));
  // 목책 2단
  _fgPalisade(g, edge, place(0.225), rng, W, OUT);
  _fgPalisade(g, edge, place(0.545), rng, W, OUT);
  // 노란 깃발(황건 표식)
  _fgFlag(g, edge, place(0.435), W, OUT, '#e9c12e', '#ffe67a', '#a9831a', '#b3261e');
  return { cv: cv, TW: TW, flames: [] };
}

/* ---------- 동탁전편: 성벽·화염 성루 테두리 ---------- */
function _fgBuildDZ(side, W, DPR) {
  const TH = FG_TILE_H, fw = W * 0.080;
  const TW = Math.ceil(W * 0.0965 + 30);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(TW * DPR); cv.height = Math.ceil(TH * DPR);
  const g = cv.getContext('2d');
  g.scale(DPR, DPR); g.lineJoin = 'round'; g.lineCap = 'round';
  const rng = _fgRng(side === 'L' ? 8711 : 8723);
  const ph = side === 'L' ? 0 : 0.5;
  const cycles = 10, CYC = TH / cycles;
  const edge = (y) => { const a = (y / TH) * Math.PI * 2 * cycles + ph * Math.PI * 2 / cycles; return fw * (0.945 + 0.090 * Math.tanh(2.3 * Math.sin(a))); };
  const OUT = '#0b0811';
  const flames = [];

  // 1) 드롭섀도
  const sh = g.createLinearGradient(fw * 0.84, 0, TW - 2, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.58)'); sh.addColorStop(.40, 'rgba(0,0,0,.26)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(fw * 0.7, 0, TW - fw * 0.7, TH);

  // 2) 성벽 바탕
  const edgePath = () => { g.beginPath(); for (let y = 0; y <= TH; y += 4) { const x = edge(y); if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); } };
  const basePath = () => { g.beginPath(); g.moveTo(-6, 0); for (let y = 0; y <= TH; y += 4) g.lineTo(edge(y), y); g.lineTo(-6, TH); g.closePath(); };
  basePath();
  const bg1 = g.createLinearGradient(0, 0, fw * 1.05, 0);
  /* [v103] 노을 진 석판 성곽 — 밝기 1.45배 상향 */
  bg1.addColorStop(0, '#5A3A42'); bg1.addColorStop(.55, '#8A5A54'); bg1.addColorStop(1, '#B87C66');
  g.fillStyle = bg1; g.fill();
  // 석판 줄눈(가로 20px · 세로 엇갈림)
  g.save(); basePath(); g.clip();
  for (let row = 0, y = 0; y < TH; y += 20, row++) {
    const off = row % 2 ? 12 : 0;
    for (let x = -24 + off; x < TW; x += 24) {
      const shade = rng();
      g.fillStyle = shade < .33 ? 'rgba(255,214,170,.14)' : shade < .66 ? 'rgba(60,24,16,.12)' : 'rgba(0,0,0,0)';
      g.fillRect(x, y, 24, 20);
      g.fillStyle = 'rgba(255,228,192,.22)'; g.fillRect(x + 1, y + 1, 22, 2);
      g.fillStyle = 'rgba(52,22,14,.7)'; g.fillRect(x, y, 1.8, 20);
    }
    g.fillStyle = 'rgba(52,22,14,.75)'; g.fillRect(0, y, TW, 2);
  }
  g.restore();
  // 림라이트 + 굵은 외곽선
  edgePath(); g.strokeStyle = 'rgba(255,220,180,.40)'; g.lineWidth = 2.2; g.stroke();
  edgePath(); g.strokeStyle = OUT; g.lineWidth = 4.2; g.stroke();

  // 3) 구조물 — 성루(지붕)·화로·돌기둥
  const place = (f) => Math.round(TH * f);
  const drawTower = (fy) => {
    const y = place(fy), ex = edge(y);
    const mx = Math.min(W * 0.0945, ex + 12);
    g.save();
    // 성루 몸통(벽면 돌출부)
    g.beginPath(); g.rect(ex - 16, y - 4, mx - ex + 16, 62); g.fillStyle = '#6E4440'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 3.4; g.stroke();
    // 처마 지붕(안쪽으로 뻗은 기와)
    const rf = [[-8, y - 20], [mx + 2, y - 12], [mx - 0.5, y - 1], [ex - 2, y + 5]];
    g.beginPath(); rf.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = '#5A303A'; g.fill();
    g.save(); g.clip();
    g.beginPath(); g.moveTo(-8, y - 20); g.lineTo(mx + 2, y - 12); g.lineTo(mx + 2, y - 6); g.lineTo(-8, y - 14); g.closePath(); g.fillStyle = '#A06458'; g.fill();
    g.restore();
    g.beginPath(); rf.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.strokeStyle = OUT; g.lineWidth = 3.4; g.stroke();
    // 불 켜진 창
    const wx = ex - 12 + 8, wy = y + 14;
    g.beginPath(); g.rect(ex - 4, y + 14, 9, 15); g.fillStyle = '#ff9a3a'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
    g.beginPath(); g.rect(ex - 1.5, y + 18, 4, 7); g.fillStyle = '#ffe27a'; g.fill();
    g.restore();
    flames.push({ side: side, x: ex + 0.5, y: y + 22, r: 20, seed: rng() * 6.3 });
  };
  const drawBrazier = (fy) => {
    const y = place(fy), ex = edge(y);
    g.save();
    // 화로 철망
    g.beginPath(); g.moveTo(ex - 4, y - 4); g.lineTo(ex + 11, y - 2); g.lineTo(ex + 8, y + 8); g.lineTo(ex - 2, y + 7); g.closePath();
    g.fillStyle = '#7A4C46'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.8; g.stroke();
    // 불꽃(정적 코어 — 깜빡임은 런타임 글로우)
    g.beginPath(); g.moveTo(ex + 3, y + 2); g.quadraticCurveTo(ex + 0.5, y - 7, ex + 4, y - 12); g.quadraticCurveTo(ex + 6, y - 6, ex + 9, y - 9); g.quadraticCurveTo(ex + 11, y - 1, ex + 7, y + 2); g.closePath();
    g.fillStyle = '#ff7a22'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(ex + 4.5, y); g.quadraticCurveTo(ex + 3.5, y - 4, ex + 5.2, y - 7); g.quadraticCurveTo(ex + 7.5, y - 3, ex + 6.4, y); g.closePath();
    g.fillStyle = '#ffe27a'; g.fill();
    g.restore();
    flames.push({ side: side, x: ex + 5, y: y - 2, r: 24, seed: rng() * 6.3 });
  };
  const drawPillar = (fy) => {
    const y = place(fy), ex = edge(y);
    g.save();
    _fgRock(g, ex - 4, y, 12, rng, OUT);
    g.restore();
  };
  drawTower(0.20); drawTower(0.70);
  drawBrazier(0.085); drawBrazier(0.455); drawBrazier(0.875);
  drawPillar(0.335); drawPillar(0.565);
  // 동탁군 붉은 깃발
  _fgFlag(g, edge, place(0.60), W, OUT, '#a3262a', '#d6524a', '#5e1216', '#ffd34d');
  return { cv: cv, TW: TW, flames: flames };
}

function _fgEnsure(themeKey) {
  const key = themeKey + '|' + W + '|' + H + '|' + DPR;
  if (_fgCache.key === key && _fgCache.L) return _fgCache;
  const build = themeKey === 'dongzhuo' ? _fgBuildDZ : _fgBuildYT;
  const a = build('L', W, DPR), b = build('R', W, DPR);
  _fgCache.key = key; _fgCache.L = a.cv; _fgCache.R = b.cv; _fgCache.TW = a.TW;
  _fgCache.flames = (a.flames || []).concat(b.flames || []);
  return _fgCache;
}
/* 좌우 전경 테두리 프레임 그리기 — 1.18× 고속 스크롤(아래로 흐름). 캐릭터·탄막·적보다 아래 레이어 */
function drawSideFrame(themeKey) {
  if (!W || !H) return;
  const z = _fgEnsure(themeKey);
  if (!z || !z.L) return;
  const t = S ? S.t : 0;
  const frac = ((t * PLX_SPEED.fg) % FG_TILE_H + FG_TILE_H) % FG_TILE_H;
  for (let k = 0; k < 2; k++) {
    const y = frac - k * FG_TILE_H;
    if (y > H || y + FG_TILE_H < 0) continue;
    ctx.drawImage(z.L, 0, y, z.TW, FG_TILE_H);
    /* [v87] 우측 테두리는 타일을 좌우 반전해 화면 오른쪽 가장자리에 붙인다.
       (v86은 반전 없이 W-TW에 그려 성벽·숲이 화면 안쪽 ~322px에 떠 있고 오른쪽 끝 30px이 비어 있었다) */
    ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(z.R, 0, y, z.TW, FG_TILE_H);
    ctx.restore();
  }
  // 동탁전 화로·성루 불빛 깜빡임(캐시 글로우 1겹 — 가벼움)
  if (z.flames && z.flames.length) {
    const gl = sprGlow('#ff8a2e');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < z.flames.length; i++) {
      const f = z.flames[i];
      for (let k = 0; k < 2; k++) {
        const yy = frac + f.y - k * FG_TILE_H;
        if (yy < -34 || yy > H + 34) continue;
        const fl = 0.52 + 0.30 * Math.sin(t * 12 + f.seed) + 0.14 * Math.sin(t * 23 + f.seed * 2.1);
        const r = f.r * (0.9 + 0.16 * Math.sin(t * 15 + f.seed));
        ctx.globalAlpha = Math.max(0, Math.min(1, fl)) * 0.8;
        const sx = f.side === 'L' ? f.x : W - f.x;   // [v87] 우측 반전 타일에 맞춰 불빛도 반사
        ctx.drawImage(gl, sx - r, yy - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }
}

/* [v103] 밝은 필드용 가장자리 비네트 — 중앙 0, 가장자리 -0.10 이내 (배경을 어둡게 죽이지 않는다) */
let _vignetteKey = '', _vignetteGrad = null;
function drawFieldVignette() {
  const key = W + 'x' + H;
  if (_vignetteKey !== key || !_vignetteGrad) {
    _vignetteKey = key;
    const g = ctx.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.36, W / 2, H * 0.52, Math.max(W, H) * 0.80);
    g.addColorStop(0, 'rgba(42,28,10,0)'); g.addColorStop(0.72, 'rgba(42,28,10,0.02)'); g.addColorStop(1, 'rgba(42,28,10,0.10)');
    _vignetteGrad = g;
  }
  ctx.save(); ctx.fillStyle = _vignetteGrad; ctx.fillRect(0, 0, W, H); ctx.restore();
}
let _shaftCv = null;
function shaftSprite() {
  if (_shaftCv) return _shaftCv;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 128, 0);
  lg.addColorStop(0, 'rgba(255,252,232,0)'); lg.addColorStop(0.5, 'rgba(255,252,232,1)'); lg.addColorStop(1, 'rgba(255,252,232,0)');
  g.fillStyle = lg; g.fillRect(0, 0, 128, 64);
  _shaftCv = c; return c;
}
/* [v103] 대각선 빛줄기 3가닥 — 30° 기울기, 흰색 alpha 0.10~0.16, 천천히 흐름(아처로 레퍼런스) */
function drawLightShafts() {
  if (!S) return;
  const sh = shaftSprite();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const w = 74 + i * 28;
    const x = ((S.t * (12 + i * 5) + i * 150) % (W + 320)) - 160;
    const y = -H * 0.15 + i * H * 0.26;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 6);
    ctx.globalAlpha = 0.08 + 0.03 * Math.sin(S.t * 0.7 + i * 1.7);
    ctx.drawImage(sh, -w / 2, 0, w, H * 1.5);
    ctx.restore();
  }
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (!S) return;
  // 탄이 많이 떠 있을 때(다중 발사·중첩 폭주)는 발광·잔상·궤적 연출을 자동으로 옅게 해
  // 적·배경이 묻히지 않고 화면이 하얗게 타지 않도록 한다.
  _visD = S.bullets.length > 16 ? Math.max(0.3, 16 / S.bullets.length) : 1;   // [v103] 임계 20→16 · 하한 0.4→0.3
  ctx.save();
  if (S.shake > 0) {
    ctx.translate((Math.random() - 0.5) * S.shake * 2, (Math.random() - 0.5) * S.shake * 2);
  }
  /* [v86] 3겹 깊이 레이어: 원경(0.30×) → 중경(0.60×, RGBA 반투명 합성) → 스피드 라인 → 좌우 전경 테두리(1.18×)
     전투 레인(가운데)은 채도·명도를 낮춘 저대비 배경으로 비워 주인공·적·탄막 시인성을 100% 확보한다.
     테두리 프레임도 적·탄·플레이어보다 아래에 깔아 캐릭터를 가리지 않는다. */
  const th = MAP_THEMES[MAP_THEME] || MAP_THEMES.yellowturban;
  const hasFar = drawParallaxLayer('far', IMG[th.far], PLX_SPEED.far);
  const hasMid = drawParallaxLayer('mid', IMG[th.mid], PLX_SPEED.mid);
  if (!hasMid && !hasFar) {
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    drawFieldDecor();
  }
  drawSideFrame(MAP_THEME);
  /* [v103] 필드 최상단 얇은 테두리 선 — 밝은 필드와 HUD 경계를 명확히 */
  ctx.fillStyle = 'rgba(107,74,36,0.55)'; ctx.fillRect(0, 0, W, 2);
  /* [v103] 밝은 단색조 체커 필드 — 남보라 오버레이 삭제, 가장자리 비네트(-0.10 이내)·대각선 빛줄기 3가닥·속도선으로 대체 */
  drawLightShafts();
  drawFieldVignette();
  drawSpeedLines();
  const p = S.player;

  // [v91] 화염 잔상 — 흐릿한 발광 대신 맑은 반투명 단색 원 + 얇은 링
  if (S.trails.length) {
    for (const tr of S.trails) {
      const a = Math.max(0, tr.t / 1.6);
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = 0.20 * a;
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.75 * a;
      ctx.strokeStyle = '#ffc46b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  // 경험치 보석 ([v72] 둥글고 반짝이는 부드러운 2D 벡터 카툰 보석 — 캐시 발광 + 캐시 보석 스프라이트)
  if (S.gems.length) {
    const gemGlow = sprGemGlow();
    for (const g of S.gems) {
      const big = g.v > 5;
      const gr = big ? 26 : 17;
      const gs = big ? 24 : 16;   // [v103] 경험치 보석 크기 축소(18→16) + 흰 테두리
      const bobG = Math.sin(S.t * 5 + g.x * 0.05) * 1.2;
      ctx.save(); ctx.translate(g.x, g.y + bobG);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(gemGlow, -gr, -gr, gr * 2, gr * 2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(sprGem(big), -gs / 2, -gs / 2, gs, gs);
      ctx.restore();
    }
  }
  // 보급 상자 — [v94a] 2D 카툰 보물상자(녹색·금테 WebP) + 금빛 발광·반짝임 (기존 갈색 네모+노란 네모 도형 대체)
  if (S.box) {
    const b = { x: S.box.x, y: S.box.y };
    ctx.save(); ctx.translate(b.x, b.y);
    const bob = Math.sin(S.t * 4) * 3;
    ctx.drawImage(sprGlow('#ffd250'), -50, -50 + bob, 100, 100);
    const chest = chestBoxSprite();
    if (chest && chest.complete && chest.naturalWidth) {
      const cs = 64;
      ctx.drawImage(chest, -cs / 2, -cs / 2 - 2 + bob, cs, cs);
      const tw = 0.5 + 0.5 * Math.sin(S.t * 6.5);
      const sx = 18, sy = -19 + bob;
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.45 * tw;
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2.2, sy - 2.2); ctx.lineTo(sx + 7, sy); ctx.lineTo(sx + 2.2, sy + 2.2);
      ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2.2, sy + 2.2); ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2.2, sy - 2.2);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#b5713a'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-20, -16 + bob, 40, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.roundRect(-6, -8 + bob, 12, 12, 3); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // [v91] 불길 장판(burnStart) — 얇고 선명한 원형 링 + 맑은 반투명 단색 채움(α 0.20)
  if (S.burnZones && S.burnZones.length) {
    for (const z of S.burnZones) {
      const fade = Math.min(1, z.t / 0.4);
      ctx.save();
      ctx.globalAlpha = 0.20 * fade;
      ctx.fillStyle = '#ff7a26';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9 * fade;
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.radius - 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  /* [v102] 독안개 장판 — 저채도 초록 2중 얇은 링 + 알파 0.12(최대 4개, 캐릭터를 덮지 않음) */
  if (S.poisonZones && S.poisonZones.length) {
    for (const z of S.poisonZones) {
      const fade = Math.min(1, z.t / 0.4);
      ctx.save();
      ctx.globalAlpha = 0.10 * fade;
      ctx.fillStyle = '#2FA35A';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.75 * fade;
      ctx.strokeStyle = '#B6FF7A'; ctx.lineWidth = 2; ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.45 * fade; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#B6FF7A';
      for (let i = 0; i < 3; i++) {
        const a = S.t * 0.7 + i * 2.1 + z.x * 0.01, rd = z.r * 0.5;
        ctx.globalAlpha = 0.16 * fade;
        ctx.beginPath(); ctx.arc(z.x + Math.cos(a) * rd, z.y + Math.sin(a) * rd, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  // 적 ([v70] 이동 속도 비례 walk1↔walk2 교차 + 좌우 갸우뚱·상하 바운스 + 발사 반동 + 돌격 가속 + 보스 전조 모션)
  for (const e of S.enemies) {
    const isBoss = !!e.boss;
    const size = isBoss ? 110 : (ENEMY_DRAW_SIZE[e.kind] || 62);   // [v104] 적 4종 크기 — 졸병 62 · 궁수 66 · 돌진병 72 · 방패병 92
    const artTable = MAP_THEME === 'dongzhuo' ? ENEMY_ART_DONGZHUO : ENEMY_ART;   // [v73] 동탁전편은 동탁군 몹 4종
    const art = isBoss ? (BOSS_ART[e.name] || BOSS_ART['정원지']) : (artTable[e.kind] || artTable.grunt);
    const phase = e.walkT || 0;
    const step = Math.sin(phase * Math.PI * 2);
    /* [v93] 새 상태머신 예고(궁수 aim · 돌진병 rail/wind · 방패 wind)도 전조 자세로 그린다 */
    const roleWarn = !isBoss && (e.state === 'aim' || e.state === 'rail' || e.state === 'wind');
    const winding = (e.wind > 0 && e.pattern) || roleWarn;                     // 발사 전 예고(전조) 중
    const wk = (e.wind > 0 && e.pattern) ? Math.max(0, Math.min(1, 1 - e.wind / (e.windMax || 1)))
      : roleWarn ? Math.max(0, Math.min(1, (e.stT || 0) / (e.stateDur || 0.6))) : 0;   // 0(예고 시작)→1(발사 직전)
    const kick = e.fireKick || 0;                                              // 발사 직후 반동 0→1→0
    const dash = (e.kind === 'spear' && e.state === 'dash') ? 1 : (e.dash || 0);   // 돌격 가속도 0→1
    const bossDash = (isBoss && S.bossAI && S.bossAI.dash) ? S.bossAI.dash : null;
    const bossStage = bossDash ? bossDash.stage : null;
    let key;
    if (isBoss) key = (winding && wk > 0.3) ? art.attack : ((Math.floor(phase) % 2 === 0) ? art.walk1 : art.walk2);
    else key = winding ? art.idle : ((Math.floor(phase) % 2 === 0) ? art.walk1 : art.walk2);
    const img = IMG[key] || IMG[art.idle];
    const bobAmp = isBoss ? 3.4 : 4.4;
    const bob = -Math.abs(step) * bobAmp * (winding ? 0.25 : 1) * (1 + dash * 0.45);   // 상하 바운스(예고 중엔 잦아듬)
    let tilt = step * (isBoss ? 0.05 : 0.095) * (winding ? 0.3 : 1);           // 걷기 좌우 갸우뚱
    if (isBoss) tilt += Math.max(-0.17, Math.min(0.17, (e.vx || 0) * 0.0011)); // 상단 이동 방향으로 몸을 기울임(뱅킹)
    tilt += dash * 0.10;                                                         // 돌진 시 앞쪽으로 쏠림
    // 예고: 웅크리며 떨림 / 발사 순간: 발사 방향 반대로 젖히며 몸 압축(반동)
    let ox = 0, oy = 0, sx = 1, sy = 1;
    /* [v104] 걷기 바운스 + 스쿼시·스트레치 호흡 — 바운스 정점에서 길쭉, 착지에서 납작, 대기 중엔 숨쉬는 미세한 팽창·수축 */
    const bounceK = Math.abs(step) * (winding ? 0.3 : 1) * (1 + dash * 0.35);
    const breath = Math.sin(S.t * 3.1 + (e.seed || 0));
    sx *= 1 - 0.045 * bounceK + 0.030 * (1 - bounceK) + 0.022 * breath;
    sy *= 1 + 0.055 * bounceK - 0.030 * (1 - bounceK) - 0.022 * breath;
    if (winding) {
      const tremble = Math.sin(S.t * 46 + (e.seed || 0)) * wk;
      const chi = 1 + 0.055 * wk * Math.sin(S.t * 24 + (e.seed || 0));   // [v104] 발사 직전 기 모으기 호흡
      sx = (1 - 0.05 * wk) * chi; sy = (1 + (isBoss ? 0.10 : 0.06) * wk) * chi;
      ox += tremble * (isBoss ? 3.2 : 1.6);
      oy -= wk * (isBoss ? 7 : 3.2);
      tilt += tremble * (isBoss ? 0.035 : 0.025);
    }
    /* [v93] 황건 돌진병: wind 0.12초 동안 −dir로 6px 당기고, dash 중에는 몸을 진행 방향으로 기울인다 */
    if (!isBoss && e.kind === 'spear' && e.state === 'wind') {
      const wk2 = Math.max(0, Math.min(1, (e.stT || 0) / SPEAR_WIND_SEC));
      ox -= (e.dirX || 0) * 6 * wk2; oy -= (e.dirY || 0) * 6 * wk2;
      sx = 1.04; sy = 0.94;
    }
    if (!isBoss && e.kind === 'spear' && e.state === 'dash') { tilt += (e.dirX || 0) * 0.12; }
    if (!isBoss && e.kind === 'spear' && e.state === 'pause') {
      tilt += Math.sin(S.t * 30 + (e.seed || 0)) * 0.08;   // 후딜 0.80초 휘청
    }
    /* [v93] 보스 돌진 상태머신 연출 — charge: −dir로 10px 당김·스쿼시 / dash: 속도선 / recover: 휘청 / return: 포물선 오프셋 */
    if (bossDash) {
      if (bossStage === 'charge') {
        const ck = 1 - Math.min(1, (bossDash.chargeT || 0) / Math.max(0.001, bossDash.chargeSec || 0.3));
        ox -= bossDash.dir.x * 10 * ck; oy -= bossDash.dir.y * 10 * ck;
        sx = 1 + 0.08 * ck; sy = 1 - 0.10 * ck;
      } else if (bossStage === 'dash') {
        tilt += bossDash.dir.x * 0.10;
        ctx.save();
        ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        for (const off of [-0.5, 0, 0.5]) {
          const px0 = e.x - bossDash.dir.x * 40 - bossDash.dir.y * 22 * off;
          const py0 = e.y - bossDash.dir.y * 40 + bossDash.dir.x * 22 * off;
          ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px0 - bossDash.dir.x * 26, py0 - bossDash.dir.y * 26); ctx.stroke();
        }
        ctx.restore();
      } else if (bossStage === 'recover') {
        tilt += Math.sin(S.t * 32 + (e.seed || 0)) * 0.09;
      } else if (bossStage === 'return') {
        const rp = 1 - Math.max(0, Math.min(1, (bossDash.returnT || 0) / Math.max(0.001, bossDash.returnSec || 0.45)));
        oy -= Math.sin(rp * Math.PI) * 24;
      }
    }
    if (kick > 0) {
      const k = Math.sin(Math.min(1, kick) * Math.PI);
      const back = isBoss ? 8 : 7;
      ox -= Math.cos(e.aimA || Math.PI / 2) * back * k;
      oy -= Math.sin(e.aimA || Math.PI / 2) * back * k;
      sx *= 1 + 0.14 * k; sy *= 1 - 0.16 * k;
      tilt += (isBoss ? -0.05 : -0.11) * k;
      /* [v104] 발사 순간 붉은 총구 잔광 — 반동과 함께 짧게 번지는 적응 색 */
      if (!isBoss) {
        const fg = size * 0.95;
        ctx.save();
        ctx.globalAlpha = 0.60 * k;
        ctx.drawImage(sprGlow('#FF4A32'), e.x + ox + Math.cos(e.aimA || Math.PI / 2) * e.r * 0.6 - fg / 2, e.y + bob + oy + Math.sin(e.aimA || Math.PI / 2) * e.r * 0.6 - fg / 2, fg, fg);
        ctx.restore();
      }
    }
    const hit = e.hitT || 0;
    const elastic = 1 + Math.sin(hit * Math.PI) * .2;
    // [v72] 부드러운 발밑 타원 그림자(radial gradient) — [v104] 적 확대에 맞춰 크기·진하기 보강
    drawSoftShadow(e.x, e.y + e.r * 1.05, e.r * 1.85, e.r * .70, isBoss ? 0.62 : 0.74);
    /* [v104] 역할별 바닥 대비 링 — 짙은 외곽 + 역할 색(졸병 풀빛 · 궁수 진청 · 돌진병 붉은 · 방패 철색)으로 밝은 황톳길 위에서도 적이 묻히지 않는다 */
    if (!isBoss) {
      const gcol = ENEMY_ROLE_GROUND[e.kind];
      const gy = e.y + e.r * 1.05;
      const rx = e.r * 1.78, ry = e.r * 0.64;
      ctx.save();
      ctx.globalAlpha = 0.16; ctx.fillStyle = gcol;
      ctx.beginPath(); ctx.ellipse(e.x, gy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#1b1108'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(e.x, gy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.92; ctx.strokeStyle = gcol; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(e.x, gy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // [v70] 돌격 속도선 — 졸병·창병이 가속 구간에 있을 때 몸 뒤쪽(위)으로 짧은 잔선
    if (!isBoss && dash > 0.45 && !winding) {
      ctx.save();
      ctx.globalAlpha = 0.30 * dash; ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      const sl = 10 + 12 * dash;
      if (e.kind === 'spear' && e.state === 'dash') {
        // 돌진 중: 진행 반대 방향으로 속도선 3줄
        for (const off of [-0.55, 0, 0.55]) {
          const bx = e.x - (e.dirX || 0) * e.r * 1.5 - (e.dirY || 0) * 14 * off;
          const by = e.y - (e.dirY || 0) * e.r * 1.5 + (e.dirX || 0) * 14 * off;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - (e.dirX || 0) * 26, by - (e.dirY || 0) * 26); ctx.stroke();
        }
      } else {
        for (const dx of [-0.66, 0.66]) {
          ctx.beginPath(); ctx.moveTo(e.x + e.r * dx, e.y - e.r * 1.55 - 4); ctx.lineTo(e.x + e.r * dx, e.y - e.r * 1.55 - 4 - sl); ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (img.complete && img.naturalWidth) {
      /* [v102] 역할별 색 후광 — [v104] 밝은 바탕에서 존재감 보강(0.30~0.40) */
      if (!isBoss) {
        const rg = sprGlow(ENEMY_ROLE_GLOW[e.kind] || '#8BE05A');
        const gr = size * 0.80;
        ctx.save(); ctx.globalAlpha = 0.30 + 0.08 * Math.sin(S.t * 6 + (e.seed || 0));
        ctx.drawImage(rg, e.x + ox - gr, e.y + bob + oy - gr, gr * 2, gr * 2); ctx.restore();
      }
      /* [v104] 발사 직전 붉은 기 모으기 펄스 — 궁수 aim · 방패 wind · 돌진병 rail/wind 동안 바깥→안으로 수축하며 차오른다 */
      if (winding && !isBoss) {
        const gs = size * (1.55 - 0.55 * wk);
        ctx.save();
        ctx.globalAlpha = Math.min(0.95, 0.26 + 0.55 * wk) * (0.82 + 0.18 * Math.sin(S.t * 22 + (e.seed || 0)));
        ctx.drawImage(sprGlow('#FF3B30'), e.x + ox - gs / 2, e.y + bob + oy - gs / 2, gs, gs);
        ctx.restore();
        ctx.save();
        for (let mi = 0; mi < 3; mi++) {
          const ma = S.t * 7.5 + mi * 2.094 + (e.seed || 0);
          const md = size * (0.30 + 0.42 * (1 - wk));
          ctx.globalAlpha = 0.55 + 0.4 * wk;
          ctx.fillStyle = '#FF5A3A'; ctx.strokeStyle = '#3a0a05'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(e.x + ox + Math.cos(ma) * md, e.y + bob + oy - size * 0.08 + Math.sin(ma) * md, 2.2 + 2.4 * wk, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      /* [v104] 돌진병 돌진 잔상 — 진행 반대 방향으로 붉은 실루엣 2장 */
      if (!isBoss && e.kind === 'spear' && e.state === 'dash') {
        const ghost = sprSil(key, img, '#FF4A32');
        for (let gi = 2; gi >= 1; gi--) {
          const gd = gi * 19;
          ctx.save();
          ctx.globalAlpha = gi === 2 ? 0.18 : 0.34;
          ctx.translate(e.x - (e.dirX || 0) * gd, e.y - (e.dirY || 0) * gd);
          ctx.rotate(tilt);
          ctx.drawImage(ghost, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
      }
      ctx.save();
      if (e.entering) ctx.globalAlpha = 0.82;   // [v103] 진입선 위 무적 상태 표시
      ctx.translate(e.x + ox, e.y + bob + oy);
      ctx.rotate(tilt);
      ctx.scale(elastic * sx, (1 / Math.sqrt(elastic)) * sy);
      /* [v104] 짙은 실루엣 외곽 대비(1.07배) — 밝은 황톳길에서도 적 윤곽이 선명하다 */
      if (!isBoss) ctx.drawImage(sprSil(key, img, '#1F1409'), -size * 0.535, -size * 0.535, size * 1.07, size * 1.07);
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      if ((e.hitFlash || 0) > 0.02) {
        // [v102/v103] 순백 히트 플래시 — 일반 0.06초 · 보스 0.05초 alpha 0.85
        const f = Math.min(1, e.hitFlash);
        ctx.save();
        ctx.globalAlpha = isBoss ? Math.min(0.85, f * 1.25) : Math.min(1, f * 1.25);
        ctx.drawImage(sprWhite(key, img), -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      ctx.restore();
    } else { ctx.fillStyle = '#FFD93D'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill(); }
    if (e.kind === 'shield') {
      ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x + 15, e.y + 4, 11, -1.2, 1.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (e.hp < e.maxhp && (isBoss || !e.entering)) {
      const w = isBoss ? 68 : 34, hh = isBoss ? 6 : 4;
      const y = e.y - (isBoss ? 62 : e.r + 12);
      ctx.fillStyle = 'rgba(10,8,4,.65)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, hh + 2);
      ctx.fillStyle = isBoss ? '#ff5f45' : '#e8402e';
      ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxhp), hh);
    }
    if (isBoss) {
      ctx.font = 'bold 15px Jua, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 4; ctx.strokeText(e.name, e.x, e.y - 70);
      ctx.fillStyle = '#ffe08a'; ctx.fillText(e.name, e.x, e.y - 70);
    }
  }
  // [v57] 적 발사 전 예고(일반=무기 끝 흰 섬광 · 보스 조준=얇은 빨간 예고선) → 처치 링보다 위, 탄보다 아래
  drawTelegraphs();
  // [v91] 처치 터짐 링 — 얇고 선명한 흰색 원형 링 1겹(글로우 제거)
  for (const rg of S.rings) {
    const k = Math.min(1, rg.t / rg.life);
    const rr = rg.r0 + (rg.r1 - rg.r0) * k;
    const fade = Math.max(0, 1 - k);
    ctx.save();
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = rg.teal ? '#4DFF9A' : '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rr, 0, Math.PI * 2); ctx.stroke();
    if (rg.teal) {
      ctx.globalAlpha = fade * 0.7; ctx.strokeStyle = '#F7FFF2'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rr * 0.72, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  // [v91 청룡언월도] 범위 충격 파동 — 연기 스프라이트 제거: 얇고 선명한 원형 링 + 맑은 반투명 단색 채움(α 0.20)
  for (const sh of S.shocks || []) {
    const k = Math.min(1, sh.t / sh.life), ease = 1 - (1 - k) * (1 - k);
    const rr = sh.r * (0.25 + 0.75 * ease);
    const fade = Math.max(0, 1 - k);
    ctx.save();
    ctx.globalAlpha = 0.20 * fade;
    ctx.fillStyle = '#4fd47a';
    ctx.beginPath(); ctx.arc(sh.x, sh.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sh.x, sh.y, rr - 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // 타격 파편
  for (const pt of S.particles) {
    const a = Math.max(0, Math.min(1, pt.t / pt.maxT));
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.5 + 0.5 * a), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 머즐 플래시 · 피격 스파크 · 폭발 · 잔상
  drawVfx();
  // [v52] 적 탄: 궁병 불화살(흰 코어·붉은 테두리)·발광 구슬(주황/흰 코어)·돌 + 꼬리 잔상
  for (const b of S.ebullets) drawEnemyBullet(b);
  // 아군 탄 잔상 궤적(호밍 참격 · D51 변형 궤적) → 탄 본체
  for (const b of S.bullets) if (b.kind === 'homing') drawHomingTrail(b);
  for (const b of S.bullets) drawBulletPath(b);
  for (const b of S.bullets) drawBullet(b);
  // 궤도 사슬
  // 플레이어
  const pulse = 1 + Math.sin(S.t * 3) * .05;
  // [v102] 장수 오라: 청록(촉) 후광 — 남보라 배경과 밝기·색 분리
  const arx = 40 * pulse, ary = 23 * pulse;
  ctx.drawImage(sprAura(), p.x - arx, p.y + 8 - ary, arx * 2, ary * 2);
  // [v102] 첫 10초 안전 구간 보호막 링
  if (S.introDone && S.t < SAFE_SEC) {
    const sa = 0.55 + 0.25 * Math.sin(S.t * 8);
    ctx.save();
    ctx.globalAlpha = sa * Math.min(1, (SAFE_SEC - S.t) / 1.2);
    ctx.strokeStyle = '#BFF7FF'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y + 2, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha *= 0.35; ctx.strokeStyle = '#4CC9D8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y + 2, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // [v72] 장수 발밑 부드러운 타원 그림자(radial gradient 캐시 스프라이트)
  drawSoftShadow(p.x, p.y + 22, 33, 13, 0.60);
  // [v102] 공격 스윙 아크 — 좌/우 번갈아 80~100px 호 잔상(0.12초, 알파 0.5→0, shadowBlur 금지)
  if (S.swing && S.swing.t < S.swing.life) {
    const sk = S.swing.t / S.swing.life, sfade = 1 - sk;
    const a0 = (S.swing.ang || -Math.PI / 2) + S.swing.side * 0.25;
    ctx.save();
    ctx.translate(p.x, p.y - 10);
    ctx.globalAlpha = 0.55 * sfade;
    ctx.strokeStyle = '#B8FFE0'; ctx.lineWidth = 7 * sfade + 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 44 + sk * 8, a0 - 0.55 * S.swing.side, a0 + 0.55 * S.swing.side, S.swing.side < 0); ctx.stroke();
    ctx.globalAlpha = 0.5 * sfade; ctx.strokeStyle = '#FFD34E'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 40 + sk * 8, a0 - 0.45 * S.swing.side, a0 + 0.45 * S.swing.side, S.swing.side < 0); ctx.stroke();
    ctx.restore();
  }
  // [v77] 장수별 인게임 12시 정후면 4포즈 세트 — 18명 전원 HERO_SPRITE_SET(상단 상수)에서 읽는다
  const hset = HERO_SPRITE_SET[GENERALS[heroIdx].img];
  let pimg = IMG[GENERALS[heroIdx].img], pkey = GENERALS[heroIdx].img;
  if (hset) {
    const wInt = 0.13 - 0.04 * Math.min(1, p.moveAmt);   // [v102] 속도에 따라 걷기 리듬 0.13→0.09초
    if (p.atkPose > 0) { pkey = hset.attack; pimg = IMG[pkey]; }
    else if (p.moveAmt > 0.12) { pkey = (Math.floor((p.walkT || 0) / wInt) % 2 === 0) ? hset.move1 : hset.move2; pimg = IMG[pkey]; }
    else { pkey = hset.idle; pimg = IMG[pkey]; }
  }
  const pSize = 74; // 기존 84px의 약 68%
  const isAtk = !!(hset && hset.attackSpecial && p.atkPose > 0);
  const stepP = Math.sin(S.t * 13);
  const bobP = -Math.abs(stepP) * 3.8 * p.moveAmt - Math.abs(Math.sin(S.t * 2.6)) * 1.2;
  /* [v102] 이동 방향 기울기 ±10° + 상하 이동 시 앞/뒤 젖힘 */
  const tiltP = Math.max(-.18, Math.min(.18, p.vx / 250 * .17)) + stepP * .05 * p.moveAmt + Math.max(-.06, Math.min(.06, p.vy / 250 * .06));
  const leanY = 1 - Math.max(-0.06, Math.min(0.06, p.vy / 250 * 0.06));
  // 공격 스쿼시/축소 트윈 제거: 피격만 짧게 눌리고, 공격 포즈는 몸통 크기를 idle과 맞춘 전용 변환으로 그린다
  const elasticP = 1 + Math.sin(p.hitT * Math.PI) * .14;
  /* [v102] 피격 무적 0.65초 동안 6Hz 깜빡임(알파 0.55~1, 완전 투명 금지) */
  const iframeA = S.hurtCd > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(S.t * Math.PI * 6)) : 1;
  if (pimg.complete && pimg.naturalWidth) {
    ctx.save();
    ctx.translate(p.x, p.y + bobP + (p.recoil || 0) * 3);
    ctx.rotate(tiltP);
    ctx.globalAlpha = iframeA;
    if (isAtk) {
      // attack.webp는 256x256 캔버스 아래쪽에 몸통(높이 약 134px)만 그려져 있어 idle 몸통(238px)과 같은 화면 키가 되도록 1.776배 확대하고,
      // 발밑 기준점(132,248)을 idle의 발밑 기준점과 같은 화면 좌표에 고정한다.
      const ATK_S = 238 / 134;                                   // ≈ 1.776
      const w = pSize * ATK_S;
      const feetY = -pSize / 2 - 4 + (248 / 256) * pSize;         // idle 발밑 화면 y (≈ +30.7)
      ctx.drawImage(pimg, 0, 0, 256, 256, -(132 / 256) * w, feetY - (248 / 256) * w, w, w);
      if (p.hitFlash > 0.05) { ctx.globalAlpha = Math.min(0.85, p.hitFlash * 1.1); ctx.drawImage(sprWhite(pkey, pimg), 0, 0, 256, 256, -(132 / 256) * w, feetY - (248 / 256) * w, w, w); }
    } else {
      ctx.scale(elasticP, (1 / Math.sqrt(elasticP)) * leanY);
      ctx.drawImage(pimg, -pSize / 2, -pSize / 2 - 4, pSize, pSize);
      if (p.hitFlash > 0.05) { ctx.globalAlpha = Math.min(0.85, p.hitFlash * 1.1); ctx.drawImage(sprWhite(pkey, pimg), -pSize / 2, -pSize / 2 - 4, pSize, pSize); }
    }
    ctx.restore();
  } else { ctx.fillStyle = '#46C94F'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  // [v52] 주인공 인게임 HP바 — 캐릭터 바로 위에 큼직하고 선명하게
  drawPlayerHpBar(p);
  /* [v102] 드래그 손가락 가이드 — 장수 좌우 흰 화살표 + 손가락 + 한 줄 문구. 첫 드래그 또는 9초 후 사라짐 */
  if (!S.guideGone && S.wave === 1 && S.firstDragMs === null && (!S.introDone || S.t < 9)) drawDragGuide(p);
  // 데미지 숫자
  ctx.textAlign = 'center';
  for (const f of S.floats) {
    const a = Math.min(1, f.t / .35);
    ctx.globalAlpha = a;
    ctx.font = 'bold 19px Jua, sans-serif';
    ctx.strokeStyle = 'rgba(30,12,0,.85)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/* [v57] 적 공격 예고 — 화면을 어지럽히던 거대한 빨간 충전 원·화면 끝까지 뻗는 예고선 제거.
   · 일반 적(궁수·정예 방패병·졸병 돌): 예고선 없이 발사 0.3초 전 무기 끝(발사 지점)이 하얗게 반짝(작고 선명한 흰 십자 섬광) → 발사
   · 보스: 조준 공격(W10~) 1줄에만 얇고 반투명한 빨간 예고선. 방사형 다수 줄·충전 링은 생략 */
function drawTelegraphs() {
  /* [v75] 우두머리 AI 모듈의 예고 — 레일·조준선·원형 장판·소환진·머즐 섬광 */
  if (S.bossAI && S.boss) S.bossAI.drawTelegraphs(ctx);
  for (const e of S.enemies) {
    if (!e.boss) {
      /* [v101] 돌진병 대각/조준 레일 예고선 복원 — 발진 방향으로 0.60초 점점커지는 붉은 점선 레일 */
      if (e.kind === 'spear' && e.state === 'rail') {
        const k = Math.max(0, Math.min(1, (e.stT || 0) / SPEAR_RAIL_WIND));
        const ex = e.x + (e.dirX || 0) * e.railLen, ey = e.y + (e.dirY || 0) * e.railLen;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.20 + 0.35 * k;
        ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.globalAlpha = 0.55 + 0.40 * k;
        ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2.4;
        ctx.setLineDash([12, 9]); ctx.lineDashOffset = -S.t * 150;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff3b1f'; ctx.globalAlpha = 0.75 + 0.25 * k;
        ctx.beginPath(); ctx.arc(ex, ey, 5 + 3 * k, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      /* [v101] 궁수 조준 — 플레이어를 향한 얇은 점선 1줄(0.65초 뒤 조준 단발 발사) */
      if (e.kind === 'archer' && e.state === 'aim' && e.lockX != null) {
        const k = Math.max(0, Math.min(1, (e.stT || 0) / ARCHER_AIM));
        ctx.save();
        ctx.globalAlpha = 0.18 + 0.32 * k;
        ctx.strokeStyle = '#ffb23a'; ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]); ctx.lineDashOffset = -S.t * 110;
        ctx.beginPath(); ctx.moveTo(e.x, e.y + e.r * 0.6); ctx.lineTo(e.lockX, e.lockY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (e.kind === 'shield' && e.state === 'wind') {
        const ks = Math.max(0, Math.min(1, (e.stT || 0) / SHIELD_WIND_SEC));
        drawFireGlint(e.x, e.y + e.r + 13, Math.PI / 2, ks, false);
      }
      if (e.kind === 'spear' && e.state === 'wind') {
        const kw = Math.max(0, Math.min(1, (e.stT || 0) / SPEAR_WIND_SEC));
        drawFireGlint(e.x + (e.dirX || 0) * (e.r + 13), e.y + (e.dirY || 0) * (e.r + 13), Math.atan2(e.dirY || 0, e.dirX || 1), kw, false);
      }
      /* [v103 결정 2] 일반몹 예고 — 큰 빨간 박스 대신 아처로식 얇은 발밑 붉은 원호 + 머리 위 작은 주황 마름모만 */
      {
        const pl = S.player;
        const winding = (e.kind === 'archer' && e.state === 'aim') || (e.kind === 'shield' && e.state === 'wind') || (e.kind === 'spear' && (e.state === 'rail' || e.state === 'wind'));
        if (winding) {
          const pulse = 0.72 + 0.28 * Math.sin(S.t * 16 + (e.seed || 0));
          const mx = e.x, my = e.y - e.r - 15, ms = 6.2;
          ctx.save();
          ctx.globalAlpha = 0.92 * pulse;
          ctx.fillStyle = '#ff9a2e'; ctx.strokeStyle = '#7a3200'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(mx, my - ms); ctx.lineTo(mx + ms * 0.78, my); ctx.lineTo(mx, my + ms); ctx.lineTo(mx - ms * 0.78, my); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        /* 졸병 근접 위험 — 플레이어 앞에 닿기 직전 발밑에 36px 붉은 원호(가까울수록 진해짐) */
        if (e.kind === 'grunt') {
          const gapPx = Math.hypot(e.x - pl.x, e.y - pl.y) - (e.r + pl.r);
          if (gapPx < 28) {
            const kg = Math.max(0, Math.min(1, 1 - gapPx / 28));
            ctx.save();
            ctx.globalAlpha = 0.28 + 0.5 * kg;
            ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(e.x, e.y + e.r * 0.85, 36, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
            ctx.restore();
          }
        }
      }
      continue;
    }
    if (!e.wind || e.wind <= 0 || !e.pattern) continue;
    const k = Math.max(0, Math.min(1, 1 - e.wind / (e.windMax || 1)));   // 0(예고 시작) → 1(발사 직전)
    if (S.bossAI) continue;   // [v75] 모듈이 예고를 그린다 (기존 고정 예고선·섬광 생략)
    // [v59] 장만성의 '얇은 예고선 1줄 후 탄막' 패턴에만: 보스 상단 고정 위치에서 전방 하향(↓) 얇은 빨간 점선 1줄
    if (e.pattern === 'boss_aim') {
      const blink = 0.85 + 0.15 * Math.sin(S.t * 22);
      const a = (0.32 + 0.36 * k) * blink;
      const len = Math.max(W, H) * 1.8;
      const sx = e.x, sy = e.y + e.r + 8;
      ctx.save();
      ctx.globalAlpha = Math.min(1, a);
      ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.setLineDash([10, 8]); ctx.lineDashOffset = -S.t * 90;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + len); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    // 보스 발사 지점의 작은 주황빛 섬광(고정 하향) — 몸·얼굴을 가리지 않는 크기
    const tipD = e.r + 28;
    drawFireGlint(e.x, e.y + tipD, Math.PI / 2, k, true);
  }
}
/* [v94a] 궁수 빨간 조준선·황건 돌진병 빨간 레일 박스 제거 (오소리 님 최종 기준 — 일반 몹 공격 예고 없음) */
/* [v57] 발사 직전 섬광(0.3초): 캐시한 흰 발광 스프라이트 + 선명한 흰 십자 섬광(발사 방향으로 긴 축) */
let _glintCv = null;
function telegraphGlintSprite() {
  if (_glintCv) return _glintCv;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.16, 'rgba(255,255,255,.95)');
  rad.addColorStop(0.4, 'rgba(255,246,214,.42)');
  rad.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
  _glintCv = c; return c;
}
function drawFireGlint(x, y, ang, k, warm) {
  const fl = 0.8 + 0.2 * Math.sin(S.t * 58);
  const grow = 0.55 + 0.6 * k;                 // 0.55 → 1.15 (예고 동안 조금씩 커짐)
  const a = Math.min(1, (0.6 + 0.4 * k) * fl);
  const R = 11 * grow;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a;
  const glow = telegraphGlintSprite();
  const gs = 44 * (0.6 + 0.5 * k);
  ctx.drawImage(glow, -gs / 2, -gs / 2, gs, gs);
  ctx.globalCompositeOperation = 'source-over';
  ctx.rotate(ang);
  ctx.strokeStyle = warm ? '#fff0d6' : '#ffffff'; ctx.lineCap = 'round';
  ctx.globalAlpha = a;
  // 발사 방향으로 긴 십자 축
  ctx.lineWidth = Math.max(1.8, 2.5 * grow);
  ctx.beginPath(); ctx.moveTo(-R * 1.1, 0); ctx.lineTo(R * 1.5, 0); ctx.stroke();
  // 수직 짧은 축
  ctx.lineWidth = Math.max(1.5, 2.0 * grow);
  ctx.beginPath(); ctx.moveTo(0, -R * 0.85); ctx.lineTo(0, R * 0.85); ctx.stroke();
  // 대각 짧은 광선
  ctx.lineWidth = Math.max(1.1, 1.5 * grow);
  const d = R * 0.55;
  ctx.beginPath(); ctx.moveTo(-d, -d); ctx.lineTo(d, d); ctx.moveTo(-d, d); ctx.lineTo(d, -d); ctx.stroke();
  // 밝은 중심 원
  ctx.fillStyle = warm ? '#fff6e2' : '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, Math.max(1.8, 3.2 * grow), 0, 7); ctx.fill();
  ctx.restore();
}
/* [v54] 적 탄 발광 스프라이트(1회 캐시) — 탄마다 그라디언트를 새로 만들지 않아 부하 절감 */
let _enemyGlowCv = null;
function enemyGlowSprite() {
  if (_enemyGlowCv) return _enemyGlowCv;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255,230,140,.9)'); rad.addColorStop(.4, 'rgba(255,110,50,.5)'); rad.addColorStop(1, 'rgba(255,60,20,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
  _enemyGlowCv = c; return c;
}
/* [v57] 보스 탄막·정예 충격구 스프라이트(1회 캐시): 밝은 주황/흰 중심 코어 + 붉은/주황 발광 — 검은 도넛 링 없음 */
let _orbCv = null;
function enemyOrbSprite() {
  if (_orbCv) return _orbCv;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, '#ffffff');
  rad.addColorStop(0.16, '#fff2c0');
  rad.addColorStop(0.34, '#ffc24a');
  rad.addColorStop(0.52, '#ff7a26');
  rad.addColorStop(0.68, '#ff3d18');
  rad.addColorStop(0.82, 'rgba(255,48,16,.55)');
  rad.addColorStop(1, 'rgba(255,40,10,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
  _orbCv = c; return c;
}
/* [v70] 적 탄 실물 WebP 렌더: 화살·불화살(궁수) · 투척 도끼/단검(정예 물리) · 요술 충격구(보스) · 돌(예비) + 꼬리 잔상·발광 */
const EBULLET_ART = {
  arrow:     { key: 'pArrow',     size: 62, spin: 0,  trail: '#ffe0a0', glow: 0.9 },
  firearrow: { key: 'pFireArrow', size: 78, spin: 0,  trail: '#ff5a3c', glow: 1.15 },
  axe:       { key: 'pAxe',       size: 46, spin: 13, trail: '#ffe0a0', glow: 0.8 },
  dagger:    { key: 'pDagger',    size: 52, spin: 15, trail: '#ffe0a0', glow: 0.8 },
  rock:      { key: 'pRock',      size: 40, spin: 5,  trail: '#ffe0a0', glow: 0.6 },
  orb:       { key: 'pOrb',       size: 0,  spin: 0,  trail: '#ff7a30', glow: 1.25 },
  shock:     { key: 'pOrb',       size: 0,  spin: 0,  trail: '#ff7a30', glow: 1.25 }
};
/* [v102] 적 탄환 — 전부 붉은 발광 계열(노랑·금색 금지) + 흰 코어 + #260707 외곽선. 궁수 화살은 쐐기 실루엣, 나머지는 원형 */
const EBULLET_COLOR = {
  arrow:     { core: '#FFF6E0', ring: '#FF4D3A', halo: '#FF3B30' },
  firearrow: { core: '#FFF6E0', ring: '#FF5A2A', halo: '#FF3B10' },
  axe:       { core: '#FFF6E0', ring: '#FF7A2E', halo: '#FF4D2A' },
  dagger:    { core: '#FFF6E0', ring: '#FF4D3A', halo: '#FF3B30' },
  rock:      { core: '#FFF6E0', ring: '#FF6A3A', halo: '#FF3B30' },
  orb:       { core: '#FFF6E0', ring: '#FF4D3A', halo: '#FF3B30' },
  shock:     { core: '#FFF6E0', ring: '#FF4D3A', halo: '#FF3B30' }
};
/* [v104] 적 탄환 발광 후광 캐시 — 붉은 외곽 글로우를 2겹으로 키워 밝은 황톳길·석판 위에서도 한눈에 띈다 */
let _ebHaloCv = null;
function ebHaloSprite() {
  if (_ebHaloCv) return _ebHaloCv;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  rad.addColorStop(0, 'rgba(255,120,96,0.95)');
  rad.addColorStop(0.26, 'rgba(255,52,34,0.78)');
  rad.addColorStop(0.58, 'rgba(255,30,18,0.34)');
  rad.addColorStop(1, 'rgba(255,20,10,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 96, 96);
  _ebHaloCv = c; return c;
}
/* [v104] 적 탄환 — 붉은 외곽 글로우 + 진한 빨강 테두리(#2A0606) + 밝은 흰/분홍 코어로 선명도 강화. 궁수 화살은 쐐기, 나머지는 원형 */
function drawEnemyBullet(b) {
  const r = b.r || 10;
  const col = EBULLET_COLOR[b.kind] || EBULLET_COLOR.orb;
  const t = b.t || 0;
  const isArrow = b.kind === 'arrow' || b.kind === 'firearrow';
  ctx.save();
  /* 꼬리 — 붉은 잔상(점점 커지고 진해지는 원) */
  if (b.trail && b.trail.length > 1) {
    const tr = b.trail, n = tr.length;
    for (let i = 1; i < n; i++) {
      const p1 = tr[i], f = i / n;
      ctx.globalAlpha = 0.12 + 0.34 * f;
      ctx.fillStyle = col.ring;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, r * (0.40 + 0.62 * f), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  /* [v104] 바깥 붉은 글로우 — 캐시 스프라이트로 큰 후광(r×2.3)이 숨쉬듯 떨린다 */
  ctx.save();
  ctx.globalAlpha = 0.60 + 0.12 * Math.sin(S.t * 12 + t * 4);
  const hs = r * 4.6;
  ctx.drawImage(ebHaloSprite(), b.x - hs / 2, b.y - hs / 2, hs, hs);
  ctx.restore();
  if (isArrow) {
    /* 궁수 화살 — 속도 방향으로 뻗는 붉은 쐐기: 짙은 테두리 + 선명한 빨강 + 분홍 링 + 흰 코어 */
    ctx.save();
    ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#2A0606'; ctx.strokeStyle = '#2A0606'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r * 2.15, 0); ctx.lineTo(-r * 1.3, -r * 1.12); ctx.lineTo(-r * 0.55, 0); ctx.lineTo(-r * 1.3, r * 1.12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col.ring;
    ctx.beginPath(); ctx.moveTo(r * 1.75, 0); ctx.lineTo(-r * 0.95, -r * 0.78); ctx.lineTo(-r * 0.35, 0); ctx.lineTo(-r * 0.95, r * 0.78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFA79A';
    ctx.beginPath(); ctx.moveTo(r * 1.3, 0); ctx.lineTo(-r * 0.58, -r * 0.40); ctx.lineTo(-r * 0.16, 0); ctx.lineTo(-r * 0.58, r * 0.40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col.core;
    ctx.beginPath(); ctx.moveTo(r * 0.95, 0); ctx.lineTo(-r * 0.34, -r * 0.24); ctx.lineTo(-r * 0.02, 0); ctx.lineTo(-r * 0.34, r * 0.24); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    /* 진한 빨강 테두리 → 선명한 빨강 → 밝은 분홍 링 → 흰/분홍 코어 → 하이라이트 */
    ctx.fillStyle = '#2A0606';
    ctx.beginPath(); ctx.arc(b.x, b.y, r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col.ring;
    ctx.beginPath(); ctx.arc(b.x, b.y, r + 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF9A8C';
    ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.86, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col.core;
    ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.60, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x - r * 0.24, b.y - r * 0.26, r * 0.26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
/* [v95] 주인공 머리 위 HP 바 — 《탕탕에이스》·《궁수의 전설》풍 미세 라운드 직사각형 게이지
   · 뚱뚱한 말풍선 꼬리(▼)·두꺼운 둥근 검정 테두리·흰색 하이라이트 그라데이션 제거
   · 6칸 선명한 세로 눈금 + 얇고 정갈한 #1c140f 외곽선 + 바 위 깔끔한 수치 */
function drawPlayerHpBar(p) {
  const bw = 96, bh = 11, rad = 2.5;
  const bx = Math.max(8, Math.min(W - bw - 8, p.x - bw / 2));
  const by = p.y - 78;
  const pct = Math.max(0, Math.min(1, p.hp / p.maxhp));
  const col   = pct > .5 ? '#4fd257' : pct > .25 ? '#f0c33a' : '#e8503c';   // 평면 단색 게이지
  const colLo = pct > .5 ? '#2f9a39' : pct > .25 ? '#c8921c' : '#b22c1d';   // 하단 2.5px 입체 톤(광택 아님)
  const segs = 6;
  ctx.save();
  // 얇은 #1c140f 외곽선 + 짙은 바탕 트랙
  ctx.fillStyle = '#1c140f';
  ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, rad + 1.5); ctx.fill();
  ctx.fillStyle = '#2a2018';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, rad); ctx.fill();
  // 체력 게이지 (평면 2톤 — 흰 하이라이트 없음)
  const fw = bw * pct;
  if (fw > 0.5) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, rad); ctx.clip();
    ctx.fillStyle = col; ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = colLo; ctx.fillRect(bx, by + bh - 2.5, fw, 2.5);
    ctx.restore();
  }
  // 6칸 세로 눈금 — 선명한 #1c140f 구분선
  ctx.strokeStyle = '#1c140f'; ctx.lineWidth = 1.4;
  for (let i = 1; i < segs; i++) {
    const x = bx + bw * i / segs;
    ctx.beginPath(); ctx.moveTo(x, by + 0.5); ctx.lineTo(x, by + bh - 0.5); ctx.stroke();
  }
  // 수치 — 바 위 중앙, 깔끔한 흰 숫자 + 얇은 #1c140f 외곽선
  const txt = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxhp);
  ctx.font = 'bold 13px "Black Han Sans", Jua, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#1c140f'; ctx.lineWidth = 3;
  ctx.strokeText(txt, bx + bw / 2, by - 8.5);
  ctx.fillStyle = '#ffffff'; ctx.fillText(txt, bx + bw / 2, by - 8.5);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}
/* [v103b] 드래그 가이드 영구 소멸 — 첫 터치·드래그(레벨업/루렛 팝업 중 포함)·플레이어 이동·전투 누적 9초·2웨이브 진입 어느 하나라도면 다시 그리지 않는다 */
function dismissDragGuide(recordDrag) {
  if (!S || S.guideGone) return;
  S.guideGone = true;
  if (recordDrag && S.firstDragMs === null) {
    S.firstDragMs = Math.round(performance.now() - S.startAt);
    try {
      const arr = JSON.parse(localStorage.getItem('tangtang_first_drag_ms') || '[]');
      arr.push(S.firstDragMs);
      localStorage.setItem('tangtang_first_drag_ms', JSON.stringify(arr.slice(-50)));
    } catch (err) {}
  }
}
/* [v102] 드래그 손가락 가이드 — 장수 좌우 흰 화살표 + 손가락 + 한 줄 문구 */
function drawDragGuide(p) {
  const cx = p.x, cy = p.y + 6;
  const alpha = S.introDone ? Math.min(1, S.t / 0.3) * Math.min(1, Math.max(0, (9 - S.t) / 1.0)) : 1;
  if (alpha <= 0.01) return;
  const pulse = 0.65 + 0.35 * Math.sin(S.t * 6);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  for (const dir of [-1, 1]) {
    ctx.save(); ctx.translate(cx + dir * (58 + pulse * 6), cy + 8);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b1226'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(dir * 12, 0); ctx.lineTo(-dir * 6, -11); ctx.lineTo(-dir * 6, 11); ctx.closePath();
    ctx.stroke(); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.translate(cx, cy + 36 + Math.sin(S.t * 5) * 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b1226'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-7, -20, 14, 30, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-11, 2, 22, 16, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD34E'; ctx.beginPath(); ctx.roundRect(-4, -16, 8, 12, 4); ctx.fill();
  ctx.restore();
  ctx.font = 'bold 17px "Black Han Sans", Jua, sans-serif';
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0b1226'; ctx.lineWidth = 5; ctx.strokeText('끌어서 피하세요', cx, cy - 64);
  ctx.fillStyle = '#ffffff'; ctx.fillText('끌어서 피하세요', cx, cy - 64);
  ctx.restore();
}
function drawFieldDecor() {
  // 발자국 같은 흐릿한 길
  ctx.save();
  ctx.globalAlpha = .12; ctx.fillStyle = '#8a6a3a';
  for (let y = H * .4; y < H; y += 46) {
    ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(y * .05) * 30, y, 26, 10, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
/* ---------- 배경 스피드 라인(질주감) — [v103] 흰색 0.16~0.28 + 진한 갈색 2가닥 ---------- */
function drawSpeedLines() {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const seed = (i * 97 + 13) % 100;
    const x = ((i * 71 + 29) % 97) / 97 * W;
    const len = 26 + (i % 5) * 16;
    const speed = 520 + (i % 4) * 110;
    const y = ((S.t * speed + seed * 8.3) % (H + 160)) - 130;
    const dark = i < 2;
    ctx.globalAlpha = dark ? 0.10 : 0.16 + (i % 3) * 0.06;
    ctx.strokeStyle = dark ? '#6B5A2E' : '#ffffff';
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke();
  }
  ctx.restore();
}
/* [v103] 구형 에너지볼 꼬리 — 최근 4점, 폭 6→2px, 청록 알파 0.55→0, 중앙 흰 실선 1px */
function drawHomingTrail(b) {
  const h = b.hist;
  if (!h || h.length < 2) return;
  const st = ORB_STYLE[b.orbHero] || ORB_STYLE.guanyu;
  const n = h.length;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < n; i++) {
    const f = i / (n - 1);
    ctx.globalAlpha = (0.10 + 0.45 * f) * _visD;
    ctx.strokeStyle = st.body; ctx.lineWidth = 1.5 + 4.5 * f;
    ctx.beginPath(); ctx.moveTo(h[i - 1].x, h[i - 1].y); ctx.lineTo(h[i].x, h[i].y); ctx.stroke();
  }
  for (let i = 1; i < n; i++) {
    const f = i / (n - 1);
    ctx.globalAlpha = (0.18 + 0.5 * f) * _visD;
    ctx.strokeStyle = '#F7FFF2'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(h[i - 1].x, h[i - 1].y); ctx.lineTo(h[i].x, h[i].y); ctx.stroke();
  }
  ctx.restore();
}
/* ---------- VFX 레이어: 스프라이트 시트(머즐/스파크/폭발) · 발광 · 참격 잔상 ---------- */
function drawVfx() {
  for (const v of S.vfx) {
    const k = Math.min(1, v.t / v.dur), fade = 1 - k;
    if (v.type === 'spark') {
      /* [v91] 작고 선명한 히트 스파크 — 흰 코어 짧은 선 몇 개 + 속성색 보조 선 (스프라이트 연기 없음) */
      const a = v.size || 11, lines = v.lines || 3, grow = 0.55 + 0.55 * k;
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.rot || 0); ctx.lineCap = 'round';
      ctx.globalAlpha = fade; ctx.strokeStyle = v.color || '#fff6d8'; ctx.lineWidth = 2;
      for (let i = 0; i < lines; i++) {
        const an = (i - (lines - 1) / 2) * 0.52;
        ctx.beginPath();
        ctx.moveTo(Math.cos(an) * 2.5, Math.sin(an) * 2.5);
        ctx.lineTo(Math.cos(an) * a * grow, Math.sin(an) * a * grow);
        ctx.stroke();
      }
      ctx.globalAlpha = fade * 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      for (let i = 0; i < lines; i++) {
        const an = (i - (lines - 1) / 2) * 0.52;
        ctx.beginPath();
        ctx.moveTo(Math.cos(an) * 2.5, Math.sin(an) * 2.5);
        ctx.lineTo(Math.cos(an) * a * 0.62 * grow, Math.sin(an) * a * 0.62 * grow);
        ctx.stroke();
      }
      ctx.restore();
    } else if (v.type === 'splash') {
      /* [v103] 속성별 소형 명중 이펙트 — 낙뢰(지직 2줄)·불(폭발 별+불티)·물(물보라 3점)·독성(방울)·바람(V자 2개) */
      const gl = ATTR_GLOW[v.attr] || { main: '#FFFFFF', core: '#FFFFFF' };
      const sz = v.size || 22, grow = 0.45 + 0.75 * k;
      ctx.save(); ctx.translate(v.x, v.y);
      ctx.globalAlpha = fade * 0.95; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (v.attr === '불') {
        ctx.strokeStyle = gl.main; ctx.lineWidth = 2.6;
        for (let i = 0; i < 5; i++) { const an = (i / 5) * Math.PI * 2 + 0.3; const r0 = sz * 0.28 * grow, r1 = sz * (0.75 + (i % 2) * 0.25) * grow; ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); ctx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); ctx.stroke(); }
        ctx.fillStyle = gl.core;
        for (let i = 0; i < 3; i++) { const an = i * 2.1 + 0.6; ctx.beginPath(); ctx.arc(Math.cos(an) * sz * 0.6 * grow, Math.sin(an) * sz * 0.6 * grow, 2.2, 0, Math.PI * 2); ctx.fill(); }
      } else if (v.attr === '물') {
        ctx.fillStyle = gl.main;
        for (let i = 0; i < 3; i++) { const an = v.rot + (i - 1) * 0.7; const d = sz * (0.35 + 0.5 * k); ctx.beginPath(); ctx.arc(Math.cos(an) * d, Math.sin(an) * d, 3.4 * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = gl.core; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, sz * 0.5 * grow, 0, Math.PI * 2); ctx.stroke();
      } else if (v.attr === '독성') {
        ctx.strokeStyle = '#8BE05A'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, sz * 0.55 * grow, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#8BE05A';
        for (let i = 0; i < 4; i++) { const an = i * 1.57 + 0.4; const d = sz * 0.62 * grow; ctx.beginPath(); ctx.ellipse(Math.cos(an) * d, Math.sin(an) * d, 3.0, 2.2, an, 0, Math.PI * 2); ctx.fill(); }
      } else if (v.attr === '바람') {
        ctx.rotate(v.rot || 0);
        ctx.strokeStyle = gl.main; ctx.lineWidth = 2.6;
        for (const s of [-1, 1]) { const y = s * sz * 0.26 * grow; ctx.beginPath(); ctx.moveTo(-sz * 0.5 * grow, y - s * 4); ctx.lineTo(0, y + s * 5); ctx.lineTo(sz * 0.5 * grow, y - s * 4); ctx.stroke(); }
        ctx.strokeStyle = gl.core; ctx.lineWidth = 1.4;
        for (const s of [-1, 1]) { const y = s * sz * 0.26 * grow; ctx.beginPath(); ctx.moveTo(-sz * 0.28 * grow, y - s * 2); ctx.lineTo(0, y + s * 2.5); ctx.lineTo(sz * 0.28 * grow, y - s * 2); ctx.stroke(); }
      } else {
        /* 낙뢰 — 짧은 지직 2줄 */
        ctx.strokeStyle = gl.main; ctx.lineWidth = 2.4;
        for (let i = 0; i < 2; i++) { const a = (v.rot || 0) + Math.PI / 2 + (i ? 0.7 : -0.7); const cx = Math.cos(a), sy = Math.sin(a); const L = sz * (0.55 + 0.35 * grow); ctx.beginPath(); ctx.moveTo(-cx * L, -sy * L); ctx.lineTo(cx * L * 0.3 - sy * 4, sy * L * 0.3 + cx * 4); ctx.lineTo(cx * L, sy * L); ctx.stroke(); }
        ctx.fillStyle = gl.core; ctx.beginPath(); ctx.arc(0, 0, 3.2 * (1 - k * 0.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (v.type === 'glow') {
      // [v58] 캐시 발광 스프라이트(색상별 1회 생성) — 매 프레임 그라디언트·문자열 생성 제거
      const rad = v.r * (0.7 + 0.65 * k);
      const fadeK = 0.55 + 0.45 * _visD;
      const al = fade * fade * fadeK;
      if (al <= 0.004) continue;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al;
      ctx.drawImage(sprGlow(v.color), v.x - rad, v.y - rad, rad * 2, rad * 2);
      ctx.restore();
    } else if (v.type === 'sprite') {
      const d = v.def, img = IMG[d.key];
      if (!img || !img.complete || !img.naturalWidth) continue;
      const fi = Math.min(d.frames - 1, Math.floor(k * d.frames));
      const sx = fi * d.cw, s = v.scale || 1;
      ctx.save();
      ctx.translate(v.x, v.y);
      if (v.rot) ctx.rotate(v.rot);
      ctx.scale(s * (v.flip ? -1 : 1), s);
      if (v.add) ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(img, sx, 0, d.cw, d.ch, -d.ax * d.cw, -d.ay * d.ch, d.cw, d.ch);
      ctx.restore();
    }
  }
}
/* [v91] 아군 투사체 모션 트레일 — 긴 궤적·점선·다중 잔상 폐기, 진행 반대쪽 짧고 깔끔한 1줄만 */
function drawBulletPath(b) {
  if (b.kind === 'homing' || b.kind === 'laser') return;   // 호밍은 drawHomingTrail, 레이저는 탄 본체가 선
  const sp = Math.hypot(b.vx, b.vy) || 1;
  const ux = b.vx / sp, uy = b.vy / sp;
  const len = 22;
  const ag = ATTR_GLOW[b.attr];
  const tone = ag ? ag.main : '#fff2b8';   // [v103] 트레일 색은 속성색으로 통일
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.5 * _visD;
  ctx.strokeStyle = tone; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x - ux * len, b.y - uy * len); ctx.lineTo(b.x - ux * 4, b.y - uy * 4); ctx.stroke();
  ctx.globalAlpha = 0.85 * _visD;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(b.x - ux * len * 0.6, b.y - uy * len * 0.6); ctx.lineTo(b.x - ux * 4, b.y - uy * 4); ctx.stroke();
  ctx.restore();
}
function drawBullet(b) {
  ctx.save(); ctx.translate(b.x, b.y);
  const spin = b.rot || 0;
  switch (b.kind) {
    case 'homing': {
      /* [v103] 변형·속성별 모양 분기 — 우선순위가 가장 높은 1개 외형만 그린다
         청강검(1) > 칠성보도(2) > 장팔사모·청룡언월도(3) > 삼첨도·독안개(4) > 방천화극·의천검(5) > 자웅일대검(6) > 기본 구술(7) */
      const st = ORB_STYLE[b.orbHero] || ORB_STYLE.guanyu;
      const ag = ATTR_GLOW[b.attr] || { main: st.gold, core: '#FFFFFF' };
      const ang = Math.atan2(b.vy, b.vx);
      const form = b.slotForm || (b.pierceMax > 0 ? 'cheonggang' : b.wallMax > 0 ? 'chilseong' : b.jangpal > 0 ? 'jangpal' : b.shock > 0 ? 'cheongryong'
        : b.dokangae > 0 ? 'dokangae' : b.uicheon > 0 ? 'uicheon' : b.jaung > 0 ? 'jaung' : 'orb');
      if (form === 'orb') {
        /* 기본 구술 — 지름 20px(30→20), 속성색 금 호 + 전기 호 2 */
        const breath = 1 + 0.08 * Math.sin(b.t * 37.7);   // 6Hz 호흡
        const orb = sprOrb(b.orbHero);
        ctx.save();
        ctx.scale(breath, breath);
        ctx.drawImage(orb, -10, -10, 20, 20);
        ctx.lineCap = 'round';
        ctx.strokeStyle = ag.main; ctx.lineWidth = 1.1;
        const ga = b.t * 3.1 + (b.x * 0.02);
        for (let i = 0; i < 2; i++) { const a0 = ga + i * Math.PI; ctx.beginPath(); ctx.arc(0, 0, 8.6, a0, a0 + 0.9); ctx.stroke(); }
        ctx.strokeStyle = ag.core; ctx.lineWidth = 1.2;
        for (let i = 0; i < 2; i++) {
          const a = b.t * 9 + i * 3.1 + (b.y * 0.014);
          const r0 = 7.4, r1 = 10.2 + (i % 2) * 1.6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a + 0.22) * (r0 + r1) * 0.5, Math.sin(a + 0.22) * (r0 + r1) * 0.5);
          ctx.lineTo(Math.cos(a + 0.05) * r1, Math.sin(a + 0.05) * r1);
          ctx.stroke();
        }
        ctx.restore();
      } else if (form === 'cheonggang') {
        /* 관통 빔 창 — 하늘빛 긴 창 6×38 + 가는 흰 중심선 */
        ctx.rotate(ang);
        ctx.globalAlpha = 0.85; ctx.fillStyle = '#6FD8FF'; ctx.strokeStyle = '#2A7AA8'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(4, -3.2); ctx.lineTo(-19, -1.6); ctx.lineTo(-19, 1.6); ctx.lineTo(4, 3.2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(15, 0); ctx.stroke();
      } else if (form === 'chilseong') {
        /* 별칼 — 4각 별 16px 회전 */
        ctx.rotate(b.t * 7 + (b.rot || 0));
        ctx.fillStyle = '#C7A6FF'; ctx.strokeStyle = '#5B2E9E'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 === 0 ? 8.5 : 3.6; const a = i * Math.PI / 4; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3EAFF'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (form === 'jangpal') {
        /* 독창 — 보라 촉 8×22 + 초록 방울 꼬리 2점 */
        ctx.rotate(ang);
        ctx.fillStyle = '#B07CFF'; ctx.strokeStyle = '#3E1E6B'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(0, -4); ctx.lineTo(-11, -2.2); ctx.lineTo(-11, 2.2); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3EAFF'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-2, -1.8); ctx.lineTo(-2, 1.8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8BE05A';
        ctx.beginPath(); ctx.arc(-15, 0, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-20, 0, 1.7, 0, Math.PI * 2); ctx.fill();
      } else if (form === 'cheongryong') {
        /* 청록 파동 — 초승달 20×14 (파동 링은 하단 shock 표시가 그린다) */
        ctx.rotate(ang);
        ctx.fillStyle = '#4DFF9A'; ctx.strokeStyle = '#0D5B37'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(-4, 0, 9.5, -1.15, 1.15, false); ctx.arc(1, 0, 7.5, 0.95, -0.95, true); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (form === 'samcheom') {
        /* 사선 칼날 — 연두 V자 칼날 12×20, 진행 방향으로 회전 */
        ctx.rotate(ang);
        ctx.fillStyle = '#7BE37F'; ctx.strokeStyle = '#1E6B2A'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(1, -6); ctx.lineTo(-6, -3.2); ctx.lineTo(1, 0); ctx.lineTo(-6, 3.2); ctx.lineTo(1, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EFFFF4'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -2.4); ctx.lineTo(-2.4, 0); ctx.lineTo(0, 2.4); ctx.closePath(); ctx.fill();
      } else if (form === 'dokangae') {
        /* 초록 방울 — 물방울형 12px */
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = '#8BE05A'; ctx.strokeStyle = '#1F6B34'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(7, 1, 4, 5); ctx.quadraticCurveTo(0, 8, -4, 5); ctx.quadraticCurveTo(-7, 1, 0, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-1.6, 1.6, 1.4, 2.2, -0.4, 0, Math.PI * 2); ctx.fill();
      } else if (form === 'bangcheon') {
        /* 화염 창촉 — 주황 창끝 8×24 + 흰 코어 + 8px 불꼬리 */
        ctx.rotate(ang);
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.55; ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-11, 0); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = '#FF8A3D'; ctx.strokeStyle = '#7A2E08'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(0, -4); ctx.lineTo(-12, -2.4); ctx.lineTo(-12, 2.4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF1D6'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-2, -1.8); ctx.lineTo(-2, 1.8); ctx.closePath(); ctx.fill();
      } else if (form === 'uicheon') {
        /* 황금 잔상 칼날 — 가느다란 #FFD34E 날 6×20 + 잔상 */
        ctx.rotate(ang);
        ctx.globalAlpha = 0.32; ctx.fillStyle = '#FFD34E';
        ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-10, -3); ctx.lineTo(-14, 0); ctx.lineTo(-10, 3); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = '#8A5A00'; ctx.lineWidth = 1.4; ctx.fillStyle = '#FFD34E';
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-2, -3); ctx.lineTo(-10, -1.4); ctx.lineTo(-10, 1.4); ctx.lineTo(-2, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF6D0'; ctx.fillRect(-8, -0.8, 13, 1.6);
      } else {
        /* 자웅일대검 — 좌우 2개의 은하늘 쐐기 날 10×22, 간격 24px, 좌우 교대 빛남 */
        ctx.rotate(ang);
        const blink = Math.sin(b.t * 26 + (b.rot || 0));
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(0, s * 12);
          ctx.globalAlpha = 0.72 + 0.28 * Math.max(0, s * blink);
          ctx.fillStyle = '#BFE9FF'; ctx.strokeStyle = '#2B4A5E'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(0, -3.4); ctx.lineTo(-11, -2.2); ctx.lineTo(-11, 2.2); ctx.lineTo(0, 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#EAF8FF'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-1, -1.6); ctx.lineTo(-1, 1.6); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      break;
    }
    case 'bounce': case 'boomerang': {
      ctx.rotate(spin);
      ctx.fillStyle = '#dfe7f2'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, -4); ctx.lineTo(13, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      break;
    }
    case 'laser': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.rotate(a);
      const g = linGrad('laser', -120, 0, 10, 0, [[0, 'rgba(120,230,255,0)'], [.7, 'rgba(150,240,255,.85)'], [1, '#ffffff']]);
      ctx.strokeStyle = g; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(6, 0); ctx.stroke();
      break;
    }
    case 'slash': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.rotate(a);
      const g = linGrad('slash', -16, 0, 16, 0, [[0, 'rgba(160,240,255,0)'], [1, '#e9fbff']]);
      ctx.strokeStyle = g; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 14, -1.4, 1.4); ctx.stroke();
      break;
    }
    case 'pierce': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,220,180,.9)';
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -12); ctx.lineTo(-2, 0); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 3; ctx.stroke();
      break;
    }
    case 'fan': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.rotate(a);
      ctx.fillStyle = '#d9fff0'; ctx.strokeStyle = '#1f8a63'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'efan': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.rotate(a);
      // [v58] shadowBlur 제거 → 반투명 넓은 노란 스트로크 1겹
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,224,102,.32)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-2, 0); ctx.lineTo(-8, 4); ctx.lineTo(6, 3); ctx.stroke();
      ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-2, 0); ctx.lineTo(-8, 4); ctx.lineTo(6, 3); ctx.stroke();
      break;
    }
    case 'rain': {
      ctx.fillStyle = '#ffd8b0'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-5, -4); ctx.lineTo(0, -14); ctx.lineTo(5, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8a3d'; ctx.fillRect(-9, -4, 18, 4);
      break;
    }
    default: {
      ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill(); ctx.stroke();
    }
  }
  // [D51] 자웅일대검: 나란한 쌍검 표식(호밍은 자웅일대검 전용 쌍날 외형을 쓴다) / 청룡언월도: 금빛 파동 고리
  if (b.jaung && b.kind !== 'homing') {
    ctx.save(); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
    ctx.strokeStyle = '#7bd0ff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(-5, 6); ctx.moveTo(5, -10); ctx.lineTo(5, 6); ctx.stroke();
    ctx.restore();
  }
  if (b.shock > 0) {
    ctx.save(); ctx.strokeStyle = '#ffd93d'; ctx.globalAlpha = .75; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, b.r + 5 + Math.sin(b.t * 18) * 1.6, 0, 7); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

/* =========================================================
   판 종료
   ========================================================= */
function endGame(win) {
  if (!S) return;
  S.state = 'end';
  if (win) sfx('levelup'); else sfx('kill');   // [v59] 클리어=팡파르 · 패배=둔탁한 종료음 (SFX 8종 내 연결)
  const goldGain = Math.round(S.gold + (win ? 2000 : 0) + S.kills * 6);
  grantGold(goldGain);
  SAVE.wins += win ? 1 : 0;
  SAVE.bestWave = Math.max(SAVE.bestWave, S.wave);
  /* [v75] 진행 저장(save_progression.js) — 처치 누적 · 구간 클리어(다음 구간 자동 해금) · 업적 24종 */
  let clearRes = null, claimable = 0;
  const newAch = [];
  if (PROG) {
    if (S.kills > 0) {
      const kr = PROG.recordKill(S.kills);
      if (kr && kr.newlyCompleted) kr.newlyCompleted.forEach((a) => newAch.push(a));
    }
    if (win) {
      clearRes = PROG.recordStageClear(ACTIVE_STAGE, {
        timeSec: S.t, kills: S.kills, noHit: !(S.hitTaken > 0), hero: GENERALS[heroIdx].name,
        bossKills: (S.bossKills && S.bossKills.length) ? S.bossKills.slice() : undefined
      });
      if (clearRes && clearRes.newlyCompleted) clearRes.newlyCompleted.forEach((a) => newAch.push(a));
    }
    const list = PROG.getAchievements();
    claimable = list.filter((a) => a.claimable).length;
    PROG.save();
  }
  saveNow();
  $('#resultTitle').textContent = win ? '승리!' : '패배';
  const rc = $('#resultCard'); if (rc) rc.classList.toggle('lose', !win);
  const resWin = STAGE_DATA && STAGE_DATA.result ? STAGE_DATA.result.win : null;
  const resLose = STAGE_DATA && STAGE_DATA.result ? STAGE_DATA.result.lose : null;
  $('#resultFlavor').textContent = win
    ? (resWin || '1-1 황건적 토벌 · 184년 광종의 불길을 껐다')
    : (resLose || '1-1 황건적 토벌 · 제1장은 아직 멀다');
  const secT = Math.floor(S.t), mm = Math.floor(secT / 60), ss = String(secT % 60).padStart(2, '0');
  $('#resultStats').innerHTML = `
    <li><span>도달 웨이브</span><b>${S.wave} / 15</b></li>
    <li><span>처치 수</span><b>${S.kills}</b></li>
    <li><span>생존 시간</span><b>${mm}:${ss}</b></li>
    <li><span>레벨</span><b>Lv.${S.player.level}</b></li>`;
  const rw = $('#resultRewards');
  if (rw) {
    let extra = `<div class="rewardCard"><span class="rewardArt"><img src="assets/ui/icon_gold.webp" alt="금화"></span><b>+${fmt(goldGain)}</b><small>금화</small></div>`;
    if (clearRes && clearRes.ok && clearRes.newStageUnlocked) extra += `<div class="rewardCard"><b>${clearRes.newStageUnlocked}</b><small>새 구간 해금</small></div>`;
    if (clearRes && clearRes.ok && clearRes.newlyUnlockedGenerals && clearRes.newlyUnlockedGenerals.length) extra += `<div class="rewardCard"><b>${clearRes.newlyUnlockedGenerals.join(' · ')}</b><small>장수 해금</small></div>`;
    if (newAch.length) extra += `<div class="rewardCard"><b>${newAch.length}개</b><small>업적 달성</small></div>`;
    if (claimable > 0) extra += `<button class="rewardCard" data-result-claim="1"><b>비취</b><small>업적 보상 ${claimable}개</small></button>`;
    rw.innerHTML = extra;
  }
  $('#result').classList.remove('hidden');
  if (window.BGM) window.BGM.setScene('lobby');   // [v70] 결과 화면에서는 로비 테마로 복귀
  renderLobby();
}
function toLobby() {
  ['#result', '#pause', '#revive', '#levelup', '#roulette', '#battle'].forEach((s) => $(s).classList.add('hidden'));
  $('#lobby').classList.remove('hidden');
  $('#topBar').classList.remove('hidden');
  $('#tabBar').classList.remove('hidden');
  closeSheet();
  S = null;
  if (window.BGM) window.BGM.setScene('lobby');   // [v70] 전투 → 로비 테마 복귀
  renderLobby();
}

/* =========================================================
   입력
   ========================================================= */
let drag = null, dragId = null;
const battleEl = $('#battle');
function pos(e) {
  const r = $('#frame').getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
battleEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  const p = pos(e);
  drag = p; dragId = e.pointerId; 
  if (S) dismissDragGuide(S.state === 'play');   // [v103b] 첫 터치·드래그 즉시 가이드 영구 소멸(레벨업·루렛 팝업 중이어도)
  if (S && S.state === 'play') {
    if (!S.introDone) { S.introMoved = true; }   // [v99] 시작 연출 중 수동 이동하면 자동 전진(0.66H→0.62H)을 멈춘다
    // 끌어서 이동: 누른 지점 기준
  }
  if (!hintShown) { hintShown = true; const h = $('#dragHint'); if (h) h.style.opacity = '0'; }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId !== dragId) return;
  if (drag && S) dismissDragGuide(S.state === 'play');   // [v103b]
  if (!drag || !S || S.state !== 'play') return;
  const p = pos(e);
  S.player.x += (p.x - drag.x) * 1.45;
  S.player.y += (p.y - drag.y) * 1.45;
  if (!S.introDone) S.introMoved = true;   // [v99]
  drag = p; dragId = e.pointerId; clampPlayer();
}, { passive: true });
window.addEventListener('pointerup', () => {
  drag = null;
  
});
window.addEventListener('pointercancel', () => { drag = null;  });

function moveTo(p) {
  // 탭한 곳으로 살짝 다가간다 (조이스틱 없는 이동)
  if (!S) return;
  S.player.x += (p.x - S.player.x) * .18;
  S.player.y += (p.y - S.player.y) * .18;
  clampPlayer();
}

/* =========================================================
   [v74] 연의 컷신 모달 — story_dialogues.js의 stages[stageId].cutscene 사용
   · 출진 시 그 스테이지를 처음 볼 때 1회 표시(SAVE.cut에 기록)
   · ?cutscene=1 강제 표시 / ?cutscene=0 · ?wave= QA 직행은 생략
   · '건너뛰기' 또는 마지막 줄 '출진!' → 바로 전투(newGame)
   ========================================================= */
const CUT_PARAM = new URLSearchParams(location.search).get('cutscene');
let CUT = { lines: [], idx: 0, stageId: null };
function cutSeen(id) { return !!(SAVE.cut && SAVE.cut[id]); }
function markCutSeen(id) { SAVE.cut = SAVE.cut || {}; SAVE.cut[id] = 1; saveNow(); }
function shouldShowCutscene(stageId) {
  const sd = stageDefOf(stageId);
  if (!sd || !sd.cutscene || !sd.cutscene.length) return false;
  if (CUT_PARAM === '0') return false;
  if (new URLSearchParams(location.search).get('wave')) return false;   // ?wave= QA 직행은 컷신 생략
  if (CUT_PARAM === '1') return true;
  return !cutSeen(stageId);
}
function cutTeamClass(team) {
  if (!team || team === '해설') return 'team-narr';
  if (team.indexOf('동탁') >= 0) return 'team-dongtak';
  return 'team-hwanggeon';
}
function renderCutscene() {
  const sd = CUT.stage, ln = CUT.lines[CUT.idx], last = CUT.idx >= CUT.lines.length - 1;
  const art = $('#cutArt');
  art.className = 'cutArt ' + cutTeamClass(ln.team) + (ln.portrait ? '' : ' is-narr');
  $('#cutTeam').textContent = ln.team || '해설';
  const img = $('#cutArtImg');
  if (ln.portrait && SPRITE_SRC[ln.portrait]) { img.src = SPRITE_SRC[ln.portrait]; img.alt = ln.speaker || ''; }
  else { img.removeAttribute('src'); img.alt = ''; }
  $('#cutName').textContent = ln.speaker || '해설';
  const b = (STORY && ln.speaker && STORY.boss) ? STORY.boss(ln.speaker) : null;
  $('#cutEpithet').textContent = b ? (b.epithet || '') : (ln.speaker === '해설' ? '전장의 기록' : '');
  $('#cutLine').textContent = ln.text || '';
  $('#cutDots').innerHTML = CUT.lines.map((_, i) => `<i class="${i === CUT.idx ? 'on' : ''}"></i>`).join('') + `<span>${CUT.idx + 1} / ${CUT.lines.length}</span>`;
  $('#cutNext').textContent = last ? '출진!' : '다음';
  const p = $('#cutscene .cutPanel');
  if (p) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = 'cutIn .18s ease-out'; }
}
function openCutscene(stageId, onDone) {
  /* [v75] CutsceneUI 모듈(modules/cutscene_ui.js) — 1부·동탁전·2부·3부 구간 입장 이야기 3줄을 모두 읽는다 */
  if (CUTUI && CUTUI.playStageIntro) {
    const sd = stageDefOf(stageId);
    if (!sd || !sd.cutscene || !sd.cutscene.length) { if (onDone) onDone(); return; }
    const h = CUTUI.playStageIntro(stageId, () => { markCutSeen(stageId); if (onDone) onDone(); });
    if (h) return;
  }
  const sd = STORY && STORY.stage ? STORY.stage(stageId) : null;
  if (!sd || !sd.cutscene || !sd.cutscene.length) { if (onDone) onDone(); return; }
  CUT = { lines: sd.cutscene, idx: 0, stageId, onDone, stage: sd };
  $('#cutSubtitle').textContent = sd.subtitle || sd.id || '';
  $('#cutMeta').innerHTML = [sd.part, sd.year ? sd.year + '년' : '', sd.place].filter(Boolean).map((t) => `<span>${t}</span>`).join('<i>◆</i>');
  $('#cutTitle').textContent = sd.title || '';
  $('#cutEntry').textContent = sd.entryLine || '';
  renderCutscene();
  $('#cutscene').classList.remove('hidden');
}
function closeCutscene(run) {
  const done = CUT.onDone;
  if (CUT.stageId) markCutSeen(CUT.stageId);
  $('#cutscene').classList.add('hidden');
  CUT = { lines: [], idx: 0, stageId: null };
  if (run && done) done();
}
function cutNext() {
  if (CUT.idx < CUT.lines.length - 1) { CUT.idx++; sfx('pick'); renderCutscene(); }
  else { sfx('pick'); closeCutscene(true); }
}
$('#cutNext').addEventListener('click', cutNext);
$('#cutSkip').addEventListener('click', () => { sfx('pick'); closeCutscene(true); });
/* [v74] 도감 상세 모달 — 닫기 · 탭 전환 */
$('#cxmClose').addEventListener('click', () => { sfx('pick'); closeCodexModal(); });
$('#cxmFoot').addEventListener('click', () => { sfx('pick'); closeCodexModal(); });
$('#codexModal').addEventListener('click', (e) => { if (e.target === $('#codexModal')) closeCodexModal(); });
$('#cxmTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cxm-tab]'); if (!b) return;
  CXM.tab = b.getAttribute('data-cxm-tab'); renderCodexModal(); sfx('pick');
});

/* =========================================================
   화면 전환 · 이벤트 배선
   ========================================================= */
$('#prevGen').addEventListener('click', () => cycleGen(-1));
$('#nextGen').addEventListener('click', () => cycleGen(1));
$('#sortie').addEventListener('click', () => {
  sfx('pick');
  if (PROG && !URL_STAGE && !PROG.isStageUnlocked(ACTIVE_STAGE)) {
    toast('아직 열리지 않은 구간이다 — 앞 구간을 먼저 클리어하면 열린다', 1800); return;
  }
  if (shouldShowCutscene(ACTIVE_STAGE)) { openCutscene(ACTIVE_STAGE, () => newGame()); return; }
  newGame();
});
const patrolBtn = $('#patrolBtn');
if (patrolBtn) patrolBtn.addEventListener('click', () => { sfx('pick'); toast('순찰은 다음 장에서 열린다'); });
$$('[data-qm]').forEach((b) => b.addEventListener('click', () => {
  const kind = b.getAttribute('data-qm');
  sfx('pick');
  if (kind === '업적') { openSheet('ach'); return; }
  toast(kind + '은(는) 다음 장에서 열린다');
}));
/* [v75] 로비 구간 배너를 누르면 해금된 구간 목록(구간 선택)을 끝다 */
const stageRibbonEl = $('.stageRibbon');
if (stageRibbonEl) {
  stageRibbonEl.setAttribute('role', 'button');
  stageRibbonEl.setAttribute('tabindex', '0');
  stageRibbonEl.addEventListener('click', () => { sfx('pick'); openSheet('stage'); });
}
/* [v75] 전투 결과 화면의 업적 보상 받기 버튼 */
const resultRewardsEl = $('#resultRewards');
if (resultRewardsEl) resultRewardsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-result-claim]');
  if (!btn || !PROG) return;
  const r = PROG.claimAllAchievements();
  syncCurrencyFromProg();
  if (r.count > 0) { sfx('levelup'); toast('업적 ' + r.count + '개 보상 · 비취 +' + fmt(r.jade), 1900); }
  btn.remove(); renderLobby();
});
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  const kind = t.getAttribute('data-tab');
  if (kind === 'lobby') { sfx('pick'); closeSheet(); }
  else openSheet(kind);
}));
function renderDragRecords() {
  const el = $('#dragRecords'); if (!el) return;
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem('tangtang_first_drag_ms') || '[]'); } catch (err) {}
  if (!arr.length) { el.textContent = '기록 보기: 아직 기록 없음'; return; }
  const recent = arr.slice(-10);
  const within = arr.filter((v) => v <= 3000).length;
  const pct = Math.round(within / arr.length * 100);
  el.textContent = '기록 보기: 최근 ' + recent.map((v) => (v / 1000).toFixed(1) + '초').join(' · ') + ' / 3초 이내 ' + pct + '% (' + within + '/' + arr.length + '판)';
}
$('#settingsBtn').addEventListener('click', () => {
  $('#setBgm').checked = SAVE.bgm; $('#setSfx').checked = SAVE.sfx; $('#setVib').checked = SAVE.vib;
  renderDragRecords();
  $('#settings').classList.remove('hidden');
});
$('#settingsClose').addEventListener('click', () => $('#settings').classList.add('hidden'));
$('#setBgm').addEventListener('change', (e) => { SAVE.bgm = e.target.checked; saveNow(); if (window.BGM) window.BGM.setEnabled(SAVE.bgm); });
$('#setSfx').addEventListener('change', (e) => {
  SAVE.sfx = e.target.checked; saveNow();
  if (window.SFX) window.SFX.muted = !e.target.checked;   // [v59] SFX 음소거 설정 연동
  if (e.target.checked) sfx('pick');
});
$('#setVib').addEventListener('change', (e) => { SAVE.vib = e.target.checked; SAVE.vibChosen = true; saveNow(); });
$$('[data-plus]').forEach((b) => b.addEventListener('click', () => {
  const k = b.getAttribute('data-plus');
  toast(k === 'jade' ? '비취는 업적 보상으로 모인다' : '금화는 전투 보상으로 모인다');
}));
function renderPause() {
  if (!S) return;
  const g = GENERALS[heroIdx];
  const uq = $('#pauseUnique');
  if (uq) uq.innerHTML = `<div class="pUniqueSlot"><img src="${SPRITE_SRC[g.img]}" alt="${g.name}"><span>고유</span></div><b>${g.base.name}</b>`;
  const sl = $('#pauseSlots');
  if (sl) {
    const owned = VARIANTS.filter((v) => (S.variants[v.id] || 0) > 0);
    let h = '';
    for (let i = 0; i < 5; i++) {
      const v = owned[i];
      if (v) h += `<div class="pSlotItem"><div class="pSlot"><img src="${v.icon}" alt=""><span class="stg">×${S.variants[v.id] || 0}</span></div><span>${v.name}</span></div>`;
      else h += '<div class="pSlotItem"><div class="pSlot empty"></div><span class="dim">빈 칸</span></div>';
    }
    sl.innerHTML = h;
  }
  const sfxEl = $('#pauseSfx'), bgmEl = $('#pauseBgm');
  if (sfxEl) sfxEl.checked = !!SAVE.sfx;
  if (bgmEl) bgmEl.checked = !!SAVE.bgm;
}
$('#pauseBtn').addEventListener('click', () => {
  if (!S || S.state !== 'play') return;
  S.state = 'pause'; drag = null;
  renderPause();
  $('#pause').classList.remove('hidden');
});
$('#resumeBtn').addEventListener('click', () => { $('#pause').classList.add('hidden'); if (S) S.state = 'play'; });
$('#restartBtn').addEventListener('click', () => { $('#pause').classList.add('hidden'); newGame(); });
$('#quitBtn').addEventListener('click', () => { $('#pause').classList.add('hidden'); toLobby(); });
$('#pauseSfx').addEventListener('change', (e) => {
  SAVE.sfx = e.target.checked; saveNow();
  if (window.SFX) window.SFX.muted = !e.target.checked;
});
$('#pauseBgm').addEventListener('change', (e) => { SAVE.bgm = e.target.checked; saveNow(); if (window.BGM) window.BGM.setEnabled(SAVE.bgm); if (SAVE.bgm) renderPause(); });
const _luRerollBtn = $('#luRerollBtn'); if (_luRerollBtn) _luRerollBtn.addEventListener('click', rerollLevelup);
$('#reviveBtn').addEventListener('click', () => {
  $('#revive').classList.add('hidden');
  S.revived = true; S.player.hp = S.player.maxhp * .6; S.ebullets = [];
  S.state = 'play'; syncHUD();
});
$('#giveupBtn').addEventListener('click', () => { $('#revive').classList.add('hidden'); endGame(false); });
$('#againBtn').addEventListener('click', () => { $('#result').classList.add('hidden'); newGame(); });
$('#toLobbyBtn').addEventListener('click', () => toLobby());
window.addEventListener('resize', resize);

/* ---------------------- 시작 ---------------------- */
if (window.SFX) window.SFX.muted = !SAVE.sfx;   // [v59] 저장된 효과음 설정을 SFX 모듈에 반영 (단일 경로)
if (window.BGM) { window.BGM.setEnabled(!!SAVE.bgm); window.BGM.setScene('lobby'); }   // [v70] 저장된 BGM 설정 반영·로비 테마 준비
injectIcons();
renderLobby();
buildWaveBar();
resize();
let _fpsFrames = 0, _fpsLast = performance.now(), _fpsVal = 60;
function loop(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  _fpsFrames++;
  if (now - _fpsLast >= 500) {
    _fpsVal = Math.round(_fpsFrames * 1000 / (now - _fpsLast));
    _fpsFrames = 0;
    _fpsLast = now;
    const el = document.getElementById('fps');
    if (el) {
      const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      const loadMs = nav && nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd - nav.startTime) : (performance.timing && performance.timing.loadEventEnd > 0 ? performance.timing.loadEventEnd - performance.timing.navigationStart : 0);
      const lvInfo = S && S.firstLvAt !== null ? ' lv2 ' + S.firstLvAt + 's' : '';
      el.textContent = 'FPS ' + _fpsVal + ' load ' + loadMs + 'ms' + lvInfo;
    }
  }
  if (S) { update(dt); draw(); }
  else { ctx.clearRect(0, 0, W, H); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
setTimeout(() => { if (!hintShown) { const h = $('#dragHint'); if (h) h.style.opacity = '1'; } }, 300);
window._fps=60;
/* [v75] QA·검증용 읽기 전용 상태 훅 — 보스 AI 모듈·탄 상한·장판 상태를 밖에서 읽는다 (게임에는 쓰지 않는다) */
window.__ttState = function () {
  if (!S) return null;
  const ai = S.bossAI ? S.bossAI.getState() : null;
  const p = S.player;
  return {
    wave: S.wave, state: S.state, t: Math.round(S.t * 100) / 100,
    boss: S.boss ? { name: S.boss.name, hp: S.boss.hp, maxhp: S.boss.maxhp, phase: S.boss.phase } : null,
    ai: ai ? { state: ai.state, patternId: ai.patternId, patternType: ai.patternType, telegraphKind: ai.telegraphKind, telegraphT: ai.telegraphT, telegraphDur: ai.telegraphDur, bulletCount: ai.bulletCount, cap: ai.cap, zones: ai.zoneCount, summons: ai.summonsAlive, stats: ai.stats } : null,
    ebullets: S.ebullets.length, enemies: S.enemies.length, burnZones: (S.burnZones || []).length,
    /* [v88] 검증용 읽기 전용 필드 — 시작 스킬 선택·레벨업 속도·보급·진동 확인 */
    level: p.level, exp: Math.round(p.exp * 10) / 10, need: p.level < MAX_LEVEL ? EXP_NEED[p.level - 1] : 0, maxLevel: MAX_LEVEL, isMax: p.level >= MAX_LEVEL, hp: Math.round(p.hp), maxhp: Math.round(p.maxhp),
    firstLvAt: S.firstLvAt, pending: S.pending, kills: S.kills, gems: S.gems.length, bullets: S.bullets.length,
    variants: Object.assign({}, S.variants), box: S.box ? { x: Math.round(S.box.x), y: Math.round(S.box.y) } : null,
    supports: (S.supports || []).map((s) => s.id + ':' + (s.stage || 1)), poisonZones: (S.poisonZones || []).length, shocks: (S.shocks || []).length, relics: Object.assign({}, S.relics),
    rouletteCount: S.rouletteCount, vib: !!SAVE.vib, enterY: ENTER_Y, engageY: ENGAGE_Y,
    bounceBullets: S.bullets.filter((b) => b.bounceMax > 0).length, wallBullets: S.bullets.filter((b) => b.wallMax > 0).length,
    /* [v93] 검증용 — 편성 큐·적 역할 상태·보스 돌진 상태머신 단계 */
    spawnQueue: S.spawnQueue ? S.spawnQueue.length : 0,
    enemyStates: (function () { const o = {}; for (const e of S.enemies) { if (e.boss) continue; const k = e.kind + ':' + e.state; o[k] = (o[k] || 0) + 1; } return o; })(),
    bossDash: (S.bossAI && S.bossAI.dash) ? { stage: S.bossAI.dash.stage, iteration: S.bossAI.dash.iteration, times: S.bossAI.dash.times, traveled: Math.round(S.bossAI.dash.traveled || 0), lengthPx: Math.round(S.bossAI.dash.lengthPx || 0), dirX: S.bossAI.dash.dir.x, dirY: S.bossAI.dash.dir.y, lockX: Math.round(S.bossAI.dash.lock.x), lockY: Math.round(S.bossAI.dash.lock.y) } : null,
    waveT: Math.round((S.waveT || 0) * 100) / 100,
    /* [v98] 보스 웨이브 전환 브레이크 검증용 */
    waveBreak: Math.round((S.waveBreak || 0) * 100) / 100, bossBreakArmed: !!S.bossBreakArmed,
    /* [v99] 시작 연출·전멸제·구슬 호밍 검증용 */
    introT: Math.round((S.introT || 0) * 100) / 100, introDone: !!S.introDone, waveEscapes: S.waveEscapes || 0,
    gemsHoming: S.gems.filter((g) => g.homing).length,
    ebDirs: (function () { const o = { v: 0, d: 0 }; for (const b of S.ebullets) { if (Math.abs(b.vx) < 0.001) o.v++; else o.d++; } return o; })()
  };
};

const PARALLAX=['./assets/parallax/bg_far.webp','./assets/parallax/bg_mid.webp','./assets/parallax/bg_near.webp'];const FX_SLASH='./assets/fx/fx_guanyu_slash.webp';
