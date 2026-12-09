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
    judgementBolt:{ name: '뇌정의 일격',type: 'bolt',  pow: 66, cost: 12, kind: 'mag', desc: '하늘에서 벼락을 한 줄로 내린다' },
    // ── v5: 얼음(I)·독(P)·빛(H)·어둠(D) 40계열 1단계 전용 ──
    snowballBody:   { name: '눈뭉치 몸', type: 'ice', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '눈을 뭉쳐 몸을 감싼다, 방어 +30% (3턴)' },
    waddleRush:     { name: '뒤뚱 돌진', type: 'ice', pow: 44, cost: 3,  kind: 'phys', desc: '뒤뚱뒤뚱 들이받는다' },
    snowAmbush:     { name: '눈 속 연격', type: 'ice', pow: 23, cost: 5,  kind: 'phys', hits: 2, desc: '눈 속에서 튀어나와 두 번 할퀸다' },
    iceFishSmash:   { name: '얼음 낚시 강타', type: 'ice', pow: 54, cost: 8,  kind: 'phys', desc: '앞발로 얼음을 내리친다' },
    icicleDrop:     { name: '고드름 낙하', type: 'ice', pow: 52, cost: 8,  kind: 'mag', desc: '머리 위로 고드름을 떨어뜨린다' },
    snowBurrow:     { name: '눈굴 연타', type: 'ice', pow: 22, cost: 4,  kind: 'phys', hits: 2, desc: '눈굴에서 나와 잇달아 찬다' },
    coldCompress:   { name: '얼음물 냉찜질', type: 'ice', pow: 0,  cost: 7,  kind: 'heal', heal: 0.24, desc: '차가운 물로 상처를 식힌다' },
    snowPetalFlurry: { name: '눈꽃 뿌리기', type: 'ice', pow: 18, cost: 6,  kind: 'status', status: 'bind', chance: 0.6, desc: '눈꽃을 뿌려 시야를 가린다' },
    furWarmth:      { name: '털 속 온기', type: 'ice', pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '털에 온기를 모아 버틴다, 방어 +35% (3턴)' },
    blizzardCrown:  { name: '눈보라 왕관', type: 'ice', pow: 24, cost: 8,  kind: 'status', status: 'bind', chance: 0.65, desc: '왕관에서 눈보라가 쏟아진다' },
    poisonRush:     { name: '독 돌진', type: 'poison', pow: 42, cost: 3,  kind: 'phys', status: 'poison', chance: 0.35, desc: '독을 흘리며 들이받는다' },
    venomFang:      { name: '맹독 이빨', type: 'poison', pow: 30, cost: 6,  kind: 'phys', status: 'poison', chance: 0.6, desc: '맹독을 묻힌 이빨로 문다' },
    pincerBash:     { name: '집게 강타', type: 'poison', pow: 52, cost: 8,  kind: 'phys', desc: '큰 집게로 내리친다' },
    webTrap:        { name: '거미줄 덫', type: 'poison', pow: 16, cost: 6,  kind: 'status', status: 'bind', chance: 0.65, desc: '거미줄로 발을 묶는다' },
    mildMold:       { name: '약곰팡이', type: 'poison', pow: 0,  cost: 7,  kind: 'heal', heal: 0.22, desc: '곰팡이 약을 발라 상처를 덮는다' },
    bloodSip:       { name: '흡혈 연타', type: 'poison', pow: 20, cost: 4,  kind: 'phys', hits: 2, desc: '앵앵거리며 두 번 빨아댄다' },
    toxicPollen:    { name: '독꽃가루', type: 'poison', pow: 14, cost: 5,  kind: 'status', status: 'poison', chance: 0.7, desc: '독꽃가루를 흩뿌린다' },
    hundredLegs:    { name: '백발 연격', type: 'poison', pow: 19, cost: 5,  kind: 'phys', hits: 2, desc: '백 개의 발로 잇달아 찬다' },
    spikePuff:      { name: '가시 부풀리기', type: 'poison', pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '가시를 세워 부풀어 오른다, 방어 +35% (3턴)' },
    swampMud:       { name: '늪의 진흙', type: 'poison', pow: 10, cost: 5,  kind: 'status', status: 'bind', chance: 0.5, desc: '늪 진흙을 끌어와 발을 붙인다' },
    fireflyFlurry:  { name: '반딧불 연타', type: 'light', pow: 22, cost: 4,  kind: 'phys', hits: 2, desc: '등불을 흔들며 두 번 부딪친다' },
    lightFeather:   { name: '빛깃 회복', type: 'light', pow: 0,  cost: 7,  kind: 'heal', heal: 0.25, desc: '빛깃을 덮어 상처를 감싼다' },
    sunflowerShield: { name: '해바라기 방패', type: 'light', pow: 0,  cost: 6,  kind: 'buff', buff: 'def', desc: '꽃판을 펼쳐 막는다, 방어 +35% (3턴)' },
    sunbeamRush:    { name: '햇빛 돌진', type: 'light', pow: 45, cost: 3,  kind: 'phys', desc: '햇빛을 두르고 돌진한다' },
    prismBeam:      { name: '프리즘 굴절광', type: 'light', pow: 55, cost: 9,  kind: 'mag', desc: '무지개 빛을 한 줄기로 쏜다' },
    healingHorn:    { name: '치유의 뿔', type: 'light', pow: 0,  cost: 8,  kind: 'heal', heal: 0.26, desc: '뿔에 맺힌 빛을 나눠 준다' },
    starDust:       { name: '별가루 눈부심', type: 'light', pow: 16, cost: 6,  kind: 'status', status: 'bind', chance: 0.6, desc: '별가루를 뿌려 눈을 멀게 한다' },
    waveWing:       { name: '물결 날갯짓', type: 'light', pow: 22, cost: 4,  kind: 'phys', hits: 2, desc: '날개로 물결을 두 번 친다' },
    hornBlast:      { name: '나팔 굉음', type: 'light', pow: 34, cost: 7,  kind: 'mag', status: 'bind', chance: 0.5, desc: '나팔 소리로 빛을 터뜨린다' },
    mirrorDevour:   { name: '빛을 삼킨 거울', type: 'light', pow: 28, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '빛을 빨아들여 시야를 앗는다' },
    shadowFlurry:   { name: '그림자 연격', type: 'dark', pow: 22, cost: 4,  kind: 'phys', hits: 2, desc: '그림자에서 나와 두 번 할퀸다' },
    nightRaid:      { name: '밤하늘 강습', type: 'dark', pow: 46, cost: 4,  kind: 'phys', desc: '밤하늘에서 급강하한다' },
    shinySnatch:    { name: '반짝이 훔치기', type: 'dark', pow: 18, cost: 6,  kind: 'status', status: 'bind', chance: 0.6, desc: '반짝이를 훔쳐 눈을 돌린다' },
    moonNap:        { name: '달빛 잠', type: 'dark', pow: 0,  cost: 7,  kind: 'heal', heal: 0.25, desc: '달빛 아래에서 잠깐 쉰다' },
    hexCurse:       { name: '저주 걸기', type: 'dark', pow: 20, cost: 6,  kind: 'status', status: 'poison', chance: 0.55, desc: '인형에 바늘을 꽂아 저주를 건다' },
    packHunt:       { name: '무리 사냥', type: 'dark', pow: 24, cost: 5,  kind: 'phys', hits: 2, desc: '무리와 함께 두 번 물어뜯는다' },
    scytheSlash:    { name: '낫 베기', type: 'dark', pow: 56, cost: 9,  kind: 'phys', desc: '작은 낫으로 크게 벤다' },
    shadowBite:     { name: '그림자 물기', type: 'dark', pow: 21, cost: 4,  kind: 'phys', hits: 2, desc: '그림자 사이로 두 번 물어뜯는다' },
    mistVeil:       { name: '안개 장막', type: 'dark', pow: 0,  cost: 5,  kind: 'buff', buff: 'def', desc: '안개를 드리워 모습을 감춘다, 방어 +35% (3턴)' },
    moonEaterFang:  { name: '달을 삼킨 이빨', type: 'dark', pow: 62, cost: 10, kind: 'phys', desc: '달을 삼킬 만큼 크게 입을 벌린다' },
    // 2·3단계 진화 기술 — 풀
    mossSlam:      { name: '수풀 강타',   type: 'grass', pow: 56, cost: 8,  kind: 'phys', desc: '이끼로 뒤덮은 앞발을 크게 내리친다' },
    timberCrush:   { name: '고목 분쇄',   type: 'grass', pow: 84, cost: 13, kind: 'phys', desc: '등에 진 고목을 통째로 내리찍는다' },
    bloomGrace:    { name: '만개 가호',   type: 'grass', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '꽃잎에 감싸 HP 30% 회복' },
    hundredBloom:  { name: '백화 치유진', type: 'grass', pow: 0,  cost: 14, kind: 'heal', heal: 0.38, desc: '백 송이 꽃이 함께 피어 HP 38% 회복' },
    hornGore:      { name: '뿔 조아치기', type: 'grass', pow: 58, cost: 8,  kind: 'phys', desc: '새순 돋은 뿔로 세게 받아 올린다' },
    forestCharge:  { name: '숲뿔 돌격',   type: 'grass', pow: 88, cost: 13, kind: 'phys', desc: '뿔 위의 나무까지 밀고 달려든다' },
    barkWall:      { name: '나무껍질 방벽',type: 'grass', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '껍질을 겹쳐 방어 +40% (3턴)' },
    primordialWall:{ name: '태고 방벽',   type: 'grass', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '태고의 나무 껍질로 방어 +50% (3턴)' },
    spineVolley:   { name: '철가시 연사', type: 'grass', pow: 34, cost: 8,  kind: 'phys', hits: 2, desc: '단단한 가시를 두 번 연달아 쏜다' },
    ironSpikeStorm:{ name: '철가시 폭풍', type: 'grass', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '철가시를 폭풍처럼 두 번 퍼붓는다' },
    // 2·3단계 진화 기술 — 불
    ashTail:       { name: '재꼬리 휘두르기', type: 'fire', pow: 54, cost: 8, kind: 'phys', desc: '재깃털 꼬리를 채찍처럼 휘두른다' },
    nineTailBlaze: { name: '구미호 화염', type: 'fire', pow: 90, cost: 14, kind: 'mag', desc: '아홉 꼬리에서 불꽃을 한꺼번에 뿜는다' },
    waxWrap:       { name: '촛농 붕대',   type: 'fire', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '따뜻한 촛농으로 상처를 덮어 HP 30% 회복' },
    beaconLight:   { name: '등대 불빛',   type: 'fire', pow: 0,  cost: 14, kind: 'heal', heal: 0.38, desc: '등대 불빛을 나눠 HP 38% 회복' },
    magmaFist:     { name: '마그마 주먹', type: 'fire', pow: 60, cost: 9,  kind: 'phys', desc: '녹아내린 주먹을 내리친다' },
    volcanoBurst:  { name: '화산 분출',   type: 'fire', pow: 92, cost: 14, kind: 'mag', desc: '몸속 화산을 터뜨린다' },
    flameWing:     { name: '불꽃 날갯짓', type: 'fire', pow: 56, cost: 8,  kind: 'mag', desc: '불꽃 날개로 후려친다' },
    lotusFlame:    { name: '홍련 불꽃',   type: 'fire', pow: 96, cost: 14, kind: 'mag', desc: '홍련이 필 때까지 불꽃을 키워 터뜨린다' },
    charClaw:      { name: '숯발톱',      type: 'fire', pow: 56, cost: 8,  kind: 'phys', desc: '새까만 숯 발톱으로 할퀸다' },
    rubyRoar:      { name: '홍옥 포효',   type: 'fire', pow: 88, cost: 13, kind: 'phys', desc: '홍옥 갈기를 세우고 포효하며 덮친다' },
    crackerBarrage:{ name: '폭죽 세례',   type: 'fire', pow: 30, cost: 7,  kind: 'phys', hits: 2, desc: '폭죽을 두 번 연달아 터뜨린다' },
    fireworkFinale:{ name: '불꽃놀이',    type: 'fire', pow: 52, cost: 14, kind: 'phys', hits: 2, desc: '밤하늘을 불꽃으로 두 번 채운다' },
    magmaShell:    { name: '용암 등껍질', type: 'fire', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '식지 않은 용암을 등에 얹어 방어 +40% (3턴)' },
    kingToadBreath:{ name: '화산 왕의 숨',type: 'fire', pow: 86, cost: 13, kind: 'mag', desc: '재를 하늘로 올리는 울음을 터뜨린다' },
    emberDash:     { name: '불똥 달리기', type: 'fire', pow: 58, cost: 8,  kind: 'phys', desc: '불똥을 흩으며 빠르게 파고든다' },
    houndPack:     { name: '사냥개 무리', type: 'fire', pow: 40, cost: 12, kind: 'phys', hits: 2, desc: '그림자 사냥개들과 두 번 물어뜯는다' },
    emberStaff:    { name: '잔불 지팡이', type: 'fire', pow: 60, cost: 9,  kind: 'mag', desc: '지팡이 끝 불씨를 크게 부풀려 쏜다' },
    grandmaHearth: { name: '할망의 화로', type: 'fire', pow: 98, cost: 15, kind: 'mag', desc: '옛 화로를 다시 피워 산을 달군다' },
    // 2·3단계 진화 기술 — 물
    pearlShot:     { name: '진주 쏘기',   type: 'water', pow: 52, cost: 8,  kind: 'mag', desc: '단단한 진주를 그대로 쏘아 보낸다' },
    pearlTide:     { name: '진주 파도',   type: 'water', pow: 88, cost: 13, kind: 'mag', desc: '진주가 부딪혀 파도가 되어 밀려온다' },
    surfSlam:      { name: '파도타기 강타',type: 'water', pow: 58, cost: 8,  kind: 'phys', desc: '파도에 올라타 몸으로 들이받는다' },
    tsunamiBody:   { name: '해일 몸통박치기', type: 'water', pow: 90, cost: 13, kind: 'phys', desc: '해일처럼 몸을 날려 밀어붙인다' },
    eightArmGrab:  { name: '여덟 팔 붙잡기', type: 'water', pow: 40, cost: 8, kind: 'status', status: 'bind', chance: 0.7, desc: '여덟 팔로 감아 1턴 묶는다' },
    abyssInk:      { name: '심해 먹물',   type: 'water', pow: 82, cost: 13, kind: 'mag', desc: '심해의 먹물을 한꺼번에 뿌린다' },
    moonNet:       { name: '달빛 그물',   type: 'water', pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.75, desc: '달빛을 그물로 엮어 묶는다' },
    moonlightBurst:{ name: '월광 폭발',   type: 'water', pow: 86, cost: 13, kind: 'mag', desc: '담아 둔 달빛을 한 번에 터뜨린다' },
    wingPaddle:    { name: '날개 물장구', type: 'water', pow: 34, cost: 8,  kind: 'phys', hits: 2, desc: '날개와 발로 두 번 연달아 물장구친다' },
    lakeSplash:    { name: '호수 물보라', type: 'water', pow: 44, cost: 13, kind: 'phys', hits: 2, desc: '호수 하나만큼 물보라를 두 번 일으킨다' },
    rainWall:      { name: '장마 물벽',   type: 'water', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '빗줄기를 벽처럼 세워 방어 +40% (3턴)' },
    downpourCroak: { name: '폭우 두꺼비', type: 'water', pow: 84, cost: 13, kind: 'mag', desc: '울음으로 사흘치 비를 부른다' },
    silkFin:       { name: '비단 지느러미', type: 'water', pow: 58, cost: 8, kind: 'phys', desc: '비단결 지느러미로 크게 벤다' },
    azureAscend:   { name: '청룡 승천',   type: 'water', pow: 94, cost: 14, kind: 'mag', desc: '물기둥을 타고 하늘로 솟구쳤다 내리친다' },
    tearDrop:      { name: '눈물 방울',   type: 'water', pow: 54, cost: 8,  kind: 'mag', desc: '맺힌 눈물을 단단하게 굳혀 쏜다' },
    waterfallSong: { name: '폭포의 노래', type: 'water', pow: 92, cost: 14, kind: 'mag', desc: '흐느낌이 계곡을 울려 폭포를 부른다' },
    waveMotherHug: { name: '파도 어미의 품', type: 'water', pow: 0, cost: 9, kind: 'heal', heal: 0.30, desc: '파도로 감싸 HP 30% 회복' },
    greatSeaEmbrace:{ name: '대해의 품',  type: 'water', pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '바다의 품에 안아 HP 38% 회복' },
    // 2·3단계 진화 기술 — 땅
    tunnelRush:    { name: '굴 돌진',     type: 'earth', pow: 56, cost: 8,  kind: 'phys', desc: '땅을 파고들었다가 그대로 솟아올라 들이받는다' },
    kingMoleFist:  { name: '두더지왕 주먹', type: 'earth', pow: 88, cost: 13, kind: 'phys', desc: '왕관이 흔들릴 만큼 큰 주먹을 내리친다' },
    boulderPunch:  { name: '바위 주먹',   type: 'earth', pow: 58, cost: 8,  kind: 'phys', desc: '굴려 온 바위를 주먹째로 내지른다' },
    captainWall:   { name: '대장의 돌벽', type: 'earth', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '부하 골렘을 세워 방어 +50% (3턴)' },
    sandSpit:      { name: '모래 토하기', type: 'earth', pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '볼주머니 모래를 얼굴에 뿜어 눈을 묶는다' },
    desertStorm:   { name: '사막 모래폭풍', type: 'earth', pow: 60, cost: 13, kind: 'status', status: 'bind', chance: 0.75, desc: '왕의 한숨에 사막이 통째로 일어난다' },
    geodeGlow:     { name: '수정 지맥빛', type: 'earth', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '등껍질 수정이 지맥 빛을 모아 HP 30% 회복' },
    leyHeal:       { name: '지맥의 축복', type: 'earth', pow: 0,  cost: 14, kind: 'heal', heal: 0.38, desc: '땅속 물줄기를 끌어올려 HP 38% 회복' },
    mudWhip:       { name: '진흙 채찍',   type: 'earth', pow: 34, cost: 8,  kind: 'status', status: 'bind', chance: 0.7, desc: '몸을 늘여 진흙 채찍으로 휘감는다' },
    earthCoil:     { name: '대지 감기',   type: 'earth', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.8, desc: '땅 전체를 한 바퀴 감아 움직임을 봉한다' },
    stoneClawCombo:{ name: '돌발톱 연격', type: 'earth', pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '돌 발톱으로 두 번 연달아 할퀸다' },
    guardianFury:  { name: '수호묘 난타', type: 'earth', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '석상 주먹을 두 번 내리쳐 땅을 울린다' },
    springRoot:    { name: '샘뿌리',      type: 'earth', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '뿌리 끝에서 샘을 끌어 HP 30% 회복' },
    titanSpring:   { name: '거신의 샘',   type: 'earth', pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '가슴의 샘을 터뜨려 HP 38% 회복, 상태이상 1개 해제' },
    echoBite:      { name: '메아리 물기', type: 'earth', pow: 33, cost: 8,  kind: 'phys', hits: 2, desc: '울림을 타고 두 번 물어뜯는다' },
    lordSwarm:     { name: '군주의 박쥐떼', type: 'earth', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '광산의 박쥐떼를 불러 두 번 덮친다' },
    rockTalon:     { name: '바위 발톱',   type: 'earth', pow: 56, cost: 8,  kind: 'phys', desc: '돌부리와 발톱을 함께 내리꽂는다' },
    peakDive:      { name: '산정 급강하', type: 'earth', pow: 92, cost: 13, kind: 'phys', desc: '산꼭대기에서 곧장 내려찍는다' },
    slabSlam:      { name: '고인돌 내리치기', type: 'earth', pow: 60, cost: 9, kind: 'phys', desc: '들고 있던 고인돌을 그대로 내려친다' },
    ancientFist:   { name: '고대 거신의 주먹', type: 'earth', pow: 96, cost: 14, kind: 'phys', desc: '산을 든 옛 거인의 주먹이 땅을 가른다' },
    // 2·3단계 진화 기술 — 바람
    cloudPillow:   { name: '구름 방석',   type: 'wind',  pow: 0,  cost: 8,  kind: 'buff', buff: 'def', desc: '구름을 깔아 앉아 방어 +35% (3턴)' },
    flockGuard:    { name: '양떼 방벽',   type: 'wind',  pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '양떼를 늘어세워 방어 +50% (3턴)' },
    bladeSpin:     { name: '날개 회전',   type: 'wind',  pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '날개를 돌려 두 번 후려친다' },
    stormTurbine:  { name: '폭풍 터빈',   type: 'wind',  pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '거대한 날개가 폭풍을 만들어 두 번 밀어붙인다' },
    riverDive:     { name: '강바람 강습', type: 'wind',  pow: 58, cost: 8,  kind: 'phys', desc: '강물 위를 스치며 낮게 내리꽂는다' },
    kingDive:      { name: '제비왕 강습', type: 'wind',  pow: 90, cost: 13, kind: 'phys', desc: '하늘을 반 갈라 제비가 내려온다' },
    skyString:     { name: '하늘 연줄',   type: 'wind',  pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '구름 위로 연줄을 늘여 발을 묶는다' },
    dragonKiteBind:{ name: '백룡 연줄',   type: 'wind',  pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.8, desc: '용 연줄이 하늘을 한 바퀴 돌아 감는다' },
    vortexTrap:    { name: '회오리 덫',   type: 'wind',  pow: 36, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '발밑에 작은 회오리를 세워 붙잡는다' },
    greatGale:     { name: '대선풍',      type: 'wind',  pow: 86, cost: 13, kind: 'mag', desc: '거대한 소용돌이를 한 번에 풀어 버린다' },
    glideStrike:   { name: '활공 강타',   type: 'wind',  pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '막을 펴고 미끄러지며 두 번 찬다' },
    skyKingCombo:  { name: '하늘 왕 연격', type: 'wind', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '하늘을 가로질러 두 번 내리친다' },
    balloonBreath: { name: '풍선 숨결',   type: 'wind',  pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '숨을 불어넣어 부풀린 뒤 HP 30% 회복' },
    fleetBreeze:   { name: '선단의 바람', type: 'wind',  pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '풍선선단이 바람을 모아 HP 38% 회복' },
    windTalon:     { name: '바람 발톱',   type: 'wind',  pow: 58, cost: 8,  kind: 'phys', desc: '바람을 갈라 발톱을 내리친다' },
    skyKingStoop:  { name: '창공왕 급강하', type: 'wind', pow: 94, cost: 13, kind: 'phys', desc: '창공에서 곧장 떨어져 꿰뚫는다' },
    scaleDust:     { name: '날개가루',    type: 'wind',  pow: 32, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '날개 가루를 뿌려 눈과 다리를 묶는다' },
    queenGale:     { name: '여왕의 날갯바람', type: 'wind', pow: 46, cost: 13, kind: 'status', status: 'bind', chance: 0.8, desc: '여왕의 날갯짓 한 번에 하늘이 휘청인다' },
    eyeGust:       { name: '바람의 눈동자', type: 'wind', pow: 60, cost: 9,  kind: 'mag', desc: '눈을 뜨면 그 자리에 돌풍이 선다' },
    heavenSpear:   { name: '천공의 창',   type: 'wind',  pow: 98, cost: 14, kind: 'mag', desc: '하늘을 창으로 바꿔 내리꽂는다' },
    // 2·3단계 진화 기술 — 번개
    boltNibble:    { name: '번개 연타',   type: 'bolt',  pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '볼주머니 전기를 묻혀 두 번 때린다' },
    kingSpark:     { name: '뇌전왕 연격', type: 'bolt',  pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '왕관에서 전기를 끌어 두 번 내리친다' },
    eelShock:      { name: '장어 방전',   type: 'bolt',  pow: 58, cost: 8,  kind: 'mag', desc: '온몸을 전극 삼아 방전한다' },
    dragonEelBolt: { name: '뇌룡 장어 방전', type: 'bolt', pow: 94, cost: 13, kind: 'mag', desc: '강 하나를 태우는 방전을 흘린다' },
    coilCharge:    { name: '코일 충전',   type: 'bolt',  pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '코일에 전기를 모아 HP 30% 회복' },
    plantSurge:    { name: '발전소 송전', type: 'bolt',  pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '발전소 하나를 돌려 HP 38% 회복, 상태이상 1개 해제' },
    thunderPeck:   { name: '천둥 쪼기',   type: 'bolt',  pow: 58, cost: 8,  kind: 'phys', desc: '부리 끝에 벼락을 물려 쪼아댄다' },
    roosterRoar:   { name: '뇌명의 울음', type: 'bolt',  pow: 90, cost: 13, kind: 'mag', desc: '울음소리가 뇌명이 되어 내리친다' },
    sparkClaw:     { name: '스파크 할퀴기', type: 'bolt', pow: 33, cost: 8, kind: 'phys', hits: 2, desc: '전기가 붙은 발톱으로 두 번 할퀸다' },
    tigerFury:     { name: '뇌수 포효 연격', type: 'bolt', pow: 48, cost: 14, kind: 'phys', hits: 2, desc: '포효와 함께 두 번 몸통을 날린다' },
    mandibleJolt:  { name: '집게 전격',   type: 'bolt',  pow: 58, cost: 8,  kind: 'mag', desc: '집게 사이로 전류를 모아 터뜨린다' },
    radiantPincer: { name: '뇌광 집게',   type: 'bolt',  pow: 96, cost: 13, kind: 'mag', desc: '집게가 번개로 닫히며 협곡이 밝아진다' },
    woolCharge:    { name: '양털 충전',   type: 'bolt',  pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '털을 곤두세워 전기 방패를 만든다, 방어 +35% (3턴)' },
    stormWool:     { name: '뇌운 양털',   type: 'bolt',  pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '뇌운을 털에 두껍게 얹어 방어 +50% (3턴)' },
    lampDaze:      { name: '등불 섬광',   type: 'bolt',  pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '등불을 크게 밝혀 눈을 멀게 한다' },
    beaconFlash:   { name: '등대 섬광',   type: 'bolt',  pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.8, desc: '등대 빛을 한 번에 돌려 시야를 지운다' },
    drumRoll:      { name: '북 연타',     type: 'bolt',  pow: 36, cost: 9,  kind: 'status', status: 'bind', chance: 0.7, desc: '우레 같은 북소리로 몸을 굳힌다' },
    thunderOath:   { name: '우레의 고동', type: 'bolt',  pow: 88, cost: 13, kind: 'mag', desc: '신북을 한 번 크게 쳐 하늘을 울린다' },
    scaleSpark:    { name: '비늘 스파크', type: 'bolt',  pow: 60, cost: 9,  kind: 'mag', desc: '비늘을 서로 부딪쳐 불꽃을 튀긴다' },
    dragonJudgement: { name: '뇌룡의 심판', type: 'bolt', pow: 98, cost: 14, kind: 'mag', desc: '협곡을 감싼 번개가 한 줄로 내리친다' },

    // ── v9: 빛(s)·어둠(d) 20계열 2·3단계 진화 기술 40종 ──
    // 빛
    fireflyBeam:   { name: '등불 빛줄기', type: 'light', pow: 56, cost: 8,  kind: 'mag',  desc: '꽁무니 등불을 한 줄기 빛으로 뻗는다' },
    kingFlyFlurry: { name: '성광 반딧불 연타', type: 'light', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '성광을 두른 등불로 두 번 부딪친다' },
    coronaHalo:    { name: '반딧불 왕관', type: 'light', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '수백 개의 등불이 둘러싸 길을 잃게 한다' },
    featherWrap:   { name: '빛깃 감싸기', type: 'light', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '빛깃을 여러 겹 덮어 HP 30% 회복' },
    archangelLight:{ name: '대천사의 빛', type: 'light', pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '하늘에서 내려온 빛이 HP 38% 회복, 상태이상 1개 해제' },
    featherAegis:  { name: '빛깃 방패', type: 'light', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '깃털을 겹쳐 방패로 세운다, 방어 +50% (3턴)' },
    petalGuard:    { name: '꽃판 방패', type: 'light', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '꽃판을 크게 펼쳐 막는다, 방어 +35% (3턴)' },
    sunPetalWall:  { name: '태양 꽃판', type: 'light', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '해를 닮은 꽃판이 벽이 된다, 방어 +50% (3턴)' },
    seedBurst:     { name: '씨앗 폭발', type: 'light', pow: 46, cost: 13, kind: 'mag',  desc: '꽃판에서 익은 씨앗을 한꺼번에 튕긴다' },
    lionPounce:    { name: '사자 도약', type: 'light', pow: 62, cost: 9,  kind: 'phys', desc: '햇빛을 밟고 크게 뛰어 덮친다' },
    sunLionCharge: { name: '태양 사자 돌격', type: 'light', pow: 96, cost: 14, kind: 'phys', desc: '갈기에 해를 담고 그대로 들이받는다' },
    maneFlare:     { name: '갈기 불꽃', type: 'light', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '갈기가 타오르며 상대의 발을 붙잡는다' },
    prismShard:    { name: '프리즘 파편', type: 'light', pow: 64, cost: 9,  kind: 'mag',  desc: '몸에서 떼어 낸 유리 파편을 쏜다' },
    guardianPrism: { name: '수호신의 굴절광', type: 'light', pow: 98, cost: 14, kind: 'mag',  desc: '빛을 일곱 갈래로 쪼개 한 번에 꽂는다' },
    rainbowSplit:  { name: '무지개 분광', type: 'light', pow: 46, cost: 13, kind: 'status', status: 'bind', chance: 0.82, desc: '무지갯빛이 사방을 갈라 길을 막는다' },
    silverHorn:    { name: '은빛 뿔', type: 'light', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '은빛 뿔에 맺힌 빛을 나눠 HP 30% 회복' },
    kingHornLight: { name: '성광 유니콘의 뿔', type: 'light', pow: 0, cost: 15, kind: 'heal', heal: 0.38, desc: '왕의 뿔에서 빛이 흘러 HP 38% 회복, 상태이상 1개 해제' },
    hornAegis:     { name: '뿔의 광휘', type: 'light', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '뿔의 빛이 갑옷이 된다, 방어 +50% (3턴)' },
    starShower:    { name: '별똥별 세례', type: 'light', pow: 56, cost: 9,  kind: 'mag',  desc: '별가루를 굳혀 하나씩 떨어뜨린다' },
    constellationBolt:{ name: '별자리 속박', type: 'light', pow: 46, cost: 14, kind: 'status', status: 'bind', chance: 0.85, desc: '별을 이어 그 자리에 별자리를 그려 넣는다' },
    starGaze:      { name: '별빛 응시', type: 'light', pow: 40, cost: 13, kind: 'status', status: 'bind', chance: 0.78, desc: '별빛이 눈을 붙잡아 움직이지 못한다' },
    swanWing:      { name: '백조 날갯짓', type: 'light', pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '물빛을 일으키며 두 번 친다' },
    kingSwanWing:  { name: '성천 백조 날갯짓', type: 'light', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '성천의 물결을 두 번 크게 친다' },
    calmWaterWay:  { name: '물빛 길', type: 'light', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '물 위에 빛의 길을 그려 발을 묶는다' },
    lightFanfare:  { name: '빛의 팡파르', type: 'light', pow: 58, cost: 9,  kind: 'mag',  status: 'bind', chance: 0.55, desc: '나팔 소리가 빛이 되어 터진다' },
    judgementHorn: { name: '심판의 나팔', type: 'light', pow: 46, cost: 14, kind: 'status', status: 'bind', chance: 0.85, desc: '하루의 끝을 알리는 소리가 하늘을 닫는다' },
    hornResonance: { name: '나팔 공명', type: 'light', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '소리로 벽을 세운다, 방어 +50% (3턴)' },
    mirrorStare:   { name: '거울 응시', type: 'light', pow: 38, cost: 9,  kind: 'status', status: 'bind', chance: 0.72, desc: '비추지 않는 거울이 오히려 시선을 붙잡는다' },
    voidMirror:    { name: '무광 거울', type: 'light', pow: 46, cost: 14, kind: 'status', status: 'bind', chance: 0.85, desc: '빛이 사라진 거울면에 상대가 비친다' },
    mirrorCage:    { name: '거울 감옥', type: 'light', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '거울면을 세워 방을 만든다, 방어 +50% (3턴)' },
    // 어둠
    shadowPounce:  { name: '그림자 도약', type: 'dark', pow: 60, cost: 9,  kind: 'phys', desc: '그림자에서 튀어나와 덮친다' },
    leopardFlurry: { name: '흑월 표범 연격', type: 'dark', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '흑월을 등에 두고 두 번 할퀸다' },
    crescentClaw:  { name: '초승달 발톱', type: 'dark', pow: 44, cost: 13, kind: 'phys', desc: '초승달 모양으로 크게 긁는다' },
    wingDive:      { name: '날개 급강하', type: 'dark', pow: 62, cost: 9,  kind: 'phys', desc: '밤하늘에서 곧장 내려꽂힌다' },
    lordNightRaid: { name: '흑익 군주의 강습', type: 'dark', pow: 96, cost: 14, kind: 'phys', desc: '날개를 한 번에 접고 내리찍는다' },
    wingGale:      { name: '날개 바람', type: 'dark', pow: 42, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '날갯짓으로 밀어붙여 발을 묶는다' },
    featherStorm:  { name: '깃털 폭풍', type: 'dark', pow: 56, cost: 9,  kind: 'mag',  desc: '모아 둔 깃털을 한꺼번에 흩뿌린다' },
    ravenKingSnatch:{ name: '까마귀왕의 훔치기', type: 'dark', pow: 46, cost: 14, kind: 'status', status: 'bind', chance: 0.85, desc: '반짝이는 것과 함께 시야를 가져간다' },
    beakFlurry:    { name: '부리 연격', type: 'dark', pow: 44, cost: 13, kind: 'phys', hits: 2, desc: '부리로 두 번 쪼아 댄다' },
    moonHop:       { name: '달빛 폴짝', type: 'dark', pow: 58, cost: 9,  kind: 'phys', desc: '달빛을 짚고 세 번 튀어 차다' },
    rabbitNap:     { name: '흑월 토끼의 잠', type: 'dark', pow: 0,  cost: 15, kind: 'heal', heal: 0.38, desc: '달빛 아래에서 잠들어 HP 38% 회복, 상태이상 1개 해제' },
    crescentBless: { name: '초승달 축복', type: 'dark', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '이마의 달이 빛나 HP 30% 회복' },
    dollStitch:    { name: '꿰매기', type: 'dark', pow: 42, cost: 9,  kind: 'status', status: 'poison', chance: 0.70, desc: '상대의 그림자에 바늘을 꽂는다' },
    ghostDollCurse:{ name: '망령 인형의 저주', type: 'dark', pow: 46, cost: 14, kind: 'status', status: 'poison', chance: 0.85, desc: '인형에 이름이 적히면 하루를 앓는다' },
    dollCapeGuard: { name: '인형의 망토', type: 'dark', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '망토를 둘러 몸을 감춘다, 방어 +50% (3턴)' },
    wolfBite:      { name: '늑대 이빨', type: 'dark', pow: 64, cost: 9,  kind: 'phys', desc: '무리의 이빨이 한꺼번에 들어간다' },
    kingWolfPack:  { name: '흑월 늑대왕의 사냥', type: 'dark', pow: 48, cost: 14, kind: 'phys', hits: 2, desc: '왕의 울음에 무리가 두 번 몰아친다' },
    moonHowl:      { name: '달에 울부짖기', type: 'dark', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.82, desc: '울음소리에 다리가 굳는다' },
    reaperSlash:   { name: '사신의 낫', type: 'dark', pow: 66, cost: 9,  kind: 'phys', desc: '낫을 크게 휘둘러 벤다' },
    kingReaperScythe:{ name: '흑월 사신왕의 대낫', type: 'dark', pow: 100, cost: 14, kind: 'phys', desc: '달을 가르는 크기로 한 번 벤다' },
    soulBind:      { name: '영혼 묶기', type: 'dark', pow: 46, cost: 13, kind: 'status', status: 'bind', chance: 0.85, desc: '그림자에 발목을 붙여 둔다' },
    shadowCoil:    { name: '그림자 휘감기', type: 'dark', pow: 40, cost: 8,  kind: 'status', status: 'bind', chance: 0.72, desc: '그림자가 몸을 감아 움직임을 막는다' },
    kingSnakeBite: { name: '흑월 뱀왕의 이빨', type: 'dark', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '왕관을 세우고 두 번 물어뜯는다' },
    serpentStrike: { name: '뱀의 일격', type: 'dark', pow: 44, cost: 13, kind: 'phys', desc: '그림자 사이에서 머리를 내밀어 문다' },
    mistWall:      { name: '안개 벽', type: 'dark', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '밤안개를 벽처럼 세운다, 방어 +35% (3턴)' },
    darkFogVeil:   { name: '흑안개 장막', type: 'dark', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '온 산을 안개로 덮는다, 방어 +50% (3턴)' },
    fogChill:      { name: '안개 한기', type: 'dark', pow: 42, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '안개가 발목을 붙잡아 얼리듯 묶는다' },
    eclipseBreath: { name: '월식의 숨결', type: 'dark', pow: 66, cost: 9,  kind: 'mag',  desc: '달이 가려질 때의 어둠을 내뿜는다' },
    eclipseJudgement:{ name: '월식신의 심판', type: 'dark', pow: 100, cost: 14, kind: 'phys', desc: '달을 삼킨 이빨로 한 번에 물어뜯는다' },
    eclipseCrush:  { name: '월식 강타', type: 'dark', pow: 46, cost: 13, kind: 'phys', hits: 2, desc: '가려진 달을 두 번 내리친다' },

    // ── v8: 얼음(I)·독(P) 20계열 2·3단계 진화 기술 40종 ──
    // 얼음
    snowPileWall:  { name: '눈더미 성벽', type: 'ice', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '눈을 차곡차곡 쌓아 성벽을 세운다, 방어 +35% (3턴)' },
    yetiWall:      { name: '설인의 벽',   type: 'ice', pow: 0,  cost: 12, kind: 'buff', buff: 'def', desc: '설인 대왕이 눈보라로 벽을 세운다, 방어 +50% (3턴)' },
    bellySlide:    { name: '배 미끄러지기', type: 'ice', pow: 58, cost: 8, kind: 'phys', desc: '배로 얼음을 미끄러져 그대로 들이받는다' },
    kingPenguinDive:{ name: '펭귄왕 강림', type: 'ice', pow: 90, cost: 13, kind: 'phys', desc: '빙하 왕좌에서 곧장 내려와 밟고 선다' },
    frostCombo:    { name: '서릿발 연격', type: 'ice', pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '서리 발톱으로 두 번 할퀸다' },
    iceCrystalTail:{ name: '빙정 꼬리 연격', type: 'ice', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '꼬리 끝 빙정이 두 번 부딪친다' },
    glacierPaw:    { name: '빙하 앞발',   type: 'ice', pow: 60, cost: 9,  kind: 'phys', desc: '얼음 덩이 같은 앞발을 내리친다' },
    kingBearIceberg:{ name: '곰왕의 빙산', type: 'ice', pow: 96, cost: 14, kind: 'phys', desc: '빙산을 통째로 들어 내려찍는다' },
    icicleLance:   { name: '고드름 창',   type: 'ice', pow: 60, cost: 9,  kind: 'mag',  desc: '고드름을 창처럼 길게 뽑아 던진다' },
    iceWallFall:   { name: '빙벽 낙하',   type: 'ice', pow: 96, cost: 14, kind: 'mag',  desc: '세워 둔 빙벽을 그대로 떨어뜨린다' },
    snowTunnelKick:{ name: '눈굴 잇단 차기', type: 'ice', pow: 32, cost: 8, kind: 'phys', hits: 2, desc: '눈굴에서 튀어나와 두 번 찬다' },
    moonSnowBarrage:{ name: '월설 연격',  type: 'ice', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '달빛 서린 발로 두 번 내리찬다' },
    icefinCare:    { name: '얼음 지느러미', type: 'ice', pow: 0, cost: 9,  kind: 'heal', heal: 0.30, desc: '투명한 지느러미로 상처를 덮어 HP 30% 회복' },
    glacierBreath: { name: '빙하룡의 숨결', type: 'ice', pow: 0, cost: 15, kind: 'heal', heal: 0.38, desc: '강이 된 숨결로 HP 38% 회복, 상태이상 1개 해제' },
    petalFreeze:   { name: '눈꽃 서리',   type: 'ice', pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.70, desc: '눈꽃잎을 뿌려 그 자리를 얼려 붙인다' },
    snowflowerStorm:{ name: '눈꽃 대왕의 눈보라', type: 'ice', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.80, desc: '손 한 번에 눈보라가 들판을 덮는다' },
    tuskGuard:     { name: '엄니 방벽',   type: 'ice', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '엄니를 세우고 털을 곤두세워 방어 +35% (3턴)' },
    mammothKingWall:{ name: '매머드왕의 빙벽', type: 'ice', pow: 0, cost: 12, kind: 'buff', buff: 'def', desc: '등에 진 빙하를 세워 방어 +50% (3턴)' },
    frostVeil:     { name: '서리 장막',   type: 'ice', pow: 36, cost: 9,  kind: 'status', status: 'bind', chance: 0.72, desc: '서리 장막을 드리워 발을 묶는다' },
    snowQueenCrown:{ name: '설국 여왕의 왕관', type: 'ice', pow: 46, cost: 14, kind: 'status', status: 'bind', chance: 0.80, desc: '왕관에서 눈보라가 쏟아져 사흘을 묶는다' },
    // 독
    toxicLeap:     { name: '독 도약',     type: 'poison', pow: 58, cost: 8,  kind: 'phys', status: 'poison', chance: 0.35, desc: '독을 흘리며 높이 뛰어 내리찍는다' },
    kingCroakCrush:{ name: '왕개굴 강타', type: 'poison', pow: 92, cost: 13, kind: 'phys', desc: '울음과 함께 몸통으로 깔아뭉갠다' },
    venomCoil:     { name: '맹독 휘감기', type: 'poison', pow: 34, cost: 9,  kind: 'status', status: 'bind', chance: 0.70, desc: '몸을 감아 맹독을 스며들게 한다' },
    viperKingFang: { name: '살무사왕의 독니', type: 'poison', pow: 46, cost: 13, kind: 'status', status: 'poison', chance: 0.80, desc: '왕관 무늬를 펴고 독니를 박는다' },
    tailStinger:   { name: '꼬리 독침',   type: 'poison', pow: 60, cost: 9,  kind: 'phys', status: 'poison', chance: 0.40, desc: '꼬리 끝 독침을 깊이 꽂는다' },
    desertStingStorm:{ name: '사막 독침 폭풍', type: 'poison', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '꼬리를 두 번 휘둘러 독침을 퍼붓는다' },
    webSpit:       { name: '거미줄 뿜기', type: 'poison', pow: 32, cost: 9,  kind: 'status', status: 'bind', chance: 0.72, desc: '끈적한 거미줄을 뿜어 붙인다' },
    queenWeb:      { name: '거미여왕의 그물', type: 'poison', pow: 44, cost: 13, kind: 'status', status: 'bind', chance: 0.82, desc: '여왕의 그물이 사방을 한꺼번에 막는다' },
    moldWrap:      { name: '곰팡이 붕대', type: 'poison', pow: 0,  cost: 9,  kind: 'heal', heal: 0.30, desc: '곰팡이 약을 겹겹이 발라 HP 30% 회복' },
    rotLordBloom:  { name: '부패 군주의 버섯', type: 'poison', pow: 0, cost: 15, kind: 'heal', heal: 0.38, desc: '갓이 피어나며 HP 38% 회복, 상태이상 1개 해제' },
    doubleSip:     { name: '두 번 빨기',  type: 'poison', pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '앵앵거리며 두 번 빨아댄다' },
    kingSipCombo:  { name: '모기대왕 흡혈', type: 'poison', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '조용히 다가와 두 번 빨아댄다' },
    sweetPoison:   { name: '달콤 맹독',   type: 'poison', pow: 34, cost: 8,  kind: 'status', status: 'poison', chance: 0.75, desc: '달콤한 향으로 맹독을 먹인다' },
    queenBloomToxin:{ name: '꽃여왕의 독무', type: 'poison', pow: 46, cost: 13, kind: 'status', status: 'poison', chance: 0.85, desc: '꽃잎이 떨어지며 독안개를 하루 남긴다' },
    legRush:       { name: '백발 돌격',   type: 'poison', pow: 32, cost: 8,  kind: 'phys', hits: 2, desc: '백 개의 발로 두 번 차고 지나간다' },
    kingLegBarrage:{ name: '지네왕 백발 난타', type: 'poison', pow: 46, cost: 14, kind: 'phys', hits: 2, desc: '왕의 발이 두 번에 걸쳐 몰아친다' },
    spikeGuard:    { name: '가시 방패',   type: 'poison', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '가시를 세워 방패로 삼는다, 방어 +35% (3턴)' },
    kingPuffWall:  { name: '복어왕의 가시벽', type: 'poison', pow: 0, cost: 12, kind: 'buff', buff: 'def', desc: '부풀어 가시벽이 된다, 방어 +50% (3턴)' },
    mudCushion:    { name: '진흙 방석',   type: 'poison', pow: 0,  cost: 9,  kind: 'buff', buff: 'def', desc: '진흙 방석에 파묻혀 버틴다, 방어 +35% (3턴)' },
    swampMotherMud:{ name: '늪 어미의 진흙', type: 'poison', pow: 0, cost: 12, kind: 'buff', buff: 'def', desc: '늪을 통째로 끌어와 막는다, 방어 +50% (3턴)' },
  };

  // ── 계열 100종 (3단계 80계열 240종 + 1단계 20계열 20종 = 260종) ──────────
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

    // ── v3: 풀·불·물 23계열 (v6에서 2·3단계까지 완성) ────────────
    G02: {
      no: 'G-02', type: 'grass', role: 'vanguard', fruit: '도토리', stages: 3,
      names: ['이끼곰', '수풀 곰', '고목 곰대왕'],
      specialty: '수풀 덮치기', trait: '피해를 받을 때마다 공격 +5% (최대 3회)',
      dex: ['이끼가 수염처럼 자란 곰. 바위에 앉아 있으면 돌인지 곰인지 모른다.',
            '이끼가 온몸을 덮은 수풀 곰. 곁에 서 있으면 숲 냄새가 난다.',
            '골짜기의 고목을 통째로 등에 진 곰대왕. 나무들이 그의 이름을 부른다.'],
      img: ['assets/dex/g02_1.png', 'assets/dex/g02_2.png', 'assets/dex/g02_3.png'],
      skills: [['tackle', 'bushPounce'], ['bushPounce', 'mossSlam', 'tackle'], ['mossSlam', 'timberCrush', 'rootHeal']]
    },
    G05: {
      no: 'G-05', type: 'grass', role: 'healer', fruit: '도토리', stages: 3,
      names: ['꽃봉오리', '꽃수호 요정', '백화 여왕'],
      specialty: '꽃잎 가호', trait: '회복 기술을 쓸 때 아군 전체 HP 3% 추가 회복',
      dex: ['아직 꽃잎을 다 펼치지 못한 봉오리 요정. 위험하면 꽃잎 갑옷을 닫아 버린다.',
            '꽃잎을 활짝 펼친 수호 요정. 꽃잎 갑옷을 두르고 줄기 창을 든다.',
            '백 가지 꽃을 피워 내는 여왕. 그가 웃으면 골짜기가 봄이 된다.'],
      img: ['assets/dex/g05_1.png', 'assets/dex/g05_2.png', 'assets/dex/g05_3.png'],
      skills: [['seedShot', 'petalGuard'], ['petalGuard', 'bloomGrace', 'seedShot'], ['bloomGrace', 'hundredBloom', 'leafcut']]
    },
    G06: {
      no: 'G-06', type: 'grass', role: 'vanguard', fruit: '도토리', stages: 3,
      names: ['아기사슴', '뿔사슴', '숲의 대사슴'],
      specialty: '뿔 돌진', trait: '처음 마주친 적에게 첫 타격 위력 +25%',
      dex: ['뿔에 새순이 돋는 아기사슴. 오늘따라 뿔이 간지러운지 자꾸 머리를 흔든다.',
            '뿔이 새순에서 가지로 자란 뿔사슴. 머리를 들면 잎이 바스락거린다.',
            '뿔 위에 작은 나무가 자라는 대사슴. 숲의 길은 모두 그의 뿔에서 시작된다.'],
      img: ['assets/dex/g06_1.png', 'assets/dex/g06_2.png', 'assets/dex/g06_3.png'],
      skills: [['tackle', 'hornRush'], ['hornRush', 'hornGore', 'tackle'], ['hornGore', 'forestCharge', 'leafcut']]
    },
    G08: {
      no: 'G-08', type: 'grass', role: 'bulwark', fruit: '도토리', stages: 3,
      names: ['잎늘보', '나무늘보', '태고 나무늘보'],
      specialty: '느림보 방벽', trait: '방어 기술을 쓴 다음 턴 받는 피해 -15%',
      dex: ['하루 스무 시간을 자는 나무늘보. 잠결에도 곁에 있는 이를 꼭 붙들고 있다.',
            '겨울잠처럼 느리게 걷는 나무늘보. 한 걸음에 마른 잎이 한 장 떨어진다.',
            '태고의 나무와 몸을 반쯤 섞은 늙은 나무늘보. 숲이 아프면 그가 먼저 안다.'],
      img: ['assets/dex/g08_1.png', 'assets/dex/g08_2.png', 'assets/dex/g08_3.png'],
      skills: [['slowGuard', 'tackle'], ['slowGuard', 'barkWall', 'tackle'], ['barkWall', 'primordialWall', 'branchSwing']]
    },
    G09: {
      no: 'G-09', type: 'grass', role: 'burst', fruit: '도토리', stages: 3,
      names: ['가시콩', '가시 고슴도치', '철가시 성수'],
      specialty: '철가시 발사', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['가시가 철처럼 단단한 고슴도치. 다정하게 안으려다 손을 다치기 일쑤다.',
            '가시가 철처럼 단단해진 고슴도치. 두 발로 서서 가시를 세운다.',
            '철가시를 갑옷처럼 두른 성수. 그의 등은 단단한 숲의 벽이다.'],
      img: ['assets/dex/g09_1.png', 'assets/dex/g09_2.png', 'assets/dex/g09_3.png'],
      skills: [['spineShot', 'leafcut'], ['spineShot', 'spineVolley', 'leafcut'], ['spineVolley', 'ironSpikeStorm', 'leafcut']]
    },
    F02: {
      no: 'F-02', type: 'fire', role: 'combo', fruit: '매운고추', stages: 3,
      names: ['잿구리', '재여우', '홍염 구미호'],
      specialty: '잿불 연격', trait: '두 번째 공격마다 잿불이 터져 추가 피해 4',
      dex: ['재를 휘날리며 도망다니는 장난꾸러기. 발자국이 잿가루로 남아 금방 들킨다.',
            '꼬리가 잿깃털처럼 두 갈래로 갈라진 재여우. 발자국이 잿가루로 남는다.',
            '홍염의 꼬리 아홉을 한꺼번에 펼치는 구미호. 다가가면 재가 따뜻하다.'],
      img: ['assets/dex/f02_1.png', 'assets/dex/f02_2.png', 'assets/dex/f02_3.png'],
      skills: [['emberRush', 'ashCombo'], ['ashCombo', 'ashTail', 'emberRush'], ['ashTail', 'nineTailBlaze', 'flameFang']]
    },
    F03: {
      no: 'F-03', type: 'fire', role: 'healer', fruit: '매운고추', stages: 3,
      names: ['촛방울', '촛농 정령', '등대 정령'],
      specialty: '촛농 봉합', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['녹았다 굳었다를 반복하는 촛농 정령. 다정한 말을 들으면 몸이 살짝 녹는다.',
            '촛농으로 옷을 지어 입은 정령. 손끝에서 작은 등잔이 자란다.',
            '등대의 불빛을 몸에 담은 정령. 그의 불은 길 잃은 이를 데려온다.'],
      img: ['assets/dex/f03_1.png', 'assets/dex/f03_2.png', 'assets/dex/f03_3.png'],
      skills: [['waxMend', 'emberRush'], ['waxMend', 'waxWrap', 'emberRush'], ['waxWrap', 'beaconLight', 'flameFang']]
    },
    F04: {
      no: 'F-04', type: 'fire', role: 'bulwark', fruit: '매운고추', stages: 3,
      names: ['자갈불', '화산 골렘', '마그마 거인'],
      specialty: '용암 장갑', trait: '불 속성 기술을 받으면 피해 -20%',
      dex: ['식은 용암 덩어리가 툭툭 걷는다. 앉은 자리만 조용히 따뜻해진다.',
            '식은 용암이 두꺼운 장갑이 된 골렘. 발을 구르면 땅이 데워진다.',
            '마그마가 뼈마다 흐르는 거인. 화산이 잠들지 않는 동안 그는 걷는다.'],
      img: ['assets/dex/f04_1.png', 'assets/dex/f04_2.png', 'assets/dex/f04_3.png'],
      skills: [['lavaArmor', 'emberRush'], ['lavaArmor', 'magmaFist', 'emberRush'], ['magmaFist', 'volcanoBurst', 'lavaArmor']]
    },
    F05: {
      no: 'F-05', type: 'fire', role: 'burst', fruit: '매운고추', stages: 3,
      names: ['불씨알', '불꽃 병아리', '홍련 불사조'],
      specialty: '부화 폭염', trait: '전투 시작 후 2턴간 위력 +20%',
      dex: ['아직 껍질 속 불씨인 병아리. 부화하면 불꽃이 된다고 한다.',
            '껍질을 깨고 나온 불꽃 병아리. 날개 한 번에 불씨가 몇 개씩 튄다.',
            '홍련 같은 불꽃을 피우는 불사조. 타고 남은 자리에서 다시 불이 피어난다.'],
      img: ['assets/dex/f05_1.png', 'assets/dex/f05_2.png', 'assets/dex/f05_3.png'],
      skills: [['emberRush', 'hatchBlaze'], ['hatchBlaze', 'flameWing', 'emberRush'], ['flameWing', 'lotusFlame', 'sunFlare']]
    },
    F06: {
      no: 'F-06', type: 'fire', role: 'vanguard', fruit: '매운고추', stages: 3,
      names: ['화롯냥', '숯냥', '홍옥 사자'],
      specialty: '화덕 덤벼들기', trait: '적을 처음 공격할 때 선제 피해 +15%',
      dex: ['화덕 속에서 잠드는 고양이. 밖에 나오면 발끝이 늘 따뜻하다.',
            '화덕의 숯을 온몸에 두른 숯냥. 두 발로 서서 앞발을 든다.',
            '갈기가 루비 같은 불꽃인 사자. 포효하면 화롯불이 다시 살아난다.'],
      img: ['assets/dex/f06_1.png', 'assets/dex/f06_2.png', 'assets/dex/f06_3.png'],
      skills: [['hearthRush', 'emberRush'], ['hearthRush', 'charClaw', 'emberRush'], ['charClaw', 'rubyRoar', 'flameFang']]
    },
    F07: {
      no: 'F-07', type: 'fire', role: 'disruptor', fruit: '매운고추', stages: 3,
      names: ['딱총불레', '폭죽벌레', '불꽃놀이 나비'],
      specialty: '딱총 소란', trait: '놀란 적에게 20% 확률로 화상 추가',
      dex: ['놀라면 딱 하고 터지는 벌레. 숲에서 제일 잘 놀라면서 제일 시끄럽다.',
            '등에 폭죽을 가득 쌓은 벌레. 걸음마다 톡 톡 터진다.',
            '날개가 불꽃놀이로 활짝 피는 나비. 밤하늘을 잠시 불로 그린다.'],
      img: ['assets/dex/f07_1.png', 'assets/dex/f07_2.png', 'assets/dex/f07_3.png'],
      skills: [['popBang', 'emberRush'], ['popBang', 'crackerBarrage', 'emberRush'], ['crackerBarrage', 'fireworkFinale', 'sunFlare']]
    },
    F08: {
      no: 'F-08', type: 'fire', role: 'bulwark', fruit: '매운고추', stages: 3,
      names: ['온돌개구리', '용암 두꺼비', '화산 왕두꺼비'],
      specialty: '온돌 방벽', trait: '턴 종료 시 HP 3% 회복',
      dex: ['배에 따뜻한 돌을 깐 두꺼비. 겨울잠 자는 이를 엉덩이로 덥혀 준다.',
            '등에 누른 용암을 얹은 두꺼비. 앉은 자리가 곧 온돌이 된다.',
            '화산 들판의 왕두꺼비. 울음 한 번에 재가 하늘로 오른다.'],
      img: ['assets/dex/f08_1.png', 'assets/dex/f08_2.png', 'assets/dex/f08_3.png'],
      skills: [['ondolWall', 'emberRush'], ['ondolWall', 'magmaShell', 'emberRush'], ['magmaShell', 'kingToadBreath', 'lavaArmor']]
    },
    F09: {
      no: 'F-09', type: 'fire', role: 'combo', fruit: '매운고추', stages: 3,
      names: ['잿멍이', '불똥개', '홍염 사냥개'],
      specialty: '재밭 물어뜯기', trait: '물리 기술을 2회 연속 쓰면 위력 +12%',
      dex: ['재밭을 파헤치는 강아지. 코끝이 늘 새까맣다.',
            '불똥을 물고 달리는 개. 코끝에서 연기가 난다.',
            '홍염 갈기를 두른 사냥개. 재밭의 곳곳을 혼자서 지킨다.'],
      img: ['assets/dex/f09_1.png', 'assets/dex/f09_2.png', 'assets/dex/f09_3.png'],
      skills: [['ashBite', 'emberRush'], ['ashBite', 'emberDash', 'flameFang'], ['emberDash', 'houndPack', 'flameFang']]
    },
    F10: {
      no: 'F-10', type: 'fire', role: 'burst', fruit: '매운고추', stages: 3,
      names: ['잔불이', '불씨 할망', '화산 할망'],
      specialty: '화산의 노여움', trait: 'HP가 낮을수록 불 위력 상승 (최대 +25%)',
      dex: ['화산의 옛 화로에 남은 잔불. 지팡이를 짚고 골짜기를 천천히 걷는다.',
            '잔불을 한 아름 모아 지팡이에 담은 할망. 발밑이 늘 따뜻하다.',
            '화산의 옛 화로를 지키는 할망. 화가 나면 산이 숨을 쉰다.'],
      img: ['assets/dex/f10_1.png', 'assets/dex/f10_2.png', 'assets/dex/f10_3.png'],
      skills: [['volcanoWrath', 'emberRush'], ['volcanoWrath', 'emberStaff', 'waxMend'], ['emberStaff', 'grandmaHearth', 'volcanoWrath']],
      guardian: true
    },
    W02: {
      no: 'W-02', type: 'water', role: 'bulwark', fruit: '물열매', stages: 3,
      names: ['조개똑', '진주 조개', '진주 여왕'],
      specialty: '진주 껍질', trait: '방어 중 받은 피해의 10%를 기력으로 돌려받는다',
      dex: ['입을 열면 진주가 톡 떨어지는 조개. 떨어진 진주는 아무에게나 주지 않는다.',
            '진주를 머리에 이고 다니는 조개. 껍질이 방패가 되어 준다.',
            '진주를 다스리는 바다의 여왕. 껍질 하나로 파도를 막는다.'],
      img: ['assets/dex/w02_1.png', 'assets/dex/w02_2.png', 'assets/dex/w02_3.png'],
      skills: [['pearlShell', 'splash'], ['pearlShell', 'pearlShot', 'splash'], ['pearlShot', 'pearlTide', 'pearlShell']]
    },
    W03: {
      no: 'W-03', type: 'water', role: 'vanguard', fruit: '물열매', stages: 3,
      names: ['물개콩', '파도 물개', '해일 물범왕'],
      specialty: '파도 돌격', trait: '전투 첫 턴 기력 +5',
      dex: ['파도 타기 선수인 물개. 파도가 없으면 혼자 몸으로 만든다.',
            '파도 위를 달리는 물개. 젖은 수염이 바람에 흰 물방울을 흘린다.',
            '해일을 타고 오는 물범왕. 그가 지나가면 물이 잠시 길이 된다.'],
      img: ['assets/dex/w03_1.png', 'assets/dex/w03_2.png', 'assets/dex/w03_3.png'],
      skills: [['waveRush', 'splash'], ['waveRush', 'surfSlam', 'splash'], ['surfSlam', 'tsunamiBody', 'aquaJet']]
    },
    W04: {
      no: 'W-04', type: 'water', role: 'disruptor', fruit: '물열매', stages: 3,
      names: ['촉수콩', '꼬마 문어', '심해 대왕문어'],
      specialty: '먹물 소란', trait: '상태이상을 건 적의 방어 -10%',
      dex: ['발 여덟 개로 뭐든 집어 드는 꼬마 문어. 인사인지 붙잡는 건지 모르겠다.',
            '발끝마다 작은 물방울을 굴리는 문어. 여덟 팔로 뭐든 붙잡는다.',
            '심해의 문어 중에서도 대왕. 먹물 한 번에 바다가 밤이 된다.'],
      img: ['assets/dex/w04_1.png', 'assets/dex/w04_2.png', 'assets/dex/w04_3.png'],
      skills: [['inkTrouble', 'splash'], ['inkTrouble', 'eightArmGrab', 'aquaJet'], ['eightArmGrab', 'abyssInk', 'aquaJet']]
    },
    W05: {
      no: 'W-05', type: 'water', role: 'disruptor', fruit: '물열매', stages: 3,
      names: ['말랑 해파리', '달빛 해파리', '월광 해파리'],
      specialty: '달빛 마비', trait: '상태이상 지속 +1턴',
      dex: ['밤에만 빛나는 해파리. 달빛을 받으면 종 모양 몸이 은은하게 빛난다.',
            '달빛을 이고 다니는 해파리. 밤이 되면 종 모양 몸이 은은히 빛난다.',
            '달을 담은 몸으로 하늘을 거슬러 오는 해파리. 만진 이는 잠시 꿈을 본다.'],
      img: ['assets/dex/w05_1.png', 'assets/dex/w05_2.png', 'assets/dex/w05_3.png'],
      skills: [['moonPalsy', 'splash'], ['moonPalsy', 'moonNet', 'aquaJet'], ['moonNet', 'moonlightBurst', 'aquaJet']]
    },
    W06: {
      no: 'W-06', type: 'water', role: 'combo', fruit: '물열매', stages: 3,
      names: ['물장구 오리', '청둥오리', '호수 오리 대장'],
      specialty: '물장구 연타', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['물장구의 달인인 청둥오리. 물소리만 나도 어디선가 나타난다.',
            '목에 흰 테를 두른 청둥오리. 물장구 소리가 점점 아래로 깊어진다.',
            '호수의 오리를 이끄는 대장. 날개를 들면 물이 한 번에 갈라진다.'],
      img: ['assets/dex/w06_1.png', 'assets/dex/w06_2.png', 'assets/dex/w06_3.png'],
      skills: [['paddleCombo', 'splash'], ['paddleCombo', 'wingPaddle', 'aquaJet'], ['wingPaddle', 'lakeSplash', 'paddleCombo']]
    },
    W07: {
      no: 'W-07', type: 'water', role: 'bulwark', fruit: '물열매', stages: 3,
      names: ['우산 두꺼비', '장마 두꺼비', '폭우 두꺼비'],
      specialty: '우산 방벽', trait: '물 속성 공격을 받으면 피해 -20%',
      dex: ['우산을 쓰고 다니는 두꺼비. 비가 오는 날이 제일 신난다.',
            '잎 우산을 키만 하게 키운 두꺼비. 비가 오면 즐거워서 걸음이 빨라진다.',
            '폭우를 등에 업은 두꺼비. 그가 울면 한 사흘 비가 온다.'],
      img: ['assets/dex/w07_1.png', 'assets/dex/w07_2.png', 'assets/dex/w07_3.png'],
      skills: [['umbrellaWall', 'splash'], ['umbrellaWall', 'rainWall', 'aquaJet'], ['rainWall', 'downpourCroak', 'aquaJet']]
    },
    W08: {
      no: 'W-08', type: 'water', role: 'burst', fruit: '물열매', stages: 3,
      names: ['미꾸리', '비단잉어', '청룡 이무기'],
      specialty: '승천 물기둥', trait: '기력이 가득할 때 위력 +15%',
      dex: ['물길을 따라 용이 된다는 비단잉어. 아직은 미꾸리처럼 부지런하다.',
            '비늘이 비단처럼 흐르는 잉어. 물길을 거슬렀다 내려왔다를 반복한다.',
            '천 년 물길을 올라 청룡이 된 이무기. 아직 뿔은 작지만 하늘은 가깝다.'],
      img: ['assets/dex/w08_1.png', 'assets/dex/w08_2.png', 'assets/dex/w08_3.png'],
      skills: [['risePillar', 'splash'], ['risePillar', 'silkFin', 'aquaJet'], ['silkFin', 'azureAscend', 'aquaJet']]
    },
    W09: {
      no: 'W-09', type: 'water', role: 'burst', fruit: '물열매', stages: 3,
      names: ['훌쩍이', '눈물 요정', '폭포 요정'],
      specialty: '폭포 눈물', trait: '적이 상태이상일 때 위력 +20%',
      dex: ['슬픔을 먹고 자라는 눈물 요정. 위로받으면 눈물이 반짝반짝 빛난다.',
            '눈물을 말려 목걸이로 삼은 요정. 눈물이 마르면 목소리가 맑아진다.',
            '폭포의 물바람을 두르고 서는 요정. 그가 흐느끼면 계곡이 한 번 울린다.'],
      img: ['assets/dex/w09_1.png', 'assets/dex/w09_2.png', 'assets/dex/w09_3.png'],
      skills: [['fallTears', 'splash'], ['fallTears', 'tearDrop', 'aquaJet'], ['tearDrop', 'waterfallSong', 'aquaJet']]
    },
    W10: {
      no: 'W-10', type: 'water', role: 'bulwark', fruit: '물열매', stages: 3,
      names: ['물보라', '파도 어미', '대해 어미'],
      specialty: '바다의 품', trait: '파티가 2마리 이상일 때 방어 +10%',
      dex: ['바다의 고대 어미의 첫 모습. 물보라가 뭉쳐 아기처럼 굴러다닌다.',
            '물보라를 한 채로 모아 품은 어미. 바람이 거세면 더 커진다.',
            '바다의 옛 어미. 등에 진 껍질 하나에 작은 물고기들이 산다.'],
      img: ['assets/dex/w10_1.png', 'assets/dex/w10_2.png', 'assets/dex/w10_3.png'],
      skills: [['seaEmbrace', 'splash'], ['seaEmbrace', 'waveMotherHug', 'aquaJet'], ['waveMotherHug', 'greatSeaEmbrace', 'aquaJet']],
      guardian: true
    },

    // ── v3: 땅(E) 10계열 1단계 ────────────────────────────────
    E01: {
      no: 'E-01', type: 'earth', role: 'vanguard', fruit: '흙열매', stages: 3,
      names: ['땅콩두더지', '구멍 두더지', '대지 두더지왕'],
      specialty: '땅콩 파기', trait: '전투 첫 턴 공격 위력 +15%',
      dex: ['땅콩을 캐서 볼주머니에 넣고 다니는 두더지. 한 번 캐면 세 개는 넣어 둔다.',
            '앞발이 삽처럼 넓어진 두더지. 굴을 파는 속도가 너무 빨라 자기가 판 길도 잃는다.',
            '광산 아래 모든 굴이 이어지는 곳에 사는 두더지왕. 땅콩 왕관을 쓰고 땅을 한 번 두드리면 벌레들이 인사를 온다.'],
      img: ['assets/dex/e01_1.png', 'assets/dex/e01_2.png', 'assets/dex/e01_3.png'],
      skills: [['peanutDig', 'stoneFlurry'], ['peanutDig', 'tunnelRush', 'stoneFlurry'], ['tunnelRush', 'kingMoleFist', 'peanutDig']]
    },
    E02: {
      no: 'E-02', type: 'earth', role: 'bulwark', fruit: '흙열매', stages: 3,
      names: ['흙덩이', '바위 골렘', '바위 골렘 대장'],
      specialty: '벽돌 몸', trait: '방어 기술을 쓴 턴에 받는 피해 -20%',
      dex: ['마을 담벼락에서 톡 떨어져 나온 흙 벽돌. 아직 이가 나지 않아 이빨로는 못 문다.',
            '벽돌이 굴러다니다 바위를 주워 붙인 골렘. 걸을 때마다 돌이 하나씩 떨어져 다시 줍는다.',
            '골렘들을 이끄는 대장. 어깨에 산 하나를 얹고 다니며, 부하가 다치면 자기 돌을 떼어 준다.'],
      img: ['assets/dex/e02_1.png', 'assets/dex/e02_2.png', 'assets/dex/e02_3.png'],
      skills: [['brickGuard', 'peanutDig'], ['brickGuard', 'boulderPunch', 'peanutDig'], ['boulderPunch', 'captainWall', 'brickGuard']]
    },
    E03: {
      no: 'E-03', type: 'earth', role: 'disruptor', fruit: '흙열매', stages: 3,
      names: ['모래알', '모래 두꺼비', '사막 왕두꺼비'],
      specialty: '모래 뿌리기', trait: '상태이상을 건 적의 민첩 -10%',
      dex: ['모래 속에서 눈만 빼꼼 내미는 두꺼비. 밟히기 전에 먼저 웃어 보인다.',
            '등에 모래 주머니를 두 개 진 두꺼비. 심심하면 모래를 퍼 올려 친구 머리에 뿌린다.',
            '사막 한가운데 모래 왕좌에 앉은 두꺼비. 그가 하품하면 오아시스가 절반쯤 모래로 덮인다.'],
      img: ['assets/dex/e03_1.png', 'assets/dex/e03_2.png', 'assets/dex/e03_3.png'],
      skills: [['sandScatter', 'peanutDig'], ['sandScatter', 'sandSpit', 'peanutDig'], ['sandSpit', 'desertStorm', 'mudCling']]
    },
    E04: {
      no: 'E-04', type: 'earth', role: 'healer', fruit: '흙열매', stages: 3,
      names: ['수정알', '수정 거북', '지맥 거북'],
      specialty: '수정 광채', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['등껍질에 수정이 자라는 거북. 수정이 반짝이면 기분이 좋다는 뜻이다.',
            '수정이 등껍질을 반쯤 덮은 거북. 수정에 손을 대면 미지근하고 물이 고인다.',
            '땅속 물줄기(지맥) 위에만 알을 낳는 거북. 등껍질의 수정이 마르면 그 땅이 마른다.'],
      img: ['assets/dex/e04_1.png', 'assets/dex/e04_2.png', 'assets/dex/e04_3.png'],
      skills: [['crystalShine', 'peanutDig'], ['crystalShine', 'geodeGlow', 'peanutDig'], ['geodeGlow', 'leyHeal', 'crystalShine']]
    },
    E05: {
      no: 'E-05', type: 'earth', role: 'disruptor', fruit: '흙열매', stages: 3,
      names: ['꿈틀이', '흙지렁이', '대지 지렁이왕'],
      specialty: '진흙 묻히기', trait: '상태이상 지속 +1턴',
      dex: ['비가 오면 길게 나오는 흙지렁이. 몸을 한 번 꿈틀하면 비가 그친다는 말이 있다.',
            '몸이 두 배로 길어진 흙지렁이. 지나간 자리마다 흙이 부드러워져 씨앗이 잘 큰다.',
            '땅속을 다섯 바퀴 감고 사는 지렁이왕. 그가 몸을 풀면 광산 전체가 진흙으로 덮인다.'],
      img: ['assets/dex/e05_1.png', 'assets/dex/e05_2.png', 'assets/dex/e05_3.png'],
      skills: [['mudCling', 'peanutDig'], ['mudCling', 'mudWhip', 'peanutDig'], ['mudWhip', 'earthCoil', 'stoneFlurry']]
    },
    E06: {
      no: 'E-06', type: 'earth', role: 'combo', fruit: '흙열매', stages: 3,
      names: ['돌냥', '바위 고양이', '석상 수호묘'],
      specialty: '돌발 연격', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['돌 조각인 줄 알았는데 움직이는 고양이. 무릎에 올라오면 꽤 무겁다.',
            '몸의 절반이 바위로 굳은 고양이. 햇볕을 오래 쬐면 등이 따뜻해진다.',
            '오래된 광산 입구를 지키는 돌 고양이 수호상. 밤이 되면 눈이 호박색으로 켜진다.'],
      img: ['assets/dex/e06_1.png', 'assets/dex/e06_2.png', 'assets/dex/e06_3.png'],
      skills: [['stoneFlurry', 'peanutDig'], ['stoneFlurry', 'stoneClawCombo', 'peanutDig'], ['stoneClawCombo', 'guardianFury', 'stoneFlurry']]
    },
    E07: {
      no: 'E-07', type: 'earth', role: 'healer', fruit: '흙열매', stages: 3,
      names: ['뿌리콩', '땅뿌리 정령', '대지 뿌리거신'],
      specialty: '뿌리 물내기', trait: '턴 종료 시 HP 3% 회복',
      dex: ['뿌리로 물을 찾아내는 정령. 목이 마른 친구를 만나면 먼저 뛰어간다.',
            '뿌리가 팔처럼 뻗어 나온 정령. 뿌리 끝에서 맑은 물방울을 맺어 나눠 준다.',
            '산 하나를 뿌리로 감은 거신. 가슴에서 샘이 솟고, 그 물을 마신 자는 상처가 낫는다.'],
      img: ['assets/dex/e07_1.png', 'assets/dex/e07_2.png', 'assets/dex/e07_3.png'],
      skills: [['rootDraw', 'peanutDig'], ['rootDraw', 'springRoot', 'peanutDig'], ['springRoot', 'titanSpring', 'rootDraw']]
    },
    E08: {
      no: 'E-08', type: 'earth', role: 'combo', fruit: '흙열매', stages: 3,
      names: ['동굴박쥐', '바위박쥐', '동굴 군주'],
      specialty: '박쥐떼 습격', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['광산 등불을 훔쳐 가는 박쥐. 사실은 자기 등불이 하나 필요했을 뿐이다.',
            '날개에 돌판이 붙은 박쥐. 등불을 혼자 들고 다니며 길을 밝힌다.',
            '동굴 가장 깊은 곳에서 등불을 모아 세운 박쥐 군주. 그의 등불 아래에선 모두가 길을 찾는다.'],
      img: ['assets/dex/e08_1.png', 'assets/dex/e08_2.png', 'assets/dex/e08_3.png'],
      skills: [['batSwarm', 'peanutDig'], ['batSwarm', 'echoBite', 'peanutDig'], ['echoBite', 'lordSwarm', 'batSwarm']]
    },
    E09: {
      no: 'E-09', type: 'earth', role: 'burst', fruit: '흙열매', stages: 3,
      names: ['돌부엉이', '바위부엉이', '산의 부엉이왕'],
      specialty: '돌부리 내리치기', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['광부들의 길잡이 부엉이. 고개는 잘 안 돌아가지만 마음은 잘 돌아간다.',
            '부리가 바위로 굳은 부엉이. 머리를 한 번 돌리면 돌가루가 떨어진다.',
            '산 전체를 한 눈에 내려다보는 부엉이왕. 그의 눈길이 닿으면 광부가 벽을 잘못 뚫지 않는다.'],
      img: ['assets/dex/e09_1.png', 'assets/dex/e09_2.png', 'assets/dex/e09_3.png'],
      skills: [['owlHammer', 'peanutDig'], ['owlHammer', 'rockTalon', 'peanutDig'], ['rockTalon', 'peakDive', 'owlHammer']]
    },
    E10: {
      no: 'E-10', type: 'earth', role: 'vanguard', fruit: '흙열매', stages: 3,
      names: ['고인돌콩', '고인돌 정령', '고대 거신'],
      specialty: '산을 든 주먹', trait: '방어가 높은 적에게 주는 피해 +10%',
      dex: ['광산 밑에 잠든 옛 거인의 아기. 돌탁자 모자를 쓰고 느릿느릿 걷는다.',
            '고인돌을 어깨에 이고 걷는 정령. 잠들 때는 그 돌을 덮개 삼아 눕는다.',
            '옛 거인의 잠이 깬 모습. 고인돌이 왕관이 되고, 한 걸음에 땅이 한 번 크게 울린다.'],
      img: ['assets/dex/e10_1.png', 'assets/dex/e10_2.png', 'assets/dex/e10_3.png'],
      skills: [['mountainFist', 'brickGuard'], ['mountainFist', 'slabSlam', 'brickGuard'], ['slabSlam', 'ancientFist', 'mountainFist']],
      guardian: true
    },
    // ── v3: 바람(V) 10계열 1단계 ───────────────────────────────
    V01: {
      no: 'V-01', type: 'wind', role: 'bulwark', fruit: '솜열매', stages: 3,
      names: ['솜뭉치', '구름 양', '하늘 양떼왕'],
      specialty: '솜 방석', trait: '교체로 나온 1턴 받는 피해 -20%',
      dex: ['솜사탕처럼 몽글몽글한 양. 한 번 안으면 하루 종일 기분이 좋다.',
            '털이 구름으로 자란 양. 깎아 주면 작은 비가 한 번 내린다.',
            '하늘 위 양떼를 이끄는 양왕. 그가 뛰면 구름이 한 무리 따라 뛴다.'],
      img: ['assets/dex/a01_1.png', 'assets/dex/a01_2.png', 'assets/dex/a01_3.png'],
      skills: [['cottonCushion', 'spinCombo'], ['cottonCushion', 'cloudPillow', 'spinCombo'], ['cloudPillow', 'flockGuard', 'cottonCushion']]
    },
    V02: {
      no: 'V-02', type: 'wind', role: 'combo', fruit: '솜열매', stages: 3,
      names: ['바람개비콩', '바람개비 정령', '폭풍 바람개비'],
      specialty: '회전 연격', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['등에 바람개비가 달린 정령. 한 번 돌기 시작하면 좀처럼 멈추지 않는다.',
            '바람개비를 두 손에 하나씩 든 정령. 돌리는 속도로 기분을 알 수 있다.',
            '온몸에 거대한 바람개비가 달린 정령. 그가 서 있으면 고원에 바람이 멈추지 않는다.'],
      img: ['assets/dex/a02_1.png', 'assets/dex/a02_2.png', 'assets/dex/a02_3.png'],
      skills: [['spinCombo', 'swallowDive'], ['spinCombo', 'bladeSpin', 'swallowDive'], ['bladeSpin', 'stormTurbine', 'spinCombo']]
    },
    V03: {
      no: 'V-03', type: 'wind', role: 'vanguard', fruit: '솜열매', stages: 3,
      names: ['아기제비', '강바람 제비', '하늘 제비왕'],
      specialty: '제비 강습', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['봄을 물고 오는 아기 제비. 어디서든 꼭 우리 집 처마를 찾아온다.',
            '강 위를 낮게 나는 제비. 물을 스칠 때마다 물결이 한 줄씩 갈라진다.',
            '하늘 전체를 자기 강으로 삼은 제비왕. 날개를 펴면 구름이 옆으로 비켜선다.'],
      img: ['assets/dex/a03_1.png', 'assets/dex/a03_2.png', 'assets/dex/a03_3.png'],
      skills: [['swallowDive', 'glideCombo'], ['swallowDive', 'riverDive', 'glideCombo'], ['riverDive', 'kingDive', 'swallowDive']]
    },
    V04: {
      no: 'V-04', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 3,
      names: ['종이연', '하늘연', '백룡연'],
      specialty: '연줄 휘감기', trait: '적이 교체할 때 혼란 30%',
      dex: ['실이 끊기면 하늘 끝까지 가 버리는 종이연. 오늘은 아직 줄이 붙어 있다.',
            '몸집이 커진 연. 하늘로 다섯 번 돌면 비가 온다는 말이 있다.',
            '하얀 용 모양으로 뜬 큰 연. 하늘을 한 바퀴 돌면 그 밑 마을에 봄바람이 분다.'],
      img: ['assets/dex/a04_1.png', 'assets/dex/a04_2.png', 'assets/dex/a04_3.png'],
      skills: [['kiteTangle', 'skyStoop'], ['kiteTangle', 'skyString', 'skyStoop'], ['skyString', 'dragonKiteBind', 'kiteTangle']]
    },
    V05: {
      no: 'V-05', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 3,
      names: ['몽글이', '회오리 정령', '대선풍 정령'],
      specialty: '회오리 붙잡기', trait: '상태이상을 건 적의 방어 -10%',
      dex: ['작은 소용돌이 정령. 하품을 하면 곁에 있던 낙엽이 빙글 돈다.',
            '허리까지 닿는 회오리를 두른 정령. 곁에 서면 모자가 날아간다.',
            '고원의 바람을 몸 안에 담은 정령. 그가 몸을 풀면 하루 종일 선풍이 분다.'],
      img: ['assets/dex/a05_1.png', 'assets/dex/a05_2.png', 'assets/dex/a05_3.png'],
      skills: [['whirlGrab', 'spinCombo'], ['whirlGrab', 'vortexTrap', 'spinCombo'], ['vortexTrap', 'greatGale', 'whirlGrab']]
    },
    V06: {
      no: 'V-06', type: 'wind', role: 'combo', fruit: '솜열매', stages: 3,
      names: ['날개콩', '날다람쥐', '하늘다람쥐 왕'],
      specialty: '활공 연타', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['막을 펼쳐 활공하는 날다람쥐. 착지가 서툴러서 늘 굴러 도착한다.',
            '막이 커진 날다람쥐. 나무와 나무 사이를 세 번 튕겨 건넌다.',
            '하늘 숲의 나무 사이를 잇는 다람쥐왕. 그가 지나간 자리에 바람길이 남는다.'],
      img: ['assets/dex/a06_1.png', 'assets/dex/a06_2.png', 'assets/dex/a06_3.png'],
      skills: [['glideCombo', 'skyStoop'], ['glideCombo', 'glideStrike', 'skyStoop'], ['glideStrike', 'skyKingCombo', 'glideCombo']]
    },
    V07: {
      no: 'V-07', type: 'wind', role: 'healer', fruit: '솜열매', stages: 3,
      names: ['풍선콩', '풍선 정령', '하늘 풍선선단'],
      specialty: '숨 불어넣기', trait: '회복 기술 사용 시 아군 전체 HP 3% 추가 회복',
      dex: ['놓치면 하늘 끝까지 올라가는 풍선 정령. 줄은 꼭 두 손으로 잡아 두자.',
            '몸에 풍선을 여러 개 매단 정령. 오늘 몇 개인지 세다가 하루가 다 간다.',
            '풍선 수백 개로 하늘을 떠다니는 선단. 마을 잔치 날이면 하루 종일 하늘에 머문다.'],
      img: ['assets/dex/a07_1.png', 'assets/dex/a07_2.png', 'assets/dex/a07_3.png'],
      skills: [['breathIn', 'cottonCushion'], ['breathIn', 'balloonBreath', 'cottonCushion'], ['balloonBreath', 'fleetBreeze', 'breathIn']]
    },
    V08: {
      no: 'V-08', type: 'wind', role: 'burst', fruit: '솜열매', stages: 3,
      names: ['솜깃 매', '바람 매', '창공 매왕'],
      specialty: '급강하', trait: '기력이 가득할 때 위력 +15%',
      dex: ['솜 같은 깃에 날카로운 눈. 부드러운 척하다가 정확히 내리찍는다.',
            '깃이 바람을 가르도록 날카로워진 매. 활공 소리가 휘파람처럼 난다.',
            '창공을 나누어 가진 매왕. 그가 원을 그리면 그 아래는 모두 그의 사냥터다.'],
      img: ['assets/dex/a08_1.png', 'assets/dex/a08_2.png', 'assets/dex/a08_3.png'],
      skills: [['skyStoop', 'swallowDive'], ['skyStoop', 'windTalon', 'swallowDive'], ['windTalon', 'skyKingStoop', 'skyStoop']]
    },
    V09: {
      no: 'V-09', type: 'wind', role: 'disruptor', fruit: '솜열매', stages: 3,
      names: ['팔랑이', '바람나비', '폭풍나비 여왕'],
      specialty: '날갯바람 혼란', trait: '상태이상 지속 +1턴',
      dex: ['날갯짓마다 바람이 일어나는 나비. 한 번 팔랑이면 꽃이 다 흔들린다.',
            '날개에 소용돌이 무늬가 생긴 나비. 무늬를 보면 바람의 길을 알 수 있다.',
            '폭풍을 날개에 담은 나비 여왕. 팔랑일 때마다 고원에 회오리가 하나씩 생긴다.'],
      img: ['assets/dex/a09_1.png', 'assets/dex/a09_2.png', 'assets/dex/a09_3.png'],
      skills: [['wingFlutter', 'spinCombo'], ['wingFlutter', 'scaleDust', 'spinCombo'], ['scaleDust', 'queenGale', 'wingFlutter']]
    },
    V10: {
      no: 'V-10', type: 'wind', role: 'burst', fruit: '솜열매', stages: 3,
      names: ['산들바람', '바람의 눈', '천공 폭풍신'],
      specialty: '폭풍의 창', trait: 'HP가 낮을수록 바람 위력 상승 (최대 +25%)',
      dex: ['하늘을 감싼 거대한 바람의 눈의 아기. 아직은 산들바람 정도만 분다.',
            '하늘에 뜬 거대한 눈. 그 눈이 깜빡이면 하루 종일 바람이 방향을 바꾼다.',
            '하늘을 통째로 감싼 폭풍의 신. 한 번 눈을 뜨면 고원의 구름이 전부 그를 향해 돈다.'],
      img: ['assets/dex/a10_1.png', 'assets/dex/a10_2.png', 'assets/dex/a10_3.png'],
      skills: [['stormSpear', 'breathIn'], ['stormSpear', 'eyeGust', 'breathIn'], ['eyeGust', 'heavenSpear', 'stormSpear']],
      guardian: true
    },
    // ── v3: 번개(L) 10계열 1단계 ───────────────────────────────
    L01: {
      no: 'L-01', type: 'bolt', role: 'combo', fruit: '찌릿열매', stages: 3,
      names: ['찌릿이', '번개 다람쥐', '뇌전 다람쥐왕'],
      specialty: '찌릿 연타', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['볼주머니에 전기를 저장하는 다람쥐. 인사하려다 손끝이 자꾸 찌릿하다.',
            '볼주머니가 파랗게 빛나는 다람쥐. 모은 전기로 도토리를 한 번에 구워 먹는다.',
            '번개 협곡의 다람쥐왕. 꼬리를 한 번 흔들면 협곡의 전등이 전부 켜진다.'],
      img: ['assets/dex/t01_1.png', 'assets/dex/t01_2.png', 'assets/dex/t01_3.png'],
      skills: [['staticBeat', 'sparkCombo'], ['staticBeat', 'boltNibble', 'sparkCombo'], ['boltNibble', 'kingSpark', 'staticBeat']]
    },
    L02: {
      no: 'L-02', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 3,
      names: ['전지 구슬', '스파크 장어', '뇌룡 장어'],
      specialty: '감전 방전', trait: '기력이 가득할 때 위력 +15%',
      dex: ['물 밖에서도 감전되는 장어의 아기. 둥글게 말면 건전지처럼 딱 맞는다.',
            '몸이 길게 풀린 장어. 지나간 물길에 전기가 잠깐 남는다.',
            '협곡 강줄기를 다 감고 사는 장어. 몸을 세우면 강이 한 번 번쩍인다.'],
      img: ['assets/dex/t02_1.png', 'assets/dex/t02_2.png', 'assets/dex/t02_3.png'],
      skills: [['shockDischarge', 'thunderDrum'], ['shockDischarge', 'eelShock', 'thunderDrum'], ['eelShock', 'dragonEelBolt', 'shockDischarge']]
    },
    L03: {
      no: 'L-03', type: 'bolt', role: 'healer', fruit: '찌릿열매', stages: 3,
      names: ['건전지콩', '축전 정령', '뇌전 발전소'],
      specialty: '충전 나눔', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['다 쓰면 방전돼 눕는 축전 정령. 충전해 주면 하루 만에 다시 선다.',
            '몸에 코일을 감은 정령. 가만히 있어도 지지직 소리가 난다.',
            '협곡의 전기를 모아 나눠 주는 발전소 정령. 마을 전등은 모두 이 아이가 켠 것이다.'],
      img: ['assets/dex/t03_1.png', 'assets/dex/t03_2.png', 'assets/dex/t03_3.png'],
      skills: [['chargeShare', 'staticBeat'], ['chargeShare', 'coilCharge', 'staticBeat'], ['coilCharge', 'plantSurge', 'chargeShare']]
    },
    L04: {
      no: 'L-04', type: 'bolt', role: 'vanguard', fruit: '찌릿열매', stages: 3,
      names: ['구름병아리', '천둥 닭', '뇌명 대닭'],
      specialty: '뇌명 돌진', trait: '전투 첫 턴 기력 +5',
      dex: ['울면 그 자리에 벼락이 떨어지는 천둥 닭의 아기. 아직 목소리가 작다.',
            '벼슬이 붉게 빛나는 닭. 새벽마다 협곡에 작은 천둥을 한 번 남긴다.',
            '뇌운을 꼬리로 삼은 큰 닭. 한 번 울면 협곡의 구름이 전부 흩어진다.'],
      img: ['assets/dex/t04_1.png', 'assets/dex/t04_2.png', 'assets/dex/t04_3.png'],
      skills: [['thunderCharge', 'staticBeat'], ['thunderCharge', 'thunderPeck', 'staticBeat'], ['thunderPeck', 'roosterRoar', 'thunderCharge']]
    },
    L05: {
      no: 'L-05', type: 'bolt', role: 'combo', fruit: '찌릿열매', stages: 3,
      names: ['스파크냥', '번개 고양이', '뇌수 호랑이'],
      specialty: '스파크 연격', trait: '두 번째 공격마다 추가 피해 4',
      dex: ['털이 곤두서면 위험한 고양이. 기분이 좋아도 털은 자꾸 서 버린다.',
            '꼬리가 번개 모양으로 굳은 고양이. 밤에 보면 눈이 파랗게 빛난다.',
            '협곡의 번개를 몸에 두른 호랑이. 포효 한 번에 바위가 갈라진다.'],
      img: ['assets/dex/t05_1.png', 'assets/dex/t05_2.png', 'assets/dex/t05_3.png'],
      skills: [['sparkCombo', 'thunderCharge'], ['sparkCombo', 'sparkClaw', 'thunderCharge'], ['sparkClaw', 'tigerFury', 'sparkCombo']]
    },
    L06: {
      no: 'L-06', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 3,
      names: ['찌릿벌레', '번개 딱정벌레', '뇌광 사슴벌레'],
      specialty: '집게 방전', trait: '적 HP가 절반 이하일 때 위력 +15%',
      dex: ['집게에 전류가 흐르는 사슴벌레. 나무를 집을 때도 손이 찌릿하다.',
            '집게가 파랗게 빛나는 딱정벌레. 집으면 나무가 그 자리에서 탄다.',
            '협곡에서 가장 큰 사슴벌레. 집게를 벌리면 그 사이로 번개가 지나간다.'],
      img: ['assets/dex/t06_1.png', 'assets/dex/t06_2.png', 'assets/dex/t06_3.png'],
      skills: [['pincerBolt', 'thunderCharge'], ['pincerBolt', 'mandibleJolt', 'thunderCharge'], ['mandibleJolt', 'radiantPincer', 'pincerBolt']]
    },
    L07: {
      no: 'L-07', type: 'bolt', role: 'bulwark', fruit: '찌릿열매', stages: 3,
      names: ['보송이', '정전기 양', '뇌운 양왕'],
      specialty: '뭉치면 찌릿', trait: '물리 기술을 받으면 피해 -15%',
      dex: ['털을 쓰다듬으면 찌릿한 정전기 양. 그 찌릿함은 쓰다듬은 사람만 안다.',
            '털이 곤두선 채로 다니는 양. 비 오는 날엔 털이 스스로 빛난다.',
            '뇌운을 털로 뒤집어쓴 양왕. 그의 등에 올라서면 천둥이 발밑에서 울린다.'],
      img: ['assets/dex/t07_1.png', 'assets/dex/t07_2.png', 'assets/dex/t07_3.png'],
      skills: [['woolSpark', 'staticBeat'], ['woolSpark', 'woolCharge', 'staticBeat'], ['woolCharge', 'stormWool', 'woolSpark']]
    },
    L08: {
      no: 'L-08', type: 'bolt', role: 'disruptor', fruit: '찌릿열매', stages: 3,
      names: ['전구콩', '전등 정령', '뇌광 등대'],
      specialty: '섬광 눈부심', trait: '상태이상을 건 직후 그 적의 민첩 -10%',
      dex: ['밤길을 밝혀 주는 전등 정령. 졸리면 빛이 자꾸 깜빡거린다.',
            '몸 전체가 등이 된 정령. 머리 위 고리에 불을 밝혀 길을 비춘다.',
            '협곡 어귀를 지키는 등대 정령. 빛이 한 번 돌면 배가 길을 잃지 않는다.'],
      img: ['assets/dex/t08_1.png', 'assets/dex/t08_2.png', 'assets/dex/t08_3.png'],
      skills: [['flashDaze', 'chargeShare'], ['flashDaze', 'lampDaze', 'chargeShare'], ['lampDaze', 'beaconFlash', 'flashDaze']]
    },
    L09: {
      no: 'L-09', type: 'bolt', role: 'disruptor', fruit: '찌릿열매', stages: 3,
      names: ['둥둥이', '천둥북 정령', '우레 신북'],
      specialty: '우레 고동', trait: '상태이상 지속 +1턴',
      dex: ['두드리면 우레가 오는 천둥북 정령. 지금은 아주 작게 둥둥거린다.',
            '배에 북을 단 정령. 걸음마다 둥, 둥, 소리가 협곡에 메아리친다.',
            '협곡의 옛 제단에 놓인 큰 북. 한 번 울리면 사흘 뒤 비가 온다고 한다.'],
      img: ['assets/dex/t09_1.png', 'assets/dex/t09_2.png', 'assets/dex/t09_3.png'],
      skills: [['thunderDrum', 'flashDaze'], ['thunderDrum', 'drumRoll', 'flashDaze'], ['drumRoll', 'thunderOath', 'thunderDrum']]
    },
    L10: {
      no: 'L-10', type: 'bolt', role: 'burst', fruit: '찌릿열매', stages: 3,
      names: ['찌릿 도마뱀', '번개 도마뱀', '뇌룡'],
      specialty: '뇌정의 일격', trait: 'HP가 낮을수록 번개 위력 상승 (최대 +25%)',
      dex: ['협곡을 감싼 번개 용의 아기. 꼬리를 흔들면 협곡이 잠깐 반짝인다.',
            '등에 번개 비늘이 돋은 도마뱀. 절벽을 오를 때마다 전기가 튄다.',
            '협곡 전체를 몸으로 감은 번개 용. 눈을 뜨면 하늘에서 번개가 한 줄로 내려온다.'],
      img: ['assets/dex/t10_1.png', 'assets/dex/t10_2.png', 'assets/dex/t10_3.png'],
      skills: [['judgementBolt', 'shockDischarge'], ['judgementBolt', 'scaleSpark', 'shockDischarge'], ['scaleSpark', 'dragonJudgement', 'judgementBolt']],
      guardian: true
    },
    // ── v5: 얼음(I) · 독(P) · 빛(H) · 어둠(D) 1단계 40종 / v8: 얼음·독 20계열 2·3단계 완성(빛·어둠은 4차) ──
    I01: {
      no: 'I-01', type: 'ice', role: 'bulwark', fruit: '눈열매', stages: 3,
      names: ['눈뭉치', '눈사람', '설인 대왕'],
      specialty: '눈뭉치 몸', trait: '방어 기술을 쓴 턴 받는 피해 -20%',
      dex: ['당근 코가 자랑인 눈사람. 코가 길어서 문틈에 자주 끼인다.', '눈덩이 세 개를 차곡차곡 쌓아 올린 눈사람. 목도리를 두르자 왠지 어른스러워졌다고 한다.', '눈사람이 눈을 이기지 못하고 뒤집어쓴 설인의 왕. 왕관은 고드름이고, 발자국마다 눈보라가 남는다.'],
      img: ['assets/dex/i01_1.png', 'assets/dex/i01_2.png', 'assets/dex/i01_3.png'],
      skills: [['tackle', 'snowballBody'], ['snowballBody', 'snowPileWall'], ['snowPileWall', 'yetiWall', 'snowballBody']]
    },
    I02: {
      no: 'I-02', type: 'ice', role: 'vanguard', fruit: '눈열매', stages: 3,
      names: ['뒤뚱이', '아기펭귄', '빙하 펭귄왕'],
      specialty: '뒤뚱 돌진', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['뒤뚱뒤뚱 걷는 아기펭귄. 넘어져도 일어나서 다시 뒤뚱인다.', '뒤뚱이던 걸음이 제법 당당해진 아기펭귄. 물속에 들어가면 그 뒤뚱임이 사라진다.', '빙하의 왕좌에 앉은 펭귄왕. 눈보라가 몰아쳐도 발끝이 미끄러지지 않는다.'],
      img: ['assets/dex/i02_1.png', 'assets/dex/i02_2.png', 'assets/dex/i02_3.png'],
      skills: [['tackle', 'waddleRush'], ['waddleRush', 'bellySlide'], ['bellySlide', 'kingPenguinDive', 'waddleRush']]
    },
    I03: {
      no: 'I-03', type: 'ice', role: 'combo', fruit: '눈열매', stages: 3,
      names: ['눈여우', '서리 여우', '빙정 설여우'],
      specialty: '눈 속 연격', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['눈 속에 엎드리면 꼬리 끝만 보인다. 그 꼬리도 사실 눈처럼 하얗다.', '눈 위를 미끄러지듯 달리는 서리 여우. 꼬리 끝에 맺힌 서리가 길을 알려 준다.', '빙정을 이고 다니는 설여우. 꼬리를 한 번 치면 눈밭에 결정이 길게 남는다.'],
      img: ['assets/dex/i03_1.png', 'assets/dex/i03_2.png', 'assets/dex/i03_3.png'],
      skills: [['tackle', 'snowAmbush'], ['snowAmbush', 'frostCombo'], ['frostCombo', 'iceCrystalTail', 'snowAmbush']]
    },
    I04: {
      no: 'I-04', type: 'ice', role: 'burst', fruit: '눈열매', stages: 3,
      names: ['꼬마 북극곰', '빙하 곰', '서리 곰왕'],
      specialty: '얼음 낚시 강타', trait: '얼음 위에서 공격 위력 +15%',
      dex: ['구멍 뚫린 얼음 위에서 물고기를 기다리는 북극곰. 아직 한 마리도 못 잡았다.', '얼음 낚시를 제법 하는 빙하 곰. 아직 물고기는 못 잡았지만 가슴팍 얼음은 자랑거리다.', '서리 갑옷을 두른 곰왕. 얼음 구멍 하나만 있으면 겨울 내내 배가 부르다.'],
      img: ['assets/dex/i04_1.png', 'assets/dex/i04_2.png', 'assets/dex/i04_3.png'],
      skills: [['tackle', 'iceFishSmash'], ['iceFishSmash', 'glacierPaw'], ['glacierPaw', 'kingBearIceberg', 'iceFishSmash']]
    },
    I05: {
      no: 'I-05', type: 'ice', role: 'burst', fruit: '눈열매', stages: 3,
      names: ['고드름콩', '고드름 정령', '빙벽 정령'],
      specialty: '고드름 낙하', trait: 'HP가 낮을수록 얼음 위력 상승 (최대 +25%)',
      dex: ['처마 끝에 매달려 자는 고드름 정령. 봄이 오면 조금 슬프다.', '처마를 떠나 길로 내려온 고드름 정령. 머리에 인 고드름이 자라면 더 추워진다.', '빙벽을 통째로 세우는 정령. 지나가는 이는 그 벽에 이름을 하나씩 새기고 간다.'],
      img: ['assets/dex/i05_1.png', 'assets/dex/i05_2.png', 'assets/dex/i05_3.png'],
      skills: [['tackle', 'icicleDrop'], ['icicleDrop', 'icicleLance'], ['icicleLance', 'iceWallFall', 'icicleDrop']]
    },
    I06: {
      no: 'I-06', type: 'ice', role: 'combo', fruit: '눈열매', stages: 3,
      names: ['눈토끼', '서리 토끼', '월설 토끼왕'],
      specialty: '눈굴 연타', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['눈을 파서 집을 만드는 토끼. 집이 열두 개라 어디 사는지 본인도 헷갈린다.', '눈굴 열두 개를 잇는 지름길을 아는 서리 토끼. 귀끝에 눈이 앉아도 깜빡이지 않는다.', '달빛이 눈에 어리는 밤에만 나타나는 월설 토끼왕. 발자국이 달 모양으로 남는다.'],
      img: ['assets/dex/i06_1.png', 'assets/dex/i06_2.png', 'assets/dex/i06_3.png'],
      skills: [['tackle', 'snowBurrow'], ['snowBurrow', 'snowTunnelKick'], ['snowTunnelKick', 'moonSnowBarrage', 'snowBurrow']]
    },
    I07: {
      no: 'I-07', type: 'ice', role: 'healer', fruit: '눈열매', stages: 3,
      names: ['얼음붕어', '빙어', '빙하룡어'],
      specialty: '얼음물 냉찜질', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['얼음 밑에서도 헤엄치는 붕어. 차가운 물이 제일 편하다고 한다.', '얼음 밑 물길을 따라 헤엄치는 빙어. 지느러미가 얼음처럼 투명하다.', '얼음물이 몸에서 강이 되어 흐르는 빙하룡어. 비늘 하나가 호수 하나를 식힌다.'],
      img: ['assets/dex/i07_1.png', 'assets/dex/i07_2.png', 'assets/dex/i07_3.png'],
      skills: [['tackle', 'coldCompress'], ['coldCompress', 'icefinCare'], ['icefinCare', 'glacierBreath', 'coldCompress']]
    },
    I08: {
      no: 'I-08', type: 'ice', role: 'disruptor', fruit: '눈열매', stages: 3,
      names: ['눈송이', '눈꽃 정령', '눈꽃 대왕'],
      specialty: '눈꽃 뿌리기', trait: '상태이상 지속 +1턴',
      dex: ['눈송이를 엮어 만든 요정. 손끝이 닿은 곳엔 눈꽃이 하나씩 핀다.', '눈송이를 엮어 날개를 만든 눈꽃 정령. 손끝에서 눈꽃이 피면 그 자리가 겨울이 된다.', '눈꽃 한 송이로 들판을 덮는 대왕. 그의 웃음소리에 눈보라가 따라 춤춘다.'],
      img: ['assets/dex/i08_1.png', 'assets/dex/i08_2.png', 'assets/dex/i08_3.png'],
      skills: [['tackle', 'snowPetalFlurry'], ['snowPetalFlurry', 'petalFreeze'], ['petalFreeze', 'snowflowerStorm', 'snowPetalFlurry']]
    },
    I09: {
      no: 'I-09', type: 'ice', role: 'bulwark', fruit: '눈열매', stages: 3,
      names: ['솜털 맘모스', '매머드', '빙하 매머드왕'],
      specialty: '털 속 온기', trait: '방어 기술을 쓴 턴 받는 피해 -20%',
      dex: ['털 속에 온기를 품은 아기 매머드. 추운 날엔 꼬리 끝이 제일 따뜻하다.', '털이 두 배로 두꺼워진 매머드. 걸을 때마다 발밑이 파삭 소리를 낸다.', '빙하를 등에 이고 걷는 매머드왕. 엄니 사이에 겨울의 옛 노래가 걸려 있다.'],
      img: ['assets/dex/i09_1.png', 'assets/dex/i09_2.png', 'assets/dex/i09_3.png'],
      skills: [['tackle', 'furWarmth'], ['furWarmth', 'tuskGuard'], ['tuskGuard', 'mammothKingWall', 'furWarmth']]
    },
    I10: {
      no: 'I-10', type: 'ice', role: 'disruptor', fruit: '눈열매', stages: 3,
      names: ['서리 송이', '겨울의 어머니', '설국 여왕'],
      specialty: '눈보라 왕관', trait: '눈보라가 이어지는 동안 민첩 -20%',
      dex: ['겨울의 어머니가 잠든 자리에 남은 서리 송이. 아직 눈보라를 부르진 못한다.', '서리 송이에서 깨어난 겨울의 어머니. 아직 눈보라는 잠깐이지만, 그 잠깐이 사흘이다.', '설국의 왕좌를 지키는 여왕. 손을 들면 강이 멈추고, 내리면 겨울이 사흘 더 길어진다.'],
      img: ['assets/dex/i10_1.png', 'assets/dex/i10_2.png', 'assets/dex/i10_3.png'],
      skills: [['tackle', 'blizzardCrown'], ['blizzardCrown', 'frostVeil'], ['frostVeil', 'snowQueenCrown', 'blizzardCrown']],
      guardian: true
    },
    P01: {
      no: 'P-01', type: 'poison', role: 'vanguard', fruit: '독열매', stages: 3,
      names: ['독알', '독개구리', '맹독 왕개굴'],
      specialty: '독 돌진', trait: '전투 첫 턴 공격 위력 +15%',
      dex: ['만지면 따끔한 독개구리 알. 손대지 않아도 자꾸 굴러온다.', '알을 깨고 나온 독개구리. 만지면 여전히 따끔하지만 이제 웃으면서 앞발을 내민다.', '늪의 왕좌에 앉은 왕개굴. 울음소리 한 번에 늪 전체가 끓어오른다.'],
      img: ['assets/dex/p01_1.png', 'assets/dex/p01_2.png', 'assets/dex/p01_3.png'],
      skills: [['tackle', 'poisonRush'], ['poisonRush', 'toxicLeap'], ['toxicLeap', 'kingCroakCrush', 'poisonRush']]
    },
    P02: {
      no: 'P-02', type: 'poison', role: 'disruptor', fruit: '독열매', stages: 3,
      names: ['꼬물이', '독사', '맹독 살무사왕'],
      specialty: '맹독 이빨', trait: '상태이상 지속 +1턴',
      dex: ['혀끝이 갈라진 아기 독사. 갈라진 혀로 인사하는 게 버릇이다.', '혀를 갈라 인사하는 독사. 목을 세우면 그 자리가 조용해진다.', '살무사의 왕. 왕관을 쓴 목덜미 무늬를 본 이는 이미 독에 젖어 있다.'],
      img: ['assets/dex/p02_1.png', 'assets/dex/p02_2.png', 'assets/dex/p02_3.png'],
      skills: [['tackle', 'venomFang'], ['venomFang', 'venomCoil'], ['venomCoil', 'viperKingFang', 'venomFang']]
    },
    P03: {
      no: 'P-03', type: 'poison', role: 'burst', fruit: '독열매', stages: 3,
      names: ['집게콩', '독전갈', '사막 독전갈왕'],
      specialty: '집게 강타', trait: '방어를 무시하고 20% 추가 피해',
      dex: ['집게와 꼬리를 함께 쓰는 아기 전갈. 아직 둘 다 잘 못 다룬다.', '집게와 꼬리를 함께 쓰는 독전갈. 이제 둘 다 제법 능숙하다.', '사막의 독전갈왕. 집게 하나가 모래 언덕만 하고, 꼬리 끝에는 붉은 독이 맺힌다.'],
      img: ['assets/dex/p03_1.png', 'assets/dex/p03_2.png', 'assets/dex/p03_3.png'],
      skills: [['tackle', 'pincerBash'], ['pincerBash', 'tailStinger'], ['tailStinger', 'desertStingStorm', 'pincerBash']]
    },
    P04: {
      no: 'P-04', type: 'poison', role: 'disruptor', fruit: '독열매', stages: 3,
      names: ['실콩', '독거미', '맹독 거미여왕'],
      specialty: '거미줄 덫', trait: '상태이상 지속 +1턴',
      dex: ['실을 뽑아 공을 만드는 거미. 덫을 놓다가 자기가 걸려 잠든다.', '거미줄 공을 두 개까지 굴리는 독거미. 덫은 아직 자기가 먼저 걸린다.', '거미여왕. 그이 그물에 걸린 이는 하늘을 한 번도 보지 못한다.'],
      img: ['assets/dex/p04_1.png', 'assets/dex/p04_2.png', 'assets/dex/p04_3.png'],
      skills: [['tackle', 'webTrap'], ['webTrap', 'webSpit'], ['webSpit', 'queenWeb', 'webTrap']]
    },
    P05: {
      no: 'P-05', type: 'poison', role: 'healer', fruit: '독열매', stages: 3,
      names: ['곰팡이콩', '곰팡이 정령', '부패 군주'],
      specialty: '약곰팡이', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['축축한 곳에 사는 곰팡이 정령. 눅눅한 날에만 기분이 좋다.', '눅눅한 곳에서 몸집을 불린 곰팡이 정령. 기분이 좋으면 갓이 세 개까지 핀다.', '부패의 군주. 망토에서 떨어진 가루는 상처를 덮고, 동시에 독이 된다.'],
      img: ['assets/dex/p05_1.png', 'assets/dex/p05_2.png', 'assets/dex/p05_3.png'],
      skills: [['tackle', 'mildMold'], ['mildMold', 'moldWrap'], ['moldWrap', 'rotLordBloom', 'mildMold']]
    },
    P06: {
      no: 'P-06', type: 'poison', role: 'combo', fruit: '독열매', stages: 3,
      names: ['모기콩', '모기 정령', '흡혈 모기대왕'],
      specialty: '흡혈 연타', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['어디서나 귀에 앵앵거리는 모기 정령. 밤에만 부르면 대답한다.', '밤마다 앵앵거리며 돌아다니는 모기 정령. 이제 부르면 대답까지 한다.', '흡혈 모기대왕. 왕관을 쓴 뒤로는 앵앵거리지도 않고 조용히 다가온다.'],
      img: ['assets/dex/p06_1.png', 'assets/dex/p06_2.png', 'assets/dex/p06_3.png'],
      skills: [['tackle', 'bloodSip'], ['bloodSip', 'doubleSip'], ['doubleSip', 'kingSipCombo', 'bloodSip']]
    },
    P07: {
      no: 'P-07', type: 'poison', role: 'disruptor', fruit: '독열매', stages: 3,
      names: ['독꽃봉오리', '독꽃 요정', '맹독 꽃여왕'],
      specialty: '독꽃가루', trait: '상태이상 지속 +1턴',
      dex: ['예쁜 꽃에 맹독을 품은 봉오리. 향을 맡으면 하루가 아른아른하다.', '봉오리를 활짝 연 독꽃 요정. 예뻐진 만큼 향도 위험해졌다.', '꽃여왕. 꽃잎 하나가 떨어지면 그 자리에 독안개가 하루 남는다.'],
      img: ['assets/dex/p07_1.png', 'assets/dex/p07_2.png', 'assets/dex/p07_3.png'],
      skills: [['tackle', 'toxicPollen'], ['toxicPollen', 'sweetPoison'], ['sweetPoison', 'queenBloomToxin', 'toxicPollen']]
    },
    P08: {
      no: 'P-08', type: 'poison', role: 'combo', fruit: '독열매', stages: 3,
      names: ['꼬리콩', '독지네', '백족 지네왕'],
      specialty: '백발 연격', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['발이 백 개인 아기 지네. 신발은 아직 두 짝뿐이다.', '발이 더 늘어난 독지네. 신발은 여전히 두 짝뿐이고, 그래서 맨발이 제일 빠르다.', '백족의 왕. 지나간 자리에는 발자국 대신 독이 줄지어 남는다.'],
      img: ['assets/dex/p08_1.png', 'assets/dex/p08_2.png', 'assets/dex/p08_3.png'],
      skills: [['tackle', 'hundredLegs'], ['hundredLegs', 'legRush'], ['legRush', 'kingLegBarrage', 'hundredLegs']]
    },
    P09: {
      no: 'P-09', type: 'poison', role: 'bulwark', fruit: '독열매', stages: 3,
      names: ['복어콩', '독복어', '맹독 복어왕'],
      specialty: '가시 부풀리기', trait: '방어 기술을 쓴 턴 받는 피해 -20%',
      dex: ['부풀면 가시가 돋는 복어. 화가 나면 먼저 자기가 둥글어진다.', '부풀면 가시가 더 길어진 독복어. 화가 나면 먼저 자기가 둥글어진다.', '복어왕. 한 번 부풀면 늪 하나가 통째로 가시에 덮인다.'],
      img: ['assets/dex/p09_1.png', 'assets/dex/p09_2.png', 'assets/dex/p09_3.png'],
      skills: [['tackle', 'spikePuff'], ['spikePuff', 'spikeGuard'], ['spikeGuard', 'kingPuffWall', 'spikePuff']]
    },
    P10: {
      no: 'P-10', type: 'poison', role: 'bulwark', fruit: '독열매', stages: 3,
      names: ['늪방울', '늪 슬라임', '늪의 어미'],
      specialty: '늪의 진흙', trait: '방어 기술을 쓴 턴 받는 피해 -25%',
      dex: ['늪의 고대 어미가 잠든 자리에 맺힌 방울. 아직 말을 걸면 웅얼거린다.', '늪방울이 뭉쳐 만든 슬라임. 말을 걸면 이제 웅얼거림 대신 대답이 돌아온다.', '늪의 어미가 깨어났다. 진흙 한 줌이면 발이 붙고, 한숨이면 늪이 불어난다.'],
      img: ['assets/dex/p10_1.png', 'assets/dex/p10_2.png', 'assets/dex/p10_3.png'],
      skills: [['tackle', 'swampMud'], ['swampMud', 'mudCushion'], ['mudCushion', 'swampMotherMud', 'swampMud']],
      guardian: true
    },
    H01: {
      no: 'H-01', type: 'light', role: 'combo', fruit: '햇빛열매', stages: 3,
      names: ['반딧이', '반딧불 정령', '성광 반딧불왕'],
      specialty: '반딧불 연타', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['꽁무니가 등불인 반딧불 정령. 졸리면 불빛이 자꾸 깜빡인다.', '등불이 한 뼘은 커진 반딧불 정령. 밤길을 걷는 이를 만나면 앞장서서 데려다준다.', '성지의 밤을 맡은 반딧불왕. 등불에 이름을 적어 두면 다음 날 아침 그 걸음이 가벼워진다고 한다.'],
      img: ['assets/dex/s01_1.png', 'assets/dex/s01_2.png', 'assets/dex/s01_3.png'],
      skills: [['tackle', 'fireflyFlurry'], ['fireflyFlurry', 'fireflyBeam'], ['fireflyBeam', 'kingFlyFlurry', 'coronaHalo']]
    },
    H02: {
      no: 'H-02', type: 'light', role: 'healer', fruit: '햇빛열매', stages: 3,
      names: ['깃콩', '빛깃 요정', '성광 대천사'],
      specialty: '빛깃 회복', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['날개가 빛으로 된 요정. 깃털이 하나 빠지면 그 자리에 햇살이 남는다.', '날개가 두 겹으로 자란 빛깃 요정. 깃털을 하나 나눠 주면 그 사람의 하루가 가벼워진다.', '회색 대성당의 종이 울리면 내려오는 대천사. 다친 이를 보면 먼저 날개를 덮어 준다.'],
      img: ['assets/dex/s02_1.png', 'assets/dex/s02_2.png', 'assets/dex/s02_3.png'],
      skills: [['tackle', 'lightFeather'], ['lightFeather', 'featherWrap'], ['featherWrap', 'archangelLight', 'featherAegis']]
    },
    H03: {
      no: 'H-03', type: 'light', role: 'bulwark', fruit: '햇빛열매', stages: 3,
      names: ['해바라기콩', '해바라기 정령', '태양 해바라기왕'],
      specialty: '해바라기 방패', trait: '방어 기술을 쓴 턴 받는 피해 -20%',
      dex: ['해를 따라 고개를 돌리는 해바라기 정령. 흐린 날엔 조금 시무룩하다.', '줄기가 단단해져 걸어 다니는 해바라기 정령. 고개를 돌릴 때마다 꽃판이 커진다.', '해를 등에 진 해바라기왕. 그 앞에 서면 누구든 그림자 하나만큼은 따뜻해진다.'],
      img: ['assets/dex/s03_1.png', 'assets/dex/s03_2.png', 'assets/dex/s03_3.png'],
      skills: [['tackle', 'sunflowerShield'], ['sunflowerShield', 'petalGuard'], ['petalGuard', 'sunPetalWall', 'seedBurst']]
    },
    H04: {
      no: 'H-04', type: 'light', role: 'vanguard', fruit: '햇빛열매', stages: 3,
      names: ['햇빛 고양이', '백사자', '태양 사자왕'],
      specialty: '햇빛 돌진', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['갈기에 햇빛을 머금은 아기 사자. 볕 좋은 자리를 늘 먼저 차지한다.', '갈기가 자라 목덜미를 덮은 백사자. 볕이 드는 자리를 늘 먼저 차지한다.', '해가 지지 않는 언덕의 사자왕. 갈기 한 번 흔들면 그 자리에 여름이 하루 더 머문다.'],
      img: ['assets/dex/s04_1.png', 'assets/dex/s04_2.png', 'assets/dex/s04_3.png'],
      skills: [['tackle', 'sunbeamRush'], ['sunbeamRush', 'lionPounce'], ['lionPounce', 'sunLionCharge', 'maneFlare']]
    },
    H05: {
      no: 'H-05', type: 'light', role: 'burst', fruit: '햇빛열매', stages: 3,
      names: ['유리콩', '프리즘 정령', '프리즘 수호신'],
      specialty: '프리즘 굴절광', trait: '기력이 가득할 때 위력 +15%',
      dex: ['빛을 쪼개 무지개를 만드는 유리 정령. 유리에 비친 제 얼굴을 좋아한다.', '각이 여섯으로 늘어난 프리즘 정령. 손을 흔들면 주변에 무지개 조각이 잠깐 맺힌다.', '성지의 빛을 일곱 갈래로 나눠 지키는 수호신. 그 몸에 비친 것은 숨길 수 없다.'],
      img: ['assets/dex/s05_1.png', 'assets/dex/s05_2.png', 'assets/dex/s05_3.png'],
      skills: [['tackle', 'prismBeam'], ['prismBeam', 'prismShard'], ['prismShard', 'guardianPrism', 'rainbowSplit']]
    },
    H06: {
      no: 'H-06', type: 'light', role: 'healer', fruit: '햇빛열매', stages: 3,
      names: ['꼬마 유니콘', '은빛 유니콘', '성광 유니콘왕'],
      specialty: '치유의 뿔', trait: '회복 기술 사용 시 아군 전체 HP 3% 추가 회복',
      dex: ['뿔에 치유의 빛이 맺히는 아기 유니콘. 아직 뿔이 짧아 조금 자란다.', '뿔이 은빛으로 자란 유니콘. 달빛 아래에서만 갈기를 빗는다.', '성광이 뿔에 내려앉은 유니콘왕. 지나간 자리에는 은빛 발자국이 사흘 남는다.'],
      img: ['assets/dex/s06_1.png', 'assets/dex/s06_2.png', 'assets/dex/s06_3.png'],
      skills: [['tackle', 'healingHorn'], ['healingHorn', 'silverHorn'], ['silverHorn', 'kingHornLight', 'hornAegis']]
    },
    H07: {
      no: 'H-07', type: 'light', role: 'disruptor', fruit: '햇빛열매', stages: 3,
      names: ['별콩', '별빛 정령', '별자리 수호신'],
      specialty: '별가루 눈부심', trait: '상태이상 지속 +1턴',
      dex: ['별가루를 흩뿌리는 정령. 재채기하면 그 자리에 별이 내린다.', '별가루를 몸에 두른 별빛 정령. 재채기를 하면 그 자리에 작은 별이 하나 맺힌다.', '밤하늘의 별을 이어 지도를 그리는 수호신. 그 지팡이 끝에는 늘 별이 하나 걸려 있다.'],
      img: ['assets/dex/s07_1.png', 'assets/dex/s07_2.png', 'assets/dex/s07_3.png'],
      skills: [['tackle', 'starDust'], ['starDust', 'starShower'], ['starShower', 'constellationBolt', 'starGaze']]
    },
    H08: {
      no: 'H-08', type: 'light', role: 'combo', fruit: '햇빛열매', stages: 3,
      names: ['꼬마 백조', '빛깃 백조', '성천 백조왕'],
      specialty: '물결 날갯짓', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['물 위에 빛의 길을 남기는 아기 백조. 아직은 조금 미끄러진다.', '날개 끝에 빛이 맺힌 백조. 물 위를 지나면 한동안 길이 남는다.', '성천의 물을 거슬러 오르는 백조왕. 왕관을 흔들면 강이 한 번 잔잔해진다.'],
      img: ['assets/dex/s08_1.png', 'assets/dex/s08_2.png', 'assets/dex/s08_3.png'],
      skills: [['tackle', 'waveWing'], ['waveWing', 'swanWing'], ['swanWing', 'kingSwanWing', 'calmWaterWay']]
    },
    H09: {
      no: 'H-09', type: 'light', role: 'disruptor', fruit: '햇빛열매', stages: 3,
      names: ['나팔콩', '빛나팔 정령', '심판의 나팔'],
      specialty: '나팔 굉음', trait: '상태이상 지속 +1턴',
      dex: ['소리로 빛을 만드는 나팔 정령. 아침마다 아주 작게 불어 대며 깨운다.', '나팔이 몸만 해진 빛나팔 정령. 아침마다 조금 더 크게 불어 대며 깨운다.', '하루의 끝을 알리는 심판의 나팔. 소리가 그치면 어제 일은 어제 것으로 돌아간다.'],
      img: ['assets/dex/s09_1.png', 'assets/dex/s09_2.png', 'assets/dex/s09_3.png'],
      skills: [['tackle', 'hornBlast'], ['hornBlast', 'lightFanfare'], ['lightFanfare', 'judgementHorn', 'hornResonance']]
    },
    H10: {
      no: 'H-10', type: 'light', role: 'disruptor', fruit: '햇빛열매', stages: 3,
      names: ['회색 망울', '빛을 삼킨 거울', '무광 거울신'],
      specialty: '빛을 삼킨 거울', trait: '상태이상 지속 +1턴',
      dex: ['성지의 빛을 삼켜 버린 거울이 굳어 버린 망울. 아직 아무것도 비추지 못한다.', '거울면이 천천히 드러난 망울. 무엇을 비추려 해도 끝내 비추지 못한다.', '성지의 빛을 다 삼켜 버린 거울신. 그 앞에 서면 내 얼굴이 아주 잠깐 보였다가 사라진다.'],
      img: ['assets/dex/s10_1.png', 'assets/dex/s10_2.png', 'assets/dex/s10_3.png'],
      skills: [['tackle', 'mirrorDevour'], ['mirrorDevour', 'mirrorStare'], ['mirrorStare', 'voidMirror', 'mirrorCage']],
      guardian: true
    },
    D01: {
      no: 'D-01', type: 'dark', role: 'combo', fruit: '달열매', stages: 3,
      names: ['그림자콩', '그림자 고양이', '흑월 표범왕'],
      specialty: '그림자 연격', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['발소리가 없는 그림자 고양이. 어디서 나타났는지 아무도 모른다.', '발소리 없이 자란 그림자 고양이. 그림자 사이로 걸으면 발자국도 남지 않는다.', '흑월이 뜨는 밤에만 모습을 보이는 표범왕. 달이 가려지면 그 반대로 커진다.'],
      img: ['assets/dex/d01_1.png', 'assets/dex/d01_2.png', 'assets/dex/d01_3.png'],
      skills: [['tackle', 'shadowFlurry'], ['shadowFlurry', 'shadowPounce'], ['shadowPounce', 'leopardFlurry', 'crescentClaw']]
    },
    D02: {
      no: 'D-02', type: 'dark', role: 'vanguard', fruit: '달열매', stages: 3,
      names: ['꼬마박쥐', '그림자 박쥐', '흑익 군주'],
      specialty: '밤하늘 강습', trait: '전투 첫 턴 선제 공격 위력 +20%',
      dex: ['밤하늘의 조각 같은 박쥐. 낮에는 지붕 밑에서 대롱대롱 잔다.', '날개가 제법 커진 그림자 박쥐. 밤하늘을 조각처럼 가르고 다닌다.', '밤하늘의 주인 흑익 군주. 날개를 펴면 그 아래가 곧 밤이 된다.'],
      img: ['assets/dex/d02_1.png', 'assets/dex/d02_2.png', 'assets/dex/d02_3.png'],
      skills: [['tackle', 'nightRaid'], ['nightRaid', 'wingDive'], ['wingDive', 'lordNightRaid', 'wingGale']]
    },
    D03: {
      no: 'D-03', type: 'dark', role: 'disruptor', fruit: '달열매', stages: 3,
      names: ['까망이', '어둠 까마귀', '흑월 까마귀왕'],
      specialty: '반짝이 훔치기', trait: '상태이상 지속 +1턴',
      dex: ['반짝이는 것만 모으는 아기 까마귀. 주머니엔 유리 조각이 가득하다.', '주머니가 세 개로 늘어난 어둠 까마귀. 반짝이를 훔친 뒤엔 꼭 돌려준다.', '흑월 아래 창고를 지키는 까마귀왕. 잃어버린 물건을 모아 두고 주인을 기다린다.'],
      img: ['assets/dex/d03_1.png', 'assets/dex/d03_2.png', 'assets/dex/d03_3.png'],
      skills: [['tackle', 'shinySnatch'], ['shinySnatch', 'featherStorm'], ['featherStorm', 'ravenKingSnatch', 'beakFlurry']]
    },
    D04: {
      no: 'D-04', type: 'dark', role: 'healer', fruit: '달열매', stages: 3,
      names: ['달그림자 토끼', '초승달 토끼', '흑월 토끼왕'],
      specialty: '달빛 잠', trait: '회복 기술 사용 시 상태이상 1개 해제',
      dex: ['달빛을 따라 폴짝이는 초승달 토끼. 이마의 달은 밤마다 조금씩 찬다.', '이마의 달이 반쯤 찬 초승달 토끼. 달빛을 따라 폴짝이면 어디든 하루 만에 닿는다.', '흑월이 뜨면 보름달을 데리고 오는 토끼왕. 그가 잠든 자리의 밤은 유난히 깊다.'],
      img: ['assets/dex/d04_1.png', 'assets/dex/d04_2.png', 'assets/dex/d04_3.png'],
      skills: [['tackle', 'moonNap'], ['moonNap', 'crescentBless'], ['crescentBless', 'rabbitNap', 'moonHop']]
    },
    D05: {
      no: 'D-05', type: 'dark', role: 'disruptor', fruit: '달열매', stages: 3,
      names: ['인형콩', '저주 인형', '망령 인형왕'],
      specialty: '저주 걸기', trait: '상태이상 지속 +1턴',
      dex: ['버려진 인형에 깃든 영혼. 꿰맨 눈이지만 웃는 건 진짜다.', '꿰맨 자국이 자라난 저주 인형. 화가 나면 제 옷자락에 바늘을 꽂는다.', '버려진 인형들의 왕. 밤마다 잃어버린 주인을 찾아 문 앞에 서 있다고 한다.'],
      img: ['assets/dex/d05_1.png', 'assets/dex/d05_2.png', 'assets/dex/d05_3.png'],
      skills: [['tackle', 'hexCurse'], ['hexCurse', 'dollStitch'], ['dollStitch', 'ghostDollCurse', 'dollCapeGuard']]
    },
    D06: {
      no: 'D-06', type: 'dark', role: 'burst', fruit: '달열매', stages: 3,
      names: ['그림자 새끼늑대', '어둠 늑대', '흑월 늑대왕'],
      specialty: '무리 사냥', trait: '같은 적을 연속 공격하면 위력 +8% (최대 3회)',
      dex: ['무리로 사냥하는 어둠 늑대의 새끼. 아직 혼자서는 사냥을 못 한다.', '혼자서도 사냥을 나서는 어둠 늑대. 무리보다 한 발 먼저 그림자에 들어간다.', '흑월의 언덕에 오르는 늑대왕. 울음소리가 닿는 곳까지가 그의 사냥터다.'],
      img: ['assets/dex/d06_1.png', 'assets/dex/d06_2.png', 'assets/dex/d06_3.png'],
      skills: [['tackle', 'packHunt'], ['packHunt', 'wolfBite'], ['wolfBite', 'kingWolfPack', 'moonHowl']]
    },
    D07: {
      no: 'D-07', type: 'dark', role: 'burst', fruit: '달열매', stages: 3,
      names: ['낫콩', '그림자 사신', '흑월 사신왕'],
      specialty: '낫 베기', trait: '방어를 무시하고 20% 추가 피해',
      dex: ['낫을 든 그림자 사신. 낫이 몸보다 커서 자꾸 발에 걸린다.', '낫을 제법 길게 든 그림자 사신. 아직은 풀만 베지만 어쩐지 위엄이 있다.', '흑월이 기울 때 일을 마치는 사신왕. 그의 낫에 걸린 것은 다만 하루의 피로뿐이다.'],
      img: ['assets/dex/d07_1.png', 'assets/dex/d07_2.png', 'assets/dex/d07_3.png'],
      skills: [['tackle', 'scytheSlash'], ['scytheSlash', 'reaperSlash'], ['reaperSlash', 'kingReaperScythe', 'soulBind']]
    },
    D08: {
      no: 'D-08', type: 'dark', role: 'combo', fruit: '달열매', stages: 3,
      names: ['흑꼬물이', '그림자 뱀', '흑월 뱀왕'],
      specialty: '그림자 물기', trait: '같은 기술을 연속 사용하면 위력 +10% (최대 3회)',
      dex: ['그림자 사이를 헤엄치는 뱀. 불빛 아래에서만 잠깐 보인다.', '몸이 길어진 그림자 뱀. 그림자와 그림자 사이를 헤엄쳐 건넌다.', '흑월의 왕관을 이고 있는 뱀왕. 그이 비늘에 달이 한 조각 걸려 있다.'],
      img: ['assets/dex/d08_1.png', 'assets/dex/d08_2.png', 'assets/dex/d08_3.png'],
      skills: [['tackle', 'shadowBite'], ['shadowBite', 'shadowCoil'], ['shadowCoil', 'kingSnakeBite', 'serpentStrike']]
    },
    D09: {
      no: 'D-09', type: 'dark', role: 'bulwark', fruit: '달열매', stages: 3,
      names: ['안개콩', '안개 정령', '흑안개 군주'],
      specialty: '안개 장막', trait: '방어 기술을 쓴 턴 받는 피해 -20%',
      dex: ['밤안개가 뭉친 정령. 안개 속에선 누구도 이 아이를 찾지 못한다.', '몸집을 불린 안개 정령. 밤이 깊어질수록 조금씩 두꺼워진다.', '산 하나를 통째로 안개로 덮는 군주. 그 안에서는 누구도 길을 잃지 않는다—집으로만 돌아간다.'],
      img: ['assets/dex/d09_1.png', 'assets/dex/d09_2.png', 'assets/dex/d09_3.png'],
      skills: [['tackle', 'mistVeil'], ['mistVeil', 'mistWall'], ['mistWall', 'darkFogVeil', 'fogChill']]
    },
    D10: {
      no: 'D-10', type: 'dark', role: 'burst', fruit: '달열매', stages: 3,
      names: ['달먹이', '월식 용', '월식신'],
      specialty: '달을 삼킨 이빨', trait: 'HP가 낮을수록 어둠 위력 상승 (최대 +25%)',
      dex: ['달을 삼킨 용의 아기. 아직은 초승달 한 조각밖에 못 먹는다.', '초승달 한 조각을 다 먹고 자란 월식 용. 가슴팍에 달이 걸려 있고, 한쪽이 가려져 있다.', '달을 통째로 삼킨 월식신. 그가 하품을 하면 세상이 잠깐 어두워졌다가 돌아온다.'],
      img: ['assets/dex/d10_1.png', 'assets/dex/d10_2.png', 'assets/dex/d10_3.png'],
      skills: [['tackle', 'moonEaterFang'], ['moonEaterFang', 'eclipseBreath'], ['eclipseBreath', 'eclipseJudgement', 'eclipseCrush']],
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
