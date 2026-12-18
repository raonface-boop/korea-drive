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
  plus: `<svg viewBox="0 0 64 64"><path d="M32 16 v32 M16 32 h32" stroke="#9fb0c8" stroke-width="9" stroke-linecap="round"/></svg>`
};

const attrTone = {
  '뇌': ['#ffd93d', '#c99700'],
  '화염': ['#ff9a5c', '#d12f10'],
  '냉기': ['#7bd0ff', '#1a72b8'],
  '바람': ['#79e0b0', '#1f8a63'],
  '물리': ['#dfe6ef', '#77839a']
};

/* ---------------------- 데이터 ---------------------- */
/* [D51] 변형 보물 8종 — 별도 보조 무기가 아니라 내 장수 기본 공격 자체에 누적 중첩된다.
   카드/UI 문구는 D51 정의로 통일(구버전 문구 폐기). 아이콘은 assets/weapons/ WebP. */
const VARIANT_MAX_SLOTS = 8;   // 변형 보물 8종 전부 보유 가능 (HUD는 최소 5칸, 보유 수만큼 확장 표시)
const VARIANTS = [
  { id: 'jaung',       name: '자웅일대검', tag: '전방 쌍발', attr: '바람', tone: 'blue',   icon: 'assets/weapons/jaung.webp',       max: 3, excl: [],               desc: '주무기 전방 발사 줄 수 +1 (중첩 시 2줄→3줄→4줄)' },
  { id: 'bangcheon',   name: '방천화극',   tag: '다중 연사', attr: '물리', tone: 'green',  icon: 'assets/weapons/bangcheon.webp',   max: 4, excl: [],               desc: '한 번 공격 시 연속 발사 횟수 +1 (멀티샷)' },
  { id: 'samcheom',    name: '삼첨도',     tag: '사선 발사', attr: '바람', tone: 'blue',   icon: 'assets/weapons/samcheom.webp',    max: 2, excl: [],               desc: '주무기 좌우 대각선(+30°/-30°)에 1발씩 추가 (자웅일대검 줄 수와 무관, 중첩 시 ±60°도 1발씩)' },
  { id: 'jangpal',     name: '장팔사모',   tag: '도탄',      attr: '물리', tone: 'blue',   icon: 'assets/weapons/jangpal.webp',     max: 3, excl: ['장비'],         desc: '내 주무기가 적 명중 시 옆 적으로 튕김 (장비 제외, 중첩 시 튕김 횟수↑)' },
  { id: 'cheonggang',  name: '청강검',     tag: '관통',      attr: '냉기', tone: 'blue',   icon: 'assets/weapons/cheonggang.webp',  max: 3, excl: [],               desc: '내 주무기가 적을 뚫고 뒤 적까지 관통' },
  { id: 'chilseong',   name: '칠성보도',   tag: '벽 반사',   attr: '냉기', tone: 'purple', icon: 'assets/weapons/chilseong.webp',   max: 2, excl: ['장료', '서황'], desc: '내 주무기가 좌우 화면 경계에서 반사' },
  { id: 'uicheon',     name: '의천검',     tag: '신속 연타', attr: '화염', tone: 'gold',   icon: 'assets/weapons/uicheon.webp',     max: 4, excl: [],               desc: '공격 속도 대폭 상승 (중첩 시 레이저처럼 연속 사출)' },
  { id: 'cheongryong', name: '청룡언월도', tag: '충격 파동', attr: '뇌',   tone: 'green',  icon: 'assets/weapons/cheongryong.webp', max: 3, excl: ['관우'],         desc: '적 명중 시 주변 범위 폭발 파동 추가 (관우 제외)' }
];
const VARIANT_MAP = Object.fromEntries(VARIANTS.map((v) => [v.id, v]));
const SUPPORTS = [
  { id: 'saddle', name: '명마 안장', owner: '일반', icon: 'saddle', desc: '이동 속도가 빨라진다' },
  { id: 'herb', name: '화타의 약초', owner: '화타의 것', icon: 'herb', desc: '최대 체력 증가와 회복' },
  { id: 'book', name: '손자병법', owner: '손무의 것', icon: 'book2', desc: '경험치 획득 증가' },
  { id: 'paljin', name: '팔진도', owner: '진법', icon: 'paljin', desc: '피격을 15% 확률로 흘린다' },
  { id: 'gourd', name: '표주박', owner: '술법사의 것', icon: 'gourd', desc: '경험치 자석 범위 증가' }
];
/* 장수 고유 기본 공격(D39). D51 변형 8종은 이 기본 공격 자체에 누적 중첩된다. */
const GENERALS = [
  { name: '관우', img: 'guanyu', base: { name: '청룡언월도', attack: '유도 참격', kind: 'homing', attr: '뇌', desc: '청룡이 적을 쫓아가는 유도 참격' }, passiveName: '청룡의 가호 · 무력97 통솔93', passiveEff: '약점 피해 +20% · 부장 관평(업적 해금)', passive: 'atk' },
  { name: '장비', img: 'zhangfei', base: { name: '장팔사모', attack: '도탄 창', kind: 'bounce', attr: '물리', desc: '적을 맞추면 튕겨 다른 적에게 가는 도탄 창' }, passiveName: '호통 · 무력98 통솔80', passiveEff: '적을 밀쳐낸다 · 부장 장포(업적 해금)', passive: 'knock' },
  { name: '손책', img: 'sunce', base: { name: '고정도', attack: '확률 폭발', kind: 'trail', attr: '화염', desc: '지나간 자리에 불꽃이 남는다' }, passiveName: '소패왕 · 무력92 통솔91', passiveEff: '화염 피해 +20% · 부장 주유(업적 해금)', passive: 'fire' },
  { name: '태사자', img: 'taishici', base: { name: '활', attack: '멀티샷', kind: 'fan', attr: '바람', desc: '7갈래 부채꼴 멀티샷' }, passiveName: '신궁 · 무력93 통솔76', passiveEff: '이동 속도 +12% · 부장 슬롯(업적 해금)', passive: 'spd' },
  { name: '장료', img: 'zhangliao', base: { name: '장료지제', attack: '직선 돌파/연타', kind: 'laser', attr: '냉기', desc: '곧게 뻗는 직선 돌파/연타' }, passiveName: '돌격 · 무력92 통솔94', passiveEff: '경험치 +15% · 부장 이전(업적 해금)', passive: 'exp' },
  { name: '서황', img: 'xuhuang', base: { name: '대부', attack: '부채꼴 베기', kind: 'boomerang', attr: '물리', desc: '돌아오는 도끼 부메랑' }, passiveName: '엄정 · 무력90 통솔88', passiveEff: '레벨업 시 체력 회복 · 부장 슬롯(업적 해금)', passive: 'heal' }
];
const BOSSES = { 5: { name: '정원지', hp: 26000 }, 10: { name: '배원소', hp: 62000 }, 15: { name: '장만성', hp: 118000 } };
// [v56] 성장 곡선: 첫 레벨업(Lv.2) 20~25초대 템포 — W1 보석 exp 1 · Lv.2 요구 10 (W1 10번째 보석에서 첫 레벨업, 실측 19~26초)
// 이후 요구량은 기존보다 20~40% 상향해 시작 직후 폭풍 업그레이드를 막는다 (W5 Lv.5 · W10 Lv.7~8 · W15 Lv.9~10)
const EXP_NEED = [10, 30, 54, 82, 114, 140, 160, 175, 185, 195, 205, 215, 225, 235, 245, 255];
// 웨이브별 난이도 곡선(W3~W15): 스폰 수 · 스폰 간격(초) · 일반몹 기본 HP
// [v52] 초반(W1~W6) 체력·밀도 상향: W1 880(기본공격 4방) · 20마리 · 0.38초 간격, W2 920 · 20마리 · 0.55초 간격
const WAVE_COUNT = [20, 20, 44, 48, 31, 54, 60, 64, 70, 46, 74, 78, 78, 78, 61];
const WAVE_INTERVAL = [0.38, 0.55, 0.38, 0.36, 0.35, 0.33, 0.31, 0.29, 0.27, 0.26, 0.25, 0.24, 0.23, 0.22, 0.21];
const ENEMY_HP = [880, 920, 980, 1060, 1120, 1280, 1490, 1570, 1660, 1650, 1950, 2340, 2500, 2670, 2900];
const ENTER_Y = 68;         // [v52] 적 상단(e.y-e.r)이 이 선(68px) 아래로 내려오면 즉시 피격·자동 타겟팅 (HUD 바로 아래)
const SPAWN_Y = -20;        // [v52] 적 스폰은 화면 밖 바로 위(y=-20) 기준 — 화면에 보이자마자 조준선(68px)으로 들어온다
const GEM_VY = 65;          // 경험치 보석 하강 속도 (배경 bg_mid 92px/s의 약 70%)
const LANE_COUNT = 5;       // 일반몹 고정 레인 수 (탕탕에이스식 수직 종스크롤 대열)
const SHOT_OFFSET_Y = 42;   // 관우 발사 시작점 앞쪽 오프셋 (캐릭터와 발사체 겹침 방지)
const ATTRS = ['뇌', '화염', '냉기', '바람', '물리'];
const SPRITE_SRC = {
  guanyu:       './assets/generals/guanyu_neo_front.webp',
  guanyuMove1:  './assets/generals/guanyu/guanyu_neo_walk1.webp',
  guanyuMove2:  './assets/generals/guanyu/guanyu_neo_walk2.webp',
  guanyuAttack: './assets/generals/guanyu/guanyu_neo_attack.webp',
  guanyuBack:   './assets/generals/guanyu/guanyu_neo_idle.webp',
  zhangfei:     './assets/generals/zhangfei_neo_front.webp',
  sunce:        './assets/generals/sunce_neo_front.webp',
  taishici:     './assets/generals/taishici_neo_front.webp',
  zhangliao:    './assets/generals/zhangliao_neo_front.webp',
  xuhuang:      './assets/generals/xuhuang_neo_front.webp',
  enemy:        './assets/enemies/hwanggeon_grunt/idle.webp',
  enemySpear:   './assets/enemies/hwanggeon_spear/idle.webp',
  enemyArcher:  './assets/enemies/hwanggeon_archer/idle.webp',
  enemyElite:   './assets/enemies/hwanggeon_elite/idle.webp',
  boss:         './assets/enemies/boss_jeongwonji/idle.webp',
  bossBaewonso: './assets/enemies/boss_baewonso/idle.webp',
  bossJangmanseong: './assets/enemies/boss_jangmanseong/idle.webp',
  bgFar:        './assets/parallax/bg_far.webp',
  bgMid:        './assets/parallax/bg_mid.webp',
  bgNear:       './assets/parallax/bg_near.webp',
  fxGuanyuSlash:'./assets/fx/fx_guanyu_slash.webp',
  fxMuzzle:'./assets/fx/fx_muzzle.webp',
  fxHitSpark:'./assets/fx/fx_hit_spark.webp',
  fxBulletImpact:'./assets/fx/fx_bullet_impact.webp',
  fxExplosionSmall:'./assets/fx/fx_explosion_small.webp',
  fxExplosionBig:'./assets/fx/fx_explosion_big.webp',
  fxTracer:'./assets/fx/fx_tracer.webp'
};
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

/* ---------------------- 저장 ---------------------- */
const SAVE_KEY = 'tangtang.v2.save';
try { if (new URLSearchParams(location.search).has('reset')) localStorage.removeItem(SAVE_KEY); } catch (e) { /* 저장소 없음 */ }
let SAVE = { gold: 12345, rice: 30, riceMax: 30, hero: 0, wins: 0, bestWave: 0, bgm: true, sfx: true, vib: false };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* 저장소 없음 */ }
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* 무시 */ } }

let heroIdx = Math.max(0, Math.min(GENERALS.length - 1, SAVE.hero | 0));

/* ---------------------- 공통 UI ---------------------- */
function toast(msg, ms = 1600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), ms);
}
function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
function starRow(n, total = 3) {
  let s = '';
  for (let i = 0; i < total; i++) s += i < n ? ICONS.star : ICONS.starOff;
  return s;
}
function iconOf(id) {
  const v = VARIANT_MAP[id]; if (v) return `<img src="${v.icon}" alt="${v.name}">`;
  const p = SUPPORTS.find((x) => x.id === id); if (p) return ICONS[p.icon] || '';
  return ICONS.gem;
}

/* ---------------------- 로비 ---------------------- */
function renderLobby() {
  const g = GENERALS[heroIdx];
  $('#goldTxt').textContent = fmt(SAVE.gold);
  $('#genName').textContent = g.name;
  $('#genStars').innerHTML = starRow(3);
  $('#genWeapon').textContent = g.base.name + ' · ' + g.base.attack + ' · ' + g.base.attr;
  $('#heroImg').src = SPRITE_SRC[g.img];
  $('#genPassiveName').textContent = g.passiveName;
  $('#genPassiveEff').textContent = g.passiveEff;
  $('#passiveIcon').innerHTML = `<img src="${SPRITE_SRC[g.img]}" alt="${g.name}">`;
  SAVE.hero = heroIdx; saveNow();
}
function cycleGen(dir) {
  heroIdx = (heroIdx + dir + GENERALS.length) % GENERALS.length;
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
function openSheet(kind) {
  const title = { shop: '상점', gear: '장비', hero: '장수', book: '도감' }[kind];
  $('#sheetTitle').textContent = title;
  const body = $('#sheetBody');
  if (kind === 'shop') {
    body.innerHTML = SHOP.map((s) => `
      <div class="listItem">
        <div class="liIcon">${ICONS[s.icon] || ''}</div>
        <div class="liBody"><b>${s.name}</b><span>${s.desc}</span></div>
        <button class="liBuy" data-buy="${s.id}" ${s.price == null ? 'disabled style="filter:grayscale(.6);cursor:default"' : ''}>${s.price == null ? '준비 중' : fmt(s.price) + '<small>금화</small>'}</button>
      </div>`).join('');
    $$('[data-buy]', body).forEach((btn) => btn.addEventListener('click', () => buy(btn.getAttribute('data-buy'))));
  } else if (kind === 'gear') {
    // [D51] 변형 보물 8종 — 주무기 중첩 기준 설명 + 새 WebP 아이콘
    body.innerHTML = VARIANTS.map((v) => {
      const t = attrTone[v.attr] || attrTone['물리'];
      const ex = v.excl.length && !v.desc.includes('제외') ? ' · 사용 불가: ' + v.excl.join('·') : '';
      return `<div class="listItem">
        <div class="liIcon"><img src="${v.icon}" alt="${v.name}"></div>
        <div class="liBody"><b>${v.name} [${v.tag}] <span style="font-size:11px;color:${t[1]}">${v.attr}</span></b>
        <span>${v.desc}${ex}</span></div>
      </div>`;
    }).join('');
  } else if (kind === 'hero') {
    body.innerHTML = '<div class="heroGrid">' + GENERALS.map((g, i) => {
      return `<div class="heroTile ${i === heroIdx ? 'sel' : ''}" data-hero="${i}">
        <img src="${SPRITE_SRC[g.img]}" alt="${g.name}">
        <b>${g.name}</b><span>${g.base.name} · ${g.base.attack}</span>
        ${i === heroIdx ? '<i class="tag">선택</i>' : ''}
      </div>`;
    }).join('') + '</div>';
    $$('[data-hero]', body).forEach((el) => el.addEventListener('click', () => {
      heroIdx = +el.getAttribute('data-hero');
      renderLobby(); openSheet('hero');
    }));
  } else {
    const foes = [
      { n: '황건적 병사', d: '184년, 머리에 노란 수건을 두른 농민군. 숫자로 밀어붙인다.', i: 'general' },
      { n: '황건적 궁병', d: '멀리서 화살을 쏜다. 붙으면 약하다.', i: 'swords' },
      { n: '황건적 방패병', d: '정면을 방패로 막는다. 뒤에서 때리면 통한다.', i: 'armor' },
      { n: '정원지', d: '5웨이브 보스. 184년 광종에서 맞서 싸운 황건적 장수.', i: 'skull' },
      { n: '배원소', d: '10웨이브 보스. 정원지와 함께 광종을 지켰다.', i: 'skull' },
      { n: '장만성', d: '15웨이브 보스. 제1장의 마지막 벽.', i: 'skull' }
    ];
    body.innerHTML = foes.map((f) => `<div class="listItem">
      <div class="liIcon">${ICONS[f.i]}</div>
      <div class="liBody"><b>${f.n}</b><span>${f.d}</span></div></div>`).join('');
  }
  $('#sheet').classList.remove('hidden');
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
const MAX_RIBBON = 6;       // 4) 호밍 참격 리본 트레일 포인트(12→6)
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
  DPR = Math.min(DPR_CAP, window.devicePixelRatio || 1);   // [v58] DPR 캡 1.5
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  _plx.far = _plx.mid = _plx.near = null;   // [v58] 화면 크기·DPR 확정 시 패럴랙스 타일 캐시 재생성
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
let _ac = null, _sfxAt = 0;
function playHitSfx(heavy) {
  if (!SAVE.sfx) return;
  const _now = performance.now();
  if (_now - _sfxAt < 26) return;   // 다중 중첩 폭주 시 타격음 스로틀
  _sfxAt = _now;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume();
    const o = _ac.createOscillator(), g = _ac.createGain();
    o.type = heavy ? 'sawtooth' : 'triangle';
    const now = _ac.currentTime;
    o.frequency.setValueAtTime(heavy ? 180 : 320, now);
    o.frequency.exponentialRampToValueAtTime(heavy ? 55 : 110, now + (heavy ? 0.09 : 0.045));
    g.gain.setValueAtTime(heavy ? 0.12 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.095 : 0.05));
    o.connect(g); g.connect(_ac.destination);
    o.start(now); o.stop(now + (heavy ? 0.1 : 0.055));
  } catch (e) {}
}
function triggerJuice(hitstopSec, shakePx, vibMs) {
  if (!S) return;
  if (hitstopSec > 0) S.hitstop = Math.max(S.hitstop || 0, hitstopSec);
  if (shakePx > 0) S.shake = Math.max(S.shake || 0, shakePx);
  if (vibMs > 0 && navigator.vibrate && SAVE.vib) navigator.vibrate(vibMs);
}
function newGame() {
  S = {
    t: 0, wave: 0, state: 'play',  startAt: performance.now(), firstDragMs: null, revived: false, kills: 0, gold: 0,
    hitstop: 0, shake: 0, firstLvAt: null,
    variants: {}, supports: [], enemies: [], bullets: [], ebullets: [], gems: [], trails: [], volleys: [], shocks: [],
    floats: [], particles: [], rings: [], vfx: [], box: null, boss: null, pending: 0, rouletteCount: 0, spawnLeft: 0, spawnT: 0, hurtCd: 0, spawnIdx: 0, rowSpeed: 0, atkCd: 0,
    player: { x: W / 2, y: H * .62, r: 15, hp: 1200, maxhp: 1200, speed: 250, level: 1, exp: 0, px: W / 2, py: H * .62, vx: 0, vy: 0, moveAmt: 0, hitT: 0, atkT: 0, atkPose: 0, walkT: 0, recoil: 0 }
  };
  /* 병량 소모 없음 */
  saveNow();
  if (GENERALS[heroIdx].passive === 'spd') S.player.speed *= 1.12;
  startWave(1);
  // QA용: ?wave=5 처럼 웨이브를 지정해 보스 화면을 바로 확인할 수 있다
  const qa = parseInt(new URLSearchParams(location.search).get('wave') || '0', 10);
  if (qa >= 1 && qa <= 15) { S.player.level = Math.min(16, qa + 2); startWave(qa); }
  renderSlots(); syncHUD();
  $('#lobby').classList.add('hidden');
  $('#battle').classList.remove('hidden');
  $('#dragHint').style.opacity = '1';
  hintShown = false;
}

function startWave(n) {
  S.wave = n; S.spawnT = 0; S.enemies = S.enemies.filter((e) => e.boss); S.ebullets = []; S.spawnIdx = 0; S.rowSpeed = 0;
  const boss = BOSSES[n];
  if (boss) {
    S.boss = {
      x: W / 2, y: 176, r: 30, hp: boss.hp, maxhp: boss.hp, name: boss.name,
      boss: true, speed: n === 15 ? 46 : 36, weak: ['뇌', '화염', '냉기'][n / 5 - 1], t: 0, seed: Math.random() * 9,
      wind: 0, windMax: 0, pattern: null, aimA: 0, cd: 2.2, ringN: n >= 15 ? 14 : n >= 10 ? 12 : 10, ringOff: Math.random() * Math.PI * 2
    };
    S.enemies.push(S.boss);
    S.spawnLeft = WAVE_COUNT[n - 1];
    if (n >= 10) showBanner();
  } else {
    S.boss = null;
    S.spawnLeft = WAVE_COUNT[n - 1];
  }
  if ([4, 8, 12].includes(n)) S.box = { x: rnd(60, W - 60), y: rnd(170, H * .6), r: 20 };
  else if (n >= 6 && n <= 14 && Math.random() < .14) S.box = { x: rnd(60, W - 60), y: rnd(170, H * .6), r: 20 };
  syncHUD();
}
function showBanner() {
  const b = $('#banner'); b.classList.remove('hidden');
  clearTimeout(showBanner._t); showBanner._t = setTimeout(() => b.classList.add('hidden'), 1400);
}

function waveSpawnInterval(w) {
  return WAVE_INTERVAL[Math.max(0, Math.min(WAVE_INTERVAL.length - 1, w - 1))];
}
function laneX(lane) {
  const pad = 46;
  return pad + (W - pad * 2) * (LANE_COUNT <= 1 ? 0 : lane / (LANE_COUNT - 1));
}
function spawnEnemy() {
  const w = S.wave;
  if (S.enemies.length > 60) return;
  const idx = S.spawnIdx++;
  const roll = Math.random();
  // W1부터 궁병이 섞여 들어와 초반 몹들도 원거리 공격을 한다 (W1~W2 첫 줄 가운데 칸은 궁병 보장)
  const archerRate = w <= 4 ? 0.16 : 0.28;
  let kind = roll < archerRate ? 'archer' : (w >= 5 && roll < 0.5 ? 'shield' : 'grunt');
  if (w <= 2 && idx < LANE_COUNT && idx === 2) kind = 'archer';
  // 돌 던지기: 궁병을 뺀 절반(idx 짝수)만, 화면 안에 들어온 뒤 5.5~8.5초 간격으로
  const thrower = kind !== 'archer' && idx % 2 === 0;
  // 웨이브별 기본 HP × 병종 보정 (W1~W2는 기본공격 4방 컷, 이후는 성장 곡선에 맞춰 완만하게 상승)
  const baseHp = ENEMY_HP[Math.max(0, Math.min(ENEMY_HP.length - 1, w - 1))];
  const hp = Math.round(baseHp * (kind === 'shield' ? 1.35 : kind === 'archer' ? .8 : 1));
  const j = idx % LANE_COUNT, row = Math.floor(idx / LANE_COUNT);
  const lane = row % 2 === 0 ? j : (LANE_COUNT - 1 - j);   // 고정 레인 대열(행마다 좌→우, 우→좌 교차)
  if (j === 0) S.rowSpeed = rnd(56, 80) + w * 3.0;
  const speed = S.rowSpeed || (rnd(56, 80) + w * 3.0);
  // [v52] 스폰은 화면 밖 바로 위(SPAWN_Y=-20)만 사용 — 행 정렬용 화면 밖 선행 스폰(최대 -180px) 제거.
  // 적이 화면에 보이자마자 조준선(ENTER_Y=68)으로 들어와 즉시 조준·발사된다.
  const y = SPAWN_Y;
  // [v52] 적 공격 텔레그래프 상태: wind(남은 예고 시간) · windMax · pattern · aimA(예고 시작 시점에 고정) · cd(다음 공격까지)
  S.enemies.push({
    x: laneX(lane), lane, y, r: kind === 'shield' ? 16 : 14,
    hp, maxhp: hp, speed, vy: speed, kind, hitT: 0, hitFlash: 0, vx: 0,
    weak: ATTRS[Math.floor(Math.random() * ATTRS.length)], t: 0, seed: rnd(0, 9), push: 0,
    thrower, wind: 0, windMax: 0, pattern: null, aimA: 0,
    cd: kind === 'archer' ? rnd(1.6, 2.3) : kind === 'shield' ? rnd(2.0, 3.0) : rnd(1.5, 3.0)
  });
}

function clampPlayer() {
  const p = S.player;
  p.x = Math.max(40, Math.min(W - 24, p.x));
  p.y = Math.max(108, Math.min(H - 60, p.y));
}

/* ---------- 무기 발사 ---------- */
// [v52] 진입선(y >= 68) 아래로 내려온 적만 피격·자동 타겟팅 대상 — 적이 화면에 보이자마자 조준·발사
function targetable(e) {
  return !!e.boss || (e.y - e.r) >= ENTER_Y;
}
/* [v52] 적 공격 예고: 예고 시작 시점에 고정한 조준선(aimA)으로 발사
   [v57] 일반 적(궁수·정예·졸병)은 예고선 없이 발사 0.3초 전 무기 끝 흰 섬광만, 보스 대형 공격만 얇은 빨간 예고선 */
function startEnemyWind(e, pattern, dur) {
  e.wind = dur; e.windMax = dur; e.pattern = pattern;
  const p = S.player;
  e.aimA = Math.atan2(p.y - e.y, p.x - e.x);
  if (e.boss) { e.ringN = S.wave >= 15 ? 14 : S.wave >= 10 ? 12 : 10; e.ringOff = Math.random() * Math.PI * 2; }
}
function fireEnemyPattern(e) {
  const shot = (ang, sp, r, dmg, kind) => S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r, dmg, kind, t: 0, trail: [] });
  const pat = e.pattern;
  if (pat === 'arrow') shot(e.aimA, 320, 9, 38, 'arrow');                    // 황건적 궁수: 붉은 화살
  else if (pat === 'rock') shot(e.aimA, 175, 10, 14, 'rock');                // 졸병 돌 던지기
  else if (pat === 'shock') {                                                // 황건적 정예: 3갈래 충격구
    for (const da of [-0.26, 0, 0.26]) shot(e.aimA + da, 165, 11, 32, 'shock');
  } else if (pat === 'boss') {                                               // 보스: 원형 충격구 + (W10~) 조준 3연발
    for (let i = 0; i < e.ringN; i++) shot(e.ringOff + i / e.ringN * Math.PI * 2, 150, 11, 38, 'orb');
    if (S.wave >= 10) for (let i = -1; i <= 1; i++) shot(e.aimA + i * .22, 225, 10, 38, 'orb');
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
  if (g === 'fire' && attr === '화염') m *= 1.2;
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
  // 의천검 공속 완화: 중첩당 0.82배, 최소 0.14초 (연사 폭주 방지)
  return Math.max(0.14, 0.46 * Math.pow(0.82, ui));
}
let _wallSide = 1;
const DIAG_OFFS_1 = [-Math.PI / 6, Math.PI / 6];   // [v58] 삼첨도 1중첩 ±30° (상수 재사용)
const DIAG_OFFS_2 = [-Math.PI / 3, Math.PI / 3];   // [v58] 삼첨도 2중첩 ±60°

function fireBasic() {
  const p = S.player;
  const bursts = 1 + vstack('bangcheon');   // 방천화극: 연속 발사 횟수 +1 (멀티샷)
  S.volleys = S.volleys || [];
  for (let k = 0; k < bursts; k++) {
    if (k === 0) fireVolley();
    else S.volleys.push({ t: k * 0.075 });
  }
  p.atkT = 1;
  p.atkPose = 0.18;   // 공격 포즈 유지 시간(초)
  p.recoil = 1;
}

function fireVolley() {
  const p = S.player, g = GENERALS[heroIdx], base = g.base;
  const ox = p.x, oy = p.y - SHOT_OFFSET_Y;   // 발사 시작점을 장수 앞쪽(y-42)으로 띄워 겹침 방지
  const tgt = nearest(p.x, p.y);
  const sp = 480;
  const aim = tgt ? Math.atan2(tgt.y - oy, tgt.x - ox) : -Math.PI / 2;
  let totalStacks = 0;   // [v58] Object.values() 배열 할당 제거
  for (let vi = 0; vi < VARIANTS.length; vi++) totalStacks += vstack(VARIANTS[vi].id);
  const nLines = 1 + vstack('jaung');      // 자웅일대검: 전방 평행 발사 줄 수 1→2→3→4
  const sam = vstack('samcheom');          // 삼첨도: 자웅 줄 수와 무관하게 좌우 사선 ±30°(2중첩 ±60°) 1발씩 덧셈
  const bursts = 1 + vstack('bangcheon');  // 방천화극: 연속 발사 횟수
  // 다중 발사·중첩 보정: 1발당 데미지 비율을 낮춰 전체 화력이 완만하게만 오르게 한다
  const lineMul = 1 / Math.sqrt(nLines);
  const diagMul = 0.62;
  const burstMul = 1 / (1 + 0.35 * (bursts - 1));
  const dmg = (220 + totalStacks * 22) * hurtMul(base.attr) * burstMul;
  const jp = vstack('jangpal');            // 장팔사모: 도탄
  const cg = vstack('cheonggang');         // 청강검: 관통
  const cs = vstack('chilseong');          // 칠성보도: 벽 반사
  const shock = vstack('cheongryong');     // 청룡언월도: 충격 파동
  const ui = vstack('uicheon');            // 의천검: 신속 연타
  const baseBounce = base.kind === 'bounce' ? 2 : 0;
  // [v58] 삼첨도 사선 각도는 상수 배열 DIAG_OFFS_1/2 재사용 (매 발사 배열 할당 제거)
  const perp = aim + Math.PI / 2;
  const spacing = 24;
  const maxVolleyBullets = 56;
  let made = 0;
  const pushShot = (ang, x, y, extra, mul) => {
    if (made >= maxVolleyBullets) return;
    const b = Object.assign({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 6, dmg: dmg * (mul === undefined ? 1 : mul),
      attr: base.attr, kind: base.kind, t: 0, rot: Math.random() * 6,
      pierceLeft: cg, pierceMax: cg,
      bounce: baseBounce + jp, bounceMax: baseBounce + jp,
      wallBounce: cs * 2, wallMax: cs * 2,
      shock, uicheon: ui, jaung: nLines > 1 ? nLines : 0, samcheom: sam,
      path: [], pathT: 0, hitSet: null
    }, extra || {});
    S.bullets.push(b); made++;
  };
  const fireLine = (ang, x, y, mul) => {
    switch (base.kind) {
      case 'homing':
        // 저속 출발 → 가속하며 회전·잔상 궤적을 남기고 적을 추적한다
        pushShot(ang, x, y, { homing: true, r: 8, sp: 320, accel: 1900, maxSp: 630, hist: [], spin: 20 }, mul);
        break;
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
    fireLine(ang, bx, by, lineMul);
    if (cs > 0) _wallSide = -_wallSide;
  }
  // 사선: 삼첨도 스택당 좌(-30°)·우(+30°) 각 1발씩만 추가 — 자웅일대검 줄 수와 곱해지지 않는다
  if (sam >= 1) { fireLine(aim + DIAG_OFFS_1[0], ox, oy, diagMul); fireLine(aim + DIAG_OFFS_1[1], ox, oy, diagMul); }
  if (sam >= 2) { fireLine(aim + DIAG_OFFS_2[0], ox, oy, diagMul); fireLine(aim + DIAG_OFFS_2[1], ox, oy, diagMul); }
  // 발사 연출
  spawnMuzzleFx(ox, oy, aim, base.attr);
  if (base.kind === 'trail') S.trails.push({ x: ox, y: oy, r: 28, t: 1.4, dmg: dmg * 0.55, attr: base.attr });
  if (ui >= 2) spawnMuzzleFx(ox + rnd(-5, 5), oy + rnd(-5, 5), aim, '화염');   // 의천검 중첩: 연속 사출 잔불
  if (S.bullets.length > 96) S.bullets.splice(0, S.bullets.length - 96);
}

/* ---------- 경험치/카드 ---------- */
function gainExp(n) {
  const mul = (S.supports.some((s) => s.id === 'book') ? 1.25 : 1) * (GENERALS[heroIdx].passive === 'exp' ? 1.15 : 1);
  S.player.exp += n * mul;
  while (S.player.level < 16 && S.player.exp >= EXP_NEED[S.player.level - 1]) {
    S.player.exp -= EXP_NEED[S.player.level - 1];
    S.player.level++;
    S.pending++;
    const heal = S.player.maxhp * (GENERALS[heroIdx].passive === 'heal' ? .12 : .08);
    S.player.hp = Math.min(S.player.maxhp, S.player.hp + heal);
  }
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
function pickCards(n) {
  const pool = cardPool(); const out = [];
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

/* ---------- 레벨업 3택 카드 (D51 변형: 새 WebP 아이콘 + 누적 중첩 설명) ---------- */
function cardHTML(c) {
  const d = c.def;
  const weak = currentWeak();
  const isVariant = c.type === 'variant' || c.type === 'variantUp';
  const cur = isVariant ? (S.variants[d.id] || 0) : 0;
  const nextStack = isVariant ? cur + 1 : (c.type === 'supupgrade' ? (d.stage || 1) + 1 : 1);
  const hitWeak = isVariant && d.attr && weak === d.attr;
  let cls = 'blue', badge = '', desc = '', stars = 1, art = '', nm = d.name, suffix = '';
  if (isVariant) {
    cls = c.type === 'variantUp' && nextStack >= 3 ? 'gold' : 'blue';
    stars = nextStack;
    const tone = attrTone[d.attr] || attrTone['물리'];
    badge = `<span class="badge attr" style="background:linear-gradient(${tone[0]},${tone[1]})">${d.attr}</span>`;
    badge += `<span class="badge sup">${d.tag}</span>`;
    badge += c.type === 'variantUp' ? `<span class="badge grow">중첩 ${cur}→${nextStack}</span>` : '<span class="badge grow">신규 변형</span>';
    if (hitWeak) badge += '<span class="badge weak">▲ 유리</span>';
    desc = d.desc;
    art = `<img src="${d.icon}" alt="${d.name}">`;
    suffix = `[${d.tag}]`;
  } else if (c.type === 'support') {
    cls = 'purple';
    badge = '<span class="badge sup">＋ 보조</span>';
    desc = d.owner + ' · ' + d.desc;
    art = ICONS[d.icon] || ICONS.gem;
  } else {
    cls = 'purple'; stars = nextStack;
    badge = '<span class="badge sup">＋ 보조 강화</span>';
    desc = d.name + ' ' + nextStack + '단계 · ' + d.desc;
    art = ICONS[d.icon] || ICONS.gem;
  }
  const st = [];
  for (let i = 0; i < 3; i++) st.push(i < Math.min(3, stars) ? ICONS.star : ICONS.starOff);
  return `<div class="card ${cls}" data-card>
    <div class="art">${art}</div>
    <div class="info">
      <div class="nm">${nm}${suffix ? ' <span style="font-size:14px;color:#7a4a00">' + suffix + '</span>' : ''}</div>
      <div class="badges">${badge}</div>
      <div class="desc">${desc}</div>
      <div class="starRow">${st.join('')}</div>
    </div>
  </div>`;
}
function showLevelUp() {
  if (S && S.firstLvAt === null) { S.firstLvAt = Number(S.t.toFixed(1)); }
  if (S) triggerJuice(0.05, 4, 15);
  S.state = 'levelup';
  const picks = pickCards(3);
  if (!picks.length) {   // 고를 것이 없으면 금화로 바꾼다
    S.gold += 400; SAVE.gold += 400; saveNow();
    S.state = 'play';
    return;
  }
  const box = $('#levelCards');
  box.innerHTML = picks.map(cardHTML).join('');
  $$('[data-card]', box).forEach((el, i) => el.addEventListener('click', () => {
    applyCard(picks[i]);
    $('#levelup').classList.add('hidden');
    if (S.pending > 0) { S.pending--; showLevelUp(); }
    else S.state = 'play';
  }));
  $('#levelup').classList.remove('hidden');
}

/* =========================================================
   보급 룰렛
   ========================================================= */
const ROULETTE_POOL = [
  ...VARIANTS.map((v) => ({ kind: 'variant', def: v, label: v.name, icon: v.icon, img: true, tone: v.tone })),
  ...SUPPORTS.map((s) => ({ kind: 'support', def: s, label: s.name, icon: s.icon, tone: 'purple' })),
  { kind: 'gold', amount: 2000, label: '2,000', icon: 'coin', tone: 'gold' },
  { kind: 'gold', amount: 5000, label: '5,000', icon: 'coin', tone: 'gold' },
  { kind: 'gold', amount: 10000, label: '10,000', icon: 'coin', tone: 'gold' }
];
function openRoulette() {
  S.state = 'roulette';
  const gridEl = $('#wheelGrid');
  // 4x4 격자, 가운데 2x2는 다이얼
  const order = [1, 2, 3, 4, 5, 8, 9, 12, 13, 14, 15, 16];
  const bag = ROULETTE_POOL.slice();
  const picked = [];
  while (picked.length < 12 && bag.length) picked.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
  let html = '';
  for (let i = 0; i < 16; i++) {
    if (!order.includes(i + 1)) continue;
    const it = picked[order.indexOf(i + 1) % picked.length];
    const ic = it.img ? `<img src="${it.icon}" alt="">` : (ICONS[it.icon] || '');
    html += `<div class="wcell ${it.tone}" data-cell><div class="wcellArt">${ic}</div><span>${it.label}</span></div>`;
  }
  html += `<div class="dial"><div class="dialGlow"></div><div class="dialRow g">1칸</div><div class="dialRow b">3칸</div><div class="dialRow p">5칸</div></div>`;
  gridEl.innerHTML = html;
  $('#rouletteMsg').textContent = '';
  const btn = $('#rouletteBtn');
  btn.disabled = false; btn.textContent = '보급 받기!';
  btn.onclick = () => spinRoulette(picked, btn);
  $('#rouletteClose').onclick = () => closeRoulette();
  $('#roulette').classList.remove('hidden');
}
function closeRoulette() {
  $('#roulette').classList.add('hidden');
  S.state = 'play';
}
function spinRoulette(picked, btn) {
  btn.disabled = true;
  const cells = $$('[data-cell]', $('#wheelGrid'));
  const total = 30 + Math.floor(Math.random() * 12);
  let step = 0;
  const tick = () => {
    cells.forEach((c) => c.classList.remove('lit'));
    cells[step % 12].classList.add('lit');
    step++;
    if (step >= total) { finishSpin(cells, (step - 1) % 12, btn); return; }
    const p = step / total;
    setTimeout(tick, 34 + Math.pow(p, 2.4) * 190);
  };
  setTimeout(tick, 40);
  function finishSpin(cells, idx, btn) {
    const roll = Math.random();
    const count = S.rouletteCount === 0 ? 1 : (roll < .06 ? 5 : roll < .28 ? 3 : 1);
    S.rouletteCount++;
    const got = [];
    for (let i = 0; i < count; i++) {
      const it = ROULETTE_POOL[Math.floor(Math.random() * ROULETTE_POOL.length)];
      got.push(awardItem(it));
    }
    saveNow();
    $('#rouletteMsg').textContent = count + '칸 획득! ' + got.join(' · ');
    cells[idx].classList.add('lit');
    btn.disabled = false; btn.textContent = '확인';
    btn.onclick = () => closeRoulette();
    if (navigator.vibrate && SAVE.vib) navigator.vibrate(30);
  }
}

/* 룰렛 보상 지급 — 이미 가진 것은 강화로 바꾼다 */
function awardItem(it) {
  if (it.kind === 'gold') { S.gold += it.amount; SAVE.gold += it.amount; return '금화 ' + fmt(it.amount); }
  if (it.kind === 'variant') {
    const v = it.def;
    if (v.excl.includes(GENERALS[heroIdx].name)) { S.gold += 800; SAVE.gold += 800; return '금화 800'; }
    const cur = S.variants[v.id] || 0;
    if (cur > 0) {
      if (cur < v.max) { S.variants[v.id] = cur + 1; renderSlots(); syncHUD(); return v.name + ' 중첩 ' + (cur + 1); }
      S.gold += 800; SAVE.gold += 800; return '금화 800';
    }
    if (variantCount() < VARIANT_MAX_SLOTS) {
      S.variants[v.id] = 1; renderSlots(); syncHUD(); return v.name;
    }
    S.gold += 800; SAVE.gold += 800; return '금화 800';
  }
  const have = S.supports.find((s) => s.id === it.def.id);
  if (have) {
    if ((have.stage || 1) < 5) { have.stage = (have.stage || 1) + 1; renderSlots(); return have.name + ' ' + have.stage + '단계'; }
    S.gold += 600; SAVE.gold += 600; return '금화 600';
  }
  if (S.supports.length < 4) {
    S.supports.push({ ...it.def, stage: 1 });
    if (it.def.id === 'herb') { S.player.maxhp += 260; S.player.hp += 260; }
    if (it.def.id === 'saddle') S.player.speed += 32;
    renderSlots(); syncHUD(); return it.def.name;
  }
  S.gold += 600; SAVE.gold += 600; return '금화 600';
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
  const sec = Math.floor(S.t);
  $('#hudTime').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  const pct = Math.max(0, p.hp / p.maxhp);
  $('#hpFill').style.width = (pct * 100).toFixed(1) + '%';
  $('#hpFill').style.background = pct > .5 ? '#46C94F' : pct > .25 ? '#FFD93D' : '#FF6B6B';
  $('#hpNum').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxhp);
  const need = p.level <= 16 ? EXP_NEED[p.level - 1] : 1;
  $('#expFill').style.width = Math.min(100, (p.exp / need) * 100).toFixed(1) + '%';
  $('#expNum').textContent = Math.floor(p.exp) + '/' + need;
  const br = $('#bossRow');
  if (S.boss) {
    br.classList.remove('hidden');
    $('#bossName').textContent = S.boss.name;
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
  let html = '<div class="slotRow"><span class="slotTag">고유</span>';
  html += `<div class="slot t1" title="${g.base.name} · ${g.base.attack}"><img src="${SPRITE_SRC[g.img]}" alt=""></div>`;
  html += '<span class="slotGap"></span><span class="slotTag supTag">변형</span>';
  const order = VARIANTS.map((v) => v.id).filter((id) => (S.variants[id] || 0) > 0);
  for (let i = 0; i < Math.max(5, order.length); i++) {
    const id = order[i], n = id ? S.variants[id] : 0;
    html += id
      ? `<div class="slot ${tierClass(n)}" title="${VARIANT_MAP[id].name} ×${n}"><img src="${VARIANT_MAP[id].icon}" alt=""><span class="stg">×${n}</span></div>`
      : `<div class="slot empty">${ICONS.plus}</div>`;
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
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 28);
  if (S.hitstop > 0) { S.hitstop = Math.max(0, S.hitstop - dt); return; }
  const p = S.player;
  const scale = 1;
  const edt = dt * scale;
  S.t += edt;
  if (dt > 0) {
    const ivx = (p.x - p.px) / dt, ivy = (p.y - p.py) / dt;
    p.vx += (ivx - p.vx) * Math.min(1, dt * 10);
    p.vy += (ivy - p.vy) * Math.min(1, dt * 10);
    const sp = Math.hypot(p.vx, p.vy);
    p.moveAmt += (Math.min(1, sp / 260) - p.moveAmt) * Math.min(1, dt * 8);
    p.px = p.x; p.py = p.y;
  }
  p.hitT = Math.max(0, p.hitT - dt * 5);
  p.atkT = Math.max(0, p.atkT - dt * 6);
  p.atkPose = Math.max(0, (p.atkPose || 0) - dt);
  p.recoil = Math.max(0, (p.recoil || 0) - dt * 9);
  if (p.moveAmt > 0.12) p.walkT = (p.walkT || 0) + dt;   // 이동 중에만 걷기 1↔2 교차
  S.hurtCd = Math.max(0, (S.hurtCd || 0) - dt);

  if (S.spawnLeft > 0) {
    S.spawnT -= edt;
    if (S.spawnT <= 0) { spawnEnemy(); S.spawnLeft--; S.spawnT = waveSpawnInterval(S.wave); }
  }
  // [D51] 기본 공격 1개 + 변형 8종 누적 중첩 (의천검이 공격 간격을 줄인다)
  S.atkCd = (S.atkCd || 0) - dt;
  if (S.atkCd <= 0) { fireBasic(); S.atkCd = attackInterval(); }
  if (S.volleys && S.volleys.length) {
    let ready = 0;
    for (let i = 0; i < S.volleys.length; i++) { const v = S.volleys[i]; v.t -= dt; if (v.t <= 0) ready++; }
    if (ready > 0) {
      pruneArr(S.volleys, (v) => v.t > 0);   // [v58] in-place 정리
      for (let i = 0; i < ready; i++) fireVolley();   // 방천화극: 연속 발사(멀티샷)
    }
  }
  // 탄
  for (const b of S.bullets) {
    b.t += dt;
    if (b.homing) {
      const t = nearest(b.x, b.y);
      if (t) {
        const a = Math.atan2(t.y - b.y, t.x - b.x), ca = Math.atan2(b.vy, b.vx);
        let da = a - ca; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const na = ca + Math.max(-5.2 * dt, Math.min(5.2 * dt, da)), sp = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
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
      // 잔상 궤적(리본)용 최근 위치 기록 + 회전하는 참격의 잔상(에코)
      if (!b.hist) b.hist = [];
      b.hist.push({ x: b.x, y: b.y });
      if (b.hist.length > MAX_RIBBON) b.hist.shift();   // [v58] 리본 트레일 포인트 12→6
      b.echoT = (b.echoT || 0) - dt;
      if (b.echoT <= 0) {
        b.echoT = 0.09;
        // 탄이 많이 겹칠 때는 잔상 에코를 생략해 화면 밝기·부하를 줄인다
        if (S.bullets.length <= 28) {
          addVfx({ type: 'echo', x: b.x, y: b.y, rot: Math.atan2(b.vy, b.vx) + Math.PI / 2 + b.t * (b.spin || 20), size: (36 + 10 * Math.min(1, b.t / 0.16)) * (b.scale || 1), t: 0, dur: 0.14 });
        }
      }
    }
  }
  // [D51 칠성보도] 좌우 화면 경계에서 반사 (상하 반사 없음)
  for (const b of S.bullets) {
    if (b.wallBounce > 0) {
      if (b.x < 10) { b.x = 10; b.vx = Math.abs(b.vx); b.wallBounce--; b.path.push({ x: 10, y: b.y }); spawnWallFx(10, b.y); }
      else if (b.x > W - 10) { b.x = W - 10; b.vx = -Math.abs(b.vx); b.wallBounce--; b.path.push({ x: W - 10, y: b.y }); spawnWallFx(W - 10, b.y); }
    }
  }
  pruneArr(S.bullets, (b) => b.x > -40 && b.x < W + 40 && b.y > (b.wallBounce > 0 ? -H * 0.5 : -60) && b.y < H + 40 && (!b.life || b.t < b.life));
  // 화염 잔상 (진입선 아래로 내려온 적만 피격)
  for (const tr of S.trails) {
    tr.t -= dt;
    for (const e of S.enemies) if (targetable(e) && Math.hypot(e.x - tr.x, e.y - tr.y) < e.r + tr.r) e.hp -= tr.dmg * dt;
  }
  pruneArr(S.trails, (t) => t.t > 0);
  // 적
  for (const e of S.enemies) {
    e.t += edt;
    e.hitT = Math.max(0, (e.hitT || 0) - edt * 5);
    e.hitFlash = Math.max(0, (e.hitFlash || 0) - edt * 9);
    if (e.push) { e.y += e.push * edt; e.push *= 0.92; }
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    // [v52] 발사 전 예고(텔레그래프) 중에는 멈춰서 조준한다 — 예고를 보고 피할 틈을 준다
    if (e.wind > 0) {
      e.wind -= edt;
      e.vx = 0;
      if (e.wind <= 0) {
        e.wind = 0;
        fireEnemyPattern(e);
        e.cd = e.boss ? 2.1 : e.kind === 'archer' ? rnd(1.8, 2.6) : e.kind === 'shield' ? rnd(4.2, 5.6) : rnd(5.5, 8.5);
      }
    } else if (e.boss) {
      const stop = e.kind === 'archer' ? 250 : 0;
      if (Math.hypot(p.x - e.x, p.y - e.y) > stop + e.r) { e.vx = Math.cos(a) * e.speed; e.x += e.vx * edt; e.y += Math.sin(a) * e.speed * edt; } else e.vx = 0;
    } else {
      // 탕탕에이스식 수직 종스크롤: 플레이어 X를 추적하지 않고 고정 레인에서 위→아래로만 하강 (vx = 0, vy > 0)
      e.vx = 0; e.vy = e.speed;
      e.y += e.vy * edt;
      if (e.y > H + 40) { e.y = SPAWN_Y; e.hitT = 0; e.hitFlash = 0; e.wind = 0; e.pattern = null; }   // 화면 아래로 빠지면 같은 레인 위쪽(SPAWN_Y)에서 재진입
    }
    // [v57] 적 공격 예고 시작: 궁수·정예 방패병·졸병 돌 = 0.3초(무기 끝 흰 섬광) · 보스 = 0.9초(조준 공격만 얇은 빨간 예고선)
    if (e.wind <= 0) {
      if (e.boss) {
        if (targetable(e)) { e.cd -= edt; if (e.cd <= 0) startEnemyWind(e, 'boss', 0.9); }
      } else if (targetable(e)) {
        e.cd -= edt;
        if (e.cd <= 0) {
          if (e.kind === 'archer') startEnemyWind(e, 'arrow', 0.3);
          else if (e.kind === 'shield') startEnemyWind(e, 'shock', 0.3);
          else if (e.thrower && e.y >= 130) startEnemyWind(e, 'rock', 0.3);
          else e.cd = 0.4;
        }
      }
    }
    if (targetable(e) && Math.hypot(p.x - e.x, p.y - e.y) < p.r + e.r && S.hurtCd <= 0) { hurt(36); S.hurtCd = 0.6; }
  }
  // 적끼리 밀어내기 — 한 점에 겹쳐 쌓이지 않게 한다
  for (let i = 0; i < S.enemies.length; i++) {
    const a = S.enemies[i];
    if (a.boss) continue;
    for (let j = i + 1; j < S.enemies.length; j++) {
      const b = S.enemies[j];
      if (b.boss) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = (a.r + b.r) * 1.25;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
      }
    }
    a.x = Math.max(30, Math.min(W - 30, a.x));
  }
  // 적 탄 (꼬리 잔상 기록 + 피격 판정)
  for (const b of S.ebullets) {
    b.t = (b.t || 0) + edt;
    b.x += b.vx * edt; b.y += b.vy * edt;
    if (!b.trail) b.trail = [];
    b.trailT = (b.trailT || 0) + edt;
    if (b.trailT >= 0.034) { b.trailT = 0; b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 6) b.trail.shift(); }
    if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r && S.hurtCd <= 0) { hurt(b.dmg || 38); S.hurtCd = 0.45; b.dead = true; }
  }
  pruneArr(S.ebullets, (b) => !b.dead && b.x > -60 && b.x < W + 60 && b.y < H + 40 && b.y > -40);
  if (S.ebullets.length > 48) S.ebullets.splice(0, S.ebullets.length - 48);

  // [v52] 충돌 (진입선 ENTER_Y=68 아래로 내려온 적만 피격)
  for (const b of S.bullets) {
    if (b.dead) continue;
    for (const e of S.enemies) {
      if (!targetable(e)) continue;
      if (b.hitSet && b.hitSet.has(e)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) >= b.r + e.r) continue;
      let dmg = b.dmg;
      const isWeak = !!(b.attr && b.attr === e.weak);
      if (isWeak) dmg *= 1.6;
      if (e.kind === 'shield' && b.y > e.y) dmg *= .35;
      e.hp -= dmg; e.hitT = 1; e.hitFlash = 1;
      // 타격감: 짧은 뒤로 밀림(넉백 y -= 10~14) + 흰 번쩍임 + 타격 파편
      if (!e.boss) {
        e.y = Math.max(ENTER_Y + e.r, e.y - rnd(10, 14));
        e.x = Math.max(30, Math.min(W - 30, e.x));
      }
      const isHeavy = !!e.boss || e.kind === 'shield';
      const hitAng = Math.atan2(b.vy, b.vx);
      spawnHitFx(e.x, e.y, e.r, b.attr, hitAng, isHeavy, isWeak);
      spawnHitParticles(e.x, e.y, e.r, b.attr, hitAng);
      playHitSfx(isHeavy);
      if (isHeavy) triggerJuice(0.035, e.boss ? 4 : 2.5, 15);
      else if (b.kind === 'homing') triggerJuice(0, 1.6, 0);
      addFloat(e.x, e.y - e.r - 6, '-' + Math.round(dmg), isWeak ? '#ffe066' : '#ffffff');
      if (GENERALS[heroIdx].passive === 'knock') e.push = 60;
      // [D51 청룡언월도] 적 명중 시 주변 범위 폭발 파동 추가
      if (b.shock > 0) spawnShockwave(e.x, e.y, b.shock, b.dmg, b.attr);
      if (!b.hitSet) b.hitSet = new Set();
      b.hitSet.add(e);
      // [D51 장팔사모/장비 기본] 적 명중 시 옆 적으로 튕김 (중첩 시 튕김 횟수↑)
      if (b.bounce > 0) {
        const next = pickBounceTarget(b, e);
        if (next) {
          const a = Math.atan2(next.y - b.y, next.x - b.x);
          const spd = Math.max(430, Math.min(540, Math.hypot(b.vx, b.vy)));
          b.vx = Math.cos(a) * spd; b.vy = Math.sin(a) * spd;
          b.bounce--;
          b.path.push({ x: b.x, y: b.y });   // 꺾임 궤적 꼭짓점
          spawnHitFx(b.x, b.y, 8, '#ffb020', a, false, false);
          continue;   // 관통도 함께 있으면 뒤 적까지 계속
        }
        b.bounce = 0;
        // 1:1 보스전 보정(D41): 튈 대상이 없으면 보스에게 최소 1회 추가 타격
        if (S.boss && e === S.boss && b.idx === undefined) {
          const extra = b.dmg * 0.5;
          e.hp -= extra; addFloat(e.x, e.y - e.r - 24, '-' + Math.round(extra), '#ffd93d');
        }
      }
      // [D51 청강검] 적을 뚫고 뒤 적까지 관통
      if (b.pierceLeft > 0) { b.pierceLeft--; b.r = Math.max(5, b.r - 0.4); continue; }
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
    S.kills++;
    S.gems.push({ x: e.x, y: Math.max(ENTER_Y, e.y), vy: GEM_VY, v: e.boss ? 40 : 1, t: 0 });   // [v52] 보석 exp 1 (W1 2→1) — 첫 레벨업 20~25초대 템포
    spawnDeathFx(e.x, e.y, e.r, !!e.boss, e.kind);   // 묵직한 폭발(Leira) + 충격파 링 + 파편
    if (e.boss) {
      S.boss = null;
      S.gold += 500;
      if (S.wave === 15) { endGame(true); return; }
    }
  }
  S.enemies.length = aliveN;

  // 경험치 보석: 위→아래로 천천히 하강(GEM_VY=65px/s), 자석 범위 진입 시 흡수, 좌우 이동으로 직접 줍기, 화면 아래로 벗어나면 정리
  const magnet = S.supports.some((s) => s.id === 'gourd') ? 260 : 185;
  let gemN = 0;   // [v58] in-place 정리
  for (let i = 0; i < S.gems.length; i++) {
    const g = S.gems[i];
    g.t = (g.t || 0) + dt;
    const d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d < magnet) {
      const k = Math.min(1, dt * 8);
      g.x += (p.x - g.x) * k; g.y += (p.y - g.y) * k;
    } else {
      g.y += GEM_VY * dt;
    }
    if (d < 26) { gainExp(g.v); continue; }   // 흡수(제거)
    if (g.y < H + 20) S.gems[gemN++] = g;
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
    S.box = null; openRoulette(); return;
  }
  // 레벨업
  if (S.pending > 0 && S.state === 'play') { S.pending--; showLevelUp(); return; }
  // 웨이브 진행
  if (S.spawnLeft <= 0 && S.enemies.length === 0) {
    if (S.wave >= 15) endGame(true);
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
  S.vfx.push(v);
}
function addParticle(pt) {
  if (!S) return;
  if (S.particles.length >= MAX_PARTICLES) S.particles.shift();   // [v58] 파티클 상한 60개
  S.particles.push(pt);
}
/* ---------- 타격 파편 · 처치 터짐 이펙트 ---------- */
const ATTR_TONES = { '뇌': '#ffe066', '화염': '#ff9a4d', '냉기': '#9fe4ff', '바람': '#9ff0c8', '물리': '#fff6d8' };
/* ---------- 연출 스폰: 머즐 플래시 · 피격 스파크 · 폭발 ---------- */
function spawnMuzzleFx(x, y, ang, attr) {
  const tone = ATTR_TONES[attr] || '#ffe066';
  const d = FX_DEFS.muzzle;
  addVfx({ type: 'sprite', def: d, x, y, t: 0, dur: d.dur, scale: 0.5, rot: ang });
  addVfx({ type: 'glow', x, y, r: 28, color: tone, t: 0, dur: 0.14 });
  addVfx({ type: 'glow', x: x + Math.cos(ang) * 14, y: y + Math.sin(ang) * 14, r: 14, color: '#ffffff', t: 0, dur: 0.08 });
}
function spawnHitFx(x, y, r, attr, ang, isHeavy, isWeak) {
  const tone = ATTR_TONES[attr] || '#fff6d8';
  const d = FX_DEFS.hitSpark;
  addVfx({ type: 'sprite', def: d, x, y, t: 0, dur: d.dur, scale: (isHeavy ? 0.92 : 0.72) * (r >= 16 ? 1.1 : 1), rot: ang, flip: Math.random() < 0.5 });
  if (isHeavy || isWeak) {
    const b = FX_DEFS.bulletImpact;
    addVfx({ type: 'sprite', def: b, x, y, t: 0, dur: b.dur, scale: isWeak ? 0.86 : 0.72, rot: ang });
  }
  addVfx({ type: 'glow', x, y, r: isWeak ? 30 : 20, color: tone, t: 0, dur: 0.12 });
}
function spawnHitParticles(x, y, r, attr, ang) {
  const col = ATTR_TONES[attr] || '#fff6d8';
  const back = (ang === undefined) ? 0 : ang + Math.PI;   // 탄이 맞은 반대쪽으로 파편이 튄다
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2, sp = rnd(70, 210);
    const life = rnd(.18, .34);
    const bk = rnd(40, 130);
    addParticle({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: Math.cos(a) * sp + Math.cos(back) * bk, vy: Math.sin(a) * sp + Math.sin(back) * bk - 30, grav: 420, size: rnd(2.4, 4.6), color: i % 3 === 0 ? '#ffffff' : col, t: life, maxT: life });
  }
}
/* [D51] 도탄 대상 선택: 아직 맞지 않은 가장 가까운 적 */
function pickBounceTarget(b, e) {
  let best = null, bd = Infinity;
  for (const x of S.enemies) {
    if (x === e || !targetable(x) || x.hp <= 0) continue;
    if (b.hitSet && b.hitSet.has(x)) continue;
    const d = (x.x - b.x) ** 2 + (x.y - b.y) ** 2;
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
    const dd = dmg * (0.30 + 0.12 * stack);
    e.hp -= dd; e.hitT = Math.max(e.hitT || 0, 0.6); e.hitFlash = 1;
    if (!e.boss) e.y = Math.max(ENTER_Y + e.r, e.y - rnd(4, 8));
    addFloat(e.x, e.y - e.r - 14, '-' + Math.round(dd), '#9ff0c8');
  }
  if (!dup) spawnHitFx(x, y, 20, '뇌', 0, true, false);
  triggerJuice(0, 0, 0);
}
/* [D51 칠성보도] 좌우 벽 반사 스파크 */
function spawnWallFx(x, y) {
  for (let i = 0; i < 6; i++) {
    const a = rnd(-Math.PI, Math.PI), sp = rnd(60, 180);
    addParticle({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 120, size: rnd(2, 3.6), color: '#9fe4ff', t: .25, maxT: .25 });
  }
  addVfx({ type: 'glow', x, y, r: 26, color: '#7bd0ff', t: 0, dur: 0.16 });
}
function spawnDeathFx(x, y, r, boss, kind) {
  if (boss) {
    const d = FX_DEFS.explosionBig;
    addVfx({ type: 'sprite', def: d, x, y: y + r * 0.4, t: 0, dur: d.dur, scale: 1.55 });
    addVfx({ type: 'glow', x, y, r: 120, color: '#ffe066', t: 0, dur: 0.36 });
    triggerJuice(0.07, 7, 80);
  } else {
    const d = FX_DEFS.explosionSmall;
    addVfx({ type: 'sprite', def: d, x, y: y + r * 0.25, t: 0, dur: d.dur, scale: kind === 'shield' ? 0.8 : 0.7 });
    addVfx({ type: 'glow', x, y, r: 32, color: '#ffd27a', t: 0, dur: 0.16 });
  }
  S.rings.push({ x, y, r0: r * 0.5, r1: boss ? 94 : 44, t: 0, life: boss ? 0.36 : 0.26 });
  const n = boss ? 16 : 7;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = rnd(90, 270);
    const life = rnd(.22, .42);
    addParticle({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, grav: 460, size: rnd(2.6, 5.2), color: i % 3 === 0 ? '#fff2b0' : '#ffffff', t: life, maxT: life });
  }
}
function hurt(n) {
  const p = S.player;
  p.hitT = 1; triggerJuice(0.04, 5, 15);
  if (S.supports.some((s) => s.id === 'paljin') && Math.random() < .15) return;
  p.hp -= n;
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
function sprTrail() { return _sprTrail || (_sprTrail = makeGlowSprite(48, [[0, 'rgba(255,240,170,.9)'], [.5, 'rgba(255,150,40,.55)'], [1, 'rgba(220,60,10,0)']])); }
function sprAura() { return _sprAura || (_sprAura = makeGlowSprite(64, [[0, 'rgba(255,217,61,.55)'], [.6, 'rgba(255,217,61,.22)'], [1, 'rgba(255,217,61,0)']])); }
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
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (!S) return;
  // 탄이 많이 떠 있을 때(다중 발사·중첩 폭주)는 발광·잔상·궤적 연출을 자동으로 옅게 해
  // 적·배경이 묻히지 않고 화면이 하얗게 타지 않도록 한다.
  _visD = S.bullets.length > 20 ? Math.max(0.4, 20 / S.bullets.length) : 1;
  ctx.save();
  if (S.shake > 0) {
    ctx.translate((Math.random() - 0.5) * S.shake * 2, (Math.random() - 0.5) * S.shake * 2);
  }
  const hasFar = drawParallaxLayer('far', IMG.bgFar, 14);
  const hasMid = drawParallaxLayer('mid', IMG.bgMid, 92);
  if (!hasMid && !hasFar) {
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    drawFieldDecor();
  }
  // 사이드 구조물(목책·깃발·풀숲)은 적·보석·플레이어·투사체보다 아래(배경 레이어)에 깐다 — 몹 위에 떠 보이지 않게
  drawParallaxLayer('near', IMG.bgNear, 128);
  drawSpeedLines();
  const p = S.player;

  // 화염 잔상 ([v58] 캐시 스프라이트 — 매 프레임 createRadialGradient 제거)
  if (S.trails.length) {
    const spT = sprTrail();
    for (const tr of S.trails) {
      const a = Math.max(0, tr.t / 1.6);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(spT, tr.x - tr.r, tr.y - tr.r, tr.r * 2, tr.r * 2);
    }
    ctx.globalAlpha = 1;
  }
  // 경험치 보석 ([v58] shadowBlur 제거 → 캐시 발광 스프라이트 반투명 1겹)
  if (S.gems.length) {
    const gemGlow = sprGemGlow();
    for (const g of S.gems) {
      const s = g.v > 5 ? 11 : 7;
      const gr = s * 2.1;
      ctx.save(); ctx.translate(g.x, g.y);
      ctx.drawImage(gemGlow, -gr, -gr, gr * 2, gr * 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#7bf79a'; ctx.strokeStyle = '#0f7a34'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.rect(-s / 2, -s / 2, s, s); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  // 보급 상자
  if (S.box) {
    const b = { x: S.box.x, y: S.box.y };
    ctx.save(); ctx.translate(b.x, b.y);
    const bob = Math.sin(S.t * 4) * 3;
    // [v58] shadowBlur 제거 → 캐시 발광 스프라이트 반투명 1겹
    ctx.drawImage(sprGlow('#ffd250'), -46, -46 + bob, 92, 92);
    ctx.fillStyle = '#b5713a'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-20, -16 + bob, 40, 32, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.roundRect(-6, -8 + bob, 12, 12, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // 적
  for (const e of S.enemies) {
    const isBoss = !!e.boss;
    const size = isBoss ? 110 : (e.kind === 'shield' ? 58 : 54);   // 일반몹을 살짝 키워 타격감 강화
    const img = isBoss ? (S.wave >= 15 ? IMG.bossJangmanseong : S.wave >= 10 ? IMG.bossBaewonso : IMG.boss) : (e.kind === 'archer' ? IMG.enemyArcher : e.kind === 'shield' ? IMG.enemyElite : IMG.enemy);
    const step = Math.sin(S.t * (isBoss ? 5 : 9) + (e.seed || 0));
    const bob = -Math.abs(step) * (isBoss ? 3 : 4);
    const tilt = step * (isBoss ? .035 : .07) + Math.max(-.08, Math.min(.08, (e.vx || 0) * .0006));
    const hit = e.hitT || 0;
    const elastic = 1 + Math.sin(hit * Math.PI) * .2;
    // 짙은 타원형 바닥 그림자(바깥 옅은 확산 + 안쪽 진한 그림자)
    ctx.save();
    ctx.fillStyle = '#120a03';
    ctx.globalAlpha = .22;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 1.0, e.r * 1.35, e.r * .48, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = .42;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 1.0, e.r * .95, e.r * .32, 0, 0, 7); ctx.fill();
    ctx.restore();
    if (img.complete && img.naturalWidth) {
      ctx.save();
      ctx.translate(e.x, e.y + bob);
      ctx.rotate(tilt);
      ctx.scale(elastic, 1 / Math.sqrt(elastic));
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      if ((e.hitFlash || 0) > 0.02) {
        // 타격 순간 흰 번쩍임(hitFlash) — 연타로 적이 하얗게 날아가지 않도록 옅게만
        const f = Math.min(1, e.hitFlash);
        ctx.globalAlpha = 0.42 * f;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, size * 0.44, 0, 7); ctx.fill();
        ctx.globalAlpha = 0.55 * f;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, size * 0.5, 0, 7); ctx.stroke();
      }
      ctx.restore();
    } else { ctx.fillStyle = '#FFD93D'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill(); }
    if (e.kind === 'shield') {
      ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x + 15, e.y + 4, 11, -1.2, 1.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (e.hp < e.maxhp) {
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
  // 처치 터짐 링(흰 원) — [v58] shadowBlur 제거 → 반투명 넓은 흰 테두리 1겹으로 발광 대체
  for (const rg of S.rings) {
    const k = Math.min(1, rg.t / rg.life);
    const rr = rg.r0 + (rg.r1 - rg.r0) * k;
    const lw = Math.max(1.6, 3.4 * (1 - k));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.35;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw * 2.6;
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rr, 0, 7); ctx.stroke();
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rr, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.14 * (1 - k)).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rr * 0.55, 0, 7); ctx.fill();
    ctx.restore();
  }
  // [D51 청룡언월도] 범위 충격 파동 (확장하는 금록색 파동 링) — [v58] 그라디언트 스프라이트 캐시 + shadowBlur 제거
  for (const sh of S.shocks || []) {
    const k = Math.min(1, sh.t / sh.life), ease = 1 - (1 - k) * (1 - k);
    const rr = sh.r * (0.25 + 0.75 * ease);
    const lw = Math.max(1.8, 4.5 * (1 - k));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(sprShock(sh.stack), sh.x - rr, sh.y - rr, rr * 2, rr * 2);
    ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(sh.x, sh.y, rr, 0, 7); ctx.stroke();
    // shadowBlur 대체: 반투명 넓은 금색 테두리 1겹
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.32;
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = lw * 2.6;
    ctx.beginPath(); ctx.arc(sh.x, sh.y, rr, 0, 7); ctx.stroke();
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.strokeStyle = '#4fd47a'; ctx.lineWidth = Math.max(1.2, 2.4 * (1 - k));
    ctx.beginPath(); ctx.arc(sh.x, sh.y, rr * 0.72, 0, 7); ctx.stroke();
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
  // [v58] 장수 오라: 캐시 스프라이트(타원 스케일) — 매 프레임 createRadialGradient 제거
  const arx = 34 * pulse, ary = 19 * pulse;
  ctx.drawImage(sprAura(), p.x - arx, p.y + 8 - ary, arx * 2, ary * 2);
  // 장수 발밑 짙은 타원형 바닥 그림자
  ctx.save();
  ctx.fillStyle = '#0d0702';
  ctx.globalAlpha = .20;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 21, 27, 10, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = .42;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 21, 20, 7.5, 0, 0, 7); ctx.fill();
  ctx.restore();
  // 관우 4포즈: 공격 포즈(atkPose) → 이동 중 walk1↔walk2 교차 → 대기(idle)
  let pimg = IMG[GENERALS[heroIdx].img];
  if (GENERALS[heroIdx].img === 'guanyu') {
    if (p.atkPose > 0) pimg = IMG.guanyuAttack;
    else if (p.moveAmt > 0.12) pimg = (Math.floor((p.walkT || 0) / 0.16) % 2 === 0) ? IMG.guanyuMove1 : IMG.guanyuMove2;
    else pimg = IMG.guanyuBack;
  }
  const pSize = 74; // 기존 84px의 약 68%
  const isAtk = GENERALS[heroIdx].img === 'guanyu' && p.atkPose > 0;
  const stepP = Math.sin(S.t * 13);
  const bobP = -Math.abs(stepP) * 3.2 * p.moveAmt - Math.abs(Math.sin(S.t * 2.6)) * 1.2;
  const tiltP = Math.max(-.14, Math.min(.14, p.vx * .00045)) + stepP * .045 * p.moveAmt;
  // 공격 스쿼시/축소 트윈 제거: 피격만 짧게 눌리고, 공격 포즈는 몸통 크기를 idle과 맞춘 전용 변환으로 그린다
  const elasticP = 1 + Math.sin(p.hitT * Math.PI) * .14;
  if (pimg.complete && pimg.naturalWidth) {
    ctx.save();
    ctx.translate(p.x, p.y + bobP + (p.recoil || 0) * 3);
    ctx.rotate(tiltP);
    if (isAtk) {
      // attack.webp는 256x256 캔버스 아래쪽에 몸통(높이 약 134px)만 그려져 있어 idle 몸통(238px)과 같은 화면 키가 되도록 1.776배 확대하고,
      // 발밑 기준점(132,248)을 idle의 발밑 기준점과 같은 화면 좌표에 고정한다.
      const ATK_S = 238 / 134;                                   // ≈ 1.776
      const w = pSize * ATK_S;
      const feetY = -pSize / 2 - 4 + (248 / 256) * pSize;         // idle 발밑 화면 y (≈ +30.7)
      ctx.drawImage(pimg, 0, 0, 256, 256, -(132 / 256) * w, feetY - (248 / 256) * w, w, w);
    } else {
      ctx.scale(elasticP, 1 / Math.sqrt(elasticP));
      ctx.drawImage(pimg, -pSize / 2, -pSize / 2 - 4, pSize, pSize);
    }
    ctx.restore();
  } else { ctx.fillStyle = '#46C94F'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  // [v52] 주인공 인게임 HP바 — 캐릭터 바로 위에 큼직하고 선명하게
  drawPlayerHpBar(p);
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
  for (const e of S.enemies) {
    if (!e.wind || e.wind <= 0 || !e.pattern) continue;
    const k = Math.max(0, Math.min(1, 1 - e.wind / (e.windMax || 1)));   // 0(예고 시작) → 1(발사 직전)
    if (e.pattern === 'boss') {
      // 보스 조준 공격(W10~)만: 얇고 반투명한 빨간 예고선 1줄(중앙 조준선)
      if (S.wave >= 10) {
        const blink = 0.85 + 0.15 * Math.sin(S.t * 22);
        const a = (0.32 + 0.36 * k) * blink;
        const len = Math.max(W, H) * 1.8;
        const sx = e.x + Math.cos(e.aimA) * (e.r + 8), sy = e.y + Math.sin(e.aimA) * (e.r + 8);
        ctx.save();
        ctx.globalAlpha = Math.min(1, a);
        ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.setLineDash([10, 8]); ctx.lineDashOffset = -S.t * 90;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e.x + Math.cos(e.aimA) * len, e.y + Math.sin(e.aimA) * len); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // 보스 발사 지점의 작은 주황빛 섬광(충전 원 대신 — 몸·얼굴을 가리지 않는 크기)
      const tipD = e.r + 28;
      drawFireGlint(e.x + Math.cos(e.aimA) * tipD, e.y + Math.sin(e.aimA) * tipD, e.aimA, k, true);
      continue;
    }
    // 일반 적: 무기 끝(발사 지점)이 하얗게 반짝 — 작고 선명한 흰색 십자/원형 섬광
    const tipD = e.r + (e.kind === 'shield' ? 13 : 11);
    const fx = e.x + Math.cos(e.aimA) * tipD, fy = e.y + Math.sin(e.aimA) * tipD;
    drawFireGlint(fx, fy, e.aimA, k, false);
  }
}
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
/* [v57] 적 탄 렌더: 궁수=흰 코어+붉은 테두리 불화살(불꽃 꼬리·발광) · 보스/정예=붉은/주황 발광 구슬 · 졸병=돌 + 꼬리 잔상 */
function drawEnemyBullet(b) {
  const ang = Math.atan2(b.vy, b.vx);
  const r = b.r || 9;
  const glow = enemyGlowSprite();
  ctx.save();
  // 꼬리 잔상 (지나온 자리)
  if (b.trail && b.trail.length > 1) {
    ctx.save(); ctx.lineCap = 'round';
    const tr = b.trail, n = tr.length;
    ctx.strokeStyle = b.kind === 'rock' ? '#ffe0a0' : b.kind === 'arrow' ? '#ff5a3c' : '#ff7a30';
    for (let i = 1; i < n; i++) {
      const p0 = tr[i - 1], p1 = tr[i], f = i / n;
      ctx.globalAlpha = 0.08 + 0.4 * f;
      ctx.lineWidth = r * (0.35 + 0.85 * f);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    ctx.restore();
  }
  if (b.kind === 'arrow') {
    // [v57] 불화살: 흰 코어 + 붉은 테두리 + 불꽃 꼬리 + 발광
    ctx.translate(b.x, b.y); ctx.rotate(ang);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow, -27, -27, 54, 54);
    ctx.restore();
    // 뒤로 타오르는 불꽃 꼬리(시간에 따라 흔들림)
    const fl = Math.sin((b.t || 0) * 46) * 2.4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,84,24,.72)';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-20, -7.5, -38 - fl, 0); ctx.quadraticCurveTo(-20, 7.5, -8, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,178,64,.9)';
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-14, -4.4, -26 + fl * 0.6, 0); ctx.quadraticCurveTo(-14, 4.4, -6, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,200,.95)';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-9, -2.4, -16, 0); ctx.quadraticCurveTo(-9, 2.4, -4, 0); ctx.fill();
    ctx.restore();
    // 화살 몸통: 붉은 테두리(외곽) + 흰 코어
    const body = () => { ctx.beginPath(); ctx.moveTo(23, 0); ctx.lineTo(6, -7); ctx.lineTo(-15, -4.6); ctx.lineTo(-15, 4.6); ctx.lineTo(6, 7); ctx.closePath(); };
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 5.6; body(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; body(); ctx.fill();
    // 붉은 불꽃 깃
    ctx.fillStyle = '#ff2a1a';
    ctx.beginPath(); ctx.moveTo(-13, -4.4); ctx.lineTo(-26, -9.8); ctx.lineTo(-11, -0.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, 4.4); ctx.lineTo(-26, 9.8); ctx.lineTo(-11, 0.6); ctx.closePath(); ctx.fill();
  } else if (b.kind === 'rock') {
    ctx.translate(b.x, b.y);
    ctx.save(); ctx.rotate((b.t || 0) * 5);
    ctx.fillStyle = '#c98a3a'; ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, 7); ctx.fill();
    ctx.restore();
  } else {
    // [v57] 정예 충격구·보스 구체: 검은 도넛 링 제거 — 밝은 주황/흰 코어 + 붉은/주황 발광 구슬
    const orb = enemyOrbSprite();
    const pulse = 1 + 0.05 * Math.sin(S.t * 11 + (b.t || 0) * 3);
    const sz = r * 3.4 * pulse;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow, b.x - r * 3.1, b.y - r * 3.1, r * 6.2, r * 6.2);
    ctx.restore();
    ctx.drawImage(orb, b.x - sz / 2, b.y - sz / 2, sz, sz);
  }
  ctx.restore();
}
/* [v52] 주인공 인게임 HP바 — 캐릭터 머리 위에 큼직하게: 굵은 검은 테두리 + 초록/노랑/빨강 게이지 + 수치 눈금 */
function drawPlayerHpBar(p) {
  const bw = 96, bh = 18;
  const bx = Math.max(10, Math.min(W - bw - 10, p.x - bw / 2));
  const by = p.y - 80;
  const pct = Math.max(0, Math.min(1, p.hp / p.maxhp));
  const cTop = pct > .5 ? '#6BF06B' : pct > .25 ? '#FFE24A' : '#FF6B5A';
  const cBot = pct > .5 ? '#2E9E36' : pct > .25 ? '#D9A20A' : '#C41E12';
  ctx.save();
  // 굵은 검은 테두리 + 짙은 바탕
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath(); ctx.roundRect(bx - 5, by - 5, bw + 10, bh + 10, 10); ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill();
  // 게이지 ([v58] 그라디언트 3종 1회 캐시 후 translate 배치 — 매 프레임 createLinearGradient 제거)
  const fw = bw * pct;
  if (fw > 0.8) {
    const gkey = pct > .5 ? 'hpHi' : pct > .25 ? 'hpMid' : 'hpLow';
    const g = linGrad(gkey, 0, 0, 0, bh, [[0, cTop], [1, cBot]]);
    ctx.save(); ctx.translate(0, by); ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(bx, 0, fw, bh, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.roundRect(bx + 2, 2, Math.max(0, fw - 4), bh * 0.3, 3); ctx.fill();
    ctx.restore();
  }
  // 눈금 (4등분)
  ctx.strokeStyle = 'rgba(26,26,26,.6)'; ctx.lineWidth = 1.8;
  for (let i = 1; i < 4; i++) { const x = bx + bw * i / 4; ctx.beginPath(); ctx.moveTo(x, by + 1); ctx.lineTo(x, by + bh - 1); ctx.stroke(); }
  // 수치
  ctx.font = 'bold 13px "Black Han Sans", Jua, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 4.5;
  const txt = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxhp);
  ctx.strokeText(txt, bx + bw / 2, by + bh / 2 + 1.5);
  ctx.fillStyle = '#ffffff'; ctx.fillText(txt, bx + bw / 2, by + bh / 2 + 1.5);
  // 머리 위 지시 삼각형
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath(); ctx.moveTo(p.x - 7, by + bh + 5); ctx.lineTo(p.x + 7, by + bh + 5); ctx.lineTo(p.x, by + bh + 13); ctx.closePath(); ctx.fill();
  ctx.textBaseline = 'alphabetic';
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
/* ---------- 배경 스피드 라인(질주감) ---------- */
function drawSpeedLines() {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const seed = (i * 97 + 13) % 100;
    const x = ((i * 71 + 29) % 97) / 97 * W;
    const len = 26 + (i % 5) * 16;
    const speed = 520 + (i % 4) * 110;
    const y = ((S.t * speed + seed * 8.3) % (H + 160)) - 130;
    const alpha = 0.08 + (i % 3) * 0.05;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = i % 4 === 0 ? '#fff3c4' : '#ffffff';
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke();
  }
  ctx.restore();
}
/* ---------- 호밍 참격 잔상 궤적(리본 트레일) ---------- */
function drawHomingTrail(b) {
  const h = b.hist;
  if (!h || h.length < 2) return;
  const n = h.length, sc = b.scale || 1;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalCompositeOperation = pass === 0 ? 'source-over' : 'lighter';
    for (let i = 1; i < n; i++) {
      const p0 = h[i - 1], p1 = h[i];
      const f = i / (n - 1);                 // 0(꼬리) → 1(머리)
      ctx.globalAlpha = ((pass === 0 ? 0.07 : 0.12) + (pass === 0 ? 0.14 : 0.26) * f * f) * _visD;
      ctx.strokeStyle = pass === 0 ? '#2fdc78' : '#fff3a6';
      ctx.lineWidth = (pass === 0 ? 7 : 2.4) * (0.25 + 0.75 * f) * sc * (0.65 + 0.35 * _visD);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
  }
  // 꼬리 끝 잔불 ([v58] 캐시 스프라이트)
  ctx.globalAlpha = .26 * _visD; ctx.globalCompositeOperation = 'lighter';
  const tail = h[0], ts = 6 * sc;
  ctx.drawImage(sprHomingTail(), tail.x - ts, tail.y - ts, ts * 2, ts * 2);
  ctx.restore();
}
/* ---------- VFX 레이어: 스프라이트 시트(머즐/스파크/폭발) · 발광 · 참격 잔상 ---------- */
function drawVfx() {
  for (const v of S.vfx) {
    const k = Math.min(1, v.t / v.dur), fade = 1 - k;
    if (v.type === 'glow') {
      // [v58] 캐시 발광 스프라이트(색상별 1회 생성) — 매 프레임 그라디언트·문자열 생성 제거
      const rad = v.r * (0.7 + 0.65 * k);
      const fadeK = 0.55 + 0.45 * _visD;
      const al = fade * fade * fadeK;
      if (al <= 0.004) continue;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al;
      ctx.drawImage(sprGlow(v.color), v.x - rad, v.y - rad, rad * 2, rad * 2);
      ctx.restore();
    } else if (v.type === 'echo') {
      const img = IMG.fxGuanyuSlash;
      if (img && img.complete && img.naturalWidth) {
        ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.rot);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * 0.14 * _visD;
        ctx.drawImage(img, -v.size / 2, -v.size / 2, v.size, v.size);
        ctx.restore();
      }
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
/* [D51] 변형 궤적 시각 구분: 관통(냉기 잔상) · 도탄(꺾임 점선) · 벽반사(사선 궤적) · 의천검(화염 잔광) */
function drawBulletPath(b) {
  const path = b.path;
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (b.pierceMax > 0 || b.kind === 'laser') {   // 청강검: 관통 잔상 (폴리라인 1회)
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.24 * _visD;
    ctx.strokeStyle = '#9fe4ff'; ctx.lineWidth = b.kind === 'laser' ? 4.2 : 2.8;
    ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
  }
  if (b.bounceMax > 0) {   // 장팔사모: 도탄 꺾임 궤적
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.6 * _visD; ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2.6;
    ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(path[0].x, path[0].y, 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, 7); ctx.fill();
  }
  if (b.wallMax > 0) {   // 칠성보도: 좌우 벽 반사 궤적
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.32 * _visD; ctx.strokeStyle = '#c0b0ff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
  }
  if (b.uicheon > 0) {   // 의천검: 신속 연타 화염 잔광
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.2 * _visD; ctx.strokeStyle = '#ff9a4d'; ctx.lineWidth = 2.4 + b.uicheon * 0.6;
    const n = path.length;
    ctx.beginPath(); ctx.moveTo(path[n - 2].x, path[n - 2].y); ctx.lineTo(path[n - 1].x, path[n - 1].y); ctx.stroke();
  }
  ctx.restore();
}
function drawBullet(b) {
  ctx.save(); ctx.translate(b.x, b.y);
  const spin = b.rot || 0;
  switch (b.kind) {
    case 'homing': {
      const a = Math.atan2(b.vy, b.vx);
      const sc = b.scale || 1;
      const age = Math.min(1, b.t / 0.16);
      // 1) 외곽 발광(회전과 무관한 원형 글로우) — 다중 중첩 시에도 서로 묻히지 않게 절제
      // 탄이 많을 때는 발광·예광·쌍검·심광을 건너뛰고 초승달 본체만 크기를 줄여 그린다.
      if (_visD >= 0.55) {
        // [v58] 캐시 발광 스프라이트 — 매 탄·매 프레임 createRadialGradient 제거
        const gs = 44 * sc;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = _visD;
        ctx.drawImage(sprHomingGlow(), -gs / 2, -gs / 2, gs, gs);
        ctx.restore();
      }
      // 2) 예광탄 꼬리(Leira MIT tracer) — 진행 반대쪽으로 짧게 깔린다
      if (_visD >= 0.7 && IMG.fxTracer && IMG.fxTracer.complete && IMG.fxTracer.naturalWidth) {
        ctx.save(); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .38 * _visD;
        ctx.drawImage(IMG.fxTracer, 0, 0, 128, 29, -56 * sc, -7 * sc, 58 * sc, 14 * sc);
        ctx.restore();
      }
      // 3) 빠르게 회전하며 가속·성장하는 청룡 참격(초승달) + 반대편 반투명 쌍검
      const size = (36 + 10 * age) * sc * (0.74 + 0.26 * _visD);
      if (IMG.fxGuanyuSlash && IMG.fxGuanyuSlash.complete && IMG.fxGuanyuSlash.naturalWidth) {
        ctx.save();
        ctx.rotate(a + Math.PI / 2 + b.t * (b.spin || 20));
        ctx.globalAlpha = 0.6 + 0.4 * _visD;
        ctx.drawImage(IMG.fxGuanyuSlash, -size / 2, -size / 2, size, size);
        if (_visD >= 0.6) {
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2 * _visD;
          ctx.rotate(Math.PI);
          ctx.drawImage(IMG.fxGuanyuSlash, -size * .33, -size * .33, size * .66, size * .66);
        }
        ctx.restore();
        // 4) 날카로운 흰 심광(진행 방향)
        if (_visD >= 0.45) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.rotate(a + Math.PI / 2);
          const sg = linGrad('homingSpark', -24, 0, 10, 0, [[0, 'rgba(120,255,170,0)'], [.55, 'rgba(225,255,235,.5)'], [1, 'rgba(255,255,255,.9)']]);
          ctx.strokeStyle = sg; ctx.lineWidth = 2.8 * sc; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 0, 16 * sc, -0.8, 1.05); ctx.stroke();
          ctx.restore();
        }
      } else {
        ctx.rotate(spin * .8);
        const g = linGrad('homingArc', -14, 0, 14, 0, [[0, 'rgba(120,255,170,0)'], [.5, '#d6ffe4'], [1, '#2fd06a']]);
        ctx.strokeStyle = g; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 26, -0.9, 1.3); ctx.stroke();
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
  // [D51] 자웅일대검: 나란한 쌍검 표식 / 청룡언월도: 금빛 파동 고리
  if (b.jaung) {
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
  const goldGain = Math.round(S.gold + (win ? 2000 : 0) + S.kills * 6);
  SAVE.gold += goldGain;
  SAVE.wins += win ? 1 : 0;
  SAVE.bestWave = Math.max(SAVE.bestWave, S.wave);
  saveNow();
  $('#resultTitle').textContent = win ? '황건적 토벌 성공!' : '패배';
  $('#resultFlavor').textContent = win
    ? '184년, 황건적의 난. 광종의 불길을 껐다. 제1장 클리어.'
    : '제1장은 아직 멀다. 무기를 조합해 다시 도전하자.';
  $('#resultStats').innerHTML = `
    <li><span>도달 웨이브</span><b>${S.wave} / 15</b></li>
    <li><span>처치</span><b>${S.kills}</b></li>
    <li><span>레벨</span><b>Lv.${S.player.level}</b></li>
    <li><span>획득 금화</span><b>${fmt(goldGain)}</b></li>`;
  $('#result').classList.remove('hidden');
  renderLobby();
}
function toLobby() {
  ['#result', '#pause', '#revive', '#levelup', '#roulette', '#battle'].forEach((s) => $(s).classList.add('hidden'));
  $('#lobby').classList.remove('hidden');
  S = null;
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
  if (S && S.state === 'play') {
    if (S.firstDragMs === null) {
      S.firstDragMs = Math.round(performance.now() - S.startAt);
      try {
        const arr = JSON.parse(localStorage.getItem('tangtang_first_drag_ms') || '[]');
        arr.push(S.firstDragMs);
        localStorage.setItem('tangtang_first_drag_ms', JSON.stringify(arr.slice(-50)));
      } catch (err) {}
    }
    // 끌어서 이동: 누른 지점 기준
  }
  if (!hintShown) { hintShown = true; const h = $('#dragHint'); if (h) h.style.opacity = '0'; }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId !== dragId) return;
  if (!drag || !S || S.state !== 'play') return;
  const p = pos(e);
  S.player.x += (p.x - drag.x) * 1.45;
  S.player.y += (p.y - drag.y) * 1.45;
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
   화면 전환 · 이벤트 배선
   ========================================================= */
$('#prevGen').addEventListener('click', () => cycleGen(-1));
$('#nextGen').addEventListener('click', () => cycleGen(1));
$('#sortie').addEventListener('click', () => {
  
  newGame();
});
$$('.tab').forEach((t) => t.addEventListener('click', () => openSheet(t.getAttribute('data-tab'))));
$('#sheetClose').addEventListener('click', () => $('#sheet').classList.add('hidden'));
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
$('#setBgm').addEventListener('change', (e) => { SAVE.bgm = e.target.checked; saveNow(); });
$('#setSfx').addEventListener('change', (e) => { SAVE.sfx = e.target.checked; saveNow(); });
$('#setVib').addEventListener('change', (e) => { SAVE.vib = e.target.checked; saveNow(); });
$$('[data-plus]').forEach((b) => b.addEventListener('click', () => {
  const k = b.getAttribute('data-plus');
  toast('금화는 전투 보상으로 모인다');
}));
$('#pauseBtn').addEventListener('click', () => {
  if (!S || S.state !== 'play') return;
  S.state = 'pause'; drag = null;
  $('#pause').classList.remove('hidden');
});
$('#resumeBtn').addEventListener('click', () => { $('#pause').classList.add('hidden'); if (S) S.state = 'play'; });
$('#quitBtn').addEventListener('click', () => { $('#pause').classList.add('hidden'); toLobby(); });
$('#rouletteClose').addEventListener('click', () => closeRoulette());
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

const PARALLAX=['./assets/parallax/bg_far.webp','./assets/parallax/bg_mid.webp','./assets/parallax/bg_near.webp'];const FX_SLASH='./assets/fx/fx_guanyu_slash.webp';
