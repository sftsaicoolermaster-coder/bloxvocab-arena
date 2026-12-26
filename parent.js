(function () {
  'use strict';

  // Common worksheet boilerplate & grammar words to skip when auto-extracting vocabulary from photos
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'if', 'in', 'on', 'at', 'to', 'of', 'for', 'by', 'as', 'is', 'am', 'are',
    'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'has', 'have', 'had', 'will', 'would', 'shall', 'should',
    'can', 'could', 'may', 'might', 'must', 'not', 'no', 'yes', 'so', 'up', 'out', 'off', 'too', 'very', 'just', 'only',
    'this', 'that', 'these', 'those', 'it', 'its', 'he', 'him', 'his', 'she', 'her', 'we', 'us', 'our', 'you', 'your',
    'they', 'them', 'their', 'my', 'me', 'mine', 'who', 'what', 'when', 'where', 'why', 'how', 'which', 'whose',
    'here', 'there', 'then', 'than', 'also', 'all', 'any', 'some', 'many', 'much', 'more', 'most', 'each', 'every',
    'both', 'few', 'own', 'same', 'other', 'such', 'from', 'with', 'about', 'into', 'over', 'after', 'before', 'under',
    'name', 'class', 'date', 'score', 'grade', 'number', 'page', 'unit', 'lesson', 'part', 'section', 'chapter',
    'test', 'quiz', 'exam', 'review', 'sheet', 'worksheet', 'homework', 'vocabulary', 'vocab', 'words', 'word',
    'english', 'chinese', 'meaning', 'sentence', 'example', 'read', 'write', 'match', 'circle', 'fill', 'blank',
    'blanks', 'choose', 'answer', 'answers', 'question', 'questions', 'listen', 'look', 'check', 'true', 'false',
    'correct', 'wrong', 'complete', 'below', 'above', 'following', 'use', 'used', 'using', 'make', 'one', 'two',
    'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'www', 'com', 'http', 'https', 'pdf'
  ]);

  // Expanded instant offline Taiwan Elementary & Junior High English -> Traditional Chinese dictionary
  const EXTRA_ZH_DICT = {
    apple: '蘋果', book: '書本', cat: '貓', dog: '狗', bird: '鳥', fish: '魚', duck: '鴨子', pig: '豬', cow: '乳牛',
    horse: '馬', sheep: '綿羊', goat: '山羊', bear: '熊', lion: '獅子', fox: '狐狸', wolf: '狼', frog: '青蛙',
    snake: '蛇', bee: '蜜蜂', ant: '螞蟻', spider: '蜘蛛', dinosaur: '恐龍', dragon: '龍', shark: '鯊魚',
    octopus: '章魚', crab: '螃蟹', eagle: '老鷹', owl: '貓頭鷹', swan: '天鵝', mouse: '老鼠', hamster: '倉鼠',
    bread: '麵包', cake: '蛋糕', candy: '糖果', milk: '牛奶', juice: '果汁', tea: '茶', coffee: '咖啡', rice: '米飯',
    egg: '蛋', meat: '肉', pork: '豬肉', beef: '牛肉', chicken: '雞肉', pizza: '披薩', salad: '沙拉',
    grape: '葡萄', lemon: '檸檬', mango: '芒果', peach: '桃子', pear: '梨子', cherry: '櫻桃', pineapple: '鳳梨',
    potato: '馬鈴薯', carrot: '紅蘿蔔', onion: '洋蔥', corn: '玉米', bean: '豆子', honey: '蜂蜜', sugar: '糖',
    salt: '鹽', butter: '奶油', ice: '冰', cream: '奶油；冰淇淋', snack: '點心', lunch: '午餐', dinner: '晚餐',
    school: '學校', teacher: '老師', student: '學生', desk: '書桌', chair: '椅子', pen: '原子筆', pencil: '鉛筆',
    eraser: '橡皮擦', ruler: '尺', bag: '書包', paper: '紙', math: '數學', music: '音樂', art: '美術',
    history: '歷史', geography: '地理', biology: '生物', physics: '物理', chemistry: '化學', gym: '體育館',
    classmate: '同學', principal: '校長', uniform: '制服', blackboard: '黑板', chalk: '粉筆', map: '地圖',
    family: '家庭', father: '爸爸', mother: '媽媽', brother: '兄弟', sister: '姊妹', baby: '嬰兒',
    grandfather: '爺爺；外公', grandmother: '奶奶；外婆', uncle: '叔叔；舅舅', aunt: '阿姨；姑姑', cousin: '堂／表兄弟姊妹',
    friend: '朋友', neighbor: '鄰居', doctor: '醫生', nurse: '護理師', police: '警察', farmer: '農夫',
    driver: '司機', singer: '歌手', dancer: '舞者', actor: '演員', writer: '作家', artist: '藝術家',
    cook: '廚師', chef: '主廚', pilot: '飛行員', astronaut: '太空人', firefighter: '消防員', engineer: '工程師',
    head: '頭', face: '臉', eye: '眼睛', ear: '耳朵', nose: '鼻子', mouth: '嘴巴', tooth: '牙齒', hand: '手',
    arm: '手臂', leg: '腿', foot: '腳', finger: '手指', hair: '頭髮', heart: '心臟', stomach: '胃；肚子',
    shirt: '襯衫', pants: '長褲', dress: '洋裝', skirt: '裙子', coat: '外套', jacket: '夾克', hat: '帽子',
    cap: '鴨舌帽', shoe: '鞋子', sock: '襪子', glasses: '眼鏡', watch: '手錶', umbrella: '雨傘', scarf: '圍巾',
    house: '房子', home: '家', room: '房間', bedroom: '臥室', kitchen: '廚房', bathroom: '浴室', window: '窗戶',
    door: '門', bed: '床', sofa: '沙發', table: '桌子', clock: '時鐘', lamp: '檯燈', mirror: '鏡子', key: '鑰匙',
    phone: '電話', camera: '相機', television: '電視', radio: '收音機', robot: '機器人', battery: '電池',
    sun: '太陽', moon: '月亮', star: '星星', sky: '天空', cloud: '雲', rain: '雨', snow: '雪', wind: '風',
    storm: '暴風雨', thunder: '雷聲', lightning: '閃電', volcano: '火山', island: '島嶼', desert: '沙漠',
    river: '河流', lake: '湖泊', beach: '海灘', sea: '大海', tree: '樹', grass: '草', leaf: '葉子', seed: '種子',
    spring: '春天', summer: '夏天', autumn: '秋天', fall: '秋天', winter: '冬天',
    morning: '早上', afternoon: '下午', evening: '傍晚', night: '夜晚', today: '今天', tomorrow: '明天',
    yesterday: '昨天', week: '星期', month: '月份', year: '年', birthday: '生日', holiday: '假日', weekend: '週末',
    car: '汽車', bus: '公車', train: '火車', bike: '腳踏車', bicycle: '腳踏車', boat: '小船', ship: '大船',
    plane: '飛機', airplane: '飛機', helicopter: '直升機', submarine: '潛水艇', rocket: '火箭', taxi: '計程車',
    truck: '卡車', scooter: '機車', subway: '捷運；地鐵', bridge: '橋', road: '馬路', street: '街道',
    city: '城市', town: '城鎮', village: '村莊', country: '國家；鄉下', world: '世界', earth: '地球',
    space: '太空', planet: '行星', universe: '宇宙', telescope: '望遠鏡', microscope: '顯微鏡', pyramid: '金字塔',
    castle: '城堡', palace: '宮殿', temple: '寺廟', church: '教堂', zoo: '動物園', park: '公園', farm: '農場',
    bank: '銀行', store: '商店', shop: '商店', market: '市場', hotel: '飯店', theater: '戲院', cinema: '電影院',
    bakery: '麵包店', bookstore: '書店', factory: '工廠', office: '辦公室', stadium: '體育場',
    orchestra: '交響樂團', piano: '鋼琴', guitar: '吉他', violin: '小提琴', drum: '鼓', flute: '長笛',
    soccer: '足球', basketball: '籃球', baseball: '棒球', tennis: '網球', badminton: '羽球', volleyball: '排球',
    swim: '游泳', run: '跑步', jump: '跳躍', walk: '走路', dance: '跳舞', sing: '唱歌', draw: '畫畫',
    paint: '塗色；繪畫', play: '玩；演奏', sleep: '睡覺', eat: '吃', drink: '喝', laugh: '大笑', smile: '微笑',
    cry: '哭泣', think: '思考', know: '知道', learn: '學習', study: '讀書；研究', teach: '教導', help: '幫助',
    open: '打開', close: '關閉', clean: '清理', buy: '買', sell: '賣', give: '給', take: '拿；帶', find: '找到',
    lose: '遺失；輸', win: '贏得', start: '開始', stop: '停止', wait: '等待', hope: '希望', wish: '許願',
    happy: '開心的', sad: '難過的', angry: '生氣的', tired: '疲累的', hungry: '飢餓的', thirsty: '口渴的',
    tall: '高的', short: '矮的；短的', big: '大的', small: '小的', fast: '快的', slow: '慢的', strong: '強壯的',
    weak: '虛弱的', smart: '聰明的', kind: '親切的', cute: '可愛的', funny: '有趣的', cool: '酷的；涼爽的',
    warm: '溫暖的', hot: '熱的', cold: '冷的', bright: '明亮的', dark: '黑暗的', clean: '乾淨的', dirty: '髒的',
    new: '新的', old: '舊的；老的', young: '年輕的', rich: '富有的', poor: '貧窮的', easy: '簡單的',
    hard: '困難的；硬的', busy: '忙碌的', free: '空閒的；免費的', safe: '安全的', heavy: '重的', light: '輕的；光',
    red: '紅色', blue: '藍色', green: '綠色', yellow: '黃色', purple: '紫色', pink: '粉紅色', black: '黑色',
    white: '白色', brown: '棕色', gray: '灰色', gold: '金色', silver: '銀色',
    adventure: '冒險', courage: '勇氣', dream: '夢想', energy: '能量', future: '未來', goal: '目標',
    hobby: '嗜好', idea: '點子；想法', journey: '旅程', magic: '魔法', miracle: '奇蹟', mystery: '神秘事件',
    nature: '大自然', peace: '和平', power: '力量', prize: '獎品', promise: '承諾', puzzle: '拼圖；謎題',
    rainbow: '彩虹', shadow: '影子', skill: '技巧', spirit: '精神', story: '故事', success: '成功',
    surprise: '驚喜', talent: '天賦', team: '團隊', victory: '勝利', voice: '聲音', wisdom: '智慧', wonder: '奇蹟；好奇'
  };

  let tesseractLoadPromise = null;

  function loadTesseractScript() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.async = true;
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR 引擎載入失敗')));
      s.onerror = () => reject(new Error('無法連線載入 OCR 辨識引擎，請檢查網路連線或改用下方手動貼上單字'));
      document.head.appendChild(s);
    });
    return tesseractLoadPromise;
  }

  // Preprocess worksheet photo (resize + grayscale + contrast boost) for faster, cleaner OCR on mobile photos
  function preprocessWorksheetImage(fileOrDataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1500;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          // Gentle grayscale + contrast stretch so pencil/textbook prints pop clearly
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const boosted = Math.max(0, Math.min(255, (lum - 128) * 1.32 + 135));
            d[i] = d[i + 1] = d[i + 2] = boosted;
          }
          ctx.putImageData(imgData, 0, 0);
          resolve({
            processedUrl: c.toDataURL('image/jpeg', 0.9),
            previewUrl: typeof fileOrDataUrl === 'string' ? fileOrDataUrl : URL.createObjectURL(fileOrDataUrl)
          });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('無法讀取這張圖片，請換一張照片試試看'));
      if (typeof fileOrDataUrl === 'string') {
        img.src = fileOrDataUrl;
      } else {
        const reader = new FileReader();
        reader.onload = () => { img.src = reader.result; };
        reader.onerror = () => reject(new Error('讀取圖片檔案失敗'));
        reader.readAsDataURL(fileOrDataUrl);
      }
    });
  }

  function lookupLocalEntry(word) {
    const clean = word.toLowerCase();
    const bank = window.BLOX_VOCAB_BANK || [];
    const exact = bank.find((b) => b.w.toLowerCase() === clean);
    if (exact) {
      return { w: exact.w, zh: exact.zh, pos: exact.pos, ipa: exact.ipa, ex: exact.ex };
    }
    if (EXTRA_ZH_DICT[clean]) {
      return {
        w: clean,
        zh: EXTRA_ZH_DICT[clean],
        pos: 'vocab',
        ipa: '',
        ex: `Practice the worksheet word "${clean}" in battle!`
      };
    }
    // Simple singular fallback (e.g. apples -> apple, foxes -> fox)
    const singular = clean.endsWith('ies') ? clean.slice(0, -3) + 'y'
      : clean.endsWith('es') ? clean.slice(0, -2)
      : clean.endsWith('s') && clean.length > 3 ? clean.slice(0, -1) : null;
    if (singular) {
      const sBank = bank.find((b) => b.w.toLowerCase() === singular);
      if (sBank) return { w: clean, zh: sBank.zh, pos: sBank.pos, ipa: sBank.ipa, ex: sBank.ex };
      if (EXTRA_ZH_DICT[singular]) {
        return { w: clean, zh: EXTRA_ZH_DICT[singular], pos: 'vocab', ipa: '', ex: `Practice the worksheet word "${clean}" in battle!` };
      }
    }
    return null;
  }

  // Batch translate unknown English words to Taiwan Traditional Chinese via free CORS Google Translate endpoint
  async function batchTranslateToZhTW(words) {
    const result = Object.create(null);
    if (!words.length) return result;
    try {
      const joined = words.join('\n');
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(joined)}`;
      const resp = await fetch(url);
      if (!resp.ok) return result;
      const data = await resp.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const fullText = data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('');
        const lines = fullText.split(/\r?\n/).map((s) => s.trim());
        words.forEach((w, idx) => {
          const tr = lines[idx];
          if (tr && tr.toLowerCase() !== w.toLowerCase()) {
            result[w] = tr.replace(/[。，,.!?！？]+$/g, '');
          }
        });
      }
    } catch {
      // Offline fallback: leave zh editable by parent
    }
    return result;
  }

  // Extract unique English vocabulary words from OCR or pasted text and enrich with zh-TW meanings
  async function extractAndEnrichWords(rawText) {
    const seen = new Set();
    const candidates = [];

    // First handle explicit "english 中文" lines if parents pasted a bilingual list
    const explicitZh = Object.create(null);
    const lines = String(rawText || '').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/([a-zA-Z]{2,20})\s*[:：\-–—=,\s]\s*([\u4e00-\u9fff][\u4e00-\u9fff；;、（）()]{0,18})/);
      if (m) {
        const eng = m[1].toLowerCase();
        if (!STOP_WORDS.has(eng)) explicitZh[eng] = m[2].trim();
      }
    }

    const matches = String(rawText || '').match(/[a-zA-Z]{3,20}/g) || [];
    for (const raw of matches) {
      const w = raw.toLowerCase();
      if (STOP_WORDS.has(w) || seen.has(w)) continue;
      // Skip OCR garbage like 'aaaa' or all-consonants without vowel/y
      if (/(.)\1{2,}/.test(w) || !/[aeiouy]/.test(w)) continue;
      seen.add(w);
      candidates.push(w);
      if (candidates.length >= 25) break;
    }

    const items = [];
    const needTranslate = [];

    for (const w of candidates) {
      const local = lookupLocalEntry(w);
      if (explicitZh[w]) {
        items.push({
          w,
          zh: explicitZh[w],
          pos: local ? local.pos : '習題',
          ipa: local ? local.ipa : '',
          ex: local ? local.ex : `Find "${w}" from your worksheet!`,
          grade: 'custom',
          topic: 'parent_sheet',
          checked: true
        });
      } else if (local) {
        items.push({
          w: local.w,
          zh: local.zh,
          pos: local.pos,
          ipa: local.ipa,
          ex: local.ex,
          grade: 'custom',
          topic: 'parent_sheet',
          checked: true
        });
      } else {
        needTranslate.push(w);
        items.push({
          w,
          zh: '',
          pos: '習題',
          ipa: '',
          ex: `Find "${w}" from your worksheet!`,
          grade: 'custom',
          topic: 'parent_sheet',
          checked: true
        });
      }
    }

    if (needTranslate.length > 0) {
      const translated = await batchTranslateToZhTW(needTranslate);
      for (const item of items) {
        if (!item.zh && translated[item.w]) {
          item.zh = translated[item.w];
        }
      }
    }

    return items;
  }

  // Run full on-device OCR recognition on a worksheet photo
  async function recognizeWorksheetPhoto(fileOrDataUrl, onProgress) {
    if (onProgress) onProgress(8, '正在整理習題照片對比度...');
    const { processedUrl, previewUrl } = await preprocessWorksheetImage(fileOrDataUrl);

    if (onProgress) onProgress(18, '正在載入英文文字辨識引擎...');
    const Tesseract = await loadTesseractScript();

    if (onProgress) onProgress(30, '🔍 正在辨識照片裡的英文單字...');
    const res = await Tesseract.recognize(processedUrl, 'eng', {
      logger: (m) => {
        if (!onProgress || !m) return;
        if (m.status === 'loading tesseract core' || m.status === 'loading language traineddata') {
          onProgress(Math.round(22 + (m.progress || 0) * 28), '正在下載英文辨識模型（首次約需數秒）...');
        } else if (m.status === 'recognizing text') {
          onProgress(Math.round(50 + (m.progress || 0) * 35), `🔍 辨識習題單字中... ${Math.round((m.progress || 0) * 100)}%`);
        }
      }
    });

    const rawText = (res && res.data && res.data.text) ? res.data.text : '';
    if (onProgress) onProgress(90, '✨ 正在整理單字並自動補上繁體中文...');
    const extracted = await extractAndEnrichWords(rawText);
    if (onProgress) onProgress(100, `✅ 辨識完成！抓出 ${extracted.length} 個英文單字`);

    return { previewUrl, rawText, words: extracted };
  }

  // Generate a crisp synthetic school English worksheet image so parents can test OCR in 1 tap
  function generateSampleWorksheetDataUrl() {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 620;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);

    // Notebook lines & header
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, c.width - 52, c.height - 52);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText('Unit 5 English Vocabulary Worksheet', 58, 86);
    ctx.font = '22px Arial, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('Name: __________   Class: ______   Score: ______', 58, 128);

    ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(54, 152); ctx.lineTo(c.width - 54, 152); ctx.stroke();

    const sampleRows = [
      ['1. dinosaur', '6. volcano'],
      ['2. astronaut', '7. helicopter'],
      ['3. telescope', '8. submarine'],
      ['4. pyramid', '9. orchestra'],
      ['5. umbrella', '10. rainbow']
    ];

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 36px Arial, sans-serif';
    sampleRows.forEach(([left, right], i) => {
      const y = 225 + i * 74;
      ctx.fillText(left, 72, y);
      ctx.fillText(right, 480, y);
    });

    return c.toDataURL('image/png');
  }

  window.BloxParentOCR = {
    recognizeWorksheetPhoto,
    extractAndEnrichWords,
    generateSampleWorksheetDataUrl
  };
})();
