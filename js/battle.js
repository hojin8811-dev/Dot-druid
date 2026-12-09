/* 《드루이드 판타지》 v10 — 전투 4커맨드 · 개성 기술 메커니즘 · 교감 계약 · 진화
   v10 확장: 연타 / 흡혈 / 보호막 / 가시 반사 / 상태이상(화상·중독·빙결·감전·속박·눈부심·저주)
             선제(priority) / 방어 관통 / 반동 / 저체력 역전 / 처형 / 정화 / 치명타
   턴 처리: 속도가 빠른 쪽이 먼저 움직이고, 선제 기술은 속도를 무시한다. */
(function (global) {
  'use strict';

  const B = {
    active: false, wild: true, boss: false, over: false, busy: false,
    enemy: null, party: [], activeIdx: 0, dex: null, bag: null,
    druid: { hp: 32, maxhp: 32, mp: 100, maxmp: 100 },
    heart: 0, turn: 1, warmed: false,
    log: [], scene: null,
    mode: 'bad',
    onEnd: null, onCapture: null, onEvolve: null,
    anim: 0, hurtP: 0, hurtE: 0, kbP: 0, kbE: 0,
    dashP: null, dashE: null, _last: 0,
    submenu: null, enemyActed: false
  };

  const $ = s => document.querySelector(s);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 받침에 맞는 조사 (은/는, 이/가, 을/를)
  function josa(word, a, b) {
    const w = String(word || '');
    const c = w.charCodeAt(w.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b;
    return a + '(' + b + ')';
  }
  const jEun = w => josa(w, '은', '는');
  const jI = w => josa(w, '이', '가');
  const jEul = w => josa(w, '을', '를');

  // ── 스탯 ──────────────────────────────────────────────────
  function statsOf(c) {
    const sp = DATA.species(c.line, c.stage);
    const s = sp.stats;
    const k = 1 + 0.07 * (c.lv - 1);
    return {
      maxhp: Math.round(s.hp * k), mp: Math.round(s.mp * k), atk: s.atk * k,
      def: s.def * k, mag: s.mag * k, spd: s.spd * k, sp
    };
  }
  function recalc(c) {
    const st = statsOf(c);
    const prev = c.maxhp || st.maxhp;
    c.maxhp = st.maxhp;
    if (!c.hp || c.hp <= 0) c.hp = st.maxhp;
    else c.hp = Math.min(st.maxhp, c.hp + Math.max(0, st.maxhp - prev));
    c.mp = Math.min(st.mp, (c.mp === undefined ? st.mp : c.mp));
    return c;
  }
  function activeCreature() { return B.party[B.activeIdx]; }

  // ── 전투 단위 공통 ────────────────────────────────────────
  function isEnemy(u) { return u === B.enemy; }
  function unitOf(side) { return side === 'p' ? activeCreature() : B.enemy; }
  function otherOf(side) { return side === 'p' ? B.enemy : activeCreature(); }
  function nameOf(u) { return isEnemy(u) ? u.name : DATA.species(u.line, u.stage).name; }
  function statsOfUnit(u) {
    if (isEnemy(u)) return { maxhp: u.maxhp, atk: u.atk, def: u.def, mag: u.mag, spd: u.spd };
    return statsOf(u);
  }
  function ensure(u) {
    u.status = u.status || {};
    u.buffs = u.buffs || {};
    if (u.shield && u.shield.amt <= 0) u.shield = null;
    return u;
  }
  function stOf(u, k) { return (u.status && u.status[k]) || 0; }
  function buffOf(u, k) { const b = u.buffs && u.buffs[k]; return b && b.turns > 0 ? b.amt / 100 : 0; }
  function atkMul(u) {
    let m = 1 + buffOf(u, 'atk');
    if (stOf(u, 'burn') > 0) m *= 0.9;
    return m;
  }
  function defMul(u) {
    let m = 1 + buffOf(u, 'def');
    return m;
  }
  function spdOf(u) {
    const s = statsOfUnit(u).spd;
    return s * (stOf(u, 'shock') > 0 ? 0.8 : 1);
  }
  function accOf(u) {
    let a = 1;
    if (stOf(u, 'blind') > 0) a *= 0.65;
    if (stOf(u, 'curse') > 0) a *= 0.75;
    return a;
  }
  function canAct(u) {
    if (stOf(u, 'freeze') > 0) return { ok: false, why: '얼어붙어 움직이지 못한다' };
    if (stOf(u, 'bind') > 0) return { ok: false, why: '묶여서 움직이지 못한다' };
    if (stOf(u, 'shock') > 0 && Math.random() < 0.55) return { ok: false, why: '감전되어 몸이 굳었다' };
    return { ok: true };
  }

  // ── 전투 시작 ─────────────────────────────────────────────
  function open(opts) {
    B.active = true; B.over = false; B.busy = false; B.turn = 1;
    B.wild = !!opts.wild; B.boss = !!opts.boss;
    B.party = opts.party; B.activeIdx = opts.activeIdx || 0;
    B.dex = opts.dex; B.bag = opts.bag;
    B.druid = opts.druid;
    B.mode = opts.mode || 'bad';
    B.heart = 0; B.warmed = false;
    B.log = [];
    FX.reset();
    B.hurtP = 0; B.hurtE = 0; B.kbP = 0; B.kbE = 0;
    B.dashP = null; B.dashE = null; B._last = 0;
    B.enemyActed = false;
    const e = opts.enemy;
    const sp = DATA.species(e.line, e.stage);
    const st = statsOf({ line: e.line, stage: e.stage, lv: e.lv });
    // 야생 소환수는 겁이 많아 힘을 덜 쓴다 (수호 정령·보스는 그대로)
    const wildMul = (opts.wild && !opts.boss) ? 0.7 : 1;
    B.enemy = {
      isEnemy: true,
      line: e.line, stage: e.stage, lv: e.lv, name: sp.name, type: sp.type,
      maxhp: Math.round(st.maxhp * (opts.boss ? 1.35 : (opts.wild ? 0.9 : 1))),
      hp: Math.round(st.maxhp * (opts.boss ? 1.35 : (opts.wild ? 0.9 : 1))),
      atk: st.atk * (opts.boss ? 1.15 : 1) * wildMul,
      def: st.def, mag: st.mag * wildMul, spd: st.spd,
      status: {}, buffs: {}, sp
    };
    for (const c of B.party) { recalc(c); ensure(c); }
    B.onEnd = opts.onEnd || null;
    B.onCapture = opts.onCapture || null;
    B.onEvolve = opts.onEvolve || null;
    B.scene = $('#battleScene');
    showBattleUi();
    $('#heartWrap').style.display = B.wild ? 'flex' : 'none';
    $('#enemyName').textContent = (B.boss ? '수호 정령 ' : '야생 ') + B.enemy.name;
    $('#enemyLv').textContent = 'Lv.' + B.enemy.lv;
    const badge = Art.badge(B.enemy.type, 16);
    const et = $('#enemyType'); et.width = 16; et.height = 16;
    et.getContext('2d').drawImage(badge, 0, 0);
    setLog([`${B.boss ? '폭주한 ' : '야생 '}${B.enemy.name}${jI(B.enemy.name)} 나타났다!`, B.boss ? '검은 씨앗이 숨을 쉬고 있다…' : '교감으로 마음을 열어 보자.']);
    refreshHud();
    buildCommands();
    hudLoop();
  }

  function showBattleUi() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
    $('#battle').classList.add('on');
  }

  // ── UI ───────────────────────────────────────────────────
  function setLog(lines) {
    B.log = lines;
    const el = $('#battleLog');
    el.innerHTML = `<div class="l1">${lines[0] || ''}</div><div class="l2">${lines[1] || ''}</div>`;
  }
  function pushLog(line) {
    setLog([line, B.log[0] || '']);
  }
  function refreshHud() {
    const a = activeCreature();
    const es = $('#enemyHpFill'), ps = $('#hpFill');
    if (es) es.style.width = Math.max(0, B.enemy.hp / B.enemy.maxhp * 100) + '%';
    const en = document.querySelector('#enemyHpText'); if (en) en.textContent = Math.max(0, Math.ceil(B.enemy.hp)) + '/' + B.enemy.maxhp;
    const sp = DATA.species(a.line, a.stage);
    $('#playerName').textContent = sp.name;
    $('#playerLv').textContent = 'Lv.' + a.lv;
    $('#pHpFill').style.width = Math.max(0, a.hp / a.maxhp * 100) + '%';
    $('#pHpText').textContent = Math.max(0, Math.ceil(a.hp)) + '/' + a.maxhp;
    $('#hpFill').style.width = Math.max(0, a.hp / a.maxhp * 100) + '%';
    $('#hpText').textContent = Math.max(0, Math.ceil(a.hp)) + '/' + a.maxhp;
    $('#mpFill').style.width = Math.max(0, B.druid.mp / B.druid.maxmp * 100) + '%';
    $('#mpText').textContent = Math.ceil(B.druid.mp) + '/' + B.druid.maxmp;
    if (B.wild) {
      $('#heartFill').style.width = B.heart + '%';
      $('#heartVal').textContent = B.heart;
    }
    if (global.UI && UI.syncHud) UI.syncHud();
  }

  function buildCommands() {
    $('#cmdGrid').style.display = 'grid';
    $('#subPanel').classList.remove('on');
    B.submenu = null;
  }

  // 기술 한 줄 — 이름 + 속성 + 위력/기력 + 개성 태그
  function skillRow(sk) {
    const row = document.createElement('button');
    row.className = 'subrow';
    const tags = (DATA.tagsOf(sk) || []).slice(0, 3);
    const t = DATA.TYPES[sk.type];
    row.innerHTML =
      `<span class="skl"><b>${sk.name}</b><i class="tp" style="color:${t.color}">${t.short}</i></span>` +
      `<span class="pw">${sk.pow ? '위력 ' + sk.pow : '보조'} · 기력 ${sk.cost}</span>` +
      (tags.length ? `<span class="tg">${tags.map(x => `<em>${x}</em>`).join('')}</span>` : '');
    return row;
  }

  function openSubmenu(kind) {
    if (B.busy || B.over) return;
    const a = activeCreature();
    const sp = DATA.species(a.line, a.stage);
    const panel = $('#subPanel');
    panel.innerHTML = '';
    B.submenu = kind;
    $('#cmdGrid').style.display = 'none';
    panel.classList.add('on');
    if (kind === 'attack') {
      sp.skills.forEach((sk) => {
        const row = skillRow(sk);
        row.onclick = () => { hideSub(); doSkill(sk); };
        panel.appendChild(row);
      });
    } else if (kind === 'magic') {
      DATA.SPELLS.forEach(sp2 => {
        const row = document.createElement('button');
        row.className = 'subrow';
        const lack = B.druid.mp < sp2.cost;
        row.innerHTML = `<span class="skl"><b>${sp2.name}</b><i class="tp">자연</i></span><span class="pw">${sp2.desc} · 마나 ${sp2.cost}</span>`;
        if (lack) row.classList.add('dim');
        row.onclick = () => {
          if (B.druid.mp < sp2.cost) { pushLog('마나가 모자란다…'); return; }
          hideSub(); doSpell(sp2);
        };
        panel.appendChild(row);
      });
    } else if (kind === 'bond') {
      if (B.boss) { hideSub(); pushLog('수호 정령의 폭주는 싸워서 진정시켜야 한다!'); return; }
      if (!B.wild) { hideSub(); pushLog('이미 내 소환수다.'); return; }
      const fruit = DATA.LINES[a.line].fruit;
      const items = [
        { id: 'fruit', name: '열매 주기', desc: '하트 +' + (B.enemy.sp.fruit === fruit ? 20 : 12), ok: (B.bag.fruit || 0) > 0 },
        { id: 'pipe', name: '달빛 피리', desc: '하트 +15', ok: true },
        { id: 'pet', name: '쓰다듬기', desc: '하트 +5', ok: true },
        { id: 'seed', name: '영혼 씨앗', desc: '하트 60부터 계약 시도', ok: (B.bag.seed || 0) > 0 }
      ];
      items.forEach(it => {
        const row = document.createElement('button');
        row.className = 'subrow';
        if (!it.ok) row.classList.add('dim');
        row.innerHTML = `<span class="skl"><b>${it.name}</b></span><span class="pw">${it.desc}</span>`;
        row.onclick = () => { hideSub(); doBond(it.id); };
        panel.appendChild(row);
      });
    } else if (kind === 'swap') {
      B.party.forEach((c, i) => {
        const row = document.createElement('button');
        row.className = 'subrow';
        const spx = DATA.species(c.line, c.stage);
        row.innerHTML = `<span class="skl"><b>${spx.name} Lv.${c.lv}</b></span><span class="pw">${Math.max(0, Math.ceil(c.hp))}/${c.maxhp}${i === B.activeIdx ? ' · 출전 중' : ''}</span>`;
        if (i === B.activeIdx || c.hp <= 0) row.classList.add('dim');
        row.onclick = () => { if (i === B.activeIdx || c.hp <= 0) return; hideSub(); doSwap(i); };
        panel.appendChild(row);
      });
    }
    const back = document.createElement('div');
    back.id = 'subBack'; back.textContent = '← 돌아가기';
    back.onclick = () => { buildCommands(); };
    panel.appendChild(back);
  }
  function hideSub() { $('#subPanel').classList.remove('on'); $('#cmdGrid').style.display = 'grid'; }

  // ── 피해 계산 ─────────────────────────────────────────────
  function computeHit(att, def, sk) {
    if (Math.random() > accOf(att)) return { miss: true, dmg: 0, mult: 1 };
    const A = statsOfUnit(att), D = statsOfUnit(def);
    const base = (sk.kind === 'mag' ? A.mag : A.atk) * atkMul(att);
    const mult = DATA.typeMult(sk.type, def.type);
    let dmg = base * (sk.pow / 50) * mult * rnd(0.9, 1.05);
    const critChance = 0.06 + (sk.crit || 0);
    const crit = Math.random() < critChance;
    if (crit) dmg *= 1.6;
    if (sk.desperation && att.hp / att.maxhp < 0.35) dmg *= sk.desperation;
    if (sk.execute && def.hp / def.maxhp < 0.3) dmg *= sk.execute;
    const d = D.def * defMul(def) * (sk.pierce ? 0.3 : 1);
    const red = Math.max(0.4, 1 - d / 260);
    dmg *= red;
    if (stOf(def, 'curse') > 0) dmg *= 1.15;
    const exec = !!(sk.execute && def.hp / def.maxhp < 0.3);
    const desp = !!(sk.desperation && att.hp / att.maxhp < 0.35);
    return { miss: false, dmg: Math.max(1, Math.round(dmg)), crit, mult, exec, desp };
  }

  function absorb(u, dmg) {
    u.shield = u.shield || null;
    if (u.shield && u.shield.amt > 0) {
      const took = Math.min(u.shield.amt, dmg);
      u.shield.amt -= took;
      if (u.shield.amt <= 0) u.shield = null;
      return took;
    }
    return 0;
  }

  function applyStatus(u, status, turns, chance) {
    if (!status || !DATA.STATUS[status]) return false;
    if (chance !== undefined && Math.random() * 100 >= chance) return false;
    u.status = u.status || {};
    u.status[status] = Math.max(stOf(u, status), turns || 3);
    return true;
  }

  function healUnit(u, frac) {
    if (u.hp > u.maxhp) u.hp = u.maxhp;
    const heal = Math.max(1, Math.round(u.maxhp * frac));
    let amt = heal;
    if (stOf(u, 'poison') > 0) amt = Math.max(1, Math.round(heal * 0.5)); // 중독: 회복 -50%
    const before = u.hp;
    u.hp = Math.min(u.maxhp, u.hp + amt);
    return Math.round(u.hp - before);
  }

  function addShield(u, pct) {
    const amt = Math.round(u.maxhp * pct / 100);
    u.shield = { amt: (u.shield ? u.shield.amt : 0) + amt, turns: 3, max: amt };
    return amt;
  }
  function addReflect(u, pct) {
    u.reflect = { ratio: pct, turns: 3 };
    return pct;
  }
  function addBuff(u, stat, amt) {
    u.buffs = u.buffs || {};
    u.buffs[stat] = { amt, turns: 3 };
    return amt;
  }
  function cleanseUnit(u) {
    const had = Object.keys(u.status || {}).filter(k => u.status[k] > 0);
    u.status = {};
    return had.length;
  }

  // 한 기술을 양쪽 어느 쪽이든 처리 — 반환: 로그 한 줄
  async function resolveSkill(side, sk) {
    const att = unitOf(side), def = otherOf(side);
    ensure(att); ensure(def);
    const aName = nameOf(att), dName = nameOf(def);
    const bits = [];
    const selfPos = side === 'p' ? playerPos() : enemyPos();
    const foePos = side === 'p' ? enemyPos() : playerPos();
    const selfPt = bodyPt(selfPos), foePt = bodyPt(foePos);
    const fxName = sk.fx || FX.forType(sk.type);
    const pal = FX.PAL[fxName] || FX.PAL.multi;
    const defSide = side === 'p' ? 'e' : 'p';
    const dirSign = foePt.x >= selfPt.x ? 1 : -1;

    // ── 자기 대상: 회복 · 보호막 · 반사 · 강화 · 정화 ──
    let auraed = false;
    if (sk.heal) {
      const h = healUnit(att, sk.heal);
      if (h > 0) {
        FX.skill('heal', selfPt.x, selfPt.y, { ground: selfPt.ground, from: selfPt });
        FX.text(selfPt.x + selfPt.h * 0.38, selfPt.y - selfPt.h * 0.04, '+' + h, 'heal');
        sfx('heal');
        bits.push('HP ' + h + ' 회복');
        auraed = true;
      }
    }
    if (sk.shield) {
      const s = addShield(att, sk.shield.amt);
      if (!auraed) { FX.skill('shield', selfPt.x, selfPt.y, { ground: selfPt.ground, from: selfPt, spikes: !!sk.reflect }); auraed = true; sfx('shield'); }
      FX.text(selfPt.x, selfPt.y - selfPt.h * 0.78, '보호막 ' + s, 'block', { delay: 0.05 });
      bits.push('보호막 ' + s);
    }
    if (sk.reflect) {
      addReflect(att, sk.reflect.ratio);
      if (!auraed) { FX.skill('shield', selfPt.x, selfPt.y, { ground: selfPt.ground, spikes: true }); auraed = true; sfx('shield'); }
      FX.text(selfPt.x, selfPt.y - selfPt.h * 0.6, '가시 ' + sk.reflect.ratio + '%', 'counter', { delay: 0.12 });
      bits.push('반사 ' + sk.reflect.ratio + '%');
    }
    if (sk.buff) {
      addBuff(att, sk.buff.stat, sk.buff.amt);
      if (!auraed) { FX.skill('shield', selfPt.x, selfPt.y, { ground: selfPt.ground, from: selfPt }); auraed = true; sfx('shield'); }
      FX.text(selfPt.x, selfPt.y - selfPt.h * 0.6, (sk.buff.stat === 'def' ? '방어' : '공격') + ' UP', 'buff', { delay: 0.1 });
      bits.push((sk.buff.stat === 'def' ? '방어' : '공격') + ' +' + sk.buff.amt + '%');
    }
    if (sk.cleanse) {
      const n = cleanseUnit(att);
      FX.ring(selfPt.x, selfPt.ground, { rx0: 10, rx1: 48, ys: 0.3, col: '#d8ffc8', w: 2, max: 0.5, layer: 0 });
      FX.text(selfPt.x, selfPt.y - selfPt.h * 0.44, '정화!', 'info', { delay: 0.04 });
      bits.push(n ? '상태이상 ' + n + '개 정화' : '정화!');
    }

    // ── 피해 ──
    if ((sk.pow || 0) > 0 || sk.magdmg) {
      const dmgSkill = sk.magdmg ? Object.assign({}, sk, { pow: sk.magdmg, kind: 'mag', crit: 0 }) : sk;
      const hits = sk.hits || 1;
      const each = [], crits = [];
      let total = 0, missed = 0, blocked = 0;
      const mult = DATA.typeMult(sk.type, def.type);
      for (let i = 0; i < hits; i++) {
        const h = computeHit(att, def, dmgSkill);
        if (h.miss) {
          missed++; each.push('빗나감');
          FX.text(foePt.x + rnd(-14, 14), foePt.y - foePt.h * 0.42, '빗나감', 'miss');
          sfx('miss');
          refreshHud();
          await wait(170);
          continue;
        }
        const absorbed = absorb(def, h.dmg);
        blocked += absorbed;
        def.hp -= Math.max(0, h.dmg - absorbed);
        total += h.dmg;
        each.push(h.dmg);
        if (h.crit) crits.push(i + 1);

        // 1) 속성 이펙트 + 명중 스파크 + 개성 연출
        const heavy = (dmgSkill.pow >= 60) || h.crit || !!h.exec;
        // 연타는 타격 지점을 옮겨가며 때린다
        const hox = hits > 1 ? (i % 2 ? 1 : -1) * 16 : 0;
        const hoy = hits > 1 ? (i - (hits - 1) / 2) * 11 : 0;
        FX.skill(fxName, foePt.x + hox + rnd(-4, 4), foePt.y + hoy, {
          from: selfPt, ground: foePt.ground, big: heavy, crit: h.crit,
          color: pal.b, angle: (i / hits) * Math.PI + rnd(-0.4, 0.4)
        });
        FX.spark(foePt.x + hox + rnd(-10, 10), foePt.y + hoy + rnd(-8, 8),
          { crit: h.crit || blocked > 0 && false, color: h.crit ? '#ffe066' : '#ffffff', big: heavy });
        if (h.crit) { FX.flash('#ffffff', 0.12, 13); FX.hitstop(0.05); }
        if (h.exec) { FX.execute(foePt.x, foePt.y); FX.hitstop(0.07); }
        if (sk.pierce) FX.lance(foePt.x, foePt.y, selfPt);
        if (absorbed > 0) FX.shieldBreak(foePt.x, foePt.y);

        // 2) 피격 반응 — 흰 깜빡임 + 넉백 + 화면 흔들림
        hurtUnit(defSide, dirSign, heavy ? 1.15 : 0.9);
        let sh = 3.2;
        if (dmgSkill.pow >= 60) sh = 6.5;
        if (mult > 1) sh += 2.6;
        if (h.crit) sh += 4.5;
        if (h.exec) sh += 5;
        if (absorbed > 0) sh = Math.min(sh, 2.6);
        FX.shake(sh);

        // 3) 플로팅 데미지 · 막음
        FX.num(foePt.x + rnd(-14, 14), foePt.y - foePt.h * 0.36 - 4 - i * 12, h.dmg, { crit: h.crit, mult, dx: rnd(-6, 6) });
        if (absorbed > 0) FX.text(foePt.x + 26, foePt.y - foePt.h * 0.34, '막음 ' + absorbed, 'block', { delay: 0.05 });
        sfx(fxName);
        sfx(h.crit ? 'crit' : mult > 1 ? 'weak' : 'hit');
        refreshHud();
        await wait(hits > 1 ? 250 : 300);
      }

      // 반사 — 맞은 쪽이 가시를 세워 두었으면 때린 쪽이 되돌려 받는다
      if (def.reflect && def.reflect.turns > 0 && total > 0) {
        const back = Math.max(1, Math.round(total * def.reflect.ratio / 100));
        att.hp -= back;
        FX.reflectStrike(selfPt.x, selfPt.y);
        FX.text(selfPt.x, selfPt.y - 8, '-' + back + ' 반사', 'counter', { delay: 0.08 });
        hurtUnit(side === 'p' ? 'p' : 'e', -dirSign, 0.7);
        FX.shake(3.4);
        sfx('reflect');
        bits.push('가시 반사 ' + back);
      }
      // 흡혈
      if (sk.drain && total > 0) {
        const gain = Math.max(1, Math.round(total * sk.drain));
        const before = att.hp;
        att.hp = Math.min(att.maxhp, att.hp + gain);
        const real = Math.round(att.hp - before);
        if (real > 0) {
          FX.drain(foePt, selfPt);
          FX.text(selfPt.x + selfPt.h * 0.38, selfPt.y + selfPt.h * 0.12, '+' + real, 'heal', { delay: 0.18 });
          bits.push('흡혈 ' + real);
        } else bits.push('흡혈(가득)');
      }
      // 반동
      if (sk.recoil && total > 0) {
        const rc = Math.max(1, Math.round(total * sk.recoil));
        att.hp -= rc;
        FX.text(selfPt.x, selfPt.y - selfPt.h * 0.1, '-' + rc + ' 반동', 'counter', { delay: 0.1 });
        FX.shake(2.6);
        bits.push('반동 ' + rc);
      }

      if (total === 0) bits.unshift(`${dName}${jEul(dName)} 맞히지 못했다…`);
      else if (hits > 1) bits.unshift(`${hits}연타! ${each.join('+')} = ${total} 피해`);
      else bits.unshift(`${dName}에게 ${total}의 피해` + (crits.length ? ' (급소!)' : ''));
      if (blocked > 0) bits.push('보호막이 ' + blocked + ' 막음');
      if (mult > 1) bits.push('상성 ×2');
      else if (mult < 1) bits.push('상성 ×½');
    }

    // ── 상태이상 부여 ──
    const stList = [];
    if (sk.status && applyStatus(def, sk.status, sk.statusTurns || 3, sk.chance === undefined ? 100 : sk.chance)) {
      const st = DATA.STATUS[sk.status];
      stList.push(st.name);
      FX.text(foePt.x, foePt.y - foePt.h * 0.3, st.name + '!', 'status', { delay: 0.16, max: 0.95 });
      statusPuff(foePt, sk.status);
    }
    if (sk.status2 && applyStatus(def, sk.status2, sk.statusTurns2 || 2, sk.chance2 === undefined ? 100 : sk.chance2)) {
      const st = DATA.STATUS[sk.status2];
      stList.push(st.name);
      FX.text(foePt.x, foePt.y - foePt.h * 0.3 + 18, st.name + '!', 'status', { delay: 0.24, max: 0.95 });
    }
    if (stList.length) bits.push(stList.join('·') + '!');
    if (!bits.length) bits.push('…');

    return bits.join(' · ');
  }

  // ── 액션 ─────────────────────────────────────────────────
  async function doSkill(sk) {
    if (B.busy || B.over) return;
    B.busy = true;
    const a = activeCreature();
    ensure(a);
    const act = canAct(a);
    if (!act.ok) {
      pushLog(`${nameOf(a)}${jEun(nameOf(a))} ${act.why}!`);
      await wait(520);
      if (!B.enemyActed) await enemyTurn();
      endTurn();
      return;
    }
    // 속도가 느린데 선제 기술이 아니면 적이 먼저 움직인다
    if (!sk.priority && !B.enemyActed && spdOf(B.enemy) > spdOf(a)) {
      pushLog(`${B.enemy.name}${jI(B.enemy.name)} 먼저 움직였다!`);
      await enemyTurn();
      if (B.over) return;
      const cur = activeCreature();
      if (cur !== a || a.hp <= 0) { endTurn(); return; }
    }
    pushLog(`${nameOf(a)}의 ${sk.name}!`);
    startDash('p', (sk.hits || 1) > 1 ? 0.42 : 0.4);
    sfx(sk.heal || sk.shield || sk.buff ? 'cast' : 'cast');
    await wait(sk.priority ? 120 : 150);
    const line = await resolveSkill('p', sk);
    pushLog(line);
    refreshHud();
    await wait(200);
    if (B.enemy.hp <= 0) { await winBattle(); return; }
    if (a.hp <= 0) { await faintActive(); if (B.over) return; }
    if (!B.enemyActed) await enemyTurn();
    if (B.over) return;
    endTurn();
  }

  async function doSpell(spell) {
    if (B.busy || B.over) return;
    B.busy = true;
    B.druid.mp -= spell.cost;
    const a = activeCreature();
    ensure(a);
    pushLog(`드루이드의 ${spell.name}!`);
    sfx('cast');
    const pp = bodyPt(playerPos()), ep = bodyPt(enemyPos());
    await wait(200);
    if (spell.kind === 'heal') {
      const heal = healUnit(a, spell.heal);
      FX.skill('water', pp.x, pp.y, { ground: pp.ground, from: { x: pp.x, y: pp.y - 90 }, big: true });
      FX.text(pp.x + pp.h * 0.38, pp.y - pp.h * 0.04, '+' + heal, 'heal', { delay: 0.1 });
      sfx('heal');
      pushLog(`따뜻한 비가 내려 HP ${heal} 회복.`);
    } else if (spell.kind === 'bind') {
      if (Math.random() < spell.chance) {
        applyStatus(B.enemy, 'bind', 2);
        FX.skill('leaf', ep.x, ep.y, { ground: ep.ground, from: { x: ep.x - 50, y: ep.y + 20 }, big: true });
        FX.text(ep.x, ep.y - ep.h * 0.25, '속박!', 'status', { delay: 0.08 });
        sfx('leaf');
        pushLog('덩굴이 적을 휘감았다!');
      } else { FX.text(ep.x, ep.y, '벗어남', 'miss'); pushLog('덩굴이 미끄러졌다…'); }
    } else if (spell.kind === 'buff') {
      addBuff(a, 'def', 30);
      FX.skill('shield', pp.x, pp.y, { ground: pp.ground, from: pp });
      FX.text(pp.x, pp.y - pp.h * 0.6, '방어 UP', 'buff', { delay: 0.06 });
      sfx('shield');
      pushLog('잎사귀가 몸을 감쌌다. (방어 +30%)');
    }
    refreshHud();
    await wait(280);
    if (!B.enemyActed) await enemyTurn();
    if (B.over) return;
    endTurn();
  }

  async function doBond(kind) {
    if (B.busy || B.over) return;
    B.busy = true;
    const a = activeCreature();
    if (!B.wild && !B.boss) { B.busy = false; return; }
    if (kind === 'seed') {
      if ((B.bag.seed || 0) <= 0) { pushLog('영혼 씨앗이 없다.'); B.busy = false; return; }
      if (B.heart < 60) { pushLog('아직 마음이 열리지 않았다. (하트 60 이상)'); B.busy = false; endTurn(); return; }
      B.bag.seed--;
      pushLog('영혼 씨앗을 내밀었다…');
      const ep = bodyPt(enemyPos());
      FX.charm(ep.x, ep.y - 10, 'seed');
      FX.flash('#fff4c0', 0.18, 5);
      sfx('seed');
      await wait(620);
      const rates = B.heart >= 100 ? 1 : B.heart >= 80 ? 0.9 : 0.7;
      if (Math.random() < rates) {
        await captureSuccess();
        return;
      } else {
        B.heart = Math.max(0, B.heart - 30);
        pushLog('계약에 실패했다… 하트가 식었다. (-30)');
        refreshHud();
        await wait(400);
        if (!B.enemyActed) await enemyTurn();
        if (B.over) return;
        endTurn();
        return;
      }
    }
    let gain = 0, line = '';
    if (kind === 'fruit') {
      if ((B.bag.fruit || 0) <= 0) { pushLog('열매가 없다.'); B.busy = false; return; }
      B.bag.fruit--;
      const loved = B.enemy.sp.fruit === DATA.LINES[a.line].fruit;
      gain = loved ? 20 : 12;
      line = loved ? '좋아하는 열매다! 하트가 크게 올랐다.' : '열매를 맛있게 먹었다.';
    } else if (kind === 'pipe') { gain = 15; line = '달빛 피리 소리에 귀가 쫑긋했다.'; }
    else if (kind === 'pet') { gain = 5; line = '조심조심 쓰다듬었다.'; }
    const lowMul = B.enemy.hp / B.enemy.maxhp <= 0.3 ? 2 : 1;
    gain = Math.round(gain * lowMul);
    B.heart = Math.min(100, B.heart + gain);
    pushLog(`${line} (하트 +${gain})`);
    const ep = bodyPt(enemyPos());
    FX.charm(ep.x, ep.y - 6, kind === 'pipe' ? 'note' : kind === 'fruit' ? 'sprout' : 'heart');
    FX.text(ep.x, ep.y - ep.h * 0.26, '+' + gain, 'heart', { delay: 0.08 });
    sfx('bond');
    refreshHud();
    await wait(360);
    if (!B.enemyActed) await enemyTurn();
    if (B.over) return;
    endTurn();
  }

  async function doSwap(idx) {
    if (B.busy || B.over) return;
    B.busy = true;
    const prev = activeCreature();
    B.activeIdx = idx;
    const c = activeCreature();
    ensure(c);
    pushLog(`${DATA.species(prev.line, prev.stage).name}아, 돌아와! ${DATA.species(c.line, c.stage).name}, 나가!`);
    const pp = bodyPt(playerPos());
    FX.skill('leaf', pp.x, pp.y, { ground: pp.ground, big: false, from: { x: pp.x - 40, y: pp.y } });
    sfx('swap');
    refreshHud();
    await wait(340);
    if (!B.enemyActed) await enemyTurn();
    if (B.over) return;
    endTurn();
  }

  function chooseEnemySkill() {
    const e = B.enemy;
    const skills = e.sp.skills.filter(s => s && s.name);
    const heals = skills.filter(s => s.kind === 'heal');
    if (heals.length && e.hp / e.maxhp < 0.4 && Math.random() < 0.6) return heals[0];
    const atk = skills.filter(s => (s.pow || 0) > 0);
    if (!atk.length) return skills[0];
    // 큰 기술은 아껴 쓴다 (cost 10 이상은 35% 확률)
    const big = atk.filter(s => s.cost >= 10);
    const small = atk.filter(s => s.cost < 10);
    if (big.length && Math.random() < 0.35) return big[(Math.random() * big.length) | 0];
    return (small.length ? small : atk)[(Math.random() * (small.length ? small.length : atk.length)) | 0];
  }

  async function enemyTurn() {
    if (B.over) return;
    B.enemyActed = true;
    const e = B.enemy;
    ensure(e);
    const act = canAct(e);
    if (!act.ok) {
      pushLog(`${e.name}${jEun(e.name)} ${act.why}!`);
      refreshHud();
      await wait(480);
      return;
    }
    const sk = chooseEnemySkill();
    const a = activeCreature();
    pushLog(`${e.name}의 ${sk.name}!`);
    startDash('e', 0.38);
    sfx('cast');
    await wait(160);
    // 가끔 드루이드를 노린다
    if (sk.kind !== 'heal' && Math.random() < 0.1) {
      const dmg = Math.max(2, Math.round(B.druid.maxhp * rnd(0.1, 0.18)));
      B.druid.hp -= dmg;
      const hp = heroPos();
      FX.skill(sk.fx || FX.forType(sk.type), hp.x, hp.y - hp.h * 0.52, { ground: hp.y, from: bodyPt(enemyPos()) });
      FX.text(hp.x, hp.y - hp.h * 0.72, String(dmg), 'dmg');
      FX.flash('#ff6a5a', 0.09, 10);
      FX.shake(4.4);
      sfx('hit');
      pushLog(`드루이드가 ${dmg}의 피해를 입었다!`);
      if (B.druid.hp <= 0) { await loseBattle('드루이드가 쓰러질 뻔했다…'); return; }
    } else {
      const line = await resolveSkill('e', sk);
      pushLog(line);
    }
    refreshHud();
    await wait(280);
    if (a.hp <= 0) await faintActive();
  }

  function tickStatus(u, side) {
    if (!u.status) return;
    const pt = bodyPt(side === 'p' ? playerPos() : enemyPos());
    if (stOf(u, 'burn') > 0) {
      const d = Math.max(1, Math.round(u.maxhp / 16));
      u.hp -= d;
      FX.skill('fire', pt.x, pt.y, { ground: pt.ground, from: pt, small: true });
      FX.text(pt.x, pt.y - 4, '-' + d, 'counter', { delay: 0.06 });
      sfx('fire');
    }
    if (stOf(u, 'poison') > 0) {
      const d = Math.max(1, Math.round(u.maxhp / 10));
      u.hp -= d;
      FX.skill('poison', pt.x, pt.y, { ground: pt.ground, from: pt });
      FX.text(pt.x + 18, pt.y - 22, '-' + d, 'status', { delay: 0.08, max: 0.9 });
      sfx('poison');
    }
    for (const k in u.status) if (u.status[k] > 0) u.status[k]--;
    if (u.buffs) for (const k in u.buffs) { u.buffs[k].turns--; if (u.buffs[k].turns <= 0) delete u.buffs[k]; }
    if (u.shield) { u.shield.turns--; if (u.shield.turns <= 0) u.shield = null; }
    if (u.reflect) { u.reflect.turns--; if (u.reflect.turns <= 0) u.reflect = null; }
  }

  function endTurn() {
    if (B.over) return;
    B.turn++;
    B.busy = false;
    B.enemyActed = false;
    const a = activeCreature();
    ensure(a); ensure(B.enemy);
    tickStatus(a, 'p');
    tickStatus(B.enemy, 'e');
    // 고유 특성: 고목 대왕 계열 턴 종료 회복
    if (DATA.LINES[a.line] && DATA.LINES[a.line].no === 'G-10' && a.hp > 0) {
      const h = Math.round(a.maxhp * 0.05);
      a.hp = Math.min(a.maxhp, a.hp + h);
    }
    B.druid.mp = Math.min(B.druid.maxmp, B.druid.mp + DATA.DRUID.mpRegen);
    refreshHud();
    if (B.enemy.hp <= 0) { winBattle(); return; }
    if (a.hp <= 0) faintActive();
  }

  async function faintActive() {
    const a = activeCreature();
    const others = B.party.map((c, i) => ({ c, i })).filter(x => x.i !== B.activeIdx && x.c.hp > 0);
    if (!others.length) { await loseBattle(`${DATA.species(a.line, a.stage).name}${jI(DATA.species(a.line, a.stage).name)} 쓰러졌다…`); return; }
    pushLog(`${DATA.species(a.line, a.stage).name}${jI(DATA.species(a.line, a.stage).name)} 쓰러졌다! 다른 소환수를 내보내자.`);
    B.busy = false;
    const idx = others[0].i;
    await wait(700);
    B.activeIdx = idx;
    ensure(B.party[idx]);
    refreshHud();
    pushLog(`${DATA.species(B.party[idx].line, B.party[idx].stage).name}, 부탁해!`);
    await wait(400);
    B.busy = false;
  }

  async function winBattle() {
    if (B.over) return;
    B.over = true; B.busy = true;
    const ep0 = bodyPt(enemyPos());
    FX.skill('light', ep0.x, ep0.y, { ground: ep0.ground, from: ep0, big: true });
    FX.shake(5);
    sfx('win');
    if (B.boss) {
      pushLog('고목 대왕이 힘을 잃고 무릎을 꿇었다…');
      $('#cmdGrid').style.display = 'none';
      await wait(1200);
      B.active = false;
      if (B.onEnd) B.onEnd({ result: 'purify' });
      return;
    }
    const a = activeCreature();
    const xp = 20 + B.enemy.lv * 7;
    pushLog(`승리했다! 경험치 ${xp}를 얻었다.`);
    B.bag.seed = (B.bag.seed || 0) + 1;
    B.bag.fruit = (B.bag.fruit || 0) + 1;
    FX.text(ep0.x, ep0.y - 10, '승리!', 'crit', { delay: 0.1 });
    await wait(900);
    const evo = await gainXp(a, xp);
    await wait(300);
    B.active = false;
    if (B.onEnd) B.onEnd({ result: 'win', evolved: evo });
  }

  async function captureSuccess() {
    B.over = true; B.busy = true;
    pushLog(`계약 성공! ${B.enemy.name}${jI(B.enemy.name)} 마음을 열었다!`);
    const ep = bodyPt(enemyPos());
    FX.flash('#ffe8b0', 0.3, 4);
    FX.skill('heal', ep.x, ep.y, { ground: ep.ground, from: ep, big: true });
    for (let i = 0; i < 4; i++) { FX.charm(ep.x, ep.y - 6, 'heart'); await wait(110); }
    sfx('bondOk');
    await wait(520);
    const e = B.enemy;
    const c = { line: e.line, stage: e.stage, lv: e.lv, xp: 0, hp: e.hp, status: {}, maxhp: 0 };
    recalc(c);
    c.hp = Math.max(1, Math.round(c.maxhp * 0.6));
    B.bag.fruit = (B.bag.fruit || 0) + 2;
    B.active = false;
    if (B.onCapture) B.onCapture({ creature: c });
    if (B.onEnd) B.onEnd({ result: 'capture' });
  }

  async function loseBattle(msg) {
    B.over = true; B.busy = true;
    pushLog(msg || '눈앞이 흐려졌다…');
    $('#cmdGrid').style.display = 'none';
    FX.flash('#200018', 0.35, 3);
    sfx('fail');
    await wait(1100);
    B.active = false;
    if (B.onEnd) B.onEnd({ result: 'lose' });
  }

  // ── 경험치·진화 ───────────────────────────────────────────
  async function gainXp(c, amount) {
    c.xp = (c.xp || 0) + amount;
    let evolved = false;
    let guard = 0;
    while (c.lv < 12 && guard++ < 20) {
      const need = DATA.XP_TABLE[Math.min(DATA.XP_TABLE.length - 1, c.lv + 1)];
      if (c.xp < need) break;
      c.lv++;
      recalc(c);
      pushLog(`${DATA.species(c.line, c.stage).name}${jI(DATA.species(c.line, c.stage).name)} Lv.${c.lv}이 되었다!`);
      await wait(600);
      const want = DATA.EVOLVE_LV[c.stage];
      if (c.stage < DATA.stagesOf(c.line) && c.lv >= want) {
        const from = DATA.species(c.line, c.stage);
        c.stage++;
        recalc(c);
        c.hp = c.maxhp;
        const to = DATA.species(c.line, c.stage);
        await evolveCut(c, from, to);
        evolved = true;
      }
    }
    refreshHud();
    return evolved;
  }

  function evolveCut(c, from, to) {
    return new Promise(resolve => {
      const evo = $('#evo'), cvs = $('#evoCanvas'), g = cvs.getContext('2d');
      cvs.width = 180; cvs.height = 180;
      $('#evoText').textContent = '어? 빛이 나기 시작했다…';
      $('#evoName').textContent = '';
      $('#evoOk').style.display = 'none';
      evo.classList.add('on');
      const oldImg = spriteImage(c.line, c.stage - 1);
      const newImg = spriteImage(c.line, c.stage);
      let t0 = performance.now();
      let phase = 0;
      const draw = (now) => {
        const t = (now - t0) / 1000;
        g.clearRect(0, 0, 180, 180);
        g.imageSmoothingEnabled = false;
        if (t < 1.1) {
          const shake = Math.sin(t * 40) * 3;
          g.globalAlpha = 0.9;
          drawFit(g, oldImg, shake, 1, true);
          g.globalAlpha = 1;
          if (Math.random() < 0.5) {
            g.fillStyle = '#eaffd0';
            for (let i = 0; i < 3; i++) g.fillRect(90 + Math.random() * 80 - 40, 90 + Math.random() * 80 - 40, 2, 2);
          }
        } else {
          if (phase === 0) {
            phase = 1;
            $('#evoText').textContent = '진화했다!';
            $('#evoName').textContent = to.name;
            $('#evoOk').style.display = 'inline-block';
            if (B.onEvolve) B.onEvolve(c);
          }
          const p = Math.min(1, (t - 1.1) * 2.2);
          g.globalAlpha = 0.35 + 0.65 * p;
          drawFit(g, newImg, 0, 1 + (1 - p) * 0.08);
          g.globalAlpha = 1;
          if (p > 0.5) {
            g.fillStyle = 'rgba(220,255,200,' + (0.5 * (1 - (p - 0.5) * 2)) + ')';
            g.fillRect(0, 0, 180, 180);
          }
        }
        if (t < 2.6) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
      $('#evoOk').onclick = () => { evo.classList.remove('on'); resolve(); };
    });
  }

  function drawFit(g, img, dx, scale, dark) {
    if (!img || !img.width) return;
    const w = img.width, h = img.height;
    const s = Math.min(160 / w, 160 / h) * scale;
    const x = 90 - w * s / 2 + dx, y = 170 - h * s;
    if (dark) {
      const tmp = Art.cv(w, h), tg = tmp.getContext('2d');
      tg.drawImage(img, 0, 0);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = '#0d1a10'; tg.fillRect(0, 0, w, h);
      g.drawImage(tmp, x, y, w * s, h * s);
    } else g.drawImage(img, x, y, w * s, h * s);
  }

  function spriteImage(line, stage) {
    const L = DATA.LINES[line];
    if (L.img) return Art.img(L.img[stage - 1]);
    return Art.creature(line, stage);
  }

  // ── 이펙트 ────────────────────────────────────────────────
  function sfx(kind) { try { if (global.Game && Game.sfx) Game.sfx(kind); } catch (e) {} }
  function bodyPt(pos) { return { x: pos.x, y: pos.y - pos.h * 0.52, h: pos.h, ground: pos.y }; }
  function hurtUnit(side, dir, k) {
    k = k || 1;
    const sign = dir >= 0 ? 1 : -1;
    if (side === 'e') { B.hurtE = 1; B.kbE = 15 * k * sign; }
    else { B.hurtP = 1; B.kbP = 15 * k * sign; }
  }
  function startDash(side, dur) {
    if (side === 'p') {
      const a = playerPos(), e = enemyPos();
      B.dashP = { t: 0, dur: dur || 0.4, dist: (e.x - a.x) * 0.42, hop: 10 };
    } else {
      const a = enemyPos(), e = playerPos();
      B.dashE = { t: 0, dur: dur || 0.38, dist: (e.x - a.x) * 0.36, hop: 8 };
    }
  }
  function dashK(key) {
    const d = B[key];
    if (!d) return 0;
    const p = clamp(d.t / d.dur, 0, 1);
    return p < 0.26 ? p / 0.26 : Math.max(0, 1 - (p - 0.26) / 0.74);
  }
  function dashOff(key) { const d = B[key]; return d ? d.dist * dashK(key) : 0; }
  function dashHop(key) { const d = B[key]; return d ? Math.sin(dashK(key) * Math.PI) * d.hop : 0; }

  function statusPuff(pt, key) {
    const col = (DATA.STATUS[key] || {}).color || '#fff';
    for (let i = 0; i < 10; i++) {
      FX.part(pt.x + rnd(-22, 22), pt.y + rnd(-18, 18), {
        vx: rnd(-30, 30), vy: rnd(-90, -30), g: 60, shape: i % 3 ? 'dot' : 'bubble',
        w: rnd(3, 6), col, max: rnd(0.3, 0.5), delay: rnd(0, 0.05)
      });
    }
    FX.ring(pt.x, pt.y, { rx0: 6, rx1: 30, ys: 0.8, col, w: 2, max: 0.3, delay: 0.04 });
  }

  // ── 장면 ─────────────────────────────────────────────────
  let bgCache = {};
  function sceneSize() {
    const wrap = $('#battleSceneWrap');
    const r = wrap.getBoundingClientRect();
    return { w: Math.max(200, r.width), h: Math.max(200, r.height) };
  }
  function enemyPos() {
    const s = sceneSize();
    const h = B.enemy.stage === 3 ? Math.min(s.h * 0.52, 200) : B.enemy.stage === 2 ? Math.min(s.h * 0.44, 170) : Math.min(s.h * 0.38, 140);
    return { x: s.w * 0.68, y: s.h * 0.60, h };
  }
  function playerPos() {
    const s = sceneSize();
    const c = activeCreature();
    const h = c.stage === 3 ? Math.min(s.h * 0.46, 175) : c.stage === 2 ? Math.min(s.h * 0.40, 150) : Math.min(s.h * 0.34, 125);
    return { x: s.w * 0.31, y: s.h * 0.82, h };
  }
  // 드루이드 — 아군 진영(좌하단) 소환수 뒤에 서서 적(우상단)을 바라본다
  function heroPos() {
    const s = sceneSize();
    const pp = playerPos();
    const hero = Art.battleHero();
    const h = Math.min(94, s.h * 0.145);
    const hw = hero && hero.height ? hero.width / hero.height * h : h * 0.9;
    return { x: Math.max(hw * 0.5 + 5, s.w * 0.105), y: pp.y - 34, h, w: hw };
  }

  // 스프라이트 기본 방향 → 전투 대치용 변환값
  //  want: +1 = 오른쪽(적)을 바라봄, -1 = 왼쪽(아군)을 바라봄
  //  정면(C) 스프라이트는 상대 쪽으로 기울이고(lean) 가로로 눌러(turn) 3/4처럼 보이게 한다
  const LOOK = { leanC: 0.095, leanP: 0.03, squashC: 0.85, dash: 0.09 };
  function faceOpts(base, want, dashK) {
    const profile = base === 'L' || base === 'R';
    const flip = want > 0 ? base === 'L' : base === 'R';
    const lean = (profile ? LOOK.leanP : LOOK.leanC) + (dashK || 0) * LOOK.dash;
    return { flip, tilt: lean * want, squash: profile ? 1 : LOOK.squashC };
  }

  function drawBattler(g, img, pos, opts) {
    opts = opts || {};
    if (!img || !img.width || !img.height) return;
    const maxH = pos.h;
    const s = Math.min(maxH / img.height, (maxH * 1.1) / img.width);
    const w = img.width * s, h = img.height * s;
    const flip = opts.flip ? -1 : 1;
    const sq = opts.squash || 1;
    g.fillStyle = 'rgba(10,20,10,.32)';
    g.beginPath(); g.ellipse(pos.x, pos.y + 2, Math.min(60, w * 0.55), 8, 0, 0, Math.PI * 2); g.fill();
    g.save();
    g.translate(pos.x + (opts.dx || 0), pos.y + (opts.dy || 0));
    if (opts.tilt) g.rotate(opts.tilt);
    if (flip < 0) g.scale(-1, 1);
    // 가로 눌림은 상대 쪽(보는 쪽) 가장자리를 고정한다 — 실루엣은 줄고 얼굴은 그 쪽으로 붙어 3/4처럼 보인다
    const ww = w * sq;
    const x = flip > 0 ? (w / 2 - ww) : (-w / 2);
    const y = -h;
    if (opts.dark) {
      const tmp = Art.cv(img.width, img.height), tg = tmp.getContext('2d');
      tg.drawImage(img, 0, 0);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = '#12060a'; tg.fillRect(0, 0, img.width, img.height);
      g.drawImage(tmp, x, y, ww, h);
    } else g.drawImage(img, x, y, ww, h);
    // 피격 흰 깜발임 — 스프라이트 실루엣만 반짝인다
    if (opts.flash > 0) {
      const tmp = Art.cv(img.width, img.height), tg = tmp.getContext('2d');
      tg.drawImage(img, 0, 0);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = '#ffffff'; tg.fillRect(0, 0, img.width, img.height);
      g.globalAlpha = Math.min(0.38, opts.flash * 0.7);
      g.drawImage(tmp, x, y, ww, h);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  // 상태이상 칩 — 이름과 색으로 표시
  function drawChips(g, u, x, y) {
    if (!u.status) return;
    let ix = x;
    g.font = 'bold 10px "Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    g.textAlign = 'left';
    for (const k in u.status) {
      if (u.status[k] <= 0) continue;
      const meta = DATA.STATUS[k];
      if (!meta) continue;
      const label = meta.name;
      const w = 10 + label.length * 9;
      g.fillStyle = 'rgba(14,10,8,.75)';
      g.fillRect(ix, y, w, 14);
      g.fillStyle = meta.color;
      g.fillRect(ix, y, 3, 14);
      g.fillStyle = '#f0e8d0';
      g.fillText(label, ix + 6, y + 10.5);
      ix += w + 3;
      if (ix > sceneSize().w - 50) break;
    }
  }

  function renderScene() {
    const cvs = B.scene || $('#battleScene');
    if (!cvs) return;
    const r = cvs.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (cvs.width !== Math.round(r.width * dpr) || cvs.height !== Math.round(r.height * dpr)) {
      cvs.width = Math.round(r.width * dpr); cvs.height = Math.round(r.height * dpr);
    }
    const g = cvs.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    const s = { w: r.width, h: r.height };
    const key = B.mode + ':' + Math.round(s.w) + 'x' + Math.round(s.h);
    if (!bgCache[key] || (!bgCache[key + '_r'] && Art.ready(['tree_pine', 'tree_oak', 'tree_broad', 'tree_dead']))) {
      bgCache[key] = Art.battleBg(B.mode);
      bgCache[key + '_r'] = Art.ready(['tree_pine', 'tree_oak', 'tree_broad', 'tree_dead']);
    }
    if (bgCache[key] && bgCache[key].width) g.drawImage(bgCache[key], 0, 0, s.w, s.h);

    // 카메라 셰이크 — 스프라이트·이펙트만 흘들고 UI는 고정
    const so = FX.shakeOffset();
    g.save();
    if (so.x || so.y) g.translate(so.x, so.y);

    FX.drawLayer(g, 0);

    const ep = enemyPos();
    const pp = playerPos();
    const a = activeCreature();
    const eimg = spriteImage(B.enemy.line, B.enemy.stage);
    const pimg = spriteImage(a.line, a.stage);
    // 대치 구도 — 아군은 오른쪽(적)을, 적은 왼쪽(아군)을 바라본다
    const eF = faceOpts(DATA.facingOfUnit(B.enemy.line, B.enemy.stage), -1, dashK('dashE'));
    const pF = faceOpts(DATA.facingOfUnit(a.line, a.stage), 1, dashK('dashP'));
    drawBattler(g, eimg, { x: ep.x + dashOff('dashE') + B.kbE, y: ep.y - dashHop('dashE'), h: ep.h }, { flash: B.hurtE, flip: eF.flip, tilt: eF.tilt, squash: eF.squash });
    // 드루이드는 소환수 뒤(왼쪽)에서 지팡이를 적 쪽으로 치켜든다
    const hero = Art.battleHero();
    const hpos = heroPos();
    if (hero && hero.width && hero.height) {
      const hw = hpos.w, hh = hpos.h;
      g.fillStyle = 'rgba(20,30,15,.3)';
      g.beginPath(); g.ellipse(hpos.x, hpos.y - 2, Math.min(26, hw * 0.32), 5, 0, 0, Math.PI * 2); g.fill();
      g.save();
      g.translate(hpos.x, hpos.y);
      g.rotate(0.06);
      g.scale(-1, 1);
      g.drawImage(hero, -hw / 2, -hh, hw, hh);
      g.restore();
    }
    drawBattler(g, pimg, { x: pp.x + dashOff('dashP') + B.kbP, y: pp.y - dashHop('dashP'), h: pp.h }, { flash: B.hurtP, flip: pF.flip, tilt: pF.tilt, squash: pF.squash });

    // 보호막 / 반사 링 (살아 있는 동안 은은하게 꿈틀)
    const pulse = 0.55 + 0.22 * Math.sin(B.anim * 6);
    const ring = (u, p, col) => {
      g.strokeStyle = col; g.lineWidth = 2; g.globalAlpha = pulse;
      g.beginPath(); g.ellipse(p.x, p.y - p.h * 0.42, p.h * 0.36, p.h * 0.42, 0, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = pulse * 0.45; g.lineWidth = 4;
      g.beginPath(); g.ellipse(p.x, p.y - p.h * 0.42, p.h * 0.36, p.h * 0.42, 0, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    };
    if (B.enemy.shield) ring(B.enemy, { x: ep.x + B.kbE, y: ep.y, h: ep.h }, '#9fe0ff');
    if (a.shield) ring(a, { x: pp.x + B.kbP, y: pp.y, h: pp.h }, '#9fe0ff');
    if (B.enemy.reflect) ring(B.enemy, { x: ep.x + B.kbE, y: ep.y, h: ep.h }, '#ffc48a');
    if (a.reflect) ring(a, { x: pp.x + B.kbP, y: pp.y, h: pp.h }, '#ffc48a');

    FX.drawLayer(g, 1);
    FX.drawLayer(g, 2);
    g.restore();
    FX.drawFlash(g, s.w, s.h);

    // 상태 칩
    drawChips(g, B.enemy, 12, 78);
    drawChips(g, a, 12, s.h - 128);
  }

  function hudLoop() {
    if (!B.active) return;
    const now = performance.now();
    let dt = B._last ? (now - B._last) / 1000 : 1 / 60;
    B._last = now;
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.06) dt = 0.06;
    B.anim += dt;
    B.hurtP = Math.max(0, B.hurtP - dt * 10);
    B.hurtE = Math.max(0, B.hurtE - dt * 10);
    B.kbP -= B.kbP * Math.min(1, dt * 11);
    B.kbE -= B.kbE * Math.min(1, dt * 11);
    if (Math.abs(B.kbP) < 0.2) B.kbP = 0;
    if (Math.abs(B.kbE) < 0.2) B.kbE = 0;
    for (const k of ['dashP', 'dashE']) { const d = B[k]; if (d) { d.t += dt; if (d.t > d.dur) B[k] = null; } }
    FX.update(dt);
    renderScene();
    requestAnimationFrame(hudLoop);
  }

  // 커맨드 버튼
  function bindCommands() {
    document.querySelectorAll('#cmdGrid .cmd').forEach(btn => {
      btn.onclick = () => {
        if (B.busy || B.over) return;
        const cmd = btn.dataset.cmd;
        if (cmd === 'attack') openSubmenu('attack');
        else if (cmd === 'magic') openSubmenu('magic');
        else if (cmd === 'bond') openSubmenu('bond');
        else if (cmd === 'swap') openSubmenu('swap');
      };
    });
  }

  global.Battle = {
    open, bindCommands, state: B,
    statsOf, recalc, spriteImage,
    winBattle, loseBattle,
    ui: { refreshHud, setLog }
  };
})(window);
