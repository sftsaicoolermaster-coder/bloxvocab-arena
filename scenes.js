(function () {
  'use strict';

  // 8 Original 3D Voxel Lesson Scenes + Parent Home Study Scene
  // Maps all 658 curriculum/reader words into vivid spatial contexts to evoke lesson memory!
  const LESSON_SCENES = [
    {
      id: 'campus',
      icon: '🏫',
      name: '校園教室廣場',
      shortName: '🏫校園',
      subtitle: '學校用品・科目・社團運動・藝文活動',
      memoryCue: '走進陽光教室與操場，從黑板、課本、樂器與社團喚醒校園英文記憶！',
      badgeClass: 'bg-blue-100 text-blue-900',
      cardGradient: 'from-blue-500/25 to-sky-500/15 border-sky-400/60',
      sky: ['#0284c7', '#38bdf8', '#e0f2fe'],
      celestial: { type: 'sun', color: '#fef08a', glow: 'rgba(254,240,138,0.34)' },
      ground: ['#4d7c0f', '#3f6212', '#365314'],
      tiles: { centerA: '#e7e5e4', centerB: '#d6d3d1', outerA: '#65b84b', outerB: '#52a33d', grid: 'rgba(15,23,42,0.12)' },
      skylineColors: ['#fca5a5', '#fcd34d', '#93c5fd', '#fdba74', '#cbd5e1'],
      obstacles: [
        // Giant Classroom Chalkboard Archway
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.4, d: 1.8, color: '#b45309' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.4, d: 1.8, color: '#b45309' },
        { x: 0, y: 4.5, z: 18.8, w: 12.6, h: 2.3, d: 1.6, color: '#14532d' },
        { x: 0, y: 6.8, z: 18.8, w: 13.0, h: 0.45, d: 1.9, color: '#d97706' },
        // Library Bookshelf Towers (left/right back)
        { x: -16, y: 0, z: 15, w: 3.4, h: 6.4, d: 3.0, color: '#92400e' },
        { x: -16, y: 2.0, z: 13.4, w: 2.8, h: 0.9, d: 0.4, color: '#ef4444' },
        { x: -16, y: 3.4, z: 13.4, w: 2.8, h: 0.9, d: 0.4, color: '#3b82f6' },
        { x: -16, y: 4.8, z: 13.4, w: 2.8, h: 0.9, d: 0.4, color: '#facc15' },
        // School Clock Tower (right back)
        { x: 16, y: 0, z: 15, w: 3.4, h: 7.2, d: 3.4, color: '#dc2626' },
        { x: 16, y: 4.8, z: 13.2, w: 1.9, h: 1.9, d: 0.4, color: '#f8fafc' },
        { x: 16, y: 7.2, z: 15, w: 4.0, h: 1.1, d: 4.0, color: '#1e3a8a' },
        // Classroom Desk Blocks (side cover)
        { x: -11.4, y: 0, z: 4, w: 2.6, h: 1.35, d: 1.8, color: '#d97706' },
        { x: 11.4, y: 0, z: 4, w: 2.6, h: 1.35, d: 1.8, color: '#d97706' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#fbbf24' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#38bdf8' }
      ]
    },
    {
      id: 'zoo',
      icon: '🦁',
      name: '動物生態園區',
      shortName: '🦁動物',
      subtitle: '野生動物・寵物昆蟲・海洋與生態習性',
      memoryCue: '漫步陽光野生動物園與生態館，把每種動物與生物特徵刻進畫面裡！',
      badgeClass: 'bg-lime-100 text-lime-900',
      cardGradient: 'from-lime-500/25 to-emerald-500/15 border-lime-400/60',
      sky: ['#0ea5e9', '#7dd3fc', '#fef9c3'],
      celestial: { type: 'sun', color: '#fde047', glow: 'rgba(253,224,71,0.35)' },
      ground: ['#65a30d', '#4d7c0f', '#3f6212'],
      tiles: { centerA: '#fde68a', centerB: '#fcd34d', outerA: '#4ade80', outerB: '#22c55e', grid: 'rgba(20,83,45,0.14)' },
      skylineColors: ['#15803d', '#16a34a', '#65a30d', '#84cc16', '#ca8a04'],
      obstacles: [
        // Safari Wooden Gate Archway
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#78350f' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#78350f' },
        { x: 0, y: 4.8, z: 18.8, w: 13.0, h: 1.5, d: 2.0, color: '#92400e' },
        { x: 0, y: 6.3, z: 18.8, w: 9.0, h: 0.8, d: 1.6, color: '#16a34a' },
        // Voxel Safari Trees (layered trunks + green canopies)
        { x: -16, y: 0, z: 15, w: 1.8, h: 4.5, d: 1.8, color: '#78350f' },
        { x: -16, y: 4.4, z: 15, w: 5.4, h: 2.1, d: 5.4, color: '#15803d' },
        { x: -16, y: 6.4, z: 15, w: 3.4, h: 1.3, d: 3.4, color: '#22c55e' },
        { x: 16, y: 0, z: 15, w: 1.8, h: 4.5, d: 1.8, color: '#78350f' },
        { x: 16, y: 4.4, z: 15, w: 5.4, h: 2.1, d: 5.4, color: '#16a34a' },
        { x: 16, y: 6.4, z: 15, w: 3.4, h: 1.3, d: 3.4, color: '#4ade80' },
        // Wooden Safari Fence & Pond Blocks
        { x: -11.4, y: 0, z: 4, w: 2.8, h: 1.3, d: 1.4, color: '#a16207' },
        { x: 11.4, y: 0, z: 4, w: 2.8, h: 1.0, d: 2.2, color: '#06b6d4' },
        { x: -16, y: 0, z: -15, w: 3.2, h: 4.2, d: 3.2, color: '#65a30d' },
        { x: 16, y: 0, z: -15, w: 3.2, h: 4.2, d: 3.2, color: '#0ea5e9' }
      ]
    },
    {
      id: 'cafe',
      icon: '🍔',
      name: '美食餐廳市集',
      shortName: '🍔美食',
      subtitle: '水果點心・三餐料理・餐廳點餐用語',
      memoryCue: '置身熱鬧的美食市集與咖啡廳，看到餐點菜單就能脫口說出英文！',
      badgeClass: 'bg-orange-100 text-orange-900',
      cardGradient: 'from-orange-500/25 to-amber-500/15 border-amber-400/60',
      sky: ['#ea580c', '#fb923c', '#fef3c7'],
      celestial: { type: 'sun', color: '#fef08a', glow: 'rgba(251,191,36,0.38)' },
      ground: ['#9a3412', '#7c2d12', '#431407'],
      tiles: { centerA: '#fffbeb', centerB: '#fed7aa', outerA: '#fb923c', outerB: '#f97316', grid: 'rgba(124,45,18,0.16)' },
      skylineColors: ['#fdba74', '#f87171', '#fcd34d', '#fb923c', '#fde68a'],
      obstacles: [
        // Striped Market Stall Archway
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.0, d: 1.8, color: '#fef3c7' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.0, d: 1.8, color: '#fef3c7' },
        { x: -4.2, y: 4.8, z: 18.8, w: 2.8, h: 1.5, d: 2.4, color: '#ef4444' },
        { x: -1.4, y: 4.8, z: 18.8, w: 2.8, h: 1.5, d: 2.4, color: '#ffffff' },
        { x: 1.4, y: 4.8, z: 18.8, w: 2.8, h: 1.5, d: 2.4, color: '#ef4444' },
        { x: 4.2, y: 4.8, z: 18.8, w: 2.8, h: 1.5, d: 2.4, color: '#ffffff' },
        // Warm Bakery & Ramen Stall Pillars
        { x: -16, y: 0, z: 15, w: 3.6, h: 5.8, d: 3.4, color: '#b91c1c' },
        { x: -16, y: 5.8, z: 15, w: 4.2, h: 1.1, d: 4.0, color: '#facc15' },
        { x: 16, y: 0, z: 15, w: 3.6, h: 5.8, d: 3.4, color: '#d97706' },
        { x: 16, y: 5.8, z: 15, w: 4.2, h: 1.1, d: 4.0, color: '#ef4444' },
        // Bistro Counter Tables
        { x: -11.4, y: 0, z: 4, w: 2.6, h: 1.4, d: 1.8, color: '#b45309' },
        { x: 11.4, y: 0, z: 4, w: 2.6, h: 1.4, d: 1.8, color: '#b45309' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#f59e0b' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#fb7185' }
      ]
    },
    {
      id: 'home',
      icon: '🏡',
      name: '居家日常小鎮',
      shortName: '🏡居家',
      subtitle: '家庭成員・房間穿搭・時間節慶・健康',
      memoryCue: '回到溫暖的家與社區小鎮，把房間、服裝、時間與健康生活字一次串起！',
      badgeClass: 'bg-teal-100 text-teal-900',
      cardGradient: 'from-teal-500/25 to-emerald-500/15 border-teal-400/60',
      sky: ['#0284c7', '#67e8f9', '#ecfeff'],
      celestial: { type: 'sun', color: '#fef08a', glow: 'rgba(254,240,138,0.34)' },
      ground: ['#15803d', '#166534', '#14532d'],
      tiles: { centerA: '#fef3c7', centerB: '#fde68a', outerA: '#34d399', outerB: '#10b981', grid: 'rgba(15,23,42,0.12)' },
      skylineColors: ['#fda4af', '#fde68a', '#99f6e4', '#bae6fd', '#fed7aa'],
      obstacles: [
        // Cozy House Porch Gate with Warm Roof
        { x: -5.2, y: 0, z: 18.8, w: 1.8, h: 4.8, d: 1.8, color: '#fef9c3' },
        { x: 5.2, y: 0, z: 18.8, w: 1.8, h: 4.8, d: 1.8, color: '#fef9c3' },
        { x: 0, y: 4.6, z: 18.8, w: 12.8, h: 1.4, d: 2.2, color: '#f97316' },
        { x: 0, y: 6.0, z: 18.8, w: 8.6, h: 1.1, d: 1.8, color: '#ea580c' },
        // Pastel Neighbor Houses
        { x: -16, y: 0, z: 15, w: 3.8, h: 4.8, d: 3.6, color: '#fbcfe8' },
        { x: -16, y: 4.8, z: 15, w: 4.4, h: 1.4, d: 4.2, color: '#e11d48' },
        { x: 16, y: 0, z: 15, w: 3.8, h: 4.8, d: 3.6, color: '#bae6fd' },
        { x: 16, y: 4.8, z: 15, w: 4.4, h: 1.4, d: 4.2, color: '#0284c7' },
        // Garden Flowerbeds & White Picket Fences
        { x: -11.4, y: 0, z: 4, w: 2.6, h: 1.15, d: 1.6, color: '#f8fafc' },
        { x: -11.4, y: 1.15, z: 4, w: 2.0, h: 0.45, d: 1.0, color: '#f43f5e' },
        { x: 11.4, y: 0, z: 4, w: 2.6, h: 1.15, d: 1.6, color: '#f8fafc' },
        { x: 11.4, y: 1.15, z: 4, w: 2.0, h: 0.45, d: 1.0, color: '#facc15' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 4.4, d: 3.4, color: '#fde68a' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 4.4, d: 3.4, color: '#a7f3d0' }
      ]
    },
    {
      id: 'nature',
      icon: '🌋',
      name: '自然探險秘境',
      shortName: '🌋自然',
      subtitle: '天氣四季・山海森林・火山與地球奇觀',
      memoryCue: '踏入火山、彩虹、森林與冰河秘境，用壯麗自然風景喚醒課文記憶！',
      badgeClass: 'bg-emerald-100 text-emerald-900',
      cardGradient: 'from-emerald-500/25 to-cyan-500/15 border-emerald-400/60',
      sky: ['#0369a1', '#0ea5e9', '#bae6fd'],
      celestial: { type: 'sun', color: '#fde047', glow: 'rgba(56,189,248,0.35)' },
      ground: ['#065f46', '#064e3b', '#022c22'],
      tiles: { centerA: '#d6d3d1', centerB: '#a8a29e', outerA: '#10b981', outerB: '#059669', grid: 'rgba(6,78,59,0.18)' },
      skylineColors: ['#0f766e', '#15803d', '#0369a1', '#475569', '#64748b'],
      obstacles: [
        // Multi-Color Voxel Rainbow Archway
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#475569' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#475569' },
        { x: 0, y: 4.5, z: 18.8, w: 12.6, h: 0.65, d: 1.6, color: '#3b82f6' },
        { x: 0, y: 5.15, z: 18.8, w: 12.6, h: 0.65, d: 1.6, color: '#22c55e' },
        { x: 0, y: 5.8, z: 18.8, w: 12.6, h: 0.65, d: 1.6, color: '#facc15' },
        { x: 0, y: 6.45, z: 18.8, w: 12.6, h: 0.65, d: 1.6, color: '#ef4444' },
        // Voxel Volcano with Glowing Lava Crest (left back)
        { x: -16, y: 0, z: 15, w: 5.2, h: 4.0, d: 5.2, color: '#44403c' },
        { x: -16, y: 4.0, z: 15, w: 3.4, h: 2.5, d: 3.4, color: '#292524' },
        { x: -16, y: 6.5, z: 15, w: 2.2, h: 0.9, d: 2.2, color: '#f97316' },
        // Glacier & Waterfall Cliff (right back)
        { x: 16, y: 0, z: 15, w: 4.4, h: 5.8, d: 4.2, color: '#475569' },
        { x: 16, y: 0.5, z: 12.8, w: 2.0, h: 5.2, d: 0.4, color: '#38bdf8' },
        { x: 16, y: 5.8, z: 15, w: 4.6, h: 1.1, d: 4.4, color: '#f8fafc' },
        // Adventure Boulders & Pine Cover
        { x: -11.4, y: 0, z: 4, w: 2.4, h: 1.4, d: 2.0, color: '#78716c' },
        { x: 11.4, y: 0, z: 4, w: 2.4, h: 1.4, d: 2.0, color: '#059669' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#15803d' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 4.8, d: 3.4, color: '#0284c7' }
      ]
    },
    {
      id: 'city',
      icon: '🚇',
      name: '城市交通旅途',
      shortName: '🚇城市',
      subtitle: '公共場所・交通工具・各行各業・旅行地標',
      memoryCue: '穿梭捷運站、斑馬線與城市地標，旅行交通與公共場所單字立刻浮現！',
      badgeClass: 'bg-slate-200 text-slate-900',
      cardGradient: 'from-slate-500/30 to-sky-500/20 border-sky-300/60',
      sky: ['#1d4ed8', '#60a5fa', '#dbeafe'],
      celestial: { type: 'sun', color: '#fef9c3', glow: 'rgba(147,197,253,0.34)' },
      ground: ['#334155', '#1e293b', '#0f172a'],
      tiles: { centerA: '#334155', centerB: '#475569', outerA: '#94a3b8', outerB: '#cbd5e1', grid: 'rgba(15,23,42,0.22)', crosswalk: true },
      skylineColors: ['#334155', '#475569', '#1e40af', '#0369a1', '#64748b'],
      obstacles: [
        // Metro Station Archway
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.4, d: 1.8, color: '#1e293b' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.4, d: 1.8, color: '#1e293b' },
        { x: 0, y: 4.8, z: 18.8, w: 13.0, h: 1.5, d: 2.0, color: '#0284c7' },
        { x: 0, y: 6.3, z: 18.8, w: 6.0, h: 0.7, d: 1.6, color: '#facc15' },
        // Glass Skyscrapers
        { x: -16, y: 0, z: 15, w: 3.8, h: 8.0, d: 3.8, color: '#1e3a8a' },
        { x: 16, y: 0, z: 15, w: 3.8, h: 7.4, d: 3.8, color: '#0f766e' },
        // Red / Yellow / Green Traffic Signal Towers
        { x: -11.4, y: 0, z: 4, w: 1.1, h: 3.8, d: 1.1, color: '#1e293b' },
        { x: -11.4, y: 3.1, z: 3.4, w: 0.7, h: 0.55, d: 0.3, color: '#ef4444' },
        { x: -11.4, y: 2.4, z: 3.4, w: 0.7, h: 0.55, d: 0.3, color: '#facc15' },
        { x: -11.4, y: 1.7, z: 3.4, w: 0.7, h: 0.55, d: 0.3, color: '#22c55e' },
        { x: 11.4, y: 0, z: 4, w: 2.6, h: 1.4, d: 1.8, color: '#f59e0b' },
        { x: -16, y: 0, z: -15, w: 3.6, h: 6.2, d: 3.6, color: '#334155' },
        { x: 16, y: 0, z: -15, w: 3.6, h: 6.2, d: 3.6, color: '#475569' }
      ]
    },
    {
      id: 'story',
      icon: '🎭',
      name: '故事性格劇場',
      shortName: '🎭故事',
      subtitle: '情緒性格・故事冒險・常用動詞與人際',
      memoryCue: '站上星光故事劇場的聚光燈下，把人物個性、情緒與動作演進腦海！',
      badgeClass: 'bg-purple-100 text-purple-900',
      cardGradient: 'from-purple-500/25 to-pink-500/15 border-purple-400/60',
      sky: ['#312e81', '#6d28d9', '#f472b6'],
      celestial: { type: 'stars', color: '#fef08a', glow: 'rgba(244,114,182,0.34)' },
      ground: ['#3b0764', '#2e1065', '#1e1b4b'],
      tiles: { centerA: '#fef3c7', centerB: '#fde68a', outerA: '#7c3aed', outerB: '#6d28d9', grid: 'rgba(30,27,75,0.2)' },
      skylineColors: ['#4c1d95', '#5b21b6', '#7e22ce', '#9d174d', '#3730a3'],
      obstacles: [
        // Crimson & Gold Theater Stage Proscenium Arch
        { x: -5.4, y: 0, z: 18.8, w: 2.0, h: 5.8, d: 1.8, color: '#991b1b' },
        { x: 5.4, y: 0, z: 18.8, w: 2.0, h: 5.8, d: 1.8, color: '#991b1b' },
        { x: 0, y: 5.0, z: 18.8, w: 13.0, h: 1.6, d: 2.0, color: '#b91c1c' },
        { x: 0, y: 6.6, z: 18.8, w: 13.4, h: 0.55, d: 2.2, color: '#facc15' },
        // Castle / Spotlight Towers
        { x: -16, y: 0, z: 15, w: 3.6, h: 6.6, d: 3.6, color: '#581c87' },
        { x: -16, y: 6.6, z: 15, w: 4.0, h: 0.9, d: 4.0, color: '#facc15' },
        { x: 16, y: 0, z: 15, w: 3.6, h: 6.6, d: 3.6, color: '#831843' },
        { x: 16, y: 6.6, z: 15, w: 4.0, h: 0.9, d: 4.0, color: '#facc15' },
        // Stage Prop Crates
        { x: -11.4, y: 0, z: 4, w: 2.4, h: 1.4, d: 1.8, color: '#f59e0b' },
        { x: 11.4, y: 0, z: 4, w: 2.4, h: 1.4, d: 1.8, color: '#ec4899' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 5.0, d: 3.4, color: '#6d28d9' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 5.0, d: 3.4, color: '#be185d' }
      ]
    },
    {
      id: 'academy',
      icon: '🔭',
      name: '科技未來學院',
      shortName: '🔭學院',
      subtitle: '太空科技・社會經濟・歷史文明・學測高階',
      memoryCue: '進入星際觀測站與未來學院，用科技與思辨場景記憶高階英文詞彙！',
      badgeClass: 'bg-cyan-100 text-cyan-900',
      cardGradient: 'from-cyan-500/25 to-indigo-500/20 border-cyan-400/60',
      sky: ['#020617', '#0f172a', '#1e3a8a'],
      celestial: { type: 'stars', color: '#38bdf8', glow: 'rgba(56,189,248,0.35)' },
      ground: ['#0f172a', '#020617', '#020617'],
      tiles: { centerA: '#1e293b', centerB: '#334155', outerA: '#0f172a', outerB: '#1e293b', grid: 'rgba(56,189,248,0.34)', techGrid: true },
      skylineColors: ['#1e293b', '#0f172a', '#1e3a8a', '#0e7490', '#312e81'],
      obstacles: [
        // Glowing Cyan Tech Portal Gate
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.6, d: 1.8, color: '#334155' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.6, d: 1.8, color: '#334155' },
        { x: 0, y: 4.9, z: 18.8, w: 13.0, h: 1.4, d: 2.0, color: '#06b6d4' },
        { x: 0, y: 6.3, z: 18.8, w: 7.0, h: 0.7, d: 1.6, color: '#38bdf8' },
        // Rocket / Observatory Tower (left back)
        { x: -16, y: 0, z: 15, w: 3.6, h: 6.4, d: 3.6, color: '#e2e8f0' },
        { x: -16, y: 6.4, z: 15, w: 2.2, h: 1.8, d: 2.2, color: '#ef4444' },
        // Hologram Science Dome (right back)
        { x: 16, y: 0, z: 15, w: 4.0, h: 5.2, d: 4.0, color: '#1e3a8a' },
        { x: 16, y: 5.2, z: 15, w: 3.2, h: 1.6, d: 3.2, color: '#38bdf8' },
        // Tech Energy Consoles
        { x: -11.4, y: 0, z: 4, w: 2.5, h: 1.4, d: 1.8, color: '#0ea5e9' },
        { x: 11.4, y: 0, z: 4, w: 2.5, h: 1.4, d: 1.8, color: '#6366f1' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 5.6, d: 3.4, color: '#0e7490' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 5.6, d: 3.4, color: '#4338ca' }
      ]
    },
    {
      id: 'custom',
      icon: '📝',
      name: '家長習題書房',
      shortName: '📝書房',
      subtitle: '家長拍照或手動匯入的專屬測驗單字',
      memoryCue: '專屬溫馨書房考前衝刺！專攻本次小考與課本習題單字！',
      badgeClass: 'bg-amber-100 text-amber-900',
      cardGradient: 'from-amber-500/25 to-yellow-500/15 border-amber-400/60',
      sky: ['#0369a1', '#38bdf8', '#fef3c7'],
      celestial: { type: 'sun', color: '#fde047', glow: 'rgba(253,224,71,0.34)' },
      ground: ['#92400e', '#78350f', '#451a03'],
      tiles: { centerA: '#fef3c7', centerB: '#fde68a', outerA: '#d97706', outerB: '#b45309', grid: 'rgba(69,26,3,0.14)' },
      skylineColors: ['#fcd34d', '#fb923c', '#93c5fd', '#a7f3d0', '#f9a8d4'],
      obstacles: [
        { x: -5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#eab308' },
        { x: 5.4, y: 0, z: 18.8, w: 1.8, h: 5.2, d: 1.8, color: '#eab308' },
        { x: 0, y: 4.8, z: 18.8, w: 12.6, h: 1.6, d: 1.8, color: '#0284c7' },
        { x: -16, y: 0, z: 15, w: 3.4, h: 6.2, d: 3.4, color: '#f59e0b' },
        { x: 16, y: 0, z: 15, w: 3.4, h: 6.2, d: 3.4, color: '#10b981' },
        { x: -11.4, y: 0, z: 4, w: 2.5, h: 1.4, d: 1.8, color: '#3b82f6' },
        { x: 11.4, y: 0, z: 4, w: 2.5, h: 1.4, d: 1.8, color: '#ec4899' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 5.0, d: 3.4, color: '#eab308' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 5.0, d: 3.4, color: '#38bdf8' }
      ]
    }
  ];

  const SCENE_MAP = Object.create(null);
  for (const s of LESSON_SCENES) SCENE_MAP[s.id] = s;

  // Direct topic -> scene defaults
  const TOPIC_TO_SCENE = {
    school: 'campus',
    campus_jh: 'campus',
    animals: 'zoo',
    food: 'cafe',
    daily: 'home',
    nature: 'nature',
    ecology_hs: 'nature',
    places: 'city',
    travel: 'city',
    traits: 'story',
    verbs_jh: 'story',
    mind_hs: 'story',
    verbs_hs: 'story',
    adj_adv_hs: 'story',
    exam_core: 'story',
    society: 'academy',
    academic_hs: 'academy',
    tech_hs: 'academy',
    society_hs: 'academy',
    business_hs: 'academy',
    parent_sheet: 'custom'
  };

  // Word-level semantic overrides so grade/reader curriculum words land in their exact memorable lesson scene!
  const WORD_SCENE_OVERRIDES = {
    // 🏫 campus
    school: 'campus', marker: 'campus', crayon: 'campus', soccer: 'campus', baseball: 'campus',
    badminton: 'campus', guitar: 'campus', piano: 'campus', classmate: 'campus', concert: 'campus',
    contest: 'campus', trophy: 'campus', orchestra: 'campus', diary: 'campus', biography: 'campus',
    manuscript: 'campus', literacy: 'campus', language: 'campus',
    // 🦁 zoo
    puppy: 'zoo', kitten: 'zoo', hamster: 'zoo', goldfish: 'zoo', donkey: 'zoo', feather: 'zoo',
    beaver: 'zoo', cricket: 'zoo', dragonfly: 'zoo', firefly: 'zoo', creature: 'zoo',
    amphibian: 'zoo', carnivore: 'zoo', herbivore: 'zoo', mammal: 'zoo', predator: 'zoo',
    reptile: 'zoo', camouflage: 'zoo', hibernate: 'zoo', migrate: 'zoo', biodiversity: 'zoo',
    extinction: 'zoo', ecosystem: 'zoo',
    // 🍔 cafe
    apple: 'cafe', popcorn: 'cafe', pancake: 'cafe', yogurt: 'cafe', grape: 'cafe', peach: 'cafe',
    mooncake: 'cafe', carrot: 'cafe', muffin: 'cafe', menu: 'cafe', waiter: 'cafe', customer: 'cafe',
    bottle: 'cafe', plate: 'cafe', delicious: 'cafe', banquet: 'cafe', ingredient: 'cafe',
    // 🏡 home
    family: 'home', mother: 'home', father: 'home', sister: 'home', brother: 'home', cousin: 'home',
    neighbor: 'home', bedroom: 'home', kitchen: 'home', bathroom: 'home', window: 'home',
    chair: 'home', table: 'home', clock: 'home', jacket: 'home', sweater: 'home', sneakers: 'home',
    umbrella: 'home', glasses: 'home', headache: 'home', toothache: 'home', fever: 'home',
    medicine: 'home', cough: 'home', stomachache: 'home', shoulder: 'home', finger: 'home',
    myopia: 'home', sweep: 'home', garbage: 'home', laundry: 'home', blanket: 'home', pillow: 'home',
    carpet: 'home', candle: 'home', mitten: 'home', pocket: 'home', button: 'home', basket: 'home',
    ribbon: 'home', balloon: 'home', hammer: 'home', ladder: 'home', attic: 'home', balcony: 'home',
    cabin: 'home', shelter: 'home', lantern: 'home', envelope: 'home', firework: 'home',
    custom: 'home', calendar: 'home', monday: 'home', friday: 'home', sunday: 'home',
    january: 'home', august: 'home', december: 'home', morning: 'home', evening: 'home',
    weekend: 'home', yesterday: 'home', tomorrow: 'home', quarter: 'home', twelve: 'home',
    fifteen: 'home', thirty: 'home', hundred: 'home', thousand: 'home', mouth: 'home', nose: 'home',
    hand: 'home', foot: 'home', purple: 'home', yellow: 'home', kite: 'home',
    // 🌋 nature
    sunny: 'nature', rainy: 'nature', windy: 'nature', cloudy: 'nature', acorn: 'nature',
    bamboo: 'nature', cactus: 'nature', canyon: 'nature', fossil: 'nature', glacier: 'nature',
    igloo: 'nature', meadow: 'nature', orchard: 'nature', volcano: 'nature', desert: 'nature',
    crystal: 'nature', emerald: 'nature', diamond: 'nature', horizon: 'nature', avalanche: 'nature',
    blizzard: 'nature', continent: 'nature', earthquake: 'nature', deforestation: 'nature',
    puddle: 'nature', pebble: 'nature', garden: 'nature', harvest: 'nature', atmosphere: 'nature',
    // 🚇 city
    doctor: 'city', nurse: 'city', pilot: 'city', chef: 'city', engineer: 'city', firefighter: 'city',
    bicycle: 'city', ferry: 'city', train: 'city', japan: 'city', australia: 'city', taiwan: 'city',
    country: 'city', direction: 'city', corner: 'city', crosswalk: 'city', vacation: 'city',
    postcard: 'city', camera: 'city', harbor: 'city', anchor: 'city', compass: 'city', journey: 'city',
    voyage: 'city', navigation: 'city', expedition: 'city', alley: 'city', landmark: 'city',
    monument: 'city', exhibition: 'city', architect: 'city', journalist: 'city',
    infrastructure: 'city', submarine: 'city', pirate: 'city', captain: 'city', explorer: 'city',
    bargain: 'city',
    // 🎭 story
    happy: 'story', hungry: 'story', thirsty: 'story', tired: 'story', angry: 'story', friend: 'story',
    stranger: 'story', teenager: 'story', adolescent: 'story', castle: 'story', kingdom: 'story',
    fortress: 'story', legend: 'story', mystery: 'story', fable: 'story', riddle: 'story', clue: 'story',
    courage: 'story', whisper: 'story', gesture: 'story', echo: 'story', puppet: 'story',
    labyrinth: 'story', charity: 'story', affection: 'story', appreciate: 'story',
    companionship: 'story', compassion: 'story', curiosity: 'story', determination: 'story',
    encounter: 'story', enthusiasm: 'story', gratitude: 'story', hospitality: 'story',
    identity: 'story', memorable: 'story', motivation: 'story', overcome: 'story', reputation: 'story',
    authentic: 'story', circumstance: 'story', comfortable: 'story', expensive: 'story',
    dangerous: 'story', interesting: 'story', terrible: 'story', wonderful: 'story', popular: 'story',
    different: 'story', important: 'story', successful: 'story', meaningful: 'story',
    independent: 'story', seldom: 'story', usually: 'story', always: 'story', prepare: 'story',
    borrow: 'story', return: 'story', collect: 'story', repeat: 'story', notice: 'story',
    appear: 'story', disappear: 'story', believe: 'story', forget: 'story', consider: 'story',
    create: 'story', develop: 'story', produce: 'story', provide: 'story', support: 'story',
    realize: 'story', influence: 'story', attention: 'story', decision: 'story',
    communication: 'story', relationship: 'story', adapt: 'story', convince: 'story', inspire: 'story',
    harmony: 'story', dilemma: 'story', benevolent: 'story',
    // 🔭 academy
    robot: 'academy', planet: 'academy', astronaut: 'academy', telescope: 'academy', galaxy: 'academy',
    gravity: 'academy', inventor: 'academy', magnet: 'academy', oxygen: 'academy', pyramid: 'academy',
    ancient: 'academy', asteroid: 'academy', eclipse: 'academy', meteor: 'academy', nebula: 'academy',
    satellite: 'academy', civilization: 'academy', century: 'academy', broadcast: 'academy',
    documentary: 'academy', campaign: 'academy', heritage: 'academy', portrait: 'academy',
    sculpture: 'academy', pioneer: 'academy', headline: 'academy', international: 'academy',
    information: 'academy', analyze: 'academy', barrier: 'academy', benefit: 'academy',
    consequence: 'academy', contribute: 'academy', decade: 'academy', efficient: 'academy',
    essential: 'academy', feature: 'academy', impact: 'academy', obstacle: 'academy',
    preserve: 'academy', reliable: 'academy', accountability: 'academy', alternative: 'academy',
    bias: 'academy', coexist: 'academy', consent: 'academy', credibility: 'academy',
    discrimination: 'academy', disinformation: 'academy', empower: 'academy', fluctuate: 'academy',
    initiative: 'academy', intervention: 'academy', paradox: 'academy', reconcile: 'academy',
    stigma: 'academy', surveillance: 'academy', alleviate: 'academy', catalyst: 'academy',
    coherent: 'academy', corroborate: 'academy', deteriorate: 'academy', discrepancy: 'academy',
    empirical: 'academy', ephemeral: 'academy', exacerbate: 'academy', feasible: 'academy',
    implication: 'academy', meticulous: 'academy', mitigate: 'academy', pragmatic: 'academy',
    prevalent: 'academy', scrutinize: 'academy', tangible: 'academy', ubiquitous: 'academy',
    viability: 'academy'
  };

  function resolveSceneForWord(item) {
    if (!item) return 'campus';
    if (item.grade === 'custom' || item.topic === 'parent_sheet') return 'custom';
    const w = String(item.w || '').trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(WORD_SCENE_OVERRIDES, w)) {
      return WORD_SCENE_OVERRIDES[w];
    }
    if (item.sceneHint && Object.prototype.hasOwnProperty.call(SCENE_MAP, item.sceneHint)) {
      return item.sceneHint;
    }
    if (item.topic && Object.prototype.hasOwnProperty.call(TOPIC_TO_SCENE, item.topic)) {
      return TOPIC_TO_SCENE[item.topic];
    }
    if (item.grade === 'hs') return 'academy';
    if (item.grade === 'jh') return 'story';
    return 'campus';
  }

  // Enrich every built-in word with its exact lesson scene ID
  if (Array.isArray(window.BLOX_VOCAB_BANK)) {
    for (const item of window.BLOX_VOCAB_BANK) {
      item.scene = resolveSceneForWord(item);
    }
  }

  window.CUBEVOCAB_SCENES = LESSON_SCENES;
  window.CUBEVOCAB_CORE_SCENES = LESSON_SCENES.filter((s) => s.id !== 'custom');
  window.getSceneById = function (id) {
    return SCENE_MAP[id] || SCENE_MAP.campus;
  };
  window.resolveSceneForWord = resolveSceneForWord;
})();
