(function () {
  'use strict';

  // ===== ROBLOX BLASTER SHOP =====
  window.BLOX_WEAPONS = [
    { id: 'noob_blaster', name: '經典積木槍', cost: 0, bodyColor: '#2563eb', accentColor: '#facc15', glowColor: '#38bdf8', beamColor: '#38bdf8', fireRate: 210, damage: 1, pitch: 660, desc: '超好上手的經典藍黃雷射槍！' },
    { id: 'neon_carbine', name: '霓虹閃電槍', cost: 120, bodyColor: '#312e81', accentColor: '#f472b6', glowColor: '#22d3ee', beamColor: '#f472b6', fireRate: 165, damage: 1, pitch: 840, desc: '炫彩霓虹雷射，連射速度超快！' },
    { id: 'emerald_rail', name: '翡翠狙擊砲', cost: 260, bodyColor: '#065f46', accentColor: '#34d399', glowColor: '#a7f3d0', beamColor: '#10b981', fireRate: 230, damage: 2, pitch: 460, desc: '打 Boss 單字巨人雙倍傷害！' },
    { id: 'blaze_smg', name: '火焰連發槍', cost: 420, bodyColor: '#9a3412', accentColor: '#fb923c', glowColor: '#fde047', beamColor: '#f97316', fireRate: 130, damage: 1, pitch: 920, desc: '超猛火焰連射，手感爽快！' },
    { id: 'golden_dominus', name: '黃金王者砲', cost: 680, bodyColor: '#b45309', accentColor: '#fde047', glowColor: '#e879f9', beamColor: '#facc15', fireRate: 160, damage: 2, pitch: 560, desc: '黃金傳說武器，雙倍破盾又超帥！' }
  ];

  // ===== CHEERFUL WEB AUDIO SYNTHESIZER =====
  class SoundFX {
    constructor() { this.ctx = null; this.muted = false; }
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (C) this.ctx = new C();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    playCountdown(go = false) {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(go ? 880 : 440, t);
      if (go) o.frequency.exponentialRampToValueAtTime(1174.66, t + 0.18);
      g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + (go ? 0.28 : 0.16));
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + (go ? 0.3 : 0.18));
    }
    playLaser(f = 680) {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(140, f * 0.28), t + 0.1);
      g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.12);
    }
    playCorrect(cb = 1) {
      const c = this.ensure(); if (!c) return;
      const n = c.currentTime, b = Math.min(cb, 8) * 30;
      [523.25 + b, 659.25 + b, 783.99 + b, 1046.5 + b].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = n + i * 0.045;
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.16);
      });
    }
    playWrong() {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(240, t); o.frequency.linearRampToValueAtTime(160, t + 0.18);
      g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.21);
    }
    playJump() {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(580, t + 0.12);
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.14);
    }
    playShatter() {
      const c = this.ensure(); if (!c) return;
      const n = c.currentTime;
      [380, 290, 200].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = n + i * 0.028;
        o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.1);
        g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.12);
      });
    }
    playVictory() {
      const c = this.ensure(); if (!c) return;
      const n = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = n + i * 0.08;
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.36);
      });
    }
    playBoss() {
      const c = this.ensure(); if (!c) return;
      const n = c.currentTime;
      [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = n + i * 0.08;
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.24);
      });
    }
  }

  window.speakEnglishWord = function speakEnglishWord(text, rate = 0.9) {
    if (!text || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices() || [];
      const preferred =
        voices.find((v) => /en-US/i.test(v.lang) && /Google|Samantha|Microsoft|Alex/i.test(v.name)) ||
        voices.find((v) => /en-US/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  function shadeHex(hex, factor) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  const BOT_SKINS = [
    { head: '#facc15', torso: '#2563eb', arms: '#facc15', legs: '#22c55e', face: ':D' },
    { head: '#fed7aa', torso: '#ef4444', arms: '#fca5a5', legs: '#1e293b', face: '^_^' },
    { head: '#e0f2fe', torso: '#06b6d4', arms: '#38bdf8', legs: '#0f172a', face: 'O_O' },
    { head: '#fef08a', torso: '#a855f7', arms: '#d8b4fe', legs: '#312e81', face: ':P' },
    { head: '#fde68a', torso: '#10b981', arms: '#6ee7b7', legs: '#064e3b', face: 'B)' },
    { head: '#ffedd5', torso: '#f97316', arms: '#fdba74', legs: '#431407', face: '>:)' }
  ];

  // ===== RESPONSIVE KID-FRIENDLY ROBLOX 3D ENGINE =====
  class BloxArenaEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.sfx = new SoundFX();

      this.running = false;
      this.paused = false;
      this.countdownActive = false;
      this.rafId = null;
      this.idleRafId = null;
      this.lastTime = 0;

      this.player = {
        x: 0,
        y: 1.85,
        z: -11,
        vy: 0,
        yaw: 0,
        pitch: -0.02,
        grounded: true,
        aiming: false,
        adsFactor: 0,
        walkCycle: 0
      };

      this.keys = Object.create(null);
      this.joyX = 0;
      this.joyY = 0;
      this.triggerHeld = false;
      this.touchControlsActive = false;
      this.lastInputWasTouch = false;
      this.mouseX = 0;
      this.mouseY = 0;
      this.hasMousePos = false;
      this.isMouseDragging = false;
      this.mouseDownX = 0;
      this.mouseDownY = 0;
      this.mouseDragMoved = false;

      // Multi-touch right-side drag-to-aim + quick tap-to-shoot
      this.lookTouchId = null;
      this.lookLastX = 0;
      this.lookLastY = 0;
      this.lookStartX = 0;
      this.lookStartY = 0;
      this.lookStartTime = 0;

      this.weapon = window.BLOX_WEAPONS[0];
      this.lastFireAt = 0;
      this.recoil = 0;
      this.muzzleFlash = 0;
      this.damageFlash = 0;
      this.hitFlash = 0;
      this.hitmarker = 0;
      this.hitmarkerColor = '#22c55e';
      this.screenShake = 0;

      this.arenaSize = 20;
      this.obstacles = this.buildArenaObstacles();
      this.skyline = this.buildSkyline();
      this.clouds = this.buildClouds();
      this.bots = [];
      this.beams = [];
      this.particles = [];
      this.floatTexts = [];
      this.jumpPads = [
        { x: -8.5, z: -2, r: 1.8 },
        { x: 8.5, z: -2, r: 1.8 },
        { x: 0, z: 6, r: 2.0 }
      ];

      this.config = { grade: 'elem', topic: 'all', mode: 'arena', autoSpeak: true, stageNumber: 1, wordsPerStage: 5 };
      this.state = {
        stageNumber: 1,
        wordIndex: 0,
        wordsPerStage: 5,
        stageWords: [],
        score: 0,
        coinsEarned: 0,
        hp: 5,
        maxHp: 5,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        shotCount: 0,
        targetWord: null,
        isBossWave: false,
        hintRevealed: false,
        waveTimer: 0
      };

      this.offscreenLeft = false;
      this.offscreenRight = false;

      this.bindEvents();
      this.resize();
      this.startIdleLoop();
    }

    buildArenaObstacles() {
      return [
        { x: -16, y: 0, z: 15, w: 3.4, h: 6.8, d: 3.4, color: '#ef4444' },
        { x: 16, y: 0, z: 15, w: 3.4, h: 6.8, d: 3.4, color: '#3b82f6' },
        { x: -16, y: 0, z: -15, w: 3.4, h: 5.2, d: 3.4, color: '#eab308' },
        { x: 16, y: 0, z: -15, w: 3.4, h: 5.2, d: 3.4, color: '#22c55e' },
        { x: -11, y: 0, z: 4, w: 2.4, h: 1.3, d: 1.8, color: '#f97316' },
        { x: 11, y: 0, z: 4, w: 2.4, h: 1.3, d: 1.8, color: '#06b6d4' },
        { x: -5.2, y: 0, z: 18.8, w: 2.0, h: 5.0, d: 1.8, color: '#475569' },
        { x: 5.2, y: 0, z: 18.8, w: 2.0, h: 5.0, d: 1.8, color: '#475569' },
        { x: 0, y: 4.6, z: 18.8, w: 12.4, h: 1.4, d: 2.0, color: '#38bdf8' }
      ];
    }

    buildSkyline() {
      const colors = ['#60a5fa', '#818cf8', '#38bdf8', '#93c5fd', '#a5b4fc'];
      return Array.from({ length: 14 }, (_, i) => {
        const ang = (i / 14) * Math.PI * 2;
        const dist = 40 + (i % 3) * 6;
        return { x: Math.cos(ang) * dist, y: 0, z: Math.sin(ang) * dist, w: 5 + (i % 4) * 2, h: 9 + (i % 5) * 3.5, d: 5 + ((i + 1) % 3) * 2, color: colors[i % colors.length] };
      });
    }

    buildClouds() {
      return Array.from({ length: 9 }, (_, i) => ({
        x: -42 + i * 10 + (Math.random() * 4 - 2), y: 16 + Math.random() * 6, z: 16 + Math.random() * 26,
        w: 4.8 + Math.random() * 3.2, h: 1.2 + Math.random() * 0.5, d: 2.4 + Math.random() * 1.8, speed: 0.35 + Math.random() * 0.4
      }));
    }

    startIdleLoop() {
      if (this.idleRafId) cancelAnimationFrame(this.idleRafId);
      const loop = () => {
        if (!this.running) {
          this.renderScene(true);
          this.idleRafId = requestAnimationFrame(loop);
        }
      };
      this.idleRafId = requestAnimationFrame(loop);
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => {
        setTimeout(() => this.resize(), 120);
        setTimeout(() => this.resize(), 360);
      });
      window.addEventListener('themechange', () => {
        if (!this.running) this.renderScene(true);
      });

      window.addEventListener('keydown', (e) => {
        if (!this.running || this.countdownActive) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        this.keys[e.code] = true;
        if (e.code === 'Space') { e.preventDefault(); this.jump(); }
        else if (e.code === 'KeyR') this.replayTargetAudio();
        else if (e.code === 'KeyQ') this.revealHint();
        else if (e.code === 'KeyP') this.togglePause();
      });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

      // Mouse: hover aims crosshair cleanly; click shoots immediately; drag pans 3D camera!
      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = e.clientX - rect.left;
        this.mouseY = e.clientY - rect.top;
        this.hasMousePos = true;
        this.lastInputWasTouch = false;

        if (!this.running || this.paused || this.countdownActive) return;
        if (this.isMouseDragging) {
          if (Math.hypot(e.clientX - this.mouseDownX, e.clientY - this.mouseDownY) > 7) {
            this.mouseDragMoved = true;
          }
          if (this.mouseDragMoved) {
            this.addLookDelta(e.movementX * 0.9, e.movementY * 0.9);
          }
        }
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (!this.running || this.paused || this.countdownActive) return;
        const rect = this.canvas.getBoundingClientRect();
        this.mouseX = e.clientX - rect.left;
        this.mouseY = e.clientY - rect.top;
        this.hasMousePos = true;
        this.lastInputWasTouch = false;

        this.isMouseDragging = true;
        this.mouseDownX = e.clientX;
        this.mouseDownY = e.clientY;
        this.mouseDragMoved = false;

        // Immediate responsive shot on left-click directly over a bot!
        if (e.button === 0) {
          const hovered = this.findBotAt(this.mouseX, this.mouseY, 32);
          if (hovered) {
            this.fire(this.mouseX, this.mouseY);
            this.isMouseDragging = false;
          }
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (!this.isMouseDragging) return;
        const wasDrag = this.mouseDragMoved;
        this.isMouseDragging = false;
        // Quick click on empty area still fires a beam for crisp feedback
        if (!wasDrag && e.button === 0 && this.running && !this.paused && !this.countdownActive) {
          this.fire(this.mouseX, this.mouseY);
        }
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Touch on canvas: drag pans camera smoothly; quick tap shoots tapped bot immediately!
      this.canvas.addEventListener('touchstart', (e) => {
        if (!this.running || this.paused || this.countdownActive) return;
        this.lastInputWasTouch = true;
        e.preventDefault();
        for (const touch of Array.from(e.changedTouches)) {
          if (this.lookTouchId === null) {
            this.lookTouchId = touch.identifier;
            this.lookLastX = touch.clientX;
            this.lookLastY = touch.clientY;
            this.lookStartX = touch.clientX;
            this.lookStartY = touch.clientY;
            this.lookStartTime = performance.now();
            break;
          }
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        if (!this.running || this.paused || this.countdownActive || this.lookTouchId === null) return;
        e.preventDefault();
        for (const touch of Array.from(e.changedTouches)) {
          if (touch.identifier === this.lookTouchId) {
            const dx = touch.clientX - this.lookLastX;
            const dy = touch.clientY - this.lookLastY;
            this.lookLastX = touch.clientX;
            this.lookLastY = touch.clientY;
            this.addLookDelta(dx, dy);
            break;
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        if (this.lookTouchId === null) return;
        for (const touch of Array.from(e.changedTouches)) {
          if (touch.identifier === this.lookTouchId) {
            const moved = Math.hypot(touch.clientX - this.lookStartX, touch.clientY - this.lookStartY);
            const elapsed = performance.now() - this.lookStartTime;
            this.lookTouchId = null;
            if (this.running && !this.paused && !this.countdownActive && moved < 28 && elapsed < 380) {
              const rect = this.canvas.getBoundingClientRect();
              this.fire(touch.clientX - rect.left, touch.clientY - rect.top, true);
            }
            break;
          }
        }
      };
      this.canvas.addEventListener('touchend', endLook, { passive: true });
      this.canvas.addEventListener('touchcancel', endLook, { passive: true });
    }

    unlockAudio() {
      this.sfx.ensure();
      if (typeof window.speechSynthesis !== 'undefined') {
        try {
          window.speechSynthesis.getVoices();
        } catch {}
      }
    }

    setJoystick(x, y) {
      this.joyX = Math.max(-1, Math.min(1, Number(x) || 0));
      this.joyY = Math.max(-1, Math.min(1, Number(y) || 0));
    }

    addLookDelta(dx, dy) {
      if (!this.running || this.paused || this.countdownActive) return;
      const locked = this.findBotAt(this.width * 0.5, this.height * 0.5, 48);
      const mult = (this.player.aiming ? 0.5 : 1.0) * (locked ? 0.58 : 1.0);
      this.player.yaw += dx * 0.0046 * mult;
      this.player.pitch = Math.max(-0.32, Math.min(0.32, this.player.pitch - dy * 0.0032 * mult));
    }

    nudgeCameraTowardBots(dir) {
      if (!this.running || this.paused) return;
      this.player.yaw += dir * 0.55;
    }

    setTouchControlsActive(active) {
      this.touchControlsActive = !!active;
    }

    setTriggerHeld(held) {
      this.triggerHeld = !!held;
      if (this.triggerHeld && this.running && !this.paused && !this.countdownActive) {
        this.lastInputWasTouch = true;
        this.fireCenter();
      }
    }

    setAiming(aiming) {
      this.player.aiming = !!aiming;
      if (this.cb.onAimChange) this.cb.onAimChange(this.player.aiming);
    }

    toggleAiming() {
      this.setAiming(!this.player.aiming);
    }

    fireCenter() {
      if (!this.running || this.paused || this.countdownActive) return;
      this.fire(this.width * 0.5, this.height * 0.5, true);
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(280, parent.clientWidth);
      this.height = Math.max(200, parent.clientHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!this.running) this.renderScene(true);
    }

    setWeapon(w) { if (w) this.weapon = w; }
    setMuted(m) { this.sfx.muted = !!m; }

    togglePause() {
      if (!this.running) return;
      this.paused = !this.paused;
      if (this.cb.onPauseChange) this.cb.onPauseChange(this.paused);
    }

    jump() {
      if (!this.running || this.paused || this.countdownActive) return;
      if (this.player.grounded) {
        this.player.vy = 7.6;
        this.player.grounded = false;
        this.sfx.playJump();
      }
    }

    replayTargetAudio() {
      if (this.state.targetWord) {
        window.speakEnglishWord(this.state.targetWord.w, this.state.targetWord.grade === 'elem' ? 0.88 : 0.94);
      }
    }

    revealHint() {
      if (!this.running || this.paused || !this.state.targetWord) return;
      if (!this.state.hintRevealed) {
        this.state.hintRevealed = true;
        this.emitHud();
      }
    }

    startStage(options) {
      this.config = Object.assign({}, this.config, options || {});
      if (this.idleRafId) cancelAnimationFrame(this.idleRafId);

      this.player = { x: 0, y: 1.85, z: -11, vy: 0, yaw: 0, pitch: -0.02, grounded: true, aiming: false, adsFactor: 0, walkCycle: 0 };
      this.state = {
        stageNumber: this.config.stageNumber || 1,
        wordIndex: 0,
        wordsPerStage: 5,
        stageWords: [],
        score: 0,
        coinsEarned: 0,
        hp: 5,
        maxHp: 5,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        shotCount: 0,
        targetWord: null,
        isBossWave: false,
        hintRevealed: false,
        waveTimer: 0
      };

      this.bots = [];
      this.beams = [];
      this.particles = [];
      this.floatTexts = [];
      this.paused = false;
      this.running = true;
      this.countdownActive = true;
      this.lastTime = performance.now();

      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        if (this.running) {
          if (!this.paused) this.update(dt);
          this.renderScene(false);
          this.rafId = requestAnimationFrame(tick);
        }
      };
      this.rafId = requestAnimationFrame(tick);

      // Fast, snappy 3-2-1-GO!
      ['3', '2', '1', 'GO!'].forEach((label, idx) => {
        setTimeout(() => {
          if (!this.running) return;
          const isGo = idx === 3;
          this.sfx.playCountdown(isGo);
          if (this.cb.onCountdown) this.cb.onCountdown(label, isGo);
          if (isGo) {
            this.countdownActive = false;
            this.spawnWave();
            setTimeout(() => {
              if (this.cb.onCountdown) this.cb.onCountdown(null, false);
            }, 460);
          }
        }, idx * 520);
      });
    }

    stopGame() {
      this.running = false;
      this.paused = false;
      this.countdownActive = false;
      this.player.aiming = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.startIdleLoop();
    }

    getCandidatePool() {
      const bank = window.BLOX_VOCAB_BANK || [];
      let pool = bank.slice();
      if (this.config.mode === 'mistakes' && this.cb.getMistakeWords) {
        const mw = this.cb.getMistakeWords();
        if (mw && mw.length > 0) pool = bank.filter((i) => mw.includes(i.w));
      } else {
        if (this.config.grade === 'elem') pool = pool.filter((i) => i.grade === 'elem');
        else if (this.config.grade === 'jh') pool = pool.filter((i) => i.grade === 'jh');
      }
      return pool.length > 0 ? pool : bank;
    }

    pickDistractors(target, count) {
      const bank = window.BLOX_VOCAB_BANK || [];
      const sameGrade = bank.filter((i) => i.w !== target.w && i.grade === target.grade);
      const sameTopic = sameGrade.filter((i) => i.topic === target.topic);
      const chosen = [];
      const addU = (arr) => {
        for (const item of arr.slice().sort(() => Math.random() - 0.5)) {
          if (chosen.length >= count) break;
          if (!chosen.some((c) => c.w === item.w)) chosen.push(item);
        }
      };
      if (sameTopic.length) addU(sameTopic.slice(0, Math.max(1, count - 1)));
      addU(sameGrade);
      addU(bank.filter((i) => i.w !== target.w));
      return chosen.slice(0, count);
    }

    spawnWave() {
      const pool = this.getCandidatePool();
      const used = new Set(this.state.stageWords.map((w) => w.w));
      let filtered = pool.filter((i) => !used.has(i.w));
      if (!filtered.length) filtered = pool.filter((i) => !this.state.targetWord || i.w !== this.state.targetWord.w);
      if (!filtered.length) filtered = pool;

      const target = filtered[Math.floor(Math.random() * filtered.length)];
      const isBoss = this.state.wordIndex === this.state.wordsPerStage - 1;
      const distractorCount = isBoss ? 2 : this.state.stageNumber <= 1 ? 2 : 3;
      const words = [target, ...this.pickDistractors(target, distractorCount)].sort(() => Math.random() - 0.5);

      this.state.targetWord = target;
      this.state.isBossWave = isBoss;
      this.state.hintRevealed = false;
      this.state.waveTimer = 0;

      const fwdX = Math.sin(this.player.yaw);
      const fwdZ = Math.cos(this.player.yaw);
      const rightX = Math.cos(this.player.yaw);
      const rightZ = -Math.sin(this.player.yaw);

      // Well-separated lanes so word labels NEVER crowd or overlap!
      const laneSpacing = words.length === 3 ? 5.6 : 4.7;
      this.bots = words.map((wordObj, idx) => {
        const isCorrect = wordObj.w === target.w;
        const offsetIndex = idx - (words.length - 1) * 0.5;
        const lateral = offsetIndex * laneSpacing;
        const dist = 12.6 + (idx % 2) * 2.0;

        const bx = Math.max(-15, Math.min(15, this.player.x + fwdX * dist + rightX * lateral));
        const bz = Math.max(-15, Math.min(15, this.player.z + fwdZ * dist + rightZ * lateral));

        const scale = isBoss && isCorrect ? 1.4 : 1.04;
        const maxHp = isBoss && isCorrect ? 3 : 1;
        const skin =
          isBoss && isCorrect
            ? { head: '#fde047', torso: '#d97706', arms: '#facc15', legs: '#78350f', face: '>_<' }
            : BOT_SKINS[(idx + this.state.wordIndex + this.state.stageNumber) % BOT_SKINS.length];

        const speedBase = isBoss ? 0.75 : Math.min(1.25, 0.72 + this.state.stageNumber * 0.08);
        return {
          id: `${this.state.stageNumber}-${this.state.wordIndex}-${idx}-${wordObj.w}`,
          word: wordObj,
          isCorrect,
          isBoss: isBoss && isCorrect,
          dimmed: false,
          x: bx,
          y: 0,
          z: bz,
          homeX: bx,
          vx: (idx % 2 === 0 ? 1 : -1) * speedBase,
          vz: (Math.random() - 0.5) * 0.3,
          scale,
          hp: maxHp,
          maxHp,
          skin,
          walkPhase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          hopOffset: 0,
          screenBox: null
        };
      });

      if (isBoss) this.sfx.playBoss();
      if (this.config.autoSpeak || this.config.mode === 'listen') {
        setTimeout(() => {
          if (this.running && !this.paused && this.state.targetWord === target) this.replayTargetAudio();
        }, 160);
      }
      this.emitHud();
    }

    emitHud() {
      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          ...this.state,
          mode: this.config.mode,
          aiming: this.player.aiming,
          offscreenLeft: this.offscreenLeft,
          offscreenRight: this.offscreenRight,
          accuracy: this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 100
        });
      }
    }

    findBotAt(aimX, aimY, pad) {
      let hitBot = null;
      let closestDist = Infinity;
      for (const bot of this.bots) {
        const b = bot.screenBox;
        if (!b || bot.dimmed) continue;
        if (aimX >= b.x1 - pad && aimX <= b.x2 + pad && aimY >= b.y1 - pad && aimY <= b.y2 + pad) {
          const d = Math.hypot(aimX - b.cx, aimY - b.cy);
          if (d < closestDist) {
            closestDist = d;
            hitBot = bot;
          }
        }
      }
      return hitBot;
    }

    update(dt) {
      this.state.waveTimer += dt;
      this.player.adsFactor += ((this.player.aiming ? 1 : 0) - this.player.adsFactor) * Math.min(1, dt * 14);
      this.recoil = Math.max(0, this.recoil - dt * 6);
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 11);
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);
      this.hitmarker = Math.max(0, this.hitmarker - dt * 4.5);
      this.screenShake = Math.max(0, this.screenShake - dt * 18);

      if (this.countdownActive) return;

      const ts = this.player.aiming ? 1.2 : 2.1;
      if (this.keys['ArrowLeft']) this.player.yaw -= ts * dt;
      if (this.keys['ArrowRight']) this.player.yaw += ts * dt;

      let moveF = 0, moveR = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveF += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveF -= 1;
      if (this.keys['KeyD']) moveR += 1;
      if (this.keys['KeyA']) moveR -= 1;
      if (Math.abs(this.joyX) > 0.08 || Math.abs(this.joyY) > 0.08) {
        moveR += this.joyX;
        moveF += this.joyY;
      }

      if (this.triggerHeld) this.fireCenter();

      const speed = this.player.aiming ? 4.8 : 7.6;
      if (moveF !== 0 || moveR !== 0) {
        const len = Math.hypot(moveF, moveR);
        const mag = Math.min(1, len);
        moveF = (moveF / len) * mag;
        moveR = (moveR / len) * mag;
        const bound = this.arenaSize - 2.0;
        this.player.x = Math.max(-bound, Math.min(bound, this.player.x + (Math.sin(this.player.yaw) * moveF + Math.cos(this.player.yaw) * moveR) * speed * dt));
        this.player.z = Math.max(-bound, Math.min(bound, this.player.z + (Math.cos(this.player.yaw) * moveF - Math.sin(this.player.yaw) * moveR) * speed * dt));
        this.player.walkCycle += dt * 10 * mag;
      }

      this.player.vy -= 19.5 * dt;
      this.player.y += this.player.vy * dt;
      if (this.player.y <= 1.85) {
        this.player.y = 1.85;
        this.player.vy = 0;
        this.player.grounded = true;
      }

      for (const pad of this.jumpPads) {
        if (Math.hypot(this.player.x - pad.x, this.player.z - pad.z) < pad.r && this.player.y < 2.2) {
          this.player.vy = 11.2;
          this.player.grounded = false;
          this.sfx.playJump();
        }
      }

      for (const c of this.clouds) {
        c.x += c.speed * dt;
        if (c.x > 48) c.x = -48;
      }

      const prevLeft = this.offscreenLeft;
      const prevRight = this.offscreenRight;
      this.offscreenLeft = false;
      this.offscreenRight = false;
      const cosY = Math.cos(this.player.yaw);
      const sinY = Math.sin(this.player.yaw);

      for (const bot of this.bots) {
        bot.walkPhase += dt * (bot.isBoss ? 5.0 : 6.4);
        bot.hitFlash = Math.max(0, bot.hitFlash - dt * 5);
        bot.x += bot.vx * dt;
        bot.z += bot.vz * dt;

        // Keep each bot inside its own clean lane (+/- 1.5) so labels don't collide!
        if (Math.abs(bot.x - bot.homeX) > 1.5 || bot.x < -15 || bot.x > 15) {
          bot.vx *= -1;
          bot.x = Math.max(-15, Math.min(15, bot.x));
        }
        if (bot.z < -13 || bot.z > 15.5) {
          bot.vz *= -1;
          bot.z = Math.max(-13, Math.min(15.5, bot.z));
        }

        const dx = bot.x - this.player.x;
        const dz = bot.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 7.2 && dist > 0.01) {
          bot.x += (dx / dist) * 3.0 * dt;
          bot.z += (dz / dist) * 3.0 * dt;
        }
        bot.hopOffset = Math.abs(Math.sin(bot.walkPhase)) * 0.14;

        if (!bot.dimmed) {
          const rx = dx * cosY - dz * sinY;
          const rz = dx * sinY + dz * cosY;
          if (rz <= 0.5 || Math.abs(rx) > rz * 0.82) {
            if (rx < 0) this.offscreenLeft = true;
            else this.offscreenRight = true;
          }
        }
      }

      if (prevLeft !== this.offscreenLeft || prevRight !== this.offscreenRight) {
        if (this.cb.onEdgeArrows) this.cb.onEdgeArrows(this.offscreenLeft, this.offscreenRight);
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.vy -= 17 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < p.size * 0.5) { p.y = p.size * 0.5; p.vy = -p.vy * 0.45; p.vx *= 0.78; p.vz *= 0.78; }
        p.life -= dt; if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        this.floatTexts[i].y -= 48 * dt;
        this.floatTexts[i].life -= dt;
        if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
      }
    }

    fire(aimX, aimY, fromCenterReticle = false) {
      if (this.countdownActive) return;
      const now = performance.now();
      if (now - this.lastFireAt < this.weapon.fireRate) return;
      this.lastFireAt = now;

      this.recoil = 1.0;
      this.muzzleFlash = 1.0;
      this.sfx.playLaser(this.weapon.pitch);

      const muzzleX = this.player.adsFactor > 0.5 ? this.width * 0.5 : this.width * 0.72;
      const muzzleY = this.player.adsFactor > 0.5 ? this.height * 0.64 : this.height * 0.82;

      // Generous magnetic lock-on radius when using the right-hand FIRE button!
      const pad = fromCenterReticle ? 58 : 30;
      const hitBot = this.findBotAt(aimX, aimY, pad);

      const endX = hitBot ? hitBot.screenBox.cx : aimX;
      const endY = hitBot ? hitBot.screenBox.cy : aimY;

      this.beams.push({ x1: muzzleX, y1: muzzleY, x2: endX, y2: endY, color: this.weapon.beamColor, life: 0.15, maxLife: 0.15 });

      if (!hitBot) return;
      this.state.shotCount += 1;

      if (hitBot.isCorrect) {
        hitBot.hp -= this.weapon.damage;
        hitBot.hitFlash = 1.0;
        this.hitmarker = 1.0;
        this.hitmarkerColor = '#22c55e';
        this.hitFlash = 0.45;

        if (hitBot.hp > 0) {
          this.sfx.playCorrect(this.state.combo + 1);
          this.spawnShatter(hitBot.x, 1.8 * hitBot.scale, hitBot.z, '#fde047', 12);
          this.floatTexts.push({ x: endX, y: endY - 26, text: `再打 ${hitBot.hp} 下破盾！`, color: '#facc15', life: 0.9 });
          return;
        }

        this.state.correctCount += 1;
        this.state.combo += 1;
        this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);

        const comboMult = Math.min(4, 1 + Math.floor(this.state.combo / 2));
        const points = 100 * comboMult + (hitBot.isBoss ? 250 : 0);
        const coins = (hitBot.isBoss ? 35 : 15) + Math.min(15, this.state.combo * 2);

        this.state.score += points;
        this.state.coinsEarned += coins;
        this.state.stageWords.push(hitBot.word);

        this.sfx.playCorrect(this.state.combo);
        this.sfx.playShatter();
        this.spawnShatter(hitBot.x, 1.6 * hitBot.scale, hitBot.z, hitBot.skin.torso, hitBot.isBoss ? 28 : 16);
        this.spawnShatter(hitBot.x, 2.4 * hitBot.scale, hitBot.z, hitBot.skin.head, 10);

        this.floatTexts.push({ x: endX, y: endY - 22, text: `答對啦！+${points} ⭐`, color: '#4ade80', life: 1.1 });

        const masteredWord = hitBot.word;
        if (this.cb.onWordResult) {
          this.cb.onWordResult({ correct: true, target: masteredWord, shot: masteredWord, points, coins, combo: this.state.combo, isBoss: hitBot.isBoss });
        }

        if (this.config.autoSpeak) window.speakEnglishWord(masteredWord.w, 0.92);

        this.state.wordIndex += 1;
        if (this.state.wordIndex >= this.state.wordsPerStage) {
          this.bots = [];
          this.sfx.playVictory();
          this.emitHud();
          setTimeout(() => {
            if (!this.running) return;
            this.running = false;
            this.player.aiming = false;
            const accuracy = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 100;
            const stars = this.state.hp >= 4 ? 3 : this.state.hp >= 2 ? 2 : 1;
            if (this.cb.onStageComplete) {
              this.cb.onStageComplete({
                victory: true, stars, stageNumber: this.state.stageNumber, score: this.state.score,
                coinsEarned: this.state.coinsEarned, xpEarned: 60 + stars * 25, accuracy,
                maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(),
                grade: this.config.grade, mode: this.config.mode
              });
            }
          }, 680);
        } else {
          this.spawnWave();
        }
      } else {
        this.state.combo = 0;
        this.state.hp = Math.max(0, this.state.hp - 1);
        this.damageFlash = 0.7;
        this.screenShake = 6;
        this.hitmarker = 1.0;
        this.hitmarkerColor = '#ef4444';
        hitBot.hitFlash = 1.0;
        hitBot.dimmed = true;

        this.sfx.playWrong();
        this.floatTexts.push({ x: endX, y: endY - 18, text: `${hitBot.word.w} = ${hitBot.word.zh}`, color: '#fde047', life: 1.4 });

        if (this.cb.onWordResult) {
          this.cb.onWordResult({ correct: false, target: this.state.targetWord, shot: hitBot.word, points: 0, coins: 0, combo: 0 });
        }
        this.emitHud();

        if (this.state.hp <= 0) {
          this.running = false;
          this.player.aiming = false;
          const accuracy = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 0;
          if (this.cb.onStageComplete) {
            this.cb.onStageComplete({
              victory: false, stars: 0, stageNumber: this.state.stageNumber, score: this.state.score,
              coinsEarned: this.state.coinsEarned, xpEarned: 25, accuracy,
              maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(),
              grade: this.config.grade, mode: this.config.mode
            });
          }
        }
      }
    }

    spawnShatter(x, y, z, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 0.9, y: y + (Math.random() - 0.5) * 0.9, z: z + (Math.random() - 0.5) * 0.9,
          vx: (Math.random() - 0.5) * 9, vy: 3.5 + Math.random() * 6, vz: (Math.random() - 0.5) * 9,
          size: 0.24 + Math.random() * 0.24, color, life: 0.75 + Math.random() * 0.5
        });
      }
    }

    project(wx, wy, wz, cam, fov) {
      const dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z;
      const cY = Math.cos(cam.yaw), sY = Math.sin(cam.yaw);
      const rx = dx * cY - dz * sY, rz1 = dx * sY + dz * cY;
      const cP = Math.cos(cam.pitch), sP = Math.sin(cam.pitch);
      const ry = dy * cP - rz1 * sP, rz = dy * sP + rz1 * cP;
      if (rz <= 0.35) return null;
      const scale = fov / rz;
      return { x: this.width * 0.5 + rx * scale, y: this.height * 0.5 - ry * scale, z: rz, scale };
    }

    pushBox(queue, cx, bottomY, cz, w, h, d, baseColor, cam, fov, opts) {
      const hw = w * 0.5, hd = d * 0.5, y0 = bottomY, y1 = bottomY + h;
      const raw = [
        [cx - hw, y0, cz - hd], [cx + hw, y0, cz - hd], [cx + hw, y1, cz - hd], [cx - hw, y1, cz - hd],
        [cx - hw, y0, cz + hd], [cx + hw, y0, cz + hd], [cx + hw, y1, cz + hd], [cx - hw, y1, cz + hd]
      ];
      const pts = raw.map((v) => this.project(v[0], v[1], v[2], cam, fov));
      if (pts.some((p) => !p)) return null;

      const faces = [
        { idx: [3, 2, 1, 0], shade: 0.94, normal: [0, 0, -1], isFront: true },
        { idx: [6, 7, 4, 5], shade: 0.72, normal: [0, 0, 1] },
        { idx: [7, 3, 0, 4], shade: 0.82, normal: [-1, 0, 0] },
        { idx: [2, 6, 5, 1], shade: 0.86, normal: [1, 0, 0] },
        { idx: [7, 6, 2, 3], shade: 1.14, normal: [0, 1, 0] },
        { idx: [0, 1, 5, 4], shade: 0.60, normal: [0, -1, 0] }
      ];

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, sumZ = 0;
      for (const p of pts) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        sumZ += p.z;
      }

      for (const f of faces) {
        const fcX = (raw[f.idx[0]][0] + raw[f.idx[2]][0]) * 0.5;
        const fcY = (raw[f.idx[0]][1] + raw[f.idx[2]][1]) * 0.5;
        const fcZ = (raw[f.idx[0]][2] + raw[f.idx[2]][2]) * 0.5;
        if ((cam.x - fcX) * f.normal[0] + (cam.y - fcY) * f.normal[1] + (cam.z - fcZ) * f.normal[2] <= 0) continue;
        const poly = f.idx.map((i) => pts[i]);
        queue.push({
          type: 'face',
          z: (poly[0].z + poly[1].z + poly[2].z + poly[3].z) * 0.25,
          poly,
          color: opts && opts.flash ? '#ffffff' : shadeHex(baseColor, f.shade),
          alpha: opts && opts.dimmed ? 0.36 : 1,
          stroke: opts && opts.noStroke ? null : 'rgba(15,23,42,0.2)',
          faceLabel: f.isFront && opts && opts.faceText ? opts.faceText : null
        });
      }
      return { x1: minX, y1: minY, x2: maxX, y2: maxY, z: sumZ / 8 };
    }

    renderScene(idleMode) {
      const ctx = this.ctx, w = this.width, h = this.height;
      if (!w || !h) return;

      const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
      const tNow = performance.now() * 0.001;

      const cam = {
        x: idleMode ? Math.sin(tNow * 0.28) * 3.5 : this.player.x,
        y: idleMode ? 2.4 : this.player.y + Math.sin(this.player.walkCycle) * 0.04,
        z: idleMode ? -10 : this.player.z,
        yaw: idleMode ? Math.sin(tNow * 0.28) * -0.22 : this.player.yaw,
        pitch: idleMode ? -0.06 : this.player.pitch
      };
      const fov = Math.min(w, h) * 0.92 * (1 + this.player.adsFactor * 0.45);

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Bright Sunny Roblox Skybox
      const horizonY = h * 0.5 + Math.tan(cam.pitch) * fov;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY));
      skyGrad.addColorStop(0, '#0ea5e9'); skyGrad.addColorStop(0.6, '#7dd3fc'); skyGrad.addColorStop(1, '#f0f9ff');
      ctx.fillStyle = skyGrad; ctx.fillRect(-12, -12, w + 24, h + 24);

      const sunProj = this.project(cam.x + 26, 32, cam.z + 52, cam, fov);
      if (sunProj) {
        ctx.fillStyle = '#fef08a'; ctx.fillRect(sunProj.x - 24, sunProj.y - 24, 48, 48);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.35)'; ctx.fillRect(sunProj.x - 36, sunProj.y - 36, 72, 72);
      }

      // Ground
      const groundTop = Math.max(0, Math.min(h, horizonY));
      const grassGrad = ctx.createLinearGradient(0, groundTop, 0, h);
      grassGrad.addColorStop(0, '#65a30d'); grassGrad.addColorStop(0.25, '#4d7c0f'); grassGrad.addColorStop(1, '#365314');
      ctx.fillStyle = grassGrad; ctx.fillRect(-12, groundTop, w + 24, h - groundTop + 24);

      // 2. Studded Baseplate
      const tileSize = 4, half = this.arenaSize;
      for (let gx = -half; gx < half; gx += tileSize) {
        for (let gz = -half; gz < half; gz += tileSize) {
          const p0 = this.project(gx, 0, gz, cam, fov), p1 = this.project(gx + tileSize, 0, gz, cam, fov);
          const p2 = this.project(gx + tileSize, 0, gz + tileSize, cam, fov), p3 = this.project(gx, 0, gz + tileSize, cam, fov);
          if (!p0 || !p1 || !p2 || !p3) continue;
          const checker = (Math.floor((gx + half) / tileSize) + Math.floor((gz + half) / tileSize)) % 2 === 0;
          const isCenter = Math.abs(gx + 2) < 12 && Math.abs(gz + 2) < 12;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.closePath();
          ctx.fillStyle = isCenter ? (checker ? '#cbd5e1' : '#b8c4d4') : (checker ? '#65b84b' : '#58a840');
          ctx.fill(); ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 1; ctx.stroke();
          const avgZ = (p0.z + p1.z + p2.z + p3.z) * 0.25;
          if (avgZ < 20) {
            const rad = Math.max(1.4, Math.min(5, 22 / avgZ));
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath(); ctx.ellipse((p0.x + p2.x) * 0.5, (p0.y + p2.y) * 0.5, rad * 1.4, rad * 0.75, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      for (const pad of this.jumpPads) {
        const p = this.project(pad.x, 0.06, pad.z, cam, fov);
        if (!p) continue;
        const r = Math.max(8, p.scale * pad.r);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      }

      const queue = [];
      for (const s of this.skyline) this.pushBox(queue, s.x, s.y, s.z, s.w, s.h, s.d, s.color, cam, fov, { noStroke: true });
      for (const c of this.clouds) this.pushBox(queue, c.x, c.y, c.z, c.w, c.h, c.d, '#ffffff', cam, fov, { noStroke: true });
      for (const ob of this.obstacles) this.pushBox(queue, ob.x, ob.y, ob.z, ob.w, ob.h, ob.d, ob.color, cam, fov);
      for (const pt of this.particles) this.pushBox(queue, pt.x, pt.y, pt.z, pt.size, pt.size, pt.size, pt.color, cam, fov);

      const renderBots = idleMode
        ? [
            { x: -4.2, z: 4.5, scale: 1.05, hopOffset: Math.abs(Math.sin(tNow * 4)) * 0.25, walkPhase: tNow * 5, skin: BOT_SKINS[0], isBoss: false, dimmed: false, hitFlash: 0, word: { w: '' } },
            { x: 4.2, z: 4.5, scale: 1.05, hopOffset: Math.abs(Math.sin(tNow * 4 + 2)) * 0.25, walkPhase: tNow * 5 + 1, skin: BOT_SKINS[2], isBoss: false, dimmed: false, hitFlash: 0, word: { w: '' } }
          ]
        : this.bots;

      // Crosshair position: follows mouse smoothly on desktop; stays centered for touch/ADS!
      const useCenter = this.lastInputWasTouch || this.player.aiming || !this.hasMousePos;
      const aimX = useCenter ? w * 0.5 : this.mouseX;
      const aimY = useCenter ? h * 0.5 : this.mouseY;

      const labels = [];
      for (const bot of renderBots) {
        const s = bot.scale, swing = Math.sin(bot.walkPhase) * 0.28 * s, yBase = bot.hopOffset;
        const fl = bot.hitFlash > 0.25, dm = bot.dimmed;

        const sh = this.project(bot.x, 0.02, bot.z, cam, fov);
        if (sh) queue.push({ type: 'shadow', z: sh.z + 0.5, x: sh.x, y: sh.y, rx: sh.scale * 0.72 * s, ry: sh.scale * 0.28 * s });

        const b1 = this.pushBox(queue, bot.x - 0.23 * s, yBase, bot.z + swing * 0.6, 0.42 * s, 0.95 * s, 0.42 * s, bot.skin.legs, cam, fov, { flash: fl, dimmed: dm });
        const b2 = this.pushBox(queue, bot.x + 0.23 * s, yBase, bot.z - swing * 0.6, 0.42 * s, 0.95 * s, 0.42 * s, bot.skin.legs, cam, fov, { flash: fl, dimmed: dm });
        const b3 = this.pushBox(queue, bot.x, yBase + 0.95 * s, bot.z, 0.92 * s, 1.02 * s, 0.48 * s, bot.skin.torso, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x - 0.68 * s, yBase + 0.98 * s, bot.z - swing * 0.5, 0.36 * s, 0.94 * s, 0.38 * s, bot.skin.arms, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x + 0.68 * s, yBase + 0.98 * s, bot.z + swing * 0.5, 0.36 * s, 0.94 * s, 0.38 * s, bot.skin.arms, cam, fov, { flash: fl, dimmed: dm });
        const bHead = this.pushBox(queue, bot.x, yBase + 2.0 * s, bot.z, 0.68 * s, 0.66 * s, 0.66 * s, bot.skin.head, cam, fov, { flash: fl, dimmed: dm, faceText: bot.skin.face });
        if (bot.isBoss) this.pushBox(queue, bot.x, yBase + 2.68 * s, bot.z, 0.78 * s, 0.30 * s, 0.78 * s, '#facc15', cam, fov, { flash: fl });

        if (!idleMode) {
          const tagAnchor = this.project(bot.x, yBase + (bot.isBoss ? 3.6 : 3.3) * s, bot.z, cam, fov);
          if (b3 && tagAnchor) {
            const boxes = [b1, b2, b3, bHead].filter(Boolean);
            const estTagHalf = Math.max(50, bot.word.w.length * 7.2 + 20);
            bot.screenBox = {
              x1: Math.min(...boxes.map((b) => b.x1), tagAnchor.x - estTagHalf),
              y1: Math.min(...boxes.map((b) => b.y1), tagAnchor.y - 28),
              x2: Math.max(...boxes.map((b) => b.x2), tagAnchor.x + estTagHalf),
              y2: Math.max(...boxes.map((b) => b.y2)),
              cx: (b3.x1 + b3.x2) * 0.5,
              cy: (b3.y1 + b3.y2) * 0.5,
              z: b3.z
            };
            labels.push({ bot, x: tagAnchor.x, y: tagAnchor.y, z: tagAnchor.z });
          } else {
            bot.screenBox = null;
          }
        }
      }

      queue.sort((a, b) => b.z - a.z);
      for (const item of queue) {
        if (item.type === 'shadow') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.beginPath(); ctx.ellipse(item.x, item.y, item.rx, item.ry, 0, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        ctx.save();
        if (item.alpha < 1) ctx.globalAlpha = item.alpha;
        const p = item.poly;
        ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); ctx.lineTo(p[1].x, p[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.lineTo(p[3].x, p[3].y); ctx.closePath();
        ctx.fillStyle = item.color; ctx.fill();
        if (item.stroke) { ctx.strokeStyle = item.stroke; ctx.lineWidth = 1; ctx.stroke(); }
        if (item.faceLabel) {
          const size = Math.max(10, Math.min(22, Math.abs(p[1].x - p[0].x) * 0.42));
          ctx.fillStyle = '#0f172a'; ctx.font = `900 ${Math.round(size)}px ui-monospace, monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(item.faceLabel, (p[0].x + p[2].x) * 0.5, (p[0].y + p[2].y) * 0.5);
        }
        ctx.restore();
      }

      for (const beam of this.beams) {
        const alpha = beam.life / beam.maxLife;
        ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
        ctx.strokeStyle = beam.color; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(beam.x1, beam.y1); ctx.lineTo(beam.x2, beam.y2); ctx.stroke();
        ctx.restore();
      }

      const lockedBot = !idleMode && !this.paused && !this.countdownActive
        ? this.findBotAt(aimX, aimY, useCenter ? 58 : 30)
        : null;

      // 5. Anti-Overlap White Roblox Overhead Word Cards!
      labels.sort((a, b) => a.x - b.x);
      const placedBoxes = [];
      for (const lbl of labels) {
        const { bot, x, z } = lbl;
        const isLocked = lockedBot === bot;
        const scale = Math.max(0.84, Math.min(1.26, 16.5 / z)) * (isLocked ? 1.12 : 1.0);
        const fontSize = Math.round(17 * scale);
        ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const text = bot.dimmed ? `${bot.word.w} (${bot.word.zh})` : bot.word.w;
        const boxW = Math.max(82 * scale, ctx.measureText(text).width + Math.round(28 * scale));
        const boxH = Math.round((bot.isBoss ? 40 : 32) * scale);

        let bx = x - boxW * 0.5;
        let by = lbl.y - boxH;
        // Nudge vertically if overlapping an already-placed neighbor label!
        for (const prev of placedBoxes) {
          if (bx < prev.x2 + 6 && bx + boxW > prev.x1 - 6 && by < prev.y2 + 4 && by + boxH > prev.y1 - 4) {
            by = prev.y1 - boxH - 6;
          }
        }
        placedBoxes.push({ x1: bx, y1: by, x2: bx + boxW, y2: by + boxH });

        ctx.save();
        if (bot.dimmed) ctx.globalAlpha = 0.55;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        this.roundRect(ctx, bx, by + 3, boxW, boxH, 10 * scale); ctx.fill();
        ctx.fillStyle = bot.isBoss ? '#fef08a' : isLocked ? '#dcfce7' : '#ffffff';
        this.roundRect(ctx, bx, by, boxW, boxH, 10 * scale); ctx.fill();
        ctx.strokeStyle = isLocked ? '#16a34a' : bot.isBoss ? '#d97706' : '#0f172a';
        ctx.lineWidth = isLocked ? 3.5 : 2.2; ctx.stroke();

        ctx.fillStyle = bot.isBoss ? '#78350f' : '#0f172a';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + boxW * 0.5, by + (bot.isBoss ? boxH * 0.4 : boxH * 0.52));

        if (bot.isBoss && bot.maxHp) {
          const barW = boxW - 16 * scale;
          ctx.fillStyle = 'rgba(120, 53, 15, 0.25)';
          ctx.fillRect(bx + 8 * scale, by + boxH - 10 * scale, barW, 6 * scale);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(bx + 8 * scale, by + boxH - 10 * scale, barW * (bot.hp / bot.maxHp), 6 * scale);
        }
        ctx.restore();
      }

      if (!idleMode) {
        this.drawBlasterViewmodel(ctx, w, h);
        if (this.player.adsFactor > 0.35) this.drawScopeOverlay(ctx, w, h, this.player.adsFactor);
      }

      for (const ft of this.floatTexts) {
        ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = '900 18px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      if (!idleMode && !this.paused && !this.countdownActive) {
        this.drawCrosshair(ctx, aimX, aimY, Boolean(lockedBot));
      }

      if (this.damageFlash > 0) { ctx.fillStyle = `rgba(239, 68, 68, ${this.damageFlash * 0.28})`; ctx.fillRect(0, 0, w, h); }
      if (this.hitFlash > 0) { ctx.fillStyle = `rgba(34, 197, 94, ${this.hitFlash * 0.16})`; ctx.fillRect(0, 0, w, h); }

      ctx.restore();
    }

    drawScopeOverlay(ctx, w, h, factor) {
      ctx.save(); ctx.globalAlpha = (factor - 0.35) / 0.65;
      const cx = w * 0.5, cy = h * 0.5, rad = Math.min(w, h) * 0.34;
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.85, cx, cy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(15,23,42,0)'); grad.addColorStop(0.78, 'rgba(15,23,42,0.32)'); grad.addColorStop(1, 'rgba(15,23,42,0.68)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = this.weapon.glowColor; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    drawBlasterViewmodel(ctx, w, h) {
      const ads = this.player.adsFactor;
      const bobX = Math.cos(this.player.walkCycle * 0.5) * 5 * (1 - ads * 0.7);
      const bobY = Math.abs(Math.sin(this.player.walkCycle * 0.5)) * 5 * (1 - ads * 0.7);
      const kick = this.recoil * 18;
      const isShort = h < 480;
      const hipX = isShort ? w * 0.68 : w * 0.75, hipY = isShort ? h * 0.92 : h * 0.86;
      const baseX = hipX + (w * 0.52 - hipX) * ads + bobX + kick * 0.4;
      const baseY = hipY + (h * 0.78 - hipY) * ads + bobY + kick * 0.6;
      const sc = Math.max(0.5, Math.min(1.08, Math.min(w / 900, h / 500))) * (1 + ads * 0.12);

      ctx.save(); ctx.translate(baseX, baseY); ctx.scale(sc, sc); ctx.rotate(-0.15 * (1 - ads) + this.recoil * 0.12);
      if (this.muzzleFlash > 0.15) {
        ctx.save(); ctx.translate(-92, -60); ctx.globalAlpha = this.muzzleFlash;
        ctx.fillStyle = this.weapon.glowColor; ctx.beginPath(); ctx.arc(0, 0, 32 * this.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 15 * this.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(15,23,42,0.5)'; ctx.lineWidth = 3;
      ctx.fillStyle = '#facc15'; ctx.fillRect(-56, -8, 32, 46); ctx.strokeRect(-56, -8, 32, 46);
      ctx.fillRect(10, 10, 36, 66); ctx.strokeRect(10, 10, 36, 66);
      ctx.fillStyle = '#2563eb'; ctx.fillRect(12, 46, 34, 38); ctx.strokeRect(12, 46, 34, 38);
      ctx.fillStyle = this.weapon.bodyColor; ctx.fillRect(-84, -52, 140, 56); ctx.strokeRect(-84, -52, 140, 56);
      ctx.fillStyle = shadeHex(this.weapon.bodyColor, 1.28);
      ctx.beginPath(); ctx.moveTo(-84, -52); ctx.lineTo(-66, -70); ctx.lineTo(74, -70); ctx.lineTo(56, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = this.weapon.glowColor; ctx.fillRect(-64, -38, 94, 14);
      ctx.fillStyle = this.weapon.accentColor; ctx.fillRect(-104, -46, 22, 34); ctx.strokeRect(-104, -46, 22, 34);
      ctx.fillRect(-32, -80, 36, 12); ctx.strokeRect(-32, -80, 36, 12);
      ctx.restore();
    }

    drawCrosshair(ctx, x, y, lockedOn = false) {
      ctx.save(); ctx.translate(x, y);
      const r = lockedOn ? 20 : 15;
      ctx.strokeStyle = 'rgba(15,23,42,0.75)'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = lockedOn ? '#22c55e' : '#ffffff'; ctx.lineWidth = lockedOn ? 3 : 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = lockedOn ? '#4ade80' : '#facc15'; ctx.beginPath(); ctx.arc(0, 0, lockedOn ? 4 : 3, 0, Math.PI * 2); ctx.fill();
      if (this.hitmarker > 0.05) {
        ctx.globalAlpha = this.hitmarker; ctx.strokeStyle = this.hitmarkerColor; ctx.lineWidth = 3.5;
        [[-13, -13, -5, -5], [13, -13, 5, -5], [-13, 13, -5, 5], [13, 13, 5, 5]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
      }
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }
  }

  window.BloxArenaEngine = BloxArenaEngine;
})();
