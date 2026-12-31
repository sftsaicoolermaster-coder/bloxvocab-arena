(function () {
  'use strict';

  window.CUBE_WEAPON_CATEGORIES = [
    { id: 'all', label: '全部武器' },
    { id: 'melee', label: '🔪 小刀欄位' },
    { id: 'sidearm', label: '🔫 手槍衝鋒' },
    { id: 'rifle', label: '🎯 步槍狙擊' },
    { id: 'heavy', label: '💥 重型傳說' }
  ];

  // 32 original voxel tactical weapons (22 blasters/rifles + 10 melee blades)
  window.CUBE_WEAPONS = [
    {
      id: 'glock_tactical',
      name: '戰術九號手槍',
      enName: 'Vanguard 9 Sidearm',
      category: 'sidearm',
      slot: 'gun',
      type: 'pistol',
      isMelee: false,
      cost: 0,
      damage: 1,
      fireRate: 215,
      moveBoost: 1.04,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'pistol',
      bodyColor: '#334155',
      secondaryColor: '#1e293b',
      accentColor: '#94a3b8',
      glowColor: '#38bdf8',
      beamColor: '#fde047',
      statPower: 45,
      statSpeed: 72,
      statMobility: 88,
      desc: '槍枝欄免費初始裝備！經典金屬滑套戰術手槍，精準好上手。'
    },
    {
      id: 'starter_knife',
      name: '經典折疊小刀',
      enName: 'Classic Pocket Knife',
      category: 'melee',
      slot: 'knife',
      type: 'pocket_knife',
      isMelee: true,
      cost: 0,
      damage: 1,
      fireRate: 280,
      moveBoost: 1.18,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'knife',
      bodyColor: '#94a3b8',
      secondaryColor: '#334155',
      accentColor: '#f59e0b',
      glowColor: '#cbd5e1',
      beamColor: '#e2e8f0',
      statPower: 42,
      statSpeed: 70,
      statMobility: 94,
      desc: '小刀欄免費初始裝備！切刀可加速移動，走近目標就能貼身揮刀攻擊。'
    },
    {
      id: 'combat_knife',
      name: '軍用戰術小刀',
      enName: 'Combat Knife',
      category: 'melee',
      slot: 'knife',
      type: 'knife',
      isMelee: true,
      cost: 2500,
      damage: 1,
      fireRate: 235,
      moveBoost: 1.24,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'knife',
      bodyColor: '#cbd5e1',
      secondaryColor: '#475569',
      accentColor: '#1e293b',
      glowColor: '#e2e8f0',
      beamColor: '#f8fafc',
      statPower: 60,
      statSpeed: 80,
      statMobility: 98,
      desc: '經典軍用鋸齒戰術直刀！跑速更快、貼身近戰揮刀距離更遠。'
    },
    {
      id: 'mp5_sub',
      name: '特警輕型衝鋒槍',
      enName: 'Compact Tactical SMG',
      category: 'sidearm',
      slot: 'gun',
      type: 'smg',
      isMelee: false,
      cost: 4200,
      damage: 1,
      fireRate: 130,
      moveBoost: 1.06,
      pellets: 1,
      scopeStyle: 'reddot',
      soundProfile: 'smg',
      bodyColor: '#1e293b',
      secondaryColor: '#334155',
      accentColor: '#64748b',
      glowColor: '#ef4444',
      beamColor: '#fbbf24',
      statPower: 52,
      statSpeed: 92,
      statMobility: 86,
      desc: '高射速輕型戰術衝鋒槍，搭配紅點瞄具，連射打字超順手！'
    },
    {
      id: 'm870_shotgun',
      name: '幫浦戰術散彈槍',
      enName: 'Pump Breacher Shotgun',
      category: 'rifle',
      slot: 'gun',
      type: 'shotgun',
      isMelee: false,
      cost: 8500,
      damage: 2,
      fireRate: 350,
      moveBoost: 0.98,
      pellets: 5,
      scopeStyle: 'iron',
      soundProfile: 'shotgun',
      bodyColor: '#334155',
      secondaryColor: '#78350f',
      accentColor: '#92400e',
      glowColor: '#fb923c',
      beamColor: '#fb923c',
      statPower: 84,
      statSpeed: 50,
      statMobility: 72,
      desc: '實木護木與雙管造型，一次擊發五發散彈，對黃金 Boss 造成雙倍傷害！'
    },
    {
      id: 'karambit_fade',
      name: '幻彩彎刃刀',
      enName: 'Prism Talon Blade',
      category: 'melee',
      slot: 'knife',
      type: 'karambit',
      isMelee: true,
      cost: 11000,
      damage: 2,
      fireRate: 215,
      moveBoost: 1.28,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'karambit',
      bodyColor: '#ec4899',
      secondaryColor: '#8b5cf6',
      accentColor: '#f59e0b',
      glowColor: '#f472b6',
      beamColor: '#f472b6',
      statPower: 78,
      statSpeed: 86,
      statMobility: 100,
      desc: '人氣彎刃戰術刀！附指環與漸層幻彩刀身，貼身雙倍破盾斬擊＋極速移動。'
    },
    {
      id: 'm4a1_carbine',
      name: '特戰卡賓步槍',
      enName: 'Spec-Ops Carbine',
      category: 'rifle',
      slot: 'gun',
      type: 'rifle',
      isMelee: false,
      cost: 12500,
      damage: 1,
      fireRate: 138,
      moveBoost: 1.0,
      pellets: 1,
      scopeStyle: 'holo',
      soundProfile: 'rifle',
      bodyColor: '#1f2937',
      secondaryColor: '#374151',
      accentColor: '#9ca3af',
      glowColor: '#22c55e',
      beamColor: '#fde047',
      statPower: 68,
      statSpeed: 88,
      statMobility: 78,
      desc: '特種部隊制式突擊步槍，附戰術導軌與全息瞄準鏡，穩定精準！'
    },
    {
      id: 'deagle_chrome',
      name: '銀鷹重型手槍',
      enName: 'Silver Hawk Heavy Pistol',
      category: 'sidearm',
      slot: 'gun',
      type: 'deagle',
      isMelee: false,
      cost: 15000,
      damage: 2,
      fireRate: 265,
      moveBoost: 1.05,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'deagle',
      bodyColor: '#cbd5e1',
      secondaryColor: '#94a3b8',
      accentColor: '#1e293b',
      glowColor: '#facc15',
      beamColor: '#fef08a',
      statPower: 86,
      statSpeed: 64,
      statMobility: 88,
      desc: '重型亮銀鍍鉻大口徑手槍，槍聲震撼，單發即可重創 Boss 護盾！'
    },
    {
      id: 'ak47_gold',
      name: '黃金突擊步槍',
      enName: 'Golden Assault Rifle',
      category: 'rifle',
      slot: 'gun',
      type: 'ak',
      isMelee: false,
      cost: 23000,
      damage: 2,
      fireRate: 180,
      moveBoost: 0.99,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'ak',
      bodyColor: '#d97706',
      secondaryColor: '#7c2d12',
      accentColor: '#fde047',
      glowColor: '#facc15',
      beamColor: '#facc15',
      statPower: 84,
      statSpeed: 76,
      statMobility: 75,
      desc: '經典彎彈匣與實木槍托配上黃金槍身，雙倍火力連發超霸氣！'
    },
    {
      id: 'awp_sniper',
      name: '極光戰術狙擊槍',
      enName: 'Aurora Tactical Sniper',
      category: 'rifle',
      slot: 'gun',
      type: 'sniper',
      isMelee: false,
      cost: 26500,
      damage: 3,
      fireRate: 400,
      moveBoost: 0.94,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'sniper',
      bodyColor: '#15803d',
      secondaryColor: '#1e293b',
      accentColor: '#0f172a',
      glowColor: '#34d399',
      beamColor: '#fef08a',
      statPower: 100,
      statSpeed: 42,
      statMobility: 66,
      desc: '軍綠槍身＋高倍十字狙擊鏡，三倍超高傷害，快速擊破高血量隱藏魔王！'
    },
    {
      id: 'cyber_katana',
      name: '霓虹武士刀',
      enName: 'Cyber Katana',
      category: 'melee',
      slot: 'knife',
      type: 'katana',
      isMelee: true,
      cost: 35000,
      damage: 2,
      fireRate: 200,
      moveBoost: 1.32,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'katana',
      bodyColor: '#38bdf8',
      secondaryColor: '#0f172a',
      accentColor: '#f43f5e',
      glowColor: '#22d3ee',
      beamColor: '#22d3ee',
      statPower: 88,
      statSpeed: 88,
      statMobility: 100,
      desc: '傳說級光刃武士刀！最快移動速度＋超長刀刃距離，近戰斬擊雙倍傷害！'
    },
    {
      id: 'm134_minigun',
      name: '六管火神旋轉機槍',
      enName: 'Vulcan Rotary Blaster',
      category: 'heavy',
      slot: 'gun',
      type: 'minigun',
      isMelee: false,
      cost: 50000,
      damage: 1,
      fireRate: 90,
      moveBoost: 0.92,
      pellets: 1,
      scopeStyle: 'reddot',
      soundProfile: 'minigun',
      bodyColor: '#334155',
      secondaryColor: '#0f172a',
      accentColor: '#f59e0b',
      glowColor: '#f97316',
      beamColor: '#fb923c',
      statPower: 76,
      statSpeed: 100,
      statMobility: 60,
      desc: '六管高速旋轉加特林機槍，全場最快極速射速，狂掃高血量魔王超紓壓！'
    },
    {
      id: 'railgun_omega',
      name: '傳說磁軌重砲',
      enName: 'Omega Railgun',
      category: 'heavy',
      slot: 'gun',
      type: 'railgun',
      isMelee: false,
      cost: 64000,
      damage: 3,
      fireRate: 245,
      moveBoost: 1.0,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'railgun',
      bodyColor: '#1e1b4b',
      secondaryColor: '#312e81',
      accentColor: '#facc15',
      glowColor: '#38bdf8',
      beamColor: '#38bdf8',
      statPower: 100,
      statSpeed: 74,
      statMobility: 78,
      desc: '終極滿分神武！雙軌電磁光束＋三倍重砲傷害，高血量魔王剋星！'
    },
    {
      id: 'butterfly_knife',
      name: '蝴蝶甩刀',
      enName: 'Butterfly Knife',
      category: 'melee',
      slot: 'knife',
      type: 'butterfly',
      isMelee: true,
      cost: 6500,
      damage: 1,
      fireRate: 185,
      moveBoost: 1.27,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'karambit',
      bodyColor: '#06b6d4',
      secondaryColor: '#0f172a',
      accentColor: '#38bdf8',
      glowColor: '#22d3ee',
      beamColor: '#67e8f9',
      statPower: 66,
      statSpeed: 94,
      statMobility: 99,
      desc: '經典雙柄鏤空金屬蝴蝶刀！超高攻速與帥氣切刀手感，近戰連斬超俐落。'
    },
    {
      id: 'revolver_magnum',
      name: '重型鍍鉻左輪手槍',
      enName: 'Chrome Six-Shooter',
      category: 'sidearm',
      slot: 'gun',
      type: 'revolver',
      isMelee: false,
      cost: 5500,
      damage: 2,
      fireRate: 295,
      moveBoost: 1.05,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'deagle',
      bodyColor: '#e2e8f0',
      secondaryColor: '#78350f',
      accentColor: '#94a3b8',
      glowColor: '#f59e0b',
      beamColor: '#fef08a',
      statPower: 85,
      statSpeed: 58,
      statMobility: 88,
      desc: '經典六發轉輪鍍鉻左輪與實木握把，每發皆為雙倍破甲重擊！'
    },
    {
      id: 'p90_pdw',
      name: '未來緊湊衝鋒槍',
      enName: 'Top-Feed Compact PDW',
      category: 'sidearm',
      slot: 'gun',
      type: 'p90',
      isMelee: false,
      cost: 9800,
      damage: 1,
      fireRate: 105,
      moveBoost: 1.08,
      pellets: 1,
      scopeStyle: 'reddot',
      soundProfile: 'smg',
      bodyColor: '#334155',
      secondaryColor: '#0f172a',
      accentColor: '#38bdf8',
      glowColor: '#38bdf8',
      beamColor: '#bae6fd',
      statPower: 58,
      statSpeed: 97,
      statMobility: 90,
      desc: '頂置透明彈匣無托衝鋒槍，極高射速＋高移速邊跑邊掃射！'
    },
    {
      id: 'scar_heavy',
      name: '沙漠特戰步槍',
      enName: 'Sandstorm Heavy Rifle',
      category: 'rifle',
      slot: 'gun',
      type: 'scar',
      isMelee: false,
      cost: 17000,
      damage: 2,
      fireRate: 162,
      moveBoost: 0.99,
      pellets: 1,
      scopeStyle: 'holo',
      soundProfile: 'rifle',
      bodyColor: '#d97706',
      secondaryColor: '#92400e',
      accentColor: '#fef3c7',
      glowColor: '#fbbf24',
      beamColor: '#fde047',
      statPower: 82,
      statSpeed: 82,
      statMobility: 78,
      desc: '沙漠塗裝重型特戰步槍搭配全息鏡，雙倍傷害連發穩如泰山！'
    },
    {
      id: 'tactical_tomahawk',
      name: '特戰戰斧',
      enName: 'Tactical Tomahawk',
      category: 'melee',
      slot: 'knife',
      type: 'tomahawk',
      isMelee: true,
      cost: 19500,
      damage: 2,
      fireRate: 250,
      moveBoost: 1.26,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'knife',
      bodyColor: '#475569',
      secondaryColor: '#1e293b',
      accentColor: '#ef4444',
      glowColor: '#f87171',
      beamColor: '#fca5a5',
      statPower: 86,
      statSpeed: 74,
      statMobility: 96,
      desc: '重型軍用戰術手斧！厚實雙倍破盾重劈，近戰專砍菁英與魔王！'
    },
    {
      id: 'aa12_autoshotgun',
      name: '連發鼓匣散彈槍',
      enName: 'Drum Auto Shotgun',
      category: 'heavy',
      slot: 'gun',
      type: 'autoshotgun',
      isMelee: false,
      cost: 29000,
      damage: 2,
      fireRate: 205,
      moveBoost: 0.96,
      pellets: 6,
      scopeStyle: 'reddot',
      soundProfile: 'shotgun',
      bodyColor: '#1e293b',
      secondaryColor: '#475569',
      accentColor: '#f97316',
      glowColor: '#fb923c',
      beamColor: '#fdba74',
      statPower: 92,
      statSpeed: 74,
      statMobility: 70,
      desc: '大型圓形彈鼓全自動連發散彈槍！一次噴出 6 發散彈＋雙倍破盾！'
    },
    {
      id: 'barrett_50',
      name: '重型反裝甲狙擊槍',
      enName: 'Titan Anti-Armor Sniper',
      category: 'rifle',
      slot: 'gun',
      type: 'barrett',
      isMelee: false,
      cost: 42000,
      damage: 4,
      fireRate: 430,
      moveBoost: 0.91,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'sniper',
      bodyColor: '#334155',
      secondaryColor: '#0f172a',
      accentColor: '#facc15',
      glowColor: '#ef4444',
      beamColor: '#fef08a',
      statPower: 100,
      statSpeed: 38,
      statMobility: 62,
      desc: '超長槍口制退器反器材重狙！單發 4 倍毀滅傷害，三槍轟翻大魔王！'
    },
    {
      id: 'plasma_greatsword',
      name: '龍炎光劍',
      enName: 'Dragon Plasma Blade',
      category: 'melee',
      slot: 'knife',
      type: 'lightsaber',
      isMelee: true,
      cost: 56000,
      damage: 3,
      fireRate: 210,
      moveBoost: 1.35,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'katana',
      bodyColor: '#ef4444',
      secondaryColor: '#0f172a',
      accentColor: '#facc15',
      glowColor: '#f97316',
      beamColor: '#fb923c',
      statPower: 98,
      statSpeed: 90,
      statMobility: 100,
      desc: '終極近戰神武！熾熱紅金雙刃光劍，全場最快跑速＋貼身 3 倍烈焰重斬！'
    },
    {
      id: 'plasma_launcher',
      name: '星際電漿連發砲',
      enName: 'Nova Plasma Cannon',
      category: 'heavy',
      slot: 'gun',
      type: 'plasma_cannon',
      isMelee: false,
      cost: 74000,
      damage: 4,
      fireRate: 235,
      moveBoost: 1.02,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'railgun',
      bodyColor: '#581c87',
      secondaryColor: '#1e1b4b',
      accentColor: '#f472b6',
      glowColor: '#e879f9',
      beamColor: '#f0abfc',
      statPower: 100,
      statSpeed: 80,
      statMobility: 82,
      desc: '傳說級星際電漿雙核重砲！4 倍毀滅傷害＋高速連射！'
    },
    {
      id: 'usp_silenced',
      name: '消音特工手槍',
      enName: 'Silenced Agent Pistol',
      category: 'sidearm',
      slot: 'gun',
      type: 'usp',
      isMelee: false,
      cost: 3200,
      damage: 1,
      fireRate: 190,
      moveBoost: 1.07,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'pistol',
      bodyColor: '#1e293b',
      secondaryColor: '#0f172a',
      accentColor: '#38bdf8',
      glowColor: '#38bdf8',
      beamColor: '#bae6fd',
      statPower: 54,
      statSpeed: 78,
      statMobility: 92,
      desc: '加長戰術滅音管特工配槍，射擊穩定無後座力、高移速超俐落！'
    },
    {
      id: 'kunai_shadow',
      name: '暗影忍者苦無',
      enName: 'Shadow Kunai',
      category: 'melee',
      slot: 'knife',
      type: 'kunai',
      isMelee: true,
      cost: 4800,
      damage: 1,
      fireRate: 165,
      moveBoost: 1.29,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'karambit',
      bodyColor: '#312e81',
      secondaryColor: '#0f172a',
      accentColor: '#a855f7',
      glowColor: '#c084fc',
      beamColor: '#d8b4fe',
      statPower: 64,
      statSpeed: 98,
      statMobility: 100,
      desc: '忍者暗殺專用環柄苦無！全近戰最快揮刀攻速＋疾風移速！'
    },
    {
      id: 'uzi_micro',
      name: '微型速射衝鋒槍',
      enName: 'Rapid Micro SMG',
      category: 'sidearm',
      slot: 'gun',
      type: 'uzi',
      isMelee: false,
      cost: 7200,
      damage: 1,
      fireRate: 96,
      moveBoost: 1.09,
      pellets: 1,
      scopeStyle: 'iron',
      soundProfile: 'smg',
      bodyColor: '#334155',
      secondaryColor: '#1e293b',
      accentColor: '#f59e0b',
      glowColor: '#fbbf24',
      beamColor: '#fde047',
      statPower: 52,
      statSpeed: 99,
      statMobility: 94,
      desc: '超緊湊單手極速微衝，接近機槍般的瘋狂射速與頂級機動性！'
    },
    {
      id: 'machete_jungle',
      name: '叢林開山刀',
      enName: 'Jungle Machete',
      category: 'melee',
      slot: 'knife',
      type: 'machete',
      isMelee: true,
      cost: 13800,
      damage: 2,
      fireRate: 235,
      moveBoost: 1.26,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'knife',
      bodyColor: '#64748b',
      secondaryColor: '#14532d',
      accentColor: '#4ade80',
      glowColor: '#22c55e',
      beamColor: '#86efac',
      statPower: 84,
      statSpeed: 76,
      statMobility: 96,
      desc: '加寬叢林厚重開山長刀！刀距寬廣、貼身雙倍重劈輕鬆破盾！'
    },
    {
      id: 'vector_kriss',
      name: '雪白極速衝鋒槍',
      enName: 'Frostbite Rapid SMG',
      category: 'sidearm',
      slot: 'gun',
      type: 'vector',
      isMelee: false,
      cost: 18500,
      damage: 2,
      fireRate: 112,
      moveBoost: 1.06,
      pellets: 1,
      scopeStyle: 'reddot',
      soundProfile: 'smg',
      bodyColor: '#f8fafc',
      secondaryColor: '#1e293b',
      accentColor: '#06b6d4',
      glowColor: '#22d3ee',
      beamColor: '#67e8f9',
      statPower: 78,
      statSpeed: 96,
      statMobility: 88,
      desc: '雪白未來感垂直減震衝鋒槍！極速連發兼具雙倍破甲火力！'
    },
    {
      id: 'aug_bullpup',
      name: '無托光學步槍',
      enName: 'Bullpup Optic Rifle',
      category: 'rifle',
      slot: 'gun',
      type: 'aug',
      isMelee: false,
      cost: 21500,
      damage: 2,
      fireRate: 145,
      moveBoost: 1.01,
      pellets: 1,
      scopeStyle: 'holo',
      soundProfile: 'rifle',
      bodyColor: '#3f6212',
      secondaryColor: '#1a2e05',
      accentColor: '#a3e635',
      glowColor: '#84cc16',
      beamColor: '#d9f99d',
      statPower: 84,
      statSpeed: 86,
      statMobility: 82,
      desc: '軍綠無托式突擊步槍內建光學瞄鏡，精準連射雙倍傷害！'
    },
    {
      id: 'm24_arctic',
      name: '極地迷彩狙擊槍',
      enName: 'Arctic Camo Sniper',
      category: 'rifle',
      slot: 'gun',
      type: 'm24',
      isMelee: false,
      cost: 32000,
      damage: 3,
      fireRate: 345,
      moveBoost: 0.96,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'sniper',
      bodyColor: '#e2e8f0',
      secondaryColor: '#38bdf8',
      accentColor: '#0284c7',
      glowColor: '#38bdf8',
      beamColor: '#e0f2fe',
      statPower: 96,
      statSpeed: 54,
      statMobility: 74,
      desc: '冰藍極地迷彩輕量栓動狙擊槍，開鏡拉栓更快、三倍精準爆頭！'
    },
    {
      id: 'm249_saw',
      name: '重裝班用輕機槍',
      enName: 'Squad Support LMG',
      category: 'heavy',
      slot: 'gun',
      type: 'lmg',
      isMelee: false,
      cost: 38000,
      damage: 2,
      fireRate: 112,
      moveBoost: 0.92,
      pellets: 1,
      scopeStyle: 'reddot',
      soundProfile: 'minigun',
      bodyColor: '#334155',
      secondaryColor: '#1e293b',
      accentColor: '#22c55e',
      glowColor: '#4ade80',
      beamColor: '#fde047',
      statPower: 88,
      statSpeed: 94,
      statMobility: 62,
      desc: '大型綠色彈鏈盒班用機槍，雙倍傷害高速壓制全場敵人！'
    },
    {
      id: 'frost_scythe',
      name: '極地寒冰鐮刀',
      enName: 'Frost Scythe',
      category: 'melee',
      slot: 'knife',
      type: 'scythe',
      isMelee: true,
      cost: 46000,
      damage: 3,
      fireRate: 225,
      moveBoost: 1.33,
      pellets: 1,
      scopeStyle: 'none',
      soundProfile: 'katana',
      bodyColor: '#38bdf8',
      secondaryColor: '#0f172a',
      accentColor: '#e0f2fe',
      glowColor: '#38bdf8',
      beamColor: '#bae6fd',
      statPower: 96,
      statSpeed: 84,
      statMobility: 100,
      desc: '傳說寒冰晶體長柄死神鐮刀！超長近戰範圍＋三倍極凍重斬！'
    },
    {
      id: 'hyper_laser',
      name: '超新星雷射殲滅砲',
      enName: 'Hyperion Laser Cannon',
      category: 'heavy',
      slot: 'gun',
      type: 'laser_cannon',
      isMelee: false,
      cost: 85000,
      damage: 5,
      fireRate: 250,
      moveBoost: 1.03,
      pellets: 1,
      scopeStyle: 'sniper',
      soundProfile: 'railgun',
      bodyColor: '#0f172a',
      secondaryColor: '#1e3a8a',
      accentColor: '#facc15',
      glowColor: '#fde047',
      beamColor: '#fde047',
      statPower: 100,
      statSpeed: 82,
      statMobility: 84,
      desc: '全武器庫最高殿堂神武！金藍軌道光束砲，驚人 5 倍殲滅傷害秒碎大魔王！'
    }
  ];

  // Keep Armory sorted by cost ascending (free starter gun & knife always first!)
  window.CUBE_WEAPONS.sort((a, b) => a.cost - b.cost);

  // High-detail realistic SVG illustrations for the Shop Armory cards
  window.renderWeaponSVG = function (wp) {
    const id = `grad_${wp.id}`;
    switch (wp.type) {
      case 'pistol':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#64748b"/>
                <stop offset="50%" stop-color="#334155"/>
                <stop offset="100%" stop-color="#0f172a"/>
              </linearGradient>
            </defs>
            <rect x="64" y="24" width="114" height="22" rx="3" fill="url(#${id})" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="178" y="28" width="14" height="12" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="1"/>
            <rect x="74" y="29" width="22" height="4" rx="1" fill="#0f172a"/>
            <rect x="74" y="36" width="22" height="4" rx="1" fill="#0f172a"/>
            <rect x="116" y="26" width="26" height="8" rx="1" fill="#94a3b8"/>
            <rect x="166" y="20" width="7" height="4" fill="#38bdf8"/>
            <rect x="68" y="20" width="8" height="4" fill="#cbd5e1"/>
            <path d="M68 46 H166 L160 54 H122 L114 54 L106 88 H74 L84 54 H68 Z" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
            <path d="M108 54 H132 C132 66 122 69 112 69 L109 69" fill="none" stroke="#475569" stroke-width="3"/>
            <path d="M117 54 Q115 62 121 64" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M84 58 L98 58 L91 83 L78 83 Z" fill="#0f172a" opacity="0.7"/>
          </svg>`;

      case 'pocket_knife':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#f1f5f9"/>
                <stop offset="55%" stop-color="#94a3b8"/>
                <stop offset="100%" stop-color="#475569"/>
              </linearGradient>
            </defs>
            <!-- Classic Folding Drop-Point Blade -->
            <path d="M116 40 L182 36 C194 36 202 42 206 49 C190 59 162 60 116 58 Z" fill="url(#${id})" stroke="#e2e8f0" stroke-width="1.4"/>
            <circle cx="132" cy="46" r="3" fill="#475569"/>
            <!-- Folding Tactical Handle -->
            <rect x="44" y="38" width="76" height="22" rx="8" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="56" y="43" width="52" height="12" rx="4" fill="#1e293b"/>
            <circle cx="110" cy="49" r="4" fill="#f59e0b" stroke="#0f172a" stroke-width="1.2"/>
            <circle cx="54" cy="49" r="3" fill="#94a3b8"/>
          </svg>`;

      case 'deagle':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#f8fafc"/>
                <stop offset="45%" stop-color="#cbd5e1"/>
                <stop offset="100%" stop-color="#64748b"/>
              </linearGradient>
            </defs>
            <polygon points="56,22 186,22 194,30 194,45 56,45" fill="url(#${id})" stroke="#ffffff" stroke-width="1.4"/>
            <line x1="120" y1="22" x2="120" y2="45" stroke="#475569" stroke-width="2"/>
            <rect x="128" y="26" width="52" height="5" rx="1" fill="#475569" opacity="0.55"/>
            <rect x="64" y="27" width="4" height="14" fill="#475569"/>
            <rect x="71" y="27" width="4" height="14" fill="#475569"/>
            <rect x="78" y="27" width="4" height="14" fill="#475569"/>
            <path d="M62 45 H170 L162 55 H122 L106 89 H68 L82 55 H62 Z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.2"/>
            <path d="M82 56 L104 56 L93 85 L74 85 Z" fill="#1e293b"/>
            <path d="M108 55 H134 C134 67 124 70 112 70" fill="none" stroke="#64748b" stroke-width="3.2"/>
            <path d="M119 55 Q116 63 123 65" fill="none" stroke="#facc15" stroke-width="2.5"/>
          </svg>`;

      case 'knife':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#f8fafc"/>
                <stop offset="45%" stop-color="#cbd5e1"/>
                <stop offset="100%" stop-color="#64748b"/>
              </linearGradient>
            </defs>
            <path d="M104 42 L182 32 C196 30 208 36 216 46 C198 58 176 62 146 61 L104 59 Z" fill="url(#${id})" stroke="#e2e8f0" stroke-width="1.5"/>
            <path d="M114 47 L186 41" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
            <path d="M110 40 L116 36 L122 39 L128 35 L134 38 L140 34 L146 37" fill="none" stroke="#94a3b8" stroke-width="2"/>
            <rect x="96" y="28" width="10" height="44" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>
            <rect x="34" y="40" width="62" height="20" rx="5" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
            <line x1="48" y1="41" x2="48" y2="59" stroke="#475569" stroke-width="3"/>
            <line x1="60" y1="41" x2="60" y2="59" stroke="#475569" stroke-width="3"/>
            <line x1="72" y1="41" x2="72" y2="59" stroke="#475569" stroke-width="3"/>
            <line x1="84" y1="41" x2="84" y2="59" stroke="#475569" stroke-width="3"/>
            <circle cx="40" cy="50" r="3.5" fill="#94a3b8"/>
          </svg>`;

      case 'karambit':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(236,72,153,0.45)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#f59e0b"/>
                <stop offset="50%" stop-color="#ec4899"/>
                <stop offset="100%" stop-color="#6366f1"/>
              </linearGradient>
            </defs>
            <path d="M112 36 C148 22 186 30 202 68 C184 54 156 50 116 58 Z" fill="url(#${id})" stroke="#fdf2f8" stroke-width="1.6"/>
            <path d="M124 44 C154 36 176 42 190 58" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.65"/>
            <path d="M56 56 C72 34 94 30 116 36 L118 58 C96 54 78 58 66 72 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.6"/>
            <circle cx="84" cy="46" r="3" fill="#94a3b8"/>
            <circle cx="102" cy="45" r="3" fill="#94a3b8"/>
            <circle cx="52" cy="68" r="14" fill="none" stroke="#334155" stroke-width="7"/>
            <circle cx="52" cy="68" r="14" fill="none" stroke="#94a3b8" stroke-width="1.6"/>
          </svg>`;

      case 'katana':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_14px_rgba(56,189,248,0.5)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#e0f2fe"/>
                <stop offset="50%" stop-color="#38bdf8"/>
                <stop offset="100%" stop-color="#22d3ee"/>
              </linearGradient>
            </defs>
            <path d="M84 44 Q158 40 226 28 L218 40 Q154 52 84 54 Z" fill="url(#${id})" stroke="#ffffff" stroke-width="1.5"/>
            <path d="M88 49 Q154 46 214 35" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.75"/>
            <rect x="78" y="32" width="8" height="34" rx="3" fill="#f43f5e" stroke="#fda4af" stroke-width="1.2"/>
            <rect x="18" y="43" width="60" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
            <path d="M26 43 L34 55 L42 43 L50 55 L58 43 L66 55 L74 43" fill="none" stroke="#f43f5e" stroke-width="2.4"/>
          </svg>`;

      case 'smg':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <rect x="20" y="34" width="44" height="8" rx="2" fill="#334155" stroke="#64748b"/>
            <rect x="16" y="30" width="8" height="24" rx="2" fill="#0f172a"/>
            <rect x="60" y="28" width="114" height="22" rx="4" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>
            <rect x="174" y="34" width="32" height="10" rx="2" fill="#0f172a" stroke="#475569"/>
            <rect x="132" y="32" width="40" height="14" rx="3" fill="#334155"/>
            <rect x="92" y="16" width="26" height="12" rx="2" fill="#0f172a" stroke="#94a3b8"/>
            <circle cx="105" cy="22" r="3" fill="#ef4444"/>
            <path d="M126 50 L140 50 L148 84 L134 86 Z" fill="#0f172a" stroke="#475569" stroke-width="1.4"/>
            <path d="M76 50 L92 50 L84 82 L68 80 Z" fill="#1e293b" stroke="#475569" stroke-width="1.4"/>
            <path d="M90 50 H112 C112 60 104 63 94 63" fill="none" stroke="#64748b" stroke-width="2.5"/>
          </svg>`;

      case 'shotgun':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <path d="M16 42 L68 36 L72 54 L20 68 Z" fill="#92400e" stroke="#d97706" stroke-width="1.4"/>
            <rect x="12" y="42" width="6" height="27" rx="2" fill="#0f172a"/>
            <rect x="66" y="30" width="54" height="22" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.4"/>
            <rect x="82" y="35" width="22" height="7" rx="1" fill="#0f172a"/>
            <rect x="120" y="31" width="102" height="9" rx="1.5" fill="#475569" stroke="#cbd5e1" stroke-width="1"/>
            <rect x="120" y="41" width="88" height="8" rx="1.5" fill="#1e293b" stroke="#64748b" stroke-width="1"/>
            <rect x="134" y="40" width="44" height="14" rx="4" fill="#b45309" stroke="#f59e0b" stroke-width="1.2"/>
            <line x1="144" y1="41" x2="144" y2="53" stroke="#78350f" stroke-width="2.5"/>
            <line x1="154" y1="41" x2="154" y2="53" stroke="#78350f" stroke-width="2.5"/>
            <line x1="164" y1="41" x2="164" y2="53" stroke="#78350f" stroke-width="2.5"/>
            <path d="M72 52 H96 C96 62 86 64 76 64" fill="none" stroke="#64748b" stroke-width="2.5"/>
          </svg>`;

      case 'rifle':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
            <path d="M14 32 L58 32 L58 48 L14 58 Z" fill="#1f2937" stroke="#6b7280" stroke-width="1.3"/>
            <rect x="52" y="34" width="18" height="10" fill="#374151"/>
            <rect x="68" y="30" width="60" height="22" rx="2" fill="#1f2937" stroke="#9ca3af" stroke-width="1.4"/>
            <rect x="128" y="31" width="56" height="16" rx="2" fill="#374151" stroke="#9ca3af" stroke-width="1.2"/>
            <line x1="132" y1="36" x2="180" y2="36" stroke="#111827" stroke-width="3" stroke-dasharray="5 3"/>
            <rect x="184" y="35" width="34" height="7" fill="#4b5563"/>
            <rect x="216" y="33" width="12" height="11" rx="1.5" fill="#111827" stroke="#9ca3af"/>
            <rect x="86" y="16" width="28" height="14" rx="2" fill="#111827" stroke="#9ca3af" stroke-width="1.3"/>
            <rect x="92" y="19" width="16" height="8" fill="#064e3b"/>
            <circle cx="100" cy="23" r="2.2" fill="#22c55e"/>
            <path d="M104 52 L122 52 L128 84 L110 86 Z" fill="#374151" stroke="#6b7280" stroke-width="1.3"/>
            <path d="M74 52 L88 52 L80 80 L66 78 Z" fill="#111827" stroke="#4b5563" stroke-width="1.3"/>
            <rect x="150" y="47" width="10" height="22" rx="2" fill="#111827" stroke="#6b7280"/>
          </svg>`;

      case 'ak':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(250,204,21,0.4)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#fef08a"/>
                <stop offset="50%" stop-color="#eab308"/>
                <stop offset="100%" stop-color="#a16207"/>
              </linearGradient>
            </defs>
            <path d="M14 40 L68 35 L68 52 L16 64 Z" fill="#9a3412" stroke="#ea580c" stroke-width="1.4"/>
            <rect x="66" y="30" width="66" height="22" rx="2" fill="url(#${id})" stroke="#fef9c3" stroke-width="1.4"/>
            <rect x="132" y="32" width="44" height="16" rx="3" fill="#9a3412" stroke="#ea580c" stroke-width="1.2"/>
            <rect x="176" y="36" width="44" height="7" fill="url(#${id})"/>
            <polygon points="204,36 212,24 216,36" fill="#ca8a04"/>
            <path d="M108 52 L126 52 C130 68 138 78 148 86 L130 90 C118 80 112 68 108 52 Z" fill="url(#${id})" stroke="#fef9c3" stroke-width="1.3"/>
            <path d="M72 52 L86 52 L78 80 L64 78 Z" fill="#7c2d12" stroke="#c2410c" stroke-width="1.3"/>
          </svg>`;

      case 'sniper':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]">
            <path d="M10 38 H152 L148 54 H88 L74 68 H14 V54 H44 V46 H10 Z" fill="#15803d" stroke="#4ade80" stroke-width="1.3"/>
            <rect x="152" y="35" width="68" height="8" fill="#1e293b" stroke="#64748b" stroke-width="1"/>
            <rect x="218" y="32" width="14" height="14" rx="2" fill="#0f172a" stroke="#94a3b8"/>
            <rect x="78" y="14" width="64" height="12" rx="3" fill="#0f172a" stroke="#94a3b8" stroke-width="1.4"/>
            <rect x="138" y="11" width="16" height="18" rx="3" fill="#1e293b" stroke="#34d399" stroke-width="1.4"/>
            <rect x="66" y="13" width="14" height="14" rx="2" fill="#1e293b" stroke="#94a3b8"/>
            <rect x="92" y="26" width="6" height="11" fill="#475569"/>
            <rect x="122" y="26" width="6" height="11" fill="#475569"/>
            <rect x="98" y="54" width="18" height="18" rx="2" fill="#0f172a" stroke="#64748b"/>
            <line x1="150" y1="54" x2="164" y2="78" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
            <line x1="150" y1="54" x2="142" y2="78" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
          </svg>`;

      case 'minigun':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(249,115,22,0.4)]">
            <path d="M54 34 L62 18 H114 L122 34" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linejoin="round"/>
            <rect x="34" y="32" width="90" height="34" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
            <rect x="22" y="40" width="14" height="18" rx="3" fill="#0f172a" stroke="#64748b"/>
            <rect x="124" y="34" width="100" height="5" fill="#64748b"/>
            <rect x="124" y="42" width="100" height="5" fill="#94a3b8"/>
            <rect x="124" y="50" width="100" height="5" fill="#64748b"/>
            <rect x="124" y="58" width="100" height="5" fill="#475569"/>
            <rect x="150" y="32" width="10" height="33" rx="2" fill="#f59e0b" stroke="#fef08a"/>
            <rect x="198" y="32" width="10" height="33" rx="2" fill="#f59e0b" stroke="#fef08a"/>
            <rect x="64" y="66" width="44" height="24" rx="4" fill="#334155" stroke="#f59e0b" stroke-width="1.5"/>
            <line x1="72" y1="74" x2="100" y2="74" stroke="#facc15" stroke-width="4" stroke-dasharray="4 3"/>
          </svg>`;

      case 'butterfly':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(34,211,238,0.45)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#06b6d4"/>
                <stop offset="50%" stop-color="#e0f2fe"/>
                <stop offset="100%" stop-color="#38bdf8"/>
              </linearGradient>
            </defs>
            <rect x="24" y="34" width="76" height="12" rx="5" transform="rotate(-12 62 40)" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
            <rect x="24" y="54" width="76" height="12" rx="5" transform="rotate(12 62 60)" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
            <circle cx="42" cy="40" r="2.5" fill="#22d3ee"/><circle cx="60" cy="37" r="2.5" fill="#22d3ee"/>
            <circle cx="42" cy="60" r="2.5" fill="#22d3ee"/><circle cx="60" cy="63" r="2.5" fill="#22d3ee"/>
            <path d="M98 44 L196 40 C212 41 218 46 220 50 C206 58 186 58 98 56 Z" fill="url(#${id})" stroke="#ffffff" stroke-width="1.4"/>
            <circle cx="96" cy="44" r="4" fill="#94a3b8"/><circle cx="96" cy="56" r="4" fill="#94a3b8"/>
          </svg>`;

      case 'tomahawk':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(239,68,68,0.35)]">
            <rect x="22" y="45" width="156" height="14" rx="5" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>
            <rect x="30" y="47" width="46" height="10" rx="3" fill="#ef4444" opacity="0.85"/>
            <path d="M158 44 L182 14 C202 24 214 38 214 54 C202 58 186 56 172 52 Z" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.6"/>
            <path d="M168 58 L194 84 L174 72 L156 58 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.3"/>
            <circle cx="176" cy="46" r="5" fill="#0f172a" stroke="#ef4444" stroke-width="1.5"/>
          </svg>`;

      case 'lightsaber':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_0_16px_rgba(249,115,22,0.8)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#fef08a"/>
                <stop offset="40%" stop-color="#f97316"/>
                <stop offset="100%" stop-color="#ef4444"/>
              </linearGradient>
            </defs>
            <rect x="18" y="42" width="54" height="16" rx="4" fill="#0f172a" stroke="#facc15" stroke-width="1.6"/>
            <rect x="68" y="34" width="12" height="32" rx="3" fill="#b91c1c" stroke="#facc15" stroke-width="1.5"/>
            <rect x="80" y="43" width="144" height="14" rx="7" fill="url(#${id})" stroke="#ffffff" stroke-width="1.5"/>
            <rect x="82" y="47" width="136" height="6" rx="3" fill="#fef9c3"/>
          </svg>`;

      case 'revolver':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(250,204,21,0.3)]">
            <rect x="116" y="26" width="84" height="16" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="122" y="42" width="66" height="6" fill="#94a3b8"/>
            <rect x="78" y="28" width="40" height="28" rx="6" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
            <line x1="84" y1="36" x2="112" y2="36" stroke="#475569" stroke-width="3"/>
            <line x1="84" y1="46" x2="112" y2="46" stroke="#475569" stroke-width="3"/>
            <path d="M52 84 L68 48 L88 52 L74 86 Z" fill="#92400e" stroke="#f59e0b" stroke-width="1.4"/>
            <circle cx="98" cy="64" r="9" fill="none" stroke="#94a3b8" stroke-width="2.5"/>
          </svg>`;

      case 'p90':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(56,189,248,0.35)]">
            <path d="M22 38 H186 L196 50 L182 68 H144 L132 58 H88 L74 72 H26 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>
            <rect x="52" y="26" width="112" height="11" rx="3" fill="#38bdf8" fill-opacity="0.45" stroke="#38bdf8" stroke-width="1.4"/>
            <rect x="188" y="42" width="26" height="10" rx="2" fill="#0f172a" stroke="#94a3b8"/>
            <rect x="118" y="14" width="30" height="12" rx="2" fill="#0f172a" stroke="#38bdf8"/>
            <rect x="44" y="48" width="26" height="14" rx="5" fill="#0b1120" stroke="#475569"/>
            <rect x="92" y="46" width="24" height="12" rx="5" fill="#0b1120" stroke="#475569"/>
          </svg>`;

      case 'scar':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(251,191,36,0.35)]">
            <path d="M14 34 H58 V56 H24 L14 68 Z" fill="#b45309" stroke="#fde68a" stroke-width="1.3"/>
            <rect x="58" y="30" width="104" height="24" rx="3" fill="#d97706" stroke="#fef3c7" stroke-width="1.5"/>
            <rect x="162" y="37" width="52" height="8" fill="#1e293b" stroke="#94a3b8"/>
            <rect x="210" y="34" width="12" height="14" rx="2" fill="#0f172a"/>
            <rect x="94" y="15" width="36" height="15" rx="3" fill="#0f172a" stroke="#fbbf24" stroke-width="1.3"/>
            <rect x="108" y="54" width="20" height="30" rx="2" fill="#92400e" stroke="#fde68a"/>
            <path d="M74 54 L88 54 L80 80 L66 78 Z" fill="#1e293b" stroke="#64748b"/>
          </svg>`;

      case 'autoshotgun':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(251,146,60,0.4)]">
            <rect x="18" y="32" width="144" height="28" rx="4" fill="#1e293b" stroke="#fb923c" stroke-width="1.6"/>
            <rect x="162" y="36" width="56" height="12" rx="2" fill="#334155" stroke="#94a3b8"/>
            <circle cx="114" cy="70" r="21" fill="#0f172a" stroke="#f97316" stroke-width="2.5"/>
            <circle cx="114" cy="70" r="9" fill="#334155" stroke="#fb923c"/>
            <path d="M62 60 L78 60 L70 84 L56 82 Z" fill="#0f172a" stroke="#64748b"/>
            <rect x="86" y="18" width="32" height="14" rx="2" fill="#0f172a" stroke="#fb923c"/>
          </svg>`;

      case 'barrett':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(239,68,68,0.45)]">
            <rect x="10" y="36" width="128" height="22" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="138" y="39" width="76" height="10" fill="#1e293b" stroke="#64748b"/>
            <polygon points="212,33 232,33 226,55 212,55" fill="#0f172a" stroke="#facc15" stroke-width="1.5"/>
            <rect x="64" y="14" width="68" height="14" rx="3" fill="#0f172a" stroke="#ef4444" stroke-width="1.5"/>
            <rect x="92" y="58" width="26" height="22" rx="2" fill="#0f172a" stroke="#facc15" stroke-width="1.3"/>
            <line x1="146" y1="54" x2="162" y2="82" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="146" y1="54" x2="134" y2="82" stroke="#64748b" stroke-width="3.5" stroke-linecap="round"/>
          </svg>`;

      case 'plasma_cannon':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_0_16px_rgba(232,121,249,0.75)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#c084fc"/>
                <stop offset="50%" stop-color="#f472b6"/>
                <stop offset="100%" stop-color="#fef08a"/>
              </linearGradient>
            </defs>
            <path d="M16 32 H126 L136 62 H64 L48 76 H24 Z" fill="#3b0764" stroke="#e879f9" stroke-width="1.6"/>
            <rect x="122" y="26" width="98" height="14" rx="4" fill="#581c87" stroke="#facc15" stroke-width="1.4"/>
            <rect x="122" y="50" width="98" height="14" rx="4" fill="#581c87" stroke="#facc15" stroke-width="1.4"/>
            <rect x="86" y="40" width="136" height="10" rx="5" fill="url(#${id})"/>
            <circle cx="76" cy="45" r="10" fill="#f0abfc" stroke="#ffffff" stroke-width="2"/>
            <rect x="74" y="12" width="44" height="14" rx="3" fill="#0f172a" stroke="#e879f9"/>
          </svg>`;

      case 'usp':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(56,189,248,0.35)]">
            <rect x="44" y="26" width="96" height="20" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>
            <rect x="140" y="30" width="76" height="12" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
            <rect x="48" y="46" width="84" height="10" rx="2" fill="#0f172a"/>
            <path d="M52 54 L76 54 L66 86 L42 84 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/>
            <rect x="128" y="22" width="6" height="4" fill="#38bdf8"/>
          </svg>`;

      case 'kunai':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(192,132,252,0.5)]">
            <circle cx="34" cy="50" r="14" fill="none" stroke="#c084fc" stroke-width="5"/>
            <rect x="48" y="45" width="52" height="10" rx="3" fill="#1e1b4b" stroke="#a855f7" stroke-width="1.4"/>
            <line x1="60" y1="45" x2="66" y2="55" stroke="#e9d5ff" stroke-width="2"/>
            <line x1="76" y1="45" x2="82" y2="55" stroke="#e9d5ff" stroke-width="2"/>
            <polygon points="100,50 132,28 220,50 132,72" fill="#312e81" stroke="#e9d5ff" stroke-width="1.6"/>
            <line x1="104" y1="50" x2="212" y2="50" stroke="#c084fc" stroke-width="2"/>
          </svg>`;

      case 'uzi':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(251,191,36,0.35)]">
            <rect x="58" y="26" width="108" height="28" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="166" y="34" width="38" height="10" rx="2" fill="#0f172a" stroke="#64748b"/>
            <rect x="26" y="32" width="32" height="8" rx="2" fill="#1e293b" stroke="#94a3b8"/>
            <rect x="98" y="54" width="22" height="40" rx="2" fill="#0f172a" stroke="#f59e0b" stroke-width="1.5"/>
            <rect x="92" y="54" width="34" height="14" rx="2" fill="#1e293b"/>
            <rect x="74" y="20" width="10" height="6" fill="#f59e0b"/>
          </svg>`;

      case 'machete':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(34,197,94,0.35)]">
            <rect x="20" y="46" width="54" height="16" rx="5" fill="#14532d" stroke="#4ade80" stroke-width="1.5"/>
            <path d="M74 44 L214 30 C222 44 218 62 198 66 L74 62 Z" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.6"/>
            <path d="M84 56 L196 58" stroke="#4ade80" stroke-width="2.5" stroke-dasharray="10 6"/>
          </svg>`;

      case 'vector':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(34,211,238,0.45)]">
            <path d="M18 34 H58 V50 H24 Z" fill="#1e293b" stroke="#94a3b8"/>
            <path d="M58 28 H172 L166 56 H128 L112 80 H92 L100 54 H58 Z" fill="#f8fafc" stroke="#06b6d4" stroke-width="1.6"/>
            <rect x="172" y="36" width="44" height="10" rx="2" fill="#0f172a" stroke="#22d3ee"/>
            <rect x="128" y="54" width="16" height="36" rx="2" transform="rotate(14 136 70)" fill="#0f172a" stroke="#06b6d4" stroke-width="1.4"/>
            <rect x="94" y="14" width="32" height="14" rx="2" fill="#0f172a" stroke="#22d3ee"/>
          </svg>`;

      case 'aug':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(132,204,22,0.35)]">
            <path d="M18 36 H162 L152 56 H104 L94 74 H78 L84 56 H42 L26 68 H18 Z" fill="#3f6212" stroke="#a3e635" stroke-width="1.5"/>
            <rect x="162" y="38" width="56" height="8" fill="#1e293b" stroke="#94a3b8"/>
            <rect x="86" y="16" width="56" height="12" rx="3" fill="#1a2e05" stroke="#a3e635" stroke-width="1.4"/>
            <rect x="44" y="56" width="18" height="26" rx="2" fill="#0f172a" stroke="#84cc16"/>
            <rect x="130" y="56" width="10" height="22" rx="2" fill="#1e293b"/>
          </svg>`;

      case 'm24':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_12px_rgba(56,189,248,0.45)]">
            <path d="M12 40 H150 L144 54 H84 L70 68 H14 V54 H42 V48 H12 Z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.5"/>
            <polygon points="34,42 54,42 46,54 28,54" fill="#38bdf8" opacity="0.65"/>
            <polygon points="88,40 116,40 108,54 82,54" fill="#0284c7" opacity="0.55"/>
            <rect x="150" y="36" width="76" height="7" fill="#334155" stroke="#bae6fd"/>
            <rect x="76" y="14" width="66" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
            <rect x="138" y="12" width="14" height="16" rx="3" fill="#0284c7"/>
            <rect x="96" y="26" width="6" height="12" fill="#475569"/>
            <rect x="122" y="26" width="6" height="12" fill="#475569"/>
          </svg>`;

      case 'lmg':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_10px_rgba(74,222,128,0.35)]">
            <rect x="14" y="38" width="44" height="18" rx="3" fill="#1e293b" stroke="#64748b"/>
            <rect x="56" y="30" width="110" height="26" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
            <rect x="166" y="35" width="58" height="10" fill="#1e293b" stroke="#94a3b8"/>
            <rect x="92" y="56" width="42" height="32" rx="4" fill="#15803d" stroke="#4ade80" stroke-width="1.6"/>
            <line x1="98" y1="64" x2="128" y2="64" stroke="#facc15" stroke-width="4" stroke-dasharray="4 3"/>
            <rect x="84" y="16" width="38" height="14" rx="2" fill="#0f172a" stroke="#4ade80"/>
            <line x1="158" y1="56" x2="174" y2="82" stroke="#64748b" stroke-width="3"/>
          </svg>`;

      case 'scythe':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_0_14px_rgba(56,189,248,0.7)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#e0f2fe"/>
                <stop offset="50%" stop-color="#38bdf8"/>
                <stop offset="100%" stop-color="#0284c7"/>
              </linearGradient>
            </defs>
            <rect x="18" y="48" width="154" height="10" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
            <path d="M164 46 C182 14 212 12 226 30 C206 32 192 48 186 84 C172 68 164 58 164 46 Z" fill="url(#${id})" stroke="#ffffff" stroke-width="1.6"/>
            <circle cx="168" cy="52" r="7" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5"/>
          </svg>`;

      case 'laser_cannon':
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_0_18px_rgba(250,204,21,0.8)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#38bdf8"/>
                <stop offset="50%" stop-color="#facc15"/>
                <stop offset="100%" stop-color="#ffffff"/>
              </linearGradient>
            </defs>
            <path d="M12 30 H128 L140 66 H58 L40 80 H18 Z" fill="#0f172a" stroke="#facc15" stroke-width="1.8"/>
            <rect x="122" y="22" width="104" height="14" rx="4" fill="#1e3a8a" stroke="#facc15" stroke-width="1.5"/>
            <rect x="122" y="54" width="104" height="14" rx="4" fill="#1e3a8a" stroke="#facc15" stroke-width="1.5"/>
            <rect x="78" y="39" width="148" height="12" rx="6" fill="url(#${id})"/>
            <circle cx="72" cy="45" r="12" fill="#facc15" stroke="#ffffff" stroke-width="2"/>
            <rect x="74" y="10" width="48" height="14" rx="3" fill="#0f172a" stroke="#facc15"/>
          </svg>`;

      case 'railgun':
      default:
        return `
          <svg viewBox="0 0 240 100" class="w-full h-full drop-shadow-[0_6px_14px_rgba(56,189,248,0.55)]">
            <defs>
              <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#38bdf8"/>
                <stop offset="50%" stop-color="#a855f7"/>
                <stop offset="100%" stop-color="#facc15"/>
              </linearGradient>
            </defs>
            <path d="M16 36 L68 30 H128 L122 58 H74 L62 74 H48 L56 54 H16 Z" fill="#1e1b4b" stroke="#818cf8" stroke-width="1.5"/>
            <rect x="126" y="28" width="98" height="10" rx="2" fill="#312e81" stroke="#facc15" stroke-width="1.3"/>
            <rect x="126" y="48" width="98" height="10" rx="2" fill="#312e81" stroke="#facc15" stroke-width="1.3"/>
            <rect x="92" y="40" width="128" height="6" rx="3" fill="url(#${id})"/>
            <rect x="76" y="14" width="42" height="14" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
            <circle cx="97" cy="21" r="4" fill="#38bdf8"/>
          </svg>`;
    }
  };
})();
