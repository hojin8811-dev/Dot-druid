/* 《드루이드 판타지》 Phase 1 — 필드 엔진
   타일맵 렌더 · A* 길찾기 · 탭 이동 · 드래그 이동 · 조우 · 정화 연출 */
(function (global) {
  'use strict';
  const T = 24;
  const BLOCK = 'T~HsWrSxL';
  const isBlockedCh = c => BLOCK.indexOf(c) >= 0;
  const isEncounter = c => c === 'b';

  const Engine = {
    canvas: null, ctx: null, W: 0, H: 0, dpr: 1,
    rows: [], cols: 0, rws: 0, props: [], map: null,
    player: { x: 0, y: 0, dir: 'down', frame: 0, anim: 0, moving: false, path: [], speed: 86 },
    buddy: { x: 0, y: 0, frame: 0, t: 0 },
    cam: { x: 0, y: 0 },
    marker: null,
    state: { purified: false },
    onEncounter: null, onAltar: null, onSign: null, onArrive: null,
    encounterCooldown: 0,
    drag: { active: false, x: 0, y: 0 },
    dust: [],
    purifyWave: 0,
    lastTile: null,

    mount(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.resize();
      this.build();
      this.spawnParticles();
      let last = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (this.active) { this.update(dt); this.render(); }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      window.addEventListener('resize', () => this.resize());
    },

    resize() {
      if (!this.canvas) return;
      const r = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(3, window.devicePixelRatio || 1);
      this.W = Math.max(200, r.width);
      this.H = Math.max(200, r.height);
      this.canvas.width = Math.round(this.W * this.dpr);
      this.canvas.height = Math.round(this.H * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    },

    build() {
      this.rows = MAP_ROWS.slice();
      this.rws = this.rows.length;
      this.cols = this.rows[0].length;
      this.map = [];
      this.props = [];
      for (let y = 0; y < this.rws; y++) {
        const row = [];
        for (let x = 0; x < this.cols; x++) row.push(this.rows[y][x]);
        this.map.push(row);
      }
      // 소품 수집 (나무·바위·그루터기·표지판·등불·울타리·꽃)
      // 구조물 주변은 나무를 비워 두고, 바깥 테두리는 나무를 그리지 않는다
      const keepOut = [];
      for (const p of MAP_PROPS) {
        keepOut.push({ x0: p.x - 1, y0: p.y - 1, x1: p.x + (p.w || 1), y1: p.y + (p.h || 1) });
      }
      const nearStructure = (x, y) => keepOut.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);
      for (let y = 0; y < this.rws; y++) for (let x = 0; x < this.cols; x++) {
        const c = this.map[y][x];
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        if (c === 'T') {
          const border = x === 0 || y === 0 || x === this.cols - 1 || y === this.rws - 1;
          if (border || nearStructure(x, y) || h % 100 >= 72) continue;
          this.props.push({
            kind: 'tree', x, y, v: (h >> 3) % 3, flip: ((h >> 7) & 1) === 1,
            base: y * T + T, deep: 0.35 + ((h >> 11) % 40) / 100
          });
        }
        else if (c === 'r') this.props.push({ kind: 'rock', x, y, base: y * T + T, flip: ((h >> 5) & 1) === 1 });
        else if (c === 's') this.props.push({ kind: 'stump', x, y, base: y * T + T });
        else if (c === 'S') this.props.push({ kind: 'sign', x, y, base: y * T + T });
        else if (c === 'L') this.props.push({ kind: 'lamp', x, y, base: y * T + T });
        else if (c === 'F') this.props.push({ kind: 'fence', x, y, base: y * T + T });
        else if (c === 'f') {
          this.props.push({ kind: 'flower', x, y, base: y * T + 6 });
          if (h % 3 === 0) this.props.push({ kind: 'mushroom', x: x + 0.45, y, base: y * T + 8 });
        }
        else if (c === '.' && h % 23 === 0 && !nearStructure(x, y)) this.props.push({ kind: 'mushroom', x: x + 0.4, y, base: y * T + 9 });
      }
      for (const p of MAP_PROPS) {
        this.props.push({ kind: p.kind, x: p.x, y: p.y, w: p.w || 1, h: p.h || 1, base: (p.y + (p.h || 1)) * T });
      }
      // 돌다리(물가)는 물 위에 얹는다
      this.props.push({ kind: 'bridge', x: 1.4, y: 17.6, w: 4, h: 2, base: 18 * T + 20, scale: 1.25 });
    },

    setState(st) { Object.assign(this.state, st); this.spawnParticles(); },

    cleanAt(x, y) {
      if (this.state.purified) return true;
      if (!this.purifyWave) return false;
      const ax = 19.5, ay = 47;
      const d = Math.hypot(x - ax, (y - ay) * 0.92);
      return d < this.purifyWave * 64;
    },

    placeAt(tx, ty) {
      this.player.x = tx * T + T / 2;
      this.player.y = ty * T + T / 2;
      this.player.path = [];
      this.player.dir = 'down';
      this.buddy.x = this.player.x - 16;
      this.buddy.y = this.player.y + 12;
      this.centerCam(true);
    },

    isWalkable(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rws) return false;
      return !isBlockedCh(this.map[ty][tx]);
    },
    tileAt(px, py) {
      return { x: Math.floor(px / T), y: Math.floor(py / T) };
    },
    screenToWorld(sx, sy) {
      return { x: sx + this.cam.x, y: sy + this.cam.y };
    },

    // A* 4방향
    findPath(tx, ty) {
      if (!this.isWalkable(tx, ty)) return null;
      const sx = Math.floor(this.player.x / T), sy = Math.floor(this.player.y / T);
      if (sx === tx && sy === ty) return [];
      const key = (x, y) => y * this.cols + x;
      const open = [{ x: sx, y: sy, g: 0, f: Math.abs(tx - sx) + Math.abs(ty - sy) }];
      const came = new Map(), gScore = new Map([[key(sx, sy), 0]]);
      const closed = new Set();
      let guard = 0;
      while (open.length && guard++ < 20000) {
        let bi = 0;
        for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
        const cur = open.splice(bi, 1)[0];
        const ck = key(cur.x, cur.y);
        if (closed.has(ck)) continue;
        closed.add(ck);
        if (cur.x === tx && cur.y === ty) {
          const path = [];
          let k = ck;
          let cx = tx, cy = ty;
          while (k !== key(sx, sy)) {
            path.push({ x: cx, y: cy });
            const prev = came.get(k);
            if (!prev) break;
            cx = prev.x; cy = prev.y; k = key(cx, cy);
          }
          return path.reverse();
        }
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [dx, dy] of dirs) {
          const nx = cur.x + dx, ny = cur.y + dy;
          if (!this.isWalkable(nx, ny)) continue;
          const nk = key(nx, ny);
          if (closed.has(nk)) continue;
          const ng = cur.g + 1;
          if (gScore.has(nk) && ng >= gScore.get(nk)) continue;
          gScore.set(nk, ng); came.set(nk, { x: cur.x, y: cur.y });
          open.push({ x: nx, y: ny, g: ng, f: ng + Math.abs(tx - nx) + Math.abs(ty - ny) });
        }
      }
      return null;
    },

    walkTo(tx, ty, opts) {
      const path = this.findPath(tx, ty);
      if (path === null) {
        this.marker = null;
        if (opts && opts.fail) opts.fail();
        return false;
      }
      this.player.path = path;
      this.marker = { x: tx * T + T / 2, y: ty * T + T / 2, t: 0 };
      return true;
    },

    stop() { this.player.path = []; this.marker = null; },

    setDrag(sx, sy) {
      this.drag.x = sx + this.cam.x;
      this.drag.y = sy + this.cam.y;
      this.player.path = [];
      this.marker = null;
    },

    update(dt) {
      const p = this.player;
      p.anim += dt;
      if (this.encounterCooldown > 0) this.encounterCooldown -= dt;
      if (this.marker) this.marker.t += dt;

      // 드래그 이동: 손가락 방향으로 계속 걷기
      if (this.drag.active) {
        const dx = this.drag.x - p.x, dy = this.drag.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          this.stepMove(dx / dist * p.speed * dt, dy / dist * p.speed * dt);
          p.moving = true;
          p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        } else { p.moving = false; }
      } else if (p.path.length) {
        const next = p.path[0];
        const nx = next.x * T + T / 2, ny = next.y * T + T / 2;
        const dx = nx - p.x, dy = ny - p.y, dist = Math.hypot(dx, dy);
        if (dist < 2.2) {
          p.x = nx; p.y = ny;
          p.path.shift();
          this.onTileEnter(next.x, next.y);
          if (!p.path.length) { this.marker = null; p.moving = false; if (this.onArrive) this.onArrive(next.x, next.y); }
        } else {
          const sp = Math.min(p.speed * dt, dist);
          p.x += dx / dist * sp; p.y += dy / dist * sp;
          p.moving = true;
          p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          // 조우 판정: 걸어가다 풀숲을 밟으면
          const t = this.tileAt(p.x, p.y + 8);
          if (t.x !== this.lastTileX || t.y !== this.lastTileY) {
            this.lastTileX = t.x; this.lastTileY = t.y;
            this.onTileEnter(t.x, t.y);
          }
        }
      } else { p.moving = false; }

      p.frame = p.moving ? (Math.floor(p.anim * 7) % 2) : (Math.floor(p.anim * 1.6) % 2 ? 1 : 0);
      // 동행 소환수: 플레이어 뒤를 부드럽게 따라옴
      const b = this.buddy;
      const tx = p.x - 17 * (p.dir === 'right' ? -1 : 1), ty = p.y + 11;
      b.x += (tx - b.x) * Math.min(1, dt * 6);
      b.y += (ty - b.y) * Math.min(1, dt * 6);
      b.frame = Math.floor(this.player.anim * 4) % 2;

      this.centerCam(false, dt);
      this.updateDust(dt);
    },

    stepMove(dx, dy) {
      const p = this.player;
      const tryX = p.x + dx, tryY = p.y + dy;
      const foot = 9;
      const tx = Math.floor(tryX / T), ty = Math.floor((tryY + foot) / T);
      if (this.isWalkable(tx, ty)) { p.x = tryX; p.y = tryY; }
      else {
        // 벽에 닿으면 미끄러짐
        if (this.isWalkable(Math.floor(tryX / T), Math.floor((p.y + foot) / T))) p.x = tryX;
        else if (this.isWalkable(Math.floor(p.x / T), Math.floor((tryY + foot) / T))) p.y = tryY;
      }
      const t = this.tileAt(p.x, p.y + foot);
      if (t.x !== this.lastTileX || t.y !== this.lastTileY) {
        this.lastTileX = t.x; this.lastTileY = t.y;
        this.onTileEnter(t.x, t.y);
      }
    },

    onTileEnter(tx, ty) {
      const c = this.map[ty] && this.map[ty][tx];
      if (!c) return;
      if (c === 'A' && !this.state.purified && this.onAltar) {
        this.stop(); this.drag.active = false;
        this.onAltar();
        return;
      }
      if (c === 'S' && this.onSign) {
        this.onSign(tx, ty);
      }
      if (isEncounter(c) && this.encounterCooldown <= 0) {
        if (Math.random() < 0.34) {
          this.stop(); this.drag.active = false;
          this.encounterCooldown = 6;
          if (this.onEncounter) this.onEncounter({ x: tx, y: ty });
        }
      } else if (c === '.' && ty > 16 && this.encounterCooldown <= 0 && Math.random() < 0.035) {
        this.stop(); this.drag.active = false;
        this.encounterCooldown = 8;
        if (this.onEncounter) this.onEncounter({ x: tx, y: ty });
      }
    },

    centerCam(snap, dt) {
      const p = this.player;
      const targetX = Math.max(0, Math.min(this.cols * T - this.W, p.x - this.W / 2));
      const targetY = Math.max(0, Math.min(this.rws * T - this.H, p.y - this.H / 2));
      if (snap) { this.cam.x = targetX; this.cam.y = targetY; }
      else {
        const k = Math.min(1, (dt || 0.016) * 8);
        this.cam.x += (targetX - this.cam.x) * k;
        this.cam.y += (targetY - this.cam.y) * k;
      }
    },

    spawnParticles() {
      const r = Art.rng(1201);
      this.dust = [];
      for (let i = 0; i < 26; i++) {
        this.dust.push({ x: r() * this.cols * T, y: r() * this.rws * T, s: 0.2 + r() * 0.8, p: r() * 6.28 });
      }
    },
    updateDust(dt) {
      for (const d of this.dust) {
        d.p += dt * 0.6 * d.s;
        d.y += dt * 4 * d.s;
        d.x += Math.sin(d.p) * dt * 6;
        if (d.y > this.rws * T) { d.y = 0; d.x = Math.random() * this.cols * T; }
      }
    },

    // ── 렌더 ────────────────────────────────────────────────
    render() {
      const g = this.ctx, W = this.W, H = this.H;
      g.imageSmoothingEnabled = false;
      g.fillStyle = this.state.purified ? '#2c4a24' : '#2f2a36';
      g.fillRect(0, 0, W, H);

      const cx = this.cam.x, cy = this.cam.y;
      const x0 = Math.floor(cx / T) - 1, y0 = Math.floor(cy / T) - 1;
      const x1 = Math.ceil((cx + W) / T) + 1, y1 = Math.ceil((cy + H) / T) + 2;

      // 바닥
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= this.cols || y >= this.rws) continue;
          const c = this.map[y][x];
          const sx = Math.round(x * T - cx), sy = Math.round(y * T - cy);
          let kind = 'grass';
          if (c === ',' ) kind = 'path';
          else if (c === '~') kind = 'water';
          else if (c === 'B') kind = 'water';
          else if (c === 'b') kind = 'bush';
          else if (c === 'x') kind = 'poison';
          else if (c === 'T') kind = 'forest';
          else if (c === 'A') kind = 'grass';
          const variant = Math.abs(((x * 73856093) ^ (y * 19349663)) % 8);
          const st = this.cleanAt(x, y) ? 'good' : 'bad';
          if (kind === 'grass' || kind === 'path' || kind === 'forest') {
            const sv = 0;
            const sh = Art.sheet(kind, st, sv);
            g.drawImage(sh, (x % 4) * T, (y % 4) * T, T, T, sx, sy, T, T);
          } else {
            const img = Art.tile(kind, st, kind === 'water' || kind === 'bridge' ? (x + y) % 2 : variant);
            g.drawImage(img, sx, sy);
          }

          // 길 가장자리 풀 프린지
          if (kind === 'path') {
            const isPath = (xx, yy) => xx >= 0 && yy >= 0 && xx < this.cols && yy < this.rws && (this.map[yy][xx] === ',' || this.map[yy][xx] === 'B');
            if (!isPath(x, y - 1)) g.drawImage(Art.fringe(st, 'top'), sx, sy - 1);
            if (!isPath(x, y + 1)) g.drawImage(Art.fringe(st, 'bottom'), sx, sy + T - 6);
            if (!isPath(x - 1, y)) g.drawImage(Art.fringe(st, 'left'), sx - 1, sy);
            if (!isPath(x + 1, y)) g.drawImage(Art.fringe(st, 'right'), sx + T - 6, sy);
          }
          // 물가 거품
          if (kind === 'water') {
            const isLand = (xx, yy) => xx >= 0 && yy >= 0 && xx < this.cols && yy < this.rws && this.map[yy][xx] !== '~' && this.map[yy][xx] !== 'B';
            const cl = this.cleanAt(x, y);
            const foam = cl ? 'rgba(196,246,255,.62)' : 'rgba(150,168,176,.34)';
            const bank = cl ? 'rgba(26,74,52,.30)' : 'rgba(22,24,32,.42)';
            if (isLand(x, y - 1)) { g.fillStyle = bank; g.fillRect(sx, sy, T, 5); g.fillStyle = foam; g.fillRect(sx, sy, T, 2); }
            if (isLand(x, y + 1)) { g.fillStyle = bank; g.fillRect(sx, sy + T - 5, T, 5); g.fillStyle = foam; g.fillRect(sx, sy + T - 2, T, 2); }
            if (isLand(x - 1, y)) { g.fillStyle = bank; g.fillRect(sx, sy, 5, T); g.fillStyle = foam; g.fillRect(sx, sy, 2, T); }
            if (isLand(x + 1, y)) { g.fillStyle = bank; g.fillRect(sx + T - 5, sy, 5, T); g.fillStyle = foam; g.fillRect(sx + T - 2, sy, 2, T); }
            // 물가에 걸친 풀 — 직선 경계를 풀어 준다
            if (isLand(x, y - 1)) g.drawImage(Art.fringe(st, 'top'), sx, sy - 1);
            if (isLand(x, y + 1)) g.drawImage(Art.fringe(st, 'bottom'), sx, sy + T - 6);
            if (isLand(x - 1, y)) g.drawImage(Art.fringe(st, 'left'), sx - 1, sy);
            if (isLand(x + 1, y)) g.drawImage(Art.fringe(st, 'right'), sx + T - 6, sy);
          }
          // 풀숲 흔들림
          if (kind === 'bush' && this.player) {
            const dx = (x * T + T / 2) - this.player.x, dy = (y * T + T / 2) - this.player.y;
            if (Math.hypot(dx, dy) < 36) {
              g.fillStyle = 'rgba(255,255,255,.09)';
              g.fillRect(sx, sy + 4, T, 3);
            }
          }
        }
      }

      // 소품 + 캐릭터 y정렬
      const list = [];
      for (const p of this.props) {
        if (p.x < x0 - 2 || p.x > x1 + 2 || p.y < y0 - 3 || p.y > y1 + 3) continue;
        list.push(p);
      }
      list.push({ kind: 'player', x: this.player.x, y: this.player.y, base: this.player.y + 12 });
      list.push({ kind: 'buddy', x: this.buddy.x, y: this.buddy.y, base: this.buddy.y + 8 });
      list.sort((a, b) => a.base - b.base);

      for (const p of list) {
        if (p.kind === 'player') this.drawPlayer(g, cx, cy);
        else if (p.kind === 'buddy') this.drawBuddy(g, cx, cy);
        else this.drawProp(g, p, this.cleanAt(p.x, p.y) ? 'good' : 'bad', cx, cy);
      }

      // 정화 파동 링
      if (this.purifyWave > 0 && !this.state.purified) {
        const ax = 19.5 * T - cx, ay = 47 * T - cy;
        const r = this.purifyWave * 64 * T;
        g.strokeStyle = 'rgba(210,255,190,.5)';
        g.lineWidth = 3;
        g.beginPath(); g.arc(ax, ay, r, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(255,255,220,.25)';
        g.beginPath(); g.arc(ax, ay, r * 0.82, 0, Math.PI * 2); g.stroke();
      }

      // 반딧불/먼지
      for (const d of this.dust) {
        const sx = d.x - cx, sy = d.y - cy;
        if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue;
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(d.p * 2));
        g.fillStyle = this.state.purified ? `rgba(180,255,170,${a})` : `rgba(200,170,220,${a * 0.7})`;
        const s = d.s > 0.7 ? 2 : 1;
        g.fillRect(sx | 0, sy | 0, s, s);
      }

      // 목적지 마커
      if (this.marker) {
        const mx = this.marker.x - cx, my = this.marker.y - cy;
        const t = this.marker.t;
        const pulse = 1 + Math.sin(t * 5) * 0.18;
        g.strokeStyle = 'rgba(150,255,170,.9)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(mx, my + 8, 8 * pulse, 4 * pulse, 0, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = 'rgba(200,255,210,.8)';
        g.fillRect(mx - 1, my - 12 - Math.sin(t * 4) * 2, 2, 4);
        for (let i = 0; i < 3; i++) {
          const a = t * 2 + i * 2.1;
          g.globalAlpha = 0.35 + 0.35 * Math.sin(a * 2);
          g.fillRect(mx + Math.cos(a) * 7, my + 6 + Math.sin(a) * 3, 1, 1);
          g.globalAlpha = 1;
        }
      }

      // 오염 비네트
      if (!this.state.purified) {
        const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
        vg.addColorStop(0, 'rgba(40,20,50,0)');
        vg.addColorStop(1, 'rgba(36,16,44,0.5)');
        g.fillStyle = vg; g.fillRect(0, 0, W, H);
      }
    },

    drawProp(g, p, st, cx, cy) {
      let img = null, dx = 0, dy = 0;
      const px = p.x * T - cx, py = p.base - cy;
      const footW = (p.w || 1) * T;
      if (p.kind === 'tree') {
        const v = p.v || 0;
        img = Art.prop(st === 'good' ? (v === 1 ? 'tree2' : v === 2 ? 'tree3' : 'tree') : 'tree_dead', st);
      } else {
        img = Art.prop(p.kind, st);
      }
      if (!img || !img.width) return;
      const sc = p.scale || 1;
      const iw = img.width * sc, ih = img.height * sc;
      switch (p.kind) {
        case 'tree': dx = (T - iw) / 2; dy = -ih + 4; break;
        case 'rock': dx = (T - iw) / 2; dy = -ih + 4; break;
        case 'stump': dx = (T - iw) / 2; dy = -ih + 6; break;
        case 'mushroom': dx = (T - iw) / 2; dy = -ih + 5; break;
        case 'flower': dx = (T - iw) / 2; dy = -ih + 2; break;
        case 'sign': dx = (T - iw) / 2; dy = -ih + 2; break;
        case 'lamp': dx = (T - iw) / 2; dy = -ih + 4; break;
        case 'fence': dx = 0; dy = -ih + 2; break;
        case 'well': dx = (footW - iw) / 2; dy = -ih + 10; break;
        case 'house': case 'house2': dx = (footW - iw) / 2; dy = -ih + 10; break;
        case 'altar': dx = (footW - iw) / 2; dy = -ih + 16; break;
        case 'bridge': dx = -6; dy = -ih + 22; break;
      }
      // 그림자
      if (p.kind === 'house' || p.kind === 'house2' || p.kind === 'altar' || p.kind === 'well') {
        g.fillStyle = 'rgba(10,18,8,.22)';
        g.beginPath();
        const w = footW;
        g.ellipse(px + w / 2, py + 2, w * 0.44, 7, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (p.flip) {
        g.save();
        g.translate(Math.round(px + dx) * 2 + iw, 0);
        g.scale(-1, 1);
        g.drawImage(img, Math.round(px + dx), Math.round(py + dy), iw, ih);
        g.restore();
      } else {
        g.drawImage(img, Math.round(px + dx), Math.round(py + dy), iw, ih);
      }
      // 제단 표식
      if (p.kind === 'altar' && !this.state.purified) {
        const t = performance.now() / 1000;
        g.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2);
        g.fillStyle = '#c8a0e8';
        for (let i = 0; i < 4; i++) {
          const a = t + i * 1.6;
          g.fillRect(Math.round(px + 48 + Math.cos(a) * 26), Math.round(py - 34 + Math.sin(a) * 10), 2, 2);
        }
        g.globalAlpha = 1;
      }
    },

    drawPlayer(g, cx, cy) {
      const p = this.player;
      const img = Art.heroSprite(p.dir, p.frame);
      const x = Math.round(p.x - cx - img.width / 2);
      const y = Math.round(p.y - cy - img.height + 11);
      g.drawImage(img, x, y);
    },
    drawBuddy(g, cx, cy) {
      const kind = this.state.starterType || 'grass';
      const leader = this.state.party && this.state.party[0];
      const img = (leader && Art.buddyOf(leader.line)) || Art.buddySprite(kind, this.buddy.frame);
      const x = Math.round(this.buddy.x - cx - img.width / 2);
      const y = Math.round(this.buddy.y - cy - img.height + 7);
      g.drawImage(img, x, y);
    }
  };

  global.Engine = Engine;
})(window);
