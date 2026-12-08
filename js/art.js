/* 《드루이드 판타지》 Phase 1 — 도트 아트 생성기
   외부 이미지 없이 캔버스로 그리는 타일·소품·스프라이트·아이콘.
   스타터 3종(9장)만 assets/ 의 크롭 PNG를 쓴다. */
(function (global) {
  'use strict';

  const TILE = 24;

  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctxOf(c) { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; }
  function px(g, x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); }
  function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function ell(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (let y = Math.ceil(-ry); y <= ry; y++) {
      const t = 1 - (y * y) / (ry * ry);
      if (t <= 0) continue;
      const half = Math.sqrt(t) * rx;
      g.fillRect(Math.round(cx - half), Math.round(cy + y), Math.max(1, Math.round(half * 2)), 1);
    }
  }
  function line(g, x0, y0, x1, y1, col) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      px(g, x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, Math.round(r + amt)));
    g = Math.max(0, Math.min(255, Math.round(g + amt)));
    b = Math.max(0, Math.min(255, Math.round(b + amt)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 실루엣 외곽선: 현재 알파 주변에 1px 진한 선을 깔아 픽셀아트 느낌을 준다
  function outline(c, col = '#2a1c12', diag = true) {
    const w = c.width, h = c.height;
    const src = ctxOf(c).getImageData(0, 0, w, h);
    const a = src.data;
    const out = cv(w, h), og = ctxOf(out);
    const img = og.createImageData(w, h);
    const d = img.data;
    const rgb = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
    const dirs = diag ? [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]] : [[1,0],[-1,0],[0,1],[0,-1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (a[i + 3] > 0) continue;
      let near = false;
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (a[(ny * w + nx) * 4 + 3] > 20) { near = true; break; }
      }
      if (near) { d[i] = rgb[0]; d[i+1] = rgb[1]; d[i+2] = rgb[2]; d[i+3] = 255; }
    }
    og.putImageData(img, 0, 0);
    og.drawImage(c, 0, 0);
    return out;
  }
  function copy(c) { const n = cv(c.width, c.height); ctxOf(n).drawImage(c, 0, 0); return o(n); }
  function o(c) { return c; }

  const PAL = {
    goodGrass: ['#6f9a3e', '#7cab48', '#5c8531', '#8cbb5a'],
    badGrass:  ['#6b6570', '#7a7380', '#57515d', '#857d8a'],
    dirt:      ['#b3854f', '#c49a62', '#9c7040', '#d6b183'],
    dirtB:     ['#8a7f74', '#948a7e', '#7b7167', '#a09689'],
    waterG:    ['#2f7fb0', '#3f97c7', '#25688f', '#8fd8ee'],
    waterB:    ['#3f5058', '#4a5f68', '#33424a', '#5f7884'],
    trunk:     ['#6b4a2e', '#7f5b38', '#543820', '#8c6a44'],
    leafG:     ['#2f6b33', '#3f8a3f', '#255427', '#57a84a'],
    leafB:     ['#55504f', '#66605c', '#413c3c', '#726b64'],
    wood:      ['#8a5a33', '#9c6a3e', '#6b4324', '#a97b4c'],
    thatch:    ['#c9a24a', '#dcb45d', '#a8833a', '#e8c97a'],
    roofG:     ['#3f7a5a', '#4f946c', '#2f5c43', '#63ab80'],
    stone:     ['#8d8b84', '#a3a199', '#6f6d67', '#bcbab1'],
    skin:      '#e8b98a', skinD: '#c99568',
    clothG:    ['#3f7a3a', '#4e9446', '#2f5c2c'],
    cloak:     ['#7a4f2a', '#8c5f34', '#5f3a1d']
  };

  // ── 바닥 타일 ──────────────────────────────────────────────
  function grassTile(st, v) {
    const c = cv(TILE, TILE), g = ctxOf(c);
    const P = st === 'good' ? PAL.goodGrass : PAL.badGrass;
    const base = shade(P[0], [-5, 0, 4, -3, 2, 5, -6, 1][v % 8]);
    rect(g, 0, 0, TILE, TILE, base);
    const r = rng(101 + v * 97 + (st === 'good' ? 0 : 9));
    // 아주 옅은 얼룩 (넓고 낮게)
    for (let i = 0; i < 2; i++) {
      const x = (r() * TILE) | 0, y = (r() * TILE) | 0;
      ell(g, x, y, 5 + r() * 4, 2 + r() * 2, shade(base, r() < 0.5 ? 3 : -3));
    }
    // 잔결
    for (let i = 0; i < 26; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, shade(base, r() < 0.5 ? 8 : -8));
    // 풀잎 다발
    for (let i = 0; i < 3; i++) {
      const x = 3 + ((r() * 17) | 0), y = 6 + ((r() * 13) | 0);
      if (st === 'good') {
        rect(g, x, y, 1, 3, shade(base, -14));
        px(g, x, y - 1, shade(base, 22));
        px(g, x - 1, y + 2, shade(base, -8));
      } else {
        rect(g, x, y, 1, 4, '#84796a');
        px(g, x + 1, y + 1, '#6f6558');
      }
    }
    if (st === 'bad' && v % 6 === 1) {
      ell(g, 7 + ((r() * 9) | 0), 13 + ((r() * 8) | 0), 3, 2, '#6b6052');
      for (let i = 0; i < 2; i++) px(g, 5 + i * 3, 15 + (i % 2), '#5b5145');
    }
    if (st === 'good' && v % 4 === 1) {
      const fx = 5 + ((r() * 12) | 0), fy = 6 + ((r() * 10) | 0);
      rect(g, fx, fy, 1, 2, '#3f7130');
      px(g, fx - 1, fy, '#f2e6a8'); px(g, fx + 2, fy, '#f2e6a8');
      px(g, fx + 1, fy - 1, '#f2f0d8'); px(g, fx + 1, fy + 1, '#e8c14a');
    }
    if (st === 'good' && v % 5 === 2) {
      const fx = 8 + ((r() * 10) | 0), fy = 8 + ((r() * 8) | 0);
      rect(g, fx, fy, 2, 2, '#d86a9a'); px(g, fx, fy, '#f4a8c4'); px(g, fx + 1, fy + 1, '#a83c6a');
      px(g, fx + 2, fy + 1, '#3f7130');
    }
    if (st === 'bad' && v % 6 === 2) {
      rect(g, 6, 14, 6, 2, '#7d6a56'); px(g, 7, 13, '#8d8171'); px(g, 11, 15, '#5f5348');
    }
    if (st === 'good' && v % 7 === 3) {
      px(g, 16, 5, '#e8e2c8'); px(g, 17, 5, '#c8c2a8'); px(g, 16, 6, '#c8c2a8');
      px(g, 4, 18, '#f2e6a8'); px(g, 3, 18, '#e8c14a'); px(g, 4, 17, '#fff8d8');
    }
    if (st === 'bad' && v % 8 === 3) {
      line(g, 4, 20, 9, 15, '#5b5145'); line(g, 9, 15, 12, 17, '#5b5145');
    }
    return c;
  }

  // 시트 가장자리에서도 이음새가 없도록 9번 복사해서 그린다
  function wrapEll(g, S, cx, cy, rx, ry, col) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      ell(g, cx + dx * S, cy + dy * S, rx, ry, col);
    }
  }
  function wrapRect(g, S, x, y, w, h, col) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      g.fillStyle = col; g.fillRect(x + dx * S, y + dy * S, w, h);
    }
  }

  function grassSheet(st, sv) {
    const S = 96, c = cv(S, S), g = ctxOf(c);
    const P = st === 'good' ? PAL.goodGrass : PAL.badGrass;
    rect(g, 0, 0, S, S, P[0]);
    const r = rng((st === 'good' ? 311 : 313) + sv * 7919);
    // 넓고 낮은 얼룩 — 잔디 결
    for (let i = 0; i < 10; i++) {
      const x = (r() * S) | 0, y = (r() * S) | 0;
      wrapEll(g, S, x, y, 4 + r() * 5, 2 + r() * 3, shade(P[0], r() < 0.5 ? 2 : -2));
    }
    // 중간 얼룩
    for (let i = 0; i < 60; i++) {
      const x = (r() * S) | 0, y = (r() * S) | 0;
      wrapEll(g, S, x, y, 2 + r() * 4, 1 + r() * 3, shade(P[0], r() < 0.5 ? 6 : -6));
    }
    for (let i = 0; i < 560; i++) px(g, (r() * S) | 0, (r() * S) | 0, shade(P[0], r() < 0.5 ? 9 : -9));
    // 풀잎 다발
    for (let i = 0; i < 54; i++) {
      const x = 2 + ((r() * (S - 4)) | 0), y = 4 + ((r() * (S - 8)) | 0);
      if (st === 'good') {
        const h = 3 + ((r() * 3) | 0);
        rect(g, x, y, 1, h, shade(P[0], -16));
        px(g, x, y - 1, P[3]);
        px(g, x - 1, y + Math.min(h, 3), shade(P[0], -6));
        if (r() < 0.4) px(g, x + 1, y + h - 1, shade(P[0], 14));
      } else {
        rect(g, x, y, 1, 4, '#8a8172');
        px(g, x + 1, y + 1, '#6f675c');
        if (r() < 0.3) px(g, x - 1, y + 2, '#7a7264');
      }
    }
    if (st === 'good') {
      // 들꽃·클로버·조약돌
      for (let i = 0; i < 11; i++) {
        const x = 4 + ((r() * (S - 8)) | 0), y = 4 + ((r() * (S - 8)) | 0);
        const col = ['#f2e6a8', '#f2f0d8', '#d86a9a', '#e8c14a', '#c8a8e0'][i % 5];
        rect(g, x, y + 2, 1, 2, '#3f7130');
        px(g, x - 1, y, col); px(g, x + 2, y, col); px(g, x + 1, y - 1, col); px(g, x + 1, y + 1, '#b08a2a');
      }
      for (let i = 0; i < 6; i++) {
        const x = 3 + ((r() * (S - 6)) | 0), y = 3 + ((r() * (S - 6)) | 0);
        px(g, x, y, '#8ccb62'); px(g, x + 1, y, '#6cae4e'); px(g, x, y + 1, '#6cae4e'); px(g, x + 1, y + 1, '#4f8a38');
      }
      for (let i = 0; i < 7; i++) {
        const x = 3 + ((r() * (S - 6)) | 0), y = 3 + ((r() * (S - 6)) | 0);
        px(g, x, y, '#cfc7a8'); px(g, x + 1, y, '#b0a888'); px(g, x, y + 1, '#b0a888');
      }
    } else {
      for (let i = 0; i < 9; i++) {
        const x = 3 + ((r() * (S - 12)) | 0), y = 3 + ((r() * (S - 12)) | 0);
        wrapEll(g, S, x + 3, y + 2, 4, 2, '#655f57');
        for (let k = 0; k < 3; k++) px(g, x + k * 3, y + 3 + (k % 2), '#544e47');
      }
      for (let i = 0; i < 6; i++) {
        const x = 4 + ((r() * (S - 14)) | 0), y = 6 + ((r() * (S - 14)) | 0);
        line(g, x, y, x + 6, y - 6, '#5b544c'); line(g, x + 6, y - 6, x + 9, y - 3, '#5b544c');
      }
      for (let i = 0; i < 5; i++) {
        const x = 3 + ((r() * (S - 6)) | 0), y = 3 + ((r() * (S - 6)) | 0);
        px(g, x, y, '#8a8274'); px(g, x + 1, y, '#726a5e');
      }
    }
    return c;
  }

  function forestSheet(st, sv) {
    const S = 96, c = cv(S, S), g = ctxOf(c);
    const P = st === 'good' ? PAL.goodGrass : PAL.badGrass;
    const base = shade(P[0], -8);
    rect(g, 0, 0, S, S, base);
    const r = rng((st === 'good' ? 907 : 911) + sv * 6151);
    // 뿌리 그늘
    for (let i = 0; i < 10; i++) {
      const x = (r() * S) | 0, y = (r() * S) | 0;
      wrapEll(g, S, x, y, 4 + r() * 5, 2 + r() * 3, shade(base, r() < 0.5 ? 3 : -3));
    }
    for (let i = 0; i < 480; i++) px(g, (r() * S) | 0, (r() * S) | 0, shade(base, r() < 0.5 ? 8 : -8));
    // 낙엽
    const leafCols = st === 'good' ? ['#a8742e', '#c08a34', '#8a5a22', '#d8a848'] : ['#6a6058', '#7d7168', '#5c534c', '#8a7e72'];
    for (let i = 0; i < 26; i++) {
      const x = 2 + ((r() * (S - 6)) | 0), y = 2 + ((r() * (S - 6)) | 0);
      const col = leafCols[(r() * 4) | 0];
      wrapRect(g, S, x, y, 2 + ((r() * 2) | 0), 1, col);
      if (r() < 0.4) px(g, x + 1, y + 1, shade(col, -18));
    }
    // 이끼·풀잎
    for (let i = 0; i < 16; i++) {
      const x = 2 + ((r() * (S - 4)) | 0), y = 4 + ((r() * (S - 8)) | 0);
      if (st === 'good') { rect(g, x, y, 1, 3, shade(base, -10)); px(g, x, y - 1, P[3]); }
      else { rect(g, x, y, 1, 3, '#7d7466'); }
    }
    if (st === 'good') {
      for (let i = 0; i < 4; i++) {
        const x = 6 + ((r() * (S - 12)) | 0), y = 6 + ((r() * (S - 12)) | 0);
        ell(g, x, y, 2, 1, '#e8dcc0'); px(g, x, y - 1, '#f4ecd8'); px(g, x, y + 1, '#c8b898');
      }
    }
    return c;
  }

  function pathSheet(st, sv) {
    const S = 96, c = cv(S, S), g = ctxOf(c);
    const P = st === 'good' ? PAL.dirt : PAL.dirtB;
    rect(g, 0, 0, S, S, P[0]);
    const r = rng((st === 'good' ? 617 : 619) + sv * 5381);
    for (let i = 0; i < 12; i++) {
      const x = (r() * S) | 0, y = (r() * S) | 0;
      wrapEll(g, S, x, y, 4 + r() * 5, 2 + r() * 3, shade(P[0], r() < 0.5 ? 4 : -4));
    }
    for (let i = 0; i < 380; i++) px(g, (r() * S) | 0, (r() * S) | 0, shade(P[0], r() < 0.5 ? 11 : -11));
    // 자갈
    for (let i = 0; i < 22; i++) {
      const x = 4 + ((r() * (S - 10)) | 0), y = 4 + ((r() * (S - 10)) | 0), w = 4 + ((r() * 5) | 0);
      wrapEll(g, S, x, y, w / 2, 2.2, P[2]);
      wrapRect(g, S, x - 2, y - 2, Math.max(1, w - 3), 1, P[3]);
    }
    if (st === 'good') {
      for (let i = 0; i < 8; i++) {
        const x = 4 + ((r() * (S - 8)) | 0), y = 4 + ((r() * (S - 8)) | 0);
        px(g, x, y, '#d8c49a'); px(g, x + 1, y, '#c0aa80');
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const x = 8 + ((r() * 74) | 0), y = 8 + ((r() * 74) | 0);
        line(g, x, y, x + 8, y - 8, '#6f675c'); line(g, x + 8, y - 8, x + 12, y - 6, '#6f675c');
      }
    }
    return c;
  }

  function pathTile(st, v) {
    const c = cv(TILE, TILE), g = ctxOf(c);
    const P = st === 'good' ? PAL.dirt : PAL.dirtB;
    const base = shade(P[0], [-4, 0, 3, -2, 4, -5, 1, 2][(v || 0) % 8]);
    rect(g, 0, 0, TILE, TILE, base);
    const r = rng(st === 'good' ? 7 + (v || 0) * 31 : 8);
    for (let i = 0; i < 34; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, shade(base, r() < 0.5 ? 11 : -11));
    for (let i = 0; i < 3; i++) {
      const x = 4 + ((r() * 15) | 0), y = 4 + ((r() * 15) | 0), w = 4 + ((r() * 4) | 0);
      ell(g, x, y, w / 2, 2.2, P[2]);
      rect(g, x - 2, y - 2, Math.max(1, w - 3), 1, P[3]);
    }
    if (st !== 'good') { line(g, 3, 20, 10, 12, '#6f675c'); line(g, 10, 12, 14, 14, '#6f675c'); }
    return c;
  }

  function waterTile(st, f) {
    const c = cv(TILE, TILE), g = ctxOf(c);
    const P = st === 'good' ? PAL.waterG : PAL.waterB;
    rect(g, 0, 0, TILE, TILE, P[0]);
    const r = rng(31 + f + (st === 'good' ? 0 : 101));
    // 깊이 얼룩
    for (let i = 0; i < 3; i++) {
      const x = (r() * TILE) | 0, y = (r() * TILE) | 0;
      ell(g, x, y, 5 + r() * 5, 3 + r() * 2, P[2]);
    }
    for (let i = 0; i < 34; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, shade(P[0], r() < 0.5 ? 8 : -8));
    // 물결 마루
    for (let i = 0; i < 5; i++) {
      const y = 2 + ((r() * 20) | 0), x = (r() * 16) | 0;
      const w = 4 + ((r() * 5) | 0);
      rect(g, x, y, w, 1, st === 'good' ? P[3] : P[1]);
      if (st === 'good') px(g, x + w - 1, y + 1, shade(P[3], -30));
    }
    if (st === 'good' && f === 1) {
      px(g, 6, 6, '#e8f8ff'); px(g, 7, 5, '#e8f8ff'); px(g, 17, 14, '#d0f0ff');
    }
    if (st !== 'good') {
      // 죽은 물: 거품·부유물
      for (let i = 0; i < 3; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, '#6b7a72');
    }
    return c;
  }

  function edgeFringe(st, dir) {
    const c = cv(TILE, 7), g = ctxOf(c);
    const P = st === 'good' ? PAL.goodGrass : PAL.badGrass;
    const r = rng(771 + dir * 13 + (st === 'good' ? 0 : 5));
    for (let x = 0; x < TILE; x++) {
      const hgt = 2 + ((r() * 4) | 0);
      for (let k = 0; k < hgt; k++) {
        const col = r() < 0.3 ? P[1] : (r() < 0.5 ? P[0] : shade(P[0], -8));
        g.fillStyle = col;
        g.fillRect(x, k, 1, 1);
      }
      if (r() < 0.18) g.fillRect(x, 0, 1, hgt + 2);
    }
    if (dir === 'left') { const n = cv(7, TILE); const ng = ctxOf(n); ng.translate(7, 0); ng.rotate(Math.PI / 2); ng.drawImage(c, 0, 0); return n; }
    if (dir === 'right') { const n = cv(7, TILE); const ng = ctxOf(n); ng.translate(0, TILE); ng.rotate(-Math.PI / 2); ng.drawImage(c, 0, 0); return n; }
    if (dir === 'bottom') { const n = cv(TILE, 7); const ng = ctxOf(n); ng.translate(TILE, 7); ng.rotate(Math.PI); ng.drawImage(c, 0, 0); return n; }
    return c;
  }

  function bushTile(st, v) {
    const c = grassTile(st, v), g = ctxOf(c);
    const P = st === 'good' ? PAL.leafG : PAL.leafB;
    const r = rng(401 + v);
    const clumps = [[6, 16], [13, 14], [19, 17]];
    for (const [x, y] of clumps) {
      ell(g, x, y + 2, 6, 5, P[2]);
      ell(g, x, y, 5, 4, P[0]);
      ell(g, x - 1, y - 2, 3, 2, P[1]);
      px(g, x - 2, y - 3, P[3]);
    }
    if (st === 'good') {
      for (let i = 0; i < 5; i++) {
        const x = 3 + ((r() * 18) | 0), y = 12 + ((r() * 8) | 0);
        px(g, x, y, ['#d84a5a', '#e8c14a', '#f2f0d8'][i % 3]);
      }
      px(g, 10, 10, '#8ccb62'); px(g, 11, 10, '#6cae4e');
    } else {
      for (let i = 0; i < 6; i++) line(g, 5 + i * 4, 18, 6 + i * 4, 12, '#8a8172');
    }
    return c;
  }

  function poisonTile(st) {
    const c = cv(TILE, TILE), g = ctxOf(c);
    rect(g, 0, 0, TILE, TILE, '#4a3a52');
    const r = rng(77);
    for (let i = 0; i < 50; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, ['#5a4a62', '#3f3146', '#6b5470'][(r() * 3) | 0]);
    for (let i = 0; i < 3; i++) {
      const x = 3 + ((r() * 16) | 0), y = 4 + ((r() * 14) | 0);
      ell(g, x, y, 3, 2, '#7f5a90'); px(g, x, y - 1, '#a87cc0');
    }
    if (st === 'good') {
      rect(g, 0, 0, TILE, TILE, '#3f97c7');
      for (let i = 0; i < 3; i++) rect(g, 3 + ((r() * 12) | 0), 4 + ((r() * 14) | 0), 5, 1, '#8fd8ee');
    }
    return c;
  }

  function altarGround(st) {
    const c = cv(TILE, TILE), g = ctxOf(c);
    const P = st === 'good' ? PAL.goodGrass : PAL.badGrass;
    rect(g, 0, 0, TILE, TILE, P[0]);
    const r = rng(55);
    for (let i = 0; i < 24; i++) px(g, (r() * TILE) | 0, (r() * TILE) | 0, shade(P[0], r() < 0.5 ? 8 : -8));
    for (let i = 0; i < 3; i++) {
      const x = 3 + ((r() * 16) | 0), y = 4 + ((r() * 14) | 0);
      ell(g, x, y, 3, 2, st === 'good' ? '#a3a199' : '#6f6d67');
      rect(g, x - 1, y - 1, 4, 1, st === 'good' ? '#bcbab1' : '#8a8781');
    }
    return c;
  }

  function bridgeTile() {
    const c = cv(TILE, TILE), g = ctxOf(c);
    rect(g, 0, 0, TILE, TILE, '#6b4526');
    for (let i = 0; i < 6; i++) rect(g, 0, i * 4, TILE, 3, i % 2 ? '#8c5f34' : '#9c6a3e');
    for (let i = 0; i < 6; i++) px(g, 2 + i * 4, 0, '#5f3a1d');
    rect(g, 0, 0, 2, TILE, '#5f3a1d'); rect(g, TILE - 2, 0, 2, TILE, '#5f3a1d');
    return c;
  }

  // ── 소품 ──────────────────────────────────────────────────
  function tree(st, v) {
    const w = 40, h = 58, c = cv(w, h), g = ctxOf(c);
    const T = PAL.trunk, L = st === 'good' ? PAL.leafG : PAL.leafB;
    const bx = 20;
    // 그림자
    ell(g, bx, h - 3, 13, 4, 'rgba(20,26,16,.25)');
    // 뿌리
    rect(g, bx - 4, h - 9, 9, 7, T[2]);
    rect(g, bx - 7, h - 4, 5, 3, T[2]); rect(g, bx + 3, h - 4, 5, 3, T[2]);
    // 줄기
    rect(g, bx - 3, h - 26, 7, 20, T[0]);
    rect(g, bx - 3, h - 26, 3, 20, T[1]);
    rect(g, bx - 1, h - 22, 1, 9, T[3]);
    if (st === 'good') {
      if (v === 2) { ell(g, bx, h - 34, 20, 13, L[2]); ell(g, bx - 2, h - 37, 15, 10, L[0]); ell(g, bx + 9, h - 31, 8, 6, L[1]); ell(g, bx - 12, h - 32, 7, 5, L[1]); px(g, bx - 8, h - 26, '#e04a4a'); px(g, bx + 12, h - 36, '#e8c14a'); return outline(c, '#20301c'); }
      ell(g, bx, h - 38, 17, 14, L[2]);
      ell(g, bx - 1, h - 41, 15, 12, L[0]);
      ell(g, bx - 5, h - 45, 9, 7, L[1]);
      ell(g, bx + 8, h - 35, 7, 6, L[1]);
      ell(g, bx - 10, h - 36, 6, 5, L[0]);
      const r = rng(900 + v);
      for (let i = 0; i < 22; i++) {
        const x = bx - 15 + ((r() * 30) | 0), y = h - 54 + ((r() * 24) | 0);
        if (x < 1 || x > w - 2 || y < 1) continue;
        px(g, x, y, L[3]); px(g, x, y + 1, L[1]);
      }
      px(g, bx - 9, h - 31, '#e04a4a'); px(g, bx + 10, h - 42, '#e04a4a'); px(g, bx + 2, h - 50, '#e8c14a');
    } else {
      g.strokeStyle = T[2]; g.lineCap = 'butt';
      const br = (x, y, dx, dy, wd) => {
        g.lineWidth = wd;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
      };
      br(bx - 1, h - 24, -10, -15, 3); br(bx - 11, h - 39, -6, -8, 2);
      br(bx + 1, h - 25, 10, -14, 3); br(bx + 11, h - 39, 6, -9, 2);
      br(bx, h - 26, -2, -18, 3); br(bx - 2, h - 44, -7, -7, 2);
      br(bx - 1, h - 38, 7, -12, 2);
      g.strokeStyle = T[0];
      br(bx, h - 26, 2, -17, 2);
      const r = rng(900 + v);
      for (let i = 0; i < 8; i++) {
        const x = bx - 15 + ((r() * 30) | 0), y = h - 52 + ((r() * 16) | 0);
        px(g, x, y, '#8d8171');
      }
    }
    return outline(c, st === 'good' ? '#20301c' : '#241f28');
  }

  function stump(st) {
    const c = cv(26, 22), g = ctxOf(c);
    rect(g, 5, 8, 16, 12, PAL.trunk[0]);
    ell(g, 13, 8, 8, 4, PAL.trunk[1]);
    ell(g, 13, 8, 5, 2, PAL.trunk[2]);
    rect(g, 5, 8, 16, 1, PAL.trunk[3]);
    if (st === 'good') { rect(g, 13, 7, 2, 3, '#4c8438'); px(g, 15, 5, '#5c9e45'); px(g, 16, 6, '#3f7130'); }
    else { line(g, 8, 10, 11, 16, '#543820'); }
    return outline(c, '#2a1c12');
  }

  function rock(st) {
    const c = cv(24, 17), g = ctxOf(c);
    ell(g, 12, 10, 10, 7, st === 'good' ? '#8d8b84' : '#77736e');
    ell(g, 11, 8, 7, 4, st === 'good' ? '#a3a199' : '#8a857f');
    rect(g, 6, 13, 12, 3, '#6f6d67');
    px(g, 8, 7, '#bcbab1'); px(g, 14, 6, '#bcbab1');
    return outline(c, '#2a2a26');
  }

  function sign() {
    const c = cv(20, 30), g = ctxOf(c);
    rect(g, 9, 12, 2, 17, PAL.wood[2]);
    rect(g, 2, 3, 16, 11, PAL.wood[0]);
    rect(g, 2, 3, 16, 2, PAL.wood[1]);
    rect(g, 2, 3, 16, 11, 'rgba(0,0,0,0)');
    rect(g, 4, 6, 12, 1, '#6b4324'); rect(g, 4, 9, 9, 1, '#6b4324');
    return outline(c, '#2a1c12');
  }

  function lamp() {
    const c = cv(14, 40), g = ctxOf(c);
    rect(g, 6, 12, 2, 26, '#4a3a2a');
    rect(g, 4, 4, 6, 8, '#4a3a2a');
    rect(g, 5, 5, 4, 6, '#f2d98a');
    rect(g, 5, 6, 2, 4, '#fff6c8');
    rect(g, 3, 2, 8, 2, '#5a4a3a');
    px(g, 7, 13, '#f2d98a');
    return outline(c, '#241a12');
  }

  function well() {
    const c = cv(40, 46), g = ctxOf(c);
    // 돌 바닥
    ell(g, 20, 34, 16, 8, '#6f6d67');
    ell(g, 20, 32, 14, 6, '#8d8b84');
    ell(g, 20, 31, 10, 4, '#2f3a40');
    rect(g, 6, 32, 28, 8, '#8d8b84');
    for (let i = 0; i < 4; i++) rect(g, 6 + i * 7, 33, 1, 7, '#6f6d67');
    // 기둥 + 지붕
    rect(g, 10, 12, 3, 20, PAL.wood[0]);
    rect(g, 27, 12, 3, 20, PAL.wood[0]);
    ell(g, 20, 10, 15, 8, PAL.roofG[0]);
    ell(g, 20, 8, 12, 6, PAL.roofG[1]);
    rect(g, 5, 12, 30, 3, PAL.roofG[2]);
    rect(g, 19, 13, 2, 6, '#8c5f34'); rect(g, 17, 19, 6, 4, '#6b4324');
    return outline(c, '#2a1c12');
  }

  function house(kind) {
    const c = cv(100, 96), g = ctxOf(c);
    const wall = PAL.wood, roof = kind === 'green' ? PAL.roofG : PAL.thatch;
    // 벽
    rect(g, 10, 40, 80, 50, wall[0]);
    for (let i = 0; i < 10; i++) rect(g, 10, 42 + i * 5, 80, 1, wall[2]);
    for (let i = 0; i < 8; i++) rect(g, 14 + i * 10, 40, 1, 50, wall[2]);
    rect(g, 10, 40, 80, 4, wall[1]);
    rect(g, 8, 86, 84, 6, '#6b6156');
    // 지붕
    if (kind === 'green') {
      for (let i = 0; i < 7; i++) rect(g, 4 + i * 2, 12 + i * 4, 92 - i * 4, 5, i % 2 ? roof[0] : roof[1]);
      rect(g, 2, 36, 96, 6, roof[2]);
      rect(g, 46, 2, 8, 12, '#6f6d67'); // 굴뚝
      rect(g, 45, 1, 10, 3, '#8d8b84');
    } else {
      for (let i = 0; i < 8; i++) {
        const inset = i * 3;
        rect(g, 2 + inset, 10 + i * 4, 96 - inset * 2, 5, i % 2 ? roof[0] : roof[1]);
        const r = rng(600 + i);
        for (let k = 0; k < 20; k++) px(g, 4 + inset + ((r() * (88 - inset * 2)) | 0), 10 + i * 4 + ((r() * 4) | 0), roof[2]);
      }
      rect(g, 0, 38, 100, 5, roof[2]);
    }
    // 창문
    rect(g, 20, 52, 16, 14, '#3a2a1c');
    rect(g, 21, 53, 14, 12, '#f2d98a');
    rect(g, 27, 53, 2, 12, '#6b4324'); rect(g, 21, 58, 14, 2, '#6b4324');
    rect(g, 64, 52, 16, 14, '#3a2a1c');
    rect(g, 65, 53, 14, 12, '#8fd8ee');
    rect(g, 71, 53, 2, 12, '#6b4324'); rect(g, 65, 58, 14, 2, '#6b4324');
    // 문
    rect(g, 42, 60, 18, 30, '#3a2a1c');
    rect(g, 43, 61, 16, 29, '#7a4f2a');
    rect(g, 45, 63, 12, 12, '#8c5f34');
    rect(g, 45, 76, 12, 1, '#6b4324');
    px(g, 55, 76, '#e8c14a');
    // 화분
    rect(g, 12, 80, 10, 6, '#9c6a3e');
    rect(g, 13, 78, 8, 3, '#4c8438'); px(g, 15, 77, '#d86a9a'); px(g, 18, 77, '#e8c14a');
    rect(g, 78, 80, 10, 6, '#9c6a3e');
    rect(g, 79, 78, 8, 3, '#4c8438'); px(g, 81, 77, '#e8c14a');
    return outline(c, '#241a12');
  }

  function fenceH() {
    const c = cv(24, 18), g = ctxOf(c);
    rect(g, 2, 3, 3, 14, PAL.wood[0]); rect(g, 19, 3, 3, 14, PAL.wood[0]);
    rect(g, 0, 7, 24, 2, PAL.wood[1]); rect(g, 0, 12, 24, 2, PAL.wood[1]);
    return outline(c, '#2a1c12');
  }

  function altar(st) {
    const w = 96, h = 96, c = cv(w, h), g = ctxOf(c);
    const S = PAL.stone;
    const good = st === 'good';
    // 단(臺) — 돌 테두리 + 안쪽 흙
    ell(g, 48, 82, 44, 14, good ? '#6f6d67' : '#5b5560');
    ell(g, 48, 80, 43, 13, good ? '#a3a199' : '#7b7684');
    ell(g, 48, 79, 37, 10, good ? '#8d8b84' : '#6a6470');
    ell(g, 48, 78, 31, 8, good ? '#5f9e48' : '#4f4757');
    // 세워진 돌 8개
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const x = 48 + Math.cos(a) * 38, y = 78 + Math.sin(a) * 11;
      const hh = i % 2 ? 7 : 9;
      rect(g, x - 3, y - hh, 6, hh + 3, good ? S[0] : '#6a6470');
      rect(g, x - 2, y - hh, 3, 2, good ? S[1] : '#7d7784');
      if (good) px(g, x - 1, y - hh - 1, '#e8f0d8');
    }
    const T = PAL.trunk;
    if (!good) {
      // 검은 씨앗을 삼킨 고목
      rect(g, 43, 32, 12, 44, '#453a34');
      rect(g, 43, 32, 4, 44, '#564840');
      line(g, 45, 38, 32, 20, '#3a302b'); line(g, 32, 20, 24, 14, '#3a302b');
      line(g, 51, 36, 66, 16, '#3a302b'); line(g, 66, 16, 74, 12, '#3a302b');
      line(g, 47, 46, 34, 36, '#3a302b');
      rect(g, 37, 74, 24, 7, '#453a34');
      ell(g, 49, 55, 8, 10, '#241a2c');
      ell(g, 49, 54, 5, 6, '#4a2a6a');
      px(g, 47, 51, '#a87cc0'); px(g, 51, 57, '#a87cc0');
      ell(g, 45, 44, 3, 2, '#c85a4a'); ell(g, 53, 44, 3, 2, '#c85a4a');
      line(g, 38, 70, 30, 66, '#3a302b'); line(g, 60, 72, 68, 68, '#3a302b');
    } else {
      // 다시 자란 어린 나무
      rect(g, 45, 44, 8, 34, T[0]);
      rect(g, 45, 44, 3, 34, T[1]);
      rect(g, 49, 44, 2, 34, T[2]);
      line(g, 46, 50, 38, 42, T[2]); line(g, 51, 48, 59, 40, T[2]);
      ell(g, 49, 34, 17, 11, PAL.leafG[2]);
      ell(g, 48, 32, 14, 9, PAL.leafG[0]);
      ell(g, 43, 29, 8, 5, PAL.leafG[1]);
      ell(g, 57, 35, 7, 4, PAL.leafG[1]);
      px(g, 41, 35, '#e04a4a'); px(g, 57, 30, '#e8c14a'); px(g, 50, 39, '#e04a4a');
      line(g, 47, 78, 36, 83, T[2]); line(g, 52, 78, 63, 83, T[2]);
      // 씨앗 빛
      const gg = g.createRadialGradient(49, 79, 1, 49, 79, 24);
      gg.addColorStop(0, 'rgba(200,255,220,.95)'); gg.addColorStop(0.5, 'rgba(140,230,170,.35)'); gg.addColorStop(1, 'rgba(140,230,170,0)');
      g.fillStyle = gg; g.fillRect(25, 55, 48, 48);
      ell(g, 49, 79, 3, 3, '#e0ffe8');
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        px(g, 48 + Math.cos(a) * 30, 79 + Math.sin(a) * 9, '#f2f0d8');
      }
    }
    return outline(c, '#221a14');
  }

  function flowerBed(st) {
    const c = cv(24, 12), g = ctxOf(c);
    const cols = st === 'good' ? ['#d86a9a', '#e8c14a', '#f2f0d8', '#a87cc0'] : ['#7a6a5a', '#8d8171'];
    const r = rng(11);
    for (let i = 0; i < 7; i++) {
      const x = 2 + ((r() * 20) | 0), y = 4 + ((r() * 6) | 0);
      px(g, x, y + 2, '#3f7130'); px(g, x, y, cols[(r() * cols.length) | 0]);
      px(g, x + 1, y + 1, cols[(r() * cols.length) | 0]);
    }
    return c;
  }

  // ── 소환수 (절차 도트) ─────────────────────────────────────
  const EYE = '#2a1c12';

  function mushroomArt(stage) {
    const c = cv(64, 64), g = ctxOf(c);
    const S = stage;
    const cap = ['#b8543f', '#a8483a', '#9a3e34'][S - 1];
    const capHi = ['#d9765c', '#cc6a58', '#bd5a4c'][S - 1];
    const capDk = ['#7d3126', '#732c24', '#68281f'][S - 1];
    const stem = ['#f2e0b8', '#ecd6a8', '#e4c894'][S - 1];
    const stemDk = ['#d4bc8c', '#ccb280', '#c0a672'][S - 1];
    const cy = [31, 28, 26][S - 1];
    const capR = [16, 21, 26][S - 1];
    const capRy = [10, 13, 15][S - 1];
    // 그림자
    ell(g, 32, 60, S === 1 ? 12 : 16, 3, 'rgba(20,20,20,.22)');
    // 발
    ell(g, 25, 56, 6, 4, stemDk); ell(g, 39, 56, 6, 4, stemDk);
    // 몸통 (아래로 갈수록 좁아지는 버섯대)
    const bw = [11, 13, 14][S - 1];
    for (let y = cy; y < 55; y++) {
      const t = (y - cy) / (55 - cy);
      const w = Math.round(bw * (1 - t * 0.18));
      rect(g, 32 - w, y, w * 2, 1, stem);
      rect(g, 32 + Math.round(w * 0.35), y, Math.round(w * 0.65), 1, stemDk);
    }
    // 버섯대 치마
    ell(g, 32, cy + 9, bw + 2, 4, stemDk);
    ell(g, 32, cy + 8, bw, 3, stem);
    // 갓
    ell(g, 32, cy, capR, capRy, capDk);
    ell(g, 32, cy - 1, capR - 1, capRy - 1, cap);
    ell(g, 30, cy - 3, capR - 5, capRy - 5, capHi);
    // 갓 테두리
    rect(g, 32 - capR + 2, cy + capRy - 3, (capR - 2) * 2, 2, capDk);
    // 무늬
    const spots = [[32, cy - 4, 3], [22, cy + 1, 3], [43, cy + 2, 2], [26, cy - 8, 2], [40, cy - 7, 2]];
    for (const [x, y, r] of spots) { ell(g, x, y, r + 1, r + 1, '#f8e8cc'); ell(g, x, y, r, r - 1, '#fff6e0'); }
    // 얼굴 (갓 아래 몸통에)
    const ey = cy + capRy + 3;
    ell(g, 27, ey, 3, 4, '#2a1c12'); ell(g, 37, ey, 3, 4, '#2a1c12');
    px(g, 26, ey - 1, '#fff'); px(g, 36, ey - 1, '#fff');
    px(g, 27, ey - 2, '#fff'); px(g, 37, ey - 2, '#fff');
    px(g, 22, ey + 4, 'rgba(220,110,110,.55)'); px(g, 42, ey + 4, 'rgba(220,110,110,.55)');
    rect(g, 30, ey + 6, 5, 1, '#8a4a3a');
    if (S >= 2) {
      // 팔
      ell(g, 18, ey + 5, 4, 6, stem); ell(g, 46, ey + 5, 4, 6, stem);
      ell(g, 18, ey + 10, 4, 3, stemDk); ell(g, 46, ey + 10, 4, 3, stemDk);
    }
    if (S === 3) {
      // 작은 버섯 왕관
      ell(g, 19, cy - 16, 7, 5, '#b8543f'); ell(g, 18, cy - 17, 5, 3, '#d9765c');
      rect(g, 18, cy - 12, 2, 4, stem);
      ell(g, 45, cy - 15, 7, 5, '#a8483a'); ell(g, 44, cy - 16, 5, 3, '#cc6a58');
      rect(g, 44, cy - 11, 2, 4, stem);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = '#e8d0f0';
        g.fillRect(6 + i * 6, 8 + (i % 3) * 5, 2, 2);
      }
    }
    return outline(c, '#2a1c12');
  }

  function vineArt(stage) {
    const c = cv(64, 64), g = ctxOf(c);
    const S = stage;
    const A = '#4c8438', B = '#5fa04a', D = '#2f5c2c', L = '#86cc60';
    ell(g, 32, 60, S === 1 ? 11 : 16, 3, 'rgba(20,24,16,.25)');
    const face = (hx, hy, r) => {
      ell(g, hx - 4, hy, 3, 4, '#2a1c12'); ell(g, hx + 4, hy, 3, 4, '#2a1c12');
      px(g, hx - 4, hy - 2, '#fff'); px(g, hx + 4, hy - 2, '#fff');
      px(g, hx - 1, hy + 5, '#8a4a3a'); px(g, hx + 1, hy + 5, '#8a4a3a');
      px(g, hx - 8, hy + 3, 'rgba(224,120,140,.55)'); px(g, hx + 8, hy + 3, 'rgba(224,120,140,.55)');
    };
    if (S === 1) {
      // 몸통
      ell(g, 32, 44, 12, 11, D);
      ell(g, 32, 43, 11, 10, A);
      ell(g, 29, 40, 7, 6, B);
      // 머리
      ell(g, 32, 27, 10, 9, D);
      ell(g, 32, 26, 8, 7, A);
      ell(g, 30, 23, 5, 3, B);
      face(32, 26, 8);
      // 잎 크레스트
      ell(g, 23, 18, 5, 3, A); ell(g, 41, 18, 5, 3, A);
      ell(g, 22, 16, 3, 2, L); ell(g, 42, 16, 3, 2, L);
      rect(g, 31, 17, 2, 5, D);
      // 덩굴 팔 (몸에서 이어짐)
      line(g, 21, 42, 14, 47, D); line(g, 43, 42, 50, 47, D);
      ell(g, 13, 48, 4, 3, A); ell(g, 51, 48, 4, 3, A);
      px(g, 12, 46, L); px(g, 52, 46, L);
      // 발
      ell(g, 26, 55, 5, 3, D); ell(g, 38, 55, 5, 3, D);
    } else if (S === 2) {
      // S자 몸통
      const pts = [[30, 54], [25, 48], [27, 41], [33, 37], [35, 32]];
      for (const [x, y] of pts) ell(g, x, y, 9, 8, D);
      for (const [x, y] of pts) ell(g, x, y - 1, 8, 7, A);
      for (const [x, y] of pts) ell(g, x - 3, y - 3, 3, 2, B);
      // 머리
      ell(g, 35, 24, 12, 10, D);
      ell(g, 35, 23, 10, 8, A);
      ell(g, 32, 19, 6, 4, B);
      face(35, 23, 10);
      // 잎 크레스트
      ell(g, 46, 15, 6, 3, A); ell(g, 48, 12, 4, 2, L);
      ell(g, 25, 14, 5, 3, A); ell(g, 23, 11, 3, 2, L);
      // 팔
      line(g, 25, 36, 17, 42, D); line(g, 45, 34, 51, 40, D);
      ell(g, 16, 43, 4, 3, A); ell(g, 52, 41, 4, 3, A);
    } else {
      // 덩굴룡
      const pts = [[26, 52], [20, 45], [25, 37], [35, 33], [39, 27]];
      for (const [x, y] of pts) ell(g, x, y, 12, 10, D);
      for (const [x, y] of pts) ell(g, x, y - 1, 10, 8, A);
      for (const [x, y] of pts) ell(g, x - 3, y - 3, 4, 3, B);
      // 머리
      ell(g, 37, 20, 14, 11, D);
      ell(g, 37, 19, 12, 9, A);
      ell(g, 34, 15, 7, 4, B);
      face(37, 19, 12);
      // 뿔
      line(g, 28, 11, 23, 3, D); line(g, 23, 3, 20, 2, D);
      line(g, 46, 11, 51, 3, D); line(g, 51, 3, 54, 2, D);
      // 잎 갈기 + 꽃
      ell(g, 22, 24, 7, 4, B); ell(g, 52, 22, 7, 4, B);
      ell(g, 23, 17, 4, 3, L); ell(g, 51, 16, 4, 3, L);
      ell(g, 49, 37, 5, 5, '#d86a9a'); ell(g, 48, 36, 3, 3, '#f4a8c4'); px(g, 49, 37, '#e8c14a');
      ell(g, 22, 57, 6, 3, D); ell(g, 34, 57, 6, 3, D);
    }
    return outline(c, '#20301c');
  }

  function dandelionArt(stage) {
    const c = cv(64, 64), g = ctxOf(c);
    const S = stage;
    const stem = '#6f9c52', leaf = '#4c8438', leafL = '#7fc45a';
    const by = [33, 29, 25][S - 1], pr = [13, 17, 20][S - 1];
    ell(g, 32, 60, S === 3 ? 17 : 10, 3, 'rgba(20,24,16,.25)');
    // 줄기
    rect(g, 31, by + pr - 3, 3, 60 - by - pr + 3, stem);
    rect(g, 31, by + pr - 3, 1, 60 - by - pr + 3, '#8cb86a');
    // 잎 (뾰족한 잎사귀 3장)
    const leafShape = (x, y, dx, dy, len, wid) => {
      const steps = len;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const cx = x + dx * i, cy = y + dy * i;
        const w = Math.max(1, Math.round(wid * Math.sin(Math.PI * t)));
        g.fillStyle = leaf;
        g.fillRect(cx - w, cy, w * 2, 1);
      }
      g.fillStyle = leafL;
      for (let i = 2; i < steps - 2; i += 3) g.fillRect(x + dx * i, y + dy * i - 1, 2, 1);
    };
    leafShape(31, by + pr + 4, -1, 1, 10, 3);
    leafShape(33, by + pr + 7, 1, 1, 9, 3);
    if (S >= 2) leafShape(31, by + pr + 12, -1, 0, 11, 2);
    if (S === 3) {
      for (let i = 0; i < 6; i++) ell(g, 32 + (i - 3) * 5, 58, 4, 2, i % 2 ? leaf : '#3f7a33');
    }
    // 솜 (방사형 씨앗)
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2;
      const r1 = pr * (0.85 + (i % 3) * 0.1);
      const x1 = 32 + Math.cos(a) * (pr * 0.5), y1 = by + Math.sin(a) * (pr * 0.5);
      const x2 = 32 + Math.cos(a) * r1, y2 = by + Math.sin(a) * r1;
      g.strokeStyle = '#cfcbbb'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      px(g, x2, y2, '#fbfaf2');
      px(g, x2 + Math.cos(a) * 1.5, y2 + Math.sin(a) * 1.5, '#ffffff');
    }
    ell(g, 32, by, pr * 0.82, pr * 0.82, '#e8e4d4');
    ell(g, 32, by - 1, pr * 0.72, pr * 0.7, '#f6f3e6');
    ell(g, 30, by - 3, pr * 0.45, pr * 0.4, '#fdfcf4');
    // 얼굴
    rect(g, 27, by - 2, 2, 4, '#2a1c12'); rect(g, 36, by - 2, 2, 4, '#2a1c12');
    px(g, 27, by - 3, '#fff'); px(g, 36, by - 3, '#fff');
    rect(g, 30, by + 5, 4, 1, '#8a4a3a');
    px(g, 25, by + 3, 'rgba(224,120,140,.6)'); px(g, 39, by + 3, 'rgba(224,120,140,.6)');
    // 눈썹 잎
    ell(g, 23, by - 10, 5, 3, '#8ec46a'); ell(g, 41, by - 10, 5, 3, '#8ec46a');
    if (S === 3) {
      // 왕관 솜
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI + i / 6 * Math.PI;
        const x = 32 + Math.cos(a) * 15, y = by - 9 + Math.sin(a) * 7;
        px(g, x, y, '#fbfaf2'); px(g, x, y - 2, '#e8e4d4');
      }
    }
    return outline(c, '#3a3a2c');
  }

  function treekingArt(stage) {
    const c = cv(64, 64), g = ctxOf(c);
    const S = stage;
    const T = ['#7a5a3a', '#966e44', '#5c3f26', '#b08a58'];
    const L = PAL.leafG;
    const bodyW = [17, 22, 27][S - 1];
    const bodyH = [22, 30, 36][S - 1];
    const by = 58;
    const cx = 32;
    ell(g, cx, by + 2, bodyW * 0.85, 3, 'rgba(20,20,14,.28)');
    // 뿌리
    rect(g, cx - bodyW / 2 - 4, by - 5, bodyW + 8, 5, T[2]);
    line(g, cx - bodyW / 2 - 4, by - 3, cx - bodyW / 2 - 10, by, T[2]);
    line(g, cx + bodyW / 2 + 4, by - 3, cx + bodyW / 2 + 10, by, T[2]);
    // 몸통 (나무 줄기)
    const top = by - bodyH - 4;
    for (let y = top; y < by - 5; y++) {
      const t = (y - top) / bodyH;
      const w = Math.round(bodyW * (0.88 + t * 0.12));
      rect(g, cx - w / 2, y, w, 1, T[0]);
      rect(g, cx - w / 2, y, Math.max(2, Math.round(w * 0.26)), 1, T[1]);
      rect(g, cx + w / 2 - Math.max(2, Math.round(w * 0.2)), y, Math.max(2, Math.round(w * 0.2)), 1, T[2]);
    }
    // 껍질 결
    g.fillStyle = 'rgba(64,40,22,.5)';
    for (let i = 1; i <= 3; i++) rect(g, cx - bodyW / 3, top + i * 7, bodyW / 2, 1, 'rgba(64,40,22,.5)');
    // 팔 가지
    if (S >= 2) {
      line(g, cx - bodyW / 2 + 1, top + 10, cx - bodyW / 2 - 8, top + 3, T[2]);
      line(g, cx - bodyW / 2 - 8, top + 3, cx - bodyW / 2 - 12, top + 6, T[2]);
      line(g, cx + bodyW / 2 - 1, top + 12, cx + bodyW / 2 + 8, top + 5, T[2]);
      line(g, cx + bodyW / 2 + 8, top + 5, cx + bodyW / 2 + 12, top + 8, T[2]);
    }
    // 얼굴 (밝은 판 위에)
    const fy = top + 11;
    ell(g, cx, fy + 3, 9, 8, T[3]);
    ell(g, cx, fy + 4, 7, 6, '#c8a068');
    rect(g, cx - 5, fy, 4, 5, '#241a12'); rect(g, cx + 2, fy, 4, 5, '#241a12');
    if (S === 3) { px(g, cx - 4, fy + 1, '#8cf07a'); px(g, cx + 3, fy + 1, '#8cf07a'); px(g, cx - 3, fy + 2, '#d8ffc8'); px(g, cx + 4, fy + 2, '#d8ffc8'); }
    else { px(g, cx - 4, fy + 1, '#ffffff'); px(g, cx + 3, fy + 1, '#ffffff'); px(g, cx - 5, fy + 2, '#f6e6c8'); px(g, cx + 2, fy + 2, '#f6e6c8'); }
    rect(g, cx - 3, fy + 8, 7, 1, '#3a2418');
    px(g, cx - 1, fy + 6, '#8a5a40'); px(g, cx + 1, fy + 6, '#8a5a40');
    if (S === 1) { // 도토리 왕자: 볼
      px(g, cx - 8, fy + 5, 'rgba(220,120,110,.5)'); px(g, cx + 8, fy + 5, 'rgba(220,120,110,.5)');
    }
    // 뿔 가지
    line(g, cx - 3, top, cx - 11, top - 10, T[2]); line(g, cx - 11, top - 10, cx - 15, top - 9, T[2]);
    line(g, cx + 3, top, cx + 11, top - 10, T[2]); line(g, cx + 11, top - 10, cx + 15, top - 9, T[2]);
    line(g, cx, top - 2, cx, top - 14, T[2]);
    if (S === 3) {
      line(g, cx - 11, top - 8, cx - 20, top - 22, T[2]); line(g, cx - 20, top - 22, cx - 25, top - 23, T[2]);
      line(g, cx + 11, top - 8, cx + 20, top - 22, T[2]); line(g, cx + 20, top - 22, cx + 25, top - 23, T[2]);
      line(g, cx, top - 14, cx - 5, top - 22, T[2]); line(g, cx, top - 14, cx + 5, top - 22, T[2]);
    }
    // 잎 (얼굴을 가리지 않게 위·옆에만)
    const leafClump = (x, y, r) => {
      ell(g, x, y, r, r * 0.72, L[2]);
      ell(g, x - 1, y - 1, r - 2, r * 0.55, L[0]);
      ell(g, x - 2, y - 3, Math.max(2, r - 5), Math.max(1, r * 0.3), L[1]);
    };
    if (S === 1) {
      leafClump(cx, top - 8, 11);
      leafClump(cx - 12, top - 3, 7);
      leafClump(cx + 12, top - 4, 7);
    } else if (S === 2) {
      leafClump(cx, top - 12, 13);
      leafClump(cx - 16, top - 6, 9);
      leafClump(cx + 16, top - 7, 9);
      leafClump(cx - 9, top - 18, 6);
      leafClump(cx + 10, top - 17, 6);
    } else {
      leafClump(cx, top - 16, 16);
      leafClump(cx - 20, top - 8, 11);
      leafClump(cx + 20, top - 9, 11);
      leafClump(cx - 12, top - 24, 8);
      leafClump(cx + 12, top - 23, 8);
      // 이끼
      rect(g, cx - bodyW / 2 + 2, top + 4, 6, 3, L[0]);
      rect(g, cx + bodyW / 2 - 8, by - 14, 6, 4, L[1]);
      // 발광 눈 + 씨앗
      const gg = g.createRadialGradient(cx, fy + 1, 1, cx, fy + 1, 12);
      gg.addColorStop(0, 'rgba(140,240,140,.55)'); gg.addColorStop(1, 'rgba(140,240,140,0)');
      g.fillStyle = gg; g.fillRect(cx - 12, fy - 11, 24, 24);
      ell(g, cx, fy + 15, 3, 4, '#8fd8ee'); ell(g, cx, fy + 14, 2, 2, '#e0fff0');
      for (let i = 0; i < 10; i++) px(g, 6 + i * 6, 4 + (i % 3) * 5, '#a8f08a');
    }
    return outline(c, '#221a14');
  }

  const ART = { mushroom: mushroomArt, vine: vineArt, dandelion: dandelionArt, treeking: treekingArt };

  // ── 플레이어 드루이드 (4방향 × 2프레임) ────────────────────
  function hero(dir, frame) {
    const W = 26, H = 34, c = cv(W, H), g = ctxOf(c);
    const bob = frame === 1 ? 1 : 0;
    const step = frame === 1 ? 1 : 0;
    const root = 32;
    // 그림자
    ell(g, 13, root + 1, 8, 3, 'rgba(20,14,10,0.30)');
    const bootA = 13 - 4, bootB = 13 + 1;
    // 망토/몸통
    ell(g, 13, 24 + bob, 9, 9, PAL.cloak[0]);
    ell(g, 13, 23 + bob, 7, 7, PAL.cloak[1]);
    ell(g, 13, 26 + bob, 6, 5, PAL.cloak[2]);
    // 다리
    rect(g, bootA, 28 + bob, 3, 5 + step, '#5a3a22');
    rect(g, bootB, 28 + bob, 3, 6 - step, '#5a3a22');
    rect(g, bootA - 1, 33 + bob + step, 4, 2, '#3f2817');
    rect(g, bootB - 1, 33 + bob - step, 4, 2, '#3f2817');
    // 머리
    if (dir === 'up') {
      ell(g, 13, 16 + bob, 8, 8, PAL.clothG[1]);
      ell(g, 13, 15 + bob, 6, 6, PAL.clothG[0]);
      ell(g, 13, 18 + bob, 3, 2, PAL.clothG[2]);
    } else {
      ell(g, 13, 16 + bob, 8, 8, PAL.clothG[1]);  // 후드
      ell(g, 13, 15 + bob, 6, 6, PAL.clothG[0]);
      // 얼굴
      ell(g, 13, 18 + bob, 5, 4, PAL.skin);
      if (dir !== 'up') {
        if (dir === 'left') { rect(g, 10, 17 + bob, 2, 2, EYE); }
        else if (dir === 'right') { rect(g, 14, 17 + bob, 2, 2, EYE); }
        else { rect(g, 10, 17 + bob, 2, 2, EYE); rect(g, 14, 17 + bob, 2, 2, EYE); }
      }
      // 후드 테두리
      rect(g, 7, 13 + bob, 1, 7, PAL.clothG[2]);
      rect(g, 18, 13 + bob, 1, 7, PAL.clothG[2]);
    }
    // 사슴 뿔
    const ay = 11 + bob;
    line(g, 9, ay, 5, ay - 6, '#8a5a33'); line(g, 5, ay - 6, 2, ay - 8, '#8a5a33');
    line(g, 17, ay, 21, ay - 6, '#8a5a33'); line(g, 21, ay - 6, 24, ay - 8, '#8a5a33');
    px(g, 6, ay - 4, '#a97b4c'); px(g, 20, ay - 4, '#a97b4c');
    // 허리 벨트
    rect(g, 6, 25 + bob, 15, 2, '#3f2817');
    px(g, 13, 25 + bob, '#e8c14a');

    return outline(c, '#241a12');
  }

  // 필드 동행 소환수 (1단계, 작게)
  function buddy(kind, frame) {
    const c = cv(20, 20), g = ctxOf(c);
    const bob = frame ? 1 : 0;
    if (kind === 'grass') {
      ell(g, 10, 16, 5, 2, 'rgba(20,14,10,0.28)');
      ell(g, 10, 10 + bob, 7, 7, '#8a5a33');
      ell(g, 9, 8 + bob, 5, 5, '#b98f5e');
      ell(g, 10, 5 + bob, 6, 3, '#4c8438'); // 도토리 모자
      rect(g, 5, 5 + bob, 11, 2, '#3f7130');
      rect(g, 8, 10 + bob, 2, 2, EYE); rect(g, 12, 10 + bob, 2, 2, EYE);
      px(g, 8, 10 + bob, '#fff'); px(g, 12, 10 + bob, '#fff');
      px(g, 10, 13 + bob, '#8a4a3a');
    } else if (kind === 'fire') {
      ell(g, 10, 16, 5, 2, 'rgba(20,14,10,0.28)');
      ell(g, 10, 11 + bob, 7, 6, '#d8452c');
      ell(g, 9, 9 + bob, 5, 4, '#e8763c');
      ell(g, 7, 5 + bob, 3, 3, '#d8452c'); // 귀
      ell(g, 13, 5 + bob, 3, 3, '#d8452c');
      ell(g, 10, 4 + bob, 2, 3, '#ffb257'); // 이마 불꽃
      rect(g, 7, 10 + bob, 2, 2, EYE); rect(g, 12, 10 + bob, 2, 2, EYE);
      px(g, 7, 10 + bob, '#fff'); px(g, 12, 10 + bob, '#fff');
      rect(g, 14, 12 + bob, 4, 3, '#e8763c'); // 꼬리 불꽃
    } else {
      ell(g, 10, 16, 5, 2, 'rgba(20,14,10,0.28)');
      ell(g, 10, 11 + bob, 7, 6, '#3b93c9');
      ell(g, 9, 9 + bob, 5, 4, '#6cc0e0');
      ell(g, 5, 11 + bob, 3, 2, '#3b93c9');
      ell(g, 15, 11 + bob, 3, 2, '#3b93c9');
      rect(g, 7, 10 + bob, 2, 2, EYE); rect(g, 12, 10 + bob, 2, 2, EYE);
      px(g, 7, 10 + bob, '#fff'); px(g, 12, 10 + bob, '#fff');
      rect(g, 8, 13 + bob, 5, 1, '#8a4a3a');
    }
    return outline(c, '#241a12');
  }

  // ── 아이콘 ────────────────────────────────────────────────
  function icon(name) {
    const c = cv(24, 24), g = ctxOf(c);
    if (name === 'party') {
      ell(g, 9, 12, 5, 5, PAL.skin); ell(g, 9, 8, 5, 4, '#4e9446');
      ell(g, 17, 14, 4, 4, '#b98f5e'); ell(g, 17, 11, 4, 3, '#4c8438');
      rect(g, 5, 17, 9, 4, '#7a4f2a'); rect(g, 13, 18, 8, 3, '#8a5a33');
    } else if (name === 'dex') {
      rect(g, 3, 4, 18, 17, '#5f3a1d');
      rect(g, 4, 5, 16, 15, '#8a5a33');
      rect(g, 11, 5, 2, 15, '#5f3a1d');
      rect(g, 6, 8, 4, 5, '#e8d7a8'); rect(g, 6, 15, 4, 1, '#e8d7a8');
      ell(g, 16, 12, 3, 4, '#4c8438'); rect(g, 15, 15, 2, 2, '#3f7130');
    } else if (name === 'bag') {
      rect(g, 4, 8, 16, 12, '#7a4f2a');
      rect(g, 4, 8, 16, 3, '#9c6a3e');
      rect(g, 8, 4, 8, 5, '#6b4324');
      rect(g, 10, 2, 4, 2, '#c9a24a');
      rect(g, 10, 12, 4, 5, '#c9a24a'); px(g, 12, 14, '#7a4f2a');
    } else if (name === 'map') {
      rect(g, 3, 5, 18, 15, '#e8d7a8');
      rect(g, 3, 5, 18, 1, '#b99a63');
      for (let i = 0; i < 3; i++) rect(g, 7 + i * 4, 5, 1, 15, '#c9ae7a');
      ell(g, 15, 11, 3, 3, '#c85a4a'); px(g, 15, 10, '#f0a08a');
      rect(g, 8, 12, 3, 6, '#8fd8ee');
    } else if (name === 'attack') {
      rect(g, 4, 16, 9, 3, '#c8c2a8');
      rect(g, 4, 16, 9, 1, '#f0ead0');
      rect(g, 12, 15, 3, 5, '#8a5a33');
      rect(g, 15, 9, 4, 3, '#b8b2a0');
      line(g, 6, 15, 18, 3, '#e8e2c8'); line(g, 7, 15, 19, 3, '#fff8e0');
      rect(g, 18, 5, 3, 3, '#f0e8d0');
    } else if (name === 'magic') {
      ell(g, 9, 14, 6, 4, '#4c8438'); ell(g, 12, 9, 5, 4, '#5c9e45');
      line(g, 14, 12, 20, 5, '#8cf07a'); line(g, 15, 13, 21, 6, '#c8ffb0');
      px(g, 18, 4, '#f2e6a8'); px(g, 20, 8, '#f2e6a8'); px(g, 21, 3, '#e8c14a');
      rect(g, 6, 16, 2, 5, '#3f7130');
    } else if (name === 'heart') {
      ell(g, 8, 9, 5, 5, '#c8283c'); ell(g, 16, 9, 5, 5, '#c8283c');
      rect(g, 3, 9, 18, 6, '#c8283c');
      ell(g, 12, 17, 8, 5, '#c8283c');
      rect(g, 4, 8, 16, 5, '#e04a5a');
      ell(g, 8, 8, 4, 4, '#e04a5a'); ell(g, 16, 8, 4, 4, '#e04a5a');
      px(g, 6, 7, '#ff9aa8'); px(g, 7, 7, '#ff9aa8'); px(g, 6, 8, '#ffd0d8');
    } else if (name === 'heartEmpty') {
      ell(g, 8, 9, 5, 5, '#5a2a34'); ell(g, 16, 9, 5, 5, '#5a2a34');
      rect(g, 3, 9, 18, 6, '#5a2a34'); ell(g, 12, 17, 8, 5, '#5a2a34');
    } else if (name === 'seed') {
      ell(g, 12, 12, 7, 8, '#8a5a33'); ell(g, 11, 10, 4, 5, '#b98f5e');
      rect(g, 11, 3, 2, 4, '#4c8438'); ell(g, 15, 4, 3, 2, '#5c9e45');
    } else if (name === 'fruit') {
      ell(g, 12, 14, 7, 7, '#c95a3a'); ell(g, 10, 11, 3, 3, '#e8886a');
      rect(g, 12, 5, 2, 4, '#6b4324'); ell(g, 16, 7, 3, 2, '#4c8438');
    } else if (name === 'arrow') {
      rect(g, 4, 11, 12, 2, '#e8d7a8'); line(g, 15, 6, 20, 12, '#e8d7a8'); line(g, 15, 18, 20, 12, '#e8d7a8');
    } else if (name === 'close') {
      line(g, 6, 6, 18, 18, '#e8d7a8'); line(g, 18, 6, 6, 18, '#e8d7a8');
    }
    return c;
  }

  // 속성 배지
  function typeBadge(type, size) {
    size = size || 16;
    const c = cv(size, size), g = ctxOf(c);
    const T = DATA.TYPES[type];
    const cx = size / 2, cy = size / 2, r = size / 2 - 2;
    g.fillStyle = T.dark;
    for (let y = -r; y <= r; y++) {
      const half = Math.round((1 - Math.abs(y) / (r + 1)) * r);
      g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
    }
    g.fillStyle = T.color;
    for (let y = -r + 2; y <= r - 2; y++) {
      const half = Math.round((1 - Math.abs(y) / (r + 1)) * r) - 2;
      if (half > 0) g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
    }
    g.fillStyle = T.light;
    g.fillRect(Math.round(cx - 1), Math.round(cy - r + 3), 2, r);
    return c;
  }

  // ── 배경(전투·타이틀) ─────────────────────────────────────
  function tintedCanvas(im, w, h, rgb, alpha, desat) {
    const c = cv(w, h), g = ctxOf(c);
    if (desat) g.filter = 'saturate(' + desat + ') brightness(0.86)';
    g.drawImage(im, 0, 0, w, h);
    g.filter = 'none';
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(' + rgb + ',' + alpha + ')';
    g.fillRect(0, 0, w, h);
    return c;
  }

  function ready(names) {
    return names.every(n => {
      const im = img('assets/' + n + '.png');
      return im.complete && im.naturalWidth;
    });
  }

  function battleBg(mode) {
    const W = 390, H = 520, c = cv(W, H), g = ctxOf(c);
    const good = mode === 'purified';
    const r = rng(good ? 5 : 77);
    const horizon = 268;

    // ── 하늘: 픽셀 밴드 ──
    const sky = good
      ? ['#79c2b0', '#8ecfbe', '#a6dcc9', '#c0ead6', '#dcf6e2', '#f0fbe8']
      : ['#1c1828', '#251f33', '#2f283e', '#3a3148', '#463b53', '#53465e'];
    for (let y = 0; y < horizon; y++) {
      const idx = Math.min(sky.length - 1, Math.floor((y / horizon) * sky.length + 0.15));
      rect(g, 0, y, W, 1, sky[idx]);
    }
    // 밴드 경계 디더
    for (let b = 1; b < sky.length; b++) {
      const yy = Math.floor((b - 0.15) / sky.length * horizon);
      for (let x = (b % 2); x < W; x += 2) {
        if (yy >= 0 && yy < horizon) rect(g, x, yy, 1, 1, sky[Math.min(sky.length - 1, b)]);
      }
    }
    // 해 / 달
    const sxp = 298, syp = 66;
    const halo = good ? 'rgba(255,248,200,' : 'rgba(200,190,220,';
    for (let i = 5; i >= 1; i--) {
      g.globalAlpha = 0.06 * i;
      g.fillStyle = halo + '1)';
      g.beginPath(); g.arc(sxp, syp, 18 + i * 6, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) {
      if (x * x + y * y <= 17 * 17) px(g, sxp + x, syp + y, good ? (x * x + y * y < 120 ? '#fffbe0' : '#f6e9a8') : '#d8d2e4');
    }
    if (!good) { // 달 그림자
      for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) {
        if ((x - 6) * (x - 6) + (y + 5) * (y + 5) <= 15 * 15 && x * x + y * y <= 17 * 17) px(g, sxp + x, syp + y, '#2a2438');
      }
    }

    // ── 숲 (PNG 나무를 깊이별로) ──
    const hasArt = ready(['tree_pine', 'tree_oak', 'tree_broad', 'tree_dead']);
    if (hasArt) {
      const pine = img('assets/tree_pine.png'), oak = img('assets/tree_oak.png'),
        broad = img('assets/tree_broad.png'), dead = img('assets/tree_dead.png');
      const layers = good
        ? [{ h: 84, rgb: '52,96,70', a: 0.42, n: 13, step: 34 },
           { h: 132, rgb: '34,72,48', a: 0.30, n: 8, step: 58 },
           { h: 200, rgb: '22,52,34', a: 0.22, n: 4, step: 112 }]
        : [{ h: 82, rgb: '32,27,46', a: 0.52, n: 13, step: 34 },
           { h: 128, rgb: '24,20,36', a: 0.42, n: 8, step: 58 },
           { h: 196, rgb: '14,12,24', a: 0.34, n: 4, step: 112 }];
      layers.forEach((L, li) => {
        for (let i = 0; i < L.n; i++) {
          let src;
          if (good) src = [pine, oak, broad, oak][(i + li) % 4];
          else src = (i % 5 === 2) ? dead : [pine, oak, broad][(i + li) % 3];
          const w = L.h * (src.width / src.height);
          const x = -20 + i * L.step + r() * 18;
          const y = horizon + 6 - (li === 2 ? 10 : 0);
          const tc = tintedCanvas(src, w, L.h, L.rgb, L.a, good ? 0 : 0.35);
          g.drawImage(tc, Math.round(x), Math.round(y - L.h), Math.round(w), L.h);
        }
      });
    } else {
      // 아트 로드 전 임시 숲
      g.fillStyle = good ? '#3f7a52' : '#211d2c';
      for (let i = 0; i < 20; i++) {
        const x = -10 + i * 22, h = 90 + (i % 5) * 22;
        g.beginPath(); g.moveTo(x, horizon - h); g.lineTo(x + 26, horizon + 6); g.lineTo(x - 26, horizon + 6); g.fill();
      }
    }
    // 지평선 안개
    const hz = g.createLinearGradient(0, horizon - 40, 0, horizon + 10);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(1, good ? 'rgba(150,200,160,.35)' : 'rgba(30,24,44,.5)');
    g.fillStyle = hz; g.fillRect(0, horizon - 40, W, 50);

    // ── 땅: 원근 타일 ──
    const gs = sheet('grass', good ? 'good' : 'bad', 0);
    const bands = [[0, 16], [16, 24], [40, 34], [74, 48], [122, 66], [188, 92]];
    let by = horizon;
    for (const [_, bh] of bands) {
      for (let x = 0; x < W; x += bh) {
        g.drawImage(gs, ((x / bh) | 0) % 4 * 24, ((by - horizon) / bh | 0) % 4 * 24, 24, 24, x, by, bh, bh);
      }
      by += bh;
    }
    // 결투장 밝은 원 (픽셀 디더)
    for (let y = 0; y < H; y++) {
      const dy = (y - 424) / 78;
      const half = Math.sqrt(Math.max(0, 1 - dy * dy)) * 210;
      if (half <= 0) continue;
      for (let x = Math.round(195 - half); x < 195 + half; x += 2) {
        g.globalAlpha = good ? 0.10 : 0.09;
        g.fillStyle = good ? '#d8f0a8' : '#b0a0c0';
        g.fillRect(x, y, 2, 1);
      }
    }
    g.globalAlpha = 1;
    // 잔디 디테일
    for (let i = 0; i < 240; i++) {
      const x = (r() * W) | 0, y = horizon + 4 + ((r() * (H - horizon - 6)) | 0);
      const near = (y - horizon) / (H - horizon);
      const w = near > 0.55 ? 2 : 1;
      g.fillStyle = good
        ? ['#3f7a33', '#8ccb62', '#4c8a3c', '#63a044'][i % 4]
        : ['#494352', '#776f82', '#56505f', '#3d3745'][i % 4];
      g.fillRect(x, y, w, near > 0.55 ? 3 : 2);
    }
    if (good) {
      for (let i = 0; i < 40; i++) {
        const x = (r() * W) | 0, y = horizon + 26 + ((r() * 200) | 0);
        g.fillStyle = ['#f2f0d8', '#e8c14a', '#e88aa8'][i % 3];
        g.fillRect(x, y, 2, 2); g.fillStyle = '#3f7a33'; g.fillRect(x, y + 2, 1, 2);
      }
      for (let i = 0; i < 7; i++) {
        const x = 10 + r() * 370, y = horizon + 30 + r() * 190;
        g.fillStyle = '#e8dcc0'; g.fillRect(x, y, 3, 2); g.fillStyle = '#c85a4a'; g.fillRect(x, y - 1, 3, 1);
      }
    } else {
      for (let i = 0; i < 44; i++) {
        const x = (r() * W) | 0, y = horizon + 16 + ((r() * 210) | 0);
        g.fillStyle = ['#6b5a44', '#7a6a52', '#4a3f36'][i % 3];
        g.fillRect(x, y, 3, 2);
      }
      for (let i = 0; i < 12; i++) {
        const x = (r() * W) | 0, y = horizon + 30 + ((r() * 190) | 0);
        g.fillStyle = '#6b5f70'; g.fillRect(x, y, 2, 2);
      }
    }
    // 비네트
    const v = g.createRadialGradient(W / 2, H * 0.55, H * 0.22, W / 2, H * 0.55, H * 0.9);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, good ? 'rgba(24,52,26,.28)' : 'rgba(10,6,18,.55)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }

  // 픽셀 굵은 선
  function pline(g, x0, y0, x1, y1, w, col) {
    const n = Math.max(2, w | 0);
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2;
      line(g, x0 + o, y0, x1 + o, y1, col);
    }
  }

  function titleBg() {
    const W = 390, H = 844, c = cv(W, H), g = ctxOf(c);
    const rr = rng(4242), r = rng(19);
    // ── 밤하늘: 픽셀 밴드 ──
    const sky = ['#131a2a', '#182136', '#1d2942', '#243350', '#2b3d5c', '#334868'];
    const horizon = 470;
    for (let y = 0; y < horizon + 40; y++) {
      const idx = Math.min(sky.length - 1, Math.floor((y / horizon) * sky.length + 0.3));
      rect(g, 0, y, W, 1, sky[idx]);
    }
    for (let b = 1; b < sky.length; b++) {
      const yy = Math.floor((b - 0.3) / sky.length * horizon);
      for (let x = b % 2; x < W; x += 2) if (yy >= 0) rect(g, x, yy, 1, 1, sky[Math.min(sky.length - 1, b)]);
    }
    // 별
    for (let i = 0; i < 110; i++) {
      const x = (r() * W) | 0, y = (r() * horizon * 1.02) | 0;
      const big = r() < 0.12;
      const col = r() < 0.75 ? '#8fa8c8' : '#f2e6a8';
      px(g, x, y, col);
      if (big) { px(g, x - 1, y, '#c8d8ee'); px(g, x + 1, y, '#c8d8ee'); px(g, x, y - 1, '#c8d8ee'); px(g, x, y + 1, '#c8d8ee'); }
    }
    // ── 달 ──
    const mx = 300, my = 118;
    for (let a = 0; a < 4; a++) {
      g.globalAlpha = 0.05 + a * 0.03;
      g.fillStyle = '#cfd8e8';
      g.beginPath(); g.arc(mx, my, 40 + a * 9, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) {
      const d1 = x * x + y * y, d2 = (x - 16) * (x - 16) + (y + 10) * (y + 10);
      if (d1 <= 900 && d2 > 760) px(g, mx + x, my + y, d1 > 780 ? '#e2d6a8' : '#f2e6b8');
    }
    // 먼 산
    for (let i = 0; i < 9; i++) ell(g, -10 + i * 52, 486, 66, 74, '#243244');
    rect(g, 0, 480, W, H - 480, '#243244');
    // 먼 숲 실루엣
    for (let i = 0; i < 26; i++) {
      const x = -14 + i * 17 + rr() * 10, h = 40 + rr() * 46;
      for (let k = 0; k < h; k++) {
        const w = Math.max(1, Math.round((h - k) * 0.16));
        rect(g, x - w, 490 - k, w * 2, 1, k > h * 0.75 ? '#1b2732' : '#1e2c38');
      }
    }

    // ── 어머니나무 ──
    const tx = 195, base = 812;
    const bark = '#2a1e18', bark2 = '#3a2a20', bark3 = '#4a3628';
    const topTrunk = base - 500;
    for (let y = base + 6; y > topTrunk; y--) {
      const t = (base - y) / 500;
      const half = Math.max(4, Math.round(25 - 17 * t + Math.sin(t * 5.5) * 2.2));
      const cx = tx + Math.round(Math.sin(t * 2.2) * 9);
      rect(g, cx - half, y, half * 2, 1, bark);
      rect(g, cx - half + 2, y, Math.max(1, Math.round(half * 0.7)), 1, bark2);
      if (y % 9 === 0) rect(g, cx + half - 3, y, 2, 1, bark3);
      if (y % 17 === 0) rect(g, cx - 2, y, 1, 1, '#1c1310');
      if (y % 23 === 0) rect(g, cx - half + 2, y, 1, 1, bark3);
      if (t > 0.9) rect(g, cx - half, y, 1, 1, '#1c1310');
    }
    // 뿌리
    for (let i = 0; i < 7; i++) {
      const ex = tx - 150 + i * 48;
      for (let k = 0; k <= 26; k++) {
        const t = k / 26;
        const xx = tx + (ex - tx) * t + Math.sin(t * 3) * 7;
        const yy = (base - 46) + (base + 34 - (base - 46)) * (t * t);
        const w = Math.max(1, Math.round(11 - t * 8));
        rect(g, Math.round(xx) - (w >> 1), Math.round(yy), w, 3, t > 0.72 ? '#241a15' : bark);
      }
    }
    // 가지 (재귀, 픽셀)
    const branch = (x, y, len, ang, w, depth) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      pline(g, Math.round(x), Math.round(y), Math.round(x2), Math.round(y2), Math.max(1, Math.round(w)), bark);
      if (depth <= 0) return;
      branch(x2, y2, len * (0.62 + rr() * 0.12), ang - (0.26 + rr() * 0.34), Math.max(1, w * 0.62), depth - 1);
      branch(x2, y2, len * (0.58 + rr() * 0.14), ang + (0.22 + rr() * 0.36), Math.max(1, w * 0.6), depth - 1);
      if (rr() < 0.55) branch(x2, y2, len * (0.36 + rr() * 0.14), ang + (rr() - 0.5) * 0.9, Math.max(1, w * 0.45), depth - 1);
    };
    const topY = base - 40 * 12;
    branch(tx, topY, 84, -Math.PI / 2, 13, 4);
    branch(tx - 4, topY + 40, 66, -Math.PI / 2 - 0.45, 9, 3);
    branch(tx + 4, topY + 40, 66, -Math.PI / 2 + 0.45, 9, 3);
    branch(tx, base - 260, 58, -Math.PI / 2 - 0.95, 7, 3);
    branch(tx, base - 240, 54, -Math.PI / 2 + 0.98, 7, 3);

    // ── 씨앗 빛 (디더 글로우) ──
    const gcol = ['', '#3f8a63', '#5cae7a', '#8cf0a8', '#c8ffd8'];
    const gfill = [0, 0.14, 0.34, 0.66, 1];
    for (let y = -86; y <= 86; y++) for (let x = -86; x <= 86; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d > 84) continue;
      const a = Math.max(0, 1 - d / 84);
      const lvl = Math.min(4, Math.floor(a * 4.6) + 1);
      const hsh = (((x * 374761393 + y * 668265263) ^ (x * x * 31 + y * 17)) >>> 0) % 1000 / 1000;
      if (hsh < gfill[lvl]) px(g, tx + x, 470 + y, gcol[lvl]);
    }
    for (let i = 0; i < 26; i++) {
      const ang = rr() * Math.PI * 2, dist = 14 + rr() * 48;
      px(g, Math.round(tx + Math.cos(ang) * dist), Math.round(470 + Math.sin(ang) * dist), rr() < 0.5 ? '#d8ffe0' : '#8cf0a8');
    }
    for (let y = -9; y <= 9; y++) for (let x = -7; x <= 7; x++) {
      const d = (x / 7) * (x / 7) + (y / 9) * (y / 9);
      if (d <= 1) px(g, tx + x, 470 + y, d < 0.35 ? '#ffffff' : d < 0.7 ? '#e0ffe8' : '#a8f0c0');
    }

    // 숲 바닥
    rect(g, 0, 780, W, 64, '#18261e');
    for (let i = 0; i < 60; i++) {
      const x = (rr() * W) | 0, h = 4 + ((rr() * 12) | 0);
      rect(g, x, 782 - h, 2, h, rr() < 0.5 ? '#1e3126' : '#233a2b');
    }
    // 반딧불
    for (let i = 0; i < 26; i++) {
      const x = (r() * W) | 0, y = (600 + r() * 200) | 0;
      g.globalAlpha = 0.5 + r() * 0.5;
      rect(g, x, y, 2, 2, i % 3 ? '#8cf07a' : '#f2e6a8');
    }
    g.globalAlpha = 1;
    return c;
  }

  function openingScene() {
    const W = 390, H = 844, c = cv(W, H), g = ctxOf(c);
    // 새벽 하늘
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#241c30');
    grad.addColorStop(0.35, '#3d3048');
    grad.addColorStop(0.62, '#6b4a56');
    grad.addColorStop(1, '#2a2030');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const r = rng(3);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() < 0.6 ? '#8f9ac8' : '#e8d8b0';
      g.globalAlpha = 0.3 + r() * 0.5;
      g.fillRect((r() * W) | 0, (r() * 380) | 0, 1, 1);
    }
    g.globalAlpha = 1;
    // 먼 능선
    for (let i = 0; i < 6; i++) ell(g, -20 + i * 84, 560, 90, 90, '#2c2436');
    g.fillStyle = '#2c2436'; g.fillRect(0, 560, W, H - 560);
    // 시든 어머니나무
    const tx = 196, base = 690, rr = rng(17);
    g.strokeStyle = '#1d1614';
    const trunk = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      trunk.push({ x: tx + Math.sin(t * 2.4) * 12, y: base - i * 16, w: 62 - 44 * t });
    }
    g.fillStyle = '#1d1614';
    g.beginPath();
    trunk.forEach((p2, i) => { const x = p2.x - p2.w / 2; i ? g.lineTo(x, p2.y) : g.moveTo(x, p2.y); });
    for (let i = trunk.length - 1; i >= 0; i--) g.lineTo(trunk[i].x + trunk[i].w / 2, trunk[i].y);
    g.closePath(); g.fill();
    // 뿌리
    g.lineWidth = 14; g.strokeStyle = '#1d1614';
    for (let i = 0; i < 6; i++) {
      const ex = tx - 150 + i * 60;
      g.beginPath(); g.moveTo(tx, base - 40); g.quadraticCurveTo(tx - 40 + i * 16, base + 40, ex, base + 90); g.stroke();
    }
    const branch = (x, y, len, ang, w, depth) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      g.lineWidth = Math.max(1, w);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      if (depth <= 0) return;
      branch(x2, y2, len * (0.6 + rr() * 0.15), ang - (0.3 + rr() * 0.35), Math.max(1, w * 0.6), depth - 1);
      branch(x2, y2, len * (0.58 + rr() * 0.16), ang + (0.26 + rr() * 0.36), Math.max(1, w * 0.58), depth - 1);
      if (rr() < 0.5) branch(x2, y2, len * 0.4, ang + (rr() - 0.5), Math.max(1, w * 0.45), depth - 1);
    };
    branch(tx, base - 26 * 16, 86, -Math.PI / 2, 16, 4);
    branch(tx - 3, base - 26 * 16 + 70, 70, -Math.PI / 2 - 0.5, 12, 3);
    branch(tx + 3, base - 26 * 16 + 70, 70, -Math.PI / 2 + 0.5, 12, 3);
    branch(tx, base - 250, 64, -Math.PI / 2 - 1.0, 10, 3);
    branch(tx, base - 230, 60, -Math.PI / 2 + 1.05, 10, 3);
    // 떨어진 잎
    for (let i = 0; i < 30; i++) {
      g.fillStyle = ['#6b5a44', '#7a6a52', '#8a7a5a'][i % 3];
      g.globalAlpha = 0.5 + r() * 0.5;
      g.fillRect((r() * W) | 0, (400 + r() * 380) | 0, 3, 2);
    }
    g.globalAlpha = 1;
    // 숲 바닥
    g.fillStyle = '#171219'; g.fillRect(0, 742, W, H - 742);
    // 어머니나무의 씨앗 (빛)
    const gg = g.createRadialGradient(tx, 620, 2, tx, 620, 90);
    gg.addColorStop(0, 'rgba(200,255,200,0.95)'); gg.addColorStop(0.35, 'rgba(120,220,150,0.4)'); gg.addColorStop(1, 'rgba(80,180,120,0)');
    g.fillStyle = gg; g.fillRect(tx - 100, 520, 200, 200);
    ell(g, tx, 622, 5, 7, '#e0ffe0');
    ell(g, tx, 620, 2, 3, '#ffffff');
    // 아래쪽 어둡게 (대사창 자리)
    const dark = g.createLinearGradient(0, 620, 0, H);
    dark.addColorStop(0, 'rgba(10,8,10,0)'); dark.addColorStop(0.7, 'rgba(10,8,10,.75)'); dark.addColorStop(1, 'rgba(10,8,10,.95)');
    g.fillStyle = dark; g.fillRect(0, 620, W, H - 620);
    return c;
  }

  // ── 캐시 ─────────────────────────────────────────────────
  const cache = new Map();
  function cached(key, fn) {
    if (!cache.has(key)) cache.set(key, fn());
    return cache.get(key);
  }

  function tile(kind, st, v) {
    return cached('t_' + kind + st + v, () => {
      switch (kind) {
        case 'grass': return grassTile(st, v);
        case 'forest': return grassTile(st, v);
        case 'path': return pathTile(st);
        case 'water': return waterTile(st, v || 0);
        case 'bush': return bushTile(st, v || 0);
        case 'poison': return poisonTile(st);
        case 'altar': return altarGround(st);
        case 'bridge': return bridgeTile();
        default: return grassTile(st, 0);
      }
    });
  }
  function sheet(kind, st, sv) {
    const k = sv || 0;
    if (kind === 'grass') return cached('gs_' + st + k, () => grassSheet(st, k));
    if (kind === 'forest') return cached('fs_' + st + k, () => forestSheet(st, k));
    return cached('ps_' + st + k, () => pathSheet(st, k));
  }
  function fringe(st, dir) { return cached('f_' + st + dir, () => edgeFringe(st, dir)); }
  // ── PNG 소품 (시안 화풍) ──────────────────────────────────
  const PROP_PNG = {
    tree: 'assets/tree_oak.png',
    tree2: 'assets/tree_pine.png',
    tree3: 'assets/tree_broad.png',
    tree_dead: 'assets/tree_dead.png',
    stump: 'assets/stump.png',
    rock: 'assets/rock.png',
    flower: 'assets/flower.png',
    mushroom: 'assets/mushroom.png',
    well: 'assets/well.png',
    house: 'assets/house_thatch.png',
    house2: 'assets/house_green.png',
    altar: 'assets/altar.png',
    bridge: 'assets/bridge.png',
    sign: 'assets/sign.png',
    lamp: 'assets/lamp.png'
  };

  // 시든 상태: 탈색 + 보랏빛 그을림
  function withered(im) {
    if (!im || !im.complete || !im.naturalWidth) return im;
    return cached('w_' + im.src, () => {
      const c = cv(im.naturalWidth, im.naturalHeight), g = ctxOf(c);
      g.filter = 'saturate(0.35) brightness(0.72) contrast(0.95)';
      g.drawImage(im, 0, 0);
      g.filter = 'none';
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(76,58,96,0.34)';
      g.fillRect(0, 0, c.width, c.height);
      return c;
    });
  }

  function prop(kind, st) {
    const src = PROP_PNG[kind];
    if (src) {
      const im = img(src);
      if (st !== 'good' && kind !== 'altar') return withered(im);
      return im;
    }
    return cached('p_' + kind + st, () => {
      switch (kind) {
        case 'sign': return sign();
        case 'lamp': return lamp();
        case 'fence': return fenceH();
        default: return null;
      }
    });
  }
  function creature(line, stage) {
    const L = DATA.LINES[line];
    if (L.img) return L.img[stage - 1];
    return cached('c_' + L.art + stage, () => ART[L.art](stage));
  }
  function buddySprite(kind, frame) {
    return cached('b_' + kind + frame, () => buddy(kind, frame));
  }
  // 필드 동행: 1단계 PNG를 작게 축소
  function buddyOf(line) {
    const L = DATA.LINES[line];
    if (!L || !L.img) return null;
    const im = img(L.img[0]);
    if (!im.complete || !im.naturalWidth) return null;
    return cached('bo_' + line, () => {
      const h = 30, s = Math.min(h / im.naturalHeight, 30 / im.naturalWidth);
      const w = Math.max(1, Math.round(im.naturalWidth * s)), hh = Math.max(1, Math.round(im.naturalHeight * s));
      const c = cv(w, hh), g = ctxOf(c);
      g.imageSmoothingEnabled = true;
      g.drawImage(im, 0, 0, w, hh);
      return c;
    });
  }
  function heroSprite(dir, frame) {
    const key = dir === 'up' ? 'up' : dir === 'left' ? 'left' : dir === 'right' ? 'right' : 'down';
    const im = img('assets/hero_' + key + '.png');
    if (im.complete && im.naturalWidth) return im;
    return cached('h_' + dir + frame, () => hero(dir, frame));
  }
  function battleHero() {
    const im = img('assets/hero_battle.png');
    if (im.complete && im.naturalWidth) return im;
    return cached('hb', () => hero('down', 0));
  }
  function portraitHero() {
    const im = img('assets/hero_portrait.png');
    if (im.complete && im.naturalWidth) return im;
    return cached('hp', () => hero('down', 0));
  }
  function iconSprite(name) { return cached('i_' + name, () => icon(name)); }
  function badge(type, size) { return cached('x_' + type + size, () => typeBadge(type, size)); }

  // 이미지 캐시 (PNG)
  const imgs = new Map();
  function img(src) {
    if (imgs.has(src)) return imgs.get(src);
    const im = new Image();
    im.src = src;
    imgs.set(src, im);
    return im;
  }

  global.Art = {
    TILE, cv, ctxOf, px, rect, ell, line, rng, outline,
    tile, prop, creature, heroSprite, buddySprite, iconSprite, badge, fringe, sheet,
    battleHero, portraitHero, withered, buddyOf, ready,
    battleBg, titleBg, openingScene, img, PAL
  };
})(window);
