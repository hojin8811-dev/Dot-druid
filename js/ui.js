/* 《드루이드 판타지》 Phase 1 — UI (파티·도감·가방·지도·대사·확인) */
(function (global) {
  'use strict';
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  const UI = {
    state: null,
    setState(s) { this.state = s; },

    // ── HUD ────────────────────────────────────────────────
    syncHud() {
      const s = this.state;
      if (!s) return;
      const druid = s.druid;
      $('#hpFill').style.width = Math.max(0, druid.hp / druid.maxhp * 100) + '%';
      $('#hpText').textContent = Math.max(0, Math.ceil(druid.hp)) + '/' + druid.maxhp;
      $('#mpFill').style.width = Math.max(0, druid.mp / druid.maxmp * 100) + '%';
      $('#mpText').textContent = Math.ceil(druid.mp) + '/' + druid.maxmp;
      $('#purifyNum').textContent = s.purifyCount + '/10';
      const pips = $('#pips');
      if (pips.children.length !== 10) {
        pips.innerHTML = '';
        for (let i = 0; i < 10; i++) pips.appendChild(el('i'));
      }
      [...pips.children].forEach((p, i) => p.classList.toggle('on', i < s.purifyCount));
    },

    // ── 토스트 ─────────────────────────────────────────────
    toast(msg, ms) {
      const wrap = $('#toastWrap');
      const t = el('div', 'toast', msg);
      wrap.appendChild(t);
      setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; }, ms || 1900);
      setTimeout(() => t.remove(), (ms || 1900) + 350);
    },

    // ── 배너 ───────────────────────────────────────────────
    banner(text, ms) {
      const b = $('#banner');
      $('#bannerText').textContent = text;
      b.classList.add('on');
      clearTimeout(this._bt);
      this._bt = setTimeout(() => b.classList.remove('on'), ms || 2000);
    },

    // ── 대사 ───────────────────────────────────────────────
    say(lines, opts) {
      opts = opts || {};
      return new Promise(resolve => {
        const old = document.getElementById('dlg');
        if (old) old.remove();
        const box = el('div');
        box.id = 'dlg';
        box.style.cssText = 'position:absolute;inset:0;z-index:80;display:flex;flex-direction:column;justify-content:flex-end;padding:0 10px calc(10px + env(safe-area-inset-bottom));background:rgba(6,4,3,.35);';
        const inner = el('div');
        inner.style.cssText = 'background:rgba(18,12,8,.96);border:2px solid #6b4526;box-shadow:inset 0 1px 0 #8a5f38,0 -3px 0 rgba(0,0,0,.4);padding:10px 12px;min-height:78px;display:flex;flex-direction:column;gap:6px;';
        const who = el('div');
        who.style.cssText = 'font-size:11px;color:#c8b48a;letter-spacing:.5px;';
        who.textContent = opts.who || '';
        const tx = el('div');
        tx.style.cssText = 'font-size:14px;line-height:1.6;color:#f4e8c8;min-height:44px;white-space:pre-wrap;';
        const nxt = el('div');
        nxt.style.cssText = 'font-size:11px;color:#8fa07a;text-align:right;';
        nxt.textContent = '▼ 탭';
        inner.appendChild(who); inner.appendChild(tx); inner.appendChild(nxt);
        box.appendChild(inner);
        document.getElementById('app').appendChild(box);
        let i = 0;
        let typing = null;
        const full = () => {
          clearInterval(typing); typing = null;
          tx.textContent = lines[i];
          nxt.textContent = i < lines.length - 1 ? '▼ 탭' : (opts.endText || '▼ 닫기');
        };
        const show = () => {
          clearInterval(typing);
          let k = 0;
          const text = lines[i];
          tx.textContent = '';
          typing = setInterval(() => {
            k++;
            tx.textContent = text.slice(0, k);
            if (k >= text.length) { clearInterval(typing); typing = null; nxt.textContent = i < lines.length - 1 ? '▼ 탭' : (opts.endText || '▼ 닫기'); }
          }, 28);
        };
        const advance = (e) => {
          e && e.stopPropagation();
          if (typing) { full(); return; }
          if (i < lines.length - 1) { i++; show(); }
          else { cleanup(); resolve(); }
        };
        const cleanup = () => { box.remove(); document.removeEventListener('pointerdown', onDoc, true); };
        const onDoc = (e) => { if (box.contains(e.target)) return; };
        box.addEventListener('pointerdown', advance);
        document.addEventListener('pointerdown', onDoc, true);
        show();
        this._dlg = box;
      });
    },

    // ── 확인 시트 ──────────────────────────────────────────
    confirm(opts) {
      return new Promise(resolve => {
        const box = el('div');
        box.style.cssText = 'position:absolute;inset:0;z-index:85;background:rgba(6,4,3,.72);display:flex;align-items:center;justify-content:center;padding:18px;';
        const p = el('div');
        p.style.cssText = 'width:100%;max-width:330px;background:#241609;border:2px solid #6b4526;box-shadow:inset 0 1px 0 #8a5f38,0 4px 0 rgba(0,0,0,.5);padding:14px;';
        p.innerHTML = `<div style="font-size:15px;font-weight:800;color:#f4e8c8;margin-bottom:6px">${opts.title || ''}</div>
          <div style="font-size:13px;line-height:1.6;color:#c8b48a;margin-bottom:12px">${opts.body || ''}</div>`;
        const row = el('div');
        row.style.cssText = 'display:flex;gap:8px;';
        const no = el('button', 'btn small', opts.cancelText || '아니오');
        no.style.flex = '1'; no.style.textAlign = 'center';
        const yes = el('button', 'btn green small', opts.okText || '좋아');
        yes.style.flex = '1'; yes.style.textAlign = 'center';
        row.appendChild(no); row.appendChild(yes);
        p.appendChild(row); box.appendChild(p);
        document.getElementById('app').appendChild(box);
        const done = (v) => { box.remove(); resolve(v); };
        no.onclick = () => done(false);
        yes.onclick = () => done(true);
      });
    },

    // ── 시트 열기 ──────────────────────────────────────────
    openSheet(kind) {
      const sheet = $('#sheet');
      $('#sheetBody').scrollTop = 0;
      if (kind === 'party') this.renderParty();
      else if (kind === 'dex') this.renderDex();
      else if (kind === 'bag') this.renderBag();
      else if (kind === 'map') this.renderMap();
      sheet.classList.add('on');
    },
    closeSheet() { $('#sheet').classList.remove('on'); },
    bindSheet() {
      $('#sheetClose').onclick = () => this.closeSheet();
      $('#scrim').onclick = () => this.closeSheet();
      document.querySelectorAll('.dbtn').forEach(b => {
        b.onclick = () => this.openSheet(b.dataset.sheet);
      });
    },

    spriteInto(container, line, stage, locked) {
      const L = DATA.LINES[line];
      if (L.img) {
        const im = document.createElement('img');
        im.src = L.img[stage - 1];
        if (locked) im.style.filter = 'brightness(0) opacity(.55)';
        container.appendChild(im);
      } else {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        const src = Art.creature(line, stage);
        const s = Math.min(56 / src.width, 56 / src.height);
        g.drawImage(src, (64 - src.width * s) / 2, 64 - src.height * s, src.width * s, src.height * s);
        if (locked) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1a2018'; g.fillRect(0, 0, 64, 64); }
        container.appendChild(c);
      }
      if (locked) container.style.opacity = '0.75';
    },

    renderParty() {
      const s = this.state;
      $('#sheetTitle').textContent = '파티';
      $('#sheetSub').textContent = `드루이드 + 소환수 ${s.party.length}/3`;
      const body = $('#sheetBody'); body.innerHTML = '';
      s.party.forEach((c, i) => {
        const sp = DATA.species(c.line, c.stage);
        const row = el('div', 'rowline' + (i === 0 ? ' sel' : ''));
        const mini = el('div', 'mini');
        this.spriteInto(mini, c.line, c.stage);
        const info = el('div'); info.style.cssText = 'flex:1;min-width:0';
        const roleName = DATA.ROLE_INFO[sp.role].name;
        info.innerHTML = `<div class="name">${sp.name} <span style="font-size:11px;color:#cbb98c">Lv.${c.lv}</span></div>
          <div class="sub">${DATA.TYPES[sp.type].name} · ${roleName} · ${sp.specialty}</div>
          <div class="hpbar ${c.hp / c.maxhp < 0.3 ? 'crit' : c.hp / c.maxhp < 0.6 ? 'low' : ''}"><i style="width:${Math.max(0, c.hp / c.maxhp * 100)}%"></i></div>
          <div class="sub">HP ${Math.max(0, Math.ceil(c.hp))}/${c.maxhp} · ${sp.trait}</div>`;
        const btns = el('div'); btns.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
        if (i === 0) btns.innerHTML = '<span class="tag">선두</span>';
        else {
          const b = el('button', 'btn small', '선두');
          b.onclick = () => { s.party.splice(i, 1); s.party.unshift(c); this.renderParty(); this.syncHud(); global.Game.save(); };
          btns.appendChild(b);
        }
        row.appendChild(mini); row.appendChild(info); row.appendChild(btns);
        body.appendChild(row);
      });
      const tip = el('div', 'sub');
      tip.style.cssText = 'padding:4px 2px;font-size:11px;color:#a89873;line-height:1.5';
      tip.textContent = '선두 소환수가 필드에 따라다니고, 전투에 먼저 나섭니다.';
      body.appendChild(tip);
    },

    renderDex() {
      const s = this.state;
      const all = !!this._dexAll;
      const lines = Object.keys(DATA.LINES);
      const foundLines = lines.filter(line => {
        const n = DATA.stagesOf(line);
        for (let st = 1; st <= n; st++) if (s.dex[DATA.speciesId(line, st)]) return true;
        return false;
      }).length;
      $('#sheetTitle').textContent = '도감';
      $('#sheetSub').textContent = `${foundLines} / ${lines.length}계열 발견` + (all ? ' · 전체 미리보기' : '');
      const body = $('#sheetBody'); body.innerHTML = '';

      // 보기 전환 : 발견한 것만 / 전체 미리보기
      const bar = el('div');
      bar.style.cssText = 'display:flex;gap:6px;margin-bottom:9px;';
      const viewBtn = (label, active, fn) => {
        const b = el('button', 'btn small', label);
        b.style.cssText = 'flex:1;text-align:center;' + (active ? 'border-color:#8cf07a;color:#f4ffd8;' : 'opacity:.72;');
        b.onclick = fn;
        return b;
      };
      bar.appendChild(viewBtn('발견한 것만', !all, () => { this._dexAll = false; this.renderDex(); }));
      bar.appendChild(viewBtn('전체 보기', all, () => { this._dexAll = true; this.renderDex(); }));
      body.appendChild(bar);

      const single = lines.filter(l => DATA.stagesOf(l) === 1).length;
      const speciesCount = lines.reduce((n, l) => n + DATA.stagesOf(l), 0);

      // 속성별 구룹
      DATA.TYPE_ORDER.forEach(type => {
        const group = lines.filter(l => DATA.LINES[l].type === type);
        if (!group.length) return;
        const head = el('div');
        head.style.cssText = 'display:flex;align-items:center;gap:6px;margin:10px 0 6px;padding-bottom:3px;border-bottom:1px solid #3a2718;';
        const badge = document.createElement('canvas'); badge.width = 12; badge.height = 12;
        badge.style.cssText = 'width:12px;height:12px';
        badge.getContext('2d').drawImage(Art.badge(type, 12), 0, 0);
        head.appendChild(badge);
        head.appendChild(el('span', '', `${DATA.TYPES[type].name} · ${group.length}계열`));
        head.lastChild.style.cssText = 'font-size:11px;font-weight:800;color:#e8d7a8;';
        body.appendChild(head);

        group.forEach(line => {
          const L = DATA.LINES[line];
          const nStages = DATA.stagesOf(line);
          const card = el('div');
          card.style.cssText = 'background:#2b1d12;border:1px solid #150d07;padding:7px;margin-bottom:7px;';
          const head2 = el('div');
          head2.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:5px;';
          head2.appendChild(el('span', 'sub', `${L.no} · ${DATA.TYPES[L.type].name} · ${DATA.ROLE_INFO[L.role].name}${L.guardian ? ' · 수호 계열' : ''}`));
          if (nStages === 1) {
            const tag = el('span', '', '1단계');
            tag.style.cssText = 'margin-left:auto;font-size:9px;color:#9fb87a;border:1px solid #3f5230;padding:0 4px;line-height:1.5;';
            head2.appendChild(tag);
          }
          card.appendChild(head2);
          const chain = el('div', 'dexchain');
          for (let st = 1; st <= nStages; st++) {
            const sp = DATA.species(line, st);
            const seen = !!s.dex[sp.id];
            const hidden = !seen && !all;
            const slot = el('div', 'slot' + (hidden ? ' locked' : '') + (nStages === 1 ? ' big' : ''));
            slot.style.flex = '1';
            this.spriteInto(slot, line, st, hidden);
            const nm = el('div', 'cn');
            if (hidden) nm.textContent = '???';
            else if (seen) nm.textContent = sp.name;
            else { nm.textContent = sp.name; nm.style.color = '#8f7f5a'; }
            slot.appendChild(nm);
            if (seen) {
              const ct = el('div');
              ct.textContent = '발견';
              ct.style.cssText = 'font-size:8px;color:#8cf07a;line-height:1.2';
              slot.appendChild(ct);
            }
            chain.appendChild(slot);
            if (st < nStages) {
              const ar = el('div');
              ar.style.cssText = 'align-self:center;color:#6b5a3a;font-size:10px;padding:0 1px;';
              ar.textContent = '▶';
              chain.appendChild(ar);
            }
          }
          card.appendChild(chain);

          // 대표 기술 칩 — 1~3단계 기술 이름 + 개성 태그 (한 줄 컴팩트)
          const skWrap = el('div', 'dexsk');
          for (let st = 1; st <= nStages; st++) {
            const sp2 = DATA.species(line, st);
            const sig = sp2.skills[0];
            const seen2 = !!s.dex[sp2.id];
            const hid2 = !seen2 && !all;
            const chip = el('div', 'skchip' + (hid2 ? ' locked' : ''));
            chip.style.borderLeftColor = DATA.TYPES[sp2.type].color;
            const tg = hid2 ? '' : (DATA.tagsOf(sig) || []).slice(0, 2).join(' · ');
            chip.innerHTML = `<b>${hid2 ? '???' : sig.name}</b><i>${tg || (hid2 ? '' : '고유 기술')}</i>`;
            skWrap.appendChild(chip);
          }
          card.appendChild(skWrap);

          const first = DATA.species(line, 1);
          const desc = el('div', 'sub');
          desc.style.cssText = 'margin-top:5px;line-height:1.45;';
          desc.textContent = s.dex[first.id] ? first.dex
            : (all ? first.dex : '아직 만나지 못한 계열. 이 땅이 아니면 다른 땅 어딘가에 있을지도.');
          if (all && !s.dex[first.id]) desc.style.color = '#8f7f5a';
          card.appendChild(desc);
          body.appendChild(card);
        });
      });

      const tie = el('div', 'sub');
      tie.style.cssText = 'font-size:10.5px;line-height:1.5;padding:2px 3px 10px;color:#8f7f5a;';
      tie.textContent = `전체 ${lines.length}계열 · ${speciesCount}종 수록.`
        + (single ? ` 1단계만 있는 ${single}계열은 2·3단계를 다음 업데이트에서 채웁니다.`
                  : ` 전 계열 3단계 진화 완성 — ${speciesCount}종 도감 완성!`);
      body.appendChild(tie);
    },

    renderBag() {
      const s = this.state;
      $('#sheetTitle').textContent = '가방';
      $('#sheetSub').textContent = '교감 도구와 정화의 재료';
      const body = $('#sheetBody'); body.innerHTML = '';
      const items = [
        { ic: 'fruit', name: '열매', cnt: s.bag.fruit, desc: '교감할 때 건네면 하트가 오른다. 좋아하는 열매면 +20.' },
        { ic: 'seed', name: '영혼 씨앗', cnt: s.bag.seed, desc: '하트 60 이상인 야생 소환수와 계약을 맺는 씨앗.' },
        { ic: 'leaf', name: '속성 씨앗', cnt: s.bag.attrSeed, desc: '정화한 땅에 심는 씨앗. 10개를 모으면 세계수가 깨어난다.' }
      ];
      items.forEach(it => {
        const row = el('div', 'bagitem');
        const ic = el('div', 'ic');
        const c = document.createElement('canvas'); c.width = 24; c.height = 24;
        c.style.cssText = 'width:26px;height:26px';
        c.getContext('2d').drawImage(Art.iconSprite(it.ic === 'leaf' ? 'seed' : it.ic), 0, 0);
        ic.appendChild(c);
        const tx = el('div'); tx.style.flex = '1';
        tx.innerHTML = `<div class="name">${it.name}</div><div class="sub">${it.desc}</div>`;
        const cnt = el('div', 'cnt', '×' + it.cnt);
        row.appendChild(ic); row.appendChild(tx); row.appendChild(cnt);
        body.appendChild(row);
      });
      const note = el('div', 'sub');
      note.style.cssText = 'font-size:11px;line-height:1.5;padding:2px 3px;color:#a89873';
      note.textContent = '도토리콩의 모자처럼, 이 숲의 도구는 전부 나무와 씨앗으로 만듭니다.';
      body.appendChild(note);
    },

    renderMap() {
      const s = this.state;
      $('#sheetTitle').textContent = '지도';
      $('#sheetSub').textContent = '시든 숲 · 그루터기 골짜기';
      const body = $('#sheetBody'); body.innerHTML = '';
      const box = el('div', 'mapbox');
      const c = document.createElement('canvas');
      c.width = 240; c.height = 320;
      c.style.cssText = 'width:100%;height:100%;image-rendering:pixelated';
      box.appendChild(c);
      body.appendChild(box);
      const g = c.getContext('2d');
      const R = MAP_ROWS, cols = R[0].length, rows = R.length;
      const sx = 240 / cols, sy = 320 / rows;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const ch = R[y][x];
        let col = s.purified ? '#4c8438' : '#57515d';
        if (ch === 'T') col = s.purified ? '#2f6b33' : '#413c3c';
        else if (ch === ',') col = s.purified ? '#b98f5e' : '#8a7f74';
        else if (ch === '~') col = s.purified ? '#2f7fb0' : '#4a5560';
        else if (ch === 'b') col = s.purified ? '#3f8a3f' : '#66605c';
        else if (ch === 'x') col = s.purified ? '#3f97c7' : '#4a3a52';
        else if (ch === 'A') col = '#c8a0e8';
        else if (ch === 'H') col = '#8a5a33';
        else if (ch === 'B') col = '#9c6a3e';
        g.fillStyle = col;
        g.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
      // 플레이어
      const px = (Engine.player.x / 24) * sx, py = (Engine.player.y / 24) * sy;
      g.fillStyle = '#fff';
      g.fillRect(px - 2, py - 2, 4, 4);
      g.strokeStyle = '#1b140c'; g.lineWidth = 1; g.strokeRect(px - 2.5, py - 2.5, 5, 5);
      // 제단 표시
      g.font = 'bold 10px sans-serif'; g.textAlign = 'center';
      g.fillStyle = '#f0e8c8';
      g.fillText('제단', (20) * sx, (45) * sy - 3);
      g.fillText('뿌리마을', (20) * sx, (8) * sy - 3);
      const info = el('div');
      info.style.cssText = 'display:flex;gap:8px;margin-top:8px;align-items:center;';
      info.innerHTML = `<div style="flex:1;font-size:11px;color:#b8a67c;line-height:1.5">
        ${s.purified ? '시든 숲이 초록빛으로 돌아왔습니다. 제단의 수호 정령이 잠들었어요.' : '숲 안쪽 제단에 폭주한 수호 정령이 있습니다. 검은 씨앗이 숨 쉬고 있어요.'}<br>
        정화도 <b style="color:#8cf07a">${s.purifyCount}/10</b></div>`;
      body.appendChild(info);
    }
  };

  global.UI = UI;
})(window);
