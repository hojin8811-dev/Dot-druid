/* 《드루이드 판타지》 v11 — 전투 이펙트 · 타격 임팩트 엔진
   13종 속성 fx(leaf/fire/water/earth/wind/thunder/ice/poison/light/dark/heal/shield/multi)
   + 타격 스파크 · 카메라 셰이크 · 히트스톱 · 플로팅 데미지/회복/상태 팝업.
   전부 캔버스 2D 사각 픽셀 드로잉(외부 이미지 0). 스프라이트보다 위/아래 레이어로 그린다. */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const eas = p => 1 - Math.pow(1 - p, 3);          // ease out
  const easeIn = p => p * p;

  // ── 팔레트 (도트 4~5단) ────────────────────────────────────
  const PAL = {
    leaf:   { a: '#f2ffd2', b: '#a8dc7a', c: '#6cc24a', d: '#3f8a2f' },
    fire:   { a: '#fffbe0', b: '#ffcf5a', c: '#ff8a2a', d: '#e2662c', e: '#7d2a12' },
    water:  { a: '#f2fdff', b: '#a8e4f8', c: '#5fb6d8', d: '#3b93c9', e: '#1d5480' },
    earth:  { a: '#f6e8c4', b: '#d9b276', c: '#a97e46', d: '#6b4a26', e: '#3a2712' },
    wind:   { a: '#fbfffd', b: '#c2f0e2', c: '#8fd8c8', d: '#5fb6a4', e: '#2f7a6b' },
    thunder:{ a: '#ffffff', b: '#fffbd0', c: '#fff08a', d: '#e8c93c', e: '#8a6a10' },
    ice:    { a: '#ffffff', b: '#e8faff', c: '#b4e6f4', d: '#79c6dc', e: '#2d6d86' },
    poison: { a: '#f4e2ff', b: '#d8a8f0', c: '#a259c4', d: '#6a3a80', e: '#3a1f4a' },
    light:  { a: '#ffffff', b: '#fff8d4', c: '#ffe48a', d: '#f0c85a', e: '#b8901e' },
    dark:   { a: '#e6dcff', b: '#a894e0', c: '#7b6fb0', d: '#4a3a70', e: '#201530' },
    heal:   { a: '#f8ffe8', b: '#d4ffbc', c: '#8cf07a', d: '#4fbf52', e: '#2f7a2f' },
    shield: { a: '#ffffff', b: '#e2f6ff', c: '#9fe0ff', d: '#5fb6d8', e: '#2a6e8c' },
    multi:  { a: '#ffffff', b: '#fff0c0', c: '#e8c14a', d: '#b8901e', e: '#6b4a10' }
  };
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';

  // ── 상태 ──────────────────────────────────────────────────
  let O = [];                 // 활성 이펙트 오브젝트
  let shakeV = 0;             // 화면 흔들림 진폭(px)
  let flashObj = null;        // { col, a, decay }
  let stopT = 0;              // 히트스톱(초)
  let frozen = false;         // 검수용 프레임 정지(스크린샷)

  function reset() { O = []; shakeV = 0; flashObj = null; stopT = 0; }
  function freeze(f) { frozen = !!f; }
  function count() { return O.length; }

  // ── 오브젝트 추가 ─────────────────────────────────────────
  function obj(o) {
    o.t = 0;
    o.max = o.max || o.life || 0.4;
    o.delay = o.delay || 0;
    if (o.layer === undefined) o.layer = 1;
    O.push(o);
    return o;
  }
  const age = o => Math.max(0, o.t - o.delay);
  const prog = o => clamp(age(o) / o.max, 0, 1);

  function part(x, y, o) {
    return obj(Object.assign({
      k: 'p', x, y, vx: 0, vy: 0, g: 0, drag: 1, w: 3, h: 3,
      col: '#fff', col2: null, rot: 0, vr: 0, shape: 'px', max: 0.42
    }, o));
  }
  function ring(x, y, o) {
    return obj(Object.assign({
      k: 'ring', x, y, rx0: 6, rx1: 48, ys: 1, col: '#fff', w: 2, max: 0.36
    }, o));
  }

  // ── 픽셀 헬퍼 ────────────────────────────────────────────
  // #rrggbb → rgba(...) (발광 그라디언트 끝을 투명으로)
  function hexA(hex, a) {
    const h = (hex || '#ffffff').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function px(g, x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function poly(g, pts, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fill();
  }

  // ── 13종 속성 이펙트 ──────────────────────────────────────
  // x, y = 피격체 몸통 중앙. o.from = 시전자 위치, o.ground = 발밑 y, o.big, o.crit
  function skill(name, x, y, o) {
    o = o || {};
    const pal = PAL[name] || PAL.multi;
    const g0 = o.ground === undefined ? y + 40 : o.ground;
    const from = o.from || { x: x - 60, y: y + 8 };
    const dx = x - from.x, dy = y - from.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const dirX = dx >= 0 ? 1 : -1;
    const big = o.big ? 1.3 : 1;
    const small = o.small ? 0.62 : 1;
    // 이펙트 전체 스케일 — 140px 소환수 기준으로 넓게 퍼지도록
    const PS = 1.9, SZ = 1.5;
    function P(px, py, po) {
      po.vx = (po.vx || 0) * PS;
      po.vy = (po.vy || 0) * PS;
      po.w = (po.w || 3) * SZ;
      po.h = (po.h || po.w) * SZ;
      return part(px, py, po);
    }

    switch (name) {
      // ── 풀: 잎사귀 회오리 + 덩굴 슬래시 + 초록 파티클 ──
      case 'leaf': {
        ring(x, y, { rx0: 12, rx1: 82 * big, ys: 0.9, col: pal.b, w: 3, layer: 0, max: 0.38 });
        ring(x, y, { rx0: 6, rx1: 54 * big, ys: 0.9, col: pal.a, w: 1.5, max: 0.3 });
        for (let i = 0; i < 3; i++) {
          obj({ k: 'arc', x, y, r: 34 + i * 10, a0: -1.1, a1: 1.1, rot: ang + (i - 1) * 0.7 + rnd(-0.25, 0.25),
            col: i === 1 ? pal.a : pal.c, w: 6 - i, max: 0.36, delay: i * 0.05 });
        }
        for (let i = 0; i < 20; i++) {
          const a2 = rnd(0, TAU), sp = rnd(150, 340) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp * 0.85 - 30, g: 300, drag: 0.99, shape: 'leaf',
            w: rnd(8, 13) * small, h: rnd(4, 7) * small, col: pick([pal.a, pal.b, pal.c, pal.c]),
            rot: rnd(0, TAU), vr: rnd(-11, 11), max: rnd(0.34, 0.52) });
        }
        for (let i = 0; i < 10; i++) {
          P(x + rnd(-26, 26), y + rnd(-20, 20), { vx: rnd(-40, 40), vy: rnd(-70, -14), shape: 'dot', w: 3, h: 3, col: pal.a, max: rnd(0.35, 0.6) });
        }
        break;
      }

      // ── 불: 화염 폭발 + 불기둥 + 불티 ──
      case 'fire': {
        obj({ k: 'glow', x, y, r0: 8, r1: 52 * big, col: pal.a, max: 0.22, layer: 0 });
        obj({ k: 'ring', x, y, rx0: 4, rx1: 34, ys: 0.95, col: pal.a, w: 6, max: 0.16 });
        ring(x, y, { rx0: 14, rx1: 78 * big, ys: 0.85, col: pal.b, w: 3, max: 0.34, delay: 0.02 });
        ring(x, y, { rx0: 20, rx1: 100 * big, ys: 0.8, col: pal.c, w: 2, max: 0.42, delay: 0.05 });
        for (let i = 0; i < 14; i++) {
          const a2 = rnd(0, TAU), sp = rnd(120, 260) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp - 40, g: -140, drag: 0.995, shape: 'flame',
            w: rnd(9, 15) * small, h: rnd(13, 24) * small, col: pick([pal.b, pal.c, pal.d, pal.c]),
            rot: 0, vr: rnd(-2, 2), max: rnd(0.28, 0.44), delay: i * 0.008 });
        }
        for (let i = 0; i < 16; i++) {
          P(x + rnd(-14, 14), y + rnd(-6, 16), { vx: rnd(-70, 70), vy: rnd(-230, -100), g: -30, drag: 0.99,
            shape: 'dot', w: rnd(2, 5), h: rnd(2, 5), col: pick([pal.a, pal.b]), max: rnd(0.4, 0.62) });
        }
        for (let i = 0; i < 12; i++) {
          const a2 = rnd(0, TAU), sp = rnd(180, 380) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp * 0.8 - 30, g: 120, drag: 0.96,
            shape: 'streak', w: rnd(7, 14), h: 2, col: pick([pal.a, pal.b]), max: rnd(0.2, 0.32) });
        }
        for (let i = 0; i < 6; i++) {
          obj({ k: 'fog', x: x + rnd(-20, 20), y: y + rnd(-18, 4), r0: 10, r1: rnd(32, 50), col: pal.c, max: rnd(0.4, 0.6), delay: 0.06 + i * 0.03, alpha: 0.16 });
        }
        flash('#ffc880', 0.1, 11);
        break;
      }

      // ── 물: 물결 파동 + 물보라 ──
      case 'water': {
        ring(x, g0, { rx0: 12, rx1: 84 * big, ys: 0.3, col: pal.c, w: 3, layer: 0, max: 0.4 });
        ring(x, g0, { rx0: 8, rx1: 48, ys: 0.28, col: pal.a, w: 2, layer: 0, max: 0.3 });
        ring(x, y, { rx0: 8, rx1: 52, ys: 0.95, col: pal.b, w: 2, max: 0.26 });
        for (let i = 0; i < 24; i++) {
          const a2 = rnd(-2.8, -0.35), sp = rnd(130, 330) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, g: 760, drag: 1, shape: 'drop',
            w: rnd(3, 6) * small, h: rnd(3, 6) * small, col: pick([pal.a, pal.b, pal.c]), max: rnd(0.36, 0.54) });
        }
        for (let i = 0; i < 8; i++) {
          P(x + rnd(-16, 16), g0 - 2, { vx: rnd(-40, 40), vy: rnd(-220, -120), g: 900, shape: 'streak',
            w: 3, h: rnd(10, 20), col: pal.a, max: rnd(0.3, 0.45), delay: i * 0.01 });
        }
        for (let i = 0; i < 10; i++) {
          P(x + rnd(-36, 36), g0 - rnd(0, 8), { vx: rnd(-18, 18), vy: rnd(-40, -10), shape: 'dot', w: 3, h: 3, col: pal.b, max: rnd(0.32, 0.48) });
        }
        break;
      }

      // ── 땅: 바위 낙하 + 지진 균열 + 흙먼지 ──
      case 'earth': {
        ring(x, g0, { rx0: 16, rx1: 100 * big, ys: 0.24, col: pal.b, w: 5, layer: 0, max: 0.44 });
        ring(x, g0, { rx0: 8, rx1: 52, ys: 0.2, col: pal.a, w: 2, layer: 0, max: 0.3 });
        for (let i = 0; i < 9; i++) {
          P(x + rnd(-52, 52), g0 - rnd(80, 140), { vx: rnd(-40, 40), vy: rnd(280, 400), g: 1200,
            shape: 'rock', w: rnd(11, 19) * small, h: rnd(9, 15) * small, col: pick([pal.b, pal.c, pal.d]),
            rot: rnd(0, TAU), vr: rnd(-6, 6), max: 0.42, delay: i * 0.03 });
        }
        for (let i = 0; i < 11; i++) {
          obj({ k: 'fog', x: x + rnd(-52, 52), y: g0 - rnd(0, 16), r0: 8, r1: rnd(28, 52), col: i % 3 ? pal.b : pal.a, max: rnd(0.36, 0.56), delay: rnd(0.05, 0.18), alpha: 0.42 });
        }
        for (let i = 0; i < 3; i++) {
          obj({ k: 'crack', x, y: g0 - 2, len: rnd(44, 82), dx: i === 0 ? 0 : (i === 1 ? -1 : 1), ang: rnd(-0.35, 0.35), col: pal.e, col2: pal.b, max: 0.46, delay: 0.05, layer: 0 });
        }
        for (let i = 0; i < 12; i++) {
          P(x + rnd(-18, 18), y, { vx: rnd(-130, 130), vy: rnd(-190, -50), g: 620, shape: 'dot', w: 4, h: 4, col: pick([pal.b, pal.d]), max: 0.42 });
        }
        break;
      }

      // ── 바람: 돌풍 칼날 + 회오리 궤적 ──
      case 'wind': {
        for (let i = 0; i < 5; i++) {
          obj({ k: 'arc', x, y: y + (i - 2) * 15, r: 34 + i * 9, a0: -1.25, a1: 1.25, rot: -Math.PI / 2,
            col: i % 2 ? pal.b : pal.a, w: i === 0 ? 2 : 4, max: 0.32, delay: i * 0.03 });
        }
        for (let i = 0; i < 20; i++) {
          const yy = y + rnd(-52, 52);
          P(x - dirX * 54, yy, { vx: dirX * rnd(320, 540), vy: rnd(-24, 24), shape: 'streak',
            w: rnd(12, 26) * small, h: rnd(2, 3), col: pick([pal.a, pal.b, pal.c]), max: rnd(0.24, 0.36), delay: i * 0.012 });
        }
        for (let i = 0; i < 10; i++) {
          P(x + rnd(-24, 24), y + rnd(-24, 24), { vx: rnd(-40, 40), vy: rnd(-80, -24), shape: 'dot', w: 2, h: 2, col: pal.c, max: 0.44 });
        }
        break;
      }

      // ── 번개: 지그재그 낙뢰 + 섬광 + 감전 스파크 ──
      case 'thunder': {
        obj({ k: 'bolt', x, y, top: y - rnd(230, 290), col: pal.d, col2: pal.a, w: 7, max: 0.34, branches: 3 });
        obj({ k: 'bolt', x: x + rnd(-34, 34), y, top: y - rnd(140, 200), col: pal.d, col2: pal.b, w: 4, max: 0.24, delay: 0.04 });
        for (let i = 0; i < 16; i++) {
          const a2 = rnd(0, TAU), sp = rnd(150, 360) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, g: 180, drag: 0.97, shape: 'streak',
            w: rnd(6, 14), h: 2, col: pick([pal.a, pal.b, pal.c]), max: rnd(0.22, 0.36) });
        }
        obj({ k: 'glow', x, y, r0: 10, r1: 58, col: pal.b, max: 0.2, layer: 0 });
        ring(x, y, { rx0: 12, rx1: 74, ys: 0.9, col: pal.b, w: 3, max: 0.3 });
        flash('#fffbe0', 0.3, 9);
        break;
      }

      // ── 얼음: 고드름 파열 + 서리 조각 ──
      case 'ice': {
        ring(x, y, { rx0: 10, rx1: 76 * big, ys: 0.9, col: pal.c, w: 3, max: 0.36 });
        obj({ k: 'hexc', x, y, r: 24 * big, col: pal.a, col2: pal.d, max: 0.36 });
        obj({ k: 'burst', x, y, r: 46, col: pal.b, max: 0.24 });
        for (let i = 0; i < 8; i++) {
          const a2 = rnd(0, TAU), r0 = rnd(62, 96);
          P(x + Math.cos(a2) * r0, y + Math.sin(a2) * r0 * 0.8, {
            vx: -Math.cos(a2) * rnd(280, 430), vy: -Math.sin(a2) * rnd(200, 320),
            shape: 'icicle', w: rnd(6, 11) * small, h: rnd(16, 28) * small, col: pick([pal.a, pal.b, pal.c]),
            rot: a2 + Math.PI / 2, max: 0.28, delay: i * 0.016 });
        }
        for (let i = 0; i < 14; i++) {
          P(x + rnd(-32, 32), y + rnd(-38, 16), { vx: rnd(-26, 26), vy: rnd(-36, 16), shape: 'dot', w: 3, h: 3, col: pal.a, max: rnd(0.42, 0.62) });
        }
        for (let i = 0; i < 3; i++) {
          obj({ k: 'fog', x: x + rnd(-26, 26), y: y + rnd(-16, 12), r0: 10, r1: rnd(28, 44), col: pal.b, max: 0.42, delay: 0.04 * i, alpha: 0.26 });
        }
        flash('#e8fbff', 0.16, 10);
        break;
      }

      // ── 독: 독안개 + 거품 파열 ──
      case 'poison': {
        for (let i = 0; i < 6; i++) {
          obj({ k: 'fog', x: x + rnd(-32, 32), y: y + rnd(-26, 12), r0: 10, r1: rnd(32, 56), col: i % 2 ? pal.b : pal.c, max: rnd(0.44, 0.64), delay: i * 0.035, alpha: 0.3 });
        }
        for (let i = 0; i < 15; i++) {
          P(x + rnd(-30, 30), y + rnd(-16, 18), { vx: rnd(-20, 20), vy: rnd(-100, -40), drag: 0.99,
            shape: 'bubble', w: rnd(5, 11) * small, col: i % 3 ? pal.b : pal.a, max: rnd(0.36, 0.62), delay: i * 0.014 });
        }
        for (let i = 0; i < 6; i++) {
          P(x + rnd(-26, 26), y + rnd(-4, 18), { vx: 0, vy: rnd(60, 130), g: 240, shape: 'drop', w: 4, h: 6, col: pal.d, max: 0.42, delay: i * 0.05 });
        }
        ring(x, g0, { rx0: 12, rx1: 72, ys: 0.28, col: pal.c, w: 3, layer: 0, max: 0.44 });
        break;
      }

      // ── 빛: 성광 기둥 + 빛줄기 ──
      case 'light': {
        obj({ k: 'pillar', x, y, top: y - 280, w: 78 * big, col: pal.d, col2: pal.a, max: 0.54 });
        for (let i = 0; i < 10; i++) {
          const a2 = -Math.PI / 2 + rnd(-1.15, 1.15);
          obj({ k: 'p', x, y: y - 12, shape: 'ray', w: rnd(60, 118), h: rnd(3, 6), col: pick([pal.b, pal.a]),
            rot: a2, max: 0.36, delay: rnd(0, 0.06) });
        }
        for (let i = 0; i < 14; i++) {
          P(x + rnd(-38, 38), y + rnd(-78, 24), { vx: rnd(-18, 18), vy: rnd(-52, -12), shape: 'cross',
            w: rnd(5, 11) * small, col: pick([pal.a, pal.b, pal.c]), max: rnd(0.36, 0.58), delay: rnd(0, 0.1) });
        }
        ring(x, y, { rx0: 14, rx1: 88 * big, ys: 0.9, col: pal.b, w: 3, max: 0.38 });
        flash('#fff8d0', 0.2, 8);
        break;
      }

      // ── 어둠: 참격 + 달식 파동 ──
      case 'dark': {
        obj({ k: 'fog', x, y, r0: 12, r1: 58 * big, col: pal.e, max: 0.44, alpha: 0.55, layer: 0 });
        for (let i = 0; i < 3; i++) {
          obj({ k: 'arc', x, y, r: 40 + i * 9, a0: -0.6, a1: 0.6, rot: rnd(-2.2, -0.9) + i * 0.5,
            col: i === 1 ? '#1a1030' : pal.b, w: i === 1 ? 9 : 6, max: 0.34, delay: i * 0.04 });
        }
        for (let i = 0; i < 18; i++) {
          const a2 = rnd(0, TAU), sp = rnd(110, 300) * small;
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp * 0.8, g: 60, drag: 0.97, shape: 'shard',
            w: rnd(5, 11), h: rnd(3, 6), col: pick([pal.b, pal.c, pal.d]), rot: rnd(0, TAU), vr: rnd(-8, 8), max: rnd(0.32, 0.46) });
        }
        ring(x, y, { rx0: 10, rx1: 74, ys: 0.9, col: pal.d, w: 3, max: 0.36 });
        break;
      }

      // ── 치유: 상승하는 빛가루 + 오라 ──
      case 'heal': {
        ring(x, g0, { rx0: 10, rx1: 64, ys: 0.3, col: pal.c, w: 3, layer: 0, max: 0.62 });
        obj({ k: 'ring', x, y: y + 22, rx0: 18, rx1: 44, ys: 0.42, col: pal.b, w: 2, max: 0.52, delay: 0.08 });
        obj({ k: 'glow', x, y, r0: 14, r1: 58, col: pal.b, max: 0.5, delay: 0.05, layer: 0 });
        obj({ k: 'ring', x, y: y + 6, rx0: 22, rx1: 46, ys: 0.5, col: pal.a, w: 2, max: 0.55, delay: 0.18 });
        for (let i = 0; i < 24; i++) {
          P(x + rnd(-36, 36), y + rnd(0, 44), { vx: rnd(-9, 9), vy: rnd(-120, -55), drag: 0.995,
            shape: i % 3 === 0 ? 'plus' : 'dot', w: i % 3 === 0 ? 16 : 3, h: i % 3 === 0 ? 16 : 3,
            col: pick([pal.a, pal.b, pal.c, '#ffe08a']), max: rnd(0.48, 0.7), delay: i * 0.02 });
        }
        for (let i = 0; i < 8; i++) {
          P(x + rnd(-38, 38), y + rnd(-24, 24), { vx: 0, vy: rnd(-42, -12), shape: 'cross', w: rnd(5, 10), col: '#fff6c0', max: 0.52, delay: rnd(0, 0.16) });
        }
        break;
      }

      // ── 보호막: 결계 링 + 방패 패널 (+ 가시) ──
      case 'shield': {
        obj({ k: 'sigil', x, y: y - 2, r: 46, col: pal.c, col2: pal.a, max: 0.58 });
        ring(x, y - 2, { rx0: 16, rx1: 56, ys: 1, col: pal.c, w: 3, max: 0.44 });
        obj({ k: 'glow', x, y: y - 2, r0: 10, r1: 38, col: pal.b, max: 0.3, layer: 0 });
        for (let i = 0; i < 12; i++) {
          P(x + rnd(-32, 32), y + rnd(-32, 28), { vx: 0, vy: rnd(-40, -10), shape: 'dot', w: 3, h: 3, col: pal.a, max: rnd(0.36, 0.58), delay: rnd(0, 0.12) });
        }
        if (o.spikes) {
          for (let i = 0; i < 8; i++) {
            const a2 = i / 8 * TAU;
            obj({ k: 'p', x: x + Math.cos(a2) * 32, y: y - 2 + Math.sin(a2) * 30, shape: 'icicle',
              w: 7, h: 16, col: '#ffc48a', rot: a2 + Math.PI / 2, max: 0.44, delay: 0.1 });
          }
        }
        break;
      }

      // ── 연타: 타격 지점·각도를 바꿔가며 히트 스파크 ──
      case 'multi': {
        const base = o.color || pal.b;
        obj({ k: 'glow', x, y, r0: 6, r1: 32, col: base, max: 0.16, layer: 0 });
        ring(x, y, { rx0: 10, rx1: 66, ys: 0.9, col: base, w: 4, max: 0.3 });
        obj({ k: 'burst', x, y, r: 40, col: base, max: 0.2 });
        for (let i = 0; i < 18; i++) {
          const a2 = rnd(0, TAU);
          P(x, y, { vx: Math.cos(a2) * rnd(160, 360), vy: Math.sin(a2) * rnd(130, 300), g: 120,
            shape: 'streak', w: rnd(6, 13), h: 2, col: pick([pal.a, base]), max: rnd(0.2, 0.32) });
        }
        obj({ k: 'arc', x, y, r: 32, a0: -0.8, a1: 0.8, rot: (o.angle || 0) + rnd(-0.4, 0.4), col: pal.a, w: 5, max: 0.22 });
        break;
      }

      // ── 기본 ──
      default: {
        ring(x, y, { rx0: 10, rx1: 58, ys: 0.9, col: pal.b, w: 3, max: 0.32 });
        for (let i = 0; i < 12; i++) {
          const a2 = rnd(0, TAU), sp = rnd(110, 280);
          P(x, y, { vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, g: 120, shape: 'dot', w: 4, h: 4, col: pick([pal.a, pal.b, pal.c]), max: 0.32 });
        }
      }
    }
    return len;
  }

  // ── 타격 스파크(모든 피격 공통) ───────────────────────────
  function spark(x, y, o) {
    o = o || {};
    const col = o.color || '#ffffff';
    const s = o.big ? 1.5 : 1;
    obj({ k: 'ring', x, y, rx0: 2, rx1: 20 * s, ys: 1, col: col, w: 3, max: 0.16 });
    for (let i = 0; i < 8; i++) {
      const a2 = i / 8 * TAU + rnd(-0.2, 0.2);
      part(x, y, { vx: Math.cos(a2) * rnd(70, 170) * s, vy: Math.sin(a2) * rnd(60, 150) * s, g: 60, drag: 0.96,
        shape: 'streak', w: rnd(3, 6) * s, h: 2, col: i % 2 ? col : '#ffffff', max: rnd(0.16, 0.26) });
    }
    for (let i = 0; i < 5; i++) {
      part(x + rnd(-8, 8), y + rnd(-8, 8), { vx: rnd(-40, 40), vy: rnd(-60, 0), g: 260, shape: 'dot', w: 2, h: 2, col: '#fff6d0', max: 0.3 });
    }
    if (o.crit) {
      obj({ k: 'burst', x, y, r: 34, col: '#ffffff', max: 0.18 });
      for (let i = 0; i < 6; i++) {
        const a2 = i / 6 * TAU + 0.3;
        part(x, y, { vx: Math.cos(a2) * rnd(130, 260), vy: Math.sin(a2) * rnd(110, 220), shape: 'dot', w: 4, h: 4, col: '#ffffff', max: 0.22 });
      }
    }
  }

  // ── 관통·처형·흡혈·반사·보호막 파괴 보조 연출 ──────────────
  function lance(x, y, from) {
    const a = from ? Math.atan2(y - from.y, x - from.x) : 0;
    obj({ k: 'lance', x, y, rot: a, len: 90, col: '#ffffff', col2: '#cfefff', max: 0.24 });
    for (let i = 0; i < 6; i++) {
      part(x + rnd(-14, 14), y + rnd(-14, 14), { vx: rnd(-30, 30) - Math.cos(a) * 60, vy: rnd(-30, 30) - Math.sin(a) * 60,
        shape: 'streak', w: rnd(4, 9), h: 2, col: '#e8faff', max: 0.24 });
    }
  }
  function execute(x, y) {
    for (let i = 0; i < 2; i++) {
      obj({ k: 'lance', x, y, rot: 0.8 - i * 1.6, len: 120, col: '#ff5a5a', col2: '#ffd0c0', w: 5, max: 0.34, delay: i * 0.05 });
    }
    obj({ k: 'ring', x, y, rx0: 6, rx1: 56, ys: 0.9, col: '#ff7a6a', w: 3, max: 0.3 });
    flash('#ff6a5a', 0.16, 9);
  }
  function drain(from, to) {
    for (let i = 0; i < 9; i++) {
      const d = i * 0.03;
      obj({ k: 'p', x: from.x + rnd(-14, 14), y: from.y + rnd(-14, 14), x0: from.x, y0: from.y, tx: to.x, ty: to.y,
        shape: 'dot', w: 4, h: 4, col: i % 2 ? '#b0ffa0' : '#7ef07a', max: 0.44, delay: d, k2: 'homing' });
    }
    obj({ k: 'arc', x: from.x, y: from.y, r: 22, a0: 0, a1: Math.PI, rot: Math.atan2(to.y - from.y, to.x - from.x), col: '#b0ffa0', w: 2, max: 0.3 });
  }
  function reflectStrike(x, y) {
    for (let i = 0; i < 7; i++) {
      const a2 = rnd(0, TAU);
      part(x, y, { vx: Math.cos(a2) * rnd(90, 190), vy: Math.sin(a2) * rnd(80, 170), g: 160, shape: 'icicle',
        w: 4, h: 9, col: '#ffc48a', rot: a2 + Math.PI / 2, max: 0.3 });
    }
    obj({ k: 'ring', x, y, rx0: 4, rx1: 34, ys: 1, col: '#ffc48a', w: 2, max: 0.26 });
  }
  function shieldBreak(x, y) {
    for (let i = 0; i < 9; i++) {
      const a2 = rnd(0, TAU);
      part(x, y, { vx: Math.cos(a2) * rnd(80, 180), vy: Math.sin(a2) * rnd(70, 160), g: 200, shape: 'shard',
        w: rnd(4, 8), h: rnd(3, 6), col: pick(['#9fe0ff', '#e2f6ff', '#5fb6d8']), rot: rnd(0, TAU), vr: rnd(-8, 8), max: 0.34 });
    }
  }

  // ── 교감(열매·피리·씨앗) 아이콘 ───────────────────────────
  const BM = {
    heart: [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '],
    note:  ['   ### ', '   # # ', '   #   ', '   #   ', '   #   ', ' ###   ', '###    '],
    sprout:[' #   # ', ' ## ## ', '  ###  ', '   #   ', '   #   ', '  ###  '],
    seed:  ['  ###  ', ' ##### ', '#######', '#######', ' ##### ', '  ###  ', '   #   ']
  };
  function icon(kind, x, y, o) {
    o = o || {};
    const s = o.scale || 2;
    const col = o.col || (kind === 'heart' ? '#ff8fa8' : kind === 'note' ? '#9fe0ff' : kind === 'seed' ? '#ffe08a' : '#a8e47a');
    const col2 = o.col2 || (kind === 'heart' ? '#ffd0dc' : kind === 'note' ? '#e8faff' : kind === 'seed' ? '#fff6c0' : '#d8f0a8');
    obj({ k: 'icon', bm: BM[kind] || BM.heart, x, y, s, col, col2,
      vx: o.vx === undefined ? rnd(-14, 14) : o.vx, vy: o.vy === undefined ? rnd(-46, -22) : o.vy,
      max: o.max || 0.9, delay: o.delay || 0, rot: rnd(-0.25, 0.25) });
  }
  function charm(x, y, kind) {
    const n = kind === 'seed' ? 8 : 6;
    for (let i = 0; i < n; i++) icon(kind, x + rnd(-26, 26), y + rnd(-16, 10), { delay: i * 0.05 });
    if (kind === 'seed') ring(x, y + 20, { rx0: 6, rx1: 40, ys: 0.34, col: '#ffe08a', w: 2, layer: 0, max: 0.6 });
  }

  // ── 플로팅 텍스트 ────────────────────────────────────────
  const TS = {
    dmg:    { size: 21, col: '#ffffff', stroke: '#241a10' },
    crit:   { size: 31, col: '#ffe066', stroke: '#3a1e00', tag: '급소!' },
    weak:   { size: 29, col: '#ffd08a', stroke: '#3a1400' },
    resist: { size: 17, col: '#9fb0b8', stroke: '#101418' },
    heal:   { size: 23, col: '#8cf07a', stroke: '#0f2a12' },
    block:  { size: 18, col: '#9fe0ff', stroke: '#08202c', shield: true },
    status: { size: 17, col: '#ffffff', stroke: '#160f14', pill: true },
    info:   { size: 16, col: '#f4e8c0', stroke: '#1a1208' },
    buff:   { size: 17, col: '#9fe0ff', stroke: '#08202c' },
    miss:   { size: 17, col: '#b8b8b8', stroke: '#141414' },
    counter:{ size: 17, col: '#ffc48a', stroke: '#2a1406' },
    heart:  { size: 18, col: '#ff9ab0', stroke: '#2a0a12' }
  };
  function text(x, y, str, kind, o) {
    const st = TS[kind] || TS.dmg;
    obj(Object.assign({
      k: 'text', x, y, str: String(str), kind, size: st.size, col: st.col, stroke: st.stroke,
      pill: !!st.pill, shield: !!st.shield, tag: st.tag || null,
      max: (kind === 'status' || kind === 'info' || kind === 'miss') ? 0.9 : 0.75,
      rise: 26, dx: 0, delay: 0
    }, o || {}));
  }
  // 데미지 숫자 — 배율·치명타·막음에 맞춰 크기와 색을 바꾼다
  function num(x, y, val, o) {
    o = o || {};
    const mult = o.mult || 1;
    let kind = 'dmg';
    if (o.crit) kind = 'crit';
    else if (mult > 1) kind = 'weak';
    else if (mult < 1) kind = 'resist';
    const str = String(val) + (mult > 1 ? ' ×2' : mult < 1 ? ' ×½' : '');
    text(x, y, str, kind, { dx: o.dx || 0, rise: o.crit ? 34 : 26, delay: o.delay || 0 });
    if (o.crit) { spark(x + 6, y + 8, { crit: true, color: '#ffe066' }); shake(3); hitstop(0.045); }
  }

  // ── 화면 흔들림 · 섬광 · 히트스톱 ─────────────────────────
  function shake(v) { shakeV = Math.min(18, Math.max(shakeV, v)); }
  function flash(col, a, decay) { flashObj = { col, a, decay: decay || 8 }; }
  function hitstop(t) { stopT = Math.max(stopT, t); }
  function shakeOffset() {
    if (shakeV <= 0.15) return { x: 0, y: 0 };
    return { x: rnd(-shakeV, shakeV), y: rnd(-shakeV, shakeV) * 0.7 };
  }

  // ── 업데이트 ─────────────────────────────────────────────
  function update(dt) {
    if (!(dt > 0)) return;
    if (frozen) return;
    if (dt > 0.06) dt = 0.06;
    if (stopT > 0) { stopT -= dt; return; }
    shakeV -= shakeV * dt * 11;
    if (shakeV < 0.15) shakeV = 0;
    if (flashObj) { flashObj.a -= dt * flashObj.decay; if (flashObj.a <= 0) flashObj = null; }
    for (const o of O) {
      o.t += dt;
      const a = age(o);
      if (a <= 0) continue;
      if (o.k === 'p') {
        if (o.k2 === 'homing') {
          const p = clamp(a / o.max, 0, 1);
          const e2 = eas(p);
          o.x = o.x0 + (o.tx - o.x0) * e2;
          o.y = o.y0 + (o.ty - o.y0) * e2 - Math.sin(p * Math.PI) * 16;
        } else {
          o.x += o.vx * dt; o.y += o.vy * dt;
          o.vy += o.g * dt;
          if (o.drag !== 1) { o.vx *= Math.pow(o.drag, dt * 60); o.vy *= Math.pow(o.drag, dt * 60); }
          o.rot += o.vr * dt;
        }
      } else if (o.k === 'icon') {
        o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 14 * dt;
      }
    }
    O = O.filter(o => o.t < o.delay + o.max);
  }

  // ── 그리기 ───────────────────────────────────────────────
  function drawLayer(g, layer) {
    for (const o of O) {
      if (o.layer !== layer) continue;
      if (o.t < o.delay) continue;
      drawObj(g, o);
    }
  }

  function alphaOf(o) {
    const p = prog(o);
    if (o.k === 'text' || o.k === 'icon') {
      if (p < 0.62) return 1;
      return clamp(1 - (p - 0.62) / 0.38, 0, 1);
    }
    return clamp(1 - Math.pow(p, 1.7), 0, 1);
  }

  function drawObj(g, o) {
    const p = prog(o), al = alphaOf(o), a = o.alpha === undefined ? 1 : o.alpha;
    switch (o.k) {
      case 'p': drawPart(g, o, p, al); break;
      case 'ring': {
        const r = o.rx0 + (o.rx1 - o.rx0) * eas(p);
        g.save();
        g.globalAlpha = al * a;
        g.strokeStyle = o.col; g.lineWidth = Math.max(0.8, o.w * (1 - p * 0.6));
        g.beginPath(); g.ellipse(o.x, o.y, Math.max(1, r), Math.max(1, r * o.ys), 0, 0, TAU); g.stroke();
        if (al > 0.35) {
          g.globalAlpha = al * a * 0.5; g.lineWidth = Math.max(0.8, o.w * 1.9);
          g.beginPath(); g.ellipse(o.x, o.y, Math.max(1, r), Math.max(1, r * o.ys), 0, 0, TAU); g.stroke();
        }
        g.restore();
        break;
      }
      case 'arc': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y); g.rotate(o.rot);
        g.strokeStyle = o.col; g.lineCap = 'butt';
        g.lineWidth = Math.max(1, o.w * (1 - p * 0.5));
        g.beginPath(); g.arc(0, 0, o.r * (1 + p * 0.35), o.a0, o.a1); g.stroke();
        g.globalAlpha = al * 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(0.7, o.w * 0.4);
        g.beginPath(); g.arc(0, 0, o.r * (1 + p * 0.35), o.a0 + 0.12, o.a1 - 0.12); g.stroke();
        g.restore();
        break;
      }
      case 'bolt': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y);
        const pts = o.pts || (o.pts = makeBolt(0, o.top, o.branches || 0));
        for (let pass = 0; pass < 3; pass++) {
          g.beginPath();
          g.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          if (pass === 0) { g.strokeStyle = o.col; g.lineWidth = o.w * 3.2; g.globalAlpha = al * 0.28; }
          else if (pass === 1) { g.strokeStyle = o.col2; g.lineWidth = o.w * 1.5; g.globalAlpha = al * 0.85; }
          else { g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, o.w * 0.6); g.globalAlpha = al; }
          g.stroke();
        }
        g.restore();
        break;
      }
      case 'pillar': {
        g.save();
        const h = o.y - o.top;
        const bands = 6;
        for (let i = 0; i < bands; i++) {
          const w = o.w * (1 - i * 0.13) * (0.55 + 0.45 * Math.sin(p * Math.PI));
          const al2 = (1 - i / bands) * 0.19 * (1 - p * 0.35);
          g.globalAlpha = al2;
          g.fillStyle = i < 2 ? o.col2 : o.col;
          g.fillRect(Math.round(o.x - w / 2), Math.round(o.top), Math.max(1, Math.round(w)), Math.round(h));
        }
        g.globalAlpha = al * 0.5;
        g.fillStyle = o.col2;
        g.fillRect(Math.round(o.x - o.w * 0.12), Math.round(o.top), Math.max(2, Math.round(o.w * 0.24)), Math.round(h));
        g.globalAlpha = al * 0.8;
        g.fillStyle = '#ffffff';
        g.fillRect(Math.round(o.x - 3), Math.round(o.top), 6, Math.round(h));
        // 위에서 내려오는 빛살 3줄
        g.globalAlpha = al * 0.3;
        for (let i = 0; i < 3; i++) {
          g.fillRect(Math.round(o.x - o.w / 2 + i * o.w / 3), Math.round(o.top), 2, Math.round(h));
        }
        g.restore();
        break;
      }
      case 'fog': {
        const r = o.r0 + (o.r1 - o.r0) * eas(p);
        g.save();
        g.globalAlpha = al * a * 0.5;
        g.fillStyle = o.col;
        for (let i = 0; i < 3; i++) {
          g.beginPath(); g.arc(o.x, o.y - i * 3, Math.max(1, r * (1 - i * 0.22)), 0, TAU); g.fill();
          g.globalAlpha *= 0.55;
        }
        g.restore();
        break;
      }
      case 'glow': {
        const r = o.r0 + (o.r1 - o.r0) * eas(p);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = al * a * 0.42 * (1 - p * 0.5);
        const gr = g.createRadialGradient(o.x, o.y, 1, o.x, o.y, Math.max(2, r));
        gr.addColorStop(0, o.col);
        gr.addColorStop(0.45, o.col2 || hexA(o.col, 0.55));
        gr.addColorStop(1, hexA(o.col, 0));
        g.fillStyle = gr;
        g.beginPath(); g.arc(o.x, o.y, Math.max(2, r), 0, TAU); g.fill();
        g.restore();
        break;
      }
      case 'crack': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y); g.rotate(o.ang || 0);
        const dir = o.dx === undefined ? 1 : o.dx;
        const pts = o.pts || (o.pts = [[0, 0], [dir * o.len * 0.3, -5], [dir * o.len * 0.55, 4], [dir * o.len * 0.8, -3], [dir * o.len, 2]]);
        g.strokeStyle = o.col; g.lineWidth = 3; g.lineJoin = 'miter';
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.stroke();
        g.strokeStyle = o.col2; g.lineWidth = 1;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1] - 1);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1] - 1);
        g.stroke();
        g.restore();
        break;
      }
      case 'hexc': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y);
        const r = o.r * (0.7 + eas(p) * 0.5);
        g.rotate(p * 0.7);
        g.strokeStyle = o.col; g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a2 = i / 6 * TAU;
          const x1 = Math.cos(a2) * r, y1 = Math.sin(a2) * r;
          i ? g.lineTo(x1, y1) : g.moveTo(x1, y1);
        }
        g.closePath(); g.stroke();
        g.globalAlpha = al * 0.16; g.fillStyle = o.col2;
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a2 = i / 6 * TAU;
          const x1 = Math.cos(a2) * r * 0.7, y1 = Math.sin(a2) * r * 0.7;
          i ? g.lineTo(x1, y1) : g.moveTo(x1, y1);
        }
        g.closePath(); g.fill();
        g.restore();
        break;
      }
      case 'sigil': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y);
        const r = o.r * (0.6 + eas(p) * 0.4);
        for (let i = 0; i < 6; i++) {
          if (p < i * 0.06) continue;
          const a0 = i / 6 * TAU - Math.PI / 2, a1 = (i + 1) / 6 * TAU - Math.PI / 2;
          const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
          const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r;
          g.globalAlpha = al * 0.26; g.strokeStyle = o.col; g.lineWidth = 10;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
          g.globalAlpha = al * (0.55 + 0.4 * Math.abs(Math.sin(p * 6 + i)));
          g.strokeStyle = o.col2; g.lineWidth = 4;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        }
        g.globalAlpha = al * 0.9; g.fillStyle = o.col2;
        for (let i = 0; i < 6; i++) {
          const a2 = i / 6 * TAU - Math.PI / 2;
          g.fillRect(Math.round(Math.cos(a2) * r) - 2, Math.round(Math.sin(a2) * r) - 2, 5, 5);
        }
        g.globalAlpha = al * 0.4; g.strokeStyle = o.col; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 0, r * 0.7, 0, TAU); g.stroke();
        g.restore();
        break;
      }
      case 'lance': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y); g.rotate(o.rot);
        const w = o.len * (0.4 + eas(p) * 0.8);
        g.fillStyle = o.col2 || '#fff';
        g.fillRect(-w / 2, -(o.w || 3) / 2 - 2, w, (o.w || 3) + 4);
        g.fillStyle = '#ffffff';
        g.fillRect(-w / 2, -(o.w || 3) / 2, w, o.w || 3);
        g.restore();
        break;
      }
      case 'burst': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y);
        g.fillStyle = o.col;
        for (let i = 0; i < 6; i++) {
          const a2 = i / 6 * TAU + 0.2;
          const r1 = 4 + p * o.r, r0 = 2 + p * o.r * 0.45;
          g.beginPath();
          g.moveTo(Math.cos(a2 - 0.09) * r0, Math.sin(a2 - 0.09) * r0);
          g.lineTo(Math.cos(a2) * r1, Math.sin(a2) * r1);
          g.lineTo(Math.cos(a2 + 0.09) * r0, Math.sin(a2 + 0.09) * r0);
          g.closePath(); g.fill();
        }
        g.restore();
        break;
      }
      case 'icon': {
        g.save();
        g.globalAlpha = al;
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        const bm = o.bm, s = o.s;
        const w = bm[0].length * s, h = bm.length * s;
        for (let ry = 0; ry < bm.length; ry++) {
          for (let cx = 0; cx < bm[ry].length; cx++) {
            if (bm[ry][cx] !== '#') continue;
            g.fillStyle = (ry < 2) ? o.col2 : o.col;
            g.fillRect(Math.round(-w / 2 + cx * s), Math.round(-h / 2 + ry * s), s, s);
          }
        }
        g.restore();
        break;
      }
      case 'text': drawText(g, o, p); break;
      default: break;
    }
  }

  function drawText(g, o, p) {
    const pop = 1 + 0.5 * Math.exp(-o.t * 26);
    const size = Math.round(o.size * pop);
    const y = o.y - o.rise * eas(clamp(p * 1.35, 0, 1));
    const x = o.x + (o.dx || 0) + (o.kind === 'crit' ? Math.sin(o.t * 90) * 2.2 : 0);
    const al = p < 0.6 ? 1 : clamp(1 - (p - 0.6) / 0.4, 0, 1);
    g.save();
    g.globalAlpha = al;
    g.font = '900 ' + size + 'px ' + FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!o.pill && (o.kind === 'dmg' || o.kind === 'weak' || o.kind === 'crit' || o.kind === 'counter' || o.kind === 'resist')) {
      // 숫자 뒤 어두운 받침 — 스프라이트 위에서도 읽히게
      const w = g.measureText(o.str).width + 12;
      g.globalAlpha = al * 0.33;
      g.fillStyle = '#150c08';
      g.fillRect(x - w / 2, y - size * 0.62, w, size * 1.22);
      g.globalAlpha = al;
    }
    if (o.pill) {
      const w = g.measureText(o.str).width + 16;
      const h = size + 9;
      g.fillStyle = 'rgba(18,10,16,.86)';
      const r = 3;
      g.fillRect(x - w / 2, y - h / 2, w, h);
      g.fillStyle = o.col; g.fillRect(x - w / 2, y - h / 2, 3, h);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1;
      g.strokeRect(x - w / 2 + 0.5, y - h / 2 + 0.5, w - 1, h - 1);
    }
    // 그림자 + 검은 외곽선 + 채움
    g.lineWidth = Math.max(3, Math.round(size * 0.22));
    g.lineJoin = 'round';
    g.strokeStyle = o.stroke;
    g.strokeText(o.str, x + 1.5, y + 2);
    g.strokeStyle = 'rgba(0,0,0,.9)';
    g.strokeText(o.str, x, y);
    g.fillStyle = o.col;
    g.fillText(o.str, x, y);
    if (o.shield) {
      // 파란 방패 글리프
      const sx = x - g.measureText(o.str).width / 2 - 12, sy = y - 6;
      g.fillStyle = '#9fe0ff';
      g.fillRect(sx, sy, 7, 6);
      g.beginPath(); g.moveTo(sx, sy + 6); g.lineTo(sx + 3.5, sy + 11); g.lineTo(sx + 7, sy + 6); g.closePath(); g.fill();
      g.fillStyle = '#e2f6ff'; g.fillRect(sx + 2, sy + 2, 3, 4);
    }
    if (o.tag) {
      g.font = '900 11px ' + FONT;
      g.fillStyle = '#ff7a5a';
      g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 3;
      const tx = x + g.measureText(o.str).width / 2 + 16;
      g.strokeText(o.tag, tx, y - size * 0.34);
      g.fillText(o.tag, tx, y - size * 0.34);
    }
    g.restore();
  }

  function drawPart(g, o, p, al) {
    const s = o.shape || 'px';
    const w = o.w * (s === 'icicle' || s === 'rock' ? 1 : 1), h = o.h || o.w;
    g.save();
    if (p > 0.7) g.globalAlpha = al * (1 - (p - 0.7) / 0.3);
    else if (p < 0.12 && s !== 'streak') { g.globalAlpha = al * (0.6 + p / 0.12 * 0.4); }
    else g.globalAlpha = al;
    switch (s) {
      case 'px': case 'dot':
        px(g, o.x - w / 2, o.y - h / 2, w, h, o.col);
        break;
      case 'shard':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        g.fillStyle = o.col; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-w / 2, -h / 2, w, Math.max(1, h * 0.28));
        break;
      case 'leaf':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        poly(g, [[-w / 2, 0], [0, -h / 2], [w / 2, 0], [0, h / 2]], o.col);
        g.fillStyle = 'rgba(255,255,255,.42)';
        g.fillRect(-w / 2 + 1, -1, w - 2, 1);
        break;
      case 'drop':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        g.fillStyle = o.col; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-w / 2, -h / 2, Math.max(1, w * 0.45), Math.max(1, h * 0.4));
        break;
      case 'streak':
        g.translate(o.x, o.y);
        if (o.vx || o.vy) g.rotate(Math.atan2(o.vy || 0, o.vx || 0));
        g.fillStyle = o.col; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-w / 2, -h / 2, w * 0.4, h);
        break;
      case 'plus':
        px(g, o.x - w / 2, o.y - h / 6, w, Math.max(1, h / 3), o.col);
        px(g, o.x - w / 6, o.y - h / 2, Math.max(1, w / 3), h, o.col);
        break;
      case 'cross':
        g.translate(o.x, o.y);
        g.fillStyle = o.col;
        g.fillRect(-w / 2, -1, w, 2); g.fillRect(-1, -w / 2, 2, w);
        g.fillStyle = '#ffffff'; g.fillRect(-1, -1, 2, 2);
        break;
      case 'bubble':
        g.translate(o.x, o.y);
        g.globalAlpha *= 0.9;
        g.strokeStyle = o.col; g.lineWidth = 1.5;
        g.beginPath(); g.arc(0, 0, w / 2, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-w / 4, -w / 4, 2, 2);
        break;
      case 'flame':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        poly(g, [[0, -h / 2], [w * 0.52, h * 0.18], [w * 0.2, h / 2], [-w * 0.2, h / 2], [-w * 0.52, h * 0.18]], o.col);
        poly(g, [[0, -h / 2 + 2], [w * 0.26, h * 0.1], [0, h * 0.36], [-w * 0.26, h * 0.1]], 'rgba(255,246,200,.85)');
        break;
      case 'rock':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        g.fillStyle = o.col;
        poly(g, [[-w / 2, -h / 4], [-w / 6, -h / 2], [w / 2, -h / 5], [w / 2, h / 2], [-w / 2, h / 3]], o.col);
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-w / 4, -h / 3, w / 3, 2);
        break;
      case 'icicle':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        poly(g, [[0, -h / 2], [w / 2, h / 4], [0, h / 2], [-w / 2, h / 4]], o.col);
        g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(-0.5, -h / 2, 1.5, h * 0.55);
        break;
      case 'ray':
        g.translate(o.x, o.y); g.rotate(o.rot || 0);
        poly(g, [[0, 0], [w, -h * 0.6], [w, h * 0.6]], o.col);
        break;
      default:
        px(g, o.x - w / 2, o.y - h / 2, w, h, o.col);
    }
    g.restore();
  }

  function makeBolt(dx, top, branches) {
    const pts = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([dx + (i === 0 || i === n ? 0 : rnd(-18, 18)), top * (1 - t)]);
    }
    return pts;
  }

  function drawFlash(g, w, h) {
    if (!flashObj || flashObj.a <= 0) return;
    g.save();
    g.globalAlpha = Math.min(0.55, flashObj.a);
    g.fillStyle = flashObj.col;
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  // ── 속성 → fx 매핑 ────────────────────────────────────────
  const TYPEFX = {
    grass: 'leaf', fire: 'fire', water: 'water', earth: 'earth', wind: 'wind',
    bolt: 'thunder', ice: 'ice', poison: 'poison', light: 'light', dark: 'dark'
  };
  function forType(type) { return TYPEFX[type] || 'multi'; }

  global.FX = {
    reset, count, update, freeze, skill, spark, lance, execute, drain, reflectStrike, shieldBreak,
    charm, icon, text, num, ring, part, shake, flash, hitstop, shakeOffset,
    drawLayer, drawFlash, alphaOf, PAL, forType, obj
  };
})(window);
