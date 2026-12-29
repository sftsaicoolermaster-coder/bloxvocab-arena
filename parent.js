(function () {
  'use strict';

  // Header & worksheet instruction boilerplate that should never be extracted as vocabulary
  const HEADER_STOP_WORDS = new Set([
    'name', 'class', 'date', 'score', 'grade', 'number', 'page', 'unit', 'lesson', 'part', 'section', 'chapter',
    'test', 'quiz', 'exam', 'review', 'sheet', 'worksheet', 'homework', 'vocabulary', 'vocab', 'words', 'word',
    'english', 'chinese', 'meaning', 'sentence', 'sentences', 'example', 'examples', 'read', 'write', 'match',
    'circle', 'fill', 'blank', 'blanks', 'choose', 'answer', 'answers', 'question', 'questions', 'listen', 'look',
    'check', 'true', 'false', 'correct', 'wrong', 'complete', 'below', 'above', 'following', 'practice', 'dialogue',
    'conversation', 'grammar', 'reading', 'writing', 'speaking', 'listening', 'phonics', 'chant', 'song', 'story',
    'www', 'com', 'http', 'https', 'pdf', 'copyright', 'book', 'level', 'module', 'topic', 'theme', 'title'
  ]);

  // Function/grammar words skipped when parsing full prose sentences (but wh-words like "where" are ALLOWED on standalone vocab lines!)
  const SENTENCE_STOP_WORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'if', 'in', 'on', 'at', 'to', 'of', 'for', 'by', 'as', 'is', 'am', 'are',
    'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'has', 'have', 'had', 'will', 'would', 'shall', 'should',
    'can', 'could', 'may', 'might', 'must', 'not', 'no', 'yes', 'so', 'up', 'out', 'off', 'too', 'very', 'just', 'only',
    'this', 'that', 'these', 'those', 'it', 'its', 'he', 'him', 'his', 'she', 'her', 'we', 'us', 'our', 'you', 'your',
    'they', 'them', 'their', 'my', 'me', 'mine', 'who', 'what', 'when', 'where', 'why', 'how', 'which', 'whose',
    'here', 'there', 'then', 'than', 'also', 'all', 'any', 'some', 'many', 'much', 'more', 'most', 'each', 'every',
    'both', 'few', 'own', 'same', 'other', 'such', 'from', 'with', 'about', 'into', 'over', 'after', 'before', 'under',
    'use', 'used', 'using', 'make'
  ]);

  // Allowed standalone 2-letter vocabulary words (prevents random 2-letter OCR noise from Chinese/Zhuyin columns)
  const ALLOWED_SHORT_WORDS = new Set([
    'go', 'do', 'up', 'in', 'on', 'at', 'by', 'to', 'no', 'ok', 'hi', 'my', 'we', 'he', 'me', 'us', 'ox', 'tv', 'cd', 'pe'
  ]);

  // Expanded instant offline Taiwan Elementary & Junior High English -> Traditional Chinese dictionary (including phrases!)
  const EXTRA_ZH_DICT = {
    // Common multi-word phrases (Elementary & Junior High Taiwan 108 Curriculum)
    'dining room': '飯廳', 'living room': '客廳', 'study room': '書房', 'rest room': '洗手間',
    'ice cream': '冰淇淋', 'hot dog': '熱狗', 'french fries': '薯條', 'fried rice': '炒飯',
    'orange juice': '柳橙汁', 'apple juice': '蘋果汁', 'milk tea': '奶茶', 'bubble tea': '珍珠奶茶',
    'green tea': '綠茶', 'black tea': '紅茶', 'fast food': '速食', 'lunch box': '便當盒',
    'bus stop': '公車站', 'train station': '火車站', 'police station': '警察局', 'post office': '郵局',
    'fire station': '消防局', 'gas station': '加油站', 'department store': '百貨公司', 'convenience store': '便利商店',
    'night market': '夜市', 'amusement park': '遊樂園', 'swimming pool': '游泳池', 'parking lot': '停車場',
    'coffee shop': '咖啡廳', 'pet shop': '寵物店', 'toy store': '玩具店', 'flower shop': '花店',
    'movie theater': '電影院', 'elementary school': '國小', 'junior high school': '國中',
    'senior high school': '高中', 'high school': '高中',
    'pencil case': '鉛筆盒', 'pencil box': '鉛筆盒', 'comic book': '漫畫書', 'story book': '故事書',
    'cell phone': '手機', 'mobile phone': '手機', 'alarm clock': '鬧鐘', 'teddy bear': '泰迪熊',
    'video game': '電動遊戲', 'board game': '桌遊', 'school bag': '書包', 'water bottle': '水壺',
    'solar system': '太陽系', 'guinea pig': '天竺鼠', 'polar bear': '北極熊', 'sea turtle': '海龜',
    'get up': '起床', 'wake up': '醒來', 'go to bed': '上床睡覺', 'go home': '回家',
    'go to school': '去上學', 'brush teeth': '刷牙', 'wash face': '洗臉', 'take a bath': '泡澡',
    'take a shower': '淋浴', 'watch tv': '看電視', 'do homework': '寫功課', 'go shopping': '去逛街',
    'go swimming': '去游泳', 'go fishing': '去釣魚', 'go camping': '去露營', 'go hiking': '去健行',
    'ride a bike': '騎腳踏車', 'fly a kite': '放風箏', 'play basketball': '打籃球', 'play baseball': '打棒球',
    'play soccer': '踢足球', 'play tennis': '打網球', 'play the piano': '彈鋼琴', 'play the guitar': '彈吉他',
    'listen to music': '聽音樂', 'read a book': '看書', 'take a walk': '散步', 'take a picture': '拍照',
    'have breakfast': '吃早餐', 'have lunch': '吃午餐', 'have dinner': '吃晚餐',
    'turn on': '打開（電器）', 'turn off': '關閉（電器）', 'put on': '穿上；戴上', 'take off': '脫下；起飛',
    'pick up': '撿起；接送', 'clean up': '清理乾淨', 'look for': '尋找', 'wait for': '等待',
    'next to': '在旁邊', 'in front of': '在前面', 'good morning': '早安', 'good afternoon': '午安',
    'good evening': '晚安（傍晚）', 'good night': '晚安（睡前）', 'thank you': '謝謝你', 'excuse me': '不好意思；請問',
    'how much': '多少（錢／量）', 'how many': '多少（數量）', 'how old': '幾歲', 'a lot of': '許多的',

    // Question words, location prepositions & everyday core words
    where: '哪裡', what: '什麼', who: '誰', when: '什麼時候', why: '為什麼', how: '如何；怎麼',
    which: '哪一個', whose: '誰的', here: '這裡', there: '那裡', near: '在附近', behind: '在後面',
    between: '在之間', under: '在下面', inside: '在裡面', outside: '在外面',

    // Animals
    apple: '蘋果', book: '書本', cat: '貓', dog: '狗', bird: '鳥', fish: '魚', duck: '鴨子', pig: '豬', cow: '乳牛',
    rabbit: '兔子', turtle: '烏龜', monkey: '猴子', elephant: '大象', giraffe: '長頸鹿', zebra: '斑馬',
    tiger: '老虎', panda: '熊貓', penguin: '企鵝', koala: '無尾熊', kangaroo: '袋鼠', dolphin: '海豚', whale: '鯨魚',
    horse: '馬', sheep: '綿羊', goat: '山羊', bear: '熊', lion: '獅子', fox: '狐狸', wolf: '狼', frog: '青蛙',
    snake: '蛇', bee: '蜜蜂', ant: '螞蟻', spider: '蜘蛛', dinosaur: '恐龍', dragon: '龍', shark: '鯊魚',
    octopus: '章魚', crab: '螃蟹', eagle: '老鷹', owl: '貓頭鷹', swan: '天鵝', mouse: '老鼠', hamster: '倉鼠',
    pet: '寵物', puppy: '小狗', kitten: '小貓', butterfly: '蝴蝶', parrot: '鸚鵡',

    // Food & drink
    bread: '麵包', cake: '蛋糕', candy: '糖果', milk: '牛奶', juice: '果汁', tea: '茶', coffee: '咖啡', rice: '米飯',
    egg: '蛋', meat: '肉', pork: '豬肉', beef: '牛肉', chicken: '雞肉', pizza: '披薩', salad: '沙拉',
    grape: '葡萄', lemon: '檸檬', mango: '芒果', peach: '桃子', pear: '梨子', cherry: '櫻桃', pineapple: '鳳梨',
    banana: '香蕉', orange: '柳橙', strawberry: '草莓', watermelon: '西瓜', tomato: '番茄',
    potato: '馬鈴薯', carrot: '紅蘿蔔', onion: '洋蔥', corn: '玉米', bean: '豆子', honey: '蜂蜜', sugar: '糖',
    salt: '鹽', butter: '奶油', ice: '冰', cream: '奶油；冰淇淋', snack: '點心', breakfast: '早餐',
    lunch: '午餐', dinner: '晚餐', soup: '湯', noodle: '麵條', noodles: '麵條', sandwich: '三明治', hamburger: '漢堡',

    // School & classroom
    school: '學校', teacher: '老師', student: '學生', desk: '書桌', chair: '椅子', pen: '原子筆', pencil: '鉛筆',
    eraser: '橡皮擦', ruler: '尺', bag: '書包', paper: '紙', math: '數學', music: '音樂', art: '美術',
    history: '歷史', geography: '地理', biology: '生物', physics: '物理', chemistry: '化學', gym: '體育館',
    classmate: '同學', principal: '校長', uniform: '制服', blackboard: '黑板', chalk: '粉筆', map: '地圖',
    marker: '彩色筆；白板筆', notebook: '筆記本', crayon: '蠟筆', scissors: '剪刀', glue: '膠水',

    // Family & jobs
    family: '家庭', father: '爸爸', mother: '媽媽', brother: '兄弟', sister: '姊妹', baby: '嬰兒',
    grandfather: '爺爺；外公', grandmother: '奶奶；外婆', grandpa: '爺爺；外公', grandma: '奶奶；外婆',
    uncle: '叔叔；舅舅', aunt: '阿姨；姑姑', cousin: '堂／表兄弟姊妹',
    friend: '朋友', neighbor: '鄰居', doctor: '醫生', nurse: '護理師', police: '警察', farmer: '農夫',
    driver: '司機', singer: '歌手', dancer: '舞者', actor: '演員', writer: '作家', artist: '藝術家',
    cook: '廚師', chef: '主廚', pilot: '飛行員', astronaut: '太空人', firefighter: '消防員', engineer: '工程師',

    // Body & clothes
    head: '頭', face: '臉', eye: '眼睛', ear: '耳朵', nose: '鼻子', mouth: '嘴巴', tooth: '牙齒', hand: '手',
    arm: '手臂', leg: '腿', foot: '腳', finger: '手指', hair: '頭髮', heart: '心臟', stomach: '胃；肚子',
    shirt: '襯衫', pants: '長褲', dress: '洋裝', skirt: '裙子', coat: '外套', jacket: '夾克', hat: '帽子',
    cap: '鴨舌帽', shoe: '鞋子', sock: '襪子', glasses: '眼鏡', watch: '手錶', umbrella: '雨傘', scarf: '圍巾',

    // Home & rooms
    house: '房子', home: '家', room: '房間', bedroom: '臥室', kitchen: '廚房', bathroom: '浴室；廁所',
    restroom: '洗手間', yard: '庭院', garden: '花園', balcony: '陽台', window: '窗戶',
    door: '門', bed: '床', sofa: '沙發', table: '桌子', clock: '時鐘', lamp: '檯燈', mirror: '鏡子', key: '鑰匙',
    phone: '電話', camera: '相機', television: '電視', radio: '收音機', robot: '機器人', battery: '電池',

    // Nature, weather & time
    sun: '太陽', moon: '月亮', star: '星星', sky: '天空', cloud: '雲', rain: '雨', snow: '雪', wind: '風',
    sunny: '晴朗的', rainy: '下雨的', cloudy: '多雲的', windy: '有風的', snowy: '下雪的',
    storm: '暴風雨', thunder: '雷聲', lightning: '閃電', volcano: '火山', island: '島嶼', desert: '沙漠',
    river: '河流', lake: '湖泊', beach: '海灘', sea: '大海', tree: '樹', grass: '草', leaf: '葉子', seed: '種子',
    spring: '春天', summer: '夏天', autumn: '秋天', fall: '秋天', winter: '冬天',
    morning: '早上', afternoon: '下午', evening: '傍晚', night: '夜晚', today: '今天', tomorrow: '明天',
    yesterday: '昨天', week: '星期', month: '月份', year: '年', birthday: '生日', holiday: '假日', weekend: '週末',

    // Transport & places
    car: '汽車', bus: '公車', train: '火車', bike: '腳踏車', bicycle: '腳踏車', boat: '小船', ship: '大船',
    plane: '飛機', airplane: '飛機', helicopter: '直升機', submarine: '潛水艇', rocket: '火箭', taxi: '計程車',
    truck: '卡車', scooter: '機車', subway: '捷運；地鐵', bridge: '橋', road: '馬路', street: '街道',
    city: '城市', town: '城鎮', village: '村莊', country: '國家；鄉下', world: '世界', earth: '地球',
    space: '太空', planet: '行星', universe: '宇宙', telescope: '望遠鏡', microscope: '顯微鏡', pyramid: '金字塔',
    castle: '城堡', palace: '宮殿', temple: '寺廟', church: '教堂', zoo: '動物園', park: '公園', farm: '農場',
    bank: '銀行', store: '商店', shop: '商店', market: '市場', hotel: '飯店', theater: '戲院', cinema: '電影院',
    bakery: '麵包店', bookstore: '書店', factory: '工廠', office: '辦公室', stadium: '體育場',
    hospital: '醫院', library: '圖書館', museum: '博物館', supermarket: '超級市場', restaurant: '餐廳',

    // Music, sports & actions
    orchestra: '交響樂團', piano: '鋼琴', guitar: '吉他', violin: '小提琴', drum: '鼓', flute: '長笛',
    soccer: '足球', basketball: '籃球', baseball: '棒球', tennis: '網球', badminton: '羽球', volleyball: '排球',
    swim: '游泳', run: '跑步', jump: '跳躍', walk: '走路', dance: '跳舞', sing: '唱歌', draw: '畫畫',
    paint: '塗色；繪畫', play: '玩；演奏', sleep: '睡覺', eat: '吃', drink: '喝', laugh: '大笑', smile: '微笑',
    cry: '哭泣', think: '思考', know: '知道', learn: '學習', study: '讀書；研究', teach: '教導', help: '幫助',
    open: '打開', close: '關閉', clean: '乾淨的；清理', buy: '買', sell: '賣', give: '給', take: '拿；帶', find: '找到',
    lose: '遺失；輸', win: '贏得', start: '開始', stop: '停止', wait: '等待', hope: '希望', wish: '許願',

    // Adjectives & colors
    happy: '開心的', sad: '難過的', angry: '生氣的', tired: '疲累的', hungry: '飢餓的', thirsty: '口渴的',
    tall: '高的', short: '矮的；短的', big: '大的', small: '小的', fast: '快的', slow: '慢的', strong: '強壯的',
    weak: '虛弱的', smart: '聰明的', kind: '親切的', cute: '可愛的', funny: '有趣的', cool: '酷的；涼爽的',
    warm: '溫暖的', hot: '熱的', cold: '冷的', bright: '明亮的', dark: '黑暗的', dirty: '髒的',
    new: '新的', old: '舊的；老的', young: '年輕的', rich: '富有的', poor: '貧窮的', easy: '簡單的',
    hard: '困難的；硬的', busy: '忙碌的', free: '空閒的；免費的', safe: '安全的', heavy: '重的', light: '輕的；光',
    red: '紅色', blue: '藍色', green: '綠色', yellow: '黃色', purple: '紫色', pink: '粉紅色', black: '黑色',
    white: '白色', brown: '棕色', gray: '灰色', gold: '金色', silver: '銀色',

    // Abstract & story
    adventure: '冒險', courage: '勇氣', dream: '夢想', energy: '能量', future: '未來', goal: '目標',
    hobby: '嗜好', idea: '點子；想法', journey: '旅程', magic: '魔法', miracle: '奇蹟', mystery: '神秘事件',
    nature: '大自然', peace: '和平', power: '力量', prize: '獎品', promise: '承諾', puzzle: '拼圖；謎題',
    rainbow: '彩虹', shadow: '影子', skill: '技巧', spirit: '精神', story: '故事', success: '成功',
    surprise: '驚喜', talent: '天賦', team: '團隊', victory: '勝利', voice: '聲音', wisdom: '智慧', wonder: '奇蹟；好奇'
  };

  let tesseractLoadPromise = null;
  let sharedWorkerPromise = null;
  let activeProgressCallback = null;

  function loadTesseractScript() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';
      s.crossOrigin = 'anonymous';
      s.async = true;
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR 引擎載入失敗')));
      s.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error('無法連線載入 OCR 辨識引擎（若校內網路封鎖外部套件，請改用下方純離線手動輸入單字）'));
      };
      document.head.appendChild(s);
    });
    return tesseractLoadPromise;
  }

  // Reuse a single initialized Tesseract v5 worker so multi-photo batch recognition is super fast
  async function getOcrWorker() {
    const Tesseract = await loadTesseractScript();
    if (sharedWorkerPromise) {
      try {
        return await sharedWorkerPromise;
      } catch (_) {
        sharedWorkerPromise = null;
      }
    }
    sharedWorkerPromise = (async () => {
      if (typeof Tesseract.createWorker === 'function') {
        const worker = await Tesseract.createWorker('eng', 1, {
          logger: (m) => {
            if (activeProgressCallback && m) activeProgressCallback(m);
          }
        });
        if (typeof worker.setParameters === 'function') {
          await worker.setParameters({
            preserve_interword_spaces: '1',
            tessedit_pageseg_mode: '3'
          });
        }
        return worker;
      }
      return null;
    })();
    return sharedWorkerPromise;
  }

  // Advanced local illumination normalization using a 2D integral image (Sauvola-style background removal).
  // Completely removes phone camera shadows, uneven desk lighting, and page bleed-through while keeping
  // anti-aliased dark printed textbook ink razor-sharp on pure white!
  function preprocessWorksheetImage(fileOrDataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const origW = img.naturalWidth || img.width;
          const origH = img.naturalHeight || img.height;
          let w = origW;
          let h = origH;

          // Optimal resolution for Tesseract LSTM: upscale small captures, cap giant photos
          const maxDim = 1800;
          const minTargetDim = 1350;
          const longest = Math.max(w, h);
          if (longest > maxDim) {
            const ratio = maxDim / longest;
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          } else if (longest < minTargetDim && longest > 120) {
            const ratio = Math.min(2.0, minTargetDim / longest);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }

          const pad = 28; // Clean white margin dramatically improves edge-line OCR
          const cw = w + pad * 2;
          const ch = h + pad * 2;

          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, pad, pad, w, h);

          // Extract grayscale luminance on inner region and compute fast 2D integral image
          const imgData = ctx.getImageData(pad, pad, w, h);
          const d = imgData.data;
          const n = w * h;
          const lum = new Uint8Array(n);
          const integral = new Uint32Array((w + 1) * (h + 1));

          for (let y = 0; y < h; y++) {
            let rowSum = 0;
            const rowOff = y * w;
            const intRow = (y + 1) * (w + 1);
            const prevIntRow = y * (w + 1);
            for (let x = 0; x < w; x++) {
              const p = (rowOff + x) << 2;
              const r = d[p];
              const g = d[p + 1];
              const b = d[p + 2];
              const yVal = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
              lum[rowOff + x] = yVal;
              rowSum += yVal;
              integral[intRow + x + 1] = integral[prevIntRow + x + 1] + rowSum;
            }
          }

          // Local background subtraction: window ~2.8% of shorter edge (tracks uneven shadows cleanly)
          const radius = Math.max(18, Math.min(48, Math.round(Math.min(w, h) * 0.03)));
          const stride = w + 1;
          const lowCut = 16;   // Erase paper grain, uneven shadow, and back-page bleed-through
          const highCut = 48;  // Solid dark printed ink -> pure black
          const invRange = 255 / (highCut - lowCut);

          for (let y = 0; y < h; y++) {
            const y0 = y > radius ? y - radius : 0;
            const y1 = y + radius < h - 1 ? y + radius : h - 1;
            const row0 = y0 * stride;
            const row1 = (y1 + 1) * stride;
            const rowOff = y * w;
            const bh = y1 - y0 + 1;
            for (let x = 0; x < w; x++) {
              const x0 = x > radius ? x - radius : 0;
              const x1 = x + radius < w - 1 ? x + radius : w - 1;
              const area = (x1 - x0 + 1) * bh;
              const sum = integral[row1 + x1 + 1] - integral[row0 + x1 + 1] - integral[row1 + x0] + integral[row0 + x0];
              const localMean = sum / area;
              const delta = localMean - lum[rowOff + x];

              let out;
              if (delta <= lowCut) {
                out = 255;
              } else if (delta >= highCut) {
                out = 0;
              } else {
                out = Math.round(255 - (delta - lowCut) * invRange);
              }
              const p = (rowOff + x) << 2;
              d[p] = d[p + 1] = d[p + 2] = out;
              d[p + 3] = 255;
            }
          }

          ctx.putImageData(imgData, pad, pad);
          resolve({
            processedUrl: c.toDataURL('image/png'),
            previewUrl: typeof fileOrDataUrl === 'string' ? fileOrDataUrl : URL.createObjectURL(fileOrDataUrl),
            width: cw,
            height: ch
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
    const clean = String(word || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!clean) return null;
    const bank = window.BLOX_VOCAB_BANK || [];
    const exact = bank.find((b) => b.w.toLowerCase() === clean);
    if (exact) {
      return { w: exact.w, zh: exact.zh, pos: exact.pos, ipa: exact.ipa, ex: exact.ex };
    }
    if (EXTRA_ZH_DICT[clean]) {
      return {
        w: clean,
        zh: EXTRA_ZH_DICT[clean],
        pos: clean.includes(' ') ? '片語' : '單字',
        ipa: '',
        ex: `Practice the worksheet word "${clean}" in battle!`
      };
    }
    // Simple singular fallback for single words (e.g. rabbits -> rabbit, foxes -> fox)
    if (!clean.includes(' ')) {
      const singular = clean.endsWith('ies') ? clean.slice(0, -3) + 'y'
        : clean.endsWith('es') ? clean.slice(0, -2)
        : clean.endsWith('s') && clean.length > 3 ? clean.slice(0, -1) : null;
      if (singular) {
        const sBank = bank.find((b) => b.w.toLowerCase() === singular);
        if (sBank) return { w: clean, zh: sBank.zh, pos: sBank.pos, ipa: sBank.ipa, ex: sBank.ex };
        if (EXTRA_ZH_DICT[singular]) {
          return { w: clean, zh: EXTRA_ZH_DICT[singular], pos: '單字', ipa: '', ex: `Practice the worksheet word "${clean}" in battle!` };
        }
      }
    }
    return null;
  }

  function isKnownPhraseOrWord(text) {
    return !!lookupLocalEntry(text);
  }

  // Clean a single OCR token & rescue common digit/pencil-stroke artifacts touching printed letters
  function cleanOcrToken(rawText, confidence) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return null;

    // Explicit handwritten multiplier marks like "X3", "x3", "X2", "X"
    if (/^[xX]\s*\d*$/.test(trimmed)) return null;

    // Detect if this token is a list item number like "1." or "6)" (used as column/item break marker)
    if (/^\d{1,2}[.)、:：]?$/.test(trimmed)) {
      return { isBreaker: true };
    }

    // Strip leading/trailing punctuation, brackets, slashes, pencil marks
    const hadLeadingNoise = /^[^a-zA-Z]/.test(trimmed);
    let body = trimmed.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '');
    if (!body) return null;

    // Reject pure numbers or mostly-digit tokens
    const letterCount = (body.match(/[a-zA-Z]/g) || []).length;
    if (letterCount === 0 || letterCount / body.length < 0.6) return null;

    // Attempt safe digit-to-letter OCR rescue when a digit sits inside a word (e.g. d1ning -> dining, rabb1t -> rabbit)
    if (/\d/.test(body)) {
      const variants = [
        body.replace(/0/g, 'o').replace(/1/g, 'i').replace(/5/g, 's'),
        body.replace(/0/g, 'o').replace(/1/g, 'l').replace(/5/g, 's')
      ];
      let rescued = null;
      for (const v of variants) {
        if (/^[a-zA-Z]+$/.test(v) && isKnownPhraseOrWord(v.toLowerCase())) {
          rescued = v;
          break;
        }
      }
      if (!rescued) return null;
      body = rescued;
    }

    // Must be purely letters or internal hyphen/apostrophe
    if (!/^[a-zA-Z][a-zA-Z\-']*[a-zA-Z]$|^[a-zA-Z]$/.test(body)) {
      body = body.replace(/[^a-zA-Z]/g, '');
      if (!body) return null;
    }

    // Reject weird mixed-case Chinese-glyph misreads like "iE", "fA", "mA", "Bie" unless in dictionary
    const lower = body.toLowerCase();
    const isAllCaps = body.length >= 2 && body === body.toUpperCase();
    const hasWeirdInternalCap = /[a-z][A-Z]/.test(body);
    if (hasWeirdInternalCap && !isKnownPhraseOrWord(lower)) return null;
    if (isAllCaps && body.length <= 4 && !isKnownPhraseOrWord(lower)) return null;

    // Rescue 1-character pencil-stroke prefix glued to the front of a known dictionary word
    // (e.g., handwritten "\" touching "bird" or "rabbit" read as "ibird" / "lrabbit" / "srabbit" / "vrabbit")
    let finalWord = lower;
    if (!isKnownPhraseOrWord(finalWord) && finalWord.length >= 4) {
      const dropped = finalWord.slice(1);
      const weirdStart = /^(?:[bcdfghjklmnpqrstvwxz]{2}|i[bcdfghjklmnpqrstvwxz])/.test(finalWord);
      if (isKnownPhraseOrWord(dropped) && (hadLeadingNoise || weirdStart || confidence < 78)) {
        finalWord = dropped;
      }
    }

    // Filter obvious non-English OCR garbage
    if (/(.)\1{2,}/.test(finalWord)) return null;
    if (finalWord.length >= 3 && !/[aeiouy]/.test(finalWord)) return null;
    if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(finalWord) && !isKnownPhraseOrWord(finalWord)) return null;

    // Confidence filter: known dictionary words with attached pencil marks (e.g. "/~bird", "<rabbit")
    // can receive lower Tesseract box confidence even when the letters themselves are 100% exact!
    const known = isKnownPhraseOrWord(finalWord);
    const minConf = known
      ? ((finalWord.length >= 4 || hadLeadingNoise) ? 10 : 34)
      : (finalWord.length <= 3 ? 68 : 54);
    if (typeof confidence === 'number' && confidence < minConf) return null;

    // 1-letter words only kept temporarily for phrases like "ride a bike"; 2-letter words must be allowed
    if (finalWord.length === 2 && !ALLOWED_SHORT_WORDS.has(finalWord) && !known) return null;

    return {
      isBreaker: false,
      word: finalWord,
      known,
      confidence: typeof confidence === 'number' ? confidence : 80,
      hasPunctBreakAfter: /[,;\/|:：]$/.test(trimmed)
    };
  }

  function buildEnrichedItem(phrase, explicitZhMap) {
    const clean = String(phrase || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const local = lookupLocalEntry(clean);
    const explicitZh = explicitZhMap && explicitZhMap[clean];
    if (explicitZh) {
      return {
        w: clean,
        zh: explicitZh,
        pos: local ? local.pos : (clean.includes(' ') ? '片語' : '習題'),
        ipa: local ? local.ipa : '',
        ex: local ? local.ex : `Find "${clean}" from your worksheet!`,
        grade: 'custom',
        topic: 'parent_sheet',
        checked: true
      };
    }
    if (local) {
      return {
        w: local.w,
        zh: local.zh,
        pos: local.pos,
        ipa: local.ipa,
        ex: local.ex,
        grade: 'custom',
        topic: 'parent_sheet',
        checked: true
      };
    }
    return {
      w: clean,
      zh: '',
      pos: clean.includes(' ') ? '片語' : '習題',
      ipa: '',
      ex: `Find "${clean}" from your worksheet!`,
      grade: 'custom',
      topic: 'parent_sheet',
      checked: true
    };
  }

  // Extract words & multi-word phrases using Tesseract structured line & bounding-box geometry!
  // Keeps "dining room" and "living room" as ONE phrase while splitting across 2-column worksheets
  // and filtering out Chinese/Zhuyin column noise, pencil marks (X3, \, (), ), and headers (Words, Lesson 3).
  function extractWordsFromOcrData(data) {
    const lines = data && Array.isArray(data.lines) ? data.lines : [];
    if (!lines.length) {
      return extractAndEnrichWordsSync(data && data.text ? data.text : '');
    }

    const seen = new Set();
    const phrases = [];
    const maxWords = 40;

    function pushPhrase(rawPhrase, isFromSentence) {
      const p = String(rawPhrase || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!p || p.length < 2 || seen.has(p)) return;
      const parts = p.split(' ');
      // Drop pure 1-letter standalone results
      if (parts.length === 1 && p.length < 2) return;
      if (parts.length === 1 && HEADER_STOP_WORDS.has(p)) return;
      if (parts.length === 1 && isFromSentence && SENTENCE_STOP_WORDS.has(p)) return;
      // Drop multi-word phrases composed entirely of header/stop words (e.g. "lesson", "unit")
      if (parts.every((w) => HEADER_STOP_WORDS.has(w))) return;
      // If first word is a header word like "Lesson" or "Unit" and not a known phrase, skip
      if (parts.length >= 2 && HEADER_STOP_WORDS.has(parts[0]) && !isKnownPhraseOrWord(p)) return;
      // For unknown single words not in dictionary, still skip pure grammar stop words like "the", "and"
      // while ALLOWING standalone textbook wh-words ("where", "what", "who", "when", "why", "how") because they ARE in EXTRA_ZH_DICT!
      if (parts.length === 1 && SENTENCE_STOP_WORDS.has(p) && !isKnownPhraseOrWord(p)) return;
      seen.add(p);
      phrases.push(p);
    }

    for (const line of lines) {
      const rawWords = Array.isArray(line.words) ? line.words : [];
      if (!rawWords.length) continue;

      const lineH = line.bbox ? Math.max(12, line.bbox.y1 - line.bbox.y0) : 28;
      // Sort left-to-right just in case
      const sorted = rawWords.slice().sort((a, b) => ((a.bbox && a.bbox.x0) || 0) - ((b.bbox && b.bbox.x0) || 0));

      // Build spatially contiguous English groups on this line
      const groups = [];
      let curGroup = null;

      for (const rw of sorted) {
        const cleaned = cleanOcrToken(rw.text, rw.confidence);
        if (!cleaned) continue;
        if (cleaned.isBreaker) {
          curGroup = null;
          continue;
        }
        const bx0 = rw.bbox ? rw.bbox.x0 : 0;
        const bx1 = rw.bbox ? rw.bbox.x1 : bx0 + cleaned.word.length * 14;
        const bh = rw.bbox ? Math.max(10, rw.bbox.y1 - rw.bbox.y0) : lineH;
        const avgCharW = Math.max(8, (bx1 - bx0) / Math.max(1, cleaned.word.length));

        const tokenObj = {
          word: cleaned.word,
          known: cleaned.known,
          confidence: cleaned.confidence,
          x0: bx0,
          x1: bx1,
          h: bh,
          avgCharW,
          hasPunctBreakAfter: cleaned.hasPunctBreakAfter
        };

        if (curGroup && curGroup.tokens.length > 0) {
          const prev = curGroup.tokens[curGroup.tokens.length - 1];
          const gap = tokenObj.x0 - prev.x1;
          const refH = Math.max(prev.h, tokenObj.h);
          const refCharW = Math.max(prev.avgCharW, tokenObj.avgCharW);
          // Normal word space in printed textbook is ~0.35x-1.2x height; column gap is > 2.0x height
          const maxPhraseGap = Math.max(refH * 1.45, refCharW * 2.5);
          if (!prev.hasPunctBreakAfter && gap >= -refCharW * 0.5 && gap <= maxPhraseGap) {
            curGroup.tokens.push(tokenObj);
          } else {
            curGroup = { tokens: [tokenObj], gapBefore: gap };
            groups.push(curGroup);
          }
        } else {
          curGroup = { tokens: [tokenObj], gapBefore: 0 };
          groups.push(curGroup);
        }

        if (tokenObj.hasPunctBreakAfter) {
          curGroup = null;
        }
      }

      if (!groups.length) continue;

      // Filter right-hand column garbage (Chinese + Zhuyin misread as low-conf ASCII fragments)
      const firstGroup = groups[0];
      const firstConf = firstGroup.tokens.reduce((s, t) => s + t.confidence, 0) / firstGroup.tokens.length;

      for (let gi = 0; gi < groups.length; gi++) {
        const g = groups[gi];
        const avgConf = g.tokens.reduce((s, t) => s + t.confidence, 0) / g.tokens.length;
        const joined = g.tokens.map((t) => t.word).join(' ');

        // If this is a trailing column far to the right of a clean left-hand English entry,
        // require it to be high-confidence or a real known English word/phrase (keeps 2-col English sheets, drops Zhuyin noise!)
        if (gi > 0 && firstConf >= 68) {
          const anyKnown = isKnownPhraseOrWord(joined) || g.tokens.every((t) => t.known && t.word.length >= 3);
          if (!anyKnown && avgConf < 74) continue;
        }

        // Strip stray leading/trailing 1-letter tokens unless the full phrase is in dictionary
        let tokens = g.tokens.slice();
        if (!isKnownPhraseOrWord(joined)) {
          while (tokens.length > 1 && tokens[0].word.length === 1) tokens.shift();
          while (tokens.length > 1 && tokens[tokens.length - 1].word.length === 1) tokens.pop();
        }
        if (!tokens.length) continue;

        const cleanJoined = tokens.map((t) => t.word).join(' ');

        // Case A: 1 to 3 words -> treat as ONE vocabulary entry / phrase (e.g. "dining room", "living room", "where", "bird")
        if (tokens.length <= 3) {
          // Guard against accidental merge of an English word + stray noise word
          if (tokens.length >= 2 && !isKnownPhraseOrWord(cleanJoined)) {
            // Keep as a single phrase only if all sub-tokens look like clean English words (len >= 2 and decent confidence)
            const allClean = tokens.every((t) => t.word.length >= 2 && (t.known || t.confidence >= 68));
            if (allClean) {
              // If one of the tokens is a header word (e.g. "Lesson" or "Words"), skip
              if (!tokens.some((t) => HEADER_STOP_WORDS.has(t.word))) {
                pushPhrase(cleanJoined, false);
              }
            } else {
              // Fall back to keeping only valid high-confidence words
              for (const t of tokens) {
                if (t.word.length >= 3 && (t.known || t.confidence >= 68)) {
                  pushPhrase(t.word, false);
                }
              }
            }
          } else {
            pushPhrase(cleanJoined, false);
          }
        } else {
          // Case B: 4+ words on a single line -> likely an English sentence or prompt!
          // First match any known multi-word phrases inside the sentence, then extract key content words.
          const usedIdx = new Set();
          for (let i = 0; i < tokens.length; i++) {
            for (let span = 3; span >= 2; span--) {
              if (i + span <= tokens.length) {
                const sub = tokens.slice(i, i + span).map((t) => t.word).join(' ');
                if (isKnownPhraseOrWord(sub)) {
                  pushPhrase(sub, true);
                  for (let k = i; k < i + span; k++) usedIdx.add(k);
                  i += span - 1;
                  break;
                }
              }
            }
          }
          for (let i = 0; i < tokens.length; i++) {
            if (usedIdx.has(i)) continue;
            const t = tokens[i];
            if (t.word.length >= 3 && !SENTENCE_STOP_WORDS.has(t.word) && !HEADER_STOP_WORDS.has(t.word)) {
              pushPhrase(t.word, true);
            }
          }
        }

        if (phrases.length >= maxWords) break;
      }
      if (phrases.length >= maxWords) break;
    }

    return phrases.map((p) => buildEnrichedItem(p, null));
  }

  // Synchronous local text parser (also preserves multi-word phrases like "dining room 飯廳" or "dining room, living room")
  function extractAndEnrichWordsSync(rawText) {
    const seen = new Set();
    const candidates = [];
    const explicitZh = Object.create(null);

    const pushCandidate = (rawPhrase, fromSentence) => {
      const p = String(rawPhrase || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!p || p.length < 2 || seen.has(p)) return;
      const parts = p.split(' ');
      if (parts.some((w) => /(.)\1{2,}/.test(w) || (w.length >= 3 && !/[aeiouy]/.test(w)))) return;
      if (parts.length === 1) {
        if (HEADER_STOP_WORDS.has(p)) return;
        if (fromSentence && SENTENCE_STOP_WORDS.has(p)) return;
        if (SENTENCE_STOP_WORDS.has(p) && !isKnownPhraseOrWord(p)) return;
      } else if (parts.every((w) => HEADER_STOP_WORDS.has(w))) {
        return;
      }
      seen.add(p);
      candidates.push(p);
    };

    const lines = String(rawText || '').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Split explicit list delimiters (, ; / | 、) first so "dining room, living room, kitchen" stays 3 phrases!
      const segments = line.split(/[,;\/|、]+/);
      for (const segRaw of segments) {
        const seg = segRaw.trim().replace(/^\d{1,2}[.)、:：\s]+/, '');
        if (!seg) continue;

        // Pattern 1: "dining room 飯廳" or "bathroom: 浴室；廁所"
        const biMatch = seg.match(/^([a-zA-Z][a-zA-Z\-']*(?:\s+[a-zA-Z][a-zA-Z\-']*){0,2})\s*[:：\-–—=\s]\s*([\u4e00-\u9fff][\u4e00-\u9fff；;、（）()\s]{0,20})/);
        if (biMatch) {
          const eng = biMatch[1].trim().toLowerCase().replace(/\s+/g, ' ');
          const zh = biMatch[2].trim();
          if (eng.length >= 2 && !HEADER_STOP_WORDS.has(eng)) {
            explicitZh[eng] = zh;
            pushCandidate(eng, false);
            continue;
          }
        }

        // Pattern 2: Clean short English phrase on its own (1-3 words, e.g. "dining room", "living room", "where")
        const pureEng = seg.replace(/[^\x20-\x7E]/g, ' ').replace(/[^a-zA-Z\-' ]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!pureEng) continue;
        const words = pureEng.split(' ').filter((w) => w.length >= 1);
        if (words.length >= 1 && words.length <= 3) {
          const phrase = words.join(' ').toLowerCase();
          if (words.length === 1 || isKnownPhraseOrWord(phrase) || words.every((w) => w.length >= 2 && !HEADER_STOP_WORDS.has(w.toLowerCase()))) {
            pushCandidate(phrase, false);
            continue;
          }
        }

        // Pattern 3: Longer line / pasted paragraph -> match known multi-word phrases first, then single words
        const lowerWords = words.map((w) => w.toLowerCase());
        const used = new Set();
        for (let i = 0; i < lowerWords.length; i++) {
          for (let span = 3; span >= 2; span--) {
            if (i + span <= lowerWords.length) {
              const sub = lowerWords.slice(i, i + span).join(' ');
              if (isKnownPhraseOrWord(sub)) {
                pushCandidate(sub, true);
                for (let k = i; k < i + span; k++) used.add(k);
                i += span - 1;
                break;
              }
            }
          }
        }
        for (let i = 0; i < lowerWords.length; i++) {
          if (used.has(i)) continue;
          if (lowerWords[i].length >= 3) pushCandidate(lowerWords[i], true);
        }
      }
      if (candidates.length >= 60) break;
    }

    return candidates.slice(0, 60).map((w) => buildEnrichedItem(w, explicitZh));
  }

  async function extractAndEnrichWords(rawText) {
    return extractAndEnrichWordsSync(rawText);
  }

  // Run full on-device OCR recognition on a single worksheet photo
  async function recognizeWorksheetPhoto(fileOrDataUrl, onProgress) {
    if (onProgress) onProgress(8, '✨ 正在消除陰影並強化文字清晰度...');
    const { processedUrl, previewUrl } = await preprocessWorksheetImage(fileOrDataUrl);

    if (onProgress) onProgress(22, '正在啟動本機英文文字辨識引擎...');
    const worker = await getOcrWorker();

    if (onProgress) onProgress(36, '🔍 正在精準辨識單字與片語...');
    let res;
    if (worker) {
      activeProgressCallback = (m) => {
        if (!onProgress || !m) return;
        if (m.status === 'loading tesseract core' || m.status === 'loading language traineddata') {
          onProgress(Math.round(24 + (m.progress || 0) * 24), '正在下載英文辨識模型（首次約需數秒）...');
        } else if (m.status === 'recognizing text') {
          onProgress(Math.round(48 + (m.progress || 0) * 40), `🔍 辨識習題單字中... ${Math.round((m.progress || 0) * 100)}%`);
        }
      };
      try {
        res = await worker.recognize(processedUrl);
      } finally {
        activeProgressCallback = null;
      }
    } else {
      const Tesseract = await loadTesseractScript();
      res = await Tesseract.recognize(processedUrl, 'eng', {
        logger: (m) => {
          if (!onProgress || !m) return;
          if (m.status === 'recognizing text') {
            onProgress(Math.round(48 + (m.progress || 0) * 40), `🔍 辨識習題單字中... ${Math.round((m.progress || 0) * 100)}%`);
          }
        }
      });
    }

    const data = res && res.data ? res.data : {};
    const rawText = data.text || '';
    if (onProgress) onProgress(92, '✨ 正在合併片語並自動補上繁體中文...');
    const extracted = extractWordsFromOcrData(data);
    if (onProgress) onProgress(100, `✅ 辨識完成！抓出 ${extracted.length} 個英文單字／片語`);

    return { previewUrl, rawText, words: extracted };
  }

  // Batch-recognize multiple selected worksheet photos sequentially using the shared worker
  async function recognizeWorksheetPhotos(filesOrUrls, onProgress) {
    const list = Array.from(filesOrUrls || []).filter(Boolean).slice(0, 12);
    const total = list.length;
    if (!total) return { previews: [], words: [], photoResults: [] };

    const seen = new Set();
    const mergedWords = [];
    const previews = [];
    const photoResults = [];

    for (let i = 0; i < total; i++) {
      const item = list[i];
      const label = total > 1 ? `第 ${i + 1}/${total} 張照片：` : '';
      const basePct = (i / total) * 100;
      const spanPct = 100 / total;

      const res = await recognizeWorksheetPhoto(item, (subPct, subMsg) => {
        if (!onProgress) return;
        const overall = Math.min(99, Math.round(basePct + (subPct / 100) * spanPct));
        onProgress(overall, `${label}${subMsg}`, i, total);
      });

      previews.push({
        url: res.previewUrl,
        name: typeof item === 'string' ? `範例習題 ${i + 1}` : (item.name || `照片 ${i + 1}`),
        count: res.words.length
      });
      photoResults.push(res);

      for (const wObj of res.words) {
        const key = wObj.w.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        mergedWords.push(wObj);
        if (mergedWords.length >= 80) break;
      }
    }

    if (onProgress) {
      const summary = total > 1
        ? `✅ 已完成 ${total} 張照片辨識！共整理出 ${mergedWords.length} 個不重複單字／片語`
        : `✅ 辨識完成！抓出 ${mergedWords.length} 個英文單字／片語`;
      onProgress(100, summary, total, total);
    }

    return { previews, words: mergedWords, photoResults };
  }

  // Generate a crisp synthetic school English worksheet image (with both single words & phrases!)
  function generateSampleWorksheetDataUrl() {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 640;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);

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
      ['1. dining room', '6. volcano'],
      ['2. living room', '7. helicopter'],
      ['3. bathroom', '8. submarine'],
      ['4. telescope', '9. ice cream'],
      ['5. umbrella', '10. rainbow']
    ];

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 36px Arial, sans-serif';
    sampleRows.forEach(([left, right], i) => {
      const y = 225 + i * 74;
      ctx.fillText(left, 72, y);
      ctx.fillText(right, 520, y);
    });

    return c.toDataURL('image/png');
  }

  window.BloxParentOCR = {
    recognizeWorksheetPhoto,
    recognizeWorksheetPhotos,
    extractAndEnrichWords,
    lookupLocalEntry,
    generateSampleWorksheetDataUrl
  };
})();
