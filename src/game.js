(() => {
  'use strict';

  // ───────────────────────── DOM ─────────────────────────
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const ui = {
    round: $('roundText'), score: $('scoreText'), bots: $('botText'),
    hero: $('heroValue'), hp: $('hpValue'), hpFill: $('hpFill'),
    ammo: $('ammoValue'), ammoFill: $('ammoFill'),
    charge: $('chargeValue'), chargeFill: $('chargeFill'),
    sound: $('soundButton'), pause: $('pauseButton'),
    menu: $('menuOverlay'), result: $('resultOverlay'),
    resultTitle: $('resultTitle'), resultBody: $('resultBody'), restart: $('restartButton'),
    modeTabs: $('modeTabs'),
    lobby: $('lobbyOverlay'), plate: $('heroPlate'), plateRarity: $('plateRarity'), plateName: $('plateName'),
    plateTrophies: $('plateTrophies'), plateSkills: $('plateSkills'), totalTrophies: $('totalTrophies'),
    trophyPill: $('trophyPill'), mapButton: $('mapButton'), mapThumb: $('mapThumb'), mapName: $('mapName'), playButton: $('playButton'), roadButton: $('roadButton'), recordButton: $('recordButton'),
    saveStatus: $('saveStatus'), menuClose: $('menuClose'), panel: $('panelOverlay'), panelTitle: $('panelTitle'),
    panelBody: $('panelBody'), panelClose: $('panelClose'), resultTrophy: $('resultTrophy'),
    tech: $('techValue'), techFill: $('techFill'), techLabel: $('techLabel'),
    evoStat: $('evoStat'), evoValue: $('evoValue'), evoFill: $('evoFill'), evoLabel: $('evoLabel'),
    coins: $('coinValue'), sp: $('spValue'), evoButton: $('evoButton'), plateEvo: $('plateEvo'),
    search: $('searchInput'), tabs: $('rarityTabs'), grid: $('characterGrid'), count: $('countText'),
  };

  // ───────────────────────── 데이터 ─────────────────────────
  const RARITIES = [
    { id: 'common', name: '일반', color: '#9fb4c7' },
    { id: 'rare', name: '희귀', color: '#4ade80' },
    { id: 'super', name: '초희귀', color: '#38bdf8' },
    { id: 'epic', name: '영웅', color: '#c084fc' },
    { id: 'mythic', name: '신화', color: '#f87171' },
    { id: 'legend', name: '전설', color: '#facc15' },
  ];
  const rarityOf = (id) => RARITIES.find((r) => r.id === id);

  // atk: count 발사수, spread 퍼짐(rad), burst 연사 간격, dmg, range, speed, reload(탄 1발 충전 시간), r 탄 크기
  //      pierce 관통, bounce 튕김 횟수, lob 투척 폭발 반경, slow 감속 시간
  const HEROES = [
    { id: 'luna', name: '루나', rarity: 'common', color: '#f59e0b', tags: '산탄 · 근거리 압박', hp: 4100, speed: 190,
      atk: { count: 5, spread: 0.55, dmg: 340, range: 340, speed: 950, reload: 1.5, r: 6 },
      sup: { type: 'blast', name: '폭풍 산탄', desc: '넓고 강력한 산탄 일제사격' } },
    { id: 'bolt', name: '볼트', rarity: 'common', color: '#fde047', tags: '연사 · 중거리', hp: 3900, speed: 200,
      atk: { count: 4, burst: 0.08, spread: 0.1, dmg: 360, range: 520, speed: 1200, reload: 1.2, r: 5 },
      sup: { type: 'nova', count: 14, dmg: 750, name: '전류 폭발', desc: '사방으로 전기탄 발사' } },
    { id: 'miro', name: '미로', rarity: 'common', color: '#94a3b8', tags: '저격 · 장거리', hp: 3500, speed: 185,
      atk: { count: 1, dmg: 1530, range: 760, speed: 1500, reload: 1.9, r: 7 },
      sup: { type: 'beam', dmg: 3050, name: '관통 레일건', desc: '모든 적을 꿰뚫는 거대한 탄환' } },
    { id: 'pumpkin', name: '펌킨', rarity: 'rare', color: '#fb923c', tags: '투척 · 벽 넘기기', hp: 2800, speed: 180,
      atk: { count: 1, lob: 95, dmg: 880, range: 560, speed: 0, reload: 1.6, r: 11 },
      sup: { type: 'bomb', radius: 190, dmg: 2050, name: '호박 대폭탄', desc: '넓은 범위를 폭파하는 폭탄' } },
    { id: 'taco', name: '타코', rarity: 'rare', color: '#a16207', tags: '근접 · 탱커', hp: 6400, speed: 205,
      atk: { count: 3, spread: 0.9, dmg: 560, range: 150, speed: 800, reload: 1.0, r: 13, pierce: true },
      sup: { type: 'dash', dmg: 1450, dist: 420, name: '돌진 박치기', desc: '조준 방향으로 돌진하며 피해' } },
    { id: 'pin', name: '핀', rarity: 'rare', color: '#2dd4bf', tags: '도탄 · 벽 활용', hp: 4100, speed: 195,
      atk: { count: 3, spread: 0.2, dmg: 450, range: 640, speed: 1050, reload: 1.3, r: 6, bounce: 2 },
      sup: { type: 'nova', count: 12, dmg: 660, bounce: 2, name: '핀볼 폭풍', desc: '벽에 튕기는 탄을 사방으로' } },
    { id: 'sera', name: '세라', rarity: 'super', color: '#f9a8d4', tags: '회복 · 지원', hp: 4200, speed: 190,
      atk: { count: 3, spread: 0.3, dmg: 480, range: 520, speed: 900, reload: 1.5, r: 7 },
      sup: { type: 'heal', amount: 0.55, dmg: 1000, radius: 210, name: '생명의 파동', desc: '체력 회복 + 주변 적 피해' } },
    { id: 'cooper', name: '쿠퍼', rarity: 'super', color: '#60a5fa', tags: '포탑 · 거점 방어', hp: 4900, speed: 185,
      atk: { count: 1, dmg: 870, range: 580, speed: 1200, reload: 1.05, r: 7 },
      sup: { type: 'turret', dmg: 420, hp: 2600, name: '자동 포탑', desc: '적을 자동으로 쏘는 포탑 설치' } },
    { id: 'rex', name: '렉스', rarity: 'super', color: '#84cc16', tags: '관통 · 라인 제압', hp: 4800, speed: 190,
      atk: { count: 1, dmg: 950, range: 600, speed: 950, reload: 1.5, r: 11, pierce: true },
      sup: { type: 'blast', name: '공룡 포효', desc: '관통탄 여러 발을 부채꼴로' } },
    { id: 'nova', name: '노바', rarity: 'epic', color: '#a78bfa', tags: '광역 · 원형 폭발', hp: 3900, speed: 200,
      atk: { count: 3, spread: 0.25, dmg: 500, range: 560, speed: 1050, reload: 1.3, r: 7 },
      sup: { type: 'nova', count: 22, dmg: 800, name: '초신성', desc: '거대한 원형 탄막' } },
    { id: 'jin', name: '진', rarity: 'epic', color: '#475569', tags: '암살 · 돌진', hp: 4300, speed: 225,
      atk: { count: 2, spread: 0.35, dmg: 680, range: 220, speed: 900, reload: 0.9, r: 10, pierce: true },
      sup: { type: 'dash', dmg: 2100, dist: 520, name: '그림자 베기', desc: '빠르게 돌진하며 베기' } },
    { id: 'iron', name: '아이언', rarity: 'epic', color: '#9ca3af', tags: '방어막 · 탱커', hp: 6800, speed: 185,
      atk: { count: 6, spread: 0.7, dmg: 230, range: 290, speed: 900, reload: 1.6, r: 6 },
      sup: { type: 'shield', dur: 4.5, name: '강철 방패', desc: '받는 피해 60% 감소 + 이동속도 증가' } },
    { id: 'aurora', name: '오로라', rarity: 'mythic', color: '#7dd3fc', tags: '빙결 · 감속', hp: 4000, speed: 195,
      atk: { count: 1, dmg: 880, range: 640, speed: 1000, reload: 1.4, r: 9, slow: 1.2 },
      sup: { type: 'bomb', radius: 230, dmg: 1550, slow: 3, name: '절대 영도', desc: '넓은 범위를 얼려 감속' } },
    { id: 'blaze', name: '블레이즈', rarity: 'mythic', color: '#ef4444', tags: '화염 · 다단 관통', hp: 4800, speed: 200,
      atk: { count: 7, spread: 0.45, dmg: 205, range: 330, speed: 820, reload: 1.05, r: 8, pierce: true },
      sup: { type: 'blast', name: '화염 폭풍', desc: '거대한 불길을 내뿜기' } },
    { id: 'zenith', name: '제니스', rarity: 'legend', color: '#fbbf24', tags: '유성 · 광역 폭격', hp: 3700, speed: 195,
      atk: { count: 2, burst: 0.12, spread: 0.06, dmg: 640, range: 620, speed: 1200, reload: 1.3, r: 7 },
      sup: { type: 'storm', count: 7, radius: 110, dmg: 1150, name: '유성우', desc: '조준 지점에 유성 7개 낙하' } },
    { id: 'eclipse', name: '이클립스', rarity: 'legend', color: '#6d28d9', tags: '순간이동 · 도탄', hp: 3700, speed: 210,
      atk: { count: 3, spread: 0.4, dmg: 430, range: 420, speed: 1100, reload: 1.1, r: 7, bounce: 1 },
      sup: { type: 'blink', dist: 460, dmg: 1350, radius: 180, name: '일식', desc: '순간이동 후 주변 폭발' } },
    // ── 추가 캐릭터: 모두 고유한 공격·궁극기 (atk.kind / sup.type 참고) ──
    { id: 'kiwi', name: '키위', rarity: 'common', color: '#84cc16', tags: '부메랑 · 회오리', hp: 4100, speed: 215,
      atk: { kind: 'boomerang', count: 1, dmg: 580, range: 430, speed: 900, reload: 1.2, r: 10, pierce: true },
      sup: { type: 'tornado', dmg: 1200, radius: 105, dur: 3, name: '회오리 바람', desc: '적을 빨아들이며 앞으로 나아가는 회오리' } },
    { id: 'mochi', name: '모찌', rarity: 'rare', color: '#fda4af', tags: '끈적 웅덩이 · 장벽', hp: 3300, speed: 185,
      atk: { kind: 'puddle', count: 1, lob: 80, dmg: 480, range: 520, speed: 0, reload: 1.5, r: 11, slow: 1.2, puddle: { r: 85, dur: 2.5, dps: 300 } },
      sup: { type: 'wall', dmg: 600, name: '찹쌀 장벽', desc: '앞에 6초간 길을 막는 끈적한 벽을 세움' } },
    { id: 'rook', name: '루크', rarity: 'rare', color: '#0ea5e9', tags: '연쇄 번개 · 기절', hp: 2500, speed: 190,
      atk: { kind: 'chain', count: 1, dmg: 430, range: 560, speed: 0, reload: 1.4, hops: 2 },
      sup: { type: 'chainstorm', dmg: 650, radius: 520, hops: 6, name: '연쇄 번개 폭풍', desc: '주변 적을 번개로 줄줄이 감전·기절' } },
    { id: 'golem', name: '골렘', rarity: 'super', color: '#a8a29e', tags: '지진파 · 굴러가는 바위', hp: 7100, speed: 178,
      atk: { kind: 'wave', count: 1, dmg: 610, range: 340, speed: 650, reload: 1.2, r: 14, pierce: true, grow: 3.2, knock: 260 },
      sup: { type: 'boulder', dmg: 1600, name: '굴러가는 바위', desc: '거대한 바위를 굴려 적을 깔아뭉개고 밀쳐냄' } },
    { id: 'vega', name: '베가', rarity: 'epic', color: '#22d3ee', tags: '즉발 레이저 · 쓸기', hp: 2500, speed: 190,
      atk: { kind: 'laser', count: 1, dmg: 830, range: 780, speed: 0, reload: 1.8 },
      sup: { type: 'sweep', dmg: 1450, name: '별빛 쓸기', desc: '레이저로 넓은 부채꼴을 한 번에 쓸어버림' } },
    { id: 'ember', name: '엠버', rarity: 'epic', color: '#f97316', tags: '화염구 · 불길', hp: 3700, speed: 200,
      atk: { kind: 'fireball', count: 1, dmg: 540, range: 500, speed: 780, reload: 1.3, r: 12, blast: 78, burn: 2.5 },
      sup: { type: 'firewall', dmg: 500, name: '불의 길', desc: '조준 방향으로 4초간 타오르는 불길을 깔아 둠' } },
    { id: 'frost', name: '서리', rarity: 'mythic', color: '#bae6fd', tags: '분열 얼음 · 빙결', hp: 4000, speed: 195,
      atk: { kind: 'split', count: 1, dmg: 630, range: 520, speed: 1000, reload: 1.3, r: 10, slow: 0.8 },
      sup: { type: 'freeze', dmg: 950, radius: 300, dur: 2, name: '얼음 감옥', desc: '주변 적을 2초간 꽁꽁 얼려 버림' } },
    { id: 'nyx', name: '닉스', rarity: 'mythic', color: '#db2777', tags: '추적 단검 · 분신', hp: 3000, speed: 220,
      atk: { kind: 'homing', count: 2, spread: 0.35, dmg: 350, range: 500, speed: 850, reload: 1.1, r: 8 },
      sup: { type: 'clone', name: '그림자 분신', desc: '시간 제한 없이 함께 싸우는 분신 2명을 불러냄. 분신도 닉스의 기술과 궁극기를 씀 (분신의 분신은 더 약함, 닉스가 쓰러지면 모두 사라짐)' } },
    { id: 'sol', name: '솔', rarity: 'legend', color: '#fde68a', tags: '태양구 · 태양 강림', hp: 3900, speed: 195,
      atk: { kind: 'sunorb', count: 1, dmg: 500, range: 520, speed: 520, reload: 1.4, r: 15, blast: 95, heal: 360 },
      sup: { type: 'solar', radius: 210, dmg: 1950, name: '태양 강림', desc: '잠시 뒤 햇빛 기둥이 내려와 적은 태우고 아군은 회복' } },
    // ── 3차 추가 캐릭터 ──
    { id: 'reef', name: '리프', rarity: 'rare', color: '#38bdf8', tags: '물방울 · 해일', hp: 4300, speed: 200,
      atk: { kind: 'bubble', count: 1, dmg: 660, range: 500, speed: 640, reload: 1.2, r: 14, blast: 70, slow: 1.0,
        combo: ['물방울', '작은 물방울 3개', '밀어내는 물줄기'] },
      sup: { type: 'tide', dmg: 1300, name: '해일', desc: '적을 휩쓸어 밀어내고 느리게 만드는 거대한 파도' } },
    { id: 'haneul', name: '하늘', rarity: 'super', color: '#f0abfc', tags: '관통 화살 · 화살비', hp: 2900, speed: 205,
      atk: { kind: 'arrow', count: 1, dmg: 1140, range: 820, speed: 1700, reload: 1.6, r: 6, pierce: true,
        combo: ['관통 화살', '빠른 3연사', '거대 화살 (밀쳐내기)'] },
      sup: { type: 'arrowrain', dmg: 390, radius: 170, count: 14, name: '화살비', desc: '조준 지점에 화살 14발을 비처럼 쏟아부음' } },
    { id: 'kuma', name: '쿠마', rarity: 'epic', color: '#b45309', tags: '할퀴기 · 포효', hp: 5600, speed: 210,
      atk: { kind: 'claw', count: 1, dmg: 560, range: 150, speed: 0, reload: 0.9, arc: 0.9,
        combo: ['할퀴기', '양손 넓게 할퀴기', '곰 돌진 (기절)'] },
      sup: { type: 'roar', dmg: 450, radius: 300, name: '대지의 포효', desc: '포효로 주변 적을 밀치고 기절시키며 3초간 방패' } },
    { id: 'mist', name: '미스트', rarity: 'mythic', color: '#818cf8', tags: '중력구 · 블랙홀', hp: 3200, speed: 195,
      atk: { kind: 'gravity', count: 1, dmg: 560, range: 520, speed: 600, reload: 1.3, r: 13,
        combo: ['중력구', '쌍둥이 중력구', '작은 중력 우물 (빨아들인 뒤 폭발)'] },
      sup: { type: 'blackhole', dmg: 410, radius: 170, dur: 3, name: '블랙홀', desc: '3초간 적을 빨아들이다가 마지막에 폭발하는 블랙홀' } },
    { id: 'piko', name: '피코', rarity: 'legend', color: '#10b981', tags: '전기 연사 · 지뢰밭', hp: 3100, speed: 205,
      atk: { kind: 'zap', count: 3, burst: 0.08, dmg: 270, range: 470, speed: 1400, reload: 1.0, r: 6,
        combo: ['전기탄 3연발', '연쇄 번개', 'EMP 구슬 (폭발·기절)'] },
      sup: { type: 'mines', dmg: 950, radius: 110, count: 4, name: '지뢰밭', desc: '조준 지점에 적이 닿으면 터지는 지뢰 4개 설치' } },
    // ── 4차 추가 캐릭터 ──
    { id: 'shiro', name: '시로', rarity: 'super', color: '#e11d48', tags: '표창 · 그림자 연참', hp: 2700, speed: 225,
      atk: { kind: 'shuriken', count: 3, spread: 0.32, dmg: 260, range: 520, speed: 1150, reload: 1.1, r: 8, bounce: 1,
        combo: ['표창 3개', '부채꼴 표창 5개', '거대 회전 표창 (관통·2번 튕김)'] },
      sup: { type: 'multislash', dmg: 700, radius: 430, hits: 4, name: '그림자 연참', desc: '근처 적에게 순간이동하며 4번 연속으로 베기 (그동안 무적)' } },
    { id: 'lumi', name: '루미', rarity: 'epic', color: '#c4b5fd', tags: '프리즘 광선 · 반사 거울', hp: 2700, speed: 195,
      atk: { kind: 'prism', count: 1, dmg: 470, range: 640, split: 330, speed: 0, reload: 1.5,
        combo: ['갈라지는 프리즘 광선', '쌍둥이 광선', '무지개 부채 광선 5줄'] },
      sup: { type: 'mirror', dmg: 410, dur: 4, name: '반사 거울', desc: '4초간 날아오는 탄을 모두 튕겨 돌려보내고 받는 피해 감소' } },
    { id: 'volca', name: '볼카', rarity: 'mythic', color: '#b91c1c', tags: '용암탄 · 화산 폭발', hp: 4000, speed: 190,
      atk: { count: 1, lob: 80, dmg: 700, range: 540, speed: 0, reload: 1.5, r: 12, lava: { r: 58, dur: 2.5, dps: 280 },
        combo: ['용암탄', '작은 용암탄 3개 흩뿌리기', '앞으로 솟는 마그마 줄기'] },
      sup: { type: 'eruption', dmg: 900, count: 9, name: '화산 폭발', desc: '발밑에서 화산이 터져 주변을 날리고 용암 덩어리 9개를 흩뿌림' } },
    { id: 'tiny', name: '타이니', rarity: 'legend', color: '#0d9488', tags: '망치 · 거인화', hp: 4700, speed: 200,
      atk: { kind: 'hammer', count: 1, dmg: 810, range: 170, blast: 80, speed: 0, reload: 1.15,
        combo: ['망치 내려찍기', '옆으로 크게 휘두르기', '점프 내려찍기 (기절)'] },
      sup: { type: 'giant', dmg: 700, dur: 7, name: '거인화', desc: '7초간 거인이 되어 체력 회복, 망치가 커지고 세지며 밀쳐내기·기절에 면역' } },
    // ── 5차 추가 캐릭터 ──
    { id: 'anka', name: '앙카', rarity: 'epic', color: '#4f6fd8', tags: '갈고리 · 끌어오기', hp: 5200, speed: 200,
      atk: { kind: 'hook', count: 1, dmg: 520, range: 430, speed: 1150, reload: 1.15, r: 12, melee: 165,
        combo: ['갈고리 (맞은 적을 끌어옴)', '갈고리가 맞으면 닻 휘두르기', '닻 내려찍기 (기절)'] },
      sup: { type: 'anchor', pullDmg: 350, dmg: 1350, radius: 360, slam: 175, name: '닻을 내려라', desc: '주변 적을 모두 쇠사슬로 끌어온 뒤 거대한 닻을 떨어뜨려 기절시킴 (벽 뒤의 적은 못 끌어옴)' } },
  ];

  // ───────────────────────── 체술 (근접 무술 기술) ─────────────────────────
  const TECHS = {
    kick: { name: '앞차기', desc: '앞의 적을 걷어차 멀리 날려 보냄', cd: 6, dmg: 600, range: 115 },
    roll: { name: '구르기', desc: '재빨리 굴러 잠깐 무적', cd: 5 },
    uppercut: { name: '어퍼컷', desc: '근접 강타 후 1초 기절', cd: 8, dmg: 700, range: 105 },
    spin: { name: '회전 발차기', desc: '주변 적 모두에게 피해 + 밀쳐내기', cd: 8, dmg: 550, range: 125 },
    palm: { name: '장풍', desc: '충격파를 쏘아 적을 밀어냄', cd: 7, dmg: 500, range: 320 },
    slam: { name: '바닥 찍기', desc: '뛰어올라 내려찍어 범위 피해 + 감속', cd: 9, dmg: 650, range: 150 },
    counter: { name: '반격 자세', desc: '1.2초간 받는 피해 80% 감소, 맞으면 즉시 반격', cd: 9, dmg: 700 },
    grab: { name: '업어치기', desc: '앞의 적을 붙잡아 내던지고 기절시킴', cd: 9, dmg: 800, range: 105 },
  };
  const TECH_OF = {
    luna: 'kick', bolt: 'roll', miro: 'roll', pumpkin: 'palm', taco: 'grab', pin: 'spin', sera: 'palm', cooper: 'counter',
    rex: 'uppercut', nova: 'spin', jin: 'grab', iron: 'counter', aurora: 'palm', blaze: 'slam', zenith: 'slam', eclipse: 'kick',
    kiwi: 'roll', mochi: 'spin', rook: 'roll', golem: 'slam', vega: 'palm', ember: 'uppercut', frost: 'kick', nyx: 'grab', sol: 'counter',
    reef: 'palm', haneul: 'roll', kuma: 'grab', mist: 'spin', piko: 'kick',
    shiro: 'roll', lumi: 'counter', volca: 'slam', tiny: 'uppercut', anka: 'uppercut',
  };
  for (const h of HEROES) h.tech = TECH_OF[h.id];
  const techOf = (e) => (e && e.hero ? TECHS[e.hero.tech] : null);

  // ───────────────────────── 트로피 / 저장 ─────────────────────────
  // 트로피 로드: 총 트로피(최고 기록 기준)가 목표에 닿으면 캐릭터 해금
  const ROAD = [
    { at: 0, hero: 'luna' }, { at: 0, hero: 'bolt' }, { at: 0, hero: 'miro' },
    { at: 30, hero: 'pumpkin' }, { at: 70, hero: 'taco' }, { at: 120, hero: 'pin' },
    { at: 180, hero: 'sera' }, { at: 250, hero: 'cooper' }, { at: 330, hero: 'rex' },
    { at: 420, hero: 'nova' }, { at: 520, hero: 'jin' }, { at: 630, hero: 'iron' },
    { at: 750, hero: 'aurora' }, { at: 880, hero: 'blaze' }, { at: 1020, hero: 'zenith' },
    { at: 1200, hero: 'eclipse' },
    { at: 15, hero: 'kiwi' }, { at: 50, hero: 'mochi' }, { at: 95, hero: 'rook' }, { at: 290, hero: 'golem' },
    { at: 470, hero: 'vega' }, { at: 575, hero: 'ember' }, { at: 815, hero: 'frost' }, { at: 950, hero: 'nyx' },
    { at: 1400, hero: 'sol' },
    { at: 250, hero: 'shiro' }, { at: 550, hero: 'lumi' }, { at: 1000, hero: 'volca' }, { at: 1850, hero: 'tiny' }, { at: 600, hero: 'anka' },
    { at: 130, hero: 'reef' }, { at: 380, hero: 'haneul' }, { at: 700, hero: 'kuma' }, { at: 1100, hero: 'mist' }, { at: 1650, hero: 'piko' },
  ].sort((a, b) => a.at - b.at);
  const heroById = (id) => HEROES.find((h) => h.id === id);
  const unlockAt = (id) => (ROAD.find((r) => r.hero === id) || { at: 0 }).at;
  // ───── 진화 (코인 + SP로 캐릭터를 강화하고 새 능력 해금) ─────
  const EVO_MAX = 10;
  const AWAKEN_LV = 5; // 각성은 5단계, 그 위로 6~10단계 초월 진화
  const EVO_STAT = 0.06; // 단계마다 체력·공격력 +6%
  const EVO_COST = [null, null, { coin: 60, sp: 20 }, { coin: 150, sp: 50 }, { coin: 300, sp: 100 }, { coin: 500, sp: 180 },
    { coin: 750, sp: 260 }, { coin: 1000, sp: 350 }, { coin: 1300, sp: 450 }, { coin: 1650, sp: 560 }, { coin: 2000, sp: 700 }];
  const EVO_SKILLS = {
    rush: { name: '질풍 돌진', cd: 8, color: '#f97316', desc: '앞으로 순식간에 돌진, 부딪힌 적에게 큰 피해 (돌진 중 무적)' },
    mend: { name: '회복 펄스', cd: 12, color: '#4ade80', desc: '나와 주변 아군의 체력을 35% 회복' },
    aegis: { name: '수호 방패', cd: 11, color: '#60a5fa', desc: '3.5초 동안 받는 피해 60% 감소, 이동 속도 증가' },
    quake: { name: '대지 충격', cd: 10, color: '#a16207', desc: '주변 땅을 내리쳐 피해를 주고 적을 밀치며 기절시킴' },
    frenzy: { name: '광폭화', cd: 13, color: '#ef4444', desc: '4초 동안 재장전·연사 속도 2배, 이동 속도 증가' },
    cloak: { name: '그림자 은신', cd: 12, color: '#7c3aed', desc: '3.5초 동안 투명해져 적이 볼 수 없음 (공격하면 풀림)' },
  };
  const EVO_PASSIVES = {
    vamp: { name: '흡혈', desc: '준 피해의 10%만큼 체력 회복' },
    regen: { name: '빠른 재생', desc: '전투 밖 체력 회복 속도 2배' },
    swift: { name: '신속', desc: '이동 속도 +12%' },
    focus: { name: '궁극기 집중', desc: '궁극기 충전 속도 +30%' },
    iron: { name: '강철 피부', desc: '받는 피해 -12%' },
    rapid: { name: '속사', desc: '재장전 속도 +33%' },
  };
  const EVO_OF = {
    luna: ['rush', 'vamp'], bolt: ['frenzy', 'rapid'], miro: ['cloak', 'focus'], pumpkin: ['quake', 'focus'],
    taco: ['quake', 'iron'], pin: ['frenzy', 'rapid'], sera: ['mend', 'regen'], cooper: ['aegis', 'focus'],
    rex: ['frenzy', 'vamp'], nova: ['quake', 'focus'], jin: ['cloak', 'vamp'], iron: ['aegis', 'iron'],
    aurora: ['mend', 'swift'], blaze: ['rush', 'vamp'], zenith: ['quake', 'focus'], eclipse: ['cloak', 'swift'],
    kiwi: ['rush', 'swift'], mochi: ['aegis', 'regen'], rook: ['frenzy', 'focus'], golem: ['quake', 'iron'],
    vega: ['cloak', 'rapid'], ember: ['rush', 'vamp'], frost: ['aegis', 'iron'], nyx: ['cloak', 'swift'], sol: ['mend', 'regen'],
    reef: ['mend', 'regen'], haneul: ['cloak', 'rapid'], kuma: ['quake', 'vamp'], mist: ['aegis', 'focus'], piko: ['frenzy', 'swift'],
    shiro: ['rush', 'swift'], lumi: ['aegis', 'focus'], volca: ['quake', 'vamp'], tiny: ['frenzy', 'iron'], anka: ['aegis', 'vamp'],
  };
  // 5단계(최종 진화)에서 해금되는 각성 기술 — 진화 스킬 계열마다 다름 (T키 / 각성 버튼)
  const AWAKEN_SKILLS = {
    rush: { name: '섬광 연격', cd: 20, color: '#fb923c', desc: '주변 적 최대 4명을 번개처럼 차례로 베고 지나감 (그동안 무적)' },
    mend: { name: '생명의 성역', cd: 24, color: '#4ade80', desc: '5초간 성역을 펼쳐 아군을 매초 크게 회복하고 적을 느리게 함' },
    aegis: { name: '불멸의 결계', cd: 24, color: '#93c5fd', desc: '나는 2.5초 무적, 주변 아군은 4초 방패, 가까운 적은 튕겨냄' },
    quake: { name: '대지 붕괴', cd: 20, color: '#f59e0b', desc: '세 번 연속으로 퍼지는 지진파가 넓은 범위의 적을 때리고 기절시킴' },
    frenzy: { name: '탄막 폭풍', cd: 20, color: '#f87171', desc: '사방으로 회오리치는 탄환을 1.6초 동안 쏟아냄' },
    cloak: { name: '그림자 처형', cd: 20, color: '#a78bfa', desc: '가장 약한 적 등 뒤로 순간이동해 치명타를 날리고 다시 은신' },
  };
  const awakenOf = (h) => AWAKEN_SKILLS[(EVO_OF[h.id] || ['aegis'])[0]];
  const evoSkillOf = (h) => EVO_SKILLS[(EVO_OF[h.id] || ['aegis'])[0]];
  const evoPassiveOf = (h) => EVO_PASSIVES[(EVO_OF[h.id] || ['aegis', 'iron'])[1]];
  // 단계별로 열리는 능력
  function evoPerks(h) {
    return [
      { lv: 1, name: '기본', desc: '일반 공격 · 궁극기 · 체술' },
      { lv: 2, name: `진화 스킬: ${evoSkillOf(h).name}`, desc: `${evoSkillOf(h).desc} · R키 / 진화 버튼`, kind: 'skill' },
      { lv: 3, name: `패시브: ${evoPassiveOf(h).name}`, desc: evoPassiveOf(h).desc, kind: 'passive' },
      { lv: 4, name: '탄약 +1', desc: '탄창이 3발에서 4발로 늘어남', kind: 'ammo' },
      { lv: 5, name: `각성 기술: ${awakenOf(h).name}`, desc: `${awakenOf(h).desc} · T키 / 각성 버튼 — 그리고 궁극기 50% 충전 상태로 시작·부활, 진화 스킬 쿨타임 -30%, 황금 왕관`, kind: 'awaken' },
      { lv: 6, name: '빠른 장전', desc: '탄약 장전 속도 +20%', kind: 'reload' },
      { lv: 7, name: '빛의 날개', desc: '궁극기가 20% 더 빨리 차오름 · 등에 빛나는 날개', kind: 'wing' },
      { lv: 8, name: '탄약 +1', desc: '탄창이 4발에서 5발로 늘어남', kind: 'ammo' },
      { lv: 9, name: '스킬 가속', desc: '진화 스킬·각성 기술 대기시간 -25%', kind: 'haste' },
      { lv: 10, name: '초월', desc: '받는 피해 -12% · 이동 속도 +8% · 무지개 왕관과 발밑 무지개 고리', kind: 'transcend' },
    ];
  }
  // ───── 스킨 (코인으로 사서 캐릭터마다 입히기) ─────
  // 스킨은 색만 바꾸지 않고 모자·장식·눈·손발까지 통째로 바꿔요 (hat: 캐릭터 원래 모자 대신 스킨 머리 장식)
  const SKINS = [
    { id: 'base', name: '기본', price: 0 },
    { id: 'candy', name: '솜사탕', price: 100, body: '#f9a8d4', limb: '#c084fc', hand: '#fdf4ff', boot: '#db2777', tint: ['#be185d', '#fdf2f8'], hat: true, desc: '휘핑크림 모자 · 막대사탕 · 사탕 구슬' },
    { id: 'ice', name: '얼음 결정', price: 150, body: '#bae6fd', limb: '#38bdf8', glow: '#0c4a6e', hand: '#e0f2fe', boot: '#0369a1', tint: ['#0369a1', '#ecfeff'], eye: '#67e8f9', hat: true, desc: '얼음 왕관 · 어깨 고드름 · 눈송이' },
    { id: 'shadow', name: '그림자 닌자', price: 200, body: '#3b0764', limb: '#1e1b4b', glow: '#4c1d95', hand: '#1e1b4b', boot: '#0f0a1e', tint: ['#0f0a1e', '#7c3aed'], eye: '#f43f5e', desc: '닌자 두건 · 붉은 눈 · 어둠 연기' },
    { id: 'lava', name: '용암 거인', price: 250, body: '#b91c1c', limb: '#44403c', glow: '#9a3412', hand: '#292524', boot: '#1c1917', tint: ['#292524', '#fb923c'], eye: '#fde047', hat: true, desc: '타오르는 머리 · 화산 뿔 · 불씨' },
    { id: 'gold', name: '황금 왕', price: 400, body: '#facc15', limb: '#b45309', glow: '#a16207', hand: '#fef08a', boot: '#92400e', tint: ['#92400e', '#fef9c3'], hat: true, desc: '보석 왕관 · 루비 장식 · 반짝임' },
    { id: 'galaxy', name: '은하수', price: 600, body: '#312e81', limb: '#0f172a', glow: '#6d28d9', hand: '#c4b5fd', boot: '#020617', tint: ['#1e1b4b', '#e9d5ff'], eye: '#ffffff', desc: '행성 고리 · 작은 행성 · 별가루' },
    { id: 'mecha', name: '메카', price: 750, body: '#94a3b8', limb: '#334155', glow: '#0e7490', hand: '#475569', boot: '#1e293b', tint: ['#1e293b', '#cbd5e1'], visor: true, hat: true, desc: '로봇 헬멧 · 빛나는 바이저 · 제트팩' },
    { id: 'dragon', name: '드래곤', price: 900, body: '#059669', limb: '#064e3b', glow: '#065f46', hand: '#fde68a', boot: '#14532d', tint: ['#14532d', '#fde68a'], eye: '#facc15', desc: '황금 뿔 · 날개 · 꼬리' },
  ];
  const skinById = (id) => SKINS.find((k) => k.id === id) || SKINS[0];
  const SAVE_KEY = 'choice-shooting-arena-save-v1';
  const freshSave = () => ({
    v: 1, updatedAt: 0, trophies: {}, best: 0, games: 0, wins: 0, losses: 0, draws: 0, kills: 0,
    arenaBest: 0, arenaClears: 0, bestScore: 0, hero: 'luna', mode: 'arena', muted: false, streak: 0, bestStreak: 0,
    map: 'random', ffaGames: 0, ffaWins: 0, coins: 0, sp: 0, evo: {}, coinsEarned: 0, trophyRewardAt: 0, rewardFix: 1, skins: {}, skin: {}, titles: {},
    freePick: '', // 처음에 무료로 고른 캐릭터
    giftId: '', // 이 기록에 넣은 마지막 하루 선물 (계정:날짜)
  });
  let save = freshSave();
  const sumTrophies = (s) => Object.values(s.trophies).reduce((a, b) => a + b, 0);
  const totalTrophies = () => sumTrophies(save);
  const heroTrophies = (h) => save.trophies[h.id] || 0;
  // 캐릭터 칭호: 한 캐릭터로 1000트로피를 모을 때마다 하나씩 올라가고, 트로피가 줄어도 사라지지 않음
  const TITLE_STEP = 1000;
  const TITLES = [null, { name: '맥시멈', color: '#fde047' }, { name: '슈퍼 맥시멈', color: '#fb923c' }, { name: '울트라 맥시멈', color: '#f472b6' },
    { name: '하이퍼 맥시멈', color: '#67e8f9' }, { name: '레전드 맥시멈', color: '#c4b5fd' }];
  const titleFor = (trophies) => Math.min(TITLES.length - 1, Math.floor(trophies / TITLE_STEP));
  const titleLevel = (h) => Math.max(save.titles[h.id] || 0, titleFor(heroTrophies(h)));
  const titleTag = (h) => { const lv = titleLevel(h); return lv ? `<span class="title-tag t${lv}">${TITLES[lv].name}</span>` : ''; };
  const evoLevel = (h) => Math.min(EVO_MAX, Math.max(1, save.evo[h.id] || 1));
  const ownsSkin = (h, id) => id === 'base' || (save.skins[h.id] || []).includes(id);
  const skinOf = (h) => (ownsSkin(h, save.skin[h.id]) ? save.skin[h.id] : 'base');
  function buySkin(h, id) {
    const k = skinById(id);
    if (k.price <= 0 || ownsSkin(h, id) || save.coins < k.price) return false;
    save.coins -= k.price; (save.skins[h.id] = save.skins[h.id] || []).push(id); save.skin[h.id] = id;
    Store.commit(); return true;
  }
  function equipSkin(h, id) { if (!ownsSkin(h, id)) return false; save.skin[h.id] = id; Store.commit(); return true; }
  function evolve(h) {
    const lv = evoLevel(h) + 1;
    if (lv > EVO_MAX || !isUnlocked(h)) return false;
    const c = EVO_COST[lv];
    if (save.coins < c.coin || save.sp < c.sp) return false;
    save.coins -= c.coin; save.sp -= c.sp; save.evo[h.id] = lv;
    Store.commit();
    return true;
  }
  const isUnlocked = (h) => save.best >= unlockAt(h.id) || save.freePick === h.id;
  // 처음에 무료로 한 명 고를 수 있는 캐릭터: 신화·전설은 트로피로 얻는 목표로 남겨 둠
  const canPick = (h) => h.rarity !== 'mythic' && h.rarity !== 'legend';
  const pickable = () => (save.freePick ? [] : HEROES.filter((h) => canPick(h) && !isUnlocked(h)));

  function sanitizeSave(raw) {
    const s = freshSave();
    if (!raw || typeof raw !== 'object') return s;
    for (const k of Object.keys(s)) {
      if (k === 'trophies' || k === 'evo' || k === 'skins' || k === 'skin' || k === 'titles') continue;
      if (typeof raw[k] === typeof s[k]) s[k] = raw[k];
    }
    for (const k of Object.keys(s)) if (typeof s[k] === 'number') s[k] = Math.max(0, Math.floor(Number(s[k]) || 0));
    s.updatedAt = Number(raw.updatedAt) || 0;
    if (raw.trophies && typeof raw.trophies === 'object') {
      for (const h of HEROES) {
        const v = Math.floor(Number(raw.trophies[h.id]) || 0);
        if (v > 0) s.trophies[h.id] = Math.min(v, 99999);
      }
    }
    for (const h of HEROES) {
      const had = raw.titles && typeof raw.titles === 'object' ? Math.floor(Number(raw.titles[h.id]) || 0) : 0;
      const lv = Math.max(clamp(had, 0, TITLES.length - 1), titleFor(s.trophies[h.id] || 0));
      if (lv) s.titles[h.id] = lv;
    }
    if (raw.evo && typeof raw.evo === 'object') {
      for (const h of HEROES) {
        const v = Math.floor(Number(raw.evo[h.id]) || 1);
        if (v > 1) s.evo[h.id] = Math.min(v, EVO_MAX);
      }
    }
    if (raw.skins && typeof raw.skins === 'object') {
      for (const h of HEROES) {
        const list = Array.isArray(raw.skins[h.id]) ? raw.skins[h.id].filter((x) => SKINS.some((k) => k.id === x && k.price > 0)) : [];
        if (list.length) s.skins[h.id] = [...new Set(list)];
      }
    }
    if (raw.skin && typeof raw.skin === 'object') {
      for (const h of HEROES) { const v = raw.skin[h.id]; if (v && (s.skins[h.id] || []).includes(v)) s.skin[h.id] = v; }
    }
    // 한 번만: 예전에 한꺼번에 들어온 트로피 보상 회수 (받은 구간은 그대로 기록해 두어 다시 들어오지 않음)
    s.rewardFix = raw.rewardFix ? 1 : 0;
    if (!s.rewardFix) {
      s.trophyRewardAt = Math.floor(s.trophyRewardAt / TROPHY_STEP) * TROPHY_STEP;
      let c = 0, p = 0;
      for (let m = TROPHY_STEP; m <= s.trophyRewardAt; m += TROPHY_STEP) { const r = trophyReward(m); c += r.coin; p += r.sp; }
      s.coins = Math.max(0, s.coins - c); s.sp = Math.max(0, s.sp - p); s.rewardFix = 1;
      // 지난 구간은 받은 것으로 치고, 앞으로 넘는 25트로피마다 하나씩만 지급
      s.trophyRewardAt = Math.floor(Math.max(s.best, sumTrophies(s)) / TROPHY_STEP) * TROPHY_STEP;
    }
    s.coins = Math.min(s.coins, 9999999); s.sp = Math.min(s.sp, 9999999);
    if (!/^[A-Z0-9]{0,8}:[\d-]{10}$/.test(s.giftId)) s.giftId = '';
    if (!heroById(s.freePick) || !canPick(heroById(s.freePick))) s.freePick = '';
    if (!heroById(s.hero)) s.hero = 'luna';
    if (!MODES.some((m) => m.id === s.mode)) s.mode = 'arena';
    if (!mapById(s.map) || mapById(s.map).hidden) s.map = 'random';
    s.best = Math.max(s.best, sumTrophies(s));
    return s;
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  // 이 기기(localStorage) + claude.ai 계정 클라우드(db) 이중 저장
  const Store = {
    cloud: null, ready: false, busy: false, again: false, timer: null, state: 'local',
    loadLocal() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) save = sanitizeSave(JSON.parse(raw));
      } catch (_) { /* 저장소 사용 불가 */ }
    },
    writeLocal() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* 저장소 사용 불가 */ }
    },
    commit() {
      save.updatedAt = Date.now();
      save.best = Math.max(save.best, totalTrophies());
      this.writeLocal();
      if (this.cloud) {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.push(), 600);
      }
      Online.changed();
      updateSaveStatus();
    },
    async push() {
      if (!this.cloud || !this.ready) return;
      if (this.busy) { this.again = true; return; }
      this.busy = true; this.state = 'saving'; updateSaveStatus();
      try {
        await withTimeout(this.cloud.set(JSON.parse(JSON.stringify(save))), 15000);
        this.state = 'cloud';
      } catch (_) { this.state = 'cloud-error'; }
      this.busy = false;
      updateSaveStatus();
      if (this.again) { this.again = false; this.push(); }
    },
    async connect() {
      try {
        if (!window.claude || typeof window.claude.use !== 'function') return;
        this.state = 'connecting'; updateSaveStatus();
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const id = db && user ? await user.id() : null;
        if (!id) { this.state = 'local'; updateSaveStatus(); return; }
        this.cloud = db.doc('data/users/' + id + '/save');
        let snap = null;
        for (let i = 0; i < 3; i++) {
          snap = await withTimeout(this.cloud.get(), 10000);
          if (snap.exists || !(snap.metadata && snap.metadata.fromCache)) break;
          await new Promise((r) => setTimeout(r, 2000));
        }
        if (snap.exists) {
          const remote = sanitizeSave(JSON.parse(JSON.stringify(snap.data())));
          if (remote.updatedAt > save.updatedAt) { save = remote; this.writeLocal(); applySave(); }
          this.ready = true;
          if (save.updatedAt > remote.updatedAt) this.push();
        } else if (!(snap.metadata && snap.metadata.fromCache)) {
          this.ready = true;
          if (save.updatedAt > 0) this.push();
        }
        this.state = this.ready ? 'cloud' : 'cloud-error';
        updateSaveStatus();
      } catch (_) {
        this.state = 'cloud-error';
        updateSaveStatus();
      }
    },
  };

  // ───────── 이름 · 친구 · 서버 저장 (/api) ─────────
  const ACCOUNT_KEY = 'choice-shooting-arena-account-v1';
  const NAME_RE = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9_]{2,10}$/;
  const API_ERRORS = {
    not_friend: '서로 친구일 때만 초대할 수 있어요.',
    not_configured: '서버 저장소가 아직 연결되지 않았어요.', network: '서버에 연결할 수 없어요. 인터넷을 확인해 주세요.',
    bad_name: '이름은 한글·영어·숫자 2~10글자로 정해 주세요.', bad_code: '코드가 올바르지 않아요. 다시 확인해 주세요.',
    unauthorized: '코드가 맞지 않아요. 다시 확인해 주세요.', self: '내 코드예요! 친구의 코드를 넣어 주세요.',
    no_player: '그 코드를 쓰는 친구를 찾지 못했어요.', already: '이미 친구예요.', full: '친구나 요청이 가득 찼어요.',
    name_taken: '다른 사람이 비밀번호를 걸어 둔 이름이에요. 다른 이름을 써 주세요.', bad_password: '비밀번호는 4~20글자로 정해 주세요.',
    no_login: '이 이름은 비밀번호가 없거나 없는 이름이에요. 이어하기 코드를 넣어 주세요.', wrong_password: '비밀번호가 맞지 않아요. 다시 해 보세요.',
    no_request: '이미 사라진 요청이에요.', too_many: '너무 많이 시도했어요. 잠시 뒤에 다시 해 주세요.',
  };
  const Online = {
    // uid: 친구 코드, key: 이 계정의 비밀 열쇠, rev: 마지막으로 맞춘 서버 저장 버전, dirty: 아직 안 올린 변경 있음
    acc: { name: '', uid: '', key: '', rev: 0, dirty: false },
    hasPw: null, // 이 계정에 비밀번호가 있는지 (null: 아직 모름)
    state: 'none', requests: 0, busy: false, again: false, edits: 0, timer: null,
    enabled: !(window.claude && typeof window.claude.use === 'function'),
    loadLocal() {
      try {
        const a = JSON.parse(localStorage.getItem(ACCOUNT_KEY));
        if (a && NAME_RE.test(a.name)) this.acc = { name: a.name, uid: String(a.uid || ''), key: String(a.key || ''), rev: Number(a.rev) || 0, dirty: !!a.dirty };
      } catch (_) { /* 저장소 사용 불가 */ }
    },
    writeLocal() { try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(this.acc)); } catch (_) { /* 저장소 사용 불가 */ } },
    async api(op, data, keepalive = false) {
      let res, out;
      try {
        res = await withTimeout(fetch('/api', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive,
          body: JSON.stringify({ op, uid: this.acc.uid, key: this.acc.key, ...data }),
        }), 12000);
        out = await res.json();
      } catch (_) { throw new Error('network'); }
      if (!res.ok) throw new Error(out.error || 'server');
      return out;
    },
    errorText: (e) => API_ERRORS[e.message] || '문제가 생겼어요. 잠시 뒤에 다시 해 주세요.',
    changed() {
      this.edits++;
      if (!this.acc.name) return;
      this.acc.dirty = true; this.writeLocal();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.sync(), 1500);
    },
    adopt(remote, rev) {
      save = sanitizeSave(remote); Store.writeLocal();
      this.acc.rev = rev; this.acc.dirty = false; this.writeLocal();
      applySave();
    },
    // 두 기기에서 따로 플레이했으면 더 많이 플레이한 쪽을 남김
    resolve(remote, rev) {
      const r = remote ? sanitizeSave(remote) : null;
      if (r && (r.games > save.games || (r.games === save.games && r.updatedAt >= save.updatedAt))) this.adopt(remote, rev);
      else { this.acc.rev = rev; this.acc.dirty = true; this.writeLocal(); this.again = true; }
    },
    // pull: 바뀐 게 없어도 서버의 최신 기록을 확인
    async sync(pull = false, keepalive = false) {
      if (!this.enabled || !this.acc.name) return;
      if (this.busy) { this.again = true; return; }
      clearTimeout(this.timer);
      this.busy = true; this.again = false; this.state = 'saving'; updateSaveStatus();
      const edits = this.edits, acc = this.acc;
      try {
        if (!acc.uid) {
          const r = await this.api('register', { name: acc.name, save });
          Object.assign(acc, { uid: r.uid, key: r.key, rev: r.rev, dirty: this.edits !== edits });
          this.hasPw = false; Shop.mark(true);
        } else if (acc.dirty || !pull) {
          const r = await this.api('save', { rev: acc.rev, save }, keepalive);
          this.requests = r.requests;
          if (!r.conflict) { acc.rev = r.rev; acc.dirty = this.edits !== edits; }
          else if (state === 'menu') this.resolve(r.save, r.rev);
          // 게임 중에는 기록을 바꿔치기하지 않고 로비로 돌아올 때 다시 맞춤
        } else {
          const r = await this.api('load');
          this.requests = r.requests; acc.name = r.name; this.hasPw = r.pw; Shop.mark(r.giftReady);
          if (r.save && r.rev !== acc.rev && state === 'menu') {
            if (this.edits === edits) this.adopt(r.save, r.rev); else this.resolve(r.save, r.rev);
          }
        }
        this.writeLocal();
        this.state = 'ok';
      } catch (e) { this.state = e.message === 'not_configured' ? 'none' : 'error'; this.again = false; }
      this.busy = false;
      Shop.apply();
      updateSaveStatus(); renderProfile();
      if (this.again || (acc.dirty && this.edits !== edits)) this.timer = setTimeout(() => this.sync(), 300);
      suggest();
    },
    async waitIdle() { while (this.busy) await new Promise((r) => setTimeout(r, 100)); },
    async rename(name) {
      if (!NAME_RE.test(name)) throw new Error('bad_name');
      if (this.enabled && this.acc.uid) await this.api('rename', { name });
      this.acc.name = name; this.writeLocal(); renderProfile();
      if (this.enabled && !this.acc.uid) await this.sync();
    },
    transferCode() { return this.acc.uid ? `${this.acc.uid}-${this.acc.key.match(/.{1,5}/g).join('-')}` : ''; },
    async restore(code) {
      const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 28) throw new Error('bad_code');
      await this.enter(c.slice(0, 8), c.slice(8));
    },
    async login(name, password) {
      const r = await this.api('login', { name, password });
      await this.enter(r.uid, r.key);
    },
    async setPassword(password) {
      if (password.length < 4 || password.length > 20) throw new Error('bad_password');
      await this.api('setpw', { password });
      this.hasPw = true;
    },
    async enter(uid, key) {
      await this.waitIdle();
      const r = await this.api('load', { uid, key });
      clearTimeout(this.timer);
      this.acc = { name: r.name, uid, key, rev: r.rev, dirty: false };
      this.requests = r.requests; this.state = 'ok'; this.hasPw = r.pw; Shop.mark(r.giftReady);
      this.adopt(r.save, r.rev);
      renderProfile();
    },
  };
  const cleanInput = (v) => v.normalize('NFC').trim();

  // ───────────────────────── 상수/상태 ─────────────────────────
  const WORLD = { w: 2000, h: 1520 };
  const CELL = 80;
  const MAX_ROUND = 10;
  const TEAM_TARGET = 10, TEAM_TIME = 150, RESPAWN = 4;
  const ZONE_TARGET = 100, ZONE_TIME = 150;
  const FFA_TARGET = 7, FFA_TIME = 120, FFA_RESPAWN = 3;
  const MODES = [
    { id: 'arena', name: '아레나', sub: '라운드 깰수록 트로피↑' },
    { id: 'team', name: '3대3 팀전', sub: '먼저 10킬 · 연승 보너스' },
    { id: 'zone', name: '점령전', sub: `중앙 구역 ${ZONE_TARGET}점 먼저` },
    { id: 'ffa', name: '개인전 난투', sub: `6명 중 1위 · ${FFA_TARGET}킬 먼저` },
  ];
  const MAX_AMMO = 3;
  const SPEED_SCALE = 1.3;
  const TEAM_COLOR = { 0: '#3b82f6', 1: '#ef4444', 2: '#f97316', 3: '#a855f7', 4: '#ec4899', 5: '#14b8a6' };

  let walls = [], bushes = [], fields = [], entities = [], projectiles = [], effects = [], texts = [], orbs = [], timers = [];
  let player = null;
  let state = 'menu'; // menu | playing | result
  let paused = false;
  let round = 1, score = 0, kills = 0, now = 0;
  let mode = 'arena'; // arena | team | zone | ffa
  let teamKills = [0, 0], teamTime = TEAM_TIME, teamTarget = TEAM_TARGET;
  let zonePts = [0, 0], zoneOwner = -1, fighters = [];
  let banner = { text: '', sub: '', t: 0 };
  let flashT = 0, camPunch = 0; // 궁극기 화면 번쩍임 / 카메라 줌 펀치
  let roundClearT = 0;
  let selectedRarity = 'all';
  let showcase = null, buddy = null; // 로비에 서 있는 내 캐릭터와 같이 할 친구
  let muted = false;
  let cam = { x: WORLD.w / 2, y: WORLD.h / 2, zoom: 1, shake: 0 };
  let view = { w: innerWidth, h: innerHeight, dpr: 1, safe: { t: 0, r: 0, b: 0, l: 0 } };

  // ───────────────────────── 유틸 ─────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const circleRect = (x, y, r, w) => {
    const nx = clamp(x, w.x, w.x + w.w), ny = clamp(y, w.y, w.y + w.h);
    return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
  };
  const pointInRect = (x, y, w, pad = 0) => x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad;
  const isFree = (x, y, r) => x > bounds.x0 + r && y > bounds.y0 + r && x < bounds.x1 - r && y < bounds.y1 - r && !walls.some((w) => circleRect(x, y, r + 4, w));

  // ───────────────────────── 사운드 ─────────────────────────
  let audio = null;
  function sfx(freq, dur = 0.08, type = 'square', vol = 0.04, slide = 0) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (_) { /* 오디오 미지원 */ }
  }
  const SFX = {
    shoot: () => sfx(520, 0.06, 'square', 0.025, -200),
    hit: () => sfx(180, 0.07, 'sawtooth', 0.03, -80),
    boom: () => sfx(120, 0.3, 'sawtooth', 0.06, -90),
    super: () => { sfx(400, 0.25, 'triangle', 0.06, 600); sfx(200, 0.3, 'square', 0.03, 300); },
    kill: () => { sfx(660, 0.1, 'square', 0.04); setTimeout(() => sfx(880, 0.12, 'square', 0.04), 90); },
    heal: () => sfx(700, 0.2, 'sine', 0.05, 400),
    tech: () => { sfx(260, 0.12, 'sawtooth', 0.05, -140); sfx(900, 0.05, 'square', 0.02, -500); },
    round: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => sfx(f, 0.15, 'triangle', 0.05), i * 110)); },
    lose: () => { [400, 300, 200].forEach((f, i) => setTimeout(() => sfx(f, 0.25, 'sawtooth', 0.05), i * 180)); },
  };

  // ───────────────────────── 타격감 (내가 맞췄을 때 내 화면에만 나옴) ─────────────────────────
  // 피해 계산에는 영향을 주지 않고, 친구에게 보내지도 않음 (친구 화면은 스스로 만듦)
  const POP = Symbol('pop'); // 내가 준 데미지 숫자의 세기
  const hits = []; // 맞은 자리의 번쩍임
  let hitStop = 0, hitStopAt = 0, hitAt = 0, hitCombo = 0, hitNoise = null;
  function hitSound(power, ko) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime;
      if (!hitNoise) {
        hitNoise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.2), audio.sampleRate);
        const d = hitNoise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const env = (node, vol, dur) => {
        const g = audio.createGain();
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        node.connect(g).connect(audio.destination);
      };
      // 찰싹: 짧은 잡음
      const n = audio.createBufferSource(), bp = audio.createBiquadFilter();
      n.buffer = hitNoise; bp.type = 'bandpass'; bp.Q.value = 0.8; bp.frequency.value = ko ? 1100 : 2600 - 1100 * power;
      n.connect(bp); env(bp, 0.14 + 0.14 * power, ko ? 0.16 : 0.05 + 0.04 * power);
      n.start(t); n.stop(t + 0.19);
      // 퍽: 낮게 떨어지는 소리
      const low = audio.createOscillator(), dur = ko ? 0.26 : 0.09 + 0.07 * power;
      low.type = 'sine'; low.frequency.setValueAtTime(ko ? 210 : 260 - 70 * power, t); low.frequency.exponentialRampToValueAtTime(48, t + dur);
      env(low, 0.13 + 0.12 * power, dur); low.start(t); low.stop(t + dur + 0.02);
    } catch (_) { /* 오디오 미지원 */ }
    // 이어서 맞출수록 높아지는 딱 소리
    sfx(680 * Math.pow(1.06, Math.min(hitCombo, 10)), 0.045, 'triangle', 0.045);
  }
  function hitFeel(target, amount, label, ko) {
    if (amount < 110 && !ko) { if (label) label[POP] = 0; if (!hitAt || performance.now() - hitAt > 90) SFX.hit(); return; } // 불·독 같은 잔 피해
    const t = performance.now(), fresh = t - hitAt > 45; // 여러 발이 한꺼번에 맞으면 소리·흔들림은 한 번만
    const power = ko ? 1 : clamp(amount / target.maxHp / 0.22, 0.25, 1), heavy = power > 0.75;
    const ang = player && dist(player, target) > 1 ? Math.atan2(target.y - player.y, target.x - player.x) : 0;
    if (label) label[POP] = power;
    target.recoil = { a: ang, p: power, t };
    hits.push({ who: target, x: target.x, y: target.y, ang, power, ko, t: 0, dur: ko ? 0.42 : 0.2 + 0.08 * power, seed: Math.random() * 6 });
    if (hits.length > 24) hits.shift();
    if (!fresh && !ko) return;
    if (fresh) hitCombo = t - hitAt < 1300 ? hitCombo + 1 : 0;
    hitAt = t;
    hitSound(power, ko);
    cam.shake = Math.max(cam.shake, ko ? 9 : 1.5 + 4 * power);
    if (ko) camPunch = Math.max(camPunch, 0.7);
    // 센 공격은 아주 잠깐 멈칫 (친구와 할 때는 시간이 어긋나지 않게 쓰지 않음)
    if ((ko || heavy) && !Net.role && t - hitStopAt > 260) { hitStop = ko ? 0.075 : 0.04; hitStopAt = t; }
    if (isTouch && !muted && navigator.vibrate) { try { navigator.vibrate(ko ? 40 : heavy ? 20 : 10); } catch (_) { /* 진동 미지원 */ } }
  }
  function updateHits(dt) {
    hitStop = Math.max(0, hitStop - dt);
    if (state !== 'playing') { hits.length = 0; hitStop = 0; return; }
    for (let i = hits.length - 1; i >= 0; i--) { hits[i].t += dt; if (hits[i].t >= hits[i].dur) hits.splice(i, 1); }
  }
  // proj(x, 높이, y) → 화면 좌표, unit(x, y) → 1칸의 화면 크기
  function drawHits(proj, unit) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const h of hits) {
      if (h.who.alive) { h.x = h.who.x; h.y = h.who.y; }
      const k = h.t / h.dur, out = 1 - Math.pow(1 - k, 3), s = Math.max(0.55, unit(h.x, h.y));
      const c = proj(h.x, 48, h.y), far = proj(h.x + Math.cos(h.ang) * 40, 48, h.y + Math.sin(h.ang) * 40);
      const dir = Math.atan2(far.y - c.y, far.x - c.x), R = (h.ko ? 64 : 24 + 26 * h.power) * s;
      // 별 모양 번쩍임
      if (k < 0.55) {
        const u = 1 - k / 0.55, r = R * (0.55 + 0.45 * out);
        for (const [m, color] of [[1, h.ko ? '#fb923c' : '#fde047'], [0.62, '#ffffff']]) {
          ctx.globalAlpha = u; ctx.fillStyle = color; ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = h.seed + (i / 16) * Math.PI * 2, rr = r * m * (i % 2 ? 0.42 : 1);
            ctx.lineTo(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
        }
      }
      // 맞은 방향으로 튀는 선
      const n = h.ko ? 12 : 4 + Math.round(h.power * 4), wide = h.ko ? Math.PI : 0.75;
      ctx.strokeStyle = h.ko ? '#fed7aa' : '#fef9c3'; ctx.lineWidth = (2 + 2.5 * h.power) * s * (1 - k); ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = dir + ((i + 0.5) / n * 2 - 1) * wide + Math.sin(h.seed + i * 7) * 0.12, len = R * (1.5 + 0.7 * Math.sin(h.seed * 3 + i * 5));
        ctx.moveTo(c.x + Math.cos(a) * len * out, c.y + Math.sin(a) * len * out);
        ctx.lineTo(c.x + Math.cos(a) * len * Math.max(0, out * 1.7 - 0.7), c.y + Math.sin(a) * len * Math.max(0, out * 1.7 - 0.7));
      }
      ctx.stroke();
      // 명중 표시 (X)
      const g = (h.ko ? 20 : 15) * (1.5 - 0.5 * Math.min(1, k * 4)) * s, l = (h.ko ? 13 : 8 + 3 * h.power) * s;
      for (const [w, color] of [[6, 'rgba(0,0,0,0.55)'], [3, h.ko ? '#ef4444' : '#ffffff']]) {
        ctx.lineWidth = w * Math.max(0.8, s); ctx.strokeStyle = color; ctx.globalAlpha = Math.min(1, (1 - k) * 2);
        ctx.beginPath();
        for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(c.x + sx * g, c.y + sy * g); ctx.lineTo(c.x + sx * (g + l), c.y + sy * (g + l)); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // 데미지 숫자: 내가 준 피해는 크게 튀어나옴
  function drawText(t, x, y, base) {
    const p = t[POP];
    if (p) y -= 18; // 체력바를 가리지 않게
    ctx.globalAlpha = p ? Math.min(1, (1 - t.t / t.dur) * 1.8) : 1 - t.t / t.dur;
    const size = p ? (base + 3 + 10 * p) * (1 + 0.7 * Math.pow(Math.max(0, 1 - t.t / 0.14), 2)) : base;
    ctx.font = `${p ? 900 : 'bold'} ${Math.round(size)}px system-ui, sans-serif`;
    ctx.lineWidth = p ? 5 : 3; ctx.lineJoin = 'round'; ctx.strokeStyle = p ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.7)';
    ctx.strokeText(t.text, x, y);
    ctx.fillStyle = p ? (p > 0.75 ? '#fb923c' : '#fde047') : t.color; ctx.fillText(t.text, x, y);
  }

  // ───────────────────────── 배경음악 (오리지널 작곡, Web Audio 합성) ─────────────────────────
  const Music = (() => {
    const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const TRACKS = {
      menu: {
        bpm: 100, vol: 0.32,
        chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
        bass: [41, 40, 38, 36], bassSteps: [0, 6, 10],
        arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2],
        kick: [0, 10], snare: [4, 12], hat: [2, 6, 10, 14],
        lead: null,
      },
      battle: {
        bpm: 140, vol: 0.3,
        chords: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]],
        bass: [38, 34, 36, 33], bassSteps: [0, 2, 4, 6, 8, 10, 12, 14], bassOct: true,
        stab: [0, 3, 6, 10, 12],
        kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14, 15],
        lead: [
          74, 0, 72, 0, 69, 0, 72, 74, 0, 0, 77, 0, 76, 0, 74, 0,
          72, 0, 70, 0, 65, 0, 70, 72, 0, 0, 74, 0, 72, 0, 70, 0,
          72, 0, 76, 0, 79, 0, 76, 72, 0, 0, 74, 0, 76, 0, 79, 0,
          81, 0, 0, 0, 79, 0, 76, 0, 73, 0, 0, 0, 76, 0, 0, 0,
        ],
      },
    };
    let ac = null, bus = null, noise = null, timer = null, track = null, step = 0, next = 0, ducked = false, unlocked = false;

    function ctxReady() {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      ac = audio;
      if (!bus) {
        bus = ac.createGain();
        bus.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function applyGain() {
      if (!bus) return;
      const v = muted || !track ? 0 : TRACKS[track].vol * (ducked ? 0.35 : 1);
      bus.gain.setTargetAtTime(v, ac.currentTime, 0.08);
    }
    function tone(freq, t, dur, type, vol, attack = 0.005) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + dur + 0.02);
    }
    function noiseHit(t, dur, freq, vol) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(bus);
      s.start(t); s.stop(t + dur + 0.02);
    }
    function kick(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(bus);
      o.start(t); o.stop(t + 0.22);
    }
    function playStep(T, s, t) {
      const bar = Math.floor(s / 16) % 4, i = s % 16, sixteenth = 60 / T.bpm / 4;
      const chord = T.chords[bar];
      if (T.kick.includes(i)) kick(t);
      if (T.snare.includes(i)) { noiseHit(t, 0.13, 1500, 0.35); tone(190, t, 0.08, 'triangle', 0.2); }
      if (T.hat.includes(i)) noiseHit(t, 0.03, 7000, 0.12);
      if (T.bassSteps.includes(i)) {
        const oct = T.bassOct && i % 4 === 2 ? 12 : 0;
        tone(mf(T.bass[bar] + oct), t, sixteenth * 1.8, 'sawtooth', 0.16);
        tone(mf(T.bass[bar] + oct - 12), t, sixteenth * 1.8, 'sine', 0.22);
      }
      if (T.arp) tone(mf(chord[T.arp[i] % chord.length] + 12), t, sixteenth * 2.2, 'triangle', 0.09);
      if (T.arp && i === 0) chord.forEach((n) => tone(mf(n), t, sixteenth * 15, 'sine', 0.035, 0.2));
      if (T.stab && T.stab.includes(i)) chord.forEach((n) => tone(mf(n + 12), t, sixteenth * 1.2, 'square', 0.03));
      if (T.lead) {
        const n = T.lead[s % 64];
        if (n) {
          let len = 1;
          while (len < 4 && !T.lead[(s + len) % 64]) len++;
          tone(mf(n), t, sixteenth * len * 0.95, 'square', 0.045);
          tone(mf(n) * 1.005, t, sixteenth * len * 0.95, 'sawtooth', 0.02);
        }
      }
    }
    function tick() {
      if (!track || !ac) return;
      const T = TRACKS[track], sixteenth = 60 / T.bpm / 4;
      if (next < ac.currentTime) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.15) {
        playStep(T, step, next);
        step = (step + 1) % 64;
        next += sixteenth;
      }
    }
    return {
      play(name) {
        if (!unlocked) { track = name; return; }
        ctxReady();
        if (track === name && timer) return;
        track = name; step = 0; next = ac.currentTime + 0.1;
        applyGain();
        clearInterval(timer);
        timer = setInterval(tick, 25);
      },
      unlock() {
        if (unlocked) return;
        unlocked = true;
        const t = track || 'menu';
        track = null;
        this.play(t);
      },
      duck(v) { ducked = v; applyGain(); },
      refresh: applyGain,
    };
  })();
  const unlockAudio = () => Music.unlock();
  // iOS/안드로이드: 사용자 제스처 안에서 오디오를 깨우고, 매 터치마다 다시 깨움
  const wakeAudio = () => {
    Music.unlock();
    if (audio && audio.state !== 'running') audio.resume().catch(() => {});
  };
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, wakeAudio, { passive: true });

  // ───────────────────────── 맵 ─────────────────────────
  // 칸(CELL) 단위 [x, y, w, h] 목록을 점대칭(+좌우대칭)으로 복제해 공정한 지형을 만든다.
  const MAPS = [
    { id: 'random', name: '랜덤 아레나', desc: '판마다 지형이 새로 바뀌어요',
      theme: { floorA: '#4a8058', floorB: '#528a60', outer: '#1d3a30', wallSide: '#8a5630', wallTop: '#d0925c', seam: '#7a4a28', bush: '#2f9a4c', fence: '#5b3b24' } },
    { id: 'canyon', name: '사막 협곡', desc: '바위 벽이 세 갈래 길을 만드는 협곡',
      theme: { floorA: '#b48f58', floorB: '#bd9960', outer: '#5c3d1e', wallSide: '#8f4a2a', wallTop: '#c46d43', seam: '#7a3c20', bush: '#8a9a3a', fence: '#4a2c15' },
      walls: [[7, 4, 1, 4], [3, 8, 2, 1], [10, 5, 2, 1], [0, 6, 2, 1]],
      bushes: [[8, 1, 2, 2], [4, 4, 2, 3], [1, 2, 2, 1]] },
    { id: 'garden', name: '수풀 정원', desc: '수풀이 가득해 매복하기 좋은 정원',
      theme: { floorA: '#3d7a46', floorB: '#45844e', outer: '#163020', wallSide: '#5f6b6b', wallTop: '#9aa5a5', seam: '#4b5555', bush: '#23883e', fence: '#3d4a3d' },
      walls: [[6, 3, 1, 2], [11, 6, 3, 1], [3, 8, 1, 3], [9, 4, 1, 1]],
      bushes: [[1, 5, 3, 2], [7, 2, 2, 2], [5, 7, 2, 2], [9, 8, 2, 3], [2, 1, 3, 1], [7, 5, 2, 1], [0, 9, 2, 1]] },
    { id: 'fortress', name: '얼음 요새', desc: '가운데 요새를 두고 싸우는 설원',
      theme: { floorA: '#6d8fa6', floorB: '#7898ae', outer: '#1f3346', wallSide: '#4f6f8f', wallTop: '#b4d0e3', seam: '#3d5a76', bush: '#2f7f6f', fence: '#2a4258' },
      walls: [[9, 6, 3, 1], [8, 7, 1, 2], [4, 5, 2, 2], [0, 9, 3, 1]],
      bushes: [[4, 2, 2, 2], [5, 8, 2, 3], [9, 3, 2, 1]] },
    { id: 'plaza', name: '노을 광장', desc: '기둥 몇 개뿐인 탁 트인 광장',
      theme: { floorA: '#b0705a', floorB: '#bb7a62', outer: '#2a1a2a', wallSide: '#5a3a5e', wallTop: '#a67bb0', seam: '#4a2e4e', bush: '#6a8f3a', fence: '#3a2440' },
      walls: [[5, 4, 1, 1], [9, 7, 1, 1], [3, 8, 1, 1], [12, 5, 1, 1], [8, 2, 1, 1]],
      bushes: [[6, 1, 2, 1], [1, 6, 2, 2]] },
    // 친구와 1대1 전용: 관중석 벽으로 둘러싼 작은 경기장 (bounds 안에서만 움직임)
    { id: 'duel', name: '결투장', desc: '친구와 1대1로 붙는 작은 경기장', hidden: true,
      bounds: { x0: 5 * CELL, y0: 3 * CELL, x1: 20 * CELL, y1: 16 * CELL },
      theme: { floorA: '#6a4238', floorB: '#744a3e', outer: '#26101c', wallSide: '#6a3f1a', wallTop: '#a06c2c', seam: '#7a4e1e', bush: '#5a8f3a', fence: '#3a1a22' },
      walls: [[0, 0, 25, 3], [0, 3, 5, 13], [12, 9, 1, 1], [8, 6, 2, 1], [6, 9, 1, 1]],
      bushes: [[10, 8, 1, 3], [6, 4, 2, 1], [5, 7, 1, 1]] },
  ];
  const mapById = (id) => MAPS.find((m) => m.id === id);
  let mapId = 'random';
  const currentMap = () => mapById(mapId) || MAPS[0];
  const FULL_BOUNDS = { x0: 0, y0: 0, x1: WORLD.w, y1: WORLD.h };
  let bounds = FULL_BOUNDS; // 지금 맵에서 움직일 수 있는 범위
  // 개인전 출발 지점 (모든 맵에서 비워 둠)
  const FFA_SPAWNS = [[220, 200], [1000, 140], [1780, 200], [1780, 1320], [1000, 1380], [220, 1320]].map(([x, y]) => ({ x, y }));
  const ZONE = { x: WORLD.w / 2, y: WORLD.h / 2, r: 165 };

  function randomLayout(rnd) {
    const W = [], B = [];
    const cols = WORLD.w / CELL, rows = WORLD.h / CELL;
    const addMirrored = (list, rect) => {
      list.push(rect);
      list.push({ x: WORLD.w - rect.x - rect.w, y: rect.y, w: rect.w, h: rect.h });
    };
    for (let i = 0; i < 11; i++) {
      let w = 1 + Math.floor(rnd() * 3), h = 1 + Math.floor(rnd() * 2);
      if (rnd() < 0.5) [w, h] = [h, w];
      const cx = Math.floor(rnd() * (Math.floor(cols / 2) - w));
      const cy = 2 + Math.floor(rnd() * (rows - 4 - h));
      addMirrored(W, { x: cx * CELL, y: cy * CELL, w: w * CELL, h: h * CELL });
    }
    if (rnd() < 0.7) W.push({ x: WORLD.w / 2 - CELL / 2, y: WORLD.h / 2 - CELL, w: CELL, h: CELL * 2 });
    for (let i = 0; i < 7; i++) {
      const w = 2 + Math.floor(rnd() * 2), h = 1 + Math.floor(rnd() * 2);
      const cx = Math.floor(rnd() * (Math.floor(cols / 2) - w));
      const cy = 1 + Math.floor(rnd() * (rows - 2 - h));
      const rect = { x: cx * CELL, y: cy * CELL, w: w * CELL, h: h * CELL };
      if (W.some((wl) => wl.x < rect.x + rect.w && wl.x + wl.w > rect.x && wl.y < rect.y + rect.h && wl.y + wl.h > rect.y)) continue;
      addMirrored(B, rect);
    }
    return { W, B };
  }
  function symLayout(cells) {
    const out = [], seen = new Set();
    for (const [x, y, w, h] of cells || []) {
      for (const [cx, cy] of [[x, y], [25 - x - w, y], [25 - x - w, 19 - y - h], [x, 19 - y - h]]) {
        const k = `${cx},${cy},${w},${h}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({ x: cx * CELL, y: cy * CELL, w: w * CELL, h: h * CELL });
      }
    }
    return out;
  }
  // 맵 지형 계산 (전역 상태를 건드리지 않음: 미리보기에도 사용)
  function buildLayout(id, seed, forMode) {
    const m = mapById(id) || MAPS[0];
    let W, B;
    if (m.id === 'random') ({ W, B } = randomLayout(mulberry32(seed)));
    else { W = symLayout(m.walls); B = symLayout(m.bushes); }
    // 출발 지점과 (점령전) 중앙 구역은 항상 비워 둠
    const clear = [
      { x: WORLD.w / 2, y: WORLD.h - 140, r: 230 }, { x: WORLD.w / 2, y: 140, r: 230 },
      ...FFA_SPAWNS.map((p) => ({ ...p, r: 150 })),
    ];
    if (m.bounds) clear.length = 0; // 출발 지점을 직접 비워 둔 맵
    if (forMode === 'zone') clear.push({ ...ZONE, r: ZONE.r + 20 });
    W = W.filter((w) => !clear.some((c) => circleRect(c.x, c.y, c.r, w)));
    B = B.filter((b) => !W.some((w) => w.x < b.x + b.w && w.x + w.w > b.x && w.y < b.y + b.h && w.y + w.h > b.y));
    return { walls: W, bushes: B };
  }
  function generateMap(seed) {
    const L = buildLayout(mapId, seed, mode);
    walls = L.walls; bushes = L.bushes; bounds = currentMap().bounds || FULL_BOUNDS;
  }

  function randomFreePoint(yMin, yMax, r = 30) {
    for (let i = 0; i < 200; i++) {
      const x = rand(r + 20, WORLD.w - r - 20), y = rand(yMin, yMax);
      if (isFree(x, y, r)) return { x, y };
    }
    return { x: WORLD.w / 2, y: (yMin + yMax) / 2 };
  }

  // ───────────────────────── 엔티티 ─────────────────────────
  function makeEntity(hero, team, x, y, opts = {}) {
    const hpMul = opts.hpMul || 1;
    return {
      hero, team, x, y, vx: 0, vy: 0, r: 24,
      hp: hero.hp * hpMul, maxHp: hero.hp * hpMul,
      dmgMul: opts.dmgMul || 1,
      ammo: MAX_AMMO, maxAmmo: MAX_AMMO, reloadT: 0, cd: 0, charge: 0, evo: 1, evoCd: 0,
      chargeNeed: hero.atk.dmg * hero.atk.count * 3.2,
      aim: team === 0 ? -Math.PI / 2 : Math.PI / 2,
      lastHurt: -99, lastAttack: -99, shieldT: 0, slowT: 0, dashT: 0, dashV: null, dashHit: null, dashDmg: 0,
      techCd: 1.5, stunT: 0, invulnT: 0, counterT: 0, jumpT: 0, kbx: 0, kby: 0,
      flash: 0, alive: true, isBot: !!opts.isBot, isTurret: false, inBush: false,
      ai: opts.isBot ? {
        strafe: 1, strafeT: 0, shootT: rand(0.6, 1.4), think: 0, wp: null,
        rate: opts.rate || 1, inacc: opts.inacc || 0.2, lead: rand(0.3, 0.9),
      } : null,
    };
  }

  function makeTurret(owner, x, y) {
    const sup = owner.hero.sup;
    return {
      hero: { name: '포탑', color: owner.hero.color, atk: { dmg: sup.dmg, speed: 1000, range: 480, r: 6 } },
      team: owner.team, owner, x, y, vx: 0, vy: 0, r: 20,
      hp: sup.hp * (owner.isBot ? 0.7 : 1), maxHp: sup.hp * (owner.isBot ? 0.7 : 1),
      dmgMul: owner.dmgMul, aim: owner.aim, fireT: 0.4, life: 12,
      lastHurt: -99, lastAttack: -99, shieldT: 0, slowT: 0, flash: 0,
      alive: true, isTurret: true, isBot: false, inBush: false, charge: 0, chargeNeed: Infinity,
    };
  }

  // 숨기: 은신 중이면 완전히 안 보임. 수풀 속이면 가까이 와도 안 보이고, 공격한 직후 0.8초만 위치가 드러남
  function canSee(viewer, target) {
    if (target.cloakT > 0) return false;
    if (!target.inBush) return true;
    return now - target.lastAttack < 0.8;
  }

  function nearestEnemy(e, maxRange = Infinity, needSight = true) {
    let best = null, bd = maxRange;
    for (const o of entities) {
      if (!o.alive || o.team === e.team) continue;
      if (needSight && !canSee(e, o)) continue;
      const d = dist(e, o);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  function resolveWalls(e) {
    for (const w of walls) {
      const nx = clamp(e.x, w.x, w.x + w.w), ny = clamp(e.y, w.y, w.y + w.h);
      const dx = e.x - nx, dy = e.y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= e.r * e.r) continue;
      if (d2 > 0.0001) {
        const d = Math.sqrt(d2);
        e.x += (dx / d) * (e.r - d); e.y += (dy / d) * (e.r - d);
      } else {
        const left = e.x - w.x, right = w.x + w.w - e.x, top = e.y - w.y, bottom = w.y + w.h - e.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) e.x = w.x - e.r; else if (m === right) e.x = w.x + w.w + e.r;
        else if (m === top) e.y = w.y - e.r; else e.y = w.y + w.h + e.r;
      }
    }
    e.x = clamp(e.x, bounds.x0 + e.r, bounds.x1 - e.r);
    e.y = clamp(e.y, bounds.y0 + e.r, bounds.y1 - e.r);
  }

  function moveEntity(e, mx, my, dt) {
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    let spd = e.hero.speed * SPEED_SCALE;
    if (e.slowT > 0) spd *= 0.5;
    if (e.shieldT > 0) spd *= 1.25;
    if (e.frenzyT > 0) spd *= 1.15;
    if (e.cloakT > 0) spd *= 1.15;
    if (e.giantT > 0) spd *= 0.92;
    if (e.passive === 'swift') spd *= 1.12;
    if (e.transcend) spd *= 1.08;
    e.vx = mx * spd; e.vy = my * spd;
    e.x += e.vx * dt; e.y += e.vy * dt;
    resolveWalls(e);
  }

  // ───────────────────────── 전투 ─────────────────────────
  function spawnProjectile(e, ang, atk, mult, opts = {}) {
    const spd = atk.speed;
    projectiles.push({
      x: e.x + Math.cos(ang) * (e.r * 0.8), y: e.y + Math.sin(ang) * (e.r * 0.8),
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, speed: spd,
      traveled: 0, max: atk.range, r: atk.r || 6,
      dmg: atk.dmg * mult * e.dmgMul, team: e.team, owner: e,
      pierce: !!atk.pierce, bounce: atk.bounce || 0, slow: atk.slow || 0,
      color: e.hero.color, hit: new Set(), noCharge: !!opts.noCharge, big: !!opts.big,
      kind: atk.kind, knock: atk.knock || 0,
    });
    const p = projectiles[projectiles.length - 1];
    if (atk.kind === 'boomerang') { p.range0 = atk.range; p.max = Infinity; }
    if (atk.kind === 'wave') { p.r0 = p.r; p.grow = atk.grow; }
    if (atk.kind === 'fireball' || atk.kind === 'sunorb' || atk.kind === 'bubble') { p.blast = atk.blast; p.burn = atk.burn || 0; p.heal = atk.heal || 0; }
    if (atk.kind === 'bubble') p.color = '#bae6fd';
    if (atk.kind === 'gravity') p.color = '#312e81';
    if (atk.kind === 'boulder') p.color = '#78716c';
    if (atk.kind === 'split') p.color = '#e0f2fe';
    if (atk.kind === 'shuriken') p.color = '#e2e8f0';
    if (atk.kind === 'hook') { p.color = '#cbd5e1'; p.x0 = e.x; p.y0 = e.y; }
    return p;
  }

  function spawnLob(e, tx, ty, radius, dmg, opts = {}) {
    const d = Math.hypot(tx - e.x, ty - e.y);
    projectiles.push({
      lob: true, x: e.x, y: e.y, x0: e.x, y0: e.y, tx, ty, t: 0, dur: 0.45 + d / 1300,
      radius, dmg: dmg * e.dmgMul, team: e.team, owner: e, r: opts.r || 11,
      slow: opts.slow || 0, color: e.hero.color, noCharge: !!opts.noCharge, puddle: opts.puddle || null, lava: opts.lava || null,
    });
  }

  // ───── 새 캐릭터 전용 공격 ─────
  function segBlocked(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(len / 14);
    for (let i = 1; i <= n; i++) {
      const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n;
      if (walls.some((w) => pointInRect(x, y, w))) return true;
    }
    return false;
  }
  // 벽에 막힐 때까지 직선으로 뻗는 끝점
  function rayEnd(x, y, ang, range) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    let d = 0;
    for (; d < range; d += 12) {
      const px = x + c * d, py = y + sn * d;
      if (px < 0 || py < 0 || px > WORLD.w || py > WORLD.h || walls.some((w) => pointInRect(px, py, w))) break;
    }
    return { x: x + c * d, y: y + sn * d, d };
  }
  // 즉발 레이저: 선 위의 적 모두에게 피해
  function fireLaser(e, ang, range, dmg, opts = {}) {
    const sx = e.x + Math.cos(ang) * e.r * 0.8, sy = e.y + Math.sin(ang) * e.r * 0.8;
    const end = rayEnd(sx, sy, ang, range);
    const c = Math.cos(ang), sn = Math.sin(ang);
    for (const o of entities) {
      if (!o.alive || o.team === e.team || (opts.hit && opts.hit.has(o))) continue;
      const dx = o.x - sx, dy = o.y - sy, along = dx * c + dy * sn;
      if (along < 0 || along > end.d + o.r) continue;
      if (Math.abs(-dx * sn + dy * c) < o.r + 7) {
        if (opts.hit) opts.hit.add(o);
        damage(o, dmg, e, opts.noCharge);
        burst(o.x, o.y, opts.color || '#67e8f9', 5);
      }
    }
    effects.push({ kind: 'laser', x1: sx, y1: sy, x2: end.x, y2: end.y, t: 0, dur: opts.dur || 0.2, color: opts.color || '#67e8f9', w: opts.w || 6 });
  }
  // 연쇄 번개: 첫 대상에서 가까운 적으로 줄줄이 튐
  function chainLightning(e, first, hops, dmg, stunT, hopR, noCharge) {
    const hit = new Set();
    let from = { x: e.x, y: e.y }, cur = first;
    for (let h = 0; h <= hops && cur; h++) {
      hit.add(cur);
      effects.push({ kind: 'bolt', x1: from.x, y1: from.y, x2: cur.x, y2: cur.y, t: 0, dur: 0.28, color: '#fde047', seed: Math.random() * 99 });
      damage(cur, dmg, e, noCharge);
      if (stunT) stun(cur, stunT);
      burst(cur.x, cur.y, '#fef08a', 6);
      from = cur;
      let next = null, bd = hopR;
      for (const o of entities) {
        if (!o.alive || o.team === e.team || hit.has(o) || o === cur) continue;
        const d = dist(cur, o);
        if (d < bd && !segBlocked(cur.x, cur.y, o.x, o.y)) { bd = d; next = o; }
      }
      cur = next; dmg *= 0.75;
    }
    return hit.size;
  }
  function fireChain(e, ang, atk) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    let best = null, bd = Infinity;
    for (const o of entities) {
      if (!o.alive || o.team === e.team) continue;
      const dx = o.x - e.x, dy = o.y - e.y, along = dx * c + dy * sn;
      if (along < 0 || along > atk.range) continue;
      if (Math.abs(-dx * sn + dy * c) > o.r + 34) continue;
      if (along < bd && !segBlocked(e.x, e.y, o.x, o.y)) { bd = along; best = o; }
    }
    if (best) chainLightning(e, best, atk.hops, atk.dmg * e.dmgMul, 0, 230);
    else {
      const end = rayEnd(e.x, e.y, ang, atk.range);
      effects.push({ kind: 'bolt', x1: e.x, y1: e.y, x2: end.x, y2: end.y, t: 0, dur: 0.22, color: '#fde047', seed: Math.random() * 99 });
    }
  }
  function ignite(o, src, t, dps) {
    if (!o.alive || o.isTurret) return;
    o.burnT = Math.max(o.burnT || 0, t); o.burnDps = Math.max(o.burnDps || 0, dps); o.burnSrc = src;
  }
  // 투사체가 사라질 때 (화염구/태양구 폭발, 얼음 분열)
  function projEnd(p) {
    if (p.blast) {
      const sun = p.kind === 'sunorb', bub = p.kind === 'bubble', emp = p.stunB > 0;
      effects.push({ kind: 'ring', x: p.x, y: p.y, r: 10, maxR: p.blast, t: 0, dur: 0.35, color: sun ? '#fde68a' : bub ? '#7dd3fc' : emp ? '#34d399' : '#f97316' });
      burst(p.x, p.y, sun ? '#fef3c7' : bub ? '#e0f2fe' : emp ? '#a7f3d0' : '#fb923c', 12);
      for (const o of entities) {
        if (!o.alive || Math.hypot(o.x - p.x, o.y - p.y) > p.blast + o.r) continue;
        if (o.team !== p.team) {
          damage(o, p.dmg, p.owner, p.noCharge);
          if (p.slow) o.slowT = Math.max(o.slowT, p.slow);
          if (p.burn) ignite(o, p.owner, p.burn, 180 * (p.owner.dmgMul || 1));
          if (p.stunB && o.alive) stun(o, p.stunB);
        } else if (sun && !o.isTurret && o.hp < o.maxHp) {
          const h = Math.min(p.heal, o.maxHp - o.hp);
          o.hp += h;
          floatText(o.x, o.y - 40, '+' + Math.round(h), '#4ade80');
        }
      }
    }
    if (p.kind === 'split' && !p.shard) {
      const base = Math.atan2(p.vy, p.vx);
      for (const off of [-0.55, 0, 0.55]) {
        const a = base + off;
        projectiles.push({
          x: p.x, y: p.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, speed: 900, traveled: 0, max: 210, r: 6,
          dmg: p.dmg * 0.4, team: p.team, owner: p.owner, pierce: false, bounce: 0, slow: 0.8,
          color: '#e0f2fe', hit: new Set(p.hit), noCharge: p.noCharge, big: false, kind: 'split', shard: true, knock: 0,
        });
      }
      burst(p.x, p.y, '#e0f2fe', 6);
    }
  }
  // 바닥 지속 효과 (웅덩이 / 불길 / 회오리)
  function updateFields(dt) {
    for (let i = fields.length - 1; i >= 0; i--) {
      const f = fields[i];
      f.t += dt;
      if (f.vx || f.vy) {
        const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
        if (isFree(nx, ny, 8)) { f.x = nx; f.y = ny; } else { f.vx = f.vy = 0; }
      }
      if (f.kind === 'mine') {
        // 지뢰: 0.6초 뒤 작동, 적이 닿으면 폭발
        const trig = f.t > 0.6 && entities.some((o) => o.alive && o.team !== f.team && !o.isClone && Math.hypot(o.x - f.x, o.y - f.y) < f.r + o.r);
        if (trig || f.t >= f.dur) {
          if (trig) {
            areaDamage(f.owner, f.x, f.y, f.blast, f.dmg, { noCharge: true });
            fx({ kind: 'boom', x: f.x, y: f.y, r: f.blast, dur: 0.5, color: '#f97316' });
            burst(f.x, f.y, '#fde047', 14);
            if (player && Math.hypot(player.x - f.x, player.y - f.y) < 700) cam.shake = Math.min(12, cam.shake + 5);
          }
          fields.splice(i, 1);
        }
        continue;
      }
      f.tick = (f.tick || 0) - dt;
      const doTick = f.tick <= 0;
      if (doTick) f.tick = 0.25;
      for (const o of entities) {
        if (!o.alive || o.team === f.team) continue;
        const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy);
        if (d > f.r + o.r * 0.5) continue;
        if (f.pull && !o.isTurret && d > 8) {
          o.x += (dx / d) * f.pull * dt; o.y += (dy / d) * f.pull * dt;
          resolveWalls(o);
        }
        if (f.slow) o.slowT = Math.max(o.slowT, f.slow);
        if (doTick) {
          damage(o, f.dps * 0.25, f.owner, true);
          if (f.kind === 'fire') ignite(o, f.owner, 1.5, f.dps * 0.35);
        }
      }
      if (f.t >= f.dur) fields.splice(i, 1);
    }
  }

  function lobTarget(e, ang, aimDist, range) {
    const d = clamp(aimDist || range, 60, range);
    return { x: clamp(e.x + Math.cos(ang) * d, bounds.x0 + 10, bounds.x1 - 10), y: clamp(e.y + Math.sin(ang) * d, bounds.y0 + 10, bounds.y1 - 10) };
  }

  function spawnVolley(e, ang, atk, mult, count, aimDist, opts = {}) {
    for (let i = 0; i < count; i++) {
      const off = count > 1 ? (i / (count - 1) - 0.5) * (atk.spread || 0) : 0;
      const a = ang + off + (atk.burst ? rand(-1, 1) * (atk.spread || 0) * 0.5 : 0);
      if (atk.lob) {
        const t = lobTarget(e, a, aimDist, atk.range);
        spawnLob(e, t.x, t.y, atk.lob, atk.dmg * mult, { ...opts, slow: atk.slow, puddle: atk.puddle, lava: atk.lava });
      } else {
        spawnProjectile(e, a, atk, mult, opts);
      }
    }
  }

  // 루미: 프리즘 광선 — 일정 거리에서 무지개 세 갈래로 갈라짐
  function beamSeg(e, x, y, a, range, dmg, color, w, hit) {
    const end = rayEnd(x, y, a, range), c = Math.cos(a), sn = Math.sin(a);
    for (const o of entities) {
      if (!o.alive || o.team === e.team || hit.has(o)) continue;
      const dx = o.x - x, dy = o.y - y, along = dx * c + dy * sn;
      if (along < 0 || along > end.d + o.r) continue;
      if (Math.abs(-dx * sn + dy * c) < o.r + 8) { hit.add(o); damage(o, dmg, e); burst(o.x, o.y, color, 5); }
    }
    effects.push({ kind: 'laser', x1: x, y1: y, x2: end.x, y2: end.y, t: 0, dur: 0.24, color, w });
    return end;
  }
  function prismAttack(e, ang, atk) {
    const hit = new Set();
    const seg = (x, y, a, range, dmg, color, w) => beamSeg(e, x, y, a, range, dmg, color, w, hit);
    const sx = e.x + Math.cos(ang) * e.r * 0.8, sy = e.y + Math.sin(ang) * e.r * 0.8;
    const main = seg(sx, sy, ang, atk.split, atk.dmg * e.dmgMul, '#f8fafc', 7);
    if (main.d >= atk.split - 13) {
      ['#f472b6', '#facc15', '#38bdf8'].forEach((col, i) => seg(main.x, main.y, ang + (i - 1) * 0.32, atk.range - atk.split, atk.dmg * 0.6 * e.dmgMul, col, 4));
      fx({ kind: 'hit', x: main.x, y: main.y, dur: 0.22, color: '#f5f3ff', rot: Math.random() * 3, size: 1.3 });
    }
  }
  // ───── 새 캐릭터 연속 공격: 1타 → 2타 → 3타 (2.2초 안에 이어 쏘면 다음 기술) ─────
  function comboAttack(e, ang, aimDist, atk, n) {
    const id = e.hero.id, m = e.dmgMul;
    if (n === 2) impactFx(e.x + Math.cos(ang) * 44, e.y + Math.sin(ang) * 44, '3타!', e.hero.color, 0.9);
    if (id === 'shiro') {
      if (n === 1) spawnVolley(e, ang, { ...atk, count: 5, spread: 0.85 }, 0.75, 5, aimDist);
      else {
        spawnProjectile(e, ang, { ...atk, r: 16, dmg: atk.dmg * 2.4, speed: 880, range: 620, pierce: true, bounce: 2 }, 1, { big: true });
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: 60, spread: 0.8, dur: 0.2, color: '#fecdd3', dir: 1 });
      }
    } else if (id === 'lumi') {
      const sx = e.x + Math.cos(ang) * e.r * 0.8, sy = e.y + Math.sin(ang) * e.r * 0.8, px = -Math.sin(ang), py = Math.cos(ang);
      if (n === 1) {
        [-1, 1].forEach((k, i) => beamSeg(e, sx + px * 13 * k, sy + py * 13 * k, ang, atk.range * 0.9, atk.dmg * 0.75 * m, i ? '#f0abfc' : '#a5f3fc', 5, new Set()));
      } else {
        const cols = ['#f87171', '#facc15', '#4ade80', '#38bdf8', '#c084fc'], hit = new Set();
        cols.forEach((col, i) => beamSeg(e, sx, sy, ang + (i - 2) * 0.24, 420, atk.dmg * 0.65 * m, col, 4, hit));
        fx({ kind: 'hit', x: sx, y: sy, dur: 0.25, color: '#f5f3ff', rot: 0, size: 1.5 });
      }
    } else if (id === 'volca') {
      if (n === 1) {
        for (let k = -1; k <= 1; k++) {
          const t = lobTarget(e, ang + k * 0.38, aimDist * rand(0.75, 1.05), atk.range);
          spawnLob(e, t.x, t.y, 55, atk.dmg * 0.5, { r: 8, lava: { r: 40, dur: 1.8, dps: 220 } });
        }
      } else {
        const end = rayEnd(e.x, e.y, ang, 380);
        for (let k = 1; k <= 5; k++) {
          const d = k * 72; if (d > end.d) break;
          const x = e.x + Math.cos(ang) * d, y = e.y + Math.sin(ang) * d;
          timers.push({ t: k * 0.07, fn: () => {
            if (!e.alive) return;
            areaDamage(e, x, y, 55, atk.dmg * 0.7 * m);
            fx({ kind: 'pillar', x, y, dur: 0.45, color: '#f97316' });
            burst(x, y, '#fdba74', 6);
            fields.push({ kind: 'fire', x, y, r: 45, t: 0, dur: 1.6, team: e.team, owner: e, dps: 240 * m });
          } });
        }
      }
    } else if (id === 'reef') {
      if (n === 1) {
        for (let k = -1; k <= 1; k++) {
          const b = spawnProjectile(e, ang + k * 0.3, { ...atk, r: 9, dmg: atk.dmg * 0.5, speed: 620 }, 1);
          b.blast = 50; b.slow = 0.8;
        }
      } else {
        const sx = e.x + Math.cos(ang) * e.r * 0.8, sy = e.y + Math.sin(ang) * e.r * 0.8, hit = new Set();
        const end = beamSeg(e, sx, sy, ang, 430, atk.dmg * 1.1 * m, '#38bdf8', 12, hit);
        for (const o of hit) if (o.alive) { knock(o, ang, 650); o.slowT = Math.max(o.slowT, 1.2); }
        for (let k = 1; k <= 4; k++) effects.push({ kind: 'puff', x: sx + (end.x - sx) * k / 4, y: sy + (end.y - sy) * k / 4, t: 0, dur: 0.4, color: '#bae6fd', size: 18 });
      }
    } else if (id === 'haneul') {
      if (n === 1) {
        for (let k = 0; k < 3; k++) timers.push({ t: k * 0.09, fn: () => { if (e.alive) spawnProjectile(e, e.aim + rand(-0.06, 0.06), { ...atk, dmg: atk.dmg * 0.55 }, 1); } });
      } else {
        spawnProjectile(e, ang, { ...atk, r: 12, dmg: atk.dmg * 2.1, speed: 2100, range: 950, knock: 380 }, 1, { big: true });
        fx({ kind: 'muzzle', x: e.x + Math.cos(ang) * 40, y: e.y + Math.sin(ang) * 40, ang, dur: 0.2, color: '#f0abfc', size: 2.2 });
      }
    } else if (id === 'kuma') {
      if (n === 1) {
        clawAttack(e, ang - 0.35, { ...atk, dmg: atk.dmg * 0.7, arc: 0.75 });
        timers.push({ t: 0.12, fn: () => { if (e.alive) clawAttack(e, ang + 0.35, { ...atk, dmg: atk.dmg * 0.7, arc: 0.75 }); } });
      } else {
        const end = rayEnd(e.x, e.y, ang, 190), sx = e.x, sy = e.y, c = Math.cos(ang), sn = Math.sin(ang);
        const tx = end.x - c * e.r, ty = end.y - sn * e.r, len = Math.hypot(tx - sx, ty - sy);
        for (const o of entities) {
          if (!o.alive || o.team === e.team) continue;
          const dx = o.x - sx, dy = o.y - sy, along = dx * c + dy * sn;
          if (along < -o.r || along > len + o.r + 30 || Math.abs(-dx * sn + dy * c) > o.r + e.r + 6) continue;
          damage(o, atk.dmg * 1.4 * m, e);
          if (o.alive) { knock(o, ang, 520); stun(o, 0.5); }
          impactFx(o.x, o.y, '쾅!', '#fbbf24', 1.1);
        }
        if (isFree(tx, ty, e.r)) { e.x = tx; e.y = ty; }
        for (let k = 0; k < 4; k++) effects.push({ kind: 'ghost', x: sx + (e.x - sx) * k / 4, y: sy + (e.y - sy) * k / 4, t: 0, dur: 0.3, color: '#b45309', h: 0 });
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: 80, spread: 1, dur: 0.22, color: '#fde68a', dir: 1 });
        if (player && dist(e, player) < 700) cam.shake = Math.min(12, cam.shake + 4);
      }
    } else if (id === 'mist') {
      if (n === 1) {
        for (const k of [-1, 1]) spawnProjectile(e, ang + k * 0.22, { ...atk, r: 10, dmg: atk.dmg * 0.65 }, 1);
      } else {
        const t = lobTarget(e, ang, aimDist, atk.range);
        fields.push({ kind: 'blackhole', x: t.x, y: t.y, r: 110, t: 0, dur: 1.1, team: e.team, owner: e, dps: 300 * m, pull: 240 });
        timers.push({ t: 1.1, fn: () => {
          areaDamage(e, t.x, t.y, 115, atk.dmg * 0.9 * m);
          fx({ kind: 'boom', x: t.x, y: t.y, r: 115, dur: 0.4, color: '#818cf8' });
        } });
      }
    } else if (id === 'piko') {
      if (n === 1) {
        let tg = null, bd = atk.range;
        for (const o of entities) {
          if (!o.alive || o.team === e.team) continue;
          if ((o.inBush || o.cloakT > 0) && !canSee(e, o)) continue;
          let da = Math.atan2(o.y - e.y, o.x - e.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
          const d = dist(e, o);
          if (Math.abs(da) < 0.6 && d < bd && !segBlocked(e.x, e.y, o.x, o.y)) { bd = d; tg = o; }
        }
        if (tg) chainLightning(e, tg, 2, atk.dmg * 1.6 * m, 0, 230, false);
        else fireLaser(e, ang, atk.range * 0.8, atk.dmg * 1.2 * m, { color: '#6ee7b7', w: 4 });
      } else {
        const b = spawnProjectile(e, ang, { ...atk, r: 13, dmg: atk.dmg * 2.2, speed: 760 }, 1, { big: true });
        b.blast = 95; b.stunB = 0.6; b.color = '#34d399';
      }
    } else if (id === 'tiny') {
      const big = e.giantT > 0;
      if (n === 1) {
        const R = 150 * (big ? 1.4 : 1), arc = 1.35;
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(e, o) > R + o.r) continue;
          let da = Math.atan2(o.y - e.y, o.x - e.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > arc) continue;
          damage(o, atk.dmg * 0.9 * m * (big ? 1.4 : 1), e);
          if (!o.isTurret && o.alive) knock(o, ang + (da > 0 ? 1 : -1) * 1.2, 450);
          fx({ kind: 'hit', x: o.x, y: o.y, dur: 0.2, color: '#5eead4', rot: Math.random() * 3, size: 1.3 });
        }
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: R * 0.85, spread: arc, dur: 0.26, color: '#5eead4', dir: 1 });
      } else {
        e.jumpT = 0.42;
        const land = rayEnd(e.x, e.y, ang, 95);
        timers.push({ t: 0.32, fn: () => {
          if (!e.alive) return;
          const nx = land.x - Math.cos(ang) * 10, ny = land.y - Math.sin(ang) * 10;
          if (isFree(nx, ny, e.r)) { e.x = nx; e.y = ny; }
          const R = 125 * (big ? 1.4 : 1);
          for (const o of entities) {
            if (!o.alive || o.team === e.team || dist(e, o) > R + o.r) continue;
            damage(o, atk.dmg * 1.5 * m * (big ? 1.3 : 1), e);
            if (!o.isTurret && o.alive) { knock(o, Math.atan2(o.y - e.y, o.x - e.x), 450); stun(o, 0.6); }
          }
          fx({ kind: 'shock', x: e.x, y: e.y, maxR: R, dur: 0.5, color: '#fde047', cracks: Array.from({ length: 7 }, (_, j) => j * 0.9 + rand(-0.3, 0.3)) });
          burst(e.x, e.y, '#d6d3d1', 14);
          if (player && dist(e, player) < 700) cam.shake = Math.min(14, cam.shake + 6);
        } });
      }
    } else if (id === 'anka') {
      e.hookAt = now; // 2타를 쳤으면 3타까지 이어짐
      if (n === 1) {
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(e, o) > atk.melee + o.r) continue;
          if (angDiff(Math.atan2(o.y - e.y, o.x - e.x), ang) > 1.3 || segBlocked(e.x, e.y, o.x, o.y)) continue;
          damage(o, atk.dmg * 0.9 * m, e);
          o.slowT = Math.max(o.slowT, 0.8);
          fx({ kind: 'hit', x: o.x, y: o.y, dur: 0.2, color: '#c7d2fe', rot: Math.random() * 3, size: 1.3 });
        }
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: atk.melee * 0.85, spread: 1.3, dur: 0.26, color: '#a5b4fc', dir: 1 });
      } else {
        const end = rayEnd(e.x, e.y, ang, 85), R = 115;
        for (const o of entities) {
          if (!o.alive || o.team === e.team || Math.hypot(o.x - end.x, o.y - end.y) > R + o.r) continue;
          if (segBlocked(e.x, e.y, o.x, o.y)) continue;
          damage(o, atk.dmg * 1.35 * m, e);
          if (o.alive) stun(o, 0.6);
        }
        fx({ kind: 'shock', x: end.x, y: end.y, maxR: R, dur: 0.45, color: '#a5b4fc', cracks: Array.from({ length: 6 }, (_, j) => j + rand(-0.3, 0.3)) });
        burst(end.x, end.y, '#cbd5e1', 12);
        if (player && dist(e, player) < 700) cam.shake = Math.min(12, cam.shake + 4);
      }
    }
  }
  // 앙카: 쇠사슬로 적을 (x, y) 바로 앞까지 끌어옴. 밀쳐내기와 같은 힘을 써서 벽·무적·거인화 규칙도 그대로 따름
  function reelIn(o, x, y, gap, stunT) {
    const d = Math.hypot(x - o.x, y - o.y);
    if (o.isTurret || !o.alive) return;
    // 밀쳐내는 힘 v는 줄어들면서 모두 v / 5.8 만큼 움직임 (updateEntity의 0.003^dt)
    if (d > gap) knock(o, Math.atan2(y - o.y, x - o.x), (d - gap) * 5.8);
    stun(o, stunT);
  }
  // 갈고리가 맞은 뒤에는 2·3타(닻)가 이어지고, 빗나가면 다시 갈고리부터
  const hookReady = (e) => now - (e.hookAt ?? -9) < 2.2;
  // 지금 누르면 나갈 공격이 닿는 거리 (봇이 거리를 잴 때 씀)
  const reachOf = (e) => (e.hero.atk.kind === 'hook' && hookReady(e) && (e.comboN || 0) < 2 ? e.hero.atk.melee : e.hero.atk.range);

  // 타이니: 앞을 내려찍는 망치 (거인화 중이면 더 크고 세고 기절까지)
  function hammerAttack(e, ang, atk) {
    const big = e.giantT > 0, R = atk.blast * (big ? 1.55 : 1);
    const end = rayEnd(e.x, e.y, ang, (big ? 135 : 100));
    const cx = end.x, cy = end.y;
    for (const o of entities) {
      if (!o.alive || o.team === e.team || Math.hypot(o.x - cx, o.y - cy) > R + o.r) continue;
      damage(o, atk.dmg * e.dmgMul * (big ? 1.4 : 1), e);
      if (!o.isTurret && o.alive) { knock(o, Math.atan2(o.y - cy, o.x - cx), big ? 520 : 300); if (big) stun(o, 0.5); }
    }
    fx({ kind: 'shock', x: cx, y: cy, maxR: R, dur: 0.4, color: big ? '#fde047' : '#5eead4', cracks: Array.from({ length: 5 }, (_, i) => i * 1.25 + rand(-0.3, 0.3)) });
    burst(cx, cy, '#a8a29e', big ? 14 : 8);
    if (player && Math.hypot(player.x - cx, player.y - cy) < 600) cam.shake = Math.min(12, cam.shake + (big ? 5 : 2.5));
  }
  // 쿠마: 앞쪽 부채꼴을 할퀴는 근접 공격
  function clawAttack(e, ang, atk) {
    for (const o of entities) {
      if (!o.alive || o.team === e.team) continue;
      const d = dist(e, o);
      if (d > atk.range + o.r) continue;
      let da = Math.atan2(o.y - e.y, o.x - e.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > atk.arc) continue;
      damage(o, atk.dmg * e.dmgMul, e);
      if (!o.isTurret) knock(o, Math.atan2(o.y - e.y, o.x - e.x), 260);
      fx({ kind: 'hit', x: o.x, y: o.y, dur: 0.2, color: '#fde68a', rot: Math.random() * 3, size: 1.3 });
    }
    for (const k of [-1, 1]) fx({ kind: 'slash', x: e.x, y: e.y, ang: ang + k * 0.12, r: atk.range * 0.85 + k * 12, spread: atk.arc, dur: 0.22, color: k > 0 ? '#fde68a' : e.hero.color, dir: k });
  }

  function tryAttack(e, ang, aimDist) {
    if (Net.guest) return Net.act('attack', ang, aimDist);
    if (!e.alive || e.ammo < 1 || e.cd > 0 || e.dashT > 0 || e.stunT > 0) return false;
    const atk = e.hero.atk;
    e.ammo -= 1; e.cd = e.frenzyT > 0 ? 0.16 : 0.32; e.lastAttack = now;
    if (e.cloakT > 0) { e.cloakT = 0; fx({ kind: 'portal', x: e.x, y: e.y, dur: 0.4, color: '#7c3aed' }); } e.lastShot = now; e.aim = ang;
    if (!atk.lob && atk.kind !== 'chain' && atk.kind !== 'claw' && atk.kind !== 'hammer') fx({ kind: 'muzzle', x: e.x + Math.cos(ang) * 36, y: e.y + Math.sin(ang) * 36, ang, dur: 0.1, color: e.hero.color, size: atk.kind === 'laser' ? 1.4 : 1 });
    if (atk.combo) {
      const n = now - (e.comboAt ?? -9) > 2.2 || (atk.kind === 'hook' && !hookReady(e)) ? 0 : ((e.comboN || 0) + 1) % 3;
      if (atk.kind === 'hook' && n === 0) e.hookAt = -9;
      e.comboN = n; e.comboAt = now;
      if (n > 0) { comboAttack(e, ang, aimDist, atk, n); if (e === player || dist(e, player || e) < 700) SFX.shoot(); return true; }
    }
    if (atk.kind === 'laser') fireLaser(e, ang, atk.range, atk.dmg * e.dmgMul, { color: '#67e8f9', w: 5 });
    else if (atk.kind === 'chain') fireChain(e, ang, atk);
    else if (atk.kind === 'claw') clawAttack(e, ang, atk);
    else if (atk.kind === 'prism') prismAttack(e, ang, atk);
    else if (atk.kind === 'hammer') hammerAttack(e, ang, atk);
    else if (atk.burst) {
      for (let i = 0; i < atk.count; i++) {
        timers.push({ t: i * atk.burst, fn: () => { if (e.alive) spawnVolley(e, e.aim, atk, 1, 1, aimDist); } });
      }
    } else {
      spawnVolley(e, ang, atk, 1, atk.count, aimDist);
    }
    if (e === player || dist(e, player || e) < 700) SFX.shoot();
    return true;
  }

  function trySuper(e, ang, aimDist) {
    if (Net.guest) return Net.act('super', ang, aimDist);
    if (!e.alive || e.charge < 1 || e.dashT > 0 || e.stunT > 0) return false;
    if (e.isClone) { // 분신은 자기가 만든 작은 분신이 남아 있거나, 작은 분신이 모두 10명이면 기다림
      const minis = entities.filter((o) => o.alive && o.isMini && o.owner === e.owner);
      if (minis.length > 8 || minis.some((o) => o.maker === e)) return false;
    }
    e.charge = 0; e.lastAttack = now; e.aim = ang;
    const atk = e.hero.atk, sup = e.hero.sup;
    effects.push({ kind: 'ring', x: e.x, y: e.y, r: e.r, maxR: e.r + 50, t: 0, dur: 0.35, color: '#fde047' });
    // 궁극기 연출: 이름 외치기 + 에너지 폭발 (+ 내 궁극기면 화면 번쩍·줌)
    fx({ kind: 'callout', x: e.x, y: e.y, label: sup.name, color: e.hero.color, dur: 1.1, src: e });
    fx({ kind: 'shock', x: e.x, y: e.y, maxR: 120, dur: 0.45, color: e.hero.color, cracks: [] });
    burst(e.x, e.y, e.hero.color, 18);
    if (e === player) { flashT = 0.3; camPunch = 1; cam.shake = Math.min(14, cam.shake + 4); }
    switch (sup.type) {
      case 'blast': case 'nova': case 'beam': case 'dash':
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: sup.type === 'nova' ? 90 : 150, spread: sup.type === 'nova' ? Math.PI : 0.9, dur: 0.3, color: e.hero.color, dir: 1 });
        if (sup.type === 'beam') fx({ kind: 'muzzle', x: e.x + Math.cos(ang) * 40, y: e.y + Math.sin(ang) * 40, ang, dur: 0.22, color: e.hero.color, size: 2.6 });
        break;
      case 'heal': case 'solar':
        fx({ kind: 'heal', x: e.x, y: e.y, dur: 1.1, color: '#4ade80', seed: Math.random() * 9 });
        break;
      case 'shield':
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 80, dur: 0.5, color: '#93c5fd', cracks: [] });
        break;
      case 'blink':
        fx({ kind: 'portal', x: e.x, y: e.y, dur: 0.5, color: e.hero.color });
        break;
    }
    switch (sup.type) {
      case 'blast': {
        const big = { ...atk, burst: 0, lob: 0, count: Math.max(atk.count * 2, 5), spread: Math.max((atk.spread || 0) * 1.4, 0.5),
          range: atk.range * 1.2, r: (atk.r || 6) * 1.5, pierce: true };
        spawnVolley(e, ang, big, 1.25, big.count, aimDist, { noCharge: true, big: true });
        break;
      }
      case 'beam':
        spawnProjectile(e, ang, { dmg: sup.dmg, speed: 1900, range: atk.range * 1.3, r: 18, pierce: true }, 1, { noCharge: true, big: true });
        break;
      case 'nova':
        for (let i = 0; i < sup.count; i++) {
          const a = ang + (i / sup.count) * Math.PI * 2;
          spawnProjectile(e, a, { dmg: sup.dmg, speed: 820, range: 480, r: 9, bounce: sup.bounce || 0, slow: sup.slow }, 1, { noCharge: true, big: true });
        }
        break;
      case 'bomb': {
        const t = lobTarget(e, ang, aimDist, 620);
        spawnLob(e, t.x, t.y, sup.radius, sup.dmg, { noCharge: true, r: 20, slow: sup.slow });
        break;
      }
      case 'storm': {
        const c = lobTarget(e, ang, aimDist, 650);
        for (let i = 0; i < sup.count; i++) {
          timers.push({ t: i * 0.14, fn: () => {
            if (!e.alive) return;
            const a = Math.random() * Math.PI * 2, d = i === 0 ? 0 : rand(40, 160);
            spawnLob(e, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, sup.radius, sup.dmg, { noCharge: true, r: 14 });
          } });
        }
        break;
      }
      case 'dash':
        e.dashT = sup.dist / 1300;
        e.dashV = { x: Math.cos(ang) * 1300, y: Math.sin(ang) * 1300 };
        e.dashHit = new Set();
        e.dashDmg = sup.dmg * e.dmgMul;
        break;
      case 'heal': {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * sup.amount);
        floatText(e.x, e.y - 40, '+' + Math.round(e.maxHp * sup.amount), '#4ade80');
        areaDamage(e, e.x, e.y, sup.radius, sup.dmg, { noCharge: true });
        effects.push({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: sup.radius, t: 0, dur: 0.5, color: '#4ade80' });
        SFX.heal();
        break;
      }
      case 'turret': {
        const t = lobTarget(e, ang, 80, 80);
        const p = isFree(t.x, t.y, 22) ? t : { x: e.x, y: e.y };
        entities.push(makeTurret(e, p.x, p.y));
        break;
      }
      case 'shield':
        e.shieldT = sup.dur;
        break;
      case 'multislash': {
        const hit = new Set();
        e.invulnT = Math.max(e.invulnT || 0, 0.25 + sup.hits * 0.17);
        for (let k = 0; k < sup.hits; k++) timers.push({ t: 0.05 + k * 0.17, fn: () => {
          if (!e.alive) return;
          let tg = null, bd = sup.radius;
          for (const o of entities) {
            if (!o.alive || o.team === e.team || hit.has(o) || o.isTurret) continue;
            if ((o.inBush || o.cloakT > 0) && !canSee(e, o)) continue;
            const d = dist(e, o);
            if (d < bd && !segBlocked(e.x, e.y, o.x, o.y)) { bd = d; tg = o; }
          }
          if (!tg) for (const o of entities) {
            // 남은 적이 하나뿐이면 같은 적을 다시 벰
            if (!o.alive || o.team === e.team || o.isTurret) continue;
            const d = dist(e, o);
            if (d < bd && !segBlocked(e.x, e.y, o.x, o.y)) { bd = d; tg = o; }
          }
          const fx0 = e.x, fy0 = e.y;
          if (tg) {
            hit.add(tg);
            const a = Math.atan2(tg.y - e.y, tg.x - e.x);
            const nx = tg.x + Math.cos(a) * (tg.r + e.r + 6), ny = tg.y + Math.sin(a) * (tg.r + e.r + 6);
            if (isFree(nx, ny, e.r)) { e.x = nx; e.y = ny; }
            else { const bx = tg.x - Math.cos(a) * (tg.r + e.r + 4), by = tg.y - Math.sin(a) * (tg.r + e.r + 4); if (isFree(bx, by, e.r)) { e.x = bx; e.y = by; } }
            e.aim = Math.atan2(tg.y - e.y, tg.x - e.x);
            damage(tg, sup.dmg * e.dmgMul, e, true);
            if (tg.alive) stun(tg, 0.35);
            impactFx(tg.x, tg.y, '베기!', '#fda4af', 1.1);
          } else {
            const r = rayEnd(e.x, e.y, e.aim, 190), nx = r.x - Math.cos(e.aim) * e.r, ny = r.y - Math.sin(e.aim) * e.r;
            if (isFree(nx, ny, e.r)) { e.x = nx; e.y = ny; }
          }
          effects.push({ kind: 'laser', x1: fx0, y1: fy0, x2: e.x, y2: e.y, t: 0, dur: 0.3, color: '#fb7185', w: 9 });
          fx({ kind: 'slash', x: e.x, y: e.y, ang: e.aim, r: 75, spread: 1.2, dur: 0.22, color: '#fecdd3', dir: k % 2 ? 1 : -1 });
          fx({ kind: 'portal', x: fx0, y: fy0, dur: 0.3, color: '#e11d48' });
          if (player && dist(e, player) < 700) cam.shake = Math.min(10, cam.shake + 3);
        } });
        break;
      }
      case 'mirror': {
        e.mirrorT = sup.dur; e.shieldT = Math.max(e.shieldT, sup.dur);
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(o, e) > 200 + o.r) continue;
          damage(o, sup.dmg * e.dmgMul, e, true);
          if (o.alive) knock(o, Math.atan2(o.y - e.y, o.x - e.x), 750);
        }
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 200, dur: 0.5, color: '#e9d5ff', cracks: [] });
        fx({ kind: 'hit', x: e.x, y: e.y, dur: 0.3, color: '#f5f3ff', rot: 0, size: 2 });
        break;
      }
      case 'eruption': {
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(o, e) > 170 + o.r) continue;
          damage(o, sup.dmg * 0.6 * e.dmgMul, e, true);
          if (o.alive) knock(o, Math.atan2(o.y - e.y, o.x - e.x), 800);
        }
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 190, dur: 0.55, color: '#f97316', cracks: Array.from({ length: 8 }, (_, j) => j * 0.8 + rand(-0.2, 0.2)) });
        fx({ kind: 'pillar', x: e.x, y: e.y, dur: 0.7, color: '#f97316' });
        for (let k = 0; k < sup.count; k++) timers.push({ t: 0.08 + k * 0.07, fn: () => {
          if (!e.alive) return;
          const a = k % 2 ? ang + rand(-0.9, 0.9) : rand(0, Math.PI * 2), d = rand(130, 320);
          const tx = clamp(e.x + Math.cos(a) * d, 20, WORLD.w - 20), ty = clamp(e.y + Math.sin(a) * d, 20, WORLD.h - 20);
          spawnLob(e, tx, ty, 88, sup.dmg, { noCharge: true, r: 14, lava: { r: 60, dur: 3, dps: 320 } });
        } });
        if (player && dist(e, player) < 800) cam.shake = Math.min(16, cam.shake + 8);
        break;
      }
      case 'giant': {
        if (!(e.giantT > 0)) { e.r0 = e.r; e.r = Math.round(e.r * 1.35); }
        e.giantT = sup.dur;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.35);
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(o, e) > 170 + o.r) continue;
          damage(o, sup.dmg * e.dmgMul, e, true);
          if (o.alive) knock(o, Math.atan2(o.y - e.y, o.x - e.x), 700);
        }
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 180, dur: 0.55, color: '#5eead4', cracks: Array.from({ length: 8 }, (_, j) => j * 0.8 + rand(-0.2, 0.2)) });
        fx({ kind: 'heal', x: e.x, y: e.y, dur: 1, color: '#5eead4', seed: Math.random() * 9 });
        if (player && dist(e, player) < 800) cam.shake = Math.min(16, cam.shake + 8);
        break;
      }
      case 'anchor': {
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(o, e) > sup.radius + o.r || segBlocked(e.x, e.y, o.x, o.y)) continue;
          fx({ kind: 'chain', x: e.x, y: e.y, x1: e.x, y1: e.y, x2: o.x, y2: o.y, dur: 0.4, color: '#cbd5e1' });
          damage(o, sup.pullDmg * e.dmgMul, e, true);
          reelIn(o, e.x, e.y, e.r + o.r + 14, 0.6);
        }
        e.shieldT = Math.max(e.shieldT, 0.8);
        fx({ kind: 'anchorfall', x: e.x, y: e.y, dur: 0.95, color: '#94a3b8' });
        timers.push({ t: 0.55, fn: () => {
          if (!e.alive) return;
          for (const o of entities) {
            if (!o.alive || o.team === e.team || dist(o, e) > sup.slam + o.r || segBlocked(e.x, e.y, o.x, o.y)) continue;
            damage(o, sup.dmg * e.dmgMul, e, true);
            if (o.alive) stun(o, 0.9);
          }
          fx({ kind: 'shock', x: e.x, y: e.y, maxR: sup.slam, dur: 0.6, color: '#a5b4fc', cracks: Array.from({ length: 9 }, (_, j) => j * 0.7 + rand(-0.2, 0.2)) });
          burst(e.x, e.y, '#cbd5e1', 20);
          if (player && dist(e, player) < 800) { SFX.boom(); cam.shake = Math.min(16, cam.shake + 8); }
        } });
        break;
      }
      case 'tide':
        spawnProjectile(e, ang, { kind: 'wave', dmg: sup.dmg, speed: 720, range: 720, r: 30, pierce: true, grow: 2.6, knock: 650, slow: 1.2 }, 1, { noCharge: true, big: true });
        fx({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 140, dur: 0.4, color: '#7dd3fc' });
        break;
      case 'arrowrain': {
        const t = lobTarget(e, ang, aimDist, 700), R = sup.radius;
        effects.push({ kind: 'ring', x: t.x, y: t.y, r: R, maxR: R * 0.9, t: 0, dur: 1.6, color: '#f0abfc' });
        for (let k = 0; k < sup.count; k++) timers.push({ t: 0.3 + k * 0.09, fn: () => {
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R, x = t.x + Math.cos(a) * rr, y = t.y + Math.sin(a) * rr;
          areaDamage(e, x, y, 48, sup.dmg * e.dmgMul, { noCharge: true });
          fx({ kind: 'arrowfall', x, y, dur: 0.35, color: '#f0abfc' });
          effects.push({ kind: 'ring', x, y, r: 6, maxR: 44, t: 0, dur: 0.3, color: '#fdf4ff' });
        } });
        break;
      }
      case 'roar': {
        e.shieldT = Math.max(e.shieldT, 3);
        for (const o of entities) {
          if (!o.alive || o.team === e.team || dist(o, e) > sup.radius + o.r) continue;
          damage(o, sup.dmg * e.dmgMul, e, true);
          if (!o.isTurret && o.alive) { knock(o, Math.atan2(o.y - e.y, o.x - e.x), 950); stun(o, 1.0); }
        }
        for (let i = 0; i < 3; i++) timers.push({ t: i * 0.12, fn: () => fx({ kind: 'shock', x: e.x, y: e.y, maxR: sup.radius * (0.6 + i * 0.25), dur: 0.5, color: i === 1 ? '#fde68a' : '#b45309', cracks: i === 0 ? Array.from({ length: 8 }, (_, j) => j * 0.8 + rand(-0.2, 0.2)) : [] }) });
        if (player && dist(e, player) < 800) cam.shake = Math.min(16, cam.shake + 9);
        break;
      }
      case 'blackhole': {
        const t = lobTarget(e, ang, aimDist, 600);
        fields.push({ kind: 'blackhole', x: t.x, y: t.y, r: sup.radius, t: 0, dur: sup.dur, team: e.team, owner: e, dps: sup.dmg * e.dmgMul, pull: 300 });
        timers.push({ t: sup.dur, fn: () => {
          areaDamage(e, t.x, t.y, sup.radius, 900 * e.dmgMul, { noCharge: true });
          fx({ kind: 'boom', x: t.x, y: t.y, r: sup.radius, dur: 0.5, color: '#6366f1' });
          if (player && Math.hypot(player.x - t.x, player.y - t.y) < 800) cam.shake = Math.min(14, cam.shake + 6);
        } });
        break;
      }
      case 'mines': {
        const t = lobTarget(e, ang, aimDist, 560);
        for (let k = 0; k < sup.count; k++) {
          const a = (k / sup.count) * Math.PI * 2 + ang, x = t.x + Math.cos(a) * 85, y = t.y + Math.sin(a) * 85;
          if (!isFree(x, y, 10)) continue;
          fields.push({ kind: 'mine', x, y, r: 34, t: 0, dur: 18, team: e.team, owner: e, blast: sup.radius, dmg: sup.dmg * e.dmgMul });
          burst(x, y, '#10b981', 5);
        }
        break;
      }
      case 'tornado':
        fields.push({ kind: 'tornado', x: e.x + Math.cos(ang) * 50, y: e.y + Math.sin(ang) * 50, r: sup.radius, t: 0, dur: sup.dur,
          team: e.team, owner: e, dps: sup.dmg * e.dmgMul, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250, pull: 230 });
        break;
      case 'wall': {
        // 조준 방향과 수직으로 5칸짜리 벽
        const cx = e.x + Math.cos(ang) * 120, cy = e.y + Math.sin(ang) * 120, px = -Math.sin(ang), py = Math.cos(ang), S = 52;
        const blocks = [];
        for (let k = -2; k <= 2; k++) {
          const bx = cx + px * k * S - S / 2, by = cy + py * k * S - S / 2;
          const w = { x: Math.round(bx), y: Math.round(by), w: S, h: S, temp: true };
          if (w.x < 0 || w.y < 0 || w.x + S > WORLD.w || w.y + S > WORLD.h) continue;
          if (walls.some((o) => o.x < w.x + w.w && o.x + o.w > w.x && o.y < w.y + w.h && o.y + o.h > w.y)) continue;
          blocks.push(w);
        }
        walls = walls.concat(blocks);
        areaDamage(e, cx, cy, 130, sup.dmg * e.dmgMul, { noCharge: true, slow: 2 });
        effects.push({ kind: 'ring', x: cx, y: cy, r: 20, maxR: 140, t: 0, dur: 0.4, color: '#fda4af' });
        timers.push({ t: 6, fn: () => { if (blocks.some((w) => walls.includes(w))) { walls = walls.filter((w) => !blocks.includes(w)); for (const w of blocks) burst(w.x + S / 2, w.y + S / 2, '#fecdd3', 5); } } });
        break;
      }
      case 'chainstorm': {
        let first = null, bd = sup.radius;
        for (const o of entities) {
          if (!o.alive || o.team === e.team) continue;
          const d = dist(e, o);
          if (d < bd && !segBlocked(e.x, e.y, o.x, o.y)) { bd = d; first = o; }
        }
        effects.push({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 120, t: 0, dur: 0.35, color: '#fde047' });
        if (first) chainLightning(e, first, sup.hops, sup.dmg * e.dmgMul, 0.6, 320, true);
        break;
      }
      case 'boulder':
        spawnProjectile(e, ang, { kind: 'boulder', dmg: sup.dmg, speed: 600, range: 900, r: 40, pierce: true, knock: 650 }, 1, { noCharge: true, big: true });
        break;
      case 'sweep': {
        const hit = new Set();
        for (let i = 0; i <= 12; i++) {
          timers.push({ t: i * 0.06, fn: () => {
            if (!e.alive) return;
            fireLaser(e, ang - 0.75 + (1.5 * i) / 12, 860, sup.dmg * e.dmgMul, { color: '#a5f3fc', w: 11, hit, dur: 0.14, noCharge: true });
          } });
        }
        break;
      }
      case 'firewall':
        for (let k = 0; k < 8; k++) {
          const x = e.x + Math.cos(ang) * (70 + k * 62), y = e.y + Math.sin(ang) * (70 + k * 62);
          if (!isFree(x, y, 4)) break;
          timers.push({ t: k * 0.05, fn: () => fields.push({ kind: 'fire', x, y, r: 52, t: 0, dur: 4, team: e.team, owner: e, dps: sup.dmg * e.dmgMul }) });
        }
        break;
      case 'freeze':
        for (const o of enemiesNear(e, sup.radius)) {
          damage(o, sup.dmg * e.dmgMul, e, true);
          stun(o, sup.dur);
          if (o.stunT > 0) o.frozenT = sup.dur;
        }
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: sup.radius, dur: 0.6, color: '#bae6fd', cracks: Array.from({ length: 9 }, (_, i) => i * 0.7 + rand(-0.2, 0.2)) });
        burst(e.x, e.y, '#e0f2fe', 22);
        if (player && dist(e, player) < 800) cam.shake = Math.min(12, cam.shake + 4);
        break;
      case 'clone': {
        // 닉스가 부르는 분신은 시간 제한도, 개수 제한도 없음. 분신이 부르면 더 작고 약한 분신이 나오고, 작은 분신은 궁극기를 못 씀
        const mini = !!e.isClone, own = mini ? e.owner : e, k = mini ? 0.6 : 0.28;
        for (const sd of [-1, 1]) {
          let x = e.x - Math.sin(ang) * 60 * sd, y = e.y + Math.cos(ang) * 60 * sd;
          if (!isFree(x, y, e.r)) { x = e.x; y = e.y; }
          const c = makeEntity(e.hero, e.team, x, y, { isBot: true, hpMul: k * (e.maxHp / e.hero.hp), dmgMul: e.dmgMul * k, rate: 0.8, inacc: 0.2 });
          Object.assign(c, { isClone: true, isMini: mini, maker: e, owner: own, life: Infinity, aim: e.aim,
            techCd: rand(2, 6), evoSkill: own.evoSkill, evoCd: rand(1, 5), awakenSkill: own.awakenSkill, awCd: rand(8, 16), skillHaste: own.skillHaste });
          if (mini) { c.chargeNeed = Infinity; c.r = 19; } else c.chargeNeed *= 1.3;
          entities.push(c);
          burst(x, y, '#a855f7', 12);
        }
        break;
      }
      case 'solar': {
        const t = lobTarget(e, ang, aimDist, 650), R = sup.radius;
        effects.push({ kind: 'ring', x: t.x, y: t.y, r: R, maxR: 20, t: 0, dur: 0.9, color: '#fde047' });
        timers.push({ t: 0.9, fn: () => {
          areaDamage(e, t.x, t.y, R, sup.dmg * e.dmgMul, { noCharge: true });
          for (const o of entities) {
            if (o.alive && o.team === e.team && !o.isTurret && Math.hypot(o.x - t.x, o.y - t.y) < R) {
              const h = Math.min(o.maxHp * 0.35, o.maxHp - o.hp);
              if (h > 0) { o.hp += h; floatText(o.x, o.y - 40, '+' + Math.round(h), '#4ade80'); }
            }
          }
          fx({ kind: 'streak', x: t.x, y: t.y, dur: 0.6, color: '#fde68a' });
          fx({ kind: 'shock', x: t.x, y: t.y, maxR: R, dur: 0.55, color: '#fde047', cracks: [] });
          impactFx(t.x, t.y, '쾅!', '#fde047', 1.5);
          if (player && Math.hypot(player.x - t.x, player.y - t.y) < 900) { SFX.boom(); cam.shake = Math.min(14, cam.shake + 6); }
        } });
        break;
      }
      case 'blink': {
        let d = clamp(aimDist || sup.dist, 80, sup.dist), tx = e.x, ty = e.y;
        for (; d > 0; d -= 20) {
          const x = e.x + Math.cos(ang) * d, y = e.y + Math.sin(ang) * d;
          if (isFree(x, y, e.r)) { tx = x; ty = y; break; }
        }
        burst(e.x, e.y, e.hero.color, 16);
        effects.push({ kind: 'ghost', x: e.x, y: e.y, t: 0, dur: 0.4, color: e.hero.color, h: 0 });
        e.x = tx; e.y = ty;
        fx({ kind: 'portal', x: tx, y: ty, dur: 0.5, color: e.hero.color });
        areaDamage(e, e.x, e.y, sup.radius, sup.dmg, { noCharge: true });
        effects.push({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: sup.radius, t: 0, dur: 0.45, color: '#a78bfa' });
        break;
      }
    }
    SFX.super();
    return true;
  }

  // ───── 체술 실행 ─────
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const enemiesNear = (e, range) => entities.filter((o) => o.alive && o.team !== e.team && dist(e, o) < range + o.r);
  function knock(o, ang, power) {
    if (o.isTurret || o.invulnT > 0 || o.giantT > 0) return;
    o.kbx = Math.cos(ang) * power; o.kby = Math.sin(ang) * power;
  }
  function stun(o, t) {
    if (o.isTurret || o.invulnT > 0 || o.giantT > 0) return;
    o.stunT = Math.max(o.stunT || 0, t);
    o.dashT = 0;
  }
  // 체술 연출
  const TECH_POSE_DUR = { kick: 0.32, uppercut: 0.34, grab: 0.4, spin: 0.4, palm: 0.32, slam: 0.42, roll: 0.3, counter: 1.2 };
  function fx(o) { o.t = 0; effects.push(o); return o; }
  function impactFx(x, y, label, color, size = 1) {
    fx({ kind: 'impact', x, y, label, color, size, dur: 0.5, rot: rand(-0.3, 0.3), spin: Math.random() * 6 });
  }
  function techFx(e, tech, ang) {
    e.techPose = tech; e.techT0 = now; e.techDur = TECH_POSE_DUR[tech] || 0.32;
    const T = TECHS[tech];
    switch (tech) {
      case 'kick':
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: T.range * 0.95, spread: 1.0, dur: 0.34, color: '#fde68a', dir: 1 });
        break;
      case 'uppercut':
        fx({ kind: 'slash', x: e.x, y: e.y, ang, r: T.range * 0.85, spread: 0.6, dur: 0.34, color: '#fca5a5', dir: -1, lift: true });
        break;
      case 'grab':
        break;
      case 'spin':
        fx({ kind: 'whirl', x: e.x, y: e.y, src: e, r: T.range, dur: 0.42, color: '#fde68a' });
        break;
      case 'palm':
        impactFx(e.x + Math.cos(ang) * 34, e.y + Math.sin(ang) * 34, '파!', '#7dd3fc', 0.8);
        break;
      case 'slam':
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 50, dur: 0.3, color: '#e2e8f0', cracks: [] });
        break;
      case 'roll':
        break;
      case 'counter':
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: 70, dur: 0.3, color: '#fb923c', cracks: [] });
        break;
    }
  }
  // ───── 진화 스킬 ─────
  function applyEvo(e, lvArg) {
    if (!e.isBot) e.skin = skinOf(e.hero);
    const h = e.hero, lv = clamp(lvArg || evoLevel(h), 1, EVO_MAX), m = 1 + EVO_STAT * (lv - 1) * (e.isBot ? 0.5 : 1);
    e.evo = lv;
    e.maxHp = e.hp = Math.round(e.maxHp * m);
    e.dmgMul *= m;
    e.maxAmmo = MAX_AMMO + (lv >= 4 ? 1 : 0) + (lv >= 8 ? 1 : 0); e.ammo = e.maxAmmo;
    e.reloadMul = lv >= 6 ? 1.2 : 1;
    if (lv >= 7) e.chargeNeed *= 0.8;
    e.skillHaste = lv >= 9 ? 0.75 : 1;
    e.transcend = lv >= 10;
    e.evoSkill = lv >= 2 ? (EVO_OF[h.id] || ['aegis'])[0] : null; e.evoCd = 0;
    e.passive = lv >= 3 ? (EVO_OF[h.id] || ['aegis', 'iron'])[1] : null;
    if (e.passive === 'focus') e.chargeNeed *= 0.77;
    e.awakened = lv >= AWAKEN_LV;
    e.awakenSkill = e.awakened ? (EVO_OF[h.id] || ['aegis'])[0] : null; e.awCd = e.isBot ? rand(4, 9) : 3;
    if (e.awakened) e.charge = 0.5;
  }
  // 봇 진화 단계: 아레나는 라운드가 오를수록, 나머지 모드는 내 캐릭터 수준에 맞춰서
  function botEvoLevel() {
    let base;
    if (mode === 'arena') base = 1 + Math.floor((round - 1) / 2);
    else { const h = player ? player.hero : currentHero(); base = Math.round(evoLevel(h) * 0.6 + heroTrophies(h) / 110 + 1.3); }
    return clamp(base + (Math.random() < 0.3 ? -1 : Math.random() < 0.15 ? 1 : 0), 1, EVO_MAX);
  }
  function evoCdOf(e) { return EVO_SKILLS[e.evoSkill].cd * (e.awakened ? 0.7 : 1) * (e.skillHaste || 1); }
  // ───── 각성 기술 (최종 진화) ─────
  function tryAwaken(e, ang) {
    if (Net.guest) return Net.act('awaken', ang);
    if (!e || !e.alive || !e.awakenSkill || e.awCd > 0 || e.stunT > 0 || e.dashT > 0) return false;
    const A = AWAKEN_SKILLS[e.awakenSkill], base = e.hero.atk.dmg * e.hero.atk.count;
    const foes = entities.filter((o) => o.alive && o.team !== e.team && !o.isTurret && canSee(e, o));
    if (e.awakenSkill === 'cloak' && !foes.some((o) => dist(o, e) < 650)) return false;
    e.awCd = A.cd * (e.skillHaste || 1);
    fx({ kind: 'callout', x: e.x, y: e.y, label: '각성! ' + A.name, color: A.color, dur: 1.2, src: e });
    fx({ kind: 'pillar', x: e.x, y: e.y, dur: 0.7, color: '#facc15', w: 54 });
    fx({ kind: 'shock', x: e.x, y: e.y, maxR: 140, dur: 0.45, color: A.color, cracks: [] });
    const near = (o) => player && dist(o, player) < 800;
    switch (e.awakenSkill) {
      case 'rush': {
        const list = foes.filter((o) => dist(o, e) < 480).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 4);
        const dmg = Math.max(900, base * 1.1) * e.dmgMul;
        e.invulnT = Math.max(e.invulnT, list.length * 0.14 + 0.3);
        if (!list.length) { e.dashT = 0.3; e.dashV = { x: Math.cos(ang) * 1400, y: Math.sin(ang) * 1400 }; e.dashHit = new Set(); e.dashDmg = dmg; break; }
        list.forEach((o, i) => timers.push({ t: i * 0.14, fn: () => {
          if (!e.alive || !o.alive) return;
          const a = Math.atan2(o.y - e.y, o.x - e.x);
          effects.push({ kind: 'ghost', x: e.x, y: e.y, t: 0, dur: 0.35, color: A.color, h: 0 });
          const nx = o.x + Math.cos(a) * (o.r + e.r + 6), ny = o.y + Math.sin(a) * (o.r + e.r + 6);
          if (isFree(nx, ny, e.r)) { e.x = nx; e.y = ny; }
          e.aim = a + Math.PI;
          damage(o, dmg, e, true); stun(o, 0.3);
          fx({ kind: 'slash', x: o.x, y: o.y, ang: a, r: 60, spread: 1.1, dur: 0.28, color: A.color, dir: i % 2 ? -1 : 1 });
          fx({ kind: 'hit', x: o.x, y: o.y, dur: 0.25, color: '#fff', rot: Math.random() * 3, size: 1.4 });
          if (near(o)) cam.shake = Math.min(14, cam.shake + 4);
        } }));
        break;
      }
      case 'mend': {
        const R = 230, cx = e.x, cy = e.y;
        fx({ kind: 'sanctum', x: cx, y: cy, r: R, dur: 5, color: A.color });
        for (let k = 0; k < 10; k++) timers.push({ t: k * 0.5, fn: () => {
          for (const o of entities) {
            if (!o.alive || o.isTurret || Math.hypot(o.x - cx, o.y - cy) > R + o.r) continue;
            if (o.team === e.team) { const amt = Math.round(o.maxHp * 0.08); o.hp = Math.min(o.maxHp, o.hp + amt); if (k % 2 === 0) floatText(o.x, o.y - 50, '+' + amt, '#4ade80'); }
            else o.slowT = Math.max(o.slowT, 0.6);
          }
        } });
        break;
      }
      case 'aegis': {
        e.invulnT = Math.max(e.invulnT, 2.5);
        for (const o of entities) {
          if (!o.alive || o.isTurret) continue;
          const d = dist(o, e);
          if (o.team === e.team && o !== e && d < 300) { o.shieldT = Math.max(o.shieldT, 4); fx({ kind: 'ring', x: o.x, y: o.y, r: 10, maxR: 60, dur: 0.4, color: A.color }); }
          else if (o.team !== e.team && d < 230) { knock(o, Math.atan2(o.y - e.y, o.x - e.x), 1100); damage(o, Math.max(400, base * 0.4) * e.dmgMul, e, true); }
        }
        fx({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 300, dur: 0.6, color: '#e0f2fe' });
        break;
      }
      case 'quake': {
        const dmg = Math.max(550, base * 0.6) * e.dmgMul, cx = e.x, cy = e.y;
        [150, 270, 390].forEach((R, i) => timers.push({ t: i * 0.28, fn: () => {
          for (const o of entities) {
            if (!o.alive || o.team === e.team) continue;
            if (Math.hypot(o.x - cx, o.y - cy) > R + o.r) continue;
            damage(o, dmg, e, true);
            if (!o.isTurret && o.alive) { knock(o, Math.atan2(o.y - cy, o.x - cx), 500); stun(o, 0.45); }
          }
          fx({ kind: 'shock', x: cx, y: cy, maxR: R, dur: 0.5, color: i === 2 ? '#fde047' : '#f59e0b', cracks: Array.from({ length: 10 }, (_, j) => j * 0.63 + rand(-0.2, 0.2)) });
          fx({ kind: 'debris', x: cx, y: cy, dur: 0.9, color: '#92400e', parts: Array.from({ length: 10 }, () => ({ a: rand(0, Math.PI * 2), sp: rand(R * 0.6, R * 1.1), vh: rand(260, 460), s: rand(4, 8), rot: rand(0, 6) })) });
          if (player && Math.hypot(player.x - cx, player.y - cy) < 900) cam.shake = Math.min(16, cam.shake + 7);
        } }));
        break;
      }
      case 'frenzy': {
        const shot = { dmg: Math.max(200, base * 0.22), speed: 1050, range: 560, r: 8 };
        for (let k = 0; k < 8; k++) timers.push({ t: k * 0.2, fn: () => {
          if (!e.alive) return;
          for (let j = 0; j < 10; j++) spawnProjectile(e, (j / 10) * Math.PI * 2 + k * 0.33, shot, 1, { noCharge: true });
          fx({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 70, dur: 0.25, color: A.color });
        } });
        e.frenzyT = Math.max(e.frenzyT || 0, 1.6);
        break;
      }
      case 'cloak': {
        const t = foes.filter((o) => dist(o, e) < 650).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        fx({ kind: 'portal', x: e.x, y: e.y, dur: 0.5, color: A.color });
        const a = Math.atan2(t.y - e.y, t.x - e.x);
        let nx = t.x + Math.cos(a) * (t.r + e.r + 8), ny = t.y + Math.sin(a) * (t.r + e.r + 8);
        if (!isFree(nx, ny, e.r)) { nx = t.x - Math.cos(a) * (t.r + e.r + 8); ny = t.y - Math.sin(a) * (t.r + e.r + 8); }
        if (isFree(nx, ny, e.r)) { e.x = nx; e.y = ny; }
        e.aim = Math.atan2(t.y - e.y, t.x - e.x);
        fx({ kind: 'portal', x: e.x, y: e.y, dur: 0.5, color: A.color });
        timers.push({ t: 0.12, fn: () => {
          if (!e.alive || !t.alive) return;
          damage(t, Math.max(900, base * 1.2) * e.dmgMul + t.maxHp * (e.isMini ? 0.04 : e.isClone ? 0.08 : 0.25), e, true);
          fx({ kind: 'slash', x: t.x, y: t.y, ang: e.aim, r: 75, spread: 1.3, dur: 0.35, color: A.color, dir: 1 });
          fx({ kind: 'boom', x: t.x, y: t.y, r: 70, dur: 0.4, color: '#7c3aed' });
          if (near(t)) cam.shake = Math.min(14, cam.shake + 6);
          e.cloakT = 2;
        } });
        break;
      }
    }
    if (e === player) { SFX.round(); flashT = 0.3; camPunch = 1; cam.shake = Math.min(14, cam.shake + 6); }
    return true;
  }

  function tryEvo(e, ang) {
    if (Net.guest) return Net.act('evo', ang);
    if (!e || !e.alive || !e.evoSkill || e.evoCd > 0 || e.stunT > 0 || e.dashT > 0) return false;
    const S = EVO_SKILLS[e.evoSkill], base = e.hero.atk.dmg * e.hero.atk.count;
    e.evoCd = evoCdOf(e);
    fx({ kind: 'callout', x: e.x, y: e.y, label: S.name, color: S.color, dur: 0.9, src: e });
    fx({ kind: 'shock', x: e.x, y: e.y, maxR: 90, dur: 0.35, color: S.color, cracks: [] });
    switch (e.evoSkill) {
      case 'rush':
        e.aim = ang;
        e.dashT = 0.24; e.dashV = { x: Math.cos(ang) * 1250, y: Math.sin(ang) * 1250 };
        e.dashHit = new Set(); e.dashDmg = Math.max(700, base * 0.9) * e.dmgMul; e.invulnT = 0.3;
        fx({ kind: 'slash', x: e.x + Math.cos(ang) * 40, y: e.y + Math.sin(ang) * 40, ang, dur: 0.3, color: S.color, r: 70, spread: 0.8, dir: 1 });
        break;
      case 'mend':
        for (const o of entities) {
          if (!o.alive || o.isTurret || o.team !== e.team || dist(o, e) > 260) continue;
          const amt = Math.round(o.maxHp * 0.35);
          o.hp = Math.min(o.maxHp, o.hp + amt);
          floatText(o.x, o.y - 50, '+' + amt, '#4ade80');
          fx({ kind: 'heal', x: o.x, y: o.y, dur: 0.9, seed: Math.random() * 6 });
        }
        fx({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 260, dur: 0.5, color: S.color });
        fx({ kind: 'pillar', x: e.x, y: e.y, dur: 0.8, color: '#4ade80', w: 40 });
        break;
      case 'aegis':
        e.shieldT = Math.max(e.shieldT, 3.5);
        fx({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 80, dur: 0.4, color: S.color });
        break;
      case 'quake': {
        const R = 190, dmg = Math.max(600, base * 0.7) * e.dmgMul;
        for (const o of entities) {
          if (!o.alive || o.team === e.team || Math.hypot(o.x - e.x, o.y - e.y) > R + o.r) continue;
          damage(o, dmg, e);
          if (!o.isTurret && o.alive) { knock(o, Math.atan2(o.y - e.y, o.x - e.x), 700); stun(o, 0.5); }
        }
        const cracks = Array.from({ length: 9 }, (_, i) => i * 0.7 + rand(-0.2, 0.2));
        fx({ kind: 'shock', x: e.x, y: e.y, maxR: R, dur: 0.55, color: '#fbbf24', cracks });
        burst(e.x, e.y, '#a16207', 18);
        fx({ kind: 'debris', x: e.x, y: e.y, dur: 0.9, color: '#92400e', parts: Array.from({ length: 16 }, () => ({ a: rand(0, Math.PI * 2), sp: rand(120, 300), vh: rand(260, 480), s: rand(4, 8), rot: rand(0, 6) })) });
        if (player && dist(e, player) < 700) cam.shake = Math.min(14, cam.shake + 8);
        break;
      }
      case 'frenzy':
        e.frenzyT = 4; e.ammo = e.maxAmmo;
        fx({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 110, dur: 0.4, color: S.color });
        break;
      case 'cloak':
        e.cloakT = 3.5;
        fx({ kind: 'portal', x: e.x, y: e.y, dur: 0.5, color: S.color });
        break;
    }
    if (e === player) { SFX.round(); camPunch = Math.max(camPunch, 0.5); }
    return true;
  }

  function tryTech(e, ang) {
    if (Net.guest) return Net.act('tech', ang);
    const T = techOf(e);
    if (!T || !e.alive || e.isTurret || e.techCd > 0 || e.stunT > 0 || e.dashT > 0 || e.jumpT > 0) return false;
    e.techCd = T.cd; e.aim = ang; e.lastAttack = now;
    const dmg = (T.dmg || 0) * e.dmgMul;
    floatText(e.x, e.y - 50, T.name, '#7dd3fc');
    techFx(e, e.hero.tech, ang);
    const near = player && (e === player || dist(e, player) < 700);
    const hitFx = (o, label, color, size) => {
      impactFx(o.x, o.y, label, color, size);
      if (near) cam.shake = Math.min(12, cam.shake + 3);
    };
    switch (e.hero.tech) {
      case 'kick':
        for (const o of enemiesNear(e, T.range)) {
          if (angDiff(Math.atan2(o.y - e.y, o.x - e.x), ang) < 0.9) { damage(o, dmg, e); knock(o, ang, 950); hitFx(o, '퍽!', '#fde047', 1.1); }
        }
        break;
      case 'uppercut':
        for (const o of enemiesNear(e, T.range)) {
          if (angDiff(Math.atan2(o.y - e.y, o.x - e.x), ang) < 0.8) {
            damage(o, dmg, e); stun(o, 1.0); knock(o, ang, 220);
            hitFx(o, '빡!', '#fca5a5', 1.2);
            fx({ kind: 'streak', x: o.x, y: o.y, dur: 0.45, color: '#fecaca' });
          }
        }
        break;
      case 'grab': {
        let best = null, bd = Infinity;
        for (const o of enemiesNear(e, T.range)) {
          const d = dist(e, o);
          if (!o.isTurret && angDiff(Math.atan2(o.y - e.y, o.x - e.x), ang) < 1.2 && d < bd) { bd = d; best = o; }
        }
        if (best) {
          burst(best.x, best.y, '#fff', 12);
          damage(best, dmg, e);
          stun(best, 0.9);
          knock(best, ang, 1100);
          hitFx(best, '휙!', '#e2e8f0', 1.2);
        } else {
          fx({ kind: 'slash', x: e.x, y: e.y, ang, r: T.range * 0.8, spread: 0.7, dur: 0.25, color: '#cbd5e1' });
          e.techCd = 2;
        }
        break;
      }
      case 'spin':
        for (const o of enemiesNear(e, T.range)) {
          damage(o, dmg, e); knock(o, Math.atan2(o.y - e.y, o.x - e.x), 700);
          hitFx(o, '', '#fde68a', 0.8);
        }
        break;
      case 'palm': {
        spawnProjectile(e, ang, { dmg: T.dmg, speed: 950, range: T.range, r: 20, pierce: true }, 1);
        const p = projectiles[projectiles.length - 1];
        p.knock = 650; p.color = '#e0f2fe'; p.palm = true;
        break;
      }
      case 'slam':
        e.jumpT = 0.42;
        e.kbx = Math.cos(ang) * 520; e.kby = Math.sin(ang) * 520;
        timers.push({ t: 0.42, fn: () => {
          if (!e.alive) return;
          fx({ kind: 'shock', x: e.x, y: e.y, maxR: T.range, dur: 0.55, color: '#fcd34d', cracks: Array.from({ length: 7 }, (_, i) => i * 0.9 + rand(-0.3, 0.3)) });
          impactFx(e.x, e.y, '쿵!', '#fcd34d', 1.4);
          burst(e.x, e.y, '#d6b98c', 14);
          for (const o of enemiesNear(e, T.range)) {
            damage(o, dmg, e);
            o.slowT = Math.max(o.slowT || 0, 1.5);
            knock(o, Math.atan2(o.y - e.y, o.x - e.x), 420);
          }
          if (player && dist(e, player) < 800) { SFX.boom(); cam.shake = Math.min(14, cam.shake + 5); }
        } });
        break;
      case 'roll': {
        const dir = Math.hypot(e.vx, e.vy) > 10 ? Math.atan2(e.vy, e.vx) : ang;
        e.dashT = 0.24; e.dashDmg = 0; e.dashHit = new Set();
        e.dashV = { x: Math.cos(dir) * 1050, y: Math.sin(dir) * 1050 };
        e.invulnT = 0.4;
        break;
      }
      case 'counter':
        e.counterT = 1.2;
        break;
    }
    if (e === player || (player && dist(e, player) < 700)) SFX.tech();
    return true;
  }
  function wantTech(e, target, d) {
    const T = techOf(e);
    switch (e.hero.tech) {
      case 'kick': case 'uppercut': case 'grab': return d < T.range + target.r + 5;
      case 'spin': return d < T.range + target.r - 5;
      case 'slam': return d < T.range + 60;
      case 'palm': return d < T.range * 0.8;
      case 'counter': return d < 220 && now - e.lastHurt < 0.4;
      case 'roll': return now - e.lastHurt < 0.3 && e.hp < e.maxHp * 0.7;
      default: return false;
    }
  }

  function areaDamage(src, x, y, radius, dmg, opts = {}) {
    for (const o of entities) {
      if (!o.alive || o.team === src.team) continue;
      if (Math.hypot(o.x - x, o.y - y) < radius + o.r) {
        damage(o, dmg, src, opts.noCharge);
        if (opts.slow) o.slowT = Math.max(o.slowT, opts.slow);
      }
    }
  }

  function damage(target, amount, src, noCharge) {
    if (!target.alive) return;
    if (target.invulnT > 0) {
      if (Math.random() < 0.3) floatText(target.x, target.y - 50, '회피', '#e2e8f0');
      return;
    }
    if (target.transcend) amount *= 0.88;
    if (target.counterT > 0) {
      amount *= 0.2;
      if (src && src.alive && !src.isTurret && src.team !== target.team && dist(src, target) < 220) {
        target.counterT = 0;
        const a = Math.atan2(src.y - target.y, src.x - target.x);
        impactFx(src.x, src.y, '반격!', '#fb923c', 1.3);
        fx({ kind: 'shock', x: target.x, y: target.y, maxR: 110, dur: 0.4, color: '#fb923c', cracks: [] });
        if (player && dist(target, player) < 700) cam.shake = Math.min(12, cam.shake + 4);
        damage(src, TECHS.counter.dmg * target.dmgMul, target);
        knock(src, a, 800);
        stun(src, 0.5);
      }
    }
    if (target.shieldT > 0) amount *= 0.4;
    if (target.passive === 'iron') amount *= 0.88;
    amount = Math.round(amount);
    const vampSrc = src && src.isClone ? src.owner : src;
    if (vampSrc && vampSrc.passive === 'vamp' && vampSrc.alive && vampSrc !== target) vampSrc.hp = Math.min(vampSrc.maxHp, vampSrc.hp + amount * 0.1);
    target.hp -= amount;
    target.lastHurt = now;
    target.flash = 0.12;
    const label = floatText(target.x + rand(-10, 10), target.y - target.r - 10, String(amount), target === player ? '#fca5a5' : '#fff');
    label.who = target; label.by = src;
    Net.credit(src, amount / 10);
    if (src && src.alive && !noCharge && !src.isTurret) src.charge = Math.min(1, src.charge + amount / src.chargeNeed);
    if (src === player || (src && src.owner === player)) score += amount / 10;
    if (target === player) cam.shake = Math.min(12, cam.shake + 5);
    if (target === player) SFX.hit();
    else if (src === player) hitFeel(target, amount, label, target.hp <= 0);
    if (target.hp <= 0) kill(target, src);
  }

  function kill(e, src) {
    e.alive = false;
    e.hp = 0;
    if (e.giantT > 0) { e.giantT = 0; if (e.r0) e.r = e.r0; }
    e.mirrorT = 0;
    if (e.isClone) { burst(e.x, e.y, '#a855f7', 16); return; }
    // 주인이 쓰러지면 분신도 함께 사라짐
    for (const o of entities) if (o.isClone && o.alive && o.owner === e) kill(o, null);
    burst(e.x, e.y, e.hero.color, 26);
    effects.push({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 70, t: 0, dur: 0.4, color: '#fff' });
    if (!e.isTurret) fx({ kind: 'ko', x: e.x, y: e.y, dur: 0.8, color: e.hero.color, seed: Math.random() * 6 });
    if (mode !== 'arena') { teamKill(e, src); return; }
    if (e.isBot && e.team === 1) {
      kills++;
      score += 300 + round * 20;
      orbs.push({ x: e.x, y: e.y, t: 0 });
      SFX.kill();
    }
    if (e === player) endGame(false);
  }

  function explode(p) {
    effects.push({ kind: 'ring', x: p.tx, y: p.ty, r: 10, maxR: p.radius, t: 0, dur: 0.35, color: p.slow ? '#7dd3fc' : '#fb923c' });
    fx({ kind: 'boom', x: p.tx, y: p.ty, r: p.radius, dur: 0.5, color: p.slow ? '#7dd3fc' : p.puddle ? '#f9a8d4' : '#fb923c', cold: !!p.slow });
    if (p.radius > 150) fx({ kind: 'shock', x: p.tx, y: p.ty, maxR: p.radius * 1.1, dur: 0.5, color: p.slow ? '#bae6fd' : '#fde68a', cracks: Array.from({ length: 7 }, (_, i) => i * 0.9 + rand(-0.3, 0.3)) });
    burst(p.tx, p.ty, p.slow ? '#bae6fd' : '#fdba74', 14);
    areaDamage(p.owner, p.tx, p.ty, p.radius, p.dmg, { noCharge: p.noCharge, slow: p.slow });
    if (p.lava) fields.push({ kind: 'fire', x: p.tx, y: p.ty, r: p.lava.r, t: 0, dur: p.lava.dur, team: p.team, owner: p.owner, dps: p.lava.dps * (p.owner.dmgMul || 1) });
    if (p.puddle) fields.push({ kind: 'puddle', x: p.tx, y: p.ty, r: p.puddle.r, t: 0, dur: p.puddle.dur, team: p.team, owner: p.owner, dps: p.puddle.dps * (p.owner.dmgMul || 1), slow: 0.4, color: p.color });
    if (dist({ x: p.tx, y: p.ty }, player || p) < 800) SFX.boom();
    if (p.radius > 150) cam.shake = Math.min(14, cam.shake + 6);
  }

  // ───────────────────────── 이펙트 ─────────────────────────
  function burst(x, y, color, n) {
    if (Net.host && state === 'playing') Net.outBurst.push([Math.round(x), Math.round(y), color, n]);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(60, 260);
      effects.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, dur: rand(0.3, 0.6), color, size: rand(2, 5) });
    }
  }
  function floatText(x, y, text, color) {
    const t = { x, y, text, color, t: 0, dur: 0.8 };
    texts.push(t);
    return t;
  }

  // ───────────────────────── 업데이트 ─────────────────────────
  function updateEntity(e, dt) {
    e.flash = Math.max(0, e.flash - dt);
    e.slowT = Math.max(0, e.slowT - dt);
    e.shieldT = Math.max(0, e.shieldT - dt);
    e.inBush = bushes.some((b) => pointInRect(e.x, e.y, b));
    if (e.frozenT > 0) e.frozenT -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.burnAcc = (e.burnAcc || 0) + e.burnDps * dt;
      if (Math.random() < 0.35) effects.push({ kind: 'spark', x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), vx: rand(-20, 20), vy: rand(-90, -40), t: 0, dur: 0.4, color: Math.random() < 0.5 ? '#fb923c' : '#fde047', size: 4 });
      if (e.burnAcc >= 70 || e.burnT <= 0) {
        const a = e.burnAcc; e.burnAcc = 0;
        if (e.burnT <= 0) e.burnDps = 0;
        damage(e, a, e.burnSrc, true);
        if (!e.alive) return;
      }
    }
    if (e.isClone) {
      e.life -= dt;
      if (e.life <= 0) { kill(e, null); return; }
    }

    if (e.isTurret) {
      e.life -= dt;
      if (e.life <= 0) { e.alive = false; burst(e.x, e.y, '#ccc', 10); return; }
      e.fireT -= dt;
      const t = nearestEnemy(e, e.hero.atk.range);
      if (t) {
        e.aim = Math.atan2(t.y - e.y, t.x - e.x);
        if (e.fireT <= 0) { spawnProjectile(e, e.aim, e.hero.atk, 1, { noCharge: true }); e.fireT = 0.55; }
      }
      return;
    }

    e.techCd = Math.max(0, e.techCd - dt);
    e.evoCd = Math.max(0, (e.evoCd || 0) - dt);
    e.awCd = Math.max(0, (e.awCd || 0) - dt);
    if (e.frenzyT > 0) e.frenzyT -= dt;
    if (e.cloakT > 0) e.cloakT -= dt;
    e.invulnT = Math.max(0, e.invulnT - dt);
    if (e.mirrorT > 0) e.mirrorT = Math.max(0, e.mirrorT - dt);
    if (e.giantT > 0) { e.giantT -= dt; if (e.giantT <= 0) { e.giantT = 0; if (e.r0) e.r = e.r0; } }
    e.counterT = Math.max(0, e.counterT - dt);
    e.jumpT = Math.max(0, e.jumpT - dt);
    e.ghostT = (e.ghostT || 0) - dt;
    if (e.ghostT <= 0 && (e.dashT > 0 || Math.hypot(e.kbx, e.kby) > 420)) {
      e.ghostT = 0.035;
      effects.push({ kind: 'ghost', x: e.x, y: e.y, t: 0, dur: 0.28, color: e.hero.color, h: e.jumpT > 0 ? Math.sin((1 - e.jumpT / 0.42) * Math.PI) * 70 : 0 });
    }
    if (e.kbx || e.kby) {
      e.x += e.kbx * dt; e.y += e.kby * dt;
      const f = Math.pow(0.003, dt);
      e.kbx *= f; e.kby *= f;
      if (Math.hypot(e.kbx, e.kby) < 25) e.kbx = e.kby = 0;
      resolveWalls(e);
    }
    if (e.stunT > 0) { e.stunT -= dt; e.vx = e.vy = 0; return; }

    e.cd -= dt;
    if (e.ammo < e.maxAmmo) {
      e.reloadT += dt * (e.frenzyT > 0 ? 2 : 1) * (e.passive === 'rapid' ? 1.33 : 1) * (e.reloadMul || 1);
      if (e.reloadT >= e.hero.atk.reload) { e.ammo += 1; e.reloadT = 0; }
    } else e.reloadT = 0;

    if (now - e.lastHurt > 3 && now - e.lastAttack > 3 && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.13 * dt * (e.passive === 'regen' ? 2 : 1));
    }

    if (e.dashT > 0) {
      e.dashT -= dt;
      e.x += e.dashV.x * dt; e.y += e.dashV.y * dt;
      resolveWalls(e);
      for (const o of entities) {
        if (o.alive && o.team !== e.team && !e.dashHit.has(o) && dist(e, o) < e.r + o.r + 10) {
          e.dashHit.add(o);
          if (e.dashDmg) damage(o, e.dashDmg, e, true);
        }
      }
      if (Math.random() < 0.6) effects.push({ kind: 'spark', x: e.x, y: e.y, vx: 0, vy: 0, t: 0, dur: 0.3, color: e.hero.color, size: 8 });
      return;
    }

    let mx = 0, my = 0;
    if (e === player) [mx, my] = playerInput();
    else if (e.remote) [mx, my] = Net.remoteInput(e, dt);
    else if (e.isBot) [mx, my] = unstick(e, ...botThink(e, dt), dt);
    moveEntity(e, mx, my, dt);
  }

  // ───── 봇 두뇌 ─────
  // 실력(0.3~1): 명중률이 좋은 봇일수록 회피·예측·판단도 좋아짐
  const botSkill = (e) => clamp(1.3 - e.ai.inacc * 2, 0.3, 1);
  // 목표 고르기: 가깝고, 체력이 적고, 아군이 이미 때리고 있는 적을 우선. 한 번 정한 목표는 쉽게 안 바꿈
  function pickTarget(e) {
    const ai = e.ai, atk = e.hero.atk;
    let best = null, bs = Infinity;
    for (const o of entities) {
      if (!o.alive || o.team === e.team || !canSee(e, o)) continue;
      const d = dist(e, o);
      let sc = d * (0.5 + 0.5 * o.hp / o.maxHp);
      if (o === ai.target) sc *= 0.72;
      if (now - o.lastHurt < 1.2) sc *= 0.85;
      if (o.isTurret) sc *= 1.35;
      if (o.isClone) sc *= 1.2;
      if (o.stunT > 0 || o.frozenT > 0) sc *= 0.8;
      if (!atk.lob && d < atk.range * 1.2 && segBlocked(e.x, e.y, o.x, o.y)) sc *= 1.3;
      if (sc < bs) { bs = sc; best = o; }
    }
    ai.target = best;
    return best;
  }
  // 날아오는 탄환과 떨어질 투척물 피하기
  function dodgeVec(e) {
    let dx = 0, dy = 0;
    for (const p of projectiles) {
      if (p.team === e.team) continue;
      if (p.lob) {
        const lx = e.x - p.tx, ly = e.y - p.ty, ld = Math.hypot(lx, ly) || 1;
        if (ld < (p.radius || 80) + e.r + 15) { dx += (lx / ld) * 1.4; dy += (ly / ld) * 1.4; }
        continue;
      }
      const sp = Math.hypot(p.vx, p.vy);
      if (!sp) continue;
      const ux = p.vx / sp, uy = p.vy / sp, rx = e.x - p.x, ry = e.y - p.y;
      const along = rx * ux + ry * uy, tti = along / sp;
      if (along < 0 || tti > 0.55) continue;
      const perp = rx * uy - ry * ux;
      if (Math.abs(perp) > e.r + p.r + 34) continue;
      const side = Math.abs(perp) < 4 ? (e.ai && e.ai.strafe) || 1 : perp >= 0 ? 1 : -1, w = 1.6 - tti * 2;
      dx += uy * side * w; dy += -ux * side * w;
    }
    for (const f of fields) {
      if (f.team === undefined || f.team === e.team || !f.dps) continue;
      const fx2 = e.x - f.x, fy2 = e.y - f.y, fd = Math.hypot(fx2, fy2) || 1;
      if (fd < f.r + e.r + 10) { dx += (fx2 / fd) * 1.2; dy += (fy2 / fd) * 1.2; }
    }
    return [dx, dy];
  }
  function botThink(e, dt) {
    const ai = e.ai, atk = e.hero.atk, skill = botSkill(e);
    ai.think -= dt; ai.strafeT -= dt; ai.shootT -= dt;
    if (ai.strafeT <= 0) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = rand(0.5, 1.6); }
    // 체력이 낮으면 후퇴해서 회복 (70% 넘으면 다시 공격)
    if (e.hp < e.maxHp * (0.22 + skill * 0.1)) ai.retreat = true;
    else if (e.hp > e.maxHp * 0.7) ai.retreat = false;
    const target = pickTarget(e);
    // 회복 구슬 줍기 (아레나 제외)
    let orbPull = null;
    if (mode !== 'arena' && e.hp < e.maxHp * 0.75) {
      let od = 420;
      for (const o of orbs) { const d2 = dist(e, o); if (d2 < od) { od = d2; orbPull = o; } }
    }
    if (target) {
      const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      // 무기에 맞는 거리 유지: 저격수는 멀리, 근접형은 붙어서
      const reach = reachOf(e);
      const pref = reach < 260 ? reach * 0.55 : clamp(atk.range * (atk.range > 650 ? 0.78 : 0.68), 140, 620);
      const blocked = !atk.lob && segBlocked(e.x, e.y, target.x, target.y);
      let f = d > pref ? 1 : d < pref * 0.6 ? -0.85 : 0;
      if (blocked) f = 0.9; // 벽에 막히면 돌아서 접근
      const sneak = e.isClone && e.cloakT > 0.4; // 은신한 분신은 들키지 않게 다가간 뒤에 공격
      if (sneak) f = d > 90 ? 1 : 0;
      if (ai.retreat && !(e.hero.sup.type === 'heal' && e.charge >= 1)) f = -1.1;
      const strafeW = blocked ? 1.0 : 0.55 + skill * 0.3;
      let mx = ux * f - uy * ai.strafe * strafeW, my = uy * f + ux * ai.strafe * strafeW;
      const [ddx, ddy] = dodgeVec(e);
      mx += ddx * (0.6 + skill * 1.4); my += ddy * (0.6 + skill * 1.4);
      if (orbPull) { const ox = orbPull.x - e.x, oy = orbPull.y - e.y, ol = Math.hypot(ox, oy) || 1; mx += (ox / ol) * 1.3; my += (oy / ol) * 1.3; }
      if (mode === 'zone') {
        // 점령전: 구역 밖이면 싸우면서도 구역 쪽으로 이동
        const zx = ZONE.x - e.x, zy = ZONE.y - e.y, zd = Math.hypot(zx, zy) || 1;
        if (zd > ZONE.r * 0.6) { mx += (zx / zd) * 1.1; my += (zy / zd) * 1.1; }
      }
      let ax = target.x, ay = target.y;
      const lead = Math.max(ai.lead, 0.55 + skill * 0.45);
      if (atk.speed) { const tt = (d / atk.speed) * lead; ax += (target.vx || 0) * tt; ay += (target.vy || 0) * tt; }
      else if (atk.lob) { const tt = (0.45 + d / 1300) * lead * 0.8; ax += (target.vx || 0) * tt; ay += (target.vy || 0) * tt; }
      const ang = Math.atan2(ay - e.y, ax - e.x) + rand(-0.5, 0.5) * ai.inacc;
      e.aim = ang;
      const aimDist = Math.hypot(ax - e.x, ay - e.y);
      // 벽에 막히면 쏘지 않음 · 후퇴 중엔 가까이 붙은 적에게만 반격 · 탄약 1발은 아껴 두기(실력 좋은 봇)
      const holdFire = blocked || (sneak && d > 130) || (ai.retreat && d > 260) || (skill > 0.6 && e.ammo < 1.5 && d > atk.range * 0.8);
      if (!holdFire && d < reach * 0.95 && ai.shootT <= 0 && e.ammo >= 1) {
        if (tryAttack(e, ang, aimDist)) ai.shootT = ai.rate * rand(0.6, 1.4);
      }
      const st = e.hero.sup.type;
      const wantSuper = st === 'heal' ? e.hp < e.maxHp * 0.5 || d < 200 || entities.some((o) => o.alive && o.team === e.team && o !== e && !o.isTurret && o.hp < o.maxHp * 0.4 && dist(o, e) < 300)
        : st === 'freeze' ? d < e.hero.sup.radius * 0.8
        : st === 'wall' ? d < 420
        : st === 'solar' ? d < 650
        : st === 'roar' ? d < 260
        : st === 'arrowrain' || st === 'blackhole' || st === 'mines' ? d < 600
        : st === 'multislash' ? d < 420
        : st === 'mirror' ? d < 560
        : st === 'eruption' ? d < 280
        : st === 'giant' ? d < 380
        : st === 'anchor' ? d < e.hero.sup.radius * 0.85 && !blocked
        : d < Math.max(atk.range, 320);
      if (e.charge >= 1 && wantSuper) trySuper(e, ang, aimDist);
      if (e.awakenSkill && e.awCd <= 0) {
        ai.awT = (ai.awT === undefined ? rand(1, 3) : ai.awT) - dt;
        if (ai.awT <= 0) {
          ai.awT = rand(0.5, 1.2);
          const hurt = e.hp < e.maxHp * 0.5;
          const allyHurt = entities.some((o) => o.alive && !o.isTurret && o !== e && o.team === e.team && o.hp < o.maxHp * 0.5 && dist(o, e) < 220);
          const want = { rush: d < 420, mend: hurt || allyHurt, aegis: hurt && now - e.lastHurt < 1, quake: d < 300,
            frenzy: d < 420, cloak: d < 650 && target.hp < target.maxHp * 0.6 }[e.awakenSkill];
          if (want) tryAwaken(e, Math.atan2(dy, dx));
        }
      }
      if (e.evoSkill && e.evoCd <= 0) {
        ai.evoT = (ai.evoT === undefined ? rand(1, 3) : ai.evoT) - dt;
        if (ai.evoT <= 0) {
          ai.evoT = rand(0.4, 1.0);
          const hurt = e.hp < e.maxHp * 0.55;
          const allyHurt = entities.some((o) => o.alive && !o.isTurret && o !== e && o.team === e.team && o.hp < o.maxHp * 0.5 && dist(o, e) < 240);
          const want = { rush: d < 420 && d > 90, mend: hurt || allyHurt, aegis: hurt && now - e.lastHurt < 1, quake: d < 220,
            frenzy: d < atk.range * 0.9, cloak: hurt || (d < 420 && d > 250) }[e.evoSkill];
          if (want) tryEvo(e, Math.atan2(dy, dx));
        }
      }
      ai.techT = (ai.techT === undefined ? rand(0.5, 1.5) : ai.techT) - dt;
      if (e.techCd <= 0 && ai.techT <= 0) {
        ai.techT = rand(0.35, 0.9);
        if (wantTech(e, target, d) && Math.random() < 0.65) tryTech(e, Math.atan2(dy, dx));
      }
      return [mx, my];
    }
    if (!ai.wp || dist(e, ai.wp) < 60 || ai.think <= 0) {
      // 플레이어 쪽으로 대략 접근하며 수색
      if (mode === 'zone') {
        const a = Math.random() * Math.PI * 2, r = Math.random() * ZONE.r * 0.7;
        ai.wp = { x: ZONE.x + Math.cos(a) * r, y: ZONE.y + Math.sin(a) * r };
      } else {
        const base = nearestEnemy(e) || { x: rand(200, WORLD.w - 200), y: rand(200, WORLD.h - 200) };
        ai.wp = { x: clamp(base.x + rand(-350, 350), 40, WORLD.w - 40), y: clamp(base.y + rand(-300, 300), 40, WORLD.h - 40) };
      }
      ai.think = rand(2, 4);
    }
    e.aim = Math.atan2(ai.wp.y - e.y, ai.wp.x - e.x);
    let wx = ai.wp.x - e.x, wy = ai.wp.y - e.y; const wl = Math.hypot(wx, wy) || 1; wx /= wl; wy /= wl;
    if (orbPull) { const ox = orbPull.x - e.x, oy = orbPull.y - e.y, ol = Math.hypot(ox, oy) || 1; wx = ox / ol; wy = oy / ol; }
    const [ddx, ddy] = dodgeVec(e);
    return [wx + ddx * (0.6 + skill * 1.4), wy + ddy * (0.6 + skill * 1.4)];
  }

  // 봇이 벽에 막혀 제자리걸음이면 잠깐 옆으로 돌아감
  function unstick(e, mx, my, dt) {
    const ai = e.ai;
    if (ai.detourT > 0) { ai.detourT -= dt; ai.px = e.x; ai.py = e.y; return [ai.dx, ai.dy]; }
    const len = Math.hypot(mx, my);
    if (len > 0.4 && ai.px !== undefined && e.slowT <= 0) {
      const moved = Math.hypot(e.x - ai.px, e.y - ai.py);
      ai.stuck = moved < e.hero.speed * SPEED_SCALE * dt * 0.3 ? (ai.stuck || 0) + dt : 0;
      if (ai.stuck > 0.3) {
        const side = Math.random() < 0.5 ? -1 : 1;
        ai.dx = (-my / len) * side + (mx / len) * 0.15; ai.dy = (mx / len) * side + (my / len) * 0.15;
        ai.detourT = rand(0.45, 0.9); ai.stuck = 0; ai.wp = null;
      }
    }
    ai.px = e.x; ai.py = e.y;
    return [mx, my];
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      let dead = false;
      if (p.palm && !paused) effects.push({ kind: 'puff', x: p.x, y: p.y, t: 0, dur: 0.3, color: '#bae6fd', size: 16 });
      if (p.lob) {
        p.t += dt;
        const k = Math.min(1, p.t / p.dur);
        p.x = p.x0 + (p.tx - p.x0) * k; p.y = p.y0 + (p.ty - p.y0) * k; p.h = Math.sin(Math.PI * k) * (60 + p.dur * 60);
        if (!paused) { (p.trail || (p.trail = [])).push(p.x, p.y, p.h); if (p.trail.length > 30) p.trail.splice(0, 3); }
        if (k >= 1) { explode(p); dead = true; }
      } else {
        const ox = p.x, oy = p.y;
        if (p.kind === 'gravity') {
          // 중력구: 지나가는 길의 적을 끌어당김
          for (const o of entities) {
            if (!o.alive || o.team === p.team || o.isTurret) continue;
            const gx = p.x - o.x, gy = p.y - o.y, gd = Math.hypot(gx, gy);
            if (gd < 140 && gd > 10) { o.x += (gx / gd) * 230 * dt; o.y += (gy / gd) * 230 * dt; resolveWalls(o); }
          }
        }
        if (p.kind === 'homing') {
          // 추적 단검: 가까운 적 쪽으로 서서히 휘어짐
          let tg = null, bd = 320;
          for (const o of entities) {
            if (!o.alive || o.team === p.team || o.isTurret || p.hit.has(o)) continue;
            if ((o.inBush || o.cloakT > 0) && !canSee(p, o)) continue;
            const d = Math.hypot(o.x - p.x, o.y - p.y);
            if (d < bd) { bd = d; tg = o; }
          }
          if (tg) {
            const cur = Math.atan2(p.vy, p.vx), want = Math.atan2(tg.y - p.y, tg.x - p.x);
            const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
            const na = cur + clamp(diff, -6 * dt, 6 * dt);
            p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
          }
        }
        if (p.kind === 'boomerang') {
          if (!p.back && p.traveled >= p.range0) { p.back = true; p.hit.clear(); }
          if (p.back) {
            const o = p.owner;
            if (!o || !o.alive) dead = true;
            else {
              const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1;
              p.vx = (dx / d) * p.speed * 1.1; p.vy = (dy / d) * p.speed * 1.1;
              if (d < o.r + 10) dead = true;
            }
          }
        }
        if (p.grow) p.r = p.r0 * (1 + (p.grow - 1) * Math.min(1, p.traveled / p.max));
        if (!paused) { (p.trail || (p.trail = [])).push(p.x, p.y); if (p.trail.length > 18) p.trail.splice(0, 2); }
        p.x += p.vx * dt; p.y += p.vy * dt; p.traveled += p.speed * dt;
        if (p.traveled > p.max) dead = true;
        // 벽/경계
        const outX = p.x < 0 || p.x > WORLD.w, outY = p.y < 0 || p.y > WORLD.h;
        let wallHit = null;
        if (!dead) wallHit = walls.find((w) => pointInRect(p.x, p.y, w, p.r * 0.4));
        if (!dead && (wallHit || outX || outY) && p.kind === 'boomerang') {
          // 부메랑: 벽에 닿으면 되돌아오고, 돌아올 때는 벽을 통과
          if (!p.back) { p.back = true; p.hit.clear(); p.x = ox; p.y = oy; }
        } else if (!dead && (wallHit || outX || outY)) {
          if (p.bounce > 0) {
            if (wallHit) {
              const wasOutX = ox < wallHit.x || ox > wallHit.x + wallHit.w;
              if (wasOutX) p.vx = -p.vx; else p.vy = -p.vy;
            } else {
              if (outX) p.vx = -p.vx;
              if (outY) p.vy = -p.vy;
            }
            p.x = ox; p.y = oy; p.bounce -= 1; p.hit.clear();
          } else {
            burst(p.x, p.y, p.color, 4);
            dead = true;
          }
        }
        if (!dead) {
          for (const e of entities) {
            if (!e.alive || e.team === p.team || p.hit.has(e)) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r) {
              if (e.mirrorT > 0 && p.kind !== 'boomerang' && p.kind !== 'boulder' && p.kind !== 'wave') {
                // 루미의 반사 거울: 탄을 되돌려 보냄
                p.team = e.team; p.owner = e; p.vx = -p.vx; p.vy = -p.vy; p.traveled = 0; p.hit.clear(); p.hit.add(e);
                p.dmg *= 1.2; p.color = '#f5f3ff'; p.noCharge = true;
                fx({ kind: 'hit', x: p.x, y: p.y, dur: 0.22, color: '#e9d5ff', rot: Math.random() * 3, size: 1.4 });
                if (Math.random() < 0.4) floatText(e.x, e.y - 56, '반사!', '#e9d5ff');
                break;
              }
              if (p.blast) { dead = true; break; }
              p.hit.add(e);
              damage(e, p.dmg, p.owner, p.noCharge);
              if (p.slow) e.slowT = Math.max(e.slowT, p.slow);
              if (p.knock) knock(e, Math.atan2(p.vy, p.vx), p.knock);
              if (p.kind === 'hook' && p.owner) {
                p.owner.hookAt = now;
                if (p.owner.alive) reelIn(e, p.owner.x, p.owner.y, p.owner.r + e.r + 14, 0.4);
                fx({ kind: 'chain', x: p.owner.x, y: p.owner.y, x1: p.owner.x, y1: p.owner.y, x2: e.x, y2: e.y, dur: 0.3, color: '#cbd5e1' });
              }
              if (p.palm) impactFx(e.x, e.y, '팡!', '#7dd3fc', 1.1);
              burst(p.x, p.y, p.color, 3);
              fx({ kind: 'hit', x: p.x, y: p.y, dur: 0.2, color: p.color, rot: Math.random() * 3, size: p.big ? 1.6 : 1 });
              if (!p.pierce) { dead = true; break; }
            }
          }
        }
      }
      if (dead) { if (!p.lob) projEnd(p); projectiles.splice(i, 1); }
    }
  }

  function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i];
      f.t += dt;
      if (f.kind === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; }
      if (f.t >= f.dur) effects.splice(i, 1);
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.t += dt; t.y -= 40 * dt;
      if (t.t >= t.dur) texts.splice(i, 1);
    }
    for (let i = timers.length - 1; i >= 0; i--) {
      const tm = timers[i];
      tm.t -= dt;
      if (tm.t <= 0) { timers.splice(i, 1); tm.fn(); }
    }
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.t += dt;
      if (player && player.alive && dist(o, player) < 42) {
        const heal = Math.round(player.maxHp * 0.22);
        player.hp = Math.min(player.maxHp, player.hp + heal);
        player.charge = Math.min(1, player.charge + 0.15);
        floatText(player.x, player.y - 40, '+' + heal, '#4ade80');
        score += 50;
        SFX.heal();
        orbs.splice(i, 1);
      } else if (mode !== 'arena' && entities.some((b) => (b.isBot || b.remote) && b.alive && !b.isClone && dist(o, b) < 42)) {
        const b = entities.find((x) => (x.isBot || x.remote) && x.alive && !x.isClone && dist(o, x) < 42);
        const heal = Math.round(b.maxHp * 0.22);
        b.hp = Math.min(b.maxHp, b.hp + heal); b.charge = Math.min(1, b.charge + 0.15);
        floatText(b.x, b.y - 40, '+' + heal, '#4ade80');
        orbs.splice(i, 1);
      } else if (o.t > 20) orbs.splice(i, 1);
    }
  }

  function separate() {
    for (let i = 0; i < entities.length; i++) {
      const a = entities[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < entities.length; j++) {
        const b = entities[j];
        if (!b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
        if (d > 0 && d < min) {
          const push = (min - d) / 2, ux = dx / d, uy = dy / d;
          if (!a.isTurret) { a.x -= ux * push; a.y -= uy * push; }
          if (!b.isTurret) { b.x += ux * push; b.y += uy * push; }
        }
      }
    }
  }

  const botsAlive = () => entities.filter((e) => e.alive && e.isBot && e.team === 1 && !e.isClone).length;

  function update(dt) {
    now += dt;
    banner.t = Math.max(0, banner.t - dt);
    cam.shake = Math.max(0, cam.shake - dt * 30);
    flashT = Math.max(0, flashT - dt); camPunch = Math.max(0, camPunch - dt * 2.2);
    if (state !== 'playing') {
      if (showcase) {
        const sc = showcase;
        sc.aim += dt * 0.9;
        if (buddy) buddy.aim -= dt * 0.9;
        sc.jumpT = Math.max(0, sc.jumpT - dt);
        sc.counterT = Math.max(0, sc.counterT - dt);
        sc.invulnT = Math.max(0, sc.invulnT - dt);
        if (state === 'menu' && now - (sc.techT0 ?? -2) > 4.2) {
          const tech = sc.hero.tech;
          techFx(sc, tech, sc.aim);
          if (tech === 'slam') {
            sc.jumpT = 0.42;
            setTimeout(() => {
              if (showcase !== sc) return;
              fx({ kind: 'shock', x: sc.x, y: sc.y, maxR: TECHS.slam.range, dur: 0.55, color: '#fcd34d', cracks: Array.from({ length: 7 }, (_, i) => i * 0.9 + rand(-0.3, 0.3)) });
              impactFx(sc.x, sc.y, '쿵!', '#fcd34d', 1.4);
            }, 420);
          } else if (tech === 'counter') sc.counterT = 1.2;
          else if (tech !== 'roll') {
            const label = { kick: '퍽!', uppercut: '빡!', grab: '휙!', spin: '휘릭!', palm: '' }[tech];
            const d = tech === 'palm' ? 140 : 75;
            if (label) setTimeout(() => { if (showcase === sc) impactFx(sc.x + Math.cos(sc.aim) * d, sc.y + Math.sin(sc.aim) * d, label, '#fde047', 1); }, 120);
            if (tech === 'uppercut') setTimeout(() => { if (showcase === sc) fx({ kind: 'streak', x: sc.x + Math.cos(sc.aim) * 70, y: sc.y + Math.sin(sc.aim) * 70, dur: 0.45, color: '#fecaca' }); }, 120);
          }
        }
      }
      updateEffects(dt);
      return;
    }

    for (const e of entities) if (e.alive) updateEntity(e, dt);
    separate();
    updateProjectiles(dt);
    updateFields(dt);
    updateEffects(dt);
    entities = entities.filter((e) => e.alive);
    if (state !== 'playing') return;

    if (mode !== 'arena') {
      teamTime -= dt;
      if (player && !player.alive) {
        banner = { text: '쓰러졌습니다', sub: `부활까지 ${Math.max(1, Math.ceil(player.respawnAt - now))}초`, t: 0.4 };
      }
      if (mode === 'zone') updateZone(dt);
      const over = teamTime <= 0
        || (mode === 'team' && (teamKills[0] >= teamTarget || teamKills[1] >= teamTarget))
        || (mode === 'zone' && (zonePts[0] >= ZONE_TARGET || zonePts[1] >= ZONE_TARGET))
        || (mode === 'ffa' && fighters.some((f) => f.frags >= FFA_TARGET));
      if (over) endTeamGame();
      return;
    }

    if (roundClearT > 0) {
      roundClearT -= dt;
      if (roundClearT <= 0) {
        round += 1;
        if (round > MAX_ROUND) { round = MAX_ROUND; endGame(true); } else startRound();
      }
    } else if (botsAlive() === 0) {
      roundClearT = 2.2;
      score += round * 250;
      banner = { text: '라운드 클리어!', sub: `보너스 +${round * 250} · 트로피 +${roundTrophy(round)} (누적 +${arenaTrophies(round)})`, t: 2 };
      projectiles = projectiles.filter((p) => p.team === 0);
      SFX.round();
    }
  }

  // ───────────────────────── 게임 흐름 ─────────────────────────
  // ───── 3대3 팀전 ─────
  function spawnPoint(team, slot) {
    const x = WORLD.w / 2 + [0, -170, 170][slot % 3];
    return { x, y: team === 0 ? bounds.y1 - (bounds === FULL_BOUNDS ? 140 : 90) : bounds.y0 + (bounds === FULL_BOUNDS ? 140 : 90) };
  }
  // 개인전: 살아 있는 적에게서 가장 먼 출발 지점
  function ffaSpawn(e) {
    let best = FFA_SPAWNS[0], bd = -1;
    for (const p of FFA_SPAWNS) {
      let d = Infinity;
      for (const o of entities) if (o.alive && o !== e && !o.isTurret) d = Math.min(d, Math.hypot(o.x - p.x, o.y - p.y));
      d += Math.random() * 80;
      if (d > bd) { bd = d; best = p; }
    }
    return best;
  }
  function updateZone(dt) {
    const inZ = [0, 0];
    for (const e of entities) {
      if (e.alive && !e.isTurret && Math.hypot(e.x - ZONE.x, e.y - ZONE.y) < ZONE.r) inZ[e.team] += 1;
    }
    const prev = zoneOwner;
    if (inZ[0] && inZ[1]) zoneOwner = 2;
    else if (inZ[0] || inZ[1]) {
      const t = inZ[0] ? 0 : 1;
      zonePts[t] = Math.min(ZONE_TARGET, zonePts[t] + (3 + inZ[t]) * dt);
      zoneOwner = t;
    } else zoneOwner = -1;
    if (zoneOwner !== prev && (zoneOwner === 0 || zoneOwner === 1)) {
      floatText(ZONE.x, ZONE.y - 40, zoneOwner === 0 ? '아군 점령 중' : '적 점령 중', zoneOwner === 0 ? '#93c5fd' : '#fca5a5');
    }
  }

  function resetBattle() {
    round = 1; score = 0; kills = 0; now = 0;
    teamKills = [0, 0]; zonePts = [0, 0]; zoneOwner = -1; roundClearT = 0;
    const duel = Net.ready && Net.kind === 'duel';
    teamTarget = duel ? DUEL_TARGET : TEAM_TARGET;
    teamTime = mode === 'ffa' ? FFA_TIME : mode === 'zone' ? ZONE_TIME : duel ? DUEL_TIME : TEAM_TIME;
    entities = []; projectiles = []; fields = []; effects = []; texts = []; orbs = []; timers = [];
  }
  function startTeamGame(hero) {
    resetBattle();
    const seed = (Math.random() * 1e9) | 0;
    if (Net.host) Net.seed = seed;
    generateMap(seed);
    const pool = HEROES.filter((h) => h !== hero).sort(() => Math.random() - 0.5);
    const botOpts = { isBot: true, hpMul: 1, dmgMul: 0.75, rate: 0.95, inacc: 0.28 };
    if (mode === 'ffa') {
      const sp = FFA_SPAWNS[4];
      player = makeEntity(hero, 0, sp.x, sp.y);
      applyEvo(player);
      entities.push(player);
      for (let i = 1; i <= 5; i++) {
        const p = FFA_SPAWNS[(4 + i) % 6];
        const b = makeEntity(pool.pop(), i, p.x, p.y, botOpts);
        applyEvo(b, botEvoLevel());
        entities.push(b);
      }
    } else {
      const sp = spawnPoint(0, 0);
      player = makeEntity(hero, 0, sp.x, sp.y);
      applyEvo(player);
      player.slot = 0;
      entities.push(player);
      for (let team = 0; team < 2; team++) {
        for (let slot = team === 0 ? 1 : 0; slot < 3; slot++) {
          const p = spawnPoint(team, slot);
          const friend = Net.host && team === NET_KINDS[Net.kind].friendTeam && slot === (team === 0 ? 1 : 0);
          if (Net.host && Net.kind === 'duel' && !friend) continue;
          const e = friend ? Net.addFriend(team, slot, p) : makeEntity(pool.pop(), team, p.x, p.y, botOpts);
          if (!friend) applyEvo(e, botEvoLevel());
          e.slot = slot;
          entities.push(e);
        }
      }
    }
    fighters = entities.slice();
    for (const f of fighters) { f.frags = 0; f.deaths = 0; f.fragAt = 0; }
    if (Net.host) player.nick = Online.acc.name;
    enterBattle(hero);
  }
  function enterBattle(hero) {
    ui.pause.textContent = Net.ready ? '✕' : 'II';
    ui.pause.setAttribute('aria-label', Net.ready ? '대전에서 나가기' : '일시정지');
    ui.hero.textContent = hero.name;
    if (document.activeElement) document.activeElement.blur(); // 키보드 입력이 게임으로 오게
    ui.menu.hidden = true;
    ui.result.hidden = true;
    ui.lobby.hidden = true;
    ui.panel.hidden = true;
    document.body.classList.remove('in-lobby');
    showcase = buddy = null;
    paused = false;
    state = 'playing';
    Music.duck(false);
    Music.play('battle');
    banner = Net.ready ? { text: NET_KINDS[Net.kind].name, sub: NET_KINDS[Net.kind].sub, t: 2.5 }
      : mode === 'zone' ? { text: '점령전', sub: `가운데 구역을 지켜 ${ZONE_TARGET}점을 먼저 모으세요`, t: 2.5 }
      : mode === 'ffa' ? { text: '개인전 난투', sub: `모두가 적! ${FFA_TARGET}킬을 먼저 달성하세요`, t: 2.5 }
      : { text: '3대3 팀전', sub: `먼저 ${TEAM_TARGET}킬을 달성하는 팀이 승리`, t: 2.5 };
    SFX.round();
  }

  function teamKill(e, src) {
    if (e.isTurret) return;
    const killer = src && (src.isTurret || src.isClone) ? src.owner : src;
    if (mode === 'ffa') {
      if (killer && killer !== e && killer.frags !== undefined) { killer.frags += 1; killer.fragAt = now; }
      e.deaths = (e.deaths || 0) + 1;
    }
    else teamKills[e.team === 0 ? 1 : 0] += 1;
    if (killer === player) { kills++; score += 300; SFX.kill(); }
    Net.credit(killer, 300, true);
    if (e.team !== 0 || Net.host) orbs.push({ x: e.x, y: e.y, t: 0 });
    if (e === player) { SFX.lose(); cam.shake = 10; }
    if (mode === 'ffa') { if (e === player || killer === player) floatText(e.x, e.y - 60, e === player ? '쓰러짐' : '처치!', e === player ? '#fca5a5' : '#fde047'); }
    else floatText(e.x, e.y - 60, e.team === 0 ? '아군 쓰러짐' : '처치!', e.team === 0 ? '#fca5a5' : '#fde047').ko = e.team;
    const wait = mode === 'ffa' ? FFA_RESPAWN : RESPAWN;
    e.respawnAt = now + wait;
    timers.push({ t: wait, fn: () => respawn(e) });
  }

  function respawn(e) {
    if (state !== 'playing' || mode === 'arena' || e.alive) return;
    const sp = mode === 'ffa' ? ffaSpawn(e) : spawnPoint(e.team, e.slot || 0);
    Object.assign(e, {
      alive: true, hp: e.maxHp, ammo: e.maxAmmo || MAX_AMMO, reloadT: 0, frenzyT: 0, cloakT: 0, cd: 0, dashT: 0, slowT: 0, shieldT: 1.5,
      flash: 0, lastHurt: -99, lastAttack: -99, x: sp.x, y: sp.y, vx: 0, vy: 0,
      stunT: 0, kbx: 0, kby: 0, counterT: 0, jumpT: 0, invulnT: 0,
    });
    entities.push(e);
    effects.push({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 60, t: 0, dur: 0.4, color: TEAM_COLOR[e.team], team: e.team });
    if (e.awakened) { e.charge = Math.max(e.charge, 0.5); fx({ kind: 'pillar', x: e.x, y: e.y, dur: 0.9, color: '#facc15', w: 46 }); }
    if (e === player) banner = { text: '부활!', sub: '', t: 0.8 };
  }

  // 개인전 순위: 킬 많은 순 → 덜 죽은 순 → 먼저 달성한 순 (완전 동점이면 같은 순위)
  function ffaCmp(x, y) {
    return (y.frags - x.frags) || ((x.deaths || 0) - (y.deaths || 0)) || ((x.fragAt || 0) - (y.fragAt || 0));
  }
  function ffaStandings() {
    const list = fighters.slice().sort((x, y) => ffaCmp(x, y) || (x === player ? -1 : y === player ? 1 : 0));
    let r = 0;
    return list.map((f, i) => { if (i === 0 || ffaCmp(list[i - 1], f) !== 0) r = i + 1; return { f, rank: r }; });
  }
  function ffaRankOf(e) { const s = ffaStandings().find((o) => o.f === e); return s ? s.rank : fighters.length; }

  function endTeamGame() {
    if (state !== 'playing') return;
    if (Net.ready) { Net.finish(); return; }
    if (mode === 'ffa') {
      const standings = ffaStandings();
      const rank = ffaRankOf(player);
      score = Math.round(score + [1500, 900, 500, 200, 0, 0][rank - 1]);
      state = 'result';
      const tied = standings.filter((o) => o.rank === rank).length > 1;
      ui.resultTitle.textContent = `${tied ? '공동 ' : ''}${rank}위${rank === 1 ? '!' : ''}`;
      ui.resultBody.textContent = '';
      const tbl = document.createElement('div'); tbl.className = 'ffa-table';
      for (const { f, rank: r } of standings) {
        const row = document.createElement('div');
        row.className = 'ffa-row' + (f === player ? ' me' : '') + (r <= 3 ? ` r${r}` : '');
        const cells = [`${r}위`, f === player ? `${Online.acc.name || f.hero.name} (나)` : f.hero.name, `${f.frags}킬`, `${f.deaths || 0}데스`];
        cells.forEach((t, j) => { const c = document.createElement('span'); c.textContent = t; if (j === 1) c.style.color = f.hero.color; row.appendChild(c); });
        tbl.appendChild(row);
      }
      ui.resultBody.appendChild(tbl);
      const sc = document.createElement('div'); sc.className = 'ffa-score'; sc.textContent = `점수 ${score.toLocaleString()}`;
      ui.resultBody.appendChild(sc);
      finishTrophies('ffa', rank);
      if (rank <= 2) SFX.round(); else SFX.lose();
      Music.play('menu');
      setTimeout(() => { if (state === 'result') ui.result.hidden = false; }, 900);
      return;
    }
    const [a, b] = mode === 'zone' ? zonePts.map(Math.floor) : teamKills;
    const res = a > b ? 'win' : a < b ? 'lose' : 'draw';
    score = Math.round(score + (res === 'win' ? 1500 : res === 'draw' ? 500 : 0));
    state = 'result';
    ui.resultTitle.textContent = res === 'win' ? '승리!' : res === 'lose' ? '패배' : '무승부';
    ui.resultBody.textContent = (mode === 'zone' ? `점령 점수 아군 ${a} : ${b} 적` : `아군 ${a} : ${b} 적`)
      + `\n점수 ${score.toLocaleString()} · 내 처치 ${kills}`;
    finishTrophies('team', res);
    if (res === 'win') SFX.round(); else SFX.lose();
    Music.play('menu');
    setTimeout(() => { if (state === 'result') ui.result.hidden = false; }, 900);
  }

  function startGame(hero) {
    if (mode !== 'arena') { startTeamGame(hero); return; }
    round = 1; score = 0; kills = 0; now = 0;
    entities = []; projectiles = []; fields = []; effects = []; texts = []; orbs = []; timers = [];
    player = makeEntity(hero, 0, WORLD.w / 2, WORLD.h - 140);
    applyEvo(player);
    entities.push(player);
    ui.hero.textContent = hero.name;
    if (document.activeElement) document.activeElement.blur(); // 키보드 입력이 게임으로 오게
    ui.menu.hidden = true;
    ui.result.hidden = true;
    ui.lobby.hidden = true;
    ui.panel.hidden = true;
    document.body.classList.remove('in-lobby');
    showcase = buddy = null;
    paused = false;
    state = 'playing';
    Music.duck(false);
    Music.play('battle');
    startRound();
  }

  function startRound() {
    generateMap(round * 7919 + 1337);
    entities = entities.filter((e) => e === player);
    projectiles = []; fields = []; orbs = []; timers = [];
    roundClearT = 0;
    player.x = WORLD.w / 2; player.y = WORLD.h - 140;
    player.hp = player.maxHp; player.ammo = player.maxAmmo; player.dashT = 0; player.slowT = 0;
    const n = Math.min(8, 1 + Math.ceil(round * 0.8));
    const hpMul = 0.7 + round * 0.06, dmgMul = 0.5 + round * 0.055;
    const rate = clamp(1.25 - round * 0.06, 0.6, 1.25), inacc = clamp(0.5 - round * 0.035, 0.12, 0.5);
    for (let i = 0; i < n; i++) {
      const p = randomFreePoint(90, WORLD.h * 0.42);
      const b = makeEntity(pick(HEROES), 1, p.x, p.y, { isBot: true, hpMul, dmgMul, rate, inacc });
      applyEvo(b, botEvoLevel());
      entities.push(b);
    }
    const topEvo = Math.max(...entities.filter((x) => x.team === 1).map((x) => x.evo || 1));
    banner = { text: `라운드 ${round}`, sub: `적 ${n}명${topEvo > 1 ? ` · 최대 진화 ${topEvo}단계` : ''} · 모두 쓰러뜨리세요`, t: 2 };
    SFX.round();
  }

  function endGame(victory) {
    if (state !== 'playing') return;
    state = 'result';
    score = Math.round(score);
    ui.resultTitle.textContent = victory ? '아레나 클리어!' : '패배';
    ui.resultBody.textContent = `점수 ${score.toLocaleString()}\n도달 라운드 ${round}/${MAX_ROUND} · 처치 ${kills}`;
    finishTrophies('arena', victory ? 'win' : 'lose');
    if (!victory) SFX.lose(); else SFX.round();
    Music.play('menu');
    setTimeout(() => { if (state === 'result') ui.result.hidden = false; }, victory ? 400 : 1100);
  }

  // 아레나: 라운드를 깰수록 그 라운드의 트로피가 커짐 (1라운드 +2, 2라운드 +3 … 10라운드 +11)
  const ARENA_CLEAR_BONUS = 15;
  function roundTrophy(r) { return r + 1; }
  function arenaTrophies(cleared) { let t = 0; for (let r = 1; r <= cleared; r++) t += roundTrophy(r); return t; }
  // 팀전 연승 보너스: 2연승 +2, 3연승 +4 … 최대 +10
  const STREAK_MAX = 10;
  function streakBonus(n) { return n >= 2 ? Math.min((n - 1) * 2, STREAK_MAX) : 0; }
  // 트로피 보상: 최고 트로피가 25마다 코인 + SP, 100마다 큰 보상
  const TROPHY_STEP = 25;
  function trophyReward(m) {
    const big = m % 100 === 0, lv = Math.floor(m / 100);
    const coin = Math.min(80, 20 + lv * 5), sp = Math.min(60, 15 + lv * 5);
    return big ? { coin: coin * 3, sp: sp * 3, big } : { coin, sp, big };
  }
  function claimTrophyRewards() {
    let coin = 0, sp = 0, n = 0;
    save.best = Math.max(save.best, totalTrophies());
    save.trophyRewardAt = Math.floor(save.trophyRewardAt / TROPHY_STEP) * TROPHY_STEP;
    while (save.trophyRewardAt + TROPHY_STEP <= save.best) {
      save.trophyRewardAt += TROPHY_STEP;
      const r = trophyReward(save.trophyRewardAt);
      coin += r.coin; sp += r.sp; n++;
    }
    save.coins += coin; save.sp += sp;
    return { coin, sp, n };
  }
  // 승리 보상: 코인 + SP (진화 재료)
  function battleReward(kind, res) {
    if (kind === 'team') {
      if (res === 'draw') return { coin: 0, sp: 10, note: '무승부' };
      if (res !== 'win') return { coin: 0, sp: 8 + Math.min(12, kills * 2), note: '패배 위로 SP' };
      const sb = Math.min(25, Math.max(0, save.streak - 1) * 5), ssp = Math.min(30, Math.max(0, save.streak - 1) * 5);
      return { coin: 40 + sb + Math.min(20, kills * 2), sp: 40 + Math.min(24, kills * 3) + ssp, note: sb ? `${save.streak}연승 보너스` : '' };
    }
    if (kind === 'ffa') {
      const coin = [50, 30, 20, 0, 0, 0][res - 1] || 0, sp = [50, 35, 25, 15, 10, 8][res - 1] || 8;
      return { coin, sp, note: `${res}위` };
    }
    const cleared = res === 'win' ? MAX_ROUND : Math.max(0, round - 1 + (roundClearT > 0 ? 1 : 0));
    if (!cleared) return { coin: 0, sp: 3, note: '도전 SP' };
    return { coin: cleared * 6 + (res === 'win' ? 40 : 0), sp: cleared * 6 + (res === 'win' ? 50 : 0), note: `${cleared}라운드 승리${res === 'win' ? ' · 완전 클리어' : ''}` };
  }
  function finishTrophies(kind, res) {
    if (!player) return;
    const h = player.hero, before = heroTrophies(h), bestBefore = save.best, titleBefore = titleLevel(h);
    let d, breakdown = '';
    if (kind === 'team') {
      if (res === 'win') {
        save.streak += 1;
        save.bestStreak = Math.max(save.bestStreak, save.streak);
        const base = Math.max(6, 14 - Math.floor(before / 100)), mvp = kills >= 4 ? 2 : 0, sb = streakBonus(save.streak);
        d = base + mvp + sb;
        breakdown = `승리 +${base}` + (mvp ? ` · 4킬 이상 +${mvp}` : '')
          + (sb ? ` · ${save.streak}연승 보너스 +${sb}` : ` · ${save.streak}연승`)
          + (streakBonus(save.streak + 1) > sb ? `\n다음 승리 시 연승 보너스 +${streakBonus(save.streak + 1)}` : '');
      } else if (res === 'draw') {
        d = 0;
        breakdown = save.streak >= 2 ? `무승부 · ${save.streak}연승 유지` : '';
      } else {
        d = -Math.min(before, 3 + Math.floor(before / 100));
        breakdown = save.streak >= 2 ? `${save.streak}연승이 끊겼어요` : '';
        save.streak = 0;
      }
    } else if (kind === 'ffa') {
      const v = [12, 8, 5, 2, -2, -4][res - 1], lvl = Math.floor(before / 200);
      d = v > 0 ? Math.max(1, v - lvl) : -Math.min(before, -v + lvl);
      breakdown = `개인전 ${res}위 (1위 +12 · 2위 +8 · 3위 +5 · 4위 +2)`;
    } else {
      const cleared = res === 'win' ? MAX_ROUND : Math.max(0, round - 1 + (roundClearT > 0 ? 1 : 0));
      d = arenaTrophies(cleared) + (res === 'win' ? ARENA_CLEAR_BONUS : 0);
      if (cleared === 0) d = -Math.min(before, 4);
      breakdown = cleared === 0 ? '라운드를 하나도 못 깼어요'
        : `${cleared}라운드 클리어 +${arenaTrophies(cleared)}` + (res === 'win' ? ` · 완전 클리어 보너스 +${ARENA_CLEAR_BONUS}` : '');
    }
    save.trophies[h.id] = before + d;
    const title = titleLevel(h);
    if (title) save.titles[h.id] = title;
    save.games += 1;
    save.kills += kills;
    save.bestScore = Math.max(save.bestScore, Math.round(score));
    if (kind === 'team') {
      if (res === 'win') save.wins += 1; else if (res === 'lose') save.losses += 1; else save.draws += 1;
    } else if (kind === 'ffa') {
      save.ffaGames += 1;
      if (res === 1) save.ffaWins += 1;
    } else {
      save.arenaBest = Math.max(save.arenaBest, res === 'win' ? MAX_ROUND : round);
      if (res === 'win') save.arenaClears += 1;
    }
    const rw = battleReward(kind, res);
    save.coins += rw.coin; save.sp += rw.sp; save.coinsEarned += rw.coin;
    const tr = claimTrophyRewards();
    Store.commit();
    const newly = HEROES.filter((x) => unlockAt(x.id) > bestBefore && unlockAt(x.id) <= save.best && x.id !== save.freePick);
    ui.resultTrophy.textContent = (title > titleBefore ? `칭호 획득! ${h.name} — ${TITLES[title].name}\n` : '')
      + `트로피 ${d >= 0 ? '+' : ''}${d}   ${h.name} ${before + d} · 총 ${totalTrophies()}`
      + (breakdown ? `\n${breakdown}` : '')
      + (newly.length ? `\n새 캐릭터 해금: ${newly.map((x) => x.name).join(', ')}!` : '')
      + (rw.coin || rw.sp ? `\n보상: 코인 +${rw.coin} · SP +${rw.sp}${rw.note ? ` (${rw.note})` : ''}` : '\n이기면 코인과 SP를 받아요')
      + (tr.n ? `\n트로피 보상 ${tr.n}개 획득! 코인 +${tr.coin} · SP +${tr.sp} (최고 ${save.trophyRewardAt} 트로피 달성)` : '');
    const nextLv = evoLevel(h) + 1;
    if (nextLv <= EVO_MAX && save.coins >= EVO_COST[nextLv].coin && save.sp >= EVO_COST[nextLv].sp) ui.resultTrophy.textContent += `\n${h.name} 진화 가능! 로비의 진화 버튼을 눌러보세요`;
    ui.resultTrophy.className = 'result-trophy' + (d > 0 ? ' up' : d < 0 ? ' down' : '');
  }


  // ───────────────────────── 친구 대전 (WebRTC) ─────────────────────────
  // 초대한 쪽(host)이 경기를 계산하고, 초대받은 쪽(guest)은 조작을 보내고 받은 상태를 그림.
  // 초대를 수락하면 '파티'가 되어 서로의 로비에 나란히 서고, 초대한 쪽이 시작하면 같이 경기에 들어감.
  // 서버는 초대와 연결 정보 교환을 맡고, 경기 데이터는 두 기기 사이를 바로 오감.
  // 와이파이가 달라 바로 이을 수 없으면 중계 서버(/ws)를 거쳐 오감 (Relay).
  const NET_VERSION = 8;
  const DUEL_TARGET = 5, DUEL_TIME = 120;
  const NET_KINDS = {
    duel: { name: '1대1 결투', sub: `결투장에서 둘이서만! 먼저 ${DUEL_TARGET}킬`, friendTeam: 1, map: 'duel' },
    coop: { name: '3대3 같은 편', sub: `친구와 한 팀으로 먼저 ${TEAM_TARGET}킬`, friendTeam: 0 },
    versus: { name: '3대3 상대 편', sub: `친구와 다른 팀으로 먼저 ${TEAM_TARGET}킬`, friendTeam: 1 },
  };
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  // 매 프레임 줄어드는 값: 받는 쪽도 스스로 줄이므로 예상과 달라질 때만 보냄
  const NET_TIMERS = new Set(['cd', 'techCd', 'evoCd', 'awCd', 'flash', 'shieldT', 'slowT', 'stunT', 'invulnT', 'counterT', 'jumpT', 'cloakT', 'frenzyT', 'burnT', 'frozenT', 'mirrorT', 'giantT', 'dashT']);
  const ENT_ONCE = ['team', 'isTurret', 'isClone', 'isMini', 'isBot', 'skin', 'evo', 'evoSkill', 'awakenSkill', 'awakened', 'passive', 'maxAmmo', 'nick'];
  const ENT_LIVE = ['x', 'y', 'vx', 'vy', 'aim', 'hp', 'maxHp', 'r', 'alive', 'charge', 'ammo', 'reloadT', 'inBush', 'lastAttack', 'lastShot', 'techPose', 'techT0', 'techDur', 'respawnAt', 'kbx', 'kby', 'netKills', 'netScore', ...NET_TIMERS];
  const SHOT_ONCE = ['kind', 'color', 'team', 'lob', 'x0', 'y0', 'tx', 'ty', 't', 'dur', 'radius', 'palm', 'x', 'y', 'vx', 'vy', 'r'];
  const INTERP = 0.075;
  const netRound = (key, v) => {
    if (typeof v !== 'number') return v === undefined ? null : v;
    if (key === 'vx' || key === 'vy' || key === 'kbx' || key === 'kby') return Math.round(v / 10) * 10;
    if (key === 'x' || key === 'y' || key === 'hp') return Math.round(v * 10) / 10;
    return Math.round((NET_TIMERS.has(key) ? Math.max(0, v) : v) * 100) / 100;
  };

  // 중계 서버를 거치는 연결. RTCDataChannel처럼 쓰지만, 끊겨도 스스로 다시 잇고 못 받은 메시지를 다시 보냄
  const RELAY_AFTER = 4000; // 바로 잇기를 이만큼 기다려 보고 중계도 시작
  // 서버는 여러 대라서 둘이 동시에 붙으면 서로 다른 서버로 갈리기 쉬움.
  // 그래서 초대한 쪽(anchor)은 먼저 붙어 자리를 지키고, 상대는 조금 늦게 붙어 만날 때까지 다시 찾아감
  class Relay {
    constructor(join, anchor) {
      this.anchor = anchor;
      this.join = JSON.stringify(join);
      this.readyState = 'connecting'; this.synced = false; this.tries = 0; this.heard = this.born = 0;
      this.n = this.got = 0; this.out = []; // 보낸 번호, 받은 번호, 상대가 받았다고 확인하지 않은 메시지
      if (anchor) this.connect(); else this.retry(1200);
    }
    get bufferedAmount() { return this.synced ? this.ws.bufferedAmount : Infinity; }
    connect() {
      clearTimeout(this.timer);
      if (this.readyState === 'closed') return;
      const old = this.ws, ws = this.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws');
      this.synced = false; this.born = Date.now();
      if (old) old.close();
      this.retry(9000);
      ws.onopen = () => { if (this.ws === ws) ws.send(this.join); };
      ws.onmessage = (ev) => { if (this.ws === ws) this.frame(String(ev.data)); };
      ws.onclose = (ev) => {
        if (this.ws !== ws) return;
        this.synced = false;
        if (ev.code === 4000) this.end(); else this.retry(this.anchor ? 200 : 1200);
      };
    }
    retry(ms) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.connect(), Math.max(ms, Math.min(4000, ms * 1.4 ** this.tries)));
    }
    frame(f) {
      this.heard = Date.now();
      if (f[0] === '{') {
        const { t } = JSON.parse(f);
        if (t === 'pair') { this.synced = false; this.retry(4000); this.ws.send('h' + this.got); }
        else { // 짝이 아직 없거나(wait) 나갔음(gone)
          this.synced = false;
          if (this.anchor) this.retry(20000); else { this.tries++; this.retry(t === 'gone' ? 1200 : 600); }
        }
      } else if (f[0] === 'h') {
        clearTimeout(this.timer);
        this.acked(Number(f.slice(1)));
        this.synced = true; this.tries = 0;
        for (const [n, text] of this.out) this.post(n, text);
        if (this.readyState === 'connecting') { this.readyState = 'open'; if (this.onopen) this.onopen(); }
      } else if (f[0] === 'd') {
        const i = f.indexOf('|'), [n, ack] = f.slice(1, i).split(',').map(Number);
        this.acked(ack);
        if (n !== this.got + 1) return; // 다시 보내면서 겹친 것
        this.got = n;
        if (this.onmessage) this.onmessage({ data: f.slice(i + 1) });
      } else if (f[0] === 'x') this.end();
    }
    acked(n) { while (this.out.length && this.out[0][0] <= n) this.out.shift(); }
    post(n, text) { this.ws.send(`d${n},${this.got}|${text}`); }
    send(text) {
      this.out.push([++this.n, text]);
      if (this.out.length > 5000) { this.end(); return; }
      if (this.synced && this.ws.readyState === 1) this.post(this.n, text);
    }
    // 매 프레임: 조용히 죽은 연결을 찾고, 서버 제한 시간(5분)이 경기 중에 오지 않게 로비에서 미리 새로 연결
    watch(calm) {
      if (!this.synced) return;
      const t = Date.now();
      if (t - this.heard > 5000) { this.tries++; this.connect(); } else if (calm && t - this.born > (this.anchor ? 90000 : 120000)) this.connect();
    }
    end() {
      if (this.readyState === 'closed') return;
      this.readyState = 'closed'; this.synced = false;
      clearTimeout(this.timer); if (this.ws) this.ws.close();
      if (this.onclose) this.onclose();
    }
    close() { if (this.synced && this.ws.readyState === 1) this.ws.send('x'); this.onclose = null; this.end(); }
  }

  const Net = {
    relay: null, relayTimer: null,
    role: null, kind: 'duel', peer: null, pc: null, dc: null, ready: false, silence: 0, again: [false, false],
    invite: null, handled: new Set(), pollTimer: null, waitTimer: null, polling: false, fast: false, seenAt: 0, activeAt: Date.now(), errors: 0,
    get guest() { return this.role === 'guest' && this.ready; },
    get host() { return this.role === 'host' && this.ready; },

    // ───── 안내 창 ─────
    dialog(title, text, buttons) {
      $('netTitle').textContent = title; $('netText').textContent = text;
      const box = $('netButtons'); box.textContent = '';
      for (const [label, fn, quiet] of buttons) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; if (quiet) b.className = 'quiet';
        b.addEventListener('click', fn); box.appendChild(b);
      }
      $('netOverlay').hidden = false;
    },
    closeDialog() { $('netOverlay').hidden = true; },
    fail(text) { this.reset(); this.dialog('친구 대전', text, [['확인', () => this.closeDialog()]]); },

    // ───── 초대 ─────
    async sendInvite(peer) {
      if (this.ready) { this.dialog('친구와 같이 하기', '이미 친구와 함께 있어요. 다른 친구를 부르려면 먼저 헤어져 주세요.', [['확인', () => this.closeDialog()]]); return; }
      if (this.role) return;
      this.role = 'host'; this.peer = peer; this.invite = null;
      this.dialog('친구와 같이 하기', `${peer.name}님에게 초대를 보내는 중…`, [['취소', () => this.cancel(), true]]);
      try {
        const { id } = await Online.api('invite', { code: peer.code, kind: 'party' });
        if (this.role !== 'host' || this.peer !== peer) return;
        this.invite = id;
      } catch (e) { this.fail(Online.errorText(e)); return; }
      $('netText').textContent = `${peer.name}님의 대답을 기다리는 중…\n친구가 게임 로비에 있어야 초대가 보여요.`;
      this.expire(60000, `${peer.name}님이 대답하지 않았어요.`);
      this.setFast(true);
    },
    signal(type, sdp) { return Online.api('signal', { code: this.peer.code, id: this.invite, type, sdp }); },
    cancel() {
      if (this.peer && this.invite) this.signal('cancel').catch(() => {});
      this.reset(); this.closeDialog();
    },
    expire(ms, text) {
      clearTimeout(this.waitTimer);
      this.waitTimer = setTimeout(() => { if (!this.ready) { if (this.role === 'host' && this.invite) this.signal('cancel').catch(() => {}); this.fail(text); } }, ms);
    },
    NO_ROUTE: '두 기기를 연결하지 못했어요. 인터넷 연결을 확인하고 다시 불러 보세요.',

    // ───── 우편함 확인 ─────
    setFast(on) { this.fast = on; this.schedule(on ? 300 : 0); },
    schedule(ms) {
      clearTimeout(this.pollTimer);
      this.pollTimer = setTimeout(() => this.poll(), ms || (this.fast ? 1200 : Math.min(60000, 5000 * 2 ** this.errors)));
    },
    async poll() {
      const idle = Date.now() - this.activeAt > 600000;
      if (!Online.enabled || !Online.acc.uid || this.ready || this.polling || (!this.fast && (document.hidden || idle || state !== 'menu'))) { this.schedule(); return; }
      this.polling = true;
      const seen = Date.now() - this.seenAt > 60000;
      try {
        const r = await Online.api('poll', { seen });
        this.errors = 0;
        if (seen) this.seenAt = Date.now();
        if (r.req !== (this.reqSeen || 0)) Online.sync(true); // 접속 직후 첫 확인 전에 온 요청도 놓치지 않게
        this.reqSeen = r.req;
        if (r.sig) await this.onSignal(r.sig);
        if (r.inv) this.onInvite(r.inv);
      } catch (_) { this.errors = Math.min(4, this.errors + 1); }
      this.polling = false;
      this.schedule();
    },
    onInvite(inv) {
      if (this.handled.has(inv.id) || inv.kind !== 'party' || state !== 'menu') return;
      const crossed = this.role === 'host' && !this.pc && this.peer.code === inv.from;
      if (this.role && !crossed) return;
      // 서로 동시에 초대했으면 코드가 뒤인 쪽이 상대의 초대를 받아들임
      if (crossed && Online.acc.uid < inv.from) return;
      this.handled.add(inv.id);
      const peer = { code: inv.from, name: inv.name };
      if (crossed) { this.reset(); this.accept(inv, peer); return; }
      this.incoming = inv.id;
      SFX.round();
      this.dialog('친구의 초대', `${inv.name}님이 같이 하자고 불렀어요!`, [
        ['수락', () => this.accept(inv, peer)],
        ['거절', () => { this.incoming = null; this.closeDialog(); Online.api('signal', { code: inv.from, id: inv.id, type: 'decline' }).catch(() => {}); }, true],
      ]);
    },
    async onSignal(sig) {
      const key = sig.id + sig.type;
      if (this.handled.has(key)) return;
      if (sig.type === 'cancel' && (sig.id === this.incoming || (this.role === 'guest' && sig.id === this.invite))) {
        this.handled.add(key); this.handled.add(sig.id); this.incoming = null; this.fail('친구가 초대를 취소했어요.'); return;
      }
      if (sig.type === 'cancel') { this.handled.add(sig.id); return; }
      if (!this.role || sig.id !== this.invite || sig.from !== this.peer.code) return;
      this.handled.add(key);
      try {
        if (sig.type === 'decline') this.fail(`${this.peer.name}님이 지금은 할 수 없대요.`);
        else if (sig.type === 'accept' && this.role === 'host' && !this.pc) {
          $('netText').textContent = '친구와 연결하는 중…';
          this.expire(40000, this.NO_ROUTE);
          const id = this.invite;
          let sdp = '';
          try {
            const pc = this.openPeer();
            pc.ondatachannel = (ev) => this.useChannel(ev.channel);
            await pc.setRemoteDescription({ type: 'offer', sdp: sig.sdp });
            await pc.setLocalDescription(await pc.createAnswer());
            await this.gathered(pc);
            sdp = pc.localDescription.sdp;
          } catch (_) { /* 바로 잇기를 못 하는 기기: 중계로 */ }
          if (this.invite !== id) return;
          await this.signal('answer', sdp);
          this.fast = false; this.relaySoon(sdp ? RELAY_AFTER : 0);
        } else if (sig.type === 'answer' && this.role === 'guest') {
          this.fast = false; this.relaySoon(sig.sdp ? RELAY_AFTER : 0);
          if (sig.sdp && this.pc) await this.pc.setRemoteDescription({ type: 'answer', sdp: sig.sdp }).catch(() => this.relaySoon(0));
        }
      } catch (_) { this.fail(this.NO_ROUTE); }
    },
    async accept(inv, peer) {
      this.incoming = null;
      this.role = 'guest'; this.peer = peer; this.invite = inv.id;
      this.dialog('친구와 같이 하기', `${peer.name}님과 연결하는 중…`, [['취소', () => this.cancel(), true]]);
      this.expire(45000, this.NO_ROUTE);
      try {
        let sdp = '';
        try {
          const pc = this.openPeer();
          this.useChannel(pc.createDataChannel('game'));
          await pc.setLocalDescription(await pc.createOffer());
          await this.gathered(pc);
          sdp = pc.localDescription.sdp;
        } catch (_) { /* 바로 잇기를 못 하는 기기: 중계로 */ }
        if (this.invite !== inv.id) return;
        await this.signal('accept', sdp);
        this.setFast(true);
      } catch (e) { if (this.role) this.fail(API_ERRORS[e.message] || this.NO_ROUTE); }
    },

    // ───── 연결 ─────
    openPeer() {
      const pc = this.pc = new RTCPeerConnection({ iceServers: ICE });
      pc.onconnectionstatechange = () => {
        if (this.pc !== pc || !['failed', 'closed'].includes(pc.connectionState)) return;
        if (this.ready) this.lost('친구와 연결이 끊겼어요.'); else if (this.relayTimer) this.relaySoon(0);
      };
      return pc;
    },
    gathered(pc) {
      return new Promise((done) => {
        if (pc.iceGatheringState === 'complete') { done(); return; }
        const t = setTimeout(done, 2500);
        pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } });
      });
    },
    // 바로 잇기가 안 되면 중계 서버로도 연결을 시도함
    relaySoon(ms) {
      clearTimeout(this.relayTimer);
      if (this.relay || this.dc || !this.role) return;
      this.relayTimer = setTimeout(() => {
        this.relayTimer = null;
        if (this.relay || this.dc || !this.role) return;
        $('netText').textContent = '서버를 거쳐 친구와 연결하는 중…';
        this.useChannel(this.relay = new Relay({ uid: Online.acc.uid, key: Online.acc.key, id: this.invite, peer: this.peer.code }, this.role === 'host'));
      }, ms);
    },
    // 바로 잇기와 중계가 둘 다 열릴 수 있으므로 초대한 쪽이 먼저 열린 길을 고르고, 상대는 말이 들어온 길을 따라감
    choose(dc) {
      this.dc = dc;
      clearTimeout(this.relayTimer); this.relayTimer = null;
      if (dc === this.relay) { const pc = this.pc; this.pc = null; if (pc) pc.close(); }
      else if (this.relay) { this.relay.close(); this.relay = null; }
      this.shared = ''; this.shareMe();
    },
    useChannel(dc) {
      dc.onopen = () => { if (!this.dc && this.role === 'host' && (dc === this.relay || this.pc)) this.choose(dc); };
      dc.onmessage = (ev) => {
        if (!this.dc && this.role === 'guest' && (dc === this.relay || this.pc)) this.choose(dc);
        if (this.dc !== dc) return;
        let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
        this.silence = 0;
        this.receive(m);
      };
      dc.onclose = () => { if (this.dc === dc && this.ready) this.lost('친구와 연결이 끊겼어요.'); };
    },
    // 내 캐릭터를 알림 (바뀌었을 때만)
    shareMe() {
      const h = currentHero(), hello = { t: 'hello', v: NET_VERSION, name: Online.acc.name, hero: h.id, evo: evoLevel(h), skin: skinOf(h), title: titleLevel(h) };
      if (this.shared === JSON.stringify(hello)) return;
      this.shared = JSON.stringify(hello); this.send(hello);
    },
    // 초대한 쪽이 고른 경기와 맵
    setup(kind) {
      if (kind) this.kind = kind;
      this.map = NET_KINDS[this.kind].map || save.map;
      if (this.host) this.send({ t: 'setup', kind: this.kind, map: this.map });
    },
    send(m) { if (this.dc && this.dc.readyState === 'open') this.dc.send(JSON.stringify(m)); },
    reset() {
      clearTimeout(this.waitTimer); clearTimeout(this.relayTimer);
      const { pc, dc, relay } = this;
      this.role = this.peer = this.pc = this.dc = this.invite = this.remote = this.relay = this.relayTimer = null;
      this.ready = this.fast = false; this.again = [false, false]; this.leaveAt = 0;
      $('againButton').hidden = true;
      // 마지막 메시지가 나갈 시간을 준 뒤 닫음
      setTimeout(() => { if (dc) dc.close(); if (pc) pc.close(); if (relay) relay.close(); }, 300);
      if (state === 'menu') { setShowcase(currentHero()); renderLobby(); }
    },
    leave() { if (this.role) { this.send({ t: 'bye' }); this.reset(); } this.closeDialog(); },
    lost(text) {
      this.reset();
      if (state === 'playing') { state = 'result'; Music.play('menu'); }
      if (state === 'result') { ui.result.hidden = true; this.dialog('친구 대전', text, [['로비로', () => { this.closeDialog(); showLobby(); Online.sync(true); }]]); }
      else this.dialog('친구 대전', text, [['확인', () => this.closeDialog()]]);
    },
    receive(m) {
      if (m.t === 'bye') { this.lost('친구가 나갔어요.'); return; }
      if (m.t === 'hello') {
        if (m.v !== NET_VERSION) { this.fail('게임 버전이 서로 달라요. 두 기기 모두 새로고침해 주세요.'); return; }
        clearTimeout(this.waitTimer);
        const hero = heroById(m.hero) || HEROES[0];
        this.friend = {
          hero, name: NAME_RE.test(m.name) ? m.name : '친구',
          evo: clamp(Math.floor(Number(m.evo)) || 1, 1, EVO_MAX), skin: skinById(m.skin).id,
          title: clamp(Math.floor(Number(m.title)) || 0, 0, TITLES.length - 1),
        };
        const joined = !this.ready;
        this.ready = true; this.silence = 0;
        if (joined) { this.closeDialog(); closePopups(); this.setup(); SFX.round(); }
        if (state === 'menu') {
          setShowcase(currentHero()); renderLobby();
          if (joined && buddy) fx({ kind: 'portal', x: buddy.x, y: buddy.y, dur: 0.6, color: buddy.hero.color });
        }
        return;
      }
      if (!this.ready) return;
      if (m.t === 'lobby') { this.again[1] = false; $('againButton').hidden = true; return; }
      if (m.t === 'setup' && this.role === 'guest') {
        if (NET_KINDS[m.kind] && mapById(m.map)) { this.kind = m.kind; this.map = m.map; if (state === 'menu') renderLobby(); }
        return;
      }
      if (m.t === 'again') { this.again[1] = true; if (!this.again[0]) $('againButton').textContent = '한 판 더 (친구가 기다려요)'; this.tryAgain(); return; }
      if (this.role === 'host') {
        const r = this.remote;
        if (!r || state !== 'playing') return;
        if (m.t === 'i') { r.mx = clamp(Number(m.x) || 0, -1, 1); r.my = clamp(Number(m.y) || 0, -1, 1); r.aim = Number(m.a) || 0; r.ack = m.s; r.age = 0; }
        else if (m.t === 'a') this.remoteAct(r.e, m.k, Number(m.a) || 0, clamp(Number(m.d) || 0, 0, 2000));
      } else if (m.t === 'start') this.guestStart(m);
      else if (m.t === 's' && state === 'playing') this.applySnapshot(m);
      else if (m.t === 'end' && state === 'playing') { this.setKills(m.g); this.finish(); }
    },
    // 결과 화면에서 둘 다 누르면 같은 연결로 다시 시작
    tryAgain() { if (this.again[0] && this.again[1] && this.role === 'host' && state === 'result') this.startMatch(); },
    askAgain() { this.again[0] = true; this.send({ t: 'again' }); $('againButton').textContent = '친구를 기다리는 중…'; this.tryAgain(); },

    // ───── host: 경기 계산 + 상태 보내기 ─────
    startMatch() {
      this.again = [false, false];
      this.setup();
      mode = 'team'; mapId = this.map;
      this.ids = 0; this.shadows = [new Map(), new Map(), new Map(), new Map()];
      this.outFx = []; this.outBurst = []; this.sentFx = new WeakSet(); this.sentWalls = null; this.sendT = 0;
      startTeamGame(currentHero());
      this.sentWalls = walls;
      this.send({ t: 'start', kind: this.kind, map: mapId, seed: this.seed, me: this.id(this.remote.e), team: this.remote.e.team });
      this.sendSnapshot();
    },
    // startTeamGame이 경기에 넣을 친구 캐릭터를 만들 때 부름
    addFriend(team, slot, p) {
      const F = this.friend, e = makeEntity(F.hero, team, p.x, p.y);
      applyEvo(e, F.evo);
      e.skin = F.skin; e.nick = F.name; e.remote = true;
      this.remote = { e, mx: 0, my: 0, aim: e.aim, ack: 0, age: 0 };
      return e;
    },
    remoteInput(e, dt) {
      const r = this.remote;
      r.age += dt; e.aim = r.aim;
      return r.age > 0.4 ? [0, 0] : [r.mx, r.my];
    },
    remoteAct(e, kind, ang, d) {
      if (!e.alive) return;
      if (kind === 'attack') tryAttack(e, ang, d);
      else if (kind === 'super') trySuper(e, ang, d);
      else if (kind === 'tech') tryTech(e, ang);
      else if (kind === 'evo') tryEvo(e, ang);
      else if (kind === 'awaken') tryAwaken(e, ang);
    },
    credit(src, points, kill) {
      const e = src && src.owner ? src.owner : src;
      if (!e || !e.remote) return;
      e.netScore = (e.netScore || 0) + points;
      if (kill) e.netKills = (e.netKills || 0) + 1;
    },
    id(o) { return o.nid || (o.nid = ++this.ids); },
    // 이전에 보낸 값과 달라진 것만 추림
    diffList(list, shadows, once, live, shot) {
      const add = [], upd = [], gone = [], seen = new Set();
      for (const o of list) {
        const id = this.id(o); seen.add(id);
        let sh = shadows.get(id);
        if (!sh) {
          const full = { i: id };
          sh = { v: {}, t: now };
          for (const key of [...once, ...live]) { const v = netRound(key, o[key]); if (v !== null) full[key] = v; sh.v[key] = v; }
          if (o.hero) full.hero = o.isTurret ? { name: o.hero.name, color: o.hero.color, atk: { range: o.hero.atk.range } } : o.hero.id;
          sh.at = {}; shadows.set(id, sh); add.push(full);
          continue;
        }
        let ch = null;
        if (shot) {
          if (o.lob) continue;
          const vx = netRound('vx', o.vx || 0), vy = netRound('vy', o.vy || 0), el = now - sh.t;
          if (vx !== (sh.v.vx || 0) || vy !== (sh.v.vy || 0) || Math.abs(o.r - sh.v.r) > 0.5
            || Math.hypot(o.x - sh.v.x - (sh.v.vx || 0) * el, o.y - sh.v.y - (sh.v.vy || 0) * el) > 4) {
            ch = { x: netRound('x', o.x), y: netRound('y', o.y), vx, vy, r: netRound('r', o.r) };
            sh.v = ch; sh.t = now;
          }
        } else {
          for (const key of live) {
            const v = netRound(key, o[key]);
            if (NET_TIMERS.has(key)) {
              const was = Math.max(0, (sh.v[key] || 0) - (now - (sh.at[key] ?? sh.t)));
              if (Math.abs((v || 0) - was) <= 0.1) continue;
              sh.at[key] = now;
            } else if (key === 'reloadT') {
              const was = (sh.v[key] || 0) + (o.ammo < o.maxAmmo ? now - (sh.at[key] ?? sh.t) : 0);
              if (Math.abs((v || 0) - was) <= 0.12) continue;
              sh.at[key] = now;
            } else if (v === sh.v[key]) continue;
            (ch || (ch = {}))[key] = v; sh.v[key] = v;
          }
        }
        if (ch) upd.push([id, ch]);
      }
      for (const id of shadows.keys()) if (!seen.has(id)) { shadows.delete(id); gone.push(id); }
      return add.length || upd.length || gone.length ? [add, upd, gone] : 0;
    },
    packFx(f) {
      const o = {};
      for (const key of Object.keys(f)) {
        const v = f[key];
        if (key === 'src' || key === 'who' || key === 'by') { if (v) o[key] = this.id(v); }
        else if (typeof v === 'number') o[key] = Math.round(v * 100) / 100;
        else if (typeof v !== 'function') o[key] = v;
      }
      return o;
    },
    // 짧은 이펙트도 놓치지 않게 매 프레임 모음 (불꽃 조각은 개수만 보내고 받는 쪽에서 만듦)
    collect() {
      for (const f of effects) if (f.kind !== 'spark' && !this.sentFx.has(f)) { this.sentFx.add(f); this.outFx.push(this.packFx(f)); }
      for (const f of texts) if (!this.sentFx.has(f)) { this.sentFx.add(f); this.outFx.push({ ...this.packFx(f), kind: 'text' }); }
    },
    sendSnapshot() {
      if (!this.dc || this.dc.bufferedAmount > 200000) return;
      const all = new Set([...fighters, ...entities]), S = this.shadows;
      const m = { t: 's', n: Math.round(now * 1000) / 1000, l: Math.round(teamTime * 10) / 10, a: this.remote.ack, g: teamKills };
      const lists = { e: this.diffList(all, S[0], ENT_ONCE, ENT_LIVE), p: this.diffList(projectiles, S[1], SHOT_ONCE, [], true), f: this.diffList(fields, S[2], SHOT_ONCE, [], true), o: this.diffList(orbs, S[3], ['x', 'y', 't'], []) };
      for (const key of Object.keys(lists)) if (lists[key]) m[key] = lists[key];
      if (this.outFx.length) m.x = this.outFx;
      if (this.outBurst.length) m.b = this.outBurst;
      if (walls !== this.sentWalls) { m.w = walls.filter((w) => w.temp); this.sentWalls = walls; }
      this.outFx = []; this.outBurst = [];
      this.send(m);
    },

    // ───── guest: 받은 상태를 그리기 ─────
    guestStart(m) {
      if (!NET_KINDS[m.kind]) return;
      this.closeDialog(); closePopups();
      this.again = [false, false];
      mode = 'team'; mapId = mapById(m.map) ? m.map : 'random'; this.kind = m.kind;
      this.flip = m.team === 1; this.meId = m.me; this.objs = [new Map(), new Map(), new Map(), new Map()];
      this.hist = []; this.seq = 0; this.inputT = 0; this.shotAt = 0; this.wasAlive = true;
      resetBattle();
      generateMap(m.seed); this.baseWalls = walls;
      player = makeEntity(currentHero(), 0, WORLD.w / 2, WORLD.h - 140);
      applyEvo(player);
      player.nid = m.me; this.objs[0].set(m.me, player);
      entities = [player]; fighters = [player];
      enterBattle(player.hero);
    },
    team(t) { return this.flip ? 1 - t : t; },
    setKills(g) { teamKills = this.flip ? [g[1], g[0]] : [g[0], g[1]]; },
    merge(msg, objs, make) {
      if (!msg) return;
      const [add, upd, gone] = msg;
      for (const a of add) {
        const { i, ...rest } = a;
        if (rest.team !== undefined) rest.team = this.team(rest.team);
        if (rest.hero) rest.hero = typeof rest.hero === 'string' ? heroById(rest.hero) || HEROES[0] : rest.hero;
        const o = objs.get(i) || make();
        Object.assign(o, rest); o.nid = i; objs.set(i, o);
      }
      for (const [i, ch] of upd) { const o = objs.get(i); if (o) this.patchObj(o, ch); }
      for (const i of gone) objs.delete(i);
    },
    patchObj(o, ch) {
      if (o === player) {
        if (ch.hp < o.hp - 1) { cam.shake = Math.min(12, cam.shake + 5); SFX.hit(); }
        if (ch.netKills > (o.netKills || 0)) SFX.kill();
        if (player.alive) { delete ch.aim; }
      }
      Object.assign(o, ch);
    },
    applySnapshot(m) {
      const E = this.objs[0], me = player, px = me.x, py = me.y;
      now = Math.abs(m.n - now) > 0.25 ? m.n : now + (m.n - now) * 0.1;
      teamTime = m.l; this.setKills(m.g);
      // 화면 위치(x, y)는 보간·예측으로 움직이므로 받은 좌표는 따로 보관
      const shown = new Map();
      for (const o of E.values()) { shown.set(o, [o.x, o.y]); if (o.net) { o.x = o.net.x; o.y = o.net.y; } }
      this.merge(m.e, E, () => ({ hero: HEROES[0], netNew: true }));
      for (const o of E.values()) {
        o.net = { x: o.x, y: o.y };
        const s = shown.get(o), buf = o.buf || (o.buf = []), prev = buf[buf.length - 1];
        if (prev && Math.hypot(o.x - prev.x, o.y - prev.y) > 160) buf.length = 0; // 순간이동·부활
        buf.push({ t: m.n, x: o.x, y: o.y }); if (buf.length > 12) buf.shift();
        if (s && o !== me) [o.x, o.y] = s;
      }
      me.x = px; me.y = py;
      this.merge(m.p, this.objs[1], () => ({})); this.merge(m.f, this.objs[2], () => ({})); this.merge(m.o, this.objs[3], () => ({}));
      if (m.w) walls = this.baseWalls.concat(m.w);
      projectiles = [...this.objs[1].values()]; fields = [...this.objs[2].values()]; orbs = [...this.objs[3].values()];
      entities = [...E.values()].filter((o) => o.alive);
      kills = me.netKills || 0; score = me.netScore || 0;
      this.reconcile(m.a);
      for (const f of m.x || []) this.showFx(f);
      for (const [x, y, color, n] of m.b || []) burst(x, y, color, Math.min(n, 40));
      if (me.alive !== this.wasAlive) {
        this.wasAlive = me.alive; this.hist = [];
        if (me.alive) { me.x = me.net.x; me.y = me.net.y; banner = { text: '부활!', sub: '', t: 0.8 }; } else { SFX.lose(); cam.shake = 10; }
      }
    },
    showFx(f) {
      if (effects.length > 500) return;
      const E = this.objs[0], near = Math.hypot((f.x ?? f.x1) - player.x, (f.y ?? f.y1) - player.y) < 700;
      if (f.src) { f.src = E.get(f.src); if (!f.src) return; }
      if (f.kind === 'text') {
        if (f.ko !== undefined) { const mine = this.team(f.ko) === 0; f.text = mine ? '아군 쓰러짐' : '처치!'; f.color = mine ? '#fca5a5' : '#fde047'; }
        else if (f.who) { f.color = f.who === this.meId ? '#fca5a5' : '#fff'; if (f.by === this.meId && f.who !== this.meId) { const o = E.get(f.who); if (o) hitFeel(o, Number(f.text) || 0, f, !o.alive); } }
        texts.push(f); return;
      }
      if (f.team !== undefined) { f.team = this.team(f.team); f.color = TEAM_COLOR[f.team]; }
      if (f.kind === 'callout' && f.src === player) { flashT = 0.3; camPunch = 1; cam.shake = Math.min(14, cam.shake + 4); SFX.super(); }
      else if (near && (f.kind === 'muzzle' || f.kind === 'laser' || f.kind === 'bolt')) SFX.shoot();
      else if (near && f.kind === 'boom') { SFX.boom(); cam.shake = Math.min(12, cam.shake + 4); }
      effects.push(f);
    },
    // 내 캐릭터는 기다리지 않고 바로 움직이고, host가 계산한 위치와의 차이를 조금씩 맞춤
    canPredict() { return player.alive && !(player.stunT > 0) && !(player.dashT > 0) && !(player.jumpT > 0) && Math.hypot(player.kbx || 0, player.kby || 0) < 40; },
    reconcile(ack) {
      const me = player, at = this.hist.findIndex((h) => h.s === ack);
      if (at < 0 || !this.canPredict()) return;
      this.hist.splice(0, at);
      const h = this.hist[0], ex = me.net.x - h.x, ey = me.net.y - h.y, err = Math.hypot(ex, ey);
      if (err > 110) { me.x = me.net.x; me.y = me.net.y; this.hist = []; return; }
      if (err < 3) return;
      me.x += ex * 0.25; me.y += ey * 0.25; resolveWalls(me);
      for (const q of this.hist) { q.x += ex * 0.25; q.y += ey * 0.25; }
    },
    act(kind, ang, d) {
      if (!player.alive) return false;
      if (kind === 'attack') {
        if (player.ammo < 1 || player.cd > 0 || performance.now() - this.shotAt < 60) return false;
        this.shotAt = performance.now();
      }
      this.send({ t: 'a', k: kind, a: Math.round(ang * 1000) / 1000, d: Math.round(d || 0) });
      return true;
    },
    guestUpdate(dt) {
      now += dt; teamTime -= dt;
      banner.t = Math.max(0, banner.t - dt); cam.shake = Math.max(0, cam.shake - dt * 30);
      flashT = Math.max(0, flashT - dt); camPunch = Math.max(0, camPunch - dt * 2.2);
      for (const e of this.objs[0].values()) {
        for (const key of NET_TIMERS) if (e[key] > 0) e[key] = Math.max(0, e[key] - dt);
        if (e.ammo < e.maxAmmo) e.reloadT = (e.reloadT || 0) + dt;
        if (e !== player && e.buf) this.interpolate(e);
      }
      const [mx, my] = player.alive ? playerInput() : [0, 0];
      if (this.canPredict()) moveEntity(player, mx, my, dt);
      else if (player.net) { this.hist = []; const k = Math.min(1, dt * 18); player.x += (player.net.x - player.x) * k; player.y += (player.net.y - player.y) * k; }
      this.inputT -= dt;
      if (this.inputT <= 0) {
        this.inputT = 1 / 30; const s = ++this.seq;
        this.hist.push({ s, x: player.x, y: player.y }); if (this.hist.length > 90) this.hist.shift();
        this.send({ t: 'i', s, x: Math.round(mx * 100) / 100, y: Math.round(my * 100) / 100, a: Math.round(player.aim * 100) / 100 });
      }
      for (const p of projectiles) {
        if (p.lob) {
          p.t += dt;
          const k = Math.min(1, p.t / p.dur);
          p.x = p.x0 + (p.tx - p.x0) * k; p.y = p.y0 + (p.ty - p.y0) * k; p.h = Math.sin(Math.PI * k) * (60 + p.dur * 60);
          (p.trail || (p.trail = [])).push(p.x, p.y, p.h); if (p.trail.length > 30) p.trail.splice(0, 3);
        } else {
          p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
          (p.trail || (p.trail = [])).push(p.x, p.y); if (p.trail.length > 16) p.trail.splice(0, 2);
        }
      }
      for (const f of fields) { f.t += dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
      const keep = orbs; orbs = []; updateEffects(dt); orbs = keep;
      for (const o of orbs) o.t += dt;
      if (!player.alive) banner = { text: '쓰러졌습니다', sub: `부활까지 ${Math.max(1, Math.ceil((player.respawnAt || now) - now))}초`, t: 0.4 };
    },
    interpolate(e) {
      const t = now - INTERP, b = e.buf;
      let i = b.length - 1;
      while (i > 0 && b[i - 1].t > t) i--;
      const q = b[i], p = b[i - 1];
      if (!p || t >= q.t) { e.x = q.x; e.y = q.y; return; }
      const k = clamp((t - p.t) / (q.t - p.t || 1), 0, 1);
      e.x = p.x + (q.x - p.x) * k; e.y = p.y + (q.y - p.y) * k;
    },

    // 매 프레임
    tick(dt) {
      if (!this.ready) return;
      this.silence += dt;
      if (this.relay) {
        this.relay.watch(state !== 'playing');
        // 게임을 켜 둔 채 자리를 비우면 중계 서버를 계속 쓰지 않게 헤어짐
        if (state !== 'playing' && Date.now() - this.activeAt > 600000) { this.send({ t: 'bye' }); this.lost('오래 쉬어서 친구와 연결을 끊었어요.'); return; }
      }
      if (state === 'playing') {
        if (this.silence > 2) banner = { text: '연결 대기 중', sub: '친구의 신호를 기다리고 있어요', t: 0.3 };
        if (this.role === 'host') {
          this.collect();
          this.sendT -= dt;
          if (this.sendT <= 0) { this.sendT = Math.max(0, this.sendT + 1 / 30); this.sendSnapshot(); }
        }
      } else if ((this.sendT -= dt) <= 0) { this.sendT = 1; this.shareMe(); this.send({ t: 'ping' }); }
      // 로비에서는 잠깐 다른 앱을 보고 와도 되게 오래 기다림
      if (this.silence > (state === 'playing' ? 15 : 90)) this.lost('친구와 연결이 끊겼어요.');
    },
    finish() {
      if (state !== 'playing') return;
      if (this.role === 'host') { this.collect(); this.sendSnapshot(); this.send({ t: 'end', g: teamKills }); }
      state = 'result'; paused = false; orbs = []; timers = []; this.sendT = 0;
      const [a, b] = teamKills, res = a > b ? 'win' : a < b ? 'lose' : 'draw';
      ui.resultTitle.textContent = res === 'win' ? '승리!' : res === 'lose' ? '패배' : '무승부';
      ui.resultBody.textContent = `${NET_KINDS[this.kind].name} · ${this.friend.name}님과 ${NET_KINDS[this.kind].friendTeam ? '대결' : '한 팀'}\n${this.kind === 'duel' ? `나 ${a} : ${b} ${this.friend.name}` : `아군 ${a} : ${b} 적`} · 내 처치 ${kills}`;
      score = Math.round(score + (res === 'win' ? 1500 : res === 'draw' ? 500 : 0));
      finishTrophies('team', res); // 친구와 한 경기도 팀전과 똑같이 트로피·보상·연승에 들어감 (각자 자기 기록에)
      const again = $('againButton'); again.hidden = false; again.textContent = this.again[1] ? '한 판 더 (친구가 기다려요)' : '한 판 더';
      if (res === 'win') SFX.round(); else SFX.lose();
      Music.play('menu');
      setTimeout(() => { if (state === 'result' && this.ready) ui.result.hidden = false; }, 900);
    },
    // 대전 중에는 멈출 수 없으므로 일시정지 대신 나가기
    askLeave() {
      if (performance.now() < (this.leaveAt || 0)) { this.leave(); showLobby(); Online.sync(true); return; }
      this.leaveAt = performance.now() + 3000;
      banner = { text: '나갈까요?', sub: '한 번 더 누르면 대전에서 나가요', t: 3 };
    },
  };
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { Net.activeAt = Date.now(); }, { passive: true });
  addEventListener('pagehide', () => { if (Net.role) Net.leave(); });
  $('againButton').addEventListener('click', () => Net.askAgain());

  // ───── 로비(메인 화면) ─────
  function currentHero() {
    const h = heroById(save.hero);
    return h && isUnlocked(h) ? h : HEROES.find(isUnlocked);
  }
  const BUDDY_GAP = 105;
  function lobbyEntity(h, evo, skin, dx) {
    const e = makeEntity(h, 0, WORLD.w / 2 + dx, WORLD.h - 200);
    e.evo = evo; e.evoSkill = evo >= 2 ? (EVO_OF[h.id] || ['aegis'])[0] : null;
    e.awakened = evo >= AWAKEN_LV;
    e.skin = skin;
    e.aim = Math.PI / 2;
    return e;
  }
  function setShowcase(h) {
    const F = Net.ready && Net.friend;
    showcase = lobbyEntity(h, evoLevel(h), skinOf(h), 0);
    buddy = F ? lobbyEntity(F.hero, F.evo, F.skin, BUDDY_GAP) : null;
    entities = buddy ? [showcase, buddy] : [showcase];
  }
  // + 버튼(또는 친구 이름표)을 내 캐릭터 옆자리에 붙임
  function placePartySlot() {
    if (state !== 'menu' || !showcase) return;
    const x = showcase.x + BUDDY_GAP, s = R3 ? R3.proj(x, buddy ? 34 : 45, showcase.y) : { x: view.w / 2 + BUDDY_GAP, y: view.h / 2 };
    const half = party.slot.offsetWidth / 2 + 6, sx = clamp(s.x, half, Math.max(half, view.w - half)); // 좁은 화면에서도 잘리지 않게
    party.slot.style.transform = `translate(${Math.round(sx)}px, ${Math.round(s.y)}px) translate(-50%, -50%)`;
  }
  function renderParty() {
    const on = Net.ready, guest = Net.guest, K = NET_KINDS[Net.kind];
    party.slot.hidden = !Online.enabled;
    party.add.hidden = on; party.tag.hidden = !on;
    ui.modeTabs.hidden = on; party.tabs.hidden = !on;
    ui.mapButton.disabled = on && (guest || !!K.map);
    ui.playButton.disabled = guest;
    ui.playButton.textContent = guest ? '친구가 시작하면 출발!' : on ? '같이 시작' : '플레이';
    ui.playButton.classList.toggle('waiting', guest);
    if (!on) return;
    party.name.textContent = Net.friend.name;
    party.title.textContent = Net.friend.title ? TITLES[Net.friend.title].name : '';
    party.title.className = `title-tag t${Net.friend.title}`;
    for (const b of party.tabs.querySelectorAll('[data-kind]')) {
      const active = b.dataset.kind === Net.kind;
      b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); b.disabled = guest;
    }
  }
  function showLobby() {
    if (Net.ready) Net.send({ t: 'lobby' }); else if (Net.role) Net.leave();
    mode = save.mode; mapId = save.map;
    state = 'menu';
    player = null;
    paused = false;
    ui.pause.textContent = 'II';
    projectiles = []; fields = []; orbs = []; timers = []; texts = [];
    ui.result.hidden = true;
    ui.menu.hidden = true;
    ui.panel.hidden = true;
    ui.lobby.hidden = false;
    document.body.classList.add('in-lobby');
    ui.hero.textContent = '-';
    Music.play('menu');
    setTimeout(() => { if (!Online.enabled || Online.hasPw !== null) suggest(); }, 600);
    setTimeout(() => Shop.apply(), 0);
    generateMap(Date.now() & 0xffff);
    setShowcase(currentHero());
    renderLobby();
  }
  function renderLobby() {
    const h = currentHero(), r = rarityOf(h.rarity);
    ui.plate.style.setProperty('--hc', h.color);
    ui.plate.style.setProperty('--rc', r.color);
    ui.plateRarity.textContent = r.name;
    ui.plateName.textContent = h.name;
    ui.plateTrophies.textContent = String(heroTrophies(h));
    const tl = titleLevel(h);
    $('plateTitle').innerHTML = titleTag(h);
    $('plateNext').textContent = TITLES[tl + 1] ? `${TITLES[tl + 1].name}까지 ${((tl + 1) * TITLE_STEP - heroTrophies(h)).toLocaleString()}` : '';
    ui.plateSkills.textContent = `궁극기 ${h.sup.name} · 체술 ${TECHS[h.tech].name}`;
    ui.totalTrophies.textContent = totalTrophies().toLocaleString();
    ui.coins.textContent = save.coins.toLocaleString();
    ui.sp.textContent = save.sp.toLocaleString();
    const lv = evoLevel(h), nx = EVO_COST[lv + 1];
    ui.plateEvo.textContent = `진화 ${lv}/${EVO_MAX} ${'★'.repeat(lv)}${'☆'.repeat(EVO_MAX - lv)}`;
    ui.plateEvo.classList.toggle('awake', lv >= AWAKEN_LV && lv < EVO_MAX);
    ui.plateEvo.classList.toggle('transcend', lv >= EVO_MAX);
    ui.evoButton.classList.toggle('can-evolve', !!nx && save.coins >= nx.coin && save.sp >= nx.sp);
    for (const x of ui.modeTabs.querySelectorAll('button')) {
      const md = MODES.find((m) => m.id === x.dataset.mode);
      const sub = x.querySelector('span');
      if (md && md.id !== 'team') sub.textContent = md.sub;
      if (x.dataset.mode === 'team' || x.dataset.mode === 'zone') {
        sub.textContent = save.streak >= 1 ? `${save.streak}연승 중 · 다음 승리 +${streakBonus(save.streak + 1)} 보너스` : md.sub;
        x.classList.toggle('on-streak', save.streak >= 2);
      }
      const on = x.dataset.mode === mode;
      x.classList.toggle('active', on);
      x.setAttribute('aria-pressed', String(on));
    }
    if (state === 'menu' && (!showcase || showcase.hero !== h || showcase.skin !== skinOf(h))) setShowcase(h);
    if (Net.host && Net.map !== (NET_KINDS[Net.kind].map || save.map)) Net.setup();
    if (Net.ready) Net.shareMe();
    renderParty();
    const shown = Net.ready ? mapById(Net.map) : currentMap();
    ui.mapName.textContent = shown.name;
    drawMapPreview(ui.mapThumb, shown.id);
    updateSaveStatus();
  }
  // 맵 미리보기 (위에서 본 작은 지도)
  function drawMapPreview(cv, id) {
    const m = mapById(id) || MAPS[0], th = m.theme, L = buildLayout(m.id, 4242, mode);
    const g = cv.getContext('2d'), sx = cv.width / WORLD.w, sy = cv.height / WORLD.h;
    g.setTransform(sx, 0, 0, sy, 0, 0);
    for (let y = 0; y < WORLD.h; y += CELL) {
      for (let x = 0; x < WORLD.w; x += CELL) { g.fillStyle = ((x + y) / CELL) % 2 ? th.floorA : th.floorB; g.fillRect(x, y, CELL, CELL); }
    }
    g.fillStyle = th.bush;
    for (const b of L.bushes) g.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
    g.fillStyle = th.wallTop; g.strokeStyle = th.wallSide; g.lineWidth = 18;
    for (const w of L.walls) { g.fillRect(w.x, w.y, w.w, w.h); g.strokeRect(w.x + 9, w.y + 9, w.w - 18, w.h - 18); }
    if (mode === 'zone') {
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 16; g.setLineDash([60, 40]);
      g.beginPath(); g.arc(ZONE.x, ZONE.y, ZONE.r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    if (m.id === 'random') {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(cv.height * 0.55)}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cv.width / 2, cv.height / 2 + 2);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function applySave() {
    muted = save.muted;
    ui.sound.textContent = muted ? '음소거' : '소리';
    Music.refresh();
    mode = save.mode;
    mapId = save.map;
    if (state === 'menu') renderLobby();
    if (!ui.menu.hidden) renderGrid();
    if (!ui.panel.hidden) renderPanel();
  }
  function updateSaveStatus() {
    let t = {
      local: '이 기기에 자동 저장됨',
      connecting: '계정 저장소 연결 중…',
      saving: '계정에 저장 중…',
      cloud: '계정에 자동 저장됨 · 다른 기기에서도 이어서 플레이',
      'cloud-error': '계정 저장 실패 · 이 기기에는 저장됨',
    }[Store.state] || '';
    if (Online.enabled && Online.acc.name) {
      t = { saving: '서버에 저장 중…', ok: '서버에 자동 저장됨', error: '서버 연결 안 됨 · 이 기기에는 저장됨' }[Online.state] || t;
    }
    if (ui.saveStatus) ui.saveStatus.textContent = t;
    const ps = document.getElementById('panelSave');
    if (ps) ps.textContent = t + (save.updatedAt ? ` · 마지막 저장 ${new Date(save.updatedAt).toLocaleString('ko-KR')}` : '');
  }
  function openPicker() {
    ui.menu.hidden = false;
    renderTabs();
    renderGrid();
    if (!isTouch) ui.search.focus({ preventScroll: true });
  }
  function closePicker() { ui.menu.hidden = true; }

  // ───── 트로피 로드 / 기록 패널 ─────
  let panelKind = null;
  // ───── 무료 상점: 하루에 한 번 선물 하나 고르기 ─────
  // 날짜와 선물은 서버가 정하고, 이 기록에 아직 안 넣은 선물이면 넣음 → 다시 불러도 두 번 들어오지 않음
  const GIFT_CARDS = [
    { id: 'coin', icon: '<span class="coin-icon"></span>', name: '코인 100개', desc: '스킨과 진화에 써요' },
    { id: 'sp', icon: '<span class="sp-icon">SP</span>', name: 'SP 100개', desc: '진화에 써요' },
    { id: 'box', icon: '<span class="gift-box">?</span>', name: '깜짝 상자', desc: '코인·SP 50개씩 60% · 150개씩 30% · 스킨 10%' },
  ];
  const Shop = {
    info: null, uid: '', busy: false, note: '', ready: false, // ready: 오늘 선물을 받을 수 있음 (로비 버튼 표시)
    mark(ready) { this.ready = ready; $('shopButton').classList.toggle('has-gift', ready); },
    take(r) { this.info = r; this.uid = Online.acc.uid; this.mark(r.ready); this.apply(); },
    // 게임 중이면 로비로 돌아왔을 때, 다른 기기의 기록으로 바뀌었으면 바뀐 뒤에 다시 부름
    apply() {
      const g = this.info && this.uid === Online.acc.uid ? this.info.gift : null, id = g && `${this.uid}:${g.day}`;
      if (!g || state !== 'menu' || save.giftId === id) return;
      save.giftId = id;
      let coin = g.coin, sp = g.sp, text = '';
      if (g.seed) {
        // 가진 캐릭터 중 아직 없는 스킨 하나. 다 모았으면 코인으로
        const left = HEROES.filter(isUnlocked).flatMap((h) => SKINS.filter((k) => k.price > 0 && !ownsSkin(h, k.id)).map((k) => [h, k]));
        if (left.length) {
          const [h, k] = left[g.seed % left.length];
          (save.skins[h.id] = save.skins[h.id] || []).push(k.id);
          text = `${h.name}의 ${k.name} 스킨을 받았어요! [스킨]에서 입혀 보세요.`;
        } else coin = 300;
      }
      save.coins += coin; save.sp += sp;
      this.note = text || [coin && `코인 ${coin}개`, sp && `SP ${sp}개`].filter(Boolean).join('와 ') + '를 받았어요!';
      Store.commit(); renderLobby(); SFX.round();
      if (panelKind === 'shop') renderPanel();
    },
    async call(op, data) {
      if (this.busy) return;
      this.busy = true;
      try { this.take(await Online.api(op, data)); } catch (e) { this.note = Online.errorText(e); }
      this.busy = false;
      if (panelKind === 'shop') renderPanel();
    },
    open() { this.note = ''; openPanel('shop'); if (Online.enabled && Online.acc.uid) this.call('shop'); },
  };
  function renderShopPanel() {
    const i = Shop.uid === Online.acc.uid ? Shop.info : null, account = Online.enabled && Online.acc.uid;
    const min = i ? Math.ceil(i.left / 60000) : 0;
    const status = !account ? '이름을 정하고 서버에 저장된 뒤에 받을 수 있어요.' : !i ? (Shop.note ? '' : '불러오는 중…')
      : i.ready ? '오늘의 선물을 하나 골라요!' : `오늘 선물은 받았어요. 다음 선물까지 ${min >= 60 ? `${Math.floor(min / 60)}시간 ` : ''}${min % 60}분`;
    ui.panelBody.innerHTML = `
      <div class="evo-wallet"><span><span class="coin-icon"></span> 코인 <b>${save.coins.toLocaleString()}</b></span><span><span class="sp-icon">SP</span> <b>${save.sp.toLocaleString()}</b></span></div>
      <p class="panel-msg shop-msg" id="panelMsg" aria-live="polite">${Shop.note}</p>
      <p class="shop-status">${status}</p>
      <div class="shop-grid">${GIFT_CARDS.map((c) => {
        const got = i && !i.ready && i.gift.pick === c.id;
        return `<div class="shop-card${got ? ' got' : ''}"><i aria-hidden="true">${c.icon}</i><b>${c.name}</b><small>${c.desc}</small>
          <button type="button" data-gift="${c.id}" ${i && i.ready && !Shop.busy ? '' : 'disabled'}>${got ? '받았어요' : '무료'}</button></div>`;
      }).join('')}</div>
      <p class="panel-note">선물은 하루에 하나, 밤 12시(한국 시간)에 새로 열려요.</p>`;
  }

  // ───── 처음에 무료 캐릭터 한 명 고르기 ─────
  let pickView = '';
  function openPick() { pickView = ''; openPanel('pick'); }
  function renderPickPanel() {
    const list = pickable().sort((a, b) => unlockAt(a.id) - unlockAt(b.id));
    if (!list.length) { closePanel(); return; } // 다른 기기에서 이미 고름
    ui.panelBody.innerHTML = `
      <div class="pick-bar"></div>
      <div class="skin-grid pick-grid">${list.map((h) => `<button type="button" class="pick-card" data-pick="${h.id}" aria-pressed="false" style="--sb:${h.color};--rc:${rarityOf(h.rarity).color}">
        <span class="skin-swatch" data-thumb="${h.id}"><i></i></span><b>${h.name}</b><span class="pick-rarity">${rarityOf(h.rarity).name}</span><small>${h.tags}</small></button>`).join('')}</div>`;
    selectPick(pickView);
    if (!R3 || !R3.skinThumb) return;
    const slots = [...ui.panelBody.querySelectorAll('[data-thumb]')];
    const fill = () => {
      const el = slots.shift();
      if (!el || !el.isConnected) return;
      const url = R3.skinThumb(heroById(el.dataset.thumb), 'base');
      if (url) { el.classList.add('has-thumb'); el.innerHTML = `<img alt="" src="${url}">`; }
      requestAnimationFrame(fill);
    };
    requestAnimationFrame(fill);
  }
  function selectPick(id) {
    pickView = id;
    const sel = id && heroById(id);
    for (const b of ui.panelBody.querySelectorAll('[data-pick]')) { const on = b.dataset.pick === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    ui.panelBody.querySelector('.pick-bar').innerHTML = `<p>${sel ? `<b>${sel.name}</b> — ${sel.tags}<br>★ ${sel.sup.name}: ${sel.sup.desc}` : '마음에 드는 캐릭터를 한 명 골라요. 바로 쓸 수 있어요! 한 번 정하면 바꿀 수 없어요.'}</p>
      <button type="button" id="pickGo" ${sel ? '' : 'disabled'}>${sel ? `${sel.name} 데려오기` : '골라 주세요'}</button>`;
  }
  function takePick() {
    const h = pickable().find((x) => x.id === pickView);
    if (!h) return;
    save.freePick = save.hero = h.id;
    Store.commit(); SFX.round(); closePanel();
    setShowcase(h); renderLobby();
    toast(`${h.name}, 이제 내 캐릭터예요!`);
  }

  function openPanel(kind) { panelKind = kind; ui.panel.hidden = false; renderPanel(); }
  function closePanel() { ui.panel.hidden = true; panelKind = null; }
  const encodeSave = () => 'CSA1.' + btoa(unescape(encodeURIComponent(JSON.stringify(save))));
  const decodeSave = (code) => JSON.parse(decodeURIComponent(escape(atob(code.replace(/^CSA1\./, '').replace(/\s+/g, '')))));
  let evoView = 'luna';
  function renderEvoPanel() {
    const h = heroById(evoView) && isUnlocked(heroById(evoView)) ? heroById(evoView) : currentHero();
    evoView = h.id;
    const lv = evoLevel(h), nx = lv < EVO_MAX ? EVO_COST[lv + 1] : null, r = rarityOf(h.rarity);
    const can = nx && save.coins >= nx.coin && save.sp >= nx.sp;
    const pct = Math.round(EVO_STAT * (lv - 1) * 100);
    const perks = evoPerks(h).map((p) => `<li class="evo-perk${p.lv <= lv ? ' on' : ''}${p.lv === lv + 1 ? ' next' : ''}">
        <span class="evo-lv">${p.lv}단계</span><span><b>${p.name}</b><small>${p.desc}</small></span>
        <span class="evo-state">${p.lv <= lv ? '사용 가능' : p.lv === lv + 1 ? '다음 진화' : '잠김'}</span></li>`).join('');
    const chips = HEROES.filter(isUnlocked).map((x) => `<button type="button" class="evo-chip${x.id === h.id ? ' on' : ''}" data-evohero="${x.id}" style="--hc:${x.color}" aria-pressed="${x.id === h.id}">
        <span class="avatar sm">${x.name[0]}</span><span>${x.name}</span><i>${evoLevel(x)}</i></button>`).join('');
    ui.panelBody.innerHTML = `
      <div class="evo-wallet"><span><span class="coin-icon"></span> 코인 <b>${save.coins.toLocaleString()}</b></span><span><span class="sp-icon">SP</span> <b>${save.sp.toLocaleString()}</b></span></div>
      <div class="evo-chips">${chips}</div>
      <div class="evo-head" style="--hc:${h.color};--rc:${r.color}">
        <span class="avatar">${h.name[0]}</span>
        <div><b>${h.name}</b> <span class="chip">${r.name}</span>
          <div class="evo-stars">${'★'.repeat(Math.min(lv, AWAKEN_LV))}<em>${'★'.repeat(Math.max(0, lv - AWAKEN_LV))}</em><span>${'★'.repeat(EVO_MAX - lv)}</span></div>
          <small>${lv}단계 · 체력·공격력 +${pct}%${lv < EVO_MAX ? ` → 다음 단계 +${pct + EVO_STAT * 100}%` : ' (최대)'}</small></div>
      </div>
      <ol class="evo-perks">${perks}</ol>
      ${nx ? `<button type="button" class="evo-go" data-act="evolve" ${can ? '' : 'disabled'}>
          ${lv + 1}단계로 진화 <span><span class="coin-icon"></span>${nx.coin} · SP ${nx.sp}</span></button>
        ${can ? '' : `<p class="panel-note">부족: ${save.coins < nx.coin ? `코인 ${nx.coin - save.coins}` : ''}${save.coins < nx.coin && save.sp < nx.sp ? ' · ' : ''}${save.sp < nx.sp ? `SP ${nx.sp - save.sp}` : ''} — 게임에서 이기면 코인과 SP를 받아요</p>`}`
        : '<p class="evo-max">최대 진화 완료! 초월 상태예요</p>'}
      <p class="panel-note">보상 — 팀전·점령전 승리: 코인 40+ · SP 40+ (연승·처치 보너스), 무승부 SP 10, 패배 SP 8+ / 개인전: 코인 50·30·20 (1~3위) · SP 50·35·25·15·10·8 (1~6위) / 아레나: 깬 라운드마다 코인 6 · SP 6, 완전 클리어 시 코인 +40 · SP +50</p>
      <p class="panel-msg" id="panelMsg" aria-live="polite"></p>`;
  }
  let skinView = 'luna';
  function renderSkinPanel() {
    const h = heroById(skinView) && isUnlocked(heroById(skinView)) ? heroById(skinView) : currentHero();
    skinView = h.id;
    const cur = skinOf(h);
    const chips = HEROES.filter(isUnlocked).map((x) => `<button type="button" class="evo-chip${x.id === h.id ? ' on' : ''}" data-skinhero="${x.id}" style="--hc:${x.color}" aria-pressed="${x.id === h.id}">
        <span class="avatar sm">${x.name[0]}</span><span>${x.name}</span>${(save.skins[x.id] || []).length ? `<i>${(save.skins[x.id] || []).length}</i>` : ''}</button>`).join('');
    const cards = SKINS.map((k) => {
      const own = ownsSkin(h, k.id), on = cur === k.id, body = k.body || h.color, limb = k.limb || h.color;
      const btn = on ? '<span class="skin-on">착용 중</span>'
        : own ? `<button type="button" data-skin="${k.id}" data-act="equip">착용</button>`
        : `<button type="button" data-skin="${k.id}" data-act="buy" ${save.coins >= k.price ? '' : 'disabled'}><span class="coin-icon"></span> ${k.price}</button>`;
      return `<div class="skin-card${on ? ' on' : ''}${k.stars ? ' galaxy' : ''}" style="--sb:${body};--sl:${limb};--sg:${k.glow || 'transparent'}">
        <span class="skin-swatch" data-thumb="${k.id}"><i></i></span><b>${k.name}</b><small>${k.desc || '원래 색'}</small>${btn}</div>`;
    }).join('');
    ui.panelBody.innerHTML = `
      <div class="evo-wallet"><span><span class="coin-icon"></span> 코인 <b>${save.coins.toLocaleString()}</b></span></div>
      <div class="evo-chips">${chips}</div>
      <p class="panel-note"><b>${h.name}</b>의 스킨 — 산 스킨은 이 캐릭터에서 언제든 바꿔 입을 수 있어요.</p>
      <div class="skin-grid">${cards}</div>
      <p class="panel-msg" id="panelMsg" aria-live="polite"></p>`;
    // 3D 미리보기 그림을 하나씩 채워 넣음 (화면이 멈추지 않게 나눠서)
    if (R3 && R3.skinThumb) {
      const slots = [...ui.panelBody.querySelectorAll('[data-thumb]')];
      const fill = () => {
        const el = slots.shift();
        if (!el || panelKind !== 'skin' || skinView !== h.id) return;
        const url = R3.skinThumb(h, el.dataset.thumb);
        if (url) { el.classList.add('has-thumb'); el.innerHTML = `<img alt="" src="${url}">`; }
        requestAnimationFrame(fill);
      };
      requestAnimationFrame(fill);
    }
  }
  // 아이폰은 브라우저 안에서 전체화면을 막아 둠: 홈 화면에 추가해서 여는 방법 안내
  function renderFullPanel() {
    ui.panelBody.innerHTML = `
      <p class="panel-note">아이폰은 인터넷 앱 안에서 전체화면을 켤 수 없어요. 게임을 <b>홈 화면에 추가</b>하면 주소창 없이 꽉 찬 화면으로 할 수 있어요.</p>
      <ol class="full-steps">
        ${Online.acc.uid ? `<li>지금 기록을 옮길 <b>이어하기 코드</b>를 먼저 복사하세요. 비밀번호 같은 거라 친구에게도 보여 주면 안 돼요.
          <div class="save-actions"><button type="button" data-act="transfer">이어하기 코드 복사</button></div>
          <p class="my-code" id="transferCode" hidden></p><p class="panel-msg" id="panelMsg" aria-live="polite"></p></li>` : ''}
        <li><b>공유 버튼</b>(네모에서 화살표가 위로 나온 모양)을 누르세요. 안 보이면 <b>⋯</b> 버튼을 먼저 누르세요.</li>
        <li><b>홈 화면에 추가</b>를 누르세요. ‘웹 앱으로 열기’가 보이면 켜 두세요.</li>
        <li>홈 화면에 생긴 <b>초이스 아레나</b> 아이콘으로 게임을 여세요.</li>
        ${Online.acc.uid ? '<li>첫 화면에서 <b>다른 기기에서 하던 기록이 있어요</b>를 누르고 코드를 붙여 넣으세요.</li>' : ''}
        <li>휴대폰을 <b>가로로</b> 돌리세요. 안 돌아가면 제어 센터에서 <b>세로 방향 고정</b>(자물쇠)을 끄세요.</li>
      </ol>`;
  }
  function renderPanel() {
    if (panelKind === 'skin') { ui.panelTitle.textContent = '스킨'; renderSkinPanel(); return; }
    if (panelKind === 'evo') { ui.panelTitle.textContent = '캐릭터 진화'; renderEvoPanel(); return; }
    if (panelKind === 'full') { ui.panelTitle.textContent = '가로 전체화면'; renderFullPanel(); return; }
    if (panelKind === 'pick') { ui.panelTitle.textContent = '무료 캐릭터 고르기'; renderPickPanel(); return; }
    if (panelKind === 'shop') { ui.panelTitle.textContent = '무료 상점'; renderShopPanel(); return; }
    if (panelKind === 'map') {
      ui.panelTitle.textContent = '맵 고르기';
      ui.panelBody.innerHTML = `<p class="panel-note">모든 모드에서 고른 맵으로 싸워요. 지형은 양쪽이 공평하도록 대칭이에요.</p>
        <div class="map-list">${MAPS.filter((m) => !m.hidden).map((m) => `<button type="button" class="map-card${m.id === mapId ? ' selected' : ''}" data-map="${m.id}" aria-pressed="${m.id === mapId}">
          <canvas width="200" height="152" aria-hidden="true"></canvas><b>${m.name}</b><span>${m.desc}</span></button>`).join('')}</div>`;
      for (const b of ui.panelBody.querySelectorAll('.map-card')) drawMapPreview(b.querySelector('canvas'), b.dataset.map);
      return;
    }
    if (panelKind === 'road') {
      ui.panelTitle.textContent = '트로피 로드';
      const total = totalTrophies(), best = save.best;
      const next = ROAD.find((r) => r.at > best);
      const rows = ROAD.filter((r) => r.at > 0).map((r) => {
        const h = heroById(r.hero), rr = rarityOf(h.rarity), got = best >= r.at || save.freePick === r.hero;
        const pct = got ? 100 : Math.min(100, (best / r.at) * 100);
        return `<li class="road-row${got ? ' got' : ''}" style="--hc:${h.color};--rc:${rr.color}">
          <span class="road-at">${r.at}</span>
          <span class="avatar sm">${h.name[0]}</span>
          <span class="road-info"><b>${h.name}</b> <span class="chip">${rr.name}</span>
            <span class="road-bar"><span style="width:${pct.toFixed(1)}%"></span></span></span>
          <span class="road-state">${got ? '해금됨' : `${r.at - best} 남음`}</span></li>`;
      }).join('');
      ui.panelBody.innerHTML = `
        <div class="road-summary">
          <div><span>현재 트로피</span><strong>${total}</strong></div>
          <div><span>최고 기록</span><strong>${best}</strong></div>
          <div><span>다음 보상</span><strong>${next ? `${heroById(next.hero).name} · ${next.at}` : '모두 해금!'}</strong></div>
        </div>
        <p class="panel-note">기본 캐릭터는 루나, 볼트, 미로이고, 처음에 한 명을 무료로 더 골라요. 해금은 최고 기록 기준이라 트로피를 잃어도 다시 잠기지 않아요.</p>
        ${(() => {
          const nextM = save.trophyRewardAt + TROPHY_STEP, list = [];
          for (let m = nextM; list.length < 4; m += TROPHY_STEP) list.push(m);
          return `<h2>트로피 보상</h2><p class="panel-note">최고 트로피가 ${TROPHY_STEP}씩 오를 때마다 코인과 SP를 받아요. 100 단위마다 3배 큰 보상!</p>
            <ol class="treward-list">${list.map((m) => { const r = trophyReward(m), pct = Math.min(100, (best / m) * 100);
              return `<li class="treward${r.big ? ' big' : ''}"><span class="road-at">${m}</span><span class="road-info"><b>${r.big ? '큰 보상 · ' : ''}<span class="coin-icon"></span> ${r.coin} · <span class="sp-icon">SP</span> ${r.sp}</b>
                <span class="road-bar"><span style="width:${pct.toFixed(1)}%"></span></span></span><span class="road-state">${m - best} 남음</span></li>`; }).join('')}</ol>
            <p class="panel-note">지금까지 받은 트로피 보상: ${save.trophyRewardAt / TROPHY_STEP}개</p>`;
        })()}
        <ol class="road-list">${rows}</ol>`;
      return;
    }
    if (panelKind === 'friends') { renderFriendsPanel(); return; }
    ui.panelTitle.textContent = '기록 · 저장';
    const teamGames = save.wins + save.losses + save.draws;
    const rate = teamGames ? Math.round((save.wins / teamGames) * 100) : 0;
    const stats = [
      ['총 트로피', totalTrophies()], ['최고 트로피', save.best], ['플레이', save.games],
      ['팀전 승/패/무', `${save.wins}/${save.losses}/${save.draws}`], ['팀전 승률', `${rate}%`],
      ['팀전 연승', `${save.streak}연승 (최고 ${save.bestStreak})`], ['총 처치', save.kills],
      ['아레나 최고 라운드', save.arenaBest ? `${save.arenaBest}/${MAX_ROUND}` : '-'], ['아레나 클리어', save.arenaClears],
      ['개인전 1위', `${save.ffaWins}회 / ${save.ffaGames}판`], ['최고 점수', save.bestScore.toLocaleString()],
    ];
    const heroes = HEROES.filter(isUnlocked).sort((a, b) => heroTrophies(b) - heroTrophies(a))
      .map((h) => `<li style="--hc:${h.color}"><span class="avatar sm">${h.name[0]}</span><span>${h.name}${titleTag(h)}</span><b>${heroTrophies(h)}</b></li>`).join('');
    ui.panelBody.innerHTML = `
      <div class="stat-grid">${stats.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>
      <h2>캐릭터별 트로피</h2>
      <ul class="hero-trophies">${heroes}</ul>
      <h2>저장</h2>
      <p class="panel-note" id="panelSave"></p>
      ${Online.acc.uid ? `<p class="panel-note">비밀번호를 정해 두면 다른 기기에서 내 이름과 비밀번호만 넣어도 이 계정으로 들어와요.</p>
      <div class="save-actions"><button type="button" data-act="password">${Online.hasPw ? '비밀번호 바꾸기' : '비밀번호 정하기'}</button></div>
      <p class="panel-note">비밀번호를 잊었을 때는 이어하기 코드로 들어올 수 있어요. 이 코드를 아는 사람은 내 계정을 쓸 수 있으니 친구에게도 알려주지 마세요.</p>
      <div class="save-actions"><button type="button" data-act="transfer">이어하기 코드 보기</button><button type="button" data-act="restore">다른 계정 이어하기</button></div>
      <p class="my-code" id="transferCode" hidden></p>` : ''}
      <p class="panel-note">기록은 게임이 끝날 때마다 자동 저장돼요. 다른 곳으로 옮기거나 보관하려면 백업 코드를 쓰세요.</p>
      <div class="save-actions">
        <button type="button" data-act="copy">백업 코드 복사</button>
        <button type="button" data-act="reset" class="danger">기록 초기화</button>
      </div>
      <label class="import-label" for="importCode">백업 코드 불러오기</label>
      <textarea id="importCode" rows="3" placeholder="복사해 둔 백업 코드를 붙여넣으세요" spellcheck="false" autocomplete="off"></textarea>
      <div class="save-actions"><button type="button" data-act="import">불러오기</button></div>
      <p class="panel-msg" id="panelMsg" aria-live="polite"></p>`;
    updateSaveStatus();
  }
  ui.panelBody.addEventListener('click', async (ev) => {
    const mb = ev.target.closest('button[data-map]');
    if (mb) {
      mapId = save.map = mb.dataset.map;
      Store.commit();
      closePanel();
      if (state === 'menu') { generateMap(Date.now() & 0xffff); setShowcase(currentHero()); }
      renderLobby();
      return;
    }
    const pk = ev.target.closest('button[data-pick]');
    if (pk) { selectPick(pk.dataset.pick); return; }
    if (ev.target.closest('#pickGo')) { takePick(); return; }
    const gift = ev.target.closest('button[data-gift]');
    if (gift) { Shop.call('daily', { pick: gift.dataset.gift }); renderPanel(); return; }
    const sh = ev.target.closest('button[data-skinhero]');
    if (sh) { skinView = sh.dataset.skinhero; renderPanel(); return; }
    const sb = ev.target.closest('button[data-skin]');
    if (sb) {
      const h = heroById(skinView), id = sb.dataset.skin, k = skinById(id);
      const ok = sb.dataset.act === 'buy' ? buySkin(h, id) : equipSkin(h, id);
      if (ok) {
        if (sb.dataset.act === 'buy') SFX.round();
        if (state === 'menu' && h === currentHero()) setShowcase(h);
        renderPanel(); renderLobby();
        const m = document.getElementById('panelMsg'); if (m) m.textContent = `${h.name}에게 ${k.name} 스킨을 ${sb.dataset.act === 'buy' ? '사서 입혔어요!' : '입혔어요.'}`;
      }
      return;
    }
    const hb = ev.target.closest('button[data-evohero]');
    if (hb) { evoView = hb.dataset.evohero; renderPanel(); return; }
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const msg = (t) => { const m = document.getElementById('panelMsg'); if (m) m.textContent = t; };
    const act = b.dataset.act;
    if (act === 'transfer') {
      const el = document.getElementById('transferCode');
      el.textContent = Online.transferCode(); el.hidden = false;
      el.scrollIntoView({ block: 'nearest' });
      copyText(el.textContent).then((ok) => msg(ok ? '이어하기 코드를 복사했어요. 나만 아는 곳에 보관하세요.' : '위 코드를 적어 두세요.'));
      return;
    }
    if (act === 'restore') { closePanel(); openNameDialog('restore'); return; }
    if (act === 'password') { closePanel(); openNameDialog('setpw'); return; }
    if (b.dataset.friend || act === 'copycode' || act === 'rename' || act === 'friendadd') { friendAction(b, msg); return; }
    if (act === 'evolve') {
      const h = heroById(evoView);
      if (h && evolve(h)) {
        SFX.round();
        if (state === 'menu' && h === currentHero()) setShowcase(h);
        renderPanel(); renderLobby();
        const lv = evoLevel(h), perk = evoPerks(h)[lv - 1];
        msg(`${h.name} ${lv}단계 진화 완료! 새 능력: ${perk.name}`);
        const head = ui.panelBody.querySelector('.evo-head'); if (head) head.classList.add('evolved');
      }
      return;
    }
    if (act === 'copy') {
      const code = encodeSave();
      try {
        await navigator.clipboard.writeText(code);
        msg('백업 코드를 복사했어요. 메모장 같은 곳에 보관하세요.');
      } catch (_) {
        const ta = document.getElementById('importCode');
        ta.value = code; ta.focus(); ta.select();
        msg('자동 복사가 막혀서 위 칸에 코드를 넣었어요. 직접 복사해 주세요.');
      }
    } else if (act === 'import') {
      const raw = document.getElementById('importCode').value.trim();
      if (!raw) { msg('백업 코드를 붙여넣어 주세요.'); return; }
      try {
        save = sanitizeSave(decodeSave(raw));
        Store.commit();
        applySave();
        renderPanel();
        msg(`불러왔어요! 총 트로피 ${totalTrophies()}`);
      } catch (_) { msg('코드가 올바르지 않아요. 전체를 빠짐없이 붙여넣었는지 확인해 주세요.'); }
    } else if (act === 'reset') {
      if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = '정말 초기화할까요? 한 번 더 누르기'; return; }
      const keepMuted = save.muted;
      save = freshSave();
      save.muted = keepMuted;
      Store.commit();
      applySave();
      renderPanel();
      msg('기록을 초기화했어요.');
    }
  });

  // ───── 이름 정하기 / 친구 ─────
  const copyText = (t) => (navigator.clipboard ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false));
  const nameUi = { overlay: $('nameOverlay'), form: $('nameForm'), input: $('nameInput'), msg: $('nameMsg'), go: $('nameGo'), swap: $('nameSwap'), title: $('nameTitle'), note: $('nameNote'), cancel: $('nameCancel') };
  // new: 이름 정하기, login: 그 이름의 비밀번호 넣기, restore: 이름이나 코드로 다른 계정 불러오기, setpw: 내 비밀번호 정하기
  const NAME_DIALOGS = {
    new: { title: '이름을 정해 주세요', note: '하던 계정이 있으면 그 이름을 넣으세요. 처음이면 한글·영어·숫자 2~10글자로 정하고, 진짜 이름은 쓰지 마세요.', hint: '게임에서 쓸 이름', max: 10, go: '시작하기', swap: '이어하기 코드가 있어요', to: 'restore' },
    login: { title: '비밀번호를 넣어 주세요', hint: '비밀번호', max: 20, go: '이어하기', swap: '내 계정이 아니에요. 새로 시작할래요' },
    restore: { title: '이어하기', note: '계정 이름을 넣어 주세요. 비밀번호가 없으면 다른 기기의 [기록 · 저장]에서 본 이어하기 코드를 넣으세요.', hint: '이름 또는 이어하기 코드', max: 40, go: '이어하기', swap: '새로 시작할래요', to: 'new' },
    setpw: { title: '비밀번호 정하기', note: '다른 기기에서도 이름과 비밀번호만 넣으면 이 계정으로 들어와요. 4~20글자로 정하고, 다른 곳에서 쓰는 비밀번호는 쓰지 마세요.', hint: '새 비밀번호', max: 20, go: '정하기' },
  };
  const PW_ASKED = 'choice-shooting-arena-pw-asked';
  let nameMode = 'new', loginName = '', replaceOk = '';
  function openNameDialog(kind) {
    const d = NAME_DIALOGS[kind], secret = kind === 'login' || kind === 'setpw';
    nameMode = kind; replaceOk = '';
    nameUi.title.textContent = d.title;
    nameUi.note.textContent = kind === 'login' ? `'${loginName}' 계정이 있어요. 비밀번호를 넣으면 하던 기록 그대로 이어져요.` : d.note;
    nameUi.input.value = ''; nameUi.input.type = secret ? 'password' : 'text';
    nameUi.input.maxLength = d.max;
    nameUi.input.placeholder = d.hint;
    nameUi.input.setAttribute('aria-label', d.hint);
    nameUi.go.textContent = d.go;
    nameUi.swap.textContent = d.swap || '';
    nameUi.swap.hidden = !d.swap || !Online.enabled || !!Online.acc.name;
    nameUi.cancel.hidden = !Online.acc.name;
    nameUi.cancel.textContent = kind === 'setpw' ? '나중에' : '취소';
    nameUi.msg.textContent = '';
    nameUi.overlay.hidden = false;
    if (!isTouch) nameUi.input.focus({ preventScroll: true });
  }
  // 비밀번호가 없는 계정이면 로비에서 한 번만 권함
  // 처음 시작할 때 무료 캐릭터를 고르게 함 (기기마다 한 번만 저절로 열고, 나중에는 캐릭터 선택 화면의 버튼으로)
  const PICK_ASKED = 'choice-shooting-arena-pick-asked';
  function suggestPick() {
    if (!Online.acc.name || state !== 'menu' || Net.role || Net.incoming || !pickable().length) return false;
    if (['nameOverlay', 'netOverlay', 'partyOverlay', 'panelOverlay', 'resultOverlay', 'menuOverlay'].some((id) => !$(id).hidden)) return false;
    try { if (localStorage.getItem(PICK_ASKED)) return false; localStorage.setItem(PICK_ASKED, '1'); } catch (_) { return false; }
    openPick();
    return true;
  }
  const suggest = () => { if (!suggestPick()) suggestPassword(); };
  function suggestPassword() {
    if (Online.hasPw !== false || !Online.acc.uid || !save.games || state !== 'menu' || Net.role || Net.incoming) return;
    if (['nameOverlay', 'netOverlay', 'partyOverlay', 'panelOverlay', 'resultOverlay'].some((id) => $(id) && !$(id).hidden)) return;
    try { if (localStorage.getItem(PW_ASKED)) return; localStorage.setItem(PW_ASKED, '1'); } catch (_) { return; }
    openNameDialog('setpw');
  }
  // 서버를 기다리지 않고 바로 시작 (계정은 뒤에서 만들어짐)
  function startNew(name) { Online.acc.name = name; Online.writeLocal(); Online.sync(); }
  const closeNameDialog = () => { nameUi.overlay.hidden = true; nameUi.input.blur(); nameUi.input.value = ''; renderProfile(); };
  nameUi.swap.addEventListener('click', () => {
    if (nameUi.go.disabled) return;
    if (nameMode === 'login') { startNew(loginName); closeNameDialog(); suggestPick(); } else openNameDialog(NAME_DIALOGS[nameMode].to);
  });
  nameUi.cancel.addEventListener('click', closeNameDialog);
  nameUi.form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (nameUi.go.disabled) return;
    const v = cleanInput(nameUi.input.value), kind = nameMode, named = NAME_RE.test(v);
    if ((kind === 'login' || (kind === 'restore' && !named)) && save.games > 0 && replaceOk !== v) {
      replaceOk = v;
      nameUi.msg.textContent = '지금 이 기기의 기록은 불러온 기록으로 바뀌어요. 계속하려면 한 번 더 누르세요.';
      return;
    }
    nameUi.go.disabled = true; nameUi.msg.textContent = '확인하는 중…';
    try {
      if (kind === 'setpw') await Online.setPassword(v);
      else if (kind === 'login') await Online.login(loginName, v);
      else if (kind === 'restore' && !named) await Online.restore(v);
      else {
        if (!named) throw new Error('bad_name');
        let login = false;
        try { if (Online.enabled) ({ login } = await Online.api('lookup', { name: v })); } catch (e) { if (kind === 'restore') throw e; }
        if (login) { loginName = v; openNameDialog('login'); nameUi.go.disabled = false; return; }
        if (kind === 'restore') throw new Error('no_login');
        startNew(v);
      }
      closeNameDialog();
      if (kind !== 'setpw') suggestPick();
      if (kind === 'setpw') toast('비밀번호를 정했어요. 이제 이름과 비밀번호로 어디서나 들어올 수 있어요.');
    } catch (e) { nameUi.msg.textContent = kind === 'setpw' && e.message === 'name_taken' ? '같은 이름에 먼저 비밀번호를 건 사람이 있어요. [친구]에서 이름을 바꾼 뒤 다시 해 주세요.' : Online.errorText(e); }
    nameUi.go.disabled = false;
  });
  function renderProfile() {
    $('profileName').textContent = Online.acc.name || '이름 없음';
    const badge = $('friendBadge');
    badge.hidden = !Online.requests; badge.textContent = Online.requests;
  }
  const seenText = (t) => {
    const m = Math.floor((Date.now() - t) / 60000);
    return m < 2 ? '접속 중' : m < 5 ? '방금 전 접속' : m < 60 ? `${m}분 전 접속` : m < 1440 ? `${Math.floor(m / 60)}시간 전 접속` : `${Math.floor(m / 1440)}일 전 접속`;
  };
  function renderFriendsPanel() {
    ui.panelTitle.textContent = '친구';
    const { name, uid } = Online.acc;
    ui.panelBody.innerHTML = `
      <h2>내 이름</h2>
      <div class="friend-form"><input id="renameInput" maxlength="10" autocomplete="off" aria-label="내 이름" /><button type="button" data-act="rename">바꾸기</button></div>
      ${uid ? `<h2>내 친구 코드</h2>
      <div class="friend-form"><p class="my-code">${uid}</p><button type="button" data-act="copycode">복사</button></div>
      <p class="panel-note">친구에게 이 코드를 알려주면 나를 추가할 수 있어요.</p>
      <h2>친구 추가</h2>
      <div class="friend-form"><input id="friendInput" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="친구 코드 8글자" aria-label="친구 코드" /><button type="button" data-act="friendadd">추가</button></div>`
    : '<p class="panel-note">서버에 연결되면 친구 코드가 생기고 친구를 추가할 수 있어요.</p>'}
      <p class="panel-msg" id="panelMsg" aria-live="polite"></p>
      <div id="friendLists"></div>`;
    document.getElementById('renameInput').value = name;
    if (!uid) return;
    document.getElementById('friendLists').innerHTML = '<p class="panel-note">친구 목록 불러오는 중…</p>';
    Online.api('friends').then(renderFriendLists, (e) => {
      const el = document.getElementById('friendLists');
      if (el) { el.innerHTML = '<p class="panel-note"></p>'; el.firstChild.textContent = Online.errorText(e); }
    });
  }
  function personRow(p, buttons) {
    const hero = heroById(p.hero) || HEROES[0], li = document.createElement('li');
    li.style.setProperty('--hc', hero.color);
    const av = document.createElement('span'); av.className = 'avatar sm'; av.textContent = hero.name[0];
    const info = document.createElement('span'); info.className = 'friend-info';
    const nm = document.createElement('b'); nm.textContent = p.name;
    const sub = document.createElement('small'); sub.textContent = `트로피 ${p.trophies.toLocaleString()} · ${seenText(p.seen)}`;
    info.append(nm, sub); li.append(av, info);
    for (const [act, label] of buttons) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.act = act; b.dataset.friend = p.code; b.dataset.name = p.name; b.textContent = label;
      b.setAttribute('aria-label', `${p.name} ${label}`);
      if (act === 'remove' || act === 'reject') b.className = 'quiet';
      li.appendChild(b);
    }
    return li;
  }
  function renderFriendLists({ friends, requests }) {
    Online.requests = requests.length; renderProfile();
    const box = document.getElementById('friendLists');
    if (!box) return;
    box.textContent = '';
    const section = (title, people, buttons) => {
      const h = document.createElement('h2'); h.textContent = `${title} ${people.length}`; box.appendChild(h);
      const ul = document.createElement('ul'); ul.className = 'friend-list'; box.appendChild(ul);
      for (const p of people) ul.appendChild(personRow(p, buttons));
    };
    if (requests.length) section('받은 친구 요청', requests, [['accept', '수락'], ['reject', '거절']]);
    section('내 친구', friends, [['play', '같이 하기'], ['remove', '삭제']]);
    if (!friends.length) { const p = document.createElement('p'); p.className = 'panel-note'; p.textContent = '아직 친구가 없어요. 친구 코드로 추가해 보세요!'; box.appendChild(p); }
  }
  async function friendAction(b, msg) {
    const act = b.dataset.act;
    if (act === 'copycode') { msg(await copyText(Online.acc.uid) ? '친구 코드를 복사했어요.' : '코드를 직접 적어 주세요.'); return; }
    if (act === 'play') { Net.sendInvite({ code: b.dataset.friend, name: b.dataset.name }); return; }
    if (act === 'remove' && b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = '정말 삭제?'; return; }
    b.disabled = true;
    try {
      if (act === 'rename') {
        await Online.rename(cleanInput(document.getElementById('renameInput').value));
        msg('이름을 바꿨어요.');
      } else if (act === 'friendadd') {
        const input = document.getElementById('friendInput');
        const r = await Online.api('add', { code: input.value });
        input.value = ''; renderFriendLists(r);
        msg(r.accepted ? '친구가 되었어요!' : '친구 요청을 보냈어요. 상대가 수락하면 친구가 돼요.');
      } else {
        renderFriendLists(await Online.api(act, { code: b.dataset.friend }));
        msg({ accept: '친구가 되었어요!', reject: '요청을 거절했어요.', remove: '친구를 삭제했어요.' }[act]);
      }
    } catch (e) { msg(Online.errorText(e)); }
    b.disabled = false;
  }
  ui.panelBody.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.isComposing) return;
    if (ev.target.id === 'renameInput' || ev.target.id === 'friendInput') ev.target.nextElementSibling.click();
  });
  // ───── + 버튼: 이름으로 친구 부르기 ─────
  const party = { slot: $('partySlot'), add: $('partyAdd'), tag: $('partyTag'), name: $('partyName'), title: $('partyTitleTag'), leave: $('partyLeave'), tabs: $('partyTabs'),
    overlay: $('partyOverlay'), form: $('partyForm'), input: $('partyInput'), msg: $('partyMsg'), list: $('partyList'), go: $('partyGo') };
  function closePopups() { for (const el of [party.overlay, nameUi.overlay, ui.panel, ui.menu]) el.hidden = true; }
  const showPeople = (people) => party.list.replaceChildren(...people.map((p) => personRow(p, [p.friend === false ? ['ask', '친구 요청'] : ['call', '부르기']])));
  function callFriend(p) { party.overlay.hidden = true; Net.sendInvite({ code: p.code, name: p.name }); }
  async function openParty() {
    if (!Online.acc.name) { openNameDialog('new'); return; }
    party.input.value = ''; party.list.replaceChildren(); party.overlay.hidden = false;
    party.msg.textContent = Online.acc.uid ? '' : '아직 서버에 연결되지 않았어요. 잠시 뒤에 다시 해 주세요.';
    if (!FS.active() || !App.ios()) party.input.focus({ preventScroll: true }); // 누른 순간에 선택해야 화면 키보드가 바로 뜸
    if (!Online.acc.uid) return;
    try {
      const { friends } = await Online.api('friends');
      if (!party.input.value && !party.list.childElementCount) showPeople(friends);
    } catch (e) { party.msg.textContent = Online.errorText(e); }
  }
  party.form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (party.go.disabled) return;
    const name = cleanInput(party.input.value);
    party.go.disabled = true; party.msg.textContent = '찾는 중…';
    try {
      const { people } = await Online.api('find', { name });
      party.msg.textContent = !people.length ? `‘${name}’님을 찾지 못했어요. 친구가 이 게임에서 정한 이름을 똑같이 써 주세요.`
        : people[0].friend ? '같은 이름의 친구가 여럿이에요. 골라 주세요.'
        : '아직 친구가 아니에요. 친구 요청을 보내고, 수락하면 다시 불러 주세요.';
      if (people.length === 1 && people[0].friend) callFriend(people[0]); else showPeople(people);
    } catch (e) { party.msg.textContent = Online.errorText(e); }
    party.go.disabled = false;
  });
  party.list.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const p = { code: b.dataset.friend, name: b.dataset.name };
    if (b.dataset.act === 'call') { callFriend(p); return; }
    b.disabled = true;
    try {
      const r = await Online.api('add', { code: p.code });
      Online.requests = r.requests.length; renderProfile();
      if (r.accepted) callFriend(p);
      else { b.textContent = '보냈어요'; party.msg.textContent = `${p.name}님에게 친구 요청을 보냈어요. 친구가 [친구] 버튼에서 수락하면 다시 불러 주세요.`; }
    } catch (e) { b.disabled = false; party.msg.textContent = Online.errorText(e); }
  });
  party.add.addEventListener('click', openParty);
  $('partyClose').addEventListener('click', () => { party.overlay.hidden = true; });
  party.leave.addEventListener('click', () => Net.leave());
  party.tabs.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-kind]');
    if (b && Net.host) { Net.setup(b.dataset.kind); renderLobby(); }
  });
  $('friendButton').addEventListener('click', () => openPanel('friends'));
  $('profilePill').addEventListener('click', () => openPanel('friends'));
  // 화면을 떠날 때 바로 저장, 돌아오면 다른 기기에서 한 기록 확인
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (Online.acc.dirty) Online.sync(false, true); } else if (state === 'menu') Online.sync(true);
  });
  addEventListener('online', () => Online.sync(true));

  function togglePause(force) {
    if (state !== 'playing') return;
    if (Net.ready) { if (typeof force !== 'boolean') Net.askLeave(); return; }
    paused = typeof force === 'boolean' ? force : !paused;
    ui.pause.textContent = paused ? '▶' : 'II';
    Music.duck(paused);
  }

  // ───────────────────────── 입력 ─────────────────────────
  const keys = new Set();
  const mouse = { sx: 0, sy: 0, down: false, active: false };
  const touches = new Map();
  let isTouch = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  const screenToWorld = (sx, sy) => R3 ? R3.screenToGround(sx, sy) : ({ x: (sx - view.w / 2) / cam.zoom + cam.x, y: (sy - view.h / 2) / cam.zoom + cam.y });
  const superButton = () => ({ x: view.w - 78 - view.safe.r, y: view.h - 150 - view.safe.b, r: 42 });
  const techButton = () => ({ x: view.w - 176 - view.safe.r, y: view.h - 84 - view.safe.b, r: 34 });
  const evoButton = () => ({ x: view.w - 182 - view.safe.r, y: view.h - 176 - view.safe.b, r: 30 });
  const awButton = () => ({ x: view.w - 182 - view.safe.r, y: view.h - 246 - view.safe.b, r: 30 });

  function playerInput() {
    let mx = 0, my = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    for (const t of touches.values()) {
      if (t.kind !== 'move') continue;
      const dx = t.x - t.ox, dy = t.y - t.oy, len = Math.hypot(dx, dy);
      if (len > 8) { const k = Math.min(1, len / 60); mx = (dx / len) * k; my = (dy / len) * k; }
    }
    if (mouse.active && !isTouch) {
      const w = screenToWorld(mouse.sx, mouse.sy);
      player.aim = Math.atan2(w.y - player.y, w.x - player.x);
      if (mouse.down) tryAttack(player, player.aim, Math.hypot(w.x - player.x, w.y - player.y));
    }
    if (keys.has('KeyJ')) { const { ang, d } = keyAim(player.hero.atk.range); player.aim = ang; tryAttack(player, ang, d); }
    for (const t of touches.values()) {
      if (t.kind === 'move') continue;
      const dx = t.x - t.ox, dy = t.y - t.oy;
      if (Math.hypot(dx, dy) > 18) player.aim = Math.atan2(dy, dx);
    }
    return [mx, my];
  }

  function mouseAimDist() {
    const w = screenToWorld(mouse.sx, mouse.sy);
    return Math.hypot(w.x - player.x, w.y - player.y);
  }

  const canControl = () => state === 'playing' && !paused && player && player.alive;

  // 패드 키보드나 한글 입력 상태에서는 code가 비어 있을 수 있어 글자(ㅈㅁㄴㅇ 등)로도 알아봄
  const KEY_CHARS = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', q: 'KeyQ', f: 'KeyF', r: 'KeyR', t: 'KeyT', e: 'KeyE', p: 'KeyP', j: 'KeyJ', ' ': 'Space',
    ㅈ: 'KeyW', ㅁ: 'KeyA', ㄴ: 'KeyS', ㅇ: 'KeyD', ㅂ: 'KeyQ', ㄹ: 'KeyF', ㄱ: 'KeyR', ㅅ: 'KeyT', ㄷ: 'KeyE', ㅔ: 'KeyP', ㅓ: 'KeyJ',
    ㅉ: 'KeyW', ㅃ: 'KeyQ', ㄲ: 'KeyR', ㅆ: 'KeyT', ㄸ: 'KeyE', ㅖ: 'KeyP' };
  const keyOf = (ev) => (ev.code && ev.code !== 'Unidentified' ? ev.code : KEY_CHARS[String(ev.key).toLowerCase()] || String(ev.key));
  // 마우스로 겨누는 중이면 그 방향, 아니면(패드 + 키보드) 가까운 적을 자동 조준
  const keyAim = (range) => (mouse.active && !isTouch ? { ang: player.aim, d: mouseAimDist() } : autoAim(range));

  addEventListener('keydown', (ev) => {
    const field = ev.target.closest && ev.target.closest('input, textarea');
    if (field && field.offsetParent) return; // 닫힌 창의 입력칸에 커서가 남아 있으면 무시
    const code = keyOf(ev);
    keys.add(code);
    if (code === 'Escape' && state === 'menu') {
      if (!ui.panel.hidden) closePanel(); else if (!ui.menu.hidden) closePicker();
      return;
    }
    if (state === 'playing' && (code === 'Space' || code.startsWith('Arrow'))) ev.preventDefault();
    if (code === 'KeyP' || code === 'Escape') { if (!ev.repeat) togglePause(); }
    if (!canControl()) return;
    if (code === 'KeyQ' || code === 'KeyF') tryTech(player, keyAim(260).ang);
    if (code === 'KeyR') tryEvo(player, keyAim(260).ang);
    if (code === 'KeyT') tryAwaken(player, keyAim(260).ang);
    if (code === 'Space' || code === 'KeyE') { const { ang, d } = keyAim(600); trySuper(player, ang, d); }
  });
  addEventListener('keyup', (ev) => keys.delete(keyOf(ev)));
  addEventListener('blur', () => { keys.clear(); mouse.down = false; togglePause(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { keys.clear(); mouse.down = false; touches.clear(); togglePause(true); }
  });
  // iOS 핀치 줌/더블탭 확대 방지
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (ev) => ev.preventDefault());
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (ev) => {
    const t = Date.now();
    if (t - lastTouchEnd < 320 && ev.target === canvas) ev.preventDefault();
    lastTouchEnd = t;
  }, { passive: false });

  // 패드에 연결한 마우스·트랙패드도 마우스로 씀 (손가락으로 만지면 다시 터치 조작)
  for (const t of ['pointermove', 'pointerdown']) canvas.addEventListener(t, (ev) => { if (ev.pointerType === 'mouse') isTouch = false; });
  canvas.addEventListener('mousemove', (ev) => { mouse.sx = ev.clientX; mouse.sy = ev.clientY; mouse.active = true; });
  canvas.addEventListener('mousedown', (ev) => {
    if (isTouch) return;
    mouse.sx = ev.clientX; mouse.sy = ev.clientY; mouse.active = true;
    if (ev.button === 0) mouse.down = true;
    if (ev.button === 1 && canControl()) { ev.preventDefault(); tryTech(player, player.aim); }
    if (ev.button === 2 && canControl()) {
      const w = screenToWorld(mouse.sx, mouse.sy);
      trySuper(player, Math.atan2(w.y - player.y, w.x - player.x), mouseAimDist());
    }
  });
  addEventListener('mouseup', (ev) => { if (ev.button === 0) mouse.down = false; });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  function autoAim(range) {
    const t = player && nearestEnemy(player, range * 1.2);
    if (!t) return { ang: player.aim, d: range * 0.8 };
    return { ang: Math.atan2(t.y - player.y, t.x - player.x), d: dist(player, t) };
  }

  canvas.addEventListener('touchstart', (ev) => {
    ev.preventDefault();
    isTouch = true;
    for (const t of ev.changedTouches) {
      const x = t.clientX, y = t.clientY, sb = superButton();
      let kind = x < view.w / 2 ? 'move' : 'aim';
      const superReady = player && player.charge >= 1;
      if (superReady && Math.hypot(x - sb.x, y - sb.y) < sb.r + 18) kind = 'super';
      const tb = techButton();
      if (kind !== 'super' && player && player.techCd <= 0 && Math.hypot(x - tb.x, y - tb.y) < tb.r + 16) kind = 'tech';
      const eb = evoButton();
      if (kind === 'aim' && player && player.evoSkill && Math.hypot(x - eb.x, y - eb.y) < eb.r + 12) kind = player.evoCd <= 0 ? 'evo' : 'none';
      const ab = awButton();
      if (kind === 'aim' && player && player.awakenSkill && Math.hypot(x - ab.x, y - ab.y) < ab.r + 12) kind = player.awCd <= 0 ? 'awaken' : 'none';
      touches.set(t.identifier, { kind, ox: x, oy: y, x, y });
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (ev) => {
    ev.preventDefault();
    for (const t of ev.changedTouches) {
      const s = touches.get(t.identifier);
      if (s) { s.x = t.clientX; s.y = t.clientY; }
    }
  }, { passive: false });
  const touchEnd = (ev) => {
    ev.preventDefault();
    for (const t of ev.changedTouches) {
      const s = touches.get(t.identifier);
      touches.delete(t.identifier);
      if (!s || s.kind === 'move' || s.kind === 'none' || !canControl()) continue;
      const dx = s.x - s.ox, dy = s.y - s.oy, len = Math.hypot(dx, dy);
      const range = s.kind === 'super' ? 600 : s.kind === 'tech' || s.kind === 'evo' || s.kind === 'awaken' ? 260 : player.hero.atk.range;
      let ang, d;
      if (len > 18) { ang = Math.atan2(dy, dx); d = range * Math.min(1, len / 90); }
      else ({ ang, d } = autoAim(range));
      if (s.kind === 'super') trySuper(player, ang, d);
      else if (s.kind === 'tech') tryTech(player, ang);
      else if (s.kind === 'evo') tryEvo(player, ang);
      else if (s.kind === 'awaken') tryAwaken(player, ang);
      else tryAttack(player, ang, d);
    }
  };
  canvas.addEventListener('touchend', touchEnd, { passive: false });
  canvas.addEventListener('touchcancel', touchEnd, { passive: false });

  ui.pause.addEventListener('click', () => { ui.pause.blur(); togglePause(); });
  ui.sound.addEventListener('click', () => {
    muted = !muted;
    ui.sound.textContent = muted ? '음소거' : '소리';
    save.muted = muted;
    Store.commit();
    Music.refresh();
  });
  ui.restart.addEventListener('click', () => { showLobby(); Online.sync(true); });
  ui.playButton.addEventListener('click', () => { if (!Net.ready) startGame(currentHero()); else if (Net.host) Net.startMatch(); });
  ui.plate.addEventListener('click', openPicker);
  ui.menuClose.addEventListener('click', closePicker);
  ui.roadButton.addEventListener('click', () => openPanel('road'));
  ui.trophyPill.addEventListener('click', () => openPanel('road'));
  ui.evoButton.addEventListener('click', () => { evoView = currentHero().id; openPanel('evo'); });
  $('skinButton').addEventListener('click', () => { skinView = currentHero().id; openPanel('skin'); });
  $('walletPill').addEventListener('click', () => { evoView = currentHero().id; openPanel('evo'); });
  $('shopButton').addEventListener('click', () => Shop.open());
  $('pickButton').addEventListener('click', () => { ui.menu.hidden = true; openPick(); });
  ui.mapButton.addEventListener('click', () => openPanel('map'));
  ui.recordButton.addEventListener('click', () => openPanel('record'));
  ui.panelClose.addEventListener('click', closePanel);

  // ───────────────────────── 메뉴 ─────────────────────────
  function renderTabs() {
    ui.tabs.innerHTML = '';
    const all = [{ id: 'all', name: '전체', color: '#e2e8f0' }, ...RARITIES];
    for (const r of all) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = r.name;
      b.style.setProperty('--c', r.color);
      b.classList.toggle('active', r.id === selectedRarity);
      b.addEventListener('click', () => { selectedRarity = r.id; renderTabs(); renderGrid(); });
      ui.tabs.appendChild(b);
    }
  }

  function renderGrid() {
    $('pickButton').hidden = !pickable().length;
    const q = ui.search.value.trim().toLowerCase();
    const list = HEROES.filter((h) => {
      if (selectedRarity !== 'all' && h.rarity !== selectedRarity) return false;
      if (!q) return true;
      const hay = [h.name, rarityOf(h.rarity).name, h.tags, h.sup.name, h.sup.desc, TECHS[h.tech].name].join(' ').toLowerCase();
      return hay.includes(q);
    });
    ui.count.textContent = `${list.length}/${HEROES.length}`;
    ui.grid.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = '검색 결과가 없습니다.';
      ui.grid.appendChild(empty);
      return;
    }
    for (const h of list) {
      const r = rarityOf(h.rarity);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.style.setProperty('--rc', r.color);
      card.style.setProperty('--hc', h.color);
      const dps = h.atk.dmg * h.atk.count;
      const locked = !isUnlocked(h), T = TECHS[h.tech];
      card.classList.toggle('locked', locked);
      card.classList.toggle('selected', h.id === save.hero && !locked);
      card.setAttribute('aria-disabled', String(locked));
      card.innerHTML = `
        <span class="avatar">${h.name[0]}</span>
        <span class="card-name">${h.name}<span class="chip">${r.name}</span>${titleTag(h)}<span class="card-trophy">트로피 ${heroTrophies(h)}</span>${evoLevel(h) > 1 ? `<span class="card-evo">진화 ${evoLevel(h)}단계</span>` : ''}</span>
        <span class="card-tags">${h.tags}</span>
        <span class="card-stats">체력 ${h.hp.toLocaleString()} · 피해 ${dps.toLocaleString()} · 사거리 ${h.atk.range}</span>
        ${h.atk.combo ? `<span class="card-combo">▶ 연속 공격 — ${h.atk.combo.map((c, i) => `${i + 1}타 ${c}`).join(' → ')}</span>` : ''}
        <span class="card-super">★ ${h.sup.name} — ${h.sup.desc}</span>
        <span class="card-tech">◆ 체술 ${T.name} — ${T.desc}</span>
        ${locked ? `<span class="lock-badge">총 트로피 ${unlockAt(h.id)} 달성 시 해금</span>` : ''}`;
      card.addEventListener('click', () => {
        if (locked) {
          card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
          return;
        }
        save.hero = h.id;
        Store.commit();
        closePicker();
        renderLobby();
      });
      ui.grid.appendChild(card);
    }
  }
  ui.roundLabel = ui.round.previousElementSibling;
  ui.botsLabel = ui.bots.previousElementSibling;
  ui.modeTabs.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-mode]');
    if (!b) return;
    mode = b.dataset.mode;
    save.mode = mode;
    Store.commit();
    if (state === 'menu') generateMap(Date.now() & 0xffff);
    renderLobby();
  });
  ui.search.addEventListener('input', renderGrid);
  ui.search.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { const first = ui.grid.querySelector('.card'); if (first) first.click(); }
  });

  // ───────────────────────── 렌더링 ─────────────────────────
  function resize() {
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = innerWidth; view.h = innerHeight;
    const cs = getComputedStyle(document.documentElement);
    for (const k of ['t', 'r', 'b', 'l']) view.safe[k] = parseFloat(cs.getPropertyValue('--safe-' + k)) || 0;
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    if (typeof R3 !== 'undefined' && R3) R3.resize();
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 150));
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);

  // 잠깐 뜨는 안내 문구
  function toast(msg) {
    let el = document.getElementById('netToast');
    if (!el) { el = document.createElement('div'); el.id = 'netToast'; el.className = 'net-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200);
  }
  // ───── 휴대폰 전체화면: 한 번 켜지면 계속 유지, 화면을 3번 연속 누르면 꺼짐 ─────
  // 브라우저는 화면을 누르는 동작이 있어야 전체화면을 허락함: 막히면 다음 터치 때 바로 다시 켬
  const FS = {
    optOut: false, taps: [], forced: false, // forced: '가로 전체화면' 버튼을 누르면 세로로 들고 있어도 가로로 돌림
    supported: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
    phone: () => isTouch || (window.matchMedia && matchMedia('(pointer: coarse)').matches),
    landscape: () => window.matchMedia ? matchMedia('(orientation: landscape)').matches : innerWidth > innerHeight,
    active: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
    // 글자를 쓰는 창이 열려 있으면 전체화면을 다시 켜지 않음: 패드에서는 전체화면이 켜지는 순간 화면 키보드가 닫힘
    typing: () => [...document.querySelectorAll('input, textarea')].some((el) => el.offsetParent),
    want() { return this.phone() && this.supported() && !this.active() && !this.optOut && !this.typing(); },
    enter() {
      if (!this.want()) return;
      const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!f) return;
      try {
        const r = f.call(el, { navigationUI: 'hide' });
        if (r && r.then) r.then(() => this.lock(), () => {});
        else setTimeout(() => this.lock(), 300);
      } catch (_) { /* 다음 터치 때 다시 */ }
    },
    lock() {
      if (!this.active() || !(this.forced || this.landscape())) return;
      const fail = () => { if (this.forced && !this.landscape()) toast('휴대폰을 가로로 돌려 주세요 · 안 돌아가면 자동 회전을 켜 주세요'); };
      try { screen.orientation.lock('landscape').catch(fail); } catch (_) { fail(); }
    },
    // 로비의 '가로 전체화면' 버튼
    press() {
      if (!this.supported()) { openPanel('full'); return; }
      this.forced = true; this.optOut = false; this.taps.length = 0;
      if (this.active()) this.lock(); else this.enter();
    },
    refresh() {
      $('fullButton').hidden = !this.phone() || App.standalone() || App.hosted() || (this.active() && this.landscape());
    },
    exit() {
      if (!this.active()) return;
      const f = document.exitFullscreen || document.webkitExitFullscreen;
      try { const r = f && f.call(document); if (r && r.catch) r.catch(() => {}); } catch (_) { /* 무시 */ }
    },
    // 3번 연속 누르기: 각 누름 사이 0.45초 안, 같은 자리 근처. 게임 중에는 조작과 겹치지 않게 화면 맨 위쪽만 셈
    tap(ev) {
      if (!this.phone() || !this.supported() || this.typing()) return false;
      if (state === 'playing' && ev.clientY > innerHeight * 0.16) { this.taps.length = 0; return false; }
      const t = performance.now(), last = this.taps[this.taps.length - 1];
      if (last && (t - last.t > 450 || Math.hypot(ev.clientX - last.x, ev.clientY - last.y) > 90)) this.taps.length = 0;
      this.taps.push({ t, x: ev.clientX, y: ev.clientY });
      if (this.taps.length < 3) return false;
      this.taps.length = 0;
      if (this.optOut) { this.optOut = false; this.enter(); toast('전체화면을 다시 켰어요'); }
      else { this.optOut = true; this.forced = false; this.exit(); toast('전체화면을 껐어요 · 3번 연속 누르면 다시 켜져요'); }
      return true;
    },
  };
  if (window.matchMedia) {
    const mq = matchMedia('(orientation: landscape)');
    const onTurn = () => { FS.enter(); FS.refresh(); setTimeout(() => { if (FS.want()) toast('화면을 한 번 누르면 전체화면이 돼요'); }, 400); };
    if (mq.addEventListener) mq.addEventListener('change', onTurn); else if (mq.addListener) mq.addListener(onTurn);
  }
  // 3번 누르기가 아닌 다른 이유(뒤로 가기, 알림 등)로 꺼지면 곧바로 다시 켬
  for (const evn of ['fullscreenchange', 'webkitfullscreenchange']) {
    document.addEventListener(evn, () => {
      if (!FS.active() && !FS.optOut && FS.phone()) {
        FS.enter();
        setTimeout(() => { if (FS.want()) toast('화면을 한 번 누르면 다시 전체화면이 돼요 · 끄려면 3번 연속 누르기'); }, 300);
      }
      setTimeout(resize, 120);
      FS.refresh();
    });
  }
  document.addEventListener('pointerup', (ev) => { if (!FS.tap(ev)) FS.enter(); }, { capture: true, passive: true });
  document.addEventListener('touchend', () => FS.enter(), { capture: true, passive: true });
  // 아이패드는 전체화면에서 화면 키보드를 못 쓰므로, 글자를 쓰는 창이 열리면 미리 전체화면에서 나옴 (창을 닫고 화면을 누르면 다시 켜짐)
  // 캐릭터 검색이나 기록 코드처럼 안 쓸 수도 있는 칸은 그 칸을 직접 눌렀을 때만 나옴
  document.addEventListener('click', (ev) => {
    if (!App.ios() || !FS.active()) return;
    const names = [...document.querySelectorAll('#nameInput, #partyInput, #friendInput, #renameInput')];
    if (names.some((el) => el.offsetParent) || ev.target.closest('input, textarea')) FS.exit();
  });
  // 키보드 때문에 밀려 올라간 화면을 제자리로
  document.addEventListener('focusout', () => setTimeout(() => {
    if (!(document.activeElement && document.activeElement.matches('input, textarea'))) scrollTo(0, 0);
  }, 60));

  // ───── 앱으로 설치 (홈 화면 아이콘 · 오프라인) ─────
  const App = {
    prompt: null,
    standalone: () => (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone === true,
    ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    // claude.ai 아티팩트 화면(다른 페이지 안)에서는 설치를 안 보여 줌
    hosted: () => { try { return window.top !== window.self || !/^https?:$/.test(location.protocol); } catch (_) { return true; } },
    refresh() {
      const b = document.getElementById('installButton');
      if (!b) return;
      b.hidden = this.standalone() || this.hosted() || !(this.prompt || (this.ios() && FS.supported())); // 아이폰은 '가로 전체화면' 버튼이 설치 방법을 알려 줌
      FS.refresh();
    },
  };
  if (!App.hosted() && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); App.prompt = ev; App.refresh(); });
  addEventListener('appinstalled', () => { App.prompt = null; App.refresh(); toast('앱이 설치됐어요! 홈 화면의 아이콘으로 켜 보세요'); });
  $('fullButton').addEventListener('click', () => FS.press());
  $('installButton').addEventListener('click', async () => {
    if (App.prompt) {
      const pr = App.prompt; App.prompt = null;
      try { pr.prompt(); await pr.userChoice; } catch (_) { /* 취소 */ }
      App.refresh();
    } else if (App.ios()) {
      toast('사파리 아래쪽 공유 버튼(□↑) → "홈 화면에 추가"를 누르세요');
    }
  });
  App.refresh();

  function updateCamera(dt) {
    cam.zoom = clamp(Math.sqrt(view.w * view.h) / 900, 0.6, 1.15);
    const target = player || showcase || { x: WORLD.w / 2 + Math.sin(now * 0.2) * 300, y: WORLD.h / 2 };
    const halfW = view.w / 2 / cam.zoom, halfH = view.h / 2 / cam.zoom;
    const tx = WORLD.w > halfW * 2 ? clamp(target.x, halfW - 60, WORLD.w - halfW + 60) : WORLD.w / 2;
    const ty = WORLD.h > halfH * 2 ? clamp(target.y, halfH - 60, WORLD.h - halfH + 60) : WORLD.h / 2;
    const k = 1 - Math.pow(0.0001, dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  }

  function drawWorld() {
    const th = currentMap().theme;
    ctx.fillStyle = th.outer;
    ctx.fillRect(-40, -40, WORLD.w + 80, WORLD.h + 80);
    for (let y = 0; y < WORLD.h; y += CELL) {
      for (let x = 0; x < WORLD.w; x += CELL) {
        ctx.fillStyle = ((x + y) / CELL) % 2 ? th.floorA : th.floorB;
        ctx.fillRect(x, y, CELL, CELL);
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 14]);
    ctx.beginPath(); ctx.moveTo(0, WORLD.h / 2); ctx.lineTo(WORLD.w, WORLD.h / 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(WORLD.w / 2, WORLD.h / 2, 120, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = th.fence;
    ctx.strokeRect(-4, -4, WORLD.w + 8, WORLD.h + 8);
    if (mode === 'zone' && state === 'playing') {
      ctx.fillStyle = zoneColor(); ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.arc(ZONE.x, ZONE.y, ZONE.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = zoneColor(); ctx.lineWidth = 5; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawBushes() {
    for (const b of bushes) {
      const bc = currentMap().theme.bush;
      ctx.fillStyle = bc; ctx.globalAlpha = 0.8;
      roundRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 18); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = bc;
      for (let y = b.y + 20; y < b.y + b.h; y += 40) {
        for (let x = b.x + 20; x < b.x + b.w; x += 40) {
          ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  function drawWalls() {
    for (const w of walls) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(w.x + 8, w.y + 10, w.w, w.h);
      const th = currentMap().theme;
      ctx.fillStyle = th.wallSide;
      ctx.fillRect(w.x, w.y + 12, w.w, w.h - 12);
      ctx.fillStyle = th.wallTop;
      roundRect(w.x, w.y, w.w, w.h - 14, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let x = w.x + CELL; x < w.x + w.w; x += CELL) { ctx.beginPath(); ctx.moveTo(x, w.y + 4); ctx.lineTo(x, w.y + w.h - 18); ctx.stroke(); }
      for (let y = w.y + CELL; y < w.y + w.h; y += CELL) { ctx.beginPath(); ctx.moveTo(w.x + 4, y - 7); ctx.lineTo(w.x + w.w - 4, y - 7); ctx.stroke(); }
    }
  }

  function drawAimGuide() {
    if (!player || !player.alive || state !== 'playing') return;
    const atk = player.hero.atk;
    let aiming = !isTouch && mouse.active;
    let superAim = false, aimDist = aiming ? mouseAimDist() : atk.range;
    for (const t of touches.values()) {
      if (t.kind === 'move') continue;
      const len = Math.hypot(t.x - t.ox, t.y - t.oy);
      if (len > 18) { aiming = true; superAim = t.kind === 'super'; aimDist = (superAim ? 600 : atk.range) * Math.min(1, len / 90); }
    }
    if (!aiming) return;
    const a = player.aim;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = superAim ? 'rgba(253,224,71,0.18)' : 'rgba(255,255,255,0.12)';
    if ((atk.lob && !superAim) || (superAim && ['bomb', 'storm', 'solar'].includes(player.hero.sup.type))) {
      const d = clamp(aimDist, 60, superAim ? 620 : atk.range);
      const rr = superAim ? (player.hero.sup.radius || 120) : atk.lob;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); ctx.stroke();
    } else {
      const range = atk.range * (superAim ? 1.2 : 1), sp = Math.max(atk.spread || 0, 0.06) / 2 + 0.03;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, range, a - sp, a + sp); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawEntity(e) {
    let alpha = 1;
    if (e.cloakT > 0) { if (e.team !== 0 && player && !canSee(player, e)) return; alpha = 0.35; }
    if (e.inBush) {
      if (e.team === 0) alpha = 0.55;
      else if (player && !canSee(player, e)) return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(e.x, e.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, e.r * 0.8, e.r, e.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();

    if (e.isTurret) {
      ctx.fillStyle = '#334155'; ctx.strokeStyle = TEAM_COLOR[e.team]; ctx.lineWidth = 4;
      roundRect(-e.r, -e.r, e.r * 2, e.r * 2, 6); ctx.fill(); ctx.stroke();
      ctx.rotate(e.aim);
      ctx.fillStyle = e.hero.color; ctx.fillRect(0, -5, e.r + 12, 10);
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawBar(e);
      return;
    }

    // 몸체
    ctx.save();
    ctx.rotate(e.aim);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(e.r * 0.4, -6, e.r * 0.9, 12);
    ctx.restore();
    ctx.fillStyle = e.flash > 0 ? '#fff' : e.hero.color;
    ctx.strokeStyle = TEAM_COLOR[e.team]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 얼굴
    const fx = Math.cos(e.aim) * 7, fy = Math.sin(e.aim) * 7;
    ctx.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      const ex = fx + Math.cos(e.aim + Math.PI / 2) * 7 * s, ey = fy + Math.sin(e.aim + Math.PI / 2) * 7 * s;
      ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(ex + Math.cos(e.aim) * 2, ey + Math.sin(e.aim) * 2, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
    }
    if (e.shieldT > 0) {
      ctx.strokeStyle = 'rgba(147,197,253,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, e.r + 9 + Math.sin(now * 10) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.slowT > 0) {
      ctx.strokeStyle = 'rgba(186,230,253,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(0, 0, e.r + 5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (e.charge >= 1) {
      ctx.strokeStyle = `rgba(253,224,71,${0.5 + Math.sin(now * 8) * 0.3})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, e.r + 14, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    drawBar(e);
  }

  function drawBar(e, cx = e.x, top = e.y - e.r - 22) {
    const me = e === player, w = me ? 64 : 56, hh = me ? 8 : 6, x = cx - w / 2, y = me ? top - 4 : top;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(x - 2, y - 2, w + 4, hh + 4, 4); ctx.fill();
    const hpk = clamp(e.hp / e.maxHp, 0, 1);
    // 방금 깎인 체력은 하얗게 남았다가 줄어듦
    e.hpLag = e.hpLag > hpk ? Math.max(hpk, e.hpLag - (e.hpLag - hpk) * 0.09 - 0.001) : hpk;
    if (e.hpLag > hpk + 0.004) { ctx.fillStyle = '#ffffff'; roundRect(x, y, w * Math.min(1, e.hpLag), hh, 3); ctx.fill(); }
    ctx.fillStyle = e.team === 0 ? (me && hpk < 0.3 ? '#f97316' : '#22c55e') : '#ef4444';
    roundRect(x, y, w * hpk, hh, 3); ctx.fill();
    if (me) {
      const ay = y + hh + 3;
      const n = e.maxAmmo || MAX_AMMO, sw = w / n;
      for (let i = 0; i < n; i++) {
        const fill = i < e.ammo ? 1 : i === Math.floor(e.ammo) ? e.reloadT / e.hero.atk.reload : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x + i * sw + 1, ay, sw - 2, 5);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + i * sw + 1, ay, (sw - 2) * fill, 5);
      }
      // 궁극기 충전 바
      const ready = e.charge >= 1;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, ay + 7, w, 4);
      ctx.fillStyle = ready ? `hsl(50,100%,${60 + Math.sin(now * 10) * 15}%)` : '#eab308';
      ctx.fillRect(x, ay + 7, w * clamp(e.charge, 0, 1), 4);
      // 키보드: 체술(Q)·진화(R)·각성(T) 쿨타임 아이콘
      if (!isTouch) {
        const icons = [['Q', 1 - e.techCd / techOf(e).cd, '#38bdf8']];
        if (e.evoSkill) icons.push(['R', 1 - e.evoCd / evoCdOf(e), EVO_SKILLS[e.evoSkill].color]);
        if (e.awakenSkill) icons.push(['T', 1 - e.awCd / AWAKEN_SKILLS[e.awakenSkill].cd, '#ca8a04']);
        icons.forEach(([k, pr, col], i) => {
          const ix = x + w + 12 + i * 20, iy = y + 7, ok = pr >= 1;
          ctx.fillStyle = ok ? col : 'rgba(15,23,42,0.75)';
          ctx.beginPath(); ctx.arc(ix, iy, 8.5, 0, Math.PI * 2); ctx.fill();
          if (!ok) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ix, iy, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(pr, 0, 1)); ctx.stroke(); }
          ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(k, ix, iy + 0.5); ctx.textBaseline = 'alphabetic';
        });
      }
    }
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const label = e.isTurret ? '포탑' : e === player ? `${Online.acc.name || e.hero.name} (나)` : e.nick || e.hero.name;
    ctx.strokeText(label, cx, y - 6);
    ctx.fillStyle = e.team === 0 ? '#bfdbfe' : '#fecaca';
    ctx.fillText(label, cx, y - 6);
    const title = e.isTurret || e.isClone ? 0 : e === player ? titleLevel(e.hero) : e.nick && Net.friend ? Net.friend.title : 0;
    if (title) {
      ctx.font = '900 12px system-ui, sans-serif'; ctx.fillStyle = TITLES[title].color;
      const ty = y - (e.evo > 1 ? 33 : 21);
      ctx.strokeText(TITLES[title].name, cx, ty); ctx.fillText(TITLES[title].name, cx, ty);
    }
    if (e.evo > 1 && !e.isTurret) {
      // 진화 단계 별
      const n = e.evo - 1, gap = 9, x0 = cx - ((n - 1) * gap) / 2;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = e.awakened ? '#facc15' : '#c4b5fd'; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 1.5;
        star(x0 + i * gap, y - 23, 5, 4.6, 2, -Math.PI / 2); ctx.fill(); ctx.stroke();
      }
    }
  }

  function drawProjectiles() {
    for (const p of projectiles) {
      if (p.lob) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p.team === 0 ? 'rgba(147,197,253,0.5)' : 'rgba(252,165,165,0.6)';
        ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
        ctx.beginPath(); ctx.arc(p.tx, p.ty, p.radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = p.color; ctx.strokeStyle = TEAM_COLOR[p.team]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - (p.h || 0), p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = TEAM_COLOR[p.team];
        ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawEffects() {
    for (const f of fields) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = f.kind === 'puddle' ? '#f9a8d4' : f.kind === 'fire' ? '#f97316' : f.kind === 'blackhole' ? '#4338ca' : f.kind === 'mine' ? '#ef4444' : '#bef264';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.kind === 'mine' ? 12 : f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const o of orbs) {
      const s = 1 + Math.sin(now * 6 + o.t) * 0.12;
      ctx.fillStyle = 'rgba(74,222,128,0.3)';
      ctx.beginPath(); ctx.arc(o.x, o.y, 20 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(o.x - 3, o.y - 10, 6, 20); ctx.fillRect(o.x - 10, o.y - 3, 20, 6);
    }
    for (const f of effects) {
      const k = f.t / f.dur;
      if (f.kind === 'ring') {
        ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 6 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + (f.maxR - f.r) * k, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * 0.2; ctx.fill();
      } else if (f.kind === 'spark' || f.kind === 'puff' || f.kind === 'ghost') {
        ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * (f.kind === 'spark' ? 1 : 0.4);
        ctx.beginPath(); ctx.arc(f.x, f.y, (f.size || 22) * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill();
      } else if (f.kind === 'impact' || f.kind === 'shock' || f.kind === 'whirl') {
        const R = f.kind === 'impact' ? 30 * f.size : f.kind === 'shock' ? f.maxR : f.r;
        const cx = f.src && f.src.alive ? f.src.x : f.x, cy = f.src && f.src.alive ? f.src.y : f.y;
        ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 5 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(cx, cy, R * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke();
        if (f.label) {
          ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = '#111827'; ctx.strokeText(f.label, f.x, f.y - 40);
          ctx.fillStyle = f.color; ctx.fillText(f.label, f.x, f.y - 40);
        }
      } else if (f.kind === 'laser' || f.kind === 'bolt') {
        ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = f.w || 4;
        ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      } else if (f.kind === 'slash') {
        ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 10 * (1 - k) + 2;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, f.ang - f.spread, f.ang + f.spread); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    drawHits((x, h, y) => ({ x, y }), () => 1);
    ctx.textAlign = 'center';
    for (const t of texts) {
      drawText(t, t.x, t.y, 16);
    }
    ctx.globalAlpha = 1;
  }

  function drawTouchUI() {
    if (!isTouch || state !== 'playing' || !player) return;
    const sb = superButton();
    const ready = player.charge >= 1;
    ctx.fillStyle = ready ? 'rgba(234,179,8,0.85)' : 'rgba(30,41,59,0.7)';
    ctx.strokeStyle = ready ? '#fef08a' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!ready) {
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(sb.x, sb.y, sb.r - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.charge); ctx.stroke();
    }
    ctx.fillStyle = ready ? '#422006' : '#cbd5e1';
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('궁극기', sb.x, sb.y - (ready ? 0 : 7));
    if (!ready) { ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillText(`${Math.floor(player.charge * 100)}%`, sb.x, sb.y + 10); }
    // 체술 버튼
    const tb = techButton(), T = techOf(player), tReady = player.techCd <= 0;
    ctx.fillStyle = tReady ? 'rgba(14,165,233,0.85)' : 'rgba(30,41,59,0.7)';
    ctx.strokeStyle = tReady ? '#e0f2fe' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tb.x, tb.y, tb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!tReady) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(tb.x, tb.y, tb.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.techCd / T.cd)); ctx.stroke();
    }
    ctx.fillStyle = tReady ? '#f0f9ff' : '#cbd5e1';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(T.name, tb.x, tb.y - (tReady ? 0 : 7));
    if (!tReady) ctx.fillText(`${Math.ceil(player.techCd)}초`, tb.x, tb.y + 9);
    if (player.evoSkill) {
      const eb = evoButton(), S = EVO_SKILLS[player.evoSkill], eReady = player.evoCd <= 0;
      ctx.fillStyle = eReady ? S.color : 'rgba(30,41,59,0.7)';
      ctx.strokeStyle = eReady ? '#fff' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!eReady) {
        ctx.strokeStyle = S.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.evoCd / evoCdOf(player))); ctx.stroke();
      }
      ctx.fillStyle = eReady ? '#fff' : '#cbd5e1'; ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(S.name.split(' ').pop(), eb.x, eb.y - (eReady ? 0 : 7));
      if (!eReady) ctx.fillText(`${Math.ceil(player.evoCd)}초`, eb.x, eb.y + 8);
    }
    if (player.awakenSkill) {
      const ab = awButton(), A = AWAKEN_SKILLS[player.awakenSkill], aReady = player.awCd <= 0;
      if (aReady) { ctx.fillStyle = `rgba(250,204,21,${0.25 + Math.sin(now * 6) * 0.15})`; ctx.beginPath(); ctx.arc(ab.x, ab.y, ab.r + 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = aReady ? '#ca8a04' : 'rgba(30,41,59,0.7)';
      ctx.strokeStyle = aReady ? '#fef08a' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ab.x, ab.y, ab.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!aReady) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(ab.x, ab.y, ab.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.awCd / A.cd)); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(aReady ? '각성' : `${Math.ceil(player.awCd)}초`, ab.x, ab.y - 6);
      ctx.font = 'bold 9px system-ui, sans-serif'; ctx.fillText(A.name.split(' ').pop(), ab.x, ab.y + 8);
    }
    ctx.textBaseline = 'alphabetic';
    for (const t of touches.values()) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.ox, t.oy, 60, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const dx = t.x - t.ox, dy = t.y - t.oy, len = Math.hypot(dx, dy), k = len > 60 ? 60 / len : 1;
      ctx.fillStyle = t.kind === 'move' ? 'rgba(147,197,253,0.7)' : t.kind === 'super' ? 'rgba(253,224,71,0.8)' : t.kind === 'tech' ? 'rgba(56,189,248,0.8)' : t.kind === 'evo' ? 'rgba(196,181,253,0.85)' : t.kind === 'awaken' ? 'rgba(250,204,21,0.85)' : 'rgba(252,165,165,0.8)';
      ctx.beginPath(); ctx.arc(t.ox + dx * k, t.oy + dy * k, 26, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 개인전 실시간 순위표 (화면 왼쪽 위)
  function drawFfaBoard() {
    const st = ffaStandings();
    const small = view.w < 700 || view.h < 500;
    const rowH = small ? 15 : 20, fsz = small ? 11 : 13, w = small ? 118 : 158;
    // 작은 화면: 상위 3명 + 나만
    let rows = st;
    if (small) { rows = st.slice(0, 3); const me = st.find((o) => o.f === player); if (me && !rows.includes(me)) rows = rows.concat(me); }
    const x0 = small ? view.w - w - 12 : 12, y0 = small ? 60 : 14, h = rows.length * rowH + (small ? 20 : 26);
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.62)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 10); else ctx.rect(x0, y0, w, h); ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${fsz - 1}px system-ui, sans-serif`; ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'left';
    ctx.fillText(`순위 · ${FFA_TARGET}킬 먼저`, x0 + 10, y0 + (small ? 10 : 13));
    rows.forEach(({ f, rank }, i) => {
      const y = y0 + (small ? 20 : 26) + i * rowH + rowH / 2 - 1;
      if (f === player) { ctx.fillStyle = 'rgba(250,204,21,0.22)'; ctx.fillRect(x0 + 4, y - rowH / 2 + 1, w - 8, rowH - 2); }
      ctx.font = `900 ${fsz}px system-ui, sans-serif`; ctx.textAlign = 'left';
      ctx.fillStyle = rank === 1 ? '#facc15' : rank === 2 ? '#e2e8f0' : rank === 3 ? '#f59e0b' : '#94a3b8';
      ctx.fillText(`${rank}`, x0 + 10, y);
      ctx.fillStyle = f.alive ? f.hero.color : '#64748b';
      ctx.font = `${f === player ? 900 : 700} ${fsz}px system-ui, sans-serif`;
      ctx.fillText(f === player ? `${f.hero.name}(나)` : f.hero.name, x0 + (small ? 24 : 28), y);
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = `900 ${fsz}px system-ui, sans-serif`;
      ctx.fillText(`${f.frags}`, x0 + w - 10, y);
    });
    ctx.restore();
  }

  function drawScreenOverlay() {
    if (flashT > 0 && state === 'playing') {
      const a = flashT / 0.3;
      const g = ctx.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.25, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.7);
      g.addColorStop(0, `rgba(255,255,255,${0.12 * a})`); g.addColorStop(1, `rgba(253,224,71,${0.45 * a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
    }
    if (mode === 'ffa' && state === 'playing' && fighters.length) drawFfaBoard();
    if (banner.t > 0 && state === 'playing') {
      const a = Math.min(1, banner.t * 2);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(banner.text, view.w / 2, view.h * 0.32);
      ctx.fillStyle = '#fde047'; ctx.fillText(banner.text, view.w / 2, view.h * 0.32);
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText(banner.sub, view.w / 2, view.h * 0.32 + 34);
      ctx.fillStyle = '#fff'; ctx.fillText(banner.sub, view.w / 2, view.h * 0.32 + 34);
      ctx.globalAlpha = 1;
    }
    if (paused && state === 'playing') {
      ctx.fillStyle = 'rgba(5,10,20,0.6)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      ctx.font = '900 40px system-ui, sans-serif';
      ctx.fillText('일시정지', view.w / 2, view.h / 2);
      ctx.font = '16px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1';
      ctx.fillText('P 또는 ▶ 버튼으로 계속', view.w / 2, view.h / 2 + 32);
    }
  }

  function render() {
    if (R3) { R3.render(); renderOverlay3D(); return; }
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = '#0b1320';
    ctx.fillRect(0, 0, view.w, view.h);
    const sx = cam.shake ? rand(-cam.shake, cam.shake) : 0, sy = cam.shake ? rand(-cam.shake, cam.shake) : 0;
    ctx.save();
    ctx.translate(view.w / 2 + sx, view.h / 2 + sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    drawWorld();
    drawAimGuide();
    const sorted = entities.slice().sort((a, b) => a.y - b.y);
    for (const e of sorted) if (e.alive) drawEntity(e);
    drawBushes();
    for (const e of sorted) if (e.alive && e.inBush && e.team === 0) drawEntity(e);
    drawWalls();
    drawProjectiles();
    drawEffects();
    ctx.restore();
    drawTouchUI();
    drawScreenOverlay();
  }

  // ───────────────────────── 3D 렌더러 (Three.js 쿼터뷰) ─────────────────────────
  const WALL_H = 64;
  const R3 = (() => {
    const T = window.THREE;
    if (!T) return null;
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true }); } catch (_) { return null; }
    renderer.setPixelRatio(Math.min(isTouch ? 1.5 : 2, window.devicePixelRatio || 1));
    renderer.domElement.className = 'world3d';
    canvas.parentNode.insertBefore(renderer.domElement, canvas);
    canvas.classList.add('overlay2d');

    const scene = new T.Scene();
    scene.background = new T.Color('#0b1320');
    const camera = new T.PerspectiveCamera(42, 1, 10, 8000);
    scene.add(new T.HemisphereLight(0xffffff, 0x3a4a3a, 0.85));
    const sun = new T.DirectionalLight(0xffffff, 0.7);
    sun.position.set(-400, 1000, 600);
    scene.add(sun);

    const camPos = { x: WORLD.w / 2, y: WORLD.h / 2 };
    const v3 = new T.Vector3(), ndc = new T.Vector2(), hitPt = new T.Vector3();
    const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);

    // 공용 지오메트리
    const G = {
      pad: new T.SphereGeometry(9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      padRim: new T.CylinderGeometry(9.6, 9.6, 2.4, 12),
      wisp: new T.SphereGeometry(4.2, 10, 8), wispCore: new T.SphereGeometry(2, 8, 6),
      cape: new T.PlaneGeometry(36, 40, 1, 1), capeTrim: new T.PlaneGeometry(38, 3.5),
      crown: new T.TorusGeometry(13, 2.2, 6, 20), crownSpike: new T.ConeGeometry(2.6, 8, 5),
      hexShield: new T.IcosahedronGeometry(52, 1),
      shuri: new T.OctahedronGeometry(1, 0), hook: new T.TorusGeometry(1, 0.24, 6, 14, Math.PI * 1.25),
      sphere: new T.SphereGeometry(1, 12, 10),
      circle: new T.CircleGeometry(1, 28),
      ring: new T.RingGeometry(0.92, 1.18, 36),
      torso: new T.CylinderGeometry(17, 21, 30, 16),
      head: new T.SphereGeometry(21, 20, 16),
      eye: new T.SphereGeometry(5.5, 10, 8),
      pupil: new T.SphereGeometry(3, 8, 6),
      foot: new T.SphereGeometry(7, 8, 6),
      gun: new T.BoxGeometry(26, 9, 9),
      hat: new T.ConeGeometry(9, 16, 10),
      arm: new T.CylinderGeometry(6, 5, 18, 8),
      hand: new T.SphereGeometry(7, 10, 8),
      leg: new T.CylinderGeometry(6.5, 5.5, 13, 8),
      boot: new T.SphereGeometry(8, 10, 8),
      held: new T.BoxGeometry(9, 24, 9),
      torso2: new T.CylinderGeometry(16, 19, 30, 16),
      bush: new T.IcosahedronGeometry(27, 1),
      orb: new T.OctahedronGeometry(13, 0),
      rock: new T.DodecahedronGeometry(1, 0),
      badge: new T.SphereGeometry(4.5, 10, 8),
      glint: new T.SphereGeometry(1.7, 8, 6),
      brow: new T.BoxGeometry(3, 2.4, 9),
      gem: new T.OctahedronGeometry(4, 0),
      iceBox: new T.BoxGeometry(62, 86, 62),
    };
    const basicCache = {};
    const basic = (c, o = 1) => basicCache[c + o] || (basicCache[c + o] = new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 }));
    const flat = (mesh) => { mesh.rotation.x = -Math.PI / 2; return mesh; };

    // 바닥
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = WORLD.w / 2; floorCanvas.height = WORLD.h / 2;
    const floorTex = new T.CanvasTexture(floorCanvas);
    floorTex.anisotropy = 4;
    const outerMat = new T.MeshLambertMaterial({ color: '#1d3a30' });
    const fm = new T.MeshLambertMaterial({ color: '#5b3b24' });
    function paintFloor(th) {
      const c = floorCanvas, g = c.getContext('2d'), s = CELL / 2;
      for (let y = 0; y < c.height; y += s) {
        for (let x = 0; x < c.width; x += s) {
          g.fillStyle = ((x + y) / s) % 2 ? th.floorA : th.floorB;
          g.fillRect(x, y, s, s);
        }
      }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
      g.setLineDash([8, 7]);
      g.beginPath(); g.moveTo(0, c.height / 2); g.lineTo(c.width, c.height / 2); g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(c.width / 2, c.height / 2, 60, 0, Math.PI * 2); g.stroke();
      floorTex.needsUpdate = true;
    }
    (function buildFloor() {
      const floor = flat(new T.Mesh(new T.PlaneGeometry(WORLD.w, WORLD.h), new T.MeshLambertMaterial({ map: floorTex })));
      floor.position.set(WORLD.w / 2, 0, WORLD.h / 2);
      scene.add(floor);
      const outer = flat(new T.Mesh(new T.PlaneGeometry(WORLD.w * 5, WORLD.h * 5), outerMat));
      outer.position.set(WORLD.w / 2, -2, WORLD.h / 2);
      scene.add(outer);
      [[WORLD.w / 2, -12, WORLD.w + 48, 24], [WORLD.w / 2, WORLD.h + 12, WORLD.w + 48, 24],
       [-12, WORLD.h / 2, 24, WORLD.h], [WORLD.w + 12, WORLD.h / 2, 24, WORLD.h]].forEach(([x, z, w, d]) => {
        const m = new T.Mesh(new T.BoxGeometry(w, 30, d), fm);
        m.position.set(x, 15, z);
        scene.add(m);
      });
    })();

    // 맵 (벽/수풀)
    let mapGroup = null, mapKey = null, bushMats = [];
    const wallSide = new T.MeshLambertMaterial({ color: '#8a5630' });
    const wallTop = new T.MeshLambertMaterial({ color: '#d0925c' });
    const wallMats = [wallSide, wallSide, wallTop, wallSide, wallSide, wallSide];
    const tempWallMat = new T.MeshLambertMaterial({ color: '#fbcfe8', emissive: 0x4a1030 });
    let themeKey = null;
    function applyTheme(th) {
      if (themeKey === th) return;
      themeKey = th;
      paintFloor(th);
      outerMat.color.set(th.outer); fm.color.set(th.fence);
      wallSide.color.set(th.wallSide); wallTop.color.set(th.wallTop);
    }
    function buildMap() {
      const th = currentMap().theme;
      applyTheme(th);
      if (mapGroup) {
        scene.remove(mapGroup);
        mapGroup.traverse((o) => { if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); });
        bushMats.forEach((b) => b.mat.dispose());
      }
      mapGroup = new T.Group();
      bushMats = [];
      for (const w of walls) {
        const m = new T.Mesh(new T.BoxGeometry(w.w, w.temp ? WALL_H * 0.8 : WALL_H, w.h), w.temp ? tempWallMat : wallMats);
        if (w.temp) { m.position.set(w.x + w.w / 2, WALL_H * 0.4, w.y + w.h / 2); mapGroup.add(m); continue; }
        m.position.set(w.x + w.w / 2, WALL_H / 2, w.y + w.h / 2);
        mapGroup.add(m);
        // 상판 이음새 느낌의 블록 분할
        for (let x = w.x + CELL; x < w.x + w.w; x += CELL) {
          const seam = new T.Mesh(new T.BoxGeometry(3, 2, w.h - 6), basic(th.seam));
          seam.position.set(x, WALL_H + 0.5, w.y + w.h / 2); mapGroup.add(seam);
        }
        for (let y = w.y + CELL; y < w.y + w.h; y += CELL) {
          const seam = new T.Mesh(new T.BoxGeometry(w.w - 6, 2, 3), basic(th.seam));
          seam.position.set(w.x + w.w / 2, WALL_H + 0.5, y); mapGroup.add(seam);
        }
      }
      for (const b of bushes) {
        const mat = new T.MeshLambertMaterial({ color: th.bush, flatShading: true, transparent: true, opacity: 1 });
        for (let y = b.y + 20; y < b.y + b.h; y += 40) {
          for (let x = b.x + 20; x < b.x + b.w; x += 40) {
            const k = 0.85 + (((x * 7 + y * 13) / 20) % 10) / 30;
            const m = new T.Mesh(G.bush, mat);
            m.scale.set(k, k * 0.95, k);
            m.rotation.y = (x + y) * 0.37;
            m.position.set(x, 20 * k, y);
            mapGroup.add(m);
          }
        }
        bushMats.push({ rect: b, mat });
      }
      scene.add(mapGroup);
      mapKey = walls;
    }

    // 셀 셰이딩용 3단 명암 + 외곽선
    const TOON_GRAD = (() => {
      const t = new T.DataTexture(new Uint8Array([120, 120, 120, 200, 200, 200, 255, 255, 255]), 3, 1, T.RGBFormat);
      t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      return t;
    })();
    const toon = (color, extra = {}) => new T.MeshToonMaterial({ color, gradientMap: TOON_GRAD, transparent: true, ...extra });
    const RARE_FX = { epic: 2, mythic: 3, legend: 4 };
    // 캐릭터별 외형 (장식 지오메트리는 캐시해서 재사용)
    const geoCache = new Map();
    const GC = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
    const PI = Math.PI;
    const capGeo = (r, k = 'cap') => GC(`${k}${r}`, () => new T.SphereGeometry(r, 18, 10, 0, PI * 2, 0, PI / 2));
    const LOOKS = {
      // 루나: 카우보이 모자
      luna: { build({ inner, part, M, geo }) {
        part(inner, geo('brim30', () => new T.CylinderGeometry(31, 31, 2.5, 28)), M('#7c4a1e'), 0, 80, 0);
        part(inner, geo('crown', () => new T.CylinderGeometry(13, 16, 15, 18)), M('#8b5a2b'), -1, 88, 0);
        part(inner, geo('band', () => new T.CylinderGeometry(16.3, 16.3, 3.5, 18)), M('#7f1d1d'), -1, 83, 0);
      } },
      // 볼트: 번개 더듬이
      bolt: { build({ inner, part, M, geo, anims }) {
        const tip = M('#fde047', { glow: 0.6 });
        for (const s of [-1, 1]) {
          part(inner, geo('ant', () => new T.CylinderGeometry(1.4, 1.4, 22, 6)), M('#1e293b'), 0, 89, 9 * s, 0.35 * s);
          part(inner, geo('antTip', () => new T.OctahedronGeometry(5, 0)), tip, 0, 99, 13 * s);
        }
        anims.push((t) => tip.emissive.setRGB(0.6 + Math.sin(t * 14) * 0.4, 0.55 + Math.sin(t * 14) * 0.35, 0));
      } },
      // 미로: 베레모 + 조준경 외눈
      miro: { torso: [0.9, 1, 0.9], build({ inner, part, M, geo }) {
        part(inner, geo('beret', () => new T.SphereGeometry(18, 18, 10)), M('#1e293b'), -3, 80, 2).scale.set(1.1, 0.32, 1.1);
        part(inner, geo('scope', () => new T.CylinderGeometry(6.5, 6.5, 10, 14)), M('#111827'), 21, 66, 8, 0, 0, PI / 2);
        part(inner, geo('lens', () => new T.CylinderGeometry(5, 5, 1, 14)), M('#38bdf8', { glow: 0.5 }), 26.4, 66, 8, 0, 0, PI / 2);
      } },
      // 펌킨: 호박 꼭지와 잎, 호박등 입
      pumpkin: { build({ inner, part, M, geo }) {
        part(inner, geo('stem', () => new T.CylinderGeometry(2.5, 3.5, 11, 8)), M('#166534'), 0, 87, 0, 0, 0, -0.2);
        part(inner, geo('leaf', () => new T.SphereGeometry(1, 10, 6)), M('#22c55e'), 4, 86, 6, 0.4, 0.5, 0.2).scale.set(9, 1.8, 4.5);
        part(inner, geo('mouth', () => new T.BoxGeometry(2, 4.5, 15)), M('#431407', { glow: 0.2 }), 20.2, 54, 0);
        for (const s of [-1, 1]) part(inner, geo('rib', () => new T.TorusGeometry(21.1, 0.8, 4, 24, PI)), M('#c2410c'), 0, 62, 0, 0, s * 0.7, 0);
      } },
      // 타코: 황소 뿔 + 코뚜레
      taco: { torso: [1.1, 1, 1.1], build({ inner, part, M, geo }) {
        for (const s of [-1, 1]) part(inner, geo('horn', () => new T.ConeGeometry(4.5, 18, 10)), M('#f5f5f4'), 2, 79, 17 * s, 0.95 * s);
        part(inner, geo('ring', () => new T.TorusGeometry(4, 1.2, 6, 14)), M('#facc15', { glow: 0.3 }), 21.5, 55, 0, 0, PI / 2);
      } },
      // 핀: 프로펠러 모자
      pin: { build({ inner, part, M, geo, anims }) {
        part(inner, capGeo(21.8), M('#ef4444'), 0, 66, 0);
        part(inner, geo('post', () => new T.CylinderGeometry(1.5, 1.5, 9, 6)), M('#1e293b'), 0, 89, 0);
        const blades = new T.Group(); blades.position.y = 94; inner.add(blades);
        const bm = M('#fde047');
        part(blades, geo('blade', () => new T.BoxGeometry(30, 1.5, 5)), bm, 0, 0, 0);
        part(blades, geo('blade', () => new T.BoxGeometry(30, 1.5, 5)), bm, 0, 0, 0, 0, PI / 2);
        anims.push((t) => { blades.rotation.y = t * 18; });
      } },
      // 세라: 떠 있는 후광 + 꽃
      sera: { build({ inner, part, M, geo, anims }) {
        const halo = part(inner, geo('halo', () => new T.TorusGeometry(13, 2, 8, 28)), M('#fde047', { glow: 0.7 }), 0, 92, 0, PI / 2);
        const pet = M('#ffffff');
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; part(inner, geo('petal', () => new T.SphereGeometry(3.4, 8, 6)), pet, 3 + Math.cos(a) * 4, 78 + Math.sin(a) * 4, 17); }
        part(inner, geo('petalC', () => new T.SphereGeometry(2.8, 8, 6)), M('#facc15'), 3, 78, 18.5);
        anims.push((t) => { halo.position.y = 92 + Math.sin(t * 3) * 2.5; });
      } },
      // 쿠퍼: 안전모
      cooper: { build({ inner, part, M, geo }) {
        part(inner, capGeo(23), M('#facc15'), 0, 66, 0);
        part(inner, geo('hhBrim', () => new T.CylinderGeometry(25, 25, 2, 22)), M('#eab308'), 4, 67, 0);
        part(inner, geo('hhRidge', () => new T.BoxGeometry(30, 4, 4)), M('#eab308'), 0, 88, 0);
      } },
      // 렉스: 공룡 등가시와 꼬리
      rex: { build({ inner, part, M, geo }) {
        const g = M('#3f6212');
        [[-12, 82, 0.5], [-19, 70, 0.9], [-21, 55, 1.2], [-21, 40, 1.4]].forEach(([x, y, r]) => part(inner, geo('spike', () => new T.ConeGeometry(5, 13, 6)), g, x, y, 0, 0, 0, r));
        part(inner, geo('tail', () => new T.ConeGeometry(10, 30, 10)), M('#65a30d'), -26, 18, 0, 0, 0, 1.9);
      } },
      // 노바: 우주 헬멧 + 도는 별
      nova: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('helmRing', () => new T.TorusGeometry(19, 3, 8, 24)), M('#e2e8f0'), 0, 45, 0, PI / 2);
        const glass = new T.Mesh(geo('glass', () => new T.SphereGeometry(27, 20, 14)), new T.MeshLambertMaterial({ color: '#c4b5fd', transparent: true, opacity: 0.22, depthWrite: false }));
        glass.position.y = 64; glass.userData.noOutline = true; inner.add(glass);
        const sm = M('#fde047', { glow: 0.7 }), stars = [0, 1].map(() => part(inner, geo('star', () => new T.OctahedronGeometry(4.5, 0)), sm, 0, 70, 0));
        anims.push((t) => stars.forEach((st, i) => { const a = t * 2.5 + i * PI; st.position.set(Math.cos(a) * 34, 70 + Math.sin(t * 3 + i) * 6, Math.sin(a) * 34); st.rotation.y = t * 4; }));
      } },
      // 진: 닌자 머리띠와 복면
      jin: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('band', () => new T.CylinderGeometry(21.7, 21.7, 6, 22, 1, true)), M('#dc2626'), 0, 74, 0);
        part(inner, geo('mask', () => new T.CylinderGeometry(21.6, 21, 11, 22, 1, true)), M('#111827'), 0, 55, 0);
        const tails = [-1, 1].map((s) => part(inner, geo('tail2', () => new T.BoxGeometry(18, 2, 5)), M('#dc2626'), -27, 73, 4 * s, 0, 0.3 * s, -0.2));
        anims.push((t, e) => tails.forEach((tl, i) => { tl.rotation.z = -0.2 + Math.sin(t * 9 + i) * 0.25 + (Math.hypot(e.vx || 0, e.vy || 0) > 10 ? 0.35 : 0); }));
      } },
      // 아이언: 기사 투구 + 어깨 갑옷
      iron: { noEyes: true, torso: [1.1, 1, 1.1], build({ inner, part, M, geo }) {
        const steel = M('#cbd5e1');
        part(inner, geo('helm', () => new T.CylinderGeometry(22.5, 22.5, 28, 22)), steel, 0, 62, 0);
        part(inner, capGeo(22.5, 'dome'), steel, 0, 76, 0);
        part(inner, geo('slit', () => new T.BoxGeometry(2, 3.5, 24)), M('#0f172a'), 22.6, 66, 0);
        part(inner, geo('plume', () => new T.ConeGeometry(5, 22, 8)), M('#dc2626'), -4, 103, 0, 0, 0, 0.3);
        for (const s of [-1, 1]) part(inner, geo('pad', () => new T.SphereGeometry(10, 12, 8)), steel, 0, 47, 22 * s).scale.set(1, 0.7, 1);
      } },
      // 오로라: 얼음 왕관
      aurora: { build({ inner, part, M, geo, anims }) {
        const ice = M('#a5f3fc', { glow: 0.35 });
        const crys = [];
        for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; crys.push(part(inner, geo('crys', () => new T.ConeGeometry(3.5, 14, 5)), ice, Math.cos(a) * 13, 84, Math.sin(a) * 13, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35)); }
        anims.push((t) => crys.forEach((c, i) => { c.scale.y = 1 + Math.sin(t * 3 + i) * 0.12; }));
      } },
      // 블레이즈: 불꽃 머리카락
      blaze: { build({ inner, part, M, geo, anims }) {
        const cols = ['#f97316', '#fde047', '#ef4444'], fl = [];
        [[0, 86, 0, 26], [-8, 82, 7, 20], [-8, 82, -7, 20], [5, 82, 9, 16], [5, 82, -9, 16], [-14, 76, 0, 18]].forEach(([x, y, z, h], i) => {
          fl.push(part(inner, geo('flame' + h, () => new T.ConeGeometry(6, h, 7)), M(cols[i % 3], { glow: 0.55 }), x, y, z, z * 0.03, 0, -0.25));
        });
        anims.push((t) => fl.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 16 + i * 1.7) * 0.18; }));
      } },
      // 제니스: 왕관 + 망토
      zenith: { build({ inner, part, M, geo, anims }) {
        const gold = M('#facc15', { glow: 0.2 });
        part(inner, geo('crownR', () => new T.CylinderGeometry(13, 13, 8, 18, 1, true)), gold, 0, 84, 0);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; part(inner, geo('crownS', () => new T.ConeGeometry(3, 9, 6)), gold, Math.cos(a) * 13, 92, Math.sin(a) * 13); }
        part(inner, geo('gem', () => new T.OctahedronGeometry(3.5, 0)), M('#dc2626', { glow: 0.4 }), 13.5, 84, 0);
        const cape = part(inner, geo('cape', () => new T.BoxGeometry(2, 40, 34)), M('#b91c1c'), -20, 26, 0);
        anims.push((t, e) => { cape.rotation.z = 0.12 + (Math.hypot(e.vx || 0, e.vy || 0) > 10 ? 0.35 : 0) + Math.sin(t * 5) * 0.05; });
      } },
      // 이클립스: 초승달 뿔 + 밤하늘 망토
      eclipse: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('moon', () => new T.TorusGeometry(14, 3.2, 8, 24, PI * 1.25)), M('#fcd34d', { glow: 0.5 }), 0, 90, 0, 0, PI / 2, -0.95);
        const cape = part(inner, geo('cape', () => new T.BoxGeometry(2, 40, 34)), M('#312e81'), -20, 26, 0);
        anims.push((t, e) => { cape.rotation.z = 0.12 + (Math.hypot(e.vx || 0, e.vy || 0) > 10 ? 0.35 : 0) + Math.sin(t * 5) * 0.05; });
      } },
      // 키위: 새싹 + 비행 고글
      kiwi: { build({ inner, part, M, geo }) {
        part(inner, geo('sprout', () => new T.CylinderGeometry(1.5, 1.8, 10, 6)), M('#3f6212'), 0, 87, 0);
        for (const s of [-1, 1]) part(inner, geo('leaf', () => new T.SphereGeometry(1, 10, 6)), M('#4d7c0f'), 0, 92, 6 * s, 0.5 * s).scale.set(4, 2, 9);
        for (const s of [-1, 1]) {
          part(inner, geo('gogR', () => new T.TorusGeometry(5.5, 1.8, 6, 16)), M('#92400e'), 16, 77, 8 * s, 0, PI / 2, -0.5);
          part(inner, geo('gogL', () => new T.CylinderGeometry(4.6, 4.6, 1, 14)), M('#7dd3fc', { glow: 0.3 }), 16.5, 77, 8 * s, 0, 0, PI / 2 - 0.5);
        }
      } },
      // 모찌: 토끼 귀 + 볼터치
      mochi: { build({ inner, part, M, geo, anims }) {
        const ears = [-1, 1].map((s) => {
          const ear = part(inner, geo('ear', () => new T.SphereGeometry(1, 12, 8)), M('#fff1f2'), -2, 92, 10 * s, 0.25 * s);
          ear.scale.set(5, 16, 4);
          return ear;
        });
        for (const s of [-1, 1]) part(inner, geo('blush', () => new T.SphereGeometry(1, 10, 6)), M('#fb7185'), 18.8, 58, 12.5 * s, 0, -0.6 * s).scale.set(1, 2.6, 4);
        anims.push((t) => ears.forEach((ear, i) => { ear.rotation.x = (i ? 1 : -1) * (0.25 + Math.max(0, Math.sin(t * 2.2 + i)) * 0.25); }));
      } },
      // 루크: 성탑 모자 + 피뢰침
      rook: { build({ inner, part, M, geo, anims }) {
        const navy = M('#1e3a8a');
        part(inner, geo('tower', () => new T.CylinderGeometry(15, 18, 11, 16)), navy, 0, 82, 0);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; part(inner, geo('cren', () => new T.BoxGeometry(6, 6, 6)), navy, Math.cos(a) * 13, 90, Math.sin(a) * 13, 0, -a); }
        part(inner, geo('rod', () => new T.CylinderGeometry(1.6, 1.6, 22, 6)), M('#94a3b8'), 0, 98, 0);
        const orb = M('#fde047', { glow: 0.8 });
        part(inner, geo('rodTip', () => new T.SphereGeometry(4.5, 10, 8)), orb, 0, 110, 0);
        anims.push((t) => { const k = 0.5 + 0.5 * Math.max(0, Math.sin(t * 9)) ** 6; orb.emissive.setRGB(k, k * 0.9, 0); });
      } },
      // 골렘: 큰 바위 몸집 + 이끼
      golem: { torso: [1.3, 1.08, 1.3], build({ inner, part, M, geo }) {
        const stone = M('#78716c', { flat: true });
        for (const s of [-1, 1]) part(inner, G.rock, stone, 0, 50, 25 * s, 0.4, s, 0.3).scale.setScalar(11);
        part(inner, G.rock, stone, -14, 36, 8, 1, 2, 0).scale.setScalar(7);
        part(inner, capGeo(19, 'moss'), M('#65a30d', { flat: true }), 0, 72, 0).scale.set(1.05, 0.55, 1.05);
        part(inner, geo('brow', () => new T.BoxGeometry(5, 4, 26)), M('#57534e'), 18, 73, 0);
      } },
      // 베가: 레이저 바이저 + 귀 지느러미
      vega: { noEyes: true, torso: [0.9, 1, 0.9], build({ inner, part, M, geo, anims }) {
        const vis = M('#22d3ee', { glow: 0.8 });
        part(inner, geo('visor', () => new T.BoxGeometry(6, 8, 34)), vis, 18.5, 66, 0);
        for (const s of [-1, 1]) part(inner, geo('fin', () => new T.ConeGeometry(4, 16, 4)), M('#0e7490'), -2, 74, 21 * s, 0.8 * s);
        anims.push((t) => { const k = 0.6 + Math.sin(t * 4) * 0.25; vis.emissive.setRGB(0.05 * k, 0.75 * k, 0.85 * k); });
      } },
      // 엠버: 마녀 모자 + 불씨
      ember: { build({ inner, part, M, geo, anims }) {
        const hat = M('#7c2d12');
        part(inner, geo('wBrim', () => new T.CylinderGeometry(29, 29, 2, 26)), hat, 0, 80, 0);
        part(inner, geo('wCone', () => new T.ConeGeometry(15, 34, 18)), hat, -4, 97, 0, 0, 0, 0.3);
        const glow = M('#fb923c', { glow: 0.9 });
        const tip = part(inner, geo('ember', () => new T.SphereGeometry(4.5, 10, 8)), glow, -10, 114, 0);
        anims.push((t) => { tip.scale.setScalar(1 + Math.sin(t * 12) * 0.25); });
      } },
      // 서리: 털모자 + 목도리
      frost: { build({ inner, part, M, geo }) {
        part(inner, capGeo(22.6, 'beanie'), M('#1d4ed8'), 0, 68, 0);
        part(inner, geo('bBand', () => new T.CylinderGeometry(22.8, 22.8, 6, 22, 1, true)), M('#f8fafc'), 0, 70, 0);
        part(inner, geo('pom', () => new T.SphereGeometry(6.5, 12, 8)), M('#f8fafc'), 0, 92, 0);
        part(inner, geo('scarf', () => new T.TorusGeometry(16.5, 4.5, 8, 22)), M('#3b82f6'), 0, 46, 0, PI / 2);
        part(inner, geo('scarfT', () => new T.BoxGeometry(4, 18, 8)), M('#3b82f6'), 15, 37, 8, 0, 0, 0.25);
      } },
      // 닉스: 고양이 귀 + 눈가리개
      nyx: { build({ inner, part, M, geo }) {
        for (const s of [-1, 1]) part(inner, geo('catEar', () => new T.ConeGeometry(7, 15, 4)), M('#831843'), -1, 84, 12 * s, 0.4 * s);
        part(inner, geo('eyeMask', () => new T.CylinderGeometry(21.4, 21.4, 9, 22, 1, true)), M('#111827'), 0, 66, 0);
        part(inner, geo('maskTail', () => new T.BoxGeometry(14, 2, 4)), M('#111827'), -25, 66, 0, 0, 0, -0.4);
      } },
      // 솔: 등 뒤 태양 광륜
      // 시로: 붉은 닌자 두건 + 펄럭이는 끈 + 등에 칼
      shiro: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('nBand', () => new T.TorusGeometry(21.5, 2.6, 6, 24)), M('#9f1239'), 0, 73, 0, PI / 2);
        part(inner, geo('nPlate', () => new T.BoxGeometry(2, 6, 10)), M('#cbd5e1'), 21.5, 73, 0);
        const tails = [-1, 1].map((sd) => part(inner, geo('nTail', () => new T.BoxGeometry(2.4, 20, 1)), M('#e11d48'), -22, 66, 3 * sd, 0, 0, -0.6));
        part(inner, geo('katana', () => new T.BoxGeometry(2, 46, 4)), M('#e2e8f0'), -17, 46, 6, 0.7, 0, 0);
        part(inner, geo('katanaH', () => new T.CylinderGeometry(2.2, 2.2, 12, 6)), M('#1c1917'), -17, 68, -9, 0.7, 0, 0);
        anims.push((t, en) => { const mv = Math.hypot(en.vx || 0, en.vy || 0) > 10 ? 1 : 0; tails.forEach((m, i) => { m.rotation.z = -(0.5 + mv * 0.7) - Math.sin(t * (mv ? 14 : 4) + i) * 0.15; }); });
      } },
      // 루미: 머리 위에서 도는 프리즘 결정 + 떠다니는 거울 조각
      lumi: { build({ inner, part, M, geo, anims }) {
        const pr = part(inner, geo('prism', () => new T.OctahedronGeometry(9, 0)), M('#f5f3ff', { glow: 0.5 }), 0, 98, 0);
        pr.scale.set(0.8, 1.4, 0.8);
        part(inner, geo('lCirc', () => new T.TorusGeometry(21.4, 1.5, 6, 24)), M('#a78bfa', { glow: 0.3 }), 0, 74, 0, PI / 2);
        const cols = ['#f472b6', '#facc15', '#38bdf8'];
        const shards = cols.map((c) => part(inner, geo('shard', () => new T.BoxGeometry(1.2, 12, 8)), M(c, { glow: 0.5 }), 0, 0, 0));
        anims.push((t) => {
          pr.rotation.y = t * 2; pr.position.y = 98 + Math.sin(t * 2.5) * 3;
          shards.forEach((m, i) => { const a = t * 1.5 + i * 2.09; m.position.set(Math.cos(a) * 32, 52 + Math.sin(t * 2 + i) * 6, Math.sin(a) * 32); m.rotation.y = -a; });
        });
      } },
      // 볼카: 머리 위 화산 분화구 + 어깨 바위
      volca: { torso: [1.1, 1, 1.1], build({ inner, part, M, geo, anims }) {
        part(inner, geo('crater', () => new T.CylinderGeometry(11, 19, 14, 12, 1, true)), M('#44403c'), 0, 84, 0);
        const lv = part(inner, geo('craterLava', () => new T.CircleGeometry(11, 14)), M('#f97316', { glow: 0.9 }), 0, 89, 0, -PI / 2);
        for (const sd of [-1, 1]) part(inner, geo('rockPad', () => new T.DodecahedronGeometry(9, 0)), M('#57534e'), 0, 48, 22 * sd);
        const smoke = [0, 1, 2].map((i) => part(inner, geo('smoke', () => new T.SphereGeometry(4, 8, 6)), M('#a8a29e'), 0, 95, 0));
        anims.push((t) => {
          lv.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
          smoke.forEach((m, i) => { const k = (t * 0.6 + i / 3) % 1; m.position.set(-k * 10, 92 + k * 26, Math.sin(t + i) * 3); m.scale.setScalar(0.6 + k * 1.4); });
        });
      } },
      // 타이니: 뿔 달린 투구 + 등에 큰 망치
      tiny: { torso: [1.15, 1, 1.15], build({ inner, part, M, geo }) {
        part(inner, capGeo(22.5, 'tHelm'), M('#64748b'), 0, 66, 0);
        part(inner, geo('tHelmRim', () => new T.TorusGeometry(22.3, 2, 6, 24)), M('#facc15'), 0, 66, 0, PI / 2);
        for (const sd of [-1, 1]) part(inner, geo('tHorn', () => new T.ConeGeometry(4, 18, 8)), M('#fef3c7'), -2, 84, 18 * sd, sd * 0.9, 0, 0);
        part(inner, geo('hamHandle', () => new T.CylinderGeometry(2.2, 2.2, 52, 8)), M('#78350f'), -18, 46, 0, 0, 0, 0.35);
        part(inner, geo('hamHead', () => new T.BoxGeometry(16, 16, 28)), M('#94a3b8'), -26, 70, 0, 0, 0, 0.35);
        part(inner, geo('hamBand', () => new T.BoxGeometry(17, 4, 29)), M('#0d9488', { glow: 0.3 }), -26, 70, 0, 0, 0, 0.35);
      } },
      // 앙카: 해적 모자 + 안대 + 등에 멘 닻
      anka: { torso: [1.08, 1, 1.08], build({ inner, part, M, geo }) {
        const hat = M('#1e293b'), gold = M('#facc15', { glow: 0.25 }), iron = M('#94a3b8');
        // 옆으로 넓은 해적 모자: 금테를 두른 반달 모양 + 해골과 엇갈린 뼈
        const ball = geo('pBall', () => new T.SphereGeometry(1, 22, 12, 0, PI * 2, 0, PI / 2)), bone = M('#f8fafc');
        part(inner, ball, hat, -1, 78, 0).scale.set(18, 20, 20);
        part(inner, ball, gold, 7, 77, 0, 0, 0, -0.12).scale.set(7, 27, 36);
        part(inner, ball, hat, 9.5, 77, 0, 0, 0, -0.12).scale.set(7, 23.5, 32);
        part(inner, geo('pSkull', () => new T.SphereGeometry(5, 12, 10)), bone, 17.5, 89, 0).scale.set(0.5, 1, 1);
        for (const sd of [-1, 1]) {
          part(inner, geo('pBone', () => new T.BoxGeometry(1.6, 2.2, 19)), bone, 17, 84, 0, 0.45 * sd);
          part(inner, geo('pSocket', () => new T.SphereGeometry(1.3, 6, 6)), M('#0f172a'), 20, 90, 1.9 * sd);
        }
        part(inner, geo('pPatch', () => new T.SphereGeometry(8, 14, 10)), M('#0f172a'), 17.5, 66, 8);
        part(inner, geo('pStrap', () => new T.TorusGeometry(21.4, 1, 6, 24)), M('#0f172a'), 0, 70, 0, PI / 2);
        part(inner, geo('pBuckle', () => new T.BoxGeometry(3, 7, 9)), gold, 21, 22, 0);
        part(inner, geo('aShank', () => new T.CylinderGeometry(2.4, 2.4, 46, 8)), iron, -24, 44, 0);
        part(inner, geo('aStock', () => new T.CylinderGeometry(2, 2, 24, 8)), iron, -24, 60, 0, PI / 2);
        part(inner, geo('aRing', () => new T.TorusGeometry(5, 1.5, 6, 16)), iron, -24, 71, 0, 0, PI / 2);
        part(inner, geo('aArm', () => new T.TorusGeometry(17, 2.6, 6, 18, PI)), iron, -24, 38, 0, 0, PI / 2, PI);
      } },
      // 리프: 물안경 + 머리 위 지느러미
      reef: { build({ inner, part, M, geo }) {
        part(inner, geo('goggleBand', () => new T.TorusGeometry(21.6, 1.8, 6, 24)), M('#0c4a6e'), 0, 70, 0, PI / 2);
        for (const sd of [-1, 1]) part(inner, geo('goggle', () => new T.CylinderGeometry(6.5, 6.5, 4, 14)), M('#7dd3fc', { glow: 0.35 }), 19, 70, 8 * sd, 0, 0, PI / 2);
        part(inner, geo('fin', () => new T.ConeGeometry(9, 22, 4)), M('#0ea5e9'), -4, 88, 0, 0, 0, -0.5).scale.set(1.2, 1, 0.3);
      } },
      // 하늘: 깃털 머리띠 + 등에 화살통
      haneul: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('hband', () => new T.TorusGeometry(21.2, 2, 6, 24)), M('#a21caf'), 0, 74, 0, PI / 2);
        const fA = part(inner, geo('feather', () => new T.ConeGeometry(4, 26, 5)), M('#fdf4ff'), -10, 92, 8, 0.3, 0, 0.35);
        const fB = part(inner, geo('feather', () => new T.ConeGeometry(4, 26, 5)), M('#f0abfc'), -14, 90, 3, 0.1, 0, 0.5);
        part(inner, geo('quiver', () => new T.CylinderGeometry(6, 5, 30, 10)), M('#7c2d12'), -16, 38, -6, 0.35, 0, 0.2);
        for (let i = 0; i < 3; i++) part(inner, geo('qArrow', () => new T.ConeGeometry(2.2, 7, 4)), M('#fdf4ff'), -20 - i * 1.5, 56, -10 + i * 3, 0.35, 0, 0.2);
        anims.push((t) => { fA.rotation.x = 0.3 + Math.sin(t * 3) * 0.12; fB.rotation.x = 0.1 + Math.sin(t * 3 + 1) * 0.12; });
      } },
      // 쿠마: 곰 귀 + 주둥이 + 발톱
      kuma: { build({ inner, part, M, geo }) {
        for (const sd of [-1, 1]) {
          part(inner, geo('bearEar', () => new T.SphereGeometry(8, 12, 8)), M('#78350f'), -2, 81, 14 * sd);
          part(inner, geo('bearEarIn', () => new T.SphereGeometry(4.5, 10, 6)), M('#fda4af'), 2, 82, 14 * sd);
          for (let c = -1; c <= 1; c++) part(inner, geo('clawTip', () => new T.ConeGeometry(1.6, 7, 4)), M('#fef3c7'), 6, 22, (25 + c * 2.5) * sd, 0, 0, -PI / 2);
        }
        part(inner, geo('snout', () => new T.SphereGeometry(8, 12, 8)), M('#fcd34d'), 19, 58, 0).scale.set(0.8, 0.7, 1);
        part(inner, geo('nose', () => new T.SphereGeometry(3, 8, 6)), M('#1c1917'), 25, 60, 0);
      } },
      // 미스트: 후드 + 주위를 도는 작은 중력 구슬
      mist: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('hood', () => new T.ConeGeometry(25, 34, 16, 1, true)), M('#3730a3'), -3, 84, 0, 0, 0, 0.18);
        const orbs3 = [0, 1, 2].map(() => part(inner, geo('gOrb', () => new T.SphereGeometry(4.5, 10, 8)), M('#1e1b4b', { glow: 0.2 }), 0, 0, 0));
        const rings = orbs3.map((o) => part(o, geo('gRing', () => new T.TorusGeometry(7, 0.9, 5, 16)), M('#a5b4fc', { glow: 0.6 }), 0, 0, 0, PI / 2));
        anims.push((t) => orbs3.forEach((o, i) => { const a = t * 2 + i * 2.09; o.position.set(Math.cos(a) * 34, 50 + Math.sin(t * 3 + i) * 8, Math.sin(a) * 34); rings[i].rotation.y = t * 4; }));
      } },
      // 피코: 이마 고글 + 안테나 달린 백팩
      piko: { build({ inner, part, M, geo, anims }) {
        part(inner, geo('pBand', () => new T.TorusGeometry(21.4, 1.6, 6, 24)), M('#1f2937'), 0, 78, 0, PI / 2);
        for (const sd of [-1, 1]) part(inner, geo('pGog', () => new T.CylinderGeometry(5.5, 5.5, 5, 14)), M('#fbbf24', { glow: 0.3 }), 15, 81, 8 * sd, 0, 0, PI / 2 - 0.5);
        part(inner, geo('pack', () => new T.BoxGeometry(12, 24, 22)), M('#065f46'), -17, 36, 0);
        part(inner, geo('antenna', () => new T.CylinderGeometry(0.9, 0.9, 26, 6)), M('#94a3b8'), -20, 60, 6);
        const tip = part(inner, geo('antTip', () => new T.SphereGeometry(3, 8, 6)), M('#34d399', { glow: 0.9 }), -20, 74, 6);
        anims.push((t) => { tip.scale.setScalar(Math.sin(t * 8) > 0 ? 1.3 : 0.8); });
      } },
      sol: { build({ inner, part, M, geo, anims }) {
        const ring = new T.Group(); ring.position.set(-12, 66, 0); inner.add(ring);
        const gold = M('#fbbf24', { glow: 0.6 });
        part(ring, geo('sunDisk', () => new T.TorusGeometry(20, 2.5, 8, 30)), gold, 0, 0, 0, 0, PI / 2);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; part(ring, geo('ray', () => new T.ConeGeometry(3, 11, 5)), gold, 0, Math.cos(a) * 28, Math.sin(a) * 28, a); }
        anims.push((t) => { ring.rotation.x = t * 0.8; });
      } },
    };

    // 캐릭터
    const actors = new Map();
    // ───── 스킨 외형: 스킨마다 머리 장식·몸 장식·움직이는 효과가 따로 있어요 ─────
    const SKIN_LOOKS = {
      candy({ inner, part, SM, BM, geo, anims }) {
        [[17, 0], [13, 5.5], [8.5, 10.5]].forEach(([r, y], i) => part(inner, geo('cream' + i, () => new T.TorusGeometry(r, 4.4 - i * 0.6, 8, 22)), SM('#fff1f2'), 0, 83 + y, 0, PI / 2));
        part(inner, geo('cherry', () => new T.SphereGeometry(5.5, 12, 10)), SM('#e11d48', 0.25), 0, 100, 0);
        part(inner, geo('cherryStem', () => new T.CylinderGeometry(0.7, 0.7, 8, 5)), SM('#166534'), 1.5, 106, 0, 0, 0, -0.4);
        part(inner, geo('lolliStick', () => new T.CylinderGeometry(1.4, 1.4, 46, 6)), SM('#fef3c7'), -19, 52, -12, 0, 0, 0.25);
        const pop = part(inner, geo('lolli', () => new T.CylinderGeometry(13, 13, 4, 24)), SM('#f472b6', 0.15), -25, 78, -12, 0, 0, PI / 2);
        part(pop, geo('lolliSw', () => new T.TorusGeometry(8, 2, 6, 20)), SM('#fdf4ff'), 0, 2.3, 0, PI / 2);
        part(pop, geo('lolliSw2', () => new T.TorusGeometry(3.4, 1.6, 6, 14)), SM('#fdf4ff'), 0, 2.3, 0, PI / 2);
        const balls = ['#f9a8d4', '#a5f3fc', '#fde68a', '#c4b5fd'].map((c) => { const b = part(inner, geo('candyBall', () => new T.SphereGeometry(3.4, 10, 8)), BM(c), 0, 0, 0); b.userData.noOutline = true; return b; });
        anims.push((t) => { pop.rotation.x = Math.sin(t * 2) * 0.15; balls.forEach((b, i) => { const a = t * 1.3 + i * 1.57; b.position.set(Math.cos(a) * 33, 40 + Math.sin(t * 2 + i) * 14, Math.sin(a) * 33); }); });
      },
      ice({ inner, part, SM, BM, geo, anims }) {
        const cm = SM('#a5f3fc', 0.55);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * PI * 2, tall = i % 2 ? 1 : 1.5;
          const c = part(inner, geo('iceSpike', () => new T.ConeGeometry(3.6, 16, 5)), cm, Math.cos(a) * 12, 84 + tall * 3, Math.sin(a) * 12, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
          c.scale.y = tall;
        }
        part(inner, geo('iceGem', () => new T.OctahedronGeometry(5, 0)), SM('#ecfeff', 0.8), 0, 100, 0).scale.y = 1.6;
        for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) part(inner, geo('iceSh', () => new T.ConeGeometry(3, 15, 5)), cm, -3 + j * 5, 50, 20 * sd, sd * (0.7 + j * 0.25), 0, -0.3 + j * 0.3);
        const flakes = Array.from({ length: 6 }, () => { const f = part(inner, geo('flake', () => new T.OctahedronGeometry(2.6, 0)), BM('#f0f9ff'), 0, 0, 0); f.userData.noOutline = true; return f; });
        anims.push((t) => flakes.forEach((f, i) => { const a = -t * 1.1 + i * 1.05; f.position.set(Math.cos(a) * 34, 20 + ((t * 14 + i * 13) % 70), Math.sin(a) * 34); f.rotation.set(t * 3, t * 2, 0); }));
      },
      shadow({ inner, part, SM, BM, geo, anims }) {
        part(inner, geo('ninjaB', () => new T.TorusGeometry(21.6, 3, 6, 24)), SM('#0f0a1e'), 0, 73, 0, PI / 2);
        part(inner, geo('ninjaMask', () => new T.TorusGeometry(20.6, 4.6, 6, 24, PI)), SM('#1e1b4b'), 1, 56, 0, PI / 2, 0, -PI / 2);
        part(inner, geo('ninjaKnot', () => new T.SphereGeometry(4, 8, 6)), SM('#0f0a1e'), -22, 73, 0);
        const tails = [-1, 1].map((sd) => part(inner, geo('ninjaT', () => new T.BoxGeometry(3, 24, 1)), SM('#7c3aed', 0.3), -24, 64, 3 * sd, 0, 0, -0.5));
        const kun = [0, 1].map(() => part(inner, geo('kunai', () => new T.ConeGeometry(2.4, 13, 4)), SM('#e2e8f0', 0.2), 0, 0, 0));
        const smoke = Array.from({ length: 6 }, () => { const m = part(inner, geo('smk', () => new T.SphereGeometry(6, 8, 6)), BM('#2e1065'), 0, 0, 0); m.userData.noOutline = true; return m; });
        anims.push((t, en) => {
          const mv = Math.hypot(en.vx || 0, en.vy || 0) > 10 ? 1 : 0;
          tails.forEach((m, i) => { m.rotation.z = -(0.4 + mv * 0.8) - Math.sin(t * (mv ? 15 : 4) + i * 1.3) * 0.18; });
          kun.forEach((m, i) => { const a = t * 2.2 + i * PI; m.position.set(Math.cos(a) * 30, 60, Math.sin(a) * 30); m.rotation.set(0, -a, PI / 2); });
          smoke.forEach((m, i) => { const k = (t * 0.7 + i / 6) % 1; const a = i * 1.05; m.position.set(Math.cos(a) * 14, 4 + k * 40, Math.sin(a) * 14); m.scale.setScalar(Math.max(0.01, 1 - k) * 1.1); });
        });
      },
      lava({ inner, part, SM, BM, geo, anims }) {
        const fl = [['#f97316', 1.3, 0, 0], ['#ef4444', 1, 4, 7], ['#ef4444', 1, 4, -7], ['#fde047', 0.8, 2, 0]].map(([c, s, x, z]) => {
          const m = part(inner, geo('flame', () => new T.ConeGeometry(7, 22, 8)), SM(c, 0.95), x - 2, 90, z); m.scale.set(s, s, s); m.userData.noOutline = c === '#fde047'; return m;
        });
        for (let j = 0; j < 3; j++) part(inner, geo('rockHorn', () => new T.ConeGeometry(4.5, 16, 5)), SM('#292524'), -18, 60 - j * 12, 0, 0, 0, 1.2);
        const cr = SM('#fb923c', 1);
        [[0.6, 4], [-0.5, -5], [0.2, 0]].forEach(([rz, z], i) => { const m = part(inner, geo('crack', () => new T.BoxGeometry(1.6, 11, 1.6)), cr, 19.5, 26 + i * 7, z, 0, 0, rz); m.userData.noOutline = true; });
        const emb = Array.from({ length: 6 }, () => { const m = part(inner, geo('ember', () => new T.SphereGeometry(1.8, 6, 5)), BM('#fdba74'), 0, 0, 0); m.userData.noOutline = true; return m; });
        anims.push((t) => {
          fl.forEach((m, i) => { const base = i === 0 ? 1.3 : i === 3 ? 0.8 : 1; m.scale.y = base * (1 + Math.sin(t * 13 + i * 2) * 0.18); });
          emb.forEach((m, i) => { const k = (t * 0.8 + i / 6) % 1; const a = i * 1.1 + t; m.position.set(Math.cos(a) * 22, 30 + k * 80, Math.sin(a) * 22); m.scale.setScalar(Math.max(0.05, 1 - k)); });
        });
      },
      gold({ inner, part, SM, BM, geo, anims }) {
        const gm = SM('#facc15', 0.45);
        part(inner, geo('gCrown', () => new T.CylinderGeometry(15, 13, 10, 16, 1, true)), gm, 0, 86, 0);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI * 2;
          part(inner, geo('gSpike', () => new T.ConeGeometry(3.4, 10, 5)), gm, Math.cos(a) * 14, 95, Math.sin(a) * 14);
          part(inner, geo('gBall', () => new T.SphereGeometry(2, 8, 6)), SM('#fef9c3', 0.6), Math.cos(a) * 14, 100.5, Math.sin(a) * 14);
        }
        part(inner, geo('gGem', () => new T.OctahedronGeometry(3.4, 0)), SM('#e11d48', 0.5), 15, 87, 0);
        part(inner, geo('gGem2', () => new T.OctahedronGeometry(2.4, 0)), SM('#2563eb', 0.5), 10, 87, 10);
        part(inner, geo('gGem2', () => new T.OctahedronGeometry(2.4, 0)), SM('#2563eb', 0.5), 10, 87, -10);
        part(inner, geo('ruby', () => new T.OctahedronGeometry(6, 0)), SM('#dc2626', 0.55), 20, 40, 0).scale.set(0.6, 1.2, 1);
        part(inner, geo('chain', () => new T.TorusGeometry(19, 1.4, 6, 24, PI)), gm, 0, 52, 0, PI / 2 - 0.25, 0, -PI / 2);
        const sp = Array.from({ length: 5 }, () => { const m = part(inner, geo('spark', () => new T.OctahedronGeometry(2.8, 0)), BM('#fffbeb'), 0, 0, 0); m.userData.noOutline = true; return m; });
        anims.push((t) => sp.forEach((m, i) => { const ph = (t * 0.9 + i * 0.37) % 1.6; const a = i * 1.26 + Math.floor(t * 0.9 + i * 0.37) * 2.3; m.position.set(Math.cos(a) * 30, 25 + ((i * 17) % 60), Math.sin(a) * 30); m.scale.setScalar(ph < 0.5 ? Math.sin(ph / 0.5 * PI) * 1.3 : 0.01); m.rotation.y = t * 4; }));
      },
      galaxy({ inner, part, SM, BM, geo, anims }) {
        const ringA = part(inner, geo('satRing', () => new T.TorusGeometry(34, 1.8, 6, 40)), SM('#c084fc', 0.7), 0, 44, 0, PI / 2 - 0.35);
        const ringB = part(inner, geo('satRing2', () => new T.TorusGeometry(39, 0.9, 5, 40)), SM('#f0abfc', 0.7), 0, 44, 0, PI / 2 + 0.3);
        ringA.userData.noOutline = ringB.userData.noOutline = true;
        const pl = part(inner, geo('planet', () => new T.SphereGeometry(6, 14, 10)), SM('#60a5fa', 0.35), 0, 0, 0);
        part(pl, geo('plRing', () => new T.TorusGeometry(9.5, 1, 5, 24)), SM('#fde68a', 0.5), 0, 0, 0, PI / 2 - 0.4);
        const moon = part(inner, geo('moon', () => new T.SphereGeometry(3, 10, 8)), SM('#f1f5f9', 0.4), 0, 0, 0);
        const dots = Array.from({ length: 10 }, () => { const d = part(inner, geo('star', () => new T.OctahedronGeometry(1.8, 0)), BM('#e0e7ff'), 0, 0, 0); d.userData.noOutline = true; return d; });
        anims.push((t) => {
          ringA.rotation.z = t * 0.8; ringB.rotation.z = -t * 0.6;
          const a = t * 0.9; pl.position.set(Math.cos(a) * 16, 104 + Math.sin(t * 2) * 3, Math.sin(a) * 16); pl.rotation.y = t;
          const b = t * 2.6; moon.position.set(pl.position.x + Math.cos(b) * 15, pl.position.y + 2, pl.position.z + Math.sin(b) * 15);
          dots.forEach((d, i) => { const c = t * 0.9 + i * 0.63; d.position.set(Math.cos(c) * 27, 14 + ((t * 18 + i * 9) % 70), Math.sin(c) * 27); d.scale.setScalar(0.5 + Math.abs(Math.sin(t * 4 + i)) * 0.8); d.rotation.y = t * 3; });
        });
      },
      mecha({ inner, part, SM, BM, geo, anims }) {
        part(inner, capGeo(22.6, 'mHelm'), SM('#475569'), 0, 63, 0);
        part(inner, geo('mVisor', () => new T.CylinderGeometry(23.2, 23.2, 9, 20, 1, true, PI / 2 - 0.95, 1.9)), SM('#22d3ee', 1), 0, 67, 0).userData.noOutline = true;
        part(inner, geo('mFin', () => new T.BoxGeometry(22, 5, 2.4)), SM('#e2e8f0'), -2, 85, 0);
        const tips = [-1, 1].map((sd) => {
          part(inner, geo('mAnt', () => new T.CylinderGeometry(0.9, 0.9, 16, 6)), SM('#94a3b8'), -4, 90, 13 * sd, sd * 0.3, 0, 0);
          return part(inner, geo('mTip', () => new T.SphereGeometry(2.6, 8, 6)), SM('#f43f5e', 1), -4, 98, 15.5 * sd);
        });
        for (const sd of [-1, 1]) part(inner, geo('mPlate', () => new T.BoxGeometry(18, 7, 12)), SM('#64748b'), 0, 50, 22 * sd, sd * -0.3, 0, 0);
        part(inner, geo('mPack', () => new T.BoxGeometry(12, 26, 26)), SM('#334155'), -19, 38, 0);
        const fl = [-1, 1].map((sd) => {
          part(inner, geo('mJet', () => new T.CylinderGeometry(5, 6, 14, 10)), SM('#64748b'), -24, 26, 8 * sd);
          const f = part(inner, geo('mFlame', () => new T.ConeGeometry(4.6, 18, 8)), SM('#38bdf8', 1), -24, 12, 8 * sd, PI, 0, 0); f.userData.noOutline = true; return f;
        });
        part(inner, geo('mCore', () => new T.CylinderGeometry(5, 5, 2, 12)), SM('#22d3ee', 1), 20, 36, 0, 0, 0, PI / 2);
        anims.push((t, en) => {
          const mv = Math.hypot(en.vx || 0, en.vy || 0) > 10 ? 1 : 0.45;
          fl.forEach((f, i) => { f.scale.set(1, mv * (0.8 + Math.abs(Math.sin(t * 25 + i)) * 0.5), 1); f.position.y = 18 - 9 * f.scale.y; });
          tips.forEach((m, i) => m.scale.setScalar(Math.sin(t * 6 + i * PI) > 0 ? 1.2 : 0.7));
        });
      },
      dragon({ inner, part, SM, BM, geo, anims }) {
        const hm = SM('#fde68a', 0.25);
        for (const sd of [-1, 1]) {
          const h = part(inner, geo('dHorn', () => new T.ConeGeometry(3.8, 20, 7)), hm, -6, 84, 12 * sd, sd * 0.35, 0, 0.95);
          part(h, geo('dHornTip', () => new T.ConeGeometry(2.2, 9, 6)), hm, 0, 12, 0, 0, 0, 0.5);
        }
        for (let j = 0; j < 4; j++) part(inner, geo('dSpike', () => new T.ConeGeometry(3.4, 10, 5)), SM('#fbbf24'), -20 + j * 0.5, 74 - j * 14, 0, 0, 0, 1.25);
        const wShape = new T.Shape();
        wShape.moveTo(0, 0); wShape.lineTo(38, 14); wShape.lineTo(46, 2); wShape.lineTo(36, -2); wShape.lineTo(30, -14); wShape.lineTo(20, -8); wShape.lineTo(12, -18); wShape.lineTo(4, -8);
        const wm = SM('#047857', 0.15); wm.side = T.DoubleSide;
        const wings = [-1, 1].map((sd) => {
          const hold = new T.Group(); hold.position.set(-17, 56, 6 * sd); hold.rotation.set(0, -sd * PI / 2 + sd * 0.35, 0); inner.add(hold);
          const w = part(hold, geo('dWing', () => new T.ShapeGeometry(wShape)), wm, 0, 0, 0);
          part(hold, geo('dWingBone', () => new T.CylinderGeometry(1.4, 1.1, 40, 6)), SM('#065f46'), 19, 7, 0, 0, 0, -1.2);
          return hold;
        });
        const tail = [];
        let prev = inner;
        [[7, -18, 14], [5.5, -10, 0], [4.2, -9, 0], [3.2, -8, 0]].forEach(([r, dx, y], i) => {
          const g = new T.Group(); g.position.set(dx, i === 0 ? y : 0, 0); prev.add(g);
          part(g, geo('dTail' + i, () => new T.SphereGeometry(r, 10, 8)), SM(i % 2 ? '#10b981' : '#059669'), 0, 0, 0);
          tail.push(g); prev = g;
        });
        part(prev, geo('dTailTip', () => new T.ConeGeometry(3.6, 10, 4)), SM('#fbbf24'), -6, 0, 0, 0, 0, PI / 2);
        anims.push((t, en) => {
          const mv = Math.hypot(en.vx || 0, en.vy || 0) > 10 ? 1 : 0;
          wings.forEach((w, i) => { w.rotation.z = Math.sin(t * (mv ? 11 : 3.5)) * (mv ? 0.45 : 0.2) * (i ? 1 : -1) * -1; });
          tail.forEach((g, i) => { g.rotation.y = Math.sin(t * 4 - i * 0.8) * 0.35; g.rotation.z = i === 0 ? 0.25 : 0.12; });
        });
      },
    };
    function makeActor(e) {
      const g = new T.Group();
      const shadow = flat(new T.Mesh(G.circle, basic('#000000', 0.28)));
      shadow.position.y = 0.6; shadow.scale.setScalar(e.r * 1.1);
      const ring = flat(new T.Mesh(G.ring, basic(TEAM_COLOR[e.team], 0.95)));
      ring.position.y = 1; ring.scale.setScalar(e.r + 2);
      g.add(shadow, ring);
      const rig = new T.Group();
      g.add(rig);
      const SK = e.skin && e.skin !== 'base' ? skinById(e.skin) : null;
      const body = toon(SK ? SK.body : e.hero.color);
      const dark = toon('#1e293b');
      const white = toon('#ffffff');
      const mats = [body, dark, white];
      const limbs = {}, anims = [];
      const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); rig.add(m); return m; };
      if (e.isTurret) {
        add(new T.CylinderGeometry(20, 24, 24, 12), dark, 0, 12, 0);
        add(new T.BoxGeometry(28, 18, 28), body, 0, 32, 0);
        add(new T.BoxGeometry(32, 8, 8), dark, 24, 32, 0);
      } else {
        // 몸 전체 회전(구르기·회전)을 무게중심에서 하기 위한 피벗
        const pivot = new T.Group(); pivot.position.y = 36; rig.add(pivot);
        const inner = new T.Group(); inner.position.y = -36; pivot.add(inner);
        const limbMat = toon(SK ? SK.limb : new T.Color(e.hero.color).multiplyScalar(0.68));
        mats.push(limbMat);
        const put = (parent, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
        const joint = (x, y, z) => { const j = new T.Group(); j.position.set(x, y, z); inner.add(j); return j; };
        const look = LOOKS[e.hero.id] || {};
        const torso = put(inner, G.torso2, body, 0, 30, 0);
        if (look.torso) torso.scale.set(...look.torso);
        put(inner, G.head, body, 0, 62, 0);
        // 스킨: 눈 색(빛나는 눈) · 손 · 신발
        const eyeMat = SK && SK.eye ? toon(SK.eye, { emissive: new T.Color(SK.eye).multiplyScalar(0.75) }) : white;
        const handMat = SK && SK.hand ? toon(SK.hand) : white;
        const bootMat = SK && SK.boot ? toon(SK.boot) : dark;
        for (const m of [eyeMat, handMat, bootMat]) if (!mats.includes(m)) mats.push(m);
        if (!look.noEyes && !(SK && SK.visor)) {
          const eyeParts = [];
          for (const s of [-1, 1]) {
            eyeParts.push(put(inner, G.eye, eyeMat, 16, 66, 8 * s), put(inner, G.pupil, dark, 20.5, 66, 8 * s));
            const gl = put(inner, G.glint, white, 23.2, 68.2, 8 * s - 1.6); eyeParts.push(gl);
            // 눈썹 (살짝 찌푸린 자신감 있는 표정)
            const brow = put(inner, G.brow, dark, 19.5, 74.5, 8.5 * s);
            brow.rotation.x = 0.28 * s; brow.rotation.z = -0.15;
          }
          // 눈 깜빡임
          const seed = Math.random() * 10;
          anims.push((t) => {
            const ph = (t + seed) % 4.2, sy = ph < 0.12 ? 0.12 : 1;
            for (const m of eyeParts) m.scale.y = sy;
          });
        }
        // 등급 배지 (가슴)
        const badge = toon(rarityOf(e.hero.rarity).color, { emissive: new T.Color(rarityOf(e.hero.rarity).color).multiplyScalar(0.35) });
        mats.push(badge);
        put(inner, G.badge, badge, 16.5, 36, 0);
        // 캐릭터별 장식
        // 스킨이 있으면 캐릭터 장식도 스킨 색으로 물들임 (밝기는 유지)
        const tintA = SK && SK.tint ? new T.Color(SK.tint[0]) : null, tintB = SK && SK.tint ? new T.Color(SK.tint[1]) : null;
        const tintOf = (c) => { if (!tintA) return c; const col = new T.Color(c); const l = col.r * 0.3 + col.g * 0.59 + col.b * 0.11; return tintA.clone().lerp(tintB, Math.min(1, l * 1.1)); };
        const part = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
          const m = put(parent, geo, mat, x, y, z); m.rotation.set(rx, ry, rz); return m;
        };
        if (look.build) {
          const M = (color, o = {}) => {
            const c = tintOf(color);
            const m = toon(c, { ...(o.glow ? { emissive: new T.Color(c).multiplyScalar(o.glow) } : {}) });
            mats.push(m); return m;
          };
          // 머리 장식이 있는 스킨은 캐릭터 원래 모자(머리 위 장식) 대신 스킨 장식을 씀
          const hidden = new T.Group();
          const lookPart = SK && SK.hat
            ? (parent, geo, mat, x, y, z, rx, ry, rz) => (parent === inner && y >= 76 ? hidden : part(parent, geo, mat, x, y, z, rx, ry, rz))
            : part;
          look.build({ inner, part: lookPart, M, geo: GC, anims, head: { y: 62, r: 21 } });
        }
        if (SK && SKIN_LOOKS[SK.id]) {
          const SM = (color, glow = 0) => { const m = toon(color, glow ? { emissive: new T.Color(color).multiplyScalar(glow) } : {}); mats.push(m); return m; };
          const BM = (color) => { const m = new T.MeshBasicMaterial({ color, transparent: true }); mats.push(m); return m; };
          SKIN_LOOKS[SK.id]({ inner, part, SM, BM, geo: GC, anims, e });
        }
        // 팔 (어깨 관절) — 오른팔(+z)이 무기를 든다
        const armL = joint(0, 42, -22), armR = joint(0, 42, 22);
        for (const a of [armL, armR]) { put(a, G.arm, limbMat, 0, -9, 0); put(a, G.hand, handMat, 0, -20, 0); }
        put(armR, G.held, dark, 0, -28, 0);
        // 다리 (엉덩이 관절)
        const legL = joint(0, 17, -11), legR = joint(0, 17, 11);
        for (const l of [legL, legR]) { put(l, G.leg, limbMat, 0, -6.5, 0); put(l, G.boot, bootMat, 5, -13, 0); }
        Object.assign(limbs, { pivot, armL, armR, legL, legR, inner });
        // 진화 장비: 2단계 어깨 갑옷 · 3단계 떠다니는 에너지 구슬 · 4단계 망토 · 5단계 황금 왕관 고리
        // 6단계 구슬 셋 · 7단계 빛의 날개 · 8단계 날개 테두리 · 9단계 두 겹 왕관 · 10단계 무지개 초월
        const lv = e.evo || 1;
        if (lv >= 2 && !e.isClone) {
          const ec = e.evoSkill ? EVO_SKILLS[e.evoSkill].color : e.hero.color;
          const armor = toon(lv >= 5 ? '#facc15' : ec, { emissive: new T.Color(lv >= 5 ? '#facc15' : ec).multiplyScalar(0.18) });
          mats.push(armor);
          for (const sd of [-1, 1]) {
            const pad = put(inner, G.pad, armor, 0, 47, 21 * sd); pad.rotation.x = -0.35 * sd;
            put(inner, G.padRim, dark, 0, 44.5, 22 * sd).rotation.x = -0.35 * sd;
          }
          if (lv >= 3) {
            const wm = new T.MeshBasicMaterial({ color: ec, transparent: true, opacity: 0.9 }); mats.push(wm);
            const core = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true }); mats.push(core);
            const nw = lv >= 6 ? 3 : 2;
            const wisps = Array.from({ length: nw }, () => { const w = put(inner, G.wisp, wm, 0, 0, 0); w.userData.noOutline = true; const c = put(w, G.wispCore, core, 0, 0, 0); c.userData.noOutline = true; return w; });
            anims.push((t) => wisps.forEach((w, i) => {
              const a = t * 2.4 + i * (Math.PI * 2 / nw);
              w.position.set(Math.cos(a) * 30, 80 + Math.sin(t * 3 + i) * 6, Math.sin(a) * 30);
              w.scale.setScalar(1 + Math.sin(t * 8 + i * 2) * 0.2);
            }));
          }
          if (lv >= 4) {
            const capeMat = toon(new T.Color(ec).multiplyScalar(0.7), { side: T.DoubleSide }); mats.push(capeMat);
            const capeHolder = new T.Group(); capeHolder.position.set(-13, 48, 0); inner.add(capeHolder);
            const cape = put(capeHolder, G.cape, capeMat, 0, -20, 0); cape.rotation.y = Math.PI / 2; cape.userData.noOutline = true;
            const trim = toon(lv >= 5 ? '#facc15' : '#f8fafc', { side: T.DoubleSide }); mats.push(trim);
            const tr = put(capeHolder, G.capeTrim, trim, 0, -40, 0); tr.rotation.y = Math.PI / 2; tr.userData.noOutline = true;
            anims.push((t, en) => {
              const mv = Math.hypot(en.vx || 0, en.vy || 0) > 10 ? 1 : 0;
              capeHolder.rotation.z = -(0.12 + mv * 0.45) - Math.sin(t * (mv ? 12 : 3)) * (mv ? 0.12 : 0.05);
            });
          }
          if (lv >= 5) {
            const gold = toon('#facc15', { emissive: new T.Color('#f59e0b').multiplyScalar(0.55) }); mats.push(gold);
            const halo = new T.Group(); halo.position.y = 102; rig.add(halo);
            const ringM = new T.Mesh(G.crown, gold); ringM.rotation.x = Math.PI / 2; halo.add(ringM);
            for (let i = 0; i < 5; i++) {
              const sp = new T.Mesh(G.crownSpike, gold); const a = (i / 5) * Math.PI * 2;
              sp.position.set(Math.cos(a) * 13, 5, Math.sin(a) * 13); halo.add(sp);
            }
            anims.push((t) => { halo.rotation.y = t * 1.2; halo.position.y = 102 + Math.sin(t * 2.5) * 3; });
            if (lv >= 9) {
              const ring2 = new T.Mesh(G.crown, gold); ring2.rotation.x = Math.PI / 2; ring2.scale.setScalar(1.35); ring2.position.y = -4; halo.add(ring2);
              anims.push((t) => { ring2.rotation.z = -t * 2; });
            }
            if (lv >= 10) {
              // 초월: 왕관 색이 무지개로 돌고, 발밑에 무지개 고리
              const rb = new T.MeshBasicMaterial({ color: '#ff0000', transparent: true, opacity: 0.85 }); mats.push(rb);
              G.rainbowRing = G.rainbowRing || new T.TorusGeometry(36, 2.6, 6, 48);
              const ring = new T.Mesh(G.rainbowRing, rb); ring.rotation.x = Math.PI / 2; ring.position.y = 3; ring.userData.noOutline = true; rig.add(ring);
              const hsl = new T.Color();
              anims.push((t) => {
                hsl.setHSL((t * 0.25) % 1, 0.9, 0.6); rb.color.copy(hsl);
                gold.color.setHSL((t * 0.25 + 0.5) % 1, 0.85, 0.62);
                ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06); ring.rotation.z = t;
              });
            }
          }
          if (lv >= 7) {
            // 빛의 날개: 여러 겹 깃털이 부채처럼 펼쳐지고 날갯짓하며 빛가루를 흩뿌림
            //   7 기본 깃털 날개 · 8 금빛 테두리 + 빛가루 · 9 더 크고 깃털 한 줄 더 · 10 무지개로 빛나는 날개
            if (!G.glowTex) {
              const cv = document.createElement('canvas'); cv.width = cv.height = 64;
              const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
              gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
              cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
              G.glowTex = new T.CanvasTexture(cv);
            }
            // 깃털 모양(밑동 → 끝으로 갈수록 색이 진해짐)
            const featherGeo = (len, wid) => {
              const s = new T.Shape();
              s.moveTo(0, 0);
              s.quadraticCurveTo(wid, len * 0.35, wid * 0.55, len * 0.82);
              s.quadraticCurveTo(wid * 0.2, len * 1.02, 0, len);
              s.quadraticCurveTo(-wid * 0.45, len * 0.6, -wid * 0.35, len * 0.2);
              s.quadraticCurveTo(-wid * 0.2, len * 0.04, 0, 0);
              const gm = new T.ShapeGeometry(s, 6), pos = gm.attributes.position, col = [];
              for (let i = 0; i < pos.count; i++) { const k = clamp(pos.getY(i) / len, 0, 1); const v = 1 - k * 0.55; col.push(v, v, v); }
              gm.setAttribute('color', new T.Float32BufferAttribute(col, 3));
              return gm;
            };
            G.featherL = G.featherL || featherGeo(34, 7);
            G.featherM = G.featherM || featherGeo(24, 6.5);
            G.featherS = G.featherS || featherGeo(15, 6);
            const base = new T.Color(ec), light = base.clone().lerp(new T.Color('#ffffff'), 0.55);
            const fm = (color, opacity, add) => {
              const m = new T.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, side: T.DoubleSide, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending });
              mats.push(m); return m;
            };
            const priMat = fm(base.clone().lerp(new T.Color('#ffffff'), 0.25), 0.85);
            const covMat = fm(light, 0.95);
            const glowMat = fm(light, 0.35, true);
            const rimMat = lv >= 8 ? fm(new T.Color('#fde68a'), 0.75, true) : null;
            const sprMat = new T.SpriteMaterial({ map: G.glowTex, color: light, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); mats.push(sprMat);
            const big = lv >= 9 ? 1.42 : 1.2;
            const nPri = lv >= 9 ? 8 : 7;
            const wings = [-1, 1].map((sd) => {
              const hold = new T.Group(); hold.position.set(-14, 64, 5 * sd); inner.add(hold);
              // 날개 판: 안쪽 +X가 몸 바깥, +Y가 위 (살짝 뒤로 젖힘)
              const wg = new T.Group(); wg.rotation.y = -sd * (Math.PI / 2 + 0.38); wg.scale.setScalar(big); hold.add(wg);
              const pri = [], cov = [];
              // 큰 깃털(바깥) — 수평에 가까운 것부터 위쪽까지 부채꼴
              for (let i = 0; i < nPri; i++) {
                const k = i / (nPri - 1), a = -1.42 + k * 1.3;
                const piv = new T.Group(); piv.position.set(4 + k * 9, 2 + k * 5, 0); wg.add(piv);
                const sc = 1.15 - Math.abs(k - 0.35) * 0.55;
                const f = new T.Mesh(G.featherL, priMat); f.scale.set(1, sc, 1); f.userData.noOutline = true; piv.add(f);
                const gl = new T.Mesh(G.featherL, glowMat); gl.scale.set(1.5, sc * 1.08, 1); gl.position.z = -0.6; gl.userData.noOutline = true; piv.add(gl);
                if (rimMat) { const r = new T.Mesh(G.featherL, rimMat); r.scale.set(1.25, sc * 1.05, 1); r.position.z = -0.3; r.userData.noOutline = true; piv.add(r); }
                piv.rotation.z = a; pri.push({ piv, a, k });
              }
              // 중간 깃털 한 줄(9단계부터)
              if (lv >= 9) for (let i = 0; i < 6; i++) {
                const k = i / 5, a = -1.3 + k * 1.15;
                const f = new T.Mesh(G.featherM, priMat); f.position.set(3 + k * 7, 2 + k * 4, 0.4); f.rotation.z = a; f.userData.noOutline = true; wg.add(f);
              }
              // 작은 덮깃(안쪽, 밝은 색)
              for (let i = 0; i < 5; i++) {
                const k = i / 4, a = -1.25 + k * 1.1;
                const f = new T.Mesh(G.featherS, covMat); f.position.set(1 + k * 6, 1 + k * 4, 0.8); f.rotation.z = a; f.userData.noOutline = true; wg.add(f);
                cov.push(f);
              }
              // 날개 뿌리의 빛
              const core = new T.Sprite(sprMat); core.scale.set(22, 22, 1); core.position.set(4, 5, 1); wg.add(core);
              // 빛가루(8단계부터): 날개 끝에서 흩날림
              const dust = [];
              if (lv >= 8) for (let i = 0; i < 7; i++) {
                const m = new T.SpriteMaterial({ map: G.glowTex, color: lv >= 8 ? '#fde68a' : light, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); mats.push(m);
                const s = new T.Sprite(m); wg.add(s); dust.push({ s, m, ph: i / 7, i });
              }
              return { hold, wg, sd, pri, dust };
            });
            const hsl = new T.Color();
            anims.push((t) => {
              const flap = Math.sin(t * 4.2);
              for (const { hold, sd, pri, dust } of wings) {
                // 날갯짓: 위아래로 흔들고, 내려칠 때 깃털이 활짝 펴짐
                hold.rotation.x = sd * (0.12 + flap * 0.22);
                hold.rotation.y = sd * Math.sin(t * 4.2 + 0.6) * 0.08;
                for (const p of pri) p.piv.rotation.z = p.a - (1 - p.k) * (0.12 + flap * 0.1) + Math.sin(t * 6 + p.k * 4) * 0.025;
                for (const d of dust) {
                  const q = (t * 0.55 + d.ph) % 1, ang = -1.3 + ((d.i * 0.37) % 1) * 1.2;
                  const r = 26 + q * 22;
                  d.s.position.set(Math.cos(ang + Math.PI / 2) * -r * 0.2 + Math.sin(-ang) * r, Math.cos(ang) * r - q * 10, -q * 6);
                  const sz = 5 * (1 - q) + 1.5; d.s.scale.set(sz, sz, 1);
                  d.m.opacity = (1 - q) * 0.9;
                  if (lv >= 10) d.m.color.setHSL((t * 0.4 + d.ph) % 1, 0.9, 0.7);
                }
              }
              glowMat.opacity = 0.28 + Math.sin(t * 3) * 0.1;
              if (rimMat) rimMat.opacity = 0.6 + Math.sin(t * 3 + 1) * 0.2;
              if (lv >= 10) {
                // 초월: 날개 색이 무지개처럼 천천히 바뀜
                hsl.setHSL((t * 0.12) % 1, 0.85, 0.66); priMat.color.copy(hsl);
                hsl.setHSL((t * 0.12 + 0.08) % 1, 0.9, 0.82); covMat.color.copy(hsl); glowMat.color.copy(hsl); sprMat.color.copy(hsl);
              }
            });
          }
        }
        // 높은 등급: 주위를 도는 보석 + (전설) 발밑 빛
        const nfx = RARE_FX[e.hero.rarity] || 0;
        if (nfx && !e.isClone) {
          const rc = rarityOf(e.hero.rarity).color;
          const gm = toon(rc, { emissive: new T.Color(rc).multiplyScalar(0.6) });
          mats.push(gm);
          const gems = [];
          for (let i = 0; i < nfx; i++) { const m = new T.Mesh(G.gem, gm); m.userData.noOutline = true; rig.add(m); gems.push(m); }
          anims.push((t) => gems.forEach((m, i) => {
            const a = t * 1.6 + (i / nfx) * Math.PI * 2;
            m.position.set(Math.cos(a) * 38, 22 + Math.sin(t * 2.4 + i * 1.7) * 9, Math.sin(a) * 38);
            m.rotation.y = t * 3;
          }));
          if (e.hero.rarity === 'legend') {
            const glow = flat(new T.Mesh(G.circle, new T.MeshBasicMaterial({ color: rc, transparent: true, opacity: 0.3, depthWrite: false })));
            glow.position.y = 1.4; glow.userData.noOutline = true; g.add(glow);
            anims.push((t) => { const k = 1 + Math.sin(t * 3) * 0.08; glow.scale.setScalar((e.r + 18) * k); glow.material.opacity = 0.22 + Math.sin(t * 3) * 0.08; });
          }
        }
      }
      // 만화풍 외곽선: 뒷면만 그린 살짝 큰 껍데기
      const olMat = new T.MeshBasicMaterial({ color: '#0b1020', side: T.BackSide, transparent: true });
      mats.push(olMat);
      const skipOl = new Set([G.eye, G.pupil, G.glint, G.badge, G.gem]);
      const olList = [];
      rig.traverse((o) => { if (o.isMesh && !skipOl.has(o.geometry) && !o.userData.noOutline) olList.push(o); });
      for (const m of olList) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const rad = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z);
        const ol = new T.Mesh(m.geometry, olMat);
        ol.scale.setScalar(clamp(1 + 1.7 / Math.max(rad, 1), 1.04, 1.45));
        ol.userData.noOutline = true;
        m.add(ol);
      }
      const shield = new T.Mesh(G.sphere, new T.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.25, depthWrite: false }));
      shield.scale.setScalar(50); shield.position.y = 44; shield.visible = false;
      g.add(shield);
      const hex = new T.Mesh(G.hexShield, new T.MeshBasicMaterial({ color: '#dbeafe', wireframe: true, transparent: true, opacity: 0.55, depthWrite: false }));
      hex.scale.setScalar(1 / 50 * 1.0); shield.add(hex);
      anims.push((t) => { hex.rotation.y = t * 0.8; hex.rotation.x = t * 0.3; hex.material.opacity = 0.4 + Math.sin(t * 6) * 0.15; });
      const ice = new T.Mesh(G.iceBox, new T.MeshLambertMaterial({ color: '#bae6fd', transparent: true, opacity: 0.5, emissive: 0x0c4a6e, depthWrite: false }));
      ice.position.y = 42; ice.visible = false; g.add(ice);
      const skinGlow = (() => { const k = e.skin && e.skin !== 'base' ? skinById(e.skin) : null; return k && k.glow ? new T.Color(k.glow).getHex() : 0; })();
      g.userData = { rig, mats, body, shield, limbs, anims, ice, born: now, skinGlow };
      scene.add(g);
      return g;
    }
    // 팔다리 애니메이션. 팔·다리는 아래를 향해 있고, z축 +회전 = 앞으로 들기.
    // 몸통 피벗은 z축 +회전 = 뒤로 젖히기.
    const ease = (p) => 1 - Math.pow(1 - p, 3);
    function poseActor(e, L, moving) {
      const { pivot, armL, armR, legL, legR } = L;
      pivot.rotation.set(0, 0, 0);
      armL.rotation.set(0.22, 0, 0.15);
      armR.rotation.set(-0.12, 0, 1.25);
      legL.rotation.set(0.05, 0, 0); legR.rotation.set(-0.05, 0, 0);
      const t = paused ? 0 : now;
      if (moving && !paused) {
        const w = Math.sin(t * 13);
        legL.rotation.z = w * 0.75; legR.rotation.z = -w * 0.75;
        armL.rotation.z = 0.15 - w * 0.6;
        armR.rotation.z = 1.25 + w * 0.08;
        pivot.rotation.z = -0.08;
      } else if (e === showcase || e === buddy) {
        armL.rotation.z = 0.15 + Math.sin(t * 2.2) * 0.12;
        armL.rotation.x = 0.22 + Math.sin(t * 1.7) * 0.06;
      }
      const shot = now - (e.lastShot ?? -9);
      if (shot < 0.14) {
        const r = 1 - shot / 0.14;
        armR.rotation.z = 1.55 + r * 0.45;
        pivot.rotation.z += r * 0.08;
      }
      // 체술 포즈
      const pe = e.techPose ? (now - e.techT0) / e.techDur : 2;
      if (e.techPose && pe >= 0 && pe < 1) {
        const p = pe, q = Math.sin(Math.PI * p);
        switch (e.techPose) {
          case 'kick':
            legR.rotation.z = 1.75 * q; legL.rotation.z = -0.25 * q;
            pivot.rotation.z = 0.32 * q;
            armL.rotation.z = -0.7 * q; armL.rotation.x = 0.22 + 0.5 * q;
            break;
          case 'uppercut': {
            const k = ease(Math.min(1, p * 1.6));
            armL.rotation.set(0, -0.35 * (1 - k), -0.6 + 3.5 * k);
            pivot.rotation.z = p < 0.3 ? -0.25 * (p / 0.3) : -0.25 + 0.55 * ease((p - 0.3) / 0.7) * q;
            legL.rotation.z = 0.4 * q; legR.rotation.z = -0.35 * q;
            break;
          }
          case 'grab':
            if (p < 0.45) {
              const k = ease(p / 0.45);
              armL.rotation.set(0, -0.3 * k, 0.15 + 1.4 * k);
              armR.rotation.set(0, 0.3 * k, 1.25 + 0.3 * k);
              pivot.rotation.z = -0.25 * k;
            } else {
              const k = ease((p - 0.45) / 0.55);
              armL.rotation.set(0, -0.3, 1.55 + 1.5 * k);
              armR.rotation.set(0, 0.3, 1.55 + 1.5 * k);
              pivot.rotation.z = -0.25 + 0.6 * k * (1 - k) * 2;
            }
            break;
          case 'spin':
            pivot.rotation.y = Math.PI * 2 * ease(p);
            armL.rotation.set(1.45 * q, 0, 0.2); armR.rotation.set(-1.45 * q, 0, 0.6);
            legR.rotation.x = -1.1 * q;
            break;
          case 'palm': {
            const k = p < 0.35 ? ease(p / 0.35) : 1 - ease((p - 0.35) / 0.65) * 0.6;
            armL.rotation.set(0, -0.28 * k, 0.15 + 1.45 * k);
            armR.rotation.set(0, 0.28 * k, 1.25 + 0.35 * k);
            pivot.rotation.z = -0.3 * k;
            legL.rotation.z = 0.5 * k; legR.rotation.z = -0.4 * k;
            break;
          }
          case 'slam':
            if (p < 0.75) {
              const k = ease(p / 0.75);
              armL.rotation.set(0.3, 0, 0.15 + 2.85 * k); armR.rotation.set(-0.3, 0, 1.25 + 1.75 * k);
              legL.rotation.z = legR.rotation.z = 0.9 * k;
              pivot.rotation.z = 0.15 * k;
            } else {
              const k = ease((p - 0.75) / 0.25);
              armL.rotation.set(0.3, 0, 3 - 2.2 * k); armR.rotation.set(-0.3, 0, 3 - 2.2 * k);
              legL.rotation.z = legR.rotation.z = 0.9 * (1 - k);
              pivot.rotation.z = 0.15 - 0.45 * k;
            }
            break;
          case 'roll':
            pivot.rotation.z = -Math.PI * 2 * ease(p);
            armL.rotation.z = armR.rotation.z = 1.3; legL.rotation.z = legR.rotation.z = 1.2;
            break;
          case 'counter':
            break;
        }
      }
      if (e.counterT > 0) {
        const f = Math.sin(now * 20) * 0.05;
        armL.rotation.set(0, -0.75, 1.95 + f); armR.rotation.set(0, 0.75, 1.95 - f);
        legL.rotation.set(0.35, 0, 0.25); legR.rotation.set(-0.35, 0, -0.2);
        pivot.rotation.z = -0.1;
      }
      if (e.stunT > 0) {
        pivot.rotation.z = Math.sin(now * 9) * 0.16;
        pivot.rotation.x = Math.cos(now * 7) * 0.14;
        armL.rotation.set(0.5, 0, 0.05); armR.rotation.set(-0.5, 0, 0.3);
      } else if (Math.hypot(e.kbx || 0, e.kby || 0) > 300) {
        const f = Math.sin(now * 32);
        armL.rotation.set(0.6, 0, 2.6 + f * 0.4); armR.rotation.set(-0.6, 0, 2.6 - f * 0.4);
        legL.rotation.z = 0.5 + f * 0.3; legR.rotation.z = 0.5 - f * 0.3;
        // 넉백 방향 기준으로 젖히기 (조준 방향과 무관하게 뒤로)
        const back = Math.cos(Math.atan2(e.kby, e.kbx) - e.aim);
        pivot.rotation.z = 0.45 * back;
      }
    }
    function syncActors() {
      const seen = new Set();
      for (const e of entities) {
        if (!e.alive) continue;
        let g = actors.get(e);
        if (!g) { g = makeActor(e); actors.set(e, g); }
        seen.add(e);
        const ud = g.userData;
        g.visible = !(e.team !== 0 && (e.inBush || e.cloakT > 0) && player && !canSee(player, e));
        g.position.set(e.x, 0, e.y);
        ud.rig.rotation.y = -e.aim;
        const moving = Math.hypot(e.vx || 0, e.vy || 0) > 10;
        ud.rig.position.y = (moving && !paused ? Math.abs(Math.sin(now * 14)) * 4 : 0)
          + (e.jumpT > 0 ? Math.sin((1 - e.jumpT / 0.42) * Math.PI) * 70 : 0)
          + (e === showcase || e === buddy ? Math.abs(Math.sin(now * 2.2 + (e === buddy ? 1 : 0))) * 6 : 0);
        // 내 공격에 맞으면 맞은 방향으로 움찔 밀렸다가 돌아옴 (보이는 모습만)
        const rc = e.recoil, ru = rc ? Math.max(0, 1 - (performance.now() - rc.t) / 170) : 0, push = ru ? Math.sin(ru * Math.PI * 0.5) * ru * (8 + 12 * rc.p) : 0;
        ud.rig.position.x = push ? Math.cos(rc.a) * push : 0; ud.rig.position.z = push ? Math.sin(rc.a) * push : 0;
        const op = (e.team === 0 && e.inBush ? 0.5 : 1) * (e.isClone ? 0.6 : 1) * (e.cloakT > 0 ? (e.isClone ? 0.6 : 0.28) : 1); // 내 분신은 은신해도 나에게는 잘 보이게
        for (const m of ud.mats) m.opacity = op;
        ud.body.emissive.setHex(e.flash > 0 ? 0xffffff : e.frozenT > 0 ? 0x0c4a6e : e.burnT > 0 ? 0x7c2d12 : e.slowT > 0 ? 0x1e4a7a : e.isClone ? (e.cloakT > 0 ? 0x7c3aed : 0x3b0764) : (ud.skinGlow ? (Math.sin(now * 3) > -0.2 ? ud.skinGlow : 0x000000) : 0x000000));
        if (ud.ice) ud.ice.visible = e.frozenT > 0;
        // 등장 시 톡 튀어나오기 + 맞으면 찌그러짐 + 숨쉬기
        const age = Math.max(0, now - ud.born), pop = age < 0.3 ? 1 + 1.6 * Math.pow(age / 0.3 - 1, 3) + 0.6 * Math.pow(age / 0.3 - 1, 2) : 1;
        if (e.flash > 0 || ru > 0.4) { const q = ru ? 0.6 + 0.9 * rc.p : 1; ud.rig.scale.set((1 + 0.12 * q) * pop, (1 - 0.14 * q) * pop, (1 + 0.12 * q) * pop); }
        else ud.rig.scale.set(pop, pop * (1 + Math.sin(now * 3.2 + e.x * 0.01) * 0.018), pop);
        // 타이니 거인화: 몸이 서서히 커짐
        ud.gk = (ud.gk || 1) + ((e.giantT > 0 ? 1.45 : e.isMini ? 0.75 : 1) - (ud.gk || 1)) * 0.15;
        if (ud.gk !== 1) ud.rig.scale.multiplyScalar(ud.gk);
        for (const f of ud.anims) f(paused ? 0 : now, e);
        if (ud.limbs.pivot) poseActor(e, ud.limbs, moving);
        ud.shield.visible = e.shieldT > 0 || e.counterT > 0 || e.invulnT > 0;
        if (ud.shield.visible) ud.shield.material.color.set(e.mirrorT > 0 ? '#e9d5ff' : e.counterT > 0 ? '#fb923c' : e.invulnT > 0 ? '#f8fafc' : '#93c5fd');
        ud.shield.scale.setScalar(50 * (ud.gk || 1));
      }
      for (const [e, g] of actors) if (!seen.has(e)) { scene.remove(g); actors.delete(e); }
    }

    // 투사체 / 회복 아이템
    const shots = new Map(), orbMeshes = new Map();
    function syncProjectiles() {
      const seen = new Set();
      for (const p of projectiles) {
        let m = shots.get(p);
        if (!m) {
          m = new T.Group();
          const core = new T.Mesh(p.kind === 'boulder' ? G.rock : p.kind === 'shuriken' ? G.shuri : p.kind === 'hook' ? G.hook : G.sphere, p.kind === 'boulder' ? rockMat : basic(p.color));
          core.scale.setScalar(p.r * 1.1);
          const glow = new T.Mesh(G.sphere, basic(TEAM_COLOR[p.team], 0.4));
          glow.scale.setScalar(p.r * 1.1 + 5);
          m.add(core, glow);
          scene.add(m);
          shots.set(p, m);
        }
        seen.add(p);
        m.position.set(p.x, p.lob ? 20 + (p.h || 0) : 30, p.y);
        if (p.kind === 'wave') {
          // 지진파: 납작하게 퍼지는 파동
          m.children[0].scale.set(p.r * 0.7, p.r * 0.35, p.r * 1.3); m.children[1].scale.set(p.r * 0.9, p.r * 0.4, p.r * 1.5);
          m.rotation.y = -Math.atan2(p.vy, p.vx); m.position.y = 8;
        } else if (p.kind === 'boulder') {
          m.position.y = p.r; m.rotation.z -= 0.15; m.rotation.y = -Math.atan2(p.vy, p.vx);
        } else if (p.kind === 'boomerang') {
          m.children[0].scale.set(p.r * 2.2, p.r * 0.45, p.r * 0.8); m.rotation.y = now * 22;
        } else if (p.kind === 'homing') {
          m.children[0].scale.set(p.r * 2.2, p.r * 0.6, p.r * 0.6); m.rotation.y = -Math.atan2(p.vy, p.vx);
        } else if (p.kind === 'shuriken') {
          m.children[0].scale.set(p.r * 2, p.r * 0.35, p.r * 2); m.children[1].scale.set(p.r * 1.6, p.r * 0.4, p.r * 1.6); m.rotation.y = now * 26;
        } else if (p.kind === 'hook') {
          m.children[0].scale.setScalar(p.r * 1.3); m.children[0].rotation.set(-Math.PI / 2, 0, -Math.PI * 0.62); m.children[1].scale.setScalar(p.r * 0.7); m.rotation.y = -Math.atan2(p.vy, p.vx);
        } else if (p.kind === 'arrow') {
          m.children[0].scale.set(p.r * 4.5, p.r * 0.45, p.r * 0.45); m.children[1].scale.set(p.r * 5, p.r * 1.1, p.r * 1.1); m.rotation.y = -Math.atan2(p.vy, p.vx);
        } else if (p.kind === 'bubble') {
          const k = 1 + Math.sin(now * 10 + p.x * 0.05) * 0.1; m.children[0].scale.set(p.r * 1.1 * k, p.r * 1.1 / k, p.r * 1.1 * k);
        } else if (p.kind === 'gravity') {
          m.children[1].scale.setScalar(p.r * 1.1 + 10 + Math.sin(now * 14) * 4); m.rotation.y = now * 6;
        } else if (p.kind === 'sunorb' || p.kind === 'fireball') {
          const k = 1 + Math.sin(now * 18) * 0.12; m.children[1].scale.setScalar((p.r * 1.1 + 7) * k);
        }
      }
      for (const [p, m] of shots) if (!seen.has(p)) { scene.remove(m); shots.delete(p); }
    }
    const orbMat = new T.MeshLambertMaterial({ color: '#4ade80', emissive: 0x166534 });
    const rockMat = new T.MeshLambertMaterial({ color: '#8b8178', flatShading: true });
    function syncOrbs() {
      const seen = new Set();
      for (const o of orbs) {
        let m = orbMeshes.get(o);
        if (!m) { m = new T.Mesh(G.orb, orbMat); scene.add(m); orbMeshes.set(o, m); }
        seen.add(o);
        m.position.set(o.x, 26 + Math.sin(now * 4 + o.t) * 6, o.y);
        m.rotation.y = now * 2;
      }
      for (const [o, m] of orbMeshes) if (!seen.has(o)) { scene.remove(m); orbMeshes.delete(o); }
    }

    let lastT = performance.now();
    function updateCam() {
      const t = performance.now(), dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;
      const aspect = view.w / view.h;
      if (state === 'menu' && showcase) {
        const kk = clamp(0.95 / aspect, 1, 2);
        camPos.x = showcase.x + (buddy ? BUDDY_GAP / 2 : 0); camPos.y = showcase.y;
        camera.position.set(camPos.x, 165 * kk, showcase.y + 330 * kk);
        camera.lookAt(camPos.x, 42, showcase.y + (aspect < 0.8 ? 105 : 95) * kk);
        camera.updateMatrixWorld();
        return;
      }
      const k = clamp(0.85 / aspect, 1, 1.75);
      const zp = 1 - 0.09 * Math.sin(Math.min(1, camPunch) * Math.PI * 0.5);
      const H = 960 * k * zp, D = 620 * k * zp;
      const tgt = player || { x: WORLD.w / 2 + Math.sin(now * 0.2) * 300, y: WORLD.h / 2 };
      const tx = clamp(tgt.x, 260, WORLD.w - 260), ty = clamp(tgt.y - 50 * k, 200, WORLD.h - 330 * k);
      const f = 1 - Math.pow(0.0001, dt);
      camPos.x += (tx - camPos.x) * f; camPos.y += (ty - camPos.y) * f;
      const sx = cam.shake ? rand(-cam.shake, cam.shake) : 0, sy = cam.shake ? rand(-cam.shake, cam.shake) : 0;
      camera.position.set(camPos.x + sx, H, camPos.y + D + sy);
      camera.lookAt(camPos.x + sx, 0, camPos.y + sy);
      camera.updateMatrixWorld();
    }

    // 스킨 미리보기 그림: 같은 렌더러로 작은 화면에 그려서 이미지로 만듦
    const thumbScene = new T.Scene();
    thumbScene.add(new T.HemisphereLight(0xffffff, 0x3a4a3a, 0.95));
    const thumbSun = new T.DirectionalLight(0xffffff, 0.7); thumbSun.position.set(400, 700, 500); thumbScene.add(thumbSun);
    const thumbCam = new T.PerspectiveCamera(30, 1, 10, 3000);
    const thumbCache = new Map();
    let thumbRT = null;
    function skinThumb(hero, skinId) {
      const key = hero.id + ':' + skinId;
      if (thumbCache.has(key)) return thumbCache.get(key);
      const S = 220;
      try {
        thumbRT = thumbRT || new T.WebGLRenderTarget(S, S);
        const e = { hero, skin: skinId, team: 0, r: 24, evo: 1, vx: 0, vy: 0, aim: 0 };
        const g = makeActor(e);
        scene.remove(g); thumbScene.add(g);
        g.children[1].visible = false;
        const L = g.userData.limbs;
        if (L.armR) { L.armR.rotation.set(-0.12, 0, 1.25); L.armL.rotation.set(0.22, 0, 0.15); }
        for (const f of g.userData.anims) f(1.7, e);
        g.userData.rig.rotation.y = -1.0;
        thumbCam.position.set(175, 100, 112); thumbCam.lookAt(0, 56, 0);
        const prev = renderer.getRenderTarget(), pc = renderer.getClearColor(new T.Color()), pa = renderer.getClearAlpha();
        renderer.setRenderTarget(thumbRT); renderer.setClearColor(0x000000, 0); renderer.clear();
        renderer.render(thumbScene, thumbCam);
        const buf = new Uint8Array(S * S * 4);
        renderer.readRenderTargetPixels(thumbRT, 0, 0, S, S, buf);
        renderer.setRenderTarget(prev); renderer.setClearColor(pc, pa);
        thumbScene.remove(g);
        for (const m of g.userData.mats) m.dispose();
        const cv = document.createElement('canvas'); cv.width = cv.height = S;
        const c2 = cv.getContext('2d'), img = c2.createImageData(S, S);
        for (let y = 0; y < S; y++) img.data.set(buf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
        c2.putImageData(img, 0, 0);
        const url = cv.toDataURL('image/png');
        thumbCache.set(key, url);
        return url;
      } catch (_) { return null; }
    }
    return {
      skinThumb,
      resize() {
        renderer.setSize(view.w, view.h, false);
        camera.aspect = view.w / view.h;
        camera.updateProjectionMatrix();
      },
      render() {
        if (mapKey !== walls) buildMap();
        const pb = player && player.alive;
        for (const b of bushMats) b.mat.opacity = pb && pointInRect(player.x, player.y, b.rect) ? 0.45 : 1;
        updateCam();
        syncActors(); syncProjectiles(); syncOrbs();
        renderer.render(scene, camera);
      },
      proj(x, h, y) {
        v3.set(x, h, y).project(camera);
        return { x: (v3.x + 1) / 2 * view.w, y: (1 - v3.y) / 2 * view.h };
      },
      screenToGround(sx, sy) {
        ndc.set((sx / view.w) * 2 - 1, -(sy / view.h) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.ray.intersectPlane(ground, hitPt);
        return hit ? { x: hit.x, y: hit.z } : { x: camPos.x, y: camPos.y };
      },
    };
  })();

  // 3D 위에 겹쳐 그리는 2D 오버레이 (체력바, 조준선, 이펙트, 텍스트)
  function groundPath(pts, close = true, h = 2) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const s = R3.proj(x, h, y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
    if (close) ctx.closePath();
  }
  function arcPts(x, y, r, a0 = 0, a1 = Math.PI * 2, n = 32) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    return pts;
  }
  function pxPerUnit(x, y) {
    const a = R3.proj(x, 20, y), b = R3.proj(x + 10, 20, y);
    return Math.hypot(b.x - a.x, b.y - a.y) / 10;
  }

  function drawAimGuide3D() {
    if (!player || !player.alive || state !== 'playing' || paused) return;
    const atk = player.hero.atk;
    let aiming = !isTouch && mouse.active;
    let superAim = false, aimDist = aiming ? mouseAimDist() : atk.range;
    for (const t of touches.values()) {
      if (t.kind === 'move') continue;
      const len = Math.hypot(t.x - t.ox, t.y - t.oy);
      if (len > 18) { aiming = true; superAim = t.kind === 'super'; aimDist = (superAim ? 600 : atk.range) * Math.min(1, len / 90); }
    }
    if (!aiming) return;
    const a = player.aim, px = player.x, py = player.y;
    ctx.fillStyle = superAim ? 'rgba(253,224,71,0.22)' : 'rgba(255,255,255,0.16)';
    ctx.strokeStyle = superAim ? 'rgba(253,224,71,0.7)' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    if ((atk.lob && !superAim) || (superAim && ['bomb', 'storm', 'solar'].includes(player.hero.sup.type))) {
      const d = clamp(aimDist, 60, superAim ? 620 : atk.range);
      const rr = superAim ? (player.hero.sup.radius || 120) : atk.lob;
      const cx = px + Math.cos(a) * d, cy = py + Math.sin(a) * d;
      groundPath(arcPts(cx, cy, rr)); ctx.fill(); ctx.stroke();
      ctx.setLineDash([6, 8]);
      groundPath([[px, py], [cx, cy]], false); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const range = atk.range * (superAim ? 1.2 : 1), sp = Math.max(atk.spread || 0, 0.06) / 2 + 0.03;
      groundPath([[px, py], ...arcPts(px, py, range, a - sp, a + sp, 12)]);
      ctx.fill(); ctx.stroke();
    }
  }

  // 체술 이펙트 (3D 화면 위 2D 오버레이)
  function star(cx, cy, n, r1, r2, rot) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * Math.PI) / n, r = i % 2 ? r2 : r1;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function drawTechFx3D(f, k) {
    const ppu = pxPerUnit(f.x, f.y);
    if (f.kind === 'debris') {
      // 튀어 오르는 돌 조각
      const t = f.t;
      for (const q of f.parts) {
        const h = Math.max(0, q.vh * t - 900 * t * t);
        const s = R3.proj(f.x + Math.cos(q.a) * q.sp * t, h + 4, f.y + Math.sin(q.a) * q.sp * t), sz = q.s * ppu;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(q.rot + t * 9); ctx.globalAlpha = Math.min(1, (1 - k) * 2);
        ctx.fillStyle = f.color; ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-sz, -sz, sz * 2, sz * 0.6);
        ctx.restore();
      }
      return;
    }
    if (f.kind === 'chain') { drawChain3D(f.x1, f.y1, f.x2, f.y2, 1 - k); return; }
    if (f.kind === 'anchorfall') {
      // 하늘에서 떨어져 땅에 꽂히는 거대한 닻 (0.55초에 땅에 닿음)
      const u = Math.min(1, (k * f.dur) / 0.55), h = (1 - u * u) * 420, q = R3.proj(f.x, h, f.y), S = 62 * ppu;
      ctx.save(); ctx.translate(q.x, q.y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : Math.min(1, u * 5);
      for (const [w, c] of [[0.34, '#0f172a'], [0.2, f.color]]) {
        ctx.strokeStyle = c; ctx.lineWidth = S * w;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -S * 1.9);
        ctx.moveTo(-S * 0.55, -S * 1.6); ctx.lineTo(S * 0.55, -S * 1.6);
        ctx.moveTo(S * 0.95, -S * 0.75); ctx.quadraticCurveTo(S * 0.75, 0, 0, 0); ctx.quadraticCurveTo(-S * 0.75, 0, -S * 0.95, -S * 0.75); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -S * 2.15, S * 0.25, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (f.kind === 'arrowfall') {
      // 하늘에서 떨어지는 화살
      const h = 240 * (1 - Math.min(1, k * 2.2)), top = R3.proj(f.x - 20, h + 60, f.y), bot = R3.proj(f.x, h, f.y);
      ctx.globalAlpha = k < 0.45 ? 1 : (1 - k) * 1.8; ctx.strokeStyle = '#fdf4ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
      ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(bot.x, bot.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (f.kind === 'sanctum') {
      // 생명의 성역: 바닥의 빛나는 원 + 떠오르는 빛 입자
      const pulse = 1 + Math.sin(f.t * 5) * 0.03, a = Math.min(1, (1 - k) * 4);
      groundPath(arcPts(f.x, f.y, f.r * pulse, 0, Math.PI * 2, 40));
      ctx.fillStyle = f.color; ctx.globalAlpha = 0.16 * a; ctx.fill();
      ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8 * a; ctx.stroke();
      groundPath(arcPts(f.x, f.y, f.r * 0.6, f.t, f.t + Math.PI * 2, 6)); ctx.strokeStyle = f.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 * a; ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const u = (f.t * 0.6 + i / 10) % 1, ang = i * 2.39;
        const q = R3.proj(f.x + Math.cos(ang) * f.r * 0.8 * ((i % 3 + 1) / 3), 10 + u * 120, f.y + Math.sin(ang) * f.r * 0.8 * ((i % 3 + 1) / 3));
        ctx.globalAlpha = Math.sin(u * Math.PI) * a; ctx.fillStyle = i % 2 ? '#ffffff' : '#86efac';
        ctx.fillRect(q.x - 3, q.y - 1, 6, 2); ctx.fillRect(q.x - 1, q.y - 3, 2, 6);
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (f.kind === 'pillar') {
      // 하늘로 솟는 빛기둥
      const b = R3.proj(f.x, 0, f.y), top = R3.proj(f.x, 260, f.y), w = f.w * ppu * (1 - k * 0.6) * Math.min(1, k * 6);
      const g = ctx.createLinearGradient(0, b.y, 0, top.y);
      g.addColorStop(0, f.color); g.addColorStop(0.6, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = (1 - k) * 0.85; ctx.fillStyle = g;
      ctx.fillRect(b.x - w / 2, top.y, w, b.y - top.y);
      ctx.fillStyle = '#fff'; ctx.globalAlpha = (1 - k) * 0.9; ctx.fillRect(b.x - w * 0.12, top.y, w * 0.24, b.y - top.y);
      ctx.globalAlpha = 1;
      return;
    }
    if (f.kind === 'ko') {
      // 쓰러질 때 별이 사방으로 튐
      for (let i = 0; i < 7; i++) {
        const a = f.seed + (i / 7) * Math.PI * 2, rr = 20 + ease3(k) * 75;
        const s = R3.proj(f.x + Math.cos(a) * rr, 40 + Math.sin(k * Math.PI) * 50, f.y + Math.sin(a) * rr);
        ctx.globalAlpha = 1 - k; ctx.fillStyle = i % 2 ? '#fde047' : f.color; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
        star(s.x, s.y, 5, 8 * Math.max(0.7, ppu) * (1 - k * 0.4), 3.5 * Math.max(0.7, ppu), k * 6 + i); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (f.kind === 'slash') {
      // 초승달 모양 궤적: 한쪽에서 반대쪽으로 빠르게 휩쓸고 사라짐
      const sweep = ease3(Math.min(1, k * 2.6));
      const dir = f.dir || 1;
      const a0 = f.ang - f.spread * dir, a1 = a0 + 2 * f.spread * dir * sweep;
      const tail = a0 + 2 * f.spread * dir * Math.max(0, sweep - 0.75 + k * 0.6);
      const h = f.lift ? 30 + 50 * sweep : 34;
      const outer = [], inner = [];
      const N = 18;
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = tail + (a1 - tail) * u;
        const w = Math.sin(u * Math.PI * 0.95 + 0.05);
        outer.push(R3.proj(f.x + Math.cos(a) * f.r, h, f.y + Math.sin(a) * f.r));
        const ir = f.r * (1 - 0.32 * w);
        inner.push(R3.proj(f.x + Math.cos(a) * ir, h - 6 * w, f.y + Math.sin(a) * ir));
      }
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      outer.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      for (let i = inner.length - 1; i >= 0; i--) ctx.lineTo(inner[i].x, inner[i].y);
      ctx.closePath();
      ctx.fillStyle = f.color; ctx.fill();
      ctx.beginPath();
      outer.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    } else if (f.kind === 'impact') {
      const s = R3.proj(f.x, 42, f.y);
      const pop = k < 0.25 ? ease3(k / 0.25) : 1;
      const R = 34 * f.size * ppu * (0.5 + 0.7 * pop);
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.6);
      star(s.x, s.y, 8, R, R * 0.45, f.spin + k * 0.6);
      ctx.fillStyle = f.color; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      if (k < 0.3) {
        ctx.globalAlpha = 1 - k / 0.3;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, R * 0.55, 0, Math.PI * 2); ctx.fill();
      }
      // 속도선
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = f.spin * 2 + i * 1.047;
        const r1 = R * (0.9 + k * 0.8), r2 = R * (1.3 + k * 1.2);
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * r1, s.y + Math.sin(a) * r1);
        ctx.lineTo(s.x + Math.cos(a) * r2, s.y + Math.sin(a) * r2);
        ctx.stroke();
      }
      if (f.label) {
        const fs = Math.round(Math.max(16, 30 * f.size * Math.min(1.4, ppu + 0.2)) * (0.6 + 0.5 * pop));
        ctx.save();
        ctx.translate(s.x, s.y - R * 0.9 - k * 18);
        ctx.rotate(f.rot);
        ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
        ctx.font = `900 ${fs}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#111827';
        ctx.strokeText(f.label, 0, 0);
        ctx.fillStyle = f.color; ctx.fillText(f.label, 0, 0);
        ctx.restore();
      }
    } else if (f.kind === 'streak') {
      // 올려치기: 빛기둥
      const b = R3.proj(f.x, 0, f.y), t = R3.proj(f.x, 150 + 60 * k, f.y);
      const w = 22 * ppu * (1 - k);
      const g = ctx.createLinearGradient(b.x, b.y, t.x, t.y);
      g.addColorStop(0, f.color); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(b.x - w, b.y); ctx.lineTo(b.x + w, b.y); ctx.lineTo(t.x + w * 0.3, t.y); ctx.lineTo(t.x - w * 0.3, t.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const u = (k * 1.5 + i * 0.21) % 1;
        const p = R3.proj(f.x + Math.cos(i * 2.4) * 18, 20 + u * 150, f.y + Math.sin(i * 2.4) * 18);
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.5 * ppu, 0, Math.PI * 2); ctx.fill();
      }
    } else if (f.kind === 'whirl') {
      // 회전차기: 몸 주위를 도는 바람 고리
      const cx = f.src && f.src.alive ? f.src.x : f.x, cy = f.src && f.src.alive ? f.src.y : f.y;
      ctx.lineCap = 'round';
      for (let j = 0; j < 3; j++) {
        const base = k * Math.PI * 5 + (j * Math.PI * 2) / 3;
        const rr = f.r * (0.55 + 0.45 * ease3(Math.min(1, k * 2))) - j * 6;
        ctx.globalAlpha = Math.min(1, (1 - k) * 1.4) * (1 - j * 0.15);
        ctx.strokeStyle = j === 1 ? '#ffffff' : f.color; ctx.lineWidth = (14 - j * 3) * Math.max(0.7, ppu);
        groundPath(arcPts(cx, cy, rr, base, base + 1.7, 14), false, 24 + j * 8);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    } else if (f.kind === 'shock') {
      // 내려찍기: 충격파 + 균열 + 흙먼지
      const e3 = ease3(k);
      const r = f.maxR * e3;
      ctx.globalAlpha = (1 - k) * 0.35;
      groundPath(arcPts(f.x, f.y, r, 0, Math.PI * 2, 32));
      ctx.fillStyle = f.color; ctx.fill();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * (1 - k) + 2; ctx.stroke();
      groundPath(arcPts(f.x, f.y, r * 0.7, 0, Math.PI * 2, 32));
      ctx.strokeStyle = f.color; ctx.lineWidth = 4 * (1 - k) + 1; ctx.stroke();
      ctx.strokeStyle = '#3f2d1a'; ctx.lineWidth = 3;
      ctx.globalAlpha = Math.min(1, (1 - k) * 2);
      for (const a of f.cracks || []) {
        const len = f.maxR * 0.75 * Math.min(1, k * 4);
        const pts = [];
        for (let i = 0; i <= 4; i++) {
          const u = (i / 4) * len, wob = Math.sin(a * 7 + i * 2.1) * 0.25;
          pts.push([f.x + Math.cos(a + wob) * u, f.y + Math.sin(a + wob) * u]);
        }
        groundPath(pts, false); ctx.stroke();
      }
      if (f.cracks && f.cracks.length) {
        ctx.fillStyle = '#d6b98c';
        for (const a of f.cracks) {
          const p = R3.proj(f.x + Math.cos(a) * r * 0.85, 10 + 30 * Math.sin(k * Math.PI), f.y + Math.sin(a) * r * 0.85);
          ctx.globalAlpha = (1 - k) * 0.7;
          ctx.beginPath(); ctx.arc(p.x, p.y, 14 * ppu * (0.6 + k), 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (f.kind === 'muzzle') {
      const q = R3.proj(f.x, 30, f.y), R = 15 * (f.size || 1) * Math.max(0.7, ppu) * (1 - k * 0.4);
      ctx.globalAlpha = 1 - k;
      star(q.x, q.y, 6, R, R * 0.4, f.ang + k * 2);
      ctx.fillStyle = f.color; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.x, q.y, R * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (f.kind === 'hit') {
      const q = R3.proj(f.x, 30, f.y), R = 13 * f.size * Math.max(0.7, ppu) * (0.6 + k * 0.8);
      ctx.globalAlpha = 1 - k;
      star(q.x, q.y, 4, R, R * 0.25, f.rot);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(q.x, q.y, R * 0.9, 0, Math.PI * 2); ctx.stroke();
    } else if (f.kind === 'boom') {
      // 폭발 불덩이 + 연기
      const q = R3.proj(f.x, 26 + k * 30, f.y), R = f.r * ppu * (0.45 + 0.75 * ease3(Math.min(1, k * 1.8)));
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, R);
      g.addColorStop(0, `rgba(255,255,255,${1 - k})`);
      g.addColorStop(0.35, f.cold ? `rgba(186,230,253,${(1 - k) * 0.9})` : `rgba(253,224,71,${(1 - k) * 0.9})`);
      g.addColorStop(0.7, f.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.4); ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, R, R * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      if (k > 0.3) {
        ctx.fillStyle = f.cold ? '#e0f2fe' : '#57534e';
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26, sp = R3.proj(f.x + Math.cos(a) * f.r * 0.5 * k, 40 + k * 70 + (i % 2) * 15, f.y + Math.sin(a) * f.r * 0.5 * k);
          ctx.globalAlpha = (1 - k) * 0.45;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, f.r * 0.22 * ppu * (0.6 + k), 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (f.kind === 'callout') {
      // 궁극기 이름 외치기
      const cx = f.src && f.src.alive ? f.src.x : f.x, cy = f.src && f.src.alive ? f.src.y : f.y;
      const q = R3.proj(cx, 128 + ease3(Math.min(1, k * 3)) * 22, cy);
      const pop = k < 0.15 ? ease3(k / 0.15) * 1.25 : k < 0.25 ? 1.25 - (k - 0.15) * 2.5 : 1;
      const fs = Math.round(clamp(22 * ppu + 6, 16, 30) * pop);
      ctx.save(); ctx.translate(q.x, q.y - fs * 1.5); ctx.rotate(-0.06);
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      ctx.font = `italic 900 ${fs}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(f.label).width + fs * 1.2;
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.beginPath(); ctx.moveTo(-w / 2 + 8, -fs * 0.72); ctx.lineTo(w / 2 + 4, -fs * 0.72); ctx.lineTo(w / 2 - 8, fs * 0.72); ctx.lineTo(-w / 2 - 4, fs * 0.72); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f.color; ctx.fillRect(-w / 2 - 2, fs * 0.58, w, 3);
      ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#0f172a'; ctx.strokeText(f.label, 0, 1);
      ctx.fillStyle = '#fef9c3'; ctx.fillText(f.label, 0, 1);
      ctx.restore();
    } else if (f.kind === 'heal') {
      // 떠오르는 십자 빛
      for (let i = 0; i < 8; i++) {
        const a = f.seed + i * 0.8, rr = 18 + (i % 3) * 12, u = Math.min(1, k * 1.3 + (i % 4) * 0.08);
        const q = R3.proj(f.x + Math.cos(a) * rr, 15 + u * 110, f.y + Math.sin(a) * rr), sz = 6 * Math.max(0.7, ppu);
        ctx.globalAlpha = Math.sin(u * Math.PI); ctx.fillStyle = i % 2 ? '#86efac' : '#ffffff';
        ctx.fillRect(q.x - sz, q.y - sz * 0.35, sz * 2, sz * 0.7); ctx.fillRect(q.x - sz * 0.35, q.y - sz, sz * 0.7, sz * 2);
      }
    } else if (f.kind === 'portal') {
      // 순간이동 차원문
      for (let j = 0; j < 3; j++) {
        const kk = Math.min(1, k * 1.4 + j * 0.12), R = (60 - 40 * kk) * ppu;
        const q = R3.proj(f.x, 35 + j * 12, f.y);
        ctx.globalAlpha = (1 - k) * (1 - j * 0.25); ctx.strokeStyle = j === 1 ? '#ffffff' : f.color; ctx.lineWidth = 4 - j;
        ctx.beginPath(); ctx.ellipse(q.x, q.y, R, R * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (f.kind === 'laser') {
      const a = R3.proj(f.x1, 32, f.y1), b = R3.proj(f.x2, 32, f.y2);
      ctx.lineCap = 'round';
      ctx.globalAlpha = (1 - k) * 0.55; ctx.strokeStyle = f.color; ctx.lineWidth = f.w * 2.6 * Math.max(0.6, ppu);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = f.w * Math.max(0.6, ppu);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.lineCap = 'butt';
    } else if (f.kind === 'bolt') {
      // 지그재그 번개
      const pts = [], n = 7;
      for (let i = 0; i <= n; i++) {
        const u = i / n, j = i === 0 || i === n ? 0 : Math.sin(f.seed + i * 12.9 + Math.floor(now * 30)) * 22;
        const nx = -(f.y2 - f.y1), ny = f.x2 - f.x1, L = Math.hypot(nx, ny) || 1;
        pts.push(R3.proj(f.x1 + (f.x2 - f.x1) * u + (nx / L) * j, 36, f.y1 + (f.y2 - f.y1) * u + (ny / L) * j));
      }
      for (const [w, c, al] of [[9, f.color, 0.45], [3, '#ffffff', 1]]) {
        ctx.globalAlpha = (1 - k) * al; ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
      }
    } else if (f.kind === 'ghost') {
      // 잔상
      const b = R3.proj(f.x, 30 + (f.h || 0), f.y), h = R3.proj(f.x, 62 + (f.h || 0), f.y);
      ctx.globalAlpha = (1 - k) * 0.4;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 20 * ppu, 17 * ppu, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(h.x, h.y, 20 * ppu, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawAura3D(e) {
    const ppu = pxPerUnit(e.x, e.y);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + now * 1.5;
      const fl = 0.6 + 0.4 * Math.sin(now * 17 + i * 2.3);
      const bx = e.x + Math.cos(a) * (e.r + 10), by = e.y + Math.sin(a) * (e.r + 10);
      const p0 = R3.proj(bx, 4, by), p1 = R3.proj(bx, 30 + 40 * fl, by);
      const w = 9 * ppu;
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = i % 2 ? '#fb923c' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(p0.x - w, p0.y);
      ctx.quadraticCurveTo(p0.x - w, (p0.y + p1.y) / 2, p1.x, p1.y);
      ctx.quadraticCurveTo(p0.x + w, (p0.y + p1.y) / 2, p0.x + w, p0.y);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function ease3(p) { return 1 - Math.pow(1 - p, 3); }
  const zoneColor = () => zoneOwner === 0 ? '#3b82f6' : zoneOwner === 1 ? '#ef4444' : zoneOwner === 2 ? '#facc15' : '#e2e8f0';
  // 투사체 꼬리 (빛 궤적)
  // 쇠사슬: 어두운 테두리 위에 고리가 이어진 줄
  function drawChain3D(x1, y1, x2, y2, alpha = 1) {
    const a = R3.proj(x1, 32, y1), b = R3.proj(x2, 30, y2), u = Math.max(0.6, pxPerUnit(x2, y2));
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
    for (const [w, c, dash] of [[7, '#1e293b', []], [4, '#cbd5e1', [6 * u, 6 * u]]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w * u; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  function drawTrails3D() {
    ctx.lineCap = 'round';
    for (const p of projectiles) {
      if (p.kind === 'hook') {
        // 친구 화면에는 쏜 사람 정보가 없어서 쏜 자리에서 이어 그림
        const o = p.owner && p.owner.alive ? p.owner : { x: p.x0, y: p.y0 };
        drawChain3D(o.x, o.y, p.x, p.y);
        continue;
      }
      const tr = p.trail;
      if (!tr || p.kind === 'boulder' || p.kind === 'wave') continue;
      const step = p.lob ? 3 : 2, n = tr.length / step;
      if (n < 2) continue;
      const pts = [];
      for (let i = 0; i < n; i++) pts.push(R3.proj(tr[i * step], p.lob ? 20 + tr[i * step + 2] : 30, tr[i * step + 1]));
      const ppu = pxPerUnit(p.x, p.y), w = Math.max(2.5, (p.r || 6) * 1.5 * ppu);
      for (let i = 1; i < n; i++) {
        const u = i / (n - 1);
        ctx.globalAlpha = u * 0.55; ctx.strokeStyle = p.color; ctx.lineWidth = w * (0.3 + 0.9 * u);
        ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        ctx.globalAlpha = u * 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.3 * u;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
  function drawFields3D() {
    for (const f of fields) {
      const fade = Math.min(1, (f.dur - f.t) / 0.4, f.t / 0.15);
      if (f.kind === 'puddle') {
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2, rr = f.r * (0.9 + 0.1 * Math.sin(a * 5 + f.x)); pts.push([f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr]); }
        groundPath(pts); ctx.globalAlpha = 0.5 * fade; ctx.fillStyle = '#f9a8d4'; ctx.fill();
        ctx.globalAlpha = 0.8 * fade; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + f.x, q = R3.proj(f.x + Math.cos(a) * f.r * 0.45, 3, f.y + Math.sin(a) * f.r * 0.45);
          ctx.globalAlpha = 0.6 * fade * (0.5 + 0.5 * Math.sin(now * 4 + i)); ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (f.kind === 'fire') {
        groundPath(arcPts(f.x, f.y, f.r, 0, Math.PI * 2, 20));
        ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#ea580c'; ctx.fill();
        const ppu = pxPerUnit(f.x, f.y);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3 + f.x * 0.01, rr = f.r * 0.55 * ((i * 37) % 10) / 10;
          const bx = f.x + Math.cos(a) * rr, by = f.y + Math.sin(a) * rr, fl = 0.6 + 0.4 * Math.sin(now * 15 + i * 2.7 + f.y);
          const p0 = R3.proj(bx, 2, by), p1 = R3.proj(bx, 20 + 45 * fl, by), w = 11 * ppu;
          ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = i % 2 ? '#fb923c' : '#fde047';
          ctx.beginPath(); ctx.moveTo(p0.x - w, p0.y);
          ctx.quadraticCurveTo(p0.x - w, (p0.y + p1.y) / 2, p1.x, p1.y);
          ctx.quadraticCurveTo(p0.x + w, (p0.y + p1.y) / 2, p0.x + w, p0.y); ctx.fill();
        }
      } else if (f.kind === 'blackhole') {
        const pulse = 1 + Math.sin(now * 8) * 0.04;
        groundPath(arcPts(f.x, f.y, f.r * pulse, 0, Math.PI * 2, 32));
        ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#1e1b4b'; ctx.fill();
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 3; ctx.stroke();
        ctx.lineCap = 'round';
        for (let j = 0; j < 4; j++) {
          const base = -now * 5 + j * (Math.PI / 2);
          const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, rr = f.r * (1 - u * 0.85), a = base + u * 3.2; pts.push([f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr]); }
          groundPath(pts, false, 3); ctx.globalAlpha = 0.8 * fade; ctx.strokeStyle = j % 2 ? '#c7d2fe' : '#6366f1'; ctx.lineWidth = 4; ctx.stroke();
        }
        ctx.lineCap = 'butt';
        const c = R3.proj(f.x, 18, f.y), ppu = pxPerUnit(f.x, f.y);
        ctx.globalAlpha = fade; ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.arc(c.x, c.y, 22 * ppu * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a5b4fc'; ctx.lineWidth = 2; ctx.stroke();
      } else if (f.kind === 'mine') {
        const ppu = pxPerUnit(f.x, f.y), c = R3.proj(f.x, 4, f.y), armed = f.t > 0.6;
        ctx.globalAlpha = 1; ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 22 * ppu, 12 * ppu, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = TEAM_COLOR[f.team] || '#10b981'; ctx.lineWidth = 3; ctx.stroke();
        const blink = armed && Math.sin(now * 10 + f.x) > 0;
        ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d'; ctx.beginPath(); ctx.arc(c.x, c.y - 3 * ppu, 4.5 * ppu, 0, Math.PI * 2); ctx.fill();
        if (blink) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(c.x, c.y - 3 * ppu, 10 * ppu, 0, Math.PI * 2); ctx.fill(); }
      } else if (f.kind === 'tornado') {
        ctx.lineCap = 'round';
        for (let j = 0; j < 5; j++) {
          const h = 8 + j * 22, rr = f.r * (0.45 + j * 0.14), base = now * 9 + j * 1.3;
          groundPath(arcPts(f.x, f.y, rr, base, base + 4.2, 18), false, h);
          ctx.globalAlpha = 0.75 * fade; ctx.strokeStyle = j % 2 ? '#ecfccb' : '#bef264'; ctx.lineWidth = 5; ctx.stroke();
        }
        ctx.lineCap = 'butt';
        groundPath(arcPts(f.x, f.y, f.r, 0, Math.PI * 2, 24));
        ctx.globalAlpha = 0.15 * fade; ctx.fillStyle = '#a3e635'; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawZone3D() {
    const col = zoneColor();
    groundPath(arcPts(ZONE.x, ZONE.y, ZONE.r, 0, Math.PI * 2, 48));
    ctx.fillStyle = col; ctx.globalAlpha = 0.16 + (zoneOwner === 0 || zoneOwner === 1 ? Math.sin(now * 5) * 0.06 : 0); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.setLineDash([18, 12]); ctx.lineDashOffset = -now * 40; ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // 양 팀 점수 진행 고리
    for (const t of [0, 1]) {
      const k = zonePts[t] / ZONE_TARGET;
      if (k <= 0) continue;
      const a0 = t === 0 ? Math.PI / 2 : -Math.PI / 2;
      groundPath(arcPts(ZONE.x, ZONE.y, ZONE.r + 14, a0, a0 + Math.PI * k, 32), false);
      ctx.strokeStyle = TEAM_COLOR[t]; ctx.lineWidth = 7; ctx.globalAlpha = 0.95; ctx.stroke();
    }
    const s = R3.proj(ZONE.x, 6, ZONE.y);
    ctx.globalAlpha = 0.85; ctx.textAlign = 'center';
    ctx.font = '900 15px system-ui, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    const label = zoneOwner === 0 ? '아군 점령 중' : zoneOwner === 1 ? '적 점령 중' : zoneOwner === 2 ? '쟁탈 중!' : '점령 구역';
    ctx.strokeText(label, s.x, s.y); ctx.fillStyle = '#fff'; ctx.fillText(label, s.x, s.y);
    ctx.globalAlpha = 1;
  }
  function renderOverlay3D() {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    drawAimGuide3D();
    // 투척 착탄 지점
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    for (const p of projectiles) {
      if (!p.lob) continue;
      ctx.strokeStyle = p.team === 0 ? 'rgba(147,197,253,0.8)' : 'rgba(252,165,165,0.9)';
      groundPath(arcPts(p.tx, p.ty, p.radius, 0, Math.PI * 2, 24)); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (mode === 'zone' && state === 'playing') drawZone3D();
    drawFields3D();
    drawTrails3D();
    const visible = entities.filter((e) => e.alive && !(e.team !== 0 && (e.inBush || e.cloakT > 0) && player && !canSee(player, e)));
    // 궁극기 준비 표시: 바닥 고리 + 몸 주위로 솟는 에너지
    for (const e of visible) {
      if (e.charge < 1 || e.isTurret) continue;
      const ppu = pxPerUnit(e.x, e.y);
      for (let i = 0; i < 7; i++) {
        const u = (now * 0.9 + i / 7) % 1, a = i * 2.4 + now * 2;
        const q = R3.proj(e.x + Math.cos(a) * (e.r + 6), 8 + u * 85, e.y + Math.sin(a) * (e.r + 6));
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
        ctx.fillStyle = i % 2 ? '#fde047' : e.hero.color;
        ctx.beginPath(); ctx.arc(q.x, q.y, 3.6 * Math.max(0.7, ppu), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const e of visible) {
      if (e.charge < 1) continue;
      ctx.strokeStyle = `rgba(253,224,71,${0.55 + Math.sin(now * 8) * 0.3})`; ctx.lineWidth = 3;
      groundPath(arcPts(e.x, e.y, e.r + 12, 0, Math.PI * 2, 24)); ctx.stroke();
    }
    // 이펙트
    for (const f of effects) {
      const k = f.t / f.dur;
      if (f.kind === 'ring') {
        groundPath(arcPts(f.x, f.y, f.r + (f.maxR - f.r) * k, 0, Math.PI * 2, 28));
        ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 6 * (1 - k) + 1; ctx.stroke();
        ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * 0.2; ctx.fill();
      } else if (f.kind === 'spark' || f.kind === 'puff') {
        const s = R3.proj(f.x, f.kind === 'puff' ? 30 : 25, f.y);
        ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * (f.kind === 'puff' ? 0.45 : 1);
        const sz = f.kind === 'puff' ? f.size * (0.6 + k * 0.8) : f.size * (1 - k * 0.5);
        ctx.beginPath(); ctx.arc(s.x, s.y, sz * pxPerUnit(f.x, f.y), 0, Math.PI * 2); ctx.fill();
      } else drawTechFx3D(f, k);
    }
    ctx.globalAlpha = 1;
    // 반격 자세의 불꽃 오라
    for (const e of visible) if (e.counterT > 0) drawAura3D(e);
    // 진화 버프 / 각성 오라
    for (const e of visible) {
      if (e.isTurret) continue;
      if (e.awakened) {
        const pulse = 0.5 + Math.sin(now * 4) * 0.2;
        ctx.strokeStyle = `rgba(250,204,21,${pulse})`; ctx.lineWidth = 2.5;
        groundPath(arcPts(e.x, e.y, e.r + 20, now * 1.5, now * 1.5 + Math.PI * 1.2, 20), false); ctx.stroke();
        groundPath(arcPts(e.x, e.y, e.r + 20, now * 1.5 + Math.PI, now * 1.5 + Math.PI * 2.2, 20), false); ctx.stroke();
        if (Math.random() < 0.25 && !paused) effects.push({ kind: 'spark', x: e.x + rand(-20, 20), y: e.y + rand(-20, 20), vx: 0, vy: rand(-60, -30), t: 0, dur: 0.6, color: '#fde047', size: 3 });
      }
      if (e.frenzyT > 0) {
        ctx.strokeStyle = `rgba(239,68,68,${0.5 + Math.sin(now * 20) * 0.3})`; ctx.lineWidth = 4;
        groundPath(arcPts(e.x, e.y, e.r + 8, 0, Math.PI * 2, 24)); ctx.stroke();
        if (Math.random() < 0.5 && !paused) effects.push({ kind: 'spark', x: e.x + rand(-16, 16), y: e.y + rand(-16, 16), vx: rand(-20, 20), vy: rand(-110, -60), t: 0, dur: 0.35, color: '#f87171', size: 4 });
      }
      if (e.cloakT > 0) {
        ctx.strokeStyle = e.isClone ? 'rgba(196,181,253,0.95)' : 'rgba(167,139,250,0.55)'; ctx.lineWidth = e.isClone ? 3 : 2; ctx.setLineDash([6, 6]);
        groundPath(arcPts(e.x, e.y, e.r + 10, now * 2, now * 2 + Math.PI * 2, 24)); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // 체력바/이름 (화면 아래쪽에 있는 것을 나중에 그림)
    visible.sort((a, b) => a.y - b.y);
    if (state === 'playing') {
      for (const e of visible) {
        if (e.stunT > 0) {
          const s = R3.proj(e.x, 100, e.y);
          ctx.fillStyle = '#fde047';
          for (let i = 0; i < 3; i++) {
            const a = now * 6 + i * 2.094;
            ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 18, s.y + Math.sin(a) * 6, 4.5, 0, Math.PI * 2); ctx.fill();
          }
        }
        const s = R3.proj(e.x, e.isTurret ? 62 : 112, e.y);
        drawBar(e, s.x, s.y - 14);
      }
    }
    drawHits(R3.proj, pxPerUnit);
    // 데미지 숫자
    ctx.textAlign = 'center';
    for (const t of texts) {
      const s = R3.proj(t.x, 95 + t.t * 70, t.y + t.t * 40 + 34);
      drawText(t, s.x, s.y, 17);
    }
    ctx.globalAlpha = 1;
    drawTouchUI();
    drawScreenOverlay();
  }

  // ───────────────────────── HUD ─────────────────────────
  let hudCache = {};
  function setText(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHUD() {
    const team = mode !== 'arena';
    setText(ui.roundLabel, 'rl', team ? '남은 시간' : '라운드');
    setText(ui.botsLabel, 'bl', mode === 'team' ? `킬 (목표 ${teamTarget})` : mode === 'zone' ? `점령 (목표 ${ZONE_TARGET})`
      : mode === 'ffa' ? `내 순위 · 킬 (목표 ${FFA_TARGET})` : '적');
    if (team) {
      const t = Math.max(0, Math.ceil(teamTime));
      setText(ui.round, 'round', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
      if (mode === 'zone') setText(ui.bots, 'bots', `${Math.floor(zonePts[0])} : ${Math.floor(zonePts[1])}`);
      else if (mode === 'ffa') {
        setText(ui.bots, 'bots', player ? `${ffaRankOf(player)}위 · ${player.frags || 0}킬` : '-');
      } else setText(ui.bots, 'bots', `${teamKills[0]} : ${teamKills[1]}`);
    } else {
      setText(ui.round, 'round', `${round}/${MAX_ROUND}`);
      setText(ui.bots, 'bots', String(state === 'playing' ? botsAlive() : 0));
    }
    setText(ui.score, 'score', Math.round(score).toLocaleString());
    const p = player;
    const hp = p ? Math.max(0, Math.round(p.hp)) : 0;
    setText(ui.hp, 'hp', p ? hp.toLocaleString() : '-');
    ui.hpFill.style.width = p ? `${(p.hp / p.maxHp) * 100}%` : '0%';
    const mA = p ? p.maxAmmo || MAX_AMMO : MAX_AMMO;
    const ammo = p ? p.ammo + (p.ammo < mA ? p.reloadT / p.hero.atk.reload : 0) : 0;
    setText(ui.ammo, 'ammo', p ? `${Math.floor(p.ammo)}/${mA}` : '-');
    ui.ammoFill.style.width = `${(ammo / mA) * 100}%`;
    const hasEvo = !!(p && p.evoSkill);
    if (ui.evoStat.hidden === hasEvo) ui.evoStat.hidden = !hasEvo;
    if (hasEvo) {
      setText(ui.evoLabel, 'evoL', `진화 · ${EVO_SKILLS[p.evoSkill].name}`);
      setText(ui.evoValue, 'evoV', p.evoCd <= 0 ? '준비' : `${p.evoCd.toFixed(1)}초`);
      ui.evoFill.style.width = `${(1 - p.evoCd / evoCdOf(p)) * 100}%`;
    }
    const ch = p ? Math.floor(p.charge * 100) : 0;
    setText(ui.charge, 'charge', `${ch}%`);
    ui.chargeFill.style.width = `${ch}%`;
    ui.chargeFill.classList.toggle('ready', ch >= 100);
    const T = p ? techOf(p) : null;
    setText(ui.techLabel, 'tl', T ? `체술 · ${T.name}` : '체술');
    setText(ui.tech, 'tech', !p ? '-' : p.techCd <= 0 ? '준비' : `${p.techCd.toFixed(1)}초`);
    ui.techFill.style.width = p && T ? `${(1 - p.techCd / T.cd) * 100}%` : '0%';
  }

  // ───────────────────────── 루프 ─────────────────────────
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (!paused) {
      if (Net.guest && state === 'playing') Net.guestUpdate(dt); else update(hitStop > 0 ? dt * 0.1 : dt);
      updateHits(dt);
    }
    Net.tick(dt);
    updateCamera(dt);
    render();
    updateHUD();
    placePartySlot();
    requestAnimationFrame(frame);
  }

  resize();
  Store.loadLocal();
  Online.loadLocal();
  applySave();
  renderTabs();
  showLobby();
  requestAnimationFrame(frame);
  Store.connect();
  renderProfile();
  if (!Online.acc.name) openNameDialog('new'); else Online.sync(true);
  Net.schedule(2000);

  // 디버그/테스트용 훅
  window.__arena = { FS, App, get state() { return state; }, get round() { return round; }, get player() { return player; }, get entities() { return entities; }, startGame: (i = 0) => startGame(HEROES[i]), setMode: (m) => { mode = m; }, setMap: (m) => { mapId = m; }, showHero: (i) => setShowcase(HEROES[i]), attack: (e, a, d) => tryAttack(e, a, d), clearWalls: () => { walls = []; }, superAt: (e, a, d) => trySuper(e, a, d), get fields() { return fields; }, get bushes() { return bushes; }, get zonePts() { return zonePts; }, get fighters() { return fighters; }, MAPS, buildLayout, get save() { return save; }, showLobby, tryTech: (e, a) => tryTech(e, a), tryEvo: (e, a) => tryEvo(e, a), tryAwaken: (e, a) => tryAwaken(e, a), buySkin: (i, id) => buySkin(HEROES[i], id), skinThumb: (i, id) => (R3 && R3.skinThumb ? R3.skinThumb(HEROES[i], id) : null), _setRound: (r) => { round = r; startRound(); }, evolve: (i) => evolve(HEROES[i]), openPanel, renderLobby, _kill: (e) => kill(e, null), get teamKills() { return teamKills; }, HEROES, Net, hits, get hitStop() { return hitStop; }, get cam() { return cam; }, _hit: (e, n) => damage(e, n, player), get now() { return now; }, get effects() { return effects; }, get projectiles() { return projectiles; } };
})();
