/* 《드루이드 판타지》 Phase 1 — 데이터 (속성·상성·소환수·기술·대사)
   기획서 DESIGN_V1.md v1.1 §5, §6, §7, §9 기준. Phase 1 데모용으로 성장 수치만 빠르게 조정. */
(function (global) {
  'use strict';

  // ── 속성 10종 ──────────────────────────────────────────────
  const TYPES = {
    grass:  { name: '풀',   short: '풀',  color: '#5aa845', dark: '#2f6b33', light: '#a8dc7a' },
    fire:   { name: '불',   short: '불',  color: '#e2662c', dark: '#7d2a12', light: '#ffb257' },
    water:  { name: '물',   short: '물',  color: '#3b93c9', dark: '#1d5480', light: '#8fd8ee' },
    earth:  { name: '땅',   short: '땅',  color: '#a97e46', dark: '#5c3f21', light: '#d9b276' },
    wind:   { name: '바람', short: '바람',color: '#6fc4b0', dark: '#2f7a6b', light: '#c2f0e2' },
    bolt:   { name: '번개', short: '번개',color: '#e8c93c', dark: '#8a6a10', light: '#fff3a0' },
    ice:    { name: '얼음', short: '얼음',color: '#79c6dc', dark: '#2d6d86', light: '#d8f2fb' },
    poison: { name: '독',   short: '독',  color: '#a259c4', dark: '#542a67', light: '#dca8e8' },
    light:  { name: '빛',   short: '빛',  color: '#f0c85a', dark: '#9a6f12', light: '#fff2c0' },
    dark:   { name: '어둠', short: '어둠',color: '#7b6fb0', dark: '#33294f', light: '#b8abd8' }
  };
  const TYPE_ORDER = ['grass', 'fire', 'water', 'earth', 'wind', 'bolt', 'ice', 'poison', 'light', 'dark'];

  // 상성표 §5.3 — ×2 / ×½ 만 적고 나머지는 ×1
  const CHART = {
    fire:   { grass: 2, ice: 2, water: 0.5, earth: 0.5 },
    water:  { fire: 2, earth: 2, poison: 2, grass: 0.5, bolt: 0.5 },
    grass:  { water: 2, earth: 2, fire: 0.5, poison: 0.5 },
    earth:  { fire: 2, bolt: 2, water: 0.5, grass: 0.5, wind: 0.5 },
    wind:   { earth: 2, poison: 2, bolt: 0.5, ice: 0.5 },
    bolt:   { water: 2, wind: 2, earth: 0.5, ice: 0.5 },
    ice:    { wind: 2, bolt: 2, fire: 0.5, dark: 0.5 },
    poison: { grass: 2, water: 0.5, wind: 0.5, light: 0.5 },
    light:  { poison: 2, dark: 2 },
    dark:   { ice: 2, light: 2 }
  };
  function typeMult(atk, def) {
    const row = CHART[atk];
    if (!row || !row[def]) return 1;
    return row[def];
  }

  // ── 역할 6종 스탯 배분 §9.3 (생명/기력/공격/방어/술법/민첩) ──
  const ROLE_STATS = {
    vanguard:   [[104, 33, 46, 44, 27, 46], [145, 46, 65, 62, 38, 64], [187, 59, 83, 80, 49, 82]],
    burst:      [[80, 38, 61, 34, 29, 58], [113, 53, 85, 47, 41, 81], [144, 68, 110, 61, 53, 104]],
    bulwark:    [[118, 32, 34, 55, 28, 33], [167, 45, 47, 76, 39, 46], [213, 58, 61, 98, 51, 59]],
    healer:     [[79, 57, 29, 35, 51, 49], [112, 79, 41, 49, 71, 68], [143, 102, 53, 63, 91, 88]],
    disruptor:  [[80, 43, 33, 35, 45, 64], [112, 60, 47, 49, 63, 89], [142, 78, 60, 64, 81, 115]],
    combo:      [[78, 43, 45, 33, 35, 66], [110, 60, 63, 46, 49, 92], [141, 77, 81, 60, 63, 118]]
  };
  const ROLE_INFO = {
    vanguard:  { name: '선봉',  desc: '앞에 서서 밀고 들어간다' },
    burst:     { name: '폭딜',  desc: '한 턴에 큰 피해를 뽑는다' },
    bulwark:   { name: '철벽',  desc: '버티고 막고 아군을 지킨다' },
    healer:    { name: '치유',  desc: '회복과 해제로 파티를 살린다' },
    disruptor: { name: '교란',  desc: '상태이상으로 흐름을 뒤집는다' },
    combo:     { name: '콤보',  desc: '연격으로 턴을 쌓는다' }
  };

  // ── 기술 ──────────────────────────────────────────────────
  // kind: phys(물리) / mag(술법) / heal(회복) / buff(강화) / status(상태이상)
  const SKILLS = {
    // 풀
    tackle:       { name: '몸통박치기', type: 'grass', pow: 34, cost: 0,  kind: 'phys', desc: '몸으로 들이받는다' },
    leafcut:      { name: '잎날가르기', type: 'grass', pow: 46, cost: 6,  kind: 'phys', desc: '날카로운 잎으로 벤다' },
    spore:        { name: '포자 뿜기',  type: 'grass', pow: 26, cost: 5,  kind: 'status', status: 'poison', chance: 0.45, desc: '포자를 뿌려 중독시킨다' },
    mushroomBash: { name: '버섯 박치기',type: 'grass', pow: 44, cost: 0,  kind: 'phys', desc: '단단한 갓으로 받는다' },
    vineWhip:     { name: '덩굴 채찍',  type: 'grass', pow: 42, cost: 4,  kind: 'phys', desc: '덩굴을 휘두른다' },
    bind:         { name: '휘감기',     type: 'grass', pow: 22, cost: 7,  kind: 'status', status: 'bind', chance: 0.6, desc: '덩굴로 묶어 1턴 봉인' },
    seedShot:     { name: '솜씨 뿌리기',type: 'grass', pow: 28, cost: 4,  kind: 'mag',  desc: '솜씨를 흩뿌린다' },
    windPunch:    { name: '바람 펀치',  type: 'wind',  pow: 40, cost: 0,  kind: 'phys', desc: '솜 뭉친 주먹을 날린다' },
    acornShield:  { name: '도토리 껍질',type: 'grass', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '방어 +30% (3턴)' },
    rootHeal:     { name: '골짜기 뿌리',type: 'grass', pow: 0,  cost: 8,  kind: 'heal', heal: 0.22, desc: '뿌리로 HP를 나눠 받는다' },
    branchSwing:  { name: '가지 휘두르기',type:'grass',pow: 52, cost: 8, kind: 'phys', hits: 2, desc: '마른 가지로 두 번 친다' },
    worldWrath:   { name: '세계수의 분노',type:'grass',pow: 96, cost: 14, kind: 'mag', desc: '숲의 힘을 한 번에 터뜨린다' },
    // 불
    emberRush:    { name: '숯불 돌진',  type: 'fire', pow: 40, cost: 0,  kind: 'phys', desc: '숯을 흩으며 돌진한다' },
    flameFang:    { name: '불꽃 송곳니',type: 'fire', pow: 50, cost: 7,  kind: 'phys', status: 'burn', chance: 0.3, desc: '불꽃을 물어뜯는다' },
    sunFlare:     { name: '태양 화염',  type: 'fire', pow: 92, cost: 14, kind: 'mag', desc: '태양의 불꽃을 쏜다' },
    // 물
    splash:       { name: '물갈퀴 찌르기', type: 'water', pow: 34, cost: 0, kind: 'phys', desc: '물갈퀴로 할퀸다' },
    aquaJet:      { name: '물대포',     type: 'water', pow: 46, cost: 6,  kind: 'mag', desc: '굵은 물줄기를 쏜다' },
    waveWash:     { name: '물결 씻기',  type: 'water', pow: 0,  cost: 7,  kind: 'heal', heal: 0.28, desc: '물결로 상처를 씻는다' },
    tidalSurge:   { name: '해일',       type: 'water', pow: 94, cost: 14, kind: 'mag', desc: '큰 물결을 일으킨다' }
  };

  // ── 계열 7종 × 3단계 = 21종 ────────────────────────────────
  // art: 절차 도트 이름 (assets PNG 가 있는 계열은 img 사용)
  const LINES = {
    G01: {
      no: 'G-01', type: 'grass', role: 'bulwark', fruit: '도토리',
      names: ['도토리콩', '도토리 요정', '세계수 도토리왕'],
      specialty: '도토리 껍질', trait: '교체로 나온 1턴 받는 피해 -20%',
      dex: ['모자에 도토리를 얹은 알. 숲이 아프면 잎 색이 회색으로 변한다.',
            '단단한 껍질에 몸을 숨기고 파티의 앞을 지킨다.',
            '골짜기의 오래된 뿌리가 깨어난 모습. 숲 전체가 그의 등 뒤에 있다.'],
      img: ['assets/g_01.png', 'assets/g_02.png', 'assets/g_03.png'],
      skills: [['tackle', 'leafcut'], ['tackle', 'leafcut', 'acornShield'], ['leafcut', 'acornShield', 'worldWrath']],
      starter: true
    },
    F01: {
      no: 'F-01', type: 'fire', role: 'vanguard', fruit: '매운고추',
      names: ['숯불 여우', '불꽃 여우 전사', '태양 화염 신수'],
      specialty: '숯불 돌진', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['등에 숯을 하나 얹고 다니는 여우. 추우면 발밑으로 파고든다.',
            '불꽃 갑옷을 두르고 앞장서는 전사. 꼬리 끝이 아직 따뜻하다.',
            '태양의 불꽃을 몸에 감은 신수. 겨울이 와도 그 곁은 봄이다.'],
      img: ['assets/f_01.png', 'assets/f_02.png', 'assets/f_03.png'],
      skills: [['emberRush', 'flameFang'], ['emberRush', 'flameFang', 'acornShield'], ['flameFang', 'acornShield', 'sunFlare']],
      starter: true
    },
    W01: {
      no: 'W-01', type: 'water', role: 'healer', fruit: '물열매',
      names: ['물결 도롱뇽', '물갈퀴 영수', '해일 수호수'],
      specialty: '물결 씻기', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['목에 물방울을 달고 다니는 도롱뇽. 물가에서 혼자 놀다 온다.',
            '물갈퀴를 크게 펼친 영수. 파티의 상처를 핥아 씻어 준다.',
            '해일을 타고 오는 수호수. 그가 지나간 자리는 물이 맑아진다.'],
      img: ['assets/w_01.png', 'assets/w_02.png', 'assets/w_03.png'],
      skills: [['splash', 'waveWash'], ['splash', 'aquaJet', 'waveWash'], ['aquaJet', 'waveWash', 'tidalSurge']],
      starter: true
    },
    G03: {
      no: 'G-03', type: 'grass', role: 'disruptor', fruit: '도토리',
      names: ['버섯콩', '방귀 버섯', '포자 대왕버섯'],
      specialty: '포자 소동', trait: '상태이상을 건 직후 그 적의 민첩 -10%',
      dex: ['놀라면 포자를 뿜는 버섯. 숲에서 제일 잘 놀란다.',
            '포자 주머니가 커진 버섯. 걸음마다 먼지가 퐁퐁 난다.',
            '골짜기의 포자를 다스리는 버섯 대왕. 숲이 아프면 잠을 못 잔다.'],
      img: ['assets/g03_1.png', 'assets/g03_2.png', 'assets/g03_3.png'],
      skills: [['spore', 'mushroomBash'], ['spore', 'mushroomBash', 'leafcut'], ['spore', 'leafcut', 'worldWrath']],
      wild: true
    },
    G04: {
      no: 'G-04', type: 'grass', role: 'combo', fruit: '도토리',
      names: ['덩굴새싹', '덩굴 뱀', '천년 덩굴룡'],
      specialty: '덩굴 채찍', trait: '같은 기술 연속 사용 시 위력 +10% (최대 3회)',
      dex: ['덩굴인지 새싹인지 모르는 것. 손을 내밀면 같이 감긴다.',
            '덩굴 몸통이 길어진 뱀. 채찍처럼 늘어난다.',
            '천 년을 골짜기에서 자란 덩굴룡. 숲의 길을 스스로 만든다.'],
      img: ['assets/g04_1.png', 'assets/g04_2.png', 'assets/g04_3.png'],
      skills: [['vineWhip', 'bind'], ['vineWhip', 'bind', 'mushroomBash'], ['vineWhip', 'branchSwing', 'worldWrath']],
      wild: true
    },
    G07: {
      no: 'G-07', type: 'wind', role: 'disruptor', fruit: '솜열매',
      names: ['솜씨앗', '민들레 솜', '바람솜 나무'],
      specialty: '솜씨 뿌리기', trait: '적이 교체할 때 혼란 30%',
      dex: ['바람을 타고 떠도는 솜씨앗. 잡으려 하면 늘 한 뼘 앞에 있다.',
            '가지에 솜을 달고 다니는 민들레. 숲의 소식을 옮긴다.',
            '바람을 머리에 얹은 나무. 부드럽지만 숲의 길을 알고 있다.'],
      img: ['assets/g07_1.png', 'assets/g07_2.png', 'assets/g07_3.png'],
      skills: [['seedShot', 'windPunch'], ['seedShot', 'windPunch', 'bind'], ['windPunch', 'bind', 'branchSwing']],
      wild: true
    },
    G10: {
      no: 'G-10', type: 'grass', role: 'bulwark', fruit: '도토리',
      names: ['도토리 왕자', '큰나무 수호자', '고목 대왕'],
      specialty: '골짜기 뿌리', trait: '턴 종료 시 HP 5% 회복',
      dex: ['폭주에서 돌아온 어린 왕자. 아직 뿔이 작다.',
            '골짜기 가장 오래된 나무. 가지를 크게 펼친다.',
            '한때 검은 씨앗을 삼켰던 골짜기의 수호 정령. 이제는 숲의 아버지다.'],
      img: ['assets/g10_1.png', 'assets/g10_2.png', 'assets/g10_3.png'],
      skills: [['rootHeal', 'branchSwing'], ['rootHeal', 'branchSwing', 'acornShield'], ['branchSwing', 'rootHeal', 'worldWrath']],
      guardian: true
    }
  };

  // 진화 레벨 (Phase 1 데모용 단축: 1→2 Lv3, 2→3 Lv6)
  const EVOLVE_LV = [0, 3, 6];
  const XP_TABLE = [0, 0, 20, 50, 90, 140, 200, 270, 350, 440, 540];

  // ── 자연마법 §7.4 ─────────────────────────────────────────
  const SPELLS = [
    { id: 'rain',  name: '치유의 비',   cost: 18, kind: 'heal',   heal: 0.25, desc: 'HP 25% 회복' },
    { id: 'vine',  name: '덩굴 속박',   cost: 15, kind: 'bind',   chance: 0.7, desc: '적 1~2턴 봉인' },
    { id: 'guard', name: '잎사귀 가호', cost: 12, kind: 'buff',   desc: '방어 +30% (3턴)' }
  ];

  // ── 시든 숲 야생 테이블 ────────────────────────────────────
  const WILD = {
    base: [
      { line: 'G03', lv: [2, 3], w: 3 },
      { line: 'G04', lv: [2, 4], w: 3 },
      { line: 'G07', lv: [2, 3], w: 2 }
    ],
    calm: [{ line: 'G10', lv: [1, 1], w: 1 }]
  };

  function speciesId(line, stage) { return line + '-' + stage; }
  function species(line, stage) {
    const L = LINES[line];
    const st = ROLE_STATS[L.role][stage - 1];
    const skills = L.skills[stage - 1].map(id => Object.assign({ id }, SKILLS[id]));
    return {
      id: speciesId(line, stage), line, stage,
      name: L.names[stage - 1], type: L.type, role: L.role,
      specialty: L.specialty, trait: L.trait,
      stats: { hp: st[0], mp: st[1], atk: st[2], def: st[3], mag: st[4], spd: st[5] },
      skills, dex: L.dex[stage - 1], img: L.img ? L.img[stage - 1] : null,
      art: L.art || null, fruit: L.fruit
    };
  }
  function statTotal(stage) { return stage === 1 ? 300 : stage === 2 ? 420 : 540; }

  // 드루이드 본체
  const DRUID = { hp: 32, mp: 100, mpRegen: 8 };

  global.DATA = {
    TYPES, TYPE_ORDER, CHART, typeMult, ROLE_STATS, ROLE_INFO, SKILLS, LINES,
    EVOLVE_LV, XP_TABLE, SPELLS, WILD, DRUID,
    species, speciesId, statTotal
  };
})(window);
