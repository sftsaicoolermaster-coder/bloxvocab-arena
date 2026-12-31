(function () {
  'use strict';

  const LB_KEY = 'cubevocab_arena_leaderboard_v1';
  const LAST_NICK_KEY = 'cubevocab_arena_last_nick_v1';
  const MAX_RUNS = 60;

  function sanitizeNickname(raw) {
    return String(raw || '')
      .replace(/[\r\n\t<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 16);
  }

  function sanitizeRun(r) {
    if (!r || typeof r !== 'object') return null;
    const nick = sanitizeNickname(r.nick);
    if (!nick) return null;
    const grade = ['elem', 'jh', 'hs', 'all', 'custom', 'custom_multi'].includes(r.grade) ? r.grade : 'elem';
    return {
      id: String(r.id || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`).slice(0, 32),
      nick,
      points: Math.max(0, Math.min(9999999, Math.floor(Number(r.points) || 0))),
      score: Math.max(0, Math.min(9999999, Math.floor(Number(r.score) || 0))),
      stars: Math.max(0, Math.min(3, Math.floor(Number(r.stars) || 0))),
      accuracy: Math.max(0, Math.min(100, Math.floor(Number(r.accuracy) || 0))),
      maxCombo: Math.max(0, Math.min(999, Math.floor(Number(r.maxCombo) || 0))),
      isEndless: Boolean(r.isEndless),
      wavesCleared: Math.max(0, Math.min(999, Math.floor(Number(r.wavesCleared) || 0))),
      grade,
      stageLabel: String(r.stageLabel || '一般闖關').replace(/[<>]/g, '').trim().slice(0, 28),
      ts: Number(r.ts) || Date.now()
    };
  }

  function loadRuns() {
    try {
      const raw = localStorage.getItem(LB_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(sanitizeRun).filter(Boolean).slice(0, MAX_RUNS);
    } catch (_) {
      return [];
    }
  }

  function saveRuns(runs) {
    try {
      localStorage.setItem(LB_KEY, JSON.stringify(runs.slice(0, MAX_RUNS)));
    } catch (_) {}
  }

  function getLastNickname() {
    try {
      return sanitizeNickname(localStorage.getItem(LAST_NICK_KEY) || '');
    } catch (_) {
      return '';
    }
  }

  function setLastNickname(nick) {
    const clean = sanitizeNickname(nick);
    try {
      if (clean) localStorage.setItem(LAST_NICK_KEY, clean);
      else localStorage.removeItem(LAST_NICK_KEY);
    } catch (_) {}
    return clean;
  }

  // Record a completed round with the player's optional nickname and return their new Hall-of-Fame & Single-Run ranks
  function recordRun(entry) {
    const clean = sanitizeRun(entry);
    if (!clean) return null;
    setLastNickname(clean.nick);

    const runs = loadRuns();
    runs.unshift(clean);
    // Keep highest-value / most recent runs within MAX_RUNS cap
    const trimmed = runs.slice(0, MAX_RUNS);
    saveRuns(trimmed);

    const hall = getHallOfFame('all');
    const hallRank = hall.findIndex((p) => p.nick.toLowerCase() === clean.nick.toLowerCase()) + 1;

    const topRuns = getTopRuns('all');
    const runRank = topRuns.findIndex((r) => r.id === clean.id) + 1;

    return {
      entry: clean,
      hallRank: hallRank > 0 ? hallRank : 1,
      runRank: runRank > 0 ? runRank : 1,
      totalPlayers: hall.length
    };
  }

  function filterByGrade(runs, gradeFilter) {
    if (!gradeFilter || gradeFilter === 'all') return runs;
    return runs.filter((r) => r.grade === gradeFilter);
  }

  // Aggregate per-nickname Hall of Fame rankings (cumulative points, total stars, games played, best accuracy)
  function getHallOfFame(gradeFilter = 'all') {
    const runs = filterByGrade(loadRuns(), gradeFilter);
    const byPlayer = new Map();
    for (const r of runs) {
      const key = r.nick.toLowerCase();
      let rec = byPlayer.get(key);
      if (!rec) {
        rec = {
          nick: r.nick,
          totalPoints: 0,
          bestScore: 0,
          totalStars: 0,
          games: 0,
          bestAcc: 0,
          bestEndlessWave: 0,
          lastGrade: r.grade,
          lastTs: r.ts
        };
        byPlayer.set(key, rec);
      }
      rec.totalPoints += r.points;
      if (r.score > rec.bestScore) rec.bestScore = r.score;
      rec.totalStars += r.stars;
      rec.games += 1;
      if (r.accuracy > rec.bestAcc) rec.bestAcc = r.accuracy;
      if (r.isEndless && r.wavesCleared > rec.bestEndlessWave) rec.bestEndlessWave = r.wavesCleared;
      if (r.ts >= rec.lastTs) {
        rec.lastTs = r.ts;
        rec.nick = r.nick;
        rec.lastGrade = r.grade;
      }
    }
    return Array.from(byPlayer.values()).sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
      return b.bestScore - a.bestScore;
    });
  }

  // Single-run high-score rankings
  function getTopRuns(gradeFilter = 'all') {
    const runs = filterByGrade(loadRuns(), gradeFilter);
    return runs.slice().sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.score !== a.score) return b.score - a.score;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.ts - a.ts;
    });
  }

  function deleteRun(id) {
    const runs = loadRuns().filter((r) => r.id !== id);
    saveRuns(runs);
    return runs;
  }

  function deletePlayer(nick) {
    const target = sanitizeNickname(nick).toLowerCase();
    if (!target) return [];
    const runs = loadRuns().filter((r) => r.nick.toLowerCase() !== target);
    saveRuns(runs);
    return runs;
  }

  function clearAll() {
    try {
      localStorage.removeItem(LB_KEY);
      localStorage.removeItem(LAST_NICK_KEY);
    } catch (_) {}
  }

  function getStats() {
    const runs = loadRuns();
    const hall = getHallOfFame('all');
    return {
      totalRuns: runs.length,
      totalPlayers: hall.length,
      topPlayer: hall[0] || null
    };
  }

  window.CubeVocabLeaderboard = {
    STORAGE_KEY: LB_KEY,
    LAST_NICK_KEY,
    sanitizeNickname,
    getLastNickname,
    setLastNickname,
    recordRun,
    getHallOfFame,
    getTopRuns,
    deleteRun,
    deletePlayer,
    clearAll,
    getStats
  };
})();
