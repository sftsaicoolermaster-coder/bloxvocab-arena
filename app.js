(function () {
  'use strict';

  const STORAGE_KEY = 'bloxvocab_arena_kids_v2';
  const RANKS = ['新手積木兵', '單字見習生', '積木神射手', '英文突擊隊長', '黃金單字王', '傳說積木大師'];

  const defaultSave = () => ({
    coins: 80,
    xp: 0,
    stageNumber: 1,
    unlockedWeapons: ['noob_blaster'],
    equippedWeapon: 'noob_blaster',
    mastered: {},
    mistakes: {},
    bestScore: 0,
    totalCorrect: 0,
    totalShots: 0
  });

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      return Object.assign(defaultSave(), JSON.parse(raw));
    } catch {
      return defaultSave();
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
  const modalCoins = $('modalCoins');

  const hudBar = $('hudBar');
  const hudHearts = $('hudHearts');
  const hudStageBadge = $('hudStageBadge');
  const hudCombo = $('hudCombo');
  const hudCoins = $('hudCoins');
  const promptBanner = $('promptBanner');
  const promptMain = $('promptMain');
  const promptSub = $('promptSub');
  const stageDots = $('stageDots');
  const feedbackToast = $('feedbackToast');
  const dualTouchOverlay = $('dualTouchOverlay');
  const turnLeftBtn = $('turnLeftBtn');
  const turnRightBtn = $('turnRightBtn');

  const dualHandPrefToggle = $('dualHandPrefToggle');
  const touchToggleBtn = $('touchToggleBtn');
  const joyBase = $('joyBase');
  const joyKnob = $('joyKnob');
  const touchFireBtn = $('touchFireBtn');
  const touchJumpBtn = $('touchJumpBtn');
  const touchAdsBtn = $('touchAdsBtn');

  let selectedWorld = 'elem';
  let selectedMode = 'arena';

  // Auto-enable dual-hand controls ONLY on actual touch devices (never confuse desktop mouse users!)
  const isRealTouchDevice = () =>
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  let dualHandEnabled = isRealTouchDevice();
  dualHandPrefToggle.checked = dualHandEnabled;

  let toastTimer = null;

  const engine = new window.BloxArenaEngine(canvas, {
    getMistakeWords: () => Object.keys(save.mistakes).filter((w) => save.mistakes[w] > 0),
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
      if (paused) { resetJoystick(); stopFire(); }
    },
    onHudUpdate: (hud) => updateHud(hud),
    onWordResult: (res) => {
      save.totalShots += 1;
      if (res.correct) {
        save.totalCorrect += 1;
        save.coins += res.coins;
        save.mastered[res.target.w] = (save.mastered[res.target.w] || 0) + 1;
        if (save.mistakes[res.target.w]) {
          save.mistakes[res.target.w] -= 1;
          if (save.mistakes[res.target.w] <= 0) delete save.mistakes[res.target.w];
        }
        showFeedback(true, `🎉 答對了！${res.target.w} = ${res.target.zh}  (+${res.coins} 金幣)`);
      } else {
        save.mistakes[res.target.w] = (save.mistakes[res.target.w] || 0) + 1;
        showFeedback(false, `💡 剛才那是 ${res.shot.w}（${res.shot.zh}）喔！再找找「${res.target.zh}」～`);
      }
      persistSave();
      updateLobbyStats();
    },
    onStageComplete: (result) => {
      resetJoystick();
      stopFire();
      hudBar.classList.add('hidden');
      promptBanner.classList.add('hidden');
      dualTouchOverlay.classList.add('hidden');
      turnLeftBtn.classList.add('hidden');
      turnRightBtn.classList.add('hidden');

      save.xp += result.xpEarned;
      if (result.score > save.bestScore) save.bestScore = result.score;
      if (result.victory) save.stageNumber = Math.max(save.stageNumber, result.stageNumber + 1);
      persistSave();
      updateLobbyStats();

      $('victoryStars').textContent = result.victory ? '⭐'.repeat(result.stars) + '☆'.repeat(3 - result.stars) : '💪';
      $('victoryTitle').textContent = result.victory ? `第 ${result.stageNumber} 關過關啦！` : '差一點點就過關囉！';
      $('victorySubtitle').textContent = `獲得 🪙 +${result.coinsEarned} B$ 金幣 · ✨ +${result.xpEarned} 經驗值 · 命中率 ${result.accuracy}%`;
      $('nextStageBtn').textContent = result.victory ? `▶ 挑戰第 ${result.stageNumber + 1} 關！` : `🔄 再挑戰第 ${result.stageNumber} 關！`;

      const wordsToReview = result.stageWords.length > 0 ? result.stageWords : [];
      $('victoryWordChips').innerHTML = wordsToReview.length
        ? wordsToReview.map((w) => `
            <button data-speak="${w.w}" class="rbx-3d px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-sky-400/40 text-xs font-black text-white cursor-pointer flex items-center gap-1.5">
              <span class="text-sky-300">🔊</span><span>${w.w}</span><span class="text-amber-300">${w.zh}</span>
            </button>
          `).join('')
        : '<span class="text-xs text-slate-400">多練習幾次，你很快就會變成單字神射手！</span>';

      $('victoryWordChips').querySelectorAll('[data-speak]').forEach((btn) => {
        btn.addEventListener('click', () => window.speakEnglishWord(btn.getAttribute('data-speak'), 0.88));
      });

      victoryOverlay.classList.remove('hidden');

      if (typeof fetch === 'function' && window.location.protocol.startsWith('http')) {
        fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerName: `Lv.${getLevelInfo().level} 小特攻`,
            score: result.score, accuracy: result.accuracy, wave: result.stageNumber,
            maxCombo: result.maxCombo, grade: result.grade, mode: result.mode
          })
        }).catch(() => {});
      }
    }
  });

  function syncWeapon() {
    const wp = window.BLOX_WEAPONS.find((w) => w.id === save.equippedWeapon) || window.BLOX_WEAPONS[0];
    engine.setWeapon(wp);
  }
  syncWeapon();

  function getLevelInfo() {
    const level = Math.floor(save.xp / 150) + 1;
    const progressPct = Math.round(((save.xp % 150) / 150) * 100);
    return { level, progressPct, title: RANKS[Math.min(RANKS.length - 1, level - 1)] };
  }

  function updateLobbyStats() {
    const { level, progressPct, title } = getLevelInfo();
    $('lobbyLevelBadge').textContent = `Lv.${level}`;
    $('lobbyRankTitle').textContent = title;
    $('lobbyXpBar').style.width = `${Math.max(10, progressPct)}%`;
    $('coinDisplay').textContent = String(save.coins);
    modalCoins.textContent = String(save.coins);
    $('lobbyStageNum').textContent = String(save.stageNumber);
    const mCount = Object.keys(save.mistakes).filter((k) => save.mistakes[k] > 0).length;
    $('mistakeBadge').textContent = String(mCount);
    $('mistakeBadge').classList.toggle('hidden', mCount === 0);
  }

  function showFeedback(isGood, message) {
    feedbackToast.textContent = message;
    feedbackToast.className =
      'pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[80%] rounded-2xl px-4 py-2 text-xs sm:text-sm font-black shadow-xl border-2 text-center ' +
      (isGood ? 'bg-emerald-500 text-slate-950 border-white' : 'bg-amber-400 text-slate-950 border-slate-950');
    feedbackToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => feedbackToast.classList.add('hidden'), 2400);
  }

  function updateHud(hud) {
    hudHearts.textContent = '❤️'.repeat(Math.max(0, hud.hp)) + '🤍'.repeat(Math.max(0, hud.maxHp - hud.hp));
    hudStageBadge.textContent = `第 ${hud.stageNumber} 關`;
    hudCoins.textContent = String(hud.coinsEarned);
    hudCombo.classList.toggle('hidden', hud.combo < 2);
    hudCombo.textContent = `🔥 ${hud.combo} 連擊`;

    let dotsHtml = '';
    for (let i = 0; i < hud.wordsPerStage; i++) {
      const done = i < hud.wordIndex, current = i === hud.wordIndex;
      if (i === hud.wordsPerStage - 1) {
        dotsHtml += `<span class="text-xs sm:text-sm ${done ? 'opacity-100' : current ? 'scale-125' : 'opacity-45'}">👑</span>`;
      } else {
        dotsHtml += `<span class="w-2.5 h-2.5 rounded-full ${done ? 'bg-emerald-500' : current ? 'bg-amber-400 ring-2 ring-slate-900' : 'bg-slate-300'}"></span>`;
      }
    }
    stageDots.innerHTML = dotsHtml;

    const t = hud.targetWord;
    if (!t) return;
    if (hud.mode === 'listen') {
      promptMain.textContent = hud.hintRevealed ? `${t.zh} (${t.w[0].toUpperCase()}...)` : '🔊 聽聲音找單字！';
      promptSub.textContent = hud.hintRevealed ? `音標 ${t.ipa}` : '點 🔊 可以再聽一次喔';
    } else if (hud.mode === 'cloze') {
      promptMain.textContent = t.zh;
      promptSub.textContent = hud.hintRevealed ? `${t.ex} · 首字母「${t.w[0].toUpperCase()}」` : t.ex;
    } else {
      promptMain.textContent = hud.isBossWave ? `👑 BOSS：${t.zh}` : t.zh;
      promptSub.textContent = hud.hintRevealed
        ? `提示：${t.w[0].toUpperCase()}${'_'.repeat(Math.max(1, t.w.length - 1))}  ${t.ipa}`
        : hud.isBossWave ? '連打黃金單字巨人 3 下就過關！' : '點機器人或按 🔥 射擊正確英文！';
    }
  }

  document.querySelectorAll('[data-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedWorld = btn.getAttribute('data-world');
      document.querySelectorAll('[data-world]').forEach((b) => b.setAttribute('data-selected', b === btn ? 'true' : 'false'));
    });
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.getAttribute('data-mode');
      document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('data-selected', b === btn ? 'true' : 'false'));
    });
  });

  async function toggleLandscapeFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (arenaStage.requestFullscreen) await arenaStage.requestFullscreen();
        else if (arenaStage.webkitRequestFullscreen) arenaStage.webkitRequestFullscreen();
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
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

  function applyDualHand() {
    engine.setTouchControlsActive(dualHandEnabled);
    dualHandPrefToggle.checked = dualHandEnabled;
    touchToggleBtn.classList.toggle('bg-sky-500/40', dualHandEnabled);
    if (engine.running) dualTouchOverlay.classList.toggle('hidden', !dualHandEnabled);
  }
  dualHandPrefToggle.addEventListener('change', () => { dualHandEnabled = dualHandPrefToggle.checked; applyDualHand(); });
  touchToggleBtn.addEventListener('click', () => {
    dualHandEnabled = !dualHandEnabled;
    applyDualHand();
    showFeedback(true, dualHandEnabled ? '🕹️ 已顯示雙手觸控搖桿與射擊鍵' : '🖱️ 已隱藏雙手觸控鍵');
  });

  // Clean Non-Blocking Left Joystick Disc
  let joyTouchId = null;
  let joyMouseDown = false;
  const maxJoyRadius = 40;

  function updateJoyFromClient(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    let dx = clientX - (rect.left + rect.width * 0.5);
    let dy = clientY - (rect.top + rect.height * 0.5);
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyRadius && dist > 0) {
      dx = (dx / dist) * maxJoyRadius;
      dy = (dy / dist) * maxJoyRadius;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.setJoystick(dx / maxJoyRadius, -dy / maxJoyRadius);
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
      updateJoyFromClient(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
  }, { passive: false });

  joyBase.addEventListener('touchmove', (e) => {
    e.preventDefault(); e.stopPropagation();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyTouchId) { updateJoyFromClient(t.clientX, t.clientY); break; }
    }
  }, { passive: false });

  const endJoy = (e) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyTouchId) { resetJoystick(); break; }
    }
  };
  joyBase.addEventListener('touchend', endJoy, { passive: true });
  joyBase.addEventListener('touchcancel', endJoy, { passive: true });

  joyBase.addEventListener('mousedown', (e) => {
    e.preventDefault(); e.stopPropagation();
    joyMouseDown = true;
    updateJoyFromClient(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => { if (joyMouseDown) updateJoyFromClient(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (joyMouseDown) resetJoystick(); });

  // Right-Hand FIRE Button (Supports Move-Camera-While-Shooting!)
  let fireTouchId = null, fireLastX = 0, fireLastY = 0;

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
        fireLastX = t.clientX; fireLastY = t.clientY;
        break;
      }
    }
  }, { passive: false });

  touchFireBtn.addEventListener('touchend', (e) => {
    e.stopPropagation();
    for (const t of Array.from(e.changedTouches)) { if (t.identifier === fireTouchId) { stopFire(); break; } }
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
    const mode = overrideMode || selectedMode;
    if (mode === 'mistakes' && !Object.keys(save.mistakes).some((k) => save.mistakes[k] > 0)) {
      showFeedback(true, '🎉 目前沒有錯題！直接開始看中文射英文！');
      selectedMode = 'arena';
    }
    lobbyOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    modalOverlay.classList.add('hidden');
    turnLeftBtn.classList.add('hidden');
    turnRightBtn.classList.add('hidden');

    hudBar.classList.remove('hidden');
    promptBanner.classList.remove('hidden');
    applyDualHand();
    if (dualHandEnabled) dualTouchOverlay.classList.remove('hidden');

    engine.unlockAudio();
    engine.resize();
    engine.startStage({ grade: selectedWorld, topic: 'all', mode: selectedMode, autoSpeak: true, stageNumber: stageNum || save.stageNumber });
  }

  function returnToLobby() {
    resetJoystick();
    stopFire();
    engine.stopGame();
    [hudBar, promptBanner, dualTouchOverlay, pauseOverlay, victoryOverlay, countdownOverlay, turnLeftBtn, turnRightBtn].forEach((el) => el.classList.add('hidden'));
    lobbyOverlay.classList.remove('hidden');
    updateLobbyStats();
  }

  $('startGameBtn').addEventListener('click', () => launchStage(save.stageNumber));
  $('nextStageBtn').addEventListener('click', () => launchStage(save.stageNumber));
  $('restartStageBtn').addEventListener('click', () => launchStage(engine.state.stageNumber));
  $('resumeBtn').addEventListener('click', () => engine.togglePause());
  $('quitMatchBtn').addEventListener('click', returnToLobby);
  $('victoryLobbyBtn').addEventListener('click', returnToLobby);
  $('pauseBtn').addEventListener('click', () => engine.togglePause());
  $('speakBtn').addEventListener('click', () => engine.replayTargetAudio());
  $('hintBtn').addEventListener('click', () => engine.revealHint());

  let muted = false;
  $('muteBtn').addEventListener('click', () => {
    muted = !muted;
    engine.setMuted(muted);
    $('muteBtn').textContent = muted ? '🔇' : '🔊';
  });

  function openModal(title, renderFn) {
    modalTitle.textContent = title;
    modalCoins.textContent = String(save.coins);
    renderFn();
    modalOverlay.classList.remove('hidden');
  }
  $('closeModalBtn').addEventListener('click', () => modalOverlay.classList.add('hidden'));

  function renderShopModal() {
    modalCoins.textContent = String(save.coins);
    modalBody.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${window.BLOX_WEAPONS.map((wp) => {
      const unlocked = save.unlockedWeapons.includes(wp.id);
      const equipped = save.equippedWeapon === wp.id;
      const canBuy = save.coins >= wp.cost;
      const disabled = !unlocked && !canBuy;
      return `
        <div class="rounded-2xl border-2 ${equipped ? 'border-amber-400 bg-amber-950/25' : 'border-slate-700 bg-slate-950/75'} p-4 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="text-base font-black text-white">${wp.name}</span>
              <span class="text-xs font-black px-2 py-0.5 rounded-full ${equipped ? 'bg-amber-400 text-slate-950' : unlocked ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-amber-300'}">${equipped ? '使用中' : unlocked ? '已擁有' : `${wp.cost} B$`}</span>
            </div>
            <div class="h-14 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-2.5">
              <div class="flex items-center gap-1">
                <div style="background:${wp.accentColor}" class="w-4 h-6 rounded-sm"></div>
                <div style="background:${wp.bodyColor}" class="w-24 h-8 rounded-sm border border-white/25 flex items-center px-2">
                  <div style="background:${wp.glowColor}" class="w-full h-2.5 rounded-full"></div>
                </div>
              </div>
            </div>
            <p class="text-xs text-slate-300 font-bold">${wp.desc}</p>
          </div>
          <button data-wp="${wp.id}" ${disabled ? 'disabled' : ''} class="rbx-3d w-full py-2.5 rounded-xl text-sm font-black ${
            equipped ? 'bg-slate-700 text-amber-300 cursor-default'
            : unlocked ? 'bg-sky-500 border-b-4 border-sky-700 text-slate-950 cursor-pointer'
            : canBuy ? 'bg-lime-400 border-b-4 border-emerald-600 text-slate-950 cursor-pointer'
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }">${equipped ? '✅ 裝備中' : unlocked ? '換這把槍' : canBuy ? `🪙 ${wp.cost} B$ 購買` : `還差 ${wp.cost - save.coins} B$`}</button>
        </div>
      `;
    }).join('')}</div>`;

    modalBody.querySelectorAll('[data-wp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-wp'), wp = window.BLOX_WEAPONS.find((x) => x.id === id);
        if (!wp) return;
        if (save.unlockedWeapons.includes(id)) save.equippedWeapon = id;
        else if (save.coins >= wp.cost) { save.coins -= wp.cost; save.unlockedWeapons.push(id); save.equippedWeapon = id; }
        else return;
        persistSave(); syncWeapon(); updateLobbyStats(); renderShopModal();
      });
    });
  }

  function renderDexModal(filterGrade = 'all', query = '') {
    const q = query.trim().toLowerCase();
    const list = window.BLOX_VOCAB_BANK.filter((i) => (filterGrade === 'all' || i.grade === filterGrade) && (!q || i.w.includes(q) || i.zh.includes(q)));
    const elemM = window.BLOX_VOCAB_BANK.filter((w) => w.grade === 'elem' && save.mastered[w.w]).length;
    const jhM = window.BLOX_VOCAB_BANK.filter((w) => w.grade === 'jh' && save.mastered[w.w]).length;

    modalBody.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2 text-xs font-black">
          <span class="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300">🌳 國小已學會 ${elemM}/90</span>
          <span class="px-2.5 py-1 rounded-xl bg-violet-500/20 text-violet-300">🏙️ 國中已學會 ${jhM}/90</span>
        </div>
        <div class="flex items-center gap-1.5">
          <input id="mDexSearch" type="search" value="${q}" placeholder="找單字..." class="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white" />
          <select id="mDexGrade" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white">
            <option value="all" ${filterGrade === 'all' ? 'selected' : ''}>全部(180)</option>
            <option value="elem" ${filterGrade === 'elem' ? 'selected' : ''}>國小(90)</option>
            <option value="jh" ${filterGrade === 'jh' ? 'selected' : ''}>國中(90)</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${list.map((i) => `
          <div class="rounded-xl border border-slate-700 bg-slate-950/75 p-3 flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <div><span class="text-base font-black text-white">${i.w}</span><span class="text-xs text-amber-300 font-bold ml-1.5">${i.zh}</span></div>
              <button data-speak="${i.w}" class="rbx-3d px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊</button>
            </div>
            <div class="text-xs text-slate-400">${i.ipa} · ${i.pos} · ${(save.mastered[i.w] || 0) > 0 ? '⭐'.repeat(Math.min(3, save.mastered[i.w])) : '還沒答對過'}</div>
            <div class="text-xs text-slate-300">${i.ex.replace('___', `<strong class="text-emerald-300">${i.w}</strong>`)}</div>
          </div>
        `).join('')}
      </div>
    `;
    $('mDexSearch').addEventListener('input', (e) => renderDexModal($('mDexGrade').value, e.target.value));
    $('mDexGrade').addEventListener('change', (e) => renderDexModal(e.target.value, $('mDexSearch').value));
    modalBody.querySelectorAll('[data-speak]').forEach((b) => b.addEventListener('click', () => window.speakEnglishWord(b.getAttribute('data-speak'), 0.88)));
  }

  function renderMistakesModal() {
    const keys = Object.keys(save.mistakes).filter((k) => save.mistakes[k] > 0);
    if (!keys.length) {
      modalBody.innerHTML = '<div class="py-10 text-center"><div class="text-5xl mb-2">🎉</div><div class="text-lg font-black text-white">目前完全沒有錯題！</div><p class="text-xs text-slate-400 mt-1">打錯的單字會自動收進這裡，讓你隨時特訓變強！</p></div>';
      return;
    }
    const items = keys.map((w) => ({ word: window.BLOX_VOCAB_BANK.find((b) => b.w === w), count: save.mistakes[w] })).filter((x) => x.word);
    modalBody.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-3">
        <span class="text-xs font-bold text-slate-300">共 ${items.length} 個待複習單字</span>
        <button id="drillNowBtn" class="rbx-3d px-4 py-2 rounded-xl bg-rose-500 border-b-4 border-rose-700 text-white text-xs font-black cursor-pointer">🔥 馬上特訓這些單字！</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${items.map(({ word, count }) => `
          <div class="rounded-xl border-2 border-rose-500/50 bg-rose-950/30 p-3 flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
              <div><span class="text-base font-black text-white">${word.w}</span> <span class="text-amber-300 font-bold text-sm">${word.zh}</span></div>
              <span class="text-xs font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">錯 ${count} 次</span>
            </div>
            <div class="text-xs text-slate-300">${word.ex.replace('___', `<strong class="text-amber-300">${word.w}</strong>`)}</div>
            <div class="flex justify-between pt-1">
              <button data-speak="${word.w}" class="rbx-3d px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊 聽發音</button>
              <button data-clear="${word.w}" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer">已會了</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    $('drillNowBtn').addEventListener('click', () => { selectedMode = 'mistakes'; modalOverlay.classList.add('hidden'); launchStage(save.stageNumber, 'mistakes'); });
    modalBody.querySelectorAll('[data-speak]').forEach((b) => b.addEventListener('click', () => window.speakEnglishWord(b.getAttribute('data-speak'), 0.88)));
    modalBody.querySelectorAll('[data-clear]').forEach((b) => b.addEventListener('click', () => { delete save.mistakes[b.getAttribute('data-clear')]; persistSave(); updateLobbyStats(); renderMistakesModal(); }));
  }

  $('openShopBtn').addEventListener('click', () => openModal('🔫 積木武器商店', renderShopModal));
  $('victoryShopBtn').addEventListener('click', () => { victoryOverlay.classList.add('hidden'); returnToLobby(); openModal('🔫 積木武器商店', renderShopModal); });
  $('openDexBtn').addEventListener('click', () => openModal('📖 國小 & 國中單字圖鑑', () => renderDexModal('all', '')));
  $('openMistakesBtn').addEventListener('click', () => openModal('📕 我的錯題特訓本', renderMistakesModal));

  updateLobbyStats();
  applyDualHand();
})();
