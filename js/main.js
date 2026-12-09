/* 《드루이드 판타지》 Phase 1 — 진행(타이틀 → 스타터 → 필드 → 보스 정화) */
(function (global) {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE_KEY = 'druid_fantasy_p1_v1';

  const Game = {
    state: null, selected: null, cine: false, saveT: 0, started: false,

    // ── 사운드(작은 칩튠 효과음) ─────────────────────────────
    audio: null, _noise: null,
    ac() {
      if (!this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
      const ac = this.audio;
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      return ac;
    },
    // 단음 — to를 주면 주파수가 미끄러진다
    beep(freq, dur, type, vol, to) {
      try {
        const ac = this.ac();
        const o = ac.createOscillator(), g = ac.createGain();
        const d = dur || 0.08, v = vol === undefined ? 0.045 : vol;
        o.type = type || 'square';
        const t = ac.currentTime;
        o.frequency.setValueAtTime(freq, t);
        if (to !== undefined) o.frequency.exponentialRampToValueAtTime(Math.max(24, to), t + d);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + d);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* 사운드 없이 진행 */ }
    },
    // 잡음(밴드패스) — 타격·바람·폭발의 질감
    noise(dur, vol, freq, q) {
      try {
        const ac = this.ac();
        if (!this._noise) {
          const len = Math.floor(ac.sampleRate * 0.5);
          const buf = ac.createBuffer(1, len, ac.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
          this._noise = buf;
        }
        const src = ac.createBufferSource(); src.buffer = this._noise;
        const f = ac.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 1.1;
        const g = ac.createGain();
        const t = ac.currentTime, d = dur || 0.08, v = vol === undefined ? 0.05 : vol;
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + d);
        src.connect(f); f.connect(g); g.connect(ac.destination);
        src.start(t); src.stop(t + d + 0.02);
      } catch (e) { /* 사운드 없이 진행 */ }
    },
    sfx(kind) {
      const later = (ms, fn) => setTimeout(fn, ms);
      try {
        switch (kind) {
          case 'tap': this.beep(660, 0.05, 'square', 0.028); break;
          case 'ok': this.beep(520, 0.07, 'square', 0.035); later(70, () => this.beep(780, 0.09, 'square', 0.032)); break;
          case 'cast': this.beep(520, 0.06, 'triangle', 0.028, 700); this.noise(0.07, 0.018, 900, 0.9); break;
          case 'hit': this.noise(0.05, 0.045, 900, 0.9); this.beep(180, 0.07, 'square', 0.04, 90); break;
          case 'crit': this.noise(0.09, 0.055, 1600, 0.8); this.beep(270, 0.12, 'square', 0.045, 90); later(40, () => this.beep(1046, 0.09, 'triangle', 0.03)); break;
          case 'weak': this.beep(900, 0.07, 'square', 0.032, 640); this.noise(0.06, 0.03, 1500, 1); break;
          case 'miss': this.noise(0.13, 0.025, 520, 0.7); this.beep(300, 0.12, 'sine', 0.02, 170); break;
          case 'reflect': this.beep(1240, 0.05, 'square', 0.03); later(50, () => this.beep(900, 0.06, 'square', 0.024)); break;
          case 'fire': this.noise(0.16, 0.045, 720, 0.8); this.beep(320, 0.18, 'sawtooth', 0.03, 80); break;
          case 'water': this.beep(700, 0.1, 'sine', 0.038, 300); later(60, () => this.beep(1100, 0.08, 'sine', 0.024, 520)); break;
          case 'thunder': this.noise(0.22, 0.055, 2200, 0.6); this.beep(90, 0.2, 'square', 0.038, 50); break;
          case 'ice': this.beep(1400, 0.06, 'triangle', 0.033, 900); later(45, () => this.beep(1900, 0.09, 'triangle', 0.026, 1200)); break;
          case 'leaf': this.noise(0.12, 0.034, 2600, 0.9); this.beep(600, 0.05, 'triangle', 0.02, 900); break;
          case 'earth': this.noise(0.2, 0.055, 180, 0.7); this.beep(70, 0.2, 'square', 0.042, 45); break;
          case 'wind': this.noise(0.18, 0.036, 1000, 0.6); later(70, () => this.noise(0.12, 0.026, 1800, 0.8)); break;
          case 'poison': this.beep(240, 0.16, 'sine', 0.032, 170); later(80, () => this.beep(360, 0.12, 'sine', 0.02, 260)); break;
          case 'light': [660, 880, 1320].forEach((f, i) => later(i * 55, () => this.beep(f, 0.1, 'triangle', 0.03))); break;
          case 'dark': this.beep(150, 0.2, 'sawtooth', 0.038, 60); this.noise(0.12, 0.028, 400, 0.8); break;
          case 'heal': [523, 659, 784].forEach((f, i) => later(i * 70, () => this.beep(f, 0.14, 'sine', 0.035))); break;
          case 'shield': this.beep(880, 0.06, 'square', 0.028); later(40, () => this.beep(1180, 0.1, 'triangle', 0.024)); break;
          case 'bond': this.beep(740, 0.08, 'sine', 0.034); later(70, () => this.beep(990, 0.1, 'sine', 0.03)); break;
          case 'bondOk': [660, 880, 1100, 1320].forEach((f, i) => later(i * 80, () => this.beep(f, 0.14, 'sine', 0.038))); break;
          case 'seed': [784, 988, 1318].forEach((f, i) => later(i * 70, () => this.beep(f, 0.16, 'triangle', 0.032))); break;
          case 'swap': this.noise(0.1, 0.028, 1500, 1); this.beep(520, 0.08, 'triangle', 0.026, 700); break;
          case 'win': [523, 659, 784, 1046].forEach((f, i) => later(i * 90, () => this.beep(f, 0.15, 'square', 0.036))); break;
          case 'heart': this.beep(880, 0.07, 'sine', 0.045); later(80, () => this.beep(1180, 0.1, 'sine', 0.036)); break;
          case 'evo': [523, 659, 784, 1046].forEach((f, i) => later(i * 110, () => this.beep(f, 0.13, 'square', 0.042))); break;
          case 'purify': [392, 523, 659, 784, 1046].forEach((f, i) => later(i * 190, () => this.beep(f, 0.35, 'triangle', 0.046))); break;
          case 'fail': this.beep(180, 0.18, 'sawtooth', 0.036); break;
          default: break;
        }
      } catch (e) { /* 사운드 없이 진행 */ }
    },

    // ── 저장/불러오기 ────────────────────────────────────────
    save() {
      if (!this.state) return;
      try {
        this.state.player = { x: Math.floor(Engine.player.x / 24), y: Math.floor(Engine.player.y / 24) };
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      } catch (e) {}
    },
    loadSave() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        if (!s || !s.started) return null;
        return s;
      } catch (e) { return null; }
    },

    // ── 시작 ────────────────────────────────────────────────
    boot() {
      // 타이틀 아트
      const tc = $('#titleArt');
      const drawTitle = () => {
        const r = tc.getBoundingClientRect();
        tc.width = Math.round(r.width * Math.min(3, devicePixelRatio || 1));
        tc.height = Math.round(r.height * Math.min(3, devicePixelRatio || 1));
        const g = tc.getContext('2d');
        g.imageSmoothingEnabled = false;
        const bg = Art.titleBg();
        const s = Math.max(tc.width / bg.width, tc.height / bg.height);
        g.drawImage(bg, (tc.width - bg.width * s) / 2, (tc.height - bg.height * s) / 2, bg.width * s, bg.height * s);
      };
      drawTitle();
      window.addEventListener('resize', () => { if ($('#title').classList.contains('on')) drawTitle(); });

      const oc = $('#openingArt');
      oc.width = 390; oc.height = 844;
      oc.getContext('2d').drawImage(Art.openingScene(), 0, 0);

      // 아이콘 그리기
      document.querySelectorAll('[data-icon]').forEach(c => {
        const b = Art.iconSprite(c.dataset.icon);
        c.width = 24; c.height = 24;
        c.getContext('2d').drawImage(b, 0, 0);
      });
      const leaf = $('#purifyLeaf'); leaf.width = 14; leaf.height = 14;
      leaf.getContext('2d').drawImage(Art.iconSprite('seed'), 0, 0, 24, 24, 0, 0, 14, 14);
      document.querySelectorAll('[data-cmdicon]').forEach(c => {
        const map = { attack: 'attack', magic: 'magic', bond: 'heart', swap: 'party' };
        const b = Art.iconSprite(map[c.dataset.cmdicon] || 'heart');
        c.width = 22; c.height = 22;
        c.getContext('2d').drawImage(b, 0, 0, 24, 24, 0, 0, 22, 22);
      });

      // 초상화
      const pc = $('#portrait');
      const pcanvas = document.createElement('canvas');
      pcanvas.width = 46; pcanvas.height = 60;
      const pg = pcanvas.getContext('2d');
      pg.imageSmoothingEnabled = false;
      const hero = Art.portraitHero();
      pg.drawImage(hero, 0, 0, hero.width, hero.height, 1, 2, 44, 57);
      pc.appendChild(pcanvas);

      Battle.bindCommands();
      UI.bindSheet();
      Engine.mount($('#map'));
      Engine.active = false;

      // 타이틀 버튼
      const saved = this.loadSave();
      if (saved) {
        $('#btnContinue').style.display = 'block';
        $('#btnContinue').textContent = '이어서 하기 · 정화 ' + saved.purifyCount + '/10';
      }
      $('#btnStart').onclick = () => { this.sfx('ok'); this.startNew(saved); };
      $('#btnContinue').onclick = () => { this.sfx('ok'); this.resume(saved); };
      this.bindMapInput();
      window.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
      setInterval(() => { if (this.started) this.save(); }, 15000);
    },

    show(id) {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
      $(id).classList.add('on');
    },

    startNew(saved) {
      if (saved) {
        UI.confirm({ title: '새로 시작할까요?', body: '지금 저장된 여정이 사라집니다.', okText: '새로 시작', cancelText: '그만두기' }).then(ok => {
          if (ok) this.opening();
        });
      } else this.opening();
    },

    async opening() {
      this.show('#opening');
      await UI.say([
        '어머니나무가 앓기 시작한 건, 지난봄부터였어.',
        '검은 씨앗이 떨어진 땅은 하나씩 시들었고, 골짜기의 수호 정령마저 폭주했단다.',
        '그래서 네 영혼 씨앗에, 어머니나무의 작은 씨앗을 하나 심어 두었어.',
        '가서, 시든 숲을 정화해 주세요. 숲이 다시 노래할 수 있게.'
      ], { who: '뿌리할매' });
      this.starterSelect();
    },

    starterSelect() {
      this.show('#select');
      const cards = $('#cards');
      cards.innerHTML = '';
      const desc = $('#selectDesc');
      const pick = $('#btnPick');
      pick.disabled = true;
      const lines = ['G01', 'F01', 'W01'];
      this.selected = null;
      lines.forEach(line => {
        const L = DATA.LINES[line], sp = DATA.species(line, 1);
        const card = document.createElement('button');
        card.className = 'card';
        card.dataset.line = line;
        card.innerHTML = `
          <div class="art"><img src="${L.img[0]}" alt=""></div>
          <div class="meta">
            <div class="nm">${sp.name}</div>
            <div class="role">${DATA.TYPES[sp.type].name} · ${DATA.ROLE_INFO[sp.role].name}</div>
            <div class="spec">주특기 ${sp.specialty}</div>
            <div class="spec" style="color:#8fb87a">${sp.trait}</div>
          </div>
            <canvas class="type" width="16" height="16" style="width:16px;height:16px"></canvas>`;
        card.querySelector('canvas').getContext('2d').drawImage(Art.badge(sp.type, 16), 0, 0);
        card.onclick = () => {
          this.sfx('tap');
          this.selected = line;
          cards.querySelectorAll('.card').forEach(c => c.classList.toggle('sel', c === card));
          pick.disabled = false;
          desc.textContent = {
            G01: '도토리콩 · 단단한 껍질로 앞을 지키는 철벽. 맞아 가며 시간을 벌어 줍니다.',
            F01: '숯불 여우 · 먼저 달려드는 선봉. 첫 턴에 강한 한 방을 냅니다.',
            W01: '물결 도롱뇽 · 상처를 씻는 치유. 오래 싸울수록 이깁니다.'
          }[line];
        };
        cards.appendChild(card);
      });
      pick.onclick = () => { if (!this.selected) return; this.sfx('ok'); this.beginAdventure(this.selected); };
    },

    beginAdventure(line) {
      const sp = DATA.species(line, 1);
      const c = { line, stage: 1, lv: 1, xp: 0, status: {}, maxhp: 0 };
      Battle.recalc(c);
      c.hp = c.maxhp;
      this.state = {
        started: true, starter: line, party: [c], box: [],
        dex: { [sp.id]: true },
        bag: { fruit: 5, seed: 5, attrSeed: 0 },
        purifyCount: 0, purified: false,
        druid: { hp: 32, maxhp: 32, mp: 100, maxmp: 100 },
        player: { x: MAP_START.x, y: MAP_START.y }
      };
      this.enterField();
      this.save();
      setTimeout(async () => {
        await UI.say([
          `자, 이 아이가 네 첫 소환수란다. ${sp.name}.`,
          '땅을 한 번 톡 누르면 그리로 걸어가고, 손가락으로 끌면 따라 걷는다.',
          '풀숲을 지나다 보면 야생 소환수가 튀어나와. 마음이 열린 아이에게는 영혼 씨앗으로 계약할 수 있지.',
          '준비됐니? 숲 안쪽 제단에서 고목 대왕이 널 기다린다.'
        ], { who: '뿌리할매' });
      }, 380);
    },

    resume(saved) {
      this.state = saved;
      this.enterField();
      UI.toast('저장된 여정을 불러왔습니다');
    },

    enterField() {
      this.started = true;
      const s = this.state;
      UI.setState(s);
      this.show('#field');
      Engine.active = true;
      Engine.resize();
      Engine.setState({ purified: s.purified, starterType: DATA.LINES[s.starter].type });
      const p = s.player || MAP_START;
      Engine.placeAt(p.x, p.y);
      Engine.encounterCooldown = 2;
      UI.syncHud();
      Engine.onEncounter = (t) => this.startEncounter(t);
      Engine.onAltar = () => this.altarEvent();
      Engine.onSign = (x, y) => this.signEvent(x, y);
      this.saveT = 0;
    },

    signEvent(x, y) {
      const map = {
        '18,6': '뿌리마을 · 그루터기 골짜기. 남쪽 숲으로 가는 길.',
        '31,14': '주의 — 숲 안쪽 제단에 폭주한 수호 정령이 있습니다.'
      };
      const t = map[x + ',' + y];
      if (t) UI.toast(t, 2600);
    },

    // ── 입력 ────────────────────────────────────────────────
    bindMapInput() {
      const cvs = $('#map');
      let down = null, dragging = false, moved = 0;
      const rectPos = (e) => {
        const r = cvs.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      cvs.addEventListener('pointerdown', (e) => {
        if (!this.started || this.cine) return;
        e.preventDefault();
        cvs.setPointerCapture && cvs.setPointerCapture(e.pointerId);
        down = rectPos(e); dragging = false; moved = 0;
        Engine.drag.active = false;
      });
      cvs.addEventListener('pointermove', (e) => {
        if (!down || this.cine) return;
        e.preventDefault();
        const p = rectPos(e);
        moved = Math.hypot(p.x - down.x, p.y - down.y);
        if (moved > 7) {
          if (!dragging) { dragging = true; UI.fadeHint(); }
          Engine.drag.active = true;
          Engine.setDrag(p.x, p.y);
        }
      });
      const end = (e) => {
        if (!down) return;
        const p = rectPos(e);
        if (!dragging && moved < 9) {
          this.tapAt(p.x, p.y);
        }
        Engine.drag.active = false;
        down = null; dragging = false;
      };
      cvs.addEventListener('pointerup', end);
      cvs.addEventListener('pointercancel', () => { Engine.drag.active = false; down = null; dragging = false; });
      cvs.addEventListener('contextmenu', e => e.preventDefault());
      setTimeout(() => UI.fadeHint(), 9000);
    },

    tapAt(sx, sy) {
      this.sfx('tap');
      const w = Engine.screenToWorld(sx, sy);
      const tx = Math.floor(w.x / 24), ty = Math.floor(w.y / 24);
      const ch = Engine.map[ty] && Engine.map[ty][tx];
      if (ch === 'A' || (tx >= 18 && tx <= 21 && ty >= 45 && ty <= 50)) { this.approachAltar(); return; }
      const ok = Engine.walkTo(tx, ty, {
        fail: () => {
          // 막힌 곳(나무·바위) 근처면 다가가기
          for (let r = 1; r <= 2; r++) {
            for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
              if (Engine.isWalkable(tx + dx, ty + dy)) { Engine.walkTo(tx + dx, ty + dy); return; }
            }
          }
        }
      });
      if (ok) UI.fadeHint();
    },

    approachAltar() {
      if (this.state.purified) { UI.toast('제단은 조용하다. 숲이 다시 노래하고 있다.'); return; }
      const spot = Engine.isWalkable(20, 45) ? { x: 20, y: 45 } : { x: 20, y: 44 };
      Engine.walkTo(spot.x, spot.y);
      Engine.onArrive = () => { Engine.onArrive = null; this.altarEvent(); };
    },

    async altarEvent() {
      if (this.cine) return;
      if (this.state.purified) { UI.toast('정화된 제단. 수호 정령은 잠들어 있다.'); return; }
      Engine.stop();
      this.cine = true;
      const go = await UI.confirm({
        title: '제단 · 폭주한 수호 정령',
        body: '고목 대왕이 검은 씨앗을 삼킨 채 몸부림치고 있다. 진정시키러 다가갈까?',
        okText: '다가간다', cancelText: '조금 더 준비'
      });
      this.cine = false;
      if (!go) return;
      this.startBoss();
    },

    // ── 조우/전투 ───────────────────────────────────────────
    startEncounter(t) {
      const s = this.state;
      const pool = DATA.WILD.base.map(w => ({ ...w }));
      if (s.purified) DATA.WILD.calm.forEach(w => pool.push({ ...w, w: 1 }));
      const total = pool.reduce((a, b) => a + b.w, 0);
      let r = Math.random() * total, pick = pool[0];
      for (const p of pool) { r -= p.w; if (r <= 0) { pick = p; break; } }
      // 2단계 야생은 선두가 한 번 진화한 뒤(lv3)부터 섞여 나온다 — 초반 즉사 방지
      const lead = s.party[0];
      let stage = 1;
      if (pick.line !== 'G10' && lead && lead.lv >= 3 && Math.random() < 0.22) stage = 2;
      const lv = Math.round((pick.lv[0] + Math.random() * (pick.lv[1] - pick.lv[0])) + (stage - 1) * 2);
      Engine.stop();
      Engine.active = false;
      Battle.open({
        party: s.party, activeIdx: 0, dex: s.dex, bag: s.bag, druid: s.druid,
        enemy: { line: pick.line, stage, lv: Math.max(1, lv) },
        wild: true, mode: s.purified ? 'purified' : 'bad',
        onEnd: (res) => this.afterBattle(res),
        onCapture: (res) => this.onCapture(res.creature),
        onEvolve: (c) => this.addDex(c)
      });
    },

    startBoss() {
      const s = this.state;
      s.druid.hp = s.druid.maxhp; s.druid.mp = s.druid.maxmp;
      Engine.stop(); Engine.active = false;
      Battle.open({
        party: s.party, activeIdx: 0, dex: s.dex, bag: s.bag, druid: s.druid,
        enemy: { line: 'G10', stage: 3, lv: 8 },
        wild: false, boss: true, mode: s.purified ? 'purified' : 'bad',
        onEnd: (res) => {
          if (res.result === 'purify') this.purifySequence();
          else this.afterBattle(res);
        },
        onEvolve: (c) => this.addDex(c)
      });
    },

    onCapture(c) {
      const s = this.state;
      this.addDex(c);
      if (s.party.length < 3) s.party.push(c);
      else s.box.push(c);
      const nm = DATA.species(c.line, c.stage).name;
      UI.toast(`${nm}${(/[가-힣]/.test(nm.slice(-1)) && (nm.charCodeAt(nm.length-1)-0xAC00)%28 ? '이' : '가')} 파티에 합류!`);
    },

    addDex(c) {
      const sp = DATA.species(c.line, c.stage);
      if (!this.state.dex[sp.id]) this.state.dex[sp.id] = true;
    },

    afterBattle(res) {
      Battle.state.active = false;
      const s = this.state;
      // 전투 후 회복(드루이드/소환수 일부)
      s.druid.hp = s.druid.maxhp;
      s.druid.mp = Math.min(s.druid.maxmp, s.druid.mp + 30);
      s.party.forEach(c => { c.hp = Math.max(1, c.hp); });
      this.show('#field');
      Engine.active = true;
      Engine.resize();
      Engine.encounterCooldown = 3;
      UI.syncHud();
      this.save();
      if (res.result === 'lose') {
        UI.toast('뿌리할매가 데려다주었다… 마을에서 다시 준비하자', 2600);
        s.party.forEach(c => { c.hp = c.maxhp; });
        Engine.placeAt(MAP_START.x, MAP_START.y);
        UI.syncHud();
        this.save();
      } else if (res.result === 'capture') {
        this.sfx('heart');
      }
    },

    // ── 보스 정화 ───────────────────────────────────────────
    async purifySequence() {
      this.cine = true;
      Battle.state.active = false;
      const s = this.state;
      this.show('#field');
      Engine.active = true;
      Engine.resize();
      Engine.placeAt(20, 44);
      Engine.purifyWave = 0.001;
      Engine.state.purified = false;
      const cine = $('#cinematic');
      cine.classList.add('on');
      cine.style.background = 'transparent';
      const cvs = $('#cineCanvas');
      const dpr = Math.min(3, devicePixelRatio || 1);
      const r0 = cine.getBoundingClientRect();
      cvs.width = Math.round(r0.width * dpr); cvs.height = Math.round(r0.height * dpr);
      const g = cvs.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const text = $('#cineText');
      text.classList.remove('on');
      text.innerHTML = '고목 대왕이 잠들었다…<br><span style="font-size:12px;color:#b8e0a8">검은 씨앗이 부서진다</span>';
      setTimeout(() => text.classList.add('on'), 250);
      this.sfx('purify');

      let t0 = performance.now(), skipped = false;
      const skip = () => { skipped = true; };
      $('#cineSkip').onclick = skip;
      const petals = [];
      for (let i = 0; i < 70; i++) petals.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * 6.28, c: Math.random() });
      const W = r0.width, H = r0.height;
      await new Promise(resolve => {
        const loop = (now) => {
          const t = (now - t0) / 1000;
          const prog = skipped ? 1 : Math.min(1, t / 3.2);
          Engine.purifyWave = Math.max(0.001, prog);
          // 빛의 물결
          g.clearRect(0, 0, W, H);
          const ax = W / 2, ay = H * 0.66;
          const rad = prog * Math.hypot(W, H) * 0.9;
          const grd = g.createRadialGradient(ax, ay, Math.max(1, rad * 0.7), ax, ay, Math.max(2, rad));
          grd.addColorStop(0, 'rgba(220,255,190,0)');
          grd.addColorStop(0.8, `rgba(190,255,170,${0.18 * (1 - prog * 0.3)})`);
          grd.addColorStop(1, 'rgba(255,255,220,0)');
          g.fillStyle = grd; g.fillRect(0, 0, W, H);
          // 꽃잎·반딧불
          for (const p of petals) {
            p.y += 0.0016 * p.s * (1 + prog);
            p.p += 0.02;
            const x = (p.x * W + Math.sin(p.p) * 18 + W) % W;
            const y = (p.y * H) % H;
            if (prog < 0.15) continue;
            g.fillStyle = p.c < 0.4 ? '#f4a8c4' : p.c < 0.7 ? '#fff0a8' : '#c8ffb0';
            g.globalAlpha = 0.55 + 0.45 * Math.sin(p.p * 2);
            g.fillRect(x, y, 2, 2);
          }
          g.globalAlpha = 1;
          // 햇살
          if (prog > 0.35) {
            const a = (prog - 0.35) / 0.65;
            g.globalAlpha = 0.22 * a;
            for (let i = 0; i < 5; i++) {
              g.fillStyle = '#fffbe0';
              g.beginPath();
              g.moveTo(W * (0.1 + i * 0.18), 0);
              g.lineTo(W * (0.16 + i * 0.18), 0);
              g.lineTo(W * (0.34 + i * 0.16), H);
              g.lineTo(W * (0.2 + i * 0.16), H);
              g.fill();
            }
            g.globalAlpha = 1;
          }
          if (prog >= 1) { resolve(); return; }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });

      // 마무리: 초록빛으로 채우고 줄인다
      Engine.state.purified = true;
      Engine.purifyWave = 0;
      text.innerHTML = '시든 숲을 정화했다!<br><span style="font-size:12px;color:#b8e0a8">정화도 1/10 · 숲이 다시 노래한다</span>';
      this.sfx('ok');
      await new Promise(r => setTimeout(r, 1500));
      cine.classList.remove('on');
      $('#cineSkip').onclick = null;

      // 보상: 수호 정령 1단계 합류 + 속성 씨앗 + 정화도
      s.purified = true;
      Engine.setState({ purified: true });
      s.purifyCount = 1;
      s.bag.attrSeed = (s.bag.attrSeed || 0) + 1;
      s.bag.seed = (s.bag.seed || 0) + 3;
      const prince = { line: 'G10', stage: 1, lv: 5, xp: 0, status: {}, maxhp: 0 };
      Battle.recalc(prince);
      prince.hp = prince.maxhp;
      this.addDex(prince);
      if (s.party.length < 3) s.party.push(prince);
      else s.box.push(prince);
      s.druid.hp = s.druid.maxhp;
      UI.syncHud();
      UI.banner('정화도 1/10 — 시든 숲 정화 완료', 2800);
      this.save();
      this.cine = false;
      Engine.encounterCooldown = 4;
      setTimeout(async () => {
        await UI.say([
          '고목 대왕이 잠에서 깼다. 검은 씨앗은 이미 부서졌고, 뿔이 작아진 어린 왕자가 곁에 서 있다.',
          '도토리 왕자가 파티에 합류했다! (수호 정령 · 풀 · 철벽)',
          '숲이 다시 노래한다. 이제 시든 숲에는 꽃이 피고, 반딧불이 돌아왔어.'
        ], { who: '어머니나무의 목소리' });
      }, 1200);
    }
  };

  // UI 헬퍼
  UI.fadeHint = function () {
    const h = document.getElementById('mapHint');
    if (h) h.style.opacity = '0';
  };

  window.addEventListener('DOMContentLoaded', () => {
    Game.boot();
    window.Game = Game;
  });
  global.Game = Game;
})(window);
