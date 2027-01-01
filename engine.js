(function () {
  'use strict';

  // ---------- Royalty-Free Natural Native American English (en-US) Voice Engine ----------
  // Uses 100% browser-native Web Speech API strictly locked to Standard American English (en-US):
  // - Zero third-party audio hotlinks (no dictionary MP3 copyright risk)
  // - Neural / Natural / Premium en-US voices always ranked ABOVE older robotic local voices
  // - Dynamic voiceschanged auto-upgrade so asynchronously loaded neural voices take over cleanly
  // - Supports natural native cadence (1.0x), teaching speed (0.92x), slow drill (0.80x), & tap-again slow repeat
  let cachedVoices = [];
  let lockedUsVoice = null;
  let preferredUsVoiceURI = '';
  let voiceStyle = 'clear'; // 'slow' | 'clear' (default calmer teacher pace) | 'natural'
  let customSentenceRate = 0; // 0 = follow preset; 0.55..1.00 = user slider override
  let activeUtterance = null;
  let speakSeq = 0;
  let neuralFailCount = 0;
  let lastSpokenWord = '';
  let lastSpokenAt = 0;
  let lastSpokenSlow = false;

  try {
    preferredUsVoiceURI = localStorage.getItem('cubevocab_us_voice_uri') || '';
    const savedStyle = localStorage.getItem('cubevocab_voice_style_v2');
    if (savedStyle === 'fast' || savedStyle === 'natural' || savedStyle === 'clear' || savedStyle === 'slow') {
      voiceStyle = savedStyle;
    }
    const savedRate = parseFloat(localStorage.getItem('cubevocab_voice_rate_custom') || '0');
    if (Number.isFinite(savedRate) && savedRate >= 0.50 && savedRate <= 1.20) {
      customSentenceRate = Math.round(savedRate * 100) / 100;
    }
  } catch {}

  const EXCLUDED_VOICE_RE = /zh|chinese|mandarin|cantonese|taiwan|espeak|zarvox|bells|boing|bubbles|cellos|good news|bad news|trinoids|whisper|wobble|albert|bahh|jester|organ|superstar|flo|grandma|grandpa|eddy|reed|rocko|sandy|shelley|fred|junior|kathy|ralph|princess|agnes|bruce|vicki/i;
  const NON_US_ACCENT_RE = /\b(gb|uk|au|nz|in|ie|za|british|australian|indian|scottish|irish|daniel|arthur|martha|serena|kate|oliver|karen|lee|matilda|gordon|catherine|moira|tessa|rishi|veena|sangeeta|fiona|libby|sonia|hazel|george|susan)\b/i;

  const PRONUNCIATION_MAP = {
    mrt: 'M R T',
    pe: 'P E',
    tv: 'T V',
    cd: 'C D',
    gps: 'G P S',
    dna: 'D N A',
    wifi: 'Wi-Fi',
    'wi-fi': 'Wi-Fi'
  };

  function scoreAmericanVoice(v) {
    if (!v) return 0;
    const name = String(v.name || '');
    const uri = String(v.voiceURI || '');
    const full = `${name} ${uri}`;

    // Explicitly deprioritize flat / robotic OEM engines (Samsung TTS, Pico, Compact)
    if (/samsung|\bsmt\b|pico|flite|espeak/i.test(full)) return 25;

    // Tier 1: Ultra-natural Neural / Natural / Premium / Siri American voices (90-100)
    if (/Microsoft (Ava|Andrew|Emma|Brian|Aria|Jenny|Guy|Ana|Steffan|Christopher|Michelle|Eric|Roger).*Natural/i.test(name)) {
      if (/Ava|Andrew|Emma|Aria|Jenny/i.test(name)) return 100;
      return 98;
    }
    if (/Microsoft .*Online.*Natural/i.test(name)) return 97;
    if (/(Ava|Zoe|Evan|Noelle|Nicky|Allison|Samantha|Nathan|Aaron).*Premium/i.test(full)) return 99;
    if (/\bSiri\b/i.test(name) && /Voice|United States|en[-_]US/i.test(full)) return 98;
    if (/(Ava|Zoe|Evan|Noelle|Nicky|Allison|Samantha|Nathan|Aaron).*Enhanced/i.test(full)) return 96;
    // All modern Google Android network neural en-US voices (tpf, iob, iol, tpd, sfg, iog, iom, tpc, etc.)
    if (/en[-_]us[-_]x[-_](tpf|iob|iol|tpd|sfg|iog|iom|tpc)[-_]network/i.test(full)) return 96;
    if (/en[-_]us[-_]x[-_][a-z0-9]+[-_]network/i.test(full)) return 95;
    if (/Google US English/i.test(name)) return 94;
    if (/Natural|Neural|Premium|WaveNet|Studio|Chirp/i.test(full)) return 92;

    // Tier 2: High-definition modern local American voices (75-89)
    if (/en[-_]us[-_]x[-_][a-z0-9]+[-_]local/i.test(full)) return 88;
    if (/Enhanced/i.test(full)) return 86;
    if (/\bcompact\b/i.test(full)) return 36;
    if (/^(Ava|Zoe|Nicky|Allison|Evan|Noelle|Aaron|Nathan)\b/i.test(name)) return 84;
    if (/Google.*English.*United States/i.test(name)) return 83;
    if (/^(Samantha|Alex)\b/i.test(name)) return 78;

    // Tier 3: Older robotic local system voices (30-55) — strictly below neural/premium
    if (/Microsoft (Zira|David|Mark|Eva|Richard)/i.test(name)) return 34;
    if (/English.*United States/i.test(name)) return 52;
    return v.localService ? 40 : 48;
  }

  function getVoiceTier(v) {
    const sc = scoreAmericanVoice(v);
    if (sc >= 90) return { tier: 'neural', badge: '🌟 母語級自然', score: sc };
    if (sc >= 75) return { tier: 'hd', badge: '✨ 高清自然美式', score: sc };
    return { tier: 'basic', badge: '🔊 系統標準美式', score: sc };
  }

  function getAmericanVoices() {
    if (!cachedVoices.length && typeof window.speechSynthesis !== 'undefined') {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length) cachedVoices = list;
      } catch {}
    }
    return cachedVoices
      .filter((v) => {
        const lang = String(v.lang || '').replace('_', '-');
        const name = String(v.name || '');
        if (EXCLUDED_VOICE_RE.test(name + ' ' + lang)) return false;
        if (NON_US_ACCENT_RE.test(name) && !/^en-US\b/i.test(lang)) return false;
        if (NON_US_ACCENT_RE.test(name) && /British|UK|Australian|Indian|Irish|Scottish/i.test(name)) return false;
        return /^en-US\b/i.test(lang) || (/^en$/i.test(lang) && /united states|american|us english/i.test(name));
      })
      .sort((a, b) => scoreAmericanVoice(b) - scoreAmericanVoice(a));
  }

  function pickAmericanVoice(preferLocalOnly = false) {
    const allUs = getAmericanVoices();
    if (!preferLocalOnly && preferredUsVoiceURI) {
      const pref = allUs.find((v) => v.voiceURI === preferredUsVoiceURI || v.name === preferredUsVoiceURI);
      if (pref) {
        lockedUsVoice = pref;
        return pref;
      }
    }
    const pool = preferLocalOnly ? allUs.filter((v) => v.localService) : allUs;
    if (!pool.length) return null;

    const best = pool[0]; // Already sorted highest native quality -> lowest
    if (!preferLocalOnly) {
      // Auto-upgrade lockedUsVoice whenever a higher-quality voice (e.g. Neural/Premium) becomes available!
      if (!lockedUsVoice || scoreAmericanVoice(best) > scoreAmericanVoice(lockedUsVoice)) {
        lockedUsVoice = best;
      }
      return lockedUsVoice;
    }
    return best;
  }

  function refreshSpeechVoices() {
    if (typeof window.speechSynthesis === 'undefined') return;
    try {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length) {
        cachedVoices = list;
        pickAmericanVoice(false);
      }
    } catch {}
  }
  refreshSpeechVoices();
  if (typeof window.speechSynthesis !== 'undefined') {
    if (window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshSpeechVoices);
    } else if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshSpeechVoices;
    }
  }

  function getEffectiveSentenceRate() {
    if (customSentenceRate >= 0.50 && customSentenceRate <= 1.20) return customSentenceRate;
    if (voiceStyle === 'slow') return 0.60;
    if (voiceStyle === 'natural') return 0.90;
    if (voiceStyle === 'fast') return 1.05;
    return 0.74; // 'clear' default
  }

  window.getUsVoiceInfo = function () {
    refreshSpeechVoices();
    const list = getAmericanVoices();
    const active = pickAmericanVoice(false);
    const activeMeta = active ? getVoiceTier(active) : { tier: 'basic', badge: '🔊 系統預設美式', score: 0 };
    const sentRate = getEffectiveSentenceRate();
    return {
      supported: typeof window.speechSynthesis !== 'undefined',
      activeName: active ? active.name : '',
      activeURI: active ? active.voiceURI : '',
      activeTier: activeMeta.tier,
      activeBadge: activeMeta.badge,
      style: voiceStyle,
      customRate: customSentenceRate,
      sentenceRate: sentRate,
      wordRate: Math.min(1.25, Math.round((sentRate + 0.08) * 100) / 100),
      voices: list.map((v) => {
        const meta = getVoiceTier(v);
        return {
          name: v.name,
          lang: v.lang,
          voiceURI: v.voiceURI,
          local: !!v.localService,
          tier: meta.tier,
          badge: meta.badge,
          score: meta.score
        };
      })
    };
  };

  window.setPreferredUsVoice = function (voiceURI) {
    preferredUsVoiceURI = String(voiceURI || '');
    lockedUsVoice = null;
    neuralFailCount = 0;
    try { localStorage.setItem('cubevocab_us_voice_uri', preferredUsVoiceURI); } catch {}
    return pickAmericanVoice(false);
  };

  window.setUsVoiceStyle = function (style) {
    if (style !== 'fast' && style !== 'natural' && style !== 'clear' && style !== 'slow') return voiceStyle;
    voiceStyle = style;
    customSentenceRate = 0;
    try {
      localStorage.setItem('cubevocab_voice_style_v2', voiceStyle);
      localStorage.removeItem('cubevocab_voice_rate_custom');
    } catch {}
    return voiceStyle;
  };

  window.setUsVoiceRate = function (rateVal) {
    const num = parseFloat(rateVal);
    if (!Number.isFinite(num)) return getEffectiveSentenceRate();
    const clamped = Math.max(0.50, Math.min(1.20, Math.round(num * 100) / 100));
    customSentenceRate = clamped;
    try { localStorage.setItem('cubevocab_voice_rate_custom', String(clamped)); } catch {}
    return clamped;
  };

  window.unlockVoiceAudio = function () {
    refreshSpeechVoices();
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {}
    }
  };

  function normalizeSpokenText(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    const lower = trimmed.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(PRONUNCIATION_MAP, lower)) {
      return PRONUNCIATION_MAP[lower];
    }
    return trimmed;
  }

  function resolveNativeRate(requestedRate, voiceObj, forceSlow, isSentence = false) {
    const baseSentence = getEffectiveSentenceRate();
    if (isSentence) {
      if (forceSlow) return Math.max(0.50, Math.min(0.62, Math.round((baseSentence - 0.14) * 100) / 100));
      if (typeof requestedRate === 'number' && requestedRate < baseSentence) return Math.max(0.50, requestedRate);
      return baseSentence;
    }
    const baseWord = Math.min(1.25, Math.round((baseSentence + 0.08) * 100) / 100);
    if (forceSlow) return Math.max(0.52, Math.min(0.66, Math.round((baseWord - 0.14) * 100) / 100));
    if (typeof requestedRate === 'number' && requestedRate < baseWord) return Math.max(0.52, requestedRate);
    return baseWord;
  }

  // ---------- Character Voice Presets (Google Gemini TTS + Smart Offline Taiwan Mandarin) ----------
  const ZH_VOICE_PRESETS = [
    {
      id: 'kore',
      category: 'female',
      icon: '👩',
      name: 'Kore｜親切女老師',
      shortLabel: '女聲・親切清晰',
      geminiVoice: 'Kore',
      zhStyle: 'warm, clear, gentle Taiwanese Mandarin teacher speaking naturally and clearly',
      enStyle: 'warm, clear, calm American English teacher speaking slowly and distinctly',
      offlineGender: 'female',
      offlinePitch: 1.00,
      offlineRate: 0.94,
      sampleZh: '哈囉！跟著老師一起慢慢唸，你一定可以全對喔！'
    },
    {
      id: 'aoede',
      category: 'female',
      icon: '✨',
      name: 'Aoede｜溫柔姐姐',
      shortLabel: '女聲・輕柔自然',
      geminiVoice: 'Aoede',
      zhStyle: 'soft, elegant, warm and soothing Taiwanese Mandarin female voice',
      enStyle: 'soft, warm, smooth American English female voice at a gentle pace',
      offlineGender: 'female',
      offlinePitch: 1.08,
      offlineRate: 0.88,
      sampleZh: '放輕鬆慢慢聽，這一題的英文句子其實很簡單喔。'
    },
    {
      id: 'zephyr',
      category: 'female',
      icon: '🌟',
      name: 'Zephyr｜活力女聲',
      shortLabel: '女聲・明亮開朗',
      geminiVoice: 'Zephyr',
      zhStyle: 'bright, cheerful, friendly Taiwanese Mandarin female voice',
      enStyle: 'bright, cheerful, clear American English female voice',
      offlineGender: 'female',
      offlinePitch: 1.14,
      offlineRate: 0.98,
      sampleZh: '太棒了！準備好瞄準正確單字，一起出發闖關吧！'
    },
    {
      id: 'puck',
      category: 'male',
      icon: '👨',
      name: 'Puck｜開朗男聲',
      shortLabel: '男聲・活潑主持',
      geminiVoice: 'Puck',
      zhStyle: 'upbeat, lively, energetic Taiwanese Mandarin male host with a friendly smile',
      enStyle: 'upbeat, friendly, clear American English male voice',
      offlineGender: 'male',
      offlinePitch: 0.98,
      offlineRate: 0.98,
      sampleZh: '各位同學大家好！聽清楚這句英文，看誰射得最準！'
    },
    {
      id: 'charon',
      category: 'male',
      icon: '🎙️',
      name: 'Charon｜沉穩男主播',
      shortLabel: '男聲・低沉穩重',
      geminiVoice: 'Charon',
      zhStyle: 'calm, clear, mature Taiwanese Mandarin male news anchor',
      enStyle: 'calm, clear, steady American English male narrator',
      offlineGender: 'male',
      offlinePitch: 0.82,
      offlineRate: 0.90,
      sampleZh: '請仔細聆聽完整句子，沉著瞄準最正確的英文單字。'
    },
    {
      id: 'fenrir',
      category: 'male',
      icon: '🔥',
      name: 'Fenrir｜熱血男聲',
      shortLabel: '男聲・動感熱血',
      geminiVoice: 'Fenrir',
      zhStyle: 'excitable, bold, dynamic Taiwanese Mandarin male game announcer',
      enStyle: 'dynamic, confident, clear American English male announcer',
      offlineGender: 'male',
      offlinePitch: 0.90,
      offlineRate: 1.02,
      sampleZh: '全體特攻隊注意！聽完這句中文提示，立刻鎖定目標！'
    },
    {
      id: 'leda_kid',
      category: 'kid',
      icon: '🧒',
      name: 'Leda｜可愛小孩童音',
      shortLabel: '小孩・清脆童聲',
      geminiVoice: 'Leda',
      zhStyle: 'cute, cheerful, innocent young Taiwanese child speaking brightly and clearly',
      enStyle: 'youthful, cheerful, clear childlike American English voice',
      offlineGender: 'female',
      offlinePitch: 1.42,
      offlineRate: 1.04,
      sampleZh: '耶！這一句英文我也會念喔，我們一起打倒單字怪獸吧！'
    },
    {
      id: 'puck_cartoon',
      category: 'cartoon',
      icon: '🎬',
      name: 'Puck｜活潑卡通配音',
      shortLabel: '卡通・動畫角色',
      geminiVoice: 'Puck',
      zhStyle: 'playful, bouncy, expressive cartoon character voice acting in Taiwanese Mandarin',
      enStyle: 'playful, animated, expressive cartoon character voice in clear American English',
      offlineGender: 'male',
      offlinePitch: 1.32,
      offlineRate: 1.08,
      sampleZh: '哇哈哈！積木特攻隊出動囉，快來找出藏在句子裡的單字！'
    }
  ];

  let activeZhPresetId = 'kore';
  let zhVoiceRandom = false;
  let preferredZhVoiceURI = '';
  let geminiApiKey = '';
  let geminiModel = 'gemini-3.8-flash-lite-tts';
  let geminiScope = 'zh'; // 'zh' | 'both'
  let lastGeminiStatus = '';
  let activeGeminiAudio = null;
  let activeGeminiAbort = null;
  const geminiAudioCache = new Map(); // cacheKey -> blobUrl (LRU max 120)
  const GEMINI_CACHE_MAX = 120;

  try {
    const savedPreset = localStorage.getItem('cubevocab_zh_voice_preset') || '';
    if (ZH_VOICE_PRESETS.some((p) => p.id === savedPreset)) activeZhPresetId = savedPreset;
    zhVoiceRandom = localStorage.getItem('cubevocab_zh_voice_random') === '1';
    preferredZhVoiceURI = localStorage.getItem('cubevocab_zh_voice_uri') || '';
    geminiApiKey = (localStorage.getItem('cubevocab_gemini_tts_key') || '').trim();
    const savedModel = localStorage.getItem('cubevocab_gemini_tts_model') || '';
    if (savedModel === 'gemini-3.8-flash-lite-tts' || savedModel === 'gemini-3.8-flash-tts') {
      geminiModel = savedModel;
    }
    const savedScope = localStorage.getItem('cubevocab_gemini_tts_scope') || '';
    if (savedScope === 'zh' || savedScope === 'both') geminiScope = savedScope;
  } catch {}

  function getZhPresetById(id) {
    return ZH_VOICE_PRESETS.find((p) => p.id === id) || ZH_VOICE_PRESETS[0];
  }

  function resolveActiveZhPreset(overridePresetId) {
    if (overridePresetId) return getZhPresetById(overridePresetId);
    if (zhVoiceRandom) {
      const idx = Math.floor(Math.random() * ZH_VOICE_PRESETS.length);
      return ZH_VOICE_PRESETS[idx] || ZH_VOICE_PRESETS[0];
    }
    return getZhPresetById(activeZhPresetId);
  }

  function classifyZhVoiceGender(v) {
    if (!v) return 'unknown';
    const full = `${v.name || ''} ${v.voiceURI || ''}`;
    if (/yunjhe|yunxi|yunjian|yunyang|yunze|wanlung|kangkang|zhiwei|\bmale\b|男|zh[-_]tw[-_]x[-_](ctd|cte|ttf|b)[-_]/i.test(full)) {
      return 'male';
    }
    if (/hsiaochen|hsiaoyu|meijia|xiaoxiao|xiaoyi|hiugaai|huihui|yaoyao|\bfemale\b|女|zh[-_]tw[-_]x[-_](ctb|ctc|a|c|e)[-_]/i.test(full)) {
      return 'female';
    }
    return 'unknown';
  }

  function scoreTaiwanZhVoice(v) {
    const full = `${v.name || ''} ${v.voiceURI || ''} ${v.lang || ''}`;
    if (/Microsoft (HsiaoChen|YunJhe|HsiaoYu).*Natural/i.test(full)) return 100;
    if (/Meijia.*(Premium|Enhanced)/i.test(full)) return 98;
    if (/Siri.*(zh[-_]TW|Taiwan)/i.test(full)) return 97;
    if (/zh[-_]tw[-_]x[-_][a-z0-9]+[-_]network/i.test(full)) return 96;
    if (/Google.*(臺灣|台灣|Taiwan|zh[-_]TW)/i.test(full)) return 94;
    if (/zh[-_]TW/i.test(String(v.lang || '')) && /Natural|Neural|Premium|Enhanced/i.test(full)) return 92;
    if (/Meijia/i.test(full) || /zh[-_]TW/i.test(String(v.lang || ''))) return 85;
    if (/zh[-_](HK|Hant)/i.test(String(v.lang || ''))) return 65;
    return 45;
  }

  function getTaiwanZhVoices() {
    refreshSpeechVoices();
    return cachedVoices
      .filter((v) => /^zh[-_](tw|hk|hant|cn)/i.test(String(v.lang || '')) || /taiwan|台灣|臺灣|國語|meijia|hsiaochen|yunjhe|hsiaoyu/i.test(String(v.name || '')))
      .sort((a, b) => scoreTaiwanZhVoice(b) - scoreTaiwanZhVoice(a));
  }

  function pickTaiwanZhVoiceForPreset(preset) {
    const list = getTaiwanZhVoices();
    if (!list.length) return { voice: null, genderMatched: false };
    if (preferredZhVoiceURI) {
      const pref = list.find((v) => v.voiceURI === preferredZhVoiceURI || v.name === preferredZhVoiceURI);
      if (pref) {
        const g = classifyZhVoiceGender(pref);
        return { voice: pref, genderMatched: !preset || g === preset.offlineGender };
      }
    }
    const wantGender = preset ? preset.offlineGender : 'female';
    const matched = list.find((v) => classifyZhVoiceGender(v) === wantGender);
    if (matched) return { voice: matched, genderMatched: true };
    return { voice: list[0], genderMatched: false };
  }

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function wrapPcm16AsWav(pcmBytes, sampleRate = 24000, channels = 1) {
    const dataLen = pcmBytes.byteLength;
    const buf = new ArrayBuffer(44 + dataLen);
    const view = new DataView(buf);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataLen, true);
    new Uint8Array(buf, 44).set(pcmBytes);
    return new Uint8Array(buf);
  }

  function putGeminiCache(key, blobUrl) {
    if (geminiAudioCache.has(key)) {
      const old = geminiAudioCache.get(key);
      geminiAudioCache.delete(key);
      if (old && old !== blobUrl) {
        try { URL.revokeObjectURL(old); } catch {}
      }
    }
    geminiAudioCache.set(key, blobUrl);
    if (geminiAudioCache.size > GEMINI_CACHE_MAX) {
      const firstKey = geminiAudioCache.keys().next().value;
      const oldUrl = geminiAudioCache.get(firstKey);
      geminiAudioCache.delete(firstKey);
      if (oldUrl) {
        try { URL.revokeObjectURL(oldUrl); } catch {}
      }
    }
  }

  async function synthesizeGeminiAudioUrl(text, isZh, preset, signal) {
    const clean = String(text || '').trim();
    if (!clean || !geminiApiKey) return null;
    const style = isZh ? preset.zhStyle : preset.enStyle;
    const voiceName = preset.geminiVoice || 'Kore';
    const cacheKey = `${geminiModel}|${voiceName}|${isZh ? 'zh' : 'en'}|${preset.id}|${clean}`;
    if (geminiAudioCache.has(cacheKey)) {
      const hit = geminiAudioCache.get(cacheKey);
      geminiAudioCache.delete(cacheKey);
      geminiAudioCache.set(cacheKey, hit);
      lastGeminiStatus = `✅ Gemini ${voiceName}（快取秒播）`;
      return hit;
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`;
    const body = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: clean,
              speechMetadata: { style }
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    };

    const timeoutCtrl = new AbortController();
    const timer = setTimeout(() => timeoutCtrl.abort(), 7500);
    const onParentAbort = () => timeoutCtrl.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        return null;
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey
        },
        body: JSON.stringify(body),
        signal: timeoutCtrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) {
        let errDetail = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          if (j && j.error && j.error.message) errDetail = `${res.status}: ${j.error.message.slice(0, 72)}`;
        } catch {}
        lastGeminiStatus = `⚠️ Gemini 暫時無法使用（${errDetail}），已自動切換離線角色語音`;
        return null;
      }
      const data = await res.json();
      const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      const audioPart = parts.find((p) => p && p.inlineData && p.inlineData.data);
      if (!audioPart) {
        lastGeminiStatus = '⚠️ Gemini 未回傳音訊資料，已自動切換離線角色語音';
        return null;
      }
      const mime = String(audioPart.inlineData.mimeType || 'audio/wav').toLowerCase();
      let bytes = base64ToUint8Array(audioPart.inlineData.data);
      const isRiffWav = bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
      if (!isRiffWav && (mime.includes('l16') || mime.includes('pcm') || mime.includes('wav'))) {
        const rateMatch = mime.match(/rate=(\d+)/);
        const sr = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
        bytes = wrapPcm16AsWav(bytes, Number.isFinite(sr) ? sr : 24000, 1);
      }
      const blobType = isRiffWav || mime.includes('l16') || mime.includes('pcm') || mime.includes('wav') ? 'audio/wav' : mime;
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: blobType }));
      putGeminiCache(cacheKey, blobUrl);
      lastGeminiStatus = `✅ Gemini ${voiceName}（${geminiModel}）正常連線`;
      return blobUrl;
    } catch (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        if (!signal || !signal.aborted) {
          lastGeminiStatus = '⚠️ Gemini 連線逾時，已自動切換離線角色語音';
        }
      } else {
        lastGeminiStatus = '⚠️ 無法連線 Gemini API（離線或網路受限），已自動切換離線角色語音';
      }
      return null;
    } finally {
      if (signal) signal.removeEventListener('abort', onParentAbort);
    }
  }

  function stopActiveGeminiAudio() {
    if (activeGeminiAbort) {
      try { activeGeminiAbort.abort(); } catch {}
      activeGeminiAbort = null;
    }
    if (activeGeminiAudio) {
      try {
        activeGeminiAudio.onended = null;
        activeGeminiAudio.onerror = null;
        activeGeminiAudio.pause();
        activeGeminiAudio.currentTime = 0;
      } catch {}
      activeGeminiAudio = null;
    }
  }

  function playAudioBlobUrl(blobUrl, playbackRate, mySeq, onDone) {
    if (mySeq !== speakSeq) return false;
    try {
      const audio = new Audio(blobUrl);
      audio.playbackRate = Math.max(0.55, Math.min(1.30, playbackRate || 1.0));
      activeGeminiAudio = audio;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        if (activeGeminiAudio === audio) activeGeminiAudio = null;
        if (typeof onDone === 'function') onDone();
      };
      audio.onended = finish;
      audio.onerror = finish;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => finish());
      }
      return true;
    } catch {
      return false;
    }
  }

  function shouldUseGeminiFor(isZh) {
    if (!geminiApiKey) return false;
    return isZh ? true : geminiScope === 'both';
  }

  function maskApiKey(key) {
    const k = String(key || '').trim();
    if (!k) return '';
    if (k.length <= 8) return '••••';
    return `${k.slice(0, 4)}••••${k.slice(-4)}`;
  }

  window.getZhVoiceInfo = function () {
    const deviceZh = getTaiwanZhVoices();
    const activePreset = getZhPresetById(activeZhPresetId);
    const picked = pickTaiwanZhVoiceForPreset(activePreset);
    return {
      activePresetId: activeZhPresetId,
      activePreset,
      randomMode: zhVoiceRandom,
      presets: ZH_VOICE_PRESETS.map((p) => ({ ...p })),
      preferredZhURI: preferredZhVoiceURI,
      activeDeviceName: picked.voice ? picked.voice.name : '',
      deviceZhVoices: deviceZh.map((v) => {
        const g = classifyZhVoiceGender(v);
        return {
          name: v.name,
          lang: v.lang,
          voiceURI: v.voiceURI,
          gender: g,
          genderBadge: g === 'male' ? '👨 男聲' : g === 'female' ? '👩 女聲' : '🎙️ 中文'
        };
      }),
      gemini: {
        enabled: !!geminiApiKey,
        hasKey: !!geminiApiKey,
        maskedKey: maskApiKey(geminiApiKey),
        model: geminiModel,
        scope: geminiScope,
        cacheCount: geminiAudioCache.size,
        lastStatus: lastGeminiStatus
      }
    };
  };

  window.setZhVoicePreset = function (presetId) {
    if (!ZH_VOICE_PRESETS.some((p) => p.id === presetId)) return activeZhPresetId;
    activeZhPresetId = presetId;
    try { localStorage.setItem('cubevocab_zh_voice_preset', activeZhPresetId); } catch {}
    return activeZhPresetId;
  };

  window.setZhVoiceRandom = function (enabled) {
    zhVoiceRandom = !!enabled;
    try { localStorage.setItem('cubevocab_zh_voice_random', zhVoiceRandom ? '1' : '0'); } catch {}
    return zhVoiceRandom;
  };

  window.setPreferredZhVoice = function (voiceURI) {
    preferredZhVoiceURI = String(voiceURI || '');
    try { localStorage.setItem('cubevocab_zh_voice_uri', preferredZhVoiceURI); } catch {}
    return preferredZhVoiceURI;
  };

  window.setGeminiTtsConfig = function (cfg) {
    if (!cfg || typeof cfg !== 'object') return window.getZhVoiceInfo().gemini;
    if (typeof cfg.apiKey === 'string') {
      geminiApiKey = cfg.apiKey.trim();
      lastGeminiStatus = geminiApiKey ? '🔑 已儲存本機 API Key（試聽或出題時自動啟用 Gemini）' : '';
      try {
        if (geminiApiKey) localStorage.setItem('cubevocab_gemini_tts_key', geminiApiKey);
        else localStorage.removeItem('cubevocab_gemini_tts_key');
      } catch {}
    }
    if (cfg.model === 'gemini-3.8-flash-lite-tts' || cfg.model === 'gemini-3.8-flash-tts') {
      geminiModel = cfg.model;
      try { localStorage.setItem('cubevocab_gemini_tts_model', geminiModel); } catch {}
    }
    if (cfg.scope === 'zh' || cfg.scope === 'both') {
      geminiScope = cfg.scope;
      try { localStorage.setItem('cubevocab_gemini_tts_scope', geminiScope); } catch {}
    }
    return window.getZhVoiceInfo().gemini;
  };

  window.speakChineseSample = function (text, presetId) {
    const preset = getZhPresetById(presetId || activeZhPresetId);
    const sample = String(text || preset.sampleZh || '你好，我們一起來練習英文句子吧！');
    if (window.speakEnglishSequence) {
      window.speakEnglishSequence([
        { type: 'speak', text: sample, lang: 'zh-TW', presetId: preset.id }
      ], { slow: false });
    }
  };

  window.testGeminiTtsConnection = async function () {
    if (!geminiApiKey) {
      lastGeminiStatus = '請先輸入 Google AI Studio API Key';
      return { ok: false, message: lastGeminiStatus };
    }
    const preset = getZhPresetById(activeZhPresetId);
    const mySeq = ++speakSeq;
    stopActiveGeminiAudio();
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    activeGeminiAbort = new AbortController();
    const url = await synthesizeGeminiAudioUrl(preset.sampleZh, true, preset, activeGeminiAbort.signal);
    if (!url || mySeq !== speakSeq) {
      return { ok: false, message: lastGeminiStatus || '連線測試失敗' };
    }
    playAudioBlobUrl(url, 1.0, mySeq, () => {});
    return { ok: true, message: lastGeminiStatus || `✅ Gemini ${preset.geminiVoice} 試聽成功！` };
  };

  // Synchronous natural Standard American English (en-US) speech with neural-friendly warm-up & smart tap-again slow repeat
  window.speakEnglishWord = function (text, rate, opts) {
    if (!text) return;
    const clean = normalizeSpokenText(text);
    if (!clean) return;

    const options = opts && typeof opts === 'object' ? opts : {};
    const now = Date.now();
    let forceSlow = Boolean(options.slow);
    // Tap-again slow repeat: tapping speaker on the SAME word within 3s repeats slowly like a native teacher!
    if (options.toggleSlowOnRepeat) {
      if (lastSpokenWord === clean.toLowerCase() && (now - lastSpokenAt) < 3200 && !lastSpokenSlow) {
        forceSlow = true;
      }
      lastSpokenWord = clean.toLowerCase();
      lastSpokenAt = now;
      lastSpokenSlow = forceSlow;
    }

    const mySeq = ++speakSeq;
    stopActiveGeminiAudio();

    const runLocalWebSpeech = () => {
      if (mySeq !== speakSeq) return;
      if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
        if (window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
        return;
      }
      const speakAttempt = (voiceObj, allowRecovery) => {
        if (mySeq !== speakSeq) return;
        let started = false;
        let settled = false;
        let watchdog = null;

        const triggerRecovery = () => {
          if (settled || started || mySeq !== speakSeq) return;
          settled = true;
          clearTimeout(watchdog);
          if (!allowRecovery) {
            if (mySeq === speakSeq && window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
            return;
          }
          if (voiceObj && !voiceObj.localService) {
            neuralFailCount++;
          }
          try {
            window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          } catch {}
          const localUs = pickAmericanVoice(true);
          if (localUs && localUs !== voiceObj) {
            if (neuralFailCount >= 2 && !preferredUsVoiceURI) {
              lockedUsVoice = localUs;
            }
            speakAttempt(localUs, false);
          } else if (voiceObj) {
            speakAttempt(null, false);
          } else if (mySeq === speakSeq && window.CubeVocabVoice) {
            window.CubeVocabVoice.notifyTtsSpeaking(false);
          }
        };

        try {
          const utter = new SpeechSynthesisUtterance(clean);
          utter.lang = 'en-US';
          utter.rate = resolveNativeRate(rate, voiceObj, forceSlow);
          utter.pitch = 1.0;
          utter.volume = 1.0;
          if (voiceObj) utter.voice = voiceObj;
          activeUtterance = utter;

          utter.onstart = () => {
            started = true;
            neuralFailCount = 0;
            clearTimeout(watchdog);
          };
          utter.onend = () => {
            settled = true;
            clearTimeout(watchdog);
            if (activeUtterance === utter) activeUtterance = null;
            if (mySeq === speakSeq && window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
          };
          utter.onerror = (ev) => {
            if (activeUtterance === utter) activeUtterance = null;
            if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) {
              settled = true;
              clearTimeout(watchdog);
              if (mySeq === speakSeq && window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
              return;
            }
            triggerRecovery();
          };

          const wasBusy = !!(window.speechSynthesis.speaking || window.speechSynthesis.pending);
          if (wasBusy) {
            window.speechSynthesis.cancel();
          }
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          const dispatchSpeak = () => {
            if (mySeq !== speakSeq || settled) return;
            window.speechSynthesis.speak(utter);
            const timeoutMs = (voiceObj && !voiceObj.localService) ? 1900 : 1000;
            watchdog = setTimeout(() => {
              if (!started && !settled && mySeq === speakSeq) {
                triggerRecovery();
              }
            }, timeoutMs);
          };
          if (wasBusy) {
            setTimeout(dispatchSpeak, 45);
          } else {
            dispatchSpeak();
          }
        } catch {
          triggerRecovery();
        }
      };

      const usVoice = pickAmericanVoice(false);
      speakAttempt(usVoice, true);
    };

    if (window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(true);
    if (shouldUseGeminiFor(false)) {
      const preset = resolveActiveZhPreset();
      activeGeminiAbort = new AbortController();
      synthesizeGeminiAudioUrl(clean, false, preset, activeGeminiAbort.signal).then((blobUrl) => {
        if (mySeq !== speakSeq) return;
        if (blobUrl) {
          const playRate = forceSlow ? 0.72 : Math.max(0.58, Math.min(1.25, Math.round((getEffectiveSentenceRate() / 0.88) * 100) / 100));
          const ok = playAudioBlobUrl(blobUrl, playRate, mySeq, () => {
            if (mySeq === speakSeq && window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
          });
          if (ok) return;
        }
        runLocalWebSpeech();
      });
      return;
    }

    runLocalWebSpeech();
  };

  window.cancelEnglishSpeech = function () {
    speakSeq++;
    activeUtterance = null;
    stopActiveGeminiAudio();
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
  };

  // Sequential speech runner for Cloze sentences: supports full-sentence -> pause -> word, before -> ding -> after, & zh-TW role voices (Gemini TTS + smart offline fallback)!
  window.speakEnglishSequence = function (steps, opts) {
    if (!Array.isArray(steps) || !steps.length) return;
    const options = opts && typeof opts === 'object' ? opts : {};
    const mySeq = ++speakSeq;
    stopActiveGeminiAudio();

    // Pick ONE consistent character persona for this entire sequence (so random mode doesn't flip mid-sentence)
    const seqPreset = resolveActiveZhPreset(options.presetId);

    let forceSlow = Boolean(options.slow);
    if (options.toggleSlowOnRepeat && options.key) {
      const key = String(options.key).toLowerCase();
      const now = Date.now();
      if (lastSpokenWord === key && (now - lastSpokenAt) < 4600 && !lastSpokenSlow) {
        forceSlow = true;
      }
      lastSpokenWord = key;
      lastSpokenAt = now;
      lastSpokenSlow = forceSlow;
    }

    let seqWasBusy = false;
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          seqWasBusy = true;
          window.speechSynthesis.cancel();
        }
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {}
    }

    const totalSafetyMs = Math.min(18000, Math.max(4600, steps.length * 4600));
    if (window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(true, totalSafetyMs);

    const finishAll = () => {
      if (mySeq !== speakSeq) return;
      if (window.CubeVocabVoice) window.CubeVocabVoice.notifyTtsSpeaking(false);
      if (typeof options.onDone === 'function') {
        try { options.onDone(); } catch {}
      }
    };

    const runStep = (idx) => {
      if (mySeq !== speakSeq) return;
      if (idx >= steps.length) {
        finishAll();
        return;
      }
      const step = steps[idx];
      if (!step) {
        runStep(idx + 1);
        return;
      }
      if (step.type === 'pause') {
        setTimeout(() => runStep(idx + 1), Math.max(40, step.ms || 250));
        return;
      }
      if (step.type === 'ding') {
        try { if (typeof step.fn === 'function') step.fn(); } catch {}
        setTimeout(() => runStep(idx + 1), Math.max(120, step.ms || 280));
        return;
      }
      if (step.type === 'speak') {
        const isZh = !!(step.lang && /^zh/i.test(step.lang));
        const clean = isZh ? String(step.text || '').trim() : normalizeSpokenText(step.text);
        if (!clean) {
          runStep(idx + 1);
          return;
        }
        const stepPreset = step.presetId ? getZhPresetById(step.presetId) : seqPreset;

        const speakOfflineStep = () => {
          if (mySeq !== speakSeq) return;
          if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
            runStep(idx + 1);
            return;
          }
          let settled = false;
          let started = false;
          let watchdog = null;
          const doneStep = () => {
            if (settled || mySeq !== speakSeq) return;
            settled = true;
            clearTimeout(watchdog);
            runStep(idx + 1);
          };

          let voiceObj = null;
          let targetPitch = 1.0;
          let targetRate = 0.94;
          if (isZh) {
            const picked = pickTaiwanZhVoiceForPreset(stepPreset);
            voiceObj = picked.voice;
            // If a male persona falls back to a female/unknown device voice, gently lower pitch so male vs female stays distinct!
            if (stepPreset.offlineGender === 'male' && !picked.genderMatched && stepPreset.category === 'male') {
              targetPitch = Math.max(0.72, Math.min(0.84, (stepPreset.offlinePitch || 0.9) - 0.12));
            } else {
              targetPitch = stepPreset.offlinePitch || 1.0;
            }
            const baseZhRate = typeof step.rate === 'number' ? step.rate : (stepPreset.offlineRate || 0.94);
            targetRate = forceSlow ? Math.max(0.76, Math.round((baseZhRate - 0.14) * 100) / 100) : baseZhRate;
          } else {
            voiceObj = pickAmericanVoice(false);
            targetPitch = 1.0;
            targetRate = resolveNativeRate(step.rate, voiceObj, forceSlow, !!step.isSentence);
          }

          try {
            const utter = new SpeechSynthesisUtterance(clean);
            utter.lang = isZh ? 'zh-TW' : 'en-US';
            utter.rate = targetRate;
            utter.pitch = targetPitch;
            utter.volume = 1.0;
            if (voiceObj) utter.voice = voiceObj;
            activeUtterance = utter;

            utter.onstart = () => {
              started = true;
              if (!isZh) neuralFailCount = 0;
              clearTimeout(watchdog);
              watchdog = setTimeout(doneStep, Math.max(3600, clean.length * (isZh ? 240 : 185)));
            };
            utter.onend = () => {
              if (activeUtterance === utter) activeUtterance = null;
              doneStep();
            };
            utter.onerror = () => {
              if (activeUtterance === utter) activeUtterance = null;
              doneStep();
            };
            window.speechSynthesis.speak(utter);
            const startWaitMs = (voiceObj && !voiceObj.localService) ? 1950 : 1050;
            watchdog = setTimeout(() => {
              if (!started && !settled && mySeq === speakSeq) {
                doneStep();
              }
            }, startWaitMs);
          } catch {
            doneStep();
          }
        };

        if (shouldUseGeminiFor(isZh)) {
          activeGeminiAbort = new AbortController();
          synthesizeGeminiAudioUrl(clean, isZh, stepPreset, activeGeminiAbort.signal).then((blobUrl) => {
            if (mySeq !== speakSeq) return;
            if (blobUrl) {
              const playRate = isZh
                ? (forceSlow ? 0.86 : 1.0)
                : (forceSlow ? 0.72 : Math.max(0.58, Math.min(1.25, Math.round((getEffectiveSentenceRate() / 0.88) * 100) / 100)));
              const ok = playAudioBlobUrl(blobUrl, playRate, mySeq, () => runStep(idx + 1));
              if (ok) return;
            }
            speakOfflineStep();
          });
          return;
        }

        speakOfflineStep();
        return;
      }
      runStep(idx + 1);
    };

    if (seqWasBusy) {
      setTimeout(() => runStep(0), 45);
    } else {
      runStep(0);
    }
  };

  // ---------- Browser-Native Voice Letter Shooter (Web Speech API + Active-Field Homophone Resolver) ----------
  const LETTER_ALIASES = {
    a: ['a', 'ay', 'aye', 'eh', 'hey', 'ei'],
    b: ['b', 'be', 'bee', 'bi', 'bea'],
    c: ['c', 'see', 'sea', 'si', 'cee', 'ci'],
    d: ['d', 'de', 'dee', 'di'],
    e: ['e', 'ee', 'ea', 'yi'],
    f: ['f', 'ef', 'eff'],
    g: ['g', 'ge', 'gee', 'ji', 'je'],
    h: ['h', 'aitch', 'ach', 'age', 'etch'],
    i: ['i', 'eye', 'ai'],
    j: ['j', 'jay', 'jae', 'jei'],
    k: ['k', 'kay', 'kaye', 'ke'],
    l: ['l', 'el', 'ell', 'elle', 'al'],
    m: ['m', 'em', 'am', 'mm'],
    n: ['n', 'en', 'an', 'in', 'nn'],
    o: ['o', 'oh', 'owe', 'oo'],
    p: ['p', 'pe', 'pea', 'pee', 'pi'],
    q: ['q', 'cue', 'queue', 'kew', 'kyu'],
    r: ['r', 'ar', 'are', 'our', 'rr'],
    s: ['s', 'es', 'ess', 'as'],
    t: ['t', 'te', 'tea', 'tee', 'ti'],
    u: ['u', 'you', 'yu', 'yew', 'ew'],
    v: ['v', 've', 'vee', 'vi'],
    w: ['w', 'double u', 'double you', 'doubleu', 'dubya'],
    x: ['x', 'ex', 'eggs', 'ax', 'axe', 'ecs'],
    y: ['y', 'why', 'wye', 'wai', 'wy'],
    z: ['z', 'ze', 'zee', 'zed', 'zi']
  };

  const ALIAS_TO_LETTERS = new Map();
  Object.keys(LETTER_ALIASES).forEach((ch) => {
    for (const alias of LETTER_ALIASES[ch]) {
      if (!ALIAS_TO_LETTERS.has(alias)) ALIAS_TO_LETTERS.set(alias, []);
      const arr = ALIAS_TO_LETTERS.get(alias);
      if (!arr.includes(ch)) arr.push(ch);
    }
  });

  function extractLettersFromTranscript(rawText) {
    let cleaned = String(rawText || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    cleaned = cleaned.replace(/^(?:the\s+)?letter\s+/, '').trim();
    if (!cleaned) return [];
    const words = cleaned.split(' ');
    // Ignore long background conversation (> 4 words) to prevent false triggers
    if (words.length > 4) return [];

    const out = [];
    const addMapped = (phrase) => {
      const mapped = ALIAS_TO_LETTERS.get(phrase);
      if (mapped) {
        for (const ch of mapped) {
          if (!out.includes(ch)) out.push(ch);
        }
      }
    };
    // Full phrase first (captures "double u" / "double you")
    addMapped(cleaned);
    if (words.length >= 2) {
      addMapped(words.slice(-2).join(' '));
    }
    // Check last spoken token (e.g. "um tea" -> "tea" -> "t")
    const lastTok = words[words.length - 1];
    addMapped(lastTok);
    if (words.length === 1 && lastTok.length === 1 && /^[a-z]$/.test(lastTok) && !out.includes(lastTok)) {
      out.push(lastTok);
    }
    return out;
  }

  function resolveSpokenLetter(alternatives, activeLetters, expectedLetter, isFinal) {
    const alts = Array.isArray(alternatives) ? alternatives.filter(Boolean) : [];
    const rawFirst = String(alts[0] || '').trim();
    if (!alts.length) return { letter: null, matched: false, isExpected: false, raw: rawFirst };

    const activeSet = new Set((activeLetters || []).map((c) => String(c).toLowerCase()));
    const exp = expectedLetter ? String(expectedLetter).toLowerCase() : '';
    const maxCheck = isFinal ? Math.min(alts.length, 5) : Math.min(alts.length, 2);

    // 1. Expected-letter priority: fires immediately on interim OR final when spoken letter matches active target
    if (exp && activeSet.has(exp)) {
      for (let i = 0; i < maxCheck; i++) {
        const mapped = extractLettersFromTranscript(alts[i]);
        if (mapped.includes(exp)) {
          return { letter: exp, matched: true, isExpected: true, raw: rawFirst };
        }
      }
    }

    // 2. Non-expected active field letter: ONLY fire on isFinal so transient interim guesses never cause false warnings!
    if (isFinal) {
      for (let i = 0; i < Math.min(alts.length, 5); i++) {
        const mapped = extractLettersFromTranscript(alts[i]);
        for (const ch of mapped) {
          if (activeSet.has(ch)) {
            return { letter: ch, matched: true, isExpected: ch === exp, raw: rawFirst };
          }
        }
      }
    }

    return { letter: null, matched: false, isExpected: false, raw: rawFirst };
  }

  window.CubeVocabVoice = (function () {
    let enabled = false;
    let matchActive = false;
    let ttsPaused = false;
    let listening = false;
    let recognition = null;
    let restartTimer = null;
    let ttsSafetyTimer = null;
    let ttsTailTimer = null;
    let lastShotAt = 0;
    const consumedResults = new Set();
    let statusCb = null;
    let resultCb = null;
    let currentState = { enabled: false, status: 'off', text: '' };

    function getRecCtor() {
      return (typeof window !== 'undefined') ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
    }

    function emit(status, text) {
      currentState = { enabled, status, text: text || '' };
      if (typeof statusCb === 'function') {
        try { statusCb({ ...currentState }); } catch {}
      }
    }

    function stopRecognitionNow() {
      clearTimeout(restartTimer);
      restartTimer = null;
      const rec = recognition;
      recognition = null;
      listening = false;
      if (rec) {
        try { rec.onstart = rec.onresult = rec.onerror = rec.onend = null; } catch {}
        try { rec.abort(); } catch { try { rec.stop(); } catch {} }
      }
    }

    function scheduleStart(delayMs) {
      clearTimeout(restartTimer);
      if (!enabled || !matchActive || ttsPaused) return;
      restartTimer = setTimeout(() => {
        restartTimer = null;
        startRecognitionNow();
      }, delayMs);
    }

    function startRecognitionNow() {
      if (!enabled || !matchActive || ttsPaused || listening) return;
      const Ctor = getRecCtor();
      if (!Ctor) {
        enabled = false;
        emit('unsupported', '此瀏覽器不支援語音辨識（請用 Chrome／Safari 或直接點擊射擊）');
        return;
      }
      stopRecognitionNow();
      try {
        const rec = new Ctor();
        rec.lang = 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 5;
        recognition = rec;
        consumedResults.clear();

        rec.onstart = () => {
          if (recognition !== rec) return;
          listening = true;
          emit('listening', '🎙️ 收音中…直接唸出字母！');
        };

        rec.onresult = (ev) => {
          if (recognition !== rec || !enabled || !matchActive || ttsPaused) return;
          if (!ev || !ev.results) return;
          const startIdx = typeof ev.resultIndex === 'number' ? ev.resultIndex : 0;
          for (let i = startIdx; i < ev.results.length; i++) {
            if (consumedResults.has(i)) continue;
            const res = ev.results[i];
            if (!res || !res.length) continue;
            const alts = [];
            for (let k = 0; k < Math.min(res.length, 5); k++) {
              if (res[k] && res[k].transcript) alts.push(res[k].transcript);
            }
            if (!alts.length) continue;
            const now = performance.now();
            if (now - lastShotAt < 420) continue;

            if (typeof resultCb === 'function') {
              const outcome = resultCb({ alternatives: alts, isFinal: !!res.isFinal });
              if (outcome && outcome.consumed) {
                consumedResults.add(i);
                lastShotAt = now;
              } else if (res.isFinal) {
                consumedResults.add(i);
              }
            }
          }
        };

        rec.onerror = (ev) => {
          if (recognition !== rec) return;
          const err = (ev && ev.error) || 'unknown';
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            enabled = false;
            stopRecognitionNow();
            emit('denied', '🎙️ 麥克風權限被拒絕，請至瀏覽器開啟');
            return;
          }
          if (err === 'network') {
            listening = false;
            emit('error', '🎙️ 語音辨識需連線網路（仍可點擊射擊）');
            scheduleStart(2500);
            return;
          }
          // 'no-speech' and 'aborted' are normal quiet timeouts — silently restart in onend
        };

        rec.onend = () => {
          if (recognition !== rec) return;
          recognition = null;
          listening = false;
          if (enabled && matchActive && !ttsPaused) {
            scheduleStart(220);
          } else if (enabled && matchActive && ttsPaused) {
            emit('tts', '🔊 播音中（暫停收音避回音）');
          }
        };

        rec.start();
      } catch {
        listening = false;
        scheduleStart(600);
      }
    }

    return {
      isSupported: () => Boolean(getRecCtor()),
      isEnabled: () => enabled,
      getState: () => ({ ...currentState }),
      resolveSpokenLetter,
      extractLettersFromTranscript,
      setCallbacks(cbs) {
        statusCb = cbs && cbs.onStatusChange ? cbs.onStatusChange : null;
        resultCb = cbs && cbs.onResult ? cbs.onResult : null;
      },
      setEnabled(nextOn) {
        const want = Boolean(nextOn);
        if (want && !getRecCtor()) {
          enabled = false;
          emit('unsupported', '此瀏覽器不支援語音辨識（仍可觸控射擊）');
          return false;
        }
        enabled = want;
        if (!enabled) {
          stopRecognitionNow();
          emit('off', '');
          return false;
        }
        if (matchActive) {
          if (ttsPaused) {
            emit('tts', '🔊 播音中（播完自動開始收音）');
          } else {
            startRecognitionNow();
          }
        } else {
          emit('ready', '🎙️ 語音已備妥');
        }
        return true;
      },
      toggle() {
        return this.setEnabled(!enabled);
      },
      setMatchActive(isActive) {
        matchActive = Boolean(isActive);
        if (!matchActive) {
          stopRecognitionNow();
          clearTimeout(ttsTailTimer);
          clearTimeout(ttsSafetyTimer);
          ttsPaused = false;
          emit(enabled ? 'ready' : 'off', '');
        } else if (enabled && !ttsPaused) {
          scheduleStart(120);
        } else if (enabled && ttsPaused) {
          emit('tts', '🔊 播音中（暫停收音避回音）');
        }
      },
      notifyTtsSpeaking(speaking, safetyMs = 2600) {
        clearTimeout(ttsTailTimer);
        clearTimeout(ttsSafetyTimer);
        if (speaking) {
          ttsPaused = true;
          if (listening || recognition) stopRecognitionNow();
          if (enabled && matchActive) {
            emit('tts', '🔊 播音中（暫停收音避回音）');
          }
          // Safety fallback in case browser misses utter.onend
          ttsSafetyTimer = setTimeout(() => {
            ttsPaused = false;
            if (enabled && matchActive) startRecognitionNow();
          }, Math.max(1500, safetyMs || 2600));
        } else {
          // Wait 260ms echo tail after TTS finishes before reopening mic
          ttsTailTimer = setTimeout(() => {
            ttsPaused = false;
            if (enabled && matchActive) startRecognitionNow();
          }, 260);
        }
      },
      resolveSpokenWord(alternatives, activeWords, expectedWord, isFinal) {
        const alts = Array.isArray(alternatives) ? alternatives.filter(Boolean) : [];
        const rawFirst = String(alts[0] || '').trim();
        if (!alts.length) return { word: null, matched: false, isExpected: false, raw: rawFirst };

        const norm = (s) => String(s || '')
          .toLowerCase()
          .replace(/['’]/g, '')
          .replace(/[^a-z0-9\s-]/g, ' ')
          .replace(/-/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const buildForms = (w) => {
          const base = norm(w);
          const forms = new Set([base]);
          if (base && !base.includes(' ')) {
            forms.add(base + 's');
            forms.add(base + 'es');
            forms.add(base + 'ed');
            forms.add(base + 'ing');
            if (base.endsWith('y') && base.length > 2) forms.add(base.slice(0, -1) + 'ies');
            if (base.endsWith('e') && base.length > 2) {
              forms.add(base + 'd');
              forms.add(base.slice(0, -1) + 'ing');
            }
          }
          return Array.from(forms);
        };

        const activeList = (activeWords || []).map((w) => ({ orig: w, norm: norm(w), forms: buildForms(w) })).filter((x) => x.norm);
        const expNorm = norm(expectedWord);
        const expEntry = activeList.find((x) => x.norm === expNorm) || null;

        const matchesEntry = (transcriptNorm, entry) => {
          if (!transcriptNorm || !entry) return false;
          const stripped = transcriptNorm.replace(/^(?:the|a|an)\s+/, '').trim();
          for (const f of entry.forms) {
            if (transcriptNorm === f || stripped === f) return true;
            const esc = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (new RegExp(`\\b${esc}\\b`, 'i').test(transcriptNorm)) return true;
          }
          return false;
        };

        const maxCheck = isFinal ? Math.min(alts.length, 5) : Math.min(alts.length, 2);

        // 1. Expected-word priority: fires immediately on interim OR final when spoken transcript contains expected word
        if (expEntry) {
          for (let i = 0; i < maxCheck; i++) {
            const tn = norm(alts[i]);
            if (!tn) continue;
            if (matchesEntry(tn, expEntry)) {
              return { word: expEntry.orig, matched: true, isExpected: true, raw: rawFirst };
            }
          }
        }

        // 2. Wrong active field word: ONLY fire on isFinal (and ignore long chatter > 6 words unless exact)
        if (isFinal) {
          for (let i = 0; i < Math.min(alts.length, 5); i++) {
            const tn = norm(alts[i]);
            if (!tn || tn.split(' ').length > 6) continue;
            for (const entry of activeList) {
              if (matchesEntry(tn, entry)) {
                return { word: entry.orig, matched: true, isExpected: entry.norm === expNorm, raw: rawFirst };
              }
            }
          }
        }

        return { word: null, matched: false, isExpected: false, raw: rawFirst };
      }
    };
  })();

  // ---------- Original Voxel Weapon & Arcade Acoustic Synthesizer ----------
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuf = null;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.noiseBuf) {
        const len = this.ctx.sampleRate * 0.4;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      return this.ctx;
    }

    playNoiseBurst(ctx, startTime, duration, filterFreq, q, gainAmt, filterType = 'bandpass') {
      if (!this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(filterFreq, startTime);
      flt.Q.setValueAtTime(q, startTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainAmt, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(ctx.destination);
      src.start(startTime);
      src.stop(startTime + duration + 0.02);
    }

    playWeapon(profile) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (profile === 'knife' || profile === 'karambit' || profile === 'katana') {
        // Metallic blade SHING + sharp air slash WHOOSH
        const baseFreq = profile === 'katana' ? 2400 : profile === 'karambit' ? 3100 : 2700;
        this.playNoiseBurst(ctx, now, 0.14, baseFreq, 2.2, 0.16, 'highpass');
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.09);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
        return;
      }

      if (profile === 'railgun') {
        this.playNoiseBurst(ctx, now, 0.22, 1800, 1.5, 0.18, 'bandpass');
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1100, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
        return;
      }

      if (profile === 'shotgun') {
        this.playNoiseBurst(ctx, now, 0.24, 650, 0.8, 0.28, 'lowpass');
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.type = 'triangle';
        kick.frequency.setValueAtTime(175, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.18);
        kg.gain.setValueAtTime(0.24, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        kick.connect(kg);
        kg.connect(ctx.destination);
        kick.start(now);
        kick.stop(now + 0.21);
        // Subtle pump-action chk-chk click
        this.playNoiseBurst(ctx, now + 0.19, 0.05, 2200, 4, 0.06, 'bandpass');
        return;
      }

      if (profile === 'sniper' || profile === 'deagle') {
        const dur = profile === 'sniper' ? 0.28 : 0.19;
        this.playNoiseBurst(ctx, now, dur, profile === 'sniper' ? 1100 : 1400, 0.9, 0.26, 'lowpass');
        const boom = ctx.createOscillator();
        const bg = ctx.createGain();
        boom.type = 'sawtooth';
        boom.frequency.setValueAtTime(profile === 'sniper' ? 210 : 250, now);
        boom.frequency.exponentialRampToValueAtTime(40, now + dur);
        bg.gain.setValueAtTime(0.2, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + dur);
        boom.connect(bg);
        bg.connect(ctx.destination);
        boom.start(now);
        boom.stop(now + dur + 0.02);
        return;
      }

      // Pistol / SMG / Rifle / AK / Minigun crisp tactical gunshot
      const freq = profile === 'ak' ? 920 : profile === 'minigun' ? 1050 : profile === 'smg' ? 1950 : profile === 'rifle' ? 1450 : 1650;
      const dur = profile === 'minigun' ? 0.07 : profile === 'smg' ? 0.08 : 0.12;
      this.playNoiseBurst(ctx, now, dur, freq, 1.1, profile === 'ak' ? 0.22 : 0.17, 'bandpass');
      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(profile === 'ak' ? 210 : 260, now);
      punch.frequency.exponentialRampToValueAtTime(65, now + dur);
      pg.gain.setValueAtTime(0.14, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + dur);
      punch.connect(pg);
      pg.connect(ctx.destination);
      punch.start(now);
      punch.stop(now + dur + 0.01);
    }

    playClozeDing() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }

    playCountdown(isGo) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
      if (isGo) osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.28 : 0.16));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isGo ? 0.3 : 0.18));
    }

    playCorrect(combo = 1) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const boost = Math.min(combo, 8) * 28;
      [523.25 + boost, 659.25 + boost, 783.99 + boost, 1046.5 + boost].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });
    }

    playWrong() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(230, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.18);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playJump() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.12);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playShatter() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [380, 290, 200].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.028;
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.1);
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    }

    playVictory() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.08;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playBoss() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.08;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    }

    playEnemyShot() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playPlayerHurt() {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      this.playNoiseBurst(ctx, now, 0.16, 480, 0.9, 0.22, 'lowpass');
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  }

  function shadeHex(hex, factor) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  // Original Blocky Voxel Avatar Presets (Classic, Runner, Spec-Ops, Gamer, Ninja, Builder)
  const VOXEL_AVATARS = [
    {
      style: 'noob_cap',
      head: '#fde047', torso: '#2563eb', arms: '#fde047', sleeves: '#2563eb', legs: '#65a30d', shoes: '#1e293b',
      accessory: 'cap', accColor: '#ef4444', face: 'smile', emblem: 'R'
    },
    {
      style: 'bacon_hair',
      head: '#fed7aa', torso: '#334155', arms: '#fed7aa', sleeves: '#1d4ed8', legs: '#1e293b', shoes: '#0f172a',
      accessory: 'bacon', accColor: '#78350f', face: 'winning', emblem: '★'
    },
    {
      style: 'spec_ops',
      head: '#fde68a', torso: '#3f6212', arms: '#365314', sleeves: '#3f6212', legs: '#1e293b', shoes: '#0f172a',
      accessory: 'helmet', accColor: '#1f2937', face: 'shades', emblem: '⚡'
    },
    {
      style: 'gamer_hoodie',
      head: '#ffedd5', torso: '#7c3aed', arms: '#ffedd5', sleeves: '#6d28d9', legs: '#1e1b4b', shoes: '#38bdf8',
      accessory: 'headphones', accColor: '#22d3ee', face: 'chill', emblem: '🎮'
    },
    {
      style: 'ninja_cube',
      head: '#fef08a', torso: '#0f172a', arms: '#1e293b', sleeves: '#0f172a', legs: '#0f172a', shoes: '#b91c1c',
      accessory: 'headband', accColor: '#ef4444', face: 'determined', emblem: '⚔'
    },
    {
      style: 'builder_man',
      head: '#fde047', torso: '#ea580c', arms: '#fde047', sleeves: '#c2410c', legs: '#1d4ed8', shoes: '#451a03',
      accessory: 'hardhat', accColor: '#facc15', face: 'wink', emblem: 'B'
    }
  ];

  const BOSS_AVATAR = {
    style: 'golden_dominus',
    head: '#fde047', torso: '#b45309', arms: '#facc15', sleeves: '#92400e', legs: '#451a03', shoes: '#facc15',
    accessory: 'dominus', accColor: '#facc15', face: 'boss', emblem: '👑'
  };

  class CubeArenaEngine {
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
        x: 0, y: 1.85, z: -11,
        vy: 0, yaw: 0, pitch: -0.02,
        grounded: true, aiming: false, adsFactor: 0, walkCycle: 0, invulnTimer: 0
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

      this.lookTouchId = null;
      this.lookLastX = 0;
      this.lookLastY = 0;
      this.lookStartX = 0;
      this.lookStartY = 0;
      this.lookStartTime = 0;

      this.weapon = (window.CUBE_WEAPONS && window.CUBE_WEAPONS[0]) || {
        id: 'glock_tactical', name: '戰術九號手槍', type: 'pistol', isMelee: false,
        damage: 1, fireRate: 210, moveBoost: 1.0, pellets: 1, scopeStyle: 'iron',
        soundProfile: 'pistol', bodyColor: '#334155', secondaryColor: '#1e293b',
        accentColor: '#94a3b8', glowColor: '#38bdf8', beamColor: '#fde047'
      };
      this.lastFireAt = 0;
      this.recoil = 0;
      this.slashAnim = 0;
      this.slashDir = 1;
      this.minigunSpin = 0;
      this.muzzleFlash = 0;
      this.damageFlash = 0;
      this.hitFlash = 0;
      this.hitmarker = 0;
      this.hitmarkerColor = '#22c55e';
      this.screenShake = 0;
      this.hapticsEnabled = true;
      this.clozeStyle = 'listen_sentence'; // 'listen_sentence' | 'infer_cloze'
      this.clozeZhEnabled = false;
      try {
        const savedCloze = localStorage.getItem('cubevocab_cloze_style');
        if (savedCloze === 'listen_sentence' || savedCloze === 'infer_cloze') {
          this.clozeStyle = savedCloze;
        }
        this.clozeZhEnabled = localStorage.getItem('cubevocab_cloze_zh') === '1';
      } catch {}
      this.lastFireHapticAt = 0;

      this.arenaSize = 20;
      this.activeScene = (window.getSceneById && window.getSceneById('campus')) || null;
      this.obstacles = this.activeScene
        ? this.activeScene.obstacles.map((o) => ({ ...o }))
        : [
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
      const skyColors = (this.activeScene && this.activeScene.skylineColors) || ['#60a5fa', '#818cf8', '#38bdf8', '#93c5fd', '#a5b4fc'];
      this.skyline = Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 40 + (i % 3) * 6;
        return {
          x: Math.cos(angle) * dist, y: 0, z: Math.sin(angle) * dist,
          w: 5 + (i % 4) * 2, h: 9 + (i % 5) * 3.5, d: 5 + ((i + 1) % 3) * 2,
          color: skyColors[i % skyColors.length]
        };
      });
      this.stars = Array.from({ length: 30 }, (_, i) => ({
        rx: ((i * 73 + 17) % 100) / 100,
        ry: ((i * 41 + 11) % 85) / 100,
        size: 1.6 + (i % 3) * 1.1,
        phase: i * 0.9
      }));
      this.clouds = Array.from({ length: 9 }, (_, i) => ({
        x: -42 + i * 10 + (Math.random() * 4 - 2),
        y: 16 + Math.random() * 6,
        z: 16 + Math.random() * 26,
        w: 4.8 + Math.random() * 3.2,
        h: 1.2 + Math.random() * 0.5,
        d: 2.4 + Math.random() * 1.8,
        speed: 0.35 + Math.random() * 0.4
      }));

      this.bots = [];
      this.beams = [];
      this.enemyBolts = [];
      this.slashes = [];
      this.shells = [];
      this.particles = [];
      this.floatTexts = [];
      this.stageQueue = [];
      this.jumpPads = [
        { x: -8.5, z: -2, r: 1.8 },
        { x: 8.5, z: -2, r: 1.8 },
        { x: 0, z: 6, r: 2.0 }
      ];

      this.config = { grade: 'elem', scene: 'auto', topic: 'all', mode: 'arena', autoSpeak: true, stageNumber: 1, wordsPerStage: 10 };
      this.state = {
        stageNumber: 1, wordIndex: 0, wordsPerStage: 10, stageWords: [],
        score: 0, pointsEarned: 0, hp: 6, maxHp: 6, combo: 0, maxCombo: 0,
        correctCount: 0, shotCount: 0, targetWord: null, isBossWave: false,
        activeScene: this.activeScene,
        hintRevealed: false, waveTimer: 0
      };

      this.offscreenLeft = false;
      this.offscreenRight = false;

      this.bindEvents();
      this.resize();
      this.startIdleLoop();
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

      window.addEventListener('keydown', (e) => {
        if (!this.running || this.countdownActive) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        this.keys[e.code] = true;
        if (e.code === 'Space') { e.preventDefault(); this.jump(); }
        else if (e.code === 'KeyR') this.replayTargetAudio();
        else if (e.code === 'KeyQ') this.revealHint();
        else if (e.code === 'KeyP') this.togglePause();
        else if (e.code === 'Digit1') {
          if (this.cb.onSelectSlot) this.cb.onSelectSlot('gun');
        } else if (e.code === 'Digit2') {
          if (this.cb.onSelectSlot) this.cb.onSelectSlot('knife');
        }
      });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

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
          if (this.mouseDragMoved) this.addLookDelta(e.movementX * 0.9, e.movementY * 0.9);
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
        if (e.button === 0 && this.findBotAt(this.mouseX, this.mouseY, 34)) {
          this.fire(this.mouseX, this.mouseY);
          this.isMouseDragging = false;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (!this.isMouseDragging) return;
        const wasDrag = this.mouseDragMoved;
        this.isMouseDragging = false;
        if (!wasDrag && e.button === 0 && this.running && !this.paused && !this.countdownActive) {
          this.fire(this.mouseX, this.mouseY);
        }
      });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Touch on canvas: drag pans camera smoothly; quick tap shoots/slashes tapped bot immediately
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
      if (window.unlockVoiceAudio) window.unlockVoiceAudio();
    }

    setJoystick(x, y) {
      this.joyX = Math.max(-1, Math.min(1, Number(x) || 0));
      this.joyY = Math.max(-1, Math.min(1, Number(y) || 0));
    }

    addLookDelta(dx, dy) {
      if (!this.running || this.paused || this.countdownActive) return;
      const locked = this.findBotAt(this.width * 0.5, this.height * 0.5, 48);
      const mult = (this.player.aiming ? 0.45 : 1.0) * (locked ? 0.58 : 1.0);
      this.player.yaw += dx * 0.0046 * mult;
      this.player.pitch = Math.max(-0.32, Math.min(0.32, this.player.pitch - dy * 0.0032 * mult));
    }

    nudgeCameraTowardBots(dir) {
      if (!this.running || this.paused) return;
      this.player.yaw += dir * 0.55;
    }

    setTouchControlsActive(active) { this.touchControlsActive = !!active; }

    setTriggerHeld(held) {
      this.triggerHeld = !!held;
      if (this.triggerHeld && this.running && !this.paused && !this.countdownActive) {
        this.lastInputWasTouch = true;
        this.fireCenter();
      }
    }

    setAiming(aim) {
      this.player.aiming = this.weapon.isMelee ? false : !!aim;
      if (this.cb.onAimChange) this.cb.onAimChange(this.player.aiming);
    }

    toggleAiming() {
      if (this.weapon.isMelee) return;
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

    setWeapon(wp) {
      if (!wp) return;
      this.weapon = wp;
      if (wp.isMelee && this.player.aiming) this.setAiming(false);
    }

    setMuted(m) { this.sfx.muted = !!m; }

    setHapticsEnabled(enabled) {
      this.hapticsEnabled = !!enabled;
      if (!this.hapticsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(0); } catch {}
      }
    }

    triggerHaptic(kind, weaponType = '') {
      if (!this.hapticsEnabled) return;
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      const now = performance.now();
      let pattern = null;
      if (kind === 'fire') {
        if (now - this.lastFireHapticAt < 85) return;
        this.lastFireHapticAt = now;
        const heavy = ['sniper', 'm24', 'barrett', 'shotgun', 'autoshotgun', 'railgun', 'plasma_cannon', 'laser_cannon', 'deagle', 'revolver'];
        const medium = ['rifle', 'ak', 'scar', 'aug', 'lmg', 'minigun'];
        pattern = heavy.includes(weaponType) ? 26 : medium.includes(weaponType) ? 16 : 11;
      } else if (kind === 'meleeSwing') {
        if (now - this.lastFireHapticAt < 90) return;
        this.lastFireHapticAt = now;
        pattern = 12;
      } else if (kind === 'hitCorrect') {
        pattern = [22, 28, 38];
      } else if (kind === 'hitBossArmor') {
        pattern = [30, 24, 24];
      } else if (kind === 'bossDefeat') {
        pattern = [34, 28, 34, 28, 60];
      } else if (kind === 'hitWrong') {
        pattern = [45, 32, 45];
      } else if (kind === 'spellWrong') {
        pattern = [55, 35, 55];
      } else if (kind === 'spellLetterOk') {
        pattern = [16, 20, 22];
      } else if (kind === 'playerHit') {
        pattern = [52, 36, 52];
      } else if (kind === 'pickup') {
        pattern = [16, 22, 24];
      } else if (kind === 'toggleOn') {
        pattern = 18;
      }
      if (pattern) {
        try { navigator.vibrate(pattern); } catch {}
      }
    }

    syncVoiceMatchState() {
      if (!window.CubeVocabVoice) return;
      const voiceMode = this.config.mode === 'listen' || this.config.mode === 'cloze';
      const shouldListen = this.running && !this.paused && !this.countdownActive && voiceMode;
      window.CubeVocabVoice.setMatchActive(shouldListen);
    }

    getClozeStyle() {
      return this.clozeStyle === 'infer_cloze' ? 'infer_cloze' : 'listen_sentence';
    }

    setClozeStyle(style, replayNow = true) {
      const next = style === 'infer_cloze' ? 'infer_cloze' : 'listen_sentence';
      this.clozeStyle = next;
      try { localStorage.setItem('cubevocab_cloze_style', next); } catch {}
      if (this.running && this.config.mode === 'cloze') {
        this.emitHud();
        if (replayNow && !this.paused && !this.countdownActive && this.state.targetWord && !this.state.clozeSolved) {
          this.speakClozePrompt(this.state.targetWord, { toggleSlowOnRepeat: false });
        }
      }
      return this.clozeStyle;
    }

    getClozeZhEnabled() {
      return !!this.clozeZhEnabled;
    }

    setClozeZhEnabled(enabled, replayNow = true) {
      this.clozeZhEnabled = !!enabled;
      try { localStorage.setItem('cubevocab_cloze_zh', this.clozeZhEnabled ? '1' : '0'); } catch {}
      if (this.running && this.config.mode === 'cloze') {
        this.emitHud();
        if (replayNow && !this.paused && !this.countdownActive && this.state.targetWord && !this.state.clozeSolved) {
          this.speakClozePrompt(this.state.targetWord, { toggleSlowOnRepeat: false });
        }
      }
      return this.clozeZhEnabled;
    }

    buildClozeFullSentence(target) {
      if (!target) return '';
      const ex = String(target.ex || '').trim();
      if (/_{2,}/.test(ex)) {
        return ex.replace(/_{2,}/g, target.w).replace(/\s+/g, ' ').trim();
      }
      return target.w || '';
    }

    speakClozePrompt(target, opts = {}) {
      if (!target) return;
      const ex = String(target.ex || '').trim();
      const hasBlank = /_{2,}/.test(ex);
      const fullSentence = this.buildClozeFullSentence(target);
      const zhSentence = (this.clozeZhEnabled && window.getClozeSentenceZh) ? window.getClozeSentenceZh(target) : '';
      const slowOpt = {
        toggleSlowOnRepeat: !!opts.toggleSlowOnRepeat,
        slow: !!opts.slow,
        onDone: opts.onDone
      };

      // When already solved (e.g. Infer-Cloze celebration), read the complete filled sentence clearly!
      if (opts.fullSentenceOnly) {
        if (window.speakEnglishSequence) {
          window.speakEnglishSequence([{ type: 'speak', text: fullSentence, isSentence: true }], {
            ...slowOpt,
            key: `cloze_full_${target.w}`
          });
        } else {
          window.speakEnglishWord(fullSentence, 0.82);
        }
        return;
      }

      if (this.clozeStyle === 'infer_cloze') {
        if (hasBlank && window.speakEnglishSequence) {
          const parts = ex.split(/_{2,}/);
          const before = String(parts[0] || '').trim();
          const after = parts.slice(1).join(' ').trim();
          const steps = [];
          if (/[a-zA-Z]/.test(before)) steps.push({ type: 'speak', text: before, isSentence: true });
          steps.push({ type: 'ding', fn: () => this.sfx.playClozeDing(), ms: 280 });
          if (/[a-zA-Z]/.test(after)) steps.push({ type: 'speak', text: after, isSentence: true });
          if (zhSentence) {
            steps.push({ type: 'pause', ms: 420 });
            steps.push({ type: 'speak', text: zhSentence, lang: 'zh-TW' });
          }
          window.speakEnglishSequence(steps, {
            ...slowOpt,
            key: `cloze_infer_${target.w}`
          });
        } else {
          this.sfx.playClozeDing();
        }
        return;
      }

      // Default 'listen_sentence': speak complete sentence calmly -> (optional zh-TW sentence) -> repeat target word!
      if (window.speakEnglishSequence) {
        const steps = [{ type: 'speak', text: fullSentence, isSentence: true }];
        if (zhSentence) {
          steps.push({ type: 'pause', ms: 450 });
          steps.push({ type: 'speak', text: zhSentence, lang: 'zh-TW' });
          steps.push({ type: 'pause', ms: 480 });
        } else {
          steps.push({ type: 'pause', ms: 650 });
        }
        steps.push({ type: 'speak', text: target.w });
        window.speakEnglishSequence(steps, {
          ...slowOpt,
          key: `cloze_listen_${target.w}`
        });
      } else {
        window.speakEnglishWord(fullSentence, undefined, { toggleSlowOnRepeat: !!opts.toggleSlowOnRepeat });
      }
    }

    togglePause() {
      if (!this.running) return;
      this.paused = !this.paused;
      if (this.paused && window.cancelEnglishSpeech) window.cancelEnglishSpeech();
      this.syncVoiceMatchState();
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
      if (!this.state.targetWord) return;
      if (this.config.mode === 'cloze') {
        this.speakClozePrompt(this.state.targetWord, {
          toggleSlowOnRepeat: true,
          fullSentenceOnly: !!this.state.clozeSolved
        });
        return;
      }
      window.speakEnglishWord(this.state.targetWord.w, undefined, { toggleSlowOnRepeat: true });
    }

    revealHint() {
      if (!this.running || this.paused || !this.state.targetWord || this.state.hintRevealed) return;
      this.state.hintRevealed = true;
      this.emitHud();
    }

    setScene(sceneId, silent = false) {
      if (!window.getSceneById) return;
      const next = window.getSceneById(sceneId || 'campus');
      if (!next) return;
      const changed = !this.activeScene || this.activeScene.id !== next.id;
      this.activeScene = next;
      if (this.state) this.state.activeScene = next;
      if (changed) {
        this.obstacles = next.obstacles.map((o) => ({ ...o }));
        const skyColors = next.skylineColors || ['#60a5fa', '#818cf8', '#38bdf8', '#93c5fd', '#a5b4fc'];
        for (let i = 0; i < this.skyline.length; i++) {
          this.skyline[i].color = skyColors[i % skyColors.length];
        }
        if (!silent && this.running && this.cb.onSceneChange) {
          this.cb.onSceneChange(next);
        }
        if (!this.running) this.renderScene(true);
      }
    }

    buildLessonClusterQueue(pool, wordsPerStage) {
      if (!Array.isArray(pool) || !pool.length) return [];
      const resolveScene = (item) => (window.resolveSceneForWord ? window.resolveSceneForWord(item) : (item.scene || 'campus'));
      const groups = new Map();
      for (const item of pool) {
        const sid = resolveScene(item);
        if (!groups.has(sid)) groups.set(sid, []);
        groups.get(sid).push(item);
      }
      const sceneOrder = (window.CUBEVOCAB_SCENES || []).map((s) => s.id);
      const keys = Array.from(groups.keys()).sort((a, b) => {
        const ia = sceneOrder.indexOf(a);
        const ib = sceneOrder.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
      if (!keys.length) return [];

      // Prefer scenes with >= 4 words so each 10-question stage feels like a cohesive lesson scene chapter
      const richKeys = keys.filter((k) => groups.get(k).length >= 4);
      const primaryPool = richKeys.length ? richKeys : keys;
      const startIdx = ((this.state.stageNumber || 1) - 1) % primaryPool.length;
      const orderedKeys = [
        ...primaryPool.slice(startIdx),
        ...primaryPool.slice(0, startIdx),
        ...keys.filter((k) => !primaryPool.includes(k))
      ];

      const queue = [];
      for (const sid of orderedKeys) {
        if (queue.length >= wordsPerStage) break;
        const shuffled = groups.get(sid).slice().sort(() => Math.random() - 0.5);
        for (const item of shuffled) {
          if (queue.length >= wordsPerStage) break;
          queue.push(item);
        }
      }
      return queue;
    }

    startStage(opts) {
      this.config = Object.assign({}, this.config, opts || {});
      if (this.idleRafId) cancelAnimationFrame(this.idleRafId);

      const isEndless = this.config.mode === 'endless';
      this.player = { x: 0, y: 1.85, z: -11, vy: 0, yaw: 0, pitch: -0.02, grounded: true, aiming: false, adsFactor: 0, walkCycle: 0, invulnTimer: 0 };
      this.state = {
        stageNumber: this.config.stageNumber || 1,
        wordIndex: 0,
        wordsPerStage: isEndless ? 9999 : (this.config.wordsPerStage || 10),
        isEndless,
        stageWords: [],
        score: 0, pointsEarned: 0, hp: 6, maxHp: 6, combo: 0, maxCombo: 0,
        correctCount: 0, shotCount: 0, targetWord: null, isBossWave: false, isMiniBossWave: false,
        activeScene: this.activeScene,
        hintRevealed: false, waveTimer: 0,
        listenSpell: null,
        clozeSolved: false,
        clozeCompleteTimer: 0
      };

      // Pre-build cohesive Lesson Scene stage queue so all 10 words evoke the lesson's visual scene!
      const pool = this.getCandidatePool();
      this.stageQueue = (!isEndless && this.config.mode !== 'mistakes')
        ? this.buildLessonClusterQueue(pool, this.state.wordsPerStage)
        : [];
      if (this.config.scene && this.config.scene !== 'auto') {
        this.setScene(this.config.scene, true);
      } else if (this.stageQueue.length > 0) {
        const firstSid = window.resolveSceneForWord ? window.resolveSceneForWord(this.stageQueue[0]) : (this.stageQueue[0].scene || 'campus');
        this.setScene(firstSid, true);
      }

      this.bots = [];
      this.beams = [];
      this.enemyBolts = [];
      this.slashes = [];
      this.shells = [];
      this.particles = [];
      this.floatTexts = [];
      this.pickups = [];
      this.buffs = { doublePts: 0, turbo: 0 };
      this.paused = false;
      this.running = true;
      this.countdownActive = true;
      this.syncVoiceMatchState();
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

      ['3', '2', '1', 'GO!'].forEach((lbl, idx) => {
        setTimeout(() => {
          if (!this.running) return;
          const isGo = idx === 3;
          this.sfx.playCountdown(isGo);
          if (this.cb.onCountdown) this.cb.onCountdown(lbl, isGo);
          if (isGo) {
            this.countdownActive = false;
            this.spawnWave();
            this.syncVoiceMatchState();
            setTimeout(() => {
              if (this.cb.onCountdown) this.cb.onCountdown(null, false);
            }, 440);
          }
        }, idx * 500);
      });
    }

    stopGame() {
      this.running = false;
      this.paused = false;
      this.countdownActive = false;
      this.player.aiming = false;
      if (window.cancelEnglishSpeech) window.cancelEnglishSpeech();
      this.syncVoiceMatchState();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.startIdleLoop();
    }

    getCandidatePool() {
      const bank = window.CUBE_VOCAB_BANK || [];
      const custom = (this.cb.getCustomWords && this.cb.getCustomWords()) || [];
      const combined = [...custom, ...bank];
      const resolveScene = (item) => (window.resolveSceneForWord ? window.resolveSceneForWord(item) : (item.scene || 'campus'));

      if (this.config.mode === 'mistakes' && this.cb.getMistakeWords) {
        const mw = this.cb.getMistakeWords();
        if (mw && mw.length > 0) {
          const matched = combined.filter((i) => mw.includes(i.w));
          if (matched.length) return matched;
        }
      }
      if (this.config.grade === 'custom' && custom.length > 0 && (!Array.isArray(this.config.books) || !this.config.books.length)) {
        return custom.slice();
      }
      let basePool = null;
      if (Array.isArray(this.config.books) && this.config.books.length > 0) {
        const bookSet = new Set(this.config.books);
        const matched = [];
        const seenW = new Set();
        if (bookSet.has('custom') && custom.length > 0) {
          for (const item of custom) {
            const k = item.w.toLowerCase();
            if (!seenW.has(k)) { seenW.add(k); matched.push(item); }
          }
        }
        for (const item of bank) {
          if (bookSet.has(item.book) || (item.lesson && bookSet.has(item.lesson))) {
            const k = item.w.toLowerCase();
            if (!seenW.has(k)) { seenW.add(k); matched.push(item); }
          }
        }
        if (matched.length) basePool = matched;
      }
      if (!basePool) {
        let pool = bank.slice();
        if (this.config.book && this.config.book !== 'all') {
          const byBook = pool.filter((i) => i.book === this.config.book || i.lesson === this.config.book);
          if (byBook.length) pool = byBook;
        } else if (this.config.grade === 'elem') pool = pool.filter((i) => i.grade === 'elem');
        else if (this.config.grade === 'jh') pool = pool.filter((i) => i.grade === 'jh');
        else if (this.config.grade === 'hs') pool = pool.filter((i) => i.grade === 'hs');
        basePool = pool.length ? pool : bank;
      }

      // If user explicitly picked a Lesson Scene, filter to that scene (expanding smoothly to full scene if < 4 words)
      if (this.config.scene && this.config.scene !== 'auto') {
        const sid = this.config.scene;
        const inSelected = basePool.filter((i) => resolveScene(i) === sid);
        if (inSelected.length >= 4) return inSelected;
        const allInScene = combined.filter((i) => resolveScene(i) === sid);
        if (allInScene.length) {
          const seen = new Set(inSelected.map((i) => i.w.toLowerCase()));
          const merged = inSelected.slice();
          for (const item of allInScene) {
            const k = item.w.toLowerCase();
            if (!seen.has(k)) { seen.add(k); merged.push(item); }
          }
          return merged;
        }
      }
      return basePool;
    }

    pickDistractors(target, count) {
      const bank = window.CUBE_VOCAB_BANK || [];
      const custom = (this.cb.getCustomWords && this.cb.getCustomWords()) || [];
      const resolveScene = (item) => (window.resolveSceneForWord ? window.resolveSceneForWord(item) : (item.scene || 'campus'));
      const targetScene = resolveScene(target);
      const chosen = [];
      const addUnique = (arr) => {
        for (const item of arr.slice().sort(() => Math.random() - 0.5)) {
          if (chosen.length >= count) break;
          if (item.w !== target.w && !chosen.some((c) => c.w === item.w)) chosen.push(item);
        }
      };
      if (Array.isArray(this.config.books) && this.config.books.length > 0) {
        const bookSet = new Set(this.config.books);
        const activePool = [];
        if (bookSet.has('custom')) activePool.push(...custom);
        for (const item of bank) {
          if (bookSet.has(item.book) || (item.lesson && bookSet.has(item.lesson))) activePool.push(item);
        }
        // First prefer distractors from the SAME curriculum lesson, then same 3D lesson scene!
        if (target.lesson) {
          const sameLessonInBooks = activePool.filter((i) => i.w !== target.w && i.lesson === target.lesson);
          if (sameLessonInBooks.length) addUnique(sameLessonInBooks);
        }
        const sameSceneInBooks = activePool.filter((i) => i.w !== target.w && resolveScene(i) === targetScene);
        if (sameSceneInBooks.length) addUnique(sameSceneInBooks);
        if (activePool.length > 1) addUnique(activePool.filter((i) => i.w !== target.w));
      }
      if (this.config.grade === 'custom' && custom.length > 1) {
        addUnique(custom.filter((i) => i.w !== target.w));
      }
      if (target.lesson) {
        const sameLessonBank = bank.filter((i) => i.w !== target.w && i.lesson === target.lesson);
        if (sameLessonBank.length) addUnique(sameLessonBank);
      }
      const sameSceneBank = bank.filter((i) => i.w !== target.w && resolveScene(i) === targetScene);
      if (sameSceneBank.length) addUnique(sameSceneBank);
      if (target.book) {
        const sameBook = bank.filter((i) => i.w !== target.w && i.book === target.book);
        if (sameBook.length) addUnique(sameBook);
      }
      const sameGrade = bank.filter((i) => i.w !== target.w && i.grade === target.grade);
      const sameTopic = sameGrade.filter((i) => i.topic === target.topic);
      if (sameTopic.length) addUnique(sameTopic.slice(0, Math.max(1, count - 1)));
      addUnique(sameGrade);
      addUnique(bank.filter((i) => i.w !== target.w));
      return chosen.slice(0, count);
    }

    buildListenSpellingPlan(target) {
      const wordStr = String((target && target.w) || '').trim();
      const letterPositions = [];
      for (let i = 0; i < wordStr.length; i++) {
        if (/[a-zA-Z]/.test(wordStr[i])) letterPositions.push(i);
      }
      const L = letterPositions.length;
      if (L === 0) return null;

      let blankCount = 1;
      if (L <= 4) blankCount = 1;
      else if (L <= 6) blankCount = 2;
      else if (L <= 8) blankCount = 3;
      else if (L <= 10) blankCount = 4;
      else blankCount = 5;

      // Preserve the first letter as a phonics anchor whenever word has >= 2 letters
      const candidates = L >= 2 ? letterPositions.slice(1) : letterPositions.slice();
      blankCount = Math.min(blankCount, candidates.length);

      // Bias slightly toward vowels & phonics-rich middle/end letters while keeping replay variety
      const scored = candidates.map((pos) => {
        const ch = wordStr[pos].toLowerCase();
        const isVowel = /[aeiou]/.test(ch);
        return { pos, score: (isVowel ? 0.38 : 0.72) * Math.random() };
      }).sort((a, b) => a.score - b.score);

      const picked = new Set();
      const wouldMakeAdjacent = (pos) => picked.has(pos - 1) || picked.has(pos + 1);
      const wouldMakeTriple = (pos) =>
        (picked.has(pos - 1) && picked.has(pos - 2)) ||
        (picked.has(pos + 1) && picked.has(pos + 2)) ||
        (picked.has(pos - 1) && picked.has(pos + 1));

      if (L >= 6) {
        for (const item of scored) {
          if (picked.size >= blankCount) break;
          if (!wouldMakeAdjacent(item.pos)) picked.add(item.pos);
        }
      }
      for (const item of scored) {
        if (picked.size >= blankCount) break;
        if (!picked.has(item.pos) && !wouldMakeTriple(item.pos)) picked.add(item.pos);
      }
      for (const item of scored) {
        if (picked.size >= blankCount) break;
        if (!picked.has(item.pos)) picked.add(item.pos);
      }

      const blankIndices = Array.from(picked).sort((a, b) => a - b);
      const expectedLetters = blankIndices.map((pos) => wordStr[pos].toLowerCase());
      const expectedDisplay = blankIndices.map((pos) => wordStr[pos]);

      const distractorCount = blankCount === 1 ? 3 : blankCount <= 4 ? 2 : 1;
      const confusables = {
        a: ['e', 'o', 'u', 'i'], e: ['a', 'i', 'o', 'y'], i: ['e', 'y', 'a', 'u'],
        o: ['u', 'a', 'e', 'w'], u: ['o', 'a', 'e', 'i'],
        b: ['d', 'p', 'v', 'm'], c: ['k', 's', 'g', 't'], d: ['b', 't', 'g', 'p'],
        f: ['v', 'p', 't', 's'], g: ['j', 'c', 'k', 'q'], h: ['n', 'r', 'k', 'w'],
        j: ['g', 'y', 'z', 'c'], k: ['c', 'g', 't', 'q'], l: ['r', 'n', 'i', 't'],
        m: ['n', 'w', 'b', 'v'], n: ['m', 'r', 'l', 'h'], p: ['b', 'd', 'f', 't'],
        q: ['k', 'g', 'c', 'p'], r: ['l', 'n', 'w', 'v'], s: ['c', 'z', 'x', 't'],
        t: ['d', 'p', 'k', 'l'], v: ['f', 'w', 'b', 'u'], w: ['v', 'm', 'u', 'r'],
        x: ['s', 'z', 'k', 'c'], y: ['i', 'e', 'j', 'u'], z: ['s', 'c', 'x', 'j']
      };
      const forbidden = new Set(expectedLetters);
      const pool = [];
      for (const ch of expectedLetters) {
        const list = confusables[ch] || [];
        for (const d of list) {
          if (!forbidden.has(d) && !pool.includes(d)) pool.push(d);
        }
      }
      const fallbackLetters = 'etaoinshrdlcumwfgypbvkjxqz'.split('');
      const distractors = [];
      for (const d of pool.sort(() => Math.random() - 0.5)) {
        if (distractors.length >= distractorCount) break;
        distractors.push(d);
        forbidden.add(d);
      }
      for (const d of fallbackLetters.sort(() => Math.random() - 0.5)) {
        if (distractors.length >= distractorCount) break;
        if (!forbidden.has(d)) {
          distractors.push(d);
          forbidden.add(d);
        }
      }

      const botEntries = [
        ...expectedLetters.map((ch, idx) => ({ letter: ch, displayLetter: expectedDisplay[idx], isBlankLetter: true })),
        ...distractors.map((ch) => ({ letter: ch, displayLetter: ch, isBlankLetter: false }))
      ].sort(() => Math.random() - 0.5);

      return {
        word: wordStr,
        blankIndices,
        expectedLetters,
        expectedDisplay,
        filledCount: 0,
        totalBlanks: blankIndices.length,
        wrongAttempts: 0,
        lastFillAt: 0,
        wrongPulse: 0,
        lastWarningText: '',
        completing: false,
        completeTimer: 0,
        botEntries
      };
    }

    spawnWave() {
      const pool = this.getCandidatePool();
      let target = null;
      if (Array.isArray(this.stageQueue) && this.stageQueue.length > 0) {
        target = this.stageQueue.shift();
      }
      if (!target) {
        const recentSlice = this.state.stageWords.slice(-Math.min(pool.length - 1, 20));
        const used = new Set(recentSlice.map((w) => w.w));
        let fresh = pool.filter((i) => !used.has(i.w));
        if (!fresh.length) fresh = pool;
        target = fresh[Math.floor(Math.random() * fresh.length)];
      }

      // Morph 3D arena to the target word's Lesson Scene so visuals continuously anchor curriculum memory!
      const targetSceneId = (this.config.scene && this.config.scene !== 'auto')
        ? this.config.scene
        : (window.resolveSceneForWord ? window.resolveSceneForWord(target) : (target.scene || 'campus'));
      this.setScene(targetSceneId, this.state.wordIndex === 0);

      const waveNum = this.state.wordIndex + 1;
      const isBoss = this.state.isEndless
        ? (waveNum % 10 === 0)
        : (this.state.wordIndex === this.state.wordsPerStage - 1);
      const isMiniBoss = !isBoss && (
        this.state.isEndless
          ? (waveNum % 5 === 0)
          : (this.state.wordsPerStage >= 8 && waveNum === 5)
      );
      const tier = this.state.isEndless ? (1 + Math.floor((waveNum - 1) / 5)) : this.state.stageNumber;
      const spellPlan = this.config.mode === 'listen' ? this.buildListenSpellingPlan(target) : null;

      const fam = (this.cb.getWordFamiliarity && this.cb.getWordFamiliarity(target.w)) || {
        key: 'learning',
        badge: '📘練習標準 0.9x',
        pillClass: 'bg-sky-100 text-sky-800',
        moveMult: 0.92,
        attackDelayMult: 1.05,
        graceSec: 1.8,
        masteredCount: 1
      };

      this.state.targetWord = target;
      this.state.wordFamiliarity = fam;
      this.state.isBossWave = isBoss;
      this.state.isMiniBossWave = isMiniBoss;
      this.state.hintRevealed = false;
      this.state.waveTimer = 0;
      this.state.listenSpell = spellPlan;
      this.state.clozeSolved = false;
      this.state.clozeCompleteTimer = 0;
      this.enemyBolts = [];

      const fwdX = Math.sin(this.player.yaw);
      const fwdZ = Math.cos(this.player.yaw);
      const rightX = Math.cos(this.player.yaw);
      const rightZ = -Math.sin(this.player.yaw);

      if (spellPlan) {
        const entries = spellPlan.botEntries;
        const count = entries.length;
        const laneSpacing = count <= 4 ? 5.1 : count === 5 ? 4.35 : 3.85;
        const flankStep = count <= 4 ? 0.42 : count === 5 ? 0.34 : 0.28;
        this.activeRusherIdx = Math.floor(Math.random() * count);
        this.rusherRotateTimer = 4.4 * Math.max(0.85, fam.attackDelayMult || 1);

        this.bots = entries.map((entry, idx) => {
          const flankIndex = idx - (count - 1) * 0.5;
          const lateral = flankIndex * laneSpacing;
          const baseDist = fam.moveMult < 0.8 ? 15.6 : 14.4;
          const dist = baseDist + (idx % 2) * 2.2;
          const bx = Math.max(-15, Math.min(15, this.player.x + fwdX * dist + rightX * lateral));
          const bz = Math.max(-13, Math.min(15.5, this.player.z + fwdZ * dist + rightZ * lateral));
          const avatar = VOXEL_AVATARS[(idx + this.state.wordIndex * 2 + tier) % VOXEL_AVATARS.length];
          const speedBase = Math.min(1.25, 0.72 + tier * 0.08);

          return {
            id: `${this.state.stageNumber}-${this.state.wordIndex}-L${idx}`,
            word: target,
            isLetterBot: true,
            letter: entry.letter,
            displayLetter: entry.displayLetter,
            isBlankLetter: entry.isBlankLetter,
            isCorrect: false,
            isBoss: false,
            isMiniBoss: false,
            bossRevealed: false, dimmed: false,
            x: bx, y: 0, z: bz, homeX: bx,
            flankIndex,
            flankAngle: flankIndex * flankStep,
            laneSlot: idx,
            vx: (idx % 2 === 0 ? 1 : -1) * speedBase,
            vz: (Math.random() - 0.5) * 0.3,
            scale: 1.05, hp: 1, maxHp: 1, avatar,
            walkPhase: Math.random() * Math.PI * 2,
            hitFlash: 0, hopOffset: 0, screenBox: null,
            fireCooldown: 2.5 + idx * 1.1,
            attackCharge: 0,
            meleeCooldown: 1.75 * (fam.attackDelayMult || 1)
          };
        });
      } else {
        const distractorCount = isBoss ? 2 : (tier <= 1 && waveNum <= 3) ? 2 : 3;
        const words = [target, ...this.pickDistractors(target, distractorCount)].sort(() => Math.random() - 0.5);
        const laneSpacing = words.length === 3 ? 6.8 : 5.4;
        const initialRusher = Math.floor(Math.random() * words.length);
        this.activeRusherIdx = initialRusher;
        this.rusherRotateTimer = 3.8 * Math.max(0.8, fam.attackDelayMult || 1);

        this.bots = words.map((wObj, idx) => {
          const isCorrect = wObj.w === target.w;
          const flankIndex = idx - (words.length - 1) * 0.5;
          const lateral = flankIndex * laneSpacing;
          // Give extra reading & listening buffer distance on brand-new or mistake words
          const baseDist = fam.moveMult < 0.8 ? 14.8 : 13.4;
          const dist = baseDist + (idx % 2) * 2.1;
          const bx = Math.max(-15, Math.min(15, this.player.x + fwdX * dist + rightX * lateral));
          const bz = Math.max(-13, Math.min(15.5, this.player.z + fwdZ * dist + rightZ * lateral));
          const scale = 1.05;
          // High-HP disguised Boss (Wave 10 / every 10th) & Mini-Boss (Wave 5 / every 5th) + Stage 2+ armored targets!
          let maxHp = 1;
          if (isCorrect) {
            if (isBoss) maxHp = 8 + Math.min(12, (tier - 1) * 3);
            else if (isMiniBoss) maxHp = 4 + Math.min(6, (tier - 1) * 2);
            else if (tier >= 2 && waveNum % 2 === 1) maxHp = 2 + (tier >= 4 ? 1 : 0);
          }
          // Boss & Mini-Boss blend in with normal voxel avatars (never obviously golden or oversized!)
          const avatar = VOXEL_AVATARS[(idx + this.state.wordIndex * 2 + tier) % VOXEL_AVATARS.length];
          const speedBase = Math.min(1.55, 0.85 + tier * 0.11);

          return {
            id: `${this.state.stageNumber}-${this.state.wordIndex}-${idx}`,
            word: wObj, isCorrect,
            isBoss: (isBoss || isMiniBoss) && isCorrect,
            isMiniBoss: isMiniBoss && isCorrect,
            bossRevealed: false, dimmed: false,
            x: bx, y: 0, z: bz, homeX: bx,
            flankIndex,
            flankAngle: flankIndex * (words.length === 3 ? 0.58 : 0.44),
            laneSlot: idx,
            vx: (idx % 2 === 0 ? 1 : -1) * speedBase,
            vz: (Math.random() - 0.5) * 0.35,
            scale, hp: maxHp, maxHp, avatar,
            walkPhase: Math.random() * Math.PI * 2,
            hitFlash: 0, hopOffset: 0, screenBox: null,
            fireCooldown: 2.2 + idx * 1.15 + Math.random() * 0.65,
            attackCharge: 0,
            meleeCooldown: 1.4 * (fam.attackDelayMult || 1)
          };
        });
      }

      if (isBoss) this.sfx.playBoss();
      if (this.config.autoSpeak || this.config.mode === 'listen' || this.config.mode === 'cloze') {
        setTimeout(() => {
          if (this.running && !this.paused && this.state.targetWord === target && !this.state.clozeSolved) {
            if (this.config.mode === 'cloze') {
              this.speakClozePrompt(target, { toggleSlowOnRepeat: false });
            } else {
              this.replayTargetAudio();
            }
          }
        }, 160);
      }
      this.emitHud();
    }

    spawnPickup(x, z, forceType = null) {
      if (!this.pickups) this.pickups = [];
      if (this.pickups.length >= 2) this.pickups.shift();
      const kinds = ['double', 'turbo', 'heal'];
      let kind = forceType;
      if (!kind) {
        if (this.state.hp <= 3 && Math.random() < 0.55) kind = 'heal';
        else kind = kinds[Math.floor(Math.random() * kinds.length)];
      }
      const meta = kind === 'heal'
        ? { color: '#ef4444', icon: '❤️ 醫療包' }
        : kind === 'double'
          ? { color: '#facc15', icon: '⚡ 2x積分' }
          : { color: '#38bdf8', icon: '🔥 狂暴加速' };
      this.pickups.push({
        kind, color: meta.color, icon: meta.icon,
        x: Math.max(-13, Math.min(13, x)),
        z: Math.max(-10, Math.min(13, z)),
        life: 16
      });
    }

    emitHud() {
      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          ...this.state,
          mode: this.config.mode,
          clozeStyle: this.getClozeStyle(),
          clozeZhEnabled: this.getClozeZhEnabled(),
          aiming: this.player.aiming,
          weapon: this.weapon,
          buffs: this.buffs || { doublePts: 0, turbo: 0 },
          accuracy: this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 100
        });
      }
    }

    findBotAt(aimX, aimY, pad) {
      let hit = null;
      let closest = Infinity;
      for (const bot of this.bots) {
        const sb = bot.screenBox;
        if (!sb || bot.dimmed) continue;
        if (aimX >= sb.x1 - pad && aimX <= sb.x2 + pad && aimY >= sb.y1 - pad && aimY <= sb.y2 + pad) {
          const d = Math.hypot(aimX - sb.cx, aimY - sb.cy);
          if (d < closest) { closest = d; hit = bot; }
        }
      }
      return hit;
    }

    update(dt) {
      this.state.waveTimer += dt;
      this.player.adsFactor += ((this.player.aiming ? 1 : 0) - this.player.adsFactor) * Math.min(1, dt * 14);
      this.recoil = Math.max(0, this.recoil - dt * 6.5);
      this.slashAnim = Math.max(0, this.slashAnim - dt * 4.8);
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 12);
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);
      this.hitmarker = Math.max(0, this.hitmarker - dt * 4.5);
      this.screenShake = Math.max(0, this.screenShake - dt * 18);
      if (this.weapon.type === 'minigun') {
        this.minigunSpin += dt * (this.recoil > 0.1 || this.triggerHeld ? 26 : 3.5);
      }

      if (this.countdownActive) return;

      const turnSpeed = this.player.aiming ? 1.15 : 2.1;
      if (this.keys['ArrowLeft']) this.player.yaw -= turnSpeed * dt;
      if (this.keys['ArrowRight']) this.player.yaw += turnSpeed * dt;

      let moveFwd = 0, moveRight = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveFwd += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveFwd -= 1;
      if (this.keys['KeyD']) moveRight += 1;
      if (this.keys['KeyA']) moveRight -= 1;

      if (Math.abs(this.joyX) > 0.08 || Math.abs(this.joyY) > 0.08) {
        moveRight += this.joyX;
        moveFwd += this.joyY;
      }

      if (this.triggerHeld) this.fireCenter();

      const turboMove = (this.buffs && this.buffs.turbo > 0) ? 1.2 : 1.0;
      const speed = (this.player.aiming ? 4.6 : 7.6) * (this.weapon.moveBoost || 1.0) * turboMove;
      if (moveFwd !== 0 || moveRight !== 0) {
        const len = Math.hypot(moveFwd, moveRight);
        const mag = Math.min(1, len);
        moveFwd = (moveFwd / len) * mag;
        moveRight = (moveRight / len) * mag;
        const bound = this.arenaSize - 2.0;
        this.player.x = Math.max(-bound, Math.min(bound, this.player.x + (Math.sin(this.player.yaw) * moveFwd + Math.cos(this.player.yaw) * moveRight) * speed * dt));
        this.player.z = Math.max(-bound, Math.min(bound, this.player.z + (Math.cos(this.player.yaw) * moveFwd - Math.sin(this.player.yaw) * moveRight) * speed * dt));
        this.player.walkCycle += dt * 10.5 * mag * (this.weapon.moveBoost || 1.0);
      }

      if (this.buffs) {
        const hadBuff = this.buffs.doublePts > 0 || this.buffs.turbo > 0;
        this.buffs.doublePts = Math.max(0, this.buffs.doublePts - dt);
        this.buffs.turbo = Math.max(0, this.buffs.turbo - dt);
        if (hadBuff && this.buffs.doublePts === 0 && this.buffs.turbo === 0) this.emitHud();
      }
      if (this.pickups && this.pickups.length) {
        for (let i = this.pickups.length - 1; i >= 0; i--) {
          const pk = this.pickups[i];
          pk.life -= dt;
          if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
          if (Math.hypot(pk.x - this.player.x, pk.z - this.player.z) < 2.35) {
            this.pickups.splice(i, 1);
            this.sfx.playVictory();
            this.triggerHaptic('pickup');
            if (pk.kind === 'heal') {
              this.state.hp = Math.min(this.state.maxHp, this.state.hp + 1);
            } else if (pk.kind === 'double') {
              this.buffs.doublePts = 6;
            } else if (pk.kind === 'turbo') {
              this.buffs.turbo = 7;
            }
            this.floatTexts.push({
              x: this.width * 0.5,
              y: this.height * 0.35,
              text: `🎁 撿到補給：${pk.icon}！`,
              color: '#4ade80',
              life: 1.35
            });
            this.emitHud();
          }
        }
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

      // Advance spelling or cloze wave smoothly after completion celebration (pauses automatically when game is paused)
      const activeSpell = this.state.listenSpell;
      if (activeSpell && activeSpell.completing && activeSpell.completeTimer > 0) {
        activeSpell.completeTimer -= dt;
        if (activeSpell.completeTimer <= 0) {
          activeSpell.completeTimer = 0;
          this.spawnWave();
          return;
        }
      }
      if (this.state.clozeSolved && this.state.clozeCompleteTimer > 0) {
        this.state.clozeCompleteTimer -= dt;
        if (this.state.clozeCompleteTimer <= 0) {
          this.state.clozeCompleteTimer = 0;
          this.spawnWave();
          return;
        }
      }

      this.player.invulnTimer = Math.max(0, (this.player.invulnTimer || 0) - dt);
      const prevL = this.offscreenLeft, prevR = this.offscreenRight;
      this.offscreenLeft = false;
      this.offscreenRight = false;
      const cosY = Math.cos(this.player.yaw), sinY = Math.sin(this.player.yaw);
      const stageAggro = Math.min(0.65, (this.state.stageNumber - 1) * 0.12);
      const fam = this.state.wordFamiliarity || { moveMult: 1.0, attackDelayMult: 1.0, graceSec: 1.6 };
      const isCloze = this.config.mode === 'cloze';
      const modeMoveScale = (this.config.mode === 'listen' && activeSpell) ? 0.65 : isCloze ? 0.75 : 1.0;
      const famMoveMult = (fam.moveMult || 1.0) * modeMoveScale;
      const famAtkDelay = (fam.attackDelayMult || 1.0) * (activeSpell ? 1.25 : isCloze ? 1.18 : 1.0);
      const famGraceSec = (typeof fam.graceSec === 'number' ? fam.graceSec : 1.6) + (activeSpell ? 0.8 : isCloze ? 0.7 : 0);

      // Rotate which active melee bot leads the close-range rush so enemies flank instead of piling up
      const activeIndices = [];
      let sumDx = 0, sumDz = 0;
      for (let i = 0; i < this.bots.length; i++) {
        if (!this.bots[i].dimmed) {
          activeIndices.push(i);
          sumDx += this.bots[i].x - this.player.x;
          sumDz += this.bots[i].z - this.player.z;
        }
      }
      if (activeIndices.length > 0) {
        this.rusherRotateTimer = (this.rusherRotateTimer || 0) - dt;
        if (!activeIndices.includes(this.activeRusherIdx) || this.rusherRotateTimer <= 0) {
          const curPos = activeIndices.indexOf(this.activeRusherIdx);
          this.activeRusherIdx = activeIndices[(curPos + 1) % activeIndices.length];
          this.rusherRotateTimer = 3.8 * Math.max(0.8, famAtkDelay);
        }
      }
      const squadAngle = (Math.hypot(sumDx, sumDz) > 0.5)
        ? Math.atan2(sumDx, sumDz)
        : this.player.yaw;

      for (let idx = 0; idx < this.bots.length; idx++) {
        const bot = this.bots[idx];
        const enragedBoss = bot.isBoss && bot.bossRevealed;
        const isRusher = idx === this.activeRusherIdx || enragedBoss;
        const walkScale = Math.max(0.52, Math.min(1.3, famMoveMult));
        bot.walkPhase += dt * (enragedBoss ? 8.6 : isRusher ? 7.4 : 6.2) * walkScale;
        bot.hitFlash = Math.max(0, bot.hitFlash - dt * 5);
        bot.meleeSwing = Math.max(0, (bot.meleeSwing || 0) - dt * 4.5);

        const dx0 = bot.x - this.player.x, dz0 = bot.z - this.player.z;
        const d0 = Math.hypot(dx0, dz0);

        if (!bot.dimmed && d0 > 0.01) {
          // Tactical flank slot around the squad approach vector so bots stay spread left-to-right
          const laneAngle = squadAngle + (bot.flankAngle || 0) + Math.sin(this.state.waveTimer * 1.15 + (bot.laneSlot || 0) * 2.1) * 0.1;
          const desiredDist = isRusher
            ? (enragedBoss ? 2.25 : 2.45)
            : (5.2 + ((bot.laneSlot || 0) % 2) * 1.1);
          const targetX = Math.max(-14.8, Math.min(14.8, this.player.x + Math.sin(laneAngle) * desiredDist));
          const targetZ = Math.max(-12.8, Math.min(15.0, this.player.z + Math.cos(laneAngle) * desiredDist));

          const toTx = targetX - bot.x;
          const toTz = targetZ - bot.z;
          const toTDist = Math.hypot(toTx, toTz);
          const moveSpeed = enragedBoss
            ? (3.1 * Math.max(0.75, Math.min(1.25, famMoveMult)))
            : isRusher
              ? ((1.85 + stageAggro * 0.95) * famMoveMult)
              : ((1.55 + stageAggro * 0.65) * famMoveMult);
          if (toTDist > 0.35) {
            const step = Math.min(toTDist, moveSpeed * dt);
            bot.x += (toTx / toTDist) * step;
            bot.z += (toTz / toTDist) * step;
          }
          // Gentle personal space away from player body
          const pdx = bot.x - this.player.x, pdz = bot.z - this.player.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd > 0.01 && pd < 2.05) {
            bot.x += (pdx / pd) * (2.05 - pd);
            bot.z += (pdz / pd) * (2.05 - pd);
          }
        } else {
          // Dimmed (already-missed) bots gently step aside so they don't block active bots
          bot.x += bot.vx * 0.35 * dt;
          bot.z += bot.vz * 0.35 * dt;
          bot.attackCharge = 0;
        }
        bot.x = Math.max(-15.2, Math.min(15.2, bot.x));
        bot.z = Math.max(-13.2, Math.min(15.5, bot.z));
      }

      // 2-Pass Pairwise Anti-Crowding Solver: bots NEVER stack or crowd into a single pile!
      const crowdedField = this.bots.length >= 5;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.bots.length; i++) {
          for (let j = i + 1; j < this.bots.length; j++) {
            const a = this.bots[i], b = this.bots[j];
            const minSep = (!a.dimmed && !b.dimmed) ? (crowdedField ? 3.35 : 4.1) : (crowdedField ? 2.2 : 2.6);
            let sdx = b.x - a.x;
            let sdz = b.z - a.z;
            let sd = Math.hypot(sdx, sdz);
            if (sd < minSep) {
              if (sd < 0.05) {
                sdx = (a.laneSlot < b.laneSlot ? 1 : -1);
                sdz = 0.25;
                sd = Math.hypot(sdx, sdz);
              }
              const push = (minSep - sd) * 0.52;
              const nx = sdx / sd, nz = sdz / sd;
              a.x = Math.max(-15.2, Math.min(15.2, a.x - nx * push));
              a.z = Math.max(-13.2, Math.min(15.5, a.z - nz * push));
              b.x = Math.max(-15.2, Math.min(15.2, b.x + nx * push));
              b.z = Math.max(-13.2, Math.min(15.5, b.z + nz * push));
            }
          }
        }
      }

      // Final melee attack & offscreen arrow check using separated positions
      const spellFreezeAttacks = !!(activeSpell && activeSpell.completing) || !!this.state.clozeSolved;
      for (const bot of this.bots) {
        const enragedBoss = bot.isBoss && bot.bossRevealed;
        const dx = bot.x - this.player.x, dz = bot.z - this.player.z;
        const d = Math.hypot(dx, dz);

        if (!bot.dimmed) {
          bot.meleeCooldown = Math.max(0, (bot.meleeCooldown || 0) - dt);
          if (!spellFreezeAttacks && this.state.waveTimer > famGraceSec && d <= 3.2 && bot.meleeCooldown <= 0) {
            const windupDur = (enragedBoss ? 0.42 : 0.56) * famAtkDelay;
            bot.attackCharge = (bot.attackCharge || 0) + dt;
            if (bot.attackCharge >= windupDur) {
              bot.attackCharge = 0;
              bot.meleeSwing = 1.0;
              bot.meleeCooldown = (enragedBoss ? 1.15 : 1.65) * famAtkDelay;
              this.sfx.playWeapon('knife');
              // Player can dodge by jumping high over the slash or backing out of reach!
              if (d <= 3.45 && this.player.y < 3.0) {
                this.damagePlayer('被敵人近戰刀砍中');
              }
            }
          } else {
            bot.attackCharge = Math.max(0, (bot.attackCharge || 0) - dt * 2.5);
          }

          const rx = dx * cosY - dz * sinY;
          const rz = dx * sinY + dz * cosY;
          if (rz <= 0.5 || Math.abs(rx) > rz * 0.82) {
            if (rx < 0) this.offscreenLeft = true;
            else this.offscreenRight = true;
          }
        }
        bot.hopOffset = Math.abs(Math.sin(bot.walkPhase)) * 0.14;
      }

      if (prevL !== this.offscreenLeft || prevR !== this.offscreenRight) {
        if (this.cb.onEdgeArrows) this.cb.onEdgeArrows(this.offscreenLeft, this.offscreenRight);
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
      for (let i = this.shells.length - 1; i >= 0; i--) {
        const sh = this.shells[i];
        sh.vy += 680 * dt;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vrot * dt;
        sh.life -= dt;
        if (sh.life <= 0) this.shells.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.vy -= 17 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < p.size * 0.5) {
          p.y = p.size * 0.5;
          p.vy = -p.vy * 0.45;
          p.vx *= 0.78;
          p.vz *= 0.78;
        }
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 48 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }
    }

    damagePlayer(reason = '被敵人攻擊') {
      if (!this.running || this.paused || this.countdownActive) return;
      if ((this.player.invulnTimer || 0) > 0) return;

      this.player.invulnTimer = 1.15;
      this.state.hp = Math.max(0, this.state.hp - 1);
      this.state.combo = 0;
      this.damageFlash = 0.85;
      this.screenShake = 9;
      this.sfx.playPlayerHurt();
      this.triggerHaptic('playerHit');
      this.floatTexts.push({
        x: this.width * 0.5,
        y: this.height * 0.42,
        text: `💥 ${reason}！記得左右閃躲或跳躍！`,
        color: '#fca5a5',
        life: 1.25
      });
      if (this.cb.onPlayerHit) this.cb.onPlayerHit({ reason, hp: this.state.hp, maxHp: this.state.maxHp });
      this.emitHud();

      if (this.state.hp <= 0) {
        this.running = false;
        this.player.aiming = false;
        this.syncVoiceMatchState();
        const acc = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 0;
        if (this.cb.onStageComplete) {
          this.cb.onStageComplete({
            victory: false, stars: 0, stageNumber: this.state.stageNumber,
            score: this.state.score, pointsEarned: this.state.pointsEarned,
            stageBonusPts: 0, xpEarned: 25, accuracy: acc,
            maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(),
            grade: this.config.grade, mode: this.config.mode
          });
        }
      }
    }

    getMeleeRange() {
      if (!this.weapon || !this.weapon.isMelee) return Infinity;
      if (this.weapon.type === 'lightsaber') return 6.8;
      if (this.weapon.type === 'scythe') return 6.6;
      if (this.weapon.type === 'katana') return 6.4;
      if (this.weapon.type === 'machete') return 5.8;
      if (this.weapon.type === 'tomahawk') return 5.6;
      if (this.weapon.type === 'karambit') return 5.2;
      if (this.weapon.type === 'butterfly') return 5.1;
      if (this.weapon.type === 'kunai') return 5.0;
      if (this.weapon.type === 'knife') return 4.8;
      return 4.4;
    }

    fire(aimX, aimY, generous = false) {
      if (this.countdownActive) return;
      const now = performance.now();
      const effFireRate = this.weapon.fireRate * ((this.buffs && this.buffs.turbo > 0) ? 0.72 : 1.0);
      if (now - this.lastFireAt < effFireRate) return;
      this.lastFireAt = now;

      this.sfx.playWeapon(this.weapon.soundProfile || 'pistol');

      let hit = this.findBotAt(aimX, aimY, generous ? 58 : 34);
      let endX = hit ? hit.screenBox.cx : aimX;
      let endY = hit ? hit.screenBox.cy : aimY;

      if (this.weapon.isMelee) {
        this.slashAnim = 1.0;
        this.slashDir *= -1;
        this.recoil = 0.6;
        // Close-range melee slash arc ONLY (no ranged projectile / beam!)
        this.slashes.push({
          cx: this.width * 0.52,
          cy: this.height * 0.56,
          dir: this.slashDir,
          color: this.weapon.beamColor || '#f8fafc',
          accent: this.weapon.glowColor || '#38bdf8',
          life: 0.22,
          maxLife: 0.22
        });

        const maxReach = this.getMeleeRange();
        // If player clicked/tapped a far-away bot with a knife, reject long-range hit and prompt them to walk closer!
        if (hit) {
          const dist3D = Math.hypot(hit.x - this.player.x, hit.z - this.player.z);
          if (dist3D > maxReach) {
            this.floatTexts.push({
              x: endX,
              y: Math.max(95, endY - 16),
              text: `🏃 太遠了！走近再揮刀（${Math.round(dist3D)}m）`,
              color: '#facc15',
              life: 1.05
            });
            return;
          }
        } else {
          // Convenience: if player pressed ⚔️ 揮刀 right in front of a close bot within melee reach, connect smoothly!
          let nearest = null;
          let bestDist = maxReach;
          const cosY = Math.cos(this.player.yaw), sinY = Math.sin(this.player.yaw);
          for (const b of this.bots) {
            if (b.dimmed || !b.screenBox) continue;
            const dx = b.x - this.player.x, dz = b.z - this.player.z;
            const dist3D = Math.hypot(dx, dz);
            const rz = dx * sinY + dz * cosY;
            if (rz > 0.3 && dist3D <= bestDist) {
              bestDist = dist3D;
              nearest = b;
            }
          }
          if (nearest) {
            hit = nearest;
            endX = hit.screenBox.cx;
            endY = hit.screenBox.cy;
          }
        }
      } else {
        this.recoil = 1.0;
        this.muzzleFlash = 1.0;
        if (['sniper', 'm24', 'barrett', 'shotgun', 'autoshotgun', 'deagle', 'revolver', 'plasma_cannon', 'laser_cannon'].includes(this.weapon.type)) {
          this.screenShake = Math.max(this.screenShake, this.weapon.damage >= 4 ? 4.8 : 3.2);
        }
        const muzzleX = this.player.adsFactor > 0.5 ? this.width * 0.5 : this.width * 0.69;
        const muzzleY = this.player.adsFactor > 0.5 ? this.height * 0.58 : this.height * 0.76;

        const isEnergy = ['railgun', 'plasma_cannon', 'laser_cannon'].includes(this.weapon.type);
        // Brass shell casing ejection (for firearms except energy rail/plasma/laser)
        if (!isEnergy) {
          this.shells.push({
            x: muzzleX + 34,
            y: muzzleY + 18,
            vx: 150 + Math.random() * 110,
            vy: -190 - Math.random() * 90,
            rot: Math.random() * 6,
            vrot: 14 + Math.random() * 10,
            color: (this.weapon.type === 'shotgun' || this.weapon.type === 'autoshotgun') ? '#dc2626' : '#facc15',
            life: 0.55
          });
        }

        const pellets = this.weapon.pellets || 1;
        for (let i = 0; i < pellets; i++) {
          const spreadX = pellets > 1 ? (Math.random() - 0.5) * 44 : 0;
          const spreadY = pellets > 1 ? (Math.random() - 0.5) * 34 : 0;
          this.beams.push({
            x1: muzzleX, y1: muzzleY,
            x2: endX + spreadX, y2: endY + spreadY,
            color: this.weapon.beamColor,
            isRail: isEnergy,
            life: isEnergy ? 0.24 : 0.12,
            maxLife: isEnergy ? 0.24 : 0.12
          });
        }
      }

      if (this.config.mode === 'cloze' && this.state.clozeSolved) {
        if (this.state.clozeCompleteTimer > 0.15) {
          this.state.clozeCompleteTimer = 0;
          if (window.cancelEnglishSpeech) window.cancelEnglishSpeech();
          this.spawnWave();
        }
        return;
      }

      if (!hit) {
        this.triggerHaptic(this.weapon.isMelee ? 'meleeSwing' : 'fire', this.weapon.type);
        return;
      }
      if (this.config.mode === 'listen' && this.state.listenSpell && hit.isLetterBot) {
        this.handleListenSpellHit(hit, endX, endY, now);
        return;
      }
      this.resolveWordBotHit(hit, endX, endY, false);
    }

    resolveWordBotHit(hit, endX, endY, forceLethal = false) {
      if (!hit) return;
      this.state.shotCount += 1;

      if (hit.isCorrect) {
        const dmg = forceLethal ? Math.max(this.weapon.damage, hit.hp) : this.weapon.damage;
        hit.hp -= dmg;
        hit.hitFlash = 1.0;
        this.hitmarker = 1.0;
        this.hitmarkerColor = '#22c55e';
        this.hitFlash = 0.45;

        if (hit.hp > 0) {
          const firstReveal = hit.isBoss && !hit.bossRevealed;
          if (hit.isBoss) hit.bossRevealed = true;
          hit.attackCharge = 0;
          hit.meleeCooldown = Math.max(hit.meleeCooldown || 0, 0.7);
          const kdx = hit.x - this.player.x, kdz = hit.z - this.player.z;
          const kd = Math.max(0.01, Math.hypot(kdx, kdz));
          hit.x = Math.max(-15, Math.min(15, hit.x + (kdx / kd) * 0.85));
          hit.z = Math.max(-13, Math.min(15.5, hit.z + (kdz / kd) * 0.85));
          this.sfx.playCorrect(this.state.combo + 1);
          this.triggerHaptic('hitBossArmor', this.weapon.type);
          this.spawnShatter(hit.x, 1.8 * hit.scale, hit.z, '#ef4444', 12);
          const label = hit.isMiniBoss ? '菁英小魔王' : hit.isBoss ? '隱藏魔王' : '裝甲目標';
          this.floatTexts.push({
            x: endX,
            y: endY - 26,
            text: firstReveal ? `💥 找到${label}！血量 ${hit.hp}/${hit.maxHp}` : `💥 ${label}血量 ${hit.hp}/${hit.maxHp}`,
            color: '#facc15',
            life: 0.95
          });
          return;
        }

        this.state.correctCount += 1;
        this.state.combo += 1;
        this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);

        // Balanced rewarding economy: ~300–430 points per 10-question stage so unlocking weapons takes real effort!
        const comboBonus = Math.min(18, (this.state.combo - 1) * 3);
        const feverMult = this.state.combo >= 5 ? 1.25 : 1.0;
        const doubleMult = (this.buffs && this.buffs.doublePts > 0) ? 2.0 : 1.0;
        const basePts = hit.isBoss ? (hit.isMiniBoss ? 45 : 80) : 18;
        const pts = Math.round((basePts + comboBonus) * feverMult * doubleMult);
        this.state.score += pts;
        this.state.pointsEarned += pts;
        this.state.stageWords.push(hit.word);

        // Drop a glowing 3D supply crate on Arena floor when beating Elite/Boss or hitting 5-combo streaks!
        if (hit.isBoss || (this.state.combo >= 5 && this.state.combo % 5 === 0)) {
          this.spawnPickup(hit.x, hit.z);
        }

        this.sfx.playCorrect(this.state.combo);
        this.sfx.playShatter();
        this.triggerHaptic(hit.isBoss ? 'bossDefeat' : 'hitCorrect', this.weapon.type);
        this.spawnShatter(hit.x, 1.6 * hit.scale, hit.z, hit.avatar.torso, hit.isBoss ? 28 : 16);
        this.spawnShatter(hit.x, 2.4 * hit.scale, hit.z, hit.avatar.head, 10);
        const tag = doubleMult > 1 ? '⚡2x ' : feverMult > 1 ? '🔥FEVER ' : '';
        this.floatTexts.push({
          x: endX,
          y: endY - 22,
          text: hit.isBoss
            ? `🏆 擊敗${hit.isMiniBoss ? '菁英' : '魔王'}！+${pts} 積分`
            : `${tag}答對啦！+${pts} 積分 🏆`,
          color: '#4ade80',
          life: 1.15
        });

        const matchedWord = hit.word;
        if (this.cb.onWordResult) {
          this.cb.onWordResult({
            correct: true, target: matchedWord, shot: matchedWord,
            points: pts, combo: this.state.combo, isBoss: hit.isBoss,
            isMeleeKill: !!this.weapon.isMelee,
            waveNum: this.state.wordIndex + 1,
            isEndless: !!this.state.isEndless
          });
        }

        this.state.wordIndex += 1;
        if (!this.state.isEndless && this.state.wordIndex >= this.state.wordsPerStage) {
          if (this.config.mode === 'cloze') {
            this.state.clozeSolved = true;
            if (window.CubeVocabVoice) window.CubeVocabVoice.setMatchActive(false);
            this.speakClozePrompt(matchedWord, { fullSentenceOnly: true });
          } else if (this.config.autoSpeak) {
            window.speakEnglishWord(matchedWord.w, 0.92);
          }
          this.bots = [];
          this.enemyBolts = [];
          this.sfx.playVictory();
          this.emitHud();
          setTimeout(() => {
            if (!this.running) return;
            this.running = false;
            this.player.aiming = false;
            this.syncVoiceMatchState();
            const acc = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 100;
            const stars = this.state.hp >= 4 ? 3 : this.state.hp >= 2 ? 2 : 1;
            const stageBonusPts = 25 + stars * 15;
            this.state.pointsEarned += stageBonusPts;
            if (this.cb.onStageComplete) {
              this.cb.onStageComplete({
                victory: true, stars, stageNumber: this.state.stageNumber,
                wavesCleared: this.state.wordIndex, isEndless: false,
                score: this.state.score, pointsEarned: this.state.pointsEarned,
                stageBonusPts, xpEarned: 60 + stars * 25, accuracy: acc,
                maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(),
                grade: this.config.grade, mode: this.config.mode
              });
            }
          }, this.config.mode === 'cloze' && this.clozeStyle === 'infer_cloze' ? 1250 : 680);
        } else if (this.config.mode === 'cloze') {
          this.state.clozeSolved = true;
          for (const rem of this.bots) {
            if (rem !== hit) this.spawnShatter(rem.x, 1.5, rem.z, '#94a3b8', 6);
          }
          this.bots = [];
          this.enemyBolts = [];
          this.emitHud();
          if (this.clozeStyle === 'infer_cloze') {
            this.state.clozeCompleteTimer = 4.2;
            this.speakClozePrompt(matchedWord, {
              fullSentenceOnly: true,
              onDone: () => {
                if (this.state.clozeSolved && this.state.clozeCompleteTimer > 0.28) {
                  this.state.clozeCompleteTimer = 0.28;
                }
              }
            });
          } else {
            this.state.clozeCompleteTimer = 0.68;
          }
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
        hit.hitFlash = 1.0;
        hit.dimmed = true;
        this.sfx.playWrong();
        this.triggerHaptic('hitWrong', this.weapon.type);
        this.floatTexts.push({ x: endX, y: endY - 18, text: `${hit.word.w} = ${hit.word.zh}`, color: '#fde047', life: 1.4 });

        if (this.cb.onWordResult) {
          this.cb.onWordResult({ correct: false, target: this.state.targetWord, shot: hit.word, points: 0, combo: 0 });
        }
        // Immediately ease enemy speed & attack cadence after a mistake so the student can read and learn the word
        if (this.cb.getWordFamiliarity && this.state.targetWord) {
          this.state.wordFamiliarity = this.cb.getWordFamiliarity(this.state.targetWord.w);
        }
        for (const b of this.bots) {
          if (!b.dimmed) {
            b.attackCharge = 0;
            b.meleeCooldown = Math.max(b.meleeCooldown || 0, 1.4) + 0.65;
          }
        }
        this.emitHud();

        if (this.state.hp <= 0) {
          this.running = false;
          this.player.aiming = false;
          this.syncVoiceMatchState();
          const acc = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 0;
          if (this.cb.onStageComplete) {
            this.cb.onStageComplete({
              victory: false, stars: 0, stageNumber: this.state.stageNumber,
              wavesCleared: this.state.wordIndex, isEndless: !!this.state.isEndless,
              score: this.state.score, pointsEarned: this.state.pointsEarned,
              stageBonusPts: 0, xpEarned: 25 + this.state.wordIndex * 4, accuracy: acc,
              maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(-20),
              grade: this.config.grade, mode: this.config.mode
            });
          }
        }
      }
    }

    handleListenSpellHit(hit, endX, endY, now) {
      const spell = this.state.listenSpell;
      if (!spell || spell.completing) return;

      const expectedLetter = spell.expectedLetters[spell.filledCount];
      // Anti-rapid-fire protection: ignore accidental misfires on wrong letters right after filling a blank
      if (hit.letter !== expectedLetter && spell.lastFillAt > 0 && (now - spell.lastFillAt) < 350) {
        return;
      }

      this.state.shotCount += 1;

      if (hit.letter === expectedLetter) {
        hit.hitFlash = 1.0;
        this.hitmarker = 1.0;
        this.hitmarkerColor = '#22c55e';
        this.hitFlash = 0.42;

        const hitIdx = this.bots.indexOf(hit);
        if (hitIdx !== -1) this.bots.splice(hitIdx, 1);

        spell.filledCount += 1;
        spell.lastFillAt = now;
        spell.lastWarningText = '';
        this.state.hintRevealed = false;
        this.state.correctCount += 1;

        this.spawnShatter(hit.x, 1.6 * hit.scale, hit.z, hit.avatar.torso, 14);
        this.spawnShatter(hit.x, 2.4 * hit.scale, hit.z, hit.avatar.head, 8);

        // Knockback remaining bots so player has comfortable thinking room for the next letter
        for (const b of this.bots) {
          if (!b.dimmed) {
            const kdx = b.x - this.player.x, kdz = b.z - this.player.z;
            const kd = Math.max(0.01, Math.hypot(kdx, kdz));
            b.x = Math.max(-15, Math.min(15, b.x + (kdx / kd) * 2.4));
            b.z = Math.max(-13, Math.min(15.5, b.z + (kdz / kd) * 2.4));
            b.attackCharge = 0;
            b.meleeCooldown = Math.max(b.meleeCooldown || 0, 1.4);
          }
        }

        if (spell.filledCount < spell.totalBlanks) {
          this.sfx.playCorrect(this.state.combo + spell.filledCount);
          this.sfx.playShatter();
          this.triggerHaptic('spellLetterOk', this.weapon.type);
          this.floatTexts.push({
            x: endX,
            y: endY - 22,
            text: `✅ ${hit.displayLetter} (${spell.filledCount}/${spell.totalBlanks})`,
            color: '#4ade80',
            life: 0.95
          });
          this.emitHud();
          return;
        }

        // Completed all blanks in order!
        spell.completing = true;
        this.state.combo += 1;
        this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);

        const isBoss = !!this.state.isBossWave;
        const isMiniBoss = !!this.state.isMiniBossWave;
        const comboBonus = Math.min(18, (this.state.combo - 1) * 3);
        const feverMult = this.state.combo >= 5 ? 1.25 : 1.0;
        const doubleMult = (this.buffs && this.buffs.doublePts > 0) ? 2.0 : 1.0;
        const basePts = isBoss ? 80 : isMiniBoss ? 45 : (16 + spell.totalBlanks * 4);
        const pts = Math.round((basePts + comboBonus) * feverMult * doubleMult);
        this.state.score += pts;
        this.state.pointsEarned += pts;
        const matchedWord = this.state.targetWord;
        this.state.stageWords.push(matchedWord);

        if (isBoss || isMiniBoss || (this.state.combo >= 5 && this.state.combo % 5 === 0)) {
          this.spawnPickup(hit.x, hit.z);
        }

        for (const rem of this.bots) {
          this.spawnShatter(rem.x, 1.5, rem.z, '#94a3b8', 6);
        }
        this.bots = [];
        this.enemyBolts = [];

        this.sfx.playCorrect(this.state.combo);
        this.sfx.playShatter();
        this.triggerHaptic(isBoss ? 'bossDefeat' : 'hitCorrect', this.weapon.type);
        const tag = doubleMult > 1 ? '⚡2x ' : feverMult > 1 ? '🔥FEVER ' : '';
        this.floatTexts.push({
          x: endX,
          y: endY - 24,
          text: `${tag}🏆 ${matchedWord.w} 拼字完成！+${pts} 積分`,
          color: '#4ade80',
          life: 1.2
        });

        if (this.cb.onWordResult) {
          this.cb.onWordResult({
            correct: true, target: matchedWord, shot: matchedWord,
            points: pts, combo: this.state.combo, isBoss: isBoss || isMiniBoss,
            isMeleeKill: !!this.weapon.isMelee,
            waveNum: this.state.wordIndex + 1,
            isEndless: !!this.state.isEndless
          });
        }

        window.speakEnglishWord(matchedWord.w);
        this.state.wordIndex += 1;
        this.emitHud();

        if (!this.state.isEndless && this.state.wordIndex >= this.state.wordsPerStage) {
          this.sfx.playVictory();
          if (window.CubeVocabVoice) window.CubeVocabVoice.setMatchActive(false);
          setTimeout(() => {
            if (!this.running) return;
            this.running = false;
            this.player.aiming = false;
            this.syncVoiceMatchState();
            const acc = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 100;
            const stars = this.state.hp >= 4 ? 3 : this.state.hp >= 2 ? 2 : 1;
            const stageBonusPts = 25 + stars * 15;
            this.state.pointsEarned += stageBonusPts;
            if (this.cb.onStageComplete) {
              this.cb.onStageComplete({
                victory: true, stars, stageNumber: this.state.stageNumber,
                wavesCleared: this.state.wordIndex, isEndless: false,
                score: this.state.score, pointsEarned: this.state.pointsEarned,
                stageBonusPts, xpEarned: 60 + stars * 25, accuracy: acc,
                maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(),
                grade: this.config.grade, mode: this.config.mode
              });
            }
          }, 680);
        } else {
          spell.completeTimer = 0.62;
        }
        return;
      }

      // Wrong letter or out-of-order letter!
      const remainingLater = spell.expectedLetters.slice(spell.filledCount + 1);
      const isOutOfOrder = remainingLater.includes(hit.letter);
      this.state.combo = 0;
      spell.wrongAttempts += 1;
      spell.wrongPulse = (spell.wrongPulse || 0) + 1;

      this.damageFlash = 0.72;
      this.screenShake = 7.5;
      this.hitmarker = 1.0;
      this.hitmarkerColor = '#ef4444';
      hit.hitFlash = 1.0;
      if (!isOutOfOrder) hit.dimmed = true;

      this.sfx.playWrong();
      this.triggerHaptic('spellWrong', this.weapon.type);

      // 1st mistake on a word = vibration & visual warning only (no HP loss); 2nd+ = deduct 1 heart
      const lostHeart = spell.wrongAttempts >= 2;
      if (lostHeart) {
        this.state.hp = Math.max(0, this.state.hp - 1);
        if (this.cb.onWordResult) {
          this.cb.onWordResult({ correct: false, target: this.state.targetWord, shot: this.state.targetWord, points: 0, combo: 0 });
        }
        if (this.cb.getWordFamiliarity && this.state.targetWord) {
          this.state.wordFamiliarity = this.cb.getWordFamiliarity(this.state.targetWord.w);
        }
      }

      const slotNum = spell.filledCount + 1;
      const warnMsg = isOutOfOrder
        ? (lostHeart ? `⚠️ 順序錯了！先填第 ${slotNum} 格（-1❤️）` : `⚠️ 順序錯了！請先填第 ${slotNum} 格（警告不扣心）`)
        : (lostHeart ? `⚠️ 「${hit.displayLetter}」不對！第 ${slotNum} 格再試（-1❤️）` : `⚠️ 「${hit.displayLetter}」不對！再聽一次（警告不扣心）`);
      spell.lastWarningText = warnMsg;

      this.floatTexts.push({
        x: endX,
        y: endY - 20,
        text: warnMsg,
        color: lostHeart ? '#fca5a5' : '#fde047',
        life: 1.5
      });

      for (const b of this.bots) {
        if (!b.dimmed) {
          b.attackCharge = 0;
          b.meleeCooldown = Math.max(b.meleeCooldown || 0, 1.45) + 0.5;
        }
      }

      // Replay pronunciation slowly so the student can hear the missing phonics clearly
      const targetRef = this.state.targetWord;
      if (targetRef) {
        setTimeout(() => {
          if (this.running && !this.paused && this.state.targetWord === targetRef && !(this.state.listenSpell && this.state.listenSpell.completing)) {
            window.speakEnglishWord(targetRef.w, 0.84);
          }
        }, 220);
      }

      this.emitHud();

      if (this.state.hp <= 0) {
        this.running = false;
        this.player.aiming = false;
        this.syncVoiceMatchState();
        const acc = this.state.shotCount > 0 ? Math.round((this.state.correctCount / this.state.shotCount) * 100) : 0;
        if (this.cb.onStageComplete) {
          this.cb.onStageComplete({
            victory: false, stars: 0, stageNumber: this.state.stageNumber,
            wavesCleared: this.state.wordIndex, isEndless: !!this.state.isEndless,
            score: this.state.score, pointsEarned: this.state.pointsEarned,
            stageBonusPts: 0, xpEarned: 25 + this.state.wordIndex * 4, accuracy: acc,
            maxCombo: this.state.maxCombo, stageWords: this.state.stageWords.slice(-20),
            grade: this.config.grade, mode: this.config.mode
          });
        }
      }
    }

    fireAtLetter(letter, heardText = '') {
      if (!this.running || this.paused || this.countdownActive) return false;
      const spell = this.state.listenSpell;
      if (this.config.mode !== 'listen' || !spell || spell.completing) return false;
      const targetCh = String(letter || '').toLowerCase();
      if (!targetCh) return false;

      const candidates = this.bots.filter((b) => b.isLetterBot && !b.dimmed && b.letter === targetCh);
      if (!candidates.length) return false;

      // Prefer the matching letter bot closest to the center of view
      const centerX = this.width * 0.5;
      let chosen = candidates[0];
      let bestScore = Infinity;
      for (const b of candidates) {
        const sc = b.screenBox
          ? Math.abs(b.screenBox.cx - centerX)
          : Math.abs(Math.atan2(b.x - this.player.x, b.z - this.player.z) - this.player.yaw) * 400;
        if (sc < bestScore) {
          bestScore = sc;
          chosen = b;
        }
      }

      let endX = chosen.screenBox ? chosen.screenBox.cx : this.width * 0.5;
      let endY = chosen.screenBox ? chosen.screenBox.cy : this.height * 0.52;
      if (!chosen.screenBox) {
        // Gently turn toward off-screen spoken target so player sees the shot land
        this.player.yaw = Math.atan2(chosen.x - this.player.x, chosen.z - this.player.z);
      }

      this.sfx.playWeapon(this.weapon.soundProfile || 'pistol');
      this.recoil = 0.72;
      this.muzzleFlash = 0.85;
      const muzzleX = this.player.adsFactor > 0.5 ? this.width * 0.5 : this.width * 0.69;
      const muzzleY = this.player.adsFactor > 0.5 ? this.height * 0.58 : this.height * 0.76;
      this.beams.push({
        x1: muzzleX, y1: muzzleY,
        x2: endX, y2: endY,
        color: '#38bdf8',
        isRail: true,
        life: 0.22,
        maxLife: 0.22
      });

      this.handleListenSpellHit(chosen, endX, endY, performance.now());
      return true;
    }

    fireAtWord(wordText) {
      if (!this.running || this.paused || this.countdownActive) return false;
      if (this.config.mode !== 'cloze' || this.state.clozeSolved) return false;
      const targetNorm = String(wordText || '').trim().toLowerCase();
      if (!targetNorm) return false;

      const chosen = this.bots.find((b) => !b.dimmed && b.word && String(b.word.w || '').trim().toLowerCase() === targetNorm);
      if (!chosen) return false;

      const endX = chosen.screenBox ? chosen.screenBox.cx : this.width * 0.5;
      const endY = chosen.screenBox ? chosen.screenBox.cy : this.height * 0.52;
      if (!chosen.screenBox) {
        this.player.yaw = Math.atan2(chosen.x - this.player.x, chosen.z - this.player.z);
      }

      this.sfx.playWeapon(this.weapon.soundProfile || 'pistol');
      this.recoil = 0.72;
      this.muzzleFlash = 0.85;
      const muzzleX = this.player.adsFactor > 0.5 ? this.width * 0.5 : this.width * 0.69;
      const muzzleY = this.player.adsFactor > 0.5 ? this.height * 0.58 : this.height * 0.76;
      this.beams.push({
        x1: muzzleX, y1: muzzleY,
        x2: endX, y2: endY,
        color: '#38bdf8',
        isRail: true,
        life: 0.24,
        maxLife: 0.24
      });

      this.resolveWordBotHit(chosen, endX, endY, true);
      return true;
    }

    handleVoiceTranscript(payload) {
      if (!this.running || this.paused || this.countdownActive) return { consumed: false };
      if (!window.CubeVocabVoice) return { consumed: false };

      if (this.config.mode === 'listen') {
        const spell = this.state.listenSpell;
        if (!spell || spell.completing) return { consumed: false };
        if (typeof window.CubeVocabVoice.resolveSpokenLetter !== 'function') return { consumed: false };
        const activeLetters = this.bots.filter((b) => b.isLetterBot && !b.dimmed).map((b) => b.letter);
        const expectedLetter = spell.expectedLetters[spell.filledCount] || '';
        const resolved = window.CubeVocabVoice.resolveSpokenLetter(
          payload.alternatives,
          activeLetters,
          expectedLetter,
          !!payload.isFinal
        );
        if (resolved.matched && resolved.letter) {
          const fired = this.fireAtLetter(resolved.letter, resolved.raw);
          if (fired && this.cb.onVoiceFeedback) {
            this.cb.onVoiceFeedback({
              matched: true,
              letter: resolved.letter,
              isExpected: resolved.isExpected,
              raw: resolved.raw
            });
          }
          return { consumed: fired, letter: resolved.letter };
        }
        if (payload.isFinal && resolved.raw && this.cb.onVoiceFeedback) {
          this.cb.onVoiceFeedback({ matched: false, letter: null, isExpected: false, raw: resolved.raw });
        }
        return { consumed: false };
      }

      if (this.config.mode === 'cloze') {
        if (this.state.clozeSolved) return { consumed: false };
        if (typeof window.CubeVocabVoice.resolveSpokenWord !== 'function') return { consumed: false };
        const activeWords = this.bots.filter((b) => !b.dimmed && b.word && b.word.w).map((b) => b.word.w);
        const expectedWord = this.state.targetWord ? this.state.targetWord.w : '';
        const resolved = window.CubeVocabVoice.resolveSpokenWord(
          payload.alternatives,
          activeWords,
          expectedWord,
          !!payload.isFinal
        );
        if (resolved.matched && resolved.word) {
          const fired = this.fireAtWord(resolved.word);
          if (fired && this.cb.onVoiceFeedback) {
            this.cb.onVoiceFeedback({
              matched: true,
              word: resolved.word,
              isExpected: resolved.isExpected,
              raw: resolved.raw
            });
          }
          return { consumed: fired, word: resolved.word };
        }
        if (payload.isFinal && resolved.raw && this.cb.onVoiceFeedback) {
          this.cb.onVoiceFeedback({ matched: false, word: null, isExpected: false, raw: resolved.raw });
        }
        return { consumed: false };
      }

      return { consumed: false };
    }

    spawnShatter(x, y, z, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 0.9,
          y: y + (Math.random() - 0.5) * 0.9,
          z: z + (Math.random() - 0.5) * 0.9,
          vx: (Math.random() - 0.5) * 9,
          vy: 3.5 + Math.random() * 6,
          vz: (Math.random() - 0.5) * 9,
          size: 0.24 + Math.random() * 0.24,
          color,
          life: 0.75 + Math.random() * 0.5
        });
      }
    }

    project(wx, wy, wz, cam, fov) {
      const dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z;
      const cosY = Math.cos(cam.yaw), sinY = Math.sin(cam.yaw);
      const rx = dx * cosY - dz * sinY;
      const rz1 = dx * sinY + dz * cosY;
      const cosP = Math.cos(cam.pitch), sinP = Math.sin(cam.pitch);
      const ry = dy * cosP - rz1 * sinP;
      const rz = dy * sinP + rz1 * cosP;
      if (rz <= 0.35) return null;
      const scale = fov / rz;
      return { x: this.width * 0.5 + rx * scale, y: this.height * 0.5 - ry * scale, z: rz, scale };
    }

    pushBox(queue, cx, by, cz, w, h, d, color, cam, fov, opts) {
      const hw = w * 0.5, hd = d * 0.5, y0 = by, y1 = by + h;
      const raw = [
        [cx - hw, y0, cz - hd], [cx + hw, y0, cz - hd], [cx + hw, y1, cz - hd], [cx - hw, y1, cz - hd],
        [cx - hw, y0, cz + hd], [cx + hw, y0, cz + hd], [cx + hw, y1, cz + hd], [cx - hw, y1, cz + hd]
      ];
      const pts = raw.map((v) => this.project(v[0], v[1], v[2], cam, fov));
      if (pts.some((p) => !p)) return null;

      const faces = [
        { idx: [3, 2, 1, 0], sh: 0.95, n: [0, 0, -1], front: true },
        { idx: [6, 7, 4, 5], sh: 0.72, n: [0, 0, 1] },
        { idx: [7, 3, 0, 4], sh: 0.82, n: [-1, 0, 0] },
        { idx: [2, 6, 5, 1], sh: 0.86, n: [1, 0, 0] },
        { idx: [7, 6, 2, 3], sh: 1.15, n: [0, 1, 0] },
        { idx: [0, 1, 5, 4], sh: 0.60, n: [0, -1, 0] }
      ];

      let x1 = Infinity, x2 = -Infinity, y1b = Infinity, y2b = -Infinity, sumZ = 0;
      for (const p of pts) {
        x1 = Math.min(x1, p.x); x2 = Math.max(x2, p.x);
        y1b = Math.min(y1b, p.y); y2b = Math.max(y2b, p.y);
        sumZ += p.z;
      }

      for (const f of faces) {
        const fx = (raw[f.idx[0]][0] + raw[f.idx[2]][0]) * 0.5;
        const fy = (raw[f.idx[0]][1] + raw[f.idx[2]][1]) * 0.5;
        const fz = (raw[f.idx[0]][2] + raw[f.idx[2]][2]) * 0.5;
        if ((cam.x - fx) * f.n[0] + (cam.y - fy) * f.n[1] + (cam.z - fz) * f.n[2] <= 0) continue;
        const poly = f.idx.map((i) => pts[i]);
        queue.push({
          type: 'face',
          z: (poly[0].z + poly[1].z + poly[2].z + poly[3].z) * 0.25,
          poly,
          color: opts && opts.flash ? '#ffffff' : shadeHex(color, f.sh),
          alpha: opts && opts.dimmed ? 0.36 : 1,
          stroke: opts && opts.noStroke ? null : 'rgba(15,23,42,0.28)',
          emblem: f.front && opts && opts.emblem ? opts.emblem : null,
          belt: f.front && opts && opts.belt ? true : false
        });
      }
      return { x1, y1: y1b, x2, y2: y2b, z: sumZ / 8 };
    }

    // Original Rounded Blocky Head + Expressive Vector Face + Accessories!
    pushVoxelHead(queue, bot, cx, by, cz, s, cam, fov) {
      const center = this.project(cx, by + 0.34 * s, cz, cam, fov);
      if (!center) return null;
      const rw = center.scale * 0.39 * s;
      const rh = center.scale * 0.38 * s;
      queue.push({
        type: 'voxelHead',
        z: center.z - 0.12,
        x: center.x,
        y: center.y,
        rw,
        rh,
        color: bot.hitFlash > 0.25 ? '#ffffff' : bot.avatar.head,
        alpha: bot.dimmed ? 0.36 : 1,
        face: bot.avatar.face,
        accessory: bot.avatar.accessory,
        accColor: bot.avatar.accColor,
        isBoss: bot.isBoss
      });
      return {
        x1: center.x - rw, y1: center.y - rh,
        x2: center.x + rw, y2: center.y + rh,
        z: center.z
      };
    }

    drawVoxelHeadItem(ctx, it) {
      ctx.save();
      if (it.alpha < 1) ctx.globalAlpha = it.alpha;
      const { x, y, rw, rh } = it;

      // Dominus Golden Hood behind Boss head
      if (it.accessory === 'dominus') {
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.5, rw * 0.08);
        this.roundRect(ctx, x - rw * 1.38, y - rh * 1.28, rw * 2.76, rh * 2.45, rw * 0.45);
        ctx.fill();
        ctx.stroke();
      }

      // Original rounded pill-cylinder voxel head with subtle 3D highlight
      const grad = ctx.createLinearGradient(x - rw, y - rh, x + rw, y + rh);
      grad.addColorStop(0, it.color === '#ffffff' ? '#ffffff' : shadeHex(it.color, 1.1));
      grad.addColorStop(0.55, it.color);
      grad.addColorStop(1, it.color === '#ffffff' ? '#e2e8f0' : shadeHex(it.color, 0.84));
      ctx.fillStyle = grad;
      ctx.strokeStyle = 'rgba(15,23,42,0.55)';
      ctx.lineWidth = Math.max(1.2, rw * 0.06);
      this.roundRect(ctx, x - rw, y - rh, rw * 2, rh * 2, rw * 0.42);
      ctx.fill();
      ctx.stroke();

      // Top blocky head highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y - rh * 0.72, rw * 0.42, rh * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Original Expressive Vector Faces!
      const eyeY = y - rh * 0.12;
      const eyeDX = rw * 0.34;
      const eyeR = Math.max(1.5, rw * 0.11);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineCap = 'round';

      if (it.face === 'boss') {
        // Glowing red/amber boss eyes + evil grin
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.ellipse(x - eyeDX, eyeY, eyeR * 1.3, eyeR * 0.9, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + eyeDX, eyeY, eyeR * 1.3, eyeR * 0.9, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.8, rw * 0.1);
        ctx.beginPath();
        ctx.moveTo(x - eyeDX * 1.4, eyeY - rh * 0.26); ctx.lineTo(x - eyeDX * 0.4, eyeY - rh * 0.1);
        ctx.moveTo(x + eyeDX * 1.4, eyeY - rh * 0.26); ctx.lineTo(x + eyeDX * 0.4, eyeY - rh * 0.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y + rh * 0.18, rw * 0.38, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else if (it.face === 'shades') {
        // Cool Tactical Sunglasses!
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, x - rw * 0.78, eyeY - rh * 0.2, rw * 0.68, rh * 0.42, rw * 0.12); ctx.fill();
        this.roundRect(ctx, x + rw * 0.1, eyeY - rh * 0.2, rw * 0.68, rh * 0.42, rw * 0.12); ctx.fill();
        ctx.fillRect(x - rw * 0.12, eyeY - rh * 0.08, rw * 0.24, rh * 0.12);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x - rw * 0.66, eyeY - rh * 0.12, rw * 0.22, rh * 0.1);
        ctx.fillRect(x + rw * 0.22, eyeY - rh * 0.12, rw * 0.22, rh * 0.1);
        ctx.lineWidth = Math.max(1.5, rw * 0.08);
        ctx.beginPath(); ctx.moveTo(x - rw * 0.22, y + rh * 0.36); ctx.quadraticCurveTo(x + rw * 0.05, y + rh * 0.46, x + rw * 0.3, y + rh * 0.3); ctx.stroke();
      } else {
        // Classic Oval Cartoon Eyes
        ctx.beginPath(); ctx.ellipse(x - eyeDX, eyeY, eyeR * 0.85, eyeR * 1.25, 0, 0, Math.PI * 2); ctx.fill();
        if (it.face === 'wink') {
          ctx.lineWidth = Math.max(1.5, rw * 0.09);
          ctx.beginPath(); ctx.arc(x + eyeDX, eyeY + eyeR * 0.2, eyeR * 1.1, Math.PI + 0.3, -0.3); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.ellipse(x + eyeDX, eyeY, eyeR * 0.85, eyeR * 1.25, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Eye highlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(x - eyeDX - eyeR * 0.2, eyeY - eyeR * 0.35, eyeR * 0.28, 0, Math.PI * 2); ctx.fill();
        if (it.face !== 'wink') {
          ctx.beginPath(); ctx.arc(x + eyeDX - eyeR * 0.2, eyeY - eyeR * 0.35, eyeR * 0.28, 0, Math.PI * 2); ctx.fill();
        }
        // Mouths
        ctx.lineWidth = Math.max(1.6, rw * 0.09);
        if (it.face === 'winning') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y + rh * 0.2, rw * 0.34, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (it.face === 'chill') {
          ctx.beginPath();
          ctx.moveTo(x - rw * 0.26, y + rh * 0.34);
          ctx.quadraticCurveTo(x + rw * 0.04, y + rh * 0.45, x + rw * 0.32, y + rh * 0.24);
          ctx.stroke();
        } else if (it.face === 'determined') {
          ctx.beginPath();
          ctx.moveTo(x - eyeDX * 1.4, eyeY - rh * 0.25); ctx.lineTo(x - eyeDX * 0.4, eyeY - rh * 0.14);
          ctx.moveTo(x + eyeDX * 1.4, eyeY - rh * 0.25); ctx.lineTo(x + eyeDX * 0.4, eyeY - rh * 0.14);
          ctx.moveTo(x - rw * 0.25, y + rh * 0.34); ctx.lineTo(x + rw * 0.25, y + rh * 0.34);
          ctx.stroke();
        } else {
          // Classic Friendly Smile!
          ctx.beginPath();
          ctx.arc(x, y + rh * 0.16, rw * 0.34, 0.22, Math.PI - 0.22);
          ctx.stroke();
        }
      }

      // Original Blocky Avatar Accessories!
      if (it.accessory === 'cap') {
        ctx.fillStyle = it.accColor;
        ctx.strokeStyle = 'rgba(15,23,42,0.55)';
        ctx.lineWidth = Math.max(1.2, rw * 0.06);
        ctx.beginPath(); ctx.arc(x, y - rh * 0.62, rw * 1.06, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = shadeHex(it.accColor, 0.78);
        this.roundRect(ctx, x - rw * 1.15, y - rh * 0.72, rw * 2.3, rh * 0.26, rw * 0.1); ctx.fill(); ctx.stroke();
      } else if (it.accessory === 'bacon') {
        // Spiky Brown Hair!
        ctx.fillStyle = it.accColor;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = Math.max(1.1, rw * 0.05);
        for (let i = -2; i <= 2; i++) {
          this.roundRect(ctx, x + i * rw * 0.38 - rw * 0.24, y - rh * 1.22 + Math.abs(i) * rh * 0.12, rw * 0.48, rh * 0.66, rw * 0.15);
          ctx.fill();
          ctx.stroke();
        }
      } else if (it.accessory === 'helmet') {
        ctx.fillStyle = it.accColor;
        ctx.strokeStyle = '#475569';
        ctx.beginPath(); ctx.arc(x, y - rh * 0.48, rw * 1.14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x - rw * 0.18, y - rh * 1.02, rw * 0.36, rh * 0.2);
      } else if (it.accessory === 'headphones') {
        ctx.strokeStyle = it.accColor;
        ctx.lineWidth = Math.max(2.5, rw * 0.16);
        ctx.beginPath(); ctx.arc(x, y - rh * 0.25, rw * 1.16, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        this.roundRect(ctx, x - rw * 1.32, y - rh * 0.32, rw * 0.34, rh * 0.78, rw * 0.14); ctx.fill();
        this.roundRect(ctx, x + rw * 0.98, y - rh * 0.32, rw * 0.34, rh * 0.78, rw * 0.14); ctx.fill();
        ctx.fillStyle = it.accColor;
        ctx.fillRect(x - rw * 1.24, y - rh * 0.14, rw * 0.16, rh * 0.42);
        ctx.fillRect(x + rw * 1.08, y - rh * 0.14, rw * 0.16, rh * 0.42);
      } else if (it.accessory === 'headband') {
        ctx.fillStyle = it.accColor;
        ctx.fillRect(x - rw * 1.04, y - rh * 0.76, rw * 2.08, rh * 0.3);
        ctx.fillStyle = '#cbd5e1';
        this.roundRect(ctx, x - rw * 0.38, y - rh * 0.72, rw * 0.76, rh * 0.22, rw * 0.06); ctx.fill();
      } else if (it.accessory === 'hardhat') {
        ctx.fillStyle = it.accColor;
        ctx.strokeStyle = '#854d0e';
        ctx.beginPath(); ctx.arc(x, y - rh * 0.58, rw * 1.12, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        this.roundRect(ctx, x - rw * 1.28, y - rh * 0.68, rw * 2.56, rh * 0.22, rw * 0.08); ctx.fill(); ctx.stroke();
      } else if (it.accessory === 'dominus') {
        // Golden Floating Crown on Boss!
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = Math.max(1.5, rw * 0.07);
        ctx.beginPath();
        ctx.moveTo(x - rw * 0.85, y - rh * 1.15);
        ctx.lineTo(x - rw * 0.92, y - rh * 1.72);
        ctx.lineTo(x - rw * 0.38, y - rh * 1.38);
        ctx.lineTo(x, y - rh * 1.85);
        ctx.lineTo(x + rw * 0.38, y - rh * 1.38);
        ctx.lineTo(x + rw * 0.92, y - rh * 1.72);
        ctx.lineTo(x + rw * 0.85, y - rh * 1.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    renderScene(idleMode) {
      const ctx = this.ctx;
      const w = this.width, h = this.height;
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
      const zoomMult = this.weapon.scopeStyle === 'sniper' ? 0.85 : 0.45;
      const fov = Math.min(w, h) * 0.92 * (1 + this.player.adsFactor * zoomMult);

      ctx.save();
      ctx.translate(shakeX, shakeY);

      const sc = this.activeScene || {
        sky: ['#0284c7', '#38bdf8', '#e0f2fe'],
        celestial: { type: 'sun', color: '#fef08a', glow: 'rgba(254,240,138,0.32)' },
        ground: ['#65a30d', '#4d7c0f', '#365314'],
        tiles: { centerA: '#cbd5e1', centerB: '#b8c4d4', outerA: '#65b84b', outerB: '#58a840', grid: 'rgba(15,23,42,0.14)' }
      };

      // 1. Dynamic Lesson Scene Voxel Skybox
      const horizonY = h * 0.5 + Math.tan(cam.pitch) * fov;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY));
      skyGrad.addColorStop(0, sc.sky[0]);
      skyGrad.addColorStop(0.58, sc.sky[1]);
      skyGrad.addColorStop(1, sc.sky[2]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-12, -12, w + 24, h + 24);

      if (sc.celestial && sc.celestial.type === 'stars' && Array.isArray(this.stars)) {
        const skyH = Math.max(80, horizonY);
        for (const st of this.stars) {
          const alpha = 0.45 + 0.55 * Math.abs(Math.sin(tNow * 2.2 + st.phase));
          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
          ctx.fillRect(st.rx * w, st.ry * skyH, st.size, st.size);
        }
      }

      const sunProj = this.project(cam.x + 26, 32, cam.z + 52, cam, fov);
      if (sunProj) {
        const celColor = (sc.celestial && sc.celestial.color) || '#fef08a';
        const celGlow = (sc.celestial && sc.celestial.glow) || 'rgba(254,240,138,0.32)';
        ctx.fillStyle = celColor;
        ctx.fillRect(sunProj.x - 24, sunProj.y - 24, 48, 48);
        ctx.fillStyle = celGlow;
        ctx.fillRect(sunProj.x - 38, sunProj.y - 38, 76, 76);
      }

      // 2. Dynamic Lesson Scene Voxel Baseplate Ground
      const groundTop = Math.max(0, Math.min(h, horizonY));
      const grassGrad = ctx.createLinearGradient(0, groundTop, 0, h);
      grassGrad.addColorStop(0, sc.ground[0]);
      grassGrad.addColorStop(0.28, sc.ground[1]);
      grassGrad.addColorStop(1, sc.ground[2]);
      ctx.fillStyle = grassGrad;
      ctx.fillRect(-12, groundTop, w + 24, h - groundTop + 24);

      const tileSize = 4, half = this.arenaSize;
      const tCfg = sc.tiles || { centerA: '#cbd5e1', centerB: '#b8c4d4', outerA: '#65b84b', outerB: '#58a840', grid: 'rgba(15,23,42,0.14)' };
      for (let gx = -half; gx < half; gx += tileSize) {
        for (let gz = -half; gz < half; gz += tileSize) {
          const p0 = this.project(gx, 0, gz, cam, fov);
          const p1 = this.project(gx + tileSize, 0, gz, cam, fov);
          const p2 = this.project(gx + tileSize, 0, gz + tileSize, cam, fov);
          const p3 = this.project(gx, 0, gz + tileSize, cam, fov);
          if (!p0 || !p1 || !p2 || !p3) continue;
          const checker = (Math.floor((gx + half) / tileSize) + Math.floor((gz + half) / tileSize)) % 2 === 0;
          const inCenter = Math.abs(gx + 2) < 12 && Math.abs(gz + 2) < 12;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          if (tCfg.crosswalk && inCenter && gz === 4) {
            ctx.fillStyle = checker ? '#f8fafc' : '#334155';
          } else {
            ctx.fillStyle = inCenter ? (checker ? tCfg.centerA : tCfg.centerB) : (checker ? tCfg.outerA : tCfg.outerB);
          }
          ctx.fill();
          ctx.strokeStyle = tCfg.grid || 'rgba(15,23,42,0.14)';
          ctx.lineWidth = tCfg.techGrid ? 1.4 : 1;
          ctx.stroke();

          // Original Baseplate raised voxel dots
          const avgZ = (p0.z + p1.z + p2.z + p3.z) * 0.25;
          if (avgZ < 20) {
            const rad = Math.max(1.3, Math.min(4.6, 20 / avgZ));
            const cx = (p0.x + p2.x) * 0.5, cy = (p0.y + p2.y) * 0.5;
            ctx.fillStyle = tCfg.techGrid ? 'rgba(56,189,248,0.35)' : 'rgba(255,255,255,0.25)';
            ctx.beginPath(); ctx.ellipse(cx, cy, rad * 1.45, rad * 0.72, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(15,23,42,0.12)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Arena Center Spawn Pad Decal in center arena
      const spawnProj = this.project(0, 0.04, -2, cam, fov);
      if (spawnProj && spawnProj.z < 24) {
        const sr = Math.max(10, spawnProj.scale * 2.1);
        ctx.save();
        ctx.fillStyle = 'rgba(148,163,184,0.75)';
        ctx.beginPath(); ctx.ellipse(spawnProj.x, spawnProj.y, sr, sr * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(spawnProj.x, spawnProj.y, sr * 0.65, sr * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      for (const pad of this.jumpPads) {
        const p = this.project(pad.x, 0.06, pad.z, cam, fov);
        if (!p) continue;
        const r = Math.max(8, p.scale * pad.r);
        ctx.fillStyle = 'rgba(34,211,238,0.85)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      }

      // 3. Collect 3D geometry & Original Voxel Avatars
      const queue = [];
      for (const s of this.skyline) this.pushBox(queue, s.x, s.y, s.z, s.w, s.h, s.d, s.color, cam, fov, { noStroke: true });
      for (const c of this.clouds) this.pushBox(queue, c.x, c.y, c.z, c.w, c.h, c.d, '#ffffff', cam, fov, { noStroke: true });
      for (const ob of this.obstacles) this.pushBox(queue, ob.x, ob.y, ob.z, ob.w, ob.h, ob.d, ob.color, cam, fov);
      for (const pt of this.particles) this.pushBox(queue, pt.x, pt.y, pt.z, pt.size, pt.size, pt.size, pt.color, cam, fov);
      if (this.pickups && this.pickups.length) {
        const bobT = performance.now() * 0.005;
        for (const pk of this.pickups) {
          const py = 0.65 + Math.sin(bobT + pk.x) * 0.22;
          this.pushBox(queue, pk.x, py, pk.z, 0.95, 0.95, 0.95, pk.color, cam, fov);
        }
      }

      const renderBots = idleMode ? [
        { x: -4.2, z: 4.5, scale: 1.08, hopOffset: Math.abs(Math.sin(tNow * 4)) * 0.24, walkPhase: tNow * 5, avatar: VOXEL_AVATARS[0], isBoss: false, dimmed: false, hitFlash: 0, word: { w: '' } },
        { x: 4.2, z: 4.5, scale: 1.08, hopOffset: Math.abs(Math.sin(tNow * 4 + 2)) * 0.24, walkPhase: tNow * 5 + 1, avatar: VOXEL_AVATARS[1], isBoss: false, dimmed: false, hitFlash: 0, word: { w: '' } }
      ] : this.bots;

      const useCenterAim = this.lastInputWasTouch || this.player.aiming || !this.hasMousePos;
      const aimX = useCenterAim ? w * 0.5 : this.mouseX;
      const aimY = useCenterAim ? h * 0.5 : this.mouseY;

      const labels = [];
      for (const bot of renderBots) {
        const s = bot.scale;
        const swing = Math.sin(bot.walkPhase) * 0.28 * s;
        const yb = bot.hopOffset;
        const fl = bot.hitFlash > 0.25;
        const dm = bot.dimmed;
        const av = bot.avatar;

        const sh = this.project(bot.x, 0.02, bot.z, cam, fov);
        if (sh) queue.push({ type: 'shadow', z: sh.z + 0.5, x: sh.x, y: sh.y, rx: sh.scale * 0.72 * s, ry: sh.scale * 0.28 * s });

        // Shoes + Articulated Blocky Legs
        this.pushBox(queue, bot.x - 0.23 * s, yb, bot.z + swing * 0.6, 0.44 * s, 0.24 * s, 0.48 * s, av.shoes, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x + 0.23 * s, yb, bot.z - swing * 0.6, 0.44 * s, 0.24 * s, 0.48 * s, av.shoes, cam, fov, { flash: fl, dimmed: dm });
        const bL1 = this.pushBox(queue, bot.x - 0.23 * s, yb + 0.24 * s, bot.z + swing * 0.6, 0.42 * s, 0.72 * s, 0.42 * s, av.legs, cam, fov, { flash: fl, dimmed: dm });
        const bL2 = this.pushBox(queue, bot.x + 0.23 * s, yb + 0.24 * s, bot.z - swing * 0.6, 0.42 * s, 0.72 * s, 0.42 * s, av.legs, cam, fov, { flash: fl, dimmed: dm });

        // Torso with Blocky Shirt Emblem + Belt
        const bTorso = this.pushBox(queue, bot.x, yb + 0.96 * s, bot.z, 0.94 * s, 1.02 * s, 0.50 * s, av.torso, cam, fov, { flash: fl, dimmed: dm, emblem: av.emblem, belt: true });

        // Sleeved Blocky Arms + Blocky Hands
        this.pushBox(queue, bot.x - 0.68 * s, yb + 1.48 * s, bot.z - swing * 0.45, 0.38 * s, 0.46 * s, 0.40 * s, av.sleeves, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x - 0.68 * s, yb + 0.98 * s, bot.z - swing * 0.55, 0.35 * s, 0.50 * s, 0.36 * s, av.arms, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x + 0.68 * s, yb + 1.48 * s, bot.z + swing * 0.45, 0.38 * s, 0.46 * s, 0.40 * s, av.sleeves, cam, fov, { flash: fl, dimmed: dm });
        this.pushBox(queue, bot.x + 0.68 * s, yb + 0.98 * s, bot.z + swing * 0.55, 0.35 * s, 0.50 * s, 0.36 * s, av.arms, cam, fov, { flash: fl, dimmed: dm });

        // Enemy 3D Voxel Melee Sword / Combat Blade in right hand (melee-only enemies!)
        if (!idleMode && !dm) {
          const isWinding = (bot.attackCharge || 0) > 0;
          const swAmt = Math.sin((bot.meleeSwing || 0) * Math.PI);
          const liftY = isWinding ? 0.34 * s : swAmt * 0.12 * s;
          const thrustZ = swAmt * 0.65 * s;
          const hx = bot.x + 0.72 * s;
          const hy = yb + 1.12 * s + liftY;
          const hz = bot.z - 0.25 * s - thrustZ;
          // Handle + Crossguard
          this.pushBox(queue, hx, hy, hz, 0.14 * s, 0.26 * s, 0.14 * s, '#1e293b', cam, fov, { flash: fl });
          this.pushBox(queue, hx, hy + 0.24 * s, hz, 0.34 * s, 0.10 * s, 0.20 * s, '#f59e0b', cam, fov, { flash: fl });
          // Gleaming Steel Blade (glows crimson/red while winding up a slash!)
          const bladeCol = isWinding ? '#ef4444' : '#e2e8f0';
          this.pushBox(queue, hx, hy + 0.34 * s, hz - 0.08 * s, 0.12 * s, 0.88 * s, 0.22 * s, bladeCol, cam, fov, { flash: fl });
          if (isWinding) {
            const alertPos = this.project(hx, hy + 1.38 * s, hz, cam, fov);
            if (alertPos) {
              queue.push({ type: 'attackAlert', z: alertPos.z - 0.2, x: alertPos.x, y: alertPos.y, scale: alertPos.scale, pulse: Math.sin(tNow * 24) * 0.2 + 1 });
            }
          }
        }

        // Original Rounded Blocky Head + Classic Face + Accessory!
        const bHead = this.pushVoxelHead(queue, bot, bot.x, yb + 2.02 * s, bot.z, s, cam, fov);

        if (!idleMode) {
          const topAnchor = this.project(bot.x, yb + 3.35 * s, bot.z, cam, fov);
          if (bTorso && topAnchor) {
            const boxes = [bL1, bL2, bTorso, bHead].filter(Boolean);
            const estHalfW = bot.isLetterBot ? 44 : Math.max(52, bot.word.w.length * 7.4 + 22);
            bot.screenBox = {
              x1: Math.min(...boxes.map((b) => b.x1), topAnchor.x - estHalfW),
              y1: Math.min(...boxes.map((b) => b.y1), topAnchor.y - 30),
              x2: Math.max(...boxes.map((b) => b.x2), topAnchor.x + estHalfW),
              y2: Math.max(...boxes.map((b) => b.y2)),
              cx: (bTorso.x1 + bTorso.x2) * 0.5,
              cy: (bTorso.y1 + bTorso.y2) * 0.5,
              z: bTorso.z
            };
            labels.push({ bot, x: topAnchor.x, y: topAnchor.y, z: topAnchor.z });
          } else {
            bot.screenBox = null;
          }
        }
      }

      // Painter's depth sort
      queue.sort((a, b) => b.z - a.z);
      for (const item of queue) {
        if (item.type === 'shadow') {
          ctx.fillStyle = 'rgba(15,23,42,0.26)';
          ctx.beginPath(); ctx.ellipse(item.x, item.y, item.rx, item.ry, 0, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        if (item.type === 'voxelHead') {
          this.drawVoxelHeadItem(ctx, item);
          continue;
        }
        if (item.type === 'attackAlert') {
          ctx.save();
          const rad = Math.max(8, Math.min(24, item.scale * 0.26)) * item.pulse;
          ctx.fillStyle = 'rgba(239,68,68,0.45)';
          ctx.beginPath(); ctx.arc(item.x, item.y, rad * 1.45, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(item.x, item.y, rad * 0.72, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7f1d1d';
          ctx.font = `900 ${Math.round(rad * 1.15)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', item.x, item.y + 1);
          ctx.restore();
          continue;
        }
        if (item.type === 'enemyBolt') {
          ctx.save();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = item.r * 1.25;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(item.tx, item.ty); ctx.lineTo(item.x, item.y); ctx.stroke();
          ctx.fillStyle = 'rgba(239,68,68,0.45)';
          ctx.beginPath(); ctx.arc(item.x, item.y, item.r * 1.65, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(item.x, item.y, item.r * 0.75, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          continue;
        }
        ctx.save();
        if (item.alpha < 1) ctx.globalAlpha = item.alpha;
        const p = item.poly;
        ctx.beginPath();
        ctx.moveTo(p[0].x, p[0].y); ctx.lineTo(p[1].x, p[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.lineTo(p[3].x, p[3].y);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        if (item.stroke) { ctx.strokeStyle = item.stroke; ctx.lineWidth = 1.1; ctx.stroke(); }

        // Belt & Blocky Shirt Emblem on Torso front face
        if (item.belt) {
          const blX = p[3].x + (p[0].x - p[3].x) * 0.16, blY = p[3].y + (p[0].y - p[3].y) * 0.16;
          const brX = p[2].x + (p[1].x - p[2].x) * 0.16, brY = p[2].y + (p[1].y - p[2].y) * 0.16;
          ctx.strokeStyle = 'rgba(15,23,42,0.65)';
          ctx.lineWidth = Math.max(2, Math.abs(p[1].x - p[0].x) * 0.11);
          ctx.beginPath(); ctx.moveTo(blX, blY); ctx.lineTo(brX, brY); ctx.stroke();
        }
        if (item.emblem) {
          const cx = (p[0].x + p[2].x) * 0.5, cy = (p[0].y + p[2].y) * 0.5;
          const fs = Math.round(Math.max(10, Math.min(20, Math.abs(p[1].x - p[0].x) * 0.36)));
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.font = `900 ${fs}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.emblem, cx, cy - fs * 0.08);
        }
        ctx.restore();
      }

      // 4. Bullet Tracers / Rail Beams / Flying Blade Waves
      for (const bm of this.beams) {
        const prog = bm.life / bm.maxLife;
        ctx.save();
        ctx.globalAlpha = prog;
        ctx.lineCap = 'round';
        if (bm.isBlade) {
          // Crescent blade wave flying toward the bot!
          const curX = bm.x1 + (bm.x2 - bm.x1) * (1 - prog * 0.65);
          const curY = bm.y1 + (bm.y2 - bm.y1) * (1 - prog * 0.65);
          const ang = Math.atan2(bm.y2 - bm.y1, bm.x2 - bm.x1);
          ctx.translate(curX, curY);
          ctx.rotate(ang);
          ctx.strokeStyle = bm.color;
          ctx.lineWidth = 7;
          ctx.beginPath(); ctx.arc(-6, 0, 22, -1.0, 1.0); ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(-4, 0, 20, -0.85, 0.85); ctx.stroke();
        } else {
          ctx.strokeStyle = bm.color;
          ctx.lineWidth = bm.isRail ? 12 : 5;
          ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = bm.isRail ? 5 : 2;
          ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Melee Slash Arcs across viewport
      for (const sl of this.slashes) {
        const prog = sl.life / sl.maxLife;
        ctx.save();
        ctx.globalAlpha = prog * 0.9;
        ctx.translate(sl.cx, sl.cy);
        ctx.scale(sl.dir, 1);
        ctx.rotate(-0.45 + (1 - prog) * 0.6);
        const rad = Math.min(w, h) * 0.34;
        ctx.strokeStyle = sl.accent;
        ctx.lineWidth = 18 * prog;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, rad, -1.1, 0.75); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * prog;
        ctx.beginPath(); ctx.arc(0, 0, rad, -1.0, 0.68); ctx.stroke();
        ctx.restore();
      }

      // 6. Floating English Word Cards with Anti-Overlap Spacing
      const lockedBot = !idleMode && !this.paused && !this.countdownActive
        ? this.findBotAt(aimX, aimY, useCenterAim ? 58 : 34)
        : null;

      labels.sort((a, b) => a.x - b.x);
      const placed = [];
      for (const l of labels) {
        const { bot, x, z } = l;
        const isLocked = lockedBot === bot;
        const showBossBar = bot.isBoss && bot.bossRevealed;
        const sc = Math.max(0.84, Math.min(1.26, 16.5 / z)) * (isLocked ? 1.12 : 1.0);
        const isLetter = !!bot.isLetterBot;
        const fontSize = Math.round((isLetter ? 24 : 17) * sc);
        ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
        const txt = isLetter
          ? (bot.dimmed ? `✕ ${bot.displayLetter}` : bot.displayLetter)
          : (bot.dimmed ? `${bot.word.w} (${bot.word.zh})` : bot.word.w);
        const bw = isLetter
          ? Math.max(46 * sc, ctx.measureText(txt).width + Math.round(22 * sc))
          : Math.max(82 * sc, ctx.measureText(txt).width + Math.round(28 * sc));
        const bh = Math.round((isLetter ? 38 : (showBossBar ? 42 : 32)) * sc);
        let bx = x - bw * 0.5;
        let by = l.y - bh;
        const bannerEl = typeof document !== 'undefined' ? document.getElementById('promptBanner') : null;
        const bannerRect = (bannerEl && !bannerEl.classList.contains('hidden')) ? bannerEl.getBoundingClientRect() : null;
        const bannerHalfW = bannerRect ? (bannerRect.width * 0.5 + 8) : Math.min(250, this.width * 0.27);
        const inBannerZone = (bx + bw) > (this.width * 0.5 - bannerHalfW) && bx < (this.width * 0.5 + bannerHalfW);
        const minCardY = inBannerZone
          ? Math.max(bannerRect ? Math.ceil(bannerRect.bottom + 6) : 0, this.height < 520 ? 96 : 112)
          : 50;
        if (by < minCardY) by = minCardY;

        for (const prev of placed) {
          if (bx < prev.x2 + 6 && bx + bw > prev.x1 - 6 && by < prev.y2 + 4 && by + bh > prev.y1 - 4) {
            const upY = prev.y1 - bh - 6;
            by = upY >= minCardY ? upY : prev.y2 + 6;
          }
        }
        if (!bot.dimmed) placed.push({ x1: bx, y1: by, x2: bx + bw, y2: by + bh });

        const letterWarnFlash = isLetter && !bot.dimmed && bot.hitFlash > 0.15;
        ctx.save();
        if (bot.dimmed) ctx.globalAlpha = isLetter ? 0.45 : 0.55;
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        this.roundRect(ctx, bx, by + 3, bw, bh, (isLetter ? 12 : 10) * sc); ctx.fill();
        ctx.fillStyle = letterWarnFlash
          ? '#fecaca'
          : showBossBar
            ? '#fee2e2'
            : isLocked
              ? '#dcfce7'
              : isLetter
                ? '#fffbeb'
                : '#ffffff';
        this.roundRect(ctx, bx, by, bw, bh, (isLetter ? 12 : 10) * sc); ctx.fill();
        ctx.strokeStyle = letterWarnFlash
          ? '#dc2626'
          : isLocked
            ? '#16a34a'
            : showBossBar
              ? '#dc2626'
              : isLetter
                ? '#1d4ed8'
                : '#0f172a';
        ctx.lineWidth = (letterWarnFlash || isLocked) ? 3.5 : (showBossBar || isLetter) ? 2.8 : 2.2;
        ctx.stroke();

        ctx.fillStyle = letterWarnFlash ? '#991b1b' : showBossBar ? '#7f1d1d' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, bx + bw * 0.5, by + (showBossBar ? bh * 0.38 : bh * 0.52));

        if (showBossBar && bot.maxHp) {
          const barW = bw - 16 * sc;
          ctx.fillStyle = 'rgba(127,29,29,0.22)';
          ctx.fillRect(bx + 8 * sc, by + bh - 11 * sc, barW, 6.5 * sc);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(bx + 8 * sc, by + bh - 11 * sc, barW * (bot.hp / bot.maxHp), 6.5 * sc);
        }
        ctx.restore();
      }

      // 7. Flying Brass Shell Casings
      for (const sh of this.shells) {
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.fillRect(-5, -2.5, 10, 5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(3, -2.5, 3, 5);
        ctx.restore();
      }

      // 8. Original Voxel First-Person Viewmodel + ADS Scope
      if (!idleMode) {
        const sniperScoped = this.weapon.scopeStyle === 'sniper' && this.player.adsFactor > 0.65;
        if (!sniperScoped) this.drawWeaponViewmodel(ctx, w, h);
        if (this.player.adsFactor > 0.35) this.drawScopeOverlay(ctx, w, h, this.player.adsFactor);
      }

      // 9. Floating Feedback Texts
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 10. Dynamic Crosshair (with live close-range melee reach feedback)
      if (!idleMode && !this.paused && !this.countdownActive) {
        let meleeHint = null;
        let isLockGreen = Boolean(lockedBot);
        if (this.weapon.isMelee && lockedBot) {
          const dist3D = Math.hypot(lockedBot.x - this.player.x, lockedBot.z - this.player.z);
          if (dist3D <= this.getMeleeRange()) {
            isLockGreen = true;
            meleeHint = { text: '⚔️ 可揮刀！', color: '#4ade80' };
          } else {
            isLockGreen = false;
            meleeHint = { text: `🏃 走近再砍 (${Math.round(dist3D)}m)`, color: '#facc15' };
          }
        }
        this.drawCrosshair(ctx, aimX, aimY, isLockGreen, meleeHint);
      }

      if (this.damageFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${this.damageFlash * 0.28})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (this.hitFlash > 0) {
        ctx.fillStyle = `rgba(34,197,94,${this.hitFlash * 0.16})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    drawScopeOverlay(ctx, w, h, factor) {
      ctx.save();
      const alpha = Math.min(1, (factor - 0.35) / 0.55);
      ctx.globalAlpha = alpha;
      const cx = w * 0.5, cy = h * 0.5;
      const isSniper = this.weapon.scopeStyle === 'sniper';
      const r = Math.min(w, h) * (isSniper ? 0.38 : 0.32);

      if (isSniper) {
        // Authentic Sniper Scope Blackout Mask + Mil-Dot Crosshair!
        ctx.fillStyle = 'rgba(5,10,20,0.92)';
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
        ctx.fill('evenodd');

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
        ctx.stroke();

        // Mil-dot range ticks
        ctx.fillStyle = '#0f172a';
        for (let k = -3; k <= 3; k++) {
          if (k === 0) continue;
          ctx.beginPath(); ctx.arc(cx + k * (r * 0.22), cy, 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx, cy + k * (r * 0.22), 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = this.weapon.glowColor;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      } else {
        const grad = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, Math.max(w, h) * 0.72);
        grad.addColorStop(0, 'rgba(15,23,42,0)');
        grad.addColorStop(0.78, 'rgba(15,23,42,0.34)');
        grad.addColorStop(1, 'rgba(15,23,42,0.72)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = this.weapon.glowColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // Original Blocky Voxel Hands holding Realistic Detailed First-Person Weapons & Knives!
    drawWeaponViewmodel(ctx, w, h) {
      const wp = this.weapon;
      const ads = this.player.adsFactor;
      const bobX = Math.cos(this.player.walkCycle * 0.5) * 6 * (1 - ads * 0.75);
      const bobY = Math.abs(Math.sin(this.player.walkCycle * 0.5)) * 6 * (1 - ads * 0.75);
      const kick = this.recoil * 18;
      const shortH = h < 480;
      const hipX = shortH ? w * 0.67 : w * 0.73;
      const hipY = shortH ? h * 0.90 : h * 0.85;
      const baseScale = Math.max(0.55, Math.min(1.12, Math.min(w / 880, h / 470))) * (1 + ads * 0.14);

      ctx.save();
      if (wp.isMelee) {
        // Dynamic Melee Blade / Curved Knife / Katana First-Person Swing!
        const sw = Math.sin(this.slashAnim * Math.PI);
        const swingX = -sw * 135 * this.slashDir;
        const swingY = -sw * 55;
        const swingRot = -0.25 + sw * 1.45 * this.slashDir;
        ctx.translate(hipX + bobX + swingX, hipY + bobY + swingY);
        ctx.scale(baseScale, baseScale);
        ctx.rotate(swingRot);

        // Blocky Right Forearm + Blue Sleeve + Yellow Blocky Hand
        ctx.strokeStyle = 'rgba(15,23,42,0.65)';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(6, 42, 42, 68); ctx.strokeRect(6, 42, 42, 68);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(4, 2, 44, 44); ctx.strokeRect(4, 2, 44, 44);

        if (wp.type === 'karambit') {
          // Curved Ring-Grip Rainbow Fade Talon Blade
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 9;
          ctx.beginPath(); ctx.arc(24, 34, 16, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(10, -28, 22, 48); ctx.strokeRect(10, -28, 22, 48);
          const grad = ctx.createLinearGradient(-40, -120, 30, -20);
          grad.addColorStop(0, '#f59e0b');
          grad.addColorStop(0.5, '#ec4899');
          grad.addColorStop(1, '#6366f1');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(10, -28);
          ctx.quadraticCurveTo(-22, -96, -78, -110);
          ctx.quadraticCurveTo(-10, -68, 32, -26);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'katana') {
          // Long Glowing Cyber Katana Blade + Tsuba Guard
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(12, -26, 22, 54); ctx.strokeRect(12, -26, 22, 54);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-2, -36, 50, 11); ctx.strokeRect(-2, -36, 50, 11);
          const grad = ctx.createLinearGradient(0, -36, -65, -210);
          grad.addColorStop(0, '#e0f2fe');
          grad.addColorStop(0.5, '#38bdf8');
          grad.addColorStop(1, '#22d3ee');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(13, -36);
          ctx.quadraticCurveTo(-14, -125, -56, -212);
          ctx.lineTo(-34, -202);
          ctx.quadraticCurveTo(4, -122, 31, -36);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'lightsaber') {
          // Dragon Plasma Greatsword with Blazing Core
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(10, -24, 26, 52); ctx.strokeRect(10, -24, 26, 52);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-8, -36, 62, 12); ctx.strokeRect(-8, -36, 62, 12);
          ctx.save();
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 18;
          const grad = ctx.createLinearGradient(0, -36, -50, -225);
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.5, '#f97316');
          grad.addColorStop(1, '#ef4444');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(10, -36);
          ctx.lineTo(-42, -218);
          ctx.lineTo(-18, -226);
          ctx.lineTo(34, -36);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        } else if (wp.type === 'tomahawk') {
          // Tactical Military Tomahawk Axe
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(14, -145, 18, 175); ctx.strokeRect(14, -145, 18, 175);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(15, -18, 16, 36);
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(14, -145);
          ctx.quadraticCurveTo(-56, -158, -68, -96);
          ctx.quadraticCurveTo(-36, -88, 14, -104);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(32, -140); ctx.lineTo(64, -124); ctx.lineTo(32, -110); ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'butterfly') {
          // Sleek Dual-Handle Cyan Butterfly Knife
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(8, -22, 12, 50); ctx.strokeRect(8, -22, 12, 50);
          ctx.fillRect(24, -22, 12, 50); ctx.strokeRect(24, -22, 12, 50);
          const grad = ctx.createLinearGradient(0, -22, -20, -140);
          grad.addColorStop(0, '#06b6d4');
          grad.addColorStop(0.55, '#e0f2fe');
          grad.addColorStop(1, '#38bdf8');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(12, -22);
          ctx.lineTo(-14, -126);
          ctx.quadraticCurveTo(-4, -142, 14, -146);
          ctx.lineTo(32, -22);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'scythe') {
          // Frost Scythe Long Staff + Curved Glowing Ice Blade
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(14, -185, 16, 215); ctx.strokeRect(14, -185, 16, 215);
          ctx.save();
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 16;
          const grad = ctx.createLinearGradient(20, -185, -100, -120);
          grad.addColorStop(0, '#e0f2fe');
          grad.addColorStop(0.55, '#38bdf8');
          grad.addColorStop(1, '#0284c7');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(22, -185);
          ctx.quadraticCurveTo(-70, -210, -108, -112);
          ctx.quadraticCurveTo(-55, -148, 18, -155);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        } else if (wp.type === 'machete') {
          // Wide Jungle Machete Heavy Blade
          ctx.fillStyle = '#14532d';
          ctx.fillRect(12, -24, 24, 52); ctx.strokeRect(12, -24, 24, 52);
          const grad = ctx.createLinearGradient(0, -24, -20, -175);
          grad.addColorStop(0, '#64748b');
          grad.addColorStop(0.5, '#e2e8f0');
          grad.addColorStop(1, '#94a3b8');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(10, -24);
          ctx.lineTo(-18, -168);
          ctx.quadraticCurveTo(6, -186, 36, -158);
          ctx.lineTo(36, -24);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'kunai') {
          // Ninja Shadow Kunai with Purple Ring
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 7;
          ctx.beginPath(); ctx.arc(24, 34, 14, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#1e1b4b';
          ctx.fillRect(14, -20, 20, 44); ctx.strokeRect(14, -20, 20, 44);
          ctx.fillStyle = '#312e81';
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(24, -145);
          ctx.lineTo(-8, -56);
          ctx.lineTo(24, -20);
          ctx.lineTo(54, -56);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (wp.type === 'pocket_knife') {
          // Compact Classic Folding Pocket Knife
          ctx.fillStyle = '#334155';
          ctx.fillRect(14, -18, 22, 46); ctx.strokeRect(14, -18, 22, 46);
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(25, -10, 4.5, 0, Math.PI * 2); ctx.fill();
          const grad = ctx.createLinearGradient(0, -18, -10, -110);
          grad.addColorStop(0, '#94a3b8');
          grad.addColorStop(0.55, '#f1f5f9');
          grad.addColorStop(1, '#64748b');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(14, -18);
          ctx.lineTo(4, -95);
          ctx.quadraticCurveTo(10, -115, 24, -122);
          ctx.lineTo(34, -18);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else {
          // Realistic Military Combat Knife (Bowie steel blade + fuller + crossguard)
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(12, -20, 22, 46); ctx.strokeRect(12, -20, 22, 46);
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, -30, 46, 10); ctx.strokeRect(0, -30, 46, 10);
          const grad = ctx.createLinearGradient(0, -30, -30, -145);
          grad.addColorStop(0, '#cbd5e1');
          grad.addColorStop(0.5, '#f8fafc');
          grad.addColorStop(1, '#94a3b8');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(8, -30);
          ctx.lineTo(-10, -120);
          ctx.quadraticCurveTo(-4, -145, 16, -155);
          ctx.lineTo(36, -30);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(18, -42); ctx.lineTo(8, -120); ctx.stroke();
        }
        ctx.restore();
        return;
      }

      // Realistic Firearm First-Person Viewmodel held by Blocky Voxel Hands!
      const drawX = hipX + (w * 0.51 - hipX) * ads + bobX + kick * 0.45;
      const drawY = hipY + (h * 0.78 - hipY) * ads + bobY + kick * 0.65;
      ctx.translate(drawX, drawY);
      ctx.scale(baseScale, baseScale);
      ctx.rotate(-0.14 * (1 - ads) + this.recoil * 0.11);

      // Realistic Starburst Muzzle Flash
      if (this.muzzleFlash > 0.12) {
        const mfX = ['sniper', 'm24', 'barrett', 'minigun', 'railgun', 'plasma_cannon', 'laser_cannon', 'usp'].includes(wp.type) ? -152 : -108;
        const mfY = -56;
        ctx.save();
        ctx.translate(mfX, mfY);
        ctx.globalAlpha = this.muzzleFlash;
        const mColor = wp.type === 'railgun' ? '#38bdf8' : wp.type === 'plasma_cannon' ? '#e879f9' : wp.type === 'laser_cannon' ? '#fde047' : '#fb923c';
        ctx.fillStyle = mColor;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r1 = (i % 2 === 0 ? 44 : 18) * this.muzzleFlash;
          if (i === 0) ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          else ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath(); ctx.arc(0, 0, 15 * this.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(15,23,42,0.68)';
      ctx.lineWidth = 3;

      // Left Blocky Supporting Hand + Blue Sleeve (for 2-handed rifles/shotguns/smgs)
      if (!['pistol', 'usp', 'deagle', 'revolver', 'uzi'].includes(wp.type)) {
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(-72, 16, 36, 48); ctx.strokeRect(-72, 16, 36, 48);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-68, -14, 34, 38); ctx.strokeRect(-68, -14, 34, 38);
      }

      // Right Blocky Trigger Hand + Blue Sleeve
      ctx.fillStyle = '#fde047';
      ctx.fillRect(10, 6, 38, 42); ctx.strokeRect(10, 6, 38, 42);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(10, 44, 38, 56); ctx.strokeRect(10, 44, 38, 56);

      // Weapon-Specific Realistic 3D-Shaded Receiver, Barrel, Optics & Magazines
      if (['pistol', 'usp', 'deagle', 'revolver', 'uzi'].includes(wp.type)) {
        const slideKick = wp.type === 'revolver' ? 0 : this.recoil * 16;
        const isDeagle = wp.type === 'deagle' || wp.type === 'revolver';
        ctx.fillStyle = wp.secondaryColor;
        ctx.fillRect(-76, -34, 118, 22); ctx.strokeRect(-76, -34, 118, 22);
        ctx.fillRect(12, -14, 28, 38); ctx.strokeRect(12, -14, 28, 38);
        const grad = ctx.createLinearGradient(0, -68, 0, -30);
        grad.addColorStop(0, isDeagle ? '#f8fafc' : '#64748b');
        grad.addColorStop(1, wp.bodyColor);
        ctx.fillStyle = grad;
        ctx.fillRect(-88 + slideKick, -64, 134, 32); ctx.strokeRect(-88 + slideKick, -64, 134, 32);
        if (wp.type === 'usp') {
          // Extended Tactical Silencer Barrel
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-152, -58, 68, 18); ctx.strokeRect(-152, -58, 68, 18);
        } else if (wp.type === 'revolver') {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(-26, -62, 46, 36); ctx.strokeRect(-26, -62, 46, 36);
        } else if (wp.type === 'uzi') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(14, 18, 20, 42); ctx.strokeRect(14, 18, 20, 42);
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-82 + slideKick, -72, 10, 8);
        ctx.fillRect(28 + slideKick, -72, 12, 8);
        ctx.fillStyle = wp.glowColor;
        ctx.fillRect(-80 + slideKick, -70, 5, 4);
      } else if (wp.type === 'minigun') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-36, -68, 102, 66); ctx.strokeRect(-36, -68, 102, 66);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-20, -68); ctx.lineTo(-8, -94); ctx.lineTo(42, -94); ctx.lineTo(54, -68); ctx.stroke();
        ctx.strokeStyle = 'rgba(15,23,42,0.68)'; ctx.lineWidth = 2.5;
        for (let b = 0; b < 4; b++) {
          const offset = Math.sin(this.minigunSpin + b * 1.57) * 14;
          ctx.fillStyle = b % 2 === 0 ? '#94a3b8' : '#475569';
          ctx.fillRect(-144, -44 + offset, 110, 9);
          ctx.strokeRect(-144, -44 + offset, 110, 9);
        }
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-124, -64, 14, 52); ctx.strokeRect(-124, -64, 14, 52);
        ctx.fillRect(-74, -64, 14, 52); ctx.strokeRect(-74, -64, 14, 52);
      } else if (wp.type === 'railgun' || wp.type === 'plasma_cannon' || wp.type === 'laser_cannon') {
        const isNova = wp.type === 'plasma_cannon';
        const isHyper = wp.type === 'laser_cannon';
        ctx.fillStyle = isHyper ? '#0f172a' : isNova ? '#3b0764' : '#1e1b4b';
        ctx.fillRect(-38, -66, 108, 56); ctx.strokeRect(-38, -66, 108, 56);
        ctx.fillStyle = isHyper ? '#1e3a8a' : isNova ? '#581c87' : '#312e81';
        ctx.fillRect(-148, -68, 114, 18); ctx.strokeRect(-148, -68, 114, 18);
        ctx.fillRect(-148, -32, 114, 18); ctx.strokeRect(-148, -32, 114, 18);
        ctx.fillStyle = isHyper ? '#fde047' : isNova ? '#e879f9' : '#38bdf8';
        ctx.fillRect(-142, -48, 134, 14);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-130, -68, 18, 6); ctx.fillRect(-84, -68, 18, 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-16, -92, 54, 24); ctx.strokeRect(-16, -92, 54, 24);
        ctx.fillStyle = isHyper ? '#fde047' : isNova ? '#f472b6' : '#38bdf8';
        ctx.fillRect(-6, -86, 34, 12);
      } else if (wp.type === 'shotgun' || wp.type === 'autoshotgun') {
        const isAuto = wp.type === 'autoshotgun';
        const pumpSlide = isAuto ? 0 : this.recoil * 22;
        ctx.fillStyle = isAuto ? '#1e293b' : '#334155';
        ctx.fillRect(-30, -56, 98, 42); ctx.strokeRect(-30, -56, 98, 42);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-136, -56, 110, 14); ctx.strokeRect(-136, -56, 110, 14);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-124, -40, 98, 12); ctx.strokeRect(-124, -40, 98, 12);
        if (isAuto) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(-20, 6, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(-20, 6, 10, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(-98 + pumpSlide, -42, 54, 22); ctx.strokeRect(-98 + pumpSlide, -42, 54, 22);
        }
        ctx.fillStyle = isAuto ? '#334155' : '#92400e';
        ctx.fillRect(64, -48, 36, 36); ctx.strokeRect(64, -48, 36, 36);
      } else {
        // Original Tactical Rifle / SMG / LMG / Sniper First-Person Viewmodels
        const isSniper = ['sniper', 'm24', 'barrett'].includes(wp.type);
        const isAk = wp.type === 'ak';
        const isP90 = wp.type === 'p90';
        const isLmg = wp.type === 'lmg';
        const barrelLen = wp.type === 'barrett' ? 162 : isSniper ? 148 : ['smg', 'p90', 'vector'].includes(wp.type) ? 98 : 126;

        ctx.fillStyle = wp.bodyColor;
        ctx.fillRect(-46, -60, 114, 48); ctx.strokeRect(-46, -60, 114, 48);

        ctx.fillStyle = isAk ? '#9a3412' : wp.secondaryColor;
        ctx.fillRect(-barrelLen + 26, -56, barrelLen - 70, 32); ctx.strokeRect(-barrelLen + 26, -56, barrelLen - 70, 32);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-barrelLen, -50, 32, 14); ctx.strokeRect(-barrelLen, -50, 32, 14);
        if (wp.type === 'barrett') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-barrelLen - 10, -56, 16, 26); ctx.strokeRect(-barrelLen - 10, -56, 16, 26);
        }

        if (isP90) {
          ctx.fillStyle = 'rgba(56,189,248,0.55)';
          ctx.fillRect(-66, -72, 108, 12); ctx.strokeRect(-66, -72, 108, 12);
        } else if (isLmg) {
          // Green Squad LMG Ammo Box
          ctx.fillStyle = '#15803d';
          ctx.fillRect(-42, -12, 48, 38); ctx.strokeRect(-42, -12, 48, 38);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-34, -4, 32, 8);
        } else {
          ctx.fillStyle = isAk ? '#eab308' : '#0f172a';
          ctx.beginPath();
          ctx.moveTo(-36, -12); ctx.lineTo(-14, -12); ctx.lineTo(-22, 30); ctx.lineTo(-44, 28); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }

        if (isSniper) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-44, -92, 86, 22); ctx.strokeRect(-44, -92, 86, 22);
          ctx.fillStyle = wp.glowColor;
          ctx.fillRect(-46, -90, 8, 18);
          ctx.fillStyle = '#475569';
          ctx.fillRect(-26, -70, 10, 10); ctx.fillRect(16, -70, 10, 10);
        } else if (wp.scopeStyle === 'holo' || wp.scopeStyle === 'reddot') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-24, -84, 44, 24); ctx.strokeRect(-24, -84, 44, 24);
          ctx.fillStyle = wp.glowColor;
          ctx.beginPath(); ctx.arc(-2, -72, 4, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = wp.accentColor;
          ctx.fillRect(-barrelLen + 8, -64, 8, 14);
        }
      }

      ctx.restore();
    }

    drawCrosshair(ctx, x, y, locked, meleeHint = null) {
      ctx.save();
      ctx.translate(x, y);
      const r = locked ? 20 : 15;
      ctx.strokeStyle = 'rgba(15,23,42,0.75)';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = locked ? '#22c55e' : '#ffffff';
      ctx.lineWidth = locked ? 3 : 2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = locked ? '#4ade80' : '#facc15';
      ctx.beginPath(); ctx.arc(0, 0, locked ? 4 : 3, 0, Math.PI * 2); ctx.fill();

      if (meleeHint) {
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillText(meleeHint.text, 1, r + 9);
        ctx.fillStyle = meleeHint.color;
        ctx.fillText(meleeHint.text, 0, r + 8);
      }

      if (this.hitmarker > 0.05) {
        ctx.globalAlpha = this.hitmarker;
        ctx.strokeStyle = this.hitmarkerColor;
        ctx.lineWidth = 3.5;
        [[-13, -13, -5, -5], [13, -13, 5, -5], [-13, 13, -5, 5], [13, 13, 5, 5]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
      }
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  window.CubeArenaEngine = CubeArenaEngine;
})();
