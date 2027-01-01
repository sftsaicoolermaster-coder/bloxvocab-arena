(function () {
  'use strict';

  const STORAGE_KEY = 'cubevocab_arena_v5';
  const RANKS = ['新手積木兵', '單字見習生', '積木神射手', '英文突擊隊長', '黃金單字王', '傳說積木大師'];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function sanitizeCustomWordEntry(item) {
    if (!item || typeof item !== 'object') return null;
    const cleanW = String(item.w || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z\-' ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 36);
    if (cleanW.length < 2) return null;
    const cleanZh = String(item.zh || '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 32);
    const cleanEx = String(item.ex || `Find "${cleanW}" from your worksheet!`).replace(/[\r\n\t<>]/g, '').trim().slice(0, 120);
    return {
      w: cleanW,
      zh: cleanZh,
      pos: String(item.pos || '習題').replace(/[<>]/g, '').slice(0, 12),
      ipa: String(item.ipa || '').replace(/[<>]/g, '').slice(0, 32),
      ex: cleanEx,
      grade: 'custom',
      topic: 'parent_sheet'
    };
  }

  const defaultSave = () => ({
    points: 0,
    xp: 0,
    stageNumber: 1,
    eyeCare: true,
    haptics: true,
    unlockedWeapons: ['glock_tactical', 'starter_knife'],
    equippedGun: 'glock_tactical',
    equippedKnife: 'starter_knife',
    activeSlot: 'gun', // 'gun' | 'knife'
    customWords: [], // Parent photo-imported worksheet vocabulary
    selectedBooks: null, // Multi-selected curriculum grade & graded reader IDs
    selectedScene: 'auto', // 'auto' or specific Lesson Scene ID (campus/zoo/cafe/home/nature/city/story/academy)
    lessonProgress: {}, // Adventure Island per-lesson stars & best accuracy
    islandBadges: {}, // Earned Adventure Island zone & island conquest badges
    ebbinghaus: {}, // Ebbinghaus Forgetting Curve spaced repetition records
    mastered: {},
    mistakes: {},
    bestScore: 0,
    endlessBestWave: 0,
    totalCorrect: 0,
    totalShots: 0
  });

  function getWeaponById(id) {
    return window.CUBE_WEAPONS.find((w) => w.id === id) || null;
  }

  function normalizeSave(rawObj) {
    const parsed = Object.assign(defaultSave(), rawObj || {});
    parsed.points = Math.max(0, Math.min(99999999, Math.floor(Number(parsed.points) || 0)));
    parsed.xp = Math.max(0, Math.min(99999999, Math.floor(Number(parsed.xp) || 0)));
    parsed.stageNumber = Math.max(1, Math.min(9999, Math.floor(Number(parsed.stageNumber) || 1)));
    parsed.customWords = Array.isArray(parsed.customWords)
      ? parsed.customWords.map(sanitizeCustomWordEntry).filter(Boolean).slice(0, 120)
      : [];
    if (!Array.isArray(parsed.unlockedWeapons)) parsed.unlockedWeapons = ['glock_tactical', 'starter_knife'];
    if (!parsed.unlockedWeapons.includes('glock_tactical')) parsed.unlockedWeapons.push('glock_tactical');
    if (!parsed.unlockedWeapons.includes('starter_knife')) parsed.unlockedWeapons.push('starter_knife');
    if (!getWeaponById(parsed.equippedGun) || getWeaponById(parsed.equippedGun).slot !== 'gun') {
      parsed.equippedGun = 'glock_tactical';
    }
    if (!getWeaponById(parsed.equippedKnife) || getWeaponById(parsed.equippedKnife).slot !== 'knife') {
      parsed.equippedKnife = 'starter_knife';
    }
    if (parsed.activeSlot !== 'gun' && parsed.activeSlot !== 'knife') parsed.activeSlot = 'gun';
    window.CubeEbbinghaus.ensureStore(parsed);
    if (window.CubeVocabIslands) window.CubeVocabIslands.ensureStore(parsed);
    return parsed;
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeSave(JSON.parse(raw));
      return normalizeSave(defaultSave());
    } catch {
      return normalizeSave(defaultSave());
    }
  }

  let save = loadSave();
  function persistSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch {}
  }

  const $ = (id) => document.getElementById(id);
  const canvas = $('arenaCanvas');
  const arenaStage = $('arenaStage');

  const lobbyOverlay = $('lobbyOverlay');
  const countdownOverlay = $('countdownOverlay');
  const countdownNumber = $('countdownNumber');
  const pauseOverlay = $('pauseOverlay');
  const victoryOverlay = $('victoryOverlay');
  const modalOverlay = $('modalOverlay');
  const modalTitle = $('modalTitle');
  const modalBody = $('modalBody');
  const modalPoints = $('modalPoints');

  const hudBar = $('hudBar');
  const hudHearts = $('hudHearts');
  const hudStageBadge = $('hudStageBadge');
  const hudCombo = $('hudCombo');
  const hudPoints = $('hudPoints');
  const promptBanner = $('promptBanner');
  const promptMain = $('promptMain');
  const promptSub = $('promptSub');
  const stageDots = $('stageDots');
  const stageProgressText = $('stageProgressText');
  const feedbackToast = $('feedbackToast');
  const dualTouchOverlay = $('dualTouchOverlay');
  const turnLeftBtn = $('turnLeftBtn');
  const turnRightBtn = $('turnRightBtn');

  // Dedicated 2-Slot Weapon Hotbar (Slot 1 = Gun, Slot 2 = Knife)
  const weaponHotbar = $('weaponHotbar');
  const slotGunBtn = $('slotGunBtn');
  const slotKnifeBtn = $('slotKnifeBtn');
  const slotGunName = $('slotGunName');
  const slotKnifeName = $('slotKnifeName');

  const dualHandPrefToggle = $('dualHandPrefToggle');
  const touchToggleBtn = $('touchToggleBtn');
  const joyBase = $('joyBase');
  const joyKnob = $('joyKnob');
  const touchFireBtn = $('touchFireBtn');
  const fireBtnIcon = $('fireBtnIcon');
  const fireBtnLabel = $('fireBtnLabel');
  const touchJumpBtn = $('touchJumpBtn');
  const touchAdsBtn = $('touchAdsBtn');

  let selectedWorld = 'elem';
  let selectedMode = 'arena';
  let activeShopCategory = 'all';
  let drillIncludeScheduled = false;

  const isRealTouchDevice = () =>
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  let dualHandEnabled = isRealTouchDevice();
  dualHandPrefToggle.checked = dualHandEnabled;

  let toastTimer = null;

  // Word Familiarity -> Adaptive Enemy Speed & Attack Cadence:
  // Unfamiliar / mistake words give slower enemy approach & longer wind-up so students can read & listen;
  // Familiar / mastered words speed up enemies to train instant reflex recognition!
  function getWordFamiliarity(wordStr) {
    const key = String(wordStr || '').trim().toLowerCase();
    const masteredCount = (save.mastered && (save.mastered[wordStr] || save.mastered[key])) || 0;
    const ebbRec = (save.ebbinghaus && (save.ebbinghaus[key] || save.ebbinghaus[wordStr])) || null;
    const inActiveMistake = ebbRec && (ebbRec.stage || 0) < window.CubeEbbinghaus.MAX_STAGE;

    if (inActiveMistake && (ebbRec.stage || 0) <= 1) {
      return {
        key: 'mistake',
        badge: '🧠錯題慢速 0.6x',
        shortLabel: '🧠 錯題慢速',
        pillClass: 'bg-orange-100 text-orange-800',
        moveMult: 0.55,
        attackDelayMult: 1.65,
        graceSec: 3.2,
        masteredCount
      };
    }
    if (masteredCount <= 0 && !ebbRec) {
      return {
        key: 'new',
        badge: '🌱生字慢速 0.7x',
        shortLabel: '🌱 生字慢速',
        pillClass: 'bg-emerald-100 text-emerald-800',
        moveMult: 0.68,
        attackDelayMult: 1.45,
        graceSec: 2.6,
        masteredCount
      };
    }
    if (inActiveMistake || masteredCount <= 2) {
      return {
        key: 'learning',
        badge: '📘練習標準 0.9x',
        shortLabel: '📘 練習標準',
        pillClass: 'bg-sky-100 text-sky-800',
        moveMult: 0.92,
        attackDelayMult: 1.05,
        graceSec: 1.8,
        masteredCount
      };
    }
    if (masteredCount <= 4 && !(ebbRec && (ebbRec.stage || 0) >= window.CubeEbbinghaus.MAX_STAGE)) {
      return {
        key: 'familiar',
        badge: '⚡熟字加速 1.2x',
        shortLabel: '⚡ 熟字加速',
        pillClass: 'bg-amber-100 text-amber-900',
        moveMult: 1.18,
        attackDelayMult: 0.84,
        graceSec: 1.3,
        masteredCount
      };
    }
    return {
      key: 'mastered',
      badge: '🔥反射極速 1.3x',
      shortLabel: '🔥 反射極速',
      pillClass: 'bg-rose-100 text-rose-800',
      moveMult: 1.32,
      attackDelayMult: 0.72,
      graceSec: 1.0,
      masteredCount
    };
  }
  window.getWordFamiliarity = getWordFamiliarity;

  const engine = new window.CubeArenaEngine(canvas, {
    getMistakeWords: () => window.CubeEbbinghaus.getDrillWords(save, drillIncludeScheduled),
    getCustomWords: () => save.customWords || [],
    getWordFamiliarity: (w) => getWordFamiliarity(w),
    onSceneChange: (sc) => {
      if (sc) showFeedback(true, `${sc.icon} 切換課程場景：${sc.name} — ${sc.memoryCue}`);
    },
    onSelectSlot: (slot) => selectWeaponSlot(slot, true),
    onCountdown: (label, isGo) => {
      if (!label) {
        countdownOverlay.classList.add('hidden');
        return;
      }
      countdownOverlay.classList.remove('hidden');
      countdownNumber.textContent = label;
      countdownNumber.className =
        'text-7xl sm:text-9xl font-black drop-shadow-[0_6px_0_rgba(15,23,42,0.9)] ' +
        (isGo ? 'text-lime-400 scale-110 transition-transform' : 'text-amber-300');
    },
    onEdgeArrows: (left, right) => {
      turnLeftBtn.classList.toggle('hidden', !left);
      turnRightBtn.classList.toggle('hidden', !right);
    },
    onAimChange: (aiming) => {
      touchAdsBtn.classList.toggle('bg-sky-500', aiming);
    },
    onPauseChange: (paused) => {
      pauseOverlay.classList.toggle('hidden', !paused);
      if (paused) {
        resetJoystick();
        stopFire();
        if (typeof syncPauseSpeedUi === 'function') syncPauseSpeedUi();
      }
    },
    onPlayerHit: (info) => {
      showFeedback(false, `⚠️ ${info.reason}！快用搖桿拉開距離或跳躍閃躲！（剩 ${info.hp} ❤️）`);
    },
    onVoiceFeedback: (info) => handleVoiceHudFeedback(info),
    onHudUpdate: (hud) => updateHud(hud),
    onWordResult: (res) => {
      save.totalShots += 1;
      if (res.correct) {
        save.totalCorrect += 1;
        save.points += res.points;
        save.mastered[res.target.w] = (save.mastered[res.target.w] || 0) + 1;
        const ebb = window.CubeEbbinghaus.recordCorrect(save, res.target.w, selectedMode === 'mistakes');
        if (ebb && ebb.graduated) {
          showFeedback(true, `🏆 艾賓浩斯曲線永久記住「${res.target.w}」！(+${res.points} 積分)`);
        } else if (ebb && ebb.advanced) {
          showFeedback(true, `🧠 記憶升級 Lv.${ebb.newStage}/6！${res.target.w} = ${res.target.zh}（${ebb.nextShort}後再複習）`);
        } else {
          showFeedback(true, `🎉 答對了！${res.target.w} = ${res.target.zh}  (+${res.points} 積分 🏆)`);
        }
      } else {
        window.CubeEbbinghaus.recordWrong(save, res.target.w);
        showFeedback(false, `🧠 「${res.target.w}」已排入艾賓浩斯記憶曲線！剛才射到 ${res.shot.w}（${res.shot.zh}）喔～`);
      }
      persistSave();
      updateLobbyStats();
    },
    onStageComplete: (res) => handleStageComplete(res)
  });

  function syncEquippedSlots() {
    const gun = getWeaponById(save.equippedGun) || window.CUBE_WEAPONS.find((w) => w.slot === 'gun') || window.CUBE_WEAPONS[0];
    const knife = getWeaponById(save.equippedKnife) || window.CUBE_WEAPONS.find((w) => w.slot === 'knife') || window.CUBE_WEAPONS[1];
    const activeWp = save.activeSlot === 'knife' ? knife : gun;

    engine.setWeapon(activeWp);

    const gunActive = save.activeSlot === 'gun';

    // Update Lobby clickable dual-slot buttons
    $('lobbyGunLabel').textContent = gun.name;
    $('lobbyKnifeLabel').textContent = knife.name;
    const lobbyGunBtn = $('lobbyGunBtn');
    const lobbyKnifeBtn = $('lobbyKnifeBtn');
    if (lobbyGunBtn && lobbyKnifeBtn) {
      lobbyGunBtn.classList.toggle('border-amber-400', gunActive);
      lobbyGunBtn.classList.toggle('border-slate-600', !gunActive);
      lobbyKnifeBtn.classList.toggle('border-amber-400', !gunActive);
      lobbyKnifeBtn.classList.toggle('border-slate-600', gunActive);
    }

    // Update Bottom-Center 2-Slot Weapon Hotbar
    slotGunName.textContent = gun.name;
    slotKnifeName.textContent = knife.name;

    slotGunBtn.classList.toggle('slot-active', gunActive);
    slotKnifeBtn.classList.toggle('slot-active', !gunActive);
    slotGunBtn.querySelector('span').className =
      'w-5 h-5 rounded-md text-[11px] font-black flex items-center justify-center shrink-0 ' +
      (gunActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-white');
    slotKnifeBtn.querySelector('span').className =
      'w-5 h-5 rounded-md text-[11px] font-black flex items-center justify-center shrink-0 ' +
      (!gunActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-white');

    // Dynamic right-hand Fire / Slash button & Scope button
    if (activeWp.isMelee) {
      fireBtnIcon.textContent = '⚔️';
      fireBtnLabel.textContent = '揮刀';
      touchAdsBtn.classList.add('opacity-35', 'pointer-events-none');
    } else {
      fireBtnIcon.textContent = '🔥';
      fireBtnLabel.textContent = '射擊';
      touchAdsBtn.classList.remove('opacity-35', 'pointer-events-none');
    }

    if (engine.running) engine.emitHud();
  }

  function selectWeaponSlot(slot, playSfx = false, forceNotify = false) {
    if (slot !== 'gun' && slot !== 'knife') return;
    const changed = save.activeSlot !== slot;
    save.activeSlot = slot;
    persistSave();
    syncEquippedSlots();
    if (playSfx && (changed || forceNotify)) {
      engine.unlockAudio();
      const wp = slot === 'knife'
        ? (getWeaponById(save.equippedKnife) || window.CUBE_WEAPONS.find((w) => w.slot === 'knife'))
        : (getWeaponById(save.equippedGun) || window.CUBE_WEAPONS.find((w) => w.slot === 'gun'));
      if (wp) {
        engine.sfx.playWeapon(wp.isMelee ? wp.soundProfile : 'pistol');
        showFeedback(true, slot === 'knife' ? `🔪 已切換手持小刀：${wp.name}（走近按 ⚔️ 貼身斬擊！）` : `🔫 已切換手持槍枝：${wp.name}`);
      }
    }
  }

  // Multi-touch safe hotbar binding (works instantly even while holding left joystick!)
  let lastSlotTouchAt = 0;
  function bindSlotButton(el, slot) {
    if (!el) return;
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastSlotTouchAt = performance.now();
      el.classList.add('pressed');
      selectWeaponSlot(slot, true);
    }, { passive: false });
    el.addEventListener('touchend', () => el.classList.remove('pressed'), { passive: true });
    el.addEventListener('touchcancel', () => el.classList.remove('pressed'), { passive: true });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastSlotTouchAt < 380) return;
      selectWeaponSlot(slot, true);
    });
  }
  bindSlotButton(slotGunBtn, 'gun');
  bindSlotButton(slotKnifeBtn, 'knife');
  bindSlotButton($('lobbyGunBtn'), 'gun');
  bindSlotButton($('lobbyKnifeBtn'), 'knife');
  syncEquippedSlots();

  function updateLobbyStats() {
    const level = Math.floor(save.xp / 200) + 1;
    const xpPct = Math.round(((save.xp % 200) / 200) * 100);
    $('lobbyLevelBadge').textContent = `Lv.${level}`;
    $('lobbyRankTitle').textContent = RANKS[Math.min(RANKS.length - 1, level - 1)];
    $('lobbyXpBar').style.width = `${Math.max(10, xpPct)}%`;
    $('pointsDisplay').textContent = save.points.toLocaleString();
    modalPoints.textContent = save.points.toLocaleString();
    const startBtn = $('startGameBtn');
    if (startBtn) {
      if (selectedMode === 'endless') {
        startBtn.innerHTML = '🔥 開始無盡生存挑戰！';
      } else {
        startBtn.innerHTML = `▶ 開始第 <span id="lobbyStageNum">${save.stageNumber}</span> 關（10 題）！`;
      }
    }
    const bestWave = save.endlessBestWave || 0;
    const eb = $('endlessBestBadge');
    if (eb) {
      eb.textContent = `🔥 無盡紀錄 ${bestWave} 波`;
      eb.classList.toggle('hidden', bestWave <= 0);
    }

    const bankAll = window.CUBE_VOCAB_BANK || [];
    const lessonsAll = window.CUBE_VOCAB_LESSONS || {};
    const elemCnt = bankAll.filter((w) => w.grade === 'elem').length;
    const jhCnt = bankAll.filter((w) => w.grade === 'jh').length;
    const hsCnt = bankAll.filter((w) => w.grade === 'hs').length;
    const lessonTotal = Object.keys(lessonsAll).length;
    if ($('elemWorldCount')) $('elemWorldCount').textContent = `${elemCnt}字・20課＋讀本`;
    if ($('jhWorldCount')) $('jhWorldCount').textContent = `${jhCnt}字・18課＋讀本`;
    if ($('hsWorldCount')) $('hsWorldCount').textContent = `${hsCnt}字・18課學測`;
    if ($('allWorldCount')) $('allWorldCount').textContent = `${bankAll.length}字・${lessonTotal}課挑戰`;
    if ($('lobbySubtitle')) {
      $('lobbySubtitle').textContent = `完整 108 課綱國小／國中／高中分課字彙＋分級讀本 ${bankAll.length.toLocaleString()} 單字（${lessonTotal} 課）！`;
    }
    if ($('lobbyIslandStarsPill') && window.CubeVocabIslands) {
      const adv = window.CubeVocabIslands.getTotalAdventureStats(save);
      $('lobbyIslandStarsPill').textContent = `⭐${adv.totalStars}`;
    }

    const customLen = (save.customWords || []).length;
    const customBadge = $('customWorldCount');
    if (customBadge) {
      customBadge.textContent = customLen > 0 ? `已存 ${customLen} 字・點此管理` : '點此拍照匯入出題';
    }

    const ebbSum = window.CubeEbbinghaus.getSummary(save);
    const badgeCount = ebbSum.due.length > 0 ? ebbSum.due.length : ebbSum.active.length;
    $('mistakeBadge').textContent = String(badgeCount);
    $('mistakeBadge').classList.toggle('hidden', badgeCount === 0);
    $('mistakeBadge').classList.toggle('animate-pulse', ebbSum.due.length > 0);
    if (typeof updateScopeSummary === 'function') updateScopeSummary();
  }

  function showFeedback(isGood, msg) {
    feedbackToast.textContent = msg;
    feedbackToast.className =
      'pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-30 max-w-[82%] rounded-2xl px-4 py-1.5 text-xs sm:text-sm font-black shadow-xl border-2 text-center ' +
      (isGood ? 'bg-emerald-500 text-slate-950 border-white' : 'bg-amber-400 text-slate-950 border-slate-950');
    feedbackToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => feedbackToast.classList.add('hidden'), 2400);
  }

  let lastSpellWrongPulse = 0;
  let lastHudSnapshot = null;
  let voiceHudNote = '';
  let voiceHudNoteColor = 'text-sky-700';
  let voiceHudNoteTimer = null;

  function syncVoiceShootBtn(mode) {
    const btn = $('voiceShootBtn');
    if (!btn) return;
    const isVoiceMode = mode === 'listen' || mode === 'cloze';
    btn.classList.toggle('hidden', !isVoiceMode);
    btn.classList.toggle('inline-flex', isVoiceMode);
    if (!isVoiceMode) return;

    const unitLabel = mode === 'cloze' ? '單字' : '字母';
    const vState = (window.CubeVocabVoice && window.CubeVocabVoice.getState()) || { enabled: false, status: 'off', text: '' };
    const supported = window.CubeVocabVoice && window.CubeVocabVoice.isSupported();
    if (!supported) {
      btn.textContent = '🎙️';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 rounded-full bg-slate-200 text-slate-400 border-2 border-slate-300 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap opacity-70';
      btn.title = '此瀏覽器不支援語音辨識（仍可觸控點擊射擊）';
      return;
    }
    if (vState.enabled && vState.status === 'tts') {
      btn.textContent = '🎙️避音';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-sky-500 text-white border-2 border-sky-700 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap';
      btn.title = '播音中自動暫停收音避免回音（播完自動恢復）';
    } else if (vState.enabled) {
      btn.textContent = '🎙️收音';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-rose-500 text-white border-2 border-rose-700 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap animate-pulse';
      btn.title = `語音唸${unitLabel}射擊已開啟（點此關閉）`;
    } else {
      btn.textContent = '🎙️語音';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-slate-200 text-slate-800 border-2 border-slate-400 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap hover:bg-slate-300';
      btn.title = `點此開啟「唸${unitLabel}直接射擊」（播題目自動避回音）`;
    }
  }

  function syncClozeStyleBtn(mode, clozeStyle) {
    const btn = $('clozeStyleBtn');
    if (!btn) return;
    const isCloze = mode === 'cloze';
    btn.classList.toggle('hidden', !isCloze);
    btn.classList.toggle('inline-flex', isCloze);
    if (!isCloze) return;

    const infer = clozeStyle === 'infer_cloze';
    if (infer) {
      btn.textContent = '🧩推理';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-violet-600 text-white border-2 border-violet-800 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap';
      btn.title = '目前：推理克漏字（空格叮聲跳過、答對唸整句）｜點此切換為聽句抓字';
    } else {
      btn.textContent = '🔊聽句';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-indigo-500 text-white border-2 border-indigo-700 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap';
      btn.title = '目前：聽句抓字（唸完整句＋重唸單字）｜點此切換為推理克漏字';
    }
  }

  function syncClozeZhBtn(mode, zhEnabled) {
    const btn = $('clozeZhBtn');
    if (!btn) return;
    const isCloze = mode === 'cloze';
    btn.classList.toggle('hidden', !isCloze);
    btn.classList.toggle('inline-flex', isCloze);
    if (!isCloze) return;

    if (zhEnabled) {
      btn.textContent = '中譯開';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-emerald-500 text-white border-2 border-emerald-700 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap';
      btn.title = '已開啟同步顯示中文與唸出中文（點此關閉）';
    } else {
      btn.textContent = '中譯關';
      btn.className = 'cube-3d shrink-0 h-6 md:h-8 px-1.5 md:px-2 rounded-full bg-slate-200 text-slate-700 border-2 border-slate-400 text-[10px] md:text-xs font-black inline-flex items-center justify-center cursor-pointer whitespace-nowrap hover:bg-slate-300';
      btn.title = '點此開啟「同步顯示中文句譯並唸出中文」';
    }
  }

  function setVoiceHudNote(text, colorCls = 'text-sky-700', durationMs = 1500) {
    voiceHudNote = text || '';
    voiceHudNoteColor = colorCls;
    clearTimeout(voiceHudNoteTimer);
    if (voiceHudNote && durationMs > 0) {
      voiceHudNoteTimer = setTimeout(() => {
        voiceHudNote = '';
        if (lastHudSnapshot && engine.running) updateHud(lastHudSnapshot);
      }, durationMs);
    }
    if (lastHudSnapshot && engine.running) updateHud(lastHudSnapshot);
  }

  function handleVoiceHudFeedback(info) {
    if (!info) return;
    if (info.matched && info.letter) {
      const ch = info.letter.toLowerCase();
      if (info.isExpected) {
        setVoiceHudNote(`🎙️ 聽到「${ch}」→ 鎖定命中！`, 'text-emerald-600', 1100);
      }
    } else if (info.matched && info.word) {
      if (info.isExpected) {
        setVoiceHudNote(`🎙️ 聽到「${info.word}」→ 鎖定命中！`, 'text-emerald-600', 1200);
      }
    } else if (info.raw) {
      const snippet = info.raw.length > 14 ? `${info.raw.slice(0, 14)}…` : info.raw;
      setVoiceHudNote(`🎙️ 聽到「${snippet}」（不在場上，已忽略）`, 'text-slate-500', 1400);
    }
  }

  function updateHud(hud) {
    lastHudSnapshot = hud;
    syncVoiceShootBtn(hud.mode);
    syncClozeStyleBtn(hud.mode, hud.clozeStyle || (engine.getClozeStyle && engine.getClozeStyle()));
    syncClozeZhBtn(hud.mode, typeof hud.clozeZhEnabled === 'boolean' ? hud.clozeZhEnabled : (engine.getClozeZhEnabled && engine.getClozeZhEnabled()));
    hudHearts.textContent = '❤️'.repeat(Math.max(0, hud.hp)) + '🤍'.repeat(Math.max(0, hud.maxHp - hud.hp));
    const multiBadge = `📚自選${selectedBooks.length}`;
    hudStageBadge.textContent = hud.mode === 'endless'
      ? `🔥無盡${hud.wordIndex + 1}`
      : hud.mode === 'mistakes'
        ? '🧠錯題特訓'
        : selectedWorld === 'custom'
          ? '📸習題'
          : selectedWorld === 'custom_multi'
            ? multiBadge
            : selectedWorld === 'hs'
              ? `🎓第${hud.stageNumber}關`
              : selectedWorld === 'jh'
                ? `🏙️第${hud.stageNumber}關`
                : `第 ${hud.stageNumber} 關`;
    hudPoints.textContent = hud.pointsEarned.toLocaleString();
    hudCombo.classList.toggle('hidden', hud.combo < 2);
    hudCombo.textContent = hud.combo >= 5 ? `🔥 FEVER x${hud.combo}` : `🔥 ${hud.combo} 連擊`;

    const buffEl = $('hudBuffBadge');
    if (buffEl && hud.buffs) {
      const parts = [];
      if (hud.buffs.doublePts > 0) parts.push(`⚡2x ${Math.ceil(hud.buffs.doublePts)}s`);
      if (hud.buffs.turbo > 0) parts.push(`🔥狂暴 ${Math.ceil(hud.buffs.turbo)}s`);
      buffEl.textContent = parts.join(' ');
      buffEl.classList.toggle('hidden', parts.length === 0);
    }

    if (hud.isEndless) {
      const cyclePos = hud.wordIndex % 10;
      let dotsHtml = '';
      for (let i = 0; i < 10; i++) {
        const isBossDot = i === 9;
        const isMiniDot = i === 4;
        const done = i < cyclePos;
        const cur = i === cyclePos;
        if (isBossDot) dotsHtml += `<span class="text-xs ${cur ? 'scale-125' : 'opacity-50'}">👑</span>`;
        else if (isMiniDot) dotsHtml += `<span class="text-xs ${done ? 'opacity-100' : cur ? 'scale-125' : 'opacity-45'}">⚔️</span>`;
        else dotsHtml += `<span class="w-2 h-2 rounded-full ${done ? 'bg-rose-500' : cur ? 'bg-amber-400 ring-2 ring-slate-900' : 'bg-slate-300'}"></span>`;
      }
      stageDots.innerHTML = dotsHtml;
      stageProgressText.textContent = `第 ${hud.wordIndex + 1} 波`;
    } else {
      let dotsHtml = '';
      for (let i = 0; i < hud.wordsPerStage; i++) {
        const isBossDot = i === hud.wordsPerStage - 1;
        const isMiniDot = hud.wordsPerStage >= 8 && i === 4;
        const done = i < hud.wordIndex;
        const cur = i === hud.wordIndex;
        if (isBossDot) {
          dotsHtml += `<span class="text-xs ${done ? 'opacity-100' : cur ? 'scale-125' : 'opacity-45'}">👑</span>`;
        } else if (isMiniDot) {
          dotsHtml += `<span class="text-xs ${done ? 'opacity-100' : cur ? 'scale-125' : 'opacity-45'}">⚔️</span>`;
        } else {
          dotsHtml += `<span class="w-2 h-2 rounded-full ${done ? 'bg-emerald-500' : cur ? 'bg-amber-400 ring-2 ring-slate-900' : 'bg-slate-300'}"></span>`;
        }
      }
      stageDots.innerHTML = dotsHtml;
      stageProgressText.textContent = `${Math.min(hud.wordIndex + 1, hud.wordsPerStage)}/${hud.wordsPerStage}`;
    }

    const scenePill = $('scenePill');
    if (scenePill && hud.activeScene) {
      scenePill.textContent = hud.activeScene.shortName || `${hud.activeScene.icon || '🏫'}`;
      scenePill.className = `px-1.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap ${hud.activeScene.badgeClass || 'bg-blue-100 text-blue-900'}`;
    }

    const famPill = $('familiarityPill');
    if (famPill && hud.wordFamiliarity) {
      famPill.textContent = hud.wordFamiliarity.badge || '🌱生字慢速 0.7x';
      famPill.className = `hidden md:inline-block px-1.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shrink-0 ${hud.wordFamiliarity.pillClass || 'bg-emerald-100 text-emerald-800'}`;
    }

    const target = hud.targetWord;
    if (!target) return;
    const displayZh = target.zh && target.zh.trim() ? target.zh.trim() : `🔊 聽發音（${target.w[0].toUpperCase()}...）`;
    if (hud.mode === 'listen' && hud.listenSpell) {
      const spell = hud.listenSpell;
      const wordStr = spell.word || target.w || '';
      const blankOrderMap = new Map();
      (spell.blankIndices || []).forEach((pos, idx) => blankOrderMap.set(pos, idx));
      const justWrong = (spell.wrongPulse || 0) > 0 && spell.wrongPulse !== lastSpellWrongPulse;
      lastSpellWrongPulse = spell.wrongPulse || 0;

      const sizeCls = wordStr.length >= 11
        ? 'text-sm sm:text-base'
        : wordStr.length >= 8
          ? 'text-base sm:text-lg'
          : 'text-lg sm:text-xl';
      promptMain.className = `${sizeCls} font-black leading-snug flex items-center justify-center flex-wrap gap-0.5`;

      let html = '';
      for (let i = 0; i < wordStr.length; i++) {
        const ch = wordStr[i];
        if (ch === ' ') {
          html += '<span class="inline-block w-2"></span>';
          continue;
        }
        const bIdx = blankOrderMap.has(i) ? blankOrderMap.get(i) : -1;
        if (bIdx === -1) {
          html += `<span class="inline-flex items-center justify-center text-slate-900 px-0.5">${escapeHtml(ch)}</span>`;
        } else if (bIdx < spell.filledCount) {
          html += `<span class="inline-flex items-center justify-center min-w-[1.25em] px-1 rounded-md bg-emerald-500 text-white shadow-sm">${escapeHtml(ch)}</span>`;
        } else if (bIdx === spell.filledCount) {
          if (justWrong) {
            html += '<span class="spell-wrong-shake inline-flex items-center justify-center min-w-[1.35em] px-1 rounded-md bg-rose-500 text-white ring-2 ring-rose-600 shadow">!</span>';
          } else {
            html += '<span class="inline-flex items-center justify-center min-w-[1.35em] px-1 rounded-md bg-amber-300 text-slate-950 ring-2 ring-amber-500 animate-pulse">?</span>';
          }
        } else {
          html += '<span class="inline-flex items-center justify-center min-w-[1.2em] px-1 rounded-md border-2 border-dashed border-slate-400 text-slate-400">_</span>';
        }
      }
      if (target.zh && target.zh.trim()) {
        html += `<span class="ml-1.5 px-1.5 py-0.5 rounded-lg bg-sky-100 text-sky-900 text-xs sm:text-sm font-black whitespace-nowrap">${escapeHtml(target.zh.trim())}</span>`;
      }
      promptMain.innerHTML = html;

      const vState = (window.CubeVocabVoice && window.CubeVocabVoice.getState()) || { enabled: false, status: 'off' };
      if (spell.completing) {
        promptSub.className = 'text-xs font-black text-emerald-600 truncate';
        promptSub.textContent = `✅ ${wordStr} 拼字完成！${target.ipa ? ` ${target.ipa}` : ''}`;
      } else if (hud.hintRevealed) {
        const nextChar = (spell.expectedDisplay && spell.expectedDisplay[spell.filledCount]) || '';
        promptSub.className = 'text-xs font-black text-amber-700 truncate';
        promptSub.textContent = `💡 第 ${spell.filledCount + 1} 格提示：「${nextChar}」${target.ipa ? ` · ${target.ipa}` : ''}`;
      } else if (spell.lastWarningText) {
        promptSub.className = 'text-xs font-black text-rose-600 truncate';
        promptSub.textContent = spell.lastWarningText;
      } else if (voiceHudNote) {
        promptSub.className = `text-xs font-black ${voiceHudNoteColor} truncate`;
        promptSub.textContent = voiceHudNote;
      } else if (vState.enabled) {
        promptSub.className = vState.status === 'tts' ? 'text-xs font-black text-sky-700 truncate' : 'text-xs font-black text-rose-600 truncate';
        promptSub.textContent = vState.status === 'tts'
          ? '🔊 播音中（暫停收音避回音）'
          : `🎙️ 收音中…唸第 ${spell.filledCount + 1}/${spell.totalBlanks} 格或點擊射擊`;
      } else {
        const waveTag = hud.isBossWave ? ' · 👑魔王雙倍' : hud.isMiniBossWave ? ' · ⚔️菁英雙倍' : '';
        promptSub.className = 'text-xs font-bold text-slate-600 truncate';
        promptSub.textContent = `🎧 依序射第 ${spell.filledCount + 1}/${spell.totalBlanks} 格${waveTag} · 點 🎙️ 可唸字母射擊`;
      }
    } else if (hud.mode === 'listen') {
      promptMain.className = 'text-lg sm:text-2xl font-black leading-tight truncate';
      promptSub.className = 'text-xs font-bold text-slate-600 truncate';
      promptMain.textContent = hud.hintRevealed ? `${displayZh} (${target.w[0].toUpperCase()}...)` : '🔊 聽標準發音找單字！';
      promptSub.textContent = hud.hintRevealed ? (target.ipa ? `音標 ${target.ipa}` : `首字母 ${target.w[0].toUpperCase()}`) : '點 🔊 再聽一次美式發音';
    } else if (hud.mode === 'cloze') {
      const cStyle = hud.clozeStyle || (engine.getClozeStyle && engine.getClozeStyle()) || 'listen_sentence';
      const isInfer = cStyle === 'infer_cloze';
      const rawEx = String(target.ex || '').trim();
      const solved = !!hud.clozeSolved;

      promptMain.className = 'text-xs md:text-base font-black leading-tight truncate';
      if (solved) {
        promptMain.innerHTML = `<span class="text-emerald-700">✅ ${escapeHtml(target.w)}</span> <span class="px-1.5 py-0.5 rounded-lg bg-sky-100 text-sky-900 text-xs font-black">${escapeHtml(displayZh)}</span>`;
      } else if (hud.hintRevealed) {
        promptMain.innerHTML = `<span class="text-amber-700">💡 ${escapeHtml(displayZh)}</span> <span class="text-xs text-slate-500">(${escapeHtml(target.w[0].toUpperCase())}...)</span>`;
      } else if (isInfer) {
        promptMain.textContent = hud.isBossWave ? '👑 推理魔王' : '🧩 推理';
      } else {
        promptMain.textContent = hud.isBossWave ? '👑 聽句魔王' : '📝 聽句';
      }

      const blankPill = solved
        ? `<span class="inline-block px-1.5 py-0 rounded bg-emerald-500 text-white font-black shadow-sm">${escapeHtml(target.w)}</span>`
        : '<span class="inline-block px-1.5 py-0 rounded bg-amber-300 text-slate-950 font-black ring-1 ring-amber-500">___</span>';
      const sentenceHtml = /_{2,}/.test(rawEx)
        ? escapeHtml(rawEx).replace(/_{2,}/g, blankPill)
        : `${escapeHtml(rawEx || `${target.w[0].toUpperCase()}...`)} ${blankPill}`;

      const zhEnabled = typeof hud.clozeZhEnabled === 'boolean'
        ? hud.clozeZhEnabled
        : (engine.getClozeZhEnabled && engine.getClozeZhEnabled());
      const zhLine = (zhEnabled && window.getClozeSentenceZh) ? window.getClozeSentenceZh(target) : '';
      const zhHtml = zhLine
        ? `<div class="text-[11px] sm:text-xs font-bold text-indigo-700 mt-0.5 leading-snug">${escapeHtml(zhLine)}</div>`
        : '';

      const vState = (window.CubeVocabVoice && window.CubeVocabVoice.getState()) || { enabled: false, status: 'off' };
      let footerNote = '';
      if (solved) {
        footerNote = isInfer ? '<div class="text-[11px] font-black text-emerald-600 mt-0.5">🔊 朗讀完整句中…（點畫面可跳下一題）</div>' : '';
      } else if (voiceHudNote) {
        footerNote = `<div class="text-[11px] font-black ${voiceHudNoteColor} mt-0.5 truncate">${escapeHtml(voiceHudNote)}</div>`;
      } else if (vState.enabled) {
        footerNote = vState.status === 'tts'
          ? '<div class="text-[11px] font-black text-sky-700 mt-0.5">🔊 播音中（暫停收音避回音）</div>'
          : '<div class="text-[11px] font-black text-rose-600 mt-0.5">🎙️ 收音中…直接唸出答案單字或點擊射擊</div>';
      }

      promptSub.className = 'text-xs sm:text-sm font-extrabold text-slate-800 whitespace-normal leading-snug mt-0.5';
      promptSub.innerHTML = `<div>${sentenceHtml}</div>${zhHtml}${footerNote}`;
    } else {
      promptMain.className = 'text-lg sm:text-2xl font-black leading-tight truncate';
      promptSub.className = 'text-xs font-bold text-slate-600 truncate';
      promptMain.textContent = hud.isBossWave
        ? `👑 隱藏魔王：${displayZh}`
        : hud.isMiniBossWave
          ? `⚔️ 隱藏菁英：${displayZh}`
          : displayZh;
      promptSub.textContent = hud.hintRevealed
        ? `提示：${target.w[0].toUpperCase()}${'_'.repeat(Math.max(1, target.w.length - 1))}  ${target.ipa || ''}`
        : hud.isBossWave
          ? '🕵️ 魔王偽裝在人群裡！找出正確英文連打牠！'
          : hud.isMiniBossWave
            ? '🕵️ 第 5 波隱藏菁英出沒！擊倒會掉補給箱！'
            : engine.weapon.isMelee ? '走近機器人再按 ⚔️ 貼身揮刀！（點 [1] 🔫 切回槍枝）' : '點機器人或按 🔥 射擊！點 [2] 🔪 秒切小刀！';
    }
  }

  let activeIslandLessonId = null;
  let victoryNextLessonId = null;
  let pendingLeaderboardRun = null;

  function detectActiveSingleLesson() {
    if (activeIslandLessonId) return activeIslandLessonId;
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    if (Array.isArray(selectedBooks) && selectedBooks.length === 1 && lessonsMap[selectedBooks[0]]) {
      return selectedBooks[0];
    }
    return null;
  }

  function handleStageComplete(res) {
    resetJoystick();
    stopFire();
    hudBar.classList.add('hidden');
    promptBanner.classList.add('hidden');
    weaponHotbar.classList.add('hidden');
    dualTouchOverlay.classList.add('hidden');
    turnLeftBtn.classList.add('hidden');
    turnRightBtn.classList.add('hidden');

    if (res.stageBonusPts > 0) save.points += res.stageBonusPts;
    save.xp += res.xpEarned;
    if (res.score > save.bestScore) save.bestScore = res.score;
    if (res.isEndless && (res.wavesCleared || 0) > (save.endlessBestWave || 0)) {
      save.endlessBestWave = res.wavesCleared || 0;
    }
    if (res.victory) save.stageNumber = Math.max(save.stageNumber, res.stageNumber + 1);

    const clearedLessonId = detectActiveSingleLesson();
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    const clearedLessonMeta = clearedLessonId ? lessonsMap[clearedLessonId] : null;
    let islandRec = { recorded: false, bonusPoints: 0, milestones: [] };
    victoryNextLessonId = null;

    if (clearedLessonId && res.victory && !res.isEndless && window.CubeVocabIslands) {
      islandRec = window.CubeVocabIslands.recordLessonClear(save, clearedLessonId, res);
      if (islandRec.bonusPoints > 0) {
        save.points += islandRec.bonusPoints;
      }
      victoryNextLessonId = window.CubeVocabIslands.getNextLessonOnIsland(clearedLessonId);
    }

    persistSave();
    updateLobbyStats();

    $('victoryStars').textContent = res.isEndless ? '🔥🏆🔥' : res.victory ? '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars) : '💪';
    $('victoryTitle').textContent = res.isEndless
      ? `無盡生存共撐過 ${res.wavesCleared || 0} 波！`
      : res.victory
        ? (clearedLessonMeta
            ? `🏝️ ${clearedLessonMeta.shortLabel} 過關！`
            : (selectedWorld === 'custom' ? '📸 家長習題關過關啦！' : `第 ${res.stageNumber} 關（10 題）過關啦！`))
        : '差一點點就過關囉！';
    const totalPtsThisRun = (res.pointsEarned || 0) + (islandRec.bonusPoints || 0);
    $('victorySubtitle').textContent =
      `本局獲得 🏆 +${totalPtsThisRun.toLocaleString()} 積分（目前共 ${save.points.toLocaleString()} 積分）· 最高連擊 ${res.maxCombo || 0} · 命中率 ${res.accuracy}%`;

    const msBox = $('victoryMilestones');
    if (msBox) {
      if (islandRec.milestones && islandRec.milestones.length) {
        msBox.innerHTML = islandRec.milestones.map((m) =>
          `<span class="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-200 text-xs font-black">${escapeHtml(m)}</span>`
        ).join('');
        msBox.classList.remove('hidden');
      } else {
        msBox.innerHTML = '';
        msBox.classList.add('hidden');
      }
    }

    // Prepare optional post-game offline leaderboard nickname entry
    const stageLabel = res.isEndless
      ? `🔥 無盡 ${res.wavesCleared || 0} 波`
      : clearedLessonMeta
        ? clearedLessonMeta.shortLabel
        : selectedWorld === 'custom'
          ? '📸 家長習題關'
          : `第 ${res.stageNumber} 關`;
    const runGrade = clearedLessonMeta ? clearedLessonMeta.grade : selectedWorld;
    const canRecord = totalPtsThisRun > 0 || res.victory || (res.isEndless && (res.wavesCleared || 0) > 0);
    pendingLeaderboardRun = canRecord ? {
      points: totalPtsThisRun,
      score: res.score || totalPtsThisRun,
      stars: res.victory && !res.isEndless ? (res.stars || 1) : 0,
      accuracy: res.accuracy || 0,
      maxCombo: res.maxCombo || 0,
      isEndless: Boolean(res.isEndless),
      wavesCleared: res.wavesCleared || 0,
      grade: runGrade,
      stageLabel
    } : null;

    const rankBox = $('victoryRankBox');
    const rankForm = $('victoryRankForm');
    const rankStatus = $('victoryRankStatus');
    const nickInput = $('victoryNickInput');
    if (rankBox && rankForm && rankStatus && nickInput) {
      if (pendingLeaderboardRun && window.CubeVocabLeaderboard) {
        rankBox.classList.remove('hidden');
        rankForm.classList.remove('hidden');
        rankStatus.classList.add('hidden');
        rankStatus.innerHTML = '';
        nickInput.value = window.CubeVocabLeaderboard.getLastNickname();
      } else {
        rankBox.classList.add('hidden');
      }
    }

    const nextLessonMeta = victoryNextLessonId ? lessonsMap[victoryNextLessonId] : null;
    $('nextStageBtn').textContent = res.isEndless
      ? '🔥 再挑戰無盡紀錄！'
      : res.victory
        ? (nextLessonMeta ? `▶ 下一課：${nextLessonMeta.shortLabel}！` : `▶ 挑戰下一關！`)
        : `🔄 再挑戰一次！`;

    $('victoryWordChips').innerHTML = res.stageWords.length
      ? res.stageWords.map((w) => `
          <button data-speak="${escapeHtml(w.w)}" class="cube-3d px-3 py-1.5 rounded-xl bg-slate-800 border-2 border-slate-600 text-xs font-black text-white hover:border-sky-400 cursor-pointer flex items-center gap-1.5">
            <span>🔊</span><span>${escapeHtml(w.w)}</span><span class="text-sky-300">${escapeHtml(w.zh || '')}</span>
          </button>
        `).join('')
      : '<span class="text-xs text-slate-400">再試一次很快就會過關喔！</span>';

    $('victoryWordChips').querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9));
    });

    victoryOverlay.classList.remove('hidden');
  }

  const lobbyScopeSummary = $('lobbyScopeSummary');
  const openBookPickerBtn = $('openBookPickerBtn');

  const BOOK_GROUPS = [
    {
      id: 'ty_elem',
      title: '🌳 國小各校適用（1–6 年級 108 課綱）',
      subtitle: '教育部 108 課綱國小常用核心字彙（適用各校版本）',
      accent: 'emerald',
      ids: ['ty_e12', 'ty_e3', 'ty_e4', 'ty_e5', 'ty_e6']
    },
    {
      id: 'hess_elem',
      title: '📗 兒童美語進階讀本（Level 1–8）',
      subtitle: '原創分級故事與科普字彙（適合搭配兒童美語讀本複習）',
      accent: 'teal',
      ids: ['hess_e12', 'hess_e34', 'hess_e56', 'hess_e78']
    },
    {
      id: 'ty_jh',
      title: '🏙️ 國中各校適用（7–9 年級 108 課綱）',
      subtitle: '108 課綱與國中教育會考核心 1200 字彙',
      accent: 'violet',
      ids: ['ty_j7', 'ty_j8', 'ty_j9']
    },
    {
      id: 'hess_jh',
      title: '📘 國中進階閱讀分級（Level J1–J6）',
      subtitle: '原創國中進階閱讀與主題字彙分級',
      accent: 'indigo',
      ids: ['hess_j12', 'hess_j34', 'hess_j56']
    },
    {
      id: 'ty_hs',
      title: '🎓 高中各校適用（高一～高三 108 課綱）',
      subtitle: '108 課綱與大學學測核心字彙分級',
      accent: 'rose',
      ids: ['ty_h1', 'ty_h2', 'ty_h3']
    }
  ];

  const BOOK_SHORT_NAMES = {
    ty_e12: '國小1–2年級', ty_e3: '國小3年級', ty_e4: '國小4年級', ty_e5: '國小5年級', ty_e6: '國小6年級',
    hess_e12: '美語讀本1–2冊', hess_e34: '美語讀本3–4冊', hess_e56: '美語讀本5–6冊', hess_e78: '美語讀本7–8冊',
    ty_j7: '國中7年級', ty_j8: '國中8年級', ty_j9: '國中9年級',
    hess_j12: '國中讀本1–2冊', hess_j34: '國中讀本3–4冊', hess_j56: '國中讀本5–6冊',
    ty_h1: '高中1年級', ty_h2: '高中2年級', ty_h3: '高中3年級',
    custom: '📸家長習題'
  };

  function getWorldPresetBooks(worldId) {
    const books = window.CUBE_VOCAB_BOOKS || {};
    if (worldId === 'custom') return ['custom'];
    if (worldId === 'all') return Object.keys(books);
    return Object.entries(books).filter(([, m]) => m.grade === worldId).map(([id]) => id);
  }

  function matchesScopeSet(item, scopeSet) {
    return scopeSet.has(item.book) || (item.lesson && scopeSet.has(item.lesson));
  }

  function countWordsForBooks(bookIds) {
    const bank = window.CUBE_VOCAB_BANK || [];
    const custom = save.customWords || [];
    const set = new Set(bookIds || []);
    const seen = new Set();
    if (set.has('custom')) {
      for (const c of custom) seen.add(c.w.toLowerCase());
    }
    for (const item of bank) {
      if (matchesScopeSet(item, set)) seen.add(item.w.toLowerCase());
    }
    return seen.size;
  }

  function formatScopeItemName(id) {
    if (BOOK_SHORT_NAMES[id]) return BOOK_SHORT_NAMES[id];
    const lessons = window.CUBE_VOCAB_LESSONS || {};
    if (lessons[id]) return lessons[id].shortLabel || lessons[id].label;
    return id;
  }

  function sameBookSet(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    const s = new Set(b);
    return a.every((x) => s.has(x));
  }

  let selectedBooks = (Array.isArray(save.selectedBooks) && save.selectedBooks.length)
    ? save.selectedBooks.slice()
    : getWorldPresetBooks('elem');

  function detectMatchingWorld(bookIds) {
    for (const wid of ['elem', 'jh', 'hs', 'all', 'custom']) {
      if (sameBookSet(bookIds, getWorldPresetBooks(wid))) return wid;
    }
    return 'custom_multi';
  }

  function syncWorldCardHighlights() {
    selectedWorld = detectMatchingWorld(selectedBooks);
    document.querySelectorAll('[data-world]').forEach((b) => {
      b.setAttribute('data-selected', b.getAttribute('data-world') === selectedWorld ? 'true' : 'false');
    });
  }

  function updateScopeSummary() {
    syncWorldCardHighlights();
    if (!lobbyScopeSummary) return;
    const total = countWordsForBooks(selectedBooks);
    if (selectedWorld === 'elem') {
      lobbyScopeSummary.textContent = `國小108課綱20課＋讀本（${total} 字）`;
    } else if (selectedWorld === 'jh') {
      lobbyScopeSummary.textContent = `國中108課綱18課＋讀本（${total} 字）`;
    } else if (selectedWorld === 'hs') {
      lobbyScopeSummary.textContent = `高中108課綱18課學測核心（${total} 字）`;
    } else if (selectedWorld === 'all') {
      lobbyScopeSummary.textContent = `國小～高中全課綱70課（${total} 字）`;
    } else if (selectedWorld === 'custom') {
      lobbyScopeSummary.textContent = `📸 家長拍照匯入習題（${total} 字）`;
    } else {
      const names = selectedBooks.map(formatScopeItemName);
      const preview = names.length <= 2 ? names.join(' ＋ ') : `${names.slice(0, 2).join('、')} 等 ${names.length} 課／範圍`;
      lobbyScopeSummary.textContent = `${preview}（共 ${total} 字）`;
    }
  }

  function applySelectedBooks(newBooks) {
    selectedBooks = Array.from(new Set(newBooks));
    save.selectedBooks = selectedBooks.slice();
    persistSave();
    updateScopeSummary();
  }

  function selectWorldCard(worldId) {
    applySelectedBooks(getWorldPresetBooks(worldId));
  }

  function renderBookPickerModal() {
    const bank = window.CUBE_VOCAB_BANK || [];
    const books = window.CUBE_VOCAB_BOOKS || {};
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    const bookToLessons = window.CUBE_BOOK_TO_LESSONS || {};
    const customLen = (save.customWords || []).length;
    const draft = new Set(selectedBooks);
    let activeTab = selectedWorld === 'jh' ? 'ty_jh' : selectedWorld === 'hs' ? 'ty_hs' : 'all';

    // Precompute counts per book and per lesson once per modal open
    const bookCounts = Object.create(null);
    const lessonCounts = Object.create(null);
    for (const item of bank) {
      bookCounts[item.book] = (bookCounts[item.book] || 0) + 1;
      if (item.lesson) lessonCounts[item.lesson] = (lessonCounts[item.lesson] || 0) + 1;
    }

    const isLessonSelected = (bid, lid) => draft.has(bid) || draft.has(lid);
    const getBookSelectedLessonCount = (bid) => {
      const lids = bookToLessons[bid] || [];
      if (!lids.length) return draft.has(bid) ? 1 : 0;
      if (draft.has(bid)) return lids.length;
      return lids.filter((id) => draft.has(id)).length;
    };
    const isBookFullySelected = (bid) => {
      const lids = bookToLessons[bid] || [];
      if (draft.has(bid)) return true;
      return lids.length > 0 && lids.every((id) => draft.has(id));
    };

    const toggleBook = (bid) => {
      const lids = bookToLessons[bid] || [];
      const full = isBookFullySelected(bid);
      draft.delete(bid);
      for (const lid of lids) draft.delete(lid);
      if (!full) draft.add(bid);
    };

    const toggleLesson = (bid, lid) => {
      const lids = bookToLessons[bid] || [];
      if (draft.has(bid)) {
        // Expand whole book into individual lessons minus the unchecked one
        draft.delete(bid);
        for (const id of lids) {
          if (id !== lid) draft.add(id);
        }
      } else if (draft.has(lid)) {
        draft.delete(lid);
      } else {
        draft.add(lid);
        // Collapse cleanly back to whole book ID if all lessons in this book are now checked
        if (lids.length > 0 && lids.every((id) => draft.has(id))) {
          for (const id of lids) draft.delete(id);
          draft.add(bid);
        }
      }
    };

    const PICKER_TABS = [
      { id: 'all', label: '🌟 全部年級' },
      { id: 'ty_elem', label: '🌳 國小(20課)' },
      { id: 'ty_jh', label: '🏙️ 國中(18課)' },
      { id: 'ty_hs', label: '🎓 高中(18課)' },
      { id: 'readers', label: '📖 分級讀本(14課)' }
    ];

    const drawPicker = () => {
      const draftArr = Array.from(draft);
      const totalWords = countWordsForBooks(draftArr);

      const topBar = `
        <div class="sticky top-0 z-10 -mx-1 px-1 pb-2.5 mb-3 bg-slate-900/95 border-b border-slate-700 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="text-sm sm:text-base font-black text-white">
                已選 <span class="text-amber-300">${draft.size}</span> 項範圍 · 共 <span class="text-emerald-300">${totalWords}</span> 個單字
              </div>
              <div class="text-[11px] text-slate-400 font-bold">國小、國中、高中皆已依 108 課綱分課！可直接勾選整年級或單獨挑課練習</div>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button id="pickerClearBtn" class="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-slate-300 text-xs font-black cursor-pointer">清空</button>
              <button id="pickerSelectAllBtn" class="px-2.5 py-1.5 rounded-xl bg-sky-500/25 border border-sky-400/60 text-sky-200 text-xs font-black cursor-pointer">全選全部</button>
              <button id="pickerApplyBtn" class="cube-3d px-4 py-1.5 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow-lg">✅ 套用此出題範圍</button>
            </div>
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            ${PICKER_TABS.map((t) => `
              <button data-picker-tab="${t.id}" class="shrink-0 px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer border ${
                activeTab === t.id
                  ? 'bg-sky-400 text-slate-950 border-sky-300'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
              }">${t.label}</button>
            `).join('')}
          </div>
        </div>`;

      const visibleGroups = BOOK_GROUPS.filter((grp) => {
        if (activeTab === 'all') return true;
        if (activeTab === 'readers') return grp.id === 'hess_elem' || grp.id === 'hess_jh';
        return grp.id === activeTab;
      });

      const groupsHtml = visibleGroups.map((grp) => {
        const allInGroup = grp.ids.every((bid) => isBookFullySelected(bid));
        const booksHtml = grp.ids.map((bid) => {
          const meta = books[bid];
          if (!meta) return '';
          const lids = bookToLessons[bid] || [];
          const fullChecked = isBookFullySelected(bid);
          const selCount = getBookSelectedLessonCount(bid);
          const partial = !fullChecked && selCount > 0;
          const bTotal = bookCounts[bid] || 0;

          const lessonChipsHtml = lids.map((lid) => {
            const lmeta = lessonsMap[lid];
            if (!lmeta) return '';
            const lChecked = isLessonSelected(bid, lid);
            const lCnt = lessonCounts[lid] || 0;
            return `
              <label class="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 cursor-pointer transition-all ${
                lChecked
                  ? 'border-amber-400/90 bg-amber-500/15 text-white'
                  : 'border-slate-700/90 bg-slate-900/75 text-slate-300 hover:border-slate-500'
              }">
                <input type="checkbox" data-lesson-cb="${escapeHtml(lid)}" data-lesson-book="${escapeHtml(bid)}" ${lChecked ? 'checked' : ''} class="accent-amber-400 w-3.5 h-3.5 shrink-0 cursor-pointer" />
                <span class="min-w-0 flex-1 text-[11px] font-bold leading-tight truncate">${escapeHtml(lmeta.label)}</span>
                <span class="shrink-0 text-[10px] font-black text-slate-400">${lCnt}字</span>
              </label>`;
          }).join('');

          return `
            <div class="rounded-xl border ${
              fullChecked ? 'border-amber-400/80 bg-amber-950/15' : partial ? 'border-sky-400/70 bg-sky-950/15' : 'border-slate-800 bg-slate-950/80'
            } p-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" data-book-cb="${escapeHtml(bid)}" ${fullChecked ? 'checked' : ''} class="accent-amber-400 w-4 h-4 shrink-0 cursor-pointer" />
                  <span class="text-xs sm:text-sm font-black text-white">${escapeHtml(BOOK_SHORT_NAMES[bid] || meta.label)}</span>
                  <span class="text-[11px] font-bold text-slate-400">${bTotal} 字 · ${lids.length} 課</span>
                </label>
                <span class="text-[10px] font-black px-2 py-0.5 rounded-full ${
                  fullChecked ? 'bg-amber-400/20 text-amber-300' : partial ? 'bg-sky-400/20 text-sky-300' : 'bg-slate-800 text-slate-400'
                }">${fullChecked ? '✓ 全選' : partial ? `已選 ${selCount}/${lids.length} 課` : '未選'}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">${lessonChipsHtml}</div>
            </div>`;
        }).join('');

        return `
          <div class="rounded-2xl border border-slate-700 bg-slate-950/60 p-3 mb-3">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <div class="text-xs sm:text-sm font-black text-white">${escapeHtml(grp.title)}</div>
                <div class="text-[11px] text-slate-400 font-bold">${escapeHtml(grp.subtitle)}</div>
              </div>
              <button data-group-toggle="${escapeHtml(grp.id)}" class="px-2.5 py-1 rounded-lg ${
                allInGroup ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-sky-300 border border-slate-600'
              } text-[11px] font-black cursor-pointer">${allInGroup ? '✓ 已全選本區' : '全選本區'}</button>
            </div>
            <div class="space-y-2.5">${booksHtml}</div>
          </div>`;
      }).join('');

      const customHtml = customLen > 0
        ? `
          <div class="rounded-2xl border border-amber-500/50 bg-amber-950/15 p-3">
            <label class="flex items-center justify-between gap-2 cursor-pointer">
              <div class="flex items-center gap-2">
                <input type="checkbox" data-custom-cb="1" ${draft.has('custom') ? 'checked' : ''} class="accent-amber-400 w-4 h-4 cursor-pointer" />
                <div>
                  <div class="text-xs sm:text-sm font-black text-amber-300">📸 加入「家長拍照匯入習題」一起出題</div>
                  <div class="text-[11px] text-slate-300 font-bold">目前習題庫共有 ${customLen} 個單字，可與任何年級或分課混合練習！</div>
                </div>
              </div>
            </label>
          </div>`
        : '';

      modalBody.innerHTML = topBar + groupsHtml + customHtml;

      modalBody.querySelectorAll('[data-picker-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-picker-tab');
          drawPicker();
        });
      });

      modalBody.querySelectorAll('[data-book-cb]').forEach((cb) => {
        cb.addEventListener('change', () => {
          toggleBook(cb.getAttribute('data-book-cb'));
          drawPicker();
        });
      });

      modalBody.querySelectorAll('[data-lesson-cb]').forEach((cb) => {
        cb.addEventListener('change', () => {
          toggleLesson(cb.getAttribute('data-lesson-book'), cb.getAttribute('data-lesson-cb'));
          drawPicker();
        });
      });

      const customCb = modalBody.querySelector('[data-custom-cb]');
      if (customCb) {
        customCb.addEventListener('change', () => {
          if (customCb.checked) draft.add('custom');
          else draft.delete('custom');
          drawPicker();
        });
      }

      modalBody.querySelectorAll('[data-group-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gid = btn.getAttribute('data-group-toggle');
          const grp = BOOK_GROUPS.find((g) => g.id === gid);
          if (!grp) return;
          const allSelected = grp.ids.every((bid) => isBookFullySelected(bid));
          for (const bid of grp.ids) {
            const lids = bookToLessons[bid] || [];
            draft.delete(bid);
            for (const lid of lids) draft.delete(lid);
            if (!allSelected) draft.add(bid);
          }
          drawPicker();
        });
      });

      $('pickerClearBtn').addEventListener('click', () => {
        draft.clear();
        drawPicker();
      });

      $('pickerSelectAllBtn').addEventListener('click', () => {
        draft.clear();
        for (const id of Object.keys(books)) draft.add(id);
        if (customLen > 0) draft.add('custom');
        drawPicker();
      });

      $('pickerApplyBtn').addEventListener('click', () => {
        if (draft.size === 0) {
          showFeedback(false, '請至少勾選 1 個年級或分課喔！');
          return;
        }
        applySelectedBooks(Array.from(draft));
        modalOverlay.classList.add('hidden');
        showFeedback(true, `✅ 已套用出題範圍：共 ${countWordsForBooks(selectedBooks)} 個單字！`);
      });
    };

    drawPicker();
  }

  if (openBookPickerBtn) {
    openBookPickerBtn.addEventListener('click', () => {
      openModal('☑️ 複選 108 課綱年級與分課（國小／國中／高中）', renderBookPickerModal);
    });
  }

  // ---------- Lesson Scene Context Memory System (8 3D Voxel Scenes) ----------
  const openScenePickerBtn = $('openScenePickerBtn');
  let selectedScene = (save.selectedScene && (save.selectedScene === 'auto' || (window.getSceneById && window.getSceneById(save.selectedScene))))
    ? save.selectedScene
    : 'auto';

  function getActiveBookWords() {
    const bank = window.CUBE_VOCAB_BANK || [];
    const custom = save.customWords || [];
    const set = new Set(selectedBooks || []);
    const out = [];
    const seen = new Set();
    if (set.has('custom')) {
      for (const c of custom) {
        const k = c.w.toLowerCase();
        if (!seen.has(k)) { seen.add(k); out.push(c); }
      }
    }
    for (const item of bank) {
      if (matchesScopeSet(item, set)) {
        const k = item.w.toLowerCase();
        if (!seen.has(k)) { seen.add(k); out.push(item); }
      }
    }
    return out;
  }

  function updateSceneButton() {
    if (!openScenePickerBtn) return;
    if (selectedScene === 'auto') {
      openScenePickerBtn.textContent = '🗺️ 自動場景';
      openScenePickerBtn.className = 'cube-3d shrink-0 px-2 py-1 rounded-lg bg-emerald-400 border-b-2 border-emerald-600 text-slate-950 text-[11px] sm:text-xs font-black cursor-pointer whitespace-nowrap';
    } else {
      const sc = window.getSceneById ? window.getSceneById(selectedScene) : null;
      openScenePickerBtn.textContent = sc ? `${sc.icon} ${sc.name.slice(0, 4)}` : '🗺️ 課程場景';
      openScenePickerBtn.className = 'cube-3d shrink-0 px-2 py-1 rounded-lg bg-amber-400 border-b-2 border-amber-600 text-slate-950 text-[11px] sm:text-xs font-black cursor-pointer whitespace-nowrap';
    }
  }

  function applySelectedScene(sceneId) {
    selectedScene = sceneId || 'auto';
    save.selectedScene = selectedScene;
    persistSave();
    updateSceneButton();
    if (selectedScene !== 'auto') {
      engine.setScene(selectedScene, true);
    } else if (selectedWorld === 'custom') {
      engine.setScene('custom', true);
    } else {
      const activeWords = getActiveBookWords();
      const previewSid = activeWords.length && window.resolveSceneForWord
        ? window.resolveSceneForWord(activeWords[0])
        : 'campus';
      engine.setScene(previewSid, true);
    }
  }

  function renderScenePickerModal() {
    const coreScenes = window.CUBEVOCAB_CORE_SCENES || [];
    const bank = window.CUBE_VOCAB_BANK || [];
    const activeWords = getActiveBookWords();
    const resolveScene = (item) => (window.resolveSceneForWord ? window.resolveSceneForWord(item) : (item.scene || 'campus'));

    const autoSelected = selectedScene === 'auto';
    const autoCardHtml = `
      <button data-pick-scene="auto" class="w-full text-left rounded-2xl border-2 ${
        autoSelected
          ? 'border-amber-400 bg-emerald-500/20 shadow-[0_0_16px_rgba(250,204,21,0.25)]'
          : 'border-slate-700 bg-slate-950/80 hover:border-emerald-400/60'
      } p-3 mb-3 cursor-pointer transition-all">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm sm:text-base font-black text-white">🎲 依課程自動分組切換 3D 場景（推薦）</div>
            <div class="text-xs text-slate-300 font-bold mt-0.5">
              每一關自動把同課程主題的單字歸納在同一場景（例如全關在「校園教室」或「動物園區」），透過情境視覺喚起課文記憶！
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-xl ${autoSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-emerald-300 border border-emerald-500/40'} text-xs font-black shrink-0">
            ${autoSelected ? '⭐ 使用中' : '點此啟用'}
          </span>
        </div>
      </button>`;

    const cardsHtml = coreScenes.map((sc) => {
      const isSelected = selectedScene === sc.id;
      const inScopeCount = activeWords.filter((w) => resolveScene(w) === sc.id).length;
      const totalCount = bank.filter((w) => resolveScene(w) === sc.id).length;
      const sampleWords = (inScopeCount >= 3 ? activeWords : bank)
        .filter((w) => resolveScene(w) === sc.id)
        .slice(0, 5)
        .map((w) => w.w)
        .join(', ');

      return `
        <button data-pick-scene="${escapeHtml(sc.id)}" class="text-left rounded-2xl border-2 bg-gradient-to-br ${sc.cardGradient} ${
          isSelected ? 'ring-2 ring-amber-400 border-amber-400 shadow-[0_0_16px_rgba(250,204,21,0.3)]' : ''
        } p-3 flex flex-col justify-between gap-2 cursor-pointer transition-all">
          <div>
            <div class="flex items-center justify-between gap-1.5 mb-1">
              <div class="text-sm sm:text-base font-black text-white">${sc.icon} ${escapeHtml(sc.name)}</div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${
                isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-950/75 text-sky-200'
              }">${isSelected ? '⭐ 選中' : `目前範圍 ${inScopeCount} 字`}</span>
            </div>
            <div class="text-[11px] font-black text-amber-200/95 mb-1">${escapeHtml(sc.subtitle)}</div>
            <div class="text-[11px] text-slate-200 font-bold leading-snug">${escapeHtml(sc.memoryCue)}</div>
          </div>
          <div class="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1 text-[10px] text-slate-300 font-bold">
            <span class="truncate">例：${escapeHtml(sampleWords)}</span>
            <span class="shrink-0 text-sky-300">全庫 ${totalCount} 字</span>
          </div>
        </button>`;
    }).join('');

    modalBody.innerHTML = `
      <div class="text-xs text-slate-300 font-bold mb-2.5">
        💡 選擇任一課程場景後，背景 3D 場景會立刻即時預覽切換；若該場景在您勾選的冊別字數不足 4 字，系統會自動補齊同場景單字，保證隨時能開玩！
      </div>
      ${autoCardHtml}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardsHtml}</div>`;

    modalBody.querySelectorAll('[data-pick-scene]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-pick-scene');
        applySelectedScene(sid);
        modalOverlay.classList.add('hidden');
        if (sid === 'auto') {
          showFeedback(true, '🎲 已切換為「自動課程場景分組」：每關自動歸納同主題 3D 場景！');
        } else {
          const sc = window.getSceneById ? window.getSceneById(sid) : null;
          showFeedback(true, sc ? `${sc.icon} 已切換場景：${sc.name} — ${sc.memoryCue}` : '✅ 已切換課程場景！');
        }
      });
    });
  }

  if (openScenePickerBtn) {
    openScenePickerBtn.addEventListener('click', () => {
      openModal('🗺️ 選擇課程主題 3D 場景（情境記憶法）', renderScenePickerModal);
    });
  }

  updateScopeSummary();
  applySelectedScene(selectedScene);

  document.querySelectorAll('[data-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const worldId = btn.getAttribute('data-world');
      if (worldId === 'custom') {
        if (save.customWords && save.customWords.length) {
          selectWorldCard('custom');
        }
        openModal('👨‍👩‍👧 家長專區：拍照匯入習題出題', renderParentModal);
        return;
      }
      selectWorldCard(worldId);
    });
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.getAttribute('data-mode');
      document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('data-selected', b === btn ? 'true' : 'false'));
      updateLobbyStats();
    });
  });

  async function toggleLandscapeFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (arenaStage.requestFullscreen) await arenaStage.requestFullscreen();
        else if (arenaStage.webkitRequestFullscreen) arenaStage.webkitRequestFullscreen();
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape').catch(() => {});
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
    setTimeout(() => engine.resize(), 120);
  }
  $('fullscreenBtn').addEventListener('click', toggleLandscapeFullscreen);
  $('lobbyFullscreenBtn').addEventListener('click', toggleLandscapeFullscreen);
  $('tipLandscapeBtn').addEventListener('click', toggleLandscapeFullscreen);
  $('dismissRotateTipBtn').addEventListener('click', () => document.body.classList.add('dismiss-rotate-tip'));

  function applyDualHandMode() {
    engine.setTouchControlsActive(dualHandEnabled);
    dualHandPrefToggle.checked = dualHandEnabled;
    touchToggleBtn.classList.toggle('bg-sky-500/40', dualHandEnabled);
    if (engine.running) dualTouchOverlay.classList.toggle('hidden', !dualHandEnabled);
  }

  dualHandPrefToggle.addEventListener('change', () => {
    dualHandEnabled = dualHandPrefToggle.checked;
    applyDualHandMode();
  });

  touchToggleBtn.addEventListener('click', () => {
    dualHandEnabled = !dualHandEnabled;
    applyDualHandMode();
    showFeedback(true, dualHandEnabled ? '🕹️ 已顯示雙手搖桿鍵' : '🖱️ 已隱藏雙手搖桿鍵');
  });

  // Left-Hand Non-Blocking Joystick Disc
  let joyTouchId = null;
  let joyMouseDown = false;
  const maxJoyR = 40;

  function updateJoystickFromPoint(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    let dx = clientX - (rect.left + rect.width * 0.5);
    let dy = clientY - (rect.top + rect.height * 0.5);
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyR && dist > 0) {
      dx = (dx / dist) * maxJoyR;
      dy = (dy / dist) * maxJoyR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.setJoystick(dx / maxJoyR, -dy / maxJoyR);
  }

  function resetJoystick() {
    joyTouchId = null;
    joyMouseDown = false;
    joyKnob.style.transform = 'translate(0px, 0px)';
    engine.setJoystick(0, 0);
  }

  joyBase.addEventListener('touchstart', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (joyTouchId === null && e.changedTouches[0]) {
      joyTouchId = e.changedTouches[0].identifier;
      updateJoystickFromPoint(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
  }, { passive: false });

  joyBase.addEventListener('touchmove', (e) => {
    e.preventDefault(); e.stopPropagation();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyTouchId) {
        updateJoystickFromPoint(t.clientX, t.clientY);
        break;
      }
    }
  }, { passive: false });

  const endJoyTouch = (e) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyTouchId) { resetJoystick(); break; }
    }
  };
  joyBase.addEventListener('touchend', endJoyTouch, { passive: true });
  joyBase.addEventListener('touchcancel', endJoyTouch, { passive: true });

  joyBase.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation();
    joyMouseDown = true;
    updateJoystickFromPoint(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => { if (joyMouseDown) updateJoystickFromPoint(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (joyMouseDown) resetJoystick(); });

  // Right-Hand FIRE / SLASH Button with Move-Camera-While-Shooting
  let fireTouchId = null;
  let fireLastX = 0;
  let fireLastY = 0;

  function stopFire() {
    fireTouchId = null;
    touchFireBtn.classList.remove('pressed');
    engine.setTriggerHeld(false);
  }

  touchFireBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (fireTouchId === null && e.changedTouches[0]) {
      fireTouchId = e.changedTouches[0].identifier;
      fireLastX = e.changedTouches[0].clientX;
      fireLastY = e.changedTouches[0].clientY;
    }
    touchFireBtn.classList.add('pressed');
    engine.setTriggerHeld(true);
  }, { passive: false });

  touchFireBtn.addEventListener('touchmove', (e) => {
    e.preventDefault(); e.stopPropagation();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === fireTouchId) {
        engine.addLookDelta(t.clientX - fireLastX, t.clientY - fireLastY);
        fireLastX = t.clientX;
        fireLastY = t.clientY;
        break;
      }
    }
  }, { passive: false });

  touchFireBtn.addEventListener('touchend', (e) => {
    e.stopPropagation();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === fireTouchId) { stopFire(); break; }
    }
  }, { passive: true });
  touchFireBtn.addEventListener('touchcancel', stopFire, { passive: true });

  touchFireBtn.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation();
    touchFireBtn.classList.add('pressed');
    engine.setTriggerHeld(true);
  });
  window.addEventListener('mouseup', () => { if (engine.triggerHeld) stopFire(); });

  function bindTouchBtn(el, fn) {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('pressed'); fn(); }, { passive: false });
    el.addEventListener('touchend', () => el.classList.remove('pressed'), { passive: true });
    el.addEventListener('touchcancel', () => el.classList.remove('pressed'), { passive: true });
    el.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  }
  bindTouchBtn(touchJumpBtn, () => engine.jump());
  bindTouchBtn(touchAdsBtn, () => engine.toggleAiming());
  turnLeftBtn.addEventListener('click', () => engine.nudgeCameraTowardBots(-1));
  turnRightBtn.addEventListener('click', () => engine.nudgeCameraTowardBots(1));

  function launchStage(stageNum, overrideMode) {
    if (window.CubePlaytimeGuard) {
      const ptStatus = window.CubePlaytimeGuard.getStatus();
      if (ptStatus.blockedReason) {
        syncPlaytimeUI(ptStatus);
        return;
      }
    }
    const mode = overrideMode || selectedMode;
    const poolCount = countWordsForBooks(selectedBooks);
    if (mode !== 'mistakes' && poolCount === 0) {
      if (selectedBooks.length === 1 && selectedBooks[0] === 'custom') {
        openModal('👨‍👩‍👧 家長專區：拍照匯入習題出題', renderParentModal);
        showFeedback(false, '📸 請先拍照或匯入習題單字再開始挑戰喔！');
      } else {
        openModal('☑️ 複選單字範圍（108 課綱年級 ＋ 分級讀本）', renderBookPickerModal);
        showFeedback(false, '請至少勾選 1 個年級或讀本分級喔！');
      }
      return;
    }
    let drillWords = [];
    if (mode === 'mistakes') {
      drillWords = window.CubeEbbinghaus.getDrillWords(save, drillIncludeScheduled);
      if (!drillWords.length) {
        showFeedback(true, '🎉 目前沒有待複習的艾賓浩斯錯題！直接開始看中文射英文！');
        selectedMode = 'arena';
      }
    }
    lobbyOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    modalOverlay.classList.add('hidden');
    turnLeftBtn.classList.add('hidden');
    turnRightBtn.classList.add('hidden');

    hudBar.classList.remove('hidden');
    promptBanner.classList.remove('hidden');
    weaponHotbar.classList.remove('hidden');
    syncVoiceShootBtn(mode);
    syncClozeStyleBtn(mode, engine.getClozeStyle && engine.getClozeStyle());
    syncClozeZhBtn(mode, engine.getClozeZhEnabled && engine.getClozeZhEnabled());
    syncEquippedSlots();
    applyDualHandMode();
    if (dualHandEnabled) dualTouchOverlay.classList.remove('hidden');

    engine.unlockAudio();
    engine.resize();
    const wordsPerStage = (mode === 'mistakes' && drillWords.length)
      ? Math.min(10, Math.max(drillWords.length, 3))
      : poolCount < 10
        ? Math.max(poolCount, 3)
        : 10;
    engine.startStage({
      grade: selectedWorld,
      books: selectedBooks.slice(),
      scene: selectedScene,
      topic: 'all',
      mode: selectedMode,
      autoSpeak: true,
      stageNumber: stageNum || save.stageNumber,
      wordsPerStage
    });
    if (engine.activeScene) {
      showFeedback(true, `${engine.activeScene.icon} 本關課程場景：${engine.activeScene.name} — ${engine.activeScene.memoryCue}`);
    }
  }

  function returnToLobby() {
    resetJoystick();
    stopFire();
    engine.stopGame();
    [hudBar, promptBanner, weaponHotbar, dualTouchOverlay, pauseOverlay, victoryOverlay, countdownOverlay, turnLeftBtn, turnRightBtn].forEach((el) => el.classList.add('hidden'));
    lobbyOverlay.classList.remove('hidden');
    updateLobbyStats();
    syncEquippedSlots();
  }

  function launchIslandLesson(lessonId) {
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    if (!lessonId || !lessonsMap[lessonId]) return;
    activeIslandLessonId = lessonId;
    applySelectedBooks([lessonId]);
    applySelectedScene('auto');
    if (selectedMode === 'endless' || selectedMode === 'mistakes') {
      selectedMode = 'arena';
      document.querySelectorAll('[data-mode]').forEach((b) => {
        b.setAttribute('data-selected', b.getAttribute('data-mode') === 'arena' ? 'true' : 'false');
      });
    }
    launchStage(save.stageNumber, selectedMode);
  }

  function renderIslandMapModal(initialIslandId) {
    const islandApi = window.CubeVocabIslands;
    if (!islandApi) return;
    const bank = window.CUBE_VOCAB_BANK || [];
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    const lessonCounts = Object.create(null);
    for (const item of bank) {
      if (item.lesson) lessonCounts[item.lesson] = (lessonCounts[item.lesson] || 0) + 1;
    }

    let currentIslandId = initialIslandId || islandApi.getIslandIdForWorld(selectedWorld);
    if (!islandApi.ISLANDS.some((i) => i.id === currentIslandId)) currentIslandId = 'elem';
    let focusedLessonId = null;

    const drawIsland = () => {
      const adv = islandApi.getTotalAdventureStats(save);
      const st = islandApi.getIslandStats(save, currentIslandId);
      const isl = st.island;
      const allLids = islandApi.getIslandLessonIds(currentIslandId);
      if (!focusedLessonId || !allLids.includes(focusedLessonId)) {
        focusedLessonId = st.nextLessonId || allLids[0] || null;
      }

      const tabsHtml = islandApi.ISLANDS.map((tabIsl) => {
        const tst = islandApi.getIslandStats(save, tabIsl.id);
        const active = tabIsl.id === currentIslandId;
        return `
          <button data-island-tab="${escapeHtml(tabIsl.id)}" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border-2 transition-all flex items-center gap-1.5 ${
            active
              ? 'bg-amber-400 text-slate-950 border-white shadow-lg'
              : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:border-slate-500'
          }">
            <span>${escapeHtml(tabIsl.shortName)}</span>
            <span class="px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-950/70 text-amber-300'}">${tst.cleared}/${tst.total}</span>
          </button>`;
      }).join('');

      const nextMeta = st.nextLessonId ? lessonsMap[st.nextLessonId] : null;
      const earnedInIsland = st.zones.filter((z) => z.completed).map((z) => z.zone.badge);
      if (st.completed) earnedInIsland.push(isl.badgeName);

      const heroHtml = `
        <div class="rounded-2xl bg-gradient-to-r ${escapeHtml(isl.gradient)} border-2 ${escapeHtml(isl.borderClass)} p-3.5 mb-3 shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2.5">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-2xl">${isl.icon}</span>
                <h3 class="text-base sm:text-xl font-black text-white drop-shadow">${escapeHtml(isl.name)}</h3>
                <span class="px-2 py-0.5 rounded-full bg-slate-950/45 text-amber-300 text-xs font-black">⭐ ${st.stars}/${st.maxStars}</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-950/45 text-white text-xs font-black">🚩 ${st.cleared}/${st.total} 課 (${st.pct}%)</span>
              </div>
              <p class="text-xs text-white/90 font-bold mt-1">${escapeHtml(isl.motto)}</p>
              <div class="w-full h-2 rounded-full bg-slate-950/50 overflow-hidden mt-2">
                <div class="h-full bg-gradient-to-r from-amber-300 via-yellow-300 to-lime-300 transition-all duration-300" style="width:${Math.max(4, st.pct)}%"></div>
              </div>
              ${earnedInIsland.length ? `
                <div class="flex flex-wrap items-center gap-1 mt-2">
                  ${earnedInIsland.map((b) => `<span class="px-2 py-0.5 rounded-full bg-amber-300/25 border border-amber-200/70 text-amber-100 text-[10px] font-black">${escapeHtml(b)}</span>`).join('')}
                </div>` : ''}
            </div>
            ${nextMeta ? `
              <button id="islandQuickPlayBtn" data-launch-lesson="${escapeHtml(st.nextLessonId)}" class="cube-3d shrink-0 px-3.5 py-2.5 rounded-2xl bg-gradient-to-b from-lime-300 to-emerald-400 border-b-4 border-emerald-700 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg">
                🚩 挑戰下一關：${escapeHtml(nextMeta.shortLabel)}
              </button>` : ''}
          </div>
        </div>`;

      const zonesHtml = st.zones.map((zs) => {
        const z = zs.zone;
        const nodesHtml = zs.lessonIds.map((lid, idx) => {
          const lm = lessonsMap[lid];
          if (!lm) return '';
          const prog = islandApi.getLessonProgress(save, lid);
          const isNext = lid === st.nextLessonId;
          const isFocused = lid === focusedLessonId;
          const isBossNode = idx === zs.lessonIds.length - 1;
          const sc = window.getSceneById ? window.getSceneById(lm.scene) : null;
          const cnt = lessonCounts[lid] || 0;
          const starsTxt = '⭐'.repeat(prog.stars) + '☆'.repeat(3 - prog.stars);
          const shortTopic = lm.label.replace(/^L\d+\s*/, '');

          return `
            <div class="flex items-stretch gap-1.5 min-w-0">
              <div data-island-node="${escapeHtml(lid)}" class="flex-1 min-w-0 rounded-2xl border-2 p-2.5 cursor-pointer transition-all relative ${
                isFocused
                  ? 'border-amber-300 bg-amber-500/20 shadow-[0_0_16px_rgba(250,204,21,0.35)] scale-[1.01]'
                  : prog.stars > 0
                    ? 'border-emerald-400/70 bg-emerald-950/35 hover:border-emerald-300'
                    : isNext
                      ? 'border-sky-400 bg-sky-950/40 hover:border-sky-300'
                      : 'border-slate-700 bg-slate-950/80 hover:border-slate-500'
              }">
                <div class="flex items-center justify-between gap-1 mb-1">
                  <span class="px-1.5 py-0.5 rounded-lg text-[10px] font-black ${
                    isBossNode
                      ? 'bg-rose-500/30 border border-rose-400/60 text-rose-200'
                      : prog.stars > 0
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'bg-slate-800 text-sky-200'
                  }">${isBossNode ? `👑 L${lm.num} 區段王關` : `L${lm.num}`}</span>
                  <div class="flex items-center gap-1">
                    ${isNext ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black animate-pulse">🚩推薦</span>' : ''}
                    <span class="text-sm" title="${sc ? escapeHtml(sc.name) : ''}">${sc ? sc.icon : '🏫'}</span>
                  </div>
                </div>
                <div class="text-xs font-black text-white leading-snug truncate" title="${escapeHtml(lm.label)}">${escapeHtml(shortTopic)}</div>
                <div class="mt-1.5 flex items-center justify-between gap-1">
                  <span class="text-xs tracking-tight ${prog.stars > 0 ? 'text-amber-300' : 'text-slate-600'}">${starsTxt}</span>
                  <div class="flex items-center gap-1">
                    <span class="text-[10px] font-bold text-slate-400">${cnt}字</span>
                    <button type="button" data-launch-lesson="${escapeHtml(lid)}" class="cube-3d px-2 py-0.5 rounded-lg bg-lime-400 border-b-2 border-emerald-700 text-slate-950 text-[10px] font-black cursor-pointer" title="直接進入本課 3D 闖關">▶</button>
                  </div>
                </div>
              </div>
              ${idx < zs.lessonIds.length - 1 ? `<div class="hidden sm:flex items-center text-xs font-black ${prog.stars > 0 ? 'text-amber-300' : 'text-slate-600'} select-none">➔</div>` : ''}
            </div>`;
        }).join('');

        return `
          <div class="rounded-2xl border ${zs.completed ? 'border-amber-400/75 bg-amber-950/15' : 'border-slate-700/90 bg-slate-950/65'} p-3 mb-3">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div class="flex items-center gap-2">
                <span class="text-xl">${z.icon}</span>
                <div>
                  <div class="text-xs sm:text-sm font-black text-white">${escapeHtml(z.title)}</div>
                  <div class="text-[10px] text-slate-400 font-bold">全課皆可自由挑戰 · 全部通關解鎖「${escapeHtml(z.badge)}」(+80 積分)</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${zs.completed ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'}">
                  ${zs.completed ? `✓ ${z.badge}` : `${zs.cleared}/${zs.total} 課 · ⭐${zs.stars}/${zs.maxStars}`}
                </span>
              </div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-2">${nodesHtml}</div>
          </div>`;
      }).join('');

      const parentPortalHtml = currentIslandId === 'bonus'
        ? `
          <div class="rounded-2xl border-2 border-amber-400/70 bg-gradient-to-r from-amber-950/45 to-orange-950/45 p-3 mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="text-sm font-black text-amber-300">📸 家長習題特訓島（目前 ${(save.customWords || []).length} 個自訂單字／片語）</div>
              <div class="text-xs text-slate-300 font-bold">拍課本或複選多張考卷照片，立刻變成專屬 3D 射擊考前衝刺關！</div>
            </div>
            <button id="islandOpenParentBtn" class="cube-3d px-3.5 py-2 rounded-xl bg-amber-400 border-b-4 border-amber-600 text-slate-950 text-xs font-black cursor-pointer">📸 前往拍照／管理習題</button>
          </div>`
        : '';

      const fMeta = focusedLessonId ? lessonsMap[focusedLessonId] : null;
      const fProg = focusedLessonId ? islandApi.getLessonProgress(save, focusedLessonId) : null;
      const fScene = fMeta && window.getSceneById ? window.getSceneById(fMeta.scene) : null;
      const fCount = focusedLessonId ? (lessonCounts[focusedLessonId] || 0) : 0;

      const footerBarHtml = fMeta ? `
        <div class="sticky bottom-0 z-20 -mx-3 sm:-mx-4 -mb-3 sm:-mb-4 px-3 sm:px-4 py-2.5 mt-2 bg-slate-950 border-t-2 border-amber-400/80 shadow-2xl flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0 flex items-center gap-2">
            <span class="text-2xl shrink-0">${fScene ? fScene.icon : '🏝️'}</span>
            <div class="min-w-0">
              <div class="text-xs sm:text-sm font-black text-white truncate">
                ${escapeHtml(fMeta.shortLabel)}
                <span class="ml-1 text-amber-300">${'⭐'.repeat(fProg.stars) + '☆'.repeat(3 - fProg.stars)}</span>
              </div>
              <div class="text-[11px] text-sky-200 font-bold truncate">
                ${fCount} 個單字 · 場景：${fScene ? escapeHtml(fScene.name) : '自動'} ${fProg.clears > 0 ? `· 最高命中 ${fProg.bestAcc}%` : '· 首通 +25 積分'}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button id="islandPreviewWordsBtn" class="cube-3d px-2.5 py-2 rounded-xl bg-sky-500 border-b-4 border-sky-700 text-slate-950 text-xs font-black cursor-pointer">📖 預覽單字</button>
            <button id="islandLaunchFocusedBtn" data-launch-lesson="${escapeHtml(focusedLessonId)}" class="cube-3d px-4 py-2 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow-lg">🚀 出發挑戰這課！</button>
          </div>
        </div>` : '';

      modalBody.innerHTML = `
        <div class="sticky top-0 z-20 -mx-3 sm:-mx-4 -mt-3 sm:-mt-4 px-3 sm:px-4 pt-3 pb-2.5 mb-3 bg-slate-900 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">${tabsHtml}</div>
          <div class="flex items-center gap-1.5 text-xs font-black shrink-0">
            <span class="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-400/60 text-amber-300">⭐ 總星數 ${adv.totalStars}/${adv.maxStars}</span>
            <span class="px-2 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300">🏅 ${adv.earnedBadges.length} 徽章</span>
          </div>
        </div>
        ${heroHtml}
        ${zonesHtml}
        ${parentPortalHtml}
        ${footerBarHtml}`;

      modalBody.querySelectorAll('[data-island-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentIslandId = btn.getAttribute('data-island-tab');
          focusedLessonId = null;
          modalBody.scrollTop = 0;
          drawIsland();
        });
      });

      modalBody.querySelectorAll('[data-island-node]').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target && e.target.closest && e.target.closest('[data-launch-lesson]')) return;
          focusedLessonId = card.getAttribute('data-island-node');
          drawIsland();
        });
      });

      modalBody.querySelectorAll('[data-launch-lesson]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const lid = btn.getAttribute('data-launch-lesson');
          if (lid) launchIslandLesson(lid);
        });
      });

      if ($('islandPreviewWordsBtn') && fMeta) {
        $('islandPreviewWordsBtn').addEventListener('click', () => {
          openModal(`📖 預覽單字：${fMeta.shortLabel}`, () => renderDexModal(fMeta.grade, '', fMeta.book, 'all', fMeta.id));
        });
      }

      if ($('islandOpenParentBtn')) {
        $('islandOpenParentBtn').addEventListener('click', () => {
          openModal('👨‍👩‍👧 家長專區：拍照匯入習題出題', renderParentModal);
        });
      }
    };

    drawIsland();
  }

  function openIslandMap(islandId) {
    openModal('🏝️ 108 課綱闖關島冒險地圖（全課皆可點・集星拿徽章）', () => renderIslandMapModal(islandId));
  }

  function renderLeaderboardModal(initialTab = 'hall', initialGrade = 'all') {
    const lb = window.CubeVocabLeaderboard;
    if (!lb) return;
    let activeTab = initialTab;
    let gradeFilter = initialGrade;

    const GRADE_LABELS = {
      all: '🌟 全部',
      elem: '🌳 國小',
      jh: '🏙️ 國中',
      hs: '🎓 高中',
      custom: '📸 家長習題'
    };

    const gradePillHtml = (g) => {
      if (g === 'hs') return '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[10px] font-black">高中</span>';
      if (g === 'jh') return '<span class="px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-300 text-[10px] font-black">國中</span>';
      if (g === 'custom') return '<span class="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 text-[10px] font-black">習題</span>';
      return '<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[10px] font-black">國小</span>';
    };

    const medalIcon = (idx) => (idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`);
    const formatDate = (ts) => {
      try {
        const d = new Date(ts);
        return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      } catch (_) {
        return '';
      }
    };

    const drawBoard = () => {
      const stats = lb.getStats();
      const hall = lb.getHallOfFame(gradeFilter);
      const runs = lb.getTopRuns(gradeFilter);

      const tabsHtml = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-1.5">
            <button data-lb-tab="hall" class="px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border-2 ${
              activeTab === 'hall' ? 'bg-amber-400 text-slate-950 border-white' : 'bg-slate-800 text-slate-200 border-slate-700'
            }">🏆 累積總積分榜（名人堂）</button>
            <button data-lb-tab="runs" class="px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border-2 ${
              activeTab === 'runs' ? 'bg-sky-400 text-slate-950 border-white' : 'bg-slate-800 text-slate-200 border-slate-700'
            }">⚡ 單局最高分榜</button>
          </div>
          <div class="flex items-center gap-1.5 text-xs font-black">
            <span class="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-400/60 text-amber-300">👥 ${stats.totalPlayers} 位玩家</span>
            <span class="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-200">🎮 ${stats.totalRuns} 場紀錄</span>
            ${stats.totalRuns > 0 ? '<button id="lbClearAllBtn" type="button" class="px-2.5 py-1 rounded-xl bg-slate-800 border border-rose-500/60 text-rose-300 text-xs font-black cursor-pointer">🗑️ 清空</button>' : ''}
          </div>
        </div>`;

      const filtersHtml = `
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 mb-3">
          ${Object.entries(GRADE_LABELS).map(([gid, label]) => `
            <button data-lb-grade="${gid}" class="shrink-0 px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer border ${
              gradeFilter === gid
                ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
            }">${label}</button>
          `).join('')}
        </div>`;

      let rowsHtml = '';
      if (activeTab === 'hall') {
        rowsHtml = hall.length
          ? `<div class="space-y-2">
              ${hall.map((p, idx) => `
                <div class="rounded-2xl border-2 px-3 py-2.5 flex items-center justify-between gap-2 ${
                  idx === 0 ? 'border-amber-400 bg-amber-500/15' : idx === 1 ? 'border-slate-400/80 bg-slate-800/70' : idx === 2 ? 'border-orange-400/70 bg-orange-950/30' : 'border-slate-800 bg-slate-950/80'
                }">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-8 text-center text-base sm:text-lg font-black shrink-0 ${idx < 3 ? '' : 'text-slate-400 text-xs'}">${medalIcon(idx)}</span>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-sm sm:text-base font-black text-white truncate">${escapeHtml(p.nick)}</span>
                        ${gradePillHtml(p.lastGrade)}
                      </div>
                      <div class="text-[11px] text-slate-300 font-bold">
                        累積 ${p.games} 場 · ⭐ ${p.totalStars} 顆星 · 最高命中 ${p.bestAcc}%${p.bestEndlessWave > 0 ? ` · 🔥 無盡 ${p.bestEndlessWave} 波` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <div class="text-right">
                      <div class="text-sm sm:text-base font-black text-amber-300">🏆 ${p.totalPoints.toLocaleString()}</div>
                      <div class="text-[10px] text-slate-400 font-bold">累積積分</div>
                    </div>
                    <button type="button" data-lb-del-player="${escapeAttr(p.nick)}" class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 text-rose-300 text-xs font-black cursor-pointer" title="移除此玩家紀錄">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>`
          : `<div class="rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-6 text-center">
              <div class="text-3xl mb-1.5">🏆</div>
              <div class="text-sm font-black text-white">目前還沒有排行榜紀錄喔！</div>
              <div class="text-xs text-slate-400 font-bold mt-1">打完任一關卡後，在結算畫面輸入暱稱點「🏆 登錄上榜」就能搶下第一名！</div>
            </div>`;
      } else {
        rowsHtml = runs.length
          ? `<div class="space-y-2">
              ${runs.map((r, idx) => `
                <div class="rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 ${
                  idx < 3 ? 'border-sky-400/70 bg-sky-950/25' : 'border-slate-800 bg-slate-950/80'
                }">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-8 text-center text-sm sm:text-base font-black shrink-0 ${idx < 3 ? '' : 'text-slate-400 text-xs'}">${medalIcon(idx)}</span>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs sm:text-sm font-black text-white truncate">${escapeHtml(r.nick)}</span>
                        ${gradePillHtml(r.grade)}
                        <span class="px-1.5 py-0.5 rounded bg-slate-800 text-sky-200 text-[10px] font-bold truncate">${escapeHtml(r.stageLabel)}</span>
                      </div>
                      <div class="text-[11px] text-slate-400 font-bold">
                        ${r.isEndless ? `🔥 撐過 ${r.wavesCleared} 波` : `${'⭐'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`} · 命中 ${r.accuracy}% · 連擊 ${r.maxCombo} · ${formatDate(r.ts)}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-sm font-black text-amber-300">🏆 +${r.points.toLocaleString()}</span>
                    <button type="button" data-lb-del-run="${escapeAttr(r.id)}" class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 text-rose-300 text-xs font-black cursor-pointer" title="刪除本筆戰績">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>`
          : `<div class="rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-6 text-center text-xs text-slate-400 font-bold">此分類目前尚無單局戰績紀錄。</div>`;
      }

      const privacyBanner = `
        <div class="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-3 py-2 mb-3 text-[11px] text-emerald-200 font-bold">
          🛡️ <strong>100% 純本機離線排行榜</strong>：所有暱稱與積分只保存在這台裝置中，絕不上傳雲端、無須註冊帳號！適合家庭多人或教室平板同樂。
        </div>`;

      modalBody.innerHTML = privacyBanner + tabsHtml + filtersHtml + rowsHtml;

      modalBody.querySelectorAll('[data-lb-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-lb-tab');
          drawBoard();
        });
      });
      modalBody.querySelectorAll('[data-lb-grade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gradeFilter = btn.getAttribute('data-lb-grade');
          drawBoard();
        });
      });
      modalBody.querySelectorAll('[data-lb-del-player]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lb.deletePlayer(btn.getAttribute('data-lb-del-player'));
          drawBoard();
        });
      });
      modalBody.querySelectorAll('[data-lb-del-run]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lb.deleteRun(btn.getAttribute('data-lb-del-run'));
          drawBoard();
        });
      });
      const clearBtn = $('lbClearAllBtn');
      if (clearBtn) {
        let armed = false;
        clearBtn.addEventListener('click', () => {
          if (!armed) {
            armed = true;
            clearBtn.textContent = '⚠️ 再點確認清空';
            return;
          }
          lb.clearAll();
          drawBoard();
        });
      }
    };

    drawBoard();
  }

  function openLeaderboardModal(tab = 'hall') {
    openModal('🏆 本機積分排行榜（100% 離線・結束選填暱稱）', () => renderLeaderboardModal(tab, 'all'));
  }

  function submitVictoryNickname() {
    const lb = window.CubeVocabLeaderboard;
    const nickInput = $('victoryNickInput');
    const rankForm = $('victoryRankForm');
    const rankStatus = $('victoryRankStatus');
    if (!lb || !pendingLeaderboardRun || !nickInput || !rankForm || !rankStatus) return;

    const cleanNick = lb.sanitizeNickname(nickInput.value);
    if (!cleanNick) {
      rankStatus.className = 'mt-1.5 text-xs font-black text-amber-300';
      rankStatus.textContent = '💡 請輸入暱稱再按登錄（不想登錄可直接點下方按鈕繼續玩！）';
      rankStatus.classList.remove('hidden');
      nickInput.focus();
      return;
    }

    const res = lb.recordRun(Object.assign({}, pendingLeaderboardRun, { nick: cleanNick }));
    pendingLeaderboardRun = null;
    if (!res) return;

    rankForm.classList.add('hidden');
    rankStatus.className = 'mt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-black text-emerald-300';
    rankStatus.innerHTML = `
      <span>🎉 已登錄「${escapeHtml(res.entry.nick)}」＋${res.entry.points.toLocaleString()} 分！（名人堂第 ${res.hallRank} 名 · 單局第 ${res.runRank} 名）</span>
      <button id="victoryInlineOpenLbBtn" type="button" class="px-2.5 py-1 rounded-lg bg-yellow-300 text-slate-950 text-[11px] font-black cursor-pointer">📊 看排行榜</button>`;
    rankStatus.classList.remove('hidden');
    const inlineBtn = $('victoryInlineOpenLbBtn');
    if (inlineBtn) {
      inlineBtn.addEventListener('click', () => {
        returnToLobby();
        openLeaderboardModal('hall');
      });
    }
  }

  if ($('openLeaderboardBtn')) {
    $('openLeaderboardBtn').addEventListener('click', () => openLeaderboardModal('hall'));
  }
  if ($('victorySaveScoreBtn')) {
    $('victorySaveScoreBtn').addEventListener('click', submitVictoryNickname);
  }
  if ($('victoryNickInput')) {
    $('victoryNickInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitVictoryNickname();
      }
    });
  }
  if ($('victoryLeaderboardBtn')) {
    $('victoryLeaderboardBtn').addEventListener('click', () => {
      returnToLobby();
      openLeaderboardModal('hall');
    });
  }

  if ($('openIslandMapBtn')) {
    $('openIslandMapBtn').addEventListener('click', () => openIslandMap());
  }

  $('startGameBtn').addEventListener('click', () => {
    activeIslandLessonId = null;
    launchStage(save.stageNumber);
  });
  $('nextStageBtn').addEventListener('click', () => {
    if (victoryNextLessonId) {
      const nextId = victoryNextLessonId;
      victoryNextLessonId = null;
      launchIslandLesson(nextId);
      return;
    }
    launchStage(save.stageNumber);
  });
  if ($('victoryIslandBtn')) {
    $('victoryIslandBtn').addEventListener('click', () => {
      const curLesson = detectActiveSingleLesson();
      const islId = curLesson && window.CubeVocabIslands
        ? window.CubeVocabIslands.getIslandIdForLesson(curLesson)
        : undefined;
      returnToLobby();
      openIslandMap(islId);
    });
  }
  $('restartStageBtn').addEventListener('click', () => launchStage(engine.state.stageNumber));
  $('resumeBtn').addEventListener('click', () => engine.togglePause());
  $('quitMatchBtn').addEventListener('click', returnToLobby);
  $('victoryLobbyBtn').addEventListener('click', returnToLobby);
  $('pauseBtn').addEventListener('click', () => engine.togglePause());

  let lastSpeakTouchAt = 0;
  function triggerReplaySpeak() {
    const btn = $('speakBtn');
    if (btn) {
      btn.classList.add('scale-110', 'ring-2', 'ring-amber-300');
      setTimeout(() => btn.classList.remove('scale-110', 'ring-2', 'ring-amber-300'), 320);
    }
    engine.replayTargetAudio();
  }
  $('speakBtn').addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    lastSpeakTouchAt = performance.now();
    triggerReplaySpeak();
  }, { passive: false });
  $('speakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (performance.now() - lastSpeakTouchAt < 380) return;
    triggerReplaySpeak();
  });

  let lastHintTouchAt = 0;
  $('hintBtn').addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    lastHintTouchAt = performance.now();
    engine.revealHint();
  }, { passive: false });
  $('hintBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (performance.now() - lastHintTouchAt < 380) return;
    engine.revealHint();
  });

  if (window.CubeVocabVoice) {
    window.CubeVocabVoice.setCallbacks({
      onStatusChange: (st) => {
        if (lastHudSnapshot) syncVoiceShootBtn(lastHudSnapshot.mode);
        if (st.status === 'unsupported' || st.status === 'denied' || st.status === 'error') {
          setVoiceHudNote(st.text, 'text-rose-600', 2600);
        } else if (lastHudSnapshot && engine.running) {
          updateHud(lastHudSnapshot);
        }
      },
      onResult: (payload) => engine.handleVoiceTranscript(payload)
    });
  }

  let lastVoiceTouchAt = 0;
  function handleToggleVoiceShoot() {
    if (!window.CubeVocabVoice || !window.CubeVocabVoice.isSupported()) {
      setVoiceHudNote('此瀏覽器不支援語音辨識，請改用 Chrome／Safari 或直接點擊射擊', 'text-rose-600', 2800);
      return;
    }
    const activeMode = (lastHudSnapshot && lastHudSnapshot.mode) || selectedMode;
    const unitLabel = activeMode === 'cloze' ? '單字' : '字母';
    const nowOn = window.CubeVocabVoice.toggle();
    if (nowOn) {
      engine.syncVoiceMatchState();
      engine.triggerHaptic('toggleOn');
      setVoiceHudNote(`🎙️ 語音射擊已開！直接唸${unitLabel}即可開火（播音自動避回音）`, 'text-rose-600', 2000);
    } else {
      setVoiceHudNote('🎙️ 語音射擊已關閉（可隨時點擊射擊）', 'text-slate-600', 1400);
    }
    syncVoiceShootBtn(activeMode);
  }
  const voiceShootBtnEl = $('voiceShootBtn');
  if (voiceShootBtnEl) {
    voiceShootBtnEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastVoiceTouchAt = performance.now();
      handleToggleVoiceShoot();
    }, { passive: false });
    voiceShootBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastVoiceTouchAt < 380) return;
      handleToggleVoiceShoot();
    });
  }

  let lastClozeStyleTouchAt = 0;
  function handleToggleClozeStyle() {
    if (!engine.getClozeStyle || !engine.setClozeStyle) return;
    const cur = engine.getClozeStyle();
    const next = cur === 'infer_cloze' ? 'listen_sentence' : 'infer_cloze';
    engine.setClozeStyle(next, true);
    engine.triggerHaptic('toggleOn');
    syncClozeStyleBtn('cloze', next);
    setVoiceHudNote(
      next === 'infer_cloze'
        ? '🧩 已切為「推理克漏字」：空格叮聲跳過、答對朗讀完整句'
        : '🔊 已切為「聽句抓字」：唸完整句再重複目標單字',
      next === 'infer_cloze' ? 'text-violet-700' : 'text-indigo-700',
      2200
    );
  }
  const clozeStyleBtnEl = $('clozeStyleBtn');
  if (clozeStyleBtnEl) {
    clozeStyleBtnEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastClozeStyleTouchAt = performance.now();
      handleToggleClozeStyle();
    }, { passive: false });
    clozeStyleBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastClozeStyleTouchAt < 380) return;
      handleToggleClozeStyle();
    });
  }

  let lastClozeZhTouchAt = 0;
  function handleToggleClozeZh() {
    if (!engine.getClozeZhEnabled || !engine.setClozeZhEnabled) return;
    const next = !engine.getClozeZhEnabled();
    engine.setClozeZhEnabled(next, true);
    engine.triggerHaptic('toggleOn');
    syncClozeZhBtn('cloze', next);
    setVoiceHudNote(
      next
        ? '✅ 已開啟同步顯示中文句譯＋唸出中文'
        : '🔇 已關閉中文句譯顯示與朗讀（純英語沉浸）',
      next ? 'text-emerald-700' : 'text-slate-600',
      2000
    );
  }
  const clozeZhBtnEl = $('clozeZhBtn');
  if (clozeZhBtnEl) {
    clozeZhBtnEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastClozeZhTouchAt = performance.now();
      handleToggleClozeZh();
    }, { passive: false });
    clozeZhBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastClozeZhTouchAt < 380) return;
      handleToggleClozeZh();
    });
  }

  let muted = false;
  $('muteBtn').addEventListener('click', () => {
    muted = !muted;
    engine.setMuted(muted);
    $('muteBtn').textContent = muted ? '🔇' : '🔊';
  });

  function openModal(title, renderFn) {
    modalTitle.textContent = title;
    modalPoints.textContent = save.points.toLocaleString();
    renderFn();
    modalOverlay.classList.remove('hidden');
  }
  $('closeModalBtn').addEventListener('click', () => modalOverlay.classList.add('hidden'));

  // Tactical Armory Shop Modal (22 Weapons · Independent Gun Slot + Knife Slot + Instant Hand-Switch!)
  function renderShopModal(cat = activeShopCategory) {
    activeShopCategory = cat;
    modalPoints.textContent = save.points.toLocaleString();
    const eqGun = getWeaponById(save.equippedGun) || window.CUBE_WEAPONS.find((w) => w.slot === 'gun') || window.CUBE_WEAPONS[0];
    const eqKnife = getWeaponById(save.equippedKnife) || window.CUBE_WEAPONS.find((w) => w.slot === 'knife') || window.CUBE_WEAPONS[1];
    const list = cat === 'all'
      ? window.CUBE_WEAPONS
      : window.CUBE_WEAPONS.filter((w) => w.category === cat);

    const gunActive = save.activeSlot === 'gun';
    const loadoutBarHtml = `
      <div class="grid grid-cols-2 gap-2 mb-3">
        <button data-shop-slot="gun" class="cube-3d text-left rounded-2xl bg-slate-950/90 border-2 ${gunActive ? 'border-amber-400 shadow-[0_0_16px_rgba(250,204,21,0.3)]' : 'border-sky-400/50'} px-3 py-2 flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div class="text-[11px] font-black text-sky-300">[1] 🔫 槍枝欄位</div>
            <div class="text-xs sm:text-sm font-black text-white">${eqGun.name}</div>
          </div>
          <span class="px-2 py-0.5 rounded-lg ${gunActive ? 'bg-amber-400 text-slate-950' : 'bg-sky-500/20 text-sky-300'} text-[11px] font-black">${gunActive ? '⭐ 手持中' : '點此手持'}</span>
        </button>
        <button data-shop-slot="knife" class="cube-3d text-left rounded-2xl bg-slate-950/90 border-2 ${!gunActive ? 'border-amber-400 shadow-[0_0_16px_rgba(250,204,21,0.3)]' : 'border-pink-400/50'} px-3 py-2 flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <div class="text-[11px] font-black text-pink-300">[2] 🔪 小刀欄位</div>
            <div class="text-xs sm:text-sm font-black text-white">${eqKnife.name}</div>
          </div>
          <span class="px-2 py-0.5 rounded-lg ${!gunActive ? 'bg-amber-400 text-slate-950' : 'bg-pink-500/20 text-pink-300'} text-[11px] font-black">${!gunActive ? '⭐ 手持中' : '點此手持'}</span>
        </button>
      </div>`;

    const tabsHtml = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex flex-wrap items-center gap-1.5">
          ${window.CUBE_WEAPON_CATEGORIES.map((c) => {
            const count = c.id === 'all' ? window.CUBE_WEAPONS.length : window.CUBE_WEAPONS.filter((w) => w.category === c.id).length;
            const active = c.id === cat;
            return `<button data-cat="${c.id}" class="cube-3d px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border-2 ${
              active ? 'bg-amber-400 text-slate-950 border-white' : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'
            }">${c.label} (${count})</button>`;
          }).join('')}
        </div>
        <span class="text-xs font-bold text-amber-300">🏆 共有 ${window.CUBE_WEAPONS.length} 把武器！每關 10 題約賺 350 積分，努力累積解鎖神武！</span>
      </div>`;

    const cardsHtml = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${list.map((wp) => {
      const unlocked = save.unlockedWeapons.includes(wp.id);
      const isKnife = wp.slot === 'knife';
      const equipped = isKnife ? save.equippedKnife === wp.id : save.equippedGun === wp.id;
      const inHand = equipped && (isKnife ? save.activeSlot === 'knife' : save.activeSlot === 'gun');
      const canRedeem = save.points >= wp.cost;
      const disabled = !unlocked && !canRedeem;

      const badges = [
        isKnife
          ? '<span class="px-1.5 py-0.5 rounded bg-pink-500/25 text-pink-300 text-[11px] font-black">🔪 裝進小刀欄</span>'
          : '<span class="px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[11px] font-black">🔫 裝進槍枝欄</span>'
      ];
      if (wp.damage >= 5) badges.push('<span class="px-1.5 py-0.5 rounded bg-yellow-400/30 text-yellow-200 text-[11px] font-black">🌟 x5 殲滅神砲</span>');
      else if (wp.damage >= 4) badges.push('<span class="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 text-[11px] font-black">🔥 x4 毀滅重砲</span>');
      else if (wp.damage >= 3) badges.push('<span class="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 text-[11px] font-black">💥 x3 秒殺Boss</span>');
      else if (wp.damage === 2) badges.push('<span class="px-1.5 py-0.5 rounded bg-orange-500/25 text-orange-300 text-[11px] font-black">⚡ x2 破盾</span>');
      if (wp.pellets > 1) badges.push(`<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[11px] font-black">${wp.pellets}發散彈</span>`);
      if (wp.scopeStyle === 'sniper') badges.push('<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[11px] font-black">🎯 狙擊鏡</span>');

      return `
        <div class="rounded-2xl border-2 ${inHand ? 'border-amber-400 bg-amber-950/25 shadow-[0_0_20px_rgba(250,204,21,0.22)]' : equipped ? 'border-sky-400/70 bg-slate-950/90' : 'border-slate-700 bg-slate-950/80'} p-3.5 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-start justify-between gap-2 mb-1.5">
              <div>
                <div class="text-sm sm:text-base font-black text-white leading-tight">${wp.name}</div>
                <div class="text-[11px] font-bold text-slate-400">${wp.enName}</div>
              </div>
              <span class="shrink-0 text-xs font-black px-2 py-0.5 rounded-full ${
                inHand ? 'bg-amber-400 text-slate-950' : equipped ? 'bg-sky-500/30 text-sky-200' : unlocked ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-amber-300 border border-amber-400/35'
              }">${inHand ? '⭐ 手持中' : equipped ? (isKnife ? '刀欄已裝備' : '槍欄已裝備') : unlocked ? '已擁有' : `🏆 ${wp.cost.toLocaleString()}`}</span>
            </div>

            <div class="armory-grid-bg h-24 rounded-xl border border-slate-700/80 px-2 py-1 mb-2 flex items-center justify-center overflow-hidden">
              ${window.renderWeaponSVG(wp)}
            </div>

            <div class="flex flex-wrap gap-1 mb-2">${badges.join('')}</div>

            <div class="space-y-1 mb-2 text-[11px] font-bold text-slate-300">
              <div class="flex items-center gap-2"><span class="w-8">威力</span><div class="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-rose-500" style="width:${wp.statPower}%"></div></div></div>
              <div class="flex items-center gap-2"><span class="w-8">射速</span><div class="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${wp.statSpeed}%"></div></div></div>
              <div class="flex items-center gap-2"><span class="w-8">移速</span><div class="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-sky-400" style="width:${wp.statMobility}%"></div></div></div>
            </div>

            <p class="text-xs text-slate-300 font-bold leading-snug">${wp.desc}</p>
          </div>

          <button data-wp="${wp.id}" ${disabled ? 'disabled' : ''} class="cube-3d w-full py-2.5 rounded-xl text-xs sm:text-sm font-black ${
            inHand ? 'bg-slate-700 text-amber-300 cursor-default'
            : unlocked ? (isKnife ? 'bg-pink-400 border-b-4 border-pink-600 text-slate-950 cursor-pointer' : 'bg-sky-400 border-b-4 border-sky-600 text-slate-950 cursor-pointer')
            : canRedeem ? 'bg-gradient-to-b from-lime-400 to-emerald-500 border-b-4 border-emerald-700 text-slate-950 cursor-pointer'
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }">
            ${inHand ? (isKnife ? '✅ 目前手持這把小刀' : '✅ 目前手持這把槍')
              : equipped ? (isKnife ? '🔪 切換手持這把小刀' : '🔫 切換手持這把槍')
              : unlocked ? (isKnife ? '🔪 裝備並手持小刀' : '🔫 裝備並手持槍枝')
              : canRedeem ? `🏆 ${wp.cost.toLocaleString()} 積分兌換`
              : `還差 ${(wp.cost - save.points).toLocaleString()} 積分`}
          </button>
        </div>`;
    }).join('')}</div>`;

    modalBody.innerHTML = loadoutBarHtml + tabsHtml + cardsHtml;

    modalBody.querySelectorAll('[data-shop-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectWeaponSlot(btn.getAttribute('data-shop-slot'), true, true);
        renderShopModal(activeShopCategory);
      });
    });

    modalBody.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => renderShopModal(btn.getAttribute('data-cat')));
    });

    modalBody.querySelectorAll('[data-wp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-wp');
        const wp = getWeaponById(id);
        if (!wp) return;
        engine.unlockAudio();
        const isKnife = wp.slot === 'knife';
        if (save.unlockedWeapons.includes(id)) {
          if (isKnife) save.equippedKnife = id;
          else save.equippedGun = id;
          save.activeSlot = isKnife ? 'knife' : 'gun';
          engine.sfx.playWeapon(wp.soundProfile);
          showFeedback(true, isKnife ? `🔪 已切換手持小刀：${wp.name}` : `🔫 已切換手持槍枝：${wp.name}`);
        } else if (save.points >= wp.cost) {
          save.points -= wp.cost;
          save.unlockedWeapons.push(id);
          if (isKnife) save.equippedKnife = id;
          else save.equippedGun = id;
          save.activeSlot = isKnife ? 'knife' : 'gun';
          engine.sfx.playVictory();
          showFeedback(true, `🎉 兌換成功！已裝備並手持「${wp.name}」！`);
        } else {
          return;
        }
        persistSave();
        syncEquippedSlots();
        updateLobbyStats();
        renderShopModal(activeShopCategory);
      });
    });
  }

  function renderDexModal(filterGrade = 'all', query = '', filterBook = 'all', filterScene = 'all', filterLesson = 'all', limit = 120) {
    const q = query.trim().toLowerCase();
    const bank = window.CUBE_VOCAB_BANK || [];
    const books = window.CUBE_VOCAB_BOOKS || {};
    const lessonsMap = window.CUBE_VOCAB_LESSONS || {};
    const bookToLessons = window.CUBE_BOOK_TO_LESSONS || {};
    const coreScenes = window.CUBEVOCAB_CORE_SCENES || [];
    const resolveScene = (item) => (window.resolveSceneForWord ? window.resolveSceneForWord(item) : (item.scene || 'campus'));
    const bookEntries = Object.entries(books).filter(([, m]) => filterGrade === 'all' ? true : m.grade === filterGrade);
    const activeBook = filterBook !== 'all' && bookEntries.some(([id]) => id === filterBook) ? filterBook : 'all';

    // Available lessons for current book (or grade)
    let lessonIds = [];
    if (activeBook !== 'all') {
      lessonIds = bookToLessons[activeBook] || [];
    } else if (filterGrade !== 'all') {
      for (const [bid] of bookEntries) {
        lessonIds.push(...(bookToLessons[bid] || []));
      }
    }
    const activeLesson = filterLesson !== 'all' && lessonIds.includes(filterLesson) ? filterLesson : 'all';

    const list = bank.filter((item) => {
      if (filterGrade !== 'all' && item.grade !== filterGrade) return false;
      if (activeBook !== 'all' && item.book !== activeBook) return false;
      if (activeLesson !== 'all' && item.lesson !== activeLesson) return false;
      if (filterScene !== 'all' && resolveScene(item) !== filterScene) return false;
      if (q && !item.w.toLowerCase().includes(q) && !item.zh.includes(q)) return false;
      return true;
    });
    const elemTotal = bank.filter((w) => w.grade === 'elem').length;
    const jhTotal = bank.filter((w) => w.grade === 'jh').length;
    const hsTotal = bank.filter((w) => w.grade === 'hs').length;
    const elemMastered = bank.filter((w) => w.grade === 'elem' && save.mastered[w.w]).length;
    const jhMastered = bank.filter((w) => w.grade === 'jh' && save.mastered[w.w]).length;
    const hsMastered = bank.filter((w) => w.grade === 'hs' && save.mastered[w.w]).length;

    const gradePill = (g) => {
      if (g === 'hs') return '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[10px] font-black">高中</span>';
      if (g === 'jh') return '<span class="px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-300 text-[10px] font-black">國中</span>';
      return '<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[10px] font-black">國小</span>';
    };

    const visibleList = list.slice(0, limit);
    const remaining = Math.max(0, list.length - visibleList.length);

    modalBody.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex flex-wrap items-center gap-1.5 text-xs font-black">
          <span class="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300">🌳 國小 ${elemMastered}/${elemTotal}</span>
          <span class="px-2.5 py-1 rounded-xl bg-violet-500/20 text-violet-300">🏙️ 國中 ${jhMastered}/${jhTotal}</span>
          <span class="px-2.5 py-1 rounded-xl bg-rose-500/20 text-rose-300">🎓 高中 ${hsMastered}/${hsTotal}</span>
          <span class="px-2 py-1 rounded-xl bg-slate-800 text-slate-300">符合 ${list.length} 字</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <input id="modalDexSearch" type="search" value="${escapeAttr(query)}" placeholder="找單字／中文..." class="w-28 sm:w-36 rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white" />
          <select id="modalDexGrade" class="rounded-xl bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs text-white">
            <option value="all" ${filterGrade === 'all' ? 'selected' : ''}>全部(${bank.length})</option>
            <option value="elem" ${filterGrade === 'elem' ? 'selected' : ''}>國小(${elemTotal})</option>
            <option value="jh" ${filterGrade === 'jh' ? 'selected' : ''}>國中(${jhTotal})</option>
            <option value="hs" ${filterGrade === 'hs' ? 'selected' : ''}>高中(${hsTotal})</option>
          </select>
          <select id="modalDexBook" class="max-w-[165px] rounded-xl bg-slate-950 border border-sky-500/60 px-2 py-1.5 text-xs text-sky-200 font-bold">
            <option value="all" ${activeBook === 'all' ? 'selected' : ''}>全部年級／讀本</option>
            ${bookEntries.map(([bid, bmeta]) => {
              const cnt = bank.filter((w) => w.book === bid).length;
              return `<option value="${escapeHtml(bid)}" ${activeBook === bid ? 'selected' : ''}>${escapeHtml(BOOK_SHORT_NAMES[bid] || bmeta.label)} (${cnt})</option>`;
            }).join('')}
          </select>
          ${lessonIds.length ? `
          <select id="modalDexLesson" class="max-w-[180px] rounded-xl bg-slate-950 border border-amber-400/60 px-2 py-1.5 text-xs text-amber-200 font-bold">
            <option value="all" ${activeLesson === 'all' ? 'selected' : ''}>📘 全部分課 (${lessonIds.length}課)</option>
            ${lessonIds.map((lid) => {
              const lm = lessonsMap[lid];
              if (!lm) return '';
              const cnt = bank.filter((w) => w.lesson === lid).length;
              const txt = activeBook !== 'all' ? lm.label : lm.shortLabel;
              return `<option value="${escapeHtml(lid)}" ${activeLesson === lid ? 'selected' : ''}>${escapeHtml(txt)} (${cnt})</option>`;
            }).join('')}
          </select>` : ''}
          <select id="modalDexScene" class="max-w-[155px] rounded-xl bg-slate-950 border border-emerald-500/60 px-2 py-1.5 text-xs text-emerald-200 font-bold">
            <option value="all" ${filterScene === 'all' ? 'selected' : ''}>🗺️ 全部場景</option>
            ${coreScenes.map((sc) => {
              const cnt = bank.filter((w) => resolveScene(w) === sc.id).length;
              return `<option value="${escapeHtml(sc.id)}" ${filterScene === sc.id ? 'selected' : ''}>${sc.icon} ${escapeHtml(sc.name)} (${cnt})</option>`;
            }).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${visibleList.map((item) => {
          const lmeta = item.lesson && lessonsMap[item.lesson] ? lessonsMap[item.lesson] : null;
          const unitLabel = lmeta ? lmeta.shortLabel : (books[item.book] ? (BOOK_SHORT_NAMES[item.book] || books[item.book].label) : '');
          const safeEx = escapeHtml(item.ex).replace('___', `<strong class="text-amber-300">${escapeHtml(item.w)}</strong>`);
          const fam = getWordFamiliarity(item.w);
          const sc = window.getSceneById ? window.getSceneById(resolveScene(item)) : null;
          return `
          <div class="rounded-xl border border-slate-700 bg-slate-950/75 p-3 flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0 flex items-center flex-wrap gap-1">
                ${gradePill(item.grade)}
                ${sc ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-black ${escapeHtml(sc.badgeClass)}">${escapeHtml(sc.shortName)}</span>` : ''}
                <span class="text-base font-black text-white">${escapeHtml(item.w)}</span>
                <span class="text-xs text-sky-300 font-bold">${escapeHtml(item.zh)}</span>
              </div>
              <button data-speak="${escapeHtml(item.w)}" class="cube-3d shrink-0 px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊</button>
            </div>
            <div class="text-[11px] text-slate-400 flex flex-wrap items-center gap-1">${item.ipa ? `${escapeHtml(item.ipa)} · ` : ''}${escapeHtml(item.pos)}${unitLabel ? ` · <span class="text-amber-200/90 font-bold">${escapeHtml(unitLabel)}</span>` : ''} · <span class="px-1.5 py-0.5 rounded-full text-[10px] font-black ${escapeHtml(fam.pillClass)}">${escapeHtml(fam.badge)}</span></div>
            <div class="text-xs text-slate-300">${safeEx}</div>
          </div>`;
        }).join('')}
      </div>
      ${remaining > 0 ? `
        <div class="mt-3 text-center">
          <button id="modalDexMoreBtn" class="cube-3d px-5 py-2 rounded-xl bg-sky-500 border-b-4 border-sky-700 text-slate-950 text-xs sm:text-sm font-black cursor-pointer">
            ⬇ 載入更多單字（尚餘 ${remaining} 字）
          </button>
        </div>` : ''}`;

    const curLessonVal = () => ($('modalDexLesson') ? $('modalDexLesson').value : 'all');
    $('modalDexSearch').addEventListener('input', (e) => renderDexModal($('modalDexGrade').value, e.target.value, $('modalDexBook').value, $('modalDexScene').value, curLessonVal()));
    $('modalDexGrade').addEventListener('change', (e) => renderDexModal(e.target.value, $('modalDexSearch').value, 'all', $('modalDexScene').value, 'all'));
    $('modalDexScene').addEventListener('change', (e) => renderDexModal($('modalDexGrade').value, $('modalDexSearch').value, $('modalDexBook').value, e.target.value, curLessonVal()));
    $('modalDexBook').addEventListener('change', (e) => renderDexModal($('modalDexGrade').value, $('modalDexSearch').value, e.target.value, $('modalDexScene').value, 'all'));
    if ($('modalDexLesson')) {
      $('modalDexLesson').addEventListener('change', (e) => renderDexModal($('modalDexGrade').value, $('modalDexSearch').value, $('modalDexBook').value, $('modalDexScene').value, e.target.value));
    }
    if ($('modalDexMoreBtn')) {
      $('modalDexMoreBtn').addEventListener('click', () => renderDexModal(filterGrade, query, activeBook, filterScene, activeLesson, limit + 150));
    }
    modalBody.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.unlockAudio();
        window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9);
      });
    });
  }

  function findWordMeta(wordKey) {
    const custom = (save.customWords || []).find((b) => b.w.toLowerCase() === wordKey.toLowerCase());
    if (custom) return custom;
    const bank = (window.CUBE_VOCAB_BANK || []).find((b) => b.w.toLowerCase() === wordKey.toLowerCase());
    if (bank) return bank;
    return { w: wordKey, zh: '', ipa: '', ex: `Practice "${wordKey}" in battle!` };
  }

  function renderMistakesModal() {
    const Ebb = window.CubeEbbinghaus;
    const now = Date.now();
    const sum = Ebb.getSummary(save, now);
    const totalTracked = sum.active.length + sum.graduated.length;

    const headerBanner = `
      <div class="rounded-2xl border-2 border-sky-400/50 bg-slate-950/85 p-3.5 mb-3.5">
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div class="md:col-span-6">
            <div class="text-sm sm:text-base font-black text-sky-300 mb-1">🧠 艾賓浩斯遺忘曲線記憶法（6 階段抗遺忘）</div>
            <p class="text-xs text-slate-300 font-bold leading-relaxed">
              每次答錯都會自動排入曲線：<span class="text-amber-300">立即 → 20分 → 1小時 → 1天 → 3天 → 7天 → 永久記住</span>。
              到期答對自動升級並延長間隔，再錯則歸零重新鞏固！
            </p>
            <div class="grid grid-cols-3 gap-1.5 mt-2.5 text-center">
              <div class="rounded-xl bg-rose-500/20 border border-rose-400/50 py-1.5 px-1">
                <div class="text-base sm:text-lg font-black text-rose-300">${sum.due.length}</div>
                <div class="text-[10px] font-bold text-rose-200">🔴 到期必複習</div>
              </div>
              <div class="rounded-xl bg-sky-500/20 border border-sky-400/50 py-1.5 px-1">
                <div class="text-base sm:text-lg font-black text-sky-300">${sum.scheduled.length}</div>
                <div class="text-[10px] font-bold text-sky-200">⏳ 排程記憶中</div>
              </div>
              <div class="rounded-xl bg-emerald-500/20 border border-emerald-400/50 py-1.5 px-1">
                <div class="text-base sm:text-lg font-black text-emerald-300">${sum.graduated.length}</div>
                <div class="text-[10px] font-bold text-emerald-200">🏆 已永久記住</div>
              </div>
            </div>
          </div>
          <div class="md:col-span-6 rounded-xl bg-slate-900/90 border border-slate-700 p-2">
            ${Ebb.renderCurveSVG()}
          </div>
        </div>
      </div>`;

    if (!totalTracked) {
      modalBody.innerHTML = headerBanner + `
        <div class="py-8 text-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/50">
          <div class="text-5xl mb-2">🎉</div>
          <div class="text-lg font-black text-white">目前完全沒有錯題！</div>
          <p class="text-xs text-slate-400 font-bold mt-1">打錯的單字（含家長拍照匯入的習題）會自動進入艾賓浩斯記憶曲線排程喔！</p>
        </div>`;
      return;
    }

    const actionsHtml = sum.active.length
      ? `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span class="text-xs text-slate-300 font-bold">依遺忘曲線緊急度排序（記憶保持率越低越優先出題）</span>
          <div class="flex flex-wrap items-center gap-2">
            ${sum.due.length ? `<button id="drillDueBtn" class="cube-3d px-4 py-2 rounded-xl bg-gradient-to-b from-rose-500 to-red-600 border-b-4 border-red-800 text-white text-xs sm:text-sm font-black cursor-pointer shadow-lg">🔥 開始到期特訓（${sum.due.length} 字）</button>` : ''}
            <button id="drillAllActiveBtn" class="cube-3d px-3.5 py-2 rounded-xl bg-amber-400 border-b-4 border-amber-600 text-slate-950 text-xs sm:text-sm font-black cursor-pointer">⚡ ${sum.due.length ? '全部一起練' : '提前複習全部'}（${sum.active.length} 字）</button>
          </div>
        </div>`
      : '';

    const orderedActive = [...sum.due, ...sum.scheduled];
    const activeCardsHtml = orderedActive.length
      ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-4">
          ${orderedActive.map((rec) => {
            const word = findWordMeta(rec.w);
            const isDue = now >= (rec.nextReviewAt || 0);
            const retPct = Ebb.calcRetentionPct(rec, now);
            const stageMeta = Ebb.STAGES[Math.min(Ebb.MAX_STAGE, rec.stage || 0)];
            const countdown = Ebb.formatCountdown(rec.nextReviewAt, rec.stage, now);
            const barColor = retPct < 45 ? 'bg-rose-500' : retPct < 75 ? 'bg-amber-400' : 'bg-emerald-400';
            const dots = Array.from({ length: Ebb.MAX_STAGE }, (_, i) =>
              `<span class="w-2.5 h-2.5 rounded-full ${i < rec.stage ? 'bg-emerald-400' : i === rec.stage && isDue ? 'bg-rose-500 ring-2 ring-white/80' : 'bg-slate-700'}"></span>`
            ).join('');

            return `
              <div class="rounded-2xl border-2 ${isDue ? 'border-rose-500/80 bg-rose-950/20' : 'border-sky-500/45 bg-slate-950/80'} p-3 flex flex-col justify-between gap-2">
                <div>
                  <div class="flex items-start justify-between gap-2 mb-1">
                    <div class="min-w-0">
                      <span class="text-base font-black text-white">${escapeAttr(word.w)}</span>
                      <span class="text-sky-300 font-bold text-xs ml-1">${escapeAttr(word.zh)}</span>
                    </div>
                    <span class="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full ${isDue ? 'bg-rose-500 text-white' : 'bg-sky-500/25 text-sky-200'}">Lv.${rec.stage}/6</span>
                  </div>

                  <div class="flex items-center justify-between gap-2 text-[11px] font-bold mb-1.5">
                    <div class="flex items-center gap-1">${dots}</div>
                    <span class="${isDue ? 'text-rose-300' : 'text-emerald-300'}">${countdown}</span>
                  </div>

                  <div class="mb-1.5">
                    <div class="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-0.5">
                      <span>記憶保持率（${stageMeta.label}）</span>
                      <span class="font-black ${retPct < 45 ? 'text-rose-300' : retPct < 75 ? 'text-amber-300' : 'text-emerald-300'}">${retPct}%</span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div class="h-full ${barColor} transition-all" style="width:${retPct}%"></div>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800">
                  <button data-speak="${escapeAttr(word.w)}" class="cube-3d px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊 發音</button>
                  <div class="flex items-center gap-1">
                    <button data-reset="${escapeAttr(word.w)}" class="px-2 py-1 rounded-lg bg-slate-800 text-amber-300 text-[11px] font-bold cursor-pointer" title="歸零重練">🔄 重練</button>
                    <button data-clear="${escapeAttr(word.w)}" class="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold cursor-pointer" title="移除">✕</button>
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>`
      : '';

    const graduatedHtml = sum.graduated.length
      ? `
        <div class="rounded-2xl border border-emerald-500/40 bg-emerald-950/15 p-3">
          <div class="text-xs font-black text-emerald-300 mb-2">🏆 已征服！完成 6 階段艾賓浩斯曲線永久記住（${sum.graduated.length} 字）：</div>
          <div class="flex flex-wrap gap-1.5">
            ${sum.graduated.map((rec) => {
              const word = findWordMeta(rec.w);
              return `<button data-speak="${escapeAttr(word.w)}" class="cube-3d px-2.5 py-1 rounded-xl bg-slate-900 border border-emerald-500/50 text-xs font-black text-white cursor-pointer">🔊 ${escapeAttr(word.w)} <span class="text-emerald-300">${escapeAttr(word.zh)}</span></button>`;
            }).join('')}
          </div>
        </div>`
      : '';

    modalBody.innerHTML = headerBanner + actionsHtml + activeCardsHtml + graduatedHtml;

    const dueBtn = $('drillDueBtn');
    if (dueBtn) {
      dueBtn.addEventListener('click', () => {
        drillIncludeScheduled = false;
        selectedMode = 'mistakes';
        modalOverlay.classList.add('hidden');
        launchStage(save.stageNumber, 'mistakes');
      });
    }
    const allBtn = $('drillAllActiveBtn');
    if (allBtn) {
      allBtn.addEventListener('click', () => {
        drillIncludeScheduled = true;
        selectedMode = 'mistakes';
        modalOverlay.classList.add('hidden');
        launchStage(save.stageNumber, 'mistakes');
      });
    }
    modalBody.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.unlockAudio();
        window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9);
      });
    });
    modalBody.querySelectorAll('[data-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Ebb.resetWord(save, btn.getAttribute('data-reset'));
        persistSave();
        updateLobbyStats();
        renderMistakesModal();
      });
    });
    modalBody.querySelectorAll('[data-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Ebb.removeWord(save, btn.getAttribute('data-clear'));
        persistSave();
        updateLobbyStats();
        renderMistakesModal();
      });
    });
  }

  // ---------- Parent Page: Photo/Camera Worksheet OCR & Custom Game Quiz Builder ----------
  let parentPendingWords = [];
  let parentPreviews = []; // Array of { url, name, count }
  let parentLastSummary = '';

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function isSafePreviewUrl(u) {
    return typeof u === 'string' && /^(data:image\/(png|jpeg|jpg|webp|gif);base64,|blob:)/i.test(u);
  }

  function mergeIntoCustomWords(newItems, replaceAll = false) {
    const base = replaceAll ? [] : (save.customWords || []).slice();
    const byWord = new Map(base.map((item) => [item.w.toLowerCase(), item]));
    for (const item of newItems) {
      const sanitized = sanitizeCustomWordEntry(item);
      if (!sanitized) continue;
      byWord.set(sanitized.w, sanitized);
    }
    save.customWords = Array.from(byWord.values()).slice(0, 120);
    persistSave();
    updateLobbyStats();
  }

  function renderParentModal() {
    const saved = save.customWords || [];
    const safePreviews = parentPreviews.filter((p) => p && isSafePreviewUrl(p.url));

    const reviewHtml = parentPendingWords.length
      ? `
        <div id="ocrReviewBox" class="rounded-2xl border-2 border-amber-400/75 bg-amber-950/20 p-3.5 mb-4">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <div class="text-sm font-black text-amber-300">✨ 辨識出 ${parentPendingWords.length} 個英文單字／片語（可勾選、修改或加選更多照片）</div>
              <div class="text-xs text-slate-300 font-bold">已自動保留片語（如 dining room）並過濾注音與陰影；確認後點右側按鈕加入出題！</div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="appendMorePhotosBtn" class="cube-3d px-2.5 py-2 rounded-xl bg-sky-500 border-b-4 border-sky-700 text-slate-950 text-xs font-black cursor-pointer">➕ 再加選照片</button>
              <button id="savePendingAppendBtn" class="cube-3d px-3 py-2 rounded-xl bg-emerald-400 border-b-4 border-emerald-600 text-slate-950 text-xs font-black cursor-pointer">📥 加入習題庫</button>
              <button id="savePendingPlayBtn" class="cube-3d px-3 py-2 rounded-xl bg-lime-400 border-b-4 border-emerald-700 text-slate-950 text-xs font-black cursor-pointer">🎮 取代並直接開玩！</button>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            ${parentPendingWords.map((item, idx) => `
              <div class="flex items-center gap-1.5 rounded-xl bg-slate-950/90 border border-slate-700 px-2.5 py-1.5">
                <input type="checkbox" data-pcheck="${idx}" ${item.checked ? 'checked' : ''} class="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer" />
                <input type="text" data-pw="${idx}" value="${escapeAttr(item.w)}" class="w-36 sm:w-44 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs font-black text-white" placeholder="英文單字或片語" />
                <input type="text" data-pzh="${idx}" value="${escapeAttr(item.zh)}" class="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs font-bold text-sky-200" placeholder="中文意思" />
                <button data-pspeak="${idx}" class="cube-3d shrink-0 w-7 h-7 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊</button>
              </div>
            `).join('')}
          </div>
        </div>`
      : '';

    const previewStripHtml = safePreviews.length
      ? `
        <div id="ocrPreviewStrip" class="flex items-center gap-2 overflow-x-auto pb-1 max-w-full sm:max-w-[260px] shrink-0">
          ${safePreviews.map((p, idx) => `
            <div class="relative shrink-0 w-20 h-16 rounded-lg overflow-hidden border border-slate-600 bg-white">
              <img src="${escapeAttr(p.url)}" alt="習題照片 ${idx + 1}" class="w-full h-full object-cover" />
              <span class="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[10px] font-black text-emerald-300 text-center py-0.5 leading-none">圖${idx + 1} · ${p.count}字</span>
            </div>
          `).join('')}
        </div>`
      : `<div id="ocrPreviewStrip" class="hidden flex items-center gap-2 overflow-x-auto pb-1 shrink-0"></div>`;

    const savedListHtml = saved.length
      ? `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-3">
          ${saved.map((item, idx) => `
            <div class="rounded-xl border border-slate-700 bg-slate-950/85 px-3 py-2 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-sm font-black text-white truncate">${escapeAttr(item.w)}</div>
                <div class="text-xs font-bold text-sky-300 truncate">${escapeAttr(item.zh || '（聽發音作答）')}</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button data-saved-speak="${escapeAttr(item.w)}" class="cube-3d w-7 h-7 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊</button>
                <button data-saved-del="${idx}" class="cube-3d w-7 h-7 rounded-lg bg-slate-800 text-rose-300 text-xs font-black cursor-pointer" title="移除">✕</button>
              </div>
            </div>
          `).join('')}
        </div>`
      : `<div class="rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/50 p-5 text-center text-xs text-slate-400 font-bold mb-3">尚未匯入習題單字——拍一張或多張課本／考卷照片，或直接貼上單字清單即可出題！</div>`;

    modalBody.innerHTML = `
      <div class="space-y-4">
        <!-- Step 1: Camera & Multi-Photo Upload -->
        <div class="rounded-2xl border-2 border-emerald-400/50 bg-slate-950/80 p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <h3 class="text-sm sm:text-base font-black text-emerald-300">📸 步驟 1：拍習題照或複選多張照片一起載入</h3>
              <p class="text-xs text-slate-300 font-bold">強化陰影消除＋自動保留片語（如 dining room）＋支援一次複選最多 12 張照片；全程於手機本機辨識不上傳！</p>
            </div>
            <button id="parentSampleBtn" class="cube-3d px-3 py-1.5 rounded-xl bg-slate-800 border-2 border-sky-400/60 text-sky-200 text-xs font-black cursor-pointer">📄 測試範例習題圖</button>
          </div>

          <input id="parentCameraInput" type="file" accept="image/*" capture="environment" class="hidden" />
          <input id="parentGalleryInput" type="file" accept="image/*" multiple class="hidden" />
          <input id="parentAppendGalleryInput" type="file" accept="image/*" multiple class="hidden" />

          <div class="grid grid-cols-2 gap-2.5">
            <button id="triggerCameraBtn" class="cube-3d py-3 px-3 rounded-2xl bg-gradient-to-b from-emerald-400 to-green-500 border-b-4 border-green-700 text-slate-950 font-black text-sm sm:text-base cursor-pointer flex items-center justify-center gap-2">
              <span class="text-xl">📷</span><span>直接拍習題</span>
            </button>
            <button id="triggerGalleryBtn" class="cube-3d py-3 px-3 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-500 border-b-4 border-blue-700 text-slate-950 font-black text-sm sm:text-base cursor-pointer flex items-center justify-center gap-2">
              <span class="text-xl">🖼️</span><span>複選相簿照片（可多張）</span>
            </button>
          </div>

          <!-- Progress & Multi-Photo Thumbnail Strip -->
          <div id="ocrStatusWrap" class="${safePreviews.length ? '' : 'hidden'} mt-3 flex flex-col sm:flex-row items-center gap-3 rounded-xl bg-slate-900 border border-slate-700 p-2.5">
            ${previewStripHtml}
            <div class="flex-1 w-full min-w-0">
              <div id="ocrStatusText" class="text-xs font-black text-amber-300 mb-1.5">${escapeAttr(parentLastSummary || (parentPendingWords.length ? `✅ 已辨識出 ${parentPendingWords.length} 個英文單字／片語` : '準備辨識...'))}</div>
              <div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div id="ocrProgressBar" class="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-200" style="width:${parentPendingWords.length ? 100 : 0}%"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Step 2: OCR Review Table -->
        ${reviewHtml}

        <!-- Optional Manual Paste Box (100% Offline) -->
        <div class="rounded-2xl border border-slate-700 bg-slate-950/70 p-3.5">
          <div class="text-xs font-black text-sky-300 mb-1.5">⌨️ 純離線貼上單字／片語清單（自動對應內建字典中文，絕不外傳）：</div>
          <div class="flex flex-col sm:flex-row gap-2">
            <textarea id="parentManualInput" rows="2" placeholder="例如：dining room, living room, bathroom 或每行輸入 dining room 飯廳" class="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-bold resize-none"></textarea>
            <button id="parentManualAddBtn" class="cube-3d sm:w-36 py-2 px-3 rounded-xl bg-amber-400 border-b-4 border-amber-600 text-slate-950 text-xs font-black cursor-pointer shrink-0">✨ 解析並加入</button>
          </div>
        </div>

        <!-- Step 3: Saved Parent Custom Worksheet Deck -->
        <div class="rounded-2xl border-2 border-amber-400/50 bg-slate-950/80 p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div class="text-sm sm:text-base font-black text-white">📚 目前家長習題出題庫（共 <span class="text-amber-300">${saved.length}</span> 個單字／片語）</div>
            ${saved.length ? '<button id="clearCustomWordsBtn" class="px-2.5 py-1 rounded-lg bg-slate-800 text-rose-300 text-xs font-bold cursor-pointer">🗑️ 清空習題</button>' : ''}
          </div>
          ${savedListHtml}
          <button id="playCustomWorksheetBtn" ${saved.length ? '' : 'disabled'} class="cube-3d w-full py-3 rounded-2xl text-base font-black ${
            saved.length
              ? 'bg-gradient-to-b from-lime-400 to-emerald-500 border-b-4 border-emerald-700 text-slate-950 cursor-pointer shadow-xl'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }">
            ${saved.length ? `🎮 用這 ${saved.length} 個習題單字開始 3D 射擊闖關！` : '請先拍照或輸入單字後即可開始闖關'}
          </button>
        </div>
      </div>`;

    async function runOcrBatchFlow(filesOrUrls, appendToExisting = false) {
      const list = Array.from(filesOrUrls || []).filter(Boolean).slice(0, 12);
      if (!list.length) return;
      const statusWrap = $('ocrStatusWrap');
      const statusText = $('ocrStatusText');
      const progressBar = $('ocrProgressBar');
      const busyIds = ['triggerCameraBtn', 'triggerGalleryBtn', 'parentSampleBtn', 'appendMorePhotosBtn', 'savePendingAppendBtn', 'savePendingPlayBtn'];
      const setBusy = (busy) => {
        busyIds.forEach((id) => {
          const el = $(id);
          if (el) el.disabled = busy;
        });
      };
      setBusy(true);
      statusWrap.classList.remove('hidden');
      progressBar.style.width = '6%';
      statusText.className = 'text-xs font-black text-amber-300 mb-1.5';
      statusText.textContent = list.length > 1
        ? `準備批次辨識 ${list.length} 張習題照片...`
        : '正在讀取習題照片...';

      try {
        const result = await window.CubeParentOCR.recognizeWorksheetPhotos(list, (pct, msg) => {
          progressBar.style.width = `${pct}%`;
          statusText.textContent = msg;
        });

        if (appendToExisting) {
          parentPreviews = parentPreviews.concat(result.previews).slice(-12);
          const seen = new Set(parentPendingWords.map((w) => w.w.toLowerCase()));
          for (const item of result.words) {
            const key = item.w.toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              parentPendingWords.push(item);
            }
          }
          parentLastSummary = `✅ 已累計載入 ${parentPreviews.length} 張照片，共整理出 ${parentPendingWords.length} 個不重複單字／片語`;
        } else {
          parentPreviews = result.previews;
          parentPendingWords = result.words;
          parentLastSummary = result.previews.length > 1
            ? `✅ 已完成 ${result.previews.length} 張照片批次辨識！共抓出 ${parentPendingWords.length} 個不重複單字／片語`
            : `✅ 辨識完成！抓出 ${parentPendingWords.length} 個英文單字／片語`;
        }

        if (!parentPendingWords.length) {
          setBusy(false);
          statusText.className = 'text-xs font-black text-rose-300 mb-1.5';
          statusText.textContent = '⚠️ 照片裡沒有辨識到清晰的英文單字，請靠近一點重拍或用下方手動輸入！';
          return;
        }
        renderParentModal();
        const reviewBox = $('ocrReviewBox');
        if (reviewBox && typeof reviewBox.scrollIntoView === 'function') {
          reviewBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } catch (err) {
        setBusy(false);
        statusText.className = 'text-xs font-black text-rose-300 mb-1.5';
        statusText.textContent = `⚠️ ${err && err.message ? err.message : '辨識失敗，請重試或使用下方手動貼上'}`;
      }
    }

    $('triggerCameraBtn').addEventListener('click', () => $('parentCameraInput').click());
    $('triggerGalleryBtn').addEventListener('click', () => $('parentGalleryInput').click());
    $('parentCameraInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (files.length) runOcrBatchFlow(files, parentPendingWords.length > 0);
    });
    $('parentGalleryInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (files.length) runOcrBatchFlow(files, false);
    });
    $('parentAppendGalleryInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (files.length) runOcrBatchFlow(files, true);
    });
    $('parentSampleBtn').addEventListener('click', () => {
      const sampleUrl = window.CubeParentOCR.generateSampleWorksheetDataUrl();
      runOcrBatchFlow([sampleUrl], false);
    });

    // Review table bindings
    if (parentPendingWords.length) {
      const appendBtn = $('appendMorePhotosBtn');
      if (appendBtn) {
        appendBtn.addEventListener('click', () => $('parentAppendGalleryInput').click());
      }
      modalBody.querySelectorAll('[data-pcheck]').forEach((el) => {
        el.addEventListener('change', () => {
          parentPendingWords[Number(el.getAttribute('data-pcheck'))].checked = el.checked;
        });
      });
      modalBody.querySelectorAll('[data-pw]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.getAttribute('data-pw'));
          parentPendingWords[idx].w = el.value;
        });
        el.addEventListener('blur', () => {
          const idx = Number(el.getAttribute('data-pw'));
          const item = parentPendingWords[idx];
          if (item && (!item.zh || !item.zh.trim()) && window.CubeParentOCR && window.CubeParentOCR.lookupLocalEntry) {
            const found = window.CubeParentOCR.lookupLocalEntry(item.w);
            if (found && found.zh) {
              item.zh = found.zh;
              const zhEl = modalBody.querySelector(`[data-pzh="${idx}"]`);
              if (zhEl) zhEl.value = found.zh;
            }
          }
        });
      });
      modalBody.querySelectorAll('[data-pzh]').forEach((el) => {
        el.addEventListener('input', () => {
          parentPendingWords[Number(el.getAttribute('data-pzh'))].zh = el.value;
        });
      });
      modalBody.querySelectorAll('[data-pspeak]').forEach((el) => {
        el.addEventListener('click', () => {
          const item = parentPendingWords[Number(el.getAttribute('data-pspeak'))];
          if (item && item.w) {
            engine.unlockAudio();
            window.speakEnglishWord(item.w, 0.9);
          }
        });
      });

      const commitPending = (replaceAndPlay) => {
        const chosen = parentPendingWords.filter((item) => item.checked && item.w && item.w.trim().length >= 2);
        if (!chosen.length) {
          showFeedback(false, '請至少勾選 1 個英文單字喔！');
          return;
        }
        mergeIntoCustomWords(chosen, replaceAndPlay);
        parentPendingWords = [];
        parentPreviews = [];
        parentLastSummary = '';
        selectWorldCard('custom');
        if (replaceAndPlay) {
          modalOverlay.classList.add('hidden');
          launchStage(save.stageNumber);
        } else {
          showFeedback(true, `✅ 已加入 ${chosen.length} 個習題單字到「📸 家長習題關」！`);
          renderParentModal();
        }
      };

      $('savePendingAppendBtn').addEventListener('click', () => commitPending(false));
      $('savePendingPlayBtn').addEventListener('click', () => commitPending(true));
    }

    // Manual paste button
    $('parentManualAddBtn').addEventListener('click', async () => {
      const txt = ($('parentManualInput').value || '').trim();
      if (!txt) return;
      const btn = $('parentManualAddBtn');
      btn.disabled = true;
      btn.textContent = '翻譯整理中...';
      try {
        const items = await window.CubeParentOCR.extractAndEnrichWords(txt);
        if (!items.length) {
          showFeedback(false, '沒有找到英文單字，請輸入英文單字再試試看！');
        } else {
          mergeIntoCustomWords(items, false);
          selectWorldCard('custom');
          showFeedback(true, `✅ 已解析並加入 ${items.length} 個習題單字！`);
        }
      } finally {
        renderParentModal();
      }
    });

    // Saved deck management
    modalBody.querySelectorAll('[data-saved-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.unlockAudio();
        window.speakEnglishWord(btn.getAttribute('data-saved-speak'), 0.9);
      });
    });
    modalBody.querySelectorAll('[data-saved-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-saved-del'));
        save.customWords.splice(idx, 1);
        persistSave();
        updateLobbyStats();
        renderParentModal();
      });
    });
    const clearBtn = $('clearCustomWordsBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        save.customWords = [];
        persistSave();
        updateLobbyStats();
        renderParentModal();
      });
    }
    const playCustomBtn = $('playCustomWorksheetBtn');
    if (playCustomBtn && saved.length) {
      playCustomBtn.addEventListener('click', () => {
        selectWorldCard('custom');
        modalOverlay.classList.add('hidden');
        launchStage(save.stageNumber);
      });
    }
  }

  function renderChangelogModal() {
    const curVer = window.CUBEVOCAB_VERSION || '2.4.0';
    const relDate = window.CUBEVOCAB_RELEASE_DATE || '';
    const logs = Array.isArray(window.CUBEVOCAB_CHANGELOG) ? window.CUBEVOCAB_CHANGELOG : [];

    const headerHtml = `
      <div class="rounded-2xl border-2 border-sky-400/60 bg-slate-950/90 p-3.5 mb-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-sm sm:text-base font-black text-white">
              目前版本：<span class="text-amber-300">v${escapeHtml(curVer)}</span>
              ${relDate ? `<span class="text-xs text-slate-400 font-bold ml-1">（${escapeHtml(relDate)}）</span>` : ''}
            </div>
            <div class="text-xs text-emerald-300 font-bold mt-0.5">
              固定網址不變：所有積分、武器、錯題與家長習題皆自動保留
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[11px] font-black whitespace-nowrap">
            SemVer 語意化進版
          </span>
        </div>
        <div class="text-[11px] text-slate-400 font-bold mt-2 pt-2 border-t border-slate-800">
          進版規則：大改版 <code class="text-slate-200">vX.0.0</code>｜新功能 <code class="text-slate-200">v2.X.0</code>｜微調修正 <code class="text-slate-200">v2.4.X</code>
        </div>
      </div>`;

    const entriesHtml = logs.map((entry, idx) => {
      const isLatest = idx === 0;
      const itemsHtml = (Array.isArray(entry.items) ? entry.items : [])
        .map((txt) => `<li>${escapeHtml(txt)}</li>`)
        .join('');
      return `
        <div class="rounded-2xl border-2 ${isLatest ? 'border-emerald-400/70 bg-emerald-950/20' : 'border-slate-700 bg-slate-950/75'} p-3.5 mb-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded-lg ${isLatest ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-sky-300 border border-slate-600'} text-xs font-black">v${escapeHtml(entry.version)}</span>
              <span class="text-sm font-black text-white">${escapeHtml(entry.title)}</span>
              ${isLatest ? '<span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">目前版本</span>' : ''}
            </div>
            <span class="text-[11px] text-slate-400 font-bold">${escapeHtml(entry.date || '')}</span>
          </div>
          <ul class="space-y-1 text-xs sm:text-sm text-slate-200 font-bold leading-relaxed list-disc pl-5">
            ${itemsHtml}
          </ul>
        </div>`;
    }).join('');

    modalBody.innerHTML = headerHtml + entriesHtml;
  }

  function buildVoicePanelHtml(vInfo) {
    const zhInfo = (window.getZhVoiceInfo && window.getZhVoiceInfo()) || {
      activePresetId: 'kore',
      activePreset: { id: 'kore', name: 'Kore｜親切女老師', geminiVoice: 'Kore' },
      randomMode: false,
      presets: [],
      preferredZhURI: '',
      activeDeviceName: '',
      deviceZhVoices: [],
      gemini: { enabled: false, hasKey: false, maskedKey: '', model: 'gemini-3.8-flash-lite-tts', scope: 'zh', cacheCount: 0, lastStatus: '' }
    };

    const catTag = (cat) => {
      if (cat === 'female') return { cls: 'bg-pink-500/20 text-pink-200 border-pink-400/50', text: '女聲' };
      if (cat === 'male') return { cls: 'bg-sky-500/20 text-sky-200 border-sky-400/50', text: '男聲' };
      if (cat === 'kid') return { cls: 'bg-amber-500/20 text-amber-200 border-amber-400/50', text: '小孩' };
      return { cls: 'bg-violet-500/20 text-violet-200 border-violet-400/50', text: '卡通' };
    };

    const zhPresetCardsHtml = (zhInfo.presets || []).map((p) => {
      const selected = !zhInfo.randomMode && zhInfo.activePresetId === p.id;
      const tag = catTag(p.category);
      return `
        <button type="button" data-zh-preset="${escapeHtml(p.id)}" class="cube-3d rounded-xl border-2 px-2 py-2 text-left cursor-pointer transition-all ${
          selected
            ? 'border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_0_1px_rgba(52,211,153,0.4)]'
            : 'border-slate-700 bg-slate-900/85 text-slate-200 hover:border-slate-500'
        }">
          <div class="flex items-center justify-between gap-1">
            <span class="text-xs font-black leading-tight truncate">${p.icon} ${escapeHtml(p.name)}</span>
            <span class="shrink-0 px-1.5 py-0.5 rounded-full border text-[9px] font-black ${tag.cls}">${tag.text}</span>
          </div>
          <div class="text-[10px] text-slate-400 font-bold mt-0.5 truncate">${escapeHtml(p.shortLabel)} · Gemini ${escapeHtml(p.geminiVoice)}</div>
        </button>`;
    }).join('');

    const zhDeviceOptionsHtml = [
      `<option value="" ${!zhInfo.preferredZhURI ? 'selected' : ''}>🤖 自動依角色配對裝置台灣男／女聲${zhInfo.activeDeviceName ? `（目前：${escapeHtml(zhInfo.activeDeviceName)}）` : ''}</option>`,
      ...(zhInfo.deviceZhVoices || []).map((v) =>
        `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === zhInfo.preferredZhURI ? 'selected' : ''}>${escapeHtml(v.genderBadge)} · ${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
      )
    ].join('');

    const gm = zhInfo.gemini || {};
    const geminiBadgeHtml = gm.enabled
      ? `<span class="px-2.5 py-0.5 rounded-full border bg-emerald-500/20 border-emerald-400/70 text-emerald-200 text-[11px] font-black">✨ Gemini AI 真人聲已啟用（${escapeHtml(gm.maskedKey)}）</span>`
      : `<span class="px-2.5 py-0.5 rounded-full border bg-sky-500/20 border-sky-400/60 text-sky-200 text-[11px] font-black">📱 免費離線角色模式（免 Key 可用）</span>`;

    const voiceOptionsHtml = vInfo.voices.length
      ? vInfo.voices.map((v) =>
          `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === vInfo.activeURI ? 'selected' : ''}>${escapeHtml(v.badge)} · ${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
        ).join('')
      : '<option value="">系統預設美式英語（en-US）</option>';

    const curStyle = vInfo.style || 'clear';
    const curSentRate = typeof vInfo.sentenceRate === 'number' ? vInfo.sentenceRate : 0.74;
    const curWordRate = typeof vInfo.wordRate === 'number' ? vInfo.wordRate : 0.82;
    const isCustomRate = (vInfo.customRate || 0) >= 0.50;
    const styles = [
      { id: 'slow',    label: '🐢 超慢 (0.60x)', desc: '句 0.60 · 字 0.68' },
      { id: 'clear',   label: '📘 清晰 (0.74x)', desc: '預設推薦' },
      { id: 'natural', label: '🎙️ 標準 (0.90x)', desc: '句 0.90 · 字 0.98' },
      { id: 'fast',    label: '🚀 進階 (1.05x)', desc: '句 1.05 · 字 1.13' }
    ];

    const tierColor = vInfo.activeTier === 'neural'
      ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
      : vInfo.activeTier === 'hd'
        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
        : 'bg-amber-500/20 border-amber-400/70 text-amber-200';

    return `
      <div class="space-y-3">
        <!-- 1. Quick English Speed & Native US Voice Card (Immediate top access) -->
        <div class="rounded-2xl border-2 border-amber-400/55 bg-slate-950/90 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm sm:text-base font-black text-amber-300">🇺🇸 英文發音速度與美式母語聲線（0.50x ～ 1.20x）</h3>
            <span id="activeVoiceTierBadge" class="px-2.5 py-0.5 rounded-full border text-[11px] font-black ${tierColor}">
              ${escapeHtml(vInfo.activeBadge || '🔊 系統預設美式')}${vInfo.activeName ? ` · ${escapeHtml(vInfo.activeName)}` : ''}
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            ${styles.map((s) => `
              <button type="button" data-voice-style="${s.id}" class="cube-3d rounded-xl border-2 px-2 py-1.5 text-left cursor-pointer transition-all ${
                !isCustomRate && curStyle === s.id
                  ? 'border-amber-400 bg-amber-400/20 text-white'
                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500'
              }">
                <div class="text-xs font-black leading-tight">${s.label}</div>
                <div class="text-[10px] text-slate-400 font-bold mt-0.5">${s.desc}</div>
              </button>
            `).join('')}
          </div>

          <div class="rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 flex flex-wrap items-center gap-2.5">
            <span class="text-xs font-black text-amber-300 whitespace-nowrap">🎚️ 英文語速微調</span>
            <input id="usVoiceRateSlider" type="range" min="0.50" max="1.20" step="0.01" value="${curSentRate.toFixed(2)}" class="flex-1 min-w-[140px] accent-amber-400 cursor-pointer" />
            <span id="usVoiceRateLabel" class="text-xs font-black text-white whitespace-nowrap">句子 ${curSentRate.toFixed(2)}x · 單字 ${curWordRate.toFixed(2)}x</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <select id="usVoiceSelect" class="flex-1 min-w-[180px] rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white font-bold">
              ${voiceOptionsHtml}
            </select>
            <button id="testUsVoiceBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-black cursor-pointer">🔊 試聽英文語速</button>
            <button id="testUsSlowBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl bg-emerald-400 border-b-4 border-emerald-600 text-slate-950 text-xs font-black cursor-pointer">🐢 超慢試聽</button>
          </div>
          <div class="text-[11px] text-slate-400 font-bold">
            💡 戰鬥中隨時按左上角 <strong>⏸ 暫停</strong> 也能直接拉動英文速度，或連點兩次 🔊 觸發超慢重唸！
          </div>
        </div>

        <!-- 2. Character & Gemini TTS Voice Selector (Female / Male / Kid / Cartoon) -->
        <div class="rounded-2xl border-2 border-emerald-400/55 bg-slate-950/90 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm sm:text-base font-black text-emerald-300">🎭 中文／角色配音（Google Gemini 男女聲・小孩・卡通）</h3>
            ${geminiBadgeHtml}
          </div>
          <p class="text-xs text-slate-300 font-bold">
            點選任一角色即可<strong>立刻試聽並套用</strong>（句子練習開啟「中譯開」時會用所選角色唸中文）；內建免費離線男女／童音／卡通聲線，填入個人 Gemini API Key 更可解鎖 <strong>Google Gemini 真人級 AI 語音</strong>！
          </p>

          <div class="grid grid-cols-2 md:grid-cols-4 gap-1.5">
            ${zhPresetCardsHtml}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button id="zhVoiceRandomBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl border-2 text-xs font-black cursor-pointer ${
              zhInfo.randomMode
                ? 'bg-violet-500 border-violet-700 text-white'
                : 'bg-slate-800 border-slate-600 text-slate-200 hover:border-slate-400'
            }">🎲 每題隨機換角色：${zhInfo.randomMode ? '開啟' : '關閉'}</button>
            <button id="testZhRoleBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl bg-emerald-400 border-b-4 border-emerald-600 text-slate-950 text-xs font-black cursor-pointer">🔊 試聽目前角色</button>
            <select id="zhDeviceVoiceSelect" class="flex-1 min-w-[190px] rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-[11px] text-white font-bold">
              ${zhDeviceOptionsHtml}
            </select>
          </div>

          <!-- Optional Native Google Gemini TTS Configuration -->
          <div class="rounded-xl bg-slate-900/90 border border-emerald-500/40 p-2.5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <div class="text-xs font-black text-emerald-300">✨ 升級真・Google Gemini AI 語音（選填・金鑰僅存於自己瀏覽器）</div>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-[11px] font-black text-sky-300 underline hover:text-sky-200">前往 Google AI Studio 取得 Key ↗</a>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <input id="geminiApiKeyInput" type="password" autocomplete="off" placeholder="${gm.hasKey ? `已設定本機 Key（${escapeHtml(gm.maskedKey)}），貼上新 Key 可更換` : '貼上 Google AI Studio API Key（AIza...）'}" class="flex-1 min-w-[180px] rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white font-bold placeholder:text-slate-500" />
              <button id="saveGeminiKeyBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-black cursor-pointer">💾 儲存並試聽</button>
              ${gm.hasKey ? '<button id="clearGeminiKeyBtn" type="button" class="cube-3d px-2.5 py-1.5 rounded-xl bg-rose-500/80 border-b-4 border-rose-800 text-white text-xs font-black cursor-pointer">🗑️ 清除 Key</button>' : ''}
            </div>
            <div class="flex flex-wrap items-center gap-2 text-[11px]">
              <label class="flex items-center gap-1 font-bold text-slate-300">
                模型：
                <select id="geminiModelSelect" class="rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-white font-bold">
                  <option value="gemini-3.8-flash-lite-tts" ${gm.model === 'gemini-3.8-flash-lite-tts' ? 'selected' : ''}>gemini-3.8-flash-lite-tts（推薦・低延遲）</option>
                  <option value="gemini-3.8-flash-tts" ${gm.model === 'gemini-3.8-flash-tts' ? 'selected' : ''}>gemini-3.8-flash-tts（錄音室高音質）</option>
                </select>
              </label>
              <label class="flex items-center gap-1 font-bold text-slate-300">
                套用範圍：
                <select id="geminiScopeSelect" class="rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-white font-bold">
                  <option value="zh" ${gm.scope === 'zh' ? 'selected' : ''}>🇹🇼 僅中文句譯（最省額度）</option>
                  <option value="both" ${gm.scope === 'both' ? 'selected' : ''}>🌐 中英文雙語皆用 Gemini</option>
                </select>
              </label>
              ${gm.cacheCount > 0 ? `<span class="text-emerald-300 font-bold">⚡ 已快取 ${gm.cacheCount} 句秒播</span>` : ''}
            </div>
            <div id="geminiStatusMsg" class="text-[11px] font-bold ${gm.lastStatus && gm.lastStatus.startsWith('✅') ? 'text-emerald-300' : gm.lastStatus && gm.lastStatus.startsWith('⚠️') ? 'text-amber-300' : 'text-slate-400'}">
              ${escapeHtml(gm.lastStatus || '未填 Key 時完全免費使用裝置離線角色語音；斷線或額度用盡時也會自動無縫退回離線語音。')}
            </div>
          </div>

          <div class="rounded-xl bg-slate-900/85 border border-slate-700/80 p-2.5 text-[11px] text-slate-300 font-bold space-y-1">
            <div class="text-sky-300 font-black">💡 讓手機／電腦免費離線發音最自然的小秘訣：</div>
            <div>• <strong>電腦／手機最推薦 Microsoft Edge 瀏覽器</strong>：免費內建 <strong>Ava / Andrew（美式）</strong>與 <strong>曉臻 / 曉雨 / 雲哲（台灣男女聲）</strong>神經人聲！</div>
            <div>• <strong>iPhone / iPad</strong>：至「設定 → 輔助使用 → 語音內容 → 聲音」免費下載英文 <strong>Ava (進階版)</strong> 與中文 <strong>美佳 / Siri 台灣男女聲</strong>，重整即自動套用！</div>
            <div>• <strong>Android 手機</strong>：請於「系統設定 → 文字轉語音」選用 <strong>Google 語音服務</strong>，即可啟用 Google 美式與台灣國語神經人聲。</div>
          </div>
        </div>
      </div>`;
  }

  function bindVoicePanelEvents(rerenderFn) {
    // 1. Character / Gemini Voice Preset Events
    modalBody.querySelectorAll('[data-zh-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-zh-preset');
        engine.unlockAudio();
        if (window.setZhVoiceRandom) window.setZhVoiceRandom(false);
        if (window.setZhVoicePreset) window.setZhVoicePreset(pid);
        if (window.speakChineseSample) window.speakChineseSample(null, pid);
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    });

    const randomBtn = $('zhVoiceRandomBtn');
    if (randomBtn) {
      randomBtn.addEventListener('click', () => {
        const info = window.getZhVoiceInfo && window.getZhVoiceInfo();
        const next = !(info && info.randomMode);
        if (window.setZhVoiceRandom) window.setZhVoiceRandom(next);
        engine.triggerHaptic('toggleOn');
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    const testZhBtn = $('testZhRoleBtn');
    if (testZhBtn) {
      testZhBtn.addEventListener('click', () => {
        engine.unlockAudio();
        if (window.speakChineseSample) window.speakChineseSample();
      });
    }

    const zhDeviceSelect = $('zhDeviceVoiceSelect');
    if (zhDeviceSelect) {
      zhDeviceSelect.addEventListener('change', () => {
        engine.unlockAudio();
        if (window.setPreferredZhVoice) window.setPreferredZhVoice(zhDeviceSelect.value);
        if (window.speakChineseSample) window.speakChineseSample();
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    const saveGeminiBtn = $('saveGeminiKeyBtn');
    if (saveGeminiBtn) {
      saveGeminiBtn.addEventListener('click', async () => {
        const input = $('geminiApiKeyInput');
        const statusEl = $('geminiStatusMsg');
        const rawKey = input ? input.value.trim() : '';
        if (rawKey && window.setGeminiTtsConfig) {
          window.setGeminiTtsConfig({ apiKey: rawKey });
        }
        const cur = window.getZhVoiceInfo && window.getZhVoiceInfo();
        if (!cur || !cur.gemini || !cur.gemini.hasKey) {
          if (statusEl) {
            statusEl.textContent = '⚠️ 請先貼上你的 Google AI Studio API Key 再按儲存！';
            statusEl.className = 'text-[11px] font-bold text-amber-300';
          }
          return;
        }
        if (statusEl) {
          statusEl.textContent = '⏳ 正在連線 Google Gemini TTS 試聽測試中…';
          statusEl.className = 'text-[11px] font-bold text-sky-300';
        }
        engine.unlockAudio();
        if (window.testGeminiTtsConnection) {
          await window.testGeminiTtsConnection();
        }
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    const clearGeminiBtn = $('clearGeminiKeyBtn');
    if (clearGeminiBtn) {
      clearGeminiBtn.addEventListener('click', () => {
        if (window.setGeminiTtsConfig) window.setGeminiTtsConfig({ apiKey: '' });
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    const geminiModelSelect = $('geminiModelSelect');
    if (geminiModelSelect) {
      geminiModelSelect.addEventListener('change', () => {
        if (window.setGeminiTtsConfig) window.setGeminiTtsConfig({ model: geminiModelSelect.value });
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    const geminiScopeSelect = $('geminiScopeSelect');
    if (geminiScopeSelect) {
      geminiScopeSelect.addEventListener('change', () => {
        if (window.setGeminiTtsConfig) window.setGeminiTtsConfig({ scope: geminiScopeSelect.value });
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }

    // 2. American English Voice Events
    const speakSampleSentence = (slow = false) => {
      engine.unlockAudio();
      if (window.speakEnglishSequence) {
        window.speakEnglishSequence([
          { type: 'speak', text: 'Please keep our classroom clean and tidy.', isSentence: true },
          { type: 'pause', ms: 650 },
          { type: 'speak', text: 'classroom' }
        ], { slow });
      } else {
        window.speakEnglishWord('Please keep our classroom clean and tidy.', undefined, { slow });
      }
    };

    const voiceSelect = $('usVoiceSelect');
    if (voiceSelect) {
      voiceSelect.addEventListener('change', () => {
        if (window.setPreferredUsVoice) window.setPreferredUsVoice(voiceSelect.value);
        speakSampleSentence(false);
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }
    modalBody.querySelectorAll('[data-voice-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = btn.getAttribute('data-voice-style');
        if (window.setUsVoiceStyle) window.setUsVoiceStyle(st);
        speakSampleSentence(false);
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    });
    const slider = $('usVoiceRateSlider');
    const sliderLbl = $('usVoiceRateLabel');
    if (slider) {
      slider.addEventListener('input', () => {
        const val = parseFloat(slider.value);
        if (Number.isFinite(val) && sliderLbl) {
          const wRate = Math.min(1.25, Math.round((val + 0.08) * 100) / 100);
          sliderLbl.textContent = `句子 ${val.toFixed(2)}x · 單字 ${wRate.toFixed(2)}x`;
        }
      });
      slider.addEventListener('change', () => {
        if (window.setUsVoiceRate) window.setUsVoiceRate(slider.value);
        if (typeof syncPauseSpeedUi === 'function') syncPauseSpeedUi();
        speakSampleSentence(false);
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    }
    const testBtn = $('testUsVoiceBtn');
    if (testBtn) {
      testBtn.addEventListener('click', () => speakSampleSentence(false));
    }
    const testSlowBtn = $('testUsSlowBtn');
    if (testSlowBtn) {
      testSlowBtn.addEventListener('click', () => speakSampleSentence(true));
    }
  }

  function renderVoiceModal() {
    const vInfo = (window.getUsVoiceInfo && window.getUsVoiceInfo()) || { supported: false, activeName: '', activeURI: '', activeTier: 'basic', activeBadge: '🔊 系統預設美式', style: 'natural', voices: [] };
    modalBody.innerHTML = buildVoicePanelHtml(vInfo);
    bindVoicePanelEvents(renderVoiceModal);
  }

  function renderComplianceModal() {
    const curVer = window.CUBEVOCAB_VERSION || '2.4.0';
    const relDate = window.CUBEVOCAB_RELEASE_DATE || '';
    const vInfo = (window.getUsVoiceInfo && window.getUsVoiceInfo()) || { supported: false, activeName: '', activeURI: '', activeTier: 'basic', activeBadge: '🔊 系統預設美式', style: 'natural', voices: [] };

    modalBody.innerHTML = `
      <div class="space-y-3.5 text-xs sm:text-sm">
        <div class="rounded-2xl border-2 border-amber-400/50 bg-slate-950/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs sm:text-sm font-black text-white">
            目前版本：<span class="text-amber-300">v${escapeHtml(curVer)}</span>${relDate ? `（${escapeHtml(relDate)}）` : ''} · <span class="text-emerald-300">固定網址持續進版</span>
          </div>
          <button id="complianceChangelogBtn" type="button" class="cube-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-black cursor-pointer">📋 查看完整更新紀錄</button>
        </div>

        <div class="rounded-2xl border-2 border-emerald-400/50 bg-slate-950/85 p-3.5">
          <h3 class="text-sm sm:text-base font-black text-emerald-300 mb-1.5">📜 原創版權與非關聯聲明（學校推廣安心版）</h3>
          <ul class="space-y-1 text-slate-200 font-bold leading-relaxed list-disc pl-5">
            <li><strong>100% 原創美術與程式</strong>：所有 3D 方塊積木場景、角色、音效、武器名稱與介面均為原創設計，<strong>與任何商業遊戲平台、槍枝廠商、教科書出版社或美語補教機構均無隸屬、授權或合作關係</strong>。</li>
            <li><strong>課綱核心字彙與原創例句</strong>：內建 ${(window.CUBE_VOCAB_BANK || []).length.toLocaleString()} 個分課單字（共 ${Object.keys(window.CUBE_VOCAB_LESSONS || {}).length} 課）係依據教育部 108 課綱國小／國中／高中常用字彙與分級閱讀詞表獨立編整，搭配 <strong>100% 原創生活化例句</strong>，絕無複製任何出版社課文或考題。</li>
            <li><strong>無第三方版權音檔熱連結</strong>：發音全面改用裝置瀏覽器原生標準美式英語（<code class="text-amber-300">en-US</code>）語音介面，無未授權字典音檔盜連爭議。</li>
          </ul>
        </div>

        <div class="rounded-2xl border-2 border-sky-400/50 bg-slate-950/85 p-3.5">
          <h3 class="text-sm sm:text-base font-black text-sky-300 mb-1.5">🛡️ 校園資安與隱私零收集保證</h3>
          <ul class="space-y-1 text-slate-200 font-bold leading-relaxed list-disc pl-5">
            <li><strong>零帳號、零個資、零廣告追蹤</strong>：不需註冊登入、不使用 Cookie、無廣告腳本與第三方追蹤碼，所有積分、錯題與自訂習題僅存於裝置本機 <code class="text-sky-300">localStorage</code>。</li>
            <li><strong>自託管靜態樣式＋嚴格 CSP 防護</strong>：已移除外部動態 CDN 腳本與未宣告外部翻譯連線，頁面啟用嚴格內容安全政策（CSP）與 <code class="text-sky-300">no-referrer</code>，相容校園 TANet 無線網路。</li>
            <li><strong>家長拍照僅在本機運算</strong>：習題照片絕不上傳外部伺服器；可選的本機文字辨識引擎鎖定明確版本並通過 SHA-384 子資源完整性（SRI）校驗，亦提供 100% 純離線手動貼上模式。</li>
            <li><strong>可選語音唸字母射擊（預設關閉）</strong>：聽音拼字模式內的「🎙️ 語音」按鈕預設關閉，僅在使用者主動點擊並授權麥克風時呼叫瀏覽器原生語音辨識介面，本遊戲不錄音、不儲存、亦不上傳任何音訊至第三方遊戲伺服器。</li>
          </ul>
        </div>

        ${buildVoicePanelHtml(vInfo)}

        <div class="rounded-2xl border border-rose-500/40 bg-rose-950/15 p-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-xs sm:text-sm font-black text-rose-300">🗑️ 教室共用平板：一鍵清除本機紀錄</div>
            <div class="text-[11px] text-slate-300 font-bold">清除所有本機積分、錯題、家長習題與護眼計時紀錄（不會影響其他裝置）。</div>
          </div>
          <button id="resetAllLocalDataBtn" type="button" class="cube-3d px-3.5 py-2 rounded-xl bg-rose-500 border-b-4 border-rose-700 text-white text-xs font-black cursor-pointer">🗑️ 清除本機資料</button>
        </div>
      </div>`;

    const changelogBtn = $('complianceChangelogBtn');
    if (changelogBtn) {
      changelogBtn.addEventListener('click', () => {
        openModal('📋 版本更新紀錄（固定網址持續進版）', renderChangelogModal);
      });
    }
    bindVoicePanelEvents(renderComplianceModal);
    const resetAllBtn = $('resetAllLocalDataBtn');
    if (resetAllBtn) {
      let armed = false;
      resetAllBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          resetAllBtn.textContent = '⚠️ 再點一次確認清除';
          return;
        }
        try {
          [
            STORAGE_KEY,
            'cubevocab_us_voice_uri',
            'cubevocab_voice_style',
            'cubevocab_voice_style_v2',
            'cubevocab_voice_rate_custom',
            'cubevocab_cloze_style',
            'cubevocab_cloze_zh',
            'cubevocab_zh_voice_preset',
            'cubevocab_zh_voice_random',
            'cubevocab_zh_voice_uri',
            'cubevocab_gemini_tts_key',
            'cubevocab_gemini_tts_model',
            'cubevocab_gemini_tts_scope',
            'cubevocab_seen_version',
            'cubevocab_playtime_guard_v1'
          ].forEach((k) => localStorage.removeItem(k));
          if (window.setGeminiTtsConfig) window.setGeminiTtsConfig({ apiKey: '' });
          if (window.CubeVocabLeaderboard) window.CubeVocabLeaderboard.clearAll();
        } catch {}
        save = normalizeSave(defaultSave());
        selectedBooks = getWorldPresetBooks('elem');
        applySelectedScene('auto');
        updateLobbyStats();
        syncEquippedSlots();
        applyEyeCareMode();
        if (typeof applyHapticMode === 'function') applyHapticMode();
        modalOverlay.classList.add('hidden');
        showFeedback(true, '✅ 已清除本機所有遊戲與學習紀錄！');
      });
    }
  }

  $('openParentBtn').addEventListener('click', () => openModal('👨‍👩‍👧 家長專區：拍照匯入習題出題', renderParentModal));
  $('openShopBtn').addEventListener('click', () => openModal('🔫 積木武器庫（槍枝欄 ＋ 小刀欄）', () => renderShopModal('all')));
  $('victoryShopBtn').addEventListener('click', () => {
    victoryOverlay.classList.add('hidden');
    returnToLobby();
    openModal('🔫 積木武器庫（槍枝欄 ＋ 小刀欄）', () => renderShopModal('all'));
  });
  $('openDexBtn').addEventListener('click', () => {
    const totalW = (window.CUBE_VOCAB_BANK || []).length.toLocaleString();
    const totalL = Object.keys(window.CUBE_VOCAB_LESSONS || {}).length;
    openModal(`📖 完整 108 課綱國小～高中分課字庫（${totalW} 字・${totalL} 課）`, () => renderDexModal('all', '', 'all'));
  });
  $('openMistakesBtn').addEventListener('click', () => openModal('🧠 艾賓浩斯記憶曲線錯題本', renderMistakesModal));
  if ($('openVoiceBtn')) {
    $('openVoiceBtn').addEventListener('click', () => openModal('🎙️ 語音角色配音與美式發音設定', renderVoiceModal));
  }
  if ($('openComplianceBtn')) {
    $('openComplianceBtn').addEventListener('click', () => openModal('🛡️ 資安隱私、原創版權與語音角色設定', renderComplianceModal));
  }
  const versionBadgeBtn = $('versionBadgeBtn');
  if (versionBadgeBtn) {
    versionBadgeBtn.textContent = `v${window.CUBEVOCAB_VERSION || '2.4.0'}`;
    versionBadgeBtn.addEventListener('click', () => openModal('📋 版本更新紀錄（固定網址持續進版）', renderChangelogModal));
  }

  // ---------- Eye-Care Soft Light Mode (Default ON) ----------
  const eyeCareBtn = $('eyeCareBtn');
  function applyEyeCareMode() {
    const on = save.eyeCare !== false;
    document.body.classList.toggle('eye-care', on);
    if (eyeCareBtn) {
      eyeCareBtn.textContent = on ? '👁️ 護眼開' : '👁️ 護眼關';
      eyeCareBtn.className = 'cube-3d rounded-xl px-2 py-1 text-xs font-black cursor-pointer whitespace-nowrap ' +
        (on
          ? 'bg-emerald-500/90 border-b-4 border-emerald-700 text-slate-950'
          : 'bg-slate-800/90 border-b-4 border-slate-950 text-slate-300');
    }
  }
  if (eyeCareBtn) {
    eyeCareBtn.addEventListener('click', () => {
      save.eyeCare = save.eyeCare === false ? true : false;
      persistSave();
      applyEyeCareMode();
      showFeedback(true, save.eyeCare ? '👁️ 已開啟護眼柔光濾藍光模式！' : '已關閉護眼濾鏡（仍保留 15 分鐘強制休息保護）');
    });
  }
  applyEyeCareMode();

  // ---------- Tactile Haptic Vibration Mode (Default ON, Toggleable Anytime) ----------
  const hapticToggleBtn = $('hapticToggleBtn');
  const pauseHapticBtn = $('pauseHapticBtn');
  function applyHapticMode() {
    const on = save.haptics !== false;
    engine.setHapticsEnabled(on);
    if (hapticToggleBtn) {
      hapticToggleBtn.textContent = on ? '📳 震動開' : '📴 震動關';
      hapticToggleBtn.className = 'px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ' +
        (on
          ? 'bg-amber-400/20 border border-amber-400/60 text-amber-200 hover:text-white'
          : 'bg-slate-800/90 border border-slate-600 text-slate-400 hover:text-white');
    }
    if (pauseHapticBtn) {
      pauseHapticBtn.textContent = on ? '📳 震動：開' : '📴 震動：關';
      pauseHapticBtn.className = 'cube-3d w-full py-2 rounded-2xl font-black text-xs cursor-pointer ' +
        (on
          ? 'bg-amber-400/20 border-2 border-amber-400/70 text-amber-200'
          : 'bg-slate-800 border-2 border-slate-600 text-slate-400');
    }
  }
  function toggleHapticPref() {
    save.haptics = save.haptics === false ? true : false;
    persistSave();
    applyHapticMode();
    if (save.haptics) {
      engine.triggerHaptic('toggleOn');
      showFeedback(true, '📳 已開啟射擊與命中觸覺震動！');
    } else {
      showFeedback(true, '📴 已關閉觸覺震動（教室／安靜模式）');
    }
  }
  if (hapticToggleBtn) hapticToggleBtn.addEventListener('click', toggleHapticPref);
  if (pauseHapticBtn) pauseHapticBtn.addEventListener('click', toggleHapticPref);
  applyHapticMode();

  // ---------- In-Game Pause Menu English Speech Speed Control ----------
  const pauseSpeedSlider = $('pauseSpeedSlider');
  const pauseSpeedLabel = $('pauseSpeedLabel');
  function syncPauseSpeedUi() {
    const info = (window.getUsVoiceInfo && window.getUsVoiceInfo()) || { style: 'clear', customRate: 0, sentenceRate: 0.74, wordRate: 0.82 };
    const sr = typeof info.sentenceRate === 'number' ? info.sentenceRate : 0.74;
    const wr = typeof info.wordRate === 'number' ? info.wordRate : Math.min(1.25, Math.round((sr + 0.08) * 100) / 100);
    if (pauseSpeedSlider) pauseSpeedSlider.value = sr.toFixed(2);
    if (pauseSpeedLabel) pauseSpeedLabel.textContent = `句子 ${sr.toFixed(2)}x · 單字 ${wr.toFixed(2)}x`;
    const isCustom = (info.customRate || 0) >= 0.50;
    document.querySelectorAll('[data-pause-speed]').forEach((btn) => {
      const st = btn.getAttribute('data-pause-speed');
      const active = !isCustom && info.style === st;
      btn.className = 'py-1 rounded-lg border text-[10px] font-black cursor-pointer ' +
        (active
          ? 'bg-sky-400 border-sky-200 text-slate-950'
          : 'bg-slate-800 border-slate-600 text-slate-200 hover:border-sky-400');
    });
  }
  if (pauseSpeedSlider) {
    pauseSpeedSlider.addEventListener('input', () => {
      const val = parseFloat(pauseSpeedSlider.value);
      if (Number.isFinite(val) && pauseSpeedLabel) {
        const wr = Math.min(1.25, Math.round((val + 0.08) * 100) / 100);
        pauseSpeedLabel.textContent = `句子 ${val.toFixed(2)}x · 單字 ${wr.toFixed(2)}x`;
      }
    });
    pauseSpeedSlider.addEventListener('change', () => {
      if (window.setUsVoiceRate) window.setUsVoiceRate(pauseSpeedSlider.value);
      syncPauseSpeedUi();
      if (window.speakEnglishWord) window.speakEnglishWord('Great job! Keep going.');
    });
  }
  document.querySelectorAll('[data-pause-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.getAttribute('data-pause-speed');
      if (window.setUsVoiceStyle) window.setUsVoiceStyle(st);
      syncPauseSpeedUi();
      if (window.speakEnglishWord) window.speakEnglishWord('Great job! Keep going.');
    });
  });
  syncPauseSpeedUi();

  // ---------- 15-Min Play / 5-Min Mandatory Rest / 30-Min Daily Cap Guard ----------
  const playtimeLockOverlay = $('playtimeLockOverlay');
  const lobbyPlaytimePill = $('lobbyPlaytimePill');
  const hudPlaytimePill = $('hudPlaytimePill');
  const playtimeLockIcon = $('playtimeLockIcon');
  const playtimeLockTitle = $('playtimeLockTitle');
  const playtimeLockSubtitle = $('playtimeLockSubtitle');
  const playtimeLockLabel = $('playtimeLockLabel');
  const playtimeLockTimer = $('playtimeLockTimer');
  const playtimeLockBar = $('playtimeLockBar');
  const playtimeLockMeta = $('playtimeLockMeta');
  const playtimeParentGate = $('playtimeParentGate');
  const parentGateQuestion = $('parentGateQuestion');
  const parentGateInput = $('parentGateInput');
  const parentGateActions = $('parentGateActions');

  let parentGateAnswer = 56;
  let postureRemindedSession = false;

  function syncPlaytimeUI(status) {
    const Guard = window.CubePlaytimeGuard;
    if (!Guard) return;
    const st = status || Guard.getStatus();
    const dailyMinUsed = Math.floor(st.dailyPlayedSec / 60);
    const dailyMinMax = Math.round(st.dailyLimitSec / 60);

    if (lobbyPlaytimePill) {
      if (st.blockedReason === 'daily') {
        lobbyPlaytimePill.textContent = `🌙 今日滿 ${dailyMinMax} 分`;
      } else if (st.blockedReason === 'rest') {
        lobbyPlaytimePill.textContent = `👀 休息 ${Guard.formatMMSS(st.restRemainingSec)}`;
      } else {
        lobbyPlaytimePill.textContent = `⏱️ ${Guard.formatMMSS(st.dailyRemainingSec)}｜休 ${Guard.formatMMSS(st.sessionRemainingSec)}`;
      }
    }

    if (hudPlaytimePill) {
      const nextStopSec = Math.min(st.sessionRemainingSec, st.dailyRemainingSec);
      hudPlaytimePill.textContent = `⏱️ ${Guard.formatMMSS(nextStopSec)}`;
      const warn = nextStopSec <= 120;
      hudPlaytimePill.className = 'hidden lg:inline-flex px-2 py-1 rounded-xl bg-slate-950/80 border-2 text-[11px] font-black ' +
        (warn ? 'border-amber-400 text-amber-300 animate-pulse' : 'border-emerald-400/60 text-emerald-300');
    }

    if (!playtimeLockOverlay) return;
    if (!st.blockedReason) {
      playtimeLockOverlay.classList.add('hidden');
      return;
    }

    // Pause/save any active game gracefully before locking
    if (engine.running) {
      returnToLobby();
    }

    playtimeLockOverlay.classList.remove('hidden');
    if (st.blockedReason === 'daily') {
      playtimeLockIcon.textContent = '🌙⭐';
      playtimeLockTitle.textContent = `今日 ${dailyMinMax} 分鐘學習達成！`;
      playtimeLockSubtitle.textContent = '今天已經完成 30 分鐘英文特訓，表現超棒！為了保護視力，今天先收工，明天再來挑戰新武器喔！';
      playtimeLockLabel.textContent = '今日遊玩時間已達上限';
      playtimeLockTimer.textContent = '明日解鎖';
      playtimeLockBar.style.width = '100%';
      playtimeLockMeta.textContent = `今日已學習 ${dailyMinUsed}/${dailyMinMax} 分鐘 · 明日 00:00 自動重置（所有積分與錯題已存檔）`;
    } else {
      playtimeLockIcon.textContent = '👀🌿';
      playtimeLockTitle.textContent = '護眼休息時間到囉！';
      playtimeLockSubtitle.textContent = '已經連續玩滿 15 分鐘囉！讓眼睛看遠方放鬆 5 分鐘，倒數結束就能繼續闖關！';
      playtimeLockLabel.textContent = '強制休息 5 分鐘倒數';
      playtimeLockTimer.textContent = Guard.formatMMSS(st.restRemainingSec);
      const pct = Math.max(0, Math.min(100, Math.round((st.restRemainingSec / Guard.REST_DURATION_SEC) * 100)));
      playtimeLockBar.style.width = `${pct}%`;
      playtimeLockMeta.textContent = `今日累積 ${dailyMinUsed}/${dailyMinMax} 分鐘 · 剩餘可用 ${Guard.formatMMSS(st.dailyRemainingSec)} · 進度已存檔`;
    }
  }

  function openParentGate() {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 6 + Math.floor(Math.random() * 4);
    parentGateAnswer = a * b;
    parentGateQuestion.textContent = `家長數學驗證：請問 ${a} × ${b} = ?`;
    parentGateInput.value = '';
    parentGateActions.classList.add('hidden');
    playtimeParentGate.classList.remove('hidden');
  }

  if ($('playtimeParentUnlockBtn')) {
    $('playtimeParentUnlockBtn').addEventListener('click', openParentGate);
  }
  if ($('parentGateCancelBtn')) {
    $('parentGateCancelBtn').addEventListener('click', () => playtimeParentGate.classList.add('hidden'));
  }
  if ($('parentGateVerifyBtn')) {
    $('parentGateVerifyBtn').addEventListener('click', () => {
      if (Number(parentGateInput.value) === parentGateAnswer) {
        parentGateActions.classList.remove('hidden');
      } else {
        parentGateInput.value = '';
        parentGateQuestion.textContent = '答案不對喔～請家長重新輸入乘法答案：' + parentGateQuestion.textContent.split('請問').pop();
      }
    });
  }
  if ($('parentSkipRestBtn')) {
    $('parentSkipRestBtn').addEventListener('click', () => {
      const st = window.CubePlaytimeGuard.parentSkipRest();
      playtimeParentGate.classList.add('hidden');
      postureRemindedSession = false;
      syncPlaytimeUI(st);
      showFeedback(true, '👨‍👩‍👧 家長已解除本次休息鎖定');
    });
  }
  if ($('parentAdd15Btn')) {
    $('parentAdd15Btn').addEventListener('click', () => {
      const st = window.CubePlaytimeGuard.parentAddBonusMinutes(15);
      playtimeParentGate.classList.add('hidden');
      postureRemindedSession = false;
      syncPlaytimeUI(st);
      showFeedback(true, '👨‍👩‍👧 家長已為今日延長 15 分鐘遊玩時間');
    });
  }
  if ($('parentResetTodayBtn')) {
    $('parentResetTodayBtn').addEventListener('click', () => {
      const st = window.CubePlaytimeGuard.parentResetToday();
      playtimeParentGate.classList.add('hidden');
      postureRemindedSession = false;
      syncPlaytimeUI(st);
      showFeedback(true, '👨‍👩‍👧 已重置今日 30 分鐘護眼計時');
    });
  }

  // Expose UI sync hook so automated verification or console checks stay in sync
  window.syncCubePlaytimeUI = () => syncPlaytimeUI();

  setInterval(() => {
    if (!window.CubePlaytimeGuard) return;
    let st;
    if (engine.running && !engine.paused && !engine.countdownActive) {
      st = window.CubePlaytimeGuard.tickActivePlay(1);
      if (!postureRemindedSession && st.sessionPlayedSec >= 600 && st.sessionPlayedSec < 610) {
        postureRemindedSession = true;
        showFeedback(true, '👀 護眼小提醒：眼睛離螢幕保持 35 公分以上、多眨眼喔！（再 5 分鐘休息）');
      }
      if (st.blockedReason) postureRemindedSession = false;
    } else {
      st = window.CubePlaytimeGuard.getStatus();
    }
    syncPlaytimeUI(st);
  }, 1000);

  updateLobbyStats();
  applyDualHandMode();
  syncPlaytimeUI();
  setInterval(updateLobbyStats, 60000);

  // Subtle toast when a returning user loads a newer release on the same fixed URL
  try {
    const curVer = window.CUBEVOCAB_VERSION || '2.4.0';
    const seenVer = localStorage.getItem('cubevocab_seen_version');
    if (seenVer && seenVer !== curVer) {
      showFeedback(true, `✨ 遊戲已自動進版至 v${curVer}（原網址不變，存檔完整保留）！`);
    }
    localStorage.setItem('cubevocab_seen_version', curVer);
  } catch {}
})();
