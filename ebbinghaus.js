(function () {
  'use strict';

  // Classic Ebbinghaus Forgetting Curve Spaced Repetition Stages (6 stages to long-term mastery)
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  const STAGES = [
    { stage: 0, label: '立即鞏固', shortLabel: '立即', intervalMs: 0, stabilityMs: 12 * MIN },
    { stage: 1, label: '20 分鐘記憶', shortLabel: '20分', intervalMs: 20 * MIN, stabilityMs: 35 * MIN },
    { stage: 2, label: '1 小時強化', shortLabel: '1小時', intervalMs: 1 * HOUR, stabilityMs: 2.2 * HOUR },
    { stage: 3, label: '1 天抗遺忘', shortLabel: '1天', intervalMs: 1 * DAY, stabilityMs: 1.8 * DAY },
    { stage: 4, label: '3 天深層記憶', shortLabel: '3天', intervalMs: 3 * DAY, stabilityMs: 5 * DAY },
    { stage: 5, label: '7 天長期鞏固', shortLabel: '7天', intervalMs: 7 * DAY, stabilityMs: 12 * DAY },
    { stage: 6, label: '永久記住 🏆', shortLabel: '永久', intervalMs: 30 * DAY, stabilityMs: 60 * DAY }
  ];

  const MAX_STAGE = 6;

  function ensureStore(save) {
    if (!save.ebbinghaus || typeof save.ebbinghaus !== 'object') {
      save.ebbinghaus = {};
    }
    // Migrate legacy numeric save.mistakes entries into Ebbinghaus Stage 0 records cleanly
    if (save.mistakes && typeof save.mistakes === 'object') {
      const now = Date.now();
      for (const [word, cnt] of Object.entries(save.mistakes)) {
        if (cnt > 0 && !save.ebbinghaus[word]) {
          save.ebbinghaus[word] = {
            w: word,
            stage: 0,
            wrongCount: cnt,
            reviewCount: 0,
            lastWrongAt: now,
            lastReviewAt: 0,
            nextReviewAt: now
          };
        }
      }
    }
    return save.ebbinghaus;
  }

  function recordWrong(save, wordKey) {
    const store = ensureStore(save);
    const now = Date.now();
    const existing = store[wordKey];
    store[wordKey] = {
      w: wordKey,
      stage: 0, // Reset to Stage 0 (immediate review) on mistake
      wrongCount: (existing ? existing.wrongCount : 0) + 1,
      reviewCount: existing ? existing.reviewCount : 0,
      lastWrongAt: now,
      lastReviewAt: existing ? existing.lastReviewAt : 0,
      nextReviewAt: now
    };
    save.mistakes[wordKey] = store[wordKey].wrongCount;
    return store[wordKey];
  }

  // Advance Ebbinghaus stage when answered correctly (especially when due or in Ebbinghaus drill mode)
  function recordCorrect(save, wordKey, inMistakeDrill = false) {
    const store = ensureStore(save);
    const rec = store[wordKey];
    if (!rec || rec.stage >= MAX_STAGE) return null;

    const now = Date.now();
    const isDue = now >= (rec.nextReviewAt || 0);
    // Advance if due OR explicitly practicing in Ebbinghaus drill mode
    if (!isDue && !inMistakeDrill) {
      rec.lastReviewAt = now;
      return { advanced: false, rec, prevStage: rec.stage, newStage: rec.stage };
    }

    const prevStage = rec.stage;
    const newStage = Math.min(MAX_STAGE, prevStage + 1);
    rec.stage = newStage;
    rec.reviewCount = (rec.reviewCount || 0) + 1;
    rec.lastReviewAt = now;
    rec.nextReviewAt = now + STAGES[newStage].intervalMs;

    if (newStage >= MAX_STAGE) {
      delete save.mistakes[wordKey];
    } else {
      save.mistakes[wordKey] = Math.max(1, rec.wrongCount || 1);
    }

    return {
      advanced: true,
      graduated: newStage >= MAX_STAGE,
      prevStage,
      newStage,
      nextLabel: STAGES[newStage].label,
      nextShort: STAGES[newStage].shortLabel,
      rec
    };
  }

  function removeWord(save, wordKey) {
    const store = ensureStore(save);
    delete store[wordKey];
    if (save.mistakes) delete save.mistakes[wordKey];
  }

  function resetWord(save, wordKey) {
    const store = ensureStore(save);
    const now = Date.now();
    if (store[wordKey]) {
      store[wordKey].stage = 0;
      store[wordKey].nextReviewAt = now;
      save.mistakes[wordKey] = Math.max(1, store[wordKey].wrongCount || 1);
    }
  }

  // Real exponential Ebbinghaus forgetting curve estimate R = e^(-t / S)
  function calcRetentionPct(rec, now = Date.now()) {
    if (!rec) return 100;
    if (rec.stage >= MAX_STAGE) return 99;
    const refTime = rec.lastReviewAt || rec.lastWrongAt || now;
    const elapsed = Math.max(0, now - refTime);
    const meta = STAGES[Math.min(MAX_STAGE, rec.stage || 0)];
    if (rec.stage === 0) {
      // Newly missed word starts low and drops rapidly until first immediate review
      const pct = Math.round(42 * Math.exp(-elapsed / meta.stabilityMs));
      return Math.max(12, Math.min(45, pct));
    }
    const pct = Math.round(100 * Math.exp(-elapsed / meta.stabilityMs));
    return Math.max(15, Math.min(99, pct));
  }

  function formatCountdown(nextReviewAt, stage, now = Date.now()) {
    if (stage >= MAX_STAGE) return '🏆 已永久記住';
    const diff = (nextReviewAt || 0) - now;
    if (diff <= 0) return '🔴 現在到期！立即複習';
    const mins = Math.ceil(diff / MIN);
    if (mins < 60) return `⏰ ${mins} 分鐘後複習`;
    const hours = Math.round(diff / HOUR);
    if (hours < 24) return `⏰ 約 ${hours} 小時後複習`;
    const days = Math.round(diff / DAY);
    return `📅 約 ${days} 天後複習`;
  }

  function getSummary(save, now = Date.now()) {
    const store = ensureStore(save);
    const active = [];
    const due = [];
    const scheduled = [];
    const graduated = [];

    for (const rec of Object.values(store)) {
      if (!rec || !rec.w) continue;
      if (rec.stage >= MAX_STAGE) {
        graduated.push(rec);
      } else {
        active.push(rec);
        if (now >= (rec.nextReviewAt || 0)) due.push(rec);
        else scheduled.push(rec);
      }
    }

    // Sort due words by lowest retention / earliest due time first
    due.sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0));
    scheduled.sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0));

    return { active, due, scheduled, graduated };
  }

  function getDrillWords(save, includeScheduled = false) {
    const { due, scheduled } = getSummary(save);
    if (includeScheduled) return [...due, ...scheduled].map((r) => r.w);
    return due.length ? due.map((r) => r.w) : scheduled.map((r) => r.w);
  }

  // Clean compact SVG visual illustrating the Ebbinghaus Forgetting Curve vs Spaced Repetition
  function renderCurveSVG() {
    return `
      <svg viewBox="0 0 360 92" class="w-full h-20">
        <defs>
          <linearGradient id="ebbRed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.25"/>
          </linearGradient>
          <linearGradient id="ebbGreen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="50%" stop-color="#34d399"/>
            <stop offset="100%" stop-color="#facc15"/>
          </linearGradient>
        </defs>
        <line x1="22" y1="74" x2="346" y2="74" stroke="#334155" stroke-width="1.5"/>
        <line x1="22" y1="12" x2="22" y2="74" stroke="#334155" stroke-width="1.5"/>
        <!-- Unreviewed rapid forgetting curve (red dashed) -->
        <path d="M24 16 Q62 58 140 67 T342 71" fill="none" stroke="url(#ebbRed)" stroke-width="2" stroke-dasharray="4 3"/>
        <!-- Ebbinghaus Spaced Repetition climbs (green/gold solid) -->
        <path d="M24 16 Q42 40 58 46 L58 16 Q88 32 118 38 L118 15 Q154 27 190 31 L190 14 Q230 22 268 25 L268 13 Q306 18 342 20" fill="none" stroke="url(#ebbGreen)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Review milestone dots -->
        <circle cx="24" cy="16" r="3.5" fill="#f43f5e"/>
        <circle cx="58" cy="16" r="3.5" fill="#38bdf8"/>
        <circle cx="118" cy="15" r="3.5" fill="#34d399"/>
        <circle cx="190" cy="14" r="3.5" fill="#34d399"/>
        <circle cx="268" cy="13" r="3.5" fill="#a3e635"/>
        <circle cx="342" cy="20" r="4" fill="#facc15"/>
        <!-- Axis Labels -->
        <text x="24" y="87" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">立即</text>
        <text x="58" y="87" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">20分</text>
        <text x="118" y="87" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">1小時</text>
        <text x="190" y="87" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">1天</text>
        <text x="268" y="87" fill="#94a3b8" font-size="9" font-weight="700" text-anchor="middle">3天</text>
        <text x="336" y="87" fill="#facc15" font-size="9" font-weight="900" text-anchor="middle">7天+</text>
        <text x="296" y="64" fill="#fb7185" font-size="9" font-weight="700" text-anchor="middle">不複習遺忘</text>
      </svg>`;
  }

  window.BloxEbbinghaus = {
    STAGES,
    MAX_STAGE,
    ensureStore,
    recordWrong,
    recordCorrect,
    removeWord,
    resetWord,
    calcRetentionPct,
    formatCountdown,
    getSummary,
    getDrillWords,
    renderCurveSVG
  };
})();
