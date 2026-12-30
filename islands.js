(function () {
  'use strict';

  // Adventure Island Map System (Mode A: All islands & lessons freely playable with star collection & zone badges)
  const ISLANDS = [
    {
      id: 'elem',
      name: '國小啟程島',
      shortName: '🏝️ 國小島',
      icon: '🏝️',
      motto: '從沙灘啟航，挑戰 108 課綱國小 20 座主題關卡！',
      gradient: 'from-emerald-600/90 via-teal-600/85 to-sky-700/90',
      borderClass: 'border-emerald-400/75',
      accentText: 'text-emerald-300',
      badgeName: '🏆 國小啟程島大征服者',
      zones: [
        { id: 'ty_e12', title: '小一二・啟航沙灘', icon: '🏖️', badge: '🏅 啟航沙灘新星', accent: 'emerald' },
        { id: 'ty_e3',  title: '小三・動物森林',   icon: '🦁', badge: '🏅 動物森林探險家', accent: 'lime' },
        { id: 'ty_e4',  title: '小四・美味市集',   icon: '🍔', badge: '🏅 美味市集達人', accent: 'amber' },
        { id: 'ty_e5',  title: '小五・自然山谷',   icon: '🌋', badge: '🏅 自然山谷守護者', accent: 'teal' },
        { id: 'ty_e6',  title: '小六・夢想港口',   icon: '🚢', badge: '🏅 夢想港口船長', accent: 'sky' }
      ]
    },
    {
      id: 'jh',
      name: '國中試煉島',
      shortName: '🏙️ 國中島',
      icon: '🏙️',
      motto: '勇闖 108 課綱國中 18 座進階要塞，稱霸會考 1,200 核心字！',
      gradient: 'from-violet-600/90 via-purple-700/85 to-indigo-800/90',
      borderClass: 'border-violet-400/75',
      accentText: 'text-violet-300',
      badgeName: '🏆 國中試煉島霸主',
      zones: [
        { id: 'ty_j7', title: '國七・校園基地', icon: '🏫', badge: '🏅 國七基地先鋒', accent: 'violet' },
        { id: 'ty_j8', title: '國八・探索峽谷', icon: '🧭', badge: '🏅 國八峽谷勇者', accent: 'purple' },
        { id: 'ty_j9', title: '國九・科技要塞', icon: '🚀', badge: '🏅 國中會考制霸王', accent: 'indigo' }
      ]
    },
    {
      id: 'hs',
      name: '高中巔峰島',
      shortName: '🎓 高中島',
      icon: '🎓',
      motto: '登上學測雲端聖殿，制霸高中 18 座高階學術與思辨關卡！',
      gradient: 'from-rose-600/90 via-pink-700/85 to-amber-700/85',
      borderClass: 'border-rose-400/75',
      accentText: 'text-rose-300',
      badgeName: '🏆 高中巔峰島傳奇大師',
      zones: [
        { id: 'ty_h1', title: '高一・思辨高塔', icon: '🗼', badge: '🏅 高一思辨騎士', accent: 'rose' },
        { id: 'ty_h2', title: '高二・科學方舟', icon: '🔭', badge: '🏅 高二科學領航員', accent: 'pink' },
        { id: 'ty_h3', title: '高三・學測聖殿', icon: '👑', badge: '🏅 高三學測傳說王', accent: 'amber' }
      ]
    },
    {
      id: 'bonus',
      name: '秘境讀本島',
      shortName: '📖 秘境島',
      icon: '📖',
      motto: '收錄兒童美語與國中分級故事讀本 14 座秘境關卡，還可直達家長習題特訓營！',
      gradient: 'from-amber-600/90 via-orange-600/85 to-sky-700/90',
      borderClass: 'border-amber-400/75',
      accentText: 'text-amber-300',
      badgeName: '🏆 秘境讀本尋寶大師',
      zones: [
        { id: 'hess_e12', title: '兒童讀本 1–2 冊・故事灣', icon: '📗', badge: '🏅 故事灣讀者', accent: 'teal' },
        { id: 'hess_e34', title: '兒童讀本 3–4 冊・冒險林', icon: '🌲', badge: '🏅 冒險林讀者', accent: 'emerald' },
        { id: 'hess_e56', title: '兒童讀本 5–6 冊・奇幻城', icon: '🏰', badge: '🏅 奇幻城讀者', accent: 'sky' },
        { id: 'hess_e78', title: '兒童讀本 7–8 冊・星海港', icon: '✨', badge: '🏅 星海港讀者', accent: 'amber' },
        { id: 'hess_j12', title: '國中讀本 J1–J2・青銅門', icon: '📘', badge: '🏅 青銅門學者', accent: 'indigo' },
        { id: 'hess_j34', title: '國中讀本 J3–J4・白銀殿', icon: '🏛️', badge: '🏅 白銀殿學者', accent: 'violet' },
        { id: 'hess_j56', title: '國中讀本 J5–J6・黃金頂', icon: '🌟', badge: '🏅 黃金頂學者', accent: 'rose' }
      ]
    }
  ];

  const ISLAND_MAP = Object.create(null);
  for (const isl of ISLANDS) ISLAND_MAP[isl.id] = isl;

  function ensureStore(save) {
    if (!save || typeof save !== 'object') return;
    if (!save.lessonProgress || typeof save.lessonProgress !== 'object' || Array.isArray(save.lessonProgress)) {
      save.lessonProgress = {};
    }
    if (!save.islandBadges || typeof save.islandBadges !== 'object' || Array.isArray(save.islandBadges)) {
      save.islandBadges = {};
    }
  }

  function getLessonProgress(save, lessonId) {
    ensureStore(save);
    const rec = save.lessonProgress[lessonId];
    if (!rec || typeof rec !== 'object') {
      return { stars: 0, bestAcc: 0, clears: 0, bestScore: 0, lastPlayed: 0 };
    }
    return {
      stars: Math.max(0, Math.min(3, Math.floor(Number(rec.stars) || 0))),
      bestAcc: Math.max(0, Math.min(100, Math.floor(Number(rec.bestAcc) || 0))),
      clears: Math.max(0, Math.floor(Number(rec.clears) || 0)),
      bestScore: Math.max(0, Math.floor(Number(rec.bestScore) || 0)),
      lastPlayed: Number(rec.lastPlayed) || 0
    };
  }

  function getZoneLessonIds(bookId) {
    const map = window.BLOX_BOOK_TO_LESSONS || {};
    return Array.isArray(map[bookId]) ? map[bookId].slice() : [];
  }

  function getIslandLessonIds(islandId) {
    const isl = ISLAND_MAP[islandId];
    if (!isl) return [];
    const out = [];
    for (const z of isl.zones) {
      out.push(...getZoneLessonIds(z.id));
    }
    return out;
  }

  function getIslandIdForLesson(lessonId) {
    if (!lessonId) return 'elem';
    for (const isl of ISLANDS) {
      if (getIslandLessonIds(isl.id).includes(lessonId)) return isl.id;
    }
    return 'elem';
  }

  function getIslandIdForWorld(worldId) {
    if (worldId === 'jh') return 'jh';
    if (worldId === 'hs') return 'hs';
    return 'elem';
  }

  function getNextLessonOnIsland(lessonId) {
    if (!lessonId) return null;
    const islId = getIslandIdForLesson(lessonId);
    const allIds = getIslandLessonIds(islId);
    const idx = allIds.indexOf(lessonId);
    if (idx >= 0 && idx + 1 < allIds.length) return allIds[idx + 1];
    return null;
  }

  function getIslandStats(save, islandId) {
    ensureStore(save);
    const isl = ISLAND_MAP[islandId] || ISLANDS[0];
    let cleared = 0;
    let total = 0;
    let stars = 0;
    let nextLessonId = null;
    const zoneStats = [];

    for (const z of isl.zones) {
      const lids = getZoneLessonIds(z.id);
      let zCleared = 0;
      let zStars = 0;
      for (const lid of lids) {
        total++;
        const rec = getLessonProgress(save, lid);
        if (rec.stars > 0) {
          cleared++;
          zCleared++;
        } else if (!nextLessonId) {
          nextLessonId = lid;
        }
        stars += rec.stars;
        zStars += rec.stars;
      }
      zoneStats.push({
        zone: z,
        lessonIds: lids,
        cleared: zCleared,
        total: lids.length,
        stars: zStars,
        maxStars: lids.length * 3,
        completed: lids.length > 0 && zCleared >= lids.length
      });
    }
    if (!nextLessonId) {
      const allIds = getIslandLessonIds(isl.id);
      nextLessonId = allIds[0] || null;
    }
    return {
      island: isl,
      cleared,
      total,
      stars,
      maxStars: total * 3,
      pct: total > 0 ? Math.round((cleared / total) * 100) : 0,
      completed: total > 0 && cleared >= total,
      nextLessonId,
      zones: zoneStats
    };
  }

  function getTotalAdventureStats(save) {
    ensureStore(save);
    let totalStars = 0;
    let maxStars = 0;
    let clearedLessons = 0;
    let totalLessons = 0;
    const earnedBadges = [];

    for (const isl of ISLANDS) {
      const st = getIslandStats(save, isl.id);
      totalStars += st.stars;
      maxStars += st.maxStars;
      clearedLessons += st.cleared;
      totalLessons += st.total;
      for (const zs of st.zones) {
        if (zs.completed) earnedBadges.push(zs.zone.badge);
      }
      if (st.completed) earnedBadges.push(isl.badgeName);
    }
    return { totalStars, maxStars, clearedLessons, totalLessons, earnedBadges };
  }

  // Record a lesson stage clear and calculate milestone bonuses (first clear / 3-star / zone badge / island badge)
  function recordLessonClear(save, lessonId, res) {
    ensureStore(save);
    const result = {
      recorded: false,
      prevStars: 0,
      newStars: 0,
      bonusPoints: 0,
      milestones: []
    };
    if (!lessonId || !res || !res.victory || res.isEndless) return result;
    const lessonsMap = window.BLOX_VOCAB_LESSONS || {};
    if (!lessonsMap[lessonId]) return result;

    const prev = getLessonProgress(save, lessonId);
    const earnedStars = Math.max(1, Math.min(3, Math.floor(Number(res.stars) || 1)));
    const newStars = Math.max(prev.stars, earnedStars);
    const acc = Math.max(0, Math.min(100, Math.floor(Number(res.accuracy) || 0)));
    const sc = Math.max(0, Math.floor(Number(res.score) || 0));

    save.lessonProgress[lessonId] = {
      stars: newStars,
      bestAcc: Math.max(prev.bestAcc, acc),
      clears: prev.clears + 1,
      bestScore: Math.max(prev.bestScore, sc),
      lastPlayed: Date.now()
    };

    result.recorded = true;
    result.prevStars = prev.stars;
    result.newStars = newStars;

    // 1. First clear bonus
    if (prev.stars === 0) {
      result.bonusPoints += 25;
      result.milestones.push('🌟 首次攻克本課 +25 積分');
    }
    // 2. First 3-star mastery bonus
    if (prev.stars < 3 && newStars === 3) {
      result.bonusPoints += 15;
      result.milestones.push('⭐⭐⭐ 首次滿星通關 +15 積分');
    }

    // 3. Check zone badge & island badge unlocks
    const islId = getIslandIdForLesson(lessonId);
    const st = getIslandStats(save, islId);
    const lmeta = lessonsMap[lessonId];
    if (lmeta && lmeta.book) {
      const zObj = st.zones.find((zs) => zs.zone.id === lmeta.book);
      const zKey = `zone_${lmeta.book}`;
      if (zObj && zObj.completed && !save.islandBadges[zKey]) {
        save.islandBadges[zKey] = Date.now();
        result.bonusPoints += 80;
        result.milestones.push(`${zObj.zone.badge} 解鎖 +80 積分！`);
      }
    }
    const islKey = `island_${islId}`;
    if (st.completed && !save.islandBadges[islKey]) {
      save.islandBadges[islKey] = Date.now();
      result.bonusPoints += 200;
      result.milestones.push(`${st.island.badgeName} 達成 +200 積分！`);
    }

    return result;
  }

  window.CubeVocabIslands = {
    ISLANDS,
    ensureStore,
    getLessonProgress,
    getZoneLessonIds,
    getIslandLessonIds,
    getIslandIdForLesson,
    getIslandIdForWorld,
    getNextLessonOnIsland,
    getIslandStats,
    getTotalAdventureStats,
    recordLessonClear
  };
})();
