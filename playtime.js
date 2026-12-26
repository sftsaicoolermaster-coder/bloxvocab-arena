(function () {
  'use strict';

  const STORAGE_KEY = 'bloxvocab_playtime_guard_v1';
  const SESSION_LIMIT_SEC = 15 * 60; // 15 minutes continuous play before mandatory rest
  const REST_DURATION_SEC = 5 * 60;  // 5 minutes mandatory eye-care rest
  const DAILY_LIMIT_SEC = 30 * 60;   // 30 minutes maximum total play per calendar day

  function getLocalDateKey(nowMs = Date.now()) {
    const d = new Date(nowMs);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultState(nowMs = Date.now()) {
    return {
      dateKey: getLocalDateKey(nowMs),
      dailyPlayedSec: 0,
      sessionPlayedSec: 0,
      restUntilMs: 0,
      dailyBonusSec: 0
    };
  }

  function loadState(nowMs = Date.now()) {
    const today = getLocalDateKey(nowMs);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState(nowMs);
      const st = Object.assign(defaultState(nowMs), JSON.parse(raw));
      if (st.dateKey !== today) {
        return defaultState(nowMs);
      }
      st.dailyPlayedSec = Math.max(0, Number(st.dailyPlayedSec) || 0);
      st.sessionPlayedSec = Math.max(0, Number(st.sessionPlayedSec) || 0);
      st.restUntilMs = Math.max(0, Number(st.restUntilMs) || 0);
      st.dailyBonusSec = Math.max(0, Number(st.dailyBonusSec) || 0);
      return st;
    } catch {
      return defaultState(nowMs);
    }
  }

  let state = loadState();
  let lastPersistAt = 0;

  function persistState(force = false) {
    const now = Date.now();
    if (!force && now - lastPersistAt < 2500) return;
    lastPersistAt = now;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function ensureDayFresh(nowMs = Date.now()) {
    const today = getLocalDateKey(nowMs);
    if (state.dateKey !== today) {
      state = defaultState(nowMs);
      persistState(true);
    }
    // Clear expired rest automatically and reset session counter for the next 15-min block
    if (state.restUntilMs > 0 && nowMs >= state.restUntilMs) {
      state.restUntilMs = 0;
      state.sessionPlayedSec = 0;
      persistState(true);
    }
  }

  function getEffectiveDailyLimitSec() {
    return DAILY_LIMIT_SEC + (state.dailyBonusSec || 0);
  }

  function getStatus(nowMs = Date.now()) {
    ensureDayFresh(nowMs);
    const dailyLimitSec = getEffectiveDailyLimitSec();
    const dailyRemainingSec = Math.max(0, Math.ceil(dailyLimitSec - state.dailyPlayedSec));
    const restRemainingSec = state.restUntilMs > nowMs ? Math.ceil((state.restUntilMs - nowMs) / 1000) : 0;
    const sessionRemainingSec = Math.max(0, Math.ceil(SESSION_LIMIT_SEC - state.sessionPlayedSec));

    let blockedReason = null; // 'daily' | 'rest' | null
    if (state.dailyPlayedSec >= dailyLimitSec) {
      blockedReason = 'daily';
    } else if (restRemainingSec > 0) {
      blockedReason = 'rest';
    }

    return {
      dateKey: state.dateKey,
      dailyPlayedSec: Math.floor(state.dailyPlayedSec),
      dailyLimitSec,
      dailyRemainingSec,
      sessionPlayedSec: Math.floor(state.sessionPlayedSec),
      sessionLimitSec: SESSION_LIMIT_SEC,
      sessionRemainingSec,
      restRemainingSec,
      restUntilMs: state.restUntilMs,
      blockedReason
    };
  }

  function tickActivePlay(deltaSec, nowMs = Date.now()) {
    ensureDayFresh(nowMs);
    const statusBefore = getStatus(nowMs);
    if (statusBefore.blockedReason) return statusBefore;

    const dt = Math.max(0, Math.min(5, Number(deltaSec) || 0));
    state.dailyPlayedSec += dt;
    state.sessionPlayedSec += dt;

    const dailyLimitSec = getEffectiveDailyLimitSec();
    if (state.dailyPlayedSec >= dailyLimitSec) {
      state.dailyPlayedSec = dailyLimitSec;
      state.restUntilMs = 0;
      persistState(true);
    } else if (state.sessionPlayedSec >= SESSION_LIMIT_SEC) {
      state.sessionPlayedSec = SESSION_LIMIT_SEC;
      state.restUntilMs = nowMs + REST_DURATION_SEC * 1000;
      persistState(true);
    } else {
      persistState(false);
    }

    return getStatus(nowMs);
  }

  function formatMMSS(totalSec) {
    const s = Math.max(0, Math.ceil(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  // Parent management helpers (gated behind parent math check in UI)
  function parentSkipRest() {
    ensureDayFresh();
    state.restUntilMs = 0;
    state.sessionPlayedSec = 0;
    persistState(true);
    return getStatus();
  }

  function parentAddBonusMinutes(mins = 15) {
    ensureDayFresh();
    state.dailyBonusSec = (state.dailyBonusSec || 0) + Math.max(1, mins) * 60;
    state.restUntilMs = 0;
    state.sessionPlayedSec = 0;
    persistState(true);
    return getStatus();
  }

  function parentResetToday() {
    state = defaultState(Date.now());
    persistState(true);
    return getStatus();
  }

  // Test/debug helper only for verifying lock states without waiting 15 minutes
  function _debugSimulate(mode) {
    const now = Date.now();
    ensureDayFresh(now);
    if (mode === 'rest') {
      state.dailyPlayedSec = Math.max(state.dailyPlayedSec, SESSION_LIMIT_SEC);
      state.sessionPlayedSec = SESSION_LIMIT_SEC;
      state.restUntilMs = now + REST_DURATION_SEC * 1000;
    } else if (mode === 'daily') {
      state.dailyPlayedSec = getEffectiveDailyLimitSec();
      state.restUntilMs = 0;
    } else if (mode === 'clear') {
      state = defaultState(now);
    }
    persistState(true);
    return getStatus(now);
  }

  window.BloxPlaytimeGuard = {
    SESSION_LIMIT_SEC,
    REST_DURATION_SEC,
    DAILY_LIMIT_SEC,
    getStatus,
    tickActivePlay,
    formatMMSS,
    parentSkipRest,
    parentAddBonusMinutes,
    parentResetToday,
    _debugSimulate
  };
})();
