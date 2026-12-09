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
    tidalSurge:   { name: '해일',       type: 'water', pow: 94, cost: 14, kind: 'mag', desc: '큰 물결을 일으킨다' },

    // ── 1단계 23종 전용 (v3 추가) ──
    // 풀
    bushPounce:   { name: '수풀 덮치기', type: 'grass', pow: 40, cost: 0,  kind: 'phys', desc: '이끼 덩어리째 덮친다' },
    petalGuard:   { name: '꽃잎 가호',  type: 'grass', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '꽃잎 갑옷으로 방어 +30% (3턴)' },
    hornRush:     { name: '뿔 돌진',    type: 'grass', pow: 44, cost: 4,  kind: 'phys', desc: '새순 돋은 뿔로 들이받는다' },
    slowGuard:    { name: '느림보 방벽',type: 'grass', pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '늘어져서 버틴다, 방어 +35% (3턴)' },
    spineShot:    { name: '철가시 발사',type: 'grass', pow: 48, cost: 6,  kind: 'phys', desc: '단단한 가시를 쏘아 댄다' },
    // 불
    ashCombo:     { name: '잿불 연격',  type: 'fire',  pow: 22, cost: 4,  kind: 'phys', hits: 2, desc: '재를 흩으며 두 번 할퀸다' },
    waxMend:      { name: '촛농 봉합',  type: 'fire',  pow: 0,  cost: 7,  kind: 'heal', heal: 0.24, desc: '녹은 촛농으로 상처를 덮는다' },
    lavaArmor:    { name: '용암 장갑',  type: 'fire',  pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '식은 용암 갑옷, 방어 +30% (3턴)' },
    hatchBlaze:   { name: '부화 폭염',  type: 'fire',  pow: 50, cost: 8,  kind: 'mag',  desc: '껍질을 깨고 불꽃이 터진다' },
    hearthRush:   { name: '화덕 덤벼들기',type:'fire',  pow: 42, cost: 0,  kind: 'phys', desc: '화덕에서 튀어나와 덤빈다' },
    popBang:      { name: '딱총 소란',  type: 'fire',  pow: 24, cost: 5,  kind: 'status', status: 'burn', chance: 0.55, desc: '딱 소리와 함께 불똥을 흩뿌린다' },
    ondolWall:    { name: '온돌 방벽',  type: 'fire',  pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '뜨거운 돌을 세워 막는다, 방어 +35%' },
    ashBite:      { name: '재밭 물어뜯기',type:'fire',  pow: 20, cost: 3,  kind: 'phys', hits: 2, desc: '재를 파헤치며 물어뜯는다' },
    volcanoWrath: { name: '화산의 노여움',type:'fire',  pow: 62, cost: 11, kind: 'mag',  desc: '잔불이 화산의 열을 끌어올린다' },
    // 물
    pearlShell:   { name: '진주 껍질',  type: 'water', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '단단한 껍질을 닫는다, 방어 +35% (3턴)' },
    waveRush:     { name: '파도 돌격',  type: 'water', pow: 42, cost: 0,  kind: 'phys', desc: '파도를 타고 들이받는다' },
    inkTrouble:   { name: '먹물 소란',  type: 'water', pow: 20, cost: 5,  kind: 'status', status: 'bind', chance: 0.5, desc: '먹물을 뿌려 1턴 묶는다' },
    moonPalsy:    { name: '달빛 마비',  type: 'water', pow: 22, cost: 6,  kind: 'status', status: 'bind', chance: 0.6, desc: '달빛을 비춰 움직임을 묶는다' },
    paddleCombo:  { name: '물장구 연타',type: 'water', pow: 20, cost: 4,  kind: 'phys', hits: 2, desc: '물장구를 치며 잇달아 찬다' },
    umbrellaWall: { name: '우산 방벽',  type: 'water', pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '잎 우산을 펼친다, 방어 +35%' },
    risePillar:   { name: '승천 물기둥',type: 'water', pow: 52, cost: 8,  kind: 'mag',  desc: '물기둥을 세워 끌어올린다' },
    fallTears:    { name: '폭포 눈물',  type: 'water', pow: 50, cost: 8,  kind: 'mag',  desc: '눈물이 폭포가 되어 쏟아진다' },
    seaEmbrace:   { name: '바다의 품',  type: 'water', pow: 0,  cost: 8,  kind: 'heal', heal: 0.26, desc: '바닷물로 감싸 상처를 씻는다' },
    // ── 땅 (E) ──
    peanutDig:    { name: '땅콩 파기',  type: 'earth', pow: 40, cost: 0,  kind: 'phys', desc: '앞발로 땅콩을 캐어 던진다' },
    brickGuard:   { name: '벽돌 몸',    type: 'earth', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '벽돌을 몸에 두른다, 방어 +30% (3턴)' },
    sandScatter:  { name: '모래 뿌리기',type: 'earth', pow: 18, cost: 5,  kind: 'status', status: 'bind', chance: 0.55, desc: '모래를 뿌려 눈을 묶는다' },
    crystalShine: { name: '수정 광채',  type: 'earth', pow: 0,  cost: 8,  kind: 'heal', heal: 0.2, desc: '수정 빛으로 상처를 덮는다' },
    mudCling:     { name: '진흙 묻히기',type: 'earth', pow: 16, cost: 5,  kind: 'status', status: 'bind', chance: 0.6, desc: '진흙을 발라 움직임을 늦춘다' },
    stoneFlurry:  { name: '돌발 연격',  type: 'earth', pow: 22, cost: 5,  kind: 'phys', hits: 2, desc: '돌조각을 두 번 내리친다' },
    rootDraw:     { name: '뿌리 물내기',type: 'earth', pow: 0,  cost: 7,  kind: 'heal', heal: 0.19, desc: '뿌리로 물을 끌어올린다' },
    batSwarm:     { name: '박쥐떼 습격',type: 'earth', pow: 20, cost: 6,  kind: 'phys', hits: 2, desc: '박쥐떼가 몰려와 두 번 문다' },
    owlHammer:    { name: '돌부리 내리치기', type: 'earth', pow: 52, cost: 8, kind: 'mag', desc: '돌부리로 머리를 내리친다' },
    mountainFist: { name: '산을 든 주먹',type: 'earth', pow: 64, cost: 12, kind: 'phys', desc: '산을 들어 그대로 내려친다' },
    // ── 바람 (V) ──
    cottonCushion:{ name: '솜 방석',    type: 'wind',  pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '솜 방석을 깐다, 방어 +30% (3턴)' },
    spinCombo:    { name: '회전 연격',  type: 'wind',  pow: 21, cost: 5,  kind: 'phys', hits: 2, desc: '바람개비처럼 돌며 두 번 친다' },
    swallowDive:  { name: '제비 강습',  type: 'wind',  pow: 42, cost: 0,  kind: 'phys', desc: '제비처럼 곧장 내리꽂힌다' },
    kiteTangle:   { name: '연줄 휘감기',type: 'wind',  pow: 16, cost: 5,  kind: 'status', status: 'bind', chance: 0.6, desc: '연줄로 칭칭 감아 묶는다' },
    whirlGrab:    { name: '회오리 붙잡기', type: 'wind', pow: 20, cost: 6, kind: 'status', status: 'bind', chance: 0.6, desc: '회오리로 붙잡아 둔다' },
    glideCombo:   { name: '활공 연타',  type: 'wind',  pow: 20, cost: 5,  kind: 'phys', hits: 2, desc: '활공하며 두 번 찬다' },
    breathIn:     { name: '숨 불어넣기',type: 'wind',  pow: 0,  cost: 8,  kind: 'heal', heal: 0.23, desc: '숨을 불어넣어 부풀게 하고 낫게 한다' },
    skyStoop:     { name: '급강하',     type: 'wind',  pow: 54, cost: 8,  kind: 'phys', desc: '하늘에서 곧장 내리친다' },
    wingFlutter:  { name: '날갯바람 혼란', type: 'wind', pow: 14, cost: 6, kind: 'status', status: 'bind', chance: 0.55, desc: '날갯바람으로 정신을 어지럽힌다' },
    stormSpear:   { name: '폭풍의 창',  type: 'wind',  pow: 62, cost: 12, kind: 'mag', desc: '폭풍을 창처럼 던진다' },
    // ── 번개 (L) ──
    staticBeat:   { name: '찌릿 연타',  type: 'bolt',  pow: 20, cost: 4,  kind: 'phys', hits: 2, desc: '정전기를 묻혀 두 번 때린다' },
    shockDischarge:{ name: '감전 방전', type: 'bolt',  pow: 24, cost: 7,  kind: 'status', status: 'bind', chance: 0.55, desc: '전류를 흘려 몸을 굳힌다' },
    chargeShare:  { name: '충전 나눔',  type: 'bolt',  pow: 0,  cost: 8,  kind: 'heal', heal: 0.22, desc: '전기를 나눠 상처를 덮는다' },
    thunderCharge:{ name: '뇌명 돌진',  type: 'bolt',  pow: 44, cost: 0,  kind: 'phys', desc: '천둥 소리를 내며 돌진한다' },
    sparkCombo:   { name: '스파크 연격',type: 'bolt',  pow: 21, cost: 5,  kind: 'phys', hits: 2, desc: '불꽃을 튀기며 두 번 할퀸다' },
    pincerBolt:   { name: '집게 방전',  type: 'bolt',  pow: 50, cost: 8,  kind: 'mag', desc: '집게로 잡고 그대로 방전한다' },
    woolSpark:    { name: '뭉치면 찌릿',type: 'bolt',  pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '털을 뭉쳐 방패로 만든다, 방어 +30%' },
    flashDaze:    { name: '섬광 눈부심',type: 'bolt',  pow: 14, cost: 5,  kind: 'status', status: 'bind', chance: 0.55, desc: '전구를 터뜨려 눈을 멀게 한다' },
    thunderDrum:  { name: '우레 고동',  type: 'bolt',  pow: 46, cost: 8,  kind: 'mag', desc: '북을 쳐 우레를 부른다' },
    judgementBolt:{ name: '뇌정의 일격',type: 'bolt',  pow: 66, cost: 12, kind: 'mag', desc: '하늘에서 벼락을 한 줄로 내린다' }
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
    },

    // ── v3: 풀·불·물 1단계 23종 (2·3단계는 후속 작업) ────────────
    G02: {
      no: 'G-02', type: 'grass', role: 'vanguard', fruit: '도토리', stages: 1,
      names: ['이끼곰'],
      specialty: '수풀 덮치기', trait: '피해를 받을 때마다 공격 +5% (최대 3회)',
      dex: ['이끼가 수염처럼 자란 곰. 바위에 앉아 있으면 돌인지 곰인지 모른다.'],
      img: ['assets/dex/g02_1.png'],
      skills: [['tackle', 'bushPounce']]
    },
    G05: {
      no: 'G-05', type: 'grass', role: 'healer', fruit: '도토리', stages: 1,
      names: ['꽃봉오리'],
      specialty: '꽃잎 가호', trait: '회복 기술을 쓸 때 아군 전체 HP 3% 추가 회복',
      dex: ['아직 꽃잎을 다 펼치지 못한 봉오리 요정. 위험하면 꽃잎 갑옷을 닫아 버린다.'],
      img: ['assets/dex/g05_1.png'],
      skills: [['seedShot', 'petalGuard']]
    },
    G06: {
      no: 'G-06', type: 'grass', role: 'vanguard', fruit: '도토리', stages: 1,
      names: ['아기사슴'],
      specialty: '뿔 돌진', trait: '처음 마주친 적에게 첫 타격 위력 +25%',
      dex: ['뿔에 새순이 돋는 아기사슴. 오늘따라 뿔이 간지러운지 자꾸 머리를 흔든다.'],
      img: ['assets/dex/g06_1.png'],
      skills: [['tackle', 'hornRush']]
    },
    G08: {
      no: 'G-08', type: 'grass', role: 'bulwark', fruit: '도토리', stages: 1,
      names: ['잎늘보'],
      specialty: '느림보 방벽', trait: '방어 기술을 쓴 다음 턴 받는 피해 -15%',
      dex: ['하루 스무 시간을 자는 나무늘보. 잠결에도 곁에 있는 이를 꼭 붙들고 있다.'],
      img: ['assets/dex/g08_1.png'],
      skills: [['slowGuard', 'tackle']]
    },
    G09: {
      no: 'G-09', type: 'grass', role: 'burst', fruit: '도토리', stages: 1,
      names: ['가시콩'],
      specialty: '철가시 발사', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['가시가 철처럼 단단한 고슴도치. 다정하게 안으려다 손을 다치기 일쑤다.'],
      img: ['assets/dex/g09_1.png'],
      skills: [['spineShot', 'leafcut']]
    },
    F02: {
      no: 'F-02', type: 'fire', role: 'combo', fruit: '매운고추', stages: 1,
      names: ['잿구리'],
      specialty: '잿불 연격', trait: '두 번째 공격마다 잿불이 터져 추가 피해 4',
      dex: ['재를 휘날리며 도망다니는 장난꾸러기. 발자국이 잿가루로 남아 금방 들킨다.'],
      img: ['assets/dex/f02_1.png'],
      skills: [['emberRush', 'ashCombo']]
    },
    F03: {
      no: 'F-03', type: 'fire', role: 'healer', fruit: '매운고추', stages: 1,
      names: ['촛방울'],
      specialty: '촛농 봉합', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['녹았다 굳었다를 반복하는 촛농 정령. 다정한 말을 들으면 몸이 살짝 녹는다.'],
      img: ['assets/dex/f03_1.png'],
      skills: [['waxMend', 'emberRush']]
    },
    F04: {
      no: 'F-04', type: 'fire', role: 'bulwark', fruit: '매운고추', stages: 1,
      names: ['자갈불'],
      specialty: '용암 장갑', trait: '불 속성 기술을 받으면 피해 -20%',
      dex: ['식은 용암 덩어리가 툭툭 걷는다. 앉은 자리만 조용히 따뜻해진다.'],
      img: ['assets/dex/f04_1.png'],
      skills: [['lavaArmor', 'emberRush']]
    },
    F05: {
      no: 'F-05', type: 'fire', role: 'burst', fruit: '매운고추', stages: 1,
      names: ['불씨알'],
      specialty: '부화 폭염', trait: '전투 시작 후 2턴간 위력 +20%',
      dex: ['아직 껍질 속 불씨인 병아리. 부화하면 불꽃이 된다고 한다.'],
      img: ['assets/dex/f05_1.png'],
      skills: [['emberRush', 'hatchBlaze']]
    },
    F06: {
      no: 'F-06', type: 'fire', role: 'vanguard', fruit: '매운고추', stages: 1,
      names: ['화롯냥'],
      specialty: '화덕 덤벼들기', trait: '적을 처음 공격할 때 선제 피해 +15%',
      dex: ['화덕 속에서 잠드는 고양이. 밖에 나오면 발끝이 늘 따뜻하다.'],
      img: ['assets/dex/f06_1.png'],
      skills: [['hearthRush', 'emberRush']]
    },
    F07: {
      no: 'F-07', type: 'fire', role: 'disruptor', fruit: '매운고추', stages: 1,
      names: ['딱총불레'],
      specialty: '딱총 소란', trait: '놀란 적에게 20% 확률로 화상 추가',
      dex: ['놀라면 딱 하고 터지는 벌레. 숲에서 제일 잘 놀라면서 제일 시끄럽다.'],
      img: ['assets/dex/f07_1.png'],
      skills: [['popBang', 'emberRush']]
    },
    F08: {
      no: 'F-08', type: 'fire', role: 'bulwark', fruit: '매운고추', stages: 1,
      names: ['온돌개구리'],
      specialty: '온돌 방벽', trait: '턴 종료 시 HP 3% 회복',
      dex: ['배에 따뜻한 돌을 깐 두꺼비. 겨울잠 자는 이를 엉덩이로 덥혀 준다.'],
      img: ['assets/dex/f08_1.png'],
      skills: [['ondolWall', 'emberRush']]
    },
    F09: {
      no: 'F-09', type: 'fire', role: 'combo', fruit: '매운고추', stages: 1,
      names: ['잿멍이'],
      specialty: '재밭 물어뜯기', trait: '물리 기술을 2회 연속 쓰면 위력 +12%',
      dex: ['재밭을 파헤치는 강아지. 코끝이 늘 새까맣다.'],
      img: ['assets/dex/f09_1.png'],
      skills: [['ashBite', 'emberRush']]
    },
    F10: {
      no: 'F-10', type: 'fire', role: 'burst', fruit: '매운고추', stages: 1,
      names: ['잔불이'],
      specialty: '화산의 노여움', trait: 'HP가 낮을수록 불 위력 상승 (최대 +25%)',
      dex: ['화산의 옛 화로에 남은 잔불. 지팡이를 짚고 골짜기를 천천히 걷는다.'],
      img: ['assets/dex/f10_1.png'],
      skills: [['volcanoWrath', 'emberRush']],
      guardian: true
    },
    W02: {
      no: 'W-02', type: 'water', role: 'bulwark', fruit: '물열매', stages: 1,
      names: ['조개똑'],
      specialty: '진주 껍질', trait: '방어 중 받은 피해의 10%를 기력으로 돌려받는다',
      dex: ['입을 열면 진주가 톡 떨어지는 조개. 떨어진 진주는 아무에게나 주지 않는다.'],
      img: ['assets/dex/w02_1.png'],
      skills: [['pearlShell', 'splash']]
    },
    W03: {
      no: 'W-03', type: 'water', role: 'vanguard', fruit: '물열매', stages: 1,
      names: ['물개콩'],
      specialty: '파도 돌격', trait: '전투 첫 턴 기력 +5',
      dex: ['파도 타기 선수인 물개. 파도가 없으면 혼자 몸으로 만든다.'],
      img: ['assets/dex/w03_1.png'],
      skills: [['waveRush', 'splash']]
    },
    W04: {
      no: 'W-04', type: 'water', role: 'disruptor', fruit: '물열매', stages: 1,
      names: ['촉수콩'],
      specialty: '먹물 소란', trait: '상태이상을 건 적의 방어 -10%',
      dex: ['발 여덟 개로 뭐든 집어 드는 꼬마 문어. 인사인지 붙잡는 건지 모르겠다.'],
      img: ['assets/dex/w04_1.png'],
      skills: [['inkTrouble', 'splash']]
    },
    W05: {
      no: 'W-05', type: 'water', role: 'disruptor', fruit: '물열매', stages: 1,
      names: ['말랑 해파리'],
      specialty: '달빛 마비', trait: '상태이상 지속 +1턴',
      dex: ['밤에만 빛나는 해파리. 달빛을 받으면 종 모양 몸이 은은하게 빛난다.'],
      img: ['assets/dex/w05_1.png'],
      skills: [['moonPalsy', 'splash']]
    },
    W06: {
      no: 'W-06', type: 'water', role: 'combo', fruit: '물열매', stages: 1,
      names: ['물장구 오리'],
      specialty: '물장구 연타', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['물장구의 달인인 청둥오리. 물소리만 나도 어디선가 나타난다.'],
      img: ['assets/dex/w06_1.png'],
      skills: [['paddleCombo', 'splash']]
    },
    W07: {
      no: 'W-07', type: 'water', role: 'bulwark', fruit: '물열매', stages: 1,
      names: ['우산 두꺼비'],
      specialty: '우산 방벽', trait: '물 속성 공격을 받으면 피해 -20%',
      dex: ['우산을 쓰고 다니는 두꺼비. 비가 오는 날이 제일 신난다.'],
      img: ['assets/dex/w07_1.png'],
      skills: [['umbrellaWall', 'splash']]
    },
    W08: {
      no: 'W-08', type: 'water', role: 'burst', fruit: '물열매', stages: 1,
      names: ['미꾸리'],
      specialty: '승천 물기둥', trait: '기력이 가득할 때 위력 +15%',
      dex: ['물길을 따라 용이 된다는 비단잉어. 아직은 미꾸리처럼 부지런하다.'],
      img: ['assets/dex/w08_1.png'],
      skills: [['risePillar', 'splash']]
    },
    W09: {
      no: 'W-09', type: 'water', role: 'burst', fruit: '물열매', stages: 1,
      names: ['훌쩍이'],
      specialty: '폭포 눈물', trait: '적이 상태이상일 때 위력 +20%',
      dex: ['슬픔을 먹고 자라는 눈물 요정. 위로받으면 눈물이 반짝반짝 빛난다.'],
      img: ['assets/dex/w09_1.png'],
      skills: [['fallTears', 'splash']]
    },
    W10: {
      no: 'W-10', type: 'water', role: 'bulwark', fruit: '물열매', stages: 1,
      names: ['물보라'],
      specialty: '바다의 품', trait: '파티가 2마리 이상일 때 방어 +10%',
      dex: ['바다의 고대 어미의 첫 모습. 물보라가 뭉쳐 아기처럼 굴러다닌다.'],
      img: ['assets/dex/w10_1.png'],
      skills: [['seaEmbrace', 'splash']],
      guardian: true
    },

    // ── v3: 땅(E) 10계열 1단계 ────────────────────────────────
    E01: {
      no: 'E-01', type: 'earth', role: 'vanguard', fruit: '흙열매', stages: 1,
      names: ['땅콩두더지'],
      specialty: '땅콩 파기', trait: '전투 첫 턴 공격 위력 +15%',
      dex: ['땅콩을 캐서 볼주머니에 넣고 다니는 두더지. 한 번 캐면 세 개는 넣어 둔다.'],
      img: ['assets/dex/e01_1.png'],
      skills: [['peanutDig', 'stoneFlurry']]
    },
    E02: {
      no: 'E-02', type: 'earth', role: 'bulwark', fruit: '흙열매', stages: 1,
      names: ['흙덩이'],
      specialty: '벽돌 몸', trait: '방어 기술을 쓴 턴에 받는 피해 -20%',
      dex: ['마을 담벼락에서 톡 떨어져 나온 흙 벽돌. 아직 이가 나지 않아 이빨로는 못 문다.'],
      img: ['assets/dex/e02_1.png'],
      skills: [['brickGuard', 'peanutDig']]
    },
    E03: {
      no: 'E-03', type: 'earth', role: 'disruptor', fruit: '흙열매', stages: 1,
      names: ['모래알'],
      specialty: '모래 뿌리기', trait: '상태이상을 건 적의 민첩 -10%',
      dex: ['모래 속에서 눈만 빼꼼 내미는 두꺼비. 밟히기 전에 먼저 웃어 보인다.'],
      img: ['assets/dex/e03_1.png'],
      skills: [['sandScatter', 'peanutDig']]
    },
    E04: {
      no: 'E-04', type: 'earth', role: 'healer', fruit: '흙열매', stages: 1,
      names: ['수정알'],
      specialty: '수정 광채', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['등껍질에 수정이 자라는 거북. 수정이 반짝이면 기분이 좋다는 뜻이다.'],
      img: ['assets/dex/e04_1.png'],
      skills: [['crystalShine', 'peanutDig']]
    },
    E05: {
      no: 'E-05', type: 'earth', role: 'disruptor', fruit: '흙열매', stages: 1,
      names: ['꿈틀이'],
      specialty: '진흙 묻히기', trait: '상태이상 지속 +1턴',
      dex: ['비가 오면 길게 나오는 흙지렁이. 몸을 한 번 꿈틀하면 비가 그친다는 말이 있다.'],
      img: ['assets/dex/e05_1.png'],
      skills: [['mudCling', 'peanutDig']]
    },
    E06: {
      no: 'E-06', type: 'earth', role: 'combo', fruit: '흙열매', stages: 1,
      names: ['돌냥'],
      specialty: '돌발 연격', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['돌 조각인 줄 알았는데 움직이는 고양이. 무릎에 올라오면 꽤 무겁다.'],
      img: ['assets/dex/e06_1.png'],
      skills: [['stoneFlurry', 'peanutDig']]
    },
    E07: {
      no: 'E-07', type: 'earth', role: 'healer', fruit: '흙열매', stages: 1,
      names: ['뿌리콩'],
      specialty: '뿌리 물내기', trait: '턴 종료 시 HP 3% 회복',
      dex: ['뿌리로 물을 찾아내는 정령. 목이 마른 친구를 만나면 먼저 뛰어간다.'],
      img: ['assets/dex/e07_1.png'],
      skills: [['rootDraw', 'peanutDig']]
    },
    E08: {
      no: 'E-08', type: 'earth', role: 'combo', fruit: '흙열매', stages: 1,
      names: ['동굴박쥐'],
      specialty: '박쥐떼 습격', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['광산 등불을 훔쳐 가는 박쥐. 사실은 자기 등불이 하나 필요했을 뿐이다.'],
      img: ['assets/dex/e08_1.png'],
      skills: [['batSwarm', 'peanutDig']]
    },
    E09: {
      no: 'E-09', type: 'earth', role: 'burst', fruit: '흙열매', stages: 1,
      names: ['돌부엉이'],
      specialty: '돌부리 내리치기', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['광부들의 길잡이 부엉이. 고개는 잘 안 돌아가지만 마음은 잘 돌아간다.'],
      img: ['assets/dex/e09_1.png'],
      skills: [['owlHammer', 'peanutDig']]
    },
    E10: {
      no: 'E-10', type: 'earth', role: 'vanguard', fruit: '흙열매', stages: 1,
      names: ['고인돌콩'],
      specialty: '산을 든 주먹', trait: '방어가 높은 적에게 주는 피해 +10%',
      dex: ['광산 밑에 잠든 옛 거인의 아기. 돌탁자 모자를 쓰고 느릿느릿 걷는다.'],
      img: ['assets/dex/e10_1.png'],
      skills: [['mountainFist', 'brickGuard']],
      guardian: true
    },
    // ── v3: 바람(V) 10계열 1단계 ───────────────────────────────
    V01: {
      no: 'V-01', type: 'wind', role: 'bulwark', fruit: '솜열매', stages: 1,
      names: ['솜뭉치'],
      specialty: '솜 방석', trait: '교체로 나온 1턴 받는 피해 -20%',
      dex: ['솜사탕처럼 몽글몽글한 양. 한 번 안으면 하루 종일 기분이 좋다.'],
      img: ['assets/dex/a01_1.png'],
      skills: [['cottonCushion', 'spinCombo']]
    },
    V02: {
      no: 'V-02', type: 'wind', role: 'combo', fruit: '솜열매', stages: 1,
      names: ['바람개비콩'],
      specialty: '회전 연격', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['등에 바람개비가 달린 정령. 한 번 돌기 시작하면 좀처럼 멈추지 않는다.'],
      img: ['assets/dex/a02_1.png'],
      skills: [['spinCombo', 'swallowDive']]
    },
    V03: {
      no: 'V-03', type: 'wind', role: 'vanguard', fruit: '솜열매', stages: 1,
      names: ['아기제비'],
      specialty: '제비 강습', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['봄을 물고 오는 아기 제비. 어디서든 꼭 우리 집 처마를 찾아온다.'],
      img: ['assets/dex/a03_1.png'],
      skills: [['swallowDive', 'glideCombo']]
    },
    V04: {
      no: 'V-04', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 1,
      names: ['종이연'],
      specialty: '연줄 휘감기', trait: '적이 교체할 때 혼란 30%',
      dex: ['실이 끊기면 하늘 끝까지 가 버리는 종이연. 오늘은 아직 줄이 붙어 있다.'],
      img: ['assets/dex/a04_1.png'],
      skills: [['kiteTangle', 'skyStoop']]
    },
    V05: {
      no: 'V-05', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 1,
      names: ['몽글이'],
      specialty: '회오리 붙잡기', trait: '상태이상을 건 적의 방어 -10%',
      dex: ['작은 소용돌이 정령. 하품을 하면 곁에 있던 낙엽이 빙글 돈다.'],
      img: ['assets/dex/a05_1.png'],
      skills: [['whirlGrab', 'spinCombo']]
    },
    V06: {
      no: 'V-06', type: 'wind', role: 'combo', fruit: '솜열매', stages: 1,
      names: ['날개콩'],
      specialty: '활공 연타', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['막을 펼쳐 활공하는 날다람쥐. 착지가 서툴러서 늘 굴러 도착한다.'],
      img: ['assets/dex/a06_1.png'],
      skills: [['glideCombo', 'skyStoop']]
    },
    V07: {
      no: 'V-07', type: 'wind', role: 'healer', fruit: '솜열매', stages: 1,
      names: ['풍선콩'],
      specialty: '숨 불어넣기', trait: '회복 기술 사용 시 아군 전체 HP 3% 추가 회복',
      dex: ['놓치면 하늘 끝까지 올라가는 풍선 정령. 줄은 꼭 두 손으로 잡아 두자.'],
      img: ['assets/dex/a07_1.png'],
      skills: [['breathIn', 'cottonCushion']]
    },
    V08: {
      no: 'V-08', type: 'wind', role: 'burst', fruit: '솜열매', stages: 1,
      names: ['솜깃 매'],
      specialty: '급강하', trait: '기력이 가득할 때 위력 +15%',
      dex: ['솜 같은 깃에 날카로운 눈. 부드러운 척하다가 정확히 내리찍는다.'],
      img: ['assets/dex/a08_1.png'],
      skills: [['skyStoop', 'swallowDive']]
    },
    V09: {
      no: 'V-09', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 1,
      names: ['팔랑이'],
      specialty: '날갯바람 혼란', trait: '상태이상 지속 +1턴',
      dex: ['날갯짓마다 바람이 일어나는 나비. 한 번 팔랑이면 꽃이 다 흔들린다.'],
      img: ['assets/dex/a09_1.png'],
      skills: [['wingFlutter', 'spinCombo']]
    },
    V10: {
      no: 'V-10', type: 'wind', role: 'burst', fruit: '솜열매', stages: 1,
      names: ['산들바람'],
      specialty: '폭풍의 창', trait: 'HP가 낮을수록 바람 위력 상승 (최대 +25%)',
      dex: ['하늘을 감싼 거대한 바람의 눈의 아기. 아직은 산들바람 정도만 분다.'],
      img: ['assets/dex/a10_1.png'],
      skills: [['stormSpear', 'breathIn']],
      guardian: true
    },
    // ── v3: 번개(L) 10계열 1단계 ───────────────────────────────
    L01: {
      no: 'L-01', type: 'bolt', role: 'combo', fruit: '찌릿열매', stages: 1,
      names: ['찌릿이'],
      specialty: '찌릿 연타', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['볼주머니에 전기를 저장하는 다람쥐. 인사하려다 손끝이 자꾸 찌릿하다.'],
      img: ['assets/dex/t01_1.png'],
      skills: [['staticBeat', 'sparkCombo']]
    },
    L02: {
      no: 'L-02', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 1,
      names: ['전지 구슬'],
      specialty: '감전 방전', trait: '기력이 가득할 때 위력 +15%',
      dex: ['물 밖에서도 감전되는 장어의 아기. 둥글게 말면 건전지처럼 딱 맞는다.'],
      img: ['assets/dex/t02_1.png'],
      skills: [['shockDischarge', 'thunderDrum']]
    },
    L03: {
      no: 'L-03', type: 'bolt', role: 'healer', fruit: '찌릿열매', stages: 1,
      names: ['건전지콩'],
      specialty: '충전 나눔', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['다 쓰면 방전돼 눕는 축전 정령. 충전해 주면 하루 만에 다시 선다.'],
      img: ['assets/dex/t03_1.png'],
      skills: [['chargeShare', 'staticBeat']]
    },
    L04: {
      no: 'L-04', type: 'bolt', role: 'vanguard', fruit: '찌릿열매', stages: 1,
      names: ['구름병아리'],
      specialty: '뇌명 돌진', trait: '전투 첫 턴 기력 +5',
      dex: ['울면 그 자리에 벼락이 떨어지는 천둥 닭의 아기. 아직 목소리가 작다.'],
      img: ['assets/dex/t04_1.png'],
      skills: [['thunderCharge', 'staticBeat']]
    },
    L05: {
      no: 'L-05', type: 'bolt', role: 'combo', fruit: '찌릿열매', stages: 1,
      names: ['스파크냥'],
      specialty: '스파크 연격', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['털이 곤두서면 위험한 고양이. 기분이 좋아도 털은 자꾸 서 버린다.'],
      img: ['assets/dex/t05_1.png'],
      skills: [['sparkCombo', 'thunderCharge']]
    },
    L06: {
      no: 'L-06', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 1,
      names: ['찌릿벌레'],
      specialty: '집게 방전', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['집게에 전류가 흐르는 사슴벌레. 나무를 집을 때도 손이 찌릿하다.'],
      img: ['assets/dex/t06_1.png'],
      skills: [['pincerBolt', 'thunderCharge']]
    },
    L07: {
      no: 'L-07', type: 'bolt', role: 'bulwark', fruit: '찌릿열매', stages: 1,
      names: ['보송이'],
      specialty: '뭉치면 찌릿', trait: '물리 기술을 받으면 피해 -15%',
      dex: ['털을 쓰다듬으면 찌릿한 정전기 양. 그 찌릿함은 쓰다듬은 사람만 안다.'],
      img: ['assets/dex/t07_1.png'],
      skills: [['woolSpark', 'staticBeat']]
    },
    L08: {
      no: 'L-08', type: 'bolt', role: 'disruptor', fruit: '찌릿열매', stages: 1,
      names: ['전구콩'],
      specialty: '섬광 눈부심', trait: '상태이상을 건 직후 그 적의 민첩 -10%',
      dex: ['밤길을 밝혀 주는 전등 정령. 졸리면 빛이 자꾸 깜빡거린다.'],
      img: ['assets/dex/t08_1.png'],
      skills: [['flashDaze', 'chargeShare']]
    },
    L09: {
      no: 'L-09', type: 'bolt', role: 'disruptor', fruit: '찌릿열매', stages: 1,
      names: ['둥둥이'],
      specialty: '우레 고동', trait: '상태이상 지속 +1턴',
      dex: ['두드리면 우레가 오는 천둥북 정령. 지금은 아주 작게 둥둥거린다.'],
      img: ['assets/dex/t09_1.png'],
      skills: [['thunderDrum', 'flashDaze']]
    },
    L10: {
      no: 'L-10', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 1,
      names: ['찌릿 도마뱀'],
      specialty: '뇌정의 일격', trait: 'HP가 낮을수록 번개 위력 상승 (최대 +25%)',
      dex: ['협곡을 감싼 번개 용의 아기. 꼬리를 흔들면 협곡이 잠깐 반짝인다.'],
      img: ['assets/dex/t10_1.png'],
      skills: [['judgementBolt', 'shockDischarge']],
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
  function stagesOf(line) {
    const L = LINES[line];
    if (!L || !L.names) return 0;
    return L.stages || L.names.length;
  }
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
    species, speciesId, statTotal, stagesOf
  };
})(window);
