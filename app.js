(function () {
  'use strict';

  const STORAGE_KEY = 'bloxvocab_arena_kids_v4';
  const LEGACY_KEYS = ['bloxvocab_arena_kids_v3', 'bloxvocab_arena_kids_v2'];
  const RANKS = ['新手積木兵', '單字見習生', '積木神射手', '英文突擊隊長', '黃金單字王', '傳說積木大師'];

  const defaultSave = () => ({
    points: 200,
    xp: 0,
    stageNumber: 1,
    unlockedWeapons: ['glock_tactical', 'starter_knife'],
    equippedGun: 'glock_tactical',
    equippedKnife: 'starter_knife',
    activeSlot: 'gun', // 'gun' | 'knife'
    mastered: {},
    mistakes: {},
    bestScore: 0,
    totalCorrect: 0,
    totalShots: 0
  });

  function getWeaponById(id) {
    return window.BLOX_WEAPONS.find((w) => w.id === id) || null;
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = Object.assign(defaultSave(), JSON.parse(raw));
        if (!parsed.unlockedWeapons.includes('glock_tactical')) parsed.unlockedWeapons.push('glock_tactical');
        if (!parsed.unlockedWeapons.includes('starter_knife')) parsed.unlockedWeapons.push('starter_knife');
        if (!getWeaponById(parsed.equippedGun) || getWeaponById(parsed.equippedGun).slot !== 'gun') {
          parsed.equippedGun = 'glock_tactical';
        }
        if (!getWeaponById(parsed.equippedKnife) || getWeaponById(parsed.equippedKnife).slot !== 'knife') {
          parsed.equippedKnife = 'starter_knife';
        }
        if (parsed.activeSlot !== 'gun' && parsed.activeSlot !== 'knife') parsed.activeSlot = 'gun';
        return parsed;
      }
      for (const oldKey of LEGACY_KEYS) {
        const oldRaw = localStorage.getItem(oldKey);
        if (oldRaw) {
          const old = JSON.parse(oldRaw);
          const migrated = defaultSave();
          migrated.points = typeof old.points === 'number' ? old.points : Math.max(200, (old.coins || 0) * 5);
          migrated.xp = old.xp || 0;
          migrated.stageNumber = old.stageNumber || 1;
          migrated.mastered = old.mastered || {};
          migrated.mistakes = old.mistakes || {};
          migrated.bestScore = old.bestScore || 0;
          if (Array.isArray(old.unlockedWeapons)) {
            for (const wid of old.unlockedWeapons) {
              if (getWeaponById(wid) && !migrated.unlockedWeapons.includes(wid)) {
                migrated.unlockedWeapons.push(wid);
              }
            }
          }
          return migrated;
        }
      }
      return defaultSave();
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

  // Dedicated 2-Slot Roblox Hotbar (Slot 1 = Gun, Slot 2 = Knife)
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

  const isRealTouchDevice = () =>
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  let dualHandEnabled = isRealTouchDevice();
  dualHandPrefToggle.checked = dualHandEnabled;

  let toastTimer = null;

  const engine = new window.BloxArenaEngine(canvas, {
    getMistakeWords: () => Object.keys(save.mistakes).filter((w) => save.mistakes[w] > 0),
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
      if (paused) { resetJoystick(); stopFire(); }
    },
    onPlayerHit: (info) => {
      showFeedback(false, `⚠️ ${info.reason}！用搖桿左右移動或跳躍閃躲喔！（剩 ${info.hp} ❤️）`);
    },
    onHudUpdate: (hud) => updateHud(hud),
    onWordResult: (res) => {
      save.totalShots += 1;
      if (res.correct) {
        save.totalCorrect += 1;
        save.points += res.points;
        save.mastered[res.target.w] = (save.mastered[res.target.w] || 0) + 1;
        if (save.mistakes[res.target.w]) {
          save.mistakes[res.target.w] -= 1;
          if (save.mistakes[res.target.w] <= 0) delete save.mistakes[res.target.w];
        }
        showFeedback(true, `🎉 答對了！${res.target.w} = ${res.target.zh}  (+${res.points} 積分 🏆)`);
      } else {
        save.mistakes[res.target.w] = (save.mistakes[res.target.w] || 0) + 1;
        showFeedback(false, `💡 剛才那是 ${res.shot.w}（${res.shot.zh}）喔！再找找「${res.target.zh}」～`);
      }
      persistSave();
      updateLobbyStats();
    },
    onStageComplete: (res) => handleStageComplete(res)
  });

  function syncEquippedSlots() {
    const gun = getWeaponById(save.equippedGun) || window.BLOX_WEAPONS[0];
    const knife = getWeaponById(save.equippedKnife) || window.BLOX_WEAPONS[1];
    const activeWp = save.activeSlot === 'knife' ? knife : gun;

    engine.setWeapon(activeWp);

    // Update Lobby dual-slot labels
    $('lobbyGunLabel').textContent = gun.name;
    $('lobbyKnifeLabel').textContent = knife.name;

    // Update Bottom-Center Roblox 2-Slot Hotbar
    slotGunName.textContent = gun.name;
    slotKnifeName.textContent = knife.name;

    const gunActive = save.activeSlot === 'gun';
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

  function selectWeaponSlot(slot, playSfx = false) {
    if (slot !== 'gun' && slot !== 'knife') return;
    if (save.activeSlot === slot && playSfx) return;
    save.activeSlot = slot;
    persistSave();
    syncEquippedSlots();
    if (playSfx) {
      const wp = slot === 'knife' ? getWeaponById(save.equippedKnife) : getWeaponById(save.equippedGun);
      engine.sfx.playWeapon(wp.isMelee ? wp.soundProfile : 'pistol');
      showFeedback(true, slot === 'knife' ? `🔪 切換小刀欄：${wp.name}` : `🔫 切換槍枝欄：${wp.name}`);
    }
  }

  slotGunBtn.addEventListener('click', (e) => { e.stopPropagation(); selectWeaponSlot('gun', true); });
  slotKnifeBtn.addEventListener('click', (e) => { e.stopPropagation(); selectWeaponSlot('knife', true); });
  syncEquippedSlots();

  function updateLobbyStats() {
    const level = Math.floor(save.xp / 200) + 1;
    const xpPct = Math.round(((save.xp % 200) / 200) * 100);
    $('lobbyLevelBadge').textContent = `Lv.${level}`;
    $('lobbyRankTitle').textContent = RANKS[Math.min(RANKS.length - 1, level - 1)];
    $('lobbyXpBar').style.width = `${Math.max(10, xpPct)}%`;
    $('pointsDisplay').textContent = save.points.toLocaleString();
    modalPoints.textContent = save.points.toLocaleString();
    $('lobbyStageNum').textContent = String(save.stageNumber);

    const mistakeCount = Object.keys(save.mistakes).filter((k) => save.mistakes[k] > 0).length;
    $('mistakeBadge').textContent = String(mistakeCount);
    $('mistakeBadge').classList.toggle('hidden', mistakeCount === 0);
  }

  function showFeedback(isGood, msg) {
    feedbackToast.textContent = msg;
    feedbackToast.className =
      'pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-30 max-w-[82%] rounded-2xl px-4 py-1.5 text-xs sm:text-sm font-black shadow-xl border-2 text-center ' +
      (isGood ? 'bg-emerald-500 text-slate-950 border-white' : 'bg-amber-400 text-slate-950 border-slate-950');
    feedbackToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => feedbackToast.classList.add('hidden'), 2200);
  }

  function updateHud(hud) {
    hudHearts.textContent = '❤️'.repeat(Math.max(0, hud.hp)) + '🤍'.repeat(Math.max(0, hud.maxHp - hud.hp));
    hudStageBadge.textContent = `第 ${hud.stageNumber} 關`;
    hudPoints.textContent = hud.pointsEarned.toLocaleString();
    hudCombo.classList.toggle('hidden', hud.combo < 2);
    hudCombo.textContent = `🔥 ${hud.combo} 連擊`;

    // Clean 10-question progress bar (9 compact dots + Wave 10 Boss crown + counter)
    let dotsHtml = '';
    for (let i = 0; i < hud.wordsPerStage; i++) {
      const isBossDot = i === hud.wordsPerStage - 1;
      const done = i < hud.wordIndex;
      const cur = i === hud.wordIndex;
      if (isBossDot) {
        dotsHtml += `<span class="text-xs ${done ? 'opacity-100' : cur ? 'scale-125' : 'opacity-45'}">👑</span>`;
      } else {
        dotsHtml += `<span class="w-2 h-2 rounded-full ${done ? 'bg-emerald-500' : cur ? 'bg-amber-400 ring-2 ring-slate-900' : 'bg-slate-300'}"></span>`;
      }
    }
    stageDots.innerHTML = dotsHtml;
    stageProgressText.textContent = `${Math.min(hud.wordIndex + 1, hud.wordsPerStage)}/${hud.wordsPerStage}`;

    const target = hud.targetWord;
    if (!target) return;
    if (hud.mode === 'listen') {
      promptMain.textContent = hud.hintRevealed ? `${target.zh} (${target.w[0].toUpperCase()}...)` : '🔊 聽標準發音找單字！';
      promptSub.textContent = hud.hintRevealed ? `音標 ${target.ipa}` : '點 🔊 再聽一次美式發音';
    } else if (hud.mode === 'cloze') {
      promptMain.textContent = target.zh;
      promptSub.textContent = hud.hintRevealed ? `${target.ex} · 首字母「${target.w[0].toUpperCase()}」` : target.ex;
    } else {
      promptMain.textContent = hud.isBossWave ? `👑 隱藏魔王：${target.zh}` : target.zh;
      promptSub.textContent = hud.hintRevealed
        ? `提示：${target.w[0].toUpperCase()}${'_'.repeat(Math.max(1, target.w.length - 1))}  ${target.ipa}`
        : hud.isBossWave
          ? '🕵️ 魔王偽裝在人群裡！找出正確英文連打牠就過關！'
          : engine.weapon.isMelee ? '走近機器人再按 ⚔️ 貼身揮刀！（遠距離請切 [1] 🔫 槍枝）' : '點機器人或按 🔥 射擊正確英文！';
    }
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
    if (res.victory) save.stageNumber = Math.max(save.stageNumber, res.stageNumber + 1);
    persistSave();
    updateLobbyStats();

    $('victoryStars').textContent = res.victory ? '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars) : '💪';
    $('victoryTitle').textContent = res.victory ? `第 ${res.stageNumber} 關（10 題）過關啦！` : '差一點點就過關囉！';
    $('victorySubtitle').textContent =
      `本關獲得 🏆 +${res.pointsEarned.toLocaleString()} 積分（目前共 ${save.points.toLocaleString()} 積分）· 命中率 ${res.accuracy}%`;
    $('nextStageBtn').textContent = res.victory ? `▶ 挑戰第 ${res.stageNumber + 1} 關！` : `🔄 再挑戰第 ${res.stageNumber} 關！`;

    $('victoryWordChips').innerHTML = res.stageWords.length
      ? res.stageWords.map((w) => `
          <button data-speak="${w.w}" class="rbx-3d px-3 py-1.5 rounded-xl bg-slate-800 border-2 border-slate-600 text-xs font-black text-white hover:border-sky-400 cursor-pointer flex items-center gap-1.5">
            <span>🔊</span><span>${w.w}</span><span class="text-sky-300">${w.zh}</span>
          </button>
        `).join('')
      : '<span class="text-xs text-slate-400">再試一次很快就會過關喔！</span>';

    $('victoryWordChips').querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9));
    });

    victoryOverlay.classList.remove('hidden');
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
    weaponHotbar.classList.remove('hidden');
    syncEquippedSlots();
    applyDualHandMode();
    if (dualHandEnabled) dualTouchOverlay.classList.remove('hidden');

    engine.unlockAudio();
    engine.resize();
    engine.startStage({
      grade: selectedWorld,
      topic: 'all',
      mode: selectedMode,
      autoSpeak: true,
      stageNumber: stageNum || save.stageNumber,
      wordsPerStage: 10
    });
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
    modalPoints.textContent = save.points.toLocaleString();
    renderFn();
    modalOverlay.classList.remove('hidden');
  }
  $('closeModalBtn').addEventListener('click', () => modalOverlay.classList.add('hidden'));

  // Tactical Armory Shop Modal (Independent Gun Slot + Knife Slot + High-Value 🏆 Points Redemption!)
  function renderShopModal(cat = activeShopCategory) {
    activeShopCategory = cat;
    modalPoints.textContent = save.points.toLocaleString();
    const eqGun = getWeaponById(save.equippedGun) || window.BLOX_WEAPONS[0];
    const eqKnife = getWeaponById(save.equippedKnife) || window.BLOX_WEAPONS[1];
    const list = cat === 'all'
      ? window.BLOX_WEAPONS
      : window.BLOX_WEAPONS.filter((w) => w.category === cat);

    const loadoutBarHtml = `
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="rounded-2xl bg-slate-950/90 border-2 border-sky-400/60 px-3 py-2 flex items-center justify-between gap-2">
          <div>
            <div class="text-[11px] font-black text-sky-300">[1] 🔫 槍枝欄位</div>
            <div class="text-xs sm:text-sm font-black text-white">${eqGun.name}</div>
          </div>
          <span class="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-[11px] font-black">主武器</span>
        </div>
        <div class="rounded-2xl bg-slate-950/90 border-2 border-pink-400/60 px-3 py-2 flex items-center justify-between gap-2">
          <div>
            <div class="text-[11px] font-black text-pink-300">[2] 🔪 小刀欄位</div>
            <div class="text-xs sm:text-sm font-black text-white">${eqKnife.name}</div>
          </div>
          <span class="px-2 py-0.5 rounded-lg bg-pink-500/20 text-pink-300 text-[11px] font-black">近戰刀</span>
        </div>
      </div>`;

    const tabsHtml = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex flex-wrap items-center gap-1.5">
          ${window.BLOX_WEAPON_CATEGORIES.map((c) => {
            const count = c.id === 'all' ? window.BLOX_WEAPONS.length : window.BLOX_WEAPONS.filter((w) => w.category === c.id).length;
            const active = c.id === cat;
            return `<button data-cat="${c.id}" class="rbx-3d px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border-2 ${
              active ? 'bg-amber-400 text-slate-950 border-white' : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'
            }">${c.label} (${count})</button>`;
          }).join('')}
        </div>
        <span class="text-xs font-bold text-amber-300">🏆 每關 10 題答對約可賺 1,000+ 積分！</span>
      </div>`;

    const cardsHtml = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${list.map((wp) => {
      const unlocked = save.unlockedWeapons.includes(wp.id);
      const isKnife = wp.slot === 'knife';
      const equipped = isKnife ? save.equippedKnife === wp.id : save.equippedGun === wp.id;
      const canRedeem = save.points >= wp.cost;
      const disabled = !unlocked && !canRedeem;

      const badges = [
        isKnife
          ? '<span class="px-1.5 py-0.5 rounded bg-pink-500/25 text-pink-300 text-[11px] font-black">🔪 裝進小刀欄</span>'
          : '<span class="px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[11px] font-black">🔫 裝進槍枝欄</span>'
      ];
      if (wp.damage >= 3) badges.push('<span class="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 text-[11px] font-black">💥 x3 秒殺Boss</span>');
      else if (wp.damage === 2) badges.push('<span class="px-1.5 py-0.5 rounded bg-orange-500/25 text-orange-300 text-[11px] font-black">⚡ x2 破盾</span>');
      if (wp.pellets > 1) badges.push('<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[11px] font-black">5發散彈</span>');
      if (wp.scopeStyle === 'sniper') badges.push('<span class="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[11px] font-black">🎯 狙擊鏡</span>');

      return `
        <div class="rounded-2xl border-2 ${equipped ? 'border-amber-400 bg-amber-950/20 shadow-[0_0_20px_rgba(250,204,21,0.18)]' : 'border-slate-700 bg-slate-950/80'} p-3.5 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-start justify-between gap-2 mb-1.5">
              <div>
                <div class="text-sm sm:text-base font-black text-white leading-tight">${wp.name}</div>
                <div class="text-[11px] font-bold text-slate-400">${wp.enName}</div>
              </div>
              <span class="shrink-0 text-xs font-black px-2 py-0.5 rounded-full ${
                equipped ? 'bg-amber-400 text-slate-950' : unlocked ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-amber-300 border border-amber-400/35'
              }">${equipped ? (isKnife ? '刀欄裝備中' : '槍欄裝備中') : unlocked ? '已擁有' : `🏆 ${wp.cost.toLocaleString()}`}</span>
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

          <button data-wp="${wp.id}" ${disabled ? 'disabled' : ''} class="rbx-3d w-full py-2.5 rounded-xl text-xs sm:text-sm font-black ${
            equipped ? 'bg-slate-700 text-amber-300 cursor-default'
            : unlocked ? (isKnife ? 'bg-pink-400 border-b-4 border-pink-600 text-slate-950 cursor-pointer' : 'bg-sky-400 border-b-4 border-sky-600 text-slate-950 cursor-pointer')
            : canRedeem ? 'bg-gradient-to-b from-lime-400 to-emerald-500 border-b-4 border-emerald-700 text-slate-950 cursor-pointer'
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }">
            ${equipped ? (isKnife ? '✅ 小刀欄裝備中' : '✅ 槍枝欄裝備中')
              : unlocked ? (isKnife ? '🔪 裝備到小刀欄' : '🔫 裝備到槍枝欄')
              : canRedeem ? `🏆 ${wp.cost.toLocaleString()} 積分兌換`
              : `還差 ${(wp.cost - save.points).toLocaleString()} 積分`}
          </button>
        </div>`;
    }).join('')}</div>`;

    modalBody.innerHTML = loadoutBarHtml + tabsHtml + cardsHtml;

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
          engine.sfx.playWeapon(wp.soundProfile);
        } else if (save.points >= wp.cost) {
          save.points -= wp.cost;
          save.unlockedWeapons.push(id);
          if (isKnife) save.equippedKnife = id;
          else save.equippedGun = id;
          engine.sfx.playVictory();
          showFeedback(true, `🎉 兌換成功！「${wp.name}」已裝進${isKnife ? '🔪 小刀欄' : '🔫 槍枝欄'}！`);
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

  function renderDexModal(filterGrade = 'all', query = '') {
    const q = query.trim().toLowerCase();
    const list = window.BLOX_VOCAB_BANK.filter((item) => {
      if (filterGrade !== 'all' && item.grade !== filterGrade) return false;
      if (q && !item.w.includes(q) && !item.zh.includes(q)) return false;
      return true;
    });
    const elemMastered = window.BLOX_VOCAB_BANK.filter((w) => w.grade === 'elem' && save.mastered[w.w]).length;
    const jhMastered = window.BLOX_VOCAB_BANK.filter((w) => w.grade === 'jh' && save.mastered[w.w]).length;

    modalBody.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2 text-xs font-black">
          <span class="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300">🌳 國小 ${elemMastered}/90</span>
          <span class="px-2.5 py-1 rounded-xl bg-violet-500/20 text-violet-300">🏙️ 國中 ${jhMastered}/90</span>
        </div>
        <div class="flex items-center gap-1.5">
          <input id="modalDexSearch" type="search" value="${query}" placeholder="找單字..." class="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white" />
          <select id="modalDexGrade" class="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white">
            <option value="all" ${filterGrade === 'all' ? 'selected' : ''}>全部(180)</option>
            <option value="elem" ${filterGrade === 'elem' ? 'selected' : ''}>國小(90)</option>
            <option value="jh" ${filterGrade === 'jh' ? 'selected' : ''}>國中(90)</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${list.map((item) => `
          <div class="rounded-xl border border-slate-700 bg-slate-950/75 p-3 flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <div><span class="text-base font-black text-white">${item.w}</span> <span class="text-xs text-sky-300 font-bold">${item.zh}</span></div>
              <button data-speak="${item.w}" class="rbx-3d px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊</button>
            </div>
            <div class="text-xs text-slate-400">${item.ipa} · ${item.pos} · ${(save.mastered[item.w] || 0) > 0 ? '⭐'.repeat(Math.min(3, save.mastered[item.w])) : '還沒答對過'}</div>
            <div class="text-xs text-slate-300">${item.ex.replace('___', `<strong class="text-amber-300">${item.w}</strong>`)}</div>
          </div>
        `).join('')}
      </div>`;

    $('modalDexSearch').addEventListener('input', (e) => renderDexModal($('modalDexGrade').value, e.target.value));
    $('modalDexGrade').addEventListener('change', (e) => renderDexModal(e.target.value, $('modalDexSearch').value));
    modalBody.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.unlockAudio();
        window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9);
      });
    });
  }

  function renderMistakesModal() {
    const keys = Object.keys(save.mistakes).filter((k) => save.mistakes[k] > 0);
    if (!keys.length) {
      modalBody.innerHTML = `<div class="py-10 text-center"><div class="text-5xl mb-2">🎉</div><div class="text-lg font-black text-white">目前完全沒有錯題！</div><p class="text-xs text-slate-400 mt-1">打錯的單字會自動收進這裡，讓你隨時特訓變強！</p></div>`;
      return;
    }
    const items = keys.map((w) => ({ word: window.BLOX_VOCAB_BANK.find((b) => b.w === w), count: save.mistakes[w] })).filter((x) => x.word);
    modalBody.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-3">
        <span class="text-xs text-slate-300 font-bold">共 ${items.length} 個待複習單字</span>
        <button id="drillNowBtn" class="rbx-3d px-4 py-2 rounded-xl bg-rose-500 border-b-4 border-rose-700 text-white text-xs font-black cursor-pointer">🔥 馬上特訓這些單字！</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${items.map(({ word, count }) => `
          <div class="rounded-xl border-2 border-rose-500/60 bg-slate-950/75 p-3 flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
              <div><span class="text-base font-black text-white">${word.w}</span> <span class="text-sky-300 font-bold text-sm">${word.zh}</span></div>
              <span class="text-xs font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">錯 ${count} 次</span>
            </div>
            <div class="text-xs text-slate-400">${word.ex.replace('___', `<strong class="text-amber-300">${word.w}</strong>`)}</div>
            <div class="flex justify-between pt-1">
              <button data-speak="${word.w}" class="rbx-3d px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black cursor-pointer">🔊 聽標準發音</button>
              <button data-clear="${word.w}" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer">已會了</button>
            </div>
          </div>
        `).join('')}
      </div>`;

    $('drillNowBtn').addEventListener('click', () => {
      selectedMode = 'mistakes';
      modalOverlay.classList.add('hidden');
      launchStage(save.stageNumber, 'mistakes');
    });
    modalBody.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine.unlockAudio();
        window.speakEnglishWord(btn.getAttribute('data-speak'), 0.9);
      });
    });
    modalBody.querySelectorAll('[data-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        delete save.mistakes[btn.getAttribute('data-clear')];
        persistSave();
        updateLobbyStats();
        renderMistakesModal();
      });
    });
  }

  $('openShopBtn').addEventListener('click', () => openModal('🔫 積木武器庫（槍枝欄 ＋ 小刀欄）', () => renderShopModal('all')));
  $('victoryShopBtn').addEventListener('click', () => {
    victoryOverlay.classList.add('hidden');
    returnToLobby();
    openModal('🔫 積木武器庫（槍枝欄 ＋ 小刀欄）', () => renderShopModal('all'));
  });
  $('openDexBtn').addEventListener('click', () => openModal('📖 國小 & 國中單字圖鑑', () => renderDexModal('all', '')));
  $('openMistakesBtn').addEventListener('click', () => openModal('📕 我的錯題特訓本', renderMistakesModal));

  updateLobbyStats();
  applyDualHandMode();
})();
